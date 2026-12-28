import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  HeartHandshake,
  History,
  Lock,
  Plus,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Thermometer,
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
  ATHLONIX_STAGE17_CAPABILITIES,
  ATHLONIX_STAGE17_CATEGORIES,
  STAGE17_CABIN_ZONES,
  STAGE17_LOCAL_ANALYTICS_NOTICE,
  STAGE17_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE17_PRESSURE_LEVELS,
  STAGE17_WELLNESS_MODALITIES,
  type Ax17CapabilityProfile,
  type Ax17CategoryId,
  getStage17Capability,
} from '../../../data/athlonixStage17Catalog';
import {
  appendStage17AccessLogPure,
  appendStage17CorrectionOnServer,
  appendStage17CorrectionPure,
  buildStage17BatchPreviewPure,
  canSyncStage17ToFirestore,
  canWriteStage17RecordPure,
  closeAndLockStage17RecordPure,
  computeStage17AnalyticsPure,
  computeStage17DerivedMetricsPure,
  deleteStage17RecordFromFirestore,
  deleteStage17RecordOnServer,
  evaluateCabinOccupancyQualityAndNoisePure,
  evaluateConsumablesInventoryAndAllergyPure,
  evaluateExperienceAndComfortTrendPure,
  evaluateRecoveryCircuitAndCapacityPure,
  evaluateTreatmentSafetyAndContraindicationsPure,
  executeStage17BulkServer,
  exportStage17MinimizedCSV,
  exportStage17MinimizedPDF,
  exportStage17QualityAuditReportPDF,
  exportStage17SessionClosingSheetPDF,
  fetchStage17ServerRecords,
  isDerivedViewerStage17Pure,
  isLeadershipStage17Pure,
  loadStage17LocalRecords,
  loadWellnessOperationalBridge,
  lockStage17RecordOnServer,
  maskDniStage17Pure,
  sanitizeStage17RecordForViewerPure,
  saveStage17LocalRecords,
  saveStage17ServerRecord,
  subscribeStage17RecordsFromFirestore,
  transitionStage17RecordOnServer,
  transitionStage17WorkflowPure,
  upsertStage17RecordToFirestore,
  validateStage17DraftPure,
  type Stage17BatchPreviewResult,
  type Stage17BatchRowInput,
  type Stage17OperationalBridgeSnapshot,
  type Stage17Record,
} from '../../../lib/athlonixStage17Service';

export interface Stage17CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax17CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId = 'registro' | 'calculadoras' | 'lotes_puente' | 'auditoria';
type CalcSubTab =
  | 'treatment_safety'
  | 'experience_comfort'
  | 'recovery_circuit'
  | 'consumables_allergy'
  | 'cabin_quality';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-500',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-500',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-500',
};

const PRIVACY_LABEL: Record<string, string> = {
  wellness_participant_shared: 'Usuario / Spa Compartido',
  therapist_session_notes: 'Notas Operativas de Cabina',
  wellness_safety_contraindications_guarded: 'Contraindicaciones / Alergias / Derivación',
  cabin_consumables_ops: 'Operación Cabinas & Insumos',
  family_minor_safeguarding: 'Salvaguarda Menores & Familias',
  wellness_direction_private: 'Reservado Dirección Bienestar',
};

