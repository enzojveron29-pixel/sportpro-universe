import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Dumbbell,
  Edit3,
  FolderKanban,
  History,
  Layers,
  Link2,
  MapPin,
  Plus,
  Printer,
  QrCode,
  Search,
  Settings2,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import {
  MediaAttachment,
  getEntityMedia,
  saveEntityMedia,
} from '../../lib/mediaUtils';
import {
  MediaAttachmentGallery,
  MediaAttachmentUploader,
} from '../MediaAttachmentUploader';
import { ClockTimeInput } from './shared/ClockTimeInput';
import {
  CATEGORY_COLOR_SWATCHES,
  CATEGORY_LEVELS,
  CATEGORY_STAFF_ROLES,
  CATEGORY_STATUSES,
  CategoryArchiveStatus,
  CategoryAreaBinding,
  CategoryDivisionRecord,
  CategoryGroup,
  CategoryLevel,
  CategoryStaffAssignment,
  CategoryStatus,
  DISCIPLINE_FIELD_MODES,
  DISCIPLINE_MODALITIES,
  DisciplineFieldSchemaMode,
  DisciplineModality,
  DisciplineRecord,
  ReconciliationItem,
  TrainingAreaRecord,
  WEEK_DAYS_SHORT,
  WeekDayShort,
  computeCategoryMetrics,
  deriveLegacyCoachFields,
  detectLegacyReconciliationItems,
  doesItemMatchTaxonomyFilter,
  exportCategoriesCSV,
  formatCategoryStaffFullText,
  formatCategoryStaffSummary,
  getAreasForCategory,
  getCategoryTechnicalStaff,
  getEffectiveArchiveStatus,
  getRosterCountForCategory,
  inferFieldSchemaMode,
  normalizeBindings,
  parseAndValidateTaxonomyBackup,
  runTaxonomyIntegrityAudit,
  validateCategoryDraft,
  validateDisciplineDraft,
} from '../../lib/categoriesUtils';
import {
  exportTaxonomyBackupJson,
  useUnifiedCategoryRegistry,
} from '../../lib/unifiedCategorySync';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import {
  loadPlanningProStore,
  loadSharedExercises,
  saveSharedExercises,
} from '../../lib/planningUtils';
import { loadPlanningSnapshot } from '../../lib/trainingsUtils';
import { loadTrainingLabStore } from '../../lib/trainingLabUtils';
import { loadLocalMediaAssets, uploadPlanningMediaAsset } from '../../lib/planningMedia';
import {
  CategoryExercisesWindowTarget,
  resolveExercisesForTarget,
} from '../../lib/categoryExerciseResolver';
import { loadExerciseLibraryProStore } from '../../lib/exerciseLibraryUtils';
import { CategoryExercisesFullWindow } from './exercises/CategoryExercisesFullWindow';
import {
  CrimsonSectionBanner,
  NeonArenaCard,
  NeonKpiCard,
  resolveSportCardVisual,
} from './shared/NeonArenaCard';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

type CategoriesTab = 'estructura' | 'areas' | 'grilla' | 'promociones' | 'analitica' | 'integridad';

