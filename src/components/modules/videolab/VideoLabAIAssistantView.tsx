import React, { useState } from 'react';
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
  onNotify: (msg: string) => void;
}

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
  onNotify,
}) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<VideoLabAIResult | null>(null);
  const [includeCurrentFrame, setIncludeCurrentFrame] = useState(true);

  // Honest Client-Side Frame Luminance Motion Sampler (real pixel diffs, no fake object boxes)
  const [motionSeries, setMotionSeries] = useState<Array<{ timeLabel: string; motionPct: number }>>([]);
  const [samplingMotion, setSamplingMotion] = useState(false);

  // Assisted Pitch Calibration Tracking Recorder
  const [trackingAthleteId, setTrackingAthleteId] = useState<string>(athletes[0]?.id || '');
  const [trackingTeamSide, setTrackingTeamSide] = useState<'Propio' | 'Rival'>('Propio');

  const videoClips = clips.filter((c) => c.videoId === activeVideo.id);
  const videoTracking = trackingSamples.filter((s) => s.videoId === activeVideo.id);

  const runGeminiTask = async (
    taskType: 'qa' | 'tactical_report' | 'player_report' | 'rival_report' | 'suggest_clips' | 'analyze_frame',
    customPrompt: string
  ) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const frame = includeCurrentFrame || taskType === 'analyze_frame' ? getCaptureFrameBase64() : null;
      const result = await callVideoLabAIAnalyze({
        taskType,
        prompt: customPrompt,
        frameBase64Jpeg: frame || undefined,
        videoTimestampLabel: formatTimecode(currentTimeSec, true),
        context: {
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
          clips: videoClips.map((c) => ({
            id: c.id,
            start: formatTimecode(c.startSec),
            end: formatTimecode(c.endSec),
            tag: c.tag,
            phase: c.phase,
            teamSide: c.teamSide,
            outcome: c.outcome,
            players: c.players,
            description: c.description,
            comment: c.comment,
          })),
          tacticalAnalysis: tacticalAnalysis || null,
          rivalDossier: rivalDossier || null,
        },
      });
      setAiResult(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error consultando al asistente IA.');
    } finally {
      setLoading(false);
    }
  };

  const sampleRealPixelMotion = async () => {
    const { videoEl, simCanvasEl } = getVideoOrCanvasEl();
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
      const baseTime = currentTimeSec;

      for (let i = 0; i < totalSamples; i += 1) {
        if (videoEl && videoEl.readyState >= 2) {
          videoEl.currentTime = Math.min(activeVideo.durationSec, baseTime + i * 2);
          await new Promise((r) => setTimeout(r, 140));
          octx.drawImage(videoEl, 0, 0, 160, 90);
        } else if (simCanvasEl) {
          octx.drawImage(simCanvasEl, 0, 0, 160, 90);
          await new Promise((r) => setTimeout(r, 80));
        } else {
          break;
        }

        const img = octx.getImageData(0, 0, 160, 90).data;
        if (prevPixels) {
          let diffSum = 0;
          for (let p = 0; p < img.length; p += 4) {
            diffSum += Math.abs(img[p] - prevPixels[p]) + Math.abs(img[p + 1] - prevPixels[p + 1]);
          }
          const avgDiff = diffSum / (160 * 90 * 2 * 255);
          points.push({
            timeLabel: formatTimecode(baseTime + i * 2),
            motionPct: Math.min(100, Math.round(avgDiff * 400)),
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
                Analiza únicamente los eventos reales etiquetados, fichas tácticas y fotogramas capturados del video activo.
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCurrentFrame}
                onChange={(e) => setIncludeCurrentFrame(e.target.checked)}
                className="accent-[#3B7DDD]"
              />
              <span>Adjuntar fotograma ({formatTimecode(currentTimeSec)})</span>
            </label>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-1.5 text-xs">
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                runGeminiTask(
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
                runGeminiTask(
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
                runGeminiTask(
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
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && prompt.trim() && !loading) {
                  void runGeminiTask('qa', prompt.trim());
                }
              }}
              placeholder="Ej: ¿Dónde sufrimos más intervalos defensivos según los clips etiquetados?"
              className="flex-1 px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-xs text-white"
            />
            <button
              type="button"
              disabled={loading || !prompt.trim()}
              onClick={() => runGeminiTask('qa', prompt.trim())}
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
                  Respuesta Verificada · {aiResult.model || 'Gemini'}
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
                  <p className="font-bold text-slate-300">Observaciones Citadas:</p>
                  {aiResult.verifiedObservations.map((obs, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-[#111722] border border-white/[0.06]">
                      <span className="font-mono text-[#3B7DDD] mr-2">{obs.timestamp}</span>
                      <span className="text-slate-200">{obs.observation}</span>
                      <span className="block text-[10px] text-slate-400 mt-0.5">Fuente: {obs.evidenceSource}</span>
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
            Calcula variación real de luminancia entre fotogramas consecutivos del reproductor para detectar picos de ritmo de jugada.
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
