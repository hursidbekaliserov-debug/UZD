import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
} from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useGameStore } from '../../store/useGameStore';
import { DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { ProceduralVehicle } from '../vehicles/ProceduralVehicle';
import { PlayerCharacter3D } from '../character/PlayerCharacter3D';
import { FrameRateController } from '../FrameRateController';

type ShowroomAngle = 'hero' | 'front' | 'rear' | 'side' | 'top' | 'interior';

const ANGLE_PRESETS: Record<
  ShowroomAngle,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  hero: { pos: [4.2, 1.85, 4.8], target: [0, 0.72, 0], label: '3/4 HERO' },
  front: { pos: [0, 1.35, 5.4], target: [0, 0.72, 0], label: 'FRONT' },
  rear: { pos: [0, 1.45, -5.4], target: [0, 0.72, 0], label: 'REAR' },
  side: { pos: [5.8, 1.35, 0], target: [0, 0.72, 0], label: 'SIDE' },
  top: { pos: [0, 6.8, 0.6], target: [0, 0.55, 0], label: 'TOP' },
  interior: { pos: [0.38, 1.14, 0.02], target: [0.38, 1.14, 0.14], label: 'INTERIOR' },
};

interface ShowroomSceneProps {
  previewVehicleId?: string;
  showCharacter?: boolean;
}

const Turntable: React.FC<{ children: React.ReactNode; autoRotate: boolean }> = ({
  children,
  autoRotate,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (autoRotate && ref.current) {
      ref.current.rotation.y += dt * 0.22;
    }
  });
  return <group ref={ref}>{children}</group>;
};

const CameraPresetController: React.FC<{
  angle: ShowroomAngle;
  showCharacter: boolean;
  onUserInteract: () => void;
}> = ({ angle, showCharacter, onUserInteract }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const transitioningRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(4.2, 1.85, 4.8));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 0.72, 0));

  useEffect(() => {
    if (showCharacter) {
      desiredPosRef.current.set(0, 1.4, 3.2);
      desiredTargetRef.current.set(0, 1.0, 0);
      transitioningRef.current = true;
      return;
    }
    const preset = ANGLE_PRESETS[angle];
    desiredPosRef.current.set(...preset.pos);
    desiredTargetRef.current.set(...preset.target);
    transitioningRef.current = true;
  }, [angle, showCharacter]);

  useFrame((_, dt) => {
    if (!transitioningRef.current || !controlsRef.current) return;
    const step = Math.min(1, dt * 6.5);
    camera.position.lerp(desiredPosRef.current, step);
    controlsRef.current.target.lerp(desiredTargetRef.current, step);
    controlsRef.current.update();
    if (camera.position.distanceTo(desiredPosRef.current) < 0.03) {
      transitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={true}
      dampingFactor={0.07}
      enableRotate={true}
      rotateSpeed={0.85}
      enableZoom={true}
      zoomSpeed={0.95}
      enablePan={false}
      minDistance={showCharacter ? 1.8 : angle === 'interior' ? 0.03 : 2.9}
      maxDistance={showCharacter ? 4.8 : angle === 'interior' ? 0.45 : 11.0}
      minPolarAngle={0.08}
      maxPolarAngle={angle === 'interior' ? Math.PI - 0.12 : Math.PI / 2 - 0.03}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      }}
      onStart={() => {
        transitioningRef.current = false;
        onUserInteract();
      }}
    />
  );
};

