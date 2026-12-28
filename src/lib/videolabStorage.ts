import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  VideoLabEventClip,
  VideoLabKeyboardShortcuts,
  VideoLabReport,
  VideoLabSportKind,
  VideoLabTagCategory,
  VideoLabVideoAsset,
  VideoLabVisibility,
  VideoLabWorkspaceState,
} from '../types/videolab';
import { formatTimecode } from './videoLabUtils';

export const DEFAULT_VIDEOLAB_SHORTCUTS: VideoLabKeyboardShortcuts = {
  playPause: 'Space',
  frameBack: 'ArrowLeft',
  frameForward: 'ArrowRight',
  jumpBack: 'KeyJ',
  jumpForward: 'KeyL',
  markIn: 'KeyI',
  markOut: 'KeyO',
  toggleLoop: 'KeyR',
  captureFrame: 'KeyC',
  resetZoom: 'KeyZ',
  fullscreen: 'KeyF',
};

export const STARTER_21_TAG_CATEGORIES: VideoLabTagCategory[] = [
  { id: 'tag_goles', label: 'Goles', subcategory: 'Definición', phase: 'Organización Ofensiva', color: '#2E8B6D', defaultTeamSide: 'Propio', preRollSec: 6, postRollSec: 5, hotkey: '1' },
  { id: 'tag_remates', label: 'Remates', subcategory: 'Finalización', phase: 'Organización Ofensiva', color: '#389877', defaultTeamSide: 'Propio', preRollSec: 5, postRollSec: 4, hotkey: '2' },
  { id: 'tag_centros', label: 'Centros', subcategory: 'Envío al área', phase: 'Organización Ofensiva', color: '#4A8FE2', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 4, hotkey: '3' },
  { id: 'tag_pases', label: 'Pases', subcategory: 'Progresión / Ruptura', phase: 'Organización Ofensiva', color: '#5A9BE2', defaultTeamSide: 'Propio', preRollSec: 3, postRollSec: 4, hotkey: '4' },
  { id: 'tag_perdidas', label: 'Pérdidas', subcategory: 'Pérdida en inicio/zona', phase: 'Transición Defensiva', color: '#C83246', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 6, hotkey: '5' },
  { id: 'tag_recuperaciones', label: 'Recuperaciones', subcategory: 'Recuperación activa', phase: 'Transición Defensiva', color: '#2B9377', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 5, hotkey: '6' },
  { id: 'tag_intercepciones', label: 'Intercepciones', subcategory: 'Lectura línea de pase', phase: 'Organización Defensiva', color: '#3B7DDD', defaultTeamSide: 'Propio', preRollSec: 3, postRollSec: 4, hotkey: '7' },
  { id: 'tag_despejes', label: 'Despejes', subcategory: 'Resolución aérea/área', phase: 'Organización Defensiva', color: '#8A94A6', defaultTeamSide: 'Propio', preRollSec: 3, postRollSec: 4, hotkey: '8' },
  { id: 'tag_duelos', label: 'Duelos', subcategory: '1v1 Ofensivo / Defensivo', phase: 'Individual / Técnica', color: '#C68A32', defaultTeamSide: 'Propio', preRollSec: 3, postRollSec: 4, hotkey: '9' },
  { id: 'tag_faltas', label: 'Faltas', subcategory: 'Infracción táctica/área', phase: 'Organización Defensiva', color: '#B45348', defaultTeamSide: 'Neutro', preRollSec: 4, postRollSec: 4 },
  { id: 'tag_presion', label: 'Presión', subcategory: 'Bloque / Pressing tras pérdida', phase: 'Transición Defensiva', color: '#C83246', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 6 },
  { id: 'tag_trans_of', label: 'Transición ofensiva', subcategory: 'Cambio de chip ataque', phase: 'Transición Ofensiva', color: '#2E8B6D', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 7 },
  { id: 'tag_trans_def', label: 'Transición defensiva', subcategory: 'Repliegue / Vigilancias', phase: 'Transición Defensiva', color: '#C68A32', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 6 },
  { id: 'tag_salida', label: 'Salida desde el fondo', subcategory: 'Inicio bajo presión', phase: 'Organización Ofensiva', color: '#3B7DDD', defaultTeamSide: 'Propio', preRollSec: 5, postRollSec: 7 },
  { id: 'tag_construccion', label: 'Construcción', subcategory: 'Juego posicional / Progresión', phase: 'Organización Ofensiva', color: '#4E86D6', defaultTeamSide: 'Propio', preRollSec: 5, postRollSec: 7 },
  { id: 'tag_ataque_banda', label: 'Ataque por banda', subcategory: 'Amplitud / Doblaje exterior', phase: 'Organización Ofensiva', color: '#3D9984', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 6 },
  { id: 'tag_ataque_central', label: 'Ataque central', subcategory: 'Carril interior / 3er hombre', phase: 'Organización Ofensiva', color: '#6E7CE0', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 6 },
  { id: 'tag_contraataques', label: 'Contraataques', subcategory: 'Ataque directo vertical', phase: 'Transición Ofensiva', color: '#2E8B6D', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 7 },
  { id: 'tag_abp', label: 'Acciones de pelota parada', subcategory: 'Córner / Tiro libre / Lateral', phase: 'ABP / Balón Parado', color: '#735EC2', defaultTeamSide: 'Propio', preRollSec: 5, postRollSec: 8 },
  { id: 'tag_errores_def', label: 'Errores defensivos', subcategory: 'Desajuste / Intervalo / Marca', phase: 'Organización Defensiva', color: '#C94040', defaultTeamSide: 'Propio', preRollSec: 5, postRollSec: 6 },
  { id: 'tag_positivas', label: 'Acciones positivas', subcategory: 'Acierto técnico-táctico', phase: 'Individual / Técnica', color: '#2E8B6D', defaultTeamSide: 'Propio', preRollSec: 4, postRollSec: 5 },
];

