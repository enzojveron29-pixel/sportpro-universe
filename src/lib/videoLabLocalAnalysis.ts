import type { VideoLabEventClip, VideoLabTrackingSample, VideoLabVideoAsset } from '../types/videolab';
import type { VideoLabAIResult } from './videolabStorage';
import { formatTimecode } from './videoLabUtils';

export type VideoLabTask = 'qa' | 'tactical_report' | 'player_report' | 'rival_report' | 'suggest_clips' | 'analyze_frame';

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const stopWords = new Set(['donde', 'cuales', 'cuantos', 'cuantas', 'como', 'para', 'sobre', 'desde', 'segun', 'clips', 'video', 'equipo', 'jugadas', 'mostrar', 'analiza', 'tactico', 'tactica', 'mas', 'los', 'las', 'del', 'que', 'una', 'uno']);
const clipText = (clip: VideoLabEventClip) => normalize([
  clip.title, clip.tag, clip.phase, clip.teamSide, clip.outcome, clip.description,
  clip.comment, ...(clip.players || []), ...(clip.tags || []),
].join(' '));

function readFrameColors(dataUrl: string): Promise<{ brightness: number; green: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = window.setTimeout(() => reject(new Error('No se pudo leer el fotograma a tiempo.')), 8000);
    image.onerror = () => { window.clearTimeout(timer); reject(new Error('No se pudo leer el fotograma.')); };
    image.onload = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 160; canvas.height = 90;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('No se pudo abrir el lienzo.');
        ctx.drawImage(image, 0, 0, 160, 90);
        const pixels = ctx.getImageData(0, 0, 160, 90).data;
        let light = 0, green = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          light += 0.2126 * r + 0.7152 * g + 0.0722 * b;
          if (g > r * 1.12 && g > b * 1.12 && g > 35) green++;
        }
        const count = pixels.length / 4;
        resolve({ brightness: Math.round(light / count / 255 * 100), green: Math.round(green / count * 100) });
      } catch (error) { reject(error); }
    };
    image.src = dataUrl;
  });
}

