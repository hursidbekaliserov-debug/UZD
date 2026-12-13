import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { telemetryRef } from '../store/telemetry';

interface FrameRateControllerProps {
  targetFps: 'auto' | 30 | 60;
  shadowsEnabled?: boolean;
}

export const FrameRateController: React.FC<FrameRateControllerProps> = ({
  targetFps,
  shadowsEnabled = true,
}) => {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);

  const emaMsRef = useRef(16.67);
  const lastFrameMsRef = useRef(performance.now());
  const lowFpsSecondsRef = useRef(0);
  const highFpsSecondsRef = useRef(0);
  const tierRef = useRef<'high' | 'medium' | 'low'>('high');

  useEffect(() => {
    if (targetFps === 'auto' || targetFps >= 60) {
      setFrameloop('always');
      return;
    }

    setFrameloop('demand');
    const intervalMs = 1000 / targetFps;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (now - lastTime >= intervalMs - 1.5) {
        lastTime = now;
        invalidate();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [targetFps, setFrameloop, invalidate]);

  useFrame((_, rawDelta) => {
    const now = performance.now();
    const wallDtMs = Math.min(250, Math.max(4, now - lastFrameMsRef.current));
    lastFrameMsRef.current = now;

    // Rolling EMA over ~60 frames (alpha = 0.04) with zero allocations
    emaMsRef.current = emaMsRef.current * 0.96 + wallDtMs * 0.04;
    const avgFps = Math.min(240, Math.max(1, Math.round(1000 / emaMsRef.current)));
    telemetryRef.currentFps = avgFps;
    telemetryRef.frameTimeMs = Math.round(emaMsRef.current);

    if (targetFps !== 'auto') return;

    const dt = Math.min(rawDelta, 0.1);
    if (avgFps < 28) {
      lowFpsSecondsRef.current += dt;
      highFpsSecondsRef.current = 0;
      if (lowFpsSecondsRef.current > 2.0) {
        lowFpsSecondsRef.current = 0;
        if (tierRef.current === 'high') {
          tierRef.current = 'medium';
          telemetryRef.autoQualityTier = 'medium';
          setDpr(1.0);
          gl.shadowMap.enabled = false;
        } else if (tierRef.current === 'medium') {
          tierRef.current = 'low';
          telemetryRef.autoQualityTier = 'low';
          setDpr(0.85);
          gl.shadowMap.enabled = false;
          if ('far' in camera && camera.far > 450) {
            camera.far = 420;
            camera.updateProjectionMatrix();
          }
        }
      }
    } else if (avgFps > 52) {
      highFpsSecondsRef.current += dt;
      lowFpsSecondsRef.current = 0;
      if (highFpsSecondsRef.current > 3.5 && tierRef.current !== 'high') {
        highFpsSecondsRef.current = 0;
        const nativeDpr = Math.min(
          typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
          1.5
        );
        if (tierRef.current === 'low') {
          tierRef.current = 'medium';
          telemetryRef.autoQualityTier = 'medium';
          setDpr(1.0);
          if ('far' in camera && camera.far < 700) {
            camera.far = 750;
            camera.updateProjectionMatrix();
          }
        } else {
          tierRef.current = 'high';
          telemetryRef.autoQualityTier = 'high';
          setDpr(nativeDpr);
          gl.shadowMap.enabled = shadowsEnabled;
        }
      }
    } else {
      lowFpsSecondsRef.current = Math.max(0, lowFpsSecondsRef.current - dt * 0.5);
      highFpsSecondsRef.current = Math.max(0, highFpsSecondsRef.current - dt * 0.5);
    }
  });

  return null;
};
