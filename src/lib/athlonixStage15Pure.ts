import {
  ATHLONIX_STAGE15_CAPABILITIES,
  type Ax15CapabilityProfile,
  type Ax15CategoryId,
  STAGE15_BELT_RANKS,
  STAGE15_LOCAL_ANALYTICS_NOTICE,
  STAGE15_MARTIAL_DISCIPLINES,
  STAGE15_NON_CLINICAL_BOUNDARY_NOTICE,
  type Stage15PrivacyTier,
  type Stage15ProtectionLevel,
  getStage15Capability,
} from '../data/athlonixStage15Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export {
  STAGE15_BELT_RANKS,
  STAGE15_LOCAL_ANALYTICS_NOTICE,
  STAGE15_MARTIAL_DISCIPLINES,
  STAGE15_NON_CLINICAL_BOUNDARY_NOTICE,
};

export interface Stage15HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage15CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage15AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage15DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage15Record {
  id: string;
  institutionId: string;
  ax15Code: string;
  categoryId: Ax15CategoryId;
  sedeName: string;
  tatamiZone: string;
  disciplineOrService: string;
  responsibleName: string;
  beltOrGroup?: string;
  participantId?: string;
  participantName?: string;
  participantUid?: string;
  participantDniMasked?: string;
  guardianUid?: string;
  status: string;
  privacyTier: Stage15PrivacyTier;
  protectionLevel: Stage15ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  contactAuthorizedVerified?: boolean;
  clinicalRestrictionActive?: boolean;
  externalProfessionalSource?: string;
  restrictionUntilDate?: string;
  directionApproved?: boolean;
  approvedByName?: string;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage15DerivedMetrics;
  versionNumber: number;
  corrections: Stage15CorrectionEntry[];
  accessLogs: Stage15AccessLogEntry[];
  history: Stage15HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage15ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage15AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE15 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|neurol[oó]gico|kin[eé]sico|psiqui[aá]trico|nutricional|autom[aá]tico)|prescripci[oó]n\s+(m[eé]dica|cl[ií]nica|autom[aá]tica)|tratamiento\s+(m[eé]dico|cl[ií]nico|farmacol[oó]gico|autom[aá]tico|terap[eé]utico\s+autom[aá]tico)|dieta\s+cl[ií]nica(\s+autom[aá]tica)?|receta\s+m[eé]dica|medicaci[oó]n\s+indicada|patolog[ií]a\s+diagnosticada|conmoci[oó]n\s+diagnosticada\s+autom[aá]ticamente)/i;

const LEADERSHIP_ROLES_STAGE15: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const MARTIAL_INSTRUCTOR_ROLES_STAGE15: string[] = [
  ...LEADERSHIP_ROLES_STAGE15,
  'Director Técnico (DT)',
  'Profesor',
  'Entrenador',
  'Preparador Físico',
];

const HEALTH_SAFEGUARDING_ROLES_STAGE15: string[] = [
  ...LEADERSHIP_ROLES_STAGE15,
  'Fisioterapeuta',
  'Nutricionista',
];

const PARTICIPANT_ROLES_STAGE15: string[] = [
  'Alumno',
  'Atleta/Deportista',
  'Cliente',
  'Usuario general',
];

export function isDerivedViewerStage15Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage15Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage15Pure(ax02Code)) return false;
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
  return LEADERSHIP_ROLES_STAGE15.includes(role);
}

export function isMartialInstructorStage15Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage15Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-021' ||
    ax02Code === 'AX-02-022' ||
    ax02Code === 'AX-02-023' ||
    ax02Code === 'AX-02-024' ||
    ax02Code === 'AX-02-025' ||
    ax02Code === 'AX-02-032'
  ) {
    return true;
  }
  return MARTIAL_INSTRUCTOR_ROLES_STAGE15.includes(role);
}

export function isDojoOpsRoleStage15Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage15Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-081' || ax02Code === 'AX-02-082' || ax02Code === 'AX-02-084' || ax02Code === 'AX-02-086') {
    return true;
  }
  return MARTIAL_INSTRUCTOR_ROLES_STAGE15.includes(role);
}

export function isHealthSafeguardingRoleStage15Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage15Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-041' ||
    ax02Code === 'AX-02-042' ||
    ax02Code === 'AX-02-043' ||
    ax02Code === 'AX-02-044' ||
    ax02Code === 'AX-02-045' ||
    ax02Code === 'AX-02-046' ||
    ax02Code === 'AX-02-057' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return HEALTH_SAFEGUARDING_ROLES_STAGE15.includes(role);
}