export async function analyzeVideoLabLocally(input: {
  task: VideoLabTask; prompt: string; video: VideoLabVideoAsset; clips: VideoLabEventClip[];
  trackingSamples?: VideoLabTrackingSample[];
  frame?: string | null; frameTime?: number | null;
}): Promise<VideoLabAIResult> {
  const { task, video, frame, frameTime } = input;
  const clips = input.clips.filter(c => c.videoId === video.id);
  const tracking = (input.trackingSamples || []).filter(s => s.videoId === video.id);
  const words = normalize(input.prompt).match(/[a-z0-9]+/g)?.filter(w => w.length > 2 && !stopWords.has(w)) || [];
  const scored = clips.map(clip => {
    const text = clipText(clip);
    return { clip, score: words.reduce((n, w) => n + (text.includes(w) || (w.length >= 6 && text.includes(w.slice(0, 6))) ? 1 : 0), 0) };
  });
  const matches = task === 'qa' && words.length ? scored.filter(s => s.score > 0) : scored;
  const relevant = matches.sort((a, b) => b.score - a.score || a.clip.startSec - b.clip.startSec).map(s => s.clip);
  const counts = new Map<string, number>();
  relevant.forEach(c => counts.set(c.tag || c.phase, (counts.get(c.tag || c.phase) || 0) + 1));
  const breakdown = [...counts].sort((a, b) => b[1] - a[1]).map(([tag, n]) => tag + ': ' + n).join(' · ');
  const gaps: string[] = ['El análisis local usa las etiquetas y notas registradas; no identifica jugadores ni jugadas por sí solo.'];
  let summary = relevant.length
    ? 'En ' + video.title + ' hay ' + relevant.length + ' eventos coincidentes. ' + breakdown + '.'
    : clips.length ? 'No encontré etiquetas o notas que coincidan con la consulta. Probá con el nombre de una acción o jugador.'
      : 'Todavía no hay eventos etiquetados para este video. Marcá jugadas para generar un análisis basado en registros.';
  const actionPatterns: Array<{ label: string; pattern: RegExp }> = [
    { label: 'pases', pattern: /\bpase(?:s)?\b|\bpassing\b/ },
    { label: 'recepciones', pattern: /\brecep(?:cion|ciones|ciones|tions?)\b|control orientado|primer toque/ },
    { label: 'recuperaciones', pattern: /\brecuper(?:acion|aciones|o|a)\b|robo de balon|intercepcion/ },
    { label: 'tiros al arco', pattern: /\btiro(?:s)?\b|remate(?:s)?|disparo(?:s)?|shot(?:s)?/ },
  ];
  const actionCounts = actionPatterns.map(({ label, pattern }) => ({
    label,
    count: clips.filter(c => pattern.test(clipText(c))).length,
  }));
  const insights = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([tag, n]) => tag + ': ' + n + ' registros etiquetados.');
  const requestedActions = actionCounts.filter((_, index) => actionPatterns[index].pattern.test(normalize(input.prompt)));
  if (requestedActions.length) {
    summary += ' Registros etiquetados: ' + requestedActions.map(a => `${a.label} ${a.count}`).join(' · ') + '.';
  }

  const speedRequested = /velocidad|rapidez|cambio de ritmo|sprint/.test(normalize(input.prompt));
  const requestedJersey = normalize(input.prompt).match(/(?:dorsal|jugador|#)\s*#?(\d{1,2})\b/)?.[1];
  const requestedPlayerName = tracking.map(s => s.playerLabel).find(name =>
    name.length > 3 && normalize(input.prompt).includes(normalize(name)));
  const playerTracking = requestedJersey
    ? tracking.filter(s => new RegExp(`(?:#|dorsal\\s*)?${requestedJersey}\\b`).test(normalize(s.playerLabel)))
    : requestedPlayerName
      ? tracking.filter(s => normalize(s.playerLabel) === normalize(requestedPlayerName))
      : tracking;
  const rates: number[] = [];
  if (speedRequested && playerTracking.length > 1) {
    const byPlayer = new Map<string, VideoLabTrackingSample[]>();
    playerTracking.forEach(sample => {
      const key = sample.playerId || sample.playerLabel;
      byPlayer.set(key, [...(byPlayer.get(key) || []), sample]);
    });
    byPlayer.forEach(samples => {
      samples.sort((a, b) => a.timeSec - b.timeSec);
      for (let i = 1; i < samples.length; i += 1) {
        const a = samples[i - 1], b = samples[i];
        const dt = b.timeSec - a.timeSec;
        if (dt > 0 && dt <= 10) rates.push(Math.hypot(b.x - a.x, b.y - a.y) / dt);
      }
    });
  }
  if (speedRequested && rates.length) {
    const average = rates.reduce((sum, value) => sum + value, 0) / rates.length;
    const peak = Math.max(...rates);
    summary += ` Velocidad normalizada${requestedPlayerName ? ` de ${requestedPlayerName}` : requestedJersey ? ` del dorsal ${requestedJersey}` : ''}: promedio ${average.toFixed(2)} y máximo ${peak.toFixed(2)} puntos porcentuales de cancha por segundo, en ${rates.length} intervalos.`;
    gaps.push('La velocidad se deriva de coordenadas de tracking y no está calibrada a metros; no equivale a km/h ni permite confirmar un sprint real.');
  } else if (speedRequested) {
    gaps.push('No hay suficientes muestras temporales de tracking para estimar velocidad. Registrá al mismo jugador en dos o más posiciones con su tiempo.');
  }
  if (/central|zaguero|defensor/.test(normalize(input.prompt))) {
    const roleClips = clips.filter(c => /central|zaguero|defensor/.test(clipText(c)) ||
      (requestedJersey && (c.players || []).some(player => new RegExp(`(?:#|dorsal\\s*)?${requestedJersey}\\b`).test(normalize(player)))));
    if (roleClips.length) {
      const located = roleClips.filter(c => c.pitchPos);
      summary += ` Hay ${roleClips.length} clips cuyas etiquetas o notas vinculan al central/defensor; ${located.length} tienen una coordenada puntual registrada.`;
      if (located.length) insights.push(...located.slice(0, 5).map(c =>
        `${formatTimecode(c.timestampSec, true)}: posición registrada (${c.pitchPos!.x}%, ${c.pitchPos!.y}%) · ${c.players.join(', ') || c.title || c.tag}.`));
    } else {
      gaps.push('Las etiquetas y notas disponibles no identifican explícitamente al central; el análisis local no puede verificar su posición en el campo.');
    }
  }
  if (/direccion|orientacion|progresion/.test(normalize(input.prompt))) {
    const passClips = clips.filter(c => /\bpase(?:s)?\b|\bpassing\b/.test(clipText(c)));
    const locatedPasses = passClips.filter(c => c.pitchPos && c.endPitchPos);
    if (locatedPasses.length) {
      summary += ` Dirección registrada en ${locatedPasses.length} pase(s): ` + locatedPasses.slice(0, 6).map(c => {
        const dx = c.endPitchPos!.x - c.pitchPos!.x;
        const dy = c.endPitchPos!.y - c.pitchPos!.y;
        const axis = `${dx >= 0 ? 'Δx +' : 'Δx '}${dx.toFixed(0)} puntos, ${dy >= 0 ? 'Δy +' : 'Δy '}${dy.toFixed(0)} puntos`;
        return `${formatTimecode(c.timestampSec, true)} ${axis}`;
      }).join(' · ') + '.';
      gaps.push('La dirección se expresa en el mapa normalizado x/y; falta indicar el sentido de ataque para llamarla progresiva o hacia el arco.');
    } else {
      gaps.push('No hay pases con coordenada inicial y final para establecer su dirección en cancha.');
    }
  }
  if (tracking.length) {
    gaps.push('El modo local resume coordenadas registradas; no reconoce automáticamente jugadores, balón ni acciones en el video.');
  }
  if (task === 'qa' && relevant.length && /donde|zona|sector|ubicacion/.test(normalize(input.prompt))) {
    const zones = [0, 0, 0];
    relevant.forEach(c => { if (c.pitchPos && Number.isFinite(c.pitchPos.x)) zones[Math.max(0, Math.min(2, Math.floor(c.pitchPos.x / (100 / 3))))]++; });
    const positioned = zones.reduce((a, b) => a + b, 0);
    summary += positioned
      ? ' Con posición registrada: tercio izquierdo de la imagen ' + zones[0] + ', central ' + zones[1] + ', derecho ' + zones[2] + '.'
      : ' No hay posiciones registradas para ubicar las acciones en la cancha.';
  }
  if (task === 'analyze_frame') {
    if (!frame || frameTime == null) throw new Error('Abrí un archivo de video reproducible para analizar un fotograma real.');
    const colors = await readFrameColors(frame);
    summary = 'Fotograma ' + formatTimecode(frameTime, true) + ': brillo medio ' + colors.brightness +
      '% y píxeles de predominio verde ' + colors.green + '%. Estas medidas de color no identifican posiciones ni líneas de pase.';
    try {
      const { detectPeopleInJpeg } = await import('./videoLabPersonDetector');
      const people = await detectPeopleInJpeg(frame);
      summary += ' El detector encontró ' + people.length + ' posibles personas en la imagen.';
      gaps.push('La detección puede omitir personas lejanas o confundir árbitros y jugadores; revisá el fotograma.');
    } catch {
      gaps.push('No se pudo ejecutar el detector visual en este dispositivo. Las medidas de color siguen disponibles.');
    }
    gaps.push('La cobertura verde es una estimación por color; puede incluir uniformes y omitir partes del campo.');
  }
  const observations = (task === 'analyze_frame' && frameTime != null
    ? relevant.filter(c => c.startSec <= frameTime && c.endSec >= frameTime) : relevant).slice(0, 12)
    .map(c => ({ timestamp: formatTimecode(c.startSec, true), observation: (c.title || c.tag) + ' · ' + c.phase +
      (c.comment || c.description ? ' — ' + (c.comment || c.description) : ''), evidenceSource: 'Evento ' + c.id }));
  const suggested = (task === 'suggest_clips'
    ? [...relevant].sort((a, b) => Number(!!b.starred) - Number(!!a.starred) ||
      Number(b.outcome === 'Crítico') - Number(a.outcome === 'Crítico') || a.startSec - b.startSec)
    : relevant).slice(0, 12);
  actionCounts.filter(a => a.count > 0).forEach(a => insights.push(`${a.label}: ${a.count} clips etiquetados.`));
  return { model: 'Análisis local de registros', summary, verifiedObservations: observations,
    tacticalInsights: insights, suggestedClipIds: suggested.map(c => c.id), dataGaps: gaps,
    reportDraftMarkdown: ['# ' + video.title, summary, ...observations.map(o => '- ' + o.timestamp + ' · ' + o.observation),
      '## Límites', ...gaps.map(g => '- ' + g)].join('\n\n') };
}
