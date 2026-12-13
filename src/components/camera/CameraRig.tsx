import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { telemetryRef } from '../../store/telemetry';
import { getVehicleSpec } from '../../data/vehicles';

interface CameraRigProps {
  vehicleGroupRef: React.MutableRefObject<THREE.Group | null>;
  onFootGroupRef: React.MutableRefObject<THREE.Group | null>;
}

export const CameraRig: React.FC<CameraRigProps> = ({ vehicleGroupRef, onFootGroupRef }) => {
  const { camera } = useThree();
  const cameraMode = useGameStore((s) => s.cameraMode);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const spec = getVehicleSpec(currentVehicleId);

  const smoothPos = useRef(new THREE.Vector3(10, 4.2, 16));
  const smoothLook = useRef(new THREE.Vector3(10, 1.8, 24));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());
  const cinAngle = useRef(0);

  // Target orbit state for silky-smooth damping
  const targetYaw = useRef(0);
  const targetPitch = useRef(0.25);
  const targetDist = useRef(6.6);
  const lastDragTime = useRef(0);

  useEffect(() => {
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist = 0;

    const getPinchDist = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if ((e.target as HTMLElement)?.tagName !== 'CANVAS') return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        lastPinchDist = getPinchDist();
      }
      telemetryRef.isOrbitDragging = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = activePointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastDragTime.current = performance.now();

      if (activePointers.size === 1) {
        // Horizontal 360° rotation + Vertical (Drag UP -> look higher, Drag DOWN -> look lower)
        const sens = e.pointerType === 'touch' ? 0.0085 : 0.007;
        targetYaw.current -= dx * sens;
        targetPitch.current = THREE.MathUtils.clamp(
          targetPitch.current - dy * (sens * 0.8),
          -0.75,
          1.18
        );
      } else if (activePointers.size === 2) {
        const pinchDist = getPinchDist();
        if (lastPinchDist > 0 && pinchDist > 0) {
          const delta = lastPinchDist - pinchDist;
          targetDist.current = THREE.MathUtils.clamp(
            targetDist.current + delta * 0.02,
            3.0,
            14.0
          );
        }
        lastPinchDist = pinchDist;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        lastPinchDist = 0;
      }
      if (activePointers.size === 0) {
        telemetryRef.isOrbitDragging = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement)?.tagName !== 'CANVAS') return;
      targetDist.current = THREE.MathUtils.clamp(
        targetDist.current + e.deltaY * 0.0045,
        3.0,
        14.0
      );
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(Math.max(rawDelta, 0.001), 0.05);
    const inVehicle = telemetryRef.inVehicle;
    const targetObj = inVehicle ? vehicleGroupRef.current : onFootGroupRef.current;

    if (!targetObj) return;

    const targetPos = targetObj.position;
    const targetQuat = targetObj.quaternion;
    if (!Number.isFinite(targetPos.x) || !Number.isFinite(targetPos.y) || !Number.isFinite(targetPos.z)) {
      return;
    }

    // Smoothly damp orbit yaw, pitch & zoom
    const damp = Math.min(1, dt * 11);
    telemetryRef.orbitYawOffset = THREE.MathUtils.lerp(telemetryRef.orbitYawOffset, targetYaw.current, damp);
    telemetryRef.orbitPitch = THREE.MathUtils.lerp(telemetryRef.orbitPitch, targetPitch.current, damp);
    telemetryRef.orbitDistance = THREE.MathUtils.lerp(telemetryRef.orbitDistance, targetDist.current, damp);

    if (!inVehicle) {
      // Sitting inside an Avtosalon Showroom Car cockpit!
      if (telemetryRef.inspectingShowroomCar && telemetryRef.nearShowroomCar) {
        const sc = telemetryRef.nearShowroomCar;
        const scSpec = getVehicleSpec(sc.vehicleId);
        const scQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sc.rotY);
        const scPos = new THREE.Vector3(sc.podiumPos[0], sc.podiumPos[1] + 0.08, sc.podiumPos[2]);
        const driverOffset = new THREE.Vector3(
          scSpec.width * 0.22,
          scSpec.height * 0.78,
          scSpec.length * 0.02
        ).applyQuaternion(scQuat);
        const lookOffset = new THREE.Vector3(
          scSpec.width * 0.14 + Math.sin(telemetryRef.orbitYawOffset) * 1.5,
          scSpec.height * 0.72 + Math.sin(telemetryRef.orbitPitch) * 0.8,
          scSpec.length * 0.02 + 3.0
        ).applyQuaternion(scQuat);
        camera.position.copy(scPos).add(driverOffset);
        camera.lookAt(desiredLook.current.copy(scPos).add(lookOffset));
        return;
      }

      // On-foot 360° horizontal & vertical orbit camera around player character
      const dist = THREE.MathUtils.clamp(telemetryRef.orbitDistance * 0.65, 2.2, 8.0);
      const yaw = telemetryRef.orbitYawOffset;
      const pitch = THREE.MathUtils.clamp(telemetryRef.orbitPitch, -0.05, 1.12);
      desiredPos.current.set(
        targetPos.x - Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.max(targetPos.y + 0.45, targetPos.y + 1.45 + Math.sin(pitch) * dist),
        targetPos.z - Math.cos(yaw) * Math.cos(pitch) * dist
      );
      desiredLook.current.set(targetPos.x, targetPos.y + 1.32, targetPos.z);
      smoothPos.current.lerp(desiredPos.current, Math.min(1, dt * 12));
      smoothLook.current.lerp(desiredLook.current, Math.min(1, dt * 14));
      camera.position.copy(smoothPos.current);
      camera.lookAt(smoothLook.current);
      return;
    }

    const speedFactor = Math.min(1, telemetryRef.speedKmh / 180);

    if (cameraMode === 'chase') {
      // Gently recenter yaw only when driving fast AND user hasn't dragged in last 2.5s
      const sinceDrag = performance.now() - lastDragTime.current;
      if (!telemetryRef.isOrbitDragging && sinceDrag > 2500 && telemetryRef.speedKmh > 18) {
        targetYaw.current = THREE.MathUtils.lerp(targetYaw.current, 0, dt * 1.4);
      }

      const dist = telemetryRef.orbitDistance + speedFactor * 1.1;
      const yaw = telemetryRef.orbitYawOffset;
      const pitch = Math.max(-0.06, telemetryRef.orbitPitch);

      const localOffset = new THREE.Vector3(
        -Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist,
        -Math.cos(yaw) * Math.cos(pitch) * dist
      ).applyQuaternion(targetQuat);

      desiredPos.current.copy(targetPos).add(new THREE.Vector3(0, 1.25, 0)).add(localOffset);
      desiredPos.current.y = Math.max(targetPos.y + 0.55, desiredPos.current.y);

      const lookAhead = new THREE.Vector3(0, 1.05, telemetryRef.isOrbitDragging ? 0 : 2.5).applyQuaternion(
        targetQuat
      );
      desiredLook.current.copy(targetPos).add(lookAhead);

      smoothPos.current.lerp(desiredPos.current, Math.min(1, dt * 10));
      smoothLook.current.lerp(desiredLook.current, Math.min(1, dt * 12));
      camera.position.copy(smoothPos.current);
      camera.lookAt(smoothLook.current);
    } else if (cameraMode === 'first_person') {
      const yaw = telemetryRef.orbitYawOffset;
      const pitch = THREE.MathUtils.clamp(telemetryRef.orbitPitch, -0.75, 0.85);
      const driverOffset = new THREE.Vector3(
        spec.width * 0.21,
        spec.height * 0.77,
        spec.length * 0.04
      ).applyQuaternion(targetQuat);
      const lookDir = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch)
      )
        .multiplyScalar(10)
        .applyQuaternion(targetQuat);

      desiredPos.current.copy(targetPos).add(driverOffset);
      desiredLook.current.copy(desiredPos.current).add(lookDir);
      camera.position.copy(desiredPos.current);
      camera.lookAt(smoothLook.current.copy(desiredLook.current));
    } else if (cameraMode === 'hood') {
      const hoodOffset = new THREE.Vector3(0, spec.height * 0.68, spec.length * 0.28).applyQuaternion(
        targetQuat
      );
      const lookOffset = new THREE.Vector3(0, spec.height * 0.58, spec.length * 0.28 + 16).applyQuaternion(
        targetQuat
      );
      desiredPos.current.copy(targetPos).add(hoodOffset);
      desiredLook.current.copy(targetPos).add(lookOffset);
      camera.position.copy(desiredPos.current);
      camera.lookAt(desiredLook.current);
    } else if (cameraMode === 'cinematic') {
      cinAngle.current += dt * 0.35;
      const radius = 8.5;
      desiredPos.current.set(
        targetPos.x + Math.cos(cinAngle.current) * radius,
        targetPos.y + 3.2,
        targetPos.z + Math.sin(cinAngle.current) * radius
      );
      desiredLook.current.copy(targetPos).add(new THREE.Vector3(0, 1.0, 0));
      smoothPos.current.lerp(desiredPos.current, dt * 5);
      smoothLook.current.lerp(desiredLook.current, dt * 8);
      camera.position.copy(smoothPos.current);
      camera.lookAt(smoothLook.current);
    }
  });

  return null;
};
