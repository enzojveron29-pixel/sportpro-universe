import React, { useEffect, useState } from 'react';
import {
  Activity,
  Camera,
  Cpu,
  Crosshair,
  FileText,
  ListChecks,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  VideoLabEventClip,
  VideoLabRivalDossier,
  VideoLabTacticalAnalysis,
  VideoLabTrackingSample,
  VideoLabVideoAsset,
} from '../../../types/videolab';
import {
  VideoLabAIResult,
  callVideoLabAIAnalyze,
} from '../../../lib/videolabStorage';
import { formatTimecode } from '../../../lib/videoLabUtils';
import { analyzeVideoLabLocally, type VideoLabTask } from '../../../lib/videoLabLocalAnalysis';
import { captureVideoFrameSequence } from '../../../lib/videoLabFrameSampling';

interface VideoLabAIAssistantViewProps {
  activeVideo: VideoLabVideoAsset;
  currentTimeSec: number;
  clips: VideoLabEventClip[];
  tacticalAnalysis?: VideoLabTacticalAnalysis;
  rivalDossier?: VideoLabRivalDossier;
  trackingSamples: VideoLabTrackingSample[];
  athletes: Array<{ id: string; fullName: string; jerseyNumber?: string }>;
  getCaptureFrameBase64: () => string | null;
  getVideoOrCanvasEl: () => { videoEl: HTMLVideoElement | null; simCanvasEl: HTMLCanvasElement | null };
  onAddTrackingSample: (sample: Omit<VideoLabTrackingSample, 'id'>) => void;
  onClearTrackingForVideo: (videoId: string) => void;
  onJumpToClip: (clip: VideoLabEventClip) => void;
  onSaveDraftReport: (title: string, markdown: string, clipIds: string[]) => void;
  onProposeFrame: (timeSec: number, observation: string, evidenceSource: string) => void;
  onNotify: (msg: string) => void;
}

const tacticalQuestionExamples = [
  {
    label: 'Posición del central',
    prompt: 'Revisa si el central que indico mantiene la línea, la cobertura del compañero y una distancia defensiva adecuada. Cita los momentos observables y separa lo confirmado de lo que no se distingue. Jugador/dorsal: ',
  },
  {
    label: 'Dirección de los pases',
    prompt: 'Analiza la dirección y progresión de los pases. Usa el origen y destino etiquetados o visibles, aclara hacia qué arco ataca el equipo y no deduzcas una dirección si no se puede establecer. Señala los timestamps.',
  },
  {
    label: 'Pases y recepciones',
    prompt: 'Resume pases y recepciones que estén registrados o sean claramente observables en la secuencia. Indica quién participa, resultado y timestamp; no cuentes una acción dos veces.',
  },
  {
    label: 'Recuperaciones y tiros',
    prompt: 'Revisa recuperaciones, pérdidas y tiros al arco. Distingue tiro de gol, atajada y remate desviado; cuenta solo eventos registrados o claramente visibles y cita cada evidencia.',
  },
  {
    label: 'Velocidad del jugador',
    prompt: 'Evalúa los cambios de ritmo del jugador indicado. Usa solo muestras de tracking con tiempo y coordenadas; informa velocidad normalizada de cancha por segundo, no km/h si no hay medidas y calibración. Jugador/dorsal: ',
  },
];