export const CategoriesModule: React.FC = () => {
  const {
    user,
    effectiveRole,
    theme,
    activeInstitution,
    moduleItems,
    updateModuleItem,
    createModuleItem,
    addNotification,
    logAudit,
    navigateTo,
    navigateWithContext,
    moduleHandoff,
    clearModuleHandoff,
    openSmartQR,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currency = activeInstitution.currency || 'ARS$';
  const currentUserName = user?.displayName || 'Staff';

  const centralRegistry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole
  );
  const registry = useUnifiedCategoryRegistry(activeInstitution.id);
  const {
    disciplines,
    allDisciplines,
    categories: activeCategories,
    allCategories,
    areas,
    allAreas,
    promotions,
    upsertDiscipline,
    upsertCategory,
    duplicateCategory,
    archiveCategorySafely,
    reactivateCategory,
    deleteCategorySafely,
    upsertTrainingArea,
    upsertSubarea,
    deleteSubarea,
    deleteTrainingArea,
    updateCategoryGroups,
    updateCategoryEnabledAreas,
    addPromotion,
    replaceFullStore,
    resolveReconciliation,
    repairTaxonomyIntegrity,
    promoteSeasonCohort,
  } = registry;

  const [crossModuleRevision, setCrossModuleRevision] = useState(0);
  useEffect(() => {
    const bump = () => setCrossModuleRevision((r) => r + 1);
    window.addEventListener('sportpro-exercises-updated', bump);
    window.addEventListener('sportpro-training-lab-updated', bump);
    window.addEventListener('sportpro-planning-updated', bump);
    window.addEventListener('sportpro-media-updated', bump);
    return () => {
      window.removeEventListener('sportpro-exercises-updated', bump);
      window.removeEventListener('sportpro-training-lab-updated', bump);
      window.removeEventListener('sportpro-planning-updated', bump);
      window.removeEventListener('sportpro-media-updated', bump);
    };
  }, []);

  // Real cross-module datasets for live counters & reconciliation
  const sharedExercises = useMemo(() => {
    void crossModuleRevision;
    return loadSharedExercises(activeInstitution.id);
  }, [activeInstitution.id, crossModuleRevision]);

  const planningStore = useMemo(() => {
    void crossModuleRevision;
    return loadPlanningSnapshot(activeInstitution.id);
  }, [activeInstitution.id, crossModuleRevision]);

  const planningProStore = useMemo(() => {
    void crossModuleRevision;
    return loadPlanningProStore(activeInstitution.id, activeInstitution.name, planningStore);
  }, [activeInstitution.id, activeInstitution.name, planningStore, crossModuleRevision]);

  const trainingLabStore = useMemo(() => {
    void crossModuleRevision;
    return loadTrainingLabStore(
      activeInstitution.id,
      activeInstitution.name,
      planningStore.sessions,
      [],
      sharedExercises
    );
  }, [activeInstitution.id, activeInstitution.name, planningStore.sessions, sharedExercises, crossModuleRevision]);

  const reconciliationItems = useMemo<ReconciliationItem[]>(() => {
    return detectLegacyReconciliationItems({
      categories: allCategories,
      disciplines: allDisciplines,
      exercises: sharedExercises,
      workouts: trainingLabStore.workouts,
      plans: planningProStore.plans,
    });
  }, [allCategories, allDisciplines, sharedExercises, trainingLabStore.workouts, planningProStore.plans]);

  const integrityReport = useMemo(() => {
    return runTaxonomyIntegrityAudit({
      disciplines: allDisciplines,
      categories: allCategories,
      areas: allAreas,
      exercises: sharedExercises,
      workouts: trainingLabStore.workouts,
      plans: planningProStore.plans,
      plannedSessions: planningStore.sessions,
      macrocycles: planningStore.macrocycles,
    });
  }, [
    allDisciplines,
    allCategories,
    allAreas,
    sharedExercises,
    trainingLabStore.workouts,
    planningProStore.plans,
    planningStore.sessions,
    planningStore.macrocycles,
  ]);

  const [activeTab, setActiveTab] = useState<CategoriesTab>('estructura');
  const [toastMsg, setToastMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string>('Todas');
  const [levelFilter, setLevelFilter] = useState<'Todos' | CategoryLevel>('Todos');
  const [statusFilter, setStatusFilter] = useState<'Todas' | CategoryStatus>('Todas');
  const [archiveFilter, setArchiveFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    () => activeCategories[0]?.id || allCategories[0]?.id || ''
  );
  const [categoryWindowTarget, setCategoryWindowTarget] =
    useState<CategoryExercisesWindowTarget | null>(null);

  const sharedMediaAssets = useMemo(() => {
    void crossModuleRevision;
    return loadLocalMediaAssets(activeInstitution.id);
  }, [activeInstitution.id, crossModuleRevision]);

  const exerciseProMeta = useMemo(() => {
    void crossModuleRevision;
    return loadExerciseLibraryProStore(activeInstitution.id, sharedExercises);
  }, [activeInstitution.id, crossModuleRevision, sharedExercises]);

  const openCategoryExercisesWindow = (
    cat: CategoryDivisionRecord,
    context?: { areaId?: string | null; subareaId?: string | null }
  ) => {
    setCategoryWindowTarget({
      kind: 'institutional_category',
      categoryId: cat.id,
      sportId: cat.disciplineId,
      areaId: context?.areaId || null,
      subareaId: context?.subareaId || null,
    });
  };

  const openAreaExercisesWindow = (
    area: TrainingAreaRecord,
    subareaId?: string | null
  ) => {
    setCategoryWindowTarget({
      kind: 'training_area',
      areaId: area.id,
      subareaId: subareaId || null,
      sportId: area.sportId || null,
      categoryId: area.categoryId || null,
    });
  };

  const handleToggleExerciseFavoriteFromWindow = (exerciseId: string) => {
    const next = sharedExercises.map((e) =>
      e.id === exerciseId ? { ...e, isFavorite: !e.isFavorite } : e
    );
    saveSharedExercises(activeInstitution.id, next);
    setCrossModuleRevision((r) => r + 1);
  };

  const handleBindExerciseToCategoryFromWindow = (
    exerciseId: string,
    binding: CategoryAreaBinding
  ) => {
    const next = sharedExercises.map((e) => {
      if (e.id !== exerciseId) return e;
      const prevBindings = normalizeBindings(e);
      const exists = prevBindings.some(
        (b) =>
          b.categoryId === binding.categoryId &&
          (b.areaId || '') === (binding.areaId || '') &&
          (b.subareaId || '') === (binding.subareaId || '')
      );
      const merged = exists ? prevBindings : [...prevBindings, binding];
      return {
        ...e,
        sportId: e.sportId || binding.sportId,
        categoryId: e.categoryId || binding.categoryId,
        areaId: e.areaId || binding.areaId,
        subareaId: e.subareaId || binding.subareaId,
        categoryBindings: merged,
      };
    });
    saveSharedExercises(activeInstitution.id, next);
    setCrossModuleRevision((r) => r + 1);
  };

  // Consume deep-link handoffs from other modules
  useEffect(() => {
    if (!moduleHandoff || moduleHandoff.targetModuleId !== 'categorias') return;
    if (moduleHandoff.sportId) setSelectedDisciplineId(moduleHandoff.sportId);
    if (moduleHandoff.categoryId) setSelectedCategoryId(moduleHandoff.categoryId);
    setActiveTab(moduleHandoff.action === 'open_integrity' ? 'integridad' : 'estructura');
    clearModuleHandoff();
  }, [moduleHandoff, clearModuleHandoff]);

  // Grilla filter
  const [venueFilter, setVenueFilter] = useState<string>('Todos');

  // Inspector sub-views & drafts
  const [inspectorSection, setInspectorSection] = useState<'resumen' | 'contenidos' | 'grupos' | 'areas' | 'historial'>('resumen');
  const [assignPersonId, setAssignPersonId] = useState<string>('');
  const [quickStaffRole, setQuickStaffRole] = useState<string>('Profesor');
  const [quickStaffCustomRole, setQuickStaffCustomRole] = useState<string>('');
  const [quickStaffName, setQuickStaffName] = useState<string>('');
  const [quickStaffPersonId, setQuickStaffPersonId] = useState<string>('');
  const [quickStaffNotes, setQuickStaffNotes] = useState<string>('');
  const [wlName, setWlName] = useState('');
  const [wlPhone, setWlPhone] = useState('');
  const [wlAge, setWlAge] = useState(16);
  const [catMediaDraft, setCatMediaDraft] = useState<MediaAttachment[]>([]);

  // Internal Group draft
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCoach, setNewGroupCoach] = useState('');
  const [newGroupSchedule, setNewGroupSchedule] = useState('');
  const [newGroupColor, setNewGroupColor] = useState('#C83246');

  // Promotion Tool State
  const [promoFromCat, setPromoFromCat] = useState<string>(
    () => activeCategories[1]?.name || activeCategories[0]?.name || ''
  );
  const [promoToCat, setPromoToCat] = useState<string>(
    () => activeCategories[0]?.name || ''
  );
  const [promoSelectedIds, setPromoSelectedIds] = useState<string[]>([]);

  // Discipline Modal
  const [discModalOpen, setDiscModalOpen] = useState(false);
  const [editingDiscId, setEditingDiscId] = useState<string | null>(null);
  const [discName, setDiscName] = useState('');
  const [discCode, setDiscCode] = useState('');
  const [discCoordinator, setDiscCoordinator] = useState('');
  const [discModality, setDiscModality] = useState<DisciplineModality>('Competitivo');
  const [discFieldMode, setDiscFieldMode] = useState<DisciplineFieldSchemaMode>('age_years');
  const [discColor, setDiscColor] = useState('#C83246');
  const [discImageUrl, setDiscImageUrl] = useState('');
  const [discVenue, setDiscVenue] = useState('');
  const [discFee, setDiscFee] = useState(32000);
  const [discDesc, setDiscDesc] = useState('');
  const [discMedia, setDiscMedia] = useState<MediaAttachment[]>([]);
  const [discFormError, setDiscFormError] = useState<string>('');

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catFormError, setCatFormError] = useState<string>('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catDisciplineId, setCatDisciplineId] = useState('');
  const [catName, setCatName] = useState('');
  const [catCode, setCatCode] = useState('');
  const [catBirthYear, setCatBirthYear] = useState('');
  const [catDivision, setCatDivision] = useState('');
  const [catAgeRangeLabel, setCatAgeRangeLabel] = useState('');
  const [catTeamGroup, setCatTeamGroup] = useState('');
  const [catLevel, setCatLevel] = useState<CategoryLevel>('Formativo');
  const [catGender, setCatGender] = useState<CategoryDivisionRecord['gender']>('Mixto');
  const [catMinAge, setCatMinAge] = useState(14);
  const [catMaxAge, setCatMaxAge] = useState(18);
  const [catStaffMode, setCatStaffMode] = useState<'single' | 'team'>('single');
  const [catTechnicalStaff, setCatTechnicalStaff] = useState<CategoryStaffAssignment[]>([]);
  const [catCoach, setCatCoach] = useState('');
  const [catPf, setCatPf] = useState('');
  const [catAssistantCoach, setCatAssistantCoach] = useState('');
  const [catVenue, setCatVenue] = useState('');
  const [catDays, setCatDays] = useState<WeekDayShort[]>(['Lun', 'Mié', 'Vie']);
  const [catTime, setCatTime] = useState('17:30 - 19:00');
  const [catCapacity, setCatCapacity] = useState(25);
  const [catFee, setCatFee] = useState(30000);
  const [catStatus, setCatStatus] = useState<CategoryStatus>('Abierta');
  const [catArchiveStatus, setCatArchiveStatus] = useState<CategoryArchiveStatus>('active');
  const [catColor, setCatColor] = useState('#C83246');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [uploadingCrest, setUploadingCrest] = useState(false);
  const [catDescription, setCatDescription] = useState('');
  const [catObjectives, setCatObjectives] = useState('');
  const [catMedia, setCatMedia] = useState<MediaAttachment[]>([]);

  // Safe Archive / Delete Dialog
  const [protectionModal, setProtectionModal] = useState<{
    category: CategoryDivisionRecord;
    intent: 'archive' | 'delete';
  } | null>(null);
  const [protectionReassignTargetId, setProtectionReassignTargetId] = useState<string>('');

  // Custom Training Area Modal / Form
  const [areaFormOpen, setAreaFormOpen] = useState(false);
  const [editingAreaId, setEditingAreaId] = useState<string | null>(null);
  const [areaName, setAreaName] = useState('');
  const [areaCode, setAreaCode] = useState('');
  const [areaSportId, setAreaSportId] = useState<string>('');
  const [areaCategoryId, setAreaCategoryId] = useState<string>('');
  const [areaColor, setAreaColor] = useState('#3B7DDD');
  const [areaDescription, setAreaDescription] = useState('');
  const [subareaDraftByAreaId, setSubareaDraftByAreaId] = useState<Record<string, string>>({});

  // Legacy Reconciliation Modal
  const [reconcileModalOpen, setReconcileModalOpen] = useState(false);
  const [reconcileAssigns, setReconcileAssigns] = useState<
    Record<string, { sportId: string; categoryId: string; areaId?: string }>
  >({});

  // Integrity Backup & Season Rollover State
  const [backupPreview, setBackupPreview] = useState<{
    fileName: string;
    store: ReturnType<typeof parseAndValidateTaxonomyBackup>['store'];
    summary: { disciplines: number; categories: number; areas: number };
  } | null>(null);
  const [backupError, setBackupError] = useState<string>('');
  const [seasonTargetYear, setSeasonTargetYear] = useState<number>(new Date().getFullYear() + 1);
  const [seasonSelectedCatIds, setSeasonSelectedCatIds] = useState<string[]>([]);
  const [seasonArchiveSource, setSeasonArchiveSource] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 4000);
  };

  // Real roster people from SportProContext
  const rosterPeople = useMemo(() => {
    return moduleItems.filter(
      (i) =>
        i.institutionId === activeInstitution.id &&
        !i.deleted &&
        (i.moduleId === 'personas' || i.areaId === 'area_personas')
    );
  }, [moduleItems, activeInstitution.id]);

  // Real institutional staff candidates (Cuerpo Técnico, Profesores, Staff Salud) from Padrón Central
  const institutionalStaffOptions = useMemo(() => {
    const map = new Map<
      string,
      { id: string; fullName: string; suggestedRole: string; badge: string; phone?: string }
    >();

    const inferStaffRoleFromLabel = (label: string): string => {
      const l = label.toLowerCase();
      if (l.includes('kines') || l.includes('fisio')) return 'Kinesiólogo';
      if (l.includes('preparador') || l.includes('pf')) return 'Preparador Físico';
      if (l.includes('ayudante') || l.includes('asistente')) return 'Ayudante Técnico';
      if (l.includes('auxiliar')) return 'Auxiliar';
      if (l.includes('nutri')) return 'Nutricionista';
      if (l.includes('psic')) return 'Psicólogo Deportivo';
      if (l.includes('médic') || l.includes('medic') || l.includes('doctor')) return 'Médico';
      if (l.includes('arquero')) return 'Entrenador de Arqueros';
      if (l.includes('video') || l.includes('analis')) return 'Analista de Video';
      if (l.includes('director') || l.includes('dt')) return 'Director Técnico';
      if (l.includes('coord')) return 'Coordinador';
      if (l.includes('utilero')) return 'Utilero';
      return 'Profesor';
    };

    const staffPriority = (kind: string) =>
      kind === 'Cuerpo Técnico' ? 0 : kind === 'Staff Salud' ? 1 : kind === 'Directivo / Admin' ? 2 : 3;

    const sortedPersons = [...centralRegistry.persons].sort(
      (a, b) => staffPriority(a.profileKind) - staffPriority(b.profileKind)
    );

    sortedPersons.forEach((p) => {
      const isStaff =
        p.profileKind === 'Cuerpo Técnico' ||
        p.profileKind === 'Staff Salud' ||
        p.profileKind === 'Directivo / Admin' ||
        /profesor|entrenador|dt|director|ayudante|preparador|kines|fisio|auxiliar|medic|nutri|coord/i.test(
          `${p.roleTag} ${p.squadRole} ${p.ax02RoleTitle || ''} ${p.positionOrSpecialty || ''}`
        );
      if (!isStaff) return;
      const cleanName = (p.fullName || '').trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      if (map.has(key)) return;
      const roleHint = p.ax02RoleTitle || p.positionOrSpecialty || p.roleTag || p.profileKind;
      const dossier = centralRegistry.dossiers[p.id];
      map.set(key, {
        id: p.id,
        fullName: cleanName,
        suggestedRole: inferStaffRoleFromLabel(roleHint),
        badge: `${p.profileKind}${roleHint ? ` · ${roleHint}` : ''}`,
        phone: dossier?.phone,
      });
    });

    rosterPeople.forEach((item) => {
      const text = `${item.title} ${item.subtitle || ''} ${item.category || ''}`;
      if (
        !/profesor|entrenador|dt|director|ayudante|preparador|kines|fisio|auxiliar|staff|cuerpo t[eé]cnico|nutri|m[eé]dic/i.test(
          text
        )
      ) {
        return;
      }
      const cleanName = item.title.split('—')[0].trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      if (map.has(key)) return;
      map.set(key, {
        id: item.id,
        fullName: cleanName,
        suggestedRole: inferStaffRoleFromLabel(text),
        badge: item.subtitle || item.category || 'Staff Institucional',
      });
    });

    return Array.from(map.values()).sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [centralRegistry.persons, centralRegistry.dossiers, rosterPeople]);

  useEffect(() => {
    if (allCategories.length === 0) {
      setSelectedCategoryId('');
      return;
    }
    if (!selectedCategoryId || !allCategories.some((c) => c.id === selectedCategoryId)) {
      setSelectedCategoryId(activeCategories[0]?.id || allCategories[0].id);
    }
  }, [allCategories, activeCategories, selectedCategoryId]);

  const metricsByCategoryId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeCategoryMetrics>>();
    allCategories.forEach((cat) => {
      const disc = allDisciplines.find((d) => d.id === cat.disciplineId) || null;
      map.set(
        cat.id,
        computeCategoryMetrics({
          category: cat,
          discipline: disc,
          areas: allAreas,
          moduleItems,
          institutionId: activeInstitution.id,
          exercises: sharedExercises,
          workouts: trainingLabStore.workouts,
          plans: planningProStore.plans,
          plannedSessions: planningStore.sessions,
        })
      );
    });
    return map;
  }, [
    allCategories,
    allDisciplines,
    allAreas,
    moduleItems,
    activeInstitution.id,
    sharedExercises,
    trainingLabStore.workouts,
    planningProStore.plans,
    planningStore.sessions,
  ]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCategories.filter((c) => {
      const arch = getEffectiveArchiveStatus(c);
      if (archiveFilter === 'active' && arch !== 'active') return false;
      if (archiveFilter === 'archived' && arch !== 'archived') return false;
      if (selectedDisciplineId !== 'Todas' && c.disciplineId !== selectedDisciplineId) return false;
      if (levelFilter !== 'Todos' && c.level !== levelFilter) return false;
      if (statusFilter !== 'Todas' && c.status !== statusFilter) return false;
      if (!q) return true;
      const disc = allDisciplines.find((d) => d.id === c.disciplineId);
      const hay = `${c.name} ${c.code} ${c.birthYear || ''} ${c.division || ''} ${c.headCoach} ${c.fitnessCoach} ${c.assistantCoach || ''} ${formatCategoryStaffFullText(c)} ${c.venue} ${disc?.name || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [
    allCategories,
    allDisciplines,
    archiveFilter,
    searchQuery,
    selectedDisciplineId,
    levelFilter,
    statusFilter,
  ]);

  const selectedCategory = useMemo(
    () => allCategories.find((c) => c.id === selectedCategoryId) || null,
    [allCategories, selectedCategoryId]
  );

  const selectedDiscipline = useMemo(
    () =>
      selectedCategory
        ? allDisciplines.find((d) => d.id === selectedCategory.disciplineId) || null
        : null,
    [selectedCategory, allDisciplines]
  );

  const selectedCategoryMetrics = useMemo(
    () => (selectedCategory ? metricsByCategoryId.get(selectedCategory.id) || null : null),
    [selectedCategory, metricsByCategoryId]
  );

  const selectedCategoryAreas = useMemo(
    () =>
      selectedCategory
        ? getAreasForCategory(allAreas, selectedCategory, selectedDiscipline)
        : [],
    [allAreas, selectedCategory, selectedDiscipline]
  );

  const selectedCategoryLinkedContents = useMemo(() => {
    if (!selectedCategory) {
      return { exercises: [], workouts: [], plans: [] };
    }
    const filter = {
      sportId: selectedCategory.disciplineId,
      disciplineName: selectedDiscipline?.name || null,
      categoryId: selectedCategory.id,
    };
    return {
      exercises: sharedExercises.filter((ex) => doesItemMatchTaxonomyFilter(ex, filter)),
      workouts: trainingLabStore.workouts.filter((w) => doesItemMatchTaxonomyFilter(w, filter)),
      plans: planningProStore.plans.filter((p) => doesItemMatchTaxonomyFilter(p, filter)),
    };
  }, [selectedCategory, selectedDiscipline, sharedExercises, trainingLabStore.workouts, planningProStore.plans]);

  const selectedCategoryMedia = useMemo(() => {
    void crossModuleRevision;
    return selectedCategory ? getEntityMedia(selectedCategory.id) : [];
  }, [selectedCategory, crossModuleRevision]);

  const linkedPeopleForSelected = useMemo(() => {
    if (!selectedCategory) return [];
    return rosterPeople.filter(
      (p) => (p.category || '').toLowerCase() === selectedCategory.name.toLowerCase()
    );
  }, [rosterPeople, selectedCategory]);

  // Global KPIs
  const kpis = useMemo(() => {
    const activeDisciplinesCount = disciplines.filter((d) => d.active).length;
    const totalActiveCategories = activeCategories.length;
    let totalEnrolled = 0;
    let totalCapacity = 0;
    let projectedMonthlyARS = 0;
    let totalWaitlist = 0;

    activeCategories.forEach((cat) => {
      const count = getRosterCountForCategory(
        cat.name,
        cat.enrolledOffset,
        moduleItems,
        activeInstitution.id
      );
      totalEnrolled += count;
      totalCapacity += cat.capacity;
      projectedMonthlyARS += count * cat.monthlyFeeARS;
      totalWaitlist += cat.waitlist.length;
    });

    const occupancyPct =
      totalCapacity > 0 ? Math.min(100, Math.round((totalEnrolled / totalCapacity) * 100)) : 0;

    return {
      activeDisciplines: activeDisciplinesCount,
      totalCategories: totalActiveCategories,
      archivedCount: allCategories.length - totalActiveCategories,
      totalEnrolled,
      totalCapacity,
      occupancyPct,
      projectedMonthlyARS,
      totalWaitlist,
    };
  }, [disciplines, activeCategories, allCategories.length, moduleItems, activeInstitution.id]);

  // Venues for grilla filter
  const allVenues = useMemo(() => {
    const set = new Set<string>();
    activeCategories.forEach((c) => {
      if (c.venue.trim()) set.add(c.venue.trim());
    });
    return Array.from(set);
  }, [activeCategories]);

  // Analytics Chart Data
  const occupancyChartData = useMemo(() => {
    return activeCategories.map((cat) => {
      const enrolled = getRosterCountForCategory(
        cat.name,
        cat.enrolledOffset,
        moduleItems,
        activeInstitution.id
      );
      return {
        name: cat.code || cat.name.slice(0, 12),
        inscritos: enrolled,
        cupo: cat.capacity,
      };
    });
  }, [activeCategories, moduleItems, activeInstitution.id]);

  const revenueChartData = useMemo(() => {
    return disciplines.map((d) => {
      const cats = activeCategories.filter((c) => c.disciplineId === d.id);
      const montoMiles = Math.round(
        cats.reduce((acc, c) => {
          const count = getRosterCountForCategory(
            c.name,
            c.enrolledOffset,
            moduleItems,
            activeInstitution.id
          );
          return acc + count * c.monthlyFeeARS;
        }, 0) / 1000
      );
      return {
        name: d.code || d.name.slice(0, 14),
        ingresosK: montoMiles,
      };
    });
  }, [disciplines, activeCategories, moduleItems, activeInstitution.id]);

  // Active discipline schema mode inside Category Modal
  const modalDiscipline = useMemo(
    () => allDisciplines.find((d) => d.id === catDisciplineId) || allDisciplines[0] || null,
    [allDisciplines, catDisciplineId]
  );
  const modalFieldMode: DisciplineFieldSchemaMode =
    modalDiscipline?.fieldSchemaMode || inferFieldSchemaMode(modalDiscipline?.name || '');

  // Discipline Modal Handlers
  const openCreateDiscipline = () => {
    setEditingDiscId(null);
    setDiscFormError('');
    setDiscName('');
    setDiscCode('');
    setDiscCoordinator('');
    setDiscModality('Competitivo');
    setDiscFieldMode('age_years');
    setDiscColor('#C83246');
    setDiscImageUrl('');
    setDiscVenue('');
    setDiscFee(32000);
    setDiscDesc('');
    setDiscMedia([]);
    setDiscModalOpen(true);
  };

  const openEditDiscipline = (d: DisciplineRecord) => {
    setEditingDiscId(d.id);
    setDiscFormError('');
    setDiscName(d.name);
    setDiscCode(d.code);
    setDiscCoordinator(d.coordinator);
    setDiscModality(d.modality);
    setDiscFieldMode(d.fieldSchemaMode || inferFieldSchemaMode(d.name));
    setDiscColor(d.color || '#C83246');
    setDiscImageUrl(d.imageUrl || '');
    setDiscVenue(d.mainVenue);
    setDiscFee(d.defaultMonthlyFeeARS);
    setDiscDesc(d.description);
    setDiscMedia(getEntityMedia(d.id));
    setDiscModalOpen(true);
  };

  const handleSaveDiscipline = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = discName.trim();
    const code =
      discCode.trim().toUpperCase() ||
      cleanName
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase();

    const check = validateDisciplineDraft({
      editingId: editingDiscId,
      name: cleanName,
      code,
      defaultMonthlyFeeARS: Number(discFee),
      existingDisciplines: allDisciplines,
    });
    if (!check.valid) {
      setDiscFormError(check.errors.join(' '));
      return;
    }
    setDiscFormError('');

    if (editingDiscId) {
      const existing = allDisciplines.find((d) => d.id === editingDiscId);
      upsertDiscipline({
        ...(existing || {
          id: editingDiscId,
          active: true,
          createdAtISO: new Date().toISOString(),
        }),
        id: editingDiscId,
        institutionId: activeInstitution.id,
        name: cleanName,
        code,
        coordinator: discCoordinator.trim() || 'A designar',
        modality: discModality,
        fieldSchemaMode: discFieldMode,
        color: discColor,
        imageUrl: discImageUrl.trim() || undefined,
        mainVenue: discVenue.trim() || 'Sede Principal',
        defaultMonthlyFeeARS: Number(discFee) || 30000,
        description: discDesc.trim(),
      });
      if (discMedia.length > 0) {
        saveEntityMedia(editingDiscId, discMedia);
        setCrossModuleRevision((r) => r + 1);
      }
      logAudit('Edición Disciplina', 'categorias', `Disciplina actualizada: ${cleanName}`);
      showToast(`Disciplina "${cleanName}" sincronizada en todos los módulos.`);
      setDiscModalOpen(false);
      return;
    }

    const newId = `disc_${Date.now()}`;
    const newDisc: DisciplineRecord = {
      id: newId,
      institutionId: activeInstitution.id,
      name: cleanName,
      code,
      coordinator: discCoordinator.trim() || currentUserName,
      modality: discModality,
      fieldSchemaMode: discFieldMode,
      color: discColor,
      imageUrl: discImageUrl.trim() || undefined,
      mainVenue: discVenue.trim() || 'Sede Principal',
      defaultMonthlyFeeARS: Number(discFee) || 30000,
      active: true,
      description: discDesc.trim() || `Programa integral de ${cleanName}.`,
      createdAtISO: new Date().toISOString(),
    };

    upsertDiscipline(newDisc);

    if (discMedia.length > 0) {
      saveEntityMedia(newId, discMedia);
      setCrossModuleRevision((r) => r + 1);
    }

    await createModuleItem({
      moduleId: 'categorias',
      areaId: 'area_personas',
      title: `Disciplina: ${cleanName}`,
      subtitle: `${discModality} · Coord: ${newDisc.coordinator} · ${newDisc.mainVenue}`,
      category: cleanName,
      status: 'Activo',
      metricValue: `${currency} ${newDisc.defaultMonthlyFeeARS.toLocaleString('es-AR')}`,
      mediaAttachments: discMedia,
    });

    showToast(`Disciplina "${cleanName}" creada y sincronizada.`);
    setDiscModalOpen(false);
  };

  // Category Modal Handlers
  const openCreateCategory = (prefillDisciplineId?: string) => {
    const firstDisc =
      (prefillDisciplineId
        ? allDisciplines.find((d) => d.id === prefillDisciplineId)
        : selectedDisciplineId !== 'Todas'
        ? allDisciplines.find((d) => d.id === selectedDisciplineId)
        : allDisciplines[0]) || allDisciplines[0];
    const defaultProf = firstDisc?.coordinator || currentUserName;
    setEditingCatId(null);
    setCatFormError('');
    setCatDisciplineId(firstDisc?.id || '');
    setCatName('');
    setCatCode('');
    setCatBirthYear('');
    setCatDivision('');
    setCatAgeRangeLabel('');
    setCatTeamGroup('');
    setCatLevel('Formativo');
    setCatGender('Mixto');
    setCatMinAge(14);
    setCatMaxAge(18);
    setCatStaffMode('single');
    setCatTechnicalStaff([
      {
        id: `staff_${Date.now()}`,
        fullName: defaultProf,
        role: 'Profesor',
        isPrimary: true,
      },
    ]);
    setCatCoach(defaultProf);
    setCatPf('PF Institucional');
    setCatAssistantCoach('');
    setCatVenue(firstDisc?.mainVenue || 'Cancha Principal');
    setCatDays(['Lun', 'Mié', 'Vie']);
    setCatTime('17:30 - 19:00');
    setCatCapacity(25);
    setCatFee(firstDisc?.defaultMonthlyFeeARS || 30000);
    setCatStatus('Abierta');
    setCatArchiveStatus('active');
    setCatColor(firstDisc?.color || '#C83246');
    setCatImageUrl('');
    setCatDescription('');
    setCatObjectives('');
    setCatMedia([]);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: CategoryDivisionRecord) => {
    const resolvedStaff = getCategoryTechnicalStaff(cat);
    const initialMode: 'single' | 'team' =
      cat.staffAssignmentMode || (resolvedStaff.length > 1 ? 'team' : 'single');
    setEditingCatId(cat.id);
    setCatFormError('');
    setCatDisciplineId(cat.disciplineId);
    setCatName(cat.name);
    setCatCode(cat.code);
    setCatBirthYear(cat.birthYear || '');
    setCatDivision(cat.division || '');
    setCatAgeRangeLabel(cat.ageRangeLabel || '');
    setCatTeamGroup(cat.teamGroup || '');
    setCatLevel(cat.level);
    setCatGender(cat.gender);
    setCatMinAge(cat.minAge);
    setCatMaxAge(cat.maxAge);
    setCatStaffMode(initialMode);
    setCatTechnicalStaff(
      resolvedStaff.length > 0
        ? resolvedStaff
        : [
            {
              id: `staff_${Date.now()}`,
              fullName:
                cat.headCoach && cat.headCoach !== 'A designar' ? cat.headCoach : '',
              role: 'Profesor',
              isPrimary: true,
            },
          ]
    );
    setCatCoach(cat.headCoach);
    setCatPf(cat.fitnessCoach);
    setCatAssistantCoach(cat.assistantCoach || '');
    setCatVenue(cat.venue);
    setCatDays(cat.days);
    setCatTime(cat.timeRange);
    setCatCapacity(cat.capacity);
    setCatFee(cat.monthlyFeeARS);
    setCatStatus(cat.status);
    setCatArchiveStatus(getEffectiveArchiveStatus(cat));
    setCatColor(cat.color || '#C83246');
    setCatImageUrl(cat.imageUrl || '');
    setCatDescription(cat.description || '');
    setCatObjectives(cat.objectives);
    setCatMedia(getEntityMedia(cat.id));
    setCatModalOpen(true);
  };

  const addModalStaffMember = (role = 'Director Técnico') => {
    setCatTechnicalStaff((prev) => [
      ...prev,
      {
        id: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        fullName: '',
        role,
        isPrimary: prev.length === 0,
      },
    ]);
  };

  const updateModalStaffMember = (
    memberId: string,
    patch: Partial<CategoryStaffAssignment>
  ) => {
    setCatTechnicalStaff((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, ...patch } : m))
    );
  };

  const removeModalStaffMember = (memberId: string) => {
    setCatTechnicalStaff((prev) => {
      const next = prev.filter((m) => m.id !== memberId);
      if (next.length > 0 && !next.some((m) => m.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const setPrimaryModalStaffMember = (memberId: string) => {
    setCatTechnicalStaff((prev) =>
      prev.map((m) => ({ ...m, isPrimary: m.id === memberId }))
    );
  };

  const handleUploadCategoryCrest = async (file: File) => {
    setUploadingCrest(true);
    try {
      const asset = await uploadPlanningMediaAsset({
        localId: `cat_crest_${Date.now()}`,
        file,
        institutionId: activeInstitution.id,
        title: catName.trim() || 'Escudo Categoría',
        description: 'Escudo o imagen de categoría deportiva',
        folderId: 'folder_general',
        sport: modalDiscipline?.name || 'General',
        category: catName.trim() || 'Categoría',
        tags: ['escudo', 'categoria'],
        uploadedByName: currentUserName,
        onProgress: () => {},
      });
      setCatImageUrl(asset.downloadUrl);
      showToast('Escudo / imagen cargado correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
    } finally {
      setUploadingCrest(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = catName.trim();
    const targetDiscId = catDisciplineId || allDisciplines[0]?.id || '';
    const code =
      catCode.trim().toUpperCase() ||
      cleanName
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 7)
        .toUpperCase();

    const check = validateCategoryDraft({
      editingId: editingCatId,
      disciplineId: targetDiscId,
      name: cleanName,
      code,
      minAge: Number(catMinAge),
      maxAge: Number(catMaxAge),
      capacity: Number(catCapacity),
      monthlyFeeARS: Number(catFee),
      existingCategories: allCategories,
    });
    if (!check.valid) {
      setCatFormError(check.errors.join(' '));
      return;
    }
    setCatFormError('');

    const validStaff = catTechnicalStaff
      .filter((m) => (m.fullName || '').trim().length > 0)
      .map((m) => ({
        ...m,
        fullName: m.fullName.trim(),
        role:
          m.role && m.role !== '__custom__' && m.role.trim()
            ? m.role.trim()
            : 'Profesor',
        notes: m.notes?.trim() || undefined,
      }));
    const finalStaff: CategoryStaffAssignment[] =
      catStaffMode === 'single'
        ? validStaff.length > 0
          ? [{ ...(validStaff.find((s) => s.isPrimary) || validStaff[0]), isPrimary: true }]
          : []
        : validStaff.map((s, idx) => ({
            ...s,
            isPrimary: validStaff.some((x) => x.isPrimary) ? Boolean(s.isPrimary) : idx === 0,
          }));
    const legacyStaff = deriveLegacyCoachFields(
      finalStaff,
      editingCatId ? 'A designar' : catCoach.trim() || currentUserName,
      editingCatId ? 'A designar' : 'PF Institucional'
    );

    if (editingCatId) {
      const existing = allCategories.find((c) => c.id === editingCatId);
      upsertCategory(
        {
          ...(existing || {
            id: editingCatId,
            enrolledOffset: 0,
            waitlist: [],
            updatedAtISO: new Date().toISOString(),
          }),
          id: editingCatId,
          institutionId: activeInstitution.id,
          disciplineId: catDisciplineId || allDisciplines[0]?.id || '',
          name: cleanName,
          code,
          birthYear: catBirthYear.trim() || undefined,
          division: catDivision.trim() || undefined,
          ageRangeLabel: catAgeRangeLabel.trim() || `${catMinAge} - ${catMaxAge} años`,
          teamGroup: catTeamGroup.trim() || undefined,
          level: catLevel,
          gender: catGender,
          minAge: Number(catMinAge) || 6,
          maxAge: Number(catMaxAge) || 40,
          headCoach: legacyStaff.headCoach,
          fitnessCoach: legacyStaff.fitnessCoach,
          assistantCoach: legacyStaff.assistantCoach,
          staffAssignmentMode: finalStaff.length > 1 ? 'team' : catStaffMode,
          technicalStaff: finalStaff,
          venue: catVenue.trim() || 'Sede Principal',
          days: catDays.length > 0 ? catDays : ['Lun', 'Mié'],
          timeRange: catTime.trim() || '18:00 - 19:30',
          capacity: Math.max(1, Number(catCapacity) || 20),
          monthlyFeeARS: Math.max(0, Number(catFee) || 0),
          status: catStatus,
          archiveStatus: catArchiveStatus,
          color: catColor,
          imageUrl: catImageUrl.trim() || undefined,
          description: catDescription.trim() || undefined,
          objectives: catObjectives.trim(),
          updatedAtISO: new Date().toISOString(),
        },
        currentUserName,
        'editada'
      );
      if (catMedia.length > 0) {
        saveEntityMedia(editingCatId, catMedia);
        setCrossModuleRevision((r) => r + 1);
      }
      logAudit('Edición Categoría', 'categorias', `Categoría actualizada: ${cleanName}`);
      showToast(`Categoría "${cleanName}" actualizada en Biblioteca, Training Lab y Planificación.`);
      setCatModalOpen(false);
      return;
    }

    const newId = `cat_${Date.now()}`;
    const newCat: CategoryDivisionRecord = {
      id: newId,
      institutionId: activeInstitution.id,
      disciplineId: catDisciplineId || allDisciplines[0]?.id || '',
      name: cleanName,
      code,
      birthYear: catBirthYear.trim() || undefined,
      division: catDivision.trim() || undefined,
      ageRangeLabel: catAgeRangeLabel.trim() || `${catMinAge} - ${catMaxAge} años`,
      teamGroup: catTeamGroup.trim() || undefined,
      level: catLevel,
      gender: catGender,
      minAge: Number(catMinAge) || 6,
      maxAge: Number(catMaxAge) || 40,
      headCoach: legacyStaff.headCoach,
      fitnessCoach: legacyStaff.fitnessCoach,
      assistantCoach: legacyStaff.assistantCoach,
      staffAssignmentMode: finalStaff.length > 1 ? 'team' : catStaffMode,
      technicalStaff: finalStaff,
      venue: catVenue.trim() || 'Sede Principal',
      days: catDays.length > 0 ? catDays : ['Lun', 'Mié'],
      timeRange: catTime.trim() || '18:00 - 19:30',
      capacity: Math.max(1, Number(catCapacity) || 25),
      enrolledOffset: 0,
      monthlyFeeARS: Math.max(0, Number(catFee) || 30000),
      status: catStatus,
      archiveStatus: catArchiveStatus,
      color: catColor,
      imageUrl: catImageUrl.trim() || undefined,
      description: catDescription.trim() || undefined,
      objectives:
        catObjectives.trim() || 'Desarrollo técnico-táctico y seguimiento físico del grupo.',
      waitlist: [],
      createdAtISO: new Date().toISOString(),
      updatedAtISO: new Date().toISOString(),
    };

    upsertCategory(newCat, currentUserName, 'creada');
    setSelectedCategoryId(newId);

    if (catMedia.length > 0) {
      saveEntityMedia(newId, catMedia);
      setCrossModuleRevision((r) => r + 1);
    }

    await createModuleItem({
      moduleId: 'categorias',
      areaId: 'area_personas',
      title: cleanName,
      subtitle: `${catLevel} · ${newCat.days.join('/')} ${newCat.timeRange} · ${newCat.venue}`,
      category: cleanName,
      status: catStatus,
      metricValue: `Cupo ${newCat.capacity}`,
      mediaAttachments: catMedia,
    });

    showToast(`Categoría "${cleanName}" creada y publicada automáticamente en los 4 módulos.`);
    setCatModalOpen(false);
  };

  const handleDuplicateCategory = (cat: CategoryDivisionRecord) => {
    const copy = duplicateCategory(cat.id, currentUserName);
    if (copy) {
      setSelectedCategoryId(copy.id);
      showToast(`Categoría duplicada: ${copy.name}.`);
    }
  };

  const openProtectionDialog = (cat: CategoryDivisionRecord, intent: 'archive' | 'delete') => {
    const otherActive = activeCategories.find((c) => c.id !== cat.id);
    setProtectionReassignTargetId(otherActive?.id || '');
    setProtectionModal({ category: cat, intent });
  };

  const handleExecuteProtection = (mode: 'keep_archived' | 'reassign' | 'delete_only') => {
    if (!protectionModal) return;
    const { category, intent } = protectionModal;

    if (intent === 'archive') {
      const res = archiveCategorySafely(
        category.id,
        mode === 'reassign' && protectionReassignTargetId ? 'reassign' : 'keep_archived',
        protectionReassignTargetId || undefined,
        currentUserName
      );
      logAudit('Archivo Categoría', 'categorias', `Categoría archivada (${mode}): ${category.name}`);
      showToast(
        mode === 'reassign'
          ? `"${category.name}" archivada y contenidos reasignados (${res.exercisesUpdated} ej, ${res.workoutsUpdated} ent, ${res.plansUpdated} plan).`
          : `"${category.name}" archivada. Sus ejercicios, entrenamientos y planes históricos permanecen protegidos.`
      );
    } else {
      deleteCategorySafely(
        category.id,
        mode === 'reassign' && protectionReassignTargetId ? protectionReassignTargetId : undefined
      );
      logAudit('Baja Categoría', 'categorias', `Categoría eliminada (${mode}): ${category.name}`);
      showToast(`Categoría "${category.name}" eliminada sin borrar el historial deportivo.`);
    }
    setProtectionModal(null);
  };

  // Internal groups
  const handleAddInternalGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory || !newGroupName.trim()) return;
    const nextGroup: CategoryGroup = {
      id: `grp_${Date.now()}`,
      name: newGroupName.trim(),
      coach: newGroupCoach.trim() || selectedCategory.headCoach,
      schedule: newGroupSchedule.trim() || selectedCategory.timeRange,
      color: newGroupColor,
    };
    const next = [...(selectedCategory.groups || []), nextGroup];
    updateCategoryGroups(selectedCategory.id, next, currentUserName);
    setNewGroupName('');
    setNewGroupCoach('');
    setNewGroupSchedule('');
    showToast(`Grupo interno "${nextGroup.name}" agregado a ${selectedCategory.name}.`);
  };

  const handleRemoveInternalGroup = (groupId: string) => {
    if (!selectedCategory) return;
    const next = (selectedCategory.groups || []).filter((g) => g.id !== groupId);
    updateCategoryGroups(selectedCategory.id, next, currentUserName);
  };

  const handleToggleCategoryArea = (areaId: string) => {
    if (!selectedCategory) return;
    const currentEnabled =
      selectedCategory.enabledAreaIds && selectedCategory.enabledAreaIds.length > 0
        ? selectedCategory.enabledAreaIds
        : selectedCategoryAreas.map((a) => a.id);
    const exists = currentEnabled.includes(areaId);
    const next = exists
      ? currentEnabled.filter((id) => id !== areaId)
      : [...currentEnabled, areaId];
    updateCategoryEnabledAreas(selectedCategory.id, next, currentUserName);
    showToast(`Áreas de ${selectedCategory.name} actualizadas.`);
  };

  // Training Areas Tab handlers
  const handleSaveCustomArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaName.trim()) return;
    const existing = editingAreaId ? allAreas.find((a) => a.id === editingAreaId) : null;
    const id = existing?.id || `${activeInstitution.id}_area_custom_${Date.now()}`;
    const record: TrainingAreaRecord = {
      id,
      institutionId: activeInstitution.id,
      sportId: areaSportId || null,
      categoryId: areaCategoryId || null,
      name: areaName.trim(),
      code:
        areaCode.trim().toUpperCase() ||
        areaName
          .trim()
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 5)
          .toUpperCase(),
      iconKey: existing?.iconKey || 'activity',
      color: areaColor,
      description: areaDescription.trim() || 'Área personalizada de entrenamiento.',
      isDefault: existing?.isDefault || false,
      order: existing?.order || allAreas.length + 1,
      subareas: existing?.subareas || [],
      active: true,
      createdAtISO: existing?.createdAtISO || new Date().toISOString(),
      updatedAtISO: new Date().toISOString(),
    };
    upsertTrainingArea(record);
    setAreaFormOpen(false);
    setEditingAreaId(null);
    setAreaName('');
    setAreaCode('');
    setAreaDescription('');
    showToast(`Área "${record.name}" sincronizada con Biblioteca, Training Lab y Planificación.`);
  };

  const handleAddSubarea = (areaId: string) => {
    const label = (subareaDraftByAreaId[areaId] || '').trim();
    if (!label) return;
    const area = allAreas.find((a) => a.id === areaId);
    if (!area) return;
    upsertSubarea(areaId, {
      id: `sub_${Date.now()}`,
      areaId,
      name: label,
      code: label.replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase(),
      color: area.color,
      isCustom: true,
      order: area.subareas.length + 1,
    });
    setSubareaDraftByAreaId((prev) => ({ ...prev, [areaId]: '' }));
    showToast(`Subárea "${label}" agregada a ${area.name}.`);
  };

  // Assign real person to selected category
  const handleAssignPersonToCategory = async () => {
    if (!selectedCategory || !assignPersonId) return;
    await updateModuleItem(assignPersonId, { category: selectedCategory.name });
    setAssignPersonId('');
    showToast(`Integrante vinculado a ${selectedCategory.name}.`);
  };

  // Inline Inspector Cuerpo Técnico Management
  const handleQuickAddCategoryStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) return;
    const finalName = quickStaffName.trim();
    if (!finalName) return;
    const finalRole =
      quickStaffRole === '__custom__'
        ? quickStaffCustomRole.trim() || 'Profesor'
        : quickStaffRole;
    const existingStaff = getCategoryTechnicalStaff(selectedCategory);
    const matchedCandidate = quickStaffPersonId
      ? institutionalStaffOptions.find((o) => o.id === quickStaffPersonId)
      : institutionalStaffOptions.find(
          (o) => o.fullName.toLowerCase() === finalName.toLowerCase()
        );
    const newEntry: CategoryStaffAssignment = {
      id: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      personId: matchedCandidate?.id,
      fullName: finalName,
      role: finalRole,
      isPrimary: existingStaff.length === 0,
      phone: matchedCandidate?.phone,
      notes: quickStaffNotes.trim() || undefined,
    };
    const nextStaff = [...existingStaff, newEntry];
    const legacy = deriveLegacyCoachFields(nextStaff);
    upsertCategory(
      {
        ...selectedCategory,
        staffAssignmentMode: nextStaff.length > 1 ? 'team' : 'single',
        technicalStaff: nextStaff,
        headCoach: legacy.headCoach,
        fitnessCoach: legacy.fitnessCoach,
        assistantCoach: legacy.assistantCoach,
        updatedAtISO: new Date().toISOString(),
      },
      currentUserName,
      'editada'
    );
    setQuickStaffName('');
    setQuickStaffPersonId('');
    setQuickStaffNotes('');
    setQuickStaffCustomRole('');
    showToast(`${finalName} (${finalRole}) asignado a ${selectedCategory.name}.`);
  };

  const handleQuickRemoveCategoryStaff = (memberId: string) => {
    if (!selectedCategory) return;
    const remaining = getCategoryTechnicalStaff(selectedCategory).filter(
      (m) => m.id !== memberId
    );
    if (remaining.length > 0 && !remaining.some((m) => m.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    const legacy = deriveLegacyCoachFields(remaining, 'A designar', 'A designar');
    upsertCategory(
      {
        ...selectedCategory,
        staffAssignmentMode: remaining.length > 1 ? 'team' : 'single',
        technicalStaff: remaining,
        headCoach: legacy.headCoach,
        fitnessCoach: legacy.fitnessCoach,
        assistantCoach: legacy.assistantCoach,
        updatedAtISO: new Date().toISOString(),
      },
      currentUserName,
      'editada'
    );
    showToast(`Integrante quitado del cuerpo técnico de ${selectedCategory.name}.`);
  };

  const handleQuickSetPrimaryStaff = (memberId: string) => {
    if (!selectedCategory) return;
    const updated = getCategoryTechnicalStaff(selectedCategory).map((m) => ({
      ...m,
      isPrimary: m.id === memberId,
    }));
    const legacy = deriveLegacyCoachFields(updated);
    upsertCategory(
      {
        ...selectedCategory,
        technicalStaff: updated,
        headCoach: legacy.headCoach,
        fitnessCoach: legacy.fitnessCoach,
        assistantCoach: legacy.assistantCoach,
        updatedAtISO: new Date().toISOString(),
      },
      currentUserName,
      'editada'
    );
    showToast(`Responsable principal actualizado en ${selectedCategory.name}.`);
  };

  // Add media directly inside Inspector
  const handleSaveCategoryMedia = () => {
    if (!selectedCategory || catMediaDraft.length === 0) return;
    const merged = [...selectedCategoryMedia, ...catMediaDraft];
    saveEntityMedia(selectedCategory.id, merged);
    setCatMediaDraft([]);
    setCrossModuleRevision((r) => r + 1);
    showToast(`Archivos multimedia guardados en ${selectedCategory.name}.`);
  };

  // Waitlist actions
  const handleAddWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory || !wlName.trim()) return;
    upsertCategory(
      {
        ...selectedCategory,
        waitlist: [
          ...selectedCategory.waitlist,
          {
            id: `wl_${Date.now()}`,
            fullName: wlName.trim(),
            phone: wlPhone.trim() || 'Sin teléfono',
            age: Number(wlAge) || 16,
            requestedAtISO: new Date().toISOString(),
          },
        ],
      },
      currentUserName,
      'editada'
    );
    setWlName('');
    setWlPhone('');
    showToast(`${wlName.trim()} añadido a lista de espera.`);
  };

  const handlePromoteFromWaitlist = async (
    cat: CategoryDivisionRecord,
    applicantId: string
  ) => {
    const app = cat.waitlist.find((w) => w.id === applicantId);
    if (!app) return;

    await createModuleItem({
      moduleId: 'personas',
      areaId: 'area_personas',
      title: `${app.fullName} — ${cat.name}`,
      subtitle: `Ingresado desde Lista de Espera · Tel: ${app.phone} · ${app.age} años`,
      category: cat.name,
      status: 'Habilitado',
      metricValue: `${currency} ${cat.monthlyFeeARS.toLocaleString('es-AR')}`,
    });

    upsertCategory(
      {
        ...cat,
        waitlist: cat.waitlist.filter((w) => w.id !== applicantId),
      },
      currentUserName,
      'editada'
    );

    addNotification({
      title: `Vacante confirmada en ${cat.name}`,
      body: `${app.fullName} pasó de lista de espera a integrante habilitado en el Padrón 360°.`,
      level: 'info',
      category: 'Sistema',
      moduleId: 'personas',
      source: 'Disciplinas y Categorías',
    });
    showToast(`${app.fullName} promovido al padrón de ${cat.name}.`);
  };

  // Batch Promotion between categories
  const promoSourceRoster = useMemo(
    () =>
      rosterPeople.filter(
        (p) => (p.category || '').toLowerCase() === promoFromCat.toLowerCase()
      ),
    [rosterPeople, promoFromCat]
  );

  const handleExecutePromotion = async () => {
    if (!promoToCat || promoSelectedIds.length === 0) return;
    const movedPeople = rosterPeople.filter((p) => promoSelectedIds.includes(p.id));
    await Promise.all(
      promoSelectedIds.map((id) => updateModuleItem(id, { category: promoToCat }))
    );

    const names = movedPeople.map((p) => p.title.split('—')[0].trim());
    addPromotion({
      id: `prom_${Date.now()}`,
      fromCategory: promoFromCat || 'Sin origen',
      toCategory: promoToCat,
      count: movedPeople.length,
      names,
      actor: currentUserName,
      createdAtISO: new Date().toISOString(),
    });

    addNotification({
      title: `Ascenso de Categoría: ${movedPeople.length} integrante(s)`,
      body: `Movidos de "${promoFromCat}" a "${promoToCat}": ${names.join(', ')}.`,
      level: 'info',
      category: 'Sistema',
      moduleId: 'categorias',
      source: 'Disciplinas y Categorías',
    });
    logAudit(
      'Promoción de Categoría',
      'categorias',
      `${movedPeople.length} personas promovidas de ${promoFromCat} a ${promoToCat}.`
    );
    setPromoSelectedIds([]);
    showToast(`${movedPeople.length} integrante(s) promovidos a ${promoToCat}.`);
  };

  // Surface styling tokens
  const cardSurface = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 outline-none'
    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 outline-none';

  const statusTone = (status: CategoryStatus) => {
    if (status === 'Abierta') {
      return isDark
        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
        : 'text-emerald-700 bg-emerald-50 border-emerald-200';
    }
    if (status === 'Cupo Completo') {
      return isDark
        ? 'text-amber-300 bg-amber-500/10 border-amber-500/30'
        : 'text-amber-700 bg-amber-50 border-amber-200';
    }
    if (status === 'En Pretemporada') {
      return isDark
        ? 'text-sky-300 bg-sky-500/10 border-sky-500/30'
        : 'text-sky-700 bg-sky-50 border-sky-200';
    }
    return isDark
      ? 'text-rose-400 bg-rose-500/10 border-rose-500/30'
      : 'text-rose-700 bg-rose-50 border-rose-200';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-4">
        <div className="space-y-1">
          <p className="text-xs font-mono text-rose-500 font-semibold">
            FUENTE CENTRAL DE CATEGORÍAS Y ÁREAS · {activeInstitution.crestInitials}
          </p>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2.5 tracking-tight">
            <Layers className="w-6 h-6 text-rose-500" />
            <span>Categorías por Disciplina</span>
            <HelpInfoButton helpId="categorias" label="Categorías por Disciplina" size="sm" />
          </h1>
          <p className={`text-xs ${mutedText}`}>
            Toda categoría y área creada aquí se sincroniza automáticamente en Biblioteca de Ejercicios, Training Lab y Planificación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {integrityReport.issues.length > 0 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('integridad')}
                className="px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Auditoría ({integrityReport.issues.length})</span>
              </button>
              <HelpInfoButton helpId="categorias.tab_integridad" label="Auditoría de integridad" size="xs" />
            </div>
          )}

          {reconciliationItems.length > 0 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const init: Record<string, { sportId: string; categoryId: string; areaId?: string }> = {};
                  reconciliationItems.forEach((it) => {
                    init[it.entityId] = {
                      sportId: it.suggestedSportId || allDisciplines[0]?.id || '',
                      categoryId: it.suggestedCategoryId || activeCategories[0]?.id || '',
                    };
                  });
                  setReconcileAssigns(init);
                  setReconcileModalOpen(true);
                }}
                className="px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Reconciliar ({reconciliationItems.length})</span>
              </button>
              <HelpInfoButton helpId="categorias.btn_reconciliar" label="Reconciliar registros" size="xs" />
            </div>
          )}

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                exportCategoriesCSV(
                  activeCategories,
                  allDisciplines,
                  moduleItems,
                  activeInstitution.id,
                  activeInstitution.name
                )
              }
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${cardSurface}`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
            <HelpInfoButton helpId="categorias.btn_csv" label="Exportar CSV" size="xs" />
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => window.print()}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${cardSurface}`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
            <HelpInfoButton helpId="categorias.btn_imprimir" label="Imprimir estructura" size="xs" />
          </div>

          <BulkImportButton
            moduleId="categorias"
            alternateModuleIds={['categorias', 'disciplinas', 'grupos']}
            variant="light"
          />

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={openCreateDiscipline}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${cardSurface}`}
            >
              <FolderKanban className="w-3.5 h-3.5 text-sky-500" />
              <span>Nueva Disciplina</span>
            </button>
            <HelpInfoButton helpId="categorias.btn_nueva_disciplina" label="Nueva Disciplina" size="xs" />
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => openCreateCategory()}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ CREAR NUEVA CATEGORÍA</span>
            </button>
            <HelpInfoButton helpId="categorias.btn_nueva_categoria" label="Crear Nueva Categoría" size="xs" />
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <NeonKpiCard
          label="Disciplinas Activas"
          value={kpis.activeDisciplines}
          secondaryValue={`${kpis.totalCategories} activas${kpis.archivedCount > 0 ? ` · ${kpis.archivedCount} arch.` : ''}`}
          subtitle="Estructura deportiva institucional"
          accentColor="#C83246"
          visualKey="disciplinas"
          indexSeed={0}
          icon={<Layers className="w-4 h-4" />}
          helpId="categorias.kpi_disciplinas"
        />

        <NeonKpiCard
          label="Ocupación de Cupos"
          value={`${kpis.occupancyPct}%`}
          secondaryValue={`${kpis.totalEnrolled}/${kpis.totalCapacity} plazas`}
          subtitle="Disponibilidad total de categorías"
          accentColor="#2E8B6D"
          visualKey="ocupacion plazas"
          indexSeed={1}
          icon={<Users className="w-4 h-4" />}
          helpId="categorias.kpi_ocupacion"
        />

        <NeonKpiCard
          label="Áreas de Entrenamiento"
          value={areas.length}
          secondaryValue={`${areas.reduce((s, a) => s + a.subareas.length, 0)} subáreas`}
          subtitle="Bloques técnicos y físicos vinculados"
          accentColor="#3B7DDD"
          visualKey="entrenamiento campo"
          indexSeed={2}
          icon={<Dumbbell className="w-4 h-4" />}
          helpId="categorias.kpi_areas"
        />

        <NeonKpiCard
          label="Arancel Mensual Proyectado"
          value={`${currency} ${kpis.projectedMonthlyARS.toLocaleString('es-AR')}`}
          subtitle="Facturación base por categorías activas"
          subtitleAccent
          accentColor="#C68A32"
          visualKey="cuota finanzas"
          indexSeed={3}
          icon={<FolderKanban className="w-4 h-4" />}
          helpId="categorias.kpi_arancel"
        />
      </div>

      {/* Tabs Navigation */}
      <div className={`p-1.5 rounded-2xl border flex flex-wrap items-center gap-1 ${cardSurface}`}>
        {[
          { id: 'estructura', label: 'Disciplinas & Categorías', icon: Layers, helpId: 'categorias.tab_estructura' },
          { id: 'areas', label: 'Áreas de Entrenamiento', icon: Settings2, helpId: 'categorias.tab_areas' },
          { id: 'grilla', label: 'Grilla Horaria Semanal', icon: CalendarDays, helpId: 'categorias.tab_grilla' },
          { id: 'promociones', label: 'Ascensos & Lista de Espera', icon: ArrowRightLeft, helpId: 'categorias.tab_promociones' },
          { id: 'analitica', label: 'Analítica & Aranceles', icon: BarChart3, helpId: 'categorias.tab_analitica' },
          {
            id: 'integridad',
            label:
              integrityReport.issues.length > 0
                ? `Integridad & Respaldo (${integrityReport.issues.length})`
                : 'Integridad & Respaldo',
            icon: CheckCircle2,
            helpId: 'categorias.tab_integridad',
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <div key={t.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(t.id as CategoriesTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white font-semibold shadow-sm'
                    : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
              <HelpInfoButton helpId={t.helpId} label={t.label} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: DISCIPLINAS & CATEGORÍAS */}
      {activeTab === 'estructura' && (
        <div className="space-y-4">
          <CrimsonSectionBanner
            title="Disciplinas Deportivas"
            subtitle="Seleccioná la disciplina que deseas gestionar o filtrar"
            icon={<Layers className="h-4 w-4" />}
            helpId="categorias.tab_estructura"
          />
          {/* Disciplines Horizontal Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            {allDisciplines.map((d, dIdx) => {
              const count = activeCategories.filter((c) => c.disciplineId === d.id).length;
              const isSelected = selectedDisciplineId === d.id;
              const media = getEntityMedia(d.id);
              const visual = resolveSportCardVisual(d.name, d.color, dIdx);
              return (
                <NeonArenaCard
                  key={d.id}
                  compact
                  eyebrow={`${d.code} · ${d.modality}`}
                  title={d.name}
                  subtitle={`${d.coordinator} · ${d.mainVenue}`}
                  accentColor={visual.accentHex}
                  imageUrl={d.imageUrl || visual.imageUrl}
                  selected={isSelected}
                  onClick={() =>
                    setSelectedDisciplineId((prev) => (prev === d.id ? 'Todas' : d.id))
                  }
                  topRightSlot={
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreateCategory(d.id);
                        }}
                        title={`Nueva categoría en ${d.name}`}
                        className="p-1.5 rounded-lg border border-white/20 bg-black/55 text-rose-400 hover:bg-black/80 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditDiscipline(d);
                        }}
                        title="Editar Disciplina"
                        className="p-1.5 rounded-lg border border-white/20 bg-black/55 text-white hover:bg-black/80 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  }
                  metrics={[
                    { label: 'Categorías', value: count, highlight: true },
                    {
                      label: 'Arancel Base',
                      value: `${currency} ${d.defaultMonthlyFeeARS.toLocaleString('es-AR')}`,
                    },
                  ]}
                  footerSlot={
                    media.length > 0 ? (
                      <div className="px-3 py-2 border-t border-[var(--sp-border)]">
                        <MediaAttachmentGallery attachments={media} compact />
                      </div>
                    ) : undefined
                  }
                />
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center gap-2.5 text-xs ${cardSurface}`}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar categoría, camada, código, DT, cancha..."
                className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputSurface}`}
              />
            </div>

            <select
              value={selectedDisciplineId}
              onChange={(e) => setSelectedDisciplineId(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs ${inputSurface}`}
            >
              <option value="Todas">Todas las disciplinas</option>
              {allDisciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}
              className={`px-3 py-2 rounded-xl border text-xs ${inputSurface}`}
            >
              <option value="Todos">Todos los niveles</option>
              {CATEGORY_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className={`px-3 py-2 rounded-xl border text-xs ${inputSurface}`}
            >
              <option value="Todas">Todos los estados</option>
              {CATEGORY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={archiveFilter}
              onChange={(e) => setArchiveFilter(e.target.value as typeof archiveFilter)}
              className={`px-3 py-2 rounded-xl border text-xs ${inputSurface}`}
            >
              <option value="active">Activas ({activeCategories.length})</option>
              <option value="archived">Archivadas ({kpis.archivedCount})</option>
              <option value="all">Todas ({allCategories.length})</option>
            </select>
          </div>

          {/* Master-Detail Split */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Categories List */}
            <div className="xl:col-span-7 space-y-2.5 text-xs">
              {filteredCategories.length === 0 ? (
                <div className={`p-10 rounded-2xl border text-center space-y-2 ${cardSurface}`}>
                  <p className="font-semibold text-sm">Sin categorías para los filtros actuales</p>
                  <p className={mutedText}>Creá una nueva categoría o cambiá el filtro de estado.</p>
                  <button
                    type="button"
                    onClick={() => openCreateCategory()}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                  >
                    + Crear Nueva Categoría
                  </button>
                </div>
              ) : (
                filteredCategories.map((cat) => {
                  const disc = allDisciplines.find((d) => d.id === cat.disciplineId);
                  const metrics = metricsByCategoryId.get(cat.id);
                  const enrolled = metrics?.athletesCount ?? getRosterCountForCategory(
                    cat.name,
                    cat.enrolledOffset,
                    moduleItems,
                    activeInstitution.id
                  );
                  const pct = Math.min(100, Math.round((enrolled / Math.max(1, cat.capacity)) * 100));
                  const isSel = selectedCategoryId === cat.id;
                  const isArch = getEffectiveArchiveStatus(cat) === 'archived';
                  const accent = cat.color || disc?.color || '#C83246';
                  const resolvedExCount = resolveExercisesForTarget({
                    target: {
                      kind: 'institutional_category',
                      categoryId: cat.id,
                      sportId: cat.disciplineId,
                    },
                    exercises: sharedExercises,
                    disciplines: allDisciplines,
                    categories: allCategories,
                    areas: allAreas,
                  }).compatibleExercises.length;

                  return (
                    <div
                      key={cat.id}
                      onClick={() => {
                        if (isSel) {
                          openCategoryExercisesWindow(cat);
                        } else {
                          setSelectedCategoryId(cat.id);
                        }
                      }}
                      style={{ '--neon-accent': accent } as React.CSSProperties}
                      className={`group sp-neon-card p-4 cursor-pointer space-y-2.5 ${
                        isSel ? 'ring-2 ring-rose-500/80' : ''
                      } ${isArch ? 'opacity-80' : ''}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          {cat.imageUrl ? (
                            <img
                              src={cat.imageUrl}
                              alt={cat.name}
                              className="w-10 h-10 rounded-xl object-cover border border-white/[0.08] shrink-0"
                            />
                          ) : (
                            <div
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-extrabold text-white shrink-0"
                              style={{ backgroundColor: accent }}
                            >
                              {cat.code.slice(0, 4)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className={`flex flex-wrap items-center gap-1.5 text-[11px] ${mutedText}`}>
                              <span className="font-mono font-semibold" style={{ color: accent }}>
                                {cat.code}
                              </span>
                              <span>·</span>
                              <span>{disc?.name || 'Disciplina'}</span>
                              {cat.birthYear && (
                                <>
                                  <span>·</span>
                                  <span>Camada {cat.birthYear}</span>
                                </>
                              )}
                              {cat.division && (
                                <>
                                  <span>·</span>
                                  <span>{cat.division}</span>
                                </>
                              )}
                              <span>·</span>
                              <span>
                                {cat.ageRangeLabel || `${cat.minAge}-${cat.maxAge} años`} ({cat.gender})
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <h3 className="font-display font-bold text-base leading-snug break-words">{cat.name}</h3>
                              {cat.isFavorite && (
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isArch && (
                            <span className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-amber-400 text-[11px] font-semibold">
                              Archivada
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded border text-[11px] font-medium whitespace-nowrap ${statusTone(
                              cat.status
                            )}`}
                          >
                            {cat.status}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                        <span className={`flex items-start gap-1.5 ${mutedText}`}>
                          <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                          <span className="leading-snug break-words">
                            {cat.days.join('/')} · {cat.timeRange}
                          </span>
                        </span>
                        <span className={`flex items-start gap-1.5 ${mutedText}`}>
                          <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span className="leading-snug break-words">{cat.venue}</span>
                        </span>
                        <span className={`flex items-start gap-1.5 ${mutedText}`}>
                          <Users className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                          <span className="leading-snug break-words">
                            {formatCategoryStaffSummary(cat)}
                          </span>
                        </span>
                      </div>

                      {/* Real Live Cross-Module Counters + Direct Full-Window Entry */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
                        <div className={`flex flex-wrap items-center gap-3 ${mutedText}`}>
                          <span>
                            <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{resolvedExCount}</strong> ejercicios
                          </span>
                          <span>·</span>
                          <span>
                            <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{metrics?.workoutsCount ?? 0}</strong> entrenamientos
                          </span>
                          <span>·</span>
                          <span>
                            <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{metrics?.plansCount ?? 0}</strong> planificaciones
                          </span>
                          <span>·</span>
                          <span>
                            <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{metrics?.areasCount ?? 0}</strong> áreas
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCategoryId(cat.id);
                              openCategoryExercisesWindow(cat);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Ver Ejercicios ({resolvedExCount})</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <span className="font-mono font-semibold tabular-nums text-emerald-500">
                            {currency} {cat.monthlyFeeARS.toLocaleString('es-AR')}/mes
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={mutedText}>
                            Ocupación: <strong className="font-mono tabular-nums">{enrolled}/{cat.capacity}</strong>
                            {cat.waitlist.length > 0 && (
                              <span className="ml-2 text-amber-500 font-mono">
                                (+{cat.waitlist.length} en espera)
                              </span>
                            )}
                          </span>
                          {cat.groups && cat.groups.length > 0 && (
                            <span className={mutedText}>{cat.groups.length} grupo(s) internos</span>
                          )}
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              pct >= 95 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Category 360° Inspector */}
            <div className="xl:col-span-5 text-xs">
              {selectedCategory ? (
                <div className={`p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {selectedCategory.imageUrl ? (
                        <img
                          src={selectedCategory.imageUrl}
                          alt={selectedCategory.name}
                          className="w-12 h-12 rounded-xl object-cover border border-white/[0.08] shrink-0"
                        />
                      ) : (
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center text-sm font-extrabold text-white shrink-0"
                          style={{ backgroundColor: selectedCategory.color || selectedDiscipline?.color || '#C83246' }}
                        >
                          {selectedCategory.code.slice(0, 4)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] text-rose-500 font-semibold">
                          {selectedCategory.code} · {selectedDiscipline?.name || 'Disciplina'}
                        </p>
                        <h2 className="text-lg font-display font-bold truncate">
                          {selectedCategory.name}
                        </h2>
                        <p className={mutedText}>
                          {formatCategoryStaffSummary(selectedCategory)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditCategory(selectedCategory)}
                        title="Editar Categoría"
                        className="p-2 rounded-lg border border-slate-200 dark:border-white/[0.10] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateCategory(selectedCategory)}
                        title="Duplicar Categoría"
                        className="p-2 rounded-lg border border-slate-200 dark:border-white/[0.10] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {getEffectiveArchiveStatus(selectedCategory) === 'archived' ? (
                        <button
                          type="button"
                          onClick={() => {
                            reactivateCategory(selectedCategory.id, currentUserName);
                            showToast(`Categoría "${selectedCategory.name}" reactivada.`);
                          }}
                          title="Reactivar Categoría"
                          className="p-2 rounded-lg border border-emerald-500/40 text-emerald-500 cursor-pointer"
                        >
                          <ArchiveRestore className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openProtectionDialog(selectedCategory, 'archive')}
                          title="Archivar Categoría (Protege Contenidos)"
                          className="p-2 rounded-lg border border-amber-500/40 text-amber-400 cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openProtectionDialog(selectedCategory, 'delete')}
                        title="Eliminar / Reasignar Categoría"
                        className="p-2 rounded-lg border border-slate-200 dark:border-white/[0.10] text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Cross-Module Direct Navigation */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => openCategoryExercisesWindow(selectedCategory)}
                      className={`p-2.5 rounded-xl border text-left hover:border-rose-500 transition-colors cursor-pointer ${subSurface}`}
                    >
                      <div className="flex items-center justify-between">
                        <Dumbbell className="w-3.5 h-3.5 text-rose-500" />
                        <span className="font-mono font-bold text-sm tabular-nums">
                          {
                            resolveExercisesForTarget({
                              target: {
                                kind: 'institutional_category',
                                categoryId: selectedCategory.id,
                                sportId: selectedCategory.disciplineId,
                              },
                              exercises: sharedExercises,
                              disciplines: allDisciplines,
                              categories: allCategories,
                              areas: allAreas,
                            }).compatibleExercises.length
                          }
                        </span>
                      </div>
                      <p className="mt-1 font-semibold leading-snug">Ejercicios Completos</p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigateWithContext({
                          targetModuleId: 'entrenamientos',
                          sportId: selectedCategory.disciplineId,
                          categoryId: selectedCategory.id,
                          action: 'open_category',
                        })
                      }
                      className={`p-2.5 rounded-xl border text-left hover:border-rose-500 transition-colors cursor-pointer ${subSurface}`}
                    >
                      <div className="flex items-center justify-between">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-mono font-bold text-sm">
                          {selectedCategoryMetrics?.workoutsCount ?? 0}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold leading-snug">Training Lab</p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigateWithContext({
                          targetModuleId: 'planificaciones',
                          sportId: selectedCategory.disciplineId,
                          categoryId: selectedCategory.id,
                          action: 'open_category',
                        })
                      }
                      className={`p-2.5 rounded-xl border text-left hover:border-rose-500 transition-colors cursor-pointer ${subSurface}`}
                    >
                      <div className="flex items-center justify-between">
                        <Calendar className="w-3.5 h-3.5 text-sky-400" />
                        <span className="font-mono font-bold text-sm">
                          {selectedCategoryMetrics?.plansCount ?? 0}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold leading-snug">Planificación</p>
                    </button>
                  </div>

                  {/* Quick QR & Roster Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: selectedCategory.code,
                          type: 'attendance',
                          institutionId: activeInstitution.id,
                          targetId: selectedCategory.id,
                          title: selectedCategory.name,
                          subtitle: `${activeInstitution.name} · Check-in & Inscripción Categoría`,
                          metadata: {
                            Disciplina: selectedDiscipline?.name || 'General',
                            Horario: `${selectedCategory.days.join('/')} ${selectedCategory.timeRange}`,
                            Espacio: selectedCategory.venue,
                            'Cuerpo Técnico': formatCategoryStaffFullText(selectedCategory) || selectedCategory.headCoach,
                            Arancel: `${currency} ${selectedCategory.monthlyFeeARS.toLocaleString('es-AR')}`,
                          },
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR Categoría</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('personas')}
                      className={`px-3 py-1.5 rounded-xl border font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${subSurface}`}
                    >
                      <Users className="w-3.5 h-3.5 text-sky-500" />
                      <span>Ver en Plantel</span>
                    </button>
                  </div>

                  {/* Inspector Sub-tabs */}
                  <div className={`p-1 rounded-xl border flex flex-wrap gap-1 ${subSurface}`}>
                    {[
                      { id: 'resumen', label: 'Resumen & Padrón' },
                      { id: 'contenidos', label: 'Contenidos' },
                      { id: 'grupos', label: `Grupos (${selectedCategory.groups?.length || 0})` },
                      { id: 'areas', label: `Áreas (${selectedCategoryAreas.length})` },
                      { id: 'historial', label: 'Historial' },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setInspectorSection(st.id as typeof inspectorSection)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          inspectorSection === st.id
                            ? 'bg-rose-600 text-white'
                            : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {inspectorSection === 'resumen' && (
                    <div className="space-y-3">
                      <div className={`p-3 rounded-xl border space-y-1 ${subSurface}`}>
                        <p className="font-semibold">Lineamiento Metodológico &amp; Objetivos</p>
                        {selectedCategory.description && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">{selectedCategory.description}</p>
                        )}
                        <p className={mutedText}>{selectedCategory.objectives}</p>
                      </div>

                      {/* Profesor / Cuerpo Técnico Asignado */}
                      {(() => {
                        const assignedStaff = getCategoryTechnicalStaff(selectedCategory);
                        return (
                          <div className={`p-3 rounded-xl border space-y-2.5 ${subSurface}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                <span>
                                  {assignedStaff.length <= 1
                                    ? 'Profesor / Responsable'
                                    : `Cuerpo Técnico (${assignedStaff.length})`}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => openEditCategory(selectedCategory)}
                                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer whitespace-nowrap"
                              >
                                Configurar en modal
                              </button>
                            </div>

                            {assignedStaff.length === 0 ? (
                              <p className={mutedText}>
                                Sin profesor o cuerpo técnico asignado todavía. Agregá uno o varios integrantes abajo.
                              </p>
                            ) : (
                              <div className="space-y-1.5">
                                {assignedStaff.map((member) => (
                                  <div
                                    key={member.id}
                                    className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 ${cardSurface}`}
                                  >
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-semibold truncate">{member.fullName}</span>
                                        <span className="text-[11px] text-rose-500 font-medium">
                                          · {member.role}
                                        </span>
                                        {member.isPrimary && (
                                          <span className="text-[10px] text-amber-500 font-semibold">
                                            · Principal
                                          </span>
                                        )}
                                      </div>
                                      {(member.notes || member.phone) && (
                                        <p className={`text-[10px] truncate ${mutedText}`}>
                                          {[member.notes, member.phone].filter(Boolean).join(' · ')}
                                        </p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {!member.isPrimary && assignedStaff.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickSetPrimaryStaff(member.id)}
                                          title="Marcar como responsable principal"
                                          className={`p-1 rounded hover:text-amber-400 cursor-pointer ${mutedText}`}
                                        >
                                          <Star className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleQuickRemoveCategoryStaff(member.id)}
                                        title="Quitar del cuerpo técnico"
                                        className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            <form
                              onSubmit={handleQuickAddCategoryStaff}
                              className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/[0.08]"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <select
                                  value={quickStaffRole}
                                  onChange={(e) => setQuickStaffRole(e.target.value)}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                                >
                                  {CATEGORY_STAFF_ROLES.map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                  <option value="__custom__">+ Otro rol personalizado...</option>
                                </select>

                                {institutionalStaffOptions.length > 0 ? (
                                  <select
                                    value={quickStaffPersonId}
                                    onChange={(e) => {
                                      const pid = e.target.value;
                                      setQuickStaffPersonId(pid);
                                      const found = institutionalStaffOptions.find((o) => o.id === pid);
                                      if (found) {
                                        setQuickStaffName(found.fullName);
                                        if (quickStaffRole === 'Profesor' && found.suggestedRole) {
                                          setQuickStaffRole(found.suggestedRole);
                                        }
                                      }
                                    }}
                                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                                  >
                                    <option value="">Elegir del staff del club (o escribir)...</option>
                                    {institutionalStaffOptions.map((st) => (
                                      <option key={st.id} value={st.id}>
                                        {st.fullName} ({st.suggestedRole})
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    value={quickStaffNotes}
                                    onChange={(e) => setQuickStaffNotes(e.target.value)}
                                    placeholder="Función / Nota (opcional)"
                                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                                  />
                                )}
                              </div>

                              {quickStaffRole === '__custom__' && (
                                <input
                                  type="text"
                                  value={quickStaffCustomRole}
                                  onChange={(e) => setQuickStaffCustomRole(e.target.value)}
                                  placeholder="Especificar rol (ej: Coach Mental, Osteópata, Scout...)"
                                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                                />
                              )}

                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={quickStaffName}
                                  onChange={(e) => {
                                    setQuickStaffName(e.target.value);
                                    if (quickStaffPersonId) setQuickStaffPersonId('');
                                  }}
                                  placeholder="Nombre y apellido del profesor / integrante"
                                  className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                                />
                                <button
                                  type="submit"
                                  disabled={!quickStaffName.trim()}
                                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                  <span>Asignar</span>
                                </button>
                              </div>
                            </form>
                          </div>
                        );
                      })()}

                      {/* Linked People from Roster */}
                      <div className={`p-3 rounded-xl border space-y-2.5 ${subSurface}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">
                            Integrantes del Padrón ({linkedPeopleForSelected.length})
                          </span>
                          <span className={`font-mono text-[11px] ${mutedText}`}>
                            + {selectedCategory.enrolledOffset} base
                          </span>
                        </div>

                        <div className="flex gap-1.5">
                          <select
                            value={assignPersonId}
                            onChange={(e) => setAssignPersonId(e.target.value)}
                            className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                          >
                            <option value="">Vincular integrante desde Padrón...</option>
                            {rosterPeople
                              .filter(
                                (p) =>
                                  (p.category || '').toLowerCase() !==
                                  selectedCategory.name.toLowerCase()
                              )
                              .map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title.split('—')[0].trim()} ({p.category || 'Sin categoría'})
                                </option>
                              ))}
                          </select>
                          <button
                            type="button"
                            disabled={!assignPersonId}
                            onClick={() => void handleAssignPersonToCategory()}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            Asignar
                          </button>
                        </div>

                        {linkedPeopleForSelected.length > 0 && (
                          <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                            {linkedPeopleForSelected.map((p) => (
                              <div
                                key={p.id}
                                className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${cardSurface}`}
                              >
                                <span className="truncate font-medium">
                                  {p.title.split('—')[0].trim()}
                                </span>
                                <span className="font-mono text-[10px] text-emerald-500">
                                  {p.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Multimedia Upload & Gallery */}
                      <div className="space-y-2">
                        <MediaAttachmentUploader
                          compact
                          isDark={isDark}
                          label="Importar Foto, Video o GIF de la Categoría"
                          attachments={catMediaDraft}
                          onChange={setCatMediaDraft}
                        />
                        {catMediaDraft.length > 0 && (
                          <button
                            type="button"
                            onClick={handleSaveCategoryMedia}
                            className="w-full py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
                          >
                            Guardar Archivos en Categoría ({catMediaDraft.length})
                          </button>
                        )}
                        {selectedCategoryMedia.length > 0 && (
                          <MediaAttachmentGallery attachments={selectedCategoryMedia} compact />
                        )}
                      </div>

                      {/* Waitlist */}
                      <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
                        <span className="font-semibold block">
                          Lista de Espera ({selectedCategory.waitlist.length})
                        </span>
                        {selectedCategory.waitlist.map((wl) => (
                          <div
                            key={wl.id}
                            className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${cardSurface}`}
                          >
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{wl.fullName}</p>
                              <p className={`text-[10px] ${mutedText}`}>
                                {wl.age} años · {wl.phone}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handlePromoteFromWaitlist(selectedCategory, wl.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Alta en Padrón
                            </button>
                          </div>
                        ))}

                        <form onSubmit={handleAddWaitlist} className="grid grid-cols-1 sm:grid-cols-4 gap-1.5">
                          <input
                            type="text"
                            value={wlName}
                            onChange={(e) => setWlName(e.target.value)}
                            placeholder="Nombre interesado"
                            className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                          />
                          <input
                            type="text"
                            value={wlPhone}
                            onChange={(e) => setWlPhone(e.target.value)}
                            placeholder="Teléfono"
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                          />
                          <button
                            type="submit"
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                          >
                            + Espera
                          </button>
                        </form>
                      </div>
                    </div>
                  )}

                  {inspectorSection === 'contenidos' && (
                    <div className="space-y-3">
                      <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold">
                            Ejercicios Vinculados ({selectedCategoryLinkedContents.exercises.length})
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openCategoryExercisesWindow(selectedCategory)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Ver Ejercicios Completos
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigateWithContext({
                                  targetModuleId: 'ejercicios',
                                  sportId: selectedCategory.disciplineId,
                                  categoryId: selectedCategory.id,
                                  action: 'create_exercise',
                                })
                              }
                              className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                            >
                              + Crear ejercicio
                            </button>
                          </div>
                        </div>
                        {selectedCategoryLinkedContents.exercises.length === 0 ? (
                          <p className={mutedText}>
                            Aún no hay ejercicios vinculados manualmente; usá &quot;Ver Ejercicios Completos&quot; para explorar todos los ejercicios compatibles y vincularlos.
                          </p>
                        ) : (
                          <div className="space-y-1 max-h-36 overflow-y-auto">
                            {selectedCategoryLinkedContents.exercises.slice(0, 8).map((ex) => (
                              <button
                                key={ex.id}
                                type="button"
                                onClick={() =>
                                  navigateWithContext({
                                    targetModuleId: 'ejercicios',
                                    sportId: selectedCategory.disciplineId,
                                    categoryId: selectedCategory.id,
                                    exerciseId: ex.id,
                                  })
                                }
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg border flex items-center justify-between hover:border-rose-500 cursor-pointer ${cardSurface}`}
                              >
                                <span className="truncate font-medium">{ex.name}</span>
                                <span className="text-[10px] text-rose-500 font-mono">{ex.blockType}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">
                            Entrenamientos Lab ({selectedCategoryLinkedContents.workouts.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              navigateWithContext({
                                targetModuleId: 'entrenamientos',
                                sportId: selectedCategory.disciplineId,
                                categoryId: selectedCategory.id,
                                action: 'create_workout',
                              })
                            }
                            className="text-[11px] font-semibold text-emerald-400 hover:underline cursor-pointer"
                          >
                            + Nuevo en Lab
                          </button>
                        </div>
                        {selectedCategoryLinkedContents.workouts.length === 0 ? (
                          <p className={mutedText}>Sin entrenamientos registrados para esta categoría.</p>
                        ) : (
                          <div className="space-y-1 max-h-36 overflow-y-auto">
                            {selectedCategoryLinkedContents.workouts.slice(0, 8).map((w) => (
                              <button
                                key={w.id}
                                type="button"
                                onClick={() =>
                                  navigateWithContext({
                                    targetModuleId: 'entrenamientos',
                                    sportId: selectedCategory.disciplineId,
                                    categoryId: selectedCategory.id,
                                    workoutId: w.id,
                                    action: 'open_workout',
                                  })
                                }
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg border flex items-center justify-between hover:border-rose-500 cursor-pointer ${cardSurface}`}
                              >
                                <span className="truncate font-medium">{w.title}</span>
                                <span className="text-[10px] font-mono text-emerald-400">{w.status}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">
                            Planificaciones ({selectedCategoryLinkedContents.plans.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              navigateWithContext({
                                targetModuleId: 'planificaciones',
                                sportId: selectedCategory.disciplineId,
                                categoryId: selectedCategory.id,
                                action: 'create_plan',
                              })
                            }
                            className="text-[11px] font-semibold text-sky-400 hover:underline cursor-pointer"
                          >
                            + Nueva planificación
                          </button>
                        </div>
                        {selectedCategoryLinkedContents.plans.length === 0 ? (
                          <p className={mutedText}>Sin planificaciones asignadas todavía.</p>
                        ) : (
                          <div className="space-y-1 max-h-36 overflow-y-auto">
                            {selectedCategoryLinkedContents.plans.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() =>
                                  navigateWithContext({
                                    targetModuleId: 'planificaciones',
                                    sportId: selectedCategory.disciplineId,
                                    categoryId: selectedCategory.id,
                                    planId: p.id,
                                    action: 'open_plan',
                                  })
                                }
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg border flex items-center justify-between hover:border-rose-500 cursor-pointer ${cardSurface}`}
                              >
                                <span className="truncate font-medium">{p.name}</span>
                                <span className="text-[10px] font-mono text-sky-400">{p.status}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {inspectorSection === 'grupos' && (
                    <div className={`p-3 rounded-xl border space-y-3 ${subSurface}`}>
                      <p className="font-semibold">Grupos Internos / Sub-planteles</p>
                      {(selectedCategory.groups || []).length === 0 ? (
                        <p className={mutedText}>Sin subgrupos configurados (ej: Titulares, Proyección, Turno Tarde).</p>
                      ) : (
                        <div className="space-y-1.5">
                          {(selectedCategory.groups || []).map((grp) => (
                            <div
                              key={grp.id}
                              className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${cardSurface}`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: grp.color || '#C83246' }}
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold truncate">{grp.name}</p>
                                  <p className={`text-[10px] ${mutedText}`}>
                                    {grp.coach || selectedCategory.headCoach} · {grp.schedule || selectedCategory.timeRange}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveInternalGroup(grp.id)}
                                className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                                title="Quitar grupo"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <form onSubmit={handleAddInternalGroup} className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                            placeholder="Nombre grupo (ej: Grupo A)"
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                          />
                          <input
                            type="text"
                            list="category-group-staff-list"
                            value={newGroupCoach}
                            onChange={(e) => setNewGroupCoach(e.target.value)}
                            placeholder="Entrenador / Profesor responsable"
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                          />
                          <datalist id="category-group-staff-list">
                            {getCategoryTechnicalStaff(selectedCategory).map((m) => (
                              <option key={m.id} value={m.fullName}>
                                {m.role}
                              </option>
                            ))}
                            {institutionalStaffOptions.map((st) => (
                              <option key={st.id} value={st.fullName}>
                                {st.suggestedRole}
                              </option>
                            ))}
                          </datalist>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newGroupSchedule}
                            onChange={(e) => setNewGroupSchedule(e.target.value)}
                            placeholder="Horario (ej: 18:00 - 19:30)"
                            className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                          />
                          <select
                            value={newGroupColor}
                            onChange={(e) => setNewGroupColor(e.target.value)}
                            className={`px-2 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                          >
                            <option value="#C83246">Carmesí</option>
                            <option value="#3B7DDD">Azul</option>
                            <option value="#2E8B6D">Verde</option>
                            <option value="#C68A32">Ámbar</option>
                          </select>
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            + Grupo
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {inspectorSection === 'areas' && (
                    <div className={`p-3 rounded-xl border space-y-2.5 ${subSurface}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">Áreas Activas para {selectedCategory.name}</p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('areas')}
                          className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                        >
                          Gestionar Áreas
                        </button>
                      </div>
                      <div className="space-y-1.5 max-h-64 overflow-y-auto">
                        {areas
                          .filter(
                            (a) =>
                              (!a.sportId || a.sportId === selectedCategory.disciplineId) &&
                              (!a.categoryId || a.categoryId === selectedCategory.id)
                          )
                          .map((area) => {
                            const active = selectedCategoryAreas.some((sa) => sa.id === area.id);
                            return (
                              <label
                                key={area.id}
                                className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer ${cardSurface}`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={active}
                                    onChange={() => handleToggleCategoryArea(area.id)}
                                    className="accent-rose-600"
                                  />
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: area.color }}
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold truncate">{area.name}</p>
                                    <p className={`text-[10px] truncate ${mutedText}`}>
                                      {area.subareas.length} subáreas · {area.code}
                                    </p>
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {inspectorSection === 'historial' && (
                    <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
                      <p className="font-semibold flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-rose-500" />
                        Trazabilidad de Cambios ({(selectedCategory.history || []).length})
                      </p>
                      {(selectedCategory.history || []).length === 0 ? (
                        <p className={mutedText}>Sin eventos registrados todavía.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-60 overflow-y-auto">
                          {(selectedCategory.history || []).map((h) => (
                            <div key={h.id} className={`p-2 rounded-lg border ${cardSurface}`}>
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-bold uppercase text-rose-500">{h.action}</span>
                                <span className={`font-mono ${mutedText}`}>{h.createdAtISO.slice(0, 10)}</span>
                              </div>
                              <p className="mt-0.5 text-[11px]">{h.summary}</p>
                              <p className={`text-[10px] ${mutedText}`}>Por: {h.actor}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className={`p-8 rounded-2xl border text-center ${cardSurface} ${mutedText}`}>
                  Seleccioná una categoría para inspeccionar su estructura 360°, grupos, áreas y contenidos vinculados.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ÁREAS DE ENTRENAMIENTO & SUBÁREAS */}
      {activeTab === 'areas' && (
        <div className="space-y-4 text-xs">
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
            <div>
              <h3 className="text-sm font-display font-bold">Áreas y Subáreas de Entrenamiento Personalizables</h3>
              <p className={mutedText}>
                Toda área o subárea creada aquí queda disponible inmediatamente en Biblioteca, Training Lab y Planificación.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingAreaId(null);
                setAreaName('');
                setAreaCode('');
                setAreaSportId('');
                setAreaCategoryId('');
                setAreaColor('#3B7DDD');
                setAreaDescription('');
                setAreaFormOpen((v) => !v);
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Área de Entrenamiento</span>
            </button>
          </div>

          {areaFormOpen && (
            <form onSubmit={handleSaveCustomArea} className={`p-4 rounded-2xl border space-y-3 ${cardSurface}`}>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedText}`}>Nombre del Área *</label>
                  <input
                    type="text"
                    required
                    value={areaName}
                    onChange={(e) => setAreaName(e.target.value)}
                    placeholder="Ej: Neurociencia / Visión"
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedText}`}>Código</label>
                  <input
                    type="text"
                    value={areaCode}
                    onChange={(e) => setAreaCode(e.target.value)}
                    placeholder="NEURO"
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedText}`}>Disciplina (opcional)</label>
                  <select
                    value={areaSportId}
                    onChange={(e) => setAreaSportId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  >
                    <option value="">Todas las disciplinas</option>
                    {allDisciplines.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block mb-1 ${mutedText}`}>Categoría específica (opcional)</label>
                  <select
                    value={areaCategoryId}
                    onChange={(e) => setAreaCategoryId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  >
                    <option value="">Todas las categorías</option>
                    {activeCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <input
                  type="text"
                  value={areaDescription}
                  onChange={(e) => setAreaDescription(e.target.value)}
                  placeholder="Descripción del área y enfoque metodológico..."
                  className={`sm:col-span-2 px-3 py-2 rounded-xl border ${inputSurface}`}
                />
                <div className="flex items-center gap-2 justify-end">
                  <div className="flex items-center gap-1">
                    {CATEGORY_COLOR_SWATCHES.slice(0, 6).map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => setAreaColor(sw)}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                          areaColor === sw ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: sw }}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {editingAreaId ? 'Actualizar Área' : 'Guardar Área'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <CrimsonSectionBanner
            title="Áreas y Subáreas de Entrenamiento"
            subtitle="Configurá áreas metodológicas y accedé directo a sus ejercicios completos."
            icon={<Settings2 className="h-4 w-4" />}
            helpId="categorias.tab_areas"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {allAreas.map((area, aIdx) => {
              const scopeLabel = area.categoryId
                ? allCategories.find((c) => c.id === area.categoryId)?.name || 'Categoría'
                : area.sportId
                ? allDisciplines.find((d) => d.id === area.sportId)?.name || 'Disciplina'
                : 'Global Institucional';
              const visual = resolveSportCardVisual(area.name, area.color, aIdx);
              return (
                <div
                  key={area.id}
                  style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                  className="group sp-neon-card p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: visual.accentHex }}
                      />
                      <div className="min-w-0">
                        <h4 className="font-display font-bold text-sm leading-snug break-words">{area.name}</h4>
                        <p className={`text-[10px] ${mutedText}`}>
                          {area.code} · {scopeLabel}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAreaId(area.id);
                          setAreaName(area.name);
                          setAreaCode(area.code);
                          setAreaSportId(area.sportId || '');
                          setAreaCategoryId(area.categoryId || '');
                          setAreaColor(area.color);
                          setAreaDescription(area.description);
                          setAreaFormOpen(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.10] cursor-pointer"
                        title="Editar área"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      {!area.isDefault && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteTrainingArea(area.id);
                            showToast(`Área "${area.name}" eliminada.`);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.10] text-rose-400 cursor-pointer"
                          title="Eliminar área personalizada"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className={mutedText}>{area.description}</p>

                  {/* Subareas */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Subáreas ({area.subareas.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => openAreaExercisesWindow(area)}
                        className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Ver Ejercicios Completos →
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {area.subareas.map((sub) => (
                        <span
                          key={sub.id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] ${subSurface}`}
                        >
                          <button
                            type="button"
                            onClick={() => openAreaExercisesWindow(area, sub.id)}
                            className="hover:text-rose-500 cursor-pointer font-medium"
                            title="Abrir ejercicios completos de esta subárea"
                          >
                            {sub.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSubarea(area.id, sub.id)}
                            className="text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Quitar subárea"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={subareaDraftByAreaId[area.id] || ''}
                        onChange={(e) =>
                          setSubareaDraftByAreaId((prev) => ({ ...prev, [area.id]: e.target.value }))
                        }
                        placeholder="+ Nueva subárea..."
                        className={`flex-1 px-2.5 py-1 rounded-lg border text-[11px] ${inputSurface}`}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSubarea(area.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Agregar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: GRILLA HORARIA SEMANAL */}
      {activeTab === 'grilla' && (
        <div className="space-y-4 text-xs">
          <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
            <div>
              <h3 className="text-sm font-display font-semibold">Matriz Semanal de Entrenamientos &amp; Espacios</h3>
              <p className={mutedText}>Distribución visual de categorías activas por día y cancha/sala.</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={venueFilter}
                onChange={(e) => setVenueFilter(e.target.value)}
                className={`px-3 py-1.5 rounded-xl border text-xs ${inputSurface}`}
              >
                <option value="Todos">Todos los espacios</option>
                {allVenues.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
            {WEEK_DAYS_SHORT.map((day) => {
              const slots = activeCategories.filter(
                (c) =>
                  c.days.includes(day) &&
                  (venueFilter === 'Todos' || c.venue === venueFilter)
              );
              return (
                <div key={day} className={`rounded-2xl border p-3 space-y-2.5 ${cardSurface}`}>
                  <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-2">
                    <span className="font-display font-bold text-sm">{day}</span>
                    <span className="font-mono text-[11px] text-rose-500 tabular-nums">
                      {slots.length}
                    </span>
                  </div>

                  {slots.length === 0 ? (
                    <p className={`py-4 text-center text-[11px] ${mutedText}`}>Sin bloques</p>
                  ) : (
                    <div className="space-y-2">
                      {slots.map((cat) => (
                        <button
                          key={`${day}_${cat.id}`}
                          type="button"
                          onClick={() => {
                            setSelectedCategoryId(cat.id);
                            setActiveTab('estructura');
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border space-y-1 cursor-pointer hover:border-rose-500 transition-colors ${subSurface}`}
                        >
                          <p className="font-mono text-[10px] text-rose-500 font-semibold tabular-nums">
                            {cat.timeRange}
                          </p>
                          <p className="font-semibold leading-tight">{cat.name}</p>
                          <p className={`text-[10px] truncate ${mutedText}`}>{cat.venue}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: ASCENSOS, PASES & LISTA DE ESPERA */}
      {activeTab === 'promociones' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className={`lg:col-span-7 p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
            <div>
              <h3 className="text-sm font-display font-semibold flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-rose-500" />
                <span>Promoción de Categoría / Pase de División</span>
              </h3>
              <p className={mutedText}>
                Seleccioná deportistas del padrón real y movelos a su nueva categoría en un paso.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría Origen</label>
                <select
                  value={promoFromCat}
                  onChange={(e) => {
                    setPromoFromCat(e.target.value);
                    setPromoSelectedIds([]);
                  }}
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                >
                  {activeCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría Destino</label>
                <select
                  value={promoToCat}
                  onChange={(e) => setPromoToCat(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                >
                  {activeCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-2 max-h-64 overflow-y-auto ${subSurface}`}>
              {promoSourceRoster.length === 0 ? (
                <p className={`py-4 text-center ${mutedText}`}>
                  No hay integrantes del padrón vinculados actualmente a "{promoFromCat}".
                </p>
              ) : (
                promoSourceRoster.map((p) => {
                  const checked = promoSelectedIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${cardSurface}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setPromoSelectedIds((prev) =>
                              checked ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                            )
                          }
                          className="accent-rose-600"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{p.title.split('—')[0].trim()}</p>
                          <p className={`text-[10px] truncate ${mutedText}`}>{p.subtitle}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-emerald-500">{p.status}</span>
                    </label>
                  );
                })
              )}
            </div>

            <button
              type="button"
              disabled={promoSelectedIds.length === 0 || promoFromCat === promoToCat}
              onClick={() => void handleExecutePromotion()}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-semibold cursor-pointer transition-colors"
            >
              Promover {promoSelectedIds.length} Integrante(s) a {promoToCat}
            </button>
          </div>

          <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
            <h3 className="text-sm font-display font-semibold">Historial de Ascensos &amp; Pases</h3>
            {promotions.length === 0 ? (
              <p className={mutedText}>Sin movimientos registrados aún.</p>
            ) : (
              <div className="space-y-2.5">
                {promotions.map((pr) => (
                  <div key={pr.id} className={`p-3 rounded-xl border space-y-1 ${subSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-rose-500">
                        {pr.fromCategory} → {pr.toCategory}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums">
                        {pr.createdAtISO.slice(0, 10)}
                      </span>
                    </div>
                    <p className={mutedText}>
                      {pr.count} promovido(s): {pr.names.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
              <h4 className="font-semibold">Cola Global de Lista de Espera</h4>
              {activeCategories.flatMap((cat) =>
                cat.waitlist.map((w) => (
                  <div
                    key={w.id}
                    className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${subSurface}`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{w.fullName}</p>
                      <p className={`text-[10px] ${mutedText}`}>
                        {cat.name} · {w.age} años
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handlePromoteFromWaitlist(cat, w.id)}
                      className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer"
                    >
                      Aprobar Ingreso
                    </button>
                  </div>
                ))
              )}
              {kpis.totalWaitlist === 0 && (
                <p className={mutedText}>No hay solicitudes pendientes en lista de espera.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ANALÍTICA & ARANCELES */}
      {activeTab === 'analitica' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className={`p-5 rounded-2xl border space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-display font-semibold">Inscritos Reales vs. Cupo Máximo por Categoría</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occupancyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121722',
                      borderColor: '#C83246',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="inscritos" name="Inscritos" fill="#C83246" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cupo" name="Cupo" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-display font-semibold">
              Proyección Mensual por Disciplina (Miles {currency})
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121722',
                      borderColor: '#2E8B6D',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="ingresosK"
                    name={`Miles ${currency}`}
                    fill="#2E8B6D"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: INTEGRIDAD, RESPALDO & PASE DE TEMPORADA */}
      {activeTab === 'integridad' && (
        <div className="space-y-5 text-xs">
          {/* Auditoría de Integridad Cross-Módulo */}
          <div className={`p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-bold text-rose-500">
                  DIAGNÓSTICO CROSS-MÓDULO · CERO ERRORES
                </p>
                <h3 className="text-base font-display font-bold">
                  Auditoría de Integridad &amp; Autocorrección de Sincronización
                </h3>
                <p className={mutedText}>
                  Verifica en tiempo real referencias huérfanas, nombres desfasados, vínculos Training Lab ↔ Planificación, rangos de edad, áreas habilitadas y fechas inválidas.
                </p>
              </div>
              {integrityReport.autoFixableCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const res = repairTaxonomyIntegrity(currentUserName);
                    setCrossModuleRevision((r) => r + 1);
                    logAudit('Reparación Integridad', 'categorias', res.summary);
                    showToast(res.summary);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Reparar Todo Automáticamente ({integrityReport.autoFixableCount})</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`p-3 rounded-xl border ${subSurface}`}>
                <p className={mutedText}>Entidades Analizadas</p>
                <p className="mt-1 text-xl font-mono font-bold tabular-nums">
                  {integrityReport.totalEntitiesScanned}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${subSurface}`}>
                <p className={mutedText}>Errores Críticos</p>
                <p
                  className={`mt-1 text-xl font-mono font-bold tabular-nums ${
                    integrityReport.criticalCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {integrityReport.criticalCount}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${subSurface}`}>
                <p className={mutedText}>Advertencias</p>
                <p
                  className={`mt-1 text-xl font-mono font-bold tabular-nums ${
                    integrityReport.warningCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {integrityReport.warningCount}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${subSurface}`}>
                <p className={mutedText}>Auto-reparables</p>
                <p className="mt-1 text-xl font-mono font-bold tabular-nums text-sky-400">
                  {integrityReport.autoFixableCount}
                </p>
              </div>
            </div>

            {integrityReport.issues.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.06] p-4 flex items-center gap-3 text-emerald-400">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">Ecosistema 100% íntegro — 0 errores detectados</p>
                  <p className="text-[11px] opacity-85">
                    Todas las categorías, disciplinas, áreas, ejercicios, entrenamientos y planificaciones comparten identificadores maestros válidos.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {integrityReport.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${subSurface}`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`font-mono font-bold uppercase ${
                            issue.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
                          }`}
                        >
                          {issue.severity === 'critical' ? 'Crítico' : 'Advertencia'}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-sky-400">{issue.moduleLabel}</span>
                        <span>·</span>
                        <span className="font-bold truncate">{issue.entityTitle}</span>
                      </div>
                      <p className={mutedText}>{issue.description}</p>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      {issue.autoFixable ? 'Auto-reparable' : 'Revisión manual'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Respaldo JSON + Pase de Temporada */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Respaldo Seguro JSON */}
            <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-3 ${cardSurface}`}>
              <div>
                <h3 className="text-sm font-display font-bold flex items-center gap-2">
                  <Download className="w-4 h-4 text-sky-400" />
                  <span>Respaldo &amp; Restauración JSON Validada</span>
                </h3>
                <p className={`mt-1 ${mutedText}`}>
                  Exportá la estructura maestra (disciplinas, categorías, áreas y subáreas) o restaurá un archivo validando esquema e institución antes de aplicar.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportTaxonomyBackupJson(
                      activeInstitution.id,
                      activeInstitution.name,
                      registry.store
                    );
                    showToast('Respaldo JSON exportado correctamente.');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar Respaldo JSON
                </button>

                <label
                  className={`px-3.5 py-2 rounded-xl border font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${subSurface}`}
                >
                  <Upload className="w-3.5 h-3.5 text-rose-500" />
                  <span>Importar Respaldo JSON</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const raw = typeof reader.result === 'string' ? reader.result : '';
                        const parsed = parseAndValidateTaxonomyBackup(raw, activeInstitution.id);
                        if (!parsed.ok || !parsed.store || !parsed.summary) {
                          setBackupPreview(null);
                          setBackupError(parsed.error || 'Respaldo inválido.');
                          return;
                        }
                        setBackupError('');
                        setBackupPreview({
                          fileName: file.name,
                          store: parsed.store,
                          summary: parsed.summary,
                        });
                      };
                      reader.readAsText(file);
                    }}
                  />
                </label>
              </div>

              {backupError && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400">
                  {backupError}
                </div>
              )}

              {backupPreview && (
                <div className={`p-3.5 rounded-xl border border-emerald-500/40 space-y-2 ${subSurface}`}>
                  <p className="font-bold text-emerald-400">
                    Archivo válido: {backupPreview.fileName}
                  </p>
                  <p className={mutedText}>
                    {backupPreview.summary.disciplines} disciplinas · {backupPreview.summary.categories} categorías · {backupPreview.summary.areas} áreas listas para restaurar en {activeInstitution.name}.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!backupPreview.store) return;
                        replaceFullStore(backupPreview.store);
                        setBackupPreview(null);
                        setCrossModuleRevision((r) => r + 1);
                        logAudit('Restauración JSON', 'categorias', `Respaldo restaurado (${backupPreview.fileName})`);
                        showToast('Estructura restaurada y sincronizada en todos los módulos.');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer"
                    >
                      Confirmar Restauración
                    </button>
                    <button
                      type="button"
                      onClick={() => setBackupPreview(null)}
                      className={`px-3 py-1.5 rounded-lg border cursor-pointer ${cardSurface}`}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Asistente de Pase de Temporada */}
            <div className={`lg:col-span-7 p-5 rounded-2xl border space-y-3 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-display font-bold flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-rose-500" />
                    <span>Asistente de Pase de Temporada (Clonado Seguro)</span>
                  </h3>
                  <p className={mutedText}>
                    Genera nuevas cohortes anuales heredando staff, horarios, escudo, áreas y grupos sin colisiones de código ni pérdida de historial.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className={mutedText}>Temporada destino:</label>
                  <input
                    type="number"
                    min={2024}
                    max={2040}
                    value={seasonTargetYear}
                    onChange={(e) => setSeasonTargetYear(Number(e.target.value) || new Date().getFullYear() + 1)}
                    className={`w-24 px-2.5 py-1.5 rounded-xl border font-mono ${inputSurface}`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSeasonSelectedCatIds((prev) =>
                      prev.length === activeCategories.length
                        ? []
                        : activeCategories.map((c) => c.id)
                    )
                  }
                  className="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  {seasonSelectedCatIds.length === activeCategories.length
                    ? 'Deseleccionar todas'
                    : `Seleccionar todas (${activeCategories.length})`}
                </button>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={seasonArchiveSource}
                    onChange={(e) => setSeasonArchiveSource(e.target.checked)}
                    className="accent-rose-600"
                  />
                  <span>Archivar categorías origen (protegiendo sus contenidos históricos)</span>
                </label>
              </div>

              <div className={`p-3 rounded-xl border grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto ${subSurface}`}>
                {activeCategories.map((cat) => {
                  const checked = seasonSelectedCatIds.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`p-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer ${cardSurface}`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSeasonSelectedCatIds((prev) =>
                              checked ? prev.filter((id) => id !== cat.id) : [...prev, cat.id]
                            )
                          }
                          className="accent-rose-600"
                        />
                        <span className="font-semibold truncate">{cat.name}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {cat.code}
                      </span>
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={seasonSelectedCatIds.length === 0}
                onClick={() => {
                  const res = promoteSeasonCohort({
                    sourceCategoryIds: seasonSelectedCatIds,
                    targetSeasonYear: seasonTargetYear,
                    archiveSourceCategories: seasonArchiveSource,
                    actorName: currentUserName,
                  });
                  setSeasonSelectedCatIds([]);
                  logAudit(
                    'Pase de Temporada',
                    'categorias',
                    `${res.createdCount} categorías creadas para temporada ${seasonTargetYear} (${res.archivedCount} archivadas).`
                  );
                  showToast(
                    `Temporada ${seasonTargetYear}: ${res.createdCount} categoría(s) creadas y sincronizadas${
                      res.archivedCount > 0 ? ` (${res.archivedCount} archivadas de forma segura)` : ''
                    }.`
                  );
                }}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold cursor-pointer transition-colors"
              >
                Generar {seasonSelectedCatIds.length} Categoría(s) para Temporada {seasonTargetYear}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVA / EDITAR DISCIPLINA */}
      {discModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDiscModalOpen(false)}
        >
          <form
            onSubmit={handleSaveDiscipline}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/[0.12] p-6 space-y-4 text-xs shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">GESTIÓN CENTRALIZADA DE DISCIPLINAS</p>
                <h2 className="text-lg font-display font-bold">
                  {editingDiscId ? 'Editar Disciplina' : 'Nueva Disciplina Deportiva'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDiscModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {discFormError && (
              <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 font-medium">
                {discFormError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block mb-1 ${mutedText}`}>Nombre de Disciplina *</label>
                <input
                  type="text"
                  required
                  value={discName}
                  onChange={(e) => setDiscName(e.target.value)}
                  placeholder="Ej: Natación Competitiva / Fútbol"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Código Corto</label>
                <input
                  type="text"
                  value={discCode}
                  onChange={(e) => setDiscCode(e.target.value)}
                  placeholder="Ej: NAT"
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Coordinador General</label>
                <input
                  type="text"
                  value={discCoordinator}
                  onChange={(e) => setDiscCoordinator(e.target.value)}
                  placeholder="Nombre del coordinador"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Modalidad</label>
                <select
                  value={discModality}
                  onChange={(e) => setDiscModality(e.target.value as DisciplineModality)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {DISCIPLINE_MODALITIES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Esquema Adaptativo de Categorías</label>
                <select
                  value={discFieldMode}
                  onChange={(e) => setDiscFieldMode(e.target.value as DisciplineFieldSchemaMode)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {DISCIPLINE_FIELD_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Sede / Cancha Principal</label>
                <input
                  type="text"
                  value={discVenue}
                  onChange={(e) => setDiscVenue(e.target.value)}
                  placeholder="Ej: Piscina Olímpica"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Cuota Sugerida ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={discFee}
                  onChange={(e) => setDiscFee(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                <span className={mutedText}>Color identificador:</span>
                {CATEGORY_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setDiscColor(sw)}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      discColor === sw ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: sw }}
                  />
                ))}
              </div>
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Descripción / Alcance</label>
                <textarea
                  rows={2}
                  value={discDesc}
                  onChange={(e) => setDiscDesc(e.target.value)}
                  placeholder="Objetivos generales, categorías incluidas y equipamiento..."
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video o GIF para la Disciplina"
              attachments={discMedia}
              onChange={setDiscMedia}
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setDiscModalOpen(false)}
                className={`px-4 py-2 rounded-xl border cursor-pointer ${cardSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
              >
                {editingDiscId ? 'Guardar Disciplina' : 'Crear Disciplina'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: + CREAR NUEVA CATEGORÍA / EDITAR */}
      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCatModalOpen(false)}
        >
          <form
            onSubmit={handleSaveCategory}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/[0.12] p-6 space-y-4 text-xs shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">
                  SINCRONIZACIÓN AUTOMÁTICA EN BIBLIOTECA · TRAINING LAB · PLANIFICACIÓN
                </p>
                <h2 className="text-lg font-display font-bold">
                  {editingCatId ? 'Editar Categoría Deportiva' : '+ Crear Nueva Categoría'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {catFormError && (
              <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 font-medium">
                {catFormError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Nombre de la Categoría *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ej: 2018 / Sub 17 / Infantil B / Primera División"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Código Único</label>
                <input
                  type="text"
                  value={catCode}
                  onChange={(e) => setCatCode(e.target.value)}
                  placeholder="Ej: FUT-2018"
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Disciplina Deportiva *</label>
                <select
                  value={catDisciplineId}
                  onChange={(e) => {
                    const nextDiscId = e.target.value;
                    setCatDisciplineId(nextDiscId);
                    const found = allDisciplines.find((d) => d.id === nextDiscId);
                    if (found && !editingCatId) {
                      setCatColor(found.color || '#C83246');
                      if (found.mainVenue) setCatVenue(found.mainVenue);
                    }
                  }}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {allDisciplines.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Adaptive Fields by Discipline Schema Mode */}
              {(modalFieldMode === 'age_years' || modalFieldMode === 'open') && (
                <div>
                  <label className={`block mb-1 ${mutedText}`}>Año de Nacimiento / Camada</label>
                  <input
                    type="text"
                    value={catBirthYear}
                    onChange={(e) => setCatBirthYear(e.target.value)}
                    placeholder="Ej: 2018 o 2009-2010"
                    className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                  />
                </div>
              )}

              <div>
                <label className={`block mb-1 ${mutedText}`}>
                  {modalFieldMode === 'levels' ? 'Nivel / Banda' : 'División / Modalidad'}
                </label>
                <input
                  type="text"
                  value={catDivision}
                  onChange={(e) => setCatDivision(e.target.value)}
                  placeholder={modalFieldMode === 'levels' ? 'Ej: Nivel Avanzado / Turma A' : 'Ej: Sub-17 / Juveniles'}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Equipo o Grupo</label>
                <input
                  type="text"
                  value={catTeamGroup}
                  onChange={(e) => setCatTeamGroup(e.target.value)}
                  placeholder="Ej: Tira A / Plantel Superior"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Nivel Formativo</label>
                <select
                  value={catLevel}
                  onChange={(e) => setCatLevel(e.target.value as CategoryLevel)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {CATEGORY_LEVELS.map((lv) => (
                    <option key={lv} value={lv}>
                      {lv}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Rama / Género</label>
                <select
                  value={catGender}
                  onChange={(e) =>
                    setCatGender(e.target.value as CategoryDivisionRecord['gender'])
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="Mixto">Mixto</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Femenino">Femenino</option>
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Edad Mín / Máx (o Rango)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={3}
                    max={80}
                    value={catMinAge}
                    onChange={(e) => setCatMinAge(Number(e.target.value))}
                    className={`w-1/2 px-2.5 py-2 rounded-lg border font-mono ${inputSurface}`}
                  />
                  <input
                    type="number"
                    min={3}
                    max={90}
                    value={catMaxAge}
                    onChange={(e) => setCatMaxAge(Number(e.target.value))}
                    className={`w-1/2 px-2.5 py-2 rounded-lg border font-mono ${inputSurface}`}
                  />
                </div>
              </div>

              {/* Profesor Único o Cuerpo Técnico Completo */}
              <div className={`sm:col-span-3 p-3.5 rounded-xl border space-y-3 ${subSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="font-semibold block">
                      Profesor a Cargo / Cuerpo Técnico
                    </label>
                    <p className={`text-[11px] ${mutedText}`}>
                      Elegí un profesor único o armá un cuerpo técnico completo (DT, AT, PF, Auxiliar, Kinesiólogo, Médico, etc.).
                    </p>
                  </div>
                  <div className={`inline-flex p-1 rounded-lg border ${cardSurface}`}>
                    <button
                      type="button"
                      onClick={() => setCatStaffMode('single')}
                      className={`px-3 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        catStaffMode === 'single'
                          ? 'bg-rose-600 text-white'
                          : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                      }`}
                    >
                      Profesor a Cargo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCatStaffMode('team');
                        if (catTechnicalStaff.length === 0) {
                          addModalStaffMember('Director Técnico');
                        }
                      }}
                      className={`px-3 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        catStaffMode === 'team'
                          ? 'bg-rose-600 text-white'
                          : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                      }`}
                    >
                      Cuerpo Técnico ({catTechnicalStaff.filter((s) => s.fullName.trim()).length || catTechnicalStaff.length})
                    </button>
                  </div>
                </div>

                {catStaffMode === 'single' ? (
                  (() => {
                    const primaryMember =
                      catTechnicalStaff.find((s) => s.isPrimary) ||
                      catTechnicalStaff[0] || {
                        id: 'staff_single',
                        fullName: '',
                        role: 'Profesor',
                        isPrimary: true,
                      };
                    const isCustomRole =
                      Boolean(primaryMember.role) &&
                      !CATEGORY_STAFF_ROLES.includes(primaryMember.role);

                    const ensureAndPatchSingle = (patch: Partial<CategoryStaffAssignment>) => {
                      setCatTechnicalStaff((prev) => {
                        if (prev.length === 0) {
                          return [{ ...primaryMember, ...patch, isPrimary: true }];
                        }
                        const targetId = primaryMember.id;
                        return prev.map((m) =>
                          m.id === targetId ? { ...m, ...patch, isPrimary: true } : m
                        );
                      });
                    };

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <div className="sm:col-span-4">
                          <label className={`block mb-1 text-[11px] ${mutedText}`}>Rol / Función</label>
                          <select
                            value={isCustomRole ? '__custom__' : primaryMember.role || 'Profesor'}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                ensureAndPatchSingle({ role: '' });
                              } else {
                                ensureAndPatchSingle({ role: val });
                              }
                            }}
                            className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                          >
                            {CATEGORY_STAFF_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                            <option value="__custom__">Otro rol personalizado...</option>
                          </select>
                          {(isCustomRole || primaryMember.role === '') && (
                            <input
                              type="text"
                              value={primaryMember.role}
                              onChange={(e) => ensureAndPatchSingle({ role: e.target.value })}
                              placeholder="Ej: Instructor Titular"
                              className={`w-full mt-1.5 px-3 py-1.5 rounded-lg border ${inputSurface}`}
                            />
                          )}
                        </div>

                        <div className="sm:col-span-8">
                          <label className={`block mb-1 text-[11px] ${mutedText}`}>
                            Profesor / Responsable
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            {institutionalStaffOptions.length > 0 && (
                              <select
                                value={primaryMember.personId || ''}
                                onChange={(e) => {
                                  const pid = e.target.value;
                                  const found = institutionalStaffOptions.find((o) => o.id === pid);
                                  if (found) {
                                    ensureAndPatchSingle({
                                      personId: found.id,
                                      fullName: found.fullName,
                                      phone: found.phone,
                                    });
                                  } else {
                                    ensureAndPatchSingle({ personId: undefined });
                                  }
                                }}
                                className={`sm:w-52 px-2.5 py-2 rounded-lg border ${inputSurface}`}
                              >
                                <option value="">Elegir del Padrón...</option>
                                {institutionalStaffOptions.map((st) => (
                                  <option key={st.id} value={st.id}>
                                    {st.fullName} ({st.suggestedRole})
                                  </option>
                                ))}
                              </select>
                            )}
                            <input
                              type="text"
                              value={primaryMember.fullName}
                              onChange={(e) =>
                                ensureAndPatchSingle({
                                  fullName: e.target.value,
                                  personId: undefined,
                                })
                              }
                              placeholder="Nombre y apellido del profesor"
                              className={`flex-1 px-3 py-2 rounded-lg border ${inputSurface}`}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        'Director Técnico',
                        'Ayudante Técnico',
                        'Preparador Físico',
                        'Auxiliar',
                        'Kinesiólogo',
                        'Profesor',
                      ].map((presetRole) => (
                        <button
                          key={presetRole}
                          type="button"
                          onClick={() => addModalStaffMember(presetRole)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium hover:border-rose-500 cursor-pointer whitespace-nowrap ${cardSurface}`}
                        >
                          + {presetRole}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => addModalStaffMember('Médico')}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Otro integrante</span>
                      </button>
                    </div>

                    {catTechnicalStaff.length === 0 ? (
                      <p className={mutedText}>
                        Agregá los integrantes del cuerpo técnico usando los botones superiores.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {catTechnicalStaff.map((member) => {
                          const isCustom =
                            member.role === '__custom__' ||
                            (member.role !== '' && !CATEGORY_STAFF_ROLES.includes(member.role));
                          return (
                            <div
                              key={member.id}
                              className={`p-2.5 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-2 items-start ${cardSurface}`}
                            >
                              <div className="sm:col-span-4 space-y-1">
                                <select
                                  value={
                                    isCustom
                                      ? '__custom__'
                                      : member.role || 'Director Técnico'
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateModalStaffMember(member.id, {
                                      role: val === '__custom__' ? '__custom__' : val,
                                    });
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                                >
                                  {CATEGORY_STAFF_ROLES.map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                  <option value="__custom__">Otro rol personalizado...</option>
                                </select>
                                {isCustom && (
                                  <input
                                    type="text"
                                    value={member.role === '__custom__' ? '' : member.role}
                                    onChange={(e) =>
                                      updateModalStaffMember(member.id, {
                                        role: e.target.value || '__custom__',
                                      })
                                    }
                                    placeholder="Escribir rol (ej: Analista, Utilero)"
                                    className={`w-full px-2.5 py-1 rounded-lg border text-[11px] ${inputSurface}`}
                                  />
                                )}
                              </div>

                              <div className="sm:col-span-5 space-y-1">
                                <input
                                  type="text"
                                  value={member.fullName}
                                  onChange={(e) =>
                                    updateModalStaffMember(member.id, {
                                      fullName: e.target.value,
                                      personId: undefined,
                                    })
                                  }
                                  placeholder="Nombre y apellido *"
                                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                                />
                                {institutionalStaffOptions.length > 0 && (
                                  <select
                                    value={member.personId || ''}
                                    onChange={(e) => {
                                      const pid = e.target.value;
                                      const found = institutionalStaffOptions.find((o) => o.id === pid);
                                      if (found) {
                                        updateModalStaffMember(member.id, {
                                          personId: found.id,
                                          fullName: found.fullName,
                                          phone: found.phone,
                                        });
                                      }
                                    }}
                                    className={`w-full px-2 py-1 rounded-lg border text-[11px] ${inputSurface}`}
                                  >
                                    <option value="">O seleccionar del Padrón Staff...</option>
                                    {institutionalStaffOptions.map((st) => (
                                      <option key={st.id} value={st.id}>
                                        {st.fullName} ({st.suggestedRole})
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>

                              <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-1.5 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => setPrimaryModalStaffMember(member.id)}
                                  title="Marcar como responsable principal"
                                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                                    member.isPrimary
                                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-400'
                                      : `${mutedText} border-slate-200 dark:border-white/[0.10]`
                                  }`}
                                >
                                  <Star
                                    className={`w-3 h-3 ${member.isPrimary ? 'fill-amber-400 text-amber-400' : ''}`}
                                  />
                                  <span>{member.isPrimary ? 'Principal' : 'Titular'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeModalStaffMember(member.id)}
                                  title="Quitar integrante"
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.10] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Lugar de Entrenamiento</label>
                <input
                  type="text"
                  value={catVenue}
                  onChange={(e) => setCatVenue(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Horarios</label>
                <ClockTimeInput
                  value={catTime}
                  onChange={setCatTime}
                  isDark={isDark}
                  label="Horario de Categoría"
                  inputClassName={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Estado Operativo</label>
                <select
                  value={catStatus}
                  onChange={(e) => setCatStatus(e.target.value as CategoryStatus)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {CATEGORY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Vigencia en Módulos</label>
                <select
                  value={catArchiveStatus}
                  onChange={(e) => setCatArchiveStatus(e.target.value as CategoryArchiveStatus)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="active">Activa (Visible en selectores nuevos)</option>
                  <option value="archived">Inactiva / Archivada (Solo histórico)</option>
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Cupo Máximo</label>
                <input
                  type="number"
                  min={1}
                  value={catCapacity}
                  onChange={(e) => setCatCapacity(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Arancel Mensual ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={catFee}
                  onChange={(e) => setCatFee(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              {/* Crest / Photo & Color Identifier */}
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Escudo, Fotografía o URL de Imagen</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={catImageUrl}
                    onChange={(e) => setCatImageUrl(e.target.value)}
                    placeholder="URL escudo/foto o subí un archivo →"
                    className={`flex-1 px-3 py-2 rounded-lg border ${inputSurface}`}
                  />
                  <label className={`px-3 py-2 rounded-lg border font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${subSurface}`}>
                    <Upload className="w-3.5 h-3.5 text-rose-500" />
                    <span>{uploadingCrest ? 'Subiendo...' : 'Subir Escudo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadCategoryCrest(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className={`block mb-1.5 ${mutedText}`}>Color Identificador</label>
                <div className="flex flex-wrap gap-1.5 items-center pt-1">
                  {CATEGORY_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => setCatColor(sw)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                        catColor === sw ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: sw }}
                    />
                  ))}
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className={`block mb-1.5 ${mutedText}`}>Días de Entrenamiento</label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS_SHORT.map((day) => {
                    const active = catDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setCatDays((prev) =>
                            active ? prev.filter((d) => d !== day) : [...prev, day]
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg border font-mono cursor-pointer transition-colors ${
                          active
                            ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                            : subSurface
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className={`block mb-1 ${mutedText}`}>Descripción General</label>
                <input
                  type="text"
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Descripción breve de la categoría, torneo o modalidad..."
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div className="sm:col-span-3">
                <label className={`block mb-1 ${mutedText}`}>Objetivos Metodológicos</label>
                <textarea
                  rows={2}
                  value={catObjectives}
                  onChange={(e) => setCatObjectives(e.target.value)}
                  placeholder="Contenidos prioritarios, intensidad y objetivos deportivos..."
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Adjuntos Adicionales (Foto, Video o GIF)"
              attachments={catMedia}
              onChange={setCatMedia}
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className={`px-4 py-2 rounded-xl border cursor-pointer ${cardSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer transition-colors"
              >
                {editingCatId ? 'Guardar Cambios' : 'Guardar y Sincronizar en SportPro'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PROTECCIÓN DE CONTENIDOS AL ARCHIVAR / ELIMINAR */}
      {protectionModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProtectionModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl border border-slate-200 dark:border-white/[0.12] p-6 space-y-4 text-xs shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <h3 className="text-base font-display font-bold">
                    {protectionModal.intent === 'archive'
                      ? `Archivar "${protectionModal.category.name}"`
                      : `Proteger Contenidos de "${protectionModal.category.name}"`}
                  </h3>
                  <p className={mutedText}>
                    SportPro nunca borra automáticamente ejercicios, entrenamientos ni planificaciones vinculadas.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProtectionModal(null)}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const m = metricsByCategoryId.get(protectionModal.category.id);
              return (
                <div className={`p-3 rounded-xl border grid grid-cols-3 gap-2 text-center ${subSurface}`}>
                  <div>
                    <p className="text-base font-extrabold font-mono">{m?.exercisesCount ?? 0}</p>
                    <p className={`text-[10px] ${mutedText}`}>Ejercicios</p>
                  </div>
                  <div>
                    <p className="text-base font-extrabold font-mono">{m?.workoutsCount ?? 0}</p>
                    <p className={`text-[10px] ${mutedText}`}>Entrenamientos</p>
                  </div>
                  <div>
                    <p className="text-base font-extrabold font-mono">{m?.plansCount ?? 0}</p>
                    <p className={`text-[10px] ${mutedText}`}>Planificaciones</p>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-2">
              <label className={`block ${mutedText}`}>
                Si elegís reasignar contenidos, seleccioná categoría destino:
              </label>
              <select
                value={protectionReassignTargetId}
                onChange={(e) => setProtectionReassignTargetId(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                <option value="">-- Seleccionar categoría activa --</option>
                {activeCategories
                  .filter((c) => c.id !== protectionModal.category.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleExecuteProtection('keep_archived')}
                className="w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Archivar y Conservar Contenidos Históricos Intactos
              </button>

              {protectionReassignTargetId && (
                <button
                  type="button"
                  onClick={() => handleExecuteProtection('reassign')}
                  className="w-full py-2.5 rounded-lg bg-sky-500 text-slate-950 font-bold cursor-pointer"
                >
                  {protectionModal.intent === 'archive'
                    ? 'Archivar y Reasignar Todos los Contenidos'
                    : 'Reasignar Contenidos y Eliminar Categoría'}
                </button>
              )}

              {protectionModal.intent === 'delete' && (
                <button
                  type="button"
                  onClick={() => handleExecuteProtection('delete_only')}
                  className="w-full py-2 rounded-lg border border-rose-500/40 text-rose-400 font-semibold cursor-pointer"
                >
                  Eliminar Solo Registro de Categoría (Contenidos quedan huérfanos en Reconciliación)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RECONCILIACIÓN DE DATOS ANTIGUOS */}
      {reconcileModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReconcileModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/[0.12] p-6 space-y-4 text-xs shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[11px] text-amber-400">MIGRACIÓN Y CONCILIACIÓN</p>
                <h2 className="text-lg font-display font-bold flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-amber-400" />
                  <span>Vincular Contenidos sin Categoría Real ({reconciliationItems.length})</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReconcileModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {reconciliationItems.map((item) => {
                const current = reconcileAssigns[item.entityId] || {
                  sportId: item.suggestedSportId || allDisciplines[0]?.id || '',
                  categoryId: item.suggestedCategoryId || activeCategories[0]?.id || '',
                };
                return (
                  <div
                    key={`${item.entityType}_${item.entityId}`}
                    className={`p-3 rounded-xl border space-y-2 ${subSurface}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-slate-100">{item.entityTitle}</p>
                        <p className={`text-[10px] ${mutedText}`}>
                          Origen: {item.entityType.toUpperCase()} · Texto previo: {item.legacySportLabel || 'N/D'} / {item.legacyCategoryLabel || 'Sin categoría'}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={current.sportId}
                        onChange={(e) =>
                          setReconcileAssigns((prev) => ({
                            ...prev,
                            [item.entityId]: { ...current, sportId: e.target.value },
                          }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                      >
                        {allDisciplines.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={current.categoryId}
                        onChange={(e) => {
                          const cat = activeCategories.find((c) => c.id === e.target.value);
                          setReconcileAssigns((prev) => ({
                            ...prev,
                            [item.entityId]: {
                              ...current,
                              categoryId: e.target.value,
                              sportId: cat?.disciplineId || current.sportId,
                            },
                          }));
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                      >
                        {activeCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setReconcileModalOpen(false)}
                className={`px-4 py-2 rounded-xl border cursor-pointer ${cardSurface}`}
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  const count = resolveReconciliation(reconciliationItems, reconcileAssigns);
                  setReconcileModalOpen(false);
                  setCrossModuleRevision((r) => r + 1);
                  showToast(`${count} registro(s) vinculados al sistema centralizado.`);
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer transition-colors"
              >
                Aplicar Vinculación Real
              </button>
            </div>
          </div>
        </div>
      )}

      <CategoryExercisesFullWindow
        isOpen={Boolean(categoryWindowTarget)}
        isDark={isDark}
        target={categoryWindowTarget}
        exercises={sharedExercises}
        mediaAssets={sharedMediaAssets}
        disciplines={allDisciplines}
        categories={allCategories}
        areas={allAreas}
        collections={exerciseProMeta.collections}
        progressions={exerciseProMeta.progressions}
        variants={exerciseProMeta.variants}
        useExerciseLabel="Planificar en Training Lab"
        onClose={() => setCategoryWindowTarget(null)}
        onToggleFavorite={handleToggleExerciseFavoriteFromWindow}
        onBindToCategory={handleBindExerciseToCategoryFromWindow}
        onCreateNewInContext={(ctx) => {
          setCategoryWindowTarget(null);
          navigateWithContext({
            targetModuleId: 'ejercicios',
            sportId: ctx.sportId || undefined,
            categoryId: ctx.categoryId || undefined,
            areaId: ctx.areaId || undefined,
            subareaId: ctx.subareaId || undefined,
            action: 'create_exercise',
          });
        }}
        onUseExercise={(ex) => {
          const targetSportId =
            categoryWindowTarget && 'sportId' in categoryWindowTarget
              ? categoryWindowTarget.sportId || undefined
              : undefined;
          const targetCatId =
            categoryWindowTarget && 'categoryId' in categoryWindowTarget
              ? categoryWindowTarget.categoryId || undefined
              : undefined;
          const targetAreaId =
            categoryWindowTarget && 'areaId' in categoryWindowTarget
              ? categoryWindowTarget.areaId || undefined
              : undefined;
          const targetSubareaId =
            categoryWindowTarget && 'subareaId' in categoryWindowTarget
              ? categoryWindowTarget.subareaId || undefined
              : undefined;
          setCategoryWindowTarget(null);
          navigateWithContext({
            targetModuleId: 'entrenamientos',
            sportId: targetSportId || ex.sportId,
            categoryId: targetCatId || ex.categoryId,
            areaId: targetAreaId || ex.areaId,
            subareaId: targetSubareaId || ex.subareaId,
            action: 'create_workout',
          });
        }}
        onNavigateModule={(mod, ctx) => {
          setCategoryWindowTarget(null);
          navigateWithContext({
            targetModuleId: mod,
            sportId: ctx.sportId,
            categoryId: ctx.categoryId,
            areaId: ctx.areaId,
            subareaId: ctx.subareaId,
            action: 'open_category',
          });
        }}
      />
      <Stage13CapabilityWorkbench
        defaultCategoryIds={['13.1', '13.2', '13.4']}
        lockedCapabilityCodes={['AX-13-001', 'AX-13-002', 'AX-13-011', 'AX-13-021', 'AX-13-031', 'AX-13-032']}
        showAuditMatrix={false}
        compactMode={true}
        title="Niveles Artísticos, Instrumentos, Tesitura Vocal y Reparto Teatral"
        subtitle="Fichas de nivel de danza, instrumento principal/secundario, tesitura vocal evaluada y asignación de personajes por elenco."
      />
      <Stage14CapabilityWorkbench
        defaultCategoryIds={['14.1']}
        showAuditMatrix={false}
        compactMode={true}
        title="Escuela de Natación por Niveles, Flotación, Estilos y Autonomía Profunda"
        subtitle="Adaptación inicial, clasificación por dominio del agua, crol/espalda/pecho/mariposa y pase a zona profunda con salvaguarda."
      />
      <Stage15CapabilityWorkbench
        defaultCategoryIds={['15.1', '15.6']}
        showAuditMatrix={false}
        compactMode={true}
        title="Grados Marciales, Cinturones, Grupos por Edad/Experiencia y Autonomía"
        subtitle="Registro de grado actual, historial de graduaciones, requisitos técnicos por nivel, iniciación infantil segura, grupos recreativos y transición competitiva."
      />
      <Stage20CapabilityWorkbench
        lockedCapabilityCodes={['AX-20-002', 'AX-20-022']}
        showAuditMatrix={false}
        compactMode={true}
        title="Grupos de Colonia por Edad y Autonomía y Ratio Máximo Responsable/Participantes"
        subtitle="Segmentación etaria de colonia/campamento y tope configurable de participantes por líder."
      />
    </div>
  );
};
