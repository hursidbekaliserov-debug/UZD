import { VehicleSpec, VehicleTuning } from '../types/game';

export const DEFAULT_TUNING = (plate = '01 000 000', color = '#ffffff'): VehicleTuning => ({
  bodyColor: color,
  paintFinish: 'metallic',
  rimStyle: 'stock',
  rimColor: '#d4d4d8',
  wheelSize: 1.0,
  wheelWidthScale: 1.0,
  wheelOffset: 0,
  frontCamber: 0,
  rearCamber: 0,
  suspensionHeight: 0,
  frontSuspensionHeight: 0,
  rearSuspensionHeight: 0,
  flSusp: 0,
  frSusp: 0,
  rlSusp: 0,
  rrSusp: 0,
  tireProfile: 'street',
  taillightStyle: 'stock_red',
  windowTint: 0.35,
  spoiler: 'none',
  bumperStyle: 'stock',
  bodyKit: 'stock',
  exhaustTip: 'dual',
  exhaustProfile: 'stock',
  turboStage: 0,
  ecuStage: 0,
  coolingStage: 0,
  transmissionStage: 0,
  neonColor: 'none',
  decal: 'none',
  licensePlate: plate,
  headlightStyle: 'xenon_white',
  kalonkaSetup: 'none',
});

export interface ComputedPerformance {
  powerHp: number;
  torqueNm: number;
  maxSpeedKmh: number;
  accelForce: number;
  maxBoostPsi: number;
  zeroToHundredSec: number;
}

export function computeVehiclePerformance(
  spec: VehicleSpec,
  tuning: VehicleTuning
): ComputedPerformance {
  const turboMult = 1 + (tuning.turboStage || 0) * 0.16;
  const ecuMult = 1 + (tuning.ecuStage || 0) * 0.08;
  const coolingMult = 1 + (tuning.coolingStage || 0) * 0.04;
  const transMult = 1 + (tuning.transmissionStage || 0) * 0.07;
  const exhaustMult =
    tuning.exhaustProfile === 'titanium_race'
      ? 1.08
      : tuning.exhaustProfile === 'performance'
        ? 1.05
        : tuning.exhaustProfile === 'sport'
          ? 1.02
          : 1.0;

  const totalMult = turboMult * ecuMult * coolingMult * exhaustMult;
  const powerHp = Math.round(spec.maxPowerHp * totalMult);
  const torqueNm = Math.round(powerHp * 1.42);
  const maxSpeedKmh = Math.round(spec.maxSpeedKmh * (1 + (totalMult - 1) * 0.45));
  const accelForce = Math.round(spec.accelerationForce * totalMult * transMult);
  const maxBoostPsi = spec.isEV ? 0 : Number((12 + (tuning.turboStage || 0) * 4.5 + (tuning.ecuStage || 0) * 1.5).toFixed(1));
  const zeroToHundredSec = Number(
    Math.max(2.6, (spec.mass / Math.max(120, powerHp)) * 1.08 / transMult).toFixed(1)
  );

  return { powerHp, torqueNm, maxSpeedKmh, accelForce, maxBoostPsi, zeroToHundredSec };
}

export const VEHICLES: VehicleSpec[] = [
  // PRIORITIZED HERO VEHICLES
  {
    id: 'chevrolet_malibu_2_xl',
    brand: 'Chevrolet',
    name: 'Malibu 2 XL',
    category: 'sedan',
    powertrain: 'PETROL',
    price: 33500,
    isEV: false,
    audioProfile: 'turbo_i4',
    length: 4.92,
    width: 1.85,
    height: 1.46,
    wheelbase: 2.83,
    trackWidth: 1.60,
    wheelRadius: 0.34,
    wheelWidth: 0.24,
    groundClearance: 0.16,
    mass: 1580,
    maxPowerHp: 253,
    maxSpeedKmh: 235,
    accelerationForce: 11800,
    brakeForce: 14500,
    maxSteerAngle: 0.52,
    gripFactor: 1.05,
    driftFactor: 0.85,
    suspensionStiffness: 42,
    suspensionDamping: 5.5,
    gears: 6,
    defaultColor: '#18181b',
    description: 'Executive 2.0L Turbo flagship sedan of Tashkent boulevards. Refined power, sharp handling, and commanding presence.',
  },
];

export const getVehicleSpec = (id: string): VehicleSpec =>
  VEHICLES.find((v) => v.id === id) || VEHICLES[0];
