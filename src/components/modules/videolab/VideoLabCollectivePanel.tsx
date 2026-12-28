import React, { useMemo, useState } from 'react';
import { Compass, Layers, Save, Shield, Users } from 'lucide-react';
import {
  FieldCalibration,
  PlayerTrackTarget,
  VideoLabEventClip,
  VideoLabTacticalAnalysis,
  VideoLabVideoAsset,
} from '../../../types/videolab';
import { computeCollectiveMetrics, interpolateTrackBox } from '../../../lib/playerTrackingAI';
import { formatTimecode } from '../../../lib/videoLabUtils';

interface VideoLabCollectivePanelProps {
  activeVideo: VideoLabVideoAsset;
  currentTimeSec: number;
  tracks: PlayerTrackTarget[];
  calibration: FieldCalibration | undefined;
  clips: VideoLabEventClip[];
  existingAnalysis?: VideoLabTacticalAnalysis;
  canManage: boolean;
  onSaveTacticalAnalysis: (analysis: VideoLabTacticalAnalysis) => void;
  onNotify: (msg: string) => void;
}

export const VideoLabCollectivePanel: React.FC<VideoLabCollectivePanelProps> = ({
  activeVideo,
  currentTimeSec,
  tracks,
  calibration,
  clips,
  existingAnalysis,
  canManage,
  onSaveTacticalAnalysis,
  onNotify,
}) => {
  const [notesSummary, setNotesSummary] = useState(existingAnalysis?.collectiveSummary || '');
  const [pressingNote, setPressingNote] = useState(existingAnalysis?.pressingModel || '');

  const videoTracks = useMemo(
    () => tracks.filter((t) => t.videoId === activeVideo.id),
    [tracks, activeVideo.id]
  );

  const videoClips = useMemo(
    () => clips.filter((c) => c.videoId === activeVideo.id),
    [clips, activeVideo.id]
  );

  const metrics = useMemo(
    () => computeCollectiveMetrics(videoTracks, currentTimeSec, calibration),
    [videoTracks, currentTimeSec, calibration]
  );

  const phaseBreakdown = useMemo(() => {
    const phases = [
      'Organización Ofensiva',
      'Transición Defensiva',
      'Organización Defensiva',
      'Transición Ofensiva',
      'ABP / Balón Parado',
    ] as const;
    return phases.map((phase) => ({
      phase,
      count: videoClips.filter((c) => c.phase === phase).length,
      positives: videoClips.filter((c) => c.phase === phase && c.outcome === 'Positivo').length,
      critical: videoClips.filter((c) => c.phase === phase && (c.outcome === 'Crítico' || c.outcome === 'A Mejorar')).length,
    }));
  }, [videoClips]);

  const pressingCount = useMemo(
    () => videoClips.filter((c) => c.tag.toLowerCase().includes('presi') || c.tag.toLowerCase().includes('recuper')).length,
    [videoClips]
  );

  const transitionCount = useMemo(
    () => videoClips.filter((c) => c.phase === 'Transición Ofensiva' || c.phase === 'Transición Defensiva').length,
    [videoClips]
  );

  const handleSaveSnapshot = () => {
    const now = new Date().toISOString();
    const next: VideoLabTacticalAnalysis = existingAnalysis
      ? {
          ...existingAnalysis,
          systemOfPlay: existingAnalysis.systemOfPlay || metrics.estimatedShape,
          pressingModel: pressingNote || existingAnalysis.pressingModel,
          widthAndDepth: `Amplitud: ${
            metrics.widthMeters !== null ? `${metrics.widthMeters}m` : `${metrics.widthPct}%`
          } · Profundidad: ${
            metrics.depthMeters !== null ? `${metrics.depthMeters}m` : `${metrics.depthPct}%`
          }`,
          collectiveSummary:
            notesSummary ||
            `Snapshot colectivo en ${formatTimecode(currentTimeSec)}: estructura ${metrics.estimatedShape}, ${metrics.activePlayerCount} jugadores activos.`,
          updatedAtISO: now,
        }
      : {
          id: `tact_${Date.now()}`,
          videoId: activeVideo.id,
          title: `Análisis Colectivo — ${activeVideo.title}`,
          systemOfPlay: metrics.estimatedShape,
          defensiveBlockHeight:
            metrics.lineHeightsPct.defensa !== null
              ? metrics.lineHeightsPct.defensa < 32
                ? 'Bajo'
                : metrics.lineHeightsPct.defensa > 55
                ? 'Alto'
                : 'Medio'
              : 'Medio',
          pressingModel: pressingNote || `${pressingCount} acciones de presión/recuperación registradas.`,
          defensiveOrganization: '',
          buildupPattern: '',
          widthAndDepth: `Amplitud: ${
            metrics.widthMeters !== null ? `${metrics.widthMeters}m` : `${metrics.widthPct}%`
          } · Profundidad: ${
            metrics.depthMeters !== null ? `${metrics.depthMeters}m` : `${metrics.depthPct}%`
          }`,
          numericalSuperiorities: '',
          runsAndMovements: '',
          offensiveTransition: '',
          defensiveTransition: '',
          linesBehavior: {
            defensa: metrics.lineHeightsPct.defensa !== null ? `Altura ${metrics.lineHeightsPct.defensa}%` : '',
            laterales: '',
            centrales: '',
            mediocampo: metrics.lineHeightsPct.media !== null ? `Altura ${metrics.lineHeightsPct.media}%` : '',
            delanteros: metrics.lineHeightsPct.ataque !== null ? `Altura ${metrics.lineHeightsPct.ataque}%` : '',
          },
          wingVsCentralPlay: '',
          setPiecesNotes: '',
          linkedClipIds: videoClips.slice(0, 8).map((c) => c.id),
          collectiveSummary:
            notesSummary ||
            `Snapshot colectivo en ${formatTimecode(currentTimeSec)}: estructura ${metrics.estimatedShape}, ${metrics.activePlayerCount} jugadores activos.`,
          updatedAtISO: now,
        };
    onSaveTacticalAnalysis(next);
    onNotify('Conclusiones colectivas guardadas en Análisis Táctico.');
  };

  const activeDots = useMemo(
    () =>
      videoTracks
        .map((t) => {
          const kf = interpolateTrackBox(t, currentTimeSec, 1.2);
          return kf ? { track: t, kf } : null;
        })
        .filter((x): x is { track: PlayerTrackTarget; kf: NonNullable<ReturnType<typeof interpolateTrackBox>> } => Boolean(x)),
    [videoTracks, currentTimeSec]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3B7DDD]" />
            <span>Análisis Colectivo & Ocupación de Espacios</span>
          </h2>
          <p className="text-xs text-slate-400">
            Cálculo real en el fotograma {formatTimecode(currentTimeSec)} a partir de jugadores rastreados y eventos etiquetados.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="px-3.5 py-2 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Guardar en Análisis Táctico</span>
          </button>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        <div className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722]">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Estructura</p>
          <p className="text-base font-mono font-bold text-white mt-0.5">{metrics.estimatedShape}</p>
        </div>
        <div className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722]">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Amplitud</p>
          <p className="text-base font-mono font-bold text-emerald-400 mt-0.5">
            {metrics.widthMeters !== null ? `${metrics.widthMeters} m` : `${metrics.widthPct}%`}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722]">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Profundidad</p>
          <p className="text-base font-mono font-bold text-[#3B7DDD] mt-0.5">
            {metrics.depthMeters !== null ? `${metrics.depthMeters} m` : `${metrics.depthPct}%`}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722]">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Dist. DEF–MED</p>
          <p className="text-base font-mono font-bold text-amber-300 mt-0.5">
            {metrics.interLineGapsMeters.defToMid !== null
              ? `${metrics.interLineGapsMeters.defToMid} m`
              : metrics.interLineGapsPct.defToMid !== null
              ? `${metrics.interLineGapsPct.defToMid}%`
              : '—'}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722]">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Dist. MED–ATA</p>
          <p className="text-base font-mono font-bold text-rose-300 mt-0.5">
            {metrics.interLineGapsMeters.midToAtt !== null
              ? `${metrics.interLineGapsMeters.midToAtt} m`
              : metrics.interLineGapsPct.midToAtt !== null
              ? `${metrics.interLineGapsPct.midToAtt}%`
              : '—'}
          </p>
        </div>
      </div>

      {/* Free Space Grid + Lines + Phase Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-bold text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>Mapa de Líneas & Espacios Libres</span>
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              {metrics.teamCounts.propio} propios · {metrics.teamCounts.rival} rivales
            </span>
          </div>

          <svg viewBox="0 0 100 62" className="w-full rounded-xl bg-[#0D2116] border border-white/10">
            <rect x="2" y="2" width="96" height="58" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.45" />
            <line x1="50" y1="2" x2="50" y2="60" stroke="rgba(255,255,255,0.25)" strokeWidth="0.4" />
            <circle cx="50" cy="31" r="8" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.4" />

            {/* Free space shading: green = open space, dark/red = crowded */}
            {metrics.freeSpaceGrid.map((row, r) =>
              row.map((openVal, c) => (
                <rect
                  key={`${r}_${c}`}
                  x={2 + c * 12}
                  y={2 + r * 11.6}
                  width="12"
                  height="11.6"
                  fill={
                    openVal >= 0.9
                      ? 'rgba(16, 185, 129, 0.14)'
                      : openVal >= 0.5
                      ? 'rgba(245, 158, 11, 0.25)'
                      : 'rgba(200, 50, 70, 0.42)'
                  }
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.2"
                />
              ))
            )}

            {/* Tactical lines */}
            {metrics.lineHeightsPct.defensa !== null && (
              <line
                x1={2 + metrics.lineHeightsPct.defensa * 0.96}
                y1="2"
                x2={2 + metrics.lineHeightsPct.defensa * 0.96}
                y2="60"
                stroke="#3B7DDD"
                strokeWidth="0.65"
                strokeDasharray="1.8 1.2"
              />
            )}
            {metrics.lineHeightsPct.media !== null && (
              <line
                x1={2 + metrics.lineHeightsPct.media * 0.96}
                y1="2"
                x2={2 + metrics.lineHeightsPct.media * 0.96}
                y2="60"
                stroke="#f59e0b"
                strokeWidth="0.65"
                strokeDasharray="1.8 1.2"
              />
            )}
            {metrics.lineHeightsPct.ataque !== null && (
              <line
                x1={2 + metrics.lineHeightsPct.ataque * 0.96}
                y1="2"
                x2={2 + metrics.lineHeightsPct.ataque * 0.96}
                y2="60"
                stroke="#C83246"
                strokeWidth="0.65"
                strokeDasharray="1.8 1.2"
              />
            )}

            {/* Tracked players */}
            {activeDots.map(({ track, kf }) => (
              <g key={track.id}>
                <circle
                  cx={2 + kf.x * 0.96}
                  cy={2 + kf.y * 0.58}
                  r="2.4"
                  fill={track.color}
                  stroke="#fff"
                  strokeWidth="0.4"
                />
                <text
                  x={2 + kf.x * 0.96}
                  y={2 + kf.y * 0.58 + 0.8}
                  textAnchor="middle"
                  fill="#fff"
                  fontSize="2"
                  fontWeight="700"
                >
                  {track.jerseyNumber}
                </text>
              </g>
            ))}
          </svg>

          <p className="text-[11px] text-slate-400">
            Verde = espacio libre · Ámbar/Rojo = zona congestionada. Rastrea jugadores en{' '}
            <strong className="text-white">Player Tracking AI</strong> para poblar dinámicamente las líneas y distancias.
          </p>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5 text-xs">
            <h3 className="font-bold text-white flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#C83246]" />
              <span>Fases, Presión & Transiciones</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.06]">
                <p className="text-[10px] text-slate-400">Presión / Recuperación</p>
                <p className="text-base font-mono font-bold text-emerald-400">{pressingCount}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.06]">
                <p className="text-[10px] text-slate-400">Transiciones Of/Def</p>
                <p className="text-base font-mono font-bold text-amber-300">{transitionCount}</p>
              </div>
            </div>
            <div className="space-y-1.5 pt-1">
              {phaseBreakdown.map((item) => (
                <div key={item.phase} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 truncate">{item.phase}</span>
                    <span className="font-mono text-slate-400">{item.count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#0B0F17] overflow-hidden">
                    <div
                      className="h-full bg-[#3B7DDD]"
                      style={{
                        width: `${videoClips.length ? Math.round((item.count / videoClips.length) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5 text-xs">
            <h3 className="font-bold text-white flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-cyan-400" />
              <span>Evaluación del Cuerpo Técnico</span>
            </h3>
            <textarea
              rows={2}
              value={pressingNote}
              onChange={(e) => setPressingNote(e.target.value)}
              placeholder="Modelo de presión, saltos, orientación y vigilancia..."
              className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
            />
            <textarea
              rows={2}
              value={notesSummary}
              onChange={(e) => setNotesSummary(e.target.value)}
              placeholder="Conclusiones sobre amplitud, profundidad y ocupación de espacios..."
              className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
