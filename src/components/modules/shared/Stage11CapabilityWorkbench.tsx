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
  Scale,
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
  ATHLONIX_STAGE11_CAPABILITIES,
  ATHLONIX_STAGE11_CATEGORIES,
  Ax11CapabilityProfile,
  Ax11CategoryId,
  STAGE11_CURRICULAR_LEVELS,
  STAGE11_INCLUSION_DUA_STRATEGIES,
  STAGE11_LOCAL_ANALYTICS_NOTICE,
  STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE11_RUBRIC_PRESETS,
  STAGE11_TERTIARY_CORRELATIVITY_PRESETS,
  getStage11Capability,
} from '../../../data/athlonixStage11Catalog';
import {
  appendStage11CorrectionOnServer,
  appendStage11CorrectionPure,
  buildStage11BatchPreviewPure,
  canSyncStage11ToFirestore,
  canWriteStage11RecordPure,
  closeAndLockStage11RecordPure,
  computeStage11AnalyticsPure,
  computeStage11DerivedMetricsPure,
  deleteStage11RecordFromFirestore,
  deleteStage11RecordOnServer,
  evaluateAcademicDirectorAlertsPure,
  evaluateCurricularComparatorPure,
  evaluateRubricAndTrajectoryPure,
  evaluateStage11AccessPure,
  evaluateStudentSupportAndInclusionPure,
  evaluateTertiaryCorrelativityAndCreditsPure,
  executeStage11BulkServer,
  exportAcademicDescriptiveTrajectoryPDF,
  exportStage11MinimizedCSV,
  exportStage11MinimizedPDF,
  fetchStage11ServerRecords,
  isDerivedViewerStage11Pure,
  isEducationStaffStage11Pure,
  isLeadershipStage11Pure,
  isOrientationOrSafeguardingStage11Pure,
  loadAcademicOperationalBridge,
  loadStage11LocalRecords,
  lockStage11RecordOnServer,
  maskDniStage11Pure,
  sanitizeStage11RecordForViewerPure,
  saveStage11LocalRecords,
  saveStage11ServerRecord,
  subscribeStage11RecordsFromFirestore,
  transitionStage11RecordOnServer,
  transitionStage11WorkflowPure,
  upsertStage11RecordToFirestore,
  validateStage11DraftPure,
  type Stage11BatchPreviewResult,
  type Stage11BatchRowInput,
  type Stage11OperationalBridgeSnapshot,
  type Stage11Record,
} from '../../../lib/athlonixStage11Service';

export interface Stage11CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax11CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId =
  | 'registro'
  | 'pedagogia_evaluacion'
  | 'apoyo_inclusion_superior'
  | 'direccion_lotes'
  | 'auditoria';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-400',
};

const PRIVACY_LABEL: Record<string, string> = {
  academic_student_shared: 'Compartido Académico',
  teacher_pedagogical_notes: 'Docente Interno',
  family_guardian_scoped: 'Familia / Tutor Verificado',
  orientation_inclusion_restricted: 'Reservado EOE / Inclusión',
  academic_leadership_private: 'Dirección Académica Privado',
};