const IDB_NAME = 'sportpro_videolab_media_v1';
const IDB_STORE = 'video_blobs';

function openVideoBlobDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVideoBlobLocal(key: string, file: Blob): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openVideoBlobDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(file, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal if browser denies IndexedDB quota
  }
}

export async function getVideoBlobUrlLocal(key: string): Promise<string | null> {
  if (typeof indexedDB === 'undefined' || !key) return null;
  try {
    const db = await openVideoBlobDB();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function deleteVideoBlobLocal(key: string): Promise<void> {
  if (typeof indexedDB === 'undefined' || !key) return;
  try {
    const db = await openVideoBlobDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function extractVideoThumbnailAndDuration(
  file: File
): Promise<{ durationSec: number; thumbnailDataUrl?: string }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    let done = false;
    const finish = (durationSec: number, thumbnailDataUrl?: string) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(objectUrl);
      resolve({ durationSec, thumbnailDataUrl });
    };

    const timer = window.setTimeout(() => finish(90), 5000);

    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : 90;
      video.currentTime = Math.min(2, dur * 0.15);
    };

    video.onseeked = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : 90;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, 320, 180);
          finish(dur, canvas.toDataURL('image/jpeg', 0.72));
          return;
        }
      } catch {
        // ignore thumbnail error
      }
      finish(dur);
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      finish(90);
    };
  });
}

export interface ServerStorageStatus {
  institutionId: string;
  usedBytes: number;
  quotaBytes: number;
  fileCount: number;
  reachable: boolean;
}

export async function fetchServerVideoStorage(
  institutionId: string,
  actorRole: string,
  athleteId?: string
): Promise<ServerStorageStatus> {
  try {
    const qs = new URLSearchParams({ actorRole });
    if (athleteId) qs.set('athleteId', athleteId);
    const res = await fetch(`/api/videolab/storage/${encodeURIComponent(institutionId)}?${qs.toString()}`);
    if (!res.ok) {
      return { institutionId, usedBytes: 0, quotaBytes: 5 * 1024 ** 3, fileCount: 0, reachable: false };
    }
    const data = (await res.json()) as {
      usedBytes?: number;
      quotaBytes?: number;
      fileCount?: number;
    };
    return {
      institutionId,
      usedBytes: data.usedBytes ?? 0,
      quotaBytes: data.quotaBytes ?? 5 * 1024 ** 3,
      fileCount: data.fileCount ?? 0,
      reachable: true,
    };
  } catch {
    return { institutionId, usedBytes: 0, quotaBytes: 5 * 1024 ** 3, fileCount: 0, reachable: false };
  }
}

