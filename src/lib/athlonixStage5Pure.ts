import { isAx02ClinicalAuthorized } from '../data/athlonixRoleCatalog.ts';
import {
  type Ax05CapabilityProfile,
  type Ax05CategoryId,
  type Ax05ClinicalProtectionLevel,
  type Ax05PrivacyTier,
  STAGE5_BODY_MAP_ZONES,
  STAGE5_CONSENT_TEMPLATES,
  STAGE5_REGION_ROUTES,
  getStage5Capability,
} from '../data/athlonixStage5Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  computeDeterministicIdempotencyKeyPure,
} from './athlonixValidation.ts';

export interface Stage5HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  previousValue?: string;
  newValue?: string;
  note?: string;
}

export interface Stage5ClinicalVersionEntry {
  versionNumber: number;
  atISO: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  changeSummary: string;
  snapshotText: string;
}

export interface Stage5ClinicalCorrectionEntry {
  id: string;
  atISO: string;
  targetVersion: number;
  authorUid: string;
  authorName: string;
  authorRole: string;
  reason: string;
  addendumText: string;
}

export interface Stage5AccessLogEntry {
  id: string;
  atISO: string;
  recordId: string;
  ax05Code: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: 'read' | 'export_minimized' | 'write' | 'lock' | 'correction' | 'denied';
  purpose?: string;
}

export interface Stage5Record {
  id: string;
  institutionId: string;
  ax05Code: string; // 'AX-05-001' .. 'AX-05-100'
  categoryId: Ax05CategoryId;
  title: string;
  status: string;
  privacyTier: Ax05PrivacyTier;
  clinicalProtectionLevel: Ax05ClinicalProtectionLevel;
  sedeId?: string;
  sedeName?: string;
  discipline?: string;
  categoryName?: string;
  personId?: string;
  personName?: string;
  personDniMasked?: string;
  linkedUserId?: string;
  guardianUids: string[];
  isMinorSubject: boolean;
  guardianConsentVerified: boolean;
  coordinatorApproved: boolean;
  treatingClinicianUid?: string;
  treatingClinicianName?: string;
  authorizedClinicianUids?: string[];
  responsibleUid: string;
  responsibleName: string;
  responsibleRole: string;
  ownerUid: string;
  isLocked: boolean;
  lockedAtISO?: string;
  lockedByUid?: string;
  lockedByName?: string;
  retentionUntilISO?: string;
  payload: Record<string, string | number | boolean>;
  derivedSummary?: Record<string, string | number | boolean>;
  clinicalPrivateNotes?: string;
  functionalRestrictionsSummary?: string;
  externalReportUrl?: string;
  safetyNotice?: string;
  idempotencyKey?: string;
  isDevSeed?: boolean;
  versionHistory: Stage5ClinicalVersionEntry[];
  corrections: Stage5ClinicalCorrectionEntry[];
  accessLogs: Stage5AccessLogEntry[];
  history: Stage5HistoryEntry[];
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage5AccessCheckResult {
  allowed: boolean;
  reason?: string;
  redactedClinical: boolean;
  canEditClinical: boolean;
  canEditRecord: boolean;
}

export interface Stage5ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  safetyNotice: string;
}

export interface Stage5DerivedMetrics {
  headline: string;
  badge: string;
  severity: 'ok' | 'warning' | 'alert';
  details: Array<{ label: string; value: string }>;
  raw: Record<string, string | number | boolean>;
  recommendation?: string;
}

export interface Stage5BatchRowInput {
  title: string;
  personId?: string;
  personName?: string;
  linkedUserId?: string;
  categoryName?: string;
  isMinorSubject?: boolean;
  guardianConsentVerified?: boolean;
  coordinatorApproved?: boolean;
  payload: Record<string, string | number | boolean>;
}

