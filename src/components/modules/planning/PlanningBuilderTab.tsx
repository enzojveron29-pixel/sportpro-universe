import React, { useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Plus,
  Save,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';
import {
  CategoryAreaBinding,
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  getAreasForCategory,
  normalizeBindings,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import {
  PLAN_LEVELS,
  PLAN_STATUSES,
  PLAN_TYPES,
  PlanLevel,
  PlanStatus,
  PlanType,
  SPORTS_DISCIPLINES_CATALOG,
  TRAINING_OBJECTIVES_CATALOG,
  TrainingPlan,
  addDaysISO,
  diffDaysISO,
} from '../../../lib/planningUtils';

const PLAN_SCOPE_KINDS: Array<{
  value: NonNullable<TrainingPlan['scopeKind']>;
  label: string;
}> = [
  { value: 'Diaria', label: 'Diaria' },
  { value: 'Semanal', label: 'Semanal / Microciclo' },
  { value: 'Mensual', label: 'Mensual / Mesociclo' },
  { value: 'Temporada', label: 'Temporada / Macrociclo' },
  { value: 'Por Objetivo', label: 'Por Objetivo' },
  { value: 'Por Etapa', label: 'Por Etapa' },
];

interface PlanningBuilderTabProps {
  isDark: boolean;
  institutionName: string;
  plans: TrainingPlan[];
  activePlan: TrainingPlan | null;
  categories: CategoryDivisionRecord[];
  allCategories?: CategoryDivisionRecord[];
  disciplines?: DisciplineRecord[];
  trainingAreas?: TrainingAreaRecord[];
  onSelectPlan: (planId: string) => void;
  onCreatePlan: () => void;
  onUpdatePlan: (planId: string, patch: Partial<TrainingPlan>) => void;
  onDuplicatePlan: (planId: string) => void;
  onDeletePlan: (planId: string) => void;
  onOpenAIWithPrompt: (action: string, extraPrompt: string) => void;
  onSaveDraftSnapshot: (planId: string, label: string) => void;
}

export const PlanningBuilderTab: React.FC<PlanningBuilderTabProps> = ({
  isDark,
  institutionName,
  plans,
  activePlan,
  categories,
  allCategories,
  disciplines = [],
  trainingAreas = [],
  onSelectPlan,
  onCreatePlan,
  onUpdatePlan,
  onDuplicatePlan,
  onDeletePlan,
  onOpenAIWithPrompt,
  onSaveDraftSnapshot,
}) => {
  const [customObjInput, setCustomObjInput] = useState('');
  const [specificInput, setSpecificInput] = useState('');
  const [searchPlan, setSearchPlan] = useState('');
  const [bindingCatDraft, setBindingCatDraft] = useState('');
  const [bindingAreaDraft, setBindingAreaDraft] = useState('');

  const lookupCategories = allCategories && allCategories.length > 0 ? allCategories : categories;

  const cardCls = isDark
    ? 'sp-neon-card bg-[#0B0F18] text-slate-100'
    : 'sp-neon-card bg-white text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const labelCls = `mb-1 block text-xs font-semibold ${
    isDark ? 'text-slate-300' : 'text-slate-700'
  }`;
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const filteredPlans = plans.filter((p) => {
    const q = searchPlan.trim().toLowerCase();
    if (!q) return true;
    const canonicalName = resolveCanonicalCategoryName(p.categoryId, p.categoryName, lookupCategories).name;
    return (
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.sport.toLowerCase().includes(q) ||
      canonicalName.toLowerCase().includes(q)
    );
  });

  const handleDateChange = (field: 'startDateISO' | 'endDateISO', value: string) => {
    if (!activePlan) return;
    const start = field === 'startDateISO' ? value : activePlan.startDateISO;
    const end =
      field === 'endDateISO'
        ? value
        : activePlan.endDateISO < start
        ? addDaysISO(start, 28)
        : activePlan.endDateISO;
    const totalDays = diffDaysISO(start, end);
    const weeksCount = Math.max(1, Math.ceil(totalDays / 7));
    onUpdatePlan(activePlan.id, {
      startDateISO: start,
      endDateISO: end,
      totalDays,
      weeksCount,
    });
  };

  const handleToggleObjective = (obj: string) => {
    if (!activePlan) return;
    const exists = activePlan.objectiveTags.includes(obj);
    const next = exists
      ? activePlan.objectiveTags.filter((o) => o !== obj)
      : [...activePlan.objectiveTags, obj];
    onUpdatePlan(activePlan.id, { objectiveTags: next });
  };

  const handleAddCustomObjective = () => {
    if (!activePlan) return;
    const val = customObjInput.trim();
    if (!val) return;
    const nextCustom = activePlan.customObjectives.includes(val)
      ? activePlan.customObjectives
      : [...activePlan.customObjectives, val];
    const nextTags = activePlan.objectiveTags.includes(val)
      ? activePlan.objectiveTags
      : [...activePlan.objectiveTags, val];
    onUpdatePlan(activePlan.id, { customObjectives: nextCustom, objectiveTags: nextTags });
    setCustomObjInput('');
  };

  const handleAddSpecificObjective = () => {
    if (!activePlan) return;
    const val = specificInput.trim();
    if (!val) return;
    onUpdatePlan(activePlan.id, {
      specificObjectives: [...activePlan.specificObjectives, val],
    });
    setSpecificInput('');
  };

  const activePlanCategory = activePlan
    ? lookupCategories.find((c) => c.id === activePlan.categoryId) || null
    : null;
  const resolvedPlanSportId =
    activePlan?.sportId ||
    activePlanCategory?.disciplineId ||
    disciplines.find((d) => d.name === activePlan?.sport)?.id ||
    '';

  const disciplineCategories =
    resolvedPlanSportId && categories.some((c) => c.disciplineId === resolvedPlanSportId)
      ? categories.filter((c) => c.disciplineId === resolvedPlanSportId)
      : categories;

  const selectablePlanCategories = (() => {
    if (!activePlan) return disciplineCategories;
    if (disciplineCategories.some((c) => c.id === activePlan.categoryId)) {
      return disciplineCategories;
    }
    if (activePlanCategory) {
      return [activePlanCategory, ...disciplineCategories];
    }
    return disciplineCategories;
  })();

  const availableAreasForPlan = activePlan
    ? getAreasForCategory(trainingAreas, activePlanCategory)
    : trainingAreas;
  const selectedPlanArea = availableAreasForPlan.find((a) => a.id === activePlan?.areaId) || null;
  const currentBindings: CategoryAreaBinding[] = activePlan
    ? normalizeBindings({
        sportId: activePlan.sportId || resolvedPlanSportId,
        categoryId: activePlan.categoryId,
        areaId: activePlan.areaId,
        subareaId: activePlan.subareaId,
        categoryBindings: activePlan.categoryBindings,
      })
    : [];

  const handleAddSecondaryBinding = () => {
    if (!activePlan || !bindingCatDraft) return;
    const areaToUse = bindingAreaDraft || activePlan.areaId || trainingAreas[0]?.id;
    const exists = currentBindings.some(
      (b) => b.categoryId === bindingCatDraft && (b.areaId || '') === (areaToUse || '')
    );
    if (exists) return;
    const targetCat = lookupCategories.find((c) => c.id === bindingCatDraft);
    onUpdatePlan(activePlan.id, {
      categoryBindings: [
        ...currentBindings,
        {
          sportId: targetCat?.disciplineId || resolvedPlanSportId || '',
          categoryId: bindingCatDraft,
          areaId: areaToUse || undefined,
        },
      ],
    });
    setBindingCatDraft('');
    setBindingAreaDraft('');
  };

  const handleRemoveBinding = (idx: number) => {
    if (!activePlan) return;
    const next = currentBindings.filter((_, i) => i !== idx);
    onUpdatePlan(activePlan.id, { categoryBindings: next });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left column: Plans Directory */}
      <div className={`overflow-hidden lg:col-span-4 ${cardCls}`}>
        <div className="p-3.5 border-b border-white/[0.08] space-y-3">
          <CrimsonSectionBanner
            title={`Planificaciones (${plans.length})`}
            helpId="planificaciones.directorio"
            rightSlot={
              <button
                type="button"
                onClick={onCreatePlan}
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/35 border border-white/25 px-3 py-1.5 text-xs font-bold text-white hover:bg-black/55 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Nueva
              </button>
            }
          />

          <input
            type="text"
            value={searchPlan}
            onChange={(e) => setSearchPlan(e.target.value)}
            placeholder="Buscar por nombre, código o deporte..."
            className={inputCls}
          />
        </div>

        <div className={`max-h-[620px] overflow-y-auto divide-y ${isDark ? 'divide-white/[0.08]' : 'divide-slate-200/80'}`}>
          {filteredPlans.map((p) => {
            const selected = activePlan?.id === p.id;
            const canonical = resolveCanonicalCategoryName(p.categoryId, p.categoryName, lookupCategories);
            const areaObj = trainingAreas.find((a) => a.id === p.areaId);
            return (
              <div
                key={p.id}
                onClick={() => onSelectPlan(p.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectPlan(p.id);
                }}
                className={`relative cursor-pointer px-4 py-3.5 transition-colors ${
                  selected
                    ? 'bg-rose-500/[0.08]'
                    : 'hover:bg-rose-500/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-rose-500">{p.code}</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      p.status === 'Activa'
                        ? 'text-emerald-400'
                        : p.status === 'Borrador'
                        ? 'text-amber-400'
                        : mutedCls
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm font-bold">{p.name}</p>
                <p className={`mt-0.5 truncate text-xs ${mutedCls}`}>
                  {p.sport} · {canonical.name}
                  {canonical.isArchived ? ' (Archivada)' : ''}
                  {areaObj ? ` · ${areaObj.name}` : ''} · {p.weeksCount} sem.
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className={mutedCls}>
                    {p.scopeKind || p.planType} · {p.level}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title="Duplicar planificación"
                      onClick={() => onDuplicatePlan(p.id)}
                      className={`rounded p-1 cursor-pointer ${isDark ? 'hover:bg-[#182032]' : 'hover:bg-slate-200'}`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {plans.length > 1 && (
                      <button
                        type="button"
                        title="Eliminar planificación"
                        onClick={() => onDeletePlan(p.id)}
                        className="rounded p-1 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right column: Full Plan Builder */}
      <div className={`rounded-2xl border p-5 lg:col-span-8 ${cardCls}`}>
        {!activePlan ? (
          <div className={`py-16 text-center text-sm ${mutedCls}`}>
            Selecciona o crea una planificación para editar su configuración completa.
          </div>
        ) : (
          <div className="space-y-6">
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-rose-500">
                    {activePlan.code}
                  </span>
                  <span className={`text-xs ${mutedCls}`}>
                    Guardado automático como borrador · {institutionName}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-lg font-bold">{activePlan.name}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenAIWithPrompt(
                      'set_objectives',
                      `Plan: ${activePlan.name}. Deporte: ${activePlan.sport}. Nivel: ${activePlan.level}. Categoría: ${
                        resolveCanonicalCategoryName(activePlan.categoryId, activePlan.categoryName, lookupCategories).name
                      }.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Sugerir Objetivos IA
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSaveDraftSnapshot(activePlan.id, `Guardado manual · ${activePlan.status}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Save className="h-3.5 w-3.5" />
                  Guardar Versión
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePlan(activePlan.id, { status: 'Archivada' })}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    isDark
                      ? 'border-white/[0.10] hover:bg-[#182032]'
                      : 'border-slate-200/90 hover:bg-slate-100'
                  }`}
                >
                  <Archive className="h-3.5 w-3.5" />
                  Archivar
                </button>
              </div>
            </div>

            {/* General Info Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div className="sm:col-span-2">
                <label className={labelCls}>Nombre de la planificación</label>
                <input
                  type="text"
                  value={activePlan.name}
                  onChange={(e) => onUpdatePlan(activePlan.id, { name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Código identificador automático</label>
                <input
                  type="text"
                  value={activePlan.code}
                  readOnly
                  className={`${inputCls} font-mono opacity-80`}
                />
              </div>

              <div>
                <label className={labelCls}>Disciplina (Categorías por Disciplina)</label>
                {disciplines.length > 0 ? (
                  <select
                    value={resolvedPlanSportId}
                    onChange={(e) => {
                      const nextSportId = e.target.value;
                      const disc = disciplines.find((d) => d.id === nextSportId);
                      if (!disc) return;
                      const matchingCats = categories.filter((c) => c.disciplineId === disc.id);
                      const keepsCurrent = matchingCats.some((c) => c.id === activePlan.categoryId);
                      const fallbackCat = keepsCurrent ? null : matchingCats[0] || null;
                      onUpdatePlan(activePlan.id, {
                        sportId: disc.id,
                        sport: disc.name,
                        ...(fallbackCat
                          ? {
                              categoryId: fallbackCat.id,
                              categoryName: fallbackCat.name,
                              headCoach: fallbackCat.headCoach || activePlan.headCoach,
                              fitnessCoach: fallbackCat.fitnessCoach || activePlan.fitnessCoach,
                              categoryBindings: normalizeBindings({
                                sportId: disc.id,
                                categoryId: fallbackCat.id,
                                areaId: activePlan.areaId,
                                subareaId: activePlan.subareaId,
                                categoryBindings: activePlan.categoryBindings,
                              }),
                            }
                          : {}),
                      });
                    }}
                    className={inputCls}
                  >
                    {!resolvedPlanSportId && <option value="">{activePlan.sport || 'Seleccionar disciplina'}</option>}
                    {disciplines.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={activePlan.sport}
                    onChange={(e) => onUpdatePlan(activePlan.id, { sport: e.target.value })}
                    className={inputCls}
                  >
                    {SPORTS_DISCIPLINES_CATALOG.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className={labelCls}>Institución</label>
                <input
                  type="text"
                  value={institutionName}
                  readOnly
                  className={`${inputCls} opacity-80`}
                />
              </div>

              <div>
                <label className={labelCls}>Equipo</label>
                <input
                  type="text"
                  value={activePlan.teamName}
                  onChange={(e) => onUpdatePlan(activePlan.id, { teamName: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Categoría o división (ID único)</label>
                <select
                  value={activePlan.categoryId}
                  onChange={(e) => {
                    const cat = lookupCategories.find((c) => c.id === e.target.value);
                    const disc = disciplines.find((d) => d.id === cat?.disciplineId);
                    onUpdatePlan(activePlan.id, {
                      categoryId: e.target.value,
                      categoryName: cat?.name || activePlan.categoryName,
                      sportId: cat?.disciplineId || activePlan.sportId,
                      sport: disc?.name || activePlan.sport,
                      headCoach: cat?.headCoach || activePlan.headCoach,
                      fitnessCoach: cat?.fitnessCoach || activePlan.fitnessCoach,
                      categoryBindings: normalizeBindings({
                        sportId: cat?.disciplineId || activePlan.sportId || '',
                        categoryId: e.target.value,
                        areaId: activePlan.areaId,
                        subareaId: activePlan.subareaId,
                        categoryBindings: activePlan.categoryBindings,
                      }),
                    });
                  }}
                  className={inputCls}
                >
                  {selectablePlanCategories.map((cat) => {
                    const resolved = resolveCanonicalCategoryName(cat.id, cat.name, lookupCategories);
                    return (
                      <option key={cat.id} value={cat.id}>
                        {resolved.name}
                        {resolved.isArchived ? ' (Archivada)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className={labelCls}>Área de Entrenamiento</label>
                <select
                  value={activePlan.areaId || ''}
                  onChange={(e) =>
                    onUpdatePlan(activePlan.id, {
                      areaId: e.target.value || undefined,
                      subareaId: undefined,
                    })
                  }
                  className={inputCls}
                >
                  <option value="">General / Todas las áreas</option>
                  {availableAreasForPlan.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Subárea específica</label>
                <select
                  value={activePlan.subareaId || ''}
                  disabled={!selectedPlanArea || selectedPlanArea.subareas.length === 0}
                  onChange={(e) =>
                    onUpdatePlan(activePlan.id, {
                      subareaId: e.target.value || undefined,
                    })
                  }
                  className={`${inputCls} disabled:opacity-50`}
                >
                  <option value="">Todas las subáreas</option>
                  {(selectedPlanArea?.subareas || []).map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Grupo de deportistas</label>
                <input
                  type="text"
                  value={activePlan.groupName}
                  onChange={(e) => onUpdatePlan(activePlan.id, { groupName: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Entrenador responsable</label>
                <input
                  type="text"
                  value={activePlan.headCoach}
                  onChange={(e) => onUpdatePlan(activePlan.id, { headCoach: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Preparador físico responsable</label>
                <input
                  type="text"
                  value={activePlan.fitnessCoach}
                  onChange={(e) => onUpdatePlan(activePlan.id, { fitnessCoach: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Fecha de inicio</label>
                <input
                  type="date"
                  value={activePlan.startDateISO}
                  onChange={(e) => handleDateChange('startDateISO', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div>
                <label className={labelCls}>Fecha de finalización</label>
                <input
                  type="date"
                  value={activePlan.endDateISO}
                  onChange={(e) => handleDateChange('endDateISO', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Duración total</label>
                  <input
                    type="text"
                    readOnly
                    value={`${activePlan.totalDays} días`}
                    className={`${inputCls} font-mono opacity-80`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Semanas</label>
                  <input
                    type="number"
                    min={1}
                    max={104}
                    value={activePlan.weeksCount}
                    onChange={(e) =>
                      onUpdatePlan(activePlan.id, {
                        weeksCount: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Alcance de Planificación</label>
                <select
                  value={activePlan.scopeKind || 'Semanal'}
                  onChange={(e) =>
                    onUpdatePlan(activePlan.id, {
                      scopeKind: e.target.value as TrainingPlan['scopeKind'],
                    })
                  }
                  className={inputCls}
                >
                  {PLAN_SCOPE_KINDS.map((sk) => (
                    <option key={sk.value} value={sk.value}>
                      {sk.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Nivel</label>
                <select
                  value={activePlan.level}
                  onChange={(e) =>
                    onUpdatePlan(activePlan.id, { level: e.target.value as PlanLevel })
                  }
                  className={inputCls}
                >
                  {PLAN_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Tipo de planificación</label>
                <select
                  value={activePlan.planType}
                  onChange={(e) =>
                    onUpdatePlan(activePlan.id, { planType: e.target.value as PlanType })
                  }
                  className={inputCls}
                >
                  {PLAN_TYPES.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Estado</label>
                <select
                  value={activePlan.status}
                  onChange={(e) =>
                    onUpdatePlan(activePlan.id, { status: e.target.value as PlanStatus })
                  }
                  className={inputCls}
                >
                  {PLAN_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Multi-Category & Multi-Area Cross Bindings */}
            {categories.length > 0 && (
              <div className={`rounded-xl border p-3.5 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-500">
                    Vínculos Cruzados Multi-Categoría / Multi-Área ({currentBindings.length})
                  </span>
                  <span className={`text-[11px] ${mutedCls}`}>
                    Comparte la misma planificación entre varias categorías o áreas sin duplicarla.
                  </span>
                </div>
                {currentBindings.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {currentBindings.map((b, idx) => {
                      const cObj = resolveCanonicalCategoryName(b.categoryId, '', lookupCategories);
                      const aObj = trainingAreas.find((a) => a.id === b.areaId);
                      return (
                        <span
                          key={`${b.categoryId}_${b.areaId || 'all'}_${idx}`}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                            isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'
                          }`}
                        >
                          {cObj.name}
                          {aObj ? ` · ${aObj.name}` : ''}
                          {currentBindings.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveBinding(idx)}
                              className="ml-1 text-rose-500 hover:underline"
                            >
                              ×
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={bindingCatDraft}
                    onChange={(e) => setBindingCatDraft(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">+ Vincular categoría adicional...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={bindingAreaDraft}
                    onChange={(e) => setBindingAreaDraft(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Todas las áreas</option>
                    {trainingAreas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!bindingCatDraft}
                    onClick={handleAddSecondaryBinding}
                    className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white disabled:opacity-40"
                  >
                    + Vincular Categoría / Área
                  </button>
                </div>
              </div>
            )}

            {/* General Objective & Specific Objectives */}
            <div className={`space-y-4 border-t pt-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
              <div>
                <label className={labelCls}>Objetivo general</label>
                <textarea
                  rows={2}
                  value={activePlan.generalObjective}
                  onChange={(e) =>
                    onUpdatePlan(activePlan.id, { generalObjective: e.target.value })
                  }
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Objetivos específicos ({activePlan.specificObjectives.length})</label>
                <div className="mb-2 space-y-1.5">
                  {activePlan.specificObjectives.map((sp, idx) => (
                    <div
                      key={`${sp}_${idx}`}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
                      }`}
                    >
                      <span>{sp}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePlan(activePlan.id, {
                            specificObjectives: activePlan.specificObjectives.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="text-rose-500 hover:underline"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={specificInput}
                    onChange={(e) => setSpecificInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSpecificObjective();
                      }
                    }}
                    placeholder="Agregar objetivo específico medible..."
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleAddSpecificObjective}
                    className="shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Agregar
                  </button>
                </div>
              </div>
            </div>

            {/* Section 4: 19 Training Objectives + Custom */}
            <div className={`border-t pt-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-rose-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Objetivos de Entrenamiento Seleccionados ({activePlan.objectiveTags.length})
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {Array.from(
                  new Set([...TRAINING_OBJECTIVES_CATALOG, ...activePlan.customObjectives])
                ).map((obj) => {
                  const selected = activePlan.objectiveTags.includes(obj);
                  return (
                    <button
                      key={obj}
                      type="button"
                      onClick={() => handleToggleObjective(obj)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : isDark
                          ? 'border-white/[0.08] bg-[#0B0E14] text-slate-300 hover:border-white/[0.15]'
                          : 'border-slate-200/90 bg-slate-50 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                      {obj}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={customObjInput}
                  onChange={(e) => setCustomObjInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomObjective();
                    }
                  }}
                  placeholder="Agregar objetivo personalizado..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={handleAddCustomObjective}
                  className="shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white"
                >
                  + Personalizado
                </button>
              </div>
            </div>

            {/* General Observations */}
            <div className={`border-t pt-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
              <label className={labelCls}>Observaciones generales</label>
              <textarea
                rows={3}
                value={activePlan.observations}
                onChange={(e) => onUpdatePlan(activePlan.id, { observations: e.target.value })}
                placeholder="Consideraciones metodológicas, alertas médicas o notas para cuerpo técnico..."
                className={inputCls}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
