class SubBassAudioEngine {
  private ctx: AudioContext | null = null;
  private subOsc: OscillatorNode | null = null;
  private harmonicOsc: OscillatorNode | null = null;
  private beatLfo: OscillatorNode | null = null;
  private beatGain: GainNode | null = null;
  private outGain: GainNode | null = null;
  private started = false;

  private ensureInit() {
    if (this.started || typeof window === 'undefined') return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 108;
    lp.Q.value = 1.8;

    this.outGain = this.ctx.createGain();
    this.outGain.gain.value = 0;

    this.subOsc = this.ctx.createOscillator();
    this.subOsc.type = 'sine';
    this.subOsc.frequency.value = 52;

    this.harmonicOsc = this.ctx.createOscillator();
    this.harmonicOsc.type = 'triangle';
    this.harmonicOsc.frequency.value = 78;

    const hGain = this.ctx.createGain();
    hGain.gain.value = 0.25;

    this.beatLfo = this.ctx.createOscillator();
    this.beatLfo.type = 'sine';
    this.beatLfo.frequency.value = 2.2; // ~132 BPM sub-bass pulse

    this.beatGain = this.ctx.createGain();
    this.beatGain.gain.value = 0;

    this.beatLfo.connect(this.beatGain);
    this.beatGain.connect(this.outGain.gain);

    this.subOsc.connect(lp);
    this.harmonicOsc.connect(hGain);
    hGain.connect(lp);
    lp.connect(this.outGain);
    this.outGain.connect(this.ctx.destination);

    this.subOsc.start();
    this.harmonicOsc.start();
    this.beatLfo.start();
    this.started = true;
  }

  public update(active: boolean, gainPct: number, isDual15: boolean) {
    if (!active || gainPct <= 2) {
      if (this.started && this.ctx && this.outGain && this.beatGain) {
        const t = this.ctx.currentTime;
        this.outGain.gain.setTargetAtTime(0, t, 0.06);
        this.beatGain.gain.setTargetAtTime(0, t, 0.06);
      }
      return;
    }

    this.ensureInit();
    if (!this.ctx || !this.outGain || !this.beatGain || !this.subOsc) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const norm = Math.max(0, Math.min(1, gainPct / 100));
    const power = isDual15 ? 0.22 : 0.13;
    const t = this.ctx.currentTime;
    this.subOsc.frequency.setTargetAtTime(isDual15 ? 46 : 54, t, 0.08);
    this.outGain.gain.setTargetAtTime(norm * power, t, 0.06);
    this.beatGain.gain.setTargetAtTime(norm * power * 0.65, t, 0.06);
  }
}

export const subBassAudio = new SubBassAudioEngine();

