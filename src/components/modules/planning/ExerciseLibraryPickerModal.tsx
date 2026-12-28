import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Dumbbell,
  FileText,
  Film,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Link2,
  Maximize2,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../../lib/mediaUtils';
import {
  PlanningMediaAsset,
  formatBytes,
  resolveMediaPreviewUrl,
  uploadPlanningMediaAsset,
  validateMediaFile,
} from '../../../lib/planningMedia';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { ExerciseMediaLightboxModal } from '../exercises/ExerciseMediaLightboxModal';
import { getEmbedVideoInfo, resolveExerciseMediaSummary } from '../exercises/exerciseMediaHelper';
import { syncExerciseToFirestore } from '../../../lib/exerciseLibraryUtils';
import {
  EXERCISE_BLOCK_TYPES,
  EXERCISE_DIFFICULTIES,
  EXERCISE_TYPES_CATALOG,
  ExerciseBlockType,
  ExerciseCatalogItem,
  ExerciseDifficulty,
  ExerciseType,
  MOVEMENT_PATTERNS_CATALOG,
  SPORTS_DISCIPLINES_CATALOG,
  TRAINING_OBJECTIVES_CATALOG,
  normalizeExerciseItem,
} from '../../../lib/planningUtils';
import { loadExerciseLibraryProStore } from '../../../lib/exerciseLibraryUtils';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  doesItemMatchTaxonomyFilter,
  getAreasForCategory,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';

interface ExerciseLibraryPickerModalProps {
  isOpen: boolean;
  isDark: boolean;
  institutionId: string;
  exercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  targetBlockName: string;
  multiSelectMode?: boolean;
  centralDisciplines?: DisciplineRecord[];
  centralCategories?: CategoryDivisionRecord[];
  centralAreas?: TrainingAreaRecord[];
  preferredSportId?: string | null;
  preferredCategoryId?: string | null;
  preferredAreaId?: string | null;
  onClose: () => void;
  onSelectExercise: (exercise: ExerciseCatalogItem) => void;
  onSelectMultiple?: (exercises: ExerciseCatalogItem[]) => void;
  onToggleFavorite: (exerciseId: string) => void;
  onCreateCustomExercise: (exercise: ExerciseCatalogItem) => void;
  onAddMediaAssets?: (assets: PlanningMediaAsset[]) => void;
}