export const VideoLabAIAssistantView: React.FC<VideoLabAIAssistantViewProps> = ({
  activeVideo,
  currentTimeSec,
  clips,
  tacticalAnalysis,
  rivalDossier,
  trackingSamples,
  athletes,
  getCaptureFrameBase64,
  getVideoOrCanvasEl,
  onAddTrackingSample,
  onClearTrackingForVideo,
  onJumpToClip,
  onSaveDraftReport,
  onProposeFrame,
  onNotify,
}) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<VideoLabAIResult | null>(null);
  const [includeCurrentFrame, setIncludeCurrentFrame] = useState(true);
  const [includeSequence, setIncludeSequence] = useState(true);
  const [sequenceWindowSec, setSequenceWindowSec] = useState(30);
  const [frameEvidence, setFrameEvidence] = useState<number | null>(null);
  const [externalAvailable, setExternalAvailable] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<'local' | 'external'>('local');
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/videolab/ai/status', { signal: controller.signal }).then(r => r.json())
      .then((s: { available?: boolean }) => {
        const available = s.available === true;
        setExternalAvailable(available);
        if (available) setAnalysisMode('external');
      }).catch(() => undefined);
    return () => controller.abort();
  }, []);

  // Honest Client-Side Frame Luminance Motion Sampler (real pixel diffs, no fake object boxes)
  const [motionSeries, setMotionSeries] = useState<Array<{ timeLabel: string; motionPct: number }>>([]);
  const [samplingMotion, setSamplingMotion] = useState(false);
  useEffect(() => { setAiResult(null); setFrameEvidence(null); setMotionSeries([]); setErrorMsg(null); }, [activeVideo.id]);

  // Assisted Pitch Calibration Tracking Recorder
  const [trackingAthleteId, setTrackingAthleteId] = useState<string>(athletes[0]?.id || '');
  const [trackingTeamSide, setTrackingTeamSide] = useState<'Propio' | 'Rival'>('Propio');

  const videoClips = clips.filter((c) => c.videoId === activeVideo.id);
  const videoTracking = trackingSamples.filter((s) => s.videoId === activeVideo.id);

  const summarizeLocally = () => {
    const counts = new Map<string, number>();
    videoClips.forEach(c => counts.set(c.tag, (counts.get(c.tag) || 0) + 1));
    const lines = Array.from(counts, ([tag, count]) => `${tag}: ${count}`);
    const summary = videoClips.length ? `${videoClips.length} eventos registrados en el video. ${lines.join(' · ')}.` : 'Todavía no hay eventos registrados para resumir.';
    setFrameEvidence(null);
    setAiResult({ model: 'Resumen local de registros', summary,
      verifiedObservations: videoClips.slice(0, 12).map(c => ({ timestamp: formatTimecode(c.timestampSec, true), observation: `${c.title || c.tag}${c.description ? `: ${c.description}` : ''}`, evidenceSource: `Evento ${c.id}` })),
      tacticalInsights: [], suggestedClipIds: videoClips.map(c => c.id),
      dataGaps: ['Los registros reflejan las acciones etiquetadas; no permiten inferir acciones no registradas.'],
      reportDraftMarkdown: `${summary}\n\n${videoClips.map(c => `${formatTimecode(c.timestampSec)} · ${c.title || c.tag}${c.comment ? ` — ${c.comment}` : ''}`).join('\n')}` });
  };

  const runAnalysis = async (
    taskType: VideoLabTask,
    customPrompt: string
  ) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { videoEl } = getVideoOrCanvasEl();
      const frameTime = videoEl && videoEl.readyState >= 2 ? videoEl.currentTime : null;
      let frames: Array<{ timestampSec: number; data: string }> = [];
      let visualEvidenceWarning = '';
      if (taskType !== 'analyze_frame' && analysisMode === 'external' && externalAvailable && includeSequence && videoEl) {
        try {
          frames = await captureVideoFrameSequence(videoEl, sequenceWindowSec, 6);
        } catch (error) {
          visualEvidenceWarning = error instanceof Error ? error.message : 'No se pudo extraer la secuencia visual.';
        }
      }
      const frame = frameTime !== null && (taskType === 'analyze_frame' || (includeCurrentFrame && frames.length === 0))
        ? getCaptureFrameBase64() : null;
      if (taskType === 'analyze_frame' && !frame) throw new Error('Abrí un video reproducible y esperá a que cargue el fotograma.');
      if (analysisMode === 'local' || !externalAvailable) {
        const result = await analyzeVideoLabLocally({ task: taskType, prompt: customPrompt, video: activeVideo,
          clips: videoClips, trackingSamples: videoTracking, frame, frameTime });
        setAiResult(result);
        setFrameEvidence(taskType === 'analyze_frame' ? frameTime : null);
        return;
      }
      const result = await callVideoLabAIAnalyze({
        taskType,
        prompt: customPrompt,
        frameBase64Jpeg: frame || undefined,
        framesBase64Jpeg: frames.length ? frames : undefined,
        videoTimestampLabel: formatTimecode(frameTime ?? currentTimeSec, true),
        context: {
          analysisWindow: frames.length ? {
            start: formatTimecode(frames[0].timestampSec, true),
            end: formatTimecode(frames[frames.length - 1].timestampSec, true),
            seconds: Math.max(0, frames[frames.length - 1].timestampSec - frames[0].timestampSec),
            frameCount: frames.length,
          } : null,
          video: {
            id: activeVideo.id,
            title: activeVideo.title,
            discipline: activeVideo.discipline,
            categoryName: activeVideo.categoryName,
            opponent: activeVideo.opponent,
            competition: activeVideo.competition,
            scoreline: activeVideo.scoreline,
            dateISO: activeVideo.dateISO,
            durationSec: activeVideo.durationSec,
          },
          roster: athletes.slice(0, 80).map((athlete) => ({
            id: athlete.id,
            name: athlete.fullName,
            jerseyNumber: athlete.jerseyNumber || null,
          })),
          clips: videoClips.map((c) => ({
            id: c.id,
            start: formatTimecode(c.startSec),
            end: formatTimecode(c.endSec),
            timestampSec: c.timestampSec,
            tag: c.tag,
            title: c.title,
            phase: c.phase,
            teamSide: c.teamSide,
            outcome: c.outcome,
            players: c.players,
            playerIds: c.playerIds,
            description: c.description,
            comment: c.comment,
            pitchPos: c.pitchPos || null,
            endPitchPos: c.endPitchPos || null,
          })),
          tracking: {
            coordinateSystem: 'x e y van de 0 a 100 por ciento de la cancha; no son metros ni km/h.',
            totalSamples: videoTracking.length,
            includedSamples: Math.min(videoTracking.length, 300),
            samples: videoTracking.slice(-300).map((sample) => ({
              timeSec: sample.timeSec,
              timestamp: formatTimecode(sample.timeSec, true),
              playerId: sample.playerId || null,
              player: sample.playerLabel,
              teamSide: sample.teamSide,
              xPct: sample.x,
              yPct: sample.y,
              source: sample.source,
            })),
          },
          tacticalAnalysis: tacticalAnalysis || null,
          rivalDossier: rivalDossier || null,
        },
      });
      setAiResult(result);
      setFrameEvidence(taskType === 'analyze_frame' && frame ? frameTime : null);
      if (visualEvidenceWarning) setErrorMsg(`${visualEvidenceWarning} El informe se generó con los registros disponibles, sin esa secuencia visual.`);
    } catch (err) {
      if (analysisMode === 'external') {
        try {
          const video = getVideoOrCanvasEl().videoEl;
          const local = await analyzeVideoLabLocally({ task: taskType, prompt: customPrompt, video: activeVideo,
            clips: videoClips, trackingSamples: videoTracking,
            frame: taskType === 'analyze_frame' ? getCaptureFrameBase64() : undefined,
            frameTime: video?.readyState && video.readyState >= 2 ? video.currentTime : null });
          setAiResult(local);
          setFrameEvidence(taskType === 'analyze_frame' ? video?.currentTime ?? null : null);
          setErrorMsg('La IA externa no respondió. Se muestra el análisis local disponible.');
        } catch (fallbackError) {
          setErrorMsg(fallbackError instanceof Error ? fallbackError.message :
            err instanceof Error ? err.message : 'Falló la IA externa y el análisis local.');
        }
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Error consultando al asistente IA.');
      }
    } finally {
      setLoading(false);
    }
  };

  const sampleRealPixelMotion = async () => {
    const { videoEl } = getVideoOrCanvasEl();
    if (!videoEl?.currentSrc || videoEl.readyState < 2) { onNotify('Abrí un video para medir diferencias entre fotogramas.'); return; }
    const sampler = document.createElement('video');
    sampler.crossOrigin = 'anonymous';
    sampler.muted = true;
    sampler.preload = 'auto';
    const offscreen = document.createElement('canvas');
    offscreen.width = 160;
    offscreen.height = 90;
    const octx = offscreen.getContext('2d');
    if (!octx) return;

    setSamplingMotion(true);
    try {
      const points: Array<{ timeLabel: string; motionPct: number }> = [];
      let prevPixels: Uint8ClampedArray | null = null;
      const totalSamples = 12;
      const baseTime = videoEl.currentTime;
      const waitFor = (event: string) => new Promise<void>((resolve, reject) => {
        const cleanup = () => { window.clearTimeout(timer); sampler.removeEventListener(event, ready); sampler.removeEventListener('error', failed); };
        const ready = () => { cleanup(); resolve(); };
        const failed = () => { cleanup(); reject(new Error('No se pudo leer el video.')); };
        const timer = window.setTimeout(failed, 8000);
        sampler.addEventListener(event, ready, { once: true });
        sampler.addEventListener('error', failed, { once: true });
      });
      const loaded = waitFor('loadeddata');
      sampler.src = videoEl.currentSrc;
      await loaded;

      for (let i = 0; i < totalSamples; i += 1) {
        const target = Math.min(Math.max(0, sampler.duration - 0.05), baseTime + i * 2);
        if (i > 0 && target <= baseTime + (i - 1) * 2) break;
        if (Math.abs(sampler.currentTime - target) > 0.001) {
          const sought = waitFor('seeked');
          sampler.currentTime = target;
          await sought;
        }
        octx.drawImage(sampler, 0, 0, 160, 90);

        const img = octx.getImageData(0, 0, 160, 90).data;
        if (prevPixels) {
          let diffSum = 0;
          for (let p = 0; p < img.length; p += 4) {
            diffSum += Math.abs(img[p] - prevPixels[p]) + Math.abs(img[p + 1] - prevPixels[p + 1]) + Math.abs(img[p + 2] - prevPixels[p + 2]);
          }
          const avgDiff = diffSum / (160 * 90 * 3 * 255);
          points.push({
            timeLabel: formatTimecode(baseTime + i * 2),
            motionPct: Math.round(avgDiff * 1000) / 10,
          });
        }
        prevPixels = new Uint8ClampedArray(img);
      }

      setMotionSeries(points);
      if (points.length > 0) {
        onNotify(`Curva real de actividad óptica calculada (${points.length} muestras).`);
      }
    } catch {
      onNotify('La fuente de video actual bloquea lectura de píxeles CORS para análisis de movimiento.');
    } finally {
      sampler.removeAttribute('src');
      sampler.load();
      setSamplingMotion(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Left 7 cols: Grounded Gemini Assistant */}
      <div className="xl:col-span-7 space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#3B7DDD]" />
                <span>Asistente Táctico IA (Grounded sobre Clips & Fotogramas)</span>
              </h2>
              <p className="text-xs text-slate-400">
                Cruza clips, jugadores, coordenadas de tracking y una secuencia visual con timestamps del video activo.
              </p>
              <p className="mt-1 text-[11px] text-amber-300">{analysisMode === 'external'
                ? 'Gemini contrasta fotogramas con timestamps, eventos y tracking; los conteos dependen de la evidencia registrada.'
                : 'Modo local: cruza etiquetas, coordenadas y tracking guardados. No reconoce por sí solo las jugadas del video.'}</p>
              {!externalAvailable && <p className="text-[11px] text-amber-200/80">Gemini no está habilitada en el servidor; por ahora el análisis se limita a los datos registrados en la plataforma.</p>}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={includeCurrentFrame}
                  onChange={(e) => setIncludeCurrentFrame(e.target.checked)} className="accent-[#3B7DDD]" />
                <span>Fotograma actual</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={includeSequence}
                  onChange={(e) => setIncludeSequence(e.target.checked)} className="accent-[#3B7DDD]" />
                <span>Secuencia de 6 fotogramas</span>
              </label>
              {includeSequence && <label className="flex items-center gap-1.5">
                <span>Tramo</span>
                <select value={sequenceWindowSec} onChange={(e) => setSequenceWindowSec(Number(e.target.value))}
                  className="rounded-md border border-white/15 bg-[#0B0F17] px-1.5 py-1 text-xs text-white" aria-label="Duración del tramo a revisar">
                  <option value={10}>10 s</option><option value={30}>30 s</option><option value={60}>60 s</option>
                </select>
              </label>}
            </div>
          </div>
          {externalAvailable && <label className="flex items-center gap-2 text-xs text-slate-300">
            Motor de análisis
            <select value={analysisMode} onChange={e => setAnalysisMode(e.target.value as 'local' | 'external')}
              className="rounded-lg border border-white/15 bg-[#0B0F17] px-2 py-1">
              <option value="local">Local</option><option value="external">Gemini externo</option>
            </select>
          </label>}

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-1.5 text-xs">
            <button type="button" onClick={summarizeLocally} className="px-3 py-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">Resumen local</button>
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                runAnalysis(
                  'analyze_frame',
                  'Analiza el fotograma actual: bloques visibles, espacios entre líneas y opciones de pase.'
                )
              }
              className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#161E2E] hover:bg-[#1E2A40] text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#3B7DDD]" />
              <span>Analizar Fotograma Actual</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                runAnalysis(
                  'suggest_clips',
                  'Sugiere una lista ordenada de clips del contexto para la charla de vestuario de mañana.'
                )
              }
              className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#161E2E] hover:bg-[#1E2A40] text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sugerir Clips de Charla</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                runAnalysis(
                  'tactical_report',
                  'Redacta un borrador de informe táctico colectivo basado en las jugadas etiquetadas.'
                )
              }
              className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#161E2E] hover:bg-[#1E2A40] text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#C83246]" />
              <span>Borrador Informe Táctico</span>
            </button>
          </div>

          {/* Custom Question Form */}
          <div className="flex flex-wrap gap-1.5">
            {tacticalQuestionExamples.map((example) => (
              <button key={example.label} type="button" onClick={() => setPrompt(example.prompt)}
                className="rounded-full border border-[#3B7DDD]/30 bg-[#3B7DDD]/10 px-2.5 py-1 text-[10px] text-blue-200 hover:bg-[#3B7DDD]/20">
                {example.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500">
            La secuencia empieza cerca del cursor del reproductor. Reubica el video para revisar otro tramo.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && prompt.trim() && !loading) {
                  void runAnalysis('qa', prompt.trim());
                }
              }}
              placeholder="Ej: Revisa al central #4: línea, cobertura, perfil corporal y momentos donde pierde la posición..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-xs text-white"
            />
            <button
              type="button"
              disabled={loading || !prompt.trim()}
              onClick={() => runAnalysis('qa', prompt.trim())}
              className="px-4 py-2 rounded-xl bg-[#3B7DDD] hover:bg-[#316BC2] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Consultar</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Grounded Result Display */}
          {aiResult && (
            <div className="rounded-xl border border-white/[0.1] bg-[#0B0F17] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase text-[#3B7DDD]">
                  Respuesta para revisión · {aiResult.model || 'Gemini'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSaveDraftReport(
                      `Informe Asistido IA · ${activeVideo.title}`,
                      aiResult.reportDraftMarkdown || aiResult.summary,
                      aiResult.suggestedClipIds
                    );
                    onNotify('Borrador IA guardado en la sección de Informes.');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#2E8B6D] text-white font-semibold cursor-pointer"
                >
                  Guardar en Informes
                </button>
              </div>

              <p className="text-slate-100 leading-relaxed">{aiResult.summary}</p>

              {aiResult.verifiedObservations.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-bold text-slate-300">Observaciones propuestas por IA:</p>
                  {aiResult.verifiedObservations.map((obs, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-[#111722] border border-white/[0.06]">
                      <span className="font-mono text-[#3B7DDD] mr-2">{obs.timestamp}</span>
                      <span className="text-slate-200">{obs.observation}</span>
                      <span className="block text-[10px] text-slate-400 mt-0.5">Fuente: {obs.evidenceSource}</span>
                      {frameEvidence !== null && <button type="button" className="mt-2 rounded-lg bg-amber-500/15 px-2 py-1 text-amber-300" onClick={() => onProposeFrame(frameEvidence, obs.observation, `Fotograma ${formatTimecode(frameEvidence, true)} · ${obs.evidenceSource}`)}>Enviar a revisión</button>}
                    </div>
                  ))}
                </div>
              )}

              {aiResult.suggestedClipIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {aiResult.suggestedClipIds.map((cid) => {
                    const clip = clips.find((c) => c.id === cid);
                    if (!clip) return null;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => onJumpToClip(clip)}
                        className="px-2.5 py-1 rounded-lg border border-[#3B7DDD]/40 bg-[#182338] text-white cursor-pointer"
                      >
                        ▶ {clip.title || clip.tag} ({formatTimecode(clip.startSec)})
                      </button>
                    );
                  })}
                </div>
              )}

              {aiResult.dataGaps.length > 0 && (
                <div className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-200 text-[11px]">
                  <strong>Datos no disponibles en el contexto:</strong> {aiResult.dataGaps.join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right 5 cols: Honest Pixel-Diff Motion Sampler & Manual Assisted Pitch Calibration */}
      <div className="xl:col-span-5 space-y-4">
        {/* Real Client-Side Frame Motion Analyzer */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>Actividad Óptica Real por Fotogramas</span>
            </h3>
            <button
              type="button"
              disabled={samplingMotion}
              onClick={sampleRealPixelMotion}
              className="px-3 py-1 rounded-lg bg-[#2E8B6D] disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{samplingMotion ? 'Muestreando...' : 'Medir Movimiento'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Mide diferencias de color entre muestras del video cada 2 segundos. Los movimientos de cámara y los cortes también afectan la curva.
          </p>

          {motionSeries.length > 0 && (
            <div className="h-36 rounded-xl bg-[#0B0F17] border border-white/[0.08] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={motionSeries}>
                  <XAxis dataKey="timeLabel" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: '#111722', borderColor: 'rgba(255,255,255,0.12)', fontSize: 11 }} />
                  <Line type="monotone" dataKey="motionPct" name="Intensidad Óptica (%)" stroke="#2E8B6D" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Manual / Assisted Pitch Coordinate Tracking Recorder */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-[#C83246]" />
              <span>Tracking Asistido Calibrado ({videoTracking.length} pts)</span>
            </h3>
            {videoTracking.length > 0 && (
              <button
                type="button"
                onClick={() => onClearTrackingForVideo(activeVideo.id)}
                className="text-slate-400 hover:text-rose-400 cursor-pointer"
                title="Limpiar muestras tracking"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={trackingAthleteId}
              onChange={(e) => setTrackingAthleteId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-white"
            >
              {athletes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.jerseyNumber ? `#${a.jerseyNumber} ` : ''}
                  {a.fullName}
                </option>
              ))}
              {athletes.length === 0 && <option value="anon">Jugador En Foco</option>}
            </select>
            <select
              value={trackingTeamSide}
              onChange={(e) => setTrackingTeamSide(e.target.value as 'Propio' | 'Rival')}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-white"
            >
              <option value="Propio">Propio</option>
              <option value="Rival">Rival</option>
            </select>
          </div>

          <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0d2d1b]">
            <svg
              viewBox="0 0 100 64"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(2, Math.min(98, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                const y = Math.max(4, Math.min(96, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
                const ath = athletes.find((a) => a.id === trackingAthleteId);
                onAddTrackingSample({
                  videoId: activeVideo.id,
                  timeSec: currentTimeSec,
                  playerId: ath?.id,
                  playerLabel: ath?.fullName || 'Jugador En Foco',
                  teamSide: trackingTeamSide,
                  x,
                  y,
                  source: 'manual_calibrated',
                });
              }}
              className="w-full block cursor-crosshair"
            >
              <rect x={2} y={2} width={96} height={60} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
              <line x1={50} y1={2} x2={50} y2={62} stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
              <circle cx={50} cy={32} r={8.5} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
              {videoTracking.length > 1 && (
                <polyline
                  points={videoTracking.map((s) => `${s.x},${(s.y / 100) * 64}`).join(' ')}
                  fill="none"
                  stroke="#3B7DDD"
                  strokeWidth="0.7"
                />
              )}
              {videoTracking.map((s) => (
                <circle
                  key={s.id}
                  cx={s.x}
                  cy={(s.y / 100) * 64}
                  r={1.8}
                  fill={s.teamSide === 'Rival' ? '#C83246' : '#3B7DDD'}
                  stroke="#fff"
                  strokeWidth="0.4"
                />
              ))}
            </svg>
          </div>
          <p className="text-[11px] text-slate-400">
            Haz clic sobre la cancha en el instante actual ({formatTimecode(currentTimeSec)}) para registrar posiciones reales en Mapas & Tracking.
          </p>
        </div>
      </div>
    </div>
  );
};
