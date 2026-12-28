import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

export function disposeFacilitiesTextureCache(): void {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}

function registerTex(
  key: string,
  canvas: HTMLCanvasElement,
  opts?: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
    clamp?: boolean;
  }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = opts?.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = opts?.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (opts?.repeatX || opts?.repeatY) {
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  tex.anisotropy = opts?.anisotropy ?? 4;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates a tangent-space normal map from a procedural grayscale height function
 * using central finite differences. Stays in linear NoColorSpace.
 */
function buildNormalMapFromHeight(
  key: string,
  size: number,
  strength: number,
  heightAt: (x: number, y: number) => number,
  opts?: { repeatX?: number; repeatY?: number; anisotropy?: number }
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      heights[y * size + x] = heightAt(x, y);
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return registerTex(key, canvas, {
    srgb: false,
    repeatX: opts?.repeatX,
    repeatY: opts?.repeatY,
    anisotropy: opts?.anisotropy,
  });
}

function buildRoughnessMap(
  key: string,
  size: number,
  roughAt: (x: number, y: number) => number,
  opts?: { repeatX?: number; repeatY?: number; anisotropy?: number }
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.max(0, Math.min(255, Math.round(roughAt(x, y) * 255)));
      const idx = (y * size + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return registerTex(key, canvas, {
    srgb: false,
    repeatX: opts?.repeatX,
    repeatY: opts?.repeatY,
    anisotropy: opts?.anisotropy,
  });
}

function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------------------
// 1. CAMPUS GRASS (Albedo + Normal Map + Roughness)
// ---------------------------------------------------------------------------
export function createGrassGroundTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `campus_grass_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d632f';
  ctx.fillRect(0, 0, 768, 768);

  // Subtle sunlit meadow patches & darker soil shade
  for (let i = 0; i < 650; i++) {
    const x = hash2d(i, 1) * 768;
    const y = hash2d(i, 2) * 768;
    const r = 10 + hash2d(i, 3) * 38;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(72, 136, 58, 0.22)'
        : i % 3 === 1
        ? 'rgba(22, 54, 24, 0.24)'
        : 'rgba(104, 152, 64, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense multi-angle turf grass blades
  for (let i = 0; i < 16000; i++) {
    const x = hash2d(i, 7) * 768;
    const y = hash2d(i, 11) * 768;
    const h = 3 + hash2d(i, 13) * 6;
    ctx.fillStyle =
      i % 5 === 0
        ? 'rgba(136, 194, 88, 0.34)'
        : i % 2 === 0
        ? 'rgba(62, 128, 52, 0.36)'
        : 'rgba(20, 48, 20, 0.32)';
    ctx.fillRect(x, y, 1.5, h);
  }

  return registerTex(key, canvas, { repeatX: 34, repeatY: 24, anisotropy });
}

export function createGrassNormalMap(anisotropy = 4): THREE.CanvasTexture {
  return buildNormalMapFromHeight(
    `campus_grass_nrm_v3_${anisotropy}`,
    256,
    2.6,
    (x, y) => hash2d(Math.floor(x / 2), Math.floor(y / 2)) * 0.65 + hash2d(x, y) * 0.35,
    { repeatX: 34, repeatY: 24, anisotropy }
  );
}

// ---------------------------------------------------------------------------
// 2. ARCHITECTURAL CHAMFERED STONE PAVERS (Albedo + Normal + Roughness)
// ---------------------------------------------------------------------------
export function createPaverWalkwayTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `paver_walk_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  // Dark sand/mortar joints
  ctx.fillStyle = '#2b313a';
  ctx.fillRect(0, 0, 768, 768);

  const cols = 6;
  const rows = 10;
  const w = 768 / cols;
  const h = 768 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : w * 0.5;
    for (let c = -1; c <= cols; c++) {
      const n = hash2d(c + 13, r + 29);
      const warmShift = Math.floor((hash2d(c + 3, r + 7) - 0.5) * 10);
      const base = 98 + Math.floor(n * 30);
      const px = c * w + offset + 3;
      const py = r * h + 3;
      const bw = w - 6;
      const bh = h - 6;

      ctx.fillStyle = `rgb(${base + warmShift}, ${base + 3 + Math.floor(warmShift * 0.5)}, ${base + 9})`;
      ctx.fillRect(px, py, bw, bh);

      // Natural stone aggregate speckle & subtle weathering
      for (let g = 0; g < 26; g++) {
        const gx = px + hash2d(c * 19 + g, r) * (bw - 4);
        const gy = py + hash2d(r * 23 + g, c) * (bh - 4);
        ctx.fillStyle = g % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)';
        ctx.fillRect(gx, gy, 2.2, 2.2);
      }

      // Chamfer top/left catchlight + bottom/right shade
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(px, py, bw, 2.5);
      ctx.fillRect(px, py, 2, bh);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(px, py + bh - 2.5, bw, 2.5);
    }
  }

  // Scattered subtle dry autumn leaves matching courtyard promenade realism
  for (let l = 0; l < 42; l++) {
    const lx = hash2d(l, 71) * 768;
    const ly = hash2d(l, 89) * 768;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(hash2d(l, 97) * Math.PI);
    ctx.fillStyle = l % 2 === 0 ? 'rgba(161, 118, 46, 0.55)' : 'rgba(130, 88, 34, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return registerTex(key, canvas, { repeatX: 16, repeatY: 7, anisotropy });
}

