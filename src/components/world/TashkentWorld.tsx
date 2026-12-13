import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BRIDGE_DECK_END,
  BRIDGE_DECK_START,
  BRIDGE_HEIGHT,
  BRIDGE_NORTH_END,
  BRIDGE_RAMP_LEN,
  BRIDGE_SOUTH_START,
  BUS_STOP_SPOTS,
  CAR_WASH_SPOTS,
  CITY_PARK_SPOTS,
  GAS_STATIONS,
  getCityBuildings,
  INTERSECTION_COORDS,
  TRAFFIC_LIGHT_JUNCTIONS,
  WORLD_HALF_SIZE,
} from '../../data/worldData';
import {
  getAsphaltTexture,
  getBuildingFacadeTexture,
  getChorsuDomeTexture,
  getSidewalkTexture,
  getUzbekSignTexture,
} from '../../utils/proceduralTextures';
import { telemetryRef, trafficLightRef } from '../../store/telemetry';
import { useGameStore } from '../../store/useGameStore';
import { AvtosalonBuilding } from './AvtosalonBuilding';
import { CityGLBModule } from './CityGLBModule';

export const TashkentWorld: React.FC = () => {
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay);
  const isNight = timeOfDay < 6.2 || timeOfDay > 19.2;

  const asphaltTex = useMemo(() => {
    const t = getAsphaltTexture().clone();
    t.repeat.set(1, 38);
    t.needsUpdate = true;
    return t;
  }, []);

  const sidewalkTex = useMemo(() => {
    const t = getSidewalkTexture().clone();
    t.repeat.set(24, 24);
    t.needsUpdate = true;
    return t;
  }, []);

  const facadeTex = useMemo(() => {
    const t = getBuildingFacadeTexture().clone();
    t.repeat.set(2, 4);
    t.needsUpdate = true;
    return t;
  }, []);

  const chorsuDomeTex = useMemo(() => getChorsuDomeTexture(), []);
  const signTashkentCity = useMemo(() => getUzbekSignTexture('TOSHKENT CITY', '#0f172a', '#38bdf8'), []);
  const signChorsu = useMemo(() => getUzbekSignTexture('CHORSU BOZORI', '#0f766e', '#ffffff'), []);
  const signMagicCity = useMemo(() => getUzbekSignTexture('MAGIC CITY', '#581c87', '#fde047'), []);
  const signMilliy = useMemo(() => getUzbekSignTexture('MILLIY TAOMLAR', '#7c2d12', '#fef08a'), []);

  const buildings = useMemo(() => getCityBuildings(), []);

  const trees = useMemo(() => {
    const arr: [number, number][] = [];
    for (const coord of INTERSECTION_COORDS) {
      for (let p = -360; p <= 360; p += 45) {
        if (INTERSECTION_COORDS.some((ic) => Math.abs(ic - p) < 20)) continue;
        arr.push([coord + 16, p]);
        arr.push([coord - 16, p]);
      }
    }
    return arr;
  }, []);

  const tlGroupRef = useRef<THREE.Group>(null);
  useFrame((_, rawDelta) => {
    trafficLightRef.timer += rawDelta;
    const t = trafficLightRef.timer % 18;
    if (t < 7) trafficLightRef.phase = 0;
    else if (t < 9) trafficLightRef.phase = 1;
    else if (t < 16) trafficLightRef.phase = 2;
    else trafficLightRef.phase = 3;
  });

  const roadLength = WORLD_HALF_SIZE * 2;

  return (
    <group>
      {/* BASE GROUND PLANE */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <planeGeometry args={[roadLength, roadLength]} />
        <meshStandardMaterial color="#2e3d29" roughness={0.95} />
      </mesh>

      {/* CITY SIDEWALK PAVING IN DOWNTOWN */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[760, 760]} />
        <meshStandardMaterial map={sidewalkTex} roughness={0.85} />
      </mesh>

      {/* MULTI-LANE ROADS (North-South & East-West Grid) */}
      {INTERSECTION_COORDS.map((coord) => (
        <React.Fragment key={`road-${coord}`}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[coord, 0.02, 0]} receiveShadow>
            <planeGeometry args={[20, roadLength]} />
            <meshStandardMaterial map={asphaltTex} roughness={0.75} metalness={0.05} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.025, coord]} receiveShadow>
            <planeGeometry args={[20, roadLength]} />
            <meshStandardMaterial map={asphaltTex} roughness={0.75} metalness={0.05} />
          </mesh>
        </React.Fragment>
      ))}

      {/* AMIR TEMUR AVENUE CENTRAL WHITE MEDIAN DIVIDER (along x = 0) */}
      {[-260, -215, -105, -60, 60, 105, 215].map((mz, idx) => (
        <mesh key={`med-${idx}`} position={[0, 0.45, mz]}>
          <boxGeometry args={[0.35, 0.85, 36]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.4} metalness={0.2} />
        </mesh>
      ))}

      {/* ZEBRA PEDESTRIAN CROSSINGS AT MAJOR INTERSECTIONS */}
      {TRAFFIC_LIGHT_JUNCTIONS.map(([jx, jz], jIdx) =>
        [-4, -2, 0, 2, 4].map((stripe, sIdx) => (
          <React.Fragment key={`cw-${jIdx}-${sIdx}`}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[jx + stripe * 1.6, 0.032, jz + 12]}>
              <planeGeometry args={[0.9, 3.2]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[jx + 12, 0.032, jz + stripe * 1.6]}>
              <planeGeometry args={[3.2, 0.9]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
          </React.Fragment>
        ))
      )}

      {/* NBU BANK & RADISSON STYLE TOWERS ON AMIR TEMUR AVENUE */}
      <group position={[-42, 0, -210]}>
        <mesh position={[0, 36, 0]} castShadow>
          <boxGeometry args={[26, 72, 22]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.5} />
        </mesh>
        <mesh position={[2, 37, 0]}>
          <boxGeometry args={[18, 66, 22.4]} />
          <meshStandardMaterial color="#0c4a6e" map={facadeTex} metalness={0.85} roughness={0.15} />
        </mesh>
      </group>
      <group position={[44, 0, -205]}>
        <mesh position={[0, 18, 0]} castShadow>
          <boxGeometry args={[34, 36, 24]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.6} />
        </mesh>
        <mesh position={[-2, 22, 0]}>
          <boxGeometry args={[28, 28, 24.4]} />
          <meshStandardMaterial color="#0369a1" map={facadeTex} metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* TRADITIONAL UZBEK MAHALLA (Old Town Courtyard Homes at x=-240, z=-240) */}
      <group position={[-240, 0, -240]}>
        {[
          [-28, -24],
          [24, -24],
          [-28, 22],
          [24, 22],
        ].map(([mx, mz], idx) => (
          <group key={`mah-${idx}`} position={[mx, 0, mz]}>
            <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
              <boxGeometry args={[22, 5.2, 18]} />
              <meshStandardMaterial color="#d6c09e" roughness={0.9} />
            </mesh>
            {/* Courtyard Wall & Carved Gate */}
            <mesh position={[0, 1.5, 11]}>
              <boxGeometry args={[22, 3.0, 0.6]} />
              <meshStandardMaterial color="#c8ae86" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.4, 11.35]}>
              <boxGeometry args={[3.4, 2.6, 0.2]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ANHOR CANAL & SEAMLESS DRIVEABLE ELEVATED BRIDGE (z = 246..334, deck y = 3.2m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 290]}>
        <planeGeometry args={[roadLength, 24]} />
        <meshStandardMaterial color="#0284c7" roughness={0.15} metalness={0.6} />
      </mesh>
      {(() => {
        const theta = Math.atan2(BRIDGE_HEIGHT, BRIDGE_RAMP_LEN);
        const rampLen = Math.hypot(BRIDGE_RAMP_LEN, BRIDGE_HEIGHT);
        const rampY = BRIDGE_HEIGHT * 0.5 - 0.4 * Math.cos(theta);
        const southZ = (BRIDGE_SOUTH_START + BRIDGE_DECK_START) * 0.5;
        const northZ = (BRIDGE_DECK_END + BRIDGE_NORTH_END) * 0.5;
        const deckLen = BRIDGE_DECK_END - BRIDGE_DECK_START;
        const deckZ = (BRIDGE_DECK_START + BRIDGE_DECK_END) * 0.5;
        return (
          <group>
            {/* South Ramp */}
            <mesh position={[0, rampY, southZ]} rotation={[-theta, 0, 0]} receiveShadow>
              <boxGeometry args={[20.4, 0.8, rampLen]} />
              <meshStandardMaterial color="#27292e" roughness={0.75} />
            </mesh>
            {/* South Ramp Lane Markings */}
            <mesh position={[0, rampY + 0.41, southZ]} rotation={[-theta, 0, 0]}>
              <boxGeometry args={[0.35, 0.01, rampLen]} />
              <meshStandardMaterial color="#eab308" />
            </mesh>
            {/* Elevated Bridge Deck */}
            <mesh position={[0, BRIDGE_HEIGHT - 0.4, deckZ]} receiveShadow>
              <boxGeometry args={[20.4, 0.8, deckLen]} />
              <meshStandardMaterial color="#27292e" roughness={0.75} />
            </mesh>
            <mesh position={[0, BRIDGE_HEIGHT + 0.01, deckZ]}>
              <boxGeometry args={[0.35, 0.01, deckLen]} />
              <meshStandardMaterial color="#eab308" />
            </mesh>
            {/* North Ramp */}
            <mesh position={[0, rampY, northZ]} rotation={[theta, 0, 0]} receiveShadow>
              <boxGeometry args={[20.4, 0.8, rampLen]} />
              <meshStandardMaterial color="#27292e" roughness={0.75} />
            </mesh>
            <mesh position={[0, rampY + 0.41, northZ]} rotation={[theta, 0, 0]}>
              <boxGeometry args={[0.35, 0.01, rampLen]} />
              <meshStandardMaterial color="#eab308" />
            </mesh>
            {/* Continuous Side Guardrails */}
            {[10.2, -10.2].map((bx, i) => (
              <React.Fragment key={`guard-${i}`}>
                <mesh position={[bx, BRIDGE_HEIGHT + 0.4, deckZ]}>
                  <boxGeometry args={[0.7, 1.3, deckLen]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
                </mesh>
                <mesh position={[bx, rampY + 0.8, southZ]} rotation={[-theta, 0, 0]}>
                  <boxGeometry args={[0.7, 1.3, rampLen]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
                </mesh>
                <mesh position={[bx, rampY + 0.8, northZ]} rotation={[theta, 0, 0]}>
                  <boxGeometry args={[0.7, 1.3, rampLen]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
                </mesh>
              </React.Fragment>
            ))}
            {[-8, 8].map((px, i) => (
              <mesh key={`pier-${i}`} position={[px, 1.4, deckZ]}>
                <cylinderGeometry args={[0.9, 1.1, 2.8, 12]} />
                <meshStandardMaterial color="#64748b" />
              </mesh>
            ))}
          </group>
        );
      })()}

      {/* CHIMGAN MOUNTAIN TERRAIN & RAMP (Northeast) */}
      <group>
        <mesh position={[490, 6, -470]} receiveShadow castShadow>
          <boxGeometry args={[280, 12, 280]} />
          <meshStandardMaterial color="#3f4d3b" roughness={0.95} />
        </mesh>
        <mesh position={[420, 6, -340]} rotation={[0.16, 0, 0]} receiveShadow>
          <boxGeometry args={[22, 1, 150]} />
          <meshStandardMaterial color="#27272a" roughness={0.8} />
        </mesh>
        <mesh position={[560, 48, -540]} castShadow>
          <coneGeometry args={[95, 96, 7]} />
          <meshStandardMaterial color="#57534e" roughness={0.9} />
        </mesh>
        <mesh position={[430, 38, -570]} castShadow>
          <coneGeometry args={[75, 76, 6]} />
          <meshStandardMaterial color="#78716c" roughness={0.9} />
        </mesh>
      </group>

      {/* CITY BUILDINGS */}
      {buildings.map((b, idx) => (
        <mesh key={idx} position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial
            color={b.color}
            map={b.isModern ? facadeTex : undefined}
            emissive={isNight && b.isModern ? '#fef08a' : '#000000'}
            emissiveMap={isNight && b.isModern ? facadeTex : undefined}
            emissiveIntensity={isNight ? 0.45 : 0}
            roughness={b.isModern ? 0.35 : 0.8}
            metalness={b.isModern ? 0.5 : 0.1}
          />
        </mesh>
      ))}

      {/* LANDMARK 1: TASHKENT CITY FINANCIAL DISTRICT (Multi-Tower Complex + Podium + Plaza) */}
      <group position={[55, 0, -65]}>
        {/* Stone Podium Plaza */}
        <mesh position={[18, 2.5, 6]} receiveShadow>
          <boxGeometry args={[76, 5, 52]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.4} />
        </mesh>
        {/* Main Tower */}
        <mesh position={[0, 52, 0]} castShadow>
          <boxGeometry args={[30, 104, 30]} />
          <meshStandardMaterial
            color="#0f172a"
            map={facadeTex}
            emissive={isNight ? '#38bdf8' : '#000000'}
            emissiveIntensity={isNight ? 0.45 : 0}
            metalness={0.85}
            roughness={0.15}
          />
        </mesh>
        {/* Tower Crown Spire */}
        <mesh position={[0, 108, 0]}>
          <boxGeometry args={[18, 8, 18]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={isNight ? 2.5 : 0.4} />
        </mesh>
        {/* Twin Residential/Hotel Tower */}
        <mesh position={[38, 38, 12]} castShadow>
          <boxGeometry args={[24, 76, 24]} />
          <meshStandardMaterial
            color="#1e293b"
            map={facadeTex}
            emissive={isNight ? '#fde047' : '#000000'}
            emissiveIntensity={isNight ? 0.25 : 0}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
        {/* Third Glass Tower */}
        <mesh position={[18, 30, -14]} castShadow>
          <boxGeometry args={[20, 60, 20]} />
          <meshStandardMaterial color="#0c4a6e" map={facadeTex} metalness={0.85} roughness={0.18} />
        </mesh>
        <mesh position={[0, 18, 15.2]}>
          <planeGeometry args={[18, 4.5]} />
          <meshStandardMaterial map={signTashkentCity} emissive="#ffffff" emissiveMap={signTashkentCity} emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* LANDMARK 2: TASHKENT TV TOWER (3-Legged Tripod Base + Lattice Shaft + 3 Observation Pods) */}
      <group position={[240, 0, -240]}>
        {/* 3 Angled Tripod Support Legs */}
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
          <mesh
            key={`leg-${i}`}
            position={[Math.cos(ang) * 9, 22, Math.sin(ang) * 9]}
            rotation={[Math.sin(ang) * -0.28, 0, Math.cos(ang) * 0.28]}
            castShadow
          >
            <cylinderGeometry args={[1.6, 2.8, 48, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.35} />
          </mesh>
        ))}
        {/* Main Central Shaft */}
        <mesh position={[0, 56, 0]} castShadow>
          <cylinderGeometry args={[4.2, 8.5, 112, 16]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Observation & Restaurant Pod 1 */}
        <mesh position={[0, 82, 0]}>
          <cylinderGeometry args={[13, 10, 8, 20]} />
          <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={isNight ? 1.4 : 0.2} metalness={0.8} />
        </mesh>
        {/* Technical Pod 2 */}
        <mesh position={[0, 96, 0]}>
          <cylinderGeometry args={[10, 12, 6, 20]} />
          <meshStandardMaterial color="#1e293b" emissive="#ef4444" emissiveIntensity={isNight ? 1.0 : 0.1} />
        </mesh>
        {/* Upper Spire */}
        <mesh position={[0, 132, 0]}>
          <cylinderGeometry args={[0.6, 3.0, 68, 10]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={isNight ? 2.0 : 0.3} />
        </mesh>
        {isNight && <pointLight position={[0, 90, 0]} color="#38bdf8" intensity={30} distance={90} />}
      </group>

      {/* LANDMARK 3: CHORSU DOME BAZAAR (Turquoise-Cobalt Mosaic Dome + White Arches) */}
      <group position={[-240, 0, -100]}>
        <mesh position={[0, 7, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[28, 30, 14, 24]} />
          <meshStandardMaterial color="#f5f5f4" roughness={0.65} />
        </mesh>
        <mesh position={[0, 14, 0]} castShadow>
          <sphereGeometry args={[27, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial map={chorsuDomeTex} metalness={0.25} roughness={0.3} />
        </mesh>
        {/* Top Lantern Cupola */}
        <mesh position={[0, 41.5, 0]}>
          <cylinderGeometry args={[4, 5, 3, 12]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 10, 29.5]}>
          <planeGeometry args={[16, 4]} />
          <meshStandardMaterial map={signChorsu} />
        </mesh>
      </group>

      {/* LANDMARK 4: WALKABLE UZDRIVE AVTOSALON */}
      <AvtosalonBuilding />

      {/* LANDMARK 5: MAGIC CITY & ENTERABLE MILLIY TAOMLAR RESTAURANT */}
      <group position={[235, 0, 220]}>
        <mesh position={[0, 10, 0]} castShadow receiveShadow>
          <boxGeometry args={[60, 20, 48]} />
          <meshStandardMaterial color="#27272a" roughness={0.5} />
        </mesh>
        {/* Enterable Restaurant Annex */}
        <group position={[-18, 0, 32]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <planeGeometry args={[14, 12]} />
            <meshStandardMaterial color="#451a03" roughness={0.6} />
          </mesh>
          <mesh position={[0, 4.5, 0]}>
            <boxGeometry args={[14.5, 0.4, 12.5]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          <mesh position={[-7, 2.25, 0]}>
            <boxGeometry args={[0.4, 4.5, 12]} />
            <meshStandardMaterial color="#d6c09e" />
          </mesh>
          <mesh position={[7, 2.25, 0]}>
            <boxGeometry args={[0.4, 4.5, 12]} />
            <meshStandardMaterial color="#d6c09e" />
          </mesh>
          {/* Dining Tables Inside */}
          {[-3, 3].map((tx, i) => (
            <mesh key={`tbl-${i}`} position={[tx, 0.75, -1]}>
              <cylinderGeometry args={[0.9, 0.9, 0.1, 12]} />
              <meshStandardMaterial color="#fef3c7" />
            </mesh>
          ))}
          <pointLight position={[0, 3.8, 0]} color="#fde68a" intensity={15} distance={18} />
        </group>
        <mesh position={[0, 16, 24.3]}>
          <planeGeometry args={[26, 6]} />
          <meshStandardMaterial map={signMagicCity} emissive="#ffffff" emissiveMap={signMagicCity} emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[-18, 6, 24.3]}>
          <planeGeometry args={[12, 3]} />
          <meshStandardMaterial map={signMilliy} />
        </mesh>
        {[-12, 0, 12].map((fz, i) => (
          <mesh key={`fairy-${i}`} position={[0, 9.5, 32 + fz]}>
            <boxGeometry args={[28, 0.12, 0.12]} />
            <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={isNight ? 3.5 : 0.8} />
          </mesh>
        ))}
        {isNight && <pointLight position={[0, 8, 32]} color="#fde047" intensity={20} distance={40} />}
      </group>

      {/* TASHKENT GLB BUS STOPS (AVTOBUS BEKATI) */}
      {BUS_STOP_SPOTS.map((bs) => (
        <CityGLBModule
          key={bs.id}
          url="/glb/bus_stop.glb"
          targetSize={6.8}
          minHeight={2.9}
          position={[bs.x, 0, bs.z]}
          rotation={[0, bs.rotY, 0]}
        />
      ))}

      {/* ROADSIDE GLB GAS STATIONS (ZAPRAVKA) WITH PULL-OFF DRIVEWAY APRON */}
      {GAS_STATIONS.map((gs) => (
        <group key={gs.id} position={[gs.x, 0, gs.z]} rotation={[0, gs.rotY, 0]}>
          {/* Paved Pull-Off Service Lot Apron */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 2]} receiveShadow>
            <planeGeometry args={[26, 22]} />
            <meshStandardMaterial color="#1f2126" roughness={0.85} />
          </mesh>
          <CityGLBModule url="/glb/gas_station_props.glb" targetSize={22} minHeight={5.0} />
          {isNight && <pointLight position={[0, 5.5, 0]} color="#fef08a" intensity={15} distance={28} />}
        </group>
      ))}

      {/* TASHKENT CITY PARKS (BOG' / XIYOBON) */}
      {CITY_PARK_SPOTS.map((pk) => (
        <CityGLBModule
          key={pk.id}
          url="/glb/city_pack_7.glb"
          targetSize={58}
          minHeight={14.0}
          position={[pk.x, 0, pk.z]}
          rotation={[0, pk.rotY, 0]}
          cullDistance={240}
        />
      ))}

      {/* INTERACTIVE CAR WASH BAYS */}
      {CAR_WASH_SPOTS.map((cw) => (
        <CarWashStructure key={cw.id} x={cw.x} z={cw.z} rotY={cw.rotY} />
      ))}

      {/* TRAFFIC LIGHTS AT MAJOR JUNCTIONS */}
      <group ref={tlGroupRef}>
        {TRAFFIC_LIGHT_JUNCTIONS.map(([jx, jz], idx) => (
          <TrafficLightPole key={idx} x={jx + 11} z={jz + 11} />
        ))}
      </group>

      {/* STREETLIGHTS & WHITEWASHED TASHKENT TREES */}
      {trees.map(([tx, tz], idx) => (
        <group key={`tree-${idx}`} position={[tx, 0, tz]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.32, 1.7, 6]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.5, 0]} castShadow>
            <cylinderGeometry args={[0.20, 0.25, 1.8, 6]} />
            <meshStandardMaterial color="#573b26" roughness={0.9} />
          </mesh>
          <mesh position={[0, 4.6, 0]} castShadow>
            <dodecahedronGeometry args={[1.9, 0]} />
            <meshStandardMaterial color="#2f5e2e" roughness={0.85} />
          </mesh>
          {idx % 3 === 0 && (
            <group position={[tx > 0 ? -3 : 3, 0, 0]}>
              <mesh position={[0, 4, 0]}>
                <cylinderGeometry args={[0.1, 0.14, 8, 6]} />
                <meshStandardMaterial color="#52525b" metalness={0.6} />
              </mesh>
              <mesh position={[0, 7.9, 0]}>
                <boxGeometry args={[0.8, 0.25, 0.4]} />
                <meshStandardMaterial
                  color="#fef08a"
                  emissive="#fef08a"
                  emissiveIntensity={isNight ? 3.5 : 0}
                />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
};

const TrafficLightPole: React.FC<{ x: number; z: number }> = ({ x, z }) => {
  const redRef = useRef<THREE.MeshStandardMaterial>(null);
  const yellowRef = useRef<THREE.MeshStandardMaterial>(null);
  const greenRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const p = trafficLightRef.phase;
    if (redRef.current) redRef.current.emissiveIntensity = p === 2 || p === 3 ? 4 : 0.1;
    if (yellowRef.current) yellowRef.current.emissiveIntensity = p === 1 || p === 3 ? 4 : 0.1;
    if (greenRef.current) greenRef.current.emissiveIntensity = p === 0 ? 4 : 0.1;
  });

  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 3.2, 0]}>
        <cylinderGeometry args={[0.12, 0.16, 6.4, 8]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} />
      </mesh>
      <mesh position={[0, 5.8, 0]}>
        <boxGeometry args={[0.5, 1.4, 0.4]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      <mesh position={[0, 6.2, 0.21]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial ref={redRef} color="#ef4444" emissive="#ef4444" />
      </mesh>
      <mesh position={[0, 5.8, 0.21]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial ref={yellowRef} color="#f59e0b" emissive="#f59e0b" />
      </mesh>
      <mesh position={[0, 5.4, 0.21]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial ref={greenRef} color="#22c55e" emissive="#22c55e" />
      </mesh>
    </group>
  );
};

const CarWashStructure: React.FC<{ x: number; z: number; rotY: number }> = ({ x, z, rotY }) => {
  const sprayRef = useRef<THREE.Points>(null);

  const sprayGeo = useMemo(() => {
    const count = 220;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 5.2;
      pos[i * 3 + 1] = Math.random() * 3.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 9.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  useFrame((_, dt) => {
    if (sprayRef.current) {
      const attr = sprayRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= dt * (telemetryRef.carWashActive ? 10 : 3.5);
        if (arr[i] < 0) arr[i] = 3.8;
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* Wet Reflective Bay Floor + Floor Drainage Grate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <planeGeometry args={[8.4, 15]} />
        <meshStandardMaterial color="#0f172a" roughness={0.12} metalness={0.75} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <planeGeometry args={[1.4, 11]} />
        <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.4} wireframe />
      </mesh>
      {/* Enclosed Left & Right Building Walls */}
      {[-4.2, 4.2].map((wx, i) => (
        <mesh key={`cwall-${i}`} position={[wx, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 4.8, 15]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.3} />
        </mesh>
      ))}
      {/* Enclosed Roof */}
      <mesh position={[0, 4.9, 0]} castShadow>
        <boxGeometry args={[8.85, 0.4, 15.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Entrance & Exit Garage Door Portals (Open for Drive-In) */}
      {[-7.4, 7.4].map((pz, i) => (
        <group key={`portal-${i}`} position={[0, 0, pz]}>
          <mesh position={[0, 4.3, 0]}>
            <boxGeometry args={[8.2, 0.9, 0.4]} />
            <meshStandardMaterial color="#0284c7" roughness={0.3} />
          </mesh>
          <mesh position={[0, 3.85, 0]}>
            <boxGeometry args={[7.4, 0.15, 0.45]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={2.0} />
          </mesh>
        </group>
      ))}
      {/* Interior Ceiling LED Tube Lights */}
      {[-4, 0, 4].map((lz, i) => (
        <mesh key={`led-${i}`} position={[0, 4.6, lz]}>
          <boxGeometry args={[4.5, 0.1, 0.25]} />
          <meshStandardMaterial color="#f8fafc" emissive="#bae6fd" emissiveIntensity={3.0} />
        </mesh>
      ))}
      {/* High-Pressure Water Pump Cabinets & Hoses */}
      {[-3.4, 3.4].map((px, i) => (
        <mesh key={`pump-${i}`} position={[px, 1.1, -2]}>
          <boxGeometry args={[0.8, 2.2, 1.4]} />
          <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.3} />
        </mesh>
      ))}
      <pointLight position={[0, 3.8, 0]} color="#bae6fd" intensity={22} distance={20} />
      <points ref={sprayRef} geometry={sprayGeo}>
        <pointsMaterial color="#bae6fd" size={0.14} transparent opacity={0.65} />
      </points>
    </group>
  );
};
