import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Achievement,
  CameraMode,
  CharacterConfig,
  DrivingStats,
  GameMode,
  GameSettings,
  MissionState,
  ScreenState,
  VehicleTuning,
} from '../types/game';
import { DEFAULT_TUNING, getVehicleSpec } from '../data/vehicles';
import { CAREER_MISSIONS, PARKING_MISSIONS } from '../data/worldData';
import { telemetryRef } from './telemetry';

export interface NotificationToast {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'fine';
}

interface GameStoreState {
  screen: ScreenState;
  setScreen: (screen: ScreenState) => void;

  cameraMode: CameraMode;
  cycleCamera: () => void;
  setCameraMode: (mode: CameraMode) => void;

  // Profile & Progression
  username: string;
  setUsername: (name: string) => void;
  avatarId: number;
  setAvatarId: (id: number) => void;
  level: number;
  xp: number;
  money: number;
  addMoney: (amount: number) => void;
  spendMoney: (amount: number) => boolean;
  addXp: (amount: number) => void;

  // Vehicles & Tuning
  ownedVehicles: string[];
  currentVehicleId: string;
  vehicleTunings: Record<string, VehicleTuning>;
  selectVehicle: (id: string) => void;
  buyVehicle: (id: string) => boolean;
  updateTuning: (vehicleId: string, patch: Partial<VehicleTuning>) => void;
  resetTuning: (vehicleId: string) => void;

  // Character
  character: CharacterConfig;
  updateCharacter: (patch: Partial<CharacterConfig>) => void;

  // Stats & Achievements
  stats: DrivingStats;
  addStats: (patch: Partial<DrivingStats>) => void;
  recordTopSpeed: (kmh: number) => void;
  achievements: Achievement[];
  unlockAchievement: (id: string) => void;
  discoveredLandmarks: string[];
  discoverLandmark: (id: string, money: number, xp: number, name: string) => void;

  // Settings
  settings: GameSettings;
  updateSettings: (patch: Partial<GameSettings>) => void;

  // Gameplay & Missions
  mission: MissionState;
  startMode: (mode: GameMode, missionIdx?: number) => void;
  updateMission: (patch: Partial<MissionState>) => void;
  completeMission: (rewardMoney: number, rewardXp: number) => void;

  // Spawn / Teleport signal
  spawnRequest: { pos: [number, number, number]; rotY: number; nonce: number };
  requestSpawn: (pos: [number, number, number], rotY: number) => void;

  // Toasts / YPX Fines
  notifications: NotificationToast[];
  pushNotification: (title: string, message: string, type?: NotificationToast['type']) => void;
  dismissNotification: (id: string) => void;
  issueYpxFine: (reason: string, amount: number) => void;

  // Refuel, Damage, Car Wash & Police Impound
  fuelLevel: number;
  setFuelLevel: (val: number) => void;
  refuelVehicle: () => void;
  damageLevel: number;
  dirtLevel: number;
  addVehicleDamage: (amount: number) => void;
  setDirtLevel: (val: number) => void;
  repairVehicle: () => void;
  washVehicle: () => void;
  impounded: boolean;
  impoundReason: string;
  impoundVehicle: (reason: string) => void;
  retrieveImpoundedVehicle: () => void;
  // YPX Pull-Over Inspection
  ypxPullOver: { reason: string; fineAmount: number } | null;
  triggerYpxPullOver: (reason: string, fineAmount: number) => void;
  payYpxPullOverFine: () => void;
  refuseYpxPullOver: () => void;
  // Jobs & Street Racing
  activeJob: {
    type: 'taxi' | 'kortej' | 'cargo';
    title: string;
    phase: 'pickup' | 'dropoff';
    pickupPos: [number, number, number];
    dropoffPos: [number, number, number];
    reward: number;
    timeLeft: number;
  } | null;
  startJob: (type: 'taxi' | 'kortej' | 'cargo') => void;
  advanceJobPhase: () => void;
  completeJob: () => void;
  cancelJob: () => void;
  tickJobTimer: (dt: number) => void;
  activeRace: {
    id: string;
    name: string;
    type: 'drag' | 'sprint';
    wager: number;
    startPos: [number, number, number];
    finishPos: [number, number, number];
    countdown: number;
    started: boolean;
  } | null;
  startStreetRace: (race: {
    id: string;
    name: string;
    type: 'drag' | 'sprint';
    wager: number;
    startPos: [number, number, number];
    finishPos: [number, number, number];
  }) => void;
  tickRaceCountdown: (dt: number) => void;
  finishStreetRace: (won: boolean) => void;
}

