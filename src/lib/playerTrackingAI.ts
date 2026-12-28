import {
  FieldCalibration,
  PlayerTrackKeyframe,
  PlayerTrackTarget,
  TacticalLinkDistance,
  VideoLabPoint,
  VideoLabTelestrationStroke,
} from '../types/videolab';

export const CV_WIDTH = 320;
export const CV_HEIGHT = 180;
const SIG_BINS = 48; // 24 H-weighted bins + 12 S bins + 12 V bins
const TPL_W = 14;
const TPL_H = 18;

export interface TrackingTemplateState {
  anchorSignature: number[];
  runningSignature: number[];
  grayTemplate: Float32Array;
  grassHue: number; // 0..360 or -1 if no clear grass field
  grassDetected: boolean;
  lastVx: number; // % width per frame
  lastVy: number; // % height per frame
}

export interface FrameMatchResult {
  found: boolean;
  reacquired: boolean;
  x: number; // 0..100
  y: number; // 0..100
  w: number; // 0..100
  h: number; // 0..100
  confidence: number; // 0..1
  nextTemplate: TrackingTemplateState;
}

export interface TrackAnalyticsMetrics {
  keyframeCount: number;
  durationSec: number;
  avgConfidence: number;
  totalDistPct: number;
  totalDistMeters: number | null;
  avgSpeedValue: number | null;
  maxSpeedValue: number | null;
  speedUnit: 'km/h' | 'mph';
  peakSpeedTimeSec: number | null;
  zoneShares: { defensiva: number; media: number; ofensiva: number };
  heatmap: number[][]; // 5 rows x 8 cols normalized 0..1
}

export interface CollectiveMetricsSnapshot {
  activePlayerCount: number;
  teamCounts: { propio: number; rival: number; neutro: number };
  widthPct: number;
  depthPct: number;
  widthMeters: number | null;
  depthMeters: number | null;
  lineHeightsPct: { defensa: number | null; media: number | null; ataque: number | null };
  interLineGapsPct: { defToMid: number | null; midToAtt: number | null };
  interLineGapsMeters: { defToMid: number | null; midToAtt: number | null };
  estimatedShape: string;
  freeSpaceGrid: number[][]; // 5 rows x 8 cols, 1 = completely open, 0 = heavily occupied
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0.0001) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hueDistance(h1: number, h2: number): number {
  const d = Math.abs(h1 - h2);
  return Math.min(d, 360 - d);
}

function isGrassPixel(h: number, s: number, v: number, grassHue: number): boolean {
  if (grassHue < 0) return false;
  return hueDistance(h, grassHue) < 28 && s > 0.22 && v > 0.14 && v < 0.88;
}

export function captureAnalysisFrame(
  source: HTMLVideoElement | HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement
): ImageData | null {
  try {
    if (source instanceof HTMLVideoElement) {
      if (source.readyState < 2 || source.videoWidth === 0 || source.videoHeight === 0) return null;
    } else if (source.width === 0 || source.height === 0) {
      return null;
    }
    if (targetCanvas.width !== CV_WIDTH) targetCanvas.width = CV_WIDTH;
    if (targetCanvas.height !== CV_HEIGHT) targetCanvas.height = CV_HEIGHT;
    const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(source, 0, 0, CV_WIDTH, CV_HEIGHT);
    return ctx.getImageData(0, 0, CV_WIDTH, CV_HEIGHT);
  } catch {
    // Tainted cross-origin canvas/video throws SecurityError
    return null;
  }
}

export function detectDominantGrassHue(img: ImageData): { hue: number; detected: boolean } {
  const bins = new Float32Array(36); // 10-degree bins
  const data = img.data;
  let greenSamples = 0;
  let totalSamples = 0;

  for (let i = 0; i < data.length; i += 16) {
    const [h, s, v] = rgbToHsv(data[i], data[i + 1], data[i + 2]);
    totalSamples += 1;
    if (h >= 55 && h <= 165 && s >= 0.2 && v >= 0.16 && v <= 0.86) {
      const bi = clamp(Math.floor(h / 10), 0, 35);
      bins[bi] += 1;
      greenSamples += 1;
    }
  }

  let bestBin = -1;
  let bestCount = 0;
  for (let b = 0; b < 36; b += 1) {
    if (bins[b] > bestCount) {
      bestCount = bins[b];
      bestBin = b;
    }
  }

  const ratio = totalSamples > 0 ? greenSamples / totalSamples : 0;
  if (bestBin >= 0 && ratio >= 0.2) {
    return { hue: bestBin * 10 + 5, detected: true };
  }
  return { hue: -1, detected: false };
}

