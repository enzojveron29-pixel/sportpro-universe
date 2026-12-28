import React, { useMemo, useState } from 'react';
import { BarChart3, Flame, MapPin, Play, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FieldCalibration,
  PlayerTrackTarget,
  VideoLabEventClip,
  VideoLabTrackingSample,
  VideoLabVideoAsset,
} from '../../../types/videolab';
import { computeTrackMetrics } from '../../../lib/playerTrackingAI';
import { formatTimecode } from '../../../lib/videoLabUtils';

interface VideoLabStatsAndMapsViewProps {
  mode: 'estadisticas' | 'mapas_tracking';
  activeVideo: VideoLabVideoAsset;
  clips: VideoLabEventClip[];
  trackingSamples: VideoLabTrackingSample[];
  playerTracks?: PlayerTrackTarget[];
  fieldCalibrations?: FieldCalibration[];
  athletes: Array<{ id: string; fullName: string; jerseyNumber?: string }>;
  onJumpToClip: (clip: VideoLabEventClip) => void;
}

type MapFilterMode = 'participacion' | 'recuperaciones_perdidas' | 'finalizacion' | 'trayectorias';

export const VideoLabStatsAndMapsView: React.FC<VideoLabStatsAndMapsViewProps> = ({
  mode,
  activeVideo,
  clips,
  trackingSamples,
  playerTracks = [],
  fieldCalibrations = [],
  athletes,
  onJumpToClip,
}) => {
  const [scopeAllVideos, setScopeAllVideos] = useState(false);
  const [periodFilter, setPeriodFilter] = useState<'Todos' | '1T' | '2T' | 'ET' | 'Entrenamiento'>('Todos');
  const [playerFilter, setPlayerFilter] = useState<string>('Todos');
  const [mapMode, setMapMode] = useState<MapFilterMode>('participacion');

  const scopedClips = useMemo(() => {
    return clips.filter((c) => {
      if (!scopeAllVideos && c.videoId !== activeVideo.id) return false;
      if (periodFilter !== 'Todos' && c.period !== periodFilter) return false;
      if (playerFilter !== 'Todos') {
        const matchId = c.playerIds.includes(playerFilter);
        const ath = athletes.find((a) => a.id === playerFilter);
        const matchName = ath ? c.players.some((p) => p.toLowerCase().includes(ath.fullName.toLowerCase())) : false;
        if (!matchId && !matchName) return false;
      }
      return true;
    });
  }, [clips, scopeAllVideos, activeVideo.id, periodFilter, playerFilter, athletes]);

  const scopedTracking = useMemo(() => {
    return trackingSamples.filter((s) => {
      if (!scopeAllVideos && s.videoId !== activeVideo.id) return false;
      if (playerFilter !== 'Todos' && s.playerId && s.playerId !== playerFilter) return false;
      return true;
    });
  }, [trackingSamples, scopeAllVideos, activeVideo.id, playerFilter]);

  // Manual Tagging Breakdown Metrics
  const manualSummary = useMemo(() => {
    const countMatch = (substr: string) =>
      scopedClips.filter((c) => c.tag.toLowerCase().includes(substr)).length;

    const byActionMap = new Map<string, { action: string; propio: number; rival: number }>();
    scopedClips.forEach((c) => {
      const cur = byActionMap.get(c.tag) || { action: c.tag, propio: 0, rival: 0 };
      if (c.teamSide === 'Rival') cur.rival += 1;
      else cur.propio += 1;
      byActionMap.set(c.tag, cur);
    });

    const byHalf = ['1T', '2T', 'ET', 'Entrenamiento'].map((half) => ({
      half,
      acciones: scopedClips.filter((c) => c.period === half).length,
      positivas: scopedClips.filter((c) => c.period === half && c.outcome === 'Positivo').length,
      criticas: scopedClips.filter((c) => c.period === half && (c.outcome === 'A Mejorar' || c.outcome === 'Crítico')).length,
    }));

    const byPlayerMap = new Map<string, { player: string; total: number; positivos: number; perdidas: number; recuperaciones: number }>();
    scopedClips.forEach((c) => {
      const names = c.players.length > 0 ? c.players : ['Sin asignar'];
      names.forEach((pl) => {
        const cur = byPlayerMap.get(pl) || { player: pl, total: 0, positivos: 0, perdidas: 0, recuperaciones: 0 };
        cur.total += 1;
        if (c.outcome === 'Positivo') cur.positivos += 1;
        if (c.tag.toLowerCase().includes('pérdid')) cur.perdidas += 1;
        if (c.tag.toLowerCase().includes('recuper')) cur.recuperaciones += 1;
        byPlayerMap.set(pl, cur);
      });
    });

    return {
      total: scopedClips.length,
      recuperaciones: countMatch('recuper'),
      perdidas: countMatch('pérdid'),
      rematesYGoles: countMatch('remate') + countMatch('gol'),
      centros: countMatch('centro'),
      duelos: countMatch('duelo'),
      presion: countMatch('presión'),
      byActionChart: Array.from(byActionMap.values()).sort((a, b) => b.propio + b.rival - (a.propio + a.rival)).slice(0, 10),
      byHalf,
      byPlayerTable: Array.from(byPlayerMap.values()).sort((a, b) => b.total - a.total),
    };
  }, [scopedClips]);

  // Coordinate-verified spatial events ONLY (never fabricate from coordinate-less counts)
  const coordinateEvents = useMemo(() => {
    const withPos = scopedClips.filter((c) => Boolean(c.pitchPos));
    if (mapMode === 'recuperaciones_perdidas') {
      return withPos.filter(
        (c) => c.tag.toLowerCase().includes('recuper') || c.tag.toLowerCase().includes('pérdid')
      );
    }
    if (mapMode === 'finalizacion') {
      return withPos.filter(
        (c) =>
          c.tag.toLowerCase().includes('remate') ||
          c.tag.toLowerCase().includes('gol') ||
          c.tag.toLowerCase().includes('centro') ||
          c.tag.toLowerCase().includes('pelota parada')
      );
    }
    if (mapMode === 'trayectorias') {
      return withPos.filter((c) => Boolean(c.endPitchPos));
    }
    return withPos;
  }, [scopedClips, mapMode]);

  const spatialTrackingMetrics = useMemo(() => {
    const allCoords = [
      ...coordinateEvents.map((c) => c.pitchPos!),
      ...scopedTracking.map((t) => ({ x: t.x, y: t.y })),
    ];
    const total = allCoords.length;
    if (total === 0) return null;
    const offensivePct = Math.round((allCoords.filter((p) => p.x > 66.6).length / total) * 100);
    const middlePct = Math.round((allCoords.filter((p) => p.x >= 33.3 && p.x <= 66.6).length / total) * 100);
    const defensivePct = Math.round((allCoords.filter((p) => p.x < 33.3).length / total) * 100);
    const avgX = Math.round(allCoords.reduce((acc, p) => acc + p.x, 0) / total);
    return { total, offensivePct, middlePct, defensivePct, avgX };
  }, [coordinateEvents, scopedTracking]);

  const FilterHeader = (
    <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          {mode === 'estadisticas' ? (
            <BarChart3 className="w-4 h-4 text-[#3B7DDD]" />
          ) : (
            <Flame className="w-4 h-4 text-[#C83246]" />
          )}
          <span>
            {mode === 'estadisticas'
              ? 'Estadísticas & Visualizaciones de VideoAnálisis'
              : 'Mapas de Calor & Tracking Espacial Verificado'}
          </span>
        </h2>
        <p className="text-xs text-slate-400">
          {mode === 'estadisticas'
            ? 'Separación explícita entre métricas de etiquetado manual y cálculos espaciales con coordenadas.'
            : 'Generado únicamente a partir de coordenadas reales etiquetadas o calibradas en VideoLab PRO.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setScopeAllVideos((v) => !v)}
          className={`px-3 py-1.5 rounded-xl border cursor-pointer ${
            scopeAllVideos
              ? 'border-[#3B7DDD] bg-[#182338] text-white font-semibold'
              : 'border-white/10 bg-[#0B0F17] text-slate-300'
          }`}
        >
          {scopeAllVideos ? 'Todos los Videos' : 'Solo Video Activo'}
        </button>

        <select
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value as typeof periodFilter)}
          className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
        >
          <option value="Todos">Todos los períodos</option>
          <option value="1T">1° Tiempo</option>
          <option value="2T">2° Tiempo</option>
          <option value="ET">Suplementario</option>
          <option value="Entrenamiento">Entrenamiento</option>
        </select>

        <select
          value={playerFilter}
          onChange={(e) => setPlayerFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
        >
          <option value="Todos">Todos los jugadores</option>
          {athletes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.jerseyNumber ? `#${a.jerseyNumber} ` : ''}
              {a.fullName}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  if (mode === 'estadisticas') {
    return (
      <div className="space-y-4">
        {FilterHeader}

        {/* Section A: Pure Manual Event Tagging Metrics */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#3B7DDD]">
              1. Métricas de Etiquetado Manual (Eventos Reales)
            </h3>
            <span className="text-[11px] font-mono text-slate-400">{manualSummary.total} eventos analizados</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'Total Eventos', val: manualSummary.total },
              { label: 'Recuperaciones', val: manualSummary.recuperaciones },
              { label: 'Pérdidas', val: manualSummary.perdidas },
              { label: 'Remates & Goles', val: manualSummary.rematesYGoles },
              { label: 'Centros', val: manualSummary.centros },
              { label: 'Duelos / Presiones', val: `${manualSummary.duelos} / ${manualSummary.presion}` },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
                <p className="text-[10px] font-mono uppercase text-slate-400">{k.label}</p>
                <p className="text-lg font-bold font-mono tabular-nums text-white mt-0.5">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
              <p className="text-xs font-semibold text-white mb-3">Distribución por Categoría (Propio vs Rival)</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={manualSummary.byActionChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="action" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={55} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#111722', borderColor: 'rgba(255,255,255,0.12)', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="propio" name="Propio" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="rival" name="Rival" fill="#C83246" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
              <p className="text-xs font-semibold text-white mb-3">Desglose por Tiempo / Período</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={manualSummary.byHalf}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="half" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#111722', borderColor: 'rgba(255,255,255,0.12)', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="positivas" name="Positivas" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="criticas" name="A Mejorar / Críticas" fill="#C68A32" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Player Table */}
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0F17] text-slate-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="px-3 py-2">Jugador / Referencia</th>
                  <th className="px-3 py-2">Eventos</th>
                  <th className="px-3 py-2">Positivos</th>
                  <th className="px-3 py-2">Recuperaciones</th>
                  <th className="px-3 py-2">Pérdidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] bg-[#111722]">
                {manualSummary.byPlayerTable.map((row) => (
                  <tr key={row.player}>
                    <td className="px-3 py-2 font-medium text-white">{row.player}</td>
                    <td className="px-3 py-2 font-mono tabular-nums text-slate-200">{row.total}</td>
                    <td className="px-3 py-2 font-mono tabular-nums text-emerald-400">{row.positivos}</td>
                    <td className="px-3 py-2 font-mono tabular-nums text-[#3B7DDD]">{row.recuperaciones}</td>
                    <td className="px-3 py-2 font-mono tabular-nums text-rose-400">{row.perdidas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section B: Spatial / Tracking-Derived Metrics */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            2. Cálculos de Tracking Espacial (Solo Eventos con Coordenadas Reales)
          </h3>
          {!spatialTrackingMetrics ? (
            <div className="p-4 rounded-xl border border-white/[0.08] bg-[#0B0F17] text-xs text-slate-400 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                No hay eventos con coordenadas de cancha ni muestras de tracking registradas en este filtro. Marca la posición en cancha al etiquetar o usa el registro asistido en IA & Visión.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
                <p className="text-[10px] font-mono uppercase text-slate-400">Puntos Reales</p>
                <p className="text-lg font-bold font-mono text-white">{spatialTrackingMetrics.total}</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
                <p className="text-[10px] font-mono uppercase text-slate-400">Tercio Propio</p>
                <p className="text-lg font-bold font-mono text-[#3B7DDD]">{spatialTrackingMetrics.defensivePct}%</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
                <p className="text-[10px] font-mono uppercase text-slate-400">Zona Media</p>
                <p className="text-lg font-bold font-mono text-amber-400">{spatialTrackingMetrics.middlePct}%</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
                <p className="text-[10px] font-mono uppercase text-slate-400">Tercio Ofensivo</p>
                <p className="text-lg font-bold font-mono text-[#C83246]">{spatialTrackingMetrics.offensivePct}%</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
                <p className="text-[10px] font-mono uppercase text-slate-400">Altura Media X</p>
                <p className="text-lg font-bold font-mono text-white">{spatialTrackingMetrics.avgX}m / 100</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAPAS & TRACKING VIEW (STRICTLY COORDINATE-DRIVEN)
  // =========================================================================
  return (
    <div className="space-y-4">
      {FilterHeader}

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'participacion', label: 'Zonas de Participación' },
          { id: 'recuperaciones_perdidas', label: 'Recuperaciones & Pérdidas' },
          { id: 'finalizacion', label: 'Zonas de Finalización & Centros' },
          { id: 'trayectorias', label: 'Trayectorias Registradas' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMapMode(tab.id as MapFilterMode)}
            className={`px-3 py-1.5 rounded-xl border cursor-pointer ${
              mapMode === tab.id
                ? 'border-[#C83246] bg-[#C83246]/20 text-white font-semibold'
                : 'border-white/10 bg-[#111722] text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {coordinateEvents.length === 0 && scopedTracking.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-10 text-center space-y-2">
          <MapPin className="w-8 h-8 text-amber-400 mx-auto" />
          <p className="text-sm font-bold text-white">Sin datos espaciales verificados para este filtro</p>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            VideoLab PRO nunca inventa mapas de calor a partir de conteos sin ubicación. Etiqueta eventos tocando la cancha o registra puntos de seguimiento calibrados en IA & Visión.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                {coordinateEvents.length} eventos con coordenada + {scopedTracking.length} muestras tracking
              </span>
              <span className="font-mono text-slate-400">ATAQUE PROPIO →</span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#0d2d1b]">
              <svg viewBox="0 0 100 64" className="w-full block">
                <defs>
                  <radialGradient id="vl-heat-pos" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#2E8B6D" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#2E8B6D" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="vl-heat-neg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#C83246" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#C83246" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <rect key={i} x={i * 12.5} y={0} width={12.5} height={64} fill={i % 2 === 0 ? '#144428' : '#184f2f'} />
                ))}
                <rect x={2} y={2} width={96} height={60} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <line x1={50} y1={2} x2={50} y2={62} stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <circle cx={50} cy={32} r={8.5} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <rect x={2} y={14} width={15} height={36} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <rect x={83} y={14} width={15} height={36} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />

                {/* Thermal spots */}
                {coordinateEvents.map((c) => (
                  <circle
                    key={`h_${c.id}`}
                    cx={c.pitchPos!.x}
                    cy={(c.pitchPos!.y / 100) * 64}
                    r={11}
                    fill={
                      c.tag.toLowerCase().includes('pérdid') || c.teamSide === 'Rival'
                        ? 'url(#vl-heat-neg)'
                        : 'url(#vl-heat-pos)'
                    }
                  />
                ))}

                {/* Trajectories if present */}
                {coordinateEvents
                  .filter((c) => c.endPitchPos)
                  .map((c) => (
                    <line
                      key={`tr_${c.id}`}
                      x1={c.pitchPos!.x}
                      y1={(c.pitchPos!.y / 100) * 64}
                      x2={c.endPitchPos!.x}
                      y2={(c.endPitchPos!.y / 100) * 64}
                      stroke={c.color}
                      strokeWidth="0.65"
                      strokeDasharray="1.4 0.8"
                    />
                  ))}

                {/* Tracking path */}
                {scopedTracking.length > 1 && (
                  <polyline
                    points={scopedTracking.map((s) => `${s.x},${(s.y / 100) * 64}`).join(' ')}
                    fill="none"
                    stroke="#3B7DDD"
                    strokeWidth="0.6"
                  />
                )}

                {/* Event pins */}
                {coordinateEvents.map((c, idx) => (
                  <g
                    key={`p_${c.id}`}
                    onClick={() => onJumpToClip(c)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={c.pitchPos!.x}
                      cy={(c.pitchPos!.y / 100) * 64}
                      r={2.3}
                      fill={c.color}
                      stroke="#fff"
                      strokeWidth="0.45"
                    />
                    <text
                      x={c.pitchPos!.x}
                      y={(c.pitchPos!.y / 100) * 64 + 0.75}
                      textAnchor="middle"
                      fill="#fff"
                      fontSize="2"
                      fontWeight="700"
                    >
                      {idx + 1}
                    </text>
                  </g>
                ))}

                {scopedTracking.map((s) => (
                  <circle
                    key={s.id}
                    cx={s.x}
                    cy={(s.y / 100) * 64}
                    r={1.4}
                    fill="#3B7DDD"
                    stroke="#fff"
                    strokeWidth="0.35"
                  />
                ))}
              </svg>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Eventos Mapeados ({coordinateEvents.length})
            </h4>
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1 text-xs">
              {coordinateEvents.map((c, idx) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">
                      #{idx + 1} · {c.tag}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {formatTimecode(c.timestampSec)} · ({c.pitchPos?.x}%, {c.pitchPos?.y}%)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToClip(c)}
                    className="p-1.5 rounded-lg bg-[#C83246] text-white cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {playerTracks.filter((t) => scopeAllVideos || t.videoId === activeVideo.id).length > 0 && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5 text-xs">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Métricas Reales — Player Tracking AI
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-3">Jugador</th>
                  <th className="py-2 pr-3">Equipo</th>
                  <th className="py-2 pr-3">Muestras</th>
                  <th className="py-2 pr-3">Distancia</th>
                  <th className="py-2 pr-3">Vel. Media</th>
                  <th className="py-2 pr-3">Vel. Máxima</th>
                  <th className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {playerTracks
                  .filter((t) => scopeAllVideos || t.videoId === activeVideo.id)
                  .map((t) => {
                    const cal = fieldCalibrations.find((c) => c.videoId === t.videoId);
                    const m = computeTrackMetrics(t, cal);
                    return (
                      <tr key={t.id} className="border-b border-white/[0.05] text-slate-200">
                        <td className="py-2 pr-3 font-semibold text-white">
                          #{t.jerseyNumber} {t.playerName}
                        </td>
                        <td className="py-2 pr-3">{t.teamSide}</td>
                        <td className="py-2 pr-3 font-mono">{m.keyframeCount}</td>
                        <td className="py-2 pr-3 font-mono">
                          {m.totalDistMeters !== null ? `${m.totalDistMeters} m` : `${m.totalDistPct}%`}
                        </td>
                        <td className="py-2 pr-3 font-mono">
                          {m.avgSpeedValue !== null ? `${m.avgSpeedValue} ${m.speedUnit}` : 'Sin calibrar'}
                        </td>
                        <td className="py-2 pr-3 font-mono text-emerald-400">
                          {m.maxSpeedValue !== null ? `${m.maxSpeedValue} ${m.speedUnit}` : 'Sin calibrar'}
                        </td>
                        <td className="py-2 font-mono uppercase text-[10px]">{t.status}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
