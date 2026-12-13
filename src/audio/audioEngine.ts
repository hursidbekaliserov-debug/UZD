import { AudioProfile, ExhaustProfile } from '../types/game';

export interface AudioMixerConfig {
  masterVolume: number;
  engineVolume: number;
  hornVolume: number;
  exhaustVolume: number;
  envVolume: number;
  musicVolume: number;
  engineEnabled: boolean;
  hornEnabled: boolean;
  exhaustEnabled: boolean;
  envEnabled: boolean;
  musicEnabled: boolean;
}

function safeNum(val: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function safeTarget(
  param: AudioParam | null | undefined,
  value: number,
  startTime: number,
  timeConstant: number,
  fallback = 0,
  min = 0,
  max = 20000
) {
  if (!param) return;
  const v = safeNum(value, fallback, min, max);
  const t = safeNum(startTime, 0, 0);
  const tc = safeNum(timeConstant, 0.05, 0.005, 5);
  param.setTargetAtTime(v, t, tc);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private exhaustGain: GainNode | null = null;
  private hornGain: GainNode | null = null;
  private envGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private exhaustOsc: OscillatorNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private exhaustFilter: BiquadFilterNode | null = null;

  private hornOsc1: OscillatorNode | null = null;
  private hornOsc2: OscillatorNode | null = null;
  private hornActive = false;

  private tireGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private initialized = false;
  private lastGear = 1;
  private prevThrottle = false;
  private lastBlinkState = false;
  private mixer: AudioMixerConfig = {
    masterVolume: 0.75,
    engineVolume: 0.8,
    hornVolume: 0.75,
    exhaustVolume: 0.8,
    envVolume: 0.65,
    musicVolume: 0.45,
    engineEnabled: true,
    hornEnabled: true,
    exhaustEnabled: true,
    envEnabled: true,
    musicEnabled: false,
  };

  public init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = safeNum(this.mixer.masterVolume, 0.75, 0, 1);
      this.masterGain.connect(this.ctx.destination);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.24;
      this.engineGain.connect(this.masterGain);

      this.exhaustGain = this.ctx.createGain();
      this.exhaustGain.gain.value = 0.22;
      this.exhaustGain.connect(this.masterGain);

      this.hornGain = this.ctx.createGain();
      this.hornGain.gain.value = 0;
      this.hornGain.connect(this.masterGain);

      this.envGain = this.ctx.createGain();
      this.envGain.gain.value = 0.04;
      this.envGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;
      this.sfxGain.connect(this.masterGain);

      // Engine harmonic filter + warm combustion soft-clipper
      const shaper = this.ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = Math.tanh(x * 1.8);
      }
      shaper.curve = curve;
      shaper.connect(this.engineGain);

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 340;
      this.engineFilter.Q.value = 1.6;
      this.engineFilter.connect(shaper);

      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.value = 52;
      this.osc1.connect(this.engineFilter);
      this.osc1.start();

      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.value = 104;
      this.osc2.connect(this.engineFilter);
      this.osc2.start();

      // Dedicated Exhaust Filter & Oscillator
      this.exhaustFilter = this.ctx.createBiquadFilter();
      this.exhaustFilter.type = 'lowpass';
      this.exhaustFilter.frequency.value = 220;
      this.exhaustFilter.Q.value = 3.2;
      this.exhaustFilter.connect(this.exhaustGain);

      this.exhaustOsc = this.ctx.createOscillator();
      this.exhaustOsc.type = 'sawtooth';
      this.exhaustOsc.frequency.value = 38;
      this.exhaustOsc.connect(this.exhaustFilter);
      this.exhaustOsc.start();

      // Turbocharger spool
      this.turboOsc = this.ctx.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboOsc.frequency.value = 1500;
      this.turboGain = this.ctx.createGain();
      this.turboGain.gain.value = 0;
      this.turboOsc.connect(this.turboGain);
      this.turboGain.connect(this.engineGain);
      this.turboOsc.start();

      // Continuous Dual-Tone Automotive Horn (Hold H)
      const hornFilter = this.ctx.createBiquadFilter();
      hornFilter.type = 'lowpass';
      hornFilter.frequency.value = 1450;
      hornFilter.connect(this.hornGain);

      this.hornOsc1 = this.ctx.createOscillator();
      this.hornOsc1.type = 'sawtooth';
      this.hornOsc1.frequency.value = 415;
      this.hornOsc1.connect(hornFilter);
      this.hornOsc1.start();

      this.hornOsc2 = this.ctx.createOscillator();
      this.hornOsc2.type = 'sawtooth';
      this.hornOsc2.frequency.value = 523.25;
      this.hornOsc2.connect(hornFilter);
      this.hornOsc2.start();

      // Noise buffer for tire screech & city ambience
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const tireNoise = this.ctx.createBufferSource();
      tireNoise.buffer = noiseBuffer;
      tireNoise.loop = true;
      const tireFilter = this.ctx.createBiquadFilter();
      tireFilter.type = 'bandpass';
      tireFilter.frequency.value = 1250;
      tireFilter.Q.value = 4.5;
      this.tireGain = this.ctx.createGain();
      this.tireGain.gain.value = 0;
      tireNoise.connect(tireFilter);
      tireFilter.connect(this.tireGain);
      this.tireGain.connect(this.sfxGain);
      tireNoise.start();

      const ambSource = this.ctx.createBufferSource();
      ambSource.buffer = noiseBuffer;
      ambSource.loop = true;
      const ambFilter = this.ctx.createBiquadFilter();
      ambFilter.type = 'lowpass';
      ambFilter.frequency.value = 240;
      ambSource.connect(ambFilter);
      ambFilter.connect(this.envGain);
      ambSource.start();

      // YPX Siren
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'sawtooth';
      this.sirenOsc.frequency.value = 650;
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;
      this.sirenOsc.connect(this.sirenGain);
      this.sirenGain.connect(this.sfxGain);
      this.sirenOsc.start();

      this.initialized = true;
      this.applyMixer();
    } catch {
      // AudioContext blocked or unsupported
    }
  }

  public setMixer(patch: Partial<AudioMixerConfig>) {
    this.mixer = {
      masterVolume: safeNum(patch.masterVolume ?? this.mixer.masterVolume, 0.75, 0, 1),
      engineVolume: safeNum(patch.engineVolume ?? this.mixer.engineVolume, 0.8, 0, 1),
      hornVolume: safeNum(patch.hornVolume ?? this.mixer.hornVolume, 0.75, 0, 1),
      exhaustVolume: safeNum(patch.exhaustVolume ?? this.mixer.exhaustVolume, 0.8, 0, 1),
      envVolume: safeNum(patch.envVolume ?? this.mixer.envVolume, 0.65, 0, 1),
      musicVolume: safeNum(patch.musicVolume ?? this.mixer.musicVolume, 0.45, 0, 1),
      engineEnabled: patch.engineEnabled ?? this.mixer.engineEnabled ?? true,
      hornEnabled: patch.hornEnabled ?? this.mixer.hornEnabled ?? true,
      exhaustEnabled: patch.exhaustEnabled ?? this.mixer.exhaustEnabled ?? true,
      envEnabled: patch.envEnabled ?? this.mixer.envEnabled ?? true,
      musicEnabled: patch.musicEnabled ?? this.mixer.musicEnabled ?? false,
    };
    this.applyMixer();
  }

  private applyMixer() {
    if (!this.ctx || !this.initialized) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    safeTarget(this.masterGain?.gain, this.mixer.masterVolume, now, 0.05, 0.75, 0, 1);
    safeTarget(
      this.engineGain?.gain,
      this.mixer.engineEnabled ? this.mixer.engineVolume * 0.28 : 0,
      now,
      0.05,
      0,
      0,
      1
    );
    safeTarget(
      this.exhaustGain?.gain,
      this.mixer.exhaustEnabled ? this.mixer.exhaustVolume * 0.25 : 0,
      now,
      0.05,
      0,
      0,
      1
    );
    safeTarget(
      this.envGain?.gain,
      this.mixer.envEnabled ? this.mixer.envVolume * 0.045 : 0,
      now,
      0.05,
      0,
      0,
      1
    );
  }

  public playStartup() {
    this.init();
    if (!this.ctx || !this.engineGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.55);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(g);
    g.connect(this.engineGain);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  public updateEngine(
    rpm: number,
    throttle: boolean,
    braking: boolean,
    gear: number,
    profile: AudioProfile,
    exhaustProfile: ExhaustProfile,
    turboStage: number,
    tireSlip: number,
    ypxAlert: boolean,
    inVehicle: boolean,
    indicatorActive: boolean,
    blinkOn: boolean
  ) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;

    const now = safeNum(this.ctx.currentTime, 0, 0);
    const cleanRpm = safeNum(rpm, 850, 600, 9000);
    const cleanStage = safeNum(turboStage, 0, 0, 3);
    const cleanSlip = safeNum(tireSlip, 0, 0, 1);
    const cleanGear = safeNum(gear, 1, -1, 8);
    const normRpm = Math.max(0, Math.min(1, (cleanRpm - 750) / 6250));

    if (!inVehicle) {
      safeTarget(this.osc1?.frequency, 40, now, 0.1, 40, 20, 500);
      safeTarget(this.engineFilter?.frequency, 110, now, 0.1, 110, 40, 2000);
      safeTarget(this.turboGain?.gain, 0, now, 0.05, 0, 0, 1);
      safeTarget(this.tireGain?.gain, 0, now, 0.05, 0, 0, 1);
      return;
    }

    if (profile === 'ev_futuristic') {
      if (this.osc1) this.osc1.type = 'sine';
      if (this.osc2) this.osc2.type = 'sine';
      const evFreq = 140 + normRpm * 620;
      safeTarget(this.osc1?.frequency, evFreq, now, 0.04, 140, 40, 2000);
      safeTarget(this.osc2?.frequency, evFreq * 1.5, now, 0.04, 210, 40, 3000);
      safeTarget(this.engineGain?.gain, this.mixer.engineEnabled ? this.mixer.engineVolume * (0.03 + normRpm * 0.04) : 0, now, 0.05, 0.03, 0, 0.2);
      safeTarget(this.exhaustGain?.gain, 0, now, 0.05, 0, 0, 1);
      safeTarget(this.engineFilter?.frequency, throttle ? 950 : 420, now, 0.05, 420, 80, 2500);
      safeTarget(this.turboOsc?.frequency, 1100 + normRpm * 1600, now, 0.05, 1100, 200, 6000);
      safeTarget(this.turboGain?.gain, throttle ? 0.025 + normRpm * 0.035 : 0.0, now, 0.05, 0, 0, 0.15);
    } else {
      safeTarget(
        this.engineGain?.gain,
        this.mixer.engineEnabled ? this.mixer.engineVolume * 0.28 : 0,
        now,
        0.05,
        0.2,
        0,
        1
      );
      safeTarget(
        this.exhaustGain?.gain,
        this.mixer.exhaustEnabled ? this.mixer.exhaustVolume * 0.25 : 0,
        now,
        0.05,
        0.18,
        0,
        1
      );
      if (this.osc1) this.osc1.type = 'sawtooth';
      if (this.osc2) this.osc2.type = 'triangle';
      const baseMult = profile === 'van_small' ? 1.25 : profile === 'turbo_i4' ? 0.94 : 1.0;
      const freq = (42 + normRpm * 165) * baseMult;
      safeTarget(this.osc1?.frequency, freq, now, 0.03, 52, 20, 800);
      safeTarget(this.osc2?.frequency, freq * 1.5, now, 0.03, 78, 20, 1200);

      const exCut =
        exhaustProfile === 'titanium_race'
          ? 680
          : exhaustProfile === 'performance'
            ? 480
            : exhaustProfile === 'sport'
              ? 340
              : 190;
      safeTarget(this.exhaustOsc?.frequency, freq * 0.52, now, 0.03, 38, 18, 500);
      safeTarget(
        this.exhaustFilter?.frequency,
        throttle ? exCut + normRpm * 650 : exCut * 0.6 + normRpm * 240,
        now,
        0.05,
        220,
        60,
        3000
      );

      const cutoff = throttle
        ? 380 + normRpm * 1100
        : braking
          ? 240 + normRpm * 420
          : 200 + normRpm * 350;
      safeTarget(this.engineFilter?.frequency, cutoff, now, 0.05, 340, 80, 4000);

      if (profile === 'turbo_i4' || profile === 'suv_turbo' || cleanStage > 0) {
        const stageBoost = 1 + cleanStage * 0.35;
        safeTarget(this.turboOsc?.frequency, 1350 + normRpm * 2500 * stageBoost, now, 0.06, 1500, 400, 8000);
        safeTarget(
          this.turboGain?.gain,
          throttle && normRpm > 0.3 ? normRpm * 0.07 * stageBoost : 0,
          now,
          0.07,
          0,
          0,
          0.5
        );
        if (this.prevThrottle && !throttle && normRpm > 0.45) {
          this.playTurboBOV(cleanStage);
        }
      } else {
        safeTarget(this.turboGain?.gain, 0, now, 0.05, 0, 0, 0.5);
      }
    }

    this.prevThrottle = throttle;

    if (cleanGear !== this.lastGear && profile !== 'ev_futuristic') {
      this.playGearShift();
      if (exhaustProfile === 'performance' || exhaustProfile === 'titanium_race') {
        this.playExhaustPop();
      }
      this.lastGear = cleanGear;
    }

    if (indicatorActive && blinkOn !== this.lastBlinkState) {
      this.playIndicatorTick(blinkOn);
    }
    this.lastBlinkState = blinkOn;

    const screech = Math.max(0, Math.min(0.28, cleanSlip * 0.25));
    safeTarget(this.tireGain?.gain, screech, now, 0.05, 0, 0, 0.4);

    if (ypxAlert) {
      const sirenPitch = 680 + Math.sin(now * 9) * 220;
      safeTarget(this.sirenOsc?.frequency, sirenPitch, now, 0.02, 680, 300, 1200);
      safeTarget(this.sirenGain?.gain, 0.06, now, 0.05, 0, 0, 0.3);
    } else {
      safeTarget(this.sirenGain?.gain, 0, now, 0.1, 0, 0, 0.3);
    }
  }

  private playTurboBOV(stage: number) {
    if (!this.ctx || !this.engineGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(safeNum(2400 + stage * 400, 2400, 500, 6000), now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.16);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g);
    g.connect(this.engineGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playExhaustPop() {
    if (!this.ctx || !this.exhaustGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.07);
    g.gain.setValueAtTime(0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.exhaustGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playIndicatorTick(on: boolean) {
    if (!this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 920 : 720, now);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playGearShift() {
    if (!this.initialized || !this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public startHorn() {
    this.init();
    if (!this.ctx || !this.hornGain || this.hornActive || !this.mixer.hornEnabled) return;
    this.hornActive = true;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    safeTarget(this.hornGain.gain, this.mixer.hornVolume * 0.22, now, 0.015, 0.15, 0, 0.5);
  }

  public stopHorn() {
    if (!this.ctx || !this.hornGain || !this.hornActive) return;
    this.hornActive = false;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    safeTarget(this.hornGain.gain, 0, now, 0.02, 0, 0, 0.5);
  }

  public playCollision(intensity = 0.6) {
    if (!this.initialized || !this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const cleanInt = safeNum(intensity, 0.6, 0.05, 1.5);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.45, cleanInt * 0.4), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playAirCompressor() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.linearRampToValueAtTime(98, now + 0.35);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playAirRelease() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.35);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.32);
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.35);
  }

  public playSguSirenBurst(mode: 'kran' | 'wail' = 'kran') {
    this.init();
    if (!this.ctx || !this.sfxGain || !this.mixer.hornEnabled) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'square';
    filter.type = 'bandpass';
    filter.frequency.value = 1350;
    filter.Q.value = 1.6;

    if (mode === 'kran') {
      // Iconic two-burst VIP "Kran-Kran" SGU horn
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.linearRampToValueAtTime(780, now + 0.08);
      osc.frequency.setValueAtTime(520, now + 0.16);
      osc.frequency.linearRampToValueAtTime(840, now + 0.26);

      osc2.frequency.setValueAtTime(390, now);
      osc2.frequency.linearRampToValueAtTime(585, now + 0.08);
      osc2.frequency.setValueAtTime(390, now + 0.16);
      osc2.frequency.linearRampToValueAtTime(630, now + 0.26);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.setValueAtTime(0.02, now + 0.13);
      gain.gain.setValueAtTime(0.32, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.36);
      osc2.stop(now + 0.36);
    } else {
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.linearRampToValueAtTime(1180, now + 0.24);
      osc.frequency.linearRampToValueAtTime(620, now + 0.48);
      osc2.frequency.setValueAtTime(465, now);
      osc2.frequency.linearRampToValueAtTime(885, now + 0.24);
      osc2.frequency.linearRampToValueAtTime(465, now + 0.48);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.52);
      osc2.stop(now + 0.52);
    }
  }

  public playCashSound() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const notes = [880, 1174.66];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.18, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.18);
    });
  }

  public playWashSound() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.9);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.9);
  }

  public playTrunkLatch(opening: boolean) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = safeNum(this.ctx.currentTime, 0, 0);
    // Crisp mechanical latch click + subtle hydraulic lift/close whoosh
    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(opening ? 320 : 240, now);
    click.frequency.exponentialRampToValueAtTime(opening ? 140 : 95, now + 0.06);
    cg.gain.setValueAtTime(0.28, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    click.connect(cg);
    cg.connect(this.sfxGain);
    click.start(now);
    click.stop(now + 0.08);
  }
}

export const soundEngine = new SoundEngine();