export function createPaverNormalMap(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const cols = 6;
  const rows = 10;
  const w = size / cols;
  const h = size / rows;

  return buildNormalMapFromHeight(
    `paver_walk_nrm_v3_${anisotropy}`,
    size,
    4.0,
    (x, y) => {
      const r = Math.floor(y / h);
      const offset = r % 2 === 0 ? 0 : w * 0.5;
      const lx = (((x - offset) % w) + w) % w;
      const ly = y % h;
      const mortar = lx < 2.2 || lx > w - 2.2 || ly < 2.2 || ly > h - 2.2;
      if (mortar) return 0.08;
      const chamfer = lx < 4.5 || lx > w - 4.5 || ly < 4.5 || ly > h - 4.5;
      return (chamfer ? 0.62 : 0.9) + hash2d(x, y) * 0.09;
    },
    { repeatX: 16, repeatY: 7, anisotropy }
  );
}

export function createPaverRoughnessMap(anisotropy = 4): THREE.CanvasTexture {
  return buildRoughnessMap(
    `paver_walk_rgh_v3_${anisotropy}`,
    256,
    (x, y) => 0.46 + hash2d(Math.floor(x / 16), Math.floor(y / 16)) * 0.24 + hash2d(x, y) * 0.08,
    { repeatX: 16, repeatY: 7, anisotropy }
  );
}

// ---------------------------------------------------------------------------
// 3. ARCHITECTURAL BUILDING FACADE CLADDING (Albedo + Normal + Roughness)
// ---------------------------------------------------------------------------
export function createBuildingFacadeTexture(
  baseHex = '#191f2a',
  accentHex = '#C83246',
  anisotropy = 4
): THREE.CanvasTexture {
  const key = `facade_v3_${baseHex}_${accentHex}_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 768, 768);

  const rows = 8;
  const cols = 4;
  const pw = 768 / cols;
  const ph = 768 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = (hash2d(c, r) - 0.5) * 16;
      ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v / 220})` : `rgba(0,0,0,${-v / 170})`;
      ctx.fillRect(c * pw + 3, r * ph + 3, pw - 6, ph - 6);
      ctx.strokeStyle = 'rgba(0,0,0,0.52)';
      ctx.lineWidth = 3;
      ctx.strokeRect(c * pw + 1.5, r * ph + 1.5, pw - 3, ph - 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(c * pw + 3, r * ph + 3, pw - 6, 2.5);
    }
  }

  for (let x = 0; x < 768; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.025)';
    ctx.fillRect(x, 0, 1, 768);
  }

  return registerTex(key, canvas, { repeatX: 4, repeatY: 2, anisotropy });
}

export function createBuildingFacadeNormalMap(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const pw = size / 4;
  const ph = size / 8;
  return buildNormalMapFromHeight(
    `facade_nrm_v3_${anisotropy}`,
    size,
    3.2,
    (x, y) => {
      const lx = x % pw;
      const ly = y % ph;
      if (lx < 2 || ly < 2) return 0.12;
      return 0.88 + hash2d(x * 0.5, y) * 0.06;
    },
    { repeatX: 4, repeatY: 2, anisotropy }
  );
}

