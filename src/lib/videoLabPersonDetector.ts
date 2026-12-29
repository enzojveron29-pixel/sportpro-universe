import type { ObjectDetection } from '@tensorflow-models/coco-ssd';

export type PersonCandidate = { x: number; y: number; w: number; h: number; score: number };
let modelPromise: Promise<ObjectDetection> | undefined;

async function loadDetector(): Promise<ObjectDetection> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs-core');
      await import('@tensorflow/tfjs-backend-cpu');
      await import('@tensorflow/tfjs-backend-webgl');
      try { if (!await tf.setBackend('webgl')) await tf.setBackend('cpu'); }
      catch { await tf.setBackend('cpu'); }
      await tf.ready();
      const coco = await import('@tensorflow-models/coco-ssd');
      const modelUrl = new URL(import.meta.env.BASE_URL + 'models/coco-ssd/model.json', window.location.origin).href;
      return coco.load({ base: 'lite_mobilenet_v2', modelUrl });
    })().catch(error => { modelPromise = undefined; throw error; });
  }
  return modelPromise;
}

// Snapshot before loading the model, so results refer to the requested frame.
export function snapshotForDetection(source: HTMLVideoElement | HTMLImageElement): HTMLCanvasElement {
  const width = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const height = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!width || !height) throw new Error('El fotograma todavía no está disponible.');
  const scale = Math.min(1, 960 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No se pudo abrir el fotograma.');
  try { ctx.drawImage(source, 0, 0, canvas.width, canvas.height); ctx.getImageData(0, 0, 1, 1); }
  catch { throw new Error('La fuente bloquea la lectura de píxeles. Cargá un archivo MP4 o WebM.'); }
  return canvas;
}

export async function detectVideoLabPeople(canvas: HTMLCanvasElement): Promise<PersonCandidate[]> {
  const model = await loadDetector();
  const detections = await model.detect(canvas, 50, 0.35);
  return detections.filter(d => d.class === 'person').map(({ bbox: [x, y, w, h], score }) => {
    const left = Math.max(0, x), top = Math.max(0, y);
    return { x: left / canvas.width * 100, y: top / canvas.height * 100,
      w: Math.min(w, canvas.width - left) / canvas.width * 100,
      h: Math.min(h, canvas.height - top) / canvas.height * 100, score };
  }).filter(d => d.w > 0 && d.h > 0).sort((a, b) => b.score - a.score);
}

export async function detectPeopleInJpeg(dataUrl: string): Promise<PersonCandidate[]> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('No se pudo abrir el fotograma.')), 8000);
    image.onload = () => { window.clearTimeout(timer); resolve(); };
    image.onerror = () => { window.clearTimeout(timer); reject(new Error('No se pudo abrir el fotograma.')); };
    image.src = dataUrl;
  });
  return detectVideoLabPeople(snapshotForDetection(image));
}
