import {
  ATHLONIX_STAGE11_CAPABILITIES,
  type Ax11CapabilityProfile,
  type Ax11CategoryId,
  STAGE11_DIRECTOR_ALERT_RULES,
  STAGE11_INCLUSION_DUA_STRATEGIES,
  STAGE11_LOCAL_ANALYTICS_NOTICE,
  STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE11_RUBRIC_PRESETS,
  STAGE11_TERTIARY_CORRELATIVITY_PRESETS,
  type Stage11PrivacyTier,
  type Stage11ProtectionLevel,
  getStage11Capability,
} from '../data/athlonixStage11Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export { STAGE11_LOCAL_ANALYTICS_NOTICE, STAGE11_NON_CLINICAL_BOUNDARY_NOTICE };

export interface Stage11HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage11CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage11AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage11DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage11Record {
  id: string;
  institutionId: string;
  ax11Code: string;
  categoryId: Ax11CategoryId;
  sedeName: string;
  disciplineOrService: string;
  responsibleName: string;
  studentId?: string;
  studentName?: string;
  studentDniMasked?: string;
  studentUid?: string;
  guardianUid?: string;
  status: string;
  privacyTier: Stage11PrivacyTier;
  protectionLevel: Stage11ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  leadershipApproved?: boolean;
  orientationReferralRequired?: boolean;
  orientationReferralTarget?: string;
  approvedByName?: string;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage11DerivedMetrics;
  versionNumber: number;
  corrections: Stage11CorrectionEntry[];
  accessLogs: Stage11AccessLogEntry[];
  history: Stage11HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage11ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage11AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE11 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|psiqui[aá]trico|psicopedag[oó]gico|neurol[oó]gico)|prescripci[oó]n\s+m[eé]dica|tratamiento\s+(cl[ií]nico|farmacol[oó]gico|psiqui[aá]trico|terap[eé]utico)|receta\s+m[eé]dica|medicaci[oó]n\s+indicada|historia\s+cl[ií]nica|trastorno\s+diagnosticado|patolog[ií]a\s+diagnosticada)/i;

const LEADERSHIP_ROLES_STAGE11: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const EDUCATION_STAFF_ROLES_STAGE11: string[] = [
  ...LEADERSHIP_ROLES_STAGE11,
  'Profesor',
  'Entrenador',
  'Director Técnico (DT)',
  'Preparador Físico',
];

const ORIENTATION_ROLES_STAGE11: string[] = [
  ...LEADERSHIP_ROLES_STAGE11,
  'Fisioterapeuta',
  'Nutricionista',
  'Profesor',
];

const STUDENT_OR_FAMILY_ROLES_STAGE11: string[] = [
  'Alumno',
  'Atleta/Deportista',
  'Cliente',
  'Usuario general',
];

export function isDerivedViewerStage11Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage11Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage11Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-001' ||
    ax02Code === 'AX-02-002' ||
    ax02Code === 'AX-02-005' ||
    ax02Code === 'AX-02-061' ||
    ax02Code === 'AX-02-062' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE11.includes(role);
}

export function isEducationStaffStage11Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage11Pure(ax02Code)) return false;
  if (ax02Code && /^AX-02-0(6[1-9]|70)$/.test(ax02Code)) {
    return true;
  }
  return EDUCATION_STAFF_ROLES_STAGE11.includes(role);
}

export function isOrientationOrSafeguardingStage11Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage11Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-061' ||
    ax02Code === 'AX-02-062' ||
    ax02Code === 'AX-02-063' ||
    ax02Code === 'AX-02-066' ||
    ax02Code === 'AX-02-067' ||
    ax02Code === 'AX-02-090' ||
    ax02Code === 'AX-02-005'
  ) {
    return true;
  }
  return ORIENTATION_ROLES_STAGE11.includes(role);
}

export function isStudentOrFamilyStage11Pure(role: string): boolean {
  return STUDENT_OR_FAMILY_ROLES_STAGE11.includes(role);
}