// ---------------------------------------------------------------------------
// 4. HIGH-RES SPORTS PITCHES + CHAIN-LINK FENCING + COURTS
// ---------------------------------------------------------------------------
export function createFootballPitchTexture(
  variant: 'futbol_11' | 'futbol_9' | 'futbol_7' | 'futbol_5' | 'futbol_3',
  anisotropy = 4
): THREE.CanvasTexture {
  const key = `pitch_v3_${variant}_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1020;
  const ctx = canvas.getContext('2d')!;
  const W = 1536;
  const H = 1020;

  ctx.fillStyle = '#18592b';
  ctx.fillRect(0, 0, W, H);

  const padX = 72;
  const padY = 60;
  const fw = W - padX * 2;
  const fh = H - padY * 2;

  const stripes = variant === 'futbol_11' ? 18 : variant === 'futbol_9' ? 14 : 12;
  const sw = fw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#24833e' : '#319c4b';
    ctx.fillRect(padX + i * sw, padY, sw + 1, fh);
  }
  const hStripes = 10;
  const sh = fh / hStripes;
  for (let j = 0; j < hStripes; j++) {
    if (j % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.032)';
      ctx.fillRect(padX, padY + j * sh, fw, sh);
    }
  }

  for (let i = 0; i < 14000; i++) {
    const x = padX + hash2d(i, 1) * fw;
    const y = padY + hash2d(i, 2) * fh;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(10,32,14,0.065)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }

  const cy = padY + fh / 2;
  [padX + 18, padX + fw - 18].forEach((gx) => {
    const wear = ctx.createRadialGradient(gx, cy, 6, gx, cy, 78);
    wear.addColorStop(0, 'rgba(130, 102, 58, 0.24)');
    wear.addColorStop(1, 'rgba(130, 102, 58, 0)');
    ctx.fillStyle = wear;
    ctx.fillRect(gx - 82, cy - 82, 164, 164);
  });

  ctx.strokeStyle = 'rgba(252, 253, 255, 0.96)';
  ctx.lineWidth = variant === 'futbol_11' ? 7 : 8.5;
  ctx.strokeRect(padX, padY, fw, fh);

  const cx = padX + fw / 2;
  ctx.beginPath();
  ctx.moveTo(cx, padY);
  ctx.lineTo(cx, padY + fh);
  ctx.stroke();

  const cr = fh * (variant === 'futbol_3' ? 0.16 : 0.14);
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  if (variant !== 'futbol_3') {
    const penW = fw * 0.155;
    const penH = fh * 0.56;
    const goalW = fw * 0.055;
    const goalH = fh * 0.27;
    ctx.strokeRect(padX, cy - penH / 2, penW, penH);
    ctx.strokeRect(padX, cy - goalH / 2, goalW, goalH);
    ctx.beginPath();
    ctx.arc(padX + fw * 0.11, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(padX + fw * 0.11, cy, cr * 0.85, -0.62, 0.62);
    ctx.stroke();

    ctx.strokeRect(padX + fw - penW, cy - penH / 2, penW, penH);
    ctx.strokeRect(padX + fw - goalW, cy - goalH / 2, goalW, goalH);
    ctx.beginPath();
    ctx.arc(padX + fw - fw * 0.11, cy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(padX + fw - fw * 0.11, cy, cr * 0.85, Math.PI - 0.62, Math.PI + 0.62);
    ctx.stroke();
  }

  const ca = 26;
  [
    [padX, padY, 0, Math.PI / 2],
    [padX + fw, padY, Math.PI / 2, Math.PI],
    [padX + fw, padY + fh, Math.PI, Math.PI * 1.5],
    [padX, padY + fh, Math.PI * 1.5, Math.PI * 2],
  ].forEach(([ax, ay, sA, eA]) => {
    ctx.beginPath();
    ctx.arc(ax, ay, ca, sA, eA);
    ctx.stroke();
  });

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createChainLinkTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `chainlink_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(30, 41, 38, 0.82)';
  ctx.lineWidth = 4;
  const step = 32;
  for (let i = -256; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1.5;
  for (let i = -256; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 1, 0);
    ctx.lineTo(i + 257, 256);
    ctx.stroke();
  }

  return registerTex(key, canvas, { repeatX: 16, repeatY: 3, anisotropy });
}

