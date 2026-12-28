import {
  EXERCISE_BLOCK_TYPES,
  ExerciseBlockType,
  ExerciseCatalogItem,
  ExerciseDifficulty,
  ExerciseLaterality,
  ExerciseType,
  normalizeExerciseItem,
} from './planningUtils';
import type { ExerciseAIProposalPayload } from '../components/modules/exercises/ExerciseAIAssistantModal';
import { getEmbedVideoInfo } from '../components/modules/exercises/exerciseMediaHelper';

export interface VideoKeyframeExtractionResult {
  frames: string[];
  durationSec: number;
  width: number;
  height: number;
}

export interface VideoExerciseAnalysisResponse {
  proposal: ExerciseAIProposalPayload;
  model: string;
  framesAnalyzed: number;
  videoDurationSec?: number;
  mediaAnalyzedType?: 'video' | 'image';
}

export function isLikelyImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('data:image/')) return true;
  if (/\.(jpe?g|png|webp|gif|bmp|avif)(\?|#|$)/i.test(trimmed)) return true;
  return false;
}

/**
 * Loads a local image File, data URL, or CORS-enabled image URL and converts it
 * into a compact JPEG data URL suitable for multimodal analysis.
 */
export async function extractImageDataUrl(
  source: File | string,
  maxWidth = 640
): Promise<string> {
  if (typeof document === 'undefined') {
    throw new Error('La lectura de imágenes solo está disponible en el navegador.');
  }

  if (
    typeof source === 'string' &&
    /^data:image\/jpeg;base64,/i.test(source.trim()) &&
    source.trim().length <= 160_000
  ) {
    return source.trim();
  }

  const img = new Image();
  let objectUrl: string | null = null;
  if (source instanceof File) {
    objectUrl = URL.createObjectURL(source);
    img.src = objectUrl;
  } else {
    if (/^https?:\/\//i.test(source.trim())) {
      img.crossOrigin = 'anonymous';
    }
    img.src = source.trim();
  }

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Tiempo agotado al cargar la imagen.'));
      }, 10000);
      const onLoad = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error('No se pudo cargar la imagen para analizarla.'));
      };
      const cleanup = () => {
        window.clearTimeout(timer);
        img.removeEventListener('load', onLoad);
        img.removeEventListener('error', onErr);
      };
      if (img.complete && img.naturalWidth > 0) {
        onLoad();
        return;
      }
      img.addEventListener('load', onLoad, { once: true });
      img.addEventListener('error', onErr, { once: true });
    });

    const rawW = img.naturalWidth || 640;
    const rawH = img.naturalHeight || 480;
    const scale = rawW > maxWidth ? maxWidth / rawW : 1;
    const width = Math.max(120, Math.round(rawW * scale));
    const height = Math.max(90, Math.round(rawH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo inicializar el lienzo para la imagen.');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    if (!dataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('No se pudo codificar la imagen.');
    }
    return dataUrl;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

function waitForEvent(target: EventTarget, eventName: string, timeoutMs = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error(`Tiempo agotado esperando ${eventName}`));
    }, timeoutMs);
    const onSuccess = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('No se pudo leer el archivo de video en el navegador.'));
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      target.removeEventListener(eventName, onSuccess);
      target.removeEventListener('error', onError);
    };
    target.addEventListener(eventName, onSuccess, { once: true });
    target.addEventListener('error', onError, { once: true });
  });
}

/**
 * Extracts evenly spaced JPEG keyframes from a local File or direct CORS-enabled video URL
 * so even large phone videos (50-200 MB) analyze quickly and reliably.
 */
