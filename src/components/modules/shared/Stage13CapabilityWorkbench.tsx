import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  History,
  Lock,
  Music,
  Palette,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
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
  ATHLONIX_STAGE13_CAPABILITIES,
  ATHLONIX_STAGE13_CATEGORIES,
  Ax13CapabilityProfile,
  Ax13CategoryId,
  STAGE13_ARTISTIC_DISCIPLINES,
  STAGE13_LOCAL_ANALYTICS_NOTICE,
  STAGE13_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE13_TEACHING_SOURCES,
  getStage13Capability,
} from '../../../data/athlonixStage13Catalog';
import {
  appendStage13AccessLogPure,
  appendStage13CorrectionOnServer,
  appendStage13CorrectionPure,
  buildStage13BatchPreviewPure,
  canSyncStage13ToFirestore,
  canWriteStage13RecordPure,
  closeAndLockStage13RecordPure,
  computeStage13AnalyticsPure,
  computeStage13DerivedMetricsPure,
  deleteStage13RecordFromFirestore,
  deleteStage13RecordOnServer,
  evaluateArtisticPedagogyAndRetentionPure,
  evaluateAuditionRubricAndTiesPure,
  evaluatePracticeConditioningVocalPure,
  evaluateRehearsalRunSheetAndShowcasePure,
  evaluateWardrobeLoansAndBudgetPure,
  executeStage13BulkServer,
  exportStage13MinimizedCSV,
  exportStage13MinimizedPDF,
  exportStage13ProgramHandbillPDF,
  fetchStage13ServerRecords,
  isArtisticFacultyStage13Pure,
  isDerivedViewerStage13Pure,
  isLeadershipStage13Pure,
  loadArtisticOperationalBridge,
  loadStage13LocalRecords,
  lockStage13RecordOnServer,
  maskDniStage13Pure,
  sanitizeStage13RecordForViewerPure,
  saveStage13LocalRecords,
  saveStage13ServerRecord,
  subscribeStage13RecordsFromFirestore,
  transitionStage13RecordOnServer,
  transitionStage13WorkflowPure,
  upsertStage13RecordToFirestore,
  validateStage13DraftPure,
  type Stage13BatchPreviewResult,
  type Stage13BatchRowInput,
  type Stage13OperationalBridgeSnapshot,
  type Stage13Record,
} from '../../../lib/athlonixStage13Service';
import {
  ModernEmptyState,
  ModernSegmentedTabs,
  ModernWorkspaceHeader,
} from './ModernFunctionKit';

export interface Stage13CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax13CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId = 'registro' | 'calculadoras' | 'lotes_puente' | 'auditoria';
type CalcSubTab =
  | 'practice_vocal'
  | 'audition_ties'
  | 'runsheet_showcase'
  | 'wardrobe_budget'
  | 'pedagogy_retention';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  alert: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300',
};

const PRIVACY_LABEL: Record<string, string> = {
  artistic_participant_shared: 'Artista / Elenco Compartido',
  pedagogical_faculty_notes: 'Notas Docentes / Cátedra',
  jury_deliberation_private: 'Confidencial Jurado y Dirección',
  wardrobe_measurements_restricted: 'Medidas Vestuario Restringidas',
  family_consent_image: 'Consentimiento Imagen / Familias',
  artistic_direction_private: 'Reservado Dirección Artística',
};

