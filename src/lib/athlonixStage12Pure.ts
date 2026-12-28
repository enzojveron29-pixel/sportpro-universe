import {
  ATHLONIX_STAGE12_CAPABILITIES,
  type Ax12CapabilityProfile,
  type Ax12CategoryId,
  STAGE12_CATEGORY_DROPOUT_RULES,
  STAGE12_COMPETENCY_RUBRICS,
  STAGE12_LOCAL_ANALYTICS_NOTICE,
  STAGE12_MANDATORY_STAFF_MATRIX,
  STAGE12_NON_CLINICAL_BOUNDARY_NOTICE,
  type Stage12PrivacyTier,
  type Stage12ProtectionLevel,
  getStage12Capability,
} from '../data/athlonixStage12Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export { STAGE12_LOCAL_ANALYTICS_NOTICE, STAGE12_NON_CLINICAL_BOUNDARY_NOTICE };

export interface Stage12HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage12CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage12AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage12DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage12Record {
  id: string;
  institutionId: string;
  ax12Code: string;
  categoryId: Ax12CategoryId;
  sedeName: string;
  disciplineOrService: string;
  responsibleName: string;
  courseCode?: string;
  cohortCode?: string;
  participantId?: string;
  participantName?: string;
  participantUid?: string;
  participantDniMasked?: string;
  guardianUid?: string;
  credentialCode?: string;
  credentialKind?: 'aprobacion_competencias' | 'constancia_asistencia' | 'microcredencial' | 'ninguno';
  credentialStatus?: 'Vigente' | 'Por Vencer' | 'Vencido' | 'Revocado' | 'Rectificada';
  expiresAtISO?: string;
  status: string;
  privacyTier: Stage12PrivacyTier;
  protectionLevel: Stage12ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  leadershipApproved?: boolean;
  clinicalSourceValidated?: boolean;
  bibliographicSource?: string;
  approvedByName?: string;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage12DerivedMetrics;
  versionNumber: number;
  corrections: Stage12CorrectionEntry[];
  accessLogs: Stage12AccessLogEntry[];
  history: Stage12HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage12ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage12AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE12 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|psiqui[aá]trico|nutricional|kin[eé]sico)|prescripci[oó]n\s+(m[eé]dica|cl[ií]nica)|dieta\s+cl[ií]nica\s+autom[aá]tica|tratamiento\s+(cl[ií]nico|farmacol[oó]gico|terap[eé]utico\s+autom[aá]tico)|receta\s+m[eé]dica|medicaci[oó]n\s+indicada|patolog[ií]a\s+diagnosticada)/i;

const LEADERSHIP_ROLES_STAGE12: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const TRAINING_STAFF_ROLES_STAGE12: string[] = [
  ...LEADERSHIP_ROLES_STAGE12,
  'Profesor',
  'Entrenador',
  'Director Técnico (DT)',
  'Preparador Físico',
];

const HEALTH_CLINICAL_ROLES_STAGE12: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
  'Fisioterapeuta',
  'Nutricionista',
];

const PARTICIPANT_ROLES_STAGE12: string[] = [
  'Alumno',
  'Atleta/Deportista',
  'Cliente',
  'Usuario general',
];

export function isDerivedViewerStage12Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage12Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage12Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-001' ||
    ax02Code === 'AX-02-002' ||
    ax02Code === 'AX-02-003' ||
    ax02Code === 'AX-02-005' ||
    ax02Code === 'AX-02-007' ||
    ax02Code === 'AX-02-061' ||
    ax02Code === 'AX-02-062' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE12.includes(role);
}

export function isTrainingStaffStage12Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage12Pure(ax02Code)) return false;
  if (ax02Code && /^AX-02-0(6[1-9]|70|2[1-9]|3[0-9]|40)$/.test(ax02Code)) {
    return true;
  }
  return TRAINING_STAFF_ROLES_STAGE12.includes(role);
}

export function isClinicalTrainingAuthorizedStage12Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage12Pure(ax02Code)) return false;
  if (ax02Code && ['AX-02-047', 'AX-02-053', 'AX-02-054', 'AX-02-055', 'AX-02-056', 'AX-02-058', 'AX-02-059', 'AX-02-060'].includes(ax02Code)) {
    return false;
  }
  if (ax02Code && /^AX-02-0(4[1-6]|4[89]|5[012]|57)$/.test(ax02Code)) {
    return true;
  }
  return HEALTH_CLINICAL_ROLES_STAGE12.includes(role);
}

export function isParticipantStage12Pure(role: string): boolean {
  return PARTICIPANT_ROLES_STAGE12.includes(role);
}

