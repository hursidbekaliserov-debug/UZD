export interface RoadSegment {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  lanes: number;
  speedLimit: number;
  isHighway?: boolean;
  isBridge?: boolean;
}

export interface DistrictZone {
  name: string;
  x: number;
  z: number;
  radius: number;
  speedLimit: number;
}

export interface GasStationSpot {
  id: string;
  name: string;
  x: number;
  z: number;
  rotY: number;
}

export interface ParkingMissionDef {
  id: string;
  title: string;
  description: string;
  startPos: [number, number, number];
  startRotY: number;
  targetPos: [number, number, number];
  targetRotY: number;
  rewardMoney: number;
  rewardXp: number;
}

export interface CareerMissionDef {
  id: string;
  title: string;
  description: string;
  startPos: [number, number, number];
  targetPos: [number, number, number];
  timeLimitSec: number;
  rewardMoney: number;
  rewardXp: number;
}

export interface ExplorationLandmark {
  id: string;
  name: string;
  district: string;
  x: number;
  z: number;
  rewardMoney: number;
  rewardXp: number;
}

// World bounds: -650 to +650 in X and Z (1.3km x 1.3km open map)
export const WORLD_HALF_SIZE = 650;

export const DISTRICTS: DistrictZone[] = [
  { name: 'Tashkent City Center', x: 0, z: 0, radius: 160, speedLimit: 60 },
  { name: 'Amir Temur Avenue', x: 0, z: -220, radius: 140, speedLimit: 70 },
  { name: 'Chorsu Bazaar District', x: -240, z: -120, radius: 140, speedLimit: 50 },
  { name: 'Sergeli Auto & Dealerships', x: -220, z: 220, radius: 150, speedLimit: 60 },
  { name: 'Yunusobod Residential', x: 240, z: -180, radius: 160, speedLimit: 60 },
  { name: 'Magic City & Mall', x: 220, z: 180, radius: 140, speedLimit: 60 },
  { name: 'Chimgan Mountain Road', x: 460, z: -420, radius: 220, speedLimit: 80 },
  { name: 'Bunyodkor Highway', x: 0, z: 360, radius: 220, speedLimit: 100 },
];

export const GAS_STATIONS: GasStationSpot[] = [
  { id: 'gs_center', name: 'UNG Petrol — Amir Temur', x: 28, z: 96, rotY: -Math.PI / 2 },
  { id: 'gs_sergeli', name: 'Lukoil — Sergeli', x: -200, z: 138, rotY: 0 },
  { id: 'gs_highway', name: 'Uzbekneftegaz — East Hwy', x: 188, z: 345, rotY: -Math.PI / 2 },
];

export const CAR_WASH_SPOTS: GasStationSpot[] = [
  { id: 'cw_center', name: 'UzWash Pro — City Center', x: -34, z: 52, rotY: 0 },
  { id: 'cw_sergeli', name: 'Detailing Hub — Sergeli', x: -185, z: 185, rotY: 0 },
];

export const AVTOSERVIS_SPOTS: GasStationSpot[] = [
  { id: 'as_center', name: 'Avtoservis Pro — Center', x: 36, z: -68, rotY: -Math.PI / 2 },
  { id: 'as_sergeli', name: 'Sergeli Avtoservis', x: -210, z: 165, rotY: 0 },
];

export const BUS_STOP_SPOTS: GasStationSpot[] = [
  { id: 'bs_1', name: 'Amir Temur Bekati', x: 15.2, z: -80, rotY: -Math.PI / 2 },
  { id: 'bs_2', name: 'Tashkent City Bekati', x: -15.2, z: 80, rotY: Math.PI / 2 },
  { id: 'bs_3', name: 'Chorsu Bekati', x: 15.2, z: -240, rotY: -Math.PI / 2 },
];

export const CITY_PARK_SPOTS: GasStationSpot[] = [
  { id: 'park_center_w', name: 'Tashkent Central Xiyobon', x: -68, z: -68, rotY: 0 },
  { id: 'park_center_e', name: 'Alisher Navoi Bogi', x: 68, z: 68, rotY: Math.PI / 2 },
];

export interface StreetRaceSpot {
  id: string;
  name: string;
  type: 'drag' | 'sprint';
  x: number;
  z: number;
  finishX: number;
  finishZ: number;
  rotY: number;
}

