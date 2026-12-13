import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import {
  BRIDGE_DECK_END,
  BRIDGE_DECK_START,
  BRIDGE_HEIGHT,
  BRIDGE_NORTH_END,
  BRIDGE_RAMP_LEN,
  BRIDGE_SOUTH_START,
  WORLD_HALF_SIZE,
} from '../data/worldData';

let initPromise: Promise<void> | null = null;

export function ensureRapierInit(): Promise<void> {
  if (!initPromise) {
    initPromise = RAPIER.init();
  }
  return initPromise;
}

export interface StaticBoxColliderDef {
  x: number;
  y: number;
  z: number;
  hx: number;
  hy: number;
  hz: number;
  rotX?: number;
}

export interface DynamicObstacleState {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  hx: number;
  hy: number;
  hz: number;
}

export class GamePhysicsWorld {
  public world: RAPIER.World;
  public vehicleBody: RAPIER.RigidBody;
  private vehicleCollider: RAPIER.Collider;
  private dynamicBodies = new Map<string, RAPIER.RigidBody>();
  private isStepping = false;
  private freed = false;

  constructor(
    vehicleMass: number,
    vehicleWidth: number,
    vehicleHeight: number,
    vehicleLength: number,
    buildings: StaticBoxColliderDef[],
    spawnPos: [number, number, number] = [10, 0.5, 24]
  ) {
    this.world = new RAPIER.World({ x: 0, y: -18, z: 0 });
    this.world.timestep = 1 / 60;

    // 1. Static Ground & Road Slab (10m thick, top surface at y = 0.0)
    const groundBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(0, -5, 0)
    );
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(WORLD_HALF_SIZE + 50, 5, WORLD_HALF_SIZE + 50)
        .setFriction(1.0)
        .setRestitution(0.0),
      groundBody
    );

    // 2. Anhor Canal Elevated Bridge (Exact trigonometric alignment with visual ramps)
    const bridgeTheta = Math.atan2(BRIDGE_HEIGHT, BRIDGE_RAMP_LEN);
    const rampHalfLen = Math.hypot(BRIDGE_RAMP_LEN, BRIDGE_HEIGHT) * 0.5;
    const rampCenterY = BRIDGE_HEIGHT * 0.5 - 0.4 * Math.cos(bridgeTheta);
    const southZ = (BRIDGE_SOUTH_START + BRIDGE_DECK_START) * 0.5;
    const northZ = (BRIDGE_DECK_END + BRIDGE_NORTH_END) * 0.5;
    const deckLen = BRIDGE_DECK_END - BRIDGE_DECK_START;
    const deckZ = (BRIDGE_DECK_START + BRIDGE_DECK_END) * 0.5;

    // South Ramp (y: 0.0 -> 3.2)
    this.addSlopedRamp(0, rampCenterY, southZ, 10.2, 0.4, rampHalfLen, -bridgeTheta);
    // Bridge Flat Deck (y: 3.2)
    this.addStaticBox(0, BRIDGE_HEIGHT - 0.4, deckZ, 10.2, 0.4, deckLen * 0.5);
    // North Ramp (y: 3.2 -> 0.0)
    this.addSlopedRamp(0, rampCenterY, northZ, 10.2, 0.4, rampHalfLen, bridgeTheta);
    // Bridge Side Concrete Barriers (Deck + Ramps)
    this.addStaticBox(10.2, BRIDGE_HEIGHT + 0.4, deckZ, 0.4, 0.65, deckLen * 0.5);
    this.addStaticBox(-10.2, BRIDGE_HEIGHT + 0.4, deckZ, 0.4, 0.65, deckLen * 0.5);
    this.addSlopedRamp(10.2, rampCenterY + 0.8, southZ, 0.4, 0.65, rampHalfLen, -bridgeTheta);
    this.addSlopedRamp(-10.2, rampCenterY + 0.8, southZ, 0.4, 0.65, rampHalfLen, -bridgeTheta);
    this.addSlopedRamp(10.2, rampCenterY + 0.8, northZ, 0.4, 0.65, rampHalfLen, bridgeTheta);
    this.addSlopedRamp(-10.2, rampCenterY + 0.8, northZ, 0.4, 0.65, rampHalfLen, bridgeTheta);

    // 3. Chimgan Mountain Ascent Ramp & Plateau
    this.addSlopedRamp(420, 5.8, -340, 11, 0.5, 76, -0.158);
    this.addStaticBox(490, 5.5, -470, 140, 6, 140);

    // 4. City Buildings, Landmarks, Trees & Solid Obstacles
    for (const b of buildings) {
      if (b.rotX) {
        this.addSlopedRamp(b.x, b.y, b.z, b.hx, b.hy, b.hz, b.rotX);
      } else {
        this.addStaticBox(b.x, b.y, b.z, b.hx, b.hy, b.hz);
      }
    }

    // 5. Dynamic Player Vehicle RigidBody
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnPos[0], spawnPos[1], spawnPos[2])
      .setLinearDamping(0.18)
      .setAngularDamping(1.6)
      .setCcdEnabled(true)
      .setCanSleep(false);

    this.vehicleBody = this.world.createRigidBody(bodyDesc);

    const halfW = Math.max(0.5, vehicleWidth * 0.46);
    const halfH = Math.max(0.35, vehicleHeight * 0.45);
    const halfL = Math.max(1.0, vehicleLength * 0.46);

    const colDesc = RAPIER.ColliderDesc.cuboid(halfW, halfH, halfL)
      .setTranslation(0, halfH, 0)
      .setMass(Math.max(500, vehicleMass))
      .setFriction(0.0)
      .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
      .setRestitution(0.05);

    this.vehicleCollider = this.world.createCollider(colDesc, this.vehicleBody);
  }

  private addStaticBox(x: number, y: number, z: number, hx: number, hy: number, hz: number) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.6).setRestitution(0.05),
      body
    );
  }

  private addSlopedRamp(
    x: number,
    y: number,
    z: number,
    hx: number,
    hy: number,
    hz: number,
    rotX: number
  ) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rotX);
    const body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed()
        .setTranslation(x, y, z)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
    );
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.6).setRestitution(0.0),
      body
    );
  }

  /** Syncs kinematic colliders for AI traffic, buses, and police so player collides solidly */
  public syncDynamicObstacles(obstacles: DynamicObstacleState[]) {
    if (this.freed || this.isStepping) return;
    for (const obs of obstacles) {
      let body = this.dynamicBodies.get(obs.id);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), obs.rotY);
      if (!body) {
        body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.kinematicPositionBased()
            .setTranslation(obs.x, obs.y + obs.hy, obs.z)
            .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(obs.hx, obs.hy, obs.hz).setRestitution(0.1),
          body
        );
        this.dynamicBodies.set(obs.id, body);
      } else {
        body.setNextKinematicTranslation({ x: obs.x, y: obs.y + obs.hy, z: obs.z });
        body.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      }
    }
  }

  public updateVehicleDimensions(
    mass: number,
    width: number,
    height: number,
    length: number,
    suspOffset = 0
  ) {
    if (this.freed) return;
    const halfW = Math.max(0.5, width * 0.46);
    const halfH = Math.max(0.35, height * 0.45);
    const halfL = Math.max(1.0, length * 0.46);
    const yShift = Math.max(-0.04, Math.min(0.14, suspOffset * 0.6));
    this.vehicleCollider.setHalfExtents({ x: halfW, y: halfH, z: halfL });
    this.vehicleCollider.setTranslation({ x: 0, y: halfH + yShift, z: 0 });
    this.vehicleCollider.setMass(Math.max(500, mass));
  }

  public stepOnce() {
    if (this.freed || this.isStepping) return;
    this.isStepping = true;
    try {
      this.world.step();
    } finally {
      this.isStepping = false;
    }
  }

  public dispose() {
    if (this.freed) return;
    this.freed = true;
    this.dynamicBodies.clear();
    try {
      this.world.free();
    } catch {
      // Ignore if already freed
    }
  }
}
