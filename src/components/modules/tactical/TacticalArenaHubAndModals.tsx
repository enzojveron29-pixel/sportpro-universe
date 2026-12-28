import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  FileText,
  FolderOpen,
  Layers,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  ExerciseCatalogItem,
  loadSharedExercises,
} from '../../../lib/planningUtils';
import {
  ProgrammedTacticalAnalytics,
  SPORT_FIELD_SPECS,
  StadiumEnvironmentType,
  TacticalArenaProject,
  TacticalSportId,
  buildTeamFromFormation,
  convertExerciseItemToArenaProject,
  downloadCanvasImage,
  exportArenaToDocx,
  exportArenaToPdf,
  exportProjectToJsonFile,
} from '../../../lib/tacticalArenaUtils';
import { computeSequenceTimeline } from '../../../lib/tacticalSequenceUtils';

interface HubModalProps {
  open: boolean;
  onClose: () => void;
  projects: TacticalArenaProject[];
  activeProjectId: string;
  institutionId: string;
  clubName: string;
  crestInitials: string;
  accentColor: string;
  categories: Array<{ id: string; name: string; sportId?: string }>;
  onSelectProject: (proj: TacticalArenaProject) => void;
  onCreateProject: (proj: TacticalArenaProject) => void;
  onDeleteProject: (id: string) => void;
  onDuplicateProject?: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export const TacticalArenaHubModal: React.FC<HubModalProps> = ({
  open,
  onClose,
  projects,
  activeProjectId,
  institutionId,
  clubName,
  crestInitials,
  accentColor,
  categories,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onDuplicateProject,
  onToggleFavorite,
}) => {
  const [tab, setTab] = useState<'proyectos' | 'plantillas' | 'ejercicios' | 'nuevo'>('proyectos');
  const [search, setSearch] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newSport, setNewSport] = useState<TacticalSportId>('futbol');
  const [newEnv, setNewEnv] = useState<StadiumEnvironmentType>('estadio_profesional');
  const [newCatId, setNewCatId] = useState(categories[0]?.id || '');
  const [newObj, setNewObj] = useState('');
  const [newDurationMin, setNewDurationMin] = useState(15);
  const [newDurationSec, setNewDurationSec] = useState(14);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const sharedExercises = useMemo(
    () => (open ? loadSharedExercises(institutionId) : []),
    [open, institutionId]
  );

  if (!open) return null;

