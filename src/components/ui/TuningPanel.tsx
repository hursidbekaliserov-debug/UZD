import React, { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Droplets, Flame, Gauge, RotateCcw, Sparkles, Wrench } from 'lucide-react';
import { computeVehiclePerformance, DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { useGameStore } from '../../store/useGameStore';
import { useMediaStore } from '../../store/useMediaStore';
import { telemetryRef } from '../../store/telemetry';
import { ExhaustProfile, PaintFinish, VehicleTuning } from '../../types/game';
import { playPnevmaSound } from '../../utils/pnevmaAudio';
import { soundEngine } from '../../audio/audioEngine';

const BODY_COLORS = [
  '#18181b',
  '#f4f4f5',
  '#3f3f46',
  '#b91c1c',
  '#1d4ed8',
  '#047857',
  '#d97706',
  '#6d28d9',
  '#0f172a',
  '#e11d48',
];

const NEON_COLORS = ['none', '#ef4444', '#38bdf8', '#22c55e', '#a855f7', '#f59e0b'];

export const TuningPanel: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const vehicleTunings = useGameStore((s) => s.vehicleTunings);
  const updateTuning = useGameStore((s) => s.updateTuning);
  const resetTuning = useGameStore((s) => s.resetTuning);
  const damageLevel = useGameStore((s) => s.damageLevel);
  const dirtLevel = useGameStore((s) => s.dirtLevel);
  const repairVehicle = useGameStore((s) => s.repairVehicle);
  const washVehicle = useGameStore((s) => s.washVehicle);

  const spec = getVehicleSpec(currentVehicleId);
  const tuning =
    vehicleTunings[currentVehicleId] || DEFAULT_TUNING('01 A 777 UZ', spec.defaultColor);
  const perf = computeVehiclePerformance(spec, tuning);

  const [tab, setTab] = useState<'pnevma' | 'paint' | 'wheels' | 'turbo' | 'exhaust' | 'service'>(
    spec.id === 'byd_han' ? 'paint' : 'pnevma'
  );
  const [trunkOpenUi, setTrunkOpenUi] = useState(telemetryRef.trunkOpen);
  const bassGain = useMediaStore((s) => s.bassGain);
  const setBassGain = useMediaStore((s) => s.setBassGain);

  const visibleTabs = (
    [
      ...(spec.id !== 'byd_han' ? [{ id: 'pnevma' as const, label: 'Pnevma' }] : []),
      { id: 'paint' as const, label: 'Body' },
      { id: 'wheels' as const, label: 'Wheels' },
      { id: 'turbo' as const, label: 'Turbo' },
      { id: 'exhaust' as const, label: spec.isEV ? 'Audio' : 'Lights' },
      { id: 'service' as const, label: 'Repair' },
    ]
  );

  const setPatch = (patch: Partial<VehicleTuning>) => updateTuning(currentVehicleId, patch);

  const applyPnevmaPreset = (front: number, rear: number) => {
    const prevAvg =
      ((tuning.frontSuspensionHeight ?? tuning.suspensionHeight ?? 0) +
        (tuning.rearSuspensionHeight ?? tuning.suspensionHeight ?? 0)) *
      0.5;
    const nextAvg = (front + rear) * 0.5;
    if (nextAvg > prevAvg) playPnevmaSound('up', 250);
    else if (nextAvg < prevAvg) playPnevmaSound('down', 250);
    setPatch({
      suspensionHeight: nextAvg,
      frontSuspensionHeight: front,
      rearSuspensionHeight: rear,
      flSusp: front,
      frSusp: front,
      rlSusp: rear,
      rrSusp: rear,
    });
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen('menu')}
            className="bg-[#0d0e12]/90 hover:bg-zinc-800 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-2 text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-red-500" /> BACK
          </button>
          <div className="bg-[#0d0e12]/90 border border-white/10 border-l-4 border-l-red-600 px-5 py-2.5 rounded-lg">
            <h1 className="font-display text-lg font-bold tracking-wider">
              TUNING GARAGE — {spec.brand} {spec.name}
            </h1>
          </div>
        </div>

        <button
          onClick={() => resetTuning(currentVehicleId)}
          className="bg-[#0d0e12]/90 hover:bg-zinc-800 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-2 text-xs font-bold text-zinc-300 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 text-red-500" /> RESET STOCK
        </button>
      </div>

      {/* Bottom Live Performance Card + Right Tuning Panel */}
      <div className="flex flex-col lg:flex-row items-end justify-between gap-4 pointer-events-auto">
        {/* Live Dyno / Performance Card */}
        <div className="bg-[#0d0e12]/92 backdrop-blur-md border border-white/10 rounded-xl p-4 w-full lg:w-80 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-widest text-red-500 flex items-center gap-1.5">
            <Gauge className="w-4 h-4" /> LIVE PERFORMANCE SPEC
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-zinc-900/90 p-2.5 rounded-lg">
              <div className="text-[10px] text-zinc-400">HORSEPOWER</div>
              <div className="font-display text-base font-bold text-white">{perf.powerHp} HP</div>
            </div>
            <div className="bg-zinc-900/90 p-2.5 rounded-lg">
              <div className="text-[10px] text-zinc-400">TORQUE</div>
              <div className="font-display text-base font-bold text-white">{perf.torqueNm} Nm</div>
            </div>
            <div className="bg-zinc-900/90 p-2.5 rounded-lg">
              <div className="text-[10px] text-zinc-400">TOP SPEED</div>
              <div className="font-display text-base font-bold text-emerald-400">
                {perf.maxSpeedKmh} km/h
              </div>
            </div>
            <div className="bg-zinc-900/90 p-2.5 rounded-lg">
              <div className="text-[10px] text-zinc-400">0-100 KM/H</div>
              <div className="font-display text-base font-bold text-sky-400">
                {perf.zeroToHundredSec}s
              </div>
            </div>
          </div>
          {!spec.isEV && (
            <div className="bg-zinc-900/90 p-2.5 rounded-lg flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-semibold">MAX TURBO BOOST</span>
              <span className="font-display font-bold text-amber-400">{perf.maxBoostPsi} PSI</span>
            </div>
          )}
        </div>

        {/* Right-Side Tuning Controls */}
        <div className="bg-[#0d0e12]/92 backdrop-blur-md border border-white/10 rounded-xl p-4 w-full max-w-sm max-h-[68vh] flex flex-col">
          <div className="grid grid-cols-6 gap-1 mb-4">
            {visibleTabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`py-2 rounded-lg text-[10px] font-bold transition cursor-pointer ${tab === t.id
                    ? 'bg-red-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="overflow-y-auto space-y-4 pr-1 text-xs">
            {tab === 'pnevma' && spec.id === 'byd_han' && (
              <div className="bg-zinc-900/90 border border-sky-500/30 rounded-xl p-4 text-center space-y-2">
                <div className="font-display text-sm font-bold text-sky-400">BYD HAN EV SPORT SUSPENSION</div>
                <p className="text-[11px] text-zinc-400">
                  BYD Han EV features a fixed factory sport electric chassis. Air suspension (Pnevma) is disabled on this vehicle.
                </p>
              </div>
            )}
            {tab === 'pnevma' && spec.id !== 'byd_han' && (
              <>
                <div>
                  <div className="text-zinc-400 font-semibold mb-2">
                    PNEUMATIC AIR SUSPENSION (PNEVMA)
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <button
                      onClick={() => {
                        const f = Math.min(0.15, (tuning.frontSuspensionHeight ?? 0) + 0.03);
                        const r = Math.min(0.15, (tuning.rearSuspensionHeight ?? 0) + 0.03);
                        applyPnevmaPreset(f, r);
                      }}
                      className="py-2.5 bg-zinc-800 hover:bg-red-600 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" /> RAISE CAR
                    </button>
                    <button
                      onClick={() => {
                        const f = Math.max(-0.11, (tuning.frontSuspensionHeight ?? 0) - 0.03);
                        const r = Math.max(-0.11, (tuning.rearSuspensionHeight ?? 0) - 0.03);
                        applyPnevmaPreset(f, r);
                      }}
                      className="py-2.5 bg-zinc-800 hover:bg-red-600 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" /> LOWER CAR
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 mb-2">
                    <button
                      onClick={() => applyPnevmaPreset(-0.10, -0.10)}
                      className="py-2 bg-zinc-900 hover:bg-red-600 border border-white/10 rounded-lg font-bold text-[10px] cursor-pointer"
                    >
                      LOW MODE
                    </button>
                    <button
                      onClick={() => applyPnevmaPreset(0, 0)}
                      className="py-2 bg-zinc-900 hover:bg-emerald-600 border border-white/10 rounded-lg font-bold text-[10px] cursor-pointer"
                    >
                      NORMAL
                    </button>
                    <button
                      onClick={() => applyPnevmaPreset(0.15, 0.15)}
                      className="py-2 bg-zinc-900 hover:bg-sky-600 border border-white/10 rounded-lg font-bold text-[10px] cursor-pointer"
                    >
                      HIGH MODE
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      playPnevmaSound('down', 250);
                      setPatch({
                        suspensionHeight: -0.10,
                        frontSuspensionHeight: -0.10,
                        rearSuspensionHeight: -0.10,
                        frontCamber: -6,
                        rearCamber: -8,
                        wheelOffset: 0.04,
                        wheelWidthScale: 1.18,
                        wheelSize: 1.06,
                        tireProfile: 'low_profile',
                        rimStyle: 'deep_dish',
                      });
                    }}
                    className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-lg font-display font-bold text-[11px] tracking-wider cursor-pointer"
                  >
                    APPLY EXTREME SLAMMED STANCE
                  </button>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-1.5">
                    FRONT HEIGHT ({Math.round((tuning.frontSuspensionHeight ?? 0) * 100)} cm)
                  </div>
                  <input
                    type="range"
                    min={-0.11}
                    max={0.15}
                    step={0.01}
                    value={tuning.frontSuspensionHeight ?? 0}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      applyPnevmaPreset(v, tuning.rearSuspensionHeight ?? 0);
                    }}
                    className="w-full accent-red-600"
                  />
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-1.5">
                    REAR HEIGHT ({Math.round((tuning.rearSuspensionHeight ?? 0) * 100)} cm)
                  </div>
                  <input
                    type="range"
                    min={-0.11}
                    max={0.15}
                    step={0.01}
                    value={tuning.rearSuspensionHeight ?? 0}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      applyPnevmaPreset(tuning.frontSuspensionHeight ?? 0, v);
                    }}
                    className="w-full accent-red-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-zinc-400 font-semibold mb-1">
                      FRONT CAMBER ({tuning.frontCamber ?? 0}°)
                    </div>
                    <input
                      type="range"
                      min={-12}
                      max={0}
                      step={1}
                      value={tuning.frontCamber ?? 0}
                      onChange={(e) => setPatch({ frontCamber: parseFloat(e.target.value) })}
                      className="w-full accent-red-600"
                    />
                  </div>
                  <div>
                    <div className="text-zinc-400 font-semibold mb-1">
                      REAR CAMBER ({tuning.rearCamber ?? 0}°)
                    </div>
                    <input
                      type="range"
                      min={-14}
                      max={0}
                      step={1}
                      value={tuning.rearCamber ?? 0}
                      onChange={(e) => setPatch({ rearCamber: parseFloat(e.target.value) })}
                      className="w-full accent-red-600"
                    />
                  </div>
                </div>
              </>
            )}
            {tab === 'paint' && (
              <>
                <div>
                  <div className="text-zinc-400 font-semibold mb-2">BODY COLOR</div>
                  <div className="grid grid-cols-5 gap-2">
                    {BODY_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setPatch({ bodyColor: c })}
                        className={`h-8 rounded-md border-2 cursor-pointer ${tuning.bodyColor === c ? 'border-red-500 scale-105' : 'border-white/15'
                          }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">PAINT FINISH</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['gloss', 'metallic', 'matte'] as PaintFinish[]).map((f) => (
                      <button
                        key={f}
                        onClick={() => setPatch({ paintFinish: f })}
                        className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${tuning.paintFinish === f
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">SPOILER & BODY KIT</div>
                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {(['none', 'lip', 'sport', 'gt_wing'] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setPatch({ spoiler: s })}
                        className={`py-1.5 rounded-lg uppercase font-bold text-[10px] cursor-pointer ${tuning.spoiler === s ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {s.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['stock', 'street', 'widebody'] as const).map((k) => (
                      <button
                        key={k}
                        onClick={() => setPatch({ bodyKit: k })}
                        className={`py-1.5 rounded-lg uppercase font-bold text-[10px] cursor-pointer ${tuning.bodyKit === k ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">
                    ONE-WAY WINDOW TINT ({Math.round(tuning.windowTint * 100)}%)
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {[
                      { label: '0% STOCK', val: 0 },
                      { label: '50%', val: 0.5 },
                      { label: '75%', val: 0.75 },
                      { label: '100% BUNKER', val: 1.0 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => setPatch({ windowTint: opt.val })}
                        className={`py-1.5 rounded-lg uppercase font-bold text-[10px] cursor-pointer ${
                          Math.abs(tuning.windowTint - opt.val) < 0.06
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={tuning.windowTint}
                    onChange={(e) => setPatch({ windowTint: parseFloat(e.target.value) })}
                    className="w-full accent-red-600"
                  />
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">NEON UNDERGLOW</div>
                  <div className="grid grid-cols-6 gap-2">
                    {NEON_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setPatch({ neonColor: c })}
                        className={`h-8 rounded-md border-2 flex items-center justify-center text-[10px] font-bold cursor-pointer ${tuning.neonColor === c ? 'border-red-500' : 'border-white/15'
                          }`}
                        style={{ backgroundColor: c === 'none' ? '#18181b' : c }}
                      >
                        {c === 'none' ? 'OFF' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">UZBEKISTAN LICENSE PLATE</div>
                  <input
                    type="text"
                    maxLength={12}
                    value={tuning.licensePlate}
                    onChange={(e) => setPatch({ licensePlate: e.target.value.toUpperCase() })}
                    className="w-full bg-zinc-900 border border-white/15 rounded-lg px-3 py-2 text-white font-display tracking-wider"
                  />
                </div>
              </>
            )}

            {tab === 'wheels' && (
              <>
                <div>
                  <div className="text-zinc-400 font-semibold mb-2">WHEEL RIMS</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['stock', 'sport_5', 'mesh_bbs', 'turbine_ev', 'deep_dish'] as const).map(
                      (r) => (
                        <button
                          key={r}
                          onClick={() => setPatch({ rimStyle: r })}
                          className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${tuning.rimStyle === r
                              ? 'bg-red-600 text-white'
                              : 'bg-zinc-800 text-zinc-300'
                            }`}
                        >
                          {r.replace('_', ' ')}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">RIM COLOR</div>
                  <div className="grid grid-cols-5 gap-2">
                    {['#d4d4d8', '#18181b', '#eab308', '#dc2626', '#cbd5e1'].map((c) => (
                      <button
                        key={c}
                        onClick={() => setPatch({ rimColor: c })}
                        className={`h-8 rounded-md border-2 cursor-pointer ${tuning.rimColor === c ? 'border-red-500' : 'border-white/15'
                          }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">
                    WHEEL SIZE ({Math.round(tuning.wheelSize * 100)}%)
                  </div>
                  <input
                    type="range"
                    min={0.88}
                    max={1.15}
                    step={0.01}
                    value={tuning.wheelSize}
                    onChange={(e) => setPatch({ wheelSize: parseFloat(e.target.value) })}
                    className="w-full accent-red-600"
                  />
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-1.5">
                    WHEEL WIDTH ({Math.round((tuning.wheelWidthScale ?? 1) * 100)}%)
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.35}
                    step={0.05}
                    value={tuning.wheelWidthScale ?? 1}
                    onChange={(e) => setPatch({ wheelWidthScale: parseFloat(e.target.value) })}
                    className="w-full accent-red-600"
                  />
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-1.5">
                    WHEEL FITMENT / OFFSET ({Math.round((tuning.wheelOffset ?? 0) * 100)} cm)
                  </div>
                  <input
                    type="range"
                    min={-0.04}
                    max={0.08}
                    step={0.01}
                    value={tuning.wheelOffset ?? 0}
                    onChange={(e) => setPatch({ wheelOffset: parseFloat(e.target.value) })}
                    className="w-full accent-red-600"
                  />
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">TIRE COMPOUND & PROFILE</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'street', label: 'Street' },
                        { id: 'low_profile', label: 'Low-Profile' },
                        { id: 'sport_semi', label: 'Sport Grip' },
                        { id: 'offroad_thick', label: 'All-Terrain' },
                      ] as const
                    ).map((tp) => (
                      <button
                        key={tp.id}
                        onClick={() => setPatch({ tireProfile: tp.id })}
                        className={`py-2 rounded-lg font-bold text-[10px] cursor-pointer ${
                          (tuning.tireProfile || 'street') === tp.id
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {tp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'turbo' && (
              <>
                <div>
                  <div className="text-zinc-400 font-semibold mb-2 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-red-500" /> TURBOCHARGER STAGE
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {([0, 1, 2, 3] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setPatch({ turboStage: s })}
                        className={`py-2 rounded-lg font-bold cursor-pointer ${(tuning.turboStage || 0) === s
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {s === 0 ? 'STOCK' : `STG ${s}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">ECU REMAP TUNING</div>
                  <div className="grid grid-cols-4 gap-2">
                    {([0, 1, 2, 3] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setPatch({ ecuStage: s })}
                        className={`py-2 rounded-lg font-bold cursor-pointer ${(tuning.ecuStage || 0) === s
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {s === 0 ? 'STOCK' : `MAP ${s}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">INTERCOOLER & COOLING</div>
                  <div className="grid grid-cols-3 gap-2">
                    {([0, 1, 2] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setPatch({ coolingStage: s })}
                        className={`py-2 rounded-lg font-bold cursor-pointer ${(tuning.coolingStage || 0) === s
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {s === 0 ? 'STOCK' : s === 1 ? 'SPORT' : 'RACE'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">TRANSMISSION SHIFT</div>
                  <div className="grid grid-cols-3 gap-2">
                    {([0, 1, 2] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setPatch({ transmissionStage: s })}
                        className={`py-2 rounded-lg font-bold cursor-pointer ${(tuning.transmissionStage || 0) === s
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {s === 0 ? 'STOCK' : s === 1 ? 'SPORT' : 'DCT RACE'}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'exhaust' && (
              <>
                {!spec.isEV && (
                  <div>
                    <div className="text-zinc-400 font-semibold mb-2">EXHAUST SOUND PROFILE</div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'stock', label: 'Stock Quiet' },
                          { id: 'sport', label: 'Sport Deep' },
                          { id: 'performance', label: 'Performance Pop' },
                          { id: 'titanium_race', label: 'Titanium Race' },
                        ] as { id: ExhaustProfile; label: string }[]
                      ).map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setPatch({ exhaustProfile: p.id })}
                          className={`py-2.5 px-2 rounded-lg font-bold cursor-pointer ${(tuning.exhaustProfile || 'stock') === p.id
                              ? 'bg-red-600 text-white'
                              : 'bg-zinc-800 text-zinc-300'
                            }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">AUDIO / KALONKA & SAMBOOFER</div>
                  <div className="space-y-1.5 mb-2.5">
                    {[
                      { id: 'none' as const, label: 'STOCK' },
                      { id: 'oval_12' as const, label: '2x OVAL KALONKA + 12" SAMBOOFER' },
                      { id: 'kicker_dual15' as const, label: '4x KICKER KALONKA + DUAL 15" SAMBOOFER' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setPatch({ kalonkaSetup: opt.id })}
                        className={`w-full py-2 px-2.5 rounded-lg font-bold text-[10px] text-left cursor-pointer ${
                          (tuning.kalonkaSetup || 'none') === opt.id
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {tuning.kalonkaSetup && tuning.kalonkaSetup !== 'none' && (
                    <div className="bg-zinc-900/90 border border-cyan-500/30 rounded-lg p-2.5 mb-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold">
                        <span className="text-cyan-400">SAMBOOFER GAIN</span>
                        <span className="text-white">{bassGain}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={bassGain}
                        onChange={(e) => setBassGain(parseInt(e.target.value, 10))}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  )}
                  <button
                    onClick={() => {
                      telemetryRef.trunkOpen = !telemetryRef.trunkOpen;
                      setTrunkOpenUi(telemetryRef.trunkOpen);
                      soundEngine.playTrunkLatch(telemetryRef.trunkOpen);
                    }}
                    className={`w-full py-2 rounded-lg font-bold text-xs cursor-pointer ${
                      trunkOpenUi ? 'bg-sky-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                    }`}
                  >
                    {trunkOpenUi ? 'TRUNK: OPEN (CLICK TO CLOSE)' : 'TRUNK: CLOSED (CLICK TO OPEN)'}
                  </button>
                </div>

                {!spec.isEV && (
                  <div>
                    <div className="text-zinc-400 font-semibold mb-2">EXHAUST TIPS</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['single', 'dual', 'quad'] as const).map((e) => (
                        <button
                          key={e}
                          onClick={() => setPatch({ exhaustTip: e })}
                          className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${tuning.exhaustTip === e
                              ? 'bg-red-600 text-white'
                              : 'bg-zinc-800 text-zinc-300'
                            }`}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">HEADLIGHT APPEARANCE</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['halogen', 'xenon_white', 'ice_blue', 'amber_gt'] as const).map((h) => (
                      <button
                        key={h}
                        onClick={() => setPatch({ headlightStyle: h })}
                        className={`py-2 rounded-lg uppercase font-bold cursor-pointer ${tuning.headlightStyle === h
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                          }`}
                      >
                        {h.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-400 font-semibold mb-2">TAILLIGHT STYLE</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'stock_red', label: 'Stock Red' },
                        { id: 'smoked_black', label: 'Smoked' },
                        { id: 'clear_euro', label: 'Clear Euro' },
                      ] as const
                    ).map((tl) => (
                      <button
                        key={tl.id}
                        onClick={() => setPatch({ taillightStyle: tl.id })}
                        className={`py-2 rounded-lg font-bold text-[10px] cursor-pointer ${
                          (tuning.taillightStyle || 'stock_red') === tl.id
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {tl.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'service' && (
              <>
                <div className="bg-zinc-900/90 border border-white/10 rounded-lg p-3 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-zinc-300">BODY & LIGHT DAMAGE</span>
                    <span
                      className={`font-display font-bold ${damageLevel > 30 ? 'text-red-400' : 'text-emerald-400'
                        }`}
                    >
                      {damageLevel}%
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-500 transition-all"
                      style={{ width: `${damageLevel}%` }}
                    />
                  </div>
                  <button
                    onClick={repairVehicle}
                    className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4" />
                    REPAIR VEHICLE (${Math.max(100, Math.round(damageLevel * 12))})
                  </button>
                </div>

                <div className="bg-zinc-900/90 border border-white/10 rounded-lg p-3 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-zinc-300">PAINT DIRT LEVEL</span>
                    <span className="font-display font-bold text-sky-400">
                      {Math.round(dirtLevel)}%
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all"
                      style={{ width: `${dirtLevel}%` }}
                    />
                  </div>
                  <button
                    onClick={washVehicle}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Droplets className="w-4 h-4" />
                    GARAGE DETAILING WASH ($120)
                  </button>
                </div>

                <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                  Tip: You can also drive into UzWash Pro in the city!
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
