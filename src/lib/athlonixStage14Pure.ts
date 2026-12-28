import {
  ATHLONIX_STAGE14_CAPABILITIES,
  type Ax14CapabilityProfile,
  type Ax14CategoryId,
  STAGE14_LOCAL_ANALYTICS_NOTICE,
  STAGE14_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE14_WATER_QUALITY_STANDARDS,
  type Stage14PrivacyTier,
  type Stage14ProtectionLevel,
  getStage14Capability,
} from '../data/athlonixStage14Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export {
  STAGE14_LOCAL_ANALYTICS_NOTICE,
  STAGE14_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE14_WATER_QUALITY_STANDARDS,
};

export interface Stage14HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage14CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage14AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage14DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage14Record {
  id: string;
  institutionId: string;
  ax14Code: string;
  categoryId: Ax14CategoryId;
  sedeName: string;
  basinName: string;
  disciplineOrService: string;
  responsibleName: string;
  laneGroup?: string;
  participantId?: string;
  participantName?: string;
  participantUid?: string;
  participantDniMasked?: string;
  guardianUid?: string;
  status: string;
  privacyTier: Stage14PrivacyTier;
  protectionLevel: Stage14ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  aptitudeClearanceVerified?: boolean;
  aptitudeCertificateRef?: string;
  aptitudeExpiryDate?: string;
  directionApproved?: boolean;
  approvedByName?: string;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage14DerivedMetrics;
  versionNumber: number;
  corrections: Stage14CorrectionEntry[];
  accessLogs: Stage14AccessLogEntry[];
  history: Stage14HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage14ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage14AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE14 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|obst[eé]trico|kin[eé]sico|psiqui[aá]trico|nutricional|autom[aá]tico)|prescripci[oó]n\s+(m[eé]dica|cl[ií]nica|obst[eé]trica|autom[aá]tica)|tratamiento\s+(m[eé]dico|cl[ií]nico|farmacol[oó]gico|autom[aá]tico|terap[eé]utico\s+autom[aá]tico)|dieta\s+cl[ií]nica(\s+autom[aá]tica)?|receta\s+m[eé]dica|medicaci[oó]n\s+indicada|patolog[ií]a\s+diagnosticada|reposo\s+absoluto\s+indicado)/i;

const LEADERSHIP_ROLES_STAGE14: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const AQUATIC_INSTRUCTOR_ROLES_STAGE14: string[] = [
  ...LEADERSHIP_ROLES_STAGE14,
  'Director Técnico (DT)',
  'Profesor',
  'Entrenador',
  'Preparador Físico',
];

const HEALTH_REFERRAL_ROLES_STAGE14: string[] = [
  ...LEADERSHIP_ROLES_STAGE14,
  'Fisioterapeuta',
  'Nutricionista',
];

const PARTICIPANT_ROLES_STAGE14: string[] = [
  'Alumno',
  'Atleta/Deportista',
  'Cliente',
  'Usuario general',
];

export function isDerivedViewerStage14Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage14Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage14Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-001' ||
    ax02Code === 'AX-02-002' ||
    ax02Code === 'AX-02-003' ||
    ax02Code === 'AX-02-005' ||
    ax02Code === 'AX-02-007' ||
    ax02Code === 'AX-02-084' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE14.includes(role);
}

export function isAquaticInstructorStage14Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage14Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-033' || ax02Code === 'AX-02-039' || ax02Code === 'AX-02-081' || ax02Code === 'AX-02-082') {
    return true;
  }
  return AQUATIC_INSTRUCTOR_ROLES_STAGE14.includes(role);
}

export function isWaterOpsRoleStage14Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage14Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-081' || ax02Code === 'AX-02-082' || ax02Code === 'AX-02-084' || ax02Code === 'AX-02-086') {
    return true;
  }
  return AQUATIC_INSTRUCTOR_ROLES_STAGE14.includes(role);
}

export function isHealthReferralRoleStage14Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage14Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-041' || ax02Code === 'AX-02-042' || ax02Code === 'AX-02-043' || ax02Code === 'AX-02-044') {
    return true;
  }
  return HEALTH_REFERRAL_ROLES_STAGE14.includes(role);
}

