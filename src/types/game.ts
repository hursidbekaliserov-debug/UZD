export type ScreenState =
  | 'menu'
  | 'playing'
  | 'garage'
  | 'dealership'
  | 'tuning'
  | 'character'
  | 'profile'
  | 'settings';

export type GameMode =
  | 'free_drive'
  | 'parking'
  | 'drift'
  | 'career'
  | 'exploration';

export type CameraMode = 'chase' | 'first_person' | 'hood' | 'cinematic';

export type WeatherType = 'clear' | 'cloudy' | 'rain';

export type PaintFinish = 'gloss' | 'metallic' | 'matte';

export type VehicleCategory = 'sedan' | 'suv' | 'hatchback' | 'van' | 'ev_sedan';

export type AudioProfile = 'sedan_i4' | 'turbo_i4' | 'van_small' | 'ev_futuristic' | 'suv_turbo';

export type ExhaustProfile = 'stock' | 'sport' | 'performance' | 'titanium_race';

export interface VehicleTuning {
  bodyColor: string;
  paintFinish: PaintFinish;
  rimStyle: 'stock' | 'sport_5' | 'mesh_bbs' | 'turbine_ev' | 'deep_dish';
  rimColor: string;
  wheelSize: number; // 0.88 to 1.15 multiplier
  wheelWidthScale: number; // 0.85 to 1.35
  wheelOffset: number; // -0.04 to +0.08 m fitment
  frontCamber: number; // -12 to 0 deg
  rearCamber: number; // -14 to 0 deg
  suspensionHeight: number; // -0.11 to +0.15 m
  frontSuspensionHeight: number; // -0.11 to +0.15 m
  rearSuspensionHeight: number; // -0.11 to +0.15 m
  flSusp: number;
  frSusp: number;
  rlSusp: number;
  rrSusp: number;
  tireProfile: 'street' | 'sport_semi' | 'low_profile' | 'offroad_thick';
  taillightStyle: 'stock_red' | 'smoked_black' | 'clear_euro';
  windowTint: number; // 0.0 to 0.9
  spoiler: 'none' | 'lip' | 'sport' | 'gt_wing';
  bumperStyle: 'stock' | 'sport' | 'aggressive';
  bodyKit: 'stock' | 'street' | 'widebody';
  exhaustTip: 'single' | 'dual' | 'quad' | 'hidden_ev';
  exhaustProfile: ExhaustProfile;
  turboStage: 0 | 1 | 2 | 3;
  ecuStage: 0 | 1 | 2 | 3;
  coolingStage: 0 | 1 | 2;
  transmissionStage: 0 | 1 | 2;
  neonColor: string; // 'none' or hex
  decal: 'none' | 'racing_stripe' | 'uz_flag' | 'tashkent_drift' | 'side_tribal';
  licensePlate: string;
  headlightStyle: 'halogen' | 'xenon_white' | 'ice_blue' | 'amber_gt';
  kalonkaSetup?: 'none' | 'oval_12' | 'kicker_dual15';
}

export interface VehicleSpec {
  id: string;
  brand: 'Chevrolet' | 'BYD' | 'Kia' | 'Hyundai' | 'Toyota' | 'Mercedes-Benz' | 'BMW';
  name: string;
  category: VehicleCategory;
  powertrain: 'PETROL' | 'ELECTRIC' | 'HYBRID';
  price: number;
  isEV: boolean;
  audioProfile: AudioProfile;
  // Physical dimensions (meters)
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  trackWidth: number;
  wheelRadius: number;
  wheelWidth: number;
  groundClearance: number;
  // Performance & Physics
  mass: number; // kg
  maxPowerHp: number;
  maxSpeedKmh: number;
  accelerationForce: number; // N
  brakeForce: number;
  maxSteerAngle: number; // rad
  gripFactor: number; // lateral friction multiplier
  driftFactor: number; // tail-out tendency
  suspensionStiffness: number;
  suspensionDamping: number;
  gears: number;
  defaultColor: string;
  description: string;
}

export interface CharacterConfig {
  skinTone: string;
  hairStyle: 'short_fade' | 'buzz' | 'slick_back' | 'curly' | 'long';
  hairColor: string;
  beardStyle: 'none' | 'stubble' | 'short_boxed' | 'full';
  topType: 'tshirt' | 'hoodie' | 'jacket' | 'polo';
  topColor: string;
  pantsType: 'jeans' | 'joggers' | 'chinos';
  pantsColor: string;
  shoeColor: string;
  accessory: 'none' | 'sunglasses' | 'cap' | 'watch';
}

export interface DrivingStats {
  totalDistanceKm: number;
  topSpeedKmh: number;
  totalPlayTimeSec: number;
  driftScoreTotal: number;
  missionsCompleted: number;
  finesPaid: number;
  finesCount: number;
  carsOwned: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  rewardXp: number;
  rewardMoney: number;
}

export interface GameSettings {
  masterVolume: number;
  engineVolume: number;
  hornVolume: number;
  exhaustVolume: number;
  envVolume: number;
  musicVolume: number;
  sfxVolume: number;
  engineEnabled: boolean;
  hornEnabled: boolean;
  exhaustEnabled: boolean;
  envEnabled: boolean;
  musicEnabled: boolean;
  graphicsQuality: 'low' | 'medium' | 'high';
  targetFps: 'auto' | 30 | 60;
  touchControls: 'auto' | 'on' | 'off';
  shadowsEnabled: boolean;
  trafficDensity: 'low' | 'medium' | 'high';
  cameraSensitivity: number;
  speedUnit: 'kmh' | 'mph';
  weather: WeatherType;
  timeOfDay: number; // 0..24 hours
  autoDayNight: boolean;
}

export interface TelemetryState {
  speedKmh: number;
  rpm: number;
  gear: number; // -1 = R, 0 = N, 1..6
  fuel: number; // 0..100
  headlightsOn: boolean;
  highBeamsOn: boolean;
  leftIndicator: boolean;
  rightIndicator: boolean;
  hazardLights: boolean;
  braking: boolean;
  reversing: boolean;
  handbrake: boolean;
  steerAngle: number;
  inVehicle: boolean;
  playerPos: [number, number, number];
  playerRotY: number;
  currentDistrict: string;
  speedLimit: number;
  driftPoints: number;
  driftMultiplier: number;
  isDrifting: boolean;
  nearGasStation: boolean;
  ypxAlert: boolean;
  ypxDistance: number;
}

export interface MissionState {
  activeMode: GameMode;
  missionTitle: string;
  missionDescription: string;
  objectivePos: [number, number, number] | null;
  progress: number;
  target: number;
  timerSec: number;
  completed: boolean;
  score: number;
}

