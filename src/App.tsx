import React, { useEffect, useState } from 'react';
import { useGameStore } from './store/useGameStore';
import { GameCanvas } from './components/GameCanvas';
import { ShowroomScene } from './components/garage/ShowroomScene';
import { MainMenu } from './components/ui/MainMenu';
import { GarageAndDealership } from './components/ui/GarageAndDealership';
import { TuningPanel } from './components/ui/TuningPanel';
import { CharacterWardrobe } from './components/ui/CharacterWardrobe';
import { ProfileScreen, SettingsScreen } from './components/ui/ProfileAndSettings';
import { GameplayHUD } from './components/ui/GameplayHUD';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const notifications = useGameStore((s) => s.notifications);
  const [previewVehicleId, setPreviewVehicleId] = useState(currentVehicleId);
  const [canvasReady, setCanvasReady] = useState(true);

  useEffect(() => {
    setPreviewVehicleId(currentVehicleId);
  }, [currentVehicleId, screen]);

  // Brief 1-frame yield when switching between Showroom and Driving WebGL contexts
  useEffect(() => {
    setCanvasReady(false);
    const id = requestAnimationFrame(() => setCanvasReady(true));
    return () => cancelAnimationFrame(id);
  }, [screen === 'playing']);

  const isShowroom =
    screen === 'menu' ||
    screen === 'garage' ||
    screen === 'dealership' ||
    screen === 'tuning' ||
    screen === 'character';

  return (
    <div className="relative w-screen h-screen bg-[#09090b] text-white overflow-hidden">
      {screen === 'playing' && (
        <>
          {canvasReady && <GameCanvas />}
          <GameplayHUD />
        </>
      )}

      {isShowroom && canvasReady && (
        <ShowroomScene
          previewVehicleId={
            screen === 'garage' || screen === 'dealership' ? previewVehicleId : currentVehicleId
          }
          showCharacter={screen === 'character'}
        />
      )}

      {screen === 'menu' && <MainMenu />}
      {(screen === 'garage' || screen === 'dealership') && (
        <GarageAndDealership
          mode={screen}
          previewVehicleId={previewVehicleId}
          setPreviewVehicleId={setPreviewVehicleId}
        />
      )}
      {screen === 'tuning' && <TuningPanel />}
      {screen === 'character' && <CharacterWardrobe />}
      {screen === 'profile' && <ProfileScreen />}
      {screen === 'settings' && <SettingsScreen />}

      {/* Non-playing global toasts */}
      {screen !== 'playing' && notifications.length > 0 && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`px-4 py-2.5 rounded-lg border backdrop-blur-md shadow-2xl text-xs ${
                n.type === 'success'
                  ? 'bg-emerald-950/90 border-emerald-500 text-white'
                  : n.type === 'warning'
                    ? 'bg-amber-950/90 border-amber-500 text-white'
                    : 'bg-[#0d0e12]/95 border-white/15 text-white'
              }`}
            >
              <div className="font-display font-bold">{n.title}</div>
              <div className="text-zinc-300 mt-0.5">{n.message}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;