const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first_drive', title: 'Tashkent Cruiser', description: 'Hit the streets of Uzbekistan for the first time.', unlocked: true, rewardXp: 50, rewardMoney: 500 },
  { id: 'speed_150', title: 'Amir Temur Express', description: 'Reach 150 km/h in any vehicle.', unlocked: false, rewardXp: 150, rewardMoney: 2000 },
  { id: 'speed_220', title: 'Autobahn of Central Asia', description: 'Reach 220 km/h on the highway.', unlocked: false, rewardXp: 300, rewardMoney: 5000 },
  { id: 'collector_3', title: 'Sergeli Regular', description: 'Own 3 different vehicles in your garage.', unlocked: false, rewardXp: 200, rewardMoney: 3000 },
  { id: 'drift_king', title: 'Tashkent Drift', description: 'Accumulate 5,000 drift points.', unlocked: false, rewardXp: 250, rewardMoney: 3500 },
  { id: 'explorer', title: 'Pride of Uzbekistan', description: 'Discover 5 Tashkent landmarks.', unlocked: false, rewardXp: 400, rewardMoney: 6000 },
];

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      screen: 'menu',
      setScreen: (screen) => set({ screen }),

      cameraMode: 'chase',
      cycleCamera: () =>
        set((state) => {
          const order: CameraMode[] = ['chase', 'first_person', 'hood', 'cinematic'];
          const next = order[(order.indexOf(state.cameraMode) + 1) % order.length];
          return { cameraMode: next };
        }),
      setCameraMode: (cameraMode) => set({ cameraMode }),

      username: 'Akmal_UZ',
      setUsername: (username) => set({ username }),
      avatarId: 0,
      setAvatarId: (avatarId) => set({ avatarId }),
      level: 1,
      xp: 120,
      money: 45000,
      addMoney: (amount) => set((s) => ({ money: Math.max(0, s.money + amount) })),
      spendMoney: (amount) => {
        const s = get();
        if (s.money < amount) return false;
        set({ money: s.money - amount });
        return true;
      },
      addXp: (amount) =>
        set((s) => {
          let newXp = s.xp + amount;
          let newLevel = s.level;
          while (newXp >= newLevel * 500) {
            newXp -= newLevel * 500;
            newLevel += 1;
          }
          return { xp: newXp, level: newLevel };
        }),

      ownedVehicles: ['chevrolet_gentra', 'chevrolet_malibu_2_xl', 'byd_han'],
      currentVehicleId: 'chevrolet_malibu_2_xl',
      vehicleTunings: {
        chevrolet_gentra: DEFAULT_TUNING('01 A 777 UZ', '#f4f4f5'),
        chevrolet_malibu_2_xl: DEFAULT_TUNING('01 M 001 UZ', '#18181b'),
        byd_han: DEFAULT_TUNING('01 E 888 UZ', '#b91c1c'),
      },
      selectVehicle: (id) =>
        set((s) => {
          if (!s.ownedVehicles.includes(id)) return s;
          return { currentVehicleId: id };
        }),
      buyVehicle: (id) => {
        const s = get();
        if (s.ownedVehicles.includes(id)) {
          set({ currentVehicleId: id });
          return true;
        }
        const spec = getVehicleSpec(id);
        if (s.money < spec.price) {
          s.pushNotification('Insufficient Funds', `You need $${spec.price.toLocaleString()} for ${spec.brand} ${spec.name}.`, 'warning');
          return false;
        }
        const newOwned = [...s.ownedVehicles, id];
        set({
          money: s.money - spec.price,
          ownedVehicles: newOwned,
          currentVehicleId: id,
          vehicleTunings: {
            ...s.vehicleTunings,
            [id]: DEFAULT_TUNING(`01 ${String.fromCharCode(65 + newOwned.length)} ${100 + newOwned.length * 111} UZ`, spec.defaultColor),
          },
          stats: { ...s.stats, carsOwned: newOwned.length },
        });
        s.addXp(200);
        s.pushNotification('Vehicle Purchased!', `${spec.brand} ${spec.name} added to your garage.`, 'success');
        if (newOwned.length >= 3) s.unlockAchievement('collector_3');
        return true;
      },
      updateTuning: (vehicleId, patch) =>
        set((s) => ({
          vehicleTunings: {
            ...s.vehicleTunings,
            [vehicleId]: {
              ...(s.vehicleTunings[vehicleId] || DEFAULT_TUNING()),
              ...patch,
            },
          },
        })),
      resetTuning: (vehicleId) =>
        set((s) => {
          const spec = getVehicleSpec(vehicleId);
          return {
            vehicleTunings: {
              ...s.vehicleTunings,
              [vehicleId]: DEFAULT_TUNING(s.vehicleTunings[vehicleId]?.licensePlate || '01 A 777 UZ', spec.defaultColor),
            },
          };
        }),

      character: {
        skinTone: '#e0ac69',
        hairStyle: 'short_fade',
        hairColor: '#1c1917',
        beardStyle: 'short_boxed',
        topType: 'jacket',
        topColor: '#18181b',
        pantsType: 'jeans',
        pantsColor: '#1e293b',
        shoeColor: '#f4f4f5',
        accessory: 'sunglasses',
      },
      updateCharacter: (patch) => set((s) => ({ character: { ...s.character, ...patch } })),

      stats: {
        totalDistanceKm: 0,
        topSpeedKmh: 0,
        totalPlayTimeSec: 0,
        driftScoreTotal: 0,
        missionsCompleted: 0,
        finesPaid: 0,
        finesCount: 0,
        carsOwned: 3,
      },
      addStats: (patch) =>
        set((s) => ({
          stats: {
            ...s.stats,
            totalDistanceKm: s.stats.totalDistanceKm + (patch.totalDistanceKm || 0),
            totalPlayTimeSec: s.stats.totalPlayTimeSec + (patch.totalPlayTimeSec || 0),
            driftScoreTotal: s.stats.driftScoreTotal + (patch.driftScoreTotal || 0),
            missionsCompleted: s.stats.missionsCompleted + (patch.missionsCompleted || 0),
            finesPaid: s.stats.finesPaid + (patch.finesPaid || 0),
            finesCount: s.stats.finesCount + (patch.finesCount || 0),
          },
        })),
      recordTopSpeed: (kmh) => {
        const s = get();
        if (kmh > s.stats.topSpeedKmh) {
          set({ stats: { ...s.stats, topSpeedKmh: Math.round(kmh) } });
        }
        if (kmh >= 150) s.unlockAchievement('speed_150');
        if (kmh >= 220) s.unlockAchievement('speed_220');
      },

      achievements: INITIAL_ACHIEVEMENTS,
      unlockAchievement: (id) => {
        const s = get();
        const found = s.achievements.find((a) => a.id === id);
        if (!found || found.unlocked) return;
        set({
          achievements: s.achievements.map((a) => (a.id === id ? { ...a, unlocked: true } : a)),
          money: s.money + found.rewardMoney,
        });
        s.addXp(found.rewardXp);
        s.pushNotification('Achievement Unlocked!', `${found.title} (+$${found.rewardMoney}, +${found.rewardXp} XP)`, 'success');
      },

      discoveredLandmarks: [],
      discoverLandmark: (id, money, xp, name) => {
        const s = get();
        if (s.discoveredLandmarks.includes(id)) return;
        const updated = [...s.discoveredLandmarks, id];
        set({
          discoveredLandmarks: updated,
          money: s.money + money,
        });
        s.addXp(xp);
        s.pushNotification('Landmark Discovered!', `${name} (+$${money.toLocaleString()}, +${xp} XP)`, 'success');
        if (updated.length >= 5) s.unlockAchievement('explorer');
      },

      settings: {
        masterVolume: 0.75,
        engineVolume: 0.8,
        hornVolume: 0.75,
        exhaustVolume: 0.8,
        envVolume: 0.65,
        musicVolume: 0.45,
        sfxVolume: 0.75,
        engineEnabled: true,
        hornEnabled: true,
        exhaustEnabled: true,
        envEnabled: true,
        musicEnabled: false,
        graphicsQuality: 'medium',
        targetFps: 'auto',
        touchControls: 'auto',
        shadowsEnabled: true,
        trafficDensity: 'low',
        cameraSensitivity: 1.0,
        speedUnit: 'kmh',
        weather: 'clear',
        timeOfDay: 15.5,
        autoDayNight: true,
      },
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      mission: {
        activeMode: 'free_drive',
        missionTitle: 'Free Drive — Tashkent',
        missionDescription: 'Explore the streets of Uzbekistan freely.',
        objectivePos: null,
        progress: 0,
        target: 1,
        timerSec: 0,
        completed: false,
        score: 0,
      },
      startMode: (mode, missionIdx = 0) => {
        const s = get();
        telemetryRef.carWashActive = false;
        telemetryRef.carWashStage = 'idle';
        telemetryRef.ypxAlert = false;
        telemetryRef.driftPoints = 0;

        if (mode === 'free_drive') {
          set({
            screen: 'playing',
            mission: {
              activeMode: 'free_drive',
              missionTitle: 'Free Drive — Tashkent',
              missionDescription: 'Cruise freely across Tashkent districts, refuel at stations, and watch for YPX.',
              objectivePos: null,
              progress: 0,
              target: 1,
              timerSec: 0,
              completed: false,
              score: 0,
            },
          });
          s.requestSpawn([10, 0.5, 24], 0);
        } else if (mode === 'exploration') {
          set({
            screen: 'playing',
            mission: {
              activeMode: 'exploration',
              missionTitle: 'City Exploration',
              missionDescription: 'Visit Tashkent landmarks marked on your mini-map to earn rewards.',
              objectivePos: [240, 0.1, -240],
              progress: s.discoveredLandmarks.length,
              target: 7,
              timerSec: 0,
              completed: false,
              score: 0,
            },
          });
          s.requestSpawn([10, 0.5, 24], 0);
        } else if (mode === 'drift') {
          set({
            screen: 'playing',
            mission: {
              activeMode: 'drift',
              missionTitle: 'Tashkent Drift Challenge',
              missionDescription: 'Use SPACE handbrake & throttle to chain drifts! Reach 3,000 pts.',
              objectivePos: null,
              progress: 0,
              target: 3000,
              timerSec: 120,
              completed: false,
              score: 0,
            },
          });
          s.requestSpawn([0, 0.5, -160], Math.PI / 2);
        } else if (mode === 'parking') {
          const pm = PARKING_MISSIONS[missionIdx % PARKING_MISSIONS.length];
          set({
            screen: 'playing',
            mission: {
              activeMode: 'parking',
              missionTitle: pm.title,
              missionDescription: pm.description,
              objectivePos: pm.targetPos,
              progress: 0,
              target: 1,
              timerSec: 90,
              completed: false,
              score: 0,
            },
          });
          s.requestSpawn(pm.startPos, pm.startRotY);
        } else if (mode === 'career') {
          const cm = CAREER_MISSIONS[missionIdx % CAREER_MISSIONS.length];
          set({
            screen: 'playing',
            mission: {
              activeMode: 'career',
              missionTitle: cm.title,
              missionDescription: cm.description,
              objectivePos: cm.targetPos,
              progress: 0,
              target: 1,
              timerSec: cm.timeLimitSec,
              completed: false,
              score: 0,
            },
          });
          s.requestSpawn(cm.startPos, 0);
        }
      },
      updateMission: (patch) => set((s) => ({ mission: { ...s.mission, ...patch } })),
      completeMission: (rewardMoney, rewardXp) => {
        const s = get();
        if (s.mission.completed) return;
        set({
          mission: { ...s.mission, completed: true },
          money: s.money + rewardMoney,
          stats: { ...s.stats, missionsCompleted: s.stats.missionsCompleted + 1 },
        });
        s.addXp(rewardXp);
        s.pushNotification('Mission Completed!', `Earned $${rewardMoney.toLocaleString()} and ${rewardXp} XP!`, 'success');
      },

      spawnRequest: { pos: [10, 1.2, 24], rotY: 0, nonce: 0 },
      requestSpawn: (pos, rotY) =>
        set((s) => ({ spawnRequest: { pos, rotY, nonce: s.spawnRequest.nonce + 1 } })),

      notifications: [],
      pushNotification: (title, message, type = 'info') => {
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        set((s) => ({
          notifications: [...s.notifications.slice(-3), { id, title, message, type }],
        }));
        setTimeout(() => {
          get().dismissNotification(id);
        }, 4500);
      },
      dismissNotification: (id) =>
        set((s) => ({
          notifications: s.notifications.filter((n) => n.id !== id),
        })),
      issueYpxFine: (reason, amount) => {
        const s = get();
        set({
          money: Math.max(0, s.money - amount),
          stats: {
            ...s.stats,
            finesPaid: s.stats.finesPaid + amount,
            finesCount: s.stats.finesCount + 1,
          },
        });
        s.pushNotification('YPX TRAFFIC FINE', `${reason} — Fine: -$${amount}`, 'fine');
      },

      fuelLevel: 100,
      setFuelLevel: (fuelLevel) => set({ fuelLevel }),
      refuelVehicle: () => {
        const s = get();
        if (s.fuelLevel >= 98) return;
        const cost = Math.round((100 - s.fuelLevel) * 1.2);
        if (s.spendMoney(cost)) {
          set({ fuelLevel: 100 });
          s.pushNotification('Refueled', `Tank filled to 100% (-$${cost})`, 'success');
        }
      },
      damageLevel: 0,
      dirtLevel: 0,
      addVehicleDamage: (amount) =>
        set((s) => ({ damageLevel: Math.min(100, Math.round(s.damageLevel + amount)) })),
      setDirtLevel: (dirtLevel) => set({ dirtLevel: Math.min(100, Math.max(0, dirtLevel)) }),
      repairVehicle: () => {
        const s = get();
        if (s.damageLevel <= 0) {
          s.pushNotification('No Damage', 'Your vehicle is already in mint condition.', 'info');
          return;
        }
        const cost = Math.max(100, Math.round(s.damageLevel * 12));
        if (s.spendMoney(cost)) {
          set({ damageLevel: 0 });
          s.pushNotification('Vehicle Repaired', `Bodywork & lights restored (-$${cost})`, 'success');
        } else {
          s.pushNotification('Insufficient Funds', `Repair costs $${cost}`, 'warning');
        }
      },
      washVehicle: () => {
        const s = get();
        const cost = 120;
        if (s.spendMoney(cost)) {
          set({ dirtLevel: 0 });
          s.pushNotification('Car Wash Complete', `Sparkling clean paint! (-$${cost})`, 'success');
        } else {
          s.pushNotification('Insufficient Funds', `Car wash costs $${cost}`, 'warning');
        }
      },
      impounded: false,
      impoundReason: '',
      impoundVehicle: (reason) => {
        const s = get();
        if (s.impounded) return;
        set({ impounded: true, impoundReason: reason });
        s.requestSpawn([-136, 0.5, 136], 0);
        s.pushNotification('VEHICLE IMPOUNDED (YPX)', `${reason} — Transported to Tashkent Impound Yard!`, 'fine');
      },
      retrieveImpoundedVehicle: () => {
        const s = get();
        const fee = 650;
        if (s.spendMoney(fee)) {
          set({
            impounded: false,
            impoundReason: '',
            stats: {
              ...s.stats,
              finesPaid: s.stats.finesPaid + fee,
              finesCount: s.stats.finesCount + 1,
            },
          });
          s.pushNotification('Vehicle Released', `Paid $${fee} YPX Impound Release Fee. Drive safely!`, 'success');
        } else {
          set({ impounded: false, impoundReason: '' });
          s.pushNotification('Vehicle Released (Warning)', 'Released with YPX warning.', 'warning');
        }
      },
      ypxPullOver: null,
      triggerYpxPullOver: (reason, fineAmount) => {
        set({ ypxPullOver: { reason, fineAmount } });
      },
      payYpxPullOverFine: () => {
        const s = get();
        const po = s.ypxPullOver;
        if (!po) return;
        if (s.spendMoney(po.fineAmount)) {
          set({
            ypxPullOver: null,
            stats: {
              ...s.stats,
              finesPaid: s.stats.finesPaid + po.fineAmount,
              finesCount: s.stats.finesCount + 1,
            },
          });
          s.pushNotification('YPX Fine Paid', `Paid $${po.fineAmount} fine. You may continue driving.`, 'info');
        } else {
          s.refuseYpxPullOver();
        }
      },
      refuseYpxPullOver: () => {
        const s = get();
        const reason = s.ypxPullOver?.reason || 'Refused YPX Inspection';
        set({ ypxPullOver: null });
        s.impoundVehicle(reason);
      },
      activeJob: null,
      startJob: (type) => {
        const s = get();
        const jobs = {
          taxi: {
            title: 'City Taxi (Yandex / MyTaxi)',
            pickupPos: [160, 0.5, -160] as [number, number, number],
            dropoffPos: [-160, 0.5, 160] as [number, number, number],
            reward: 650,
            timeLeft: 95,
          },
          kortej: {
            title: 'VIP Escort ("Kortej")',
            pickupPos: [0, 0.5, -20] as [number, number, number],
            dropoffPos: [0, 0.5, -320] as [number, number, number],
            reward: 1500,
            timeLeft: 70,
          },
          cargo: {
            title: 'District Cargo Delivery',
            pickupPos: [-220, 0.5, 220] as [number, number, number],
            dropoffPos: [220, 0.5, -180] as [number, number, number],
            reward: 1100,
            timeLeft: 105,
          },
        };
        const j = jobs[type];
        set({
          activeJob: {
            type,
            title: j.title,
            phase: 'pickup',
            pickupPos: j.pickupPos,
            dropoffPos: j.dropoffPos,
            reward: j.reward,
            timeLeft: j.timeLeft,
          },
        });
        s.pushNotification(`${j.title} Started`, 'Drive to the green pickup marker on your map!', 'info');
      },
      advanceJobPhase: () => {
        const s = get();
        if (!s.activeJob) return;
        set({ activeJob: { ...s.activeJob, phase: 'dropoff' } });
        s.pushNotification('Passenger / Cargo Loaded!', 'Now deliver to the yellow dropoff marker!', 'success');
      },
      completeJob: () => {
        const s = get();
        if (!s.activeJob) return;
        const timeBonus = Math.round(Math.max(0, s.activeJob.timeLeft) * 4);
        const total = s.activeJob.reward + timeBonus;
        s.addMoney(total);
        s.addXp(180);
        s.pushNotification('JOB COMPLETED!', `Earned +$${total.toLocaleString()} (incl. $${timeBonus} speed bonus)`, 'success');
        set({ activeJob: null });
      },
      cancelJob: () => set({ activeJob: null }),
      tickJobTimer: (dt) => {
        const s = get();
        if (!s.activeJob) return;
        const next = s.activeJob.timeLeft - dt;
        if (next <= 0) {
          s.pushNotification('Job Expired', 'You ran out of time for the job.', 'warning');
          set({ activeJob: null });
        } else {
          set({ activeJob: { ...s.activeJob, timeLeft: next } });
        }
      },
      activeRace: null,
      startStreetRace: (race) => {
        const s = get();
        if (!s.spendMoney(race.wager)) {
          s.pushNotification('Insufficient Cash', `Need $${race.wager.toLocaleString()} to wager!`, 'warning');
          return;
        }
        set({
          activeRace: {
            ...race,
            countdown: 3.2,
            started: false,
          },
        });
        s.pushNotification(race.name, `Wager $${race.wager.toLocaleString()} locked! Get ready!`, 'info');
      },
      tickRaceCountdown: (dt) => {
        const s = get();
        if (!s.activeRace || s.activeRace.started) return;
        const next = s.activeRace.countdown - dt;
        if (next <= 0) {
          set({ activeRace: { ...s.activeRace, countdown: 0, started: true } });
        } else {
          set({ activeRace: { ...s.activeRace, countdown: next } });
        }
      },
      finishStreetRace: (won) => {
        const s = get();
        if (!s.activeRace) return;
        const payout = Math.round(s.activeRace.wager * 2.5);
        if (won) {
          s.addMoney(payout);
          s.addXp(250);
          s.pushNotification('STREET RACE WON!', `You beat the rival and won +$${payout.toLocaleString()}!`, 'success');
        } else {
          s.pushNotification('Street Race Lost', `The rival crossed the finish first!`, 'warning');
        }
        set({ activeRace: null });
      },
    }),
    {
      name: 'uzdrive-save-v1',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<GameStoreState>) || {};
        return {
          ...currentState,
          ...persisted,
          ownedVehicles: ['chevrolet_malibu_2_xl'],
          currentVehicleId: 'chevrolet_malibu_2_xl',
          settings: {
            ...currentState.settings,
            ...(persisted.settings || {}),
          },
          stats: {
            ...currentState.stats,
            ...(persisted.stats || {}),
          },
          character: {
            ...currentState.character,
            ...(persisted.character || {}),
          },
        };
      },
      partialize: (state) => ({
        username: state.username,
        avatarId: state.avatarId,
        level: state.level,
        xp: state.xp,
        money: state.money,
        ownedVehicles: state.ownedVehicles,
        currentVehicleId: state.currentVehicleId,
        vehicleTunings: state.vehicleTunings,
        character: state.character,
        stats: state.stats,
        achievements: state.achievements,
        discoveredLandmarks: state.discoveredLandmarks,
        settings: state.settings,
      }),
    }
  )
);

