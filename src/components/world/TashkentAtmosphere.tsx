import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { getRoadSurfaceInfo } from '../../data/worldData';
import { dynamicObstaclesMap, trafficLightRef } from '../../store/telemetry';
import { ProceduralVehicle } from '../vehicles/ProceduralVehicle';

interface BusRouteDef {
  id: number;
  route: string;
  destination: string;
  color: string;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  stopTimer: number;
  doorOpen: number; // 0..1
  lastStopZ: number;
}

const BUS_ROUTES: Omit<BusRouteDef, 'stopTimer' | 'doorOpen' | 'lastStopZ'>[] = [
  { id: 0, route: '93', destination: 'YUNUSOBOD - CHORSU', color: '#65a30d', x: -4.8, z: -260, dir: 1, speed: 10.5 },
  { id: 1, route: '117', destination: 'SERGELI - AMIR TEMUR', color: '#16a34a', x: 4.8, z: 220, dir: -1, speed: 10.0 },
  { id: 2, route: '130', destination: 'MAGIC CITY - OLMAZOR', color: '#65a30d', x: 155.2, z: -120, dir: 1, speed: 11.0 },
  { id: 3, route: '110', destination: 'TASHKENT CITY - QOYLIQ', color: '#0284c7', x: 164.8, z: 140, dir: -1, speed: 10.5 },
  { id: 4, route: '133', destination: 'CHILONZOR - TV TOWER', color: '#65a30d', x: -164.8, z: -80, dir: 1, speed: 10.0 },
  { id: 5, route: '184', destination: 'BEKTEMIR - CHORSU', color: '#15803d', x: -155.2, z: 180, dir: -1, speed: 10.2 },
  { id: 6, route: '104', destination: 'NEXT MALL - AEROPORT', color: '#65a30d', x: -4.8, z: 40, dir: 1, speed: 10.8 },
  { id: 7, route: '68', destination: 'YANGI TOSHKENT - MARKAZ', color: '#0d9488', x: 4.8, z: -140, dir: -1, speed: 10.5 },
  { id: 8, route: '50', destination: 'CHIMGAN - AMIR TEMUR', color: '#65a30d', x: 155.2, z: 280, dir: 1, speed: 11.0 },
];

const BUS_STOP_Z = [-240, -80, 80, 220];

interface PedestrianState {
  id: number;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  axis: 'x' | 'z';
  mode: 'walk' | 'wait' | 'sit';
  shirtColor: string;
  pantsColor: string;
  skinTone: string;
  scaleY: number;
  isWoman: boolean;
}

