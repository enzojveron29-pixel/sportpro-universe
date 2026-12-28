import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Dumbbell,
  Edit3,
  FileSpreadsheet,
  Film,
  Flame,
  Layers,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {
  DailyWorkoutLab,
  WORKOUT_STATUS_LIST,
  WorkoutStatus,
  WorkoutTemplateLab,
} from '../../../lib/trainingLabUtils';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  TaxonomyBindableLite,
  TrainingAreaRecord,
  doesItemMatchTaxonomyFilter,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import { EXERCISE_BLOCK_TYPES } from '../../../lib/planningUtils';
import { ModuleItem } from '../../../types/sportpro';
import { UnifiedHierarchyNavigator, UnifiedSearchHit } from '../shared/UnifiedHierarchyNavigator';
import { CrimsonSectionBanner, NeonArenaCard, resolveSportCardVisual } from '../shared/NeonArenaCard';

interface TrainingLabHomeProps {
  isDark: boolean;
  canEdit: boolean;
  institutionId: string;
  institutionName: string;
  workouts: DailyWorkoutLab[];
  templates: WorkoutTemplateLab[];
  exerciseCount: number;
  mediaCount: number;
  disciplines: DisciplineRecord[];
  activeCategories: CategoryDivisionRecord[];
  allCategories: CategoryDivisionRecord[];
  trainingAreas: TrainingAreaRecord[];
  moduleItems: ModuleItem[];
  exercises: TaxonomyBindableLite[];
  plans: TaxonomyBindableLite[];
  plannedSessions: TaxonomyBindableLite[];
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
  onCreateNew: () => void;
  onCreateFromTemplate: (tpl: WorkoutTemplateLab) => void;
  onOpenWorkout: (workoutId: string, startLive?: boolean) => void;
  onDuplicateWorkout: (workout: DailyWorkoutLab) => void;
  onDeleteWorkout: (workout: DailyWorkoutLab) => void;
  onToggleFavoriteWorkout: (workoutId: string) => void;
  onToggleFavoriteTemplate: (templateId: string) => void;
  onDeleteTemplate: (template: WorkoutTemplateLab) => void;
  onOpenExerciseLibrary: () => void;
  onOpenMultimediaCenter: () => void;
  onOpenAiDraftModal: () => void;
  onEnterCategoryExercises?: (
    category: CategoryDivisionRecord,
    context?: { areaId?: string | null; subareaId?: string | null }
  ) => void;
  onOpenBlockExercises?: (blockType: string) => void;
}

