import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VehicleSpec, VehicleTuning } from '../../types/game';
import { getBrandConfig } from '../../data/brandRegistry';
import { MalibuGLBModel } from './MalibuGLBModel';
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

interface ProceduralVehicleProps {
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

export const ProceduralVehicle: React.FC<ProceduralVehicleProps> = (props) => {
  if (props.spec.id === 'chevrolet_malibu_2_xl') {
    return <MalibuGLBModel {...props} />;
  }
  return <GenericProceduralVehicle {...props} />;
};

const GenericProceduralVehicle: React.FC<ProceduralVehicleProps> = ({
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

  const L = spec.length;
  const W = spec.width;
  const H = spec.height;
  const wb = spec.wheelbase;
  const track = spec.trackWidth;
  const wR = spec.wheelRadius * tuning.wheelSize;
  const wW = spec.wheelWidth * (tuning.wheelWidthScale ?? 1.0);
  const baseChassisY = wR * 0.42 + spec.groundClearance * 0.4;
  const clampSusp = (v: number) => Math.max(-0.11, Math.min(0.15, v));
  const targetFL = clampSusp(tuning.flSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetFR = clampSusp(tuning.frSusp ?? tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetRL = clampSusp(tuning.rlSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0);
  const targetRR = clampSusp(tuning.rrSusp ?? tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0);

  const profile = useMemo(() => getCarProfile(spec.id), [spec.id]);
  const brandConfig = useMemo(() => getBrandConfig(spec.brand), [spec.brand]);
  const isBYD = spec.brand === 'BYD';
  const isBMW = spec.brand === 'BMW';
  const isMercedes = spec.brand === 'Mercedes-Benz';
  const isKia = spec.brand === 'Kia';
  const isToyota = spec.brand === 'Toyota';
  const isHyundai = spec.brand === 'Hyundai';
  const isMalibu = spec.id === 'chevrolet_malibu_2_xl';
  const isGentra = spec.id === 'chevrolet_gentra' || spec.id === 'chevrolet_lacetti';
  const isHan = spec.id === 'byd_han';
  const isSongPlus = spec.id === 'byd_song_plus';
  const isVan = profile.isVan;
  const isSUV = profile.isSUV;

  const bodyW = tuning.bodyKit === 'widebody' ? W + 0.08 : W;
  const lowerH = H * profile.hoodHeightRatio;
  const cabinH = H - lowerH;

  // Sculpted 3D geometries
  const lowerBodyGeo = useMemo(
    () => createLowerBodyGeometry(L, bodyW, lowerH, wb, wR, profile),
    [L, bodyW, lowerH, wb, wR, profile]
  );
  const cabinGeo = useMemo(
    () => createCabinGeometry(L, bodyW, lowerH, cabinH, profile),
    [L, bodyW, lowerH, cabinH, profile]
  );
  const tireGeo = useMemo(() => createTireGeometry(wR, wW), [wR, wW]);

  const brandLogoTexture = useMemo(
    () => getBrandLogoTexture(brandConfig.brandId),
    [brandConfig.brandId]
  );
  const clusterTexture = useMemo(
    () => getBrandClusterTexture(brandConfig.brandName, spec.name, brandConfig.clusterAccent),
    [brandConfig.brandName, spec.name, brandConfig.clusterAccent]
  );
  const myLinkTexture = useMemo(
    () => getBrandInfotainmentTexture(brandConfig.infotainmentTitle, brandConfig.accentColor),
    [brandConfig.infotainmentTitle, brandConfig.accentColor]
  );

  // Realistic automotive PBR paint material (affected by dirt & foam)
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

    // Smooth 4-corner pneumatic suspension animation synced with 1.2-1.5s pnevma audio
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

  const frontZ = L * 0.5;
  const rearZ = -L * 0.5;
  const cabinW = bodyW * (isVan ? 0.88 : 0.78);

  const renderRim = (isLeft: boolean) => {
    const rimRatio = tuning.tireProfile === 'low_profile' ? 0.77 : 0.65;
    const r = wR * rimRatio;
    const rimMat = (
      <meshStandardMaterial color={tuning.rimColor} metalness={0.88} roughness={0.16} />
    );
    const spokeCount =
      tuning.rimStyle === 'sport_5'
        ? 5
        : tuning.rimStyle === 'mesh_bbs'
          ? 10
          : tuning.rimStyle === 'turbine_ev'
            ? 8
            : isMalibu
              ? 10
              : isHan || isSongPlus
                ? 8
                : 6;

    const outSign = isLeft ? 1 : -1;

    return (
      <group>
        {/* Outer rim barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r, r, wW * 0.84, 28, 1, true]} />
          {rimMat}
        </mesh>
        {/* Inner dark barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r * 0.94, r * 0.94, wW * 0.76, 24]} />
          <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.5} />
        </mesh>
        {/* Center hub & brand logo cap */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[outSign * wW * 0.14, 0, 0]}>
          <cylinderGeometry args={[r * 0.24, r * 0.26, wW * 0.55, 16]} />
          {rimMat}
        </mesh>
        <mesh
          position={[outSign * (wW * 0.43), 0, 0]}
          rotation={[0, outSign * Math.PI / 2, 0]}
        >
          <circleGeometry args={[r * 0.16, 16]} />
          <meshStandardMaterial map={brandLogoTexture} transparent roughness={0.2} />
        </mesh>
        {/* Brake disc */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r * 0.72, r * 0.72, 0.04, 24]} />
          <meshStandardMaterial color="#71717a" metalness={0.92} roughness={0.3} />
        </mesh>
        {/* Brake caliper */}
        <mesh position={[outSign * 0.02, r * 0.42, -r * 0.35]}>
          <boxGeometry args={[0.08, r * 0.35, r * 0.25]} />
          <meshStandardMaterial
            color={isMalibu || isHan ? '#dc2626' : '#52525b'}
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>
        {/* Sculpted Alloy Spokes */}
        {Array.from({ length: spokeCount }).map((_, i) => {
          const angle = (i / spokeCount) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[outSign * wW * 0.22, Math.cos(angle) * r * 0.50, Math.sin(angle) * r * 0.50]}
              rotation={[angle + (tuning.rimStyle === 'turbine_ev' || isHan ? 0.22 : 0), 0, 0]}
            >
              <boxGeometry
                args={[
                  wW * 0.24,
                  r * 0.82,
                  tuning.rimStyle === 'mesh_bbs' || isMalibu ? 0.024 : 0.042,
                ]}
              />
              {rimMat}
            </mesh>
          );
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
    // Negative camber tilts top inward: +Z rotation for left (+X), -Z rotation for right (-X)
    const wheelCamberZ = isLeft ? -camberRad : camberRad;
    const wheelCenterY = wR * Math.cos(Math.abs(camberRad));
    const steerRef = isFront ? (isLeft ? flSteerRef : frSteerRef) : undefined;
    const spinRef = isFront
      ? isLeft
        ? flWheelRef
        : frWheelRef
      : isLeft
        ? rlWheelRef
        : rrWheelRef;

    const tireColor =
      tuning.tireProfile === 'sport_semi' || tuning.tireProfile === 'low_profile'
        ? '#0f0f12'
        : tuning.tireProfile === 'offroad_thick'
          ? '#1f1f24'
          : '#151518';
    const tireRough =
      tuning.tireProfile === 'sport_semi' || tuning.tireProfile === 'low_profile' ? 0.72 : 0.88;

    return (
      <group key={`${isFront}-${isLeft}`} position={[xPos, wheelCenterY, zPos]} ref={steerRef}>
        {/* Suspension Strut connecting hub to body */}
        <mesh position={[-Math.sign(xPos) * 0.14, 0.22, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.44, 8]} />
          <meshStandardMaterial color="#dc2626" metalness={0.7} roughness={0.25} />
        </mesh>
        <group rotation={[0, 0, wheelCamberZ]}>
          <group ref={spinRef}>
            <mesh geometry={tireGeo} castShadow receiveShadow>
              <meshStandardMaterial color={tireColor} roughness={tireRough} metalness={0.05} />
            </mesh>
            {renderRim(isLeft)}
          </group>
        </group>
      </group>
    );
  };

  return (
    <group>
      {/* 4 WHEELS (Attached cleanly in wheel arches) */}
      {renderWheel(true, true)}
      {renderWheel(true, false)}
      {renderWheel(false, true)}
      {renderWheel(false, false)}

      {/* MAIN SCULPTED CHASSIS (Animated Pneumatic Suspension Group) */}
      <group ref={chassisGroupRef} position={[0, baseChassisY, 0]}>
        {/* Sculpted Lower Body with Wheel Arch Cutouts */}
        <mesh geometry={lowerBodyGeo} castShadow receiveShadow>
          <meshPhysicalMaterial {...paintProps} />
        </mesh>

        {/* Sculpted Cabin / Greenhouse */}
        <mesh geometry={cabinGeo} castShadow receiveShadow>
          <meshPhysicalMaterial {...paintProps} />
        </mesh>

        {/* Wheel Arch Fender Flares (Black cladding on SUVs, painted subtle lip on sedans) */}
        {[wb * 0.5, -wb * 0.5].map((zAxle, idx) =>
          [1, -1].map((side) => (
            <mesh
              key={`arch-${idx}-${side}`}
              position={[side * (bodyW * 0.49), 0.08, zAxle]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <torusGeometry args={[wR * 1.18, isSUV ? 0.055 : 0.028, 8, 20, Math.PI]} />
              <meshStandardMaterial
                color={isSUV ? '#18181b' : paintProps.color}
                roughness={isSUV ? 0.75 : 0.25}
                metalness={isSUV ? 0.1 : 0.6}
              />
            </mesh>
          ))
        )}

        {/* Sculpted Hood Crease Lines */}
        {!isVan && (
          <>
            {[0.24, -0.24].map((xOff, i) => (
              <mesh
                key={`crease-${i}`}
                position={[xOff * bodyW, lowerH * 0.94, frontZ * 0.58]}
                rotation={[0.09, 0, 0]}
              >
                <boxGeometry args={[0.035, 0.025, L * 0.28]} />
                <meshPhysicalMaterial {...paintProps} />
              </mesh>
            ))}
          </>
        )}

        {/* Panoramic Sunroof & Shark-Fin Antenna */}
        {(isMalibu || isHan || isSongPlus) && (
          <>
            <mesh position={[0, lowerH + cabinH + 0.005, -L * 0.04]}>
              <boxGeometry args={[cabinW * 0.68, 0.025, L * 0.24]} />
              <meshPhysicalMaterial color="#090d14" roughness={0.05} metalness={0.2} clearcoat={1} />
            </mesh>
            <mesh position={[0, lowerH + cabinH + 0.04, -L * 0.22]} rotation={[-0.25, 0, 0]}>
              <boxGeometry args={[0.04, 0.07, 0.14]} />
              <meshPhysicalMaterial {...paintProps} />
            </mesh>
          </>
        )}

        {/* Windshield + Wipers + Cracked Glass Damage Overlay */}
        <group
          position={[0, lowerH + cabinH * 0.46, L * (isVan ? 0.34 : 0.12)]}
          rotation={[isVan ? -0.18 : -0.82, 0, 0]}
        >
          <mesh>
            <boxGeometry args={[cabinW * 0.88, cabinH * 1.15, 0.03]} />
            <meshPhysicalMaterial
              color="#070b12"
              roughness={0.04}
              metalness={0.2}
              clearcoat={1}
              reflectivity={1}
              transparent
              opacity={0.34 + tuning.windowTint * 0.58}
            />
          </mesh>
          {/* Windshield Wipers */}
          <mesh position={[-0.28, -cabinH * 0.48, 0.025]} rotation={[0, 0, 0.14]}>
            <boxGeometry args={[0.56, 0.022, 0.02]} />
            <meshStandardMaterial color="#09090b" roughness={0.6} />
          </mesh>
          <mesh position={[0.26, -cabinH * 0.48, 0.025]} rotation={[0, 0, 0.10]}>
            <boxGeometry args={[0.52, 0.022, 0.02]} />
            <meshStandardMaterial color="#09090b" roughness={0.6} />
          </mesh>
          {damageLevel > 55 && (
            <mesh position={[0.18, -0.05, 0.02]} rotation={[0, 0, 0.4]}>
              <planeGeometry args={[0.45, 0.35]} />
              <meshBasicMaterial color="#e2e8f0" wireframe transparent opacity={0.45} />
            </mesh>
          )}
        </group>

        {/* Rear Window */}
        <mesh
          position={[0, lowerH + cabinH * 0.46, -L * (isVan ? 0.42 : isSUV ? 0.36 : 0.26)]}
          rotation={[isVan ? 0.1 : isSUV ? 0.48 : 0.95, 0, 0]}
        >
          <boxGeometry args={[cabinW * 0.84, cabinH * 1.12, 0.03]} />
          <meshPhysicalMaterial
            color="#070b12"
            roughness={0.04}
            metalness={0.15}
            clearcoat={1}
            transparent
            opacity={0.40 + tuning.windowTint * 0.55}
          />
        </mesh>

        {/* Side Windows + Chrome Beltline Trim */}
        {[1, -1].map((side) => (
          <group key={`win-${side}`}>
            <mesh position={[side * (cabinW * 0.49), lowerH + cabinH * 0.44, -L * 0.05]}>
              <boxGeometry args={[0.02, cabinH * 0.68, L * (isSUV ? 0.46 : 0.40)]} />
              <meshPhysicalMaterial
                color="#070b12"
                roughness={0.05}
                clearcoat={1}
                transparent
                opacity={0.36 + tuning.windowTint * 0.58}
              />
            </mesh>
            {/* B-pillar */}
            <mesh position={[side * (cabinW * 0.495), lowerH + cabinH * 0.44, -L * 0.03]}>
              <boxGeometry args={[0.025, cabinH * 0.72, 0.08]} />
              <meshStandardMaterial color="#09090b" roughness={0.3} />
            </mesh>
            {/* Chrome Window Beltline */}
            {(isMalibu || isHan || isSongPlus) && (
              <mesh position={[side * (cabinW * 0.505), lowerH * 0.98, -L * 0.05]}>
                <boxGeometry args={[0.015, 0.022, L * 0.44]} />
                <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.12} />
              </mesh>
            )}
          </group>
        ))}

        {/* 4 DOOR SEAMS & DOOR HANDLES */}
        {[1, -1].map((side) => (
          <group key={`doors-${side}`}>
            {/* Door seam lines */}
            {[0.14, -0.04, -0.22].map((zRat, i) => (
              <mesh key={i} position={[side * (bodyW * 0.501), lowerH * 0.54, L * zRat]}>
                <boxGeometry args={[0.008, lowerH * 0.75, 0.012]} />
                <meshStandardMaterial color="#09090b" roughness={0.8} />
              </mesh>
            ))}
            {/* Front & Rear Door Handles */}
            {[0.02, -0.15].map((zRat, i) => (
              <mesh key={`hdl-${i}`} position={[side * (bodyW * 0.51), lowerH * 0.78, L * zRat]} castShadow>
                <boxGeometry args={[0.03, 0.032, 0.16]} />
                <meshStandardMaterial
                  color={isHan ? '#cbd5e1' : paintProps.color}
                  metalness={0.8}
                  roughness={0.2}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* SIDE MIRRORS ON STALKS */}
        {[1, -1].map((side) => (
          <group key={`mir-${side}`} position={[side * (bodyW * 0.52), lowerH * 0.96, L * 0.15]}>
            <mesh position={[-side * 0.04, -0.02, 0]}>
              <boxGeometry args={[0.08, 0.03, 0.05]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.16, 0.09, 0.11]} />
              <meshPhysicalMaterial {...paintProps} />
            </mesh>
            {/* Mirror turn signal strip */}
            <mesh position={[0, 0, 0.056]}>
              <boxGeometry args={[0.11, 0.016, 0.01]} />
              <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.4} />
            </mesh>
          </group>
        ))}

        {/* ROOF RAILS ON SUVs (Song Plus, Tracker, Yuan Plus) */}
        {isSUV &&
          [1, -1].map((side) => (
            <mesh key={`rail-${side}`} position={[side * (cabinW * 0.36), lowerH + cabinH + 0.03, -L * 0.08]}>
              <boxGeometry args={[0.04, 0.04, L * 0.38]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
          ))}

        {/* SIDE SKIRTS & LOWER TRIM */}
        {[1, -1].map((side) => (
          <mesh key={`skirt-${side}`} position={[side * (bodyW * 0.49), 0.09, 0]} castShadow>
            <boxGeometry args={[0.06, 0.10, wb * 0.72]} />
            <meshStandardMaterial
              color={tuning.bodyKit !== 'stock' || isSUV ? '#111114' : paintProps.color}
              roughness={0.4}
              metalness={0.4}
            />
          </mesh>
        ))}

        {/* MODEL-SPECIFIC FRONT FASCIA, GRILLE, HEADLIGHTS & DRLs (Deforms with damageLevel) */}
        <group
          position={[0, damageLevel > 25 ? -0.03 : 0, frontZ]}
          rotation={[damageLevel > 35 ? 0.06 : 0, 0, damageLevel > 50 ? 0.03 : 0]}
        >
          {/* Front Lower Splitter / Skid Plate */}
          <mesh position={[0, 0.11, -0.02]} castShadow>
            <boxGeometry args={[bodyW * 0.90, 0.07, 0.16]} />
            <meshStandardMaterial
              color={isSongPlus ? '#cbd5e1' : '#111114'}
              metalness={isSongPlus ? 0.8 : 0.3}
              roughness={0.35}
            />
          </mesh>

          {/* GRILLE */}
          {isMalibu && (
            <>
              {/* Upper & Lower Trapezoidal Black Honeycomb Grille */}
              <mesh position={[0, lowerH * 0.62, 0.02]}>
                <boxGeometry args={[bodyW * 0.54, lowerH * 0.16, 0.06]} />
                <meshStandardMaterial color="#09090b" roughness={0.45} metalness={0.4} />
              </mesh>
              <mesh position={[0, lowerH * 0.34, 0.025]}>
                <boxGeometry args={[bodyW * 0.62, lowerH * 0.32, 0.06]} />
                <meshStandardMaterial color="#09090b" roughness={0.45} metalness={0.4} />
              </mesh>
              {/* Horizontal Grille Slats */}
              {[-0.08, -0.02, 0.04, 0.10].map((yOff, i) => (
                <mesh key={i} position={[0, lowerH * 0.34 + yOff, 0.056]}>
                  <boxGeometry args={[bodyW * 0.58, 0.014, 0.015]} />
                  <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.25} />
                </mesh>
              ))}
              {/* Center Bowtie Crossbar */}
              <mesh position={[0, lowerH * 0.52, 0.055]}>
                <boxGeometry args={[bodyW * 0.64, 0.038, 0.02]} />
                <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.2} />
              </mesh>
            </>
          )}

          {isGentra && (
            <>
              {/* Gentra 3-slat Chrome Grille */}
              <mesh position={[0, lowerH * 0.54, 0.02]}>
                <boxGeometry args={[bodyW * 0.42, lowerH * 0.24, 0.05]} />
                <meshStandardMaterial color="#18181b" roughness={0.4} />
              </mesh>
              {[-0.05, 0, 0.05].map((yOff, i) => (
                <mesh key={i} position={[0, lowerH * 0.54 + yOff, 0.048]}>
                  <boxGeometry args={[bodyW * 0.40, 0.015, 0.015]} />
                  <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.15} />
                </mesh>
              ))}
            </>
          )}

          {isBYD && (
            <>
              {/* BYD Dragon Face Satin Silver Bar */}
              <mesh position={[0, lowerH * 0.60, 0.03]}>
                <boxGeometry args={[bodyW * 0.60, 0.075, 0.05]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
              </mesh>
              {/* Lower Ocean/Dragon Intake */}
              <mesh position={[0, lowerH * 0.28, 0.02]}>
                <boxGeometry args={[bodyW * 0.56, lowerH * 0.24, 0.05]} />
                <meshStandardMaterial color="#0f172a" roughness={0.5} />
              </mesh>
            </>
          )}

          {isBMW && (
            <>
              {/* BMW Twin Kidney Grilles */}
              {[-0.17, 0.17].map((kx, i) => (
                <group key={`kidney-${i}`} position={[kx, lowerH * 0.54, 0.035]}>
                  <mesh>
                    <boxGeometry args={[0.24, 0.24, 0.04]} />
                    <meshStandardMaterial color="#09090b" roughness={0.4} />
                  </mesh>
                  <mesh position={[0, 0, 0.022]}>
                    <boxGeometry args={[0.26, 0.26, 0.01]} />
                    <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.15} wireframe />
                  </mesh>
                </group>
              ))}
            </>
          )}

          {isMercedes && (
            <>
              {/* Mercedes Panamericana Vertical-Slat Grille */}
              <mesh position={[0, lowerH * 0.52, 0.03]}>
                <boxGeometry args={[bodyW * 0.48, lowerH * 0.34, 0.05]} />
                <meshStandardMaterial color="#09090b" roughness={0.4} />
              </mesh>
              {[-0.28, -0.18, -0.09, 0.09, 0.18, 0.28].map((sx, i) => (
                <mesh key={i} position={[sx, lowerH * 0.52, 0.058]}>
                  <boxGeometry args={[0.018, lowerH * 0.30, 0.015]} />
                  <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.12} />
                </mesh>
              ))}
            </>
          )}

          {isKia && (
            <mesh position={[0, lowerH * 0.56, 0.03]}>
              <boxGeometry args={[bodyW * 0.66, lowerH * 0.20, 0.05]} />
              <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.3} />
            </mesh>
          )}

          {isToyota && (
            <>
              {/* Toyota Camry Wide Lower Slatted Grille */}
              <mesh position={[0, lowerH * 0.34, 0.03]}>
                <boxGeometry args={[bodyW * 0.68, lowerH * 0.34, 0.05]} />
                <meshStandardMaterial color="#09090b" roughness={0.45} />
              </mesh>
              {[-0.07, 0, 0.07].map((yOff, i) => (
                <mesh key={i} position={[0, lowerH * 0.34 + yOff, 0.058]}>
                  <boxGeometry args={[bodyW * 0.64, 0.014, 0.015]} />
                  <meshStandardMaterial color="#27272a" metalness={0.6} />
                </mesh>
              ))}
            </>
          )}

          {isHyundai && (
            <mesh position={[0, lowerH * 0.42, 0.03]}>
              <boxGeometry args={[bodyW * 0.62, lowerH * 0.34, 0.05]} />
              <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.35} />
            </mesh>
          )}

          {!isMalibu && !isGentra && !isBYD && !isBMW && !isMercedes && !isKia && !isToyota && !isHyundai && (
            <mesh position={[0, lowerH * 0.48, 0.02]}>
              <boxGeometry args={[bodyW * 0.48, lowerH * 0.30, 0.05]} />
              <meshStandardMaterial color="#09090b" roughness={0.5} />
            </mesh>
          )}

          {/* Authentic Manufacturer Front Logo */}
          <mesh position={[0, lowerH * (isBYD || isToyota || isKia ? 0.64 : 0.58), 0.068]}>
            <planeGeometry args={[0.16, 0.16]} />
            <meshStandardMaterial map={brandLogoTexture} transparent roughness={0.2} metalness={0.5} />
          </mesh>

          {/* MULTI-PIECE PROJECTOR HEADLIGHTS + LED DRLs + INDICATORS */}
          {[1, -1].map((side) => (
            <group key={`hl-${side}`} position={[side * bodyW * 0.35, lowerH * 0.64, -0.02]}>
              {/* Dark Inner Housing */}
              <mesh rotation={[0, side * -0.18, 0]}>
                <boxGeometry args={[0.34, isHan ? 0.08 : 0.115, 0.10]} />
                <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.2} />
              </mesh>
              {/* Glowing Projector Lens */}
              <mesh position={[side * -0.04, 0.005, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.036, 0.036, 0.04, 16]} />
                <meshStandardMaterial
                  color={headlightColor}
                  emissive={headlightColor}
                  emissiveIntensity={headlightsOn ? (highBeamsOn ? 6.0 : 3.6) : 0.45}
                />
              </mesh>
              {/* LED Eyebrow Strip */}
              <mesh position={[0, 0.042, 0.045]} rotation={[0, side * -0.18, 0]}>
                <boxGeometry args={[0.31, 0.018, 0.025]} />
                <meshStandardMaterial
                  color="#f8fafc"
                  emissive="#e0f2fe"
                  emissiveIntensity={headlightsOn ? 3.2 : 1.1}
                />
              </mesh>
              {/* Lower Angled Bumper LED DRL / Fog Bezel */}
              <mesh position={[side * 0.03, -0.22, -0.01]} rotation={[0, side * -0.15, side * 0.25]}>
                <boxGeometry args={[0.21, 0.045, 0.06]} />
                <meshStandardMaterial
                  color="#f8fafc"
                  emissive="#e0f2fe"
                  emissiveIntensity={headlightsOn ? 2.8 : 0.9}
                />
              </mesh>
              {/* Front Indicator */}
              <mesh position={[side * 0.14, -0.04, 0.02]}>
                <boxGeometry args={[0.07, 0.04, 0.06]} />
                <meshStandardMaterial
                  ref={side === 1 ? leftIndMatRef : rightIndMatRef}
                  color="#f59e0b"
                  emissive="#f59e0b"
                  emissiveIntensity={0}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Forward Headlight Illumination */}
        {enableSpotlights && headlightsOn && (
          <>
            <pointLight
              position={[0, lowerH * 0.65, frontZ + 2.5]}
              intensity={highBeamsOn ? 24 : 12}
              distance={highBeamsOn ? 45 : 28}
              color={headlightColor}
            />
            <pointLight
              position={[0, lowerH * 0.5, frontZ + 10]}
              intensity={highBeamsOn ? 32 : 14}
              distance={highBeamsOn ? 65 : 35}
              color={headlightColor}
            />
          </>
        )}

        {/* REAR FASCIA, TAILLIGHTS, DIFFUSER & EXHAUSTS */}
        <group position={[0, 0, rearZ]}>
          {/* Rear Diffuser */}
          <mesh position={[0, 0.12, 0.04]}>
            <boxGeometry args={[bodyW * 0.82, 0.12, 0.10]} />
            <meshStandardMaterial color="#111114" roughness={0.5} />
          </mesh>

          {/* Taillights (Dual-element + Stock/Smoked/Clear customization) */}
          {[1, -1].map((side) => {
            const tlBase =
              tuning.taillightStyle === 'smoked_black'
                ? '#27272a'
                : tuning.taillightStyle === 'clear_euro'
                  ? '#e2e8f0'
                  : '#ef4444';
            return (
              <group key={`tl-${side}`} position={[side * bodyW * 0.34, lowerH * 0.72, 0.02]}>
                <mesh rotation={[0, side * 0.12, 0]}>
                  <boxGeometry args={[0.36, 0.105, 0.08]} />
                  <meshStandardMaterial
                    color={tlBase}
                    emissive="#dc2626"
                    emissiveIntensity={braking ? 5.2 : headlightsOn ? 2.2 : 0.45}
                  />
                </mesh>
                {/* Inner Trunk-Lid LED Accent */}
                <mesh position={[-side * 0.14, 0.015, -0.025]}>
                  <boxGeometry args={[0.14, 0.045, 0.04]} />
                  <meshStandardMaterial
                    color="#f8fafc"
                    emissive={reversing ? '#ffffff' : '#ef4444'}
                    emissiveIntensity={reversing ? 4.2 : headlightsOn ? 1.8 : 0.3}
                  />
                </mesh>
              </group>
            );
          })}

          {/* Rear Trunk Manufacturer Badge */}
          <mesh position={[0, lowerH * 0.72, -0.025]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.15, 0.15]} />
            <meshStandardMaterial map={brandLogoTexture} transparent roughness={0.2} metalness={0.5} />
          </mesh>

          {/* BYD Full-Width Rear Lightbar */}
          {isBYD && (
            <mesh position={[0, lowerH * 0.72, 0.015]}>
              <boxGeometry args={[bodyW * 0.86, 0.038, 0.05]} />
              <meshStandardMaterial
                color="#ef4444"
                emissive="#dc2626"
                emissiveIntensity={braking ? 4.8 : headlightsOn ? 2.2 : 0.5}
              />
            </mesh>
          )}

          {/* Exhaust Tips (Malibu Dual Trapezoidal Chrome Outlets or Custom) */}
          {!spec.isEV && tuning.exhaustTip !== 'hidden_ev' && (
            <group position={[0, 0.12, -0.03]}>
              {isMalibu && tuning.exhaustTip === 'dual' ? (
                [-1, 1].map((s) => (
                  <group key={s} position={[s * bodyW * 0.34, 0, 0]}>
                    {/* Wide trapezoidal chrome bezel */}
                    <mesh>
                      <boxGeometry args={[0.24, 0.085, 0.08]} />
                      <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.14} />
                    </mesh>
                    <mesh position={[0, 0, -0.02]}>
                      <boxGeometry args={[0.19, 0.055, 0.06]} />
                      <meshStandardMaterial color="#09090b" roughness={0.8} />
                    </mesh>
                    {/* Red bumper reflector above exhaust */}
                    <mesh position={[0, 0.09, 0.01]}>
                      <boxGeometry args={[0.18, 0.025, 0.03]} />
                      <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.4} />
                    </mesh>
                  </group>
                ))
              ) : (
                <>
                  {tuning.exhaustTip === 'single' && (
                    <mesh position={[-bodyW * 0.28, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.045, 0.045, 0.14, 14]} />
                      <meshStandardMaterial color="#d4d4d8" metalness={0.95} roughness={0.18} />
                    </mesh>
                  )}
                  {tuning.exhaustTip === 'dual' &&
                    [-1, 1].map((s) => (
                      <mesh key={s} position={[s * bodyW * 0.30, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.044, 0.044, 0.15, 14]} />
                        <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.16} />
                      </mesh>
                    ))}
                  {tuning.exhaustTip === 'quad' &&
                    [-0.36, -0.26, 0.26, 0.36].map((xOff, i) => (
                      <mesh key={i} position={[xOff * bodyW, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.036, 0.036, 0.16, 14]} />
                        <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.15} />
                      </mesh>
                    ))}
                </>
              )}
            </group>
          )}
        </group>

