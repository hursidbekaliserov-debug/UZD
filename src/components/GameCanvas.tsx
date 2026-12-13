import React, { Component, Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { EnvironmentSystem } from './world/EnvironmentSystem';
import { TashkentWorld } from './world/TashkentWorld';
import { TashkentAtmosphere } from './world/TashkentAtmosphere';
import { TrafficSystem } from './world/TrafficSystem';
import { YPXSystem } from './world/YPXSystem';
import { GameplayActivities } from './world/GameplayActivities';
import { MissionMarkers } from './world/MissionMarkers';
import { VehicleController } from './physics/VehicleController';
import { CameraRig } from './camera/CameraRig';
import { FrameRateController } from './FrameRateController';
import { useGameStore } from '../store/useGameStore';

class DrivingErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  state = { hasError: false, errorMsg: '' };

  static getDerivedStateFromError(err: Error) {
    return { hasError: true, errorMsg: err?.message || 'Unknown 3D error' };
  }

  componentDidCatch(err: Error) {
    console.error('[UZDRIVE DrivingErrorBoundary]', err);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#09090b] text-white p-6">
          <div className="bg-[#121318] border border-red-600/60 rounded-xl p-6 max-w-md text-center space-y-3">
            <div className="font-display text-lg font-bold text-red-500">3D RENDER ERROR</div>
            <p className="text-xs text-zinc-300">{this.state.errorMsg}</p>
            <button
              onClick={() => this.setState({ hasError: false, errorMsg: '' })}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-xs font-bold cursor-pointer"
            >
              RETRY 3D SCENE
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const GameCanvas: React.FC = () => {
  const vehicleGroupRef = useRef<THREE.Group | null>(null);
  const onFootGroupRef = useRef<THREE.Group | null>(null);
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);
  const shadowsEnabled = useGameStore((s) => s.settings.shadowsEnabled);
  const targetFps = useGameStore((s) => s.settings.targetFps ?? 'auto');
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
  const maxDpr = isMobile ? Math.min(1.0, graphicsQuality === 'low' ? 0.85 : 1.0) : graphicsQuality === 'high' ? 1.25 : 0.85;

  return (
    <div className="w-full h-full relative">
      <DrivingErrorBoundary>
        <Canvas
          shadows={graphicsQuality === 'high' && shadowsEnabled}
          dpr={maxDpr}
          camera={{ position: [10, 4.2, 16], fov: 58, near: 0.3, far: 380 }}
          gl={{
            antialias: false,
            powerPreference: 'high-performance',
            stencil: false,
            failIfMajorPerformanceCaveat: false,
          }}
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <FrameRateController targetFps={targetFps} shadowsEnabled={graphicsQuality === 'high' && shadowsEnabled} />
          <color attach="background" args={['#93c5fd']} />
          <ambientLight intensity={0.7} />

          <EnvironmentSystem />

          <Suspense fallback={null}>
            <TashkentWorld />
            <TashkentAtmosphere />
            <VehicleController
              vehicleGroupRef={vehicleGroupRef}
              onFootGroupRef={onFootGroupRef}
            />
            <TrafficSystem />
            <YPXSystem />
            <GameplayActivities />
            <MissionMarkers />
            <CameraRig
              vehicleGroupRef={vehicleGroupRef}
              onFootGroupRef={onFootGroupRef}
            />
          </Suspense>
        </Canvas>
      </DrivingErrorBoundary>
    </div>
  );
};
