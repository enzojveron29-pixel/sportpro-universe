import {
  ATHLONIX_STAGE20_CAPABILITIES,
  type Ax20CapabilityProfile,
  type Ax20CategoryId,
  STAGE20_AGE_AUTONOMY_TIERS,
  STAGE20_CAMP_ZONES,
  STAGE20_GEODATA_PROTECTION_NOTICE,
  STAGE20_LOCAL_ANALYTICS_NOTICE,
  STAGE20_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE20_WEATHER_CONDITIONS,
  type Stage20PrivacyTier,
  type Stage20ProtectionLevel,
  getStage20Capability,
} from '../data/athlonixStage20Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export {
  STAGE20_AGE_AUTONOMY_TIERS,
  STAGE20_CAMP_ZONES,
  STAGE20_GEODATA_PROTECTION_NOTICE,
  STAGE20_LOCAL_ANALYTICS_NOTICE,
  STAGE20_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE20_WEATHER_CONDITIONS,
};

export interface Stage20HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage20CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage20AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage20DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage20Record {
  id: string;
  institutionId: string;
  ax20Code: string;
  categoryId: Ax20CategoryId;
  sedeName: string;
  campZone: string;
  disciplineOrService: string;
  responsibleName: string;
  turnOrProgram?: string;
  groupName?: string;
  participantId?: string;
  participantName?: string;
  participantUid?: string;
  participantDniMasked?: string;
  guardianUid?: string;
  status: string;
  privacyTier: Stage20PrivacyTier;
  protectionLevel: Stage20ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  outdoorActivityConsentVerified?: boolean;
  pickupAuthorizedVerified?: boolean;
  imageConsentVerified?: boolean;
  travelCommConsentVerified?: boolean;
  declaredSource?: string;
  professionalValidated?: boolean;
  validatedByName?: string;
  sensitiveGeodataBlocked?: boolean;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage20DerivedMetrics;
  versionNumber: number;
  corrections: Stage20CorrectionEntry[];
  accessLogs: Stage20AccessLogEntry[];
  history: Stage20HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage20ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage20AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE20 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|kin[eé]sico|psicol[oó]gico|nutricional|autom[aá]tico)|prescripci[oó]n\s+(m[eé]dica|cl[ií]nica|farmacol[oó]gica|autom[aá]tica)|tratamiento\s+(m[eé]dico|cl[ií]nico|farmacol[oó]gico|patol[oó]gico|autom[aá]tico)|dieta\s+cl[ií]nica(\s+autom[aá]tica)?|receta\s+m[eé]dica|medicaci[oó]n\s+prescripta|f[aá]rmaco\s+recetado|patolog[ií]a\s+diagnosticada)/i;

// Detecta coordenadas GPS exactas (decimales tipo -34.60372, -58.38159, etiquetas lat/lon, o grados/minutos)
export const SENSITIVE_GEODATA_REGEX_STAGE20 =
  /((?:lat(?:itud)?|lon(?:gitud)?|lng|gps|coord(?:enadas)?)\s*[:=]\s*[-+]?\d{1,3}\.\d{3,}|[-+]?(?:[1-8]?\d(?:\.\d{4,}))\s*[,;\s]\s*[-+]?(?:1[0-7]\d|\d{1,2})(?:\.\d{4,})|\d{1,3}°\s*\d{1,2}['′]\s*\d{1,2}(?:\.\d+)?["″]?\s*[NSnsEeWwOo])/i;

const LEADERSHIP_ROLES_STAGE20: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const CAMP_STAFF_ROLES_STAGE20: string[] = [
  ...LEADERSHIP_ROLES_STAGE20,
  'Director Técnico (DT)',
  'Profesor',
  'Entrenador',
  'Preparador Físico',
];

const HEALTH_CLINICAL_ROLES_STAGE20: string[] = [
  ...LEADERSHIP_ROLES_STAGE20,
  'Fisioterapeuta',
  'Nutricionista',
];

const PARTICIPANT_ROLES_STAGE20: string[] = [
  'Atleta/Deportista',
  'Cliente',
  'Alumno',
  'Usuario general',
];

export function isDerivedViewerStage20Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage20Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage20Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-001' ||
    ax02Code === 'AX-02-002' ||
    ax02Code === 'AX-02-003' ||
    ax02Code === 'AX-02-004' ||
    ax02Code === 'AX-02-006' ||
    ax02Code === 'AX-02-007' ||
    ax02Code === 'AX-02-084' ||
    ax02Code === 'AX-02-089' ||
    ax02Code === 'AX-02-090'
  ) {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE20.includes(role);
}

export function isCampCoordinatorOrStaffStage20Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage20Pure(ax02Code)) return false;
  if (
    ax02Code === 'AX-02-078' ||
    ax02Code === 'AX-02-079' ||
    ax02Code === 'AX-02-080' ||
    ax02Code === 'AX-02-081' ||
    ax02Code === 'AX-02-082' ||
    ax02Code === 'AX-02-085' ||
    ax02Code === 'AX-02-086' ||
    ax02Code === 'AX-02-095'
  ) {
    return true;
  }
  return CAMP_STAFF_ROLES_STAGE20.includes(role);
}

export function isHealthClinicalRoleStage20Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage20Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-047' || (ax02Code && ['AX-02-053', 'AX-02-054', 'AX-02-055', 'AX-02-056'].includes(ax02Code))) {
    return false;
  }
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
  return HEALTH_CLINICAL_ROLES_STAGE20.includes(role);
}