export function createHockeyPitchTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `hockey_turf_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 1280, 800);

  const px = 56;
  const py = 50;
  const fw = 1280 - px * 2;
  const fh = 800 - py * 2;

  const grad = ctx.createLinearGradient(px, py, px + fw, py + fh);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#0369a1');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, fw, fh);

  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(px + hash2d(i, 4) * fw, py + hash2d(i, 9) * fh, 2, 2);
  }

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(px, py, fw, fh);

  [0.25, 0.5, 0.75].forEach((r) => {
    ctx.beginPath();
    ctx.moveTo(px + fw * r, py);
    ctx.lineTo(px + fw * r, py + fh);
    ctx.stroke();
  });

  const dr = fh * 0.28;
  ctx.beginPath();
  ctx.arc(px, py + fh / 2, dr, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + fw, py + fh / 2, dr, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createDiamondTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `diamond_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#257d3b';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 1; i <= 11; i++) {
    ctx.beginPath();
    ctx.arc(146, 878, i * 86, -Math.PI / 2, 0);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.048)' : 'rgba(0,0,0,0.045)';
    ctx.lineWidth = 43;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(146, 878, 790, -Math.PI * 0.5, 0);
  ctx.strokeStyle = '#9a542f';
  ctx.lineWidth = 44;
  ctx.stroke();

  ctx.fillStyle = '#b9693b';
  ctx.beginPath();
  ctx.moveTo(146, 878);
  ctx.arc(146, 878, 434, -Math.PI / 2, 0);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,180,0.07)' : 'rgba(65,30,10,0.09)';
    ctx.fillRect(130 + hash2d(i, 12) * 430, 450 + hash2d(i, 15) * 430, 2, 2);
  }

  ctx.fillStyle = '#2b8f44';
  ctx.beginPath();
  ctx.moveTo(180, 844);
  ctx.lineTo(180, 574);
  ctx.lineTo(446, 574);
  ctx.lineTo(446, 844);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(146, 878);
  ctx.lineTo(146, 64);
  ctx.moveTo(146, 878);
  ctx.lineTo(960, 878);
  ctx.stroke();

  ctx.fillStyle = '#b46538';
  ctx.beginPath();
  ctx.arc(300, 724, 34, 0, Math.PI * 2);
  ctx.fill();

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createIndoorCourtTexture(
  kind: 'basquet' | 'futsal' | 'voley',
  anisotropy = 4
): THREE.CanvasTexture {
  const key = `indoor_v3_${kind}_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'basquet') {
    ctx.fillStyle = '#c88c4b';
    ctx.fillRect(0, 0, 1280, 800);
    for (let y = 0; y < 800; y += 20) {
      for (let x = 0; x < 1280; x += 120) {
        const off = (y / 20) % 2 === 0 ? 0 : 60;
        const delta = Math.floor((hash2d(x, y) - 0.5) * 26);
        ctx.fillStyle = `rgb(${204 + delta}, ${144 + delta}, ${80 + Math.floor(delta * 0.6)})`;
        ctx.fillRect(x + off, y, 118, 19);
        ctx.fillStyle = 'rgba(110,60,20,0.09)';
        ctx.fillRect(x + off + 6, y + 8, 106, 1.5);
      }
    }
    ctx.strokeStyle = '#C83246';
    ctx.lineWidth = 34;
    ctx.strokeRect(30, 30, 1220, 740);

    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(60, 281, 210, 238);
    ctx.fillRect(1280 - 60 - 210, 281, 210, 238);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6.5;
    ctx.strokeRect(60, 60, 1160, 680);
    ctx.beginPath();
    ctx.moveTo(640, 60);
    ctx.lineTo(640, 740);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 400, 92, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(200, 50, 70, 0.88)';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(115, 400, 260, -1.25, 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1280 - 115, 400, 260, Math.PI - 1.25, Math.PI + 1.25);
    ctx.stroke();
  } else if (kind === 'futsal') {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(68, 60, 1144, 680);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(68, 60, 1144, 680);
    ctx.beginPath();
    ctx.moveTo(640, 60);
    ctx.lineTo(640, 740);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 400, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(68, 400, 162, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1212, 400, 162, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(125, 112, 1030, 576);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.strokeRect(125, 112, 1030, 576);
    [640, 640 - 175, 640 + 175].forEach((lx) => {
      ctx.beginPath();
      ctx.moveTo(lx, 112);
      ctx.lineTo(lx, 688);
      ctx.stroke();
    });
  }

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createGymFloorTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `gym_floor_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141820';
  ctx.fillRect(0, 0, 1024, 640);

  // Crimson athletic zone highlight under racks + heavy rubber grid
  ctx.fillStyle = 'rgba(185, 28, 44, 0.28)';
  ctx.fillRect(48, 28, 928, 175);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 640);
    ctx.stroke();
  }
  for (let y = 0; y < 640; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  for (let i = 0; i < 5500; i++) {
    ctx.fillStyle = i % 5 === 0 ? 'rgba(200,50,70,0.24)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(hash2d(i, 1) * 1024, hash2d(i, 2) * 640, 2, 2);
  }

  // SportPro Sprint Turf Strip
  ctx.fillStyle = '#14532d';
  ctx.fillRect(60, 440, 904, 120);
  ctx.strokeStyle = '#C83246';
  ctx.lineWidth = 4;
  ctx.strokeRect(60, 440, 904, 120);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ['0m', '5m', '10m', '15m', '20m'].forEach((m, idx) => {
    const x = 110 + idx * 195;
    ctx.fillRect(x, 444, 3, 112);
    ctx.fillText(m, x + 10, 510);
  });

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

// ---------------------------------------------------------------------------
// 5. PARKING LOT & AVENUE ASPHALT (Albedo + Normal + Wet-Sheen Roughness)
// ---------------------------------------------------------------------------
export function createParkingLotTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `parking_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;
  const W = 768;
  const H = 1536;

  ctx.fillStyle = '#1e232b';
  ctx.fillRect(0, 0, W, H);

  // Subtle tire-wear driving lane darkening & sunlit damp patches
  const laneGrad = ctx.createLinearGradient(230, 0, 538, 0);
  laneGrad.addColorStop(0, 'rgba(0,0,0,0)');
  laneGrad.addColorStop(0.25, 'rgba(10,12,16,0.28)');
  laneGrad.addColorStop(0.5, 'rgba(38,44,54,0.12)');
  laneGrad.addColorStop(0.75, 'rgba(10,12,16,0.28)');
  laneGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = laneGrad;
  ctx.fillRect(230, 0, 308, H);

  // Fine mineral asphalt speckle
  for (let i = 0; i < 12000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.038)' : 'rgba(0,0,0,0.1)';
    ctx.fillRect(hash2d(i, 1) * W, hash2d(i, 2) * H, 2, 2);
  }

  // Crisp white parking stall bay lines (left & right columns)
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.88)';
  ctx.lineWidth = 6;
  for (let y = 78; y <= H - 78; y += 84) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(242, y);
    ctx.moveTo(W - 242, y);
    ctx.lineTo(W - 22, y);
    ctx.stroke();
  }

  // Curb outer edge line
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Yellow dashed central lane divider
  ctx.save();
  ctx.setLineDash([34, 26]);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(W / 2, 110);
  ctx.lineTo(W / 2, H - 110);
  ctx.stroke();
  ctx.restore();

  // Pedestrian Zebra Crosswalks at North & South parking transitions
  [34, H - 70].forEach((zy) => {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    for (let zx = 250; zx <= W - 266; zx += 34) {
      ctx.fillRect(zx, zy, 18, 36);
    }
  });

  // Directional painted arrows in driving aisle
  [310, 768, 1226].forEach((ay, idx) => {
    const dir = idx % 2 === 0 ? 1 : -1;
    const ax = W / 2 + (dir > 0 ? -52 : 52);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.65)';
    ctx.beginPath();
    ctx.moveTo(ax, ay - 22 * dir);
    ctx.lineTo(ax - 16, ay + 10 * dir);
    ctx.lineTo(ax - 5, ay + 10 * dir);
    ctx.lineTo(ax - 5, ay + 34 * dir);
    ctx.lineTo(ax + 5, ay + 34 * dir);
    ctx.lineTo(ax + 5, ay + 10 * dir);
    ctx.lineTo(ax + 16, ay + 10 * dir);
    ctx.closePath();
    ctx.fill();
  });

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createRoadAsphaltTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `road_asphalt_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2028';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(hash2d(i, 4) * 512, hash2d(i, 7) * 512, 2, 2);
  }

  // White shoulder edge lines
  ctx.fillStyle = 'rgba(241,245,249,0.72)';
  ctx.fillRect(0, 18, 512, 6);
  ctx.fillRect(0, 488, 512, 6);

  // Yellow dashed centerline
  ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
  for (let x = 16; x < 512; x += 64) {
    ctx.fillRect(x, 252, 34, 8);
  }

  return registerTex(key, canvas, { repeatX: 14, repeatY: 1, anisotropy });
}

