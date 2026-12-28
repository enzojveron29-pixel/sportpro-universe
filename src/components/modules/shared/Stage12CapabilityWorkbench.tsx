import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  GraduationCap,
  History,
  Lock,
  Plus,
  QrCode,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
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
  ATHLONIX_STAGE12_CAPABILITIES,
  ATHLONIX_STAGE12_CATEGORIES,
  Ax12CapabilityProfile,
  Ax12CategoryId,
  STAGE12_COMPETENCY_RUBRICS,
  STAGE12_COMPETENCY_TRACKS,
  STAGE12_LOCAL_ANALYTICS_NOTICE,
  STAGE12_MANDATORY_STAFF_MATRIX,
  STAGE12_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage12Capability,
} from '../../../data/athlonixStage12Catalog';
import {
  appendStage12CorrectionOnServer,
  appendStage12CorrectionPure,
  buildStage12BatchPreviewPure,
  canSyncStage12ToFirestore,
  canWriteStage12RecordPure,
  closeAndLockStage12RecordPure,
  computeStage12AnalyticsPure,
  computeStage12DerivedMetricsPure,
  deleteStage12RecordFromFirestore,
  deleteStage12RecordOnServer,
  evaluateAdmissionAndWaitlistPure,
  evaluateCompetencyRubricAndDropoutPure,
  evaluateCredentialEligibilityAndVerifyPure,
  evaluateProgramHoursMatrixPure,
  evaluateStaffComplianceAndCenterKpisPure,
  executeStage12BulkServer,
  exportStage12MinimizedCSV,
  exportStage12MinimizedPDF,
  exportTrainingCredentialPDF,
  fetchStage12ServerRecords,
  isClinicalTrainingAuthorizedStage12Pure,
  isDerivedViewerStage12Pure,
  isLeadershipStage12Pure,
  isTrainingStaffStage12Pure,
  loadStage12LocalRecords,
  loadTrainingOperationalBridge,
  lockStage12RecordOnServer,
  maskDniStage12Pure,
  sanitizeStage12RecordForViewerPure,
  saveStage12LocalRecords,
  saveStage12ServerRecord,
  subscribeStage12RecordsFromFirestore,
  transitionStage12RecordOnServer,
  transitionStage12WorkflowPure,
  upsertStage12RecordToFirestore,
  validateStage12DraftPure,
  type Stage12BatchPreviewResult,
  type Stage12BatchRowInput,
  type Stage12OperationalBridgeSnapshot,
  type Stage12Record,
} from '../../../lib/athlonixStage12Service';

export interface Stage12CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax12CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId =
  | 'registro'
  | 'diseno_admision'
  | 'evaluacion_tutoria'
  | 'interna_centro_lotes'
  | 'auditoria';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-400',
};

const PRIVACY_LABEL: Record<string, string> = {
  training_participant_shared: 'Participante / Cohorte Compartido',
  instructor_cohort_notes: 'Instructores y Evaluadores',
  tutoring_dropout_restricted: 'Reservado Tutoría / Seguridad',
  clinical_continuing_ed_restricted: 'Formación Clínica Validada',
  training_center_leadership_private: 'Dirección / Secretaría Académica',
};