export function maskDniStage20Pure(rawDni?: string): string {
  const digits = String(rawDni ?? '').replace(/\D/g, '');
  if (digits.length < 4) return 'DNI-***';
  return `***-${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage20Pure(url?: string): boolean {
  if (!url || !url.trim()) return true;
  return /^https:\/\/[^\s]+$/i.test(url.trim());
}

export function hasSensitiveGeodataStage20Pure(text?: unknown): boolean {
  if (text === undefined || text === null) return false;
  const str = typeof text === 'string' ? text : JSON.stringify(text);
  return SENSITIVE_GEODATA_REGEX_STAGE20.test(str);
}

export function evaluateStage20AccessPure(
  record: Pick<
    Stage20Record,
    'institutionId' | 'ax20Code' | 'privacyTier' | 'protectionLevel' | 'participantUid' | 'guardianUid'
  >,
  viewer: Stage20ViewerContext
): Stage20AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otra colonia, campamento o sede.',
    };
  }

  if (isDerivedViewerStage20Pure(viewer.ax02Code)) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Perfil AX-02-098 bloqueado para acceso operativo directo en colonias y campamentos.',
    };
  }

  const cap = getStage20Capability(record.ax20Code);
  const roleStr = String(viewer.role || '');
  const isOwner = Boolean(record.participantUid && record.participantUid === viewer.uid);
  const isGuardian = Boolean(record.guardianUid && record.guardianUid === viewer.uid);
  const isLeader = isLeadershipStage20Pure(roleStr, viewer.ax02Code);
  const isStaff = isCampCoordinatorOrStaffStage20Pure(roleStr, viewer.ax02Code);
  const isClinical = isHealthClinicalRoleStage20Pure(roleStr, viewer.ax02Code);
  const isSafeguarding = viewer.ax02Code === 'AX-02-090';
  const isFamilyAccount = viewer.ax02Code === 'AX-02-091' || viewer.ax02Code === 'AX-02-092';

  if (record.privacyTier === 'camp_direction_private') {
    if (record.ax20Code === 'AX-20-100' && (isStaff || PARTICIPANT_ROLES_STAGE20.includes(roleStr))) {
      return {
        allowed: true,
        readOnly: !isLeader,
        redactedPrivateFields: !isLeader,
      };
    }
    if (
      !isLeader &&
      !(
        isStaff &&
        ['AX-20-039', 'AX-20-060', 'AX-20-070', 'AX-20-091', 'AX-20-094', 'AX-20-098'].includes(record.ax20Code)
      )
    ) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Registro reservado a Dirección de Colonia/Campamento o Coordinación habilitada.',
      };
    }
    return {
      allowed: true,
      readOnly: !isLeader && !['AX-20-039', 'AX-20-060', 'AX-20-091', 'AX-20-098'].includes(record.ax20Code),
      redactedPrivateFields: !isLeader,
    };
  }

  if (record.privacyTier === 'camp_allergy_health_guarded') {
    if (record.ax20Code === 'AX-20-062' || record.ax20Code === 'AX-20-068') {
      if (!isLeader && !isSafeguarding && roleStr !== 'Director Técnico (DT)' && !isGuardian && !isOwner) {
        return {
          allowed: false,
          readOnly: true,
          redactedPrivateFields: true,
          reason: `Registro reservado (${record.ax20Code}) restringido a Dirección, Protección de Menores, Coordinación o Tutor titular.`,
        };
      }
      return {
        allowed: true,
        readOnly: !(isLeader || isSafeguarding || roleStr === 'Director Técnico (DT)' || (record.ax20Code === 'AX-20-068' && isGuardian)),
        redactedPrivateFields: !isLeader && !isSafeguarding && !isGuardian && !isOwner,
      };
    }
    if (!isLeader && !isClinical && !isStaff && !isOwner && !isGuardian) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Información de alergias/incidentes/alimentación reservada a Salud, Staff responsable, titular o tutor legal.',
      };
    }
    return {
      allowed: true,
      readOnly: isOwner || isGuardian || (isStaff && !isClinical && !isLeader && record.ax20Code === 'AX-20-050'),
      redactedPrivateFields: !isLeader && !isClinical && !isOwner && !isGuardian,
    };
  }

  if (record.privacyTier === 'family_minor_safeguarding') {
    if (isLeader || isStaff || isClinical || isSafeguarding) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if ((isOwner || isGuardian || isFamilyAccount || roleStr === 'Usuario general') && (isOwner || isGuardian || !record.participantUid)) {
      return {
        allowed: true,
        readOnly: !['AX-20-001', 'AX-20-003', 'AX-20-004', 'AX-20-026', 'AX-20-067', 'AX-20-088'].includes(record.ax20Code),
        redactedPrivateFields: false,
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Salvaguarda de menor restringida a tutor legal verificado, staff de grupo o Dirección.',
    };
  }

  if (record.privacyTier === 'camp_route_safety' || record.privacyTier === 'camp_group_ops' || record.privacyTier === 'camp_equipment_ops' || record.privacyTier === 'camp_lodging_ops') {
    if (isLeader || isStaff || isClinical || isSafeguarding) {
      return { allowed: true, readOnly: false, redactedPrivateFields: false };
    }
    if (record.ax20Code === 'AX-20-031' || record.ax20Code === 'AX-20-085') {
      return { allowed: true, readOnly: record.ax20Code !== 'AX-20-085', redactedPrivateFields: true };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Registro operativo de grupo, ruta, equipo o alojamiento reservado a responsables habilitados.',
    };
  }

  // camp_participant_shared
  const canWriteShared = Boolean(cap && canWriteStage20RecordPure(cap, { role: roleStr, ax02Code: viewer.ax02Code }));
  return {
    allowed: true,
    readOnly: !canWriteShared,
    redactedPrivateFields: false,
  };
}

export function sanitizeStage20RecordForViewerPure(
  record: Stage20Record,
  viewer: Stage20ViewerContext
): Stage20Record | null {
  const decision = evaluateStage20AccessPure(record, viewer);
  if (!decision.allowed) return null;

  const basePayload = { ...(record.payload || {}) };
  if (record.ax20Code === 'AX-20-072') {
    basePayload.sensitiveGeodataNotice = STAGE20_GEODATA_PROTECTION_NOTICE;
    delete basePayload.gpsCoordinates;
    delete basePayload.latitude;
    delete basePayload.longitude;
  }

  if (!decision.redactedPrivateFields) {
    return {
      ...record,
      payload: basePayload,
    };
  }

  const cleanPayload = { ...basePayload };
  delete cleanPayload.declaredAllergies;
  delete cleanPayload.guardianPhone;
  delete cleanPayload.emergencyContact2;
  delete cleanPayload.costTotalARS;
  return {
    ...record,
    participantDniMasked: record.participantDniMasked ? '***-***' : undefined,
    payload: cleanPayload,
  };
}

export function canWriteStage20RecordPure(
  cap: Ax20CapabilityProfile,
  actor: { role: SportProRole | string; ax02Code?: string }
): boolean {
  if (isDerivedViewerStage20Pure(actor.ax02Code)) return false;
  if (isLeadershipStage20Pure(String(actor.role), actor.ax02Code)) return true;
  if (actor.ax02Code === 'AX-02-078' || actor.ax02Code === 'AX-02-079' || actor.ax02Code === 'AX-02-080') {
    if (cap.writeRoles.includes(actor.role as SportProRole)) return true;
    return cap.writeRoles.some((r) => r === 'Profesor' || r === 'Entrenador' || r === 'Preparador Físico');
  }
  if (actor.ax02Code === 'AX-02-090') {
    return cap.privacyTier === 'family_minor_safeguarding' || cap.code === 'AX-20-062' || cap.code === 'AX-20-068';
  }
  if (actor.ax02Code === 'AX-02-091' || actor.ax02Code === 'AX-02-092') {
    return cap.writeRoles.includes('Usuario general');
  }
  return cap.writeRoles.includes(actor.role as SportProRole);
}

// ============================================================================
// 5 CALCULADORAS DETERMINÍSTICAS LOCALES (0 IA PAGA)
// ============================================================================
export interface Stage20GroupRatioResult {
  ratioActual: number;
  maxAllowedRatio: number;
  recommendedTierRatio: number;
  exceedsRatio: boolean;
  readinessPct: number;
  severity: 'ok' | 'warning' | 'alert';
  alertReasons: string[];
  recommendation: string;
}

export function evaluateGroupRatioAndPickupSafetyPure(input: {
  ageTier?: string;
  participantsCount?: number;
  leadersCount?: number;
  maxRatioLimit?: number;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  outdoorActivityConsentVerified?: boolean;
  pickupAuthorizedVerified?: boolean;
}): Stage20GroupRatioResult {
  const participants = Math.max(1, Number(input.participantsCount || 12));
  const leaders = Math.max(1, Number(input.leadersCount || 2));
  const tier = String(input.ageTier || '');
  const recommendedTierRatio = tier.includes('Inicial')
    ? 6
    : tier.includes('Infantil A')
      ? 8
      : tier.includes('Infantil B')
        ? 10
        : 12;
  const maxAllowedRatio = Math.max(2, Number(input.maxRatioLimit || recommendedTierRatio));
  const ratioActual = Math.round((participants / leaders) * 10) / 10;
  const exceedsRatio = ratioActual > maxAllowedRatio;

  const checks: boolean[] = [!exceedsRatio];
  const alertReasons: string[] = [];
  if (exceedsRatio) {
    alertReasons.push(
      `Relación ${ratioActual}:1 supera el máximo configurado (${maxAllowedRatio}:1). Incorporar responsable adicional antes de habilitar actividad/salida.`
    );
  }
  if (ratioActual > recommendedTierRatio && !exceedsRatio) {
    alertReasons.push(
      `Ratio ${ratioActual}:1 por encima de la pauta orientativa etaria (${recommendedTierRatio}:1).`
    );
  }
  if (input.isMinor) {
    checks.push(Boolean(input.guardianVerified && input.guardianConsentVerified));
    if (!input.guardianVerified || !input.guardianConsentVerified) {
      alertReasons.push('Menor sin adulto responsable o consentimiento general verificado.');
    }
    if (input.outdoorActivityConsentVerified !== undefined) {
      checks.push(Boolean(input.outdoorActivityConsentVerified));
      if (!input.outdoorActivityConsentVerified) {
        alertReasons.push('Falta autorización firmada para actividad exterior.');
      }
    }
    if (input.pickupAuthorizedVerified !== undefined) {
      checks.push(Boolean(input.pickupAuthorizedVerified));
      if (!input.pickupAuthorizedVerified) {
        alertReasons.push('Retiro bloqueado hasta validar persona autorizada en lista segura.');
      }
    }
  }

  const passed = checks.filter(Boolean).length;
  const readinessPct = Math.round((passed / Math.max(1, checks.length)) * 100);
  const severity: 'ok' | 'warning' | 'alert' =
    exceedsRatio || (input.isMinor && (!input.guardianVerified || !input.guardianConsentVerified || input.pickupAuthorizedVerified === false))
      ? 'alert'
      : alertReasons.length > 0
        ? 'warning'
        : 'ok';

  return {
    ratioActual,
    maxAllowedRatio,
    recommendedTierRatio,
    exceedsRatio,
    readinessPct,
    severity,
    alertReasons,
    recommendation:
      severity === 'ok'
        ? `Grupo en regla (${ratioActual}:1 <= ${maxAllowedRatio}:1) y custodia verificada.`
        : alertReasons.join(' '),
  };
}

export interface Stage20RouteWeatherResult {
  estimatedDurationMin: number;
  weatherAction: 'OPERAR_NORMAL' | 'ACTIVAR_PLAN_B_TECHO' | 'SUSPENDER_SALIDA';
  safetyChecklistReady: boolean;
  severity: 'ok' | 'warning' | 'alert';
  warnings: string[];
}

export function evaluateRouteWeatherAndContingencyPure(input: {
  routeDistanceKm?: number;
  routeElevationM?: number;
  routeDifficulty?: string;
  weatherCondition?: string;
  tempC?: number;
  windKmh?: number;
  hasLeadGuide?: boolean;
  hasBackupGuide?: boolean;
  hasExternalPermit?: boolean;
}): Stage20RouteWeatherResult {
  const distKm = Math.max(0.2, Number(input.routeDistanceKm || 4));
  const elevM = Math.max(0, Number(input.routeElevationM || 80));
  const diff = String(input.routeDifficulty || 'Media');
  const paceFactor = diff.includes('Alta') ? 1.25 : diff.includes('Baja') ? 1.05 : 1.15;
  // Estimación Naismith adaptada a grupos recreativos escolares
  const estimatedDurationMin = Math.round(((distKm / 3.8) * 60 + elevM / 8) * paceFactor);

  const weather = String(input.weatherCondition || 'Despejado / Óptimo');
  const temp = input.tempC !== undefined && !Number.isNaN(Number(input.tempC)) ? Number(input.tempC) : 22;
  const wind = input.windKmh !== undefined && !Number.isNaN(Number(input.windKmh)) ? Number(input.windKmh) : 12;

  const warnings: string[] = [];
  let weatherAction: Stage20RouteWeatherResult['weatherAction'] = 'OPERAR_NORMAL';

  if (weather.includes('Alerta') || weather.includes('Tormenta') || wind >= 55 || temp >= 37 || temp <= 0) {
    weatherAction = 'SUSPENDER_SALIDA';
    warnings.push(`Condición crítica (${weather}, ${temp}°C, ${wind} km/h): suspender salida exterior y pasar a Plan B bajo techo.`);
  } else if (weather.includes('Lluvia') || weather.includes('Viento') || wind >= 35 || temp >= 32) {
    weatherAction = 'ACTIVAR_PLAN_B_TECHO';
    warnings.push(`Precaución climática (${weather}, ${temp}°C, ${wind} km/h): activar ruta corta o alternativa cubierta con pausas hídricas.`);
  }

  const hasLead = input.hasLeadGuide !== false;
  const hasBackup = input.hasBackupGuide !== false;
  const hasPermit = input.hasExternalPermit !== false;

  if (!hasLead || !hasBackup) {
    warnings.push('Excursión requiere guía titular y guía de respaldo asignados.');
  }
  if (!hasPermit) {
    warnings.push('Falta permiso vigente del predio o reserva externa.');
  }

  const safetyChecklistReady = weatherAction === 'OPERAR_NORMAL' && hasLead && hasBackup && hasPermit;
  const severity: 'ok' | 'warning' | 'alert' =
    weatherAction === 'SUSPENDER_SALIDA' || !hasLead
      ? 'alert'
      : weatherAction === 'ACTIVAR_PLAN_B_TECHO' || !hasBackup || !hasPermit
        ? 'warning'
        : 'ok';

  return {
    estimatedDurationMin,
    weatherAction,
    safetyChecklistReady,
    severity,
    warnings,
  };
}

export interface Stage20GearStockResult {
  itemsExpected: number;
  itemsOk: number;
  missingOrDamaged: number;
  availabilityPct: number;
  shortageFlag: boolean;
  expiryRisk: boolean;
  severity: 'ok' | 'warning' | 'alert';
  summaryText: string;
}

export function evaluateGearFirstAidAndConsumablesPure(input: {
  itemsExpected?: number;
  itemsReturnedOrOk?: number;
  firstAidExpiryISO?: string;
  radiosAssigned?: number;
  groupsCount?: number;
}): Stage20GearStockResult {
  const expected = Math.max(1, Number(input.itemsExpected || 24));
  const okCount = Math.max(0, Number(input.itemsReturnedOrOk ?? expected));
  const missingOrDamaged = Math.max(0, expected - okCount);
  const availabilityPct = Math.min(100, Math.round((okCount / expected) * 100));
  const shortageFlag = missingOrDamaged > 0 || availabilityPct < 90;

  let expiryRisk = false;
  if (input.firstAidExpiryISO) {
    const expMs = Date.parse(input.firstAidExpiryISO);
    if (!Number.isNaN(expMs)) {
      const daysLeft = Math.round((expMs - Date.now()) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 15) expiryRisk = true;
    }
  }

  const radiosShort =
    input.radiosAssigned !== undefined &&
    input.groupsCount !== undefined &&
    Number(input.radiosAssigned) < Number(input.groupsCount);

  const severity: 'ok' | 'warning' | 'alert' =
    expiryRisk || availabilityPct < 75 || radiosShort
      ? 'alert'
      : shortageFlag
        ? 'warning'
        : 'ok';

  const parts: string[] = [`Disponibilidad ${availabilityPct}% (${okCount}/${expected})`];
  if (missingOrDamaged > 0) parts.push(`${missingOrDamaged} faltante(s)/observar para depósito`);
  if (expiryRisk) parts.push('Insumo de botiquín próximo a vencer/vencido');
  if (radiosShort) parts.push('Radios VHF insuficientes para cantidad de grupos');

  return {
    itemsExpected: expected,
    itemsOk: okCount,
    missingOrDamaged,
    availabilityPct,
    shortageFlag,
    expiryRisk,
    severity,
    summaryText: parts.join(' · '),
  };
}

export interface Stage20LodgingEcoResult {
  occupancyPct: number;
  overbooked: boolean;
  recyclingRatePct: number;
  wastePerParticipantKg: number;
  nightWatchCovered: boolean;
  allergyGuardStatus: 'CON_FUENTE_VALIDADA' | 'PENDIENTE_FUENTE';
  severity: 'ok' | 'warning' | 'alert';
  notesSummary: string;
}

export function evaluateLodgingDiningAndEcoWastePure(input: {
  capacityBeds?: number;
  occupiedBeds?: number;
  wasteTotalKg?: number;
  recycledKg?: number;
  participantsCount?: number;
  nightLeadersOnDuty?: number;
  requiredNightWatch?: number;
  declaredSource?: string;
  hasAllergyNotes?: boolean;
}): Stage20LodgingEcoResult {
  const capBeds = Math.max(1, Number(input.capacityBeds || 20));
  const occBeds = Math.max(0, Number(input.occupiedBeds ?? 16));
  const occupancyPct = Math.round((occBeds / capBeds) * 100);
  const overbooked = occBeds > capBeds;

  const wasteTotal = Math.max(0, Number(input.wasteTotalKg || 10));
  const recycled = Math.min(wasteTotal, Math.max(0, Number(input.recycledKg || 6)));
  const recyclingRatePct = wasteTotal > 0 ? Math.round((recycled / wasteTotal) * 100) : 100;
  const participants = Math.max(1, Number(input.participantsCount || occBeds || 20));
  const wastePerParticipantKg = Math.round((wasteTotal / participants) * 100) / 100;

  const nightWatchCovered =
    Number(input.nightLeadersOnDuty ?? 2) >= Math.max(1, Number(input.requiredNightWatch ?? 1));
  const allergyGuardStatus =
    !input.hasAllergyNotes || (input.declaredSource && input.declaredSource.trim().length >= 3)
      ? 'CON_FUENTE_VALIDADA'
      : 'PENDIENTE_FUENTE';

  const severity: 'ok' | 'warning' | 'alert' =
    overbooked || !nightWatchCovered || allergyGuardStatus === 'PENDIENTE_FUENTE'
      ? 'alert'
      : recyclingRatePct < 40 || occupancyPct > 95
        ? 'warning'
        : 'ok';

  return {
    occupancyPct,
    overbooked,
    recyclingRatePct,
    wastePerParticipantKg,
    nightWatchCovered,
    allergyGuardStatus,
    severity,
    notesSummary: `Ocupación ${occupancyPct}% (${occBeds}/${capBeds}) · Reciclaje ${recyclingRatePct}% (${wastePerParticipantKg} kg/pers) · Guardia ${nightWatchCovered ? 'OK' : 'FALTANTE'}`,
  };
}

export interface Stage20SeasonEvalResult {
  costPerDayARS: number;
  costPerParticipantDayARS: number;
  attendanceDeltaPct: number;
  continuityRatePct: number;
  satisfactionAvg: number;
  severity: 'ok' | 'warning' | 'alert';
  summaryText: string;
}

export function evaluateFamilyCommsAndSeasonEvalPure(input: {
  costTotalARS?: number;
  campDaysCount?: number;
  participantsCount?: number;
  previousSeasonParticipants?: number;
  continuingParticipantsCount?: number;
  satisfactionScore?: number;
}): Stage20SeasonEvalResult {
  const cost = Math.max(0, Number(input.costTotalARS ?? 480000));
  const days = Math.max(1, Number(input.campDaysCount || 10));
  const parts = Math.max(1, Number(input.participantsCount || 40));
  const prevParts = Math.max(1, Number(input.previousSeasonParticipants || Math.round(parts * 0.9)));
  const returning = Math.min(parts, Math.max(0, Number(input.continuingParticipantsCount ?? Math.round(parts * 0.72))));
  const sat = Math.min(5, Math.max(1, Number(input.satisfactionScore ?? 4.6)));

  const costPerDayARS = Math.round(cost / days);
  const costPerParticipantDayARS = Math.round(cost / (days * parts));
  const attendanceDeltaPct = Math.round(((parts - prevParts) / prevParts) * 1000) / 10;
  const continuityRatePct = Math.round((returning / parts) * 100);

  const severity: 'ok' | 'warning' | 'alert' =
    sat < 3.0 || attendanceDeltaPct < -20
      ? 'alert'
      : sat < 3.8 || continuityRatePct < 45
        ? 'warning'
        : 'ok';

  return {
    costPerDayARS,
    costPerParticipantDayARS,
    attendanceDeltaPct,
    continuityRatePct,
    satisfactionAvg: Math.round(sat * 10) / 10,
    severity,
    summaryText: `ARS$ ${costPerParticipantDayARS.toLocaleString('es-AR')}/part·día · Var. asistencia ${attendanceDeltaPct >= 0 ? '+' : ''}${attendanceDeltaPct}% · Continuidad ${continuityRatePct}% · Satisfacción ${sat}/5`,
  };
}

export function computeStage20DerivedMetricsPure(
  draft: Partial<Stage20Record>,
  cap: Ax20CapabilityProfile
): Stage20DerivedMetrics {
  const p = (draft.payload || {}) as Record<string, unknown>;
  switch (cap.calculatorKind) {
    case 'group_ratio_pickup_safety': {
      const res = evaluateGroupRatioAndPickupSafetyPure({
        ageTier: p.ageTier ? String(p.ageTier) : undefined,
        participantsCount: p.participantsCount !== undefined ? Number(p.participantsCount) : undefined,
        leadersCount: p.leadersCount !== undefined ? Number(p.leadersCount) : undefined,
        maxRatioLimit: p.maxRatioLimit !== undefined ? Number(p.maxRatioLimit) : undefined,
        isMinor: draft.isMinor,
        guardianVerified: draft.guardianVerified,
        guardianConsentVerified: draft.guardianConsentVerified,
        outdoorActivityConsentVerified: draft.outdoorActivityConsentVerified,
        pickupAuthorizedVerified: draft.pickupAuthorizedVerified,
      });
      return {
        severity: res.severity,
        summaryLabel: `Ratio ${res.ratioActual}:1 (máx ${res.maxAllowedRatio}:1) · Resguardo ${res.readinessPct}%`,
        computedValues: {
          ratioActual: res.ratioActual,
          maxAllowedRatio: res.maxAllowedRatio,
          exceedsRatio: res.exceedsRatio,
          readinessPct: res.readinessPct,
        },
        disclaimer: STAGE20_LOCAL_ANALYTICS_NOTICE,
      };
    }
    case 'route_weather_contingency': {
      const res = evaluateRouteWeatherAndContingencyPure({
        routeDistanceKm: p.routeDistanceKm !== undefined ? Number(p.routeDistanceKm) : undefined,
        routeElevationM: p.routeElevationM !== undefined ? Number(p.routeElevationM) : undefined,
        routeDifficulty: p.routeDifficulty ? String(p.routeDifficulty) : undefined,
        weatherCondition: p.weatherCondition ? String(p.weatherCondition) : undefined,
        tempC: p.tempC !== undefined ? Number(p.tempC) : undefined,
        windKmh: p.windKmh !== undefined ? Number(p.windKmh) : undefined,
        hasLeadGuide: p.leadGuideName === undefined || Boolean(String(p.leadGuideName).trim()),
        hasBackupGuide: p.backupGuideName === undefined || Boolean(String(p.backupGuideName).trim()),
      });
      return {
        severity: res.severity,
        summaryLabel: `ETA ${res.estimatedDurationMin} min · Clima: ${res.weatherAction}`,
        computedValues: {
          estimatedDurationMin: res.estimatedDurationMin,
          weatherAction: res.weatherAction,
          safetyChecklistReady: res.safetyChecklistReady,
        },
        disclaimer: STAGE20_LOCAL_ANALYTICS_NOTICE,
      };
    }
    case 'gear_firstaid_consumables': {
      const res = evaluateGearFirstAidAndConsumablesPure({
        itemsExpected: p.itemsExpected !== undefined ? Number(p.itemsExpected) : undefined,
        itemsReturnedOrOk: p.itemsReturnedOrOk !== undefined ? Number(p.itemsReturnedOrOk) : undefined,
      });
      return {
        severity: res.severity,
        summaryLabel: res.summaryText,
        computedValues: {
          availabilityPct: res.availabilityPct,
          missingOrDamaged: res.missingOrDamaged,
          shortageFlag: res.shortageFlag,
        },
        disclaimer: STAGE20_LOCAL_ANALYTICS_NOTICE,
      };
    }
    case 'lodging_dining_eco_hygiene': {
      const res = evaluateLodgingDiningAndEcoWastePure({
        capacityBeds: p.capacityBeds !== undefined ? Number(p.capacityBeds) : undefined,
        occupiedBeds: p.occupiedBeds !== undefined ? Number(p.occupiedBeds) : undefined,
        wasteTotalKg: p.wasteTotalKg !== undefined ? Number(p.wasteTotalKg) : undefined,
        recycledKg: p.recycledKg !== undefined ? Number(p.recycledKg) : undefined,
        participantsCount: p.participantsCount !== undefined ? Number(p.participantsCount) : undefined,
        declaredSource: draft.declaredSource,
        hasAllergyNotes: Boolean(cap.requiresAllergySourceGuard || p.declaredAllergies),
      });
      return {
        severity: res.severity,
        summaryLabel: res.notesSummary,
        computedValues: {
          occupancyPct: res.occupancyPct,
          recyclingRatePct: res.recyclingRatePct,
          wastePerParticipantKg: res.wastePerParticipantKg,
          allergyGuardStatus: res.allergyGuardStatus,
        },
        disclaimer: `${STAGE20_NON_CLINICAL_BOUNDARY_NOTICE} ${STAGE20_GEODATA_PROTECTION_NOTICE}`,
      };
    }
    case 'family_comms_season_evaluation':
    default: {
      const res = evaluateFamilyCommsAndSeasonEvalPure({
        costTotalARS: p.costTotalARS !== undefined ? Number(p.costTotalARS) : undefined,
        campDaysCount: p.campDaysCount !== undefined ? Number(p.campDaysCount) : undefined,
        participantsCount: p.participantsCount !== undefined ? Number(p.participantsCount) : undefined,
        continuingParticipantsCount: p.itemsReturnedOrOk !== undefined ? Number(p.itemsReturnedOrOk) : undefined,
        satisfactionScore: p.satisfactionScore !== undefined ? Number(p.satisfactionScore) : undefined,
      });
      return {
        severity: res.severity,
        summaryLabel: res.summaryText,
        computedValues: {
          costPerDayARS: res.costPerDayARS,
          costPerParticipantDayARS: res.costPerParticipantDayARS,
          attendanceDeltaPct: res.attendanceDeltaPct,
          continuityRatePct: res.continuityRatePct,
          satisfactionAvg: res.satisfactionAvg,
        },
        disclaimer: STAGE20_LOCAL_ANALYTICS_NOTICE,
      };
    }
  }
}

// ============================================================================
// VALIDACIÓN ESTRICTA DE REGLAS DE SEGURIDAD, MENORES, ALERGIAS Y GEODATOS
// ============================================================================
export function validateStage20DraftPure(
  draft: Partial<Stage20Record>,
  cap: Ax20CapabilityProfile
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!draft.institutionId || !String(draft.institutionId).trim()) {
    errors.push('Falta institutionId obligatorio para aislamiento multi-institucional.');
  }
  if (!draft.responsibleName || String(draft.responsibleName).trim().length < 2) {
    errors.push('Debe indicar un responsable operativo o profesional válido.');
  }
  if (!isHttpsMediaUrlStage20Pure(draft.mediaUrl)) {
    errors.push('La referencia multimedia debe utilizar URL HTTPS segura (prohibido data: o javascript:).');
  }

  const payload = (draft.payload || {}) as Record<string, unknown>;
  const serializedPayload = JSON.stringify(payload);
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE20.test(serializedPayload)) {
    errors.push(
      'Bloqueado por límite no clínico: no se admiten diagnósticos médicos, tratamientos ni dietas clínicas automáticas.'
    );
  }

  // Bloqueo estricto de geodatos sensibles en especies observadas SIN geodatos
  if (cap.forbidsSensitiveGeodata) {
    if (hasSensitiveGeodataStage20Pure(payload) || payload.latitude !== undefined || payload.longitude !== undefined || payload.gpsCoordinates !== undefined) {
      errors.push(
        'Bloqueado (AX-20-072): No se permiten coordenadas GPS exactas ni geodatos sensibles en el registro de especies observadas; use únicamente sector o sendero general.'
      );
    }
    if (!String(payload.sectorLabelNoGps || '').trim() && !String(payload.speciesLabel || '').trim()) {
      errors.push('Debe completar especie observada y zona/sendero genérico.');
    }
  }

  // Menores y consentimientos específicos
  if (draft.isMinor) {
    if (!draft.guardianVerified || !draft.guardianConsentVerified) {
      errors.push(
        `Operación con menor en ${cap.title} bloqueada: requiere adulto responsable y consentimiento legal verificados.`
      );
    }
    if (cap.requiresOutdoorAuth && !draft.outdoorActivityConsentVerified) {
      errors.push(
        `Autorización obligatoria en ${cap.title}: para menor en actividad exterior se requiere outdoorActivityConsentVerified.`
      );
    }
    if (cap.requiresPickupAuth && !draft.pickupAuthorizedVerified) {
      errors.push(
        `Retiro seguro en ${cap.title}: requiere validación de persona autorizada por tutor (pickupAuthorizedVerified).`
      );
    }
    if (cap.requiresImageConsent && !draft.imageConsentVerified) {
      errors.push(
        `Galería en ${cap.title}: prohibido publicar imágenes de menores sin consentimiento expreso de imagen (imageConsentVerified).`
      );
    }
    if (cap.requiresTravelCommConsent && !draft.travelCommConsentVerified) {
      errors.push(
        `Comunicación en viaje (${cap.title}): requiere consentimiento horario/canal de tutor (travelCommConsentVerified).`
      );
    }
  }

  // Alergias, menús y resúmenes alimentarios: fuente declarada obligatoria
  if (cap.requiresAllergySourceGuard || cap.code === 'AX-20-006' || cap.code === 'AX-20-066' || cap.code === 'AX-20-087') {
    if (!draft.declaredSource || String(draft.declaredSource).trim().length < 3) {
      errors.push(
        `Debe declarar fuente verificable en ${cap.title} (ej: Tutor legal, Nutrición institucional o Enfermería de campamento).`
      );
    }
  }

  // Ratio máximo en salidas / grupos
  if ((cap.code === 'AX-20-022' || cap.code === 'AX-20-023') && payload.participantsCount !== undefined && payload.leadersCount !== undefined) {
    const ratioEval = evaluateGroupRatioAndPickupSafetyPure({
      ageTier: payload.ageTier ? String(payload.ageTier) : undefined,
      participantsCount: Number(payload.participantsCount),
      leadersCount: Number(payload.leadersCount),
      maxRatioLimit: payload.maxRatioLimit !== undefined ? Number(payload.maxRatioLimit) : undefined,
    });
    if (ratioEval.exceedsRatio) {
      errors.push(
        `Bloqueado (${cap.code} · ${cap.title}): relación ${ratioEval.ratioActual}:1 supera el máximo configurado (${ratioEval.maxAllowedRatio}:1).`
      );
    }
  }

  // Validación de campos requeridos en schema
  for (const field of cap.fields) {
    if (!field.required) continue;
    const val = payload[field.key];
    if (val === undefined || val === null || String(val).trim() === '') {
      errors.push(`Campo obligatorio faltante en ${cap.title}: ${field.label}.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function transitionStage20WorkflowPure(
  record: Stage20Record,
  nextStatus: string,
  actor: { uid: string; name: string; role: SportProRole | string }
): { ok: boolean; record?: Stage20Record; error?: string } {
  if (record.isLocked) {
    return { ok: false, error: 'El registro está cerrado y bloqueado; use enmienda aditiva.' };
  }
  const cap = getStage20Capability(record.ax20Code);
  if (!cap) return { ok: false, error: 'Función desconocida.' };
  if (!cap.workflowStates.includes(nextStatus)) {
    return { ok: false, error: `Estado "${nextStatus}" no válido para ${cap.title}.` };
  }
  const nowISO = new Date().toISOString();
  const updated: Stage20Record = {
    ...record,
    status: nextStatus,
    versionNumber: (record.versionNumber || 1) + 1,
    updatedAtISO: nowISO,
    history: [
      {
        id: `h20_${Date.now()}`,
        atISO: nowISO,
        actorUid: actor.uid,
        actorName: actor.name,
        actorRole: String(actor.role),
        action: 'CAMBIO_ESTADO',
        summary: `${record.status} -> ${nextStatus}`,
      },
      ...(record.history || []),
    ].slice(0, 30),
  };
  return { ok: true, record: updated };
}

export function closeAndLockStage20RecordPure(
  record: Stage20Record,
  actor: { uid: string; name: string; role: SportProRole | string; ax02Code?: string }
): { ok: boolean; record?: Stage20Record; error?: string } {
  if (record.isLocked) {
    return { ok: false, error: 'El acta o cierre ya se encuentra inmovilizado.' };
  }
  if (!isLeadershipStage20Pure(String(actor.role), actor.ax02Code) && actor.role !== 'Director Técnico (DT)') {
    return { ok: false, error: 'Solo Dirección o Coordinación habilitada puede cerrar e inmovilizar registros.' };
  }
  const nowISO = new Date().toISOString();
  const cap = getStage20Capability(record.ax20Code);
  const terminalStatus = cap ? cap.workflowStates[cap.workflowStates.length - 1] : record.status;
  return {
    ok: true,
    record: {
      ...record,
      status: terminalStatus,
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: actor.name,
      versionNumber: (record.versionNumber || 1) + 1,
      updatedAtISO: nowISO,
      history: [
        {
          id: `lock20_${Date.now()}`,
          atISO: nowISO,
          actorUid: actor.uid,
          actorName: actor.name,
          actorRole: String(actor.role),
          action: 'CIERRE_BLOQUEADO',
          summary: `Registro inmovilizado por ${actor.name} (${terminalStatus})`,
        },
        ...(record.history || []),
      ].slice(0, 30),
    },
  };
}

export function appendStage20CorrectionPure(
  record: Stage20Record,
  input: { reason: string; correctionText: string },
  actor: { uid: string; name: string; role: SportProRole | string; ax02Code?: string }
): { ok: boolean; record?: Stage20Record; error?: string } {
  if (!isLeadershipStage20Pure(String(actor.role), actor.ax02Code) && actor.role !== 'Director Técnico (DT)') {
    return { ok: false, error: 'Solo Dirección o Coordinación puede agregar enmiendas aditivas.' };
  }
  const reason = input.reason.trim();
  const text = input.correctionText.trim();
  if (reason.length < 3 || text.length < 4) {
    return { ok: false, error: 'Motivo y texto de enmienda obligatorios.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE20.test(`${reason} ${text}`)) {
    return { ok: false, error: 'Enmienda bloqueada: no admite diagnóstico o prescripción médica automática.' };
  }
  if (record.ax20Code === 'AX-20-072' && hasSensitiveGeodataStage20Pure(`${reason} ${text}`)) {
    return { ok: false, error: 'Enmienda bloqueada: prohibido incluir coordenadas GPS exactas.' };
  }
  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...record,
      versionNumber: (record.versionNumber || 1) + 1,
      updatedAtISO: nowISO,
      corrections: [
        {
          id: `corr20_${Date.now()}`,
          atISO: nowISO,
          actorUid: actor.uid,
          actorName: actor.name,
          actorRole: String(actor.role),
          reason,
          correctionText: text,
        },
        ...(record.corrections || []),
      ],
      history: [
        {
          id: `hc20_${Date.now()}`,
          atISO: nowISO,
          actorUid: actor.uid,
          actorName: actor.name,
          actorRole: String(actor.role),
          action: 'ENMIENDA_ADITIVA',
          summary: `${reason}: ${text.slice(0, 90)}`,
        },
        ...(record.history || []),
      ].slice(0, 30),
    },
  };
}