export async function extractVideoKeyframes(
  source: File | string,
  maxFrames = 5,
  maxWidth = 640
): Promise<VideoKeyframeExtractionResult> {
  if (typeof document === 'undefined') {
    throw new Error('La extracción de fotogramas solo está disponible en el navegador.');
  }

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  let objectUrl: string | null = null;
  if (source instanceof File) {
    objectUrl = URL.createObjectURL(source);
    video.src = objectUrl;
  } else {
    video.crossOrigin = 'anonymous';
    video.src = source;
  }

  try {
    await waitForEvent(video, 'loadedmetadata', 12000);
    const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const rawW = video.videoWidth || 640;
    const rawH = video.videoHeight || 360;
    const scale = rawW > maxWidth ? maxWidth / rawW : 1;
    const width = Math.max(160, Math.round(rawW * scale));
    const height = Math.max(90, Math.round(rawH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo inicializar el lienzo de captura.');

    const targetFractions =
      durationSec >= 1.2
        ? Array.from({ length: maxFrames }, (_, i) => 0.1 + (0.8 * i) / Math.max(1, maxFrames - 1))
        : [0];

    const frames: string[] = [];
    for (const frac of targetFractions) {
      const targetTime = durationSec > 0 ? Math.min(Math.max(0, durationSec * frac), Math.max(0, durationSec - 0.1)) : 0;
      if (targetTime > 0.05) {
        const seekPromise = waitForEvent(video, 'seeked', 8000);
        video.currentTime = targetTime;
        await seekPromise;
      } else if (video.readyState < 2) {
        await waitForEvent(video, 'loadeddata', 8000);
      }
      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      if (dataUrl.startsWith('data:image/jpeg;base64,')) {
        frames.push(dataUrl);
      }
    }

    if (frames.length === 0) {
      throw new Error('No se pudieron capturar fotogramas del video.');
    }

    return {
      frames,
      durationSec: Math.round(durationSec * 10) / 10,
      width,
      height,
    };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export interface AnalyzeExerciseVideoParams {
  file?: File | null;
  videoUrl?: string;
  imageUrl?: string;
  mediaType?: 'video' | 'image' | 'auto';
  videoTitle?: string;
  sport?: string;
  userHint?: string;
  institutionName?: string;
  onStatus?: (msg: string, framesPreview?: string[]) => void;
}

export async function analyzeExerciseVideo(
  params: AnalyzeExerciseVideoParams
): Promise<VideoExerciseAnalysisResponse & { capturedFrames: string[] }> {
  const { file, videoUrl, imageUrl, mediaType = 'auto', videoTitle, sport, userHint, institutionName, onStatus } = params;
  let capturedFrames: string[] = [];
  let durationSec = 0;
  let thumbnailUrl = '';
  const fileName = videoTitle || file?.name || '';

  const detectedIsImage =
    mediaType === 'image' ||
    (mediaType === 'auto' &&
      (file
        ? file.type.startsWith('image/')
        : Boolean(imageUrl) || isLikelyImageUrl(videoUrl)));
  const effectiveMediaType: 'video' | 'image' = detectedIsImage ? 'image' : 'video';
  const effectiveImageUrl = imageUrl || (detectedIsImage ? videoUrl : '') || '';
  const effectiveVideoUrl = !detectedIsImage ? videoUrl || '' : '';

  const embedInfo = effectiveVideoUrl ? getEmbedVideoInfo(effectiveVideoUrl) : null;
  if (embedInfo?.thumbnailUrl) {
    thumbnailUrl = embedInfo.thumbnailUrl;
  }

  if (effectiveMediaType === 'image') {
    if (file) {
      onStatus?.('Optimizando imagen...');
      const dataUrl = await extractImageDataUrl(file, 640);
      capturedFrames = [dataUrl];
      onStatus?.('Analizando imagen del ejercicio...', capturedFrames);
    } else if (effectiveImageUrl) {
      onStatus?.('Optimizando imagen...');
      try {
        const dataUrl = await extractImageDataUrl(effectiveImageUrl, 640);
        capturedFrames = [dataUrl];
        onStatus?.('Analizando imagen del ejercicio...', capturedFrames);
      } catch {
        onStatus?.('No se pudo leer la imagen por CORS; analizando con metadatos disponibles...');
      }
    }
  } else if (file) {
    onStatus?.('Extrayendo fotogramas clave del video...');
    const extracted = await extractVideoKeyframes(file, 4, 512);
    capturedFrames = extracted.frames;
    durationSec = extracted.durationSec;
    onStatus?.(`Analizando ${capturedFrames.length} fotogramas del ejercicio...`, capturedFrames);
  } else if (effectiveVideoUrl && !embedInfo) {
    onStatus?.('Intentando capturar fotogramas desde la URL del video...');
    try {
      const extracted = await extractVideoKeyframes(effectiveVideoUrl, 4, 512);
      capturedFrames = extracted.frames;
      durationSec = extracted.durationSec;
      onStatus?.(`Analizando ${capturedFrames.length} fotogramas del ejercicio...`, capturedFrames);
    } catch {
      onStatus?.('No se pudo leer el video por CORS; analizando con metadatos disponibles...');
    }
  } else if (effectiveVideoUrl && embedInfo) {
    onStatus?.('Analizando referencia de video externo...');
  }

  if (capturedFrames.length === 0 && !effectiveVideoUrl && !effectiveImageUrl && !fileName) {
    throw new Error('Selecciona o vincula un video o imagen primero para poder analizarlo.');
  }

  const safeHttpVideoUrl = /^https?:\/\//i.test(effectiveVideoUrl) ? effectiveVideoUrl : '';
  const safeHttpImageUrl = /^https?:\/\//i.test(effectiveImageUrl) ? effectiveImageUrl : '';

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 40_000);
  let res: Response;
  try {
    res = await fetch('/api/ai/analyze-exercise-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mediaKind: effectiveMediaType,
        framesBase64: capturedFrames,
        videoUrl: safeHttpVideoUrl,
        imageUrl: safeHttpImageUrl,
        thumbnailUrl,
        videoFileName: fileName,
        videoDurationSec: durationSec,
        sport: sport || 'Multi-deporte',
        userHint: userHint || '',
        institutionName: institutionName || 'SPORTPRO UNIVERSE',
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        `El análisis ${effectiveMediaType === 'image' ? 'de la imagen' : 'del video'} tardó demasiado (más de 40s). Intenta nuevamente.`
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    proposal?: ExerciseAIProposalPayload;
    model?: string;
    framesAnalyzed?: number;
  };

  if (!res.ok || !data.proposal) {
    throw new Error(
      data.error ||
        `No se pudo completar el análisis ${effectiveMediaType === 'image' ? 'de la imagen' : 'del video'}. Verifica la configuración del servidor e intenta nuevamente.`
    );
  }

  return {
    proposal: data.proposal,
    model: data.model || 'gemini-4-hydrogen',
    framesAnalyzed: typeof data.framesAnalyzed === 'number' ? data.framesAnalyzed : capturedFrames.length,
    videoDurationSec: durationSec || undefined,
    mediaAnalyzedType: effectiveMediaType,
    capturedFrames,
  };
}

/**
 * Cleanly maps a suggested exercise sheet (from local assistant OR video analyzer)
 * into an ExerciseCatalogItem without losing existing taxonomy or media links.
 */
export function applySuggestedSheetToExerciseForm(
  prev: ExerciseCatalogItem,
  sheet: NonNullable<ExerciseAIProposalPayload['suggestedSheet']>,
  suggestedTags?: string[],
  mode: 'all' | 'title_and_technique' = 'all'
): ExerciseCatalogItem {
  const matchedBlock =
    EXERCISE_BLOCK_TYPES.find(
      (b) =>
        b.toLowerCase() === (sheet.category || '').toLowerCase() ||
        (sheet.category || '').toLowerCase().includes(b.toLowerCase().split(' ')[0])
    ) || prev.blockType;

  const baseTechniquePatch: Partial<ExerciseCatalogItem> = {
    name: sheet.name?.trim() || prev.name,
    nameEn: sheet.nameEn?.trim() || prev.nameEn,
    description: sheet.description?.trim() || prev.description,
    instructions: sheet.description?.trim() || prev.instructions,
    initialPosition: sheet.initialPosition?.trim() || prev.initialPosition,
    stepByStep:
      sheet.stepByStep && sheet.stepByStep.length > 0
        ? sheet.stepByStep.filter((s) => s.trim().length > 0)
        : prev.stepByStep,
    breathing: sheet.breathing?.trim() || prev.breathing,
    commonErrors:
      sheet.commonErrors && sheet.commonErrors.length > 0
        ? sheet.commonErrors.filter((s) => s.trim().length > 0)
        : prev.commonErrors,
    technicalRecommendations:
      sheet.technicalRecommendations?.trim() || prev.technicalRecommendations,
    precautions: sheet.precautions?.trim() || prev.precautions,
  };

  if (mode === 'title_and_technique') {
    return normalizeExerciseItem({
      ...prev,
      ...baseTechniquePatch,
    });
  }

  const targetMetricParts: string[] = [];
  if (sheet.recommendedSets) targetMetricParts.push(`${sheet.recommendedSets}x`);
  if (sheet.recommendedReps) targetMetricParts.push(sheet.recommendedReps);
  const builtMetric = targetMetricParts.length > 0 ? targetMetricParts.join('') : prev.targetMetric;

  const mergedTags = Array.from(
    new Set([...(prev.tags || []), ...(suggestedTags || [])].map((t) => t.trim()).filter(Boolean))
  ).slice(0, 12);

  return normalizeExerciseItem({
    ...prev,
    ...baseTechniquePatch,
    discipline: sheet.discipline?.trim() || prev.discipline,
    blockType: matchedBlock as ExerciseBlockType,
    category: sheet.category?.trim() || prev.category,
    exerciseType: (sheet.exerciseType as ExerciseType) || prev.exerciseType,
    difficulty: (sheet.difficulty as ExerciseDifficulty) || prev.difficulty,
    level: sheet.difficulty?.trim() || prev.level,
    primaryObjective: sheet.primaryObjective?.trim() || prev.primaryObjective,
    secondaryObjectives:
      sheet.secondaryObjectives && sheet.secondaryObjectives.length > 0
        ? sheet.secondaryObjectives
        : prev.secondaryObjectives,
    muscleGroup: sheet.muscleGroup?.trim() || prev.muscleGroup,
    primaryMuscles:
      sheet.primaryMuscles && sheet.primaryMuscles.length > 0
        ? sheet.primaryMuscles
        : prev.primaryMuscles,
    secondaryMuscles:
      sheet.secondaryMuscles && sheet.secondaryMuscles.length > 0
        ? sheet.secondaryMuscles
        : prev.secondaryMuscles,
    involvedMuscles:
      sheet.primaryMuscles || sheet.secondaryMuscles
        ? Array.from(
            new Set([
              ...(sheet.primaryMuscles || prev.primaryMuscles || []),
              ...(sheet.secondaryMuscles || prev.secondaryMuscles || []),
            ])
          )
        : prev.involvedMuscles,
    equipment: sheet.equipment?.trim() || prev.equipment,
    movementPattern: sheet.movementPattern?.trim() || prev.movementPattern,
    laterality: (sheet.laterality as ExerciseLaterality) || prev.laterality,
    isBodyweight:
      typeof sheet.isBodyweight === 'boolean' ? sheet.isBodyweight : prev.isBodyweight,
    targetMetric: builtMetric,
    defaultRpe: sheet.recommendedRpe || prev.defaultRpe,
    recommendedParams: {
      sets: sheet.recommendedSets || prev.recommendedParams?.sets || 3,
      reps: sheet.recommendedReps || prev.recommendedParams?.reps || '8-10',
      load: sheet.recommendedLoad || prev.recommendedParams?.load || 'Según RPE',
      rest: sheet.recommendedRest || prev.recommendedParams?.rest || '60-90 s',
      rpe: sheet.recommendedRpe || prev.recommendedParams?.rpe || 7,
      rir: sheet.recommendedRir ?? prev.recommendedParams?.rir ?? 2,
      tempo: sheet.recommendedTempo || prev.recommendedParams?.tempo || '3-1-1-0',
    },
    tags: mergedTags,
  });
}