export function createAsphaltNormalMap(anisotropy = 4): THREE.CanvasTexture {
  return buildNormalMapFromHeight(
    `asphalt_nrm_v3_${anisotropy}`,
    256,
    2.4,
    (x, y) => hash2d(x, y) * 0.8 + hash2d(Math.floor(x / 3), Math.floor(y / 3)) * 0.2,
    { repeatX: 6, repeatY: 10, anisotropy }
  );
}

export function createAsphaltRoughnessMap(anisotropy = 4): THREE.CanvasTexture {
  return buildRoughnessMap(
    `asphalt_rgh_v3_${anisotropy}`,
    256,
    (x, y) => {
      // Smooth damp/sheen patches + granular dry zones matching aerial sunset specular reflection
      const macro =
        Math.sin((x / 256) * Math.PI * 4) * Math.cos((y / 256) * Math.PI * 4) * 0.14;
      return 0.42 + macro + hash2d(x, y) * 0.16;
    },
    { repeatX: 4, repeatY: 8, anisotropy }
  );
}

// ---------------------------------------------------------------------------
// 6. BOTANICAL BARK & PALM FROND ALPHA TEXTURES
// ---------------------------------------------------------------------------
export function createBarkTexture(isPalm = false, anisotropy = 4): THREE.CanvasTexture {
  const key = `bark_v3_${isPalm ? 'palm' : 'oak'}_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isPalm ? '#715641' : '#584130';
  ctx.fillRect(0, 0, 256, 512);

  if (isPalm) {
    for (let y = 0; y < 512; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? 'rgba(42,28,18,0.45)' : 'rgba(180,145,112,0.18)';
      ctx.fillRect(0, y, 256, 5);
    }
  } else {
    for (let i = 0; i < 650; i++) {
      const x = hash2d(i, 3) * 256;
      const y = hash2d(i, 9) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(30,20,12,0.42)' : 'rgba(130,104,78,0.22)';
      ctx.fillRect(x, y, 2 + hash2d(i, 12) * 3, 18 + hash2d(i, 17) * 24);
    }
  }

  return registerTex(key, canvas, { repeatX: 1, repeatY: 3, anisotropy });
}

export function createPalmFrondTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `palm_frond_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);

  // Central rachis stem
  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 510);
  ctx.lineTo(128, 18);
  ctx.stroke();

  // Feathery pinnate leaflets along both sides
  for (let y = 36; y < 485; y += 14) {
    const t = 1 - y / 512;
    const span = 110 * Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92);
    [-1, 1].forEach((side) => {
      ctx.fillStyle = y % 28 === 0 ? '#15803d' : '#16a34a';
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * span * 0.65, y - 16, 128 + side * span, y - 4);
      ctx.quadraticCurveTo(128 + side * span * 0.5, y + 6, 128, y + 8);
      ctx.closePath();
      ctx.fill();
    });
  }

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

