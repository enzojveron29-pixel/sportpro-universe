import {
  ATHLONIX_STAGE9_CAPABILITIES,
  type Ax09CapabilityProfile,
  type Ax09CategoryId,
  STAGE9_GYM_EXERCISES_CATALOG,
  STAGE9_LOCAL_ANALYTICS_NOTICE,
  STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE9_PROGRAM_TEMPLATES,
  type Stage9PrivacyTier,
  type Stage9ProtectionLevel,
  getStage9Capability,
} from '../data/athlonixStage9Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export { STAGE9_LOCAL_ANALYTICS_NOTICE, STAGE9_NON_CLINICAL_BOUNDARY_NOTICE };

export interface Stage9HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage9CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage9AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage9DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage9Record {
  id: string;
  institutionId: string;
  ax09Code: string;
  categoryId: Ax09CategoryId;
  sedeName: string;
  disciplineOrService: string;
  responsibleName: string;
  clientId?: string;
  clientName?: string;
  clientDniMasked?: string;
  clientUid?: string;
  status: string;
  privacyTier: Stage9PrivacyTier;
  protectionLevel: Stage9ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  leadershipApproved?: boolean;
  healthReferralRequired?: boolean;
  healthReferralTarget?: string;
  approvedByName?: string;
  photoReferenceUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage9DerivedMetrics;
  versionNumber: number;
  corrections: Stage9CorrectionEntry[];
  accessLogs: Stage9AccessLogEntry[];
  history: Stage9HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage9ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage9AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateTrainerOrHealthFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE9 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico)|prescripci[oó]n\s+m[eé]dica|tratamiento\s+farmacol[oó]gico|dieta\s+terap[eé]utica\s+autom[aá]tica|historia\s+cl[ií]nica\s+completa|receta\s+m[eé]dica|infiltraci[oó]n|antibi[oó]tico|antiinflamatorio\s+recetado)/i;

const LEADERSHIP_ROLES_STAGE9: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const TRAINER_STAFF_ROLES_STAGE9: string[] = [
  ...LEADERSHIP_ROLES_STAGE9,
  'Profesor',
  'Entrenador',
  'Preparador Físico',
  'Director Técnico (DT)',
];

const HEALTH_ROLES_STAGE9: string[] = [
  'Fisioterapeuta',
  'Nutricionista',
  'Superadmin',
];

const CLIENT_ROLES_STAGE9: string[] = [
  'Cliente',
  'Atleta/Deportista',
  'Alumno',
  'Usuario general',
];

export function isDerivedViewerStage9Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage9Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage9Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-001' || ax02Code === 'AX-02-002' || ax02Code === 'AX-02-009') {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE9.includes(role);
}

export function isHealthProfessionalStage9Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage9Pure(ax02Code)) return false;
  if (ax02Code && /^AX-02-0(4[0-9]|5[0-9])$/.test(ax02Code)) {
    return HEALTH_ROLES_STAGE9.includes(role);
  }
  return HEALTH_ROLES_STAGE9.includes(role);
}

export function isTrainerOrStaffStage9Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage9Pure(ax02Code)) return false;
  if (
    ax02Code &&
    /^AX-02-0(0[1-9]|1[0-9]|2[0-9]|3[0-9]|4[0-6])$/.test(ax02Code)
  ) {
    return true;
  }
  return TRAINER_STAFF_ROLES_STAGE9.includes(role);
}

export function maskDniStage9Pure(dni?: string): string {
  const clean = String(dni || '').replace(/\D/g, '');
  if (!clean) return '';
  if (clean.length <= 3) return '***';
  return `${'•'.repeat(clean.length - 3)}${clean.slice(-3)}`;
}

export function isSafeHttpsUrlStage9Pure(url?: string): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (/^(javascript:|data:|vbscript:)/i.test(trimmed)) return false;
  return /^https:\/\/.+/i.test(trimmed);
}

export function canWriteStage9RecordPure(
  viewer: Stage9ViewerContext,
  cap: Ax09CapabilityProfile
): boolean {
  if (isDerivedViewerStage9Pure(viewer.ax02Code)) return false;

  if (cap.protectionLevel === 'leadership_review' || cap.requiresLeadershipApproval) {
    return (
      isLeadershipStage9Pure(viewer.role, viewer.ax02Code) ||
      (cap.code === 'AX-09-095' && isTrainerOrStaffStage9Pure(viewer.role, viewer.ax02Code))
    );
  }

  if (cap.protectionLevel === 'health_referral_guarded') {
    return (
      isHealthProfessionalStage9Pure(viewer.role, viewer.ax02Code) ||
      isTrainerOrStaffStage9Pure(viewer.role, viewer.ax02Code)
    );
  }

  if (cap.privacyTier === 'member_self_report' || cap.code === 'AX-09-009' || cap.code === 'AX-09-065') {
    return (
      isTrainerOrStaffStage9Pure(viewer.role, viewer.ax02Code) ||
      CLIENT_ROLES_STAGE9.includes(String(viewer.role))
    );
  }

  return isTrainerOrStaffStage9Pure(viewer.role, viewer.ax02Code);
}