export function maskDniStage11Pure(rawDni?: string): string {
  const digits = String(rawDni || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 3) return `•••${digits}`;
  return `••••${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage11Pure(url?: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  return /^https:\/\/[a-zA-Z0-9.-]+/.test(trimmed);
}

export function evaluateStage11AccessPure(
  record: Stage11Record,
  viewer: Stage11ViewerContext
): Stage11AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otra institución.',
    };
  }

  if (isDerivedViewerStage11Pure(viewer.ax02Code)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Rol derivante externo (AX-02-098) sin acceso al módulo pedagógico/escolar interno.',
    };
  }

  if (isLeadershipStage11Pure(viewer.role, viewer.ax02Code)) {
    return { allowed: true, readOnly: false, redactedPrivateFields: false };
  }

  const isReservedIncidentOrReferral =
    record.ax11Code === 'AX-11-055' || record.ax11Code === 'AX-11-056';

  if (record.privacyTier === 'academic_leadership_private') {
    const canDirectorRead =
      record.ax11Code === 'AX-11-092' && isEducationStaffStage11Pure(viewer.role, viewer.ax02Code);
    if (canDirectorRead) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Registro exclusivo de Dirección y Secretaría Académica.',
    };
  }

  if (record.privacyTier === 'orientation_inclusion_restricted') {
    if (isReservedIncidentOrReferral) {
      if (isOrientationOrSafeguardingStage11Pure(viewer.role, viewer.ax02Code)) {
        return { allowed: true, readOnly: false, redactedPrivateFields: false };
      }
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Acceso reservado exclusivamente a Dirección, Orientación Escolar y Salvaguarda.',
      };
    }

    if (isOrientationOrSafeguardingStage11Pure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }

    const isOwnerFamilyOrStudent =
      (record.guardianUid && record.guardianUid === viewer.uid) ||
      (record.studentUid && record.studentUid === viewer.uid);

    if (
      isOwnerFamilyOrStudent &&
      (!record.isMinor || (record.guardianVerified && record.guardianConsentVerified))
    ) {
      return { allowed: true, readOnly: true, redactedPrivateFields: false };
    }

    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Datos protegidos de inclusión/apoyo educativo sin autorización.',
    };
  }

  if (record.privacyTier === 'teacher_pedagogical_notes') {
    if (isEducationStaffStage11Pure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Bitácora y planificación interna restringida al equipo docente.',
    };
  }

  if (record.privacyTier === 'family_guardian_scoped') {
    if (isEducationStaffStage11Pure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (record.isMinor && !record.guardianConsentVerified) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Registro de menor protegido: requiere consentimiento verificado del responsable legal.',
      };
    }
    const isLinkedGuardianOrStudent =
      (!record.guardianUid && !record.studentUid) ||
      record.guardianUid === viewer.uid ||
      record.studentUid === viewer.uid ||
      record.createdByUid === viewer.uid;

    if (isLinkedGuardianOrStudent) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Registro familiar aislado por grupo familiar y responsable legal.',
    };
  }

  // academic_student_shared
  if (
    record.isMinor &&
    !isEducationStaffStage11Pure(viewer.role, viewer.ax02Code) &&
    !record.guardianConsentVerified
  ) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Acceso de menor bloqueado hasta verificar consentimiento del responsable legal.',
    };
  }

  return {
    allowed: true,
    readOnly: isStudentOrFamilyStage11Pure(viewer.role),
    redactedPrivateFields: false,
  };
}

export function canWriteStage11RecordPure(
  viewer: Stage11ViewerContext,
  cap: Ax11CapabilityProfile
): boolean {
  if (isDerivedViewerStage11Pure(viewer.ax02Code)) return false;
  if (isLeadershipStage11Pure(viewer.role, viewer.ax02Code)) return true;

  if (cap.privacyTier === 'academic_leadership_private') {
    return cap.code === 'AX-11-092' && isEducationStaffStage11Pure(viewer.role, viewer.ax02Code);
  }
  if (cap.privacyTier === 'orientation_inclusion_restricted') {
    return isOrientationOrSafeguardingStage11Pure(viewer.role, viewer.ax02Code);
  }
  if (cap.privacyTier === 'teacher_pedagogical_notes') {
    return isEducationStaffStage11Pure(viewer.role, viewer.ax02Code);
  }
  if (cap.privacyTier === 'family_guardian_scoped') {
    return (
      isEducationStaffStage11Pure(viewer.role, viewer.ax02Code) ||
      viewer.role === 'Usuario general' ||
      viewer.role === 'Alumno'
    );
  }
  return cap.allowedRoles.includes(viewer.role as SportProRole);
}

export function sanitizeStage11RecordForViewerPure(
  record: Stage11Record,
  viewer: Stage11ViewerContext
): Stage11Record | null {
  const decision = evaluateStage11AccessPure(record, viewer);
  if (!decision.allowed) return null;
  if (!decision.redactedPrivateFields) return record;
  return {
    ...record,
    studentDniMasked: record.studentDniMasked ? '••••••' : undefined,
  };
}

export function validateStage11DraftPure(params: {
  cap: Ax11CapabilityProfile;
  payload: Record<string, unknown>;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  mediaUrl?: string;
}): { ok: boolean; errors: string[]; orientationReferralTriggered: boolean } {
  const {
    cap,
    payload,
    actorRole,
    actorAx02Code,
    sedeName,
    disciplineOrService,
    responsibleName,
    isMinor,
    guardianVerified,
    guardianConsentVerified,
    mediaUrl,
  } = params;

  const errors: string[] = [];

  if (isDerivedViewerStage11Pure(actorAx02Code)) {
    errors.push('Rol AX-02-098 (Profesional derivante) es solo lectura y no puede crear o editar registros académicos.');
  }
  if (!canWriteStage11RecordPure({ uid: 'draft', institutionId: 'draft', role: actorRole, ax02Code: actorAx02Code }, cap)) {
    errors.push(`El rol ${actorRole} no está autorizado para registrar ${cap.code} (${cap.title}).`);
  }
  if (!String(sedeName || '').trim()) {
    errors.push('Debe indicar la sede o establecimiento.');
  }
  if (!String(disciplineOrService || '').trim()) {
    errors.push('Debe indicar el nivel, carrera o espacio curricular.');
  }
  if (!String(responsibleName || '').trim()) {
    errors.push('Debe indicar el docente o responsable.');
  }

  for (const field of cap.fields) {
    if (field.required) {
      const val = payload[field.key];
      const missing =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && !val.trim());
      if (missing) {
        errors.push(`Campo obligatorio pendiente: ${field.label}.`);
      }
    }
  }

  const candidateUrl = String(mediaUrl || payload.mediaUrl || '').trim();
  if (!isHttpsMediaUrlStage11Pure(candidateUrl)) {
    errors.push('El enlace multimedia/evidencia debe usar formato seguro https:// (máx. 300 caracteres).');
  }

  if (isMinor && cap.requiresMinorConsentCheck) {
    if (!guardianVerified || !guardianConsentVerified) {
      errors.push(
        `Para estudiantes menores en ${cap.code} es obligatorio verificar al responsable legal y su consentimiento informado.`
      );
    }
  }

  const textScan = JSON.stringify(payload || {});
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE11.test(textScan)) {
    errors.push(
      'Restricción profesional: ATHLONIX Educación no emite ni registra diagnósticos médicos/psiquiátricos/psicopedagógicos ni prescripciones clínicas.'
    );
  }

  const attendancePct = Number(payload.attendancePct ?? payload.attendanceAvgPct ?? 100);
  const missingAssignments = Number(payload.missingAssignments ?? 0);
  const referralChecked = Boolean(payload.referToOrientationTeam);
  const orientationReferralTriggered =
    Boolean(cap.requiresOrientationNoticeIfFlagged) &&
    (referralChecked || attendancePct < STAGE11_DIRECTOR_ALERT_RULES.minAttendanceAlertPct || missingAssignments >= 3);

  return { ok: errors.length === 0, errors, orientationReferralTriggered };
}

// =========================================================================
// 5 DETERMINISTIC LOCAL CALCULATORS (ZERO PAID AI)
// =========================================================================

export function evaluateCurricularComparatorPure(input: {
  subjectLabel: string;
  plannedClasses: number;
  taughtClasses: number;
  plannedTopics: number;
  taughtTopics: number;
  recoveryWeeksAvailable?: number;
  deviationCause?: string;
}) {
  const plannedClasses = Math.max(1, Math.round(Number(input.plannedClasses || 1)));
  const taughtClasses = Math.max(0, Math.round(Number(input.taughtClasses || 0)));
  const plannedTopics = Math.max(1, Math.round(Number(input.plannedTopics || 1)));
  const taughtTopics = Math.max(0, Math.round(Number(input.taughtTopics || 0)));
  const recoveryWeeks = Math.max(1, Math.round(Number(input.recoveryWeeksAvailable || 2)));

  const classCoveragePct = Math.min(100, Math.round((taughtClasses / plannedClasses) * 100));
  const topicCoveragePct = Math.min(100, Math.round((taughtTopics / plannedTopics) * 100));
  const pendingTopics = Math.max(0, plannedTopics - taughtTopics);
  const pendingClasses = Math.max(0, plannedClasses - taughtClasses);
  const topicsPerRecoveryWeek = Number((pendingTopics / recoveryWeeks).toFixed(1));

  let status: 'En término' | 'Desvío moderado' | 'Requiere plan de recuperación' = 'En término';
  if (topicCoveragePct < STAGE11_DIRECTOR_ALERT_RULES.minCurricularCoverageAlertPct || pendingTopics >= STAGE11_DIRECTOR_ALERT_RULES.maxPendingTopicsWarning) {
    status = 'Requiere plan de recuperación';
  } else if (topicCoveragePct < 88 || classCoveragePct < 85) {
    status = 'Desvío moderado';
  }

  return {
    subjectLabel: input.subjectLabel || 'Espacio Curricular',
    classCoveragePct,
    topicCoveragePct,
    pendingTopics,
    pendingClasses,
    recoveryWeeks,
    topicsPerRecoveryWeek,
    status,
    deviationCause: input.deviationCause || 'Seguimiento regular',
    recommendation:
      pendingTopics === 0
        ? 'Planificación 100% cubierta respecto de lo previsto.'
        : `Priorizar ${pendingTopics} núcleos pendientes en ${recoveryWeeks} semanas (${topicsPerRecoveryWeek} tema/sem.) mediante intensificación en módulo.`,
    deterministicNotice: STAGE11_LOCAL_ANALYTICS_NOTICE,
  };
}

export function evaluateRubricAndTrajectoryPure(input: {
  studentName: string;
  presetName?: string;
  criterionScores: number[];
  previousPeriodAvgPct?: number;
  attendancePct?: number;
}) {
  const preset =
    STAGE11_RUBRIC_PRESETS.find((p) => p.name === input.presetName) || STAGE11_RUBRIC_PRESETS[0];
  const weights = preset.criteria.map((c) => c.weightPct);
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 100;

  let weightedSum = 0;
  const breakdown = preset.criteria.map((crit, idx) => {
    const rawScore = Math.min(100, Math.max(0, Number(input.criterionScores[idx] ?? 80)));
    weightedSum += rawScore * (crit.weightPct / totalWeight);
    return {
      criterion: crit.label,
      weightPct: crit.weightPct,
      scorePct: Math.round(rawScore),
    };
  });

  const finalScorePct = Math.round(weightedSum);
  const prev =
    input.previousPeriodAvgPct !== undefined ? Math.min(100, Math.max(0, Number(input.previousPeriodAvgPct))) : finalScorePct;
  const deltaPct = Math.round(finalScorePct - prev);
  const attendancePct = Math.min(100, Math.max(0, Number(input.attendancePct ?? 92)));

  let achievementTier: 'Destacado' | 'Logrado / Avanzado' | 'En Proceso' | 'Inicial / Intensificación' = 'Logrado / Avanzado';
  if (finalScorePct >= 90) achievementTier = 'Destacado';
  else if (finalScorePct >= 75) achievementTier = 'Logrado / Avanzado';
  else if (finalScorePct >= 60) achievementTier = 'En Proceso';
  else achievementTier = 'Inicial / Intensificación';

  const trendText =
    deltaPct > 3
      ? `progreso sostenido (+${deltaPct} pts respecto del período anterior)`
      : deltaPct < -3
      ? `descenso de ${Math.abs(deltaPct)} pts respecto del período anterior que requiere acompañamiento`
      : 'desempeño estable entre períodos';

  const narrativeSummary =
    `${input.studentName || 'Estudiante'} alcanza un nivel ${achievementTier} (${finalScorePct}%) en "${preset.name}", ` +
    `con presentismo del ${attendancePct}% y ${trendText}. ` +
    (finalScorePct < 70
      ? 'Se sugiere acordar plan de mejora y tutoría focalizada en los criterios de menor puntaje.'
      : 'Se recomienda sostener autonomía en portafolio y proyectos.');

  return {
    rubricUsed: preset.name,
    finalScorePct,
    achievementTier,
    deltaPct,
    attendancePct,
    breakdown,
    narrativeSummary,
    deterministicNotice: STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
  };
}

export function evaluateStudentSupportAndInclusionPure(input: {
  studentName: string;
  attendancePct: number;
  missingAssignments: number;
  duaAxesSelected: string[];
  guardianConsentVerified: boolean;
  isMinor: boolean;
}) {
  const attendance = Math.min(100, Math.max(0, Number(input.attendancePct || 0)));
  const missing = Math.max(0, Math.round(Number(input.missingAssignments || 0)));
  const axes = Array.isArray(input.duaAxesSelected) && input.duaAxesSelected.length > 0
    ? input.duaAxesSelected
    : ['Presentación'];

  const reasons: string[] = [];
  if (attendance < STAGE11_DIRECTOR_ALERT_RULES.minAttendanceAlertPct) {
    reasons.push(`Presentismo ${attendance}% por debajo del umbral preventivo (${STAGE11_DIRECTOR_ALERT_RULES.minAttendanceAlertPct}%).`);
  }
  if (missing >= 3) {
    reasons.push(`${missing} entregas/actividades pendientes acumuladas.`);
  }
  if (input.isMinor && !input.guardianConsentVerified) {
    reasons.push('Falta verificación de consentimiento del responsable legal para activar dispositivos de apoyo.');
  }

  const matchedDua = STAGE11_INCLUSION_DUA_STRATEGIES.filter((s) => axes.includes(s.axis));
  const needsOrientationReview = attendance < 75 || missing >= 4;
  const readinessStatus =
    input.isMinor && !input.guardianConsentVerified
      ? 'Bloqueado por falta de consentimiento legal'
      : needsOrientationReview
      ? 'Requiere articulación con Equipo de Orientación Escolar'
      : 'Acompañamiento pedagógico activo';

  return {
    studentName: input.studentName || 'Estudiante',
    readinessStatus,
    needsOrientationReview,
    consentComplete: !input.isMinor || input.guardianConsentVerified,
    reasons,
    recommendedDuaStrategies: matchedDua.map((d) => `${d.axis}: ${d.strategyTitle}`),
    nonClinicalReminder: STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
  };
}

export function evaluateTertiaryCorrelativityAndCreditsPure(input: {
  targetSubjectCode: string;
  regularSubjects: string[];
  approvedSubjects: string[];
  requiredCareerCredits?: number;
  practicumHoursDone?: number;
  practicumHoursRequired?: number;
}) {
  const cleanCode = String(input.targetSubjectCode || 'PEF-301').split(' ')[0].trim().toUpperCase();
  const regularSet = new Set(input.regularSubjects.map((c) => c.trim().toUpperCase()).filter(Boolean));
  const approvedSet = new Set(input.approvedSubjects.map((c) => c.trim().toUpperCase()).filter(Boolean));
  for (const app of approvedSet) regularSet.add(app);

  const spec =
    STAGE11_TERTIARY_CORRELATIVITY_PRESETS.find((s) => s.subjectCode === cleanCode) ||
    STAGE11_TERTIARY_CORRELATIVITY_PRESETS[4];

  const missingRegular = spec.requiredRegular.filter((req) => !regularSet.has(req));
  const missingApproved = spec.requiredApproved.filter((req) => !approvedSet.has(req));
  const canEnrollCourse = missingRegular.length === 0;
  const canTakeFinalExam = canEnrollCourse && missingApproved.length === 0;

  const earnedCredits = STAGE11_TERTIARY_CORRELATIVITY_PRESETS.filter((s) => approvedSet.has(s.subjectCode)).reduce(
    (acc, s) => acc + s.credits,
    0
  );
  const careerCredits = Math.max(1, Number(input.requiredCareerCredits || 64));
  const degreeCompletionPct = Math.min(100, Math.round((earnedCredits / careerCredits) * 100));
  const practDone = Math.max(0, Number(input.practicumHoursDone ?? 48));
  const practReq = Math.max(1, Number(input.practicumHoursRequired ?? 80));
  const practicumRemainingHours = Math.max(0, practReq - practDone);

  return {
    subjectCode: spec.subjectCode,
    subjectName: spec.subjectName,
    canEnrollCourse,
    canTakeFinalExam,
    missingRegular,
    missingApproved,
    earnedCredits,
    careerCredits,
    degreeCompletionPct,
    practicumRemainingHours,
    verdictLabel: canTakeFinalExam
      ? 'Habilitado para cursar y rendir examen final'
      : canEnrollCourse
      ? `Habilitado a cursar · Debe aprobar finales previos (${missingApproved.join(', ')}) para rendir final`
      : `Bloqueado por correlativas pendientes (${missingRegular.join(', ')})`,
  };
}

export function evaluateAcademicDirectorAlertsPure(input: {
  scopeLabel: string;
  attendanceAvgPct: number;
  curricularCoveragePct: number;
  pendingTopicsCount: number;
  daysSinceLastFeedback: number;
  enrolledCount?: number;
  retainedCount?: number;
  promotedCount?: number;
}) {
  const attendance = Math.min(100, Math.max(0, Number(input.attendanceAvgPct || 0)));
  const coverage = Math.min(100, Math.max(0, Number(input.curricularCoveragePct || 0)));
  const pendingTopics = Math.max(0, Math.round(Number(input.pendingTopicsCount || 0)));
  const feedbackDelay = Math.max(0, Math.round(Number(input.daysSinceLastFeedback || 0)));

  const triggeredRules: Array<{ rule: string; detail: string; weight: number }> = [];
  if (attendance < STAGE11_DIRECTOR_ALERT_RULES.minAttendanceAlertPct) {
    triggeredRules.push({
      rule: `Asistencia < ${STAGE11_DIRECTOR_ALERT_RULES.minAttendanceAlertPct}%`,
      detail: `Asistencia actual ${attendance}%: activar contacto con tutoría y familias.`,
      weight: 35,
    });
  }
  if (coverage < STAGE11_DIRECTOR_ALERT_RULES.minCurricularCoverageAlertPct) {
    triggeredRules.push({
      rule: `Cobertura curricular < ${STAGE11_DIRECTOR_ALERT_RULES.minCurricularCoverageAlertPct}%`,
      detail: `Cobertura dictada ${coverage}%: coordinar plan de intensificación.`,
      weight: 30,
    });
  }
  if (pendingTopics >= STAGE11_DIRECTOR_ALERT_RULES.maxPendingTopicsWarning) {
    triggeredRules.push({
      rule: `Temas pendientes ≥ ${STAGE11_DIRECTOR_ALERT_RULES.maxPendingTopicsWarning}`,
      detail: `${pendingTopics} unidades/núcleos postergados en el período.`,
      weight: 20,
    });
  }
  if (feedbackDelay >= STAGE11_DIRECTOR_ALERT_RULES.maxDaysWithoutFeedbackWarning) {
    triggeredRules.push({
      rule: `Sin devolución docente ≥ ${STAGE11_DIRECTOR_ALERT_RULES.maxDaysWithoutFeedbackWarning} días`,
      detail: `${feedbackDelay} días sin registro de devolución formativa.`,
      weight: 15,
    });
  }

  const riskScore = Math.min(100, triggeredRules.reduce((acc, r) => acc + r.weight, 0));
  const alertTier: 'Óptimo' | 'Atención Preventiva' | 'Prioritario Dirección' =
    riskScore >= 50 ? 'Prioritario Dirección' : riskScore >= 20 ? 'Atención Preventiva' : 'Óptimo';

  const enrolled = Math.max(1, Number(input.enrolledCount || 120));
  const retained = Math.min(enrolled, Math.max(0, Number(input.retainedCount ?? Math.round(enrolled * 0.95))));
  const promoted = Math.min(retained, Math.max(0, Number(input.promotedCount ?? Math.round(retained * 0.92))));

  return {
    scopeLabel: input.scopeLabel || 'Cohorte Institucional',
    alertTier,
    riskScore,
    triggeredRules,
    retentionRatePct: Math.round((retained / enrolled) * 100),
    promotionRatePct: Math.round((promoted / enrolled) * 100),
    explainabilitySummary:
      triggeredRules.length === 0
        ? 'Sin alertas activas: todos los umbrales pedagógicos y de asistencia se encuentran dentro de rango esperado.'
        : triggeredRules.map((r) => `[${r.rule}] ${r.detail}`).join(' | '),
    deterministicNotice: STAGE11_LOCAL_ANALYTICS_NOTICE,
  };
}

export function computeStage11DerivedMetricsPure(
  ax11Code: string,
  payload: Record<string, unknown>
): Stage11DerivedMetrics {
  const cap = getStage11Capability(ax11Code);
  if (!cap) {
    return {
      severity: 'ok',
      summaryLabel: 'Registro académico',
      computedValues: {},
      disclaimer: STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
    };
  }

  if (cap.calculatorKind === 'curricular_comparator') {
    const res = evaluateCurricularComparatorPure({
      subjectLabel: String(payload.subjectName || payload.subjectPeriod || payload.curricularArea || cap.title),
      plannedClasses: Number(payload.plannedClasses || payload.plannedClassesCount || 20),
      taughtClasses: Number(payload.taughtClasses || payload.classesDelivered || 18),
      plannedTopics: Number(payload.plannedTopics || payload.plannedUnitsCount || payload.plannedUnits || 10),
      taughtTopics: Number(payload.taughtTopics || payload.completedUnits || 9),
      recoveryWeeksAvailable: Number(payload.recoveryWeeks || 2),
      deviationCause: String(payload.mainDeviationCause || ''),
    });
    return {
      severity: res.status === 'Requiere plan de recuperación' ? 'alert' : res.status === 'Desvío moderado' ? 'warning' : 'ok',
      summaryLabel: `Cobertura ${res.topicCoveragePct}% · ${res.status}`,
      computedValues: {
        topicCoveragePct: res.topicCoveragePct,
        classCoveragePct: res.classCoveragePct,
        pendingTopics: res.pendingTopics,
      },
      disclaimer: STAGE11_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (cap.calculatorKind === 'rubric_trajectory') {
    const scores = [
      Number(payload.criterion1Score ?? payload.currentScore ?? payload.period2Score ?? payload.competencyAvgPct ?? payload.groupProductScore ?? 82),
      Number(payload.criterion2Score ?? payload.currentScore ?? payload.collaborationScore ?? 84),
      Number(payload.criterion3Score ?? payload.currentScore ?? 80),
      Number(payload.criterion4Score ?? payload.currentScore ?? 82),
    ];
    const res = evaluateRubricAndTrajectoryPure({
      studentName: String(payload.comparisonScope || payload.rubricName || 'Estudiante'),
      presetName: String(payload.presetId || ''),
      criterionScores: scores,
      previousPeriodAvgPct: payload.period1Score !== undefined ? Number(payload.period1Score) : payload.baselineScore !== undefined ? Number(payload.baselineScore) : undefined,
      attendancePct: Number(payload.attendancePct ?? 92),
    });
    return {
      severity: res.finalScorePct < 60 ? 'alert' : res.finalScorePct < 75 ? 'warning' : 'ok',
      summaryLabel: `${res.achievementTier} (${res.finalScorePct}%)`,
      computedValues: {
        finalScorePct: res.finalScorePct,
        deltaPct: res.deltaPct,
      },
      disclaimer: STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
    };
  }

  if (cap.calculatorKind === 'support_inclusion_plan') {
    const res = evaluateStudentSupportAndInclusionPure({
      studentName: String(payload.tutorAssigned || payload.ppiScope || 'Estudiante'),
      attendancePct: Number(payload.attendancePct ?? 90),
      missingAssignments: Number(payload.missingAssignments ?? 0),
      duaAxesSelected: [String(payload.duaAxis || 'Presentación')],
      guardianConsentVerified: Boolean(payload.guardianConsentVerified ?? payload.familyCoSigned ?? payload.familyNotified ?? true),
      isMinor: true,
    });
    return {
      severity: res.needsOrientationReview ? 'warning' : res.consentComplete ? 'ok' : 'alert',
      summaryLabel: res.readinessStatus,
      computedValues: {
        needsOrientationReview: res.needsOrientationReview,
        consentComplete: res.consentComplete,
      },
      disclaimer: STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
    };
  }

  if (cap.calculatorKind === 'tertiary_correlativity_credits') {
    const regList = String(payload.regularSubjectsList || payload.requiredRegularCodes || 'PEF-101, PEF-102, PEF-201').split(',');
    const appList = String(payload.approvedSubjectsList || payload.requiredApprovedCodes || 'PEF-101, PEF-102').split(',');
    const res = evaluateTertiaryCorrelativityAndCreditsPure({
      targetSubjectCode: String(payload.targetSubjectCode || payload.subjectCode || payload.courseCode || 'PEF-301'),
      regularSubjects: regList,
      approvedSubjects: appList,
      requiredCareerCredits: Number(payload.requiredTotalCredits || payload.requiredCredits || payload.totalCreditsRequired || 64),
      practicumHoursDone: Number(payload.hoursLogged ?? 48),
      practicumHoursRequired: Number(payload.hoursRequired ?? 80),
    });
    return {
      severity: !res.canEnrollCourse ? 'alert' : !res.canTakeFinalExam ? 'warning' : 'ok',
      summaryLabel: `${res.verdictLabel} (${res.degreeCompletionPct}% plan)`,
      computedValues: {
        canEnrollCourse: res.canEnrollCourse,
        canTakeFinalExam: res.canTakeFinalExam,
        degreeCompletionPct: res.degreeCompletionPct,
      },
      disclaimer: STAGE11_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (cap.calculatorKind === 'director_compliance_alerts') {
    const res = evaluateAcademicDirectorAlertsPure({
      scopeLabel: String(payload.targetCourseOrCohort || payload.scopeSummary || payload.supervisionPeriod || cap.title),
      attendanceAvgPct: Number(payload.attendanceAvgPct ?? payload.avgAttendancePct ?? 90),
      curricularCoveragePct: Number(payload.curricularCoveragePct ?? payload.plansOnTimePct ?? 88),
      pendingTopicsCount: Number(payload.pendingTopicsCount ?? 0),
      daysSinceLastFeedback: Number(payload.daysSinceLastFeedback ?? 5),
      enrolledCount: Number(payload.enrolledStudents ?? payload.initialEnrollment ?? 120),
      retainedCount: Number(payload.retainedStudents ?? 114),
      promotedCount: Number(payload.promotedStudents ?? 108),
    });
    return {
      severity: res.alertTier === 'Prioritario Dirección' ? 'alert' : res.alertTier === 'Atención Preventiva' ? 'warning' : 'ok',
      summaryLabel: `${res.alertTier} (Riesgo ${res.riskScore}/100)`,
      computedValues: {
        riskScore: res.riskScore,
        retentionRatePct: res.retentionRatePct,
        promotionRatePct: res.promotionRatePct,
      },
      disclaimer: STAGE11_LOCAL_ANALYTICS_NOTICE,
    };
  }

  return {
    severity: 'ok',
    summaryLabel: `${cap.title} · Registrado`,
    computedValues: {},
    disclaimer: STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
  };
}

// =========================================================================
// WORKFLOW, LOCK, ADDITIVE AMENDMENTS & ACCESS AUDIT
// =========================================================================

export function transitionStage11WorkflowPure(params: {
  record: Stage11Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage11Record; error?: string } {
  const { record, nextStatus, actorUid, actorName, actorRole, actorAx02Code } = params;
  if (record.isLocked) {
    return { ok: false, error: 'Registro bloqueado tras cierre/aprobación. Agregue una enmienda aditiva.' };
  }
  const cap = getStage11Capability(record.ax11Code);
  if (!cap) return { ok: false, error: 'Función no encontrada.' };
  if (!canWriteStage11RecordPure({ uid: actorUid, institutionId: record.institutionId, role: actorRole, ax02Code: actorAx02Code }, cap)) {
    return { ok: false, error: 'El rol actual no tiene permisos para modificar el estado de este registro.' };
  }
  if (!cap.workflowStates.includes(nextStatus)) {
    return { ok: false, error: `Estado inválido (${nextStatus}) para ${cap.title}.` };
  }

  const leadershipOnlyState = nextStatus === 'Aprobado' || nextStatus === 'Cerrado';
  if (cap.requiresLeadershipApproval && leadershipOnlyState && !isLeadershipStage11Pure(actorRole, actorAx02Code)) {
    return { ok: false, error: `Solo Dirección Académica o Rectoría puede aprobar o cerrar ${cap.title}.` };
  }

  const nowISO = new Date().toISOString();
  const updated: Stage11Record = {
    ...record,
    status: nextStatus,
    leadershipApproved: nextStatus === 'Aprobado' || nextStatus === 'Cerrado' ? true : record.leadershipApproved,
    approvedByName: nextStatus === 'Aprobado' ? actorName : record.approvedByName,
    versionNumber: record.versionNumber + 1,
    history: [
      {
        id: `h11_${Date.now()}`,
        atISO: nowISO,
        actorUid,
        actorName,
        actorRole,
        action: 'TRANSICION_ESTADO',
        summary: `Estado actualizado de "${record.status}" a "${nextStatus}"`,
      },
      ...record.history,
    ].slice(0, 30),
    updatedAtISO: nowISO,
  };
  return { ok: true, record: updated };
}

export function closeAndLockStage11RecordPure(params: {
  record: Stage11Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage11Record; error?: string } {
  const { record, actorUid, actorName, actorRole, actorAx02Code } = params;
  if (record.isLocked) return { ok: false, error: 'El registro ya se encuentra cerrado y bloqueado.' };
  const cap = getStage11Capability(record.ax11Code);
  if (!cap) return { ok: false, error: 'Función inválida.' };

  if (isDerivedViewerStage11Pure(actorAx02Code)) {
    return { ok: false, error: 'Rol derivante externo de solo lectura no puede bloquear registros.' };
  }
  if (cap.requiresLeadershipApproval && !isLeadershipStage11Pure(actorRole, actorAx02Code)) {
    return { ok: false, error: `El cierre bloqueado de ${cap.title} requiere autorización de Dirección Académica.` };
  }
  if (!canWriteStage11RecordPure({ uid: actorUid, institutionId: record.institutionId, role: actorRole, ax02Code: actorAx02Code }, cap)) {
    return { ok: false, error: 'Rol sin permisos para cerrar el registro.' };
  }

  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...record,
      status: 'Cerrado',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: actorName,
      leadershipApproved: cap.requiresLeadershipApproval ? true : record.leadershipApproved,
      versionNumber: record.versionNumber + 1,
      history: [
        {
          id: `lk11_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName,
          actorRole,
          action: 'CIERRE_BLOQUEADO',
          summary: `Registro cerrado y bloqueado contra sobrescritura por ${actorName}.`,
        },
        ...record.history,
      ].slice(0, 30),
      updatedAtISO: nowISO,
    },
  };
}

