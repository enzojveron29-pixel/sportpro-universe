import {
  ATHLONIX_STAGE8_CAPABILITIES,
  type Ax08CapabilityProfile,
  type Ax08CategoryId,
  STAGE8_LOCAL_ANALYTICS_NOTICE,
  STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
  type Stage8PrivacyTier,
  type Stage8ProtectionLevel,
  getStage8Capability,
} from '../data/athlonixStage8Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export { STAGE8_LOCAL_ANALYTICS_NOTICE, STAGE8_NON_CLINICAL_BOUNDARY_NOTICE };

export interface Stage8HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage8CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage8AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage8DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage8Record {
  id: string;
  institutionId: string;
  ax08Code: string;
  categoryId: Ax08CategoryId;
  sedeName: string;
  disciplineOrService: string;
  responsibleName: string;
  memberId?: string;
  memberName?: string;
  memberDniMasked?: string;
  status: string;
  privacyTier: Stage8PrivacyTier;
  protectionLevel: Stage8ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  leadershipApproved?: boolean;
  approvedByName?: string;
  photoReferenceUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage8DerivedMetrics;
  versionNumber: number;
  corrections: Stage8CorrectionEntry[];
  accessLogs: Stage8AccessLogEntry[];
  history: Stage8HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage8ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage8AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedExecutiveOrHrFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE8 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico)|prescripci[oó]n\s+m[eé]dica|tratamiento\s+farmacol[oó]gico|dieta\s+terap[eé]utica\s+autom[aá]tica|historia\s+cl[ií]nica\s+completa|receta\s+m[eé]dica)/i;

const LEADERSHIP_ROLES_STAGE8: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const GYM_OPS_STAFF_ROLES_STAGE8: string[] = [
  ...LEADERSHIP_ROLES_STAGE8,
  'Profesor',
  'Entrenador',
  'Preparador Físico',
  'Director Técnico (DT)',
];

const MEMBER_ROLES_STAGE8: string[] = [
  'Cliente',
  'Atleta/Deportista',
  'Alumno',
  'Usuario general',
];

export function isDerivedViewerStage8Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage8Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage8Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-001' || ax02Code === 'AX-02-002' || ax02Code === 'AX-02-009') {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE8.includes(role);
}

export function isGymOpsStaffStage8Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage8Pure(ax02Code)) return false;
  if (
    ax02Code &&
    /^AX-02-0(0[1-9]|1[0-9]|2[0-9]|3[0-9]|4[0-6])$/.test(ax02Code)
  ) {
    return true;
  }
  return GYM_OPS_STAFF_ROLES_STAGE8.includes(role);
}

export function maskDniGymPure(dni?: string): string {
  const clean = String(dni || '').replace(/\D/g, '');
  if (!clean) return '';
  if (clean.length <= 3) return '***';
  return `${'•'.repeat(clean.length - 3)}${clean.slice(-3)}`;
}

export function isSafeHttpUrlStage8Pure(url?: string): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (/^(javascript:|data:|vbscript:)/i.test(trimmed)) return false;
  return /^https:\/\/.+/i.test(trimmed);
}

export function canWriteStage8RecordPure(
  viewer: Stage8ViewerContext,
  cap: Ax08CapabilityProfile
): boolean {
  if (isDerivedViewerStage8Pure(viewer.ax02Code)) return false;

  if (cap.protectionLevel === 'strict_executive_finance' || cap.requiresLeadershipApproval) {
    return isLeadershipStage8Pure(viewer.role, viewer.ax02Code);
  }

  if (cap.protectionLevel === 'strict_hr_staff') {
    // Clima laboral interno (AX-08-080) puede enviarlo todo staff operativo; resto RRHH solo liderazgo
    if (cap.code === 'AX-08-080') {
      return isGymOpsStaffStage8Pure(viewer.role, viewer.ax02Code);
    }
    return isLeadershipStage8Pure(viewer.role, viewer.ax02Code);
  }

  if (cap.code === 'AX-08-074') {
    // Feedback de socios sobre clases y atención
    return (
      isGymOpsStaffStage8Pure(viewer.role, viewer.ax02Code) ||
      MEMBER_ROLES_STAGE8.includes(String(viewer.role))
    );
  }

  return isGymOpsStaffStage8Pure(viewer.role, viewer.ax02Code);
}

export function evaluateStage8AccessPure(
  record: Stage8Record,
  viewer: Stage8ViewerContext
): Stage8AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedExecutiveOrHrFields: true,
      reason: 'Aislamiento estricto multi-institución: el registro pertenece a otra institución.',
    };
  }

  const isLeader = isLeadershipStage8Pure(viewer.role, viewer.ax02Code);
  const isStaff = isGymOpsStaffStage8Pure(viewer.role, viewer.ax02Code);
  const isDerived = isDerivedViewerStage8Pure(viewer.ax02Code);

  if (isDerived) {
    return {
      allowed: record.privacyTier === 'public_cleanliness_display' || record.privacyTier === 'member_shared',
      readOnly: true,
      redactedExecutiveOrHrFields: true,
      reason: 'Perfil derivado de solo lectura sin acceso a datos ejecutivos, comerciales ni RRHH.',
    };
  }

  if (record.privacyTier === 'owner_executive_private') {
    if (!isLeader) {
      return {
        allowed: false,
        readOnly: true,
        redactedExecutiveOrHrFields: true,
        reason: 'Acceso reservado a Dueño de Gimnasio / Dirección / Administración.',
      };
    }
    return { allowed: true, readOnly: false, redactedExecutiveOrHrFields: false };
  }

  if (record.privacyTier === 'staff_hr_private') {
    if (!isLeader && record.createdByUid !== viewer.uid) {
      return {
        allowed: false,
        readOnly: true,
        redactedExecutiveOrHrFields: true,
        reason: 'Evaluaciones y datos de RRHH restringidos a Jefatura y Administración.',
      };
    }
    return {
      allowed: true,
      readOnly: !isLeader,
      redactedExecutiveOrHrFields: !isLeader,
    };
  }

  if (
    record.privacyTier === 'branch_management_team' ||
    record.privacyTier === 'commercial_team' ||
    record.privacyTier === 'gym_operations'
  ) {
    if (!isStaff) {
      return {
        allowed: false,
        readOnly: true,
        redactedExecutiveOrHrFields: true,
        reason: 'Registro operativo/comercial exclusivo para staff autorizado del gimnasio.',
      };
    }
    return {
      allowed: true,
      readOnly: !isLeader && record.protectionLevel === 'strict_executive_finance',
      redactedExecutiveOrHrFields: !isLeader,
    };
  }

  if (record.privacyTier === 'member_shared') {
    if (isStaff) {
      return { allowed: true, readOnly: false, redactedExecutiveOrHrFields: false };
    }
    if (record.isMinor && !record.guardianConsentVerified) {
      return {
        allowed: false,
        readOnly: true,
        redactedExecutiveOrHrFields: true,
        reason: 'Registro de menor de edad requiere consentimiento verificado del tutor legal.',
      };
    }
    return {
      allowed: true,
      readOnly: record.ax08Code !== 'AX-08-074',
      redactedExecutiveOrHrFields: true,
    };
  }

  // public_cleanliness_display
  return {
    allowed: true,
    readOnly: !isStaff,
    redactedExecutiveOrHrFields: !isStaff,
  };
}

