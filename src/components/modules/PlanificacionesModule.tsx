import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  FolderKanban,
  LayoutDashboard,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sparkles,
  Trophy,
  Undo2,
  UserCheck,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { CategoryExercisesFullWindow } from './exercises/CategoryExercisesFullWindow';
import {
  CategoryAreaBinding,
  CategoryDivisionRecord,
  WeekDayShort,
  getEffectiveArchiveStatus,
  normalizeBindings,
  resolveCanonicalCategoryName,
} from '../../lib/categoriesUtils';
import { CategoryExercisesWindowTarget } from '../../lib/categoryExerciseResolver';
import { loadExerciseLibraryProStore } from '../../lib/exerciseLibraryUtils';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import {
  PlanningExportOptions,
} from '../../lib/planningExporters';
import { printUniversalDocument } from '../../lib/universalExporters';
import {
  canSyncPlanningToFirestore,
  deletePlanningRecord,
  subscribePlanningRecords,
  upsertPlanningRecord,
} from '../../lib/planningFirestore';
import {
  MediaFolder,
  PlanningMediaAsset,
  deletePlanningMediaAsset,
  loadLocalMediaAssets,
  loadMediaFolders,
  saveLocalMediaAssets,
  saveMediaFolders,
  subscribePlanningMedia,
  updatePlanningMediaMetadata,
} from '../../lib/planningMedia';
import {
  ExerciseCatalogItem,
  MacrocyclePlan,
  MesocycleBlock,
  MicrocycleWeek,
  PlanAssignment,
  PlanTemplate,
  PlanVersionEntry,
  PlannedSession,
  PlanningPermissionRule,
  PlanningProStoreState,
  PlanningStoreState,
  SessionExerciseSlot,
  SessionExecutionLog,
  TrainingPlan,
  addDaysISO,
  autoGenerateMicrocycleSessions,
  buildSeedPlanningStore,
  createDefaultSessionBlocks,
  diffDaysISO,
  getMondayISO,
  getWeekDayShortFromISO,
  loadPlanningProStore,
  loadSharedExercises,
  normalizeSessionBlocksAndSlots,
  savePlanningProStore,
  saveSharedExercises,
} from '../../lib/planningUtils';
import {
  PlanningAuditEntry,
  PlanningHubV3State,
  PlanningResourceItem,
  buildEmptyPlanningHubV3,
  buildPlanFromTemplateAssistant,
  computePlanningAlerts,
  loadPlanningHubV3,
  loadPlanningHubV3FromFirestore,
  savePlanningHubV3,
  syncPlanningHubV3ToFirestore,
} from '../../lib/planningV3Store';
import {
  collectIntegratedDocuments,
  collectIntegratedExternalCompetitions,
  collectIntegratedFacilitiesAndBookings,
  collectIntegratedRoster,
  collectIntegratedSaludData,
  collectIntegratedStaff,
  reserveBookingSlotForPlannedSession,
} from '../../lib/planningIntegration';
import { PlanningExecutiveSummary } from './planning/PlanningExecutiveSummary';
import {
  PlanCreationWizardModal,
  PlanningCenterHub,
} from './planning/PlanningCenterHub';
import { PeriodizationTimelineStudio } from './planning/PeriodizationTimelineStudio';
import { PlanningCalendarWorkspace } from './planning/PlanningCalendarWorkspace';
import { PlanningSessionStudio } from './planning/PlanningSessionStudio';
import { ObjectivesAndLoadControlView } from './planning/ObjectivesAndLoadControlView';
import { AthleteIndividualPlanningView } from './planning/AthleteIndividualPlanningView';
import {
  CompetitionsManagerView,
  ResourceLibraryAndTemplatesView,
} from './planning/CompetitionsAndResourcesView';
import { ReportsAlertsGovernanceView } from './planning/ReportsAlertsGovernanceView';
import { MediaPickerModal } from './planning/MediaCenterTab';
import {
  AIPlanningProposal,
  PlanningAIAssistantModal,
} from './planning/PlanningAIAssistantModal';
import { PlanningExportModal } from './planning/PlanningExportModal';

type RebuiltPlanningSection =
  | 'resumen'
  | 'planificaciones'
  | 'periodizacion'
  | 'calendario'
  | 'sesiones'
  | 'objetivos_cargas'
  | 'deportistas'
  | 'competencias'
  | 'biblioteca'
  | 'informes';

