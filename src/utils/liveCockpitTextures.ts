import * as THREE from 'three';
import { CAR_WASH_SPOTS, GAS_STATIONS, INTERSECTION_COORDS, LANDMARKS } from '../data/worldData';

export interface ClusterTelemetryInput {
  speedKmh: number;
  rpm: number;
  gear: number | string;
  reversing: boolean;
  leftIndicator: boolean;
  rightIndicator: boolean;
  hazardLights: boolean;
  headlightsOn: boolean;
  elapsedTime: number;
}

export interface GpsTelemetryInput {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  district: string;
  speedLimit: number;
  speedKmh: number;
}

export class LiveInstrumentCluster {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;
  public readonly texture: THREE.CanvasTexture;
  private lastDrawMs = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 200;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create 2D context for instrument cluster');
    this.ctx = ctx;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.draw({
      speedKmh: 0,
      rpm: 850,
      gear: 'P',
      reversing: false,
      leftIndicator: false,
      rightIndicator: false,
      hazardLights: false,
      headlightsOn: false,
      elapsedTime: 0,
    });
  }

  public update(input: ClusterTelemetryInput, nowMs: number) {
    if (nowMs - this.lastDrawMs < 50) return; // ~20 FPS smooth cluster refresh
    this.lastDrawMs = nowMs;
    this.draw(input);
  }

  private draw(input: ClusterTelemetryInput) {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Deep glossy instrument cluster background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050811');
    bg.addColorStop(1, '#0b1220');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle Chevrolet blue/red accent frame
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    const safeRpm = Number.isFinite(input.rpm) ? Math.max(0, Math.min(8000, input.rpm)) : 850;
    const safeSpeed = Number.isFinite(input.speedKmh) ? Math.max(0, Math.min(260, input.speedKmh)) : 0;

    // 1. LEFT DIAL: TACHOMETER (0 - 8 x1000 RPM)
    this.drawDial(
      105,
      106,
      74,
      safeRpm / 8000,
      8,
      'x1000 RPM',
      safeRpm > 6400 ? '#ef4444' : '#38bdf8',
      true
    );

    // 2. RIGHT DIAL: SPEEDOMETER (0 - 240 KMH)
    this.drawDial(
      w - 105,
      106,
      74,
      Math.min(1, safeSpeed / 240),
      6,
      'KM/H',
      '#38bdf8',
      false
    );

    // 3. CENTER DIGITAL DISPLAY: SPEED, GEAR, TURN SIGNALS
    const cx = w * 0.5;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(cx - 64, 24, 128, 152);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 64, 24, 128, 152);

    // Turn Signal Arrows
    const blinkOn = Math.floor(input.elapsedTime * 3.2) % 2 === 0;
    const leftOn = (input.leftIndicator || input.hazardLights) && blinkOn;
    const rightOn = (input.rightIndicator || input.hazardLights) && blinkOn;

    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = leftOn ? '#22c55e' : '#1e293b';
    ctx.fillText('◀', cx - 42, 48);
    ctx.fillStyle = rightOn ? '#22c55e' : '#1e293b';
    ctx.fillText('▶', cx + 42, 48);

    // Headlight indicator
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = input.headlightsOn ? '#38bdf8' : '#334155';
    ctx.fillText('LIGHTS', cx, 44);

    // Digital Speed
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px monospace';
    ctx.fillText(String(Math.round(safeSpeed)), cx, 104);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('KM/H', cx, 124);

    // Live Gear Badge
    const gearText = input.reversing
      ? 'R'
      : safeSpeed < 1 && safeRpm < 950
        ? 'P'
        : `D${input.gear}`;
    ctx.fillStyle = input.reversing ? '#ef4444' : '#38bdf8';
    ctx.fillRect(cx - 26, 136, 52, 28);
    ctx.fillStyle = '#09090b';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(gearText, cx, 156);

    this.texture.needsUpdate = true;
  }

  private drawDial(
    cx: number,
    cy: number,
    r: number,
    ratio: number,
    ticks: number,
    label: string,
    accent: string,
    isTach: boolean
  ) {
    const { ctx } = this;
    const startAng = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;

    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAng, startAng + sweep);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Active arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAng, startAng + sweep * Math.max(0, Math.min(1, ratio)));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Redline zone on tach
    if (isTach) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 6, startAng + sweep * 0.8, startAng + sweep);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Tick marks & numbers
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= ticks; i++) {
      const t = i / ticks;
      const ang = startAng + sweep * t;
      const x1 = cx + Math.cos(ang) * (r - 12);
      const y1 = cy + Math.sin(ang) * (r - 12);
      const x2 = cx + Math.cos(ang) * (r - 4);
      const y2 = cy + Math.sin(ang) * (r - 4);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = isTach && i >= ticks - 1 ? '#ef4444' : '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.stroke();

      const nx = cx + Math.cos(ang) * (r - 24);
      const ny = cy + Math.sin(ang) * (r - 24);
      ctx.fillStyle = isTach && i >= ticks - 1 ? '#fca5a5' : '#94a3b8';
      const val = isTach ? String(i) : String(i * 40);
      ctx.fillText(val, nx, ny);
    }

    // Label
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(label, cx, cy + 36);

    // Glowing needle
    const needleAng = startAng + sweep * Math.max(0, Math.min(1, ratio));
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAng) * (r - 14), cy + Math.sin(needleAng) * (r - 14));
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
  }

  public dispose() {
    this.texture.dispose();
  }
}