export async function uploadVideoChunked(params: {
  file: File;
  institutionId: string;
  actorUid: string;
  actorRole: string;
  visibility: VideoLabVisibility;
  allowedAthleteIds: string[];
  signal?: AbortSignal;
  onProgress?: (pct: number, uploadedBytes: number, totalBytes: number) => void;
}): Promise<{
  storageMode: 'server_chunked' | 'indexeddb';
  serverFileId?: string;
  streamUrl?: string;
  localMediaKey?: string;
}> {
  const { file, institutionId, actorUid, actorRole, visibility, allowedAthleteIds, signal, onProgress } = params;
  const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB chunks
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));

  // Always save an IndexedDB mirror if file <= 250 MB for snappy local scrub/offline resilience
  let localKey: string | undefined;
  if (file.size <= 250 * 1024 * 1024) {
    localKey = `vblob_${institutionId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await saveVideoBlobLocal(localKey, file);
  }

  try {
    const initRes = await fetch('/api/videolab/upload/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        institutionId,
        fileName: file.name,
        mimeType: file.type || 'video/mp4',
        totalSizeBytes: file.size,
        totalChunks,
        actorUid,
        actorRole,
        visibility,
        allowedAthleteIds,
      }),
    });

    if (!initRes.ok) {
      const errData = (await initRes.json().catch(() => ({}))) as { error?: string };
      if (initRes.status === 400 || initRes.status === 403 || initRes.status === 413) {
        throw new Error(errData.error || 'No se pudo iniciar la carga del video.');
      }
      throw new Error('BACKEND_UNAVAILABLE');
    }

    const { uploadId } = (await initRes.json()) as { uploadId: string };
    let uploadedBytes = 0;

    for (let idx = 0; idx < totalChunks; idx += 1) {
      if (signal?.aborted) {
        throw new Error('Carga cancelada por el usuario.');
      }
      const start = idx * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const slice = file.slice(start, end);
      const buf = await slice.arrayBuffer();

      const chunkRes = await fetch('/api/videolab/upload/chunk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-upload-id': uploadId,
          'x-chunk-index': String(idx),
        },
        signal,
        body: buf,
      });

      if (!chunkRes.ok) {
        const errData = (await chunkRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `Error subiendo fragmento ${idx + 1}/${totalChunks}`);
      }

      uploadedBytes = end;
      onProgress?.(Math.min(99, Math.round((uploadedBytes / file.size) * 100)), uploadedBytes, file.size);
    }

    const completeRes = await fetch('/api/videolab/upload/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ uploadId, institutionId }),
    });

    if (!completeRes.ok) {
      const errData = (await completeRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Error ensamblando video en servidor.');
    }

    const finished = (await completeRes.json()) as { fileId: string; streamUrl: string };
    onProgress?.(100, file.size, file.size);

    return {
      storageMode: 'server_chunked',
      serverFileId: finished.fileId,
      streamUrl: finished.streamUrl,
      localMediaKey: localKey,
    };
  } catch (err) {
    if (err instanceof Error && err.message !== 'BACKEND_UNAVAILABLE') {
      if (localKey) {
        // If failed due to permission/validation/abort, clean local mirror & rethrow
        if (
          err.message.includes('permiso') ||
          err.message.includes('Formato') ||
          err.message.includes('Cuota') ||
          err.message.includes('cancelada')
        ) {
          await deleteVideoBlobLocal(localKey);
          throw err;
        }
      } else {
        throw err;
      }
    }
    if (!localKey) {
      localKey = `vblob_${institutionId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await saveVideoBlobLocal(localKey, file);
    }
    onProgress?.(100, file.size, file.size);
    return {
      storageMode: 'indexeddb',
      localMediaKey: localKey,
    };
  }
}