export function maskDniStage14Pure(rawDni?: string): string {
  const digits = String(rawDni ?? '').replace(/\D/g, '');
  if (digits.length < 4) return 'DNI-***';
  return `***-${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage14Pure(url?: string): boolean {
  if (!url || !url.trim()) return true;
  return /^https:\/\/[^\s]+$/i.test(url.trim());
}

export function isGuardedSafetyTierStage14(tier: Stage14PrivacyTier): boolean {
  return (
    tier === 'pool_safety_clinical_guarded' ||
    tier === 'aquatic_direction_private' ||
    tier === 'family_minor_safeguarding'
  );
}

export function evaluateStage14AccessPure(
  record: Pick<
    Stage14Record,
    'institutionId' | 'ax14Code' | 'privacyTier' | 'protectionLevel' | 'participantUid' | 'guardianUid'
  >,
  viewer: Stage14ViewerContext
): Stage14AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otro natatorio/institución.',
    };
  }

  if (isDerivedViewerStage14Pure(viewer.ax02Code)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Perfil AX-02-098 bloqueado para acceso operativo directo.',
    };
  }

  const cap = getStage14Capability(record.ax14Code);
  const roleStr = String(viewer.role || '');
  const isOwner = Boolean(record.participantUid && record.participantUid === viewer.uid);
  const isGuardian = Boolean(record.guardianUid && record.guardianUid === viewer.uid);
  const isLeader = isLeadershipStage14Pure(roleStr, viewer.ax02Code);
  const isInstructor = isAquaticInstructorStage14Pure(roleStr, viewer.ax02Code);
  const isHealth = isHealthReferralRoleStage14Pure(roleStr, viewer.ax02Code);

  if (record.privacyTier === 'aquatic_direction_private') {
    if (!isLeader && roleStr !== 'Director Técnico (DT)' && !(record.ax14Code === 'AX-14-079' && roleStr === 'Profesor')) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Registro restringido a Dirección Acuática, Seguridad o Coordinación autorizada.',
      };
    }
    return {
      allowed: true,
      readOnly: !isLeader && roleStr !== 'Director Técnico (DT)',
      redactedPrivateFields: false,
    };
  }

  if (record.privacyTier === 'pool_safety_clinical_guarded') {
    if (!isLeader && !isHealth && roleStr !== 'Director Técnico (DT)' && roleStr !== 'Profesor' && !isOwner && !isGuardian) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Acceso confidencial restringido a Seguridad Acuática, Profesionales habilitados o Titular/Tutor.',
      };
    }
    if (isOwner || isGuardian) {
      return {
        allowed: true,
        readOnly: true,
        redactedPrivateFields: record.ax14Code === 'AX-14-039',
      };
    }
    return { allowed: true, readOnly: false, redactedPrivateFields: false };
  }

  if (record.privacyTier === 'family_minor_safeguarding') {
    if (isLeader || isInstructor || isOwner || isGuardian) {
      return {
        allowed: true,
        readOnly: PARTICIPANT_ROLES_STAGE14.includes(roleStr) && record.ax14Code !== 'AX-14-081' && record.ax14Code !== 'AX-14-082',
        redactedPrivateFields: false,
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Salvaguarda de menores: accesible solo para tutor legal verificado, dirección o docente responsable.',
    };
  }

  if (record.privacyTier === 'water_quality_ops') {
    if (isWaterOpsRoleStage14Pure(roleStr, viewer.ax02Code) || roleStr === 'Árbitro / Juez') {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (record.ax14Code === 'AX-14-099') {
      return { allowed: true, readOnly: true, redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Operación técnica y calidad del agua restringida al staff acuático.',
    };
  }

  if (record.privacyTier === 'instructor_safety_notes') {
    if (isInstructor || isHealth) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (isOwner || isGuardian || roleStr === 'Usuario general') {
      return { allowed: true, readOnly: true, redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Notas pedagógicas de pileta accesibles solo al cuerpo docente o titular.',
    };
  }

  // aquatic_participant_shared
  if (cap && !cap.allowedRoles.includes(roleStr as SportProRole) && !isLeader && !isInstructor) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: `Rol ${roleStr} sin permiso para ${cap?.title || 'esta función'}.`,
    };
  }

  const canWrite = cap ? canWriteStage14RecordPure(cap, viewer) : isInstructor;
  return { allowed: true, readOnly: !canWrite, redactedPrivateFields: false };
}

export function canWriteStage14RecordPure(
  cap: Pick<Ax14CapabilityProfile, 'code' | 'writeRoles' | 'privacyTier'>,
  viewer: Pick<Stage14ViewerContext, 'role' | 'ax02Code'>
): boolean {
  if (isDerivedViewerStage14Pure(viewer.ax02Code)) return false;
  const roleStr = String(viewer.role || '');
  if (isLeadershipStage14Pure(roleStr, viewer.ax02Code)) return true;
  if (cap.code === 'AX-14-081' || cap.code === 'AX-14-082' || cap.code === 'AX-14-088') {
    if (roleStr === 'Usuario general' || roleStr === 'Alumno' || roleStr === 'Cliente') return true;
  }
  return cap.writeRoles.includes(roleStr as SportProRole);
}

export function sanitizeStage14RecordForViewerPure(
  record: Stage14Record,
  viewer: Stage14ViewerContext
): Stage14Record | null {
  const decision = evaluateStage14AccessPure(record, viewer);
  if (!decision.allowed) return null;
  if (!decision.redactedPrivateFields) return record;
  return {
    ...record,
    participantDniMasked: undefined,
    aptitudeCertificateRef: record.aptitudeCertificateRef ? '[Validado · Reserva Confidencial]' : undefined,
    payload: {
      ...record.payload,
      internalSafetyNote: '[Reservado para Staff Acuático / Dirección]',
      supervisionMeasure:
        record.ax14Code === 'AX-14-039' ? '[Medida interna reservada al deck]' : record.payload?.supervisionMeasure,
    },
    accessLogs: [],
  };
}

export interface Stage14ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateStage14DraftPure(
  draft: Partial<Stage14Record>,
  cap?: Ax14CapabilityProfile
): Stage14ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const capability = cap ?? (draft.ax14Code ? getStage14Capability(draft.ax14Code) : undefined);

  if (!draft.institutionId?.trim()) {
    errors.push('institutionId obligatorio para aislamiento multi-institución.');
  }
  if (!capability) {
    errors.push('Función válida obligatoria.');
    return { valid: false, errors, warnings };
  }
  if (!draft.sedeName?.trim()) {
    errors.push('Debe indicar la sede.');
  }
  if (!draft.basinName?.trim()) {
    errors.push('Debe seleccionar pileta / vaso de natación.');
  }
  if (!draft.disciplineOrService?.trim()) {
    errors.push('Debe indicar la disciplina o actividad acuática.');
  }
  if (!draft.responsibleName?.trim()) {
    errors.push('Debe indicar el responsable técnico o del registro.');
  }

  const payload = draft.payload ?? {};
  const payloadSerialized = JSON.stringify(payload);
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE14.test(payloadSerialized)) {
    errors.push(
      'Bloqueo profesional: ATHLONIX no emite diagnósticos médicos, indicaciones obstétricas ni prescripciones clínicas automáticas.'
    );
  }

  if (!isHttpsMediaUrlStage14Pure(draft.mediaUrl)) {
    errors.push('Las URLs de archivos o certificados deben usar protocolo https:// seguro.');
  }

  // Minor consent & safeguarding gate
  const needsMinorConsent =
    Boolean(draft.isMinor) ||
    Boolean(capability.requiresMinorConsent);

  if (needsMinorConsent) {
    if (draft.isMinor !== false && (capability.requiresMinorConsent || draft.isMinor)) {
      if (!draft.guardianVerified || !draft.guardianConsentVerified) {
        errors.push(
          `${capability.title} requiere verificación del responsable legal y consentimiento de salvaguarda para menores.`
        );
      }
    }
  }

  // Pregnancy / obstetric medical clearance gate
  if (capability.requiresAptitudeClearance || capability.code === 'AX-14-067') {
    const certRef = String(draft.aptitudeCertificateRef || payload.aptitudeCertificateRef || '').trim();
    const expiry = String(draft.aptitudeExpiryDate || payload.aptitudeExpiryDate || '').trim();
    if (!draft.aptitudeClearanceVerified || !certRef) {
      errors.push(
        `${capability.title} exige verificación expresa de certificado de apto médico obstétrico/profesional vigente.`
      );
    }
    if (expiry) {
      const todayISO = new Date().toISOString().slice(0, 10);
      if (expiry < todayISO) {
        errors.push(`El certificado de apto médico venció (${expiry}). Requiere renovación profesional.`);
      }
    }
  }

  // Lifeguard revalidation gate
  if (capability.code === 'AX-14-071') {
    const revalExpiry = String(payload.revalidationExpiryDate || '').trim();
    if (!String(payload.lifeguardCredentialId || '').trim()) {
      errors.push('Requiere número de libreta o matrícula habilitante de guardavidas.');
    }
    if (revalExpiry) {
      const todayISO = new Date().toISOString().slice(0, 10);
      if (revalExpiry < todayISO) {
        warnings.push(`ALERTA GUARDAVIDAS: Reválida anual vencida (${revalExpiry}). Bloquear turno en deck hasta renovar.`);
      }
    }
  }

  // Non-clinical preventative notice for seniors / mobility / low impact
  if (capability.requiresNonClinicalBoundary && !String(payload.aptitudeCertificateRef || draft.aptitudeCertificateRef || '').trim()) {
    warnings.push('Recomendado registrar referencia de apto físico o derivación profesional habilitada.');
  }

  // Water quality boundary notices
  if (capability.categoryId === '14.5') {
    const ph = Number(payload.phValue);
    const cl = Number(payload.freeChlorinePpm);
    if (Number.isFinite(ph) && (ph < 7.0 || ph > 7.8)) {
      warnings.push(`pH ${ph} fuera de rango operativo seguro (7.2-7.6): activar protocolo de cierre preventivo.`);
    }
    if (Number.isFinite(cl) && (cl < 0.8 || cl > 3.5)) {
      warnings.push(`Cloro libre ${cl} ppm fuera de banda (1.0-3.0 ppm): revisar dosificación antes de habilitar baño.`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

/* -------------------------------------------------------------------------- */
/* 5 DETERMINISTIC LOCAL AQUATIC CALCULATORS (ZERO PAID AI)                    */
/* -------------------------------------------------------------------------- */

export interface SwimProgressionPaceResult {
  recommendedLevel: string;
  assignedLaneTier: string;
  sendOffLabel: string;
  totalProgrammedMeters: number;
  swolfIndex: number | null;
  laneCapacityRatioPct: number;
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateSwimSchoolProgressionAndPacePure(input: {
  waterConfidenceScore?: number;
  autonomousMeters?: number;
  deepZoneCleared?: boolean;
  basePace100mSec?: number;
  assignedSwimmers?: number;
  maxSwimmersPerLane?: number;
  repsCount?: number;
  repDistanceMeters?: number;
  lengthSeconds?: number;
  strokeCount?: number;
}): SwimProgressionPaceResult {
  const confidence = Math.max(1, Math.min(5, Number(input.waterConfidenceScore ?? 3)));
  const meters = Math.max(0, Number(input.autonomousMeters ?? 15));
  const deepOk = Boolean(input.deepZoneCleared);

  let recommendedLevel = 'Burbuja / Ambientación Inicial';
  if (meters >= 100 && deepOk && confidence >= 4) {
    recommendedLevel = 'Perfeccionamiento / Pre-Equipo';
  } else if (meters >= 50 && deepOk) {
    recommendedLevel = 'Tiburón (Crol, Espalda, Pecho y Zona Profunda)';
  } else if (meters >= 25 && confidence >= 3) {
    recommendedLevel = 'Delfín (Desplazamiento Crol & Espalda)';
  } else if (meters >= 10 || confidence >= 3) {
    recommendedLevel = 'Pez (Flotación y Respiración Autónoma)';
  }

  const pace = Math.max(45, Math.min(240, Number(input.basePace100mSec ?? 115)));
  const mins = Math.floor(pace / 60);
  const secs = Math.round(pace % 60);
  const paceStr = `${mins}:${String(secs).padStart(2, '0')}/100m`;
  const sendOffSec = Math.ceil((pace + 15) / 5) * 5;
  const sendOffLabel = `Salida cada ${Math.floor(sendOffSec / 60)}:${String(sendOffSec % 60).padStart(2, '0')}/100m (${paceStr})`;

  const assignedLaneTier =
    pace <= 80
      ? 'Carril Rápido (Competitivo / Triatlón)'
      : pace <= 115
      ? 'Carril Ritmo Medio (Perfeccionamiento / Fitness)'
      : 'Carril Inicial / Enseñanza';

  const reps = Math.max(1, Number(input.repsCount ?? 4));
  const repDist = Math.max(25, Number(input.repDistanceMeters ?? 50));
  const totalProgrammedMeters = reps * repDist;

  const lengthSec = Number(input.lengthSeconds ?? 0);
  const strokes = Number(input.strokeCount ?? 0);
  const swolfIndex = lengthSec > 0 && strokes > 0 ? Math.round((lengthSec + strokes) * 10) / 10 : null;

  const swimmers = Math.max(0, Number(input.assignedSwimmers ?? 6));
  const laneCap = Math.max(1, Number(input.maxSwimmersPerLane ?? 8));
  const laneCapacityRatioPct = Math.round((swimmers / laneCap) * 100);

  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = `Ubicación sugerida: ${assignedLaneTier}. ${sendOffLabel}.`;
  if (laneCapacityRatioPct > 100) {
    severity = 'alert';
    recommendation = `Carril excedido (${swimmers}/${laneCap} nadadores, ${laneCapacityRatioPct}%). Desdoblar grupo o habilitar carril adicional.`;
  } else if (laneCapacityRatioPct >= 85) {
    severity = 'warning';
    recommendation = `Carril cercano al tope (${swimmers}/${laneCap}). Verificar sentido antihorario y pausas en esquinas.`;
  }

  return {
    recommendedLevel,
    assignedLaneTier,
    sendOffLabel,
    totalProgrammedMeters,
    swolfIndex,
    laneCapacityRatioPct,
    severity,
    recommendation,
  };
}

export interface PoolSafetyWatchResult {
  swimmerToLifeguardRatio: number;
  guardCoverageStatus: 'OPTIMA' | 'AJUSTADA' | 'CRITICA';
  revalidationExpired: boolean;
  visibilityAlert: boolean;
  minorDeepZoneAllowed: boolean;
  severity: 'ok' | 'warning' | 'alert';
  actionNote: string;
}

export function evaluatePoolSafetyAndWatchCoveragePure(input: {
  swimmersInWater: number;
  activeLifeguards: number;
  bottomDrainVisible?: boolean;
  revalidationExpiryDate?: string;
  deepZoneCleared?: boolean;
  isMinor?: boolean;
  guardianConsentVerified?: boolean;
  referenceDateISO?: string;
}): PoolSafetyWatchResult {
  const swimmers = Math.max(0, Number(input.swimmersInWater || 0));
  const guards = Math.max(0, Number(input.activeLifeguards || 0));
  const ratio = guards > 0 ? Math.round((swimmers / guards) * 10) / 10 : swimmers > 0 ? 999 : 0;
  const visibilityAlert = input.bottomDrainVisible === false;
  const todayISO = input.referenceDateISO || new Date().toISOString().slice(0, 10);
  const revalidationExpired = Boolean(input.revalidationExpiryDate && input.revalidationExpiryDate < todayISO);

  const minorDeepZoneAllowed = input.isMinor
    ? Boolean(input.deepZoneCleared && input.guardianConsentVerified)
    : Boolean(input.deepZoneCleared ?? true);

  let guardCoverageStatus: 'OPTIMA' | 'AJUSTADA' | 'CRITICA' = 'OPTIMA';
  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let actionNote = 'Vigilancia y visibilidad de fondo dentro de parámetros seguros.';

  if (visibilityAlert || (swimmers > 0 && guards === 0) || ratio > 35 || revalidationExpired) {
    guardCoverageStatus = 'CRITICA';
    severity = 'alert';
    if (swimmers > 0 && guards === 0) {
      actionNote = 'CRÍTICO: Bañistas en agua sin guardavidas activo en puesto. Desalojar espejo de agua de inmediato.';
    } else if (visibilityAlert) {
      actionNote = 'CRÍTICO: Rejilla de fondo no visible. Cerrar pileta preventivamente hasta recuperar transparencia.';
    } else if (revalidationExpired) {
      actionNote = `CRÍTICO: Reválida de guardavidas vencida (${input.revalidationExpiryDate}). Reemplazar guardia con banco de suplentes.`;
    } else {
      actionNote = `CRÍTICO: Ratio ${ratio}:1 supera máximo recomendado (35:1). Sumar segundo guardavidas en deck.`;
    }
  } else if (ratio > 25) {
    guardCoverageStatus = 'AJUSTADA';
    severity = 'warning';
    actionNote = `Ratio ${ratio}:1 elevado. Acortar rotaciones de vigilancia a 30 min y reforzar zona profunda.`;
  }

  return {
    swimmerToLifeguardRatio: ratio,
    guardCoverageStatus,
    revalidationExpired,
    visibilityAlert,
    minorDeepZoneAllowed,
    severity,
    actionNote,
  };
}

export interface WaterQualityEvaluationResult {
  overallState: 'HABILITADA' | 'ATENCION_AJUSTE' | 'CIERRE_PREVENTIVO';
  phInRange: boolean;
  freeChlorineInRange: boolean;
  combinedChlorineOk: boolean;
  tempInRange: boolean;
  humidityInRange: boolean;
  turbidityOk: boolean;
  alerts: string[];
  severity: 'ok' | 'warning' | 'alert';
}

export function evaluateWaterQualityAndEnvironmentPure(input: {
  phValue: number;
  freeChlorinePpm: number;
  combinedChlorinePpm?: number;
  waterTempC: number;
  poolUseCategory?: 'sport' | 'teaching';
  humidityPct?: number;
  turbidityNtu?: number;
}): WaterQualityEvaluationResult {
  const std = STAGE14_WATER_QUALITY_STANDARDS;
  const ph = Number(input.phValue);
  const freeCl = Number(input.freeChlorinePpm);
  const combCl = Number(input.combinedChlorinePpm ?? 0.2);
  const temp = Number(input.waterTempC);
  const isTeaching = input.poolUseCategory === 'teaching';
  const tempMin = isTeaching ? std.teachingPoolTempMinC : std.sportPoolTempMinC;
  const tempMax = isTeaching ? std.teachingPoolTempMaxC : std.sportPoolTempMaxC;
  const humidity = Number(input.humidityPct ?? 60);
  const turbidity = Number(input.turbidityNtu ?? 0.2);

  const phInRange = ph >= std.phMin && ph <= std.phMax;
  const freeChlorineInRange = freeCl >= std.freeChlorineMinPpm && freeCl <= std.freeChlorineMaxPpm;
  const combinedChlorineOk = combCl <= std.combinedChlorineMaxPpm;
  const tempInRange = temp >= tempMin && temp <= tempMax;
  const humidityInRange = humidity >= std.indoorHumidityMinPct && humidity <= std.indoorHumidityMaxPct;
  const turbidityOk = turbidity <= std.turbidityMaxNtu;

  const alerts: string[] = [];
  let criticalClosure = false;

  if (!phInRange) {
    if (ph < 7.0 || ph > 7.8) criticalClosure = true;
    alerts.push(`pH ${ph.toFixed(2)} fuera de banda ideal (${std.phMin}–${std.phMax}).`);
  }
  if (!freeChlorineInRange) {
    if (freeCl < 0.8 || freeCl > 3.5) criticalClosure = true;
    alerts.push(`Cloro libre ${freeCl.toFixed(2)} ppm fuera de banda (${std.freeChlorineMinPpm}–${std.freeChlorineMaxPpm} ppm).`);
  }
  if (!combinedChlorineOk) {
    alerts.push(`Cloro combinado ${combCl.toFixed(2)} ppm > ${std.combinedChlorineMaxPpm} ppm (renovar agua / ventilación).`);
  }
  if (!tempInRange) {
    alerts.push(`Temperatura ${temp.toFixed(1)}°C fuera de objetivo (${tempMin}–${tempMax}°C).`);
  }
  if (!humidityInRange) {
    alerts.push(`Humedad ambiente ${humidity.toFixed(0)}% fuera de rango (${std.indoorHumidityMinPct}–${std.indoorHumidityMaxPct}%).`);
  }
  if (!turbidityOk) {
    if (turbidity > 1.0) criticalClosure = true;
    alerts.push(`Turbidez ${turbidity.toFixed(2)} NTU supera umbral cristalino (${std.turbidityMaxNtu} NTU).`);
  }

  const overallState: 'HABILITADA' | 'ATENCION_AJUSTE' | 'CIERRE_PREVENTIVO' = criticalClosure
    ? 'CIERRE_PREVENTIVO'
    : alerts.length > 0
    ? 'ATENCION_AJUSTE'
    : 'HABILITADA';

  const severity: 'ok' | 'warning' | 'alert' =
    overallState === 'CIERRE_PREVENTIVO' ? 'alert' : overallState === 'ATENCION_AJUSTE' ? 'warning' : 'ok';

  return {
    overallState,
    phInRange,
    freeChlorineInRange,
    combinedChlorineOk,
    tempInRange,
    humidityInRange,
    turbidityOk,
    alerts,
    severity,
  };
}

export interface SwimMeetHeatAssignmentItem {
  heatNumber: number;
  lane: number;
  swimmerName: string;
  seedTimeSec: number;
}

export interface SwimMeetHeatsAndTimesResult {
  totalHeats: number;
  laneOrderPattern: number[];
  assignments: SwimMeetHeatAssignmentItem[];
  pbImproved: boolean;
  deltaSeconds: number;
  relayTotalSeconds: number | null;
  severity: 'ok' | 'warning' | 'alert';
  summary: string;
}

export function evaluateSwimMeetHeatsAndTimesPure(input: {
  lanesAvailable?: 6 | 8;
  entries?: Array<{ swimmerName: string; seedTimeSec: number }>;
  swimmersSeedCount?: number;
  previousBestSec?: number;
  currentTimeSec?: number;
  relaySplitsSec?: number[];
  dqCode?: string;
}): SwimMeetHeatsAndTimesResult {
  const lanes = input.lanesAvailable === 8 ? 8 : 6;
  const laneOrderPattern = lanes === 8 ? [4, 5, 3, 6, 2, 7, 1, 8] : [3, 4, 2, 5, 1, 6];

  const sourceEntries =
    input.entries && input.entries.length > 0
      ? [...input.entries].sort((a, b) => a.seedTimeSec - b.seedTimeSec)
      : Array.from({ length: Math.max(1, Math.min(48, Number(input.swimmersSeedCount ?? 6))) }, (_, idx) => ({
          swimmerName: `Nadador #${idx + 1}`,
          seedTimeSec: Math.round((31.5 + idx * 1.4) * 100) / 100,
        }));

  const totalHeats = Math.max(1, Math.ceil(sourceEntries.length / lanes));
  const assignments: SwimMeetHeatAssignmentItem[] = [];

  for (let h = 0; h < totalHeats; h += 1) {
    // Fastest heat runs last (FINA standard: heat 1 slowest -> heat N fastest)
    const sliceStart = Math.max(0, sourceEntries.length - (totalHeats - h) * lanes);
    const sliceEnd = Math.min(sourceEntries.length, sourceEntries.length - (totalHeats - 1 - h) * lanes);
    const heatEntries = sourceEntries.slice(sliceStart, sliceEnd);
    heatEntries.forEach((entry, rankIdx) => {
      assignments.push({
        heatNumber: h + 1,
        lane: laneOrderPattern[rankIdx] ?? rankIdx + 1,
        swimmerName: entry.swimmerName,
        seedTimeSec: entry.seedTimeSec,
      });
    });
  }

  const prev = Number(input.previousBestSec ?? 0);
  const curr = Number(input.currentTimeSec ?? 0);
  const deltaSeconds = prev > 0 && curr > 0 ? Math.round((curr - prev) * 100) / 100 : 0;
  const pbImproved = prev > 0 && curr > 0 && curr < prev;

  const relayTotalSeconds =
    input.relaySplitsSec && input.relaySplitsSec.length > 0
      ? Math.round(input.relaySplitsSec.reduce((acc, v) => acc + Number(v || 0), 0) * 100) / 100
      : null;

  const hasDq = Boolean(input.dqCode && !input.dqCode.toLowerCase().includes('sin falta'));
  const severity: 'ok' | 'warning' | 'alert' = hasDq ? 'warning' : 'ok';
  const summary = hasDq
    ? `Prueba con observación técnica (${input.dqCode}). ${totalHeats} serie(s) sembradas en ${lanes} carriles.`
    : pbImproved
    ? `Nuevo Personal Best (${deltaSeconds}s). ${totalHeats} serie(s) sembradas en ${lanes} carriles.`
    : `${totalHeats} serie(s) sembradas en ${lanes} carriles con patrón central ${laneOrderPattern.join('-')}.`;

  return {
    totalHeats,
    laneOrderPattern,
    assignments,
    pbImproved,
    deltaSeconds,
    relayTotalSeconds,
    severity,
    summary,
  };
}

