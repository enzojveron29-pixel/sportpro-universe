import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Flame,
  History,
  Lock,
  Plus,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trash2,
  Trophy,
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
  ATHLONIX_STAGE15_CAPABILITIES,
  ATHLONIX_STAGE15_CATEGORIES,
  STAGE15_BELT_RANKS,
  STAGE15_LOCAL_ANALYTICS_NOTICE,
  STAGE15_MARTIAL_DISCIPLINES,
  STAGE15_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE15_TATAMI_ZONES,
  type Ax15CapabilityProfile,
  type Ax15CategoryId,
  getStage15Capability,
} from '../../../data/athlonixStage15Catalog';
import {
  appendStage15AccessLogPure,
  appendStage15CorrectionOnServer,
  appendStage15CorrectionPure,
  buildStage15BatchPreviewPure,
  canSyncStage15ToFirestore,
  canWriteStage15RecordPure,
  closeAndLockStage15RecordPure,
  computeStage15AnalyticsPure,
  computeStage15DerivedMetricsPure,
  deleteStage15RecordFromFirestore,
  deleteStage15RecordOnServer,
  evaluateCombatConditioningAndLoadPure,
  evaluateControlledSparringAndPairingPure,
  evaluateDojoOpsAndInstructorPathwayPure,
  evaluateGradeProgressionAndAttendancePure,
  evaluateTournamentWeighInAndMatchPure,
  executeStage15BulkServer,
  exportStage15BeltExamCredentialPDF,
  exportStage15DojoSafetyReportPDF,
  exportStage15MinimizedCSV,
  exportStage15MinimizedPDF,
  fetchStage15ServerRecords,
  isDerivedViewerStage15Pure,
  isLeadershipStage15Pure,
  isMartialInstructorStage15Pure,
  loadMartialOperationalBridge,
  loadStage15LocalRecords,
  lockStage15RecordOnServer,
  maskDniStage15Pure,
  sanitizeStage15RecordForViewerPure,
  saveStage15LocalRecords,
  saveStage15ServerRecord,
  subscribeStage15RecordsFromFirestore,
  transitionStage15RecordOnServer,
  transitionStage15WorkflowPure,
  upsertStage15RecordToFirestore,
  validateStage15DraftPure,
  type Stage15BatchPreviewResult,
  type Stage15BatchRowInput,
  type Stage15OperationalBridgeSnapshot,
  type Stage15Record,
} from '../../../lib/athlonixStage15Service';

export interface Stage15CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax15CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId = 'registro' | 'calculadoras' | 'lotes_puente' | 'auditoria';
type CalcSubTab =
  | 'grade_progression'
  | 'controlled_sparring'
  | 'combat_conditioning'
  | 'tournament_weighin'
  | 'dojo_ops';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-500',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-500',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-500',
};

const PRIVACY_LABEL: Record<string, string> = {
  combat_participant_shared: 'Practicante / Dojo Compartido',
  instructor_technical_notes: 'Notas Técnicas de Tatami',
  combat_safety_clinical_guarded: 'Restricción / Seguridad Combate',
  dojo_facility_ops: 'Operación de Dojo & Tatami',
  family_minor_safeguarding: 'Salvaguarda Menores & Familias',
  martial_direction_private: 'Reservado Dirección Marcial',
};

