import { TelemetryState } from '../types/game';
import type { DynamicObstacleState } from '../physics/rapierWorld';

export interface ExtendedTelemetry extends TelemetryState {
  nearCarWash: boolean;
  carWashActive: boolean;
  carWashStage: 'idle' | 'spray' | 'foam' | 'rinse' | 'dry';
  nearImpound: boolean;
  damageLevel: number;
  dirtLevel: number;
  turboBoostPsi: number;
  wPressed: boolean;
  sPressed: boolean;
  aPressed: boolean;
  dPressed: boolean;
  engineForce: number;
  forwardVel: number;
  physicsStatus: string;
  // Mouse orbit inspection / third-person camera offset
  orbitYawOffset: number;
  orbitPitch: number;
  orbitDistance: number;
  isOrbitDragging: boolean;
  // 4-corner real-time pnevma
  flSusp: number;
  frSusp: number;
  rlSusp: number;
  rrSusp: number;
  // Walkable Avtosalon interaction
  nearShowroomCar: {
    vehicleId: string;
    podiumPos: [number, number, number];
    rotY: number;
  } | null;
  inspectingShowroomCar: boolean;
  // Shashka, Street Race & Avtoservis
  nearAvtoservis: boolean;
  nearRaceSpot: { id: string; name: string; type: 'drag' | 'sprint' } | null;
  shashkaCombo: number;
  shashkaLastReward: number;
  shashkaPopupTimer: number;
  trunkOpen: boolean;
  currentFps: number;
  frameTimeMs: number;
  autoQualityTier: 'high' | 'medium' | 'low';
  touchInput: {
    gas: boolean;
    brake: boolean;
    left: boolean;
    right: boolean;
    handbrake: boolean;
    steerValue: number;
  };
}

export const telemetryRef: ExtendedTelemetry = {
  speedKmh: 0,
  rpm: 850,
  gear: 1,
  fuel: 100,
  headlightsOn: false,
  highBeamsOn: false,
  leftIndicator: false,
  rightIndicator: false,
  hazardLights: false,
  braking: false,
  reversing: false,
  handbrake: false,
  steerAngle: 0,
  inVehicle: true,
  playerPos: [10, 0.5, 24],
  playerRotY: 0,
  currentDistrict: 'Tashkent City Center',
  speedLimit: 60,
  driftPoints: 0,
  driftMultiplier: 1,
  isDrifting: false,
  nearGasStation: false,
  nearCarWash: false,
  carWashActive: false,
  carWashStage: 'idle',
  nearImpound: false,
  ypxAlert: false,
  ypxDistance: 999,
  damageLevel: 0,
  dirtLevel: 0,
  turboBoostPsi: 0,
  wPressed: false,
  sPressed: false,
  aPressed: false,
  dPressed: false,
  engineForce: 0,
  forwardVel: 0,
  physicsStatus: 'INITIALIZING',
  orbitYawOffset: 0,
  orbitPitch: 0.25,
  orbitDistance: 6.6,
  isOrbitDragging: false,
  flSusp: 0,
  frSusp: 0,
  rlSusp: 0,
  rrSusp: 0,
  nearShowroomCar: null,
  inspectingShowroomCar: false,
  nearAvtoservis: false,
  nearRaceSpot: null,
  shashkaCombo: 0,
  shashkaLastReward: 0,
  shashkaPopupTimer: 0,
  trunkOpen: false,
  currentFps: 60,
  frameTimeMs: 16,
  autoQualityTier: 'high',
  touchInput: {
    gas: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
    steerValue: 0,
  },
};

// Shared dynamic obstacle registry (traffic cars, buses, police) for Rapier kinematic collision
export const dynamicObstaclesMap = new Map<string, DynamicObstacleState>();

// Shared traffic light phase: 0 = NS Green / EW Red, 1 = NS Yellow, 2 = EW Green / NS Red, 3 = EW Yellow
export const trafficLightRef = {
  phase: 0 as 0 | 1 | 2 | 3,
  timer: 0,
};
