import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, GripHorizontal } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { DEFAULT_TUNING, getVehicleSpec } from '../../data/vehicles';
import { playPnevmaSound } from '../../utils/pnevmaAudio';

type CornerKey = 'flSusp' | 'frSusp' | 'rlSusp' | 'rrSusp';

interface SwitchDef {
  id: string;
  label: string;
  corners: CornerKey[];
}

const SWITCHES: SwitchDef[] = [
  // ROW 1
  { id: 'fl', label: 'FL', corners: ['flSusp'] },
  { id: 'front', label: 'FRONT', corners: ['flSusp', 'frSusp'] },
  { id: 'fr', label: 'FR', corners: ['frSusp'] },
  // ROW 2
  { id: 'left', label: 'LEFT', corners: ['flSusp', 'rlSusp'] },
  { id: 'all', label: 'ALL', corners: ['flSusp', 'frSusp', 'rlSusp', 'rrSusp'] },
  { id: 'right', label: 'RIGHT', corners: ['frSusp', 'rrSusp'] },
  // ROW 3
  { id: 'rl', label: 'RL', corners: ['rlSusp'] },
  { id: 'rear', label: 'REAR', corners: ['rlSusp', 'rrSusp'] },
  { id: 'rr', label: 'RR', corners: ['rrSusp'] },
];