export const Stage15CapabilityWorkbench: React.FC<Stage15CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Artes Marciales, Dojos y Coordinación de Combate',
  subtitle = 'Suite marcial determinística sin IA paga integrada con grados y katas, combate controlado, preparación por asaltos, torneos y pesaje, gestión de tatamis, protección de menores y formación de instructores.',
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
  const institutionName = activeInstitution?.name || 'Dojo Central ATHLONIX';
  const viewerUid = user?.uid || 'local_staff_15';
  const viewerName = user?.displayName || 'Sensei / Coordinación de Combate';
  const effectiveAx02RoleCode = activeAx02Role?.code || activeMembership?.ax02RoleCode;
  const isViewerBlocked = isDerivedViewerStage15Pure(effectiveAx02RoleCode);

  const visibleCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE15_CAPABILITIES;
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
    return ATHLONIX_STAGE15_CATEGORIES.filter((c) => ids.has(c.id));
  }, [visibleCapabilities]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax15CategoryId | 'ALL'>(
    visibleCategories.length === 1 ? visibleCategories[0].id : 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    visibleCapabilities[0]?.code || 'AX-15-001'
  );
  const [records, setRecords] = useState<Stage15Record[]>(() =>
    loadStage15LocalRecords(institutionId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<Ax15CategoryId | 'ALL'>('ALL');
  const [bridgeSnapshot, setBridgeSnapshot] = useState<Stage15OperationalBridgeSnapshot>(() =>
    loadMartialOperationalBridge(institutionId, institutionName)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formWarnings, setFormWarnings] = useState<string[]>([]);
  const [correctionModalRecord, setCorrectionModalRecord] = useState<Stage15Record | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionText, setCorrectionText] = useState('');
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState<Stage15Record | null>(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');

  // Draft form state
  const [sedeName, setSedeName] = useState<string>(
    activeInstitution?.branches?.[0]?.name || 'Dojo Central'
  );
  const [tatamiZone, setTatamiZone] = useState<string>(STAGE15_TATAMI_ZONES[0]);
  const [disciplineOrService, setDisciplineOrService] = useState<string>(
    STAGE15_MARTIAL_DISCIPLINES[0]
  );
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [beltOrGroup, setBeltOrGroup] = useState<string>(STAGE15_BELT_RANKS[2]);
  const [participantName, setParticipantName] = useState('');
  const [participantDni, setParticipantDni] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [contactAuthorizedVerified, setContactAuthorizedVerified] = useState(false);
  const [clinicalRestrictionActive, setClinicalRestrictionActive] = useState(false);
  const [externalProfessionalSource, setExternalProfessionalSource] = useState('');
  const [restrictionUntilDate, setRestrictionUntilDate] = useState('');
  const [payloadValues, setPayloadValues] = useState<Record<string, unknown>>({
    summaryNotes: '',
  });

  // 5 Deterministic Calculators state
  const [calcTab, setCalcTab] = useState<CalcSubTab>('controlled_sparring');
  const [gradeInput, setGradeInput] = useState({
    attendedClassesCount: 44,
    requiredMinClasses: 40,
    monthsInCurrentRank: 6,
    requiredMonthsInRank: 6,
    masteredTechniquesCount: 17,
    requiredTechniquesCount: 20,
    kataTechnicalScore: 8.4,
    rhythmPresentationScore: 8.2,
  });
  const [sparringInput, setSparringInput] = useState({
    practitionerWeightKg: 68,
    partnerWeightKg: 71,
    experienceGapLevels: 1,
    declaredSparringIntensity: 5,
    protectiveGearVerified: true,
    surfaceSafeVerified: true,
    isMinor: false,
    guardianConsentVerified: true,
    contactAuthorizedVerified: true,
    clinicalRestrictionActive: false,
  });
  const [conditioningInput, setConditioningInput] = useState({
    roundsTarget: 5,
    roundDurationSec: 180,
    restDurationSec: 60,
    sessionDurationMin: 65,
    sessionRpe1to10: 7,
    firstRoundActions: 46,
    lastRoundActions: 40,
    hrPeakBpm: 178,
    hrAfter60sBpm: 144,
    strikesIn10Sec: 34,
  });
  const [tournamentInput, setTournamentInput] = useState({
    divisionLimitKg: 70.3,
    currentWeightKg: 69.2,
    medicalAptitudeVerified: true,
    insuranceActiveVerified: true,
    isMinor: false,
    guardianConsentVerified: true,
    winsCount: 4,
    boutsCount: 5,
    pointsFor: 14,
    pointsAgainst: 7,
    warningsCount: 1,
  });
  const [dojoOpsInput, setDojoOpsInput] = useState({
    tatamiAreaSqm: 80,
    assignedPractitioners: 16,
    instructorsAssignedCount: 2,
    sanitizationVerified: true,
    loggedSupervisedHours: 42,
    requiredSupervisedHours: 50,
    firstAidExpiryDate: '2027-08-30',
  });

  // Batch import state
  const [batchRawText, setBatchRawText] = useState<string>('');
  const [batchPreview, setBatchPreview] = useState<Stage15BatchPreviewResult | null>(null);
  const [batchResultMessage, setBatchResultMessage] = useState<string | null>(null);

  const selectedCap: Ax15CapabilityProfile = useMemo(
    () =>
      getStage15Capability(selectedCapCode) ??
      visibleCapabilities[0] ??
      ATHLONIX_STAGE15_CAPABILITIES[0],
    [selectedCapCode, visibleCapabilities]
  );

  useEffect(() => {
    setSelectedCapCode((prev) =>
      visibleCapabilities.some((c) => c.code === prev)
        ? prev
        : visibleCapabilities[0]?.code || 'AX-15-001'
    );
  }, [visibleCapabilities]);

  useEffect(() => {
    setRecords(loadStage15LocalRecords(institutionId));
    setBridgeSnapshot(loadMartialOperationalBridge(institutionId, institutionName));

    let active = true;
    void fetchStage15ServerRecords({
      institutionId,
      viewerUid,
      viewerRole: effectiveRole,
      viewerAx02RoleCode: effectiveAx02RoleCode,
    }).then((serverRows) => {
      if (active && serverRows && serverRows.length > 0) {
        setRecords(serverRows);
        saveStage15LocalRecords(institutionId, serverRows);
      }
    });

    const unsub = subscribeStage15RecordsFromFirestore(institutionId, (fsRows) => {
      if (active && fsRows.length > 0) {
        setRecords(fsRows);
        saveStage15LocalRecords(institutionId, fsRows);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [institutionId, institutionName, viewerUid, effectiveRole, effectiveAx02RoleCode]);

  const filteredCapChoices = useMemo(() => {
    return visibleCapabilities.filter((c) => {
      if (selectedCategory !== 'ALL' && c.categoryId !== selectedCategory) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [visibleCapabilities, selectedCategory, searchQuery]);

  const sanitizedRecords = useMemo(() => {
    const allowedCodeSet = new Set(visibleCapabilities.map((c) => c.code));
    return records
      .filter((r) => allowedCodeSet.has(r.ax15Code))
      .map((r) =>
        sanitizeStage15RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId,
          role: effectiveRole,
          ax02Code: effectiveAx02RoleCode,
        })
      )
      .filter((r): r is Stage15Record => Boolean(r))
      .filter((r) => {
        if (selectedCategory !== 'ALL' && r.categoryId !== selectedCategory) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.ax15Code.toLowerCase().includes(q) ||
          r.tatamiZone.toLowerCase().includes(q) ||
          (r.participantName || '').toLowerCase().includes(q) ||
          (r.beltOrGroup || '').toLowerCase().includes(q) ||
          r.disciplineOrService.toLowerCase().includes(q)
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
    searchQuery,
  ]);

  const verifiedCredentialRecord = useMemo(() => {
    const code = verifyCodeInput.trim().toUpperCase();
    if (!code) return null;
    return (
      records.find(
        (r) =>
          (r.ax15Code === 'AX-15-010' || r.ax15Code === 'AX-15-008') &&
          String(r.payload?.credentialVerifyCode || `AX15-${r.id.slice(-8)}`).toUpperCase() === code
      ) ?? null
    );
  }, [records, verifyCodeInput]);

  const analyticsData = useMemo(() => computeStage15AnalyticsPure(sanitizedRecords), [sanitizedRecords]);
  const chartCategoryData = useMemo(
    () =>
      analyticsData.categoryBreakdown.map((item) => ({
        ...item,
        categoryLabel:
          ATHLONIX_STAGE15_CATEGORIES.find((c) => c.id === item.categoryId)?.shortTitle || 'Área',
      })),
    [analyticsData.categoryBreakdown]
  );
  const canWriteSelected = canWriteStage15RecordPure(selectedCap, {
    role: effectiveRole,
    ax02Code: effectiveAx02RoleCode,
  });

  // Live deterministic outputs for calculators tab
  const gradeRes = useMemo(() => evaluateGradeProgressionAndAttendancePure(gradeInput), [gradeInput]);
  const sparringRes = useMemo(
    () => evaluateControlledSparringAndPairingPure(sparringInput),
    [sparringInput]
  );
  const conditioningRes = useMemo(
    () => evaluateCombatConditioningAndLoadPure(conditioningInput),
    [conditioningInput]
  );
  const tournamentRes = useMemo(
    () => evaluateTournamentWeighInAndMatchPure(tournamentInput),
    [tournamentInput]
  );
  const dojoOpsRes = useMemo(
    () => evaluateDojoOpsAndInstructorPathwayPure(dojoOpsInput),
    [dojoOpsInput]
  );

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormWarnings([]);

    if (!canWriteSelected) {
      setFormError(
        `Tu rol (${effectiveRole}) es de solo lectura o sin permiso de escritura para esta función.`
      );
      return;
    }

    const nowISO = new Date().toISOString();
    const isRestrictionCap =
      Boolean(selectedCap.requiresClinicalRestrictionGuard) || selectedCap.code === 'AX-15-027';
    const restrictionActive =
      isRestrictionCap ? clinicalRestrictionActive || Boolean(payloadValues.contactRestrictionActive) : false;

    const draft: Partial<Stage15Record> = {
      institutionId,
      ax15Code: selectedCap.code,
      categoryId: selectedCap.categoryId,
      sedeName: sedeName.trim(),
      tatamiZone: tatamiZone.trim(),
      disciplineOrService: disciplineOrService.trim(),
      responsibleName: responsibleName.trim(),
      beltOrGroup: beltOrGroup.trim() || undefined,
      participantName: participantName.trim() || undefined,
      participantUid: participantName.trim() ? viewerUid : undefined,
      participantDniMasked: participantDni.trim()
        ? maskDniStage15Pure(participantDni)
        : undefined,
      guardianUid: isMinor || selectedCap.requiresMinorConsent ? viewerUid : undefined,
      isMinor: isMinor || Boolean(selectedCap.requiresMinorConsent),
      guardianVerified,
      guardianConsentVerified,
      contactAuthorizedVerified:
        contactAuthorizedVerified || Boolean(payloadValues.contactAuthorizedVerified),
      clinicalRestrictionActive: restrictionActive,
      externalProfessionalSource:
        externalProfessionalSource.trim() ||
        (payloadValues.externalProfessionalSource
          ? String(payloadValues.externalProfessionalSource)
          : undefined),
      restrictionUntilDate:
        restrictionUntilDate.trim() ||
        (payloadValues.restrictionUntilDate ? String(payloadValues.restrictionUntilDate) : undefined),
      mediaUrl: mediaUrl.trim() || undefined,
      payload: {
        ...payloadValues,
        ...(externalProfessionalSource.trim()
          ? { externalProfessionalSource: externalProfessionalSource.trim() }
          : {}),
        ...(restrictionUntilDate.trim()
          ? { restrictionUntilDate: restrictionUntilDate.trim() }
          : {}),
      },
    };

    const validation = validateStage15DraftPure(draft, selectedCap);
    setFormWarnings(validation.warnings);
    if (!validation.valid) {
      setFormError(validation.errors.join(' '));
      return;
    }

    setIsSaving(true);
    try {
      const record: Stage15Record = {
        id: `ax15_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        institutionId,
        ax15Code: selectedCap.code,
        categoryId: selectedCap.categoryId,
        sedeName: draft.sedeName || 'Dojo Central',
        tatamiZone: draft.tatamiZone || STAGE15_TATAMI_ZONES[0],
        disciplineOrService: draft.disciplineOrService || STAGE15_MARTIAL_DISCIPLINES[0],
        responsibleName: draft.responsibleName || viewerName,
        beltOrGroup: draft.beltOrGroup,
        participantName: draft.participantName,
        participantUid: draft.participantUid,
        participantDniMasked: draft.participantDniMasked,
        guardianUid: draft.guardianUid,
        status: 'Activo',
        privacyTier: selectedCap.privacyTier,
        protectionLevel: selectedCap.protectionLevel,
        isMinor: draft.isMinor,
        guardianVerified: draft.guardianVerified,
        guardianConsentVerified: draft.guardianConsentVerified,
        contactAuthorizedVerified: draft.contactAuthorizedVerified,
        clinicalRestrictionActive: draft.clinicalRestrictionActive,
        externalProfessionalSource: draft.externalProfessionalSource,
        restrictionUntilDate: draft.restrictionUntilDate,
        mediaUrl: draft.mediaUrl,
        payload: draft.payload ?? {},
        derivedMetrics: computeStage15DerivedMetricsPure(draft, selectedCap),
        versionNumber: 1,
        corrections: [],
        accessLogs: [
          {
            id: `acc_create_${Date.now()}`,
            atISO: nowISO,
            viewerUid,
            viewerRole: String(effectiveRole),
            viewerAx02Code: effectiveAx02RoleCode,
            action: 'CREATE_RECORD',
          },
        ],
        history: [
          {
            id: `hist_create_${Date.now()}`,
            atISO: nowISO,
            actorUid: viewerUid,
            actorName: viewerName,
            actorRole: String(effectiveRole),
            action: 'CREATED',
            summary: `Registro creado (${selectedCap.title}).`,
          },
        ],
        createdByUid: viewerUid,
        createdByName: viewerName,
        createdByRole: effectiveRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };

      const serverResp = await saveStage15ServerRecord({
        record,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: effectiveAx02RoleCode,
      });

      if (!serverResp.ok) {
        setFormError(serverResp.error || 'Error validando registro marcial en servidor.');
        return;
      }

      const finalRec = serverResp.record ?? record;
      const nextList = [finalRec, ...records];
      setRecords(nextList);
      saveStage15LocalRecords(institutionId, nextList);
      if (canSyncStage15ToFirestore()) {
        await upsertStage15RecordToFirestore(finalRec);
      }

      logAudit?.(
        `Registro marcial ${selectedCap.title}`,
        selectedCap.hostModuleId,
        `${finalRec.tatamiZone} · ${finalRec.participantName || finalRec.beltOrGroup || finalRec.disciplineOrService}`
      );
      addNotification({
        title: `Registro marcial guardado`,
        body: finalRec.derivedMetrics?.summaryLabel || selectedCap.title,
        level: finalRec.derivedMetrics?.severity === 'alert' ? 'warning' : 'info',
        moduleId: selectedCap.hostModuleId,
      });

      setParticipantName('');
      setParticipantDni('');
      setPayloadValues({ summaryNotes: '' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransition = async (rec: Stage15Record, nextStatus: string) => {
    const pureRes = transitionStage15WorkflowPure(rec, nextStatus, {
      uid: viewerUid,
      name: viewerName,
      role: String(effectiveRole),
    });
    if (!pureRes.ok || !pureRes.record) {
      addNotification({
        title: 'Transición bloqueada',
        body: pureRes.error || 'No se pudo actualizar estado.',
        level: 'warning',
        moduleId: selectedCap.hostModuleId,
      });
      return;
    }

    const serverRes = await transitionStage15RecordOnServer({
      institutionId,
      recordId: rec.id,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    const updated = serverRes.record ?? pureRes.record;
    const nextList = records.map((r) => (r.id === rec.id ? updated : r));
    setRecords(nextList);
    saveStage15LocalRecords(institutionId, nextList);
    if (canSyncStage15ToFirestore()) {
      await upsertStage15RecordToFirestore(updated);
    }
  };

  const handleLockRecord = async (rec: Stage15Record) => {
    const pureRes = closeAndLockStage15RecordPure(rec, {
      uid: viewerUid,
      name: viewerName,
      role: String(effectiveRole),
    });
    if (!pureRes.ok || !pureRes.record) {
      addNotification({
        title: 'Cierre restringido',
        body: pureRes.error || 'Permisos insuficientes para bloquear.',
        level: 'warning',
        moduleId: selectedCap.hostModuleId,
      });
      return;
    }

    const serverRes = await lockStage15RecordOnServer({
      institutionId,
      recordId: rec.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    const updated = serverRes.record ?? pureRes.record;
    const nextList = records.map((r) => (r.id === rec.id ? updated : r));
    setRecords(nextList);
    saveStage15LocalRecords(institutionId, nextList);
    if (canSyncStage15ToFirestore()) {
      await upsertStage15RecordToFirestore(updated);
    }
    addNotification({
      title: 'Acta marcial inmovilizada',
      body: 'Cerrado oficialmente. Solo admite enmiendas aditivas.',
      level: 'info',
      moduleId: selectedCap.hostModuleId,
    });
  };

  const handleDeleteRecord = async (rec: Stage15Record) => {
    if (rec.isLocked) {
      addNotification({
        title: 'Registro bloqueado',
        body: 'No se puede eliminar un acta cerrada; agregue una enmienda aditiva.',
        level: 'warning',
        moduleId: selectedCap.hostModuleId,
      });
      return;
    }
    const serverRes = await deleteStage15RecordOnServer({
      institutionId,
      recordId: rec.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Eliminación denegada',
        body: serverRes.error || 'Error al eliminar en servidor.',
        level: 'warning',
        moduleId: selectedCap.hostModuleId,
      });
      return;
    }
    const nextList = records.filter((r) => r.id !== rec.id);
    setRecords(nextList);
    saveStage15LocalRecords(institutionId, nextList);
    if (canSyncStage15ToFirestore()) {
      await deleteStage15RecordFromFirestore(institutionId, rec.id);
    }
  };

  const handleSaveCorrection = async () => {
    if (!correctionModalRecord) return;
    const pureRes = appendStage15CorrectionPure(
      correctionModalRecord,
      { reason: correctionReason, correctionText },
      { uid: viewerUid, name: viewerName, role: String(effectiveRole) }
    );
    if (!pureRes.ok || !pureRes.record) {
      addNotification({
        title: 'Enmienda rechazada',
        body: pureRes.error || 'Revise el motivo y texto.',
        level: 'warning',
        moduleId: selectedCap.hostModuleId,
      });
      return;
    }

    const serverRes = await appendStage15CorrectionOnServer({
      institutionId,
      recordId: correctionModalRecord.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
      reason: correctionReason,
      correctionText,
    });
    const updated = serverRes.record ?? pureRes.record;
    const nextList = records.map((r) => (r.id === correctionModalRecord.id ? updated : r));
    setRecords(nextList);
    saveStage15LocalRecords(institutionId, nextList);
    if (canSyncStage15ToFirestore()) {
      await upsertStage15RecordToFirestore(updated);
    }
    setCorrectionModalRecord(null);
    setCorrectionReason('');
    setCorrectionText('');
  };

  const parseBatchRows = (): Stage15BatchRowInput[] => {
    return batchRawText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [
          alumno = 'Practicante',
          grado = 'Blanco (Inicial / 10° Kyu)',
          asistStr = '40',
          techStr = '16',
        ] = line.split(';');
        return {
          ax15Code: selectedCap.code,
          sedeName,
          tatamiZone,
          disciplineOrService,
          responsibleName,
          beltOrGroup: grado.trim(),
          participantName: alumno.trim(),
          isMinor: Boolean(selectedCap.requiresMinorConsent),
          guardianVerified: Boolean(selectedCap.requiresMinorConsent),
          guardianConsentVerified: Boolean(selectedCap.requiresMinorConsent),
          contactAuthorizedVerified: Boolean(selectedCap.requiresContactAuthorization),
          payload: {
            attendedClassesCount: Number(asistStr) || 40,
            requiredMinClasses: 40,
            masteredTechniquesCount: Number(techStr) || 16,
            requiredTechniquesCount: 18,
            summaryNotes: `Importación masiva (${alumno.trim()} · ${grado.trim()})`,
          },
        };
      });
  };

  const handlePreviewBatch = () => {
    const rows = parseBatchRows();
    const prev = buildStage15BatchPreviewPure(institutionId, rows, records);
    setBatchPreview(prev);
    setBatchResultMessage(null);
  };

  const handleConfirmBatch = async () => {
    const rows = parseBatchRows();
    const preview = buildStage15BatchPreviewPure(institutionId, rows, records);
    setBatchPreview(preview);

    const idempKey = `ax15_batch_${institutionId}_${selectedCap.code}_${rows.length}_${rows[0]?.participantName || 'x'}`;
    const res = await executeStage15BulkServer({
      institutionId,
      ax15Code: selectedCap.code,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
      idempotencyKey: idempKey,
      rows,
    });

    if (res.records.length > 0) {
      const nextList = [...res.records, ...records];
      setRecords(nextList);
      saveStage15LocalRecords(institutionId, nextList);
      if (canSyncStage15ToFirestore()) {
        for (const r of res.records) {
          await upsertStage15RecordToFirestore(r);
        }
      }
      setBatchResultMessage(
        `Lote confirmado: ${res.createdCount} creados, ${res.errorCount} omitidos/duplicados.`
      );
      return;
    }

    const validRows = rows.filter((_, i) => preview.items[i]?.valid);
    const nowISO = new Date().toISOString();
    const localCreated: Stage15Record[] = validRows.map((row, idx) => {
      const draft: Partial<Stage15Record> = {
        institutionId,
        ax15Code: selectedCap.code,
        categoryId: selectedCap.categoryId,
        sedeName: row.sedeName,
        tatamiZone: row.tatamiZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        beltOrGroup: row.beltOrGroup,
        participantName: row.participantName,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        contactAuthorizedVerified: row.contactAuthorizedVerified,
        payload: row.payload ?? {},
      };
      return {
        id: `ax15_batch_${Date.now()}_${idx}`,
        institutionId,
        ax15Code: selectedCap.code,
        categoryId: selectedCap.categoryId,
        sedeName: row.sedeName,
        tatamiZone: row.tatamiZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        beltOrGroup: row.beltOrGroup,
        participantName: row.participantName,
        status: 'Activo',
        privacyTier: selectedCap.privacyTier,
        protectionLevel: selectedCap.protectionLevel,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        contactAuthorizedVerified: row.contactAuthorizedVerified,
        payload: row.payload ?? {},
        derivedMetrics: computeStage15DerivedMetricsPure(draft, selectedCap),
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `hist_b15_${Date.now()}_${idx}`,
            atISO: nowISO,
            actorUid: viewerUid,
            actorName: viewerName,
            actorRole: String(effectiveRole),
            action: 'BATCH_IMPORTED',
            summary: `Creado por lote idempotente (${row.participantName || row.beltOrGroup}).`,
          },
        ],
        createdByUid: viewerUid,
        createdByName: viewerName,
        createdByRole: effectiveRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
    });

    if (localCreated.length > 0) {
      const nextList = [...localCreated, ...records];
      setRecords(nextList);
      saveStage15LocalRecords(institutionId, nextList);
      setBatchResultMessage(
        `Lote local confirmado: ${localCreated.length} registros válidos creados (${preview.invalidCount} rechazados/duplicados).`
      );
    } else {
      setBatchResultMessage(
        `Ninguna fila válida para importar (${preview.invalidCount} con error o duplicado).`
      );
    }
  };

  if (isViewerBlocked) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-5 text-sm text-rose-500">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4" />
          Acceso operativo restringido para perfil externo/derivado.
        </div>
      </div>
    );
  }

  const cardSurface = 'sp-modern-shell text-[var(--sp-text)]';
  const subSurface =
    'bg-[var(--sp-surface-3)] border-[var(--sp-border)] text-[var(--sp-text)]';
  const inputSurface =
    'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';

  return (
    <section className={`p-4 md:p-5 space-y-4 ${cardSurface}`}>
      {/* Header */}
      <div className="sp-modern-header flex flex-col gap-3 md:flex-row md:items-center md:justify-between pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Swords className="h-5 w-5 text-red-500" />
            <h3 className="text-base md:text-lg font-bold tracking-tight">{title}</h3>
            <span className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-500 tabular-nums">
              {visibleCapabilities.length} capacidades activas
            </span>
          </div>
          {!compactMode && <p className="text-xs opacity-75 max-w-4xl">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportStage15MinimizedCSV({
                institutionName,
                records: sanitizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/40 px-2.5 py-1.5 text-xs font-medium hover:bg-red-500/10"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage15MinimizedPDF({
                institutionName,
                records: sanitizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/40 px-2.5 py-1.5 text-xs font-medium hover:bg-red-500/10"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage15DojoSafetyReportPDF({
                institutionName,
                records: sanitizedRecords,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/20"
          >
            <Shield className="h-3.5 w-3.5" /> Seguridad Dojo PDF
          </button>
        </div>
      </div>

      {/* Zero Paid AI & Non-Clinical Boundary Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
          <span>{STAGE15_LOCAL_ANALYTICS_NOTICE}</span>
        </div>
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <span>{STAGE15_NON_CLINICAL_BOUNDARY_NOTICE}</span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Registros visibles</div>
          <div className="text-xl font-bold tabular-nums">{analyticsData.totalRecords}</div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Alertas / Restricciones</div>
          <div className="text-xl font-bold tabular-nums text-rose-500">
            {analyticsData.alertCount} ({analyticsData.activeContactRestrictions} restr.)
          </div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Menores c/ consent.</div>
          <div className="text-xl font-bold tabular-nums text-emerald-500">
            {analyticsData.minorConsentCompleteCount}/{analyticsData.minorRecordsCount}
          </div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Tatamis / Familias</div>
          <div className="text-xl font-bold tabular-nums">
            {bridgeSnapshot.tatamisCount} / {bridgeSnapshot.activeFamiliesCount}
          </div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Actas cerradas</div>
          <div className="text-xl font-bold tabular-nums">{analyticsData.lockedCount}</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-700/30 pb-2">
        {(
          [
            { id: 'registro', label: 'Operación y Registros', icon: ClipboardCheck },
            { id: 'calculadoras', label: 'Calculadoras Marciales', icon: Activity },
            { id: 'lotes_puente', label: 'Lotes y Puente Operativo', icon: UploadCloud },
            ...(showAuditMatrix
              ? [{ id: 'auditoria', label: 'Catálogo de Funciones & KPIs', icon: BarChart3 }]
              : []),
          ] as Array<{
            id: WorkbenchTabId;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
          }>
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] border border-[var(--sp-border)] hover:text-[var(--sp-text)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: REGISTRO Y OPERACION */}
      {activeTab === 'registro' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Form */}
          <form
            onSubmit={handleSaveRecord}
            className={`lg:col-span-5 rounded-xl border p-4 space-y-3 ${subSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-red-500">
                Nuevo Registro Marcial
              </span>
            </div>

            {visibleCategories.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                    selectedCategory === 'ALL'
                      ? 'bg-red-600 text-white'
                      : 'border border-slate-600/40'
                  }`}
                >
                  Todas
                </button>
                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                      selectedCategory === cat.id
                        ? 'bg-red-600 text-white'
                        : 'border border-slate-600/40'
                    }`}
                  >
                    {cat.shortTitle}
                  </button>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar función, tatami, cinturón o practicante..."
                className={`w-full rounded-lg border pl-8 pr-3 py-1.5 text-xs ${inputSurface}`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">Capacidad Marcial</label>
              <select
                value={selectedCap.code}
                onChange={(e) => setSelectedCapCode(e.target.value)}
                className={`w-full rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
              >
                {filteredCapChoices.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </select>
              <p className="text-[11px] opacity-75 mt-1">{selectedCap.description}</p>
              <p className="text-[10px] opacity-60 mt-0.5">
                Privacidad: {PRIVACY_LABEL[selectedCap.privacyTier]} · Nivel: {selectedCap.protectionLevel}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Sede / Dojo *</label>
                <input
                  type="text"
                  value={sedeName}
                  onChange={(e) => setSedeName(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Tatami / Área *</label>
                <select
                  value={tatamiZone}
                  onChange={(e) => setTatamiZone(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                >
                  {STAGE15_TATAMI_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Disciplina Marcial *</label>
                <select
                  value={disciplineOrService}
                  onChange={(e) => setDisciplineOrService(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                >
                  {STAGE15_MARTIAL_DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Maestro / Responsable *</label>
                <input
                  type="text"
                  value={responsibleName}
                  onChange={(e) => setResponsibleName(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Cinturón / Grupo</label>
                <select
                  value={beltOrGroup}
                  onChange={(e) => setBeltOrGroup(e.target.value)}
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                >
                  {STAGE15_BELT_RANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Practicante / Staff</label>
                <input
                  type="text"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Nombre completo"
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">DNI (se enmascara)</label>
                <input
                  type="text"
                  value={participantDni}
                  onChange={(e) => setParticipantDni(e.target.value)}
                  placeholder="Solo últimos 3"
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                />
              </div>
            </div>

            {/* Dynamic capability-specific fields */}
            <div className="space-y-2 pt-1 border-t border-slate-700/20">
              {selectedCap.fields
                .filter((f) => f.key !== 'tatamiZone')
                .map((field) => {
                  const val = payloadValues[field.key];
                  if (field.type === 'boolean') {
                    return (
                      <label key={field.key} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) =>
                            setPayloadValues((p) => ({ ...p, [field.key]: e.target.checked }))
                          }
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  }
                  if (field.type === 'select') {
                    return (
                      <div key={field.key}>
                        <label className="block text-[11px] font-semibold mb-1">{field.label}</label>
                        <select
                          value={String(val ?? field.options?.[0] ?? '')}
                          onChange={(e) =>
                            setPayloadValues((p) => ({ ...p, [field.key]: e.target.value }))
                          }
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                        >
                          {(field.options ?? []).map((opt) => (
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
                        <label className="block text-[11px] font-semibold mb-1">{field.label}</label>
                        <textarea
                          rows={2}
                          value={String(val ?? '')}
                          onChange={(e) =>
                            setPayloadValues((p) => ({ ...p, [field.key]: e.target.value }))
                          }
                          placeholder={field.placeholder}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                        />
                      </div>
                    );
                  }
                  return (
                    <div key={field.key}>
                      <label className="block text-[11px] font-semibold mb-1">
                        {field.label} {field.unit ? `(${field.unit})` : ''}
                      </label>
                      <input
                        type={
                          field.type === 'number'
                            ? 'number'
                            : field.type === 'date'
                            ? 'date'
                            : 'text'
                        }
                        step={field.type === 'number' ? 'any' : undefined}
                        min={field.min}
                        max={field.max}
                        value={val === undefined ? '' : String(val)}
                        onChange={(e) =>
                          setPayloadValues((p) => ({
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
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                      />
                    </div>
                  );
                })}
            </div>

            {/* Minor & Contact Authorization Gate */}
            <div className="rounded-lg border border-slate-600/30 p-2.5 space-y-1.5 text-xs">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={isMinor || Boolean(selectedCap.requiresMinorConsent)}
                  onChange={(e) => setIsMinor(e.target.checked)}
                />
                <span>Practicante menor de edad / Salvaguarda en dojo</span>
              </label>
              {(isMinor || selectedCap.requiresMinorConsent) && (
                <div className="pl-4 space-y-1">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={guardianVerified}
                      onChange={(e) => setGuardianVerified(e.target.checked)}
                    />
                    <span>Responsable legal verificado (DNI / Tutor)</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={guardianConsentVerified}
                      onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                    />
                    <span>Consentimiento expreso de práctica, vestuario y retiro</span>
                  </label>
                </div>
              )}
              {(selectedCap.requiresContactAuthorization || isMinor) && (
                <label className="flex items-center gap-2 pt-1 border-t border-slate-700/20">
                  <input
                    type="checkbox"
                    checked={contactAuthorizedVerified}
                    onChange={(e) => setContactAuthorizedVerified(e.target.checked)}
                  />
                  <span>Autorización expresa de contacto físico / sparring verificado</span>
                </label>
              )}
            </div>

            {/* Professional Temporary Contact Restriction Gate (AX-15-027) */}
            {(selectedCap.requiresClinicalRestrictionGuard || selectedCap.code === 'AX-15-027') && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2.5 space-y-2 text-xs">
                <div className="font-semibold text-rose-500 flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Restricción temporal por profesional autorizado
                </div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={clinicalRestrictionActive}
                    onChange={(e) => setClinicalRestrictionActive(e.target.checked)}
                  />
                  <span>Restricción temporal de contacto físico activa</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={externalProfessionalSource}
                    onChange={(e) => setExternalProfessionalSource(e.target.value)}
                    placeholder="Profesional / Matrícula externa"
                    className={`rounded-lg border px-2 py-1 text-xs ${inputSurface}`}
                  />
                  <input
                    type="date"
                    value={restrictionUntilDate}
                    onChange={(e) => setRestrictionUntilDate(e.target.value)}
                    className={`rounded-lg border px-2 py-1 text-xs ${inputSurface}`}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold mb-1">
                URL Certificado / Video Técnico HTTPS (opcional)
              </label>
              <input
                type="url"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://..."
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
              />
            </div>

            {formError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                {formError}
              </div>
            )}
            {formWarnings.length > 0 && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-500 space-y-1">
                {formWarnings.map((w, i) => (
                  <div key={i}>{w}</div>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={isSaving || !canWriteSelected}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {isSaving ? 'Guardando registro...' : 'Guardar registro'}
            </button>
          </form>

          {/* Right List + Verifier */}
          <div className="lg:col-span-7 space-y-3">
            {/* Internal Verifiable Belt Credential Bar */}
            <div className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${subSurface}`}>
              <div className="text-xs">
                <span className="font-bold text-red-500">Verificador Interno de Grado:</span>{' '}
                {verifiedCredentialRecord ? (
                  <span className="text-emerald-500 font-semibold">
                    Válida · {verifiedCredentialRecord.participantName || 'Practicante'} (
                    {verifiedCredentialRecord.beltOrGroup || 'Grado Validado'})
                  </span>
                ) : (
                  <span className="opacity-70">Ingrese código de credencial emitido</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={verifyCodeInput}
                  onChange={(e) => setVerifyCodeInput(e.target.value)}
                  placeholder="Ej: AX15-DRAGON-2026-0081"
                  className={`rounded-lg border px-2 py-1 text-xs font-mono ${inputSurface}`}
                />
                {verifiedCredentialRecord && (
                  <button
                    type="button"
                    onClick={() =>
                      exportStage15BeltExamCredentialPDF({
                        institutionName,
                        record: verifiedCredentialRecord,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                  >
                    <Award className="h-3 w-3" /> Credencial PDF
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider opacity-75">
                Registros Persistidos ({sanitizedRecords.length})
              </h4>
              <span className="text-[11px] opacity-65">Aislados por dojo/institución: {institutionId}</span>
            </div>

            <div className="space-y-2.5 max-h-[660px] overflow-y-auto pr-1">
              {sanitizedRecords.map((rec) => {
                const sev = rec.derivedMetrics?.severity || 'ok';
                const capMeta = getStage15Capability(rec.ax15Code);
                return (
                  <div key={rec.id} className={`rounded-xl border p-3.5 space-y-2 ${subSurface}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold">{capMeta?.title || 'Registro marcial'}</span>
                          {rec.isLocked && (
                            <span className="inline-flex items-center gap-1 rounded border border-slate-500/40 px-1.5 py-0.5 text-[10px]">
                              <Lock className="h-2.5 w-2.5" /> Cerrado
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] opacity-75">
                          {rec.tatamiZone} · {rec.disciplineOrService} · Resp: {rec.responsibleName}
                        </div>
                        {(rec.participantName || rec.beltOrGroup) && (
                          <div className="text-[11px] font-medium">
                            {rec.participantName || ''}{' '}
                            {rec.participantDniMasked ? `(${rec.participantDniMasked})` : ''}{' '}
                            {rec.beltOrGroup ? `· ${rec.beltOrGroup}` : ''}
                          </div>
                        )}
                      </div>
                      <span className="rounded-md border border-slate-600/40 px-2 py-0.5 text-[11px] font-semibold">
                        {rec.status}
                      </span>
                    </div>

                    {rec.derivedMetrics && (
                      <div className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${SEVERITY_STYLE[sev]}`}>
                        {rec.derivedMetrics.summaryLabel}
                      </div>
                    )}

                    {Boolean(rec.payload?.summaryNotes) && (
                      <p className="text-xs opacity-85">{String(rec.payload.summaryNotes)}</p>
                    )}

                    {rec.corrections.length > 0 && (
                      <div className="rounded border border-amber-500/30 bg-amber-500/5 px-2.5 py-1.5 text-[11px]">
                        Enmiendas aditivas ({rec.corrections.length}):{' '}
                        {rec.corrections[rec.corrections.length - 1].reason}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-700/20">
                      <div className="flex flex-wrap gap-1.5">
                        {(rec.ax15Code === 'AX-15-008' || rec.ax15Code === 'AX-15-010') && (
                          <button
                            type="button"
                            onClick={() =>
                              exportStage15BeltExamCredentialPDF({
                                institutionName,
                                record: rec,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] text-red-500 hover:bg-red-500/10"
                          >
                            <Award className="h-3 w-3" /> Acta/Credencial PDF
                          </button>
                        )}
                        {!rec.isLocked && rec.status !== 'Validado' && (
                          <button
                            type="button"
                            onClick={() => handleTransition(rec, 'Validado')}
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/40 px-2 py-1 text-[11px] text-emerald-500 hover:bg-emerald-500/10"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Validar
                          </button>
                        )}
                        {!rec.isLocked &&
                          (isLeadershipStage15Pure(effectiveRole, effectiveAx02RoleCode) ||
                            effectiveRole === 'Director Técnico (DT)') && (
                            <button
                              type="button"
                              onClick={() => handleLockRecord(rec)}
                              className="inline-flex items-center gap-1 rounded border border-slate-500/40 px-2 py-1 text-[11px] hover:bg-slate-500/10"
                            >
                              <Lock className="h-3 w-3" /> Cerrar/Bloquear
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setCorrectionModalRecord(rec)}
                          className="inline-flex items-center gap-1 rounded border border-amber-500/40 px-2 py-1 text-[11px] text-amber-500 hover:bg-amber-500/10"
                        >
                          <Send className="h-3 w-3" /> Enmienda
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const logged = appendStage15AccessLogPure(
                              rec,
                              {
                                uid: viewerUid,
                                institutionId,
                                role: effectiveRole,
                                ax02Code: effectiveAx02RoleCode,
                              },
                              'VIEW_HISTORY'
                            );
                            setSelectedHistoryRecord(logged);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-slate-600/40 px-2 py-1 text-[11px] hover:bg-red-500/10"
                        >
                          <History className="h-3 w-3" /> Historial ({rec.history.length})
                        </button>
                      </div>

                      {!rec.isLocked &&
                        isMartialInstructorStage15Pure(effectiveRole, effectiveAx02RoleCode) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(rec)}
                            className="inline-flex items-center gap-1 rounded border border-rose-500/40 px-2 py-1 text-[11px] text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-3 w-3" /> Eliminar
                          </button>
                        )}
                    </div>
                  </div>
                );
              })}

              {sanitizedRecords.length === 0 && (
                <div className={`rounded-xl border p-6 text-center text-xs opacity-70 ${subSurface}`}>
                  No hay registros visibles para el filtro actual. Cree el primer registro desde el panel izquierdo.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 5 CALCULADORAS MARCIALES DETERMINISTICAS */}
      {activeTab === 'calculadoras' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'controlled_sparring', label: 'Sparring Seguro & Emparejamiento', icon: Shield },
                { id: 'grade_progression', label: 'Grados, Katas & Asistencia', icon: Award },
                { id: 'combat_conditioning', label: 'Asaltos, Velocidad & Carga', icon: Flame },
                { id: 'tournament_weighin', label: 'Torneos, Pesaje & Bouts', icon: Trophy },
                { id: 'dojo_ops', label: 'Densidad Tatami & Instructores', icon: Users },
              ] as Array<{
                id: CalcSubTab;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
              }>
            ).map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCalcTab(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    calcTab === c.id
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] border border-[var(--sp-border)] hover:text-[var(--sp-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {c.label}
                </button>
              );
            })}
          </div>

          {calcTab === 'controlled_sparring' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Peso practicante A (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={sparringInput.practitionerWeightKg}
                    onChange={(e) =>
                      setSparringInput((p) => ({ ...p, practitionerWeightKg: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Peso compañero B (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={sparringInput.partnerWeightKg}
                    onChange={(e) =>
                      setSparringInput((p) => ({ ...p, partnerWeightKg: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Brecha grados (niveles)</label>
                  <input
                    type="number"
                    value={sparringInput.experienceGapLevels}
                    onChange={(e) =>
                      setSparringInput((p) => ({ ...p, experienceGapLevels: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Intensidad sparring (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={sparringInput.declaredSparringIntensity}
                    onChange={(e) =>
                      setSparringInput((p) => ({
                        ...p,
                        declaredSparringIntensity: Number(e.target.value),
                      }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div className="col-span-2 space-y-1 text-xs pt-1">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={sparringInput.protectiveGearVerified}
                      onChange={(e) =>
                        setSparringInput((p) => ({ ...p, protectiveGearVerified: e.target.checked }))
                      }
                    />
                    <span>Protecciones obligatorias verificadas (bucal, guantes, tibiales, cabezal)</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={sparringInput.surfaceSafeVerified}
                      onChange={(e) =>
                        setSparringInput((p) => ({ ...p, surfaceSafeVerified: e.target.checked }))
                      }
                    />
                    <span>Tatami y área de combate inspeccionados</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={sparringInput.clinicalRestrictionActive}
                      onChange={(e) =>
                        setSparringInput((p) => ({
                          ...p,
                          clinicalRestrictionActive: e.target.checked,
                        }))
                      }
                    />
                    <span>Restricción temporal de contacto activa</span>
                  </label>
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${SEVERITY_STYLE[sparringRes.severity]}`}>
                <div className="font-bold">
                  Estado: {sparringRes.pairingStatus} · Tope: {sparringRes.allowedContactCeiling}
                </div>
                <div>
                  Diferencia de peso: {sparringRes.weightDifferenceKg} kg ({sparringRes.weightDifferencePct}%)
                </div>
                {sparringRes.safetyAlerts.length > 0 && (
                  <ul className="list-disc pl-4 space-y-0.5">
                    {sparringRes.safetyAlerts.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                )}
                <div className="pt-1 font-medium">{sparringRes.recommendation}</div>
              </div>
            </div>
          )}

          {calcTab === 'grade_progression' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Clases asistidas</label>
                  <input
                    type="number"
                    value={gradeInput.attendedClassesCount}
                    onChange={(e) =>
                      setGradeInput((p) => ({ ...p, attendedClassesCount: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Mínimo clases grado</label>
                  <input
                    type="number"
                    value={gradeInput.requiredMinClasses}
                    onChange={(e) =>
                      setGradeInput((p) => ({ ...p, requiredMinClasses: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Técnicas dominadas</label>
                  <input
                    type="number"
                    value={gradeInput.masteredTechniquesCount}
                    onChange={(e) =>
                      setGradeInput((p) => ({ ...p, masteredTechniquesCount: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Técnicas requeridas</label>
                  <input
                    type="number"
                    value={gradeInput.requiredTechniquesCount}
                    onChange={(e) =>
                      setGradeInput((p) => ({ ...p, requiredTechniquesCount: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Nota técnica kata (0-10)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={gradeInput.kataTechnicalScore}
                    onChange={(e) =>
                      setGradeInput((p) => ({ ...p, kataTechnicalScore: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Nota ritmo/kime (0-10)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={gradeInput.rhythmPresentationScore}
                    onChange={(e) =>
                      setGradeInput((p) => ({ ...p, rhythmPresentationScore: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${SEVERITY_STYLE[gradeRes.severity]}`}>
                <div className="font-bold">Elegibilidad: {gradeRes.examEligibilityStatus}</div>
                <div>
                  Asistencia: {gradeRes.attendancePct}% · Tiempo en grado: {gradeRes.timeInRankPct}%
                </div>
                <div>
                  Dominio técnico: {gradeRes.techniqueMasteryPct}% · Kata compuesta: {gradeRes.kataCompositeScore}/10
                </div>
                <div>Preparación integral examen: {gradeRes.overallReadinessPct}%</div>
                <div className="pt-1 font-medium">{gradeRes.recommendation}</div>
              </div>
            </div>
          )}

          {calcTab === 'combat_conditioning' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Asaltos objetivo</label>
                  <input
                    type="number"
                    value={conditioningInput.roundsTarget}
                    onChange={(e) =>
                      setConditioningInput((p) => ({ ...p, roundsTarget: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Duración round (seg)</label>
                  <input
                    type="number"
                    value={conditioningInput.roundDurationSec}
                    onChange={(e) =>
                      setConditioningInput((p) => ({ ...p, roundDurationSec: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">RPE sesión (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={conditioningInput.sessionRpe1to10}
                    onChange={(e) =>
                      setConditioningInput((p) => ({ ...p, sessionRpe1to10: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Golpes rápidos en 10s</label>
                  <input
                    type="number"
                    value={conditioningInput.strikesIn10Sec}
                    onChange={(e) =>
                      setConditioningInput((p) => ({ ...p, strikesIn10Sec: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">FC pico final round</label>
                  <input
                    type="number"
                    value={conditioningInput.hrPeakBpm}
                    onChange={(e) =>
                      setConditioningInput((p) => ({ ...p, hrPeakBpm: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">FC tras 60s pausa</label>
                  <input
                    type="number"
                    value={conditioningInput.hrAfter60sBpm}
                    onChange={(e) =>
                      setConditioningInput((p) => ({ ...p, hrAfter60sBpm: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${SEVERITY_STYLE[conditioningRes.severity]}`}>
                <div className="font-bold">
                  Relación Trabajo/Pausa: {conditioningRes.workToRestRatio} · Carga sRPE: {conditioningRes.sessionLoadAU} AU
                </div>
                <div>
                  Caída entre asaltos: {conditioningRes.roundDropoffPct}% · Recuperación 60s: {conditioningRes.hrRecovery60sBpm} bpm
                </div>
                <div>Cadencia velocidad de golpeo: {conditioningRes.strikesPerMinuteRate} acciones/min</div>
                <div className="pt-1 font-medium">{conditioningRes.recommendation}</div>
              </div>
            </div>
          )}

          {calcTab === 'tournament_weighin' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Límite división (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={tournamentInput.divisionLimitKg}
                    onChange={(e) =>
                      setTournamentInput((p) => ({ ...p, divisionLimitKg: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Peso registrado (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={tournamentInput.currentWeightKg}
                    onChange={(e) =>
                      setTournamentInput((p) => ({ ...p, currentWeightKg: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Victorias / Bouts</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={tournamentInput.winsCount}
                      onChange={(e) =>
                        setTournamentInput((p) => ({ ...p, winsCount: Number(e.target.value) }))
                      }
                      className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                    />
                    <input
                      type="number"
                      value={tournamentInput.boutsCount}
                      onChange={(e) =>
                        setTournamentInput((p) => ({ ...p, boutsCount: Number(e.target.value) }))
                      }
                      className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Sanciones / Faltas acta</label>
                  <input
                    type="number"
                    value={tournamentInput.warningsCount}
                    onChange={(e) =>
                      setTournamentInput((p) => ({ ...p, warningsCount: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div className="col-span-2 flex flex-wrap gap-3 text-xs pt-1">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={tournamentInput.medicalAptitudeVerified}
                      onChange={(e) =>
                        setTournamentInput((p) => ({
                          ...p,
                          medicalAptitudeVerified: e.target.checked,
                        }))
                      }
                    />
                    <span>Apto físico vigente</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={tournamentInput.insuranceActiveVerified}
                      onChange={(e) =>
                        setTournamentInput((p) => ({
                          ...p,
                          insuranceActiveVerified: e.target.checked,
                        }))
                      }
                    />
                    <span>Seguro deportivo</span>
                  </label>
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${SEVERITY_STYLE[tournamentRes.severity]}`}>
                <div className="font-bold">
                  Margen báscula: {tournamentRes.weightMarginKg} kg ({tournamentRes.withinWeightLimit ? 'En peso' : 'Excedido'})
                </div>
                <div>
                  Documentación: {tournamentRes.documentationCleared ? 'Completa' : 'Pendiente'} · Win Rate: {tournamentRes.winRatePct}%
                </div>
                <div>Riesgo disciplinario: {tournamentRes.sanctionRiskLevel}</div>
                <div className="pt-1 font-medium">{tournamentRes.recommendation}</div>
              </div>
            </div>
          )}

          {calcTab === 'dojo_ops' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Superficie tatami (m²)</label>
                  <input
                    type="number"
                    value={dojoOpsInput.tatamiAreaSqm}
                    onChange={(e) =>
                      setDojoOpsInput((p) => ({ ...p, tatamiAreaSqm: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Practicantes en clase</label>
                  <input
                    type="number"
                    value={dojoOpsInput.assignedPractitioners}
                    onChange={(e) =>
                      setDojoOpsInput((p) => ({ ...p, assignedPractitioners: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Horas supervisadas</label>
                  <input
                    type="number"
                    value={dojoOpsInput.loggedSupervisedHours}
                    onChange={(e) =>
                      setDojoOpsInput((p) => ({ ...p, loggedSupervisedHours: Number(e.target.value) }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Horas meta habilitación</label>
                  <input
                    type="number"
                    value={dojoOpsInput.requiredSupervisedHours}
                    onChange={(e) =>
                      setDojoOpsInput((p) => ({
                        ...p,
                        requiredSupervisedHours: Number(e.target.value),
                      }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div className="col-span-2 text-xs pt-1">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={dojoOpsInput.sanitizationVerified}
                      onChange={(e) =>
                        setDojoOpsInput((p) => ({ ...p, sanitizationVerified: e.target.checked }))
                      }
                    />
                    <span>Desinfección y limpieza de tatami validada previa al turno</span>
                  </label>
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${SEVERITY_STYLE[dojoOpsRes.severity]}`}>
                <div className="font-bold">
                  Densidad Tatami: {dojoOpsRes.tatamiDensityStatus} ({dojoOpsRes.sqmPerPractitioner} m²/alumno)
                </div>
                <div>
                  Ratio Instructor: {dojoOpsRes.practitionersPerInstructor}:1 · Trayecto docente: {dojoOpsRes.instructorHoursPct}%
                </div>
                <div>Primeros auxilios staff: {dojoOpsRes.firstAidExpired ? 'Vencido' : 'Vigente'}</div>
                <div className="pt-1 font-medium">{dojoOpsRes.recommendation}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LOTES Y PUENTE OPERATIVO */}
      {activeTab === 'lotes_puente' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-red-500" /> Puente real con módulos ATHLONIX
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Tatami / Área principal</div>
                <div className="font-bold">{bridgeSnapshot.mainTatamiName}</div>
                <div className="text-[11px] tabular-nums">
                  Ocupación {bridgeSnapshot.tatamiOccupied}/{bridgeSnapshot.tatamiCapacity} · {bridgeSnapshot.tatamisCount} áreas
                </div>
              </div>
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Mantenimiento / Bolsas / Sacos</div>
                <div className="font-bold tabular-nums">{bridgeSnapshot.dojoTicketsCount} tickets dojo</div>
              </div>
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Brigada & Primeros Auxilios</div>
                <div className="font-bold tabular-nums">
                  {bridgeSnapshot.brigadeMembersCount} integrantes · {bridgeSnapshot.firstAidEquipmentCount} botiquines
                </div>
              </div>
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Familias, Kits & Eventos</div>
                <div className="font-bold tabular-nums">
                  {bridgeSnapshot.activeFamiliesCount} familias · {bridgeSnapshot.minorDependentsCount} menores · {bridgeSnapshot.upcomingEventsCount} eventos
                </div>
              </div>
            </div>
          </div>

          <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <UploadCloud className="h-4 w-4 text-red-500" /> Importación masiva idempotente
            </h4>
            <p className="text-[11px] opacity-75">
              Formato por línea: <code className="font-mono">Practicante;Cinturón o Grado;clasesAsistidas;técnicasDominadas</code>
            </p>
            <textarea
              rows={4}
              value={batchRawText}
              onChange={(e) => setBatchRawText(e.target.value)}
              className={`w-full rounded-lg border px-2.5 py-2 font-mono text-xs ${inputSurface}`}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10"
              >
                Vista previa de lote
              </button>
              <button
                type="button"
                onClick={handleConfirmBatch}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirmar lote (idempotente)
              </button>
            </div>

            {batchPreview && (
              <div className="rounded-lg border border-slate-600/30 p-2.5 text-xs space-y-1">
                <div className="font-semibold">
                  Válidas: {batchPreview.validCount} · Inválidas: {batchPreview.invalidCount} · Duplicadas:{' '}
                  {batchPreview.duplicateCount}
                </div>
                {batchPreview.items.map((item) => (
                  <div key={item.rowNumber} className={item.valid ? 'text-emerald-500' : 'text-rose-500'}>
                    Fila {item.rowNumber}:{' '}
                    {item.valid ? 'Lista para importar' : item.errors.join(' ')}
                  </div>
                ))}
              </div>
            )}
            {batchResultMessage && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
                {batchResultMessage}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CATALOGO DE FUNCIONES & ANALITICA */}
      {activeTab === 'auditoria' && showAuditMatrix && (
        <div className="space-y-4">
          <div className={`rounded-xl border p-4 ${subSurface}`}>
            <div className="text-xs font-bold uppercase tracking-wider mb-2">
              Registros y alertas por área
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartCategoryData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="categoryLabel" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="registros" name="Registros" fill="#C83246" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="alertas" name="Alertas" fill="#C68A32" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCatalogCategory('ALL')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                catalogCategory === 'ALL' ? 'bg-red-600 text-white' : 'border border-slate-600/40'
              }`}
            >
              Todas ({ATHLONIX_STAGE15_CAPABILITIES.length})
            </button>
            {ATHLONIX_STAGE15_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatalogCategory(cat.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  catalogCategory === cat.id ? 'bg-red-600 text-white' : 'border border-slate-600/40'
                }`}
              >
                {cat.shortTitle}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--sp-border)] max-h-96">
            <table className="sp-modern-table w-full text-left text-xs">
              <thead>
                <tr>
                  <th className="px-3 py-2">Área</th>
                  <th className="px-3 py-2">Capacidad</th>
                  <th className="px-3 py-2">Privacidad</th>
                  <th className="px-3 py-2">Descripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-border)]">
                {ATHLONIX_STAGE15_CAPABILITIES.filter(
                  (c) => catalogCategory === 'ALL' || c.categoryId === catalogCategory
                ).map((c) => (
                  <tr key={c.code}>
                    <td className="px-3 py-2 whitespace-nowrap font-semibold text-red-500">
                      {ATHLONIX_STAGE15_CATEGORIES.find((cat) => cat.id === c.categoryId)?.shortTitle || c.categoryTitle}
                    </td>
                    <td className="px-3 py-2 font-medium">{c.title}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-[11px]">
                      {PRIVACY_LABEL[c.privacyTier]}
                    </td>
                    <td className="px-3 py-2 opacity-80">{c.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Additive Amendment Modal */}
      {correctionModalRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className={`w-full max-w-md rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">
                Enmienda aditiva
              </h4>
              <button type="button" onClick={() => setCorrectionModalRecord(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Motivo de la corrección"
              className={`w-full rounded-lg border px-3 py-2 text-xs ${inputSurface}`}
            />
            <textarea
              rows={3}
              value={correctionText}
              onChange={(e) => setCorrectionText(e.target.value)}
              placeholder="Detalle de la enmienda (sin diagnósticos ni prescripciones clínicas)"
              className={`w-full rounded-lg border px-3 py-2 text-xs ${inputSurface}`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrectionModalRecord(null)}
                className="rounded-lg border border-slate-600/40 px-3 py-1.5 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCorrection}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                Guardar enmienda
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {selectedHistoryRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">
                Historial y trazabilidad
              </h4>
              <button type="button" onClick={() => setSelectedHistoryRecord(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
              {selectedHistoryRecord.history.map((h) => (
                <div key={h.id} className={`rounded-lg border p-2.5 ${subSurface}`}>
                  <div className="font-semibold">
                    {h.action} · {h.actorName} ({h.actorRole})
                  </div>
                  <div className="opacity-75">{h.summary}</div>
                  <div className="text-[10px] opacity-60">{h.atISO}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
