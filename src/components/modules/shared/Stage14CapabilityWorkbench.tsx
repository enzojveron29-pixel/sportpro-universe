import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Droplets,
  FileSpreadsheet,
  History,
  LifeBuoy,
  Lock,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Trash2,
  UploadCloud,
  Users,
  Waves,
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
  ATHLONIX_STAGE14_CAPABILITIES,
  ATHLONIX_STAGE14_CATEGORIES,
  type Ax14CapabilityProfile,
  type Ax14CategoryId,
  STAGE14_AQUATIC_DISCIPLINES,
  STAGE14_LOCAL_ANALYTICS_NOTICE,
  STAGE14_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage14Capability,
} from '../../../data/athlonixStage14Catalog';
import {
  appendStage14AccessLogPure,
  appendStage14CorrectionOnServer,
  appendStage14CorrectionPure,
  buildStage14BatchPreviewPure,
  canSyncStage14ToFirestore,
  canWriteStage14RecordPure,
  closeAndLockStage14RecordPure,
  computeStage14AnalyticsPure,
  computeStage14DerivedMetricsPure,
  deleteStage14RecordFromFirestore,
  deleteStage14RecordOnServer,
  evaluateAquaticComplexUtilizationAndProgramsPure,
  evaluatePoolSafetyAndWatchCoveragePure,
  evaluateSwimMeetHeatsAndTimesPure,
  evaluateSwimSchoolProgressionAndPacePure,
  evaluateWaterQualityAndEnvironmentPure,
  executeStage14BulkServer,
  exportStage14HeatSheetPDF,
  exportStage14MinimizedCSV,
  exportStage14MinimizedPDF,
  exportStage14WaterQualityDailyPDF,
  fetchStage14ServerRecords,
  isAquaticInstructorStage14Pure,
  isDerivedViewerStage14Pure,
  isLeadershipStage14Pure,
  loadAquaticOperationalBridge,
  loadStage14LocalRecords,
  lockStage14RecordOnServer,
  maskDniStage14Pure,
  sanitizeStage14RecordForViewerPure,
  saveStage14LocalRecords,
  saveStage14ServerRecord,
  subscribeStage14RecordsFromFirestore,
  transitionStage14RecordOnServer,
  transitionStage14WorkflowPure,
  upsertStage14RecordToFirestore,
  validateStage14DraftPure,
  type Stage14BatchPreviewResult,
  type Stage14BatchRowInput,
  type Stage14OperationalBridgeSnapshot,
  type Stage14Record,
} from '../../../lib/athlonixStage14Service';

export interface Stage14CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax14CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId = 'registro' | 'calculadoras' | 'lotes_puente' | 'auditoria';
type CalcSubTab =
  | 'swim_pace'
  | 'safety_watch'
  | 'water_quality'
  | 'heats_times'
  | 'complex_ops';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-500',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-500',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-500',
};

const PRIVACY_LABEL: Record<string, string> = {
  aquatic_participant_shared: 'Alumno / Socio Compartido',
  instructor_safety_notes: 'Notas Docentes en Agua',
  pool_safety_clinical_guarded: 'Confidencial Seguridad / Apto',
  water_quality_ops: 'Operación Técnica / Agua',
  family_minor_safeguarding: 'Salvaguarda Menores & Familias',
  aquatic_direction_private: 'Reservado Dirección Acuática',
};

