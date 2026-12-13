import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeVehiclePerformance, getVehicleSpec, DEFAULT_TUNING } from '../../data/vehicles';
import { BUS_STOP_SPOTS, CAR_WASH_SPOTS, CITY_PARK_SPOTS, GAS_STATIONS, getCityBuildings, getDistrictAt, getRoadSurfaceInfo, STREET_RACE_SPOTS } from '../../data/worldData';
import { useGameStore } from '../../store/useGameStore';
import { useMediaStore } from '../../store/useMediaStore';
import { dynamicObstaclesMap, telemetryRef } from '../../store/telemetry';
import { ProceduralVehicle } from '../vehicles/ProceduralVehicle';
import { PlayerCharacter3D } from '../character/PlayerCharacter3D';
import { soundEngine } from '../../audio/audioEngine';
import { playPnevmaSound } from '../../utils/pnevmaAudio';
import { ensureRapierInit, GamePhysicsWorld, StaticBoxColliderDef } from '../../physics/rapierWorld';

interface VehicleControllerProps {
  vehicleGroupRef: React.MutableRefObject<THREE.Group | null>;
  onFootGroupRef: React.MutableRefObject<THREE.Group | null>;
}

const finiteOr = (v: number, fallback = 0): number => (Number.isFinite(v) ? v : fallback);

