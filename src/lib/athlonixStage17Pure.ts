import {
  ATHLONIX_STAGE17_CAPABILITIES,
  type Ax17CapabilityProfile,
  type Ax17CategoryId,
  STAGE17_CABIN_ZONES,
  STAGE17_LOCAL_ANALYTICS_NOTICE,
  STAGE17_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE17_PRESSURE_LEVELS,
  STAGE17_RECOMMENDED_ENV_RANGES,
  STAGE17_WELLNESS_MODALITIES,
  type Stage17PrivacyTier,
  type Stage17ProtectionLevel,
  getStage17Capability,
} from '../data/athlonixStage17Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export {
  STAGE17_CABIN_ZONES,
  STAGE17_LOCAL_ANALYTICS_NOTICE,
  STAGE17_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE17_PRESSURE_LEVELS,
  STAGE17_RECOMMENDED_ENV_RANGES,
  STAGE17_WELLNESS_MODALITIES,
};

export interface Stage17HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage17CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage17AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage17DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage17Record {
  id: string;
  institutionId: string;
  ax17Code: string;
  categoryId: Ax17CategoryId;
  sedeName: string;
  cabinZone: string;
  disciplineOrService: string;
  responsibleName: string;
  programOrPackage?: string;
  participantId?: string;
  participantName?: string;
  participantUid?: string;
  participantDniMasked?: string;
  guardianUid?: string;
  status: string;
  privacyTier: Stage17PrivacyTier;
  protectionLevel: Stage17ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  modalityConsentVerified?: boolean;
  protocolVerified?: boolean;
  operatorCredentialVerified?: boolean;
  hasDeclaredContraindication?: boolean;
  declaredSource?: string;
  reviewedByOperator?: boolean;
  directionApproved?: boolean;
  approvedByName?: string;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage17DerivedMetrics;
  versionNumber: number;
  corrections: Stage17CorrectionEntry[];
  accessLogs: Stage17AccessLogEntry[];
  history: Stage17HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage17ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage17AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE17 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|kin[eé]sico|fisioterap[eé]utico|neurol[oó]gico|nutricional|autom[aá]tico)|prescripci[oó]n\s+(m[eé]dica|cl[ií]nica|farmacol[oó]gica|autom[aá]tica)|tratamiento\s+(m[eé]dico|cl[ií]nico|farmacol[oó]gico|patol[oó]gico|autom[aá]tico)|dieta\s+cl[ií]nica(\s+autom[aá]tica)?|receta\s+m[eé]dica|medicaci[oó]n\s+indicada|f[aá]rmaco\s+recetado|patolog[ií]a\s+diagnosticada)/i;

const LEADERSHIP_ROLES_STAGE17: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const WELLNESS_STAFF_ROLES_STAGE17: string[] = [
  ...LEADERSHIP_ROLES_STAGE17,
  'Director Técnico (DT)',
  'Fisioterapeuta',
  'Preparador Físico',
  'Profesor',
  'Entrenador',
];

const HEALTH_CLINICAL_ROLES_STAGE17: string[] = [
  ...LEADERSHIP_ROLES_STAGE17,
  'Fisioterapeuta',
  'Nutricionista',
];

const PARTICIPANT_ROLES_STAGE17: string[] = [
  'Atleta/Deportista',
  'Cliente',
  'Alumno',
  'Usuario general',
];

export function isDerivedViewerStage17Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage17Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage17Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-001' ||
    ax02Code === 'AX-02-002' ||
    ax02Code === 'AX-02-003' ||
    ax02Code === 'AX-02-004' ||
    ax02Code === 'AX-02-006' ||
    ax02Code === 'AX-02-007' ||
    ax02Code === 'AX-02-084' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE17.includes(role);
}

export function isWellnessTherapistOrStaffStage17Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage17Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-047' ||
    ax02Code === 'AX-02-023' ||
    ax02Code === 'AX-02-024' ||
    ax02Code === 'AX-02-025' ||
    ax02Code === 'AX-02-081' ||
    ax02Code === 'AX-02-082'
  ) {
    return true;
  }
  return WELLNESS_STAFF_ROLES_STAGE17.includes(role);
}

export function isHealthClinicalRoleStage17Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage17Pure(ax02Code)) return false;
  // AX-02-047 es masoterapeuta NO clínico; no otorga privilegio clínico médico
  if (ax02Code === 'AX-02-047') return false;
  if (
    ax02Code === 'AX-02-041' ||
    ax02Code === 'AX-02-042' ||
    ax02Code === 'AX-02-043' ||
    ax02Code === 'AX-02-044' ||
    ax02Code === 'AX-02-045' ||
    ax02Code === 'AX-02-046' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return HEALTH_CLINICAL_ROLES_STAGE17.includes(role);
}

