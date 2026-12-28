import { setCloudLocalItem } from '../../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Compass,
  Copy,
  Download,
  Dumbbell,
  Edit3,
  FileSpreadsheet,
  FileText,
  Film,
  Flame,
  FolderPlus,
  GitBranch,
  Grid3X3,
  HeartPulse,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Maximize2,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Square,
  Star,
  Target,
  Video,
  Wind,
  X,
  Zap,
} from 'lucide-react';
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
  CategoryExercisesWindowTarget,
  resolveExercisesForTarget,
} from '../../../lib/categoryExerciseResolver';
import {
  ExerciseCollectionRecord,
  ExerciseProgressionNode,
  ExerciseRoleCapabilities,
  ExerciseVariantLink,
} from '../../../lib/exerciseLibraryUtils';
import { getEntityMedia } from '../../../lib/mediaUtils';
import { PlanningMediaAsset, resolveMediaPreviewUrl } from '../../../lib/planningMedia';
import {
  EXERCISE_BLOCK_TYPES,
  EXERCISE_DIFFICULTIES,
  ExerciseCatalogItem,
  normalizeExerciseItem,
} from '../../../lib/planningUtils';
import { ExerciseMediaHeader } from './ExerciseMediaHeader';
import { ExerciseMediaLightboxModal } from './ExerciseMediaLightboxModal';
import {
  ExerciseMediaItem,
  resolveExerciseMediaSummary,
} from './exerciseMediaHelper';
import {
  CrimsonSectionBanner,
  NeonArenaCard,
  resolveSportCardVisual,
} from '../shared/NeonArenaCard';

export type FullWindowViewMode = 'tarjetas' | 'cuadricula' | 'lista' | 'fichas';
type SortOption = 'default' | 'name_asc' | 'rpe_desc' | 'rpe_asc' | 'difficulty' | 'favorites';

const VIEW_MODE_STORAGE_KEY = 'sportpro_cat_window_view_mode';

function renderAreaIcon(iconKey?: string, color?: string) {
  const cls = 'h-4 w-4 shrink-0';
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
    case 'video':
      return <Video className={cls} style={style} />;
    case 'zap':
      return <Zap className={cls} style={style} />;
    default:
      return <Activity className={cls} style={style} />;
  }
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeFileSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'ejercicios'
  );
}

function exportExercisesToCSV(list: ExerciseCatalogItem[], title: string) {
  const headers = [
    'Código',
    'Nombre',
    'Nombre EN',
    'Disciplina',
    'Bloque',
    'Dificultad',
    'Nivel',
    'Patrón',
    'Músculo Principal',
    'Músculos Primarios',
    'Series',
    'Reps / Métrica',
    'Carga',
    'Descanso',
    'RPE',
    'Equipamiento',
    'Descripción',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = list.map((raw) => {
    const ex = normalizeExerciseItem(raw);
    const rp = ex.recommendedParams || {};
    return [
      ex.code,
      ex.name,
      ex.nameEn || '',
      ex.discipline,
      ex.category || ex.blockType,
      ex.difficulty,
      ex.level,
      ex.movementPattern,
      ex.muscleGroup,
      (ex.primaryMuscles || []).join(', '),
      rp.sets ?? 4,
      rp.reps || ex.targetMetric,
      rp.load || '-',
      rp.rest || '90 s',
      rp.rpe ?? ex.defaultRpe,
      ex.equipment,
      ex.description || ex.instructions,
    ]
      .map(esc)
      .join(',');
  });
  const csv = `\uFEFF${headers.map(esc).join(',')}\n${rows.join('\n')}`;
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `sportpro_${sanitizeFileSlug(title)}.csv`
  );
}