export function sanitizeStage8RecordForViewerPure(
  record: Stage8Record,
  viewer: Stage8ViewerContext
): Stage8Record | null {
  const decision = evaluateStage8AccessPure(record, viewer);
  if (!decision.allowed) return null;

  if (!decision.redactedExecutiveOrHrFields) {
    return record;
  }

  const cleanedPayload: Record<string, unknown> = { ...record.payload };
  delete cleanedPayload.staffEvaluated;
  delete cleanedPayload.coachingFeedback;
  delete cleanedPayload.evaluatorNote;
  delete cleanedPayload.totalNetRevenueARS;
  delete cleanedPayload.totalOperatingCostARS;
  delete cleanedPayload.visitorDni;

  return {
    ...record,
    memberDniMasked: record.memberDniMasked ? '••••••' : undefined,
    payload: cleanedPayload,
  };
}

// ============================================================================
// MOTORES DETERMINÍSTICOS LOCALES (SIN IA PAGA)
// ============================================================================
export function calculateBusinessCapacityPure(input: {
  usableM2: number;
  simultaneousCap: number;
  weeklyVisitsPerMember: number;
  activeMembersCurrent: number;
}): {
  m2PerSimultaneousUser: number;
  maxSustainableActiveMembers: number;
  commercialSaturationPct: number;
  availableHeadroomMembers: number;
  statusLabel: 'SUBUTILIZADA' | 'EQUILIBRADA' | 'CERCANA_AL_TECHO' | 'SOBRECARGADA';
} {
  const m2 = Math.max(10, Number(input.usableM2) || 10);
  const sim = Math.max(1, Number(input.simultaneousCap) || 1);
  const freq = Math.max(1, Math.min(7, Number(input.weeklyVisitsPerMember) || 3));
  const active = Math.max(0, Number(input.activeMembersCurrent) || 0);

  // Modelo operativo gimnasio: 4.5 turnos pico equivalentes por día × 6 días = 27 slots semanales efectivos al 82% de confort
  const effectiveWeeklyCapacityVisits = sim * 27 * 0.82;
  const maxSustainableActiveMembers = Math.max(1, Math.round(effectiveWeeklyCapacityVisits / freq));
  const commercialSaturationPct = Math.round((active / maxSustainableActiveMembers) * 100);
  const m2PerSimultaneousUser = Number((m2 / sim).toFixed(2));
  const availableHeadroomMembers = maxSustainableActiveMembers - active;

  let statusLabel: 'SUBUTILIZADA' | 'EQUILIBRADA' | 'CERCANA_AL_TECHO' | 'SOBRECARGADA' = 'EQUILIBRADA';
  if (commercialSaturationPct < 55) statusLabel = 'SUBUTILIZADA';
  else if (commercialSaturationPct >= 100) statusLabel = 'SOBRECARGADA';
  else if (commercialSaturationPct >= 85) statusLabel = 'CERCANA_AL_TECHO';

  return {
    m2PerSimultaneousUser,
    maxSustainableActiveMembers,
    commercialSaturationPct,
    availableHeadroomMembers,
    statusLabel,
  };
}

const WEEKDAY_DEMAND_FACTORS: Record<string, number> = {
  Lunes: 1.15,
  Martes: 1.1,
  Miércoles: 1.02,
  Jueves: 0.96,
  Viernes: 0.88,
  Sábado: 0.72,
  Domingo: 0.45,
};

export function predictSlotCongestionPure(input: {
  targetDay: string;
  timeWindow: string;
  historicalAvgUsers: number;
  roomCapacity: number;
}): {
  projectedUsers: number;
  congestionPct: number;
  riskBand: 'ÓPTIMO' | 'ALTA_DEMANDA' | 'SATURACIÓN';
  recommendedAction: string;
} {
  const factor = WEEKDAY_DEMAND_FACTORS[input.targetDay] ?? 1.0;
  const windowBoost = input.timeWindow.includes('18:00') || input.timeWindow.includes('19:00') ? 1.08 : 1.0;
  const cap = Math.max(1, Number(input.roomCapacity) || 1);
  const avg = Math.max(0, Number(input.historicalAvgUsers) || 0);

  const projectedUsers = Math.round(avg * factor * windowBoost);
  const congestionPct = Math.round((projectedUsers / cap) * 100);

  let riskBand: 'ÓPTIMO' | 'ALTA_DEMANDA' | 'SATURACIÓN' = 'ÓPTIMO';
  let recommendedAction = 'Operación normal; mantener dotación estándar.';
  if (congestionPct >= 90) {
    riskBand = 'SATURACIÓN';
    recommendedAction = 'Activar límite de acceso, abrir zona auxiliar funcional y ofrecer franja valle.';
  } else if (congestionPct >= 75) {
    riskBand = 'ALTA_DEMANDA';
    recommendedAction = 'Reforzar profesor en piso y monitorear rotación en racks/cardio.';
  }

  return { projectedUsers, congestionPct, riskBand, recommendedAction };
}