        {/* DETAILED INTERIOR (Dashboard, Cluster, Console, Gear Shifter, Steering Wheel, Front & Rear Seats, Door Panels) */}
        <group position={[0, lowerH * 0.56, 0]}>
          {/* Floor & Center Console Tunnel */}
          <mesh position={[0, -0.14, 0]}>
            <boxGeometry args={[cabinW * 0.85, 0.06, L * 0.42]} />
            <meshStandardMaterial color="#0f0f12" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.02, L * 0.02]}>
            <boxGeometry args={[0.20, 0.22, L * 0.32]} />
            <meshStandardMaterial color="#18181b" roughness={0.6} />
          </mesh>
          {/* Gear Selector */}
          <group position={[0, 0.12, L * 0.08]}>
            <mesh>
              <cylinderGeometry args={[0.025, 0.03, 0.12, 10]} />
              <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.07, 0]}>
              <sphereGeometry args={[0.038, 10, 10]} />
              <meshStandardMaterial color="#18181b" roughness={0.3} />
            </mesh>
          </group>

          {/* Sculpted Dual-Cowl Dashboard */}
          <mesh position={[0, 0.18, L * 0.20]}>
            <boxGeometry args={[cabinW * 0.88, 0.22, 0.36]} />
            <meshStandardMaterial color="#18181b" roughness={0.62} />
          </mesh>
          {/* Dual-Pod Instrument Cluster (Real Gauge Texture) */}
          <mesh position={[cabinW * 0.24, 0.27, L * 0.135]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.28, 0.11]} />
            <meshStandardMaterial
              map={clusterTexture}
              emissiveMap={clusterTexture}
              emissive="#ffffff"
              emissiveIntensity={0.85}
            />
          </mesh>
          {/* Brand-Unique Center Screen (Mercedes Dual Widescreen, BYD Rotating Tablet, BMW iDrive, Chevrolet MyLink) */}
          <group
            position={[isMercedes ? cabinW * 0.10 : 0, 0.28, L * 0.14]}
            rotation={[0, isBMW ? -0.18 : 0, 0]}
          >
            <mesh rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[isMercedes ? 0.52 : isBYD ? 0.22 : 0.28, isBYD ? 0.24 : 0.175]} />
              <meshStandardMaterial
                map={myLinkTexture}
                emissiveMap={myLinkTexture}
                emissive={isBMW ? '#fb923c' : '#ffffff'}
                emissiveIntensity={0.7}
              />
            </mesh>
          </group>
          {/* Silver-Trimmed Vertical Air Vents flanking Screen */}
          {[-0.17, 0.17].map((vx, i) => (
            <mesh key={`vent-${i}`} position={[vx, 0.27, L * 0.135]}>
              <boxGeometry args={[0.05, 0.16, 0.04]} />
              <meshStandardMaterial color="#52525b" metalness={0.75} roughness={0.25} />
            </mesh>
          ))}
          {/* Dual-Zone Climate Control Dials */}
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
          {/* Rearview Mirror & Overhead Dome Light */}
          <mesh position={[0, cabinH * 0.72, L * 0.08]}>
            <boxGeometry args={[0.18, 0.055, 0.03]} />
            <meshStandardMaterial color="#09090b" metalness={0.5} roughness={0.2} />
          </mesh>
          <mesh position={[0, cabinH * 0.78, L * 0.02]}>
            <boxGeometry args={[0.16, 0.03, 0.10]} />
            <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={0.35} />
          </mesh>

          {/* 3-Spoke Chevrolet Steering Wheel with Gold Bowtie */}
          <group ref={steeringWheelRef} position={[cabinW * 0.24, 0.26, L * 0.075]} rotation={[0.32, 0, 0]}>
            <mesh>
              <torusGeometry args={[0.145, 0.022, 10, 24]} />
              <meshStandardMaterial color="#09090b" roughness={0.45} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.26, 0.038, 0.022]} />
              <meshStandardMaterial color="#3f3f46" metalness={0.65} />
            </mesh>
            <mesh position={[0, -0.06, 0]}>
              <boxGeometry args={[0.045, 0.12, 0.022]} />
              <meshStandardMaterial color="#d4d4d8" metalness={0.85} />
            </mesh>
            {/* Center Airbag Hub + Authentic Brand Steering Wheel Logo */}
            <mesh position={[0, 0, -0.015]}>
              <cylinderGeometry args={[0.05, 0.05, 0.03, 14]} />
              <meshStandardMaterial color="#18181b" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, -0.033]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.06, 0.06]} />
              <meshStandardMaterial map={brandLogoTexture} transparent roughness={0.2} />
            </mesh>
          </group>

          {/* Front Bucket Seats with Side Bolsters & Headrests */}
          {[0.25, -0.25].map((sx, idx) => (
            <group key={`fseat-${idx}`} position={[sx * cabinW, 0.02, -L * 0.02]}>
              <mesh position={[0, 0, 0.06]}>
                <boxGeometry args={[0.42, 0.10, 0.42]} />
                <meshStandardMaterial color="#1c1c21" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.24, -0.10]} rotation={[-0.14, 0, 0]}>
                <boxGeometry args={[0.40, 0.46, 0.12]} />
                <meshStandardMaterial color="#1c1c21" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.52, -0.13]}>
                <boxGeometry args={[0.20, 0.14, 0.09]} />
                <meshStandardMaterial color="#1c1c21" roughness={0.8} />
              </mesh>
            </group>
          ))}

          {/* Rear Bench Seat */}
          <group position={[0, 0.03, -L * 0.18]}>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[cabinW * 0.78, 0.12, 0.40]} />
              <meshStandardMaterial color="#1c1c21" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.24, -0.12]} rotation={[-0.15, 0, 0]}>
              <boxGeometry args={[cabinW * 0.78, 0.44, 0.12]} />
              <meshStandardMaterial color="#1c1c21" roughness={0.85} />
            </mesh>
          </group>

          {/* Interior Door Panels */}
          {[1, -1].map((side) => (
            <mesh key={`dpanel-${side}`} position={[side * (cabinW * 0.43), 0.10, 0]}>
              <boxGeometry args={[0.04, 0.28, L * 0.38]} />
              <meshStandardMaterial color="#18181b" roughness={0.7} />
            </mesh>
          ))}
        </group>

        {/* SPOILERS */}
        {tuning.spoiler !== 'none' && !isVan && (
          <group position={[0, lowerH + 0.04, rearZ + 0.18]}>
            {tuning.spoiler === 'lip' && (
              <mesh castShadow>
                <boxGeometry args={[bodyW * 0.80, 0.045, 0.12]} />
                <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.3} />
              </mesh>
            )}
            {tuning.spoiler === 'sport' && (
              <>
                <mesh position={[0, 0.14, 0]} castShadow>
                  <boxGeometry args={[bodyW * 0.86, 0.04, 0.22]} />
                  <meshPhysicalMaterial {...paintProps} />
                </mesh>
                {[-0.3, 0.3].map((sx, i) => (
                  <mesh key={i} position={[sx * bodyW, 0.07, 0.02]}>
                    <boxGeometry args={[0.04, 0.14, 0.12]} />
                    <meshStandardMaterial color="#18181b" />
                  </mesh>
                ))}
              </>
            )}
            {tuning.spoiler === 'gt_wing' && (
              <>
                <mesh position={[0, 0.26, -0.04]} castShadow>
                  <boxGeometry args={[bodyW * 0.98, 0.035, 0.28]} />
                  <meshStandardMaterial color="#09090b" metalness={0.7} roughness={0.25} />
                </mesh>
                {[-0.34, 0.34].map((sx, i) => (
                  <mesh key={i} position={[sx * bodyW, 0.13, 0]}>
                    <boxGeometry args={[0.03, 0.26, 0.14]} />
                    <meshStandardMaterial color="#dc2626" metalness={0.6} />
                  </mesh>
                ))}
              </>
            )}
          </group>
        )}

        {/* DECALS */}
        {tuning.decal === 'racing_stripe' && !isYpxPolice && (
          <mesh position={[0, lowerH + cabinH + 0.01, -L * 0.05]}>
            <boxGeometry args={[0.26, 0.01, L * 0.42]} />
            <meshStandardMaterial color="#dc2626" roughness={0.3} />
          </mesh>
        )}
        {tuning.decal === 'uz_flag' && !isYpxPolice && (
          <group position={[0, lowerH * 0.96, L * 0.25]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.35, 0.012, 0.22]} />
              <meshStandardMaterial color="#0ea5e9" />
            </mesh>
            <mesh position={[0, 0.002, 0.22]}>
              <boxGeometry args={[0.35, 0.012, 0.22]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, 0.004, 0.44]}>
              <boxGeometry args={[0.35, 0.012, 0.22]} />
              <meshStandardMaterial color="#22c55e" />
            </mesh>
          </group>
        )}

        {/* Collision Damage Scratches & Dents */}
        {damageLevel > 15 && (
          <group>
            <mesh position={[bodyW * 0.506, lowerH * 0.55, L * 0.22]}>
              <boxGeometry args={[0.01, 0.08, 0.55]} />
              <meshStandardMaterial color="#52525b" roughness={0.9} metalness={0.3} />
            </mesh>
            {damageLevel > 40 && (
              <mesh position={[-bodyW * 0.506, lowerH * 0.48, -L * 0.18]}>
                <boxGeometry args={[0.01, 0.11, 0.65]} />
                <meshStandardMaterial color="#3f3f46" roughness={0.95} />
              </mesh>
            )}
          </group>
        )}

        {/* NEON UNDERGLOW */}
        {tuning.neonColor !== 'none' && !isYpxPolice && (
          <pointLight
            position={[0, -0.08, 0]}
            color={tuning.neonColor}
            intensity={4.5}
            distance={5.5}
          />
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
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.14, 0.11, 0.20]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
            </group>
          </group>
        )}
      </group>
    </group>
  );
};
