import { setCloudLocalItem } from '../../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  ScanEye,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  TacticalBoardImportModal,
  TacticalImportSelectionPayload,
} from './TacticalBoardImportModal';
import { SPORT_FIELD_SPECS, TacticalArenaProject } from '../../../lib/tacticalArenaUtils';
import { getEntityMedia, MediaAttachment, saveEntityMedia } from '../../../lib/mediaUtils';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { getEmbedVideoInfo } from './exerciseMediaHelper';
import { ExerciseLinkedUsersPicker } from './ExerciseLinkedUsersPicker';
import type { ExerciseAIProposalPayload } from './ExerciseAIAssistantModal';
import {
  analyzeExerciseVideo,
  applySuggestedSheetToExerciseForm,
} from '../../../lib/exerciseVideoAnalyzer';
import {
  cancelMediaUpload,
  formatBytes,
  PlanningMediaAsset,
  uploadPlanningMediaAsset,
  UploadTaskProgress,
  validateMediaFile,
} from '../../../lib/planningMedia';
import {
  EXERCISE_BLOCK_TYPES,
  EXERCISE_DIFFICULTIES,
  EXERCISE_TYPES_CATALOG,
  ExerciseBlockType,
  ExerciseCatalogItem,
  ExerciseDifficulty,
  ExerciseLaterality,
  ExerciseLifecycleStatus,
  ExerciseScope,
  ExerciseType,
  MOVEMENT_PATTERNS_CATALOG,
  MUSCLE_GROUPS_CATALOG,
  normalizeExerciseItem,
  SPORTS_DISCIPLINES_CATALOG,
  TRAINING_OBJECTIVES_CATALOG,
} from '../../../lib/planningUtils';
import {
  ExerciseCategoryRecord,
  ExerciseRoleCapabilities,
  ExerciseTagRecord,
} from '../../../lib/exerciseLibraryUtils';
import {
  CategoryAreaBinding,
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  getAreasForCategory,
  getEffectiveArchiveStatus,
  normalizeBindings,
} from '../../../lib/categoriesUtils';

interface ExerciseEditorModalProps {
  isOpen: boolean;
  isDark: boolean;
  institutionId: string;
  actorName: string;
  initialExercise: ExerciseCatalogItem | null;
  parentForVariant?: ExerciseCatalogItem | null;
  categories: ExerciseCategoryRecord[];
  tagsCatalog: ExerciseTagRecord[];
  progressionLevels: string[];
  mediaAssets: PlanningMediaAsset[];
  capabilities: ExerciseRoleCapabilities;
  existingCount: number;
  disciplines?: DisciplineRecord[];
  activeCategories?: CategoryDivisionRecord[];
  allCategories?: CategoryDivisionRecord[];
  trainingAreas?: TrainingAreaRecord[];
  preselectedTaxonomy?: {
    sportId?: string | null;
    categoryId?: string | null;
    areaId?: string | null;
    subareaId?: string | null;
    blockType?: string | null;
    disciplineName?: string | null;
  } | null;
  onClose: () => void;
  onSaveExercise: (
    saved: ExerciseCatalogItem,
    isNew: boolean,
    parentForVariant?: ExerciseCatalogItem | null
  ) => void;
  onAddMediaAssets: (assets: PlanningMediaAsset[]) => void;
  onUpdateMediaAsset: (assetId: string, patch: Partial<PlanningMediaAsset>) => void;
  onDeleteMediaAsset: (asset: PlanningMediaAsset) => void;
  onCreateCategory: (name: string) => void;
  onCreateTag: (name: string) => void;
  onOpenAIForExercise: (draft: ExerciseCatalogItem) => void;
}