export function appendStage20AccessLogPure(
  record: Stage20Record,
  viewer: Stage20ViewerContext,
  action = 'CONSULTA'
): Stage20Record {
  const entry: Stage20AccessLogEntry = {
    id: `acc20_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

// ============================================================================
// CARGA MASIVA CON VISTA PREVIA (DRY-RUN) E IDEMPOTENCIA
// ============================================================================
export interface Stage20BatchRowInput {
  ax20Code: string;
  sedeName: string;
  campZone: string;
  disciplineOrService: string;
  responsibleName: string;
  turnOrProgram?: string;
  groupName?: string;
  participantName?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  outdoorActivityConsentVerified?: boolean;
  pickupAuthorizedVerified?: boolean;
  imageConsentVerified?: boolean;
  travelCommConsentVerified?: boolean;
  declaredSource?: string;
  payload: Record<string, unknown>;
}

export interface Stage20BatchPreviewItem {
  rowNumber: number;
  ax20Code: string;
  label: string;
  valid: boolean;
  isDuplicate: boolean;
  errors: string[];
}

export interface Stage20BatchPreviewResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  items: Stage20BatchPreviewItem[];
}

export function buildStage20BatchPreviewPure(
  institutionId: string,
  rows: Stage20BatchRowInput[],
  existingRecords: Stage20Record[]
): Stage20BatchPreviewResult {
  const existingSigs = new Set(
    existingRecords
      .filter((r) => r.institutionId === institutionId)
      .map(
        (r) =>
          `${r.ax20Code}|${(r.participantName || r.groupName || r.turnOrProgram || '').toLowerCase()}|${String(r.payload?.scheduledDateISO || '')}`
      )
  );
  const seenInBatch = new Set<string>();

  const items: Stage20BatchPreviewItem[] = rows.map((row, idx) => {
    const cap = getStage20Capability(row.ax20Code);
    if (!cap) {
      return {
        rowNumber: idx + 1,
        ax20Code: row.ax20Code,
        label: row.participantName || row.groupName || row.ax20Code,
        valid: false,
        isDuplicate: false,
        errors: [`Código AX-20 inválido: ${row.ax20Code}`],
      };
    }

    const sig = `${cap.code}|${(row.participantName || row.groupName || row.turnOrProgram || '').toLowerCase()}|${String(row.payload?.scheduledDateISO || '')}`;
    const isDuplicate = existingSigs.has(sig) || seenInBatch.has(sig);
    seenInBatch.add(sig);

    const check = validateStage20DraftPure(
      {
        institutionId,
        ax20Code: cap.code,
        categoryId: cap.categoryId,
        sedeName: row.sedeName,
        campZone: row.campZone,
        disciplineOrService: row.disciplineOrService,
        responsibleName: row.responsibleName,
        turnOrProgram: row.turnOrProgram,
        groupName: row.groupName,
        participantName: row.participantName,
        isMinor: row.isMinor,
        guardianVerified: row.guardianVerified,
        guardianConsentVerified: row.guardianConsentVerified,
        outdoorActivityConsentVerified: row.outdoorActivityConsentVerified,
        pickupAuthorizedVerified: row.pickupAuthorizedVerified,
        imageConsentVerified: row.imageConsentVerified,
        travelCommConsentVerified: row.travelCommConsentVerified,
        declaredSource: row.declaredSource,
        payload: row.payload,
      },
      cap
    );

    const errors = [...check.errors];
    if (isDuplicate) errors.push('Registro duplicado respecto a los existentes o dentro del mismo lote.');

    return {
      rowNumber: idx + 1,
      ax20Code: cap.code,
      label: row.participantName || row.groupName || row.turnOrProgram || cap.title,
      valid: errors.length === 0,
      isDuplicate,
      errors,
    };
  });

  const validRows = items.filter((i) => i.valid).length;
  const duplicateRows = items.filter((i) => i.isDuplicate).length;
  return {
    totalRows: items.length,
    validRows,
    invalidRows: items.length - validRows,
    duplicateRows,
    items,
  };
}

// ============================================================================
// ANALÍTICA AGREGADA & EXPORTACIÓN MINIMIZADA
// ============================================================================
export interface Stage20AnalyticsSummary {
  totalRecords: number;
  lockedRecords: number;
  minorRecords: number;
  consentedMinorRatePct: number;
  alertCount: number;
  warningCount: number;
  byCategory: Array<{ categoryId: string; name: string; count: number }>;
}

export function computeStage20AnalyticsPure(records: Stage20Record[]): Stage20AnalyticsSummary {
  const minorRecs = records.filter((r) => r.isMinor);
  const consentedMinors = minorRecs.filter((r) => r.guardianVerified && r.guardianConsentVerified);
  const catCounts = new Map<string, number>();
  for (const r of records) {
    catCounts.set(r.categoryId, (catCounts.get(r.categoryId) || 0) + 1);
  }
  const byCategory = Array.from(catCounts.entries()).map(([categoryId, count]) => ({
    categoryId,
    name: `Bloque ${categoryId}`,
    count,
  }));

  return {
    totalRecords: records.length,
    lockedRecords: records.filter((r) => r.isLocked).length,
    minorRecords: minorRecs.length,
    consentedMinorRatePct: minorRecs.length > 0 ? Math.round((consentedMinors.length / minorRecs.length) * 100) : 100,
    alertCount: records.filter((r) => r.derivedMetrics?.severity === 'alert').length,
    warningCount: records.filter((r) => r.derivedMetrics?.severity === 'warning').length,
    byCategory,
  };
}

export interface Stage20MinimizedExportRow {
  codigo: string;
  categoria: string;
  capacidad: string;
  sede: string;
  zonaCampamento: string;
  actividadOServicio: string;
  participante: string;
  estado: string;
  nivelProteccion: string;
  resumenCalculo: string;
  bloqueado: string;
  actualizado: string;
}

export function mapStage20RecordToMinimizedExportRowPure(record: Stage20Record): Stage20MinimizedExportRow {
  const cap = getStage20Capability(record.ax20Code);
  return {
    codigo: record.ax20Code,
    categoria: record.categoryId,
    capacidad: cap?.title || record.ax20Code,
    sede: record.sedeName,
    zonaCampamento: record.campZone,
    actividadOServicio: record.disciplineOrService,
    participante: record.participantName || record.groupName || record.turnOrProgram || 'Institucional',
    estado: record.status,
    nivelProteccion: record.protectionLevel,
    resumenCalculo: record.derivedMetrics?.summaryLabel || '-',
    bloqueado: record.isLocked ? 'Sí' : 'No',
    actualizado: record.updatedAtISO.slice(0, 16),
  };
}

// ============================================================================
// SEMILLAS DE DESARROLLO CLARAMENTE SEPARADAS PARA 2 INSTITUCIONES
// ============================================================================
export function buildStage20DevelopmentSeeds(institutionId: string): Stage20Record[] {
  const isSouth = institutionId.includes('sur') || institutionId.includes('academia') || institutionId.includes('gym');
  const sedeName = isSouth ? 'DEV_Sede Campamento Bosque Sur' : 'DEV_Colonia & Predio Cumbre Norte';
  const baseDate = '2027-01-15';
  const nowISO = '2026-12-13T10:00:00.000Z';

  const makeSeed = (
    suffix: string,
    ax20Code: string,
    partial: Partial<Stage20Record> & { payload: Record<string, unknown> }
  ): Stage20Record => {
    const cap = getStage20Capability(ax20Code)!;
    const rec: Stage20Record = {
      id: `dev20_${institutionId}_${suffix}`,
      institutionId,
      ax20Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      campZone: partial.campZone || STAGE20_CAMP_ZONES[0],
      disciplineOrService: partial.disciplineOrService || 'Colonia y Vida en la Naturaleza',
      responsibleName: partial.responsibleName || 'DEV_Coord. Martín Soria',
      turnOrProgram: partial.turnOrProgram || (isSouth ? 'DEV_Campamento Bosque 2027' : 'DEV_Colonia Verano Turno 1'),
      groupName: partial.groupName,
      participantId: partial.participantId,
      participantName: partial.participantName,
      participantUid: partial.participantUid,
      participantDniMasked: partial.participantDniMasked,
      guardianUid: partial.guardianUid,
      status: partial.status || cap.workflowStates[cap.workflowStates.length - 1],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: partial.isMinor,
      guardianVerified: partial.guardianVerified,
      guardianConsentVerified: partial.guardianConsentVerified,
      outdoorActivityConsentVerified: partial.outdoorActivityConsentVerified,
      pickupAuthorizedVerified: partial.pickupAuthorizedVerified,
      imageConsentVerified: partial.imageConsentVerified,
      travelCommConsentVerified: partial.travelCommConsentVerified,
      declaredSource: partial.declaredSource,
      professionalValidated: partial.professionalValidated,
      validatedByName: partial.validatedByName,
      sensitiveGeodataBlocked: cap.forbidsSensitiveGeodata,
      isLocked: partial.isLocked || false,
      lockedAtISO: partial.lockedAtISO,
      lockedByName: partial.lockedByName,
      payload: partial.payload,
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `seed20_${suffix}`,
          atISO: nowISO,
          actorUid: 'dev_seed_coord_20',
          actorName: 'DEV_Sistema ATHLONIX',
          actorRole: 'Administrador',
          action: 'SEMILLA_DESARROLLO',
          summary: `${cap.code} · Registro de desarrollo separado (${sedeName})`,
        },
      ],
      createdByUid: partial.createdByUid || 'dev_seed_coord_20',
      createdByName: partial.createdByName || 'DEV_Coord. Martín Soria',
      createdByRole: partial.createdByRole || 'Administrador',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
    rec.derivedMetrics = computeStage20DerivedMetricsPure(rec, cap);
    return rec;
  };

  return [
    makeSeed('001', 'AX-20-001', {
      participantId: 'dev_part_minor_1',
      participantName: isSouth ? 'DEV_Lucía Pereyra (10 años)' : 'DEV_Tomás Valdez (9 años)',
      participantUid: 'dev_uid_minor_1',
      participantDniMasked: '***-312',
      guardianUid: 'dev_uid_tutor_1',
      groupName: 'Grupo Zorros (9-11 años)',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      status: 'Habilitado en Turno',
      payload: {
        turnLabel: isSouth ? 'DEV_Campamento Bosque 2027' : 'DEV_Colonia Verano Turno 1',
        ageTier: STAGE20_AGE_AUTONOMY_TIERS[2],
        participantAge: 9,
        guardianFullName: 'DEV_Laura Pereyra (Madre / Tutor Legal)',
        guardianPhone: '+54 9 11 4500-9012',
        notes: 'DEV_TEST: Ficha verificada con apto presentado e inscripción activa.',
      },
    }),
    makeSeed('006', 'AX-20-006', {
      participantId: 'dev_part_minor_1',
      participantName: isSouth ? 'DEV_Lucía Pereyra' : 'DEV_Tomás Valdez',
      participantUid: 'dev_uid_minor_1',
      guardianUid: 'dev_uid_tutor_1',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      declaredSource: 'Tutor Legal Verificado + Revisión Enfermería Campamento',
      professionalValidated: true,
      validatedByName: 'Enfermería / Nutrición Institucional',
      status: 'Validado por Salud/Enfermería',
      payload: {
        declaredAllergies: 'Evitar maní y frutos secos en colaciones de sendero (informe tutor; sin autodiagnóstico).',
        allergyValidationProf: 'Lic. Nutrición / Enfermería Campamento',
        guardianFullName: 'DEV_Laura Pereyra',
        guardianPhone: '+54 9 11 4500-9012',
        notes: 'Etiqueta operativa en vianda y botiquín grupal.',
      },
    }),
    makeSeed('022', 'AX-20-022', {
      groupName: 'Grupo Zorros (9-11 años)',
      status: 'Vigente',
      payload: {
        ageTier: STAGE20_AGE_AUTONOMY_TIERS[2],
        participantsCount: 16,
        leadersCount: 2,
        maxRatioLimit: 10,
        notes: 'Ratio 8:1 cumple tope configurado 10:1 para excursiones.',
      },
    }),
    makeSeed('031', 'AX-20-031', {
      campZone: STAGE20_CAMP_ZONES[3],
      responsibleName: 'DEV_Guía Camila Ibarra',
      status: 'Habilitada',
      payload: {
        routeName: isSouth ? 'DEV_Sendero Cascada Escondida' : 'DEV_Sendero Mirador del Arroyo',
        routeDistanceKm: 5.2,
        routeElevationM: 140,
        routeDifficulty: 'Media (Sendero Regular)',
        ageTier: STAGE20_AGE_AUTONOMY_TIERS[2],
        leadGuideName: 'DEV_Camila Ibarra',
        backupGuideName: 'DEV_Lucas Molina',
        weatherCondition: STAGE20_WEATHER_CONDITIONS[0],
        tempC: 24,
        windKmh: 14,
        notes: '3 puntos de control con sombra y agua potable.',
      },
    }),
    makeSeed('042', 'AX-20-042', {
      campZone: STAGE20_CAMP_ZONES[3],
      status: 'Apto para Salir',
      payload: {
        routeName: isSouth ? 'DEV_Sendero Cascada Escondida' : 'DEV_Sendero Mirador del Arroyo',
        weatherCondition: STAGE20_WEATHER_CONDITIONS[0],
        tempC: 23,
        windKmh: 15,
        leadGuideName: 'DEV_Camila Ibarra',
        backupGuideName: 'DEV_Lucas Molina',
        notes: 'Ventana óptima sin alertas meteorológicas ni ráfagas.',
      },
    }),
    makeSeed('055', 'AX-20-055', {
      campZone: STAGE20_CAMP_ZONES[5],
      status: 'Verificado Completo',
      payload: {
        groupName: 'Grupo Zorros (9-11 años)',
        routeName: 'Sendero Mirador del Arroyo',
        itemsExpected: 18,
        itemsReturnedOrOk: 18,
        notes: 'Botiquín mochila completo: gasas, antiséptico, sales, manta térmica y silbato.',
      },
    }),
    makeSeed('061', 'AX-20-061', {
      campZone: STAGE20_CAMP_ZONES[2],
      status: 'Ocupada en Check-in',
      payload: {
        lodgingUnit: isSouth ? 'Cabaña Arrayán 2' : 'Carpa Norte 04',
        ageTier: STAGE20_AGE_AUTONOMY_TIERS[2],
        capacityBeds: 8,
        occupiedBeds: 7,
        leadGuideName: 'DEV_Camila Ibarra',
        wasteTotalKg: 9.5,
        recycledKg: 6.2,
        notes: 'Distribución con espacio libre de circulación y líder en carpa anexa.',
      },
    }),
    makeSeed('072', 'AX-20-072', {
      campZone: STAGE20_CAMP_ZONES[3],
      status: 'Validado sin Geodatos',
      payload: {
        speciesLabel: 'Hornero común (Furnarius rufus) y Algarrobo blanco',
        sectorLabelNoGps: 'Sendero Arroyo Claro — Tramo Humedal Norte (SIN coordenadas GPS)',
        scheduledDateISO: baseDate,
        educationalGoal: 'Identificación de aves nativas y cuidado de nidos sin perturbación.',
        notes: 'Geodatos sensibles bloqueados automáticamente para preservación.',
      },
    }),
    makeSeed('084', 'AX-20-084', {
      participantName: 'Grupo Zorros — Jornada Fogón',
      guardianUid: 'dev_uid_tutor_1',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      imageConsentVerified: true,
      status: 'Publicada con Consentimiento',
      payload: {
        turnLabel: isSouth ? 'DEV_Campamento Bosque 2027' : 'DEV_Colonia Verano Turno 1',
        activityTitle: 'Fogón Cooperativo y Juegos Nocturnos',
        guardianFullName: 'Tutores verificados del grupo',
        notes: 'Publicación filtrada solo para integrantes con consentimiento de imagen vigente.',
      },
    }),
    makeSeed('100', 'AX-20-100', {
      status: 'Archivado y Bloqueado',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: 'DEV_Dirección Colonia',
      payload: {
        turnLabel: isSouth ? 'DEV_Edición Bosque Sur 2026' : 'DEV_Edición Cumbre Norte 2026',
        participantsCount: isSouth ? 64 : 88,
        campDaysCount: 14,
        itemsReturnedOrOk: isSouth ? 51 : 72,
        satisfactionScore: 4.8,
        costTotalARS: isSouth ? 1920000 : 2464000,
        notes: 'Memoria histórica cerrada sin incidentes graves; disponible para consulta entre ediciones.',
      },
    }),
  ];
}