export function appendStage11CorrectionPure(params: {
  record: Stage11Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  reason: string;
  correctionText: string;
}): { ok: boolean; record?: Stage11Record; error?: string } {
  const { record, actorUid, actorName, actorRole, actorAx02Code, reason, correctionText } = params;
  if (!String(reason || '').trim() || !String(correctionText || '').trim()) {
    return { ok: false, error: 'Debe especificar motivo y texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE11.test(`${reason} ${correctionText}`)) {
    return { ok: false, error: 'La enmienda no puede contener diagnósticos clínicos ni prescripciones médicas.' };
  }
  const cap = getStage11Capability(record.ax11Code);
  if (!cap) return { ok: false, error: 'Función inválida.' };
  if (!canWriteStage11RecordPure({ uid: actorUid, institutionId: record.institutionId, role: actorRole, ax02Code: actorAx02Code }, cap)) {
    return { ok: false, error: 'Sin permisos para incorporar enmiendas en este registro.' };
  }

  const nowISO = new Date().toISOString();
  const entry: Stage11CorrectionEntry = {
    id: `corr11_${Date.now()}`,
    atISO: nowISO,
    actorUid,
    actorName,
    actorRole,
    reason: reason.trim(),
    correctionText: correctionText.trim(),
  };

  return {
    ok: true,
    record: {
      ...record,
      versionNumber: record.versionNumber + 1,
      corrections: [entry, ...(record.corrections || [])].slice(0, 25),
      history: [
        {
          id: `ch11_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName,
          actorRole,
          action: 'ENMIENDA_ADITIVA',
          summary: `Enmienda v${record.versionNumber + 1}: ${reason.trim()}`,
        },
        ...record.history,
      ].slice(0, 30),
      updatedAtISO: nowISO,
    },
  };
}

export function appendStage11AccessLogPure(
  record: Stage11Record,
  viewer: Stage11ViewerContext,
  action = 'LECTURA_REGISTRO'
): Stage11Record {
  const nowISO = new Date().toISOString();
  const log: Stage11AccessLogEntry = {
    id: `acc11_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: nowISO,
    viewerUid: viewer.uid,
    viewerRole: viewer.role,
    viewerAx02Code: viewer.ax02Code,
    action,
  };
  return {
    ...record,
    accessLogs: [log, ...(record.accessLogs || [])].slice(0, 40),
  };
}

// =========================================================================
// BATCH PREVIEW, MINIMIZED EXPORT & ANALYTICS
// =========================================================================

export interface Stage11BatchRowInput {
  title: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  studentName?: string;
  payload: Record<string, unknown>;
}

export interface Stage11BatchPreviewResult {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  validRows: Array<{ rowNumber: number; title: string; payload: Record<string, unknown> }>;
  invalidRows: Array<{ rowNumber: number; title: string; errors: string[] }>;
}

export function buildStage11BatchPreviewPure(params: {
  ax11Code: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  rows: Stage11BatchRowInput[];
}): Stage11BatchPreviewResult {
  const cap = getStage11Capability(params.ax11Code);
  const validRows: Stage11BatchPreviewResult['validRows'] = [];
  const invalidRows: Stage11BatchPreviewResult['invalidRows'] = [];

  params.rows.forEach((row, index) => {
    const rowNumber = index + 1;
    if (!cap) {
      invalidRows.push({ rowNumber, title: row.title || `Fila ${rowNumber}`, errors: ['Función inválida.'] });
      return;
    }
    const mergedPayload = {
      ...row.payload,
      sedeName: row.sedeName || 'Sede Central',
      disciplineOrService: row.disciplineOrService || cap.title,
      responsibleName: row.responsibleName || 'Docente Titular',
      studentName: row.studentName || '',
    };
    const check = validateStage11DraftPure({
      cap,
      payload: mergedPayload,
      actorRole: params.actorRole,
      actorAx02Code: params.actorAx02Code,
      sedeName: mergedPayload.sedeName,
      disciplineOrService: mergedPayload.disciplineOrService,
      responsibleName: mergedPayload.responsibleName,
    });
    if (check.ok) {
      validRows.push({ rowNumber, title: row.title || `${cap.code} #${rowNumber}`, payload: mergedPayload });
    } else {
      invalidRows.push({ rowNumber, title: row.title || `${cap.code} #${rowNumber}`, errors: check.errors });
    }
  });

  return {
    totalRows: params.rows.length,
    validCount: validRows.length,
    invalidCount: invalidRows.length,
    validRows,
    invalidRows,
  };
}

export function buildMinimizedStage11ExportPure(
  records: Stage11Record[],
  viewer: Stage11ViewerContext
): Array<Record<string, string | number | boolean>> {
  return records
    .map((r) => sanitizeStage11RecordForViewerPure(r, viewer))
    .filter((r): r is Stage11Record => Boolean(r))
    .map((r) => ({
      codigo: r.ax11Code,
      categoria: r.categoryId,
      sede: r.sedeName,
      espacioONivel: r.disciplineOrService,
      responsable: r.responsibleName,
      estudiante: r.studentName ? r.studentName : 'General / Curso',
      dniEnmascarado: r.studentDniMasked || '-',
      estado: r.status,
      resumenCalculado: r.derivedMetrics?.summaryLabel || '-',
      bloqueado: Boolean(r.isLocked),
      actualizadoISO: r.updatedAtISO.slice(0, 10),
    }));
}

export function computeStage11AnalyticsPure(records: Stage11Record[]) {
  const totalRecords = records.length;
  const lockedCount = records.filter((r) => r.isLocked).length;
  const alertCount = records.filter((r) => r.derivedMetrics?.severity === 'alert').length;
  const warningCount = records.filter((r) => r.derivedMetrics?.severity === 'warning').length;
  const orientationCount = records.filter((r) => r.privacyTier === 'orientation_inclusion_restricted').length;
  const categoriesCovered = new Set(records.map((r) => r.categoryId)).size;

  const byCategory = Object.entries(
    records.reduce<Record<string, number>>((acc, r) => {
      acc[r.categoryId] = (acc[r.categoryId] || 0) + 1;
      return acc;
    }, {})
  ).map(([categoryId, count]) => ({ categoryId, count }));

  return {
    totalRecords,
    lockedCount,
    alertCount,
    warningCount,
    orientationCount,
    categoriesCovered,
    byCategory,
    capabilitiesTotal: ATHLONIX_STAGE11_CAPABILITIES.length,
  };
}

// =========================================================================
// DEV SEEDS (SEPARATED BY INSTITUTION & ROLE)
// =========================================================================

export function buildDevSeedStage11Records(institutionId: string): Stage11Record[] {
  const nowISO = new Date().toISOString();
  const isTertiary = institutionId.includes('terciario') || institutionId.includes('academia');
  const sedeDefault = isTertiary ? 'Sede Campus Terciario' : 'Sede Colegio Central';

  const mk = (
    idSuffix: string,
    ax11Code: string,
    sedeName: string,
    disciplineOrService: string,
    responsibleName: string,
    payload: Record<string, unknown>,
    opts?: {
      studentId?: string;
      studentName?: string;
      studentDni?: string;
      studentUid?: string;
      guardianUid?: string;
      isMinor?: boolean;
      guardianVerified?: boolean;
      guardianConsentVerified?: boolean;
      status?: string;
      isLocked?: boolean;
    }
  ): Stage11Record => {
    const cap = getStage11Capability(ax11Code)!;
    const derivedMetrics = computeStage11DerivedMetricsPure(ax11Code, payload);
    return {
      id: `seed11_${institutionId}_${idSuffix}`,
      institutionId,
      ax11Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      disciplineOrService,
      responsibleName,
      studentId: opts?.studentId,
      studentName: opts?.studentName,
      studentDniMasked: opts?.studentDni ? maskDniStage11Pure(opts.studentDni) : undefined,
      studentUid: opts?.studentUid,
      guardianUid: opts?.guardianUid,
      status: opts?.status || cap.workflowStates[1] || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(opts?.isMinor),
      guardianVerified: Boolean(opts?.guardianVerified),
      guardianConsentVerified: Boolean(opts?.guardianConsentVerified),
      leadershipApproved: opts?.status === 'Aprobado' || Boolean(opts?.isLocked),
      orientationReferralRequired: Boolean(derivedMetrics.computedValues.needsOrientationReview),
      isLocked: Boolean(opts?.isLocked),
      payload,
      derivedMetrics,
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `seedh11_${idSuffix}`,
          atISO: nowISO,
          actorUid: 'seed_system',
          actorName: responsibleName,
          actorRole: 'Profesor',
          action: 'SEMILLA_DESARROLLO',
          summary: `${cap.code} · ${cap.title}`,
        },
      ],
      createdByUid: 'seed_system',
      createdByName: responsibleName,
      createdByRole: 'Profesor',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
  };

  return [
    mk('cur_cmp', 'AX-11-010', sedeDefault, isTertiary ? 'Didáctica I · 2° Año' : 'Matemática · 3° Año A', 'Prof. Elena Ríos', {
      subjectPeriod: isTertiary ? 'Didáctica I · 1° Cuatr.' : 'Matemática · 2° Trim.',
      plannedClasses: 24,
      taughtClasses: 20,
      plannedTopics: 10,
      taughtTopics: 8,
      mainDeviationCause: 'Intensificación de saberes previos',
    }),
    mk('doc_libro', 'AX-11-011', sedeDefault, isTertiary ? 'Anatomía Funcional' : 'Biología · 3° Año B', 'Prof. Martín Vega', {
      classDateISO: nowISO.slice(0, 10),
      courseLabel: isTertiary ? 'PEF 1° Año Com. A' : '3° Año B · Biología',
      classNumber: 18,
      topicTitle: 'Sistemas de palancas y biomecánica básica aplicada',
      classObservation: 'Guía práctica completada con maquetas en grupos de 4.',
    }),
    mk(
      'eval_tray',
      'AX-11-028',
      sedeDefault,
      'Trayectoria 2° Trimestre',
      'Tutora Laura Méndez',
      {
        periodLabel: '2° Trimestre',
        attendancePct: 94,
        competencyAvgPct: 84,
        descriptiveNarrative: 'Demuestra autonomía en la entrega de trabajos prácticos y sólida argumentación en proyectos grupales.',
      },
      {
        studentId: 'stu_valenzuela_01',
        studentName: 'Sofía Valenzuela',
        studentDni: '45890123',
        guardianUid: 'uid_tutor_valenzuela',
        isMinor: true,
        guardianVerified: true,
        guardianConsentVerified: true,
      }
    ),
    mk(
      'inc_res',
      'AX-11-055',
      sedeDefault,
      'Convivencia · Nivel Secundario',
      'Preceptora Ana Torres',
      {
        incidentDateISO: nowISO.slice(0, 10),
        severityLevel: 'Leve / Formativo',
        factualDescription: 'Desacuerdo verbal durante recreo resuelto con mediación preventiva; se cita a familia según protocolo.',
        guardianNotified: true,
      },
      {
        studentId: 'stu_valenzuela_01',
        studentName: 'Sofía Valenzuela',
        studentDni: '45890123',
        guardianUid: 'uid_tutor_valenzuela',
        isMinor: true,
        guardianVerified: true,
        guardianConsentVerified: true,
      }
    ),
    mk('sup_corr', 'AX-11-076', sedeDefault, 'Profesorado de Educación Física', 'Sec. Acad. Lucía Pardo', {
      targetSubjectCode: 'PEF-301 · Práctica Docente I en Nivel Primario',
      regularSubjectsList: 'PEF-101, PEF-102, PEF-201',
      approvedSubjectsList: 'PEF-101, PEF-102',
      requiredTotalCredits: 64,
    }),
    mk(
      'incl_ppi',
      'AX-11-082',
      sedeDefault,
      'Equipo de Orientación & Inclusión',
      'Lic. EOE Camila Paz',
      {
        ppiScope: '3° Año A · Lengua y Matemática',
        prioritizedGoals: 'Consignas segmentadas paso a paso y tiempo adicional (+30%) en evaluaciones integradoras.',
        reviewCycleDateISO: '2026-09-15',
        familyCoSigned: true,
        duaAxis: 'Presentación',
      },
      {
        studentId: 'stu_benitez_02',
        studentName: 'Tomás Benítez',
        studentDni: '46112890',
        guardianUid: 'uid_tutor_benitez',
        isMinor: true,
        guardianVerified: true,
        guardianConsentVerified: true,
        status: 'Aprobado',
      }
    ),
    mk('dir_alert', 'AX-11-092', sedeDefault, 'Dirección Académica', 'Director Académico R. Salas', {
      targetCourseOrCohort: '3° Año B · Turno Mañana',
      attendanceAvgPct: 73,
      curricularCoveragePct: 68,
      pendingTopicsCount: 4,
      daysSinceLastFeedback: 15,
    }),
  ];
}