export const ExerciseLibraryPickerModal: React.FC<ExerciseLibraryPickerModalProps> = ({
  isOpen,
  isDark,
  institutionId,
  exercises,
  mediaAssets,
  targetBlockName,
  multiSelectMode = false,
  centralDisciplines = [],
  centralCategories = [],
  centralAreas = [],
  preferredSportId = null,
  preferredCategoryId = null,
  preferredAreaId = null,
  onClose,
  onSelectExercise,
  onSelectMultiple,
  onToggleFavorite,
  onCreateCustomExercise,
  onAddMediaAssets,
}) => {
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [involvedFilter, setInvolvedFilter] = useState('all');
  const [sportFilter, setSportFilter] = useState('all');
  const [objectiveFilter, setObjectiveFilter] = useState('all');
  const [equipmentFilter, setEquipmentFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [patternFilter, setPatternFilter] = useState('all');
  const [lateralityFilter, setLateralityFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [onlyPreferredCategory, setOnlyPreferredCategory] = useState(false);
  const [bodyweightOnly, setBodyweightOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [recentOnly, setRecentOnly] = useState(false);

  const [inspectedId, setInspectedId] = useState<string>(exercises[0]?.id || '');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [showCreateCustom, setShowCreateCustom] = useState(false);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const headerFileInputRef = useRef<HTMLInputElement | null>(null);
  const [headerUploading, setHeaderUploading] = useState(false);

  const handleHeaderFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setHeaderUploading(true);
    try {
      const added: PlanningMediaAsset[] = [];
      for (const file of Array.from(files)) {
        const val = validateMediaFile(file, 80);
        if (!val.valid) continue;
        const localId = `picker_hdr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const uploaded = await uploadPlanningMediaAsset({
          localId,
          file,
          institutionId,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: `Importado para bloque ${targetBlockName}`,
          folderId: 'folder_exercises',
          sport: 'Multi-deporte',
          category: targetBlockName,
          tags: [targetBlockName],
          relatedExerciseIds: [],
          uploadedByName: 'Cuerpo Técnico',
          maxFileSizeMB: 80,
          onProgress: () => undefined,
        });
        added.push(uploaded);
      }
      if (added.length > 0) {
        onAddMediaAssets?.(added);
      }
    } finally {
      setHeaderUploading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setCategoryFilter('all');
    setAreaFilter('all');
    setOnlyPreferredCategory(false);
  }, [isOpen, preferredCategoryId]);

  const toggleBatchId = (id: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmBatch = () => {
    const picked = selectedBatchIds
      .map((id) => normalizedList.find((e) => e.id === id))
      .filter((e): e is ExerciseCatalogItem => Boolean(e));
    if (picked.length === 0) return;
    if (onSelectMultiple) {
      onSelectMultiple(picked);
    } else {
      picked.forEach((ex) => onSelectExercise(ex));
    }
    setSelectedBatchIds([]);
    onClose();
  };

  // Custom exercise builder fields
  const [customName, setCustomName] = useState('');
  const [customNameEn, setCustomNameEn] = useState('');
  const [customBlockType, setCustomBlockType] = useState<ExerciseBlockType>('Fuerza & Potencia');
  const [customType, setCustomType] = useState<ExerciseType>('Fuerza');
  const [customSport, setCustomSport] = useState(() => {
    const disc = centralDisciplines.find((d) => d.id === preferredSportId);
    return disc?.name || 'Multi-deporte';
  });
  const [customSportId, setCustomSportId] = useState<string>(preferredSportId || '');
  const [customCategoryId, setCustomCategoryId] = useState<string>(preferredCategoryId || '');
  const [customAreaId, setCustomAreaId] = useState<string>(preferredAreaId || '');
  const [customMuscle, setCustomMuscle] = useState('Tren Inferior');
  const [customEquipment, setCustomEquipment] = useState('Barra y discos');
  const [customDifficulty, setCustomDifficulty] = useState<ExerciseDifficulty>('Intermedio');
  const [customMetric, setCustomMetric] = useState('3x8 reps');
  const [customDesc, setCustomDesc] = useState('');
  const [customInitialPos, setCustomInitialPos] = useState('');
  const [customCues, setCustomCues] = useState('');
  const [customSets, setCustomSets] = useState(3);
  const [customRest, setCustomRest] = useState('60 s');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [customGifUrl, setCustomGifUrl] = useState('');
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const [customMediaAttachments, setCustomMediaAttachments] = useState<MediaAttachment[]>([]);
  const [customUploadedAssets, setCustomUploadedAssets] = useState<PlanningMediaAsset[]>([]);
  const [customUploadBusy, setCustomUploadBusy] = useState(false);
  const [customUploadError, setCustomUploadError] = useState('');
  const customFileInputRef = useRef<HTMLInputElement | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    const disc = centralDisciplines.find((d) => d.id === preferredSportId);
    if (preferredSportId) {
      setCustomSportId(preferredSportId);
      if (disc) setCustomSport(disc.name);
    }
    if (preferredCategoryId) setCustomCategoryId(preferredCategoryId);
    if (preferredAreaId) setCustomAreaId(preferredAreaId);
  }, [preferredSportId, preferredCategoryId, preferredAreaId, centralDisciplines]);

  const normalizedList = useMemo(() => exercises.map(normalizeExerciseItem), [exercises]);
  const proStore = useMemo(
    () => loadExerciseLibraryProStore(institutionId, normalizedList),
    [institutionId, normalizedList]
  );

  const facetOptions = useMemo(() => {
    const muscles = new Set<string>();
    const involved = new Set<string>();
    const sports = new Set<string>();
    const objectives = new Set<string>();
    const equipment = new Set<string>();
    const tags = new Set<string>();

    normalizedList.forEach((ex) => {
      if (ex.muscleGroup) muscles.add(ex.muscleGroup);
      ex.involvedMuscles?.forEach((m) => involved.add(m));
      if (ex.discipline) sports.add(ex.discipline);
      ex.objectives?.forEach((o) => objectives.add(o));
      if (ex.equipment) {
        ex.equipment.split(',').forEach((eq) => {
          const clean = eq.trim();
          if (clean) equipment.add(clean);
        });
      }
      ex.tags?.forEach((t) => tags.add(t));
    });

    return {
      muscles: Array.from(muscles),
      involved: Array.from(involved),
      sports: Array.from(sports),
      objectives: Array.from(objectives),
      equipment: Array.from(equipment),
      tags: Array.from(tags),
    };
  }, [normalizedList]);

  const preferredCategoryObj = useMemo(
    () => (preferredCategoryId ? centralCategories.find((c) => c.id === preferredCategoryId) || null : null),
    [centralCategories, preferredCategoryId]
  );

  const availableCentralAreas = useMemo(() => {
    const cat = centralCategories.find((c) => c.id === (customCategoryId || preferredCategoryId || categoryFilter));
    const disc = centralDisciplines.find((d) => d.id === (cat?.disciplineId || customSportId || preferredSportId));
    return centralAreas.length > 0 ? getAreasForCategory(centralAreas, cat, disc) : [];
  }, [centralAreas, centralCategories, centralDisciplines, customCategoryId, preferredCategoryId, categoryFilter, customSportId, preferredSportId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const effectiveCategoryFilter = onlyPreferredCategory && preferredCategoryId
      ? preferredCategoryId
      : categoryFilter !== 'all'
      ? categoryFilter
      : null;

    const list = normalizedList.filter((ex) => {
      if (scopeFilter !== 'all' && (ex.scope || 'institutional') !== scopeFilter) return false;
      if (favoritesOnly && !ex.isFavorite) return false;
      if (recentOnly && !ex.lastUsedAtISO) return false;
      if (bodyweightOnly && !ex.isBodyweight) return false;
      if (muscleFilter !== 'all' && ex.muscleGroup !== muscleFilter) return false;
      if (
        involvedFilter !== 'all' &&
        !ex.involvedMuscles?.some((m) => m === involvedFilter)
      ) {
        return false;
      }
      if (sportFilter !== 'all' && ex.discipline !== sportFilter) return false;
      if (effectiveCategoryFilter || areaFilter !== 'all') {
        const matchesTax = doesItemMatchTaxonomyFilter(ex, {
          categoryId: effectiveCategoryFilter,
          areaId: areaFilter !== 'all' ? areaFilter : null,
        });
        if (!matchesTax) return false;
      }
      if (
        objectiveFilter !== 'all' &&
        !ex.objectives?.some((o) => o === objectiveFilter)
      ) {
        return false;
      }
      if (
        equipmentFilter !== 'all' &&
        !ex.equipment.toLowerCase().includes(equipmentFilter.toLowerCase())
      ) {
        return false;
      }
      if (difficultyFilter !== 'all' && ex.difficulty !== difficultyFilter) return false;
      if (typeFilter !== 'all' && ex.exerciseType !== typeFilter) return false;
      if (patternFilter !== 'all' && ex.movementPattern !== patternFilter) return false;
      if (lateralityFilter !== 'all' && ex.laterality !== lateralityFilter) return false;
      if (tagFilter !== 'all' && !ex.tags?.includes(tagFilter)) return false;

      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        (ex.nameEn || '').toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        (ex.tags || []).some((t) => t.toLowerCase().includes(q)) ||
        ex.code.toLowerCase().includes(q)
      );
    });

    if (!preferredCategoryId && !preferredAreaId && !preferredSportId) return list;

    return [...list].sort((a, b) => {
      const score = (ex: ExerciseCatalogItem) => {
        let s = 0;
        if (preferredCategoryId && doesItemMatchTaxonomyFilter(ex, { categoryId: preferredCategoryId })) s += 4;
        if (preferredAreaId && doesItemMatchTaxonomyFilter(ex, { areaId: preferredAreaId })) s += 2;
        if (preferredSportId && doesItemMatchTaxonomyFilter(ex, { sportId: preferredSportId })) s += 1;
        return s;
      };
      return score(b) - score(a);
    });
  }, [
    normalizedList,
    search,
    scopeFilter,
    favoritesOnly,
    recentOnly,
    bodyweightOnly,
    muscleFilter,
    involvedFilter,
    sportFilter,
    objectiveFilter,
    equipmentFilter,
    difficultyFilter,
    typeFilter,
    patternFilter,
    lateralityFilter,
    tagFilter,
    categoryFilter,
    areaFilter,
    onlyPreferredCategory,
    preferredCategoryId,
    preferredAreaId,
    preferredSportId,
  ]);

  const inspected =
    filtered.find((e) => e.id === inspectedId) ||
    normalizedList.find((e) => e.id === inspectedId) ||
    filtered[0] ||
    null;

  const inspectedLinkedMedia = useMemo(
    () =>
      inspected
        ? mediaAssets.filter(
            (m) =>
              inspected.mediaAssetIds?.includes(m.id) ||
              m.relatedExerciseIds.includes(inspected.id)
          )
        : [],
    [inspected, mediaAssets]
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const next: Record<string, string> = {};
      for (const m of inspectedLinkedMedia) {
        try {
          next[m.id] = await resolveMediaPreviewUrl(m);
        } catch {
          next[m.id] = m.downloadUrl;
        }
      }
      if (!cancelled) setResolvedUrls(next);
    };
    if (inspectedLinkedMedia.length > 0) run();
    return () => {
      cancelled = true;
    };
  }, [inspectedLinkedMedia]);

  if (!isOpen) return null;

  const legacyMedia = inspected ? getEntityMedia(inspected.id) : [];
  const progNode = inspected
    ? proStore.progressions.find((p) => p.exerciseId === inspected.id)
    : undefined;
  const linkedVariantIds = inspected
    ? proStore.variants
        .filter(
          (v) => v.parentExerciseId === inspected.id || v.variantExerciseId === inspected.id
        )
        .map((v) =>
          v.parentExerciseId === inspected.id ? v.variantExerciseId : v.parentExerciseId
        )
    : [];

  const handleCustomFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setCustomUploadError('');
    setCustomUploadBusy(true);
    try {
      const nextAssets: PlanningMediaAsset[] = [];
      for (const file of Array.from(files)) {
        const val = validateMediaFile(file, 80);
        if (val.valid === false) {
          setCustomUploadError(val.reason);
          continue;
        }
        const localId = `picker_up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const uploaded = await uploadPlanningMediaAsset({
          localId,
          file,
          institutionId,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: `Recurso técnico de ${customName || 'Ejercicio Personalizado'}`,
          folderId: 'folder_exercises',
          sport: customSport || 'Multi-deporte',
          category: customBlockType,
          tags: [customSport, customType].filter(Boolean),
          relatedExerciseIds: [],
          uploadedByName: 'Cuerpo Técnico',
          maxFileSizeMB: 80,
          onProgress: () => undefined,
        });
        nextAssets.push(uploaded);
        if (uploaded.downloadUrl.startsWith('https://')) {
          if (uploaded.mediaType === 'image' && !customImageUrl) setCustomImageUrl(uploaded.downloadUrl);
          if (uploaded.mediaType === 'gif' && !customGifUrl) setCustomGifUrl(uploaded.downloadUrl);
          if (uploaded.mediaType === 'video' && !customVideoUrl) setCustomVideoUrl(uploaded.downloadUrl);
        }
      }
      if (nextAssets.length > 0) {
        setCustomUploadedAssets((prev) => [...nextAssets, ...prev]);
        onAddMediaAssets?.(nextAssets);
      }
    } catch (err) {
      setCustomUploadError(err instanceof Error ? err.message : 'No se pudo cargar el archivo.');
    } finally {
      setCustomUploadBusy(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const nextCode = `EJ-${String(exercises.length + 1).padStart(3, '0')}`;
    const selectedCatObj = centralCategories.find((c) => c.id === customCategoryId);
    const resolvedSportId = customSportId || selectedCatObj?.disciplineId || preferredSportId || undefined;
    const resolvedDisc = centralDisciplines.find((d) => d.id === resolvedSportId);
    const disciplineName = resolvedDisc?.name || customSport;
    const bindings =
      customCategoryId || resolvedSportId
        ? [
            {
              sportId: resolvedSportId || '',
              categoryId: customCategoryId || '',
              areaId: customAreaId || undefined,
            },
          ]
        : [];
    const newId = `${institutionId}_ex_custom_${Date.now()}`;
    const uploadedIds = customUploadedAssets.map((a) => a.id);
    if (customMediaAttachments.length > 0) {
      saveEntityMedia(newId, customMediaAttachments);
    }
    const newItem: ExerciseCatalogItem = normalizeExerciseItem({
      id: newId,
      code: nextCode,
      name: customName.trim(),
      nameEn: customNameEn.trim() || customName.trim(),
      blockType: customBlockType,
      exerciseType: customType,
      discipline: disciplineName,
      sportId: resolvedSportId,
      categoryId: customCategoryId || undefined,
      categoryIds: customCategoryId ? [customCategoryId] : [],
      areaId: customAreaId || undefined,
      categoryBindings: bindings,
      muscleGroup: customMuscle,
      involvedMuscles: [customMuscle],
      objectives: [TRAINING_OBJECTIVES_CATALOG[0]],
      difficulty: customDifficulty,
      equipment: customEquipment,
      targetMetric: customMetric || '3x8',
      defaultDurationMin: 15,
      defaultRpe: 6,
      prRecord: 'Nuevo registro',
      progressionLabel: 'Personalizado',
      recommendedParams: {
        sets: customSets,
        reps: customMetric || '8-10',
        rest: customRest || '60 s',
        rpe: 6,
      },
      imageUrl: customImageUrl.trim() || undefined,
      gifUrl: customGifUrl.trim() || undefined,
      videoUrl: customVideoUrl.trim() || undefined,
      mediaAssetIds: uploadedIds,
      instructions: customDesc.trim() || 'Ejecutar respetando técnica postural.',
      description:
        customDesc.trim() || 'Ejercicio personalizado agregado a la biblioteca oficial.',
      initialPosition: customInitialPos.trim() || 'Posición atlética neutra.',
      technicalRecommendations:
        customCues.trim() || 'Controlar tempo excéntrico y estabilidad.',
      tags: [disciplineName, customType, 'Personalizado'],
      scope: 'institutional',
      status: 'publicado',
      isCustom: true,
      isFavorite: true,
      lastUsedAtISO: new Date().toISOString(),
      progressionHistory: [{ sem: 'S1', val: 100 }],
    });
    syncExerciseToFirestore(institutionId, newItem).catch(() => undefined);
    onCreateCustomExercise(newItem);
    onSelectExercise(newItem);
    setShowCreateCustom(false);
    setCustomName('');
    setCustomNameEn('');
    setCustomDesc('');
    setCustomImageUrl('');
    setCustomGifUrl('');
    setCustomVideoUrl('');
    setCustomMediaAttachments([]);
    setCustomUploadedAssets([]);
  };

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div
        className={`flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}
      >
        {/* Header */}
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">
                Biblioteca Oficial de Ejercicios SportPro
              </h3>
              <p className={`text-xs ${mutedCls}`}>
                Incorporar copia instantánea en bloque:{' '}
                <strong className="text-rose-500">{targetBlockName}</strong> · Biblioteca unificada ({normalizedList.length} ejercicios)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={headerFileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.gif"
              className="hidden"
              onChange={(e) => {
                void handleHeaderFilesUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={headerUploading}
              onClick={() => headerFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-500/20 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              {headerUploading ? 'Subiendo...' : 'Importar Imagen / Video / GIF'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateCustom((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-600 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              {showCreateCustom ? 'Volver a Búsqueda' : 'Crear Ejercicio Personalizado'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl p-2 transition ${isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'}`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {showCreateCustom ? (
          <form onSubmit={handleCreateSubmit} className="overflow-y-auto p-6">
            <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-rose-500">
              Nuevo Ejercicio para Biblioteca Compartida
            </h4>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Nombre en español *</label>
                <input
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Ej. Sentadilla Búlgara con Mancuernas"
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Nombre en inglés</label>
                <input
                  value={customNameEn}
                  onChange={(e) => setCustomNameEn(e.target.value)}
                  placeholder="Ej. Dumbbell Bulgarian Split Squat"
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Disciplina (Categorías por Disciplina)</label>
                {centralDisciplines.length > 0 ? (
                  <select
                    value={customSportId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setCustomSportId(nextId);
                      const d = centralDisciplines.find((x) => x.id === nextId);
                      if (d) setCustomSport(d.name);
                      const firstCat = centralCategories.find((c) => c.disciplineId === nextId);
                      if (firstCat) setCustomCategoryId(firstCat.id);
                    }}
                    className={`${inputCls} w-full`}
                  >
                    <option value="">Multi-deporte / General</option>
                    {centralDisciplines.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={customSport}
                    onChange={(e) => setCustomSport(e.target.value)}
                    className={`${inputCls} w-full`}
                  >
                    {SPORTS_DISCIPLINES_CATALOG.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                )}
              </div>
              {centralCategories.length > 0 && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Categoría destino (Sincronizada)</label>
                    <select
                      value={customCategoryId}
                      onChange={(e) => {
                        const cid = e.target.value;
                        setCustomCategoryId(cid);
                        const c = centralCategories.find((x) => x.id === cid);
                        if (c) {
                          setCustomSportId(c.disciplineId);
                          const d = centralDisciplines.find((x) => x.id === c.disciplineId);
                          if (d) setCustomSport(d.name);
                        }
                      }}
                      className={`${inputCls} w-full`}
                    >
                      <option value="">General (Sin categoría fija)</option>
                      {centralCategories
                        .filter((c) => !customSportId || c.disciplineId === customSportId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Área de Entrenamiento</label>
                    <select
                      value={customAreaId}
                      onChange={(e) => setCustomAreaId(e.target.value)}
                      className={`${inputCls} w-full`}
                    >
                      <option value="">Sin área específica</option>
                      {availableCentralAreas.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold">Tipo de ejercicio</label>
                <select
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value as ExerciseType)}
                  className={`${inputCls} w-full`}
                >
                  {EXERCISE_TYPES_CATALOG.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Clasificación SportPro</label>
                <select
                  value={customBlockType}
                  onChange={(e) => setCustomBlockType(e.target.value as ExerciseBlockType)}
                  className={`${inputCls} w-full`}
                >
                  {EXERCISE_BLOCK_TYPES.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Dificultad / Nivel</label>
                <select
                  value={customDifficulty}
                  onChange={(e) => setCustomDifficulty(e.target.value as ExerciseDifficulty)}
                  className={`${inputCls} w-full`}
                >
                  {EXERCISE_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Grupo muscular principal</label>
                <input
                  value={customMuscle}
                  onChange={(e) => setCustomMuscle(e.target.value)}
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Equipamiento necesario</label>
                <input
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value)}
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Prescripción sugerida</label>
                <input
                  value={customMetric}
                  onChange={(e) => setCustomMetric(e.target.value)}
                  className={`${inputCls} w-full`}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-xs font-semibold">Descripción & Ejecución</label>
                <textarea
                  rows={2}
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  className={`${inputCls} w-full`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Posición inicial</label>
                <input
                  value={customInitialPos}
                  onChange={(e) => setCustomInitialPos(e.target.value)}
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Recomendación técnica</label>
                <input
                  value={customCues}
                  onChange={(e) => setCustomCues(e.target.value)}
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Series sugeridas</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={customSets}
                  onChange={(e) => setCustomSets(Math.max(1, Number(e.target.value) || 1))}
                  className={`${inputCls} w-full font-mono`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Descanso sugerido</label>
                <input
                  value={customRest}
                  onChange={(e) => setCustomRest(e.target.value)}
                  placeholder="60 s"
                  className={`${inputCls} w-full`}
                />
              </div>
            </div>

            {/* Multimedia Builder inside Picker */}
            <div
              className={`mt-5 space-y-4 rounded-2xl border p-4 ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-500">
                    <Sparkles className="h-3.5 w-3.5" />
                    Multimedia del Ejercicio (Fotos, GIFs Animados, Videos, YouTube y PDFs)
                  </p>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Adjunta demostraciones visuales para verlas directamente en el Constructor de Bloques y en Modo Campo Vivo.
                  </p>
                </div>
                <input
                  ref={customFileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.gif,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    void handleCustomFilesUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={customUploadBusy}
                  onClick={() => customFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {customUploadBusy ? 'Subiendo archivo...' : 'Subir Archivo / PDF / Video'}
                </button>
              </div>

              {customUploadError && (
                <p className="text-xs font-semibold text-rose-400">{customUploadError}</p>
              )}

              {customUploadedAssets.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customUploadedAssets.map((ua) => (
                    <span
                      key={ua.id}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        isDark ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {ua.mediaType.toUpperCase()} · {ua.title} ({formatBytes(ua.sizeBytes)})
                      <button
                        type="button"
                        onClick={() =>
                          setCustomUploadedAssets((prev) => prev.filter((item) => item.id !== ua.id))
                        }
                        className="ml-1 text-rose-400 hover:text-rose-300"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <MediaAttachmentUploader
                attachments={customMediaAttachments}
                onChange={setCustomMediaAttachments}
                label="Carga Rápida de Foto, Video o GIF Animado"
                compact
                maxItems={8}
                isDark={isDark}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold">
                    <ImageIcon className="h-3 w-3 text-sky-400" /> URL Imagen (JPG/PNG)
                  </label>
                  <input
                    value={customImageUrl}
                    onChange={(e) => setCustomImageUrl(e.target.value)}
                    placeholder="https://..."
                    className={`${inputCls} w-full`}
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold">
                    <Film className="h-3 w-3 text-amber-400" /> URL GIF Animado (.gif)
                  </label>
                  <input
                    value={customGifUrl}
                    onChange={(e) => setCustomGifUrl(e.target.value)}
                    placeholder="https://.../animacion.gif"
                    className={`${inputCls} w-full`}
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold">
                    <Link2 className="h-3 w-3 text-rose-400" /> URL Video (MP4 / YouTube)
                  </label>
                  <input
                    value={customVideoUrl}
                    onChange={(e) => setCustomVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/... o .mp4"
                    className={`${inputCls} w-full`}
                  />
                </div>
              </div>

              {(customImageUrl || customGifUrl || customVideoUrl) && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {customImageUrl && (
                    <img src={customImageUrl} alt="Imagen preview" className="h-24 w-full rounded-xl object-cover" />
                  )}
                  {customGifUrl && (
                    <img src={customGifUrl} alt="GIF preview" className="h-24 w-full rounded-xl object-cover" />
                  )}
                  {customVideoUrl && (() => {
                    const emb = getEmbedVideoInfo(customVideoUrl);
                    return emb?.thumbnailUrl ? (
                      <img src={emb.thumbnailUrl} alt="YouTube preview" className="h-24 w-full rounded-xl object-cover" />
                    ) : emb ? (
                      <div className="flex h-24 items-center justify-center rounded-xl bg-black text-xs font-bold text-sky-400">
                        Video {emb.provider}
                      </div>
                    ) : (
                      <video src={customVideoUrl} controls className="h-24 w-full rounded-xl bg-black object-contain" />
                    );
                  })()}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateCustom(false)}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
                  isDark ? 'border-white/[0.10] text-slate-200 hover:bg-white/[0.04]' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
              >
                Guardar en Biblioteca y Agregar a Sesión
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Smart Search + Filters Bar */}
            <div className={`space-y-2.5 border-b px-5 py-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[220px] flex-1">
                  <Search className={`absolute left-3 top-2 h-4 w-4 ${mutedCls}`} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por nombre (ES/EN), músculo, equipamiento, etiqueta o código..."
                    className={`${inputCls} w-full pl-9`}
                  />
                </div>
                <select
                  value={scopeFilter}
                  onChange={(e) => setScopeFilter(e.target.value)}
                  className={inputCls}
                >
                  <option value="all">Todos ámbitos</option>
                  <option value="global">Global</option>
                  <option value="institutional">Institucional</option>
                  <option value="personal">Personal</option>
                </select>
                <button
                  type="button"
                  onClick={() => setFavoritesOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    favoritesOnly
                      ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                      : isDark
                      ? 'border-white/[0.10] text-slate-300'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <Star className="h-3.5 w-3.5" />
                  Favoritos
                </button>
                <button
                  type="button"
                  onClick={() => setRecentOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    recentOnly
                      ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                      : isDark
                      ? 'border-white/[0.10] text-slate-300'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  Recientes
                </button>
                <button
                  type="button"
                  onClick={() => setBodyweightOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    bodyweightOnly
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : isDark
                      ? 'border-white/[0.10] text-slate-300'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Peso corporal
                </button>
                {preferredCategoryObj && (
                  <button
                    type="button"
                    onClick={() => setOnlyPreferredCategory((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      onlyPreferredCategory
                        ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                        : isDark
                        ? 'border-white/[0.10] text-slate-300'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {onlyPreferredCategory
                      ? `Solo ${preferredCategoryObj.name}`
                      : `Priorizar ${preferredCategoryObj.name} (Reutilizar biblioteca)`}
                  </button>
                )}
              </div>

              {centralCategories.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      if (e.target.value !== 'all') setOnlyPreferredCategory(false);
                    }}
                    className={inputCls}
                  >
                    <option value="all">Categoría Central (Todas / Reutilización libre)</option>
                    {centralCategories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    value={areaFilter}
                    onChange={(e) => setAreaFilter(e.target.value)}
                    className={inputCls}
                  >
                    <option value="all">Área de Entrenamiento (Todas)</option>
                    {availableCentralAreas.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10">
                <select value={muscleFilter} onChange={(e) => setMuscleFilter(e.target.value)} className={inputCls}>
                  <option value="all">Grupo muscular</option>
                  {facetOptions.muscles.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <select value={involvedFilter} onChange={(e) => setInvolvedFilter(e.target.value)} className={inputCls}>
                  <option value="all">Músculos invol.</option>
                  {facetOptions.involved.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <select value={sportFilter} onChange={(e) => setSportFilter(e.target.value)} className={inputCls}>
                  <option value="all">Deporte</option>
                  {facetOptions.sports.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={objectiveFilter} onChange={(e) => setObjectiveFilter(e.target.value)} className={inputCls}>
                  <option value="all">Objetivo</option>
                  {facetOptions.objectives.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                <select value={equipmentFilter} onChange={(e) => setEquipmentFilter(e.target.value)} className={inputCls}>
                  <option value="all">Equipamiento</option>
                  {facetOptions.equipment.map((eq) => <option key={eq} value={eq}>{eq}</option>)}
                </select>
                <select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)} className={inputCls}>
                  <option value="all">Dificultad</option>
                  {EXERCISE_DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={inputCls}>
                  <option value="all">Tipo ejercicio</option>
                  {EXERCISE_TYPES_CATALOG.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={patternFilter} onChange={(e) => setPatternFilter(e.target.value)} className={inputCls}>
                  <option value="all">Patrón mov.</option>
                  {MOVEMENT_PATTERNS_CATALOG.map((mp) => <option key={mp} value={mp}>{mp}</option>)}
                </select>
                <select value={lateralityFilter} onChange={(e) => setLateralityFilter(e.target.value)} className={inputCls}>
                  <option value="all">Lateralidad</option>
                  <option value="Bilateral">Bilateral</option>
                  <option value="Unilateral">Unilateral</option>
                  <option value="Mixto">Mixto</option>
                </select>
                <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} className={inputCls}>
                  <option value="all">Etiquetas</option>
                  {facetOptions.tags.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Split Results + Full Exercise Sheet */}
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
              <div className={`max-h-[54vh] space-y-2 overflow-y-auto border-b p-4 lg:col-span-5 lg:border-b-0 lg:border-r ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                {filtered.length === 0 ? (
                  <p className={`py-10 text-center text-xs ${mutedCls}`}>
                    No hay ejercicios que coincidan con los filtros activos.
                  </p>
                ) : (
                  filtered.map((ex) => {
                    const active = inspected?.id === ex.id;
                    const batchChecked = selectedBatchIds.includes(ex.id);
                    const rowMedia = resolveExerciseMediaSummary(ex, mediaAssets, resolvedUrls);
                    return (
                      <div
                        key={ex.id}
                        onClick={() => setInspectedId(ex.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setInspectedId(ex.id);
                        }}
                        className={`cursor-pointer rounded-xl border p-3 transition ${
                          batchChecked
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : active
                            ? 'border-rose-500 bg-rose-500/10'
                            : isDark
                            ? 'border-white/[0.08] bg-[#0B0E14] hover:border-white/[0.16]'
                            : 'border-slate-200/90 bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-start gap-2.5">
                            {multiSelectMode && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleBatchId(ex.id);
                                }}
                                aria-label={`Seleccionar ${ex.name}`}
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                                  batchChecked
                                    ? 'border-emerald-500 bg-emerald-500 text-white'
                                    : isDark
                                    ? 'border-white/[0.12] bg-[#121722] text-transparent'
                                    : 'border-slate-300 bg-white text-transparent'
                                }`}
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {rowMedia.primaryPreview && (rowMedia.primaryPreview.kind === 'image' || rowMedia.primaryPreview.kind === 'gif') ? (
                              <img
                                src={rowMedia.primaryPreview.url}
                                alt={ex.name}
                                className="h-10 w-10 shrink-0 rounded-lg object-cover border border-white/10"
                              />
                            ) : rowMedia.hasVideo ? (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-500">
                                <Play className="h-4 w-4 fill-current" />
                              </div>
                            ) : null}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[10px] font-bold text-rose-500">
                                  {ex.code} · {ex.difficulty} · {ex.laterality}
                                </span>
                                {rowMedia.hasGif && (
                                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-400">GIF</span>
                                )}
                                {rowMedia.hasVideo && (
                                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold text-rose-400">VID</span>
                                )}
                                {rowMedia.hasImage && (
                                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-400">IMG</span>
                                )}
                                {preferredCategoryId &&
                                  doesItemMatchTaxonomyFilter(ex, { categoryId: preferredCategoryId }) && (
                                    <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                                      Recomendado
                                    </span>
                                  )}
                              </div>
                              <p className="truncate text-sm font-bold">{ex.name}</p>
                              <p className={`truncate text-[11px] italic ${mutedCls}`}>{ex.nameEn}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(ex.id);
                            }}
                            className={`rounded p-1 ${
                              ex.isFavorite ? 'text-amber-400' : mutedCls
                            }`}
                            title="Marcar favorito"
                          >
                            <Star className={`h-4 w-4 ${ex.isFavorite ? 'fill-amber-400' : ''}`} />
                          </button>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className={`truncate text-[11px] ${mutedCls}`}>
                            {ex.muscleGroup} ·{' '}
                            {ex.categoryId
                              ? resolveCanonicalCategoryName(ex.categoryId, ex.discipline, centralCategories).name
                              : ex.discipline}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectExercise(ex);
                            }}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-rose-500"
                          >
                            <Check className="h-3 w-3" />
                            Agregar
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Detail Sheet */}
              <div className="max-h-[54vh] overflow-y-auto p-5 lg:col-span-7">
                {!inspected ? (
                  <p className={`py-12 text-center text-xs ${mutedCls}`}>
                    Selecciona un ejercicio de la lista para ver su ficha completa.
                  </p>
                ) : (
                  <div className="space-y-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs font-bold text-rose-500">
                          {inspected.code} · {inspected.exerciseType} · Nivel {inspected.level || inspected.difficulty}
                        </span>
                        <h4 className="font-display mt-1 text-lg font-bold">{inspected.name}</h4>
                        <p className={`italic ${mutedCls}`}>{inspected.nameEn}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectExercise(inspected)}
                        className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
                      >
                        <Plus className="h-4 w-4" />
                        Incorporar a "{targetBlockName}"
                      </button>
                    </div>

                    {/* Visual demonstrations (Firebase Storage + GIF + Video + YouTube + Legacy) */}
                    {(() => {
                      const summary = resolveExerciseMediaSummary(inspected, mediaAssets, resolvedUrls);
                      if (summary.items.length === 0) return null;
                      return (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold uppercase tracking-wider text-rose-500">
                              Galería Multimedia ({summary.items.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setLightboxIndex(0);
                                setLightboxOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-600 hover:text-white cursor-pointer"
                            >
                              <Maximize2 className="h-3 w-3" /> Pantalla Completa
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {summary.items.map((item, mIdx) => {
                              const embed = item.kind === 'video' ? getEmbedVideoInfo(item.url) : null;
                              return (
                                <div
                                  key={item.id}
                                  onClick={() => {
                                    setLightboxIndex(mIdx);
                                    setLightboxOpen(true);
                                  }}
                                  className={`group relative cursor-pointer overflow-hidden rounded-xl border transition hover:border-rose-500 ${
                                    isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'
                                  }`}
                                >
                                  {item.kind === 'video' ? (
                                    embed?.thumbnailUrl ? (
                                      <div className="relative h-28 w-full bg-black">
                                        <img src={embed.thumbnailUrl} alt={item.title} className="h-full w-full object-cover opacity-85" />
                                        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                                          <Play className="h-6 w-6 fill-current" />
                                        </span>
                                      </div>
                                    ) : (
                                      <video src={item.url} controls className="h-28 w-full bg-black object-contain" />
                                    )
                                  ) : item.kind === 'pdf' ? (
                                    <div className="flex h-28 flex-col items-center justify-center gap-1 p-2">
                                      <FileText className="h-6 w-6 text-emerald-400" />
                                      <span className="truncate font-semibold">{item.title}</span>
                                    </div>
                                  ) : (
                                    <img src={item.url} alt={item.title} className="h-28 w-full object-cover" />
                                  )}
                                  <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                    {item.kind}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Variants & Progressions Inspector inside Picker */}
                    {(progNode || linkedVariantIds.length > 0) && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {progNode && (
                          <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
                            <p className="flex items-center gap-1 font-bold text-sky-400">
                              <GitBranch className="h-3.5 w-3.5" /> Progresión ({progNode.level})
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {progNode.previousExerciseIds.map((id) => {
                                const px = normalizedList.find((e) => e.id === id);
                                return px ? (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => setInspectedId(px.id)}
                                    className="rounded border border-white/[0.10] px-2 py-0.5 text-[10px] hover:border-rose-500"
                                  >
                                    ← {px.name}
                                  </button>
                                ) : null;
                              })}
                              {progNode.nextExerciseIds.map((id) => {
                                const nx = normalizedList.find((e) => e.id === id);
                                return nx ? (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => setInspectedId(nx.id)}
                                    className="rounded border border-emerald-500/40 px-2 py-0.5 text-[10px] text-emerald-400"
                                  >
                                    → {nx.name}
                                  </button>
                                ) : null;
                              })}
                            </div>
                          </div>
                        )}
                        {linkedVariantIds.length > 0 && (
                          <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
                            <p className="flex items-center gap-1 font-bold text-violet-400">
                              <Layers className="h-3.5 w-3.5" /> Variantes Enlazadas
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {linkedVariantIds.map((vid) => {
                                const vx = normalizedList.find((e) => e.id === vid);
                                return vx ? (
                                  <button
                                    key={vid}
                                    type="button"
                                    onClick={() => setInspectedId(vx.id)}
                                    className="rounded border border-violet-500/40 px-2 py-0.5 text-[10px] text-violet-300"
                                  >
                                    {vx.code} · {vx.name}
                                  </button>
                                ) : null;
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
                        <p className={`font-semibold uppercase tracking-wide ${mutedCls}`}>Grupo y músculos</p>
                        <p className="mt-1 font-medium">{inspected.muscleGroup}</p>
                        <p className={`mt-0.5 ${mutedCls}`}>
                          Princ: {(inspected.primaryMuscles || []).join(' · ')}
                        </p>
                      </div>
                      <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
                        <p className={`font-semibold uppercase tracking-wide ${mutedCls}`}>Equipamiento & Parámetros</p>
                        <p className="mt-1 font-medium">{inspected.equipment}</p>
                        <p className={`mt-0.5 font-mono tabular-nums ${mutedCls}`}>
                          {inspected.recommendedParams?.sets ?? 4}x{inspected.recommendedParams?.reps || inspected.targetMetric} · RPE {inspected.recommendedParams?.rpe ?? inspected.defaultRpe} · {inspected.recommendedParams?.rest || '90 s'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="font-bold uppercase tracking-wider text-rose-500">Descripción</p>
                      <p className="mt-1 leading-relaxed">{inspected.description}</p>
                    </div>

                    <div>
                      <p className="font-bold uppercase tracking-wider text-rose-500">Posición Inicial</p>
                      <p className="mt-1 leading-relaxed">{inspected.initialPosition}</p>
                    </div>

                    <div>
                      <p className="font-bold uppercase tracking-wider text-rose-500">Ejecución Paso a Paso</p>
                      <ol className="mt-1 list-decimal space-y-1 pl-4">
                        {inspected.stepByStep?.map((st, idx) => (
                          <li key={idx}>{st}</li>
                        ))}
                      </ol>
                    </div>

                    <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
                      <p className="font-bold">Recomendaciones Técnicas</p>
                      <p className={`mt-1 ${mutedCls}`}>{inspected.technicalRecommendations}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {multiSelectMode && (
              <div className={`flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                <p className={`text-xs ${mutedCls}`}>
                  <strong className="font-mono tabular-nums text-rose-500">{selectedBatchIds.length}</strong> ejercicios marcados para incorporación múltiple a <strong>{targetBlockName}</strong>
                </p>
                <div className="flex items-center gap-2">
                  {selectedBatchIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedBatchIds([])}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        isDark ? 'border-white/[0.10] text-slate-300' : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      Limpiar selección
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={selectedBatchIds.length === 0}
                    onClick={handleConfirmBatch}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar {selectedBatchIds.length > 0 ? `(${selectedBatchIds.length})` : ''} al Bloque
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {inspected && (
        <ExerciseMediaLightboxModal
          isOpen={lightboxOpen}
          title={inspected.name}
          subtitle={inspected.code}
          items={resolveExerciseMediaSummary(inspected, mediaAssets, resolvedUrls).items}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
};