export function analyzeIdleEquipmentPure(
  machines: Array<{ id: string; code: string; name: string; zone: string; cyclesToday: number; status: string }>
): {
  medianCycles: number;
  idleMachines: Array<{ id: string; code: string; name: string; zone: string; cyclesToday: number; utilizationRatioPct: number }>;
  highDemandMachines: Array<{ id: string; code: string; name: string; zone: string; cyclesToday: number; utilizationRatioPct: number }>;
} {
  if (machines.length === 0) {
    return { medianCycles: 0, idleMachines: [], highDemandMachines: [] };
  }
  const sorted = [...machines].map((m) => Math.max(0, m.cyclesToday)).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianCycles = sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
  const baseMedian = Math.max(1, medianCycles);

  const mapped = machines.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    zone: m.zone,
    cyclesToday: m.cyclesToday,
    utilizationRatioPct: Math.round((m.cyclesToday / baseMedian) * 100),
  }));

  return {
    medianCycles,
    idleMachines: mapped.filter((m) => m.utilizationRatioPct <= 55),
    highDemandMachines: mapped.filter((m) => m.utilizationRatioPct >= 135),
  };
}

export function compareWeekdayDemandPure(visits: {
  mondayVisits: number;
  tuesdayVisits: number;
  wednesdayVisits: number;
  thursdayVisits: number;
  fridayVisits: number;
  weekendVisits: number;
}): {
  totalWeeklyVisits: number;
  peakDayLabel: string;
  peakVisits: number;
  valleyDayLabel: string;
  valleyVisits: number;
  imbalanceRatio: number;
} {
  const entries = [
    { day: 'Lunes', visits: Math.max(0, Number(visits.mondayVisits) || 0) },
    { day: 'Martes', visits: Math.max(0, Number(visits.tuesdayVisits) || 0) },
    { day: 'Miércoles', visits: Math.max(0, Number(visits.wednesdayVisits) || 0) },
    { day: 'Jueves', visits: Math.max(0, Number(visits.thursdayVisits) || 0) },
    { day: 'Viernes', visits: Math.max(0, Number(visits.fridayVisits) || 0) },
    { day: 'Finde (prom/día)', visits: Math.round(Math.max(0, Number(visits.weekendVisits) || 0) / 2) },
  ];
  const totalWeeklyVisits =
    entries.slice(0, 5).reduce((a, b) => a + b.visits, 0) + Math.max(0, Number(visits.weekendVisits) || 0);
  const sorted = [...entries].sort((a, b) => b.visits - a.visits);
  const peak = sorted[0];
  const valley = sorted[sorted.length - 1];
  const imbalanceRatio = Number((peak.visits / Math.max(1, valley.visits)).toFixed(2));

  return {
    totalWeeklyVisits,
    peakDayLabel: peak.day,
    peakVisits: peak.visits,
    valleyDayLabel: valley.day,
    valleyVisits: valley.visits,
    imbalanceRatio,
  };
}

export function calculateClassQuotaByAreaPure(input: {
  roomM2: number;
  disciplineType: string;
  instructorBufferM2?: number;
}): {
  netUsableM2: number;
  m2PerStudent: number;
  recommendedMaxQuota: number;
  comfortQuota: number;
} {
  const totalM2 = Math.max(12, Number(input.roomM2) || 12);
  const buffer = Math.max(4, Number(input.instructorBufferM2 ?? 8));
  const netUsableM2 = Math.max(8, totalM2 - buffer);

  let m2PerStudent = 3.5;
  if (input.disciplineType.includes('2.8')) m2PerStudent = 2.8;
  else if (input.disciplineType.includes('3.2')) m2PerStudent = 3.2;
  else if (input.disciplineType.includes('4.5')) m2PerStudent = 4.5;
  else if (input.disciplineType.includes('4.0')) m2PerStudent = 4.0;

  const recommendedMaxQuota = Math.max(1, Math.floor(netUsableM2 / m2PerStudent));
  const comfortQuota = Math.max(1, Math.floor(recommendedMaxQuota * 0.85));

  return { netUsableM2, m2PerStudent, recommendedMaxQuota, comfortQuota };
}

export function calculatePlanProrationPure(input: {
  currentPlanFeeARS: number;
  newPlanFeeARS: number;
  daysRemainingInCycle: number;
}): {
  dailyDiffARS: number;
  proratedAdjustmentARS: number;
  movementType: 'UPGRADE_A_COBRAR' | 'DOWNGRADE_CREDITO' | 'SIN_DIFERENCIA';
} {
  const days = Math.max(0, Math.min(30, Number(input.daysRemainingInCycle) || 0));
  const currentDaily = Math.max(0, Number(input.currentPlanFeeARS) || 0) / 30;
  const newDaily = Math.max(0, Number(input.newPlanFeeARS) || 0) / 30;
  const dailyDiffARS = Math.round(newDaily - currentDaily);
  const proratedAdjustmentARS = Math.round((newDaily - currentDaily) * days);

  let movementType: 'UPGRADE_A_COBRAR' | 'DOWNGRADE_CREDITO' | 'SIN_DIFERENCIA' = 'SIN_DIFERENCIA';
  if (proratedAdjustmentARS > 0) movementType = 'UPGRADE_A_COBRAR';
  else if (proratedAdjustmentARS < 0) movementType = 'DOWNGRADE_CREDITO';

  return { dailyDiffARS, proratedAdjustmentARS, movementType };
}

export function evaluateFreezeAllowancePure(input: {
  requestedDays: number;
  minFreezeDays: number;
  maxFreezeDaysYear: number;
  usedFreezeDaysYear: number;
  freezeAdminFeeARS: number;
}): {
  approved: boolean;
  remainingFreezeDaysAfter: number;
  feeToApplyARS: number;
  reason: string;
} {
  const req = Math.max(0, Number(input.requestedDays) || 0);
  const min = Math.max(1, Number(input.minFreezeDays) || 7);
  const max = Math.max(0, Number(input.maxFreezeDaysYear) || 0);
  const used = Math.max(0, Number(input.usedFreezeDaysYear) || 0);
  const available = Math.max(0, max - used);

  if (max === 0) {
    return {
      approved: false,
      remainingFreezeDaysAfter: 0,
      feeToApplyARS: 0,
      reason: 'El plan seleccionado no contempla congelamiento.',
    };
  }
  if (req < min) {
    return {
      approved: false,
      remainingFreezeDaysAfter: available,
      feeToApplyARS: 0,
      reason: `El mínimo de freeze del plan es de ${min} días.`,
    };
  }
  if (req > available) {
    return {
      approved: false,
      remainingFreezeDaysAfter: available,
      feeToApplyARS: 0,
      reason: `Supera el saldo anual disponible (${available} días restantes).`,
    };
  }

  return {
    approved: true,
    remainingFreezeDaysAfter: available - req,
    feeToApplyARS: Math.max(0, Number(input.freezeAdminFeeARS) || 0),
    reason: 'Congelamiento habilitado según política vigente del plan.',
  };
}

