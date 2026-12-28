import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  Download,
  Film,
  Layers,
  Play,
  Plus,
  QrCode,
  Scissors,
  Trash2,
} from 'lucide-react';
import {
  VideoLabCompilation,
  VideoLabEventClip,
  VideoLabTelestrationStroke,
  VideoLabVideoAsset,
  VideoLabVisibility,
} from '../../../types/videolab';
import {
  exportClipsCSV,
  exportClipsEDL,
  exportClipsWebMReel,
  exportClipsXML,
} from '../../../lib/videolabStorage';
import { formatTimecode } from '../../../lib/videoLabUtils';

interface VideoLabClipTimelineProps {
  video: VideoLabVideoAsset;
  videos: VideoLabVideoAsset[];
  resolvedVideoUrl: string | null;
  currentTimeSec: number;
  clips: VideoLabEventClip[];
  telestrations: VideoLabTelestrationStroke[];
  compilations: VideoLabCompilation[];
  canEdit: boolean;
  canShare: boolean;
  onSeek: (sec: number, playClipEndSec?: number) => void;
  onCreateClipFromRange: (startSec: number, endSec: number, title: string, tags: string[]) => void;
  onUpdateClip: (clipId: string, patch: Partial<VideoLabEventClip>) => void;
  onDuplicateClip: (clipId: string) => void;
  onReorderClip: (clipId: string, dir: -1 | 1) => void;
  onDeleteClip: (clipId: string) => void;
  onCreateCompilation: (comp: Omit<VideoLabCompilation, 'id' | 'createdAtISO' | 'updatedAtISO'>) => void;
  onDeleteCompilation: (compId: string) => void;
  onShareClipToNotebook: (clip: VideoLabEventClip) => void;
  onShareCompilationQR: (comp: VideoLabCompilation) => void;
  onNotify: (msg: string) => void;
}

