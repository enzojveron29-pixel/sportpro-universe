import type { SportProRole } from '../types/sportpro.ts';
import {
  ATHLONIX_STAGE6_CAPABILITIES,
  ATHLONIX_STAGE6_CATEGORIES,
  type Ax06CapabilityProfile,
  type Ax06CategoryId,
  type Ax06PrivacyTier,
  type Ax06ProtectionLevel,
  STAGE6_STANDARD_FOOD_SOURCES,
  getStage6Capability,
} from '../data/athlonixStage6Catalog.ts';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  computeDeterministicIdempotencyKeyPure,
} from './athlonixValidation.ts';
import { computeIsakComposition, computeNutritionMacros, computeWbgtRisk } from './saludUtils.ts';

export const STAGE6_NON_DIAGNOSTIC_NOTICE = CLINICAL_NON_DIAGNOSTIC_DISCLAIMER;
export const STAGE6_SOURCE_ESTIMATION_NOTICE =
  'Los valores calóricos, de macronutrientes, alérgenos y equivalencias son estimaciones orientativas basadas en tablas declaradas y requieren validación de un profesional de Nutrición.';

export interface Stage6HistoryEntry {
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: 'created' | 'updated' | 'transitioned' | 'locked' | 'correction_appended' | 'exported' | 'batch_imported';
  fromState?: string;
  toState?: string;
  note: string;
}

export interface Stage6NutritionVersionEntry {
  version: number;
  atISO: string;
  authorUid: string;
  authorName: string;
  summary: string;
  foodDataSource?: string;
}

export interface Stage6NutritionCorrectionEntry {
  id: string;
  atISO: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage6AccessLogEntry {
  atISO: string;
  viewerUid: string;
  viewerName: string;
  viewerRole: string;
  action: 'view' | 'export' | 'update' | 'allergy_ops_share';
}

export interface Stage6DerivedMetrics {
  summaryLabel: string;
  severity: 'ok' | 'warning' | 'alert';
  nonDiagnosticNotice: string;
  sourceAndEstimationNotice?: string;
  values: Record<string, number | string | boolean>;
}

export interface Stage6Record {
  id: string;
  ax06Code: string;
  categoryId: Ax06CategoryId;
  institutionId: string;
  sedeName?: string;
  discipline?: string;
  athleteId?: string;
  athleteName?: string;
  athleteDni?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  coordinatorApproved?: boolean;
  status: string;
  privacyTier: Ax06PrivacyTier;
  protectionLevel: Ax06ProtectionLevel;
  treatingClinicianUid?: string;
  authorizedClinicianUids?: string[];
  treatingClinicianName?: string;
  foodDataSource?: string;
  validatedByName?: string;
  payload: Record<string, unknown>;
  clinicalPrivateNotes?: string;
  attachments?: Array<{ label: string; url: string }>;
  derivedMetrics?: Stage6DerivedMetrics;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  versionNumber: number;
  versionHistory: Stage6NutritionVersionEntry[];
  corrections: Stage6NutritionCorrectionEntry[];
  accessLogs: Stage6AccessLogEntry[];
  history: Stage6HistoryEntry[];
  idempotencyKey?: string;
  createdByUid: string;
  createdByName: string;
  createdByRole: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage6AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactClinicalPrivate: boolean;
  kitchenOpsOnly: boolean;
  reason?: string;
}

export interface Stage6ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  sanitizedPayload: Record<string, unknown>;
  derivedMetrics: Stage6DerivedMetrics;
}

export interface Stage6BatchRowInput {
  ax06Code: string;
  athleteName?: string;
  athleteId?: string;
  sedeName?: string;
  discipline?: string;
  isMinor?: boolean;
  guardianConsentVerified?: boolean;
  foodDataSource?: string;
  validatedByName?: string;
  payload: Record<string, unknown>;
}

export interface Stage6BatchPreviewResult {
  totalRows: number;
  validRows: number;
  duplicateRows: number;
  errorRows: number;
  rows: Array<{
    index: number;
    ax06Code: string;
    athleteName?: string;
    idempotencyKey: string;
    status: 'ready' | 'duplicate' | 'error';
    errors: string[];
  }>;
}

// Non-clinical / operational AX-02 codes from Stage 2 & Stage 5 rules that CANNOT access clinical nutrition records
const NON_CLINICAL_AX02_CODES = new Set([
  'AX-02-047',
  'AX-02-053',
  'AX-02-054',
  'AX-02-055',
]);

// Kitchen / catering / tour logistics roles allowed to see operational allergy/menu alerts ONLY
const KITCHEN_OPS_AX02_CODES = new Set(['AX-02-053', 'AX-02-054', 'AX-02-055']);

const DERIVED_READ_ONLY_AX02_CODE = 'AX-02-098';

const HEALTH_CLINICAL_ROLES: SportProRole[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
  'Nutricionista',
  'Fisioterapeuta',
];

// Blocks automated medical diagnosis, pharmacological Rx, or autonomous clinical/therapeutic diet claims
export const FORBIDDEN_DIAGNOSTIC_OR_RX_REGEX =
  /(diagn[oó]stico\s+(m[eé]dico|definitivo|cl[ií]nico\s+autom[aá]tico)|prescribo|receto|dosis\s+farmacol[oó]gica|dieta\s+terap[eé]utica\s+autom[aá]tica|tratamiento\s+m[eé]dico\s+autom[aá]tico|curar\s+patolog[ií]a|antibi[oó]tico|corticoides\s+indicados)/i;

const UNSAFE_URL_REGEX = /^\s*(javascript:|data:|vbscript:)/i;

export function maskDniNutritionPure(raw?: string): string {
  if (!raw) return '***';
  const clean = String(raw).trim();
  if (clean.length <= 4) return '****';
  return `${'*'.repeat(Math.max(2, clean.length - 4))}${clean.slice(-4)}`;
}

export function isNutritionClinicalAuthorStage6Pure(role?: SportProRole | string, ax02Code?: string): boolean {
  if (ax02Code && NON_CLINICAL_AX02_CODES.has(ax02Code)) return false;
  if (ax02Code === DERIVED_READ_ONLY_AX02_CODE) return false;
  return Boolean(role && HEALTH_CLINICAL_ROLES.includes(role as SportProRole));
}

export function isDerivedClinicalViewerStage6Pure(ax02Code?: string): boolean {
  return ax02Code === DERIVED_READ_ONLY_AX02_CODE;
}

export function isKitchenFoodOpsRolePure(role?: SportProRole | string, ax02Code?: string): boolean {
  if (ax02Code && KITCHEN_OPS_AX02_CODES.has(ax02Code)) return true;
  return (
    role === 'Director Técnico (DT)' ||
    role === 'Entrenador' ||
    role === 'Preparador Físico' ||
    role === 'Profesor' ||
    role === 'Usuario general'
  );
}

export function canEditLockedNutritionRecord(role?: SportProRole | string, ax02Code?: string): boolean {
  return isNutritionClinicalAuthorStage6Pure(role, ax02Code);
}