export const ExerciseEditorModal: React.FC<ExerciseEditorModalProps> = ({
  isOpen,
  isDark,
  institutionId,
  actorName,
  initialExercise,
  parentForVariant,
  categories,
  tagsCatalog,
  progressionLevels,
  mediaAssets,
  capabilities,
  existingCount,
  disciplines = [],
  activeCategories = [],
  allCategories = [],
  trainingAreas = [],
  preselectedTaxonomy = null,
  onClose,
  onSaveExercise,
  onAddMediaAssets,
  onUpdateMediaAsset,
  onDeleteMediaAsset,
  onCreateCategory,
  onCreateTag,
  onOpenAIForExercise,
}) => {
  const baseNormalized = useMemo(() => {
    if (initialExercise) return normalizeExerciseItem(initialExercise);
    const seedId = `${institutionId}_ex_${Date.now()}`;
    const seedCode = `EJ-${String(existingCount + 1).padStart(3, '0')}`;
    const preCat = preselectedTaxonomy?.categoryId
      ? (allCategories.length ? allCategories : activeCategories).find(
          (c) => c.id === preselectedTaxonomy.categoryId
        )
      : undefined;
    const preSportId = preselectedTaxonomy?.sportId || preCat?.disciplineId || undefined;
    const preDisc = preSportId ? disciplines.find((d) => d.id === preSportId) : undefined;
    const preAreaId = preselectedTaxonomy?.areaId || undefined;
    const preSubareaId = preselectedTaxonomy?.subareaId || undefined;
    const initialBindings: CategoryAreaBinding[] =
      preCat || preSportId || preAreaId
        ? [
            {
              sportId: preSportId || '',
              categoryId: preCat?.id || '',
              areaId: preAreaId,
              subareaId: preSubareaId,
            },
          ]
        : [];

    if (parentForVariant) {
      const p = normalizeExerciseItem(parentForVariant);
      return {
        ...p,
        id: seedId,
        code: seedCode,
        name: `${p.name} — Variante`,
        nameEn: `${p.nameEn || p.name} (Variant)`,
        parentExerciseId: p.id,
        scope: (capabilities.canManageInstitutional ? 'institutional' : 'personal') as ExerciseScope,
        status: 'publicado' as ExerciseLifecycleStatus,
        mediaAssetIds: [],
        isCustom: true,
      };
    }
    const preBlockMatch = preselectedTaxonomy?.blockType
      ? EXERCISE_BLOCK_TYPES.find((b) => b === preselectedTaxonomy.blockType) || 'Fuerza & Potencia'
      : 'Fuerza & Potencia';
    const preDisciplineLabel =
      preDisc?.name || preselectedTaxonomy?.disciplineName || 'Multi-deporte';

    return normalizeExerciseItem({
      id: seedId,
      code: seedCode,
      name: '',
      nameEn: '',
      blockType: preBlockMatch,
      discipline: preDisciplineLabel,
      category: preselectedTaxonomy?.blockType || preBlockMatch,
      sportId: preSportId,
      categoryId: preCat?.id,
      categoryIds: preCat ? [preCat.id] : undefined,
      areaId: preAreaId,
      subareaId: preSubareaId,
      categoryBindings: initialBindings.length > 0 ? initialBindings : undefined,
      muscleGroup: 'Tren Inferior',
      primaryMuscles: ['Cuádriceps'],
      secondaryMuscles: ['Glúteo mayor'],
      primaryObjective: 'Fuerza explosiva',
      secondaryObjectives: [],
      difficulty: 'Intermedio',
      level: 'Intermedio',
      exerciseType: 'Fuerza',
      movementPattern: 'Dominante de rodilla',
      laterality: 'Bilateral',
      isBodyweight: false,
      equipment: 'Barra y discos',
      targetMetric: '4x6 reps',
      defaultDurationMin: 20,
      defaultRpe: 7,
      prRecord: 'Base inicial',
      progressionLabel: 'Inicial',
      instructions: '',
      description: '',
      initialPosition: '',
      stepByStep: [''],
      breathing: '',
      commonErrors: [''],
      technicalRecommendations: '',
      precautions: '',
      variants: [],
      tags: [preDisc?.name || 'Multi-deporte'],
      scope: (capabilities.canManageInstitutional ? 'institutional' : 'personal') as ExerciseScope,
      status: 'borrador',
      isCustom: true,
      progressionHistory: [{ sem: 'S1', val: 100 }],
    });
  }, [
    initialExercise,
    parentForVariant,
    institutionId,
    existingCount,
    capabilities.canManageInstitutional,
    preselectedTaxonomy,
    allCategories,
    activeCategories,
    disciplines,
  ]);

  const [tab, setTab] = useState<'identity' | 'technique' | 'params' | 'media'>('identity');
  const [form, setForm] = useState<ExerciseCatalogItem>(baseNormalized);
  const [newTagInput, setNewTagInput] = useState('');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [extraBindSportId, setExtraBindSportId] = useState<string>(
    baseNormalized.sportId || disciplines[0]?.id || ''
  );
  const [extraBindCategoryId, setExtraBindCategoryId] = useState<string>('');
  const [extraBindAreaId, setExtraBindAreaId] = useState<string>('');
  const [extraBindSubareaId, setExtraBindSubareaId] = useState<string>('');
  const [tasks, setTasks] = useState<UploadTaskProgress[]>([]);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [reuseSearch, setReuseSearch] = useState('');
  const [mediaDescDrafts, setMediaDescDrafts] = useState<Record<string, string>>({});
  const [quickMediaAttachments, setQuickMediaAttachments] = useState<MediaAttachment[]>(() =>
    initialExercise ? getEntityMedia(initialExercise.id) : []
  );
  const [tacticalPickerOpen, setTacticalPickerOpen] = useState(false);
  const [importedTactical, setImportedTactical] = useState<{
    project: TacticalArenaProject | null;
    image2dUrl: string;
    image3dUrl?: string;
    activeMode: '2d' | '3d';
    sourceLabel: string;
  } | null>(null);
  const [videoAnalyzing, setVideoAnalyzing] = useState(false);
  const [videoAnalysisStatus, setVideoAnalysisStatus] = useState('');
  const [videoAnalysisError, setVideoAnalysisError] = useState('');
  const [videoCapturedFrames, setVideoCapturedFrames] = useState<string[]>([]);
  const [videoSuggestion, setVideoSuggestion] = useState<ExerciseAIProposalPayload | null>(null);
  const [videoAppliedBanner, setVideoAppliedBanner] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const quickAnalyzeVideoInputRef = useRef<HTMLInputElement | null>(null);
  const failedFilesRef = useRef<Record<string, File>>({});
  const uploadedFilesByAssetIdRef = useRef<Record<string, File>>({});
  const lastInitKeyRef = useRef<string>('');

  useEffect(() => {
    if (!isOpen) {
      lastInitKeyRef.current = '';
      return;
    }
    const targetKey = `${initialExercise?.id || 'new'}::${parentForVariant?.id || 'none'}`;
    if (lastInitKeyRef.current === targetKey) return;
    lastInitKeyRef.current = targetKey;
    setForm(baseNormalized);
    setTab('identity');
    setQuickMediaAttachments(initialExercise ? getEntityMedia(initialExercise.id) : []);
    setImportedTactical(null);
    setTacticalPickerOpen(false);
    setVideoAnalyzing(false);
    setVideoAnalysisStatus('');
    setVideoAnalysisError('');
    setVideoCapturedFrames([]);
    setVideoSuggestion(null);
    setVideoAppliedBanner('');
    uploadedFilesByAssetIdRef.current = {};
    setExtraBindSportId(baseNormalized.sportId || disciplines[0]?.id || '');
    setExtraBindCategoryId('');
    setExtraBindAreaId('');
    setExtraBindSubareaId('');
  }, [isOpen, initialExercise, parentForVariant, baseNormalized, disciplines]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialExercise);
  const rp = form.recommendedParams || {};

  const normalizeTextMatch = (raw?: string): string =>
    (raw || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const handleImportFromTacticalBoard = (payload: TacticalImportSelectionPayload) => {
    const conv = payload.converted;
    const proj = payload.project;
    const specLabel = proj ? SPORT_FIELD_SPECS[proj.sportId]?.label || '' : '';
    const sportNeedle = normalizeTextMatch(proj?.sportId || conv.discipline);
    const labelNeedle = normalizeTextMatch(specLabel || conv.discipline);

    const matchedDisc = disciplines.find((d) => {
      const dn = normalizeTextMatch(d.name);
      const did = normalizeTextMatch(d.id);
      if (proj?.sportId && did === normalizeTextMatch(proj.sportId)) return true;
      if (labelNeedle && (dn === labelNeedle || dn.includes(labelNeedle) || labelNeedle.includes(dn))) return true;
      if (sportNeedle && dn.includes(sportNeedle)) return true;
      if (sportNeedle === 'futbol' && dn.includes('futbol')) return true;
      if (sportNeedle === 'basquet' && (dn.includes('basquet') || dn.includes('basket'))) return true;
      if (sportNeedle === 'voley' && dn.includes('voley')) return true;
      return false;
    });

    const catsPool = allCategories.length ? allCategories : activeCategories;
    const matchedCat =
      (proj?.categoryId ? catsPool.find((c) => c.id === proj.categoryId) : undefined) ||
      (proj?.categoryName
        ? catsPool.find((c) => {
            const cn = normalizeTextMatch(c.name);
            const pn = normalizeTextMatch(proj.categoryName);
            const discOk = !matchedDisc || c.disciplineId === matchedDisc.id;
            return discOk && (cn === pn || cn.includes(pn) || pn.includes(cn));
          })
        : undefined) ||
      (form.categoryId && (!matchedDisc || catsPool.find((c) => c.id === form.categoryId)?.disciplineId === matchedDisc.id)
        ? catsPool.find((c) => c.id === form.categoryId)
        : undefined);

    const availAreas = getAreasForCategory(trainingAreas, matchedCat || null, matchedDisc || null);
    const areaNeedle = normalizeTextMatch(proj?.areaName);
    const isAbpOrigin = proj?.moduleOrigin === 'abp_balon_parado';
    const matchedArea =
      (proj?.areaId ? availAreas.find((a) => a.id === proj.areaId) : undefined) ||
      (areaNeedle
        ? availAreas.find((a) => {
            const an = normalizeTextMatch(a.name);
            return an === areaNeedle || an.includes(areaNeedle) || areaNeedle.includes(an);
          })
        : undefined) ||
      availAreas.find((a) => {
        const an = normalizeTextMatch(a.name);
        return isAbpOrigin ? an.includes('abp') || an.includes('balon parado') || an.includes('tact') : an.includes('tact');
      }) ||
      (form.areaId ? availAreas.find((a) => a.id === form.areaId) : undefined);

    const resolvedBinding: CategoryAreaBinding | null =
      matchedDisc || matchedCat || matchedArea
        ? {
            sportId: matchedDisc?.id || matchedCat?.disciplineId || form.sportId || '',
            categoryId: matchedCat?.id || '',
            areaId: matchedArea?.id,
          }
        : null;

    const mergedTags = Array.from(new Set([...(conv.tags || []), ...(matchedDisc ? [matchedDisc.name] : [])]));

    setForm((prev) =>
      normalizeExerciseItem({
        ...conv,
        id: prev.id,
        code: isEditing ? prev.code : conv.code || prev.code,
        scope: prev.scope || conv.scope,
        status: isEditing ? prev.status : conv.status,
        sportId: matchedDisc?.id || matchedCat?.disciplineId || conv.sportId || prev.sportId,
        discipline: matchedDisc?.name || conv.discipline,
        categoryId: matchedCat?.id || prev.categoryId,
        categoryIds: matchedCat ? [matchedCat.id] : prev.categoryIds,
        category: matchedCat?.name || conv.category,
        areaId: matchedArea?.id || prev.areaId,
        categoryBindings: resolvedBinding ? [resolvedBinding] : prev.categoryBindings,
        tags: mergedTags,
        imageUrl: payload.chosenImageDataUrl,
        mediaAssetIds: prev.mediaAssetIds,
      })
    );

    setImportedTactical({
      project: payload.project,
      image2dUrl: payload.image2dDataUrl,
      image3dUrl: payload.image3dDataUrl,
      activeMode: payload.preferredMode,
      sourceLabel: payload.sourceLabel,
    });
    setTacticalPickerOpen(false);
  };

  const linkedAssets = mediaAssets.filter(
    (m) => form.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(form.id)
  );
  const reusableAssets = mediaAssets.filter((m) => {
    const alreadyLinked = linkedAssets.some((l) => l.id === m.id);
    if (alreadyLinked) return false;
    if (!reuseSearch.trim()) return true;
    const q = reuseSearch.trim().toLowerCase();
    return (
      m.title.toLowerCase().includes(q) ||
      m.fileName.toLowerCase().includes(q) ||
      m.sport.toLowerCase().includes(q)
    );
  });
  const legacyMedia: MediaAttachment[] = quickMediaAttachments;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    const files = Array.from(fileList);

    for (const file of files) {
      const val = validateMediaFile(file, 80);
      if (val.valid === false) {
        setUploadError(val.reason);
        continue;
      }
      const localId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      failedFilesRef.current[localId] = file;
      setTasks((prev) => [
        {
          localId,
          fileName: file.name,
          mediaType: val.mediaType,
          sizeBytes: file.size,
          progressPct: 5,
          status: 'uploading',
        },
        ...prev,
      ]);

      try {
        const uploaded = await uploadPlanningMediaAsset({
          localId,
          file,
          institutionId,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: `Recurso técnico de ${form.name || form.code}`,
          folderId: 'folder_exercises',
          sport: form.discipline || 'Multi-deporte',
          category: form.category || form.blockType,
          tags: (form.tags || []).slice(0, 8),
          relatedExerciseIds: [form.id],
          uploadedByName: actorName,
          maxFileSizeMB: 80,
          onProgress: (pct) => {
            setTasks((prev) =>
              prev.map((t) => (t.localId === localId ? { ...t, progressPct: pct } : t))
            );
          },
        });
        setTasks((prev) =>
          prev.map((t) =>
            t.localId === localId
              ? { ...t, progressPct: 100, status: 'completed', assetId: uploaded.id }
              : t
          )
        );
        if (uploaded.mediaType === 'video' || uploaded.mediaType === 'image' || uploaded.mediaType === 'gif') {
          uploadedFilesByAssetIdRef.current[uploaded.id] = file;
        }
        onAddMediaAssets([uploaded]);
        setForm((prev) => ({
          ...prev,
          mediaAssetIds: Array.from(new Set([...(prev.mediaAssetIds || []), uploaded.id])),
          imageUrl:
            !prev.imageUrl && uploaded.mediaType === 'image' && uploaded.downloadUrl.startsWith('https://')
              ? uploaded.downloadUrl
              : prev.imageUrl,
          gifUrl:
            !prev.gifUrl && uploaded.mediaType === 'gif' && uploaded.downloadUrl.startsWith('https://')
              ? uploaded.downloadUrl
              : prev.gifUrl,
          videoUrl:
            !prev.videoUrl && uploaded.mediaType === 'video' && uploaded.downloadUrl.startsWith('https://')
              ? uploaded.downloadUrl
              : prev.videoUrl,
        }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al subir archivo.';
        setTasks((prev) =>
          prev.map((t) =>
            t.localId === localId
              ? {
                  ...t,
                  status: msg.toLowerCase().includes('cancel') ? 'cancelled' : 'error',
                  errorMessage: msg,
                }
              : t
          )
        );
      }
    }
  };

  const runVideoAnalysis = async (opts: {
    file?: File | null;
    videoUrl?: string;
    imageUrl?: string;
    mediaType?: 'video' | 'image' | 'auto';
    videoTitle?: string;
  }) => {
    const isImageTarget =
      opts.mediaType === 'image' ||
      Boolean(opts.imageUrl) ||
      Boolean(opts.file && opts.file.type.startsWith('image/'));
    setVideoAnalyzing(true);
    setVideoAnalysisError('');
    setVideoAppliedBanner('');
    setVideoCapturedFrames([]);
    setVideoSuggestion(null);
    setVideoAnalysisStatus(
      isImageTarget ? 'Preparando análisis de la imagen...' : 'Preparando análisis del video...'
    );
    try {
      const result = await analyzeExerciseVideo({
        file: opts.file || undefined,
        videoUrl: opts.videoUrl || undefined,
        imageUrl: opts.imageUrl || undefined,
        mediaType: opts.mediaType || (isImageTarget ? 'image' : 'video'),
        videoTitle: opts.videoTitle || opts.file?.name || form.name || undefined,
        sport: form.discipline || 'Multi-deporte',
        userHint: form.name ? `Ejercicio actual: ${form.name}` : undefined,
        onStatus: (msg, framesPreview) => {
          setVideoAnalysisStatus(msg);
          if (framesPreview && framesPreview.length > 0) {
            setVideoCapturedFrames(framesPreview);
          }
        },
      });
      setVideoSuggestion(result.proposal);
      setVideoCapturedFrames(result.capturedFrames);
      setVideoAnalysisStatus(
        result.mediaAnalyzedType === 'image'
          ? result.framesAnalyzed > 0
            ? 'Listo: imagen analizada. Revisa y aplica la ficha sugerida.'
            : 'Listo: sugerencia generada a partir de los metadatos de la imagen.'
          : result.framesAnalyzed > 0
          ? `Listo: se analizaron ${result.framesAnalyzed} fotogramas clave. Revisa y aplica la ficha sugerida.`
          : 'Listo: sugerencia generada a partir de los metadatos del enlace.'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo analizar el archivo. Verifica la configuración e intenta nuevamente.';
      setVideoAnalysisError(msg);
      setVideoAnalysisStatus('');
    } finally {
      setVideoAnalyzing(false);
    }
  };

  const handleQuickImportAndAnalyzeVideo = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (quickAnalyzeVideoInputRef.current) {
      quickAnalyzeVideoInputRef.current.value = '';
    }
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setVideoAnalysisError(
        'Selecciona un archivo de video (MP4, MOV, WEBM) o de imagen (JPG, PNG, WEBP, GIF).'
      );
      return;
    }
    // Start analyzing first so the lightweight request is not delayed by the Storage upload
    const analysisPromise = runVideoAnalysis({
      file,
      mediaType: isImage ? 'image' : 'video',
      videoTitle: file.name,
    });
    void handleFilesSelected(files);
    await analysisPromise;
  };

  const handleApplyVideoSuggestion = (mode: 'all' | 'title_and_technique') => {
    if (!videoSuggestion?.suggestedSheet) return;
    setForm((prev) =>
      applySuggestedSheetToExerciseForm(
        prev,
        videoSuggestion.suggestedSheet!,
        videoSuggestion.suggestedTags,
        mode
      )
    );
    setVideoAppliedBanner(
      mode === 'all'
        ? 'Ficha completa aplicada al ejercicio (título, descripción, técnica, objetivos, músculos y prescripción). Revisa y guarda.'
        : 'Título, descripción y técnica aplicados al ejercicio. Revisa y guarda.'
    );
  };

  const handleRetryTask = async (localId: string) => {
    const file = failedFilesRef.current[localId];
    if (!file) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    setTasks((prev) => prev.filter((t) => t.localId !== localId));
    await handleFilesSelected(dt.files);
  };

  const handleAttachExistingAsset = (asset: PlanningMediaAsset) => {
    setForm((prev) => ({
      ...prev,
      mediaAssetIds: Array.from(new Set([...(prev.mediaAssetIds || []), asset.id])),
    }));
    onUpdateMediaAsset(asset.id, {
      relatedExerciseIds: Array.from(new Set([...asset.relatedExerciseIds, form.id])),
    });
  };

  const handleUnlinkAsset = (asset: PlanningMediaAsset) => {
    setForm((prev) => ({
      ...prev,
      mediaAssetIds: (prev.mediaAssetIds || []).filter((id) => id !== asset.id),
    }));
    onUpdateMediaAsset(asset.id, {
      relatedExerciseIds: asset.relatedExerciseIds.filter((id) => id !== form.id),
    });
  };

  const submitWithStatus = (status: ExerciseLifecycleStatus) => {
    if (!form.name.trim()) return;
    const cleanedSteps = (form.stepByStep || []).map((s) => s.trim()).filter(Boolean);
    const cleanedErrors = (form.commonErrors || []).map((s) => s.trim()).filter(Boolean);
    const matchedCat = form.categoryId
      ? (allCategories.length ? allCategories : activeCategories).find((c) => c.id === form.categoryId)
      : undefined;
    const matchedDisc = form.sportId
      ? disciplines.find((d) => d.id === form.sportId)
      : matchedCat
      ? disciplines.find((d) => d.id === matchedCat.disciplineId)
      : undefined;
    const safeRpe = Math.min(10, Math.max(1, Number(form.recommendedParams?.rpe ?? form.defaultRpe ?? 7) || 7));
    const safeDuration = Math.max(1, Number(form.defaultDurationMin ?? 15) || 15);
    const finalItem = normalizeExerciseItem({
      ...form,
      name: form.name.trim(),
      nameEn: form.nameEn?.trim() || form.name.trim(),
      sportId: matchedDisc?.id || form.sportId,
      discipline: matchedDisc?.name || form.discipline,
      category: matchedCat?.name || form.category,
      instructions: form.description?.trim() || form.instructions?.trim() || 'Ejecución técnica controlada.',
      description: form.description?.trim() || form.instructions?.trim() || 'Ejecución técnica controlada.',
      stepByStep: cleanedSteps.length > 0 ? cleanedSteps : undefined,
      commonErrors: cleanedErrors.length > 0 ? cleanedErrors : undefined,
      targetMetric: form.recommendedParams?.reps || form.targetMetric || '4x8 reps',
      defaultRpe: safeRpe,
      defaultDurationMin: safeDuration,
      linkedUserIds:
        Array.isArray(form.linkedUsers) && form.linkedUsers.length > 0
          ? Array.from(new Set(form.linkedUsers.map((u) => u.id)))
          : undefined,
      linkedUsers:
        Array.isArray(form.linkedUsers) && form.linkedUsers.length > 0
          ? form.linkedUsers
          : undefined,
      status,
      ownerName: form.ownerName || actorName,
      institutionId,
      updatedAtISO: new Date().toISOString(),
    });
    saveEntityMedia(finalItem.id, quickMediaAttachments);
    if (importedTactical?.project) {
      try {
        setCloudLocalItem(
          `sportpro_exercise_board_${finalItem.id}`,
          JSON.stringify({
            ...importedTactical.project,
            linkedExerciseId: finalItem.id,
            thumbnailDataUrl: finalItem.imageUrl || importedTactical.image2dUrl,
          })
        );
      } catch {
        // ignore storage quota
      }
    }
    onSaveExercise(finalItem, !isEditing, parentForVariant);
  };

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const availableScopes: Array<{ id: ExerciseScope; label: string }> = [
    ...(capabilities.canManageGlobal ? [{ id: 'global' as ExerciseScope, label: 'Global SportPro' }] : []),
    ...(capabilities.canManageInstitutional ? [{ id: 'institutional' as ExerciseScope, label: 'Institucional' }] : []),
    ...(capabilities.canManagePersonal ? [{ id: 'personal' as ExerciseScope, label: 'Personal' }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div
        className={`flex max-h-[93vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}
      >
        {/* Header */}
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-500">
              {parentForVariant
                ? `CREAR VARIANTE DE: ${parentForVariant.name}`
                : isEditing
                ? `EDITOR FICHA COMPLETA · ${form.code}`
                : 'CONSTRUCTOR DE EJERCICIO PROFESIONAL'}
            </p>
            <h3 className="text-base font-display font-bold">
              {form.name || 'Nuevo Ejercicio Multi-Deporte'}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTacticalPickerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5" />
              Importar de Pizarra Táctica
            </button>
            {capabilities.canUseAI && (
              <button
                type="button"
                onClick={() => onOpenAIForExercise(form)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Completar / Sugerir con IA
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl p-2 cursor-pointer ${isDark ? 'hover:bg-[#182032]' : 'hover:bg-slate-100'}`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Subtabs */}
        <div className={`flex gap-1 overflow-x-auto border-b px-6 py-2 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          {[
            { id: 'identity', label: 'Ficha & Clasificación' },
            { id: 'technique', label: 'Ejecución & Técnica' },
            { id: 'params', label: 'Parámetros Recomendados' },
            {
              id: 'media',
              label: `Centro Multimedia (${linkedAssets.length + legacyMedia.length + (form.imageUrl ? 1 : 0)})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                tab === t.id
                  ? 'bg-rose-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:bg-[#182032] hover:text-slate-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 text-xs">
          {tab === 'identity' && (
            <div className="space-y-4">
              {importedTactical ? (
                <div
                  className={`flex flex-col sm:flex-row items-center gap-4 rounded-2xl border p-3.5 ${
                    isDark ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-emerald-300 bg-emerald-50'
                  }`}
                >
                  {form.imageUrl && (
                    <img
                      src={form.imageUrl}
                      alt={form.name || 'Vista Táctica Importada'}
                      className="h-24 w-44 shrink-0 rounded-xl border border-white/15 object-cover bg-slate-950 shadow-md"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-950">
                        Importado desde {importedTactical.sourceLabel}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-400">
                        Ficha técnica, parámetros e imagen cargados completamente
                      </span>
                    </div>
                    <p className={`text-[11px] ${mutedCls}`}>
                      La imagen del ejercicio ya quedó asignada directamente con el diseño creado en la pizarra. Podés ajustar cualquier campo antes de guardar.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {importedTactical.image3dUrl && (
                        <div className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/40 p-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setImportedTactical({ ...importedTactical, activeMode: '2d' });
                              setForm((prev) => ({ ...prev, imageUrl: importedTactical.image2dUrl }));
                            }}
                            className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                              importedTactical.activeMode === '2d'
                                ? 'bg-rose-600 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            Diagrama Táctico 2D
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setImportedTactical({ ...importedTactical, activeMode: '3d' });
                              setForm((prev) => ({
                                ...prev,
                                imageUrl: importedTactical.image3dUrl || importedTactical.image2dUrl,
                              }));
                            }}
                            className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                              importedTactical.activeMode === '3d'
                                ? 'bg-rose-600 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            Captura 3D Guardada
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setTacticalPickerOpen(true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Elegir otra pizarra
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                !isEditing &&
                !parentForVariant && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                      isDark ? 'border-emerald-500/25 bg-[#0B0E14]' : 'border-emerald-200 bg-emerald-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                        <Compass className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold">¿Creaste este ejercicio en Pizarra Táctica?</p>
                        <p className={`text-[11px] ${mutedCls}`}>
                          Importalo completo con jugadores, equipamiento, pasos tácticos, parámetros e imagen real de la pizarra.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTacticalPickerOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 cursor-pointer"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Importar Pizarra Táctica
                    </button>
                  </div>
                )
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold">Nombre en Español *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ej. Sentadilla Búlgara con Mancuernas"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Nombre en Inglés</label>
                  <input
                    value={form.nameEn || ''}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                    placeholder="Ej. Dumbbell Bulgarian Split Squat"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-semibold">Código</label>
                    <input
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">Ámbito / Permiso</label>
                    <select
                      value={form.scope || 'institutional'}
                      onChange={(e) => setForm({ ...form, scope: e.target.value as ExerciseScope })}
                      className={inputCls}
                    >
                      {availableScopes.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Deporte / Disciplina</label>
                  <select
                    value={form.sportId || form.discipline}
                    onChange={(e) => {
                      const val = e.target.value;
                      const matchedDisc = disciplines.find((d) => d.id === val || d.name === val);
                      setForm({
                        ...form,
                        sportId: matchedDisc?.id || undefined,
                        discipline: matchedDisc?.name || val,
                        categoryId:
                          matchedDisc && form.categoryId
                            ? allCategories.find((c) => c.id === form.categoryId)?.disciplineId ===
                              matchedDisc.id
                              ? form.categoryId
                              : undefined
                            : form.categoryId,
                      });
                    }}
                    className={inputCls}
                  >
                    {disciplines.length > 0 && (
                      <optgroup label="Disciplinas de la Institución">
                        {disciplines.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Genérico / Otros">
                      {SPORTS_DISCIPLINES_CATALOG.filter(
                        (s) => !disciplines.some((d) => d.name.toLowerCase() === s.toLowerCase())
                      ).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Bloque Técnico / Clasificación</label>
                  <div className="flex gap-1.5">
                    <select
                      value={form.category || form.blockType}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matchedBlock = EXERCISE_BLOCK_TYPES.find((b) => b === val);
                        setForm({
                          ...form,
                          category: val,
                          blockType: (matchedBlock || form.blockType) as ExerciseBlockType,
                        });
                      }}
                      className={inputCls}
                    >
                      {EXERCISE_BLOCK_TYPES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                      {categories
                        .filter((c) => !EXERCISE_BLOCK_TYPES.includes(c.name as ExerciseBlockType))
                        .map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="mt-1 flex gap-1">
                    <input
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      placeholder="+ Nuevo bloque técnico..."
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newCategoryInput.trim()) return;
                        onCreateCategory(newCategoryInput.trim());
                        setForm({ ...form, category: newCategoryInput.trim() });
                        setNewCategoryInput('');
                      }}
                      className={`shrink-0 rounded-xl border px-2.5 font-bold hover:border-rose-500 cursor-pointer ${isDark ? 'border-white/[0.10]' : 'border-slate-200/90'}`}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Tipo de Ejercicio</label>
                  <select
                    value={form.exerciseType || 'Fuerza'}
                    onChange={(e) => setForm({ ...form, exerciseType: e.target.value as ExerciseType })}
                    className={inputCls}
                  >
                    {EXERCISE_TYPES_CATALOG.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Objetivo Principal</label>
                  <select
                    value={form.primaryObjective || TRAINING_OBJECTIVES_CATALOG[0]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        primaryObjective: e.target.value,
                        objectives: Array.from(new Set([e.target.value, ...(form.secondaryObjectives || [])])),
                      })
                    }
                    className={inputCls}
                  >
                    {TRAINING_OBJECTIVES_CATALOG.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-semibold">Dificultad</label>
                    <select
                      value={form.difficulty || 'Intermedio'}
                      onChange={(e) =>
                        setForm({ ...form, difficulty: e.target.value as ExerciseDifficulty })
                      }
                      className={inputCls}
                    >
                      {EXERCISE_DIFFICULTIES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">Nivel Progresión</label>
                    <select
                      value={form.level || 'Intermedio'}
                      onChange={(e) =>
                        setForm({ ...form, level: e.target.value, progressionLevel: e.target.value })
                      }
                      className={inputCls}
                    >
                      {progressionLevels.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Grupo Muscular</label>
                  <select
                    value={form.muscleGroup}
                    onChange={(e) => setForm({ ...form, muscleGroup: e.target.value })}
                    className={inputCls}
                  >
                    {MUSCLE_GROUPS_CATALOG.map((mg) => (
                      <option key={mg} value={mg}>
                        {mg}
                      </option>
                    ))}
                    {!MUSCLE_GROUPS_CATALOG.includes(form.muscleGroup) && (
                      <option value={form.muscleGroup}>{form.muscleGroup}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Músculos Principales (coma)</label>
                  <input
                    value={(form.primaryMuscles || []).join(', ')}
                    onChange={(e) => {
                      const arr = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                      setForm({
                        ...form,
                        primaryMuscles: arr,
                        involvedMuscles: Array.from(new Set([...arr, ...(form.secondaryMuscles || [])])),
                      });
                    }}
                    placeholder="Cuádriceps, Glúteo mayor"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Músculos Secundarios (coma)</label>
                  <input
                    value={(form.secondaryMuscles || []).join(', ')}
                    onChange={(e) => {
                      const arr = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                      setForm({
                        ...form,
                        secondaryMuscles: arr,
                        involvedMuscles: Array.from(new Set([...(form.primaryMuscles || []), ...arr])),
                      });
                    }}
                    placeholder="Core, Erectores espinales"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Equipamiento</label>
                  <input
                    value={form.equipment}
                    onChange={(e) => setForm({ ...form, equipment: e.target.value })}
                    placeholder="Barra, mancuernas, bandas o peso corporal"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Patrón de Movimiento</label>
                  <select
                    value={form.movementPattern || MOVEMENT_PATTERNS_CATALOG[0]}
                    onChange={(e) => setForm({ ...form, movementPattern: e.target.value })}
                    className={inputCls}
                  >
                    {MOVEMENT_PATTERNS_CATALOG.map((mp) => (
                      <option key={mp} value={mp}>
                        {mp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">Lateralidad & Peso Corporal</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={form.laterality || 'Bilateral'}
                      onChange={(e) =>
                        setForm({ ...form, laterality: e.target.value as ExerciseLaterality })
                      }
                      className={inputCls}
                    >
                      <option value="Bilateral">Bilateral</option>
                      <option value="Unilateral">Unilateral</option>
                      <option value="Mixto">Mixto</option>
                    </select>
                    <label className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700/70 px-2.5 py-2 text-[11px] font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(form.isBodyweight)}
                        onChange={(e) => setForm({ ...form, isBodyweight: e.target.checked })}
                      />
                      Peso corporal
                    </label>
                  </div>
                </div>
              </div>

              {/* Centralized Category & Training Area Sync Panel */}
              {(activeCategories.length > 0 || trainingAreas.length > 0) && (
                <div
                  className={`rounded-2xl border p-4 space-y-3 ${
                    isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-rose-500 uppercase tracking-wider text-[11px]">
                        Categorías por Disciplina & Áreas de Entrenamiento (Sincronizado)
                      </p>
                      <p className={`text-[11px] ${mutedCls}`}>
                        Las categorías disponibles provienen directamente del módulo central «Categorías por Disciplina». Puedes vincular este ejercicio a una o varias categorías sin duplicarlo.
                      </p>
                    </div>
                  </div>

                  {/* Primary Binding */}
                  {(() => {
                    const effectiveCats = activeCategories.filter(
                      (c) => !form.sportId || c.disciplineId === form.sportId
                    );
                    const currentCat = (allCategories.length ? allCategories : activeCategories).find(
                      (c) => c.id === form.categoryId
                    );
                    const currentDisc = disciplines.find(
                      (d) => d.id === (form.sportId || currentCat?.disciplineId)
                    );
                    const availAreas = getAreasForCategory(trainingAreas, currentCat || null, currentDisc || null);
                    const currentArea = trainingAreas.find((a) => a.id === form.areaId);

                    return (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block font-semibold">Categoría Principal</label>
                          <select
                            value={form.categoryId || ''}
                            onChange={(e) => {
                              const cid = e.target.value || undefined;
                              const cat = (allCategories.length ? allCategories : activeCategories).find(
                                (c) => c.id === cid
                              );
                              const disc = cat
                                ? disciplines.find((d) => d.id === cat.disciplineId)
                                : currentDisc;
                              const prevBindings = normalizeBindings(form);
                              const nextPrimary: CategoryAreaBinding | null = cid
                                ? {
                                    sportId: cat?.disciplineId || disc?.id || '',
                                    categoryId: cid,
                                    areaId: form.areaId,
                                    subareaId: form.subareaId,
                                  }
                                : null;
                              const nextBindings = nextPrimary
                                ? [
                                    nextPrimary,
                                    ...prevBindings.filter((b) => b.categoryId !== cid),
                                  ]
                                : prevBindings.filter((b) => b.categoryId !== form.categoryId);
                              setForm({
                                ...form,
                                categoryId: cid,
                                category: cat?.name,
                                sportId: cat?.disciplineId || form.sportId,
                                discipline: disc?.name || form.discipline,
                                categoryIds: Array.from(
                                  new Set(nextBindings.map((b) => b.categoryId).filter(Boolean))
                                ),
                                categoryBindings: nextBindings,
                              });
                            }}
                            className={inputCls}
                          >
                            <option value="">General / Sin categoría específica</option>
                            {currentCat && getEffectiveArchiveStatus(currentCat) === 'archived' && (
                              <option value={currentCat.id}>
                                {currentCat.name} (Archivada)
                              </option>
                            )}
                            {effectiveCats.map((cat) => {
                              const disc = disciplines.find((d) => d.id === cat.disciplineId);
                              return (
                                <option key={cat.id} value={cat.id}>
                                  {cat.name} ({disc?.name || 'Disciplina'})
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block font-semibold">Área de Entrenamiento</label>
                          <select
                            value={form.areaId || ''}
                            onChange={(e) => {
                              const areaId = e.target.value || undefined;
                              const prevBindings = normalizeBindings(form);
                              const updatedBindings = prevBindings.map((b, idx) =>
                                idx === 0 ? { ...b, areaId, subareaId: undefined } : b
                              );
                              setForm({
                                ...form,
                                areaId,
                                subareaId: undefined,
                                categoryBindings:
                                  updatedBindings.length > 0
                                    ? updatedBindings
                                    : areaId
                                    ? [
                                        {
                                          sportId: form.sportId || '',
                                          categoryId: form.categoryId || '',
                                          areaId,
                                        },
                                      ]
                                    : undefined,
                              });
                            }}
                            className={inputCls}
                          >
                            <option value="">Todas / Sin área específica</option>
                            {availAreas.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name} ({a.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block font-semibold">Subárea</label>
                          <select
                            value={form.subareaId || ''}
                            disabled={!currentArea || currentArea.subareas.length === 0}
                            onChange={(e) => {
                              const subareaId = e.target.value || undefined;
                              const prevBindings = normalizeBindings(form);
                              const updatedBindings = prevBindings.map((b, idx) =>
                                idx === 0 ? { ...b, subareaId } : b
                              );
                              setForm({
                                ...form,
                                subareaId,
                                categoryBindings: updatedBindings.length > 0 ? updatedBindings : form.categoryBindings,
                              });
                            }}
                            className={inputCls}
                          >
                            <option value="">General del área</option>
                            {(currentArea?.subareas || []).map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                {sub.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Multi-Category Bindings */}
                  <div className="pt-2 border-t border-slate-800/40 space-y-2">
                    <p className="font-semibold text-[11px]">
                      Vínculos Activos ({normalizeBindings(form).length}) — Reutiliza este ejercicio en múltiples categorías/áreas sin duplicar
                    </p>
                    {normalizeBindings(form).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {normalizeBindings(form).map((b, idx) => {
                          const cat = (allCategories.length ? allCategories : activeCategories).find(
                            (c) => c.id === b.categoryId
                          );
                          const disc = disciplines.find((d) => d.id === (b.sportId || cat?.disciplineId));
                          const area = trainingAreas.find((a) => a.id === b.areaId);
                          const sub = area?.subareas.find((s) => s.id === b.subareaId);
                          return (
                            <span
                              key={`${b.categoryId}_${b.areaId || 'all'}_${idx}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/40 px-2.5 py-1 text-[11px] font-semibold"
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: cat?.color || area?.color || '#C83246' }}
                              />
                              <span>
                                {disc?.name || 'Multi'} · {cat?.name || 'General'}
                                {area ? ` · ${area.name}` : ''}
                                {sub ? ` (${sub.name})` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextBindings = normalizeBindings(form).filter((_, i) => i !== idx);
                                  const nextCatIds = Array.from(
                                    new Set(nextBindings.map((x) => x.categoryId).filter(Boolean))
                                  );
                                  setForm({
                                    ...form,
                                    categoryBindings: nextBindings,
                                    categoryIds: nextCatIds,
                                    categoryId: nextBindings[0]?.categoryId,
                                    areaId: nextBindings[0]?.areaId,
                                    subareaId: nextBindings[0]?.subareaId,
                                  });
                                }}
                                className="text-slate-400 hover:text-rose-400"
                                title="Quitar vínculo"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Add additional category/area binding */}
                    {(() => {
                      const filteredExtraCats = activeCategories.filter(
                        (c) => !extraBindSportId || c.disciplineId === extraBindSportId
                      );
                      const chosenExtraCat = activeCategories.find((c) => c.id === extraBindCategoryId);
                      const chosenExtraDisc = disciplines.find(
                        (d) => d.id === (extraBindSportId || chosenExtraCat?.disciplineId)
                      );
                      const availExtraAreas = getAreasForCategory(
                        trainingAreas,
                        chosenExtraCat || null,
                        chosenExtraDisc || null
                      );
                      const chosenExtraArea = availExtraAreas.find((a) => a.id === extraBindAreaId);

                      return (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5 items-center">
                          <select
                            value={extraBindSportId}
                            onChange={(e) => {
                              setExtraBindSportId(e.target.value);
                              setExtraBindCategoryId('');
                            }}
                            className={inputCls}
                          >
                            <option value="">Todas las disciplinas</option>
                            {disciplines.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={extraBindCategoryId}
                            onChange={(e) => setExtraBindCategoryId(e.target.value)}
                            className={inputCls}
                          >
                            <option value="">Elegir categoría...</option>
                            {filteredExtraCats.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={extraBindAreaId}
                            onChange={(e) => {
                              setExtraBindAreaId(e.target.value);
                              setExtraBindSubareaId('');
                            }}
                            className={inputCls}
                          >
                            <option value="">Área (opcional)</option>
                            {availExtraAreas.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={extraBindSubareaId}
                            disabled={!chosenExtraArea}
                            onChange={(e) => setExtraBindSubareaId(e.target.value)}
                            className={inputCls}
                          >
                            <option value="">Subárea (opcional)</option>
                            {(chosenExtraArea?.subareas || []).map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!extraBindCategoryId && !extraBindAreaId}
                            onClick={() => {
                              const cat = activeCategories.find((c) => c.id === extraBindCategoryId);
                              const newBind: CategoryAreaBinding = {
                                sportId: cat?.disciplineId || extraBindSportId || '',
                                categoryId: extraBindCategoryId,
                                areaId: extraBindAreaId || undefined,
                                subareaId: extraBindSubareaId || undefined,
                              };
                              const current = normalizeBindings(form);
                              const duplicate = current.some(
                                (b) =>
                                  b.categoryId === newBind.categoryId &&
                                  (b.areaId || '') === (newBind.areaId || '') &&
                                  (b.subareaId || '') === (newBind.subareaId || '')
                              );
                              if (duplicate) return;
                              const nextBindings = [...current, newBind];
                              setForm({
                                ...form,
                                categoryId: form.categoryId || newBind.categoryId || undefined,
                                sportId: form.sportId || newBind.sportId || undefined,
                                areaId: form.areaId || newBind.areaId,
                                subareaId: form.subareaId || newBind.subareaId,
                                categoryIds: Array.from(
                                  new Set(nextBindings.map((b) => b.categoryId).filter(Boolean))
                                ),
                                categoryBindings: nextBindings,
                              });
                              setExtraBindCategoryId('');
                              setExtraBindAreaId('');
                              setExtraBindSubareaId('');
                            }}
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] font-bold text-rose-500 hover:bg-rose-600 hover:text-white disabled:opacity-40 whitespace-nowrap cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Vincular
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Secondary Objectives */}
              <div>
                <label className="mb-1 block font-semibold">Objetivos Secundarios</label>
                <div className="flex flex-wrap gap-1.5">
                  {TRAINING_OBJECTIVES_CATALOG.map((obj) => {
                    const selected = (form.secondaryObjectives || []).includes(obj);
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => {
                          const curr = form.secondaryObjectives || [];
                          const next = selected ? curr.filter((x) => x !== obj) : [...curr, obj];
                          setForm({
                            ...form,
                            secondaryObjectives: next,
                            objectives: Array.from(
                              new Set([form.primaryObjective || TRAINING_OBJECTIVES_CATALOG[0], ...next])
                            ),
                          });
                        }}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          selected
                            ? 'border-rose-500/60 bg-rose-500/15 text-rose-500'
                            : isDark
                            ? 'border-white/[0.08] text-slate-400 hover:border-white/[0.16]'
                            : 'border-slate-200/90 text-slate-600'
                        }`}
                      >
                        {obj}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="mb-1 block font-semibold">Etiquetas Técnicas (Tags)</label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(form.tags || []).map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-500"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, tags: (form.tags || []).filter((x) => x !== t) })
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {tagsCatalog
                    .filter((tc) => !(form.tags || []).includes(tc.name))
                    .map((tc) => (
                      <button
                        key={tc.id}
                        type="button"
                        onClick={() =>
                          setForm({ ...form, tags: [...(form.tags || []), tc.name] })
                        }
                        className={`rounded-lg border px-2 py-1 text-[11px] ${
                          isDark ? 'border-white/[0.08] text-slate-400' : 'border-slate-200/90 text-slate-600'
                        }`}
                      >
                        + {tc.name}
                      </button>
                    ))}
                </div>
                <div className="mt-2 flex max-w-sm gap-1.5">
                  <input
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    placeholder="Agregar etiqueta personalizada..."
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newTagInput.trim();
                      if (!clean) return;
                      onCreateTag(clean);
                      setForm({
                        ...form,
                        tags: Array.from(new Set([...(form.tags || []), clean])),
                      });
                      setNewTagInput('');
                    }}
                    className={`shrink-0 rounded-xl border px-3 font-semibold hover:border-rose-500 cursor-pointer ${isDark ? 'border-white/[0.10]' : 'border-slate-200/90'}`}
                  >
                    Agregar
                  </button>
                </div>
              </div>

              {/* Vinculación opcional a deportistas / alumnos / usuarios */}
              <ExerciseLinkedUsersPicker
                institutionId={institutionId}
                value={form.linkedUsers || []}
                onChange={(nextUsers) =>
                  setForm({
                    ...form,
                    linkedUsers: nextUsers,
                    linkedUserIds: nextUsers.map((u) => u.id),
                  })
                }
                isDark={isDark}
              />
            </div>
          )}

          {tab === 'technique' && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block font-semibold">Descripción Completa</label>
                <textarea
                  rows={3}
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe propósito biomecánico, demanda neuromuscular y contexto deportivo..."
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">Posición Inicial</label>
                  <textarea
                    rows={2}
                    value={form.initialPosition || ''}
                    onChange={(e) => setForm({ ...form, initialPosition: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Respiración</label>
                  <textarea
                    rows={2}
                    value={form.breathing || ''}
                    onChange={(e) => setForm({ ...form, breathing: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-semibold">Ejecución Paso a Paso</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, stepByStep: [...(form.stepByStep || []), ''] })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Añadir paso
                  </button>
                </div>
                <div className="space-y-2">
                  {(form.stepByStep || ['']).map((step, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-center font-mono text-[11px] font-bold text-rose-500">
                        {idx + 1}.
                      </span>
                      <input
                        value={step}
                        onChange={(e) => {
                          const next = [...(form.stepByStep || [])];
                          next[idx] = e.target.value;
                          setForm({ ...form, stepByStep: next });
                        }}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            stepByStep: (form.stepByStep || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-semibold">Errores Frecuentes</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, commonErrors: [...(form.commonErrors || []), ''] })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400"
                  >
                    <Plus className="h-3 w-3" /> Añadir error
                  </button>
                </div>
                <div className="space-y-2">
                  {(form.commonErrors || ['']).map((err, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={err}
                        onChange={(e) => {
                          const next = [...(form.commonErrors || [])];
                          next[idx] = e.target.value;
                          setForm({ ...form, commonErrors: next });
                        }}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            commonErrors: (form.commonErrors || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">Recomendaciones Técnicas</label>
                  <textarea
                    rows={2}
                    value={form.technicalRecommendations || ''}
                    onChange={(e) =>
                      setForm({ ...form, technicalRecommendations: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Precauciones y Seguridad</label>
                  <textarea
                    rows={2}
                    value={form.precautions || ''}
                    onChange={(e) => setForm({ ...form, precautions: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'params' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-300">
                Estos parámetros sirven como prescripción base al insertar este ejercicio en Planificaciones. Editarlos en una sesión NO altera el registro original de la biblioteca.
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block font-semibold">Series</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={rp.sets ?? 4}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, sets: Number(e.target.value) || 1 },
                      })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Repeticiones / Prescripción</label>
                  <input
                    value={rp.reps ?? form.targetMetric}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        targetMetric: e.target.value,
                        recommendedParams: { ...rp, reps: e.target.value },
                      })
                    }
                    placeholder="Ej. 8-10 reps"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Carga Sugerida</label>
                  <input
                    value={rp.load ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, load: e.target.value },
                      })
                    }
                    placeholder="Ej. 75% 1RM o 2x20 kg"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Tiempo</label>
                  <input
                    value={rp.time ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, time: e.target.value },
                      })
                    }
                    placeholder="Ej. 20 min / 30 s"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Distancia</label>
                  <input
                    value={rp.distance ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, distance: e.target.value },
                      })
                    }
                    placeholder="Ej. 20 m o N/A"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Descanso</label>
                  <input
                    value={rp.rest ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, rest: e.target.value },
                      })
                    }
                    placeholder="Ej. 90 s"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Intensidad</label>
                  <select
                    value={rp.intensity ?? 'Media'}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, intensity: e.target.value },
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Muy Baja">Muy Baja</option>
                    <option value="Baja">Baja</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                    <option value="Máxima">Máxima</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">RPE (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rp.rpe ?? form.defaultRpe}
                    onChange={(e) => {
                      const val = Math.min(10, Math.max(1, Number(e.target.value) || 5));
                      setForm({
                        ...form,
                        defaultRpe: val,
                        recommendedParams: { ...rp, rpe: val },
                      });
                    }}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">RIR (Rep. en Reserva)</label>
                  <input
                    type="number"
                    min={0}
                    max={8}
                    value={rp.rir ?? 2}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, rir: Number(e.target.value) || 0 },
                      })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Tempo (Exc-Pausa-Conc)</label>
                  <input
                    value={rp.tempo ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, tempo: e.target.value },
                      })
                    }
                    placeholder="Ej. 3-1-X-0"
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold">Frecuencia Sugerida</label>
                  <input
                    value={rp.frequency ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recommendedParams: { ...rp, frequency: e.target.value },
                      })
                    }
                    placeholder="Ej. 2 veces por semana (MD-4 / MD-2)"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'media' && (
            <div className="space-y-5">
              {/* Drag and drop zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  dragOver
                    ? 'border-rose-500 bg-rose-500/10'
                    : isDark
                    ? 'border-white/[0.10] bg-[#0B0E14]'
                    : 'border-slate-300 bg-slate-50'
                }`}
              >
                <Upload className="mb-2 h-8 w-8 text-rose-500" />
                <p className="text-xs font-bold">
                  Arrastra y suelta o selecciona múltiples archivos para Firebase Storage
                </p>
                <p className={`mt-1 text-[11px] ${mutedCls}`}>
                  Compatibles: JPG, JPEG, PNG, WEBP, MP4, MOV, WEBM, GIF animados y PDF técnicos
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.gif,.pdf"
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
                <input
                  ref={quickAnalyzeVideoInputRef}
                  type="file"
                  accept="video/*,image/*"
                  className="hidden"
                  onChange={(e) => void handleQuickImportAndAnalyzeVideo(e.target.files)}
                />
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-500 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Seleccionar desde Computadora
                  </button>
                  <button
                    type="button"
                    disabled={videoAnalyzing}
                    onClick={() => quickAnalyzeVideoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-sky-400 disabled:opacity-50 cursor-pointer"
                  >
                    {videoAnalyzing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ScanEye className="h-3.5 w-3.5" />
                    )}
                    {videoAnalyzing ? 'Analizando...' : 'Importar y Analizar Video / Imagen'}
                  </button>
                </div>
                {uploadError && <p className="mt-2 text-xs font-semibold text-rose-400">{uploadError}</p>}
              </div>

              {/* Video / Image Analysis Feedback & Reviewable Suggestions */}
              {(videoAnalyzing || videoAnalysisStatus || videoAnalysisError || videoSuggestion) && (
                <div
                  className={`rounded-2xl border p-4 text-xs ${
                    isDark ? 'border-sky-500/35 bg-sky-500/5' : 'border-sky-300 bg-sky-50/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-sky-500">
                      {videoAnalyzing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ScanEye className="h-4 w-4" />
                      )}
                      <span>Análisis de Video / Imagen del Ejercicio</span>
                    </div>
                    {!videoAnalyzing && (videoSuggestion || videoAnalysisError) && (
                      <button
                        type="button"
                        onClick={() => {
                          setVideoSuggestion(null);
                          setVideoAnalysisError('');
                          setVideoAnalysisStatus('');
                          setVideoCapturedFrames([]);
                          setVideoAppliedBanner('');
                        }}
                        className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        Descartar
                      </button>
                    )}
                  </div>

                  {videoAnalysisStatus && (
                    <p className={`mt-1.5 text-[11px] font-medium ${mutedCls}`}>
                      {videoAnalysisStatus}
                    </p>
                  )}

                  {videoCapturedFrames.length > 0 && (
                    <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                      {videoCapturedFrames.map((frame, i) => (
                        <img
                          key={i}
                          src={frame}
                          alt={
                            videoCapturedFrames.length === 1
                              ? 'Imagen analizada'
                              : `Fotograma clave ${i + 1}`
                          }
                          className={`shrink-0 rounded-lg border border-sky-500/30 object-cover ${
                            videoCapturedFrames.length === 1 ? 'h-24 w-40' : 'h-16 w-28'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {videoAnalysisError && (
                    <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5 text-[11px] font-semibold text-rose-400">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{videoAnalysisError}</span>
                    </div>
                  )}

                  {videoAppliedBanner && (
                    <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-2.5 text-[11px] font-semibold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{videoAppliedBanner}</span>
                    </div>
                  )}

                  {videoSuggestion?.suggestedSheet && (
                    <div className="mt-3 space-y-2.5 border-t border-sky-500/20 pt-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            Título sugerido
                          </p>
                          <p className="text-sm font-extrabold">
                            {videoSuggestion.suggestedSheet.name}
                          </p>
                          {videoSuggestion.suggestedSheet.nameEn && (
                            <p className={`text-[11px] italic ${mutedCls}`}>
                              {videoSuggestion.suggestedSheet.nameEn}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleApplyVideoSuggestion('title_and_technique')}
                            className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                              isDark
                                ? 'border-sky-500/40 bg-[#0B0E14] text-sky-300 hover:bg-sky-500/15'
                                : 'border-sky-300 bg-white text-sky-700 hover:bg-sky-100'
                            }`}
                          >
                            Solo Título y Técnica
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyVideoSuggestion('all')}
                            className="rounded-xl bg-emerald-500 px-3.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                          >
                            Aplicar Todo a la Ficha
                          </button>
                        </div>
                      </div>

                      <p className="leading-relaxed">
                        <strong>Cómo se realiza:</strong>{' '}
                        {videoSuggestion.suggestedSheet.description}
                      </p>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {videoSuggestion.suggestedSheet.primaryObjective && (
                          <div className={`rounded-lg border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}>
                            <p className="text-[10px] font-bold uppercase text-emerald-400">Objetivo general</p>
                            <p className="mt-0.5 font-semibold">{videoSuggestion.suggestedSheet.primaryObjective}</p>
                            {videoSuggestion.suggestedSheet.secondaryObjectives &&
                              videoSuggestion.suggestedSheet.secondaryObjectives.length > 0 && (
                                <p className={`mt-1 text-[11px] ${mutedCls}`}>
                                  Específicos: {videoSuggestion.suggestedSheet.secondaryObjectives.join(' · ')}
                                </p>
                              )}
                          </div>
                        )}
                        <div className={`rounded-lg border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}>
                          <p className="text-[10px] font-bold uppercase text-rose-400">Prescripción y parámetros</p>
                          <p className="mt-0.5 font-mono font-bold">
                            {videoSuggestion.suggestedSheet.recommendedSets ?? 3}x
                            {videoSuggestion.suggestedSheet.recommendedReps || '8-10'} ·{' '}
                            {videoSuggestion.suggestedSheet.recommendedRest || '60-90 s'} · RPE{' '}
                            {videoSuggestion.suggestedSheet.recommendedRpe ?? 7} · RIR{' '}
                            {videoSuggestion.suggestedSheet.recommendedRir ?? 2}
                          </p>
                          <p className={`mt-0.5 text-[11px] ${mutedCls}`}>
                            {videoSuggestion.suggestedSheet.equipment} ·{' '}
                            {videoSuggestion.suggestedSheet.difficulty} ·{' '}
                            {videoSuggestion.suggestedSheet.movementPattern}
                          </p>
                        </div>
                      </div>

                      {videoSuggestion.suggestedSheet.stepByStep &&
                        videoSuggestion.suggestedSheet.stepByStep.length > 0 && (
                          <div className={`rounded-lg border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}>
                            <p className="mb-1 text-[10px] font-bold uppercase text-amber-400">
                              Técnica paso a paso
                            </p>
                            <ol className="list-decimal space-y-0.5 pl-4 text-[11px] leading-relaxed">
                              {videoSuggestion.suggestedSheet.stepByStep.map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ol>
                          </div>
                        )}

                      <p className={`text-[11px] ${mutedCls}`}>
                        <strong>Músculos:</strong>{' '}
                        {(videoSuggestion.suggestedSheet.primaryMuscles || []).join(', ')}
                        {videoSuggestion.suggestedSheet.secondaryMuscles?.length
                          ? ` · Sec.: ${videoSuggestion.suggestedSheet.secondaryMuscles.join(', ')}`
                          : ''}
                        {videoSuggestion.suggestedTags?.length
                          ? ` · Tags: #${videoSuggestion.suggestedTags.join(' #')}`
                          : ''}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Active upload tasks with progress, cancel, retry */}
              {tasks.length > 0 && (
                <div className="space-y-2">
                  <p className="font-bold uppercase tracking-wider text-rose-500">Cola de Subida</p>
                  {tasks.map((t) => (
                    <div
                      key={t.localId}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="truncate font-semibold">{t.fileName}</span>
                          <span className="font-mono text-[11px] tabular-nums">
                            {formatBytes(t.sizeBytes)} · {t.progressPct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all ${
                              t.status === 'error'
                                ? 'bg-rose-500'
                                : t.status === 'completed'
                                ? 'bg-emerald-500'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${t.progressPct}%` }}
                          />
                        </div>
                        {t.errorMessage && (
                          <p className="mt-1 text-[11px] text-rose-400">{t.errorMessage}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {t.status === 'uploading' && (
                          <button
                            type="button"
                            onClick={() => cancelMediaUpload(t.localId)}
                            className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-400"
                          >
                            Cancelar
                          </button>
                        )}
                        {(t.status === 'error' || t.status === 'cancelled') && (
                          <button
                            type="button"
                            onClick={() => handleRetryTask(t.localId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-400"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Reintentar
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Linked files gallery + inline description edit & delete */}
              {linkedAssets.length > 0 && (
                <div>
                  <p className="mb-2 font-bold uppercase tracking-wider text-emerald-400">
                    Archivos Vinculados ({linkedAssets.length})
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {linkedAssets.map((asset) => (
                      <div
                        key={asset.id}
                        className={`rounded-xl border p-3 ${
                          isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            {asset.mediaType === 'pdf' ? (
                              <FileText className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : asset.mediaType === 'video' ? (
                              <Film className="h-4 w-4 shrink-0 text-rose-400" />
                            ) : (
                              <ImageIcon className="h-4 w-4 shrink-0 text-sky-400" />
                            )}
                            <span className="truncate font-bold">{asset.title}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {(asset.mediaType === 'video' ||
                              asset.mediaType === 'image' ||
                              asset.mediaType === 'gif') && (
                              <button
                                type="button"
                                disabled={videoAnalyzing}
                                onClick={() =>
                                  void runVideoAnalysis({
                                    file: uploadedFilesByAssetIdRef.current[asset.id] || null,
                                    videoUrl:
                                      asset.mediaType === 'video' && asset.downloadUrl?.startsWith('http')
                                        ? asset.downloadUrl
                                        : undefined,
                                    imageUrl:
                                      (asset.mediaType === 'image' || asset.mediaType === 'gif') &&
                                      (asset.downloadUrl?.startsWith('http') ||
                                        asset.downloadUrl?.startsWith('data:image/'))
                                        ? asset.downloadUrl
                                        : undefined,
                                    mediaType: asset.mediaType === 'video' ? 'video' : 'image',
                                    videoTitle: asset.title,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[10px] font-bold text-sky-400 hover:bg-sky-500/20 disabled:opacity-50 cursor-pointer"
                                title={
                                  asset.mediaType === 'video'
                                    ? 'Analizar video para sugerir título, técnica, repeticiones y objetivos'
                                    : 'Analizar imagen para sugerir título, técnica, repeticiones y objetivos'
                                }
                              >
                                <ScanEye className="h-3 w-3" />
                                {asset.mediaType === 'video' ? 'Analizar Video' : 'Analizar Imagen'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleUnlinkAsset(asset)}
                              className="rounded-lg border border-white/[0.10] px-2 py-1 text-[10px] hover:border-amber-500 cursor-pointer"
                              title="Desvincular de este ejercicio sin borrar archivo"
                            >
                              Desvincular
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUnlinkAsset(asset);
                                onDeleteMediaAsset(asset);
                              }}
                              className="rounded-lg p-1 text-rose-400 hover:bg-rose-500/15"
                              title="Eliminar archivo permanentemente"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-2 flex gap-1.5">
                          <input
                            value={mediaDescDrafts[asset.id] ?? asset.description}
                            onChange={(e) =>
                              setMediaDescDrafts((prev) => ({
                                ...prev,
                                [asset.id]: e.target.value,
                              }))
                            }
                            placeholder="Descripción del recurso..."
                            className={inputCls}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMediaAsset(asset.id, {
                                description: mediaDescDrafts[asset.id] ?? asset.description,
                              })
                            }
                            className="shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2.5 text-[11px] font-semibold text-emerald-400"
                          >
                            Guardar desc.
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reuse existing files from Media Center without duplicating */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold uppercase tracking-wider text-sky-400">
                    Reutilizar Archivos Ya Importados (Sin duplicar en Storage)
                  </p>
                  <input
                    value={reuseSearch}
                    onChange={(e) => setReuseSearch(e.target.value)}
                    placeholder="Buscar en Centro Multimedia..."
                    className={`${inputCls} max-w-xs`}
                  />
                </div>
                {reusableAssets.length === 0 ? (
                  <p className={mutedCls}>
                    No hay otros archivos disponibles para vincular aún. Sube archivos arriba para reutilizarlos luego.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {reusableAssets.slice(0, 9).map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => handleAttachExistingAsset(asset)}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition hover:border-sky-400 cursor-pointer ${
                          isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{asset.title}</p>
                          <p className={`truncate text-[10px] ${mutedCls}`}>
                            {asset.mediaType.toUpperCase()} · {formatBytes(asset.sizeBytes)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-400">
                          + Vincular
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Foto / Video / GIF Local & URL Attachments (instant preview + offline/local fallback) */}
              <div className="space-y-2">
                <p className="font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                  <Film className="h-3.5 w-3.5" />
                  Adjuntos Rápidos (Foto, Video MP4/WEBM, GIF Animado o Enlace Directo)
                </p>
                <MediaAttachmentUploader
                  attachments={quickMediaAttachments}
                  onChange={setQuickMediaAttachments}
                  label="Fotos, Videos y GIFs del Ejercicio"
                  maxItems={10}
                  isDark={isDark}
                />
              </div>

              {/* Optional external URLs + Live Preview */}
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <p className="font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5 text-[11px]">
                  <Link2 className="h-3.5 w-3.5" />
                  Enlaces Externos Directos (Foto HD, GIF Animado, MP4, YouTube o Vimeo)
                </p>
                {/* Generated / Imported Tactical Board Image Banner */}
                {form.imageUrl?.startsWith('data:image/') && (
                  <div
                    className={`flex flex-col sm:flex-row items-center gap-4 rounded-xl border p-3 ${
                      isDark ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-emerald-300 bg-emerald-50'
                    }`}
                  >
                    <img
                      src={form.imageUrl}
                      alt={form.name || 'Diagrama Táctico del Ejercicio'}
                      className="h-32 w-56 shrink-0 rounded-lg border border-white/15 bg-slate-950 object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-xs font-bold text-emerald-400">
                        Imagen del Ejercicio Táctico Activa (Pizarra Táctica)
                      </p>
                      <p className={`text-[11px] ${mutedCls}`}>
                        Esta imagen se generó directamente a partir del ejercicio creado en Pizarra Táctica y será la portada del ejercicio en Biblioteca, Planificaciones y Entrenamientos.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {importedTactical?.image3dUrl && (
                          <div className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/40 p-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setImportedTactical({ ...importedTactical, activeMode: '2d' });
                                setForm((prev) => ({ ...prev, imageUrl: importedTactical.image2dUrl }));
                              }}
                              className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                                importedTactical.activeMode === '2d'
                                  ? 'bg-rose-600 text-white'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              Diagrama 2D
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setImportedTactical({ ...importedTactical, activeMode: '3d' });
                                setForm((prev) => ({
                                  ...prev,
                                  imageUrl: importedTactical.image3dUrl || importedTactical.image2dUrl,
                                }));
                              }}
                              className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                                importedTactical.activeMode === '3d'
                                  ? 'bg-rose-600 text-white'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              Captura 3D
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={videoAnalyzing}
                          onClick={() =>
                            void runVideoAnalysis({
                              imageUrl: form.imageUrl,
                              mediaType: 'image',
                              videoTitle: form.name || 'Pizarra Táctica',
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/25 disabled:opacity-50 cursor-pointer"
                        >
                          <ScanEye className="h-3 w-3" />
                          Analizar Imagen
                        </button>
                        <a
                          href={form.imageUrl}
                          download={`${(form.name || 'ejercicio_tactico').replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.jpg`}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-emerald-400"
                        >
                          <Download className="h-3 w-3" />
                          Descargar JPG
                        </a>
                        <button
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Quitar imagen
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-semibold">URL Imagen externa (JPG/PNG/WEBP)</label>
                    <input
                      value={form.imageUrl?.startsWith('data:') ? '' : form.imageUrl || ''}
                      onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                      placeholder={
                        form.imageUrl?.startsWith('data:')
                          ? 'Imagen táctica activa (pega URL para reemplazar)'
                          : 'https://...'
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">URL GIF animado (.gif)</label>
                    <input
                      value={form.gifUrl || ''}
                      onChange={(e) => setForm({ ...form, gifUrl: e.target.value })}
                      placeholder="https://.../demo.gif"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">URL Video (MP4 / YouTube / Vimeo)</label>
                    <input
                      value={form.videoUrl || ''}
                      onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                      placeholder="https://youtube.com/... o .mp4"
                      className={inputCls}
                    />
                  </div>
                </div>

                {(form.imageUrl || form.gifUrl || form.videoUrl) && (
                  <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
                    {form.imageUrl && (
                      <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                        <img src={form.imageUrl} alt="Vista Imagen" className="h-28 w-full object-cover" />
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[10px]">
                          <button
                            type="button"
                            disabled={videoAnalyzing}
                            onClick={() =>
                              void runVideoAnalysis({
                                imageUrl: form.imageUrl,
                                mediaType: 'image',
                                videoTitle: form.name || undefined,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 font-bold text-sky-400 hover:bg-sky-500/20 disabled:opacity-50 cursor-pointer"
                          >
                            <ScanEye className="h-3 w-3" />
                            Analizar Imagen
                          </button>
                          {form.imageUrl.startsWith('data:') ? (
                            <a
                              href={form.imageUrl}
                              download={`${(form.name || 'ejercicio_tactico').replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.jpg`}
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-emerald-400"
                            >
                              <Download className="h-3 w-3" /> Descargar
                            </a>
                          ) : (
                            <a href={form.imageUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-400">
                              <ExternalLink className="h-3 w-3" /> Abrir
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                    {form.gifUrl && (
                      <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                        <img src={form.gifUrl} alt="Vista GIF" className="h-28 w-full object-cover" />
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[10px]">
                          <button
                            type="button"
                            disabled={videoAnalyzing}
                            onClick={() =>
                              void runVideoAnalysis({
                                imageUrl: form.gifUrl,
                                mediaType: 'image',
                                videoTitle: form.name || undefined,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 font-bold text-sky-400 hover:bg-sky-500/20 disabled:opacity-50 cursor-pointer"
                          >
                            <ScanEye className="h-3 w-3" />
                            Analizar Imagen
                          </button>
                          <a href={form.gifUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-400">
                            <ExternalLink className="h-3 w-3" /> Abrir
                          </a>
                        </div>
                      </div>
                    )}
                    {form.videoUrl && (() => {
                      const embed = getEmbedVideoInfo(form.videoUrl);
                      return (
                        <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.10] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                          {embed?.thumbnailUrl ? (
                            <div className="relative h-28 w-full bg-black">
                              <img src={embed.thumbnailUrl} alt="Video YouTube" className="h-full w-full object-cover opacity-85" />
                              <span className="absolute bottom-1.5 left-1.5 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                                {embed.provider}
                              </span>
                            </div>
                          ) : embed ? (
                            <div className="flex h-28 items-center justify-center bg-black text-xs font-bold text-sky-400">
                              <Eye className="mr-1.5 h-4 w-4" /> Video {embed.provider.toUpperCase()}
                            </div>
                          ) : (
                            <video src={form.videoUrl} controls className="h-28 w-full bg-black object-contain" />
                          )}
                          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[10px]">
                            <button
                              type="button"
                              disabled={videoAnalyzing}
                              onClick={() =>
                                void runVideoAnalysis({
                                  videoUrl: form.videoUrl,
                                  videoTitle: form.name || undefined,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 font-bold text-sky-400 hover:bg-sky-500/20 disabled:opacity-50 cursor-pointer"
                            >
                              <ScanEye className="h-3 w-3" />
                              Analizar Video
                            </button>
                            <a href={form.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-400">
                              <ExternalLink className="h-3 w-3" /> Ver
                            </a>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <p className={`text-xs ${mutedCls}`}>
            * Campos obligatorios mínimos: Nombre en español. Se sincroniza con Planificaciones y Entrenamientos.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${
                isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-50'
              }`}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => submitWithStatus('borrador')}
              disabled={!form.name.trim()}
              className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-400 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
            >
              Guardar como Borrador
            </button>
            <button
              type="button"
              onClick={() => submitWithStatus('publicado')}
              disabled={!form.name.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Publicar Ejercicio
            </button>
          </div>
        </div>
      </div>

      <TacticalBoardImportModal
        isOpen={tacticalPickerOpen}
        isDark={isDark}
        institutionId={institutionId}
        onClose={() => setTacticalPickerOpen(false)}
        onSelectImport={handleImportFromTacticalBoard}
      />
    </div>
  );
};