export const STREET_RACE_SPOTS: StreetRaceSpot[] = [
  {
    id: 'race_amir_drag',
    name: 'Amir Temur 1/4 Mile Drag',
    type: 'drag',
    x: 0,
    z: -80,
    finishX: 0,
    finishZ: -380,
    rotY: Math.PI,
  },
  {
    id: 'race_bunyodkor_sprint',
    name: 'Bunyodkor Highway Sprint',
    type: 'sprint',
    x: -160,
    z: 320,
    finishX: 320,
    finishZ: 320,
    rotY: Math.PI / 2,
  },
];

export const INTERSECTION_COORDS = [-320, -160, 0, 160, 320];

export const TRAFFIC_LIGHT_JUNCTIONS: [number, number][] = [
  [0, 0],
  [0, -160],
  [0, 160],
  [-160, 0],
  [160, 0],
  [-160, -160],
  [160, -160],
  [-160, 160],
  [160, 160],
];

export const LANDMARKS: ExplorationLandmark[] = [
  { id: 'lm_tv_tower', name: 'Tashkent TV Tower', district: 'Yunusobod', x: 240, z: -240, rewardMoney: 1500, rewardXp: 150 },
  { id: 'lm_tashkent_city', name: 'Tashkent City Towers', district: 'City Center', x: 45, z: -55, rewardMoney: 1200, rewardXp: 120 },
  { id: 'lm_chorsu', name: 'Chorsu Dome Bazaar', district: 'Chorsu', x: -240, z: -100, rewardMoney: 1500, rewardXp: 150 },
  { id: 'lm_dealership', name: 'Sergeli Chevrolet & BYD Hub', district: 'Sergeli', x: -230, z: 230, rewardMoney: 1000, rewardXp: 100 },
  { id: 'lm_mall', name: 'Next Shopping Mall', district: 'Magic City', x: 235, z: 220, rewardMoney: 1200, rewardXp: 120 },
  { id: 'lm_bridge', name: 'Anhor Canal Bridge', district: 'Highway', x: 0, z: 320, rewardMoney: 1400, rewardXp: 140 },
  { id: 'lm_chimgan', name: 'Chimgan Mountain Overlook', district: 'Chimgan', x: 480, z: -460, rewardMoney: 2500, rewardXp: 250 },
];

export const PARKING_MISSIONS: ParkingMissionDef[] = [
  {
    id: 'park_1',
    title: 'Tashkent City VIP Valet',
    description: 'Park neatly inside the VIP bay next to Tashkent City Towers.',
    startPos: [14, 1.0, -25],
    startRotY: 0,
    targetPos: [28, 0.1, -68],
    targetRotY: Math.PI / 2,
    rewardMoney: 2000,
    rewardXp: 180,
  },
  {
    id: 'park_2',
    title: 'Next Mall Underground Entry',
    description: 'Thread between the pillars and park in the Shopping Mall slot.',
    startPos: [185, 1.0, 200],
    startRotY: -Math.PI / 2,
    targetPos: [222, 0.1, 245],
    targetRotY: 0,
    rewardMoney: 2500,
    rewardXp: 220,
  },
  {
    id: 'park_3',
    title: 'Sergeli Dealership Delivery',
    description: 'Deliver the vehicle to the showroom display pad at Sergeli.',
    startPos: [-185, 1.0, 210],
    startRotY: Math.PI / 2,
    targetPos: [-238, 0.1, 242],
    targetRotY: Math.PI,
    rewardMoney: 3000,
    rewardXp: 260,
  },
];

export const CAREER_MISSIONS: CareerMissionDef[] = [
  {
    id: 'career_1',
    title: 'Executive Transfer: City to TV Tower',
    description: 'Drive across Amir Temur Avenue to the Tashkent TV Tower before time runs out.',
    startPos: [12, 1.0, 18],
    targetPos: [240, 0.1, -240],
    timeLimitSec: 75,
    rewardMoney: 4500,
    rewardXp: 350,
  },
  {
    id: 'career_2',
    title: 'Chorsu Express Courier',
    description: 'Deliver urgent cargo from Next Mall to Chorsu Bazaar.',
    startPos: [210, 1.0, 205],
    targetPos: [-240, 0.1, -100],
    timeLimitSec: 90,
    rewardMoney: 5500,
    rewardXp: 420,
  },
  {
    id: 'career_3',
    title: 'Chimgan Mountain Ascent',
    description: 'Climb the highway and mountain switchback to the Chimgan Overlook.',
    startPos: [160, 1.0, -160],
    targetPos: [480, 12.1, -460],
    timeLimitSec: 110,
    rewardMoney: 8000,
    rewardXp: 600,
  },
];