export function evaluateStage9AccessPure(
  record: Stage9Record,
  viewer: Stage9ViewerContext
): Stage9AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateTrainerOrHealthFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otra institución.',
    };
  }

  const isLeader = isLeadershipStage9Pure(viewer.role, viewer.ax02Code);
  const isTrainer = isTrainerOrStaffStage9Pure(viewer.role, viewer.ax02Code);
  const isHealth = isHealthProfessionalStage9Pure(viewer.role, viewer.ax02Code);
  const isDerived = isDerivedViewerStage9Pure(viewer.ax02Code);
  const isOwnRecord = Boolean(
    record.createdByUid === viewer.uid || (record.clientUid && record.clientUid === viewer.uid)
  );

  if (isDerived) {
    if (record.privacyTier === 'coach_development_private' || record.privacyTier === 'health_referral_restricted') {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateTrainerOrHealthFields: true,
        reason: 'Rol derivado AX-02-098 sin acceso a desarrollo privado ni derivaciones reservadas.',
      };
    }
    return {
      allowed: true,
      readOnly: true,
      redactedPrivateTrainerOrHealthFields: true,
    };
  }

  if (record.privacyTier === 'leadership_coaching_review') {
    if (!isLeader && !isOwnRecord) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateTrainerOrHealthFields: true,
        reason: 'Acceso reservado a Dirección/Gerencia o al entrenador titular del registro.',
      };
    }
    return {
      allowed: true,
      readOnly: Boolean(record.isLocked) || !isLeader,
      redactedPrivateTrainerOrHealthFields: false,
    };
  }

  if (record.privacyTier === 'coach_development_private') {
    if (!isLeader && !(isTrainer && isOwnRecord)) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateTrainerOrHealthFields: true,
        reason: 'Desarrollo profesional del entrenador reservado al titular y Dirección/RRHH.',
      };
    }
    return {
      allowed: true,
      readOnly: Boolean(record.isLocked),
      redactedPrivateTrainerOrHealthFields: false,
    };
  }

  if (record.privacyTier === 'health_referral_restricted') {
    if (!isHealth && !isTrainer && !isLeader) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateTrainerOrHealthFields: true,
        reason: 'Restricciones declaradas y derivaciones restringidas a Entrenador y Profesionales de Salud.',
      };
    }
    return {
      allowed: true,
      readOnly: Boolean(record.isLocked),
      redactedPrivateTrainerOrHealthFields: false,
    };
  }

  if (record.privacyTier === 'trainer_private_library') {
    if (!isTrainer && !isLeader) {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateTrainerOrHealthFields: true,
        reason: 'Biblioteca y notas internas exclusivas del equipo de entrenadores.',
      };
    }
    return {
      allowed: true,
      readOnly: Boolean(record.isLocked),
      redactedPrivateTrainerOrHealthFields: false,
    };
  }

  // trainer_client_shared | member_self_report
  if (record.isMinor && !record.guardianConsentVerified && !isTrainer && !isLeader) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateTrainerOrHealthFields: true,
      reason: 'Menor sin consentimiento verificado del responsable legal.',
    };
  }

  if (isTrainer || isLeader || isOwnRecord) {
    return {
      allowed: true,
      readOnly: Boolean(record.isLocked) || (!isTrainer && record.privacyTier === 'trainer_client_shared' && record.ax09Code !== 'AX-09-009' && record.ax09Code !== 'AX-09-065'),
      redactedPrivateTrainerOrHealthFields: false,
    };
  }

  // Fallback para clientes autenticados viendo guías educativas/biblioteca compartida o demos en portal dev
  if (CLIENT_ROLES_STAGE9.includes(String(viewer.role))) {
    const isSharedCatalogOrEdu = record.categoryId === '9.4' || record.categoryId === '9.9';
    return {
      allowed: isSharedCatalogOrEdu || record.privacyTier === 'trainer_client_shared',
      readOnly: !isOwnRecord,
      redactedPrivateTrainerOrHealthFields: !isOwnRecord,
    };
  }

  return {
    allowed: false,
    readOnly: true,
    redactedPrivateTrainerOrHealthFields: true,
    reason: 'Sin permisos institucionales suficientes para este registro AX-09.',
  };
}

export function sanitizeStage9RecordForViewerPure(
  record: Stage9Record,
  viewer: Stage9ViewerContext
): Stage9Record | null {
  const access = evaluateStage9AccessPure(record, viewer);
  if (!access.allowed) return null;
  if (!access.redactedPrivateTrainerOrHealthFields) return record;

  return {
    ...record,
    clientDniMasked: record.clientDniMasked ? '***' : undefined,
    payload: {
      ...record.payload,
      declaredLimit: record.payload.declaredLimit ? '[Restricción operativa activa]' : undefined,
    },
  };
}

// ============================================================================
// CALCULADORAS DETERMINÍSTICAS LOCALES (CERO IA PAGA)
// ============================================================================

export interface GeneratedProgramBlock {
  dayLabel: string;
  focus: string;
  exercises: Array<{
    name: string;
    equipment: string;
    sets: number;
    reps: string;
    targetRpe: number;
    restSec: number;
  }>;
}

export interface GeneratedProgramResult {
  programTitle: string;
  templateUsed: string;
  sessionsPerWeek: number;
  durationWeeks: number;
  targetRpeRange: string;
  blocks: GeneratedProgramBlock[];
  progressionRule: string;
  disclaimer: string;
}