export function extractAppearanceSignature(
  img: ImageData,
  cxPct: number,
  cyPct: number,
  wPct: number,
  hPct: number,
  grassHue: number
): { signature: number[]; fgRatio: number } {
  const hist = new Float32Array(SIG_BINS);
  const cx = (cxPct / 100) * CV_WIDTH;
  const cy = (cyPct / 100) * CV_HEIGHT;
  const halfW = Math.max(2, ((wPct / 100) * CV_WIDTH) / 2);
  const halfH = Math.max(3, ((hPct / 100) * CV_HEIGHT) / 2);
  const x0 = clamp(Math.floor(cx - halfW), 0, CV_WIDTH - 1);
  const x1 = clamp(Math.ceil(cx + halfW), 0, CV_WIDTH - 1);
  const y0 = clamp(Math.floor(cy - halfH), 0, CV_HEIGHT - 1);
  const y1 = clamp(Math.ceil(cy + halfH), 0, CV_HEIGHT - 1);

  let weightSum = 0;
  let fgCount = 0;
  let pixCount = 0;

  for (let y = y0; y <= y1; y += 1) {
    const ny = (y - cy) / halfH;
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x - cx) / halfW;
      const distSq = nx * nx + ny * ny;
      if (distSq > 1.35) continue;

      const idx = (y * CV_WIDTH + x) * 4;
      const [h, s, v] = rgbToHsv(img.data[idx], img.data[idx + 1], img.data[idx + 2]);
      pixCount += 1;
      const isGrass = isGrassPixel(h, s, v, grassHue);
      if (!isGrass) fgCount += 1;

      const centerWeight = Math.exp(-distSq * 1.15);
      const fgWeight = grassHue >= 0 ? (isGrass ? 0.14 : 1.0) : 1.0;
      const w = centerWeight * fgWeight;

      const hBin = clamp(Math.floor((h / 360) * 24), 0, 23);
      const sBin = 24 + clamp(Math.floor(s * 12), 0, 11);
      const vBin = 36 + clamp(Math.floor(v * 12), 0, 11);

      hist[hBin] += w * 1.25;
      hist[sBin] += w * 0.7;
      hist[vBin] += w * 0.7;
      weightSum += w * 2.65;
    }
  }

  const inv = weightSum > 0.0001 ? 1 / weightSum : 1;
  const sig: number[] = new Array(SIG_BINS);
  for (let i = 0; i < SIG_BINS; i += 1) {
    sig[i] = Number((hist[i] * inv).toFixed(4));
  }
  return { signature: sig, fgRatio: pixCount > 0 ? fgCount / pixCount : 0 };
}

export function compactSignatureForStorage(sig: number[]): number[] {
  return sig.map((v) => Number(v.toFixed(3)));
}

export function bhattacharyyaSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  // Normalize each segment independently so H, S, V contribute proportionally
  const segs: Array<[number, number]> = [
    [0, 24],
    [24, 36],
    [36, 48],
  ];
  const weights = [0.46, 0.27, 0.27];
  let total = 0;
  for (let si = 0; si < segs.length; si += 1) {
    const [start, end] = segs[si];
    let sumA = 0;
    let sumB = 0;
    for (let i = start; i < Math.min(end, len); i += 1) {
      sumA += Math.max(0, a[i]);
      sumB += Math.max(0, b[i]);
    }
    if (sumA <= 0.00001 || sumB <= 0.00001) continue;
    let bc = 0;
    for (let i = start; i < Math.min(end, len); i += 1) {
      bc += Math.sqrt((Math.max(0, a[i]) / sumA) * (Math.max(0, b[i]) / sumB));
    }
    total += bc * weights[si];
  }
  return clamp(total, 0, 1);
}

export function extractGrayTemplate(
  img: ImageData,
  cxPct: number,
  cyPct: number,
  wPct: number,
  hPct: number
): Float32Array {
  const tpl = new Float32Array(TPL_W * TPL_H);
  const cx = (cxPct / 100) * CV_WIDTH;
  const cy = (cyPct / 100) * CV_HEIGHT;
  const boxW = Math.max(4, (wPct / 100) * CV_WIDTH);
  const boxH = Math.max(6, (hPct / 100) * CV_HEIGHT);

  for (let ty = 0; ty < TPL_H; ty += 1) {
    const fy = cy - boxH / 2 + ((ty + 0.5) / TPL_H) * boxH;
    const py = clamp(Math.round(fy), 0, CV_HEIGHT - 1);
    for (let tx = 0; tx < TPL_W; tx += 1) {
      const fx = cx - boxW / 2 + ((tx + 0.5) / TPL_W) * boxW;
      const px = clamp(Math.round(fx), 0, CV_WIDTH - 1);
      const idx = (py * CV_WIDTH + px) * 4;
      tpl[ty * TPL_W + tx] =
        0.299 * img.data[idx] + 0.587 * img.data[idx + 1] + 0.114 * img.data[idx + 2];
    }
  }
  return tpl;
}

function computeNcc(a: Float32Array, b: Float32Array): number {
  const n = a.length;
  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < n; i += 1) {
    meanA += a[i];
    meanB += b[i];
  }
  meanA /= n;
  meanB /= n;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i += 1) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const den = Math.sqrt(denA * denB);
  if (den < 1e-4) return 0.5;
  return clamp((num / den + 1) * 0.5, 0, 1);
}

/**
 * When the user clicks a point on a paused frame, snap a bounding box around the
 * local non-grass foreground pixels (player silhouette) if a field background is detected.
 */