export interface Stage5BatchPreviewRow {
  rowNumber: number;
  title: string;
  personName?: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface Stage5BatchPreviewResult {
  ax05Code: string;
  institutionId: string;
  idempotencyKey: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  rows: Stage5BatchPreviewRow[];
}

const LEADERSHIP_ROLES: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const HEALTH_BASE_ROLES: SportProRole[] = ['Fisioterapeuta', 'Nutricionista'];
const COACH_PF_ROLES: SportProRole[] = ['Preparador Físico', 'Director Técnico (DT)', 'Entrenador', 'Profesor'];

export function isKineClinicalAuthorStage5Pure(
  baseRole: SportProRole,
  ax02RoleCode?: string
): boolean {
  if (ax02RoleCode) {
    return isAx02ClinicalAuthorized(ax02RoleCode, baseRole);
  }
  return LEADERSHIP_ROLES.includes(baseRole) || HEALTH_BASE_ROLES.includes(baseRole);
}

export function isDerivedClinicalViewerStage5Pure(ax02RoleCode?: string): boolean {
  return ax02RoleCode === 'AX-02-098';
}

export function maskDniPure(raw?: string): string {
  const clean = (raw || '').replace(/[^0-9A-Za-z]/g, '');
  if (!clean) return '***';
  if (clean.length <= 4) return `***${clean.slice(-2)}`;
  return `***${clean.slice(-3)}`;
}

// ============================================================================
// DETERMINISTIC CLINICAL & SERVICE CALCULATORS (ZERO PAID AI)
// ============================================================================
export function computeStage5DerivedMetricsPure(
  capability: Ax05CapabilityProfile,
  payload: Record<string, string | number | boolean>
): Stage5DerivedMetrics | null {
  const num = (k: string, fallback = 0): number => {
    const v = Number(payload[k]);
    return Number.isFinite(v) ? v : fallback;
  };
  const str = (k: string, fallback = ''): string => String(payload[k] ?? fallback).trim();
  const bool = (k: string): boolean => payload[k] === true || payload[k] === 'true';

  switch (capability.calculatorKind) {
    case 'pain_scale_delta': {
      const rest = Math.max(0, Math.min(10, num('painRest', 0)));
      const load = Math.max(0, Math.min(10, num('painLoad', 0)));
      const max24 = Math.max(rest, load, Math.min(10, num('painMax24h', load)));
      const delta = Number((load - rest).toFixed(1));
      const severity: 'ok' | 'warning' | 'alert' =
        max24 >= 7 || rest >= 5 ? 'alert' : max24 >= 4 ? 'warning' : 'ok';
      return {
        headline: `EVA Reposo ${rest}/10 · Carga ${load}/10 · Pico 24h ${max24}/10`,
        badge: delta >= 3 ? `Reactividad +${delta} en carga` : max24 <= 2 ? 'Dolor controlado' : 'Reactividad moderada',
        severity,
        details: [
          { label: 'EVA Reposo', value: `${rest}/10` },
          { label: 'EVA en Carga', value: `${load}/10` },
          { label: 'Pico 24h', value: `${max24}/10` },
          { label: 'Gradiente Carga-Reposo', value: `+${delta} pts` },
        ],
        raw: { rest, load, max24, delta },
        recommendation:
          severity === 'alert'
            ? 'Dolor elevado (>=7/10 o reposo >=5): modular estímulo mecánico y revisar criterio con kinesiólogo/médico.'
            : severity === 'warning'
            ? 'Molestia moderada: sostener dentro de umbral tolerable sin incremento a 24h.'
            : 'Rango sintomático estable y compatible con progresión planificada.',
      };
    }

    case 'rom_deficit': {
      const aff = Math.max(0, num('affectedDeg', 0));
      const healthy = Math.max(1, num('contralateralDeg', 1));
      const ratioPct = Number(Math.min(120, (aff / healthy) * 100).toFixed(1));
      const deficitDeg = Number((healthy - aff).toFixed(1));
      const severity: 'ok' | 'warning' | 'alert' = ratioPct < 80 ? 'alert' : ratioPct < 95 ? 'warning' : 'ok';
      return {
        headline: `${str('jointMotion', 'Segmento')}: ${aff}° vs ${healthy}° (${ratioPct}%)`,
        badge: deficitDeg > 0 ? `Déficit ${deficitDeg}°` : 'Simetría alcanzada',
        severity,
        details: [
          { label: 'Lado Evaluado', value: `${aff}°` },
          { label: 'Contralateral', value: `${healthy}°` },
          { label: 'Simetría ROM', value: `${ratioPct}%` },
          { label: 'Diferencia Angular', value: `${deficitDeg}°` },
        ],
        raw: { affectedDeg: aff, contralateralDeg: healthy, ratioPct, deficitDeg },
        recommendation:
          ratioPct < 80
            ? 'Déficit angular > 20%: priorizar movilidad activa asistida y control articular antes de carga excéntrica pesada.'
            : ratioPct < 95
            ? 'Rango en recuperación: sostener trabajo de amplitud final sin compensación.'
            : 'Rango articular funcional simétrico.',
      };
    }

    case 'mmt_strength_symmetry': {
      const aff = Math.max(0, num('affectedForce', 0));
      const healthy = Math.max(1, num('healthyForce', 1));
      const lsiPct = Number(Math.min(130, (aff / healthy) * 100).toFixed(1));
      const severity: 'ok' | 'warning' | 'alert' = lsiPct < 80 ? 'alert' : lsiPct < 90 ? 'warning' : 'ok';
      return {
        headline: `${str('muscleGroup', 'Grupo Muscular')} · LSI Fuerza ${lsiPct}% (${str('mrcGrade', 'MRC')})`,
        badge: lsiPct >= 90 ? 'Simetría >= 90%' : `Déficit ${(100 - lsiPct).toFixed(1)}%`,
        severity,
        details: [
          { label: 'Escala MRC', value: str('mrcGrade', 'No informada') },
          { label: 'Fuerza Evaluada', value: `${aff} kg/N` },
          { label: 'Fuerza Contralateral', value: `${healthy} kg/N` },
          { label: 'Simetría Bilateral', value: `${lsiPct}%` },
        ],
        raw: { affectedForce: aff, healthyForce: healthy, lsiPct },
        recommendation:
          lsiPct < 90
            ? 'Simetría de fuerza inferior al 90%: mantener trabajo unilateral progresivo previo a retorno competitivo.'
            : 'Criterio de simetría de fuerza >= 90% cumplido.',
      };
    }

    case 'balance_score': {
      const aff = Math.max(0, num('affectedSec', 0));
      const healthy = Math.max(1, num('contralateralSec', 1));
      const errors = Math.max(0, num('errorCount', 0));
      const symPct = Number(Math.min(120, (aff / healthy) * 100).toFixed(1));
      const severity: 'ok' | 'warning' | 'alert' = symPct < 80 || errors >= 5 ? 'alert' : symPct < 90 ? 'warning' : 'ok';
      return {
        headline: `Equilibrio ${symPct}% simetría (${aff} vs ${healthy}) · ${errors} errores`,
        badge: symPct >= 90 && errors <= 2 ? 'Control estable' : 'Déficit propioceptivo',
        severity,
        details: [
          { label: 'Evaluado', value: `${aff}` },
          { label: 'Contralateral', value: `${healthy}` },
          { label: 'Simetría', value: `${symPct}%` },
          { label: 'Errores', value: `${errors}` },
        ],
        raw: { aff, healthy, symPct, errors },
      };
    }

    case 'hop_lsi_protocol': {
      const aff = Math.max(0, num('affectedHop', 0));
      const healthy = Math.max(1, num('contralateralHop', 1));
      const lsiPct = Number(Math.min(125, (aff / healthy) * 100).toFixed(1));
      const severity: 'ok' | 'warning' | 'alert' = lsiPct < 85 ? 'alert' : lsiPct < 90 ? 'warning' : 'ok';
      return {
        headline: `Protocolo Salto LSI ${lsiPct}% (${aff} vs ${healthy})`,
        badge: lsiPct >= 90 ? 'Criterio LSI >= 90%' : 'Por debajo de umbral 90%',
        severity,
        details: [
          { label: 'Protocolo', value: str('hopProtocol', str('plyoRehabStage', 'Hop Test')) },
          { label: 'Lado Evaluado', value: `${aff}` },
          { label: 'Contralateral', value: `${healthy}` },
          { label: 'LSI Calculado', value: `${lsiPct}%` },
        ],
        raw: { affectedHop: aff, contralateralHop: healthy, lsiPct },
        recommendation:
          lsiPct < 90
            ? 'LSI < 90%: continuar readaptación unilateral de fuerza y absorción antes de alta competitiva.'
            : 'LSI >= 90% alcanzado dentro de protocolo.',
      };
    }

    case 'functional_scale_pct': {
      const raw = Math.max(0, num('rawScore', 0));
      const max = Math.max(1, num('maxPossibleScore', 100));
      const isDisability = str('directionMode', '').toLowerCase().includes('menor puntaje');
      const pct = Number(
        Math.max(0, Math.min(100, isDisability ? 100 - (raw / max) * 100 : (raw / max) * 100)).toFixed(1)
      );
      const severity: 'ok' | 'warning' | 'alert' = pct < 60 ? 'alert' : pct < 85 ? 'warning' : 'ok';
      return {
        headline: `${str('scaleId', 'Escala')}: Función ${pct}% (${raw}/${max})`,
        badge: pct >= 85 ? 'Función Alta' : pct >= 60 ? 'Progreso Intermedio' : 'Limitación Significativa',
        severity,
        details: [
          { label: 'Puntaje Bruto', value: `${raw}/${max}` },
          { label: 'Índice Funcional', value: `${pct}%` },
        ],
        raw: { rawScore: raw, maxPossibleScore: max, functionalPct: pct },
      };
    }

    case 'control_comparison': {
      const t0 = num('baselineValue', 0);
      const t1 = num('currentValue', 0);
      const goal = num('targetGoalValue', 100);
      const delta = Number((t1 - t0).toFixed(1));
      const pctChange = t0 !== 0 ? Number((((t1 - t0) / Math.abs(t0)) * 100).toFixed(1)) : 0;
      const denom = goal - t0;
      const goalProgressPct =
        denom !== 0 ? Number(Math.max(0, Math.min(120, ((t1 - t0) / denom) * 100)).toFixed(1)) : 100;
      const severity: 'ok' | 'warning' | 'alert' = delta < 0 ? 'alert' : goalProgressPct >= 90 ? 'ok' : 'warning';
      return {
        headline: `${str('metricLabel', 'Métrica')}: T0 ${t0} → T1 ${t1} (${delta >= 0 ? '+' : ''}${pctChange}%)`,
        badge: `${goalProgressPct}% de la meta (${goal})`,
        severity,
        details: [
          { label: 'Basal (T0)', value: `${t0}` },
          { label: 'Actual (T1)', value: `${t1}` },
          { label: 'Meta', value: `${goal}` },
          { label: 'Avance hacia meta', value: `${goalProgressPct}%` },
        ],
        raw: { t0, t1, goal, delta, pctChange, goalProgressPct },
      };
    }

    case 'weekly_symptom_delta': {
      const prevPain = num('prevWeekPain', 0);
      const currPain = num('currWeekPain', 0);
      const prevFn = num('prevWeekFunctionPct', 0);
      const currFn = num('currWeekFunctionPct', 0);
      const painDelta = Number((currPain - prevPain).toFixed(1));
      const fnDelta = Number((currFn - prevFn).toFixed(1));
      const severity: 'ok' | 'warning' | 'alert' =
        painDelta >= 1.5 || fnDelta <= -10 ? 'alert' : painDelta <= -0.5 && fnDelta >= 0 ? 'ok' : 'warning';
      return {
        headline: `EVA ${prevPain} → ${currPain} (${painDelta >= 0 ? '+' : ''}${painDelta}) · Función ${currFn}% (${fnDelta >= 0 ? '+' : ''}${fnDelta}%)`,
        badge: severity === 'ok' ? 'Evolución favorable' : severity === 'alert' ? 'Empeoramiento semanal' : 'Evolución estable',
        severity,
        details: [
          { label: 'Variación EVA Semanal', value: `${painDelta >= 0 ? '+' : ''}${painDelta} pts` },
          { label: 'Variación Función AVD', value: `${fnDelta >= 0 ? '+' : ''}${fnDelta}%` },
        ],
        raw: { prevPain, currPain, painDelta, prevFn, currFn, fnDelta },
      };
    }

    case 'rtw_readiness_matrix': {
      const keys = [
        'criterionPainFree',
        'criterionFullRom',
        'criterionStrength90',
        'criterionHopLsi90',
        'criterionSportGestures',
        'criterionPsychReady',
      ];
      const passed = keys.filter((k) => bool(k)).length;
      const readinessPct = Number(((passed / keys.length) * 100).toFixed(0));
      const severity: 'ok' | 'warning' | 'alert' = readinessPct === 100 ? 'ok' : readinessPct >= 66 ? 'warning' : 'alert';
      return {
        headline: `Matriz RTW: ${passed}/${keys.length} criterios objetivos (${readinessPct}%)`,
        badge: readinessPct === 100 ? 'Criterios completos' : 'Retorno en proceso',
        severity,
        details: [
          { label: 'Criterios Aprobados', value: `${passed} de ${keys.length}` },
          { label: 'Preparación RTW', value: `${readinessPct}%` },
        ],
        raw: { passed, total: keys.length, readinessPct },
      };
    }

    case 'sessions_utilization': {
      const auth = Math.max(1, num('authorizedSessions', 1));
      const used = Math.max(0, num('usedSessions', 0));
      const remaining = Math.max(0, auth - used);
      const pct = Number(((used / auth) * 100).toFixed(0));
      const severity: 'ok' | 'warning' | 'alert' = remaining === 0 ? 'alert' : remaining <= 2 ? 'warning' : 'ok';
      return {
        headline: `${used}/${auth} sesiones utilizadas (${remaining} disponibles)`,
        badge: `${pct}% consumido`,
        severity,
        details: [
          { label: 'Autorizadas', value: `${auth}` },
          { label: 'Consumidas', value: `${used}` },
          { label: 'Saldo Restante', value: `${remaining}` },
        ],
        raw: { authorizedSessions: auth, usedSessions: used, remainingSessions: remaining, usagePct: pct },
      };
    }

    case 'service_interval_days': {
      const start = new Date(str('initialEvalDateISO', ''));
      const end = new Date(str('firstSessionDateISO', ''));
      const sla = Math.max(1, num('slaMaxDays', 3));
      const diffDays =
        !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())
          ? Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
          : 0;
      const severity: 'ok' | 'warning' | 'alert' = diffDays > sla * 2 ? 'alert' : diffDays > sla ? 'warning' : 'ok';
      return {
        headline: `Intervalo eval → 1ª sesión: ${diffDays} días (SLA ${sla}d)`,
        badge: diffDays <= sla ? 'En meta SLA' : 'Demora excedida',
        severity,
        details: [
          { label: 'Días de Espera', value: `${diffDays} d` },
          { label: 'Meta Institucional', value: `<= ${sla} d` },
        ],
        raw: { intervalDays: diffDays, slaMaxDays: sla },
      };
    }

    case 'service_continuity_rate': {
      const sched = Math.max(1, num('scheduledSessionsCount', 1));
      const comp = Math.max(0, num('completedSessionsCount', 0));
      const ratePct = Number(Math.min(100, (comp / sched) * 100).toFixed(1));
      const dropouts = Math.max(0, num('dropoutsCount', 0));
      const severity: 'ok' | 'warning' | 'alert' = ratePct < 75 || dropouts >= 3 ? 'alert' : ratePct < 88 ? 'warning' : 'ok';
      return {
        headline: `Continuidad ${ratePct}% (${comp}/${sched} sesiones) · ${dropouts} cortes`,
        badge: ratePct >= 88 ? 'Continuidad Alta' : 'Seguimiento Necesario',
        severity,
        details: [
          { label: 'Tasa de Continuidad', value: `${ratePct}%` },
          { label: 'Cortes sin reprogramar', value: `${dropouts}` },
        ],
        raw: { scheduledSessionsCount: sched, completedSessionsCount: comp, continuityPct: ratePct, dropoutsCount: dropouts },
      };
    }

    case 'retention_deadline': {
      const years = Math.max(1, Math.min(30, num('retentionYears', 10)));
      const baseYear = new Date().getFullYear();
      const targetYear = baseYear + years;
      return {
        headline: `Conservación configurada: ${years} años (hasta ${targetYear})`,
        badge: bool('autoExtendForMinors') ? 'Extensión Menores Activa' : 'Plazo Estándar',
        severity: 'ok',
        details: [
          { label: 'Años de Retención', value: `${years} años` },
          { label: 'Año Mínimo de Custodia', value: `${targetYear}` },
        ],
        raw: { retentionYears: years, targetYear },
      };
    }

    default:
      return null;
  }
}