export class LiveTashkentGpsDisplay {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;
  public readonly texture: THREE.CanvasTexture;
  private lastDrawMs = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 300;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create 2D context for GPS display');
    this.ctx = ctx;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.draw({
      playerX: 10,
      playerZ: 24,
      playerRotY: 0,
      district: 'Tashkent City Center',
      speedLimit: 60,
      speedKmh: 0,
    });
  }

  public update(input: GpsTelemetryInput, nowMs: number) {
    if (nowMs - this.lastDrawMs < 66) return; // ~15 FPS smooth GPS refresh
    this.lastDrawMs = nowMs;
    this.draw(input);
  }

  private draw(input: GpsTelemetryInput) {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const px = Number.isFinite(input.playerX) ? input.playerX : 0;
    const pz = Number.isFinite(input.playerZ) ? input.playerZ : 0;
    const rotY = Number.isFinite(input.playerRotY) ? input.playerRotY : 0;

    // Dark-mode MyLink navigation map background
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    const mapCx = w * 0.5;
    const mapCy = h * 0.52;
    const zoom = 1.15; // pixels per world meter

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 38, w, h - 78);
    ctx.clip();

    ctx.translate(mapCx, mapCy);
    ctx.rotate(rotY);

    // Draw Tashkent road grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 18;
    for (const c of INTERSECTION_COORDS) {
      const gx = (c - px) * zoom;
      const gz = (c - pz) * zoom;
      ctx.beginPath();
      ctx.moveTo(gx, -750);
      ctx.lineTo(gx, 750);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-750, gz);
      ctx.lineTo(750, gz);
      ctx.stroke();
    }

    // Center dashed lane markings
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    for (const c of INTERSECTION_COORDS) {
      const gx = (c - px) * zoom;
      const gz = (c - pz) * zoom;
      ctx.beginPath();
      ctx.moveTo(gx, -750);
      ctx.lineTo(gx, 750);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-750, gz);
      ctx.lineTo(750, gz);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Gas Stations ("Zapravka")
    for (const gs of GAS_STATIONS) {
      const sx = (gs.x - px) * zoom;
      const sz = (gs.z - pz) * zoom;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(sx, sz, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Car Washes
    for (const cw of CAR_WASH_SPOTS) {
      const sx = (cw.x - px) * zoom;
      const sz = (cw.z - pz) * zoom;
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(sx, sz, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Landmarks & Avtosalon
    for (const lm of LANDMARKS) {
      const sx = (lm.x - px) * zoom;
      const sz = (lm.z - pz) * zoom;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(sx, sz, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Glowing Player Navigation Arrow at center
    ctx.save();
    ctx.translate(mapCx, mapCy);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(10, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Top Navigation Bar
    ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
    ctx.fillRect(0, 0, w, 38);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`GPS • ${input.district.toUpperCase()}`, 14, 24);

    // Speed limit pill
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(w - 28, 19, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w - 28, 19, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(input.speedLimit || 60), w - 28, 23);

    // Bottom MyLink Dock Bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(0, h - 40, w, 40);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h - 40);
    ctx.lineTo(w, h - 40);
    ctx.stroke();

    const tabs = ['NAV', 'MEDIA', 'PHONE', 'CLIMATE', 'CAM'];
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    tabs.forEach((tab, idx) => {
      const tx = (w / tabs.length) * (idx + 0.5);
      ctx.fillStyle = idx === 0 ? '#38bdf8' : '#94a3b8';
      ctx.fillText(tab, tx, h - 16);
    });

    this.texture.needsUpdate = true;
  }

  public dispose() {
    this.texture.dispose();
  }
}

