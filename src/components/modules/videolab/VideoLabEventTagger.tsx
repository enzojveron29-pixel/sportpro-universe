import React, { useMemo, useState } from 'react';
import { Play, Plus, Tag, Trash2, Users } from 'lucide-react';
import {
  VIDEOLAB_PHASES,
  formatTimecode,
} from '../../../lib/videoLabUtils';
import {
  VideoLabActionOutcome,
  VideoLabEventClip,
  VideoLabMatchPeriod,
  VideoLabPhase,
  VideoLabPoint,
  VideoLabTagCategory,
  VideoLabTeamSide,
} from '../../../types/videolab';
import { VideoLabPitchMap } from './VideoLabPitchMap';

interface VideoLabEventTaggerProps {
  videoId: string;
  currentTimeSec: number;
  tagCategories: VideoLabTagCategory[];
  clips: VideoLabEventClip[];
  athletes: Array<{ id: string; fullName: string; jerseyNumber?: string; positionOrSpecialty?: string }>;
  canEdit: boolean;
  canManageCustomTags: boolean;
  onTagEvent: (payload: {
    category: VideoLabTagCategory;
    teamSide: VideoLabTeamSide;
    outcome: VideoLabActionOutcome;
    period: VideoLabMatchPeriod;
    playerIds: string[];
    playerLabels: string[];
    description: string;
    pitchPos?: VideoLabPoint;
  }) => void;
  onAddCustomCategory: (cat: VideoLabTagCategory) => void;
  onDeleteCustomCategory: (catId: string) => void;
  onJumpToClip: (clip: VideoLabEventClip) => void;
  onDeleteClip: (clipId: string) => void;
}

