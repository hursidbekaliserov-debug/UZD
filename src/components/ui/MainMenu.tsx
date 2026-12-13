import React, { useState } from 'react';
import {
  Car,
  Compass,
  Flag,
  Flame,
  Gauge,
  ParkingSquare,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Trophy,
  User,
  Wrench,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getVehicleSpec } from '../../data/vehicles';
import { CAREER_MISSIONS, PARKING_MISSIONS } from '../../data/worldData';
import { GameMode } from '../../types/game';

export const MainMenu: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const startMode = useGameStore((s) => s.startMode);
  const money = useGameStore((s) => s.money);
  const level = useGameStore((s) => s.level);
  const username = useGameStore((s) => s.username);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const [showModeModal, setShowModeModal] = useState(false);

  const spec = getVehicleSpec(currentVehicleId);

  const modes: {
    id: GameMode;
    title: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'free_drive',
      title: 'FREE DRIVE',
      desc: 'Explore Tashkent freely with AI traffic, day/night cycle, gas stations & YPX patrols.',
      icon: <Car className="w-6 h-6" />,
      accent: 'border-red-600',
    },
    {
      id: 'parking',
      title: 'PARKING MISSIONS',
      desc: 'Precision valet & tight parking challenges across Tashkent City, Next Mall & Sergeli.',
      icon: <ParkingSquare className="w-6 h-6" />,
      accent: 'border-sky-500',
    },
    {
      id: 'drift',
      title: 'DRIFT MODE',
      desc: 'Chain high-angle slides using handbrake & throttle to beat the Tashkent Drift target.',
      icon: <Flame className="w-6 h-6" />,
      accent: 'border-amber-500',
    },
    {
      id: 'career',
      title: 'CAREER MODE',
      desc: 'Timed executive transfers & mountain ascents to earn big cash and XP rewards.',
      icon: <Flag className="w-6 h-6" />,
      accent: 'border-emerald-500',
    },
    {
      id: 'exploration',
      title: 'CITY EXPLORATION',
      desc: 'Discover 7 iconic Uzbekistan landmarks from Chorsu Dome to Chimgan Overlook.',
      icon: <Compass className="w-6 h-6" />,
      accent: 'border-purple-500',
    },
  ];

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:p-10 overflow-y-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 pointer-events-auto">
        <div className="bg-[#0d0e12]/90 backdrop-blur-md border border-white/10 border-l-4 border-l-red-600 px-5 py-3 rounded-lg shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="font-display text-2xl md:text-3xl font-black tracking-widest text-white">
              UZ<span className="text-red-600">DRIVE</span>
            </span>
            <span className="hidden sm:inline-block h-5 w-px bg-white/15" />
            <span className="hidden sm:inline-block text-xs font-semibold tracking-[0.25em] text-zinc-400 uppercase">
              Streets of Uzbekistan
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#0d0e12]/90 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                LVL {level} • {username}
              </div>
              <div className="font-display text-base font-bold text-emerald-400">
                ${money.toLocaleString()}
              </div>
            </div>
            <button
              onClick={() => setScreen('profile')}
              className="w-10 h-10 rounded-lg bg-zinc-800 hover:bg-red-600 transition flex items-center justify-center border border-white/10 cursor-pointer"
              title="Profile"
            >
              <User className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Left Main Navigation */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 pointer-events-auto">
        <div className="w-full max-w-xs flex flex-col gap-2.5">
          <button
            onClick={() => setShowModeModal(true)}
            className="group relative overflow-hidden bg-red-600 hover:bg-red-500 text-white font-display font-bold tracking-widest text-lg px-6 py-4 rounded-lg shadow-[0_0_30px_rgba(220,38,38,0.45)] transition-all flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Play className="w-5 h-5 fill-white" />
              PLAY
            </span>
            <span className="text-xs font-sans font-semibold bg-black/25 px-2.5 py-1 rounded">
              5 MODES
            </span>
          </button>

          {[
            { label: 'GARAGE', screen: 'garage' as const, icon: <Car className="w-4 h-4" /> },
            { label: 'CAR DEALERSHIP', screen: 'dealership' as const, icon: <ShoppingBag className="w-4 h-4" /> },
            { label: 'TUNING', screen: 'tuning' as const, icon: <Wrench className="w-4 h-4" /> },
            { label: 'CHARACTER', screen: 'character' as const, icon: <Sparkles className="w-4 h-4" /> },
            { label: 'PROFILE', screen: 'profile' as const, icon: <Trophy className="w-4 h-4" /> },
            { label: 'SETTINGS', screen: 'settings' as const, icon: <Settings className="w-4 h-4" /> },
          ].map((item) => (
            <button
              key={item.screen}
              onClick={() => setScreen(item.screen)}
              className="bg-[#0d0e12]/90 hover:bg-zinc-800/95 backdrop-blur-md border border-white/10 hover:border-red-600/70 text-zinc-100 font-semibold tracking-wider text-sm px-5 py-3 rounded-lg transition-all flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <span className="text-red-500">{item.icon}</span>
                {item.label}
              </span>
              <span className="text-zinc-500 text-xs">→</span>
            </button>
          ))}
        </div>

        {/* Bottom-Right Selected Vehicle Card */}
        <div className="bg-[#0d0e12]/90 backdrop-blur-md border border-white/10 p-5 rounded-xl max-w-sm w-full">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-red-500">
              Active Vehicle
            </span>
            <span className="text-xs text-zinc-400 uppercase">{spec.category.replace('_', ' ')}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            {spec.brand} {spec.name}
          </h2>
          <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{spec.description}</p>
          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/10 text-center">
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Power</div>
              <div className="text-sm font-bold text-white">{spec.maxPowerHp} HP</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Top Speed</div>
              <div className="text-sm font-bold text-white">{spec.maxSpeedKmh} km/h</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Drivetrain</div>
              <div className="text-sm font-bold text-white">{spec.isEV ? 'EV' : `${spec.gears}-SPD`}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Selection Modal */}
      {showModeModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 pointer-events-auto">
          <div className="bg-[#101116] border border-white/15 rounded-2xl max-w-3xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                  <Gauge className="w-6 h-6 text-red-500" /> SELECT GAME MODE
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Driving {spec.brand} {spec.name} across Tashkent, Uzbekistan
                </p>
              </div>
              <button
                onClick={() => setShowModeModal(false)}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                CLOSE
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {modes.map((m) => (
                <div
                  key={m.id}
                  className={`bg-[#17181f] border border-white/10 border-l-4 ${m.accent} rounded-xl p-4 flex flex-col justify-between gap-3`}
                >
                  <div>
                    <div className="flex items-center gap-2.5 text-white font-display font-bold text-base">
                      <span className="text-red-500">{m.icon}</span>
                      {m.title}
                    </div>
                    <p className="text-xs text-zinc-400 mt-1.5">{m.desc}</p>
                  </div>

                  {m.id === 'parking' ? (
                    <div className="flex flex-wrap gap-1.5">
                      {PARKING_MISSIONS.map((pm, idx) => (
                        <button
                          key={pm.id}
                          onClick={() => {
                            setShowModeModal(false);
                            startMode('parking', idx);
                          }}
                          className="text-[11px] bg-zinc-800 hover:bg-red-600 text-white px-2.5 py-1.5 rounded font-semibold transition cursor-pointer"
                        >
                          Mission {idx + 1}
                        </button>
                      ))}
                    </div>
                  ) : m.id === 'career' ? (
                    <div className="flex flex-wrap gap-1.5">
                      {CAREER_MISSIONS.map((cm, idx) => (
                        <button
                          key={cm.id}
                          onClick={() => {
                            setShowModeModal(false);
                            startMode('career', idx);
                          }}
                          className="text-[11px] bg-zinc-800 hover:bg-red-600 text-white px-2.5 py-1.5 rounded font-semibold transition cursor-pointer"
                        >
                          Contract {idx + 1}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setShowModeModal(false);
                        startMode(m.id, 0);
                      }}
                      className="w-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold py-2 rounded-lg tracking-wider transition cursor-pointer"
                    >
                      LAUNCH {m.title}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