export function maskDniStage12Pure(rawDni?: string): string {
  const digits = String(rawDni || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 3) return `•••${digits}`;
  return `••••${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage12Pure(url?: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  return /^https:\/\/[a-zA-Z0-9.-]+/.test(trimmed);
}

export function evaluateStage12AccessPure(
  record: Stage12Record,
  viewer: Stage12ViewerContext
): Stage12AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otra institución.',
    };
  }

  if (isDerivedViewerStage12Pure(viewer.ax02Code)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Rol derivante externo (AX-02-098) sin acceso al centro de capacitación interno.',
    };
  }

  if (isLeadershipStage12Pure(viewer.role, viewer.ax02Code)) {
    return { allowed: true, readOnly: false, redactedPrivateFields: false };
  }

  if (record.privacyTier === 'training_center_leadership_private') {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Registro exclusivo de Dirección, Secretaría Académica o RRHH.',
    };
  }

  if (record.privacyTier === 'clinical_continuing_ed_restricted') {
    if (record.ax12Code === 'AX-12-086') {
      if (isClinicalTrainingAuthorizedStage12Pure(viewer.role, viewer.ax02Code)) {
        return { allowed: true, readOnly: false, redactedPrivateFields: false };
      }
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Actualización kinésica reservada exclusivamente a profesionales matriculados de Salud.',
      };
    }
    if (isClinicalTrainingAuthorizedStage12Pure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: true, redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Material técnico restringido al personal habilitado.',
    };
  }

  if (record.privacyTier === 'tutoring_dropout_restricted') {
    const isSafeguardingCourse = record.ax12Code === 'AX-12-084';
    const isIncident = record.ax12Code === 'AX-12-045';
    if (isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code) || isClinicalTrainingAuthorizedStage12Pure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (!isIncident && !isSafeguardingCourse && isParticipantStage12Pure(viewer.role)) {
      const matchesOwner =
        record.createdByUid === viewer.uid ||
        record.participantUid === viewer.uid ||
        record.guardianUid === viewer.uid;
      if (matchesOwner && (!record.isMinor || record.guardianConsentVerified === true)) {
        return { allowed: true, readOnly: true, redactedPrivateFields: false };
      }
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Registro reservado de tutoría, deserción o seguridad en prácticas.',
    };
  }

  if (record.privacyTier === 'instructor_cohort_notes') {
    if (isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code) || isClinicalTrainingAuthorizedStage12Pure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (
      record.createdByUid === viewer.uid ||
      record.participantUid === viewer.uid
    ) {
      return { allowed: true, readOnly: true, redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Notas internas de instructores y evaluadores.',
    };
  }

  // training_participant_shared
  if (record.isMinor && !record.guardianConsentVerified && isParticipantStage12Pure(viewer.role)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Participación de menor pendiente de verificación y consentimiento del responsable legal.',
    };
  }

  if (isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code) || isClinicalTrainingAuthorizedStage12Pure(viewer.role, viewer.ax02Code)) {
    return { allowed: true, readOnly: false, redactedPrivateFields: false };
  }

  return {
    allowed: true,
    readOnly: record.createdByUid !== viewer.uid,
    redactedPrivateFields: true,
  };
}

export function canWriteStage12RecordPure(
  viewer: Stage12ViewerContext,
  cap: Ax12CapabilityProfile
): boolean {
  if (isDerivedViewerStage12Pure(viewer.ax02Code)) return false;
  if (isLeadershipStage12Pure(viewer.role, viewer.ax02Code)) return true;

  if (cap.privacyTier === 'training_center_leadership_private') {
    return false;
  }

  if (cap.privacyTier === 'clinical_continuing_ed_restricted') {
    return isClinicalTrainingAuthorizedStage12Pure(viewer.role, viewer.ax02Code);
  }

  if (cap.privacyTier === 'tutoring_dropout_restricted') {
    if (cap.code === 'AX-12-045' || cap.code === 'AX-12-059') {
      return false;
    }
    return isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code);
  }

  if (cap.privacyTier === 'instructor_cohort_notes') {
    if (cap.code === 'AX-12-033') {
      return (
        isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code) ||
        cap.allowedRoles.includes(viewer.role as SportProRole)
      );
    }
    return isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code);
  }

  return (
    isTrainingStaffStage12Pure(viewer.role, viewer.ax02Code) ||
    cap.allowedRoles.includes(viewer.role as SportProRole)
  );
}

export function sanitizeStage12RecordForViewerPure(
  record: Stage12Record,
  viewer: Stage12ViewerContext
): Stage12Record | null {
  const access = evaluateStage12AccessPure(record, viewer);
  if (!access.allowed) return null;

  if (!access.redactedPrivateFields) {
    return record;
  }

  return {
    ...record,
    participantDniMasked: record.participantDniMasked
      ? maskDniStage12Pure(record.participantDniMasked)
      : undefined,
    accessLogs: [],
  };
}

export interface Stage12DraftValidationInput {
  cap: Ax12CapabilityProfile;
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
  existingRecords?: Stage12Record[];
  courseCode?: string;
  cohortCode?: string;
  participantName?: string;
  credentialCode?: string;
  credentialKind?: Stage12Record['credentialKind'];
}

export function validateStage12DraftPure(input: Stage12DraftValidationInput): {
  ok: boolean;
  errors: string[];
  clinicalSourceValidated: boolean;
} {
  const errors: string[] = [];

  if (isDerivedViewerStage12Pure(input.actorAx02Code)) {
    errors.push('Rol derivante externo (AX-02-098) no tiene permisos de escritura en Etapa 12.');
  }
  if (!String(input.sedeName || '').trim()) {
    errors.push('Debe seleccionar una sede o espacio operativo.');
  }
  if (!String(input.disciplineOrService || '').trim()) {
    errors.push('Debe indicar la disciplina, área o trayecto formativo.');
  }
  if (!String(input.responsibleName || '').trim()) {
    errors.push('Debe asignar un responsable de la actividad.');
  }

  for (const field of input.cap.fields) {
    if (!field.required) continue;
    const rawVal = input.payload[field.key];
    if (field.type === 'checkbox') {
      if (rawVal !== true) {
        errors.push(`Debe confirmar "${field.label}".`);
      }
    } else if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') {
      errors.push(`El campo "${field.label}" es obligatorio.`);
    }
  }

  const allText = Object.values(input.payload)
    .map((v) => (typeof v === 'string' ? v : ''))
    .join(' ');
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE12.test(allText)) {
    errors.push(
      'Restricción de seguridad: el módulo de capacitación no permite emitir diagnósticos clínicos, prescripciones médicas ni dietas terapéuticas automáticas.'
    );
  }

  if (input.mediaUrl && !isHttpsMediaUrlStage12Pure(input.mediaUrl)) {
    errors.push('Las URLs de materiales o evidencias deben comenzar con https://.');
  }

  if (input.isMinor) {
    if (!input.guardianVerified || !input.guardianConsentVerified) {
      errors.push(
        'Control obligatorio de menores: requiere responsable legal verificado y consentimiento expreso antes de guardar.'
      );
    }
  }

  let clinicalSourceValidated = false;
  if (input.cap.requiresClinicalSourceValidation) {
    const source = String(input.payload.bibliographicSource || '').trim();
    const validator = String(
      input.payload.validatedByLicensedProf ||
        input.payload.validatedByNutritionist ||
        ''
    ).trim();
    if (!source || !validator) {
      errors.push(
        'Contenidos de kinesiología o nutrición deportiva requieren citar fuente verificable y especificar el profesional matriculado validador.'
      );
    } else {
      clinicalSourceValidated = true;
    }
    if (input.cap.code === 'AX-12-087' && !String(input.payload.estimationNote || '').trim()) {
      errors.push('Los contenidos nutricionales para staff deben explicitar su carácter estimativo referencial.');
    }
  }

  // Anti-duplication check for AX-12-061 / AX-12-065
  if (
    (input.cap.code === 'AX-12-061' || input.cap.code === 'AX-12-065') &&
    Array.isArray(input.existingRecords)
  ) {
    const targetPerson = String(
      input.participantName ||
        input.payload.participantName ||
        input.payload.participantIdOrName ||
        ''
    )
      .trim()
      .toLowerCase();
    const targetCohort = String(input.cohortCode || input.payload.cohortCode || '')
      .trim()
      .toLowerCase();
    const isReval = Boolean(input.payload.isRevalidation);
    if (targetPerson && targetCohort && !isReval) {
      const dup = input.existingRecords.find(
        (r) =>
          (r.ax12Code === 'AX-12-061' || r.ax12Code === 'AX-12-065') &&
          (r.participantName || String(r.payload?.participantName || ''))
            .trim()
            .toLowerCase() === targetPerson &&
          (r.cohortCode || String(r.payload?.cohortCode || '')).trim().toLowerCase() === targetCohort &&
          r.credentialStatus !== 'Revocado'
      );
      if (dup) {
        errors.push(
          `Control anti-duplicación (AX-12-065): ya existe una credencial emitida (${dup.credentialCode || dup.id}) para esta persona en la cohorte ${targetCohort}. Use reválida o rectificación.`
        );
      }
    }
  }

  // Attendance constancy vs approval separation (AX-12-064)
  if (input.cap.code === 'AX-12-064') {
    const docKind = String(input.payload.documentKind || '');
    const passed = Boolean(input.payload.assessmentPassed);
    if (docKind.includes('Aprobación') && !passed) {
      errors.push(
        'Separación asistencia vs. aprobación (AX-12-064): no puede emitir Certificado de Aprobación sin evaluaciones y práctica aprobadas. Emita Constancia de Asistencia.'
      );
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    clinicalSourceValidated,
  };
}

// ============================================================================
// FIVE DETERMINISTIC LOCAL CALCULATORS (ZERO PAID AI)
// ============================================================================

export function evaluateProgramHoursMatrixPure(input: {
  courseTitle: string;
  presencialHours: number;
  practiceHours: number;
  autonomousHours: number;
  minAttendancePct?: number;
  modulesCount?: number;
  hasSyllabusAndRubric?: boolean;
}) {
  const pres = Math.max(0, Number(input.presencialHours) || 0);
  const prac = Math.max(0, Number(input.practiceHours) || 0);
  const auto = Math.max(0, Number(input.autonomousHours) || 0);
  const totalHours = Math.round((pres + prac + auto) * 10) / 10;
  const syncPracticePct = totalHours > 0 ? Math.round(((pres + prac) / totalHours) * 100) : 0;
  const minAtt = Math.min(100, Math.max(50, Number(input.minAttendancePct ?? 75)));
  const minRequiredAttendanceHours = Math.round((pres + prac) * (minAtt / 100) * 10) / 10;
  const modules = Math.max(1, Number(input.modulesCount ?? 4));
  const avgHoursPerModule = Math.round((totalHours / modules) * 10) / 10;
  const academicPublishReady =
    totalHours >= 4 && pres + prac >= 2 && Boolean(input.hasSyllabusAndRubric ?? true);

  return {
    courseTitle: input.courseTitle,
    presencialHours: pres,
    practiceHours: prac,
    autonomousHours: auto,
    totalHours,
    syncPracticePct,
    minAttendancePct: minAtt,
    minRequiredAttendanceHours,
    modulesCount: modules,
    avgHoursPerModule,
    academicPublishReady,
    statusLabel: academicPublishReady ? 'Listo para Revisión Académica' : 'Completar Matriz Horaria y Rúbrica',
  };
}

export function evaluateAdmissionAndWaitlistPure(input: {
  cohortCode: string;
  maxCapacity: number;
  confirmedCount: number;
  diagnosticScorePct: number;
  minPassingDiagnosticPct?: number;
  prereqsMet: boolean;
  docsVerified: boolean;
  isMinor?: boolean;
  guardianConsentVerified?: boolean;
  baseFeeARS: number;
  scholarshipPct: number;
}) {
  const maxCap = Math.max(1, Number(input.maxCapacity) || 25);
  const confirmed = Math.max(0, Number(input.confirmedCount) || 0);
  const remainingSeats = Math.max(0, maxCap - confirmed);
  const occupancyPct = Math.min(100, Math.round((confirmed / maxCap) * 100));
  const diag = Math.min(100, Math.max(0, Number(input.diagnosticScorePct) || 0));
  const minDiag = Math.min(100, Math.max(0, Number(input.minPassingDiagnosticPct ?? 60)));
  const scholarshipPct = Math.min(100, Math.max(0, Number(input.scholarshipPct) || 0));
  const baseFee = Math.max(0, Number(input.baseFeeARS) || 0);
  const finalFeeARS = Math.round(baseFee * (1 - scholarshipPct / 100));

  const suggestedCommission =
    diag >= 80 ? 'Comisión Avanzada' : diag >= 55 ? 'Comisión Intermedia' : 'Comisión Nivelación Inicial';

  const blockers: string[] = [];
  if (input.isMinor && !input.guardianConsentVerified) {
    blockers.push('Falta verificación y consentimiento de responsable legal.');
  }
  if (!input.prereqsMet) {
    blockers.push('No cumple requisitos previos del curso.');
  }
  if (!input.docsVerified) {
    blockers.push('Documentación pendiente de validación.');
  }
  if (diag < minDiag) {
    blockers.push(`Diagnóstico (${diag}%) debajo del corte (${minDiag}%): requiere nivelación.`);
  }

  let admissionDecision:
    | 'Admitido Titular'
    | 'Lista de Espera por Cupo'
    | 'Vacante Condicionada'
    | 'Bloqueado Consentimiento Menor' = 'Admitido Titular';

  if (input.isMinor && !input.guardianConsentVerified) {
    admissionDecision = 'Bloqueado Consentimiento Menor';
  } else if (remainingSeats <= 0) {
    admissionDecision = 'Lista de Espera por Cupo';
  } else if (blockers.length > 0) {
    admissionDecision = 'Vacante Condicionada';
  }

  return {
    cohortCode: input.cohortCode,
    remainingSeats,
    occupancyPct,
    cohortClosedByQuota: remainingSeats <= 0,
    suggestedCommission,
    finalFeeARS,
    scholarshipSavingsARS: baseFee - finalFeeARS,
    admissionDecision,
    blockers,
  };
}

export function evaluateCompetencyRubricAndDropoutPure(input: {
  participantName: string;
  rubricPresetName?: string;
  criterionScores: number[];
  attendancePct: number;
  pendingDeliverables: number;
  daysInactive: number;
  criticalSafetyErrors?: number;
}) {
  const preset =
    STAGE12_COMPETENCY_RUBRICS.find((r) => r.name === input.rubricPresetName) ||
    STAGE12_COMPETENCY_RUBRICS[0];
  const scores = preset.criteria.map((c, idx) => {
    const val = Math.min(100, Math.max(0, Number(input.criterionScores[idx] ?? 75)));
    return {
      criterion: c.label,
      weightPct: c.weightPct,
      scorePct: val,
      weightedContribution: (val * c.weightPct) / 100,
    };
  });
  const totalScorePct = Math.round(
    scores.reduce((acc, s) => acc + s.weightedContribution, 0) * 10
  ) / 10;
  const safetyErrors = Math.max(0, Number(input.criticalSafetyErrors ?? 0));
  const passedRubric = totalScorePct >= preset.minPassingPct && safetyErrors === 0;

  const attendancePct = Math.min(100, Math.max(0, Number(input.attendancePct) || 0));
  const pending = Math.max(0, Number(input.pendingDeliverables) || 0);
  const inactiveDays = Math.max(0, Number(input.daysInactive) || 0);

  const triggeredRules: string[] = [];
  if (attendancePct < STAGE12_CATEGORY_DROPOUT_RULES.minAttendancePct) {
    triggeredRules.push(
      `Asistencia (${attendancePct}%) debajo del mínimo (${STAGE12_CATEGORY_DROPOUT_RULES.minAttendancePct}%).`
    );
  }
  if (pending > STAGE12_CATEGORY_DROPOUT_RULES.maxPendingDeliverables) {
    triggeredRules.push(
      `${pending} entregas vencidas (umbral máx. ${STAGE12_CATEGORY_DROPOUT_RULES.maxPendingDeliverables}).`
    );
  }
  if (inactiveDays > STAGE12_CATEGORY_DROPOUT_RULES.maxDaysInactive) {
    triggeredRules.push(
      `${inactiveDays} días sin actividad en aula (umbral máx. ${STAGE12_CATEGORY_DROPOUT_RULES.maxDaysInactive}d).`
    );
  }

  const dropoutRiskTier: 'Estable' | 'Seguimiento Tutorial' | 'Alerta Deserción' =
    triggeredRules.length >= 2
      ? 'Alerta Deserción'
      : triggeredRules.length === 1
        ? 'Seguimiento Tutorial'
        : 'Estable';

  return {
    participantName: input.participantName,
    rubricName: preset.name,
    minPassingPct: preset.minPassingPct,
    totalScorePct,
    passedRubric,
    needsRecoveryPlan: !passedRubric,
    safetyErrors,
    criteriaBreakdown: scores,
    dropoutRiskTier,
    triggeredRules,
    disclaimer: STAGE12_LOCAL_ANALYTICS_NOTICE,
  };
}

export function evaluateCredentialEligibilityAndVerifyPure(input: {
  institutionId: string;
  participantName: string;
  courseCode: string;
  cohortCode: string;
  attendancePct: number;
  minAttendancePct?: number;
  assessmentScorePct: number;
  minAssessmentPct?: number;
  practiceApproved: boolean;
  isRevalidation?: boolean;
  existingRecords?: Stage12Record[];
  lookupCode?: string;
}) {
  const minAtt = Number(input.minAttendancePct ?? 75);
  const minAssess = Number(input.minAssessmentPct ?? 70);
  const att = Math.min(100, Math.max(0, Number(input.attendancePct) || 0));
  const assess = Math.min(100, Math.max(0, Number(input.assessmentScorePct) || 0));

  const duplicateMatch = (input.existingRecords || []).find(
    (r) =>
      r.institutionId === input.institutionId &&
      (r.ax12Code === 'AX-12-061' || r.ax12Code === 'AX-12-065') &&
      (r.participantName || String(r.payload?.participantName || ''))
        .trim()
        .toLowerCase() === input.participantName.trim().toLowerCase() &&
      (r.cohortCode || String(r.payload?.cohortCode || '')).trim().toLowerCase() ===
        input.cohortCode.trim().toLowerCase() &&
      r.credentialStatus !== 'Revocado'
  );

  const duplicateBlocked = Boolean(duplicateMatch && !input.isRevalidation);
  const meetsAttendance = att >= minAtt;
  const meetsApproval = meetsAttendance && assess >= minAssess && input.practiceApproved;

  let eligibleDocumentType:
    | 'Certificado de Aprobación por Competencias'
    | 'Constancia de Asistencia (Sin Aprobación Evaluativa)'
    | 'No Elegible (Inasistencia)' = 'No Elegible (Inasistencia)';

  if (meetsApproval) {
    eligibleDocumentType = 'Certificado de Aprobación por Competencias';
  } else if (meetsAttendance) {
    eligibleDocumentType = 'Constancia de Asistencia (Sin Aprobación Evaluativa)';
  }

  const normalizedInst = input.institutionId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'ATHX';
  const normalizedCourse = input.courseCode.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'CUR';
  const nameHash = input.participantName
    .trim()
    .split('')
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 99991, 1007);
  const generatedCode = `CERT-${normalizedInst}-${normalizedCourse}-${String(nameHash).padStart(5, '0')}`;

  const lookupNormalized = String(input.lookupCode || '').trim().toUpperCase();
  const verifiedRecord = lookupNormalized
    ? (input.existingRecords || []).find(
        (r) =>
          (r.credentialCode || String(r.payload?.credentialCode || '')).trim().toUpperCase() ===
          lookupNormalized
      )
    : undefined;

  return {
    participantName: input.participantName,
    courseCode: input.courseCode,
    cohortCode: input.cohortCode,
    meetsAttendance,
    meetsApproval,
    duplicateBlocked,
    duplicateCode: duplicateMatch?.credentialCode,
    eligibleDocumentType,
    generatedCredentialCode: generatedCode,
    verificationResult: verifiedRecord
      ? {
          found: true,
          credentialCode: verifiedRecord.credentialCode || lookupNormalized,
          holderName: verifiedRecord.participantName || String(verifiedRecord.payload?.participantName || 'Titular'),
          status: verifiedRecord.credentialStatus || verifiedRecord.status,
          cohortCode: verifiedRecord.cohortCode || String(verifiedRecord.payload?.cohortCode || ''),
          institutionId: verifiedRecord.institutionId,
        }
      : { found: false, credentialCode: lookupNormalized || generatedCode },
  };
}

export function evaluateStaffComplianceAndCenterKpisPure(input: {
  roleTitle: string;
  completedMandatoryCount: number;
  annualTrainingHoursDone: number;
  annualTargetHours: number;
  cohortEnrolled: number;
  cohortCapacity: number;
  cohortGraduated: number;
  revenueARS: number;
  costARS: number;
  instructorSatisfaction5: number;
}) {
  const roleMatrix =
    STAGE12_MANDATORY_STAFF_MATRIX.find((m) => m.roleTitle === input.roleTitle) ||
    STAGE12_MANDATORY_STAFF_MATRIX[0];
  const requiredMandatoryCount = roleMatrix.mandatoryCourses.length;
  const completedMandatory = Math.min(
    requiredMandatoryCount,
    Math.max(0, Number(input.completedMandatoryCount) || 0)
  );
  const gapCount = Math.max(0, requiredMandatoryCount - completedMandatory);
  const roleCompliancePct = Math.round((completedMandatory / requiredMandatoryCount) * 100);
  const hoursDone = Math.max(0, Number(input.annualTrainingHoursDone) || 0);
  const hoursTarget = Math.max(1, Number(input.annualTargetHours) || 24);
  const hoursProgressPct = Math.min(100, Math.round((hoursDone / hoursTarget) * 100));

  const enrolled = Math.max(0, Number(input.cohortEnrolled) || 0);
  const cap = Math.max(1, Number(input.cohortCapacity) || 30);
  const graduated = Math.min(enrolled, Math.max(0, Number(input.cohortGraduated) || 0));
  const occupancyPct = Math.min(100, Math.round((enrolled / cap) * 100));
  const graduationRatePct = enrolled > 0 ? Math.round((graduated / enrolled) * 100) : 0;
  const netMarginARS = (Number(input.revenueARS) || 0) - (Number(input.costARS) || 0);
  const sat5 = Math.min(5, Math.max(1, Number(input.instructorSatisfaction5) || 4.5));

  return {
    roleTitle: roleMatrix.roleTitle,
    mandatoryCourses: roleMatrix.mandatoryCourses,
    renewalMonths: roleMatrix.renewalMonths,
    requiredMandatoryCount,
    completedMandatory,
    gapCount,
    roleCompliancePct,
    hoursProgressPct,
    occupancyPct,
    graduationRatePct,
    netMarginARS,
    instructorSatisfaction5: sat5,
    statusLabel:
      gapCount === 0 && hoursProgressPct >= 100
        ? 'Cumplimiento Completo'
        : `Brecha: ${gapCount} curso(s) obligatorio(s)`,
  };
}

export function computeStage12DerivedMetricsPure(
  ax12Code: string,
  payload: Record<string, unknown>
): Stage12DerivedMetrics {
  const cap = getStage12Capability(ax12Code);
  if (ax12Code === 'AX-12-008') {
    const res = evaluateProgramHoursMatrixPure({
      courseTitle: String(payload.courseCode || 'Programa'),
      presencialHours: Number(payload.presencialHours ?? 16),
      practiceHours: Number(payload.practiceHours ?? 12),
      autonomousHours: Number(payload.autonomousHours ?? 12),
      minAttendancePct: Number(payload.minAttendancePct ?? 75),
    });
    return {
      severity: res.academicPublishReady ? 'ok' : 'warning',
      summaryLabel: `${res.totalHours}h totales (${res.syncPracticePct}% sinc./práctica) · Asist. mín. ${res.minRequiredAttendanceHours}h`,
      computedValues: {
        totalHours: res.totalHours,
        syncPracticePct: res.syncPracticePct,
        minRequiredAttendanceHours: res.minRequiredAttendanceHours,
      },
      disclaimer: STAGE12_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax12Code === 'AX-12-016' || ax12Code === 'AX-12-020' || ax12Code === 'AX-12-012') {
    const res = evaluateAdmissionAndWaitlistPure({
      cohortCode: String(payload.cohortCode || 'COH-2026'),
      maxCapacity: Number(payload.maxCapacity ?? 30),
      confirmedCount: Number(payload.confirmedCount ?? 22),
      diagnosticScorePct: Number(payload.diagnosticScorePct ?? 78),
      prereqsMet: true,
      docsVerified: true,
      baseFeeARS: 120000,
      scholarshipPct: Number(payload.scholarshipPct ?? 0),
    });
    return {
      severity: res.cohortClosedByQuota ? 'warning' : 'ok',
      summaryLabel: `${res.admissionDecision} · Ocupación ${res.occupancyPct}% (${res.remainingSeats} cupos)`,
      computedValues: {
        occupancyPct: res.occupancyPct,
        remainingSeats: res.remainingSeats,
        finalFeeARS: res.finalFeeARS,
      },
      disclaimer: STAGE12_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax12Code === 'AX-12-054') {
    const evalRes = evaluateCompetencyRubricAndDropoutPure({
      participantName: String(payload.participantName || 'Cursante'),
      criterionScores: [80, 80, 80, 80],
      attendancePct: Number(payload.attendancePct ?? 85),
      pendingDeliverables: Number(payload.pendingDeliverables ?? 0),
      daysInactive: Number(payload.daysInactive ?? 2),
    });
    return {
      severity:
        evalRes.dropoutRiskTier === 'Alerta Deserción'
          ? 'alert'
          : evalRes.dropoutRiskTier === 'Seguimiento Tutorial'
            ? 'warning'
            : 'ok',
      summaryLabel: `${evalRes.dropoutRiskTier} (${evalRes.triggeredRules.length} alertas)`,
      computedValues: {
        riskTier: evalRes.dropoutRiskTier,
        alertsCount: evalRes.triggeredRules.length,
      },
      disclaimer: STAGE12_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax12Code === 'AX-12-061' || ax12Code === 'AX-12-064') {
    const assessed = ax12Code === 'AX-12-061' ? true : Boolean(payload.assessmentPassed);
    const att = Number(payload.attendancePct ?? 90);
    return {
      severity: assessed ? 'ok' : 'warning',
      summaryLabel: assessed
        ? `Aprobación por Competencias (${Number(payload.totalHours ?? 40)}h)`
        : `Solo Constancia de Asistencia (${att}% asist.)`,
      computedValues: {
        approvedCertificate: assessed,
        attendancePct: att,
      },
      disclaimer: STAGE12_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax12Code === 'AX-12-092' || ax12Code === 'AX-12-080') {
    const rev = Number(payload.revenueARS ?? 0);
    const cost = Number(payload.instructorCostARS ?? 0);
    const comp = Number(payload.globalCompliancePct ?? 90);
    return {
      severity: comp < 75 ? 'warning' : 'ok',
      summaryLabel:
        ax12Code === 'AX-12-092'
          ? `Margen ARS$ ${(rev - cost).toLocaleString('es-AR')} · ${Number(payload.enrolledCount ?? 0)}/${Number(payload.capacityCount ?? 1)} cupos`
          : `Cumplimiento Staff ${comp}%`,
      computedValues: {
        netMarginARS: rev - cost,
        globalCompliancePct: comp,
      },
      disclaimer: STAGE12_LOCAL_ANALYTICS_NOTICE,
    };
  }

  return {
    severity: 'ok',
    summaryLabel: cap ? `${cap.title} · Registrado` : 'Registrado',
    computedValues: {},
    disclaimer: STAGE12_LOCAL_ANALYTICS_NOTICE,
  };
}

// ============================================================================
// WORKFLOW, IMMUTABLE LOCK, ADDITIVE CORRECTIONS, BATCH & MINIMIZED EXPORT
// ============================================================================

export function transitionStage12WorkflowPure(input: {
  record: Stage12Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; error?: string; record?: Stage12Record } {
  const cap = getStage12Capability(input.record.ax12Code);
  if (!cap) return { ok: false, error: 'Función no válida.' };
  if (input.record.isLocked) {
    return {
      ok: false,
      error: 'Registro cerrado y bloqueado. Use Enmienda Aditiva para dejar aclaraciones.',
    };
  }
  if (!canWriteStage12RecordPure({ uid: input.actorUid, institutionId: input.record.institutionId, role: input.actorRole, ax02Code: input.actorAx02Code }, cap)) {
    return { ok: false, error: 'Permisos insuficientes para cambiar el estado de este registro.' };
  }
  if (!cap.workflowStates.includes(input.nextStatus)) {
    return { ok: false, error: `Estado "${input.nextStatus}" no habilitado para ${cap.title}.` };
  }
  if (
    cap.requiresLeadershipApproval &&
    (input.nextStatus.includes('Aprob') || input.nextStatus.includes('Emitid') || input.nextStatus.includes('Bloquead')) &&
    !isLeadershipStage12Pure(input.actorRole, input.actorAx02Code)
  ) {
    return { ok: false, error: 'La aprobación final o emisión requiere rol de Dirección o Secretaría Académica.' };
  }

  const nowISO = new Date().toISOString();
  const updated: Stage12Record = {
    ...input.record,
    status: input.nextStatus,
    leadershipApproved:
      input.record.leadershipApproved || isLeadershipStage12Pure(input.actorRole, input.actorAx02Code),
    approvedByName: isLeadershipStage12Pure(input.actorRole, input.actorAx02Code)
      ? input.actorName
      : input.record.approvedByName,
    versionNumber: input.record.versionNumber + 1,
    updatedAtISO: nowISO,
    history: [
      {
        id: `tr12_${Date.now()}`,
        atISO: nowISO,
        actorUid: input.actorUid,
        actorName: input.actorName,
        actorRole: String(input.actorRole),
        action: 'CAMBIO_ESTADO',
        summary: `${input.record.status} → ${input.nextStatus}`,
      },
      ...input.record.history,
    ].slice(0, 30),
  };

  return { ok: true, record: updated };
}

export function closeAndLockStage12RecordPure(input: {
  record: Stage12Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; error?: string; record?: Stage12Record } {
  const cap = getStage12Capability(input.record.ax12Code);
  if (!cap) return { ok: false, error: 'Capacidad AX-12 inválida.' };
  if (input.record.isLocked) {
    return { ok: false, error: 'El registro ya se encuentra cerrado y bloqueado.' };
  }
  if (!canWriteStage12RecordPure({ uid: input.actorUid, institutionId: input.record.institutionId, role: input.actorRole, ax02Code: input.actorAx02Code }, cap)) {
    return { ok: false, error: 'Permisos insuficientes para bloquear este registro.' };
  }
  if (cap.requiresLeadershipApproval && !isLeadershipStage12Pure(input.actorRole, input.actorAx02Code)) {
    return { ok: false, error: 'El cierre definitivo de este registro requiere rol directivo o secretaría.' };
  }

  const nowISO = new Date().toISOString();
  const finalState = cap.workflowStates[cap.workflowStates.length - 1] || input.record.status;
  return {
    ok: true,
    record: {
      ...input.record,
      status: finalState,
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: input.actorName,
      leadershipApproved: true,
      approvedByName: input.actorName,
      versionNumber: input.record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        {
          id: `lk12_${Date.now()}`,
          atISO: nowISO,
          actorUid: input.actorUid,
          actorName: input.actorName,
          actorRole: String(input.actorRole),
          action: 'CIERRE_BLOQUEO_INMUTABLE',
          summary: `Registro bloqueado por ${input.actorName}`,
        },
        ...input.record.history,
      ].slice(0, 30),
    },
  };
}

export function appendStage12CorrectionPure(input: {
  record: Stage12Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  reason: string;
  correctionText: string;
}): { ok: boolean; error?: string; record?: Stage12Record } {
  if (!isLeadershipStage12Pure(input.actorRole, input.actorAx02Code) && !isTrainingStaffStage12Pure(input.actorRole, input.actorAx02Code)) {
    return { ok: false, error: 'No tiene permisos para incorporar enmiendas aditivas.' };
  }
  if (!input.reason.trim() || !input.correctionText.trim()) {
    return { ok: false, error: 'Debe indicar motivo y texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE12.test(input.correctionText)) {
    return { ok: false, error: 'La enmienda no puede introducir diagnósticos ni prescripciones clínicas.' };
  }
  const nowISO = new Date().toISOString();
  const entry: Stage12CorrectionEntry = {
    id: `corr12_${Date.now()}`,
    atISO: nowISO,
    actorUid: input.actorUid,
    actorName: input.actorName,
    actorRole: String(input.actorRole),
    reason: input.reason.trim(),
    correctionText: input.correctionText.trim(),
  };

  return {
    ok: true,
    record: {
      ...input.record,
      versionNumber: input.record.versionNumber + 1,
      updatedAtISO: nowISO,
      corrections: [entry, ...input.record.corrections].slice(0, 20),
      history: [
        {
          id: `hc12_${Date.now()}`,
          atISO: nowISO,
          actorUid: input.actorUid,
          actorName: input.actorName,
          actorRole: String(input.actorRole),
          action: 'ENMIENDA_ADITIVA',
          summary: `Enmienda: ${input.reason.trim()}`,
        },
        ...input.record.history,
      ].slice(0, 30),
    },
  };
}

export function appendStage12AccessLogPure(
  record: Stage12Record,
  viewer: Stage12ViewerContext,
  action: string
): Stage12Record {
  const entry: Stage12AccessLogEntry = {
    id: `log12_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: new Date().toISOString(),
    viewerUid: viewer.uid,
    viewerRole: String(viewer.role),
    viewerAx02Code: viewer.ax02Code,
    action,
  };
  return {
    ...record,
    accessLogs: [entry, ...record.accessLogs].slice(0, 25),
  };
}