export const VideoLabEventTagger: React.FC<VideoLabEventTaggerProps> = ({
  videoId,
  currentTimeSec,
  tagCategories,
  clips,
  athletes,
  canEdit,
  canManageCustomTags,
  onTagEvent,
  onAddCustomCategory,
  onDeleteCustomCategory,
  onJumpToClip,
  onDeleteClip,
}) => {
  const [teamSide, setTeamSide] = useState<VideoLabTeamSide>('Propio');
  const [outcome, setOutcome] = useState<VideoLabActionOutcome>('Positivo');
  const [period, setPeriod] = useState<VideoLabMatchPeriod>('1T');
  const [selectedAthleteIds, setSelectedAthleteIds] = useState<string[]>([]);
  const [manualPlayerText, setManualPlayerText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [pitchPos, setPitchPos] = useState<VideoLabPoint | undefined>(undefined);
  const [catFilterQuery, setCatFilterQuery] = useState('');

  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatSub, setNewCatSub] = useState('Personalizada');
  const [newCatPhase, setNewCatPhase] = useState<VideoLabPhase>('Organización Ofensiva');
  const [newCatColor, setNewCatColor] = useState('#3B7DDD');

  const videoClips = useMemo(
    () => clips.filter((c) => c.videoId === videoId).sort((a, b) => a.startSec - b.startSec),
    [clips, videoId]
  );

  const visibleCategories = useMemo(() => {
    const q = catFilterQuery.trim().toLowerCase();
    if (!q) return tagCategories;
    return tagCategories.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.subcategory.toLowerCase().includes(q) ||
        t.phase.toLowerCase().includes(q)
    );
  }, [tagCategories, catFilterQuery]);

  const handleQuickTag = (cat: VideoLabTagCategory) => {
    const pickedAthletes = athletes.filter((a) => selectedAthleteIds.includes(a.id));
    const labels = [
      ...pickedAthletes.map((a) =>
        a.jerseyNumber ? `#${a.jerseyNumber} ${a.fullName}` : a.fullName
      ),
      ...manualPlayerText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ];

    onTagEvent({
      category: cat,
      teamSide,
      outcome,
      period,
      playerIds: pickedAthletes.map((a) => a.id),
      playerLabels: labels,
      description: noteText.trim(),
      pitchPos,
    });
    setNoteText('');
    setManualPlayerText('');
    setPitchPos(undefined);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Left 7 cols: Context Selectors + 21-Action Button Matrix */}
      <div className="xl:col-span-7 space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#C83246]" />
                <span>Etiquetado de Acciones (21+ Categorías)</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Configura foco, período, jugador y ubicación; pulsa cualquier categoría para generar evento y clip en{' '}
                <span className="font-mono text-white">{formatTimecode(currentTimeSec)}</span>.
              </p>
            </div>
            {canManageCustomTags && (
              <button
                type="button"
                onClick={() => setNewCatOpen((v) => !v)}
                className="px-2.5 py-1.5 rounded-xl border border-white/15 bg-[#161E2E] text-xs text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Etiqueta</span>
              </button>
            )}
          </div>

          {newCatOpen && canManageCustomTags && (
            <div className="p-3 rounded-xl border border-[#3B7DDD]/40 bg-[#0B0F17] grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
                placeholder="Nombre etiqueta"
                className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
              />
              <input
                type="text"
                value={newCatSub}
                onChange={(e) => setNewCatSub(e.target.value)}
                placeholder="Subcategoría"
                className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
              />
              <select
                value={newCatPhase}
                onChange={(e) => setNewCatPhase(e.target.value as VideoLabPhase)}
                className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-white"
              >
                {VIDEOLAB_PHASES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={newCatColor}
                  onChange={(e) => setNewCatColor(e.target.value)}
                  className="w-9 h-8 rounded bg-transparent cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCatLabel.trim()) return;
                    onAddCustomCategory({
                      id: `tag_custom_${Date.now()}`,
                      label: newCatLabel.trim(),
                      subcategory: newCatSub.trim() || 'Personalizada',
                      phase: newCatPhase,
                      color: newCatColor,
                      defaultTeamSide: teamSide,
                      preRollSec: 4,
                      postRollSec: 6,
                      isCustom: true,
                    });
                    setNewCatLabel('');
                    setNewCatOpen(false);
                  }}
                  className="flex-1 py-1.5 rounded-lg bg-[#3B7DDD] text-white font-semibold cursor-pointer"
                >
                  Agregar
                </button>
              </div>
            </div>
          )}

          {/* Context Selectors */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <select
              value={teamSide}
              onChange={(e) => setTeamSide(e.target.value as VideoLabTeamSide)}
              className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
            >
              <option value="Propio">Equipo Propio</option>
              <option value="Rival">Equipo Rival</option>
              <option value="Neutro">Neutro / Árbitro</option>
            </select>

            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as VideoLabMatchPeriod)}
              className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
            >
              <option value="1T">1° Tiempo</option>
              <option value="2T">2° Tiempo</option>
              <option value="ET">Suplementario</option>
              <option value="Entrenamiento">Entrenamiento</option>
            </select>

            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as VideoLabActionOutcome)}
              className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
            >
              <option value="Positivo">Positivo</option>
              <option value="Neutral">Neutral</option>
              <option value="A Mejorar">A Mejorar</option>
              <option value="Crítico">Crítico</option>
            </select>

            <input
              type="text"
              value={catFilterQuery}
              onChange={(e) => setCatFilterQuery(e.target.value)}
              placeholder="Filtrar categorías..."
              className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
            />
          </div>

          {/* Athlete Association */}
          <div className="rounded-xl border border-white/[0.07] bg-[#0B0F17] p-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <Users className="w-3.5 h-3.5 text-[#3B7DDD]" />
                Vincular Jugadores del Plantel:
              </span>
              <input
                type="text"
                value={manualPlayerText}
                onChange={(e) => setManualPlayerText(e.target.value)}
                placeholder="O escribir dorsales (#9, #10)..."
                className="w-48 px-2 py-1 rounded-lg bg-[#161E2E] border border-white/10 text-[11px] text-white"
              />
            </div>
            {athletes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {athletes.slice(0, 30).map((a) => {
                  const selected = selectedAthleteIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        setSelectedAthleteIds((prev) =>
                          selected ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                        )
                      }
                      className={`px-2 py-0.5 rounded-lg border text-[11px] cursor-pointer ${
                        selected
                          ? 'border-[#3B7DDD] bg-[#182338] text-white font-semibold'
                          : 'border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {a.jerseyNumber ? `#${a.jerseyNumber} ` : ''}
                      {a.fullName}
                    </button>
                  );
                })}
              </div>
            )}
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Observación o nota rápida antes de etiquetar..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-white/10 text-xs text-white"
            />
          </div>

          {/* 21+ Tagging Buttons Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {visibleCategories.map((cat) => (
              <div key={cat.id} className="group relative">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => handleQuickTag(cat)}
                  className="w-full px-3 py-2 rounded-xl border border-white/[0.08] bg-[#0B0F17] hover:border-white/25 hover:bg-[#161E2E] disabled:opacity-50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="text-xs font-semibold text-white truncate">{cat.label}</span>
                    </span>
                    {cat.hotkey && (
                      <kbd className="px-1 py-0.5 rounded bg-white/10 font-mono text-[9px] text-slate-300">
                        {cat.hotkey}
                      </kbd>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">{cat.subcategory}</p>
                </button>
                {cat.isCustom && canManageCustomTags && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomCategory(cat.id)}
                    className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right 5 cols: Pitch Coordinate Picker + Tagged Event Feed */}
      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4">
          <VideoLabPitchMap
            pickerOnly={true}
            selectedPos={pitchPos ?? null}
            onSelectPos={setPitchPos}
            isDark={true}
          />
          <p className="text-[11px] text-slate-400 mt-2">
            La coordenada marcada aquí alimenta los mapas de calor reales y métricas espaciales del partido.
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Registro Cronológico ({videoClips.length})
          </h4>
          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
            {videoClips.map((c) => (
              <div
                key={c.id}
                className="px-3 py-2 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                    <span className="font-mono text-[11px] text-[#3B7DDD]">{formatTimecode(c.timestampSec)}</span>
                    <span className="font-semibold text-white truncate">{c.tag}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {c.period} · {c.teamSide} · {c.players.join(', ') || c.description || 'Sin detalle'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onJumpToClip(c)}
                    className="p-1.5 rounded-lg bg-[#161E2E] hover:bg-[#C83246] text-white cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onDeleteClip(c.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
