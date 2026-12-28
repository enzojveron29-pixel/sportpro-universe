import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  ListVideo,
  MonitorPlay,
  Plus,
  QrCode,
  Trash2,
} from 'lucide-react';
import {
  FieldCalibration,
  PlayerTrackTarget,
  VideoLabEventClip,
  VideoLabPlaylist,
  VideoLabReport,
  VideoLabReportFrame,
  VideoLabReportKind,
  VideoLabVideoAsset,
  VideoLabVisibility,
} from '../../../types/videolab';
import { computeTrackMetrics } from '../../../lib/playerTrackingAI';
import { exportVideoLabReportPDF } from '../../../lib/videolabStorage';
import { formatTimecode } from '../../../lib/videoLabUtils';

interface VideoLabPlaylistsAndReportsViewProps {
  mode: 'playlists' | 'informes';
  institutionName: string;
  institutionCrestInitials?: string;
  institutionLogoUrl?: string;
  activeVideo: VideoLabVideoAsset;
  clips: VideoLabEventClip[];
  playlists: VideoLabPlaylist[];
  reports: VideoLabReport[];
  capturedFrames: VideoLabReportFrame[];
  playerTracks?: PlayerTrackTarget[];
  fieldCalibrations?: FieldCalibration[];
  athletes?: Array<{ id: string; fullName: string; jerseyNumber?: string }>;
  canEdit: boolean;
  canShare: boolean;
  onCreatePlaylist: (pl: Omit<VideoLabPlaylist, 'id' | 'createdAtISO'>) => void;
  onUpdatePlaylist: (id: string, patch: Partial<VideoLabPlaylist>) => void;
  onDeletePlaylist: (id: string) => void;
  onLaunchPresentation: (playlist: VideoLabPlaylist | null, targetClips: VideoLabEventClip[]) => void;
  onSharePlaylistQR: (pl: VideoLabPlaylist) => void;
  onCreateReport: (rep: Omit<VideoLabReport, 'id' | 'createdAtISO'>) => void;
  onUpdateReport: (id: string, patch: Partial<VideoLabReport>) => void;
  onDeleteReport: (id: string) => void;
  onNotify: (msg: string) => void;
}

const REPORT_TYPES: Array<{ id: VideoLabReportKind; label: string }> = [
  { id: 'partido', label: 'Informe de Partido' },
  { id: 'equipo', label: 'Informe de Equipo' },
  { id: 'jugador', label: 'Informe Individual Jugador' },
  { id: 'rival', label: 'Informe de Rival' },
  { id: 'pelota_parada', label: 'Informe Pelota Parada' },
  { id: 'categoria', label: 'Informe de Categoría' },
  { id: 'comparativo', label: 'Informe Comparativo' },
  { id: 'evolucion', label: 'Informe de Evolución' },
];
type Sections = NonNullable<VideoLabReport['sections']>;
const SECTION_FIELDS: Array<[keyof Sections, string]> = [ ['strengths','Fortalezas'], ['weaknesses','Debilidades'],
  ['attack','Comportamiento ofensivo'], ['defense','Comportamiento defensivo'], ['transitions','Transiciones'],
  ['individual','Análisis individual'], ['training','Recomendaciones de entrenamiento'] ];
const SectionFields: React.FC<{ value: Sections; onChange: (v: Sections) => void }> = ({ value, onChange }) =>
  <details className="space-y-2 rounded-xl border border-white/10 p-2"><summary className="cursor-pointer font-semibold text-slate-200">Secciones del análisis</summary>
    {SECTION_FIELDS.map(([key,label]) => <label key={key} className="block text-xs text-slate-400">{label}<textarea rows={2} value={value[key] || ''} onChange={e => onChange({ ...value, [key]: e.target.value })} className="w-full rounded-lg border border-white/10 bg-[#0B0F17] p-2 text-white"/></label>)}
  </details>;