export function snapBoxAtPoint(
  img: ImageData,
  clickXPct: number,
  clickYPct: number
): { x: number; y: number; w: number; h: number; signature: number[] } {
  const { hue: grassHue, detected } = detectDominantGrassHue(img);
  let x = clickXPct;
  let y = clickYPct;
  let w = 4.2;
  let h = 11.5;

  if (detected) {
    const cx = (clickXPct / 100) * CV_WIDTH;
    const cy = (clickYPct / 100) * CV_HEIGHT;
    const rX = Math.round(CV_WIDTH * 0.032);
    const rY = Math.round(CV_HEIGHT * 0.075);

    let minX = CV_WIDTH;
    let maxX = 0;
    let minY = CV_HEIGHT;
    let maxY = 0;
    let count = 0;

    for (let py = clamp(Math.round(cy - rY), 0, CV_HEIGHT - 1); py <= clamp(Math.round(cy + rY), 0, CV_HEIGHT - 1); py += 1) {
      for (let px = clamp(Math.round(cx - rX), 0, CV_WIDTH - 1); px <= clamp(Math.round(cx + rX), 0, CV_WIDTH - 1); px += 1) {
        const idx = (py * CV_WIDTH + px) * 4;
        const [hv, sv, vv] = rgbToHsv(img.data[idx], img.data[idx + 1], img.data[idx + 2]);
        if (!isGrassPixel(hv, sv, vv, grassHue)) {
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          count += 1;
        }
      }
    }

    if (count >= 14 && maxX > minX + 2 && maxY > minY + 4) {
      const snappedW = ((maxX - minX + 4) / CV_WIDTH) * 100;
      const snappedH = ((maxY - minY + 6) / CV_HEIGHT) * 100;
      if (snappedW >= 2.2 && snappedW <= 10 && snappedH >= 5 && snappedH <= 26) {
        x = ((minX + maxX) / 2 / CV_WIDTH) * 100;
        y = ((minY + maxY) / 2 / CV_HEIGHT) * 100;
        w = snappedW;
        h = snappedH;
      }
    }
  }

  const { signature } = extractAppearanceSignature(img, x, y, w, h, grassHue);
  return {
    x: Number(clamp(x, 2, 98).toFixed(2)),
    y: Number(clamp(y, 4, 96).toFixed(2)),
    w: Number(clamp(w, 2.2, 16).toFixed(2)),
    h: Number(clamp(h, 5, 30).toFixed(2)),
    signature: compactSignatureForStorage(signature),
  };
}

export function extractBoxSignature(
  img: ImageData,
  cxPct: number,
  cyPct: number,
  wPct: number,
  hPct: number
): number[] {
  const { hue: grassHue } = detectDominantGrassHue(img);
  const { signature } = extractAppearanceSignature(img, cxPct, cyPct, wPct, hPct, grassHue);
  return compactSignatureForStorage(signature);
}

export function initTrackingTemplateState(
  img: ImageData,
  kf: PlayerTrackKeyframe,
  persistedSignature?: number[]
): TrackingTemplateState {
  const { hue, detected } = detectDominantGrassHue(img);
  const { signature } = extractAppearanceSignature(img, kf.x, kf.y, kf.w, kf.h, hue);
  const anchor = persistedSignature && persistedSignature.length === SIG_BINS ? persistedSignature : signature;
  return {
    anchorSignature: [...anchor],
    runningSignature: [...signature],
    grayTemplate: extractGrayTemplate(img, kf.x, kf.y, kf.w, kf.h),
    grassHue: hue,
    grassDetected: detected,
    lastVx: 0,
    lastVy: 0,
  };
}