export function isSafeHttpOrRelativeUrl(url?: string): boolean {
  if (!url) return true;
  const trimmed = String(url).trim();
  if (!trimmed) return true;
  if (UNSAFE_URL_REGEX.test(trimmed)) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

export function evaluateStage6AccessPure(
  record: Pick<
    Stage6Record,
    | 'institutionId'
    | 'privacyTier'
    | 'protectionLevel'
    | 'treatingClinicianUid'
    | 'authorizedClinicianUids'
    | 'athleteId'
    | 'isMinor'
    | 'guardianVerified'
    | 'guardianConsentVerified'
    | 'coordinatorApproved'
  >,
  viewer: {
    uid: string;
    institutionId: string;
    role: SportProRole | string;
    ax02Code?: string;
    linkedAthleteIds?: string[];
  },
  capability?: Ax06CapabilityProfile
): Stage6AccessDecision {
  if (record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactClinicalPrivate: true,
      kitchenOpsOnly: false,
      reason: 'Aislamiento multi-institución: el registro pertenece a otra institución.',
    };
  }

  const isNutriAuthor = isNutritionClinicalAuthorStage6Pure(viewer.role, viewer.ax02Code);
  const isDerived = isDerivedClinicalViewerStage6Pure(viewer.ax02Code);
  const isNonClinicalExplicit = Boolean(viewer.ax02Code && NON_CLINICAL_AX02_CODES.has(viewer.ax02Code));
  const isAthleteOrStudent =
    viewer.role === 'Atleta/Deportista' ||
    viewer.role === 'Alumno' ||
    viewer.role === 'Usuario general';
  const isGuardian = viewer.role === 'Padre / Madre / Tutor';
  const isKitchenOps = isKitchenFoodOpsRolePure(viewer.role, viewer.ax02Code);

  // Strict explicit non-clinical AX-02 codes (e.g. AX-02-047, AX-02-053..055) NEVER read private nutrition clinical tiers
  if (
    isNonClinicalExplicit &&
    (record.privacyTier === 'nutrition_clinical_private' || record.privacyTier === 'nutrition_clinical_team')
  ) {
    return {
      allowed: false,
      readOnly: true,
      redactClinicalPrivate: true,
      kitchenOpsOnly: false,
      reason: `Rol no clínico (${viewer.ax02Code}) bloqueado para historia o evaluación nutricional privada.`,
    };
  }

  // Strictly private clinical records: treating nutritionist, authorized nutritionists, or leadership (not derived, not non-clinical)
  if (record.privacyTier === 'nutrition_clinical_private') {
    if (isDerived) {
      return {
        allowed: true,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: false,
        reason: 'Rol derivado AX-02-098: solo lectura con notas privadas reservadas redactadas.',
      };
    }
    if (!isNutriAuthor) {
      return {
        allowed: false,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: false,
        reason: 'Acceso restringido a profesionales de Nutrición / Salud autorizados.',
      };
    }
    const isLeadership =
      viewer.role === 'Superadmin' ||
      viewer.role === 'Presidente' ||
      viewer.role === 'Administrador' ||
      viewer.role === 'Dueño de Gimnasio';
    const isTreatingOrAuthorized =
      !record.treatingClinicianUid ||
      record.treatingClinicianUid === viewer.uid ||
      (record.authorizedClinicianUids || []).includes(viewer.uid);

    if (!isLeadership && !isTreatingOrAuthorized) {
      return {
        allowed: false,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: false,
        reason: 'Acceso reservado al nutricionista tratante o profesionales asignados.',
      };
    }
    return {
      allowed: true,
      readOnly: false,
      redactClinicalPrivate: false,
      kitchenOpsOnly: false,
    };
  }

  // Nutrition clinical team tier (anthropometry, macro calculations, nutrition consult objectives)
  if (record.privacyTier === 'nutrition_clinical_team') {
    if (isDerived) {
      return {
        allowed: true,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: false,
      };
    }
    if (isNutriAuthor) {
      return {
        allowed: true,
        readOnly: false,
        redactClinicalPrivate: false,
        kitchenOpsOnly: false,
      };
    }
    if (isAthleteOrStudent) {
      const ownAthlete = !record.athleteId || (viewer.linkedAthleteIds || []).includes(record.athleteId);
      if (ownAthlete && record.coordinatorApproved) {
        return {
          allowed: true,
          readOnly: true,
          redactClinicalPrivate: true,
          kitchenOpsOnly: false,
        };
      }
    }
    return {
      allowed: false,
      readOnly: true,
      redactClinicalPrivate: true,
      kitchenOpsOnly: false,
      reason: 'Datos nutricionales y antropométricos restringidos a profesionales autorizados.',
    };
  }

  // Operational food & allergies tier (comedor/chef/giras/PF/DT see ONLY food ops & declared allergens, NEVER clinical notes)
  if (record.privacyTier === 'operational_food_allergies') {
    if (isNutriAuthor) {
      return {
        allowed: true,
        readOnly: false,
        redactClinicalPrivate: false,
        kitchenOpsOnly: false,
      };
    }
    if (isDerived) {
      return {
        allowed: true,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
    if (isKitchenOps || viewer.role === 'Director Técnico (DT)' || viewer.role === 'Entrenador' || viewer.role === 'Preparador Físico' || viewer.role === 'Profesor') {
      return {
        allowed: true,
        readOnly: false,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
    if (isGuardian) {
      const hasConsent = Boolean(record.guardianVerified || record.guardianConsentVerified);
      if (!record.isMinor || hasConsent) {
        return {
          allowed: true,
          readOnly: true,
          redactClinicalPrivate: true,
          kitchenOpsOnly: true,
        };
      }
      return {
        allowed: false,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
        reason: 'Menor sin verificación de responsable legal para vista de alergias/menú.',
      };
    }
    if (isAthleteOrStudent) {
      return {
        allowed: true,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
  }

  // Athlete shared tier (meal plans, pre/post competition, hydration reminders, diary)
  if (record.privacyTier === 'athlete_shared') {
    if (isNutriAuthor) {
      return {
        allowed: true,
        readOnly: false,
        redactClinicalPrivate: false,
        kitchenOpsOnly: false,
      };
    }
    if (isDerived) {
      return {
        allowed: true,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
    if (isAthleteOrStudent) {
      return {
        allowed: true,
        readOnly: false,
        redactClinicalPrivate: true,
        kitchenOpsOnly: false,
      };
    }
    if (isGuardian) {
      if (record.isMinor && !(record.guardianVerified || record.guardianConsentVerified)) {
        return {
          allowed: false,
          readOnly: true,
          redactClinicalPrivate: true,
          kitchenOpsOnly: true,
          reason: 'Consentimiento de tutor pendiente para menor.',
        };
      }
      return {
        allowed: true,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
    if (isKitchenOps) {
      return {
        allowed: true,
        readOnly: Boolean(capability?.requiresNutritionClinicalAuthor),
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
  }

  // Family authorized tier (shopping list, minor guidelines, consents, family nutrition guides)
  if (record.privacyTier === 'family_authorized') {
    if (isNutriAuthor) {
      return {
        allowed: true,
        readOnly: false,
        redactClinicalPrivate: false,
        kitchenOpsOnly: false,
      };
    }
    if (isDerived) {
      return {
        allowed: true,
        readOnly: true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
    if (isGuardian || isAthleteOrStudent) {
      if (record.isMinor && !(record.guardianVerified || record.guardianConsentVerified)) {
        return {
          allowed: false,
          readOnly: true,
          redactClinicalPrivate: true,
          kitchenOpsOnly: true,
          reason: 'Se requiere consentimiento legal verificado para acceder a pautas de menores.',
        };
      }
      return {
        allowed: true,
        readOnly: isGuardian ? false : true,
        redactClinicalPrivate: true,
        kitchenOpsOnly: true,
      };
    }
  }

  // Administrative / service operations (consult agenda, workshops, calibration, audit)
  if (isDerived) {
    return {
      allowed: true,
      readOnly: true,
      redactClinicalPrivate: true,
      kitchenOpsOnly: true,
    };
  }

  if (isAthleteOrStudent || isGuardian) {
    return {
      allowed: record.privacyTier === 'service_operations' && Boolean(record.coordinatorApproved),
      readOnly: true,
      redactClinicalPrivate: true,
      kitchenOpsOnly: true,
    };
  }

  return {
    allowed: true,
    readOnly: isNonClinicalExplicit && Boolean(capability?.requiresNutritionClinicalAuthor),
    redactClinicalPrivate: !isNutriAuthor,
    kitchenOpsOnly: !isNutriAuthor,
  };
}

export function sanitizeStage6RecordForViewerPure(
  record: Stage6Record,
  viewer: {
    uid: string;
    institutionId: string;
    role: SportProRole | string;
    ax02Code?: string;
    linkedAthleteIds?: string[];
  }
): Stage6Record | null {
  const capability = getStage6Capability(record.ax06Code);
  const decision = evaluateStage6AccessPure(record, viewer, capability);
  if (!decision.allowed) return null;

  if (!decision.redactClinicalPrivate && !decision.kitchenOpsOnly) {
    return record;
  }

  const sanitizedPayload: Record<string, unknown> = {};
  const clinicalProtectedKeys = new Set(
    (capability?.fields || [])
      .filter((f) => f.clinicalProtected)
      .map((f) => f.key)
  );

  for (const [k, v] of Object.entries(record.payload || {})) {
    if (
      k === 'clinicalPrivateNotes' ||
      (decision.kitchenOpsOnly && clinicalProtectedKeys.has(k) && !isOperationalAllergySafeKey(k))
    ) {
      sanitizedPayload[k] = '[RESERVADO SALUD / NUTRICIÓN]';
    } else {
      sanitizedPayload[k] = v;
    }
  }

  return {
    ...record,
    athleteDni: record.athleteDni ? maskDniNutritionPure(record.athleteDni) : undefined,
    clinicalPrivateNotes: decision.redactClinicalPrivate ? undefined : record.clinicalPrivateNotes,
    payload: sanitizedPayload,
  };
}

function isOperationalAllergySafeKey(key: string): boolean {
  return (
    key === 'allergiesDeclared' ||
    key === 'allergySeverity' ||
    key === 'declaredAllergensInRecipe' ||
    key === 'foodDataSource' ||
    key === 'validatedByName' ||
    key === 'hydrationLiters' ||
    key === 'substitutionPreset' ||
    key === 'preMatchMenuOptions' ||
    key === 'recoveryKit'
  );
}

// ============================================================================
// 12 DETERMINISTIC CALCULATORS (ZERO PAID AI / 100% LOCAL & AUDITABLE)
// ============================================================================

export function computeStage6DerivedMetricsPure(
  ax06Code: string,
  payload: Record<string, unknown>,
  capabilityInput?: Ax06CapabilityProfile
): Stage6DerivedMetrics {
  const capability = capabilityInput || getStage6Capability(ax06Code);
  const calcKind = capability?.calculatorKind || 'none';
  const num = (k: string, fallback = 0): number => {
    const val = Number(payload[k]);
    return Number.isFinite(val) ? val : fallback;
  };
  const str = (k: string, fallback = ''): string => {
    const val = payload[k];
    return val == null ? fallback : String(val);
  };
  const bool = (k: string): boolean => Boolean(payload[k]);

  const sourceNotice = capability?.requiresSourceAndValidationNotice
    ? STAGE6_SOURCE_ESTIMATION_NOTICE
    : undefined;

  switch (calcKind) {
    case 'energy_macro_estimate': {
      const weightKg = Math.max(30, num('weightKg', 70));
      const heightCm = Math.max(120, num('heightCm', 175));
      const ageYears = Math.max(10, num('ageYears', 21));
      const sex = str('sex', 'M') === 'F' ? 'F' : 'M';
      const activityFactor = Math.min(2.4, Math.max(1.2, num('activityFactor', 1.75)));
      const goalLabel = str('nutritionGoal', 'Rendimiento / Mantenimiento');
      let mappedGoal: 'Rendimiento / Mantenimiento' | 'Hipertrofia Magra' | 'Pérdida de Grasa' | 'Carga Glucógeno Pre-Partido' =
        'Rendimiento / Mantenimiento';
      if (/super[aá]vit|masa|hipertrofia/i.test(goalLabel)) mappedGoal = 'Hipertrofia Magra';
      else if (/d[eé]ficit|grasa/i.test(goalLabel)) mappedGoal = 'Pérdida de Grasa';
      else if (/gluc[oó]geno|competencia/i.test(goalLabel)) mappedGoal = 'Carga Glucógeno Pre-Partido';

      const macros = computeNutritionMacros(weightKg, heightCm, ageYears, sex, activityFactor, mappedGoal);
      const proteinPerKg = Number((macros.proteinGr / weightKg).toFixed(2));
      const carbsPerKg = Number((macros.carbsGr / weightKg).toFixed(2));
      const fatsPerKg = Number((macros.fatsGr / weightKg).toFixed(2));

      return {
        summaryLabel: `${macros.targetKcal} kcal/día · P ${proteinPerKg}g/kg · CHO ${carbsPerKg}g/kg · G ${fatsPerKg}g/kg (Estimación orientativa)`,
        severity: macros.targetKcal < 1600 ? 'warning' : 'ok',
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        sourceAndEstimationNotice: sourceNotice || STAGE6_SOURCE_ESTIMATION_NOTICE,
        values: {
          targetKcal: macros.targetKcal,
          proteinGr: macros.proteinGr,
          carbsGr: macros.carbsGr,
          fatsGr: macros.fatsGr,
          proteinPerKg,
          carbsPerKg,
          fatsPerKg,
          hydrationLiters: macros.hydrationLiters,
        },
      };
    }

    case 'anthropometry_summary': {
      const weightKg = Math.max(25, num('weightKg', 70));
      const heightCm = Math.max(110, num('heightCm', 175));
      const heightM = heightCm / 100;
      const bmiRef = Number((weightKg / (heightM * heightM)).toFixed(1));
      const waistCm = num('waistCm', 0);
      const waistToHeightRatio = waistCm > 0 ? Number((waistCm / heightCm).toFixed(2)) : 0;

      const tricepsMm = num('tricepsMm', 0);
      const subscapMm = num('subscapMm', 0);
      const supraMm = num('supraMm', 0);
      const abdomMm = num('abdomMm', 0);
      const thighMm = num('thighMm', 0);
      const calfMm = num('calfMm', 0);
      const hasSkinfolds =
        tricepsMm + subscapMm + supraMm + abdomMm + thighMm + calfMm > 0;
      const sex = str('sex', 'M') === 'F' ? 'F' : 'M';
      const isak = hasSkinfolds
        ? computeIsakComposition(sex, tricepsMm, subscapMm, supraMm, abdomMm, thighMm, calfMm)
        : null;

      return {
        summaryLabel: isak
          ? `Σ6 Pliegues ${isak.sum6Mm} mm · % Grasa ref. ${isak.bodyFatPct}% · Masa musc. ref. ${isak.muscleMassPct}% · IMC ref. ${bmiRef}`
          : `Peso ${weightKg} kg · Talla ${heightCm} cm · IMC ref. ${bmiRef}${waistToHeightRatio ? ` · C/T ${waistToHeightRatio}` : ''}`,
        severity: 'ok',
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        sourceAndEstimationNotice: sourceNotice,
        values: {
          weightKg,
          heightCm,
          bmiRef,
          waistToHeightRatio,
          sum6Mm: isak ? isak.sum6Mm : 0,
          bodyFatPctRef: isak ? isak.bodyFatPct : 0,
          muscleMassPctRef: isak ? isak.muscleMassPct : 0,
          somatotypeRef: isak ? isak.somatotype : 'Sin pliegues cargados',
        },
      };
    }

    case 'anthropometry_delta': {
      const baseSum = num('baselineSum6Mm', 52);
      const curSum = num('currentSum6Mm', 48);
      const baseWeight = num('baselineWeightKg', 72);
      const curWeight = num('currentWeightKg', 71.5);
      const deltaSumMm = Number((curSum - baseSum).toFixed(1));
      const deltaSumPct = baseSum > 0 ? Number((((curSum - baseSum) / baseSum) * 100).toFixed(1)) : 0;
      const deltaWeightKg = Number((curWeight - baseWeight).toFixed(2));
      const severity: 'ok' | 'warning' | 'alert' =
        Math.abs(deltaWeightKg) >= 4 || Math.abs(deltaSumPct) >= 18 ? 'warning' : 'ok';

      return {
        summaryLabel: `Δ Peso ${deltaWeightKg >= 0 ? '+' : ''}${deltaWeightKg} kg · Δ Σ6 Pliegues ${deltaSumMm >= 0 ? '+' : ''}${deltaSumMm} mm (${deltaSumPct}%)`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        values: {
          deltaWeightKg,
          deltaSumMm,
          deltaSumPct,
          baselineSum6Mm: baseSum,
          currentSum6Mm: curSum,
        },
      };
    }

    case 'hydric_sweat_balance': {
      const preKg = Math.max(30, num('preWeightKg', 70));
      const postKg = Math.max(30, num('postWeightKg', 69));
      const intakeL = Math.max(0, num('fluidIntakeL', 0.8));
      const durationMin = Math.max(15, num('durationMin', 90));
      const bodyMassLossKg = Number((preKg - postKg).toFixed(2));
      const dehydrationPct = Number(((bodyMassLossKg / preKg) * 100).toFixed(2));
      const totalSweatL = Number(Math.max(0, bodyMassLossKg + intakeL).toFixed(2));
      const sweatRateLPerHour = Number((totalSweatL / (durationMin / 60)).toFixed(2));
      const severity: 'ok' | 'warning' | 'alert' =
        dehydrationPct >= 2 ? 'alert' : dehydrationPct >= 1.2 ? 'warning' : 'ok';

      return {
        summaryLabel: `Tasa sudoración ${sweatRateLPerHour} L/h · Deshidratación ${dehydrationPct}% · Pérdida neta ${bodyMassLossKg} kg`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        sourceAndEstimationNotice: sourceNotice,
        values: {
          bodyMassLossKg,
          dehydrationPct,
          totalSweatL,
          sweatRateLPerHour,
        },
      };
    }

    case 'hydric_replacement_plan': {
      const netLossL = Math.max(0, num('netLossLiters', 1.2));
      const windowH = Math.max(1, num('targetWindowHours', 4));
      const climate = str('climateIntensity', 'Calor moderado');
      const targetReplacementL = Number((netLossL * 1.5).toFixed(2));
      const hourlyPaceMl = Math.round((targetReplacementL * 1000) / windowH);
      const naPerLiterMg = /extremo|alto|h[uú]medo/i.test(climate) ? 750 : 550;
      const totalNaMg = Math.round(targetReplacementL * naPerLiterMg);
      const wbgtRef =
        /extremo/i.test(climate)
          ? computeWbgtRisk(33, 72)
          : /moderado|alto/i.test(climate)
            ? computeWbgtRisk(27, 65)
            : computeWbgtRisk(20, 50);

      return {
        summaryLabel: `Reponer 150%: ${targetReplacementL} L en ${windowH}h (~${hourlyPaceMl} ml/h) · Na orientativo ${totalNaMg} mg`,
        severity: wbgtRef.level === 'Extremo' ? 'alert' : wbgtRef.level === 'Alto' ? 'warning' : 'ok',
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        sourceAndEstimationNotice: sourceNotice || STAGE6_SOURCE_ESTIMATION_NOTICE,
        values: {
          targetReplacementL,
          hourlyPaceMl,
          naPerLiterMg,
          totalNaMg,
          wbgtLevel: wbgtRef.level,
        },
      };
    }

    case 'gi_tolerance_index': {
      const giScore = Math.min(10, Math.max(0, num('giDiscomfortScore', 2)));
      const choPct = Math.min(20, Math.max(0, num('choConcentrationPct', 6)));
      const severity: 'ok' | 'warning' | 'alert' =
        giScore >= 7 ? 'alert' : giScore >= 4 ? 'warning' : 'ok';
      const guidance =
        giScore >= 7
          ? 'Rediseñar concentración (<6% CHO) y revisar con Nutricionista'
          : giScore >= 4
            ? 'Fraccionar sorbos y evitar geles concentrados sin agua'
            : 'Buena tolerancia gastrointestinal referida';

      return {
        summaryLabel: `Malestar GI ${giScore}/10 · Conc. ${choPct}% CHO · ${guidance}`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        values: {
          giDiscomfortScore: giScore,
          choConcentrationPct: choPct,
          tolerancePct: Math.round(((10 - giScore) / 10) * 100),
        },
      };
    }

    case 'adherence_period_delta': {
      const prev = Math.min(100, Math.max(0, num('prevPeriodAdherencePct', 74)));
      const curr = Math.min(100, Math.max(0, num('currentPeriodAdherencePct', 86)));
      const deltaPct = Number((curr - prev).toFixed(1));
      const severity: 'ok' | 'warning' | 'alert' =
        curr < 55 ? 'alert' : curr < 75 || deltaPct < -10 ? 'warning' : 'ok';

      return {
        summaryLabel: `Adherencia actual ${curr}% (anterior ${prev}% · Δ ${deltaPct >= 0 ? '+' : ''}${deltaPct}%)`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        values: {
          prevPeriodAdherencePct: prev,
          currentPeriodAdherencePct: curr,
          deltaAdherencePct: deltaPct,
        },
      };
    }

    case 'energy_availability_screening': {
      const skipped = Math.max(0, num('skippedMealsPerWeek', 0));
      const fatigue = Math.min(10, Math.max(1, num('fatigueScore1to10', 4)));
      const weightDrop = bool('unintendedWeightDrop');
      const illnessOrCycle = bool('frequentIllnessOrCycleChange');

      let riskPoints = 0;
      if (skipped >= 4) riskPoints += 2;
      else if (skipped >= 2) riskPoints += 1;
      if (fatigue >= 8) riskPoints += 2;
      else if (fatigue >= 6) riskPoints += 1;
      if (weightDrop) riskPoints += 2;
      if (illnessOrCycle) riskPoints += 2;

      const severity: 'ok' | 'warning' | 'alert' =
        riskPoints >= 4 ? 'alert' : riskPoints >= 2 ? 'warning' : 'ok';
      const recommendation =
        riskPoints >= 4
          ? 'Señales de alerta de baja disponibilidad: derivar a interconsulta médico-nutricional (sin diagnóstico automático)'
          : riskPoints >= 2
            ? 'Reforzar colaciones y control de recuperación en consulta nutricional'
            : 'Sin señales de alerta referidas en el tamizaje orientativo';

      return {
        summaryLabel: `Índice señales ${riskPoints}/8 · ${recommendation}`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        values: {
          riskPoints,
          skippedMealsPerWeek: skipped,
          fatigueScore1to10: fatigue,
          interconsultRecommended: riskPoints >= 4,
        },
      };
    }

    case 'menu_allergen_coverage': {
      const total = Math.max(1, num('totalAthletesCount', 1));
      const allergiesCount = Math.max(0, num('allergiesDeclaredCount', num('allergiesDeclared') ? 1 : 0));
      const adaptedCount = Math.max(0, num('adaptedMenusCount', allergiesCount));
      const declaredAllergens = str('declaredAllergensInRecipe', str('allergiesDeclared', ''));
      const coveragePct =
        allergiesCount === 0
          ? 100
          : Math.min(100, Math.round((adaptedCount / allergiesCount) * 100));
      const severity: 'ok' | 'warning' | 'alert' =
        allergiesCount > 0 && coveragePct < 100 ? 'alert' : 'ok';

      return {
        summaryLabel:
          allergiesCount > 0
            ? `Cobertura menús adaptados ${coveragePct}% (${adaptedCount}/${allergiesCount} casos sobre ${total}) · Alérgenos: ${declaredAllergens || 'Ver detalle'}`
            : `Control de alérgenos declarado (${declaredAllergens || 'Sin alérgenos críticos declarados'}) · Cobertura 100%`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        sourceAndEstimationNotice: sourceNotice || STAGE6_SOURCE_ESTIMATION_NOTICE,
        values: {
          coveragePct,
          totalAthletesCount: total,
          allergiesDeclaredCount: allergiesCount,
          adaptedMenusCount: adaptedCount,
        },
      };
    }

    case 'sessions_utilization': {
      const authorized = Math.max(1, num('authorizedConsults', 6));
      const used = Math.max(0, num('usedConsults', 3));
      const remaining = Math.max(0, authorized - used);
      const utilizationPct = Math.min(100, Math.round((used / authorized) * 100));
      const severity: 'ok' | 'warning' | 'alert' =
        remaining === 0 ? 'warning' : utilizationPct >= 85 ? 'warning' : 'ok';

      return {
        summaryLabel: `${used}/${authorized} consultas utilizadas (${utilizationPct}%) · Restantes: ${remaining}`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        values: {
          authorizedConsults: authorized,
          usedConsults: used,
          remainingConsults: remaining,
          utilizationPct,
        },
      };
    }

    case 'service_continuity_rate': {
      const scheduled = Math.max(1, num('scheduledConsultsCount', 10));
      const completed = Math.max(0, num('completedConsultsCount', 9));
      const noShow = Math.max(0, num('noShowCount', 0));
      const continuityPct = Math.min(100, Math.round((completed / scheduled) * 100));
      const noShowRatePct = Math.min(100, Math.round((noShow / scheduled) * 100));
      const severity: 'ok' | 'warning' | 'alert' =
        noShowRatePct >= 20 ? 'alert' : continuityPct < 75 ? 'warning' : 'ok';

      return {
        summaryLabel: `Continuidad ${continuityPct}% (${completed}/${scheduled}) · Ausentismo ${noShowRatePct}%`,
        severity,
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        values: {
          scheduledConsultsCount: scheduled,
          completedConsultsCount: completed,
          noShowCount: noShow,
          continuityPct,
          noShowRatePct,
        },
      };
    }

    case 'retention_deadline': {
      const years = Math.max(1, num('retentionYears', 10));
      const extendMinor = bool('autoExtendForMinors');
      const nowYear = new Date().getUTCFullYear();
      const targetYear = nowYear + years + (extendMinor ? 5 : 0);

      return {
        summaryLabel: `Retención mínima ${years} años${extendMinor ? ' + extensión menor hasta mayoría de edad' : ''} · Archivo hasta ${targetYear}`,
        severity: 'ok',
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        values: {
          retentionYears: years,
          autoExtendForMinors: extendMinor,
          archiveUntilYear: targetYear,
        },
      };
    }

    case 'none':
    default: {
      return {
        summaryLabel: capability ? `${capability.title} registrado y trazado` : 'Registro nutricional AX-06',
        severity: 'ok',
        nonDiagnosticNotice: STAGE6_NON_DIAGNOSTIC_NOTICE,
        sourceAndEstimationNotice: sourceNotice,
        values: {},
      };
    }
  }
}

// ============================================================================
// VALIDATION, CLINICAL SAFETY GUARD, LOCKING & WORKFLOW TRANSITIONS
// ============================================================================

export function validateStage6DraftPure(
  draft: Partial<Stage6Record>,
  capabilityInput?: Ax06CapabilityProfile,
  existingRecord?: Stage6Record
): Stage6ValidationResult {
  const capability = capabilityInput || (draft.ax06Code ? getStage6Capability(draft.ax06Code) : undefined);
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!capability) {
    errors.push(`Capacidad ${draft.ax06Code || '(sin código)'} no encontrada en el catálogo AX-06.`);
  }
  if (!draft.institutionId || String(draft.institutionId).trim().length < 2) {
    errors.push('Falta institutionId para aislar el registro por institución.');
  }

  // Immutable locked clinical/nutritional record guard
  if (existingRecord?.isLocked) {
    errors.push(
      'Esta historia o nota nutricional está CERRADA y BLOQUEADA. Solo puede agregar una enmienda/corrección aditiva en su bitácora.'
    );
  }

  const rawPayload = { ...(draft.payload || {}) };
  const sanitizedPayload: Record<string, unknown> = {};

  for (const [key, val] of Object.entries(rawPayload)) {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (FORBIDDEN_DIAGNOSTIC_OR_RX_REGEX.test(trimmed)) {
        errors.push(
          `El campo "${key}" contiene lenguaje de diagnóstico médico, prescripción farmacológica o dieta clínica automática no permitida.`
        );
      }
      if (/url|photo|image|attachment|link|file/i.test(key) && UNSAFE_URL_REGEX.test(trimmed)) {
        errors.push(`URL insegura detectada en "${key}" (se bloquea data:/javascript:).`);
      }
      sanitizedPayload[key] = trimmed;
    } else {
      sanitizedPayload[key] = val;
    }
  }

  if (draft.clinicalPrivateNotes && FORBIDDEN_DIAGNOSTIC_OR_RX_REGEX.test(draft.clinicalPrivateNotes)) {
    errors.push('Las notas privadas no pueden emitir diagnóstico médico ni prescripción farmacológica automática.');
  }

  for (const att of draft.attachments || []) {
    if (!isSafeHttpOrRelativeUrl(att.url)) {
      errors.push(`Adjunto "${att.label}" bloqueado: use una URL segura https:// o ruta relativa.`);
    }
  }

  if (capability) {
    for (const f of capability.fields) {
      if (f.required) {
        const val = sanitizedPayload[f.key];
        const missing =
          val === undefined ||
          val === null ||
          (typeof val === 'string' && val.trim().length === 0);
        if (missing) {
          errors.push(`Campo obligatorio faltante: ${f.label}.`);
        }
      }
    }

    // Source + estimation + validation notice rule
    if (capability.requiresSourceAndValidationNotice) {
      const declaredSource =
        (typeof sanitizedPayload.foodDataSource === 'string' && sanitizedPayload.foodDataSource.trim()) ||
        (draft.foodDataSource || '').trim();
      if (!declaredSource) {
        errors.push(
          'Debe declarar la fuente de datos alimentarios (ej. USDA, Argenfoods, etiqueta verificada o tabla nutricional aprobada).'
        );
      }
      const validator =
        (typeof sanitizedPayload.validatedByName === 'string' && sanitizedPayload.validatedByName.trim()) ||
        (draft.validatedByName || '').trim();
      if (!validator) {
        warnings.push(
          'Falta firma de Nutricionista validador: el plan queda como estimación orientativa pendiente de aprobación profesional.'
        );
      }
    }

    // Minor guardian verification & consent rule
    const guardianConsentVerified = Boolean(
      draft.guardianConsentVerified ||
        draft.guardianVerified ||
        sanitizedPayload.guardianConsentVerified
    );
    const coordinatorApproved = Boolean(
      draft.coordinatorApproved ?? sanitizedPayload.coordinatorApproved
    );
    if (draft.isMinor && capability.requiresMinorConsentCheck) {
      if (!guardianConsentVerified && coordinatorApproved) {
        errors.push(
          'Para menores de edad es obligatorio verificar el responsable legal y el consentimiento antes de aprobar o compartir.'
        );
      }
      if (!guardianConsentVerified) {
        warnings.push('Deportista menor de edad: pendiente verificación de responsable legal / tutor.');
      }
    }
  }

  const derivedMetrics = computeStage6DerivedMetricsPure(
    draft.ax06Code || '',
    sanitizedPayload,
    capability
  );

  if (derivedMetrics.severity === 'alert') {
    warnings.push(`Alerta detectada: ${derivedMetrics.summaryLabel}`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    sanitizedPayload,
    derivedMetrics,
  };
}

export function transitionStage6WorkflowPure(
  record: Stage6Record,
  toState: string,
  actor: { uid: string; name: string; role: SportProRole | string; ax02Code?: string },
  note = ''
): { ok: boolean; error?: string; updated?: Stage6Record } {
  if (record.isLocked) {
    return {
      ok: false,
      error: 'Registro bloqueado tras cierre nutricional: no permite cambiar estado directamente; agregue una enmienda.',
    };
  }
  const capability = getStage6Capability(record.ax06Code);
  if (capability?.requiresNutritionClinicalAuthor && !isNutritionClinicalAuthorStage6Pure(actor.role, actor.ax02Code)) {
    return {
      ok: false,
      error: 'Solo un profesional de Nutrición / Salud autorizado puede validar o transicionar este registro.',
    };
  }
  if (
    record.isMinor &&
    capability?.requiresMinorConsentCheck &&
    /(publicado|compartido|autoriz|aprob|verificado)/i.test(toState) &&
    !(record.guardianConsentVerified || record.guardianVerified || record.payload?.guardianConsentVerified)
  ) {
    return {
      ok: false,
      error: 'Para menores se requiere consentimiento legal verificado antes de publicar o compartir.',
    };
  }

  const nowISO = new Date().toISOString();
  const entry: Stage6HistoryEntry = {
    atISO: nowISO,
    actorUid: actor.uid,
    actorName: actor.name,
    actorRole: String(actor.role),
    action: 'transitioned',
    fromState: record.status,
    toState,
    note: note || `Estado actualizado a ${toState}`,
  };

  return {
    ok: true,
    updated: {
      ...record,
      status: toState,
      coordinatorApproved:
        /(publicado|compartido|autoriz|validado|aprob)/i.test(toState)
          ? true
          : record.coordinatorApproved,
      updatedAtISO: nowISO,
      history: [...(record.history || []), entry],
    },
  };
}

export function closeAndLockStage6NotePure(
  record: Stage6Record,
  actor: { uid: string; name: string; role: SportProRole | string; ax02Code?: string },
  note = 'Cierre y sellado de historia nutricional'
): { ok: boolean; error?: string; updated?: Stage6Record } {
  if (!isNutritionClinicalAuthorStage6Pure(actor.role, actor.ax02Code)) {
    return {
      ok: false,
      error: 'Solo un profesional de Nutrición / Salud autorizado puede cerrar y bloquear la historia.',
    };
  }
  if (record.isLocked) {
    return { ok: false, error: 'El registro ya se encuentra cerrado y bloqueado.' };
  }
  const nowISO = new Date().toISOString();
  const entry: Stage6HistoryEntry = {
    atISO: nowISO,
    actorUid: actor.uid,
    actorName: actor.name,
    actorRole: String(actor.role),
    action: 'locked',
    fromState: record.status,
    toState: record.status,
    note,
  };
  return {
    ok: true,
    updated: {
      ...record,
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: actor.name,
      updatedAtISO: nowISO,
      history: [...(record.history || []), entry],
    },
  };
}

export function appendNutritionCorrectionPure(
  record: Stage6Record,
  actor: { uid: string; name: string; role: SportProRole | string; ax02Code?: string },
  reason: string,
  correctionText: string
): { ok: boolean; error?: string; updated?: Stage6Record } {
  if (!isNutritionClinicalAuthorStage6Pure(actor.role, actor.ax02Code)) {
    return {
      ok: false,
      error: 'Solo un profesional de Nutrición / Salud autorizado puede registrar enmiendas.',
    };
  }
  if (!reason.trim() || !correctionText.trim()) {
    return { ok: false, error: 'Debe completar el motivo y el texto de la enmienda.' };
  }
  if (FORBIDDEN_DIAGNOSTIC_OR_RX_REGEX.test(correctionText)) {
    return {
      ok: false,
      error: 'La enmienda no puede incluir diagnóstico médico ni prescripción automática.',
    };
  }

  const nowISO = new Date().toISOString();
  const correction: Stage6NutritionCorrectionEntry = {
    id: `ncorr_${Date.now()}`,
    atISO: nowISO,
    authorUid: actor.uid,
    authorName: actor.name,
    authorRole: String(actor.role),
    reason: reason.trim(),
    correctionText: correctionText.trim(),
  };

  const entry: Stage6HistoryEntry = {
    atISO: nowISO,
    actorUid: actor.uid,
    actorName: actor.name,
    actorRole: String(actor.role),
    action: 'correction_appended',
    note: `Enmienda aditiva (${reason.trim()})`,
  };

  return {
    ok: true,
    updated: {
      ...record,
      versionNumber: (record.versionNumber || 1) + 1,
      corrections: [...(record.corrections || []), correction],
      versionHistory: [
        ...(record.versionHistory || []),
        {
          version: (record.versionNumber || 1) + 1,
          atISO: nowISO,
          authorUid: actor.uid,
          authorName: actor.name,
          summary: `Enmienda: ${reason.trim()}`,
          foodDataSource: record.foodDataSource,
        },
      ],
      history: [...(record.history || []), entry],
      updatedAtISO: nowISO,
    },
  };
}

// ============================================================================
// MINIMIZED EXPORT & BATCH PREVIEW + IDEMPOTENCY
// ============================================================================

export function buildMinimizedNutritionExportPure(
  records: Stage6Record[],
  viewer: { uid: string; institutionId: string; role: SportProRole | string; ax02Code?: string }
): Array<{
  id: string;
  ax06Code: string;
  titulo: string;
  categoria: string;
  sede: string;
  disciplina: string;
  deportistaIniciales: string;
  dniEnmascarado: string;
  estado: string;
  fuenteDatos: string;
  validadoPor: string;
  resumenCalculado: string;
  avisoNoDiagnostico: string;
  fechaActualizacion: string;
}> {
  return records
    .map((r) => sanitizeStage6RecordForViewerPure(r, viewer))
    .filter((r): r is Stage6Record => Boolean(r))
    .map((r) => {
      const cap = getStage6Capability(r.ax06Code);
      const initials = (r.athleteName || 'Sin asignar')
        .split(/\s+/)
        .filter(Boolean)
        .map((p) => `${p[0]?.toUpperCase() || ''}.`)
        .join(' ');
      return {
        id: r.id,
        ax06Code: r.ax06Code,
        titulo: cap?.title || r.ax06Code,
        categoria: r.categoryId,
        sede: r.sedeName || 'Sede Central',
        disciplina: r.discipline || 'General',
        deportistaIniciales: initials || 'N/D',
        dniEnmascarado: maskDniNutritionPure(r.athleteDni),
        estado: r.status,
        fuenteDatos: r.foodDataSource || String(r.payload?.foodDataSource || 'No declarada'),
        validadoPor: r.validatedByName || String(r.payload?.validatedByName || 'Pendiente Nutricionista'),
        resumenCalculado: r.derivedMetrics?.summaryLabel || '-',
        avisoNoDiagnostico: STAGE6_NON_DIAGNOSTIC_NOTICE,
        fechaActualizacion: r.updatedAtISO.slice(0, 10),
      };
    });
}

export function buildStage6BatchPreviewPure(
  rows: Stage6BatchRowInput[],
  institutionId: string,
  existingRecords: Stage6Record[]
): Stage6BatchPreviewResult {
  const existingKeys = new Set(existingRecords.map((r) => r.idempotencyKey).filter(Boolean));
  const seenInBatch = new Set<string>();

  const evaluated = rows.map((row, index) => {
    const cap = getStage6Capability(row.ax06Code);
    const idempotencyKey = computeDeterministicIdempotencyKeyPure(
      `${institutionId}|${row.ax06Code}|${row.athleteId || row.athleteName || 'plantel'}|${row.sedeName || 'Sede'}|${JSON.stringify(row.payload || {})}`
    );

    const validation = validateStage6DraftPure(
      {
        ax06Code: row.ax06Code,
        institutionId,
        sedeName: row.sedeName,
        discipline: row.discipline,
        athleteId: row.athleteId,
        athleteName: row.athleteName,
        isMinor: row.isMinor,
        guardianConsentVerified: row.guardianConsentVerified,
        foodDataSource: row.foodDataSource,
        validatedByName: row.validatedByName,
        payload: row.payload,
      },
      cap
    );

    const isDup = existingKeys.has(idempotencyKey) || seenInBatch.has(idempotencyKey);
    seenInBatch.add(idempotencyKey);

    const status: 'ready' | 'duplicate' | 'error' = !validation.valid
      ? 'error'
      : isDup
        ? 'duplicate'
        : 'ready';

    return {
      index,
      ax06Code: row.ax06Code,
      athleteName: row.athleteName,
      idempotencyKey,
      status,
      errors: validation.errors,
    };
  });

  return {
    totalRows: evaluated.length,
    validRows: evaluated.filter((r) => r.status === 'ready').length,
    duplicateRows: evaluated.filter((r) => r.status === 'duplicate').length,
    errorRows: evaluated.filter((r) => r.status === 'error').length,
    rows: evaluated,
  };
}

export function computeStage6AnalyticsPure(records: Stage6Record[]): {
  totalRecords: number;
  validatedCount: number;
  lockedCount: number;
  minorRecordsCount: number;
  minorConsentMissingCount: number;
  allergyRecordsCount: number;
  alertCount: number;
  byCategory: Array<{ categoryId: Ax06CategoryId; name: string; count: number }>;
} {
  let validatedCount = 0;
  let lockedCount = 0;
  let minorRecordsCount = 0;
  let minorConsentMissingCount = 0;
  let allergyRecordsCount = 0;
  let alertCount = 0;
  const counts = new Map<Ax06CategoryId, number>();

  for (const r of records) {
    counts.set(r.categoryId, (counts.get(r.categoryId) || 0) + 1);
    if (/(validado|publicado|aprobado|verificado)/i.test(r.status) || r.validatedByName) {
      validatedCount += 1;
    }
    if (r.isLocked) lockedCount += 1;
    if (r.isMinor) {
      minorRecordsCount += 1;
      if (!(r.guardianConsentVerified || r.guardianVerified || r.payload?.guardianConsentVerified)) {
        minorConsentMissingCount += 1;
      }
    }
    if (r.privacyTier === 'operational_food_allergies' || r.ax06Code === 'AX-06-004' || r.ax06Code === 'AX-06-039') {
      allergyRecordsCount += 1;
    }
    if (r.derivedMetrics?.severity === 'alert') alertCount += 1;
  }

  return {
    totalRecords: records.length,
    validatedCount,
    lockedCount,
    minorRecordsCount,
    minorConsentMissingCount,
    allergyRecordsCount,
    alertCount,
    byCategory: ATHLONIX_STAGE6_CATEGORIES.map((c) => ({
      categoryId: c.id,
      name: c.name,
      count: counts.get(c.id) || 0,
    })),
  };
}

// ============================================================================
// CLEARLY SEPARATED DEV_ SEED DATA FOR 2 INSTITUTIONS & ROLES
// ============================================================================

export function buildDevSeedStage6Records(institutionId: string): Stage6Record[] {
  const nowISO = new Date().toISOString();
  const baseDate = nowISO.slice(0, 10);

  const mk = (
    suffix: string,
    ax06Code: string,
    overrides: Partial<Stage6Record> & { payload: Record<string, unknown> }
  ): Stage6Record => {
    const cap = getStage6Capability(ax06Code) || ATHLONIX_STAGE6_CAPABILITIES[0];
    const derived = computeStage6DerivedMetricsPure(ax06Code, overrides.payload, cap);
    return {
      id: `DEV_ax06_${institutionId}_${suffix}`,
      ax06Code,
      categoryId: cap.categoryId,
      institutionId,
      sedeName: overrides.sedeName || (institutionId.includes('inst_2') ? 'DEV_Sede Sur' : 'DEV_Sede Central'),
      discipline: overrides.discipline || 'Fútbol Juvenil / Mayor',
      athleteId: overrides.athleteId,
      athleteName: overrides.athleteName,
      athleteDni: overrides.athleteDni || '44901234',
      isMinor: overrides.isMinor,
      guardianVerified: overrides.guardianVerified,
      guardianConsentVerified: overrides.guardianConsentVerified,
      coordinatorApproved: overrides.coordinatorApproved ?? true,
      status: overrides.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      treatingClinicianUid: overrides.treatingClinicianUid || 'uid_nutri_dev_1',
      authorizedClinicianUids: overrides.authorizedClinicianUids || ['uid_nutri_dev_1'],
      treatingClinicianName: overrides.treatingClinicianName || 'Lic. Sofía Pereyra (Mat. 4120)',
      foodDataSource: overrides.foodDataSource || String(overrides.payload.foodDataSource || STAGE6_STANDARD_FOOD_SOURCES[0]),
      validatedByName: overrides.validatedByName || String(overrides.payload.validatedByName || 'Lic. Sofía Pereyra (Mat. 4120)'),
      payload: overrides.payload,
      clinicalPrivateNotes: overrides.clinicalPrivateNotes,
      derivedMetrics: derived,
      isLocked: overrides.isLocked || false,
      lockedAtISO: overrides.lockedAtISO,
      lockedByName: overrides.lockedByName,
      versionNumber: 1,
      versionHistory: [
        {
          version: 1,
          atISO: nowISO,
          authorUid: 'uid_nutri_dev_1',
          authorName: 'Lic. Sofía Pereyra (DEV)',
          summary: `Registro inicial DEV ${ax06Code}`,
          foodDataSource: overrides.foodDataSource || STAGE6_STANDARD_FOOD_SOURCES[0],
        },
      ],
      corrections: [],
      accessLogs: [],
      history: [
        {
          atISO: nowISO,
          actorUid: 'uid_nutri_dev_1',
          actorName: 'Lic. Sofía Pereyra (DEV)',
          actorRole: 'Nutricionista',
          action: 'created',
          toState: overrides.status || cap.workflowStates[0],
          note: 'Dato de desarrollo DEV_ separado',
        },
      ],
      idempotencyKey: computeDeterministicIdempotencyKeyPure(`${institutionId}|${ax06Code}|DEV_${suffix}`),
      createdByUid: 'uid_nutri_dev_1',
      createdByName: 'Lic. Sofía Pereyra (DEV)',
      createdByRole: 'Nutricionista',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
  };

  return [
    mk('004_allergy_minor', 'AX-06-004', {
      athleteId: 'ath_4',
      athleteName: 'DEV_Thiago Benítez (Menor)',
      athleteDni: '48120931',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      status: 'Activa en Comedor/Giras',
      clinicalPrivateNotes: 'Solo lectura clínica: control pediátrico anual adjunto.',
      payload: {
        allergiesDeclared: 'Celiaquía declarada (Sin TACC) + sin maní',
        allergySeverity: 'Severa / Anafilaxia referida',
        foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[2],
        validatedByName: 'Lic. Sofía Pereyra (Mat. 4120)',
        visibleToKitchenOps: true,
      },
    }),
    mk('014_isak', 'AX-06-014', {
      athleteId: 'ath_1',
      athleteName: 'DEV_Mateo Valenzuela',
      athleteDni: '41880219',
      status: 'Validada por Nutricionista',
      clinicalPrivateNotes: 'Evolución favorable respecto a pretemporada.',
      payload: {
        tricepsMm: 6.2,
        subscapMm: 7.4,
        supraMm: 6.1,
        abdomMm: 8.9,
        thighMm: 9.2,
        calfMm: 5.4,
        weightKg: 74.8,
        heightCm: 179,
      },
    }),
    mk('021_macros', 'AX-06-021', {
      athleteId: 'ath_2',
      athleteName: 'DEV_Valentina Sosa',
      athleteDni: '43550912',
      status: 'Validado por Nutricionista',
      payload: {
        weightKg: 61.5,
        heightCm: 168,
        ageYears: 19,
        sex: 'F',
        activityFactor: 1.75,
        nutritionGoal: 'Rendimiento / Mantenimiento',
        foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[1],
        validatedByName: 'Lic. Sofía Pereyra (Mat. 4120)',
      },
    }),
    mk('041_sweat', 'AX-06-041', {
      athleteId: 'ath_1',
      athleteName: 'DEV_Mateo Valenzuela',
      status: 'Registrado',
      payload: {
        preWeightKg: 74.8,
        postWeightKg: 73.6,
        fluidIntakeL: 0.9,
        durationMin: 90,
      },
    }),
    mk('010_minor_consent', 'AX-06-010', {
      athleteId: 'ath_4',
      athleteName: 'DEV_Thiago Benítez (Menor)',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      coordinatorApproved: true,
      status: 'Consentimiento Verificado',
      payload: {
        consentTemplateId: 'Consentimiento de Evaluación Nutricional y Antropometría (Menores)',
        guardianFullName: 'Silvia Benítez (DEV_Tutor)',
        signedDateISO: baseDate,
        guardianConsentVerified: true,
        coordinatorApproved: true,
      },
    }),
  ];
}