export const VideoLabPlaylistsAndReportsView: React.FC<VideoLabPlaylistsAndReportsViewProps> = ({
  mode,
  institutionName,
  institutionCrestInitials,
  institutionLogoUrl,
  activeVideo,
  clips,
  playlists,
  reports,
  capturedFrames,
  playerTracks = [],
  fieldCalibrations = [],
  athletes = [],
  canEdit,
  canShare,
  onCreatePlaylist,
  onUpdatePlaylist,
  onDeletePlaylist,
  onLaunchPresentation,
  onSharePlaylistQR,
  onCreateReport,
  onUpdateReport,
  onDeleteReport,
  onNotify,
}) => {
  // Playlist builder state
  const [plName, setPlName] = useState('');
  const [plTheme, setPlTheme] = useState('');
  const [plAudience, setPlAudience] = useState<VideoLabPlaylist['targetAudience']>('Plantel Completo');
  const [plVisibility, setPlVisibility] = useState<VideoLabVisibility>('team');
  const [plSelectedClipIds, setPlSelectedClipIds] = useState<string[]>([]);

  // Report builder state
  const [repKind, setRepKind] = useState<VideoLabReportKind>('partido');
  const [repTitle, setRepTitle] = useState('');
  const [repAthleteId, setRepAthleteId] = useState('');
  const [repSummary, setRepSummary] = useState('');
  const [repConclusions, setRepConclusions] = useState('');
  const [repSections, setRepSections] = useState<Sections>({});
  const [editingReport, setEditingReport] = useState<VideoLabReport | null>(null);
  const [repClipIds, setRepClipIds] = useState<string[]>(() =>
    clips.filter((c) => c.videoId === activeVideo.id).map((c) => c.id)
  );

  const videoClips = useMemo(
    () => clips.filter((c) => c.videoId === activeVideo.id),
    [clips, activeVideo.id]
  );

  if (mode === 'playlists') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ListVideo className="w-4 h-4 text-[#C83246]" />
              <span>Listas de Reproducción & Modo Vestuario</span>
            </h2>
            <p className="text-xs text-slate-400">
              Agrupa clips por temática, ordena secuencias, comparte con autorización y proyecta en pantalla completa.
            </p>
          </div>

          <button
            type="button"
            disabled={videoClips.length === 0}
            onClick={() => onLaunchPresentation(null, videoClips)}
            className="px-4 py-2 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MonitorPlay className="w-4 h-4" />
            <span>Presentar Video Activo</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {canEdit && (
            <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs h-fit">
              <h3 className="font-bold text-white">Crear Nueva Lista</h3>
              <input
                type="text"
                value={plName}
                onChange={(e) => setPlName(e.target.value)}
                placeholder="Nombre de la lista (ej. Claves Presión)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
              />
              <input
                type="text"
                value={plTheme}
                onChange={(e) => setPlTheme(e.target.value)}
                placeholder="Temática táctica"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={plAudience}
                  onChange={(e) => setPlAudience(e.target.value as VideoLabPlaylist['targetAudience'])}
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                >
                  <option value="Plantel Completo">Plantel Completo</option>
                  <option value="Defensores">Defensores</option>
                  <option value="Mediocampistas">Mediocampistas</option>
                  <option value="Delanteros">Delanteros</option>
                  <option value="Arqueros">Arqueros</option>
                  <option value="Cuerpo Técnico">Cuerpo Técnico</option>
                  <option value="Individual">Individual</option>
                </select>
                <select
                  value={plVisibility}
                  onChange={(e) => setPlVisibility(e.target.value as VideoLabVisibility)}
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                >
                  <option value="team">Plantel Autorizado</option>
                  <option value="staff">Solo Staff</option>
                  <option value="shared_athletes">Deportistas</option>
                </select>
              </div>

              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                <p className="text-[11px] text-slate-400">Seleccionar clips ({plSelectedClipIds.length}):</p>
                {videoClips.map((c) => {
                  const checked = plSelectedClipIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 p-2 rounded-lg border border-white/[0.08] bg-[#0B0F17] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setPlSelectedClipIds((prev) =>
                            checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                          )
                        }
                        className="accent-[#3B7DDD]"
                      />
                      <span className="truncate text-white flex-1">{c.title || c.tag}</span>
                      <span className="font-mono text-[10px] text-slate-400">{formatTimecode(c.startSec)}</span>
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!plName.trim() || plSelectedClipIds.length === 0}
                onClick={() => {
                  onCreatePlaylist({
                    name: plName.trim(),
                    theme: plTheme.trim() || 'General',
                    description: `Secuencia de ${plSelectedClipIds.length} clips`,
                    targetAudience: plAudience,
                    clipIds: plSelectedClipIds,
                    visibility: plVisibility,
                    allowedAthleteIds: [],
                    createdBy: activeVideo.analystName,
                  });
                  setPlName('');
                  setPlTheme('');
                  setPlSelectedClipIds([]);
                  onNotify('Lista de reproducción creada.');
                }}
                className="w-full py-2 rounded-xl bg-[#3B7DDD] disabled:opacity-40 text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Guardar Playlist</span>
              </button>
            </div>
          )}

          <div className={`${canEdit ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
            {playlists.map((pl) => {
              const plClips = pl.clipIds
                .map((id) => clips.find((c) => c.id === id))
                .filter((c): c is VideoLabEventClip => Boolean(c));

              return (
                <div key={pl.id} className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-white">{pl.name}</h4>
                      <p className="text-[11px] text-slate-400">
                        {pl.theme} · {pl.targetAudience} · {plClips.length} clips
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={plClips.length === 0}
                        onClick={() => onLaunchPresentation(pl, plClips)}
                        className="px-3 py-1.5 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" />
                        <span>Presentar</span>
                      </button>
                      {canShare && (
                        <button
                          type="button"
                          onClick={() => onSharePlaylistQR(pl)}
                          className="p-2 rounded-xl border border-white/15 bg-[#0B0F17] text-slate-300 hover:text-white cursor-pointer"
                          title="Compartir Smart QR"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeletePlaylist(pl.id)}
                          className="p-2 rounded-xl border border-white/15 bg-[#0B0F17] text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Ordered Clips inside Playlist */}
                  <div className="space-y-1.5">
                    {plClips.map((c, idx) => (
                      <div
                        key={c.id}
                        className="px-3 py-1.5 rounded-xl border border-white/[0.06] bg-[#0B0F17] flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate text-slate-200">
                          {idx + 1}. {c.title || c.tag} ({formatTimecode(c.startSec)}–{formatTimecode(c.endSec)})
                        </span>
                        {canEdit && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const arr = [...pl.clipIds];
                                [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                onUpdatePlaylist(pl.id, { clipIds: arr });
                              }}
                              className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === plClips.length - 1}
                              onClick={() => {
                                const arr = [...pl.clipIds];
                                [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                                onUpdatePlaylist(pl.id, { clipIds: arr });
                              }}
                              className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // REPORTS & PRESENTATIONS BUILDER (8 REPORT TYPES + REAL PDF)
  // =========================================================================
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#3B7DDD]" />
            <span>Generador de Informes & Presentaciones (8 Plantillas)</span>
          </h2>
          <p className="text-xs text-slate-400">
            Incluye fotogramas capturados ({capturedFrames.length} disponibles), estadísticas reales y clips para exportar en PDF.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs h-fit">
          <h3 className="font-bold text-white">Nuevo Informe VideoLab</h3>
          <select
            value={repKind}
            onChange={(e) => setRepKind(e.target.value as VideoLabReportKind)}
            className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
          >
            {REPORT_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={repTitle}
            onChange={(e) => setRepTitle(e.target.value)}
            placeholder="Título del informe..."
            className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
          />
          {athletes.length > 0 && (
            <select
              value={repAthleteId}
              onChange={(e) => setRepAthleteId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
            >
              <option value="">Sin jugador específico (informe de equipo/partido)</option>
              {athletes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.jerseyNumber ? `#${a.jerseyNumber} ` : ''}{a.fullName}
                </option>
              ))}
            </select>
          )}
          <textarea
            rows={3}
            value={repSummary}
            onChange={(e) => setRepSummary(e.target.value)}
            placeholder="Resumen ejecutivo y observaciones clave..."
            className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
          />
          <textarea
            rows={2}
            value={repConclusions}
            onChange={(e) => setRepConclusions(e.target.value)}
            placeholder="Conclusiones y plan de acción..."
            className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
          />
          <SectionFields value={repSections} onChange={setRepSections}/>

          <div className="space-y-1 max-h-36 overflow-y-auto">
            <p className="text-[11px] text-slate-400">Clips a adjuntar ({repClipIds.length}):</p>
            {videoClips.map((c) => {
              const checked = repClipIds.includes(c.id);
              return (
                <label key={c.id} className="flex items-center gap-2 p-1.5 rounded-lg bg-[#0B0F17] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setRepClipIds((prev) =>
                        checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                      )
                    }
                    className="accent-[#3B7DDD]"
                  />
                  <span className="truncate text-white">{c.title || c.tag}</span>
                </label>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!repTitle.trim()}
            onClick={() => {
              onCreateReport({
                kind: repKind,
                title: repTitle.trim(),
                subtitle: `${activeVideo.categoryName} · ${activeVideo.competition}`,
                videoId: activeVideo.id,
                athleteId: repAthleteId || undefined,
                summary: repSummary.trim(),
                conclusions: repConclusions.trim(),
                sections: repSections,
                includedClipIds: repClipIds,
                capturedFrames: capturedFrames.slice(0, 4),
                createdBy: activeVideo.analystName,
              });
              setRepTitle('');
              setRepAthleteId('');
              setRepSummary('');
              setRepConclusions('');
              setRepSections({});
              onNotify('Informe compilado y listo para exportar PDF.');
            }}
            className="w-full py-2 rounded-xl bg-[#C83246] disabled:opacity-40 text-white font-semibold cursor-pointer"
          >
            Guardar Informe
          </button>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {reports.map((rep) => {
            const repClips = rep.includedClipIds
              .map((id) => clips.find((c) => c.id === id))
              .filter((c): c is VideoLabEventClip => Boolean(c));

            return (
              <div key={rep.id} className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-[#182132] font-mono text-[10px] uppercase text-[#3B7DDD]">
                      {rep.kind.replace('_', ' ')}
                    </span>
                    <h4 className="text-sm font-bold text-white mt-1">{rep.title}</h4>
                    <p className="text-[11px] text-slate-400">
                      {rep.subtitle} · {repClips.length} clips · {rep.capturedFrames.length} fotogramas
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canEdit && <button type="button" className="rounded-lg border border-white/10 px-2 py-1 text-slate-200" onClick={() => setEditingReport(editingReport?.id === rep.id ? null : { ...rep })}>Editar</button>}
                    <button
                      type="button"
                      onClick={() => {
                        const vidId = rep.videoId || activeVideo.id;
                        const cal = fieldCalibrations.find((c) => c.videoId === vidId);
                        const relevantTracks = playerTracks.filter(
                          (t) => t.videoId === vidId && (!rep.athleteId || t.athleteId === rep.athleteId)
                        );
                        const trackingSummaryRows = relevantTracks.map((t) => {
                          const m = computeTrackMetrics(t, cal);
                          return [
                            `#${t.jerseyNumber} ${t.playerName}`,
                            t.teamSide,
                            `${m.keyframeCount} pts`,
                            m.totalDistMeters !== null ? `${m.totalDistMeters} m` : `${m.totalDistPct}%`,
                            m.avgSpeedValue !== null ? `${m.avgSpeedValue} ${m.speedUnit}` : 'Sin calibrar',
                            m.maxSpeedValue !== null ? `${m.maxSpeedValue} ${m.speedUnit}` : 'Sin calibrar',
                            `${Math.round(m.avgConfidence * 100)}%`,
                          ];
                        });
                        const ath = rep.athleteId ? athletes.find((a) => a.id === rep.athleteId) : undefined;
                        exportVideoLabReportPDF(rep, repClips, institutionName, {
                          crestDataUrl: institutionLogoUrl,
                          crestInitials: institutionCrestInitials,
                          teamName: activeVideo.teamName || activeVideo.categoryName,
                          playerName: ath ? `${ath.jerseyNumber ? `#${ath.jerseyNumber} ` : ''}${ath.fullName}` : undefined,
                          matchDate: activeVideo.dateISO,
                          trackingSummaryRows,
                        });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#3B7DDD] hover:bg-[#316BC2] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Exportar PDF</span>
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteReport(rep.id)}
                        className="p-2 rounded-xl border border-white/15 bg-[#0B0F17] text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {rep.summary && <p className="text-slate-300">{rep.summary}</p>}
                {editingReport?.id === rep.id && <div className="space-y-2 rounded-xl bg-[#0B0F17] p-3">
                  <input aria-label="Título del informe" value={editingReport.title} onChange={e => setEditingReport({...editingReport,title:e.target.value})} className="w-full rounded-lg border border-white/10 bg-[#161E2E] p-2 text-white"/>
                  <textarea aria-label="Resumen" rows={4} value={editingReport.summary} onChange={e => setEditingReport({...editingReport,summary:e.target.value})} className="w-full rounded-lg border border-white/10 bg-[#161E2E] p-2 text-white"/>
                  <textarea aria-label="Conclusiones" rows={3} value={editingReport.conclusions} onChange={e => setEditingReport({...editingReport,conclusions:e.target.value})} className="w-full rounded-lg border border-white/10 bg-[#161E2E] p-2 text-white"/>
                  <SectionFields value={editingReport.sections || {}} onChange={sections => setEditingReport({...editingReport,sections})}/>
                  <button className="rounded-lg bg-[#2E8B6D] px-3 py-2 font-semibold text-white" disabled={!editingReport.title.trim()} onClick={() => { onUpdateReport(rep.id, editingReport); setEditingReport(null); }}>Guardar cambios</button>
                </div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
