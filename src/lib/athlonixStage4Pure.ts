import { getDietaryAllergySafetyNotice } from '../data/athlonixOrgCatalog.ts';
import { isAx02ClinicalAuthorized } from '../data/athlonixRoleCatalog.ts';
import {
  type Ax04CapabilityProfile,
  type Ax04CategoryId,
  type Ax04ClinicalRestrictionMode,
  type Ax04PrivacyTier,
  STAGE4_EQUIPMENT_SWAPS,
  STAGE4_OLDER_ADULT_SAFE_GUIDES,
  STAGE4_PAIN_SAFE_SWAPS,
  STAGE4_STRENGTH_EXPERIENCE_TEMPLATES,
  getStage4Capability,
} from '../data/athlonixStage4Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  computeDeterministicIdempotencyKeyPure,
} from './athlonixValidation.ts';

export interface Stage4HistoryEntry {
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

export interface Stage4Record {
  id: string;
  institutionId: string;
  ax04Code: string; // 'AX-04-001' .. 'AX-04-100'
  categoryId: Ax04CategoryId;
  title: string;
  status: string;
  privacyTier: Ax04PrivacyTier;
  clinicalRestrictionMode: Ax04ClinicalRestrictionMode;
  sedeId?: string;
  sedeName?: string;
  discipline?: string;
  categoryName?: string;
  personId?: string;
  personName?: string;
  linkedUserId?: string;
  guardianUids: string[];
  isMinorSubject: boolean;
  guardianConsentVerified: boolean;
  coordinatorApproved: boolean;
  responsibleUid: string;
  responsibleName: string;
  responsibleRole: string;
  ownerUid: string;
  payload: Record<string, string | number | boolean>;
  derivedSummary?: Record<string, string | number | boolean>;
  clinicalPrivateNotes?: string;
  functionalRestrictionsSummary?: string;
  allergySource?: string;
  dietaryValidatedByProfessional?: boolean;
  safetyNotice?: string;
  idempotencyKey?: string;
  isDevSeed?: boolean;
  history: Stage4HistoryEntry[];
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage4AccessCheckResult {
  allowed: boolean;
  reason?: string;
  redactedClinical: boolean;
  canEditClinical: boolean;
}

export interface Stage4ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  safetyNotice?: string;
}

export interface Stage4BatchRowInput {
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

export interface Stage4BatchPreviewRow {
  rowNumber: number;
  title: string;
  personName?: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface Stage4BatchPreviewResult {
  ax04Code: string;
  institutionId: string;
  idempotencyKey: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  rows: Stage4BatchPreviewRow[];
}

export interface Stage4DerivedMetrics {
  headline: string;
  badge: string;
  severity: 'ok' | 'warning' | 'alert';
  details: Array<{ label: string; value: string }>;
  raw: Record<string, string | number | boolean>;
  recommendation?: string;
}

const LEADERSHIP_ROLES: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const SC_COACH_ROLES: SportProRole[] = ['Preparador Físico', 'Director Técnico (DT)', 'Entrenador', 'Profesor'];
const HEALTH_BASE_ROLES: SportProRole[] = ['Fisioterapeuta', 'Nutricionista'];

export function isHealthClinicalViewerStage4Pure(
  baseRole: SportProRole,
  ax02RoleCode?: string
): boolean {
  if (ax02RoleCode) {
    return isAx02ClinicalAuthorized(ax02RoleCode);
  }
  return LEADERSHIP_ROLES.includes(baseRole) || HEALTH_BASE_ROLES.includes(baseRole);
}

export function isDerivedClinicalViewerStage4Pure(ax02RoleCode?: string): boolean {
  return ax02RoleCode === 'AX-02-098';
}

// ============================================================================
// DETERMINISTIC S&C CALCULATORS (ZERO PAID AI)
// ============================================================================
export function computeStage4DerivedMetricsPure(
  capability: Ax04CapabilityProfile,
  payload: Record<string, string | number | boolean>
): Stage4DerivedMetrics | null {
  const num = (k: string, fallback = 0): number => {
    const v = Number(payload[k]);
    return Number.isFinite(v) ? v : fallback;
  };
  const str = (k: string, fallback = ''): string => String(payload[k] ?? fallback).trim();

  switch (capability.calculatorKind) {
    case '1rm_experience': {
      const loadKg = Math.max(0, num('loadKg', 80));
      const reps = Math.max(1, Math.min(20, num('repsDone', 5)));
      const targetPct = Math.max(30, Math.min(100, num('targetIntensityPct', 80)));
      const exp = str('experienceLevel', 'Intermedio');
      const est1Rm = reps === 1 ? loadKg : Number((loadKg * (1 + reps / 30)).toFixed(1));
      const prescribedKg = Number(((est1Rm * targetPct) / 100).toFixed(1));
      const tpl =
        STAGE4_STRENGTH_EXPERIENCE_TEMPLATES.find((t) =>
          t.level.toLowerCase().startsWith(exp.toLowerCase())
        ) || STAGE4_STRENGTH_EXPERIENCE_TEMPLATES[1];
      const detraining = num('detrainingWeeks', 0);
      const adjustedPct = detraining >= 3 ? Math.max(55, targetPct - 10) : targetPct;
      const safeReturnKg = Number(((est1Rm * adjustedPct) / 100).toFixed(1));

      return {
        headline: `1RM Est. ${est1Rm} kg · Prescripción ${detraining >= 3 ? safeReturnKg : prescribedKg} kg (${adjustedPct}%)`,
        badge: `${tpl.sets} · ${tpl.repsRange}`,
        severity: detraining >= 3 && targetPct > 80 ? 'warning' : 'ok',
        details: [
          { label: '1RM Estimado (Epley)', value: `${est1Rm} kg` },
          { label: 'Carga Objetivo', value: `${detraining >= 3 ? safeReturnKg : prescribedKg} kg` },
          { label: 'Guía Nivel', value: `${tpl.intensityPct} · ${tpl.rir}` },
          { label: 'Pausa Recomendada', value: tpl.restSec },
        ],
        raw: { est1Rm, prescribedKg, adjustedPct, safeReturnKg },
        recommendation:
          detraining >= 3
            ? `Por ${detraining} semanas de pausa previa, reducir % de retorno a ~${adjustedPct}% (${safeReturnKg} kg).`
            : tpl.focus,
      };
    }

    case 'hypertrophy_volume': {
      const weeklySets = Math.max(0, num('weeklySets', 12));
      const rir = Math.max(0, Math.min(6, num('rirTarget', 2)));
      const zone =
        weeklySets < 6
          ? 'Mantenimiento / Sub-MEV'
          : weeklySets <= 10
          ? 'MEV (Mínimo Efectivo)'
          : weeklySets <= 18
          ? 'MAV (Volumen Óptimo Adaptativo)'
          : 'Alto / Cercano a MRV (Vigilar fatiga)';
      const severity = weeklySets > 20 || rir === 0 ? 'warning' : 'ok';
      return {
        headline: `${weeklySets} series/sem · RIR ${rir}`,
        badge: zone,
        severity,
        details: [
          { label: 'Grupo Muscular', value: str('muscleGroup', 'General') },
          { label: 'Clasificación Volumen', value: zone },
          { label: 'Intensidad Relativa', value: `${rir} RIR (aprox. RPE ${Math.max(5, 10 - rir)})` },
        ],
        raw: { weeklySets, rir, zone },
        recommendation:
          weeklySets > 20
            ? 'Volumen superior a 20 series semanales: validar tolerancia articular y sueño antes de incrementar.'
            : 'Rango efectivo sólido dentro de zona adaptativa.',
      };
    }

    case 'vbt_power': {
      const vel = Math.max(0.1, num('targetVelocityMs', 0.85));
      const cutoff = Math.max(5, Math.min(40, num('velocityLossCutoffPct', 10)));
      const vbtZone =
        vel >= 1.0
          ? 'Velocidad-Fuerza / Balístico (>1.0 m/s)'
          : vel >= 0.75
          ? 'Potencia Óptima (0.75–1.0 m/s)'
          : vel >= 0.5
          ? 'Fuerza-Velocidad (0.50–0.75 m/s)'
          : 'Fuerza Máxima (<0.50 m/s)';
      const minAcceptableMs = Number((vel * (1 - cutoff / 100)).toFixed(2));
      return {
        headline: `${vel} m/s obj. · Corte serie en ${minAcceptableMs} m/s`,
        badge: vbtZone,
        severity: cutoff > 20 ? 'warning' : 'ok',
        details: [
          { label: 'Zona VBT', value: vbtZone },
          { label: 'Velocidad de Corte', value: `${minAcceptableMs} m/s (-${cutoff}%)` },
          { label: 'Volumen', value: `${num('setsCount', 4)}x${num('repsTarget', 4)}` },
        ],
        raw: { targetVelocityMs: vel, minAcceptableMs, cutoff },
        recommendation:
          cutoff > 20
            ? 'Pérdida >20% induce fatiga metabólica excesiva para sesiones puras de potencia; considerar corte <=15%.'
            : 'Control óptimo de intención concéntrica sin fatiga residual elevada.',
      };
    }

    case 'interval_aerobic': {
      const masKmh = Math.max(8, num('masKmh', 17));
      const pct = Math.max(50, Math.min(140, num('intensityPct', 100)));
      const workSec = Math.max(5, num('workSec', 15));
      const restSec = Math.max(0, num('restSec', 15));
      const reps = Math.max(1, num('repsPerSet', 10));
      const sets = Math.max(1, num('setsCount', 2));

      const targetKmh = Number(((masKmh * pct) / 100).toFixed(2));
      const speedMs = Number((targetKmh / 3.6).toFixed(2));
      const metersPerRep = Number((speedMs * workSec).toFixed(1));
      const totalMeters = Math.round(metersPerRep * reps * sets);
      const totalWorkMin = Number(((workSec * reps * sets) / 60).toFixed(1));

      return {
        headline: `${metersPerRep} m / rep a ${targetKmh} km/h (${pct}% VAM)`,
        badge: `Total ${totalMeters} m · ${totalWorkMin} min útiles`,
        severity: pct >= 120 && restSec < workSec ? 'warning' : 'ok',
        details: [
          { label: 'Velocidad Objetivo', value: `${targetKmh} km/h (${speedMs} m/s)` },
          { label: 'Distancia por Pasada', value: `${metersPerRep} m en ${workSec}s` },
          { label: 'Metraje Total', value: `${totalMeters} m` },
          { label: 'Relación Trabajo:Pausa', value: `${workSec}s : ${restSec}s` },
        ],
        raw: { targetKmh, speedMs, metersPerRep, totalMeters },
        recommendation:
          pct >= 120 && restSec < workSec
            ? 'Intensidad supramáxima con micropausa corta: monitorear lactato/RPE y calidad de giro.'
            : 'Dosificación intermitente consistente con el perfil aeróbico VAM.',
      };
    }

    case 'sprint_splits': {
      const d1 = Math.max(1, num('split1DistM', 10));
      const t1 = Math.max(0.2, num('split1TimeSec', 1.75));
      const d2 = Math.max(d1 + 1, num('split2DistM', 30));
      const t2 = Math.max(t1 + 0.1, num('split2TimeSec', 4.0));
      const v1Ms = Number((d1 / t1).toFixed(2));
      const dDelta = d2 - d1;
      const tDelta = Number((t2 - t1).toFixed(2));
      const vFlyingMs = Number((dDelta / tDelta).toFixed(2));
      const peakEstKmh = Number((Math.max(v1Ms, vFlyingMs) * 3.6).toFixed(1));
      return {
        headline: `0-${d1}m: ${v1Ms} m/s · Tramo final (${d1}-${d2}m): ${vFlyingMs} m/s`,
        badge: `Pico tramo ${peakEstKmh} km/h`,
        severity: vFlyingMs < v1Ms ? 'warning' : 'ok',
        details: [
          { label: `Velocidad 0-${d1}m`, value: `${v1Ms} m/s (${(v1Ms * 3.6).toFixed(1)} km/h)` },
          { label: `Velocidad ${d1}-${d2}m`, value: `${vFlyingMs} m/s (${(vFlyingMs * 3.6).toFixed(1)} km/h)` },
          { label: 'Tiempo Parcial Final', value: `${tDelta} s en ${dDelta} m` },
        ],
        raw: { v1Ms, vFlyingMs, peakEstKmh, tDelta },
        recommendation:
          vFlyingMs < v1Ms
            ? 'Se detecta desaceleración en el tramo final; revisar pausa entre sprints o mecánica frontal.'
            : 'Curva de aceleración progresiva consistente.',
      };
    }

    case 'plyo_contacts': {
      const sets = Math.max(1, num('setsCount', 4));
      const reps = Math.max(1, num('repsPerSet', 6));
      const limbs = Math.max(1, Math.min(2, num('limbsMultiplier', 1)));
      const contacts = sets * reps * limbs;
      const tier = str('intensityTier', 'Medio');
      const limit = tier.startsWith('Alto') ? 50 : tier.startsWith('Medio') ? 100 : 150;
      const overLimit = contacts > limit;

      const leftVal = num('leftMetric', 0);
      const rightVal = num('rightMetric', 0);
      let lsiPct: number | null = null;
      if (leftVal > 0 && rightVal > 0) {
        lsiPct = Number(((Math.min(leftVal, rightVal) / Math.max(leftVal, rightVal)) * 100).toFixed(1));
      }
      const lsiAlert = lsiPct !== null && lsiPct < 90;

      return {
        headline: lsiPct !== null ? `Simetría LSI ${lsiPct}% · ${contacts} contactos` : `${contacts} contactos totales (${tier})`,
        badge: lsiAlert ? 'Alerta Asimetría <90%' : overLimit ? `Excede tope (${limit})` : 'Dentro de rango seguro',
        severity: lsiAlert || overLimit ? 'alert' : 'ok',
        details: [
          { label: 'Contactos Totales', value: `${contacts} apoyos (tope guía ${limit})` },
          ...(lsiPct !== null ? [{ label: 'Índice Simetría Bilateral (LSI)', value: `${lsiPct}%` }] : []),
          { label: 'Nivel Intensidad', value: tier },
        ],
        raw: { contacts, limit, overLimit, ...(lsiPct !== null ? { lsiPct, lsiAlert } : {}) },
        recommendation: lsiAlert
          ? 'Asimetría bilateral >10% (LSI <90%): priorizar fuerza unilateral y aterrizajes antes de avanzar intensidad pliométrica.'
          : overLimit
          ? `Volumen de ${contacts} contactos supera el tope recomendado (${limit}) para nivel ${tier}.`
          : 'Volumen de impactos y simetría dentro de parámetros operativos seguros.',
      };
    }

    case 'readiness_adjust': {
      const readiness = Math.max(0, Math.min(100, num('readinessPct', 80)));
      const plannedSets = Math.max(1, num('plannedSets', 16));
      const factor = readiness >= 75 ? 1 : readiness >= 55 ? 0.8 : 0.6;
      const adjustedSets = Math.max(1, Math.round(plannedSets * factor));
      const deltaPct = Math.round((factor - 1) * 100);
      const modeLabel =
        readiness >= 75
          ? '100% Carga Normal'
          : readiness >= 55
          ? 'Adaptar Volumen (-20%)'
          : 'Regenerativo / Descarga (-40%)';

      return {
        headline: `${modeLabel} -> ${adjustedSets} de ${plannedSets} series`,
        badge: `Readiness ${readiness}%`,
        severity: readiness < 55 ? 'alert' : readiness < 75 ? 'warning' : 'ok',
        details: [
          { label: 'Series Planificadas', value: String(plannedSets) },
          { label: 'Series Ajustadas', value: `${adjustedSets} (${deltaPct >= 0 ? '+0' : deltaPct}%)` },
          { label: 'Directiva Operativa', value: modeLabel },
        ],
        raw: { readiness, plannedSets, adjustedSets, deltaPct },
        recommendation:
          readiness < 55
            ? 'Readiness crítico (<55%): reemplazar estímulo neural/máximo por movilidad, técnica suave y descarga.'
            : readiness < 75
            ? 'Readiness moderado: recortar 20% de series accesorias manteniendo calidad técnica del bloque principal.'
            : 'Disponibilidad óptima para ejecutar la sesión completa.',
      };
    }

    case 'pain_substitution': {
      const zoneKey = str('discomfortZone', 'rodilla_anterior');
      const vas = Math.max(0, Math.min(10, num('vasScore', 2)));
      const rule = STAGE4_PAIN_SAFE_SWAPS[zoneKey] || STAGE4_PAIN_SAFE_SWAPS.rodilla_anterior;
      const escalate = vas >= rule.escalateIfVasGe;
      return {
        headline: `Reemplazo ${rule.zone} · EVA ${vas}/10`,
        badge: escalate ? 'Derivar a Kinesiología (EVA >=4)' : 'Sustitución Operativa Segura',
        severity: escalate ? 'alert' : 'warning',
        details: [
          { label: 'Evitar Hoy', value: rule.avoidPatterns },
          { label: 'Alternativas Seguras', value: rule.safeAlternatives },
          { label: 'Regla Operativa', value: rule.loadRule },
        ],
        raw: { zoneKey, vas, escalate, safeAlternatives: rule.safeAlternatives },
        recommendation: escalate
          ? 'EVA >= 4/10: suspender carga zonal e iniciar reporte a Kinesiología (AX-04-096). No emitir diagnóstico.'
          : `Sustituir temporalmente por: ${rule.safeAlternatives}.`,
      };
    }

    case 'equipment_swap': {
      const missing = str('missingEquipment', '');
      const match = STAGE4_EQUIPMENT_SWAPS.find((e) => e.missing === missing);
      if (!match) {
        return {
          headline: 'Equipamiento Completo Disponible',
          badge: 'Sin sustituciones requeridas',
          severity: 'ok',
          details: [{ label: 'Disponible', value: str('availableEquipment', 'Sala completa') }],
          raw: { swapRequired: false },
        };
      }
      return {
        headline: `Sin ${match.missing} -> ${match.available}`,
        badge: 'Patrón Preservado',
        severity: 'ok',
        details: [
          { label: 'Faltante', value: match.missing },
          { label: 'Reemplazo Sugerido', value: match.patternPreserved },
        ],
        raw: { swapRequired: true, patternPreserved: match.patternPreserved },
        recommendation: match.patternPreserved,
      };
    }

    case 'compliance_adherence': {
      const planned = Math.max(1, num('plannedLoad', 100));
      const completed = Math.max(0, num('completedLoad', 90));
      const ratioPct = Number(((completed / planned) * 100).toFixed(1));
      const deltaPct = Number((ratioPct - 100).toFixed(1));
      const alertSpike = ratioPct > 125 || ratioPct < 70;
      return {
        headline: `Cumplimiento ${ratioPct}% (${completed} / ${planned})`,
        badge: ratioPct > 125 ? 'Alerta Sobrecarga (>125%)' : ratioPct < 70 ? 'Sub-estímulo (<70%)' : 'Adherencia Óptima',
        severity: alertSpike ? 'warning' : 'ok',
        details: [
          { label: 'Prescripto', value: String(planned) },
          { label: 'Completado', value: String(completed) },
          { label: 'Desvío %', value: `${deltaPct > 0 ? '+' : ''}${deltaPct}%` },
        ],
        raw: { planned, completed, ratioPct, deltaPct },
        recommendation:
          ratioPct > 125
            ? 'Exceso significativo sobre lo prescripto (+25%): verificar RPE real y riesgo agudo.'
            : ratioPct < 70
            ? 'Adherencia baja (<70%): revisar barreras de horario, fatiga o asistencia.'
            : 'Ejecución alineada con la planificación física.',
      };
    }

    case 'effective_sets': {
      const sets = Math.max(1, num('setsCount', 4));
      const reps = Math.max(1, num('repsTarget', 6));
      const totalReps = sets * reps;
      return {
        headline: `${sets} series x ${reps} reps (${totalReps} reps totales)`,
        badge: totalReps <= 24 ? 'Fuerza / Neural' : 'Volumen / Mixto',
        severity: 'ok',
        details: [
          { label: 'Volumen por Ejercicio', value: `${totalReps} repeticiones efectivas` },
          { label: 'Esquema', value: `${sets} x ${reps}` },
        ],
        raw: { sets, reps, totalReps },
      };
    }

    case 'session_density': {
      const stations = Math.max(1, num('stationsCount', 5));
      const work = Math.max(5, num('workSec', 40));
      const rest = Math.max(0, num('restSec', 20));
      const rounds = Math.max(1, num('roundsCount', 3));
      const totalSec = stations * (work + rest) * rounds;
      const workSecTotal = stations * work * rounds;
      const densityPct = Math.round((workSecTotal / Math.max(1, totalSec)) * 100);
      const rpe = num('observedRpe', 7);
      return {
        headline: `Densidad ${densityPct}% · ${Math.round(totalSec / 60)} min totales`,
        badge: `${stations} est. x ${rounds} vueltas`,
        severity: densityPct >= 75 && rpe >= 8 ? 'warning' : 'ok',
        details: [
          { label: 'Trabajo Neto', value: `${Math.round(workSecTotal / 60)} min (${workSecTotal}s)` },
          { label: 'Duración Total Bloque', value: `${Math.round(totalSec / 60)} min` },
          { label: 'Densidad Útil', value: `${densityPct}%` },
        ],
        raw: { densityPct, totalSec, workSecTotal },
        recommendation:
          densityPct >= 75 && rpe >= 8
            ? 'Sesión de densidad muy alta (>75%) con RPE elevado: programar descarga posterior.'
            : 'Relación esfuerzo/pausa equilibrada para el circuito.',
      };
    }

    default:
      return null;
  }
}

// ============================================================================
// ACCESS CONTROL & CLINICAL REDACTION
// ============================================================================
export function evaluateStage4AccessPure(params: {
  capability: Ax04CapabilityProfile;
  viewerRole: SportProRole;
  viewerAx02RoleCode?: string;
  viewerUid: string;
  viewerInstitutionId: string;
  recordInstitutionId: string;
  recordPrivacyTier?: Ax04PrivacyTier;
  recordOwnerUid?: string;
  recordLinkedUserId?: string;
  recordGuardianUids?: string[];
  isMinorSubject?: boolean;
  guardianConsentVerified?: boolean;
  coordinatorApproved?: boolean;
}): Stage4AccessCheckResult {
  if (params.viewerInstitutionId !== params.recordInstitutionId && params.viewerRole !== 'Superadmin') {
    return {
      allowed: false,
      reason: 'Aislamiento multi-institución: el registro de preparación física pertenece a otra institución.',
      redactedClinical: true,
      canEditClinical: false,
    };
  }

  const isLeader = LEADERSHIP_ROLES.includes(params.viewerRole);
  const isCoachOrPf = SC_COACH_ROLES.includes(params.viewerRole);
  const isHealth = isHealthClinicalViewerStage4Pure(params.viewerRole, params.viewerAx02RoleCode);
  const isDerivedReadOnly = isDerivedClinicalViewerStage4Pure(params.viewerAx02RoleCode);
  const canEditClinical = isHealth && !isDerivedReadOnly;

  if (!isLeader && !params.capability.allowedRoles.includes(params.viewerRole)) {
    return {
      allowed: false,
      reason: `El rol "${params.viewerRole}" no tiene permisos para "${params.capability.title}".`,
      redactedClinical: true,
      canEditClinical: false,
    };
  }

  const privacyTier = params.recordPrivacyTier || params.capability.privacyTier;
  const isStaff = isLeader || isCoachOrPf || isHealth;

  if (privacyTier === 'staff_internal' && !isStaff) {
    return {
      allowed: false,
      reason: 'Contenido técnico de preparación física reservado al cuerpo técnico y dirección.',
      redactedClinical: true,
      canEditClinical: false,
    };
  }

  if (privacyTier === 'athlete_shared' && !isStaff) {
    const isLinkedSelf = Boolean(params.recordLinkedUserId && params.recordLinkedUserId === params.viewerUid);
    const isCreator = Boolean(params.recordOwnerUid && params.recordOwnerUid === params.viewerUid);
    const isGuardian = Boolean(params.recordGuardianUids?.includes(params.viewerUid));
    if (!isLinkedSelf && !isCreator && !isGuardian) {
      return {
        allowed: false,
        reason: 'Acceso restringido: solo el deportista vinculado, su responsable legal o staff autorizado.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
  }

  if (privacyTier === 'family_authorized' && !isStaff) {
    const isLinkedGuardian = Boolean(params.recordGuardianUids?.includes(params.viewerUid));
    const isLinkedAthlete = Boolean(params.recordLinkedUserId && params.recordLinkedUserId === params.viewerUid);
    if (!isLinkedGuardian && !isLinkedAthlete) {
      return {
        allowed: false,
        reason: 'Solo el responsable legal vinculado o staff autorizado puede acceder a este documento familiar.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
    if (params.capability.code === 'AX-04-098' && !params.coordinatorApproved) {
      return {
        allowed: false,
        reason: 'Las comunicaciones a familias requieren aprobación previa de Coordinación / Dirección.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
    if (params.isMinorSubject && !params.guardianConsentVerified) {
      return {
        allowed: false,
        reason: 'Protección de menores: requiere consentimiento verificado del responsable legal.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
  }

  if (privacyTier === 'interdisciplinary_clinical' && !isStaff) {
    const isLinkedSelf = Boolean(params.recordLinkedUserId && params.recordLinkedUserId === params.viewerUid);
    if (!isLinkedSelf) {
      return {
        allowed: false,
        reason: 'Información interdisciplinaria confidencial reservada al equipo profesional.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
  }

  return {
    allowed: true,
    redactedClinical: !isHealth && !isDerivedReadOnly,
    canEditClinical,
  };
}

export function sanitizeStage4RecordForViewerPure(
  record: Stage4Record,
  viewerRole: SportProRole,
  viewerAx02RoleCode?: string
): Stage4Record {
  const isHealth = isHealthClinicalViewerStage4Pure(viewerRole, viewerAx02RoleCode);
  const isDerived = isDerivedClinicalViewerStage4Pure(viewerAx02RoleCode);
  const allowClinicalText = isHealth || isDerived;

  if (record.clinicalRestrictionMode === 'none' && !record.clinicalPrivateNotes) {
    return record;
  }

  const sanitizedPayload = { ...record.payload };
  if (!allowClinicalText && 'clinicalPrivateNotes' in sanitizedPayload) {
    sanitizedPayload.clinicalPrivateNotes =
      '[RESERVADO ÁREA DE SALUD — Ver restricciones funcionales operativas]';
  }

  let notice = record.safetyNotice || CLINICAL_NON_DIAGNOSTIC_DISCLAIMER;
  if (record.ax04Code === 'AX-04-097') {
    const dietary = getDietaryAllergySafetyNotice();
    notice = `${CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} ${dietary.estimationDisclaimer}`;
  } else if (record.ax04Code === 'AX-04-079') {
    notice = `${STAGE4_OLDER_ADULT_SAFE_GUIDES.redFlagsNote} ${CLINICAL_NON_DIAGNOSTIC_DISCLAIMER}`;
  }

  return {
    ...record,
    payload: sanitizedPayload,
    clinicalPrivateNotes: allowClinicalText
      ? record.clinicalPrivateNotes
      : record.clinicalPrivateNotes
      ? '[RESERVADO ÁREA DE SALUD — No visible para rol no-clínico]'
      : undefined,
    safetyNotice: notice,
  };
}

// ============================================================================
// VALIDATION & SAFETY SAFEGUARDS
// ============================================================================
const FORBIDDEN_DIAGNOSTIC_CLAIM_REGEX =
  /\b(diagn[oó]stico\s+m[eé]dico|prescribo\s+f[aá]rmaco|receta\s+cl[ií]nica|dieta\s+terap[eé]utica\s+m[eé]dica|tratamiento\s+farmacol[oó]gico)\b/i;

export function validateStage4DraftPure(
  capability: Ax04CapabilityProfile,
  draft: {
    title: string;
    institutionId: string;
    isMinorSubject?: boolean;
    guardianConsentVerified?: boolean;
    coordinatorApproved?: boolean;
    responsibleRole?: SportProRole;
    responsibleAx02RoleCode?: string;
    clinicalPrivateNotes?: string;
    allergySource?: string;
    dietaryValidatedByProfessional?: boolean;
    payload: Record<string, string | number | boolean>;
  }
): Stage4ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!draft.institutionId?.trim()) {
    errors.push('Falta institutionId para garantizar aislamiento multi-institución.');
  }
  if (!draft.title?.trim() || draft.title.trim().length < 3) {
    errors.push('Ingresá un título descriptivo de al menos 3 caracteres.');
  }

  for (const field of capability.fields) {
    if (!field.required || field.type === 'boolean') continue;
    const raw = draft.payload[field.key];
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      errors.push(`El campo obligatorio "${field.label}" debe completarse.`);
    }
  }

  // Non-diagnostic safeguard check across free-text fields
  const serializedText = Object.values(draft.payload)
    .filter((v) => typeof v === 'string')
    .join(' ');
  if (FORBIDDEN_DIAGNOSTIC_CLAIM_REGEX.test(serializedText)) {
    errors.push(
      'Regla de profesionalidad: no se permiten diagnósticos médicos, prescripciones farmacológicas ni dietas terapéuticas automáticas en campos operativos.'
    );
  }

  // Minor guardian verification
  if (capability.requiresMinorConsentCheck && draft.isMinorSubject) {
    const consentOk = Boolean(
      draft.guardianConsentVerified || draft.payload.guardianConsentVerified === true
    );
    if (!consentOk) {
      errors.push(
        `Protección de menores (${capability.title}): es obligatorio verificar el consentimiento del responsable legal.`
      );
    }
  }

  // Clinical privacy enforcement
  const clinicalNotes = String(
    draft.clinicalPrivateNotes ?? draft.payload.clinicalPrivateNotes ?? ''
  ).trim();
  if (
    clinicalNotes &&
    draft.responsibleRole &&
    !isHealthClinicalViewerStage4Pure(draft.responsibleRole, draft.responsibleAx02RoleCode)
  ) {
    errors.push(
      'Solo profesionales de salud habilitados pueden redactar notas clínicas o kinésicas reservadas; usá el campo operativo no-clínico.'
    );
  }

  let safetyNotice: string | undefined;
  if (capability.clinicalRestrictionMode !== 'none') {
    safetyNotice = CLINICAL_NON_DIAGNOSTIC_DISCLAIMER;
  }

  // Nutrition coordination safeguards (AX-04-097)
  if (capability.code === 'AX-04-097') {
    const dietary = getDietaryAllergySafetyNotice();
    safetyNotice = `${CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} ${dietary.estimationDisclaimer} ${dietary.sourceLabel}`;
    const allergyText = String(draft.payload.allergyDeclared || '').trim();
    const sourceText = String(draft.allergySource || draft.payload.allergySource || '').trim();
    const validated = Boolean(
      draft.dietaryValidatedByProfessional ?? draft.payload.validatedByNutritionist
    );
    if (allergyText && allergyText.toLowerCase() !== 'ninguna declarada' && !sourceText) {
      errors.push('En alergias/intolerancias declaradas es obligatorio indicar la fuente de datos.');
    }
    if (!validated) {
      warnings.push(
        'Pauta nutricional estimada: queda pendiente de validación por Nutricionista matriculado (no constituye dieta clínica).'
      );
    }
  }

  // Family templates (AX-04-098)
  if (capability.code === 'AX-04-098') {
    const coordOk = Boolean(draft.coordinatorApproved || draft.payload.coordinatorApproved === true);
    if (!coordOk) {
      warnings.push('Quedará en borrador hasta contar con aprobación de Coordinación / Dirección.');
    }
  }

  // Older adult safe strength guard (AX-04-079)
  if (capability.code === 'AX-04-079' && draft.payload.medicalClearanceOnFile === false) {
    warnings.push(
      'Adulto mayor sin apto médico confirmado en legajo: restringir a movilidad suave y solicitar constancia médica.'
    );
  }

  // Surface distribution % sanity check (AX-04-036)
  if (capability.code === 'AX-04-036') {
    const sum =
      Number(draft.payload.softSurfacePct || 0) +
      Number(draft.payload.woodSurfacePct || 0) +
      Number(draft.payload.hardSurfacePct || 0);
    if (sum !== 100) {
      warnings.push(`La distribución por superficie suma ${sum}% (se recomienda totalizar 100%).`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    safetyNotice,
  };
}

// ============================================================================
// WORKFLOW TRANSITIONS & PRESCRIPTION AUDIT
// ============================================================================
export function transitionStage4WorkflowPure(params: {
  record: Stage4Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  actorAx02RoleCode?: string;
  note?: string;
}): { ok: boolean; record?: Stage4Record; error?: string } {
  const cap = getStage4Capability(params.record.ax04Code);
  if (!cap) {
    return { ok: false, error: 'Capacidad AX-04 inválida.' };
  }

  const needsApprovalRole =
    params.nextStatus.includes('Aprobado') ||
    params.nextStatus.includes('Autorizado') ||
    params.nextStatus.includes('Publicado') ||
    params.nextStatus === 'Validado Salud + PF' ||
    params.nextStatus === 'Validado Nutricionista';

  if (needsApprovalRole) {
    const allowedApprovers: SportProRole[] = [
      ...LEADERSHIP_ROLES,
      'Director Técnico (DT)',
      'Preparador Físico',
      'Fisioterapeuta',
      'Nutricionista',
    ];
    if (!allowedApprovers.includes(params.actorRole as SportProRole)) {
      return {
        ok: false,
        error: `La transición a "${params.nextStatus}" requiere rol habilitado de Preparación Física, Salud o Dirección.`,
      };
    }
  }

  if (
    params.record.ax04Code === 'AX-04-098' &&
    params.nextStatus === 'Publicado a Familias' &&
    params.record.isMinorSubject &&
    !params.record.guardianConsentVerified
  ) {
    return {
      ok: false,
      error: 'Protección de menores: no se puede publicar comunicación familiar sin consentimiento parental verificado.',
    };
  }

  const nowISO = new Date().toISOString();
  const nextCoordApproved =
    params.record.coordinatorApproved ||
    params.nextStatus.includes('Aprobado') ||
    params.nextStatus.includes('Autorizado') ||
    params.nextStatus === 'Publicado a Familias';

  const entry: Stage4HistoryEntry = {
    id: `hist4_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: 'Cambio de estado operativo',
    fromStatus: params.record.status,
    toStatus: params.nextStatus,
    previousValue: params.record.status,
    newValue: params.nextStatus,
    note: params.note?.trim() || undefined,
  };

  return {
    ok: true,
    record: {
      ...params.record,
      status: params.nextStatus,
      coordinatorApproved: nextCoordApproved,
      updatedAtISO: nowISO,
      history: [entry, ...params.record.history].slice(0, 40),
    },
  };
}

// ============================================================================
// BATCH DRY-RUN PREVIEW & IDEMPOTENCY
// ============================================================================
export function buildStage4BatchPreviewPure(params: {
  ax04Code: string;
  institutionId: string;
  rows: Stage4BatchRowInput[];
}): Stage4BatchPreviewResult {
  const cap = getStage4Capability(params.ax04Code);
  if (!cap) {
    throw new Error(`Capacidad AX-04 desconocida: ${params.ax04Code}`);
  }

  const previewRows: Stage4BatchPreviewRow[] = params.rows.map((r, idx) => {
    const check = validateStage4DraftPure(cap, {
      title: r.title,
      institutionId: params.institutionId,
      isMinorSubject: r.isMinorSubject,
      guardianConsentVerified: r.guardianConsentVerified,
      coordinatorApproved: r.coordinatorApproved,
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
    ax04Code: params.ax04Code,
    institutionId: params.institutionId,
    rows: params.rows.map((r) => `${r.title}|${r.personId || ''}|${r.categoryName || ''}`),
  });

  return {
    ax04Code: params.ax04Code,
    institutionId: params.institutionId,
    idempotencyKey: computeDeterministicIdempotencyKeyPure(digestSource),
    totalRows: previewRows.length,
    validRows: previewRows.filter((r) => r.valid).length,
    errorRows: previewRows.filter((r) => !r.valid).length,
    rows: previewRows,
  };
}

// ============================================================================
// ANALYTICS
// ============================================================================
export interface Stage4ComputedAnalytics {
  totalRecords: number;
  byCategory: Record<Ax04CategoryId, number>;
  avgCompliancePct: number | null;
  avgSymmetryLsiPct: number | null;
  highAlertCount: number;
  pendingHealthOrConsentCount: number;
}

export function computeStage4AnalyticsPure(records: Stage4Record[]): Stage4ComputedAnalytics {
  const byCategory: Record<Ax04CategoryId, number> = {
    '4.1': 0,
    '4.2': 0,
    '4.3': 0,
    '4.4': 0,
    '4.5': 0,
    '4.6': 0,
    '4.7': 0,
    '4.8': 0,
    '4.9': 0,
    '4.10': 0,
  };

  const compliances: number[] = [];
  const lsis: number[] = [];
  let highAlertCount = 0;
  let pendingHealthOrConsentCount = 0;

  for (const r of records) {
    byCategory[r.categoryId] = (byCategory[r.categoryId] || 0) + 1;
    const cap = getStage4Capability(r.ax04Code);
    const derived = cap ? computeStage4DerivedMetricsPure(cap, r.payload) : null;

    if (derived) {
      if (derived.severity === 'alert') highAlertCount += 1;
      if (typeof derived.raw.ratioPct === 'number') {
        compliances.push(derived.raw.ratioPct);
      }
      if (typeof derived.raw.lsiPct === 'number') {
        lsis.push(derived.raw.lsiPct);
      }
    }

    if (
      r.status.includes('Pendiente') ||
      r.status.includes('En Evaluación') ||
      r.status.includes('Borrador') ||
      (r.isMinorSubject && !r.guardianConsentVerified)
    ) {
      pendingHealthOrConsentCount += 1;
    }
  }

  const mean = (arr: number[]) =>
    arr.length === 0 ? null : Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));

  return {
    totalRecords: records.length,
    byCategory,
    avgCompliancePct: mean(compliances),
    avgSymmetryLsiPct: mean(lsis),
    highAlertCount,
    pendingHealthOrConsentCount,
  };
}

// ============================================================================
// SEPARATED DEV_ SEED GENERATOR (ZERO PAID AI, MULTI-INSTITUTION)
// ============================================================================
export function buildDevSeedStage4Records(institutionId: string): Stage4Record[] {
  const nowISO = '2026-12-10T09:00:00.000Z';
  const isGym = institutionId === 'inst_apex_gym';
  const isAcademy = institutionId === 'inst_academia_elite';
  const defaultDisc = isGym ? 'Musculación & Salud' : isAcademy ? 'Tenis / Pádel' : 'Fútbol';
  const defaultCat = isGym ? 'Socios Sala' : isAcademy ? 'Sub-16 Pro' : 'Primera División';

  const makeSeed = (
    suffix: string,
    ax04Code: string,
    title: string,
    status: string,
    payload: Record<string, string | number | boolean>,
    extra?: Partial<Stage4Record>
  ): Stage4Record => {
    const cap = getStage4Capability(ax04Code)!;
    const derived = computeStage4DerivedMetricsPure(cap, payload);
    return {
      id: `dev_st4_${institutionId}_${suffix}`,
      institutionId,
      ax04Code,
      categoryId: cap.categoryId,
      title,
      status,
      privacyTier: cap.privacyTier,
      clinicalRestrictionMode: cap.clinicalRestrictionMode,
      sedeId: 'sede_central',
      sedeName: isGym ? 'Sede Apex Fitness (DEV)' : 'Sede Central (DEV)',
      discipline: defaultDisc,
      categoryName: defaultCat,
      guardianUids: extra?.guardianUids || [],
      isMinorSubject: Boolean(extra?.isMinorSubject),
      guardianConsentVerified: Boolean(extra?.guardianConsentVerified),
      coordinatorApproved: extra?.coordinatorApproved ?? true,
      responsibleUid: 'dev_pf_1',
      responsibleName: 'DEV_PF Responsable',
      responsibleRole: 'Preparador Físico',
      ownerUid: 'dev_pf_1',
      payload,
      derivedSummary: derived?.raw,
      isDevSeed: true,
      history: [
        {
          id: `hist4_seed_${suffix}`,
          atISO: nowISO,
          actorUid: 'dev_pf_1',
          actorName: 'DEV_PF Responsable',
          actorRole: 'Preparador Físico',
          action: 'Carga inicial DEV_ Etapa 4',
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
      makeSeed('002', 'AX-04-002', 'DEV_Fuerza Base Sala — Socio Intermedio', 'Activo', {
        experienceLevel: 'Intermedio',
        referenceLift: 'Prensa Inclinada / Sentadilla Goblet',
        loadKg: 85,
        repsDone: 6,
        targetIntensityPct: 80,
      }),
      makeSeed('076', 'AX-04-076', 'DEV_Control Series Efectivas Dorsal/Espalda', 'Activo', {
        muscleGroup: 'Dorsal / Espalda',
        weeklySets: 14,
        rirTarget: 2,
        warmupExcluded: true,
      }),
      makeSeed('079', 'AX-04-079', 'DEV_Programa Fuerza Segura Adulto Mayor', 'Activo', {
        functionalPriority: 'Integral Adulto Mayor',
        medicalClearanceOnFile: true,
        breathingSafetyRule: STAGE4_OLDER_ADULT_SAFE_GUIDES.intensityRule,
        safeExercisesPlan: 'Sit-to-Stand 3x10 · Remo banda 3x12 · Equilibrio unipodal barra 3x20s/l.',
      }),
      makeSeed('090', 'AX-04-090', 'DEV_Adherencia Mensual Turno Mañana', 'Evaluado', {
        plannedLoad: 12,
        completedLoad: 11,
        dropoutRiskNote: '91.7% adherencia mensual; socio constante.',
      }),
    ];
  }

  return [
    makeSeed('002', 'AX-04-002', `DEV_Plantilla Fuerza Máxima ${defaultCat}`, 'Activo', {
      experienceLevel: 'Avanzado',
      referenceLift: 'Sentadilla Trasera',
      loadKg: 115,
      repsDone: 4,
      targetIntensityPct: 85,
    }),
    makeSeed('011', 'AX-04-011', `DEV_Intervalos 15/15 VAM — ${defaultCat}`, 'Activo', {
      masKmh: 17.8,
      intensityPct: 105,
      workSec: 15,
      restSec: 15,
      repsPerSet: 12,
      setsCount: 2,
    }),
    makeSeed('027', 'AX-04-027', 'DEV_Análisis Splits 10m-30m Fotocélula', 'Evaluado', {
      split1DistM: 10,
      split1TimeSec: 1.71,
      split2DistM: 30,
      split2TimeSec: 3.94,
      timingDevice: 'Fotocélulas',
    }, { personId: 'dev_ath_1', personName: 'DEV_Mateo Valenzuela' }),
    makeSeed('039', 'AX-04-039', 'DEV_Simetría Single Hop Bilateral (LSI)', 'Evaluado', {
      leftMetric: 168,
      rightMetric: 189,
      setsCount: 3,
      repsPerSet: 1,
      limbsMultiplier: 2,
      intensityTier: 'Medio (Multisaltos / Vallas)',
    }, { personId: 'dev_ath_1', personName: 'DEV_Mateo Valenzuela' }),
    makeSeed('055', 'AX-04-055', 'DEV_Sustitución Operativa Rodilla Anterior', 'Sustitución Aplicada', {
      discomfortZone: 'rodilla_anterior',
      vasScore: 3,
      originalExercise: 'Sentadilla profunda + Saltos cajón',
      operationalNote: 'Reemplazo temporal por Box Squat paralelo e isometría español; sin diagnóstico médico.',
    }, { personId: 'dev_ath_2', personName: 'DEV_Lucas Pereyra' }),
    makeSeed('092', 'AX-04-092', 'DEV_Consentimiento Batería Campo Juveniles Sub-15', 'Consentimiento Verificado', {
      batteryName: 'Evaluación Física Integral (Velocidad 10/30m, CMJ, 30-15 IFT)',
      evaluationDateISO: '2026-12-18',
      participantAcknowledged: true,
      guardianConsentVerified: true,
    }, {
      isMinorSubject: true,
      guardianConsentVerified: true,
      guardianUids: ['demo_fam_1'],
      personName: 'DEV_Plantel Formativo Sub-15',
    }),
    makeSeed('096', 'AX-04-096', 'DEV_Coordinación Kinesiología -> PF Readaptación', 'Pauta Operativa Emitida', {
      rtpPhase: 'Fase 3: Readaptación en campo sin contacto',
      functionalRestrictions: 'Evitar cambios de dirección >90° por 7 días; permitido sprint lineal progresivo hasta 80%.',
      clinicalPrivateNotes: 'Nota kinésica reservada: palpación asintomática, fuerza excéntrica isquio 92% contralateral.',
    }, {
      personId: 'dev_ath_1',
      personName: 'DEV_Mateo Valenzuela',
      functionalRestrictionsSummary: 'Evitar COD >90° por 7 días; sprint lineal <=80%.',
      clinicalPrivateNotes: 'Nota kinésica reservada: palpación asintomática, fuerza excéntrica isquio 92% contralateral.',
      safetyNotice: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    }),
    makeSeed('097', 'AX-04-097', 'DEV_Coordinación Nutrición Gira Pretemporada', 'Validado Nutricionista', {
      sessionEnergyDemand: 'Alta demanda (Doble turno / Pretemporada)',
      allergyDeclared: 'Intolerancia a fructosa leve',
      allergySource: 'Declaración jurada firmada en ficha institucional',
      validatedByNutritionist: true,
      functionalRestrictions: 'Pauta estimada (no clínica): hidratación cada 20 min con solución isotónica validada.',
      clinicalPrivateNotes: 'Evaluación nutricional reservada: ajuste de carbohidratos peri-entreno validado.',
    }, {
      personId: 'dev_ath_2',
      personName: 'DEV_Lucas Pereyra',
      allergySource: 'Declaración jurada firmada en ficha institucional',
      dietaryValidatedByProfessional: true,
      functionalRestrictionsSummary: 'Hidratación isotónica validada cada 20 min.',
      clinicalPrivateNotes: 'Evaluación nutricional reservada: ajuste de carbohidratos peri-entreno validado.',
      safetyNotice: `${CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} ${getDietaryAllergySafetyNotice().estimationDisclaimer}`,
    }),
  ];
}