export function trackBoxInFrame(
  img: ImageData,
  prevKf: PlayerTrackKeyframe,
  state: TrackingTemplateState
): FrameMatchResult {
  const predX = clamp(prevKf.x + state.lastVx * 0.72, 2, 98);
  const predY = clamp(prevKf.y + state.lastVy * 0.72, 4, 96);

  const evalCandidate = (cx: number, cy: number, radiusNorm: number, reidMode: boolean) => {
    const { signature, fgRatio } = extractAppearanceSignature(
      img,
      cx,
      cy,
      prevKf.w,
      prevKf.h,
      state.grassHue
    );
    const simAnchor = bhattacharyyaSimilarity(signature, state.anchorSignature);
    const simRun = bhattacharyyaSimilarity(signature, state.runningSignature);
    const histScore = reidMode ? simAnchor * 0.75 + simRun * 0.25 : simAnchor * 0.55 + simRun * 0.45;
    const gray = extractGrayTemplate(img, cx, cy, prevKf.w, prevKf.h);
    const nccScore = computeNcc(gray, state.grayTemplate);
    const fgScore = state.grassDetected ? clamp(0.35 + (fgRatio / 0.35) * 0.65, 0.35, 1) : 0.78;
    const distPenalty = clamp(radiusNorm * (reidMode ? 0.06 : 0.11), 0, 0.15);
    const score = reidMode
      ? histScore * 0.62 + nccScore * 0.24 + fgScore * 0.14 - distPenalty
      : histScore * 0.46 + nccScore * 0.40 + fgScore * 0.14 - distPenalty;
    return { score, signature, gray };
  };

  // Coarse-to-fine local search (wider adaptive window for small/fast players)
  const localRadiusX = Math.max(5.0, prevKf.w * 1.55);
  const localRadiusY = Math.max(4.6, prevKf.h * 0.72);
  let best = { x: predX, y: predY, score: -1, sig: state.runningSignature, gray: state.grayTemplate };

  const gridSteps = 4;
  const stepX = localRadiusX / gridSteps;
  const stepY = localRadiusY / gridSteps;
  for (let iy = -gridSteps; iy <= gridSteps; iy += 1) {
    for (let ix = -gridSteps; ix <= gridSteps; ix += 1) {
      const cx = clamp(predX + ix * stepX, 2, 98);
      const cy = clamp(predY + iy * stepY, 4, 96);
      const rn = Math.hypot(ix / gridSteps, iy / gridSteps);
      const res = evalCandidate(cx, cy, rn, false);
      if (res.score > best.score) {
        best = { x: cx, y: cy, score: res.score, sig: res.signature, gray: res.gray };
      }
    }
  }

  // Fine refinement pass around local peak
  const fineBaseX = best.x;
  const fineBaseY = best.y;
  for (let iy = -1; iy <= 1; iy += 1) {
    for (let ix = -1; ix <= 1; ix += 1) {
      if (ix === 0 && iy === 0) continue;
      const cx = clamp(fineBaseX + ix * (stepX * 0.45), 2, 98);
      const cy = clamp(fineBaseY + iy * (stepY * 0.45), 4, 96);
      const rn = Math.hypot((cx - predX) / localRadiusX, (cy - predY) / localRadiusY);
      const res = evalCandidate(cx, cy, rn, false);
      if (res.score > best.score) {
        best = { x: cx, y: cy, score: res.score, sig: res.signature, gray: res.gray };
      }
    }
  }

  // If occluded/weak, run wider re-identification sweep weighted toward anchor appearance
  let reacquired = false;
  if (best.score < 0.45) {
    const wideRX = Math.max(12.0, prevKf.w * 3.0);
    const wideRY = Math.max(10.0, prevKf.h * 1.35);
    let wideBest = best;
    for (let iy = -4; iy <= 4; iy += 1) {
      for (let ix = -4; ix <= 4; ix += 1) {
        const cx = clamp(predX + (ix / 4) * wideRX, 2, 98);
        const cy = clamp(predY + (iy / 4) * wideRY, 4, 96);
        const rn = Math.hypot(ix / 4, iy / 4);
        const res = evalCandidate(cx, cy, rn, true);
        if (res.score > wideBest.score) {
          wideBest = { x: cx, y: cy, score: res.score, sig: res.signature, gray: res.gray };
        }
      }
    }
    if (wideBest.score >= 0.39) {
      best = wideBest;
      reacquired = true;
    }
  }

  const found = best.score >= 0.36;
  if (!found) {
    return {
      found: false,
      reacquired: false,
      x: prevKf.x,
      y: prevKf.y,
      w: prevKf.w,
      h: prevKf.h,
      confidence: Number(clamp(best.score, 0, 1).toFixed(2)),
      nextTemplate: {
        ...state,
        lastVx: state.lastVx * 0.4,
        lastVy: state.lastVy * 0.4,
      },
    };
  }

  // Smooth EMA update only when confidence is strong (prevents template drift during occlusion)
  const alpha = best.score >= 0.65 ? 0.16 : 0.04;
  const nextRunning = state.runningSignature.map((v, i) => v * (1 - alpha) + best.sig[i] * alpha);
  const nextGray = new Float32Array(state.grayTemplate.length);
  for (let i = 0; i < nextGray.length; i += 1) {
    nextGray[i] = state.grayTemplate[i] * (1 - alpha) + best.gray[i] * alpha;
  }

  const vx = best.x - prevKf.x;
  const vy = best.y - prevKf.y;

  return {
    found: true,
    reacquired,
    x: Number(best.x.toFixed(2)),
    y: Number(best.y.toFixed(2)),
    w: prevKf.w,
    h: prevKf.h,
    confidence: Number(clamp(best.score, 0, 1).toFixed(2)),
    nextTemplate: {
      ...state,
      runningSignature: nextRunning,
      grayTemplate: nextGray,
      lastVx: state.lastVx * 0.35 + vx * 0.65,
      lastVy: state.lastVy * 0.35 + vy * 0.65,
    },
  };
}

// ============================================================================
// INTERPOLATION, CALIBRATION & ANALYTICS
// ============================================================================

export function interpolateTrackBox(
  track: PlayerTrackTarget,
  timeSec: number,
  toleranceSec = 0.75
): PlayerTrackKeyframe | null {
  const kfs = track.keyframes;
  if (!kfs || kfs.length === 0) return null;
  if (kfs.length === 1) {
    return Math.abs(kfs[0].timeSec - timeSec) <= Math.max(toleranceSec, 2.5) ? kfs[0] : null;
  }
  const sorted = [...kfs].sort((a, b) => a.timeSec - b.timeSec);
  if (timeSec < sorted[0].timeSec) {
    return sorted[0].timeSec - timeSec <= toleranceSec ? sorted[0] : null;
  }
  const last = sorted[sorted.length - 1];
  if (timeSec > last.timeSec) {
    return timeSec - last.timeSec <= toleranceSec ? last : null;
  }

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (timeSec >= a.timeSec && timeSec <= b.timeSec) {
      const span = Math.max(0.0001, b.timeSec - a.timeSec);
      const r = (timeSec - a.timeSec) / span;
      return {
        timeSec,
        x: a.x + (b.x - a.x) * r,
        y: a.y + (b.y - a.y) * r,
        w: a.w + (b.w - a.w) * r,
        h: a.h + (b.h - a.h) * r,
        confidence: a.confidence + (b.confidence - a.confidence) * r,
        source: r < 0.5 ? a.source : b.source,
      };
    }
  }
  return null;
}

export function getMetersPerNormalizedUnit(calibration: FieldCalibration | undefined): number | null {
  if (!calibration || calibration.knownMeters <= 0) return null;
  const dx = (calibration.p2.x - calibration.p1.x) * (16 / 9);
  const dy = calibration.p2.y - calibration.p1.y;
  const normDist = Math.hypot(dx, dy);
  if (normDist < 0.5) return null;
  return calibration.knownMeters / normDist;
}

