import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { dynamicObstaclesMap, telemetryRef } from '../../store/telemetry';
import { useGameStore } from '../../store/useGameStore';
import { ProceduralVehicle } from '../vehicles/ProceduralVehicle';

interface YpxUnit {
  id: number;
  x: number;
  z: number;
  rotY: number;
  patrolAxis: 'x' | 'z';
  laneCoord: number;
  dir: 1 | -1;
  speed: number;
  pursuing: boolean;
}

export const YPXSystem: React.FC = () => {
  const impounded = useGameStore((s) => s.impounded);
  const ypxPullOver = useGameStore((s) => s.ypxPullOver);
  const triggerYpxPullOver = useGameStore((s) => s.triggerYpxPullOver);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const vehicleTunings = useGameStore((s) => s.vehicleTunings);
  const pushNotification = useGameStore((s) => s.pushNotification);

  const chaseActiveRef = useRef(false);
  const stopCaptureTimer = useRef(0);
  const lastAlertToast = useRef(0);
  const violationReasonRef = useRef('Speeding violation');
  const violationFineRef = useRef(250);

  const units = useMemo<YpxUnit[]>(
    () => [
      { id: 0, x: -4.5, z: -120, rotY: 0, patrolAxis: 'z', laneCoord: -4.5, dir: 1, speed: 13, pursuing: false },
      { id: 1, x: 180, z: -164.5, rotY: -Math.PI / 2, patrolAxis: 'x', laneCoord: -164.5, dir: -1, speed: 14, pursuing: false },
      { id: 2, x: 164.5, z: 80, rotY: Math.PI, patrolAxis: 'z', laneCoord: 164.5, dir: -1, speed: 13, pursuing: false },
    ],
    []
  );

  useEffect(() => {
    return () => {
      for (const u of units) dynamicObstaclesMap.delete(`ypx_${u.id}`);
    };
  }, [units]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const [px, , pz] = telemetryRef.playerPos;

    if (impounded || ypxPullOver) {
      chaseActiveRef.current = false;
      telemetryRef.ypxAlert = false;
      stopCaptureTimer.current = 0;
      return;
    }

    let minDist = 999;
    let closestUnit = units[0];
    for (const u of units) {
      const d = Math.hypot(px - u.x, pz - u.z);
      if (d < minDist) {
        minDist = d;
        closestUnit = u;
      }
    }
    telemetryRef.ypxDistance = minDist;

    const tuning = vehicleTunings[currentVehicleId];
    const speeding = telemetryRef.speedKmh > telemetryRef.speedLimit + 20;
    const illegalTint = (tuning?.windowTint ?? 0) >= 0.95 && minDist < 48;

    if ((speeding && minDist < 95) || illegalTint) {
      if (!chaseActiveRef.current) {
        chaseActiveRef.current = true;
        closestUnit.pursuing = true;
        if (illegalTint) {
          violationReasonRef.current = 'Illegal 100% Bunker Window Tint';
          violationFineRef.current = 450;
        } else {
          violationReasonRef.current = `Speeding (${Math.round(telemetryRef.speedKmh)} km/h in ${telemetryRef.speedLimit} zone)`;
          violationFineRef.current = 300;
        }
        if (clock.elapsedTime - lastAlertToast.current > 8) {
          lastAlertToast.current = clock.elapsedTime;
          pushNotification(
            'YPX PURSUIT ACTIVE!',
            `${violationReasonRef.current} — Pull over or escape!`,
            'fine'
          );
        }
      }
    }

    // Lose police if > 220m away
    if (chaseActiveRef.current && minDist > 220) {
      chaseActiveRef.current = false;
      for (const u of units) u.pursuing = false;
      pushNotification('YPX Evaded', 'You escaped the YPX patrol.', 'info');
    }

    telemetryRef.ypxAlert = chaseActiveRef.current;

    // Check if player is stopped and caught by pursuing YPX unit
    if (chaseActiveRef.current && minDist < 12 && telemetryRef.speedKmh < 8) {
      stopCaptureTimer.current += dt;
      if (stopCaptureTimer.current >= 2.2) {
        stopCaptureTimer.current = 0;
        chaseActiveRef.current = false;
        for (const u of units) u.pursuing = false;
        triggerYpxPullOver(
          `${violationReasonRef.current} in ${telemetryRef.currentDistrict}`,
          violationFineRef.current
        );
      }
    } else {
      stopCaptureTimer.current = Math.max(0, stopCaptureTimer.current - dt);
    }
  });

  return (
    <group>
      {units.map((u) => (
        <YpxPatrolCar key={u.id} unit={u} />
      ))}
    </group>
  );
};

const YpxPatrolCar: React.FC<{ unit: YpxUnit }> = ({ unit }) => {
  const groupRef = useRef<THREE.Group>(null);
  const wheelSpinRef = useRef(0);
  const spec = useMemo(() => getVehicleSpec('chevrolet_malibu_2_xl'), []);
  const tuning = useMemo(() => DEFAULT_TUNING(`01 77${unit.id} YPX`, '#f8fafc'), [unit.id]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const [px, , pz] = telemetryRef.playerPos;

    if (unit.pursuing) {
      const dx = px - unit.x;
      const dz = pz - unit.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 6.5) {
        const targetRot = Math.atan2(dx, dz);
        unit.rotY = targetRot;
        const chaseSpeed = Math.min(34, 18 + dist * 0.25);
        unit.x += (dx / dist) * chaseSpeed * dt;
        unit.z += (dz / dist) * chaseSpeed * dt;
        wheelSpinRef.current += (chaseSpeed / spec.wheelRadius) * dt;
      }
    } else {
      if (unit.patrolAxis === 'z') {
        unit.x = unit.laneCoord;
        unit.z += unit.speed * unit.dir * dt;
        if (unit.z > 380) unit.z = -380;
        if (unit.z < -380) unit.z = 380;
        unit.rotY = unit.dir > 0 ? 0 : Math.PI;
      } else {
        unit.z = unit.laneCoord;
        unit.x += unit.speed * unit.dir * dt;
        if (unit.x > 380) unit.x = -380;
        if (unit.x < -380) unit.x = 380;
        unit.rotY = unit.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      wheelSpinRef.current += (unit.speed / spec.wheelRadius) * dt;
    }

    if (groupRef.current) {
      groupRef.current.position.set(unit.x, 0.05, unit.z);
      groupRef.current.rotation.y = unit.rotY;
    }

    dynamicObstaclesMap.set(`ypx_${unit.id}`, {
      id: `ypx_${unit.id}`,
      x: unit.x,
      y: 0.05,
      z: unit.z,
      rotY: unit.rotY,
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
        isYpxPolice={true}
      />
    </group>
  );
};
