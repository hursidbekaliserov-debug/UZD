import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Smartphone, Volume2, VolumeX, X } from 'lucide-react';
import { extractYouTubeId, useMediaStore, YOUTUBE_PRESETS } from '../../store/useMediaStore';
import { useGameStore } from '../../store/useGameStore';
import { subBassAudio } from '../../utils/subBassAudio';

export const SmartphonePlayer: React.FC<{
  distanceToCar?: number;
  inVehicle?: boolean;
}> = ({ distanceToCar = 0, inVehicle = true }) => {
  const phoneOpen = useMediaStore((s) => s.phoneOpen);
  const setPhoneOpen = useMediaStore((s) => s.setPhoneOpen);
  const videoId = useMediaStore((s) => s.videoId);
  const trackTitle = useMediaStore((s) => s.trackTitle);
  const isPlaying = useMediaStore((s) => s.isPlaying);
  const volume = useMediaStore((s) => s.volume);
  const bassGain = useMediaStore((s) => s.bassGain);
  const muted = useMediaStore((s) => s.muted);
  const setTrack = useMediaStore((s) => s.setTrack);
  const togglePlaying = useMediaStore((s) => s.togglePlaying);
  const adjustVolume = useMediaStore((s) => s.adjustVolume);
  const setBassGain = useMediaStore((s) => s.setBassGain);
  const toggleMuted = useMediaStore((s) => s.toggleMuted);

  const currentVehicleId = useGameStore((s) => s.currentVehicleId);
  const kalonkaSetup = useGameStore((s) => s.vehicleTunings[currentVehicleId]?.kalonkaSetup || 'none');

  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const subBoost = kalonkaSetup === 'kicker_dual15' ? 1.45 : kalonkaSetup === 'oval_12' ? 1.22 : 1.0;
  const distAtten = inVehicle ? 1 : Math.max(0.15, 1 - distanceToCar / 35);
  const effectiveVolume = muted ? 0 : Math.min(100, Math.round(volume * subBoost * distAtten));

  useEffect(() => {
    const active = isPlaying && !muted && kalonkaSetup !== 'none';
    subBassAudio.update(active, bassGain * distAtten, kalonkaSetup === 'kicker_dual15');
  }, [isPlaying, muted, kalonkaSetup, bassGain, distAtten]);

  // Sync YouTube IFrame Player API volume & play/pause cleanly
  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      JSON.stringify({ event: 'command', func: 'setVolume', args: [effectiveVolume] }),
      '*'
    );
    win.postMessage(
      JSON.stringify({
        event: 'command',
        func: isPlaying ? 'playVideo' : 'pauseVideo',
        args: [],
      }),
      '*'
    );
  }, [effectiveVolume, isPlaying]);

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(urlInput);
    if (!id) {
      setUrlError('Paste a valid YouTube link (youtube.com/watch?v=... or youtu.be/...)');
      return;
    }
    setUrlError('');
    setTrack(id, 'Custom YouTube');
    setUrlInput('');
  };

  if (!phoneOpen && !isPlaying) return null;

  return (
    <>
      {/* Hidden/Visible Single Synced YouTube Player inside Smartphone Frame */}
      <div
        className={`fixed left-4 md:left-6 bottom-20 z-40 transition-all duration-200 pointer-events-auto ${
          phoneOpen ? 'opacity-100 scale-100' : 'opacity-0 pointer-events-none scale-90 w-0 h-0 overflow-hidden'
        }`}
      >
        <div className="w-[260px] rounded-[26px] bg-[#0b0c10] border-2 border-zinc-700/80 shadow-[0_24px_60px_rgba(0,0,0,0.9)] overflow-hidden">
          {/* Phone Notch Header */}
          <div className="bg-[#12141b] px-4 py-2.5 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-sky-400" />
              <span className="font-display text-[11px] font-bold text-white">UZDRIVE PHONE</span>
            </div>
            <button
              onClick={() => setPhoneOpen(false)}
              className="p-1 rounded-full bg-zinc-800 hover:bg-red-600 text-zinc-300 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Live YouTube Video Embed */}
          <div className="relative w-full aspect-video bg-black">
            {isPlaying ? (
              <iframe
                ref={iframeRef}
                className="w-full h-full"
                src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1`}
                title="YouTube Media Player"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 text-xs gap-1">
                <Music className="w-6 h-6 text-red-500" />
                <span>PAUSED • {trackTitle}</span>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="p-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={togglePlaying}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'PAUSE' : 'PLAY'}
              </button>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => adjustVolume(-15)}
                  className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-bold cursor-pointer"
                >
                  -
                </button>
                <button
                  onClick={toggleMuted}
                  className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-sky-400 cursor-pointer"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => adjustVolume(15)}
                  className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>
                OUT: <strong className="text-sky-400">{effectiveVolume}%</strong>
              </span>
              {!inVehicle && <span className="text-amber-400">Car Audio ({Math.round(distAtten * 100)}%)</span>}
            </div>

            {kalonkaSetup !== 'none' && (
              <div className="bg-zinc-900/90 border border-red-500/30 rounded-lg p-2 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-red-400">SAMBOOFER GAIN / BASS BOOST</span>
                  <span className="text-white">{bassGain}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={bassGain}
                  onChange={(e) => setBassGain(parseInt(e.target.value, 10))}
                  className="w-full accent-red-600 cursor-pointer"
                />
                {bassGain >= 80 && (
                  <div className="text-[9px] font-bold text-amber-400 animate-pulse">
                    MAX BASS SHAKE ACTIVE!
                  </div>
                )}
              </div>
            )}

            {/* Paste YouTube URL */}
            <form onSubmit={handleLoadUrl} className="flex gap-1">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste YouTube URL..."
                className="flex-1 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-[11px] text-white outline-none focus:border-red-500"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[10px] cursor-pointer"
              >
                GO
              </button>
            </form>
            {urlError && <div className="text-[10px] text-red-400">{urlError}</div>}

            {/* Built-in Track Presets */}
            <div className="grid grid-cols-2 gap-1">
              {YOUTUBE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setTrack(p.videoId, p.title)}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold truncate text-left cursor-pointer ${
                    videoId === p.videoId && isPlaying
                      ? 'bg-red-600/90 text-white'
                      : 'bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300'
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

