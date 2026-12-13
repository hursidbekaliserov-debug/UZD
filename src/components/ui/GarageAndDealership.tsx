import React, { useState } from 'react';
import { ArrowLeft, Check, ShoppingBag, Wrench } from 'lucide-react';
import { VEHICLES } from '../../data/vehicles';
import { useGameStore } from '../../store/useGameStore';
import { BrandLogoSVG } from './BrandLogoSVG';

interface GarageAndDealershipProps {
  mode: 'garage' | 'dealership';
  previewVehicleId: string;
  setPreviewVehicleId: (id: string) => void;
}

export const GarageAndDealership: React.FC<GarageAndDealershipProps> = ({
  mode,
  previewVehicleId,
  setPreviewVehicleId,
}) => {
  const setScreen = useGameStore((s) => s.setScreen);
  const ownedVehicles = useGameStore((s) => s.ownedVehicles);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const selectVehicle = useGameStore((s) => s.selectVehicle);
  const buyVehicle = useGameStore((s) => s.buyVehicle);
  const money = useGameStore((s) => s.money);

  const [brandFilter, setBrandFilter] = useState<'ALL' | 'Chevrolet' | 'BYD' | 'Global'>('ALL');

  const list = VEHICLES.filter((v) => {
    if (mode === 'garage' && !ownedVehicles.includes(v.id)) return false;
    if (brandFilter === 'Chevrolet' && v.brand !== 'Chevrolet') return false;
    if (brandFilter === 'BYD' && v.brand !== 'BYD') return false;
    if (brandFilter === 'Global' && (v.brand === 'Chevrolet' || v.brand === 'BYD')) return false;
    return true;
  });

  const selectedSpec = VEHICLES.find((v) => v.id === previewVehicleId) || VEHICLES[0];
  const isOwned = ownedVehicles.includes(selectedSpec.id);
  const isActive = currentVehicleId === selectedSpec.id;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
      {/* Header */}
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen('menu')}
            className="bg-[#0d0e12]/90 hover:bg-zinc-800 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-2 text-xs font-bold tracking-wider cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-red-500" /> BACK
          </button>
          <div className="bg-[#0d0e12]/90 border border-white/10 border-l-4 border-l-red-600 px-5 py-2.5 rounded-lg">
            <h1 className="font-display text-lg font-bold tracking-wider">
              {mode === 'garage' ? 'MY GARAGE' : 'SERGELI CAR DEALERSHIP'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {mode === 'dealership' && (
            <button
              onClick={() => {
                const st = useGameStore.getState();
                st.startMode('free_drive');
                st.requestSpawn([-230, 0.5, 256], Math.PI);
              }}
              className="bg-red-600 hover:bg-red-500 text-white px-4 py-2.5 rounded-lg text-xs font-display font-bold tracking-wider cursor-pointer"
            >
              WALK INSIDE AVTOSALON
            </button>
          )}
          <div className="bg-[#0d0e12]/90 border border-white/10 px-4 py-2.5 rounded-lg font-display font-bold text-emerald-400">
            ${money.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Bottom & Side Panels */}
      <div className="flex flex-col lg:flex-row items-end justify-between gap-4 pointer-events-auto">
        {/* Vehicle List */}
        <div className="bg-[#0d0e12]/92 backdrop-blur-md border border-white/10 rounded-xl p-4 w-full lg:w-[440px] max-h-[55vh] flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            {(['ALL', 'Chevrolet', 'BYD', 'Global'] as const).map((b) => (
              <button
                key={b}
                onClick={() => setBrandFilter(b)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  brandFilter === b
                    ? 'bg-red-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="overflow-y-auto space-y-2 pr-1">
            {list.map((v) => {
              const owned = ownedVehicles.includes(v.id);
              const selected = previewVehicleId === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setPreviewVehicleId(v.id)}
                  className={`w-full text-left p-3 rounded-lg border transition flex items-center justify-between cursor-pointer ${
                    selected
                      ? 'bg-zinc-800/90 border-red-600'
                      : 'bg-[#15161c] border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-zinc-900/90 border border-white/10 flex items-center justify-center shrink-0">
                      <BrandLogoSVG brand={v.brand} className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-zinc-400">
                        {v.brand} •{' '}
                        <span
                          className={
                            v.powertrain === 'ELECTRIC'
                              ? 'text-sky-400 font-bold'
                              : v.powertrain === 'HYBRID'
                                ? 'text-emerald-400 font-bold'
                                : 'text-zinc-300 font-bold'
                          }
                        >
                          {v.powertrain}
                        </span>
                      </div>
                      <div className="font-display font-bold text-sm text-white">{v.name}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    {owned ? (
                      <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                        {currentVehicleId === v.id ? 'ACTIVE' : 'OWNED'}
                      </span>
                    ) : (
                      <span className="font-display text-xs font-bold text-amber-400">
                        ${v.price.toLocaleString()}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Vehicle Details & Action */}
        <div className="bg-[#0d0e12]/92 backdrop-blur-md border border-white/10 rounded-xl p-5 w-full lg:w-96">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-widest text-red-500">
              {selectedSpec.brand} • {selectedSpec.powertrain}
            </div>
            <BrandLogoSVG brand={selectedSpec.brand} className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">{selectedSpec.name}</h2>
          <p className="text-xs text-zinc-400 mt-1.5">{selectedSpec.description}</p>

          <div className="grid grid-cols-3 gap-2 my-4 py-3 border-y border-white/10 text-center">
            <div>
              <div className="text-[10px] text-zinc-500">POWER</div>
              <div className="font-bold text-sm">{selectedSpec.maxPowerHp} HP</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500">TOP SPEED</div>
              <div className="font-bold text-sm">{selectedSpec.maxSpeedKmh} km/h</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500">MASS</div>
              <div className="font-bold text-sm">{selectedSpec.mass} kg</div>
            </div>
          </div>

          <div className="flex gap-2">
            {isOwned ? (
              <>
                <button
                  onClick={() => selectVehicle(selectedSpec.id)}
                  className={`flex-1 py-3 rounded-lg font-display font-bold text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white'
                      : 'bg-red-600 hover:bg-red-500 text-white'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  {isActive ? 'SELECTED' : 'DRIVE THIS CAR'}
                </button>
                <button
                  onClick={() => {
                    selectVehicle(selectedSpec.id);
                    setScreen('tuning');
                  }}
                  className="px-4 py-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Wrench className="w-4 h-4 text-red-500" /> TUNE
                </button>
              </>
            ) : (
              <button
                onClick={() => buyVehicle(selectedSpec.id)}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg font-display font-bold text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                BUY FOR ${selectedSpec.price.toLocaleString()}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