export const ShowroomScene: React.FC<ShowroomSceneProps> = ({
  previewVehicleId,
  showCharacter = false,
}) => {
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const vehicleTunings = useGameStore((s) => s.vehicleTunings);
  const character = useGameStore((s) => s.character);
  const screen = useGameStore((s) => s.screen);
  const damageLevel = useGameStore((s) => s.damageLevel);
  const dirtLevel = useGameStore((s) => s.dirtLevel);
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);
  const shadowsEnabled = useGameStore((s) => s.settings.shadowsEnabled);
  const targetFps = useGameStore((s) => s.settings.targetFps ?? 'auto');
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
  const maxDpr = isMobile ? Math.min(1.0, graphicsQuality === 'low' ? 0.85 : 1.0) : graphicsQuality === 'high' ? 1.25 : 0.85;

  const [angle, setAngle] = useState<ShowroomAngle>('hero');
  const [autoRotate, setAutoRotate] = useState(true);

  const activeId = previewVehicleId || currentVehicleId;
  const spec = getVehicleSpec(activeId);
  const tuning =
    vehicleTunings[activeId] || DEFAULT_TUNING('01 A 777 UZ', spec.defaultColor);

  const showAngleControls =
    !showCharacter && (screen === 'garage' || screen === 'dealership' || screen === 'tuning');

  return (
    <div className="relative w-full h-full touch-none">
      <Canvas
        shadows={graphicsQuality === 'high' && shadowsEnabled}
        dpr={maxDpr}
        camera={{ position: showCharacter ? [0, 1.4, 3.2] : [4.2, 1.85, 4.8], fov: 42 }}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, failIfMajorPerformanceCaveat: false }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <FrameRateController targetFps={targetFps} shadowsEnabled={graphicsQuality === 'high' && shadowsEnabled} />
        <color attach="background" args={['#09090b']} />
        <fog attach="fog" args={['#09090b', 12, 32]} />

        <ambientLight intensity={0.45} />
        <spotLight
          position={[6, 9, 6]}
          angle={0.48}
          penumbra={0.65}
          intensity={110}
          castShadow
          color="#ffffff"
        />
        <spotLight position={[-6, 6, -5]} angle={0.55} penumbra={0.75} intensity={60} color="#ef4444" />
        <spotLight position={[0, 7, -6]} angle={0.6} penumbra={0.8} intensity={55} color="#bae6fd" />

        {/* Procedural Studio Environment Reflections */}
        <Environment resolution={graphicsQuality === 'high' ? 256 : 128} frames={1}>
          <Lightformer intensity={2.4} rotation-x={Math.PI / 2} position={[0, 5.5, 0]} scale={[12, 12, 1]} color="#ffffff" />
          <Lightformer intensity={1.8} rotation-y={Math.PI / 2} position={[-6, 2.5, 0]} scale={[12, 3.5, 1]} color="#f8fafc" />
          <Lightformer intensity={1.8} rotation-y={-Math.PI / 2} position={[6, 2.5, 0]} scale={[12, 3.5, 1]} color="#bae6fd" />
          <Lightformer intensity={1.4} rotation-x={0} position={[0, 3, -6]} scale={[10, 2, 1]} color="#ef4444" />
        </Environment>

        {/* Overhead Studio Softbox Light Panels */}
        <mesh position={[0, 5.4, 0]}>
          <boxGeometry args={[5.5, 0.08, 2.8]} />
          <meshStandardMaterial color="#ffffff" emissive="#f8fafc" emissiveIntensity={2.0} />
        </mesh>

        {/* Showroom Architectural Pillars */}
        {[
          [-7, -7],
          [7, -7],
          [-7, 7],
          [7, 7],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 4, pz]}>
            <boxGeometry args={[0.7, 8, 0.7]} />
            <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}

        {/* Reflective Showroom Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[44, 44]} />
          {graphicsQuality !== 'high' ? (
            <meshStandardMaterial color="#101116" metalness={0.72} roughness={0.28} />
          ) : (
            <MeshReflectorMaterial
              blur={[150, 50]}
              resolution={256}
              mixBlur={1}
              mixStrength={18}
              roughness={0.35}
              depthScale={1.1}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.4}
              color="#101116"
              metalness={0.65}
              mirror={0.4}
            />
          )}
        </mesh>

        {/* Display Turntable Platform */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <cylinderGeometry args={[3.45, 3.65, 0.06, 64]} />
          <meshStandardMaterial color="#18181b" roughness={0.25} metalness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
          <ringGeometry args={[3.36, 3.44, 64]} />
          <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={2.5} />
        </mesh>

        <Turntable autoRotate={!showCharacter && autoRotate && angle !== 'interior'}>
          {showCharacter ? (
            <group position={[0, 0.05, 0]}>
              <PlayerCharacter3D config={character} />
            </group>
          ) : (
            <group position={[0, 0.05, 0]}>
              <ProceduralVehicle
                spec={spec}
                tuning={tuning}
                headlightsOn={true}
                enableSpotlights={false}
                damageLevel={damageLevel}
                dirtLevel={dirtLevel}
              />
            </group>
          )}
        </Turntable>

        <CameraPresetController
          angle={angle}
          showCharacter={showCharacter}
          onUserInteract={() => setAutoRotate(false)}
        />
      </Canvas>

      {/* Camera Angle & Rotation Controls Overlay */}
      {showAngleControls && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-1.5 bg-[#0d0e12]/90 backdrop-blur-md border border-white/10 px-3 py-2 rounded-xl shadow-2xl">
          {(Object.keys(ANGLE_PRESETS) as ShowroomAngle[]).map((key) => (
            <button
              key={key}
              onClick={() => {
                setAngle(key);
                if (key === 'interior') setAutoRotate(false);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wider transition cursor-pointer ${
                angle === key
                  ? 'bg-red-600 text-white'
                  : 'bg-zinc-800/80 text-zinc-300 hover:text-white'
              }`}
            >
              {ANGLE_PRESETS[key].label}
            </button>
          ))}
          <span className="h-4 w-px bg-white/15 mx-1" />
          <button
            onClick={() => setAutoRotate((r) => !r)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wider transition cursor-pointer ${
              autoRotate ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            {autoRotate ? 'SPIN: ON' : 'SPIN: OFF'}
          </button>
          <span className="hidden md:inline text-[10px] text-zinc-400 pl-1">
            Drag: 360° • Scroll: Zoom
          </span>
        </div>
      )}
    </div>
  );
};
