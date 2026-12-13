import { useGameStore } from '../store/useGameStore';

let sharedCtx: AudioContext | null = null;
let lastPlayTime = 0;

function getAudioContext(): AudioContext | null {
  try {
    if (!sharedCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Synthesizes realistic pneumatic air-suspension ("pnevma") sounds:
 * - 'down': 0.03s solenoid valve pop + 1.45s pressurized air dump ("psssssssssssssss")
 * - 'up': 1.0s mechanical air compressor hum ("vzzzzz") + 0.25s solenoid release ("tsss")
 */
export function playPnevmaSound(direction: 'down' | 'up', cooldownMs = 350): void {
  const nowMs = performance.now();
  if (nowMs - lastPlayTime < cooldownMs) return;
  lastPlayTime = nowMs;

  const { settings } = useGameStore.getState();
  const master = Number.isFinite(settings.masterVolume) ? settings.masterVolume : 0.75;
  const sfx = Number.isFinite(settings.sfxVolume) ? settings.sfxVolume : 0.75;
  const vol = Math.max(0, Math.min(1, master * sfx));
  if (vol <= 0.01) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
  const outGain = ctx.createGain();
  outGain.gain.setValueAtTime(vol, now);
  outGain.connect(ctx.destination);

  if (direction === 'down') {
    // 1. Crisp 0.03s solenoid valve click/pop
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'triangle';
    popOsc.frequency.setValueAtTime(420, now);
    popOsc.frequency.exponentialRampToValueAtTime(95, now + 0.03);
    popGain.gain.setValueAtTime(0.32, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    popOsc.connect(popGain);
    popGain.connect(outGain);
    popOsc.start(now);
    popOsc.stop(now + 0.04);

    // 2. Pressurized pink/white noise air dump ("psssssssssssssss") 1.45s
    const dur = 1.45;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.55) * 0.28;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(650, now);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.3, now);
    bp.frequency.setValueAtTime(4500, now);
    bp.frequency.exponentialRampToValueAtTime(1200, now + dur);

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.01, now);
    hissGain.gain.linearRampToValueAtTime(0.42, now + 0.04);
    hissGain.gain.exponentialRampToValueAtTime(0.002, now + dur);

    noise.connect(hp);
    hp.connect(bp);
    bp.connect(hissGain);
    hissGain.connect(outGain);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  } else {
    // 'up': 1.0s Mechanical Air Compressor Hum ("vzzzzz") + 0.25s Release ("tsss")
    const compDur = 1.0;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(96, now);
    osc1.frequency.linearRampToValueAtTime(114, now + compDur);
    osc2.frequency.setValueAtTime(192, now);
    osc2.frequency.linearRampToValueAtTime(228, now + compDur);

    // Subtle mechanical vibration LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(18, now);
    lfoGain.gain.setValueAtTime(6, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);

    const compGain = ctx.createGain();
    compGain.gain.setValueAtTime(0.01, now);
    compGain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    compGain.gain.setValueAtTime(0.20, now + compDur - 0.08);
    compGain.gain.exponentialRampToValueAtTime(0.001, now + compDur);

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(compGain);
    compGain.connect(outGain);

    lfo.start(now);
    osc1.start(now);
    osc2.start(now);
    lfo.stop(now + compDur + 0.02);
    osc1.stop(now + compDur + 0.02);
    osc2.stop(now + compDur + 0.02);

    // Short 0.25s solenoid release hiss ("tsss") at end of compressor cycle
    const relStart = now + compDur - 0.03;
    const relDur = 0.25;
    const len = Math.floor(ctx.sampleRate * relDur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const relNoise = ctx.createBufferSource();
    relNoise.buffer = buffer;

    const relBp = ctx.createBiquadFilter();
    relBp.type = 'bandpass';
    relBp.frequency.setValueAtTime(3600, relStart);
    relBp.frequency.exponentialRampToValueAtTime(1800, relStart + relDur);
    relBp.Q.setValueAtTime(1.5, relStart);

    const relGain = ctx.createGain();
    relGain.gain.setValueAtTime(0.28, relStart);
    relGain.gain.exponentialRampToValueAtTime(0.001, relStart + relDur);

    relNoise.connect(relBp);
    relBp.connect(relGain);
    relGain.connect(outGain);
    relNoise.start(relStart);
    relNoise.stop(relStart + relDur + 0.02);
  }
}