export const Stage12CapabilityWorkbench: React.FC<Stage12CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Capacitación, Cursos, Certificación y Formación Profesional',
  subtitle = 'Suite formativa y acreditación determinística (cero IA paga) integrada con personas, sedes, cursos, campus, RRHH, VideoLab, salud/nutrición y Hub SmartQR.',
}) => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    activeMembership,
    activeAx02Role,
    addNotification,
    logAudit,
  } = useSportPro();

  const instId = activeInstitution.id;
  const viewerUid = user?.uid || `dev_${effectiveRole.toLowerCase()}`;
  const viewerName = user?.displayName || effectiveRole;
  const viewerAx02Code = activeAx02Role?.code || activeMembership?.ax02RoleCode;

  const isDerivedViewer = isDerivedViewerStage12Pure(viewerAx02Code);
  const isLeader = isLeadershipStage12Pure(effectiveRole, viewerAx02Code);
  const isStaff = isTrainingStaffStage12Pure(effectiveRole, viewerAx02Code);
  const isClinical = isClinicalTrainingAuthorizedStage12Pure(effectiveRole, viewerAx02Code);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE12_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE12_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE12_CAPABILITIES;
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      list = list.filter((c) => defaultCategoryIds.includes(c.categoryId));
    }
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      list = list.filter((c) => lockedCapabilityCodes.includes(c.code));
    }
    return list;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax12CategoryId>(
    scopedCategories[0]?.id || '12.1'
  );

  const categoryCaps = useMemo(() => {
    const filtered = scopedCapabilities.filter((c) => c.categoryId === selectedCategory);
    return filtered.length > 0 ? filtered : scopedCapabilities;
  }, [scopedCapabilities, selectedCategory]);

  const [selectedCode, setSelectedCode] = useState<string>(categoryCaps[0]?.code || 'AX-12-001');
  const activeCap: Ax12CapabilityProfile = useMemo(
    () =>
      getStage12Capability(selectedCode) ||
      categoryCaps[0] ||
      ATHLONIX_STAGE12_CAPABILITIES[0],
    [selectedCode, categoryCaps]
  );

  useEffect(() => {
    if (!categoryCaps.some((c) => c.code === selectedCode) && categoryCaps[0]) {
      setSelectedCode(categoryCaps[0].code);
    }
  }, [categoryCaps, selectedCode]);

  const [records, setRecords] = useState<Stage12Record[]>(() => loadStage12LocalRecords(instId));
  const [bridge, setBridge] = useState<Stage12OperationalBridgeSnapshot>(() =>
    loadTrainingOperationalBridge(instId, activeInstitution.name)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  // Adaptive Form State
  const [sedeName, setSedeName] = useState(
    instId.includes('club') || instId.includes('sur')
      ? 'Sede Anexo Deportivo Sur'
      : 'Sede Centro Formativo Principal'
  );
  const [disciplineOrService, setDisciplineOrService] = useState<string>(
    STAGE12_COMPETENCY_TRACKS[0]
  );
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [courseCode, setCourseCode] = useState('CAP-DT-2026');
  const [cohortCode, setCohortCode] = useState('COH-2026-01');
  const [participantName, setParticipantName] = useState('');
  const [participantDni, setParticipantDni] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [mediaUrl, setMediaUrl] = useState('');
  const [payload, setPayload] = useState<Record<string, unknown>>({});

  // Inspector & Amendment State
  const [inspectedRecordId, setInspectedRecordId] = useState<string | null>(null);
  const [amendReason, setAmendReason] = useState('');
  const [amendText, setAmendText] = useState('');

  // Batch Import Modal State
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchRaw, setBatchRaw] = useState(
    'Inducción Protección de Menores | Sede Centro Formativo Principal | Capacitación Interna | RRHH ATHLONIX | Prof. Sofía Méndez | CAP-MEN-01 | COH-2026-INT\nRCP y DEA en Campo | Sede Centro Formativo Principal | Seguridad y Emergencias | Coord. Martín Echeverría | PF Lucas Pereyra | CAP-RCP-02 | COH-2026-INT'
  );
  const [batchPreview, setBatchPreview] = useState<Stage12BatchPreviewResult | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  // Calculator 1: Matriz Horaria (AX-12-008)
  const [hrsCourseTitle, setHrsCourseTitle] = useState(
    'Dirección Metodológica en Divisiones Formativas'
  );
  const [hrsPresencial, setHrsPresencial] = useState(18);
  const [hrsPractice, setHrsPractice] = useState(14);
  const [hrsAutonomous, setHrsAutonomous] = useState(16);
  const [hrsMinAtt, setHrsMinAtt] = useState(75);
  const [hrsModules, setHrsModules] = useState(4);
  const [hrsHasRubric, setHrsHasRubric] = useState(true);

  // Calculator 2: Admisión, Lista de Espera y Beca (AX-12-012..020)
  const [admCohort, setAdmCohort] = useState('COH-2026-01');
  const [admMaxCap, setAdmMaxCap] = useState(30);
  const [admConfirmed, setAdmConfirmed] = useState(24);
  const [admDiagPct, setAdmDiagPct] = useState(82);
  const [admPrereqs, setAdmPrereqs] = useState(true);
  const [admDocsOk, setAdmDocsOk] = useState(true);
  const [admIsMinor, setAdmIsMinor] = useState(false);
  const [admConsent, setAdmConsent] = useState(false);
  const [admBaseFee, setAdmBaseFee] = useState(125000);
  const [admScholarshipPct, setAdmScholarshipPct] = useState(50);

  // Calculator 3: Rúbricas y Alerta Temprana de Deserción (AX-12-031..060)
  const [rubParticipant, setRubParticipant] = useState('Valentina Morales');
  const [rubPresetName, setRubPresetName] = useState(STAGE12_COMPETENCY_RUBRICS[0].name);
  const [rubScores, setRubScores] = useState<number[]>([84, 88, 80, 82]);
  const [rubAttendance, setRubAttendance] = useState(86);
  const [rubPending, setRubPending] = useState(1);
  const [rubInactiveDays, setRubInactiveDays] = useState(4);
  const [rubSafetyErrors, setRubSafetyErrors] = useState(0);

  // Calculator 4: Elegibilidad de Credencial, Anti-Duplicación & Verificador QR (AX-12-061..070)
  const [certParticipant, setCertParticipant] = useState('Prof. Sofía Méndez');
  const [certCourseCode, setCertCourseCode] = useState('CAP-DT-2026');
  const [certCohortCode, setCertCohortCode] = useState('COH-2026-01');
  const [certAttPct, setCertAttPct] = useState(92);
  const [certAssessPct, setCertAssessPct] = useState(86);
  const [certPracticeOk, setCertPracticeOk] = useState(true);
  const [certRevalidation, setCertRevalidation] = useState(false);
  const [certLookupCode, setCertLookupCode] = useState('CERT-ATHX-CAPDT-20814');

  // Calculator 5: Matriz Obligatoria de Staff y KPIs Centro (AX-12-071..100)
  const [stfRoleTitle, setStfRoleTitle] = useState(STAGE12_MANDATORY_STAFF_MATRIX[0].roleTitle);
  const [stfCompletedCount, setStfCompletedCount] = useState(2);
  const [stfHoursDone, setStfHoursDone] = useState(18);
  const [stfHoursTarget, setStfHoursTarget] = useState(24);
  const [stfEnrolled, setStfEnrolled] = useState(26);
  const [stfCapacity, setStfCapacity] = useState(30);
  const [stfGraduated, setStfGraduated] = useState(22);
  const [stfRevenueARS, setStfRevenueARS] = useState(2650000);
  const [stfCostARS, setStfCostARS] = useState(1180000);
  const [stfSat5, setStfSat5] = useState(4.7);

  const [auditSearch, setAuditSearch] = useState('');

  useEffect(() => {
    setRecords(loadStage12LocalRecords(instId));
    setBridge(loadTrainingOperationalBridge(instId, activeInstitution.name));
    setSedeName(
      instId.includes('club') || instId.includes('sur')
        ? 'Sede Anexo Deportivo Sur'
        : 'Sede Centro Formativo Principal'
    );
  }, [instId, activeInstitution.name]);

  useEffect(() => {
    let active = true;
    const unsub = canSyncStage12ToFirestore()
      ? subscribeStage12RecordsFromFirestore(instId, (remote) => {
          if (!active || remote.length === 0) return;
          setRecords((prev) => {
            const byId = new Map(prev.map((r) => [r.id, r]));
            for (const item of remote) byId.set(item.id, item);
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.updatedAtISO.localeCompare(a.updatedAtISO)
            );
            saveStage12LocalRecords(instId, merged);
            return merged;
          });
        })
      : () => {};

    fetchStage12ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    }).then((serverList) => {
      if (!active || !serverList || serverList.length === 0) return;
      setRecords((prev) => {
        const byId = new Map(prev.map((r) => [r.id, r]));
        for (const item of serverList) byId.set(item.id, item);
        const merged = Array.from(byId.values()).sort((a, b) =>
          b.updatedAtISO.localeCompare(a.updatedAtISO)
        );
        saveStage12LocalRecords(instId, merged);
        return merged;
      });
    });

    return () => {
      active = false;
      unsub();
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  const viewerCtx = useMemo(
    () => ({
      uid: viewerUid,
      institutionId: instId,
      role: effectiveRole,
      ax02Code: viewerAx02Code,
      sedeName,
    }),
    [viewerUid, instId, effectiveRole, viewerAx02Code, sedeName]
  );

  const canCreateOrEditActive = useMemo(
    () => canWriteStage12RecordPure(viewerCtx, activeCap),
    [viewerCtx, activeCap]
  );

  const visibleRecords = useMemo(() => {
    const allowedCats = new Set(scopedCategories.map((c) => c.id));
    const allowedCodes = lockedCapabilityCodes ? new Set(lockedCapabilityCodes) : null;

    return records
      .filter((r) => allowedCats.has(r.categoryId))
      .filter((r) => (!allowedCodes ? true : allowedCodes.has(r.ax12Code)))
      .map((r) => sanitizeStage12RecordForViewerPure(r, viewerCtx))
      .filter((r): r is Stage12Record => Boolean(r))
      .filter((r) => {
        if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.ax12Code.toLowerCase().includes(q) ||
          String(r.payload.programTitle || r.payload.courseTitle || r.payload.sessionTitle || '').toLowerCase().includes(q) ||
          (r.participantName || '').toLowerCase().includes(q) ||
          (r.credentialCode || '').toLowerCase().includes(q) ||
          r.responsibleName.toLowerCase().includes(q) ||
          r.sedeName.toLowerCase().includes(q)
        );
      });
  }, [records, scopedCategories, lockedCapabilityCodes, viewerCtx, filterStatus, searchQuery]);

  const analytics = useMemo(() => computeStage12AnalyticsPure(visibleRecords), [visibleRecords]);

  const inspectedRecord = useMemo(
    () => visibleRecords.find((r) => r.id === inspectedRecordId) || null,
    [visibleRecords, inspectedRecordId]
  );

  // Calculator Memos
  const hrsResult = useMemo(
    () =>
      evaluateProgramHoursMatrixPure({
        courseTitle: hrsCourseTitle,
        presencialHours: hrsPresencial,
        practiceHours: hrsPractice,
        autonomousHours: hrsAutonomous,
        minAttendancePct: hrsMinAtt,
        modulesCount: hrsModules,
        hasSyllabusAndRubric: hrsHasRubric,
      }),
    [hrsCourseTitle, hrsPresencial, hrsPractice, hrsAutonomous, hrsMinAtt, hrsModules, hrsHasRubric]
  );

  const admResult = useMemo(
    () =>
      evaluateAdmissionAndWaitlistPure({
        cohortCode: admCohort,
        maxCapacity: admMaxCap,
        confirmedCount: admConfirmed,
        diagnosticScorePct: admDiagPct,
        prereqsMet: admPrereqs,
        docsVerified: admDocsOk,
        isMinor: admIsMinor,
        guardianConsentVerified: admConsent,
        baseFeeARS: admBaseFee,
        scholarshipPct: admScholarshipPct,
      }),
    [admCohort, admMaxCap, admConfirmed, admDiagPct, admPrereqs, admDocsOk, admIsMinor, admConsent, admBaseFee, admScholarshipPct]
  );

  const rubResult = useMemo(
    () =>
      evaluateCompetencyRubricAndDropoutPure({
        participantName: rubParticipant,
        rubricPresetName: rubPresetName,
        criterionScores: rubScores,
        attendancePct: rubAttendance,
        pendingDeliverables: rubPending,
        daysInactive: rubInactiveDays,
        criticalSafetyErrors: rubSafetyErrors,
      }),
    [rubParticipant, rubPresetName, rubScores, rubAttendance, rubPending, rubInactiveDays, rubSafetyErrors]
  );

  const certResult = useMemo(
    () =>
      evaluateCredentialEligibilityAndVerifyPure({
        institutionId: instId,
        participantName: certParticipant,
        courseCode: certCourseCode,
        cohortCode: certCohortCode,
        attendancePct: certAttPct,
        assessmentScorePct: certAssessPct,
        practiceApproved: certPracticeOk,
        isRevalidation: certRevalidation,
        existingRecords: records,
        lookupCode: certLookupCode,
      }),
    [instId, certParticipant, certCourseCode, certCohortCode, certAttPct, certAssessPct, certPracticeOk, certRevalidation, records, certLookupCode]
  );

  const stfResult = useMemo(
    () =>
      evaluateStaffComplianceAndCenterKpisPure({
        roleTitle: stfRoleTitle,
        completedMandatoryCount: stfCompletedCount,
        annualTrainingHoursDone: stfHoursDone,
        annualTargetHours: stfHoursTarget,
        cohortEnrolled: stfEnrolled,
        cohortCapacity: stfCapacity,
        cohortGraduated: stfGraduated,
        revenueARS: stfRevenueARS,
        costARS: stfCostARS,
        instructorSatisfaction5: stfSat5,
      }),
    [stfRoleTitle, stfCompletedCount, stfHoursDone, stfHoursTarget, stfEnrolled, stfCapacity, stfGraduated, stfRevenueARS, stfCostARS, stfSat5]
  );

  const persistRecord = async (record: Stage12Record, successMsg: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const serverRes = await saveStage12ServerRecord({
        record,
        actorUid: viewerUid,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
      });
      if (!serverRes.ok) {
        setFeedback({ type: 'error', msg: serverRes.error || 'Error validando registro.' });
        return;
      }

      const finalRec = serverRes.record || record;
      setRecords((prev) => {
        const next = [finalRec, ...prev.filter((r) => r.id !== finalRec.id)];
        saveStage12LocalRecords(instId, next);
        return next;
      });
      await upsertStage12RecordToFirestore(instId, finalRec);

      logAudit(
        `Registro ${activeCap.title}`,
        activeCap.hostModuleId,
        `${String(finalRec.payload.programTitle || finalRec.disciplineOrService)} · ${sedeName}`
      );
      addNotification({
        title: `${activeCap.title} guardado`,
        body: successMsg,
        level: finalRec.derivedMetrics?.severity === 'alert' ? 'warning' : 'info',
        moduleId: activeCap.hostModuleId,
      });
      setFeedback({ type: 'ok', msg: successMsg });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'No se pudo guardar el registro.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateOrEditActive) {
      setFeedback({
        type: 'error',
        msg: 'Tu rol actual no tiene permisos de creación/edición para esta capacidad.',
      });
      return;
    }

    const validation = validateStage12DraftPure({
      cap: activeCap,
      payload,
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
      courseCode,
      cohortCode,
      participantName,
    });

    if (!validation.ok) {
      setFeedback({ type: 'error', msg: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const issuedCredentialCode =
      activeCap.code === 'AX-12-061' || activeCap.code === 'AX-12-064' || activeCap.code === 'AX-12-068'
        ? String(payload.credentialCode || certResult.generatedCredentialCode)
        : undefined;

    const record: Stage12Record = {
      id: `${instId}_ax12_${activeCap.number}_${Date.now()}`,
      institutionId: instId,
      ax12Code: activeCap.code,
      categoryId: activeCap.categoryId,
      sedeName: sedeName.trim(),
      disciplineOrService: disciplineOrService.trim(),
      responsibleName: responsibleName.trim(),
      courseCode: courseCode.trim() || undefined,
      cohortCode: cohortCode.trim() || undefined,
      participantName: participantName.trim() || undefined,
      participantDniMasked: maskDniStage12Pure(participantDni) || undefined,
      credentialCode: issuedCredentialCode,
      credentialKind:
        activeCap.code === 'AX-12-061'
          ? 'aprobacion_competencias'
          : activeCap.code === 'AX-12-064'
            ? String(payload.documentKind || '').includes('Aprobación')
              ? 'aprobacion_competencias'
              : 'constancia_asistencia'
            : activeCap.code === 'AX-12-068'
              ? 'microcredencial'
              : 'ninguno',
      credentialStatus: issuedCredentialCode ? 'Vigente' : undefined,
      status: activeCap.workflowStates[0] || 'Borrador',
      privacyTier: activeCap.privacyTier,
      protectionLevel: activeCap.protectionLevel,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
      leadershipApproved: isLeader,
      clinicalSourceValidated: validation.clinicalSourceValidated,
      bibliographicSource:
        typeof payload.bibliographicSource === 'string'
          ? payload.bibliographicSource.trim()
          : undefined,
      approvedByName:
        typeof payload.validatedByLicensedProf === 'string'
          ? payload.validatedByLicensedProf
          : typeof payload.validatedByNutritionist === 'string'
            ? payload.validatedByNutritionist
            : isLeader
              ? viewerName
              : undefined,
      mediaUrl: mediaUrl.trim() || undefined,
      isLocked: false,
      payload: { ...payload },
      derivedMetrics: computeStage12DerivedMetricsPure(activeCap.code, payload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h12_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'ALTA_REGISTRO',
          summary: `${String(payload.programTitle || payload.courseTitle || activeCap.title)}`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    await persistRecord(
      record,
      `${activeCap.title} guardado en ${sedeName} (${record.derivedMetrics?.summaryLabel || 'OK'}).`
    );
    setPayload({});
    setMediaUrl('');
  };

  const handleSaveCalculatorAsRecord = async (
    ax12Code: string,
    calcTitle: string,
    discipline: string,
    calcPayload: Record<string, unknown>,
    opts?: {
      participantLabel?: string;
      cohortLabel?: string;
      courseLabel?: string;
      credentialCode?: string;
      credentialKind?: Stage12Record['credentialKind'];
      isMinor?: boolean;
      guardianVerified?: boolean;
      guardianConsentVerified?: boolean;
    }
  ) => {
    const cap = getStage12Capability(ax12Code);
    if (!cap) return;
    if (!canWriteStage12RecordPure(viewerCtx, cap)) {
      setFeedback({ type: 'error', msg: `Tu rol no tiene permisos para guardar en ${cap.title}.` });
      return;
    }

    const validation = validateStage12DraftPure({
      cap,
      payload: { programTitle: calcTitle, ...calcPayload },
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      sedeName,
      disciplineOrService: discipline,
      responsibleName,
      isMinor: opts?.isMinor,
      guardianVerified: opts?.guardianVerified,
      guardianConsentVerified: opts?.guardianConsentVerified,
      existingRecords: records,
      courseCode: opts?.courseLabel || courseCode,
      cohortCode: opts?.cohortLabel || cohortCode,
      participantName: opts?.participantLabel,
    });
    if (!validation.ok) {
      setFeedback({ type: 'error', msg: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const record: Stage12Record = {
      id: `${instId}_ax12_calc_${cap.number}_${Date.now()}`,
      institutionId: instId,
      ax12Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      disciplineOrService: discipline,
      responsibleName,
      courseCode: opts?.courseLabel || courseCode,
      cohortCode: opts?.cohortLabel || cohortCode,
      participantName: opts?.participantLabel,
      credentialCode: opts?.credentialCode,
      credentialKind: opts?.credentialKind || 'ninguno',
      credentialStatus: opts?.credentialCode ? 'Vigente' : undefined,
      status: cap.workflowStates[1] || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(opts?.isMinor),
      guardianVerified: Boolean(opts?.guardianVerified),
      guardianConsentVerified: Boolean(opts?.guardianConsentVerified),
      leadershipApproved: isLeader,
      clinicalSourceValidated: validation.clinicalSourceValidated,
      isLocked: false,
      payload: { programTitle: calcTitle, ...calcPayload },
      derivedMetrics: computeStage12DerivedMetricsPure(cap.code, calcPayload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h12c_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'CALCULADORA_FORMATIVA',
          summary: `${calcTitle}`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    await persistRecord(record, `${calcTitle} registrado en ${cap.title}.`);
  };

  const handleTransitionStatus = async (rec: Stage12Record, nextStatus: string) => {
    const res = transitionStage12WorkflowPure({
      record: rec,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'Transición denegada.' });
      return;
    }
    await transitionStage12RecordOnServer({
      recordId: rec.id,
      institutionId: instId,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    await persistRecord(res.record, `${getStage12Capability(rec.ax12Code)?.title || 'Registro'} actualizado a "${nextStatus}".`);
  };

  const handleLockRecord = async (rec: Stage12Record) => {
    const res = closeAndLockStage12RecordPure({
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'No se pudo bloquear el registro.' });
      return;
    }
    try {
      await lockStage12RecordOnServer({
        recordId: rec.id,
        institutionId: instId,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
      });
      setRecords((prev) => {
        const next = prev.map((r) => (r.id === rec.id ? res.record! : r));
        saveStage12LocalRecords(instId, next);
        return next;
      });
      await upsertStage12RecordToFirestore(instId, res.record);
      setFeedback({ type: 'ok', msg: `${getStage12Capability(rec.ax12Code)?.title || 'Registro'} cerrado e inmutable.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'No se pudo sincronizar el bloqueo del registro.',
      });
    }
  };

  const handleAppendCorrection = async (rec: Stage12Record) => {
    const res = appendStage12CorrectionPure({
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      reason: amendReason,
      correctionText: amendText,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'Enmienda denegada.' });
      return;
    }
    try {
      await appendStage12CorrectionOnServer({
        recordId: rec.id,
        institutionId: instId,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
        reason: amendReason,
        correctionText: amendText,
      });
      setRecords((prev) => {
        const next = prev.map((r) => (r.id === rec.id ? res.record! : r));
        saveStage12LocalRecords(instId, next);
        return next;
      });
      await upsertStage12RecordToFirestore(instId, res.record);
      setAmendReason('');
      setAmendText('');
      setFeedback({ type: 'ok', msg: 'Enmienda aditiva registrada en historial.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'No se pudo sincronizar la enmienda.',
      });
    }
  };

  const handleDeleteRecord = async (rec: Stage12Record) => {
    if (rec.isLocked || isDerivedViewer) {
      setFeedback({
        type: 'error',
        msg: 'No podés eliminar un registro bloqueado o en modo lectura.',
      });
      return;
    }
    try {
      setRecords((prev) => {
        const next = prev.filter((r) => r.id !== rec.id);
        saveStage12LocalRecords(instId, next);
        return next;
      });
      await deleteStage12RecordOnServer({ recordId: rec.id, institutionId: instId });
      await deleteStage12RecordFromFirestore(instId, rec.id);
      setFeedback({ type: 'ok', msg: `${getStage12Capability(rec.ax12Code)?.title || 'Registro'} eliminado.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'No se pudo eliminar el registro.',
      });
    }
  };

  const parseBatchRows = (): Stage12BatchRowInput[] =>
    batchRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [t, s, d, resp, part, cCode, cohCode] = line.split('|').map((x) => (x || '').trim());
        const rowPayload: Record<string, unknown> = {
          programTitle: t || activeCap.title,
          cohortLabel: cohCode || cohortCode,
          targetCohort: cohCode || cohortCode,
          departmentOrBranch: s || sedeName,
          staffCount: 1,
          assignedStaffCsv: part || 'Staff asignado',
          dueDateISO: '2026-12-30',
        };
        activeCap.fields.forEach((f) => {
          if (f.required && (rowPayload[f.key] === undefined || rowPayload[f.key] === '')) {
            rowPayload[f.key] =
              f.type === 'number'
                ? 1
                : f.type === 'checkbox'
                  ? true
                  : f.options?.[0] || t || f.placeholder || f.label;
          }
        });
        return {
          title: t || activeCap.title,
          sedeName: s || sedeName,
          disciplineOrService: d || disciplineOrService,
          responsibleName: resp || responsibleName,
          participantName: part || undefined,
          courseCode: cCode || courseCode,
          cohortCode: cohCode || cohortCode,
          payload: rowPayload,
        };
      });

  const handlePreviewBatch = () => {
    const rows = parseBatchRows();
    const preview = buildStage12BatchPreviewPure({
      ax12Code: activeCap.code,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      rows,
      existingRecords: records,
    });
    setBatchPreview(preview);
  };

  const handleCommitBatch = async () => {
    if (!batchPreview || batchPreview.validCount === 0) return;
    setBatchLoading(true);
    const rows = parseBatchRows();
    const idempotencyKey = `ax12_batch_${instId}_${activeCap.code}_${rows.length}_${Date.now()}`;
    const serverRes = await executeStage12BulkServer({
      institutionId: instId,
      ax12Code: activeCap.code,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      idempotencyKey,
      rows,
    });

    let createdRecords = serverRes.records;
    if (createdRecords.length === 0) {
      const nowISO = new Date().toISOString();
      createdRecords = batchPreview.validRows.map((vr, i) => ({
        id: `${instId}_batch12_${Date.now()}_${i}`,
        institutionId: instId,
        ax12Code: activeCap.code,
        categoryId: activeCap.categoryId,
        sedeName: String(vr.payload.sedeName || sedeName),
        disciplineOrService: String(vr.payload.disciplineOrService || disciplineOrService),
        responsibleName: String(vr.payload.responsibleName || responsibleName),
        cohortCode: String(vr.payload.cohortLabel || cohortCode),
        participantName: String(vr.payload.participantName || '') || undefined,
        status: activeCap.workflowStates[0] || 'Asignado',
        privacyTier: activeCap.privacyTier,
        protectionLevel: activeCap.protectionLevel,
        isLocked: false,
        payload: vr.payload,
        derivedMetrics: computeStage12DerivedMetricsPure(activeCap.code, vr.payload),
        versionNumber: 1,
        corrections: [],
        accessLogs: [],
        history: [
          {
            id: `hb12_${Date.now()}_${i}`,
            atISO: nowISO,
            actorUid: viewerUid,
            actorName: viewerName,
            actorRole: effectiveRole,
            action: 'CARGA_MASIVA_AX12',
            summary: `Alta masiva (${activeCap.title}) fila #${vr.rowNumber}`,
          },
        ],
        createdByUid: viewerUid,
        createdByName: viewerName,
        createdByRole: effectiveRole,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      }));
    }

    setRecords((prev) => {
      const next = [...createdRecords, ...prev];
      saveStage12LocalRecords(instId, next);
      return next;
    });
    for (const rec of createdRecords) {
      await upsertStage12RecordToFirestore(instId, rec);
    }

    setBatchLoading(false);
    setShowBatchModal(false);
    setBatchPreview(null);
    setFeedback({
      type: 'ok',
      msg: `Lote "${activeCap.title}" procesado: ${createdRecords.length} registros guardados (${batchPreview.invalidCount} omitidos con validación).`,
    });
  };

  const chartData = useMemo(
    () =>
      scopedCategories.map((c) => ({
        name: c.shortTitle,
        registros: analytics.byCategory[c.id] || 0,
      })),
    [scopedCategories, analytics.byCategory]
  );

  const filteredAuditCaps = useMemo(
    () =>
      ATHLONIX_STAGE12_CAPABILITIES.filter((c) => {
        if (!auditSearch.trim()) return true;
        const q = auditSearch.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.hostModuleId.toLowerCase().includes(q) ||
          c.categoryTitle.toLowerCase().includes(q)
        );
      }),
    [auditSearch]
  );

  const cardBg = 'sp-modern-shell text-[var(--sp-text)]';
  const subPanel =
    'bg-[var(--sp-surface-3)] border-[var(--sp-border)] text-[var(--sp-text)]';
  const inputCls =
    'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';

  const tabs: Array<{ id: WorkbenchTabId; label: string; icon: React.ReactNode }> = [
    { id: 'registro', label: 'Operación & Aula', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'diseno_admision', label: 'Horas, Admisión y Becas', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'evaluacion_tutoria', label: 'Rúbricas, Deserción & QR', icon: <QrCode className="w-4 h-4" /> },
    { id: 'interna_centro_lotes', label: 'Staff Obligatorio & Lotes', icon: <Users className="w-4 h-4" /> },
    ...(showAuditMatrix
      ? [{ id: 'auditoria' as const, label: 'Catálogo de Funciones', icon: <ClipboardCheck className="w-4 h-4" /> }]
      : []),
  ];

  return (
    <div className={`p-4 sm:p-5 space-y-4 ${cardBg}`}>
      {/* Header */}
      <div className="sp-modern-header flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
              <GraduationCap className="w-3.5 h-3.5" />
              Capacitación & Certificación
            </span>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              {scopedCapabilities.length} funciones habilitadas · Cero IA paga
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-display font-bold mt-1">{title}</h3>
          <p className="text-xs text-[var(--sp-text-muted)]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportStage12MinimizedCSV({
                institutionName: activeInstitution.name,
                records: visibleRecords,
                viewerUid,
                institutionId: instId,
                viewerRole: effectiveRole,
                viewerAx02Code,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--sp-border)] bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            CSV Minimizado
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage12MinimizedPDF({
                institutionName: activeInstitution.name,
                records: visibleRecords,
                viewerUid,
                institutionId: instId,
                viewerRole: effectiveRole,
                viewerAx02Code,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--sp-border)] bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)]"
          >
            <Download className="w-3.5 h-3.5 text-sky-500" />
            PDF Acta / Centro
          </button>
        </div>
      </div>

      {/* Non-Clinical & Minor Protection Banner */}
      <div className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${subPanel}`}>
        <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>{STAGE12_NON_CLINICAL_BOUNDARY_NOTICE}</p>
          <p className="text-[11px] text-slate-400">
            Institución activa: <strong className="text-slate-200">{activeInstitution.name}</strong> ({instId}) · Rol:{' '}
            <strong className="text-sky-400">{effectiveRole}</strong>
            {isClinical ? ' · Staff Salud Habilitado' : ''} · Puente activo:{' '}
            {bridge.existingCourses.length} cursos base, {bridge.staffMembers.length} legajos RRHH,{' '}
            {bridge.campusEditions.length} campus/clínicas, {bridge.activeEnrollmentsCount} inscripciones.
          </p>
        </div>
      </div>

      {/* KPI Summary Strip */}
      {!compactMode && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`rounded-xl border p-3 ${subPanel}`}>
            <div className="text-[11px] text-slate-400">Registros Visibles</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{analytics.totalRecords}</div>
          </div>
          <div className={`rounded-xl border p-3 ${subPanel}`}>
            <div className="text-[11px] text-slate-400">Credenciales / Actas</div>
            <div className="text-xl font-bold tabular-nums text-emerald-400 mt-0.5">
              {analytics.certificatesCount}
            </div>
          </div>
          <div className={`rounded-xl border p-3 ${subPanel}`}>
            <div className="text-[11px] text-slate-400">Cierres Bloqueados</div>
            <div className="text-xl font-bold tabular-nums text-sky-400 mt-0.5">
              {analytics.lockedCount}
            </div>
          </div>
          <div className={`rounded-xl border p-3 ${subPanel}`}>
            <div className="text-[11px] text-slate-400">Alertas Deserción / Cupo</div>
            <div className="text-xl font-bold tabular-nums text-amber-400 mt-0.5">
              {analytics.activeAlertsCount}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="sp-segmented flex flex-wrap gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              activeTab === t.id
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-[var(--sp-text-muted)] hover:bg-[var(--sp-surface-2)] hover:text-[var(--sp-text)]'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            {feedback.msg}
          </span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB 1: REGISTRO & OPERACIÓN AX-12 */}
      {activeTab === 'registro' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className={`xl:col-span-5 rounded-xl border p-4 space-y-3 ${subPanel}`}>
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold">Selector y Alta Trazable</h4>
              {activeCap.supportsBatch && (
                <button
                  type="button"
                  onClick={() => setShowBatchModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Carga Masiva
                </button>
              )}
            </div>

            {scopedCategories.length > 1 && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">Categoría</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as Ax12CategoryId)}
                  className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
                >
                  {scopedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title.replace(/^\d+\.\d+\s*/, '')}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400">Función / Capacidad</label>
              <select
                value={activeCap.code}
                onChange={(e) => {
                  setSelectedCode(e.target.value);
                  setPayload({});
                }}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
              >
                {categoryCaps.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 pt-0.5">{activeCap.description}</p>
              <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-400 pt-1">
                <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700">
                  Módulo: {activeCap.hostModuleId}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700">
                  Privacidad: {PRIVACY_LABEL[activeCap.privacyTier]}
                </span>
                {activeCap.requiresClinicalSourceValidation && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Exige Fuente y Validador Matriculado
                  </span>
                )}
              </div>
            </div>

            {/* Bridge Quick Prefills */}
            <div className="flex flex-wrap gap-1.5">
              {bridge.existingCourses.slice(0, 2).map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => {
                    setCourseCode(course.certificateCode || course.id.slice(0, 12).toUpperCase());
                    setResponsibleName(course.instructor);
                    setPayload((p) => ({
                      ...p,
                      courseCode: course.certificateCode || course.id,
                      programTitle: course.title,
                    }));
                  }}
                  className="text-[11px] px-2 py-1 rounded border border-slate-700 hover:border-sky-500 text-slate-300"
                >
                  + Curso: {course.title.slice(0, 24)}
                </button>
              ))}
              {bridge.staffMembers.slice(0, 2).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setParticipantName(st.fullName);
                    setPayload((p) => ({ ...p, staffName: st.fullName }));
                  }}
                  className="text-[11px] px-2 py-1 rounded border border-slate-700 hover:border-emerald-500 text-slate-300"
                >
                  + Staff: {st.fullName.split(' ').slice(0, 2).join(' ')}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveRecord} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">Sede / Espacio</label>
                  <input
                    type="text"
                    value={sedeName}
                    onChange={(e) => setSedeName(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Trayecto / Disciplina</label>
                  <input
                    type="text"
                    value={disciplineOrService}
                    onChange={(e) => setDisciplineOrService(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Responsable / Docente</label>
                  <input
                    type="text"
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Curso / Cohorte</label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      placeholder="Curso"
                      className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={cohortCode}
                      onChange={(e) => setCohortCode(e.target.value)}
                      placeholder="Cohorte"
                      className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Participante / Cursante</label>
                  <input
                    type="text"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="Nombre del cursante o staff"
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">DNI (Enmascarado al exportar)</label>
                  <input
                    type="text"
                    value={participantDni}
                    onChange={(e) => setParticipantDni(e.target.value)}
                    placeholder="Opcional"
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
              </div>

              {/* Dynamic Fields */}
              {activeCap.fields.map((f) => (
                <div key={f.key} className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-300">
                    {f.label}
                    {f.required ? ' *' : ''}
                    {f.unit ? ` (${f.unit})` : ''}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      value={String(payload[f.key] ?? '')}
                      onChange={(e) => setPayload((p) => ({ ...p, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    />
                  ) : f.type === 'select' ? (
                    <select
                      value={String(payload[f.key] ?? '')}
                      onChange={(e) => setPayload((p) => ({ ...p, [f.key]: e.target.value }))}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    >
                      <option value="">Seleccionar...</option>
                      {(f.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(payload[f.key])}
                        onChange={(e) => setPayload((p) => ({ ...p, [f.key]: e.target.checked }))}
                      />
                      Confirmar {f.label}
                    </label>
                  ) : (
                    <input
                      type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'time' ? 'time' : 'text'}
                      value={String(payload[f.key] ?? '')}
                      onChange={(e) =>
                        setPayload((p) => ({
                          ...p,
                          [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value,
                        }))
                      }
                      placeholder={f.placeholder}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    />
                  )}
                </div>
              ))}

              {/* Minor Protection & Media HTTPS */}
              <div className="rounded-lg border border-slate-800 p-2.5 space-y-1.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isMinor}
                    onChange={(e) => setIsMinor(e.target.checked)}
                  />
                  Participante o contexto con menores (exige responsable legal + consentimiento)
                </label>
                {isMinor && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-4 pt-1">
                    <label className="flex items-center gap-1.5 text-[11px] text-amber-300">
                      <input
                        type="checkbox"
                        checked={guardianVerified}
                        onChange={(e) => setGuardianVerified(e.target.checked)}
                      />
                      Responsable legal verificado
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] text-amber-300">
                      <input
                        type="checkbox"
                        checked={guardianConsentVerified}
                        onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                      />
                      Consentimiento expreso firmado
                    </label>
                  </div>
                )}
                <input
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="URL segura https:// de material/evidencia (opcional)"
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>

              <button
                type="submit"
                disabled={saving || !canCreateOrEditActive}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {saving
                  ? 'Guardando...'
                  : canCreateOrEditActive
                    ? 'Registrar Capacidad'
                    : 'Solo lectura para este rol'}
              </button>
            </form>
          </div>

          {/* Records Ledger + Chart */}
          <div className="xl:col-span-7 space-y-4">
            {!compactMode && chartData.length > 0 && (
              <div className={`rounded-xl border p-4 ${subPanel}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-sky-400" />
                    Distribución por Categoría Formativa
                  </span>
                  <span className="text-[11px] text-slate-400">{visibleRecords.length} visibles</span>
                </div>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <Tooltip />
                      <Bar dataKey="registros" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className={`rounded-xl border p-4 space-y-3 ${subPanel}`}>
              <div className="flex flex-col sm:flex-row gap-2 justify-between">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por título, participante, credencial, sede..."
                    className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                >
                  <option value="ALL">Todos los estados</option>
                  {Array.from(new Set(records.map((r) => r.status))).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {visibleRecords.map((rec) => {
                  const capMeta = getStage12Capability(rec.ax12Code);
                  return (
                    <div
                      key={rec.id}
                      className={`rounded-xl border p-3 space-y-2 ${
                        rec.derivedMetrics ? SEVERITY_STYLE[rec.derivedMetrics.severity] : 'border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-100">
                              {String(
                                rec.payload.programTitle ||
                                  rec.payload.courseTitle ||
                                  rec.payload.sessionTitle ||
                                  rec.payload.protocolTitle ||
                                  capMeta?.title ||
                                  'Registro Formativo'
                              )}
                            </span>
                            {rec.isLocked && (
                              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-[var(--sp-surface-2)] text-[var(--sp-text)] border border-[var(--sp-border)]">
                                <Lock className="w-3 h-3" /> Inmutable
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--sp-text-muted)] mt-0.5">
                            {rec.sedeName} · {rec.responsibleName}
                            {rec.participantName ? ` · Cursante: ${rec.participantName}` : ''}
                            {rec.cohortCode ? ` · Cohorte: ${rec.cohortCode}` : ''}
                            {rec.credentialCode ? ` · Credencial: ${rec.credentialCode}` : ''}
                          </div>
                          {rec.derivedMetrics?.summaryLabel && (
                            <div className="text-[11px] font-medium mt-1">
                              {rec.derivedMetrics.summaryLabel}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--sp-surface-2)] border border-[var(--sp-border)] text-[var(--sp-text)]">
                            {rec.status}
                          </span>
                          {!rec.isLocked && capMeta && (
                            <select
                              value={rec.status}
                              onChange={(e) => handleTransitionStatus(rec, e.target.value)}
                              className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--sp-surface-2)] border border-[var(--sp-border)] text-[var(--sp-text)]"
                            >
                              {capMeta.workflowStates.map((ws) => (
                                <option key={ws} value={ws}>
                                  {ws}
                                </option>
                              ))}
                            </select>
                          )}
                          {!rec.isLocked && capMeta?.lockable && (isLeader || isStaff) && (
                            <button
                              type="button"
                              onClick={() => handleLockRecord(rec)}
                              title="Cerrar y bloquear"
                              className="p-1 rounded hover:bg-[var(--sp-surface-2)] text-amber-500"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setInspectedRecordId(inspectedRecordId === rec.id ? null : rec.id)
                            }
                            title="Historial y enmiendas"
                            className="p-1 rounded hover:bg-[var(--sp-surface-2)] text-sky-500"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          {!rec.isLocked && !isDerivedViewer && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              title="Eliminar"
                              className="p-1 rounded hover:bg-[var(--sp-surface-2)] text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {inspectedRecord?.id === rec.id && (
                        <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-2 text-[11px]">
                          <div className="font-semibold text-slate-300">
                            Trazabilidad ({rec.history.length} eventos · {rec.corrections.length} enmiendas)
                          </div>
                          <ul className="space-y-1 max-h-28 overflow-y-auto text-slate-400">
                            {rec.history.map((h) => (
                              <li key={h.id}>
                                {h.atISO.slice(0, 16)} · <strong>{h.actorName}</strong> ({h.actorRole}):{' '}
                                {h.summary}
                              </li>
                            ))}
                          </ul>
                          {(isLeader || isStaff) && (
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 pt-1">
                              <input
                                type="text"
                                value={amendReason}
                                onChange={(e) => setAmendReason(e.target.value)}
                                placeholder="Motivo enmienda aditiva"
                                className={`sm:col-span-4 px-2 py-1 rounded border text-[11px] ${inputCls}`}
                              />
                              <input
                                type="text"
                                value={amendText}
                                onChange={(e) => setAmendText(e.target.value)}
                                placeholder="Aclaración o rectificación trazable"
                                className={`sm:col-span-6 px-2 py-1 rounded border text-[11px] ${inputCls}`}
                              />
                              <button
                                type="button"
                                onClick={() => handleAppendCorrection(rec)}
                                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-sky-600 text-white font-semibold"
                              >
                                <Send className="w-3 h-3" /> Enmendar
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MATRIZ HORARIA (AX-12-008) & ADMISIÓN/WAITLIST/BECAS (AX-12-012..020) */}
      {activeTab === 'diseno_admision' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Calculadora 1: Matriz Horaria */}
          <div className={`rounded-xl border p-4 space-y-3 ${subPanel}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Matriz de Horas Presenciales y Autónomas</h4>
              <span className="text-[11px] font-mono text-sky-400">Local sin IA</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="col-span-2">
                <label className="text-[11px] text-slate-400">Programa / Curso</label>
                <input
                  type="text"
                  value={hrsCourseTitle}
                  onChange={(e) => setHrsCourseTitle(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Horas Presenciales / Sincrónicas</label>
                <input
                  type="number"
                  value={hrsPresencial}
                  onChange={(e) => setHrsPresencial(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Horas Práctica Supervisada</label>
                <input
                  type="number"
                  value={hrsPractice}
                  onChange={(e) => setHrsPractice(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Horas Autónomas</label>
                <input
                  type="number"
                  value={hrsAutonomous}
                  onChange={(e) => setHrsAutonomous(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Asistencia Mínima (%)</label>
                <input
                  type="number"
                  value={hrsMinAtt}
                  onChange={(e) => setHrsMinAtt(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Cantidad Módulos</label>
                <input
                  type="number"
                  value={hrsModules}
                  onChange={(e) => setHrsModules(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <label className="flex items-center gap-2 text-xs self-end pb-1.5">
                <input
                  type="checkbox"
                  checked={hrsHasRubric}
                  onChange={(e) => setHrsHasRubric(e.target.checked)}
                />
                Programa y Rúbrica completos
              </label>
            </div>
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs space-y-1">
              <div className="font-bold text-sky-300">
                Carga Total: {hrsResult.totalHours}h ({hrsResult.syncPracticePct}% sinc./práctica · {hrsResult.avgHoursPerModule}h/módulo)
              </div>
              <div>
                Mínimo obligatorio presencial/práctico: {hrsResult.minRequiredAttendanceHours}h ({hrsResult.minAttendancePct}%) · Estado:{' '}
                <strong>{hrsResult.statusLabel}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-12-008',
                  `Matriz Horaria · ${hrsResult.courseTitle}`,
                  'Diseño Curricular',
                  {
                    courseCode: courseCode || 'MATRIZ-HORAS',
                    presencialHours: hrsResult.presencialHours,
                    practiceHours: hrsResult.practiceHours,
                    autonomousHours: hrsResult.autonomousHours,
                    minAttendancePct: hrsResult.minAttendancePct,
                  }
                )
              }
              className="w-full py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white"
            >
              Guardar Matriz Horaria
            </button>
          </div>

          {/* Calculadora 2: Admisión, Cupo y Beca */}
          <div className={`rounded-xl border p-4 space-y-3 ${subPanel}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Admisión, Lista de Espera y Beca</h4>
              <span className="text-[11px] font-mono text-emerald-400">Cupo & Condiciones</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[11px] text-slate-400">Cohorte</label>
                <input
                  type="text"
                  value={admCohort}
                  onChange={(e) => setAdmCohort(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Evaluación Diagnóstica (%)</label>
                <input
                  type="number"
                  value={admDiagPct}
                  onChange={(e) => setAdmDiagPct(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Cupo Máximo</label>
                <input
                  type="number"
                  value={admMaxCap}
                  onChange={(e) => setAdmMaxCap(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Vacantes Confirmadas</label>
                <input
                  type="number"
                  value={admConfirmed}
                  onChange={(e) => setAdmConfirmed(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Arancel Base ARS</label>
                <input
                  type="number"
                  value={admBaseFee}
                  onChange={(e) => setAdmBaseFee(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Beca Aplicada (%)</label>
                <input
                  type="number"
                  value={admScholarshipPct}
                  onChange={(e) => setAdmScholarshipPct(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <label className="flex items-center gap-1.5 text-[11px]">
                <input type="checkbox" checked={admPrereqs} onChange={(e) => setAdmPrereqs(e.target.checked)} />
                Requisitos previos OK
              </label>
              <label className="flex items-center gap-1.5 text-[11px]">
                <input type="checkbox" checked={admDocsOk} onChange={(e) => setAdmDocsOk(e.target.checked)} />
                Documentación verificada
              </label>
              <label className="flex items-center gap-1.5 text-[11px]">
                <input type="checkbox" checked={admIsMinor} onChange={(e) => setAdmIsMinor(e.target.checked)} />
                Postulante menor
              </label>
              {admIsMinor && (
                <label className="flex items-center gap-1.5 text-[11px] text-amber-300">
                  <input type="checkbox" checked={admConsent} onChange={(e) => setAdmConsent(e.target.checked)} />
                  Consentimiento responsable legal
                </label>
              )}
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1">
              <div className="font-bold text-emerald-300">
                Decisión: {admResult.admissionDecision} · {admResult.suggestedCommission}
              </div>
              <div>
                Ocupación: {admResult.occupancyPct}% ({admResult.remainingSeats} cupos libres) · Arancel neto ARS${' '}
                {admResult.finalFeeARS.toLocaleString('es-AR')}
              </div>
              {admResult.blockers.length > 0 && (
                <div className="text-amber-300">Bloqueos/Condiciones: {admResult.blockers.join(' ')}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  admResult.cohortClosedByQuota ? 'AX-12-020' : 'AX-12-016',
                  `Admisión ${admCohort} · ${admResult.admissionDecision}`,
                  'Admisión y Becas',
                  {
                    cohortCode: admCohort,
                    maxCapacity: admMaxCap,
                    confirmedCount: admConfirmed,
                    beneficiaryName: participantName || 'Postulante Cohorte',
                    scholarshipPct: admScholarshipPct,
                    scholarshipReason: 'Evaluación Admisión',
                    continuityCondition: 'Asistencia 80%',
                    closedOnFull: admResult.cohortClosedByQuota,
                    diagnosticScorePct: admDiagPct,
                  },
                  {
                    participantLabel: participantName || 'Postulante Cohorte',
                    cohortLabel: admCohort,
                    isMinor: admIsMinor,
                    guardianVerified: admConsent,
                    guardianConsentVerified: admConsent,
                  }
                )
              }
              className="w-full py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              Registrar Decisión de Admisión
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: RÚBRICAS, DESERCIÓN & CERTIFICACIÓN QR */}
      {activeTab === 'evaluacion_tutoria' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Calculadora 3: Rúbrica & Alerta Deserción */}
          <div className={`rounded-xl border p-4 space-y-3 ${subPanel}`}>
            <h4 className="text-sm font-bold">
              Rúbrica por Competencias y Alerta de Deserción
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[11px] text-slate-400">Cursante</label>
                <input
                  type="text"
                  value={rubParticipant}
                  onChange={(e) => setRubParticipant(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Rúbrica Base</label>
                <select
                  value={rubPresetName}
                  onChange={(e) => setRubPresetName(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                >
                  {STAGE12_COMPETENCY_RUBRICS.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              {rubResult.criteriaBreakdown.map((c, idx) => (
                <div key={c.criterion} className="grid grid-cols-12 gap-2 items-center text-xs">
                  <span className="col-span-8 text-[11px] text-slate-300">
                    {c.criterion} ({c.weightPct}%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={rubScores[idx] ?? 75}
                    onChange={(e) =>
                      setRubScores((prev) => {
                        const copy = [...prev];
                        copy[idx] = Number(e.target.value);
                        return copy;
                      })
                    }
                    className={`col-span-4 px-2 py-1 rounded border text-xs ${inputCls}`}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400">Asistencia %</label>
                <input
                  type="number"
                  value={rubAttendance}
                  onChange={(e) => setRubAttendance(Number(e.target.value))}
                  className={`w-full px-2 py-1 rounded border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Entregas Pend.</label>
                <input
                  type="number"
                  value={rubPending}
                  onChange={(e) => setRubPending(Number(e.target.value))}
                  className={`w-full px-2 py-1 rounded border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Días Inact.</label>
                <input
                  type="number"
                  value={rubInactiveDays}
                  onChange={(e) => setRubInactiveDays(Number(e.target.value))}
                  className={`w-full px-2 py-1 rounded border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Fallas Seg.</label>
                <input
                  type="number"
                  value={rubSafetyErrors}
                  onChange={(e) => setRubSafetyErrors(Number(e.target.value))}
                  className={`w-full px-2 py-1 rounded border text-xs ${inputCls}`}
                />
              </div>
            </div>
            <div
              className={`rounded-lg border p-3 text-xs space-y-1 ${
                rubResult.dropoutRiskTier === 'Alerta Deserción'
                  ? SEVERITY_STYLE.alert
                  : rubResult.passedRubric
                    ? SEVERITY_STYLE.ok
                    : SEVERITY_STYLE.warning
              }`}
            >
              <div className="font-bold">
                Puntaje Rúbrica: {rubResult.totalScorePct}% (mín. {rubResult.minPassingPct}%) ·{' '}
                {rubResult.passedRubric ? 'Competencia Aprobada' : 'Requiere Plan de Recuperación'}
              </div>
              <div>
                Riesgo Deserción: <strong>{rubResult.dropoutRiskTier}</strong>
                {rubResult.triggeredRules.length > 0 ? ` — ${rubResult.triggeredRules.join(' ')}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-12-054',
                  `Seguimiento y Rúbrica · ${rubParticipant}`,
                  'Tutoría y Evaluación',
                  {
                    participantName: rubParticipant,
                    attendancePct: rubAttendance,
                    pendingDeliverables: rubPending,
                    daysInactive: rubInactiveDays,
                    rubricScorePct: rubResult.totalScorePct,
                  },
                  { participantLabel: rubParticipant }
                )
              }
              className="w-full py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white"
            >
              Registrar Evaluación / Alerta
            </button>
          </div>

          {/* Calculadora 4: Certificación, Anti-Duplicación & Verificador QR */}
          <div className={`rounded-xl border p-4 space-y-3 ${subPanel}`}>
            <h4 className="text-sm font-bold flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-400" />
              Certificación, Constancia vs. Aprobación y Verificador
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[11px] text-slate-400">Titular</label>
                <input
                  type="text"
                  value={certParticipant}
                  onChange={(e) => setCertParticipant(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Curso / Cohorte</label>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={certCourseCode}
                    onChange={(e) => setCertCourseCode(e.target.value)}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={certCohortCode}
                    onChange={(e) => setCertCohortCode(e.target.value)}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Asistencia (%)</label>
                <input
                  type="number"
                  value={certAttPct}
                  onChange={(e) => setCertAttPct(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Nota Evaluaciones (%)</label>
                <input
                  type="number"
                  value={certAssessPct}
                  onChange={(e) => setCertAssessPct(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <label className="flex items-center gap-1.5 text-[11px]">
                <input
                  type="checkbox"
                  checked={certPracticeOk}
                  onChange={(e) => setCertPracticeOk(e.target.checked)}
                />
                Práctica evaluada aprobada
              </label>
              <label className="flex items-center gap-1.5 text-[11px]">
                <input
                  type="checkbox"
                  checked={certRevalidation}
                  onChange={(e) => setCertRevalidation(e.target.checked)}
                />
                Es reválida oficial (habilita renovación)
              </label>
            </div>
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs space-y-1">
              <div className="font-bold text-emerald-300">
                Documento habilitado: {certResult.eligibleDocumentType}
              </div>
              <div>
                Código generado: <strong className="font-mono">{certResult.generatedCredentialCode}</strong>
                {certResult.duplicateBlocked ? (
                  <span className="text-rose-300 ml-2">
                    (Bloqueado anti-duplicación: ya posee {certResult.duplicateCode})
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {certResult.eligibleDocumentType !== 'No Elegible (Inasistencia)' && (
                <button
                  type="button"
                  onClick={() =>
                    exportTrainingCredentialPDF({
                      institutionName: activeInstitution.name,
                      participantName: certParticipant,
                      courseTitle: hrsCourseTitle,
                      cohortCode: certCohortCode,
                      credentialCode: certResult.generatedCredentialCode,
                      documentKind: certResult.eligibleDocumentType as
                        | 'Certificado de Aprobación por Competencias'
                        | 'Constancia de Asistencia (Sin Aprobación Evaluativa)',
                      totalHours: hrsResult.totalHours,
                      authorityName: viewerName,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar PDF Oficial
                </button>
              )}
              <button
                type="button"
                disabled={certResult.duplicateBlocked || certResult.eligibleDocumentType === 'No Elegible (Inasistencia)'}
                onClick={() =>
                  handleSaveCalculatorAsRecord(
                    certResult.meetsApproval ? 'AX-12-061' : 'AX-12-064',
                    `${certResult.eligibleDocumentType} · ${certParticipant}`,
                    'Certificación y Acreditación',
                    {
                      participantName: certParticipant,
                      courseTitle: hrsCourseTitle,
                      cohortCode: certCohortCode,
                      totalHours: hrsResult.totalHours,
                      documentKind: certResult.eligibleDocumentType,
                      assessmentPassed: certResult.meetsApproval,
                      attendancePct: certAttPct,
                      isRevalidation: certRevalidation,
                      credentialCode: certResult.generatedCredentialCode,
                    },
                    {
                      participantLabel: certParticipant,
                      cohortLabel: certCohortCode,
                      courseLabel: certCourseCode,
                      credentialCode: certResult.generatedCredentialCode,
                      credentialKind: certResult.meetsApproval
                        ? 'aprobacion_competencias'
                        : 'constancia_asistencia',
                    }
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-50"
              >
                Emitir y Registrar
              </button>
            </div>

            {/* Verificador Público / Interno de Credencial */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <label className="text-[11px] font-semibold text-slate-400">
                Verificador por Código / QR
              </label>
              <input
                type="text"
                value={certLookupCode}
                onChange={(e) => setCertLookupCode(e.target.value)}
                placeholder="Ej: CERT-ATHX-CAPDT-20814"
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${inputCls}`}
              />
              {certResult.verificationResult.found ? (
                <div className="text-xs text-emerald-400">
                  VÁLIDA · Titular: <strong>{certResult.verificationResult.holderName}</strong> · Estado:{' '}
                  {certResult.verificationResult.status} · Cohorte: {certResult.verificationResult.cohortCode}
                </div>
              ) : (
                <div className="text-xs text-amber-400">
                  Sin coincidencia activa en esta institución para el código ingresado.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CAPACITACIÓN INTERNA OBLIGATORIA & CENTRO FORMATIVO */}
      {activeTab === 'interna_centro_lotes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`rounded-xl border p-4 space-y-3 ${subPanel}`}>
            <h4 className="text-sm font-bold">
              Matriz de Capacitación Obligatoria por Rol y KPIs del Centro
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="col-span-2">
                <label className="text-[11px] text-slate-400">Rol Institucional</label>
                <select
                  value={stfRoleTitle}
                  onChange={(e) => setStfRoleTitle(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                >
                  {STAGE12_MANDATORY_STAFF_MATRIX.map((m) => (
                    <option key={m.roleTitle} value={m.roleTitle}>
                      {m.roleTitle} (renueva cada {m.renewalMonths} meses)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Obligatorios Completados</label>
                <input
                  type="number"
                  value={stfCompletedCount}
                  onChange={(e) => setStfCompletedCount(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Horas Anuales Realizadas / Meta</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={stfHoursDone}
                    onChange={(e) => setStfHoursDone(Number(e.target.value))}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={stfHoursTarget}
                    onChange={(e) => setStfHoursTarget(Number(e.target.value))}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Inscriptos / Cupo Cohorte</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={stfEnrolled}
                    onChange={(e) => setStfEnrolled(Number(e.target.value))}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={stfCapacity}
                    onChange={(e) => setStfCapacity(Number(e.target.value))}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Egresados / Satisfacción (1–5)</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={stfGraduated}
                    onChange={(e) => setStfGraduated(Number(e.target.value))}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={stfSat5}
                    onChange={(e) => setStfSat5(Number(e.target.value))}
                    className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Ingresos Cohorte ARS</label>
                <input
                  type="number"
                  value={stfRevenueARS}
                  onChange={(e) => setStfRevenueARS(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Costos Docentes ARS</label>
                <input
                  type="number"
                  value={stfCostARS}
                  onChange={(e) => setStfCostARS(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
            </div>
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs space-y-1">
              <div className="font-bold text-sky-300">
                Cumplimiento Obligatorio: {stfResult.roleCompliancePct}% ({stfResult.statusLabel})
              </div>
              <div>
                Ocupación: {stfResult.occupancyPct}% · Egreso: {stfResult.graduationRatePct}% · Margen neto ARS${' '}
                {stfResult.netMarginARS.toLocaleString('es-AR')}
              </div>
              <div className="text-[11px] text-slate-300">
                Cursos exigidos: {stfResult.mandatoryCourses.join(' · ')}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-12-092',
                  `Tablero Cohorte & Cumplimiento · ${stfRoleTitle}`,
                  'Gestión del Centro Formativo',
                  {
                    cohortCode: cohortCode,
                    enrolledCount: stfEnrolled,
                    capacityCount: stfCapacity,
                    revenueARS: stfRevenueARS,
                    instructorCostARS: stfCostARS,
                    globalCompliancePct: stfResult.roleCompliancePct,
                  }
                )
              }
              className="w-full py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white"
            >
              Guardar Balance de Cohorte y Cumplimiento
            </button>
          </div>

          {/* Asignación Masiva y Resumen Calculadores */}
          <div className={`rounded-xl border p-4 space-y-3 ${subPanel}`}>
            <h4 className="text-sm font-bold">Asignación Masiva por Lotes e Idempotencia</h4>
            <p className="text-xs text-slate-400">
              Ejecutá previsualización de filas antes de confirmar la inscripción masiva de staff interno o participantes en cursos de capacitación.
            </p>
            <textarea
              rows={5}
              value={batchRaw}
              onChange={(e) => setBatchRaw(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border text-xs font-mono ${inputCls}`}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-sky-500/40 text-sky-400 hover:bg-sky-500/10"
              >
                Previsualizar Lote (Dry-Run)
              </button>
              <button
                type="button"
                disabled={!batchPreview || batchPreview.validCount === 0 || batchLoading}
                onClick={handleCommitBatch}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
              >
                {batchLoading ? 'Procesando...' : 'Confirmar Lote Idempotente'}
              </button>
            </div>
            {batchPreview && (
              <div className="rounded-lg border border-slate-700 p-3 text-xs space-y-1">
                <div>
                  Filas analizadas: {batchPreview.totalRows} · Válidas:{' '}
                  <strong className="text-emerald-400">{batchPreview.validCount}</strong> · Con error:{' '}
                  <strong className="text-rose-400">{batchPreview.invalidCount}</strong>
                </div>
                {batchPreview.invalidRows.map((err) => (
                  <div key={err.rowNumber} className="text-rose-400 text-[11px]">
                    Fila #{err.rowNumber}: {err.errors.join(' ')}
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-slate-400">{STAGE12_LOCAL_ANALYTICS_NOTICE}</p>
          </div>
        </div>
      )}

      {/* TAB 5: CATÁLOGO DE FUNCIONES */}
      {activeTab === 'auditoria' && showAuditMatrix && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs text-slate-300">
              {filteredAuditCaps.length} funciones disponibles en el catálogo formativo
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filtrar funciones..."
                className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
              />
            </div>
          </div>

          <div className="max-h-[460px] overflow-y-auto rounded-xl border border-[var(--sp-border)]">
            <table className="sp-modern-table w-full text-left text-xs">
              <thead className="sticky top-0">
                <tr>
                  <th className="p-2.5">Categoría</th>
                  <th className="p-2.5">Función</th>
                  <th className="p-2.5">Módulo Host</th>
                  <th className="p-2.5">Descripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-border)]">
                {filteredAuditCaps.map((c) => (
                  <tr key={c.code} className="hover:bg-[var(--sp-surface-3)]">
                    <td className="p-2 text-[var(--sp-text-muted)] whitespace-nowrap">{c.categoryTitle.replace(/^\d+\.\d+\s*/, '')}</td>
                    <td className="p-2 font-medium">{c.title}</td>
                    <td className="p-2 font-mono text-[11px] text-[var(--sp-text)]">{c.hostModuleId}</td>
                    <td className="p-2 text-[11px] text-[var(--sp-text-muted)]">{c.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Batch Modal when triggered from Tab 1 */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`max-w-2xl w-full rounded-2xl border p-5 space-y-3 ${cardBg}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-sky-400" />
                Carga Masiva Validada · {activeCap.title}
              </h4>
              <button type="button" onClick={() => setShowBatchModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Formato por línea: Título | Sede | Disciplina | Responsable | Participante | Curso | Cohorte
            </p>
            <textarea
              rows={5}
              value={batchRaw}
              onChange={(e) => setBatchRaw(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border text-xs font-mono ${inputCls}`}
            />
            {batchPreview && (
              <div className="rounded-lg border border-slate-700 p-3 text-xs space-y-1">
                <div>
                  Válidas: <strong className="text-emerald-400">{batchPreview.validCount}</strong> · Inválidas:{' '}
                  <strong className="text-rose-400">{batchPreview.invalidCount}</strong>
                </div>
                {batchPreview.invalidRows.map((er) => (
                  <div key={er.rowNumber} className="text-rose-400 text-[11px]">
                    Fila {er.rowNumber}: {er.errors.join(' ')}
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-700"
              >
                Previsualizar
              </button>
              <button
                type="button"
                disabled={!batchPreview || batchPreview.validCount === 0 || batchLoading}
                onClick={handleCommitBatch}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white disabled:opacity-50"
              >
                Confirmar Lote
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