function createBusLedTexture(route: string, destination: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 512, 96);

  ctx.fillStyle = '#f59e0b';
  ctx.font = '900 54px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(route, 14, 50);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 30px Inter, sans-serif';
  ctx.fillText(`${destination}   •   ${destination}`, 118, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export const TashkentAtmosphere: React.FC = () => {
  const buses = useMemo<BusRouteDef[]>(
    () =>
      BUS_ROUTES.map((b) => ({
        ...b,
        stopTimer: 0,
        doorOpen: 0,
        lastStopZ: 9999,
      })),
    []
  );

  const pedestrians = useMemo<PedestrianState[]>(() => {
    const shirts = ['#1e293b', '#f8fafc', '#0284c7', '#dc2626', '#0f766e', '#7c3aed', '#d97706'];
    const pants = ['#0f172a', '#1e293b', '#334155', '#27272a'];
    const skins = ['#e0ac69', '#d2996c', '#f1c27d'];
    const arr: PedestrianState[] = [];
    for (let i = 0; i < 20; i++) {
      const isWait = i < 6;
      const isSit = i >= 6 && i < 9;
      arr.push({
        id: i,
        x: isWait
          ? (i % 2 === 0 ? 13.5 : -13.5)
          : isSit
            ? 14.5
            : i % 2 === 0
              ? 13.5 + (i % 3) * 0.6
              : -13.5 - (i % 3) * 0.6,
        z: isWait
          ? BUS_STOP_Z[i % BUS_STOP_Z.length]
          : isSit
            ? -80 + (i - 6) * 1.5
            : -220 + i * 24,
        dir: i % 2 === 0 ? 1 : -1,
        speed: isWait || isSit ? 0 : 1.3 + (i % 4) * 0.25,
        axis: i > 15 ? 'x' : 'z',
        mode: isWait ? 'wait' : isSit ? 'sit' : 'walk',
        shirtColor: shirts[i % shirts.length],
        pantsColor: pants[i % pants.length],
        skinTone: skins[i % skins.length],
        scaleY: 0.92 + (i % 4) * 0.04,
        isWoman: i % 3 === 0,
      });
    }
    return arr;
  }, []);

  const parkedCars = useMemo(
    () => [
      { id: 'chevrolet_malibu_2_xl', color: '#08080a', pos: [14.5, 0.05, -25] as [number, number, number], rotY: 0 },
      { id: 'chevrolet_malibu_2_xl', color: '#18181b', pos: [14.5, 0.05, -34] as [number, number, number], rotY: 0 },
      { id: 'chevrolet_malibu_2_xl', color: '#f4f4f5', pos: [-14.5, 0.05, 42] as [number, number, number], rotY: Math.PI },
      { id: 'chevrolet_malibu_2_xl', color: '#f8fafc', pos: [-14.5, 0.05, 50] as [number, number, number], rotY: Math.PI },
      { id: 'chevrolet_malibu_2_xl', color: '#334155', pos: [215, 0.05, 250] as [number, number, number], rotY: Math.PI / 2 },
      { id: 'chevrolet_malibu_2_xl', color: '#08080a', pos: [223, 0.05, 250] as [number, number, number], rotY: Math.PI / 2 },
    ],
    []
  );

  useEffect(() => {
    return () => {
      for (const b of buses) dynamicObstaclesMap.delete(`bus_${b.id}`);
      parkedCars.forEach((_, idx) => dynamicObstaclesMap.delete(`parked_${idx}`));
    };
  }, [buses, parkedCars]);

  // Register static parked car colliders
  useEffect(() => {
    parkedCars.forEach((pc, idx) => {
      const spec = getVehicleSpec(pc.id);
      dynamicObstaclesMap.set(`parked_${idx}`, {
        id: `parked_${idx}`,
        x: pc.pos[0],
        y: pc.pos[1],
        z: pc.pos[2],
        rotY: pc.rotY,
        hx: spec.width * 0.46,
        hy: spec.height * 0.45,
        hz: spec.length * 0.46,
      });
    });
  }, [parkedCars]);

  return (
    <group>
      {buses.map((b) => (
        <TashkentBus key={b.id} bus={b} />
      ))}

      {pedestrians.map((p) => (
        <RealisticPedestrian key={p.id} ped={p} />
      ))}

      {parkedCars.map((pc, idx) => {
        const spec = getVehicleSpec(pc.id);
        const tuning = DEFAULT_TUNING(`01 P ${200 + idx} UZ`, pc.color);
        return (
          <group key={`parked-${idx}`} position={pc.pos} rotation={[0, pc.rotY, 0]}>
            <ProceduralVehicle spec={spec} tuning={tuning} />
          </group>
        );
      })}
    </group>
  );
};

const TashkentBus: React.FC<{ bus: BusRouteDef }> = ({ bus }) => {
  const ref = useRef<THREE.Group>(null);
  const doorFrontRef = useRef<THREE.Mesh>(null);
  const doorRearRef = useRef<THREE.Mesh>(null);
  const ledTex = useMemo(() => createBusLedTexture(bus.route, bus.destination), [bus.route, bus.destination]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Scroll LED text smoothly
    ledTex.offset.x = (ledTex.offset.x + dt * 0.14) % 1;

    // Bus Stop State Machine
    let currentSpeed = bus.speed;
    if (bus.stopTimer > 0) {
      bus.stopTimer -= dt;
      currentSpeed = 0;
      bus.doorOpen = THREE.MathUtils.lerp(bus.doorOpen, 1, dt * 6);
    } else {
      bus.doorOpen = THREE.MathUtils.lerp(bus.doorOpen, 0, dt * 6);

      // Check if approaching a bus stop
      for (const sz of BUS_STOP_Z) {
        if (Math.abs(bus.z - sz) < 2.2 && Math.abs(bus.lastStopZ - sz) > 10) {
          bus.stopTimer = 3.5;
          bus.lastStopZ = sz;
          currentSpeed = 0;
          break;
        }
      }

      // Obey traffic lights at intersections
      const isRed = trafficLightRef.phase === 2 || trafficLightRef.phase === 3;
      if (isRed) {
        for (const ic of [-160, 0, 160]) {
          const d = (ic - bus.z) * bus.dir;
          if (d > 14 && d < 24) {
            currentSpeed = 0;
            break;
          }
        }
      }
    }

    bus.z += currentSpeed * bus.dir * dt;
    if (bus.z > 360) {
      bus.z = -360;
      bus.lastStopZ = 9999;
    }
    if (bus.z < -360) {
      bus.z = 360;
      bus.lastStopZ = 9999;
    }

    const rotY = bus.dir > 0 ? 0 : Math.PI;
    const surface = getRoadSurfaceInfo(bus.x, bus.z);
    const localPitchX = -Math.atan(bus.dir * surface.slopeZ);

    if (ref.current) {
      ref.current.position.set(bus.x, surface.y, bus.z);
      ref.current.rotation.order = 'YXZ';
      ref.current.rotation.set(localPitchX, rotY, 0);
    }
    if (doorFrontRef.current) doorFrontRef.current.position.z = 3.6 + bus.doorOpen * 0.85;
    if (doorRearRef.current) doorRearRef.current.position.z = -1.2 + bus.doorOpen * 0.85;

    dynamicObstaclesMap.set(`bus_${bus.id}`, {
      id: `bus_${bus.id}`,
      x: bus.x,
      y: surface.y,
      z: bus.z,
      rotY,
      hx: 1.3,
      hy: 1.5,
      hz: 5.3,
    });
  });

  return (
    <group ref={ref}>
      {/* Main Bus Body */}
      <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 2.7, 10.6]} />
        <meshStandardMaterial color={bus.color} roughness={0.32} metalness={0.22} />
      </mesh>
      {/* Tinted Windows */}
      <mesh position={[0, 2.05, 0.2]}>
        <boxGeometry args={[2.54, 1.05, 9.8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.08} metalness={0.4} transparent opacity={0.78} />
      </mesh>
      {/* Interior Passenger Seats (Visible through glass) */}
      {[-3.2, -1.8, -0.4, 1.0, 2.4].map((sz, i) => (
        <React.Fragment key={`bseat-${i}`}>
          <mesh position={[-0.75, 1.3, sz]}>
            <boxGeometry args={[0.6, 0.65, 0.45]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.8} />
          </mesh>
          <mesh position={[0.75, 1.3, sz]}>
            <boxGeometry args={[0.6, 0.65, 0.45]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.8} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Front Windshield */}
      <mesh position={[0, 1.95, 5.32]}>
        <boxGeometry args={[2.25, 1.3, 0.05]} />
        <meshStandardMaterial color="#090d14" roughness={0.1} transparent opacity={0.65} />
      </mesh>
      {/* Scrolling Electronic LED Route & Destination Display */}
      <mesh position={[0, 2.82, 5.33]}>
        <planeGeometry args={[1.95, 0.36]} />
        <meshStandardMaterial map={ledTex} emissiveMap={ledTex} emissive="#ffffff" emissiveIntensity={1.6} />
      </mesh>
      {/* Sliding Bus Doors (Right side) */}
      <mesh ref={doorFrontRef} position={[-1.27, 1.45, 3.6]}>
        <boxGeometry args={[0.06, 2.2, 1.1]} />
        <meshStandardMaterial color="#18181b" roughness={0.3} />
      </mesh>
      <mesh ref={doorRearRef} position={[-1.27, 1.45, -1.2]}>
        <boxGeometry args={[0.06, 2.2, 1.1]} />
        <meshStandardMaterial color="#18181b" roughness={0.3} />
      </mesh>
      {/* Headlights */}
      {[-0.9, 0.9].map((hx, i) => (
        <mesh key={i} position={[hx, 0.72, 5.32]}>
          <boxGeometry args={[0.35, 0.18, 0.05]} />
          <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={2.2} />
        </mesh>
      ))}
      {/* Side Mirrors */}
      {[-1.38, 1.38].map((mx, i) => (
        <mesh key={i} position={[mx, 2.15, 5.1]}>
          <boxGeometry args={[0.16, 0.35, 0.14]} />
          <meshStandardMaterial color="#18181b" />
        </mesh>
      ))}
      {/* 4 Wheels */}
      {[3.4, -3.4].map((wz, i) =>
        [1.15, -1.15].map((wx, j) => (
          <mesh key={`${i}-${j}`} position={[wx, 0.48, wz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.48, 0.48, 0.32, 16]} />
            <meshStandardMaterial color="#18181b" roughness={0.85} />
          </mesh>
        ))
      )}
    </group>
  );
};

const RealisticPedestrian: React.FC<{ ped: PedestrianState }> = ({ ped }) => {
  const ref = useRef<THREE.Group>(null);
  const lLegRef = useRef<THREE.Mesh>(null);
  const rLegRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (ped.mode === 'walk') {
      if (ped.axis === 'z') {
        ped.z += ped.speed * ped.dir * dt;
        if (ped.z > 270) ped.dir = -1;
        if (ped.z < -270) ped.dir = 1;
      } else {
        ped.x += ped.speed * ped.dir * dt;
        if (ped.x > 260) ped.dir = -1;
        if (ped.x < -260) ped.dir = 1;
      }
    }

    const swing = ped.mode === 'walk' ? Math.sin(clock.elapsedTime * 7 + ped.id) * 0.45 : 0;
    if (lLegRef.current) lLegRef.current.rotation.x = ped.mode === 'sit' ? -1.4 : swing;
    if (rLegRef.current) rLegRef.current.rotation.x = ped.mode === 'sit' ? -1.4 : -swing;

    if (ref.current) {
      ref.current.position.set(ped.x, ped.mode === 'sit' ? -0.28 : 0, ped.z);
      ref.current.rotation.y =
        ped.axis === 'z' ? (ped.dir > 0 ? 0 : Math.PI) : ped.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  });

  return (
    <group ref={ref} scale={[1, ped.scaleY, 1]}>
      <mesh ref={lLegRef} position={[0.1, 0.42, 0]} castShadow>
        <boxGeometry args={[0.14, 0.76, 0.14]} />
        <meshStandardMaterial color={ped.pantsColor} roughness={0.85} />
      </mesh>
      <mesh ref={rLegRef} position={[-0.1, 0.42, 0]} castShadow>
        <boxGeometry args={[0.14, 0.76, 0.14]} />
        <meshStandardMaterial color={ped.pantsColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.08, 0]} castShadow>
        <boxGeometry args={[ped.isWoman ? 0.36 : 0.42, 0.54, 0.22]} />
        <meshStandardMaterial color={ped.shirtColor} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.50, 0]} castShadow>
        <boxGeometry args={[0.22, 0.24, 0.22]} />
        <meshStandardMaterial color={ped.skinTone} roughness={0.7} />
      </mesh>
      {/* Hair / Scarf */}
      <mesh position={[0, 1.63, -0.01]}>
        <boxGeometry args={[0.24, 0.08, 0.24]} />
        <meshStandardMaterial color={ped.isWoman ? '#e2e8f0' : '#1c1917'} roughness={0.85} />
      </mesh>
    </group>
  );
};