export function generatePersonalizedProgramPure(params: {
  goal: string;
  level: 'Principiante' | 'Intermedio' | 'Avanzado';
  environment: 'Gimnasio Sala' | 'Casa / Poco Equipamiento' | 'Híbrido';
  daysPerWeek: number;
  durationWeeks?: number;
  avoidLowImpact?: boolean;
}): GeneratedProgramResult {
  const days = Math.max(2, Math.min(5, Math.round(params.daysPerWeek || 3)));
  const weeks = Math.max(4, Math.min(12, Math.round(params.durationWeeks || 6)));
  const homeOnly = params.environment === 'Casa / Poco Equipamiento';

  const matchingTpl =
    STAGE9_PROGRAM_TEMPLATES.find(
      (t) => t.environment === params.environment && t.level === params.level
    ) ||
    STAGE9_PROGRAM_TEMPLATES.find((t) => t.environment === params.environment) ||
    STAGE9_PROGRAM_TEMPLATES[0];

  const pool = STAGE9_GYM_EXERCISES_CATALOG.filter((ex) => {
    if (homeOnly && !ex.homeFriendly) return false;
    if (params.avoidLowImpact && !ex.lowImpactSafe) return false;
    return true;
  });

  const baseSets = params.level === 'Principiante' ? 3 : params.level === 'Intermedio' ? 4 : 4;
  const baseReps =
    params.goal.toLowerCase().includes('hipertrofia')
      ? '8-12'
      : params.goal.toLowerCase().includes('fuerza')
      ? '6-8'
      : '10-12';
  const targetRpe = params.level === 'Principiante' ? 6 : params.level === 'Intermedio' ? 7 : 8;
  const restSec = params.goal.toLowerCase().includes('fuerza') ? 120 : 75;

  const dayNames = ['Día A · Base Fuerza & Core', 'Día B · Tracción & Postura', 'Día C · Pierna & Metabólico', 'Día D · Torso & Estabilidad', 'Día E · Movilidad & Condición'];
  const blocks: GeneratedProgramBlock[] = [];

  for (let d = 0; d < days; d++) {
    const startIdx = (d * 2) % Math.max(1, pool.length);
    const chosen: Stage9ProgramBlockExercise[] = [];
    for (let k = 0; k < Math.min(5, pool.length); k++) {
      const ex = pool[(startIdx + k * 2) % pool.length];
      if (!chosen.some((c) => c.name === ex.name)) {
        chosen.push({
          name: ex.name,
          equipment: ex.equipmentType,
          sets: baseSets,
          reps: baseReps,
          targetRpe,
          restSec,
        });
      }
    }
    blocks.push({
      dayLabel: dayNames[d] || `Día ${d + 1}`,
      focus: params.goal || matchingTpl.goal,
      exercises: chosen,
    });
  }

  return {
    programTitle: `${params.goal || 'Programa PT'} · ${params.level} (${days}d/sem)`,
    templateUsed: matchingTpl.label,
    sessionsPerWeek: days,
    durationWeeks: weeks,
    targetRpeRange: `${Math.max(4, targetRpe - 1)}-${targetRpe}`,
    blocks,
    progressionRule:
      params.level === 'Principiante'
        ? 'Doble progresión conservadora: completar todas las reps con RPE <= 7 antes de subir 2.5 kg.'
        : 'Incremento progresivo +2.5% a +5% semanal durante 3 semanas y descarga del 30% en semana 4.',
    disclaimer: STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
  };
}

type Stage9ProgramBlockExercise = GeneratedProgramBlock['exercises'][number];

export interface SessionCompareResult {
  plannedVolumeKg: number;
  actualVolumeKg: number;
  tonnageDeltaPct: number;
  seriesAdherencePct: number;
  internalLoadUA: number;
  summary: string;
}

export function comparePlannedVsCompletedSessionPure(params: {
  plannedSets: number;
  completedSets: number;
  plannedReps: number;
  completedReps: number;
  plannedLoadKg: number;
  actualLoadKg: number;
  sessionRpe: number;
  durationMin: number;
}): SessionCompareResult {
  const pSets = Math.max(1, Number(params.plannedSets) || 1);
  const cSets = Math.max(0, Number(params.completedSets) || 0);
  const pReps = Math.max(1, Number(params.plannedReps) || 1);
  const cReps = Math.max(0, Number(params.completedReps) || 0);
  const pLoad = Math.max(0, Number(params.plannedLoadKg) || 0);
  const cLoad = Math.max(0, Number(params.actualLoadKg) || 0);
  const rpe = Math.max(1, Math.min(10, Number(params.sessionRpe) || 6));
  const dur = Math.max(5, Number(params.durationMin) || 45);

  const plannedVolumeKg = Math.round(pSets * pReps * Math.max(1, pLoad));
  const actualVolumeKg = Math.round(cSets * cReps * Math.max(1, cLoad));
  const tonnageDeltaPct =
    plannedVolumeKg > 0
      ? Number((((actualVolumeKg - plannedVolumeKg) / plannedVolumeKg) * 100).toFixed(1))
      : 0;
  const seriesAdherencePct = Math.min(125, Math.round((cSets / pSets) * 100));
  const internalLoadUA = Math.round(rpe * dur);

  return {
    plannedVolumeKg,
    actualVolumeKg,
    tonnageDeltaPct,
    seriesAdherencePct,
    internalLoadUA,
    summary: `Adherencia series ${seriesAdherencePct}% · Tonelaje ${actualVolumeKg} kg (${tonnageDeltaPct >= 0 ? '+' : ''}${tonnageDeltaPct}%) · Carga interna ${internalLoadUA} UA`,
  };
}

export function suggestAlternativeExercisesPure(params: {
  occupiedName?: string;
  movementPattern: string;
  availableEquipment?: string;
  homeOnly?: boolean;
  lowImpactOnly?: boolean;
}): Array<{
  name: string;
  equipmentType: string;
  level: string;
  setupCue: string;
  safetyWarning: string;
}> {
  const occ = (params.occupiedName || '').trim().toLowerCase();
  const matches = STAGE9_GYM_EXERCISES_CATALOG.filter((ex) => {
    if (ex.name.toLowerCase() === occ) return false;
    if (params.movementPattern && ex.movementPattern !== params.movementPattern) return false;
    if (params.homeOnly && !ex.homeFriendly) return false;
    if (params.lowImpactOnly && !ex.lowImpactSafe) return false;
    if (
      params.availableEquipment &&
      params.availableEquipment !== 'Todos' &&
      ex.equipmentType !== params.availableEquipment
    ) {
      return false;
    }
    return true;
  });

  const fallback =
    matches.length > 0
      ? matches
      : STAGE9_GYM_EXERCISES_CATALOG.filter(
          (ex) =>
            ex.name.toLowerCase() !== occ &&
            (!params.movementPattern || ex.movementPattern === params.movementPattern)
        );

  return fallback.slice(0, 4).map((ex) => ({
    name: ex.name,
    equipmentType: ex.equipmentType,
    level: ex.level,
    setupCue: ex.setupCue,
    safetyWarning: ex.safetyWarning,
  }));
}

