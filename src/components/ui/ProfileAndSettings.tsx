import React from 'react';
import { ArrowLeft, Award, Car, CloudRain, Sun, Volume2 } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { VEHICLES } from '../../data/vehicles';

const AVATARS = ['🏎️', '🦁', '🦅', '⚡', '🏁', '🛡️'];

export const ProfileScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const username = useGameStore((s) => s.username);
  const setUsername = useGameStore((s) => s.setUsername);
  const avatarId = useGameStore((s) => s.avatarId);
  const setAvatarId = useGameStore((s) => s.setAvatarId);
  const level = useGameStore((s) => s.level);
  const xp = useGameStore((s) => s.xp);
  const money = useGameStore((s) => s.money);
  const stats = useGameStore((s) => s.stats);
  const achievements = useGameStore((s) => s.achievements);
  const ownedVehicles = useGameStore((s) => s.ownedVehicles);

  const nextLevelXp = level * 500;
  const xpPct = Math.min(100, (xp / nextLevelXp) * 100);

  return (
    <div className="absolute inset-0 bg-[#09090b]/95 backdrop-blur-md p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setScreen('menu')}
              className="bg-[#121318] hover:bg-zinc-800 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-2 text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-red-500" /> BACK
            </button>
            <h1 className="font-display text-2xl font-bold tracking-wider">DRIVER PROFILE</h1>
          </div>
          <div className="font-display text-xl font-bold text-emerald-400">
            ${money.toLocaleString()}
          </div>
        </div>

        {/* Profile Header Card */}
        <div className="bg-[#121318] border border-white/10 rounded-xl p-6 flex flex-col md:flex-row items-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <div className="w-20 h-20 rounded-2xl bg-zinc-800 border-2 border-red-600 flex items-center justify-center text-4xl">
              {AVATARS[avatarId % AVATARS.length]}
            </div>
            <div className="flex gap-1">
              {AVATARS.map((av, idx) => (
                <button
                  key={idx}
                  onClick={() => setAvatarId(idx)}
                  className={`w-7 h-7 rounded text-sm cursor-pointer ${avatarId === idx ? 'bg-red-600' : 'bg-zinc-800 hover:bg-zinc-700'
                    }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 w-full space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="text"
                value={username}
                maxLength={18}
                onChange={(e) => setUsername(e.target.value)}
                className="bg-zinc-900 border border-white/15 rounded-lg px-3 py-1.5 font-display font-bold text-lg text-white w-56"
              />
              <span className="text-xs font-bold bg-red-600/20 text-red-400 border border-red-600/40 px-3 py-1 rounded-full w-fit">
                LEVEL {level} DRIVER
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>XP Progress</span>
                <span>
                  {xp} / {nextLevelXp} XP
                </span>
              </div>
              <div className="h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-red-600 transition-all" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Driving Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Distance Driven', val: `${stats.totalDistanceKm.toFixed(1)} km` },
            { label: 'Top Speed', val: `${stats.topSpeedKmh} km/h` },
            { label: 'Missions Done', val: `${stats.missionsCompleted}` },
            { label: 'YPX Fines Paid', val: `${stats.finesCount} ($${stats.finesPaid})` },
          ].map((st) => (
            <div key={st.label} className="bg-[#121318] border border-white/10 rounded-xl p-4">
              <div className="text-[11px] uppercase text-zinc-400">{st.label}</div>
              <div className="font-display text-lg font-bold text-white mt-1">{st.val}</div>
            </div>
          ))}
        </div>

        {/* Achievements & Garage Collection */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#121318] border border-white/10 rounded-xl p-5">
            <h2 className="font-display font-bold text-base mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-red-500" /> ACHIEVEMENTS
            </h2>
            <div className="space-y-2.5">
              {achievements.map((a) => (
                <div
                  key={a.id}
                  className={`p-3 rounded-lg border ${a.unlocked
                      ? 'bg-emerald-950/25 border-emerald-500/30'
                      : 'bg-zinc-900/60 border-white/5 opacity-60'
                    }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{a.title}</span>
                    <span className="text-[11px] font-bold text-amber-400">
                      +${a.rewardMoney} • {a.rewardXp} XP
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">{a.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#121318] border border-white/10 rounded-xl p-5">
            <h2 className="font-display font-bold text-base mb-4 flex items-center gap-2">
              <Car className="w-5 h-5 text-red-500" /> GARAGE COLLECTION ({ownedVehicles.length}/
              {VEHICLES.length})
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {ownedVehicles.map((id) => {
                const v = VEHICLES.find((x) => x.id === id);
                if (!v) return null;
                return (
                  <div key={id} className="bg-zinc-900 border border-white/10 rounded-lg p-3">
                    <div className="text-[10px] text-zinc-400 uppercase">{v.brand}</div>
                    <div className="font-display font-bold text-sm">{v.name}</div>
                    <div className="text-[11px] text-zinc-500 mt-1">{v.maxPowerHp} HP</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);

  return (
    <div className="absolute inset-0 bg-[#09090b]/95 backdrop-blur-md p-6 overflow-y-auto">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen('menu')}
            className="bg-[#121318] hover:bg-zinc-800 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-2 text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-red-500" /> BACK
          </button>
          <h1 className="font-display text-2xl font-bold tracking-wider">SETTINGS</h1>
        </div>

        {/* Audio */}
        <div className="bg-[#121318] border border-white/10 rounded-xl p-5 space-y-4">
          <h2 className="font-display font-bold text-sm flex items-center gap-2 text-red-500">
            <Volume2 className="w-4 h-4" /> AUDIO MIXER
          </h2>
          <div>
            <div className="flex justify-between text-xs text-zinc-300 mb-1">
              <span>Master Volume</span>
              <span>{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
              className="w-full accent-red-600"
            />
          </div>

          {[
            { label: 'Engine Volume', key: 'engineVolume' as const, toggle: 'engineEnabled' as const },
            { label: 'Exhaust Volume', key: 'exhaustVolume' as const, toggle: 'exhaustEnabled' as const },
            { label: 'Horn Volume', key: 'hornVolume' as const, toggle: 'hornEnabled' as const },
            { label: 'Environment Volume', key: 'envVolume' as const, toggle: 'envEnabled' as const },
            { label: 'Music Volume', key: 'musicVolume' as const, toggle: 'musicEnabled' as const },
          ].map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex justify-between items-center text-xs text-zinc-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings[item.toggle]}
                    onChange={(e) => updateSettings({ [item.toggle]: e.target.checked })}
                    className="accent-red-600"
                  />
                  <span>{item.label}</span>
                </label>
                <span>{settings[item.toggle] ? `${Math.round(settings[item.key] * 100)}%` : 'MUTED'}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                disabled={!settings[item.toggle]}
                value={settings[item.key]}
                onChange={(e) => updateSettings({ [item.key]: parseFloat(e.target.value) })}
                className="w-full accent-red-600 disabled:opacity-40"
              />
            </div>
          ))}
        </div>

        {/* Environment & Weather */}
        <div className="bg-[#121318] border border-white/10 rounded-xl p-5 space-y-4">
          <h2 className="font-display font-bold text-sm flex items-center gap-2 text-red-500">
            <Sun className="w-4 h-4" /> WORLD & WEATHER
          </h2>

          <div>
            <div className="text-xs text-zinc-300 mb-2">Weather Condition</div>
            <div className="grid grid-cols-3 gap-2">
              {(['clear', 'cloudy', 'rain'] as const).map((w) => (
                <button
                  key={w}
                  onClick={() => updateSettings({ weather: w })}
                  className={`py-2.5 rounded-lg text-xs font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer ${settings.weather === w ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'
                    }`}
                >
                  {w === 'rain' && <CloudRain className="w-3.5 h-3.5" />}
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-zinc-300 mb-1">
              <span>Time of Day</span>
              <span>{Math.floor(settings.timeOfDay)}:00</span>
            </div>
            <input
              type="range"
              min={0}
              max={23.5}
              step={0.5}
              value={settings.timeOfDay}
              onChange={(e) => updateSettings({ timeOfDay: parseFloat(e.target.value) })}
              className="w-full accent-red-600"
            />
          </div>

          <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
            <span>Automatic Day / Night Cycle</span>
            <input
              type="checkbox"
              checked={settings.autoDayNight}
              onChange={(e) => updateSettings({ autoDayNight: e.target.checked })}
              className="w-4 h-4 accent-red-600"
            />
          </label>
        </div>

        {/* Graphics & Traffic */}
        <div className="bg-[#121318] border border-white/10 rounded-xl p-5 space-y-4">
          <h2 className="font-display font-bold text-sm text-red-500">GRAPHICS & PERFORMANCE</h2>
          <div>
            <div className="text-xs text-zinc-300 mb-2">Graphics Preset</div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'low', label: 'LOW (30 FPS)', fps: 30 as const, shadows: false },
                { id: 'medium', label: 'MEDIUM (AUTO)', fps: 'auto' as const, shadows: true },
                { id: 'high', label: 'HIGH (AUTO)', fps: 'auto' as const, shadows: true },
              ] as const).map((q) => (
                <button
                  key={q.id}
                  onClick={() =>
                    updateSettings({
                      graphicsQuality: q.id,
                      targetFps: q.fps,
                      shadowsEnabled: q.shadows,
                    })
                  }
                  className={`py-2 rounded-lg text-[11px] font-bold uppercase cursor-pointer ${settings.graphicsQuality === q.id
                      ? 'bg-red-600 text-white'
                      : 'bg-zinc-800 text-zinc-300'
                    }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-zinc-300 mb-2">Frame Rate Mode</div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { fps: 'auto' as const, label: 'AUTO (ADAPTIVE)' },
                { fps: 30 as const, label: '30 FPS (BATTERY)' },
                { fps: 60 as const, label: '60 FPS (LOCKED)' },
              ] as const).map((opt) => (
                <button
                  key={String(opt.fps)}
                  onClick={() => updateSettings({ targetFps: opt.fps })}
                  className={`py-2 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                    (settings.targetFps ?? 'auto') === opt.fps
                      ? 'bg-red-600 text-white'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
            <span>Dynamic Shadows (Lower = Faster)</span>
            <input
              type="checkbox"
              checked={settings.shadowsEnabled}
              onChange={(e) => updateSettings({ shadowsEnabled: e.target.checked })}
              className="w-4 h-4 accent-red-600"
            />
          </label>

          <div>
            <div className="text-xs text-zinc-300 mb-2">Touch Controls (Mobile / Tablet)</div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { mode: 'auto' as const, label: 'AUTO' },
                { mode: 'on' as const, label: 'ALWAYS ON' },
                { mode: 'off' as const, label: 'OFF' },
              ] as const).map((opt) => (
                <button
                  key={opt.mode}
                  onClick={() => updateSettings({ touchControls: opt.mode })}
                  className={`py-2 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                    (settings.touchControls ?? 'auto') === opt.mode
                      ? 'bg-red-600 text-white'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-zinc-300 mb-2">AI Traffic Density</div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => updateSettings({ trafficDensity: d })}
                  className={`py-2 rounded-lg text-xs font-bold uppercase cursor-pointer ${settings.trafficDensity === d
                      ? 'bg-red-600 text-white'
                      : 'bg-zinc-800 text-zinc-300'
                    }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