export const Stage11CapabilityWorkbench: React.FC<Stage11CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Educación Formal, Terciario, Docencia, Familias, Convivencia e Inclusión',
  subtitle = 'Suite pedagógica y académica determinística (cero IA paga) integrada con personas, sede, familias, planificación, asistencia, evaluaciones, eventos y analítica directiva.',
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

  const isDerivedViewer = isDerivedViewerStage11Pure(viewerAx02Code);
  const isLeader = isLeadershipStage11Pure(effectiveRole, viewerAx02Code);
  const isEduStaff = isEducationStaffStage11Pure(effectiveRole, viewerAx02Code);
  const isOrientation = isOrientationOrSafeguardingStage11Pure(effectiveRole, viewerAx02Code);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE11_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE11_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE11_CAPABILITIES;
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      list = list.filter((c) => defaultCategoryIds.includes(c.categoryId));
    }
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      list = list.filter((c) => lockedCapabilityCodes.includes(c.code));
    }
    return list;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax11CategoryId>(
    scopedCategories[0]?.id || '11.1'
  );

  const categoryCaps = useMemo(() => {
    const filtered = scopedCapabilities.filter((c) => c.categoryId === selectedCategory);
    return filtered.length > 0 ? filtered : scopedCapabilities;
  }, [scopedCapabilities, selectedCategory]);

  const [selectedCode, setSelectedCode] = useState<string>(
    categoryCaps[0]?.code || 'AX-11-001'
  );
  const activeCap: Ax11CapabilityProfile = useMemo(
    () =>
      getStage11Capability(selectedCode) ||
      categoryCaps[0] ||
      ATHLONIX_STAGE11_CAPABILITIES[0],
    [selectedCode, categoryCaps]
  );

  useEffect(() => {
    if (!categoryCaps.some((c) => c.code === selectedCode) && categoryCaps[0]) {
      setSelectedCode(categoryCaps[0].code);
    }
  }, [categoryCaps, selectedCode]);

  const [records, setRecords] = useState<Stage11Record[]>(() =>
    loadStage11LocalRecords(instId)
  );
  const [bridge, setBridge] = useState<Stage11OperationalBridgeSnapshot>(() =>
    loadAcademicOperationalBridge(instId, activeInstitution.name)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; msg: string } | null>(
    null
  );

  // Adaptive Form State
  const [sedeName, setSedeName] = useState(
    instId.includes('terciario') ? 'Sede Campus Terciario' : 'Sede Colegio Central'
  );
  const [disciplineOrService, setDisciplineOrService] = useState(
    `${STAGE11_CURRICULAR_LEVELS[2]} · ${activeCap.categoryTitle}`
  );
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentDni, setStudentDni] = useState('');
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
    '3° Año A Matemática | Sede Colegio Central | Nivel Secundario · Matemática | Prof. Elena Ríos | Sofía Valenzuela\nPEF-201 Didáctica I | Sede Campus Terciario | Instituto Terciario | Prof. Martín Vega | Lucas Pereyra'
  );
  const [batchPreview, setBatchPreview] = useState<Stage11BatchPreviewResult | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  // Calculator 1: Comparador Curricular Previsto vs Dictado
  const [cmpSubject, setCmpSubject] = useState('Matemática · 3° Año A');
  const [cmpPlannedClasses, setCmpPlannedClasses] = useState(24);
  const [cmpTaughtClasses, setCmpTaughtClasses] = useState(20);
  const [cmpPlannedTopics, setCmpPlannedTopics] = useState(10);
  const [cmpTaughtTopics, setCmpTaughtTopics] = useState(8);
  const [cmpRecoveryWeeks, setCmpRecoveryWeeks] = useState(2);
  const [cmpCause, setCmpCause] = useState('Intensificación de saberes previos y jornadas institucionales');

  // Calculator 2: Rúbricas e Informe Descriptivo
  const [rubStudent, setRubStudent] = useState('Sofía Valenzuela');
  const [rubPresetName, setRubPresetName] = useState(STAGE11_RUBRIC_PRESETS[0].name);
  const [rubScores, setRubScores] = useState<number[]>([86, 84, 80, 88]);
  const [rubPrevAvg, setRubPrevAvg] = useState(78);
  const [rubAttendance, setRubAttendance] = useState(94);
  const [rubPeriodLabel, setRubPeriodLabel] = useState('2° Trimestre 2026');

  // Calculator 3: Acompañamiento e Inclusión DUA
  const [supStudent, setSupStudent] = useState('Tomás Benítez');
  const [supAttendance, setSupAttendance] = useState(82);
  const [supMissing, setSupMissing] = useState(2);
  const [supDuaAxes, setSupDuaAxes] = useState<string[]>(['Presentación', 'Evaluación']);
  const [supIsMinor, setSupIsMinor] = useState(true);
  const [supConsent, setSupConsent] = useState(true);

  // Calculator 4: Correlatividades y Créditos Terciarios
  const [terTargetCode, setTerTargetCode] = useState(
    STAGE11_TERTIARY_CORRELATIVITY_PRESETS[4].subjectCode
  );
  const [terRegularCsv, setTerRegularCsv] = useState('PEF-101, PEF-102, PEF-201');
  const [terApprovedCsv, setTerApprovedCsv] = useState('PEF-101, PEF-102');
  const [terCareerCredits, setTerCareerCredits] = useState(64);
  const [terPractDone, setTerPractDone] = useState(48);
  const [terPractReq, setTerPractReq] = useState(80);

  // Calculator 5: Alertas Tempranas Directivas
  const [dirScope, setDirScope] = useState('3° Año B · Turno Mañana');
  const [dirAttendance, setDirAttendance] = useState(73);
  const [dirCoverage, setDirCoverage] = useState(68);
  const [dirPendingTopics, setDirPendingTopics] = useState(4);
  const [dirFeedbackDelay, setDirFeedbackDelay] = useState(15);
  const [dirEnrolled, setDirEnrolled] = useState(120);
  const [dirRetained, setDirRetained] = useState(112);
  const [dirPromoted, setDirPromoted] = useState(104);

  const [auditSearch, setAuditSearch] = useState('');

  // Load local + bridge when institution switches
  useEffect(() => {
    setRecords(loadStage11LocalRecords(instId));
    setBridge(loadAcademicOperationalBridge(instId, activeInstitution.name));
    setSedeName(instId.includes('terciario') ? 'Sede Campus Terciario' : 'Sede Colegio Central');
  }, [instId, activeInstitution.name]);

  // Subscribe Firestore + fetch Express server records
  useEffect(() => {
    let active = true;
    const unsub = canSyncStage11ToFirestore()
      ? subscribeStage11RecordsFromFirestore(instId, (remote) => {
          if (!active || remote.length === 0) return;
          setRecords((prev) => {
            const byId = new Map(prev.map((r) => [r.id, r]));
            for (const item of remote) byId.set(item.id, item);
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.updatedAtISO.localeCompare(a.updatedAtISO)
            );
            saveStage11LocalRecords(instId, merged);
            return merged;
          });
        })
      : () => {};

    fetchStage11ServerRecords({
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
        saveStage11LocalRecords(instId, merged);
        return merged;
      });
    });

    return () => {
      active = false;
      unsub();
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  useEffect(() => {
    setDisciplineOrService(activeCap.categoryTitle);
  }, [activeCap.categoryTitle]);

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
    () => canWriteStage11RecordPure(viewerCtx, activeCap),
    [viewerCtx, activeCap]
  );

  const visibleRecords = useMemo(() => {
    const allowedCats = new Set(scopedCategories.map((c) => c.id));
    const allowedCodes = lockedCapabilityCodes ? new Set(lockedCapabilityCodes) : null;

    return records
      .filter((r) => allowedCats.has(r.categoryId))
      .filter((r) => (!allowedCodes ? true : allowedCodes.has(r.ax11Code)))
      .map((r) => sanitizeStage11RecordForViewerPure(r, viewerCtx))
      .filter((r): r is Stage11Record => Boolean(r))
      .filter((r) => {
        if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.ax11Code.toLowerCase().includes(q) ||
          String(r.payload.title || r.payload.topicTitle || r.payload.ppiScope || '').toLowerCase().includes(q) ||
          (r.studentName || '').toLowerCase().includes(q) ||
          r.responsibleName.toLowerCase().includes(q) ||
          r.sedeName.toLowerCase().includes(q)
        );
      });
  }, [records, scopedCategories, lockedCapabilityCodes, viewerCtx, filterStatus, searchQuery]);

  const analytics = useMemo(() => computeStage11AnalyticsPure(visibleRecords), [visibleRecords]);

  const inspectedRecord = useMemo(
    () => visibleRecords.find((r) => r.id === inspectedRecordId) || null,
    [visibleRecords, inspectedRecordId]
  );

  const studentChoices = useMemo(() => {
    const out: Array<{ id: string; name: string; minor: boolean; guardianName: string }> = [];
    bridge.families.forEach((fam) => {
      (fam.dependents || []).forEach((st) => {
        out.push({
          id: st.id,
          name: st.fullName,
          minor: Number(st.age ?? 15) < 18,
          guardianName: fam.tutorName || 'Tutor verificado',
        });
      });
    });
    return out;
  }, [bridge.families]);

  // Derived Calculator Memos
  const cmpResult = useMemo(
    () =>
      evaluateCurricularComparatorPure({
        subjectLabel: cmpSubject,
        plannedClasses: cmpPlannedClasses,
        taughtClasses: cmpTaughtClasses,
        plannedTopics: cmpPlannedTopics,
        taughtTopics: cmpTaughtTopics,
        recoveryWeeksAvailable: cmpRecoveryWeeks,
        deviationCause: cmpCause,
      }),
    [cmpSubject, cmpPlannedClasses, cmpTaughtClasses, cmpPlannedTopics, cmpTaughtTopics, cmpRecoveryWeeks, cmpCause]
  );

  const rubResult = useMemo(
    () =>
      evaluateRubricAndTrajectoryPure({
        studentName: rubStudent,
        presetName: rubPresetName,
        criterionScores: rubScores,
        previousPeriodAvgPct: rubPrevAvg,
        attendancePct: rubAttendance,
      }),
    [rubStudent, rubPresetName, rubScores, rubPrevAvg, rubAttendance]
  );

  const supResult = useMemo(
    () =>
      evaluateStudentSupportAndInclusionPure({
        studentName: supStudent,
        attendancePct: supAttendance,
        missingAssignments: supMissing,
        duaAxesSelected: supDuaAxes,
        guardianConsentVerified: supConsent,
        isMinor: supIsMinor,
      }),
    [supStudent, supAttendance, supMissing, supDuaAxes, supConsent, supIsMinor]
  );

  const terResult = useMemo(
    () =>
      evaluateTertiaryCorrelativityAndCreditsPure({
        targetSubjectCode: terTargetCode,
        regularSubjects: terRegularCsv.split(','),
        approvedSubjects: terApprovedCsv.split(','),
        requiredCareerCredits: terCareerCredits,
        practicumHoursDone: terPractDone,
        practicumHoursRequired: terPractReq,
      }),
    [terTargetCode, terRegularCsv, terApprovedCsv, terCareerCredits, terPractDone, terPractReq]
  );

  const dirResult = useMemo(
    () =>
      evaluateAcademicDirectorAlertsPure({
        scopeLabel: dirScope,
        attendanceAvgPct: dirAttendance,
        curricularCoveragePct: dirCoverage,
        pendingTopicsCount: dirPendingTopics,
        daysSinceLastFeedback: dirFeedbackDelay,
        enrolledCount: dirEnrolled,
        retainedCount: dirRetained,
        promotedCount: dirPromoted,
      }),
    [dirScope, dirAttendance, dirCoverage, dirPendingTopics, dirFeedbackDelay, dirEnrolled, dirRetained, dirPromoted]
  );

  const persistRecord = async (record: Stage11Record, successMsg: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const serverRes = await saveStage11ServerRecord({
        record,
        actorUid: viewerUid,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
      });
      if (!serverRes.ok) {
        setFeedback({ type: 'error', msg: serverRes.error || 'Error validando el registro.' });
        return;
      }

      const finalRec = serverRes.record || record;
      setRecords((prev) => {
        const next = [finalRec, ...prev.filter((r) => r.id !== finalRec.id)];
        saveStage11LocalRecords(instId, next);
        return next;
      });
      await upsertStage11RecordToFirestore(instId, finalRec);

      logAudit(
        'Registro Académico',
        activeCap.hostModuleId,
        `${String(finalRec.payload.title || finalRec.disciplineOrService)} · ${sedeName}`
      );
      addNotification({
        title: 'Registro guardado',
        body: successMsg,
        level: finalRec.orientationReferralRequired ? 'warning' : 'info',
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
        msg: 'Tu rol actual no tiene permisos de creación/edición para esta función.',
      });
      return;
    }

    const validation = validateStage11DraftPure({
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
    });

    if (!validation.ok) {
      setFeedback({ type: 'error', msg: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const record: Stage11Record = {
      id: `${instId}_ax11_${activeCap.number}_${Date.now()}`,
      institutionId: instId,
      ax11Code: activeCap.code,
      categoryId: activeCap.categoryId,
      sedeName: sedeName.trim(),
      disciplineOrService: disciplineOrService.trim(),
      responsibleName: responsibleName.trim(),
      studentId: studentId || undefined,
      studentName: studentName.trim() || undefined,
      studentDniMasked: maskDniStage11Pure(studentDni),
      status: activeCap.workflowStates[0] || 'Borrador',
      privacyTier: activeCap.privacyTier,
      protectionLevel: activeCap.protectionLevel,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
      leadershipApproved: false,
      orientationReferralRequired: validation.orientationReferralTriggered,
      orientationReferralTarget: validation.orientationReferralTriggered
        ? 'Equipo de Orientación Escolar / Tutoría'
        : undefined,
      mediaUrl: mediaUrl.trim() || undefined,
      isLocked: false,
      payload: { ...payload },
      derivedMetrics: computeStage11DerivedMetricsPure(activeCap.code, payload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h11_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'ALTA_REGISTRO',
          summary: `${String(payload.title || payload.topicTitle || activeCap.title)}`,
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
      `${activeCap.title} registrado en ${sedeName} (${record.derivedMetrics?.summaryLabel || 'OK'}).`
    );
    setPayload({});
    setMediaUrl('');
  };

  const handleSaveCalculatorAsRecord = async (
    ax11Code: string,
    calcTitle: string,
    discipline: string,
    calcPayload: Record<string, unknown>,
    opts?: {
      studentLabel?: string;
      isMinor?: boolean;
      guardianVerified?: boolean;
      guardianConsentVerified?: boolean;
    }
  ) => {
    const cap = getStage11Capability(ax11Code);
    if (!cap) return;
    if (!canWriteStage11RecordPure(viewerCtx, cap)) {
      setFeedback({ type: 'error', msg: `Tu rol no puede registrar ${cap.title}.` });
      return;
    }
    if (opts?.isMinor && cap.requiresMinorConsentCheck && (!opts.guardianVerified || !opts.guardianConsentVerified)) {
      setFeedback({
        type: 'error',
        msg: `Para menores en ${cap.title} debe verificarse responsable legal y consentimiento.`,
      });
      return;
    }

    const nowISO = new Date().toISOString();
    const record: Stage11Record = {
      id: `${instId}_ax11_calc_${cap.number}_${Date.now()}`,
      institutionId: instId,
      ax11Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      disciplineOrService: discipline,
      responsibleName,
      studentName: opts?.studentLabel,
      status: cap.workflowStates.includes('Aprobado') && isLeader
        ? 'Aprobado'
        : cap.workflowStates[1] || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(opts?.isMinor),
      guardianVerified: Boolean(opts?.guardianVerified),
      guardianConsentVerified: Boolean(opts?.guardianConsentVerified),
      leadershipApproved: isLeader,
      orientationReferralRequired: Boolean(calcPayload.needsOrientationReview),
      isLocked: false,
      payload: { title: calcTitle, ...calcPayload },
      derivedMetrics: computeStage11DerivedMetricsPure(cap.code, calcPayload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h11c_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'CALCULADORA_PEDAGOGICA',
          summary: `${calcTitle}`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    await persistRecord(record, `${calcTitle} guardado.`);
  };

  const handleTransitionStatus = async (rec: Stage11Record, nextStatus: string) => {
    const res = transitionStage11WorkflowPure({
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
    await transitionStage11RecordOnServer({
      recordId: rec.id,
      institutionId: instId,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    await persistRecord(res.record, `Registro actualizado a estado "${nextStatus}".`);
  };

  const handleLockRecord = async (rec: Stage11Record) => {
    const res = closeAndLockStage11RecordPure({
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'No se pudo cerrar y bloquear.' });
      return;
    }
    await lockStage11RecordOnServer({
      recordId: rec.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    setRecords((prev) => {
      const next = prev.map((r) => (r.id === rec.id ? res.record! : r));
      saveStage11LocalRecords(instId, next);
      return next;
    });
    await upsertStage11RecordToFirestore(instId, res.record);
    setFeedback({ type: 'ok', msg: 'Registro cerrado e inmutable.' });
  };

  const handleAppendCorrection = async (rec: Stage11Record) => {
    const res = appendStage11CorrectionPure({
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
    await appendStage11CorrectionOnServer({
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
      saveStage11LocalRecords(instId, next);
      return next;
    });
    await upsertStage11RecordToFirestore(instId, res.record);
    setAmendReason('');
    setAmendText('');
    setFeedback({ type: 'ok', msg: 'Enmienda aditiva registrada en el historial.' });
  };

  const handleDeleteRecord = async (rec: Stage11Record) => {
    if (rec.isLocked || isDerivedViewer) {
      setFeedback({ type: 'error', msg: 'No podés eliminar un registro bloqueado o en modo lectura.' });
      return;
    }
    setRecords((prev) => {
      const next = prev.filter((r) => r.id !== rec.id);
      saveStage11LocalRecords(instId, next);
      return next;
    });
    await deleteStage11RecordOnServer({ recordId: rec.id, institutionId: instId });
    await deleteStage11RecordFromFirestore(instId, rec.id);
    setFeedback({ type: 'ok', msg: 'Registro eliminado.' });
  };

  const parseBatchRows = (): Stage11BatchRowInput[] =>
    batchRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [t, s, d, resp, stud, ...extraTokens] = line.split('|').map((x) => (x || '').trim());
        const rowPayload: Record<string, unknown> = {
          title: t || activeCap.title,
        };
        extraTokens.forEach((tok) => {
          const eqIdx = tok.indexOf('=');
          if (eqIdx > 0) {
            const k = tok.slice(0, eqIdx).trim();
            const v = tok.slice(eqIdx + 1).trim();
            if (k) rowPayload[k] = v;
          }
        });
        activeCap.fields.forEach((f) => {
          if (!f.required) return;
          const existing = rowPayload[f.key];
          if (existing !== undefined && existing !== '') return;
          if (payload[f.key] !== undefined && payload[f.key] !== '') {
            rowPayload[f.key] = payload[f.key];
          } else if (f.type === 'select' && f.options && f.options.length > 0) {
            rowPayload[f.key] = f.options[0];
          } else if (f.type === 'number') {
            rowPayload[f.key] = 20;
          } else if (f.type === 'date') {
            rowPayload[f.key] = new Date().toISOString().slice(0, 10);
          } else if (f.type === 'time') {
            rowPayload[f.key] = '08:30';
          } else if (f.type === 'checkbox') {
            rowPayload[f.key] = true;
          } else {
            rowPayload[f.key] = t || d || s || activeCap.title;
          }
        });
        return {
          title: t || activeCap.title,
          sedeName: s || sedeName,
          disciplineOrService: d || disciplineOrService,
          responsibleName: resp || responsibleName,
          studentName: stud || undefined,
          payload: rowPayload,
        };
      });

  const handleBatchDryRun = () => {
    const rows = parseBatchRows();
    const preview = buildStage11BatchPreviewPure({
      ax11Code: activeCap.code,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      rows,
    });
    setBatchPreview(preview);
  };

  const handleBatchCommit = async () => {
    const rows = parseBatchRows();
    setBatchLoading(true);
    try {
      const idemKey = `ax11_${instId}_${activeCap.code}_${rows.length}_${rows[0]?.title || ''}`;
      const res = await executeStage11BulkServer({
        institutionId: instId,
        ax11Code: activeCap.code,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
        idempotencyKey: idemKey,
        rows,
      });

      const createdRecords: Stage11Record[] =
        res.records && res.records.length > 0
          ? res.records
          : (batchPreview?.validRows || []).map((vr, idx) => ({
              id: `${instId}_ax11_batch_${Date.now()}_${idx}`,
              institutionId: instId,
              ax11Code: activeCap.code,
              categoryId: activeCap.categoryId,
              sedeName,
              disciplineOrService,
              responsibleName,
              status: activeCap.workflowStates[0],
              privacyTier: activeCap.privacyTier,
              protectionLevel: activeCap.protectionLevel,
              isLocked: false,
              payload: vr.payload,
              derivedMetrics: computeStage11DerivedMetricsPure(activeCap.code, vr.payload),
              versionNumber: 1,
              corrections: [],
              accessLogs: [],
              history: [
                {
                  id: `hb11_${Date.now()}_${idx}`,
                  atISO: new Date().toISOString(),
                  actorUid: viewerUid,
                  actorName: viewerName,
                  actorRole: effectiveRole,
                  action: 'LOTE_MASIVO',
                  summary: vr.title,
                },
              ],
              createdByUid: viewerUid,
              createdByName: viewerName,
              createdByRole: effectiveRole,
              createdAtISO: new Date().toISOString(),
              updatedAtISO: new Date().toISOString(),
            }));

      if (createdRecords.length > 0) {
        setRecords((prev) => {
          const next = [...createdRecords, ...prev];
          saveStage11LocalRecords(instId, next);
          return next;
        });
        for (const cr of createdRecords) {
          await upsertStage11RecordToFirestore(instId, cr);
        }
      }

      setFeedback({
        type: 'ok',
        msg: `Lote procesado: ${createdRecords.length} registro(s) confirmados (${
          res.skippedDuplicate ? 'idempotencia aplicada' : 'nuevos'
        }).`,
      });
      setShowBatchModal(false);
      setBatchPreview(null);
    } finally {
      setBatchLoading(false);
    }
  };

  const filteredAuditList = useMemo(() => {
    return scopedCapabilities.filter((c) => {
      if (!auditSearch.trim()) return true;
      const q = auditSearch.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.hostModuleId.toLowerCase().includes(q)
      );
    });
  }, [scopedCapabilities, auditSearch]);

  const cardSurface = 'sp-modern-shell text-[var(--sp-text)]';
  const subSurface = 'bg-[var(--sp-surface-3)] border-[var(--sp-border)]';
  const inputSurface = 'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';
  const mutedText = 'text-[var(--sp-text-muted)]';

  return (
    <section
      className={`p-4 sm:p-5 space-y-5 transition-colors ${cardSurface}`}
    >
      {/* Header + Minimized Export Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#C83246]/15 border border-[#C83246]/30 px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#C83246] uppercase">
              <GraduationCap className="w-3.5 h-3.5" />
              Educación & Trayectoria Escolar
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              Cero IA paga · Reglas locales auditables
            </span>
            {isDerivedViewer && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-400">
                Acceso restringido (Solo Lectura)
              </span>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-black tracking-tight">{title}</h3>
          <p className={`text-xs sm:text-sm max-w-4xl ${mutedText}`}>{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              exportStage11MinimizedCSV({
                institutionName: activeInstitution.name,
                records: visibleRecords,
                viewerUid,
                institutionId: instId,
                viewerRole: effectiveRole,
                viewerAx02Code: viewerAx02Code,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/60 px-3 py-2 text-xs font-bold hover:border-[#C83246] transition whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage11MinimizedPDF({
                institutionName: activeInstitution.name,
                records: visibleRecords,
                viewerUid,
                institutionId: instId,
                viewerRole: effectiveRole,
                viewerAx02Code: viewerAx02Code,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/60 px-3 py-2 text-xs font-bold hover:border-[#C83246] transition whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#C83246]" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Non-Clinical & Minor Safeguarding Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-amber-300">
            Resguardo Pedagógico, Privacidad EOE y Protección de Menores
          </p>
          <p className="text-amber-900 dark:text-amber-100/80">
            {STAGE11_NON_CLINICAL_BOUNDARY_NOTICE}
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      {!compactMode && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Registros Visibles</p>
            <p className="text-xl font-black tabular-nums mt-0.5">{analytics.totalRecords}</p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Familias / Docentes</p>
            <p className="text-xl font-black tabular-nums mt-0.5">
              {bridge.families.length} · {bridge.teachingStaff.length}
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Reservados EOE / Inclusión</p>
            <p className="text-xl font-black tabular-nums mt-0.5 text-amber-400">
              {analytics.orientationCount}
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Funciones Disponibles</p>
            <p className="text-xl font-black tabular-nums mt-0.5 text-emerald-400">
              {scopedCapabilities.length}
            </p>
          </div>
        </div>
      )}

      {/* Workbench Navigation Tabs */}
      <div className="sp-segmented flex items-center gap-1 overflow-x-auto">
        {(
          [
            { id: 'registro', label: 'Operación Académica', icon: ClipboardCheck },
            { id: 'pedagogia_evaluacion', label: 'Plan vs Dictado & Rúbricas', icon: Award },
            { id: 'apoyo_inclusion_superior', label: 'Acompañamiento / DUA / Terciario', icon: Scale },
            { id: 'direccion_lotes', label: 'Alertas Dirección & Lotes', icon: BarChart3 },
            ...(showAuditMatrix
              ? [{ id: 'auditoria', label: 'Catálogo de Funciones', icon: BookOpen }]
              : []),
          ] as Array<{ id: WorkbenchTabId; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#C83246] text-white shadow-xs'
                  : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB 1: ADAPTIVE AX-11 OPERATION + LEDGER */}
      {activeTab === 'registro' && (
        <div className="space-y-5">
          {/* Category Chips */}
          <div className="flex flex-wrap gap-1.5">
            {scopedCategories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#C83246] text-white border-[#C83246]'
                      : `${subSurface} hover:border-[#C83246]/50`
                  }`}
                >
                  {cat.shortTitle}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left Dynamic Form */}
            <form
              onSubmit={handleSaveRecord}
              className={`xl:col-span-5 rounded-xl border p-4 space-y-3.5 ${subSurface}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold">{activeCap.title}</h4>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>{activeCap.description}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="rounded-md border border-zinc-700/60 px-2 py-0.5 font-semibold">
                  Privacidad: {PRIVACY_LABEL[activeCap.privacyTier] || activeCap.privacyTier}
                </span>
                {activeCap.requiresMinorConsentCheck && (
                  <span className="rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-300 px-2 py-0.5 font-semibold">
                    Consentimiento legal si menor
                  </span>
                )}
                {activeCap.requiresLeadershipApproval && (
                  <span className="rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-300 px-2 py-0.5 font-semibold">
                    Requiere Dirección
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase">Capacidad Operativa</label>
                <select
                  value={activeCap.code}
                  onChange={(e) => {
                    setSelectedCode(e.target.value);
                    setPayload({});
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-semibold ${inputSurface}`}
                >
                  {categoryCaps.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold uppercase">Sede / Establecimiento</label>
                  <input
                    type="text"
                    value={sedeName}
                    onChange={(e) => setSedeName(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase">Docente / Responsable</label>
                  <input
                    type="text"
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold uppercase">Estudiante (Vínculo)</label>
                  <select
                    value={studentId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStudentId(val);
                      const found = studentChoices.find((m) => m.id === val);
                      if (found) {
                        setStudentName(found.name);
                        setIsMinor(found.minor);
                      }
                    }}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  >
                    <option value="">Curso / General</option>
                    {studentChoices.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase">Nombre Estudiante</label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Opcional o curso"
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase">DNI (Se enmascara)</label>
                  <input
                    type="text"
                    value={studentDni}
                    onChange={(e) => setStudentDni(e.target.value)}
                    placeholder="Ej. 45890123"
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
              </div>

              {/* Dynamic Fields */}
              <div className="space-y-2.5">
                {activeCap.fields.map((field) => {
                  const val = payload[field.key];
                  return (
                    <div key={field.key} className="space-y-1">
                      <label className="text-[11px] font-bold">
                        {field.label} {field.required && <span className="text-[#C83246]">*</span>}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          rows={2}
                          value={String(val ?? '')}
                          onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.value }))}
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={String(val ?? '')}
                          onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.value }))}
                          className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                        >
                          <option value="">Seleccionar...</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'checkbox' ? (
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.checked }))}
                            className="rounded border-zinc-600"
                          />
                          <span>Activar / Confirmar</span>
                        </label>
                      ) : (
                        <input
                          type={
                            field.type === 'number'
                              ? 'number'
                              : field.type === 'date'
                              ? 'date'
                              : field.type === 'time'
                              ? 'time'
                              : 'text'
                          }
                          value={String(val ?? '')}
                          onChange={(e) =>
                            setPayload((p) => ({
                              ...p,
                              [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Minor & HTTPS Evidence Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="text-[11px] font-bold uppercase">URL Evidencia (Solo HTTPS)</label>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://..."
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
                <div className="flex flex-col justify-center gap-1 text-xs">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                    />
                    Estudiante menor de edad
                  </label>
                  {isMinor && (
                    <div className="flex flex-col gap-1 pl-4 text-[11px] text-amber-400">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                        />
                        Responsable legal verificado
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianConsentVerified}
                          onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                        />
                        Consentimiento informado verificado
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving || !canCreateOrEditActive}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-4 py-2 text-xs font-bold text-white hover:bg-[#A8273A] disabled:opacity-45 transition whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {saving ? 'Guardando...' : 'Guardar Registro'}
                </button>
                {activeCap.supportsBatch && canCreateOrEditActive && (
                  <button
                    type="button"
                    onClick={() => setShowBatchModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold hover:border-[#C83246] transition whitespace-nowrap shrink-0"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    Carga Masiva (Preview)
                  </button>
                )}
              </div>
            </form>

            {/* Right Ledger + Inspector */}
            <div className="xl:col-span-7 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por curso, estudiante o docente..."
                    className={`w-full rounded-xl border pl-8 pr-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${inputSurface}`}
                >
                  <option value="ALL">Todos los estados</option>
                  <option value="Borrador">Borrador</option>
                  <option value="Publicado">Publicado</option>
                  <option value="En Revisión">En Revisión</option>
                  <option value="Aprobado">Aprobado</option>
                  <option value="Cerrado">Cerrado</option>
                </select>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {visibleRecords.length === 0 ? (
                  <div className={`rounded-xl border p-6 text-center text-xs ${mutedText} ${subSurface}`}>
                    No hay registros visibles para el filtro o rol actual.
                  </div>
                ) : (
                  visibleRecords.map((rec) => {
                    const cap = getStage11Capability(rec.ax11Code);
                    const access = evaluateStage11AccessPure(rec, viewerCtx);
                    const sev = rec.derivedMetrics?.severity || 'ok';

                    return (
                      <div
                        key={rec.id}
                        className={`rounded-xl border p-3.5 space-y-2 transition ${subSurface}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold truncate">
                                {String(rec.payload.title || rec.payload.topicTitle || rec.payload.ppiScope || cap?.title || rec.disciplineOrService)}
                              </span>
                              {rec.isLocked && (
                                <span className="inline-flex items-center gap-1 rounded bg-zinc-700/50 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">
                                  <Lock className="w-3 h-3" /> Inmutable
                                </span>
                              )}
                              {rec.orientationReferralRequired && (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                  Aviso EOE
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] ${mutedText}`}>
                              {rec.sedeName} · {rec.disciplineOrService} · {rec.responsibleName}
                              {rec.studentName ? ` · Est.: ${rec.studentName}` : ''}
                              {rec.studentDniMasked ? ` (${rec.studentDniMasked})` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${SEVERITY_STYLE[sev]}`}>
                              {rec.derivedMetrics?.summaryLabel || rec.status}
                            </span>
                            <span className="rounded-md border border-zinc-700/60 px-2 py-0.5 text-[10px] font-bold">
                              {rec.status}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/40">
                          <span className={`text-[10px] ${mutedText}`}>
                            {PRIVACY_LABEL[rec.privacyTier]} · {rec.updatedAtISO.slice(0, 10)}
                          </span>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setInspectedRecordId((prev) => (prev === rec.id ? null : rec.id))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/60 px-2 py-1 text-[10px] font-bold hover:border-[#C83246]"
                            >
                              <History className="w-3 h-3" />
                              {inspectedRecordId === rec.id ? 'Ocultar' : 'Detalle & Historial'}
                            </button>

                            {!access.readOnly && !rec.isLocked && cap && (
                              <select
                                value={rec.status}
                                onChange={(e) => handleTransitionStatus(rec, e.target.value)}
                                className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${inputSurface}`}
                              >
                                {cap.workflowStates.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            )}

                            {!access.readOnly && !rec.isLocked && cap?.lockable && (
                              <button
                                type="button"
                                onClick={() => handleLockRecord(rec)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-400 hover:bg-emerald-500/20"
                              >
                                <Lock className="w-3 h-3" />
                                Cerrar
                              </button>
                            )}

                            {!access.readOnly && !rec.isLocked && (
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(rec)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-400 hover:bg-rose-500/20"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {inspectedRecordId === rec.id && (
                          <div className="mt-2 rounded-lg border border-zinc-800/70 p-3 space-y-2.5 text-[11px]">
                            <p className="font-bold">Datos registrados y trazabilidad:</p>
                            <pre className="whitespace-pre-wrap break-words opacity-85 bg-black/20 p-2 rounded-lg text-[10px]">
                              {JSON.stringify(rec.payload, null, 2)}
                            </pre>
                            {rec.corrections.length > 0 && (
                              <div className="space-y-1">
                                <p className="font-bold text-amber-400">Enmiendas Aditivas:</p>
                                {rec.corrections.map((c) => (
                                  <p key={c.id} className="text-[10px]">
                                    [{c.atISO.slice(0, 10)}] {c.actorName}: {c.reason} — {c.correctionText}
                                  </p>
                                ))}
                              </div>
                            )}
                            <div className="space-y-1">
                              <p className="font-bold">Historial ({rec.history.length}):</p>
                              {rec.history.slice(0, 5).map((h) => (
                                <p key={h.id} className={`text-[10px] ${mutedText}`}>
                                  {h.atISO.slice(0, 16).replace('T', ' ')} · {h.actorName} ({h.actorRole}) · {h.summary}
                                </p>
                              ))}
                            </div>

                            {!access.readOnly && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-zinc-800/50">
                                <input
                                  type="text"
                                  value={amendReason}
                                  onChange={(e) => setAmendReason(e.target.value)}
                                  placeholder="Motivo de enmienda..."
                                  className={`rounded-lg border px-2 py-1.5 text-[11px] ${inputSurface}`}
                                />
                                <input
                                  type="text"
                                  value={amendText}
                                  onChange={(e) => setAmendText(e.target.value)}
                                  placeholder="Aclaración o ajuste aditivo..."
                                  className={`rounded-lg border px-2 py-1.5 text-[11px] ${inputSurface}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAppendCorrection(rec)}
                                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#C83246] px-3 py-1.5 text-[11px] font-bold text-white"
                                >
                                  <Send className="w-3 h-3" />
                                  Agregar Enmienda
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLAN VS DICTADO + RUBRICAS & INFORME DESCRIPTIVO */}
      {activeTab === 'pedagogia_evaluacion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Calculator 1: Comparador Curricular */}
          <div className={`rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold">Comparador Previsto vs. Dictado & Recuperación</h4>
              </div>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                cmpResult.status === 'Requiere plan de recuperación'
                  ? SEVERITY_STYLE.alert
                  : cmpResult.status === 'Desvío moderado'
                  ? SEVERITY_STYLE.warning
                  : SEVERITY_STYLE.ok
              }`}>
                {cmpResult.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold">Espacio Curricular y Curso</label>
                <input
                  type="text"
                  value={cmpSubject}
                  onChange={(e) => setCmpSubject(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Clases Previstas</label>
                <input
                  type="number"
                  min={1}
                  value={cmpPlannedClasses}
                  onChange={(e) => setCmpPlannedClasses(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Clases Dictadas</label>
                <input
                  type="number"
                  min={0}
                  value={cmpTaughtClasses}
                  onChange={(e) => setCmpTaughtClasses(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Núcleos Previstos</label>
                <input
                  type="number"
                  min={1}
                  value={cmpPlannedTopics}
                  onChange={(e) => setCmpPlannedTopics(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Núcleos Dictados</label>
                <input
                  type="number"
                  min={0}
                  value={cmpTaughtTopics}
                  onChange={(e) => setCmpTaughtTopics(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Semanas Recuperación</label>
                <input
                  type="number"
                  min={1}
                  value={cmpRecoveryWeeks}
                  onChange={(e) => setCmpRecoveryWeeks(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Causa Principal</label>
                <input
                  type="text"
                  value={cmpCause}
                  onChange={(e) => setCmpCause(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Cobertura Temas</p>
                <p className="text-base font-black tabular-nums">{cmpResult.topicCoveragePct}%</p>
              </div>
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Cobertura Clases</p>
                <p className="text-base font-black tabular-nums">{cmpResult.classCoveragePct}%</p>
              </div>
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Temas Pendientes</p>
                <p className="text-base font-black tabular-nums">{cmpResult.pendingTopics}</p>
              </div>
            </div>

            <p className={`text-xs rounded-lg border border-zinc-800/60 p-2.5 ${mutedText}`}>
              {cmpResult.recommendation}
            </p>

            <button
              type="button"
              disabled={!isEduStaff || saving}
              onClick={() =>
                handleSaveCalculatorAsRecord('AX-11-010', `Comparador ${cmpSubject}`, cmpSubject, {
                  subjectPeriod: cmpSubject,
                  plannedClasses: cmpPlannedClasses,
                  taughtClasses: cmpTaughtClasses,
                  plannedTopics: cmpPlannedTopics,
                  taughtTopics: cmpTaughtTopics,
                  recoveryWeeks: cmpRecoveryWeeks,
                  mainDeviationCause: cmpCause,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Registrar en Libro Comparador
            </button>
          </div>

          {/* Calculator 2: Rúbrica & Informe Descriptivo PDF */}
          <div className={`rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold">Rúbrica Ponderada & Informe Descriptivo PDF</h4>
              </div>
              <span className="rounded-md border border-indigo-500/40 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                {rubResult.achievementTier} · {rubResult.finalScorePct}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[11px] font-bold">Estudiante</label>
                <input
                  type="text"
                  value={rubStudent}
                  onChange={(e) => setRubStudent(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Rúbrica / Instrumento</label>
                <select
                  value={rubPresetName}
                  onChange={(e) => setRubPresetName(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                >
                  {STAGE11_RUBRIC_PRESETS.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold">Promedio Período Anterior (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={rubPrevAvg}
                  onChange={(e) => setRubPrevAvg(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Presentismo (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={rubAttendance}
                  onChange={(e) => setRubAttendance(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {rubResult.breakdown.map((b, idx) => (
                <div key={b.criterion} className="space-y-1">
                  <label className="text-[10px] font-bold line-clamp-1" title={b.criterion}>
                    C{idx + 1} ({b.weightPct}%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={rubScores[idx] ?? 80}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setRubScores((prev) => {
                        const copy = [...prev];
                        copy[idx] = val;
                        return copy;
                      });
                    }}
                    className={`w-full rounded-lg border px-2 py-1 text-xs ${inputSurface}`}
                  />
                </div>
              ))}
            </div>

            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rubResult.breakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="weightPct" tickFormatter={(v) => `${v}%`} stroke="#71717a" fontSize={10} />
                  <YAxis domain={[0, 100]} stroke="#71717a" fontSize={10} />
                  <Tooltip />
                  <Bar dataKey="scorePct" name="Puntaje (%)" fill="#C83246" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className={`text-xs rounded-lg border border-zinc-800/60 p-2.5 ${mutedText}`}>
              {rubResult.narrativeSummary}
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  exportAcademicDescriptiveTrajectoryPDF({
                    institutionName: activeInstitution.name,
                    studentName: rubStudent,
                    periodLabel: rubPeriodLabel,
                    rubricUsed: rubResult.rubricUsed,
                    finalScorePct: rubResult.finalScorePct,
                    achievementTier: rubResult.achievementTier,
                    attendancePct: rubResult.attendancePct,
                    narrativeSummary: rubResult.narrativeSummary,
                    authorName: viewerName,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold hover:border-[#C83246]"
              >
                <Download className="w-3.5 h-3.5 text-[#C83246]" />
                Emitir Informe Descriptivo PDF
              </button>
              <button
                type="button"
                disabled={!isEduStaff || saving}
                onClick={() =>
                  handleSaveCalculatorAsRecord(
                    'AX-11-028',
                    `Informe ${rubStudent} (${rubPeriodLabel})`,
                    rubResult.rubricUsed,
                    {
                      periodLabel: rubPeriodLabel,
                      attendancePct: rubAttendance,
                      competencyAvgPct: rubResult.finalScorePct,
                      baselineScore: rubPrevAvg,
                      currentScore: rubResult.finalScorePct,
                      descriptiveNarrative: rubResult.narrativeSummary,
                    },
                    { studentLabel: rubStudent, isMinor: true, guardianVerified: true, guardianConsentVerified: true }
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Guardar Trayectoria
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ACOMPAÑAMIENTO / INCLUSIÓN DUA / TERCIARIO */}
      {activeTab === 'apoyo_inclusion_superior' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Calculator 3: Acompañamiento & DUA */}
          <div className={`rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold">Acompañamiento Escolar & Ajustes DUA (No Clínico)</h4>
              </div>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                !supResult.consentComplete
                  ? SEVERITY_STYLE.alert
                  : supResult.needsOrientationReview
                  ? SEVERITY_STYLE.warning
                  : SEVERITY_STYLE.ok
              }`}>
                {supResult.readinessStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="sm:col-span-1">
                <label className="text-[11px] font-bold">Estudiante</label>
                <input
                  type="text"
                  value={supStudent}
                  onChange={(e) => setSupStudent(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Presentismo (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={supAttendance}
                  onChange={(e) => setSupAttendance(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Entregas Pendientes</label>
                <input
                  type="number"
                  min={0}
                  value={supMissing}
                  onChange={(e) => setSupMissing(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase">Ejes de Diseño Universal (DUA):</p>
              <div className="flex flex-wrap gap-1.5">
                {STAGE11_INCLUSION_DUA_STRATEGIES.map((s) => {
                  const active = supDuaAxes.includes(s.axis);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setSupDuaAxes((prev) =>
                          prev.includes(s.axis) ? prev.filter((x) => x !== s.axis) : [...prev, s.axis]
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        active ? 'bg-[#C83246] border-[#C83246] text-white' : `${cardSurface}`
                      }`}
                    >
                      {s.axis}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={supIsMinor}
                  onChange={(e) => setSupIsMinor(e.target.checked)}
                />
                Estudiante menor de edad
              </label>
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer text-amber-400">
                <input
                  type="checkbox"
                  checked={supConsent}
                  onChange={(e) => setSupConsent(e.target.checked)}
                />
                Responsable legal y consentimiento verificados
              </label>
            </div>

            <div className={`rounded-lg border border-zinc-800/70 p-2.5 space-y-1 text-xs ${mutedText}`}>
              {supResult.recommendedDuaStrategies.map((st) => (
                <p key={st}>• {st}</p>
              ))}
              {supResult.reasons.map((r) => (
                <p key={r} className="text-amber-400">
                  ! {r}
                </p>
              ))}
            </div>

            <button
              type="button"
              disabled={!isOrientation || saving}
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-11-082',
                  `PPI / DUA ${supStudent}`,
                  'Equipo de Orientación & Inclusión',
                  {
                    ppiScope: `Acompañamiento ${supStudent}`,
                    prioritizedGoals: supResult.recommendedDuaStrategies.join(' | '),
                    reviewCycleDateISO: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
                    familyCoSigned: supConsent,
                    attendancePct: supAttendance,
                    missingAssignments: supMissing,
                    duaAxis: supDuaAxes[0] || 'Presentación',
                    needsOrientationReview: supResult.needsOrientationReview,
                  },
                  {
                    studentLabel: supStudent,
                    isMinor: supIsMinor,
                    guardianVerified: supConsent,
                    guardianConsentVerified: supConsent,
                  }
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
            >
              <Users className="w-3.5 h-3.5" />
              Registrar PPI Reservado
            </button>
          </div>

          {/* Calculator 4: Correlatividades y Créditos Terciarios */}
          <div className={`rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold">Verificador Terciario de Correlatividades & Créditos</h4>
              </div>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                terResult.canTakeFinalExam
                  ? SEVERITY_STYLE.ok
                  : terResult.canEnrollCourse
                  ? SEVERITY_STYLE.warning
                  : SEVERITY_STYLE.alert
              }`}>
                {terResult.degreeCompletionPct}% carrera
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold">Espacio / Materia Objetivo</label>
                <select
                  value={terTargetCode}
                  onChange={(e) => setTerTargetCode(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                >
                  {STAGE11_TERTIARY_CORRELATIVITY_PRESETS.map((s) => (
                    <option key={s.subjectCode} value={s.subjectCode}>
                      {s.subjectCode} · {s.subjectName} ({s.credits} créd.)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold">Materias Regularizadas</label>
                <input
                  type="text"
                  value={terRegularCsv}
                  onChange={(e) => setTerRegularCsv(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Materias Aprobadas (Final)</label>
                <input
                  type="text"
                  value={terApprovedCsv}
                  onChange={(e) => setTerApprovedCsv(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Prácticas / Residencia (hs hechas)</label>
                <input
                  type="number"
                  min={0}
                  value={terPractDone}
                  onChange={(e) => setTerPractDone(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Horas Totales Práctica Req.</label>
                <input
                  type="number"
                  min={1}
                  value={terPractReq}
                  onChange={(e) => setTerPractReq(Number(e.target.value))}
                  className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Créditos Obtenidos</p>
                <p className="text-base font-black tabular-nums">
                  {terResult.earnedCredits}/{terResult.careerCredits}
                </p>
              </div>
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Prácticas Restantes</p>
                <p className="text-base font-black tabular-nums">{terResult.practicumRemainingHours} hs</p>
              </div>
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Rinde Final</p>
                <p className="text-base font-black">{terResult.canTakeFinalExam ? 'Sí' : 'Pendiente'}</p>
              </div>
            </div>

            <p className={`text-xs rounded-lg border border-zinc-800/70 p-2.5 ${mutedText}`}>
              {terResult.verdictLabel}
            </p>

            <button
              type="button"
              disabled={!isEduStaff || saving}
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-11-076',
                  `Correlatividad ${terResult.subjectCode}`,
                  'Educación Superior / Terciario',
                  {
                    targetSubjectCode: `${terResult.subjectCode} · ${terResult.subjectName}`,
                    regularSubjectsList: terRegularCsv,
                    approvedSubjectsList: terApprovedCsv,
                    requiredTotalCredits: terCareerCredits,
                    hoursLogged: terPractDone,
                    hoursRequired: terPractReq,
                  }
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Guardar Verificación Terciaria
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: DIRECCIÓN ACADÉMICA, ALERTAS EXPLICABLES & LOTES */}
      {activeTab === 'direccion_lotes' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Calculator 5: Alertas Directivas */}
            <div className={`lg:col-span-7 rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold">Alertas Tempranas Explicables & Retención Directiva</h4>
                </div>
                <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                  dirResult.alertTier === 'Prioritario Dirección'
                    ? SEVERITY_STYLE.alert
                    : dirResult.alertTier === 'Atención Preventiva'
                    ? SEVERITY_STYLE.warning
                    : SEVERITY_STYLE.ok
                }`}>
                  {dirResult.alertTier} · {dirResult.riskScore}/100
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="col-span-2">
                  <label className="text-[11px] font-bold">Curso / Cohorte Supervisada</label>
                  <input
                    type="text"
                    value={dirScope}
                    onChange={(e) => setDirScope(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold">Asistencia (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={dirAttendance}
                    onChange={(e) => setDirAttendance(Number(e.target.value))}
                    className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold">Cobertura (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={dirCoverage}
                    onChange={(e) => setDirCoverage(Number(e.target.value))}
                    className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold">Temas Pendientes</label>
                  <input
                    type="number"
                    min={0}
                    value={dirPendingTopics}
                    onChange={(e) => setDirPendingTopics(Number(e.target.value))}
                    className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold">Días s/Devolución</label>
                  <input
                    type="number"
                    min={0}
                    value={dirFeedbackDelay}
                    onChange={(e) => setDirFeedbackDelay(Number(e.target.value))}
                    className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold">Matrícula / Retenidos</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={1}
                      value={dirEnrolled}
                      onChange={(e) => setDirEnrolled(Number(e.target.value))}
                      className={`w-full rounded-xl border px-2 py-1.5 ${inputSurface}`}
                    />
                    <input
                      type="number"
                      min={0}
                      value={dirRetained}
                      onChange={(e) => setDirRetained(Number(e.target.value))}
                      className={`w-full rounded-xl border px-2 py-1.5 ${inputSurface}`}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold">Promovidos</label>
                  <input
                    type="number"
                    min={0}
                    value={dirPromoted}
                    onChange={(e) => setDirPromoted(Number(e.target.value))}
                    className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className={`rounded-lg border p-2 ${cardSurface}`}>
                  <p className={`text-[10px] ${mutedText}`}>Retención</p>
                  <p className="text-base font-black tabular-nums">{dirResult.retentionRatePct}%</p>
                </div>
                <div className={`rounded-lg border p-2 ${cardSurface}`}>
                  <p className={`text-[10px] ${mutedText}`}>Promoción</p>
                  <p className="text-base font-black tabular-nums">{dirResult.promotionRatePct}%</p>
                </div>
                <div className={`rounded-lg border p-2 ${cardSurface}`}>
                  <p className={`text-[10px] ${mutedText}`}>Reglas Activas</p>
                  <p className="text-base font-black tabular-nums">{dirResult.triggeredRules.length}</p>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800/70 p-2.5 text-xs space-y-1">
                {dirResult.triggeredRules.length === 0 ? (
                  <p className="text-emerald-400">{dirResult.explainabilitySummary}</p>
                ) : (
                  dirResult.triggeredRules.map((tr) => (
                    <p key={tr.rule} className="text-amber-300 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        <strong>{tr.rule}:</strong> {tr.detail}
                      </span>
                    </p>
                  ))
                )}
              </div>

              <button
                type="button"
                disabled={!isEduStaff || saving}
                onClick={() =>
                  handleSaveCalculatorAsRecord(
                    'AX-11-092',
                    `Alerta Directiva · ${dirScope}`,
                    'Dirección Académica',
                    {
                      targetCourseOrCohort: dirScope,
                      attendanceAvgPct: dirAttendance,
                      curricularCoveragePct: dirCoverage,
                      pendingTopicsCount: dirPendingTopics,
                      daysSinceLastFeedback: dirFeedbackDelay,
                      enrolledStudents: dirEnrolled,
                      retainedStudents: dirRetained,
                      promotedStudents: dirPromoted,
                    }
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-45"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Registrar Tablero de Alerta
              </button>
            </div>

            {/* Category Activity Chart & Batch Launcher */}
            <div className={`lg:col-span-5 rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
              <div>
                <h4 className="text-sm font-extrabold">Distribución por Dimensión Académica</h4>
                <p className={`text-[11px] ${mutedText}`}>{STAGE11_LOCAL_ANALYTICS_NOTICE}</p>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="categoryId" stroke="#71717a" fontSize={10} />
                    <YAxis allowDecimals={false} stroke="#71717a" fontSize={10} />
                    <Tooltip />
                    <Bar dataKey="count" name="Registros" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="pt-2 border-t border-zinc-800/60 space-y-2">
                <p className="text-xs font-bold">Operación Masiva con Vista Previa e Idempotencia</p>
                <button
                  type="button"
                  disabled={!canCreateOrEditActive}
                  onClick={() => setShowBatchModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold hover:border-[#C83246] disabled:opacity-45"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-[#C83246]" />
                  Abrir Carga Masiva
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CATÁLOGO DE FUNCIONES */}
      {activeTab === 'auditoria' && showAuditMatrix && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className={`rounded-xl border p-3 ${subSurface}`}>
              <p className={`text-[10px] uppercase font-bold ${mutedText}`}>Funciones Disponibles</p>
              <p className="text-lg font-black">{scopedCapabilities.length}</p>
            </div>
            <div className={`rounded-xl border p-3 ${subSurface}`}>
              <p className={`text-[10px] uppercase font-bold ${mutedText}`}>Circulares / Asistencia</p>
              <p className="text-lg font-black tabular-nums">
                {bridge.circulars.length} · {bridge.attendanceStudentsCount}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-500" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filtrar funciones por título, descripción o módulo..."
                className={`w-full rounded-xl border pl-8 pr-3 py-2 text-xs ${inputSurface}`}
              />
            </div>
          </div>

          <div className="max-h-[460px] overflow-y-auto rounded-xl border border-[var(--sp-border)]">
            <table className="sp-modern-table w-full text-left text-xs">
              <thead className="sticky top-0">
                <tr>
                  <th className="p-2.5 font-bold">Capacidad</th>
                  <th className="p-2.5 font-bold">Módulo</th>
                  <th className="p-2.5 font-bold">Descripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-border)]">
                {filteredAuditList.map((cap) => (
                  <tr key={cap.code} className="hover:bg-[#C83246]/5">
                    <td className="p-2.5 font-semibold">{cap.title}</td>
                    <td className="p-2.5 font-mono text-[11px] whitespace-nowrap">{cap.hostModuleId}</td>
                    <td className={`p-2.5 text-[11px] ${mutedText}`}>{cap.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BATCH PREVIEW & IDEMPOTENT COMMIT MODAL */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-black">Carga Masiva — {activeCap.title} (Vista Previa e Idempotencia)</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="rounded-lg p-1.5 hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-xs ${mutedText}`}>
              Formato por línea: <code>Título | Sede | Nivel/Espacio | Responsable | Estudiante</code>
            </p>
            <textarea
              rows={5}
              value={batchRaw}
              onChange={(e) => setBatchRaw(e.target.value)}
              className={`w-full rounded-xl border p-3 text-xs font-mono ${inputSurface}`}
            />

            {batchPreview && (
              <div className={`rounded-xl border p-3 text-xs space-y-1.5 ${subSurface}`}>
                <p className="font-bold">
                  Vista Previa: {batchPreview.validCount} válidas · {batchPreview.invalidCount} con errores (de{' '}
                  {batchPreview.totalRows})
                </p>
                {batchPreview.invalidRows.map((inv) => (
                  <p key={inv.rowNumber} className="text-rose-400">
                    Fila {inv.rowNumber} ({inv.title}): {inv.errors.join(' ')}
                  </p>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handleBatchDryRun}
                className="rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold hover:border-[#C83246]"
              >
                Vista Previa y Validar
              </button>
              <button
                type="button"
                disabled={batchLoading || !batchPreview || batchPreview.validCount === 0}
                onClick={handleBatchCommit}
                className="rounded-xl bg-[#C83246] px-4 py-2 text-xs font-bold text-white disabled:opacity-45"
              >
                {batchLoading ? 'Ejecutando...' : 'Confirmar Lote Idempotente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