export function computePersonalBestAndProgressionPure(params: {
  loadKg: number;
  reps: number;
  previousBest1RmKg?: number;
  prevCycleVolumeKg?: number;
  currCycleVolumeKg?: number;
  plannedSessionsWeek?: number;
  completedSessionsWeek?: number;
}): {
  estimated1RmKg: number;
  delta1RmKg: number;
  isNewPr: boolean;
  cycleDeltaPct: number;
  weeklyAdherencePct: number;
} {
  const load = Math.max(0, Number(params.loadKg) || 0);
  const reps = Math.max(1, Math.min(30, Number(params.reps) || 1));
  const estimated1RmKg = Number((load * (1 + reps / 30)).toFixed(1));
  const prevBest = Number(params.previousBest1RmKg || 0);
  const delta1RmKg = prevBest > 0 ? Number((estimated1RmKg - prevBest).toFixed(1)) : 0;
  const isNewPr = prevBest > 0 ? estimated1RmKg > prevBest : estimated1RmKg > 0;

  const prevVol = Math.max(0, Number(params.prevCycleVolumeKg) || 0);
  const currVol = Math.max(0, Number(params.currCycleVolumeKg) || 0);
  const cycleDeltaPct =
    prevVol > 0 ? Number((((currVol - prevVol) / prevVol) * 100).toFixed(1)) : 0;

  const pSes = Math.max(1, Number(params.plannedSessionsWeek) || 3);
  const cSes = Math.max(0, Number(params.completedSessionsWeek) || 0);
  const weeklyAdherencePct = Math.min(100, Math.round((cSes / pSes) * 100));

  return {
    estimated1RmKg,
    delta1RmKg,
    isNewPr,
    cycleDeltaPct,
    weeklyAdherencePct,
  };
}

export function adjustSessionByFatiguePure(params: {
  sleepHours: number;
  perceivedFatigue: number;
  reportedDiscomfort: boolean;
  plannedVolumeSets: number;
}): {
  volumeMultiplier: number;
  adjustedSets: number;
  maxRecommendedRpe: number;
  actionMode: 'Mantener Plan' | 'Reducir Volumen 25%' | 'Sesión Regenerativa / Derivar';
  requiresHealthReferral: boolean;
  recommendation: string;
} {
  const sleep = Math.max(0, Number(params.sleepHours) || 0);
  const fatigue = Math.max(1, Math.min(10, Number(params.perceivedFatigue) || 5));
  const sets = Math.max(1, Number(params.plannedVolumeSets) || 12);

  if (params.reportedDiscomfort || fatigue >= 9 || sleep <= 4) {
    const adjustedSets = Math.max(2, Math.round(sets * 0.5));
    return {
      volumeMultiplier: 0.5,
      adjustedSets,
      maxRecommendedRpe: 5,
      actionMode: 'Sesión Regenerativa / Derivar',
      requiresHealthReferral: Boolean(params.reportedDiscomfort),
      recommendation: params.reportedDiscomfort
        ? 'Molestia o señal declarada: reducir 50% volumen, omitir patrón afectado y derivar a Salud si persiste.'
        : 'Fatiga severa o descanso <4h: cambiar a movilidad suave (RPE <= 5) y priorizar recuperación.',
    };
  }

  if (fatigue >= 7 || sleep < 6) {
    const adjustedSets = Math.max(3, Math.round(sets * 0.75));
    return {
      volumeMultiplier: 0.75,
      adjustedSets,
      maxRecommendedRpe: 6,
      actionMode: 'Reducir Volumen 25%',
      requiresHealthReferral: false,
      recommendation: 'Descanso acotado o fatiga media-alta: bajar volumen 25% y topear intensidad en RPE 6.',
    };
  }

  return {
    volumeMultiplier: 1,
    adjustedSets: sets,
    maxRecommendedRpe: 8,
    actionMode: 'Mantener Plan',
    requiresHealthReferral: false,
    recommendation: 'Estado favorable para sostener la sesión planificada manteniendo técnica limpia.',
  };
}

export function evaluatePtPackageBalancePure(params: {
  totalSessions: number;
  consumedSessions: number;
  lateCancelsCount?: number;
  noticeHours?: number;
}): {
  remainingSessions: number;
  completionPct: number;
  isLowBalance: boolean;
  cancelPolicyResult: 'En término (no consume)' | 'Fuera de término (<12h)';
} {
  const total = Math.max(1, Number(params.totalSessions) || 1);
  const consumed = Math.max(0, Number(params.consumedSessions) || 0) + Math.max(0, Number(params.lateCancelsCount) || 0);
  const remainingSessions = Math.max(0, total - consumed);
  const completionPct = Math.min(100, Math.round((consumed / total) * 100));
  const notice = Number(params.noticeHours ?? 24);

  return {
    remainingSessions,
    completionPct,
    isLowBalance: remainingSessions <= 2,
    cancelPolicyResult: notice < 12 ? 'Fuera de término (<12h)' : 'En término (no consume)',
  };
}

export function computeCoachCompetencySummaryPure(params: {
  techniqueScore?: number;
  programmingScore?: number;
  communicationScore?: number;
  safetyScore?: number;
  avgCsat?: number;
}): {
  competencyAvg: number;
  tierLabel: string;
} {
  const t = Number(params.techniqueScore || 4);
  const p = Number(params.programmingScore || 4);
  const c = Number(params.communicationScore || 4);
  const s = Number(params.safetyScore || 4.5);
  const csat = Number(params.avgCsat || 0);
  const avg =
    csat > 0
      ? Number(((t + p + c + s + csat) / 5).toFixed(2))
      : Number(((t + p + c + s) / 4).toFixed(2));
  const tierLabel = avg >= 4.4 ? 'Referente Senior PT' : avg >= 3.7 ? 'Consolidado' : 'En Acompañamiento';
  return { competencyAvg: avg, tierLabel };
}

