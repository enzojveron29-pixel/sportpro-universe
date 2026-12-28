import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileSpreadsheet,
  History,
  Lock,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  UploadCloud,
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
import { useSportPro } from '../../../context/SportProContext';
import {
  ATHLONIX_STAGE8_CAPABILITIES,
  ATHLONIX_STAGE8_CATEGORIES,
  Ax08CapabilityProfile,
  Ax08CategoryId,
  STAGE8_BRANCH_FORMAT_MANUALS,
  STAGE8_CLOSING_CHECKLIST_ITEMS,
  STAGE8_GYM_BUDGET_AREAS,
  STAGE8_LOCAL_ANALYTICS_NOTICE,
  STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE8_OPENING_CHECKLIST_ITEMS,
  STAGE8_PLAN_TEMPLATES,
  getStage8Capability,
} from '../../../data/athlonixStage8Catalog';
import {
  analyzeIdleEquipmentPure,
  appendStage8CorrectionOnServer,
  appendStage8CorrectionPure,
  applyGymPlanChangeToStore,
  buildStage8BatchPreviewPure,
  calculateBranchProfitabilityPure,
  calculateBusinessCapacityPure,
  calculateClassQuotaByAreaPure,
  calculateExecutiveDeviationPure,
  calculateInactivityAndChurnRiskPure,
  calculatePlanProrationPure,
  canSyncStage8ToFirestore,
  canWriteStage8RecordPure,
  closeAndLockStage8RecordPure,
  compareWeekdayDemandPure,
  computeCohortRetentionMatrixPure,
  computeStage8AnalyticsPure,
  computeStage8DerivedMetricsPure,
  deleteStage8RecordFromFirestore,
  evaluateFreezeAllowancePure,
  evaluateStage8AccessPure,
  executeStage8BulkServer,
  exportStage8MinimizedCSV,
  exportStage8MinimizedPDF,
  fetchStage8ServerRecords,
  isDerivedViewerStage8Pure,
  isGymOpsStaffStage8Pure,
  isLeadershipStage8Pure,
  loadGymOperationalBridge,
  loadStage8LocalRecords,
  lockStage8RecordOnServer,
  predictSlotCongestionPure,
  pushGymAreaBudgetToFinanzas,
  sanitizeStage8RecordForViewerPure,
  saveStage8LocalRecords,
  saveStage8ServerRecord,
  subscribeStage8RecordsFromFirestore,
  transitionStage8WorkflowPure,
  upsertStage8RecordToFirestore,
  validateStage8DraftPure,
  type Stage8BatchPreviewResult,
  type Stage8BatchRowInput,
  type Stage8OperationalBridgeSnapshot,
  type Stage8Record,
} from '../../../lib/athlonixStage8Service';
import type { GymMembershipPlan } from '../../../lib/instalacionesUtils';

interface Stage8CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax08CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-400',
};

