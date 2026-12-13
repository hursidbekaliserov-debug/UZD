import { create } from 'zustand';

export interface MediaPreset {
  id: string;
  title: string;
  videoId: string;
}

export const YOUTUBE_PRESETS: MediaPreset[] = [
  { id: 'phonk', title: 'Tashkent Night Phonk', videoId: '5qap5aO4i9A' },
  { id: 'bass', title: 'Samboofer 30Hz Bass', videoId: 'jfKfPfyJRdk' },
  { id: 'uzbek', title: 'Uzbek Club Mix', videoId: 'DWcJFNfaw9c' },
  { id: 'drift', title: 'Malibu Drift Beats', videoId: '4xDzrJKXOOY' },
];

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '').slice(0, 11);
      return id.length === 11 ? id : null;
    }
    const v = url.searchParams.get('v');
    if (v && v.length >= 11) return v.slice(0, 11);
    const parts = url.pathname.split('/').filter(Boolean);
    const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
    if (embedIdx >= 0 && parts[embedIdx + 1]) {
      return parts[embedIdx + 1].slice(0, 11);
    }
  } catch {
    return null;
  }
  return null;
}

interface MediaStoreState {
  phoneOpen: boolean;
  setPhoneOpen: (open: boolean) => void;
  togglePhone: () => void;
  videoId: string;
  trackTitle: string;
  isPlaying: boolean;
  volume: number; // 0..100 base
  bassGain: number; // 0..100 extra Samboofer gain / bass boost
  muted: boolean;
  setTrack: (videoId: string, title?: string) => void;
  setPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  adjustVolume: (delta: number) => void;
  setBassGain: (val: number) => void;
  toggleMuted: () => void;
}

export const useMediaStore = create<MediaStoreState>((set) => ({
  phoneOpen: false,
  setPhoneOpen: (phoneOpen) => set({ phoneOpen }),
  togglePhone: () => set((s) => ({ phoneOpen: !s.phoneOpen })),
  videoId: YOUTUBE_PRESETS[0].videoId,
  trackTitle: YOUTUBE_PRESETS[0].title,
  isPlaying: false,
  volume: 75,
  bassGain: 40,
  muted: false,
  setTrack: (videoId, title) =>
    set({
      videoId,
      trackTitle: title || `YouTube (${videoId})`,
      isPlaying: true,
      muted: false,
    }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  togglePlaying: () => set((s) => ({ isPlaying: !s.isPlaying })),
  adjustVolume: (delta) =>
    set((s) => ({ volume: Math.max(0, Math.min(100, s.volume + delta)) })),
  setBassGain: (bassGain) =>
    set({ bassGain: Math.max(0, Math.min(100, bassGain)) }),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),
}));