export function calculateBranchProfitabilityPure(input: {
  revenueARS: number;
  directCostARS: number;
  spaceM2?: number;
}): {
  netMarginARS: number;
  marginPct: number;
  revenuePerM2ARS: number;
  netPerM2ARS: number;
} {
  const rev = Math.max(0, Number(input.revenueARS) || 0);
  const cost = Math.max(0, Number(input.directCostARS) || 0);
  const netMarginARS = rev - cost;
  const marginPct = rev > 0 ? Number(((netMarginARS / rev) * 100).toFixed(1)) : 0;
  const m2 = Math.max(1, Number(input.spaceM2 || 1));

  return {
    netMarginARS,
    marginPct,
    revenuePerM2ARS: Math.round(rev / m2),
    netPerM2ARS: Math.round(netMarginARS / m2),
  };
}

export function calculateInactivityAndChurnRiskPure(input: {
  daysSinceLastVisit: number;
  inactivityRuleDays: number;
  baselineMonthlyVisits: number;
  recentMonthlyVisits: number;
  daysLatePayment?: number;
  isFrozen?: boolean;
}): {
  inactiveAlert: boolean;
  frequencyDropPct: number;
  riskScore: number;
  riskTier: 'BAJO' | 'MODERADO' | 'CRÍTICO';
  recommendedContactAction: string;
} {
  if (input.isFrozen) {
    return {
      inactiveAlert: false,
      frequencyDropPct: 0,
      riskScore: 10,
      riskTier: 'BAJO',
      recommendedContactAction: 'Membresía congelada; programar contacto 72h antes del retorno.',
    };
  }

  const daysOut = Math.max(0, Number(input.daysSinceLastVisit) || 0);
  const threshold = Math.max(3, Number(input.inactivityRuleDays) || 10);
  const baseline = Math.max(1, Number(input.baselineMonthlyVisits) || 1);
  const recent = Math.max(0, Number(input.recentMonthlyVisits) || 0);
  const lateDays = Math.max(0, Number(input.daysLatePayment || 0));

  const inactiveAlert = daysOut >= threshold;
  const rawDrop = ((baseline - recent) / baseline) * 100;
  const frequencyDropPct = Math.max(0, Math.round(rawDrop));

  let score = 0;
  if (daysOut >= threshold * 2) score += 45;
  else if (daysOut >= threshold) score += 28;
  else if (daysOut >= Math.ceil(threshold * 0.7)) score += 14;

  if (frequencyDropPct >= 50) score += 30;
  else if (frequencyDropPct >= 25) score += 18;

  if (lateDays >= 10) score += 25;
  else if (lateDays > 0) score += 12;

  const riskScore = Math.min(100, score);
  let riskTier: 'BAJO' | 'MODERADO' | 'CRÍTICO' = 'BAJO';
  let recommendedContactAction = 'Mantener seguimiento habitual y reconocimiento de constancia.';
  if (riskScore >= 65) {
    riskTier = 'CRÍTICO';
    recommendedContactAction =
      'Contacto cordial único de acompañamiento + propuesta de cambio de franja u horario valle.';
  } else if (riskScore >= 35) {
    riskTier = 'MODERADO';
    recommendedContactAction =
      'Enviar invitación no invasiva a clase grupal o actualización de rutina con profesor de sala.';
  }

  return {
    inactiveAlert,
    frequencyDropPct,
    riskScore,
    riskTier,
    recommendedContactAction,
  };
}

export function computeCohortRetentionMatrixPure(
  cohorts: Array<{
    cohortMonth: string;
    initialMembersCount: number;
    retainedM1: number;
    retainedM3: number;
    retainedM6?: number;
  }>
): {
  rows: Array<{
    cohortMonth: string;
    initialMembersCount: number;
    m1Pct: number;
    m3Pct: number;
    m6Pct: number;
  }>;
  avgM1Pct: number;
  avgM3Pct: number;
} {
  if (cohorts.length === 0) {
    return { rows: [], avgM1Pct: 0, avgM3Pct: 0 };
  }
  const rows = cohorts.map((c) => {
    const init = Math.max(1, Number(c.initialMembersCount) || 1);
    return {
      cohortMonth: c.cohortMonth,
      initialMembersCount: init,
      m1Pct: Math.min(100, Math.round((Math.max(0, c.retainedM1) / init) * 100)),
      m3Pct: Math.min(100, Math.round((Math.max(0, c.retainedM3) / init) * 100)),
      m6Pct: Math.min(100, Math.round((Math.max(0, c.retainedM6 ?? 0) / init) * 100)),
    };
  });
  const avgM1Pct = Math.round(rows.reduce((a, r) => a + r.m1Pct, 0) / rows.length);
  const avgM3Pct = Math.round(rows.reduce((a, r) => a + r.m3Pct, 0) / rows.length);
  return { rows, avgM1Pct, avgM3Pct };
}

export function calculateExecutiveDeviationPure(input: {
  plannedValue: number;
  actualValue: number;
  higherIsBetter?: boolean;
}): {
  deltaValue: number;
  deviationPct: number;
  status: 'EN_META' | 'DESVÍO_MODERADO' | 'DESVÍO_CRÍTICO';
} {
  const planned = Number(input.plannedValue) || 0;
  const actual = Number(input.actualValue) || 0;
  const deltaValue = Math.round(actual - planned);
  const deviationPct = planned !== 0 ? Number((((actual - planned) / Math.abs(planned)) * 100).toFixed(1)) : 0;

  const higherIsBetter = input.higherIsBetter ?? true;
  const adversePct = higherIsBetter ? -deviationPct : deviationPct;

  let status: 'EN_META' | 'DESVÍO_MODERADO' | 'DESVÍO_CRÍTICO' = 'EN_META';
  if (adversePct >= 15) status = 'DESVÍO_CRÍTICO';
  else if (adversePct >= 5) status = 'DESVÍO_MODERADO';

  return { deltaValue, deviationPct, status };
}