// ---------------------------------------------------------------------------
// 7. POOL MOSAIC FLOOR + WATER CAUSTICS + NORMAL RIPPLE MAP
// ---------------------------------------------------------------------------
export function createPoolTilesTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `pool_tiles_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0369a1';
  ctx.fillRect(0, 0, 1024, 512);

  // Ceramic mosaic tile grid
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < 1024; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Dark FINA competition lane center-lines with 'T' turn targets
  ctx.fillStyle = '#082f49';
  const lanes = 8;
  for (let l = 0; l < lanes; l++) {
    const cy = ((l + 0.5) / lanes) * 512;
    ctx.fillRect(72, cy - 5, 880, 10);
    ctx.fillRect(72, cy - 18, 12, 36);
    ctx.fillRect(940, cy - 18, 12, 36);
  }

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createPoolWaterTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `pool_water_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 150; i++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(
      hash2d(i, 1) * 512,
      hash2d(i, 2) * 512,
      18 + hash2d(i, 3) * 20,
      7 + hash2d(i, 4) * 10,
      hash2d(i, 5) * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  return registerTex(key, canvas, { repeatX: 3, repeatY: 2, anisotropy });
}

export function createPoolNormalMap(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  return buildNormalMapFromHeight(
    `pool_water_nrm_v3_${anisotropy}`,
    size,
    4.5,
    (x, y) => {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      return (
        Math.sin(u * 4 + Math.cos(v * 3)) * 0.35 +
        Math.cos(v * 5 - Math.sin(u * 3)) * 0.35 +
        Math.sin((u + v) * 6) * 0.2
      );
    },
    { repeatX: 4, repeatY: 3, anisotropy }
  );
}

