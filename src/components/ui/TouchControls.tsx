import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  PackageOpen,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { telemetryRef } from '../../store/telemetry';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/audioEngine';

export function useIsTouchControlsActive(): boolean {
  const touchSetting = useGameStore((s) => s.settings.touchControls ?? 'auto');
  const [detected, setDetected] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth <= 900 ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0
    );
  });

  useEffect(() => {
    const check = () => {
      setDetected(
        window.innerWidth <= 900 ||
          'ontouchstart' in window ||
          navigator.maxTouchPoints > 0
      );
    };
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (touchSetting === 'on') return true;
  if (touchSetting === 'off') return false;
  return detected;
}

function triggerKey(code: string, type: 'keydown' | 'keyup' = 'keydown') {
  soundEngine.init();
  window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
}

interface TouchControlsProps {
  inVehicle: boolean;
  headlightsOn: boolean;
  highBeamsOn: boolean;
  trunkOpen: boolean;
  phoneOpen: boolean;
  nearGas: boolean;
  nearCarWash: boolean;
  nearAvtoservis: boolean;
  nearShowroom: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  inVehicle,
  headlightsOn,
  highBeamsOn,
  trunkOpen,
  phoneOpen,
  nearGas,
  nearCarWash,
  nearAvtoservis,
  nearShowroom,
}) => {
  const active = useIsTouchControlsActive();
  const cycleCamera = useGameStore((s) => s.cycleCamera);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const suspHeight = useGameStore(
    (s) => s.vehicleTunings[s.currentVehicleId]?.suspensionHeight ?? 0
  );

  const [pressed, setPressed] = useState({
    left: false,
    right: false,
    gas: false,
    brake: false,
    handbrake: false,
    horn: false,
  });

  // Safety cleanup on unmount or blur
  useEffect(() => {
    const resetAll = () => {
      telemetryRef.touchInput.left = false;
      telemetryRef.touchInput.right = false;
      telemetryRef.touchInput.gas = false;
      telemetryRef.touchInput.brake = false;
      telemetryRef.touchInput.handbrake = false;
      setPressed({
        left: false,
        right: false,
        gas: false,
        brake: false,
        handbrake: false,
        horn: false,
      });
    };
    window.addEventListener('blur', resetAll);
    return () => {
      window.removeEventListener('blur', resetAll);
      resetAll();
    };
  }, []);

  if (!active) return null;

  const bindDriveBtn = (key: 'left' | 'right' | 'gas' | 'brake' | 'handbrake') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      soundEngine.init();
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      telemetryRef.touchInput[key] = true;
      setPressed((p) => ({ ...p, [key]: true }));
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      telemetryRef.touchInput[key] = false;
      setPressed((p) => ({ ...p, [key]: false }));
    },
    onPointerCancel: (e: React.PointerEvent) => {
      e.stopPropagation();
      telemetryRef.touchInput[key] = false;
      setPressed((p) => ({ ...p, [key]: false }));
    },
  });

  const isLowPnevma = suspHeight < -0.04;

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-end pb-[max(0.75rem,env(safe-area-inset-bottom))] px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
      {/* Quick-Action Touch Pills (Right Side) */}
      <div className="pointer-events-auto self-end mb-3 flex flex-wrap justify-end gap-1.5 max-w-[260px] sm:max-w-xs">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            soundEngine.init();
            cycleCamera();
          }}
          className="touch-none bg-[#0d0e12]/80 active:bg-red-600 backdrop-blur-md border border-white/15 px-2.5 py-1.5 rounded-xl text-[10px] font-bold text-white flex items-center gap-1 shadow-lg"
        >
          <Camera className="w-3.5 h-3.5 text-red-400" /> CAM
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerKey('KeyT');
          }}
          className={`touch-none backdrop-blur-md border px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 shadow-lg ${
            trunkOpen
              ? 'bg-amber-600/90 border-amber-400 text-white'
              : 'bg-[#0d0e12]/80 border-white/15 text-zinc-200'
          }`}
        >
          <PackageOpen className="w-3.5 h-3.5" /> BAGAJ
        </button>

        {currentVehicleId === 'chevrolet_malibu_2_xl' && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerKey('KeyP');
            }}
            className={`touch-none backdrop-blur-md border px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 shadow-lg ${
              isLowPnevma
                ? 'bg-sky-600/90 border-sky-400 text-white'
                : 'bg-[#0d0e12]/80 border-white/15 text-zinc-200'
            }`}
          >
            {isLowPnevma ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            PNEVMA
          </button>
        )}

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerKey('KeyF');
          }}
          className={`touch-none backdrop-blur-md border px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 shadow-lg ${
            headlightsOn
              ? highBeamsOn
                ? 'bg-sky-600/90 border-sky-400 text-white'
                : 'bg-emerald-600/90 border-emerald-400 text-white'
              : 'bg-[#0d0e12]/80 border-white/15 text-zinc-200'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5" /> LIGHTS
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPressed((p) => ({ ...p, horn: true }));
            triggerKey('KeyH', 'keydown');
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            setPressed((p) => ({ ...p, horn: false }));
            triggerKey('KeyH', 'keyup');
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            setPressed((p) => ({ ...p, horn: false }));
            triggerKey('KeyH', 'keyup');
          }}
          className={`touch-none backdrop-blur-md border px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 shadow-lg ${
            pressed.horn
              ? 'bg-red-600 border-red-400 text-white'
              : 'bg-[#0d0e12]/80 border-white/15 text-zinc-200'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" /> HORN
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerKey('KeyM');
          }}
          className={`touch-none backdrop-blur-md border px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 shadow-lg ${
            phoneOpen
              ? 'bg-sky-600/90 border-sky-400 text-white'
              : 'bg-[#0d0e12]/80 border-white/15 text-zinc-200'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" /> PHONE
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            triggerKey('KeyE');
          }}
          className="touch-none bg-[#0d0e12]/80 active:bg-emerald-600 backdrop-blur-md border border-white/15 px-2.5 py-1.5 rounded-xl text-[10px] font-bold text-zinc-200 shadow-lg"
        >
          {nearShowroom ? 'INSPECT' : nearAvtoservis ? 'REPAIR' : inVehicle ? 'EXIT' : 'ENTER'}
        </button>

        {(nearGas || nearCarWash) && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerKey('KeyR');
            }}
            className="touch-none bg-emerald-600/90 active:bg-emerald-500 backdrop-blur-md border border-emerald-400 px-3 py-1.5 rounded-xl text-[10px] font-black text-white shadow-lg animate-pulse"
          >
            {nearGas ? 'REFUEL' : 'WASH'}
          </button>
        )}
      </div>

      {/* Bottom Controls Row: Steering Left + Pedals Right */}
      <div className="flex items-end justify-between w-full">
        {/* Bottom-Left: Steering Buttons */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            aria-label="Steer Left"
            {...bindDriveBtn('left')}
            className={`touch-none w-16 h-16 sm:w-20 sm:h-20 rounded-2xl backdrop-blur-md border-2 flex items-center justify-center transition-transform shadow-2xl ${
              pressed.left
                ? 'bg-red-600/80 border-red-400 text-white scale-95'
                : 'bg-[#0d0e12]/70 border-white/20 text-white/90'
            }`}
          >
            <ArrowLeft className="w-8 h-8 sm:w-9 sm:h-9" />
          </button>

          <button
            type="button"
            aria-label="Steer Right"
            {...bindDriveBtn('right')}
            className={`touch-none w-16 h-16 sm:w-20 sm:h-20 rounded-2xl backdrop-blur-md border-2 flex items-center justify-center transition-transform shadow-2xl ${
              pressed.right
                ? 'bg-red-600/80 border-red-400 text-white scale-95'
                : 'bg-[#0d0e12]/70 border-white/20 text-white/90'
            }`}
          >
            <ArrowRight className="w-8 h-8 sm:w-9 sm:h-9" />
          </button>
        </div>

        {/* Bottom-Right: Handbrake + Brake/Reverse + Gas */}
        <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              aria-label="Handbrake"
              {...bindDriveBtn('handbrake')}
              className={`touch-none w-14 h-10 sm:w-16 sm:h-11 rounded-xl backdrop-blur-md border-2 font-display text-[11px] font-black tracking-wider flex items-center justify-center transition-transform shadow-xl ${
                pressed.handbrake
                  ? 'bg-amber-500 border-amber-300 text-black scale-95'
                  : 'bg-[#0d0e12]/75 border-amber-500/50 text-amber-400'
              }`}
            >
              {inVehicle ? 'P · DRIFT' : 'JUMP'}
            </button>

            <button
              type="button"
              aria-label="Brake or Reverse"
              {...bindDriveBtn('brake')}
              className={`touch-none w-16 h-16 sm:w-20 sm:h-20 rounded-2xl backdrop-blur-md border-2 flex flex-col items-center justify-center transition-transform shadow-2xl ${
                pressed.brake
                  ? 'bg-red-600/85 border-red-400 text-white scale-95'
                  : 'bg-[#0d0e12]/70 border-white/20 text-red-400'
              }`}
            >
              <ArrowDown className="w-7 h-7 sm:w-8 sm:h-8" />
              <span className="text-[9px] font-black tracking-widest">BRAKE</span>
            </button>
          </div>

          <button
            type="button"
            aria-label="Gas / Accelerate"
            {...bindDriveBtn('gas')}
            className={`touch-none w-18 h-24 sm:w-22 sm:h-28 rounded-2xl backdrop-blur-md border-2 flex flex-col items-center justify-center gap-1 transition-transform shadow-2xl ${
              pressed.gas
                ? 'bg-emerald-600/90 border-emerald-400 text-white scale-95'
                : 'bg-[#0d0e12]/70 border-emerald-500/45 text-emerald-400'
            }`}
          >
            <ArrowUp className="w-8 h-8 sm:w-9 sm:h-9" />
            <span className="text-[10px] font-black tracking-widest">GAS</span>
          </button>
        </div>
      </div>
    </div>
  );
};