export function computeStage8DerivedMetricsPure(
  ax08Code: string,
  payload: Record<string, unknown>
): Stage8DerivedMetrics {
  const cap = getStage8Capability(ax08Code);
  const num = (k: string, fallback = 0): number => {
    const v = Number(payload[k]);
    return Number.isFinite(v) ? v : fallback;
  };
  const str = (k: string, fallback = ''): string => String(payload[k] ?? fallback);

  if (ax08Code === 'AX-08-006') {
    const res = calculateBusinessCapacityPure({
      usableM2: num('usableM2', 450),
      simultaneousCap: num('simultaneousCap', 80),
      weeklyVisitsPerMember: num('weeklyVisitsPerMember', 3),
      activeMembersCurrent: num('activeMembersCurrent', 520),
    });
    return {
      severity: res.statusLabel === 'SOBRECARGADA' ? 'alert' : res.statusLabel === 'CERCANA_AL_TECHO' ? 'warning' : 'ok',
      summaryLabel: `Techo comercial: ${res.maxSustainableActiveMembers} socios (${res.commercialSaturationPct}% uso)`,
      computedValues: res,
      disclaimer: STAGE8_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax08Code === 'AX-08-024') {
    const res = predictSlotCongestionPure({
      targetDay: str('targetDay', 'Lunes'),
      timeWindow: str('timeWindow', '18:00-21:00'),
      historicalAvgUsers: num('historicalAvgUsers', 58),
      roomCapacity: num('roomCapacity', 70),
    });
    return {
      severity: res.riskBand === 'SATURACIÓN' ? 'alert' : res.riskBand === 'ALTA_DEMANDA' ? 'warning' : 'ok',
      summaryLabel: `Proyección ${res.projectedUsers} usuarios (${res.congestionPct}% aforo · ${res.riskBand})`,
      computedValues: res,
      disclaimer: STAGE8_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax08Code === 'AX-08-028') {
    const res = compareWeekdayDemandPure({
      mondayVisits: num('mondayVisits', 340),
      tuesdayVisits: num('tuesdayVisits', 325),
      wednesdayVisits: num('wednesdayVisits', 300),
      thursdayVisits: num('thursdayVisits', 280),
      fridayVisits: num('fridayVisits', 240),
      weekendVisits: num('weekendVisits', 290),
    });
    return {
      severity: res.imbalanceRatio > 1.8 ? 'warning' : 'ok',
      summaryLabel: `Pico: ${res.peakDayLabel} (${res.peakVisits}) · Valle: ${res.valleyDayLabel} (${res.valleyVisits})`,
      computedValues: res,
      disclaimer: STAGE8_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax08Code === 'AX-08-029') {
    const res = calculateClassQuotaByAreaPure({
      roomM2: num('roomM2', 80),
      disciplineType: str('disciplineType', 'Funcional / HIIT (4.5 m²/pax)'),
      instructorBufferM2: num('instructorBufferM2', 8),
    });
    return {
      severity: 'ok',
      summaryLabel: `Cupo máx. seguro: ${res.recommendedMaxQuota} alumnos (confort: ${res.comfortQuota})`,
      computedValues: res,
      disclaimer: STAGE8_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax08Code === 'AX-08-059') {
    const res = calculatePlanProrationPure({
      currentPlanFeeARS: num('currentPlanFeeARS', 36000),
      newPlanFeeARS: num('newPlanFeeARS', 48000),
      daysRemainingInCycle: num('daysRemainingInCycle', 15),
    });
    return {
      severity: 'ok',
      summaryLabel: `${res.movementType}: ${res.proratedAdjustmentARS >= 0 ? '+' : ''}ARS$ ${res.proratedAdjustmentARS.toLocaleString('es-AR')}`,
      computedValues: res,
      disclaimer: STAGE8_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax08Code === 'AX-08-062') {
    const res = calculateBranchProfitabilityPure({
      revenueARS: num('spaceRevenueARS', 2400000),
      directCostARS: num('spaceDirectCostARS', 1100000),
      spaceM2: num('spaceM2', 120),
    });
    return {
      severity: res.marginPct < 15 ? 'warning' : 'ok',
      summaryLabel: `Margen espacio: ${res.marginPct}% (ARS$ ${res.netPerM2ARS.toLocaleString('es-AR')}/m²)`,
      computedValues: res,
      disclaimer: STAGE8_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax08Code === 'AX-08-081' || ax08Code === 'AX-08-082' || ax08Code === 'AX-08-088') {
    const res = calculateInactivityAndChurnRiskPure({
      daysSinceLastVisit: num('daysSinceLastVisit', 14),
      inactivityRuleDays: num('inactivityDaysThreshold', 10),
      baselineMonthlyVisits: num('baselineMonthlyVisits', 14),
      recentMonthlyVisits: num('recentMonthlyVisits', 6),
      daysLatePayment: num('daysLatePayment', 0),
    });
    return {
      severity: res.riskTier === 'CRÍTICO' ? 'alert' : res.riskTier === 'MODERADO' ? 'warning' : 'ok',
      summaryLabel: `Riesgo ${res.riskTier} (${res.riskScore}/100) · Caída ${res.frequencyDropPct}%`,
      computedValues: res,
      disclaimer: STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
    };
  }

  if (ax08Code === 'AX-08-097' || ax08Code === 'AX-08-098' || ax08Code === 'AX-08-099' || ax08Code === 'AX-08-100') {
    const planned =
      num('budgetAssignedARS') || num('targetRevenueARS') || num('plannedValue') || num('totalNetRevenueARS') || 1000000;
    const actual =
      num('actualSpentARS') || num('actualRevenueARS') || num('actualValue') || num('totalOperatingCostARS') || 950000;
    const higherIsBetter = ax08Code === 'AX-08-098' || ax08Code === 'AX-08-100';
    const res = calculateExecutiveDeviationPure({ plannedValue: planned, actualValue: actual, higherIsBetter });
    return {
      severity: res.status === 'DESVÍO_CRÍTICO' ? 'alert' : res.status === 'DESVÍO_MODERADO' ? 'warning' : 'ok',
      summaryLabel: `${res.status} (${res.deviationPct > 0 ? '+' : ''}${res.deviationPct}%)`,
      computedValues: res,
      disclaimer: STAGE8_LOCAL_ANALYTICS_NOTICE,
    };
  }

  return {
    severity: 'ok',
    summaryLabel: `${cap?.title || ax08Code} · Operativo`,
    computedValues: { fieldsLoaded: Object.keys(payload).length },
    disclaimer: STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
  };
}

// ============================================================================
// VALIDACIÓN, TRANSICIONES, BLOQUEO, ENMIENDAS ADITIVAS Y LOTE
// ============================================================================
export function validateStage8DraftPure(input: {
  cap: Ax08CapabilityProfile;
  payload: Record<string, unknown>;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  photoReferenceUrl?: string;
}): { ok: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!canWriteStage8RecordPure({ uid: 'draft', institutionId: 'draft', role: input.actorRole, ax02Code: input.actorAx02Code }, input.cap)) {
    errors.push(`El rol ${input.actorRole} no está autorizado para registrar o editar ${input.cap.title}.`);
  }

  if (input.sedeName !== undefined && !String(input.sedeName).trim()) {
    errors.push('Debe indicar la sede o sucursal asociada.');
  }
  if (input.disciplineOrService !== undefined && !String(input.disciplineOrService).trim()) {
    errors.push('Debe indicar el servicio o disciplina asociada.');
  }
  if (input.responsibleName !== undefined && !String(input.responsibleName).trim()) {
    errors.push('Debe indicar el responsable operativo asignado.');
  }

  for (const field of input.cap.fields) {
    if (!field.required) continue;
    const raw = input.payload[field.key];
    if (field.type === 'checkbox') {
      if (raw !== true) {
        errors.push(`Debe confirmar el campo obligatorio "${field.label}".`);
      }
    } else if (field.type === 'number') {
      if (raw === undefined || raw === null || raw === '' || !Number.isFinite(Number(raw))) {
        errors.push(`El campo numérico "${field.label}" es obligatorio.`);
      }
    } else if (!String(raw ?? '').trim()) {
      errors.push(`El campo "${field.label}" es obligatorio.`);
    }
  }

  const serializedText = JSON.stringify(input.payload || {});
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE8.test(serializedText)) {
    errors.push(
      'Bloqueado por seguridad clínica: los módulos comerciales/operativos de gimnasio no permiten diagnósticos médicos ni prescripciones automáticas.'
    );
  }

  const photo = input.photoReferenceUrl || String(input.payload.photoReferenceUrl || '');
  if (!isSafeHttpUrlStage8Pure(photo)) {
    errors.push('La referencia fotográfica debe ser una URL HTTPS válida (se rechazan data: y javascript:).');
  }

  if (input.isMinor && (!input.guardianVerified || !input.guardianConsentVerified)) {
    errors.push(
      'Protección de menores: requiere responsable legal verificado y consentimiento explícito del tutor.'
    );
  }

  return { ok: errors.length === 0, errors };
}

export function transitionStage8WorkflowPure(input: {
  record: Stage8Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; error?: string; record?: Stage8Record } {
  if (input.record.isLocked) {
    return {
      ok: false,
      error: 'Registro bloqueado tras cierre/aprobación. Agregue una enmienda aditiva.',
    };
  }
  const cap = getStage8Capability(input.record.ax08Code);
  if (!cap) return { ok: false, error: 'Función inexistente.' };
  if (!canWriteStage8RecordPure({ uid: input.actorUid, institutionId: input.record.institutionId, role: input.actorRole, ax02Code: input.actorAx02Code }, cap)) {
    return { ok: false, error: 'Rol sin permiso para cambiar el estado de este registro.' };
  }
  if (!cap.workflowStates.includes(input.nextStatus)) {
    return { ok: false, error: `Estado inválido para ${cap.title}: ${input.nextStatus}` };
  }

  const nowISO = new Date().toISOString();
  const isFinalApproved =
    input.nextStatus.includes('Aprobado') ||
    input.nextStatus.includes('Validado') ||
    input.nextStatus.includes('Bloqueado');

  return {
    ok: true,
    record: {
      ...input.record,
      status: input.nextStatus,
      leadershipApproved: input.record.leadershipApproved || isFinalApproved,
      approvedByName: isFinalApproved ? input.actorName : input.record.approvedByName,
      updatedAtISO: nowISO,
      history: [
        {
          id: `hist_${Date.now()}`,
          atISO: nowISO,
          actorUid: input.actorUid,
          actorName: input.actorName,
          actorRole: String(input.actorRole),
          action: 'TRANSICION_ESTADO',
          summary: `${input.record.status} → ${input.nextStatus}`,
        },
        ...input.record.history,
      ].slice(0, 30),
    },
  };
}

export function closeAndLockStage8RecordPure(input: {
  record: Stage8Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; error?: string; record?: Stage8Record } {
  if (input.record.isLocked) {
    return { ok: false, error: 'El registro ya se encuentra cerrado y bloqueado.' };
  }
  const cap = getStage8Capability(input.record.ax08Code);
  if (!cap || !cap.lockable) {
    return { ok: false, error: 'Esta capacidad no requiere bloqueo formal o no existe.' };
  }
  if (isDerivedViewerStage8Pure(input.actorAx02Code)) {
    return { ok: false, error: 'Perfil derivado de solo lectura no puede bloquear registros.' };
  }
  if (cap.requiresLeadershipApproval && !isLeadershipStage8Pure(String(input.actorRole), input.actorAx02Code)) {
    return { ok: false, error: 'Solo Dirección / Dueño de Gimnasio / Administración puede bloquear este registro.' };
  }
  if (!isGymOpsStaffStage8Pure(String(input.actorRole), input.actorAx02Code)) {
    return { ok: false, error: 'Rol sin permisos para cerrar y bloquear el registro.' };
  }

  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...input.record,
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: input.actorName,
      leadershipApproved: true,
      updatedAtISO: nowISO,
      history: [
        {
          id: `lock_${Date.now()}`,
          atISO: nowISO,
          actorUid: input.actorUid,
          actorName: input.actorName,
          actorRole: String(input.actorRole),
          action: 'CIERRE_BLOQUEO',
          summary: `Registro cerrado e inmovilizado por ${input.actorName}.`,
        },
        ...input.record.history,
      ].slice(0, 30),
    },
  };
}

export function appendStage8CorrectionPure(input: {
  record: Stage8Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  reason: string;
  correctionText: string;
}): { ok: boolean; error?: string; record?: Stage8Record } {
  if (isDerivedViewerStage8Pure(input.actorAx02Code) || !isGymOpsStaffStage8Pure(String(input.actorRole), input.actorAx02Code)) {
    return { ok: false, error: 'Rol sin permisos para emitir enmiendas aditivas.' };
  }
  const cap = getStage8Capability(input.record.ax08Code);
  if (cap?.requiresLeadershipApproval && !isLeadershipStage8Pure(String(input.actorRole), input.actorAx02Code)) {
    return { ok: false, error: 'Solo Dirección / Propiedad puede enmendar registros ejecutivos cerrados.' };
  }
  if (!input.reason.trim() || !input.correctionText.trim()) {
    return { ok: false, error: 'Debe especificar motivo y texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE8.test(input.correctionText)) {
    return { ok: false, error: 'Enmienda rechazada: no incluya diagnósticos médicos o tratamientos clínicos.' };
  }

  const nowISO = new Date().toISOString();
  const nextVersion = (input.record.versionNumber || 1) + 1;

  return {
    ok: true,
    record: {
      ...input.record,
      versionNumber: nextVersion,
      updatedAtISO: nowISO,
      corrections: [
        {
          id: `corr_${Date.now()}`,
          atISO: nowISO,
          actorUid: input.actorUid,
          actorName: input.actorName,
          actorRole: String(input.actorRole),
          reason: input.reason.trim(),
          correctionText: input.correctionText.trim(),
        },
        ...input.record.corrections,
      ].slice(0, 30),
      history: [
        {
          id: `hist_${Date.now()}`,
          atISO: nowISO,
          actorUid: input.actorUid,
          actorName: input.actorName,
          actorRole: String(input.actorRole),
          action: 'ENMIENDA_ADITIVA',
          summary: `v${nextVersion}: ${input.reason.trim()}`,
        },
        ...input.record.history,
      ].slice(0, 30),
    },
  };
}

export interface Stage8BatchRowInput {
  rowNumber: number;
  title?: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  payload: Record<string, unknown>;
}

export interface Stage8BatchPreviewResult {
  ax08Code: string;
  totalRows: number;
  validRows: Array<{ rowNumber: number; title: string; payload: Record<string, unknown>; summary: string }>;
  invalidRows: Array<{ rowNumber: number; title: string; errors: string[] }>;
}

export function buildStage8BatchPreviewPure(input: {
  ax08Code: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  rows: Stage8BatchRowInput[];
}): Stage8BatchPreviewResult {
  const cap = getStage8Capability(input.ax08Code);
  const validRows: Stage8BatchPreviewResult['validRows'] = [];
  const invalidRows: Stage8BatchPreviewResult['invalidRows'] = [];

  if (!cap) {
    return {
      ax08Code: input.ax08Code,
      totalRows: input.rows.length,
      validRows,
      invalidRows: input.rows.map((r) => ({
        rowNumber: r.rowNumber,
        title: r.title || `Fila ${r.rowNumber}`,
        errors: [`Código AX-08 desconocido: ${input.ax08Code}`],
      })),
    };
  }

  for (const row of input.rows) {
    const check = validateStage8DraftPure({
      cap,
      payload: row.payload,
      actorRole: input.actorRole,
      actorAx02Code: input.actorAx02Code,
      sedeName: row.sedeName || 'Sede Central',
      disciplineOrService: row.disciplineOrService || 'Gimnasio General',
      responsibleName: row.responsibleName || 'Encargado de Turno',
      isMinor: row.isMinor,
      guardianVerified: row.guardianVerified,
      guardianConsentVerified: row.guardianConsentVerified,
    });
    const label = row.title || String(Object.values(row.payload)[0] || `Registro #${row.rowNumber}`);
    if (check.ok) {
      const derived = computeStage8DerivedMetricsPure(cap.code, row.payload);
      validRows.push({
        rowNumber: row.rowNumber,
        title: label,
        payload: row.payload,
        summary: derived.summaryLabel,
      });
    } else {
      invalidRows.push({
        rowNumber: row.rowNumber,
        title: label,
        errors: check.errors,
      });
    }
  }

  return {
    ax08Code: cap.code,
    totalRows: input.rows.length,
    validRows,
    invalidRows,
  };
}

export function computeStage8AnalyticsPure(records: Stage8Record[]): {
  totalRecords: number;
  lockedCount: number;
  alertsCount: number;
  byCategory: Record<string, number>;
  auditProgressPct: number;
} {
  const byCategory: Record<string, number> = {};
  let lockedCount = 0;
  let alertsCount = 0;
  const coveredCodes = new Set<string>();

  for (const r of records) {
    byCategory[r.categoryId] = (byCategory[r.categoryId] || 0) + 1;
    if (r.isLocked) lockedCount += 1;
    if (r.derivedMetrics?.severity === 'alert' || r.derivedMetrics?.severity === 'warning') {
      alertsCount += 1;
    }
    coveredCodes.add(r.ax08Code);
  }

  return {
    totalRecords: records.length,
    lockedCount,
    alertsCount,
    byCategory,
    auditProgressPct: Math.round((coveredCodes.size / ATHLONIX_STAGE8_CAPABILITIES.length) * 100),
  };
}

export function buildMinimizedStage8ExportPure(
  records: Stage8Record[],
  viewer: Stage8ViewerContext
): Array<{
  codigo: string;
  categoria: string;
  sede: string;
  servicio: string;
  responsable: string;
  estado: string;
  bloqueado: string;
  resumenCalculado: string;
  actualizado: string;
  avisoAlcanceNoClinico: string;
}> {
  return records
    .map((r) => sanitizeStage8RecordForViewerPure(r, viewer))
    .filter((r): r is Stage8Record => Boolean(r))
    .map((r) => ({
      codigo: r.ax08Code,
      categoria: r.categoryId,
      sede: r.sedeName,
      servicio: r.disciplineOrService,
      responsable: r.responsibleName,
      estado: r.status,
      bloqueado: r.isLocked ? 'Sí' : 'No',
      resumenCalculado: r.derivedMetrics?.summaryLabel || '-',
      actualizado: r.updatedAtISO.slice(0, 10),
      avisoAlcanceNoClinico: STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
    }));
}

export function buildDevSeedStage8Records(institutionId: string): Stage8Record[] {
  const nowISO = '2026-12-10T10:30:00.000Z';
  const isApexGym = institutionId.includes('gym') || institutionId === 'inst_apex_gym';
  const sede = isApexGym ? 'Sucursal Palermo Smart Gym' : 'Sede Central · Gimnasio Anexado';
  const branch2 = isApexGym ? 'Sucursal Belgrano Boutique' : 'Anexo Polideportivo Norte';
  const ownerName = isApexGym ? 'Martín Echeverría (Dueño)' : 'Dirección General';

  const mk = (
    suffix: string,
    code: string,
    sedeName: string,
    service: string,
    responsibleName: string,
    status: string,
    payload: Record<string, unknown>,
    opts?: { isLocked?: boolean; isMinor?: boolean; guardianVerified?: boolean; guardianConsentVerified?: boolean }
  ): Stage8Record => {
    const cap = getStage8Capability(code)!;
    return {
      id: `ax08_dev_${institutionId}_${suffix}`,
      institutionId,
      ax08Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      disciplineOrService: service,
      responsibleName,
      status,
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(opts?.isMinor),
      guardianVerified: Boolean(opts?.guardianVerified),
      guardianConsentVerified: Boolean(opts?.guardianConsentVerified),
      leadershipApproved: status.includes('Aprobado') || status.includes('Validado') || Boolean(opts?.isLocked),
      isLocked: Boolean(opts?.isLocked),
      lockedAtISO: opts?.isLocked ? nowISO : undefined,
      lockedByName: opts?.isLocked ? ownerName : undefined,
      payload,
      derivedMetrics: computeStage8DerivedMetricsPure(cap.code, payload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h_${suffix}`,
          atISO: nowISO,
          actorUid: 'dev_seed_owner',
          actorName: ownerName,
          actorRole: isApexGym ? 'Dueño de Gimnasio' : 'Administrador',
          action: 'SEED_DEV',
          summary: `Registro inicial de desarrollo (${sedeName}).`,
        },
      ],
      createdByUid: 'dev_seed_owner',
      createdByName: ownerName,
      createdByRole: isApexGym ? 'Dueño de Gimnasio' : 'Administrador',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
  };

  return [
    mk('001', 'AX-08-006', sede, 'Capacidad Comercial de Sala', ownerName, 'Validado', {
      usableM2: isApexGym ? 540 : 320,
      simultaneousCap: isApexGym ? 95 : 55,
      weeklyVisitsPerMember: 3,
      activeMembersCurrent: isApexGym ? 640 : 310,
    }),
    mk('002', 'AX-08-011', sede, 'Operación Turno Mañana', 'Encargada Sofía Paz', 'Apertura Aprobada', {
      shiftName: 'Turno Mañana (06:30)',
      itemsVerifiedCount: 6,
      openingObs: 'Molinetes QR y clima a 20°C verificados sin desvíos.',
      emergencyKitOk: true,
    }),
    mk('003', 'AX-08-024', sede, 'Predicción Aforo Hora Pico', 'Coordinación Sala', 'Calculado', {
      targetDay: 'Lunes',
      timeWindow: '18:00-21:00',
      historicalAvgUsers: isApexGym ? 79 : 41,
      roomCapacity: isApexGym ? 90 : 55,
    }),
    mk('004', 'AX-08-033', branch2, 'Limpieza Vestuarios y Sala', 'Equipo Limpieza Turno Tarde', 'Publicado Hoy', {
      sectorDisplayed: 'Vestuarios Damas/Caballeros & Musculación',
      lastCleanedAt: '14:30',
      publicStatusLabel: 'Óptimo · Higienizado',
      nextScheduledCheck: '17:30',
    }),
    mk('005', 'AX-08-041', sede, 'Embudo Comercial · Leads', 'Asesora Camila Ríos', 'Visita Agendada', {
      prospectName: isApexGym ? 'Federico Altamirano' : 'Julián Ferreyra',
      contactChannel: 'Instagram / Redes Locales',
      preferredSchedule: 'Tarde-Noche Pico',
      assignedAdvisor: 'Camila Ríos',
    }),
    mk('006', 'AX-08-059', sede, 'Cambio de Plan Prorrateado', 'Recepción Mostrador', 'Calculado', {
      currentPlanFeeARS: 36000,
      newPlanFeeARS: 48000,
      daysRemainingInCycle: 18,
      memberName: isApexGym ? 'Valentina Cruz' : 'Santiago Morales',
    }),
    mk('007', 'AX-08-062', branch2, 'Salón Clases Grupales', ownerName, 'Calculado', {
      functionalSpace: 'Salón Boutique Clases & Funcional',
      spaceM2: 140,
      spaceRevenueARS: isApexGym ? 4200000 : 2100000,
      spaceDirectCostARS: isApexGym ? 1750000 : 980000,
    }),
    mk('008', 'AX-08-088', sede, 'Retención Preventiva', 'Recepción & Fidelización', 'Riesgo Moderado', {
      memberName: isApexGym ? 'Diego Santillán' : 'Ramiro Vega',
      daysSinceLastVisit: 13,
      baselineMonthlyVisits: 14,
      recentMonthlyVisits: 6,
      daysLatePayment: 0,
    }),
    mk(
      '009',
      'AX-08-097',
      sede,
      'Presupuesto Operativo Gym',
      ownerName,
      'En Ejecución',
      {
        gymBudgetArea: 'Mantenimiento Preventivo & Repuestos de Máquinas',
        budgetAssignedARS: isApexGym ? 950000 : 520000,
        actualSpentARS: isApexGym ? 870000 : 495000,
        periodLabel: '2026-12',
      },
      { isLocked: false }
    ),
  ];
}
