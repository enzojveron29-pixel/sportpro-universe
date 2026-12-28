import {
  ATHLONIX_STAGE13_CAPABILITIES,
  type Ax13CapabilityProfile,
  type Ax13CategoryId,
  STAGE13_LOCAL_ANALYTICS_NOTICE,
  STAGE13_NON_CLINICAL_BOUNDARY_NOTICE,
  type Stage13PrivacyTier,
  type Stage13ProtectionLevel,
  getStage13Capability,
} from '../data/athlonixStage13Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export { STAGE13_LOCAL_ANALYTICS_NOTICE, STAGE13_NON_CLINICAL_BOUNDARY_NOTICE };

export interface Stage13HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage13CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage13AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage13DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage13Record {
  id: string;
  institutionId: string;
  ax13Code: string;
  categoryId: Ax13CategoryId;
  sedeName: string;
  disciplineOrService: string;
  responsibleName: string;
  productionTitle?: string;
  castGroup?: string;
  artistId?: string;
  artistName?: string;
  artistUid?: string;
  artistDniMasked?: string;
  guardianUid?: string;
  status: string;
  privacyTier: Stage13PrivacyTier;
  protectionLevel: Stage13ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  directionApproved?: boolean;
  pedagogicalSourceValidated?: boolean;
  bibliographicSource?: string;
  approvedByName?: string;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage13DerivedMetrics;
  versionNumber: number;
  corrections: Stage13CorrectionEntry[];
  accessLogs: Stage13AccessLogEntry[];
  history: Stage13HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage13ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage13AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE13 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|psiqui[aá]trico|nutricional|kin[eé]sico|fonoaudiol[oó]gico)|prescripci[oó]n\s+(m[eé]dica|cl[ií]nica)|dieta\s+cl[ií]nica\s+autom[aá]tica|tratamiento\s+(cl[ií]nico|farmacol[oó]gico|terap[eé]utico\s+autom[aá]tico)|receta\s+m[eé]dica|medicaci[oó]n\s+indicada|patolog[ií]a\s+diagnosticada)/i;

const LEADERSHIP_ROLES_STAGE13: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const ARTISTIC_FACULTY_ROLES_STAGE13: string[] = [
  ...LEADERSHIP_ROLES_STAGE13,
  'Director Técnico (DT)',
  'Profesor',
  'Entrenador',
  'Preparador Físico',
];

const HEALTH_REFERRAL_ROLES_STAGE13: string[] = [
  ...LEADERSHIP_ROLES_STAGE13,
  'Fisioterapeuta',
  'Nutricionista',
];

const PARTICIPANT_ROLES_STAGE13: string[] = [
  'Alumno',
  'Atleta/Deportista',
  'Cliente',
  'Usuario general',
];

export function isDerivedViewerStage13Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage13Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage13Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-001' ||
    ax02Code === 'AX-02-002' ||
    ax02Code === 'AX-02-003' ||
    ax02Code === 'AX-02-005' ||
    ax02Code === 'AX-02-007' ||
    ax02Code === 'AX-02-071' ||
    ax02Code === 'AX-02-074' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE13.includes(role);
}

export function isArtisticFacultyStage13Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage13Pure(ax02Code)) return false;
  if (
    ax02Code &&
    [
      'AX-02-071',
      'AX-02-072',
      'AX-02-073',
      'AX-02-074',
      'AX-02-075',
      'AX-02-076',
      'AX-02-077',
      'AX-02-087',
      'AX-02-090',
    ].includes(ax02Code)
  ) {
    return true;
  }
  return ARTISTIC_FACULTY_ROLES_STAGE13.includes(role);
}

export function isHealthReferralAuthorizedStage13Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage13Pure(ax02Code)) return false;
  if (
    ax02Code &&
    ['AX-02-047', 'AX-02-053', 'AX-02-054', 'AX-02-055', 'AX-02-056', 'AX-02-058', 'AX-02-059', 'AX-02-060'].includes(ax02Code)
  ) {
    return false;
  }
  if (ax02Code && /^AX-02-0(4[1-6]|4[89]|5[012]|57)$/.test(ax02Code)) {
    return true;
  }
  return HEALTH_REFERRAL_ROLES_STAGE13.includes(role);
}

export function isParticipantStage13Pure(role: string): boolean {
  return PARTICIPANT_ROLES_STAGE13.includes(role);
}