// ============================================================================
// RBAC, TREATING-CLINICIAN SCOPING & CLINICAL PRIVACY SANITIZATION
// ============================================================================
export function evaluateStage5AccessPure(params: {
  capability: Ax05CapabilityProfile;
  viewerRole: SportProRole;
  viewerAx02RoleCode?: string;
  viewerUid: string;
  viewerInstitutionId: string;
  recordInstitutionId: string;
  recordPrivacyTier?: Ax05PrivacyTier;
  recordProtectionLevel?: Ax05ClinicalProtectionLevel;
  recordOwnerUid?: string;
  recordLinkedUserId?: string;
  recordGuardianUids?: string[];
  treatingClinicianUid?: string;
  authorizedClinicianUids?: string[];
  isMinorSubject?: boolean;
  guardianConsentVerified?: boolean;
  coordinatorApproved?: boolean;
  isLocked?: boolean;
}): Stage5AccessCheckResult {
  if (params.viewerInstitutionId !== params.recordInstitutionId && params.viewerRole !== 'Superadmin') {
    return {
      allowed: false,
      reason: 'Aislamiento multi-institución: acceso denegado fuera de la institución activa.',
      redactedClinical: true,
      canEditClinical: false,
      canEditRecord: false,
    };
  }

  const tier = params.recordPrivacyTier || params.capability.privacyTier;
  const protection = params.recordProtectionLevel || params.capability.clinicalProtectionLevel;
  const isAdminOrOwner = LEADERSHIP_ROLES.includes(params.viewerRole);
  const isHealthClinical = isKineClinicalAuthorStage5Pure(params.viewerRole, params.viewerAx02RoleCode);
  const isDerivedRo = isDerivedClinicalViewerStage5Pure(params.viewerAx02RoleCode);
  const isCoachOrPf = COACH_PF_ROLES.includes(params.viewerRole);
  const isLinkedPatient = Boolean(params.recordLinkedUserId && params.recordLinkedUserId === params.viewerUid);
  const isGuardian = Boolean(params.recordGuardianUids?.includes(params.viewerUid));

  // Check treating clinician scope for strict protected notes (AX-05-078)
  if (protection === 'treating_clinician_scoped' && params.treatingClinicianUid) {
    const isAssignedTeam =
      params.treatingClinicianUid === params.viewerUid ||
      Boolean(params.authorizedClinicianUids?.includes(params.viewerUid)) ||
      params.recordOwnerUid === params.viewerUid ||
      params.viewerRole === 'Superadmin' ||
      isDerivedRo;
    if (!isAssignedTeam && !isLinkedPatient) {
      return {
        allowed: false,
        reason: 'AX-05-078: Ficha restringida al profesional tratante asignado y co-tratantes autorizados.',
        redactedClinical: true,
        canEditClinical: false,
        canEditRecord: false,
      };
    }
  }

  // Strict health clinical tier: never visible to coaches/PF or unrelated members
  if (tier === 'clinical_restricted') {
    if (isHealthClinical || isDerivedRo) {
      return {
        allowed: true,
        redactedClinical: false,
        canEditClinical: !params.isLocked && isHealthClinical && !isDerivedRo,
        canEditRecord: !params.isLocked && isHealthClinical && !isDerivedRo,
      };
    }
    if (isLinkedPatient) {
      return {
        allowed: true,
        redactedClinical: true,
        canEditClinical: false,
        canEditRecord: false,
      };
    }
    return {
      allowed: false,
      reason: 'Privacidad clínica: los registros kinésicos reservados solo están habilitados para profesionales de salud autorizados.',
      redactedClinical: true,
      canEditClinical: false,
      canEditRecord: false,
    };
  }

  // Interdisciplinary functional tier: coaches/PF see functional restrictions only (clinical notes redacted)
  if (tier === 'interdisciplinary_functional') {
    if (isHealthClinical || isDerivedRo || isCoachOrPf || isAdminOrOwner) {
      return {
        allowed: true,
        redactedClinical: !isHealthClinical && !isDerivedRo,
        canEditClinical: !params.isLocked && isHealthClinical && !isDerivedRo,
        canEditRecord: !params.isLocked && (isHealthClinical || isCoachOrPf) && !isDerivedRo,
      };
    }
    if (isLinkedPatient) {
      return {
        allowed: true,
        redactedClinical: true,
        canEditClinical: false,
        canEditRecord: false,
      };
    }
    return {
      allowed: false,
      reason: 'Registro interdisciplinario reservado al equipo técnico y de salud.',
      redactedClinical: true,
      canEditClinical: false,
      canEditRecord: false,
    };
  }

  // Patient shared tier
  if (tier === 'patient_shared') {
    if (isHealthClinical || isDerivedRo || isAdminOrOwner) {
      return {
        allowed: true,
        redactedClinical: false,
        canEditClinical: !params.isLocked && isHealthClinical && !isDerivedRo,
        canEditRecord: !params.isLocked && isHealthClinical && !isDerivedRo,
      };
    }
    if (isLinkedPatient || isGuardian) {
      return {
        allowed: true,
        redactedClinical: true,
        canEditClinical: false,
        canEditRecord: !params.isLocked && isLinkedPatient,
      };
    }
    if (isCoachOrPf) {
      return {
        allowed: true,
        redactedClinical: true,
        canEditClinical: false,
        canEditRecord: false,
      };
    }
    return {
      allowed: false,
      reason: 'Aislamiento personal: solo el paciente vinculado o profesionales asignados pueden acceder.',
      redactedClinical: true,
      canEditClinical: false,
      canEditRecord: false,
    };
  }

  // Family authorized tier (must check minor guardian consent & approval)
  if (tier === 'family_authorized') {
    if (isHealthClinical || isAdminOrOwner || isCoachOrPf) {
      return {
        allowed: true,
        redactedClinical: !isHealthClinical,
        canEditClinical: !params.isLocked && isHealthClinical,
        canEditRecord: !params.isLocked && (isHealthClinical || isAdminOrOwner),
      };
    }
    if (isLinkedPatient) {
      return {
        allowed: true,
        redactedClinical: true,
        canEditClinical: false,
        canEditRecord: false,
      };
    }
    if (isGuardian) {
      if (params.isMinorSubject && !params.guardianConsentVerified) {
        return {
          allowed: false,
          reason: 'Protección de menores: requiere consentimiento verificado del responsable legal.',
          redactedClinical: true,
          canEditClinical: false,
          canEditRecord: false,
        };
      }
      if (!params.coordinatorApproved) {
        return {
          allowed: false,
          reason: 'Pendiente de autorización profesional para vista familiar.',
          redactedClinical: true,
          canEditClinical: false,
          canEditRecord: false,
        };
      }
      return {
        allowed: true,
        redactedClinical: true,
        canEditClinical: false,
        canEditRecord: false,
      };
    }
    return {
      allowed: false,
      reason: 'Vista familiar habilitada únicamente para responsable legal vinculado.',
      redactedClinical: true,
      canEditClinical: false,
      canEditRecord: false,
    };
  }

  // Service operations tier
  if (isHealthClinical || isAdminOrOwner || isCoachOrPf) {
    return {
      allowed: true,
      redactedClinical: !isHealthClinical,
      canEditClinical: false,
      canEditRecord: !params.isLocked && (isHealthClinical || isAdminOrOwner),
    };
  }

  return {
    allowed: false,
    reason: 'Gestión de servicio restringida al equipo asistencial o administración.',
    redactedClinical: true,
    canEditClinical: false,
    canEditRecord: false,
  };
}

