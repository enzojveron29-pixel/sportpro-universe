import { setCloudLocalItem } from '../../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Edit3,
  FileSpreadsheet,
  FileText,
  Film,
  FolderPlus,
  GitCompareArrows,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Star,
  Tag,
  Timer,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { getEntityMedia } from '../../../lib/mediaUtils';
import { PlanningMediaAsset, resolveMediaPreviewUrl } from '../../../lib/planningMedia';
import { ExerciseMediaHeader } from './ExerciseMediaHeader';
import { ExerciseMediaLightboxModal } from './ExerciseMediaLightboxModal';
import { resolveExerciseMediaSummary } from './exerciseMediaHelper';
import {
  EXERCISE_DIFFICULTIES,
  EXERCISE_TYPES_CATALOG,
  ExerciseCatalogItem,
  MOVEMENT_PATTERNS_CATALOG,
  normalizeExerciseItem,
} from '../../../lib/planningUtils';
import {
  ExerciseCategoryRecord,
  ExerciseCollectionRecord,
  ExerciseRoleCapabilities,
  ExerciseTagRecord,
} from '../../../lib/exerciseLibraryUtils';
import {
  CategoryAreaBinding,
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  normalizeBindings,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import { resolveExercisesForTarget } from '../../../lib/categoryExerciseResolver';
import { resolveSportCardVisual } from '../shared/NeonArenaCard';

export interface CatalogFiltersState {
  search: string;
  scope: 'all' | 'global' | 'institutional' | 'personal' | 'favorites' | 'drafts';
  sport: string;
  muscleGroup: string;
  muscle: string;
  objective: string;
  equipment: string;
  difficulty: string;
  level: string;
  exerciseType: string;
  movementPattern: string;
  laterality: string;
  bodyweightOnly: boolean;
  mediaFilter: 'all' | 'hasImage' | 'hasVideo' | 'hasGif' | 'hasPdf';
  collectionId: string;
  tag: string;
  category: string;
  linkedUserId?: string;
}

interface ExerciseCatalogTabProps {
  isDark: boolean;
  exercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  categories: ExerciseCategoryRecord[];
  tagsCatalog: ExerciseTagRecord[];
  collections: ExerciseCollectionRecord[];
  progressionLevels: string[];
  capabilities: ExerciseRoleCapabilities;
  filters: CatalogFiltersState;
  centralDisciplines?: DisciplineRecord[];
  centralActiveCategories?: CategoryDivisionRecord[];
  centralAllCategories?: CategoryDivisionRecord[];
  centralAreas?: TrainingAreaRecord[];
  selectedSportId?: string | null;
  selectedCategoryId?: string | null;
  selectedAreaId?: string | null;
  selectedSubareaId?: string | null;
  onBindToCategory?: (exerciseId: string, binding: CategoryAreaBinding) => void;
  onOpenBlockWindow?: (categoryName: string, color?: string) => void;
  onOpenFullWindowForCurrent?: () => void;
  onChangeFilters: (next: CatalogFiltersState) => void;
  onInspect: (ex: ExerciseCatalogItem) => void;
  onEdit: (ex: ExerciseCatalogItem) => void;
  onDuplicate: (ex: ExerciseCatalogItem) => void;
  onDelete: (ex: ExerciseCatalogItem) => void;
  onCreateNew: () => void;
  onToggleFavorite: (exerciseId: string) => void;
  onAssignToCollection: (exerciseId: string, collectionId: string) => void;
  onCreateCategory: (name: string) => void;
  onCreateTag: (name: string) => void;
  onOpenPacer?: (ex: ExerciseCatalogItem) => void;
  onCompareExercises?: (items: ExerciseCatalogItem[]) => void;
}

export const DEFAULT_CATALOG_FILTERS: CatalogFiltersState = {
  search: '',
  scope: 'all',
  sport: 'all',
  muscleGroup: 'all',
  muscle: 'all',
  objective: 'all',
  equipment: 'all',
  difficulty: 'all',
  level: 'all',
  exerciseType: 'all',
  movementPattern: 'all',
  laterality: 'all',
  bodyweightOnly: false,
  mediaFilter: 'all',
  collectionId: 'all',
  tag: 'all',
  category: 'all',
  linkedUserId: 'all',
};

export const ExerciseCatalogTab: React.FC<ExerciseCatalogTabProps> = ({
  isDark,
  exercises,
  mediaAssets,
  categories,
  tagsCatalog,
  collections,
  progressionLevels,
  capabilities,
  filters,
  centralDisciplines = [],
  centralActiveCategories = [],
  centralAllCategories = [],
  centralAreas = [],
  selectedSportId = null,
  selectedCategoryId = null,
  selectedAreaId = null,
  selectedSubareaId = null,
  onBindToCategory,
  onOpenBlockWindow,
  onOpenFullWindowForCurrent,
  onChangeFilters,
  onInspect,
  onEdit,
  onDuplicate,
  onDelete,
  onCreateNew,
  onToggleFavorite,
  onAssignToCollection,
  onCreateCategory,
  onCreateTag,
  onOpenPacer,
  onCompareExercises,
}) => {
  const [showTaxonomyDrawer, setShowTaxonomyDrawer] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [catName, setCatName] = useState('');
  const [tagName, setTagName] = useState('');
  const [assignPopoverExId, setAssignPopoverExId] = useState<string | null>(null);
  const [bindPopoverExId, setBindPopoverExId] = useState<string | null>(null);
  const [bindAreaId, setBindAreaId] = useState<string>('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'tarjetas' | 'cuadricula' | 'lista'>(() => {
    try {
      const saved = localStorage.getItem('sportpro_catalog_view_mode');
      if (saved === 'tarjetas' || saved === 'cuadricula' || saved === 'lista') return saved;
    } catch {
      // ignore storage errors
    }
    return 'tarjetas';
  });
  const [sortBy, setSortBy] = useState<'default' | 'name_asc' | 'rpe_desc' | 'difficulty' | 'favorites'>('default');
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [lightboxExercise, setLightboxExercise] = useState<ExerciseCatalogItem | null>(null);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  useEffect(() => {
    if (mediaAssets.length === 0) return;
    let cancelled = false;
    const load = async () => {
      const next: Record<string, string> = {};
      for (const asset of mediaAssets) {
        try {
          next[asset.id] = await resolveMediaPreviewUrl(asset);
        } catch {
          next[asset.id] = asset.downloadUrl;
        }
      }
      if (!cancelled) setResolvedUrls(next);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [mediaAssets]);

  const handleChangeViewMode = (mode: 'tarjetas' | 'cuadricula' | 'lista') => {
    setViewMode(mode);
    try {
      setCloudLocalItem('sportpro_catalog_view_mode', mode);
    } catch {
      // ignore storage errors
    }
  };

  const activeAdvancedCount = [
    filters.muscleGroup !== 'all',
    filters.muscle !== 'all',
    filters.objective !== 'all',
    filters.equipment !== 'all',
    filters.level !== 'all',
    filters.exerciseType !== 'all',
    filters.movementPattern !== 'all',
    filters.laterality !== 'all',
    filters.mediaFilter !== 'all',
    filters.collectionId !== 'all',
    filters.tag !== 'all',
    Boolean(filters.linkedUserId && filters.linkedUserId !== 'all'),
    filters.bodyweightOnly,
  ].filter(Boolean).length;

  const normalizedList = useMemo(() => exercises.map(normalizeExerciseItem), [exercises]);

  const facets = useMemo(() => {
    const sports = new Set<string>();
    const muscleGroups = new Set<string>();
    const muscles = new Set<string>();
    const objectives = new Set<string>();
    const equipment = new Set<string>();
    const tags = new Set<string>();
    const catSet = new Set<string>();

    categories.forEach((c) => catSet.add(c.name));
    tagsCatalog.forEach((t) => tags.add(t.name));

    normalizedList.forEach((ex) => {
      if (ex.discipline) sports.add(ex.discipline);
      if (ex.category) catSet.add(ex.category);
      if (ex.muscleGroup) muscleGroups.add(ex.muscleGroup);
      ex.involvedMuscles?.forEach((m) => muscles.add(m));
      ex.primaryMuscles?.forEach((m) => muscles.add(m));
      ex.secondaryMuscles?.forEach((m) => muscles.add(m));
      ex.objectives?.forEach((o) => objectives.add(o));
      ex.equipment
        ?.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((eq) => equipment.add(eq));
      ex.tags?.forEach((t) => tags.add(t));
    });

    const linkedPeopleMap = new Map<string, { id: string; name: string; kind: string }>();
    normalizedList.forEach((ex) => {
      (ex.linkedUsers || []).forEach((u) => {
        if (!linkedPeopleMap.has(u.id)) linkedPeopleMap.set(u.id, { id: u.id, name: u.name, kind: u.kind });
      });
    });

    return {
      sports: Array.from(sports),
      muscleGroups: Array.from(muscleGroups),
      muscles: Array.from(muscles),
      objectives: Array.from(objectives),
      equipment: Array.from(equipment),
      tags: Array.from(tags),
      categories: Array.from(catSet),
      linkedPeople: Array.from(linkedPeopleMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'es')),
    };
  }, [normalizedList, categories, tagsCatalog]);

  const baseForCategory = useMemo(() => {
    if (selectedCategoryId) {
      return resolveExercisesForTarget({
        target: {
          kind: 'institutional_category',
          categoryId: selectedCategoryId,
          sportId: selectedSportId,
          areaId: selectedAreaId,
          subareaId: selectedSubareaId,
        },
        exercises: normalizedList,
        disciplines: centralDisciplines,
        categories: centralAllCategories,
        areas: centralAreas,
      }).allExercises;
    }
    if (selectedAreaId) {
      return resolveExercisesForTarget({
        target: {
          kind: 'training_area',
          areaId: selectedAreaId,
          subareaId: selectedSubareaId,
          sportId: selectedSportId,
        },
        exercises: normalizedList,
        disciplines: centralDisciplines,
        categories: centralAllCategories,
        areas: centralAreas,
      }).allExercises;
    }
    if (selectedSportId) {
      const disc = centralDisciplines.find((d) => d.id === selectedSportId);
      if (disc) {
        return resolveExercisesForTarget({
          target: {
            kind: 'discipline',
            sportId: disc.id,
            sportName: disc.name,
          },
          exercises: normalizedList,
          disciplines: centralDisciplines,
        }).allExercises;
      }
    }
    return normalizedList;
  }, [
    normalizedList,
    selectedSportId,
    selectedCategoryId,
    selectedAreaId,
    selectedSubareaId,
    centralDisciplines,
    centralAllCategories,
    centralAreas,
  ]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return baseForCategory.filter((ex) => {
      if (filters.scope === 'global' && ex.scope !== 'global') return false;
      if (filters.scope === 'institutional' && ex.scope !== 'institutional') return false;
      if (filters.scope === 'personal' && ex.scope !== 'personal') return false;
      if (filters.scope === 'favorites' && !ex.isFavorite) return false;
      if (filters.scope === 'drafts' && ex.status !== 'borrador') return false;

      if (filters.sport !== 'all' && ex.discipline !== filters.sport) return false;
      if (filters.category !== 'all' && (ex.category || ex.blockType) !== filters.category) return false;
      if (filters.muscleGroup !== 'all' && ex.muscleGroup !== filters.muscleGroup) return false;
      if (
        filters.muscle !== 'all' &&
        ![...(ex.involvedMuscles || []), ...(ex.primaryMuscles || []), ...(ex.secondaryMuscles || [])].includes(
          filters.muscle
        )
      ) {
        return false;
      }
      if (filters.objective !== 'all' && !(ex.objectives || []).includes(filters.objective)) {
        return false;
      }
      if (
        filters.equipment !== 'all' &&
        !ex.equipment.toLowerCase().includes(filters.equipment.toLowerCase())
      ) {
        return false;
      }
      if (filters.difficulty !== 'all' && ex.difficulty !== filters.difficulty) return false;
      if (filters.level !== 'all' && ex.level !== filters.level) return false;
      if (filters.exerciseType !== 'all' && ex.exerciseType !== filters.exerciseType) return false;
      if (filters.movementPattern !== 'all' && ex.movementPattern !== filters.movementPattern) return false;
      if (filters.laterality !== 'all' && ex.laterality !== filters.laterality) return false;
      if (filters.bodyweightOnly && !ex.isBodyweight) return false;
      if (filters.tag !== 'all' && !(ex.tags || []).includes(filters.tag)) return false;

      if (filters.linkedUserId && filters.linkedUserId !== 'all') {
        const linked = ex.linkedUsers || [];
        if (filters.linkedUserId === '__unlinked__' && linked.length > 0) return false;
        if (filters.linkedUserId === '__linked__' && linked.length === 0) return false;
        if (
          filters.linkedUserId !== '__unlinked__' &&
          filters.linkedUserId !== '__linked__' &&
          !linked.some((u) => u.id === filters.linkedUserId)
        ) {
          return false;
        }
      }

      if (filters.collectionId !== 'all') {
        const col = collections.find((c) => c.id === filters.collectionId);
        if (!col || !col.exerciseIds.includes(ex.id)) return false;
      }

      if (filters.mediaFilter !== 'all') {
        const linked = mediaAssets.filter(
          (m) => ex.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(ex.id)
        );
        const legacy = getEntityMedia(ex.id);
        if (
          filters.mediaFilter === 'hasImage' &&
          !ex.imageUrl &&
          !linked.some((m) => m.mediaType === 'image') &&
          !legacy.some((l) => l.kind === 'image')
        ) {
          return false;
        }
        if (
          filters.mediaFilter === 'hasVideo' &&
          !ex.videoUrl &&
          !linked.some((m) => m.mediaType === 'video') &&
          !legacy.some((l) => l.kind === 'video')
        ) {
          return false;
        }
        if (
          filters.mediaFilter === 'hasGif' &&
          !ex.gifUrl &&
          !linked.some((m) => m.mediaType === 'gif') &&
          !legacy.some((l) => l.kind === 'gif')
        ) {
          return false;
        }
        if (filters.mediaFilter === 'hasPdf' && !linked.some((m) => m.mediaType === 'pdf')) {
          return false;
        }
      }

      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        (ex.nameEn || '').toLowerCase().includes(q) ||
        ex.code.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        (ex.tags || []).some((t) => t.toLowerCase().includes(q)) ||
        (ex.linkedUsers || []).some(
          (u) => u.name.toLowerCase().includes(q) || u.kind.toLowerCase().includes(q)
        )
      );
    });
  }, [
    baseForCategory,
    filters,
    collections,
    mediaAssets,
  ]);

  const sortedFiltered = useMemo(() => {
    if (sortBy === 'default') return filtered;
    const copy = [...filtered];
    const diffRank = (d?: string) => (d === 'Básica' ? 1 : d === 'Intermedia' ? 2 : d === 'Avanzada' ? 3 : 4);
    copy.sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name, 'es');
      if (sortBy === 'rpe_desc') {
        return (b.recommendedParams?.rpe ?? b.defaultRpe) - (a.recommendedParams?.rpe ?? a.defaultRpe);
      }
      if (sortBy === 'difficulty') return diffRank(b.difficulty) - diffRank(a.difficulty);
      if (sortBy === 'favorites') return (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0);
      return 0;
    });
    return copy;
  }, [filtered, sortBy]);

  const handleExportCsv = () => {
    const headers = ['Código', 'Nombre', 'Disciplina', 'Bloque', 'Grupo Muscular', 'Series', 'Reps', 'RPE', 'Tempo', 'Descanso', 'Dificultad', 'Equipamiento', 'Personas Vinculadas'];
    const esc = (v: unknown) => {
      const s = String(v ?? '');
      return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = sortedFiltered.map((ex) => [
      ex.code,
      ex.name,
      ex.discipline,
      ex.blockType,
      ex.muscleGroup,
      ex.recommendedParams?.sets ?? 4,
      ex.recommendedParams?.reps || ex.targetMetric,
      ex.recommendedParams?.rpe ?? ex.defaultRpe,
      ex.recommendedParams?.tempo || '',
      ex.recommendedParams?.rest || '',
      ex.difficulty,
      ex.equipment || 'Sin material',
      (ex.linkedUsers || []).map((u) => `${u.name} (${u.kind})`).join(' | '),
    ]);
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `biblioteca_ejercicios_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div className="space-y-4">
      {/* Scope Tabs + Action Bar */}
      <div className={`space-y-3 rounded-2xl border p-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'global', label: 'Globales' },
              { id: 'institutional', label: 'Institucionales' },
              { id: 'personal', label: 'Personales' },
              { id: 'favorites', label: 'Favoritos' },
              { id: 'drafts', label: 'Borradores' },
            ].map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    scope: sc.id as CatalogFiltersState['scope'],
                  })
                }
                className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  filters.scope === sc.id
                    ? 'bg-rose-600 text-white shadow-sm'
                    : isDark
                    ? 'bg-[#0B0E14] text-slate-400 hover:bg-[#182032] hover:text-slate-100'
                    : 'bg-slate-100 text-slate-700 hover:text-slate-900'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenFullWindowForCurrent && (
              <button
                type="button"
                onClick={onOpenFullWindowForCurrent}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500 hover:bg-rose-600 hover:text-white transition cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" />
                Abrir Ventana Completa ({filtered.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowTaxonomyDrawer((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isDark ? 'border-white/[0.10] hover:border-rose-500' : 'border-slate-200/90 hover:border-rose-500'
              }`}
            >
              <Tag className="h-3.5 w-3.5 text-rose-500" />
              Categorías & Etiquetas
            </button>
            {!capabilities.isAthleteViewOnly && (
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Nuevo Ejercicio
              </button>
            )}
          </div>
        </div>

        {/* Clickable Block Categories Strip -> Enters Full Window */}
        {onOpenBlockWindow && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className={`text-[10px] font-bold uppercase tracking-wider shrink-0 mr-1 ${mutedCls}`}>
              Categorías (abrir completos):
            </span>
            {facets.categories.map((catLabel) => {
              const catMeta = categories.find((c) => c.name === catLabel);
              const count = normalizedList.filter(
                (ex) => (ex.category || ex.blockType) === catLabel || ex.blockType === catLabel
              ).length;
              return (
                <button
                  key={catLabel}
                  type="button"
                  onClick={() => onOpenBlockWindow(catLabel, catMeta?.color)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors hover:border-rose-500 cursor-pointer ${
                    isDark ? 'border-white/[0.08] bg-[#0B0E14] text-slate-200 hover:bg-[#182032]' : 'border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: catMeta?.color || '#C83246' }}
                  />
                  <span>{catLabel}</span>
                  <span className="font-mono text-rose-500 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Custom Categories & Tags quick creator */}
        {showTaxonomyDrawer && (
          <div className={`grid grid-cols-1 gap-3 rounded-xl border p-3 md:grid-cols-2 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'}`}>
            <div>
              <p className="mb-1.5 text-xs font-bold text-rose-500">
                Crear Categoría Personalizada
              </p>
              <div className="flex gap-2">
                <input
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ej. Prevención LCA / Pliometría Pista"
                  className={`${inputCls} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!catName.trim()) return;
                    onCreateCategory(catName.trim());
                    setCatName('');
                  }}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  Crear
                </button>
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold text-sky-400">
                Crear Etiqueta Técnica
              </p>
              <div className="flex gap-2">
                <input
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  placeholder="Ej. Pre-temporada / Sub-19 / Sin Impacto"
                  className={`${inputCls} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!tagName.trim()) return;
                    onCreateTag(tagName.trim());
                    setTagName('');
                  }}
                  className="rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                >
                  Crear
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Primary Search + Core Filters + Collapsible Advanced Drawer */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className={`absolute left-3 top-2 h-4 w-4 ${mutedCls}`} />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
              placeholder="Buscar ejercicio (ES/EN), código, músculo, equipamiento o persona..."
              className={`${inputCls} w-full pl-9`}
              data-catalog-search="true"
            />
          </div>

          <select
            value={filters.linkedUserId || 'all'}
            onChange={(e) => onChangeFilters({ ...filters, linkedUserId: e.target.value })}
            className={inputCls}
            title="Filtrar por deportista, alumno o usuario vinculado"
          >
            <option value="all">Todas las personas</option>
            <option value="__linked__">Solo con vínculo</option>
            <option value="__unlinked__">Sin vincular (Generales)</option>
            {facets.linkedPeople.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.kind})
              </option>
            ))}
          </select>

          <select
            value={filters.sport}
            onChange={(e) => onChangeFilters({ ...filters, sport: e.target.value })}
            className={inputCls}
          >
            <option value="all">Deporte</option>
            {facets.sports.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(e) => onChangeFilters({ ...filters, category: e.target.value })}
            className={inputCls}
          >
            <option value="all">Categoría</option>
            {facets.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filters.difficulty}
            onChange={(e) => onChangeFilters({ ...filters, difficulty: e.target.value })}
            className={inputCls}
          >
            <option value="all">Dificultad</option>
            {EXERCISE_DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              showAdvancedFilters || activeAdvancedCount > 0
                ? 'border-rose-500/60 bg-rose-500/10 text-rose-500'
                : isDark
                ? 'border-white/[0.08] text-slate-300 hover:border-white/[0.16]'
                : 'border-slate-200/90 text-slate-700 hover:border-slate-300'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filtros Avanzados</span>
            {activeAdvancedCount > 0 && (
              <span className="rounded-md bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                {activeAdvancedCount}
              </span>
            )}
          </button>

          {(activeAdvancedCount > 0 ||
            filters.search ||
            filters.sport !== 'all' ||
            filters.category !== 'all' ||
            filters.difficulty !== 'all' ||
            filters.scope !== 'all') && (
            <button
              type="button"
              onClick={() => onChangeFilters(DEFAULT_CATALOG_FILTERS)}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                isDark ? 'border-white/[0.08] text-slate-300 hover:border-white/[0.16]' : 'border-slate-200/90 text-slate-700'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar
            </button>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className={inputCls}
            title="Ordenar ejercicios"
          >
            <option value="default">Orden estándar</option>
            <option value="name_asc">Nombre A–Z</option>
            <option value="rpe_desc">Mayor RPE</option>
            <option value="difficulty">Mayor dificultad</option>
            <option value="favorites">Favoritos primero</option>
          </select>

          <div
            className={`inline-flex items-center rounded-xl border p-0.5 ${
              isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-100'
            }`}
          >
            {(
              [
                { id: 'tarjetas', label: 'Tarjetas', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
                { id: 'cuadricula', label: 'Cuadrícula', icon: <Grid3X3 className="h-3.5 w-3.5" /> },
                { id: 'lista', label: 'Lista', icon: <List className="h-3.5 w-3.5" /> },
              ] as const
            ).map((vm) => (
              <button
                key={vm.id}
                type="button"
                onClick={() => handleChangeViewMode(vm.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  viewMode === vm.id
                    ? 'bg-rose-600 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {vm.icon}
                <span className="hidden sm:inline">{vm.label}</span>
              </button>
            ))}
          </div>

          {sortedFiltered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                isDark ? 'border-white/[0.08] text-slate-300 hover:border-emerald-500/60 hover:text-emerald-400' : 'border-slate-200/90 text-slate-700 hover:border-emerald-500'
              }`}
              title="Exportar lista filtrada a CSV"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="hidden md:inline">CSV</span>
            </button>
          )}

          <span className="font-mono text-xs font-bold text-rose-500 tabular-nums whitespace-nowrap">
            {sortedFiltered.length} / {normalizedList.length}
          </span>
        </div>

        {/* Quick 1-Click Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`text-[10px] font-bold uppercase tracking-wider mr-1 ${mutedCls}`}>
            Accesos rápidos:
          </span>
          <button
            type="button"
            onClick={() => onChangeFilters({ ...filters, bodyweightOnly: !filters.bodyweightOnly })}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
              filters.bodyweightOnly
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                : isDark
                ? 'border-white/[0.10] text-slate-300 hover:border-emerald-500'
                : 'border-slate-300 text-slate-700 bg-white hover:border-emerald-500'
            }`}
          >
            Sin equipo
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                ...filters,
                mediaFilter: filters.mediaFilter === 'hasVideo' ? 'all' : 'hasVideo',
              })
            }
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
              filters.mediaFilter === 'hasVideo'
                ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                : isDark
                ? 'border-white/[0.10] text-slate-300 hover:border-rose-500'
                : 'border-slate-300 text-slate-700 bg-white hover:border-rose-500'
            }`}
          >
            Con Video
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                ...filters,
                linkedUserId: filters.linkedUserId === '__linked__' ? 'all' : '__linked__',
              })
            }
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition ${
              filters.linkedUserId === '__linked__'
                ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                : isDark
                ? 'border-white/[0.10] text-slate-300 hover:border-sky-500'
                : 'border-slate-300 text-slate-700 bg-white hover:border-sky-500'
            }`}
          >
            Con persona vinculada
          </button>
          <button
            type="button"
            onClick={() => {
              if (sortedFiltered.length === 0) return;
              const pick = sortedFiltered[Math.floor(Math.random() * sortedFiltered.length)];
              onInspect(pick);
            }}
            disabled={sortedFiltered.length === 0}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer disabled:opacity-40 transition ${
              isDark
                ? 'border-white/[0.10] text-amber-400 hover:border-amber-500'
                : 'border-slate-300 text-amber-700 bg-white hover:border-amber-500'
            }`}
          >
            <Shuffle className="h-3 w-3" />
            Sorpréndeme
          </button>
        </div>

        {showAdvancedFilters && (
          <div
            className={`grid grid-cols-2 gap-2 rounded-xl border p-3 sm:grid-cols-3 lg:grid-cols-6 ${
              isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <select
              value={filters.muscleGroup}
              onChange={(e) => onChangeFilters({ ...filters, muscleGroup: e.target.value })}
              className={inputCls}
            >
              <option value="all">Grupo muscular</option>
              {facets.muscleGroups.map((mg) => (
                <option key={mg} value={mg}>
                  {mg}
                </option>
              ))}
            </select>
            <select
              value={filters.muscle}
              onChange={(e) => onChangeFilters({ ...filters, muscle: e.target.value })}
              className={inputCls}
            >
              <option value="all">Músculo específico</option>
              {facets.muscles.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={filters.objective}
              onChange={(e) => onChangeFilters({ ...filters, objective: e.target.value })}
              className={inputCls}
            >
              <option value="all">Objetivo</option>
              {facets.objectives.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            <select
              value={filters.equipment}
              onChange={(e) => onChangeFilters({ ...filters, equipment: e.target.value })}
              className={inputCls}
            >
              <option value="all">Equipamiento</option>
              {facets.equipment.map((eq) => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
            <select
              value={filters.level}
              onChange={(e) => onChangeFilters({ ...filters, level: e.target.value })}
              className={inputCls}
            >
              <option value="all">Nivel Progresión</option>
              {progressionLevels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={filters.exerciseType}
              onChange={(e) => onChangeFilters({ ...filters, exerciseType: e.target.value })}
              className={inputCls}
            >
              <option value="all">Tipo ejercicio</option>
              {EXERCISE_TYPES_CATALOG.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={filters.movementPattern}
              onChange={(e) => onChangeFilters({ ...filters, movementPattern: e.target.value })}
              className={inputCls}
            >
              <option value="all">Patrón movimiento</option>
              {MOVEMENT_PATTERNS_CATALOG.map((mp) => (
                <option key={mp} value={mp}>
                  {mp}
                </option>
              ))}
            </select>
            <select
              value={filters.laterality}
              onChange={(e) => onChangeFilters({ ...filters, laterality: e.target.value })}
              className={inputCls}
            >
              <option value="all">Unilateral / Bilateral</option>
              <option value="Bilateral">Bilateral</option>
              <option value="Unilateral">Unilateral</option>
              <option value="Mixto">Mixto</option>
            </select>
            <select
              value={filters.mediaFilter}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  mediaFilter: e.target.value as CatalogFiltersState['mediaFilter'],
                })
              }
              className={inputCls}
            >
              <option value="all">Multimedia</option>
              <option value="hasImage">Con Imágenes</option>
              <option value="hasVideo">Con Videos</option>
              <option value="hasGif">Con GIF animado</option>
              <option value="hasPdf">Con PDF técnico</option>
            </select>
            <select
              value={filters.collectionId}
              onChange={(e) => onChangeFilters({ ...filters, collectionId: e.target.value })}
              className={inputCls}
            >
              <option value="all">Colección</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={filters.tag}
              onChange={(e) => onChangeFilters({ ...filters, tag: e.target.value })}
              className={inputCls}
            >
              <option value="all">Etiqueta</option>
              {facets.tags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
            <label
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                filters.bodyweightOnly
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : isDark
                  ? 'border-white/[0.08] text-slate-300'
                  : 'border-slate-200/90 text-slate-700'
              }`}
            >
              <input
                type="checkbox"
                checked={filters.bodyweightOnly}
                onChange={(e) =>
                  onChangeFilters({ ...filters, bodyweightOnly: e.target.checked })
                }
              />
              Solo peso corporal
            </label>
          </div>
        )}
      </div>

      {/* Exercises Display: Tarjetas / Cuadrícula / Lista */}
      {sortedFiltered.length === 0 ? (
        <div className={`rounded-2xl border p-12 text-center ${cardCls}`}>
          <p className={`text-sm font-semibold ${mutedCls}`}>
            No hay ejercicios que coincidan con los filtros seleccionados.
          </p>
          <button
            type="button"
            onClick={() => onChangeFilters(DEFAULT_CATALOG_FILTERS)}
            className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
          >
            Mostrar toda la biblioteca
          </button>
        </div>
      ) : viewMode === 'lista' ? (
        <div className={`rounded-2xl border divide-y overflow-hidden shadow-[var(--sp-card-shadow)] ${isDark ? 'border-white/[0.08] bg-[#121722] divide-white/[0.06]' : 'border-slate-200/80 bg-white divide-slate-200'}`}>
          {sortedFiltered.map((ex) => {
            const canEditThis =
              capabilities.canManageGlobal ||
              (ex.scope === 'institutional' && capabilities.canManageInstitutional) ||
              (ex.scope === 'personal' && capabilities.canManagePersonal);
            return (
              <div
                key={ex.id}
                className={`group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors ${
                  isDark ? 'bg-[#121722] hover:bg-[#182032]' : 'bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex min-w-[240px] flex-1 items-center gap-3">
                  <ExerciseMediaHeader
                    exercise={ex}
                    mediaAssets={mediaAssets}
                    resolvedUrls={resolvedUrls}
                    variant="list"
                    isDark={isDark}
                    onExpandMedia={() => setLightboxExercise(ex)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspect(ex)}
                        className="text-left text-sm font-display font-bold leading-snug break-words group-hover:text-rose-500 transition-colors cursor-pointer"
                      >
                        {ex.name}
                      </button>
                      <span className="font-mono text-[10px] font-semibold text-rose-500 shrink-0">
                        {ex.code}
                      </span>
                    </div>
                    <p className={`text-[11px] leading-snug ${mutedCls}`}>
                      {ex.discipline} · {ex.blockType} · {ex.muscleGroup} · {ex.equipment || 'Sin material'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <p className="font-mono text-xs font-extrabold text-rose-500 tabular-nums">
                      {ex.recommendedParams?.sets ?? 4}×{ex.recommendedParams?.reps || ex.targetMetric} · RPE {ex.recommendedParams?.rpe ?? ex.defaultRpe}
                    </p>
                    <p className={`text-[10px] ${mutedCls}`}>
                      {ex.movementPattern} · {ex.difficulty}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {!capabilities.isAthleteViewOnly && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(ex.id)}
                        className={`rounded-lg p-1.5 ${ex.isFavorite ? 'text-amber-400' : mutedCls} hover:text-amber-400 cursor-pointer`}
                        title="Favorito"
                      >
                        <Star className={`h-3.5 w-3.5 ${ex.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                    )}
                    {!capabilities.isAthleteViewOnly && (
                      <button
                        type="button"
                        onClick={() => onDuplicate(ex)}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-emerald-400 cursor-pointer`}
                        title="Duplicar"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canEditThis && (
                      <button
                        type="button"
                        onClick={() => onEdit(ex)}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-amber-400 cursor-pointer`}
                        title="Editar"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspect(ex)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-500 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                    >
                      Ficha completa
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'cuadricula' ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {sortedFiltered.map((ex, idx) => {
            const canEditThis =
              capabilities.canManageGlobal ||
              (ex.scope === 'institutional' && capabilities.canManageInstitutional) ||
              (ex.scope === 'personal' && capabilities.canManagePersonal);
            const visual = resolveSportCardVisual(`${ex.discipline} ${ex.blockType || ''}`, undefined, idx);
            const accentStyle = { '--neon-accent': visual.accentHex } as React.CSSProperties;
            return (
              <div
                key={ex.id}
                style={accentStyle}
                className="group sp-neon-card flex flex-col justify-between overflow-hidden"
              >
                <ExerciseMediaHeader
                  exercise={ex}
                  mediaAssets={mediaAssets}
                  resolvedUrls={resolvedUrls}
                  variant="grid"
                  isDark={isDark}
                  onExpandMedia={() => setLightboxExercise(ex)}
                  bottomBadgeText={`${ex.code} · ${ex.blockType}`}
                  topLeftSlot={
                    !capabilities.isAthleteViewOnly ? (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(ex.id)}
                        className={`rounded-lg bg-black/60 p-1 backdrop-blur-sm transition ${
                          ex.isFavorite ? 'text-amber-400' : 'text-white/80 hover:text-white'
                        } cursor-pointer`}
                        title="Favorito"
                      >
                        <Star className={`h-3 w-3 ${ex.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                    ) : undefined
                  }
                />

                <div className="flex flex-1 flex-col justify-between p-3 bg-[var(--sp-surface-2)] dark:bg-[#0B0F18]">
                  <div>
                    <button
                      type="button"
                      onClick={() => onInspect(ex)}
                      className="text-left text-xs font-display font-bold leading-snug break-words text-[var(--sp-text)] group-hover:text-rose-500 transition-colors cursor-pointer"
                    >
                      {ex.name}
                    </button>
                    <p className={`mt-1 text-[10px] leading-snug ${mutedCls}`}>{ex.muscleGroup}</p>
                  </div>
                  <div
                    className={`mt-2.5 pt-2 border-t flex items-center justify-between gap-1 ${
                      isDark ? 'border-white/[0.08]' : 'border-slate-200'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-extrabold text-rose-500 tabular-nums">
                      {ex.recommendedParams?.sets ?? 4}×{ex.recommendedParams?.reps || ex.targetMetric} · RPE {ex.recommendedParams?.rpe ?? ex.defaultRpe}
                    </span>
                    <div className="flex items-center gap-1">
                      {canEditThis && (
                        <button
                          type="button"
                          onClick={() => onEdit(ex)}
                          className={`rounded p-1 ${mutedCls} hover:text-amber-400 cursor-pointer`}
                          title="Editar"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onInspect(ex)}
                        style={accentStyle}
                        title="Abrir ficha"
                        className="sp-neon-arrow-btn h-6 w-6 rounded-full flex items-center justify-center cursor-pointer"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sortedFiltered.map((ex, idx) => {
            const linked = mediaAssets.filter(
              (m) => ex.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(ex.id)
            );
            const legacy = getEntityMedia(ex.id);
            const hasImg =
              Boolean(ex.imageUrl) ||
              linked.some((m) => m.mediaType === 'image') ||
              legacy.some((l) => l.kind === 'image');
            const hasVid =
              Boolean(ex.videoUrl) ||
              linked.some((m) => m.mediaType === 'video') ||
              legacy.some((l) => l.kind === 'video');
            const hasGif =
              Boolean(ex.gifUrl) ||
              linked.some((m) => m.mediaType === 'gif') ||
              legacy.some((l) => l.kind === 'gif');
            const hasPdf = linked.some((m) => m.mediaType === 'pdf');

            const canEditThis =
              capabilities.canManageGlobal ||
              (ex.scope === 'institutional' && capabilities.canManageInstitutional) ||
              (ex.scope === 'personal' && capabilities.canManagePersonal);

            const mediaFlags: Array<{ key: string; label: string; icon: React.ReactNode; color: string }> = [];
            if (hasImg) mediaFlags.push({ key: 'img', label: 'IMG', icon: <ImageIcon className="h-3 w-3" />, color: 'text-cyan-400' });
            if (hasVid) mediaFlags.push({ key: 'vid', label: 'VIDEO', icon: <Video className="h-3 w-3" />, color: 'text-rose-400' });
            if (hasGif) mediaFlags.push({ key: 'gif', label: 'GIF', icon: <Film className="h-3 w-3" />, color: 'text-fuchsia-400' });
            if (hasPdf) mediaFlags.push({ key: 'pdf', label: 'PDF', icon: <FileText className="h-3 w-3" />, color: 'text-emerald-400' });

            const scopeLabel =
              ex.scope === 'global'
                ? 'Global'
                : ex.scope === 'personal'
                ? 'Personal'
                : 'Institucional';

            const bindingsList = normalizeBindings(ex);
            const visual = resolveSportCardVisual(`${ex.discipline} ${ex.blockType || ''}`, undefined, idx);
            const accentStyle = { '--neon-accent': visual.accentHex } as React.CSSProperties;

            return (
              <div
                key={ex.id}
                style={accentStyle}
                className="group sp-neon-card flex flex-col justify-between overflow-hidden"
              >
                {/* Top Editorial Visual Header with Image/Video & Fullscreen */}
                <ExerciseMediaHeader
                  exercise={ex}
                  mediaAssets={mediaAssets}
                  resolvedUrls={resolvedUrls}
                  variant="card"
                  isDark={isDark}
                  onExpandMedia={() => setLightboxExercise(ex)}
                  bottomBadgeText={`${ex.code} · ${ex.discipline} · ${scopeLabel}${ex.status === 'borrador' ? ' · Borrador' : ''}`}
                  topRightSlot={
                    !capabilities.isAthleteViewOnly ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(ex.id);
                        }}
                        className={`rounded-lg bg-black/60 p-1.5 backdrop-blur-sm transition hover:bg-black/80 ${
                          ex.isFavorite ? 'text-amber-400' : 'text-white/85 hover:text-white'
                        } cursor-pointer`}
                        title="Favorito"
                      >
                        <Star className={`h-3.5 w-3.5 ${ex.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                    ) : undefined
                  }
                />

                {/* Card Body */}
                <div className="flex-1 p-4 flex flex-col justify-between">
                  <div>
                    <button
                      type="button"
                      onClick={() => onInspect(ex)}
                      className="block w-full text-left text-[15px] font-display font-bold leading-snug group-hover:text-rose-500 transition-colors cursor-pointer"
                    >
                      {ex.name}
                    </button>
                    <p className={`mt-0.5 text-[11px] italic leading-snug ${mutedCls}`}>{ex.nameEn}</p>

                    {/* 2-Column Hairline Prescription Strip */}
                    <div
                      className={`my-3 grid grid-cols-2 divide-x border-y py-2.5 ${
                        isDark ? 'border-white/[0.08] divide-white/[0.08]' : 'border-slate-200 divide-slate-200'
                      }`}
                    >
                      <div className="pr-3">
                        <p className={`text-[10px] font-medium ${mutedCls}`}>Prescripción</p>
                        <p className="mt-0.5 font-mono text-xs font-extrabold text-rose-500 tabular-nums leading-snug">
                          {ex.recommendedParams?.sets ?? 4}×{ex.recommendedParams?.reps || ex.targetMetric} · RPE{' '}
                          {ex.recommendedParams?.rpe ?? ex.defaultRpe}
                        </p>
                      </div>
                      <div className="pl-3">
                        <p className={`text-[10px] font-medium ${mutedCls}`}>Patrón · Nivel</p>
                        <p className="mt-0.5 text-xs font-semibold leading-snug">
                          {ex.movementPattern} · {ex.level}
                        </p>
                      </div>
                    </div>

                    {/* Anatomy & Bindings (unboxed clean lines) */}
                    <div className="space-y-1.5 text-[11px]">
                      <p className="leading-snug">
                        <span className={mutedCls}>Músculos: </span>
                        <span className="font-semibold">{ex.muscleGroup}</span>
                        {(ex.primaryMuscles || []).length > 0 && (
                          <span className={mutedCls}> ({(ex.primaryMuscles || []).join(', ')})</span>
                        )}
                      </p>

                      {bindingsList.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
                          {bindingsList.slice(0, 3).map((b, bIdx) => {
                            const resolved = resolveCanonicalCategoryName(
                              b.categoryId,
                              undefined,
                              centralAllCategories
                            );
                            const area = centralAreas.find((a) => a.id === b.areaId);
                            return (
                              <span
                                key={`${b.categoryId}_${b.areaId || ''}_${bIdx}`}
                                className="inline-flex items-center gap-1 font-semibold"
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: resolved.color || area?.color || '#C83246' }}
                                />
                                <span>
                                  {b.categoryId ? resolved.name : 'General'}
                                  {resolved.isArchived ? ' (Arch.)' : ''}
                                  {area ? ` · ${area.code}` : ''}
                                </span>
                              </span>
                            );
                          })}
                          {bindingsList.length > 3 && (
                            <span className={mutedCls}>+{bindingsList.length - 3}</span>
                          )}
                        </div>
                      )}

                      {Array.isArray(ex.linkedUsers) && ex.linkedUsers.length > 0 && (
                        <p className="inline-flex flex-wrap items-center gap-1 text-[10px] font-medium">
                          <Users className="h-3 w-3 text-rose-500 shrink-0" />
                          <span className="font-semibold">
                            {ex.linkedUsers
                              .slice(0, 2)
                              .map((u) => u.name)
                              .join(', ')}
                            {ex.linkedUsers.length > 2 ? ` +${ex.linkedUsers.length - 2}` : ''}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Clean Media & Variants Telemetry Line */}
                  {(mediaFlags.length > 0 || (ex.variants || []).length > 0) && (
                    <div className={`mt-3 flex flex-wrap items-center gap-2.5 font-mono text-[10px] font-semibold ${mutedCls}`}>
                      {mediaFlags.map((mf) => (
                        <span key={mf.key} className={`inline-flex items-center gap-1 ${mf.color}`}>
                          {mf.icon}
                          {mf.label}
                        </span>
                      ))}
                      {(ex.variants || []).length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3 w-3" /> {ex.variants?.length} var.
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div
                  className={`flex items-center justify-between gap-2 border-t px-4 py-2.5 ${
                    isDark ? 'border-white/[0.08] bg-[#0B0F18]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onInspect(ex)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                  >
                    <span
                      style={accentStyle}
                      className="sp-neon-arrow-btn h-6 w-6 rounded-full inline-flex items-center justify-center shrink-0"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </span>
                    <span>Ficha completa</span>
                  </button>
                  <div className="relative flex items-center gap-0.5">
                    {onOpenPacer && (
                      <button
                        type="button"
                        onClick={() => onOpenPacer(ex)}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-emerald-500 cursor-pointer`}
                        title="Abrir Pacer de Tempo y Descanso"
                      >
                        <Timer className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {onCompareExercises && (
                      <button
                        type="button"
                        onClick={() => toggleCompare(ex.id)}
                        className={`rounded-lg p-1.5 cursor-pointer ${
                          compareIds.includes(ex.id)
                            ? 'text-sky-500 bg-sky-500/15'
                            : `${mutedCls} hover:text-sky-500`
                        }`}
                        title={compareIds.includes(ex.id) ? 'Quitar de comparativa' : 'Agregar a comparativa (máx 3)'}
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {onBindToCategory && centralActiveCategories.length > 0 && !capabilities.isAthleteViewOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          setAssignPopoverExId(null);
                          setBindPopoverExId((prev) => (prev === ex.id ? null : ex.id));
                        }}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-rose-500 cursor-pointer`}
                        title="Vincular a Categoría / Área"
                      >
                        <Tag className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!capabilities.isAthleteViewOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          setBindPopoverExId(null);
                          setAssignPopoverExId((prev) => (prev === ex.id ? null : ex.id));
                        }}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-sky-400 cursor-pointer`}
                        title="Guardar en Colección"
                      >
                        <FolderPlus className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!capabilities.isAthleteViewOnly && (
                      <button
                        type="button"
                        onClick={() => onDuplicate(ex)}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-emerald-400 cursor-pointer`}
                        title="Duplicar ejercicio"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canEditThis && (
                      <button
                        type="button"
                        onClick={() => onEdit(ex)}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-amber-400 cursor-pointer`}
                        title="Editar ejercicio"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canEditThis && capabilities.canDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(ex)}
                        className={`rounded-lg p-1.5 ${mutedCls} hover:text-rose-400 cursor-pointer`}
                        title="Eliminar (doble confirmación)"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {bindPopoverExId === ex.id && onBindToCategory && (
                      <div
                        className={`absolute bottom-8 right-0 z-20 w-64 rounded-xl border p-2.5 shadow-xl space-y-2 ${
                          isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase text-rose-500">
                          Vincular sin duplicar
                        </p>
                        <select
                          value={bindAreaId}
                          onChange={(e) => setBindAreaId(e.target.value)}
                          className={`${inputCls} w-full`}
                        >
                          <option value="">Área (opcional)</option>
                          {centralAreas.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                        <div className="max-h-40 overflow-y-auto space-y-1">
                          {centralActiveCategories.map((cat) => {
                            const disc = centralDisciplines.find((d) => d.id === cat.disciplineId);
                            const already = normalizeBindings(ex).some(
                              (b) => b.categoryId === cat.id && (!bindAreaId || b.areaId === bindAreaId)
                            );
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  onBindToCategory(ex.id, {
                                    sportId: cat.disciplineId,
                                    categoryId: cat.id,
                                    areaId: bindAreaId || undefined,
                                  });
                                  setBindPopoverExId(null);
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[11px] hover:bg-rose-500/10"
                              >
                                <span className="truncate">
                                  {cat.name} · {disc?.name || ''}
                                </span>
                                {already && <span className="text-emerald-400">✓</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {assignPopoverExId === ex.id && (
                      <div
                        className={`absolute bottom-8 right-0 z-20 w-56 rounded-xl border p-2 shadow-xl ${
                          isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <p className="mb-1.5 px-1 text-[10px] font-bold uppercase text-rose-500">
                          Agregar a Colección
                        </p>
                        {collections.map((col) => {
                          const inside = col.exerciseIds.includes(ex.id);
                          return (
                            <button
                              key={col.id}
                              type="button"
                              onClick={() => {
                                onAssignToCollection(ex.id, col.id);
                                setAssignPopoverExId(null);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-rose-500/10"
                            >
                              <span className="truncate">{col.name}</span>
                              {inside && <span className="text-emerald-400">✓</span>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Compare Bar */}
      {compareIds.length > 0 && onCompareExercises && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-2xl ${
            isDark ? 'border-sky-500/50 bg-[#0B0F18] text-slate-100' : 'border-sky-500/60 bg-white text-slate-900'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-500">
            <GitCompareArrows className="h-4 w-4" />
            {compareIds.length}/3 seleccionados
          </span>
          <button
            type="button"
            disabled={compareIds.length < 2}
            onClick={() => {
              const items = compareIds
                .map((id) => normalizedList.find((e) => e.id === id))
                .filter(Boolean) as ExerciseCatalogItem[];
              if (items.length >= 2) onCompareExercises(items);
            }}
            className="rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            Comparar ahora
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className={`rounded-lg p-1 cursor-pointer ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-slate-100'}`}
            title="Limpiar selección"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Fullscreen Media Lightbox from Catalog Cards / Grid / List */}
      {lightboxExercise && (() => {
        const sum = resolveExerciseMediaSummary(lightboxExercise, mediaAssets, resolvedUrls);
        const visualItems = sum.items.some((i) => i.kind !== 'pdf')
          ? sum.items
          : [sum.referenceFallback];
        return (
          <ExerciseMediaLightboxModal
            isOpen={Boolean(lightboxExercise)}
            title={lightboxExercise.name}
            subtitle={`${lightboxExercise.code} · ${lightboxExercise.discipline}`}
            items={visualItems}
            onClose={() => setLightboxExercise(null)}
          />
        );
      })()}
    </div>
  );
};
