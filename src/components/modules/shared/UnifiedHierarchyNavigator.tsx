import { setCloudLocalItem } from '../../../lib/cloudLocalWrite';
import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Dumbbell,
  FolderKanban,
  HeartPulse,
  LayoutGrid,
  List,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  TaxonomyBindableLite,
  TrainingAreaRecord,
  TrainingSubareaRecord,
  computeAreaMetrics,
  computeCategoryMetrics,
  getAreasForCategory,
  getEffectiveArchiveStatus,
  runTaxonomyIntegrityAudit,
} from '../../../lib/categoriesUtils';
import { doesExerciseMatchDisciplineName } from '../../../lib/categoryExerciseResolver';
import { ModuleItem } from '../../../types/sportpro';
import { CrimsonSectionBanner, NeonArenaCard, resolveSportCardVisual } from './NeonArenaCard';

export interface UnifiedSearchHit {
  id: string;
  kind: 'discipline' | 'category' | 'area' | 'subarea' | 'exercise' | 'workout' | 'plan';
  title: string;
  subtitle: string;
  sportId?: string;
  categoryId?: string;
  areaId?: string;
  subareaId?: string;
}

interface UnifiedHierarchyNavigatorProps {
  institutionId: string;
  institutionName: string;
  moduleLabel: string;
  disciplines: DisciplineRecord[];
  categories: CategoryDivisionRecord[];
  areas: TrainingAreaRecord[];
  moduleItems: ModuleItem[];
  exercises?: TaxonomyBindableLite[];
  workouts?: TaxonomyBindableLite[];
  plans?: TaxonomyBindableLite[];
  plannedSessions?: TaxonomyBindableLite[];
  selectedSportId: string | null;
  selectedCategoryId: string | null;
  selectedAreaId: string | null;
  selectedSubareaId: string | null;
  onSelectSport: (sportId: string | null) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onSelectArea: (areaId: string | null, subareaId?: string | null) => void;
  onEnterCategoryExercises?: (
    category: CategoryDivisionRecord,
    context?: { areaId?: string | null; subareaId?: string | null }
  ) => void;
  primaryCtaLabel?: string;
  onPrimaryCta?: (context: {
    sportId: string | null;
    categoryId: string | null;
    areaId: string | null;
    subareaId: string | null;
  }) => void;
  onOpenExternalModule?: (
    targetModuleId: 'categorias' | 'ejercicios' | 'entrenamientos' | 'planificaciones',
    context: {
      sportId?: string;
      categoryId?: string;
      areaId?: string;
      subareaId?: string;
      action?: 'open_category' | 'open_category_exercises' | 'open_integrity' | 'create_exercise' | 'create_workout' | 'create_plan';
    }
  ) => void;
  onConfigureAreas?: (categoryId: string) => void;
  onOpenContentHit?: (hit: UnifiedSearchHit) => void;
  integrityIssueCount?: number;
  onOpenIntegrityAudit?: () => void;
  compactMode?: boolean;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

function renderAreaIcon(iconKey?: string, color?: string) {
  const cls = 'w-4 h-4 shrink-0';
  const style = color ? { color } : undefined;
  switch (iconKey) {
    case 'dumbbell':
      return <Dumbbell className={cls} style={style} />;
    case 'target':
      return <Target className={cls} style={style} />;
    case 'compass':
      return <Compass className={cls} style={style} />;
    case 'shield':
      return <ShieldCheck className={cls} style={style} />;
    case 'heart':
      return <HeartPulse className={cls} style={style} />;
    case 'clipboard':
      return <ClipboardCheck className={cls} style={style} />;
    case 'video':
      return <Video className={cls} style={style} />;
    case 'zap':
      return <Zap className={cls} style={style} />;
    default:
      return <Activity className={cls} style={style} />;
  }
}

export const UnifiedHierarchyNavigator: React.FC<UnifiedHierarchyNavigatorProps> = ({
  institutionId,
  institutionName,
  moduleLabel,
  disciplines,
  categories,
  areas,
  moduleItems,
  exercises = [],
  workouts = [],
  plans = [],
  plannedSessions = [],
  selectedSportId,
  selectedCategoryId,
  selectedAreaId,
  selectedSubareaId,
  onSelectSport,
  onSelectCategory,
  onSelectArea,
  onEnterCategoryExercises,
  primaryCtaLabel,
  onPrimaryCta,
  onOpenExternalModule,
  onConfigureAreas,
  onOpenContentHit,
  integrityIssueCount,
  onOpenIntegrityAudit,
  compactMode = false,
  collapsible = false,
  defaultExpanded = true,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const effectiveIntegrityIssueCount = useMemo(() => {
    if (typeof integrityIssueCount === 'number') return integrityIssueCount;
    return runTaxonomyIntegrityAudit({
      disciplines,
      categories,
      areas,
      exercises,
      workouts,
      plans,
      plannedSessions,
      macrocycles: [],
    }).issues.length;
  }, [integrityIssueCount, disciplines, categories, areas, exercises, workouts, plans, plannedSessions]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewStyle, setViewStyle] = useState<'cards' | 'list'>('cards');
  const [archiveFilter, setArchiveFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [sortBy, setSortBy] = useState<'name' | 'content' | 'athletes'>('name');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`sportpro_fav_cats_${institutionId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        setCloudLocalItem(`sportpro_fav_cats_${institutionId}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const selectedDiscipline = useMemo(
    () => disciplines.find((d) => d.id === selectedSportId) || null,
    [disciplines, selectedSportId]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  const effectiveDiscipline = useMemo(
    () =>
      selectedDiscipline ||
      (selectedCategory
        ? disciplines.find((d) => d.id === selectedCategory.disciplineId) || null
        : null),
    [selectedDiscipline, selectedCategory, disciplines]
  );

  const selectedArea = useMemo(
    () => areas.find((a) => a.id === selectedAreaId) || null,
    [areas, selectedAreaId]
  );

  const selectedSubarea: TrainingSubareaRecord | null = useMemo(
    () => selectedArea?.subareas.find((s) => s.id === selectedSubareaId) || null,
    [selectedArea, selectedSubareaId]
  );

  const metricsByCategoryId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeCategoryMetrics> & { availableExercisesCount: number }>();
    categories.forEach((cat) => {
      const disc = disciplines.find((d) => d.id === cat.disciplineId) || null;
      const base = computeCategoryMetrics({
        category: cat,
        discipline: disc,
        areas,
        moduleItems,
        institutionId,
        exercises,
        workouts,
        plans,
        plannedSessions,
      });
      const compatibleCount = exercises.filter((ex) => {
        if (ex.categoryId === cat.id || (ex.categoryIds || []).includes(cat.id)) return true;
        if (ex.categoryBindings?.some((b) => b.categoryId === cat.id)) return true;
        return doesExerciseMatchDisciplineName(ex.discipline, disc?.name);
      }).length;
      map.set(cat.id, {
        ...base,
        availableExercisesCount: Math.max(base.exercisesCount, compatibleCount),
      });
    });
    return map;
  }, [categories, disciplines, areas, moduleItems, institutionId, exercises, workouts, plans, plannedSessions]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .filter((c) => {
        const arch = getEffectiveArchiveStatus(c);
        if (archiveFilter === 'active' && arch !== 'active') return false;
        if (archiveFilter === 'archived' && arch !== 'archived') return false;
        if (selectedSportId && c.disciplineId !== selectedSportId) return false;
        if (onlyFavorites && !favoriteIds.includes(c.id) && !c.isFavorite) return false;
        if (q) {
          const discName = disciplines.find((d) => d.id === c.disciplineId)?.name || '';
          const blob = `${c.name} ${c.code} ${c.birthYear || ''} ${c.division || ''} ${c.headCoach} ${c.fitnessCoach} ${c.venue} ${discName}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const favA = favoriteIds.includes(a.id) || a.isFavorite ? 1 : 0;
        const favB = favoriteIds.includes(b.id) || b.isFavorite ? 1 : 0;
        if (favA !== favB) return favB - favA;
        if (sortBy === 'content') {
          const mA = metricsByCategoryId.get(a.id);
          const mB = metricsByCategoryId.get(b.id);
          const totA = (mA?.exercisesCount || 0) + (mA?.workoutsCount || 0) + (mA?.plansCount || 0);
          const totB = (mB?.exercisesCount || 0) + (mB?.workoutsCount || 0) + (mB?.plansCount || 0);
          return totB - totA;
        }
        if (sortBy === 'athletes') {
          const mA = metricsByCategoryId.get(a.id)?.athletesCount || 0;
          const mB = metricsByCategoryId.get(b.id)?.athletesCount || 0;
          return mB - mA;
        }
        return a.name.localeCompare(b.name, 'es');
      });
  }, [categories, archiveFilter, selectedSportId, onlyFavorites, favoriteIds, searchQuery, disciplines, sortBy, metricsByCategoryId]);

  const categoryAreas = useMemo(() => {
    if (!selectedCategory && !effectiveDiscipline) return [];
    return getAreasForCategory(areas, selectedCategory, effectiveDiscipline);
  }, [areas, selectedCategory, effectiveDiscipline]);

  // Global cross-module search hits
  const searchHits = useMemo<UnifiedSearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: UnifiedSearchHit[] = [];

    disciplines.forEach((d) => {
      if (`${d.name} ${d.code} ${d.coordinator}`.toLowerCase().includes(q)) {
        hits.push({
          id: d.id,
          kind: 'discipline',
          title: d.name,
          subtitle: `Disciplina · ${d.coordinator}`,
          sportId: d.id,
        });
      }
    });

    categories.forEach((c) => {
      const disc = disciplines.find((d) => d.id === c.disciplineId);
      if (`${c.name} ${c.code} ${c.birthYear || ''} ${c.division || ''} ${c.headCoach}`.toLowerCase().includes(q)) {
        hits.push({
          id: c.id,
          kind: 'category',
          title: c.name,
          subtitle: `${disc?.name || 'Disciplina'} · ${c.headCoach}${getEffectiveArchiveStatus(c) === 'archived' ? ' (Archivada)' : ''}`,
          sportId: c.disciplineId,
          categoryId: c.id,
        });
      }
    });

    areas.forEach((a) => {
      if (`${a.name} ${a.code} ${a.description}`.toLowerCase().includes(q)) {
        hits.push({
          id: a.id,
          kind: 'area',
          title: a.name,
          subtitle: `Área de entrenamiento · ${a.subareas.length} subáreas`,
          sportId: a.sportId || undefined,
          categoryId: a.categoryId || undefined,
          areaId: a.id,
        });
      }
      a.subareas.forEach((sub) => {
        if (sub.name.toLowerCase().includes(q)) {
          hits.push({
            id: sub.id,
            kind: 'subarea',
            title: sub.name,
            subtitle: `Subárea de ${a.name}`,
            sportId: a.sportId || undefined,
            categoryId: a.categoryId || undefined,
            areaId: a.id,
            subareaId: sub.id,
          });
        }
      });
    });

    exercises.forEach((ex) => {
      const title = ex.name || ex.title || '';
      if (title.toLowerCase().includes(q)) {
        hits.push({
          id: ex.id,
          kind: 'exercise',
          title,
          subtitle: `Ejercicio · ${ex.discipline || 'Biblioteca'}`,
          sportId: ex.sportId,
          categoryId: ex.categoryId,
          areaId: ex.areaId,
          subareaId: ex.subareaId,
        });
      }
    });

    workouts.forEach((w) => {
      const title = w.title || w.name || '';
      if (title.toLowerCase().includes(q)) {
        hits.push({
          id: w.id,
          kind: 'workout',
          title,
          subtitle: `Entrenamiento · ${w.categoryName || w.sport || 'Training Lab'}`,
          sportId: w.sportId,
          categoryId: w.categoryId,
          areaId: w.areaId,
          subareaId: w.subareaId,
        });
      }
    });

    plans.forEach((p) => {
      const title = p.name || p.title || '';
      if (title.toLowerCase().includes(q)) {
        hits.push({
          id: p.id,
          kind: 'plan',
          title,
          subtitle: `Planificación · ${p.categoryName || p.sport || 'Planificador'}`,
          sportId: p.sportId,
          categoryId: p.categoryId,
          areaId: p.areaId,
          subareaId: p.subareaId,
        });
      }
    });

    return hits.slice(0, 12);
  }, [searchQuery, disciplines, categories, areas, exercises, workouts, plans]);

  return (
    <div className="sp-card p-4 space-y-4">
      <CrimsonSectionBanner
        title={
          selectedCategory
            ? `${selectedCategory.name} · Áreas de Entrenamiento`
            : effectiveDiscipline
            ? `${moduleLabel} · ${effectiveDiscipline.name}`
            : moduleLabel
        }
        subtitle={
          selectedCategory
            ? `${effectiveDiscipline?.name || 'Disciplina'} · Selecciona un área técnica o navega directo a ejercicios, sesiones o planes`
            : 'Selecciona una disciplina o tarjeta de categoría para explorar sus áreas y contenidos'
        }
        icon={<Compass className="w-4 h-4 text-white" />}
        helpId={
          moduleLabel.toLowerCase().includes('ejercicio')
            ? 'ejercicios.explorador_areas'
            : moduleLabel.toLowerCase().includes('planific')
            ? 'planificaciones.explorador_areas'
            : 'entrenamientos.explorador_areas'
        }
        rightSlot={
          <span className="px-2.5 py-1 rounded-lg bg-black/30 border border-white/20 font-mono text-[11px] font-bold text-white tabular-nums">
            {selectedCategory ? `${categoryAreas.length} áreas` : `${filteredCategories.length} categorías`}
          </span>
        }
      />
      {effectiveIntegrityIssueCount > 0 && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.06] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium">
              Se detectaron <strong className="font-mono tabular-nums">{effectiveIntegrityIssueCount}</strong> inconsistencia(s) de sincronización entre categorías y módulos.
            </span>
          </div>
          {onOpenIntegrityAudit ? (
            <button
              type="button"
              onClick={onOpenIntegrityAudit}
              className="px-2.5 py-1 rounded-lg border border-amber-500/40 text-amber-300 font-semibold hover:bg-amber-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Revisar y Reparar
            </button>
          ) : onOpenExternalModule ? (
            <button
              type="button"
              onClick={() =>
                onOpenExternalModule('categorias', {
                  sportId: selectedSportId || undefined,
                  categoryId: selectedCategoryId || undefined,
                  action: 'open_integrity',
                })
              }
              className="px-2.5 py-1 rounded-lg border border-amber-500/40 text-amber-300 font-semibold hover:bg-amber-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Abrir Auditoría
            </button>
          ) : null}
        </div>
      )}

      {/* Breadcrumb Bar + Global Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[var(--sp-border)]">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => {
              onSelectSport(null);
              onSelectCategory(null);
              onSelectArea(null, null);
            }}
            className="font-semibold text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] transition-colors"
          >
            {institutionName}
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[var(--sp-text-soft)]" />
          <button
            type="button"
            onClick={() => {
              onSelectSport(null);
              onSelectCategory(null);
              onSelectArea(null, null);
            }}
            className={`font-semibold transition-colors ${
              !effectiveDiscipline && !selectedCategory
                ? 'text-rose-500'
                : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
            }`}
          >
            {moduleLabel}
          </button>

          {effectiveDiscipline && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--sp-text-soft)]" />
              <button
                type="button"
                onClick={() => {
                  onSelectSport(effectiveDiscipline.id);
                  onSelectCategory(null);
                  onSelectArea(null, null);
                }}
                className={`font-semibold transition-colors ${
                  !selectedCategory
                    ? 'text-rose-500'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                }`}
              >
                {effectiveDiscipline.name}
              </button>
            </>
          )}

          {selectedCategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--sp-text-soft)]" />
              <button
                type="button"
                onClick={() => {
                  onSelectArea(null, null);
                }}
                className={`font-semibold transition-colors ${
                  !selectedArea
                    ? 'text-rose-500'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                }`}
              >
                {selectedCategory.name}
              </button>
            </>
          )}

          {selectedArea && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--sp-text-soft)]" />
              <button
                type="button"
                onClick={() => onSelectArea(selectedArea.id, null)}
                className={`font-semibold transition-colors ${
                  !selectedSubarea
                    ? 'text-rose-500'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                }`}
              >
                {selectedArea.name}
              </button>
            </>
          )}

          {selectedSubarea && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--sp-text-soft)]" />
              <span className="font-semibold text-rose-500">{selectedSubarea.name}</span>
            </>
          )}
        </div>

        {/* Search Input + Quick Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-[var(--sp-text-soft)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (collapsible && e.target.value.trim()) setExpanded(true);
              }}
              placeholder="Buscar disciplina, categoría, área, ejercicio..."
              className="sp-input w-full pl-8 pr-7 py-1.5 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--sp-text-soft)] hover:text-[var(--sp-text)]"
                title="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Instant Search Dropdown */}
            {searchHits.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] shadow-2xl overflow-hidden max-h-72 overflow-y-auto">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--sp-text-soft)] border-b border-[var(--sp-border)]">
                  Navegación Global ({searchHits.length})
                </div>
                {searchHits.map((hit) => (
                  <button
                    key={`${hit.kind}_${hit.id}`}
                    type="button"
                    onClick={() => {
                      if (hit.sportId) onSelectSport(hit.sportId);
                      if (hit.categoryId) onSelectCategory(hit.categoryId);
                      if (hit.areaId) {
                        onSelectArea(hit.areaId, hit.subareaId || null);
                        if ((hit.kind === 'area' || hit.kind === 'subarea') && hit.categoryId && onEnterCategoryExercises) {
                          const catObj = categories.find((c) => c.id === hit.categoryId);
                          if (catObj) {
                            onEnterCategoryExercises(catObj, {
                              areaId: hit.areaId,
                              subareaId: hit.subareaId || null,
                            });
                          }
                        }
                      } else if (hit.kind === 'category') {
                        onSelectArea(null, null);
                      }
                      onOpenContentHit?.(hit);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 hover:bg-[var(--sp-surface)] transition-colors border-b border-[var(--sp-border)]/50 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--sp-text)] truncate">{hit.title}</p>
                      <p className="text-[11px] text-[var(--sp-text-muted)] truncate">{hit.subtitle}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--sp-surface)] text-[var(--sp-text-muted)] shrink-0">
                      {hit.kind === 'discipline'
                        ? 'Disciplina'
                        : hit.kind === 'category'
                        ? 'Categoría'
                        : hit.kind === 'area'
                        ? 'Área'
                        : hit.kind === 'subarea'
                        ? 'Subárea'
                        : hit.kind === 'exercise'
                        ? 'Ejercicio'
                        : hit.kind === 'workout'
                        ? 'Lab'
                        : 'Plan'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              onlyFavorites
                ? 'border-amber-400/50 bg-amber-500/10 text-amber-400'
                : 'border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-400' : ''}`} />
            Favoritas
          </button>

          <select
            value={archiveFilter}
            onChange={(e) => setArchiveFilter(e.target.value as 'active' | 'archived' | 'all')}
            className="sp-input py-1.5 px-2.5 text-xs"
            aria-label="Estado de categorías"
          >
            <option value="active">Activas</option>
            <option value="archived">Archivadas</option>
            <option value="all">Todas</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'content' | 'athletes')}
            className="sp-input py-1.5 px-2.5 text-xs"
            aria-label="Ordenar categorías"
          >
            <option value="name">Orden alfabético</option>
            <option value="content">Más contenido</option>
            <option value="athletes">Más deportistas</option>
          </select>

          <div className="inline-flex rounded-lg border border-[var(--sp-border)] overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => setViewStyle('cards')}
              className={`p-1.5 ${viewStyle === 'cards' ? 'bg-rose-500 text-white' : 'text-[var(--sp-text-muted)]'}`}
              title="Vista tarjetas"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewStyle('list')}
              className={`p-1.5 ${viewStyle === 'list' ? 'bg-rose-500 text-white' : 'text-[var(--sp-text-muted)]'}`}
              title="Vista lista"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          {collapsible && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--sp-border)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-[var(--sp-text)] hover:border-rose-500 transition-colors cursor-pointer"
            >
              <span>{expanded ? 'Contraer' : `Explorar (${filteredCategories.length})`}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
          )}
        </div>
      </div>