export function sanitizeStage5RecordForViewerPure(
  record: Stage5Record,
  viewerRole: SportProRole,
  viewerAx02RoleCode?: string
): Stage5Record {
  const isClinical =
    isKineClinicalAuthorStage5Pure(viewerRole, viewerAx02RoleCode) ||
    isDerivedClinicalViewerStage5Pure(viewerAx02RoleCode);

  if (isClinical) {
    return record;
  }

  const cap = getStage5Capability(record.ax05Code);
  const redactedKeys = new Set(
    (cap?.fields || []).filter((f) => f.clinicalProtected).map((f) => f.key)
  );
  const safePayload: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(record.payload || {})) {
    if (redactedKeys.has(k)) {
      safePayload[k] = '[Reservado al equipo de salud]';
    } else {
      safePayload[k] = v;
    }
  }

  return {
    ...record,
    clinicalPrivateNotes: undefined,
    externalReportUrl: undefined,
    personDniMasked: undefined,
    payload: safePayload,
    versionHistory: [],
    corrections: [],
    accessLogs: [],
  };
}

// ============================================================================
// VALIDATION & NON-DIAGNOSTIC / LOCK / URL GUARDS
// ============================================================================
const FORBIDDEN_DIAGNOSTIC_OR_RX_REGEX =
  /\b(diagnostico medico definitivo|emito diagnostico medico|diagnóstico médico definitivo|prescribo farmaco|receta medica automatica|prescripcion farmacologica|dosis de corticoides|infiltracion automatica|dieta clinica automatica|prescribo antibiotico)\b/i;

