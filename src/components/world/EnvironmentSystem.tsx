import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sky, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';

export const EnvironmentSystem: React.FC = () => {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const rainRef = useRef<THREE.Points>(null);
  const cloudsGroupRef = useRef<THREE.Group>(null);

  const timeRef = useRef(settings.timeOfDay);

  const cloudClusters = useMemo(
    () => [
      { x: -180, y: 92, z: -120, scale: 1.4 },
      { x: 40, y: 98, z: -200, scale: 1.8 },
      { x: 210, y: 88, z: -60, scale: 1.3 },
      { x: -90, y: 95, z: 160, scale: 1.6 },
      { x: 160, y: 102, z: 190, scale: 1.5 },
      { x: -240, y: 90, z: 40, scale: 1.2 },
    ],
    []
  );

  useFrame((_, rawDelta) => {
    if (settings.autoDayNight) {
      timeRef.current = (timeRef.current + rawDelta * 0.04) % 24;
      if (Math.abs(timeRef.current - settings.timeOfDay) > 0.25) {
        updateSettings({ timeOfDay: Number(timeRef.current.toFixed(2)) });
      }
    } else {
      timeRef.current = settings.timeOfDay;
    }

    // Drift procedural clouds
    if (cloudsGroupRef.current) {
      cloudsGroupRef.current.position.x += rawDelta * 1.5;
      if (cloudsGroupRef.current.position.x > 120) {
        cloudsGroupRef.current.position.x = -120;
      }
    }

    // Animate rain particles
    if (rainRef.current && settings.weather === 'rain') {
      const posAttr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= rawDelta * 36;
        if (arr[i] < 0) arr[i] = 45;
      }
      posAttr.needsUpdate = true;
    }
  });

  const hour = settings.timeOfDay;
  const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
  const sunY = Math.sin(sunAngle) * 140;
  const sunX = Math.cos(sunAngle) * 140;
  const isNight = hour < 6.2 || hour > 19.2;
  const isDusk = (hour >= 17.5 && hour <= 19.5) || (hour >= 5.5 && hour <= 7.2);

  const fogColor = isNight
    ? '#070b14'
    : settings.weather === 'rain'
      ? '#334155'
      : isDusk
        ? '#7c4a3a'
        : '#93c5fd';
  const fogDensity =
    settings.weather === 'rain' ? 0.0045 : settings.weather === 'cloudy' ? 0.0028 : 0.0014;

  const rainGeo = useMemo(() => {
    const count = 1600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 180;
      positions[i * 3 + 1] = Math.random() * 45;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fogExp2 attach="fog" args={[fogColor, fogDensity]} />

      {!isNight && (
        <Sky
          distance={450000}
          sunPosition={[sunX, Math.max(8, sunY), 60]}
          inclination={0.49}
          azimuth={0.25}
          turbidity={settings.weather === 'cloudy' ? 10 : 4}
          rayleigh={isDusk ? 3.2 : 1.1}
        />
      )}

      {isNight && (
        <Stars radius={280} depth={60} count={2500} factor={4} saturation={0} fade speed={0.5} />
      )}

      <ambientLight intensity={isNight ? 0.35 : settings.weather === 'rain' ? 0.55 : 0.78} />
      <hemisphereLight
        args={[isNight ? '#1e293b' : '#bae6fd', isNight ? '#09090b' : '#3f3f46', isNight ? 0.35 : 0.55]}
      />

      <directionalLight
        position={[sunX, Math.max(20, sunY), 80]}
        intensity={isNight ? 0.35 : settings.weather === 'rain' ? 0.9 : 2.0}
        color={isDusk ? '#fb923c' : isNight ? '#60a5fa' : '#fffbeb'}
        castShadow={settings.shadowsEnabled && settings.graphicsQuality !== 'low'}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={10}
        shadow-camera-far={360}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-bias={-0.0005}
      />

      {/* Procedural Moving Clouds (100% offline-safe, zero network Suspense) */}
      <group ref={cloudsGroupRef}>
        {cloudClusters.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} scale={c.scale}>
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[12, 10, 8]} />
              <meshStandardMaterial
                color={isNight ? '#1e293b' : settings.weather === 'rain' ? '#64748b' : '#f8fafc'}
                roughness={1}
                transparent
                opacity={settings.weather === 'clear' ? 0.65 : 0.85}
              />
            </mesh>
            <mesh position={[11, -2, 3]}>
              <sphereGeometry args={[9, 10, 8]} />
              <meshStandardMaterial
                color={isNight ? '#1e293b' : settings.weather === 'rain' ? '#64748b' : '#f1f5f9'}
                roughness={1}
                transparent
                opacity={settings.weather === 'clear' ? 0.65 : 0.85}
              />
            </mesh>
            <mesh position={[-10, -2, -2]}>
              <sphereGeometry args={[9.5, 10, 8]} />
              <meshStandardMaterial
                color={isNight ? '#1e293b' : settings.weather === 'rain' ? '#64748b' : '#f1f5f9'}
                roughness={1}
                transparent
                opacity={settings.weather === 'clear' ? 0.65 : 0.85}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Rain Particle System */}
      {settings.weather === 'rain' && (
        <points ref={rainRef} geometry={rainGeo}>
          <pointsMaterial color="#cbd5e1" size={0.22} transparent opacity={0.65} />
        </points>
      )}
    </>
  );
};