export const Stage17CapabilityWorkbench: React.FC<Stage17CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Masoterapia, Recuperación No Clínica, Spas Deportivos y Cabinas',
  subtitle = 'Suite determinística local sin IA paga integrada con catálogo de servicios no invasivos, protocolos de seguridad y temperatura, circuitos multi-estación, insumos y alergias cosméticas, cabinas, menores y calidad del centro.',
}) => {
  const {
    user,
    effectiveRole,
    activeAx02Role,
    activeMembership,
    activeInstitution,
    addNotification,
    logAudit,
  } = useSportPro();

  const institutionId = activeInstitution?.id || 'inst_1';
  const institutionName = activeInstitution?.name || 'Centro de Bienestar ATHLONIX';
  const viewerUid = user?.uid || 'local_staff_17';
  const viewerName = user?.displayName || 'Masoterapeuta / Coordinación Wellness';
  const effectiveAx02RoleCode = activeAx02Role?.code || activeMembership?.ax02RoleCode;
  const isViewerBlocked = isDerivedViewerStage17Pure(effectiveAx02RoleCode);

  const visibleCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE17_CAPABILITIES;
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      const set = new Set(lockedCapabilityCodes);
      list = list.filter((c) => set.has(c.code));
    } else if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      const catSet = new Set(defaultCategoryIds);
      list = list.filter((c) => catSet.has(c.categoryId));
    }
    return list;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const visibleCategories = useMemo(() => {
    const ids = new Set(visibleCapabilities.map((c) => c.categoryId));
    return ATHLONIX_STAGE17_CATEGORIES.filter((c) => ids.has(c.id));
  }, [visibleCapabilities]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax17CategoryId | 'ALL'>(
    visibleCategories.length === 1 ? visibleCategories[0].id : 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    visibleCapabilities[0]?.code ?? 'AX-17-001'
  );
  const [records, setRecords] = useState<Stage17Record[]>(() => loadStage17LocalRecords(institutionId));
  const [bridge, setBridge] = useState<Stage17OperationalBridgeSnapshot>(() =>
    loadWellnessOperationalBridge(institutionId, institutionName)
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<Ax17CategoryId | 'ALL'>('ALL');
  const [isSaving, setIsSaving] = useState(false);

  // Formulario operativo
  const [sedeName, setSedeName] = useState('Sede Spa Central');
  const [cabinZone, setCabinZone] = useState(STAGE17_CABIN_ZONES[0]);
  const [disciplineOrService, setDisciplineOrService] = useState(STAGE17_WELLNESS_MODALITIES[0]);
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [programOrPackage, setProgramOrPackage] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [participantDni, setParticipantDni] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [modalityConsentVerified, setModalityConsentVerified] = useState(true);
  const [protocolVerified, setProtocolVerified] = useState(true);
  const [operatorCredentialVerified, setOperatorCredentialVerified] = useState(true);
  const [hasDeclaredContraindication, setHasDeclaredContraindication] = useState(false);
  const [declaredSource, setDeclaredSource] = useState('');
  const [reviewedByOperator, setReviewedByOperator] = useState(true);
  const [mediaUrl, setMediaUrl] = useState('');
  const [payloadValues, setPayloadValues] = useState<Record<string, unknown>>({
    modalityName: STAGE17_WELLNESS_MODALITIES[0],
    pressurePreference: STAGE17_PRESSURE_LEVELS[2],
    cabinTempC: 22,
    durationMinutes: 45,
    exposureMinutes: 15,
    hygieneChecklistPassed: true,
    stretcherSanitized: true,
    protocolVerified: true,
    operatorCredentialVerified: true,
  });

  // Modales
  const [correctionTarget, setCorrectionTarget] = useState<Stage17Record | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionText, setCorrectionText] = useState('');
  const [historyTarget, setHistoryTarget] = useState<Stage17Record | null>(null);

  // Lotes
  const [batchRawText, setBatchRawText] = useState(
    'Cabina 1 — Masoterapia Deportiva|Masaje Deportivo|Camila Navarro|Plan Running\nCabina 2 — Relajación y Miofascial|Masaje de Relajación|Julián Torres|Reserva 18:00hs'
  );
  const [batchPreview, setBatchPreview] = useState<Stage17BatchPreviewResult | null>(null);
  const [batchIdempotencyKey, setBatchIdempotencyKey] = useState(() => `batch17_${Date.now()}`);

  // 5 Calculadoras locales
  const [calcTab, setCalcTab] = useState<CalcSubTab>('treatment_safety');
  const [calcModality, setCalcModality] = useState('Crioterapia con Protocolo');
  const [calcProtoOk, setCalcProtoOk] = useState(true);
  const [calcCredOk, setCalcCredOk] = useState(true);
  const [calcContraindication, setCalcContraindication] = useState(false);
  const [calcReviewed, setCalcReviewed] = useState(true);
  const [calcCabinTempC, setCalcCabinTempC] = useState(22);
  const [calcExposureMin, setCalcExposureMin] = useState(8);

  const [calcPrevComfort, setCalcPrevComfort] = useState(7);
  const [calcCurrComfort, setCalcCurrComfort] = useState(9);
  const [calcSatisfaction, setCalcSatisfaction] = useState(5);
  const [calcDaysGap, setCalcDaysGap] = useState(7);
  const [calcPkgTotal, setCalcPkgTotal] = useState(8);
  const [calcPkgUsed, setCalcPkgUsed] = useState(5);

  const [calcStations, setCalcStations] = useState(4);
  const [calcStationMin, setCalcStationMin] = useState(12);
  const [calcTransitionMin, setCalcTransitionMin] = useState(3);
  const [calcZoneMax, setCalcZoneMax] = useState(8);
  const [calcActiveZone, setCalcActiveZone] = useState(6);

  const [calcStockAvail, setCalcStockAvail] = useState(28);
  const [calcStockMin, setCalcStockMin] = useState(10);
  const [calcSchedToday, setCalcSchedToday] = useState(12);
  const [calcExpiryDate, setCalcExpiryDate] = useState('2027-06-30');
  const [calcAllergies, setCalcAllergies] = useState('almendras, lavanda');
  const [calcIngredients, setCalcIngredients] = useState('aceite mineral neutro sin fragancias');

  const [calcAvailMin, setCalcAvailMin] = useState(480);
  const [calcBookedMin, setCalcBookedMin] = useState(400);
  const [calcTurnaroundMin, setCalcTurnaroundMin] = useState(15);
  const [calcNoiseDb, setCalcNoiseDb] = useState(42);
  const [calcCancelled, setCalcCancelled] = useState(1);
  const [calcSchedCount, setCalcSchedCount] = useState(12);

  useEffect(() => {
    setRecords(loadStage17LocalRecords(institutionId));
    setBridge(loadWellnessOperationalBridge(institutionId, institutionName));
  }, [institutionId, institutionName]);

  useEffect(() => {
    let active = true;
    const unsubFirestore = canSyncStage17ToFirestore()
      ? subscribeStage17RecordsFromFirestore(institutionId, (fsRows) => {
          if (!active || fsRows.length === 0) return;
          setRecords(fsRows);
          saveStage17LocalRecords(institutionId, fsRows);
        })
      : () => {};

    fetchStage17ServerRecords({
      institutionId,
      viewerUid,
      viewerRole: effectiveRole,
      viewerAx02RoleCode: effectiveAx02RoleCode,
    }).then((serverRows) => {
      if (!active || !serverRows || serverRows.length === 0) return;
      setRecords(serverRows);
      saveStage17LocalRecords(institutionId, serverRows);
    });

    return () => {
      active = false;
      unsubFirestore();
    };
  }, [institutionId, viewerUid, effectiveRole, effectiveAx02RoleCode]);

  const selectedCapability: Ax17CapabilityProfile = useMemo(
    () => getStage17Capability(selectedCapCode) ?? visibleCapabilities[0] ?? ATHLONIX_STAGE17_CAPABILITIES[0],
    [selectedCapCode, visibleCapabilities]
  );

  const visibleCapabilitiesForCategory = useMemo(() => {
    if (selectedCategory === 'ALL') return visibleCapabilities;
    return visibleCapabilities.filter((c) => c.categoryId === selectedCategory);
  }, [selectedCategory, visibleCapabilities]);

  useEffect(() => {
    if (
      visibleCapabilitiesForCategory.length > 0 &&
      !visibleCapabilitiesForCategory.some((c) => c.code === selectedCapCode)
    ) {
      setSelectedCapCode(visibleCapabilitiesForCategory[0].code);
    }
  }, [visibleCapabilitiesForCategory, selectedCapCode]);

  const authorizedRecords = useMemo(() => {
    const scopeCodes = new Set(visibleCapabilities.map((c) => c.code));
    return records
      .filter((r) => scopeCodes.has(r.ax17Code))
      .map((r) =>
        sanitizeStage17RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId,
          role: effectiveRole,
          ax02Code: effectiveAx02RoleCode,
        })
      )
      .filter((r): r is Stage17Record => Boolean(r))
      .filter((r) => {
        if (selectedCategory !== 'ALL' && r.categoryId !== selectedCategory) return false;
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          r.ax17Code.toLowerCase().includes(q) ||
          r.disciplineOrService.toLowerCase().includes(q) ||
          r.cabinZone.toLowerCase().includes(q) ||
          (r.participantName || '').toLowerCase().includes(q) ||
          r.responsibleName.toLowerCase().includes(q)
        );
      });
  }, [
    records,
    visibleCapabilities,
    viewerUid,
    institutionId,
    effectiveRole,
    effectiveAx02RoleCode,
    selectedCategory,
    searchTerm,
  ]);

  const canWriteSelectedCap = canWriteStage17RecordPure(selectedCapability, {
    role: effectiveRole,
    ax02Code: effectiveAx02RoleCode,
  });
  const isLeader = isLeadershipStage17Pure(effectiveRole, effectiveAx02RoleCode);
  const analytics = useMemo(() => computeStage17AnalyticsPure(authorizedRecords), [authorizedRecords]);
  const chartCategoryData = useMemo(
    () =>
      analytics.categoryBreakdown.map((item) => ({
        ...item,
        categoryLabel:
          ATHLONIX_STAGE17_CATEGORIES.find((c) => c.id === item.categoryId)?.shortTitle || 'Área',
      })),
    [analytics.categoryBreakdown]
  );

  // Resultados calculadoras en vivo
  const safetyCalcRes = useMemo(
    () =>
      evaluateTreatmentSafetyAndContraindicationsPure({
        modalityName: calcModality,
        protocolVerified: calcProtoOk,
        operatorCredentialVerified: calcCredOk,
        hasDeclaredContraindication: calcContraindication,
        reviewedByOperator: calcReviewed,
        declaredSource: calcContraindication ? 'Declarado por titular en recepción' : undefined,
        hygieneChecklistPassed: true,
        stretcherSanitized: true,
        cabinTempC: calcCabinTempC,
        exposureMinutes: calcExposureMin,
      }),
    [calcModality, calcProtoOk, calcCredOk, calcContraindication, calcReviewed, calcCabinTempC, calcExposureMin]
  );

  const comfortCalcRes = useMemo(
    () =>
      evaluateExperienceAndComfortTrendPure({
        previousComfortScore: calcPrevComfort,
        comfortScore1to10: calcCurrComfort,
        satisfactionScore1to5: calcSatisfaction,
        daysSinceLastSession: calcDaysGap,
        packageTotalSessions: calcPkgTotal,
        packageUsedSessions: calcPkgUsed,
      }),
    [calcPrevComfort, calcCurrComfort, calcSatisfaction, calcDaysGap, calcPkgTotal, calcPkgUsed]
  );

  const circuitCalcRes = useMemo(
    () =>
      evaluateRecoveryCircuitAndCapacityPure({
        stationsCount: calcStations,
        stationMinutes: calcStationMin,
        transitionMinutes: calcTransitionMin,
        zoneMaxCapacity: calcZoneMax,
        activeUsersInZone: calcActiveZone,
        athletesPerWave: calcActiveZone,
      }),
    [calcStations, calcStationMin, calcTransitionMin, calcZoneMax, calcActiveZone]
  );

  const consumablesCalcRes = useMemo(
    () =>
      evaluateConsumablesInventoryAndAllergyPure({
        availableUnits: calcStockAvail,
        minThresholdUnits: calcStockMin,
        sessionsScheduledToday: calcSchedToday,
        productExpiryDate: calcExpiryDate,
        declaredAllergies: calcAllergies,
        productIngredients: calcIngredients,
        declaredSource: 'Ficha de usuario verificada',
      }),
    [calcStockAvail, calcStockMin, calcSchedToday, calcExpiryDate, calcAllergies, calcIngredients]
  );

  const cabinQualityCalcRes = useMemo(
    () =>
      evaluateCabinOccupancyQualityAndNoisePure({
        availableMinutesDay: calcAvailMin,
        bookedMinutesDay: calcBookedMin,
        scheduledSessionsCount: calcSchedCount,
        cancelledSessionsCount: calcCancelled,
        onTimeSessionsCount: Math.max(0, calcSchedCount - calcCancelled),
        actualTurnaroundMin: calcTurnaroundMin,
        measuredNoiseDb: calcNoiseDb,
      }),
    [calcAvailMin, calcBookedMin, calcSchedCount, calcCancelled, calcTurnaroundMin, calcNoiseDb]
  );

  const persistRecordsState = (next: Stage17Record[]) => {
    setRecords(next);
    saveStage17LocalRecords(institutionId, next);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteSelectedCap || isViewerBlocked) {
      addNotification({
        title: 'Solo lectura',
        body: 'Tu rol actual es de solo lectura para esta función.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    const nowISO = new Date().toISOString();
    const mergedPayload: Record<string, unknown> = {
      ...payloadValues,
      protocolVerified,
      operatorCredentialVerified,
      modalityConsentVerified,
      hasDeclaredContraindication,
      declaredSource: declaredSource.trim() || payloadValues.declaredSource || '',
      reviewedByOperator,
    };

    const draft: Stage17Record = {
      id: `ax17_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      institutionId,
      ax17Code: selectedCapability.code,
      categoryId: selectedCapability.categoryId,
      sedeName: sedeName.trim(),
      cabinZone,
      disciplineOrService,
      responsibleName: responsibleName.trim(),
      programOrPackage: programOrPackage.trim() || undefined,
      participantName: participantName.trim() || undefined,
      participantUid: participantName.trim() ? viewerUid : undefined,
      participantDniMasked: participantDni.trim() ? maskDniStage17Pure(participantDni) : undefined,
      guardianUid: isMinor ? viewerUid : undefined,
      status: 'Activo',
      privacyTier: selectedCapability.privacyTier,
      protectionLevel: selectedCapability.protectionLevel,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
      modalityConsentVerified,
      protocolVerified,
      operatorCredentialVerified,
      hasDeclaredContraindication,
      declaredSource: declaredSource.trim() || String(mergedPayload.declaredSource || '') || undefined,
      reviewedByOperator,
      mediaUrl: mediaUrl.trim() || undefined,
      isLocked: false,
      payload: mergedPayload,
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `hist17_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'CREATED',
          summary: `Registro creado (${cabinZone}).`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    const validation = validateStage17DraftPure(draft, selectedCapability);
    if (!validation.valid) {
      addNotification({
        title: `Validación · ${selectedCapability.title}`,
        body: validation.errors[0],
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    draft.derivedMetrics = computeStage17DerivedMetricsPure(draft, selectedCapability);
    const withLog = appendStage17AccessLogPure(
      draft,
      { uid: viewerUid, institutionId, role: effectiveRole, ax02Code: effectiveAx02RoleCode },
      'CREATE_RECORD'
    );

    setIsSaving(true);
    try {
      const serverResp = await saveStage17ServerRecord({
        record: withLog,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: effectiveAx02RoleCode,
      });
      if (!serverResp.ok) {
        addNotification({
          title: 'Registro rechazado en servidor',
          body: serverResp.error || 'Error validando registro en servidor.',
          level: 'critical',
          moduleId: selectedCapability.hostModuleId,
        });
        return;
      }
      const saved = serverResp.record ?? withLog;
      persistRecordsState([saved, ...records]);
      if (canSyncStage17ToFirestore()) {
        await upsertStage17RecordToFirestore(saved);
      }
      logAudit?.(
        `Registro Wellness Guardado: ${selectedCapability.title}`,
        `Centro ${institutionId} · ${cabinZone} · ${disciplineOrService}`,
        'info'
      );
      if (validation.warnings.length > 0) {
        addNotification({
          title: `${selectedCapability.title} guardado con aviso`,
          body: validation.warnings[0],
          level: 'warning',
          moduleId: selectedCapability.hostModuleId,
        });
      } else {
        addNotification({
          title: 'Registro guardado',
          body: saved.derivedMetrics?.summaryLabel || `${selectedCapability.title} guardado en modo local.`,
          level: 'info',
          moduleId: selectedCapability.hostModuleId,
        });
      }
      setParticipantName('');
      setParticipantDni('');
      setMediaUrl('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransition = async (record: Stage17Record, nextStatus: string) => {
    const res = transitionStage17WorkflowPure(record, nextStatus, {
      uid: viewerUid,
      name: viewerName,
      role: effectiveRole,
    });
    if (!res.ok || !res.record) {
      addNotification({
        title: 'Transición bloqueada',
        body: res.error || 'No se pudo actualizar estado.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await transitionStage17RecordOnServer({
      institutionId,
      recordId: record.id,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Transición denegada por servidor',
        body: serverRes.error || 'Transición denegada por servidor.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const updated = serverRes.record ?? res.record;
    persistRecordsState(records.map((r) => (r.id === record.id ? updated : r)));
    if (canSyncStage17ToFirestore()) {
      await upsertStage17RecordToFirestore(updated);
    }
    addNotification({
      title: 'Estado actualizado',
      body: `Estado actualizado a ${nextStatus}.`,
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const handleCloseAndLock = async (record: Stage17Record) => {
    const res = closeAndLockStage17RecordPure(record, {
      uid: viewerUid,
      name: viewerName,
      role: effectiveRole,
      ax02Code: effectiveAx02RoleCode,
    });
    if (!res.ok || !res.record) {
      addNotification({
        title: 'Bloqueo denegado',
        body: res.error || 'No se pudo bloquear el registro.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await lockStage17RecordOnServer({
      institutionId,
      recordId: record.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Bloqueo rechazado en servidor',
        body: serverRes.error || 'Bloqueo rechazado en servidor.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const updated = serverRes.record ?? res.record;
    persistRecordsState(records.map((r) => (r.id === record.id ? updated : r)));
    if (canSyncStage17ToFirestore()) {
      await upsertStage17RecordToFirestore(updated);
    }
    addNotification({
      title: 'Cierre inmutable',
      body: 'Registro cerrado e inmovilizado.',
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    const res = appendStage17CorrectionPure(
      correctionTarget,
      { reason: correctionReason, correctionText },
      { uid: viewerUid, name: viewerName, role: effectiveRole }
    );
    if (!res.ok || !res.record) {
      addNotification({
        title: 'Enmienda inválida',
        body: res.error || 'No se pudo agregar la enmienda.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await appendStage17CorrectionOnServer({
      institutionId,
      recordId: correctionTarget.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
      reason: correctionReason,
      correctionText,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Enmienda rechazada por servidor',
        body: serverRes.error || 'Enmienda rechazada por servidor.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const updated = serverRes.record ?? res.record;
    persistRecordsState(records.map((r) => (r.id === correctionTarget.id ? updated : r)));
    if (canSyncStage17ToFirestore()) {
      await upsertStage17RecordToFirestore(updated);
    }
    addNotification({
      title: 'Enmienda registrada',
      body: 'Enmienda aditiva registrada conservando historial íntegro.',
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
    setCorrectionTarget(null);
    setCorrectionReason('');
    setCorrectionText('');
  };

  const handleDeleteRecord = async (record: Stage17Record) => {
    if (record.isLocked) {
      addNotification({
        title: 'Registro inmutable',
        body: 'Registro cerrado e inmovilizado: agregue una enmienda en lugar de borrar.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await deleteStage17RecordOnServer({
      institutionId,
      recordId: record.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Eliminación denegada',
        body: serverRes.error || 'Sin permiso para eliminar.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    persistRecordsState(records.filter((r) => r.id !== record.id));
    if (canSyncStage17ToFirestore()) {
      await deleteStage17RecordFromFirestore(institutionId, record.id);
    }
    addNotification({
      title: 'Registro eliminado',
      body: 'El registro fue eliminado correctamente.',
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const parseBatchRows = (): Stage17BatchRowInput[] => {
    return batchRawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((s) => s?.trim() || '');
        const hasCodePrefix = parts.length >= 5 && /^AX-17-/i.test(parts[0]);
        const code = hasCodePrefix ? parts[0] : selectedCapability.code;
        const [cabin, service, participant, program] = hasCodePrefix ? parts.slice(1) : parts;
        return {
          ax17Code: code || selectedCapability.code,
          sedeName,
          cabinZone: cabin || STAGE17_CABIN_ZONES[0],
          disciplineOrService: service || STAGE17_WELLNESS_MODALITIES[0],
          responsibleName: responsibleName || viewerName,
          participantName: participant || undefined,
          programOrPackage: program || undefined,
          protocolVerified: true,
          operatorCredentialVerified: true,
          payload: { summaryNotes: 'Carga masiva idempotente' },
        };
      });
  };

  const handlePreviewBatch = () => {
    const rows = parseBatchRows();
    setBatchPreview(buildStage17BatchPreviewPure(institutionId, rows, records));
  };

  const handleExecuteBatch = async () => {
    const rows = parseBatchRows();
    const preview = buildStage17BatchPreviewPure(institutionId, rows, records);
    setBatchPreview(preview);
    const validRows = rows.filter((_, idx) => preview.items[idx]?.valid);
    if (validRows.length === 0) {
      addNotification({
        title: 'Lote sin filas válidas',
        body: 'No hay filas válidas o no duplicadas para procesar.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    const serverBulk = await executeStage17BulkServer({
      institutionId,
      ax17Code: selectedCapability.code,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
      idempotencyKey: batchIdempotencyKey,
      rows: validRows,
    });

    if (serverBulk.skippedDuplicate) {
      addNotification({
        title: 'Idempotencia de lote',
        body: 'Este lote ya fue procesado anteriormente (idempotencia activa).',
        level: 'info',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    const nowISO = new Date().toISOString();
    const createdLocal: Stage17Record[] =
      serverBulk.records.length > 0
        ? serverBulk.records
        : validRows.map((row, idx) => {
            const cap = getStage17Capability(row.ax17Code) ?? selectedCapability;
            const rec: Stage17Record = {
              id: `ax17_batch_${Date.now()}_${idx}`,
              institutionId,
              ax17Code: cap.code,
              categoryId: cap.categoryId,
              sedeName: row.sedeName,
              cabinZone: row.cabinZone,
              disciplineOrService: row.disciplineOrService,
              responsibleName: row.responsibleName,
              participantName: row.participantName,
              programOrPackage: row.programOrPackage,
              protocolVerified: row.protocolVerified,
              operatorCredentialVerified: row.operatorCredentialVerified,
              status: 'Activo',
              privacyTier: cap.privacyTier,
              protectionLevel: cap.protectionLevel,
              payload: row.payload ?? {},
              versionNumber: 1,
              corrections: [],
              accessLogs: [],
              history: [
                {
                  id: `hist17_b_${Date.now()}_${idx}`,
                  atISO: nowISO,
                  actorUid: viewerUid,
                  actorName: viewerName,
                  actorRole: effectiveRole,
                  action: 'BATCH_CREATED',
                  summary: `Alta masiva idempotente (${batchIdempotencyKey}).`,
                },
              ],
              createdByUid: viewerUid,
              createdByName: viewerName,
              createdByRole: effectiveRole,
              createdAtISO: nowISO,
              updatedAtISO: nowISO,
            };
            rec.derivedMetrics = computeStage17DerivedMetricsPure(rec, cap);
            return rec;
          });

    persistRecordsState([...createdLocal, ...records]);
    if (canSyncStage17ToFirestore()) {
      for (const rec of createdLocal) {
        await upsertStage17RecordToFirestore(rec);
      }
    }
    setBatchIdempotencyKey(`batch17_${Date.now()}`);
    addNotification({
      title: 'Lote incorporado',
      body: `Lote procesado: ${createdLocal.length} registros incorporados en ${institutionName}.`,
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const filteredAuditCapabilities = useMemo(() => {
    return ATHLONIX_STAGE17_CAPABILITIES.filter((cap) => {
      if (catalogCategory !== 'ALL' && cap.categoryId !== catalogCategory) return false;
      if (!auditSearch.trim()) return true;
      const q = auditSearch.toLowerCase();
      return (
        cap.title.toLowerCase().includes(q) ||
        cap.categoryTitle.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });
  }, [catalogCategory, auditSearch]);

  const cardSurface = 'sp-modern-shell text-[var(--sp-text)]';
  const mutedText = 'text-[var(--sp-text-muted)]';
  const inputSurface = 'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';

  return (
    <div className={`p-4 md:p-6 space-y-5 ${cardSurface}`}>
      {/* Cabecera e identidad no clínica */}
      <div className="sp-modern-header flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-semibold">
              <HeartHandshake className="w-3.5 h-3.5" />
              Bienestar & Recuperación
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-500 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Alcance No Clínico · Cero IA paga
            </span>
            {effectiveAx02RoleCode && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-xs font-medium">
                {activeAx02Role?.title || effectiveAx02RoleCode}
              </span>
            )}
          </div>
          <h3 className="text-lg md:text-xl font-bold tracking-tight">{title}</h3>
          {!compactMode && <p className={`text-xs md:text-sm max-w-4xl ${mutedText}`}>{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportStage17MinimizedCSV({
                institutionName,
                records: authorizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-500/30 text-xs font-medium hover:bg-emerald-500/10"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            CSV Minimizado
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage17MinimizedPDF({
                institutionName,
                records: authorizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-500/30 text-xs font-medium hover:bg-cyan-500/10"
          >
            <Download className="w-3.5 h-3.5 text-cyan-500" />
            PDF Operativo
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage17QualityAuditReportPDF({
                institutionName,
                records: authorizedRecords,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Informe Calidad & Seguridad
          </button>
        </div>
      </div>

      {/* Banner límite clínico obligatorio */}
      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-amber-500">{STAGE17_NON_CLINICAL_BOUNDARY_NOTICE}</p>
          <p className={mutedText}>{STAGE17_LOCAL_ANALYTICS_NOTICE}</p>
        </div>
      </div>

      {isViewerBlocked ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-400">
          El perfil derivado tiene acceso operativo directo bloqueado en registros de cabinas, contraindicaciones y salvaguarda de menores.
        </div>
      ) : (
        <>
          {/* Navegación principal */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'registro', label: 'Operación y Registros', icon: ClipboardCheck },
                { id: 'calculadoras', label: 'Calculadoras Wellness', icon: Activity },
                { id: 'lotes_puente', label: 'Lotes y Puente Operativo', icon: UploadCloud },
                ...(showAuditMatrix
                  ? [{ id: 'auditoria', label: 'Catálogo de Funciones & KPIs', icon: BarChart3 }]
                  : []),
              ] as Array<{ id: WorkbenchTabId; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition border ${
                    isActive
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'border-slate-500/25 hover:bg-slate-500/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: OPERACIÓN Y REGISTROS */}
          {activeTab === 'registro' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              {/* Formulario */}
              <form
                onSubmit={handleSaveRecord}
                className="xl:col-span-5 rounded-2xl border border-slate-500/20 p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-500" />
                    Nuevo Registro Operativo
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Área de Bienestar</span>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value as Ax17CategoryId | 'ALL')}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {visibleCategories.length > 1 && <option value="ALL">Todas las categorías visibles</option>}
                      {visibleCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Capacidad exacta</span>
                    <select
                      value={selectedCapability.code}
                      onChange={(e) => setSelectedCapCode(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {visibleCapabilitiesForCategory.map((cap) => (
                        <option key={cap.code} value={cap.code}>
                          {cap.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-500">{selectedCapability.title}</span>
                    <span className="text-[11px] opacity-80">{PRIVACY_LABEL[selectedCapability.privacyTier]}</span>
                  </div>
                  <p className={mutedText}>{selectedCapability.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Sede / Anexo</span>
                    <input
                      value={sedeName}
                      onChange={(e) => setSedeName(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                      required
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Cabina / Zona de Bienestar</span>
                    <select
                      value={cabinZone}
                      onChange={(e) => setCabinZone(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {STAGE17_CABIN_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Modalidad / Servicio</span>
                    <select
                      value={disciplineOrService}
                      onChange={(e) => {
                        setDisciplineOrService(e.target.value);
                        setPayloadValues((p) => ({ ...p, modalityName: e.target.value }));
                      }}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {STAGE17_WELLNESS_MODALITIES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Profesional / Responsable</span>
                    <input
                      value={responsibleName}
                      onChange={(e) => setResponsibleName(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                      required
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Usuario / Deportista (opcional)</span>
                    <input
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      placeholder="Nombre completo"
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>DNI (se enmascara automático)</span>
                    <input
                      value={participantDni}
                      onChange={(e) => setParticipantDni(e.target.value)}
                      placeholder="Solo para control interno"
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    />
                  </label>
                </div>

                {/* Campos dinámicos de la capacidad */}
                <div className="space-y-2 pt-1">
                  {selectedCapability.fields.map((field) => {
                    const currentVal = payloadValues[field.key];
                    if (field.type === 'boolean') {
                      return (
                        <label key={field.key} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(currentVal)}
                            onChange={(e) =>
                              setPayloadValues((p) => ({ ...p, [field.key]: e.target.checked }))
                            }
                            className="rounded border-slate-500"
                          />
                          <span>{field.label}</span>
                        </label>
                      );
                    }
                    if (field.type === 'select') {
                      return (
                        <label key={field.key} className="block text-xs space-y-1">
                          <span className={mutedText}>{field.label}</span>
                          <select
                            value={String(currentVal ?? field.options?.[0] ?? '')}
                            onChange={(e) =>
                              setPayloadValues((p) => ({ ...p, [field.key]: e.target.value }))
                            }
                            className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                          >
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    }
                    if (field.type === 'textarea') {
                      return (
                        <label key={field.key} className="block text-xs space-y-1">
                          <span className={mutedText}>{field.label}</span>
                          <textarea
                            rows={2}
                            value={String(currentVal ?? '')}
                            onChange={(e) =>
                              setPayloadValues((p) => ({ ...p, [field.key]: e.target.value }))
                            }
                            placeholder={field.placeholder}
                            className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                          />
                        </label>
                      );
                    }
                    return (
                      <label key={field.key} className="block text-xs space-y-1">
                        <span className={mutedText}>{field.label}</span>
                        <input
                          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                          min={field.min}
                          max={field.max}
                          value={String(currentVal ?? '')}
                          onChange={(e) =>
                            setPayloadValues((p) => ({
                              ...p,
                              [field.key]:
                                field.type === 'number' && e.target.value !== ''
                                  ? Number(e.target.value)
                                  : e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                        />
                      </label>
                    );
                  })}
                </div>

                {/* Controles obligatorios de protocolo, contraindicaciones y menores */}
                <div className="rounded-xl border border-slate-500/20 p-3 space-y-2 text-xs">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-cyan-500" />
                    Seguridad, Protocolo y Salvaguarda de Menores
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={protocolVerified}
                        onChange={(e) => setProtocolVerified(e.target.checked)}
                      />
                      <span>Protocolo interno verificado</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={operatorCredentialVerified}
                        onChange={(e) => setOperatorCredentialVerified(e.target.checked)}
                      />
                      <span>Operador competente vigente</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasDeclaredContraindication}
                        onChange={(e) => setHasDeclaredContraindication(e.target.checked)}
                      />
                      <span>Declara contraindicación / alergia</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isMinor}
                        onChange={(e) => setIsMinor(e.target.checked)}
                      />
                      <span>Usuario menor de edad</span>
                    </label>
                  </div>

                  {(hasDeclaredContraindication ||
                    selectedCapability.requiresContraindicationGuard ||
                    selectedCapability.requiresAllergySourceGuard ||
                    selectedCapability.code === 'AX-17-038' ||
                    selectedCapability.code === 'AX-17-075') && (
                    <div className="space-y-1.5 pt-1">
                      <input
                        value={declaredSource}
                        onChange={(e) => setDeclaredSource(e.target.value)}
                        placeholder="Fuente declarada (ej. Titular / Tutor / Constancia externa)"
                        className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${inputSurface}`}
                      />
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={reviewedByOperator}
                          onChange={(e) => setReviewedByOperator(e.target.checked)}
                        />
                        <span>Revisado por profesional habilitado antes de atender</span>
                      </label>
                    </div>
                  )}

                  {isMinor && (
                    <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2 space-y-1.5">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                        />
                        <span>Responsable legal / tutor verificado</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianConsentVerified}
                          onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                        />
                        <span>Consentimiento expreso firmado del menor</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={modalityConsentVerified}
                          onChange={(e) => setModalityConsentVerified(e.target.checked)}
                        />
                        <span>Modalidad autorizada específicamente</span>
                      </label>
                    </div>
                  )}

                  <input
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="URL documento / constancia https://... (opcional)"
                    className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving || !canWriteSelectedCap}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSaving ? 'Guardando...' : 'Guardar registro'}
                </button>
              </form>

              {/* Listado operativo */}
              <div className="xl:col-span-7 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar por cabina, modalidad, usuario..."
                      className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputSurface}`}
                    />
                  </div>
                  <span className={`text-xs font-medium ${mutedText}`}>
                    {authorizedRecords.length} registros visibles en {institutionName}
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
                  {authorizedRecords.map((rec) => {
                    const sev = rec.derivedMetrics?.severity ?? 'ok';
                    const cap = getStage17Capability(rec.ax17Code);
                    return (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-slate-500/20 p-3.5 space-y-2 hover:border-emerald-500/40 transition"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold">{cap?.title || rec.disciplineOrService}</span>
                              {rec.isLocked && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-500/20 text-[10px] font-semibold">
                                  <Lock className="w-2.5 h-2.5" /> Cerrado
                                </span>
                              )}
                              {rec.isMinor && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-400 text-[10px] font-semibold">
                                  Menor {rec.guardianConsentVerified ? 'Consent. OK' : 'Pendiente'}
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                              {rec.sedeName} · {rec.cabinZone} · {rec.responsibleName}
                              {rec.participantName ? ` · Usuario: ${rec.participantName}` : ''}
                              {rec.participantDniMasked ? ` (${rec.participantDniMasked})` : ''}
                            </p>
                          </div>

                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${SEVERITY_STYLE[sev]}`}
                          >
                            {rec.status}
                          </span>
                        </div>

                        {rec.derivedMetrics && (
                          <div className={`text-xs px-2.5 py-1.5 rounded-lg border ${SEVERITY_STYLE[sev]}`}>
                            {rec.derivedMetrics.summaryLabel}
                          </div>
                        )}

                        {typeof rec.payload?.summaryNotes === 'string' && rec.payload.summaryNotes && (
                          <p className={`text-xs ${mutedText}`}>{rec.payload.summaryNotes}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {!rec.isLocked && isLeader && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleTransition(rec, 'Validado')}
                                className="px-2.5 py-1 rounded-lg border border-emerald-500/30 text-[11px] font-medium text-emerald-500 hover:bg-emerald-500/10"
                              >
                                Validar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCloseAndLock(rec)}
                                className="px-2.5 py-1 rounded-lg border border-cyan-500/30 text-[11px] font-medium text-cyan-500 hover:bg-cyan-500/10"
                              >
                                Cerrar e Inmovilizar
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setCorrectionTarget(rec)}
                            className="px-2.5 py-1 rounded-lg border border-amber-500/30 text-[11px] font-medium text-amber-500 hover:bg-amber-500/10"
                          >
                            Enmienda Aditiva
                          </button>
                          <button
                            type="button"
                            onClick={() => exportStage17SessionClosingSheetPDF({ institutionName, record: rec })}
                            className="px-2.5 py-1 rounded-lg border border-slate-500/30 text-[11px] font-medium hover:bg-slate-500/10"
                          >
                            Hoja Cierre PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => setHistoryTarget(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-500/30 text-[11px] hover:bg-slate-500/10"
                          >
                            <History className="w-3 h-3" /> Historial ({rec.history.length})
                          </button>
                          {!rec.isLocked && isLeader && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-500/30 text-[11px] text-rose-500 hover:bg-rose-500/10 ml-auto"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 5 CALCULADORAS WELLNESS LOCALES */}
          {activeTab === 'calculadoras' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'treatment_safety', label: 'Seguridad, Crio & Clima' },
                    { id: 'experience_comfort', label: 'Confort & Paquetes' },
                    { id: 'recovery_circuit', label: 'Circuitos & Aforo' },
                    { id: 'consumables_allergy', label: 'Insumos & Alergias' },
                    { id: 'cabin_quality', label: 'Ocupación, Turnaround & Ruido' },
                  ] as Array<{ id: CalcSubTab; label: string }>
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setCalcTab(sub.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                      calcTab === sub.id
                        ? 'bg-cyan-600 text-white border-cyan-500'
                        : 'border-slate-500/25 hover:bg-slate-500/10'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {calcTab === 'treatment_safety' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4">
                  <div className="space-y-2.5 text-xs">
                    <h4 className="font-bold flex items-center gap-1.5">
                      <Thermometer className="w-4 h-4 text-emerald-500" />
                      Verificador de Protocolo, Crioterapia y Temperatura
                    </h4>
                    <select
                      value={calcModality}
                      onChange={(e) => setCalcModality(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 ${inputSurface}`}
                    >
                      {STAGE17_WELLNESS_MODALITIES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className={mutedText}>Temp. Cabina (°C)</span>
                        <input
                          type="number"
                          value={calcCabinTempC}
                          onChange={(e) => setCalcCabinTempC(Number(e.target.value))}
                          className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`}
                        />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Exposición (min)</span>
                        <input
                          type="number"
                          value={calcExposureMin}
                          onChange={(e) => setCalcExposureMin(Number(e.target.value))}
                          className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`}
                        />
                      </label>
                    </div>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={calcProtoOk} onChange={(e) => setCalcProtoOk(e.target.checked)} />
                      Protocolo del centro verificado
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={calcCredOk} onChange={(e) => setCalcCredOk(e.target.checked)} />
                      Credencial de operador competente vigente
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={calcContraindication}
                        onChange={(e) => setCalcContraindication(e.target.checked)}
                      />
                      Contraindicación declarada para revisión
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={calcReviewed}
                        onChange={(e) => setCalcReviewed(e.target.checked)}
                      />
                      Revisada por profesional antes de iniciar
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[safetyCalcRes.severity]}`}>
                    <div className="text-sm font-bold">Estado: {safetyCalcRes.clearanceStatus}</div>
                    <div className="text-xs">Banda térmica cabina: {safetyCalcRes.thermalComfortBand}</div>
                    <div className="text-xs font-medium">{safetyCalcRes.recommendation}</div>
                    {safetyCalcRes.safetyAlerts.map((a, i) => (
                      <div key={i} className="text-xs flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {a}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {calcTab === 'experience_comfort' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className={mutedText}>Confort previo (1-10)</span>
                      <input type="number" min={1} max={10} value={calcPrevComfort} onChange={(e) => setCalcPrevComfort(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Confort actual (1-10)</span>
                      <input type="number" min={1} max={10} value={calcCurrComfort} onChange={(e) => setCalcCurrComfort(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Satisfacción (1-5)</span>
                      <input type="number" min={1} max={5} value={calcSatisfaction} onChange={(e) => setCalcSatisfaction(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Días desde última sesión</span>
                      <input type="number" min={0} value={calcDaysGap} onChange={(e) => setCalcDaysGap(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Sesiones paquete</span>
                      <input type="number" min={0} value={calcPkgTotal} onChange={(e) => setCalcPkgTotal(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Sesiones usadas</span>
                      <input type="number" min={0} value={calcPkgUsed} onChange={(e) => setCalcPkgUsed(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[comfortCalcRes.severity]}`}>
                    <div className="text-sm font-bold">{comfortCalcRes.trendLabel} ({comfortCalcRes.comfortDelta >= 0 ? '+' : ''}{comfortCalcRes.comfortDelta})</div>
                    <div>Continuidad: {comfortCalcRes.continuityStatus} · Saldo paquete: {comfortCalcRes.packageRemainingSessions} ({comfortCalcRes.packageConsumptionPct}% usado)</div>
                    <div className="font-medium">{comfortCalcRes.recommendation}</div>
                  </div>
                </div>
              )}

              {calcTab === 'recovery_circuit' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className={mutedText}>Estaciones</span>
                      <input type="number" min={1} value={calcStations} onChange={(e) => setCalcStations(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Minutos / estación</span>
                      <input type="number" min={1} value={calcStationMin} onChange={(e) => setCalcStationMin(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Transición (min)</span>
                      <input type="number" min={0} value={calcTransitionMin} onChange={(e) => setCalcTransitionMin(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Aforo máx. zona</span>
                      <input type="number" min={1} value={calcZoneMax} onChange={(e) => setCalcZoneMax(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1 col-span-2">
                      <span className={mutedText}>Deportistas / usuarios activos</span>
                      <input type="number" min={0} value={calcActiveZone} onChange={(e) => setCalcActiveZone(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[circuitCalcRes.severity]}`}>
                    <div className="text-sm font-bold">Duración total: {circuitCalcRes.totalCircuitMinutes} min · {circuitCalcRes.capacityStatus}</div>
                    <div>Ocupación: {circuitCalcRes.zoneOccupancyPct}% · Caudal: {circuitCalcRes.effectiveThroughputPerHour} usuarios/h · Tandas: {circuitCalcRes.wavesNeededForGroup}</div>
                    <div className="font-medium">{circuitCalcRes.recommendation}</div>
                  </div>
                </div>
              )}

              {calcTab === 'consumables_allergy' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className={mutedText}>Stock disponible</span>
                        <input type="number" value={calcStockAvail} onChange={(e) => setCalcStockAvail(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Turnos hoy</span>
                        <input type="number" value={calcSchedToday} onChange={(e) => setCalcSchedToday(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Stock mínimo alerta</span>
                        <input type="number" value={calcStockMin} onChange={(e) => setCalcStockMin(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Vencimiento lote</span>
                        <input type="date" value={calcExpiryDate} onChange={(e) => setCalcExpiryDate(e.target.value)} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className={mutedText}>Alergias declaradas (fuente titular)</span>
                      <input value={calcAllergies} onChange={(e) => setCalcAllergies(e.target.value)} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="block space-y-1">
                      <span className={mutedText}>Ingredientes de aceite/gel</span>
                      <input value={calcIngredients} onChange={(e) => setCalcIngredients(e.target.value)} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[consumablesCalcRes.severity]}`}>
                    <div className="text-sm font-bold">Stock: {consumablesCalcRes.stockStatus} · Caducidad: {consumablesCalcRes.expiryStatus}</div>
                    <div>Sesiones cubiertas: {consumablesCalcRes.sessionsCoveredByStock} · Conflicto cosmético: {consumablesCalcRes.allergyConflictDetected ? 'SÍ' : 'NO'}</div>
                    <div className="font-medium">{consumablesCalcRes.recommendation}</div>
                  </div>
                </div>
              )}

              {calcTab === 'cabin_quality' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className={mutedText}>Minutos ofertados día</span>
                      <input type="number" value={calcAvailMin} onChange={(e) => setCalcAvailMin(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Minutos reservados</span>
                      <input type="number" value={calcBookedMin} onChange={(e) => setCalcBookedMin(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Turnaround higiene (min)</span>
                      <input type="number" value={calcTurnaroundMin} onChange={(e) => setCalcTurnaroundMin(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Ruido ambiental (dB)</span>
                      <input type="number" value={calcNoiseDb} onChange={(e) => setCalcNoiseDb(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Turnos totales</span>
                      <input type="number" min={1} value={calcSchedCount} onChange={(e) => setCalcSchedCount(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Cancelaciones / No show</span>
                      <input type="number" min={0} value={calcCancelled} onChange={(e) => setCalcCancelled(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[cabinQualityCalcRes.severity]}`}>
                    <div className="text-sm font-bold">Ocupación {cabinQualityCalcRes.occupancyRatePct}% · Puntualidad {cabinQualityCalcRes.punctualityRatePct}%</div>
                    <div>Cancelación: {cabinQualityCalcRes.cancellationRatePct}% · Buffer higiene: {cabinQualityCalcRes.hygieneBufferCompliant ? 'OK' : 'Bajo'} · Ruido: {cabinQualityCalcRes.noiseCompliant ? 'Conforme' : 'Alto'}</div>
                    <div className="font-medium">{cabinQualityCalcRes.recommendation}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LOTES Y PUENTE OPERATIVO */}
          {activeTab === 'lotes_puente' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-slate-500/20 p-4 space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4 text-cyan-500" />
                  Carga Masiva Idempotente (Vista Previa + Confirmación)
                </h4>
                <p className={`text-xs ${mutedText}`}>
                  Formato por línea: <code>Cabina|Servicio|Participante|Programa</code>
                </p>
                <textarea
                  rows={5}
                  value={batchRawText}
                  onChange={(e) => setBatchRawText(e.target.value)}
                  className={`w-full rounded-xl border p-2.5 font-mono text-xs ${inputSurface}`}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handlePreviewBatch}
                    className="px-3 py-2 rounded-xl border border-cyan-500/35 text-xs font-semibold text-cyan-500 hover:bg-cyan-500/10"
                  >
                    Vista Previa y Duplicados
                  </button>
                  <button
                    type="button"
                    onClick={handleExecuteBatch}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    Confirmar Lote ({batchIdempotencyKey.slice(-6)})
                  </button>
                </div>

                {batchPreview && (
                  <div className="rounded-xl border border-slate-500/20 p-3 space-y-2 text-xs">
                    <div className="font-semibold">
                      Filas: {batchPreview.totalRows} · Válidas: {batchPreview.validCount} · Inválidas:{' '}
                      {batchPreview.invalidCount} · Duplicadas: {batchPreview.duplicateCount}
                    </div>
                    {batchPreview.items.map((item) => (
                      <div key={item.rowNumber} className="flex items-center justify-between gap-2 border-t border-slate-500/15 pt-1.5">
                        <span>
                          #{item.rowNumber} — {item.title}
                        </span>
                        <span className={item.valid ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                          {item.valid ? 'Lista' : item.errors[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-500/20 p-4 space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-500" />
                  Puente Operativo Vivo ({institutionName})
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Cabinas / Zonas</div>
                    <div className="text-lg font-bold">{bridge.cabinsCount}</div>
                    <div className="text-[11px] truncate">{bridge.mainCabinName}</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Turnos / Agenda</div>
                    <div className="text-lg font-bold">{bridge.bookedWellnessSlotsCount}</div>
                    <div className="text-[11px]">Franjas activas</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Terapeutas / Staff</div>
                    <div className="text-lg font-bold">{bridge.therapistProfilesCount}</div>
                    <div className="text-[11px]">Habilitados RRHH</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Familias / Menores</div>
                    <div className="text-lg font-bold">{bridge.activeFamiliesCount} / {bridge.minorDependentsCount}</div>
                    <div className="text-[11px]">Control parental</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Derivaciones Kine</div>
                    <div className="text-lg font-bold">{bridge.activeKineCasesCount}</div>
                    <div className="text-[11px]">Puente Salud/RTP</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Tickets Mantenimiento</div>
                    <div className="text-lg font-bold">{bridge.cabinTicketsCount}</div>
                    <div className="text-[11px]">Equipos & Brigada ({bridge.brigadeMembersCount})</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CATÁLOGO DE FUNCIONES & KPIs */}
          {activeTab === 'auditoria' && showAuditMatrix && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl border border-slate-500/20 p-3">
                  <div className={mutedText}>Funciones Activas</div>
                  <div className="text-xl font-bold text-emerald-500">{ATHLONIX_STAGE17_CAPABILITIES.length}</div>
                </div>
                <div className="rounded-xl border border-slate-500/20 p-3">
                  <div className={mutedText}>Registros Visibles</div>
                  <div className="text-xl font-bold">{authorizedRecords.length}</div>
                </div>
                <div className="rounded-xl border border-slate-500/20 p-3">
                  <div className={mutedText}>Menores con Consent.</div>
                  <div className="text-xl font-bold text-indigo-400">
                    {analytics.minorConsentCompleteCount}/{analytics.minorRecordsCount}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-500/20 p-4 space-y-2">
                <div className="text-xs font-bold">Distribución Operativa por Categoría</div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartCategoryData}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="categoryLabel" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="registros" name="Registros" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="alertas" name="Avisos/Alertas" fill="#C68A32" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filtrar funciones de bienestar..."
                  className={`flex-1 min-w-[220px] rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                />
                <button
                  type="button"
                  onClick={() => setCatalogCategory('ALL')}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                    catalogCategory === 'ALL' ? 'bg-emerald-600 text-white border-emerald-500' : 'border-slate-500/25'
                  }`}
                >
                  Todas ({ATHLONIX_STAGE17_CAPABILITIES.length})
                </button>
                {ATHLONIX_STAGE17_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCatalogCategory(cat.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                      catalogCategory === cat.id ? 'bg-emerald-600 text-white border-emerald-500' : 'border-slate-500/25'
                    }`}
                  >
                    {cat.shortTitle}
                  </button>
                ))}
              </div>

              <div className="max-h-[420px] overflow-y-auto rounded-xl border border-slate-500/20 divide-y divide-slate-500/15">
                {filteredAuditCapabilities.map((cap) => (
                  <div key={cap.code} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-emerald-500">{cap.title}</span>
                        <span className="text-[11px] opacity-70">{cap.categoryTitle}</span>
                      </div>
                      <p className={`text-[11px] ${mutedText}`}>{cap.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 text-emerald-500 text-[11px] font-medium">
                        {PRIVACY_LABEL[cap.privacyTier]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Enmienda Aditiva */}
      {correctionTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitCorrection} className={`w-full max-w-md rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Enmienda Aditiva</h4>
              <button type="button" onClick={() => setCorrectionTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Motivo de la enmienda (ej. ajuste de lote / aclaración)"
              className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
              required
            />
            <textarea
              rows={3}
              value={correctionText}
              onChange={(e) => setCorrectionText(e.target.value)}
              placeholder="Detalle de la corrección sin diagnóstico ni indicación médica..."
              className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
              required
            />
            <button type="submit" className="w-full py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">
              Guardar Enmienda Aditiva
            </button>
          </form>
        </div>
      )}

      {/* Modal Historial */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-5 space-y-3 max-h-[80vh] overflow-y-auto ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Trazabilidad e Historial</h4>
              <button type="button" onClick={() => setHistoryTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {historyTarget.history.map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-500/20 p-2.5">
                  <div className="font-semibold">{h.action} · {h.actorName} ({h.actorRole})</div>
                  <div className={mutedText}>{h.summary}</div>
                  <div className="text-[10px] opacity-60">{h.atISO}</div>
                </div>
              ))}
              {historyTarget.corrections.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="font-bold text-amber-500">Enmiendas aditivas ({historyTarget.corrections.length})</div>
                  {historyTarget.corrections.map((c) => (
                    <div key={c.id} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                      <div className="font-semibold">{c.reason} · {c.actorName}</div>
                      <div>{c.correctionText}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
