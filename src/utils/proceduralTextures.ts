import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

let cachedAsphalt: THREE.CanvasTexture | null = null;
export function getAsphaltTexture(): THREE.CanvasTexture {
  if (cachedAsphalt) return cachedAsphalt;
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#222428';
  ctx.fillRect(0, 0, 512, 512);

  // Fine aggregate grain
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 25 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear streaks
  ctx.fillStyle = 'rgba(12, 13, 15, 0.18)';
  ctx.fillRect(85, 0, 55, 512);
  ctx.fillRect(195, 0, 55, 512);
  ctx.fillRect(262, 0, 55, 512);
  ctx.fillRect(372, 0, 55, 512);

  // Dashed white lane lines
  ctx.fillStyle = 'rgba(235, 238, 242, 0.85)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(126, y, 5, 34);
    ctx.fillRect(381, y, 5, 34);
  }

  // Double yellow center line
  ctx.fillStyle = '#eab308';
  ctx.fillRect(250, 0, 4, 512);
  ctx.fillRect(258, 0, 4, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  cachedAsphalt = tex;
  return tex;
}

let cachedSidewalk: THREE.CanvasTexture | null = null;
export function getSidewalkTexture(): THREE.CanvasTexture {
  if (cachedSidewalk) return cachedSidewalk;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#6c7078';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#52565e';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 90 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedSidewalk = tex;
  return tex;
}

let cachedBuildingFacade: THREE.CanvasTexture | null = null;
export function getBuildingFacadeTexture(): THREE.CanvasTexture {
  if (cachedBuildingFacade) return cachedBuildingFacade;
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#1e2430';
  ctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 12;
  const w = 512 / cols;
  const h = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = Math.random() > 0.42;
      ctx.fillStyle = lit
        ? Math.random() > 0.3
          ? '#fde68a'
          : '#bae6fd'
        : '#0f172a';
      ctx.fillRect(c * w + 8, r * h + 7, w - 16, h - 14);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedBuildingFacade = tex;
  return tex;
}

export function createUzbekPlateTexture(plateText: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);

  // Black border
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  // Region divider line
  ctx.fillStyle = '#09090b';
  ctx.fillRect(108, 8, 4, 112);

  // UZ Flag mini badge on right
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(438, 16, 56, 20);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(438, 36, 56, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(438, 40, 56, 20);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(438, 60, 56, 4);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(438, 64, 56, 20);

  ctx.fillStyle = '#09090b';
  ctx.font = 'bold 28px Inter, sans-serif';
  ctx.fillText('UZ', 444, 110);

  const parts = plateText.trim().split(' ');
  const region = parts[0] || '01';
  const rest = parts.slice(1).join(' ') || 'A 777 AA';

  ctx.font = '900 56px Inter, sans-serif';
  ctx.fillText(region, 24, 84);

  ctx.font = '900 58px Inter, sans-serif';
  ctx.fillText(rest, 126, 85);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

let cachedClusterTex: THREE.CanvasTexture | null = null;
export function getInstrumentClusterTexture(): THREE.CanvasTexture {
  if (cachedClusterTex) return cachedClusterTex;
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#050811';
  ctx.fillRect(0, 0, 512, 192);

  const drawGauge = (cx: number, cy: number, r: number, label: string, maxLabel: string) => {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
      ctx.strokeStyle = i >= 7 ? '#ef4444' : '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.stroke();
    }
    // Red needle
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(Math.PI * 0.9) * (r - 16), cy + Math.sin(Math.PI * 0.9) * (r - 16));
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 28);
    ctx.fillText(maxLabel, cx + 22, cy + 44);
  };

  drawGauge(105, 98, 68, 'RPM x1000', '8');
  drawGauge(407, 98, 68, 'KM/H', '260');

  // Center Driver Info Screen
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(202, 34, 108, 124);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(202, 34, 108, 124);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MALIBU', 256, 72);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText('XL 2.0T', 256, 108);
  ctx.fillStyle = '#22c55e';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('READY', 256, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  cachedClusterTex = tex;
  return tex;
}

let cachedMyLinkTex: THREE.CanvasTexture | null = null;
export function getMyLinkScreenTexture(): THREE.CanvasTexture {
  if (cachedMyLinkTex) return cachedMyLinkTex;
  const [canvas, ctx] = makeCanvas(512, 320);
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(1, '#111827');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Top status bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText('Chevrolet MyLink • Tashkent FM 101.5', 18, 24);

  // App tiles
  const colors = ['#0284c7', '#16a34a', '#dc2626', '#d97706', '#7c3aed', '#0d9488'];
  const labels = ['NAV', 'PHONE', 'AUDIO', 'TURBO', 'CLIMATE', 'SETTINGS'];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 36 + col * 154;
    const y = 62 + row * 115;
    ctx.fillStyle = colors[i];
    ctx.fillRect(x, y, 130, 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], x + 65, y + 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  cachedMyLinkTex = tex;
  return tex;
}

