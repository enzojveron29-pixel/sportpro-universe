import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calendar,
  Copy,
  Dumbbell,
  FileText,
  Film,
  Flag,
  Layers,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { CategoryDivisionRecord, DisciplineRecord } from '../../../lib/categoriesUtils';
import {
  ExerciseCatalogItem,
  MacrocyclePlan,
  MesocycleBlock,
  PlanTemplate,
  TrainingPlan,
} from '../../../lib/planningUtils';
import {
  CompetitionEventKind,
  PlanningCompetitionEvent,
  PlanningResourceItem,
} from '../../../lib/planningV3Store';
import {
  IntegratedDocumentRef,
  IntegratedExternalCompetition,
} from '../../../lib/planningIntegration';
import { MediaFolder, PlanningMediaAsset } from '../../../lib/planningMedia';
import { MediaCenterTab } from './MediaCenterTab';

interface CompetitionsManagerViewProps {
  isDark: boolean;
  todayISO: string;
  plans: TrainingPlan[];
  macrocycles: MacrocyclePlan[];
  mesocycles: MesocycleBlock[];
  competitions: PlanningCompetitionEvent[];
  externalCompetitions: IntegratedExternalCompetition[];
  disciplines: DisciplineRecord[];
  allCategories: CategoryDivisionRecord[];
  canCreateEdit: boolean;
  canDelete: boolean;
  onAddCompetition: (comp: PlanningCompetitionEvent) => void;
  onUpdateCompetition: (id: string, patch: Partial<PlanningCompetitionEvent>) => void;
  onDeleteCompetition: (id: string) => void;
}

const COMP_KINDS: CompetitionEventKind[] = [
  'Competencia',
  'Torneo',
  'Partido',
  'Encuentro',
  'Concentración',
  'Evento Deportivo',
  'Fecha Importante',
];