const UNSAFE_URL_REGEX = /^(javascript:|data:|vbscript:)/i;

export function validateStage5DraftPure(
  capability: Ax05CapabilityProfile,
  draft: {
    title: string;
    institutionId: string;
    isMinorSubject?: boolean;
    guardianConsentVerified?: boolean;
    responsibleRole?: SportProRole;
    responsibleAx02RoleCode?: string;
    clinicalPrivateNotes?: string;
    externalReportUrl?: string;
    isLockedExisting?: boolean;
    payload: Record<string, string | number | boolean>;
  }
): Stage5ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (draft.isLockedExisting) {
    errors.push(
      'La nota está cerrada y bloqueada; no puede editarse directamente. Generá una corrección aditiva en Trazabilidad de Correcciones.'
    );
  }

  if (!draft.institutionId.trim()) {
    errors.push('Falta institutionId para aislar el registro kinésico.');
  }
  if (!draft.title || draft.title.trim().length < 3) {
    errors.push('Ingresá un título descriptivo de al menos 3 caracteres.');
  }

  // Health professional check for clinical authoring
  if (capability.requiresHealthAuthor && draft.responsibleRole) {
    const canAuthor = isKineClinicalAuthorStage5Pure(
      draft.responsibleRole,
      draft.responsibleAx02RoleCode
    );
    if (!canAuthor) {
      errors.push(
        `Esta función requiere profesional de salud autorizado (Kinesiólogo/Fisioterapeuta/Médico/Nutricionista/Dirección); el rol "${draft.responsibleRole}" no puede emitir registros clínicos.`
      );
    }
  }

  // Clinical private notes check
  if (draft.clinicalPrivateNotes?.trim() && draft.responsibleRole) {
    if (!isKineClinicalAuthorStage5Pure(draft.responsibleRole, draft.responsibleAx02RoleCode)) {
      errors.push(
        'Solo profesionales de salud habilitados pueden redactar notas clínicas reservadas.'
      );
    }
  }

  // Minor legal guardian consent check
  if (draft.isMinorSubject && capability.requiresMinorConsentCheck && !draft.guardianConsentVerified) {
    errors.push(
      `Protección de menores (${capability.title}): requiere consentimiento verificado del responsable legal antes de validar o compartir.`
    );
  }

  // External attachment URL safety
  const rawUrl = String(draft.externalReportUrl || draft.payload.secureAttachmentUrl || '').trim();
  if (rawUrl) {
    if (UNSAFE_URL_REGEX.test(rawUrl)) {
      errors.push('Se bloqueó esquema inseguro (data:/javascript:). Usá URL https:// o almacenamiento seguro institucional.');
    } else if (!rawUrl.startsWith('https://') && !rawUrl.startsWith('/api/')) {
      errors.push('El adjunto externo debe utilizar protocolo seguro https:// o ruta institucional verificada.');
    }
  }

  // Non-diagnostic & no auto-treatment guard
  const textScan = [
    draft.title,
    draft.clinicalPrivateNotes || '',
    ...Object.values(draft.payload).map((v) => String(v)),
  ].join(' ');

  if (FORBIDDEN_DIAGNOSTIC_OR_RX_REGEX.test(textScan)) {
    errors.push(
      'Cumplimiento clínico ATHLONIX: la plataforma no emite diagnósticos médicos automáticos ni prescripciones farmacológicas.'
    );
  }

  // Required fields check
  for (const field of capability.fields) {
    if (!field.required) continue;
    const val = draft.payload[field.key];
    if (val === undefined || val === null || String(val).trim() === '') {
      errors.push(`Campo obligatorio faltante en ${capability.title}: ${field.label}.`);
    }
  }

  // Post-op clearance warning (AX-05-050)
  if (capability.code === 'AX-05-050' && draft.payload.surgeonClearanceReceived === false) {
    warnings.push(
      'Protocolo postoperatorio sin autorización quirúrgica cargada: mantener estrictamente en fase de protección tisular.'
    );
  }

  // RTW decision warning if pain > 2 (AX-05-060)
  if (capability.code === 'AX-05-059' && Number(draft.payload.pain24hPost || 0) >= 4) {
    warnings.push(
      'Dolor >= 4/10 a las 24h post-práctica: evaluar reducción de carga o retroceso de fase.'
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    safetyNotice: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  };
}