export interface Stage12BatchRowInput {
  title: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  participantName?: string;
  courseCode?: string;
  cohortCode?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  payload: Record<string, unknown>;
}

export interface Stage12BatchPreviewResult {
  ax12Code: string;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  validRows: Array<{ rowNumber: number; title: string; payload: Record<string, unknown> }>;
  invalidRows: Array<{ rowNumber: number; title: string; errors: string[] }>;
}

export function buildStage12BatchPreviewPure(input: {
  ax12Code: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  rows: Stage12BatchRowInput[];
  existingRecords?: Stage12Record[];
}): Stage12BatchPreviewResult {
  const cap = getStage12Capability(input.ax12Code);
  const validRows: Stage12BatchPreviewResult['validRows'] = [];
  const invalidRows: Stage12BatchPreviewResult['invalidRows'] = [];

  input.rows.forEach((row, idx) => {
    const rowNumber = idx + 1;
    if (!cap) {
      invalidRows.push({ rowNumber, title: row.title || `Fila ${rowNumber}`, errors: ['Código AX-12 inválido.'] });
      return;
    }
    const mergedPayload: Record<string, unknown> = {
      ...row.payload,
      sedeName: row.sedeName || row.payload.sedeName || 'Sede Central Capacitación',
      disciplineOrService: row.disciplineOrService || row.payload.disciplineOrService || cap.title,
      responsibleName: row.responsibleName || row.payload.responsibleName || 'Coordinación Académica',
      participantName: row.participantName || row.payload.participantName || '',
    };
    const v = validateStage12DraftPure({
      cap,
      payload: mergedPayload,
      actorRole: input.actorRole,
      actorAx02Code: input.actorAx02Code,
      sedeName: String(mergedPayload.sedeName),
      disciplineOrService: String(mergedPayload.disciplineOrService),
      responsibleName: String(mergedPayload.responsibleName),
      isMinor: row.isMinor,
      guardianVerified: row.guardianVerified,
      guardianConsentVerified: row.guardianConsentVerified,
      existingRecords: input.existingRecords,
      courseCode: row.courseCode,
      cohortCode: row.cohortCode,
      participantName: row.participantName,
    });
    if (v.ok) {
      validRows.push({ rowNumber, title: row.title || `Registro #${rowNumber}`, payload: mergedPayload });
    } else {
      invalidRows.push({ rowNumber, title: row.title || `Fila ${rowNumber}`, errors: v.errors });
    }
  });

  return {
    ax12Code: input.ax12Code,
    totalRows: input.rows.length,
    validCount: validRows.length,
    invalidCount: invalidRows.length,
    validRows,
    invalidRows,
  };
}