export function computeDistanceMeters(
  p1: VideoLabPoint,
  p2: VideoLabPoint,
  calibration: FieldCalibration | undefined
): number | null {
  const mPerUnit = getMetersPerNormalizedUnit(calibration);
  if (!mPerUnit) return null;
  const dx = (p2.x - p1.x) * (16 / 9);
  const dy = p2.y - p1.y;
  return Math.hypot(dx, dy) * mPerUnit;
}

export function computeInstantSpeedAt(
  track: PlayerTrackTarget,
  timeSec: number,
  calibration: FieldCalibration | undefined
): { value: number; unit: 'km/h' | 'mph' } | null {
  if (!calibration) return null;
  const a = interpolateTrackBox(track, Math.max(0, timeSec - 0.35), 0.5);
  const b = interpolateTrackBox(track, timeSec + 0.35, 0.5);
  if (!a || !b || Math.abs(b.timeSec - a.timeSec) < 0.08) return null;
  const distM = computeDistanceMeters(a, b, calibration);
  if (distM === null) return null;
  const mps = distM / Math.abs(b.timeSec - a.timeSec);
  const kmh = clamp(mps * 3.6, 0, 42);
  const value = calibration.speedUnit === 'mph' ? kmh * 0.621371 : kmh;
  return { value: Number(value.toFixed(1)), unit: calibration.speedUnit };
}

export function computeTrackMetrics(
  track: PlayerTrackTarget,
  calibration: FieldCalibration | undefined
): TrackAnalyticsMetrics {
  const kfs = [...track.keyframes].sort((a, b) => a.timeSec - b.timeSec);
  const heatRows = 5;
  const heatCols = 8;
  const heatmap = Array.from({ length: heatRows }, () => Array<number>(heatCols).fill(0));
  const unit = calibration?.speedUnit || 'km/h';

  if (kfs.length === 0) {
    return {
      keyframeCount: 0,
      durationSec: 0,
      avgConfidence: 0,
      totalDistPct: 0,
      totalDistMeters: calibration ? 0 : null,
      avgSpeedValue: calibration ? 0 : null,
      maxSpeedValue: calibration ? 0 : null,
      speedUnit: unit,
      peakSpeedTimeSec: null,
      zoneShares: { defensiva: 0, media: 0, ofensiva: 0 },
      heatmap,
    };
  }

  let confSum = 0;
  let totalDistPct = 0;
  let totalDistMeters = 0;
  let maxSpeedKmh = 0;
  let peakSpeedTimeSec: number | null = null;
  let zDef = 0;
  let zMid = 0;
  let zOff = 0;

  for (let i = 0; i < kfs.length; i += 1) {
    const k = kfs[i];
    confSum += k.confidence;
    if (k.x < 33.3) zDef += 1;
    else if (k.x < 66.6) zMid += 1;
    else zOff += 1;

    const r = clamp(Math.floor((k.y / 100) * heatRows), 0, heatRows - 1);
    const c = clamp(Math.floor((k.x / 100) * heatCols), 0, heatCols - 1);
    heatmap[r][c] += 1;

    if (i > 0) {
      const prev = kfs[i - 1];
      const dt = Math.max(0.04, k.timeSec - prev.timeSec);
      const dPct = Math.hypot(k.x - prev.x, k.y - prev.y);
      totalDistPct += dPct;

      if (calibration) {
        const dM = computeDistanceMeters(prev, k, calibration) ?? 0;
        totalDistMeters += dM;
        const speedKmh = clamp((dM / dt) * 3.6, 0, 42);
        if (speedKmh > maxSpeedKmh) {
          maxSpeedKmh = speedKmh;
          peakSpeedTimeSec = k.timeSec;
        }
      }
    }
  }

  let maxHeat = 1;
  for (let r = 0; r < heatRows; r += 1) {
    for (let c = 0; c < heatCols; c += 1) {
      if (heatmap[r][c] > maxHeat) maxHeat = heatmap[r][c];
    }
  }
  for (let r = 0; r < heatRows; r += 1) {
    for (let c = 0; c < heatCols; c += 1) {
      heatmap[r][c] = Number((heatmap[r][c] / maxHeat).toFixed(2));
    }
  }

  const durationSec = Math.max(0, kfs[kfs.length - 1].timeSec - kfs[0].timeSec);
  const avgSpeedKmh = durationSec > 0.2 ? (totalDistMeters / durationSec) * 3.6 : 0;
  const factor = unit === 'mph' ? 0.621371 : 1;

  return {
    keyframeCount: kfs.length,
    durationSec: Number(durationSec.toFixed(1)),
    avgConfidence: Number((confSum / kfs.length).toFixed(2)),
    totalDistPct: Number(totalDistPct.toFixed(1)),
    totalDistMeters: calibration ? Number(totalDistMeters.toFixed(1)) : null,
    avgSpeedValue: calibration ? Number((avgSpeedKmh * factor).toFixed(1)) : null,
    maxSpeedValue: calibration ? Number((maxSpeedKmh * factor).toFixed(1)) : null,
    speedUnit: unit,
    peakSpeedTimeSec,
    zoneShares: {
      defensiva: Math.round((zDef / kfs.length) * 100),
      media: Math.round((zMid / kfs.length) * 100),
      ofensiva: Math.round((zOff / kfs.length) * 100),
    },
    heatmap,
  };
}