export function maskDniStage13Pure(rawDni?: string): string {
  const digits = String(rawDni || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 3) return `•••${digits}`;
  return `••••${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage13Pure(url?: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  return /^https:\/\/[a-zA-Z0-9.-]+/.test(trimmed);
}

export function evaluateStage13AccessPure(
  record: Stage13Record,
  viewer: Stage13ViewerContext
): Stage13AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otra institución.',
    };
  }

  if (isDerivedViewerStage13Pure(viewer.ax02Code)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Rol derivante externo (AX-02-098) sin acceso al contenido artístico interno.',
    };
  }

  const isLeader = isLeadershipStage13Pure(viewer.role, viewer.ax02Code);
  const isFaculty = isArtisticFacultyStage13Pure(viewer.role, viewer.ax02Code);
  const isHealth = isHealthReferralAuthorizedStage13Pure(viewer.role, viewer.ax02Code);
  const isOwner =
    Boolean(viewer.uid) &&
    (record.createdByUid === viewer.uid ||
      record.artistUid === viewer.uid ||
      record.guardianUid === viewer.uid);

  if (record.privacyTier === 'jury_deliberation_private') {
    if (!isLeader && !isFaculty) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Las observaciones privadas del jurado y deliberaciones (AX-13-054/056/057) solo son accesibles para Jurado y Dirección Artística.',
      };
    }
    return { allowed: true, readOnly: !isFaculty && !isLeader, redactedPrivateFields: false };
  }

  if (record.privacyTier === 'wardrobe_measurements_restricted') {
    if (!isLeader && !isFaculty && !isOwner) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Las medidas privadas de vestuario (AX-13-071) están restringidas a Dirección/Vestuario y al titular o tutor.',
      };
    }
    return {
      allowed: true,
      readOnly: !isLeader && !isFaculty,
      redactedPrivateFields: !isLeader && !isFaculty && !isOwner,
    };
  }

  if (record.privacyTier === 'artistic_direction_private') {
    if (!isLeader && !isFaculty) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Tablero de Dirección Artística reservado a Dirección y coordinación docente.',
      };
    }
    return { allowed: true, readOnly: !isLeader, redactedPrivateFields: false };
  }

  if (record.privacyTier === 'pedagogical_faculty_notes') {
    if (isLeader || isFaculty || isHealth || isOwner) {
      return {
        allowed: true,
        readOnly: !isLeader && !isFaculty && !isHealth,
        redactedPrivateFields: false,
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Notas pedagógicas reservadas para docentes y dirección artística.',
    };
  }

  if (record.privacyTier === 'family_consent_image') {
    if (record.isMinor && !record.guardianConsentVerified && !isLeader && !isFaculty && !isOwner) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Galería o registro audiovisual de menor bloqueado hasta contar con consentimiento verificado de responsable legal.',
      };
    }
  }

  if (isLeader || isFaculty || isHealth || isOwner) {
    return { allowed: true, readOnly: false, redactedPrivateFields: false };
  }

  return { allowed: true, readOnly: true, redactedPrivateFields: true };
}

export function canWriteStage13RecordPure(
  viewer: Stage13ViewerContext,
  cap: Ax13CapabilityProfile
): boolean {
  if (!viewer.institutionId) return false;
  if (isDerivedViewerStage13Pure(viewer.ax02Code)) return false;

  const isLeader = isLeadershipStage13Pure(viewer.role, viewer.ax02Code);
  const isFaculty = isArtisticFacultyStage13Pure(viewer.role, viewer.ax02Code);
  const isHealth = isHealthReferralAuthorizedStage13Pure(viewer.role, viewer.ax02Code);

  if (cap.requiresDirectionApproval && !isLeader) return false;
  if (cap.requiresJuryConfidentiality && !isLeader && !isFaculty) return false;
  if (cap.requiresRestrictedMeasurements && !isLeader && !isFaculty) return false;
  if (isLeader || isFaculty) return true;
  if (cap.requiresNonClinicalBoundary && isHealth) return true;

  return cap.writeRoles.includes(viewer.role as SportProRole);
}

export function sanitizeStage13RecordForViewerPure(
  record: Stage13Record,
  viewer: Stage13ViewerContext
): Stage13Record | null {
  const decision = evaluateStage13AccessPure(record, viewer);
  if (!decision.allowed) return null;

  if (!decision.redactedPrivateFields) {
    return record;
  }

  const sanitizedPayload: Record<string, unknown> = { ...record.payload };
  delete sanitizedPayload.privateJuryNotes;
  delete sanitizedPayload.chestCm;
  delete sanitizedPayload.waistCm;
  delete sanitizedPayload.hipCm;
  delete sanitizedPayload.actualSpendARS;
  delete sanitizedPayload.budgetAllocatedARS;

  return {
    ...record,
    artistDniMasked: undefined,
    payload: sanitizedPayload,
  };
}

export function validateStage13DraftPure(params: {
  cap: Ax13CapabilityProfile;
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
  existingRecords?: Stage13Record[];
  productionTitle?: string;
  artistName?: string;
}): { ok: boolean; errors: string[]; pedagogicalSourceValidated: boolean } {
  const errors: string[] = [];

  if (isDerivedViewerStage13Pure(params.actorAx02Code)) {
    errors.push('Rol derivante externo (AX-02-098) no puede registrar ni editar información artística.');
  }

  if (!String(params.sedeName || '').trim()) {
    errors.push('Indicá la sede o espacio artístico.');
  }
  if (!String(params.disciplineOrService || '').trim()) {
    errors.push('Indicá la disciplina o taller artístico.');
  }
  if (!String(params.responsibleName || '').trim()) {
    errors.push('Indicá el docente o responsable artístico.');
  }

  for (const field of params.cap.fields) {
    const val = params.payload[field.key];
    if (field.required) {
      if (field.type === 'boolean') {
        if (val !== true && val !== false) {
          errors.push(`Completá el campo obligatorio "${field.label}".`);
        }
      } else if (val === undefined || val === null || String(val).trim() === '') {
        errors.push(`El campo "${field.label}" es obligatorio para ${params.cap.code}.`);
      }
    }
    if (field.type === 'number' && val !== undefined && val !== '' && val !== null) {
      const n = Number(val);
      if (Number.isNaN(n)) {
        errors.push(`"${field.label}" debe ser un número válido.`);
      } else {
        if (field.min !== undefined && n < field.min) {
          errors.push(`"${field.label}" no puede ser menor a ${field.min}.`);
        }
        if (field.max !== undefined && n > field.max) {
          errors.push(`"${field.label}" no puede superar ${field.max}.`);
        }
      }
    }
  }

  const allText = JSON.stringify(params.payload || {});
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE13.test(allText)) {
    errors.push(
      'Bloqueo profesional: ATHLONIX no emite diagnósticos médicos, tratamientos kinésicos, prescripciones fonoaudiológicas ni dietas clínicas automáticas.'
    );
  }

  if (params.isMinor && (!params.guardianVerified || !params.guardianConsentVerified)) {
    errors.push(
      'Protección de menores: las actividades escénicas, audiciones o registros de menores requieren verificación y consentimiento expreso del responsable legal.'
    );
  }

  if (
    params.cap.requiresMinorConsent &&
    params.cap.code === 'AX-13-089' &&
    params.isMinor &&
    !params.guardianConsentVerified
  ) {
    errors.push(
      'Uso de imagen bloqueado (AX-13-089): no se puede publicar material audiovisual de menores sin consentimiento de uso de imagen escénica verificado.'
    );
  }

  if (params.cap.code === 'AX-13-060' && params.payload.imageScope && String(params.payload.imageScope) !== 'No autoriza difusión') {
    if (params.isMinor && (!params.guardianVerified || !String(params.payload.legalGuardianName || '').trim())) {
      errors.push('AX-13-060 exige nombre/DNI del responsable legal y verificación en menores.');
    }
  }

  if (params.cap.requiresNonClinicalBoundary) {
    const hasSource = Boolean(String(params.payload.pedagogicalSource || '').trim());
    if (params.cap.code === 'AX-13-007' || params.cap.code === 'AX-13-030') {
      if (!hasSource) {
        errors.push(`Indique la fuente referencial pedagógica para ${params.cap.code}.`);
      }
    }
  }

  if (params.mediaUrl && !isHttpsMediaUrlStage13Pure(params.mediaUrl)) {
    errors.push('La URL multimedia debe iniciar con https:// y tener hasta 300 caracteres.');
  }

  return {
    ok: errors.length === 0,
    errors,
    pedagogicalSourceValidated: Boolean(String(params.payload.pedagogicalSource || '').trim()),
  };
}

// 5 Deterministic Artistic Calculators (ZERO PAID AI)

export function evaluatePracticeConditioningVocalPure(input: {
  disciplineLabel: string;
  practiceHoursWeek: number;
  rehearsalHoursWeek: number;
  restDaysPerWeek: number;
  perceivedFatigue1to10: number;
  hoarsenessOrPainFlag?: boolean;
  isMinor?: boolean;
  sourceLabel?: string;
}) {
  const totalLoadHours = Number((input.practiceHoursWeek + input.rehearsalHoursWeek).toFixed(1));
  const maxRecommendedHours = input.isMinor ? 12 : 20;
  const warnings: string[] = [];

  if (totalLoadHours > maxRecommendedHours) {
    warnings.push(
      `Carga combinada semanal (${totalLoadHours} h) por encima del rango educativo orientativo (${maxRecommendedHours} h). Ajustar agenda para prevenir fatiga.`
    );
  }
  if (input.restDaysPerWeek < 1) {
    warnings.push('Sin día completo de descanso semanal registrado; se recomienda al menos 1–2 días libres.');
  }
  if (input.perceivedFatigue1to10 >= 8) {
    warnings.push('Fatiga percibida alta (>=8/10): priorizar ensayo técnico de baja carga física/vocal.');
  }
  if (input.hoarsenessOrPainFlag) {
    warnings.push(
      'Alerta preventiva activa (molestia física o disfonía): pausar exigencia y derivar a profesional de salud habilitado (kinesiólogo/fonoaudiólogo/médico).'
    );
  }

  const severity: 'ok' | 'warning' | 'alert' =
    input.hoarsenessOrPainFlag || totalLoadHours > maxRecommendedHours + 4
      ? 'alert'
      : warnings.length > 0
      ? 'warning'
      : 'ok';

  return {
    disciplineLabel: input.disciplineLabel,
    totalLoadHours,
    maxRecommendedHours,
    restDaysPerWeek: input.restDaysPerWeek,
    healthReferralRecommended: Boolean(input.hoarsenessOrPainFlag || input.perceivedFatigue1to10 >= 9),
    severity,
    warnings,
    sourceLabel: input.sourceLabel || 'Lineamientos educativos preventivos de danza e higiene vocal ATHLONIX',
    nonClinicalDisclaimer: STAGE13_NON_CLINICAL_BOUNDARY_NOTICE,
    disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
  };
}

export function evaluateAuditionRubricAndTiesPure(input: {
  productionTitle: string;
  candidates: Array<{
    candidateCode: string;
    candidateName: string;
    jurorScores: number[];
    techniquePct?: number;
  }>;
  passingScorePct?: number;
  openSlots?: number;
}) {
  const passing = input.passingScorePct ?? 75;
  const slots = Math.max(1, input.openSlots ?? 3);

  const ranked = input.candidates
    .map((c) => {
      const scores = c.jurorScores.filter((s) => !Number.isNaN(Number(s)));
      const avg =
        scores.length > 0
          ? Number((scores.reduce((acc, v) => acc + v, 0) / scores.length).toFixed(2))
          : 0;
      const min = scores.length > 0 ? Math.min(...scores) : 0;
      const max = scores.length > 0 ? Math.max(...scores) : 0;
      const spread = Number((max - min).toFixed(2));
      return {
        candidateCode: c.candidateCode,
        candidateName: c.candidateName,
        averageScore: avg,
        jurorSpread: spread,
        needsDeliberationReview: spread >= 15,
        techniquePct: c.techniquePct ?? avg,
      };
    })
    .sort((a, b) => b.averageScore - a.averageScore || b.techniquePct - a.techniquePct);

  const scoreCounts = new Map<number, number>();
  ranked.forEach((r) => scoreCounts.set(r.averageScore, (scoreCounts.get(r.averageScore) || 0) + 1));

  const assigned = ranked.map((r, idx) => {
    const isTied = (scoreCounts.get(r.averageScore) || 0) > 1;
    let selectionBand: 'Titular' | 'Suplente / Reserva' | '2da Ronda (Empate)' | 'No Seleccionado';
    if (isTied && idx < slots + 1 && r.averageScore >= passing) {
      selectionBand = '2da Ronda (Empate)';
    } else if (idx < slots && r.averageScore >= passing) {
      selectionBand = 'Titular';
    } else if (r.averageScore >= passing - 10) {
      selectionBand = 'Suplente / Reserva';
    } else {
      selectionBand = 'No Seleccionado';
    }
    return { ...r, rank: idx + 1, isTied, selectionBand };
  });

  const tieDetected = assigned.some((a) => a.selectionBand === '2da Ronda (Empate)');
  const highSpreadDetected = assigned.some((a) => a.needsDeliberationReview);
  const severity: 'ok' | 'warning' | 'alert' = tieDetected || highSpreadDetected ? 'warning' : 'ok';

  return {
    productionTitle: input.productionTitle,
    passingScorePct: passing,
    openSlots: slots,
    tieDetected,
    highSpreadDetected,
    severity,
    ranking: assigned,
    confidentialityNote:
      'Observaciones individuales del jurado y brechas entre evaluadores permanecen restringidas (AX-13-054/056).',
    disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
  };
}

export function evaluateRehearsalRunSheetAndShowcasePure(input: {
  productionTitle: string;
  numbers: Array<{
    order: number;
    title: string;
    durationMin: number;
    castTag: string;
    cueVerified: boolean;
  }>;
  intermissionMin?: number;
  venueCapacity?: number;
  ticketsIssued?: number;
}) {
  const ordered = [...input.numbers].sort((a, b) => a.order - b.order);
  const runtimeMin = ordered.reduce((acc, n) => acc + Math.max(0, n.durationMin), 0);
  const intermission = Math.max(0, input.intermissionMin ?? 15);
  const totalShowMinutes = runtimeMin + intermission;
  const quickChangeAlerts: string[] = [];

  for (let i = 1; i < ordered.length; i++) {
    if (ordered[i].castTag && ordered[i].castTag === ordered[i - 1].castTag) {
      quickChangeAlerts.push(
        `Cambio consecutivo rápido para "${ordered[i].castTag}" entre #${ordered[i - 1].order} (${ordered[i - 1].title}) y #${ordered[i].order} (${ordered[i].title}).`
      );
    }
  }

  const unverifiedCues = ordered.filter((n) => !n.cueVerified).map((n) => `#${n.order} ${n.title}`);
  const cap = Math.max(1, input.venueCapacity ?? 250);
  const issued = Math.max(0, input.ticketsIssued ?? 0);
  const occupancyPct = Math.min(100, Number(((issued / cap) * 100).toFixed(1)));
  const overCapacity = issued > cap;

  const severity: 'ok' | 'warning' | 'alert' =
    overCapacity || unverifiedCues.length > 0 ? 'alert' : quickChangeAlerts.length > 0 ? 'warning' : 'ok';

  return {
    productionTitle: input.productionTitle,
    numbersCount: ordered.length,
    runtimeMinutes: runtimeMin,
    totalShowMinutes,
    quickChangeAlerts,
    unverifiedCues,
    venueCapacity: cap,
    ticketsIssued: issued,
    occupancyPct,
    overCapacity,
    severity,
    disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
  };
}