export function buildMinimizedStage12ExportPure(
  records: Stage12Record[],
  viewer: Stage12ViewerContext
): Array<{
  codigo: string;
  categoria: string;
  sede: string;
  disciplina: string;
  cohorte: string;
  participante: string;
  credencial: string;
  estado: string;
  resumen: string;
  fechaISO: string;
}> {
  return records
    .map((r) => sanitizeStage12RecordForViewerPure(r, viewer))
    .filter((r): r is Stage12Record => Boolean(r))
    .filter((r) => {
      if (isLeadershipStage12Pure(viewer.role, viewer.ax02Code)) return true;
      return (
        r.privacyTier !== 'tutoring_dropout_restricted' &&
        r.privacyTier !== 'training_center_leadership_private'
      );
    })
    .map((r) => ({
      codigo: r.ax12Code,
      categoria: r.categoryId,
      sede: r.sedeName,
      disciplina: r.disciplineOrService,
      cohorte: r.cohortCode || String(r.payload?.cohortCode || '-'),
      participante: r.participantName || String(r.payload?.participantName || '-'),
      credencial: r.credentialCode || '-',
      estado: r.status,
      resumen: r.derivedMetrics?.summaryLabel || r.ax12Code,
      fechaISO: r.updatedAtISO.slice(0, 10),
    }));
}

