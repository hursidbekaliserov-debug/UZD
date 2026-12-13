import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VehicleSpec, VehicleTuning } from '../../types/game';
import { useGameStore } from '../../store/useGameStore';
import {
  getBrandClusterTexture,
  getBrandInfotainmentTexture,
  getBrandLogoTexture,
} from '../../utils/proceduralTextures';
import {
  createCabinGeometry,
  createLowerBodyGeometry,
  createTireGeometry,
  getCarProfile,
} from './carGeometry';

interface Malibu2XLModelProps {
  spec: VehicleSpec;
  tuning: VehicleTuning;
  wheelSpinRef?: React.MutableRefObject<number>;
  steerAngleRef?: React.MutableRefObject<number>;
  headlightsOn?: boolean;
  highBeamsOn?: boolean;
  leftIndicator?: boolean;
  rightIndicator?: boolean;
  hazardLights?: boolean;
  braking?: boolean;
  reversing?: boolean;
  isYpxPolice?: boolean;
  enableSpotlights?: boolean;
  damageLevel?: number;
  dirtLevel?: number;
  isFoaming?: boolean;
}

export const Malibu2XLModel: React.FC<Malibu2XLModelProps> = ({
  spec,
  tuning,
  wheelSpinRef,
  steerAngleRef,
  headlightsOn = false,
  highBeamsOn = false,
  leftIndicator = false,
  rightIndicator = false,
  hazardLights = false,
  braking = false,
  reversing = false,
  isYpxPolice = false,
  enableSpotlights = false,
  damageLevel = 0,
  dirtLevel = 0,
  isFoaming = false,
}) => {
  const flWheelRef = useRef<THREE.Group>(null);
  const frWheelRef = useRef<THREE.Group>(null);
  const rlWheelRef = useRef<THREE.Group>(null);
  const rrWheelRef = useRef<THREE.Group>(null);
  const flSteerRef = useRef<THREE.Group>(null);
  const frSteerRef = useRef<THREE.Group>(null);
  const steeringWheelRef = useRef<THREE.Group>(null);
  const chassisGroupRef = useRef<THREE.Group>(null);
  const animFL = useRef(0);
  const animFR = useRef(0);
  const animRL = useRef(0);
  const animRR = useRef(0);

  const leftIndMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rightIndMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ypxRedRef = useRef<THREE.MeshStandardMaterial>(null);
  const ypxBlueRef = useRef<THREE.MeshStandardMaterial>(null);

  const L = spec.length; // 4.92
  const W = spec.width; // 1.85
  const H = spec.height; // 1.46
  const wb = spec.wheelbase; // 2.83
  const track = spec.trackWidth; // 1.60
  const wR = spec.wheelRadius * tuning.wheelSize;
  const wW = spec.wheelWidth * (tuning.wheelWidthScale ?? 1.0);
  const baseChassisY = wR * 0.42 + spec.groundClearance * 0.4;

  const clampSusp = (v: number) => Math.max(-0.11, Math.min(0.15, v));
  const targetFL = clampSusp(tuning.flSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetFR = clampSusp(tuning.frSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetRL = clampSusp(tuning.rlSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetRR = clampSusp(tuning.rrSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0);

  const profile = useMemo(() => getCarProfile(spec.id), [spec.id]);
  const bodyW = tuning.bodyKit === 'widebody' ? W + 0.08 : W;
  const lowerH = H * profile.hoodHeightRatio;
  const cabinH = H - lowerH;
  const cabinW = bodyW * 0.78;
  const frontZ = L * 0.5;
  const rearZ = -L * 0.5;

  const lowerBodyGeo = useMemo(
    () => createLowerBodyGeometry(L, bodyW, lowerH, wb, wR, profile),
    [L, bodyW, lowerH, wb, wR, profile]
  );
  const cabinGeo = useMemo(
    () => createCabinGeometry(L, bodyW, lowerH, cabinH, profile),
    [L, bodyW, lowerH, cabinH, profile]
  );
  const tireGeo = useMemo(() => createTireGeometry(wR, wW), [wR, wW]);

  const chevLogoTex = useMemo(() => getBrandLogoTexture('chevrolet'), []);
  const clusterTex = useMemo(() => getBrandClusterTexture('CHEVROLET', 'MALIBU XL', '#38bdf8'), []);
  const myLinkTex = useMemo(() => getBrandInfotainmentTexture('Chevrolet MyLink', '#38bdf8'), []);

  const paintProps = useMemo(() => {
    const color = isFoaming ? '#e2e8f0' : isYpxPolice ? '#f8fafc' : tuning.bodyColor;
    const dirtRough = (dirtLevel / 100) * 0.45;
    if (isFoaming) {
      return { color, metalness: 0.05, roughness: 0.9, clearcoat: 0.1, clearcoatRoughness: 0.8 };
    }
    if (tuning.paintFinish === 'matte') {
      return { color, metalness: 0.18, roughness: Math.min(0.95, 0.68 + dirtRough), clearcoat: 0.08, clearcoatRoughness: 0.6 };
    }
    if (tuning.paintFinish === 'gloss') {
      return { color, metalness: 0.25, roughness: Math.min(0.9, 0.14 + dirtRough), clearcoat: 1.0 - dirtRough, clearcoatRoughness: 0.06 };
    }
    return {
      color,
      metalness: 0.85,
      roughness: Math.min(0.9, 0.18 + dirtRough),
      clearcoat: 1.0 - dirtRough,
      clearcoatRoughness: 0.08,
    };
  }, [tuning.bodyColor, tuning.paintFinish, isYpxPolice, dirtLevel, isFoaming]);

  const cameraMode = useGameStore((s) => s.cameraMode);
  const glassProps = useMemo(
    () =>
      cameraMode === 'first_person'
        ? {
            color: '#e2f1ff',
            roughness: 0.03,
            metalness: 0.0,
            clearcoat: 0.4,
            clearcoatRoughness: 0.04,
            ior: 1.5,
            reflectivity: 0.2,
            transparent: true,
            opacity: 0.12,
            side: THREE.DoubleSide,
          }
        : {
            color: '#04060a',
            roughness: 0.04,
            metalness: 0.25,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            ior: 1.5,
            reflectivity: 1.0,
            transparent: true,
            opacity: Math.max(0.88, 0.72 + tuning.windowTint * 0.25),
            side: THREE.FrontSide,
          },
    [tuning.windowTint, cameraMode]
  );

  const headlightColor = useMemo(() => {
    switch (tuning.headlightStyle) {
      case 'amber_gt':
        return '#fbbf24';
      case 'ice_blue':
        return '#7dd3fc';
      case 'halogen':
        return '#fef08a';
      default:
        return '#f8fafc';
    }
  }, [tuning.headlightStyle]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const spin = wheelSpinRef ? wheelSpinRef.current : 0;
    const steer = steerAngleRef ? steerAngleRef.current : 0;

    const frontDamp = Math.min(1, dt * 3.4);
    const rearDamp = Math.min(1, dt * 2.9);
    animFL.current = THREE.MathUtils.lerp(animFL.current, targetFL, frontDamp);
    animFR.current = THREE.MathUtils.lerp(animFR.current, targetFR, frontDamp);
    animRL.current = THREE.MathUtils.lerp(animRL.current, targetRL, rearDamp);
    animRR.current = THREE.MathUtils.lerp(animRR.current, targetRR, rearDamp);

    if (chassisGroupRef.current) {
      const avg = (animFL.current + animFR.current + animRL.current + animRR.current) * 0.25;
      const frontAvg = (animFL.current + animFR.current) * 0.5;
      const rearAvg = (animRL.current + animRR.current) * 0.5;
      const leftAvg = (animFL.current + animRL.current) * 0.5;
      const rightAvg = (animFR.current + animRR.current) * 0.5;
      const pitch = Math.atan2(frontAvg - rearAvg, Math.max(1.5, wb));
      const roll = Math.atan2(leftAvg - rightAvg, Math.max(1.2, track));
      chassisGroupRef.current.position.y = baseChassisY + avg;
      chassisGroupRef.current.rotation.x = -pitch;
      chassisGroupRef.current.rotation.z = roll;
    }

    if (flSteerRef.current) flSteerRef.current.rotation.y = steer;
    if (frSteerRef.current) frSteerRef.current.rotation.y = steer;
    if (flWheelRef.current) flWheelRef.current.rotation.x = spin;
    if (frWheelRef.current) frWheelRef.current.rotation.x = spin;
    if (rlWheelRef.current) rlWheelRef.current.rotation.x = spin;
    if (rrWheelRef.current) rrWheelRef.current.rotation.x = spin;
    if (steeringWheelRef.current) steeringWheelRef.current.rotation.z = -steer * 2.4;

    const blink = Math.floor(clock.elapsedTime * 3.2) % 2 === 0;
    if (leftIndMatRef.current) {
      leftIndMatRef.current.emissiveIntensity = (leftIndicator || hazardLights) && blink ? 4.5 : 0.0;
    }
    if (rightIndMatRef.current) {
      rightIndMatRef.current.emissiveIntensity = (rightIndicator || hazardLights) && blink ? 4.5 : 0.0;
    }
    if (isYpxPolice && ypxRedRef.current && ypxBlueRef.current) {
      const fastBlink = Math.floor(clock.elapsedTime * 8) % 2 === 0;
      ypxRedRef.current.emissiveIntensity = fastBlink ? 5 : 0.2;
      ypxBlueRef.current.emissiveIntensity = fastBlink ? 0.2 : 5;
    }
  });

  // 10-Spoke (5-Twin-Spoke) Machined Alloy Wheel + Ventilated Rotor + Red Caliper
  const renderAlloyRim = (isLeft: boolean) => {
    const rimRatio = tuning.tireProfile === 'low_profile' ? 0.77 : 0.67;
    const r = wR * rimRatio;
    const outSign = isLeft ? 1 : -1;
    const rimColor = tuning.rimColor || '#e4e4e7';
    const spokePairs = tuning.rimStyle === 'sport_5' ? 5 : tuning.rimStyle === 'turbine_ev' ? 8 : 5;
    const isTwin = tuning.rimStyle === 'stock' || tuning.rimStyle === 'mesh_bbs' || tuning.rimStyle === 'deep_dish';

    return (
      <group>
        {/* Outer Machined Alloy Barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r, r, wW * 0.84, 32, 1, true]} />
          <meshStandardMaterial color={rimColor} metalness={0.92} roughness={0.14} />
        </mesh>
        {/* Inner Dark Rim Barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r * 0.94, r * 0.94, wW * 0.76, 28]} />
          <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.45} />
        </mesh>
        {/* Center Hub + 5 Lug Nuts + Chevrolet Cap */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[outSign * wW * 0.14, 0, 0]}>
          <cylinderGeometry args={[r * 0.24, r * 0.26, wW * 0.55, 16]} />
          <meshStandardMaterial color={rimColor} metalness={0.92} roughness={0.15} />
        </mesh>
        <mesh position={[outSign * (wW * 0.43), 0, 0]} rotation={[0, outSign * Math.PI / 2, 0]}>
          <circleGeometry args={[r * 0.16, 16]} />
          <meshStandardMaterial map={chevLogoTex} transparent roughness={0.2} />
        </mesh>
        {Array.from({ length: 5 }).map((_, i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh
              key={`lug-${i}`}
              position={[outSign * wW * 0.40, Math.cos(a) * r * 0.20, Math.sin(a) * r * 0.20]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.012, 0.012, 0.03, 6]} />
              <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.1} />
            </mesh>
          );
        })}
        {/* Ventilated Brake Rotor & Red Performance Caliper */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r * 0.74, r * 0.74, 0.04, 24]} />
          <meshStandardMaterial color="#71717a" metalness={0.92} roughness={0.28} />
        </mesh>
        <mesh position={[outSign * 0.02, r * 0.44, -r * 0.34]}>
          <boxGeometry args={[0.08, r * 0.36, r * 0.26]} />
          <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.25} />
        </mesh>
        {/* 5-Twin-Spoke (10-Spoke) Sculpted Geometry */}
        {Array.from({ length: spokePairs }).map((_, i) => {
          const baseAngle = (i / spokePairs) * Math.PI * 2;
          const offsets = isTwin ? [-0.14, 0.14] : [0];
          return offsets.map((off, j) => {
            const ang = baseAngle + off;
            return (
              <mesh
                key={`sp-${i}-${j}`}
                position={[outSign * wW * 0.25, Math.cos(ang) * r * 0.52, Math.sin(ang) * r * 0.52]}
                rotation={[ang + (tuning.rimStyle === 'turbine_ev' ? 0.22 : -off * 0.6), 0, 0]}
              >
                <boxGeometry args={[wW * 0.22, r * 0.80, 0.024]} />
                <meshStandardMaterial color={rimColor} metalness={0.92} roughness={0.14} />
              </mesh>
            );
          });
        })}
      </group>
    );
  };

  const renderWheel = (isFront: boolean, isLeft: boolean) => {
    const fitment = tuning.wheelOffset ?? 0;
    const xPos = (isLeft ? 1 : -1) * (track * 0.5 + fitment + (tuning.bodyKit === 'widebody' ? 0.04 : 0));
    const zPos = isFront ? wb * 0.5 : -wb * 0.5;
    const camberDeg = isFront ? (tuning.frontCamber ?? 0) : (tuning.rearCamber ?? 0);
    const camberRad = (camberDeg * Math.PI) / 180;
    const wheelCamberZ = isLeft ? -camberRad : camberRad;
    const wheelCenterY = wR * Math.cos(Math.abs(camberRad));
    const steerRef = isFront ? (isLeft ? flSteerRef : frSteerRef) : undefined;
    const spinRef = isFront ? (isLeft ? flWheelRef : frWheelRef) : isLeft ? rlWheelRef : rrWheelRef;

    return (
      <group key={`${isFront}-${isLeft}`} position={[xPos, wheelCenterY, zPos]} ref={steerRef}>
        <mesh position={[-Math.sign(xPos) * 0.14, 0.22, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.44, 8]} />
          <meshStandardMaterial color="#dc2626" metalness={0.7} roughness={0.25} />
        </mesh>
        <group rotation={[0, 0, wheelCamberZ]}>
          <group ref={spinRef}>
            <mesh geometry={tireGeo} castShadow receiveShadow>
              <meshStandardMaterial color="#141417" roughness={0.75} metalness={0.05} />
            </mesh>
            {renderAlloyRim(isLeft)}
          </group>
        </group>
      </group>
    );
  };

  return (
    <group>
      {renderWheel(true, true)}
      {renderWheel(true, false)}
      {renderWheel(false, true)}
      {renderWheel(false, false)}

      {/* MAIN SCULPTED MALIBU 2 XL BODY & COCKPIT */}
      <group ref={chassisGroupRef} position={[0, baseChassisY, 0]}>
        <mesh geometry={lowerBodyGeo} castShadow receiveShadow>
          <meshPhysicalMaterial {...paintProps} />
        </mesh>
        <mesh geometry={cabinGeo} castShadow receiveShadow>
          <meshPhysicalMaterial {...paintProps} />
        </mesh>

        {/* Sculpted Hood Power-Dome Creases */}
        {[0.24, -0.24].map((xOff, i) => (
          <mesh key={`hcrease-${i}`} position={[xOff * bodyW, lowerH * 0.96, frontZ * 0.56]} rotation={[0.09, 0, 0]}>
            <boxGeometry args={[0.036, 0.025, L * 0.28]} />
            <meshPhysicalMaterial {...paintProps} />
          </mesh>
        ))}

        {/* Side Body Shoulder Crease & Lower Door Scallop */}
        {[1, -1].map((side) => (
          <group key={`side-lines-${side}`}>
            <mesh position={[side * (bodyW * 0.502), lowerH * 0.84, 0]}>
              <boxGeometry args={[0.012, 0.02, L * 0.62]} />
              <meshPhysicalMaterial {...paintProps} />
            </mesh>
            <mesh position={[side * (bodyW * 0.502), lowerH * 0.26, -0.05]}>
              <boxGeometry args={[0.014, 0.022, wb * 0.65]} />
              <meshStandardMaterial color="#09090b" roughness={0.6} />
            </mesh>
            {/* Red-accented MALIBU Front Door Badge */}
            <mesh position={[side * (bodyW * 0.505), lowerH * 0.52, L * 0.14]}>
              <boxGeometry args={[0.012, 0.028, 0.22]} />
              <meshStandardMaterial color="#dc2626" metalness={0.7} roughness={0.25} />
            </mesh>
            {/* Door Seam Lines & Handles with Chrome Accent */}
            {[0.14, -0.04, -0.22].map((zRat, i) => (
              <mesh key={i} position={[side * (bodyW * 0.501), lowerH * 0.54, L * zRat]}>
                <boxGeometry args={[0.008, lowerH * 0.74, 0.01]} />
                <meshStandardMaterial color="#09090b" roughness={0.8} />
              </mesh>
            ))}
            {[0.02, -0.15].map((zRat, i) => (
              <group key={`hdl-${i}`} position={[side * (bodyW * 0.51), lowerH * 0.78, L * zRat]}>
                <mesh castShadow>
                  <boxGeometry args={[0.03, 0.032, 0.16]} />
                  <meshPhysicalMaterial {...paintProps} />
                </mesh>
                <mesh position={[side * 0.016, 0, 0]}>
                  <boxGeometry args={[0.006, 0.01, 0.14]} />
                  <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.12} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Redline Black Side Mirrors with Thin Horizontal Red Accent Stripe */}
        {[1, -1].map((side) => (
          <group key={`mir-${side}`} position={[side * (bodyW * 0.52), lowerH * 0.96, L * 0.15]}>
            <mesh position={[-side * 0.04, -0.02, 0]}>
              <boxGeometry args={[0.08, 0.03, 0.05]} />
              <meshStandardMaterial color="#09090b" />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.16, 0.09, 0.11]} />
              <meshStandardMaterial color="#09090b" metalness={0.5} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.057]}>
              <boxGeometry args={[0.14, 0.016, 0.01]} />
              <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={0.35} />
            </mesh>
          </group>
        ))}

        {/* Panoramic Sunroof & Shark-Fin Antenna */}
        <mesh position={[0, lowerH + cabinH + 0.005, -L * 0.04]}>
          <boxGeometry args={[cabinW * 0.68, 0.025, L * 0.24]} />
          <meshPhysicalMaterial {...glassProps} />
        </mesh>
        <mesh position={[0, lowerH + cabinH + 0.04, -L * 0.22]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.04, 0.07, 0.14]} />
          <meshPhysicalMaterial {...paintProps} />
        </mesh>

        {/* Flush Automotive Safety Glass (Windshield, Rear, Side + Chrome Surround) */}
        <group position={[0, lowerH + cabinH * 0.46, L * 0.12]} rotation={[-0.82, 0, 0]}>
          <mesh>
            <boxGeometry args={[cabinW * 0.88, cabinH * 1.15, 0.025]} />
            <meshPhysicalMaterial {...glassProps} />
          </mesh>
          {damageLevel > 55 && (
            <mesh position={[0.18, -0.05, 0.02]} rotation={[0, 0, 0.4]}>
              <planeGeometry args={[0.45, 0.35]} />
              <meshBasicMaterial color="#e2e8f0" wireframe transparent opacity={0.45} />
            </mesh>
          )}
        </group>
        <mesh position={[0, lowerH + cabinH * 0.46, -L * 0.26]} rotation={[0.95, 0, 0]}>
          <boxGeometry args={[cabinW * 0.84, cabinH * 1.12, 0.025]} />
          <meshPhysicalMaterial {...glassProps} />
        </mesh>
        {[1, -1].map((side) => (
          <group key={`win-${side}`}>
            <mesh position={[side * (cabinW * 0.49), lowerH + cabinH * 0.44, -L * 0.05]}>
              <boxGeometry args={[0.018, cabinH * 0.68, L * 0.40]} />
              <meshPhysicalMaterial {...glassProps} />
            </mesh>
            <mesh position={[side * (cabinW * 0.495), lowerH + cabinH * 0.44, -L * 0.03]}>
              <boxGeometry args={[0.025, cabinH * 0.72, 0.08]} />
              <meshStandardMaterial color="#09090b" roughness={0.3} />
            </mesh>
            <mesh position={[side * (cabinW * 0.505), lowerH * 0.98, -L * 0.05]}>
              <boxGeometry args={[0.015, 0.022, L * 0.44]} />
              <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.12} />
            </mesh>
          </group>
        ))}

        {/* FRONT FASCIA: DUAL-PORT HONEYCOMB GRILLE, BOWTIE, SWEPT LED HEADLIGHTS & BLADE DRLs */}
        <group
          position={[0, damageLevel > 25 ? -0.03 : 0, frontZ]}
          rotation={[damageLevel > 35 ? 0.06 : 0, 0, damageLevel > 50 ? 0.03 : 0]}
        >
          <mesh position={[0, 0.11, -0.02]} castShadow>
            <boxGeometry args={[bodyW * 0.92, 0.07, 0.16]} />
            <meshStandardMaterial color="#111114" metalness={0.4} roughness={0.3} />
          </mesh>
          {/* Slim Upper Grille + Wide Lower Hexagonal Honeycomb Grille */}
          <mesh position={[0, lowerH * 0.62, 0.02]}>
            <boxGeometry args={[bodyW * 0.56, lowerH * 0.15, 0.06]} />
            <meshStandardMaterial color="#09090b" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, lowerH * 0.34, 0.025]}>
            <boxGeometry args={[bodyW * 0.64, lowerH * 0.32, 0.06]} />
            <meshStandardMaterial color="#09090b" roughness={0.4} metalness={0.5} />
          </mesh>
          {[-0.08, -0.02, 0.04, 0.10].map((yOff, i) => (
            <mesh key={i} position={[0, lowerH * 0.34 + yOff, 0.056]}>
              <boxGeometry args={[bodyW * 0.60, 0.014, 0.015]} />
              <meshStandardMaterial color="#27272a" metalness={0.75} roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[0, lowerH * 0.53, 0.056]}>
            <boxGeometry args={[bodyW * 0.66, 0.036, 0.02]} />
            <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, lowerH * 0.56, 0.07]}>
            <planeGeometry args={[0.16, 0.16]} />
            <meshStandardMaterial map={chevLogoTex} transparent roughness={0.2} metalness={0.5} />
          </mesh>
          {/* Swept LED Projector Headlights + DRL Blades */}
          {[1, -1].map((side) => (
            <group key={`hl-${side}`} position={[side * bodyW * 0.35, lowerH * 0.64, -0.02]}>
              <mesh rotation={[0, side * -0.18, 0]}>
                <boxGeometry args={[0.34, 0.11, 0.10]} />
                <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.2} />
              </mesh>
              <mesh position={[side * -0.04, 0.005, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.036, 0.036, 0.04, 16]} />
                <meshStandardMaterial
                  color={headlightColor}
                  emissive={headlightColor}
                  emissiveIntensity={headlightsOn ? (highBeamsOn ? 6.0 : 3.6) : 0.45}
                />
              </mesh>
              <mesh position={[0, 0.042, 0.045]} rotation={[0, side * -0.18, 0]}>
                <boxGeometry args={[0.31, 0.018, 0.025]} />
                <meshStandardMaterial color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={headlightsOn ? 3.2 : 1.1} />
              </mesh>
              <mesh position={[side * 0.03, -0.22, -0.01]} rotation={[0, side * -0.15, side * 0.25]}>
                <boxGeometry args={[0.21, 0.045, 0.06]} />
                <meshStandardMaterial color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={headlightsOn ? 2.8 : 0.9} />
              </mesh>
              <mesh position={[side * 0.14, -0.04, 0.02]}>
                <boxGeometry args={[0.07, 0.04, 0.06]} />
                <meshStandardMaterial ref={side === 1 ? leftIndMatRef : rightIndMatRef} color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0} />
              </mesh>
            </group>
          ))}
        </group>

        {enableSpotlights && headlightsOn && (
          <>
            <pointLight position={[0, lowerH * 0.65, frontZ + 2.5]} intensity={highBeamsOn ? 24 : 12} distance={highBeamsOn ? 45 : 28} color={headlightColor} />
            <pointLight position={[0, lowerH * 0.5, frontZ + 10]} intensity={highBeamsOn ? 32 : 14} distance={highBeamsOn ? 65 : 35} color={headlightColor} />
          </>
        )}

        {/* REAR FASCIA: WRAP-AROUND DUAL TAILLIGHTS, BOWTIE, LIP SPOILER & TRAPEZOIDAL EXHAUSTS */}
        <group position={[0, 0, rearZ]}>
          {/* Integrated Subtle Trunk Lip Spoiler */}
          <mesh position={[0, lowerH * 0.98, 0.14]}>
            <boxGeometry args={[bodyW * 0.78, 0.04, 0.10]} />
            <meshPhysicalMaterial {...paintProps} />
          </mesh>
          <mesh position={[0, 0.12, 0.04]}>
            <boxGeometry args={[bodyW * 0.84, 0.12, 0.10]} />
            <meshStandardMaterial color="#111114" roughness={0.5} />
          </mesh>
          {[1, -1].map((side) => {
            const tlBase = tuning.taillightStyle === 'smoked_black' ? '#27272a' : tuning.taillightStyle === 'clear_euro' ? '#e2e8f0' : '#ef4444';
            return (
              <group key={`tl-${side}`} position={[side * bodyW * 0.34, lowerH * 0.72, 0.02]}>
                <mesh rotation={[0, side * 0.12, 0]}>
                  <boxGeometry args={[0.36, 0.105, 0.08]} />
                  <meshStandardMaterial color={tlBase} emissive="#dc2626" emissiveIntensity={braking ? 5.2 : headlightsOn ? 2.2 : 0.45} />
                </mesh>
                <mesh position={[-side * 0.14, 0.015, -0.025]}>
                  <boxGeometry args={[0.14, 0.045, 0.04]} />
                  <meshStandardMaterial color="#f8fafc" emissive={reversing ? '#ffffff' : '#ef4444'} emissiveIntensity={reversing ? 4.2 : headlightsOn ? 1.8 : 0.3} />
                </mesh>
              </group>
            );
          })}
          <mesh position={[0, lowerH * 0.72, -0.025]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.15, 0.15]} />
            <meshStandardMaterial map={chevLogoTex} transparent roughness={0.2} metalness={0.5} />
          </mesh>
          {/* Dual Trapezoidal Chrome Exhaust Outlets + Red Reflectors */}
          {[-1, 1].map((s) => (
            <group key={`ex-${s}`} position={[s * bodyW * 0.34, 0.12, -0.03]}>
              <mesh>
                <boxGeometry args={[0.24, 0.085, 0.08]} />
                <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.14} />
              </mesh>
              <mesh position={[0, 0, -0.02]}>
                <boxGeometry args={[0.19, 0.055, 0.06]} />
                <meshStandardMaterial color="#09090b" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.09, 0.01]}>
                <boxGeometry args={[0.18, 0.025, 0.03]} />
                <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.4} />
              </mesh>
            </group>
          ))}
        </group>

        {/* PART 2: DETAILED MALIBU 2 XL REDLINE INTERIOR COCKPIT */}
        <group position={[0, lowerH * 0.56, 0]}>
          {/* Light-Gray Headliner & A/B/C Pillars */}
          <mesh position={[0, cabinH * 0.86, -L * 0.05]}>
            <boxGeometry args={[cabinW * 0.76, 0.02, L * 0.44]} />
            <meshStandardMaterial color="#d4d4d8" roughness={0.9} />
          </mesh>
          {/* Floor & Wood-Grain Center Console */}
          <mesh position={[0, -0.14, 0]}>
            <boxGeometry args={[cabinW * 0.85, 0.06, L * 0.42]} />
            <meshStandardMaterial color="#0f0f12" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.02, L * 0.02]}>
            <boxGeometry args={[0.22, 0.22, L * 0.32]} />
            <meshStandardMaterial color="#18181b" roughness={0.6} />
          </mesh>
          {/* Dark Wood-Grain Console Trim + Cupholders */}
          <mesh position={[0, 0.095, L * 0.02]}>
            <boxGeometry args={[0.18, 0.015, L * 0.24]} />
            <meshStandardMaterial color="#3b2314" roughness={0.35} metalness={0.15} />
          </mesh>
          {/* Red-Stitched Center Armrest */}
          <mesh position={[0, 0.13, -L * 0.06]}>
            <boxGeometry args={[0.20, 0.06, 0.28]} />
            <meshStandardMaterial color="#141417" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.162, -L * 0.06]}>
            <boxGeometry args={[0.012, 0.006, 0.26]} />
            <meshStandardMaterial color="#d92b2b" />
          </mesh>
          {/* Leather Gear Shifter with Red-Stitched Boot */}
          <group position={[0, 0.13, L * 0.08]}>
            <mesh>
              <cylinderGeometry args={[0.025, 0.032, 0.12, 10]} />
              <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.07, 0]}>
              <sphereGeometry args={[0.04, 12, 12]} />
              <meshStandardMaterial color="#18181b" roughness={0.35} />
            </mesh>
          </group>

          {/* Dual-Cockpit Black Leather Dashboard + Red Contrast Stitching */}
          <mesh position={[0, 0.18, L * 0.20]}>
            <boxGeometry args={[cabinW * 0.88, 0.22, 0.36]} />
            <meshStandardMaterial color="#16161a" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.292, L * 0.165]}>
            <boxGeometry args={[cabinW * 0.82, 0.008, 0.012]} />
            <meshStandardMaterial color="#d92b2b" />
          </mesh>

          {/* Illuminated Digital/Analog Instrument Cluster */}
          <mesh position={[cabinW * 0.24, 0.27, L * 0.135]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.28, 0.11]} />
            <meshStandardMaterial map={clusterTex} emissiveMap={clusterTex} emissive="#ffffff" emissiveIntensity={0.9} />
          </mesh>

          {/* Floating Central MyLink Touchscreen + Brushed Aluminum Air Vents */}
          <mesh position={[0, 0.28, L * 0.14]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.28, 0.175]} />
            <meshStandardMaterial map={myLinkTex} emissiveMap={myLinkTex} emissive="#ffffff" emissiveIntensity={0.75} />
          </mesh>
          {[-0.17, 0.17].map((vx, i) => (
            <mesh key={`vent-${i}`} position={[vx, 0.27, L * 0.135]}>
              <boxGeometry args={[0.05, 0.16, 0.04]} />
              <meshStandardMaterial color="#a1a1aa" metalness={0.85} roughness={0.22} />
            </mesh>
          ))}
          {/* Climate Control Dials */}
          <mesh position={[0, 0.14, L * 0.135]}>
            <boxGeometry args={[0.24, 0.09, 0.04]} />
            <meshStandardMaterial color="#09090b" roughness={0.4} />
          </mesh>
          {[-0.08, 0.08].map((dx, i) => (
            <mesh key={`dial-${i}`} position={[dx, 0.14, L * 0.115]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.02, 12]} />
              <meshStandardMaterial color="#d4d4d8" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
          {/* Overhead Rearview Mirror */}
          <mesh position={[0, cabinH * 0.72, L * 0.08]}>
            <boxGeometry args={[0.18, 0.055, 0.03]} />
            <meshStandardMaterial color="#09090b" metalness={0.5} roughness={0.2} />
          </mesh>

          {/* 3-Spoke Leather Steering Wheel with Red Stitching, Silver Trim & Bowtie */}
          <group ref={steeringWheelRef} position={[cabinW * 0.24, 0.26, L * 0.075]} rotation={[0.32, 0, 0]}>
            <mesh>
              <torusGeometry args={[0.145, 0.022, 10, 24]} />
              <meshStandardMaterial color="#09090b" roughness={0.45} />
            </mesh>
            <mesh>
              <torusGeometry args={[0.132, 0.005, 6, 24]} />
              <meshStandardMaterial color="#d92b2b" />
            </mesh>
            <mesh>
              <boxGeometry args={[0.26, 0.038, 0.022]} />
              <meshStandardMaterial color="#3f3f46" metalness={0.65} />
            </mesh>
            <mesh position={[0, -0.06, 0]}>
              <boxGeometry args={[0.045, 0.12, 0.022]} />
              <meshStandardMaterial color="#d4d4d8" metalness={0.85} />
            </mesh>
            <mesh position={[0, 0, -0.015]}>
              <cylinderGeometry args={[0.05, 0.05, 0.03, 14]} />
              <meshStandardMaterial color="#18181b" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, -0.033]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.06, 0.06]} />
              <meshStandardMaterial map={chevLogoTex} transparent roughness={0.2} />
            </mesh>
          </group>

          {/* Sculpted Black Leather Front & Rear Seats */}
          {[0.25, -0.25].map((sx, idx) => (
            <group key={`fseat-${idx}`} position={[sx * cabinW, 0.02, -L * 0.02]}>
              <mesh position={[0, 0, 0.06]}>
                <boxGeometry args={[0.42, 0.10, 0.42]} />
                <meshStandardMaterial color="#18181b" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.24, -0.10]} rotation={[-0.14, 0, 0]}>
                <boxGeometry args={[0.40, 0.46, 0.12]} />
                <meshStandardMaterial color="#18181b" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.52, -0.13]}>
                <boxGeometry args={[0.20, 0.14, 0.09]} />
                <meshStandardMaterial color="#18181b" roughness={0.75} />
              </mesh>
            </group>
          ))}
          <group position={[0, 0.03, -L * 0.18]}>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[cabinW * 0.78, 0.12, 0.40]} />
              <meshStandardMaterial color="#18181b" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.24, -0.12]} rotation={[-0.15, 0, 0]}>
              <boxGeometry args={[cabinW * 0.78, 0.44, 0.12]} />
              <meshStandardMaterial color="#18181b" roughness={0.8} />
            </mesh>
          </group>

          {/* Door Panels with Dark Wood-Grain Trim */}
          {[1, -1].map((side) => (
            <group key={`dpanel-${side}`} position={[side * (cabinW * 0.43), 0.10, 0]}>
              <mesh>
                <boxGeometry args={[0.04, 0.28, L * 0.38]} />
                <meshStandardMaterial color="#16161a" roughness={0.7} />
              </mesh>
              <mesh position={[-side * 0.022, 0.04, 0]}>
                <boxGeometry args={[0.01, 0.05, L * 0.32]} />
                <meshStandardMaterial color="#3b2314" roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>

        {/* SPOILERS */}
        {tuning.spoiler !== 'none' && (
          <group position={[0, lowerH + 0.04, rearZ + 0.18]}>
            {tuning.spoiler === 'lip' && (
              <mesh castShadow>
                <boxGeometry args={[bodyW * 0.80, 0.045, 0.12]} />
                <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.3} />
              </mesh>
            )}
            {tuning.spoiler === 'sport' && (
              <mesh position={[0, 0.14, 0]} castShadow>
                <boxGeometry args={[bodyW * 0.86, 0.04, 0.22]} />
                <meshPhysicalMaterial {...paintProps} />
              </mesh>
            )}
            {tuning.spoiler === 'gt_wing' && (
              <mesh position={[0, 0.26, -0.04]} castShadow>
                <boxGeometry args={[bodyW * 0.98, 0.035, 0.28]} />
                <meshStandardMaterial color="#09090b" metalness={0.7} roughness={0.25} />
              </mesh>
            )}
          </group>
        )}

        {/* NEON UNDERGLOW */}
        {tuning.neonColor !== 'none' && !isYpxPolice && (
          <pointLight position={[0, -0.08, 0]} color={tuning.neonColor} intensity={4.5} distance={5.5} />
        )}

        {/* YPX POLICE LIVERY & LIGHTBAR */}
        {isYpxPolice && (
          <group>
            {[1, -1].map((side) => (
              <mesh key={side} position={[side * (bodyW * 0.502), lowerH * 0.56, 0]}>
                <boxGeometry args={[0.015, 0.14, L * 0.72]} />
                <meshStandardMaterial color="#0284c7" roughness={0.3} />
              </mesh>
            ))}
            <group position={[0, lowerH + cabinH + 0.06, -L * 0.04]}>
              <mesh position={[0.24, 0, 0]}>
                <boxGeometry args={[0.40, 0.10, 0.20]} />
                <meshStandardMaterial ref={ypxRedRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={3} />
              </mesh>
              <mesh position={[-0.24, 0, 0]}>
                <boxGeometry args={[0.40, 0.10, 0.20]} />
                <meshStandardMaterial ref={ypxBlueRef} color="#3b82f6" emissive="#3b82f6" emissiveIntensity={3} />
              </mesh>
            </group>
          </group>
        )}
      </group>
    </group>
  );
};