// ---------------------------------------------------------------------------
// 8. ATHLETICS TRACK TEXTURE & DIGITAL SCREEN / SIGNAGE TEXTURES
// ---------------------------------------------------------------------------
export function createAthleticsTrackTexture(anisotropy = 4): THREE.CanvasTexture {
  const key = `tartan_track_v3_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e5e2c';
  ctx.fillRect(0, 0, 1024, 640);

  ctx.fillStyle = '#b93822';
  ctx.beginPath();
  ctx.roundRect(48, 48, 928, 544, 272);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 2.5;
  for (let l = 0; l < 8; l++) {
    const pad = 48 + l * 16;
    ctx.beginPath();
    ctx.roundRect(pad, pad, 1024 - pad * 2, 640 - pad * 2, Math.max(40, 272 - l * 16));
    ctx.stroke();
  }

  ctx.fillStyle = '#237f3e';
  ctx.beginPath();
  ctx.roundRect(184, 184, 656, 272, 136);
  ctx.fill();

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createSportProSignTexture(label = 'SPORTPRO', anisotropy = 4): THREE.CanvasTexture {
  const key = `sign_v3_${label}_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#080b12';
  ctx.fillRect(0, 0, 1536, 384);

  // Architectural brushed border + modern crimson accent rail
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 1536, 16);
  ctx.fillStyle = '#C83246';
  ctx.fillRect(0, 352, 1536, 22);

  // Iconic Crimson Geometric S Emblem
  ctx.fillStyle = '#C83246';
  ctx.beginPath();
  ctx.moveTo(135, 92);
  ctx.lineTo(295, 92);
  ctx.lineTo(262, 158);
  ctx.lineTo(175, 158);
  ctx.lineTo(276, 222);
  ctx.lineTo(242, 294);
  ctx.lineTo(98, 294);
  ctx.lineTo(128, 228);
  ctx.lineTo(212, 228);
  ctx.lineTo(114, 162);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 156px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 340, 198);

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createSmartScreenTexture(title = 'SPORTPRO LIVE', anisotropy = 4): THREE.CanvasTexture {
  const key = `screen_v3_${title}_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#060a12';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#C83246';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#C83246';
  ctx.fillRect(24, 24, 464, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(title, 38, 52);

  const colors = ['#2E8B6D', '#5A9BE2', '#C68A32', '#C83246'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(36, 92 + i * 36, 440, 20);
    ctx.fillStyle = colors[i];
    ctx.fillRect(36, 92 + i * 36, 180 + i * 62, 20);
  }

  return registerTex(key, canvas, { anisotropy, clamp: true });
}

export function createFabricNormalMap(anisotropy = 4): THREE.CanvasTexture {
  return buildNormalMapFromHeight(
    `fabric_nrm_${anisotropy}`,
    128,
    1.8,
    (x, y) => ((x % 4 < 2) !== (y % 4 < 2) ? 0.85 : 0.25),
    { repeatX: 6, repeatY: 6, anisotropy }
  );
}

export function createAthleteJerseyTexture(
  primaryColor = '#111827',
  accentColor = '#C83246',
  anisotropy = 4
): THREE.CanvasTexture {
  const key = `jersey_v3_${primaryColor}_${accentColor}_${anisotropy}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 512; y += 5) {
    for (let x = 0; x < 512; x += 5) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 512, 28);
  ctx.fillRect(20, 0, 20, 512);
  ctx.fillRect(472, 0, 20, 512);

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(222, 110);
  ctx.lineTo(295, 110);
  ctx.lineTo(283, 138);
  ctx.lineTo(244, 138);
  ctx.lineTo(286, 164);
  ctx.lineTo(272, 196);
  ctx.lineTo(212, 196);
  ctx.lineTo(224, 168);
  ctx.lineTo(260, 168);
  ctx.lineTo(216, 140);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'italic 800 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPORTPRO', 256, 236);

  ctx.fillStyle = accentColor;
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('10', 256, 326);

  return registerTex(key, canvas, { anisotropy, clamp: true });
}