export const VehicleController: React.FC<VehicleControllerProps> = ({
  vehicleGroupRef,
  onFootGroupRef,
}) => {
  const physRef = useRef<GamePhysicsWorld | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const wheelSpinRef = useRef(0);
  const steerAngleRef = useRef(0);
  const lastCollisionTime = useRef(0);
  const lastStatsSync = useRef(0);
  const accumDistKm = useRef(0);
  const accumTimeSec = useRef(0);
  const maxSpeedSeen = useRef(0);
  const physAccumulator = useRef(0);

  const pendingSpawnRef = useRef<{ pos: [number, number, number]; rotY: number } | null>({
    pos: [10, 0.5, 24],
    rotY: 0,
  });
  const pendingFlipRef = useRef(false);

  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const vehicleTunings = useGameStore((s) => s.vehicleTunings);
  const character = useGameStore((s) => s.character);
  const spawnRequest = useGameStore((s) => s.spawnRequest);
  const cycleCamera = useGameStore((s) => s.cycleCamera);
  const refuelVehicle = useGameStore((s) => s.refuelVehicle);
  const washVehicle = useGameStore((s) => s.washVehicle);
  const addVehicleDamage = useGameStore((s) => s.addVehicleDamage);
  const damageLevel = useGameStore((s) => s.damageLevel);
  const dirtLevel = useGameStore((s) => s.dirtLevel);
  const setDirtLevel = useGameStore((s) => s.setDirtLevel);
  const recordTopSpeed = useGameStore((s) => s.recordTopSpeed);
  const addStats = useGameStore((s) => s.addStats);
  const settings = useGameStore((s) => s.settings);

  const spec = getVehicleSpec(currentVehicleId);
  const tuning = vehicleTunings[currentVehicleId] || DEFAULT_TUNING('01 A 777 UZ', spec.defaultColor);
  const perf = computeVehiclePerformance(spec, tuning);
  const prevSpeedRef = useRef(0);
  const washTimerRef = useRef(0);
  const [isFoaming, setIsFoaming] = useState(false);

  const [lightsState, setLightsState] = useState({
    headlights: false,
    highBeams: false,
    leftInd: false,
    rightInd: false,
    hazard: false,
    braking: false,
    reversing: false,
  });

  const [inVehicle, setInVehicle] = useState(true);
  const [isWalking, setIsWalking] = useState(false);
  const [isSprinting, setIsSprinting] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const onFootPos = useRef(new THREE.Vector3(10, 0, 24));
  const onFootVelY = useRef(0);
  const onFootGrounded = useRef(true);
  const onFootRotY = useRef(0);
  const parkedCarPos = useRef(new THREE.Vector3(10, 0.5, 24));
  const lastBrakeRev = useRef({ braking: false, reversing: false });

  // Initialize single Rapier Physics World cleanly once
  useEffect(() => {
    let cancelled = false;

    ensureRapierInit().then(() => {
      if (cancelled) return;
      const cityBuildings = getCityBuildings();
      const colliders: StaticBoxColliderDef[] = cityBuildings.map((b) => ({
        x: b.x,
        y: b.h / 2,
        z: b.z,
        hx: b.w / 2,
        hy: b.h / 2,
        hz: b.d / 2,
      }));
      // Landmarks (Chorsu, TV Tower, Tashkent City, Next Mall)
      colliders.push(
        { x: 55, y: 48, z: -65, hx: 16, hy: 48, hz: 16 },
        { x: 240, y: 40, z: -240, hx: 10, hy: 40, hz: 10 },
        { x: -240, y: 12, z: -100, hx: 28, hy: 12, hz: 28 },
        { x: 235, y: 10, z: 220, hx: 30, hy: 10, hz: 24 }
      );
      // Enterable Sergeli Dealership Walls (Back, Left, Right — Front Open!)
      colliders.push(
        { x: -230, y: 6, z: 214.5, hx: 24, hy: 6, hz: 0.5 },
        { x: -253.5, y: 6, z: 230, hx: 0.5, hy: 6, hz: 16 },
        { x: -206.5, y: 6, z: 230, hx: 0.5, hy: 6, hz: 16 }
      );
      // Enclosed Car Wash Side Walls (Open Front & Back Drive-In!)
      for (const cw of CAR_WASH_SPOTS) {
        colliders.push(
          { x: cw.x - 4.2, y: 2.4, z: cw.z, hx: 0.3, hy: 2.4, hz: 7.5 },
          { x: cw.x + 4.2, y: 2.4, z: cw.z, hx: 0.3, hy: 2.4, hz: 7.5 }
        );
      }
      // Gas Station Fuel Pumps & Canopy Pillars (Drive-through lanes remain open!)
      for (const gs of GAS_STATIONS) {
        const cos = Math.cos(gs.rotY);
        const sin = Math.sin(gs.rotY);
        const localParts: [number, number, number, number, number, number][] = [
          [-3.4, 1.1, 0, 0.85, 1.2, 0.7],
          [3.4, 1.1, 0, 0.85, 1.2, 0.7],
          [-8.2, 2.8, -4.4, 0.45, 2.8, 0.45],
          [8.2, 2.8, -4.4, 0.45, 2.8, 0.45],
          [-8.2, 2.8, 4.4, 0.45, 2.8, 0.45],
          [8.2, 2.8, 4.4, 0.45, 2.8, 0.45],
        ];
        for (const [lx, ly, lz, hx, hy, hz] of localParts) {
          colliders.push({
            x: gs.x + lx * cos + lz * sin,
            y: ly,
            z: gs.z - lx * sin + lz * cos,
            hx,
            hy,
            hz,
          });
        }
      }
      // Bus Stop Shelters
      for (const bs of BUS_STOP_SPOTS) {
        colliders.push({ x: bs.x, y: 1.5, z: bs.z, hx: 1.1, hy: 1.5, hz: 3.3 });
      }
      // City Park Central Monuments / Kiosks (Walkways open)
      for (const pk of CITY_PARK_SPOTS) {
        colliders.push({ x: pk.x, y: 3.5, z: pk.z, hx: 4.5, hy: 3.5, hz: 4.5 });
      }
      // Median barriers along Amir Temur Ave
      for (const mz of [-260, -215, -105, -60, 60, 105, 215]) {
        colliders.push({ x: 0, y: 0.45, z: mz, hx: 0.25, hy: 0.5, hz: 18 });
      }

      const initialSpec = getVehicleSpec(useGameStore.getState().currentVehicleId);
      const pw = new GamePhysicsWorld(
        initialSpec.mass,
        initialSpec.width,
        initialSpec.height,
        initialSpec.length,
        colliders,
        [10, 0.5, 24]
      );
      physRef.current = pw;
    });

    return () => {
      cancelled = true;
      soundEngine.stopHorn();
      soundEngine.updateEngine(800, false, false, 1, 'turbo_i4', 'stock', 0, 0, false, false, false, false);
      if (physRef.current) {
        physRef.current.dispose();
        physRef.current = null;
      }
    };
  }, []);

  const avgSusp =
    ((tuning.flSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0) +
      (tuning.frSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0) +
      (tuning.rlSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0) +
      (tuning.rrSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0)) *
    0.25;

  // Update collider size & suspension clearance when switching cars or adjusting pnevma
  useEffect(() => {
    if (physRef.current) {
      physRef.current.updateVehicleDimensions(spec.mass, spec.width, spec.height, spec.length, avgSusp);
    }
  }, [spec.mass, spec.width, spec.height, spec.length, avgSusp]);

  // Sync volume & mixer settings
  useEffect(() => {
    soundEngine.setMixer({
      masterVolume: settings.masterVolume,
      engineVolume: settings.engineVolume,
      hornVolume: settings.hornVolume,
      exhaustVolume: settings.exhaustVolume,
      envVolume: settings.envVolume,
      musicVolume: settings.musicVolume,
      engineEnabled: settings.engineEnabled,
      hornEnabled: settings.hornEnabled,
      exhaustEnabled: settings.exhaustEnabled,
      envEnabled: settings.envEnabled,
      musicEnabled: settings.musicEnabled,
    });
  }, [settings]);

  // Queue Teleport / Spawn handler
  useEffect(() => {
    pendingSpawnRef.current = {
      pos: spawnRequest.pos,
      rotY: spawnRequest.rotY,
    };
    setInVehicle(true);
    telemetryRef.inVehicle = true;
    telemetryRef.speedKmh = 0;
    telemetryRef.rpm = 850;
    telemetryRef.gear = 1;
  }, [spawnRequest]);

  // Keyboard Listeners & Window Focus
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      soundEngine.init();

      if (!keysRef.current[code]) {
        keysRef.current[code] = true;

        if (code === 'KeyC') {
          cycleCamera();
        } else if (code === 'KeyF') {
          setLightsState((prev) => {
            if (!prev.headlights) {
              telemetryRef.headlightsOn = true;
              telemetryRef.highBeamsOn = false;
              return { ...prev, headlights: true, highBeams: false };
            }
            if (!prev.highBeams) {
              telemetryRef.highBeamsOn = true;
              return { ...prev, highBeams: true };
            }
            telemetryRef.headlightsOn = false;
            telemetryRef.highBeamsOn = false;
            return { ...prev, headlights: false, highBeams: false };
          });
        } else if (code === 'KeyG') {
          setLightsState((prev) => {
            const next = !prev.hazard;
            telemetryRef.hazardLights = next;
            return { ...prev, hazard: next };
          });
        } else if (code === 'KeyQ') {
          setLightsState((prev) => {
            const next = !prev.leftInd;
            telemetryRef.leftIndicator = next;
            telemetryRef.rightIndicator = false;
            return { ...prev, leftInd: next, rightInd: false };
          });
        } else if (code === 'KeyZ') {
          setLightsState((prev) => {
            const next = !prev.rightInd;
            telemetryRef.rightIndicator = next;
            telemetryRef.leftIndicator = false;
            return { ...prev, rightInd: next, leftInd: false };
          });
        } else if (code === 'KeyH') {
          soundEngine.startHorn();
        } else if (code === 'KeyP') {
          const state = useGameStore.getState();
          const curT = state.vehicleTunings[state.currentVehicleId];
          const curH = curT?.suspensionHeight ?? 0;
          const nextH = curH < -0.04 ? 0 : -0.10;
          playPnevmaSound(nextH < curH ? 'down' : 'up', 250);
          state.updateTuning(state.currentVehicleId, {
            suspensionHeight: nextH,
            frontSuspensionHeight: nextH,
            rearSuspensionHeight: nextH,
            flSusp: nextH,
            frSusp: nextH,
            rlSusp: nextH,
            rrSusp: nextH,
          });
        } else if (code === 'KeyM') {
          useMediaStore.getState().togglePhone();
        } else if (code === 'KeyT') {
          telemetryRef.trunkOpen = !telemetryRef.trunkOpen;
          soundEngine.playTrunkLatch(telemetryRef.trunkOpen);
        } else if (code === 'KeyR') {
          if (telemetryRef.nearCarWash && !telemetryRef.carWashActive) {
            telemetryRef.carWashActive = true;
            telemetryRef.carWashStage = 'spray';
            washTimerRef.current = 4.0;
            soundEngine.playWashSound();
          } else if (telemetryRef.nearGasStation) {
            refuelVehicle();
            telemetryRef.fuel = 100;
          } else {
            pendingFlipRef.current = true;
          }
        } else if (code === 'KeyB') {
          if (!telemetryRef.inVehicle && telemetryRef.nearShowroomCar) {
            const scId = telemetryRef.nearShowroomCar.vehicleId;
            const state = useGameStore.getState();
            if (state.buyVehicle(scId)) {
              telemetryRef.inspectingShowroomCar = false;
              telemetryRef.inVehicle = true;
              setInVehicle(true);
              state.requestSpawn([-230, 0.5, 255], 0);
            }
          }
        } else if (code === 'KeyE') {
          if (telemetryRef.inVehicle && telemetryRef.nearCarWash && !telemetryRef.carWashActive) {
            telemetryRef.carWashActive = true;
            telemetryRef.carWashStage = 'spray';
            washTimerRef.current = 4.0;
            soundEngine.playWashSound();
            return;
          }
          if (telemetryRef.inVehicle && telemetryRef.nearAvtoservis) {
            useGameStore.getState().repairVehicle();
            telemetryRef.damageLevel = 0;
            soundEngine.playCashSound();
            return;
          }
          if (telemetryRef.inVehicle && telemetryRef.nearRaceSpot) {
            const rs = STREET_RACE_SPOTS.find((r) => r.id === telemetryRef.nearRaceSpot?.id);
            if (rs) {
              useGameStore.getState().startStreetRace({
                id: rs.id,
                name: rs.name,
                type: rs.type,
                wager: 1000,
                startPos: [rs.x, 0.5, rs.z],
                finishPos: [rs.finishX, 0.5, rs.finishZ],
              });
              return;
            }
          }
          if (!telemetryRef.inVehicle && telemetryRef.nearShowroomCar) {
            telemetryRef.inspectingShowroomCar = !telemetryRef.inspectingShowroomCar;
            return;
          }
          setInVehicle((currentlyIn) => {
            if (currentlyIn) {
              const [px, py, pz] = telemetryRef.playerPos;
              parkedCarPos.current.set(px, py, pz);
              const sideOffset = new THREE.Vector3(2.1, 0, 0).applyAxisAngle(
                new THREE.Vector3(0, 1, 0),
                telemetryRef.playerRotY
              );
              onFootPos.current.set(px + sideOffset.x, 0, pz + sideOffset.z);
              onFootRotY.current = telemetryRef.playerRotY;
              telemetryRef.inVehicle = false;
              return false;
            } else {
              const dist = onFootPos.current.distanceTo(parkedCarPos.current);
              if (dist < 7.0) {
                telemetryRef.inVehicle = true;
                soundEngine.playStartup();
                return true;
              }
              return false;
            }
          });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === 'KeyH') {
        soundEngine.stopHorn();
      }
    };

    const onBlur = () => {
      keysRef.current = {};
      soundEngine.stopHorn();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [cycleCamera, refuelVehicle]);

  const tempVec = useRef(new THREE.Vector3());
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const quat = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  // Single unified physics + visual update loop (fixed 60Hz accumulator)
  useFrame((state, rawDelta) => {
    const frameDt = Math.min(Math.max(rawDelta, 0.001), 0.05);
    const keys = keysRef.current;

    if (!inVehicle) {
      if (telemetryRef.inspectingShowroomCar) return;
      const ti = telemetryRef.touchInput;
      const fwd =
        (keys['KeyW'] || keys['ArrowUp'] || ti.gas ? 1 : 0) -
        (keys['KeyS'] || keys['ArrowDown'] || ti.brake ? 1 : 0);
      const strafe =
        (keys['KeyD'] || keys['ArrowRight'] || ti.right ? 1 : 0) -
        (keys['KeyA'] || keys['ArrowLeft'] || ti.left ? 1 : 0);
      const sprinting = !!(keys['ShiftLeft'] || keys['ShiftRight']);
      const jumpPressed = !!(keys['Space'] || ti.handbrake);

      const camYaw = telemetryRef.orbitYawOffset;
      const moveX = Math.sin(camYaw) * fwd - Math.cos(camYaw) * strafe;
      const moveZ = Math.cos(camYaw) * fwd + Math.sin(camYaw) * strafe;
      const moveLen = Math.hypot(moveX, moveZ);
      const walking = moveLen > 0.05;

      if (walking !== isWalking) setIsWalking(walking);
      if (sprinting !== isSprinting) setIsSprinting(sprinting);

      if (walking) {
        const moveSpeed = sprinting ? 11.2 : 5.2;
        onFootPos.current.x += (moveX / moveLen) * moveSpeed * frameDt;
        onFootPos.current.z += (moveZ / moveLen) * moveSpeed * frameDt;
        const targetRot = Math.atan2(moveX, moveZ);
        let diff = targetRot - onFootRotY.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        onFootRotY.current += diff * Math.min(1, frameDt * 12);
      }

      // Ground height check (uses shared bridge deck/ramp elevation)
      const groundY = getRoadSurfaceInfo(onFootPos.current.x, onFootPos.current.z).y;

      if (jumpPressed && onFootGrounded.current) {
        onFootVelY.current = 8.2;
        onFootGrounded.current = false;
        setIsJumping(true);
      }

      onFootVelY.current -= 22.0 * frameDt;
      onFootPos.current.y += onFootVelY.current * frameDt;

      if (onFootPos.current.y <= groundY) {
        onFootPos.current.y = groundY;
        onFootVelY.current = 0;
        if (!onFootGrounded.current) {
          onFootGrounded.current = true;
          setIsJumping(false);
        }
      }

      if (onFootGroupRef.current) {
        onFootGroupRef.current.position.copy(onFootPos.current);
        onFootGroupRef.current.rotation.y = onFootRotY.current;
      }

      telemetryRef.playerPos = [onFootPos.current.x, onFootPos.current.y, onFootPos.current.z];
      telemetryRef.playerRotY = onFootRotY.current;
      telemetryRef.speedKmh = walking ? (sprinting ? 22 : 6) : 0;
      soundEngine.updateEngine(800, false, false, 1, spec.audioProfile, tuning.exhaustProfile, tuning.turboStage, 0, telemetryRef.ypxAlert, false, false, false);
      return;
    }

    const pw = physRef.current;
    if (!pw) return;
    const rb = pw.vehicleBody;

    // Handle queued spawn
    if (pendingSpawnRef.current) {
      const { pos: sp, rotY } = pendingSpawnRef.current;
      pendingSpawnRef.current = null;
      const sx = finiteOr(sp[0], 10);
      const sy = Math.max(0.35, finiteOr(sp[1], 0.5));
      const sz = finiteOr(sp[2], 24);
      rb.setTranslation({ x: sx, y: sy, z: sz }, true);
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), finiteOr(rotY, 0));
      rb.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    }

    // Handle queued flip/recovery
    if (pendingFlipRef.current) {
      pendingFlipRef.current = false;
      const t = rb.translation();
      rb.setTranslation(
        { x: finiteOr(t.x, 10), y: Math.max(1.2, finiteOr(t.y, 0.5) + 0.8), z: finiteOr(t.z, 24) },
        true
      );
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      const q = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        finiteOr(telemetryRef.playerRotY, 0)
      );
      rb.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    }

    const fixedDt = 1 / 60;
    physAccumulator.current = Math.min(physAccumulator.current + frameDt, fixedDt * 3);

    while (physAccumulator.current >= fixedDt) {
      physAccumulator.current -= fixedDt;

      const pos = rb.translation();
      const rot = rb.rotation();
      const linVel = rb.linvel();
      const angVel = rb.angvel();

      if (
        !Number.isFinite(pos.x) ||
        !Number.isFinite(pos.y) ||
        !Number.isFinite(pos.z) ||
        !Number.isFinite(linVel.x) ||
        !Number.isFinite(linVel.y) ||
        !Number.isFinite(linVel.z)
      ) {
        rb.setTranslation({ x: 10, y: 0.5, z: 24 }, true);
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
        rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
        rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
        break;
      }

      if (pos.y < -0.15) {
        rb.setTranslation({ x: pos.x, y: 0.35, z: pos.z }, true);
        rb.setLinvel({ x: linVel.x, y: 0, z: linVel.z }, true);
      }

      quat.current
        .set(finiteOr(rot.x, 0), finiteOr(rot.y, 0), finiteOr(rot.z, 0), finiteOr(rot.w, 1))
        .normalize();

      const ti = telemetryRef.touchInput;
      const accelInput = keys['KeyW'] || keys['ArrowUp'] || ti.gas ? 1 : 0;
      const brakeInput = keys['KeyS'] || keys['ArrowDown'] || ti.brake ? 1 : 0;
      const keyLeft = keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0;
      const keyRight = keys['KeyD'] || keys['ArrowRight'] ? 1 : 0;
      const handbrakeInput = keys['Space'] || ti.handbrake ? 1 : 0;

      // Smooth analog-like steering ramp-up for touch buttons with instant release centering
      const touchSteerTarget = (ti.left ? 1 : 0) - (ti.right ? 1 : 0);
      if (touchSteerTarget !== 0) {
        ti.steerValue = THREE.MathUtils.lerp(ti.steerValue, touchSteerTarget, fixedDt * 8.5);
      } else {
        ti.steerValue = Math.abs(ti.steerValue) < 0.04 ? 0 : THREE.MathUtils.lerp(ti.steerValue, 0, fixedDt * 18);
      }
      const combinedSteerInput =
        keyLeft !== 0 || keyRight !== 0 ? keyLeft - keyRight : ti.steerValue;

      forwardVec.current.set(0, 0, 1).applyQuaternion(quat.current).normalize();
      rightVec.current.set(1, 0, 0).applyQuaternion(quat.current).normalize();

      const velVec = tempVec.current.set(linVel.x, linVel.y, linVel.z);
      const forwardSpeed = finiteOr(velVec.dot(forwardVec.current), 0);
      const lateralSpeed = finiteOr(velVec.dot(rightVec.current), 0);
      const speedKmh = finiteOr(Math.abs(forwardSpeed) * 3.6, 0);

      const grounded = pos.y < 18.0;
      const targetSteer = combinedSteerInput * spec.maxSteerAngle;
      steerAngleRef.current = finiteOr(
        THREE.MathUtils.lerp(finiteOr(steerAngleRef.current, 0), targetSteer, fixedDt * 9),
        0
      );

      if (accelInput > 0 && telemetryRef.fuel > 0) {
        telemetryRef.fuel = Math.max(0, telemetryRef.fuel - fixedDt * (spec.isEV ? 0.08 : 0.14));
      }

      const hasFuel = telemetryRef.fuel > 0.1;
      let driveForce = 0;
      const isReversing = forwardSpeed < -0.5 && brakeInput > 0;
      const isBraking = (forwardSpeed > 0.8 && brakeInput > 0) || handbrakeInput > 0;

      if (grounded && hasFuel) {
        if (accelInput > 0 && speedKmh < perf.maxSpeedKmh) {
          const speedRatio = speedKmh / Math.max(1, perf.maxSpeedKmh);
          const torqueMult = spec.isEV ? 1.15 - speedRatio * 0.35 : 1.0 - speedRatio * 0.25;
          driveForce = perf.accelForce * torqueMult;
        } else if (brakeInput > 0) {
          if (forwardSpeed > 0.8) {
            driveForce = -spec.brakeForce;
          } else if (speedKmh < 55) {
            driveForce = -perf.accelForce * 0.62;
          }
        }
      }

      if (driveForce !== 0 && Number.isFinite(driveForce)) {
        rb.applyImpulse(
          {
            x: forwardVec.current.x * driveForce * fixedDt,
            y: 0,
            z: forwardVec.current.z * driveForce * fixedDt,
          },
          true
        );
      } else if (grounded && Math.abs(forwardSpeed) > 0.05) {
        // Gentle rolling resistance when coasting
        const rollDrag = finiteOr(-forwardSpeed * spec.mass * fixedDt * 0.28, 0);
        rb.applyImpulse(
          {
            x: forwardVec.current.x * rollDrag,
            y: 0,
            z: forwardVec.current.z * rollDrag,
          },
          true
        );
      }

      telemetryRef.wPressed = accelInput > 0;
      telemetryRef.sPressed = brakeInput > 0;
      telemetryRef.aPressed = keyLeft > 0 || ti.left;
      telemetryRef.dPressed = keyRight > 0 || ti.right;
      telemetryRef.engineForce = Math.round(driveForce);
      telemetryRef.forwardVel = forwardSpeed;
      telemetryRef.physicsStatus = 'ACTIVE (RAPIER 60Hz)';

      // Heavy Bass Rapier Chassis & Suspension Micro-Vibration (at 80%-100% Samboofer Gain)
      const media = useMediaStore.getState();
      if (
        grounded &&
        tuning.kalonkaSetup &&
        tuning.kalonkaSetup !== 'none' &&
        media.isPlaying &&
        !media.muted &&
        media.bassGain >= 80
      ) {
        const bNorm = media.bassGain / 100;
        const tNow = performance.now() * 0.001;
        rb.applyImpulse({ x: 0, y: Math.sin(tNow * 38) * 32 * bNorm, z: 0 }, true);
        rb.applyTorqueImpulse(
          {
            x: Math.sin(tNow * 42) * 16 * bNorm,
            y: 0,
            z: Math.cos(tNow * 34) * 20 * bNorm,
          },
          true
        );
      }

      if (grounded) {
        const tireGripBonus = tuning.tireProfile === 'sport_semi' ? 1.12 : tuning.tireProfile === 'offroad_thick' ? 0.96 : 1.0;
        const stanceGripMod = avgSusp < 0 ? 1.06 : avgSusp > 0.06 ? 0.92 : 1.0;
        const grip =
          (handbrakeInput > 0
            ? spec.gripFactor * 0.32
            : spec.gripFactor * (2.2 / Math.max(0.2, spec.driftFactor))) *
          tireGripBonus *
          stanceGripMod;
        const lateralImpulse = finiteOr(
          -lateralSpeed * spec.mass * Math.min(1, grip * fixedDt * 4.5),
          0
        );
        if (lateralImpulse !== 0) {
          rb.applyImpulse(
            {
              x: rightVec.current.x * lateralImpulse,
              y: 0,
              z: rightVec.current.z * lateralImpulse,
            },
            true
          );
        }
      }

      if (handbrakeInput > 0 && grounded) {
        rb.applyImpulse(
          {
            x: -linVel.x * spec.mass * fixedDt * 1.4,
            y: 0,
            z: -linVel.z * spec.mass * fixedDt * 1.4,
          },
          true
        );
      }

      if (grounded && Math.abs(forwardSpeed) > 0.2) {
        const steerDir = forwardSpeed >= 0 ? 1 : -1;
        const speedSteerFactor = Math.min(1, Math.abs(forwardSpeed) / 2.5);
        const highSpeedDamp = 1 / (1 + speedKmh * 0.012);
        const targetYawRate = finiteOr(
          steerAngleRef.current * 4.4 * steerDir * speedSteerFactor * highSpeedDamp,
          0
        );
        rb.setAngvel(
          {
            x: finiteOr(angVel.x * 0.85, 0),
            y: finiteOr(THREE.MathUtils.lerp(finiteOr(angVel.y, 0), targetYawRate, fixedDt * 10), 0),
            z: finiteOr(angVel.z * 0.85, 0),
          },
          true
        );
      }

      // Sync dynamic traffic/bus/police colliders and step physics once
      if (dynamicObstaclesMap.size > 0) {
        pw.syncDynamicObstacles(Array.from(dynamicObstaclesMap.values()));
      }
      pw.stepOnce();

      lastBrakeRev.current = { braking: isBraking, reversing: isReversing };
    }

    // Read final state after step for rendering, HUD, and audio
    const finalPos = rb.translation();
    const finalRot = rb.rotation();
    const finalVel = rb.linvel();

    if (
      !Number.isFinite(finalPos.x) ||
      !Number.isFinite(finalPos.y) ||
      !Number.isFinite(finalPos.z)
    ) {
      return;
    }

    quat.current
      .set(
        finiteOr(finalRot.x, 0),
        finiteOr(finalRot.y, 0),
        finiteOr(finalRot.z, 0),
        finiteOr(finalRot.w, 1)
      )
      .normalize();
    euler.current.setFromQuaternion(quat.current, 'YXZ');

    if (vehicleGroupRef.current) {
      vehicleGroupRef.current.position.set(finalPos.x, finalPos.y, finalPos.z);
      vehicleGroupRef.current.quaternion.copy(quat.current);
    }

    forwardVec.current.set(0, 0, 1).applyQuaternion(quat.current).normalize();
    rightVec.current.set(1, 0, 0).applyQuaternion(quat.current).normalize();
    const velVec = tempVec.current.set(
      finiteOr(finalVel.x, 0),
      finiteOr(finalVel.y, 0),
      finiteOr(finalVel.z, 0)
    );
    const forwardSpeed = finiteOr(velVec.dot(forwardVec.current), 0);
    const lateralSpeed = finiteOr(velVec.dot(rightVec.current), 0);
    const speedKmh = finiteOr(Math.abs(forwardSpeed) * 3.6, 0);

    wheelSpinRef.current = finiteOr(
      wheelSpinRef.current + (forwardSpeed / Math.max(0.15, spec.wheelRadius)) * frameDt,
      0
    );

    const numGears = Math.max(1, spec.gears);
    const accelInput = keys['KeyW'] || keys['ArrowUp'] ? 1 : 0;
    const isReversing = lastBrakeRev.current.reversing;
    let gear = 1;
    if (isReversing) gear = -1;
    else if (spec.isEV) gear = 1;
    else {
      const gearStep = Math.max(10, spec.maxSpeedKmh / numGears);
      gear = Math.min(numGears, Math.max(1, Math.ceil(speedKmh / gearStep)));
    }
    const gearMinSpeed = gear <= 1 ? 0 : ((gear - 1) * spec.maxSpeedKmh) / numGears;
    const gearMaxSpeed = (Math.max(1, gear) * spec.maxSpeedKmh) / numGears;
    const gearNorm = Math.max(
      0,
      Math.min(1, (speedKmh - gearMinSpeed) / Math.max(15, gearMaxSpeed - gearMinSpeed))
    );
    const targetRpm = isReversing
      ? 1400 + (speedKmh / 55) * 3200
      : 850 + gearNorm * 5400 + (accelInput > 0 ? 450 : 0);

    const slipRatio = Math.abs(lateralSpeed) / Math.max(3, Math.abs(forwardSpeed));
    const isDrifting = finalPos.y < 14 && speedKmh > 25 && slipRatio > 0.28;
    if (isDrifting) {
      telemetryRef.driftPoints += Math.round(speedKmh * slipRatio * frameDt * 12);
    }

    const district = getDistrictAt(finalPos.x, finalPos.z);
    let nearGas = false;
    for (const gs of GAS_STATIONS) {
      if (Math.hypot(finalPos.x - gs.x, finalPos.z - gs.z) < 16.5) {
        nearGas = true;
        break;
      }
    }

    let nearWash = false;
    for (const cw of CAR_WASH_SPOTS) {
      if (Math.hypot(finalPos.x - cw.x, finalPos.z - cw.z) < 9) {
        nearWash = true;
        break;
      }
    }

    // Collision impact damage detection
    const speedDelta = prevSpeedRef.current - speedKmh;
    if (speedDelta > 18 && state.clock.elapsedTime * 1000 - lastCollisionTime.current > 450) {
      lastCollisionTime.current = state.clock.elapsedTime * 1000;
      const dmg = Math.min(28, Math.round((speedDelta - 14) * 0.55));
      addVehicleDamage(dmg);
      soundEngine.playCollision(Math.min(1, dmg / 20));
    }
    prevSpeedRef.current = speedKmh;

    // Car Wash 4-second sequence
    if (telemetryRef.carWashActive) {
      washTimerRef.current -= frameDt;
      const rem = washTimerRef.current;
      if (rem > 3.0) {
        telemetryRef.carWashStage = 'spray';
        if (isFoaming) setIsFoaming(false);
      } else if (rem > 1.8) {
        telemetryRef.carWashStage = 'foam';
        if (!isFoaming) setIsFoaming(true);
      } else if (rem > 0.7) {
        telemetryRef.carWashStage = 'rinse';
        if (isFoaming) setIsFoaming(false);
      } else if (rem > 0) {
        telemetryRef.carWashStage = 'dry';
      } else {
        telemetryRef.carWashActive = false;
        telemetryRef.carWashStage = 'idle';
        telemetryRef.dirtLevel = 0;
        if (isFoaming) setIsFoaming(false);
        washVehicle();
      }
    }

    // Gradual dirt buildup when driving
    if (speedKmh > 12 && !telemetryRef.carWashActive) {
      telemetryRef.dirtLevel = Math.min(100, telemetryRef.dirtLevel + frameDt * 0.35);
    }

    const boostNorm = accelInput > 0 ? Math.max(0, (telemetryRef.rpm - 1800) / 4500) : 0;
    telemetryRef.turboBoostPsi = spec.isEV ? 0 : Number((boostNorm * perf.maxBoostPsi).toFixed(1));
    telemetryRef.damageLevel = damageLevel;
    telemetryRef.speedKmh = speedKmh;
    telemetryRef.rpm = finiteOr(
      THREE.MathUtils.lerp(finiteOr(telemetryRef.rpm, 850), finiteOr(targetRpm, 850), frameDt * 8),
      850
    );
    telemetryRef.gear = gear;
    telemetryRef.braking = lastBrakeRev.current.braking;
    telemetryRef.reversing = isReversing;
    telemetryRef.handbrake = !!(keys['Space']);
    telemetryRef.steerAngle = steerAngleRef.current;
    telemetryRef.playerPos = [finalPos.x, finalPos.y, finalPos.z];
    telemetryRef.playerRotY = finiteOr(euler.current.y, 0);
    telemetryRef.currentDistrict = district.name;
    telemetryRef.speedLimit = district.speedLimit;
    telemetryRef.isDrifting = isDrifting;
    telemetryRef.nearGasStation = nearGas;
    telemetryRef.nearCarWash = nearWash;

    if (
      lastBrakeRev.current.braking !== lightsState.braking ||
      lastBrakeRev.current.reversing !== lightsState.reversing
    ) {
      setLightsState((prev) => ({
        ...prev,
        braking: lastBrakeRev.current.braking,
        reversing: lastBrakeRev.current.reversing,
      }));
    }

    const tireSlip = isDrifting || (telemetryRef.handbrake && speedKmh > 18) ? Math.min(1, slipRatio) : 0;
    const indActive = lightsState.leftInd || lightsState.rightInd || lightsState.hazard;
    const blinkOn = Math.floor(state.clock.elapsedTime * 3.2) % 2 === 0;
    soundEngine.updateEngine(
      telemetryRef.rpm,
      accelInput > 0,
      telemetryRef.braking,
      gear,
      spec.audioProfile,
      tuning.exhaustProfile || 'stock',
      tuning.turboStage || 0,
      tireSlip,
      telemetryRef.ypxAlert,
      true,
      indActive,
      blinkOn
    );

    if (speedKmh > 2) {
      accumDistKm.current += (speedKmh / 3600) * frameDt;
      accumTimeSec.current += frameDt;
      if (speedKmh > maxSpeedSeen.current) maxSpeedSeen.current = speedKmh;
    }

    if (state.clock.elapsedTime - lastStatsSync.current > 2.0) {
      lastStatsSync.current = state.clock.elapsedTime;
      if (accumDistKm.current > 0 || accumTimeSec.current > 0) {
        addStats({
          totalDistanceKm: accumDistKm.current,
          totalPlayTimeSec: accumTimeSec.current,
        });
        accumDistKm.current = 0;
        accumTimeSec.current = 0;
      }
      if (maxSpeedSeen.current > 0) {
        recordTopSpeed(maxSpeedSeen.current);
      }
      if (Math.abs(telemetryRef.dirtLevel - dirtLevel) > 4) {
        setDirtLevel(Math.round(telemetryRef.dirtLevel));
      }
    }
  });

  return (
    <>
      <group ref={vehicleGroupRef} position={[10, 0.5, 24]}>
        <ProceduralVehicle
          spec={spec}
          tuning={tuning}
          wheelSpinRef={wheelSpinRef}
          steerAngleRef={steerAngleRef}
          headlightsOn={lightsState.headlights}
          highBeamsOn={lightsState.highBeams}
          leftIndicator={lightsState.leftInd}
          rightIndicator={lightsState.rightInd}
          hazardLights={lightsState.hazard}
          braking={lightsState.braking}
          reversing={lightsState.reversing}
          enableSpotlights={true}
          damageLevel={damageLevel}
          dirtLevel={dirtLevel}
          isFoaming={isFoaming}
        />
      </group>

      {!inVehicle && (
        <group ref={onFootGroupRef} position={[onFootPos.current.x, onFootPos.current.y, onFootPos.current.z]}>
          <PlayerCharacter3D
            config={character}
            isWalking={isWalking}
            isSprinting={isSprinting}
            isJumping={isJumping}
          />
        </group>
      )}
    </>
  );
};