export const BRIDGE_HEIGHT = 3.2;
export const BRIDGE_RAMP_LEN = 26;
export const BRIDGE_DECK_START = 272;
export const BRIDGE_DECK_END = 308;
export const BRIDGE_SOUTH_START = BRIDGE_DECK_START - BRIDGE_RAMP_LEN; // 246
export const BRIDGE_NORTH_END = BRIDGE_DECK_END + BRIDGE_RAMP_LEN; // 334

/**
 * Returns exact road surface elevation (y) and dY/dZ slope at any (x, z),
 * ensuring visual bridge ramps, Rapier colliders, AI traffic, and character share one source of truth.
 */
export function getRoadSurfaceInfo(x: number, z: number): { y: number; slopeZ: number } {
  if (Math.abs(x) <= 10.5) {
    if (z >= BRIDGE_SOUTH_START && z < BRIDGE_DECK_START) {
      const t = (z - BRIDGE_SOUTH_START) / BRIDGE_RAMP_LEN;
      return { y: t * BRIDGE_HEIGHT, slopeZ: BRIDGE_HEIGHT / BRIDGE_RAMP_LEN };
    }
    if (z >= BRIDGE_DECK_START && z <= BRIDGE_DECK_END) {
      return { y: BRIDGE_HEIGHT, slopeZ: 0 };
    }
    if (z > BRIDGE_DECK_END && z <= BRIDGE_NORTH_END) {
      const t = (BRIDGE_NORTH_END - z) / BRIDGE_RAMP_LEN;
      return { y: t * BRIDGE_HEIGHT, slopeZ: -BRIDGE_HEIGHT / BRIDGE_RAMP_LEN };
    }
  }
  return { y: 0, slopeZ: 0 };
}

export function getDistrictAt(x: number, z: number): DistrictZone {
  let closest = DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of DISTRICTS) {
    const dist = Math.hypot(x - d.x, z - d.z);
    if (dist < d.radius && dist < bestDist) {
      bestDist = dist;
      closest = d;
    }
  }
  return closest;
}

export interface CityBuildingDef {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  isModern: boolean;
}

export function getCityBuildings(): CityBuildingDef[] {
  const list: CityBuildingDef[] = [];
  const blockCenters = [-240, -80, 80, 240];
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const bx of blockCenters) {
    for (const bz of blockCenters) {
      if (Math.abs(bx - 80) < 10 && Math.abs(bz + 80) < 10) continue;
      if (Math.abs(bx + 240) < 10 && Math.abs(bz + 80) < 10) continue;
      if (Math.abs(bx + 240) < 10 && Math.abs(bz - 240) < 10) continue;
      if (Math.abs(bx - 240) < 10 && Math.abs(bz - 240) < 10) continue;
      if (Math.abs(bx - 240) < 10 && Math.abs(bz + 240) < 10) continue;

      for (let i = 0; i < 4; i++) {
        const ox = (i % 2 === 0 ? -1 : 1) * 32;
        const oz = (i < 2 ? -1 : 1) * 32;
        const isCenter = Math.abs(bx) < 120 && Math.abs(bz) < 120;
        const h = isCenter ? 28 + rand() * 44 : 14 + rand() * 24;
        const w = 22 + rand() * 14;
        const d = 22 + rand() * 14;
        const palette = isCenter
          ? ['#1e293b', '#334155', '#0f172a', '#27272a']
          : ['#d6d3d1', '#cbd5e1', '#e7e5e4', '#94a3b8'];
        const color = palette[Math.floor(rand() * palette.length)];
        list.push({
          x: bx + ox,
          z: bz + oz,
          w,
          h,
          d,
          color,
          isModern: isCenter || rand() > 0.5,
        });
      }
    }
  }
  return list;
}

