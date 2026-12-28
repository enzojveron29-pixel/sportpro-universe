import React from 'react';
import {
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock,
  Dumbbell,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  MacrocyclePlan,
  PlannedSession,
  PlanningProStoreState,
  PlanningStoreState,
  TrainingPlan,
  addDaysISO,
  getMondayISO,
} from '../../../lib/planningUtils';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  TaxonomyBindableLite,
  TrainingAreaRecord,
  doesItemMatchTaxonomyFilter,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import { ModuleItem } from '../../../types/sportpro';
import { UnifiedHierarchyNavigator, UnifiedSearchHit } from '../shared/UnifiedHierarchyNavigator';
import { CrimsonSectionBanner, NeonKpiCard, resolveSportCardVisual } from '../shared/NeonArenaCard';
import { HelpInfoButton } from '../../help/HelpInfoButton';

export type PlanningWorkspaceTab =
  | 'dashboard'
  | 'planificador'
  | 'sesiones'
  | 'calendario'
  | 'periodizacion'
  | 'multimedia'
  | 'asignaciones'
  | 'seguimiento'
  | 'cargas_ax04'
  | 'plantillas';

interface PlanningDashboardTabProps {
  isDark: boolean;
  institutionId: string;
  institutionName: string;
  store: PlanningStoreState;
  proStore: PlanningProStoreState;
  activePlan: TrainingPlan | null;
  athleteCount: number;
  mediaCount: number;
  disciplines: DisciplineRecord[];
  allCategories: CategoryDivisionRecord[];
  trainingAreas: TrainingAreaRecord[];
  moduleItems: ModuleItem[];
  exercises: TaxonomyBindableLite[];
  workouts: TaxonomyBindableLite[];
  selectedSportId: string | null;
  selectedCategoryId: string | null;
  selectedAreaId: string | null;
  selectedSubareaId: string | null;
  onSelectSport: (sportId: string | null) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onSelectArea: (areaId: string | null, subareaId?: string | null) => void;
  onOpenExternalModule: (
    targetModuleId: 'categorias' | 'ejercicios' | 'entrenamientos' | 'planificaciones',
    context: {
      sportId?: string;
      categoryId?: string;
      areaId?: string;
      subareaId?: string;
      workoutId?: string;
      action?:
        | 'open_category'
        | 'open_category_exercises'
        | 'open_integrity'
        | 'create_exercise'
        | 'create_workout'
        | 'create_plan';
    }
  ) => void;
  onConfigureAreas: (categoryId: string) => void;
  onSelectPlan: (planId: string) => void;
  onSelectSession: (sessionId: string) => void;
  onNavigateTab: (tab: PlanningWorkspaceTab) => void;
  onQuickCreatePlan: () => void;
  onQuickCreateSession: () => void;
  onOpenAI: () => void;
  onEnterCategoryExercises?: (
    category: CategoryDivisionRecord,
    context?: { areaId?: string | null; subareaId?: string | null }
  ) => void;
  onOpenAllExercisesWindow?: (blockType?: string) => void;
}