let cachedChorsuTex: THREE.CanvasTexture | null = null;
export function getChorsuDomeTexture(): THREE.CanvasTexture {
  if (cachedChorsuTex) return cachedChorsuTex;
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(0, 0, 512, 256);

  // Turquoise & cobalt ribbed Uzbek ornament bands
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(x + 12, 160, 8, 96);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(x + 16, 145, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 210, 512, 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  cachedChorsuTex = tex;
  return tex;
}

const signTexCache = new Map<string, THREE.CanvasTexture>();
export function getUzbekSignTexture(text: string, bg = '#0f172a', fg = '#f8fafc'): THREE.CanvasTexture {
  const key = `${text}_${bg}_${fg}`;
  const cached = signTexCache.get(key);
  if (cached) return cached;
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = fg;
  ctx.font = '900 44px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  signTexCache.set(key, tex);
  return tex;
}

const brandLogoCache = new Map<string, THREE.CanvasTexture>();
export function getBrandLogoTexture(brandId: string): THREE.CanvasTexture {
  const cached = brandLogoCache.get(brandId);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  if (brandId === 'bmw') {
    // Classic BMW Roundel (black ring + blue/white quadrants)
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 4;
    ctx.stroke();

    const r = 38;
    const drawQuad = (start: number, end: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.arc(64, 64, r, start, end);
      ctx.closePath();
      ctx.fill();
    };
    drawQuad(Math.PI, Math.PI * 1.5, '#2563eb');
    drawQuad(Math.PI * 1.5, Math.PI * 2, '#f8fafc');
    drawQuad(0, Math.PI * 0.5, '#2563eb');
    drawQuad(Math.PI * 0.5, Math.PI, '#f8fafc');

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BMW', 64, 21);
  } else if (brandId === 'mercedes') {
    // Mercedes Three-Pointed Star inside chrome ring
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e4e4e7';
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.lineTo(64 + Math.cos(a - 0.14) * 14, 64 + Math.sin(a - 0.14) * 14);
      ctx.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
      ctx.lineTo(64 + Math.cos(a + 0.14) * 14, 64 + Math.sin(a + 0.14) * 14);
      ctx.closePath();
      ctx.fill();
    }
  } else if (brandId === 'toyota') {
    // Toyota Three-Ellipses emblem
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(64, 64, 52, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(64, 64, 16, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(64, 48, 34, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (brandId === 'byd') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(64, 64, 56, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 34px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BYD', 64, 65);
  } else if (brandId === 'kia') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(10, 40, 108, 48);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 36px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KIA', 64, 65);
  } else if (brandId === 'hyundai') {
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(64, 64, 52, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e4e4e7';
    ctx.font = 'italic 900 46px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', 64, 65);
  } else {
    // Chevrolet Bowtie
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 4;
    ctx.fillRect(14, 48, 100, 32);
    ctx.strokeRect(14, 48, 100, 32);
    ctx.fillRect(46, 34, 36, 60);
    ctx.strokeRect(46, 34, 36, 60);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  brandLogoCache.set(brandId, tex);
  return tex;
}

const brandClusterCache = new Map<string, THREE.CanvasTexture>();
export function getBrandClusterTexture(brandName: string, modelName: string, accent: string): THREE.CanvasTexture {
  const key = `${brandName}_${modelName}_${accent}`;
  const cached = brandClusterCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#050811';
  ctx.fillRect(0, 0, 512, 192);

  const drawGauge = (cx: number, cy: number, r: number, label: string, maxLabel: string) => {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
      ctx.strokeStyle = i >= 7 ? '#ef4444' : '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.stroke();
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(Math.PI * 0.9) * (r - 16), cy + Math.sin(Math.PI * 0.9) * (r - 16));
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 28);
    ctx.fillText(maxLabel, cx + 22, cy + 44);
  };

  drawGauge(105, 98, 68, 'RPM x1000', '8');
  drawGauge(407, 98, 68, 'KM/H', '260');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(198, 34, 116, 124);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(198, 34, 116, 124);
  ctx.fillStyle = accent;
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(brandName.slice(0, 10), 256, 70);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.fillText(modelName.slice(0, 10).toUpperCase(), 256, 106);
  ctx.fillStyle = '#22c55e';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('READY', 256, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  brandClusterCache.set(key, tex);
  return tex;
}

const brandScreenCache = new Map<string, THREE.CanvasTexture>();
export function getBrandInfotainmentTexture(title: string, accent: string): THREE.CanvasTexture {
  const key = `${title}_${accent}`;
  const cached = brandScreenCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(512, 320);
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(1, '#111827');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillStyle = accent;
  ctx.font = 'bold 17px Inter, sans-serif';
  ctx.fillText(`${title} • Tashkent FM 101.5`, 18, 24);

  const colors = ['#0284c7', '#16a34a', '#dc2626', '#d97706', '#7c3aed', '#0d9488'];
  const labels = ['NAV', 'PHONE', 'AUDIO', 'DRIVE', 'CLIMATE', 'SETUP'];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 36 + col * 154;
    const y = 62 + row * 115;
    ctx.fillStyle = colors[i];
    ctx.fillRect(x, y, 130, 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], x + 65, y + 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  brandScreenCache.set(key, tex);
  return tex;
}