export function evaluateWardrobeLoansAndBudgetPure(input: {
  productionTitle: string;
  allocatedBudgetARS: number;
  costumeSpendARS: number;
  laundryAndRepairARS: number;
  instrumentsTotal: number;
  instrumentsOverdue: number;
  castNeedingWardrobe: number;
  wardrobeReadyCount: number;
}) {
  const totalSpendARS = input.costumeSpendARS + input.laundryAndRepairARS;
  const varianceARS = input.allocatedBudgetARS - totalSpendARS;
  const utilizationPct =
    input.allocatedBudgetARS > 0
      ? Number(((totalSpendARS / input.allocatedBudgetARS) * 100).toFixed(1))
      : 0;
  const wardrobeCoveragePct =
    input.castNeedingWardrobe > 0
      ? Math.min(100, Number(((input.wardrobeReadyCount / input.castNeedingWardrobe) * 100).toFixed(1)))
      : 100;

  const alerts: string[] = [];
  if (varianceARS < 0) {
    alerts.push(`Desvío presupuestario de ARS$ ${Math.abs(varianceARS).toLocaleString('es-AR')} sobre tope asignado.`);
  }
  if (input.instrumentsOverdue > 0) {
    alerts.push(`${input.instrumentsOverdue} préstamo(s) de instrumento con devolución vencida (AX-13-018).`);
  }
  if (wardrobeCoveragePct < 100) {
    alerts.push(`Cobertura de vestuario en ${wardrobeCoveragePct}% (${input.wardrobeReadyCount}/${input.castNeedingWardrobe} listos).`);
  }

  const severity: 'ok' | 'warning' | 'alert' =
    varianceARS < 0 || input.instrumentsOverdue > 0 ? 'alert' : wardrobeCoveragePct < 100 ? 'warning' : 'ok';

  return {
    productionTitle: input.productionTitle,
    allocatedBudgetARS: input.allocatedBudgetARS,
    totalSpendARS,
    varianceARS,
    utilizationPct,
    wardrobeCoveragePct,
    instrumentsTotal: input.instrumentsTotal,
    instrumentsOverdue: input.instrumentsOverdue,
    severity,
    alerts,
    disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
  };
}

