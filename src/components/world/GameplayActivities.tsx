import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AVTOSERVIS_SPOTS, STREET_RACE_SPOTS } from '../../data/worldData';
import { DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { dynamicObstaclesMap, telemetryRef } from '../../store/telemetry';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/audioEngine';
import { ProceduralVehicle } from '../vehicles/ProceduralVehicle';

export const GameplayActivities: React.FC = () => {
  const activeJob = useGameStore((s) => s.activeJob);
  const advanceJobPhase = useGameStore((s) => s.advanceJobPhase);
  const completeJob = useGameStore((s) => s.completeJob);
  const tickJobTimer = useGameStore((s) => s.tickJobTimer);
  const activeRace = useGameStore((s) => s.activeRace);
  const tickRaceCountdown = useGameStore((s) => s.tickRaceCountdown);
  const finishStreetRace = useGameStore((s) => s.finishStreetRace);
  const addMoney = useGameStore((s) => s.addMoney);
  const addXp = useGameStore((s) => s.addXp);

  const nearMissCooldownRef = useRef<Map<string, number>>(new Map());
  const comboResetTimer = useRef(0);
  const lastDamageRef = useRef(0);
  const rivalGroupRef = useRef<THREE.Group>(null);
  const rivalProgressRef = useRef(0);
  const lastRaceIdRef = useRef<string | null>(null);

  const rivalSpec = useMemo(() => getVehicleSpec('chevrolet_malibu_2_xl'), []);
  const rivalTuning = useMemo(() => DEFAULT_TUNING('01 R 777 UZ', '#b91c1c'), []);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const [px, , pz] = telemetryRef.playerPos;
    const now = clock.elapsedTime;

    // 1. Shashka Near-Miss Combo (>100 km/h weaving past traffic)
    if (telemetryRef.shashkaPopupTimer > 0) {
      telemetryRef.shashkaPopupTimer = Math.max(0, telemetryRef.shashkaPopupTimer - dt);
    }
    if (comboResetTimer.current > 0) {
      comboResetTimer.current -= dt;
      if (comboResetTimer.current <= 0) {
        telemetryRef.shashkaCombo = 0;
      }
    }

    const dmgDelta = telemetryRef.damageLevel - lastDamageRef.current;
    lastDamageRef.current = telemetryRef.damageLevel;
    if (dmgDelta > 1.5) {
      // Crash resets Shashka combo
      telemetryRef.shashkaCombo = 0;
      comboResetTimer.current = 0;
    } else if (telemetryRef.inVehicle && telemetryRef.speedKmh > 100) {
      for (const [id, obs] of dynamicObstaclesMap.entries()) {
        const lastHit = nearMissCooldownRef.current.get(id) ?? -10;
        if (now - lastHit < 3.5) continue;
        const dist = Math.hypot(px - obs.x, pz - obs.z);
        if (dist > 1.8 && dist < 3.8) {
          nearMissCooldownRef.current.set(id, now);
          const nextCombo = Math.min(5, (telemetryRef.shashkaCombo || 0) + 1);
          const reward = Math.min(500, nextCombo * 75);
          telemetryRef.shashkaCombo = nextCombo;
          telemetryRef.shashkaLastReward = reward;
          telemetryRef.shashkaPopupTimer = 2.4;
          comboResetTimer.current = 4.5;
          addMoney(reward);
          addXp(25 * nextCombo);
          soundEngine.playCashSound();
          break;
        }
      }
    }

    // 2. Avtoservis proximity
    let nearAs = false;
    for (const spot of AVTOSERVIS_SPOTS) {
      if (Math.hypot(px - spot.x, pz - spot.z) < 7.5) {
        nearAs = true;
        break;
      }
    }
    telemetryRef.nearAvtoservis = nearAs;

    // 3. Street Race Trigger proximity
    let nearRace: { id: string; name: string; type: 'drag' | 'sprint' } | null = null;
    if (!activeRace) {
      for (const rs of STREET_RACE_SPOTS) {
        if (Math.hypot(px - rs.x, pz - rs.z) < 9) {
          nearRace = { id: rs.id, name: rs.name, type: rs.type };
          break;
        }
      }
    }
    telemetryRef.nearRaceSpot = nearRace;

    // 4. Active Street Race simulation
    if (activeRace) {
      if (lastRaceIdRef.current !== activeRace.id) {
        lastRaceIdRef.current = activeRace.id;
        rivalProgressRef.current = 0;
      }
      if (!activeRace.started) {
        tickRaceCountdown(dt);
      } else {
        const totalDist = Math.max(
          20,
          Math.hypot(
            activeRace.finishPos[0] - activeRace.startPos[0],
            activeRace.finishPos[2] - activeRace.startPos[2]
          )
        );
        const rivalSpeedMps = activeRace.type === 'drag' ? 42 : 38; // ~137-151 km/h rival pace
        rivalProgressRef.current = Math.min(1, rivalProgressRef.current + (rivalSpeedMps * dt) / totalDist);

        if (rivalGroupRef.current) {
          const rx = THREE.MathUtils.lerp(
            activeRace.startPos[0] + 3.5,
            activeRace.finishPos[0] + 3.5,
            rivalProgressRef.current
          );
          const rz = THREE.MathUtils.lerp(
            activeRace.startPos[2],
            activeRace.finishPos[2],
            rivalProgressRef.current
          );
          rivalGroupRef.current.position.set(rx, 0.05, rz);
          rivalGroupRef.current.rotation.y = Math.atan2(
            activeRace.finishPos[0] - activeRace.startPos[0],
            activeRace.finishPos[2] - activeRace.startPos[2]
          );
        }

        const playerDistToFinish = Math.hypot(
          px - activeRace.finishPos[0],
          pz - activeRace.finishPos[2]
        );
        if (playerDistToFinish < 14) {
          finishStreetRace(true);
          soundEngine.playCashSound();
          lastRaceIdRef.current = null;
        } else if (rivalProgressRef.current >= 1) {
          finishStreetRace(false);
          lastRaceIdRef.current = null;
        }
      }
    } else {
      lastRaceIdRef.current = null;
    }

    // 5. Active Job (Taxi, Kortej, Cargo)
    if (activeJob) {
      tickJobTimer(dt);
      if (activeJob.phase === 'pickup') {
        if (Math.hypot(px - activeJob.pickupPos[0], pz - activeJob.pickupPos[2]) < 9) {
          advanceJobPhase();
          soundEngine.playCashSound();
        }
      } else if (activeJob.phase === 'dropoff') {
        if (Math.hypot(px - activeJob.dropoffPos[0], pz - activeJob.dropoffPos[2]) < 9) {
          completeJob();
          soundEngine.playCashSound();
        }
      }
    }
  });

  return (
    <group>
      {/* Avtoservis Repair Bays */}
      {AVTOSERVIS_SPOTS.map((as) => (
        <group key={as.id} position={[as.x, 0.05, as.z]} rotation={[0, as.rotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.2, 3.8, 32]} />
            <meshBasicMaterial color="#f59e0b" side={THREE.DoubleSide} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 2.2, -4.5]}>
            <boxGeometry args={[7.5, 4.4, 8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.2} transparent opacity={0.45} />
          </mesh>
        </group>
      ))}

      {/* Street Race Start Markers */}
      {STREET_RACE_SPOTS.map((rs) => (
        <group key={rs.id} position={[rs.x, 0.06, rs.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.8, 4.5, 32]} />
            <meshBasicMaterial color="#ef4444" side={THREE.DoubleSide} transparent opacity={0.85} />
          </mesh>
        </group>
      ))}

      {/* Active Race Finish Marker & AI Rival */}
      {activeRace && (
        <>
          <group position={[activeRace.finishPos[0], 0.1, activeRace.finishPos[2]]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[5, 6.2, 32]} />
              <meshBasicMaterial color="#22c55e" side={THREE.DoubleSide} />
            </mesh>
          </group>
          <group ref={rivalGroupRef} position={[activeRace.startPos[0] + 3.5, 0.05, activeRace.startPos[2]]}>
            <ProceduralVehicle spec={rivalSpec} tuning={rivalTuning} headlightsOn />
          </group>
        </>
      )}

      {/* Active Job Pickup / Dropoff Marker */}
      {activeJob && (
        <group
          position={
            activeJob.phase === 'pickup'
              ? [activeJob.pickupPos[0], 0.1, activeJob.pickupPos[2]]
              : [activeJob.dropoffPos[0], 0.1, activeJob.dropoffPos[2]]
          }
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[4.2, 5.2, 32]} />
            <meshBasicMaterial
              color={activeJob.phase === 'pickup' ? '#22c55e' : '#eab308'}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