export const Stage8CapabilityWorkbench: React.FC<Stage8CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Negocio, Operación, Aforo, Calidad, Comercial, Sucursales y Retención de Gimnasios',
  subtitle = 'Suite operativa y gerencial determinística integrada con espacios, máquinas Smart QR, membresías, turnos, RRHH y finanzas en ARS$.',
}) => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    activeMembership,
    activeAx02Role,
    theme,
    addNotification,
    logAudit,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;
  const currency = activeInstitution.currency || 'ARS$';
  const viewerUid = user?.uid || `dev_${effectiveRole.toLowerCase()}`;
  const viewerName = user?.displayName || effectiveRole;
  const viewerAx02Code = activeAx02Role?.code || activeMembership?.ax02RoleCode;

  const isDerivedViewer = isDerivedViewerStage8Pure(viewerAx02Code);
  const isLeader = isLeadershipStage8Pure(effectiveRole, viewerAx02Code);
  const isStaff = isGymOpsStaffStage8Pure(effectiveRole, viewerAx02Code);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE8_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      const catIds = new Set(
        ATHLONIX_STAGE8_CAPABILITIES.filter((cap) => lockedCapabilityCodes.includes(cap.code)).map(
          (cap) => cap.categoryId
        )
      );
      return ATHLONIX_STAGE8_CATEGORIES.filter((c) => catIds.has(c.id));
    }
    return ATHLONIX_STAGE8_CATEGORIES;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const scopedCapabilities = useMemo(() => {
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      return ATHLONIX_STAGE8_CAPABILITIES.filter((cap) => lockedCapabilityCodes.includes(cap.code));
    }
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE8_CAPABILITIES.filter((cap) => defaultCategoryIds.includes(cap.categoryId));
    }
    return ATHLONIX_STAGE8_CAPABILITIES;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const [viewMode, setViewMode] = useState<
    'operacion' | 'aforo_operacion' | 'comercial_planes' | 'sedes_equipo_retencion' | 'auditoria'
  >('operacion');
  const [selectedCategoryId, setSelectedCategoryId] = useState<Ax08CategoryId | 'ALL'>(() =>
    defaultCategoryIds && defaultCategoryIds.length === 1 ? defaultCategoryIds[0] : 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    () => scopedCapabilities[0]?.code || 'AX-08-001'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const [records, setRecords] = useState<Stage8Record[]>(() => loadStage8LocalRecords(instId));
  const [bridge, setBridge] = useState<Stage8OperationalBridgeSnapshot>(() =>
    loadGymOperationalBridge(instId)
  );
  const [loadingServer, setLoadingServer] = useState(false);
  const [bannerFeedback, setBannerFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);

  // Sync local bridge stores when underlying modules update
  useEffect(() => {
    const refreshBridge = () => setBridge(loadGymOperationalBridge(instId));
    refreshBridge();
    window.addEventListener('sportpro-instalaciones-updated', refreshBridge);
    window.addEventListener('sportpro-finanzas-updated', refreshBridge);
    return () => {
      window.removeEventListener('sportpro-instalaciones-updated', refreshBridge);
      window.removeEventListener('sportpro-finanzas-updated', refreshBridge);
    };
  }, [instId]);

  useEffect(() => {
    setRecords(loadStage8LocalRecords(instId));
    let cancelled = false;
    setLoadingServer(true);
    void fetchStage8ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    })
      .then((serverRecs) => {
        if (cancelled || !serverRecs || serverRecs.length === 0) return;
        setRecords((prev) => {
          const byId = new Map<string, Stage8Record>();
          prev.forEach((r) => byId.set(r.id, r));
          serverRecs.forEach((r) => byId.set(r.id, r));
          const merged = Array.from(byId.values()).sort((a, b) =>
            b.updatedAtISO.localeCompare(a.updatedAtISO)
          );
          saveStage8LocalRecords(instId, merged);
          return merged;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingServer(false);
      });

    const unsub = canSyncStage8ToFirestore()
      ? subscribeStage8RecordsFromFirestore(instId, (fsRecs) => {
          if (cancelled || fsRecs.length === 0) return;
          setRecords((prev) => {
            const byId = new Map<string, Stage8Record>();
            prev.forEach((r) => byId.set(r.id, r));
            fsRecs.forEach((r) => byId.set(r.id, r));
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.updatedAtISO.localeCompare(a.updatedAtISO)
            );
            saveStage8LocalRecords(instId, merged);
            return merged;
          });
        })
      : () => {};

    return () => {
      cancelled = true;
      unsub();
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  const visibleRecords = useMemo(
    () =>
      records
        .map((r) =>
          sanitizeStage8RecordForViewerPure(r, {
            uid: viewerUid,
            institutionId: instId,
            role: effectiveRole,
            ax02Code: viewerAx02Code,
          })
        )
        .filter((r): r is Stage8Record => Boolean(r)),
    [records, viewerUid, instId, effectiveRole, viewerAx02Code]
  );

  const selectedCap: Ax08CapabilityProfile = useMemo(
    () => getStage8Capability(selectedCapCode) || scopedCapabilities[0] || ATHLONIX_STAGE8_CAPABILITIES[0],
    [selectedCapCode, scopedCapabilities]
  );

  const filteredCapOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedCapabilities.filter((c) => {
      if (selectedCategoryId !== 'ALL' && c.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [scopedCapabilities, selectedCategoryId, searchQuery]);

  // Adaptive Form State
  const [sedeName, setSedeName] = useState(
    () => bridge.spaces[0]?.venue || `${activeInstitution.name} · Sede Central`
  );
  const [disciplineOrService, setDisciplineOrService] = useState('Musculación & Smart Gym');
  const [responsibleName, setResponsibleName] = useState(() => bridge.staff[0]?.fullName || viewerName);
  const [memberName, setMemberName] = useState('');
  const [isMinorSubject, setIsMinorSubject] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [photoReferenceUrl, setPhotoReferenceUrl] = useState('');
  const [payloadDraft, setPayloadDraft] = useState<Record<string, unknown>>({});

  useEffect(() => {
    const defaults: Record<string, unknown> = {};
    for (const f of selectedCap.fields) {
      if (f.type === 'checkbox') defaults[f.key] = false;
      else if (f.type === 'select' && f.options?.length) defaults[f.key] = f.options[0];
      else if (f.type === 'date') defaults[f.key] = new Date().toISOString().slice(0, 10);
      else if (f.type === 'time') defaults[f.key] = '18:00';
      else defaults[f.key] = '';
    }
    setPayloadDraft(defaults);
  }, [selectedCap.code, selectedCap.fields]);

  const liveDerived = useMemo(
    () => computeStage8DerivedMetricsPure(selectedCap.code, payloadDraft),
    [selectedCap.code, payloadDraft]
  );

  const canWriteSelected = canWriteStage8RecordPure(
    { uid: viewerUid, institutionId: instId, role: effectiveRole, ax02Code: viewerAx02Code },
    selectedCap
  );

  // Lock & Amendment Modals
  const [amendmentModalRec, setAmendmentModalRec] = useState<Stage8Record | null>(null);
  const [amendmentReason, setAmendmentReason] = useState('');
  const [amendmentText, setAmendmentText] = useState('');
  const [historyModalRec, setHistoryModalRec] = useState<Stage8Record | null>(null);

  // Bulk Batch Modal
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchJsonText, setBatchJsonText] = useState('');
  const [batchPreview, setBatchPreview] = useState<Stage8BatchPreviewResult | null>(null);
  const [batchIdempotencyKey, setBatchIdempotencyKey] = useState(() => `ax08_batch_${Date.now()}`);

  // Interactive Tools States
  // Tab 2: Capacidad & Operación
  const [openingChecks, setOpeningChecks] = useState<Record<string, boolean>>({});
  const [closingChecks, setClosingChecks] = useState<Record<string, boolean>>({});
  const [capCalcInput, setCapCalcInput] = useState({
    usableM2: 480,
    simultaneousCap: 85,
    weeklyVisitsPerMember: 3,
    activeMembersCurrent: Math.max(bridge.gymMembers.length * 45, 520),
  });
  const [congestionInput, setCongestionInput] = useState({
    targetDay: 'Lunes',
    timeWindow: '18:00-21:00',
    historicalAvgUsers: 68,
    roomCapacity: 80,
  });
  const [classQuotaInput, setClassQuotaInput] = useState({
    roomM2: 75,
    disciplineType: 'Funcional / HIIT (4.5 m²/pax)',
    instructorBufferM2: 8,
  });
  const [weekdayVisits, setWeekdayVisits] = useState({
    mondayVisits: 340,
    tuesdayVisits: 325,
    wednesdayVisits: 298,
    thursdayVisits: 280,
    fridayVisits: 245,
    weekendVisits: 270,
  });

  // Tab 3: Comercial, Planes, Prorrateo & Freeze
  const [selectedPlanIdx, setSelectedPlanIdx] = useState(0);
  const [prorationMemberId, setProrationMemberId] = useState(() => bridge.gymMembers[0]?.id || '');
  const [prorationTargetPlan, setProrationTargetPlan] = useState<GymMembershipPlan>('Full Smart Gym');
  const [prorationCurrentFee, setProrationCurrentFee] = useState(34000);
  const [prorationNewFee, setProrationNewFee] = useState(48000);
  const [prorationDaysLeft, setProrationDaysLeft] = useState(16);
  const [freezeDaysRequested, setFreezeDaysRequested] = useState(15);
  const [freezeDaysUsedYear, setFreezeDaysUsedYear] = useState(0);

  // Tab 4: Sucursales, Retención & Presupuestos
  const [inactivityRuleDays, setInactivityRuleDays] = useState(10);
  const [budgetArea, setBudgetArea] = useState(STAGE8_GYM_BUDGET_AREAS[0]);
  const [budgetAssigned, setBudgetAssigned] = useState(1250000);
  const [budgetSpent, setBudgetSpent] = useState(1120000);

  const capCapacityRes = useMemo(() => calculateBusinessCapacityPure(capCalcInput), [capCalcInput]);
  const congestionRes = useMemo(() => predictSlotCongestionPure(congestionInput), [congestionInput]);
  const classQuotaRes = useMemo(() => calculateClassQuotaByAreaPure(classQuotaInput), [classQuotaInput]);
  const idleAnalysis = useMemo(() => analyzeIdleEquipmentPure(bridge.smartMachines), [bridge.smartMachines]);
  const weekdayComp = useMemo(() => compareWeekdayDemandPure(weekdayVisits), [weekdayVisits]);
  const weekdayChartData = useMemo(
    () => [
      { day: 'Lun', visitas: weekdayVisits.mondayVisits },
      { day: 'Mar', visitas: weekdayVisits.tuesdayVisits },
      { day: 'Mié', visitas: weekdayVisits.wednesdayVisits },
      { day: 'Jue', visitas: weekdayVisits.thursdayVisits },
      { day: 'Vie', visitas: weekdayVisits.fridayVisits },
      { day: 'Sáb-Dom', visitas: Math.round(weekdayVisits.weekendVisits / 2) },
    ],
    [weekdayVisits]
  );

  const prorationRes = useMemo(
    () =>
      calculatePlanProrationPure({
        currentPlanFeeARS: prorationCurrentFee,
        newPlanFeeARS: prorationNewFee,
        daysRemainingInCycle: prorationDaysLeft,
      }),
    [prorationCurrentFee, prorationNewFee, prorationDaysLeft]
  );

  const activeTemplatePlan = STAGE8_PLAN_TEMPLATES[selectedPlanIdx] || STAGE8_PLAN_TEMPLATES[0];
  const freezeRes = useMemo(
    () =>
      evaluateFreezeAllowancePure({
        requestedDays: freezeDaysRequested,
        minFreezeDays: 7,
        maxFreezeDaysYear: activeTemplatePlan.maxFreezeDaysPerYear,
        usedFreezeDaysYear: freezeDaysUsedYear,
        freezeAdminFeeARS: 3500,
      }),
    [freezeDaysRequested, activeTemplatePlan.maxFreezeDaysPerYear, freezeDaysUsedYear]
  );

  const memberChurnRisks = useMemo(() => {
    return bridge.gymMembers.map((m, idx) => {
      const pseudoDaysSinceVisit =
        m.status === 'Congelado' ? 20 : m.status === 'Vencido' ? 18 : 3 + ((idx * 5) % 16);
      const baseline = Math.max(8, m.monthlyVisits + (idx % 2 === 0 ? 4 : 1));
      const risk = calculateInactivityAndChurnRiskPure({
        daysSinceLastVisit: pseudoDaysSinceVisit,
        inactivityRuleDays,
        baselineMonthlyVisits: baseline,
        recentMonthlyVisits: m.monthlyVisits,
        daysLatePayment: m.status === 'Vencido' ? 12 : m.status === 'Por Vencer' ? 2 : 0,
        isFrozen: m.status === 'Congelado',
      });
      return { member: m, daysSinceVisit: pseudoDaysSinceVisit, baseline, ...risk };
    });
  }, [bridge.gymMembers, inactivityRuleDays]);

  const cohortMatrix = useMemo(
    () =>
      computeCohortRetentionMatrixPure([
        { cohortMonth: '2026-06', initialMembersCount: 64, retainedM1: 54, retainedM3: 43, retainedM6: 35 },
        { cohortMonth: '2026-08', initialMembersCount: 72, retainedM1: 63, retainedM3: 51, retainedM6: 41 },
        { cohortMonth: '2026-10', initialMembersCount: 80, retainedM1: 71, retainedM3: 60, retainedM6: 0 },
      ]),
    []
  );

  const budgetDeviation = useMemo(
    () =>
      calculateExecutiveDeviationPure({
        plannedValue: budgetAssigned,
        actualValue: budgetSpent,
        higherIsBetter: false,
      }),
    [budgetAssigned, budgetSpent]
  );

  const analytics = useMemo(() => computeStage8AnalyticsPure(visibleRecords), [visibleRecords]);

  const surfaceCls =
    'sp-modern-shell text-[var(--sp-text)]';
  const subCardCls =
    'rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] text-[var(--sp-text)]';
  const inputCls =
    'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';

  const notify = (type: 'ok' | 'error', message: string) => {
    setBannerFeedback({ type, message });
    window.setTimeout(() => {
      setBannerFeedback((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateStage8DraftPure({
      cap: selectedCap,
      payload: payloadDraft,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      sedeName,
      disciplineOrService,
      responsibleName,
      isMinor: isMinorSubject,
      guardianVerified,
      guardianConsentVerified,
      photoReferenceUrl,
    });
    if (!check.ok) {
      notify('error', check.errors.join(' '));
      return;
    }

    const nowISO = new Date().toISOString();
    const newRecord: Stage8Record = {
      id: `ax08_${selectedCap.code}_${Date.now()}`,
      institutionId: instId,
      ax08Code: selectedCap.code,
      categoryId: selectedCap.categoryId,
      sedeName: sedeName.trim() || 'Sucursal Central',
      disciplineOrService: disciplineOrService.trim() || selectedCap.title,
      responsibleName: responsibleName.trim() || viewerName,
      memberName: memberName.trim() || undefined,
      status: selectedCap.workflowStates[0],
      privacyTier: selectedCap.privacyTier,
      protectionLevel: selectedCap.protectionLevel,
      isMinor: isMinorSubject,
      guardianVerified,
      guardianConsentVerified,
      leadershipApproved: isLeader,
      approvedByName: isLeader ? viewerName : undefined,
      photoReferenceUrl: photoReferenceUrl.trim() || undefined,
      isLocked: false,
      payload: { ...payloadDraft },
      derivedMetrics: computeStage8DerivedMetricsPure(selectedCap.code, payloadDraft),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'ALTA_REGISTRO',
          summary: selectedCap.title,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    const serverRes = await saveStage8ServerRecord({
      record: newRecord,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!serverRes.ok) {
      notify('error', serverRes.error || 'Error guardando en servidor.');
      return;
    }

    const finalRec = serverRes.record || newRecord;
    const nextList = [finalRec, ...records];
    setRecords(nextList);
    saveStage8LocalRecords(instId, nextList);
    void upsertStage8RecordToFirestore(instId, finalRec);

    logAudit(`Registro ${selectedCap.title}`, selectedCap.hostModuleId, `${selectedCap.title} · ${sedeName}`);
    addNotification({
      title: 'Registro guardado',
      body: `${selectedCap.title} · ${finalRec.derivedMetrics?.summaryLabel || finalRec.status}`,
      level: 'info',
      moduleId: selectedCap.hostModuleId,
    });
    notify('ok', `${selectedCap.title} guardado y sincronizado correctamente.`);
  };

  const handleTransitionStatus = async (rec: Stage8Record, nextStatus: string) => {
    const res = transitionStage8WorkflowPure({
      record: rec,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      notify('error', res.error || 'No se pudo cambiar el estado.');
      return;
    }

    const nextList = records.map((r) => (r.id === rec.id ? res.record! : r));
    setRecords(nextList);
    saveStage8LocalRecords(instId, nextList);
    void upsertStage8RecordToFirestore(instId, res.record);
    try {
      await fetch(`/api/stage8/records/${encodeURIComponent(rec.id)}/transition`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          institutionId: instId,
          nextStatus,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          actorAx02RoleCode: viewerAx02Code,
        }),
      });
    } catch {
      // local/firestore synced
    }
    notify('ok', `Registro actualizado a estado "${nextStatus}".`);
  };

  const handleLockRecord = async (rec: Stage8Record) => {
    const localRes = closeAndLockStage8RecordPure({
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!localRes.ok || !localRes.record) {
      notify('error', localRes.error || 'No autorizado para cerrar y bloquear.');
      return;
    }

    const srvRes = await lockStage8RecordOnServer({
      recordId: rec.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!srvRes.ok) {
      notify('error', srvRes.error || 'Error bloqueando en servidor.');
      return;
    }

    const lockedRec = srvRes.record || localRes.record;
    const nextList = records.map((r) => (r.id === rec.id ? lockedRec : r));
    setRecords(nextList);
    saveStage8LocalRecords(instId, nextList);
    void upsertStage8RecordToFirestore(instId, lockedRec);
    logAudit('Cierre y Bloqueo', 'gimnasio', rec.id);
    notify('ok', 'Registro cerrado e inmovilizado (solo enmiendas aditivas).');
  };

  const handleSubmitAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendmentModalRec) return;
    const localRes = appendStage8CorrectionPure({
      record: amendmentModalRec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      reason: amendmentReason,
      correctionText: amendmentText,
    });
    if (!localRes.ok || !localRes.record) {
      notify('error', localRes.error || 'No se pudo registrar la enmienda.');
      return;
    }

    const srvRes = await appendStage8CorrectionOnServer({
      recordId: amendmentModalRec.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: amendmentReason,
      correctionText: amendmentText,
    });
    if (!srvRes.ok) {
      notify('error', srvRes.error || 'Error guardando enmienda en servidor.');
      return;
    }

    const updatedRec = srvRes.record || localRes.record;
    const nextList = records.map((r) => (r.id === amendmentModalRec.id ? updatedRec : r));
    setRecords(nextList);
    saveStage8LocalRecords(instId, nextList);
    void upsertStage8RecordToFirestore(instId, updatedRec);
    setAmendmentModalRec(null);
    setAmendmentReason('');
    setAmendmentText('');
    notify('ok', 'Enmienda aditiva incorporada.');
  };

  const handleDeleteRecord = async (rec: Stage8Record) => {
    if (rec.isLocked) {
      notify('error', 'No se puede eliminar un registro cerrado y bloqueado.');
      return;
    }
    const decision = evaluateStage8AccessPure(rec, {
      uid: viewerUid,
      institutionId: instId,
      role: effectiveRole,
      ax02Code: viewerAx02Code,
    });
    if (decision.readOnly) {
      notify('error', 'Sin permisos de escritura para eliminar este registro.');
      return;
    }
    const nextList = records.filter((r) => r.id !== rec.id);
    setRecords(nextList);
    saveStage8LocalRecords(instId, nextList);
    void deleteStage8RecordFromFirestore(instId, rec.id);
    try {
      await fetch(`/api/stage8/records/${encodeURIComponent(rec.id)}?institutionId=${encodeURIComponent(instId)}`, {
        method: 'DELETE',
      });
    } catch {
      // ignore offline
    }
    notify('ok', 'Registro eliminado.');
  };

  const handlePreviewBatch = () => {
    try {
      const parsed = JSON.parse(batchJsonText) as Array<Record<string, unknown>>;
      if (!Array.isArray(parsed)) {
        notify('error', 'El lote debe ser un arreglo JSON válido.');
        return;
      }
      const rows: Stage8BatchRowInput[] = parsed.map((obj, idx) => ({
        rowNumber: idx + 1,
        title: String(Object.values(obj)[0] || `Fila ${idx + 1}`),
        sedeName,
        disciplineOrService,
        responsibleName,
        payload: obj,
      }));
      const preview = buildStage8BatchPreviewPure({
        ax08Code: selectedCap.code,
        actorRole: effectiveRole,
        actorAx02Code: viewerAx02Code,
        rows,
      });
      setBatchPreview(preview);
    } catch {
      notify('error', 'JSON de lote inválido. Verifique comillas y llaves.');
    }
  };

  const handleConfirmBatch = async () => {
    if (!batchPreview || batchPreview.validRows.length === 0) return;
    const rows: Stage8BatchRowInput[] = batchPreview.validRows.map((v) => ({
      rowNumber: v.rowNumber,
      title: v.title,
      sedeName,
      disciplineOrService,
      responsibleName,
      payload: v.payload,
    }));
    const res = await executeStage8BulkServer({
      institutionId: instId,
      ax08Code: selectedCap.code,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      idempotencyKey: batchIdempotencyKey,
      rows,
    });
    if (!res.ok) {
      notify('error', res.errors.map((e) => `Fila ${e.rowNumber}: ${e.error}`).join(' | '));
      return;
    }
    if (res.skippedDuplicate) {
      notify('ok', 'Lote idempotente ya procesado previamente; se evitaron duplicados.');
      setBatchModalOpen(false);
      return;
    }
    const merged = [...res.records, ...records];
    setRecords(merged);
    saveStage8LocalRecords(instId, merged);
    res.records.forEach((r) => void upsertStage8RecordToFirestore(instId, r));
    setBatchModalOpen(false);
    setBatchPreview(null);
    setBatchIdempotencyKey(`ax08_batch_${Date.now()}`);
    notify('ok', `Lote ejecutado: ${res.createdCount} creado(s), ${res.errorCount} error(es).`);
  };

  const handleApplyProrationPlanChange = () => {
    if (!isStaff) {
      notify('error', 'Solo el staff autorizado del gimnasio puede aplicar cambios de plan.');
      return;
    }
    const updated = applyGymPlanChangeToStore({
      institutionId: instId,
      memberId: prorationMemberId,
      newPlan: prorationTargetPlan,
    });
    if (!updated) {
      notify('error', 'Seleccione un socio válido de la lista.');
      return;
    }
    logAudit(
      'Cambio Plan Prorrateado',
      'gimnasio',
      `${updated.name} → ${prorationTargetPlan} (${prorationRes.movementType}: ${currency} ${prorationRes.proratedAdjustmentARS})`
    );
    notify(
      'ok',
      `Plan actualizado a ${prorationTargetPlan} para ${updated.name}. Ajuste: ${currency} ${prorationRes.proratedAdjustmentARS.toLocaleString('es-AR')}.`
    );
  };

  const handlePushGymBudget = () => {
    if (!isLeader) {
      notify('error', 'Solo Dueño de Gimnasio / Administración puede aprobar presupuestos.');
      return;
    }
    pushGymAreaBudgetToFinanzas({
      institutionId: instId,
      area: budgetArea,
      period: new Date().toISOString().slice(0, 7),
      assigned: budgetAssigned,
      spent: budgetSpent,
      owner: responsibleName || viewerName,
    });
    logAudit('Presupuesto Gym', 'finanzas', `${budgetArea}: ${currency} ${budgetAssigned}`);
    notify('ok', `Presupuesto de "${budgetArea}" sincronizado con Finanzas.`);
  };

  const branchProfitSample = useMemo(
    () =>
      calculateBranchProfitabilityPure({
        revenueARS: bridge.monthlyIncomeARS || 4200000,
        directCostARS: bridge.monthlyExpenseARS || 2150000,
        spaceM2: capCalcInput.usableM2,
      }),
    [bridge.monthlyIncomeARS, bridge.monthlyExpenseARS, capCalcInput.usableM2]
  );

  return (
    <div className={`space-y-4 ${compactMode ? '' : 'mt-2'}`}>
      {/* Encabezado Ejecutivo Stage 8 */}
      <div className={`p-5 ${surfaceCls}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-sky-400">
              <Building2 className="w-4 h-4" />
              <span>GESTIÓN DE GIMNASIOS</span>
              <span>·</span>
              <span>{activeInstitution.name}</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight">{title}</h2>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                exportStage8MinimizedCSV({
                  institutionName: activeInstitution.name,
                  records: visibleRecords,
                  viewerUid,
                  institutionId: instId,
                  viewerRole: effectiveRole,
                  viewerAx02Code: viewerAx02Code,
                })
              }
              className="px-3 py-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)] flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
              <span>CSV Minimizado</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportStage8MinimizedPDF({
                  institutionName: activeInstitution.name,
                  records: visibleRecords,
                  viewerUid,
                  institutionId: instId,
                  viewerRole: effectiveRole,
                  viewerAx02Code: viewerAx02Code,
                })
              }
              className="px-3 py-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)] flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-500" />
              <span>PDF Ejecutivo</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">Socios en Sala / Activos</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
              {bridge.gymMembers.length} <span className="text-xs font-normal text-[var(--sp-text-muted)]">fichas</span>
            </p>
          </div>
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">Capacidad Comercial Est.</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5 text-sky-600 dark:text-sky-400">
              {capCapacityRes.maxSustainableActiveMembers}{' '}
              <span className="text-xs font-normal text-[var(--sp-text-muted)]">
                ({capCapacityRes.commercialSaturationPct}%)
              </span>
            </p>
          </div>
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">Registros Operativos ({loadingServer ? '...' : 'sync'})</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5 text-emerald-600 dark:text-emerald-400">
              {analytics.totalRecords}{' '}
              <span className="text-xs font-normal text-[var(--sp-text-muted)]">({analytics.lockedCount} cerrados)</span>
            </p>
          </div>
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">Alertas Aforo / Retención</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5 text-amber-600 dark:text-amber-400">
              {analytics.alertsCount + memberChurnRisks.filter((r) => r.riskTier !== 'BAJO').length}
            </p>
          </div>
        </div>

        {/* Boundary Notice */}
        <div className="mt-3 p-3 rounded-xl border border-sky-500/25 bg-sky-500/5 flex items-start gap-2 text-[11px] text-[var(--sp-text-muted)]">
          <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
          <span>{STAGE8_NON_CLINICAL_BOUNDARY_NOTICE}</span>
        </div>

        {/* Navigation Tabs */}
        <div className="sp-segmented flex flex-wrap gap-1 mt-4">
          {[
            { id: 'operacion', label: 'Operación', icon: ClipboardCheck },
            { id: 'aforo_operacion', label: 'Turnos, Aforo y Congestión', icon: Activity },
            { id: 'comercial_planes', label: 'Planes, Prorrateo y Freeze', icon: Calculator },
            { id: 'sedes_equipo_retencion', label: 'Sucursales, Retención y KPIs', icon: TrendingUp },
            ...(showAuditMatrix
              ? [{ id: 'auditoria', label: 'Catálogo de Funciones', icon: ShieldAlert }]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id as typeof viewMode)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {bannerFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            bannerFeedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
          }`}
        >
          <span className="flex items-center gap-2">
            {bannerFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <ShieldAlert className="w-4 h-4" />
            )}
            {bannerFeedback.message}
          </span>
          <button type="button" onClick={() => setBannerFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: OPERACIÓN AX-08 (FORMULARIO ADAPTATIVO + REGISTROS)           */}
      {/* ===================================================================== */}
      {viewMode === 'operacion' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-5 p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Registrar Capacidad Operativa</h3>
              {selectedCap.supportsBatch && canWriteSelected && (
                <button
                  type="button"
                  onClick={() => {
                    setBatchModalOpen(true);
                    setBatchPreview(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-400 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Carga Masiva</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Área operativa</label>
                <select
                  value={selectedCategoryId}
                  onChange={(e) => {
                    const nextCat = e.target.value as Ax08CategoryId | 'ALL';
                    setSelectedCategoryId(nextCat);
                    const firstMatch = scopedCapabilities.find(
                      (c) => nextCat === 'ALL' || c.categoryId === nextCat
                    );
                    if (firstMatch) setSelectedCapCode(firstMatch.code);
                  }}
                  className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                >
                  {scopedCategories.length > 1 && <option value="ALL">Todas las áreas habilitadas</option>}
                  {scopedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Buscar función</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ej. prorrateo, aforo..."
                    className={`w-full pl-8 pr-2.5 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-[11px] text-slate-400 mb-1">Función operativa ({filteredCapOptions.length})</label>
              <select
                value={selectedCap.code}
                onChange={(e) => setSelectedCapCode(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border font-medium ${inputCls}`}
              >
                {filteredCapOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className={`p-3 text-xs space-y-1 ${subCardCls}`}>
              <p className="font-semibold text-sky-400 text-xs">{selectedCap.title}</p>
              <p className="text-slate-300 text-[11px] leading-relaxed">{selectedCap.description}</p>
            </div>

            <form onSubmit={handleSaveRecord} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Sede / Sucursal</label>
                  <input
                    type="text"
                    value={sedeName}
                    onChange={(e) => setSedeName(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Servicio / Disciplina</label>
                  <input
                    type="text"
                    value={disciplineOrService}
                    onChange={(e) => setDisciplineOrService(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Responsable</label>
                  <input
                    type="text"
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                    required
                  />
                </div>
              </div>

              {selectedCap.fields.map((field) => (
                <div key={field.key}>
                  {field.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 py-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(payloadDraft[field.key])}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({ ...p, [field.key]: e.target.checked }))
                        }
                      />
                      <span>
                        {field.label}
                        {field.required ? ' *' : ''}
                      </span>
                    </label>
                  ) : field.type === 'select' ? (
                    <>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </label>
                      <select
                        value={String(payloadDraft[field.key] || '')}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                        className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                      >
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : field.type === 'textarea' ? (
                    <>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </label>
                      <textarea
                        rows={2}
                        value={String(payloadDraft[field.key] || '')}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {field.label}
                        {field.unit ? ` (${field.unit})` : ''}
                        {field.required ? ' *' : ''}
                      </label>
                      <input
                        type={field.type}
                        value={String(payloadDraft[field.key] ?? '')}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({
                            ...p,
                            [field.key]:
                              field.type === 'number' && e.target.value !== ''
                                ? Number(e.target.value)
                                : e.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                      />
                    </>
                  )}
                </div>
              ))}

              {selectedCap.requiresMinorConsentCheck && (
                <div className={`p-2.5 space-y-1.5 border rounded-xl ${isDark ? 'border-amber-500/30 bg-amber-500/5' : 'border-amber-300 bg-amber-50'}`}>
                  <input
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Nombre del socio / visitante (opcional)"
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMinorSubject}
                      onChange={(e) => setIsMinorSubject(e.target.checked)}
                    />
                    <span>Involucra menor de edad (exige tutor y consentimiento)</span>
                  </label>
                  {isMinorSubject && (
                    <div className="pl-4 space-y-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                        />
                        <span>Responsable legal verificado</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianConsentVerified}
                          onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                        />
                        <span>Consentimiento expreso del tutor firmado</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {selectedCap.code === 'AX-08-038' && (
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Confirmar URL HTTPS (sin rostros)</label>
                  <input
                    type="url"
                    value={photoReferenceUrl}
                    onChange={(e) => setPhotoReferenceUrl(e.target.value)}
                    placeholder="https://..."
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                </div>
              )}

              {/* Live Deterministic Evaluation */}
              <div className={`p-2.5 rounded-xl border text-[11px] ${SEVERITY_STYLE[liveDerived.severity]}`}>
                <p className="font-semibold">{liveDerived.summaryLabel}</p>
                <p className="opacity-80 mt-0.5">{liveDerived.disclaimer}</p>
              </div>

              {!canWriteSelected ? (
                <p className="text-[11px] text-amber-400 font-semibold">
                  Solo lectura para el rol actual ({effectiveRole}) en "{selectedCap.title}".
                </p>
              ) : (
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 transition-colors text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Guardar y Sincronizar</span>
                </button>
              )}
            </form>
          </div>

          {/* Lista de Registros Stage 8 */}
          <div className={`lg:col-span-7 p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Registros Operativos y Gerenciales ({visibleRecords.length})</h3>
              <span className="text-[11px] font-mono text-slate-400">
                {isDerivedViewer ? 'Modo Derivado Solo Lectura' : `Rol activo: ${effectiveRole}`}
              </span>
            </div>

            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {visibleRecords.map((rec) => {
                const capMeta = getStage8Capability(rec.ax08Code);
                const decision = evaluateStage8AccessPure(rec, {
                  uid: viewerUid,
                  institutionId: instId,
                  role: effectiveRole,
                  ax02Code: viewerAx02Code,
                });
                return (
                  <div key={rec.id} className={`p-3.5 space-y-2 text-xs ${subCardCls}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{capMeta?.title || rec.disciplineOrService}</span>
                          {rec.isLocked && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400">
                              <Lock className="w-3 h-3" /> Cerrado
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {rec.sedeName} · {rec.responsibleName} · {rec.updatedAtISO.slice(0, 10)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 font-mono text-[10px] font-semibold">
                          {rec.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => setHistoryModalRec(rec)}
                          className="p-1.5 rounded-lg border border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] cursor-pointer"
                          title="Ver historial y trazabilidad"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        {!rec.isLocked && capMeta?.lockable && !decision.readOnly && (
                          <button
                            type="button"
                            onClick={() => void handleLockRecord(rec)}
                            className="p-1.5 rounded-lg border border-amber-500/30 text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                            title="Cerrar y bloquear registro"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {rec.isLocked && !isDerivedViewer && (isLeader || isStaff) && (
                          <button
                            type="button"
                            onClick={() => setAmendmentModalRec(rec)}
                            className="px-2 py-1 rounded-lg border border-amber-500/30 text-amber-400 text-[10px] font-semibold cursor-pointer"
                          >
                            + Enmienda
                          </button>
                        )}
                        {!rec.isLocked && !decision.readOnly && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteRecord(rec)}
                            className="p-1.5 rounded-lg border border-rose-500/25 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {rec.derivedMetrics && (
                      <div className={`px-2.5 py-1.5 rounded-lg border text-[11px] ${SEVERITY_STYLE[rec.derivedMetrics.severity]}`}>
                        {rec.derivedMetrics.summaryLabel}
                      </div>
                    )}

                    {!rec.isLocked && !decision.readOnly && capMeta && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {capMeta.workflowStates.map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={st === rec.status}
                            onClick={() => void handleTransitionStatus(rec, st)}
                            className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                              st === rec.status
                                ? 'bg-sky-600 text-white cursor-default'
                                : 'border border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    )}

                    {rec.corrections.length > 0 && (
                      <div className="pt-1 border-t border-white/[0.06] text-[11px] text-amber-300 space-y-0.5">
                        {rec.corrections.map((c) => (
                          <p key={c.id}>
                            Enmienda ({c.actorName}): {c.reason} — {c.correctionText}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: OPERACIÓN DIARIA, AFORO, CONGESTIÓN Y EQUIPOS OCIOSOS (8.2/8.3) */}
      {/* ===================================================================== */}
      {viewMode === 'aforo_operacion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Checklists Apertura / Cierre (AX-08-011 / 012) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Checklist Operativo Apertura & Cierre</h3>
              <span className="font-mono text-xs text-emerald-400 tabular-nums">
                {Object.values(openingChecks).filter(Boolean).length}/{STAGE8_OPENING_CHECKLIST_ITEMS.length} apertura
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className={`p-3 space-y-2 ${subCardCls}`}>
                <p className="font-semibold text-sky-400">Apertura de Turno</p>
                {STAGE8_OPENING_CHECKLIST_ITEMS.map((item) => (
                  <label key={item} className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(openingChecks[item])}
                      onChange={(e) =>
                        setOpeningChecks((prev) => ({ ...prev, [item]: e.target.checked }))
                      }
                      className="mt-0.5"
                    />
                    <span className="text-[11px] leading-snug">{item}</span>
                  </label>
                ))}
              </div>
              <div className={`p-3 space-y-2 ${subCardCls}`}>
                <p className="font-semibold text-amber-400">Cierre de Turno</p>
                {STAGE8_CLOSING_CHECKLIST_ITEMS.map((item) => (
                  <label key={item} className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(closingChecks[item])}
                      onChange={(e) =>
                        setClosingChecks((prev) => ({ ...prev, [item]: e.target.checked }))
                      }
                      className="mt-0.5"
                    />
                    <span className="text-[11px] leading-snug">{item}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Predictor Estadístico de Congestión & Capacidad Comercial (AX-08-006 / 024) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Predicción Estadística de Congestión y Techo Comercial</h3>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Día</label>
                <select
                  value={congestionInput.targetDay}
                  onChange={(e) => setCongestionInput((p) => ({ ...p, targetDay: e.target.value }))}
                  className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Franja</label>
                <select
                  value={congestionInput.timeWindow}
                  onChange={(e) => setCongestionInput((p) => ({ ...p, timeWindow: e.target.value }))}
                  className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {['07:00-09:00', '10:00-16:00', '18:00-21:00', '21:00-22:30'].map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Prom. Histórico</label>
                <input
                  type="number"
                  value={congestionInput.historicalAvgUsers}
                  onChange={(e) =>
                    setCongestionInput((p) => ({ ...p, historicalAvgUsers: Number(e.target.value) }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Aforo Sala</label>
                <input
                  type="number"
                  value={congestionInput.roomCapacity}
                  onChange={(e) =>
                    setCongestionInput((p) => ({ ...p, roomCapacity: Number(e.target.value) }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                />
              </div>
            </div>

            <div className={`p-3 rounded-xl border text-xs ${
              congestionRes.riskBand === 'SATURACIÓN'
                ? SEVERITY_STYLE.alert
                : congestionRes.riskBand === 'ALTA_DEMANDA'
                ? SEVERITY_STYLE.warning
                : SEVERITY_STYLE.ok
            }`}>
              <p className="font-bold font-mono tabular-nums">
                Proyección: {congestionRes.projectedUsers} usuarios ({congestionRes.congestionPct}% · {congestionRes.riskBand})
              </p>
              <p className="mt-0.5 text-[11px]">{congestionRes.recommendedAction}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1 border-t border-white/[0.06]">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">m² Útiles</label>
                <input
                  type="number"
                  value={capCalcInput.usableM2}
                  onChange={(e) => setCapCalcInput((p) => ({ ...p, usableM2: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Cupo Simultáneo</label>
                <input
                  type="number"
                  value={capCalcInput.simultaneousCap}
                  onChange={(e) =>
                    setCapCalcInput((p) => ({ ...p, simultaneousCap: Number(e.target.value) }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Visitas/Semana</label>
                <input
                  type="number"
                  value={capCalcInput.weeklyVisitsPerMember}
                  onChange={(e) =>
                    setCapCalcInput((p) => ({ ...p, weeklyVisitsPerMember: Number(e.target.value) }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div className={`p-2 flex flex-col justify-center ${subCardCls}`}>
                <span className="text-[10px] text-slate-400">Techo Socios</span>
                <span className="font-mono font-bold text-sky-400 tabular-nums">
                  {capCapacityRes.maxSustainableActiveMembers} ({capCapacityRes.m2PerSimultaneousUser} m²/u)
                </span>
              </div>
            </div>
            <p className="text-[10px] text-slate-500">{STAGE8_LOCAL_ANALYTICS_NOTICE}</p>
          </div>

          {/* Comparador Semanal + Cupo Clases por m² (AX-08-028 / 029) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Comparador Semanal y Cupos por m²</h3>
              <span className="text-xs font-mono text-sky-400 tabular-nums">
                Pico: {weekdayComp.peakDayLabel} · Valle: {weekdayComp.valleyDayLabel}
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekdayChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Bar dataKey="visitas" fill="#3B7DDD" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Salón (m²)</label>
                <input
                  type="number"
                  value={classQuotaInput.roomM2}
                  onChange={(e) => setClassQuotaInput((p) => ({ ...p, roomM2: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] text-slate-400 mb-1">Disciplina</label>
                <select
                  value={classQuotaInput.disciplineType}
                  onChange={(e) =>
                    setClassQuotaInput((p) => ({ ...p, disciplineType: e.target.value }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {[
                    'Spinning / Indoor Bike (2.8 m²/pax)',
                    'Yoga / Pilates Mat (3.2 m²/pax)',
                    'Box / Combate (4.0 m²/pax)',
                    'Funcional / HIIT (4.5 m²/pax)',
                  ].map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className={`p-2.5 text-xs flex items-center justify-between ${subCardCls}`}>
              <span>Cupo recomendado seguro (con buffer profesor {classQuotaInput.instructorBufferM2} m²):</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {classQuotaRes.recommendedMaxQuota} máx · {classQuotaRes.comfortQuota} confort
              </span>
            </div>
          </div>

          {/* Equipamiento Ocioso + Manuales de Formato (AX-08-027 / 031) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Equipamiento Ocioso en Sala Smart QR</h3>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                Mediana: {idleAnalysis.medianCycles} usos/día
              </span>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto text-xs">
              {bridge.smartMachines.map((m) => {
                const isIdle = idleAnalysis.idleMachines.some((i) => i.id === m.id);
                const isHot = idleAnalysis.highDemandMachines.some((h) => h.id === m.id);
                return (
                  <div key={m.id} className={`p-2.5 flex items-center justify-between ${subCardCls}`}>
                    <div>
                      <p className="font-semibold">{m.name}</p>
                      <p className="text-[11px] text-slate-400">{m.zone} · {m.status}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="font-bold">{m.cyclesToday} ciclos</p>
                      <span className={`text-[10px] ${isIdle ? 'text-amber-400' : isHot ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {isIdle ? 'Subutilizada (Ociosa)' : isHot ? 'Alta demanda' : 'Balanceada'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="pt-2 border-t border-white/[0.06] space-y-1.5 text-[11px]">
              <p className="font-semibold text-slate-300">Estándares por Tipo de Sucursal</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STAGE8_BRANCH_FORMAT_MANUALS.slice(0, 2).map((man) => (
                  <div key={man.format} className={`p-2 ${subCardCls}`}>
                    <p className="font-semibold text-sky-400">{man.format}</p>
                    <p className="text-slate-400">
                      {man.targetM2PerMember} m²/socio · SLA {man.receptionResponseSec}s · Limpieza c/{man.cleaningCycleMin}m
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: PLANES, PRORRATEO, FREEZE Y SERVICIOS (8.5 / 8.6)              */}
      {/* ===================================================================== */}
      {viewMode === 'comercial_planes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Calculadora de Cambio de Plan con Prorrateo (AX-08-059) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <h3 className="text-sm font-bold">Cambio de Plan con Prorrateo Diario</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Socio (conectado a Gimnasio)</label>
                <select
                  value={prorationMemberId}
                  onChange={(e) => setProrationMemberId(e.target.value)}
                  className={`w-full px-2.5 py-2 rounded-lg border ${inputCls}`}
                >
                  {bridge.gymMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.plan})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Plan Destino en Padrón</label>
                <select
                  value={prorationTargetPlan}
                  onChange={(e) => setProrationTargetPlan(e.target.value as GymMembershipPlan)}
                  className={`w-full px-2.5 py-2 rounded-lg border ${inputCls}`}
                >
                  {[
                    'Full Smart Gym',
                    'Musculación + Campo',
                    'Pase Libre Mensual',
                    'Pase 12 Sesiones',
                    'Plan Atleta Club',
                  ].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Cuota Actual ({currency})</label>
                <input
                  type="number"
                  value={prorationCurrentFee}
                  onChange={(e) => setProrationCurrentFee(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Cuota Nueva ({currency})</label>
                <input
                  type="number"
                  value={prorationNewFee}
                  onChange={(e) => setProrationNewFee(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Días Restantes (1-30)</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={prorationDaysLeft}
                  onChange={(e) => setProrationDaysLeft(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                />
              </div>
            </div>

            <div className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${SEVERITY_STYLE.ok}`}>
              <div>
                <p className="font-bold font-mono tabular-nums">
                  {prorationRes.movementType}: {prorationRes.proratedAdjustmentARS >= 0 ? '+' : ''}
                  {currency} {prorationRes.proratedAdjustmentARS.toLocaleString('es-AR')}
                </p>
                <p className="text-[11px] opacity-85">
                  Diferencia diaria: {currency} {prorationRes.dailyDiffARS.toLocaleString('es-AR')}/día
                </p>
              </div>
              {isStaff && (
                <button
                  type="button"
                  onClick={handleApplyProrationPlanChange}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Aplicar en Socio</span>
                </button>
              )}
            </div>
          </div>

          {/* Catálogo de Planes (PT, Combinados, Off-Peak, Corporativo) & Reglas de Freeze (AX-08-051..058) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <h3 className="text-sm font-bold">Planes, Packs PT, Off-Peak y Reglas de Freeze</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs max-h-48 overflow-y-auto">
              {STAGE8_PLAN_TEMPLATES.map((tpl, idx) => (
                <button
                  key={tpl.code}
                  type="button"
                  onClick={() => setSelectedPlanIdx(idx)}
                  className={`p-2.5 text-left rounded-xl border transition-colors cursor-pointer ${
                    selectedPlanIdx === idx
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-[var(--sp-border)] bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)]'
                  }`}
                >
                  <div className="flex justify-between font-semibold">
                    <span>{tpl.name}</span>
                    <span className="font-mono text-sky-400 tabular-nums">
                      {currency} {tpl.monthlyPriceARS.toLocaleString('es-AR')}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {tpl.kind} · Máx freeze {tpl.maxFreezeDaysPerYear}d/año · {tpl.includedClasses} clases
                  </p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-white/[0.06]">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Días de Freeze Solicitados</label>
                <input
                  type="number"
                  value={freezeDaysRequested}
                  onChange={(e) => setFreezeDaysRequested(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Días ya utilizados en el año</label>
                <input
                  type="number"
                  value={freezeDaysUsedYear}
                  onChange={(e) => setFreezeDaysUsedYear(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border text-xs ${freezeRes.approved ? SEVERITY_STYLE.ok : SEVERITY_STYLE.warning}`}>
              <p className="font-semibold">{freezeRes.reason}</p>
              <p className="text-[11px] font-mono tabular-nums mt-0.5">
                Saldo posterior: {freezeRes.remainingFreezeDaysAfter} días · Cargo administrativo: {currency} {freezeRes.feeToApplyARS.toLocaleString('es-AR')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: SUCURSALES, RETENCIÓN POR COHORTE Y PRESUPUESTO (8.7/8.9/8.10) */}
      {/* ===================================================================== */}
      {viewMode === 'sedes_equipo_retencion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Radar de Inactividad y Riesgo de Baja sobre Socios Reales (AX-08-081/082/088) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Detector de Inactividad y Riesgo de Baja</h3>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-400">Regla (días):</span>
                <input
                  type="number"
                  min={3}
                  max={45}
                  value={inactivityRuleDays}
                  onChange={(e) => setInactivityRuleDays(Number(e.target.value))}
                  className={`w-16 px-2 py-1 rounded border font-mono tabular-nums ${inputCls}`}
                />
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
              {memberChurnRisks.map((row) => (
                <div key={row.member.id} className={`p-3 space-y-1 ${subCardCls}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {row.member.name} <span className="text-slate-400 font-normal">({row.member.plan})</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      row.riskTier === 'CRÍTICO'
                        ? 'bg-rose-500/20 text-rose-400'
                        : row.riskTier === 'MODERADO'
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      Score {row.riskScore}/100 · {row.riskTier}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    Última visita: hace {row.daysSinceVisit}d · Caída frecuencia: {row.frequencyDropPct}% ({row.member.monthlyVisits}/{row.baseline} vis/mes)
                  </p>
                  <p className="text-[11px] text-sky-400">{row.recommendedContactAction}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Cohortes + Rentabilidad + Presupuesto Área Gym (AX-08-062/089/097/099) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Cohortes, Rentabilidad de Sede y Presupuesto Gym</h3>
              <Users className="w-4 h-4 text-sky-400" />
            </div>

            <div className={`p-3 text-xs space-y-2 ${subCardCls}`}>
              <div className="flex justify-between font-semibold">
                <span>Retención por Cohorte (Promedio M1: {cohortMatrix.avgM1Pct}% · M3: {cohortMatrix.avgM3Pct}%)</span>
              </div>
              <div className="grid grid-cols-5 text-[11px] font-mono text-slate-400 border-b border-white/[0.06] pb-1">
                <span>Cohorte</span>
                <span>Alta</span>
                <span>M1</span>
                <span>M3</span>
                <span>M6</span>
              </div>
              {cohortMatrix.rows.map((c) => (
                <div key={c.cohortMonth} className="grid grid-cols-5 text-[11px] font-mono tabular-nums">
                  <span>{c.cohortMonth}</span>
                  <span>{c.initialMembersCount}</span>
                  <span className="text-emerald-400">{c.m1Pct}%</span>
                  <span className="text-sky-400">{c.m3Pct}%</span>
                  <span className="text-slate-300">{c.m6Pct > 0 ? `${c.m6Pct}%` : '—'}</span>
                </div>
              ))}
            </div>

            <div className={`p-3 text-xs flex flex-wrap items-center justify-between gap-2 ${subCardCls}`}>
              <span>Rentabilidad Operativa Base ({capCalcInput.usableM2} m²):</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                Margen {branchProfitSample.marginPct}% · {currency} {branchProfitSample.netPerM2ARS.toLocaleString('es-AR')}/m²
              </span>
            </div>

            <div className="pt-2 border-t border-white/[0.06] space-y-2 text-xs">
              <p className="font-semibold">Presupuesto por Área del Gimnasio → Finanzas</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={budgetArea}
                  onChange={(e) => setBudgetArea(e.target.value)}
                  className={`sm:col-span-3 px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {STAGE8_GYM_BUDGET_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Asignado ({currency})</label>
                  <input
                    type="number"
                    value={budgetAssigned}
                    onChange={(e) => setBudgetAssigned(Number(e.target.value))}
                    className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Ejecutado ({currency})</label>
                  <input
                    type="number"
                    value={budgetSpent}
                    onChange={(e) => setBudgetSpent(Number(e.target.value))}
                    className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div className="flex items-end">
                  {isLeader && (
                    <button
                      type="button"
                      onClick={handlePushGymBudget}
                      className="w-full py-1.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                    >
                      Enviar a Finanzas
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                Desvío: {budgetDeviation.status} ({budgetDeviation.deviationPct > 0 ? '+' : ''}{budgetDeviation.deviationPct}% · {currency} {budgetDeviation.deltaValue.toLocaleString('es-AR')})
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: CATÁLOGO DE FUNCIONES                                          */}
      {/* ===================================================================== */}
      {viewMode === 'auditoria' && showAuditMatrix && (
        <div className={`p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Catálogo de Funciones Operativas y Comerciales</h3>
              <p className="text-xs text-slate-400">
                {filteredCapOptions.length} funciones disponibles en este espacio de trabajo.
              </p>
            </div>
            <div className="relative min-w-[220px] text-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar función..."
                className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg border ${inputCls}`}
              />
            </div>
          </div>

          <div className="max-h-[480px] overflow-y-auto space-y-1.5 pr-1 text-xs">
            {filteredCapOptions.map((capItem) => {
              const hasRecords = visibleRecords.some((r) => r.ax08Code === capItem.code);
              return (
                <div
                  key={capItem.code}
                  className={`p-2.5 flex flex-wrap items-center justify-between gap-2 ${subCardCls}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{capItem.title}</span>
                      <span className="text-[10px] text-slate-400">
                        {ATHLONIX_STAGE8_CATEGORIES.find((cat) => cat.id === capItem.categoryId)?.shortTitle || capItem.categoryTitle.replace(/^\d+\.\d+\s*/, '')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{capItem.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCapCode(capItem.code);
                        setViewMode('operacion');
                      }}
                      className="px-2.5 py-1 rounded bg-sky-500/15 text-sky-400 text-[10px] font-semibold cursor-pointer"
                    >
                      {hasRecords ? 'Activa (Abrir)' : 'Abrir'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: ENMIENDA ADITIVA */}
      {amendmentModalRec && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setAmendmentModalRec(null)}
        >
          <form
            onSubmit={handleSubmitAmendment}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md p-5 space-y-3 text-xs ${surfaceCls}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Enmienda Aditiva</h4>
              <button type="button" onClick={() => setAmendmentModalRec(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={amendmentReason}
              onChange={(e) => setAmendmentReason(e.target.value)}
              placeholder="Motivo formal de la enmienda"
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              required
            />
            <textarea
              rows={3}
              value={amendmentText}
              onChange={(e) => setAmendmentText(e.target.value)}
              placeholder="Detalle aditivo (el registro cerrado original permanece inmutable)"
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAmendmentModalRec(null)}
                className="px-3 py-1.5 rounded-lg border border-[var(--sp-border)] hover:bg-[var(--sp-surface-3)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
              >
                Registrar Enmienda
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: HISTORIAL */}
      {historyModalRec && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setHistoryModalRec(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg p-5 space-y-3 text-xs ${surfaceCls}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Historial de Cambios</h4>
              <button type="button" onClick={() => setHistoryModalRec(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {historyModalRec.history.map((h) => (
                <div key={h.id} className={`p-2.5 ${subCardCls}`}>
                  <div className="flex justify-between font-semibold">
                    <span>{h.action} · {h.actorName} ({h.actorRole})</span>
                    <span className="font-mono text-[10px] text-slate-400">{h.atISO.slice(0, 16)}</span>
                  </div>
                  <p className="text-slate-400 mt-0.5">{h.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CARGA MASIVA CON DRY-RUN PREVIEW E IDEMPOTENCIA */}
      {batchModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setBatchModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl p-5 space-y-3 text-xs ${surfaceCls}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Carga Masiva (Vista Previa + Idempotencia)</h4>
              <button type="button" onClick={() => setBatchModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-400">
              Clave idempotente: <span className="font-mono text-sky-400">{batchIdempotencyKey}</span>
            </p>
            <textarea
              rows={5}
              value={batchJsonText}
              onChange={(e) => setBatchJsonText(e.target.value)}
              placeholder={`[{"${selectedCap.fields[0]?.key || 'name'}": "Ejemplo 1", ...}]`}
              className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold cursor-pointer"
              >
                Previsualizar (Dry-Run)
              </button>
              {batchPreview && batchPreview.validRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleConfirmBatch()}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                >
                  Confirmar Lote ({batchPreview.validRows.length} válidas)
                </button>
              )}
            </div>
            {batchPreview && (
              <div className={`p-3 space-y-1.5 max-h-48 overflow-y-auto ${subCardCls}`}>
                <p className="font-semibold">
                  Válidas: <span className="text-emerald-400">{batchPreview.validRows.length}</span> · Inválidas:{' '}
                  <span className="text-rose-400">{batchPreview.invalidRows.length}</span>
                </p>
                {batchPreview.invalidRows.map((err) => (
                  <p key={err.rowNumber} className="text-rose-400">
                    Fila #{err.rowNumber} ({err.title}): {err.errors.join(' ')}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