export const AirSuspensionRemote: React.FC = () => {
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const vehicleTunings = useGameStore((s) => s.vehicleTunings);
  const updateTuning = useGameStore((s) => s.updateTuning);

  const spec = getVehicleSpec(currentVehicleId);
  const tuning =
    vehicleTunings[currentVehicleId] || DEFAULT_TUNING('01 A 777 UZ', spec.defaultColor);

  const [minimized, setMinimized] = useState(false);
  const [activeSwitch, setActiveSwitch] = useState<{ id: string; dir: 1 | -1 } | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );
  const remoteRef = useRef<HTMLDivElement>(null);

  // Continuous smooth pneumatic raise/lower while switch is held
  useEffect(() => {
    if (!activeSwitch) return;
    let rafId = 0;
    let lastTime = performance.now();

    if (activeSwitch.dir === 1) playPnevmaSound('up', 250);
    else playPnevmaSound('down', 250);

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const sw = SWITCHES.find((s) => s.id === activeSwitch.id);
      if (sw) {
        const state = useGameStore.getState();
        const curTuning =
          state.vehicleTunings[state.currentVehicleId] ||
          DEFAULT_TUNING('01 A 777 UZ', spec.defaultColor);

        const nextValues: Record<CornerKey, number> = {
          flSusp: curTuning.flSusp ?? curTuning.frontSuspensionHeight ?? curTuning.suspensionHeight ?? 0,
          frSusp: curTuning.frSusp ?? curTuning.frontSuspensionHeight ?? curTuning.suspensionHeight ?? 0,
          rlSusp: curTuning.rlSusp ?? curTuning.rearSuspensionHeight ?? curTuning.suspensionHeight ?? 0,
          rrSusp: curTuning.rrSusp ?? curTuning.rearSuspensionHeight ?? curTuning.suspensionHeight ?? 0,
        };

        const delta = activeSwitch.dir * 0.16 * dt;
        for (const c of sw.corners) {
          nextValues[c] = Math.max(-0.11, Math.min(0.15, Number((nextValues[c] + delta).toFixed(4))));
        }

        const frontAvg = (nextValues.flSusp + nextValues.frSusp) * 0.5;
        const rearAvg = (nextValues.rlSusp + nextValues.rrSusp) * 0.5;
        const totalAvg = (frontAvg + rearAvg) * 0.5;

        updateTuning(state.currentVehicleId, {
          ...nextValues,
          frontSuspensionHeight: frontAvg,
          rearSuspensionHeight: rearAvg,
          suspensionHeight: totalAvg,
        });
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeSwitch, spec.defaultColor, updateTuning]);

  // Global release guard so rocker never sticks
  useEffect(() => {
    const release = () => {
      setActiveSwitch(null);
      dragRef.current = null;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 190, dragRef.current.origX + (e.clientX - dragRef.current.startX))),
        y: Math.max(8, Math.min(window.innerHeight - 80, dragRef.current.origY + (e.clientY - dragRef.current.startY))),
      });
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  if (spec.id === 'byd_han') return null;

  const fl = Math.round((tuning.flSusp ?? tuning.frontSuspensionHeight ?? 0) * 100);
  const fr = Math.round((tuning.frSusp ?? tuning.frontSuspensionHeight ?? 0) * 100);
  const rl = Math.round((tuning.rlSusp ?? tuning.rearSuspensionHeight ?? 0) * 100);
  const rr = Math.round((tuning.rrSusp ?? tuning.rearSuspensionHeight ?? 0) * 100);

  const stylePos: React.CSSProperties = pos
    ? { position: 'fixed', left: pos.x, top: pos.y }
    : {};

  if (minimized) {
    return (
      <div style={stylePos} className="pointer-events-auto">
        <button
          onClick={() => setMinimized(false)}
          className="bg-[#141519]/95 hover:bg-zinc-800 border border-white/15 px-3 py-1.5 rounded-lg shadow-xl flex items-center gap-2 text-[11px] font-display font-bold text-white cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          PNEVMA 9-CH
          <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={remoteRef}
      style={stylePos}
      className="pointer-events-auto select-none touch-none"
    >
      {/* Tapered Matte-Black Plastic Remote Housing */}
      <div className="relative w-[172px] flex flex-col items-center drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)]">
        {/* Top Cable Strain Relief + Tapered Neck */}
        <div
          onPointerDown={(e) => {
            const rect = remoteRef.current?.getBoundingClientRect();
            if (!rect) return;
            dragRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              origX: rect.left,
              origY: rect.top,
            };
          }}
          title="Drag to move remote"
          className="w-[108px] h-7 bg-gradient-to-b from-[#232429] to-[#17181c] border-t border-x border-white/15 rounded-t-2xl flex items-center justify-between px-2.5 cursor-grab active:cursor-grabbing"
        >
          <GripHorizontal className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-[8px] font-display font-bold tracking-widest text-zinc-400">
            AVS-9
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMinimized(true);
            }}
            className="text-zinc-400 hover:text-white cursor-pointer"
            title="Minimize"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Main Rectangular Textured Black Plastic Body */}
        <div className="w-full bg-gradient-to-b from-[#1a1b20] via-[#131418] to-[#0d0e11] border border-white/15 rounded-xl p-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
          {/* Active Movement LED & Corner Readout */}
          <div className="flex items-center justify-between mb-2 px-1 text-[8px] font-mono text-zinc-400">
            <span>FL:{fl}</span>
            <span
              className={`w-1.5 h-1.5 rounded-full transition ${
                activeSwitch ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-zinc-700'
              }`}
            />
            <span>FR:{fr}</span>
          </div>

          {/* 3x3 Grid of Physical Rocker Switches */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#09090b] p-1.5 rounded-lg border border-white/5 shadow-inner">
            {SWITCHES.map((sw) => {
              const isUp = activeSwitch?.id === sw.id && activeSwitch.dir === 1;
              const isDown = activeSwitch?.id === sw.id && activeSwitch.dir === -1;
              const isActive = isUp || isDown;

              return (
                <div
                  key={sw.id}
                  className={`relative h-[58px] rounded-[5px] border transition-all flex flex-col items-center justify-between overflow-hidden ${
                    isActive
                      ? 'border-red-500/80 shadow-[0_0_10px_rgba(220,38,38,0.35)]'
                      : 'border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)]'
                  }`}
                  style={{
                    background: isUp
                      ? 'linear-gradient(180deg, #101114 0%, #272830 100%)'
                      : isDown
                        ? 'linear-gradient(180deg, #272830 0%, #101114 100%)'
                        : 'linear-gradient(180deg, #1f2026 0%, #16171b 50%, #1d1e24 100%)',
                    transform: isUp
                      ? 'perspective(120px) rotateX(14deg)'
                      : isDown
                        ? 'perspective(120px) rotateX(-14deg)'
                        : 'none',
                  }}
                >
                  {/* Top Half: ▲ RAISE */}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveSwitch({ id: sw.id, dir: 1 });
                    }}
                    className="w-full flex-1 flex items-center justify-center pt-1 hover:bg-white/5 active:bg-red-600/20 cursor-pointer"
                    title={`Raise ${sw.label}`}
                  >
                    <span
                      className={`text-[9px] leading-none ${
                        isUp ? 'text-red-400' : 'text-white'
                      }`}
                    >
                      ▲
                    </span>
                  </button>

                  {/* Center Neutral Indicator O */}
                  <div className="pointer-events-none flex flex-col items-center justify-center my-0.5">
                    <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-white/85 flex items-center justify-center" />
                    <span className="text-[6.5px] font-bold tracking-tight text-zinc-400 mt-0.5">
                      {sw.label}
                    </span>
                  </div>

                  {/* Bottom Half: ▼ LOWER */}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveSwitch({ id: sw.id, dir: -1 });
                    }}
                    className="w-full flex-1 flex items-center justify-center pb-1 hover:bg-white/5 active:bg-red-600/20 cursor-pointer"
                    title={`Lower ${sw.label}`}
                  >
                    <span
                      className={`text-[9px] leading-none ${
                        isDown ? 'text-red-400' : 'text-white'
                      }`}
                    >
                      ▼
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-2 px-1 text-[8px] font-mono text-zinc-400">
            <span>RL:{rl}</span>
            <span className="text-zinc-500">HOLD ▲/▼</span>
            <span>RR:{rr}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