export function maskDniStage17Pure(rawDni?: string): string {
  const digits = String(rawDni ?? '').replace(/\D/g, '');
  if (digits.length < 4) return 'DNI-***';
  return `***-${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage17Pure(url?: string): boolean {
  if (!url || !url.trim()) return true;
  return /^https:\/\/[^\s]+$/i.test(url.trim());
}

export function evaluateStage17AccessPure(
  record: Pick<
    Stage17Record,
    'institutionId' | 'ax17Code' | 'privacyTier' | 'protectionLevel' | 'participantUid' | 'guardianUid'
  >,
  viewer: Stage17ViewerContext
): Stage17AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otro centro o sede de bienestar.',
    };
  }

  if (isDerivedViewerStage17Pure(viewer.ax02Code)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Perfil AX-02-098 bloqueado para acceso operativo directo.',
    };
  }

  const cap = getStage17Capability(record.ax17Code);
  const roleStr = String(viewer.role || '');
  const isOwner = Boolean(record.participantUid && record.participantUid === viewer.uid);
  const isGuardian = Boolean(record.guardianUid && record.guardianUid === viewer.uid);
  const isLeader = isLeadershipStage17Pure(roleStr, viewer.ax02Code);
  const isStaff = isWellnessTherapistOrStaffStage17Pure(roleStr, viewer.ax02Code);
  const isClinical = isHealthClinicalRoleStage17Pure(roleStr, viewer.ax02Code);

  if (record.privacyTier === 'wellness_direction_private') {
    if (record.ax17Code === 'AX-17-100' && (isStaff || PARTICIPANT_ROLES_STAGE17.includes(roleStr))) {
      return {
        allowed: true,
        readOnly: !isLeader,
        redactedPrivateFields: !isLeader,
      };
    }
    if (record.ax17Code === 'AX-17-029' && (isOwner || roleStr === 'Director Técnico (DT)')) {
      return {
        allowed: true,
        readOnly: !isLeader && roleStr !== 'Director Técnico (DT)',
        redactedPrivateFields: !isLeader,
      };
    }
    if (!isLeader && !(isStaff && (record.ax17Code === 'AX-17-039' || record.ax17Code === 'AX-17-068' || record.ax17Code === 'AX-17-092' || record.ax17Code === 'AX-17-097' || record.ax17Code === 'AX-17-098'))) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Registro restringido a Dirección del Centro de Bienestar o Coordinación habilitada.',
      };
    }
    return {
      allowed: true,
      readOnly: !isLeader && !['AX-17-097', 'AX-17-098'].includes(record.ax17Code),
      redactedPrivateFields: !isLeader,
    };
  }

  if (record.privacyTier === 'wellness_safety_contraindications_guarded') {
    if (record.ax17Code === 'AX-17-038' || record.ax17Code === 'AX-17-075') {
      if (!isLeader && !isClinical && roleStr !== 'Director Técnico (DT)' && viewer.ax02Code !== 'AX-02-047') {
        return {
          allowed: false,
          readOnly: true,
          redactedPrivateFields: true,
          reason: `Derivación reservada (${record.ax17Code}) restringida a Dirección, Coordinación, Salud o Masoterapeuta responsable.`,
        };
      }
      return {
        allowed: true,
        readOnly: viewer.ax02Code === 'AX-02-047' && !isLeader && !isClinical,
        redactedPrivateFields: false,
      };
    }
    if (!isLeader && !isStaff && !isClinical && !isOwner && !isGuardian) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Acceso confidencial restringido a Dirección, Profesional Wellness/Salud o Titular/Tutor.',
      };
    }
    if (isOwner || isGuardian) {
      const canParticipantWrite = record.ax17Code === 'AX-17-012' || record.ax17Code === 'AX-17-054';
      return {
        allowed: true,
        readOnly: !canParticipantWrite,
        redactedPrivateFields: true,
      };
    }
    return { allowed: true, readOnly: false, redactedPrivateFields: false };
  }

  if (record.privacyTier === 'family_minor_safeguarding') {
    if (isLeader || isStaff || isOwner || isGuardian || roleStr === 'Usuario general') {
      return {
        allowed: true,
        readOnly: PARTICIPANT_ROLES_STAGE17.includes(roleStr) && record.ax17Code !== 'AX-17-076' && roleStr !== 'Usuario general',
        redactedPrivateFields: false,
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Salvaguarda de menores en bienestar: accesible solo para responsable legal verificado, dirección o terapeuta.',
    };
  }

  if (record.privacyTier === 'cabin_consumables_ops') {
    if (isStaff || roleStr === 'Nutricionista') {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (record.ax17Code === 'AX-17-049') {
      return { allowed: true, readOnly: true, redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Operación interna de cabinas, lotes e insumos restringida al equipo del centro.',
    };
  }

  if (record.privacyTier === 'therapist_session_notes') {
    if (isStaff || isClinical) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (isOwner || isGuardian || roleStr === 'Usuario general') {
      return { allowed: true, readOnly: true, redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Notas operativas de sesión accesibles solo para terapeutas del centro o titular.',
    };
  }

  // wellness_participant_shared
  if (cap && !cap.allowedRoles.includes(roleStr as SportProRole) && !isLeader && !isStaff) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: `Rol ${roleStr} sin permiso para ${record.ax17Code}.`,
    };
  }

  const canWrite = cap ? canWriteStage17RecordPure(cap, viewer) : isStaff;
  return { allowed: true, readOnly: !canWrite, redactedPrivateFields: false };
}

export function canWriteStage17RecordPure(
  cap: Pick<Ax17CapabilityProfile, 'code' | 'writeRoles' | 'privacyTier'>,
  viewer: Pick<Stage17ViewerContext, 'role' | 'ax02Code'>
): boolean {
  if (isDerivedViewerStage17Pure(viewer.ax02Code)) return false;
  const roleStr = String(viewer.role || '');
  if (isLeadershipStage17Pure(roleStr, viewer.ax02Code)) return true;
  if (viewer.ax02Code === 'AX-02-047') {
    if (cap.privacyTier === 'wellness_direction_private') {
      return cap.code === 'AX-17-097' || cap.code === 'AX-17-098';
    }
    return true;
  }
  if (
    cap.code === 'AX-17-011' ||
    cap.code === 'AX-17-012' ||
    cap.code === 'AX-17-013' ||
    cap.code === 'AX-17-021' ||
    cap.code === 'AX-17-022' ||
    cap.code === 'AX-17-023' ||
    cap.code === 'AX-17-028' ||
    cap.code === 'AX-17-054' ||
    cap.code === 'AX-17-076' ||
    cap.code === 'AX-17-080' ||
    cap.code === 'AX-17-089' ||
    cap.code === 'AX-17-095'
  ) {
    if (PARTICIPANT_ROLES_STAGE17.includes(roleStr)) {
      return true;
    }
  }
  return cap.writeRoles.includes(roleStr as SportProRole);
}

export function sanitizeStage17RecordForViewerPure(
  record: Stage17Record,
  viewer: Stage17ViewerContext
): Stage17Record | null {
  const decision = evaluateStage17AccessPure(record, viewer);
  if (!decision.allowed) return null;
  if (!decision.redactedPrivateFields) return record;
  return {
    ...record,
    participantDniMasked: undefined,
    declaredSource: record.declaredSource ? '[Fuente declarada · Reserva]' : undefined,
    payload: {
      ...record.payload,
      internalSafetyNote: '[Reservado para Staff / Dirección del Centro]',
      kinesiologyUnitRef:
        record.ax17Code === 'AX-17-075' ? '[Derivación reservada a profesional habilitado]' : record.payload?.kinesiologyUnitRef,
    },
    accessLogs: [],
  };
}

export interface Stage17ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateStage17DraftPure(
  draft: Partial<Stage17Record>,
  cap?: Ax17CapabilityProfile
): Stage17ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const capability = cap ?? (draft.ax17Code ? getStage17Capability(draft.ax17Code) : undefined);

  if (!capability) {
    errors.push(`Código AX-17 no reconocido (${draft.ax17Code || 'vacío'}).`);
  }
  if (!draft.institutionId || !String(draft.institutionId).trim()) {
    errors.push('Falta institutionId para aislar el centro o spa deportivo.');
  }
  if (!draft.sedeName || !String(draft.sedeName).trim()) {
    errors.push('Indicá la sede o anexo del centro de bienestar.');
  }
  if (!draft.cabinZone || !String(draft.cabinZone).trim()) {
    errors.push('Indicá la cabina, sala o estación de recuperación.');
  }
  if (!draft.disciplineOrService || !String(draft.disciplineOrService).trim()) {
    errors.push('Seleccioná el servicio o modalidad no clínica.');
  }
  if (!draft.responsibleName || !String(draft.responsibleName).trim()) {
    errors.push('Indicá el masoterapeuta, operador o responsable a cargo.');
  }
  if (!isHttpsMediaUrlStage17Pure(draft.mediaUrl)) {
    errors.push('La URL de consentimiento/documento debe comenzar con https:// (no se permiten URI data: o javascript:).');
  }

  const payload = draft.payload ?? {};
  const textFieldsToScan: string[] = [];
  for (const val of Object.values(payload)) {
    if (typeof val === 'string') textFieldsToScan.push(val);
  }
  if (typeof draft.disciplineOrService === 'string') textFieldsToScan.push(draft.disciplineOrService);

  for (const textVal of textFieldsToScan) {
    if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE17.test(textVal)) {
      errors.push(
        'Contenido rechazado por límite profesional: ATHLONIX no genera diagnósticos médicos, tratamientos clínicos ni prescripciones automáticas.'
      );
      break;
    }
  }

  // AX-17-007: Crioterapia solo con protocolo verificado y operador competente
  const isCryoModality =
    capability?.code === 'AX-17-007' ||
    String(payload.modalityName || draft.disciplineOrService || '').toLowerCase().includes('crioter');
  if (isCryoModality) {
    const protoOk = Boolean(draft.protocolVerified ?? payload.protocolVerified);
    const credOk = Boolean(draft.operatorCredentialVerified ?? payload.operatorCredentialVerified);
    if (!protoOk || !credOk) {
      errors.push(
        'Crioterapia (AX-17-007): bloqueada salvo que cuente con protocolo institucional verificado y credencial de personal competente vigente.'
      );
    }
  }

  // AX-17-004 / 005 / 006 / 039 / 067: Protocolos y credenciales
  if (capability?.code === 'AX-17-005' || capability?.code === 'AX-17-006') {
    const protoOk = Boolean(draft.protocolVerified ?? payload.protocolVerified);
    if (!protoOk) {
      errors.push(`${capability.code}: requiere verificación expresa del protocolo interno del centro.`);
    }
  }

  // AX-17-012 / AX-17-054 / AX-17-025 / AX-17-038 / AX-17-075: Fuente declarada obligatoria (sin diagnóstico automático)
  if (
    capability?.requiresContraindicationGuard ||
    capability?.requiresAllergySourceGuard ||
    capability?.code === 'AX-17-025' ||
    capability?.code === 'AX-17-038' ||
    capability?.code === 'AX-17-075'
  ) {
    const sourceText = String(draft.declaredSource ?? payload.declaredSource ?? '').trim();
    if (!sourceText) {
      errors.push(
        `${capability?.code ?? 'AX-17'}: exige indicar la fuente declarada (titular, tutor o profesional externo) antes de registrar.`
      );
    }
    if (capability?.code === 'AX-17-012' && Boolean(draft.hasDeclaredContraindication ?? payload.hasDeclaredContraindication) && !(draft.reviewedByOperator ?? payload.reviewedByOperator)) {
      warnings.push('Contraindicación declarada pendiente de revisión por profesional antes de ingresar a cabina.');
    }
  }

  // Salvaguarda de menores (AX-17-076 / AX-17-013 / cualquier registro con isMinor = true)
  if (draft.isMinor) {
    const guardianOk = Boolean(draft.guardianVerified);
    const consentOk = Boolean(draft.guardianConsentVerified);
    if (!guardianOk || !consentOk) {
      errors.push(
        `Usuario menor de edad (${capability?.code ?? 'AX-17'}): exige verificación de responsable legal y consentimiento expreso firmado.`
      );
    }
    if ((capability?.requiresMinorConsent || capability?.code === 'AX-17-076' || capability?.code === 'AX-17-013') && !(draft.modalityConsentVerified ?? payload.modalityConsentVerified)) {
      errors.push(`${capability?.code}: para menor de edad debe constar confirmación específica de la modalidad.`);
    }
  }

  // Control ambiental cabina (AX-17-033)
  if (payload.cabinTempC !== undefined && payload.cabinTempC !== '') {
    const t = Number(payload.cabinTempC);
    if (!Number.isNaN(t) && (t < STAGE17_RECOMMENDED_ENV_RANGES.cabinTempMinC || t > STAGE17_RECOMMENDED_ENV_RANGES.cabinTempMaxC)) {
      warnings.push(
        `Temperatura de cabina (${t} °C) fuera de banda recomendada (${STAGE17_RECOMMENDED_ENV_RANGES.cabinTempMinC}–${STAGE17_RECOMMENDED_ENV_RANGES.cabinTempMaxC} °C). Evaluar AX-17-036.`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// 5 CALCULADORAS WELLNESS DETERMINÍSTICAS LOCALES (CERO IA PAGA)
// ============================================================================

// 1. Seguridad por modalidad, contraindicaciones y temperatura/exposición (17.1, 17.2, 17.4)
export interface TreatmentSafetyProtocolInput {
  modalityName?: string;
  protocolVerified?: boolean;
  operatorCredentialVerified?: boolean;
  hasDeclaredContraindication?: boolean;
  reviewedByOperator?: boolean;
  declaredSource?: string;
  hygieneChecklistPassed?: boolean;
  stretcherSanitized?: boolean;
  cabinTempC?: number;
  exposureMinutes?: number;
  isMinor?: boolean;
  guardianConsentVerified?: boolean;
}

export interface TreatmentSafetyProtocolResult {
  clearanceStatus: 'HABILITADA' | 'REVISION_REQUERIDA' | 'BLOQUEADA';
  thermalComfortBand: 'OPTIMA' | 'FUERA_DE_RANGO';
  contraindicationFlag: boolean;
  safetyAlerts: string[];
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateTreatmentSafetyAndContraindicationsPure(
  input: TreatmentSafetyProtocolInput
): TreatmentSafetyProtocolResult {
  const alerts: string[] = [];
  const modalityLower = String(input.modalityName || '').toLowerCase();
  const isCryo = modalityLower.includes('crioter');
  const isThermo = modalityLower.includes('termoter') || modalityLower.includes('sauna');
  const isPresso = modalityLower.includes('presoter');

  const protoOk = input.protocolVerified !== false;
  const credOk = input.operatorCredentialVerified !== false;
  const hygieneOk = input.hygieneChecklistPassed !== false && input.stretcherSanitized !== false;
  const tempC = Number(input.cabinTempC ?? 22);
  const exposureMin = Number(input.exposureMinutes ?? 25);

  const thermalComfortBand: 'OPTIMA' | 'FUERA_DE_RANGO' =
    tempC >= STAGE17_RECOMMENDED_ENV_RANGES.cabinTempMinC && tempC <= STAGE17_RECOMMENDED_ENV_RANGES.cabinTempMaxC
      ? 'OPTIMA'
      : 'FUERA_DE_RANGO';

  if (isCryo && (!protoOk || !credOk)) {
    alerts.push('Crioterapia requiere protocolo institucional firmado y operador con credencial habilitada.');
  }
  if ((isThermo || isPresso) && !protoOk) {
    alerts.push('Aparatología térmica o de presoterapia sin protocolo de centro verificado.');
  }
  if (isCryo && exposureMin > 12) {
    alerts.push(`Exposición de crioterapia (${exposureMin} min) supera umbral estándar sugerido (<=12 min).`);
  }
  if (isThermo && exposureMin > 30) {
    alerts.push(`Exposición térmica (${exposureMin} min) elevada: aplicar control intermedio.`);
  }
  if (!hygieneOk) {
    alerts.push('Higiene entre turnos o sanitización de camilla pendiente antes del ingreso.');
  }
  if (thermalComfortBand === 'FUERA_DE_RANGO') {
    alerts.push(`Temperatura ambiental de cabina (${tempC} °C) fuera de banda 19–25 °C.`);
  }
  if (input.isMinor && !input.guardianConsentVerified) {
    alerts.push('Menor de edad sin consentimiento verificado de responsable legal.');
  }
  if (input.hasDeclaredContraindication && !input.reviewedByOperator) {
    alerts.push('Contraindicación declarada sin revisión previa de operador habilitado.');
  }
  if (input.hasDeclaredContraindication && !String(input.declaredSource || '').trim()) {
    alerts.push('Falta especificar fuente declarada en contraindicación previa.');
  }

  let clearanceStatus: 'HABILITADA' | 'REVISION_REQUERIDA' | 'BLOQUEADA' = 'HABILITADA';
  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = 'Protocolo no clínico conforme: cabina y modalidad aptas para atención.';

  if (
    (isCryo && (!protoOk || !credOk)) ||
    !hygieneOk ||
    (input.isMinor && !input.guardianConsentVerified) ||
    (isCryo && exposureMin > 12)
  ) {
    clearanceStatus = 'BLOQUEADA';
    severity = 'alert';
    recommendation = alerts[0] || 'Sesión bloqueada por requisito obligatorio de protocolo, higiene o consentimiento.';
  } else if (alerts.length > 0 || input.hasDeclaredContraindication) {
    clearanceStatus = 'REVISION_REQUERIDA';
    severity = 'warning';
    recommendation = input.hasDeclaredContraindication
      ? 'Revisar contraindicación declarada con su fuente; derivar a kinesiología/médico si persisten dudas (sin diagnóstico automático).'
      : alerts[0];
  }

  return {
    clearanceStatus,
    thermalComfortBand,
    contraindicationFlag: Boolean(input.hasDeclaredContraindication),
    safetyAlerts: alerts,
    severity,
    recommendation,
  };
}

// 2. Experiencia, confort percibido entre visitas y adherencia de paquetes (17.3, 17.8, 17.9)
export interface ExperienceComfortTrendInput {
  comfortScore1to10?: number;
  previousComfortScore?: number;
  satisfactionScore1to5?: number;
  sensation24hScore?: number;
  daysSinceLastSession?: number;
  packageTotalSessions?: number;
  packageUsedSessions?: number;
  reactionReported?: boolean;
}

export interface ExperienceComfortTrendResult {
  comfortDelta: number;
  trendLabel: 'MEJORA_PERCIBIDA' | 'ESTABLE' | 'DESCENSO_CONFORT';
  packageRemainingSessions: number;
  packageConsumptionPct: number;
  continuityStatus: 'ACTIVA' | 'SEGUIMIENTO' | 'RIESGO_ABANDONO';
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateExperienceAndComfortTrendPure(
  input: ExperienceComfortTrendInput
): ExperienceComfortTrendResult {
  const currentComfort = Number(input.comfortScore1to10 ?? 8);
  const previousComfort = Number(input.previousComfortScore ?? currentComfort);
  const satisfaction = Number(input.satisfactionScore1to5 ?? 4.5);
  const daysGap = Number(input.daysSinceLastSession ?? 7);
  const totalPkg = Math.max(0, Number(input.packageTotalSessions ?? 0));
  const usedPkg = Math.min(totalPkg, Math.max(0, Number(input.packageUsedSessions ?? 0)));

  const comfortDelta = Number((currentComfort - previousComfort).toFixed(1));
  const trendLabel: 'MEJORA_PERCIBIDA' | 'ESTABLE' | 'DESCENSO_CONFORT' =
    comfortDelta >= 0.5 ? 'MEJORA_PERCIBIDA' : comfortDelta <= -1 ? 'DESCENSO_CONFORT' : 'ESTABLE';

  const packageRemainingSessions = Math.max(0, totalPkg - usedPkg);
  const packageConsumptionPct = totalPkg > 0 ? Math.round((usedPkg / totalPkg) * 100) : 0;

  const continuityStatus: 'ACTIVA' | 'SEGUIMIENTO' | 'RIESGO_ABANDONO' =
    daysGap <= 14 ? 'ACTIVA' : daysGap <= 30 ? 'SEGUIMIENTO' : 'RIESGO_ABANDONO';

  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = 'Experiencia de bienestar positiva y cadencia de sesiones sostenida.';

  if (input.reactionReported || currentComfort <= 4 || satisfaction < 3) {
    severity = 'alert';
    recommendation = input.reactionReported
      ? 'Reacción comunicada post-sesión: revisar producto/lote utilizado y ofrecer pausa o ajuste antes del próximo turno.'
      : 'Confort o satisfacción bajos: contactar al usuario y ajustar modalidad/presión para próxima visita.';
  } else if (trendLabel === 'DESCENSO_CONFORT' || continuityStatus === 'RIESGO_ABANDONO' || (totalPkg > 0 && packageRemainingSessions <= 1)) {
    severity = 'warning';
    recommendation =
      continuityStatus === 'RIESGO_ABANDONO'
        ? `Más de ${daysGap} días sin visita: enviar recordatorio amable de continuidad.`
        : totalPkg > 0 && packageRemainingSessions <= 1
        ? `Queda ${packageRemainingSessions} sesión en el paquete: preparar revisión de objetivos para renovación.`
        : 'Leve descenso en confort percibido respecto a la visita previa: revisar presión preferida.';
  }

  return {
    comfortDelta,
    trendLabel,
    packageRemainingSessions,
    packageConsumptionPct,
    continuityStatus,
    severity,
    recommendation,
  };
}

// 3. Circuitos de recuperación por tiempo, estaciones y aforo (17.5, 17.8)
export interface RecoveryCircuitCapacityInput {
  stationsCount?: number;
  stationMinutes?: number;
  transitionMinutes?: number;
  zoneMaxCapacity?: number;
  activeUsersInZone?: number;
  athletesPerWave?: number;
}

export interface RecoveryCircuitCapacityResult {
  totalCircuitMinutes: number;
  effectiveThroughputPerHour: number;
  zoneOccupancyPct: number;
  capacityStatus: 'DISPONIBLE' | 'ALTA_DEMANDA' | 'SATURADO';
  wavesNeededForGroup: number;
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateRecoveryCircuitAndCapacityPure(
  input: RecoveryCircuitCapacityInput
): RecoveryCircuitCapacityResult {
  const stations = Math.max(1, Number(input.stationsCount ?? 3));
  const stationMin = Math.max(1, Number(input.stationMinutes ?? 12));
  const transitionMin = Math.max(0, Number(input.transitionMinutes ?? 3));
  const maxCap = Math.max(1, Number(input.zoneMaxCapacity ?? 8));
  const activeUsers = Math.max(0, Number(input.activeUsersInZone ?? 4));
  const athletes = Math.max(1, Number(input.athletesPerWave ?? activeUsers));

  const totalCircuitMinutes = stations * stationMin + Math.max(0, stations - 1) * transitionMin;
  const cyclePerStation = stationMin + transitionMin;
  const effectiveThroughputPerHour = cyclePerStation > 0 ? Math.max(1, Math.round((60 / cyclePerStation) * maxCap)) : maxCap;
  const zoneOccupancyPct = Math.round((activeUsers / maxCap) * 100);
  const wavesNeededForGroup = Math.max(1, Math.ceil(athletes / maxCap));

  let capacityStatus: 'DISPONIBLE' | 'ALTA_DEMANDA' | 'SATURADO' = 'DISPONIBLE';
  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = `Circuito completo estimado en ${totalCircuitMinutes} min con flujo fluido (${wavesNeededForGroup} tanda/s).`;

  if (zoneOccupancyPct > 100 || activeUsers > maxCap) {
    capacityStatus = 'SATURADO';
    severity = 'alert';
    recommendation = `Sobrecupo en zona (${activeUsers}/${maxCap}): bloquear nuevos ingresos y escalonar en ${wavesNeededForGroup} tandas.`;
  } else if (zoneOccupancyPct >= 80 || totalCircuitMinutes > 75) {
    capacityStatus = 'ALTA_DEMANDA';
    severity = 'warning';
    recommendation = `Ocupación al ${zoneOccupancyPct}% o circuito extenso (${totalCircuitMinutes} min): asignar orden de paso fijo para evitar espera.`;
  }

  return {
    totalCircuitMinutes,
    effectiveThroughputPerHour,
    zoneOccupancyPct,
    capacityStatus,
    wavesNeededForGroup,
    severity,
    recommendation,
  };
}

// 4. Productos, lote, vencimiento, alergias cosméticas y stock textiles (17.6)
export interface ConsumablesAllergyStockInput {
  availableUnits?: number;
  minThresholdUnits?: number;
  unitsPerSession?: number;
  sessionsScheduledToday?: number;
  productExpiryDate?: string;
  declaredAllergies?: string;
  productIngredients?: string;
  declaredSource?: string;
  storageTempC?: number;
  storageCompliant?: boolean;
  referenceDateISO?: string;
}

export interface ConsumablesAllergyStockResult {
  daysToExpiry: number | null;
  expiryStatus: 'VIGENTE' | 'POR_VENCER' | 'VENCIDO' | 'SIN_FECHA';
  sessionsCoveredByStock: number;
  stockStatus: 'OPTIMO' | 'REPOSICION_NECESARIA' | 'CRITICO';
  allergyConflictDetected: boolean;
  conflictingIngredients: string[];
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateConsumablesInventoryAndAllergyPure(
  input: ConsumablesAllergyStockInput
): ConsumablesAllergyStockResult {
  const available = Math.max(0, Number(input.availableUnits ?? 24));
  const minThreshold = Math.max(0, Number(input.minThresholdUnits ?? 10));
  const perSession = Math.max(1, Number(input.unitsPerSession ?? 1));
  const scheduled = Math.max(1, Number(input.sessionsScheduledToday ?? 8));
  const refMs = input.referenceDateISO ? new Date(input.referenceDateISO).getTime() : Date.now();

  let daysToExpiry: number | null = null;
  let expiryStatus: 'VIGENTE' | 'POR_VENCER' | 'VENCIDO' | 'SIN_FECHA' = 'SIN_FECHA';
  if (input.productExpiryDate) {
    const expMs = new Date(input.productExpiryDate).getTime();
    if (!Number.isNaN(expMs)) {
      daysToExpiry = Math.ceil((expMs - refMs) / (1000 * 60 * 60 * 24));
      expiryStatus = daysToExpiry < 0 ? 'VENCIDO' : daysToExpiry <= 30 ? 'POR_VENCER' : 'VIGENTE';
    }
  }

  const sessionsCoveredByStock = Math.floor(available / perSession);
  const stockStatus: 'OPTIMO' | 'REPOSICION_NECESARIA' | 'CRITICO' =
    available <= 0 || sessionsCoveredByStock < scheduled
      ? 'CRITICO'
      : available <= minThreshold
      ? 'REPOSICION_NECESARIA'
      : 'OPTIMO';

  const allergyTokens = String(input.declaredAllergies || '')
    .toLowerCase()
    .split(/[,;/\s]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
  const ingredientsLower = String(input.productIngredients || '').toLowerCase();
  const conflictingIngredients = allergyTokens.filter((token) => ingredientsLower.includes(token));
  const allergyConflictDetected = conflictingIngredients.length > 0;

  const storageTempBad = input.storageTempC !== undefined && (input.storageTempC < 8 || input.storageTempC > 27);
  const storageNotCompliant = input.storageCompliant === false || storageTempBad;

  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = `Insumos en rango (${sessionsCoveredByStock} sesiones cubiertas) y sin conflictos cosméticos detectados.`;

  if (expiryStatus === 'VENCIDO' || allergyConflictDetected || stockStatus === 'CRITICO') {
    severity = 'alert';
    recommendation = allergyConflictDetected
      ? `ALERTA ALERGIA COSMÉTICA: coincidencia en [${conflictingIngredients.join(', ')}] según fuente "${input.declaredSource || 'declarada'}". Sustituir por producto neutro hipoalergénico.`
      : expiryStatus === 'VENCIDO'
      ? 'Producto cosmético VENCIDO: retirar lote inmediatamente de cabina.'
      : `Stock insuficiente para los ${scheduled} turnos programados hoy (${sessionsCoveredByStock} cubiertos): reponer antes de apertura.`;
  } else if (expiryStatus === 'POR_VENCER' || stockStatus === 'REPOSICION_NECESARIA' || storageNotCompliant) {
    severity = 'warning';
    recommendation =
      expiryStatus === 'POR_VENCER'
        ? `Lote próximo a vencer en ${daysToExpiry} días: priorizar rotación FIFO o reemplazo.`
        : storageNotCompliant
        ? 'Condición de almacenamiento de insumos fuera de banda (8–27 °C o rotulado pendiente).'
        : 'Stock cerca del mínimo operativo: emitir orden en Compras y Proveedores.';
  }

  return {
    daysToExpiry,
    expiryStatus,
    sessionsCoveredByStock,
    stockStatus,
    allergyConflictDetected,
    conflictingIngredients,
    severity,
    recommendation,
  };
}

// 5. Ocupación de cabinas, buffer higiene, puntualidad, cancelaciones y ruido (17.7, 17.10)
export interface CabinOccupancyQualityNoiseInput {
  availableMinutesDay?: number;
  bookedMinutesDay?: number;
  scheduledSessionsCount?: number;
  cancelledSessionsCount?: number;
  onTimeSessionsCount?: number;
  requiredHygieneBufferMin?: number;
  actualTurnaroundMin?: number;
  measuredNoiseDb?: number;
  targetMaxDb?: number;
  assignedManualSessionsDay?: number;
  visualAcousticPrivacyOk?: boolean;
  noCamerasZoneVerified?: boolean;
}

export interface CabinOccupancyQualityNoiseResult {
  occupancyRatePct: number;
  cancellationRatePct: number;
  punctualityRatePct: number;
  hygieneBufferCompliant: boolean;
  noiseCompliant: boolean;
  privacyAuditPassed: boolean;
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateCabinOccupancyQualityAndNoisePure(
  input: CabinOccupancyQualityNoiseInput
): CabinOccupancyQualityNoiseResult {
  const availableMin = Math.max(1, Number(input.availableMinutesDay ?? 480));
  const bookedMin = Math.max(0, Number(input.bookedMinutesDay ?? 360));
  const scheduled = Math.max(1, Number(input.scheduledSessionsCount ?? 10));
  const cancelled = Math.min(scheduled, Math.max(0, Number(input.cancelledSessionsCount ?? 1)));
  const onTime = Math.min(scheduled, Math.max(0, Number(input.onTimeSessionsCount ?? scheduled - cancelled)));
  const reqBuffer = Math.max(5, Number(input.requiredHygieneBufferMin ?? STAGE17_RECOMMENDED_ENV_RANGES.defaultHygieneBufferMin));
  const actualBuffer = Number(input.actualTurnaroundMin ?? reqBuffer);
  const noiseDb = Number(input.measuredNoiseDb ?? 42);
  const maxDb = Number(input.targetMaxDb ?? STAGE17_RECOMMENDED_ENV_RANGES.maxQuietNoiseDb);
  const manualToday = Number(input.assignedManualSessionsDay ?? 5);

  const occupancyRatePct = Math.min(100, Math.round((bookedMin / availableMin) * 100));
  const cancellationRatePct = Math.round((cancelled / scheduled) * 100);
  const punctualityRatePct = Math.round((onTime / scheduled) * 100);
  const hygieneBufferCompliant = actualBuffer >= reqBuffer;
  const noiseCompliant = noiseDb <= maxDb;
  const privacyAuditPassed = input.visualAcousticPrivacyOk !== false && input.noCamerasZoneVerified !== false;

  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = `Ocupación ${occupancyRatePct}% · Puntualidad ${punctualityRatePct}% · Ambiente silencioso (${noiseDb} dB).`;

  if (!privacyAuditPassed || !hygieneBufferCompliant || manualToday > 9) {
    severity = 'alert';
    recommendation = !privacyAuditPassed
      ? 'Auditoría de privacidad de cabina pendiente o observada: verificar cerraduras y zona libre de cámaras.'
      : !hygieneBufferCompliant
      ? `Turnaround actual (${actualBuffer} min) menor al buffer mínimo de higiene (${reqBuffer} min).`
      : `Sobrecarga ergonómica para terapeuta (${manualToday} sesiones manuales hoy): redistribuir agenda.`;
  } else if (!noiseCompliant || cancellationRatePct >= 20 || punctualityRatePct < 85) {
    severity = 'warning';
    recommendation = !noiseCompliant
      ? `Nivel sonoro (${noiseDb} dB) supera tope silencioso (${maxDb} dB): reforzar aislación acústica en sala.`
      : cancellationRatePct >= 20
      ? `Cancelaciones elevadas (${cancellationRatePct}%): activar recordatorio de confirmación 24h antes.`
      : `Puntualidad de cabinas (${punctualityRatePct}%): ajustar margen entre turnos.`;
  }

  return {
    occupancyRatePct,
    cancellationRatePct,
    punctualityRatePct,
    hygieneBufferCompliant,
    noiseCompliant,
    privacyAuditPassed,
    severity,
    recommendation,
  };
}

export function computeStage17DerivedMetricsPure(
  draft: Partial<Stage17Record>,
  cap?: Ax17CapabilityProfile
): Stage17DerivedMetrics {
  const capability = cap ?? (draft.ax17Code ? getStage17Capability(draft.ax17Code) : undefined);
  const payload = draft.payload ?? {};
  const kind = capability?.calculatorKind ?? 'treatment_safety_protocol';

  switch (kind) {
    case 'experience_comfort_trend': {
      const res = evaluateExperienceAndComfortTrendPure({
        comfortScore1to10: payload.comfortScore1to10 !== undefined ? Number(payload.comfortScore1to10) : undefined,
        previousComfortScore: payload.previousComfortScore !== undefined ? Number(payload.previousComfortScore) : undefined,
        satisfactionScore1to5: payload.satisfactionScore1to5 !== undefined ? Number(payload.satisfactionScore1to5) : undefined,
        sensation24hScore: payload.sensation24hScore !== undefined ? Number(payload.sensation24hScore) : undefined,
        daysSinceLastSession: payload.daysSinceLastSession !== undefined ? Number(payload.daysSinceLastSession) : undefined,
        packageTotalSessions: payload.packageTotalSessions !== undefined ? Number(payload.packageTotalSessions) : undefined,
        packageUsedSessions: payload.packageUsedSessions !== undefined ? Number(payload.packageUsedSessions) : undefined,
        reactionReported: Boolean(payload.reactionReported),
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.trendLabel} (${res.comfortDelta >= 0 ? '+' : ''}${res.comfortDelta}) · Continuidad ${res.continuityStatus}`,
        computedValues: {
          deltaConfort: res.comfortDelta,
          tendencia: res.trendLabel,
          sesionesRestantes: res.packageRemainingSessions,
          usoPaquetePct: res.packageConsumptionPct,
          continuidad: res.continuityStatus,
        },
        disclaimer: STAGE17_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'recovery_circuit_capacity': {
      const res = evaluateRecoveryCircuitAndCapacityPure({
        stationsCount: payload.stationsCount !== undefined ? Number(payload.stationsCount) : undefined,
        stationMinutes: payload.stationMinutes !== undefined ? Number(payload.stationMinutes) : undefined,
        transitionMinutes: payload.transitionMinutes !== undefined ? Number(payload.transitionMinutes) : undefined,
        zoneMaxCapacity: payload.zoneMaxCapacity !== undefined ? Number(payload.zoneMaxCapacity) : undefined,
        activeUsersInZone: payload.activeUsersInZone !== undefined ? Number(payload.activeUsersInZone) : undefined,
        athletesPerWave: payload.athletesPerWave !== undefined ? Number(payload.athletesPerWave) : undefined,
      });
      return {
        severity: res.severity,
        summaryLabel: `Circuito ${res.totalCircuitMinutes} min · Aforo ${res.zoneOccupancyPct}% (${res.capacityStatus})`,
        computedValues: {
          duracionTotalMin: res.totalCircuitMinutes,
          capacidadHora: res.effectiveThroughputPerHour,
          ocupacionZonaPct: res.zoneOccupancyPct,
          estadoAforo: res.capacityStatus,
          tandasGrupo: res.wavesNeededForGroup,
        },
        disclaimer: STAGE17_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'consumables_allergy_stock': {
      const res = evaluateConsumablesInventoryAndAllergyPure({
        availableUnits: payload.availableUnits !== undefined ? Number(payload.availableUnits) : undefined,
        minThresholdUnits: payload.minThresholdUnits !== undefined ? Number(payload.minThresholdUnits) : undefined,
        unitsPerSession: payload.unitsPerSession !== undefined ? Number(payload.unitsPerSession) : undefined,
        sessionsScheduledToday:
          payload.sessionsScheduledToday !== undefined ? Number(payload.sessionsScheduledToday) : undefined,
        productExpiryDate: typeof payload.productExpiryDate === 'string' ? payload.productExpiryDate : undefined,
        declaredAllergies: typeof payload.declaredAllergies === 'string' ? payload.declaredAllergies : undefined,
        productIngredients: typeof payload.productIngredients === 'string' ? payload.productIngredients : undefined,
        declaredSource: draft.declaredSource ?? (typeof payload.declaredSource === 'string' ? payload.declaredSource : undefined),
        storageTempC: payload.storageTempC !== undefined ? Number(payload.storageTempC) : undefined,
        storageCompliant: payload.storageCompliant !== false,
      });
      return {
        severity: res.severity,
        summaryLabel: `Stock ${res.stockStatus} (${res.sessionsCoveredByStock} ses.) · Lote ${res.expiryStatus}${
          res.allergyConflictDetected ? ' · ALERTA ALERGIA' : ''
        }`,
        computedValues: {
          estadoStock: res.stockStatus,
          sesionesCubiertas: res.sessionsCoveredByStock,
          estadoVencimiento: res.expiryStatus,
          conflictoAlergia: res.allergyConflictDetected,
          diasVencimiento: res.daysToExpiry ?? -1,
        },
        disclaimer: STAGE17_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'cabin_occupancy_quality_noise': {
      const res = evaluateCabinOccupancyQualityAndNoisePure({
        availableMinutesDay: payload.availableMinutesDay !== undefined ? Number(payload.availableMinutesDay) : undefined,
        bookedMinutesDay: payload.bookedMinutesDay !== undefined ? Number(payload.bookedMinutesDay) : undefined,
        scheduledSessionsCount:
          payload.scheduledSessionsCount !== undefined ? Number(payload.scheduledSessionsCount) : undefined,
        cancelledSessionsCount:
          payload.cancelledSessionsCount !== undefined ? Number(payload.cancelledSessionsCount) : undefined,
        onTimeSessionsCount: payload.onTimeSessionsCount !== undefined ? Number(payload.onTimeSessionsCount) : undefined,
        requiredHygieneBufferMin:
          payload.requiredHygieneBufferMin !== undefined ? Number(payload.requiredHygieneBufferMin) : undefined,
        actualTurnaroundMin: payload.actualTurnaroundMin !== undefined ? Number(payload.actualTurnaroundMin) : undefined,
        measuredNoiseDb: payload.measuredNoiseDb !== undefined ? Number(payload.measuredNoiseDb) : undefined,
        targetMaxDb: payload.targetMaxDb !== undefined ? Number(payload.targetMaxDb) : undefined,
        assignedManualSessionsDay:
          payload.assignedManualSessionsDay !== undefined ? Number(payload.assignedManualSessionsDay) : undefined,
        visualAcousticPrivacyOk: payload.visualAcousticPrivacyOk !== false,
        noCamerasZoneVerified: payload.noCamerasZoneVerified !== false,
      });
      return {
        severity: res.severity,
        summaryLabel: `Ocupación ${res.occupancyRatePct}% · Puntualidad ${res.punctualityRatePct}% · Buffer ${
          res.hygieneBufferCompliant ? 'OK' : 'Bajo'
        }`,
        computedValues: {
          ocupacionPct: res.occupancyRatePct,
          cancelacionPct: res.cancellationRatePct,
          puntualidadPct: res.punctualityRatePct,
          bufferHigieneOk: res.hygieneBufferCompliant,
          ruidoOk: res.noiseCompliant,
          privacidadOk: res.privacyAuditPassed,
        },
        disclaimer: STAGE17_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'treatment_safety_protocol':
    default: {
      const res = evaluateTreatmentSafetyAndContraindicationsPure({
        modalityName: String(payload.modalityName || draft.disciplineOrService || ''),
        protocolVerified: Boolean(draft.protocolVerified ?? payload.protocolVerified ?? true),
        operatorCredentialVerified: Boolean(
          draft.operatorCredentialVerified ?? payload.operatorCredentialVerified ?? true
        ),
        hasDeclaredContraindication: Boolean(
          draft.hasDeclaredContraindication ?? payload.hasDeclaredContraindication
        ),
        reviewedByOperator: Boolean(draft.reviewedByOperator ?? payload.reviewedByOperator),
        declaredSource: draft.declaredSource ?? (typeof payload.declaredSource === 'string' ? payload.declaredSource : undefined),
        hygieneChecklistPassed: payload.hygieneChecklistPassed !== false,
        stretcherSanitized: payload.stretcherSanitized !== false,
        cabinTempC: payload.cabinTempC !== undefined ? Number(payload.cabinTempC) : undefined,
        exposureMinutes: payload.exposureMinutes !== undefined ? Number(payload.exposureMinutes) : undefined,
        isMinor: Boolean(draft.isMinor),
        guardianConsentVerified: !draft.isMinor || Boolean(draft.guardianConsentVerified),
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.clearanceStatus} · Clima ${res.thermalComfortBand} · Alertas ${res.safetyAlerts.length}`,
        computedValues: {
          estadoHabilitacion: res.clearanceStatus,
          bandaTermica: res.thermalComfortBand,
          alertaContraindicacion: res.contraindicationFlag,
          alertasSeguridad: res.safetyAlerts.length,
        },
        disclaimer: STAGE17_LOCAL_ANALYTICS_NOTICE,
      };
    }
  }
}

export function transitionStage17WorkflowPure(
  record: Stage17Record,
  nextStatus: string,
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage17Record; error?: string } {
  if (record.isLocked) {
    return {
      ok: false,
      error: 'El registro está cerrado y bloqueado. Agregue una enmienda aditiva sin modificar el original.',
    };
  }
  const cap = getStage17Capability(record.ax17Code);
  const validStates = cap?.workflowStates ?? ['Borrador', 'Activo', 'Validado', 'Cerrado'];
  if (!validStates.includes(nextStatus)) {
    return { ok: false, error: `Estado "${nextStatus}" no válido para ${record.ax17Code}.` };
  }
  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...record,
      status: nextStatus,
      directionApproved: nextStatus === 'Validado' || nextStatus === 'Cerrado' ? true : record.directionApproved,
      approvedByName: nextStatus === 'Validado' ? actor.name : record.approvedByName,
      versionNumber: record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        ...record.history,
        {
          id: `hist17_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          atISO: nowISO,
          actorUid: actor.uid,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'WORKFLOW_TRANSITION',
          summary: `Estado cambiado de "${record.status}" a "${nextStatus}".`,
        },
      ],
    },
  };
}

export function closeAndLockStage17RecordPure(
  record: Stage17Record,
  actor: { uid: string; name: string; role: string; ax02Code?: string }
): { ok: boolean; record?: Stage17Record; error?: string } {
  if (!isLeadershipStage17Pure(actor.role, actor.ax02Code) && actor.role !== 'Director Técnico (DT)' && actor.role !== 'Fisioterapeuta') {
    return { ok: false, error: 'Solo Dirección de Centro o Coordinación de Recuperación puede cerrar e inmovilizar.' };
  }
  if (record.isLocked) {
    return { ok: false, error: 'El registro ya está cerrado y bloqueado.' };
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
          id: `hist17_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

export function appendStage17CorrectionPure(
  record: Stage17Record,
  input: { reason: string; correctionText: string },
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage17Record; error?: string } {
  if (!input.reason.trim() || !input.correctionText.trim()) {
    return { ok: false, error: 'Completá motivo y texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE17.test(input.correctionText)) {
    return { ok: false, error: 'Enmienda rechazada: no incluya diagnósticos ni prescripciones clínicas automáticas.' };
  }
  const nowISO = new Date().toISOString();
  const corr: Stage17CorrectionEntry = {
    id: `corr17_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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
          id: `hist17_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          atISO: nowISO,
          actorUid: actor.uid,
          actorName: actor.name,
          actorRole: actor.role,
          action: 'ADDITIVE_CORRECTION',
          summary: `Enmienda aditiva: ${input.reason.trim()}`,
        },
      ],
    },
  };
}

export function appendStage17AccessLogPure(
  record: Stage17Record,
  viewer: Stage17ViewerContext,
  action: string
): Stage17Record {
  const entry: Stage17AccessLogEntry = {
    id: `acc17_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

export interface Stage17BatchRowInput {
  ax17Code: string;
  sedeName: string;
  cabinZone: string;
  disciplineOrService: string;
  responsibleName: string;
  participantName?: string;
  programOrPackage?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  modalityConsentVerified?: boolean;
  protocolVerified?: boolean;
  operatorCredentialVerified?: boolean;
  declaredSource?: string;
  payload?: Record<string, unknown>;
}

export interface Stage17BatchPreviewItem {
  rowNumber: number;
  ax17Code: string;
  title: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  fingerprint: string;
  duplicateOfExisting: boolean;
}

export interface Stage17BatchPreviewResult {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  items: Stage17BatchPreviewItem[];
}

export function buildStage17BatchFingerprint(institutionId: string, row: Stage17BatchRowInput): string {
  return [
    String(institutionId ?? '').trim().toLowerCase(),
    String(row.ax17Code ?? '').trim().toUpperCase(),
    String(row.cabinZone ?? '').trim().toLowerCase(),
    String(row.participantName || row.programOrPackage || row.disciplineOrService || '').trim().toLowerCase(),
  ].join('|');
}

export function buildStage17BatchPreviewPure(
  institutionId: string,
  rows: Stage17BatchRowInput[],
  existingRecords: Stage17Record[]
): Stage17BatchPreviewResult {
  const existingKeys = new Set(
    existingRecords
      .filter((r) => r.institutionId === institutionId)
      .map((r) =>
        [
          r.institutionId.trim().toLowerCase(),
          r.ax17Code.trim().toUpperCase(),
          r.cabinZone.trim().toLowerCase(),
          (r.participantName || r.programOrPackage || r.disciplineOrService).trim().toLowerCase(),
        ].join('|')
      )
  );
  const seenBatch = new Set<string>();

  const items: Stage17BatchPreviewItem[] = rows.map((row, idx) => {
    const cap = getStage17Capability(row.ax17Code);
    const validation = validateStage17DraftPure(
      {
        institutionId,
        ax17Code: row.ax17Code,
        sedeName: row.sedeName,
        cabinZone: row.cabinZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        participantName: row.participantName,
        programOrPackage: row.programOrPackage,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        modalityConsentVerified: row.modalityConsentVerified,
        protocolVerified: row.protocolVerified,
        operatorCredentialVerified: row.operatorCredentialVerified,
        declaredSource: row.declaredSource,
        payload: row.payload ?? {},
      },
      cap
    );
    const fingerprint = buildStage17BatchFingerprint(institutionId, row);
    const duplicate = existingKeys.has(fingerprint) || seenBatch.has(fingerprint);
    seenBatch.add(fingerprint);

    return {
      rowNumber: idx + 1,
      ax17Code: row.ax17Code,
      title: cap?.title ?? 'Código desconocido',
      valid: validation.valid && !duplicate,
      errors: duplicate ? [...validation.errors, 'Duplicado idempotente detectado en el centro.'] : validation.errors,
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

export function mapStage17RecordToMinimizedExportRowPure(record: Stage17Record) {
  const cap = getStage17Capability(record.ax17Code);
  return {
    codigo: record.ax17Code,
    categoria: record.categoryId,
    capacidad: cap?.title ?? record.ax17Code,
    sede: record.sedeName,
    cabina: record.cabinZone,
    servicio: record.disciplineOrService,
    participante: record.participantName || record.programOrPackage || 'Operativo Centro',
    dniEnmascarado: record.participantDniMasked || '-',
    estado: record.status,
    nivelProteccion: record.protectionLevel,
    menorConConsentimiento: record.isMinor ? (record.guardianConsentVerified ? 'Si' : 'Pendiente') : 'N/A',
    protocoloVerificado: record.protocolVerified ? 'Verificado' : 'Estandar',
    resumenCalculo: record.derivedMetrics?.summaryLabel || '-',
    bloqueado: record.isLocked ? 'Cerrado' : 'Editable',
    actualizado: record.updatedAtISO.slice(0, 10),
  };
}

export function computeStage17AnalyticsPure(records: Stage17Record[]) {
  const totalRecords = records.length;
  const lockedCount = records.filter((r) => r.isLocked).length;
  const alertCount = records.filter((r) => r.derivedMetrics?.severity === 'alert').length;
  const warningCount = records.filter((r) => r.derivedMetrics?.severity === 'warning').length;
  const minorRecordsCount = records.filter((r) => r.isMinor).length;
  const minorConsentCompleteCount = records.filter(
    (r) => r.isMinor && r.guardianVerified && r.guardianConsentVerified
  ).length;
  const declaredContraindicationsCount = records.filter((r) => Boolean(r.hasDeclaredContraindication)).length;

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
    declaredContraindicationsCount,
    categoryBreakdown: Array.from(byCategoryMap.values()).sort((a, b) => a.categoryId.localeCompare(b.categoryId)),
  };
}

export function buildStage17DevelopmentSeeds(institutionId: string): Stage17Record[] {
  const isSecondaryCenter =
    institutionId.toLowerCase().includes('sur') ||
    institutionId.toLowerCase().includes('club') ||
    institutionId.toLowerCase().includes('recovery');
  const sedeName = isSecondaryCenter ? 'Anexo Club Recovery Sur' : 'Sede Spa Vital Central';
  const mainCabin = isSecondaryCenter
    ? 'Cabina 3 — Presoterapia y Descarga'
    : 'Cabina 1 — Masoterapia Deportiva';
  const nowISO = '2026-12-13T10:15:00.000Z';

  const makeSeed = (
    idSuffix: string,
    ax17Code: string,
    cabinZone: string,
    disciplineOrService: string,
    responsibleName: string,
    extras: Partial<Stage17Record>,
    payload: Record<string, unknown>
  ): Stage17Record => {
    const cap = getStage17Capability(ax17Code) ?? ATHLONIX_STAGE17_CAPABILITIES[0];
    const base: Stage17Record = {
      id: `ax17_seed_${institutionId}_${idSuffix}`,
      institutionId,
      ax17Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      cabinZone,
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
          id: `hist17_${idSuffix}`,
          atISO: nowISO,
          actorUid: 'seed_system',
          actorName: responsibleName,
          actorRole: 'Fisioterapeuta',
          action: 'CREATED',
          summary: `Registro inicial de desarrollo (${cap.code}).`,
        },
      ],
      createdByUid: 'seed_system',
      createdByName: responsibleName,
      createdByRole: 'Fisioterapeuta',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      ...extras,
    };
    base.derivedMetrics = computeStage17DerivedMetricsPure(base, cap);
    return base;
  };

  if (isSecondaryCenter) {
    return [
      makeSeed(
        'sur_005',
        'AX-17-005',
        mainCabin,
        'Presoterapia Secuencial',
        'Masot. Julián Paredes',
        {
          participantName: 'Franco Herrera (Plantel Primera)',
          participantDniMasked: '***-618',
          protocolVerified: true,
          status: 'Validado',
        },
        {
          modalityName: 'Presoterapia Secuencial',
          pressureMmHgSetting: 75,
          protocolVerified: true,
          cabinTempC: 21,
          exposureMinutes: 25,
          summaryNotes: 'Botas secuenciales modo descarga post-entrenamiento de campo, sin molestias.',
        }
      ),
      makeSeed(
        'sur_041',
        'AX-17-041',
        'Circuito Hidroterapia & Movilidad',
        'Circuito de Hidroterapia',
        'Coord. Recup. Natalia Ríos',
        {
          programOrPackage: 'Circuito Post-Partido 45 min',
          status: 'Activo',
        },
        {
          stationsCount: 3,
          stationMinutes: 12,
          transitionMinutes: 3,
          zoneMaxCapacity: 8,
          activeUsersInZone: 6,
          athletesPerWave: 12,
          summaryNotes: 'Estación 1 movilidad suave -> Estación 2 presoterapia -> Estación 3 baño de contraste.',
        }
      ),
      makeSeed(
        'sur_075',
        'AX-17-075',
        mainCabin,
        'Descarga Muscular',
        'Masot. Julián Paredes',
        {
          participantName: 'Tomás Ibáñez',
          participantUid: 'athlete_sur_02',
          participantDniMasked: '***-209',
          declaredSource: 'Masoterapeuta Julián Paredes · Derivación preventiva',
          status: 'Validado',
        },
        {
          declaredSource: 'Masoterapeuta Julián Paredes · Derivación preventiva',
          kinesiologyUnitRef: 'Consultorio Kinesiología Sur — Lic. M. Gómez',
          internalSafetyNote: 'Molestia persistente en tendón rotuliano comunicada; suspendida descarga hasta evaluación.',
          summaryNotes: 'Derivación formal al área de kinesiología (sin diagnóstico automático).',
        }
      ),
    ];
  }

  return [
    makeSeed(
      'vital_001',
      'AX-17-001',
      mainCabin,
      'Masaje Deportivo',
      'Masot. Valeria Domínguez',
      {
        participantId: 'client_vital_01',
        participantName: 'Camila Navarro',
        participantUid: 'athlete_vital_01',
        participantDniMasked: '***-411',
        programOrPackage: 'Plan Running 8 Sesiones',
        protocolVerified: true,
        status: 'Validado',
      },
      {
        modalityName: 'Masaje Deportivo',
        sessionTimingFocus: 'Post-Competencia Descarga',
        durationMinutes: 50,
        cabinTempC: 22,
        hygieneChecklistPassed: true,
        stretcherSanitized: true,
        summaryNotes: 'Descarga de gemelos e isquiosurales con presión media balanceada tras medio maratón.',
      }
    ),
    makeSeed(
      'vital_007',
      'AX-17-007',
      'Box Crioterapia / Inmersión Controlada',
      'Crioterapia con Protocolo',
      'Lic. Carolina Vega',
      {
        participantName: 'Lucas Ferreyra',
        participantDniMasked: '***-884',
        protocolVerified: true,
        operatorCredentialVerified: true,
        status: 'Cerrado',
        isLocked: true,
        lockedAtISO: nowISO,
        lockedByName: 'Dir. Spa Marina Salgado',
      },
      {
        modalityName: 'Crioterapia con Protocolo',
        cryoTempC: 8,
        exposureMinutes: 8,
        protocolVerified: true,
        operatorCredentialVerified: true,
        cabinTempC: 21,
        summaryNotes: 'Inmersión controlada a 8 °C durante 8 min bajo supervisión de operador certificado.',
      }
    ),
    makeSeed(
      'vital_054',
      'AX-17-054',
      'Cabina 2 — Relajación y Miofascial',
      'Masaje de Relajación',
      'Masot. Valeria Domínguez',
      {
        participantName: 'Sofía Pellegrini',
        participantUid: 'client_vital_02',
        participantDniMasked: '***-125',
        declaredSource: 'Declarado por titular con firma en recepción',
        status: 'Validado',
      },
      {
        declaredAllergies: 'almendras, fragancia citrica',
        declaredSource: 'Declarado por titular con firma en recepción',
        productName: 'Aceite Mineral Neutro Hipoalergénico',
        productIngredients: 'aceite mineral neutro USP sin fragancias',
        lotNumber: 'LOT-2026-V88',
        productExpiryDate: '2027-06-30',
        availableUnits: 32,
        minThresholdUnits: 10,
        sessionsScheduledToday: 10,
        summaryNotes: 'Uso exclusivo de aceite neutro libre de almendras y fragancias.',
      }
    ),
    makeSeed(
      'vital_076',
      'AX-17-076',
      'Cabina 2 — Relajación y Miofascial',
      'Movilidad Asistida Suave',
      'Safeguarding & Bienestar Laura Paz',
      {
        participantName: 'Mateo Álvarez (15 años · Juvenil Natación)',
        participantDniMasked: '***-903',
        isMinor: true,
        guardianUid: 'tutor_vital_01',
        guardianVerified: true,
        guardianConsentVerified: true,
        modalityConsentVerified: true,
        status: 'Validado',
      },
      {
        guardianFullName: 'Federico Álvarez (Padre)',
        modalityConsentVerified: true,
        cabinTempC: 22,
        summaryNotes: 'Movilidad asistida suave en hombros y espalda tras torneo juvenil con consentimiento paterno verificado.',
      }
    ),
    makeSeed(
      'vital_091',
      'AX-17-091',
      mainCabin,
      'Masaje Deportivo',
      'Dir. Spa Marina Salgado',
      { status: 'Activo' },
      {
        availableMinutesDay: 480,
        bookedMinutesDay: 405,
        scheduledSessionsCount: 12,
        cancelledSessionsCount: 1,
        onTimeSessionsCount: 11,
        requiredHygieneBufferMin: 15,
        actualTurnaroundMin: 15,
        measuredNoiseDb: 41,
        targetMaxDb: 48,
        summaryNotes: 'Ocupación diaria del 84% respetando 15 min obligatorios de higienización entre turnos.',
      }
    ),
  ];
}