export const VideoLabClipTimeline: React.FC<VideoLabClipTimelineProps> = ({
  video,
  videos,
  resolvedVideoUrl,
  currentTimeSec,
  clips,
  telestrations,
  compilations,
  canEdit,
  canShare,
  onSeek,
  onCreateClipFromRange,
  onUpdateClip,
  onDuplicateClip,
  onReorderClip,
  onDeleteClip,
  onCreateCompilation,
  onDeleteCompilation,
  onShareClipToNotebook,
  onShareCompilationQR,
  onNotify,
}) => {
  const durationSec = Math.max(1, video.durationSec || 2700);
  const videoClips = useMemo(
    () => clips.filter((c) => c.videoId === video.id),
    [clips, video.id]
  );
  const videoStrokes = useMemo(
    () => telestrations.filter((s) => s.videoId === video.id),
    [telestrations, video.id]
  );

  const [inSec, setInSec] = useState<number>(0);
  const [outSec, setOutSec] = useState<number>(12);
  const [newClipTitle, setNewClipTitle] = useState('');
  const [newClipTags, setNewClipTags] = useState('');
  const [selectedClipIdsForCompile, setSelectedClipIdsForCompile] = useState<string[]>([]);
  const [compileTitle, setCompileTitle] = useState('');
  const [compileVisibility, setCompileVisibility] = useState<VideoLabVisibility>('team');
  const [editingClipId, setEditingClipId] = useState<string | null>(null);
  const [exportingWebM, setExportingWebM] = useState<string | null>(null);

  const editingClip = useMemo(
    () => videoClips.find((c) => c.id === editingClipId) ?? null,
    [videoClips, editingClipId]
  );

  const handleExportWebM = async (label: string, targetClips: VideoLabEventClip[]) => {
    try {
      setExportingWebM('Preparando renderizado...');
      await exportClipsWebMReel({
        title: label,
        video,
        videos,
        videoUrl: resolvedVideoUrl,
        clips: targetClips,
        onProgress: (msg, pct) => setExportingWebM(`${msg} (${pct}%)`),
      });
      setExportingWebM(null);
      onNotify(`Video compilado "${label}.webm" descargado.`);
    } catch (err) {
      setExportingWebM(null);
      onNotify(err instanceof Error ? err.message : 'No se pudo exportar WebM.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Visual Multi-Track Timeline */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#C83246]" />
            <h3 className="text-sm font-bold text-white">Línea de Tiempo Visual & Recorte de Clips</h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {videoClips.length} clips · {videoStrokes.length} dibujos · Duración {formatTimecode(durationSec)}
          </span>
        </div>

        {/* Interactive Scrubber Tracks */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3 space-y-2 relative">
          {/* Playhead line */}
          <div
            className="pointer-events-none absolute top-2 bottom-2 w-0.5 bg-[#C83246] z-10"
            style={{ left: `${Math.min(99, Math.max(1, (currentTimeSec / durationSec) * 100))}%` }}
          />

          {/* Track 1: Clips */}
          <div className="space-y-1">
            <p className="text-[10px] font-mono uppercase text-slate-400">Pista V1 · Fragmentos / Clips</p>
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                onSeek(ratio * durationSec);
              }}
              className="relative h-9 rounded-lg bg-[#161E2E] border border-white/[0.07] cursor-pointer overflow-hidden"
            >
              {videoClips.map((c) => {
                const left = (c.startSec / durationSec) * 100;
                const width = Math.max(0.8, ((c.endSec - c.startSec) / durationSec) * 100);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSeek(c.startSec, c.endSec);
                      setEditingClipId(c.id);
                    }}
                    title={`${c.title || c.tag} (${formatTimecode(c.startSec)} - ${formatTimecode(c.endSec)})`}
                    style={{ left: `${left}%`, width: `${width}%`, backgroundColor: c.color }}
                    className="absolute top-1 bottom-1 rounded px-1 text-[9px] font-semibold text-white truncate opacity-90 hover:opacity-100 cursor-pointer border border-white/25"
                  >
                    {c.title || c.tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track 2: Telestrations */}
          <div className="space-y-1">
            <p className="text-[10px] font-mono uppercase text-slate-400">Pista G1 · Pizarra Táctica Sincronizada</p>
            <div className="relative h-6 rounded-lg bg-[#131A28] border border-white/[0.06] overflow-hidden">
              {videoStrokes.map((s) => {
                const left = (s.startSec / durationSec) * 100;
                const width = Math.max(0.5, ((s.endSec - s.startSec) / durationSec) * 100);
                return (
                  <div
                    key={s.id}
                    onClick={() => onSeek(s.startSec)}
                    style={{ left: `${left}%`, width: `${width}%`, backgroundColor: s.color }}
                    className="absolute top-1 bottom-1 rounded opacity-75 hover:opacity-100 cursor-pointer"
                    title={`${s.tool} (${formatTimecode(s.startSec)}–${formatTimecode(s.endSec)})`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Cut / Trim New Independent Clip */}
        {canEdit && (
          <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3 flex flex-wrap items-end gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Inicio (In)</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step={0.5}
                  value={Number(inSec.toFixed(1))}
                  onChange={(e) => setInSec(Math.max(0, Number(e.target.value)))}
                  className="w-20 px-2 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => setInSec(currentTimeSec)}
                  className="px-2 py-1.5 rounded-lg border border-white/15 bg-[#182132] text-[11px] text-slate-200 cursor-pointer"
                >
                  Fijar In
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Final (Out)</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step={0.5}
                  value={Number(outSec.toFixed(1))}
                  onChange={(e) => setOutSec(Math.max(inSec + 1, Number(e.target.value)))}
                  className="w-20 px-2 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => setOutSec(Math.max(inSec + 1, currentTimeSec))}
                  className="px-2 py-1.5 rounded-lg border border-white/15 bg-[#182132] text-[11px] text-slate-200 cursor-pointer"
                >
                  Fijar Out
                </button>
              </div>
            </div>

            <div className="flex-1 min-w-[180px]">
              <label className="block text-[10px] text-slate-400 mb-1">Título del Fragmento</label>
              <input
                type="text"
                value={newClipTitle}
                onChange={(e) => setNewClipTitle(e.target.value)}
                placeholder="Ej: Salida con pivote entre centrales"
                className="w-full px-3 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
              />
            </div>

            <div className="w-40">
              <label className="block text-[10px] text-slate-400 mb-1">Etiquetas (coma)</label>
              <input
                type="text"
                value={newClipTags}
                onChange={(e) => setNewClipTags(e.target.value)}
                placeholder="salida, presión"
                className="w-full px-3 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const start = Math.max(0, Math.min(inSec, outSec - 1));
                const end = Math.max(start + 1, outSec);
                onCreateClipFromRange(
                  start,
                  end,
                  newClipTitle.trim() || `Clip ${formatTimecode(start)}`,
                  newClipTags
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                );
                setNewClipTitle('');
                setNewClipTags('');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Recortar & Crear Clip ({Math.max(1, Math.round(outSec - inSec))}s)</span>
            </button>
          </div>
        )}
      </div>

      {/* Clips List & Compilation Merger */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Clips del Video ({videoClips.length})
            </h4>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => exportClipsCSV(video.title, videoClips)}
                className="px-2.5 py-1 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => exportClipsXML(video.title, videoClips)}
                className="px-2.5 py-1 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                XML
              </button>
              <button
                type="button"
                onClick={() => exportClipsEDL(video.title, videoClips, video.fps)}
                className="px-2.5 py-1 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                EDL
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {videoClips.map((c, idx) => {
              const checked = selectedClipIdsForCompile.includes(c.id);
              return (
                <div
                  key={c.id}
                  className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0F17] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedClipIdsForCompile((prev) =>
                            checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                          )
                        }
                        className="mt-1 accent-[#3B7DDD] cursor-pointer"
                        title="Seleccionar para unir en compilación"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                          <span className="text-xs font-bold text-white">{c.title || c.tag}</span>
                          <span className="px-1.5 py-0.5 rounded bg-[#161E2E] font-mono text-[10px] tabular-nums text-slate-300">
                            {formatTimecode(c.startSec)} – {formatTimecode(c.endSec)} ({Math.round(c.endSec - c.startSec)}s)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {c.tag} · {c.phase} · {c.teamSide} · {c.players.join(', ') || 'Equipo'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSeek(c.startSec, c.endSec)}
                        className="p-1.5 rounded-lg bg-[#C83246] text-white cursor-pointer"
                        title="Reproducir fragmento"
                      >
                        <Play className="w-3 h-3" />
                      </button>
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onReorderClip(c.id, -1)}
                            className="p-1.5 rounded-lg border border-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                            title="Subir orden"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === videoClips.length - 1}
                            onClick={() => onReorderClip(c.id, 1)}
                            className="p-1.5 rounded-lg border border-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                            title="Bajar orden"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateClip(c.id)}
                            className="p-1.5 rounded-lg border border-white/10 text-slate-300 hover:text-white cursor-pointer"
                            title="Duplicar clip"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingClipId(editingClipId === c.id ? null : c.id)}
                            className="px-2 py-1 rounded-lg border border-white/10 text-[11px] text-slate-200 hover:text-white cursor-pointer"
                          >
                            Editar
                          </button>
                        </>
                      )}
                      {canShare && (
                        <button
                          type="button"
                          onClick={() => onShareClipToNotebook(c)}
                          className="p-1.5 rounded-lg border border-white/10 text-slate-300 hover:text-[#3B7DDD] cursor-pointer"
                          title="Enviar al Cuaderno del DT"
                        >
                          <BookOpen className="w-3 h-3" />
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeleteClip(c.id)}
                          className="p-1.5 rounded-lg border border-white/10 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Eliminar clip"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {editingClip && editingClip.id === c.id && canEdit && (
                    <div className="pt-2 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input
                        type="text"
                        value={editingClip.title}
                        onChange={(e) => onUpdateClip(c.id, { title: e.target.value })}
                        placeholder="Título del clip"
                        className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
                      />
                      <input
                        type="text"
                        value={editingClip.tags.join(', ')}
                        onChange={(e) =>
                          onUpdateClip(c.id, {
                            tags: e.target.value
                              .split(',')
                              .map((t) => t.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="Etiquetas (coma)"
                        className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
                      />
                      <textarea
                        rows={2}
                        value={editingClip.description}
                        onChange={(e) => onUpdateClip(c.id, { description: e.target.value })}
                        placeholder="Descripción técnica de la jugada..."
                        className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white resize-none"
                      />
                      <textarea
                        rows={2}
                        value={editingClip.comment}
                        onChange={(e) => onUpdateClip(c.id, { comment: e.target.value })}
                        placeholder="Comentario para jugadores / cuerpo técnico..."
                        className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white resize-none"
                      />
                      <label className="flex items-center gap-2 text-[11px] text-slate-300">
                        <input
                          type="checkbox"
                          checked={Boolean(editingClip.sharedWithAthletes)}
                          onChange={(e) => onUpdateClip(c.id, { sharedWithAthletes: e.target.checked })}
                          className="accent-[#3B7DDD]"
                        />
                        <span>Autorizar vista en Portal del Deportista</span>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Merge / Compilations Builder & WebM Video Export */}
        <div className="xl:col-span-5 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Unir Clips & Compilaciones ({compilations.length})
            </h4>
            <Film className="w-4 h-4 text-[#3B7DDD]" />
          </div>

          {canEdit && (
            <div className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0F17] space-y-2 text-xs">
              <p className="text-slate-300 font-medium">
                Clips seleccionados en la lista: <span className="font-mono text-white">{selectedClipIdsForCompile.length}</span>
              </p>
              <input
                type="text"
                value={compileTitle}
                onChange={(e) => setCompileTitle(e.target.value)}
                placeholder="Título de la compilación..."
                className="w-full px-3 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
              />
              <div className="flex items-center gap-2">
                <select
                  value={compileVisibility}
                  onChange={(e) => setCompileVisibility(e.target.value as VideoLabVisibility)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
                >
                  <option value="staff">Solo Staff</option>
                  <option value="team">Plantel Autorizado</option>
                  <option value="shared_athletes">Deportistas</option>
                </select>
                <button
                  type="button"
                  disabled={selectedClipIdsForCompile.length === 0 || !compileTitle.trim()}
                  onClick={() => {
                    onCreateCompilation({
                      title: compileTitle.trim(),
                      description: `Compilación de ${selectedClipIdsForCompile.length} fragmentos de ${video.title}`,
                      clipIds: selectedClipIdsForCompile,
                      tags: ['Compilación'],
                      visibility: compileVisibility,
                      allowedAthleteIds: [],
                      createdBy: video.analystName,
                    });
                    setCompileTitle('');
                    setSelectedClipIdsForCompile([]);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#3B7DDD] disabled:opacity-40 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Unir Clips</span>
                </button>
              </div>
            </div>
          )}

          {exportingWebM && (
            <div className="px-3 py-2 rounded-xl border border-[#3B7DDD]/40 bg-[#182338] text-xs text-slate-200">
              {exportingWebM}
            </div>
          )}

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {compilations.map((comp) => {
              const compClips = comp.clipIds
                .map((id) => clips.find((c) => c.id === id))
                .filter((c): c is VideoLabEventClip => Boolean(c));
              const totalDur = compClips.reduce((acc, c) => acc + Math.max(1, c.endSec - c.startSec), 0);

              return (
                <div key={comp.id} className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0F17] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-white">{comp.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {compClips.length} clips · {formatTimecode(totalDur)} totales
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={compClips.length === 0 || Boolean(exportingWebM)}
                        onClick={() => handleExportWebM(comp.title, compClips)}
                        className="px-2 py-1 rounded-lg bg-[#C83246] hover:bg-[#B22B3D] disabled:opacity-40 text-[11px] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                        title="Exportar compilación en video WebM"
                      >
                        <Download className="w-3 h-3" />
                        <span>WebM</span>
                      </button>
                      {canShare && (
                        <button
                          type="button"
                          onClick={() => onShareCompilationQR(comp)}
                          className="p-1.5 rounded-lg border border-white/10 text-slate-300 hover:text-white cursor-pointer"
                          title="Compartir vía Smart QR"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeleteCompilation(comp.id)}
                          className="p-1.5 rounded-lg border border-white/10 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