export function computeCollectiveMetrics(
  tracks: PlayerTrackTarget[],
  timeSec: number,
  calibration: FieldCalibration | undefined
): CollectiveMetricsSnapshot {
  const rows = 5;
  const cols = 8;
  const occupancy = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  const teamCounts = { propio: 0, rival: 0, neutro: 0 };

  const activePoints: Array<{ x: number; y: number; side: 'Propio' | 'Rival' | 'Neutro' }> = [];
  for (const t of tracks) {
    const pos = interpolateTrackBox(t, timeSec, 1.2);
    if (!pos) continue;
    activePoints.push({ x: pos.x, y: pos.y, side: t.teamSide });
    if (t.teamSide === 'Propio') teamCounts.propio += 1;
    else if (t.teamSide === 'Rival') teamCounts.rival += 1;
    else teamCounts.neutro += 1;

    const r = clamp(Math.floor((pos.y / 100) * rows), 0, rows - 1);
    const c = clamp(Math.floor((pos.x / 100) * cols), 0, cols - 1);
    occupancy[r][c] += 1;
  }

  const freeSpaceGrid = occupancy.map((row) =>
    row.map((val) => Number(clamp(1 - val * 0.5, 0, 1).toFixed(2)))
  );

  const own = activePoints.filter((p) => p.side !== 'Rival');
  const pool = own.length >= 2 ? own : activePoints;

  if (pool.length < 2) {
    return {
      activePlayerCount: activePoints.length,
      teamCounts,
      widthPct: 0,
      depthPct: 0,
      widthMeters: calibration ? 0 : null,
      depthMeters: calibration ? 0 : null,
      lineHeightsPct: { defensa: null, media: null, ataque: null },
      interLineGapsPct: { defToMid: null, midToAtt: null },
      interLineGapsMeters: { defToMid: null, midToAtt: null },
      estimatedShape: 'Insuficientes jugadores rastreados',
      freeSpaceGrid,
    };
  }

  const xs = pool.map((p) => p.x).sort((a, b) => a - b);
  const ys = pool.map((p) => p.y).sort((a, b) => a - b);
  const depthPct = Number((xs[xs.length - 1] - xs[0]).toFixed(1));
  const widthPct = Number((ys[ys.length - 1] - ys[0]).toFixed(1));

  const mPerUnit = getMetersPerNormalizedUnit(calibration);
  const widthMeters = mPerUnit ? Number((widthPct * mPerUnit).toFixed(1)) : null;
  const depthMeters = mPerUnit ? Number((depthPct * (16 / 9) * mPerUnit).toFixed(1)) : null;

  // Cluster into up to 3 horizontal lines along X
  const defLine: number[] = [];
  const midLine: number[] = [];
  const attLine: number[] = [];
  const span = Math.max(1, xs[xs.length - 1] - xs[0]);
  pool.forEach((p) => {
    const rel = (p.x - xs[0]) / span;
    if (rel < 0.33) defLine.push(p.x);
    else if (rel < 0.67) midLine.push(p.x);
    else attLine.push(p.x);
  });

  const avg = (arr: number[]) => (arr.length ? Number((arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(1)) : null);
  const dAvg = avg(defLine);
  const mAvg = avg(midLine);
  const aAvg = avg(attLine);

  const defToMid = dAvg !== null && mAvg !== null ? Number(Math.abs(mAvg - dAvg).toFixed(1)) : null;
  const midToAtt = mAvg !== null && aAvg !== null ? Number(Math.abs(aAvg - mAvg).toFixed(1)) : null;

  return {
    activePlayerCount: activePoints.length,
    teamCounts,
    widthPct,
    depthPct,
    widthMeters,
    depthMeters,
    lineHeightsPct: { defensa: dAvg, media: mAvg, ataque: aAvg },
    interLineGapsPct: { defToMid, midToAtt },
    interLineGapsMeters: {
      defToMid: mPerUnit && defToMid !== null ? Number((defToMid * (16 / 9) * mPerUnit).toFixed(1)) : null,
      midToAtt: mPerUnit && midToAtt !== null ? Number((midToAtt * (16 / 9) * mPerUnit).toFixed(1)) : null,
    },
    estimatedShape:
      defLine.length + midLine.length + attLine.length >= 3
        ? `${defLine.length}-${midLine.length}-${attLine.length}`
        : `${pool.length} jugadores en cuadro`,
    freeSpaceGrid,
  };
}

// ============================================================================
// REAL ANNOTATED VIDEO EXPORT (WebM via canvas.captureStream + MediaRecorder)
// ============================================================================

function drawAnnotatedOverlayOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  tracks: PlayerTrackTarget[],
  links: TacticalLinkDistance[],
  calibration: FieldCalibration | undefined,
  strokes: VideoLabTelestrationStroke[]
): void {
  const px = (xPct: number) => (xPct / 100) * w;
  const py = (yPct: number) => (yPct / 100) * h;

  // 1) Visible Telestration Strokes
  for (const s of strokes) {
    if (s.visible === false) continue;
    if (timeSec < s.startSec || timeSec > s.endSec) continue;
    if (!s.points.length) continue;
    ctx.save();
    ctx.globalAlpha = s.opacity;
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = Math.max(2, (s.strokeWidth * w) / 480);
    ctx.lineCap = 'round';
    const p0 = s.points[0];
    const p1 = s.points[s.points.length - 1];

    if (s.tool === 'freehand' || s.tool === 'trajectory') {
      if (s.tool === 'trajectory') ctx.setLineDash([8, 6]);
      ctx.beginPath();
      s.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(px(pt.x), py(pt.y));
        else ctx.lineTo(px(pt.x), py(pt.y));
      });
      ctx.stroke();
    } else if (s.tool === 'line' || s.tool === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(px(p0.x), py(p0.y));
      ctx.lineTo(px(p1.x), py(p1.y));
      ctx.stroke();
    } else if (s.tool === 'curve') {
      const mx = (px(p0.x) + px(p1.x)) / 2;
      const my = Math.min(py(p0.y), py(p1.y)) - Math.abs(px(p1.x) - px(p0.x)) * 0.25;
      ctx.beginPath();
      ctx.moveTo(px(p0.x), py(p0.y));
      ctx.quadraticCurveTo(mx, my, px(p1.x), py(p1.y));
      ctx.stroke();
    } else if (s.tool === 'circle') {
      const r = Math.hypot(px(p1.x) - px(p0.x), py(p1.y) - py(p0.y));
      ctx.beginPath();
      ctx.arc(px(p0.x), py(p0.y), Math.max(10, r), 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.tool === 'rect' || s.tool === 'color_zone' || s.tool === 'pressure_zone') {
      const rx = Math.min(px(p0.x), px(p1.x));
      const ry = Math.min(py(p0.y), py(p1.y));
      const rw = Math.abs(px(p1.x) - px(p0.x));
      const rh = Math.abs(py(p1.y) - py(p0.y));
      if (s.tool !== 'rect') {
        ctx.globalAlpha = s.opacity * 0.28;
        ctx.fillRect(rx, ry, rw, rh);
        ctx.globalAlpha = s.opacity;
      }
      ctx.strokeRect(rx, ry, rw, rh);
    } else if (s.tool === 'text' || s.tool === 'marker') {
      ctx.font = `700 ${Math.round(w * 0.017)}px sans-serif`;
      ctx.fillStyle = 'rgba(9,13,20,0.82)';
      const txt = s.text || 'Nota';
      const tw = ctx.measureText(txt).width + 14;
      ctx.fillRect(px(p0.x), py(p0.y) - 18, tw, 24);
      ctx.fillStyle = '#fff';
      ctx.fillText(txt, px(p0.x) + 7, py(p0.y));
    }
    ctx.restore();
  }

  // 2) Tactical Links & Passing Triangles
  for (const link of links) {
    if (timeSec < link.startSec || timeSec > link.endSec) continue;
    const pts = link.trackIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is PlayerTrackTarget => Boolean(t))
      .map((t) => interpolateTrackBox(t, timeSec, 0.8))
      .filter((k): k is PlayerTrackKeyframe => Boolean(k));
    if (pts.length < 2) continue;

    ctx.save();
    if (link.kind === 'triangle' && pts.length === 3) {
      ctx.fillStyle = `${link.color}28`;
      ctx.beginPath();
      ctx.moveTo(px(pts[0].x), py(pts[0].y + pts[0].h * 0.42));
      ctx.lineTo(px(pts[1].x), py(pts[1].y + pts[1].h * 0.42));
      ctx.lineTo(px(pts[2].x), py(pts[2].y + pts[2].h * 0.42));
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = link.color;
    ctx.lineWidth = Math.max(2, w * 0.0028);
    const pairs: Array<[PlayerTrackKeyframe, PlayerTrackKeyframe]> =
      link.kind === 'triangle' && pts.length === 3
        ? [
            [pts[0], pts[1]],
            [pts[1], pts[2]],
            [pts[2], pts[0]],
          ]
        : [[pts[0], pts[1]]];

    for (const [a, b] of pairs) {
      const x1 = px(a.x);
      const y1 = py(a.y + a.h * 0.42);
      const x2 = px(b.x);
      const y2 = py(b.y + b.h * 0.42);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (link.showDistance) {
        const dM = computeDistanceMeters(a, b, calibration);
        if (dM !== null) {
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const lbl = `${Math.round(dM)}m`;
          ctx.fillStyle = 'rgba(9,13,20,0.9)';
          ctx.fillRect(mx - 18, my - 9, 36, 18);
          ctx.fillStyle = '#fff';
          ctx.font = `700 ${Math.round(w * 0.012)}px monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(lbl, mx, my + 4);
        }
      }
    }
    ctx.restore();
  }

  // 3) Player Tracks & Indicators
  for (const track of tracks) {
    const pos = interpolateTrackBox(track, timeSec, 0.75);
    if (!pos) continue;
    const cx = px(pos.x);
    const cy = py(pos.y);
    const bw = px(pos.w);
    const bh = py(pos.h);
    const footY = cy + bh * 0.42;

    if (track.indicators.includes('trail')) {
      const past = track.keyframes.filter((k) => k.timeSec <= timeSec && k.timeSec >= timeSec - 4.5);
      if (past.length > 1) {
        ctx.save();
        ctx.strokeStyle = track.color;
        ctx.lineWidth = Math.max(2, w * 0.0028);
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        past.forEach((k, idx) => {
          const kx = px(k.x);
          const ky = py(k.y + k.h * 0.42);
          if (idx === 0) ctx.moveTo(kx, ky);
          else ctx.lineTo(kx, ky);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    if (track.indicators.includes('circle')) {
      ctx.save();
      ctx.strokeStyle = track.color;
      ctx.lineWidth = Math.max(2.5, w * 0.0034);
      ctx.beginPath();
      ctx.ellipse(cx, footY, Math.max(14, bw * 0.56), Math.max(6, bw * 0.2), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (track.indicators.includes('rect')) {
      ctx.save();
      ctx.strokeStyle = track.color;
      ctx.lineWidth = Math.max(2, w * 0.0026);
      ctx.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh);
      ctx.restore();
    }

    if (track.indicators.includes('silhouette')) {
      ctx.save();
      ctx.fillStyle = `${track.color}38`;
      ctx.strokeStyle = track.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, bw * 0.48, bh * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (track.indicators.includes('arrow')) {
      ctx.save();
      ctx.fillStyle = track.color;
      const ay = cy - bh * 0.58;
      ctx.beginPath();
      ctx.moveTo(cx, ay + 10);
      ctx.lineTo(cx - 7, ay - 2);
      ctx.lineTo(cx + 7, ay - 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const showName = track.indicators.includes('name');
    const showJersey = track.indicators.includes('jersey');
    const showBadge = track.indicators.includes('custom_badge');
    if (showName || showJersey || showBadge) {
      const speed = computeInstantSpeedAt(track, timeSec, calibration);
      const label = [showJersey && track.jerseyNumber ? `#${track.jerseyNumber}` : '', showName ? track.playerName : '']
        .filter(Boolean)
        .join(' ');
      const sub = speed ? `${speed.value} ${speed.unit}` : showBadge && track.roleLabel ? track.roleLabel : '';
      const plateX = cx;
      const plateY = cy - bh * 0.62 - (sub ? 28 : 16);
      ctx.save();
      ctx.font = `700 ${Math.round(w * 0.0125)}px sans-serif`;
      const textW = Math.max(ctx.measureText(label || 'Jugador').width, ctx.measureText(sub).width) + 16;
      const plateH = sub ? 32 : 18;
      ctx.fillStyle = 'rgba(17,23,34,0.92)';
      ctx.fillRect(plateX - textW / 2, plateY, textW, plateH);
      ctx.strokeStyle = track.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(plateX - textW / 2, plateY, textW, plateH);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(label || track.roleLabel || 'Jugador', plateX, plateY + 13);
      if (sub) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = `600 ${Math.round(w * 0.0105)}px monospace`;
        ctx.fillText(sub, plateX, plateY + 26);
      }
      ctx.restore();
    }
  }
}

