import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { getUzbekSignTexture } from '../../utils/proceduralTextures';
import { telemetryRef } from '../../store/telemetry';
import { ProceduralVehicle } from '../vehicles/ProceduralVehicle';

const SHOWROOM_PODIUMS: {
  vehicleId: string;
  color: string;
  localPos: [number, number, number];
  rotY: number;
}[] = [
  { vehicleId: 'chevrolet_malibu_2_xl', color: '#18181b', localPos: [-12, 0.18, 5], rotY: 0.45 },
  { vehicleId: 'byd_han', color: '#b91c1c', localPos: [10, 0.18, 5], rotY: -0.45 },
  { vehicleId: 'chevrolet_gentra', color: '#f8fafc', localPos: [-12, 0.18, -7], rotY: 0.3 },
  { vehicleId: 'bmw_5_series', color: '#1e3a8a', localPos: [10, 0.18, -7], rotY: -0.3 },
];

const ORIGIN_X = -230;
const ORIGIN_Z = 230;

export const AvtosalonBuilding: React.FC = () => {
  const signAvtosalon = useMemo(
    () => getUzbekSignTexture('UZDRIVE AVTOSALON', '#09090b', '#f8fafc'),
    []
  );
  const signBrands = useMemo(
    () => getUzbekSignTexture('CHEVROLET • BYD • BMW • KIA', '#18181b', '#eab308'),
    []
  );

  useFrame(() => {
    if (telemetryRef.inVehicle) {
      if (telemetryRef.nearShowroomCar) telemetryRef.nearShowroomCar = null;
      if (telemetryRef.inspectingShowroomCar) telemetryRef.inspectingShowroomCar = false;
      return;
    }

    const [px, , pz] = telemetryRef.playerPos;
    let found: typeof telemetryRef.nearShowroomCar = null;
    for (const p of SHOWROOM_PODIUMS) {
      const wx = ORIGIN_X + p.localPos[0];
      const wz = ORIGIN_Z + p.localPos[2];
      if (Math.hypot(px - wx, pz - wz) < 4.5) {
        found = {
          vehicleId: p.vehicleId,
          podiumPos: [wx, p.localPos[1], wz],
          rotY: p.rotY,
        };
        break;
      }
    }
    telemetryRef.nearShowroomCar = found;
    if (!found && telemetryRef.inspectingShowroomCar) {
      telemetryRef.inspectingShowroomCar = false;
    }
  });

  return (
    <group position={[ORIGIN_X, 0, ORIGIN_Z]}>
      {/* Polished Porcelain Tile Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
        <planeGeometry args={[46, 30]} />
        <meshStandardMaterial color="#1e293b" roughness={0.14} metalness={0.55} />
      </mesh>
      {/* Ceiling with LED Light Strips */}
      <mesh position={[0, 11.8, 0]}>
        <boxGeometry args={[48, 0.6, 32]} />
        <meshStandardMaterial color="#111114" />
      </mesh>
      {[-12, 0, 12].map((lx, i) => (
        <mesh key={`sled-${i}`} position={[lx, 11.4, 0]}>
          <boxGeometry args={[1.2, 0.1, 24]} />
          <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={2.5} />
        </mesh>
      ))}
      {/* Back & Side Walls */}
      <mesh position={[0, 6, -15.5]} castShadow>
        <boxGeometry args={[48, 12, 0.8]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      <mesh position={[-23.5, 6, 0]} castShadow>
        <boxGeometry args={[0.8, 12, 32]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      <mesh position={[23.5, 6, 0]} castShadow>
        <boxGeometry args={[0.8, 12, 32]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      {/* Glass Entrance Facade (Wide Open Center Doors at x=-6..+6) */}
      <mesh position={[-15, 5, 15.6]}>
        <boxGeometry args={[16, 10, 0.25]} />
        <meshStandardMaterial color="#0ea5e9" transparent opacity={0.35} roughness={0.08} />
      </mesh>
      <mesh position={[15, 5, 15.6]}>
        <boxGeometry args={[16, 10, 0.25]} />
        <meshStandardMaterial color="#0ea5e9" transparent opacity={0.35} roughness={0.08} />
      </mesh>
      {/* Entrance Sign */}
      <mesh position={[0, 10.6, 16.1]}>
        <planeGeometry args={[18, 3.2]} />
        <meshStandardMaterial map={signAvtosalon} emissive="#ffffff" emissiveMap={signAvtosalon} emissiveIntensity={0.5} />
      </mesh>
      {/* Interior Brand Banner & Reception Desk */}
      <mesh position={[0, 7.5, -14.9]}>
        <planeGeometry args={[24, 4]} />
        <meshStandardMaterial map={signBrands} />
      </mesh>
      <mesh position={[0, 0.6, -12]}>
        <boxGeometry args={[6.5, 1.2, 1.8]} />
        <meshStandardMaterial color="#dc2626" roughness={0.35} />
      </mesh>

      {/* 4 Display Turntable Podiums + Showcase Vehicles */}
      {SHOWROOM_PODIUMS.map((p, idx) => {
        const spec = getVehicleSpec(p.vehicleId);
        const tuning = DEFAULT_TUNING('01 000 000', p.color);
        return (
          <group key={`podium-${idx}`} position={p.localPos}>
            <mesh position={[0, -0.04, 0]} receiveShadow>
              <cylinderGeometry args={[3.4, 3.6, 0.24, 48]} />
              <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.085, 0]}>
              <ringGeometry args={[3.3, 3.4, 48]} />
              <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={2.0} />
            </mesh>
            <group position={[0, 0.08, 0]} rotation={[0, p.rotY, 0]}>
              <ProceduralVehicle spec={spec} tuning={tuning} headlightsOn={true} />
            </group>
          </group>
        );
      })}

      <pointLight position={[-12, 9, 4]} color="#f8fafc" intensity={22} distance={30} />
      <pointLight position={[10, 9, -4]} color="#f8fafc" intensity={22} distance={30} />
    </group>
  );
};