  const filteredProjects = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      (p.objective || '').toLowerCase().includes(q) ||
      (p.sportId || '').toLowerCase().includes(q)
    );
  });

  const handleImportJson = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as TacticalArenaProject;
      if (parsed && parsed.title && Array.isArray(parsed.players)) {
        const imported: TacticalArenaProject = {
          ...parsed,
          id: `arena_imp_${Date.now().toString(36)}`,
          institutionId,
          updatedAtISO: new Date().toISOString(),
        };
        onCreateProject(imported);
        onClose();
      }
    } catch {
      // invalid JSON ignored cleanly
    }
    ev.target.value = '';
  };

  const handleCreateNew = () => {
    const spec = SPORT_FIELD_SPECS[newSport];
    const fKey = Object.keys(spec.formations)[0];
    const cat = categories.find((c) => c.id === newCatId);
    const now = new Date().toISOString();
    const created: TacticalArenaProject = {
      id: `arena_${Date.now().toString(36)}`,
      title: newTitle.trim() || `Escenario ${spec.label} 3D`,
      moduleOrigin: 'tactica',
      sportId: newSport,
      categoryId: cat?.id,
      categoryName: cat?.name || 'Primera División',
      areaName: 'Táctica y Campo',
      objective: newObj.trim() || 'Desarrollar principios tácticos y sincronización colectiva',
      description: 'Escenario táctico creado en SportPro Tactical Arena 3D.',
      durationMin: newDurationMin,
      intensity: 'Alta',
      tags: [spec.label, 'Táctica 3D'],
      coachNotes: '',
      coachingRules: '',
      progressions: '',
      dateISO: now.slice(0, 10),
      ownerName: 'Cuerpo Técnico DT',
      institutionId,
      durationSec: newDurationSec,
      teams: {
        A: { name: 'Equipo Local', primaryColor: '#1d4ed8', secondaryColor: '#f8fafc', shortsColor: '#1e3a8a', socksColor: '#1d4ed8', gkColor: '#2E8B6D', visible: true },
        B: { name: 'Equipo Visitante', primaryColor: '#C83246', secondaryColor: '#ffffff', shortsColor: '#7f1d1d', socksColor: '#C83246', gkColor: '#C68A32', visible: true },
      },
      players: [
        ...buildTeamFromFormation(newSport, fKey, 'A'),
        ...buildTeamFromFormation(newSport, fKey, 'B'),
      ],
      balls: [
        {
          id: 'ball_1',
          label: 'Balón Principal',
          x: 50,
          y: spec.ballRadiusM,
          z: 50,
          color: '#ffffff',
          visible: true,
          keypoints: [{ id: 'bk0', timeSec: 0, x: 50, y: spec.ballRadiusM, z: 50, style: 'suelo' }],
        },
      ],
      objects: [],
      zones: [],
      strokes: [],
      layers: {
        trajectories: true,
        zones: true,
        indications: true,
        markers: true,
        distances: false,
        influence: false,
        names: true,
      },
      stadium: {
        environment: newEnv,
        lighting: 'noche',
        quality: 'alta',
        clubName,
        crestInitials,
        stadiumName: `${clubName} Tactical Arena`,
        boardColor: '#0b0e14',
        accentColor,
        showCrowd: true,
        showPerimeterAds: true,
        showScoreboard: true,
        showFloodlights: true,
      },
      savedCameras: [],
      createdAtISO: now,
      updatedAtISO: now,
    };
    onCreateProject(created);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[88vh] rounded-2xl border border-white/[0.08] bg-[#121722] text-slate-100 flex flex-col overflow-hidden shadow-[var(--sp-card-shadow)]">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-rose-500">
              SportPro Tactical Arena · Centro de Proyectos 2D/3D
            </p>
            <h2 className="text-lg font-display font-bold">Biblioteca de Escenarios, Plantillas y Ejercicios</h2>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar JSON</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#0B0E14]">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {([
              { id: 'proyectos', label: `Mis Proyectos (${projects.length})`, icon: <FolderOpen className="w-3.5 h-3.5" /> },
              { id: 'plantillas', label: 'Plantillas & Favoritos', icon: <Star className="w-3.5 h-3.5" /> },
              { id: 'ejercicios', label: `Biblioteca Ejercicios (${sharedExercises.length})`, icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: 'nuevo', label: '+ Crear Nuevo Escenario', icon: <Plus className="w-3.5 h-3.5" /> },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  tab === t.id
                    ? 'border-rose-500 bg-rose-600 text-white font-semibold'
                    : 'border-white/[0.08] text-slate-300 hover:border-white/20'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
          {tab !== 'nuevo' && (
            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar proyecto, deporte u objetivo..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#121722] border border-white/[0.08] text-xs text-slate-100"
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {(tab === 'proyectos' || tab === 'plantillas') && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredProjects
                .filter((p) => (tab === 'plantillas' ? p.isFavorite || p.isTemplate : true))
                .map((p) => {
                  const spec = SPORT_FIELD_SPECS[p.sportId] || SPORT_FIELD_SPECS.futbol;
                  const isActive = p.id === activeProjectId;
                  const stageCount = p.stages?.length || 1;
                  const seqDur =
                    p.stages && p.stages.length > 0
                      ? computeSequenceTimeline(p.stages, p.sequencePlaybackSpeed || 1).totalDurationSec
                      : p.durationSec;
                  return (
                    <div
                      key={p.id}
                      style={{ '--neon-accent': isActive ? '#C83246' : '#3B7DDD' } as React.CSSProperties}
                      className={`p-4 sp-neon-card flex flex-col justify-between gap-3 ${
                        isActive ? 'ring-1 ring-rose-500/60' : ''
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                            {spec.label} · {stageCount > 1 ? `${stageCount} etapas · ${seqDur}s` : `${seqDur}s sim`}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(p.id)}
                            className="text-amber-400 cursor-pointer"
                            title="Favorito"
                          >
                            <Star className={`w-4 h-4 ${p.isFavorite ? 'fill-amber-400' : 'opacity-40'}`} />
                          </button>
                        </div>
                        <h3 className="font-display font-bold text-sm text-white">{p.title}</h3>
                        <p className="text-xs text-slate-400 line-clamp-2">{p.objective}</p>
                        <p className="text-[11px] text-slate-500">
                          {p.players.length} jugadores · {p.objects.length} materiales · {p.categoryName || 'General'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 pt-2 border-t border-white/[0.08]">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(p);
                            onClose();
                          }}
                          className="flex-1 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
                        >
                          {isActive ? 'Activo en Arena' : 'Abrir en Arena 3D'}
                        </button>
                        {onDuplicateProject && (
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(p.id)}
                            className="p-1.5 rounded-xl border border-white/[0.08] text-sky-400 hover:bg-sky-500/15 cursor-pointer"
                            title="Duplicar jugada y secuencia completa"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteProject(p.id)}
                            className="p-1.5 rounded-xl border border-white/[0.08] text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                            title="Eliminar proyecto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {tab === 'ejercicios' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {sharedExercises
                .filter((ex) => {
                  const q = search.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    ex.name.toLowerCase().includes(q) ||
                    ex.discipline.toLowerCase().includes(q) ||
                    ex.blockType.toLowerCase().includes(q)
                  );
                })
                .slice(0, 24)
                .map((ex: ExerciseCatalogItem) => (
                  <div
                    key={ex.id}
                    style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
                    className="p-3.5 sp-neon-card flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>{ex.code}</span>
                        <span>{ex.discipline}</span>
                      </div>
                      <h4 className="font-display font-bold text-sm text-white mt-1">{ex.name}</h4>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {ex.primaryObjective || ex.instructions}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const conv = convertExerciseItemToArenaProject(
                          ex,
                          institutionId,
                          clubName,
                          crestInitials,
                          accentColor
                        );
                        onCreateProject(conv);
                        onClose();
                      }}
                      className="w-full py-1.5 rounded-xl border border-rose-500/50 bg-rose-500/15 hover:bg-rose-600 transition-colors text-white text-xs font-semibold cursor-pointer"
                    >
                      Abrir Copia en Pizarra 3D
                    </button>
                  </div>
                ))}
            </div>
          )}

          {tab === 'nuevo' && (
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Nombre del Proyecto / Ejercicio</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ej: Transición Ofensiva 4-3-3 por Banda"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Disciplina / Cancha</label>
                  <select
                    value={newSport}
                    onChange={(e) => {
                      const s = e.target.value as TacticalSportId;
                      setNewSport(s);
                      setNewEnv(SPORT_FIELD_SPECS[s].defaultEnvironment);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-xs"
                  >
                    {Object.values(SPORT_FIELD_SPECS).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({s.lengthM}x{s.widthM}m)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Escenario 3D</label>
                  <select
                    value={newEnv}
                    onChange={(e) => setNewEnv(e.target.value as StadiumEnvironmentType)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-xs"
                  >
                    <option value="estadio_profesional">Estadio Profesional</option>
                    <option value="cancha_entrenamiento">Cancha de Entrenamiento</option>
                    <option value="complejo_deportivo">Complejo Deportivo</option>
                    <option value="cancha_reducida">Cancha Reducida</option>
                    <option value="campo_abierto">Campo sin Tribunas</option>
                    <option value="gimnasio_cubierto">Gimnasio / Estadio Cubierto</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Categoría del Club</label>
                  <select
                    value={newCatId}
                    onChange={(e) => setNewCatId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-xs"
                  >
                    {categories.length === 0 && <option value="">Primera División</option>}
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Duración del Ejercicio (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={newDurationMin}
                    onChange={(e) => setNewDurationMin(Number(e.target.value) || 15)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Duración Animación Timeline (seg)</label>
                  <input
                    type="number"
                    min={4}
                    max={120}
                    value={newDurationSec}
                    onChange={(e) => setNewDurationSec(Number(e.target.value) || 12)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-xs font-mono tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Objetivo Táctico Principal</label>
                <textarea
                  rows={2}
                  value={newObj}
                  onChange={(e) => setNewObj(e.target.value)}
                  placeholder="Describí el objetivo táctico o metodológico..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleCreateNew}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-bold text-xs cursor-pointer"
              >
                Crear y Abrir Estadio 3D
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface DetailsModalProps {
  open: boolean;
  onClose: () => void;
  project: TacticalArenaProject;
  readOnly?: boolean;
  onUpdate: (patch: Partial<TacticalArenaProject>) => void;
}

export const TacticalArenaDetailsModal: React.FC<DetailsModalProps> = ({
  open,
  onClose,
  project,
  readOnly,
  onUpdate,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/[0.08] bg-[#121722] text-slate-100 overflow-hidden shadow-[var(--sp-card-shadow)]">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <h3 className="font-display font-bold text-sm">Ficha Metodológica y Consignas del Ejercicio</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Título</label>
              <input
                disabled={readOnly}
                value={project.title}
                onChange={(e) => onUpdate({ title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-400 block mb-1">Duración (min)</label>
                <input
                  type="number"
                  disabled={readOnly}
                  value={project.durationMin}
                  onChange={(e) => onUpdate({ durationMin: Number(e.target.value) || 15 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Intensidad</label>
                <select
                  disabled={readOnly}
                  value={project.intensity}
                  onChange={(e) => onUpdate({ intensity: e.target.value as TacticalArenaProject['intensity'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10]"
                >
                  <option value="Baja">Baja</option>
                  <option value="Media">Media</option>
                  <option value="Alta">Alta</option>
                  <option value="Máxima">Máxima</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Objetivo Principal</label>
            <input
              disabled={readOnly}
              value={project.objective}
              onChange={(e) => onUpdate({ objective: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10]"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Descripción / Organización</label>
            <textarea
              rows={2}
              disabled={readOnly}
              value={project.description}
              onChange={(e) => onUpdate({ description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10]"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Consignas del Entrenador</label>
            <textarea
              rows={2}
              disabled={readOnly}
              value={project.coachNotes}
              onChange={(e) => onUpdate({ coachNotes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Reglas de Provocación</label>
              <textarea
                rows={2}
                disabled={readOnly}
                value={project.coachingRules}
                onChange={(e) => onUpdate({ coachingRules: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10]"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Progresiones / Variantes</label>
              <textarea
                rows={2}
                disabled={readOnly}
                value={project.progressions}
                onChange={(e) => onUpdate({ progressions: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10]"
              />
            </div>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-white/[0.08] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExportAndPublishModalProps {
  open: boolean;
  onClose: () => void;
  project: TacticalArenaProject;
  analytics: ProgrammedTacticalAnalytics;
  onCaptureSnapshot: (format: 'png' | 'jpg') => string | null;
  isRecording: boolean;
  onToggleRecordWebM: () => void;
  onSaveToExerciseLibrary: () => void;
  onSendToTrainings: () => void;
  onSendToPlanning: () => void;
}

export const TacticalArenaExportModal: React.FC<ExportAndPublishModalProps> = ({
  open,
  onClose,
  project,
  analytics,
  onCaptureSnapshot,
  isRecording,
  onToggleRecordWebM,
  onSaveToExerciseLibrary,
  onSendToTrainings,
  onSendToPlanning,
}) => {
  const [feedback, setFeedback] = useState('');
  if (!open) return null;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/[0.08] bg-[#121722] text-slate-100 overflow-hidden shadow-[var(--sp-card-shadow)]">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase text-rose-500">Exportación & Integración SportPro</p>
            <h3 className="font-display font-bold text-sm">{project.title}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {feedback && (
            <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase mb-2">
              Captura Visual, Documentos y Proyecto Editable
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  const url = onCaptureSnapshot('png');
                  if (url) {
                    downloadCanvasImage(url, project.title, 'png');
                    notify('Imagen PNG descargada.');
                  }
                }}
                className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0E14] hover:border-white/20 flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-sky-400" />
                <span>Imagen PNG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = onCaptureSnapshot('jpg');
                  if (url) {
                    downloadCanvasImage(url, project.title, 'jpg');
                    notify('Imagen JPG descargada.');
                  }
                }}
                className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0E14] hover:border-white/20 flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Imagen JPG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const snap = onCaptureSnapshot('png');
                  exportArenaToPdf(project, snap, analytics);
                  notify('Dossier táctico PDF generado.');
                }}
                className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0E14] hover:border-white/20 flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-rose-500" />
                <span>PDF Táctico</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await exportArenaToDocx(project, analytics);
                  notify('Documento Word (.docx) descargado.');
                }}
                className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0E14] hover:border-white/20 flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-blue-400" />
                <span>Word (.docx)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportProjectToJsonFile(project);
                  notify('Proyecto JSON editable exportado.');
                }}
                className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0E14] hover:border-white/20 flex items-center gap-2 cursor-pointer"
              >
                <FileJson className="w-4 h-4 text-amber-400" />
                <span>Proyecto JSON</span>
              </button>
              <button
                type="button"
                onClick={onToggleRecordWebM}
                className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer ${
                  isRecording
                    ? 'border-rose-500 bg-rose-500/20 text-rose-400 font-semibold'
                    : 'border-white/[0.08] bg-[#0B0E14] hover:border-white/20'
                }`}
              >
                <Video className="w-4 h-4" />
                <span>{isRecording ? 'Detener Video' : 'Grabar Video'}</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800">
            <p className="text-[11px] font-semibold text-slate-400 uppercase mb-2">
              Integración Directa con Módulos SportPro
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveToExerciseLibrary();
                  notify('Guardado en Biblioteca de Ejercicios con vista 3D.');
                }}
                className="p-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Guardar en Ejercicios</span>
              </button>
              <button
                type="button"
                onClick={onSendToTrainings}
                className="p-2.5 rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Enviar a Training Lab</span>
              </button>
              <button
                type="button"
                onClick={onSendToPlanning}
                className="p-2.5 rounded-xl border border-purple-500/40 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Activity className="w-4 h-4" />
                <span>Enviar a Planificación</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AnalyticsOverlayProps {
  open: boolean;
  onClose: () => void;
  analytics: ProgrammedTacticalAnalytics;
  sequenceAnalytics?: ProgrammedTacticalAnalytics;
  stageCount?: number;
}

export const TacticalArenaAnalyticsModal: React.FC<AnalyticsOverlayProps> = ({
  open,
  onClose,
  analytics,
  sequenceAnalytics,
  stageCount = 1,
}) => {
  const [scope, setScope] = useState<'stage' | 'sequence'>('sequence');
  if (!open) return null;
  const effectiveAnalytics =
    stageCount > 1 && scope === 'sequence' && sequenceAnalytics ? sequenceAnalytics : analytics;
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[84vh] rounded-2xl border border-white/[0.08] bg-[#121722] text-slate-100 flex flex-col overflow-hidden shadow-[var(--sp-card-shadow)]">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-rose-500" />
            <div>
              <h3 className="font-display font-bold text-sm">Análisis Táctico & Métricas Programadas</h3>
              <p className="text-[11px] text-amber-400">
                Datos Programados de Simulación (calculados sobre trayectorias y duración definidas)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {stageCount > 1 && sequenceAnalytics && (
              <div className="p-0.5 rounded-lg bg-[#0B0E14] border border-slate-800 flex text-[11px]">
                <button
                  type="button"
                  onClick={() => setScope('stage')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${
                    scope === 'stage' ? 'bg-rose-600 text-white font-semibold' : 'text-slate-400'
                  }`}
                >
                  Etapa activa
                </button>
                <button
                  type="button"
                  onClick={() => setScope('sequence')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${
                    scope === 'sequence' ? 'bg-rose-600 text-white font-semibold' : 'text-slate-400'
                  }`}
                >
                  Secuencia ({stageCount})
                </button>
              </div>
            )}
            <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums">
            <div className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0E14]">
              <p className="text-[10px] text-slate-400">Dist. Prog. Eq. A</p>
              <p className="text-base font-display font-bold text-sky-400">{effectiveAnalytics.totalDistanceTeamAM} m</p>
            </div>
            <div className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0E14]">
              <p className="text-[10px] text-slate-400">Dist. Prog. Eq. B</p>
              <p className="text-base font-display font-bold text-rose-400">{effectiveAnalytics.totalDistanceTeamBM} m</p>
            </div>
            <div className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0E14]">
              <p className="text-[10px] text-slate-400">Pases Programados</p>
              <p className="text-base font-display font-bold text-white">{effectiveAnalytics.programmedPasses}</p>
            </div>
            <div className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0E14]">
              <p className="text-[10px] text-slate-400">Remates Programados</p>
              <p className="text-base font-display font-bold text-rose-500">{effectiveAnalytics.programmedShots}</p>
            </div>
            <div className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0E14]">
              <p className="text-[10px] text-slate-400">Recorrido Balón</p>
              <p className="text-base font-display font-bold text-amber-400">{effectiveAnalytics.ballTravelMeters} m</p>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-white/[0.08] bg-[#0B0E14] space-y-2">
            <p className="font-semibold text-slate-300">Distribución Zonal Inicial (% de Jugadores Activos)</p>
            <div className="flex h-3 rounded-full overflow-hidden bg-slate-800">
              <div
                style={{ width: `${effectiveAnalytics.occupationZones.defensivePct}%` }}
                className="bg-sky-500"
                title="Tercio Defensivo"
              />
              <div
                style={{ width: `${effectiveAnalytics.occupationZones.middlePct}%` }}
                className="bg-emerald-500"
                title="Tercio Medio"
              />
              <div
                style={{ width: `${effectiveAnalytics.occupationZones.offensivePct}%` }}
                className="bg-rose-500"
                title="Tercio Ofensivo"
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
              <span>Tercio Defensivo: {effectiveAnalytics.occupationZones.defensivePct}%</span>
              <span>Zona Media: {effectiveAnalytics.occupationZones.middlePct}%</span>
              <span>Tercio Ofensivo: {effectiveAnalytics.occupationZones.offensivePct}%</span>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] overflow-hidden">
            <table className="w-full text-left border-collapse tabular-nums">
              <thead className="bg-[#0B0E14] text-slate-400 text-[11px]">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Jugador</th>
                  <th className="px-3 py-2">Eq</th>
                  <th className="px-3 py-2">Dist. Prog.</th>
                  <th className="px-3 py-2">Vel. Media</th>
                  <th className="px-3 py-2">Pico Est.</th>
                  <th className="px-3 py-2">Hitos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {effectiveAnalytics.playerMetrics.map((m) => (
                  <tr key={m.playerId} className="hover:bg-slate-800/30">
                    <td className="px-3 py-1.5 font-mono font-bold">{m.number}</td>
                    <td className="px-3 py-1.5">{m.name}</td>
                    <td className="px-3 py-1.5">{m.team}</td>
                    <td className="px-3 py-1.5">{m.distanceM} m</td>
                    <td className="px-3 py-1.5">{m.avgSpeedKmh} km/h</td>
                    <td className="px-3 py-1.5">{m.peakSpeedKmh} km/h</td>
                    <td className="px-3 py-1.5">{m.actionsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