export function computeStage12AnalyticsPure(records: Stage12Record[]) {
  const byCategory: Record<string, number> = {};
  for (const r of records) {
    byCategory[r.categoryId] = (byCategory[r.categoryId] || 0) + 1;
  }
  const lockedCount = records.filter((r) => r.isLocked).length;
  const certificatesCount = records.filter(
    (r) => r.ax12Code === 'AX-12-061' || r.credentialKind === 'aprobacion_competencias'
  ).length;
  const activeAlertsCount = records.filter((r) => r.derivedMetrics?.severity === 'alert').length;
  return {
    totalRecords: records.length,
    capabilitiesTotal: ATHLONIX_STAGE12_CAPABILITIES.length,
    lockedCount,
    certificatesCount,
    activeAlertsCount,
    byCategory,
  };
}

export function buildDevSeedStage12Records(institutionId: string): Stage12Record[] {
  const isClubB = institutionId.includes('club') || institutionId.includes('sur') || institutionId.includes('2');
  const sede = isClubB ? 'Sede Anexo Deportivo Sur' : 'Sede Centro Formativo Principal';
  const cohort = isClubB ? 'COH-SUR-2026-B' : 'COH-2026-01';
  const nowISO = '2026-12-10T12:00:00.000Z';

  const makeRec = (partial: Omit<Stage12Record, 'institutionId' | 'versionNumber' | 'corrections' | 'accessLogs' | 'history' | 'createdByUid' | 'createdByName' | 'createdByRole' | 'createdAtISO' | 'updatedAtISO'>): Stage12Record => ({
    ...partial,
    institutionId,
    versionNumber: 1,
    corrections: [],
    accessLogs: [],
    history: [
      {
        id: `seed12_${partial.id}`,
        atISO: nowISO,
        actorUid: 'seed_academic_dir',
        actorName: 'Secretaría Académica ATHLONIX',
        actorRole: 'Administrador',
        action: 'SEMILLA_DESARROLLO',
        summary: `${partial.ax12Code} inicializado para entorno de pruebas`,
      },
    ],
    createdByUid: 'seed_academic_dir',
    createdByName: 'Secretaría Académica ATHLONIX',
    createdByRole: 'Administrador',
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
  });

  return [
    makeRec({
      id: `ax12_seed_001_${institutionId}`,
      ax12Code: 'AX-12-001',
      categoryId: '12.1',
      sedeName: sede,
      disciplineOrService: 'Formación de Entrenadores y DT',
      responsibleName: 'Coord. Martín Echeverría',
      courseCode: 'CAP-DT-2026',
      cohortCode: cohort,
      status: 'Publicado',
      privacyTier: 'instructor_cohort_notes',
      protectionLevel: 'instructor_notes',
      isLocked: false,
      payload: {
        courseCode: 'CAP-DT-2026',
        programTitle: 'Dirección Metodológica en Divisiones Formativas',
        competencyTrack: 'Dirección Técnica y Metodología Deportiva',
        targetCompetencies: 'Diseño de microciclos, conducción pedagógica segura y evaluación por rúbrica.',
        graduateProfile: 'Entrenador habilitado para categorías formativas.',
      },
      derivedMetrics: computeStage12DerivedMetricsPure('AX-12-001', {}),
    }),
    makeRec({
      id: `ax12_seed_016_${institutionId}`,
      ax12Code: 'AX-12-016',
      categoryId: '12.2',
      sedeName: sede,
      disciplineOrService: 'Admisión y Becas',
      responsibleName: 'Secretaría Académica',
      courseCode: 'CAP-DT-2026',
      cohortCode: cohort,
      participantName: isClubB ? 'Lucas Pereyra' : 'Valentina Morales',
      participantUid: isClubB ? 'stu_pereyra' : 'stu_morales',
      status: 'Aprobada',
      privacyTier: 'training_center_leadership_private',
      protectionLevel: 'leadership_center_gov',
      leadershipApproved: true,
      isLocked: false,
      payload: {
        beneficiaryName: isClubB ? 'Lucas Pereyra' : 'Valentina Morales',
        scholarshipPct: 100,
        scholarshipReason: 'Staff Interno 100%',
        continuityCondition: '80% asistencia mínima y aprobación de trabajo final',
      },
      derivedMetrics: computeStage12DerivedMetricsPure('AX-12-016', {
        cohortCode: cohort,
        maxCapacity: 30,
        confirmedCount: 24,
        scholarshipPct: 100,
      }),
    }),
    makeRec({
      id: `ax12_seed_054_${institutionId}`,
      ax12Code: 'AX-12-054',
      categoryId: '12.6',
      sedeName: sede,
      disciplineOrService: 'Tutoría Académica',
      responsibleName: 'Tutor Lic. Julieta Paz',
      cohortCode: cohort,
      participantName: isClubB ? 'Matías Gómez' : 'Federico Quiroga',
      participantUid: isClubB ? 'stu_gomez' : 'stu_quiroga',
      status: 'Alerta Activa',
      privacyTier: 'tutoring_dropout_restricted',
      protectionLevel: 'strict_tutoring_safeguarding',
      isLocked: false,
      payload: {
        participantName: isClubB ? 'Matías Gómez' : 'Federico Quiroga',
        attendancePct: 68,
        pendingDeliverables: 3,
        daysInactive: 16,
      },
      derivedMetrics: computeStage12DerivedMetricsPure('AX-12-054', {
        participantName: isClubB ? 'Matías Gómez' : 'Federico Quiroga',
        attendancePct: 68,
        pendingDeliverables: 3,
        daysInactive: 16,
      }),
    }),
    makeRec({
      id: `ax12_seed_061_${institutionId}`,
      ax12Code: 'AX-12-061',
      categoryId: '12.7',
      sedeName: sede,
      disciplineOrService: 'Certificación Oficial',
      responsibleName: 'Dirección Académica',
      courseCode: 'CAP-DT-2026',
      cohortCode: cohort,
      participantName: isClubB ? 'Prof. Ramiro Acosta' : 'Prof. Sofía Méndez',
      participantUid: isClubB ? 'stu_acosta' : 'stu_mendez',
      credentialCode: isClubB ? 'CERT-CLBS-CAPDT-10421' : 'CERT-ATHX-CAPDT-20814',
      credentialKind: 'aprobacion_competencias',
      credentialStatus: 'Vigente',
      expiresAtISO: '2028-12-10',
      status: 'Emitido y Bloqueado',
      privacyTier: 'training_participant_shared',
      protectionLevel: 'training_shared',
      leadershipApproved: true,
      approvedByName: 'Dirección Académica',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: 'Dirección Académica',
      payload: {
        participantName: isClubB ? 'Prof. Ramiro Acosta' : 'Prof. Sofía Méndez',
        courseTitle: 'Dirección Metodológica en Divisiones Formativas',
        cohortCode: cohort,
        totalHours: 48,
        credentialCode: isClubB ? 'CERT-CLBS-CAPDT-10421' : 'CERT-ATHX-CAPDT-20814',
      },
      derivedMetrics: computeStage12DerivedMetricsPure('AX-12-061', { totalHours: 48 }),
    }),
    makeRec({
      id: `ax12_seed_074_${institutionId}`,
      ax12Code: 'AX-12-074',
      categoryId: '12.8',
      sedeName: sede,
      disciplineOrService: 'Capacitación Interna RRHH',
      responsibleName: 'RRHH & Salvaguarda',
      cohortCode: 'INT-2026-Q4',
      participantName: isClubB ? 'Equipo Técnico Sur' : 'Plantel Docente Central',
      status: 'Leído y Aceptado',
      privacyTier: 'training_participant_shared',
      protectionLevel: 'training_shared',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: 'RRHH',
      payload: {
        protocolTitle: 'Protocolo de Protección de Menores, Emergencias SOS y Privacidad',
        staffName: isClubB ? 'Equipo Técnico Sur' : 'Plantel Docente Central',
        protocolVersion: 'v3.2',
        acceptedCompliance: true,
      },
      derivedMetrics: computeStage12DerivedMetricsPure('AX-12-074', {}),
    }),
    makeRec({
      id: `ax12_seed_087_${institutionId}`,
      ax12Code: 'AX-12-087',
      categoryId: '12.9',
      sedeName: sede,
      disciplineOrService: 'Nutrición Deportiva Aplicada',
      responsibleName: 'Lic. Clara Romero (MN 8412)',
      cohortCode: cohort,
      status: 'Validado para Staff',
      privacyTier: 'clinical_continuing_ed_restricted',
      protectionLevel: 'clinical_professional_ed',
      clinicalSourceValidated: true,
      bibliographicSource: 'Consenso IOC Nutrición Deportiva & Tablas ARGENFOODS',
      approvedByName: 'Lic. Clara Romero (MN 8412)',
      isLocked: false,
      payload: {
        sessionTitle: 'Hidratación Referencial y Lectura de Alérgenos en Comedor Deportivo',
        bibliographicSource: 'Consenso IOC Nutrición Deportiva & Tablas ARGENFOODS',
        estimationNote: 'Valores estimados referenciales; no prescribe dietas clínicas individuales.',
        validatedByNutritionist: 'Lic. Clara Romero (MN 8412)',
      },
      derivedMetrics: computeStage12DerivedMetricsPure('AX-12-087', {}),
    }),
    makeRec({
      id: `ax12_seed_092_${institutionId}`,
      ax12Code: 'AX-12-092',
      categoryId: '12.10',
      sedeName: sede,
      disciplineOrService: 'Gestión del Centro Formativo',
      responsibleName: 'Dirección Ejecutiva Centro',
      cohortCode: cohort,
      status: 'En Curso',
      privacyTier: 'training_center_leadership_private',
      protectionLevel: 'leadership_center_gov',
      leadershipApproved: true,
      isLocked: false,
      payload: {
        cohortCode: cohort,
        enrolledCount: 24,
        capacityCount: 30,
        revenueARS: 2450000,
        instructorCostARS: 1120000,
      },
      derivedMetrics: computeStage12DerivedMetricsPure('AX-12-092', {
        cohortCode: cohort,
        enrolledCount: 24,
        capacityCount: 30,
        revenueARS: 2450000,
        instructorCostARS: 1120000,
      }),
    }),
  ];
}