export function maskDniStage15Pure(rawDni?: string): string {
  const digits = String(rawDni ?? '').replace(/\D/g, '');
  if (digits.length < 4) return 'DNI-***';
  return `***-${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage15Pure(url?: string): boolean {
  if (!url || !url.trim()) return true;
  return /^https:\/\/[^\s]+$/i.test(url.trim());
}

export function isGuardedSafetyTierStage15(tier: Stage15PrivacyTier): boolean {
  return (
    tier === 'combat_safety_clinical_guarded' ||
    tier === 'martial_direction_private' ||
    tier === 'family_minor_safeguarding'
  );
}

export function evaluateStage15AccessPure(
  record: Pick<
    Stage15Record,
    'institutionId' | 'ax15Code' | 'privacyTier' | 'protectionLevel' | 'participantUid' | 'guardianUid'
  >,
  viewer: Stage15ViewerContext
): Stage15AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otro dojo/academia.',
    };
  }

  if (isDerivedViewerStage15Pure(viewer.ax02Code)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Perfil derivante externo bloqueado para acceso operativo directo.',
    };
  }

  const cap = getStage15Capability(record.ax15Code);
  const roleStr = String(viewer.role || '');
  const isOwner = Boolean(record.participantUid && record.participantUid === viewer.uid);
  const isGuardian = Boolean(record.guardianUid && record.guardianUid === viewer.uid);
  const isLeader = isLeadershipStage15Pure(roleStr, viewer.ax02Code);
  const isInstructor = isMartialInstructorStage15Pure(roleStr, viewer.ax02Code);
  const isHealth = isHealthSafeguardingRoleStage15Pure(roleStr, viewer.ax02Code);

  if (record.privacyTier === 'martial_direction_private') {
    if (record.ax15Code === 'AX-15-100' && (isInstructor || PARTICIPANT_ROLES_STAGE15.includes(roleStr))) {
      return {
        allowed: true,
        readOnly: !isLeader,
        redactedPrivateFields: !isLeader,
      };
    }
    if (!isLeader && roleStr !== 'Director Técnico (DT)' && !(record.ax15Code === 'AX-15-089' && roleStr === 'Profesor')) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Registro restringido a Dirección de Dojo, Maestros Examinadores o Coordinación de Combate.',
      };
    }
    return {
      allowed: true,
      readOnly: !isLeader && roleStr !== 'Director Técnico (DT)',
      redactedPrivateFields: false,
    };
  }

  if (record.privacyTier === 'combat_safety_clinical_guarded') {
    if (record.ax15Code === 'AX-15-077') {
      if (!isLeader && !isHealth && roleStr !== 'Director Técnico (DT)') {
        return {
          allowed: false,
          readOnly: true,
          redactedPrivateFields: true,
          reason: 'Derivación reservada de riesgo restringida estrictamente a Dirección, Salvaguarda o Salud.',
        };
      }
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (!isLeader && !isHealth && roleStr !== 'Director Técnico (DT)' && roleStr !== 'Profesor' && !isOwner && !isGuardian) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Acceso confidencial restringido a Dirección, Salud, Coordinador de Combate o Titular/Tutor.',
      };
    }
    if (isOwner || isGuardian) {
      return {
        allowed: true,
        readOnly: true,
        redactedPrivateFields: true,
      };
    }
    return { allowed: true, readOnly: false, redactedPrivateFields: false };
  }

  if (record.privacyTier === 'family_minor_safeguarding') {
    if (isLeader || isInstructor || isOwner || isGuardian) {
      return {
        allowed: true,
        readOnly:
          PARTICIPANT_ROLES_STAGE15.includes(roleStr) &&
          record.ax15Code !== 'AX-15-071' &&
          record.ax15Code !== 'AX-15-073' &&
          record.ax15Code !== 'AX-15-075' &&
          record.ax15Code !== 'AX-15-079' &&
          record.ax15Code !== 'AX-15-080',
        redactedPrivateFields: false,
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Salvaguarda de menores en dojo: accesible solo para tutor legal verificado, dirección o maestro responsable.',
    };
  }

  if (record.privacyTier === 'dojo_facility_ops') {
    if (isDojoOpsRoleStage15Pure(roleStr, viewer.ax02Code) || roleStr === 'Árbitro / Juez') {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (record.ax15Code === 'AX-15-064') {
      return { allowed: true, readOnly: true, redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Operación de tatamis, bolsas e inventario restringida a staff del dojo.',
    };
  }

  if (record.privacyTier === 'instructor_technical_notes') {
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
      reason: 'Notas técnicas de combate y scouting accesibles solo a instructores o titular.',
    };
  }

  // combat_participant_shared
  if (cap && !cap.allowedRoles.includes(roleStr as SportProRole) && !isLeader && !isInstructor) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: `Rol ${roleStr} sin permiso para ${cap?.title || 'esta función'}.`,
    };
  }

  const canWrite = cap ? canWriteStage15RecordPure(cap, viewer) : isInstructor;
  return { allowed: true, readOnly: !canWrite, redactedPrivateFields: false };
}

export function canWriteStage15RecordPure(
  cap: Pick<Ax15CapabilityProfile, 'code' | 'writeRoles' | 'privacyTier'>,
  viewer: Pick<Stage15ViewerContext, 'role' | 'ax02Code'>
): boolean {
  if (isDerivedViewerStage15Pure(viewer.ax02Code)) return false;
  const roleStr = String(viewer.role || '');
  if (isLeadershipStage15Pure(roleStr, viewer.ax02Code)) return true;
  if (
    cap.code === 'AX-15-071' ||
    cap.code === 'AX-15-073' ||
    cap.code === 'AX-15-075' ||
    cap.code === 'AX-15-079' ||
    cap.code === 'AX-15-080' ||
    cap.code === 'AX-15-099'
  ) {
    if (roleStr === 'Usuario general' || roleStr === 'Alumno' || roleStr === 'Atleta/Deportista' || roleStr === 'Cliente') {
      return true;
    }
  }
  return cap.writeRoles.includes(roleStr as SportProRole);
}

export function sanitizeStage15RecordForViewerPure(
  record: Stage15Record,
  viewer: Stage15ViewerContext
): Stage15Record | null {
  const decision = evaluateStage15AccessPure(record, viewer);
  if (!decision.allowed) return null;
  if (!decision.redactedPrivateFields) return record;
  return {
    ...record,
    participantDniMasked: undefined,
    externalProfessionalSource: record.externalProfessionalSource ? '[Profesional Externo Verificado · Reserva]' : undefined,
    payload: {
      ...record.payload,
      internalSafetyNote: '[Reservado para Staff / Dirección / Salud]',
      externalAgencyRef:
        record.ax15Code === 'AX-15-077' ? '[Referencia de salvaguarda reservada]' : record.payload?.externalAgencyRef,
    },
    accessLogs: [],
  };
}

export interface Stage15ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateStage15DraftPure(
  draft: Partial<Stage15Record>,
  cap?: Ax15CapabilityProfile
): Stage15ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const capability = cap ?? (draft.ax15Code ? getStage15Capability(draft.ax15Code) : undefined);

  if (!capability) {
    errors.push('Función de artes marciales no reconocida.');
  }
  if (!draft.institutionId || !String(draft.institutionId).trim()) {
    errors.push('Falta institutionId para aislar el dojo o academia.');
  }
  if (!draft.sedeName || !String(draft.sedeName).trim()) {
    errors.push('Indicá la sede o anexo del dojo.');
  }
  if (!draft.tatamiZone || !String(draft.tatamiZone).trim()) {
    errors.push('Indicá el tatami o zona de práctica.');
  }
  if (!draft.disciplineOrService || !String(draft.disciplineOrService).trim()) {
    errors.push('Seleccioná el arte marcial o modalidad de combate.');
  }
  if (!draft.responsibleName || !String(draft.responsibleName).trim()) {
    errors.push('Indicá el maestro, instructor o coordinador responsable.');
  }
  if (!isHttpsMediaUrlStage15Pure(draft.mediaUrl)) {
    errors.push('La URL multimedia/documento debe comenzar estrictamente con https:// (no se permiten URI data: o javascript:).');
  }

  const payload = draft.payload ?? {};
  const textFieldsToScan: string[] = [];
  for (const val of Object.values(payload)) {
    if (typeof val === 'string') textFieldsToScan.push(val);
  }
  if (typeof draft.disciplineOrService === 'string') textFieldsToScan.push(draft.disciplineOrService);

  for (const textVal of textFieldsToScan) {
    if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE15.test(textVal)) {
      errors.push(
        'Contenido rechazado por límite profesional: ATHLONIX no emite diagnósticos médicos, prescripciones ni tratamientos clínicos automáticos.'
      );
      break;
    }
  }

  // Minor safeguarding consent validation

  if (
    draft.isMinor &&
    (capability?.requiresMinorConsent ||
      capability?.requiresSafeguardingGuard ||
      capability?.requiresContactAuthorization ||
      capability?.categoryId === '15.8')
  ) {
    if (!draft.guardianVerified || !draft.guardianConsentVerified) {
      errors.push(
        `Función ${capability?.title ?? 'seleccionada'} en menor de edad: exige verificación de responsable legal y consentimiento expreso firmado.`
      );
    }
  }

  if (capability?.code === 'AX-15-027' || draft.clinicalRestrictionActive) {
    if (!draft.externalProfessionalSource || !String(draft.externalProfessionalSource).trim()) {
      errors.push('Restricción temporal de contacto: exige informar profesional o institución externa emisora (sin diagnóstico automático).');
    }
    if (!draft.restrictionUntilDate || !String(draft.restrictionUntilDate).trim()) {
      errors.push('Restricción temporal de contacto: definí fecha estimada de vigencia hasta nueva constancia.');
    }
  }

  if (capability?.code === 'AX-15-021' || capability?.code === 'AX-15-071') {
    const contactLevel = String(payload.contactLevelAllowed || payload.authorizedContactTier || '');
    const isContactSparring = /ligero|sparring|competitivo/i.test(contactLevel);
    if (draft.isMinor && isContactSparring && !draft.contactAuthorizedVerified) {
      errors.push('Para menor de edad con práctica de sparring o contacto ligero es obligatorio verificar autorización expresa de contacto físico.');
    }
  }

  if (capability?.code === 'AX-15-022') {
    const wA = Number(payload.practitionerWeightKg ?? 0);
    const wB = Number(payload.partnerWeightKg ?? 0);
    if (wA > 0 && wB > 0) {
      const diffPct = Math.abs(wA - wB) / Math.min(wA, wB) * 100;
      if (diffPct > 25) {
        warnings.push(
          `Diferencia de peso de ${diffPct.toFixed(1)}% (>25%): se recomienda emparejamiento sin impacto pleno o cambio de pareja.`
        );
      }
    }
  }

  if (capability?.code === 'AX-15-042') {
    const currentKg = Number(payload.currentWeightKg ?? 0);
    const limitKg = Number(payload.divisionLimitKg ?? 0);
    if (limitKg > 0 && currentKg > limitKg) {
      warnings.push(
        `Peso registrado (${currentKg} kg) supera el tope de división (${limitKg} kg). Evaluar cambio de categoría o control oficial previo.`
      );
    }
  }

  if (capability?.code === 'AX-15-043' || capability?.code === 'AX-15-057') {
    if (payload.medicalAptitudeVerified === false) {
      errors.push(`${capability.code}: requiere apto físico vigente verificado antes de habilitar práctica competitiva o de mayores.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// 5 CALCULADORAS MARCIALES DETERMINÍSTICAS LOCALES (CERO IA PAGA)
// ============================================================================

// 1. Grados, asistencia mínima, repertorio y evaluación de katas (15.1, 15.2, 15.6)
export interface GradeProgressionInput {
  attendedClassesCount?: number;
  requiredMinClasses?: number;
  monthsInCurrentBelt?: number;
  requiredMonthsInRank?: number;
  masteredTechniquesCount?: number;
  requiredTechniquesCount?: number;
  kataTechnicalScore?: number;
  rhythmPresentationScore?: number;
}

export interface GradeProgressionResult {
  attendancePct: number;
  timeInRankPct: number;
  techniqueMasteryPct: number;
  kataCompositeScore: number;
  overallReadinessPct: number;
  examEligibilityStatus: 'HABILITADO_EXAMEN' | 'EN_PREPARACION' | 'PENDIENTE_REQUISITOS';
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateGradeProgressionAndAttendancePure(
  input: GradeProgressionInput
): GradeProgressionResult {
  const attended = Math.max(0, Number(input.attendedClassesCount ?? 24));
  const reqClasses = Math.max(1, Number(input.requiredMinClasses ?? 30));
  const months = Math.max(0, Number(input.monthsInCurrentBelt ?? 5));
  const reqMonths = Math.max(1, Number(input.requiredMonthsInRank ?? 6));
  const masteredTech = Math.max(0, Number(input.masteredTechniquesCount ?? 14));
  const reqTech = Math.max(1, Number(input.requiredTechniquesCount ?? 18));
  const kataTech = Math.min(10, Math.max(0, Number(input.kataTechnicalScore ?? 7.8)));
  const kataRhythm = Math.min(10, Math.max(0, Number(input.rhythmPresentationScore ?? 8.0)));

  const attendancePct = Number(Math.min(120, (attended / reqClasses) * 100).toFixed(1));
  const timeInRankPct = Number(Math.min(120, (months / reqMonths) * 100).toFixed(1));
  const techniqueMasteryPct = Number(Math.min(100, (masteredTech / reqTech) * 100).toFixed(1));
  const kataCompositeScore = Number((kataTech * 0.65 + kataRhythm * 0.35).toFixed(2));

  const overallReadinessPct = Number(
    (
      Math.min(100, attendancePct) * 0.3 +
      Math.min(100, timeInRankPct) * 0.2 +
      techniqueMasteryPct * 0.3 +
      (kataCompositeScore / 10) * 100 * 0.2
    ).toFixed(1)
  );

  let examEligibilityStatus: GradeProgressionResult['examEligibilityStatus'] = 'HABILITADO_EXAMEN';
  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = 'Cumple asistencia mínima, tiempo en grado y repertorio técnico para mesa examinadora.';

  if (attendancePct < 75 || techniqueMasteryPct < 70 || kataCompositeScore < 6.0) {
    examEligibilityStatus = 'PENDIENTE_REQUISITOS';
    severity = 'alert';
    recommendation = 'Completar asistencia mínima, técnicas obligatorias o refuerzo de forma/kata antes de rendir examen.';
  } else if (attendancePct < 100 || timeInRankPct < 100 || techniqueMasteryPct < 85) {
    examEligibilityStatus = 'EN_PREPARACION';
    severity = 'warning';
    recommendation = 'En preparación activa: restan clases o pulido de repertorio previo a la fecha de mesa examinadora.';
  }

  return {
    attendancePct,
    timeInRankPct,
    techniqueMasteryPct,
    kataCompositeScore,
    overallReadinessPct,
    examEligibilityStatus,
    severity,
    recommendation,
  };
}

// 2. Combate controlado, emparejamiento seguro, protecciones y restricción profesional (15.3, 15.8)
export interface ControlledSparringInput {
  practitionerWeightKg?: number;
  partnerWeightKg?: number;
  experienceGapLevels?: number;
  declaredSparringIntensity?: number;
  protectiveGearVerified?: boolean;
  surfaceSafeVerified?: boolean;
  isMinor?: boolean;
  guardianConsentVerified?: boolean;
  contactAuthorizedVerified?: boolean;
  clinicalRestrictionActive?: boolean;
}

export interface ControlledSparringResult {
  weightDifferenceKg: number;
  weightDifferencePct: number;
  pairingStatus: 'APTO_EMPAREJAMIENTO' | 'PRECAUCION_BRECHA' | 'BLOQUEADO_SEGURIDAD';
  allowedContactCeiling: 'SIN_CONTACTO' | 'CONTACTO_MARCADO' | 'SPARRING_CONTROLADO';
  safetyAlerts: string[];
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateControlledSparringAndPairingPure(
  input: ControlledSparringInput
): ControlledSparringResult {
  const wA = Math.max(15, Number(input.practitionerWeightKg ?? 68));
  const wB = Math.max(15, Number(input.partnerWeightKg ?? 71));
  const expGap = Math.max(0, Number(input.experienceGapLevels ?? 1));
  const intensity = Math.min(10, Math.max(1, Number(input.declaredSparringIntensity ?? 5)));
  const gearOk = input.protectiveGearVerified !== false;
  const surfaceOk = input.surfaceSafeVerified !== false;
  const isMinor = Boolean(input.isMinor);
  const guardianConsent = Boolean(input.guardianConsentVerified);
  const contactAuth = input.contactAuthorizedVerified !== false;
  const restricted = Boolean(input.clinicalRestrictionActive);

  const weightDifferenceKg = Number(Math.abs(wA - wB).toFixed(1));
  const weightDifferencePct = Number(((weightDifferenceKg / Math.min(wA, wB)) * 100).toFixed(1));

  const safetyAlerts: string[] = [];
  if (restricted) safetyAlerts.push('Restricción temporal de contacto activa indicada por profesional.');
  if (!gearOk) safetyAlerts.push('Falta verificación de protecciones obligatorias.');
  if (!surfaceOk) safetyAlerts.push('Área de tatami o ring pendiente de validación segura.');
  if (isMinor && (!guardianConsent || !contactAuth)) {
    safetyAlerts.push('Menor sin consentimiento legal o sin autorización de contacto físico.');
  }
  if (weightDifferencePct > 20) {
    safetyAlerts.push(`Brecha de peso elevada (${weightDifferencePct}% / ${weightDifferenceKg} kg).`);
  }
  if (expGap > 2) {
    safetyAlerts.push(`Diferencia de experiencia de ${expGap} grados entre compañeros.`);
  }
  if (intensity >= 8 && isMinor) {
    safetyAlerts.push('Intensidad de sparring declarada >=8 no recomendada en categorías menores.');
  }

  let pairingStatus: ControlledSparringResult['pairingStatus'] = 'APTO_EMPAREJAMIENTO';
  let allowedContactCeiling: ControlledSparringResult['allowedContactCeiling'] = 'SPARRING_CONTROLADO';
  let severity: 'ok' | 'warning' | 'alert' = 'ok';

  if (restricted || !gearOk || !surfaceOk || (isMinor && (!guardianConsent || !contactAuth))) {
    pairingStatus = 'BLOQUEADO_SEGURIDAD';
    allowedContactCeiling = 'SIN_CONTACTO';
    severity = 'alert';
  } else if (weightDifferencePct > 15 || expGap > 2 || (intensity >= 8 && isMinor)) {
    pairingStatus = 'PRECAUCION_BRECHA';
    allowedContactCeiling = 'CONTACTO_MARCADO';
    severity = 'warning';
  }

  const recommendation =
    pairingStatus === 'BLOQUEADO_SEGURIDAD'
      ? 'Bloquear sparring con oposición: solo técnica sin contacto hasta levantar restricciones y verificar protecciones/consentimiento.'
      : pairingStatus === 'PRECAUCION_BRECHA'
      ? 'Limitar a trabajo técnico marcado o paos, o reasignar pareja dentro de +/-12% de peso.'
      : 'Emparejamiento apto para combate técnico controlado bajo supervisión del instructor.';

  return {
    weightDifferenceKg,
    weightDifferencePct,
    pairingStatus,
    allowedContactCeiling,
    safetyAlerts,
    severity,
    recommendation,
  };
}

// 3. Preparación física específica por asaltos, velocidad y recuperación (15.4)
export interface CombatConditioningInput {
  roundsTarget?: number;
  roundDurationSec?: number;
  restDurationSec?: number;
  sessionDurationMin?: number;
  sessionRpe1to10?: number;
  firstRoundActions?: number;
  lastRoundActions?: number;
  hrPeakBpm?: number;
  hrAfter60sBpm?: number;
  strikesIn10Sec?: number;
}

export interface CombatConditioningResult {
  totalWorkSec: number;
  totalRestSec: number;
  workToRestRatio: string;
  sessionLoadAU: number;
  roundDropoffPct: number;
  hrRecovery60sBpm: number;
  strikesPerMinuteRate: number;
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateCombatConditioningAndLoadPure(
  input: CombatConditioningInput
): CombatConditioningResult {
  const rounds = Math.max(1, Number(input.roundsTarget ?? 4));
  const roundSec = Math.max(15, Number(input.roundDurationSec ?? 180));
  const restSec = Math.max(10, Number(input.restDurationSec ?? 60));
  const durationMin = Math.max(10, Number(input.sessionDurationMin ?? 60));
  const rpe = Math.min(10, Math.max(1, Number(input.sessionRpe1to10 ?? 6)));
  const firstR = Math.max(1, Number(input.firstRoundActions ?? 45));
  const lastR = Math.max(0, Number(input.lastRoundActions ?? 39));
  const hrPeak = Math.max(60, Number(input.hrPeakBpm ?? 176));
  const hr60 = Math.max(40, Number(input.hrAfter60sBpm ?? 142));
  const strikes10 = Math.max(0, Number(input.strikesIn10Sec ?? 32));

  const totalWorkSec = rounds * roundSec;
  const totalRestSec = Math.max(0, (rounds - 1) * restSec);
  const ratioVal = Number((roundSec / restSec).toFixed(1));
  const workToRestRatio = `${ratioVal}:1`;
  const sessionLoadAU = Math.round(durationMin * rpe);
  const roundDropoffPct = Number(Math.max(0, ((firstR - lastR) / firstR) * 100).toFixed(1));
  const hrRecovery60sBpm = Math.max(0, Math.round(hrPeak - hr60));
  const strikesPerMinuteRate = Math.round(strikes10 * 6);

  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = 'Bloque específico equilibrado con buena retención de volumen técnico y recuperación entre asaltos.';

  if (sessionLoadAU > 650 || hrRecovery60sBpm < 15 || roundDropoffPct > 30) {
    severity = 'alert';
    recommendation = 'Fatiga metabólica elevada o recuperación <15 bpm/min: reducir intensidad de sparring o ampliar pausas entre rounds.';
  } else if (sessionLoadAU > 500 || hrRecovery60sBpm < 24 || roundDropoffPct > 18) {
    severity = 'warning';
    recommendation = 'Caída moderada entre asaltos: priorizar series fraccionadas técnicas en próximo microciclo.';
  }

  return {
    totalWorkSec,
    totalRestSec,
    workToRestRatio,
    sessionLoadAU,
    roundDropoffPct,
    hrRecovery60sBpm,
    strikesPerMinuteRate,
    severity,
    recommendation,
  };
}

// 4. Competencias, división de peso, documentación y actas de combate (15.5)
export interface TournamentWeighInInput {
  divisionLimitKg?: number;
  currentWeightKg?: number;
  medicalAptitudeVerified?: boolean;
  insuranceActiveVerified?: boolean;
  isMinor?: boolean;
  guardianConsentVerified?: boolean;
  winsCount?: number;
  boutsCount?: number;
  pointsFor?: number;
  pointsAgainst?: number;
  warningsCount?: number;
}

export interface TournamentWeighInResult {
  weightMarginKg: number;
  withinWeightLimit: boolean;
  documentationCleared: boolean;
  winRatePct: number;
  netPointsDiff: number;
  sanctionRiskLevel: 'BAJO' | 'MEDIO' | 'ALTO';
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateTournamentWeighInAndMatchPure(
  input: TournamentWeighInInput
): TournamentWeighInResult {
  const limitKg = Math.max(20, Number(input.divisionLimitKg ?? 70.3));
  const currentKg = Math.max(20, Number(input.currentWeightKg ?? 69.2));
  const medOk = input.medicalAptitudeVerified !== false;
  const insOk = input.insuranceActiveVerified !== false;
  const minorOk = !input.isMinor || Boolean(input.guardianConsentVerified);
  const wins = Math.max(0, Number(input.winsCount ?? 4));
  const bouts = Math.max(1, Number(input.boutsCount ?? 5));
  const ptsFor = Math.max(0, Number(input.pointsFor ?? 12));
  const ptsAgainst = Math.max(0, Number(input.pointsAgainst ?? 6));
  const warnings = Math.max(0, Number(input.warningsCount ?? 0));

  const weightMarginKg = Number((limitKg - currentKg).toFixed(2));
  const withinWeightLimit = weightMarginKg >= 0;
  const documentationCleared = medOk && insOk && minorOk;
  const winRatePct = Number(Math.min(100, (wins / bouts) * 100).toFixed(1));
  const netPointsDiff = ptsFor - ptsAgainst;
  const sanctionRiskLevel: TournamentWeighInResult['sanctionRiskLevel'] =
    warnings >= 3 ? 'ALTO' : warnings >= 1 ? 'MEDIO' : 'BAJO';

  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = 'En peso oficial, documentación vigente y habilitación confirmada para inscripción.';

  if (!documentationCleared || !withinWeightLimit) {
    severity = 'alert';
    recommendation = !documentationCleared
      ? 'Bloquear inscripción competitiva hasta completar apto físico vigente, seguro y consentimiento tutorial.'
      : `Excede tope de categoría por ${Math.abs(weightMarginKg).toFixed(2)} kg: reubicar división oficial sin recortes extremos.`;
  } else if (weightMarginKg < 0.8 || sanctionRiskLevel === 'ALTO') {
    severity = 'warning';
    recommendation =
      weightMarginKg < 0.8
        ? 'Margen estrecho de báscula (<0.8 kg): monitorear pesaje oficial sin deshidratación riesgosa.'
        : 'Revisar infracciones reglamentarias repetidas antes de próxima llave.';
  }

  return {
    weightMarginKg,
    withinWeightLimit,
    documentationCleared,
    winRatePct,
    netPointsDiff,
    sanctionRiskLevel,
    severity,
    recommendation,
  };
}

// 5. Gestión del dojo, capacidad de tatami y formación de instructores (15.7, 15.9, 15.10)
export interface DojoOpsPathwayInput {
  tatamiAreaSqm?: number;
  assignedPractitioners?: number;
  instructorsAssignedCount?: number;
  sanitizationVerified?: boolean;
  loggedSupervisedHours?: number;
  requiredSupervisedHours?: number;
  firstAidExpiryDate?: string;
  referenceDateISO?: string;
}

export interface DojoOpsPathwayResult {
  sqmPerPractitioner: number;
  practitionersPerInstructor: number;
  tatamiDensityStatus: 'OPTIMA' | 'AJUSTADA' | 'SOBRECUPO';
  instructorHoursPct: number;
  firstAidExpired: boolean;
  severity: 'ok' | 'warning' | 'alert';
  recommendation: string;
}

export function evaluateDojoOpsAndInstructorPathwayPure(
  input: DojoOpsPathwayInput
): DojoOpsPathwayResult {
  const sqm = Math.max(10, Number(input.tatamiAreaSqm ?? 80));
  const students = Math.max(1, Number(input.assignedPractitioners ?? 16));
  const instructors = Math.max(1, Number(input.instructorsAssignedCount ?? 2));
  const sanitized = input.sanitizationVerified !== false;
  const loggedHrs = Math.max(0, Number(input.loggedSupervisedHours ?? 36));
  const reqHrs = Math.max(1, Number(input.requiredSupervisedHours ?? 50));
  const refTime = new Date(input.referenceDateISO || '2026-12-13').getTime();

  const sqmPerPractitioner = Number((sqm / students).toFixed(2));
  const practitionersPerInstructor = Number((students / instructors).toFixed(1));
  const tatamiDensityStatus: DojoOpsPathwayResult['tatamiDensityStatus'] =
    sqmPerPractitioner < 3.0 ? 'SOBRECUPO' : sqmPerPractitioner < 4.0 ? 'AJUSTADA' : 'OPTIMA';
  const instructorHoursPct = Number(Math.min(100, (loggedHrs / reqHrs) * 100).toFixed(1));

  let firstAidExpired = false;
  if (input.firstAidExpiryDate) {
    const expTime = new Date(input.firstAidExpiryDate).getTime();
    if (!Number.isNaN(expTime) && expTime < refTime) firstAidExpired = true;
  }

  let severity: 'ok' | 'warning' | 'alert' = 'ok';
  let recommendation = 'Espacio seguro en tatami, higiene al día y formación docente en regla.';

  if (!sanitized || tatamiDensityStatus === 'SOBRECUPO' || firstAidExpired || practitionersPerInstructor > 16) {
    severity = 'alert';
    recommendation = !sanitized
      ? 'Completar sanitización de tatami antes de habilitar el siguiente turno.'
      : firstAidExpired
      ? 'Primeros auxilios / RCP del staff vencido: programar reválida inmediata antes de revalidación anual.'
      : 'Densidad excesiva (<3.0 m²/alumno) o ratio >16:1: desdoblar grupo o sumar instructor asistente.';
  } else if (tatamiDensityStatus === 'AJUSTADA' || instructorHoursPct < 100) {
    severity = 'warning';
    recommendation =
      tatamiDensityStatus === 'AJUSTADA'
        ? 'Tatami ajustado (3-4 m²/alumno): evitar proyecciones simultáneas en todo el grupo.'
        : `Formación de instructor al ${instructorHoursPct}%: continuar horas supervisadas por maestro titular.`;
  }

  return {
    sqmPerPractitioner,
    practitionersPerInstructor,
    tatamiDensityStatus,
    instructorHoursPct,
    firstAidExpired,
    severity,
    recommendation,
  };
}

export function computeStage15DerivedMetricsPure(
  draft: Partial<Stage15Record>,
  cap?: Ax15CapabilityProfile
): Stage15DerivedMetrics {
  const capability = cap ?? (draft.ax15Code ? getStage15Capability(draft.ax15Code) : undefined);
  const payload = draft.payload ?? {};
  const kind = capability?.calculatorKind ?? 'grade_progression_attendance';

  switch (kind) {
    case 'controlled_sparring_pairing': {
      const res = evaluateControlledSparringAndPairingPure({
        practitionerWeightKg: payload.practitionerWeightKg !== undefined ? Number(payload.practitionerWeightKg) : undefined,
        partnerWeightKg: payload.partnerWeightKg !== undefined ? Number(payload.partnerWeightKg) : undefined,
        experienceGapLevels: payload.experienceGapLevels !== undefined ? Number(payload.experienceGapLevels) : undefined,
        declaredSparringIntensity:
          payload.declaredSparringIntensity !== undefined ? Number(payload.declaredSparringIntensity) : undefined,
        protectiveGearVerified: payload.protectiveGearVerified !== false,
        surfaceSafeVerified: payload.surfaceSafeVerified !== false,
        isMinor: Boolean(draft.isMinor),
        guardianConsentVerified: Boolean(draft.guardianConsentVerified),
        contactAuthorizedVerified: draft.contactAuthorizedVerified !== false,
        clinicalRestrictionActive: Boolean(draft.clinicalRestrictionActive || payload.contactRestrictionActive),
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.pairingStatus} · ${res.allowedContactCeiling} (${res.weightDifferenceKg} kg dif.)`,
        computedValues: {
          estadoEmparejamiento: res.pairingStatus,
          techoContacto: res.allowedContactCeiling,
          diferenciaPesoKg: res.weightDifferenceKg,
          diferenciaPesoPct: res.weightDifferencePct,
          alertasSeguridad: res.safetyAlerts.length,
        },
        disclaimer: STAGE15_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'combat_conditioning_load': {
      const res = evaluateCombatConditioningAndLoadPure({
        roundsTarget: payload.roundsTarget !== undefined ? Number(payload.roundsTarget) : undefined,
        roundDurationSec: payload.roundDurationSec !== undefined ? Number(payload.roundDurationSec) : undefined,
        restDurationSec: payload.restDurationSec !== undefined ? Number(payload.restDurationSec) : undefined,
        sessionDurationMin: payload.sessionDurationMin !== undefined ? Number(payload.sessionDurationMin) : undefined,
        sessionRpe1to10: payload.sessionRpe1to10 !== undefined ? Number(payload.sessionRpe1to10) : undefined,
        firstRoundActions: payload.firstRoundActions !== undefined ? Number(payload.firstRoundActions) : undefined,
        lastRoundActions: payload.lastRoundActions !== undefined ? Number(payload.lastRoundActions) : undefined,
        hrPeakBpm: payload.hrPeakBpm !== undefined ? Number(payload.hrPeakBpm) : undefined,
        hrAfter60sBpm: payload.hrAfter60sBpm !== undefined ? Number(payload.hrAfter60sBpm) : undefined,
        strikesIn10Sec: payload.strikesIn10Sec !== undefined ? Number(payload.strikesIn10Sec) : undefined,
      });
      return {
        severity: res.severity,
        summaryLabel: `Carga sRPE ${res.sessionLoadAU} UA · Relación ${res.workToRestRatio} · Recup ${res.hrRecovery60sBpm} bpm`,
        computedValues: {
          cargaSesionUA: res.sessionLoadAU,
          relacionTrabajoPausa: res.workToRestRatio,
          caidaRoundsPct: res.roundDropoffPct,
          recuperacion60sBpm: res.hrRecovery60sBpm,
          cadenciaGolpeoMin: res.strikesPerMinuteRate,
        },
        disclaimer: STAGE15_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'tournament_weighin_match': {
      const res = evaluateTournamentWeighInAndMatchPure({
        divisionLimitKg: payload.divisionLimitKg !== undefined ? Number(payload.divisionLimitKg) : undefined,
        currentWeightKg: payload.currentWeightKg !== undefined ? Number(payload.currentWeightKg) : undefined,
        medicalAptitudeVerified: payload.medicalAptitudeVerified !== false,
        insuranceActiveVerified: payload.insuranceActiveVerified !== false,
        isMinor: Boolean(draft.isMinor),
        guardianConsentVerified: !draft.isMinor || Boolean(draft.guardianConsentVerified),
        pointsFor: payload.pointsFor !== undefined ? Number(payload.pointsFor) : undefined,
        pointsAgainst: payload.pointsAgainst !== undefined ? Number(payload.pointsAgainst) : undefined,
        warningsCount: payload.warningsCount !== undefined ? Number(payload.warningsCount) : undefined,
      });
      return {
        severity: res.severity,
        summaryLabel: `Margen peso ${res.weightMarginKg} kg · Docs ${res.documentationCleared ? 'OK' : 'Pendiente'} · Riesgo sanción ${res.sanctionRiskLevel}`,
        computedValues: {
          margenPesoKg: res.weightMarginKg,
          enPesoOficial: res.withinWeightLimit,
          documentacionOk: res.documentationCleared,
          winRatePct: res.winRatePct,
          diferenciaPuntos: res.netPointsDiff,
        },
        disclaimer: STAGE15_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'dojo_ops_instructor_pathway': {
      const res = evaluateDojoOpsAndInstructorPathwayPure({
        tatamiAreaSqm: payload.tatamiAreaSqm !== undefined ? Number(payload.tatamiAreaSqm) : undefined,
        assignedPractitioners:
          payload.assignedPractitioners !== undefined ? Number(payload.assignedPractitioners) : undefined,
        instructorsAssignedCount:
          payload.instructorsAssignedCount !== undefined ? Number(payload.instructorsAssignedCount) : undefined,
        sanitizationVerified: payload.sanitizationVerified !== false,
        loggedSupervisedHours:
          payload.loggedSupervisedHours !== undefined ? Number(payload.loggedSupervisedHours) : undefined,
        requiredSupervisedHours:
          payload.requiredSupervisedHours !== undefined ? Number(payload.requiredSupervisedHours) : undefined,
        firstAidExpiryDate: typeof payload.firstAidExpiryDate === 'string' ? payload.firstAidExpiryDate : undefined,
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.sqmPerPractitioner} m²/alumno (${res.tatamiDensityStatus}) · Formación ${res.instructorHoursPct}%`,
        computedValues: {
          m2PorAlumno: res.sqmPerPractitioner,
          ratioInstructor: res.practitionersPerInstructor,
          densidadTatami: res.tatamiDensityStatus,
          avanceFormacionPct: res.instructorHoursPct,
          rcpVencido: res.firstAidExpired,
        },
        disclaimer: STAGE15_LOCAL_ANALYTICS_NOTICE,
      };
    }

    case 'grade_progression_attendance':
    default: {
      const res = evaluateGradeProgressionAndAttendancePure({
        attendedClassesCount:
          payload.attendedClassesCount !== undefined ? Number(payload.attendedClassesCount) : undefined,
        requiredMinClasses: payload.requiredMinClasses !== undefined ? Number(payload.requiredMinClasses) : undefined,
        monthsInCurrentBelt:
          payload.monthsInCurrentBelt !== undefined ? Number(payload.monthsInCurrentBelt) : undefined,
        requiredMonthsInRank:
          payload.requiredMonthsInRank !== undefined ? Number(payload.requiredMonthsInRank) : undefined,
        masteredTechniquesCount:
          payload.masteredTechniquesCount !== undefined ? Number(payload.masteredTechniquesCount) : undefined,
        requiredTechniquesCount:
          payload.requiredTechniquesCount !== undefined ? Number(payload.requiredTechniquesCount) : undefined,
        kataTechnicalScore: payload.kataTechnicalScore !== undefined ? Number(payload.kataTechnicalScore) : undefined,
        rhythmPresentationScore:
          payload.rhythmPresentationScore !== undefined ? Number(payload.rhythmPresentationScore) : undefined,
      });
      return {
        severity: res.severity,
        summaryLabel: `${res.examEligibilityStatus} · Preparación ${res.overallReadinessPct}% · Kata ${res.kataCompositeScore}/10`,
        computedValues: {
          estadoExamen: res.examEligibilityStatus,
          asistenciaPct: res.attendancePct,
          dominioTecnicoPct: res.techniqueMasteryPct,
          notaKata: res.kataCompositeScore,
          preparacionGlobalPct: res.overallReadinessPct,
        },
        disclaimer: STAGE15_LOCAL_ANALYTICS_NOTICE,
      };
    }
  }
}

export function transitionStage15WorkflowPure(
  record: Stage15Record,
  nextStatus: string,
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage15Record; error?: string } {
  if (record.isLocked) {
    return {
      ok: false,
      error: 'El registro está cerrado y bloqueado. Use una enmienda aditiva (correction) sin borrar el original.',
    };
  }
  const cap = getStage15Capability(record.ax15Code);
  const validStates = cap?.workflowStates ?? ['Borrador', 'Activo', 'Validado', 'Cerrado'];
  if (!validStates.includes(nextStatus)) {
    return { ok: false, error: `Estado "${nextStatus}" no válido para ${record.ax15Code}.` };
  }
  const nowISO = new Date().toISOString();
  const updated: Stage15Record = {
    ...record,
    status: nextStatus,
    directionApproved: nextStatus === 'Validado' || nextStatus === 'Cerrado' ? true : record.directionApproved,
    approvedByName: nextStatus === 'Validado' ? actor.name : record.approvedByName,
    versionNumber: record.versionNumber + 1,
    updatedAtISO: nowISO,
    history: [
      ...record.history,
      {
        id: `hist15_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

export function closeAndLockStage15RecordPure(
  record: Stage15Record,
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage15Record; error?: string } {
  if (!isLeadershipStage15Pure(actor.role) && actor.role !== 'Director Técnico (DT)') {
    return { ok: false, error: 'Solo Dirección de Dojo o Coordinación de Combate puede cerrar y bloquear definitivamente.' };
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
          id: `hist15_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

export function appendStage15CorrectionPure(
  record: Stage15Record,
  input: { reason: string; correctionText: string },
  actor: { uid: string; name: string; role: string }
): { ok: boolean; record?: Stage15Record; error?: string } {
  if (!input.reason.trim() || !input.correctionText.trim()) {
    return { ok: false, error: 'Debe completar el motivo y el texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE15.test(input.correctionText)) {
    return { ok: false, error: 'Enmienda bloqueada: no ingrese diagnósticos o prescripciones clínicas automáticas.' };
  }
  const nowISO = new Date().toISOString();
  const corr: Stage15CorrectionEntry = {
    id: `corr15_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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
          id: `hist15_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

export function appendStage15AccessLogPure(
  record: Stage15Record,
  viewer: Stage15ViewerContext,
  action: string
): Stage15Record {
  const entry: Stage15AccessLogEntry = {
    id: `acc15_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

export interface Stage15BatchRowInput {
  ax15Code: string;
  sedeName: string;
  tatamiZone: string;
  disciplineOrService: string;
  responsibleName: string;
  participantName?: string;
  beltOrGroup?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  contactAuthorizedVerified?: boolean;
  payload?: Record<string, unknown>;
}

export interface Stage15BatchPreviewItem {
  rowNumber: number;
  ax15Code: string;
  title: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  fingerprint: string;
  duplicateOfExisting: boolean;
}

export interface Stage15BatchPreviewResult {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  items: Stage15BatchPreviewItem[];
}

export function buildStage15BatchFingerprint(institutionId: string, row: Stage15BatchRowInput): string {
  return [
    String(institutionId ?? '').trim().toLowerCase(),
    String(row.ax15Code ?? '').trim().toUpperCase(),
    String(row.tatamiZone ?? '').trim().toLowerCase(),
    String(row.participantName || row.beltOrGroup || row.disciplineOrService || '').trim().toLowerCase(),
  ].join('|');
}

export function buildStage15BatchPreviewPure(
  institutionId: string,
  rows: Stage15BatchRowInput[],
  existingRecords: Stage15Record[]
): Stage15BatchPreviewResult {
  const existingKeys = new Set(
    existingRecords
      .filter((r) => r.institutionId === institutionId)
      .map((r) =>
        [
          r.institutionId.trim().toLowerCase(),
          r.ax15Code.trim().toUpperCase(),
          r.tatamiZone.trim().toLowerCase(),
          (r.participantName || r.beltOrGroup || r.disciplineOrService).trim().toLowerCase(),
        ].join('|')
      )
  );
  const seenBatch = new Set<string>();

  const items: Stage15BatchPreviewItem[] = rows.map((row, idx) => {
    const cap = getStage15Capability(row.ax15Code);
    const validation = validateStage15DraftPure(
      {
        institutionId,
        ax15Code: row.ax15Code,
        sedeName: row.sedeName,
        tatamiZone: row.tatamiZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        participantName: row.participantName,
        beltOrGroup: row.beltOrGroup,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        contactAuthorizedVerified: row.contactAuthorizedVerified,
        payload: row.payload ?? {},
      },
      cap
    );
    const fingerprint = buildStage15BatchFingerprint(institutionId, row);
    const duplicate = existingKeys.has(fingerprint) || seenBatch.has(fingerprint);
    seenBatch.add(fingerprint);

    return {
      rowNumber: idx + 1,
      ax15Code: row.ax15Code,
      title: cap?.title ?? 'Código desconocido',
      valid: validation.valid && !duplicate,
      errors: duplicate ? [...validation.errors, 'Duplicado idempotente detectado en la academia/dojo.'] : validation.errors,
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

export function mapStage15RecordToMinimizedExportRowPure(record: Stage15Record) {
  const cap = getStage15Capability(record.ax15Code);
  return {
    codigo: record.ax15Code,
    categoria: record.categoryId,
    capacidad: cap?.title ?? record.ax15Code,
    sede: record.sedeName,
    tatami: record.tatamiZone,
    disciplina: record.disciplineOrService,
    participante: record.participantName || record.beltOrGroup || 'Operativo Dojo',
    dniEnmascarado: record.participantDniMasked || '-',
    estado: record.status,
    nivelProteccion: record.protectionLevel,
    menorConConsentimiento: record.isMinor ? (record.guardianConsentVerified ? 'Si' : 'Pendiente') : 'N/A',
    contactoAutorizado: record.contactAuthorizedVerified ? 'Verificado' : 'N/A',
    resumenCalculo: record.derivedMetrics?.summaryLabel || '-',
    bloqueado: record.isLocked ? 'Cerrado' : 'Editable',
    actualizado: record.updatedAtISO.slice(0, 10),
  };
}

export function computeStage15AnalyticsPure(records: Stage15Record[]) {
  const totalRecords = records.length;
  const lockedCount = records.filter((r) => r.isLocked).length;
  const alertCount = records.filter((r) => r.derivedMetrics?.severity === 'alert').length;
  const warningCount = records.filter((r) => r.derivedMetrics?.severity === 'warning').length;
  const minorRecordsCount = records.filter((r) => r.isMinor).length;
  const minorConsentCompleteCount = records.filter(
    (r) => r.isMinor && r.guardianVerified && r.guardianConsentVerified
  ).length;
  const activeContactRestrictions = records.filter((r) => Boolean(r.clinicalRestrictionActive)).length;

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
    activeContactRestrictions,
    categoryBreakdown: Array.from(byCategoryMap.values()).sort((a, b) => a.categoryId.localeCompare(b.categoryId)),
  };
}

export function buildStage15DevelopmentSeeds(institutionId: string): Stage15Record[] {
  const isSecondaryDojo =
    institutionId.toLowerCase().includes('norte') ||
    institutionId.toLowerCase().includes('combate') ||
    institutionId.toLowerCase().includes('sur');
  const sedeName = isSecondaryDojo ? 'Sede Academia Combate Norte' : 'Dojo Central Dragón';
  const mainTatami = isSecondaryDojo
    ? 'Ring / Área de Combate Controlado'
    : 'Tatami Principal A (80 m² · WKF/BJJ)';
  const nowISO = '2026-12-13T09:30:00.000Z';

  const makeSeed = (
    idSuffix: string,
    ax15Code: string,
    tatamiZone: string,
    disciplineOrService: string,
    responsibleName: string,
    extras: Partial<Stage15Record>,
    payload: Record<string, unknown>
  ): Stage15Record => {
    const cap = getStage15Capability(ax15Code) ?? ATHLONIX_STAGE15_CAPABILITIES[0];
    const base: Stage15Record = {
      id: `ax15_seed_${institutionId}_${idSuffix}`,
      institutionId,
      ax15Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      tatamiZone,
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
          id: `hist15_${idSuffix}`,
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
    base.derivedMetrics = computeStage15DerivedMetricsPure(base, cap);
    return base;
  };

  if (isSecondaryDojo) {
    return [
      makeSeed(
        'norte_022',
        'AX-15-022',
        mainTatami,
        'Kickboxing / Muay Thai',
        'Coord. Combate Lucas Vera',
        {
          participantName: 'Mateo Díaz / Franco Rojas',
          beltOrGroup: 'Ligero Amateur (-70 kg)',
          contactAuthorizedVerified: true,
        },
        {
          practitionerWeightKg: 68.5,
          partnerWeightKg: 70.0,
          experienceGapLevels: 1,
          declaredSparringIntensity: 6,
          protectiveGearVerified: true,
          surfaceSafeVerified: true,
          summaryNotes: 'Emparejamiento controlado a 4 asaltos técnicos con cabezal, bucal y tibiales.',
        }
      ),
      makeSeed(
        'norte_042',
        'AX-15-042',
        mainTatami,
        'Boxeo Olímpico / Amateur',
        'Entr. Diego Sosa',
        {
          participantId: 'comp_norte_01',
          participantName: 'Valentina Cruz',
          participantDniMasked: '***-512',
          status: 'Validado',
        },
        {
          weightDivision: 'Ligero (hasta 70.3 kg)',
          divisionLimitKg: 70.3,
          currentWeightKg: 69.1,
          medicalAptitudeVerified: true,
          insuranceActiveVerified: true,
          summaryNotes: 'Categoría de peso validada en control previo semanal.',
        }
      ),
      makeSeed(
        'norte_027',
        'AX-15-027',
        mainTatami,
        'Artes Marciales Mixtas (MMA)',
        'Lic. Sofía Ponce (Kinesióloga)',
        {
          participantName: 'Ignacio Méndez',
          participantUid: 'athlete_norte_03',
          participantDniMasked: '***-904',
          clinicalRestrictionActive: true,
          externalProfessionalSource: 'Lic. Sofía Ponce (Mat. 4120)',
          restrictionUntilDate: '2026-12-28',
          status: 'Validado',
        },
        {
          contactRestrictionActive: true,
          externalProfessionalSource: 'Lic. Sofía Ponce (Mat. 4120)',
          restrictionUntilDate: '2026-12-28',
          internalSafetyNote: 'Habilitado solo trabajo sin oposición ni impactos hasta nueva constancia.',
          summaryNotes: 'Restricción temporal de contacto físico aplicada por indicación profesional externa.',
        }
      ),
    ];
  }

  return [
    makeSeed(
      'dragon_008',
      'AX-15-008',
      mainTatami,
      'Karate-Do Tradicional / WKF',
      'Sensei Kenji Takahashi (5° Dan)',
      {
        participantId: 'stu_dragon_01',
        participantName: 'Lucía Fernández',
        participantUid: 'athlete_dragon_01',
        participantDniMasked: '***-342',
        beltOrGroup: 'Azul / Violeta',
        status: 'Validado',
      },
      {
        examResult: 'Aprobado — Promovido',
        grantedBeltRank: 'Azul / Violeta',
        examinerPanelNames: 'Sensei Kenji Takahashi, Inst. Paula Gómez',
        attendedClassesCount: 44,
        requiredMinClasses: 40,
        masteredTechniquesCount: 18,
        requiredTechniquesCount: 20,
        kataTechnicalScore: 8.6,
        rhythmPresentationScore: 8.4,
        summaryNotes: 'Ejecución firme de Heian Yondan, desplazamientos limpios y control en kumite marcado.',
      }
    ),
    makeSeed(
      'dragon_010',
      'AX-15-010',
      mainTatami,
      'Karate-Do Tradicional / WKF',
      'Sensei Kenji Takahashi (5° Dan)',
      {
        participantId: 'stu_dragon_01',
        participantName: 'Lucía Fernández',
        participantUid: 'athlete_dragon_01',
        participantDniMasked: '***-342',
        beltOrGroup: 'Azul / Violeta',
        status: 'Cerrado',
        isLocked: true,
        lockedAtISO: nowISO,
        lockedByName: 'Sensei Kenji Takahashi (5° Dan)',
      },
      {
        credentialVerifyCode: 'AX15-DRAGON-2026-0081',
        examActReference: 'ACTA-MESA-DIC-2026',
        currentBeltOrRank: 'Azul / Violeta',
        summaryNotes: 'Credencial interna verificable emitida tras cierre oficial de mesa examinadora.',
      }
    ),
    makeSeed(
      'dragon_064',
      'AX-15-064',
      'Tatami Formativo B (55 m² · Infantil/Iniciación)',
      'Taekwondo WT / ITF',
      'Inst. Martín Álvarez',
      { status: 'Validado' },
      {
        sanitizationVerified: true,
        disinfectantProduct: 'Amonio cuaternario neutro certificado',
        tatamiAreaSqm: 55,
        assignedPractitioners: 12,
        instructorsAssignedCount: 2,
        summaryNotes: 'Desinfección completa entre grupo infantil 17hs y turno adolescentes 18:15hs.',
      }
    ),
    makeSeed(
      'dragon_071',
      'AX-15-071',
      'Tatami Formativo B (55 m² · Infantil/Iniciación)',
      'Judo Olímpico',
      'Safeguarding Paula Gómez',
      {
        participantName: 'Santino Romero (10 años)',
        participantDniMasked: '***-719',
        isMinor: true,
        guardianUid: 'tutor_dragon_01',
        guardianVerified: true,
        guardianConsentVerified: true,
        contactAuthorizedVerified: true,
        status: 'Validado',
      },
      {
        guardianFullName: 'Andrea Romero (Madre)',
        authorizedContactTier: 'Contacto marcado en paos',
        summaryNotes: 'Autorización firmada para práctica infantil de caídas y técnicas marcadas sin impacto pleno.',
      }
    ),
    makeSeed(
      'dragon_082',
      'AX-15-082',
      mainTatami,
      'Jiu-Jitsu Brasileño (BJJ)',
      'Maestro Rodrigo Paz',
      {
        participantName: 'Sempai Camila Ortiz',
        status: 'Activo',
      },
      {
        loggedSupervisedHours: 42,
        requiredSupervisedHours: 50,
        firstAidExpiryDate: '2027-08-30',
        summaryNotes: 'Completó 42 de 50 horas supervisadas en clases de fundamentos e iniciación.',
      }
    ),
  ];
}