export async function exportAnnotatedVideoWebM(params: {
  sourceEl: HTMLVideoElement | HTMLCanvasElement;
  startSec: number;
  endSec: number;
  tracks: PlayerTrackTarget[];
  links: TacticalLinkDistance[];
  calibration: FieldCalibration | undefined;
  strokes: VideoLabTelestrationStroke[];
  fileName: string;
  onProgress?: (pct: number) => void;
}): Promise<void> {
  const { sourceEl, startSec, endSec, tracks, links, calibration, strokes, fileName, onProgress } = params;
  const width = sourceEl instanceof HTMLVideoElement ? sourceEl.videoWidth || 960 : sourceEl.width || 960;
  const height = sourceEl instanceof HTMLVideoElement ? sourceEl.videoHeight || 540 : sourceEl.height || 540;
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = Math.min(1280, Math.max(640, width));
  exportCanvas.height = Math.round((exportCanvas.width / width) * height);
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear el lienzo de exportación.');

  if (typeof MediaRecorder === 'undefined' || !('captureStream' in exportCanvas)) {
    throw new Error('Tu navegador no soporta MediaRecorder para exportar video WebM.');
  }

  const stream = exportCanvas.captureStream(25);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const duration = Math.max(1, endSec - startSec);
  const fps = 20;
  const totalFrames = Math.ceil(duration * fps);
  const videoEl = sourceEl instanceof HTMLVideoElement ? sourceEl : null;
  const origTime = videoEl ? videoEl.currentTime : 0;
  const wasPaused = videoEl ? videoEl.paused : true;
  if (videoEl) videoEl.pause();

  const waitSeek = (v: HTMLVideoElement, t: number) =>
    new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        v.removeEventListener('seeked', finish);
        resolve();
      };
      v.addEventListener('seeked', finish);
      v.currentTime = t;
      window.setTimeout(finish, 320);
    });

  recorder.start();
  try {
    for (let i = 0; i <= totalFrames; i += 1) {
      const t = Math.min(endSec, startSec + i / fps);
      if (videoEl) {
        await waitSeek(videoEl, t);
      }
      ctx.drawImage(sourceEl, 0, 0, exportCanvas.width, exportCanvas.height);
      drawAnnotatedOverlayOnCanvas(
        ctx,
        exportCanvas.width,
        exportCanvas.height,
        t,
        tracks,
        links,
        calibration,
        strokes
      );
      onProgress?.(Math.round((i / totalFrames) * 100));
      await new Promise((r) => window.setTimeout(r, 12));
    }
  } finally {
    if (videoEl) {
      videoEl.currentTime = origTime;
      if (!wasPaused) void videoEl.play().catch(() => {});
    }
  }

  const blob = await new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.stop();
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName.replace(/[^a-z0-9_-]/gi, '_')}.webm`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