      {/* Discipline Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            onSelectSport(null);
            onSelectCategory(null);
            onSelectArea(null, null);
          }}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
            !selectedSportId
              ? 'bg-rose-500 text-white border-rose-500'
              : 'border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
          }`}
        >
          Todas las disciplinas ({disciplines.length})
        </button>
        {disciplines.map((disc) => {
          const isSelected = selectedSportId === disc.id;
          const catCount = categories.filter(
            (c) => c.disciplineId === disc.id && getEffectiveArchiveStatus(c) === 'active'
          ).length;
          return (
            <button
              key={disc.id}
              type="button"
              onClick={() => {
                onSelectSport(isSelected ? null : disc.id);
                if (!isSelected && selectedCategory && selectedCategory.disciplineId !== disc.id) {
                  onSelectCategory(null);
                  onSelectArea(null, null);
                }
                if (collapsible && !expanded) setExpanded(true);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                isSelected
                  ? 'border-rose-500 bg-rose-500/12 text-[var(--sp-text)]'
                  : 'border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: disc.color || '#C83246' }}
              />
              <span>{disc.name}</span>
              <span className="text-[11px] opacity-75 tabular-nums">· {catCount}</span>
            </button>
          );
        })}
      </div>

      {/* Category Grid OR Selected Category Areas View */}
      {(!collapsible || expanded || Boolean(selectedCategory)) && (!selectedCategory ? (
        filteredCategories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--sp-border)] p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[var(--sp-text)]">
              No hay categorías registradas con este filtro.
            </p>
            <p className="text-xs text-[var(--sp-text-muted)]">
              Crea nuevas categorías en «Categorías por Disciplina» y aparecerán aquí automáticamente.
            </p>
            {onOpenExternalModule && (
              <button
                type="button"
                onClick={() => onOpenExternalModule('categorias', { sportId: selectedSportId || undefined })}
                className="mt-2 px-3.5 py-2 rounded-lg bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <FolderKanban className="w-3.5 h-3.5" />
                Ir a Categorías por Disciplina
              </button>
            )}
          </div>
        ) : viewStyle === 'cards' ? (
          <div className={`grid gap-3.5 ${compactMode ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'}`}>
            {filteredCategories.map((cat, idx) => {
              const disc = disciplines.find((d) => d.id === cat.disciplineId);
              const metrics = metricsByCategoryId.get(cat.id);
              const isArchived = getEffectiveArchiveStatus(cat) === 'archived';
              const isFav = favoriteIds.includes(cat.id) || Boolean(cat.isFavorite);
              const visual = resolveSportCardVisual(
                `${disc?.name || ''} ${cat.name}`,
                cat.color || disc?.color,
                idx
              );
              const accent = isArchived ? '#C68A32' : visual.accentHex;
              const imgSrc = cat.imageUrl || visual.imageUrl;

              return (
                <NeonArenaCard
                  key={cat.id}
                  title={cat.name}
                  eyebrow={`${disc?.name || 'Disciplina'}${cat.birthYear ? ` · Camada ${cat.birthYear}` : cat.division ? ` · ${cat.division}` : ''}`}
                  subtitle={`${cat.headCoach} · ${cat.venue}`}
                  imageUrl={imgSrc}
                  accentColor={accent}
                  selected={false}
                  onClick={() => {
                    onSelectSport(cat.disciplineId);
                    onSelectCategory(cat.id);
                    onSelectArea(null, null);
                  }}
                  className={isArchived ? 'opacity-85' : ''}
                  topLeftSlot={
                    <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 font-mono text-[10px] font-bold text-white backdrop-blur-xs">
                      {cat.code.slice(0, 6)}
                    </span>
                  }
                  topRightSlot={
                    <div className="flex items-center gap-1">
                      {isArchived && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-amber-300 font-mono text-[10px] font-semibold inline-flex items-center gap-1">
                          <Archive className="w-2.5 h-2.5" /> Arch.
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(cat.id, e)}
                        className="p-1.5 rounded-lg bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 shrink-0 cursor-pointer"
                        title="Marcar favorita"
                      >
                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                    </div>
                  }
                  metrics={[
                    { label: 'Deportistas', value: metrics?.athletesCount ?? 0 },
                    { label: 'Ejercicios', value: metrics?.availableExercisesCount ?? metrics?.exercisesCount ?? 0, highlight: true },
                    { label: 'Entrenos', value: metrics?.workoutsCount ?? 0 },
                    { label: 'Planes', value: metrics?.plansCount ?? 0 },
                  ]}
                />
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] divide-y divide-[var(--sp-border)] overflow-hidden">
            {filteredCategories.map((cat) => {
              const disc = disciplines.find((d) => d.id === cat.disciplineId);
              const metrics = metricsByCategoryId.get(cat.id);
              const isArchived = getEffectiveArchiveStatus(cat) === 'archived';
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectSport(cat.disciplineId);
                    onSelectCategory(cat.id);
                    onSelectArea(null, null);
                  }}
                  className="w-full text-left hover:bg-rose-500/[0.04] px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-1 h-5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color || disc?.color || '#C83246' }}
                    />
                    <span className="text-xs font-bold text-[var(--sp-text)]">{cat.name}</span>
                    <span className="text-[11px] text-[var(--sp-text-muted)]">
                      {disc?.name} · {cat.headCoach}
                    </span>
                    {isArchived && (
                      <span className="text-[10px] font-semibold text-amber-400">Archivada</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--sp-text-muted)]">
                    <span className="tabular-nums">{metrics?.athletesCount ?? 0} dep</span>
                    <span>·</span>
                    <span className="font-bold text-rose-500 tabular-nums">{metrics?.availableExercisesCount ?? metrics?.exercisesCount ?? 0} ej</span>
                    <span>·</span>
                    <span className="tabular-nums">{metrics?.workoutsCount ?? 0} ent</span>
                    <span>·</span>
                    <span className="tabular-nums">{metrics?.plansCount ?? 0} plan</span>
                    <ArrowRight className="w-3.5 h-3.5 text-rose-500" />
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        /* Selected Category 360 Header + Customizable Training Areas */
        <div className="space-y-3">
          <div className="rounded-2xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {selectedCategory.imageUrl ? (
                <img
                  src={selectedCategory.imageUrl}
                  alt={selectedCategory.name}
                  className="w-12 h-12 rounded-xl object-cover border border-[var(--sp-border)] shrink-0"
                />
              ) : (
                <div
                  className="relative w-12 h-12 rounded-xl flex items-center justify-center text-xs font-extrabold text-[var(--sp-text)] bg-[var(--sp-surface)] border border-[var(--sp-border)] shrink-0 overflow-hidden"
                >
                  <span
                    className="absolute inset-y-2 left-1 w-1 rounded-full"
                    style={{ backgroundColor: selectedCategory.color || effectiveDiscipline?.color || '#C83246' }}
                  />
                  <span className="pl-1.5 font-mono">{selectedCategory.code.slice(0, 4)}</span>
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-[var(--sp-text)]">
                    {selectedCategory.name}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[var(--sp-text-muted)]">
                    {effectiveDiscipline?.name} · {selectedCategory.code}
                  </span>
                  {getEffectiveArchiveStatus(selectedCategory) === 'archived' && (
                    <span className="text-xs font-semibold text-amber-400">· Archivada (Histórico)</span>
                  )}
                </div>
                <p className="text-xs text-[var(--sp-text-muted)] mt-0.5">
                  DT: {selectedCategory.headCoach}
                  {selectedCategory.fitnessCoach ? ` · PF: ${selectedCategory.fitnessCoach}` : ''}
                  {selectedCategory.venue ? ` · ${selectedCategory.venue}` : ''}
                  {selectedCategory.days.length > 0 ? ` · ${selectedCategory.days.join('/')} (${selectedCategory.timeRange})` : ''}
                </p>
                {selectedCategory.objectives && (
                  <p className="text-[11px] text-[var(--sp-text-soft)] mt-1 line-clamp-1">
                    Objetivo: {selectedCategory.objectives}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onSelectCategory(null);
                  onSelectArea(null, null);
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--sp-border)] text-xs font-semibold text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                ← Todas las categorías
              </button>

              {onEnterCategoryExercises && (
                <button
                  type="button"
                  onClick={() =>
                    onEnterCategoryExercises(selectedCategory, {
                      areaId: selectedAreaId,
                      subareaId: selectedSubareaId,
                    })
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/50 text-rose-500 hover:bg-rose-500 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Dumbbell className="w-3.5 h-3.5" />
                  Ver Ejercicios Completos ({metricsByCategoryId.get(selectedCategory.id)?.availableExercisesCount ?? 0})
                </button>
              )}

              {onConfigureAreas && (
                <button
                  type="button"
                  onClick={() => onConfigureAreas(selectedCategory.id)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--sp-border)] text-xs font-semibold text-[var(--sp-text)] hover:border-rose-500 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Áreas
                </button>
              )}

              {onPrimaryCta && (
                <button
                  type="button"
                  onClick={() =>
                    onPrimaryCta({
                      sportId: selectedCategory.disciplineId,
                      categoryId: selectedCategory.id,
                      areaId: selectedAreaId,
                      subareaId: selectedSubareaId,
                    })
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm hover:opacity-95 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {primaryCtaLabel || 'Crear aquí'}
                </button>
              )}
            </div>
          </div>

          {/* Cross-Module Quick Links for Selected Category */}
          {onOpenExternalModule && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[11px] font-semibold text-[var(--sp-text-soft)]">
                Abrir {selectedCategory.name} en:
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenExternalModule('ejercicios', {
                    sportId: selectedCategory.disciplineId,
                    categoryId: selectedCategory.id,
                    areaId: selectedAreaId || undefined,
                    action: 'open_category_exercises',
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-rose-500 text-[var(--sp-text)] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Dumbbell className="w-3 h-3 text-rose-500" />
                Biblioteca ({metricsByCategoryId.get(selectedCategory.id)?.availableExercisesCount ?? metricsByCategoryId.get(selectedCategory.id)?.exercisesCount ?? 0})
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenExternalModule('entrenamientos', {
                    sportId: selectedCategory.disciplineId,
                    categoryId: selectedCategory.id,
                    areaId: selectedAreaId || undefined,
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-rose-500 text-[var(--sp-text)] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-emerald-400" />
                Training Lab ({metricsByCategoryId.get(selectedCategory.id)?.workoutsCount ?? 0})
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenExternalModule('planificaciones', {
                    sportId: selectedCategory.disciplineId,
                    categoryId: selectedCategory.id,
                    areaId: selectedAreaId || undefined,
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-rose-500 text-[var(--sp-text)] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calendar className="w-3 h-3 text-sky-400" />
                Planificación ({metricsByCategoryId.get(selectedCategory.id)?.plansCount ?? 0})
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenExternalModule('categorias', {
                    sportId: selectedCategory.disciplineId,
                    categoryId: selectedCategory.id,
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-rose-500 text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-3 h-3" />
                Administrar en Categorías
              </button>
            </div>
          )}

          {/* Training Areas & Subareas Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sp-text-soft)]">
                Áreas de Entrenamiento de {selectedCategory.name} ({categoryAreas.length})
              </p>
              {selectedAreaId && (
                <button
                  type="button"
                  onClick={() => onSelectArea(null, null)}
                  className="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Ver todas las áreas
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {categoryAreas.map((area, idx) => {
                const isSelected = selectedAreaId === area.id;
                const areaMetrics = computeAreaMetrics({
                  area,
                  categoryId: selectedCategory.id,
                  sportId: selectedCategory.disciplineId,
                  exercises,
                  workouts,
                  plans,
                });
                const visual = resolveSportCardVisual(
                  `${area.name} ${area.description || ''}`,
                  area.color,
                  idx
                );

                return (
                  <NeonArenaCard
                    key={area.id}
                    compact
                    title={area.name}
                    subtitle={area.description || 'Área técnica de entrenamiento'}
                    imageUrl={visual.imageUrl}
                    accentColor={visual.accentHex}
                    selected={isSelected}
                    onClick={() => {
                      onSelectArea(area.id, null);
                      onEnterCategoryExercises?.(selectedCategory, {
                        areaId: area.id,
                        subareaId: null,
                      });
                    }}
                    topLeftSlot={
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/65 border border-white/15 font-mono text-[10px] font-bold text-white backdrop-blur-xs">
                        {renderAreaIcon(area.iconKey, visual.accentHex)}
                        <span>{area.code}</span>
                      </span>
                    }
                    metrics={[
                      { label: 'Ejercicios', value: areaMetrics.exercisesCount, highlight: true },
                      { label: 'Entrenos', value: areaMetrics.workoutsCount },
                      { label: 'Planes', value: areaMetrics.plansCount },
                    ]}
                    footerSlot={
                      area.subareas.length > 0 ? (
                        <div className="border-t border-[var(--sp-border)]/70 bg-[var(--sp-surface-2)] dark:bg-[#0B0F18] px-3 py-2 flex flex-wrap gap-x-2.5 gap-y-1">
                          {area.subareas.map((sub) => {
                            const subActive = selectedAreaId === area.id && selectedSubareaId === sub.id;
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectArea(area.id, subActive ? null : sub.id);
                                  onEnterCategoryExercises?.(selectedCategory, {
                                    areaId: area.id,
                                    subareaId: sub.id,
                                  });
                                }}
                                className={`text-[10px] font-semibold transition-colors cursor-pointer ${
                                  subActive
                                    ? 'text-rose-500 underline'
                                    : 'text-[var(--sp-text-muted)] hover:text-rose-500'
                                }`}
                              >
                                {sub.name}
                              </button>
                            );
                          })}
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