export interface AquaticComplexUtilizationResult {
  laneOccupancyPct: number;
  lockerOccupancyPct: number;
  retentionPct: number;
  attendancePct: number;
  readinessState: 'DISPONIBLE' | 'CONGESTION' | 'BLOQUEO_AFORO';
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateAquaticComplexUtilizationAndProgramsPure(input: {
  totalOccupiedLanes?: number;
  totalAvailableLanes?: number;
  lockerUsersPresent?: number;
  lockerMaxCap?: number;
  activeMembersCount?: number;
  renewedNextMonthCount?: number;
  presentCount?: number;
  enrolledCount?: number;
  aptitudeRequired?: boolean;
  aptitudeVerified?: boolean;
}): AquaticComplexUtilizationResult {
  const lanesAvail = Math.max(1, Number(input.totalAvailableLanes ?? 6));
  const lanesUsed = Math.max(0, Number(input.totalOccupiedLanes ?? 4));
  const laneOccupancyPct = Math.min(150, Math.round((lanesUsed / lanesAvail) * 100));

  const lockerCap = Math.max(1, Number(input.lockerMaxCap ?? 40));
  const lockerUsed = Math.max(0, Number(input.lockerUsersPresent ?? 18));
  const lockerOccupancyPct = Math.min(150, Math.round((lockerUsed / lockerCap) * 100));

  const active = Math.max(1, Number(input.activeMembersCount ?? 100));
  const renewed = Math.max(0, Number(input.renewedNextMonthCount ?? 88));
  const retentionPct = Math.min(100, Math.round((renewed / active) * 100));

  const enrolled = Math.max(1, Number(input.enrolledCount ?? 16));
  const present = Math.max(0, Number(input.presentCount ?? 14));
  const attendancePct = Math.min(100, Math.round((present / enrolled) * 100));

  let readinessState: 'DISPONIBLE' | 'CONGESTION' | 'BLOQUEO_AFORO' = 'DISPONIBLE';
  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = `Ocupación de carriles ${laneOccupancyPct}%, vestuarios ${lockerOccupancyPct}%, retención ${retentionPct}%.`;

  if (input.aptitudeRequired && !input.aptitudeVerified) {
    readinessState = 'BLOQUEO_AFORO';
    severity = 'alert';
    recommendation = 'Actividad especial bloqueada hasta cargar y validar certificado de apto médico profesional vigente.';
  } else if (lockerOccupancyPct > 100 || laneOccupancyPct > 100) {
    readinessState = 'BLOQUEO_AFORO';
    severity = 'alert';
    recommendation = `Aforo superado (Carriles ${laneOccupancyPct}%, Vestuarios ${lockerOccupancyPct}%). Escalonar ingresos cada 15 minutos.`;
  } else if (lockerOccupancyPct >= 85 || retentionPct < 75) {
    readinessState = 'CONGESTION';
    severity = 'warning';
    recommendation =
      retentionPct < 75
        ? `Retención ${retentionPct}% por debajo de meta (75%). Activar seguimiento de recupero y primera clase.`
        : `Vestuarios húmedos al ${lockerOccupancyPct}% de capacidad. Preparar turno de limpieza y orden.`;
  }

  return {
    laneOccupancyPct,
    lockerOccupancyPct,
    retentionPct,
    attendancePct,
    readinessState,
    severity,
    recommendation,
  };
}

export function computeStage14DerivedMetricsPure(
  draft: Partial<Stage14Record>,
  cap?: Ax14CapabilityProfile
): Stage14DerivedMetrics {
  const capability = cap ?? (draft.ax14Code ? getStage14Capability(draft.ax14Code) : undefined);
  const p = draft.payload ?? {};

  if (!capability) {
    return {
      severity: 'ok',
      summaryLabel: 'Registro acuático verificado localmente.',
      computedValues: {},
      disclaimer: STAGE14_LOCAL_ANALYTICS_NOTICE,
    };
  }

  switch (capability.calculatorKind) {
    case 'pool_safety_watch_coverage': {
      const res = evaluatePoolSafetyAndWatchCoveragePure({
        swimmersInWater: Number(p.swimmersInWater ?? 18),
        activeLifeguards: Number(p.activeLifeguards ?? 2),
        bottomDrainVisible: p.bottomDrainVisible === undefined ? true : Boolean(p.bottomDrainVisible),
        revalidationExpiryDate: String(p.revalidationExpiryDate ?? ''),
        deepZoneCleared: Boolean(p.deepZoneCleared ?? true),
        isMinor: Boolean(draft.isMinor),
        guardianConsentVerified: Boolean(draft.guardianConsentVerified),
      });
      return {
        severity: res.severity,
        summaryLabel: `Guardia ${res.guardCoverageStatus} (${res.swimmerToLifeguardRatio}:1) · ${res.actionNote}`,
        computedValues: {
          ratioNadadorGuardavidas: res.swimmerToLifeguardRatio,
          cobertura: res.guardCoverageStatus,
          reválidaVencida: res.revalidationExpired,
          visibilidadFondoAlerta: res.visibilityAlert,
        },
        disclaimer: STAGE14_NON_CLINICAL_BOUNDARY_NOTICE,
      };
    }

    case 'water_quality_environment': {
      const poolCat = String(p.poolUseCategory ?? draft.basinName ?? '').toLowerCase().includes('enseñanza') ||
        String(p.poolUseCategory ?? '').toLowerCase().includes('matronat')
        ? 'teaching'
        : 'sport';
      const res = evaluateWaterQualityAndEnvironmentPure({
        phValue: Number(p.phValue ?? 7.4),
        freeChlorinePpm: Number(p.freeChlorinePpm ?? 1.8),
        combinedChlorinePpm: Number(p.combinedChlorinePpm ?? 0.2),
        waterTempC: Number(p.waterTempC ?? (poolCat === 'teaching' ? 30.0 : 27.5)),
        poolUseCategory: poolCat,
        humidityPct: Number(p.humidityPct ?? 60),
        turbidityNtu: Number(p.turbidityNtu ?? 0.2),
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.overallState}: ${res.alerts.length ? res.alerts.join(' ') : 'pH, cloro libre y temperatura en banda óptima.'}`,
        computedValues: {
          estadoSanitario: res.overallState,
          phEnRango: res.phInRange,
          cloroEnRango: res.freeChlorineInRange,
          tempEnRango: res.tempInRange,
        },
        disclaimer: STAGE14_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'swim_meet_heats_times': {
      const lanesAvail = Number(p.lanesAvailable) === 8 ? 8 : 6;
      const res = evaluateSwimMeetHeatsAndTimesPure({
        lanesAvailable: lanesAvail,
        swimmersSeedCount: Number(p.swimmersSeedCount ?? 12),
        previousBestSec: Number(p.previousBestSec ?? 0),
        currentTimeSec: Number(p.currentTimeSec ?? p.officialTimeSec ?? p.recordedTimeSec ?? 0),
        dqCode: String(p.dqCode ?? ''),
      });
      return {
        severity: res.severity,
        summaryLabel: res.summary,
        computedValues: {
          seriesGeneradas: res.totalHeats,
          ordenAndariveles: res.laneOrderPattern.join('-'),
          deltaSeg: res.deltaSeconds,
          mejorMarcaPB: res.pbImproved,
        },
        disclaimer: STAGE14_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'complex_utilization_programs': {
      const res = evaluateAquaticComplexUtilizationAndProgramsPure({
        totalOccupiedLanes: Number(p.totalOccupiedLanes ?? p.lanesCount ?? p.rentedLanesCount ?? 4),
        totalAvailableLanes: 6,
        lockerUsersPresent: Number(p.lockerUsersPresent ?? 20),
        lockerMaxCap: Number(p.lockerMaxCap ?? 40),
        activeMembersCount: Number(p.activeMembersCount ?? 100),
        renewedNextMonthCount: Number(p.renewedNextMonthCount ?? 90),
        presentCount: Number(p.presentCount ?? 12),
        enrolledCount: Number(p.enrolledCount ?? 14),
        aptitudeRequired: Boolean(capability.requiresAptitudeClearance),
        aptitudeVerified: Boolean(draft.aptitudeClearanceVerified),
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.readinessState} · ${res.recommendation}`,
        computedValues: {
          ocupacionCarrilesPct: res.laneOccupancyPct,
          ocupacionVestuarioPct: res.lockerOccupancyPct,
          retencionPct: res.retentionPct,
          asistenciaPct: res.attendancePct,
        },
        disclaimer: capability.requiresNonClinicalBoundary
          ? STAGE14_NON_CLINICAL_BOUNDARY_NOTICE
          : STAGE14_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'swim_progression_pace':
    default: {
      const res = evaluateSwimSchoolProgressionAndPacePure({
        waterConfidenceScore: Number(p.waterConfidenceScore ?? 4),
        autonomousMeters: Number(p.autonomousMeters ?? 25),
        deepZoneCleared: Boolean(p.deepZoneCleared),
        basePace100mSec: Number(p.basePace100mSec ?? p.targetPace100mSec ?? 110),
        assignedSwimmers: Number(p.assignedSwimmers ?? 6),
        maxSwimmersPerLane: Number(p.maxSwimmersPerLane ?? 8),
        repsCount: Number(p.repsCount ?? 4),
        repDistanceMeters: Number(p.repDistanceMeters ?? 50),
        lengthSeconds: Number(p.lengthSeconds ?? 0),
        strokeCount: Number(p.strokeCount ?? 0),
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.recommendedLevel} · ${res.recommendation}`,
        computedValues: {
          nivelSugerido: res.recommendedLevel,
          carrilRitmo: res.assignedLaneTier,
          volumenSerieM: res.totalProgrammedMeters,
          ocupacionCarrilPct: res.laneCapacityRatioPct,
          ...(res.swolfIndex !== null ? { swolf: res.swolfIndex } : {}),
        },
        disclaimer: STAGE14_LOCAL_ANALYTICS_NOTICE,
      };
    }
  }
}

export function transitionStage14WorkflowPure(
  record: Stage14Record,
  nextStatus: string,
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage14Record; error?: string } {
  if (record.isLocked) {
    return {
      ok: false,
      error: 'El registro está cerrado y bloqueado. Use una enmienda aditiva (correction) sin borrar el original.',
    };
  }
  const cap = getStage14Capability(record.ax14Code);
  const validStates = cap?.workflowStates ?? ['Borrador', 'Activo', 'Validado', 'Cerrado'];
  if (!validStates.includes(nextStatus)) {
    return { ok: false, error: `Estado "${nextStatus}" no válido para ${record.ax14Code}.` };
  }
  const nowISO = new Date().toISOString();
  const updated: Stage14Record = {
    ...record,
    status: nextStatus,
    directionApproved: nextStatus === 'Validado' || nextStatus === 'Cerrado' ? true : record.directionApproved,
    approvedByName: nextStatus === 'Validado' ? actor.name : record.approvedByName,
    versionNumber: record.versionNumber + 1,
    updatedAtISO: nowISO,
    history: [
      ...record.history,
      {
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        atISO: nowISO,
        actorUid: actor.uid,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'WORKFLOW_TRANSITION',
        summary: `Estado cambiado de "${record.status}" a "${nextStatus}".`,
      },
    ],
  };
  return { ok: true, record: updated };
}

export function closeAndLockStage14RecordPure(
  record: Stage14Record,
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage14Record; error?: string } {
  if (!isLeadershipStage14Pure(actor.role) && actor.role !== 'Director Técnico (DT)') {
    return { ok: false, error: 'Solo Dirección o Coordinación Acuática puede cerrar y bloquear definitivamente.' };
  }
  if (record.isLocked) {
    return { ok: false, error: 'El registro ya se encuentra bloqueado.' };
  }
  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...record,
      status: 'Cerrado',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: actor.name,
      versionNumber: record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        ...record.history,
        {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          atISO: nowISO,
          actorUid: actor.uid,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'RECORD_LOCKED',
          summary: `Registro cerrado e inmovilizado por ${actor.name}.`,
        },
      ],
    },
  };
}

export function appendStage14CorrectionPure(
  record: Stage14Record,
  input: { reason: string; correctionText: string },
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage14Record; error?: string } {
  if (!input.reason.trim() || !input.correctionText.trim()) {
    return { ok: false, error: 'Debe completar el motivo y el texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE14.test(input.correctionText)) {
    return { ok: false, error: 'Enmienda bloqueada: no ingrese diagnósticos o prescripciones clínicas automáticas.' };
  }
  const nowISO = new Date().toISOString();
  const corr: Stage14CorrectionEntry = {
    id: `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: nowISO,
    actorUid: actor.uid,
    actorName: actor.name,
    actorRole: actor.role,
    reason: input.reason.trim(),
    correctionText: input.correctionText.trim(),
  };
  return {
    ok: true,
    record: {
      ...record,
      corrections: [...record.corrections, corr],
      versionNumber: record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        ...record.history,
        {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          atISO: nowISO,
          actorUid: actor.uid,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'ADDITIVE_CORRECTION',
          summary: `Enmienda agregada: ${input.reason.trim()}`,
        },
      ],
    },
  };
}

export function appendStage14AccessLogPure(
  record: Stage14Record,
  viewer: Stage14ViewerContext,
  action: string
): Stage14Record {
  const entry: Stage14AccessLogEntry = {
    id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: new Date().toISOString(),
    viewerUid: viewer.uid,
    viewerRole: String(viewer.role),
    viewerAx02Code: viewer.ax02Code,
    action,
  };
  return {
    ...record,
    accessLogs: [entry, ...record.accessLogs].slice(0, 40),
  };
}

export interface Stage14BatchRowInput {
  ax14Code: string;
  sedeName: string;
  basinName: string;
  disciplineOrService: string;
  responsibleName: string;
  participantName?: string;
  laneGroup?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  aptitudeClearanceVerified?: boolean;
  aptitudeCertificateRef?: string;
  payload?: Record<string, unknown>;
}

export interface Stage14BatchPreviewItem {
  rowNumber: number;
  ax14Code: string;
  title: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  fingerprint: string;
  duplicateOfExisting: boolean;
}

export interface Stage14BatchPreviewResult {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  items: Stage14BatchPreviewItem[];
}

export function buildStage14BatchFingerprint(institutionId: string, row: Stage14BatchRowInput): string {
  const clean = [
    String(institutionId ?? '').trim().toLowerCase(),
    String(row.ax14Code ?? '').trim().toUpperCase(),
    String(row.basinName ?? '').trim().toLowerCase(),
    String(row.participantName || row.laneGroup || row.disciplineOrService || '').trim().toLowerCase(),
  ].join('|');
  return clean;
}

export function buildStage14BatchPreviewPure(
  institutionId: string,
  rows: Stage14BatchRowInput[],
  existingRecords: Stage14Record[]
): Stage14BatchPreviewResult {
  const existingKeys = new Set(
    existingRecords
      .filter((r) => r.institutionId === institutionId)
      .map((r) =>
        [
          r.institutionId.trim().toLowerCase(),
          r.ax14Code.trim().toUpperCase(),
          r.basinName.trim().toLowerCase(),
          (r.participantName || r.laneGroup || r.disciplineOrService).trim().toLowerCase(),
        ].join('|')
      )
  );
  const seenBatch = new Set<string>();

  const items: Stage14BatchPreviewItem[] = rows.map((row, idx) => {
    const cap = getStage14Capability(row.ax14Code);
    const validation = validateStage14DraftPure(
      {
        institutionId,
        ax14Code: row.ax14Code,
        sedeName: row.sedeName,
        basinName: row.basinName,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        participantName: row.participantName,
        laneGroup: row.laneGroup,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        aptitudeClearanceVerified: row.aptitudeClearanceVerified,
        aptitudeCertificateRef: row.aptitudeCertificateRef,
        payload: row.payload ?? {},
      },
      cap
    );
    const fingerprint = buildStage14BatchFingerprint(institutionId, row);
    const duplicate = existingKeys.has(fingerprint) || seenBatch.has(fingerprint);
    seenBatch.add(fingerprint);

    return {
      rowNumber: idx + 1,
      ax14Code: row.ax14Code,
      title: cap?.title ?? 'Código desconocido',
      valid: validation.valid && !duplicate,
      errors: duplicate ? [...validation.errors, 'Duplicado idempotente detectado en el natatorio.'] : validation.errors,
      warnings: validation.warnings,
      fingerprint,
      duplicateOfExisting: duplicate,
    };
  });

  return {
    totalRows: items.length,
    validCount: items.filter((i) => i.valid).length,
    invalidCount: items.filter((i) => !i.valid).length,
    duplicateCount: items.filter((i) => i.duplicateOfExisting).length,
    items,
  };
}

export function mapStage14RecordToMinimizedExportRowPure(record: Stage14Record) {
  const cap = getStage14Capability(record.ax14Code);
  return {
    codigo: record.ax14Code,
    categoria: record.categoryId,
    capacidad: cap?.title ?? record.ax14Code,
    sede: record.sedeName,
    pileta: record.basinName,
    disciplina: record.disciplineOrService,
    participante: record.participantName || record.laneGroup || 'Operativo Natatorio',
    dniEnmascarado: record.participantDniMasked || '-',
    estado: record.status,
    nivelProteccion: record.protectionLevel,
    menorConConsentimiento: record.isMinor ? (record.guardianConsentVerified ? 'Si' : 'Pendiente') : 'N/A',
    aptoMedicoRef: record.aptitudeClearanceVerified ? 'Verificado' : 'N/A',
    resumenCalculo: record.derivedMetrics?.summaryLabel || '-',
    bloqueado: record.isLocked ? 'Cerrado' : 'Editable',
    actualizado: record.updatedAtISO.slice(0, 10),
  };
}

export function computeStage14AnalyticsPure(records: Stage14Record[]) {
  const totalRecords = records.length;
  const lockedCount = records.filter((r) => r.isLocked).length;
  const alertCount = records.filter((r) => r.derivedMetrics?.severity === 'alert').length;
  const warningCount = records.filter((r) => r.derivedMetrics?.severity === 'warning').length;
  const minorRecordsCount = records.filter((r) => r.isMinor).length;
  const minorConsentCompleteCount = records.filter(
    (r) => r.isMinor && r.guardianVerified && r.guardianConsentVerified
  ).length;

  const byCategoryMap = new Map<string, { categoryId: string; registros: number; alertas: number }>();
  for (const r of records) {
    const curr = byCategoryMap.get(r.categoryId) ?? { categoryId: r.categoryId, registros: 0, alertas: 0 };
    curr.registros += 1;
    if (r.derivedMetrics?.severity === 'alert' || r.derivedMetrics?.severity === 'warning') {
      curr.alertas += 1;
    }
    byCategoryMap.set(r.categoryId, curr);
  }

  return {
    totalRecords,
    lockedCount,
    alertCount,
    warningCount,
    minorRecordsCount,
    minorConsentCompleteCount,
    categoryBreakdown: Array.from(byCategoryMap.values()).sort((a, b) => a.categoryId.localeCompare(b.categoryId)),
  };
}

export function buildStage14DevelopmentSeeds(institutionId: string): Stage14Record[] {
  const isSecondaryPool =
    institutionId.toLowerCase().includes('escuela') ||
    institutionId.toLowerCase().includes('sur') ||
    institutionId.toLowerCase().includes('aquatica');
  const sedeName = isSecondaryPool ? 'Sede Acuática Sur' : 'Sede Natatorio Central';
  const basin25 = isSecondaryPool ? 'Pileta de Enseñanza (Poco Profunda)' : 'Piscina Climatizada 25m (6 carriles)';
  const nowISO = '2026-12-13T09:00:00.000Z';

  const makeSeed = (
    idSuffix: string,
    ax14Code: string,
    basinName: string,
    disciplineOrService: string,
    responsibleName: string,
    extras: Partial<Stage14Record>,
    payload: Record<string, unknown>
  ): Stage14Record => {
    const cap = getStage14Capability(ax14Code) ?? ATHLONIX_STAGE14_CAPABILITIES[0];
    const base: Stage14Record = {
      id: `ax14_seed_${institutionId}_${idSuffix}`,
      institutionId,
      ax14Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      basinName,
      disciplineOrService,
      responsibleName,
      status: 'Activo',
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      payload,
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `hist_${idSuffix}`,
          atISO: nowISO,
          actorUid: 'seed_system',
          actorName: responsibleName,
          actorRole: 'Director Técnico (DT)',
          action: 'CREATED',
          summary: `Registro inicial de desarrollo (${cap.code}).`,
        },
      ],
      createdByUid: 'seed_system',
      createdByName: responsibleName,
      createdByRole: 'Director Técnico (DT)',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      ...extras,
    };
    base.derivedMetrics = computeStage14DerivedMetricsPure(base, cap);
    return base;
  };

  if (isSecondaryPool) {
    return [
      makeSeed(
        'sur_002',
        'AX-14-002',
        basin25,
        'Escuela de Natación — Nivel Inicial',
        'Prof. Luciana Méndez',
        {
          participantId: 'stu_sur_01',
          participantName: 'Tomás Ibáñez',
          participantDniMasked: '***-814',
          isMinor: true,
          guardianUid: 'tutor_sur_01',
          guardianVerified: true,
          guardianConsentVerified: true,
          laneGroup: 'Carril 2 · Pez',
        },
        {
          assignedLevelBadge: 'Pez / Flotación',
          maxWaterDepthCm: 110,
          waterConfidenceScore: 3,
          autonomousMeters: 15,
          summaryNotes: 'Realiza flotación dorsal 12 seg y desplazamientos cortos con tabla.',
        }
      ),
      makeSeed(
        'sur_041',
        'AX-14-041',
        basin25,
        'Ambientación y Flotación Inicial',
        'Op. Marcos Díaz',
        { status: 'Validado' },
        {
          phValue: 7.4,
          freeChlorinePpm: 1.6,
          waterTempC: 30.2,
          poolUseCategory: 'Enseñanza / Matronatación (29-31°C)',
          measurementHour: '07:00 Apertura',
          summaryNotes: 'Pileta de enseñanza en temperatura y desinfección óptimas para bebés y nivel inicial.',
        }
      ),
      makeSeed(
        'sur_066',
        'AX-14-066',
        basin25,
        'Matronatación / Bebés (con adulto)',
        'Prof. Camila Rojas',
        {
          participantName: 'Julieta Paz (18 meses)',
          participantDniMasked: '***-209',
          isMinor: true,
          guardianUid: 'tutor_sur_02',
          guardianVerified: true,
          guardianConsentVerified: true,
          status: 'Validado',
        },
        {
          companionAdultName: 'Sofía Paz (Madre)',
          babyAgeMonths: 18,
          summaryNotes: 'Acompañamiento constante con adulto en pileta templada a 30.2°C.',
        }
      ),
      makeSeed(
        'sur_082',
        'AX-14-082',
        basin25,
        'Escuela de Natación — Nivel Inicial',
        'Salvaguarda Ana Silva',
        {
          participantName: 'Tomás Ibáñez',
          participantDniMasked: '***-814',
          isMinor: true,
          guardianUid: 'tutor_sur_01',
          guardianVerified: true,
          guardianConsentVerified: true,
          status: 'Validado',
        },
        {
          authorizedPickupName: 'Valeria Ibáñez',
          pickupRelationship: 'Madre / Padre',
          summaryNotes: 'Autorizada titular verificada en puerta de vestuario infantil.',
        }
      ),
    ];
  }

  return [
    makeSeed(
      'cen_011',
      'AX-14-011',
      basin25,
      'Natación Competitiva y Entrenamiento',
      'DT Julián Sosa',
      { laneGroup: 'Carril 3 · Ritmo Rápido', status: 'Validado' },
      {
        laneNumber: 3,
        basePace100mSec: 78,
        assignedSwimmers: 6,
        maxSwimmersPerLane: 8,
        summaryNotes: 'Carril asignado a serie principal 8x100m crol salida 1:35.',
      }
    ),
    makeSeed(
      'cen_031',
      'AX-14-031',
      basin25,
      'Nado Libre Socios',
      'Guardavidas Matías Leiva',
      { status: 'Validado' },
      {
        bottomDrainVisible: true,
        swimmersInWater: 22,
        activeLifeguards: 2,
        summaryNotes: 'Ronda horaria 18:00 con línea de fondo cristalina y doble cobertura en deck.',
      }
    ),
    makeSeed(
      'cen_041',
      'AX-14-041',
      basin25,
      'Natación Competitiva y Entrenamiento',
      'Op. Hernán Gómez',
      { status: 'Validado' },
      {
        phValue: 7.35,
        freeChlorinePpm: 1.9,
        combinedChlorinePpm: 0.22,
        waterTempC: 27.5,
        poolUseCategory: 'Deportiva / Entrenamiento (26-28.5°C)',
        measurementHour: '18:00 Pico Tarde',
        summaryNotes: 'Control DPD completo previo al turno vespertino de equipos y escuela.',
      }
    ),
    makeSeed(
      'cen_052',
      'AX-14-052',
      basin25,
      'Natación Competitiva y Entrenamiento',
      'Árbitro Nicolás Vera',
      { laneGroup: 'Torneo Apertura 50m Libre', status: 'Validado' },
      {
        lanesAvailable: '6',
        swimmersSeedCount: 18,
        previousBestSec: 28.4,
        currentTimeSec: 27.95,
        summaryNotes: '3 series sembradas en 6 andariveles centrales (3-4-2-5-1-6).',
      }
    ),
    makeSeed(
      'cen_067',
      'AX-14-067',
      'Pileta Terapéutica / Matronatación',
      'Programa Acuático Embarazadas (con Apto)',
      'Prof. Florencia Paredes',
      {
        participantId: 'alu_cen_067',
        participantName: 'Mariana Torres',
        participantDniMasked: '***-552',
        aptitudeClearanceVerified: true,
        aptitudeCertificateRef: 'Cert. Obstétrico Dra. Romero N°4419',
        aptitudeExpiryDate: '2027-06-30',
        status: 'Validado',
      },
      {
        aptitudeCertificateRef: 'Cert. Obstétrico Dra. Romero N°4419',
        aptitudeExpiryDate: '2027-06-30',
        summaryNotes: 'Actividad recreativa acuática de bajo impacto con apto obstétrico verificado (sin indicación médica).',
      }
    ),
    makeSeed(
      'cen_071',
      'AX-14-071',
      basin25,
      'Guardia Acuática Institucional',
      'Dir. Seguridad Diego Roldán',
      {
        participantName: 'Matías Leiva (Guardavidas)',
        participantDniMasked: '***-903',
        status: 'Validado',
        isLocked: true,
        lockedAtISO: nowISO,
        lockedByName: 'Dir. Seguridad Diego Roldán',
      },
      {
        lifeguardCredentialId: 'LIB-GV-88412',
        revalidationExpiryDate: '2027-03-31',
        summaryNotes: 'Reválida anual aprobada y RCP/DEA vigente para cobertura de espejo de agua 25m.',
      }
    ),
  ];
}
