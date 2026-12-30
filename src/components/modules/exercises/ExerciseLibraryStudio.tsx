import React, { useEffect, useState } from 'react';
import { BulkImportButton } from '../../bulkImport/BulkImportButton';
import {
  ArrowRight,
  Calculator,
  Dumbbell,
  FileSpreadsheet,
  FolderHeart,
  GitBranch,
  Layers,
  LayoutDashboard,
  Plus,
  Search,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { HelpInfoButton } from '../../help/HelpInfoButton';
import { UniversalExportButton } from '../../shared/UniversalExportButton';
import { auth } from '../../../lib/firebase';
import { uploadSharedMediaFile } from '../../../lib/cloudFiles';
import {
  deletePlanningMediaAsset,
  loadLocalMediaAssets,
  PlanningMediaAsset,
  saveLocalMediaAssets,
  subscribePlanningMedia,
  updatePlanningMediaMetadata,
} from '../../../lib/planningMedia';
import {
  EXERCISE_BLOCK_TYPES,
  ExerciseBlockType,
  ExerciseCatalogItem,
  ExerciseDifficulty,
  ExerciseLaterality,
  ExerciseType,
  PlanningProStoreState,
  loadSharedExercises,
  normalizeExerciseItem,
  saveSharedExercises,
} from '../../../lib/planningUtils';
import {
  CategoryAreaBinding,
  TaxonomyBindableLite,
  normalizeBindings,
} from '../../../lib/categoriesUtils';
import {
  CategoryExercisesWindowTarget,
  resolveExercisesForTarget,
} from '../../../lib/categoryExerciseResolver';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';
import { TrainingLabStore } from '../../../lib/trainingLabUtils';
import { UnifiedHierarchyNavigator } from '../shared/UnifiedHierarchyNavigator';
import {
  deleteExerciseFromFirestore,
  ExerciseCollectionRecord,
  ExerciseHistoryEntry,
  ExerciseLibraryProStore,
  ExerciseProgressionNode,
  ExerciseVariantLink,
  fetchRemoteExercisesForInstitution,
  getExercisePermissionsForRole,
  loadExerciseLibraryProStore,
  saveExerciseLibraryProStore,
  syncExerciseSubcollectionDoc,
  syncExerciseToFirestore,
} from '../../../lib/exerciseLibraryUtils';
import {
  ExerciseAIAssistantModal,
  ExerciseAIProposalPayload,
} from './ExerciseAIAssistantModal';
import { CategoryExercisesFullWindow } from './CategoryExercisesFullWindow';
import { ExerciseBulkImportTab } from './ExerciseBulkImportTab';
import {
  CatalogFiltersState,
  DEFAULT_CATALOG_FILTERS,
  ExerciseCatalogTab,
} from './ExerciseCatalogTab';
import { ExerciseCollectionsPermissionsTab } from './ExerciseCollectionsPermissionsTab';
import { ExerciseDashboardTab } from './ExerciseDashboardTab';
import { ExerciseDetailSheetModal } from './ExerciseDetailSheetModal';
import { ExerciseEditorModal } from './ExerciseEditorModal';
import { ExerciseProgressionTreeTab } from './ExerciseProgressionTreeTab';
import { ExerciseVariantsMapTab } from './ExerciseVariantsMapTab';
import {
  SportToolsModal,
  SportToolsInitialPreset,
  SportToolTab,
} from './SportToolsModal';
import {
  ComparableExercise,
  ExerciseCompareModal,
} from './ExerciseCompareModal';
import { CircuitGeneratorModal } from './CircuitGeneratorModal';
import { Stage4CapabilityWorkbench } from '../shared/Stage4CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from '../shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from '../shared/Stage10CapabilityWorkbench';

type StudioTab =
  | 'dashboard'
  | 'catalog'
  | 'progressions'
  | 'variants'
  | 'import'
  | 'collections'
  | 'biblioteca_ax04'
  | 'sala_pt_ax09'
  | 'estudio_ax10';

export const ExerciseLibraryStudio: React.FC = () => {
  const {
    activeInstitution,
    user,
    effectiveRole,
    canEditContent,
    theme,
    moduleItems,
    navigateTo,
    moduleHandoff,
    navigateWithContext,
    clearModuleHandoff,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const institutionId = activeInstitution.id;
  const actorName = user?.displayName || 'Cuerpo Técnico';
  const userRole = effectiveRole || user?.role || 'Entrenador';
  const capabilities = getExercisePermissionsForRole(userRole, canEditContent);

  const registry = useUnifiedCategoryRegistry(institutionId);
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [selectedSubareaId, setSelectedSubareaId] = useState<string | null>(null);
  const [showHierarchy, setShowHierarchy] = useState(true);
  const [crossRefreshTick, setCrossRefreshTick] = useState(0);

  const [activeTab, setActiveTab] = useState<StudioTab>('dashboard');
  const [exercises, setExercises] = useState<ExerciseCatalogItem[]>(() =>
    loadSharedExercises(institutionId)
  );
  const [proStore, setProStore] = useState<ExerciseLibraryProStore>(() =>
    loadExerciseLibraryProStore(institutionId, loadSharedExercises(institutionId))
  );
  const [mediaAssets, setMediaAssets] = useState<PlanningMediaAsset[]>(() =>
    loadLocalMediaAssets(institutionId)
  );
  const [filters, setFilters] = useState<CatalogFiltersState>(DEFAULT_CATALOG_FILTERS);

  const [inspectedExercise, setInspectedExercise] = useState<ExerciseCatalogItem | null>(null);
  const [categoryWindowTarget, setCategoryWindowTarget] = useState<CategoryExercisesWindowTarget | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseCatalogItem | null>(null);
  const [parentForVariant, setParentForVariant] = useState<ExerciseCatalogItem | null>(null);
  const [editorTaxonomyOverride, setEditorTaxonomyOverride] = useState<{
    sportId?: string | null;
    categoryId?: string | null;
    areaId?: string | null;
    subareaId?: string | null;
    blockType?: string | null;
    disciplineName?: string | null;
  } | null>(null);
  const [progressionFocusId, setProgressionFocusId] = useState<string | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiTargetDraft, setAiTargetDraft] = useState<ExerciseCatalogItem | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsTab, setToolsTab] = useState<SportToolTab>('1rm');
  const [toolsPreset, setToolsPreset] = useState<SportToolsInitialPreset | null>(null);
  const [compareItems, setCompareItems] = useState<ComparableExercise[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [circuitOpen, setCircuitOpen] = useState(false);

  const openToolForExercise = (tab: SportToolTab, ex?: ExerciseCatalogItem) => {
    setToolsTab(tab);
    if (ex) {
      const restNum = parseInt(String(ex.recommendedParams?.rest || '90').replace(/\D/g, ''), 10);
      setToolsPreset({
        exerciseName: ex.name,
        tempo: ex.recommendedParams?.tempo,
        restSec: Number.isFinite(restNum) && restNum > 0 ? restNum : 90,
      });
    } else {
      setToolsPreset(null);
    }
    setToolsOpen(true);
  };

  const toComparable = (ex: ExerciseCatalogItem): ComparableExercise => ({
    id: ex.id,
    code: ex.code,
    name: ex.name,
    subtitle: `${ex.discipline} · ${ex.scope === 'global' ? 'Global' : ex.scope === 'personal' ? 'Personal' : 'Institucional'}`,
    category: ex.category || ex.blockType,
    muscleGroup: ex.muscleGroup,
    primaryMuscles: (ex.primaryMuscles || []).join(', '),
    secondaryMuscles: (ex.secondaryMuscles || []).join(', '),
    equipment: ex.equipment,
    difficulty: ex.difficulty || ex.level || 'Intermedio',
    movementPattern: ex.movementPattern,
    laterality: ex.laterality,
    prescription: `${ex.recommendedParams?.sets ?? 4}×${ex.recommendedParams?.reps || ex.targetMetric}`,
    rpe: ex.recommendedParams?.rpe ?? ex.defaultRpe,
    tempo: ex.recommendedParams?.tempo,
    rest: ex.recommendedParams?.rest,
    duration: `${ex.defaultDurationMin} min`,
    linkedUserNames: (ex.linkedUsers || []).map((u) => u.name),
    description: ex.description || ex.instructions,
  });

  // Keyboard shortcut: "/" focuses catalog search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      setActiveTab('catalog');
      window.setTimeout(() => {
        const el = document.querySelector<HTMLInputElement>('[data-catalog-search="true"]');
        el?.focus();
      }, 60);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync institution changes & cross-module shared library updates
  useEffect(() => {
    const localEx = loadSharedExercises(institutionId);
    setExercises(localEx);
    setProStore(loadExerciseLibraryProStore(institutionId, localEx));
    setMediaAssets(loadLocalMediaAssets(institutionId));

    const onUpdated = () => {
      setExercises(loadSharedExercises(institutionId));
    };
    const onCrossUpdated = () => setCrossRefreshTick((t) => t + 1);
    window.addEventListener('sportpro-exercises-updated', onUpdated);
    window.addEventListener('sportpro-training-lab-updated', onCrossUpdated);
    window.addEventListener('sportpro-planning-updated', onCrossUpdated);
    return () => {
      window.removeEventListener('sportpro-exercises-updated', onUpdated);
      window.removeEventListener('sportpro-training-lab-updated', onCrossUpdated);
      window.removeEventListener('sportpro-planning-updated', onCrossUpdated);
    };
  }, [institutionId]);

  // Reset hierarchy selection if active category was deleted externally
  useEffect(() => {
    if (selectedCategoryId && !registry.allCategories.some((c) => c.id === selectedCategoryId)) {
      setSelectedCategoryId(null);
      setSelectedAreaId(null);
      setSelectedSubareaId(null);
    }
  }, [registry.allCategories, selectedCategoryId]);

  // Consume deep-link handoffs into Biblioteca de Ejercicios
  useEffect(() => {
    if (!moduleHandoff || moduleHandoff.targetModuleId !== 'ejercicios') return;
    if (moduleHandoff.sportId) setSelectedSportId(moduleHandoff.sportId);
    if (moduleHandoff.categoryId) {
      setSelectedCategoryId(moduleHandoff.categoryId);
      const cat = registry.allCategories.find((c) => c.id === moduleHandoff.categoryId);
      if (cat && !moduleHandoff.sportId) setSelectedSportId(cat.disciplineId);
    }
    if (moduleHandoff.areaId !== undefined) setSelectedAreaId(moduleHandoff.areaId || null);
    if (moduleHandoff.subareaId !== undefined) setSelectedSubareaId(moduleHandoff.subareaId || null);

    if (moduleHandoff.exerciseId) {
      const targetEx = exercises.find((e) => e.id === moduleHandoff.exerciseId);
      if (targetEx) setInspectedExercise(targetEx);
    }

    if (moduleHandoff.action === 'create_exercise' && !capabilities.isAthleteViewOnly) {
      setEditingExercise(null);
      setParentForVariant(null);
      setEditorTaxonomyOverride(null);
      setEditorOpen(true);
      setActiveTab('catalog');
    } else if (
      moduleHandoff.action === 'open_category_exercises' ||
      (moduleHandoff.categoryId && moduleHandoff.action === 'open_category')
    ) {
      if (moduleHandoff.categoryId) {
        const cat = registry.allCategories.find((c) => c.id === moduleHandoff.categoryId);
        setCategoryWindowTarget({
          kind: 'institutional_category',
          categoryId: moduleHandoff.categoryId,
          sportId: moduleHandoff.sportId || cat?.disciplineId || null,
          areaId: moduleHandoff.areaId || null,
          subareaId: moduleHandoff.subareaId || null,
        });
      } else if (moduleHandoff.areaId) {
        setCategoryWindowTarget({
          kind: 'training_area',
          areaId: moduleHandoff.areaId,
          subareaId: moduleHandoff.subareaId || null,
          sportId: moduleHandoff.sportId || null,
        });
      }
      setActiveTab('catalog');
    } else if (moduleHandoff.categoryId || moduleHandoff.areaId) {
      setActiveTab('catalog');
    }

    clearModuleHandoff();
  }, [moduleHandoff, registry.allCategories, exercises, clearModuleHandoff]);

  // Firestore remote exercise sync (authenticated & verified sessions)
  useEffect(() => {
    let active = true;
    const unsubMedia = subscribePlanningMedia(institutionId, (remoteMedia) => {
      if (!active || remoteMedia.length === 0) return;
      setMediaAssets((prev) => {
        const map = new Map(prev.map((m) => [m.id, m]));
        remoteMedia.forEach((rm) => map.set(rm.id, rm));
        const merged = Array.from(map.values());
        saveLocalMediaAssets(institutionId, merged);
        return merged;
      });
    });

    fetchRemoteExercisesForInstitution(institutionId)
      .then((remoteEx) => {
        if (!active || remoteEx.length === 0) return;
        setExercises((prev) => {
          const map = new Map(prev.map((e) => [e.id, e]));
          remoteEx.forEach((re) => map.set(re.id, re));
          const merged = Array.from(map.values());
          saveSharedExercises(institutionId, merged);
          return merged;
        });
      })
      .catch(() => {
        // graceful localStorage fallback
      });

    return () => {
      active = false;
      unsubMedia();
    };
  }, [institutionId]);

  const appendHistory = (
    entry: Omit<ExerciseHistoryEntry, 'id' | 'institutionId' | 'actorName' | 'actorRole' | 'createdAtISO'>,
    baseStore: ExerciseLibraryProStore
  ): ExerciseLibraryProStore => {
    const item: ExerciseHistoryEntry = {
      id: `${institutionId}_hist_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId,
      actorName,
      actorRole: userRole,
      createdAtISO: new Date().toISOString(),
      ...entry,
    };
    void syncExerciseSubcollectionDoc(institutionId, 'exerciseHistory', item.id, item as unknown as Record<string, unknown>);
    return {
      ...baseStore,
      history: [item, ...baseStore.history].slice(0, 120),
    };
  };

  const commitExercises = (nextList: ExerciseCatalogItem[], nextStore?: ExerciseLibraryProStore) => {
    const normalized = nextList.map(normalizeExerciseItem);
    setExercises(normalized);
    saveSharedExercises(institutionId, normalized);
    if (nextStore) {
      setProStore(nextStore);
      saveExerciseLibraryProStore(institutionId, nextStore);
    }
  };

  const commitProStore = (nextStore: ExerciseLibraryProStore) => {
    setProStore(nextStore);
    saveExerciseLibraryProStore(institutionId, nextStore);
  };

  const handleSaveExercise = (
    saved: ExerciseCatalogItem,
    isNew: boolean,
    variantParent?: ExerciseCatalogItem | null
  ) => {
    if (capabilities.isAthleteViewOnly) return;
    const nextList = isNew
      ? [saved, ...exercises]
      : exercises.map((e) => (e.id === saved.id ? saved : e));

    let nextStore = { ...proStore };
    if (variantParent) {
      const link: ExerciseVariantLink = {
        id: `${institutionId}_var_${Date.now()}`,
        institutionId,
        parentExerciseId: variantParent.id,
        variantExerciseId: saved.id,
        relationLabel: saved.laterality === 'Unilateral' ? 'Variante Unilateral' : 'Variante Técnica',
        notes: `Creada desde ${variantParent.code}`,
        createdAtISO: new Date().toISOString(),
      };
      nextStore.variants = [link, ...nextStore.variants];
      void syncExerciseSubcollectionDoc(
        institutionId,
        'exerciseVariants',
        link.id,
        link as unknown as Record<string, unknown>
      );
    }

    nextStore = appendHistory(
      {
        exerciseId: saved.id,
        exerciseName: saved.name,
        action: variantParent ? 'variante' : isNew ? 'creado' : 'editado',
        summary: variantParent
          ? `Variante creada y vinculada a ${variantParent.name}.`
          : isNew
          ? `Ejercicio ${saved.code} creado (${saved.scope || 'institutional'} · ${saved.status}).`
          : `Ficha técnica de ${saved.code} actualizada.`,
      },
      nextStore
    );

    commitExercises(nextList, nextStore);
    void syncExerciseToFirestore(institutionId, saved);
    setEditorOpen(false);
    setEditingExercise(null);
    setParentForVariant(null);
    setInspectedExercise(saved);
  };

  const handleDuplicateExercise = (ex: ExerciseCatalogItem) => {
    if (capabilities.isAthleteViewOnly) return;
    const clone = normalizeExerciseItem({
      ...ex,
      id: `${institutionId}_ex_${Date.now()}`,
      code: `EJ-${String(exercises.length + 1).padStart(3, '0')}`,
      name: `${ex.name} (Copia)`,
      scope: capabilities.canManageInstitutional ? 'institutional' : 'personal',
      isCustom: true,
      createdAtISO: new Date().toISOString(),
      updatedAtISO: new Date().toISOString(),
    });
    const nextStore = appendHistory(
      {
        exerciseId: clone.id,
        exerciseName: clone.name,
        action: 'duplicado',
        summary: `Duplicado desde ${ex.code} · ${ex.name}.`,
      },
      proStore
    );
    commitExercises([clone, ...exercises], nextStore);
    void syncExerciseToFirestore(institutionId, clone);
    setInspectedExercise(clone);
  };

  const handleDeleteExercise = (ex: ExerciseCatalogItem) => {
    if (capabilities.isAthleteViewOnly || !capabilities.canDelete) return;
    requestDoubleConfirm({
      title: `¿Eliminar ejercicio "${ex.name}" (${ex.code})?`,
      description:
        'Las planificaciones y sesiones ya creadas conservan su copia instantánea sin verse afectadas.',
      confirmLabel: 'Eliminar ejercicio',
      onConfirm: () => {
        const nextList = exercises.filter((e) => e.id !== ex.id);
        const nextStore = appendHistory(
          {
            exerciseId: ex.id,
            exerciseName: ex.name,
            action: 'eliminado',
            summary: `Ejercicio ${ex.code} eliminado de la biblioteca.`,
          },
          proStore
        );
        commitExercises(nextList, nextStore);
        void deleteExerciseFromFirestore(institutionId, ex);
        if (inspectedExercise?.id === ex.id) setInspectedExercise(null);
      },
    });
  };

  const handleToggleFavorite = (exerciseId: string) => {
    if (capabilities.isAthleteViewOnly) return;
    const target = exercises.find((e) => e.id === exerciseId);
    if (!target) return;
    const nextFav = !target.isFavorite;
    const updated = { ...target, isFavorite: nextFav };
    const nextList = exercises.map((e) => (e.id === exerciseId ? updated : e));
    const favId = `${institutionId}_fav_${exerciseId}`;
    const nextFavs = nextFav
      ? [
          ...proStore.favorites.filter((f) => f.exerciseId !== exerciseId),
          {
            id: favId,
            institutionId,
            exerciseId,
            ownerUid: auth.currentUser?.uid || actorName,
            createdAtISO: new Date().toISOString(),
          },
        ]
      : proStore.favorites.filter((f) => f.exerciseId !== exerciseId);

    const nextStore = { ...proStore, favorites: nextFavs };
    commitExercises(nextList, nextStore);
    if (inspectedExercise?.id === exerciseId) setInspectedExercise(updated);
    void syncExerciseToFirestore(institutionId, updated);
  };

  const handleBindExerciseToCategory = (exerciseId: string, binding: CategoryAreaBinding) => {
    if (capabilities.isAthleteViewOnly) return;
    const target = exercises.find((e) => e.id === exerciseId);
    if (!target) return;
    const prevBindings = normalizeBindings(target);
    const exists = prevBindings.some(
      (b) =>
        b.categoryId === binding.categoryId &&
        (b.areaId || '') === (binding.areaId || '') &&
        (b.subareaId || '') === (binding.subareaId || '')
    );
    if (exists) return;
    const nextBindings = [...prevBindings, binding];
    const nextCatIds = Array.from(
      new Set(nextBindings.map((b) => b.categoryId).filter(Boolean))
    );
    const disc = registry.allDisciplines.find((d) => d.id === binding.sportId);
    const updated = normalizeExerciseItem({
      ...target,
      sportId: target.sportId || binding.sportId || undefined,
      discipline: target.discipline === 'Multi-deporte' && disc ? disc.name : target.discipline,
      categoryId: target.categoryId || binding.categoryId || undefined,
      categoryIds: nextCatIds,
      areaId: target.areaId || binding.areaId,
      subareaId: target.subareaId || binding.subareaId,
      categoryBindings: nextBindings,
      updatedAtISO: new Date().toISOString(),
    });
    const nextList = exercises.map((e) => (e.id === exerciseId ? updated : e));
    const cat = registry.allCategories.find((c) => c.id === binding.categoryId);
    const nextStore = appendHistory(
      {
        exerciseId: updated.id,
        exerciseName: updated.name,
        action: 'editado',
        summary: `Vinculado a categoría "${cat?.name || binding.categoryId}" sin duplicar.`,
      },
      proStore
    );
    commitExercises(nextList, nextStore);
    if (inspectedExercise?.id === exerciseId) setInspectedExercise(updated);
    void syncExerciseToFirestore(institutionId, updated);
  };

  const handleUnbindExerciseFromCategory = (exerciseId: string, bindingIndex: number) => {
    if (capabilities.isAthleteViewOnly) return;
    const target = exercises.find((e) => e.id === exerciseId);
    if (!target) return;
    const nextBindings = normalizeBindings(target).filter((_, idx) => idx !== bindingIndex);
    const nextCatIds = Array.from(
      new Set(nextBindings.map((b) => b.categoryId).filter(Boolean))
    );
    const updated = normalizeExerciseItem({
      ...target,
      categoryBindings: nextBindings,
      categoryIds: nextCatIds,
      categoryId: nextBindings[0]?.categoryId,
      areaId: nextBindings[0]?.areaId,
      subareaId: nextBindings[0]?.subareaId,
      updatedAtISO: new Date().toISOString(),
    });
    const nextList = exercises.map((e) => (e.id === exerciseId ? updated : e));
    commitExercises(nextList);
    if (inspectedExercise?.id === exerciseId) setInspectedExercise(updated);
    void syncExerciseToFirestore(institutionId, updated);
  };

  const handleCreateCategory = (name: string) => {
    if (capabilities.isAthleteViewOnly) return;
    if (proStore.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) return;
    const rec = {
      id: `${institutionId}_cat_${Date.now()}`,
      institutionId,
      name,
      color: '#C83246',
      description: 'Categoría personalizada',
      scope: 'institutional' as const,
      status: 'active' as const,
      createdAtISO: new Date().toISOString(),
    };
    const nextStore = { ...proStore, categories: [...proStore.categories, rec] };
    commitProStore(nextStore);
    void syncExerciseSubcollectionDoc(
      institutionId,
      'exerciseCategories',
      rec.id,
      rec as unknown as Record<string, unknown>
    );
  };

  const handleCreateTag = (name: string) => {
    if (capabilities.isAthleteViewOnly) return;
    if (proStore.tags.some((t) => t.name.toLowerCase() === name.toLowerCase())) return;
    const rec = {
      id: `${institutionId}_tag_${Date.now()}`,
      institutionId,
      name,
      color: '#3B7DDD',
      description: 'Etiqueta técnica personalizada',
      status: 'active' as const,
      createdAtISO: new Date().toISOString(),
    };
    const nextStore = { ...proStore, tags: [...proStore.tags, rec] };
    commitProStore(nextStore);
    void syncExerciseSubcollectionDoc(
      institutionId,
      'exerciseTags',
      rec.id,
      rec as unknown as Record<string, unknown>
    );
  };

  const handleAssignToCollection = (exerciseId: string, collectionId: string) => {
    if (capabilities.isAthleteViewOnly) return;
    const nextCols = proStore.collections.map((c) => {
      if (c.id !== collectionId) return c;
      const exists = c.exerciseIds.includes(exerciseId);
      const updated: ExerciseCollectionRecord = {
        ...c,
        exerciseIds: exists
          ? c.exerciseIds.filter((id) => id !== exerciseId)
          : [...c.exerciseIds, exerciseId],
        updatedAtISO: new Date().toISOString(),
      };
      void syncExerciseSubcollectionDoc(
        institutionId,
        'exerciseCollections',
        updated.id,
        updated as unknown as Record<string, unknown>
      );
      return updated;
    });
    commitProStore({ ...proStore, collections: nextCols });
  };

  const handleSaveProgressions = (
    nextNodes: ExerciseProgressionNode[],
    nextLevels?: string[]
  ) => {
    if (capabilities.isAthleteViewOnly) return;
    let nextStore: ExerciseLibraryProStore = {
      ...proStore,
      progressions: nextNodes,
      progressionLevels: nextLevels || proStore.progressionLevels,
    };
    nextStore = appendHistory(
      {
        exerciseId: nextNodes[0]?.exerciseId || 'progressions',
        exerciseName: 'Árbol de Progresiones',
        action: 'progresion',
        summary: `Progresiones actualizadas (${nextNodes.length} nodos activos).`,
      },
      nextStore
    );
    commitProStore(nextStore);
    nextNodes.forEach((n) => {
      void syncExerciseSubcollectionDoc(
        institutionId,
        'exerciseProgressions',
        n.id,
        n as unknown as Record<string, unknown>
      );
    });
  };

  const handleSaveVariants = (nextVariants: ExerciseVariantLink[]) => {
    if (capabilities.isAthleteViewOnly) return;
    const nextStore = appendHistory(
      {
        exerciseId: 'variants',
        exerciseName: 'Mapa de Variantes',
        action: 'variante',
        summary: `Mapa de variantes actualizado (${nextVariants.length} relaciones).`,
      },
      { ...proStore, variants: nextVariants }
    );
    commitProStore(nextStore);
    nextVariants.forEach((v) => {
      void syncExerciseSubcollectionDoc(
        institutionId,
        'exerciseVariants',
        v.id,
        v as unknown as Record<string, unknown>
      );
    });
  };

  const handleCommitBatchImport = (imported: ExerciseCatalogItem[]) => {
    if (capabilities.isAthleteViewOnly || !capabilities.canImportBulk) return;
    const nextList = [...imported, ...exercises];
    const nextStore = appendHistory(
      {
        exerciseId: imported[0]?.id || 'import',
        exerciseName: `Importación Masiva (${imported.length} ejercicios)`,
        action: 'importado',
        summary: `Se importaron ${imported.length} ejercicios desde Excel/CSV.`,
      },
      proStore
    );
    commitExercises(nextList, nextStore);
    imported.forEach((item) => {
      void syncExerciseToFirestore(institutionId, item);
    });
    setActiveTab('catalog');
  };

  const handleApplyAISheet = async (
    sheet: NonNullable<ExerciseAIProposalPayload['suggestedSheet']>,
    extra?: { tags?: string[]; videoUrl?: string; imageUrl?: string; file?: File }
  ) => {
    if (capabilities.isAthleteViewOnly || !capabilities.canUseAI) return;
    const matchedBlock =
      EXERCISE_BLOCK_TYPES.find((b) => b === sheet.category) || 'Fuerza & Potencia';
    const uploadedFileUrl = extra?.file
      ? await uploadSharedMediaFile({ institutionId, route: 'asset', file: extra.file })
      : '';
    const safeVideoUrl =
      extra?.file?.type.startsWith('video/') ? uploadedFileUrl :
      extra?.videoUrl && /^https?:\/\//i.test(extra.videoUrl.trim())
        ? extra.videoUrl.trim()
        : undefined;
    const safeImageUrl =
      extra?.file?.type.startsWith('image/') ? uploadedFileUrl :
      extra?.imageUrl && /^https?:\/\//i.test(extra.imageUrl.trim())
        ? extra.imageUrl.trim()
        : undefined;
    const cleanTags = Array.from(
      new Set((extra?.tags || []).map((t) => t.trim()).filter(Boolean))
    ).slice(0, 12);
    const created = normalizeExerciseItem({
      id: `${institutionId}_ex_ai_${Date.now()}`,
      code: `EJ-${String(exercises.length + 1).padStart(3, '0')}`,
      name: sheet.name || 'Ejercicio Propuesto IA',
      nameEn: sheet.nameEn || sheet.name || 'AI Suggested Exercise',
      blockType: matchedBlock as ExerciseBlockType,
      category: sheet.category || matchedBlock,
      discipline: sheet.discipline || 'Multi-deporte',
      exerciseType: (sheet.exerciseType as ExerciseType) || 'Fuerza',
      primaryObjective: sheet.primaryObjective || 'Fuerza explosiva',
      secondaryObjectives: sheet.secondaryObjectives || [],
      difficulty: (sheet.difficulty as ExerciseDifficulty) || 'Intermedio',
      muscleGroup: sheet.muscleGroup || sheet.primaryMuscles?.[0] || 'Tren Inferior',
      primaryMuscles: sheet.primaryMuscles || ['Cuádriceps'],
      secondaryMuscles: sheet.secondaryMuscles || [],
      involvedMuscles: [...(sheet.primaryMuscles || []), ...(sheet.secondaryMuscles || [])],
      equipment: sheet.equipment || 'Material estándar',
      movementPattern: sheet.movementPattern || 'Dominante de rodilla',
      laterality: (sheet.laterality as ExerciseLaterality) || 'Bilateral',
      isBodyweight: Boolean(sheet.isBodyweight),
      description: sheet.description || '',
      instructions: sheet.description || '',
      initialPosition: sheet.initialPosition || '',
      stepByStep: sheet.stepByStep || undefined,
      breathing: sheet.breathing || undefined,
      commonErrors: sheet.commonErrors || undefined,
      technicalRecommendations: sheet.technicalRecommendations || undefined,
      precautions: sheet.precautions || undefined,
      videoUrl: safeVideoUrl,
      imageUrl: safeImageUrl,
      tags: cleanTags.length > 0 ? cleanTags : undefined,
      targetMetric:
        sheet.recommendedSets && sheet.recommendedReps
          ? `${sheet.recommendedSets}x${sheet.recommendedReps}`
          : sheet.recommendedReps || '4x8',
      defaultDurationMin: 20,
      defaultRpe: sheet.recommendedRpe || 7,
      prRecord: 'Base IA',
      progressionLabel: 'IA',
      recommendedParams: {
        sets: sheet.recommendedSets || 4,
        reps: sheet.recommendedReps || '8',
        load: sheet.recommendedLoad || 'Según RPE',
        rest: sheet.recommendedRest || '90 s',
        rpe: sheet.recommendedRpe || 7,
        rir: sheet.recommendedRir ?? 2,
        tempo: sheet.recommendedTempo || '2-0-1-0',
      },
      scope: capabilities.canManageInstitutional ? 'institutional' : 'personal',
      status: 'publicado',
      ownerName: actorName,
      isCustom: true,
      progressionHistory: [{ sem: 'S1', val: 100 }],
    });

    const nextStore = appendHistory(
      {
        exerciseId: created.id,
        exerciseName: created.name,
        action: 'ia_aplicada',
        summary: `Ficha técnica generada por ${
          safeVideoUrl
            ? 'análisis de video'
            : safeImageUrl
            ? 'análisis de imagen'
            : 'asistente'
        } y confirmada por ${actorName}.`,
      },
      proStore
    );
    commitExercises([created, ...exercises], nextStore);
    void syncExerciseToFirestore(institutionId, created);
  };

  const filteredExercisesCount = selectedCategoryId
    ? resolveExercisesForTarget({
        target: {
          kind: 'institutional_category',
          categoryId: selectedCategoryId,
          sportId: selectedSportId,
          areaId: selectedAreaId,
          subareaId: selectedSubareaId,
        },
        exercises,
        disciplines: registry.allDisciplines,
        categories: registry.allCategories,
        areas: registry.areas,
      }).allExercises.length
    : selectedAreaId
    ? resolveExercisesForTarget({
        target: {
          kind: 'training_area',
          areaId: selectedAreaId,
          subareaId: selectedSubareaId,
          sportId: selectedSportId,
        },
        exercises,
        disciplines: registry.allDisciplines,
        categories: registry.allCategories,
        areas: registry.areas,
      }).allExercises.length
    : selectedSportId
    ? (() => {
        const disc = registry.allDisciplines.find((d) => d.id === selectedSportId);
        return disc
          ? resolveExercisesForTarget({
              target: { kind: 'discipline', sportId: disc.id, sportName: disc.name },
              exercises,
              disciplines: registry.allDisciplines,
            }).allExercises.length
          : exercises.length;
      })()
    : exercises.length;

  const { crossWorkoutsLite, crossPlansLite } = React.useMemo(() => {
    void crossRefreshTick;
    let workoutsLite: TaxonomyBindableLite[] = [];
    let plansLite: TaxonomyBindableLite[] = [];
    try {
      const rawLab = localStorage.getItem(`sportpro_training_lab_v1_${institutionId}`);
      if (rawLab) {
        const parsed = JSON.parse(rawLab) as Partial<TrainingLabStore>;
        if (Array.isArray(parsed.workouts)) {
          workoutsLite = parsed.workouts.map((w) => ({
            id: w.id,
            title: w.title,
            sportId: w.sportId,
            sport: w.sport,
            categoryId: w.categoryId,
            categoryIds: w.categoryIds,
            categoryName: w.categoryName,
            areaId: w.areaId,
            subareaId: w.subareaId,
            categoryBindings: w.categoryBindings,
            status: w.status,
            updatedAtISO: w.updatedAtISO,
          }));
        }
      }
    } catch {
      // ignore
    }
    try {
      const rawPro = localStorage.getItem(`sportpro_planning_pro_v1_${institutionId}`);
      if (rawPro) {
        const parsed = JSON.parse(rawPro) as Partial<PlanningProStoreState>;
        if (Array.isArray(parsed.plans)) {
          plansLite = parsed.plans.map((p) => ({
            id: p.id,
            name: p.name,
            sportId: p.sportId,
            sport: p.sport,
            categoryId: p.categoryId,
            categoryName: p.categoryName,
            areaId: p.areaId,
            subareaId: p.subareaId,
            categoryBindings: p.categoryBindings,
            status: p.status,
            updatedAtISO: p.updatedAtISO,
          }));
        }
      }
    } catch {
      // ignore
    }
    return { crossWorkoutsLite: workoutsLite, crossPlansLite: plansLite };
  }, [institutionId, crossRefreshTick]);

  const exercisesLite: TaxonomyBindableLite[] = exercises.map((e) => ({
    id: e.id,
    name: e.name,
    discipline: e.discipline,
    sportId: e.sportId,
    categoryId: e.categoryId,
    categoryIds: e.categoryIds,
    areaId: e.areaId,
    subareaId: e.subareaId,
    categoryBindings: e.categoryBindings,
    updatedAtISO: e.updatedAtISO,
  }));

  const selectedCategoryObj = registry.getCategoryById(selectedCategoryId);
  const selectedAreaObj = registry.getAreaById(selectedAreaId);

  const primaryGroup: 'dashboard' | 'catalog' | 'evolution' | 'collections' | 'import' | 'biblioteca_ax04' | 'sala_pt_ax09' | 'estudio_ax10' =
    activeTab === 'progressions' || activeTab === 'variants' ? 'evolution' : activeTab;

  const primaryTabs: Array<{
    id: 'dashboard' | 'catalog' | 'evolution' | 'collections' | 'import' | 'biblioteca_ax04' | 'sala_pt_ax09' | 'estudio_ax10';
    targetTab: StudioTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', targetTab: 'dashboard', label: 'Resumen y Categorías', icon: LayoutDashboard },
    { id: 'catalog', targetTab: 'catalog', label: `Catálogo (${filteredExercisesCount})`, icon: Search },
    { id: 'evolution', targetTab: 'progressions', label: 'Progresiones y Variantes', icon: GitBranch },
    { id: 'collections', targetTab: 'collections', label: 'Colecciones y Permisos', icon: FolderHeart },
    { id: 'biblioteca_ax04', targetTab: 'biblioteca_ax04', label: 'PF & 10 Deportes', icon: Dumbbell },
    { id: 'sala_pt_ax09', targetTab: 'sala_pt_ax09', label: 'Sala & Sustituciones', icon: Layers },
    { id: 'estudio_ax10', targetTab: 'estudio_ax10', label: 'Pilates, Yoga & Ritmos', icon: Sparkles },
    ...(capabilities.canImportBulk
      ? [{ id: 'import' as const, targetTab: 'import' as StudioTab, label: 'Importar Excel / CSV', icon: FileSpreadsheet }]
      : []),
  ];

  return (
    <div className="space-y-5">
      {/* Studio Header & Ordered Navigation */}
      <div
        className={`rounded-2xl border p-5 shadow-[var(--sp-card-shadow)] ${
          isDark
            ? 'border-white/[0.08] bg-[#121722] text-slate-100'
            : 'border-slate-200/80 bg-white text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className={`flex flex-wrap items-center gap-2 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              <span className="font-semibold text-rose-500">Biblioteca Técnica y Multimedia</span>
              <span>·</span>
              <span>{activeInstitution.name}</span>
              <span>·</span>
              <span>Sincronizada con Training Lab y Planificación</span>
            </div>
            <h1 className="mt-1 flex items-center gap-2.5 text-2xl font-display font-bold tracking-tight">
              <Dumbbell className="h-6 w-6 text-rose-500 shrink-0" />
              <span>Biblioteca de Ejercicios y Progresión</span>
              <HelpInfoButton helpId="ejercicios" label="Biblioteca de Ejercicios" size="sm" />
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openToolForExercise('1rm')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                isDark ? 'border-white/[0.12] text-slate-100 hover:border-sky-500' : 'border-slate-300 bg-white text-slate-800 hover:border-sky-500'
              }`}
              title="Calculadora 1RM, Discos, Tempo/HIIT, Conversores y Zonas FC/VAM"
            >
              <Calculator className="h-3.5 w-3.5 text-sky-500" />
              Herramientas Pro
            </button>
            {!capabilities.isAthleteViewOnly && (
              <button
                type="button"
                onClick={() => setCircuitOpen(true)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  isDark ? 'border-white/[0.12] text-slate-100 hover:border-emerald-500' : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-500'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5 text-emerald-500" />
                Armar Circuito
              </button>
            )}
            {capabilities.canUseAI && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAiTargetDraft(null);
                    setAiModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-amber-500/50 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-400 hover:bg-amber-500/20 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Asistente IA
                </button>
                <HelpInfoButton helpId="ejercicios.btn_ia" label="Asistente IA de Ejercicios" size="xs" />
              </div>
            )}
            {!capabilities.isAthleteViewOnly && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingExercise(null);
                    setParentForVariant(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-500 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {selectedCategoryObj
                    ? `Nuevo en ${selectedCategoryObj.name}`
                    : 'Nuevo Ejercicio'}
                </button>
                <HelpInfoButton helpId="ejercicios.btn_nuevo" label="Nuevo Ejercicio" size="xs" />
              </div>
            )}
            {capabilities.canImportBulk && (
              <BulkImportButton
                moduleId="ejercicios_planificaciones"
                variant="light"
              />
            )}
            <UniversalExportButton
              label="Exportar / Imprimir"
              buildDocument={() => ({
                fileBaseName: `biblioteca_ejercicios_${activeInstitution.code}`,
                title: 'Biblioteca de Ejercicios y Progresión',
                subtitle: `${activeInstitution.name} · Catálogo técnico (${exercises.length} ejercicios)`,
                metadata: [
                  { label: 'Institución', value: activeInstitution.name },
                  { label: 'Total ejercicios', value: String(exercises.length) },
                  { label: 'Fecha', value: new Date().toISOString().slice(0, 10) },
                ],
                kpis: [
                  { label: 'Ejercicios cargados', value: String(exercises.length) },
                  {
                    label: 'Con material',
                    value: String(exercises.filter((e) => Boolean(e.equipment?.trim())).length),
                  },
                  {
                    label: 'Disciplinas',
                    value: String(new Set(exercises.map((e) => e.discipline).filter(Boolean)).size),
                  },
                ],
                columns: [
                  { key: 'code', label: 'Código', width: 12 },
                  { key: 'name', label: 'Ejercicio', width: 28 },
                  { key: 'discipline', label: 'Disciplina', width: 16 },
                  { key: 'blockType', label: 'Bloque', width: 18 },
                  { key: 'muscleGroup', label: 'Grupo muscular', width: 18 },
                  { key: 'difficulty', label: 'Dificultad', width: 12 },
                  { key: 'equipment', label: 'Material', width: 18 },
                  { key: 'targetMetric', label: 'Métrica objetivo', width: 18 },
                ],
                rows: exercises.map((e) => ({
                  code: e.code,
                  name: e.name,
                  discipline: e.discipline || '-',
                  blockType: e.blockType || '-',
                  muscleGroup: e.muscleGroup || '-',
                  difficulty: e.difficulty || '-',
                  equipment: e.equipment || '-',
                  targetMetric: e.targetMetric || '-',
                })),
                checklist: [
                  'Revisar posición inicial y técnica de ejecución segura.',
                  'Validar progresión/regresión según nivel de la categoría.',
                  'Confirmar disponibilidad de material antes de la sesión.',
                ],
                blankRowCount: 16,
                signatureLabels: ['Preparador Físico', 'Dirección Técnica', 'Fecha'],
              })}
            />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  navigateWithContext({
                    targetModuleId: 'entrenamientos',
                    sportId: selectedSportId || undefined,
                    categoryId: selectedCategoryId || undefined,
                    areaId: selectedAreaId || undefined,
                  })
                }
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isDark
                    ? 'border-white/[0.10] bg-[#0B0E14] text-slate-200 hover:border-emerald-500/60'
                    : 'border-slate-200/90 bg-slate-50 text-slate-800 hover:border-emerald-500'
                }`}
              >
                <span>Training Lab</span>
                <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
              </button>
              <HelpInfoButton helpId="entrenamientos" label="Ir a Training Lab" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  navigateWithContext({
                    targetModuleId: 'planificaciones',
                    sportId: selectedSportId || undefined,
                    categoryId: selectedCategoryId || undefined,
                    areaId: selectedAreaId || undefined,
                  })
                }
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isDark
                    ? 'border-white/[0.10] bg-[#0B0E14] text-slate-200 hover:border-sky-500/60'
                    : 'border-slate-200/90 bg-slate-50 text-slate-800 hover:border-sky-500'
                }`}
              >
                <span>Planificaciones</span>
                <ArrowRight className="h-3.5 w-3.5 text-sky-400" />
              </button>
              <HelpInfoButton helpId="planificaciones" label="Ir a Planificaciones" size="xs" />
            </div>
          </div>
        </div>

        {/* Ordered Primary Navigation Tabs + Contextual Sub-Switch */}
        <div className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex flex-wrap gap-1.5">
            {primaryTabs.map((t) => {
              const Icon = t.icon;
              const active = primaryGroup === t.id;
              return (
                <div key={t.id} className="inline-flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab(t.targetTab)}
                    className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-rose-600 text-white shadow-sm'
                        : isDark
                        ? 'bg-[#0B0E14] text-slate-300 hover:bg-[#182032] hover:text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                  <HelpInfoButton helpId={`ejercicios.tab_${t.id}`} label={t.label} size="xs" />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {primaryGroup === 'evolution' && (
              <div
                className={`inline-flex items-center gap-1 rounded-xl border p-1 ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-100'
                }`}
              >
                <div className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('progressions')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      activeTab === 'progressions'
                        ? isDark
                          ? 'bg-[#182032] text-white'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    Árbol de Progresiones
                  </button>
                  <HelpInfoButton helpId="ejercicios.sub_progressions" label="Árbol de Progresiones" size="xs" />
                </div>
                <div className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('variants')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      activeTab === 'variants'
                        ? isDark
                          ? 'bg-[#182032] text-white'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Mapa de Variantes
                  </button>
                  <HelpInfoButton helpId="ejercicios.sub_variants" label="Mapa de Variantes" size="xs" />
                </div>
              </div>
            )}

            {(activeTab === 'dashboard' || activeTab === 'catalog') && (
              <button
                type="button"
                onClick={() => setShowHierarchy((v) => !v)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  showHierarchy
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                    : isDark
                    ? 'border-white/[0.08] text-slate-300 hover:border-white/[0.16]'
                    : 'border-slate-200/90 text-slate-700 hover:border-slate-300'
                }`}
              >
                <span>{showHierarchy ? 'Ocultar Categorías' : 'Mostrar Categorías'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Synchronized Institutional Hierarchy Navigator (scoped cleanly to Resumen & Catálogo) */}
      {showHierarchy && (activeTab === 'dashboard' || activeTab === 'catalog') && (
        <UnifiedHierarchyNavigator
          institutionId={institutionId}
          institutionName={activeInstitution.name}
          moduleLabel="Biblioteca de Ejercicios"
          disciplines={registry.disciplines}
          categories={registry.allCategories}
          areas={registry.areas}
          moduleItems={moduleItems}
          exercises={exercisesLite}
          workouts={crossWorkoutsLite}
          plans={crossPlansLite}
          selectedSportId={selectedSportId}
          selectedCategoryId={selectedCategoryId}
          selectedAreaId={selectedAreaId}
          selectedSubareaId={selectedSubareaId}
          onSelectSport={(sid) => {
            setSelectedSportId(sid);
            if (sid) setActiveTab('catalog');
          }}
          onSelectCategory={(cid) => {
            setSelectedCategoryId(cid);
            if (cid) setActiveTab('catalog');
          }}
          onSelectArea={(aid, subid) => {
            setSelectedAreaId(aid);
            setSelectedSubareaId(subid ?? null);
            if (aid) setActiveTab('catalog');
          }}
          onEnterCategoryExercises={(cat, ctx) => {
            setCategoryWindowTarget({
              kind: 'institutional_category',
              categoryId: cat.id,
              sportId: cat.disciplineId,
              areaId: ctx?.areaId || null,
              subareaId: ctx?.subareaId || null,
            });
          }}
          primaryCtaLabel={
            capabilities.isAthleteViewOnly
              ? undefined
              : selectedAreaObj
              ? `Crear en ${selectedAreaObj.name}`
              : 'Crear Ejercicio Aquí'
          }
          onPrimaryCta={
            capabilities.isAthleteViewOnly
              ? undefined
              : (ctx) => {
                  setSelectedSportId(ctx.sportId);
                  setSelectedCategoryId(ctx.categoryId);
                  setSelectedAreaId(ctx.areaId);
                  setSelectedSubareaId(ctx.subareaId);
                  setEditingExercise(null);
                  setParentForVariant(null);
                  setEditorTaxonomyOverride(null);
                  setEditorOpen(true);
                }
          }
          onOpenExternalModule={(target, ctx) => {
            navigateWithContext({
              targetModuleId: target,
              sportId: ctx.sportId,
              categoryId: ctx.categoryId,
              areaId: ctx.areaId,
              subareaId: ctx.subareaId,
              action: ctx.action || 'open_category',
            });
          }}
          onConfigureAreas={(categoryId) => {
            const cat = registry.getCategoryById(categoryId);
            navigateWithContext({
              targetModuleId: 'categorias',
              sportId: cat?.disciplineId,
              categoryId,
              action: 'open_category',
            });
          }}
          onOpenContentHit={(hit) => {
            if (hit.kind === 'exercise') {
              const found = exercises.find((e) => e.id === hit.id);
              if (found) setInspectedExercise(found);
            } else if (hit.kind === 'category' && hit.categoryId) {
              setCategoryWindowTarget({
                kind: 'institutional_category',
                categoryId: hit.categoryId,
                sportId: hit.sportId || null,
              });
            } else {
              setActiveTab('catalog');
            }
          }}
          collapsible
          defaultExpanded
        />
      )}

      {/* Views */}
      {activeTab === 'dashboard' && (
        <ExerciseDashboardTab
          isDark={isDark}
          exercises={exercises}
          mediaAssets={mediaAssets}
          collections={proStore.collections}
          categories={proStore.categories}
          capabilities={capabilities}
          onCreateNew={() => {
            setEditingExercise(null);
            setParentForVariant(null);
            setEditorTaxonomyOverride(null);
            setEditorOpen(true);
          }}
          onOpenImport={() => setActiveTab('import')}
          onOpenProgressions={() => setActiveTab('progressions')}
          onOpenMediaFilter={() => {
            setFilters({ ...DEFAULT_CATALOG_FILTERS, mediaFilter: 'hasImage' });
            setActiveTab('catalog');
          }}
          onOpenAI={() => {
            setAiTargetDraft(null);
            setAiModalOpen(true);
          }}
          onFilterBySport={(sport) => {
            setCategoryWindowTarget({
              kind: 'discipline',
              sportName: sport,
            });
          }}
          onFilterByScope={(scope) => {
            setCategoryWindowTarget({
              kind: 'scope',
              scope,
            });
          }}
          onOpenBlockCategory={(categoryName, description, color) => {
            setCategoryWindowTarget({
              kind: 'exercise_block',
              categoryName,
              description,
              color,
            });
          }}
          onInspectExercise={(ex) => setInspectedExercise(ex)}
          onNavigatePlanning={() => navigateTo('planificaciones')}
          onOpenSportTool={(tab) => openToolForExercise(tab)}
          onOpenCircuitGenerator={!capabilities.isAthleteViewOnly ? () => setCircuitOpen(true) : undefined}
          onFilterByLinkedUser={(userId) => {
            setFilters({ ...DEFAULT_CATALOG_FILTERS, linkedUserId: userId });
            setActiveTab('catalog');
          }}
          onFilterByMuscleGroup={(muscleGroup) => {
            setFilters({ ...DEFAULT_CATALOG_FILTERS, muscleGroup });
            setActiveTab('catalog');
          }}
        />
      )}

      {activeTab === 'catalog' && (
        <ExerciseCatalogTab
          isDark={isDark}
          exercises={exercises}
          mediaAssets={mediaAssets}
          categories={proStore.categories}
          tagsCatalog={proStore.tags}
          collections={proStore.collections}
          progressionLevels={proStore.progressionLevels}
          capabilities={capabilities}
          filters={filters}
          centralDisciplines={registry.allDisciplines}
          centralActiveCategories={registry.categories}
          centralAllCategories={registry.allCategories}
          centralAreas={registry.areas}
          selectedSportId={selectedSportId}
          selectedCategoryId={selectedCategoryId}
          selectedAreaId={selectedAreaId}
          selectedSubareaId={selectedSubareaId}
          onBindToCategory={handleBindExerciseToCategory}
          onOpenBlockWindow={(categoryName, color) =>
            setCategoryWindowTarget({
              kind: 'exercise_block',
              categoryName,
              color,
            })
          }
          onOpenFullWindowForCurrent={() => {
            if (selectedCategoryId) {
              setCategoryWindowTarget({
                kind: 'institutional_category',
                categoryId: selectedCategoryId,
                sportId: selectedSportId,
                areaId: selectedAreaId,
                subareaId: selectedSubareaId,
              });
            } else if (selectedAreaId) {
              setCategoryWindowTarget({
                kind: 'training_area',
                areaId: selectedAreaId,
                subareaId: selectedSubareaId,
                sportId: selectedSportId,
              });
            } else if (filters.category !== 'all') {
              setCategoryWindowTarget({
                kind: 'exercise_block',
                categoryName: filters.category,
              });
            } else if (filters.collectionId !== 'all') {
              setCategoryWindowTarget({
                kind: 'collection',
                collectionId: filters.collectionId,
              });
            } else if (filters.sport !== 'all') {
              setCategoryWindowTarget({
                kind: 'discipline',
                sportName: filters.sport,
              });
            } else {
              setCategoryWindowTarget({
                kind: 'scope',
                scope: filters.scope === 'drafts' ? 'all' : filters.scope,
              });
            }
          }}
          onChangeFilters={setFilters}
          onInspect={(ex) => setInspectedExercise(ex)}
          onEdit={(ex) => {
            setEditingExercise(ex);
            setParentForVariant(null);
            setEditorOpen(true);
          }}
          onDuplicate={handleDuplicateExercise}
          onDelete={handleDeleteExercise}
          onCreateNew={() => {
            setEditingExercise(null);
            setParentForVariant(null);
            setEditorTaxonomyOverride(null);
            setEditorOpen(true);
          }}
          onToggleFavorite={handleToggleFavorite}
          onAssignToCollection={handleAssignToCollection}
          onCreateCategory={handleCreateCategory}
          onCreateTag={handleCreateTag}
          onOpenPacer={(ex) => openToolForExercise('pacer', ex)}
          onCompareExercises={(items) => {
            setCompareItems(items.map(toComparable));
            setCompareOpen(true);
          }}
        />
      )}

      {activeTab === 'progressions' && (
        <ExerciseProgressionTreeTab
          isDark={isDark}
          institutionId={institutionId}
          exercises={exercises}
          mediaAssets={mediaAssets}
          progressions={proStore.progressions}
          progressionLevels={proStore.progressionLevels}
          capabilities={capabilities}
          initialFocusExerciseId={progressionFocusId}
          onSaveProgressions={handleSaveProgressions}
          onInspectExercise={(ex) => setInspectedExercise(ex)}
        />
      )}

      {activeTab === 'variants' && (
        <ExerciseVariantsMapTab
          isDark={isDark}
          institutionId={institutionId}
          exercises={exercises}
          variants={proStore.variants}
          capabilities={capabilities}
          onCreateLinkedVariant={(parent) => {
            setEditingExercise(null);
            setParentForVariant(parent);
            setEditorOpen(true);
          }}
          onSaveVariants={handleSaveVariants}
          onInspectExercise={(ex) => setInspectedExercise(ex)}
        />
      )}

      {activeTab === 'import' && (
        <ExerciseBulkImportTab
          isDark={isDark}
          institutionId={institutionId}
          actorName={actorName}
          existingExercises={exercises}
          capabilities={capabilities}
          onCommitBatchImport={handleCommitBatchImport}
        />
      )}

      {activeTab === 'collections' && (
        <ExerciseCollectionsPermissionsTab
          isDark={isDark}
          institutionId={institutionId}
          actorName={actorName}
          userRole={userRole}
          exercises={exercises}
          collections={proStore.collections}
          history={proStore.history}
          rbacMatrix={proStore.rbacMatrix}
          capabilities={capabilities}
          onSaveCollections={(nextCols) => {
            if (capabilities.isAthleteViewOnly) return;
            commitProStore({ ...proStore, collections: nextCols });
            nextCols.forEach((c) => {
              void syncExerciseSubcollectionDoc(
                institutionId,
                'exerciseCollections',
                c.id,
                c as unknown as Record<string, unknown>
              );
            });
          }}
          onOpenCollectionInCatalog={(collectionId) => {
            setFilters({ ...DEFAULT_CATALOG_FILTERS, collectionId });
            setActiveTab('catalog');
          }}
          onOpenCollectionFullWindow={(collectionId) =>
            setCategoryWindowTarget({ kind: 'collection', collectionId })
          }
          onOpenFavoritesFullWindow={() =>
            setCategoryWindowTarget({ kind: 'scope', scope: 'favorites' })
          }
          onInspectExercise={(ex) => setInspectedExercise(ex)}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {activeTab === 'biblioteca_ax04' && (
        <Stage4CapabilityWorkbench
          defaultCategoryIds={['4.1', '4.4', '4.5', '4.7']}
          showAuditMatrix={false}
          title="Estímulos Físicos, Movilidad, Pliometría y 10 Deportes"
          subtitle="Patrones de fuerza, complejos con barra, vectores de salto, mapa de movilidad articular y bibliotecas específicas por deporte."
        />
      )}

      {activeTab === 'sala_pt_ax09' && (
        <Stage9CapabilityWorkbench
          defaultCategoryIds={['9.4']}
          showAuditMatrix={false}
          compactMode={true}
          title="Biblioteca de Sala, Peso Libre/Casa y Alternativas por Máquina Ocupada"
          subtitle="Fichas guiadas, advertencias de seguridad, regresiones/progresiones, sustitución inmediata y circuitos reutilizables."
        />
      )}

      {activeTab === 'estudio_ax10' && (
        <Stage10CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-10-005',
            'AX-10-009',
            'AX-10-013',
            'AX-10-015',
            'AX-10-041',
            'AX-10-049',
            'AX-10-050',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Repertorio de Pilates, Asanas de Yoga, Coreografías y Bajo Impacto"
          subtitle="Preparación articular, posturas con props, biblioteca coreográfica y pasos básicos para principiantes."
        />
      )}

      {/* Full Category Exercises Window */}
      <CategoryExercisesFullWindow
        isOpen={Boolean(categoryWindowTarget)}
        isDark={isDark}
        target={categoryWindowTarget}
        exercises={exercises}
        mediaAssets={mediaAssets}
        disciplines={registry.allDisciplines}
        categories={registry.allCategories}
        areas={registry.areas}
        collections={proStore.collections}
        progressions={proStore.progressions}
        variants={proStore.variants}
        capabilities={capabilities}
        useExerciseLabel="Planificar"
        onClose={() => setCategoryWindowTarget(null)}
        onToggleFavorite={handleToggleFavorite}
        onBindToCategory={handleBindExerciseToCategory}
        onAssignToCollection={handleAssignToCollection}
        onCreateNewInContext={(ctx) => {
          setEditingExercise(null);
          setParentForVariant(null);
          setEditorTaxonomyOverride(ctx);
          setEditorOpen(true);
        }}
        onEdit={(ex) => {
          setEditingExercise(ex);
          setParentForVariant(null);
          setEditorOpen(true);
        }}
        onDuplicate={handleDuplicateExercise}
        onCreateVariant={(ex) => {
          setEditingExercise(null);
          setParentForVariant(ex);
          setEditorOpen(true);
        }}
        onUseExercise={() => {
          setCategoryWindowTarget(null);
          navigateWithContext({
            targetModuleId: 'planificaciones',
            sportId: selectedSportId || undefined,
            categoryId: selectedCategoryId || undefined,
            areaId: selectedAreaId || undefined,
          });
        }}
        onInspectModal={(ex) => setInspectedExercise(ex)}
        onNavigateModule={(mod, ctx) =>
          navigateWithContext({
            targetModuleId: mod,
            sportId: ctx.sportId,
            categoryId: ctx.categoryId,
            areaId: ctx.areaId,
            subareaId: ctx.subareaId,
          })
        }
      />

      {/* Detail Sheet Modal */}
      <ExerciseDetailSheetModal
        isDark={isDark}
        exercise={inspectedExercise}
        allExercises={exercises}
        mediaAssets={mediaAssets}
        progressions={proStore.progressions}
        variants={proStore.variants}
        capabilities={capabilities}
        disciplines={registry.allDisciplines}
        activeCategories={registry.categories}
        allCategories={registry.allCategories}
        trainingAreas={registry.areas}
        onBindToCategory={handleBindExerciseToCategory}
        onUnbindFromCategory={handleUnbindExerciseFromCategory}
        onClose={() => setInspectedExercise(null)}
        onEdit={(ex) => {
          setInspectedExercise(null);
          setEditingExercise(ex);
          setParentForVariant(null);
          setEditorOpen(true);
        }}
        onDuplicate={handleDuplicateExercise}
        onCreateVariant={(ex) => {
          setInspectedExercise(null);
          setEditingExercise(null);
          setParentForVariant(ex);
          setEditorOpen(true);
        }}
        onToggleFavorite={handleToggleFavorite}
        onSelectExercise={(ex) => setInspectedExercise(ex)}
        onOpenProgressionTree={(exerciseId) => {
          setProgressionFocusId(exerciseId);
          setActiveTab('progressions');
        }}
        onUseInPlanning={() =>
          navigateWithContext({
            targetModuleId: 'planificaciones',
            sportId: selectedSportId || undefined,
            categoryId: selectedCategoryId || undefined,
            areaId: selectedAreaId || undefined,
          })
        }
        onOpenInTacticalBoard={(ex) => {
          setInspectedExercise(null);
          navigateWithContext({
            targetModuleId: 'tactica',
            exerciseId: ex.id,
            sportId: ex.sportId || selectedSportId || undefined,
            categoryId: ex.categoryId || selectedCategoryId || undefined,
            areaId: ex.areaId || selectedAreaId || undefined,
          });
        }}
        onOpenTool={(tab, ex) => openToolForExercise(tab, ex)}
      />

      {/* Full Editor Modal */}
      {editorOpen && (
        <ExerciseEditorModal
          isOpen={editorOpen}
          isDark={isDark}
          institutionId={institutionId}
          actorName={actorName}
          initialExercise={editingExercise}
          parentForVariant={parentForVariant}
          categories={proStore.categories}
          tagsCatalog={proStore.tags}
          progressionLevels={proStore.progressionLevels}
          mediaAssets={mediaAssets}
          capabilities={capabilities}
          existingCount={exercises.length}
          disciplines={registry.allDisciplines}
          activeCategories={registry.categories}
          allCategories={registry.allCategories}
          trainingAreas={registry.areas}
          preselectedTaxonomy={
            editorTaxonomyOverride || {
              sportId: selectedSportId,
              categoryId: selectedCategoryId,
              areaId: selectedAreaId,
              subareaId: selectedSubareaId,
            }
          }
          onClose={() => {
            setEditorOpen(false);
            setEditingExercise(null);
            setParentForVariant(null);
            setEditorTaxonomyOverride(null);
          }}
          onSaveExercise={handleSaveExercise}
          onAddMediaAssets={(added) => {
            setMediaAssets((prev) => {
              const merged = [...added, ...prev];
              saveLocalMediaAssets(institutionId, merged);
              return merged;
            });
          }}
          onUpdateMediaAsset={(assetId, patch) => {
            setMediaAssets((prev) => {
              const updated = prev.map((a) => (a.id === assetId ? { ...a, ...patch } : a));
              saveLocalMediaAssets(institutionId, updated);
              return updated;
            });
            void updatePlanningMediaMetadata(institutionId, assetId, patch);
          }}
          onDeleteMediaAsset={(asset) => {
            setMediaAssets((prev) => {
              const updated = prev.filter((a) => a.id !== asset.id);
              saveLocalMediaAssets(institutionId, updated);
              return updated;
            });
            void deletePlanningMediaAsset(institutionId, asset);
          }}
          onCreateCategory={handleCreateCategory}
          onCreateTag={handleCreateTag}
          onOpenAIForExercise={(draft) => {
            setAiTargetDraft(draft);
            setAiModalOpen(true);
          }}
        />
      )}

      {/* AI Assistant Modal */}
      <ExerciseAIAssistantModal
        isOpen={aiModalOpen}
        isDark={isDark}
        institutionName={activeInstitution.name}
        userKey={auth.currentUser?.uid || userRole}
        exercises={exercises}
        targetDraft={aiTargetDraft}
        onClose={() => setAiModalOpen(false)}
        onApplySuggestedSheet={handleApplyAISheet}
        onApplyCategoriesAndTags={(cats, newTags) => {
          cats.forEach((c) => handleCreateCategory(c));
          newTags.forEach((t) => handleCreateTag(t));
        }}
        onCreateProposedVariants={(proposed) => {
          if (capabilities.isAthleteViewOnly || !capabilities.canUseAI) return;
          const base = aiTargetDraft || exercises[0];
          const newItems = proposed.map((pv, idx) =>
            normalizeExerciseItem({
              id: `${institutionId}_ex_var_ai_${Date.now()}_${idx}`,
              code: `EJ-${String(exercises.length + idx + 1).padStart(3, '0')}`,
              name: pv.name,
              nameEn: pv.nameEn || pv.name,
              blockType: base?.blockType || 'Fuerza & Potencia',
              discipline: base?.discipline || 'Multi-deporte',
              muscleGroup: base?.muscleGroup || 'Tren Inferior',
              equipment: pv.equipment || base?.equipment || 'Material estándar',
              description: pv.description || pv.relationLabel,
              instructions: pv.description || pv.relationLabel,
              targetMetric: base?.targetMetric || '4x8',
              defaultDurationMin: base?.defaultDurationMin || 20,
              defaultRpe: base?.defaultRpe || 7,
              prRecord: 'Variante IA',
              progressionLabel: pv.relationLabel,
              parentExerciseId: base?.id,
              scope: capabilities.canManageInstitutional ? 'institutional' : 'personal',
              status: 'publicado',
              isCustom: true,
              progressionHistory: [{ sem: 'S1', val: 100 }],
            })
          );
          const links: ExerciseVariantLink[] = base
            ? newItems.map((ni, idx) => ({
                id: `${institutionId}_var_ai_${Date.now()}_${idx}`,
                institutionId,
                parentExerciseId: base.id,
                variantExerciseId: ni.id,
                relationLabel: proposed[idx].relationLabel || 'Variante IA',
                notes: proposed[idx].description || '',
                createdAtISO: new Date().toISOString(),
              }))
            : [];
          const nextStore = appendHistory(
            {
              exerciseId: base?.id || 'ai_variants',
              exerciseName: base?.name || 'Variantes IA',
              action: 'ia_aplicada',
              summary: `Se crearon ${newItems.length} variantes propuestas por IA.`,
            },
            { ...proStore, variants: [...links, ...proStore.variants] }
          );
          commitExercises([...newItems, ...exercises], nextStore);
          newItems.forEach((ni) => void syncExerciseToFirestore(institutionId, ni));
        }}
      />

      {/* Sport Tools Suite (1RM, Plates, Tempo/HIIT, Converters, HR/VAM) */}
      <SportToolsModal
        isOpen={toolsOpen}
        isDark={isDark}
        initialTab={toolsTab}
        preset={toolsPreset}
        onClose={() => setToolsOpen(false)}
      />

      {/* Side-by-Side Exercise Compare Modal */}
      <ExerciseCompareModal
        isOpen={compareOpen}
        isDark={isDark}
        items={compareItems}
        onClose={() => setCompareOpen(false)}
        onRemoveItem={(id) =>
          setCompareItems((prev) => {
            const next = prev.filter((x) => x.id !== id);
            if (next.length === 0) setCompareOpen(false);
            return next;
          })
        }
        onOpenPacer={(item) => {
          const ex = exercises.find((e) => e.id === item.id);
          openToolForExercise('pacer', ex);
        }}
        onInspect={(id) => {
          const ex = exercises.find((e) => e.id === id);
          if (ex) setInspectedExercise(ex);
        }}
      />

      {/* Quick Circuit Generator Modal */}
      <CircuitGeneratorModal
        isOpen={circuitOpen}
        isDark={isDark}
        exercises={exercises}
        canSaveCollection={!capabilities.isAthleteViewOnly}
        onClose={() => setCircuitOpen(false)}
        onInspectExercise={(ex) => setInspectedExercise(ex)}
        onSaveAsCollection={(name, description, exerciseIds) => {
          if (capabilities.isAthleteViewOnly) return;
          const now = new Date().toISOString();
          const col: ExerciseCollectionRecord = {
            id: `${institutionId}_col_circ_${Date.now()}`,
            institutionId,
            name,
            description,
            scope: capabilities.canManageInstitutional ? 'institutional' : 'personal',
            color: '#C83246',
            exerciseIds,
            ownerUid: actorName,
            ownerName: actorName,
            createdAtISO: now,
            updatedAtISO: now,
          };
          const nextCols = [col, ...proStore.collections];
          commitProStore({ ...proStore, collections: nextCols });
          void syncExerciseSubcollectionDoc(
            institutionId,
            'exerciseCollections',
            col.id,
            col as unknown as Record<string, unknown>
          );
        }}
      />
    </div>
  );
};
