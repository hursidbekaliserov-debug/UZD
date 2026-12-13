import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CAREER_MISSIONS, LANDMARKS, PARKING_MISSIONS } from '../../data/worldData';
import { useGameStore } from '../../store/useGameStore';
import { telemetryRef } from '../../store/telemetry';

export const MissionMarkers: React.FC = () => {
  const mission = useGameStore((s) => s.mission);
  const updateMission = useGameStore((s) => s.updateMission);
  const completeMission = useGameStore((s) => s.completeMission);
  const discoveredLandmarks = useGameStore((s) => s.discoveredLandmarks);
  const discoverLandmark = useGameStore((s) => s.discoverLandmark);
  const addStats = useGameStore((s) => s.addStats);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const ringRef = useRef<THREE.Mesh>(null);
  const driftSyncTimer = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (ringRef.current) {
      ringRef.current.rotation.z = clock.elapsedTime * 1.5;
      ringRef.current.position.y = 0.25 + Math.sin(clock.elapsedTime * 3) * 0.1;
    }

    const [px, , pz] = telemetryRef.playerPos;

    // Landmark discovery in Exploration / Free Drive
    for (const lm of LANDMARKS) {
      if (!discoveredLandmarks.includes(lm.id)) {
        if (Math.hypot(px - lm.x, pz - lm.z) < 28) {
          discoverLandmark(lm.id, lm.rewardMoney, lm.rewardXp, lm.name);
        }
      }
    }

    if (mission.completed) return;

    // Mission timer countdown
    if (mission.activeMode === 'career' || mission.activeMode === 'parking' || mission.activeMode === 'drift') {
      if (mission.timerSec > 0) {
        const nextT = Math.max(0, mission.timerSec - dt);
        if (Math.floor(nextT) !== Math.floor(mission.timerSec)) {
          updateMission({ timerSec: nextT });
          if (nextT === 0) {
            useGameStore.getState().pushNotification('Time Expired', 'Mission timer ran out. Restart from Menu to try again!', 'warning');
          }
        }
      }
    }

    // Parking / Career objective check
    if (mission.objectivePos && (mission.activeMode === 'parking' || mission.activeMode === 'career')) {
      const [ox, , oz] = mission.objectivePos;
      const dist = Math.hypot(px - ox, pz - oz);
      const speedOk = mission.activeMode === 'parking' ? telemetryRef.speedKmh < 3 : true;

      if (dist < (mission.activeMode === 'parking' ? 4.2 : 14) && speedOk) {
        if (mission.activeMode === 'parking') {
          const pm = PARKING_MISSIONS.find((p) => p.title === mission.missionTitle) || PARKING_MISSIONS[0];
          completeMission(pm.rewardMoney, pm.rewardXp);
        } else {
          const cm = CAREER_MISSIONS.find((c) => c.title === mission.missionTitle) || CAREER_MISSIONS[0];
          completeMission(cm.rewardMoney, cm.rewardXp);
        }
      }
    }

    // Drift Mode progress
    if (mission.activeMode === 'drift') {
      driftSyncTimer.current += dt;
      if (driftSyncTimer.current > 0.4) {
        driftSyncTimer.current = 0;
        const pts = telemetryRef.driftPoints;
        if (pts !== mission.score) {
          updateMission({ score: pts, progress: pts });
          if (pts >= 5000) unlockAchievement('drift_king');
          if (pts >= mission.target) {
            addStats({ driftScoreTotal: pts });
            completeMission(3500, 300);
          }
        }
      }
    }
  });

  return (
    <group>
      {/* Active Mission Objective Beacon */}
      {mission.objectivePos && !mission.completed && (
        <group position={mission.objectivePos}>
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, 0]}>
            <ringGeometry args={[3.2, 4.2, 32]} />
            <meshBasicMaterial color="#ef4444" side={THREE.DoubleSide} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 12, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 24, 12]} />
            <meshBasicMaterial color="#ef4444" transparent opacity={0.35} />
          </mesh>
        </group>
      )}

      {/* Undiscovered Landmark Beacons */}
      {LANDMARKS.filter((lm) => !discoveredLandmarks.includes(lm.id)).map((lm) => (
        <mesh key={lm.id} position={[lm.x, 18, lm.z]}>
          <cylinderGeometry args={[0.25, 0.25, 36, 8]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.25} />
        </mesh>
      ))}
    </group>
  );
};