export const CompetitionsManagerView: React.FC<CompetitionsManagerViewProps> = ({
  isDark,
  todayISO,
  plans,
  macrocycles,
  mesocycles,
  competitions,
  externalCompetitions,
  disciplines,
  allCategories,
  canCreateEdit,
  canDelete,
  onAddCompetition,
  onUpdateCompetition,
  onDeleteCompetition,
}) => {
  const [selectedId, setSelectedId] = useState<string>(competitions[0]?.id || '');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CompetitionEventKind>('Competencia');
  const [dateISO, setDateISO] = useState(todayISO);
  const [categoryName, setCategoryName] = useState(allCategories[0]?.name || 'Plantel Superior');
  const [discipline, setDiscipline] = useState(disciplines[0]?.name || 'Fútbol');
  const [venue, setVenue] = useState('');
  const [preObjInput, setPreObjInput] = useState('');

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const filteredCompetitions = useMemo(() => {
    return competitions
      .filter((c) => kindFilter === 'all' || c.kind === kindFilter)
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  }, [competitions, kindFilter]);

  const activeComp = useMemo(
    () =>
      competitions.find((c) => c.id === selectedId) ||
      filteredCompetitions[0] ||
      null,
    [competitions, filteredCompetitions, selectedId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateEdit || !title.trim()) return;
    const newComp: PlanningCompetitionEvent = {
      id: `comp_${Date.now()}`,
      planId: plans[0]?.id,
      macrocycleId: macrocycles[0]?.id,
      categoryName,
      discipline,
      kind,
      title: title.trim(),
      dateISO,
      timeRange: '16:00 hs',
      venue: venue.trim() || 'Sede por definir',
      opponentOrDetail: '',
      preObjectives: [],
      resultSummary: '',
      scoreOrMark: '',
      status: 'Programado',
      observations: '',
      updatedAtISO: new Date().toISOString(),
    };
    onAddCompetition(newComp);
    setSelectedId(newComp.id);
    setTitle('');
    setVenue('');
  };

  return (
    <div className="space-y-4">
      {canCreateEdit && (
        <form onSubmit={handleCreate} className={`rounded-2xl border p-4 ${surfaceCls}`}>
          <h3 className="mb-3 text-sm font-bold flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            Registrar Competencia, Partido, Torneo o Hito Deportivo
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-6">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nombre del torneo, partido o evento..."
              className={`${inputCls} sm:col-span-2`}
            />
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as CompetitionEventKind)}
              className={inputCls}
            >
              {COMP_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateISO}
              onChange={(e) => setDateISO(e.target.value)}
              className={inputCls}
            />
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Sede / Cancha"
              className={inputCls}
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              + Agregar Hito
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <select
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className={inputCls}
            >
              {disciplines.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              className={inputCls}
            >
              {allCategories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left List */}
        <div className={`xl:col-span-5 rounded-2xl border p-4 ${surfaceCls}`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold">
              Calendario Competitivo ({filteredCompetitions.length})
            </h4>
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              className={`${inputCls} w-40`}
            >
              <option value="all">Todos los tipos</option>
              {COMP_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div className="max-h-[460px] space-y-2 overflow-y-auto">
            {filteredCompetitions.length === 0 ? (
              <p className={`py-8 text-center text-xs ${mutedCls}`}>
                No hay competencias o fechas importantes cargadas en la planificación.
              </p>
            ) : (
              filteredCompetitions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    activeComp?.id === c.id
                      ? 'border-blue-600 bg-blue-500/10'
                      : isDark
                      ? 'border-white/[0.08] bg-[#0B0E14]'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-amber-600">{c.kind}</span>
                    <span className={`tabular-nums ${mutedCls}`}>{c.dateISO}</span>
                  </div>
                  <p className="mt-1 text-xs font-bold">{c.title}</p>
                  <p className={`mt-0.5 text-[11px] ${mutedCls}`}>
                    {c.categoryName} · {c.venue} · {c.status}
                  </p>
                </button>
              ))
            )}
          </div>

          {/* External fixtures from club Competencias/Partidos */}
          {externalCompetitions.length > 0 && (
            <div className="mt-4 border-t pt-3 border-slate-200 dark:border-white/[0.08]">
              <p className={`mb-2 text-[11px] font-semibold ${mutedCls}`}>
                Sincronizados desde Módulos Competencias / Partidos ({externalCompetitions.length})
              </p>
              <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
                {externalCompetitions.map((ec) => (
                  <div
                    key={ec.id}
                    className={`rounded-xl border px-3 py-2 ${
                      isDark ? 'border-white/[0.08]' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{ec.title}</span>
                      <span className={`text-[11px] tabular-nums ${mutedCls}`}>{ec.dateISO}</span>
                    </div>
                    <p className={`text-[11px] ${mutedCls}`}>
                      {ec.sourceModule} · {ec.categoryName} · {ec.venue}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Detail Editor */}
        <div className={`xl:col-span-7 rounded-2xl border p-4 ${surfaceCls}`}>
          {!activeComp ? (
            <p className={`py-16 text-center text-xs ${mutedCls}`}>
              Seleccioná un evento competitivo para vincular objetivos previos y resultados posteriores.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b pb-3 border-slate-200 dark:border-white/[0.08]">
                <div>
                  <span className="text-[11px] font-bold text-amber-600">{activeComp.kind}</span>
                  <h4 className="text-base font-bold">{activeComp.title}</h4>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => onDeleteCompetition(activeComp.id)}
                    className="rounded-xl border border-rose-500/30 p-2 text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Vinculado a Planificación
                  </label>
                  <select
                    disabled={!canCreateEdit}
                    value={activeComp.planId || ''}
                    onChange={(e) =>
                      onUpdateCompetition(activeComp.id, { planId: e.target.value })
                    }
                    className={inputCls}
                  >
                    <option value="">Sin plan específico</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Etapa / Mesociclo
                  </label>
                  <select
                    disabled={!canCreateEdit}
                    value={activeComp.mesocycleId || ''}
                    onChange={(e) =>
                      onUpdateCompetition(activeComp.id, { mesocycleId: e.target.value })
                    }
                    className={inputCls}
                  >
                    <option value="">Sin etapa</option>
                    {mesocycles.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.phase})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Rival / Detalle
                  </label>
                  <input
                    type="text"
                    disabled={!canCreateEdit}
                    value={activeComp.opponentOrDetail}
                    onChange={(e) =>
                      onUpdateCompetition(activeComp.id, { opponentOrDetail: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Estado
                  </label>
                  <select
                    disabled={!canCreateEdit}
                    value={activeComp.status}
                    onChange={(e) =>
                      onUpdateCompetition(activeComp.id, {
                        status: e.target.value as PlanningCompetitionEvent['status'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Programado">Programado</option>
                    <option value="En Curso">En Curso</option>
                    <option value="Finalizado">Finalizado</option>
                    <option value="Suspendido">Suspendido</option>
                  </select>
                </div>
              </div>

              {/* Pre-competition objectives */}
              <div>
                <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                  Objetivos previos al evento
                </label>
                {canCreateEdit && (
                  <div className="mb-2 flex gap-2">
                    <input
                      type="text"
                      value={preObjInput}
                      onChange={(e) => setPreObjInput(e.target.value)}
                      placeholder="Ej. Mantener bloque compacto, bajar errores no forzados..."
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!preObjInput.trim()) return;
                        onUpdateCompetition(activeComp.id, {
                          preObjectives: [...activeComp.preObjectives, preObjInput.trim()],
                        });
                        setPreObjInput('');
                      }}
                      className="rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white shrink-0"
                    >
                      +
                    </button>
                  </div>
                )}
                <ul className="space-y-1 text-xs">
                  {activeComp.preObjectives.map((po, idx) => (
                    <li key={idx} className="flex items-center justify-between">
                      <span>• {po}</span>
                      {canCreateEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCompetition(activeComp.id, {
                              preObjectives: activeComp.preObjectives.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-rose-500 text-[11px]"
                        >
                          Quitar
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Post-competition results */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t pt-3 border-slate-200 dark:border-white/[0.08]">
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Marcador / Marca / Posición obtenida
                  </label>
                  <input
                    type="text"
                    disabled={!canCreateEdit}
                    value={activeComp.scoreOrMark}
                    onChange={(e) =>
                      onUpdateCompetition(activeComp.id, { scoreOrMark: e.target.value })
                    }
                    placeholder="Ej. Victoria 2-1 / 3° puesto / 11.42s"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Balance / Síntesis post-competencia
                  </label>
                  <input
                    type="text"
                    disabled={!canCreateEdit}
                    value={activeComp.resultSummary}
                    onChange={(e) =>
                      onUpdateCompetition(activeComp.id, { resultSummary: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={`mb-1 block text-[11px] font-semibold ${mutedCls}`}>
                    Observaciones para ajustar la planificación
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canCreateEdit}
                    value={activeComp.observations}
                    onChange={(e) =>
                      onUpdateCompetition(activeComp.id, { observations: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ResourceLibraryAndTemplatesViewProps {
  isDark: boolean;
  institutionId: string;
  userName: string;
  templates: PlanTemplate[];
  resources: PlanningResourceItem[];
  exercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  mediaFolders: MediaFolder[];
  documents: IntegratedDocumentRef[];
  disciplines: DisciplineRecord[];
  canCreateEdit: boolean;
  canUpload: boolean;
  canDelete: boolean;
  onUseTemplate: (tpl: PlanTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onSavePlanAsTemplate: (name: string, description: string, sport: string) => void;
  onToggleExerciseFavorite: (exerciseId: string) => void;
  onOpenExerciseLibrary: () => void;
  onToggleResourceFavorite: (id: string) => void;
  onDeleteResource: (id: string) => void;
  onAddResource: (item: PlanningResourceItem) => void;
  onAddMediaAsset: (asset: PlanningMediaAsset) => void;
  onUpdateMediaAssetMeta: (
    assetId: string,
    patch: Partial<
      Pick<
        PlanningMediaAsset,
        'description' | 'folderId' | 'sport' | 'category' | 'tags' | 'isFavorite'
      >
    >
  ) => void;
  onDeleteMediaAsset: (asset: PlanningMediaAsset) => void;
  onCreateMediaFolder: (name: string) => void;
}

export const ResourceLibraryAndTemplatesView: React.FC<
  ResourceLibraryAndTemplatesViewProps
> = ({
  isDark,
  institutionId,
  userName,
  templates,
  resources,
  exercises,
  mediaAssets,
  mediaFolders,
  documents,
  disciplines,
  canCreateEdit,
  canUpload,
  canDelete,
  onUseTemplate,
  onDeleteTemplate,
  onSavePlanAsTemplate,
  onToggleExerciseFavorite,
  onOpenExerciseLibrary,
  onToggleResourceFavorite,
  onDeleteResource,
  onAddResource,
  onAddMediaAsset,
  onUpdateMediaAssetMeta,
  onDeleteMediaAsset,
  onCreateMediaFolder,
}) => {
  const [subTab, setSubTab] = useState<
    'plantillas' | 'ejercicios' | 'bloques' | 'audiovisual' | 'documentos'
  >('plantillas');
  const [search, setSearch] = useState('');
  const [tplName, setTplName] = useState('');
  const [tplSport, setTplSport] = useState(disciplines[0]?.name || 'Fútbol');
  const [tplDesc, setTplDesc] = useState('');

  const [docTitle, setDocTitle] = useState('');
  const [docUrl, setDocUrl] = useState('');

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const q = search.trim().toLowerCase();

  const filteredTemplates = useMemo(
    () =>
      templates.filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.sport.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      ),
    [q, templates]
  );

  const filteredExercises = useMemo(
    () =>
      exercises.filter(
        (e) =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.discipline.toLowerCase().includes(q) ||
          e.muscleGroup.toLowerCase().includes(q)
      ),
    [exercises, q]
  );

  const cycleResources = useMemo(
    () =>
      resources.filter(
        (r) =>
          (r.kind === 'sesion' ||
            r.kind === 'microciclo' ||
            r.kind === 'mesociclo' ||
            r.kind === 'modelo_plan') &&
          (!q || r.title.toLowerCase().includes(q) || r.discipline.toLowerCase().includes(q))
      ),
    [q, resources]
  );

  const docResources = useMemo(
    () =>
      resources.filter(
        (r) =>
          r.kind === 'documento' &&
          (!q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q))
      ),
    [q, resources]
  );

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'plantillas', label: `Plantillas (${templates.length})`, icon: Sparkles },
                { id: 'ejercicios', label: `Ejercicios (${exercises.length})`, icon: Dumbbell },
                { id: 'bloques', label: `Sesiones / Ciclos (${cycleResources.length})`, icon: Layers },
                { id: 'audiovisual', label: `Audiovisual (${mediaAssets.length})`, icon: Film },
                { id: 'documentos', label: `Documentos (${documents.length + docResources.length})`, icon: FileText },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    subTab === t.id
                      ? 'bg-blue-600 text-white'
                      : isDark
                      ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-64">
            <Search className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${mutedCls}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar en biblioteca..."
              className={`${inputCls} pl-8`}
            />
          </div>
        </div>
      </div>

      {/* PLANTILLAS */}
      {subTab === 'plantillas' && (
        <div className="space-y-4">
          {canCreateEdit && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!tplName.trim()) return;
                onSavePlanAsTemplate(tplName.trim(), tplDesc.trim(), tplSport);
                setTplName('');
                setTplDesc('');
              }}
              className={`rounded-2xl border p-4 ${surfaceCls}`}
            >
              <h4 className="mb-2.5 text-sm font-bold">
                Guardar Planificación Actual como Plantilla Reutilizable
              </h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  placeholder="Nombre de plantilla..."
                  className={inputCls}
                />
                <select
                  value={tplSport}
                  onChange={(e) => setTplSport(e.target.value)}
                  className={inputCls}
                >
                  {disciplines.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Descripción breve / categoría..."
                  className={inputCls}
                />
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  + Guardar Plantilla
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredTemplates.map((tpl) => (
              <div key={tpl.id} className={`rounded-2xl border p-4 flex flex-col justify-between ${surfaceCls}`}>
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-blue-600">{tpl.sport}</span>
                    <span className={mutedCls}>{tpl.scope}</span>
                  </div>
                  <h4 className="mt-1 text-sm font-bold">{tpl.name}</h4>
                  <p className={`mt-1 text-xs ${mutedCls}`}>{tpl.description}</p>
                  <p className={`mt-2 text-[11px] ${mutedCls}`}>
                    Nivel {tpl.level} · {tpl.planType} · {tpl.snapshot.sessions.length} sesiones base
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3 border-slate-200 dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Usar Plantilla
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
                      className="rounded-xl border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EJERCICIOS */}
      {subTab === 'ejercicios' && (
        <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold">
              Catálogo Central de Ejercicios ({filteredExercises.length})
            </h4>
            <button
              type="button"
              onClick={onOpenExerciseLibrary}
              className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Abrir Explorador por Categoría
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredExercises.slice(0, 36).map((ex) => (
              <div
                key={ex.id}
                className={`rounded-xl border p-3 ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-blue-600">
                      {ex.discipline} · {ex.blockType}
                    </span>
                    <h5 className="text-xs font-bold">{ex.name}</h5>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleExerciseFavorite(ex.id)}
                    className={ex.isFavorite ? 'text-amber-500' : mutedCls}
                  >
                    <Star className="h-4 w-4" fill={ex.isFavorite ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <p className={`mt-1 text-[11px] line-clamp-2 ${mutedCls}`}>
                  {ex.instructions || ex.description || ex.muscleGroup}
                </p>
                <p className={`mt-1.5 text-[10px] tabular-nums ${mutedCls}`}>
                  {ex.defaultDurationMin} min · RPE {ex.defaultRpe} · {ex.equipment}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SESIONES / MICROCICLOS / MESOCICLOS GUARDADOS */}
      {subTab === 'bloques' && (
        <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
          <h4 className="mb-3 text-sm font-bold">
            Sesiones, Microciclos y Mesociclos Reutilizables ({cycleResources.length})
          </h4>
          {cycleResources.length === 0 ? (
            <p className={`py-8 text-center text-xs ${mutedCls}`}>
              Guardá sesiones desde el Planificador de Sesiones o etapas/semanas desde Periodización con el botón "Guardar en Biblioteca".
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {cycleResources.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl border p-3 ${
                    isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-blue-600">{r.kind}</span>
                      <h5 className="text-xs font-bold">{r.title}</h5>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleResourceFavorite(r.id)}
                        className={r.isFavorite ? 'text-amber-500' : mutedCls}
                      >
                        <Star className="h-3.5 w-3.5" fill={r.isFavorite ? 'currentColor' : 'none'} />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteResource(r.id)}
                          className="text-rose-500 p-0.5"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className={`mt-1 text-[11px] ${mutedCls}`}>{r.description}</p>
                  <p className={`mt-1 text-[10px] ${mutedCls}`}>
                    {r.discipline} · {r.categoryName} · {r.createdBy}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MATERIAL AUDIOVISUAL */}
      {subTab === 'audiovisual' && (
        <MediaCenterTab
          isDark={isDark}
          institutionId={institutionId}
          userName={userName}
          canUpload={canUpload}
          canDelete={canDelete}
          assets={mediaAssets}
          folders={mediaFolders}
          onAddAsset={onAddMediaAsset}
          onUpdateAssetMeta={onUpdateMediaAssetMeta}
          onDeleteAsset={onDeleteMediaAsset}
          onCreateFolder={onCreateMediaFolder}
        />
      )}

      {/* DOCUMENTOS DE REFERENCIA */}
      {subTab === 'documentos' && (
        <div className="space-y-4">
          {canCreateEdit && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!docTitle.trim()) return;
                onAddResource({
                  id: `doc_${Date.now()}`,
                  kind: 'documento',
                  title: docTitle.trim(),
                  discipline: 'Institucional',
                  categoryName: 'General',
                  description: docUrl.trim() || 'Documento técnico de referencia',
                  tags: ['Manual', 'Protocolo'],
                  isFavorite: false,
                  url: docUrl.trim() || undefined,
                  createdBy: userName,
                  createdAtISO: new Date().toISOString(),
                });
                setDocTitle('');
                setDocUrl('');
              }}
              className={`rounded-2xl border p-4 ${surfaceCls}`}
            >
              <h4 className="mb-2 text-sm font-bold">Agregar Documento de Referencia</h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Título del protocolo o manual..."
                  className={inputCls}
                />
                <input
                  type="text"
                  value={docUrl}
                  onChange={(e) => setDocUrl(e.target.value)}
                  placeholder="Enlace o descripción de referencia..."
                  className={inputCls}
                />
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  + Registrar Documento
                </button>
              </div>
            </form>
          )}

          <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
            <h4 className="mb-3 text-sm font-bold">
              Documentos Técnicos e Institucionales ({documents.length + docResources.length})
            </h4>
            <div className="space-y-2 text-xs">
              {documents.map((d) => (
                <div
                  key={d.id}
                  className={`flex items-center justify-between rounded-xl border p-3 ${
                    isDark ? 'border-white/[0.08]' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <p className="font-bold">{d.title}</p>
                    <p className={`text-[11px] ${mutedCls}`}>
                      {d.category} · {d.subtitle} · {d.dateStr}
                    </p>
                  </div>
                  <span className="font-semibold text-emerald-600">{d.status}</span>
                </div>
              ))}
              {docResources.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between rounded-xl border p-3 ${
                    isDark ? 'border-white/[0.08]' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <p className="font-bold">{r.title}</p>
                    <p className={`text-[11px] ${mutedCls}`}>{r.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.url && r.url.startsWith('http') && (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 font-semibold hover:underline"
                      >
                        Abrir
                      </a>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteResource(r.id)}
                        className="text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