// ============================================================================
// CLOSED-NOTE LOCKING, VERSIONING, CORRECTION TRAIL & ACCESS AUDIT LOG
// ============================================================================
export function closeAndLockStage5NotePure(params: {
  record: Stage5Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): { ok: boolean; record?: Stage5Record; error?: string } {
  if (!isKineClinicalAuthorStage5Pure(params.actorRole, params.actorAx02RoleCode)) {
    return {
      ok: false,
      error: 'Solo un profesional de salud autorizado puede cerrar y bloquear notas kinésicas.',
    };
  }
  if (params.record.isLocked) {
    return { ok: false, error: 'El registro ya se encuentra cerrado y bloqueado.' };
  }

  const nowISO = new Date().toISOString();
  const nextVer = (params.record.versionHistory?.length || 0) + 1;
  const snapshot = JSON.stringify({
    title: params.record.title,
    payload: params.record.payload,
    clinicalPrivateNotes: params.record.clinicalPrivateNotes || '',
  });

  const lockEntry: Stage5HistoryEntry = {
    id: `hist5_lock_${Date.now()}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: 'Cierre y bloqueo de edición',
    fromStatus: params.record.status,
    toStatus: 'Cerrada (Bloqueada)',
  };

  const verEntry: Stage5ClinicalVersionEntry = {
    versionNumber: nextVer,
    atISO: nowISO,
    authorUid: params.actorUid,
    authorName: params.actorName,
    authorRole: params.actorRole,
    changeSummary: 'Versión definitiva al momento del cierre y bloqueo',
    snapshotText: snapshot.slice(0, 1200),
  };

  const accessEntry: Stage5AccessLogEntry = {
    id: `acc5_lock_${Date.now()}`,
    atISO: nowISO,
    recordId: params.record.id,
    ax05Code: params.record.ax05Code,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: 'lock',
    purpose: 'Cierre formal de documentación clínica',
  };

  return {
    ok: true,
    record: {
      ...params.record,
      status: 'Cerrada (Bloqueada)',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByUid: params.actorUid,
      lockedByName: params.actorName,
      updatedAtISO: nowISO,
      versionHistory: [verEntry, ...(params.record.versionHistory || [])].slice(0, 30),
      accessLogs: [accessEntry, ...(params.record.accessLogs || [])].slice(0, 60),
      history: [lockEntry, ...(params.record.history || [])].slice(0, 40),
    },
  };
}

export function appendClinicalCorrectionPure(params: {
  record: Stage5Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  addendumText: string;
}): { ok: boolean; record?: Stage5Record; error?: string } {
  if (!isKineClinicalAuthorStage5Pure(params.actorRole, params.actorAx02RoleCode)) {
    return {
      ok: false,
      error: 'Solo profesionales de salud habilitados pueden emitir enmiendas clínicas.',
    };
  }
  if (!params.reason.trim() || !params.addendumText.trim()) {
    return {
      ok: false,
      error: 'Es obligatorio indicar el motivo y el texto aditivo de corrección.',
    };
  }

  const nowISO = new Date().toISOString();
  const targetVersion = Math.max(1, params.record.versionHistory?.length || 1);
  const correction: Stage5ClinicalCorrectionEntry = {
    id: `corr5_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: nowISO,
    targetVersion,
    authorUid: params.actorUid,
    authorName: params.actorName,
    authorRole: params.actorRole,
    reason: params.reason.trim().slice(0, 240),
    addendumText: params.addendumText.trim().slice(0, 1200),
  };

  const hist: Stage5HistoryEntry = {
    id: `hist5_corr_${Date.now()}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: `Enmienda aditiva sobre v${targetVersion}`,
    note: correction.reason,
  };

  const acc: Stage5AccessLogEntry = {
    id: `acc5_corr_${Date.now()}`,
    atISO: nowISO,
    recordId: params.record.id,
    ax05Code: params.record.ax05Code,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: 'correction',
    purpose: correction.reason,
  };

  return {
    ok: true,
    record: {
      ...params.record,
      updatedAtISO: nowISO,
      corrections: [correction, ...(params.record.corrections || [])].slice(0, 30),
      accessLogs: [acc, ...(params.record.accessLogs || [])].slice(0, 60),
      history: [hist, ...(params.record.history || [])].slice(0, 40),
    },
  };
}

export function buildMinimizedClinicalExportPure(params: {
  records: Stage5Record[];
  includeFunctionalRestrictionsOnly?: boolean;
}): {
  generatedAtISO: string;
  disclaimer: string;
  rows: Array<{
    code: string;
    categoryId: Ax05CategoryId;
    title: string;
    patientInitials: string;
    maskedDni: string;
    status: string;
    functionalSummary: string;
    updatedAtISO: string;
  }>;
} {
  const toInitials = (name?: string) => {
    if (!name) return 'N/D';
    return name
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => `${p[0]?.toUpperCase() || ''}.`)
      .join(' ');
  };

  return {
    generatedAtISO: new Date().toISOString(),
    disclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    rows: params.records.map((r) => ({
      code: r.ax05Code,
      categoryId: r.categoryId,
      title: r.title,
      patientInitials: toInitials(r.personName),
      maskedDni: r.personDniMasked || '***',
      status: r.status,
      functionalSummary: params.includeFunctionalRestrictionsOnly
        ? r.functionalRestrictionsSummary || 'Sin restricciones operativas cargadas'
        : r.functionalRestrictionsSummary || String(r.derivedSummary?.headline || r.status),
      updatedAtISO: r.updatedAtISO,
    })),
  };
}

// ============================================================================
// WORKFLOW TRANSITION
// ============================================================================
export function transitionStage5WorkflowPure(params: {
  record: Stage5Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  note?: string;
}): { ok: boolean; record?: Stage5Record; error?: string } {
  if (params.record.isLocked) {
    return {
      ok: false,
      error: 'Registro cerrado y bloqueado. No se permite cambiar estado ni sobrescribir contenido.',
    };
  }
  if (params.nextStatus === 'Cerrada (Bloqueada)' || params.nextStatus === 'Cerrado (Bloqueada)') {
    return closeAndLockStage5NotePure({
      record: params.record,
      actorUid: params.actorUid,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actorAx02RoleCode: params.actorAx02RoleCode,
    });
  }

  const cap = getStage5Capability(params.record.ax05Code);
  if (!cap) {
    return { ok: false, error: 'Función no encontrada.' };
  }

  if (cap.requiresHealthAuthor && !isKineClinicalAuthorStage5Pure(params.actorRole, params.actorAx02RoleCode)) {
    return {
      ok: false,
      error: `Transición restringida a profesionales de salud habilitados (${cap.title}).`,
    };
  }

  if (
    params.nextStatus === 'Publicado a Familias' &&
    params.record.isMinorSubject &&
    !params.record.guardianConsentVerified
  ) {
    return {
      ok: false,
      error: 'Protección de menores: se requiere consentimiento verificado del tutor antes de publicar a familias.',
    };
  }

  const nowISO = new Date().toISOString();
  const entry: Stage5HistoryEntry = {
    id: `hist5_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: 'Cambio de estado kinésico',
    fromStatus: params.record.status,
    toStatus: params.nextStatus,
    note: params.note?.trim() || undefined,
  };

  return {
    ok: true,
    record: {
      ...params.record,
      status: params.nextStatus,
      coordinatorApproved:
        params.record.coordinatorApproved ||
        params.nextStatus.includes('Validado') ||
        params.nextStatus.includes('Autorizad') ||
        params.nextStatus === 'Publicado a Familias',
      updatedAtISO: nowISO,
      history: [entry, ...params.record.history].slice(0, 40),
    },
  };
}

// ============================================================================
// BATCH DRY-RUN & IDEMPOTENCY
// ============================================================================
export function buildStage5BatchPreviewPure(params: {
  ax05Code: string;
  institutionId: string;
  responsibleRole?: SportProRole;
  responsibleAx02RoleCode?: string;
  rows: Stage5BatchRowInput[];
}): Stage5BatchPreviewResult {
  const cap = getStage5Capability(params.ax05Code);
  if (!cap) {
    throw new Error(`Capacidad AX-05 desconocida: ${params.ax05Code}`);
  }

  const previewRows: Stage5BatchPreviewRow[] = params.rows.map((r, idx) => {
    const check = validateStage5DraftPure(cap, {
      title: r.title,
      institutionId: params.institutionId,
      isMinorSubject: r.isMinorSubject,
      guardianConsentVerified: r.guardianConsentVerified,
      responsibleRole: params.responsibleRole,
      responsibleAx02RoleCode: params.responsibleAx02RoleCode,
      payload: r.payload,
    });
    return {
      rowNumber: idx + 1,
      title: r.title,
      personName: r.personName,
      valid: check.valid,
      errors: check.errors,
      warnings: check.warnings,
    };
  });

  const digestSource = JSON.stringify({
    ax05Code: params.ax05Code,
    institutionId: params.institutionId,
    rows: params.rows.map((r) => `${r.title}|${r.personId || ''}|${r.categoryName || ''}`),
  });

  return {
    ax05Code: params.ax05Code,
    institutionId: params.institutionId,
    idempotencyKey: computeDeterministicIdempotencyKeyPure(digestSource),
    totalRows: previewRows.length,
    validRows: previewRows.filter((r) => r.valid).length,
    errorRows: previewRows.filter((r) => !r.valid).length,
    rows: previewRows,
  };
}

// ============================================================================
// SERVICE ANALYTICS & KPIs (AX-05-091..100)
// ============================================================================
export interface Stage5ComputedAnalytics {
  totalRecords: number;
  byCategory: Record<Ax05CategoryId, number>;
  avgPainLoad: number | null;
  avgLsiPct: number | null;
  avgIntervalDays: number | null;
  avgContinuityPct: number | null;
  lockedNotesCount: number;
  pendingDocsOrConsentCount: number;
  activeAlertsCount: number;
}

export function computeStage5AnalyticsPure(records: Stage5Record[]): Stage5ComputedAnalytics {
  const byCategory: Record<Ax05CategoryId, number> = {
    '5.1': 0,
    '5.2': 0,
    '5.3': 0,
    '5.4': 0,
    '5.5': 0,
    '5.6': 0,
    '5.7': 0,
    '5.8': 0,
    '5.9': 0,
    '5.10': 0,
  };

  const pains: number[] = [];
  const lsis: number[] = [];
  const intervals: number[] = [];
  const continuities: number[] = [];
  let lockedNotesCount = 0;
  let pendingDocsOrConsentCount = 0;
  let activeAlertsCount = 0;

  for (const r of records) {
    byCategory[r.categoryId] = (byCategory[r.categoryId] || 0) + 1;
    if (r.isLocked) lockedNotesCount += 1;

    const cap = getStage5Capability(r.ax05Code);
    const derived = cap ? computeStage5DerivedMetricsPure(cap, r.payload) : null;
    if (derived) {
      if (derived.severity === 'alert') activeAlertsCount += 1;
      if (typeof derived.raw.load === 'number') pains.push(derived.raw.load);
      if (typeof derived.raw.lsiPct === 'number') lsis.push(derived.raw.lsiPct);
      if (typeof derived.raw.intervalDays === 'number') intervals.push(derived.raw.intervalDays);
      if (typeof derived.raw.continuityPct === 'number') continuities.push(derived.raw.continuityPct);
    }

    if (
      r.status.includes('Pendiente') ||
      r.status.includes('Con Pendientes') ||
      (r.isMinorSubject && !r.guardianConsentVerified)
    ) {
      pendingDocsOrConsentCount += 1;
    }
  }

  const mean = (arr: number[]) =>
    arr.length === 0 ? null : Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));

  return {
    totalRecords: records.length,
    byCategory,
    avgPainLoad: mean(pains),
    avgLsiPct: mean(lsis),
    avgIntervalDays: mean(intervals),
    avgContinuityPct: mean(continuities),
    lockedNotesCount,
    pendingDocsOrConsentCount,
    activeAlertsCount,
  };
}