function exportExercisesToPDF(
  list: ExerciseCatalogItem[],
  title: string,
  subtitle: string
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(11, 14, 20);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setFillColor(200,16,46);
  doc.rect(0, 25, 297, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`SPORTPRO — ${title}`, 12, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${subtitle || 'Biblioteca Técnica de Ejercicios'} · ${list.length} ejercicio(s)`,
    12,
    19
  );

  const body = list.map((raw, idx) => {
    const ex = normalizeExerciseItem(raw);
    const rp = ex.recommendedParams || {};
    return [
      String(idx + 1).padStart(2, '0'),
      ex.code,
      ex.name,
      `${ex.muscleGroup}\n${ex.movementPattern}`,
      `${rp.sets ?? 4}×${rp.reps || ex.targetMetric}`,
      `${rp.load || '-'} / ${rp.rest || '90s'}`,
      `RPE ${rp.rpe ?? ex.defaultRpe}/10`,
      ex.equipment,
      (ex.description || ex.instructions || '').slice(0, 110),
    ];
  });

  autoTable(doc, {
    startY: 31,
    head: [
      ['#', 'Código', 'Ejercicio', 'Músculo / Patrón', 'Series×Reps', 'Carga / Desc.', 'RPE', 'Material', 'Observación Técnica'],
    ],
    body,
    styles: { fontSize: 8, cellPadding: 2.5, overflow: 'linebreak' },
    headStyles: { fillColor: [200,16,46], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 9 },
      1: { cellWidth: 20, fontStyle: 'bold' },
      2: { cellWidth: 42, fontStyle: 'bold' },
      3: { cellWidth: 36 },
      4: { cellWidth: 24 },
      5: { cellWidth: 28 },
      6: { cellWidth: 18 },
      7: { cellWidth: 28 },
      8: { cellWidth: 'auto' },
    },
  });

  doc.save(`sportpro_${sanitizeFileSlug(title)}.pdf`);
}

export interface CategoryExercisesFullWindowProps {
  isOpen: boolean;
  isDark: boolean;
  target: CategoryExercisesWindowTarget | null;
  exercises: ExerciseCatalogItem[];
  mediaAssets?: PlanningMediaAsset[];
  disciplines?: DisciplineRecord[];
  categories?: CategoryDivisionRecord[];
  areas?: TrainingAreaRecord[];
  collections?: ExerciseCollectionRecord[];
  progressions?: ExerciseProgressionNode[];
  variants?: ExerciseVariantLink[];
  capabilities?: ExerciseRoleCapabilities;
  useExerciseLabel?: string;
  onClose: () => void;
  onToggleFavorite?: (exerciseId: string) => void;
  onBindToCategory?: (exerciseId: string, binding: CategoryAreaBinding) => void;
  onAssignToCollection?: (exerciseId: string, collectionId: string) => void;
  onCreateNewInContext?: (context: {
    sportId?: string | null;
    categoryId?: string | null;
    areaId?: string | null;
    subareaId?: string | null;
    blockType?: string | null;
    disciplineName?: string | null;
  }) => void;
  onEdit?: (ex: ExerciseCatalogItem) => void;
  onDuplicate?: (ex: ExerciseCatalogItem) => void;
  onCreateVariant?: (ex: ExerciseCatalogItem) => void;
  onUseExercise?: (ex: ExerciseCatalogItem) => void;
  onInspectModal?: (ex: ExerciseCatalogItem) => void;
  onNavigateModule?: (
    targetModuleId: 'ejercicios' | 'entrenamientos' | 'planificaciones' | 'categorias',
    context: {
      sportId?: string;
      categoryId?: string;
      areaId?: string;
      subareaId?: string;
    }
  ) => void;
}

const DEFAULT_CAPABILITIES: ExerciseRoleCapabilities = {
  canViewGlobal: true,
  canManageGlobal: false,
  canViewInstitutional: true,
  canManageInstitutional: false,
  canManagePersonal: false,
  canImportBulk: false,
  canUseAI: false,
  canDelete: false,
  isAthleteViewOnly: true,
};

export const CategoryExercisesFullWindow: React.FC<CategoryExercisesFullWindowProps> = ({
  isOpen,
  isDark,
  target,
  exercises,
  mediaAssets = [],
  disciplines = [],
  categories = [],
  areas = [],
  collections = [],
  progressions = [],
  variants = [],
  capabilities = DEFAULT_CAPABILITIES,
  useExerciseLabel = 'Planificar / Usar',
  onClose,
  onToggleFavorite,
  onBindToCategory,
  onAssignToCollection,
  onCreateNewInContext,
  onEdit,
  onDuplicate,
  onCreateVariant,
  onUseExercise,
  onInspectModal,
  onNavigateModule,
}) => {
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyWithMedia, setOnlyWithMedia] = useState(false);
  const [onlyBodyweight, setOnlyBodyweight] = useState(false);
  const [matchMode, setMatchMode] = useState<'all_compatible' | 'explicit_only'>('all_compatible');
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [selectedSubareaId, setSelectedSubareaId] = useState<string | null>(null);
  const [showAreasGrid, setShowAreasGrid] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<FullWindowViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === 'tarjetas' || saved === 'cuadricula' || saved === 'lista' || saved === 'fichas') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'tarjetas';
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchCollectionMenuOpen, setBatchCollectionMenuOpen] = useState(false);
  const [circuitFeedback, setCircuitFeedback] = useState<string | null>(null);
  const [quickInspectEx, setQuickInspectEx] = useState<ExerciseCatalogItem | null>(null);

  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [lightboxData, setLightboxData] = useState<{
    title: string;
    subtitle?: string;
    items: ExerciseMediaItem[];
    initialIndex?: number;
  } | null>(null);
  const [collectionMenuExId, setCollectionMenuExId] = useState<string | null>(null);
  const [justUsedId, setJustUsedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      setCloudLocalItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  useEffect(() => {
    if (!isOpen || !target) return;
    setSearch('');
    setBlockFilter('all');
    setDifficultyFilter('all');
    setSortBy('default');
    setOnlyFavorites(false);
    setOnlyWithMedia(false);
    setOnlyBodyweight(false);
    setMatchMode('all_compatible');
    setSelectedIds([]);
    setBatchCollectionMenuOpen(false);
    setCircuitFeedback(null);
    setQuickInspectEx(null);
    setCollectionMenuExId(null);
    if (target.kind === 'institutional_category') {
      setSelectedAreaId(target.areaId || null);
      setSelectedSubareaId(target.subareaId || null);
      setShowAreasGrid(!target.areaId);
    } else if (target.kind === 'training_area') {
      setSelectedAreaId(target.areaId);
      setSelectedSubareaId(target.subareaId || null);
      setShowAreasGrid(false);
    } else {
      setSelectedAreaId(null);
      setSelectedSubareaId(null);
      setShowAreasGrid(false);
    }
  }, [isOpen, target]);

  useEffect(() => {
    if (!isOpen || mediaAssets.length === 0) return;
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
    void load();
    return () => {
      cancelled = true;
    };
  }, [isOpen, mediaAssets]);

  const contextMeta = useMemo(() => {
    if (!target) {
      return {
        title: 'Categoría',
        subtitle: '',
        badge: 'EJERCICIOS',
        accent: '#C83246',
        categoryObj: null as CategoryDivisionRecord | null,
        disciplineObj: null as DisciplineRecord | null,
        areaObj: null as TrainingAreaRecord | null,
        categoryAreas: [] as TrainingAreaRecord[],
      };
    }

    if (target.kind === 'institutional_category') {
      const cat = categories.find((c) => c.id === target.categoryId) || null;
      const disc =
        disciplines.find((d) => d.id === (target.sportId || cat?.disciplineId)) || null;
      const catAreas = cat ? getAreasForCategory(areas, cat, disc) : [];
      const activeArea = selectedAreaId
        ? areas.find((a) => a.id === selectedAreaId) || null
        : null;
      return {
        title: cat?.name || 'Categoría Deportiva',
        subtitle: [
          disc?.name,
          cat?.code,
          cat?.headCoach ? `DT: ${cat.headCoach}` : null,
          cat?.fitnessCoach ? `PF: ${cat.fitnessCoach}` : null,
          cat?.venue,
          cat?.days.length ? `${cat.days.join('/')} (${cat.timeRange})` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        badge: disc?.name || 'Categoría',
        accent: cat?.color || disc?.color || '#C83246',
        categoryObj: cat,
        disciplineObj: disc,
        areaObj: activeArea,
        categoryAreas: catAreas,
      };
    }

    if (target.kind === 'training_area') {
      const area = areas.find((a) => a.id === target.areaId) || null;
      const cat = target.categoryId
        ? categories.find((c) => c.id === target.categoryId) || null
        : null;
      const disc =
        disciplines.find((d) => d.id === (target.sportId || cat?.disciplineId || area?.sportId)) ||
        null;
      const catAreas = cat ? getAreasForCategory(areas, cat, disc) : areas;
      return {
        title: area?.name || 'Área de Entrenamiento',
        subtitle: [cat?.name, disc?.name, area?.code, area?.description]
          .filter(Boolean)
          .join(' · '),
        badge: 'Área de Entrenamiento',
        accent: area?.color || '#3B7DDD',
        categoryObj: cat,
        disciplineObj: disc,
        areaObj: area,
        categoryAreas: catAreas,
      };
    }

    if (target.kind === 'exercise_block') {
      return {
        title: target.categoryName,
        subtitle:
          target.description ||
          'Fichas técnicas completas clasificadas en esta categoría funcional de ejercicio.',
        badge: 'Categoría Técnica',
        accent: target.color || '#C83246',
        categoryObj: null,
        disciplineObj: null,
        areaObj: null,
        categoryAreas: [] as TrainingAreaRecord[],
      };
    }

    if (target.kind === 'discipline') {
      const disc = target.sportId
        ? disciplines.find((d) => d.id === target.sportId) || null
        : disciplines.find((d) => d.name.toLowerCase() === target.sportName.toLowerCase()) || null;
      return {
        title: target.sportName,
        subtitle: disc
          ? `${disc.modality} · Coord: ${disc.coordinator} · ${disc.mainVenue}`
          : 'Ejercicios completos de la disciplina y multi-deporte compatibles.',
        badge: 'Disciplina',
        accent: disc?.color || '#C83246',
        categoryObj: null,
        disciplineObj: disc,
        areaObj: null,
        categoryAreas: [] as TrainingAreaRecord[],
      };
    }

    if (target.kind === 'collection') {
      const col = collections.find((c) => c.id === target.collectionId) || null;
      return {
        title: col?.name || 'Colección de Ejercicios',
        subtitle: col?.description || 'Colección curada de fichas técnicas.',
        badge: col?.scope === 'institutional' ? 'Colección Institucional' : 'Colección Personal',
        accent: col?.color || '#C83246',
        categoryObj: null,
        disciplineObj: null,
        areaObj: null,
        categoryAreas: [] as TrainingAreaRecord[],
      };
    }

    const scopeTitles: Record<string, string> = {
      all: 'Toda la Biblioteca Completa',
      global: 'Biblioteca Global SportPro',
      institutional: 'Biblioteca Institucional',
      personal: 'Mi Biblioteca Personal',
      favorites: 'Ejercicios Favoritos',
    };
    return {
      title: target.title || scopeTitles[target.scope] || 'Biblioteca Completa',
      subtitle: 'Vista completa con fichas técnicas, multimedia, paso a paso y parámetros.',
      badge: 'Vista Completa',
      accent: '#C83246',
      categoryObj: null,
      disciplineObj: null,
      areaObj: null,
      categoryAreas: [] as TrainingAreaRecord[],
    };
  }, [target, categories, disciplines, areas, collections, selectedAreaId]);

  const areaCountsMap = useMemo(() => {
    const map = new Map<string, { allCount: number; explicitCount: number }>();
    if (!target || contextMeta.categoryAreas.length === 0) return map;
    contextMeta.categoryAreas.forEach((area) => {
      const res = resolveExercisesForTarget({
        target: contextMeta.categoryObj
          ? {
              kind: 'institutional_category',
              categoryId: contextMeta.categoryObj.id,
              sportId: contextMeta.categoryObj.disciplineId,
              areaId: area.id,
            }
          : {
              kind: 'training_area',
              areaId: area.id,
              sportId: area.sportId || null,
            },
        exercises,
        disciplines,
        categories,
        areas,
        collections,
        activeAreaId: area.id,
        activeSubareaId: null,
      });
      map.set(area.id, {
        allCount: res.allExercises.length,
        explicitCount: res.explicitExercises.length,
      });
    });
    return map;
  }, [target, contextMeta.categoryAreas, contextMeta.categoryObj, exercises, disciplines, categories, areas, collections]);

  const resolved = useMemo(() => {
    if (!target) {
      return {
        allExercises: [] as ExerciseCatalogItem[],
        explicitExercises: [] as ExerciseCatalogItem[],
        compatibleExercises: [] as ExerciseCatalogItem[],
        explicitIds: new Set<string>(),
      };
    }
    return resolveExercisesForTarget({
      target,
      exercises,
      disciplines,
      categories,
      areas,
      collections,
      activeAreaId: selectedAreaId,
      activeSubareaId: selectedSubareaId,
    });
  }, [
    target,
    exercises,
    disciplines,
    categories,
    areas,
    collections,
    selectedAreaId,
    selectedSubareaId,
  ]);

  const displayedExercises = useMemo(() => {
    const base =
      matchMode === 'explicit_only' ? resolved.explicitExercises : resolved.allExercises;
    const q = search.trim().toLowerCase();
    const filtered = base.filter((ex) => {
      if (
        blockFilter !== 'all' &&
        (ex.category || ex.blockType) !== blockFilter &&
        ex.blockType !== blockFilter
      ) {
        return false;
      }
      if (difficultyFilter !== 'all' && ex.difficulty !== difficultyFilter) {
        return false;
      }
      if (onlyFavorites && !ex.isFavorite) {
        return false;
      }
      if (onlyBodyweight && !ex.isBodyweight) {
        return false;
      }
      if (onlyWithMedia) {
        const linked = mediaAssets.some(
          (m) => ex.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(ex.id)
        );
        const legacy = getEntityMedia(ex.id).length > 0;
        if (!ex.imageUrl && !ex.gifUrl && !ex.videoUrl && !linked && !legacy) {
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
        ex.description?.toLowerCase().includes(q) ||
        ex.instructions.toLowerCase().includes(q) ||
        (ex.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'default') return filtered;
    const diffRank: Record<string, number> = {
      Inicial: 1,
      Básica: 1,
      Intermedio: 2,
      Intermedia: 2,
      Avanzado: 3,
      Avanzada: 3,
      Élite: 4,
    };
    return [...filtered].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'rpe_desc') {
        return (b.recommendedParams?.rpe ?? b.defaultRpe) - (a.recommendedParams?.rpe ?? a.defaultRpe);
      }
      if (sortBy === 'rpe_asc') {
        return (a.recommendedParams?.rpe ?? a.defaultRpe) - (b.recommendedParams?.rpe ?? b.defaultRpe);
      }
      if (sortBy === 'difficulty') {
        return (diffRank[a.difficulty || ''] || 2) - (diffRank[b.difficulty || ''] || 2);
      }
      if (sortBy === 'favorites') {
        return Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite));
      }
      return 0;
    });
  }, [
    resolved,
    matchMode,
    search,
    blockFilter,
    difficultyFilter,
    onlyFavorites,
    onlyBodyweight,
    onlyWithMedia,
    mediaAssets,
    sortBy,
  ]);

  const areaTelemetry = useMemo(() => {
    if (displayedExercises.length === 0) {
      return { avgRpe: '0.0', totalMin: 0, favCount: 0, muscleGroups: 0 };
    }
    const rpeSum = displayedExercises.reduce(
      (acc, ex) => acc + (ex.recommendedParams?.rpe ?? ex.defaultRpe ?? 6),
      0
    );
    const totalMin = displayedExercises.reduce(
      (acc, ex) => acc + (ex.defaultDurationMin || 8),
      0
    );
    const favCount = displayedExercises.filter((ex) => ex.isFavorite).length;
    const muscleSet = new Set(displayedExercises.map((ex) => ex.muscleGroup).filter(Boolean));
    return {
      avgRpe: (rpeSum / displayedExercises.length).toFixed(1),
      totalMin,
      favCount,
      muscleGroups: muscleSet.size,
    };
  }, [displayedExercises]);

  const selectedExercisesList = useMemo(
    () => displayedExercises.filter((ex) => selectedIds.includes(ex.id)),
    [displayedExercises, selectedIds]
  );

  const selectedTelemetry = useMemo(() => {
    if (selectedExercisesList.length === 0) return { totalMin: 0, avgRpe: '0.0' };
    const totalMin = selectedExercisesList.reduce((acc, ex) => acc + (ex.defaultDurationMin || 8), 0);
    const avgRpe = (
      selectedExercisesList.reduce(
        (acc, ex) => acc + (ex.recommendedParams?.rpe ?? ex.defaultRpe ?? 6),
        0
      ) / selectedExercisesList.length
    ).toFixed(1);
    return { totalMin, avgRpe };
  }, [selectedExercisesList]);

  if (!isOpen || !target) return null;

  const shellCls = isDark ? 'bg-[#0B0E14] text-slate-100' : 'bg-[#F4F7FB] text-slate-900';
  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const boxCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200/80 text-slate-900';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const openExerciseLightbox = (ex: ExerciseCatalogItem, preferredUrl?: string | null) => {
    const summary = resolveExerciseMediaSummary(ex, mediaAssets, resolvedUrls);
    const items = summary.items.length > 0 ? summary.items : [summary.referenceFallback];
    const idx = preferredUrl ? items.findIndex((i) => i.url === preferredUrl) : 0;
    setLightboxData({
      title: ex.name,
      subtitle: `${ex.code} · ${ex.discipline}`,
      items,
      initialIndex: idx >= 0 ? idx : 0,
    });
  };

  const supportsExplicitModeToggle =
    target.kind === 'institutional_category' || target.kind === 'training_area';
  const activeAreaObj = selectedAreaId
    ? areas.find((a) => a.id === selectedAreaId) || null
    : null;

  const fullWindowTitle = `${contextMeta.title}${activeAreaObj ? ` · ${activeAreaObj.name}` : ''}`;

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleGenerateBalancedCircuit = () => {
    if (displayedExercises.length === 0) return;
    const pool = [...displayedExercises];
    const picked: ExerciseCatalogItem[] = [];
    const seenBlocks = new Set<string>();
    const seenPatterns = new Set<string>();

    // First pass: pick diverse movement patterns and block types
    for (const ex of pool) {
      if (picked.length >= 5) break;
      const blk = ex.blockType || ex.category || 'General';
      const pat = ex.movementPattern || 'General';
      if (!seenBlocks.has(blk) || !seenPatterns.has(pat)) {
        picked.push(ex);
        seenBlocks.add(blk);
        seenPatterns.add(pat);
      }
    }
    // Fill up to 5 if pool is smaller or uniform
    for (const ex of pool) {
      if (picked.length >= 5) break;
      if (!picked.some((p) => p.id === ex.id)) {
        picked.push(ex);
      }
    }

    const ids = picked.map((p) => p.id);
    setSelectedIds(ids);
    const totalMin = picked.reduce((acc, p) => acc + (p.defaultDurationMin || 7), 0);
    const avgRpe = (
      picked.reduce((acc, p) => acc + (p.recommendedParams?.rpe ?? p.defaultRpe ?? 6), 0) /
      picked.length
    ).toFixed(1);
    setCircuitFeedback(
      `Circuito balanceado de ${picked.length} ejercicios seleccionado (~${totalMin} min · RPE prom. ${avgRpe}). Puedes exportarlo en PDF o enviarlo a tu sesión.`
    );
  };

  const handleBatchUseSelected = () => {
    if (!onUseExercise || selectedExercisesList.length === 0) return;
    selectedExercisesList.forEach((ex) => onUseExercise(normalizeExerciseItem(ex)));
    setCircuitFeedback(
      `${selectedExercisesList.length} ejercicio(s) enviados correctamente.`
    );
  };

  const handleBatchAssignCollection = (collectionId: string) => {
    if (!onAssignToCollection || selectedExercisesList.length === 0) return;
    selectedExercisesList.forEach((ex) => onAssignToCollection(ex.id, collectionId));
    setBatchCollectionMenuOpen(false);
    const colName = collections.find((c) => c.id === collectionId)?.name || 'la colección';
    setCircuitFeedback(
      `${selectedExercisesList.length} ejercicio(s) agregados a "${colName}".`
    );
  };

  const handleSelectAreaCard = (areaId: string | null, subareaId: string | null = null) => {
    setSelectedAreaId(areaId);
    setSelectedSubareaId(subareaId);
    setShowAreasGrid(false);
  };

  return (
    <div className={`fixed inset-0 z-50 flex flex-col overflow-hidden ${shellCls}`}>
      {/* Sticky Full-Window Header */}
      <header
        className={`shrink-0 border-b px-4 py-3.5 sm:px-6 ${
          isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200/80 bg-white shadow-sm'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {activeAreaObj && contextMeta.categoryAreas.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedAreaId(null);
                  setSelectedSubareaId(null);
                  setShowAreasGrid(true);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isDark
                    ? 'border-white/[0.10] bg-[#0B0E14] text-slate-100 hover:border-rose-500'
                    : 'border-slate-200/90 bg-slate-50 text-slate-900 hover:border-rose-500'
                }`}
              >
                <ArrowLeft className="h-4 w-4 text-rose-500" />
                Áreas de {contextMeta.categoryObj?.name || 'Categoría'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isDark
                    ? 'border-white/[0.10] bg-[#0B0E14] text-slate-100 hover:border-rose-500'
                    : 'border-slate-200/90 bg-slate-50 text-slate-900 hover:border-rose-500'
                }`}
              >
                <ArrowLeft className="h-4 w-4 text-rose-500" />
                Volver
              </button>
            )}

            <div
              className="hidden h-10 w-1.5 rounded-full sm:block shrink-0"
              style={{ backgroundColor: activeAreaObj?.color || contextMeta.accent }}
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span
                  className="font-extrabold uppercase tracking-wider"
                  style={{ color: activeAreaObj?.color || contextMeta.accent }}
                >
                  {contextMeta.badge}
                </span>
                <span className={mutedCls}>·</span>
                <span className="font-bold text-rose-500 tabular-nums">
                  {displayedExercises.length} ejercicio(s)
                </span>
                {supportsExplicitModeToggle && (
                  <>
                    <span className={mutedCls}>·</span>
                    <span className={`tabular-nums ${mutedCls}`}>
                      {resolved.explicitExercises.length} vinculados /{' '}
                      {resolved.compatibleExercises.length} compatibles
                    </span>
                  </>
                )}
              </div>
              <h1 className="truncate text-lg font-display font-extrabold tracking-tight sm:text-xl">
                {fullWindowTitle}
              </h1>
              {contextMeta.subtitle && (
                <p className={`truncate text-xs ${mutedCls}`}>{contextMeta.subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {contextMeta.categoryAreas.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAreasGrid((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  showAreasGrid
                    ? 'border-rose-500/60 bg-rose-500/10 text-rose-500'
                    : isDark
                    ? 'border-white/[0.10] hover:border-rose-500'
                    : 'border-slate-200/90 hover:border-rose-500'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 text-rose-500" />
                {showAreasGrid ? 'Ocultar Tarjetas de Áreas' : `Áreas (${contextMeta.categoryAreas.length})`}
              </button>
            )}

            {onNavigateModule && contextMeta.categoryObj && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateModule('entrenamientos', {
                      sportId: contextMeta.categoryObj?.disciplineId,
                      categoryId: contextMeta.categoryObj?.id,
                      areaId: selectedAreaId || undefined,
                      subareaId: selectedSubareaId || undefined,
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    isDark
                      ? 'border-white/[0.10] hover:border-emerald-500'
                      : 'border-slate-200/90 hover:border-emerald-500'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  Training Lab
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateModule('planificaciones', {
                      sportId: contextMeta.categoryObj?.disciplineId,
                      categoryId: contextMeta.categoryObj?.id,
                      areaId: selectedAreaId || undefined,
                      subareaId: selectedSubareaId || undefined,
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    isDark
                      ? 'border-white/[0.10] hover:border-sky-500'
                      : 'border-slate-200/90 hover:border-sky-500'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5 text-sky-400" />
                  Planificación
                </button>
              </>
            )}

            {onCreateNewInContext && !capabilities.isAthleteViewOnly && (
              <button
                type="button"
                onClick={() =>
                  onCreateNewInContext({
                    sportId:
                      contextMeta.categoryObj?.disciplineId ||
                      contextMeta.disciplineObj?.id ||
                      null,
                    categoryId: contextMeta.categoryObj?.id || null,
                    areaId: selectedAreaId,
                    subareaId: selectedSubareaId,
                    blockType: target.kind === 'exercise_block' ? target.categoryName : null,
                    disciplineName:
                      target.kind === 'discipline'
                        ? target.sportName
                        : contextMeta.disciplineObj?.name || null,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm whitespace-nowrap shrink-0 hover:bg-rose-500 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Nuevo Ejercicio
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl p-2 cursor-pointer ${
                isDark ? 'hover:bg-[#182032] text-slate-300' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Cerrar ventana"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 pb-24">
        <div className="mx-auto max-w-7xl space-y-5">
          {/* STAGE 1: Training Areas Cards Grid (when inside Category & Areas Grid active) */}
          {contextMeta.categoryAreas.length > 0 && showAreasGrid && (
            <section className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
              <CrimsonSectionBanner
                title={`Áreas de Entrenamiento · ${contextMeta.categoryObj?.name || contextMeta.title}`}
                subtitle={
                  contextMeta.categoryObj?.objectives
                    ? `Objetivo: ${contextMeta.categoryObj.objectives}`
                    : 'Seleccioná un área para enfocarte en sus ejercicios o elegí «Todas las áreas».'
                }
                icon={<Layers className="h-4 w-4" />}
                helpId="ejercicios.areas_categoria"
              />

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <NeonArenaCard
                  compact
                  eyebrow="CAT · TODAS"
                  title="Todas las Áreas"
                  subtitle="Catálogo completo sin filtrar por área"
                  accentColor="#C83246"
                  imageUrl={resolveSportCardVisual(contextMeta.disciplineObj?.name || contextMeta.title, '#C83246', 0).imageUrl}
                  selected={!selectedAreaId}
                  onClick={() => handleSelectAreaCard(null, null)}
                  topLeftSlot={
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-black/55 border border-white/15 text-rose-400">
                      <Layers className="h-3.5 w-3.5" />
                    </span>
                  }
                  metrics={[
                    { label: 'Ejercicios', value: resolved.allExercises.length, highlight: true },
                    { label: 'Áreas', value: contextMeta.categoryAreas.length },
                  ]}
                />

                {contextMeta.categoryAreas.map((area, areaIdx) => {
                  const active = selectedAreaId === area.id;
                  const counts = areaCountsMap.get(area.id);
                  const visual = resolveSportCardVisual(
                    `${area.name} ${contextMeta.disciplineObj?.name || ''}`,
                    area.color,
                    areaIdx + 1
                  );
                  return (
                    <NeonArenaCard
                      key={area.id}
                      compact
                      eyebrow={area.code}
                      title={area.name}
                      subtitle={area.description || 'Área metodológica de trabajo'}
                      accentColor={visual.accentHex}
                      imageUrl={visual.imageUrl}
                      selected={active}
                      onClick={() => handleSelectAreaCard(area.id, null)}
                      topLeftSlot={
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-black/55 border border-white/15">
                          {renderAreaIcon(area.iconKey, visual.accentHex)}
                        </span>
                      }
                      metrics={[
                        { label: 'Disponibles', value: counts?.allCount ?? 0, highlight: true },
                        { label: 'Vinculados', value: counts?.explicitCount ?? 0 },
                      ]}
                      footerSlot={
                        area.subareas.length > 0 ? (
                          <div
                            className={`border-t px-3.5 py-2 flex flex-wrap gap-x-2.5 gap-y-1 ${
                              isDark ? 'border-white/[0.08] bg-[#0B0E14]/60' : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            {area.subareas.map((sub) => (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectAreaCard(area.id, sub.id);
                                }}
                                className={`text-[10px] font-semibold hover:text-rose-500 cursor-pointer ${mutedCls}`}
                              >
                                {sub.name}
                              </button>
                            ))}
                          </div>
                        ) : undefined
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Active Area Subareas Quick Filter Bar (when an Area is selected) */}
          {activeAreaObj && activeAreaObj.subareas.length > 0 && (
            <div className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${cardCls}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedCls}`}>
                  Subáreas de {activeAreaObj.name}:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSubareaId(null)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                    !selectedSubareaId
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : isDark
                      ? 'border-white/[0.10] text-slate-300'
                      : 'border-slate-200/90 text-slate-700'
                  }`}
                >
                  Todas
                </button>
                {activeAreaObj.subareas.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() =>
                      setSelectedSubareaId(selectedSubareaId === sub.id ? null : sub.id)
                    }
                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                      selectedSubareaId === sub.id
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : isDark
                        ? 'border-white/[0.10] text-slate-300 hover:border-rose-500'
                        : 'border-slate-200/90 text-slate-700 hover:border-rose-500'
                    }`}
                  >
                    {sub.name}
                  </button>
                ))}
              </div>
              {activeAreaObj.description && (
                <span className={`text-[11px] ${mutedCls}`}>{activeAreaObj.description}</span>
              )}
            </div>
          )}

          {/* STAGE 2: Toolbar (View Modes + Search + Smart Filters + Extra Coaching Tools) */}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            {/* Row 1: Search, Filters & View Mode Switcher */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className={`h-4 w-4 absolute left-3 top-2.5 ${mutedCls}`} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar ejercicios (nombre, código, músculo, material)..."
                  className={`${inputCls} w-full pl-9`}
                />
              </div>

              <select
                value={blockFilter}
                onChange={(e) => setBlockFilter(e.target.value)}
                className={inputCls}
                aria-label="Bloque técnico"
              >
                <option value="all">Todos los bloques</option>
                {EXERCISE_BLOCK_TYPES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>

              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                className={inputCls}
                aria-label="Dificultad"
              >
                <option value="all">Todas dificultades</option>
                {EXERCISE_DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={inputCls}
                aria-label="Ordenar ejercicios"
              >
                <option value="default">Orden por defecto</option>
                <option value="name_asc">Nombre (A–Z)</option>
                <option value="rpe_desc">RPE (Mayor a menor)</option>
                <option value="rpe_asc">RPE (Menor a mayor)</option>
                <option value="difficulty">Dificultad</option>
                <option value="favorites">Favoritos primero</option>
              </select>

              {/* View Mode Switcher: Tarjetas | Cuadrícula | Lista | Fichas Completas */}
              <div
                className={`inline-flex rounded-xl border p-0.5 shrink-0 ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-100'
                }`}
                role="group"
                aria-label="Modo de visualización"
              >
                {(
                  [
                    { id: 'tarjetas', label: 'Tarjetas', icon: LayoutGrid },
                    { id: 'cuadricula', label: 'Cuadrícula', icon: Grid3X3 },
                    { id: 'lista', label: 'Lista', icon: List },
                    { id: 'fichas', label: 'Fichas Completas', icon: Maximize2 },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = viewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewMode(mode.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-rose-600 text-white shadow-sm'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Telemetry, Quick Filters & Extra Pro Functions */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2.5 border-t pt-3 ${
                isDark ? 'border-white/[0.08]' : 'border-slate-200'
              }`}
            >
              {/* Quick Filters + Explicit Toggle */}
              <div className="flex flex-wrap items-center gap-1.5">
                {supportsExplicitModeToggle && (
                  <div className="inline-flex rounded-lg border border-white/[0.10] overflow-hidden mr-1">
                    <button
                      type="button"
                      onClick={() => setMatchMode('all_compatible')}
                      className={`px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        matchMode === 'all_compatible'
                          ? 'bg-rose-600 text-white'
                          : isDark
                          ? 'bg-[#0B0E14] text-slate-300'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Todos ({resolved.allExercises.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMatchMode('explicit_only')}
                      className={`px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        matchMode === 'explicit_only'
                          ? 'bg-rose-600 text-white'
                          : isDark
                          ? 'bg-[#0B0E14] text-slate-300'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Vinculados ({resolved.explicitExercises.length})
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setOnlyFavorites((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    onlyFavorites
                      ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                      : isDark
                      ? 'border-white/[0.08] text-slate-300 hover:border-amber-400'
                      : 'border-slate-200/90 text-slate-700 hover:border-amber-400'
                  }`}
                >
                  <Star className={`h-3 w-3 ${onlyFavorites ? 'fill-amber-400' : ''}`} />
                  Favoritos
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyWithMedia((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    onlyWithMedia
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-400'
                      : isDark
                      ? 'border-white/[0.08] text-slate-300 hover:border-cyan-400'
                      : 'border-slate-200/90 text-slate-700 hover:border-cyan-400'
                  }`}
                >
                  <Film className="h-3 w-3" />
                  Con Multimedia
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyBodyweight((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    onlyBodyweight
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : isDark
                      ? 'border-white/[0.08] text-slate-300 hover:border-emerald-400'
                      : 'border-slate-200/90 text-slate-700 hover:border-emerald-400'
                  }`}
                >
                  <Dumbbell className="h-3 w-3" />
                  Sin Material
                </button>
              </div>

              {/* Pro Functions: Area Metrics, Circuit Generator, Select All, Export PDF/CSV */}
              <div className="flex flex-wrap items-center gap-2">
                <span className={`hidden xl:inline font-mono text-[11px] tabular-nums mr-1 ${mutedCls}`}>
                  RPE prom. <strong className="text-rose-500">{areaTelemetry.avgRpe}</strong> ·{' '}
                  {areaTelemetry.muscleGroups} grupos · ~{areaTelemetry.totalMin}m totales
                </span>

                {displayedExercises.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedIds.length === displayedExercises.length) {
                          setSelectedIds([]);
                        } else {
                          setSelectedIds(displayedExercises.map((e) => e.id));
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        isDark
                          ? 'border-white/[0.08] text-slate-300 hover:border-rose-500'
                          : 'border-slate-200/90 text-slate-700 hover:border-rose-500'
                      }`}
                    >
                      {selectedIds.length === displayedExercises.length ? (
                        <CheckSquare className="h-3.5 w-3.5 text-rose-500" />
                      ) : (
                        <Square className="h-3.5 w-3.5" />
                      )}
                      {selectedIds.length === displayedExercises.length
                        ? 'Deseleccionar'
                        : 'Seleccionar todos'}
                    </button>

                    <button
                      type="button"
                      onClick={handleGenerateBalancedCircuit}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      Sugerir Circuito (5 ej.)
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        exportExercisesToPDF(
                          selectedExercisesList.length > 0 ? selectedExercisesList : displayedExercises,
                          fullWindowTitle,
                          contextMeta.subtitle
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        isDark
                          ? 'border-slate-800 text-slate-300 hover:border-rose-400'
                          : 'border-slate-300 text-slate-700 hover:border-rose-400'
                      }`}
                      title="Exportar ejercicios visibles o seleccionados a PDF"
                    >
                      <Download className="h-3.5 w-3.5 text-rose-400" />
                      PDF
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        exportExercisesToCSV(
                          selectedExercisesList.length > 0 ? selectedExercisesList : displayedExercises,
                          fullWindowTitle
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        isDark
                          ? 'border-slate-800 text-slate-300 hover:border-emerald-400'
                          : 'border-slate-300 text-slate-700 hover:border-emerald-400'
                      }`}
                      title="Exportar a CSV para Excel"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                      CSV
                    </button>
                  </>
                )}
              </div>
            </div>

            {circuitFeedback && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-400">
                <span className="font-semibold">{circuitFeedback}</span>
                <button
                  type="button"
                  onClick={() => setCircuitFeedback(null)}
                  className="text-emerald-300 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* STAGE 3: Exercises Display in Selected View Mode */}
          {displayedExercises.length === 0 ? (
            <div className={`rounded-2xl border p-12 text-center space-y-3 ${cardCls}`}>
              <Dumbbell className="mx-auto h-10 w-10 text-rose-500 opacity-75" />
              <p className="text-base font-display font-bold">
                No hay ejercicios visibles con este filtro en {fullWindowTitle}.
              </p>
              <p className={`mx-auto max-w-md text-xs ${mutedCls}`}>
                {matchMode === 'explicit_only' && resolved.compatibleExercises.length > 0
                  ? `Hay ${resolved.compatibleExercises.length} ejercicio(s) compatibles disponibles si activás "Todos".`
                  : 'Creá un ejercicio nuevo directamente en esta área o limpiá los filtros.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {matchMode === 'explicit_only' && resolved.compatibleExercises.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMatchMode('all_compatible')}
                    className="rounded-xl border border-rose-500 px-4 py-2 text-xs font-bold text-rose-500 cursor-pointer"
                  >
                    Ver los {resolved.compatibleExercises.length} compatibles
                  </button>
                )}
                {(onlyFavorites || onlyWithMedia || onlyBodyweight || search || blockFilter !== 'all' || difficultyFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setBlockFilter('all');
                      setDifficultyFilter('all');
                      setOnlyFavorites(false);
                      setOnlyWithMedia(false);
                      setOnlyBodyweight(false);
                    }}
                    className={`rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
                      isDark ? 'border-white/[0.10] text-slate-200' : 'border-slate-200/90 text-slate-800'
                    }`}
                  >
                    Limpiar filtros
                  </button>
                )}
                {onCreateNewInContext && !capabilities.isAthleteViewOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      onCreateNewInContext({
                        sportId:
                          contextMeta.categoryObj?.disciplineId ||
                          contextMeta.disciplineObj?.id ||
                          null,
                        categoryId: contextMeta.categoryObj?.id || null,
                        areaId: selectedAreaId,
                        subareaId: selectedSubareaId,
                        blockType: target.kind === 'exercise_block' ? target.categoryName : null,
                        disciplineName:
                          target.kind === 'discipline'
                            ? target.sportName
                            : contextMeta.disciplineObj?.name || null,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-500 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Crear Ejercicio Aquí
                  </button>
                )}
              </div>
            </div>
          ) : viewMode === 'tarjetas' ? (
            /* VIEW MODE 1: TARJETAS EDITORIALES (3 columns) */
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {displayedExercises.map((rawEx, exIdx) => {
                const ex = normalizeExerciseItem(rawEx);
                const rp = ex.recommendedParams || {};
                const isSelected = selectedIds.includes(ex.id);
                const isExplicit = resolved.explicitIds.has(ex.id);
                const neonVisual = resolveSportCardVisual(
                  `${ex.discipline} ${ex.blockType}`,
                  undefined,
                  exIdx
                );
                const linked = mediaAssets.filter(
                  (m) => ex.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(ex.id)
                );
                const legacy = getEntityMedia(ex.id);
                const hasImg = Boolean(ex.imageUrl) || linked.some((m) => m.mediaType === 'image') || legacy.some((l) => l.kind === 'image');
                const hasVid = Boolean(ex.videoUrl) || linked.some((m) => m.mediaType === 'video') || legacy.some((l) => l.kind === 'video');
                const hasGif = Boolean(ex.gifUrl) || linked.some((m) => m.mediaType === 'gif') || legacy.some((l) => l.kind === 'gif');
                const hasPdf = linked.some((m) => m.mediaType === 'pdf');
                const canEditThis =
                  capabilities.canManageGlobal ||
                  (ex.scope === 'institutional' && capabilities.canManageInstitutional) ||
                  (ex.scope === 'personal' && capabilities.canManagePersonal);

                return (
                  <div
                    key={ex.id}
                    style={{ '--neon-accent': neonVisual.accentHex } as React.CSSProperties}
                    className={`group sp-neon-card flex flex-col justify-between overflow-hidden ${
                      isSelected ? 'ring-2 ring-rose-500/80' : ''
                    }`}
                  >
                    {/* Visual Top Header with Image/Video & Fullscreen */}
                    <ExerciseMediaHeader
                      exercise={ex}
                      mediaAssets={mediaAssets}
                      resolvedUrls={resolvedUrls}
                      variant="card"
                      isDark={isDark}
                      onExpandMedia={() => openExerciseLightbox(ex)}
                      bottomBadgeText={`${ex.code} · ${ex.discipline} · ${ex.difficulty}${
                        supportsExplicitModeToggle ? (isExplicit ? ' · Vinculado' : ' · Compatible') : ''
                      }`}
                      topLeftSlot={
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectId(ex.id);
                          }}
                          className={`rounded-lg p-1 cursor-pointer transition backdrop-blur-sm ${
                            isSelected
                              ? 'bg-rose-600 text-white'
                              : 'bg-black/60 text-white hover:bg-black/80'
                          }`}
                          title="Seleccionar ejercicio"
                        >
                          {isSelected ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                        </button>
                      }
                      topRightSlot={
                        onToggleFavorite ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(ex.id);
                            }}
                            className={`rounded-lg bg-black/60 p-1.5 backdrop-blur-sm transition hover:bg-black/80 cursor-pointer ${
                              ex.isFavorite ? 'text-amber-400' : 'text-white/85 hover:text-white'
                            }`}
                            title="Favorito"
                          >
                            <Star className={`h-3.5 w-3.5 ${ex.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                          </button>
                        ) : undefined
                      }
                    />

                    <div className="flex-1 p-4 flex flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() => setQuickInspectEx(ex)}
                          className="block w-full text-left text-[15px] font-display font-bold leading-snug group-hover:text-rose-500 transition-colors cursor-pointer"
                        >
                          {ex.name}
                        </button>
                        <p className={`mt-0.5 truncate text-[11px] italic ${mutedCls}`}>
                          {ex.nameEn}
                        </p>

                        {/* 2-Column Prescription Strip */}
                        <div
                          className={`my-3 grid grid-cols-2 divide-x border-y py-2.5 ${
                            isDark ? 'border-white/[0.08] divide-white/[0.08]' : 'border-slate-200 divide-slate-200'
                          }`}
                        >
                          <div className="pr-3">
                            <p className={`text-[10px] font-medium ${mutedCls}`}>Prescripción</p>
                            <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-rose-500 tabular-nums">
                              {rp.sets ?? 4}×{rp.reps || ex.targetMetric} · RPE {rp.rpe ?? ex.defaultRpe}
                            </p>
                          </div>
                          <div className="pl-3">
                            <p className={`text-[10px] font-medium ${mutedCls}`}>Patrón · Descanso</p>
                            <p className="mt-0.5 truncate text-xs font-semibold">
                              {ex.movementPattern} · {rp.rest || '90s'}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1 text-[11px]">
                          <p className="truncate">
                            <span className={mutedCls}>Músculos: </span>
                            <span className="font-semibold">{ex.muscleGroup}</span>
                            {(ex.primaryMuscles || []).length > 0 && (
                              <span className={mutedCls}> ({(ex.primaryMuscles || []).join(', ')})</span>
                            )}
                          </p>
                          <p className="truncate">
                            <span className={mutedCls}>Material: </span>
                            <span className="font-medium">{ex.equipment}</span>
                          </p>
                        </div>
                      </div>

                      {(hasImg || hasVid || hasGif || hasPdf) && (
                        <div className="mt-3 flex flex-wrap items-center gap-2.5 font-mono text-[10px] font-semibold">
                          {hasImg && (
                            <span className="inline-flex items-center gap-1 text-cyan-400">
                              <ImageIcon className="h-3 w-3" /> IMG
                            </span>
                          )}
                          {hasVid && (
                            <span className="inline-flex items-center gap-1 text-rose-400">
                              <Video className="h-3 w-3" /> VIDEO
                            </span>
                          )}
                          {hasGif && (
                            <span className="inline-flex items-center gap-1 text-fuchsia-400">
                              <Film className="h-3 w-3" /> GIF
                            </span>
                          )}
                          {hasPdf && (
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <FileText className="h-3 w-3" /> PDF
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div
                      className={`flex items-center justify-between gap-2 border-t px-4 py-2.5 ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setQuickInspectEx(ex)}
                        className="inline-flex items-center gap-2 text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        <span
                          aria-hidden="true"
                          style={{ '--neon-accent': neonVisual.accentHex } as React.CSSProperties}
                          className="sp-neon-arrow-btn h-6 w-6 rounded-full flex items-center justify-center shrink-0"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </span>
                        Ficha completa
                      </button>
                      <div className="flex items-center gap-1">
                        {onEdit && canEditThis && (
                          <button
                            type="button"
                            onClick={() => onEdit(ex)}
                            className={`rounded-lg p-1.5 ${mutedCls} hover:text-amber-400 cursor-pointer`}
                            title="Editar"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {onDuplicate && !capabilities.isAthleteViewOnly && (
                          <button
                            type="button"
                            onClick={() => onDuplicate(ex)}
                            className={`rounded-lg p-1.5 ${mutedCls} hover:text-emerald-400 cursor-pointer`}
                            title="Duplicar"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {onUseExercise && (
                          <button
                            type="button"
                            onClick={() => {
                              onUseExercise(ex);
                              setJustUsedId(ex.id);
                              window.setTimeout(() => {
                                setJustUsedId((prev) => (prev === ex.id ? null : prev));
                              }, 1800);
                            }}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            {justUsedId === ex.id ? 'Agregado ✓' : useExerciseLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'cuadricula' ? (
            /* VIEW MODE 2: CUADRÍCULA COMPACTA (4 columns) */
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displayedExercises.map((rawEx, exIdx) => {
                const ex = normalizeExerciseItem(rawEx);
                const rp = ex.recommendedParams || {};
                const isSelected = selectedIds.includes(ex.id);
                const neonVisual = resolveSportCardVisual(
                  `${ex.discipline} ${ex.blockType}`,
                  undefined,
                  exIdx
                );
                return (
                  <div
                    key={ex.id}
                    style={{ '--neon-accent': neonVisual.accentHex } as React.CSSProperties}
                    className={`group sp-neon-card flex flex-col justify-between overflow-hidden ${
                      isSelected ? 'ring-2 ring-rose-500/80' : ''
                    }`}
                  >
                    <ExerciseMediaHeader
                      exercise={ex}
                      mediaAssets={mediaAssets}
                      resolvedUrls={resolvedUrls}
                      variant="grid"
                      isDark={isDark}
                      onExpandMedia={() => openExerciseLightbox(ex)}
                      bottomBadgeText={`${ex.code} · ${ex.blockType}`}
                      topLeftSlot={
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectId(ex.id);
                          }}
                          className={`rounded-lg p-1 cursor-pointer transition backdrop-blur-sm ${
                            isSelected ? 'bg-rose-600 text-white' : 'bg-black/60 text-white hover:bg-black/80'
                          }`}
                          title="Seleccionar"
                        >
                          {isSelected ? <CheckSquare className="h-3 w-3" /> : <Square className="h-3 w-3" />}
                        </button>
                      }
                      topRightSlot={
                        onToggleFavorite ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(ex.id);
                            }}
                            className={`rounded-lg bg-black/60 p-1 backdrop-blur-sm cursor-pointer ${
                              ex.isFavorite ? 'text-amber-400' : 'text-white/85 hover:text-white'
                            }`}
                            title="Favorito"
                          >
                            <Star className={`h-3 w-3 ${ex.isFavorite ? 'fill-amber-400' : ''}`} />
                          </button>
                        ) : undefined
                      }
                    />

                    <div className="p-3.5 space-y-2 flex-1">
                      <button
                        type="button"
                        onClick={() => setQuickInspectEx(ex)}
                        className="block w-full text-left cursor-pointer"
                      >
                        <h3 className="text-xs font-display font-bold leading-snug break-words group-hover:text-rose-500 transition-colors">
                          {ex.name}
                        </h3>
                        <p className={`mt-1 text-[11px] leading-snug ${mutedCls}`}>
                          {ex.muscleGroup} · {ex.movementPattern}
                        </p>
                      </button>
                    </div>

                    <div
                      className={`flex items-center justify-between gap-2 border-t px-3.5 py-2 font-mono text-[11px] tabular-nums ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <span className="font-bold text-rose-500">
                        {rp.sets ?? 4}×{rp.reps || ex.targetMetric} · RPE {rp.rpe ?? ex.defaultRpe}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickInspectEx(ex)}
                          className="text-[11px] font-sans font-bold text-rose-500 hover:underline cursor-pointer"
                        >
                          Ficha
                        </button>
                        {onUseExercise && (
                          <button
                            type="button"
                            onClick={() => onUseExercise(ex)}
                            className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-sans font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            + Usar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'lista' ? (
            /* VIEW MODE 3: LISTA TÉCNICA */
            <div
              className={`rounded-2xl border overflow-hidden divide-y ${
                isDark ? 'divide-white/[0.06]' : 'divide-slate-200'
              } ${cardCls}`}
            >
              {displayedExercises.map((rawEx) => {
                const ex = normalizeExerciseItem(rawEx);
                const rp = ex.recommendedParams || {};
                const isSelected = selectedIds.includes(ex.id);
                const isExplicit = resolved.explicitIds.has(ex.id);
                const canEditThis =
                  capabilities.canManageGlobal ||
                  (ex.scope === 'institutional' && capabilities.canManageInstitutional) ||
                  (ex.scope === 'personal' && capabilities.canManagePersonal);

                return (
                  <div
                    key={ex.id}
                    className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 py-3 transition-colors ${
                      isSelected
                        ? isDark ? 'bg-rose-500/15' : 'bg-rose-50'
                        : isDark ? 'bg-[#121722] hover:bg-[#182032]' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleSelectId(ex.id)}
                        className={`shrink-0 cursor-pointer ${isSelected ? 'text-rose-500' : mutedCls}`}
                        title="Seleccionar"
                      >
                        {isSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                      </button>

                      <ExerciseMediaHeader
                        exercise={ex}
                        mediaAssets={mediaAssets}
                        resolvedUrls={resolvedUrls}
                        variant="list"
                        isDark={isDark}
                        onExpandMedia={() => openExerciseLightbox(ex)}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                          <span className="font-bold text-rose-500">{ex.code}</span>
                          <span className={mutedCls}>· {ex.discipline} · {ex.category || ex.blockType}</span>
                          {supportsExplicitModeToggle && (
                            <span className={isExplicit ? 'text-emerald-400 font-semibold' : 'text-sky-400'}>
                              · {isExplicit ? 'Vinculado' : 'Compatible'}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuickInspectEx(ex)}
                          className="block text-left text-sm font-display font-bold leading-snug break-words hover:text-rose-500 cursor-pointer"
                        >
                          {ex.name}
                        </button>
                        <p className={`text-[11px] leading-snug ${mutedCls}`}>
                          {ex.muscleGroup} · {ex.movementPattern} · {ex.equipment} · {ex.difficulty}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 shrink-0">
                      <div className="font-mono text-xs tabular-nums text-left lg:text-right">
                        <p className="font-bold text-rose-500">
                          {rp.sets ?? 4}×{rp.reps || ex.targetMetric} · RPE {rp.rpe ?? ex.defaultRpe}/10
                        </p>
                        <p className={`text-[11px] ${mutedCls}`}>
                          Carga: {rp.load || '-'} · Desc: {rp.rest || '90s'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {onToggleFavorite && (
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(ex.id)}
                            className={`rounded-lg p-1.5 cursor-pointer ${ex.isFavorite ? 'text-amber-400' : mutedCls}`}
                            title="Favorito"
                          >
                            <Star className={`h-3.5 w-3.5 ${ex.isFavorite ? 'fill-amber-400' : ''}`} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setQuickInspectEx(ex)}
                          className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-bold text-rose-500 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                        >
                          Ficha completa
                        </button>
                        {onEdit && canEditThis && (
                          <button
                            type="button"
                            onClick={() => onEdit(ex)}
                            className={`rounded-lg p-1.5 ${mutedCls} hover:text-amber-400 cursor-pointer`}
                            title="Editar"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {onUseExercise && (
                          <button
                            type="button"
                            onClick={() => onUseExercise(ex)}
                            className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            {useExerciseLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* VIEW MODE 4: FICHAS COMPLETAS (Full Architectural Technical Dossiers) */
            <div className="space-y-6">
              {displayedExercises.map((rawEx, idx) => {
                const normalized = normalizeExerciseItem(rawEx);
                const rp = normalized.recommendedParams || {};
                const isSelected = selectedIds.includes(normalized.id);
                const isExplicit = resolved.explicitIds.has(normalized.id);
                const linkedAssets = mediaAssets.filter(
                  (m) =>
                    normalized.mediaAssetIds?.includes(m.id) ||
                    m.relatedExerciseIds.includes(normalized.id)
                );
                const legacyMedia = getEntityMedia(normalized.id);
                const progNode = progressions.find((p) => p.exerciseId === normalized.id);
                const prevExercises = (
                  progNode?.previousExerciseIds ||
                  normalized.previousExerciseIds ||
                  []
                )
                  .map((id) => exercises.find((e) => e.id === id))
                  .filter(Boolean) as ExerciseCatalogItem[];
                const nextExercises = (
                  progNode?.nextExerciseIds ||
                  normalized.nextExerciseIds ||
                  []
                )
                  .map((id) => exercises.find((e) => e.id === id))
                  .filter(Boolean) as ExerciseCatalogItem[];
                const linkedVariantDocs = variants
                  .filter(
                    (v) =>
                      v.parentExerciseId === normalized.id ||
                      v.variantExerciseId === normalized.id
                  )
                  .map((v) => {
                    const otherId =
                      v.parentExerciseId === normalized.id
                        ? v.variantExerciseId
                        : v.parentExerciseId;
                    return {
                      link: v,
                      exercise: exercises.find((e) => e.id === otherId),
                    };
                  })
                  .filter((x) => Boolean(x.exercise));

                const canEditThis =
                  capabilities.canManageGlobal ||
                  (normalized.scope === 'institutional' &&
                    capabilities.canManageInstitutional) ||
                  (normalized.scope === 'personal' && capabilities.canManagePersonal);

                const bindings = normalizeBindings(normalized);

                return (
                  <article
                    key={normalized.id}
                    id={`full-ex-card-${normalized.id}`}
                    className={`rounded-2xl border overflow-hidden ${
                      isSelected ? 'border-rose-500 ring-1 ring-rose-500/40' : ''
                    } ${cardCls}`}
                  >
                    {/* Exercise Header Strip */}
                    <div
                      className={`flex flex-wrap items-start justify-between gap-3 border-b px-6 py-4 ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleSelectId(normalized.id)}
                          className={`mt-1 shrink-0 cursor-pointer ${
                            isSelected ? 'text-rose-500' : mutedCls
                          }`}
                          title="Seleccionar ficha"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                            <span className="font-extrabold text-rose-500 tabular-nums">
                              #{String(idx + 1).padStart(2, '0')} · {normalized.code}
                            </span>
                            <span className={mutedCls}>·</span>
                            <span className={`font-semibold ${mutedCls}`}>
                              {normalized.scope === 'global'
                                ? 'Global SportPro'
                                : normalized.scope === 'personal'
                                ? 'Personal'
                                : 'Institucional'}
                            </span>
                            <span className={mutedCls}>·</span>
                            <span
                              className={`font-semibold ${
                                normalized.status === 'borrador'
                                  ? 'text-amber-400'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {normalized.status === 'borrador' ? 'Borrador' : 'Publicado'}
                            </span>
                            {supportsExplicitModeToggle && (
                              <>
                                <span className={mutedCls}>·</span>
                                <span
                                  className={`font-bold ${
                                    isExplicit ? 'text-emerald-400' : 'text-sky-400'
                                  }`}
                                >
                                  {isExplicit ? 'Vinculado a categoría' : 'Compatible'}
                                </span>
                              </>
                            )}
                          </div>

                          <h2 className="mt-1.5 text-lg font-display font-extrabold tracking-tight sm:text-xl">
                            {normalized.name}
                          </h2>
                          <p className={`text-xs italic ${mutedCls}`}>
                            {normalized.nameEn} · {normalized.discipline} ·{' '}
                            {normalized.category || normalized.blockType}
                          </p>
                        </div>
                      </div>

                      <div className="relative flex flex-wrap items-center gap-1.5 shrink-0">
                        {onToggleFavorite && (
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(normalized.id)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              normalized.isFavorite
                                ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                                : isDark
                                ? 'border-slate-700 text-slate-300 hover:border-amber-400'
                                : 'border-slate-300 text-slate-700 hover:border-amber-400'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                normalized.isFavorite ? 'fill-amber-400' : ''
                              }`}
                            />
                            Favorito
                          </button>
                        )}

                        {onBindToCategory &&
                          contextMeta.categoryObj &&
                          !isExplicit &&
                          !capabilities.isAthleteViewOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                onBindToCategory(normalized.id, {
                                  sportId: contextMeta.categoryObj!.disciplineId,
                                  categoryId: contextMeta.categoryObj!.id,
                                  areaId: selectedAreaId || undefined,
                                  subareaId: selectedSubareaId || undefined,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
                            >
                              <Link2 className="h-3.5 w-3.5" />
                              Vincular a {contextMeta.categoryObj.name}
                            </button>
                          )}

                        {onAssignToCollection && collections.length > 0 && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setCollectionMenuExId((prev) =>
                                  prev === normalized.id ? null : normalized.id
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                                isDark
                                  ? 'border-slate-700 text-slate-300 hover:border-sky-400'
                                  : 'border-slate-300 text-slate-700 hover:border-sky-400'
                              }`}
                            >
                              <FolderPlus className="h-3.5 w-3.5 text-sky-400" />
                              Colección
                            </button>
                            {collectionMenuExId === normalized.id && (
                              <div
                                className={`absolute right-0 top-10 z-20 w-56 rounded-xl border p-2 shadow-xl ${
                                  isDark
                                    ? 'border-white/[0.12] bg-[#121722]'
                                    : 'border-slate-200 bg-white'
                                }`}
                              >
                                <p className="mb-1 px-1 text-[10px] font-bold uppercase text-rose-500">
                                  Agregar / quitar colección
                                </p>
                                {collections.map((col) => {
                                  const inside = col.exerciseIds.includes(normalized.id);
                                  return (
                                    <button
                                      key={col.id}
                                      type="button"
                                      onClick={() => {
                                        onAssignToCollection(normalized.id, col.id);
                                        setCollectionMenuExId(null);
                                      }}
                                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-rose-500/10 cursor-pointer"
                                    >
                                      <span className="truncate">{col.name}</span>
                                      {inside && <span className="text-emerald-400">✓</span>}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {onEdit && canEditThis && (
                          <button
                            type="button"
                            onClick={() => onEdit(normalized)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              isDark
                                ? 'border-white/[0.10] hover:border-rose-500'
                                : 'border-slate-200/90 hover:border-rose-500'
                            }`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Editar
                          </button>
                        )}

                        {onDuplicate && !capabilities.isAthleteViewOnly && (
                          <button
                            type="button"
                            onClick={() => onDuplicate(normalized)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              isDark
                                ? 'border-white/[0.10] hover:border-rose-500'
                                : 'border-slate-200/90 hover:border-rose-500'
                            }`}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Duplicar
                          </button>
                        )}

                        {onCreateVariant && !capabilities.isAthleteViewOnly && (
                          <button
                            type="button"
                            onClick={() => onCreateVariant(normalized)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              isDark
                                ? 'border-white/[0.10] hover:border-sky-500'
                                : 'border-slate-200/90 hover:border-sky-500'
                            }`}
                          >
                            <Layers className="h-3.5 w-3.5 text-sky-400" />
                            Variante
                          </button>
                        )}

                        {onInspectModal && (
                          <button
                            type="button"
                            onClick={() => onInspectModal(normalized)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              isDark
                                ? 'border-white/[0.10] hover:border-rose-500'
                                : 'border-slate-200/90 hover:border-rose-500'
                            }`}
                          >
                            Árbol / Modal
                          </button>
                        )}

                        {onUseExercise && (
                          <button
                            type="button"
                            onClick={() => {
                              onUseExercise(normalized);
                              setJustUsedId(normalized.id);
                              window.setTimeout(() => {
                                setJustUsedId((prev) =>
                                  prev === normalized.id ? null : prev
                                );
                              }, 2000);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap"
                          >
                            {justUsedId === normalized.id ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Agregado
                              </>
                            ) : (
                              <>
                                <Dumbbell className="h-3.5 w-3.5" />
                                {useExerciseLabel}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Unified Hairline-Divided 4-Column Taxonomy Strip */}
                    <div
                      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x border-b text-xs ${
                        isDark
                          ? 'border-white/[0.08] divide-white/[0.08] bg-[#0B0E14]'
                          : 'border-slate-200 divide-slate-200 bg-slate-50/40'
                      }`}
                    >
                      <div className="px-5 py-3.5">
                        <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>
                          Clasificación
                        </p>
                        <p className="mt-1 font-bold">{normalized.exerciseType}</p>
                        <p className={`text-[11px] ${mutedCls}`}>
                          Dificultad: {normalized.difficulty} · Nivel: {normalized.level}
                        </p>
                      </div>
                      <div className="px-5 py-3.5">
                        <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>
                          Biomecánica
                        </p>
                        <p className="mt-1 font-bold">{normalized.movementPattern}</p>
                        <p className={`text-[11px] ${mutedCls}`}>
                          {normalized.laterality} ·{' '}
                          {normalized.isBodyweight ? 'Peso corporal' : 'Con carga / equipo'}
                        </p>
                      </div>
                      <div className="px-5 py-3.5">
                        <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>
                          Musculatura
                        </p>
                        <p className="mt-1 font-bold">{normalized.muscleGroup}</p>
                        <p className={`text-[11px] ${mutedCls}`}>
                          Princ: {(normalized.primaryMuscles || []).join(', ')}
                          {(normalized.secondaryMuscles || []).length > 0 &&
                            ` · Sec: ${(normalized.secondaryMuscles || []).join(', ')}`}
                        </p>
                      </div>
                      <div className="px-5 py-3.5">
                        <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>
                          Equipamiento & Objetivos
                        </p>
                        <p className="mt-1 font-bold">{normalized.equipment}</p>
                        <p className={`text-[11px] ${mutedCls}`}>
                          Obj: {normalized.primaryObjective}
                          {(normalized.secondaryObjectives || []).length > 0 &&
                            ` · ${(normalized.secondaryObjectives || []).join(', ')}`}
                        </p>
                      </div>
                    </div>

                    {/* Complete Recommended Parameters Strip */}
                    <div className={`px-6 py-4 border-b space-y-3 text-xs ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold uppercase tracking-wider text-rose-500">
                          Parámetros Recomendados Completos
                        </p>
                        <span className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                          Frecuencia sugerida:{' '}
                          <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                            {rp.frequency || '2x / semana'}
                          </strong>{' '}
                          · PR Ref:{' '}
                          <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                            {normalized.prRecord}
                          </strong>
                        </span>
                      </div>
                      <div
                        className={`rounded-xl border overflow-hidden grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 divide-x divide-y ${
                          isDark
                            ? 'border-white/[0.08] bg-[#0B0E14] divide-white/[0.08]'
                            : 'border-slate-200 bg-slate-50/50 divide-slate-200'
                        }`}
                      >
                        {[
                          { label: 'Series', val: String(rp.sets ?? 4) },
                          { label: 'Reps / Métrica', val: rp.reps || normalized.targetMetric },
                          { label: 'Carga', val: rp.load || '-' },
                          { label: 'Tiempo', val: rp.time || `${normalized.defaultDurationMin} min` },
                          { label: 'Distancia', val: rp.distance || 'N/A' },
                          { label: 'Descanso', val: rp.rest || '90 s' },
                          { label: 'Intensidad', val: rp.intensity || 'Media' },
                          { label: 'RPE', val: `${rp.rpe ?? normalized.defaultRpe}/10` },
                          { label: 'RIR', val: String(rp.rir ?? 2) },
                          { label: 'Tempo', val: rp.tempo || '2-0-X-0' },
                        ].map((cell) => (
                          <div key={cell.label} className="p-2.5">
                            <p className={`text-[10px] uppercase ${mutedCls}`}>{cell.label}</p>
                            <p className="mt-0.5 truncate font-mono text-xs font-bold tabular-nums">
                              {cell.val}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 2-Column Editorial Execution & Guidance */}
                    <div
                      className={`grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x text-xs ${
                        isDark ? 'divide-slate-800/80' : 'divide-slate-200'
                      }`}
                    >
                      <div className="p-6 space-y-4">
                        <div>
                          <p className="font-bold uppercase tracking-wider text-rose-500">
                            Descripción General & Instrucciones
                          </p>
                          <p className="mt-1.5 leading-relaxed">
                            {normalized.description || normalized.instructions}
                          </p>
                          {normalized.instructions &&
                            normalized.description &&
                            normalized.instructions !== normalized.description && (
                              <p className={`mt-1 leading-relaxed ${mutedCls}`}>
                                {normalized.instructions}
                              </p>
                            )}
                        </div>
                        <div>
                          <p className="font-bold uppercase tracking-wider text-sky-400">
                            Posición Inicial
                          </p>
                          <p className="mt-1 leading-relaxed">{normalized.initialPosition}</p>
                        </div>
                        <div>
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-cyan-400">
                            <Wind className="h-3.5 w-3.5" />
                            Respiración
                          </p>
                          <p className="mt-1 leading-relaxed">{normalized.breathing}</p>
                        </div>
                        <div className={`border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-400">
                            <Activity className="h-3.5 w-3.5" />
                            Recomendaciones Técnicas
                          </p>
                          <p className="mt-1.5 leading-relaxed">
                            {normalized.technicalRecommendations}
                          </p>
                        </div>
                      </div>

                      <div className="p-6 space-y-4">
                        <div>
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Ejecución Paso a Paso
                          </p>
                          <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                            {(normalized.stepByStep || []).map((st, sIdx) => (
                              <li key={sIdx} className="leading-relaxed">
                                {st}
                              </li>
                            ))}
                          </ol>
                        </div>
                        <div>
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-400">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Errores Frecuentes
                          </p>
                          <ul className="mt-1.5 list-disc space-y-1 pl-4">
                            {(normalized.commonErrors || []).map((err, eIdx) => (
                              <li key={eIdx}>{err}</li>
                            ))}
                          </ul>
                        </div>
                        <div className={`border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-400">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Precauciones y Contraindicaciones
                          </p>
                          <p className="mt-1.5 leading-relaxed">{normalized.precautions}</p>
                        </div>
                      </div>
                    </div>

                    {/* Full Multimedia Gallery */}
                    {(normalized.imageUrl ||
                      normalized.gifUrl ||
                      normalized.videoUrl ||
                      linkedAssets.length > 0 ||
                      legacyMedia.length > 0) && (
                      <div
                        className={`border-t px-6 py-4 text-xs ${
                          isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50/40'
                        }`}
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-rose-500">
                            <Film className="h-4 w-4" />
                            Multimedia del Ejercicio
                          </p>
                          <button
                            type="button"
                            onClick={() => openExerciseLightbox(normalized)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                            Pantalla grande
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          {normalized.imageUrl && (
                            <button
                              type="button"
                              onClick={() => openExerciseLightbox(normalized, normalized.imageUrl)}
                              className={`group relative overflow-hidden rounded-xl border text-left cursor-pointer ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                            >
                              <img
                                src={normalized.imageUrl}
                                alt={normalized.name}
                                className="h-40 w-full object-cover transition-transform group-hover:scale-105"
                              />
                              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                <Maximize2 className="h-3 w-3" /> Ampliar
                              </span>
                              <div className="p-2 text-[11px] font-semibold">
                                Imagen demostrativa
                              </div>
                            </button>
                          )}
                          {normalized.gifUrl && (
                            <button
                              type="button"
                              onClick={() => openExerciseLightbox(normalized, normalized.gifUrl)}
                              className={`group relative overflow-hidden rounded-xl border text-left cursor-pointer ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                            >
                              <img
                                src={normalized.gifUrl}
                                alt={`${normalized.name} GIF`}
                                className="h-40 w-full object-cover transition-transform group-hover:scale-105"
                              />
                              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                <Maximize2 className="h-3 w-3" /> Ampliar
                              </span>
                              <div className="p-2 text-[11px] font-semibold text-fuchsia-400">
                                GIF Animado
                              </div>
                            </button>
                          )}
                          {normalized.videoUrl && (
                            <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                              <div className="relative">
                                <video
                                  src={normalized.videoUrl}
                                  controls
                                  className="h-40 w-full bg-black object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={() => openExerciseLightbox(normalized, normalized.videoUrl)}
                                  className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                                >
                                  <Maximize2 className="h-3 w-3" /> Pantalla grande
                                </button>
                              </div>
                              <div className="p-2 text-[11px] font-semibold text-rose-400">
                                Video técnico
                              </div>
                            </div>
                          )}
                          {linkedAssets.map((asset) => {
                            const src = resolvedUrls[asset.id] || asset.downloadUrl;
                            return (
                              <div
                                key={asset.id}
                                className={`overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                              >
                                {asset.mediaType === 'video' ? (
                                  <div className="relative">
                                    <video
                                      src={src}
                                      controls
                                      className="h-40 w-full bg-black object-contain"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => openExerciseLightbox(normalized, src)}
                                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                                    >
                                      <Maximize2 className="h-3 w-3" /> Pantalla grande
                                    </button>
                                  </div>
                                ) : asset.mediaType === 'pdf' ? (
                                  <a
                                    href={src}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex h-40 flex-col items-center justify-center gap-2 bg-slate-900/40 p-4 text-center hover:bg-slate-900/60"
                                  >
                                    <FileText className="h-9 w-9 text-emerald-400" />
                                    <span className="font-semibold">PDF Técnico</span>
                                    <span className={`text-[10px] ${mutedCls}`}>
                                      {asset.fileName}
                                    </span>
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openExerciseLightbox(normalized, src)}
                                    className="group relative block w-full cursor-pointer"
                                  >
                                    <img
                                      src={src}
                                      alt={asset.title}
                                      className="h-40 w-full object-cover transition-transform group-hover:scale-105"
                                    />
                                    <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                      <Maximize2 className="h-3 w-3" /> Ampliar
                                    </span>
                                  </button>
                                )}
                                <div className="p-2">
                                  <p className="truncate font-semibold">{asset.title}</p>
                                </div>
                              </div>
                            );
                          })}
                          {legacyMedia.map((att) => (
                            <div
                              key={att.id}
                              className={`overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}
                            >
                              {att.kind === 'video' && att.dataUrl ? (
                                <div className="relative">
                                  <video
                                    src={att.dataUrl}
                                    controls
                                    className="h-40 w-full bg-black object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => openExerciseLightbox(normalized, att.dataUrl)}
                                    className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                                  >
                                    <Maximize2 className="h-3 w-3" /> Pantalla grande
                                  </button>
                                </div>
                              ) : att.dataUrl ? (
                                <button
                                  type="button"
                                  onClick={() => openExerciseLightbox(normalized, att.dataUrl)}
                                  className="group relative block w-full cursor-pointer"
                                >
                                  <img
                                    src={att.dataUrl}
                                    alt={att.name}
                                    className="h-40 w-full object-cover transition-transform group-hover:scale-105"
                                  />
                                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    <Maximize2 className="h-3 w-3" /> Ampliar
                                  </span>
                                </button>
                              ) : (
                                <div className="flex h-40 items-center justify-center p-3 text-center text-[11px]">
                                  {att.name}
                                </div>
                              )}
                              <div className="p-2">
                                <p className="truncate font-semibold">{att.name}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Progressions + Variants + Tags + Bindings */}
                    <div
                      className={`grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x border-t text-xs ${
                        isDark
                          ? 'border-slate-800/80 divide-slate-800/80'
                          : 'border-slate-200 divide-slate-200'
                      }`}
                    >
                      <div className="p-5 space-y-2.5">
                        <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-sky-400">
                          <GitBranch className="h-4 w-4" />
                          Progresión ({progNode?.level || normalized.progressionLevel})
                        </p>
                        {prevExercises.length > 0 || nextExercises.length > 0 ? (
                          <div className="space-y-1.5">
                            {prevExercises.length > 0 && (
                              <p className={mutedCls}>
                                Anteriores:{' '}
                                <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                                  {prevExercises.map((p) => p.name).join(' · ')}
                                </strong>
                              </p>
                            )}
                            {nextExercises.length > 0 && (
                              <p className={mutedCls}>
                                Siguientes:{' '}
                                <strong className="text-emerald-400">
                                  {nextExercises.map((n) => n.name).join(' · ')}
                                </strong>
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className={mutedCls}>
                            Progresión sugerida: {normalized.progressionLabel}
                          </p>
                        )}

                        {bindings.length > 0 && (
                          <div
                            className={`pt-2 border-t flex flex-wrap gap-x-3 gap-y-1 ${
                              isDark ? 'border-slate-800/60' : 'border-slate-200'
                            }`}
                          >
                            {bindings.map((b, bIdx) => {
                              const resolvedCat = resolveCanonicalCategoryName(
                                b.categoryId,
                                undefined,
                                categories
                              );
                              const area = areas.find((a) => a.id === b.areaId);
                              return (
                                <span
                                  key={`${b.categoryId}_${b.areaId || ''}_${bIdx}`}
                                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                                >
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{
                                      backgroundColor:
                                        resolvedCat.color || area?.color || '#C83246',
                                    }}
                                  />
                                  {b.categoryId ? resolvedCat.name : 'General'}
                                  {area ? ` · ${area.name}` : ''}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="p-5 space-y-2.5">
                        <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-violet-400">
                          <Layers className="h-4 w-4" />
                          Variantes & Etiquetas
                        </p>
                        {linkedVariantDocs.length > 0 && (
                          <p className="text-[11px] font-semibold text-violet-300">
                            {linkedVariantDocs
                              .map(({ link, exercise: vx }) => `${vx?.name} (${link.relationLabel})`)
                              .join(' · ')}
                          </p>
                        )}
                        <ul className="list-disc space-y-1 pl-4">
                          {(normalized.variants || []).map((v, vIdx) => (
                            <li key={vIdx}>{v}</li>
                          ))}
                        </ul>
                        {(normalized.tags || []).length > 0 && (
                          <div
                            className={`flex flex-wrap gap-x-2.5 gap-y-1 pt-1 font-mono text-[10px] ${mutedCls}`}
                          >
                            {normalized.tags?.map((t) => (
                              <span key={t}>#{t}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Batch Action Bar when exercises are selected */}
      {selectedExercisesList.length > 0 && (
        <div
          className={`shrink-0 border-t px-4 py-3 sm:px-6 ${
            isDark
              ? 'border-white/[0.08] bg-[#121722]/95 backdrop-blur'
              : 'border-slate-200 bg-white/95 shadow-lg backdrop-blur'
          }`}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-mono font-extrabold text-rose-500 tabular-nums">
                {selectedExercisesList.length} seleccionado(s)
              </span>
              <span className={`font-mono tabular-nums ${mutedCls}`}>
                ~{selectedTelemetry.totalMin} min · RPE prom. {selectedTelemetry.avgRpe}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className={`text-[11px] font-semibold hover:underline cursor-pointer ${mutedCls}`}
              >
                Limpiar
              </button>
            </div>

            <div className="relative flex flex-wrap items-center gap-2">
              {onAssignToCollection && collections.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setBatchCollectionMenuOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      isDark ? 'border-white/[0.10] hover:border-sky-400' : 'border-slate-200/90 hover:border-sky-400'
                    }`}
                  >
                    <FolderPlus className="h-3.5 w-3.5 text-sky-400" />
                    Guardar en Colección
                  </button>
                  {batchCollectionMenuOpen && (
                    <div
                      className={`absolute bottom-10 right-0 z-30 w-56 rounded-xl border p-2 shadow-xl ${
                        isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <p className="mb-1 px-1 text-[10px] font-bold uppercase text-rose-500">
                        Agregar selección a:
                      </p>
                      {collections.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => handleBatchAssignCollection(col.id)}
                          className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-rose-500/10 cursor-pointer"
                        >
                          <span className="truncate">{col.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  exportExercisesToPDF(
                    selectedExercisesList,
                    `${fullWindowTitle} (Selección)`,
                    contextMeta.subtitle
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  isDark ? 'border-white/[0.10] hover:border-rose-400' : 'border-slate-200/90 hover:border-rose-400'
                }`}
              >
                <Download className="h-3.5 w-3.5 text-rose-400" />
                Exportar PDF ({selectedExercisesList.length})
              </button>

              {onUseExercise && (
                <button
                  type="button"
                  onClick={handleBatchUseSelected}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Usar los {selectedExercisesList.length} ejercicios
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Complete Full Exercise Detail Modal (all technical specs, multimedia, progressions, variants & actions) */}
      {quickInspectEx && (() => {
        const ex = normalizeExerciseItem(quickInspectEx);
        const rp = ex.recommendedParams || {};
        const mediaSum = resolveExerciseMediaSummary(ex, mediaAssets, resolvedUrls);
        const linkedAssets = mediaAssets.filter(
          (m) => ex.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(ex.id)
        );
        const legacyMedia = getEntityMedia(ex.id);
        const progNode = progressions.find((p) => p.exerciseId === ex.id);
        const prevExercises = (progNode?.previousExerciseIds || ex.previousExerciseIds || [])
          .map((id) => exercises.find((e) => e.id === id))
          .filter(Boolean) as ExerciseCatalogItem[];
        const nextExercises = (progNode?.nextExerciseIds || ex.nextExerciseIds || [])
          .map((id) => exercises.find((e) => e.id === id))
          .filter(Boolean) as ExerciseCatalogItem[];
        const linkedVariantDocs = variants
          .filter((v) => v.parentExerciseId === ex.id || v.variantExerciseId === ex.id)
          .map((v) => {
            const otherId = v.parentExerciseId === ex.id ? v.variantExerciseId : v.parentExerciseId;
            return {
              link: v,
              exercise: exercises.find((e) => e.id === otherId),
            };
          })
          .filter((x) => Boolean(x.exercise));
        const bindings = normalizeBindings(ex);
        const canEditThis =
          capabilities.canManageGlobal ||
          (ex.scope === 'institutional' && capabilities.canManageInstitutional) ||
          (ex.scope === 'personal' && capabilities.canManagePersonal);

        return (
          <div
            className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
            onClick={() => setQuickInspectEx(null)}
          >
            <div
              className={`flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${cardCls}`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sticky Header */}
              <div
                className={`flex flex-wrap items-start justify-between gap-3 border-b px-6 py-4 ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className="rounded bg-rose-500/15 px-2 py-0.5 font-extrabold text-rose-500">
                      {ex.code}
                    </span>
                    <span className={`font-semibold ${mutedCls}`}>
                      {ex.scope === 'global'
                        ? 'Global SportPro'
                        : ex.scope === 'personal'
                        ? 'Personal'
                        : 'Institucional'}
                    </span>
                    <span className={mutedCls}>·</span>
                    <span className={ex.status === 'borrador' ? 'text-amber-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                      {ex.status === 'borrador' ? 'Borrador' : 'Publicado'}
                    </span>
                    <span className={mutedCls}>· {ex.difficulty} · Nivel {ex.level}</span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-display font-extrabold tracking-tight">{ex.name}</h2>
                  <p className={`text-xs italic ${mutedCls}`}>
                    {ex.nameEn} · {ex.discipline} · {ex.category || ex.blockType}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onToggleFavorite && (
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(ex.id)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        ex.isFavorite
                          ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                          : isDark
                          ? 'border-white/[0.10] text-slate-300 hover:border-amber-400'
                          : 'border-slate-200/90 text-slate-700 hover:border-amber-400'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${ex.isFavorite ? 'fill-amber-400' : ''}`} />
                      Favorito
                    </button>
                  )}
                  {onEdit && canEditThis && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuickInspectEx(null);
                        onEdit(ex);
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        isDark ? 'border-white/[0.10] hover:border-rose-500' : 'border-slate-200/90 hover:border-rose-500'
                      }`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Editar
                    </button>
                  )}
                  {onDuplicate && !capabilities.isAthleteViewOnly && (
                    <button
                      type="button"
                      onClick={() => onDuplicate(ex)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        isDark ? 'border-white/[0.10] hover:border-emerald-400' : 'border-slate-200/90 hover:border-emerald-500'
                      }`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicar
                    </button>
                  )}
                  {onUseExercise && (
                    <button
                      type="button"
                      onClick={() => {
                        onUseExercise(ex);
                        setQuickInspectEx(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                    >
                      <Dumbbell className="h-3.5 w-3.5" />
                      {useExerciseLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setQuickInspectEx(null)}
                    className={`rounded-lg p-1.5 cursor-pointer ${
                      isDark ? 'hover:bg-[#182032] text-slate-300' : 'hover:bg-slate-200 text-slate-700'
                    }`}
                    title="Cerrar ficha"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Complete Body */}
              <div className="flex-1 overflow-y-auto space-y-5 p-6 text-xs">
                {/* 4-Column Taxonomy Strip */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className={`rounded-xl border p-3.5 ${boxCls}`}>
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Clasificación</p>
                    <p className="mt-1 font-bold">{ex.exerciseType}</p>
                    <p className={mutedCls}>
                      Bloque: {ex.category || ex.blockType} · {ex.difficulty}
                    </p>
                  </div>
                  <div className={`rounded-xl border p-3.5 ${boxCls}`}>
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Biomecánica</p>
                    <p className="mt-1 font-bold">{ex.movementPattern}</p>
                    <p className={mutedCls}>
                      {ex.laterality} · {ex.isBodyweight ? 'Peso corporal' : 'Con carga / equipo'}
                    </p>
                  </div>
                  <div className={`rounded-xl border p-3.5 ${boxCls}`}>
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Musculatura</p>
                    <p className="mt-1 font-bold">{ex.muscleGroup}</p>
                    <p className={mutedCls}>
                      Princ: {(ex.primaryMuscles || []).join(', ')}
                      {(ex.secondaryMuscles || []).length > 0 && ` · Sec: ${(ex.secondaryMuscles || []).join(', ')}`}
                    </p>
                  </div>
                  <div className={`rounded-xl border p-3.5 ${boxCls}`}>
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Equipamiento & Objetivos</p>
                    <p className="mt-1 font-bold">{ex.equipment || 'Sin material'}</p>
                    <p className={mutedCls}>
                      Obj: {ex.primaryObjective}
                      {(ex.secondaryObjectives || []).length > 0 && ` · ${(ex.secondaryObjectives || []).join(', ')}`}
                    </p>
                  </div>
                </div>

                {/* Multimedia Gallery with Images, GIFs, Videos, PDFs & Fullscreen */}
                <div className={`rounded-2xl border p-4 ${boxCls}`}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-rose-500">
                      <Film className="h-4 w-4" />
                      Multimedia Demostrativa (Imágenes y Videos)
                    </p>
                    <button
                      type="button"
                      onClick={() => openExerciseLightbox(ex)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      Ver en pantalla grande
                    </button>
                  </div>

                  {mediaSum.items.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {mediaSum.items.map((item) => (
                        <div
                          key={item.id}
                          className={`overflow-hidden rounded-xl border ${
                            isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'
                          }`}
                        >
                          {item.kind === 'video' ? (
                            <div className="relative">
                              <video src={item.url} controls className="h-44 w-full bg-black object-contain" />
                              <button
                                type="button"
                                onClick={() => openExerciseLightbox(ex, item.url)}
                                className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                              >
                                <Maximize2 className="h-3 w-3" /> Pantalla grande
                              </button>
                            </div>
                          ) : item.kind === 'pdf' ? (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex h-44 flex-col items-center justify-center gap-2 bg-slate-900/30 p-4 text-center hover:bg-slate-900/50"
                            >
                              <FileText className="h-9 w-9 text-emerald-400" />
                              <span className="font-semibold">Abrir PDF Técnico</span>
                              <span className={`text-[10px] ${mutedCls}`}>{item.subtitle || item.title}</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openExerciseLightbox(ex, item.url)}
                              className="group relative block w-full text-left cursor-pointer"
                            >
                              <img
                                src={item.url}
                                alt={item.title}
                                className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-[10px] font-bold text-white">
                                <Maximize2 className="h-3 w-3" /> Pantalla grande
                              </span>
                            </button>
                          )}
                          <div className="p-2.5">
                            <p className="truncate font-semibold">{item.title}</p>
                            {item.subtitle && <p className={`truncate text-[10px] ${mutedCls}`}>{item.subtitle}</p>}
                          </div>
                        </div>
                      ))}
                      {linkedAssets.length === 0 && legacyMedia.length === 0 && !ex.imageUrl && !ex.gifUrl && null}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openExerciseLightbox(ex)}
                      className={`group relative block w-full overflow-hidden rounded-xl border text-left cursor-pointer ${
                        isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <img
                        src={mediaSum.referenceFallback.url}
                        alt={ex.name}
                        className="h-52 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2.5 py-1 text-[11px] font-bold text-white">
                        <Maximize2 className="h-3.5 w-3.5" /> Pantalla grande
                      </span>
                      <div className="absolute inset-x-4 bottom-3 text-white">
                        <p className="font-mono text-[10px] font-bold uppercase text-rose-500">
                          Vista de referencia · {ex.discipline}
                        </p>
                        <p className="text-sm font-bold">{mediaSum.referenceFallback.subtitle}</p>
                      </div>
                    </button>
                  )}
                </div>

                {/* All 10 Recommended Parameters + Frequency & PR */}
                <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold uppercase tracking-wider text-rose-500">
                      Parámetros Recomendados Completos
                    </p>
                    <span className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                      Frecuencia: <strong className={isDark ? 'text-slate-100' : 'text-slate-900'}>{rp.frequency || '2x / semana'}</strong> · PR Ref:{' '}
                      <strong className={isDark ? 'text-slate-100' : 'text-slate-900'}>{ex.prRecord}</strong>
                    </span>
                  </div>
                  <div
                    className={`rounded-xl border overflow-hidden grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 divide-x divide-y ${
                      isDark
                        ? 'border-white/[0.08] bg-[#121722] divide-white/[0.08]'
                        : 'border-slate-200 bg-white divide-slate-200'
                    }`}
                  >
                    {[
                      { label: 'Series', val: String(rp.sets ?? 4) },
                      { label: 'Reps / Métrica', val: rp.reps || ex.targetMetric },
                      { label: 'Carga', val: rp.load || '-' },
                      { label: 'Tiempo', val: rp.time || `${ex.defaultDurationMin} min` },
                      { label: 'Distancia', val: rp.distance || 'N/A' },
                      { label: 'Descanso', val: rp.rest || '90 s' },
                      { label: 'Intensidad', val: rp.intensity || 'Media' },
                      { label: 'RPE', val: `${rp.rpe ?? ex.defaultRpe}/10` },
                      { label: 'RIR', val: String(rp.rir ?? 2) },
                      { label: 'Tempo', val: rp.tempo || '2-0-X-0' },
                    ].map((c) => (
                      <div key={c.label} className="p-2.5">
                        <p className={`text-[10px] uppercase ${mutedCls}`}>{c.label}</p>
                        <p className="mt-0.5 truncate font-mono text-xs font-bold tabular-nums">{c.val}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Execution, Technical Guidance, Step-by-Step, Errors & Precautions */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                    <div>
                      <p className="font-bold uppercase tracking-wider text-rose-500">
                        Descripción General & Instrucciones
                      </p>
                      <p className="mt-1.5 leading-relaxed">{ex.description || ex.instructions}</p>
                      {ex.instructions && ex.description && ex.instructions !== ex.description && (
                        <p className={`mt-1 leading-relaxed ${mutedCls}`}>{ex.instructions}</p>
                      )}
                    </div>
                    <div>
                      <p className="font-bold uppercase tracking-wider text-sky-400">Posición Inicial</p>
                      <p className="mt-1 leading-relaxed">{ex.initialPosition}</p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-cyan-400">
                        <Wind className="h-3.5 w-3.5" />
                        Respiración
                      </p>
                      <p className="mt-1 leading-relaxed">{ex.breathing}</p>
                    </div>
                    <div className={`border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                      <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-400">
                        <Activity className="h-3.5 w-3.5" />
                        Recomendaciones Técnicas
                      </p>
                      <p className="mt-1 leading-relaxed">{ex.technicalRecommendations}</p>
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-4 space-y-3 ${boxCls}`}>
                    <div>
                      <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ejecución Paso a Paso
                      </p>
                      <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                        {(ex.stepByStep || []).map((st, idx) => (
                          <li key={idx} className="leading-relaxed">{st}</li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Errores Frecuentes
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4">
                        {(ex.commonErrors || []).map((err, idx) => (
                          <li key={idx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                    <div className={`border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                      <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-400">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Precauciones y Contraindicaciones
                      </p>
                      <p className="mt-1 leading-relaxed">{ex.precautions}</p>
                    </div>
                  </div>
                </div>

                {/* Progressions, Variants, Bindings & Tags */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className={`rounded-2xl border p-4 space-y-2.5 ${boxCls}`}>
                    <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-sky-400">
                      <GitBranch className="h-4 w-4" />
                      Progresión ({progNode?.level || ex.progressionLevel})
                    </p>
                    {prevExercises.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={mutedCls}>Anteriores:</span>
                        {prevExercises.map((pe) => (
                          <button
                            key={pe.id}
                            type="button"
                            onClick={() => setQuickInspectEx(pe)}
                            className="rounded-lg border border-white/[0.10] px-2 py-0.5 text-[11px] font-semibold hover:border-rose-500 cursor-pointer"
                          >
                            ← {pe.name}
                          </button>
                        ))}
                      </div>
                    )}
                    {nextExercises.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={mutedCls}>Siguientes:</span>
                        {nextExercises.map((ne) => (
                          <button
                            key={ne.id}
                            type="button"
                            onClick={() => setQuickInspectEx(ne)}
                            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 hover:border-emerald-400 cursor-pointer"
                          >
                            → {ne.name}
                          </button>
                        ))}
                      </div>
                    )}
                    {prevExercises.length === 0 && nextExercises.length === 0 && (
                      <p className={mutedCls}>Progresión sugerida: {ex.progressionLabel}</p>
                    )}

                    {bindings.length > 0 && (
                      <div className={`pt-2 border-t flex flex-wrap gap-x-3 gap-y-1 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
                        {bindings.map((b, bIdx) => {
                          const resolvedCat = resolveCanonicalCategoryName(b.categoryId, undefined, categories);
                          const area = areas.find((a) => a.id === b.areaId);
                          return (
                            <span key={`${b.categoryId}_${b.areaId || ''}_${bIdx}`} className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: resolvedCat.color || area?.color || '#C83246' }}
                              />
                              {b.categoryId ? resolvedCat.name : 'General'}
                              {area ? ` · ${area.name}` : ''}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className={`rounded-2xl border p-4 space-y-2.5 ${boxCls}`}>
                    <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-violet-400">
                      <Layers className="h-4 w-4" />
                      Variantes & Etiquetas
                    </p>
                    {linkedVariantDocs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {linkedVariantDocs.map(({ link, exercise: vx }) => (
                          <button
                            key={link.id}
                            type="button"
                            onClick={() => vx && setQuickInspectEx(vx)}
                            className="rounded-lg border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 text-[11px] font-semibold text-violet-300 hover:border-violet-400 cursor-pointer"
                          >
                            {vx?.name} ({link.relationLabel})
                          </button>
                        ))}
                      </div>
                    )}
                    <ul className="list-disc space-y-1 pl-4">
                      {(ex.variants || []).map((v, idx) => (
                        <li key={idx}>{v}</li>
                      ))}
                    </ul>
                    {(ex.tags || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[10px]">
                        {ex.tags?.map((t) => (
                          <span key={t} className={`rounded border px-1.5 py-0.5 ${isDark ? 'border-white/[0.10]' : 'border-slate-300'}`}>
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Fullscreen Media Lightbox (Images, GIFs & Videos) */}
      <ExerciseMediaLightboxModal
        isOpen={Boolean(lightboxData)}
        title={lightboxData?.title || ''}
        subtitle={lightboxData?.subtitle}
        items={lightboxData?.items || []}
        initialIndex={lightboxData?.initialIndex ?? 0}
        onClose={() => setLightboxData(null)}
      />
    </div>
  );
};