export function computeStage9DerivedMetricsPure(
  ax09Code: string,
  payload: Record<string, unknown>
): Stage9DerivedMetrics {
  const cap = getStage9Capability(ax09Code);

  if (ax09Code === 'AX-09-011' || ax09Code === 'AX-09-013') {
    const res = generatePersonalizedProgramPure({
      goal: String(payload.goal || 'Fuerza Base'),
      level: (String(payload.level || 'Principiante') as 'Principiante' | 'Intermedio' | 'Avanzado'),
      environment: (String(payload.environment || (ax09Code === 'AX-09-013' ? 'Casa / Poco Equipamiento' : 'Gimnasio Sala')) as 'Gimnasio Sala' | 'Casa / Poco Equipamiento' | 'Híbrido'),
      daysPerWeek: Number(payload.daysPerWeek || 3),
      durationWeeks: Number(payload.durationWeeks || 6),
      avoidLowImpact: Boolean(payload.noiseConstraint),
    });
    return {
      severity: 'ok',
      summaryLabel: `${res.programTitle} · ${res.blocks.length} días/sem · RPE ${res.targetRpeRange}`,
      computedValues: {
        sessionsPerWeek: res.sessionsPerWeek,
        durationWeeks: res.durationWeeks,
        exercisesPerDay: res.blocks[0]?.exercises.length || 0,
      },
      disclaimer: STAGE9_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax09Code === 'AX-09-022' || ax09Code === 'AX-09-023' || ax09Code === 'AX-09-030') {
    const comp = comparePlannedVsCompletedSessionPure({
      plannedSets: Number(payload.plannedSets || 12),
      completedSets: Number(payload.completedSets || 12),
      plannedReps: Number(payload.plannedReps || 10),
      completedReps: Number(payload.completedReps || 10),
      plannedLoadKg: Number(payload.plannedLoadKg || payload.actualLoadKg || 40),
      actualLoadKg: Number(payload.actualLoadKg || 40),
      sessionRpe: Number(payload.sessionRpe || 7),
      durationMin: Number(payload.actualDurationMin || 50),
    });
    return {
      severity: comp.seriesAdherencePct < 75 ? 'warning' : 'ok',
      summaryLabel: comp.summary,
      computedValues: {
        actualVolumeKg: comp.actualVolumeKg,
        seriesAdherencePct: comp.seriesAdherencePct,
        internalLoadUA: comp.internalLoadUA,
      },
      disclaimer: STAGE9_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax09Code === 'AX-09-036' || ax09Code === 'AX-09-037' || ax09Code === 'AX-09-078') {
    const alts = suggestAlternativeExercisesPure({
      occupiedName: String(payload.occupiedMachineOrExercise || ''),
      movementPattern: String(payload.movementPattern || payload.sensitivePattern || 'Dominante de Rodilla'),
      availableEquipment: String(payload.availableEquipment || payload.equipmentFilter || 'Todos'),
      homeOnly: Boolean(payload.homeOnly),
      lowImpactOnly: Boolean(payload.lowImpactOnly || ax09Code === 'AX-09-078'),
    });
    return {
      severity: 'ok',
      summaryLabel: alts.length > 0 ? `Alternativa sugerida: ${alts[0].name} (${alts[0].equipmentType})` : 'Sin alternativas exactas; ajustar patrón',
      computedValues: {
        alternativesCount: alts.length,
        topAlternative: alts[0]?.name || 'Variante guiada',
      },
      disclaimer: STAGE9_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax09Code === 'AX-09-041' || ax09Code === 'AX-09-043' || ax09Code === 'AX-09-044') {
    const prog = computePersonalBestAndProgressionPure({
      loadKg: Number(payload.loadKg || 50),
      reps: Number(payload.reps || 8),
      previousBest1RmKg: Number(payload.previousBest1RmKg || 0),
      prevCycleVolumeKg: Number(payload.prevCycleVolumeKg || 0),
      currCycleVolumeKg: Number(payload.currCycleVolumeKg || 0),
      plannedSessionsWeek: Number(payload.plannedSessionsWeek || 3),
      completedSessionsWeek: Number(payload.completedSessionsWeek || 3),
    });
    const summaryLabel =
      ax09Code === 'AX-09-041'
        ? `1RM est. ${prog.estimated1RmKg} kg ${prog.isNewPr ? '(Nuevo PR)' : ''}`
        : ax09Code === 'AX-09-043'
        ? `Delta ciclo: ${prog.cycleDeltaPct >= 0 ? '+' : ''}${prog.cycleDeltaPct}%`
        : `Adherencia semanal: ${prog.weeklyAdherencePct}%`;
    return {
      severity: ax09Code === 'AX-09-044' && prog.weeklyAdherencePct < 60 ? 'warning' : 'ok',
      summaryLabel,
      computedValues: {
        estimated1RmKg: prog.estimated1RmKg,
        cycleDeltaPct: prog.cycleDeltaPct,
        weeklyAdherencePct: prog.weeklyAdherencePct,
      },
      disclaimer: STAGE9_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax09Code === 'AX-09-054' || ax09Code === 'AX-09-059') {
    const pack = evaluatePtPackageBalancePure({
      totalSessions: Number(payload.totalSessions || 12),
      consumedSessions: Number(payload.consumedSessions || 0),
      lateCancelsCount: Number(payload.lateCancelsCount || 0),
      noticeHours: Number(payload.noticeHours ?? 24),
    });
    return {
      severity: pack.isLowBalance ? 'warning' : 'ok',
      summaryLabel:
        ax09Code === 'AX-09-059'
          ? `Saldo pack: ${pack.remainingSessions} restantes (${pack.completionPct}% uso)`
          : `${pack.cancelPolicyResult}`,
      computedValues: {
        remainingSessions: pack.remainingSessions,
        completionPct: pack.completionPct,
      },
      disclaimer: STAGE9_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (ax09Code === 'AX-09-077') {
    const adj = adjustSessionByFatiguePure({
      sleepHours: Number(payload.sleepHours || 7),
      perceivedFatigue: Number(payload.perceivedFatigue || 5),
      reportedDiscomfort: Boolean(payload.reportedDiscomfort),
      plannedVolumeSets: Number(payload.plannedVolumeSets || 12),
    });
    return {
      severity: adj.requiresHealthReferral ? 'alert' : adj.volumeMultiplier < 1 ? 'warning' : 'ok',
      summaryLabel: `${adj.actionMode} · ${adj.adjustedSets} series máx (RPE <= ${adj.maxRecommendedRpe})`,
      computedValues: {
        adjustedSets: adj.adjustedSets,
        maxRecommendedRpe: adj.maxRecommendedRpe,
        requiresHealthReferral: adj.requiresHealthReferral,
      },
      disclaimer: STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
    };
  }

  if (ax09Code === 'AX-09-091' || ax09Code === 'AX-09-095' || ax09Code === 'AX-09-099' || ax09Code === 'AX-09-100') {
    const comp = computeCoachCompetencySummaryPure({
      techniqueScore: Number(payload.techniqueScore || payload.claritySelfScore || 4.5),
      programmingScore: Number(payload.programmingScore || 4.4),
      communicationScore: Number(payload.communicationScore || 4.6),
      safetyScore: Number(payload.safetyScore || payload.safetySelfScore || 4.8),
      avgCsat: Number(payload.avgCsat || 0),
    });
    return {
      severity: comp.competencyAvg < 3.6 ? 'warning' : 'ok',
      summaryLabel: `Índice PT ${comp.competencyAvg}/5 · ${comp.tierLabel}`,
      computedValues: {
        competencyAvg: comp.competencyAvg,
        tierLabel: comp.tierLabel,
      },
      disclaimer: STAGE9_LOCAL_ANALYTICS_NOTICE,
    };
  }

  const flagged = Boolean(payload.hasRedFlag || payload.reportedDiscomfort || payload.reportedSign);
  return {
    severity: flagged ? 'alert' : 'ok',
    summaryLabel: flagged
      ? `${cap?.code || ax09Code} · Alerta física reportada -> derivación a Salud`
      : `${cap?.code || ax09Code} · Operativo en seguimiento`,
    computedValues: {
      flagged,
    },
    disclaimer: STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
  };
}

export function validateStage9DraftPure(params: {
  cap: Ax09CapabilityProfile;
  payload: Record<string, unknown>;
  actorRole: SportProRole;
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

  if (!params.sedeName?.trim()) errors.push('Debe indicar la sede o modalidad de atención.');
  if (!params.responsibleName?.trim()) errors.push('Debe asignar un profesional o responsable.');

  if (isDerivedViewerStage9Pure(params.actorAx02Code)) {
    errors.push('El rol derivado AX-02-098 es de solo lectura en AX-09.');
  }

  if (
    params.cap.requiresLeadershipApproval &&
    !isLeadershipStage9Pure(params.actorRole, params.actorAx02Code)
  ) {
    errors.push(`La función ${params.cap.code} requiere rol de Dirección o Gerencia del Gimnasio.`);
  }

  const serializedPayload = JSON.stringify(params.payload || {});
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE9.test(serializedPayload)) {
    errors.push(
      'Bloqueo profesional: no se permiten diagnósticos médicos, prescripciones farmacológicas ni dietas terapéuticas automáticas en Entrenamiento Personal. Utilice derivación a Salud.'
    );
  }

  const urlToCheck = params.photoReferenceUrl || String(params.payload.photoReferenceUrl || params.payload.demoVideoUrl || '');
  if (urlToCheck && !isSafeHttpsUrlStage9Pure(urlToCheck)) {
    errors.push('Solo se permiten URLs HTTPS válidas para videos o referencias visuales (se rechazan data:/javascript:).');
  }

  const minorActive = Boolean(params.isMinor);
  const guardianOk = Boolean(params.guardianVerified) && Boolean(params.guardianConsentVerified);
  if (minorActive && !guardianOk) {
    errors.push('Para clientes menores de edad es obligatorio verificar responsable legal y consentimiento firmado.');
  }

  for (const field of params.cap.fields) {
    if (!field.required) continue;
    const rawVal = params.payload[field.key];
    if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') {
      errors.push(`El campo "${field.label}" es obligatorio para ${params.cap.code}.`);
    }
  }

  return { ok: errors.length === 0, errors };
}

export function transitionStage9WorkflowPure(params: {
  record: Stage9Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage9Record; error?: string } {
  if (params.record.isLocked) {
    return { ok: false, error: 'El registro se encuentra cerrado y bloqueado. Use enmienda aditiva.' };
  }
  const cap = getStage9Capability(params.record.ax09Code);
  if (!cap) return { ok: false, error: 'Capacidad AX-09 no reconocida.' };
  if (!canWriteStage9RecordPure({ uid: params.actorUid, institutionId: params.record.institutionId, role: params.actorRole, ax02Code: params.actorAx02Code }, cap)) {
    return { ok: false, error: 'El rol actual no posee permisos para cambiar el estado.' };
  }

  const nowISO = new Date().toISOString();
  const next: Stage9Record = {
    ...params.record,
    status: params.nextStatus,
    versionNumber: params.record.versionNumber + 1,
    updatedAtISO: nowISO,
    history: [
      {
        id: `hist9_${Date.now()}`,
        atISO: nowISO,
        actorUid: params.actorUid,
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: 'CAMBIO_ESTADO',
        summary: `Estado actualizado de "${params.record.status}" a "${params.nextStatus}"`,
      },
      ...params.record.history,
    ].slice(0, 30),
  };
  return { ok: true, record: next };
}

export function closeAndLockStage9RecordPure(params: {
  record: Stage9Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage9Record; error?: string } {
  const cap = getStage9Capability(params.record.ax09Code);
  if (!cap) return { ok: false, error: 'Capacidad AX-09 inválida.' };

  if (cap.requiresLeadershipApproval && !isLeadershipStage9Pure(params.actorRole, params.actorAx02Code)) {
    return { ok: false, error: 'Solo Dirección/Gerencia puede cerrar y bloquear esta capacidad.' };
  }
  if (!isTrainerOrStaffStage9Pure(params.actorRole, params.actorAx02Code)) {
    return { ok: false, error: 'Solo Entrenador o Dirección puede cerrar y bloquear registros PT.' };
  }
  if (params.record.isLocked) {
    return { ok: false, error: 'El registro ya se encuentra bloqueado.' };
  }

  const nowISO = new Date().toISOString();
  const lastState = cap.workflowStates[cap.workflowStates.length - 1] || 'Cerrado';
  return {
    ok: true,
    record: {
      ...params.record,
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: params.actorName,
      leadershipApproved: isLeadershipStage9Pure(params.actorRole, params.actorAx02Code) ? true : params.record.leadershipApproved,
      status: lastState,
      versionNumber: params.record.versionNumber + 1,
      updatedAtISO: nowISO,
      history: [
        {
          id: `lock9_${Date.now()}`,
          atISO: nowISO,
          actorUid: params.actorUid,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: 'CIERRE_Y_BLOQUEO',
          summary: `Registro bloqueado por ${params.actorName}. Solo admite enmiendas aditivas.`,
        },
        ...params.record.history,
      ].slice(0, 30),
    },
  };
}

export function appendStage9CorrectionPure(params: {
  record: Stage9Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02Code?: string;
  reason: string;
  correctionText: string;
}): { ok: boolean; record?: Stage9Record; error?: string } {
  if (!params.reason.trim() || !params.correctionText.trim()) {
    return { ok: false, error: 'Debe especificar motivo y texto de la enmienda aditiva.' };
  }
  if (!isTrainerOrStaffStage9Pure(params.actorRole, params.actorAx02Code)) {
    return { ok: false, error: 'Solo Entrenador o Dirección puede agregar enmiendas aditivas.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE9.test(params.correctionText)) {
    return { ok: false, error: 'La enmienda no puede contener diagnósticos médicos ni prescripciones.' };
  }

  const nowISO = new Date().toISOString();
  const entry: Stage9CorrectionEntry = {
    id: `corr9_${Date.now()}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    reason: params.reason.trim().slice(0, 140),
    correctionText: params.correctionText.trim().slice(0, 600),
  };

  return {
    ok: true,
    record: {
      ...params.record,
      versionNumber: params.record.versionNumber + 1,
      updatedAtISO: nowISO,
      corrections: [entry, ...params.record.corrections].slice(0, 25),
      history: [
        {
          id: `hc9_${Date.now()}`,
          atISO: nowISO,
          actorUid: params.actorUid,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: 'ENMIENDA_ADITIVA',
          summary: `Enmienda v${params.record.versionNumber + 1}: ${entry.reason}`,
        },
        ...params.record.history,
      ].slice(0, 30),
    },
  };
}

export interface Stage9BatchRowInput {
  title: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  clientName?: string;
  payload?: Record<string, unknown>;
}

export interface Stage9BatchPreviewResult {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  validRows: Array<{ rowNumber: number; title: string; payload: Record<string, unknown> }>;
  invalidRows: Array<{ rowNumber: number; title: string; errors: string[] }>;
}

export function buildStage9BatchPreviewPure(params: {
  ax09Code: string;
  actorRole: SportProRole;
  actorAx02Code?: string;
  rows: Stage9BatchRowInput[];
}): Stage9BatchPreviewResult {
  const cap = getStage9Capability(params.ax09Code);
  const validRows: Stage9BatchPreviewResult['validRows'] = [];
  const invalidRows: Stage9BatchPreviewResult['invalidRows'] = [];

  (params.rows || []).forEach((row, idx) => {
    if (!cap) {
      invalidRows.push({ rowNumber: idx + 1, title: row.title || 'Sin título', errors: ['Código AX-09 inválido'] });
      return;
    }
    const payload = { ...(row.payload || {}), sedeName: row.sedeName || 'Sede Central', clientName: row.clientName || '' };
    const check = validateStage9DraftPure({
      cap,
      payload,
      actorRole: params.actorRole,
      actorAx02Code: params.actorAx02Code,
      sedeName: row.sedeName || 'Sede Central',
      disciplineOrService: row.disciplineOrService || 'Entrenamiento Personal',
      responsibleName: row.responsibleName || 'Entrenador Titular',
    });
    if (check.ok) {
      validRows.push({ rowNumber: idx + 1, title: row.title || cap.title, payload });
    } else {
      invalidRows.push({ rowNumber: idx + 1, title: row.title || cap.title, errors: check.errors });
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

export function computeStage9AnalyticsPure(records: Stage9Record[]): {
  totalRecords: number;
  lockedCount: number;
  referralCount: number;
  byCategory: Record<string, number>;
  avgAdherencePct: number;
} {
  const byCategory: Record<string, number> = {};
  let lockedCount = 0;
  let referralCount = 0;
  let adhSum = 0;
  let adhN = 0;

  for (const r of records) {
    byCategory[r.categoryId] = (byCategory[r.categoryId] || 0) + 1;
    if (r.isLocked) lockedCount += 1;
    if (r.healthReferralRequired) referralCount += 1;
    const val = Number(r.derivedMetrics?.computedValues?.weeklyAdherencePct ?? r.derivedMetrics?.computedValues?.seriesAdherencePct ?? 0);
    if (val > 0) {
      adhSum += val;
      adhN += 1;
    }
  }

  return {
    totalRecords: records.length,
    lockedCount,
    referralCount,
    byCategory,
    avgAdherencePct: adhN > 0 ? Math.round(adhSum / adhN) : 88,
  };
}

export interface MinimizedStage9ExportRow {
  codigo: string;
  categoria: string;
  sede: string;
  cliente: string;
  dniEnmascarado: string;
  responsable: string;
  estado: string;
  bloqueado: string;
  resumenCalculado: string;
  actualizado: string;
  avisoAlcanceNoClinico: string;
}

export function buildMinimizedStage9ExportPure(
  records: Stage9Record[],
  viewer: Stage9ViewerContext
): MinimizedStage9ExportRow[] {
  return records
    .map((r) => sanitizeStage9RecordForViewerPure(r, viewer))
    .filter((r): r is Stage9Record => Boolean(r))
    .map((r) => ({
      codigo: r.ax09Code,
      categoria: r.categoryId,
      sede: r.sedeName,
      cliente: r.clientName || 'Carácter Institucional',
      dniEnmascarado: r.clientDniMasked ? maskDniStage9Pure(r.clientDniMasked) : 'N/A',
      responsable: r.responsibleName,
      estado: r.status,
      bloqueado: r.isLocked ? 'Sí (Bloqueado)' : 'No',
      resumenCalculado: r.derivedMetrics?.summaryLabel || String(r.payload.programTitle || r.status),
      actualizado: r.updatedAtISO.slice(0, 10),
      avisoAlcanceNoClinico: 'Alcance operativo PT no clínico · Cero IA paga',
    }));
}

export function buildDevSeedStage9Records(institutionId: string): Stage9Record[] {
  const nowISO = new Date().toISOString();
  const baseRecords: Array<{
    id: string;
    code: string;
    sedeName: string;
    clientName: string;
    clientUid?: string;
    status: string;
    isMinor?: boolean;
    guardianVerified?: boolean;
    guardianConsentVerified?: boolean;
    healthReferralRequired?: boolean;
    payload: Record<string, unknown>;
  }> = [
    {
      id: `${institutionId}_ax09_001`,
      code: 'AX-09-001',
      sedeName: 'Sede Central',
      clientName: 'Sofía Martínez',
      clientUid: 'dev_client_sofia',
      status: 'Objetivos Acordados',
      payload: {
        primaryGoal: 'Fuerza Base',
        secondaryGoal: 'Mejorar postura lumbar de oficina',
        horizonWeeks: 8,
        motivationNotes: 'Busca entrenar 3 veces por semana sin dolores de espalda baja.',
      },
    },
    {
      id: `${institutionId}_ax09_011`,
      code: 'AX-09-011',
      sedeName: 'Sede Central',
      clientName: 'Sofía Martínez',
      clientUid: 'dev_client_sofia',
      status: 'Asignado al Cliente',
      payload: {
        goal: 'Fuerza Base',
        level: 'Principiante',
        environment: 'Gimnasio Sala',
        daysPerWeek: 3,
        durationWeeks: 6,
        programTitle: 'Adaptación Fuerza Base 3D/Sem',
      },
    },
    {
      id: `${institutionId}_ax09_030`,
      code: 'AX-09-030',
      sedeName: 'Sede Central',
      clientName: 'Mateo Valenzuela',
      clientUid: 'dev_client_mateo',
      status: 'Validado',
      payload: {
        plannedSets: 16,
        completedSets: 15,
        plannedReps: 10,
        completedReps: 10,
        plannedLoadKg: 55,
        actualLoadKg: 57.5,
        sessionRpe: 7,
        actualDurationMin: 52,
      },
    },
    {
      id: `${institutionId}_ax09_037`,
      code: 'AX-09-037',
      sedeName: 'Sala Musculación Norte',
      clientName: 'Sala Abierta',
      status: 'Alternativa Seleccionada',
      payload: {
        occupiedMachineOrExercise: 'Prensa de Piernas 45° en Máquina',
        movementPattern: 'Dominante de Rodilla',
        availableEquipment: 'Peso Libre',
        lowImpactOnly: true,
      },
    },
    {
      id: `${institutionId}_ax09_041`,
      code: 'AX-09-041',
      sedeName: 'Sede Central',
      clientName: 'Lucas Fernández',
      status: 'Nuevo PR',
      payload: {
        exerciseName: 'Sentadilla Goblet con Mancuerna',
        loadKg: 32,
        reps: 10,
        previousBest1RmKg: 38,
      },
    },
    {
      id: `${institutionId}_ax09_059`,
      code: 'AX-09-059',
      sedeName: 'Sede Central',
      clientName: 'Camila Pereyra',
      status: 'Pack Vigente',
      payload: {
        packageName: 'Pack 12 Sesiones PT Individual',
        totalSessions: 12,
        consumedSessions: 7,
        lateCancelsCount: 0,
        expiresAtISO: '2027-02-28',
      },
    },
    {
      id: `${institutionId}_ax09_062`,
      code: 'AX-09-062',
      sedeName: 'Entrenamiento Remoto',
      clientName: 'Sofía Martínez',
      clientUid: 'dev_client_sofia',
      status: 'Completado Remoto',
      payload: {
        workoutTitle: 'Día B · Casa Bandas y Core',
        completedPct: 100,
        sessionRpe: 6,
      },
    },
    {
      id: `${institutionId}_ax09_077`,
      code: 'AX-09-077',
      sedeName: 'Sede Central',
      clientName: 'Jorge Ramírez (Adulto Mayor)',
      status: 'Sesión Ajustada',
      healthReferralRequired: false,
      payload: {
        sleepHours: 5.5,
        perceivedFatigue: 7,
        reportedDiscomfort: false,
        plannedVolumeSets: 12,
      },
    },
    {
      id: `${institutionId}_ax09_099`,
      code: 'AX-09-099',
      sedeName: 'Sede Central',
      clientName: 'Prof. Lucía Fernández',
      status: 'Evaluado',
      payload: {
        techniqueScore: 4.8,
        programmingScore: 4.6,
        communicationScore: 4.9,
        safetyScore: 5,
      },
    },
  ];

  return baseRecords.map((item) => {
    const cap = getStage9Capability(item.code)!;
    return {
      id: item.id,
      institutionId,
      ax09Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: item.sedeName,
      disciplineOrService: 'Entrenamiento Personal',
      responsibleName: 'Prof. Lucía Fernández',
      clientName: item.clientName,
      clientUid: item.clientUid,
      clientDniMasked: '•••••412',
      status: item.status,
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(item.isMinor),
      guardianVerified: Boolean(item.guardianVerified),
      guardianConsentVerified: Boolean(item.guardianConsentVerified),
      leadershipApproved: false,
      healthReferralRequired: Boolean(item.healthReferralRequired),
      isLocked: false,
      payload: item.payload,
      derivedMetrics: computeStage9DerivedMetricsPure(cap.code, item.payload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `seed9_${item.id}`,
          atISO: nowISO,
          actorUid: 'seed_trainer_lucia',
          actorName: 'Prof. Lucía Fernández',
          actorRole: 'Profesor',
          action: 'SEMILLA_DESARROLLO',
          summary: `${cap.code} inicializado para datos de desarrollo (${institutionId})`,
        },
      ],
      createdByUid: 'seed_trainer_lucia',
      createdByName: 'Prof. Lucía Fernández',
      createdByRole: 'Profesor',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
  });
}