export const TrainingLabHome: React.FC<TrainingLabHomeProps> = ({
  isDark,
  canEdit,
  institutionId,
  institutionName,
  workouts,
  templates,
  exerciseCount,
  mediaCount,
  disciplines,
  allCategories,
  trainingAreas,
  moduleItems,
  exercises,
  plans,
  plannedSessions,
  selectedSportId,
  selectedCategoryId,
  selectedAreaId,
  selectedSubareaId,
  onSelectSport,
  onSelectCategory,
  onSelectArea,
  onOpenExternalModule,
  onConfigureAreas,
  onCreateNew,
  onCreateFromTemplate,
  onOpenWorkout,
  onDuplicateWorkout,
  onDeleteWorkout,
  onToggleFavoriteWorkout,
  onToggleFavoriteTemplate,
  onDeleteTemplate,
  onOpenExerciseLibrary,
  onOpenMultimediaCenter,
  onOpenAiDraftModal,
  onEnterCategoryExercises,
  onOpenBlockExercises,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkoutStatus>('all');
  const [sportFilter, setSportFilter] = useState<string>('all');

  const selectedDisciplineObj = useMemo(
    () => (selectedSportId ? disciplines.find((d) => d.id === selectedSportId) || null : null),
    [disciplines, selectedSportId]
  );

  const selectedCategoryObj = useMemo(
    () => (selectedCategoryId ? allCategories.find((c) => c.id === selectedCategoryId) || null : null),
    [allCategories, selectedCategoryId]
  );

  const sortedWorkouts = useMemo(() => {
    const filteredByTax = workouts.filter((w) =>
      doesItemMatchTaxonomyFilter(w, {
        sportId: selectedSportId,
        disciplineName: selectedDisciplineObj?.name || null,
        categoryId: selectedCategoryId,
        areaId: selectedAreaId,
        subareaId: selectedSubareaId,
      })
    );
    return [...filteredByTax].sort((a, b) =>
      (b.updatedAtISO || b.dateISO).localeCompare(a.updatedAtISO || a.dateISO)
    );
  }, [
    workouts,
    selectedSportId,
    selectedDisciplineObj,
    selectedCategoryId,
    selectedAreaId,
    selectedSubareaId,
  ]);

  const sportsOptions = useMemo(() => {
    const s = new Set<string>();
    disciplines.forEach((d) => s.add(d.name));
    sortedWorkouts.forEach((w) => {
      if (w.sport) s.add(w.sport);
    });
    return Array.from(s);
  }, [disciplines, sortedWorkouts]);

  const drafts = useMemo(
    () =>
      sortedWorkouts.filter(
        (w) => w.status === 'Borrador' || w.status === 'En preparación'
      ),
    [sortedWorkouts]
  );

  const scheduledAndPending = useMemo(
    () =>
      sortedWorkouts.filter(
        (w) => w.status === 'Programado' || w.status === 'En ejecución'
      ),
    [sortedWorkouts]
  );

  const completed = useMemo(
    () => sortedWorkouts.filter((w) => w.status === 'Finalizado'),
    [sortedWorkouts]
  );

  const lastUsed = useMemo(
    () =>
      [...sortedWorkouts]
        .filter((w) => Boolean(w.lastUsedAtISO || w.updatedAtISO))
        .slice(0, 6),
    [sortedWorkouts]
  );

  const favoriteTemplates = useMemo(
    () => [...templates].sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite)),
    [templates]
  );

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedWorkouts.filter((w) => {
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;
      if (sportFilter !== 'all' && w.sport !== sportFilter) return false;
      if (!q) return true;
      const canonicalCat = resolveCanonicalCategoryName(
        w.categoryId,
        w.categoryName,
        allCategories
      ).name;
      return (
        w.title.toLowerCase().includes(q) ||
        w.code.toLowerCase().includes(q) ||
        w.sport.toLowerCase().includes(q) ||
        canonicalCat.toLowerCase().includes(q) ||
        w.mainObjective.toLowerCase().includes(q) ||
        w.customTags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sortedWorkouts, search, statusFilter, sportFilter, allCategories]);

  const handleOpenSearchHit = (hit: UnifiedSearchHit) => {
    if (hit.kind === 'workout') {
      onOpenWorkout(hit.id, false);
    } else if (hit.kind === 'exercise') {
      onOpenExternalModule('ejercicios', {
        sportId: hit.sportId,
        categoryId: hit.categoryId,
        areaId: hit.areaId,
      });
    } else if (hit.kind === 'plan') {
      onOpenExternalModule('planificaciones', {
        sportId: hit.sportId,
        categoryId: hit.categoryId,
        areaId: hit.areaId,
      });
    }
  };

  const cardBg = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const subCardBg = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] hover:border-white/[0.16]'
    : 'bg-slate-50/90 border-slate-200/90 hover:border-slate-300';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Compact Lab Command & Quick Tools Strip (avoids duplicating outer TrainingsModule header/KPIs) */}
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${cardBg}`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="font-display font-bold text-[var(--sp-text)]">Laboratorio de Sesiones</span>
          <span className={mutedCls}>
            <strong className="font-mono text-[var(--sp-text)] tabular-nums">{drafts.length}</strong> borradores
          </span>
          <span className={mutedCls}>
            <strong className="font-mono text-sky-400 tabular-nums">{scheduledAndPending.length}</strong> programados
          </span>
          <span className={mutedCls}>
            <strong className="font-mono text-emerald-400 tabular-nums">{completed.length}</strong> realizados
          </span>
          <span className={mutedCls}>
            <strong className="font-mono text-amber-400 tabular-nums">{templates.length}</strong> plantillas
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-500 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {selectedCategoryObj
                ? `Diseñar en ${selectedCategoryObj.name}`
                : 'Diseñar Sesión'}
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={onOpenAiDraftModal}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                isDark
                  ? 'border-white/[0.10] bg-[#0B0E14] text-slate-200 hover:border-rose-500'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-rose-500'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-rose-500" />
              Asistente IA
            </button>
          )}
          <button
            type="button"
            onClick={onOpenExerciseLibrary}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              isDark
                ? 'border-white/[0.10] bg-[#0B0E14] text-slate-300 hover:border-white/[0.20]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <Dumbbell className="h-3.5 w-3.5 text-sky-400" />
            Biblioteca ({exerciseCount})
          </button>
          <button
            type="button"
            onClick={onOpenMultimediaCenter}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              isDark
                ? 'border-white/[0.10] bg-[#0B0E14] text-slate-300 hover:border-white/[0.20]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <Film className="h-3.5 w-3.5 text-emerald-400" />
            Multimedia ({mediaCount})
          </button>
        </div>
      </div>

      {/* CENTRALIZED CATEGORY & TRAINING AREAS NAVIGATOR */}
      <UnifiedHierarchyNavigator
        institutionId={institutionId}
        institutionName={institutionName}
        moduleLabel="Training Lab & Entrenamientos"
        disciplines={disciplines}
        categories={allCategories}
        areas={trainingAreas}
        moduleItems={moduleItems}
        exercises={exercises}
        workouts={workouts}
        plans={plans}
        plannedSessions={plannedSessions}
        selectedSportId={selectedSportId}
        selectedCategoryId={selectedCategoryId}
        selectedAreaId={selectedAreaId}
        selectedSubareaId={selectedSubareaId}
        onSelectSport={onSelectSport}
        onSelectCategory={onSelectCategory}
        onSelectArea={onSelectArea}
        primaryCtaLabel={
          canEdit
            ? selectedCategoryObj
              ? `Diseñar entrenamiento en ${selectedCategoryObj.name}`
              : 'Diseñar nuevo entrenamiento'
            : undefined
        }
        onPrimaryCta={canEdit ? () => onCreateNew() : undefined}
        onOpenExternalModule={onOpenExternalModule}
        onConfigureAreas={onConfigureAreas}
        onOpenContentHit={handleOpenSearchHit}
        onEnterCategoryExercises={onEnterCategoryExercises}
        collapsible
        defaultExpanded
      />

      {onOpenBlockExercises && (
        <div className={`rounded-2xl border p-4 space-y-3.5 ${cardBg}`}>
          <CrimsonSectionBanner
            title="Categorías de Ejercicios para Training Lab"
            subtitle="Selecciona un bloque técnico para abrir su ventana completa y sumar ejercicios a la sesión"
            icon={<Dumbbell className="h-4 w-4 text-white" />}
            helpId="entrenamientos.bloques_lab"
            rightSlot={
              <button
                type="button"
                onClick={() => onOpenBlockExercises('Todos')}
                className="rounded-lg bg-black/35 border border-white/25 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-black/55 cursor-pointer whitespace-nowrap shrink-0"
              >
                Ver Todos ({exerciseCount})
              </button>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {EXERCISE_BLOCK_TYPES.map((blk, idx) => {
              const count = exercises.filter(
                (ex) => (ex as { blockType?: string }).blockType === blk
              ).length;
              const visual = resolveSportCardVisual(blk, undefined, idx);
              return (
                <NeonArenaCard
                  key={blk}
                  compact
                  title={blk}
                  subtitle={`${count} ejercicios disponibles para campo`}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={() => onOpenBlockExercises(blk)}
                  topLeftSlot={
                    <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 font-mono text-[10px] font-bold text-white tabular-nums">
                      {count} fichas
                    </span>
                  }
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Drafts + Scheduled Quick Lanes */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Continuar Borrador */}
        <section className={`rounded-2xl border overflow-hidden lg:col-span-6 ${cardBg}`}>
          <div
            className={`flex items-center justify-between gap-2 px-5 py-4 border-b ${
              isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
            }`}
          >
            <div>
              <h3 className="font-display flex items-center gap-2 text-sm font-bold">
                <Edit3 className="h-4 w-4 text-amber-400" />
                Entrenamientos en Borrador
              </h3>
              <p className={`text-xs ${mutedCls}`}>
                Autoguardado continuo en borrador o preparación técnica
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={onCreateNew}
                className="text-xs font-bold text-rose-500 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Nuevo borrador
              </button>
            )}
          </div>

          {drafts.length === 0 ? (
            <div className={`p-8 text-center text-xs ${mutedCls}`}>
              No hay borradores pendientes. Presiona <strong>Diseñar Sesión</strong> para iniciar uno.
            </div>
          ) : (
            <div className={`divide-y ${isDark ? 'divide-white/[0.08]' : 'divide-slate-200/80'}`}>
              {drafts.slice(0, 4).map((w) => (
                <div
                  key={w.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-rose-500/[0.04] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-bold text-rose-500 tabular-nums">
                      {w.code} · {w.status} · v{w.version}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold">
                      {w.title || 'Sesión sin título (en diseño)'}
                    </p>
                    <p className={`mt-0.5 truncate text-xs ${mutedCls}`}>
                      {w.sport} · {resolveCanonicalCategoryName(w.categoryId, w.categoryName, allCategories).name}
                      {resolveCanonicalCategoryName(w.categoryId, w.categoryName, allCategories).isArchived ? ' (Archivada)' : ''} ·{' '}
                      {w.blocks.length} bloques · {w.exercises.length} ejercicios · {w.estimatedDurationMin} min
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenWorkout(w.id, false)}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500 cursor-pointer"
                    >
                      {canEdit ? 'Continuar' : 'Ver'}
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDuplicateWorkout(w)}
                        title="Duplicar entrenamiento"
                        className={`rounded-lg border p-1.5 cursor-pointer ${isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'}`}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteWorkout(w)}
                        title="Eliminar borrador"
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Programados & Pendientes */}
        <section className={`rounded-2xl border overflow-hidden lg:col-span-6 ${cardBg}`}>
          <div
            className={`flex items-center justify-between gap-2 px-5 py-4 border-b ${
              isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
            }`}
          >
            <div>
              <h3 className="font-display flex items-center gap-2 text-sm font-bold">
                <Calendar className="h-4 w-4 text-sky-400" />
                Programados y Pendientes de Campo
              </h3>
              <p className={`text-xs ${mutedCls}`}>
                Listos para lanzar en Modo Entrenamiento Vivo o editar parámetros
              </p>
            </div>
          </div>

          {scheduledAndPending.length === 0 ? (
            <div className={`p-8 text-center text-xs ${mutedCls}`}>
              No hay sesiones programadas actualmente.
            </div>
          ) : (
            <div className={`divide-y ${isDark ? 'divide-white/[0.08]' : 'divide-slate-200/80'}`}>
              {scheduledAndPending.slice(0, 4).map((w) => (
                <div
                  key={w.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-rose-500/[0.04] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-bold text-sky-400 tabular-nums">
                      {w.dateISO} · {w.startTime}-{w.endTime} · {w.mdTag} · {w.status}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold">{w.title}</p>
                    <p className={`mt-0.5 truncate text-xs ${mutedCls}`}>
                      {resolveCanonicalCategoryName(w.categoryId, w.categoryName, allCategories).name} · {w.venue} · RPE {w.targetRpe}/10 · {w.exercises.length} ejercicios
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenWorkout(w.id, true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Modo Vivo
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenWorkout(w.id, false)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'}`}
                    >
                      Abrir Lab
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Favorite Templates & Last Used */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className={`rounded-2xl border p-5 lg:col-span-7 ${cardBg}`}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display flex items-center gap-2 text-sm font-bold">
                <BookmarkPlus className="h-4 w-4 text-rose-500" />
                Plantillas Favoritas y Estructuras Reutilizables
              </h3>
              <p className={`text-xs ${mutedCls}`}>
                Crea una sesión nueva al instante a partir de plantillas personales o institucionales
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {favoriteTemplates.slice(0, 6).map((tpl, idx) => {
              const visual = resolveSportCardVisual(`${tpl.sport} ${tpl.name}`, undefined, idx);
              return (
                <NeonArenaCard
                  key={tpl.id}
                  compact
                  title={tpl.name}
                  eyebrow={`${tpl.scope === 'personal' ? 'Personal' : 'Institucional'} · ${tpl.sport}`}
                  subtitle={tpl.description}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={canEdit ? () => onCreateFromTemplate(tpl) : undefined}
                  showArrowButton={canEdit}
                  topRightSlot={
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavoriteTemplate(tpl.id);
                        }}
                        className={`p-1.5 rounded-lg bg-black/50 hover:bg-black/75 border border-white/15 cursor-pointer ${
                          tpl.isFavorite ? 'text-amber-400' : 'text-slate-200'
                        }`}
                        title="Favorita"
                      >
                        <Star className={`h-3.5 w-3.5 ${tpl.isFavorite ? 'fill-amber-400' : ''}`} />
                      </button>
                      {canEdit && tpl.scope === 'personal' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTemplate(tpl);
                          }}
                          className="p-1.5 rounded-lg bg-black/50 hover:bg-rose-600 border border-white/15 text-rose-300 hover:text-white cursor-pointer"
                          title="Eliminar plantilla"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  }
                  metrics={[
                    { label: 'Bloques', value: tpl.blocks.length },
                    { label: 'Duración', value: `${tpl.estimatedDurationMin}m` },
                    { label: 'RPE', value: `${tpl.targetRpe}/10`, highlight: true },
                  ]}
                  footerSlot={
                    canEdit ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCreateFromTemplate(tpl);
                        }}
                        className="flex w-full items-center justify-center gap-1.5 border-t border-[var(--sp-border)] py-2.5 text-xs font-bold text-rose-500 transition hover:bg-rose-600 hover:text-white cursor-pointer"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        Crear Sesión desde Plantilla
                      </button>
                    ) : undefined
                  }
                />
              );
            })}
          </div>
        </section>

        {/* Últimos Entrenamientos Utilizados & Realizados */}
        <section className={`rounded-2xl border overflow-hidden lg:col-span-5 ${cardBg}`}>
          <div
            className={`px-5 py-4 border-b ${
              isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
            }`}
          >
            <h3 className="font-display flex items-center gap-2 text-sm font-bold">
              <Clock className="h-4 w-4 text-emerald-400" />
              Últimos Utilizados y Realizados
            </h3>
            <p className={`text-xs ${mutedCls}`}>
              Historial rápido para reabrir, auditar cumplimiento o clonar
            </p>
          </div>
          <div className={`divide-y ${isDark ? 'divide-white/[0.08]' : 'divide-slate-200/80'}`}>
            {lastUsed.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 px-5 py-3 transition-colors hover:bg-rose-500/[0.04]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-rose-500">{w.code}</span>
                    <span className={`font-mono text-[10px] tabular-nums ${mutedCls}`}>{w.dateISO}</span>
                    {w.status === 'Finalizado' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs font-bold">{w.title || 'Sesión'}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenWorkout(w.id, false)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'}`}
                  >
                    Abrir
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onDuplicateWorkout(w)}
                      title="Clonar"
                      className={`rounded-lg border p-1 cursor-pointer ${isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'}`}
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Full Searchable Catalog of All Workouts (Recents, Programados, Realizados, Pendientes) */}
      <section className={`rounded-2xl border p-5 ${cardBg}`}>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display flex items-center gap-2 text-sm font-bold">
              <FileSpreadsheet className="h-4 w-4 text-rose-500" />
              Directorio Completo de Entrenamientos Diarios
            </h3>
            <p className={`text-xs ${mutedCls}`}>
              Incluye sesiones diseñadas en Training Lab y sesiones sincronizadas desde Planificaciones
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px]">
              <Search className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${mutedCls}`} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar título, código, deporte..."
                className={`${inputCls} w-full pl-8`}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | WorkoutStatus)}
              className={inputCls}
            >
              <option value="all">Todos los estados</option>
              {WORKOUT_STATUS_LIST.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              className={inputCls}
            >
              <option value="all">Todos deportes</option>
              {sportsOptions.map((sp) => (
                <option key={sp} value={sp}>{sp}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredCatalog.length === 0 ? (
          <p className={`py-8 text-center text-xs ${mutedCls}`}>
            No se encontraron entrenamientos con los filtros seleccionados.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {filteredCatalog.map((w, idx) => {
              const catInfo = resolveCanonicalCategoryName(w.categoryId, w.categoryName, allCategories);
              const visual = resolveSportCardVisual(`${w.sport} ${w.title}`, undefined, idx);
              return (
                <NeonArenaCard
                  key={w.id}
                  title={w.title || 'Sesión sin título'}
                  eyebrow={`${w.sport} · ${catInfo.name}${catInfo.isArchived ? ' (Archivada)' : ''}`}
                  subtitle={w.mainObjective || w.venue}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={() => onOpenWorkout(w.id, false)}
                  topLeftSlot={
                    <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 font-mono text-[10px] font-bold text-white tabular-nums">
                      {w.code} · {w.status} · {w.mdTag}
                    </span>
                  }
                  topRightSlot={
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavoriteWorkout(w.id);
                      }}
                      className={`p-1.5 rounded-lg bg-black/50 hover:bg-black/75 border border-white/15 cursor-pointer ${
                        w.isFavorite ? 'text-amber-400' : 'text-slate-200'
                      }`}
                      title="Marcar entrenamiento favorito"
                    >
                      <Star className={`h-3.5 w-3.5 ${w.isFavorite ? 'fill-amber-400' : ''}`} />
                    </button>
                  }
                  metrics={[
                    { label: 'Duración', value: `${w.estimatedDurationMin}m` },
                    { label: 'Bloques', value: w.blocks.length },
                    { label: 'Ejerc.', value: w.exercises.length },
                    { label: 'RPE', value: `${w.targetRpe}/10`, highlight: true },
                  ]}
                  footerSlot={
                    <div
                      className="flex items-center gap-2 border-t border-[var(--sp-border)] px-3.5 py-2.5 bg-[var(--sp-surface-2)] dark:bg-[#0B0F18]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenWorkout(w.id, false)}
                        className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500 cursor-pointer"
                      >
                        {canEdit ? 'Editar en Lab' : 'Ver Sesión'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenWorkout(w.id, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1.5 text-xs font-bold text-emerald-500 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white cursor-pointer"
                      >
                        <Play className="h-3 w-3" />
                        Vivo
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDuplicateWorkout(w)}
                          title="Duplicar"
                          className={`rounded-lg border p-1.5 cursor-pointer ${isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'}`}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeleteWorkout(w)}
                          title="Eliminar"
                          className="rounded-lg border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
