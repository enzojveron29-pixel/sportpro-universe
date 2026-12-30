export interface VideoLabFrameEvidence {
  timestampSec: number;
  data: string;
}

function waitForMediaEvent(video: HTMLVideoElement, eventName: 'loadeddata' | 'seeked'): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeEventListener(eventName, onReady);
      video.removeEventListener('error', onError);
    };
    const onReady = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error('El navegador no pudo leer este tramo del video.')); };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('La lectura de fotogramas tardó demasiado.'));
    }, 12_000);
    video.addEventListener(eventName, onReady, { once: true });
    video.addEventListener('error', onError, { once: true });
  });
}

/** Samples a short, timestamped window without seeking or interrupting the visible player. */
export async function captureVideoFrameSequence(
  source: HTMLVideoElement,
  windowSec: number,
  maxFrames = 6,
): Promise<VideoLabFrameEvidence[]> {
  const src = source.currentSrc || source.src;
  const duration = source.duration;
  if (!src || !Number.isFinite(duration) || duration <= 0) {
    throw new Error('Abrí un video con duración disponible para revisar una secuencia.');
  }
  if (!source.videoWidth || !source.videoHeight) {
    throw new Error('Esperá a que el video cargue su imagen antes de analizar la secuencia.');
  }

  const span = Math.min(Math.max(1, windowSec), Math.max(1, duration - 0.1));
  const start = Math.min(Math.max(0, source.currentTime), Math.max(0, duration - span - 0.05));
  const end = Math.min(duration - 0.05, start + span);
  const count = Math.max(2, Math.min(8, maxFrames));
  const sampler = document.createElement('video');
  sampler.muted = true;
  sampler.preload = 'auto';
  sampler.playsInline = true;
  if (!src.startsWith('blob:') && !src.startsWith('data:')) sampler.crossOrigin = 'anonymous';

  try {
    const loaded = waitForMediaEvent(sampler, 'loadeddata');
    sampler.src = src;
    sampler.load();
    await loaded;

    const scale = Math.min(640 / sampler.videoWidth, 360 / sampler.videoHeight, 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sampler.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(sampler.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo preparar el análisis visual.');

    const frames: VideoLabFrameEvidence[] = [];
    for (let i = 0; i < count; i += 1) {
      const timestampSec = start + ((end - start) * i) / (count - 1);
      if (Math.abs(sampler.currentTime - timestampSec) > 0.08) {
        const sought = waitForMediaEvent(sampler, 'seeked');
        sampler.currentTime = timestampSec;
        await sought;
      }
      ctx.drawImage(sampler, 0, 0, canvas.width, canvas.height);
      frames.push({ timestampSec, data: canvas.toDataURL('image/jpeg', 0.58) });
    }
    return frames;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'SecurityError') {
      throw new Error('La fuente del video bloquea la lectura de fotogramas. Probá un archivo subido a la biblioteca.');
    }
    throw error;
  } finally {
    sampler.pause();
    sampler.removeAttribute('src');
    sampler.load();
  }
}