export async function updateServerVideoVisibility(
  institutionId: string,
  fileId: string,
  actorRole: string,
  visibility: VideoLabVisibility,
  allowedAthleteIds: string[]
): Promise<void> {
  await fetch(`/api/videolab/files/${encodeURIComponent(institutionId)}/${encodeURIComponent(fileId)}/visibility`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actorRole, visibility, allowedAthleteIds }),
  }).catch(() => undefined);
}

export async function deleteServerVideoFile(
  institutionId: string,
  fileId: string,
  actorRole: string
): Promise<void> {
  await fetch(
    `/api/videolab/files/${encodeURIComponent(institutionId)}/${encodeURIComponent(fileId)}?actorRole=${encodeURIComponent(actorRole)}`,
    {
      method: 'DELETE',
      headers: { 'x-actor-role': actorRole },
    }
  ).catch(() => undefined);
}

export interface VideoLabAIResult {
  summary: string;
  verifiedObservations: Array<{ timestamp: string; observation: string; evidenceSource: string }>;
  tacticalInsights: string[];
  suggestedClipIds: string[];
  dataGaps: string[];
  reportDraftMarkdown: string;
  model?: string;
}

export async function callVideoLabAIAnalyze(payload: {
  taskType: 'qa' | 'tactical_report' | 'player_report' | 'rival_report' | 'suggest_clips' | 'analyze_frame';
  prompt: string;
  frameBase64Jpeg?: string;
  videoTimestampLabel?: string;
  context: Record<string, unknown>;
}): Promise<VideoLabAIResult> {
  const res = await fetch('/api/videolab/ai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { analysis?: VideoLabAIResult; error?: string };
  if (!res.ok || !data.analysis) {
    throw new Error(data.error || `Error del servicio de análisis IA (HTTP ${res.status})`);
  }
  return data.analysis;
}

/**
 * Deterministic multi-sport broadcast pitch/court simulation rendered on HTML5 Canvas
 * when no external MP4/WebM/YouTube source is attached to a session.
 */
export function drawTacticalBroadcastSimFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  label: string,
  sportKind: VideoLabSportKind = 'Fútbol',
  isSecondaryCam = false
): void {
  ctx.clearRect(0, 0, w, h);

  // Surface base color by sport
  const isWoodCourt = sportKind === 'Básquet' || sportKind === 'Vóley';
  const isBlueTurf = sportKind === 'Hockey';

  if (isWoodCourt) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5a3d24');
    grad.addColorStop(0.5, '#6e4c2e');
    grad.addColorStop(1, '#52361f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (isBlueTurf) {
    ctx.fillStyle = '#0f3854';
    ctx.fillRect(0, 0, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0c2619');
    grad.addColorStop(0.5, '#123623');
    grad.addColorStop(1, '#091f14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle mowed stripes
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 12; i += 2) {
      ctx.fillRect((i * w) / 12, 0, w / 12, h);
    }
  }

  // Subtle camera perspective inset box
  const padX = isSecondaryCam ? w * 0.08 : w * 0.055;
  const padY = isSecondaryCam ? h * 0.11 : h * 0.095;
  const fw = w - padX * 2;
  const fh = h - padY * 2;

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(1.5, w * 0.002);
  ctx.strokeRect(padX, padY, fw, fh);

  // Center line & circle
  ctx.beginPath();
  ctx.moveTo(w / 2, padY);
  ctx.lineTo(w / 2, padY + fh);
  ctx.stroke();

  if (sportKind !== 'Vóley' && sportKind !== 'Tenis') {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(fw, fh) * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!isWoodCourt && sportKind !== 'Tenis') {
    // Penalty boxes
    const boxW = fw * 0.15;
    const boxH = fh * 0.54;
    ctx.strokeRect(padX, h / 2 - boxH / 2, boxW, boxH);
    ctx.strokeRect(padX + fw - boxW, h / 2 - boxH / 2, boxW, boxH);
  }

  // Deterministic tactical motion synced to timeSec
  const t = timeSec * 0.55;
  const homeOffsets =
    sportKind === 'Básquet' || sportKind === 'Vóley'
      ? [
          [0.18, 0.5],
          [0.32, 0.25],
          [0.34, 0.72],
          [0.48, 0.35],
          [0.52, 0.65],
        ]
      : [
          [0.1, 0.5],
          [0.24, 0.2],
          [0.22, 0.4],
          [0.22, 0.6],
          [0.24, 0.8],
          [0.42, 0.5],
          [0.48, 0.28],
          [0.5, 0.72],
          [0.68, 0.22],
          [0.72, 0.5],
          [0.68, 0.78],
        ];

  const drawToken = (nx: number, ny: number, fill: string, text: string) => {
    const px = padX + Math.max(0.03, Math.min(0.97, nx)) * fw;
    const py = padY + Math.max(0.05, Math.min(0.95, ny)) * fh;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(8, w * 0.011), 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(9, Math.round(w * 0.0095))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, py + 0.5);
  };

  homeOffsets.forEach(([bx, by], i) => {
    const waveX = Math.sin(t + i * 0.6) * 0.045;
    const waveY = Math.cos(t * 0.8 + i * 0.9) * 0.035;
    drawToken(bx + waveX, by + waveY, '#C83246', String(i + 1));
    drawToken(1 - bx - waveX * 0.9, 1 - by + waveY * 0.8, '#3B7DDD', String(i + 1));
  });

  // Ball
  const ballX = padX + (0.5 + Math.sin(t * 1.15) * 0.26) * fw;
  const ballY = padY + (0.5 + Math.cos(t * 0.92) * 0.24) * fh;
  ctx.beginPath();
  ctx.arc(ballX, ballY, Math.max(5, w * 0.0065), 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Broadcast lower-left info tag (clean matte dark)
  ctx.fillStyle = 'rgba(9,13,20,0.78)';
  ctx.fillRect(14, 14, Math.min(w - 28, 360), 26);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.strokeRect(14, 14, Math.min(w - 28, 360), 26);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${isSecondaryCam ? 'CÁM 2 · ' : 'TÁCTICA · '}${label.slice(0, 34)} · ${formatTimecode(timeSec, true)}`,
    22,
    27
  );
}

/**
 * Exports a real downloadable WebM compilation video from the selected clips
 * using HTMLVideoElement or the tactical simulation canvas via MediaRecorder.
 */
export async function exportClipsWebMReel(params: {
  title: string;
  video: VideoLabVideoAsset;
  videoUrl: string | null;
  clips: VideoLabEventClip[];
  onProgress?: (label: string, pct: number) => void;
}): Promise<void> {
  const { title, video, videoUrl, clips, onProgress } = params;
  if (clips.length === 0) throw new Error('Selecciona al menos un clip para exportar.');
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Tu navegador no soporta MediaRecorder para exportar WebM.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar el lienzo de exportación.');

  const stream = canvas.captureStream(24);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  let hiddenVideo: HTMLVideoElement | null = null;
  if (videoUrl) {
    hiddenVideo = document.createElement('video');
    hiddenVideo.src = videoUrl;
    hiddenVideo.muted = true;
    hiddenVideo.crossOrigin = 'anonymous';
    hiddenVideo.playsInline = true;
    await new Promise<void>((resolve, reject) => {
      if (!hiddenVideo) return reject();
      hiddenVideo.onloadedmetadata = () => resolve();
      hiddenVideo.onerror = () => reject(new Error('No se pudo cargar la fuente de video para renderizado WebM.'));
    });
  }

  recorder.start(250);

  try {
    for (let i = 0; i < clips.length; i += 1) {
      const clip = clips[i];
      const clipDur = Math.max(1.5, Math.min(20, clip.endSec - clip.startSec));
      onProgress?.(`Renderizando clip ${i + 1}/${clips.length}: ${clip.tag}`, Math.round((i / clips.length) * 100));

      // 1.2s clean slate card
      ctx.fillStyle = '#090D14';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#C83246';
      ctx.fillRect(80, 290, 6, 130);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 34px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}. ${clip.title || clip.tag}`, 110, 335);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 20px ui-monospace, monospace';
      ctx.fillText(
        `${formatTimecode(clip.startSec)} – ${formatTimecode(clip.endSec)} · ${clip.phase} · ${clip.players.join(', ') || 'Equipo'}`,
        110,
        380
      );
      if (clip.description || clip.comment) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '400 18px sans-serif';
        ctx.fillText((clip.description || clip.comment || '').slice(0, 90), 110, 418);
      }
      await new Promise((r) => setTimeout(r, 900));

      if (hiddenVideo) {
        hiddenVideo.currentTime = clip.startSec;
        await hiddenVideo.play().catch(() => undefined);
        const startPerf = performance.now();
        while (performance.now() - startPerf < clipDur * 1000) {
          ctx.drawImage(hiddenVideo, 0, 0, 1280, 720);
          ctx.fillStyle = 'rgba(9,13,20,0.72)';
          ctx.fillRect(20, 666, 520, 34);
          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 14px ui-monospace, monospace';
          ctx.fillText(`${clip.tag} · ${formatTimecode(hiddenVideo.currentTime)}`, 34, 688);
          await new Promise((r) => setTimeout(r, 42));
        }
        hiddenVideo.pause();
      } else {
        const steps = Math.ceil(clipDur * 15);
        for (let s = 0; s < steps; s += 1) {
          const simTime = clip.startSec + (s / 15);
          drawTacticalBroadcastSimFrame(ctx, 1280, 720, simTime, video.title, video.sportKind, false);
          await new Promise((r) => setTimeout(r, 66));
        }
      }
    }
  } finally {
    recorder.stop();
  }

  await new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  onProgress?.('Compilación WebM finalizada', 100);
  const outBlob = new Blob(chunks, { type: 'video/webm' });
  const url = URL.createObjectURL(outBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_')}_VideoLab.webm`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportClipsEDL(title: string, clips: VideoLabEventClip[], fps = 25): void {
  const toSmpte = (sec: number) => {
    const safe = Math.max(0, sec);
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = Math.floor(safe % 60);
    const frames = Math.floor((safe - Math.floor(safe)) * fps);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
  };

  let recOffset = 0;
  const lines = [`TITLE: ${title}`, 'FCM: NON-DROP FRAME', ''];
  clips.forEach((c, idx) => {
    const dur = Math.max(1, c.endSec - c.startSec);
    const num = String(idx + 1).padStart(3, '0');
    lines.push(
      `${num}  AX       V     C        ${toSmpte(c.startSec)} ${toSmpte(c.endSec)} ${toSmpte(recOffset)} ${toSmpte(recOffset + dur)}`
    );
    lines.push(`* FROM CLIP NAME: ${c.title || c.tag}`);
    if (c.description || c.comment) {
      lines.push(`* COMMENT: ${(c.description || c.comment).replace(/\n/g, ' ')}`);
    }
    recOffset += dur;
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_')}.edl`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportClipsCSV(title: string, clips: VideoLabEventClip[]): void {
  const headers = ['Inicio', 'Fin', 'Duracion(s)', 'Titulo', 'Categoria', 'Subcategoria', 'Fase', 'Equipo', 'Periodo', 'Resultado', 'Jugadores', 'Descripcion', 'Comentario'];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = clips.map((c) => [
    formatTimecode(c.startSec),
    formatTimecode(c.endSec),
    Math.max(1, Math.round(c.endSec - c.startSec)),
    c.title,
    c.tag,
    c.subcategory || '',
    c.phase,
    c.teamSide,
    c.period,
    c.outcome,
    c.players.join(', '),
    c.description,
    c.comment,
  ]);
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VideoLab_${title.replace(/[^a-z0-9]/gi, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportClipsXML(title: string, clips: VideoLabEventClip[]): void {
  const escXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const instances = clips
    .map(
      (c, i) => `  <instance>
    <ID>${i + 1}</ID>
    <start>${c.startSec.toFixed(2)}</start>
    <end>${c.endSec.toFixed(2)}</end>
    <code>${escXml(c.tag)}</code>
    <label><group>Fase</group><text>${escXml(c.phase)}</text></label>
    <label><group>Equipo</group><text>${escXml(c.teamSide)}</text></label>
    <label><group>Periodo</group><text>${escXml(c.period)}</text></label>
    <free_text>${escXml(c.description || c.comment)}</free_text>
  </instance>`
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<file>\n  <SORT_INFO><sort_type>sort order</sort_type></SORT_INFO>\n  <ALL_INSTANCES>\n${instances}\n  </ALL_INSTANCES>\n</file>`;
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VideoLab_${title.replace(/[^a-z0-9]/gi, '_')}.xml`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface VideoLabReportPdfMeta {
  crestDataUrl?: string;
  crestInitials?: string;
  teamName?: string;
  playerName?: string;
  matchDate?: string;
  trackingSummaryRows?: string[][];
}

export function exportVideoLabReportPDF(
  report: VideoLabReport,
  clips: VideoLabEventClip[],
  institutionName: string,
  meta?: VideoLabReportPdfMeta
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(9, 13, 20);
  doc.rect(0, 0, 297, 32, 'F');

  let textStartX = 14;
  if (meta?.crestDataUrl) {
    try {
      doc.addImage(meta.crestDataUrl, 'PNG', 12, 5, 20, 20);
      textStartX = 36;
    } catch {
      textStartX = 14;
    }
  } else if (meta?.crestInitials) {
    doc.setFillColor(200, 50, 70);
    doc.roundedRect(12, 6, 18, 18, 3, 3, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.text(meta.crestInitials.slice(0, 3).toUpperCase(), 21, 17, { align: 'center' });
    textStartX = 35;
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(`VIDEOANÁLISIS PRO — ${report.title}`, textStartX, 14);
  doc.setFontSize(8.5);
  doc.setTextColor(190, 200, 215);
  const metaParts = [
    institutionName,
    meta?.teamName ? `Equipo: ${meta.teamName}` : '',
    meta?.playerName ? `Jugador: ${meta.playerName}` : '',
    `Fecha: ${meta?.matchDate || report.createdAtISO.slice(0, 10)}`,
    `Tipo: ${report.kind.toUpperCase()}`,
  ].filter(Boolean);
  doc.text(metaParts.join(' · '), textStartX, 22);
  if (report.subtitle) {
    doc.setFontSize(8);
    doc.text(report.subtitle, textStartX, 28);
  }

  doc.setTextColor(20, 30, 45);
  doc.setFontSize(10);
  doc.text(`Resumen Ejecutivo: ${report.summary || 'Sin resumen.'}`, 14, 41, { maxWidth: 268 });
  doc.text(`Observaciones & Conclusiones del Entrenador: ${report.conclusions || '—'}`, 14, 55, { maxWidth: 268 });

  let nextY = 67;
  if (meta?.trackingSummaryRows && meta.trackingSummaryRows.length > 0) {
    autoTable(doc, {
      startY: nextY,
      head: [['Jugador', 'Equipo', 'Muestras', 'Distancia', 'Vel. Media', 'Vel. Máxima', 'Confianza']],
      body: meta.trackingSummaryRows,
      styles: { fontSize: 8, cellPadding: 2.2 },
      headStyles: { fillColor: [59, 125, 221], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [241, 245, 249] },
    });
    const lastTbl = doc as unknown as { lastAutoTable?: { finalY?: number } };
    nextY = (lastTbl.lastAutoTable?.finalY ?? nextY) + 8;
  }

  const rows = clips.map((c, idx) => [
    String(idx + 1),
    `${formatTimecode(c.startSec)}–${formatTimecode(c.endSec)}`,
    c.title || c.tag,
    c.tag,
    c.teamSide,
    c.outcome,
    c.players.join(', ') || '—',
    c.description || c.comment || '—',
  ]);

  autoTable(doc, {
    startY: nextY,
    head: [['#', 'Tiempo', 'Clip', 'Categoría', 'Foco', 'Valoración', 'Jugadores', 'Observación']],
    body: rows,
    styles: { fontSize: 8, cellPadding: 2.3 },
    headStyles: { fillColor: [200, 50, 70], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  if (report.capturedFrames.length > 0) {
    doc.addPage();
    doc.setFontSize(13);
    doc.text('Fotogramas Destacados, Dibujos Tácticos & Seguimiento', 14, 16);
    let x = 14;
    let y = 24;
    report.capturedFrames.slice(0, 4).forEach((frame, idx) => {
      try {
        doc.addImage(frame.dataUrl, 'PNG', x, y, 128, 72);
        doc.setFontSize(8.5);
        doc.text(`${frame.timeLabel} · ${frame.title}`, x, y + 77);
        if (idx % 2 === 0) {
          x = 154;
        } else {
          x = 14;
          y += 88;
        }
      } catch {
        // Skip corrupt frame image
      }
    });
  }

  doc.save(`VideoAnalisisPRO_${report.title.replace(/[^a-z0-9]/gi, '_')}.pdf`);
}

export function exportWorkspaceJSON(ws: VideoLabWorkspaceState): void {
  const blob = new Blob([JSON.stringify(ws, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VideoLabPRO_${ws.institutionId}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function getWorkspaceStorageKey(institutionId: string): string {
  return `sportpro_videolab_pro_v3_${institutionId}`;
}

export function buildInitialVideoLabWorkspace(
  institutionId: string,
  _institutionName: string
): VideoLabWorkspaceState {
  const now = new Date().toISOString();
  return {
    institutionId,
    folders: [],
    videos: [],
    tagCategories: STARTER_21_TAG_CATEGORIES,
    bookmarks: [],
    clips: [],
    compilations: [],
    telestrations: [],
    telestrationSequences: [],
    tacticalAnalyses: [],
    playerDossiers: [],
    rivalDossiers: [],
    setPieces: [],
    trackingSamples: [],
    playerTracks: [],
    fieldCalibrations: [],
    tacticalLinks: [],
    reports: [],
    playlists: [],
    shortcuts: DEFAULT_VIDEOLAB_SHORTCUTS,
    jumpSeconds: 5,
    updatedAtISO: now,
  };
}

export function loadVideoLabWorkspace(
  institutionId: string,
  institutionName: string
): VideoLabWorkspaceState {
  const key = getWorkspaceStorageKey(institutionId);
  const empty = buildInitialVideoLabWorkspace(institutionId, institutionName);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VideoLabWorkspaceState>;
      if (parsed && Array.isArray(parsed.videos) && Array.isArray(parsed.clips)) {
        return {
          ...empty,
          ...parsed,
          institutionId,
          tagCategories:
            Array.isArray(parsed.tagCategories) && parsed.tagCategories.length > 0
              ? parsed.tagCategories
              : STARTER_21_TAG_CATEGORIES,
          shortcuts: {
            ...DEFAULT_VIDEOLAB_SHORTCUTS,
            ...(parsed.shortcuts || {}),
          },
          jumpSeconds: typeof parsed.jumpSeconds === 'number' && parsed.jumpSeconds > 0 ? parsed.jumpSeconds : 5,
        };
      }
    }
  } catch {
    // Fallback to empty workspace
  }
  return empty;
}

export function saveVideoLabWorkspace(ws: VideoLabWorkspaceState): void {
  try {
    const key = getWorkspaceStorageKey(ws.institutionId);
    const updated: VideoLabWorkspaceState = {
      ...ws,
      updatedAtISO: new Date().toISOString(),
    };
    setCloudLocalItem(key, JSON.stringify(updated));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-videolab-updated', { detail: { institutionId: ws.institutionId } }));
    }
  } catch {
    // Handle storage quota overflow gracefully (metadata stays in React state & Firestore if signed in)
  }
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