export const PlanificacionesModule: React.FC = () => {
  const {
    theme,
    user,
    effectiveRole,
    canEditContent,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    requestDoubleConfirm,
    moduleHandoff,
    clearModuleHandoff,
    navigateWithContext,
  } = useSportPro();

  const isDark = theme === 'dark';
  const institutionId = activeInstitution.id;
  const storageKey = `sportpro_planning_v2_${institutionId}`;
  const todayISO = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const hydrateBaseStore = useCallback(
    (raw: string | null): PlanningStoreState => {
      const seed = buildSeedPlanningStore(institutionId);
      if (!raw) return seed;
      try {
        const parsed = JSON.parse(raw) as Partial<PlanningStoreState>;
        if (parsed && Array.isArray(parsed.macrocycles)) {
          return {
            macrocycles: parsed.macrocycles,
            mesocycles: Array.isArray(parsed.mesocycles) ? parsed.mesocycles : seed.mesocycles,
            microcycles: Array.isArray(parsed.microcycles) ? parsed.microcycles : seed.microcycles,
            sessions: Array.isArray(parsed.sessions) ? parsed.sessions : seed.sessions,
          };
        }
      } catch {
        // fallback
      }
      return seed;
    },
    [institutionId]
  );

  const [activeSection, setActiveSection] = useState<RebuiltPlanningSection>('resumen');
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(false);
  const [store, setStore] = useState<PlanningStoreState>(() => {
    try {
      return hydrateBaseStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedPlanningStore(institutionId);
    }
  });
  const [proStore, setProStore] = useState<PlanningProStoreState>(() =>
    loadPlanningProStore(institutionId, activeInstitution.name, store)
  );
  const [hubV3, setHubV3] = useState<PlanningHubV3State>(() =>
    loadPlanningHubV3(institutionId)
  );
  const [exercises, setExercises] = useState<ExerciseCatalogItem[]>(() =>
    loadSharedExercises(institutionId)
  );
  const [mediaAssets, setMediaAssets] = useState<PlanningMediaAsset[]>(() =>
    loadLocalMediaAssets(institutionId)
  );
  const [mediaFolders, setMediaFolders] = useState<MediaFolder[]>(() =>
    loadMediaFolders(institutionId)
  );

  const registry = useUnifiedCategoryRegistry(institutionId);
  const categories = registry.categories;
  const allCategories = registry.allCategories;
  const disciplines = registry.disciplines;
  const trainingAreas = registry.areas;

  const [activePlanId, setActivePlanId] = useState<string>(proStore.plans[0]?.id || '');
  const [activeMacroId, setActiveMacroId] = useState<string>(store.macrocycles[0]?.id || '');
  const [activeMicroId, setActiveMicroId] = useState<string>(store.microcycles[0]?.id || '');
  const [activeSessionId, setActiveSessionId] = useState<string>(store.sessions[0]?.id || '');

  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [templatesMenuOpen, setTemplatesMenuOpen] = useState(false);
  const [libraryMenuOpen, setLibraryMenuOpen] = useState(false);

  const [undoStack, setUndoStack] = useState<
    Array<{ store: PlanningStoreState; proStore: PlanningProStoreState }>
  >([]);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  // Modals
  const [wizardOpen, setWizardOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<{
    type: 'session' | 'block' | 'slot';
    sessionId: string;
    targetId: string;
  } | null>(null);
  const [categoryWindowTarget, setCategoryWindowTarget] =
    useState<CategoryExercisesWindowTarget | null>(null);
  const [printPreviewPayload, setPrintPreviewPayload] = useState<{
    options: PlanningExportOptions;
    sessions: PlannedSession[];
  } | null>(null);

  const [externalSyncTick, setExternalSyncTick] = useState(0);

  // Reload on institution switch
  useEffect(() => {
    const loadedBase = hydrateBaseStore(localStorage.getItem(`sportpro_planning_v2_${institutionId}`));
    setStore(loadedBase);
    const loadedPro = loadPlanningProStore(institutionId, activeInstitution.name, loadedBase);
    setProStore(loadedPro);
    setHubV3(loadPlanningHubV3(institutionId));
    setExercises(loadSharedExercises(institutionId));
    setMediaAssets(loadLocalMediaAssets(institutionId));
    setMediaFolders(loadMediaFolders(institutionId));
    setActivePlanId(loadedPro.plans[0]?.id || '');
    setActiveMacroId(loadedBase.macrocycles[0]?.id || '');
    setActiveMicroId(loadedBase.microcycles[0]?.id || '');
    setActiveSessionId(loadedBase.sessions[0]?.id || '');
    setUndoStack([]);
    void loadPlanningHubV3FromFirestore(institutionId).then((remote) => {
      if (remote) setHubV3(remote);
    });
  }, [institutionId, activeInstitution.name, hydrateBaseStore]);

  // Listen to cross-module updates
  useEffect(() => {
    const onExercisesUpdate = () => setExercises(loadSharedExercises(institutionId));
    const onExternalUpdate = () => setExternalSyncTick((t) => t + 1);
    const onPlanningExternal = () => {
      const reloadedBase = hydrateBaseStore(localStorage.getItem(storageKey));
      setStore(reloadedBase);
      setProStore(loadPlanningProStore(institutionId, activeInstitution.name, reloadedBase));
    };
    window.addEventListener('sportpro-exercises-updated', onExercisesUpdate);
    window.addEventListener('sportpro-bookings-updated', onExternalUpdate);
    window.addEventListener('sportpro-planning-external-updated', onPlanningExternal);
    window.addEventListener('storage', onExternalUpdate);
    return () => {
      window.removeEventListener('sportpro-exercises-updated', onExercisesUpdate);
      window.removeEventListener('sportpro-bookings-updated', onExternalUpdate);
      window.removeEventListener('sportpro-planning-external-updated', onPlanningExternal);
      window.removeEventListener('storage', onExternalUpdate);
    };
  }, [institutionId, activeInstitution.name, hydrateBaseStore, storageKey]);

  // Firestore Realtime Subscriptions
  useEffect(() => {
    const unsubMedia = subscribePlanningMedia(institutionId, (remoteAssets) => {
      setMediaAssets((prev) => {
        const localOnly = prev.filter((a) => a.localOnly);
        const merged = [...remoteAssets, ...localOnly];
        saveLocalMediaAssets(institutionId, merged);
        return merged;
      });
    });

    const unsubRecords = subscribePlanningRecords(institutionId, (records) => {
      if (records.length === 0) return;
      const remotePlans: TrainingPlan[] = [];
      const remoteAssignments: PlanAssignment[] = [];
      const remoteExecs: SessionExecutionLog[] = [];
      const remoteTemplates: PlanTemplate[] = [];
      records.forEach((r) => {
        if (r.recordType === 'plan') remotePlans.push(r.payload as unknown as TrainingPlan);
        if (r.recordType === 'assignment') remoteAssignments.push(r.payload as unknown as PlanAssignment);
        if (r.recordType === 'execution') remoteExecs.push(r.payload as unknown as SessionExecutionLog);
        if (r.recordType === 'template') remoteTemplates.push(r.payload as unknown as PlanTemplate);
      });
      if (
        remotePlans.length > 0 ||
        remoteAssignments.length > 0 ||
        remoteExecs.length > 0 ||
        remoteTemplates.length > 0
      ) {
        setProStore((prev) => ({
          ...prev,
          plans: remotePlans.length > 0 ? remotePlans : prev.plans,
          assignments: remoteAssignments.length > 0 ? remoteAssignments : prev.assignments,
          executions: remoteExecs.length > 0 ? remoteExecs : prev.executions,
          templates: remoteTemplates.length > 0 ? remoteTemplates : prev.templates,
        }));
      }
    });

    return () => {
      unsubMedia();
      unsubRecords();
    };
  }, [institutionId]);

  // Persist base, pro, and v3 stores
  useEffect(() => {
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      try {
        setCloudLocalItem(storageKey, JSON.stringify(store));
        window.dispatchEvent(new CustomEvent('sportpro-planning-updated'));
      } catch {
        // ignore
      }
      savePlanningProStore(institutionId, proStore);
      savePlanningHubV3(institutionId, hubV3);
      if (canSyncPlanningToFirestore()) {
        void syncPlanningHubV3ToFirestore(institutionId, hubV3);
      }
      setSaveState('saved');
    }, 350);
    return () => window.clearTimeout(timer);
  }, [store, proStore, hubV3, storageKey, institutionId]);

  // Cross-module real connectors (zero duplication)
  const roster = useMemo(
    () => collectIntegratedRoster(institutionId, moduleItems),
    [institutionId, moduleItems, externalSyncTick]
  );
  const staff = useMemo(
    () => collectIntegratedStaff(institutionId, allCategories, moduleItems),
    [institutionId, allCategories, moduleItems, externalSyncTick]
  );
  const facilitiesAndBookings = useMemo(
    () => collectIntegratedFacilitiesAndBookings(institutionId),
    [institutionId, externalSyncTick]
  );
  const saludData = useMemo(
    () => collectIntegratedSaludData(institutionId),
    [institutionId, externalSyncTick]
  );
  const externalCompetitions = useMemo(
    () => collectIntegratedExternalCompetitions(institutionId, moduleItems),
    [institutionId, moduleItems, externalSyncTick]
  );
  const integratedDocuments = useMemo(
    () => collectIntegratedDocuments(institutionId, moduleItems),
    [institutionId, moduleItems]
  );
  const exerciseProMeta = useMemo(
    () => loadExerciseLibraryProStore(institutionId, exercises),
    [institutionId, exercises]
  );

  // Permissions
  const rolePermissions = useMemo<PlanningPermissionRule>(() => {
    if (!canEditContent) {
      return {
        role: effectiveRole,
        canView: true,
        canCreateEdit: false,
        canAssign: false,
        canUploadMedia: false,
        canDelete: false,
        canExport: true,
        canUseAI: false,
        canLogExecution: false,
      };
    }
    const found = proStore.permissions.find((p) => p.role === effectiveRole);
    if (found) return found;
    const isAdminLike = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(
      effectiveRole
    );
    const isCoachLike = ['Director Técnico (DT)', 'Preparador Físico', 'Entrenador', 'Profesor'].includes(
      effectiveRole
    );
    return {
      role: effectiveRole,
      canView: true,
      canCreateEdit: isAdminLike || isCoachLike,
      canAssign: isAdminLike || isCoachLike,
      canUploadMedia: isAdminLike || isCoachLike || effectiveRole === 'Fisioterapeuta',
      canDelete: isAdminLike || effectiveRole === 'Director Técnico (DT)',
      canExport: true,
      canUseAI: isAdminLike || isCoachLike,
      canLogExecution: true,
    };
  }, [proStore.permissions, effectiveRole, canEditContent]);

  const canManagePermissions =
    canEditContent &&
    ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(effectiveRole);

  const actorName = user?.displayName || 'Cuerpo Técnico';

  const appendAudit = useCallback(
    (
      action: string,
      entityType: PlanningAuditEntry['entityType'],
      entityId: string,
      entityName: string,
      detail: string
    ) => {
      const entry: PlanningAuditEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        timestampISO: new Date().toISOString(),
        actorName,
        actorRole: effectiveRole,
        action,
        entityType,
        entityId,
        entityName,
        detail,
      };
      setHubV3((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs.slice(0, 149)],
        updatedAtISO: new Date().toISOString(),
      }));
    },
    [actorName, effectiveRole]
  );

  const pushUndo = useCallback(() => {
    setUndoStack((prev) => [
      { store: structuredClone(store), proStore: structuredClone(proStore) },
      ...prev.slice(0, 14),
    ]);
  }, [store, proStore]);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const [latest, ...rest] = prev;
      setStore(latest.store);
      setProStore(latest.proStore);
      addNotification({
        title: 'Cambio deshecho',
        body: 'Se restauró el estado anterior.',
        level: 'info',
        moduleId: 'planificaciones',
      });
      return rest;
    });
  }, [addNotification]);

  const syncProRecordToCloud = (
    recordType: 'plan' | 'assignment' | 'execution' | 'template',
    id: string,
    title: string,
    status: string,
    payload: Record<string, unknown>,
    planId?: string,
    categoryId?: string
  ) => {
    if (!canSyncPlanningToFirestore()) return;
    void upsertPlanningRecord({
      institutionId,
      id,
      recordType,
      title,
      status,
      planId,
      categoryId,
      payload,
    });
  };

  const activePlan =
    proStore.plans.find((p) => p.id === activePlanId) || proStore.plans[0] || null;
  const activeSession =
    store.sessions.find((s) => s.id === activeSessionId) || store.sessions[0] || null;
  const activeMacro =
    store.macrocycles.find((m) => m.id === (activeMacroId || activePlan?.macrocycleId)) ||
    store.macrocycles[0] ||
    null;
  const activeMicro =
    store.microcycles.find((m) => m.id === (activeMicroId || activeSession?.microcycleId)) ||
    store.microcycles[0] ||
    null;

  // Computed automatic alerts
  const computedAlerts = useMemo(
    () =>
      computePlanningAlerts({
        todayISO,
        plans: proStore.plans,
        macrocycles: store.macrocycles,
        mesocycles: store.mesocycles,
        microcycles: store.microcycles,
        sessions: store.sessions,
        objectives: hubV3.objectives,
        evaluationLinks: hubV3.evaluationLinks,
        executions: proStore.executions.map((e) => ({
          dateISO: e.dateISO,
          actualLoadAu: e.actualLoadAu,
          sessionId: e.sessionId,
        })),
        config: hubV3.alertConfig,
        resolvedAlerts: hubV3.resolvedAlerts,
      }),
    [
      todayISO,
      proStore.plans,
      proStore.executions,
      store.macrocycles,
      store.mesocycles,
      store.microcycles,
      store.sessions,
      hubV3.objectives,
      hubV3.evaluationLinks,
      hubV3.alertConfig,
      hubV3.resolvedAlerts,
    ]
  );

  // Handoffs from other modules
  useEffect(() => {
    if (!moduleHandoff || moduleHandoff.targetModuleId !== 'planificaciones') return;
    if (moduleHandoff.action === 'open_plan' && moduleHandoff.planId) {
      setActivePlanId(moduleHandoff.planId);
      setActiveSection('planificaciones');
    } else if (moduleHandoff.action === 'create_plan') {
      setWizardOpen(true);
    } else if (moduleHandoff.action === 'open_category_exercises' && moduleHandoff.categoryId) {
      const cat = allCategories.find((c) => c.id === moduleHandoff.categoryId);
      if (cat) {
        setCategoryWindowTarget({
          kind: 'institutional_category',
          categoryId: cat.id,
          sportId: cat.disciplineId,
          areaId: moduleHandoff.areaId || null,
          subareaId: moduleHandoff.subareaId || null,
        });
      }
    }
    clearModuleHandoff();
  }, [moduleHandoff, clearModuleHandoff, allCategories]);

  // Ctrl+K search focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Handlers
  const handleConfirmCreatePlanWizard = (input: {
    name: string;
    sport: string;
    sportId?: string;
    categoryId: string;
    categoryName: string;
    groupName: string;
    season: string;
    year: number;
    headCoach: string;
    fitnessCoach: string;
    startDateISO: string;
    endDateISO: string;
    generalObjective: string;
    template?: PlanTemplate | null;
  }) => {
    if (!rolePermissions.canCreateEdit) return;
    pushUndo();
    const built = buildPlanFromTemplateAssistant({
      institutionId,
      institutionName: activeInstitution.name,
      ...input,
      actorName,
    });
    setStore((prev) => ({
      ...prev,
      macrocycles: [built.macro, ...prev.macrocycles],
      mesocycles: [...prev.mesocycles, ...built.mesos],
      sessions: [...prev.sessions, ...built.sessions],
    }));
    setProStore((prev) => ({
      ...prev,
      plans: [built.plan, ...prev.plans],
    }));
    setActivePlanId(built.plan.id);
    setActiveMacroId(built.macro.id);
    setWizardOpen(false);
    setActiveSection('planificaciones');
    syncProRecordToCloud(
      'plan',
      built.plan.id,
      built.plan.name,
      built.plan.status,
      built.plan as unknown as Record<string, unknown>,
      built.plan.id,
      built.plan.categoryId
    );
    appendAudit(
      'Creación de planificación',
      'plan',
      built.plan.id,
      built.plan.name,
      `Creada (${built.plan.sport} · ${built.plan.categoryName}) con ${built.mesos.length} etapas.`
    );
  };

  const handleUpdatePlan = (planId: string, patch: Partial<TrainingPlan>) => {
    if (!rolePermissions.canCreateEdit) return;
    setProStore((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => {
        if (p.id !== planId) return p;
        const mergedStart = patch.startDateISO ?? p.startDateISO;
        const rawEnd = patch.endDateISO ?? p.endDateISO;
        const safeEnd = rawEnd < mergedStart ? mergedStart : rawEnd;
        const totalDays = Math.max(1, diffDaysISO(mergedStart, safeEnd));
        const weeksCount = Math.max(1, Math.ceil(totalDays / 7));
        const updated: TrainingPlan = {
          ...p,
          ...patch,
          startDateISO: mergedStart,
          endDateISO: safeEnd,
          totalDays,
          weeksCount,
          updatedAtISO: new Date().toISOString(),
          updatedBy: actorName,
        };
        syncProRecordToCloud(
          'plan',
          updated.id,
          updated.name,
          updated.status,
          updated as unknown as Record<string, unknown>,
          updated.id,
          updated.categoryId
        );
        return updated;
      }),
    }));
    const target = proStore.plans.find((p) => p.id === planId);
    appendAudit(
      'Actualización de planificación',
      'plan',
      planId,
      patch.name || target?.name || 'Planificación',
      patch.status ? `Estado cambiado a ${patch.status}` : 'Datos generales actualizados'
    );
  };

  const handleDuplicatePlan = (planId: string) => {
    const source = proStore.plans.find((p) => p.id === planId);
    if (!source) return;
    pushUndo();
    const now = new Date().toISOString();
    const copy: TrainingPlan = {
      ...structuredClone(source),
      id: `${institutionId}_plan_${Date.now()}`,
      code: `PLN-${new Date().getFullYear()}-${String(proStore.plans.length + 1).padStart(3, '0')}`,
      name: `${source.name} (Copia)`,
      status: 'Borrador',
      createdAtISO: now,
      updatedAtISO: now,
      updatedBy: actorName,
    };
    setProStore((prev) => ({ ...prev, plans: [copy, ...prev.plans] }));
    setActivePlanId(copy.id);
    appendAudit('Duplicación', 'plan', copy.id, copy.name, `Duplicada desde ${source.name}`);
  };

  const handleDeletePlan = (planId: string) => {
    if (!rolePermissions.canDelete || proStore.plans.length <= 1) return;
    const target = proStore.plans.find((p) => p.id === planId);
    requestDoubleConfirm({
      title: 'Eliminar planificación',
      description: `¿Confirmás eliminar "${target?.name || 'esta planificación'}"? Quedará asentado en el historial de auditoría.`,
      confirmLabel: 'Eliminar',
      onConfirm: () => {
        pushUndo();
        setProStore((prev) => ({
          ...prev,
          plans: prev.plans.filter((p) => p.id !== planId),
        }));
        void deletePlanningRecord(institutionId, planId);
        void logAudit('planning_delete', 'planificaciones', `Plan eliminado: ${target?.name}`);
        appendAudit(
          'Eliminación de planificación',
          'plan',
          planId,
          target?.name || planId,
          'Eliminación confirmada por usuario autorizado.'
        );
      },
    });
  };

  const createVersionSnapshot = (planId: string, label: string) => {
    const nextNum = proStore.versions.filter((v) => v.planId === planId).length + 1;
    const entry: PlanVersionEntry = {
      id: `ver_${Date.now()}`,
      planId,
      versionNumber: nextNum,
      label,
      actorName,
      actorRole: effectiveRole,
      createdAtISO: new Date().toISOString(),
      summary: `Versión v${nextNum}`,
      snapshot: {
        plans: structuredClone(proStore.plans),
        macrocycles: structuredClone(store.macrocycles),
        mesocycles: structuredClone(store.mesocycles),
        microcycles: structuredClone(store.microcycles),
        sessions: structuredClone(store.sessions),
      },
    };
    setProStore((prev) => ({ ...prev, versions: [entry, ...prev.versions.slice(0, 29)] }));
    addNotification({
      title: `Versión v${nextNum} guardada`,
      body: label,
      level: 'info',
      moduleId: 'planificaciones',
    });
  };

  const handleCreateSessionOnDate = (dateISO = todayISO, navigate = true) => {
    if (!rolePermissions.canCreateEdit) return;
    pushUndo();
    const cat =
      allCategories.find((c) => c.id === activePlan?.categoryId) || categories[0];
    const sesId = `ses_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const created: PlannedSession = {
      id: sesId,
      planId: activePlan?.id,
      microcycleId: activeMicro?.id || store.microcycles[0]?.id || 'micro_1',
      macrocycleId: activeMacro?.id || store.macrocycles[0]?.id || 'macro_1',
      sportId: activePlan?.sportId || cat?.disciplineId,
      categoryId: cat?.id || 'cat_1',
      categoryName: cat?.name || activePlan?.categoryName || 'Plantel Superior',
      groupName: activePlan?.groupName || 'Principal',
      responsible: activePlan?.headCoach || actorName,
      dayLabel: getWeekDayShortFromISO(dateISO),
      mdTag: 'MD-3',
      dateISO,
      timeRange: cat?.timeRange || '17:00 - 18:30',
      venue: cat?.venue || facilitiesAndBookings.spaces[0]?.name || 'Campo Principal',
      title: 'Nueva Sesión de Entrenamiento',
      objective: 'Objetivo principal de la sesión',
      targetRpe: 6,
      intensityLabel: 'Media',
      durationMin: 75,
      loadAu: 450,
      status: 'Planificada',
      coachNotes: '',
      blocks: createDefaultSessionBlocks(`blk_${sesId.slice(-5)}`),
      exercises: [],
      updatedAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, sessions: [...prev.sessions, created] }));
    setActiveSessionId(created.id);
    if (navigate) setActiveSection('sesiones');
    appendAudit('Nueva sesión', 'session', created.id, created.title, `Fecha ${dateISO}`);
  };

  const handleUpdateSession = (sessionId: string, patch: Partial<PlannedSession>) => {
    if (!rolePermissions.canCreateEdit) return;
    setStore((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, ...patch, updatedAtISO: new Date().toISOString() } : s
      ),
    }));
  };

  const handleDuplicateSession = (sessionId: string) => {
    const src = store.sessions.find((s) => s.id === sessionId);
    if (!src) return;
    pushUndo();
    const newDate = addDaysISO(src.dateISO, 1);
    const clone: PlannedSession = {
      ...structuredClone(src),
      id: `ses_${Date.now()}`,
      title: `${src.title} (Copia)`,
      dateISO: newDate,
      dayLabel: getWeekDayShortFromISO(newDate),
      status: 'Planificada',
      syncedModuleItemId: undefined,
      linkedBookingSlotId: undefined,
    };
    setStore((prev) => ({ ...prev, sessions: [...prev.sessions, clone] }));
    setActiveSessionId(clone.id);
  };

  const handleDeleteSession = (sessionId: string) => {
    if (!rolePermissions.canDelete) return;
    const ses = store.sessions.find((s) => s.id === sessionId);
    pushUndo();
    setStore((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
    appendAudit('Sesión eliminada', 'session', sessionId, ses?.title || sessionId, 'Borrada');
  };

  const handlePublishSessionToTrainings = async (ses: PlannedSession) => {
    const norm = normalizeSessionBlocksAndSlots(ses);
    const createdId = await createModuleItem({
      moduleId: 'entrenamientos',
      areaId: 'area_3',
      title: ses.title,
      subtitle: `${ses.categoryName} · ${norm.blocks.length} bloques · ${norm.exercises.length} ejercicios`,
      category: ses.categoryName,
      status: 'Programado',
      metricValue: `${ses.loadAu} AU`,
      dateStr: `${ses.dateISO} ${ses.timeRange}`,
    });
    handleUpdateSession(ses.id, {
      status: 'Publicada en Entrenamientos',
      syncedModuleItemId: createdId,
    });
    addNotification({
      title: 'Sesión publicada en Entrenamientos',
      body: `"${ses.title}" ya está disponible en Entrenamientos.`,
      level: 'info',
      moduleId: 'entrenamientos',
    });
  };

  const handleLinkSessionToTurnos = (ses: PlannedSession) => {
    const catRosterCount = roster.filter((r) => r.category === ses.categoryName).length;
    const res = reserveBookingSlotForPlannedSession({
      institutionId,
      session: ses,
      athleteCount: catRosterCount || 22,
    });
    if (!res.ok) {
      addNotification({
        title: 'Conflicto en Gestor de Turnos',
        body: res.message,
        level: 'warning',
        moduleId: 'planificaciones',
      });
      return;
    }
    handleUpdateSession(ses.id, { linkedBookingSlotId: res.slotId });
    addNotification({
      title: 'Turno reservado y vinculado',
      body: res.message,
      level: 'info',
      moduleId: 'planificaciones',
    });
  };

  const handleOpenInTrainingLab = (ses: PlannedSession) => {
    navigateWithContext({
      targetModuleId: 'entrenamientos',
      action: 'create_workout_from_session',
      sportId: ses.sportId,
      categoryId: ses.categoryId,
      workoutPrefillFromSession: {
        planId: ses.planId || activePlan?.id,
        sessionId: ses.id,
        title: ses.title,
        dateISO: ses.dateISO,
        timeRange: ses.timeRange,
        venue: ses.venue,
        objective: ses.objective,
        sportId: ses.sportId,
        categoryId: ses.categoryId,
        targetRpe: ses.targetRpe,
        durationMin: ses.durationMin,
      },
    });
  };

  const handleRescheduleSession = (sessionId: string, newDateISO: string) => {
    handleUpdateSession(sessionId, {
      dateISO: newDateISO,
      dayLabel: getWeekDayShortFromISO(newDateISO),
    });
    appendAudit('Reprogramación calendario', 'session', sessionId, sessionId, `Movida a ${newDateISO}`);
  };

  const handleAutoGenerateMicroSessions = (microId: string) => {
    const micro = store.microcycles.find((m) => m.id === microId);
    if (!micro) return;
    pushUndo();
    const targetCat: CategoryDivisionRecord =
      allCategories.find((c) => c.id === activePlan?.categoryId) ||
      categories[0] || {
        id: activePlan?.categoryId || 'cat_1',
        disciplineId: activePlan?.sportId || '',
        name: activePlan?.categoryName || 'Plantel Superior',
        code: 'CAT-1',
        level: 'Competitivo',
        gender: 'Mixto',
        minAge: 10,
        maxAge: 99,
        headCoach: activePlan?.headCoach || actorName,
        fitnessCoach: activePlan?.fitnessCoach || 'PF',
        venue: 'Campo Principal',
        days: ['Lun', 'Mié', 'Vie'],
        timeRange: '17:00 - 18:30',
        capacity: 30,
        enrolledOffset: 0,
        monthlyFeeARS: 0,
        status: 'Abierta',
        objectives: '',
        waitlist: [],
        updatedAtISO: new Date().toISOString(),
      };
    const gen = autoGenerateMicrocycleSessions({
      microcycle: micro,
      category: targetCat,
      exercises,
      planId: activePlan?.id,
    });
    setStore((prev) => ({
      ...prev,
      sessions: [...prev.sessions, ...gen],
    }));
    addNotification({
      title: 'Sesiones generadas',
      body: `Se incorporaron ${gen.length} sesiones base para ${micro.name}.`,
      level: 'info',
      moduleId: 'planificaciones',
    });
  };

  const handleSaveExerciseToLibrary = (slot: SessionExerciseSlot) => {
    const item: ExerciseCatalogItem = {
      id: `ex_plan_${Date.now()}`,
      code: `EX-${String(exercises.length + 1).padStart(3, '0')}`,
      name: slot.exerciseName,
      blockType: slot.blockType,
      discipline: activePlan?.sport || 'Multi-deporte',
      muscleGroup: slot.physicalCapacity || 'General',
      exerciseType: slot.exerciseType,
      targetMetric: `${slot.sets || 3} x ${slot.reps || slot.setsReps}`,
      defaultDurationMin: slot.durationMin,
      defaultRpe: slot.intensityRpe,
      prRecord: '',
      progressionLabel: 'Progresivo',
      equipment: slot.materialRequired || 'Sin equipamiento',
      instructions: slot.technicalCues || slot.notes || slot.exerciseName,
      description: slot.notes,
      imageUrl: slot.referenceImageUrl,
      videoUrl: slot.referenceVideoUrl,
      progressionHistory: [],
      isCustom: true,
      createdAtISO: new Date().toISOString(),
    };
    const next = [item, ...exercises];
    setExercises(next);
    saveSharedExercises(institutionId, next);
    addNotification({
      title: 'Ejercicio guardado en Biblioteca',
      body: `"${item.name}" disponible para reutilizar.`,
      level: 'info',
      moduleId: 'planificaciones',
    });
  };

  const handleAddResourceToV3 = (res: PlanningResourceItem) => {
    setHubV3((prev) => ({
      ...prev,
      resources: [res, ...prev.resources],
      updatedAtISO: new Date().toISOString(),
    }));
    addNotification({
      title: 'Recurso guardado en Biblioteca',
      body: res.title,
      level: 'info',
      moduleId: 'planificaciones',
    });
  };

  const handleToggleMediaTarget = (assetId: string) => {
    if (!mediaPickerTarget) return;
    const ses = store.sessions.find((s) => s.id === mediaPickerTarget.sessionId);
    if (!ses) return;
    const prevIds = ses.mediaAssetIds || [];
    const nextIds = prevIds.includes(assetId)
      ? prevIds.filter((x) => x !== assetId)
      : [...prevIds, assetId];
    handleUpdateSession(ses.id, { mediaAssetIds: nextIds });
  };

  const handleConfirmAISession = (
    suggested: NonNullable<AIPlanningProposal['suggestedSession']>
  ) => {
    pushUndo();
    const sesId = `ses_ai_${Date.now()}`;
    const aiBlocks =
      suggested.blocks && suggested.blocks.length > 0
        ? suggested.blocks.map((b, i) => ({
            id: `blk_ai_${Date.now()}_${i}`,
            name: b.name,
            color: i === 0 ? '#C68A32' : '#2563EB',
            order: i,
            durationMin: b.durationMin || 15,
            notes: b.notes || '',
          }))
        : createDefaultSessionBlocks(`blk_${sesId.slice(-5)}`);
    const newSes: PlannedSession = {
      id: sesId,
      planId: activePlan?.id,
      microcycleId: activeMicro?.id || store.microcycles[0]?.id || 'micro_1',
      macrocycleId: activeMacro?.id || store.macrocycles[0]?.id || 'macro_1',
      categoryId: activePlan?.categoryId || categories[0]?.id || 'cat_1',
      categoryName: activePlan?.categoryName || 'Plantel Superior',
      groupName: activePlan?.groupName || 'Principal',
      responsible: activePlan?.headCoach || actorName,
      dayLabel: getWeekDayShortFromISO(todayISO) as WeekDayShort,
      mdTag: 'MD-3',
      dateISO: todayISO,
      timeRange: '17:00 - 18:15',
      venue: 'Campo Principal',
      title: suggested.title || 'Sesión Propuesta',
      objective: suggested.objective || '',
      targetRpe: suggested.targetRpe || 6,
      durationMin: suggested.durationMin || 75,
      loadAu: (suggested.durationMin || 75) * (suggested.targetRpe || 6),
      status: 'Planificada',
      coachNotes: suggested.coachNotes || '',
      blocks: aiBlocks,
      exercises: [],
    };
    setStore((prev) => ({ ...prev, sessions: [...prev.sessions, newSes] }));
    setActiveSessionId(newSes.id);
    setActiveSection('sesiones');
    setAiModalOpen(false);
  };

  const handleConfirmAIObjectives = (objs: string[]) => {
    if (!activePlan) return;
    handleUpdatePlan(activePlan.id, {
      specificObjectives: Array.from(new Set([...activePlan.specificObjectives, ...objs])),
    });
    setAiModalOpen(false);
  };

  const handlePrintDirect = (options: PlanningExportOptions, targetSessions: PlannedSession[]) => {
    setPrintPreviewPayload({ options, sessions: targetSessions });
    setExportModalOpen(false);
    const rows: Array<Record<string, string | number>> = targetSessions.flatMap(
      (s): Array<Record<string, string | number>> =>
        s.exercises.length > 0
          ? s.exercises.map((ex) => ({
              session: `${s.dateISO} · ${s.title}`,
              block: String(ex.blockType || '-'),
              exercise: ex.exerciseName || '-',
              sets: ex.sets ?? '',
              reps: ex.reps || ex.setsReps || '-',
              loadKg: ex.loadKg ?? '',
              restSec: ex.restBetweenSetsSec ?? '',
              rpe: ex.intensityRpe ?? '',
              cues: ex.technicalCues || ex.notes || '',
            }))
          : [
              {
                session: `${s.dateISO} · ${s.title}`,
                block: '-',
                exercise: s.objective || 'Sesión planificada',
                sets: '',
                reps: `${s.durationMin} min`,
                loadKg: '',
                restSec: '',
                rpe: s.targetRpe,
                cues: s.coachNotes || s.observations || '',
              },
            ]
    );
    printUniversalDocument(
      {
        fileBaseName: activePlan?.name || activeMacro?.title || 'planificacion_sportpro',
        title: activePlan?.name || activeMacro?.title || 'Planificación Deportiva',
        subtitle: `${targetSessions.length} sesiones planificadas`,
        institutionName: activeInstitution.name,
        institutionInitials: activeInstitution.crestInitials,
        institutionPrimaryColor: activeInstitution.primaryColor,
        institutionLogoUrl: activeInstitution.logoUrl,
        metadata: options.includePlanMetadata
          ? [
              { label: 'Institución', value: activeInstitution.name },
              {
                label: 'Deporte / Área',
                value: activePlan?.sport || activeMacro?.disciplineName || '-',
              },
              {
                label: 'Categoría',
                value: activePlan?.categoryName || activeMacro?.categoryName || '-',
              },
              { label: 'Entrenador', value: activePlan?.headCoach || activeMacro?.headCoach || '-' },
            ]
          : [],
        kpis: options.includeWeeklyCalendar
          ? [
              { label: 'Sesiones', value: String(targetSessions.length) },
              {
                label: 'Ejercicios',
                value: String(targetSessions.reduce((acc, s) => acc + s.exercises.length, 0)),
              },
              {
                label: 'Duración total',
                value: `${targetSessions.reduce((acc, s) => acc + (s.durationMin || 0), 0)} min`,
              },
            ]
          : [],
        columns: [
          { key: 'session', label: 'Sesión', width: 22 },
          { key: 'block', label: 'Bloque', width: 15 },
          { key: 'exercise', label: 'Ejercicio / Objetivo', width: 26 },
          ...(options.includeLoadsAndRest
            ? [
                { key: 'sets', label: 'Series', width: 8 },
                { key: 'reps', label: 'Reps / Tiempo', width: 13 },
                { key: 'loadKg', label: 'Carga (kg)', width: 10 },
                { key: 'restSec', label: 'Pausa (s)', width: 9 },
                { key: 'rpe', label: 'RPE', width: 7 },
              ]
            : []),
          ...(options.includeTechnicalCues
            ? [{ key: 'cues', label: 'Indicaciones Técnicas', width: 26 }]
            : []),
        ],
        rows,
        checklist: options.includeObjectives
          ? [
              activePlan?.generalObjective
                ? `Objetivo general: ${activePlan.generalObjective}`
                : 'Cumplir objetivo principal del microciclo.',
              ...(activePlan?.specificObjectives || []).slice(0, 5),
            ]
          : undefined,
        notes: options.includeObservations
          ? activePlan?.observations || activeMacro?.observations || ''
          : undefined,
        signatureLabels: ['Director Técnico / Head Coach', 'Preparador Físico', 'Fecha y Sello'],
      },
      {
        orientation: options.orientation,
        includeChecklist: options.includeObjectives,
        includeSignatures: options.includeSignatureBlock,
      }
    );
  };

  const globalSearchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ kind: string; title: string; sub: string; onClick: () => void }> = [];
    proStore.plans
      .filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        results.push({
          kind: 'Plan',
          title: p.name,
          sub: `${p.sport} · ${p.categoryName}`,
          onClick: () => {
            setActivePlanId(p.id);
            setActiveSection('planificaciones');
            setGlobalSearch('');
          },
        })
      );
    store.sessions
      .filter((s) => s.title.toLowerCase().includes(q) || s.objective.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((s) =>
        results.push({
          kind: 'Sesión',
          title: s.title,
          sub: `${s.dateISO} · ${s.categoryName}`,
          onClick: () => {
            setActiveSessionId(s.id);
            setActiveSection('sesiones');
            setGlobalSearch('');
          },
        })
      );
    roster
      .filter((r) => r.fullName.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((r) =>
        results.push({
          kind: 'Deportista',
          title: r.fullName,
          sub: `${r.category} · ${r.legajoCode}`,
          onClick: () => {
            setActiveSection('deportistas');
            setGlobalSearch('');
          },
        })
      );
    return results;
  }, [globalSearch, proStore.plans, roster, store.sessions]);

  const navItems: Array<{
    id: RebuiltPlanningSection;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'resumen', label: 'Resumen', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'planificaciones', label: 'Planificaciones', icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'periodizacion', label: 'Periodización', icon: <Layers className="h-4 w-4" /> },
    { id: 'calendario', label: 'Calendario', icon: <Calendar className="h-4 w-4" /> },
    { id: 'sesiones', label: 'Entrenamientos', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'objetivos_cargas', label: 'Objetivos y Cargas', icon: <Activity className="h-4 w-4" /> },
    { id: 'deportistas', label: 'Seguimiento', icon: <UserCheck className="h-4 w-4" /> },
    { id: 'competencias', label: 'Competencias', icon: <Trophy className="h-4 w-4" /> },
    { id: 'biblioteca', label: 'Biblioteca', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'informes', label: 'Informes', icon: <BarChart3 className="h-4 w-4" /> },
  ];

  const shellCls = isDark ? 'bg-[#0B0E14] text-slate-100' : 'bg-[#F4F7FB] text-slate-900';
  const cardBarCls = isDark
    ? 'bg-[#121722] border-white/[0.08]'
    : 'bg-white border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)]';

  return (
    <div className={`min-h-full p-4 sm:p-6 ${shellCls}`}>
      <div className="mx-auto max-w-[1640px] space-y-4">
        {/* Executive Institutional Header */}
        <div className={`rounded-2xl border p-4 sm:px-5 sm:py-4 ${cardBarCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
                    Planificaciones y Periodización
                  </h1>
                  <HelpInfoButton
                    helpId="planificaciones.workspace"
                    label="Planificaciones y Periodización"
                    size="sm"
                  />
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {saveState === 'saving' ? 'Guardando...' : 'Sincronizado'}
                  </span>
                </div>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Organiza, planifica y da seguimiento al desarrollo deportivo
                </p>
              </div>
            </div>

            {/* Right Action Cluster */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  ref={searchInputRef}
                  value={globalSearch}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Buscar (Ctrl+K)..."
                  className={`w-44 rounded-xl border py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none ${
                    isDark
                      ? 'border-white/[0.10] bg-[#0B0E14] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                />
                {searchFocused && globalSearchMatches.length > 0 && (
                  <div
                    className={`absolute right-0 top-10 z-50 w-72 rounded-xl border p-2 shadow-2xl ${
                      isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-200 bg-white'
                    }`}
                  >
                    {globalSearchMatches.map((m, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={m.onClick}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                          isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold">{m.title}</p>
                          <p className="truncate text-[11px] text-slate-400">{m.sub}</p>
                        </div>
                        <span className="ml-2 text-[10px] font-bold text-blue-600">{m.kind}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {rolePermissions.canCreateEdit && (
                <button
                  type="button"
                  onClick={() => setWizardOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Nueva Planificación
                </button>
              )}

              {/* Plantillas dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setTemplatesMenuOpen((o) => !o);
                    setLibraryMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                    isDark
                      ? 'border-white/[0.12] bg-[#0B0E14] text-slate-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Plantillas
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {templatesMenuOpen && (
                  <div
                    className={`absolute right-0 top-10 z-50 w-56 rounded-xl border p-1.5 shadow-xl ${
                      isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setTemplatesMenuOpen(false);
                        setActiveSection('biblioteca');
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                        isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                      }`}
                    >
                      Ver todas las plantillas ({proStore.templates.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTemplatesMenuOpen(false);
                        setWizardOpen(true);
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                        isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                      }`}
                    >
                      Crear desde plantilla
                    </button>
                  </div>
                )}
              </div>

              {/* Biblioteca dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setLibraryMenuOpen((o) => !o);
                    setTemplatesMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                    isDark
                      ? 'border-white/[0.12] bg-[#0B0E14] text-slate-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Biblioteca
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {libraryMenuOpen && (
                  <div
                    className={`absolute right-0 top-10 z-50 w-56 rounded-xl border p-1.5 shadow-xl ${
                      isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryMenuOpen(false);
                        setActiveSection('biblioteca');
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                        isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                      }`}
                    >
                      Ejercicios, Sesiones y Media
                    </button>
                    {categories[0] && (
                      <button
                        type="button"
                        onClick={() => {
                          setLibraryMenuOpen(false);
                          setCategoryWindowTarget({
                            kind: 'institutional_category',
                            categoryId: categories[0].id,
                            sportId: categories[0].disciplineId,
                          });
                        }}
                        className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                          isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'
                        }`}
                      >
                        Explorador por Categoría
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveSection('informes')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'border-white/[0.12] bg-[#0B0E14] text-slate-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Informes
              </button>

              {undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                    isDark ? 'border-white/[0.12]' : 'border-slate-200 bg-white'
                  }`}
                  title="Deshacer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
              )}

              <BulkImportButton moduleId="ejercicios_planificaciones" variant="light" />

              {rolePermissions.canUseAI && (
                <button
                  type="button"
                  onClick={() => setAiModalOpen(true)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                    isDark
                      ? 'border-blue-500/30 bg-blue-500/10 text-blue-300'
                      : 'border-blue-200 bg-blue-50 text-blue-700'
                  }`}
                  title="Asistente IA (con confirmación)"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>
              )}

              {rolePermissions.canExport && (
                <button
                  type="button"
                  onClick={() => setExportModalOpen(true)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                    isDark ? 'border-white/[0.12]' : 'border-slate-200 bg-white'
                  }`}
                  title="Exportar"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Tab Strip matching reference + sidebar toggle */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5 border-slate-200/80 dark:border-white/[0.08]">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSidebarExpanded((v) => !v)}
                className={`hidden lg:inline-flex items-center justify-center rounded-lg p-1.5 mr-1 ${
                  isDark ? 'text-slate-400 hover:bg-white/[0.06]' : 'text-slate-500 hover:bg-slate-100'
                }`}
                title="Alternar menú lateral del módulo"
              >
                {sidebarExpanded ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )}
              </button>
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 border-b-2 ${
                      active
                        ? 'border-blue-600 text-blue-600'
                        : isDark
                        ? 'border-transparent text-slate-400 hover:text-slate-200'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Body Layout: Optional Module Sidebar + Active Section View */}
        <div className="flex gap-4 items-start">
          {sidebarExpanded && (
            <aside
              className={`hidden lg:block w-56 shrink-0 rounded-2xl border p-3 space-y-1 ${cardBarCls}`}
            >
              <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Navegación del Módulo
              </p>
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-blue-600 text-white'
                        : isDark
                        ? 'text-slate-300 hover:bg-white/[0.05]'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </aside>
          )}

          <div className="min-w-0 flex-1">
            {activeSection === 'resumen' && (
              <PlanningExecutiveSummary
                isDark={isDark}
                todayISO={todayISO}
                store={store}
                proStore={proStore}
                activePlan={activePlan}
                objectives={hubV3.objectives}
                competitions={hubV3.competitions}
                externalCompetitions={externalCompetitions}
                evaluationLinks={hubV3.evaluationLinks}
                alerts={computedAlerts}
                roster={roster}
                disciplines={disciplines}
                allCategories={allCategories}
                onSelectPlan={(id) => setActivePlanId(id)}
                onSelectSession={(id) => {
                  setActiveSessionId(id);
                  setActiveSection('sesiones');
                }}
                onNavigateSection={(sec) =>
                  setActiveSection(sec as RebuiltPlanningSection)
                }
                onOpenWizard={() => setWizardOpen(true)}
                onQuickCreateSession={(dt) => handleCreateSessionOnDate(dt || todayISO)}
                onDuplicatePlan={handleDuplicatePlan}
                onOpenExportModal={() => setExportModalOpen(true)}
                onResolveAlert={(key) => {
                  setHubV3((prev) => ({
                    ...prev,
                    resolvedAlerts: {
                      ...prev.resolvedAlerts,
                      [key]: { resolvedAtISO: new Date().toISOString(), resolvedBy: actorName },
                    },
                  }));
                }}
              />
            )}

            {activeSection === 'planificaciones' && (
              <PlanningCenterHub
                isDark={isDark}
                plans={proStore.plans}
                activePlan={activePlan}
                disciplines={disciplines}
                allCategories={allCategories}
                roster={roster}
                staff={staff}
                versions={proStore.versions}
                auditLogs={hubV3.auditLogs}
                canCreateEdit={rolePermissions.canCreateEdit}
                canDelete={rolePermissions.canDelete}
                canExport={rolePermissions.canExport}
                onSelectPlan={(id) => setActivePlanId(id)}
                onOpenWizard={() => setWizardOpen(true)}
                onUpdatePlan={handleUpdatePlan}
                onDuplicatePlan={handleDuplicatePlan}
                onDeletePlan={handleDeletePlan}
                onCreateSnapshot={createVersionSnapshot}
                onRestoreVersion={(ver) => {
                  requestDoubleConfirm({
                    title: `Restaurar versión v${ver.versionNumber}`,
                    description: `Se restaurará "${ver.label}" (${ver.createdAtISO.slice(0, 10)}).`,
                    confirmLabel: 'Restaurar',
                    onConfirm: () => {
                      pushUndo();
                      setProStore((prev) => ({
                        ...prev,
                        plans: structuredClone(ver.snapshot.plans),
                      }));
                      setStore({
                        macrocycles: structuredClone(ver.snapshot.macrocycles),
                        mesocycles: structuredClone(ver.snapshot.mesocycles),
                        microcycles: structuredClone(ver.snapshot.microcycles),
                        sessions: structuredClone(ver.snapshot.sessions),
                      });
                    },
                  });
                }}
                onOpenExportModal={() => setExportModalOpen(true)}
                onShareWithStaff={(planId, coachNames) => {
                  handleUpdatePlan(planId, { sharedWithCoaches: coachNames });
                  addNotification({
                    title: 'Planificación compartida',
                    body: `Compartida con ${coachNames.length} integrantes del cuerpo técnico.`,
                    level: 'info',
                    moduleId: 'planificaciones',
                  });
                }}
              />
            )}

            {activeSection === 'periodizacion' && (
              <PeriodizationTimelineStudio
                isDark={isDark}
                todayISO={todayISO}
                plans={proStore.plans}
                activePlan={activePlan}
                macrocycles={store.macrocycles}
                mesocycles={store.mesocycles}
                microcycles={store.microcycles}
                sessions={store.sessions}
                executions={proStore.executions}
                competitions={hubV3.competitions}
                staff={staff}
                allCategories={allCategories}
                activeMacroId={activeMacro?.id || ''}
                activeMicroId={activeMicro?.id || ''}
                canCreateEdit={rolePermissions.canCreateEdit}
                canDelete={rolePermissions.canDelete}
                onSelectMacro={(id) => setActiveMacroId(id)}
                onSelectMicro={(id) => setActiveMicroId(id)}
                onCreateMacro={(macro) => {
                  pushUndo();
                  setStore((prev) => ({ ...prev, macrocycles: [macro, ...prev.macrocycles] }));
                  if (activePlan) handleUpdatePlan(activePlan.id, { macrocycleId: macro.id });
                }}
                onUpdateMacro={(id, patch) =>
                  setStore((prev) => ({
                    ...prev,
                    macrocycles: prev.macrocycles.map((m) => (m.id === id ? { ...m, ...patch } : m)),
                  }))
                }
                onCreateMeso={(meso) => {
                  pushUndo();
                  setStore((prev) => ({ ...prev, mesocycles: [...prev.mesocycles, meso] }));
                }}
                onUpdateMeso={(id, patch) =>
                  setStore((prev) => ({
                    ...prev,
                    mesocycles: prev.mesocycles.map((m) => (m.id === id ? { ...m, ...patch } : m)),
                  }))
                }
                onDeleteMeso={(id) =>
                  setStore((prev) => ({
                    ...prev,
                    mesocycles: prev.mesocycles.filter((m) => m.id !== id),
                  }))
                }
                onCreateMicro={(micro) => {
                  pushUndo();
                  setStore((prev) => ({ ...prev, microcycles: [...prev.microcycles, micro] }));
                }}
                onUpdateMicro={(id, patch) =>
                  setStore((prev) => ({
                    ...prev,
                    microcycles: prev.microcycles.map((m) => (m.id === id ? { ...m, ...patch } : m)),
                  }))
                }
                onDeleteMicro={(id) =>
                  setStore((prev) => ({
                    ...prev,
                    microcycles: prev.microcycles.filter((m) => m.id !== id),
                  }))
                }
                onAutoGenerateMicroSessions={handleAutoGenerateMicroSessions}
                onSaveMesoToLibrary={(meso) =>
                  handleAddResourceToV3({
                    id: `res_meso_${Date.now()}`,
                    kind: 'mesociclo',
                    title: meso.name,
                    discipline: activePlan?.sport || 'General',
                    categoryName: activePlan?.categoryName || 'General',
                    description: meso.objective,
                    tags: meso.physicalCapacities || [meso.phase],
                    isFavorite: false,
                    payload: meso as unknown as Record<string, unknown>,
                    createdBy: actorName,
                    createdAtISO: new Date().toISOString(),
                  })
                }
                onSaveMicroToLibrary={(mic) =>
                  handleAddResourceToV3({
                    id: `res_micro_${Date.now()}`,
                    kind: 'microciclo',
                    title: mic.name,
                    discipline: activePlan?.sport || 'General',
                    categoryName: activePlan?.categoryName || 'General',
                    description: `${mic.microType} · ${mic.targetLoadAu} AU`,
                    tags: mic.physicalCapacities || [mic.microType],
                    isFavorite: false,
                    payload: mic as unknown as Record<string, unknown>,
                    createdBy: actorName,
                    createdAtISO: new Date().toISOString(),
                  })
                }
                onNavigateToSessions={(microId) => {
                  setActiveMicroId(microId);
                  setActiveSection('sesiones');
                }}
              />
            )}

            {activeSection === 'calendario' && (
              <PlanningCalendarWorkspace
                isDark={isDark}
                todayISO={todayISO}
                plans={proStore.plans}
                sessions={store.sessions}
                competitions={hubV3.competitions}
                externalCompetitions={externalCompetitions}
                evaluationLinks={hubV3.evaluationLinks}
                objectives={hubV3.objectives}
                spaces={facilitiesAndBookings.spaces}
                bookingSlots={facilitiesAndBookings.bookingSlots}
                disciplines={disciplines}
                allCategories={allCategories}
                staff={staff}
                canCreateEdit={rolePermissions.canCreateEdit}
                onSelectSession={(id) => setActiveSessionId(id)}
                onOpenSessionInStudio={(id) => {
                  setActiveSessionId(id);
                  setActiveSection('sesiones');
                }}
                onRescheduleSession={handleRescheduleSession}
                onQuickCreateSession={(dt) => handleCreateSessionOnDate(dt)}
                onLinkSessionToTurnos={handleLinkSessionToTurnos}
              />
            )}

            {activeSection === 'sesiones' && (
              <PlanningSessionStudio
                isDark={isDark}
                institutionId={institutionId}
                todayISO={todayISO}
                plans={proStore.plans}
                activePlan={activePlan}
                microcycles={store.microcycles}
                sessions={store.sessions}
                activeSessionId={activeSession?.id || ''}
                exercises={exercises}
                mediaAssets={mediaAssets}
                disciplines={disciplines}
                allCategories={allCategories}
                trainingAreas={trainingAreas}
                spaces={facilitiesAndBookings.spaces}
                staff={staff}
                canCreateEdit={rolePermissions.canCreateEdit}
                canDelete={rolePermissions.canDelete}
                onSelectSession={(id) => setActiveSessionId(id)}
                onCreateSession={(dt) => handleCreateSessionOnDate(dt)}
                onUpdateSession={handleUpdateSession}
                onDuplicateSession={handleDuplicateSession}
                onDeleteSession={handleDeleteSession}
                onPublishToTrainings={handlePublishSessionToTrainings}
                onLinkToTurnos={handleLinkSessionToTurnos}
                onOpenInTrainingLab={handleOpenInTrainingLab}
                onSaveSessionToLibrary={(ses) =>
                  handleAddResourceToV3({
                    id: `res_ses_${Date.now()}`,
                    kind: 'sesion',
                    title: ses.title,
                    discipline: activePlan?.sport || 'General',
                    categoryName: ses.categoryName,
                    description: `${ses.durationMin} min · RPE ${ses.targetRpe} · ${ses.objective}`,
                    tags: [ses.mdTag],
                    isFavorite: false,
                    payload: ses as unknown as Record<string, unknown>,
                    createdBy: actorName,
                    createdAtISO: new Date().toISOString(),
                  })
                }
                onSaveExerciseToLibrary={handleSaveExerciseToLibrary}
                onToggleExerciseFavorite={(id) => {
                  const next = exercises.map((e) =>
                    e.id === id ? { ...e, isFavorite: !e.isFavorite } : e
                  );
                  setExercises(next);
                  saveSharedExercises(institutionId, next);
                }}
                onCreateCustomExercise={(ex) => {
                  const next = [ex, ...exercises];
                  setExercises(next);
                  saveSharedExercises(institutionId, next);
                }}
                onAddMediaAssets={(assets) => {
                  const next = [...assets, ...mediaAssets];
                  setMediaAssets(next);
                  saveLocalMediaAssets(institutionId, next);
                }}
                onOpenMediaPickerForSession={(sesId) =>
                  setMediaPickerTarget({ type: 'session', sessionId: sesId, targetId: sesId })
                }
              />
            )}

            {activeSection === 'objetivos_cargas' && (
              <ObjectivesAndLoadControlView
                isDark={isDark}
                todayISO={todayISO}
                plans={proStore.plans}
                activePlan={activePlan}
                sessions={store.sessions}
                executions={proStore.executions}
                objectives={hubV3.objectives}
                roster={roster}
                staff={staff}
                wellnessLogs={saludData.wellnessLogs}
                sleepLogs={saludData.sleepLogs}
                gpsSessions={saludData.gpsSessions}
                alertConfig={hubV3.alertConfig}
                canCreateEdit={rolePermissions.canCreateEdit}
                canLogExecution={rolePermissions.canLogExecution}
                onAddObjective={(obj) => {
                  setHubV3((prev) => ({
                    ...prev,
                    objectives: [obj, ...prev.objectives],
                    updatedAtISO: new Date().toISOString(),
                  }));
                  appendAudit('Nuevo objetivo', 'objective', obj.id, obj.title, obj.capacity);
                }}
                onUpdateObjective={(id, patch) =>
                  setHubV3((prev) => ({
                    ...prev,
                    objectives: prev.objectives.map((o) =>
                      o.id === id ? { ...o, ...patch, updatedAtISO: new Date().toISOString() } : o
                    ),
                  }))
                }
                onDeleteObjective={(id) =>
                  setHubV3((prev) => ({
                    ...prev,
                    objectives: prev.objectives.filter((o) => o.id !== id),
                  }))
                }
                onUpsertExecution={(exec) => {
                  setProStore((prev) => ({
                    ...prev,
                    executions: [exec, ...prev.executions.filter((e) => e.id !== exec.id)],
                  }));
                  syncProRecordToCloud(
                    'execution',
                    exec.id,
                    exec.sessionTitle,
                    exec.status,
                    exec as unknown as Record<string, unknown>,
                    exec.planId
                  );
                  appendAudit(
                    'Carga registrada',
                    'execution',
                    exec.id,
                    exec.sessionTitle,
                    `${exec.athleteName}: ${exec.actualLoadAu} AU (RPE ${exec.actualRpe})`
                  );
                }}
                onUpdateAlertConfig={(patch) =>
                  setHubV3((prev) => ({
                    ...prev,
                    alertConfig: { ...prev.alertConfig, ...patch },
                  }))
                }
              />
            )}

            {activeSection === 'deportistas' && (
              <AthleteIndividualPlanningView
                isDark={isDark}
                todayISO={todayISO}
                actorName={actorName}
                actorRole={effectiveRole}
                plans={proStore.plans}
                assignments={proStore.assignments}
                sessions={store.sessions}
                executions={proStore.executions}
                objectives={hubV3.objectives}
                evaluationLinks={hubV3.evaluationLinks}
                athleteNotes={hubV3.athleteNotes}
                roster={roster}
                saludEvaluations={saludData.evaluations}
                saludProgressions={saludData.progressions}
                canCreateEdit={rolePermissions.canCreateEdit}
                onAddEvaluationLink={(ev) =>
                  setHubV3((prev) => ({
                    ...prev,
                    evaluationLinks: [ev, ...prev.evaluationLinks],
                  }))
                }
                onUpdateEvaluationLink={(id, patch) =>
                  setHubV3((prev) => ({
                    ...prev,
                    evaluationLinks: prev.evaluationLinks.map((e) =>
                      e.id === id ? { ...e, ...patch } : e
                    ),
                  }))
                }
                onAddAthleteNote={(note) =>
                  setHubV3((prev) => ({
                    ...prev,
                    athleteNotes: [note, ...prev.athleteNotes],
                  }))
                }
                onAddObjective={(obj) =>
                  setHubV3((prev) => ({
                    ...prev,
                    objectives: [obj, ...prev.objectives],
                  }))
                }
              />
            )}

            {activeSection === 'competencias' && (
              <CompetitionsManagerView
                isDark={isDark}
                todayISO={todayISO}
                plans={proStore.plans}
                macrocycles={store.macrocycles}
                mesocycles={store.mesocycles}
                competitions={hubV3.competitions}
                externalCompetitions={externalCompetitions}
                disciplines={disciplines}
                allCategories={allCategories}
                canCreateEdit={rolePermissions.canCreateEdit}
                canDelete={rolePermissions.canDelete}
                onAddCompetition={(comp) => {
                  setHubV3((prev) => ({
                    ...prev,
                    competitions: [comp, ...prev.competitions],
                  }));
                  appendAudit('Nuevo evento competitivo', 'competition', comp.id, comp.title, comp.dateISO);
                }}
                onUpdateCompetition={(id, patch) =>
                  setHubV3((prev) => ({
                    ...prev,
                    competitions: prev.competitions.map((c) =>
                      c.id === id ? { ...c, ...patch, updatedAtISO: new Date().toISOString() } : c
                    ),
                  }))
                }
                onDeleteCompetition={(id) =>
                  setHubV3((prev) => ({
                    ...prev,
                    competitions: prev.competitions.filter((c) => c.id !== id),
                  }))
                }
              />
            )}

            {activeSection === 'biblioteca' && (
              <ResourceLibraryAndTemplatesView
                isDark={isDark}
                institutionId={institutionId}
                userName={actorName}
                templates={proStore.templates}
                resources={hubV3.resources}
                exercises={exercises}
                mediaAssets={mediaAssets}
                mediaFolders={mediaFolders}
                documents={integratedDocuments}
                disciplines={disciplines}
                canCreateEdit={rolePermissions.canCreateEdit}
                canUpload={rolePermissions.canUploadMedia}
                canDelete={rolePermissions.canDelete}
                onUseTemplate={(tpl) => {
                  handleConfirmCreatePlanWizard({
                    name: `${tpl.name} · Copia`,
                    sport: tpl.sport,
                    categoryId: categories[0]?.id || 'cat_1',
                    categoryName: categories[0]?.name || 'Plantel Superior',
                    groupName: 'Principal',
                    season: `Temporada ${new Date().getFullYear()}`,
                    year: new Date().getFullYear(),
                    headCoach: staff[0]?.fullName || actorName,
                    fitnessCoach: staff[1]?.fullName || 'PF',
                    startDateISO: getMondayISO(),
                    endDateISO: addDaysISO(getMondayISO(), 55),
                    generalObjective: tpl.description,
                    template: tpl,
                  });
                }}
                onDeleteTemplate={(id) =>
                  setProStore((prev) => ({
                    ...prev,
                    templates: prev.templates.filter((t) => t.id !== id),
                  }))
                }
                onSavePlanAsTemplate={(name, description, sport) => {
                  const tpl: PlanTemplate = {
                    id: `tpl_${Date.now()}`,
                    name,
                    scope: 'Institucional',
                    sport,
                    level: activePlan?.level || 'Intermedio',
                    planType: activePlan?.planType || 'Grupal',
                    objectiveTags: activePlan?.objectiveTags || [],
                    description: description || activePlan?.generalObjective || '',
                    createdBy: actorName,
                    createdAtISO: new Date().toISOString(),
                    snapshot: {
                      plan: activePlan ? structuredClone(activePlan) : undefined,
                      mesocycles: structuredClone(store.mesocycles.slice(0, 4)),
                      sessions: structuredClone(store.sessions.slice(0, 6)),
                    },
                  };
                  setProStore((prev) => ({ ...prev, templates: [tpl, ...prev.templates] }));
                  syncProRecordToCloud('template', tpl.id, tpl.name, tpl.scope, tpl as unknown as Record<string, unknown>);
                }}
                onToggleExerciseFavorite={(id) => {
                  const next = exercises.map((e) =>
                    e.id === id ? { ...e, isFavorite: !e.isFavorite } : e
                  );
                  setExercises(next);
                  saveSharedExercises(institutionId, next);
                }}
                onOpenExerciseLibrary={() => {
                  if (categories[0]) {
                    setCategoryWindowTarget({
                      kind: 'institutional_category',
                      categoryId: categories[0].id,
                      sportId: categories[0].disciplineId,
                    });
                  }
                }}
                onToggleResourceFavorite={(id) =>
                  setHubV3((prev) => ({
                    ...prev,
                    resources: prev.resources.map((r) =>
                      r.id === id ? { ...r, isFavorite: !r.isFavorite } : r
                    ),
                  }))
                }
                onDeleteResource={(id) =>
                  setHubV3((prev) => ({
                    ...prev,
                    resources: prev.resources.filter((r) => r.id !== id),
                  }))
                }
                onAddResource={handleAddResourceToV3}
                onAddMediaAsset={(asset) => {
                  const next = [asset, ...mediaAssets];
                  setMediaAssets(next);
                  saveLocalMediaAssets(institutionId, next);
                }}
                onUpdateMediaAssetMeta={(assetId, patch) => {
                  const next = mediaAssets.map((m) =>
                    m.id === assetId ? { ...m, ...patch } : m
                  );
                  setMediaAssets(next);
                  saveLocalMediaAssets(institutionId, next);
                  void updatePlanningMediaMetadata(institutionId, assetId, patch);
                }}
                onDeleteMediaAsset={(asset) => {
                  const next = mediaAssets.filter((m) => m.id !== asset.id);
                  setMediaAssets(next);
                  saveLocalMediaAssets(institutionId, next);
                  void deletePlanningMediaAsset(institutionId, asset);
                }}
                onCreateMediaFolder={(name) => {
                  const f: MediaFolder = {
                    id: `fld_${Date.now()}`,
                    institutionId,
                    name,
                    color: '#2563EB',
                    createdAtISO: new Date().toISOString(),
                  };
                  const next = [...mediaFolders, f];
                  setMediaFolders(next);
                  saveMediaFolders(institutionId, next);
                }}
              />
            )}

            {activeSection === 'informes' && (
              <ReportsAlertsGovernanceView
                isDark={isDark}
                institutionName={activeInstitution.name}
                plans={proStore.plans}
                sessions={store.sessions}
                executions={proStore.executions}
                objectives={hubV3.objectives}
                evaluationLinks={hubV3.evaluationLinks}
                roster={roster}
                alerts={computedAlerts}
                permissions={proStore.permissions}
                auditLogs={hubV3.auditLogs}
                disciplines={disciplines}
                allCategories={allCategories}
                canExport={rolePermissions.canExport}
                canManagePermissions={canManagePermissions}
                onResolveAlert={(key) =>
                  setHubV3((prev) => ({
                    ...prev,
                    resolvedAlerts: {
                      ...prev.resolvedAlerts,
                      [key]: { resolvedAtISO: new Date().toISOString(), resolvedBy: actorName },
                    },
                  }))
                }
                onNavigateSection={(sec) =>
                  setActiveSection(sec as RebuiltPlanningSection)
                }
                onUpdatePermission={(role, field, value) => {
                  if (!canManagePermissions) return;
                  setProStore((prev) => ({
                    ...prev,
                    permissions: prev.permissions.map((p) =>
                      p.role === role ? { ...p, [field]: value } : p
                    ),
                  }));
                }}
                onOpenSessionsExportModal={() => setExportModalOpen(true)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <PlanCreationWizardModal
        isOpen={wizardOpen}
        isDark={isDark}
        disciplines={disciplines}
        categories={allCategories.filter((c) => getEffectiveArchiveStatus(c) === 'active')}
        staff={staff}
        templates={proStore.templates}
        onClose={() => setWizardOpen(false)}
        onConfirmCreate={handleConfirmCreatePlanWizard}
      />

      <MediaPickerModal
        isOpen={Boolean(mediaPickerTarget)}
        isDark={isDark}
        assets={mediaAssets}
        selectedAssetIds={
          mediaPickerTarget
            ? store.sessions.find((s) => s.id === mediaPickerTarget.sessionId)?.mediaAssetIds || []
            : []
        }
        onClose={() => setMediaPickerTarget(null)}
        onToggleAsset={handleToggleMediaTarget}
        onGoToMediaCenter={() => setActiveSection('biblioteca')}
      />

      <PlanningAIAssistantModal
        isOpen={aiModalOpen}
        isDark={isDark}
        institutionName={activeInstitution.name}
        userKey={user?.uid || user?.officialId || 'default'}
        activePlan={activePlan}
        activeSession={activeSession}
        initialAction="draft_session"
        initialPrompt=""
        onClose={() => setAiModalOpen(false)}
        onConfirmApplySession={handleConfirmAISession}
        onConfirmApplyObjectives={handleConfirmAIObjectives}
      />

      <PlanningExportModal
        isOpen={exportModalOpen}
        isDark={isDark}
        institutionName={activeInstitution.name}
        institutionInitials={activeInstitution.crestInitials}
        institutionPrimaryColor={activeInstitution.primaryColor}
        institutionLogoUrl={activeInstitution.logoUrl}
        activePlan={activePlan}
        activeMacro={activeMacro}
        activeMicro={activeMicro}
        activeSession={activeSession}
        allSessions={store.sessions}
        mediaAssets={mediaAssets}
        onClose={() => setExportModalOpen(false)}
        onPrintDirect={handlePrintDirect}
      />

      {printPreviewPayload &&
        typeof document !== 'undefined' &&
        createPortal(
          <div id="sportpro-planning-print-root" className="hidden p-8 text-black">
            {printPreviewPayload.options.includeCrestAndInstitution && (
              <div className="mb-6 border-b-2 border-black pb-3">
                <h1 className="text-2xl font-bold uppercase">{activeInstitution.name}</h1>
                <p className="text-sm font-semibold">
                  {activePlan?.name || activeMacro?.title || 'Planificación Deportiva'}
                </p>
              </div>
            )}
            {printPreviewPayload.sessions.map((ses) => (
              <div key={ses.id} className="mb-6 break-inside-avoid">
                <h2 className="mb-1 border-b border-gray-400 pb-1 text-base font-bold">
                  {ses.dateISO} ({ses.dayLabel}) · {ses.title} ({ses.durationMin} min · RPE {ses.targetRpe})
                </h2>
                <p className="mb-2 text-xs">{ses.objective}</p>
              </div>
            ))}
          </div>,
          document.body
        )}

      <CategoryExercisesFullWindow
        isOpen={Boolean(categoryWindowTarget)}
        isDark={isDark}
        target={categoryWindowTarget}
        exercises={exercises}
        mediaAssets={mediaAssets}
        disciplines={disciplines}
        categories={allCategories}
        areas={trainingAreas}
        collections={exerciseProMeta.collections}
        progressions={exerciseProMeta.progressions}
        variants={exerciseProMeta.variants}
        useExerciseLabel={
          activeSession ? `+ Agregar a "${activeSession.title}"` : 'Ir a Sesiones'
        }
        onClose={() => setCategoryWindowTarget(null)}
        onToggleFavorite={(id) => {
          const next = exercises.map((e) =>
            e.id === id ? { ...e, isFavorite: !e.isFavorite } : e
          );
          setExercises(next);
          saveSharedExercises(institutionId, next);
        }}
        onBindToCategory={(exerciseId: string, binding: CategoryAreaBinding) => {
          const next = exercises.map((e) => {
            if (e.id !== exerciseId) return e;
            const prevBindings = normalizeBindings(e);
            const exists = prevBindings.some(
              (b) => b.categoryId === binding.categoryId && (b.areaId || '') === (binding.areaId || '')
            );
            return {
              ...e,
              categoryBindings: exists ? prevBindings : [...prevBindings, binding],
            };
          });
          setExercises(next);
          saveSharedExercises(institutionId, next);
        }}
        onCreateNewInContext={(ctx) => {
          setCategoryWindowTarget(null);
          navigateWithContext({
            targetModuleId: 'ejercicios',
            sportId: ctx.sportId || undefined,
            categoryId: ctx.categoryId || undefined,
            action: 'create_exercise',
          });
        }}
        onUseExercise={(ex) => {
          if (activeSession) {
            handleUpdateSession(activeSession.id, {
              exercises: [
                ...activeSession.exercises,
                {
                  id: `slot_${Date.now()}`,
                  exerciseId: ex.id,
                  exerciseName: ex.name,
                  blockType: ex.blockType,
                  setsReps: ex.targetMetric || '3x10',
                  durationMin: ex.defaultDurationMin || 15,
                  intensityRpe: ex.defaultRpe || 6,
                  notes: ex.instructions || '',
                },
              ],
            });
            setCategoryWindowTarget(null);
            setActiveSection('sesiones');
          }
        }}
      />
    </div>
  );
};