// ============================================================================
// SEPARATED DEV_ SEED GENERATOR (MULTI-INSTITUTION, ZERO PAID AI)
// ============================================================================
export function buildDevSeedStage5Records(institutionId: string): Stage5Record[] {
  const nowISO = '2026-12-10T09:00:00.000Z';
  const isGym = institutionId === 'inst_apex_gym';
  const isAcademy = institutionId === 'inst_academia_elite';
  const defaultDisc = isGym ? 'Fitness & Salud' : isAcademy ? 'Tenis / Pádel' : 'Fútbol';
  const defaultCat = isGym ? 'Socios Rehabilitación' : isAcademy ? 'Sub-16 Pro' : 'Primera División';

  const makeSeed = (
    suffix: string,
    ax05Code: string,
    title: string,
    status: string,
    payload: Record<string, string | number | boolean>,
    extra?: Partial<Stage5Record>
  ): Stage5Record => {
    const cap = getStage5Capability(ax05Code)!;
    const derived = computeStage5DerivedMetricsPure(cap, payload);
    const isLocked = Boolean(extra?.isLocked || status === 'Cerrada (Bloqueada)' || status === 'Cerrado (Bloqueada)');
    return {
      id: `dev_st5_${institutionId}_${suffix}`,
      institutionId,
      ax05Code,
      categoryId: cap.categoryId,
      title,
      status,
      privacyTier: cap.privacyTier,
      clinicalProtectionLevel: cap.clinicalProtectionLevel,
      sedeId: 'sede_central',
      sedeName: isGym ? 'Sede Apex Consultorio (DEV)' : 'Consultorio Kinesiología Central (DEV)',
      discipline: defaultDisc,
      categoryName: defaultCat,
      guardianUids: extra?.guardianUids || [],
      isMinorSubject: Boolean(extra?.isMinorSubject),
      guardianConsentVerified: Boolean(extra?.guardianConsentVerified),
      coordinatorApproved: extra?.coordinatorApproved ?? true,
      treatingClinicianUid: extra?.treatingClinicianUid || 'dev_kine_1',
      treatingClinicianName: extra?.treatingClinicianName || 'DEV_Lic. Sofía Martínez',
      authorizedClinicianUids: extra?.authorizedClinicianUids || ['dev_kine_1', 'dev_med_1'],
      responsibleUid: 'dev_kine_1',
      responsibleName: 'DEV_Lic. Sofía Martínez',
      responsibleRole: 'Fisioterapeuta',
      ownerUid: 'dev_kine_1',
      isLocked,
      lockedAtISO: isLocked ? nowISO : undefined,
      lockedByUid: isLocked ? 'dev_kine_1' : undefined,
      lockedByName: isLocked ? 'DEV_Lic. Sofía Martínez' : undefined,
      payload,
      derivedSummary: derived?.raw,
      isDevSeed: true,
      versionHistory: extra?.versionHistory || [
        {
          versionNumber: 1,
          atISO: nowISO,
          authorUid: 'dev_kine_1',
          authorName: 'DEV_Lic. Sofía Martínez',
          authorRole: 'Fisioterapeuta',
          changeSummary: 'Registro inicial DEV_ Etapa 5',
          snapshotText: title,
        },
      ],
      corrections: extra?.corrections || [],
      accessLogs: extra?.accessLogs || [
        {
          id: `acc5_seed_${suffix}`,
          atISO: nowISO,
          recordId: `dev_st5_${institutionId}_${suffix}`,
          ax05Code,
          actorUid: 'dev_kine_1',
          actorName: 'DEV_Lic. Sofía Martínez',
          actorRole: 'Fisioterapeuta',
          action: 'write',
          purpose: 'Carga semilla DEV_',
        },
      ],
      history: [
        {
          id: `hist5_seed_${suffix}`,
          atISO: nowISO,
          actorUid: 'dev_kine_1',
          actorName: 'DEV_Lic. Sofía Martínez',
          actorRole: 'Fisioterapeuta',
          action: 'Carga inicial DEV_ Etapa 5',
          toStatus: status,
        },
      ],
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      ...extra,
    };
  };

  if (isGym) {
    return [
      makeSeed('001', 'AX-05-001', 'DEV_Ingreso Kinésico Lumbalgia Mecánica Socio', 'Validado Profesional', {
        chiefComplaint: 'Sobrecarga lumbar tras remo con barra sin fatiga neurológica',
        onsetDateISO: '2026-12-06',
        onsetMode: 'Progresiva / Sobrecarga',
        patientGoal: 'Volver a entrenar fuerza base sin molestia matinal',
      }, { personId: 'dev_soc_1', personName: 'DEV_Martín Paz', personDniMasked: '***418' }),
      makeSeed('044', 'AX-05-044', `DEV_Ruta ${STAGE5_REGION_ROUTES[3].regionName} — Fase 2`, 'Fase 2 · Movilidad', {
        currentPhase: 'Fase 2',
        specificStructure: 'Columna Lumbar / Core',
        phaseProtocolApplied: STAGE5_REGION_ROUTES[3].phase2Focus,
        benchmarksVerified: STAGE5_REGION_ROUTES[3].dischargeBenchmarks,
      }, { personId: 'dev_soc_1', personName: 'DEV_Martín Paz' }),
      makeSeed('091', 'AX-05-091', 'DEV_Ocupación Box Kinesiología Apex', 'Disponible', {
        boxName: 'Box Rehabilitación Apex #1',
        slotsBookedToday: 7,
        slotsCapacityToday: 10,
        boxStatus: 'Disponible',
      }),
      makeSeed('094', 'AX-05-094', 'DEV_SLA Intervalo Evaluación -> 1ª Sesión', 'En Meta SLA', {
        initialEvalDateISO: '2026-12-05',
        firstSessionDateISO: '2026-12-07',
        slaMaxDays: 3,
      }),
    ];
  }

  return [
    makeSeed('003', 'AX-05-003', 'DEV_Mapa Corporal Zona Sintomática Rodilla Der.', 'Mapeado', {
      primaryZoneId: STAGE5_BODY_MAP_ZONES[10].id,
      laterality: 'Derecha',
      secondaryZones: 'Tendón rotuliano polo inferior',
      symptomQuality: 'Localizado / Punzante',
    }, {
      personId: 'dev_ath_1',
      personName: 'DEV_Mateo Valenzuela',
      personDniMasked: '***812',
      clinicalPrivateNotes: 'Dolor focalizado en polo inferior rotuliano tras carga de saltos.',
    }),
    makeSeed('008', 'AX-05-008', 'DEV_Consentimiento Evaluación Física Juveniles Sub-15', 'Consentimiento Verificado', {
      consentTemplateCode: `${STAGE5_CONSENT_TEMPLATES[0].code} · ${STAGE5_CONSENT_TEMPLATES[0].procedure}`,
      patientUnderstandsScope: true,
      legalGuardianName: 'DEV_Laura Valenzuela (Madre)',
      consentDateISO: '2026-12-05',
    }, {
      personId: 'dev_ath_minor_1',
      personName: 'DEV_Tomás Valenzuela',
      isMinorSubject: true,
      guardianConsentVerified: true,
      guardianUids: ['demo_fam_1'],
      coordinatorApproved: true,
    }),
    makeSeed('011', 'AX-05-011', 'DEV_Goniometría Flexión Rodilla Derecha', 'Control Comparado', {
      jointMotion: 'Flexión de rodilla',
      affectedDeg: 124,
      contralateralDeg: 136,
      motionMode: 'Activo indoloro',
    }, { personId: 'dev_ath_1', personName: 'DEV_Mateo Valenzuela' }),
    makeSeed('017', 'AX-05-017', 'DEV_Single Hop Protocolo Readaptación', 'Medido', {
      hopProtocol: 'Single Hop Distance (cm)',
      affectedHop: 169,
      contralateralHop: 184,
      landingQuality: 'Aterrizaje estable 2s',
    }, { personId: 'dev_ath_1', personName: 'DEV_Mateo Valenzuela' }),
    makeSeed('024', 'AX-05-024', 'DEV_Prescripción Domiciliaria Rodilla Fase 2', 'Entregado al Paciente', {
      homeRoutineList: '1) Isometría cuádriceps 5x45s · 2) Puente unipodal 3x8/l · 3) Y-Balance controlado 3x6',
      dailyFrequency: '1 vez por día',
      stopSignalRule: 'Detener si dolor supera 3/10 o aumenta rigidez a 24h',
    }, {
      personId: 'dev_ath_1',
      personName: 'DEV_Mateo Valenzuela',
      linkedUserId: 'demo_ath_1',
      functionalRestrictionsSummary: 'Rutina domiciliaria activa; sin saltos reactivos hasta control T2.',
    }),
    makeSeed('036', 'AX-05-036', 'DEV_Comparador Semanal Síntomas Rodilla', 'Tendencia Favorable', {
      prevWeekPain: 5.4,
      currWeekPain: 2.3,
      prevWeekFunctionPct: 60,
      currWeekFunctionPct: 86,
    }, { personId: 'dev_ath_1', personName: 'DEV_Mateo Valenzuela' }),
    makeSeed('042', 'AX-05-042', 'DEV_Ruta Rodilla — Fase 3 Fuerza y Control', 'Fase 3 · Fuerza', {
      currentPhase: 'Fase 3',
      specificStructure: 'Rodilla Derecha',
      phaseProtocolApplied: STAGE5_REGION_ROUTES[1].phase3Focus,
      benchmarksVerified: STAGE5_REGION_ROUTES[1].dischargeBenchmarks,
    }, { personId: 'dev_ath_1', personName: 'DEV_Mateo Valenzuela' }),
    makeSeed('051', 'AX-05-051', 'DEV_Matriz RTW Mateo Valenzuela', 'Parcialmente Apto', {
      criterionPainFree: true,
      criterionFullRom: true,
      criterionStrength90: true,
      criterionHopLsi90: true,
      criterionSportGestures: false,
      criterionPsychReady: true,
    }, {
      personId: 'dev_ath_1',
      personName: 'DEV_Mateo Valenzuela',
      functionalRestrictionsSummary: '5/6 criterios RTW (83%): pendiente validación de gestos específicos con oposición.',
    }),
    makeSeed('077', 'AX-05-077', 'DEV_Nota Clínica Cerrada — Evaluación T1', 'Cerrada (Bloqueada)', {
      noteRef: 'Evaluación Control T1',
      finalContent: 'Sin derrame articular; progresión a Fase 3 validada sin eventos adversos.',
      lockImmediately: true,
    }, {
      personId: 'dev_ath_1',
      personName: 'DEV_Mateo Valenzuela',
      isLocked: true,
      clinicalPrivateNotes: 'Nota clínica bloqueada: ROM 124°, fuerza cuádriceps 91% contralateral.',
    }),
    makeSeed('083', 'AX-05-083', 'DEV_Informe Funcional para DT — Mateo Valenzuela', 'Emitido para DT', {
      fieldAvailability: 'Práctica parcial con restricciones',
      suggestedMaxMinutes: 35,
      coachOperationalNote: 'Habilitado para posesión y pases; evitar sprints > 85% y duelos divididos.',
    }, {
      personId: 'dev_ath_1',
      personName: 'DEV_Mateo Valenzuela',
      functionalRestrictionsSummary: 'Práctica parcial hasta 35 min; evitar sprints > 85% y choques.',
      clinicalPrivateNotes: 'Dato clínico oculto a cuerpo técnico: seguimiento polo inferior rotuliano.',
    }),
    makeSeed('095', 'AX-05-095', 'DEV_Continuidad Mensual Servicio Kinesiología', 'Continuidad Alta', {
      scheduledSessionsCount: 44,
      completedSessionsCount: 41,
      dropoutsCount: 1,
    }),
    makeSeed('100', 'AX-05-100', 'DEV_Informe Mensual Servicio Kinesiología', 'Generado', {
      reportMonth: '2026-12',
      activeEpisodesCount: 9,
      dischargesCount: 4,
      sessionsDelivered: 78,
      executiveSummary: 'Continuidad 93.2%, intervalo eval-1ª sesión 2 días, cero eventos adversos mayores.',
    }),
  ];
}