export function evaluateArtisticPedagogyAndRetentionPure(input: {
  scopeLabel: string;
  enrolledStart: number;
  retainedEnd: number;
  scholarshipStudents: number;
  scholarshipRetained: number;
  eligibleCastStudents: number;
  studentsWithFeaturedRole: number;
  curricularObjectivesPlanned: number;
  curricularObjectivesCompleted: number;
}) {
  const retentionPct =
    input.enrolledStart > 0
      ? Math.min(100, Number(((input.retainedEnd / input.enrolledStart) * 100).toFixed(1)))
      : 100;
  const scholarshipRetentionPct =
    input.scholarshipStudents > 0
      ? Math.min(100, Number(((input.scholarshipRetained / input.scholarshipStudents) * 100).toFixed(1)))
      : 100;
  const rotationEquityPct =
    input.eligibleCastStudents > 0
      ? Math.min(100, Number(((input.studentsWithFeaturedRole / input.eligibleCastStudents) * 100).toFixed(1)))
      : 100;
  const pedagogicalCoherencePct =
    input.curricularObjectivesPlanned > 0
      ? Math.min(100, Number(((input.curricularObjectivesCompleted / input.curricularObjectivesPlanned) * 100).toFixed(1)))
      : 100;

  const alerts: string[] = [];
  if (retentionPct < 80) {
    alerts.push(`Retención por debajo del umbral institucional (${retentionPct}% < 80%).`);
  }
  if (rotationEquityPct < 60) {
    alerts.push(`Rotación equitativa en roles escénicos baja (${rotationEquityPct}%): ampliar alternancia en próximas muestras.`);
  }
  if (pedagogicalCoherencePct < 75) {
    alerts.push(`Cobertura de contenidos pedagógicos en ${pedagogicalCoherencePct}%; revisar cronograma de cátedra.`);
  }

  const severity: 'ok' | 'warning' | 'alert' =
    retentionPct < 70 || pedagogicalCoherencePct < 65 ? 'alert' : alerts.length > 0 ? 'warning' : 'ok';

  return {
    scopeLabel: input.scopeLabel,
    retentionPct,
    scholarshipRetentionPct,
    rotationEquityPct,
    pedagogicalCoherencePct,
    severity,
    alerts,
    disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
  };
}