export const PlanningDashboardTab: React.FC<PlanningDashboardTabProps> = ({
  isDark,
  institutionId,
  institutionName,
  store,
  proStore,
  activePlan,
  athleteCount,
  mediaCount,
  disciplines,
  allCategories,
  trainingAreas,
  moduleItems,
  exercises,
  workouts,
  selectedSportId,
  selectedCategoryId,
  selectedAreaId,
  selectedSubareaId,
  onSelectSport,
  onSelectCategory,
  onSelectArea,
  onOpenExternalModule,
  onConfigureAreas,
  onSelectPlan,
  onSelectSession,
  onNavigateTab,
  onQuickCreatePlan,
  onQuickCreateSession,
  onOpenAI,
  onEnterCategoryExercises,
  onOpenAllExercisesWindow,
}) => {
  const todayISO = new Date().toISOString().slice(0, 10);
  const weekStart = getMondayISO();
  const weekEnd = addDaysISO(weekStart, 6);

  const selectedDisciplineObj = selectedSportId
    ? disciplines.find((d) => d.id === selectedSportId) || null
    : null;
  const selectedCategoryObj = selectedCategoryId
    ? allCategories.find((c) => c.id === selectedCategoryId) || null
    : null;

  const taxonomyFilter = {
    sportId: selectedSportId,
    disciplineName: selectedDisciplineObj?.name || null,
    categoryId: selectedCategoryId,
    areaId: selectedAreaId,
    subareaId: selectedSubareaId,
  };

  const filteredPlans = proStore.plans.filter((p) =>
    doesItemMatchTaxonomyFilter(p, taxonomyFilter)
  );
  const filteredSessions = store.sessions.filter((s) =>
    doesItemMatchTaxonomyFilter(s, taxonomyFilter)
  );

  const totalPlans = filteredPlans.length;
  const activePlans = filteredPlans.filter((p) => p.status === 'Activa').length;
  const draftPlans = filteredPlans.filter((p) => p.status === 'Borrador').length;
  const finishedPlans = filteredPlans.filter((p) => p.status === 'Finalizada').length;

  const totalSessions = filteredSessions.length;
  const weeklySessions = filteredSessions.filter(
    (s) => s.dateISO >= weekStart && s.dateISO <= weekEnd
  );
  const upcomingSessions = [...filteredSessions]
    .filter((s) => s.dateISO >= todayISO && !s.isRestDay)
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO))
    .slice(0, 6);

  const weeklyVolumeMin = weeklySessions.reduce((acc, s) => acc + (s.durationMin || 0), 0);
  const weeklyVolumeAu = weeklySessions.reduce((acc, s) => acc + (s.loadAu || 0), 0);

  const uniqueGroups = new Set([
    ...filteredPlans.map((p) => `${resolveCanonicalCategoryName(p.categoryId, p.categoryName, allCategories).name} · ${p.groupName}`).filter(Boolean),
    ...proStore.assignments.map((a) => a.targetLabel).filter(Boolean),
  ]);

  const completedExecs = proStore.executions.filter((e) => e.status === 'Completada').length;
  const compliancePct =
    proStore.executions.length > 0
      ? Math.round((completedExecs / proStore.executions.length) * 100)
      : totalSessions > 0
      ? Math.round(
          (filteredSessions.filter((s) => s.status === 'Completada').length / totalSessions) * 100
        )
      : 0;

  const recentEdits = [...filteredPlans]
    .sort((a, b) => b.updatedAtISO.localeCompare(a.updatedAtISO))
    .slice(0, 4);

  const handleOpenContentHit = (hit: UnifiedSearchHit) => {
    if (hit.kind === 'plan') {
      onSelectPlan(hit.id);
      onNavigateTab('planificador');
    } else if (hit.kind === 'exercise') {
      onOpenExternalModule('ejercicios', {
        sportId: hit.sportId,
        categoryId: hit.categoryId,
        areaId: hit.areaId,
      });
    } else if (hit.kind === 'workout') {
      onOpenExternalModule('entrenamientos', {
        sportId: hit.sportId,
        categoryId: hit.categoryId,
        areaId: hit.areaId,
        workoutId: hit.id,
      });
    }
  };

  const primaryKpis: Array<{
    helpId: string;
    label: string;
    value: string | number;
    sub: string;
    onClick: () => void;
  }> = [
    {
      helpId: 'planificaciones.kpi_activas',
      label: 'Planificaciones Activas',
      value: `${activePlans} / ${totalPlans}`,
      sub: `${draftPlans} en borrador · ${finishedPlans} finalizadas · ${store.macrocycles.length} macrociclos`,
      onClick: () => onNavigateTab('planificador'),
    },
    {
      helpId: 'planificaciones.kpi_sesiones_semana',
      label: 'Sesiones de la Semana',
      value: weeklySessions.length,
      sub: `${totalSessions} totales · ${store.microcycles.length} microciclos · ${upcomingSessions.length} próximas`,
      onClick: () => onNavigateTab('calendario'),
    },
    {
      helpId: 'planificaciones.kpi_volumen_semanal',
      label: 'Volumen Semanal',
      value: `${weeklyVolumeMin} min`,
      sub: `${weeklyVolumeAu.toLocaleString()} AU estimados · ${recentEdits[0]?.updatedAtISO.slice(0, 10) || todayISO}`,
      onClick: () => onNavigateTab('periodizacion'),
    },
    {
      helpId: 'planificaciones.kpi_cumplimiento_plantel',
      label: 'Cumplimiento & Plantel',
      value: `${compliancePct}%`,
      sub: `${athleteCount} deportistas · ${Math.max(1, uniqueGroups.size)} grupos · ${mediaCount} archivos`,
      onClick: () => onNavigateTab('seguimiento'),
    },
  ];

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div className="space-y-5">
      {/* Focused Action Row + 4-Metric Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={onQuickCreatePlan}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva planificación
            </button>
            <HelpInfoButton helpId="planificaciones.btn_nueva" label="Nueva planificación" size="xs" />
          </div>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={onQuickCreateSession}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                isDark
                  ? 'border-white/[0.10] bg-[#121722] text-slate-200 hover:border-rose-500/50 hover:bg-[#182032]'
                  : 'border-slate-200/90 bg-white text-slate-800 hover:border-rose-500/50 hover:bg-slate-50'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5 text-rose-500" />
              Nueva sesión
            </button>
            <HelpInfoButton helpId="planificaciones.btn_sesion" label="Nueva sesión" size="xs" />
          </div>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigateTab('periodizacion')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                isDark
                  ? 'border-white/[0.10] bg-[#121722] text-slate-200 hover:border-rose-500/50 hover:bg-[#182032]'
                  : 'border-slate-200/90 bg-white text-slate-800 hover:border-rose-500/50 hover:bg-slate-50'
              }`}
            >
              <CalendarRange className="h-3.5 w-3.5 text-sky-400" />
              Periodización
            </button>
            <HelpInfoButton helpId="planificaciones.btn_periodizacion" label="Periodización" size="xs" />
          </div>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => (onOpenAllExercisesWindow ? onOpenAllExercisesWindow() : onNavigateTab('sesiones'))}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                isDark
                  ? 'border-white/[0.10] bg-[#121722] text-slate-200 hover:border-rose-500/50 hover:bg-[#182032]'
                  : 'border-slate-200/90 bg-white text-slate-800 hover:border-rose-500/50 hover:bg-slate-50'
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5 text-emerald-400" />
              Ejercicios ({exercises.length})
            </button>
            <HelpInfoButton helpId="planificaciones.btn_ejercicios" label="Ejercicios" size="xs" />
          </div>
        </div>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenAI}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-600 hover:text-white cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Asistente Metodológico IA
          </button>
          <HelpInfoButton helpId="planificaciones.btn_ia" label="Asistente Metodológico IA" size="xs" />
        </div>
      </div>

      {/* Segmented Athletic Scoreboard Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {primaryKpis.map((kpi, idx) => {
          const accentColors = ['#C83246', '#3B7DDD', '#2E8B6D', '#C96846'];
          const accentHex = accentColors[idx % accentColors.length];
          return (
            <NeonKpiCard
              key={kpi.label}
              label={kpi.label}
              value={kpi.value}
              subtitle={kpi.sub}
              accentColor={accentHex}
              indexSeed={idx}
              helpId={kpi.helpId}
              onClick={kpi.onClick}
              arrowDirection="up-right"
              showArrowButton
            />
          );
        })}
      </div>

      {/* CENTRALIZED CATEGORY & TRAINING AREAS NAVIGATOR */}
      <UnifiedHierarchyNavigator
        institutionId={institutionId}
        institutionName={institutionName}
        moduleLabel="Planificación de Entrenamientos"
        disciplines={disciplines}
        categories={allCategories}
        areas={trainingAreas}
        moduleItems={moduleItems}
        exercises={exercises}
        workouts={workouts}
        plans={proStore.plans.map((p) => ({
          id: p.id,
          title: p.name,
          name: p.name,
          sportId: p.sportId,
          sport: p.sport,
          categoryId: p.categoryId,
          categoryName: p.categoryName,
          areaId: p.areaId,
          subareaId: p.subareaId,
          categoryBindings: p.categoryBindings,
          updatedAtISO: p.updatedAtISO,
          status: p.status,
        }))}
        plannedSessions={store.sessions}
        selectedSportId={selectedSportId}
        selectedCategoryId={selectedCategoryId}
        selectedAreaId={selectedAreaId}
        selectedSubareaId={selectedSubareaId}
        onSelectSport={onSelectSport}
        onSelectCategory={onSelectCategory}
        onSelectArea={onSelectArea}
        primaryCtaLabel={
          selectedCategoryObj
            ? `Nueva planificación en ${selectedCategoryObj.name}`
            : 'Nueva planificación'
        }
        onPrimaryCta={() => onQuickCreatePlan()}
        onOpenExternalModule={onOpenExternalModule}
        onConfigureAreas={onConfigureAreas}
        onOpenContentHit={handleOpenContentHit}
        onEnterCategoryExercises={onEnterCategoryExercises}
        collapsible
        defaultExpanded
      />

      {/* Upcoming Sessions & Active Plans / Recent Edits */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={`rounded-2xl border p-4 space-y-3 lg:col-span-7 ${cardCls}`}>
          <CrimsonSectionBanner
            title="Próximas Sesiones Programadas"
            subtitle="Agenda táctica y física inmediata del ciclo"
            icon={<Clock className="h-4 w-4" />}
            helpId="planificaciones.proximas_sesiones"
            rightSlot={
              <button
                type="button"
                onClick={() => onNavigateTab('calendario')}
                className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/45 cursor-pointer"
              >
                Ver calendario <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            }
          />

          {upcomingSessions.length === 0 ? (
            <div className={`p-8 text-center text-xs ${mutedCls}`}>
              No hay sesiones futuras programadas. Crea una nueva sesión o genera un microciclo.
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingSessions.map((ses: PlannedSession, idx) => {
                const visual = resolveSportCardVisual(ses.categoryName || ses.title, undefined, idx);
                return (
                <button
                  key={ses.id}
                  type="button"
                  onClick={() => {
                    onSelectSession(ses.id);
                    onNavigateTab('sesiones');
                  }}
                  style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                  className="group sp-neon-card flex w-full items-center justify-between gap-4 px-4 py-3 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                      <span className="font-mono font-bold text-rose-500">{ses.mdTag}</span>
                      <span className={mutedCls}>·</span>
                      <span className={`font-mono tabular-nums ${mutedCls}`}>
                        {ses.dateISO} · {ses.timeRange}
                      </span>
                      <span className={mutedCls}>·</span>
                      <span className={`font-medium ${mutedCls}`}>
                        {resolveCanonicalCategoryName(ses.categoryId, ses.categoryName, allCategories).name}
                      </span>
                      {ses.linkedWorkoutId && (
                        <>
                          <span className={mutedCls}>·</span>
                          <span className="font-mono text-[10px] font-semibold text-emerald-400">
                            Lab vinculado
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 font-display text-sm font-bold leading-snug break-words group-hover:text-rose-500 transition-colors">
                      {ses.title}
                    </p>
                    <p className={`text-xs leading-snug ${mutedCls}`}>{ses.objective}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-xs font-bold">{ses.durationMin} min</p>
                      <p className={`text-[11px] ${mutedCls}`}>
                        RPE {ses.targetRpe} · {ses.loadAu} AU
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                      className="sp-neon-arrow-btn h-7 w-7 rounded-full flex items-center justify-center shrink-0"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
                );
              })}
            </div>
          )}
        </div>

        <div className={`rounded-2xl border p-4 space-y-3 lg:col-span-5 ${cardCls}`}>
          <CrimsonSectionBanner
            title="Planificaciones Recientes"
            subtitle="Macro, meso y microciclos activos"
            icon={<Users className="h-4 w-4" />}
            helpId="planificaciones.recientes"
            rightSlot={
              <button
                type="button"
                onClick={() => onNavigateTab('planificador')}
                className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/45 cursor-pointer"
              >
                Constructor <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            }
          />

          <div className="space-y-2.5">
            {filteredPlans.map((plan, idx) => {
              const isSelected = activePlan?.id === plan.id;
              const canonicalCat = resolveCanonicalCategoryName(
                plan.categoryId,
                plan.categoryName,
                allCategories
              );
              const visual = resolveSportCardVisual(plan.sport || plan.name, undefined, idx);
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    onSelectPlan(plan.id);
                    onNavigateTab('planificador');
                  }}
                  style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                  className={`group sp-neon-card flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer ${
                    isSelected ? 'ring-2 ring-rose-500/75' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-mono font-bold text-rose-500">{plan.code}</span>
                      <span className={mutedCls}>· {plan.sport}</span>
                      <span className={mutedCls}>· {plan.scopeKind || plan.level}</span>
                    </div>
                    <p className="mt-0.5 font-display text-sm font-bold leading-snug break-words group-hover:text-rose-500 transition-colors">
                      {plan.name}
                    </p>
                    <p className={`text-xs leading-snug ${mutedCls}`}>
                      {canonicalCat.name}
                      {canonicalCat.isArchived ? ' (Archivada)' : ''} · {plan.weeksCount} sem. · {plan.headCoach}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`text-[11px] font-semibold ${
                        plan.status === 'Activa'
                          ? 'text-emerald-400'
                          : plan.status === 'Borrador'
                          ? 'text-amber-400'
                          : mutedCls
                      }`}
                    >
                      {plan.status}
                    </span>
                    <span
                      aria-hidden="true"
                      style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                      className="sp-neon-arrow-btn h-7 w-7 rounded-full flex items-center justify-center shrink-0"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Macrocycles summary */}
          <div className={`border-t px-5 py-4 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]/50' : 'border-slate-200/80 bg-slate-50/70'}`}>
            <p className={`mb-2.5 text-[11px] font-bold uppercase tracking-wider ${mutedCls}`}>
              Macrociclos Activos ({store.macrocycles.length})
            </p>
            <div className={`divide-y ${isDark ? 'divide-white/[0.08]' : 'divide-slate-200/80'}`}>
              {store.macrocycles.slice(0, 3).map((m: MacrocyclePlan) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between py-2 first:pt-0 last:pb-0 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold leading-snug break-words">{m.title}</p>
                    <p className={`font-mono text-[11px] tabular-nums leading-snug ${mutedCls}`}>
                      {m.modelType} · {m.startDateISO} → {m.endDateISO}
                    </p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
