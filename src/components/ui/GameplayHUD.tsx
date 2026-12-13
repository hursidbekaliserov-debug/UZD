import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Camera,
  Flag,
  Fuel,
  Home,
  Lightbulb,
  Navigation,
  ShieldAlert,
  Volume2,
  Wrench,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { telemetryRef } from '../../store/telemetry';
import { getVehicleSpec } from '../../data/vehicles';
import {
  AVTOSERVIS_SPOTS,
  CAR_WASH_SPOTS,
  GAS_STATIONS,
  INTERSECTION_COORDS,
  LANDMARKS,
  STREET_RACE_SPOTS,
} from '../../data/worldData';
import { soundEngine } from '../../audio/audioEngine';
import { AirSuspensionRemote } from './AirSuspensionRemote';
import { SmartphonePlayer } from './SmartphonePlayer';
import { TouchControls, useIsTouchControlsActive } from './TouchControls';
import { useMediaStore } from '../../store/useMediaStore';

export const GameplayHUD: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const money = useGameStore((s) => s.money);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const cycleCamera = useGameStore((s) => s.cycleCamera);
  const mission = useGameStore((s) => s.mission);
  const notifications = useGameStore((s) => s.notifications);
  const speedUnit = useGameStore((s) => s.settings.speedUnit);
  const impounded = useGameStore((s) => s.impounded);
  const impoundReason = useGameStore((s) => s.impoundReason);
  const retrieveImpoundedVehicle = useGameStore((s) => s.retrieveImpoundedVehicle);
  const ypxPullOver = useGameStore((s) => s.ypxPullOver);
  const payYpxPullOverFine = useGameStore((s) => s.payYpxPullOverFine);
  const refuseYpxPullOver = useGameStore((s) => s.refuseYpxPullOver);
  const activeJob = useGameStore((s) => s.activeJob);
  const startJob = useGameStore((s) => s.startJob);
  const cancelJob = useGameStore((s) => s.cancelJob);
  const activeRace = useGameStore((s) => s.activeRace);
  const startStreetRace = useGameStore((s) => s.startStreetRace);

  const [jobsOpen, setJobsOpen] = useState(false);
  const [trunkOpen, setTrunkOpen] = useState(telemetryRef.trunkOpen);
  const [fpsDisplay, setFpsDisplay] = useState(60);
  const [frameMsDisplay, setFrameMsDisplay] = useState(16);
  const targetFps = useGameStore((s) => s.settings.targetFps ?? 'auto');
  const phoneOpen = useMediaStore((s) => s.phoneOpen);
  const togglePhone = useMediaStore((s) => s.togglePhone);
  const [raceWager, setRaceWager] = useState<500 | 1000 | 5000>(1000);
  const touchActive = useIsTouchControlsActive();

  const spec = getVehicleSpec(currentVehicleId);

  // Throttled 20Hz UI telemetry sync (avoids 60fps React re-renders)
  const [hud, setHud] = useState({
    speedKmh: 0,
    rpm: 850,
    gear: 1,
    fuel: 100,
    headlightsOn: false,
    highBeamsOn: false,
    leftIndicator: false,
    rightIndicator: false,
    hazardLights: false,
    inVehicle: true,
    district: 'Tashkent City Center',
    speedLimit: 60,
    nearGas: false,
    nearCarWash: false,
    carWashActive: false,
    carWashStage: 'idle' as string,
    nearShowroomId: null as string | null,
    inspectingShowroom: false,
    damageLevel: 0,
    dirtLevel: 0,
    turboBoostPsi: 0,
    ypxAlert: false,
    px: 10,
    pz: 24,
    rotY: 0,
    isDrifting: false,
    driftPoints: 0,
    wPressed: false,
    engineForce: 0,
    forwardVel: 0,
    steerAngle: 0,
    physicsStatus: 'INITIALIZING',
    nearAvtoservis: false,
    nearRaceSpot: null as { id: string; name: string; type: 'drag' | 'sprint' } | null,
    shashkaCombo: 0,
    shashkaLastReward: 0,
    shashkaPopupTimer: 0,
  });

  useEffect(() => {
    const fin = (n: number, fb = 0) => (Number.isFinite(n) ? n : fb);
    const id = setInterval(() => {
      setHud({
        speedKmh: Math.round(fin(telemetryRef.speedKmh, 0)),
        rpm: Math.round(fin(telemetryRef.rpm, 850)),
        gear: Number.isFinite(telemetryRef.gear) ? telemetryRef.gear : 1,
        fuel: Math.round(fin(telemetryRef.fuel, 100)),
        headlightsOn: telemetryRef.headlightsOn,
        highBeamsOn: telemetryRef.highBeamsOn,
        leftIndicator: telemetryRef.leftIndicator,
        rightIndicator: telemetryRef.rightIndicator,
        hazardLights: telemetryRef.hazardLights,
        inVehicle: telemetryRef.inVehicle,
        district: telemetryRef.currentDistrict || 'Tashkent City Center',
        speedLimit: fin(telemetryRef.speedLimit, 60),
        nearGas: telemetryRef.nearGasStation,
        nearCarWash: telemetryRef.nearCarWash,
        carWashActive: telemetryRef.carWashActive,
        carWashStage: telemetryRef.carWashStage,
        nearShowroomId: telemetryRef.nearShowroomCar?.vehicleId || null,
        inspectingShowroom: telemetryRef.inspectingShowroomCar,
        damageLevel: fin(telemetryRef.damageLevel, 0),
        dirtLevel: Math.round(fin(telemetryRef.dirtLevel, 0)),
        turboBoostPsi: fin(telemetryRef.turboBoostPsi, 0),
        ypxAlert: telemetryRef.ypxAlert,
        px: fin(telemetryRef.playerPos[0], 10),
        pz: fin(telemetryRef.playerPos[2], 24),
        rotY: fin(telemetryRef.playerRotY, 0),
        isDrifting: telemetryRef.isDrifting,
        driftPoints: Math.round(fin(telemetryRef.driftPoints, 0)),
        wPressed: telemetryRef.wPressed,
        engineForce: fin(telemetryRef.engineForce, 0),
        forwardVel: fin(telemetryRef.forwardVel, 0),
        steerAngle: fin(telemetryRef.steerAngle, 0),
        physicsStatus: telemetryRef.physicsStatus || 'INITIALIZING',
        nearAvtoservis: telemetryRef.nearAvtoservis,
        nearRaceSpot: telemetryRef.nearRaceSpot,
        shashkaCombo: telemetryRef.shashkaCombo,
        shashkaLastReward: telemetryRef.shashkaLastReward,
        shashkaPopupTimer: telemetryRef.shashkaPopupTimer,
      });
    }, 125);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setFpsDisplay(telemetryRef.currentFps || 60);
      setFrameMsDisplay(telemetryRef.frameTimeMs || 16);
    }, 500);
    return () => clearInterval(id);
  }, []);

  const displaySpeed =
    speedUnit === 'mph' ? Math.round(hud.speedKmh * 0.621371) : hud.speedKmh;
  const rpmPct = Math.min(100, Math.max(0, ((hud.rpm - 700) / 6300) * 100));
  const gearLabel =
    hud.gear === -1 ? 'R' : spec.isEV ? 'D' : String(hud.gear);

  // Mini-map scale (world +-500m mapped to 144x144 box)
  const mapSize = 144;
  const mapRange = 550;
  const toMapX = (wx: number) => ((wx + mapRange) / (mapRange * 2)) * mapSize;
  const toMapY = (wz: number) => ((wz + mapRange) / (mapRange * 2)) * mapSize;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] md:p-6">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Left: District, Speed Limit & Mission */}
        <div className="space-y-1.5 sm:space-y-2 pointer-events-auto max-w-[55vw] sm:max-w-none">
          <div className="bg-[#0d0e12]/88 backdrop-blur-md border border-white/10 border-l-4 border-l-red-600 px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-lg flex items-center gap-2 sm:gap-4">
            <div className="min-w-0">
              <div className="text-[9px] sm:text-[10px] uppercase tracking-widest text-zinc-400 truncate">
                {hud.district}
              </div>
              <div className="font-display text-xs sm:text-sm font-bold text-white truncate">
                {spec.brand} {spec.name}
              </div>
            </div>
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-full border-2 flex items-center justify-center font-display font-bold text-[10px] sm:text-xs ${
                hud.speedKmh > hud.speedLimit + 18
                  ? 'border-red-500 bg-red-600/20 text-red-400 animate-pulse'
                  : 'border-red-600 bg-white text-black'
              }`}
              title="Speed Limit"
            >
              {hud.speedLimit}
            </div>
          </div>

          {/* Active Mission Box */}
          <div className="hidden sm:block bg-[#0d0e12]/85 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-lg max-w-xs">
            <div className="flex items-center justify-between text-[11px] font-bold text-red-500 uppercase">
              <span>{mission.missionTitle}</span>
              {mission.timerSec > 0 && !mission.completed && (
                <span className="text-amber-400">{Math.ceil(mission.timerSec)}s</span>
              )}
            </div>
            <p className="text-[11px] text-zinc-300 mt-0.5">{mission.missionDescription}</p>
            {mission.activeMode === 'drift' && (
              <div className="mt-1.5 text-xs font-display font-bold text-amber-400">
                DRIFT SCORE: {hud.driftPoints} / {mission.target}
              </div>
            )}
            {mission.completed && (
              <div className="mt-1.5 text-xs font-bold text-emerald-400">
                COMPLETED! Return to menu or keep driving.
              </div>
            )}
          </div>

          {/* Debug Telemetry HUD */}
          <div className="hidden lg:block bg-[#0d0e12]/85 backdrop-blur-md border border-white/10 px-3 py-2 rounded-lg max-w-xs text-[10px] font-mono text-zinc-300 space-y-0.5">
            <div className="text-[9px] font-bold text-sky-400 uppercase tracking-wider">
              TELEMETRY DEBUG
            </div>
            <div>
              W KEY:{' '}
              <span className={hud.wPressed ? 'text-emerald-400 font-bold' : 'text-zinc-500'}>
                {hud.wPressed ? 'PRESSED' : 'RELEASED'}
              </span>
              {' • '}GEAR: <span className="text-white font-bold">{gearLabel}</span>
            </div>
            <div>
              ENGINE FORCE: <span className="text-amber-400">{hud.engineForce} N</span>
            </div>
            <div>
              SPEED: <span className="text-white">{hud.speedKmh} km/h</span>
              {' • '}FWD VEL: <span className="text-white">{hud.forwardVel.toFixed(1)} m/s</span>
            </div>
            <div>
              STEER: <span className="text-white">{(hud.steerAngle * 57.3).toFixed(1)}°</span>
              {' • '}PHYS: <span className="text-emerald-400">{hud.physicsStatus}</span>
            </div>
          </div>
        </div>

        {/* Center: YPX Alert & Notifications */}
        <div className="flex flex-col items-center gap-2">
          {hud.ypxAlert && (
            <div className="bg-red-600/95 border border-white/30 px-5 py-2 rounded-full flex items-center gap-2 shadow-[0_0_25px_rgba(220,38,38,0.8)] animate-pulse">
              <ShieldAlert className="w-4 h-4 text-white" />
              <span className="font-display text-xs font-bold tracking-wider text-white">
                YPX RADAR ALERT — SLOW DOWN!
              </span>
            </div>
          )}

          {hud.isDrifting && (
            <div className="bg-amber-500/90 text-black px-4 py-1 rounded-full font-display text-xs font-black tracking-wider">
              DRIFTING • {hud.driftPoints} PTS
            </div>
          )}

          {hud.shashkaPopupTimer > 0 && (
            <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-black px-5 py-1.5 rounded-full font-display text-xs font-black tracking-wider shadow-[0_0_20px_rgba(16,185,129,0.7)] animate-bounce">
              SHASHKA NEAR-MISS! x{hud.shashkaCombo} (+${hud.shashkaLastReward})
            </div>
          )}

          {activeRace && (
            <div className="bg-red-600/95 border border-white/25 px-5 py-2 rounded-xl text-center shadow-xl">
              <div className="text-[10px] font-bold uppercase tracking-widest text-red-100">
                {activeRace.name} • WAGER ${activeRace.wager.toLocaleString()}
              </div>
              <div className="font-display text-lg font-black text-white">
                {!activeRace.started
                  ? `STARTING IN ${Math.ceil(activeRace.countdown)}...`
                  : 'RACE LIVE! REACH THE GREEN CHECKPOINT!'}
              </div>
            </div>
          )}

          {activeJob && (
            <div className="bg-[#0d0e12]/90 border border-emerald-500/50 px-4 py-2 rounded-xl flex items-center gap-3 pointer-events-auto">
              <div>
                <div className="text-[10px] font-bold text-emerald-400 uppercase">{activeJob.title}</div>
                <div className="text-xs text-white font-semibold">
                  {activeJob.phase === 'pickup' ? 'Drive to GREEN Pickup' : 'Drive to YELLOW Dropoff'} •{' '}
                  <span className="text-amber-400">{Math.ceil(activeJob.timeLeft)}s</span>
                </div>
              </div>
              <button
                onClick={cancelJob}
                className="px-2 py-1 rounded bg-zinc-800 hover:bg-red-600 text-[10px] font-bold text-zinc-200 cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          )}

          {hud.nearAvtoservis && (
            <div className="bg-amber-500/95 text-black px-4 py-1.5 rounded-full font-display text-xs font-black tracking-wider flex items-center gap-2">
              <Wrench className="w-3.5 h-3.5" /> [E] AVTOSERVIS — REPAIR VEHICLE ($250)
            </div>
          )}

          {hud.nearRaceSpot && !activeRace && (
            <div className="bg-[#0d0e12]/95 border border-red-500/70 px-4 py-2 rounded-xl flex items-center gap-3 pointer-events-auto shadow-xl">
              <Flag className="w-4 h-4 text-red-500" />
              <div className="text-xs text-white font-bold">{hud.nearRaceSpot.name}</div>
              <div className="flex gap-1">
                {([500, 1000, 5000] as const).map((w) => (
                  <button
                    key={w}
                    onClick={() => setRaceWager(w)}
                    className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                      raceWager === w ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    ${w}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  const rs = STREET_RACE_SPOTS.find((r) => r.id === hud.nearRaceSpot?.id);
                  if (rs) {
                    startStreetRace({
                      id: rs.id,
                      name: rs.name,
                      type: rs.type,
                      wager: raceWager,
                      startPos: [rs.x, 0.5, rs.z],
                      finishPos: [rs.finishX, 0.5, rs.finishZ],
                    });
                  }
                }}
                className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
              >
                [E] RACE
              </button>
            </div>
          )}

          {hud.nearGas && (
            <div className="bg-emerald-600/95 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2">
              <Fuel className="w-4 h-4" /> Press [R] to Refuel
            </div>
          )}

          {hud.nearCarWash && !hud.carWashActive && (
            <div className="bg-sky-600/95 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 shadow-lg">
              💧 UzWash Pro — Press [R] to Wash ($120)
            </div>
          )}

          {hud.carWashActive && (
            <div className="bg-cyan-500 text-black px-5 py-2 rounded-full font-display text-xs font-black tracking-wider animate-pulse">
              CAR WASH: {hud.carWashStage.toUpperCase()}...
            </div>
          )}

          {hud.nearShowroomId && (() => {
            const scSpec = getVehicleSpec(hud.nearShowroomId);
            return (
              <div className="bg-[#0d0e12]/95 border border-red-600/70 px-5 py-3 rounded-xl text-center shadow-2xl space-y-1">
                <div className="font-display text-sm font-bold text-white">
                  {scSpec.brand} {scSpec.name} •{' '}
                  <span className="text-emerald-400">${scSpec.price.toLocaleString()}</span>
                </div>
                <div className="text-[11px] text-zinc-300">
                  {scSpec.powertrain} • {scSpec.maxPowerHp} HP • {scSpec.maxSpeedKmh} km/h
                </div>
                <div className="text-[11px] font-bold text-amber-400 pt-1">
                  [E] {hud.inspectingShowroom ? 'Exit Cockpit' : 'Sit Inside / Inspect'} • [B] Buy & Drive
                </div>
              </div>
            );
          })()}

          {notifications.map((n) => (
            <div
              key={n.id}
              className={`px-4 py-2.5 rounded-lg border backdrop-blur-md shadow-xl text-xs max-w-xs ${
                n.type === 'fine'
                  ? 'bg-red-950/90 border-red-500 text-white'
                  : n.type === 'success'
                    ? 'bg-emerald-950/90 border-emerald-500 text-white'
                    : 'bg-[#0d0e12]/90 border-white/15 text-white'
              }`}
            >
              <div className="font-display font-bold flex items-center gap-1.5">
                {n.type === 'fine' && <AlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                {n.title}
              </div>
              <div className="text-zinc-300 mt-0.5">{n.message}</div>
            </div>
          ))}
        </div>

        {/* Right: Money, Camera, Menu */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="bg-[#0d0e12]/88 backdrop-blur-md border border-white/10 px-3.5 py-2 rounded-lg font-display text-sm font-bold text-emerald-400">
            ${money.toLocaleString()}
          </div>
          <button
            onClick={cycleCamera}
            className="bg-[#0d0e12]/88 hover:bg-zinc-800 border border-white/10 px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            title="Change Camera (C)"
          >
            <Camera className="w-4 h-4 text-red-500" />
            <span className="hidden sm:inline uppercase">{cameraMode.replace('_', ' ')}</span>
          </button>
          <button
            onClick={() => setScreen('menu')}
            className="bg-[#0d0e12]/88 hover:bg-red-600 border border-white/10 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">MENU</span>
          </button>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className={`flex items-end justify-between gap-2 sm:gap-4 ${touchActive ? 'mb-36 sm:mb-40' : ''}`}>
        {/* Bottom-Left: Mini-Map & Controls Hint */}
        <div className="flex items-end gap-3">
          <div
            className="relative bg-[#0d0e12]/92 border-2 border-white/15 rounded-xl overflow-hidden shadow-2xl origin-bottom-left scale-[0.72] sm:scale-100"
            style={{ width: mapSize, height: mapSize }}
          >
            {/* Road Grid Lines */}
            {INTERSECTION_COORDS.map((c) => (
              <React.Fragment key={c}>
                <div
                  className="absolute bg-zinc-700/70"
                  style={{ left: toMapX(c) - 1, top: 0, width: 2, height: mapSize }}
                />
                <div
                  className="absolute bg-zinc-700/70"
                  style={{ top: toMapY(c) - 1, left: 0, height: 2, width: mapSize }}
                />
              </React.Fragment>
            ))}

            {/* Gas Stations */}
            {GAS_STATIONS.map((gs) => (
              <div
                key={gs.id}
                className="absolute w-2 h-2 rounded-full bg-emerald-400 -translate-x-1 -translate-y-1"
                style={{ left: toMapX(gs.x), top: toMapY(gs.z) }}
              />
            ))}

            {/* Car Wash Bays */}
            {CAR_WASH_SPOTS.map((cw) => (
              <div
                key={cw.id}
                className="absolute w-2 h-2 rounded-full bg-cyan-400 -translate-x-1 -translate-y-1"
                style={{ left: toMapX(cw.x), top: toMapY(cw.z) }}
              />
            ))}

            {/* Avtoservis Bays */}
            {AVTOSERVIS_SPOTS.map((as) => (
              <div
                key={as.id}
                className="absolute w-2 h-2 rounded-full bg-amber-400 -translate-x-1 -translate-y-1"
                style={{ left: toMapX(as.x), top: toMapY(as.z) }}
              />
            ))}

            {/* Street Race Markers */}
            {STREET_RACE_SPOTS.map((rs) => (
              <div
                key={rs.id}
                className="absolute w-2 h-2 bg-red-500 -translate-x-1 -translate-y-1"
                style={{ left: toMapX(rs.x), top: toMapY(rs.z) }}
              />
            ))}

            {/* Active Job Marker */}
            {activeJob && (
              <div
                className={`absolute w-3 h-3 rounded-full border border-white animate-ping -translate-x-1.5 -translate-y-1.5 ${
                  activeJob.phase === 'pickup' ? 'bg-emerald-400' : 'bg-yellow-400'
                }`}
                style={{
                  left: toMapX(activeJob.phase === 'pickup' ? activeJob.pickupPos[0] : activeJob.dropoffPos[0]),
                  top: toMapY(activeJob.phase === 'pickup' ? activeJob.pickupPos[2] : activeJob.dropoffPos[2]),
                }}
              />
            )}

            {/* Landmarks */}
            {LANDMARKS.map((lm) => (
              <div
                key={lm.id}
                className="absolute w-1.5 h-1.5 rounded-full bg-sky-400 -translate-x-0.5 -translate-y-0.5"
                style={{ left: toMapX(lm.x), top: toMapY(lm.z) }}
              />
            ))}

            {/* Mission Objective */}
            {mission.objectivePos && !mission.completed && (
              <div
                className="absolute w-3 h-3 rounded-full bg-red-500 border border-white animate-ping -translate-x-1.5 -translate-y-1.5"
                style={{
                  left: toMapX(mission.objectivePos[0]),
                  top: toMapY(mission.objectivePos[2]),
                }}
              />
            )}

            {/* Player Marker */}
            <div
              className="absolute w-3 h-3 bg-white border-2 border-red-600 rounded-full -translate-x-1.5 -translate-y-1.5 shadow"
              style={{ left: toMapX(hud.px), top: toMapY(hud.pz) }}
            />

            <div className="absolute bottom-1 right-1.5 text-[9px] font-bold text-zinc-400 flex items-center gap-0.5">
              <Navigation className="w-2.5 h-2.5 text-red-500" /> TASHKENT
            </div>
          </div>

          <div className="hidden md:block bg-[#0d0e12]/80 backdrop-blur-md border border-white/10 px-3 py-2 rounded-lg text-[10px] text-zinc-400 space-y-0.5">
            <div><span className="text-white font-bold">WASD</span> Drive/Walk • <span className="text-white font-bold">SPACE</span> Handbrake/Jump • <span className="text-white font-bold">SHIFT</span> Sprint</div>
            <div><span className="text-white font-bold">MOUSE DRAG</span> 360° Inspect • <span className="text-white font-bold">C</span> Camera • <span className="text-white font-bold">E</span> Enter/Exit • <span className="text-white font-bold">R</span> Wash/Refuel</div>
            <div><span className="text-white font-bold">F</span> Lights • <span className="text-white font-bold">G</span> Hazards • <span className="text-white font-bold">Q/Z</span> Turn • <span className="text-white font-bold">H</span> Horn • <span className="text-white font-bold">P</span> Pnevma</div>
          </div>
        </div>

        {/* Bottom-Right: 9-Switch Air Suspension Remote + Speedometer, RPM, Gear, Fuel */}
        <div className="flex items-end gap-2 sm:gap-3 pointer-events-auto">
          <div className="hidden md:block">
            <AirSuspensionRemote />
          </div>

          <div className="bg-[#0d0e12]/90 backdrop-blur-md border border-white/10 rounded-2xl p-2.5 sm:p-4 w-44 sm:w-64 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            {/* Light & Indicator Status */}
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-1.5 py-0.5 rounded font-bold ${
                  hud.leftIndicator || hud.hazardLights
                    ? 'bg-amber-500 text-black animate-pulse'
                    : 'bg-zinc-800 text-zinc-500'
                }`}
              >
                ◀
              </span>
              <span
                className={`px-1.5 py-0.5 rounded flex items-center gap-1 font-bold ${
                  hud.headlightsOn
                    ? hud.highBeamsOn
                      ? 'bg-sky-500 text-white'
                      : 'bg-emerald-600 text-white'
                    : 'bg-zinc-800 text-zinc-500'
                }`}
                title="Headlights (F)"
              >
                <Lightbulb className="w-3 h-3" />
                {hud.highBeamsOn ? 'HI' : hud.headlightsOn ? 'LO' : 'OFF'}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded font-bold ${
                  hud.rightIndicator || hud.hazardLights
                    ? 'bg-amber-500 text-black animate-pulse'
                    : 'bg-zinc-800 text-zinc-500'
                }`}
              >
                ▶
              </span>
            </div>

            <div className="flex items-center gap-1 text-[11px] text-zinc-400">
              <Volume2 className="w-3.5 h-3.5 text-red-500" />
              {hud.inVehicle ? 'IN CAR' : 'ON FOOT'}
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <span className="font-display text-4xl font-black text-white">
                {displaySpeed}
              </span>
              <span className="text-[11px] font-bold text-zinc-400 ml-1.5 uppercase">
                {speedUnit}
              </span>
            </div>

            <div className="w-11 h-11 rounded-xl bg-red-600/20 border border-red-600/60 flex items-center justify-center font-display text-xl font-black text-red-500">
              {gearLabel}
            </div>
          </div>

          {/* RPM Bar */}
          <div className="mt-2.5">
            <div className="flex justify-between text-[10px] text-zinc-400 mb-1">
              <span>RPM</span>
              <span>{hud.rpm}</span>
            </div>
            <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  rpmPct > 85 ? 'bg-red-500' : 'bg-white'
                }`}
                style={{ width: `${rpmPct}%` }}
              />
            </div>
          </div>

          {/* Fuel / Battery Bar */}
          <div className="mt-2.5 flex items-center gap-2">
            <Fuel className="w-3.5 h-3.5 text-zinc-400" />
            <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${hud.fuel < 20 ? 'bg-red-500' : 'bg-emerald-500'}`}
                style={{ width: `${hud.fuel}%` }}
              />
            </div>
            <span className="text-[10px] font-bold text-zinc-300">{hud.fuel}%</span>
          </div>

          {/* Boost / Damage / Dirt Strip */}
          <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-zinc-400">
            {!spec.isEV && (
              <span>
                BOOST <strong className="text-amber-400">{hud.turboBoostPsi} PSI</strong>
              </span>
            )}
            <span>
              DMG <strong className={hud.damageLevel > 30 ? 'text-red-400' : 'text-zinc-200'}>{hud.damageLevel}%</strong>
            </span>
            <span>
              DIRT <strong className="text-sky-400">{hud.dirtLevel}%</strong>
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-end pointer-events-auto">
            <div className="px-2 py-1 rounded bg-[#0d0e12]/90 border border-white/10 text-[10px] font-mono font-bold text-zinc-200 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  fpsDisplay >= 48 ? 'bg-emerald-400' : fpsDisplay >= 28 ? 'bg-amber-400' : 'bg-red-500'
                }`}
              />
              <span>
                {targetFps === 'auto' ? 'AUTO' : `${targetFps} FPS`} · {fpsDisplay} FPS ({frameMsDisplay}ms)
              </span>
            </div>
            <button
              onClick={() => setJobsOpen(true)}
              className="px-2.5 py-1 rounded bg-emerald-600/90 hover:bg-emerald-500 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Briefcase className="w-3 h-3" /> JOBS
            </button>
            <button
              onClick={togglePhone}
              className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                phoneOpen ? 'bg-sky-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
              }`}
            >
              PHONE [M]
            </button>
            <button
              onClick={() => {
                telemetryRef.trunkOpen = !telemetryRef.trunkOpen;
                setTrunkOpen(telemetryRef.trunkOpen);
                soundEngine.playTrunkLatch(telemetryRef.trunkOpen);
              }}
              className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                trunkOpen ? 'bg-amber-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
              }`}
            >
              {trunkOpen ? 'TRUNK: OPEN [T]' : 'TRUNK: CLOSED [T]'}
            </button>
          </div>
          </div>
        </div>
      </div>
      {/* Multi-Touch On-Screen Driving Controls */}
      <TouchControls
        inVehicle={hud.inVehicle}
        headlightsOn={hud.headlightsOn}
        highBeamsOn={hud.highBeamsOn}
        trunkOpen={trunkOpen}
        phoneOpen={phoneOpen}
        nearGas={hud.nearGas}
        nearCarWash={hud.nearCarWash}
        nearAvtoservis={hud.nearAvtoservis}
        nearShowroom={Boolean(hud.nearShowroomId)}
      />

      {/* In-Game Smartphone YouTube Music & Video Player */}
      <SmartphonePlayer inVehicle={hud.inVehicle} />

      {/* YPX PULL-OVER INSPECTION MODAL */}
      {ypxPullOver && !impounded && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 pointer-events-auto">
          <div className="bg-[#101116] border-2 border-blue-500 rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="font-display text-2xl font-black text-blue-400">
              YPX TRAFFIC INSPECTION
            </div>
            <p className="text-xs text-zinc-200 font-semibold">{ypxPullOver.reason}</p>
            <p className="text-xs text-zinc-400">
              Tashkent YPX officer pulled you over. Pay the official fine to continue driving, or refuse and have your car towed to Jarima Maydoni.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={payYpxPullOverFine}
                className="py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-xs rounded-xl cursor-pointer"
              >
                PAY FINE (${ypxPullOver.fineAmount})
              </button>
              <button
                onClick={refuseYpxPullOver}
                className="py-3 bg-red-600 hover:bg-red-500 text-white font-display font-bold text-xs rounded-xl cursor-pointer"
              >
                REFUSE (IMPOUND)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TASHKENT JOBS & MISSIONS APP MODAL */}
      {jobsOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 pointer-events-auto">
          <div className="bg-[#101116] border border-white/15 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="font-display text-xl font-black text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-emerald-400" /> TASHKENT JOBS & CONTRACTS
              </div>
              <button
                onClick={() => setJobsOpen(false)}
                className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-300 cursor-pointer"
              >
                CLOSE
              </button>
            </div>
            <div className="space-y-2.5">
              {[
                {
                  type: 'taxi' as const,
                  title: 'City Taxi (Yandex / MyTaxi)',
                  desc: 'Pick up passengers in Tashkent Center and drop them off in Chilanzar/Sergeli.',
                  pay: '$650 + Speed Bonus',
                },
                {
                  type: 'kortej' as const,
                  title: 'VIP Escort ("Kortej")',
                  desc: 'Executive escort run along Amir Temur Avenue. Best in black sedans (Malibu, E300, 540i).',
                  pay: '$1,500 + Speed Bonus',
                },
                {
                  type: 'cargo' as const,
                  title: 'District Cargo Delivery',
                  desc: 'Deliver commercial cargo from Sergeli to Yunusobod. Built for vans & SUVs (Damas, Tracker).',
                  pay: '$1,100 + Speed Bonus',
                },
              ].map((j) => (
                <div
                  key={j.type}
                  className="bg-zinc-900/90 border border-white/10 rounded-xl p-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-display text-sm font-bold text-white">{j.title}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{j.desc}</div>
                    <div className="text-[11px] font-bold text-emerald-400 mt-1">{j.pay}</div>
                  </div>
                  <button
                    onClick={() => {
                      startJob(j.type);
                      setJobsOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    ACCEPT
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* YPX IMPOUND YARD MODAL */}
      {impounded && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 pointer-events-auto">
          <div className="bg-[#101116] border-2 border-red-600 rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="font-display text-2xl font-black text-red-500">
              YPX IMPOUND YARD
            </div>
            <p className="text-xs text-zinc-300">{impoundReason}</p>
            <p className="text-xs text-zinc-400">
              Your vehicle was seized by Tashkent Traffic Police (YPX) and transported to the Impound Yard.
            </p>
            <button
              onClick={retrieveImpoundedVehicle}
              className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-display font-bold text-sm rounded-xl cursor-pointer"
            >
              PAY $650 & RETRIEVE VEHICLE
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