export const Stage14CapabilityWorkbench: React.FC<Stage14CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Natación y Actividades Acuáticas',
  subtitle = 'Suite acuática determinística (cero IA paga) integrada con escuela por niveles, carriles, seguridad y guardavidas, calidad de agua, torneos y portal familiar.',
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
  const institutionName = activeInstitution?.name || 'Natatorio ATHLONIX';
  const viewerUid = user?.uid || 'local_staff_14';
  const viewerName = user?.displayName || 'Coordinación Acuática';
  const effectiveAx02RoleCode = activeAx02Role?.code || activeMembership?.ax02RoleCode;
  const isViewerBlocked = isDerivedViewerStage14Pure(effectiveAx02RoleCode);

  const visibleCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE14_CAPABILITIES;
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
    return ATHLONIX_STAGE14_CATEGORIES.filter((c) => ids.has(c.id));
  }, [visibleCapabilities]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax14CategoryId | 'ALL'>(
    visibleCategories.length === 1 ? visibleCategories[0].id : 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    visibleCapabilities[0]?.code || 'AX-14-001'
  );
  const [records, setRecords] = useState<Stage14Record[]>(() =>
    loadStage14LocalRecords(institutionId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [bridgeSnapshot, setBridgeSnapshot] = useState<Stage14OperationalBridgeSnapshot>(() =>
    loadAquaticOperationalBridge(institutionId, institutionName)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formWarnings, setFormWarnings] = useState<string[]>([]);
  const [correctionModalRecord, setCorrectionModalRecord] = useState<Stage14Record | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionText, setCorrectionText] = useState('');
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState<Stage14Record | null>(null);

  // Draft form state
  const [sedeName, setSedeName] = useState<string>(activeInstitution?.branches?.[0]?.name || 'Sede Natatorio Central');
  const [basinName, setBasinName] = useState('Piscina Climatizada 25m (6 carriles)');
  const [disciplineOrService, setDisciplineOrService] = useState(STAGE14_AQUATIC_DISCIPLINES[2]);
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [laneGroup, setLaneGroup] = useState('Carril 2 · Nivel Delfín');
  const [participantName, setParticipantName] = useState('');
  const [participantDni, setParticipantDni] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [aptitudeClearanceVerified, setAptitudeClearanceVerified] = useState(false);
  const [aptitudeCertificateRef, setAptitudeCertificateRef] = useState('');
  const [aptitudeExpiryDate, setAptitudeExpiryDate] = useState('2027-06-30');
  const [payloadValues, setPayloadValues] = useState<Record<string, unknown>>({
    summaryNotes: '',
  });

  // Calculators state
  const [calcTab, setCalcTab] = useState<CalcSubTab>('water_quality');
  const [paceInput, setPaceInput] = useState({
    waterConfidenceScore: 4,
    autonomousMeters: 35,
    deepZoneCleared: true,
    basePace100mSec: 105,
    assignedSwimmers: 7,
    maxSwimmersPerLane: 8,
    repsCount: 6,
    repDistanceMeters: 50,
    lengthSeconds: 23,
    strokeCount: 19,
  });
  const [watchInput, setWatchInput] = useState({
    swimmersInWater: 24,
    activeLifeguards: 2,
    bottomDrainVisible: true,
    revalidationExpiryDate: '2027-03-31',
    deepZoneCleared: true,
    isMinor: true,
    guardianConsentVerified: true,
  });
  const [waterInput, setWaterInput] = useState({
    phValue: 7.4,
    freeChlorinePpm: 1.8,
    combinedChlorinePpm: 0.2,
    waterTempC: 27.5,
    poolUseCategory: 'sport' as 'sport' | 'teaching',
    humidityPct: 60,
    turbidityNtu: 0.25,
  });
  const [heatsInput, setHeatsInput] = useState({
    lanesAvailable: 6 as 6 | 8,
    swimmersSeedCount: 14,
    previousBestSec: 31.2,
    currentTimeSec: 30.45,
    relaySplitsText: '29.8, 31.1, 30.5, 29.4',
    dqCode: 'Sin falta (Válido)',
  });
  const [complexInput, setComplexInput] = useState({
    totalOccupiedLanes: 5,
    totalAvailableLanes: 6,
    lockerUsersPresent: 26,
    lockerMaxCap: 40,
    activeMembersCount: 220,
    renewedNextMonthCount: 196,
    presentCount: 14,
    enrolledCount: 16,
    aptitudeRequired: false,
    aptitudeVerified: true,
  });

  // Batch import state
  const [batchRawText, setBatchRawText] = useState<string>(
    'Carril 1 - Inicial;115;6;8\nCarril 3 - Perfeccionamiento;82;7;8'
  );
  const [batchPreview, setBatchPreview] = useState<Stage14BatchPreviewResult | null>(null);
  const [batchResultMessage, setBatchResultMessage] = useState<string | null>(null);

  const selectedCap: Ax14CapabilityProfile = useMemo(
    () => getStage14Capability(selectedCapCode) ?? visibleCapabilities[0] ?? ATHLONIX_STAGE14_CAPABILITIES[0],
    [selectedCapCode, visibleCapabilities]
  );

  useEffect(() => {
    setRecords(loadStage14LocalRecords(institutionId));
    setBridgeSnapshot(loadAquaticOperationalBridge(institutionId, institutionName));

    let active = true;
    void fetchStage14ServerRecords({
      institutionId,
      viewerUid,
      viewerRole: effectiveRole,
      viewerAx02RoleCode: effectiveAx02RoleCode,
    }).then((serverRows) => {
      if (active && serverRows && serverRows.length > 0) {
        setRecords(serverRows);
        saveStage14LocalRecords(institutionId, serverRows);
      }
    });

    const unsub = subscribeStage14RecordsFromFirestore(institutionId, (fsRows) => {
      if (active && fsRows.length > 0) {
        setRecords(fsRows);
        saveStage14LocalRecords(institutionId, fsRows);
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
      .filter((r) => allowedCodeSet.has(r.ax14Code))
      .map((r) =>
        sanitizeStage14RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId,
          role: effectiveRole,
          ax02Code: effectiveAx02RoleCode,
        })
      )
      .filter((r): r is Stage14Record => Boolean(r))
      .filter((r) => {
        if (selectedCategory !== 'ALL' && r.categoryId !== selectedCategory) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.ax14Code.toLowerCase().includes(q) ||
          r.basinName.toLowerCase().includes(q) ||
          (r.participantName || '').toLowerCase().includes(q) ||
          (r.laneGroup || '').toLowerCase().includes(q) ||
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

  const analyticsData = useMemo(() => computeStage14AnalyticsPure(sanitizedRecords), [sanitizedRecords]);
  const canWriteSelected = canWriteStage14RecordPure(selectedCap, {
    role: effectiveRole,
    ax02Code: effectiveAx02RoleCode,
  });

  // Live deterministic outputs for calculators tab
  const paceRes = useMemo(() => evaluateSwimSchoolProgressionAndPacePure(paceInput), [paceInput]);
  const watchRes = useMemo(() => evaluatePoolSafetyAndWatchCoveragePure(watchInput), [watchInput]);
  const waterRes = useMemo(() => evaluateWaterQualityAndEnvironmentPure(waterInput), [waterInput]);
  const heatsRes = useMemo(
    () =>
      evaluateSwimMeetHeatsAndTimesPure({
        lanesAvailable: heatsInput.lanesAvailable,
        swimmersSeedCount: heatsInput.swimmersSeedCount,
        previousBestSec: heatsInput.previousBestSec,
        currentTimeSec: heatsInput.currentTimeSec,
        relaySplitsSec: heatsInput.relaySplitsText
          .split(',')
          .map((x) => Number(x.trim()))
          .filter((n) => Number.isFinite(n) && n > 0),
        dqCode: heatsInput.dqCode,
      }),
    [heatsInput]
  );
  const complexRes = useMemo(
    () => evaluateAquaticComplexUtilizationAndProgramsPure(complexInput),
    [complexInput]
  );

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormWarnings([]);

    if (!canWriteSelected) {
      setFormError(`Tu rol (${effectiveRole}) es de solo lectura o sin permiso de escritura para esta capacidad.`);
      return;
    }

    const nowISO = new Date().toISOString();
    const draft: Partial<Stage14Record> = {
      institutionId,
      ax14Code: selectedCap.code,
      categoryId: selectedCap.categoryId,
      sedeName: sedeName.trim(),
      basinName: basinName.trim(),
      disciplineOrService: disciplineOrService.trim(),
      responsibleName: responsibleName.trim(),
      laneGroup: laneGroup.trim() || undefined,
      participantName: participantName.trim() || undefined,
      participantUid: participantName.trim() ? viewerUid : undefined,
      participantDniMasked: participantDni.trim() ? maskDniStage14Pure(participantDni) : undefined,
      guardianUid: isMinor || selectedCap.requiresMinorConsent ? viewerUid : undefined,
      isMinor: isMinor || Boolean(selectedCap.requiresMinorConsent),
      guardianVerified,
      guardianConsentVerified,
      aptitudeClearanceVerified,
      aptitudeCertificateRef:
        aptitudeCertificateRef.trim() ||
        (payloadValues.aptitudeCertificateRef ? String(payloadValues.aptitudeCertificateRef) : undefined),
      aptitudeExpiryDate:
        aptitudeExpiryDate.trim() ||
        (payloadValues.aptitudeExpiryDate ? String(payloadValues.aptitudeExpiryDate) : undefined),
      mediaUrl: mediaUrl.trim() || undefined,
      payload: {
        ...payloadValues,
        ...(aptitudeCertificateRef.trim() ? { aptitudeCertificateRef: aptitudeCertificateRef.trim() } : {}),
        ...(aptitudeExpiryDate.trim() ? { aptitudeExpiryDate: aptitudeExpiryDate.trim() } : {}),
      },
    };

    const validation = validateStage14DraftPure(draft, selectedCap);
    setFormWarnings(validation.warnings);
    if (!validation.valid) {
      setFormError(validation.errors.join(' '));
      return;
    }

    setIsSaving(true);
    try {
      const record: Stage14Record = {
        id: `ax14_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        institutionId,
        ax14Code: selectedCap.code,
        categoryId: selectedCap.categoryId,
        sedeName: draft.sedeName || 'Sede Central',
        basinName: draft.basinName || 'Piscina Climatizada 25m',
        disciplineOrService: draft.disciplineOrService || 'Escuela de Natación',
        responsibleName: draft.responsibleName || viewerName,
        laneGroup: draft.laneGroup,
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
        aptitudeClearanceVerified: draft.aptitudeClearanceVerified,
        aptitudeCertificateRef: draft.aptitudeCertificateRef,
        aptitudeExpiryDate: draft.aptitudeExpiryDate,
        mediaUrl: draft.mediaUrl,
        payload: draft.payload ?? {},
        derivedMetrics: computeStage14DerivedMetricsPure(draft, selectedCap),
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
            summary: `Registro creado para ${selectedCap.title}.`,
          },
        ],
        createdByUid: viewerUid,
        createdByName: viewerName,
        createdByRole: effectiveRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };

      const serverResp = await saveStage14ServerRecord({
        record,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: effectiveAx02RoleCode,
      });

      if (!serverResp.ok) {
        setFormError(serverResp.error || 'Error validando registro en servidor.');
        return;
      }

      const finalRec = serverResp.record ?? record;
      const nextList = [finalRec, ...records];
      setRecords(nextList);
      saveStage14LocalRecords(institutionId, nextList);
      if (canSyncStage14ToFirestore()) {
        await upsertStage14RecordToFirestore(finalRec);
      }

      logAudit?.(
        `Registro acuático ${selectedCap.title}`,
        selectedCap.hostModuleId,
        `${finalRec.basinName} · ${finalRec.participantName || finalRec.laneGroup || finalRec.disciplineOrService}`
      );
      addNotification({
        title: `Registro acuático guardado (${selectedCap.title})`,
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

  const handleTransition = async (rec: Stage14Record, nextStatus: string) => {
    const pureRes = transitionStage14WorkflowPure(rec, nextStatus, {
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

    const serverRes = await transitionStage14RecordOnServer({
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
    saveStage14LocalRecords(institutionId, nextList);
    if (canSyncStage14ToFirestore()) {
      await upsertStage14RecordToFirestore(updated);
    }
  };

  const handleLockRecord = async (rec: Stage14Record) => {
    const pureRes = closeAndLockStage14RecordPure(rec, {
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

    const serverRes = await lockStage14RecordOnServer({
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
    saveStage14LocalRecords(institutionId, nextList);
    if (canSyncStage14ToFirestore()) {
      await upsertStage14RecordToFirestore(updated);
    }
    addNotification({
      title: `Registro inmovilizado (${getStage14Capability(rec.ax14Code)?.title || 'Acuático'})`,
      body: 'Cerrado oficialmente. Solo admite enmiendas aditivas.',
      level: 'info',
      moduleId: selectedCap.hostModuleId,
    });
  };

  const handleDeleteRecord = async (rec: Stage14Record) => {
    if (rec.isLocked) {
      addNotification({
        title: 'Registro bloqueado',
        body: 'No se puede eliminar un registro cerrado; agregue una enmienda aditiva.',
        level: 'warning',
        moduleId: selectedCap.hostModuleId,
      });
      return;
    }
    const serverRes = await deleteStage14RecordOnServer({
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
    saveStage14LocalRecords(institutionId, nextList);
    if (canSyncStage14ToFirestore()) {
      await deleteStage14RecordFromFirestore(institutionId, rec.id);
    }
  };

  const handleSaveCorrection = async () => {
    if (!correctionModalRecord) return;
    const pureRes = appendStage14CorrectionPure(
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

    const serverRes = await appendStage14CorrectionOnServer({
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
    saveStage14LocalRecords(institutionId, nextList);
    if (canSyncStage14ToFirestore()) {
      await upsertStage14RecordToFirestore(updated);
    }
    setCorrectionModalRecord(null);
    setCorrectionReason('');
    setCorrectionText('');
  };

  const parseBatchRows = (): Stage14BatchRowInput[] => {
    return batchRawText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [grupo = 'Carril', paceStr = '105', swimStr = '6', capStr = '8'] = line.split(';');
        return {
          ax14Code: selectedCap.code,
          sedeName,
          basinName,
          disciplineOrService,
          responsibleName,
          laneGroup: grupo.trim(),
          participantName: grupo.trim(),
          isMinor: Boolean(selectedCap.requiresMinorConsent),
          guardianVerified: Boolean(selectedCap.requiresMinorConsent),
          guardianConsentVerified: Boolean(selectedCap.requiresMinorConsent),
          aptitudeClearanceVerified: Boolean(selectedCap.requiresAptitudeClearance),
          aptitudeCertificateRef: selectedCap.requiresAptitudeClearance ? 'Apto-Lote-Verificado' : undefined,
          payload: {
            basePace100mSec: Number(paceStr) || 105,
            assignedSwimmers: Number(swimStr) || 6,
            maxSwimmersPerLane: Number(capStr) || 8,
            phValue: 7.4,
            freeChlorinePpm: 1.8,
            waterTempC: 27.5,
            summaryNotes: `Importación masiva lote (${selectedCap.title} · ${grupo.trim()})`,
          },
        };
      });
  };

  const handlePreviewBatch = () => {
    const rows = parseBatchRows();
    const prev = buildStage14BatchPreviewPure(institutionId, rows, records);
    setBatchPreview(prev);
    setBatchResultMessage(null);
  };

  const handleConfirmBatch = async () => {
    const rows = parseBatchRows();
    const preview = buildStage14BatchPreviewPure(institutionId, rows, records);
    setBatchPreview(preview);

    const idempKey = `ax14_batch_${institutionId}_${selectedCap.code}_${rows.length}_${rows[0]?.laneGroup || 'x'}`;
    const res = await executeStage14BulkServer({
      institutionId,
      ax14Code: selectedCap.code,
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
      saveStage14LocalRecords(institutionId, nextList);
      if (canSyncStage14ToFirestore()) {
        for (const r of res.records) {
          await upsertStage14RecordToFirestore(r);
        }
      }
      setBatchResultMessage(
        `Lote confirmado: ${res.createdCount} creados, ${res.errorCount} omitidos/duplicados.`
      );
      return;
    }

    // Pure client fallback if offline
    const validRows = rows.filter((_, i) => preview.items[i]?.valid);
    const nowISO = new Date().toISOString();
    const localCreated: Stage14Record[] = validRows.map((row, idx) => {
      const draft: Partial<Stage14Record> = {
        institutionId,
        ax14Code: selectedCap.code,
        categoryId: selectedCap.categoryId,
        sedeName: row.sedeName,
        basinName: row.basinName,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        laneGroup: row.laneGroup,
        participantName: row.participantName,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        aptitudeClearanceVerified: row.aptitudeClearanceVerified,
        aptitudeCertificateRef: row.aptitudeCertificateRef,
        payload: row.payload ?? {},
      };
      return {
        id: `ax14_batch_${Date.now()}_${idx}`,
        institutionId,
        ax14Code: selectedCap.code,
        categoryId: selectedCap.categoryId,
        sedeName: row.sedeName,
        basinName: row.basinName,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        laneGroup: row.laneGroup,
        participantName: row.participantName,
        status: 'Activo',
        privacyTier: selectedCap.privacyTier,
        protectionLevel: selectedCap.protectionLevel,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        aptitudeClearanceVerified: row.aptitudeClearanceVerified,
        aptitudeCertificateRef: row.aptitudeCertificateRef,
        payload: row.payload ?? {},
        derivedMetrics: computeStage14DerivedMetricsPure(draft, selectedCap),
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `hist_b_${Date.now()}_${idx}`,
            atISO: nowISO,
            actorUid: viewerUid,
            actorName: viewerName,
            actorRole: String(effectiveRole),
            action: 'BATCH_IMPORTED',
            summary: `Creado por lote idempotente (${row.laneGroup || row.participantName}).`,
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
      saveStage14LocalRecords(institutionId, nextList);
      setBatchResultMessage(
        `Lote local confirmado: ${localCreated.length} registros válidos creados (${preview.invalidCount} rechazados/duplicados).`
      );
    } else {
      setBatchResultMessage(`Ninguna fila válida para importar (${preview.invalidCount} con error o duplicado).`);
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
            <Waves className="h-5 w-5 text-sky-500" />
            <h3 className="text-base md:text-lg font-bold tracking-tight">{title}</h3>
            <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-500 tabular-nums">
              {visibleCapabilities.length} capacidades activas
            </span>
          </div>
          {!compactMode && <p className="text-xs opacity-75 max-w-4xl">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportStage14MinimizedCSV({
                institutionName,
                records: sanitizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/40 px-2.5 py-1.5 text-xs font-medium hover:bg-sky-500/10"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage14MinimizedPDF({
                institutionName,
                records: sanitizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/40 px-2.5 py-1.5 text-xs font-medium hover:bg-sky-500/10"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage14WaterQualityDailyPDF({
                institutionName,
                records: sanitizedRecords,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 px-2.5 py-1.5 text-xs font-medium text-teal-500 hover:bg-teal-500/20"
          >
            <Droplets className="h-3.5 w-3.5" /> Reporte Agua PDF
          </button>
        </div>
      </div>

      {/* Zero Paid AI & Non-Clinical Boundary Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
          <span>{STAGE14_LOCAL_ANALYTICS_NOTICE}</span>
        </div>
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <span>{STAGE14_NON_CLINICAL_BOUNDARY_NOTICE}</span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Registros visibles</div>
          <div className="text-xl font-bold tabular-nums">{analyticsData.totalRecords}</div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Alertas / Riesgos</div>
          <div className="text-xl font-bold tabular-nums text-rose-500">{analyticsData.alertCount}</div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Menores c/ consent.</div>
          <div className="text-xl font-bold tabular-nums text-emerald-500">
            {analyticsData.minorConsentCompleteCount}/{analyticsData.minorRecordsCount}
          </div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Piletas / Brigada</div>
          <div className="text-xl font-bold tabular-nums">
            {bridgeSnapshot.poolsCount} / {bridgeSnapshot.brigadeMembersCount}
          </div>
        </div>
        <div className={`rounded-xl border p-3 ${subSurface}`}>
          <div className="text-[11px] opacity-70">Cerrados (Locked)</div>
          <div className="text-xl font-bold tabular-nums">{analyticsData.lockedCount}</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="sp-segmented flex flex-wrap items-center gap-1">
        {(
          [
            { id: 'registro', label: 'Operación y Registros', icon: ClipboardCheck },
            { id: 'calculadoras', label: 'Calculadoras Acuáticas', icon: Activity },
            { id: 'lotes_puente', label: 'Lotes y Puente Operativo', icon: UploadCloud },
            ...(showAuditMatrix
              ? [{ id: 'auditoria', label: 'Catálogo de Funciones & KPIs', icon: BarChart3 }]
              : []),
          ] as Array<{ id: WorkbenchTabId; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)]'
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
          <form onSubmit={handleSaveRecord} className={`lg:col-span-5 rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-500">
                Nuevo Registro Acuático
              </span>
            </div>

            {visibleCategories.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                    selectedCategory === 'ALL' ? 'bg-sky-600 text-white' : 'border border-slate-600/40'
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
                      selectedCategory === cat.id ? 'bg-sky-600 text-white' : 'border border-slate-600/40'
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
                placeholder="Buscar por pileta, nivel o alumno..."
                className={`w-full rounded-lg border pl-8 pr-3 py-1.5 text-xs ${inputSurface}`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">Capacidad Acuática</label>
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
                <label className="block text-[11px] font-semibold mb-1">Sede *</label>
                <input
                  type="text"
                  value={sedeName}
                  onChange={(e) => setSedeName(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Pileta / Vaso *</label>
                <select
                  value={basinName}
                  onChange={(e) => setBasinName(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                >
                  <option>Piscina Climatizada 25m (6 carriles)</option>
                  <option>Piscina Olímpica 50m (8 carriles)</option>
                  <option>Pileta de Enseñanza (Poco Profunda)</option>
                  <option>Pileta Terapéutica / Matronatación</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Disciplina / Actividad *</label>
                <select
                  value={disciplineOrService}
                  onChange={(e) => setDisciplineOrService(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                >
                  {STAGE14_AQUATIC_DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Responsable *</label>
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
                <label className="block text-[11px] font-semibold mb-1">Carril / Grupo</label>
                <input
                  type="text"
                  value={laneGroup}
                  onChange={(e) => setLaneGroup(e.target.value)}
                  placeholder="Ej: Carril 3"
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Alumno / Staff</label>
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
                .filter((f) => f.key !== 'basinName' && f.key !== 'targetLevel')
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
                        type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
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

            {/* Minor Safeguards Gate */}
            <div className="rounded-lg border border-slate-600/30 p-2.5 space-y-1.5 text-xs">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={isMinor || Boolean(selectedCap.requiresMinorConsent)}
                  onChange={(e) => setIsMinor(e.target.checked)}
                />
                <span>Participante menor de edad / Salvaguarda familiar</span>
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
                    <span>Consentimiento expreso de pileta/vestuario/retiro</span>
                  </label>
                </div>
              )}
            </div>

            {/* Obstetric / Medical Aptitude Gate */}
            {(selectedCap.requiresAptitudeClearance || selectedCap.code === 'AX-14-067') && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2.5 space-y-2 text-xs">
                <div className="font-semibold text-rose-500 flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Apto médico profesional obligatorio
                </div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={aptitudeClearanceVerified}
                    onChange={(e) => setAptitudeClearanceVerified(e.target.checked)}
                  />
                  <span>Certificado de apto médico obstétrico vigente verificado</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={aptitudeCertificateRef}
                    onChange={(e) => setAptitudeCertificateRef(e.target.value)}
                    placeholder="Ref / Matrícula profesional"
                    className={`rounded-lg border px-2 py-1 text-xs ${inputSurface}`}
                  />
                  <input
                    type="date"
                    value={aptitudeExpiryDate}
                    onChange={(e) => setAptitudeExpiryDate(e.target.value)}
                    className={`rounded-lg border px-2 py-1 text-xs ${inputSurface}`}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold mb-1">URL Certificado / Foto HTTPS (opcional)</label>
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {isSaving ? 'Guardando registro...' : 'Guardar Registro'}
            </button>
          </form>

          {/* Right List */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider opacity-75">
                Registros Persistidos ({sanitizedRecords.length})
              </h4>
              <span className="text-[11px] opacity-65">Aislados por institución: {institutionId}</span>
            </div>

            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {sanitizedRecords.map((rec) => {
                const sev = rec.derivedMetrics?.severity || 'ok';
                const capMeta = getStage14Capability(rec.ax14Code);
                return (
                  <div key={rec.id} className={`rounded-xl border p-3.5 space-y-2 ${subSurface}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold">{capMeta?.title || 'Registro Acuático'}</span>
                          {rec.isLocked && (
                            <span className="inline-flex items-center gap-1 rounded border border-slate-500/40 px-1.5 py-0.5 text-[10px]">
                              <Lock className="h-2.5 w-2.5" /> Cerrado
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] opacity-75">
                          {rec.basinName} · {rec.disciplineOrService} · Resp: {rec.responsibleName}
                        </div>
                        {(rec.participantName || rec.laneGroup) && (
                          <div className="text-[11px] font-medium">
                            {rec.participantName || ''} {rec.participantDniMasked ? `(${rec.participantDniMasked})` : ''}{' '}
                            {rec.laneGroup ? `· ${rec.laneGroup}` : ''}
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
                        Enmiendas aditivas ({rec.corrections.length}): {rec.corrections[rec.corrections.length - 1].reason}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-700/20">
                      <div className="flex flex-wrap gap-1.5">
                        {!rec.isLocked && rec.status !== 'Validado' && (
                          <button
                            type="button"
                            onClick={() => handleTransition(rec, 'Validado')}
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/40 px-2 py-1 text-[11px] text-emerald-500 hover:bg-emerald-500/10"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Validar
                          </button>
                        )}
                        {!rec.isLocked && (isLeadershipStage14Pure(effectiveRole, effectiveAx02RoleCode) || effectiveRole === 'Director Técnico (DT)') && (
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
                            const logged = appendStage14AccessLogPure(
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
                          className="inline-flex items-center gap-1 rounded border border-slate-600/40 px-2 py-1 text-[11px] hover:bg-sky-500/10"
                        >
                          <History className="h-3 w-3" /> Historial ({rec.history.length})
                        </button>
                      </div>

                      {!rec.isLocked && isAquaticInstructorStage14Pure(effectiveRole, effectiveAx02RoleCode) && (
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

      {/* TAB 2: 5 CALCULADORAS ACUATICAS DETERMINISTICAS */}
      {activeTab === 'calculadoras' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'water_quality', label: 'Calidad de Agua & Clima', icon: Droplets },
                { id: 'swim_pace', label: 'Niveles, Carriles & SWOLF', icon: Waves },
                { id: 'safety_watch', label: 'Vigilancia & Guardavidas', icon: LifeBuoy },
                { id: 'heats_times', label: 'Series (Heats), PB & Postas', icon: Award },
                { id: 'complex_ops', label: 'Aforo, Vestuarios & Retención', icon: Users },
              ] as Array<{ id: CalcSubTab; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCalcTab(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    calcTab === c.id
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] border border-[var(--sp-border)] hover:text-[var(--sp-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {c.label}
                </button>
              );
            })}
          </div>

          {calcTab === 'water_quality' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Thermometer className="h-4 w-4 text-teal-500" /> Parámetros físico-químicos
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold">pH (7.2 - 7.6)</label>
                    <input
                      type="number"
                      step="0.05"
                      value={waterInput.phValue}
                      onChange={(e) => setWaterInput((p) => ({ ...p, phValue: Number(e.target.value) }))}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">Cloro Libre (1.0 - 3.0 ppm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={waterInput.freeChlorinePpm}
                      onChange={(e) => setWaterInput((p) => ({ ...p, freeChlorinePpm: Number(e.target.value) }))}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">Temp Agua (°C)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={waterInput.waterTempC}
                      onChange={(e) => setWaterInput((p) => ({ ...p, waterTempC: Number(e.target.value) }))}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold">Uso de pileta</label>
                    <select
                      value={waterInput.poolUseCategory}
                      onChange={(e) =>
                        setWaterInput((p) => ({
                          ...p,
                          poolUseCategory: e.target.value as 'sport' | 'teaching',
                        }))
                      }
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                    >
                      <option value="sport">Deportiva (26–28.5°C)</option>
                      <option value="teaching">Enseñanza / Bebés (29–31°C)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className={`rounded-xl border p-3.5 ${SEVERITY_STYLE[waterRes.severity]}`}>
                  <div className="text-xs font-bold">Estado Sanitario: {waterRes.overallState}</div>
                  <ul className="mt-2 space-y-1 text-xs list-disc pl-4">
                    {waterRes.alerts.length === 0 ? (
                      <li>Todos los parámetros en rango óptimo para habilitar el espejo de agua.</li>
                    ) : (
                      waterRes.alerts.map((a, idx) => <li key={idx}>{a}</li>)
                    )}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportStage14WaterQualityDailyPDF({
                      institutionName,
                      records: sanitizedRecords,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 px-3 py-1.5 text-xs font-semibold text-teal-500 hover:bg-teal-500/10"
                >
                  <Download className="h-3.5 w-3.5" /> Exportar Reporte Diario de Agua (PDF)
                </button>
              </div>
            </div>
          )}

          {calcTab === 'swim_pace' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Metros autónomos</label>
                  <input
                    type="number"
                    value={paceInput.autonomousMeters}
                    onChange={(e) => setPaceInput((p) => ({ ...p, autonomousMeters: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Ritmo base 100m (seg)</label>
                  <input
                    type="number"
                    value={paceInput.basePace100mSec}
                    onChange={(e) => setPaceInput((p) => ({ ...p, basePace100mSec: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Nadadores en carril</label>
                  <input
                    type="number"
                    value={paceInput.assignedSwimmers}
                    onChange={(e) => setPaceInput((p) => ({ ...p, assignedSwimmers: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Tope por carril</label>
                  <input
                    type="number"
                    value={paceInput.maxSwimmersPerLane}
                    onChange={(e) => setPaceInput((p) => ({ ...p, maxSwimmersPerLane: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Tiempo 25m (seg) p/ SWOLF</label>
                  <input
                    type="number"
                    value={paceInput.lengthSeconds}
                    onChange={(e) => setPaceInput((p) => ({ ...p, lengthSeconds: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Brazadas en 25m</label>
                  <input
                    type="number"
                    value={paceInput.strokeCount}
                    onChange={(e) => setPaceInput((p) => ({ ...p, strokeCount: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${SEVERITY_STYLE[paceRes.severity]}`}>
                <div className="font-bold">Nivel sugerido: {paceRes.recommendedLevel}</div>
                <div>Carril: {paceRes.assignedLaneTier}</div>
                <div>{paceRes.sendOffLabel}</div>
                <div>Volumen serie: {paceRes.totalProgrammedMeters}m · SWOLF: {paceRes.swolfIndex ?? '-'}</div>
                <div>Ocupación del carril: {paceRes.laneCapacityRatioPct}%</div>
                <div className="pt-1 font-medium">{paceRes.recommendation}</div>
              </div>
            </div>
          )}

          {calcTab === 'safety_watch' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Bañistas en agua</label>
                  <input
                    type="number"
                    value={watchInput.swimmersInWater}
                    onChange={(e) => setWatchInput((p) => ({ ...p, swimmersInWater: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Guardavidas activos</label>
                  <input
                    type="number"
                    value={watchInput.activeLifeguards}
                    onChange={(e) => setWatchInput((p) => ({ ...p, activeLifeguards: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div className="col-span-2 space-y-1.5 text-xs pt-1">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={watchInput.bottomDrainVisible}
                      onChange={(e) => setWatchInput((p) => ({ ...p, bottomDrainVisible: e.target.checked }))}
                    />
                    <span>Rejilla de fondo 100% visible (transparencia)</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={watchInput.guardianConsentVerified}
                      onChange={(e) => setWatchInput((p) => ({ ...p, guardianConsentVerified: e.target.checked }))}
                    />
                    <span>Consentimiento de tutor vigente para zona profunda</span>
                  </label>
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${SEVERITY_STYLE[watchRes.severity]}`}>
                <div className="font-bold">Cobertura: {watchRes.guardCoverageStatus} (Ratio {watchRes.swimmerToLifeguardRatio}:1)</div>
                <div>Habilitación menor en zona profunda: {watchRes.minorDeepZoneAllowed ? 'Autorizada' : 'Bloqueada'}</div>
                <div className="pt-1 font-medium">{watchRes.actionNote}</div>
              </div>
            </div>
          )}

          {calcTab === 'heats_times' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Carriles de piscina</label>
                  <select
                    value={heatsInput.lanesAvailable}
                    onChange={(e) => setHeatsInput((p) => ({ ...p, lanesAvailable: Number(e.target.value) as 6 | 8 }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  >
                    <option value={6}>6 carriles (25m)</option>
                    <option value={8}>8 carriles (Olímpica)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Nadadores sembrados</label>
                  <input
                    type="number"
                    value={heatsInput.swimmersSeedCount}
                    onChange={(e) => setHeatsInput((p) => ({ ...p, swimmersSeedCount: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Marca previa (seg)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={heatsInput.previousBestSec}
                    onChange={(e) => setHeatsInput((p) => ({ ...p, previousBestSec: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Tiempo actual (seg)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={heatsInput.currentTimeSec}
                    onChange={(e) => setHeatsInput((p) => ({ ...p, currentTimeSec: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
              </div>
              <div className="space-y-2.5">
                <div className={`rounded-xl border p-3.5 text-xs space-y-1 ${SEVERITY_STYLE[heatsRes.severity]}`}>
                  <div className="font-bold">{heatsRes.summary}</div>
                  <div>Total posta estimada: {heatsRes.relayTotalSeconds ?? '-'}s · Delta PB: {heatsRes.deltaSeconds}s</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportStage14HeatSheetPDF({
                      institutionName,
                      meetTitle: 'Torneo Interno 50m Libre',
                      basinName,
                      eventDate: new Date().toISOString().slice(0, 10),
                      assignments: heatsRes.assignments,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <Download className="h-3.5 w-3.5" /> Descargar Heat Sheet Oficial (PDF)
                </button>
              </div>
            </div>
          )}

          {calcTab === 'complex_ops' && (
            <div className={`rounded-xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${subSurface}`}>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold">Carriles ocupados</label>
                  <input
                    type="number"
                    value={complexInput.totalOccupiedLanes}
                    onChange={(e) => setComplexInput((p) => ({ ...p, totalOccupiedLanes: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Vestuario húmedo (presentes)</label>
                  <input
                    type="number"
                    value={complexInput.lockerUsersPresent}
                    onChange={(e) => setComplexInput((p) => ({ ...p, lockerUsersPresent: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Socios activos mes</label>
                  <input
                    type="number"
                    value={complexInput.activeMembersCount}
                    onChange={(e) => setComplexInput((p) => ({ ...p, activeMembersCount: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">Renuevan mes siguiente</label>
                  <input
                    type="number"
                    value={complexInput.renewedNextMonthCount}
                    onChange={(e) => setComplexInput((p) => ({ ...p, renewedNextMonthCount: Number(e.target.value) }))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>
              </div>
              <div className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${SEVERITY_STYLE[complexRes.severity]}`}>
                <div className="font-bold">Estado Complejo: {complexRes.readinessState}</div>
                <div>
                  Carriles: {complexRes.laneOccupancyPct}% · Vestuarios: {complexRes.lockerOccupancyPct}% · Retención: {complexRes.retentionPct}%
                </div>
                <div>{complexRes.recommendation}</div>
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
              <Calendar className="h-4 w-4 text-sky-500" /> Puente real con módulos ATHLONIX
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Piscina principal</div>
                <div className="font-bold">{bridgeSnapshot.poolMainName}</div>
                <div className="text-[11px] tabular-nums">Ocupación {bridgeSnapshot.poolOccupied}/{bridgeSnapshot.poolCapacity}</div>
              </div>
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Tickets agua / caldera</div>
                <div className="font-bold tabular-nums">{bridgeSnapshot.waterTicketsCount} activos</div>
              </div>
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Brigada & Rescate</div>
                <div className="font-bold tabular-nums">{bridgeSnapshot.brigadeMembersCount} integrantes · {bridgeSnapshot.rescueEquipmentCount} equipos</div>
              </div>
              <div className="rounded-lg border border-slate-600/30 p-2.5">
                <div className="opacity-70">Familias & Kits</div>
                <div className="font-bold tabular-nums">
                  {bridgeSnapshot.activeFamiliesCount} familias · {bridgeSnapshot.minorDependentsCount} menores · {bridgeSnapshot.aquaticKitsCount} kits
                </div>
              </div>
            </div>
          </div>

          <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <UploadCloud className="h-4 w-4 text-sky-500" /> Importación masiva idempotente ({selectedCap.title})
            </h4>
            <p className="text-[11px] opacity-75">
              Formato por línea: <code className="font-mono">Grupo o Carril;ritmo100mSeg;nadadores;topeCarril</code>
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
                className="rounded-lg border border-sky-500/40 px-3 py-1.5 text-xs font-semibold text-sky-500 hover:bg-sky-500/10"
              >
                Vista previa de lote
              </button>
              <button
                type="button"
                onClick={handleConfirmBatch}
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
              >
                Confirmar lote (idempotente)
              </button>
            </div>

            {batchPreview && (
              <div className="rounded-lg border border-slate-600/30 p-2.5 text-xs space-y-1">
                <div className="font-semibold">
                  Válidas: {batchPreview.validCount} · Inválidas: {batchPreview.invalidCount} · Duplicadas: {batchPreview.duplicateCount}
                </div>
                {batchPreview.items.map((item) => (
                  <div key={item.rowNumber} className={item.valid ? 'text-emerald-500' : 'text-rose-500'}>
                    Fila {item.rowNumber}: {item.valid ? 'Lista para importar' : item.errors.join(' ')}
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

      {/* TAB 4: CATÁLOGO DE FUNCIONES & ANALÍTICA */}
      {activeTab === 'auditoria' && showAuditMatrix && (
        <div className="space-y-4">
          <div className={`rounded-xl border p-4 ${subSurface}`}>
            <div className="text-xs font-bold uppercase tracking-wider mb-2">Registros y alertas por categoría acuática</div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analyticsData.categoryBreakdown.map((item) => ({
                    ...item,
                    categoryLabel:
                      ATHLONIX_STAGE14_CATEGORIES.find((c) => c.id === item.categoryId)?.shortTitle ||
                      item.categoryId,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="categoryLabel" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="registros" name="Registros" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="alertas" name="Alertas" fill="#B63A4E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--sp-border)] max-h-96">
            <table className="sp-modern-table w-full text-left text-xs">
              <thead>
                <tr>
                  <th className="px-3 py-2">Área</th>
                  <th className="px-3 py-2">Capacidad</th>
                  <th className="px-3 py-2">Privacidad & Módulo</th>
                  <th className="px-3 py-2">Descripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-border)]">
                {ATHLONIX_STAGE14_CAPABILITIES.map((c) => (
                  <tr key={c.code}>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {ATHLONIX_STAGE14_CATEGORIES.find((cat) => cat.id === c.categoryId)?.shortTitle || c.categoryId}
                    </td>
                    <td className="px-3 py-2 font-medium">{c.title}</td>
                    <td className="px-3 py-2 whitespace-nowrap opacity-80">
                      {PRIVACY_LABEL[c.privacyTier]} · {c.hostModuleId}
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
              <h4 className="text-sm font-bold">Enmienda aditiva</h4>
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
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white"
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
              <h4 className="text-sm font-bold">Historial y trazabilidad</h4>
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