export const Stage13CapabilityWorkbench: React.FC<Stage13CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Arte, Cultura y Expresión — Disciplinas Artísticas',
  subtitle = 'Suite artística determinística (cero IA paga) integrada con personas, sedes, inscripciones, salas, vestuario, galas, portales familiares y analítica pedagógica.',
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
  const viewerUid = user?.uid || `dev_${effectiveRole.toLowerCase()}`;
  const viewerName = user?.displayName || effectiveRole;
  const viewerAx02Code = activeAx02Role?.code || activeMembership?.ax02RoleCode;

  const isDerivedViewer = isDerivedViewerStage13Pure(viewerAx02Code);
  const isLeader = isLeadershipStage13Pure(effectiveRole, viewerAx02Code);
  const isFaculty = isArtisticFacultyStage13Pure(effectiveRole, viewerAx02Code);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE13_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE13_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE13_CAPABILITIES;
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      list = list.filter((c) => defaultCategoryIds.includes(c.categoryId));
    }
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      list = list.filter((c) => lockedCapabilityCodes.includes(c.code));
    }
    return list;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax13CategoryId>(
    scopedCategories[0]?.id || '13.1'
  );

  const categoryCaps = useMemo(() => {
    const filtered = scopedCapabilities.filter((c) => c.categoryId === selectedCategory);
    return filtered.length > 0 ? filtered : scopedCapabilities;
  }, [scopedCapabilities, selectedCategory]);

  const [selectedCode, setSelectedCode] = useState<string>(categoryCaps[0]?.code || 'AX-13-001');
  const activeCap: Ax13CapabilityProfile = useMemo(
    () =>
      getStage13Capability(selectedCode) ||
      categoryCaps[0] ||
      ATHLONIX_STAGE13_CAPABILITIES[0],
    [selectedCode, categoryCaps]
  );

  useEffect(() => {
    if (!categoryCaps.some((c) => c.code === selectedCode) && categoryCaps[0]) {
      setSelectedCode(categoryCaps[0].code);
    }
  }, [categoryCaps, selectedCode]);

  const [records, setRecords] = useState<Stage13Record[]>(() => loadStage13LocalRecords(instId));
  const [bridge, setBridge] = useState<Stage13OperationalBridgeSnapshot>(() =>
    loadArtisticOperationalBridge(instId, activeInstitution.name)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  // Adaptive Form State
  const [sedeName, setSedeName] = useState(
    instId.includes('conservatorio') || instId.includes('sur')
      ? 'Sede Conservatorio & Danza Sur'
      : 'Sede Centro Cultural Principal'
  );
  const [disciplineOrService, setDisciplineOrService] = useState<string>(
    STAGE13_ARTISTIC_DISCIPLINES[1]
  );
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [productionTitle, setProductionTitle] = useState('Gala Invierno — Suite Contemporánea');
  const [castGroup, setCastGroup] = useState('Elenco Juvenil A');
  const [artistName, setArtistName] = useState('');
  const [artistDni, setArtistDni] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [mediaUrl, setMediaUrl] = useState('');
  const [payload, setPayload] = useState<Record<string, unknown>>({});

  // Inspector & Additive Amendment State
  const [inspectedRecordId, setInspectedRecordId] = useState<string | null>(null);
  const [amendReason, setAmendReason] = useState('');
  const [amendText, setAmendText] = useState('');

  // Batch Import State
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchRaw, setBatchRaw] = useState(
    'Camila Duarte | Gala Invierno 2026 | Sede Centro Cultural Principal | Danza Contemporánea | Intermedio | 94 | true | true | true\nMateo Ferreyra | Obra El Jardín | Sede Centro Cultural Principal | Teatro y Dramaturgia | Elenco / Compañía | 88 | false | false | false'
  );
  const [batchPreview, setBatchPreview] = useState<Stage13BatchPreviewResult | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  // Calculator Sub-Tab & States
  const [calcTab, setCalcTab] = useState<CalcSubTab>('practice_vocal');

  // Calc 1: Practice / Conditioning / Vocal Care
  const [calcDiscipline, setCalcDiscipline] = useState('Danza Contemporánea & Canto');
  const [calcPracticeHours, setCalcPracticeHours] = useState(6);
  const [calcRehearsalHours, setCalcRehearsalHours] = useState(5);
  const [calcRestDays, setCalcRestDays] = useState(2);
  const [calcFatigue, setCalcFatigue] = useState(5);
  const [calcHoarseOrPain, setCalcHoarseOrPain] = useState(false);
  const [calcIsMinor, setCalcIsMinor] = useState(true);
  const [calcSource, setCalcSource] = useState(STAGE13_TEACHING_SOURCES[1]);

  // Calc 2: Audition Rubric & Ties
  const [audProduction, setAudProduction] = useState('Elenco Gala Anual 2026');
  const [audPassing, setAudPassing] = useState(78);
  const [audSlots, setAudSlots] = useState(2);
  const [audCand1Scores, setAudCand1Scores] = useState('92,90,91');
  const [audCand2Scores, setAudCand2Scores] = useState('92,90,91');
  const [audCand3Scores, setAudCand3Scores] = useState('84,65,82');

  // Calc 3: Rehearsal Run-Sheet & Showcase Occupancy
  const [runTitle, setRunTitle] = useState('Gala Anual de Expresión 2026');
  const [runIntermission, setRunIntermission] = useState(15);
  const [runVenueCap, setRunVenueCap] = useState(280);
  const [runTicketsIssued, setRunTicketsIssued] = useState(246);
  const [runCue3Verified, setRunCue3Verified] = useState(true);

  // Calc 4: Wardrobe Budget & Instrument Loans
  const [wbProd, setWbProd] = useState('Temporada Escénica Invierno');
  const [wbBudgetARS, setWbBudgetARS] = useState(1850000);
  const [wbCostumeARS, setWbCostumeARS] = useState(1240000);
  const [wbLaundryARS, setWbLaundryARS] = useState(290000);
  const [wbInstTotal, setWbInstTotal] = useState(18);
  const [wbInstOverdue, setWbInstOverdue] = useState(1);
  const [wbCastNeed, setWbCastNeed] = useState(32);
  const [wbWardrobeReady, setWbWardrobeReady] = useState(28);

  // Calc 5: Pedagogy, Rotation & Retention
  const [pedScope, setPedScope] = useState('Todas las Cátedras Artísticas 2026');
  const [pedEnrolledStart, setPedEnrolledStart] = useState(120);
  const [pedRetainedEnd, setPedRetainedEnd] = useState(106);
  const [pedScholTotal, setPedScholTotal] = useState(18);
  const [pedScholRetained, setPedScholRetained] = useState(17);
  const [pedCastEligible, setPedCastEligible] = useState(45);
  const [pedCastFeatured, setPedCastFeatured] = useState(34);
  const [pedObjPlanned, setPedObjPlanned] = useState(24);
  const [pedObjDone, setPedObjDone] = useState(21);

  const [auditSearch, setAuditSearch] = useState('');

  // Load local + server + Firestore per active institution
  useEffect(() => {
    setRecords(loadStage13LocalRecords(instId));
    setBridge(loadArtisticOperationalBridge(instId, activeInstitution.name));
    setSedeName(
      instId.includes('conservatorio') || instId.includes('sur')
        ? 'Sede Conservatorio & Danza Sur'
        : 'Sede Centro Cultural Principal'
    );

    let cancelled = false;
    fetchStage13ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    }).then((serverList) => {
      if (!cancelled && serverList && serverList.length > 0) {
        setRecords(serverList);
        saveStage13LocalRecords(instId, serverList);
      }
    });

    const unsub = subscribeStage13RecordsFromFirestore(instId, (fsList) => {
      if (fsList.length > 0) {
        setRecords((prev) => {
          const map = new Map<string, Stage13Record>();
          prev.forEach((p) => map.set(p.id, p));
          fsList.forEach((f) => map.set(f.id, f));
          const merged = Array.from(map.values());
          saveStage13LocalRecords(instId, merged);
          return merged;
        });
      }
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [instId, activeInstitution.name, viewerUid, effectiveRole, viewerAx02Code]);

  // Reset dynamic form defaults when switching AX-13 capability
  useEffect(() => {
    const nextPayload: Record<string, unknown> = {};
    if (activeCap.requiresNonClinicalBoundary) {
      nextPayload.pedagogicalSource = STAGE13_TEACHING_SOURCES[1];
    }
    setPayload(nextPayload);
    setFeedback(null);
  }, [activeCap.code, activeCap.requiresNonClinicalBoundary]);

  const viewerContext = useMemo(
    () => ({
      uid: viewerUid,
      institutionId: instId,
      role: effectiveRole,
      ax02Code: viewerAx02Code,
    }),
    [viewerUid, instId, effectiveRole, viewerAx02Code]
  );

  const visibleRecords = useMemo(() => {
    return records
      .map((r) => sanitizeStage13RecordForViewerPure(r, viewerContext))
      .filter((r): r is Stage13Record => Boolean(r))
      .filter((r) => {
        if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
          if (!lockedCapabilityCodes.includes(r.ax13Code)) return false;
        } else if (defaultCategoryIds && defaultCategoryIds.length > 0) {
          if (!defaultCategoryIds.includes(r.categoryId)) return false;
        }
        if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const cap = getStage13Capability(r.ax13Code);
          const hay = `${r.ax13Code} ${cap?.title || ''} ${r.productionTitle || ''} ${
            r.artistName || ''
          } ${r.disciplineOrService} ${r.sedeName} ${r.status}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    records,
    viewerContext,
    lockedCapabilityCodes,
    defaultCategoryIds,
    filterStatus,
    searchQuery,
  ]);

  const analytics = useMemo(() => computeStage13AnalyticsPure(visibleRecords), [visibleRecords]);

  const canWriteActiveCap = useMemo(
    () => canWriteStage13RecordPure(viewerContext, activeCap),
    [viewerContext, activeCap]
  );

  const inspectedRecord = useMemo(
    () => visibleRecords.find((r) => r.id === inspectedRecordId) || null,
    [visibleRecords, inspectedRecordId]
  );

  // Calculator live results
  const calcPracticeResult = useMemo(
    () =>
      evaluatePracticeConditioningVocalPure({
        disciplineLabel: calcDiscipline,
        practiceHoursWeek: calcPracticeHours,
        rehearsalHoursWeek: calcRehearsalHours,
        restDaysPerWeek: calcRestDays,
        perceivedFatigue1to10: calcFatigue,
        hoarsenessOrPainFlag: calcHoarseOrPain,
        isMinor: calcIsMinor,
        sourceLabel: calcSource,
      }),
    [
      calcDiscipline,
      calcPracticeHours,
      calcRehearsalHours,
      calcRestDays,
      calcFatigue,
      calcHoarseOrPain,
      calcIsMinor,
      calcSource,
    ]
  );

  const parseScores = (raw: string) =>
    raw
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n));

  const calcAuditionResult = useMemo(
    () =>
      evaluateAuditionRubricAndTiesPure({
        productionTitle: audProduction,
        passingScorePct: audPassing,
        openSlots: audSlots,
        candidates: [
          { candidateCode: 'POST-01', candidateName: 'Camila Duarte', jurorScores: parseScores(audCand1Scores), techniquePct: 92 },
          { candidateCode: 'POST-02', candidateName: 'Sofía Navarro', jurorScores: parseScores(audCand2Scores), techniquePct: 89 },
          { candidateCode: 'POST-03', candidateName: 'Tomás Pereyra', jurorScores: parseScores(audCand3Scores), techniquePct: 78 },
        ],
      }),
    [audProduction, audPassing, audSlots, audCand1Scores, audCand2Scores, audCand3Scores]
  );

  const runNumbersList = useMemo(
    () => [
      { order: 1, title: 'Apertura Ensamble Coral', durationMin: 12, castTag: 'Coro Juvenil', cueVerified: true },
      { order: 2, title: 'Solo Contemporáneo — Ejes', durationMin: 8, castTag: 'Elenco A', cueVerified: true },
      { order: 3, title: 'Cuadro Fusión Teatro y Danza', durationMin: 16, castTag: 'Elenco A', cueVerified: runCue3Verified },
      { order: 4, title: 'Cierre Orquesta & Ballet', durationMin: 18, castTag: 'Elenco General', cueVerified: true },
    ],
    [runCue3Verified]
  );

  const calcRunSheetResult = useMemo(
    () =>
      evaluateRehearsalRunSheetAndShowcasePure({
        productionTitle: runTitle,
        numbers: runNumbersList,
        intermissionMin: runIntermission,
        venueCapacity: runVenueCap,
        ticketsIssued: runTicketsIssued,
      }),
    [runTitle, runNumbersList, runIntermission, runVenueCap, runTicketsIssued]
  );

  const calcWardrobeResult = useMemo(
    () =>
      evaluateWardrobeLoansAndBudgetPure({
        productionTitle: wbProd,
        allocatedBudgetARS: wbBudgetARS,
        costumeSpendARS: wbCostumeARS,
        laundryAndRepairARS: wbLaundryARS,
        instrumentsTotal: wbInstTotal,
        instrumentsOverdue: wbInstOverdue,
        castNeedingWardrobe: wbCastNeed,
        wardrobeReadyCount: wbWardrobeReady,
      }),
    [wbProd, wbBudgetARS, wbCostumeARS, wbLaundryARS, wbInstTotal, wbInstOverdue, wbCastNeed, wbWardrobeReady]
  );

  const calcPedagogyResult = useMemo(
    () =>
      evaluateArtisticPedagogyAndRetentionPure({
        scopeLabel: pedScope,
        enrolledStart: pedEnrolledStart,
        retainedEnd: pedRetainedEnd,
        scholarshipStudents: pedScholTotal,
        scholarshipRetained: pedScholRetained,
        eligibleCastStudents: pedCastEligible,
        studentsWithFeaturedRole: pedCastFeatured,
        curricularObjectivesPlanned: pedObjPlanned,
        curricularObjectivesCompleted: pedObjDone,
      }),
    [
      pedScope,
      pedEnrolledStart,
      pedRetainedEnd,
      pedScholTotal,
      pedScholRetained,
      pedCastEligible,
      pedCastFeatured,
      pedObjPlanned,
      pedObjDone,
    ]
  );

  const auditMatrixChartData = useMemo(() => {
    return ATHLONIX_STAGE13_CATEGORIES.map((cat) => ({
      category: cat.id,
      label: cat.shortTitle,
      activos: visibleRecords.filter((r) => r.categoryId === cat.id).length,
    }));
  }, [visibleRecords]);

  const filteredAuditList = useMemo(() => {
    return ATHLONIX_STAGE13_CAPABILITIES.filter((c) => {
      if (auditSearch.trim()) {
        const q = auditSearch.toLowerCase();
        const hay = `${c.title} ${c.categoryTitle} ${c.hostModuleId} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [auditSearch]);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!canWriteActiveCap) {
      setFeedback({
        type: 'error',
        msg: `El rol activo (${effectiveRole}) no tiene permiso de escritura sobre "${activeCap.title}".`,
      });
      return;
    }

    const effectiveArtist = artistName.trim() || String(payload.artistName || '').trim();
    const effectiveProd = productionTitle.trim() || String(payload.productionTitle || '').trim();

    const mergedPayload: Record<string, unknown> = {
      ...payload,
      ...(effectiveArtist && !payload.artistName ? { artistName: effectiveArtist } : {}),
      ...(effectiveProd && !payload.productionTitle ? { productionTitle: effectiveProd } : {}),
    };

    const validation = validateStage13DraftPure({
      cap: activeCap,
      payload: mergedPayload,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      sedeName,
      disciplineOrService,
      responsibleName,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
      mediaUrl,
      existingRecords: records,
      productionTitle: effectiveProd,
      artistName: effectiveArtist,
    });

    if (!validation.ok) {
      setFeedback({ type: 'error', msg: validation.errors.join(' ') });
      return;
    }

    setSaving(true);
    try {
      const nowISO = new Date().toISOString();
      const newRecord: Stage13Record = {
        id: `ax13_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        institutionId: instId,
        ax13Code: activeCap.code,
        categoryId: activeCap.categoryId,
        sedeName: sedeName.trim(),
        disciplineOrService,
        responsibleName: responsibleName.trim(),
        productionTitle: effectiveProd || undefined,
        castGroup: castGroup.trim() || undefined,
        artistName: effectiveArtist || undefined,
        artistDniMasked: artistDni.trim() ? maskDniStage13Pure(artistDni) : undefined,
        status: activeCap.workflowStates[0] || 'Borrador',
        privacyTier: activeCap.privacyTier,
        protectionLevel: activeCap.protectionLevel,
        isMinor,
        guardianVerified,
        guardianConsentVerified,
        directionApproved: isLeader,
        pedagogicalSourceValidated: validation.pedagogicalSourceValidated,
        bibliographicSource: mergedPayload.pedagogicalSource
          ? String(mergedPayload.pedagogicalSource)
          : undefined,
        mediaUrl: mediaUrl.trim() || undefined,
        isLocked: false,
        payload: mergedPayload,
        derivedMetrics: computeStage13DerivedMetricsPure(activeCap.code, mergedPayload),
        versionNumber: 1,
        corrections: [],
        accessLogs: [
          {
            id: `acc_${Date.now()}`,
            atISO: nowISO,
            viewerUid,
            viewerRole: effectiveRole,
            viewerAx02Code,
            action: 'CREACION_REGISTRO',
          },
        ],
        history: [
          {
            id: `h13_${Date.now()}`,
            atISO: nowISO,
            actorUid: viewerUid,
            actorName: viewerName,
            actorRole: effectiveRole,
            action: 'ALTA_REGISTRO_ARTISTICO',
            summary: `${activeCap.title}`,
          },
        ],
        createdByUid: viewerUid,
        createdByName: viewerName,
        createdByRole: effectiveRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };

      const srv = await saveStage13ServerRecord({
        record: newRecord,
        actorUid: viewerUid,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
      });

      if (!srv.ok) {
        setFeedback({ type: 'error', msg: srv.error || 'Error guardando registro.' });
        return;
      }

      const persisted = srv.record || newRecord;
      const updated = [persisted, ...records];
      setRecords(updated);
      saveStage13LocalRecords(instId, updated);

      if (canSyncStage13ToFirestore()) {
        await upsertStage13RecordToFirestore(instId, persisted);
      }

      logAudit(
        'STAGE13_RECORD_CREATED',
        `${activeCap.title} · ${sedeName}`,
        'Arte y Expresión'
      );
      addNotification({
        title: `${activeCap.title} guardado`,
        body: `Registro "${activeCap.title}" guardado correctamente.`,
        level: 'info',
        moduleId: activeCap.hostModuleId,
      });
      setFeedback({ type: 'ok', msg: `Registro "${activeCap.title}" guardado y auditado.` });
      setPayload(activeCap.requiresNonClinicalBoundary ? { pedagogicalSource: STAGE13_TEACHING_SOURCES[1] } : {});
      setArtistName('');
      setArtistDni('');
      setMediaUrl('');
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (record: Stage13Record, nextStatus: string) => {
    const res = transitionStage13WorkflowPure({
      record,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'No se pudo cambiar el estado.' });
      return;
    }
    const srv = await transitionStage13RecordOnServer({
      recordId: record.id,
      institutionId: instId,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!srv.ok) {
      setFeedback({ type: 'error', msg: srv.error || 'Error en servidor al transicionar.' });
      return;
    }
    const nextRec = srv.record || res.record;
    const nextList = records.map((r) => (r.id === record.id ? nextRec : r));
    setRecords(nextList);
    saveStage13LocalRecords(instId, nextList);
    if (canSyncStage13ToFirestore()) {
      await upsertStage13RecordToFirestore(instId, nextRec);
    }
    setFeedback({ type: 'ok', msg: `${getStage13Capability(record.ax13Code)?.title || 'Registro'} actualizado a "${nextStatus}".` });
  };

  const handleLockRecord = async (record: Stage13Record) => {
    const res = closeAndLockStage13RecordPure({
      record,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'No se pudo bloquear el registro.' });
      return;
    }
    const srv = await lockStage13RecordOnServer({
      recordId: record.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!srv.ok) {
      setFeedback({ type: 'error', msg: srv.error || 'Error bloqueando registro.' });
      return;
    }
    const locked = srv.record || res.record;
    const nextList = records.map((r) => (r.id === record.id ? locked : r));
    setRecords(nextList);
    saveStage13LocalRecords(instId, nextList);
    if (canSyncStage13ToFirestore()) {
      await upsertStage13RecordToFirestore(instId, locked);
    }
    addNotification({
      title: `${getStage13Capability(record.ax13Code)?.title || 'Registro'} cerrado`,
      body: `Registro cerrado e inmutable.`,
      level: 'info',
      moduleId: activeCap.hostModuleId,
    });
  };

  const handleAppendCorrection = async (record: Stage13Record) => {
    const res = appendStage13CorrectionPure({
      record,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      reason: amendReason,
      correctionText: amendText,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'No se pudo emitir la enmienda.' });
      return;
    }
    const srv = await appendStage13CorrectionOnServer({
      recordId: record.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: amendReason,
      correctionText: amendText,
    });
    if (!srv.ok) {
      setFeedback({ type: 'error', msg: srv.error || 'Error guardando enmienda.' });
      return;
    }
    const amended = srv.record || res.record;
    const nextList = records.map((r) => (r.id === record.id ? amended : r));
    setRecords(nextList);
    saveStage13LocalRecords(instId, nextList);
    if (canSyncStage13ToFirestore()) {
      await upsertStage13RecordToFirestore(instId, amended);
    }
    setAmendReason('');
    setAmendText('');
    setFeedback({ type: 'ok', msg: 'Enmienda aditiva registrada.' });
  };

  const handleDeleteRecord = async (record: Stage13Record) => {
    if (record.isLocked) {
      setFeedback({ type: 'error', msg: 'Un registro cerrado/bloqueado es inmutable y no se elimina.' });
      return;
    }
    await deleteStage13RecordOnServer({ recordId: record.id, institutionId: instId });
    const nextList = records.filter((r) => r.id !== record.id);
    setRecords(nextList);
    saveStage13LocalRecords(instId, nextList);
    if (canSyncStage13ToFirestore()) {
      await deleteStage13RecordFromFirestore(instId, record.id);
    }
    if (inspectedRecordId === record.id) setInspectedRecordId(null);
  };

  const handleOpenInspect = (record: Stage13Record) => {
    const logged = appendStage13AccessLogPure(record, viewerContext, 'INSPECCION_DETALLE');
    const nextList = records.map((r) => (r.id === record.id ? logged : r));
    setRecords(nextList);
    saveStage13LocalRecords(instId, nextList);
    setInspectedRecordId(record.id);
  };

  const parseBatchRows = (): Stage13BatchRowInput[] => {
    return batchRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((p) => p.trim());
        return {
          ax13Code: activeCap.code,
          artistName: parts[0] || '',
          productionTitle: parts[1] || 'Gala Institucional 2026',
          sedeName: parts[2] || sedeName,
          disciplineOrService: parts[3] || disciplineOrService,
          technicalLevel: parts[4] || 'Intermedio',
          rehearsalAttendancePct: Number(parts[5] || 90),
          isMinor: parts[6] === 'true',
          guardianVerified: parts[7] === 'true',
          guardianConsentVerified: parts[8] === 'true',
        };
      });
  };

  const handlePreviewBatch = () => {
    const parsed = parseBatchRows();
    setBatchPreview(buildStage13BatchPreviewPure(parsed, activeCap.code));
  };

  const handleConfirmBatch = async () => {
    if (!batchPreview || batchPreview.validRows.length === 0) return;
    setBatchLoading(true);
    try {
      const idempKey = `batch13_${instId}_${activeCap.code}_${batchPreview.validRows.length}_${batchRaw.length}`;
      const srv = await executeStage13BulkServer({
        institutionId: instId,
        ax13Code: activeCap.code,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
        idempotencyKey: idempKey,
        rows: batchPreview.validRows,
      });

      let newCreated = srv.records;
      if (!srv.ok || newCreated.length === 0) {
        // Offline / pure fallback preserves idempotency and validation
        const nowISO = new Date().toISOString();
        newCreated = batchPreview.validRows.map((row, idx) => ({
          id: `batch13_${Date.now()}_${idx}`,
          institutionId: instId,
          ax13Code: row.ax13Code || activeCap.code,
          categoryId: activeCap.categoryId,
          sedeName: row.sedeName || sedeName,
          disciplineOrService: row.disciplineOrService || disciplineOrService,
          responsibleName: viewerName,
          productionTitle: row.productionTitle,
          artistName: row.artistName,
          status: activeCap.workflowStates[0] || 'Borrador',
          privacyTier: activeCap.privacyTier,
          protectionLevel: activeCap.protectionLevel,
          isMinor: Boolean(row.isMinor),
          guardianVerified: Boolean(row.guardianVerified),
          guardianConsentVerified: Boolean(row.guardianConsentVerified),
          payload: { ...row },
          derivedMetrics: computeStage13DerivedMetricsPure(activeCap.code, { ...row }),
          versionNumber: 1,
          corrections: [],
          accessLogs: [],
          history: [
            {
              id: `hbatch_${Date.now()}_${idx}`,
              atISO: nowISO,
              actorUid: viewerUid,
              actorName: viewerName,
              actorRole: effectiveRole,
              action: 'ALTA_LOTE_ARTISTICO',
              summary: `Importado por lote (${activeCap.title})`,
            },
          ],
          createdByUid: viewerUid,
          createdByName: viewerName,
          createdByRole: effectiveRole,
          createdAtISO: nowISO,
          updatedAtISO: nowISO,
        }));
      }

      const merged = [...newCreated, ...records];
      setRecords(merged);
      saveStage13LocalRecords(instId, merged);
      if (canSyncStage13ToFirestore()) {
        for (const rec of newCreated) {
          await upsertStage13RecordToFirestore(instId, rec);
        }
      }
      addNotification({
        title: 'Lote procesado',
        body: `Lote procesado: ${newCreated.length} registro(s).`,
        level: 'info',
        moduleId: activeCap.hostModuleId,
      });
      setShowBatchModal(false);
      setBatchPreview(null);
    } finally {
      setBatchLoading(false);
    }
  };

  if (isDerivedViewer) {
    return (
      <div
        className={`rounded-2xl border p-6 ${
          isDark ? 'border-rose-500/30 bg-rose-500/10 text-rose-200' : 'border-rose-200 bg-rose-50 text-rose-900'
        }`}
      >
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-6 w-6 text-rose-500 shrink-0" />
          <div>
            <h3 className="font-bold text-base">Acceso Restringido — Rol Derivante Externo</h3>
            <p className="text-xs mt-1 opacity-90">
              Por política de aislamiento y privacidad artística, los roles derivantes externos no tienen acceso a fichas técnicas, medidas de vestuario ni deliberaciones de jurado.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const subCardCls =
    'rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/55 text-[var(--sp-text)]';
  const inputCls = 'sp-input w-full px-3 py-2 text-xs';

  return (
    <div className="space-y-4">
      <ModernWorkspaceHeader
        metaSegments={[
          'Arte & Expresión',
          activeInstitution.name,
          effectiveRole,
          'Reglas Locales Activas',
        ]}
        title={title}
        subtitle={!compactMode ? subtitle : undefined}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportStage13MinimizedCSV({
                  institutionName: activeInstitution.name,
                  records: visibleRecords,
                  viewerUid,
                  institutionId: instId,
                  viewerRole: effectiveRole,
                  viewerAx02Code,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] px-3 py-2 text-xs font-semibold hover:border-[var(--sp-border-strong)] transition cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
              <span>CSV Minimizado</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportStage13MinimizedPDF({
                  institutionName: activeInstitution.name,
                  records: visibleRecords,
                  viewerUid,
                  institutionId: instId,
                  viewerRole: effectiveRole,
                  viewerAx02Code,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] px-3 py-2 text-xs font-semibold hover:border-[var(--sp-border-strong)] transition cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-sky-500" />
              <span>PDF Minimizado</span>
            </button>
            {isFaculty && (
              <button
                type="button"
                onClick={() => setShowBatchModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white px-3.5 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                <span>Carga Masiva</span>
              </button>
            )}
          </div>
        }
        kpis={[
          { label: 'Registros Visibles', value: analytics.totalRecords },
          { label: 'Cobertura Áreas', value: `${analytics.coveragePct}%`, accent: 'sky' },
          { label: 'Cierres Bloqueados', value: analytics.lockedCount, accent: 'emerald' },
          { label: 'Consent. Menores OK', value: analytics.minorConsentOkCount, accent: 'amber' },
        ]}
        footerSlot={
          <ModernSegmentedTabs
            value={activeTab}
            onChange={(next) => setActiveTab(next as WorkbenchTabId)}
            items={[
              { id: 'registro', label: 'Operación & Registro', icon: <Palette className="h-3.5 w-3.5" /> },
              { id: 'calculadoras', label: 'Calculadoras Artísticas', icon: <Music className="h-3.5 w-3.5" /> },
              { id: 'lotes_puente', label: 'Puente & Lotes Masivos', icon: <Users className="h-3.5 w-3.5" /> },
              ...(showAuditMatrix
                ? [
                    {
                      id: 'auditoria' as const,
                      label: 'Catálogo de Funciones',
                      icon: <BarChart3 className="h-3.5 w-3.5" />,
                    },
                  ]
                : []),
            ]}
          />
        }
      />

      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TAB 1: OPERACIÓN & REGISTRO */}
      {activeTab === 'registro' && (
        <div className="sp-modern-shell p-4 sm:p-5 grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Selector + Form */}
          <div className="xl:col-span-5 space-y-4">
            <ModernSegmentedTabs
              value={selectedCategory}
              onChange={(next) => setSelectedCategory(next as Ax13CategoryId)}
              items={scopedCategories.map((cat) => ({
                id: cat.id,
                label: cat.shortTitle,
              }))}
            />

            {/* Capability Select */}
            <div className={`${subCardCls} p-3.5 space-y-2.5`}>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sp-text-muted)]">
                Función Artística ({categoryCaps.length} en vista)
              </label>
              <select
                value={activeCap.code}
                onChange={(e) => setSelectedCode(e.target.value)}
                className={inputCls}
              >
                {categoryCaps.map((cap) => (
                  <option key={cap.code} value={cap.code}>
                    {cap.title}
                  </option>
                ))}
              </select>

              <p className="text-xs text-[var(--sp-text-muted)]">{activeCap.description}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="font-semibold text-violet-600 dark:text-purple-300">
                  {PRIVACY_LABEL[activeCap.privacyTier]}
                </span>
                {activeCap.lockable && (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-300">
                    · Bloqueable
                  </span>
                )}
              </div>

              {activeCap.requiresNonClinicalBoundary && (
                <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{STAGE13_NON_CLINICAL_BOUNDARY_NOTICE}</span>
                </div>
              )}

              {activeCap.requiresJuryConfidentiality && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2.5 text-[11px] text-rose-800 dark:text-rose-300 flex items-start gap-2">
                  <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Privacidad estricta: las observaciones y deliberaciones del jurado quedan ocultas para postulantes y público general.</span>
                </div>
              )}

              {activeCap.requiresRestrictedMeasurements && (
                <div className="rounded-lg border border-pink-500/35 bg-pink-500/10 p-2.5 text-[11px] text-pink-800 dark:text-pink-300 flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Medidas corporales restringidas exclusivamente a Dirección/Vestuario y al alumno o tutor legal.</span>
                </div>
              )}
            </div>

            {/* Adaptive Form */}
            <form onSubmit={handleSaveRecord} className={`${subCardCls} p-3.5 space-y-3`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                    Sede / Espacio
                  </label>
                  <input
                    value={sedeName}
                    onChange={(e) => setSedeName(e.target.value)}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                    Disciplina / Cátedra
                  </label>
                  <select
                    value={disciplineOrService}
                    onChange={(e) => setDisciplineOrService(e.target.value)}
                    className={inputCls}
                  >
                    {STAGE13_ARTISTIC_DISCIPLINES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                    Docente / Responsable
                  </label>
                  <input
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                    className={inputCls}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                    Elenco / Grupo
                  </label>
                  <input
                    value={castGroup}
                    onChange={(e) => setCastGroup(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                    Obra / Muestra
                  </label>
                  <input
                    value={productionTitle}
                    onChange={(e) => setProductionTitle(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                    Alumno / DNI (Enmascarado)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      value={artistName}
                      onChange={(e) => setArtistName(e.target.value)}
                      placeholder="Nombre"
                      className={inputCls}
                    />
                    <input
                      value={artistDni}
                      onChange={(e) => setArtistDni(e.target.value)}
                      placeholder="DNI"
                      className={`${inputCls} w-24`}
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic capability fields */}
              <div className="border-t border-[var(--sp-border)] pt-2.5 space-y-2.5">
                {activeCap.fields.map((field) => {
                  const val = payload[field.key];
                  if (field.type === 'select') {
                    return (
                      <div key={field.key}>
                        <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                          {field.label} {field.required && <span className="text-rose-500">*</span>}
                        </label>
                        <select
                          value={String(val || '')}
                          onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.value }))}
                          className={inputCls}
                          required={field.required}
                        >
                          <option value="">Seleccionar...</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }
                  if (field.type === 'textarea') {
                    return (
                      <div key={field.key}>
                        <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                          {field.label} {field.required && <span className="text-rose-500">*</span>}
                        </label>
                        <textarea
                          rows={2}
                          value={String(val || '')}
                          onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.value }))}
                          placeholder={field.placeholder}
                          className={inputCls}
                          required={field.required}
                        />
                      </div>
                    );
                  }
                  if (field.type === 'boolean') {
                    return (
                      <label key={field.key} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.checked }))}
                          className="accent-[var(--sp-accent)]"
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  }
                  return (
                    <div key={field.key}>
                      <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                        {field.label} {field.unit ? `(${field.unit})` : ''}{' '}
                        {field.required && <span className="text-rose-500">*</span>}
                      </label>
                      <input
                        type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'url' ? 'url' : 'text'}
                        min={field.min}
                        max={field.max}
                        value={val === undefined ? '' : String(val)}
                        onChange={(e) =>
                          setPayload((p) => ({
                            ...p,
                            [field.key]:
                              field.type === 'number'
                                ? e.target.value === ''
                                  ? ''
                                  : Number(e.target.value)
                                : e.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className={inputCls}
                        required={field.required}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[var(--sp-border)] pt-2.5 space-y-2">
                <div className="flex flex-wrap gap-3 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                      className="accent-[var(--sp-accent)]"
                    />
                    <span>Participante Menor de Edad</span>
                  </label>
                  {isMinor && (
                    <>
                      <label className="flex items-center gap-1.5 cursor-pointer text-amber-700 dark:text-amber-300">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                          className="accent-amber-500"
                        />
                        <span>Responsable Legal Verificado</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer text-emerald-700 dark:text-emerald-300">
                        <input
                          type="checkbox"
                          checked={guardianConsentVerified}
                          onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                          className="accent-emerald-500"
                        />
                        <span>Consentimiento Escénico/Imagen OK</span>
                      </label>
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">
                    Material / Partitura / Video HTTPS (opcional)
                  </label>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://..."
                    className={inputCls}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || !canWriteActiveCap}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] disabled:opacity-50 text-white py-2.5 text-xs font-bold transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{saving ? 'Guardando...' : 'Registrar Capacidad'}</span>
              </button>
            </form>
          </div>

          {/* Right: Records List + Inspector */}
          <div className="xl:col-span-7 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-[var(--sp-text-soft)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por obra, alumno o disciplina..."
                  className={`${inputCls} pl-8`}
                />
              </div>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className={`${inputCls} sm:w-48`}
              >
                <option value="ALL">Todos los estados</option>
                {Array.from(new Set(visibleRecords.map((r) => r.status))).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {visibleRecords.length === 0 ? (
                <ModernEmptyState
                  icon={<Sparkles className="w-5 h-5" />}
                  title="Sin registros artísticos"
                  description={`No hay registros visibles para tu rol o filtros en ${activeInstitution.name}.`}
                />
              ) : (
                visibleRecords.map((rec) => {
                  const cap = getStage13Capability(rec.ax13Code);
                  const severity = rec.derivedMetrics?.severity || 'ok';
                  return (
                    <div key={rec.id} className={`${subCardCls} p-3.5 space-y-2`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                            <span className="font-display text-xs font-bold text-[var(--sp-text)]">
                              {cap?.title || 'Registro Artístico'}
                            </span>
                            <span className="text-[var(--sp-text-muted)]">· {rec.status}</span>
                            {rec.isLocked && (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300 font-semibold">
                                · <Lock className="h-3 w-3" /> Bloqueado
                              </span>
                            )}
                            {rec.isMinor && (
                              <span className="text-amber-600 dark:text-amber-300 font-semibold">
                                · Menor · Consentimiento {rec.guardianConsentVerified ? 'OK' : 'Pendiente'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--sp-text-muted)] mt-1">
                            {rec.sedeName} · {rec.disciplineOrService}
                            {rec.productionTitle ? ` · ${rec.productionTitle}` : ''}
                            {rec.artistName ? ` · Intérprete: ${rec.artistName}` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenInspect(rec)}
                            className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-2)] px-2.5 py-1 text-[11px] hover:border-[var(--sp-border-strong)] cursor-pointer"
                          >
                            <History className="h-3 w-3 inline mr-1" />
                            Detalle ({rec.history.length})
                          </button>
                          {!rec.isLocked && cap?.lockable && isFaculty && (
                            <button
                              type="button"
                              onClick={() => handleLockRecord(rec)}
                              className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-[11px] hover:bg-emerald-500/20 cursor-pointer"
                            >
                              <Lock className="h-3 w-3 inline mr-1" />
                              Cerrar
                            </button>
                          )}
                          {!rec.isLocked && isFaculty && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              className="rounded-lg border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {rec.derivedMetrics && (
                        <div className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${SEVERITY_STYLE[severity]}`}>
                          {rec.derivedMetrics.summaryLabel}
                        </div>
                      )}

                      {!rec.isLocked && cap && canWriteStage13RecordPure(viewerContext, cap) && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {cap.workflowStates
                            .filter((st) => st !== rec.status)
                            .slice(0, 3)
                            .map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleTransition(rec, st)}
                                className="text-[10px] rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-2)] px-2 py-1 hover:border-[var(--sp-border-strong)] cursor-pointer"
                              >
                                → {st}
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {inspectedRecord && (
              <div className={`${subCardCls} p-4 space-y-3`}>
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--sp-text)]">
                    Trazabilidad & Enmiendas Aditivas
                  </h4>
                  <button type="button" onClick={() => setInspectedRecordId(null)} className="cursor-pointer">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <pre className="text-[11px] rounded-lg bg-[var(--sp-surface-2)] p-2.5 overflow-x-auto border border-[var(--sp-border)] font-mono">
                  {JSON.stringify(inspectedRecord.payload, null, 2)}
                </pre>

                {inspectedRecord.corrections.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold">Enmiendas registradas:</div>
                    {inspectedRecord.corrections.map((c) => (
                      <div
                        key={c.id}
                        className="text-[11px] rounded-lg border border-amber-500/30 bg-amber-500/10 p-2"
                      >
                        <strong>{c.reason}</strong> — {c.correctionText} ({c.actorName})
                      </div>
                    ))}
                  </div>
                )}

                {isFaculty && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <input
                      value={amendReason}
                      onChange={(e) => setAmendReason(e.target.value)}
                      placeholder="Motivo de enmienda..."
                      className={inputCls}
                    />
                    <input
                      value={amendText}
                      onChange={(e) => setAmendText(e.target.value)}
                      placeholder="Texto aclaratorio aditivo..."
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => handleAppendCorrection(inspectedRecord)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Agregar Enmienda</span>
                    </button>
                  </div>
                )}

                <div className="text-[11px] text-[var(--sp-text-muted)] space-y-1 max-h-28 overflow-y-auto">
                  {inspectedRecord.history.map((h) => (
                    <div key={h.id}>
                      • {h.atISO.slice(0, 16)} · <strong>{h.action}</strong> ({h.actorName}): {h.summary}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: 5 CALCULADORAS ARTÍSTICAS DETERMINÍSTICAS */}
      {activeTab === 'calculadoras' && (
        <div className="sp-modern-shell p-4 sm:p-5 space-y-4">
          <ModernSegmentedTabs
            value={calcTab}
            onChange={(next) => setCalcTab(next as CalcSubTab)}
            items={[
              { id: 'practice_vocal', label: 'Carga Danza & Cuidado Vocal' },
              { id: 'audition_ties', label: 'Rúbrica Audición & Empates' },
              { id: 'runsheet_showcase', label: 'Run-Sheet Gala & Aforo' },
              { id: 'wardrobe_budget', label: 'Vestuario ARS$ & Instrumentos' },
              { id: 'pedagogy_retention', label: 'Pedagogía, Rotación & Becas' },
            ]}
          />

          {calcTab === 'practice_vocal' && (
            <div className={`${subCardCls} p-4 space-y-3`}>
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-300">
                {STAGE13_NON_CLINICAL_BOUNDARY_NOTICE}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Disciplina</label>
                  <input value={calcDiscipline} onChange={(e) => setCalcDiscipline(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Práctica Semanal (h)</label>
                  <input type="number" value={calcPracticeHours} onChange={(e) => setCalcPracticeHours(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Ensayos Semanales (h)</label>
                  <input type="number" value={calcRehearsalHours} onChange={(e) => setCalcRehearsalHours(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Días de Descanso</label>
                  <input type="number" value={calcRestDays} onChange={(e) => setCalcRestDays(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Fatiga Percibida (1-10)</label>
                  <input type="number" min={1} max={10} value={calcFatigue} onChange={(e) => setCalcFatigue(Number(e.target.value))} className={inputCls} />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Fuente Pedagógica Referencial</label>
                  <select value={calcSource} onChange={(e) => setCalcSource(e.target.value)} className={inputCls}>
                    {STAGE13_TEACHING_SOURCES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col justify-end gap-1.5 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={calcHoarseOrPain} onChange={(e) => setCalcHoarseOrPain(e.target.checked)} />
                    <span>Disfonía / Molestia</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input type="checkbox" checked={calcIsMinor} onChange={(e) => setCalcIsMinor(e.target.checked)} />
                    <span>Alumno Menor</span>
                  </label>
                </div>
              </div>
              <div className={`rounded-xl border p-3 text-xs space-y-1 ${SEVERITY_STYLE[calcPracticeResult.severity]}`}>
                <div className="font-bold">
                  Carga total: {calcPracticeResult.totalLoadHours}h / semana (Tope orientativo {calcPracticeResult.maxRecommendedHours}h)
                </div>
                {calcPracticeResult.warnings.length === 0 ? (
                  <div>Carga equilibrada dentro de parámetros pedagógicos preventivos.</div>
                ) : (
                  calcPracticeResult.warnings.map((w, idx) => <div key={idx}>• {w}</div>)
                )}
              </div>
            </div>
          )}

          {calcTab === 'audition_ties' && (
            <div className={`${subCardCls} p-4 space-y-3`}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Producción / Audición</label>
                  <input value={audProduction} onChange={(e) => setAudProduction(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Puntaje Corte (%)</label>
                  <input type="number" value={audPassing} onChange={(e) => setAudPassing(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Cupos Titulares</label>
                  <input type="number" value={audSlots} onChange={(e) => setAudSlots(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">POST-01 Puntajes Jurado</label>
                  <input value={audCand1Scores} onChange={(e) => setAudCand1Scores(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">POST-02 Puntajes Jurado</label>
                  <input value={audCand2Scores} onChange={(e) => setAudCand2Scores(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">POST-03 Puntajes Jurado</label>
                  <input value={audCand3Scores} onChange={(e) => setAudCand3Scores(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[var(--sp-border)]">
                <table className="sp-modern-table w-full text-xs">
                  <thead className="bg-[var(--sp-surface-2)]">
                    <tr className="text-left">
                      <th className="py-2 px-3">Orden</th>
                      <th className="py-2 px-3">Postulante</th>
                      <th className="py-2 px-3">Promedio</th>
                      <th className="py-2 px-3">Dispersión Jurado</th>
                      <th className="py-2 px-3">Banda de Selección</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calcAuditionResult.ranking.map((row) => (
                      <tr key={row.candidateCode}>
                        <td className="py-2 px-3 font-bold">#{row.rank}</td>
                        <td className="py-2 px-3">{row.candidateName}</td>
                        <td className="py-2 px-3 font-mono">{row.averageScore} pts</td>
                        <td className="py-2 px-3 font-mono">
                          {row.jurorSpread} pts {row.needsDeliberationReview ? '⚠ Revisar' : ''}
                        </td>
                        <td className="py-2 px-3 font-semibold text-sky-600 dark:text-sky-400">
                          {row.selectionBand}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {calcTab === 'runsheet_showcase' && (
            <div className={`${subCardCls} p-4 space-y-3`}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Nombre de Gala</label>
                  <input value={runTitle} onChange={(e) => setRunTitle(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Entreacto (min)</label>
                  <input type="number" value={runIntermission} onChange={(e) => setRunIntermission(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Aforo Sala</label>
                  <input type="number" value={runVenueCap} onChange={(e) => setRunVenueCap(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Entradas QR Emitidas</label>
                  <input type="number" value={runTicketsIssued} onChange={(e) => setRunTicketsIssued(Number(e.target.value))} className={inputCls} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={runCue3Verified} onChange={(e) => setRunCue3Verified(e.target.checked)} />
                <span>Cues de iluminación/sonido del Cuadro #3 verificados en ensayo técnico</span>
              </label>
              <div className={`rounded-xl border p-3 text-xs space-y-1 ${SEVERITY_STYLE[calcRunSheetResult.severity]}`}>
                <div className="font-bold">
                  Duración total función: {calcRunSheetResult.totalShowMinutes} min · Ocupación: {calcRunSheetResult.occupancyPct}% ({calcRunSheetResult.ticketsIssued}/{calcRunSheetResult.venueCapacity})
                </div>
                {calcRunSheetResult.quickChangeAlerts.map((a, i) => (
                  <div key={i}>• {a}</div>
                ))}
                {calcRunSheetResult.unverifiedCues.length > 0 && (
                  <div>• Cues sin validar: {calcRunSheetResult.unverifiedCues.join(', ')}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  exportStage13ProgramHandbillPDF({
                    institutionName: activeInstitution.name,
                    productionTitle: runTitle,
                    venueName: sedeName,
                    galaDate: new Date().toISOString().slice(0, 10),
                    directorName: responsibleName,
                    numbers: runNumbersList,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Descargar Programa Digital de Gala PDF</span>
              </button>
            </div>
          )}

          {calcTab === 'wardrobe_budget' && (
            <div className={`${subCardCls} p-4 space-y-3`}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Presupuesto ARS$</label>
                  <input type="number" value={wbBudgetARS} onChange={(e) => setWbBudgetARS(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Vestuario ARS$</label>
                  <input type="number" value={wbCostumeARS} onChange={(e) => setWbCostumeARS(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Lavandería/Arreglos ARS$</label>
                  <input type="number" value={wbLaundryARS} onChange={(e) => setWbLaundryARS(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Préstamos Vencidos</label>
                  <input type="number" value={wbInstOverdue} onChange={(e) => setWbInstOverdue(Number(e.target.value))} className={inputCls} />
                </div>
              </div>
              <div className={`rounded-xl border p-3 text-xs space-y-1 ${SEVERITY_STYLE[calcWardrobeResult.severity]}`}>
                <div className="font-bold">
                  Ejecutado: ARS$ {calcWardrobeResult.totalSpendARS.toLocaleString('es-AR')} ({calcWardrobeResult.utilizationPct}%) · Saldo: ARS$ {calcWardrobeResult.varianceARS.toLocaleString('es-AR')} · Cobertura vestuario: {calcWardrobeResult.wardrobeCoveragePct}%
                </div>
                {calcWardrobeResult.alerts.map((a, i) => (
                  <div key={i}>• {a}</div>
                ))}
              </div>
            </div>
          )}

          {calcTab === 'pedagogy_retention' && (
            <div className={`${subCardCls} p-4 space-y-3`}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Matrícula Inicial</label>
                  <input type="number" value={pedEnrolledStart} onChange={(e) => setPedEnrolledStart(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Matrícula Retenida</label>
                  <input type="number" value={pedRetainedEnd} onChange={(e) => setPedRetainedEnd(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Alumnos con Rol Destacado</label>
                  <input type="number" value={pedCastFeatured} onChange={(e) => setPedCastFeatured(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--sp-text-muted)] mb-1">Objetivos Logrados / {pedObjPlanned}</label>
                  <input type="number" value={pedObjDone} onChange={(e) => setPedObjDone(Number(e.target.value))} className={inputCls} />
                </div>
              </div>
              <div className={`rounded-xl border p-3 text-xs space-y-1 ${SEVERITY_STYLE[calcPedagogyResult.severity]}`}>
                <div className="font-bold">
                  Retención: {calcPedagogyResult.retentionPct}% · Becados: {calcPedagogyResult.scholarshipRetentionPct}% · Equidad de Rotación: {calcPedagogyResult.rotationEquityPct}% · Coherencia Curricular: {calcPedagogyResult.pedagogicalCoherencePct}%
                </div>
                {calcPedagogyResult.alerts.map((a, i) => (
                  <div key={i}>• {a}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PUENTE OPERATIVO & LOTES MASIVOS */}
      {activeTab === 'lotes_puente' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`${subCardCls} p-3.5`}>
              <div className="text-[11px] text-[var(--sp-text-muted)] flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-sky-500" /> Eventos Conectados
              </div>
              <div className="font-display text-lg font-bold mt-1">{bridge.existingEvents.length}</div>
            </div>
            <div className={`${subCardCls} p-3.5`}>
              <div className="text-[11px] text-[var(--sp-text-muted)] flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-emerald-500" /> Inscripciones Activas
              </div>
              <div className="font-display text-lg font-bold mt-1">{bridge.activeEnrollmentsCount}</div>
            </div>
            <div className={`${subCardCls} p-3.5`}>
              <div className="text-[11px] text-[var(--sp-text-muted)] flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-500" /> Menores Inscriptos
              </div>
              <div className="font-display text-lg font-bold mt-1">{bridge.minorEnrollmentsCount}</div>
            </div>
            <div className={`${subCardCls} p-3.5`}>
              <div className="text-[11px] text-[var(--sp-text-muted)] flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-pink-500" /> Ítems Ropero / Stock
              </div>
              <div className="font-display text-lg font-bold mt-1">
                {bridge.kitItemsCount + bridge.inventoryItemsCount}
              </div>
            </div>
          </div>

          <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--sp-text)]">
                  Importación Masiva Idempotente con Vista Previa
                </h4>
                <p className="text-[11px] text-[var(--sp-text-muted)] mt-0.5">
                  Formato por línea: Alumno | Obra | Sede | Disciplina | Nivel | Asistencia% | esMenor(true/false) | tutorVerificado | consentimientoOK
                </p>
              </div>
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--sp-border-strong)] cursor-pointer"
              >
                Previsualizar Lote
              </button>
            </div>
            <textarea
              rows={4}
              value={batchRaw}
              onChange={(e) => setBatchRaw(e.target.value)}
              className={inputCls}
            />
            {batchPreview && (
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap gap-3">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Válidas: {batchPreview.validRows.length}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                    Con error: {batchPreview.invalidRows.length}
                  </span>
                </div>
                {batchPreview.invalidRows.map((inv) => (
                  <div key={inv.index} className="text-[11px] text-rose-600 dark:text-rose-300">
                    Fila #{inv.index} ({inv.artistName}): {inv.errors.join(' ')}
                  </div>
                ))}
                {batchPreview.validRows.length > 0 && isFaculty && (
                  <button
                    type="button"
                    disabled={batchLoading}
                    onClick={handleConfirmBatch}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{batchLoading ? 'Procesando...' : `Confirmar Lote (${batchPreview.validRows.length})`}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CATÁLOGO DE FUNCIONES ARTÍSTICAS */}
      {activeTab === 'auditoria' && showAuditMatrix && (
        <div className="space-y-4">
          <div className="sp-modern-shell p-4 sm:p-5">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--sp-text)] mb-3">
              Actividad por Área Artística
            </h4>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={auditMatrixChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
                  />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: isDark ? '#a1a1aa' : '#475569' }} />
                  <YAxis tick={{ fontSize: 10, fill: isDark ? '#a1a1aa' : '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="activos" name="Registros Institución" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Filtrar capacidades artísticas..."
              className={inputCls}
            />
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto rounded-xl border border-[var(--sp-border)] sp-modern-shell">
            <table className="sp-modern-table w-full text-[11px]">
              <thead className="sticky top-0 bg-[var(--sp-surface-3)]">
                <tr className="text-left">
                  <th className="p-2.5">Capacidad</th>
                  <th className="p-2.5">Módulo Anfitrión</th>
                  <th className="p-2.5">Descripción & Regla de Privacidad</th>
                </tr>
              </thead>
              <tbody>
                {filteredAuditList.map((cap) => (
                  <tr key={cap.code}>
                    <td className="p-2.5 font-medium text-[var(--sp-text)]">{cap.title}</td>
                    <td className="p-2.5 font-mono text-[var(--sp-text-muted)]">{cap.hostModuleId}</td>
                    <td className="p-2.5 text-[var(--sp-text-muted)]">
                      {cap.description} ·{' '}
                      <span className="text-violet-600 dark:text-purple-300">{PRIVACY_LABEL[cap.privacyTier]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Batch Modal Shortcut */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-2.5">
              <h3 className="font-display text-sm font-bold flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-[var(--sp-accent)]" />
                <span>Carga Masiva — {activeCap.title}</span>
              </h3>
              <button type="button" onClick={() => setShowBatchModal(false)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--sp-text-muted)]">
              Formato por fila: Alumno | Obra | Sede | Disciplina | Nivel | Asistencia% | esMenor(true/false) | tutorVerificado | consentimientoOK
            </p>
            <textarea
              rows={5}
              value={batchRaw}
              onChange={(e) => setBatchRaw(e.target.value)}
              className={inputCls}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--sp-border-strong)] cursor-pointer"
              >
                Previsualizar
              </button>
              {batchPreview && batchPreview.validRows.length > 0 && (
                <button
                  type="button"
                  disabled={batchLoading}
                  onClick={handleConfirmBatch}
                  className="rounded-xl bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  {batchLoading ? 'Guardando...' : `Confirmar (${batchPreview.validRows.length})`}
                </button>
              )}
            </div>
            {batchPreview && (
              <div className="text-xs space-y-1">
                <div>Válidas: {batchPreview.validRows.length} · Errores: {batchPreview.invalidRows.length}</div>
                {batchPreview.invalidRows.map((inv) => (
                  <div key={inv.index} className="text-rose-600 dark:text-rose-400">
                    Fila {inv.index}: {inv.errors.join(' ')}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer note */}
      <div className="text-[11px] text-[var(--sp-text-soft)] flex items-center gap-1.5 pt-1">
        <BookOpen className="h-3.5 w-3.5 shrink-0" />
        <span>{STAGE13_LOCAL_ANALYTICS_NOTICE}</span>
      </div>
    </div>
  );
};
