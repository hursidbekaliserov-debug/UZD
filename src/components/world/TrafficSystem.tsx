import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { getRoadSurfaceInfo, INTERSECTION_COORDS } from '../../data/worldData';
import { dynamicObstaclesMap, telemetryRef, trafficLightRef } from '../../store/telemetry';
import { useGameStore } from '../../store/useGameStore';
import { ProceduralVehicle } from '../vehicles/ProceduralVehicle';

interface TrafficCarData {
  id: number;
  vehicleId: string;
  color: string;
  axis: 'x' | 'z';
  laneCoord: number;
  dir: 1 | -1;
  posAlong: number;
  speed: number;
  maxSpeed: number;
}

const TRAFFIC_MODELS = ['chevrolet_malibu_2_xl'];

const TRAFFIC_COLORS = ['#f8fafc', '#18181b', '#eab308', '#f8fafc', '#94a3b8', '#eab308', '#334155', '#e2e8f0'];

export const TrafficSystem: React.FC = () => {
  const density = useGameStore((s) => s.settings.trafficDensity);
  const count = density === 'high' ? 8 : 4;

  const cars = useMemo<TrafficCarData[]>(() => {
    const arr: TrafficCarData[] = [];
    for (let i = 0; i < count; i++) {
      const axis = i % 2 === 0 ? 'z' : 'x';
      const roadCoord = INTERSECTION_COORDS[i % INTERSECTION_COORDS.length];
      const dir = i % 4 < 2 ? 1 : -1;
      // Right-hand driving rule: +Z -> -4.5 X, -Z -> +4.5 X; +X -> +4.5 Z, -X -> -4.5 Z
      const laneCoord = axis === 'z' ? roadCoord - dir * 4.5 : roadCoord + dir * 4.5;
      arr.push({
        id: i,
        vehicleId: TRAFFIC_MODELS[i % TRAFFIC_MODELS.length],
        color: TRAFFIC_COLORS[i % TRAFFIC_COLORS.length],
        axis,
        laneCoord,
        dir,
        posAlong: -350 + ((i * 67) % 700),
        speed: 10 + (i % 4) * 2,
        maxSpeed: 12 + (i % 5) * 1.6,
      });
    }
    return arr;
  }, [count]);

  useEffect(() => {
    return () => {
      for (const c of cars) {
        dynamicObstaclesMap.delete(`traffic_${c.id}`);
      }
    };
  }, [cars]);

  return (
    <group>
      {cars.map((car) => (
        <TrafficCar key={car.id} data={car} allCars={cars} />
      ))}
    </group>
  );
};

const TrafficCar: React.FC<{ data: TrafficCarData; allCars: TrafficCarData[] }> = ({
  data,
  allCars,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const wheelSpinRef = useRef(0);
  const spec = useMemo(() => getVehicleSpec(data.vehicleId), [data.vehicleId]);
  const tuning = useMemo(
    () => DEFAULT_TUNING(`01 ${100 + data.id * 17} UZ`, data.color),
    [data.id, data.color]
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const [px, , pz] = telemetryRef.playerPos;

    let shouldStop = false;

    // 1. Stop before crosswalks at red/yellow traffic lights
    for (const ic of INTERSECTION_COORDS) {
      const distToJunction = (ic - data.posAlong) * data.dir;
      if (distToJunction > 13 && distToJunction < 24) {
        const isRedOrYellow =
          data.axis === 'z'
            ? trafficLightRef.phase === 2 || trafficLightRef.phase === 3
            : trafficLightRef.phase === 0 || trafficLightRef.phase === 1;
        if (isRedOrYellow) {
          shouldStop = true;
          break;
        }
      }
    }

    // 2. React to player vehicle ahead
    const myX = data.axis === 'x' ? data.posAlong : data.laneCoord;
    const myZ = data.axis === 'z' ? data.posAlong : data.laneCoord;
    const distToPlayer = Math.hypot(px - myX, pz - myZ);
    if (distToPlayer < 12) {
      shouldStop = true;
    }

    // 3. Maintain safe spacing behind other AI cars in same lane
    if (!shouldStop) {
      for (const other of allCars) {
        if (other.id === data.id) continue;
        if (other.axis === data.axis && Math.abs(other.laneCoord - data.laneCoord) < 2) {
          const ahead = (other.posAlong - data.posAlong) * data.dir;
          if (ahead > 0 && ahead < 13) {
            shouldStop = true;
            break;
          }
        }
      }
    }

    const targetSpeed = shouldStop ? 0 : data.maxSpeed;
    data.speed = THREE.MathUtils.lerp(data.speed, targetSpeed, dt * (shouldStop ? 6 : 2.5));
    data.posAlong += data.speed * data.dir * dt;

    if (data.posAlong > 440) data.posAlong = -440;
    if (data.posAlong < -440) data.posAlong = 440;

    // Wheels spin forward (+speed)
    wheelSpinRef.current += (data.speed / Math.max(0.2, spec.wheelRadius)) * dt;

    const x = data.axis === 'x' ? data.posAlong : data.laneCoord;
    const z = data.axis === 'z' ? data.posAlong : data.laneCoord;
    const rotY =
      data.axis === 'z'
        ? data.dir > 0
          ? 0
          : Math.PI
        : data.dir > 0
          ? Math.PI / 2
          : -Math.PI / 2;

    // Follow 3D road surface elevation & ramp pitch (never drive under or through bridges!)
    const surface = data.axis === 'z' ? getRoadSurfaceInfo(x, z) : { y: 0, slopeZ: 0 };
    const localPitchX = data.axis === 'z' ? -Math.atan(data.dir * surface.slopeZ) : 0;

    if (groupRef.current) {
      groupRef.current.position.set(x, surface.y + 0.04, z);
      groupRef.current.rotation.order = 'YXZ';
      groupRef.current.rotation.set(localPitchX, rotY, 0);
    }

    dynamicObstaclesMap.set(`traffic_${data.id}`, {
      id: `traffic_${data.id}`,
      x,
      y: surface.y + 0.04,
      z,
      rotY,
      hx: spec.width * 0.46,
      hy: spec.height * 0.45,
      hz: spec.length * 0.46,
    });
  });

  return (
    <group ref={groupRef}>
      <ProceduralVehicle
        spec={spec}
        tuning={tuning}
        wheelSpinRef={wheelSpinRef}
        headlightsOn={true}
      />
    </group>
  );
};