export function computeStage13DerivedMetricsPure(
  ax13Code: string,
  payload: Record<string, unknown>
): Stage13DerivedMetrics {
  const cap = getStage13Capability(ax13Code);
  if (!cap) {
    return {
      severity: 'ok',
      summaryLabel: 'Registro artístico',
      computedValues: {},
      disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (cap.calculatorKind === 'practice_conditioning_vocal') {
    const res = evaluatePracticeConditioningVocalPure({
      disciplineLabel: cap.title,
      practiceHoursWeek: Number(payload.practiceHours || Number(payload.minutesPracticed || 0) / 60 || 4),
      rehearsalHoursWeek: Number(payload.weeklyRehearsalHours || 4),
      restDaysPerWeek: Number(payload.restDaysCount ?? 2),
      perceivedFatigue1to10: Number(payload.perceivedFatigue || 4),
      hoarsenessOrPainFlag: Boolean(payload.hoarsenessOrFatigueFlag || payload.healthReferralCheck),
      sourceLabel: String(payload.pedagogicalSource || ''),
    });
    return {
      severity: res.severity,
      summaryLabel: `${res.totalLoadHours}h/sem · ${res.healthReferralRecommended ? 'Derivación sugerida' : 'Carga educativa OK'}`,
      computedValues: {
        totalLoadHours: res.totalLoadHours,
        maxRecommendedHours: res.maxRecommendedHours,
        healthReferralRecommended: res.healthReferralRecommended,
      },
      disclaimer: cap.requiresNonClinicalBoundary ? STAGE13_NON_CLINICAL_BOUNDARY_NOTICE : STAGE13_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (cap.calculatorKind === 'audition_rubric_ties') {
    const s1 = Number(payload.juror1Score ?? payload.techniqueScore ?? payload.rubricScore ?? payload.pitchRhythmScore ?? 85);
    const s2 = Number(payload.juror2Score ?? payload.artistryScore ?? payload.dictionScore ?? payload.expressionScore ?? s1);
    const s3 = Number(payload.juror3Score ?? payload.stagePresenceScore ?? s2);
    const avg = Number(((s1 + s2 + s3) / 3).toFixed(1));
    const spread = Number((Math.max(s1, s2, s3) - Math.min(s1, s2, s3)).toFixed(1));
    return {
      severity: spread >= 15 ? 'warning' : avg < 60 ? 'alert' : 'ok',
      summaryLabel: `Promedio ${avg}/100 · Dispersión ${spread} pts`,
      computedValues: { averageScore: avg, jurorSpread: spread },
      disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (cap.calculatorKind === 'rehearsal_cues_showcase') {
    const issued = Number(payload.issuedTickets || 0);
    const totalSeats = Number(payload.totalSeats || 0);
    const runtime = Number(payload.runtimeMinutes || payload.durationMin || payload.sceneMinutes || 60);
    const occ = totalSeats > 0 ? Math.min(100, Number(((issued / totalSeats) * 100).toFixed(1))) : 0;
    return {
      severity: totalSeats > 0 && issued > totalSeats ? 'alert' : 'ok',
      summaryLabel:
        totalSeats > 0
          ? `Aforo ${issued}/${totalSeats} (${occ}%)`
          : `Duración ${runtime} min · Plan escénico`,
      computedValues: { runtimeMinutes: runtime, occupancyPct: occ },
      disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (cap.calculatorKind === 'wardrobe_instruments_budget') {
    const budget = Number(payload.budgetAllocatedARS || payload.ticketRevenueARS || 0);
    const spend = Number(payload.actualSpendARS || payload.productionCostARS || payload.serviceCostARS || 0);
    const diff = budget - spend;
    return {
      severity: budget > 0 && diff < 0 ? 'alert' : 'ok',
      summaryLabel:
        budget > 0
          ? `Saldo ARS$ ${diff.toLocaleString('es-AR')} / Gasto ${spend.toLocaleString('es-AR')}`
          : `Stock / Kit ${Number(payload.availableQty ?? payload.stockUnits ?? payload.kitQuantity ?? 1)} u.`,
      computedValues: { budgetARS: budget, spendARS: spend, balanceARS: diff },
      disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
    };
  }

  const retention = Number(
    payload.pedagogicalCoveragePct ??
      payload.scholarshipRetentionPct ??
      (Number(payload.enrolledStart || 0) > 0
        ? Math.round((Number(payload.retainedEnd || 0) / Number(payload.enrolledStart || 1)) * 100)
        : Number(payload.goalProgressPct ?? payload.satisfactionScore ?? 90))
  );
  return {
    severity: retention < 70 ? 'warning' : 'ok',
    summaryLabel: `Indicador pedagógico: ${retention}%`,
    computedValues: { mainIndicator: retention },
    disclaimer: STAGE13_LOCAL_ANALYTICS_NOTICE,
  };
}

export function transitionStage13WorkflowPure(params: {
  record: Stage13Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage13Record; error?: string } {
  const cap = getStage13Capability(params.record.ax13Code);
  if (!cap) return { ok: false, error: 'Función no reconocida.' };
  if (params.record.isLocked) {
    return { ok: false, error: 'El registro está bloqueado tras cierre oficial. Usá enmienda aditiva.' };
  }
  if (!canWriteStage13RecordPure({ uid: params.actorUid, institutionId: params.record.institutionId, role: params.actorRole, ax02Code: params.actorAx02Code }, cap)) {
    return { ok: false, error: 'Permiso insuficiente para cambiar estado en este registro artístico.' };
  }
  if (!cap.workflowStates.includes(params.nextStatus)) {
    return { ok: false, error: `Estado "${params.nextStatus}" no válido para ${cap.title}.` };
  }

  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...params.record,
      status: params.nextStatus,
      directionApproved:
        params.record.directionApproved ||
        (isLeadershipStage13Pure(params.actorRole, params.actorAx02Code) &&
          (params.nextStatus.includes('Validado') || params.nextStatus.includes('Aprobado') || params.nextStatus.includes('Cerrado'))),
      approvedByName: isLeadershipStage13Pure(params.actorRole, params.actorAx02Code)
        ? params.actorName
        : params.record.approvedByName,
      versionNumber: params.record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        {
          id: `h13_${Date.now()}`,
          atISO: nowISO,
          actorUid: params.actorUid,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: 'CAMBIO_ESTADO',
          summary: `${params.record.status} → ${params.nextStatus}`,
        },
        ...params.record.history,
      ].slice(0, 30),
    },
  };
}

export function closeAndLockStage13RecordPure(params: {
  record: Stage13Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage13Record; error?: string } {
  if (!isLeadershipStage13Pure(params.actorRole, params.actorAx02Code) && !isArtisticFacultyStage13Pure(params.actorRole, params.actorAx02Code)) {
    return { ok: false, error: 'Solo Dirección Artística o docencia autorizada puede cerrar/bloquear registros oficiales.' };
  }
  if (params.record.isLocked) {
    return { ok: false, error: 'El registro ya se encuentra bloqueado.' };
  }
  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...params.record,
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: params.actorName,
      status: 'Cerrado',
      versionNumber: params.record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        {
          id: `lock13_${Date.now()}`,
          atISO: nowISO,
          actorUid: params.actorUid,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: 'CIERRE_BLOQUEO_OFICIAL',
          summary: `Registro artístico cerrado e inmutable.`,
        },
        ...params.record.history,
      ].slice(0, 30),
    },
  };
}

export function appendStage13CorrectionPure(params: {
  record: Stage13Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02Code?: string;
  reason: string;
  correctionText: string;
}): { ok: boolean; record?: Stage13Record; error?: string } {
  if (!isLeadershipStage13Pure(params.actorRole, params.actorAx02Code) && !isArtisticFacultyStage13Pure(params.actorRole, params.actorAx02Code)) {
    return { ok: false, error: 'Solo Dirección o docencia autorizada puede emitir enmiendas aditivas.' };
  }
  if (!params.reason.trim() || !params.correctionText.trim()) {
    return { ok: false, error: 'Motivo y texto de enmienda son obligatorios.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE13.test(`${params.reason} ${params.correctionText}`)) {
    return { ok: false, error: 'La enmienda no puede incluir diagnósticos ni prescripciones clínicas.' };
  }

  const nowISO = new Date().toISOString();
  const entry: Stage13CorrectionEntry = {
    id: `corr13_${Date.now()}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    reason: params.reason.trim(),
    correctionText: params.correctionText.trim(),
  };

  return {
    ok: true,
    record: {
      ...params.record,
      corrections: [entry, ...(params.record.corrections || [])],
      versionNumber: params.record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        {
          id: `hcorr13_${Date.now()}`,
          atISO: nowISO,
          actorUid: params.actorUid,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: 'ENMIENDA_ADITIVA',
          summary: `Enmienda: ${params.reason.trim()}`,
        },
        ...params.record.history,
      ].slice(0, 30),
    },
  };
}

export function appendStage13AccessLogPure(
  record: Stage13Record,
  viewer: Stage13ViewerContext,
  action: string
): Stage13Record {
  const entry: Stage13AccessLogEntry = {
    id: `acc13_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: new Date().toISOString(),
    viewerUid: viewer.uid,
    viewerRole: String(viewer.role),
    viewerAx02Code: viewer.ax02Code,
    action,
  };
  return {
    ...record,
    accessLogs: [entry, ...(record.accessLogs || [])].slice(0, 25),
  };
}

export interface Stage13BatchRowInput {
  ax13Code?: string;
  artistName: string;
  productionTitle?: string;
  sedeName?: string;
  disciplineOrService?: string;
  technicalLevel?: string;
  rehearsalAttendancePct?: number;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
}

export interface Stage13BatchPreviewResult {
  totalRows: number;
  validRows: Stage13BatchRowInput[];
  invalidRows: Array<{ index: number; artistName: string; errors: string[] }>;
}

export function buildStage13BatchPreviewPure(
  rows: Stage13BatchRowInput[],
  defaultCode = 'AX-13-063'
): Stage13BatchPreviewResult {
  const validRows: Stage13BatchRowInput[] = [];
  const invalidRows: Array<{ index: number; artistName: string; errors: string[] }> = [];

  rows.forEach((row, index) => {
    const errors: string[] = [];
    const code = row.ax13Code || defaultCode;
    if (!getStage13Capability(code)) {
      errors.push(`Código AX-13 inválido: ${code}`);
    }
    if (!String(row.artistName || '').trim()) {
      errors.push('Falta nombre del alumno/intérprete.');
    }
    if (row.isMinor && (!row.guardianVerified || !row.guardianConsentVerified)) {
      errors.push('Menor sin verificación y consentimiento del responsable legal.');
    }
    if (errors.length > 0) {
      invalidRows.push({ index: index + 1, artistName: row.artistName || `Fila ${index + 1}`, errors });
    } else {
      validRows.push({ ...row, ax13Code: code });
    }
  });

  return { totalRows: rows.length, validRows, invalidRows };
}

export function mapStage13RecordToMinimizedExportRowPure(record: Stage13Record) {
  return {
    codigo: record.ax13Code,
    categoria: record.categoryId,
    sede: record.sedeName,
    disciplina: record.disciplineOrService,
    obra: record.productionTitle || '—',
    estado: record.status,
    resumen: record.derivedMetrics?.summaryLabel || '—',
    bloqueado: record.isLocked ? 'Sí' : 'No',
    fechaActualizacion: record.updatedAtISO.slice(0, 10),
  };
}

export function computeStage13AnalyticsPure(records: Stage13Record[]) {
  const totalRecords = records.length;
  const lockedCount = records.filter((r) => r.isLocked).length;
  const minorConsentOkCount = records.filter(
    (r) => r.isMinor && r.guardianVerified && r.guardianConsentVerified
  ).length;
  const nonClinicalCount = records.filter((r) =>
    ['AX-13-007', 'AX-13-030', 'AX-13-094'].includes(r.ax13Code)
  ).length;
  const byCategory: Record<string, number> = {};
  for (const r of records) {
    byCategory[r.categoryId] = (byCategory[r.categoryId] || 0) + 1;
  }

  return {
    totalRecords,
    lockedCount,
    minorConsentOkCount,
    nonClinicalCount,
    byCategory,
    coveragePct: Math.min(100, Math.round((Object.keys(byCategory).length / 10) * 100)),
  };
}

export function buildDevSeedStage13Records(institutionId: string): Stage13Record[] {
  const isSecondInst =
    institutionId.includes('conservatorio') ||
    institutionId.includes('sur') ||
    institutionId.includes('apex');
  const sedeName = isSecondInst ? 'Sede Conservatorio & Danza Sur' : 'Sede Centro Cultural Principal';
  const nowISO = '2026-12-01T15:00:00.000Z';

  const make = (
    idSuffix: string,
    ax13Code: string,
    opts: {
      discipline: string;
      productionTitle?: string;
      artistName?: string;
      artistUid?: string;
      guardianUid?: string;
      isMinor?: boolean;
      guardianVerified?: boolean;
      guardianConsentVerified?: boolean;
      status?: string;
      isLocked?: boolean;
      payload: Record<string, unknown>;
    }
  ): Stage13Record => {
    const cap = getStage13Capability(ax13Code) || ATHLONIX_STAGE13_CAPABILITIES[0];
    return {
      id: `seed13_${institutionId}_${idSuffix}`,
      institutionId,
      ax13Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      disciplineOrService: opts.discipline,
      responsibleName: isSecondInst ? 'Mtra. Valeria Quiroga' : 'Dir. Artístico Martín Sosa',
      productionTitle: opts.productionTitle,
      artistName: opts.artistName,
      artistUid: opts.artistUid,
      guardianUid: opts.guardianUid,
      artistDniMasked: opts.artistName ? maskDniStage13Pure('45982311') : undefined,
      status: opts.status || cap.workflowStates[1] || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(opts.isMinor),
      guardianVerified: Boolean(opts.guardianVerified),
      guardianConsentVerified: Boolean(opts.guardianConsentVerified),
      pedagogicalSourceValidated: Boolean(opts.payload.pedagogicalSource),
      bibliographicSource: opts.payload.pedagogicalSource ? String(opts.payload.pedagogicalSource) : undefined,
      isLocked: Boolean(opts.isLocked),
      payload: opts.payload,
      derivedMetrics: computeStage13DerivedMetricsPure(cap.code, opts.payload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `hseed13_${idSuffix}`,
          atISO: nowISO,
          actorUid: 'seed_admin',
          actorName: isSecondInst ? 'Mtra. Valeria Quiroga' : 'Dir. Artístico Martín Sosa',
          actorRole: 'Director Técnico (DT)',
          action: 'ALTA_INICIAL_DESARROLLO',
          summary: `${cap.code} · ${cap.title}`,
        },
      ],
      createdByUid: 'seed_admin',
      createdByName: isSecondInst ? 'Mtra. Valeria Quiroga' : 'Dir. Artístico Martín Sosa',
      createdByRole: 'Director Técnico (DT)',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
  };

  return [
    make('danza_nivel', 'AX-13-001', {
      discipline: 'Danza Contemporánea',
      artistName: isSecondInst ? 'Camila Duarte' : 'Sofía Navarro',
      artistUid: 'uid_alumno_1',
      guardianUid: 'uid_tutor_1',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      payload: {
        artistName: isSecondInst ? 'Camila Duarte' : 'Sofía Navarro',
        technicalLevel: 'Intermedio',
        danceStyle: 'Contemporáneo',
        placementAxis: 84,
        technicalNote: 'Buen trabajo de piso y espirales; consolidar caída controlada.',
      },
    }),
    make('cuidado_vocal', 'AX-13-030', {
      discipline: 'Canto Popular & Lírico',
      artistName: isSecondInst ? 'Tomás Pereyra' : 'Valentina Ruiz',
      payload: {
        artistName: isSecondInst ? 'Tomás Pereyra' : 'Valentina Ruiz',
        pedagogicalSource: 'Manual de Higiene Vocal Docente (Uso Educativo No Clínico)',
        hygieneRecommendation: 'Calentamiento progresivo de 12 min antes del ensayo general y pausas de reposo vocal cada 45 min.',
        hoarsenessOrFatigueFlag: false,
      },
    }),
    make('jurado_privado', 'AX-13-054', {
      discipline: 'Teatro y Dramaturgia',
      productionTitle: 'Obra Anual — El Jardín de las Luces',
      artistName: isSecondInst ? 'Mateo Ferreyra' : 'Julián Acosta',
      payload: {
        artistName: isSecondInst ? 'Mateo Ferreyra' : 'Julián Acosta',
        jurorName: 'Dir. Teatral Paula Benítez',
        privateJuryNotes: 'Excelente escucha escénica; reservar para rol protagonista o alternante principal.',
      },
    }),
    make('vestuario_medidas', 'AX-13-071', {
      discipline: 'Danza Clásica / Ballet',
      artistName: isSecondInst ? 'Camila Duarte' : 'Sofía Navarro',
      artistUid: 'uid_alumno_1',
      guardianUid: 'uid_tutor_1',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      payload: {
        artistName: isSecondInst ? 'Camila Duarte' : 'Sofía Navarro',
        chestCm: 78,
        waistCm: 62,
        hipCm: 84,
        shoeSize: '37',
      },
    }),
    make('gala_orden', 'AX-13-082', {
      discipline: 'Centro Cultural Multidisciplinario',
      productionTitle: isSecondInst ? 'Gala Sur 2026' : 'Festival Arte Vanguardia 2026',
      isLocked: true,
      status: 'Cerrado',
      payload: {
        productionTitle: isSecondInst ? 'Gala Sur 2026' : 'Festival Arte Vanguardia 2026',
        slotOrder: 4,
        pieceTitle: 'Cuadro 4 — Ensamble Coral y Contemporáneo',
        runtimeMinutes: 14,
      },
    }),
  ];
}
