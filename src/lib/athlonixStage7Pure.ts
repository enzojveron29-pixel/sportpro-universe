import {
  ATHLONIX_STAGE7_CAPABILITIES,
  type Ax07CapabilityProfile,
  type Ax07CategoryId,
  type LocalFoodCompositionItem,
  STAGE7_CULINARY_UNITS,
  STAGE7_HACCP_THRESHOLDS,
  STAGE7_LOCAL_FOOD_DB,
  STAGE7_NON_DIAGNOSTIC_NOTICE,
  STAGE7_SAMPLE_RECIPES,
  STAGE7_SOURCE_ESTIMATION_NOTICE,
  type Stage7PrivacyTier,
  type Stage7ProtectionLevel,
  getStage7Capability,
} from '../data/athlonixStage7Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

// Re-export notices so service & UI share one source
export { STAGE7_NON_DIAGNOSTIC_NOTICE, STAGE7_SOURCE_ESTIMATION_NOTICE };

export interface Stage7HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage7CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage7RecipeVersionEntry {
  version: number;
  updatedAtISO: string;
  actorName: string;
  reason: string;
  kcalPerServing?: number;
  costPerServingARS?: number;
  summary: string;
}

export interface Stage7AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage7DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage7Record {
  id: string;
  institutionId: string;
  ax07Code: string;
  categoryId: Ax07CategoryId;
  sedeName: string;
  discipline: string;
  teamOrDelegation?: string;
  athleteId?: string;
  athleteName?: string;
  athleteDniMasked?: string;
  status: string;
  privacyTier: Stage7PrivacyTier;
  protectionLevel: Stage7ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  nutritionApproved?: boolean;
  validatedByName?: string;
  foodDataSource?: string;
  photoReferenceUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage7DerivedMetrics;
  versionNumber: number;
  versionHistory: Stage7RecipeVersionEntry[];
  corrections: Stage7CorrectionEntry[];
  accessLogs: Stage7AccessLogEntry[];
  history: Stage7HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage7ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  dependentAthleteIds?: string[];
  guardianVerified?: boolean;
  minorConsentVerified?: boolean;
}

export interface Stage7AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedSpecialDietFields: boolean;
  reason?: string;
}

// Roles autorizados para lectura/aprobación clínica y dietas especiales autorizadas (AX-07-064/065)
const NUTRITION_CLINICAL_ROLES: string[] = ['Superadmin', 'Presidente', 'Directivo', 'Nutricionista'];
const CLINICAL_DIET_SUPPORT_ROLES: string[] = [
  'Superadmin',
  'Presidente',
  'Directivo',
  'Nutricionista',
  'Fisioterapeuta',
];
// Roles de cocina, comedor, compras y operación (NO clínicos)
const NON_CLINICAL_FOOD_OPS_AX02: string[] = ['AX-02-053', 'AX-02-054', 'AX-02-055', 'AX-02-056'];

export const FORBIDDEN_CLINICAL_AUTO_REGEX =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico)|prescripci[oó]n\s+m[eé]dica|dieta\s+terap[eé]utica\s+autom[aá]tica|tratamiento\s+farmacol[oó]gico|receta\s+m[eé]dica|plan\s+hipocal[oó]rico\s+cl[ií]nico)/i;

export function isDerivedClinicalViewerStage7Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isNutritionProfessionalStage7Pure(
  role: string,
  ax02Code?: string
): boolean {
  if (isDerivedClinicalViewerStage7Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-051' || ax02Code === 'AX-02-052') return true;
  if (NON_CLINICAL_FOOD_OPS_AX02.includes(ax02Code || '')) return false;
  return NUTRITION_CLINICAL_ROLES.includes(role);
}

export function canManageStage7SpecialDietPure(
  role: string,
  ax02Code?: string
): boolean {
  if (isDerivedClinicalViewerStage7Pure(ax02Code)) return false;
  if (NON_CLINICAL_FOOD_OPS_AX02.includes(ax02Code || '')) return false;
  return CLINICAL_DIET_SUPPORT_ROLES.includes(role);
}

export function canApproveInstitutionalMenuPure(
  role: string,
  ax02Code?: string
): boolean {
  return isNutritionProfessionalStage7Pure(role, ax02Code);
}

export function canWriteStage7RecordPure(
  viewer: Stage7ViewerContext,
  cap: Ax07CapabilityProfile
): boolean {
  if (isDerivedClinicalViewerStage7Pure(viewer.ax02Code)) return false;
  if (cap.protectionLevel === 'strict_nutrition_clinical' || cap.requiresClinicalDietAccess) {
    return canManageStage7SpecialDietPure(viewer.role, viewer.ax02Code);
  }
  if (cap.requiresNutritionProfessionalValidation && cap.code === 'AX-07-030') {
    return canApproveInstitutionalMenuPure(viewer.role, viewer.ax02Code);
  }
  if (viewer.role === 'Deportista') {
    return cap.code === 'AX-07-061' || cap.code === 'AX-07-067' || cap.code === 'AX-07-070' || cap.code === 'AX-07-097';
  }
  if (viewer.role === 'Familia') {
    return cap.code === 'AX-07-067' || cap.code === 'AX-07-070' || cap.code === 'AX-07-084' || cap.code === 'AX-07-097';
  }
  if (NON_CLINICAL_FOOD_OPS_AX02.includes(viewer.ax02Code || '')) {
    return true;
  }
  const staffRoles: string[] = [
    'Superadmin',
    'Presidente',
    'Directivo',
    'Administrador',
    'Nutricionista',
    'Fisioterapeuta',
    'Profesor',
    'Entrenador',
    'Preparador Físico',
  ];
  return staffRoles.includes(viewer.role);
}

export function evaluateStage7AccessPure(
  record: Stage7Record,
  viewer: Stage7ViewerContext
): Stage7AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedSpecialDietFields: true,
      reason: 'Aislamiento multi-institución: el registro pertenece a otra institución.',
    };
  }

  // Rol derivante solo lectura AX-02-098
  if (isDerivedClinicalViewerStage7Pure(viewer.ax02Code)) {
    return {
      allowed: true,
      readOnly: true,
      redactedSpecialDietFields: false,
      reason: 'Perfil derivante AX-02-098 en modo lectura sin edición.',
    };
  }

  const isClinicalSpecialDiet =
    record.protectionLevel === 'strict_nutrition_clinical' ||
    record.privacyTier === 'special_diet_clinical_private';

  if (isClinicalSpecialDiet) {
    if (canManageStage7SpecialDietPure(viewer.role, viewer.ax02Code)) {
      return { allowed: true, readOnly: false, redactedSpecialDietFields: false };
    }
    if (viewer.role === 'Deportista' && record.athleteId === viewer.uid) {
      return { allowed: true, readOnly: true, redactedSpecialDietFields: false };
    }
    if (
      viewer.role === 'Familia' &&
      record.athleteId &&
      viewer.dependentAthleteIds?.includes(record.athleteId) &&
      viewer.guardianVerified &&
      record.guardianConsentVerified
    ) {
      return { allowed: true, readOnly: true, redactedSpecialDietFields: false };
    }
    // Cocina, entrenadores, admin NO clínicos pueden ver solo etiqueta operativa neutralizada si fue explicitamente compartida como operationalKitchenLabel
    if (
      NON_CLINICAL_FOOD_OPS_AX02.includes(viewer.ax02Code || '') ||
      ['Administrador', 'Profesor', 'Entrenador', 'Preparador Físico'].includes(viewer.role)
    ) {
      if (record.payload?.operationalKitchenLabel || record.payload?.kitchenSafeSummary) {
        return {
          allowed: true,
          readOnly: true,
          redactedSpecialDietFields: true,
          reason: 'Vista minimizada de cocina: diagnóstico clínico redactado.',
        };
      }
      return {
        allowed: false,
        readOnly: true,
        redactedSpecialDietFields: true,
        reason: 'Dieta especial autorizada restringida a profesionales de salud/nutrición.',
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedSpecialDietFields: true,
      reason: 'Acceso denegado a dieta clínica o ración privada individual.',
    };
  }

  // Minor family restriction
  if (viewer.role === 'Familia') {
    const familyAllowedTiers: Stage7PrivacyTier[] = [
      'athlete_shared',
      'family_authorized',
      'operational_food_allergies',
      'service_operations',
    ];
    if (!familyAllowedTiers.includes(record.privacyTier)) {
      return {
        allowed: false,
        readOnly: true,
        redactedSpecialDietFields: true,
        reason: 'Registro operativo interno no visible para portal familiar.',
      };
    }
    if (record.isMinor && !record.guardianConsentVerified) {
      return {
        allowed: false,
        readOnly: true,
        redactedSpecialDietFields: true,
        reason: 'Falta verificación de responsable legal y consentimiento del menor.',
      };
    }
    return { allowed: true, readOnly: true, redactedSpecialDietFields: true };
  }

  if (viewer.role === 'Deportista') {
    const athleteAllowedTiers: Stage7PrivacyTier[] = [
      'athlete_shared',
      'operational_food_allergies',
      'service_operations',
    ];
    if (!athleteAllowedTiers.includes(record.privacyTier)) {
      return {
        allowed: false,
        readOnly: true,
        redactedSpecialDietFields: true,
        reason: 'Registro interno de cocina/compras restringido.',
      };
    }
    return {
      allowed: true,
      readOnly: !(
        record.ax07Code === 'AX-07-061' ||
        record.ax07Code === 'AX-07-067' ||
        record.ax07Code === 'AX-07-070'
      ),
      redactedSpecialDietFields: true,
    };
  }

  return {
    allowed: true,
    readOnly: Boolean(record.isLocked),
    redactedSpecialDietFields: !canManageStage7SpecialDietPure(viewer.role, viewer.ax02Code),
  };
}

export function sanitizeStage7RecordForViewerPure(
  record: Stage7Record,
  viewer: Stage7ViewerContext
): Stage7Record | null {
  const decision = evaluateStage7AccessPure(record, viewer);
  if (!decision.allowed) return null;

  if (!decision.redactedSpecialDietFields) {
    return record;
  }

  const sanitizedPayload = { ...record.payload };
  for (const key of Object.keys(sanitizedPayload)) {
    if (/^(clinical|medical|diagnosis|pathology|diagnostico|tratamiento|historia)/i.test(key)) {
      delete sanitizedPayload[key];
    }
  }
  if (record.privacyTier === 'special_diet_clinical_private') {
    sanitizedPayload.clinicalNotice =
      'Detalle clínico oculto por privacidad profesional. Usar solo etiqueta operativa autorizada.';
  }

  return {
    ...record,
    athleteDniMasked: record.athleteDniMasked ? maskDniFoodPure(record.athleteDniMasked) : undefined,
    payload: sanitizedPayload,
  };
}

export function maskDniFoodPure(dni?: string): string {
  const clean = String(dni || '').replace(/[^0-9A-Za-z]/g, '');
  if (!clean) return '•••';
  if (clean.length <= 3) return '•••';
  return `•••••${clean.slice(-3)}`;
}

// ============================================================================
// VALIDACIÓN NO DIAGNÓSTICA, FUENTE, CONSENTIMIENTO DE MENOR Y URL SEGURA
// ============================================================================
export function validateStage7DraftPure(params: {
  cap: Ax07CapabilityProfile;
  payload: Record<string, unknown>;
  actorRole: string;
  actorAx02Code?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  foodDataSource?: string;
  validatedByName?: string;
  photoReferenceUrl?: string;
}): { ok: boolean; errors: string[] } {
  const errors: string[] = [];

  if (isDerivedClinicalViewerStage7Pure(params.actorAx02Code)) {
    errors.push('El perfil derivante externo es de solo lectura.');
  }

  if (params.cap.protectionLevel === 'strict_nutrition_clinical' || params.cap.requiresClinicalDietAccess) {
    if (!canManageStage7SpecialDietPure(params.actorRole, params.actorAx02Code)) {
      errors.push(
        `${params.cap.title} requiere rol habilitado en Nutrición/Salud; perfiles no clínicos de cocina o cuerpo técnico no pueden autorizar dietas especiales clínicas.`
      );
    }
  }

  if (
    (params.cap.requiresNutritionProfessionalValidation ||
      params.cap.code === 'AX-07-015' ||
      params.cap.code === 'AX-07-030') &&
    params.cap.code === 'AX-07-030' &&
    !canApproveInstitutionalMenuPure(params.actorRole, params.actorAx02Code)
  ) {
    errors.push(
      'La aprobación profesional de menú institucional solo puede ser firmada por un Lic. en Nutrición o autoridad habilitada.'
    );
  }

  if (params.cap.requiresNutritionProfessionalValidation && !String(params.validatedByName || params.payload.validatedByName || '').trim()) {
    errors.push(
      `${params.cap.title} exige registrar el nombre del profesional revisor (Lic. en Nutrición).`
    );
  }

  if (
    params.cap.requiresSourceNotice &&
    !String(params.foodDataSource || params.payload.foodDataSource || '').trim()
  ) {
    errors.push(
      `${params.cap.title} requiere declarar fuente de tabla nutricional / receta base.`
    );
  }

  if ((params.isMinor || params.cap.requiresMinorConsentCheck) && params.isMinor) {
    if (!params.guardianVerified || !params.guardianConsentVerified) {
      errors.push(
        'Deportista menor de edad: requiere responsable legal verificado y consentimiento explícito antes de guardar.'
      );
    }
  }

  // Bloqueo explícito de URIs data: o javascript: en fotografías o videos
  const mediaCandidates = [
    params.photoReferenceUrl,
    params.payload.photoReferenceUrl,
    params.payload.videoUrlRef,
  ]
    .filter(Boolean)
    .map(String);

  for (const url of mediaCandidates) {
    if (/^(data:|javascript:|vbscript:)/i.test(url.trim())) {
      errors.push('URL de archivo multimedia inválida: prohibido data: o javascript:. Usar https:// o ruta local segura.');
    }
  }

  // Validar campos requeridos del catálogo
  for (const field of params.cap.fields) {
    if (field.required) {
      const val = params.payload[field.key];
      if (field.type === 'checkbox') {
        if (val !== true) {
          errors.push(`Debe confirmar "${field.label}".`);
        }
      } else if (val === undefined || val === null || String(val).trim() === '') {
        errors.push(`Falta completar el campo obligatorio "${field.label}".`);
      }
    }
  }

  // Bloqueo estricto de diagnóstico / tratamiento / dieta médica automática
  const allText = JSON.stringify(params.payload || {});
  if (FORBIDDEN_CLINICAL_AUTO_REGEX.test(allText)) {
    errors.push(
      'Texto rechazado: ATHLONIX prohíbe generar diagnósticos médicos, prescripciones farmacológicas o dietas terapéuticas automáticas.'
    );
  }

  return { ok: errors.length === 0, errors };
}

// ============================================================================
// CALCULADORAS DETERMINÍSTICAS LOCALES (CERO IA PAGA / ARGENFOODS & HACCP)
// ============================================================================
export interface Stage7RecipeIngredientInput {
  foodId: string;
  quantityGrams: number;
  unit?: 'g' | 'kg' | 'ml' | 'l' | 'taza' | 'cda' | 'cdta' | 'unidad';
  customMermaPct?: number;
  customUnitCostPerKgARS?: number;
}

export interface Stage7ScaledIngredientRow {
  foodId: string;
  foodName: string;
  foodGroup: LocalFoodCompositionItem['foodGroup'];
  netGramsTotal: number;
  grossPurchaseGrams: number;
  mermaPct: number;
  netGramsPerServing: number;
  estimatedCostARS: number;
  allergens: string[];
  glutenFreeVerified: boolean;
  dairyFree: boolean;
  vegetarian: boolean;
  vegan: boolean;
}

export interface Stage7RecipeCalculationResult {
  baseServings: number;
  targetServings: number;
  scaleFactor: number;
  ingredients: Stage7ScaledIngredientRow[];
  totalsBatch: {
    netGrams: number;
    grossGrams: number;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    sodiumMg: number;
    ironMg: number;
    calciumMg: number;
    ingredientCostARS: number;
    packagingCostARS: number;
    totalBatchCostARS: number;
  };
  perServing: {
    grams: number;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    sodiumMg: number;
    ironMg: number;
    calciumMg: number;
    costARS: number;
  };
  dietFlags: {
    allergens: string[];
    glutenFreeVerified: boolean;
    dairyFree: boolean;
    vegetarian: boolean;
    vegan: boolean;
  };
  sources: string[];
  disclaimer: string;
}

export function findLocalFoodById(foodId: string): LocalFoodCompositionItem | undefined {
  return STAGE7_LOCAL_FOOD_DB.find((f) => f.id === foodId);
}

// AX-07-032: Conversión de unidades culinarias
export function convertCulinaryUnitPure(
  quantity: number,
  fromUnit: string,
  toUnit: string,
  foodId?: string
): { convertedQty: number; equivalentGrams: number; note: string } {
  const safeQty = Number.isFinite(quantity) && quantity >= 0 ? quantity : 0;
  const food = foodId ? findLocalFoodById(foodId) : undefined;
  const unitFactor = (u: string): number => {
    if (u === 'unidad' && food?.gramsPerUnit) return food.gramsPerUnit;
    const found = STAGE7_CULINARY_UNITS.find((item) => item.id === u);
    return found ? found.gramsFactor : 1;
  };

  const eqGrams = safeQty * unitFactor(fromUnit);
  const targetFactor = unitFactor(toUnit) || 1;
  const converted = eqGrams / targetFactor;

  return {
    convertedQty: Math.round(converted * 100) / 100,
    equivalentGrams: Math.round(eqGrams * 10) / 10,
    note: `${safeQty} ${fromUnit} = ${Math.round(converted * 100) / 100} ${toUnit} (~${Math.round(eqGrams)} g/ml base)`,
  };
}

// AX-07-001/002/006/008/031/033/036/037/038/039
export function calculateRecipeCompositionPure(params: {
  ingredients: Stage7RecipeIngredientInput[];
  baseServings: number;
  targetServings: number;
  packagingCostPerServingARS?: number;
}): Stage7RecipeCalculationResult {
  const safeBase = Math.max(1, Number(params.baseServings) || 1);
  const safeTarget = Math.max(1, Number(params.targetServings) || 1);
  const scaleFactor = safeTarget / safeBase;
  const pkgPerServing = Math.max(0, Number(params.packagingCostPerServingARS) || 0);

  const rows: Stage7ScaledIngredientRow[] = [];
  const allergenSet = new Set<string>();
  const sourceSet = new Set<string>();

  let netGramsTotal = 0;
  let grossGramsTotal = 0;
  let kcal = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  let fiberG = 0;
  let sodiumMg = 0;
  let ironMg = 0;
  let calciumMg = 0;
  let ingredientCostARS = 0;

  let glutenFreeVerified = true;
  let dairyFree = true;
  let vegetarian = true;
  let vegan = true;

  for (const ing of params.ingredients) {
    const food = findLocalFoodById(ing.foodId);
    if (!food) continue;
    const rawUnit = ing.unit || 'g';
    const baseNetGrams =
      rawUnit === 'g' || rawUnit === 'ml'
        ? Math.max(0, Number(ing.quantityGrams) || 0)
        : convertCulinaryUnitPure(ing.quantityGrams, rawUnit, 'g', food.id).equivalentGrams;

    const scaledNetGrams = Math.round(baseNetGrams * scaleFactor * 10) / 10;
    const mermaPct = Math.min(
      80,
      Math.max(0, ing.customMermaPct !== undefined ? ing.customMermaPct : food.defaultMermaPct)
    );
    const edibleFactor = Math.max(0.2, (100 - mermaPct) / 100);
    const grossGrams = Math.round((scaledNetGrams / edibleFactor) * 10) / 10;

    const unitCostKg =
      ing.customUnitCostPerKgARS !== undefined
        ? Math.max(0, ing.customUnitCostPerKgARS)
        : food.estimatedCostPerKgARS;
    const costARS = Math.round((grossGrams / 1000) * unitCostKg);

    const ratio100 = scaledNetGrams / 100;
    kcal += food.kcalPer100g * ratio100;
    proteinG += food.proteinGPer100g * ratio100;
    carbsG += food.carbsGPer100g * ratio100;
    fatG += food.fatGPer100g * ratio100;
    fiberG += food.fiberGPer100g * ratio100;
    sodiumMg += food.sodiumMgPer100g * ratio100;
    ironMg += food.ironMgPer100g * ratio100;
    calciumMg += food.calciumMgPer100g * ratio100;

    netGramsTotal += scaledNetGrams;
    grossGramsTotal += grossGrams;
    ingredientCostARS += costARS;

    for (const alg of food.allergens) allergenSet.add(alg);
    if (!food.glutenFreeVerified) glutenFreeVerified = false;
    if (!food.dairyFree) dairyFree = false;
    if (!food.vegetarian) vegetarian = false;
    if (!food.vegan) vegan = false;
    sourceSet.add(food.sourceRef);

    rows.push({
      foodId: food.id,
      foodName: food.name,
      foodGroup: food.foodGroup,
      netGramsTotal: scaledNetGrams,
      grossPurchaseGrams: grossGrams,
      mermaPct,
      netGramsPerServing: Math.round((scaledNetGrams / safeTarget) * 10) / 10,
      estimatedCostARS: costARS,
      allergens: food.allergens,
      glutenFreeVerified: food.glutenFreeVerified,
      dairyFree: food.dairyFree,
      vegetarian: food.vegetarian,
      vegan: food.vegan,
    });
  }

  const packagingCostARS = Math.round(pkgPerServing * safeTarget);
  const totalBatchCostARS = Math.round(ingredientCostARS + packagingCostARS);

  return {
    baseServings: safeBase,
    targetServings: safeTarget,
    scaleFactor: Math.round(scaleFactor * 100) / 100,
    ingredients: rows,
    totalsBatch: {
      netGrams: Math.round(netGramsTotal),
      grossGrams: Math.round(grossGramsTotal),
      kcal: Math.round(kcal),
      proteinG: Math.round(proteinG * 10) / 10,
      carbsG: Math.round(carbsG * 10) / 10,
      fatG: Math.round(fatG * 10) / 10,
      fiberG: Math.round(fiberG * 10) / 10,
      sodiumMg: Math.round(sodiumMg),
      ironMg: Math.round(ironMg * 10) / 10,
      calciumMg: Math.round(calciumMg),
      ingredientCostARS: Math.round(ingredientCostARS),
      packagingCostARS,
      totalBatchCostARS,
    },
    perServing: {
      grams: Math.round(netGramsTotal / safeTarget),
      kcal: Math.round(kcal / safeTarget),
      proteinG: Math.round((proteinG / safeTarget) * 10) / 10,
      carbsG: Math.round((carbsG / safeTarget) * 10) / 10,
      fatG: Math.round((fatG / safeTarget) * 10) / 10,
      fiberG: Math.round((fiberG / safeTarget) * 10) / 10,
      sodiumMg: Math.round(sodiumMg / safeTarget),
      ironMg: Math.round((ironMg / safeTarget) * 10) / 10,
      calciumMg: Math.round(calciumMg / safeTarget),
      costARS: Math.round(totalBatchCostARS / safeTarget),
    },
    dietFlags: {
      allergens: Array.from(allergenSet),
      glutenFreeVerified,
      dairyFree,
      vegetarian,
      vegan,
    },
    sources: Array.from(sourceSet),
    disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
  };
}

// AX-07-034: Comparación de nutrientes y costos entre dos variantes
export function compareRecipeVariantsPure(
  variantA: Stage7RecipeCalculationResult,
  variantB: Stage7RecipeCalculationResult
) {
  const diff = (a: number, b: number) => Math.round((b - a) * 10) / 10;
  return {
    deltaKcalPerServing: diff(variantA.perServing.kcal, variantB.perServing.kcal),
    deltaProteinGPerServing: diff(variantA.perServing.proteinG, variantB.perServing.proteinG),
    deltaCarbsGPerServing: diff(variantA.perServing.carbsG, variantB.perServing.carbsG),
    deltaFatGPerServing: diff(variantA.perServing.fatG, variantB.perServing.fatG),
    deltaFiberGPerServing: diff(variantA.perServing.fiberG, variantB.perServing.fiberG),
    deltaSodiumMgPerServing: diff(variantA.perServing.sodiumMg, variantB.perServing.sodiumMg),
    deltaCostARSPerServing: diff(variantA.perServing.costARS, variantB.perServing.costARS),
    allergenDiff: {
      removedInB: variantA.dietFlags.allergens.filter((x) => !variantB.dietFlags.allergens.includes(x)),
      addedInB: variantB.dietFlags.allergens.filter((x) => !variantA.dietFlags.allergens.includes(x)),
    },
  };
}

// AX-07-035 & AX-07-036: Rendimiento real tras cocción y ajuste de merma
export function calculateYieldAndMermaPure(params: {
  grossGrams: number;
  netRawGrams: number;
  cookedFinalGrams: number;
  grossUnitCostPerKgARS?: number;
}) {
  const gross = Math.max(1, Number(params.grossGrams) || 1);
  const netRaw = Math.max(0, Number(params.netRawGrams) || 0);
  const cooked = Math.max(0, Number(params.cookedFinalGrams) || 0);
  const mermaGrams = Math.max(0, gross - netRaw);
  const mermaPct = Math.round((mermaGrams / gross) * 1000) / 10;
  const edibleYieldPct = Math.round((netRaw / gross) * 1000) / 10;
  const cookingFactorPct = netRaw > 0 ? Math.round((cooked / netRaw) * 1000) / 10 : 0;
  const totalYieldPct = Math.round((cooked / gross) * 1000) / 10;
  const effectiveNetCostPerKgARS =
    params.grossUnitCostPerKgARS && edibleYieldPct > 0
      ? Math.round((params.grossUnitCostPerKgARS / (edibleYieldPct / 100)))
      : 0;

  return {
    mermaGrams: Math.round(mermaGrams),
    mermaPct,
    edibleYieldPct,
    cookingFactorPct,
    totalYieldPct,
    effectiveNetCostPerKgARS,
  };
}

// AX-07-029: Comparador de variedad de ingredientes entre menús
export function compareMenuIngredientVarietyPure(
  menuAFoodIds: string[],
  menuBFoodIds: string[]
) {
  const setA = new Set(menuAFoodIds);
  const setB = new Set(menuBFoodIds);
  const groupsA = new Set(
    Array.from(setA)
      .map((id) => findLocalFoodById(id)?.foodGroup)
      .filter(Boolean)
  );
  const groupsB = new Set(
    Array.from(setB)
      .map((id) => findLocalFoodById(id)?.foodGroup)
      .filter(Boolean)
  );
  const shared = Array.from(setA).filter((id) => setB.has(id));
  const unionSize = new Set([...menuAFoodIds, ...menuBFoodIds]).size || 1;
  const overlapPct = Math.round((shared.length / unionSize) * 100);

  return {
    uniqueCountA: setA.size,
    uniqueCountB: setB.size,
    foodGroupsCountA: groupsA.size,
    foodGroupsCountB: groupsB.size,
    sharedIngredientsCount: shared.length,
    overlapPct,
    winnerLabel:
      setA.size > setB.size
        ? 'Menú A posee mayor diversidad de ingredientes'
        : setB.size > setA.size
          ? 'Menú B posee mayor diversidad de ingredientes'
          : 'Ambos menús presentan igual cantidad de ingredientes únicos',
  };
}

// AX-07-041 / AX-07-042 / AX-07-043 / AX-07-050: Consolidación de compras + faltantes vs stock
export interface Stage7StockBalanceInput {
  foodId: string;
  availableGrams: number;
  minStockGrams: number;
}

export interface Stage7ConsolidatedPurchaseLine {
  foodId: string;
  foodName: string;
  requiredGrossGrams: number;
  requiredPurchaseKg: number;
  availableGrams: number;
  minStockGrams: number;
  netToBuyGrams: number;
  netToBuyKg: number;
  estimatedOrderCostARS: number;
  stockAlert: 'FALTANTE_CRITICO' | 'BAJO_MINIMO' | 'CUBIERTO';
}

export function consolidateShoppingListPure(
  recipeRuns: Array<{ recipeIngredients: Stage7RecipeIngredientInput[]; baseServings: number; targetServings: number }>,
  currentStock: Stage7StockBalanceInput[] = []
) {
  const aggregated = new Map<string, number>();

  for (const run of recipeRuns) {
    const calc = calculateRecipeCompositionPure({
      ingredients: run.recipeIngredients,
      baseServings: run.baseServings,
      targetServings: run.targetServings,
    });
    for (const row of calc.ingredients) {
      aggregated.set(row.foodId, (aggregated.get(row.foodId) || 0) + row.grossPurchaseGrams);
    }
  }

  const lines: Stage7ConsolidatedPurchaseLine[] = [];
  let totalEstimatedCostARS = 0;
  let criticalShortagesCount = 0;

  for (const [foodId, reqGross] of aggregated.entries()) {
    const food = findLocalFoodById(foodId);
    if (!food) continue;
    const stockEntry = currentStock.find((s) => s.foodId === foodId);
    const availableGrams = Math.max(0, stockEntry?.availableGrams ?? 0);
    const minStockGrams = Math.max(0, stockEntry?.minStockGrams ?? 0);

    const deficit = Math.max(0, reqGross - availableGrams);
    const belowMin = availableGrams - reqGross < minStockGrams;
    const stockAlert: Stage7ConsolidatedPurchaseLine['stockAlert'] =
      deficit > 0 ? 'FALTANTE_CRITICO' : belowMin ? 'BAJO_MINIMO' : 'CUBIERTO';

    if (stockAlert === 'FALTANTE_CRITICO') criticalShortagesCount += 1;

    const netToBuyGrams = Math.round(deficit > 0 ? deficit + (belowMin ? minStockGrams : 0) : 0);
    const estimatedOrderCostARS = Math.round((netToBuyGrams / 1000) * food.estimatedCostPerKgARS);
    totalEstimatedCostARS += estimatedOrderCostARS;

    lines.push({
      foodId,
      foodName: food.name,
      requiredGrossGrams: Math.round(reqGross),
      requiredPurchaseKg: Math.round((reqGross / 1000) * 100) / 100,
      availableGrams: Math.round(availableGrams),
      minStockGrams: Math.round(minStockGrams),
      netToBuyGrams,
      netToBuyKg: Math.round((netToBuyGrams / 1000) * 100) / 100,
      estimatedOrderCostARS,
      stockAlert,
    });
  }

  lines.sort((a, b) => b.estimatedOrderCostARS - a.estimatedOrderCostARS);

  return {
    lines,
    uniqueItemsCount: lines.length,
    criticalShortagesCount,
    totalEstimatedCostARS,
  };
}

// AX-07-055 / AX-07-056 / AX-07-076 / AX-07-091 / AX-07-092: Control térmico HACCP
export function evaluateHaccpTemperaturePure(params: {
  stage:
    | 'coccion'
    | 'mantenimiento_caliente'
    | 'heladera'
    | 'freezer'
    | 'enfriamiento'
    | 'vianda_transporte';
  tempC: number;
  coolingDurationMin?: number;
}): {
  status: 'EN_RANGO' | 'ADVERTENCIA' | 'FUERA_DE_RANGO';
  severity: 'ok' | 'warning' | 'alert';
  message: string;
} {
  const t = Number(params.tempC);
  if (!Number.isFinite(t)) {
    return { status: 'FUERA_DE_RANGO', severity: 'alert', message: 'Temperatura inválida.' };
  }

  if (params.stage === 'coccion') {
    if (t >= STAGE7_HACCP_THRESHOLDS.coccionNucleoMinC) {
      return { status: 'EN_RANGO', severity: 'ok', message: `${t}°C en núcleo >= ${STAGE7_HACCP_THRESHOLDS.coccionNucleoMinC}°C (Inocuo).` };
    }
    return { status: 'FUERA_DE_RANGO', severity: 'alert', message: `${t}°C debajo de ${STAGE7_HACCP_THRESHOLDS.coccionNucleoMinC}°C: continuar cocción inmediatamente.` };
  }

  if (params.stage === 'mantenimiento_caliente') {
    if (t >= STAGE7_HACCP_THRESHOLDS.mantenimientoCalienteMinC) {
      return { status: 'EN_RANGO', severity: 'ok', message: `${t}°C en mantenimiento caliente >= 65°C.` };
    }
    return { status: 'FUERA_DE_RANGO', severity: 'alert', message: `${t}°C en zona de riesgo (<65°C): regenerar o descartar tras 2h.` };
  }

  if (params.stage === 'freezer') {
    if (t <= STAGE7_HACCP_THRESHOLDS.freezerOperativoMaxC) {
      return { status: 'EN_RANGO', severity: 'ok', message: `${t}°C en freezer <= -18°C.` };
    }
    if (t <= -14) {
      return { status: 'ADVERTENCIA', severity: 'warning', message: `${t}°C entre -18°C y -14°C: revisar burletes y carga.` };
    }
    return { status: 'FUERA_DE_RANGO', severity: 'alert', message: `${t}°C fuera de cadena congelada (>-14°C).` };
  }

  if (params.stage === 'enfriamiento') {
    const dur = Number(params.coolingDurationMin || 0);
    if (t <= STAGE7_HACCP_THRESHOLDS.enfriamientoPaso2MaxC && dur <= 360) {
      return { status: 'EN_RANGO', severity: 'ok', message: `Abatido a ${t}°C en ${dur} min (<= 4°C / 6h).` };
    }
    return { status: 'FUERA_DE_RANGO', severity: 'alert', message: `Abatimiento lento o temperatura alta (${t}°C en ${dur} min): aplicar protocolo de desvío.` };
  }

  const maxLimit =
    params.stage === 'vianda_transporte'
      ? STAGE7_HACCP_THRESHOLDS.viandaFriaTransporteMaxC
      : STAGE7_HACCP_THRESHOLDS.heladeraOperativaMaxC;

  if (t <= maxLimit) {
    return { status: 'EN_RANGO', severity: 'ok', message: `${t}°C dentro de cadena fría (<= ${maxLimit}°C).` };
  }
  if (t <= maxLimit + 2) {
    return { status: 'ADVERTENCIA', severity: 'warning', message: `${t}°C próximo al límite (${maxLimit}°C): reforzar geles / verificar cierre.` };
  }
  return { status: 'FUERA_DE_RANGO', severity: 'alert', message: `${t}°C rompe cadena de frío (>${maxLimit + 2}°C): cuarentena preventiva.` };
}

// AX-07-071 / AX-07-072 / AX-07-078: Planificador de viaje por duración y tramos
export function calculateTravelKitPlanPure(params: {
  paxCount: number;
  tripHours: number;
  legsCount: number;
  specialDietCount?: number;
}) {
  const pax = Math.max(1, Number(params.paxCount) || 1);
  const hours = Math.max(1, Number(params.tripHours) || 1);
  const legs = Math.max(1, Number(params.legsCount) || 1);
  const special = Math.max(0, Math.min(pax, Number(params.specialDietCount) || 0));

  const snackKitsTotal = pax * legs;
  const mainMealViandas = hours >= 5 ? pax * Math.max(1, Math.floor(hours / 6)) : 0;
  const waterLitersRecommended = Math.ceil(pax * hours * 0.25);
  const delayContingencyRations = Math.ceil(pax * 1.2);
  const coolerUnitsSuggested = Math.max(1, Math.ceil((mainMealViandas + snackKitsTotal * 0.5) / 18));

  return {
    snackKitsTotal,
    snackKitsRegular: snackKitsTotal - special * legs,
    snackKitsSpecialIdentified: special * legs,
    mainMealViandas,
    waterLitersRecommended,
    delayContingencyRations,
    coolerUnitsSuggested,
  };
}

// AX-07-068 / AX-07-098 / AX-07-099 / AX-07-100: Auditoría de menú & calidad mensual
export function computeStage7AnalyticsPure(records: Stage7Record[]) {
  const totalRecords = records.length;
  const lockedRecords = records.filter((r) => r.isLocked).length;
  const approvedMenus = records.filter(
    (r) => r.ax07Code === 'AX-07-030' || r.nutritionApproved
  ).length;
  const haccpChecks = records.filter(
    (r) =>
      r.ax07Code === 'AX-07-055' ||
      r.ax07Code === 'AX-07-056' ||
      r.ax07Code === 'AX-07-076' ||
      r.ax07Code === 'AX-07-091' ||
      r.ax07Code === 'AX-07-092'
  );
  const haccpInRange = haccpChecks.filter(
    (r) => r.derivedMetrics?.severity !== 'alert'
  ).length;
  const haccpCompliancePct =
    haccpChecks.length > 0 ? Math.round((haccpInRange / haccpChecks.length) * 100) : 100;

  const wasteRecords = records.filter((r) => r.ax07Code === 'AX-07-068');
  let totalPreparedKg = 0;
  let totalWastedKg = 0;
  for (const w of wasteRecords) {
    totalPreparedKg += Number(w.payload.preparedKg || 0);
    totalWastedKg += Number(w.payload.wastedKg || 0);
  }
  const wastePct =
    totalPreparedKg > 0 ? Math.round((totalWastedKg / totalPreparedKg) * 1000) / 10 : 0;

  const surveyRecords = records.filter(
    (r) => r.ax07Code === 'AX-07-067' || r.ax07Code === 'AX-07-099'
  );
  let satisfactionSum = 0;
  for (const s of surveyRecords) {
    if (s.payload.satisfactionPct !== undefined) {
      satisfactionSum += Number(s.payload.satisfactionPct || 0);
    } else if (s.payload.acceptanceScore1to5 !== undefined) {
      satisfactionSum += (Number(s.payload.acceptanceScore1to5 || 0) / 5) * 100;
    }
  }
  const satisfactionAvgPct =
    surveyRecords.length > 0 ? Math.round(satisfactionSum / surveyRecords.length) : 92;

  const activeRecalls = records.filter(
    (r) => r.ax07Code === 'AX-07-096' && r.status !== 'Cerrado'
  ).length;

  return {
    totalRecords,
    lockedRecords,
    approvedMenus,
    haccpCompliancePct,
    wastePct,
    satisfactionAvgPct,
    activeRecalls,
  };
}

export function computeStage7DerivedMetricsPure(
  code: string,
  payload: Record<string, unknown>
): Stage7DerivedMetrics {
  const cap = getStage7Capability(code);

  if (code === 'AX-07-055' || code === 'AX-07-076' || code === 'AX-07-091' || code === 'AX-07-092') {
    const tempVal = Number(
      payload.measuredTempC ?? payload.preTripTempC ?? payload.receptionTempC ?? 4
    );
    const stageRaw = String(payload.haccpStage || payload.equipmentType || '').toLowerCase();
    const stage: Parameters<typeof evaluateHaccpTemperaturePure>[0]['stage'] =
      stageRaw.includes('cocci')
        ? 'coccion'
        : stageRaw.includes('caliente')
          ? 'mantenimiento_caliente'
          : stageRaw.includes('freezer')
            ? 'freezer'
            : code === 'AX-07-076' || stageRaw.includes('transporte')
              ? 'vianda_transporte'
              : 'heladera';

    const ev = evaluateHaccpTemperaturePure({ stage, tempC: tempVal });
    return {
      severity: ev.severity,
      summaryLabel: `${ev.status} · ${ev.message}`,
      computedValues: { measuredTempC: tempVal, haccpStatus: ev.status },
      disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
    };
  }

  if (code === 'AX-07-056') {
    const endTemp = Number(payload.endTempC ?? 4);
    const dur = Number(payload.coolingDurationMin ?? 120);
    const ev = evaluateHaccpTemperaturePure({
      stage: 'enfriamiento',
      tempC: endTemp,
      coolingDurationMin: dur,
    });
    return {
      severity: ev.severity,
      summaryLabel: `${ev.status} · ${ev.message}`,
      computedValues: { endTempC: endTemp, coolingDurationMin: dur },
      disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
    };
  }

  if (code === 'AX-07-035' || code === 'AX-07-036') {
    const gross = Number(payload.grossGrams ?? payload.netRawGrams ?? 1000);
    const net = Number(payload.netEdibleGrams ?? payload.netRawGrams ?? 850);
    const cooked = Number(payload.cookedFinalGrams ?? net);
    const res = calculateYieldAndMermaPure({
      grossGrams: gross,
      netRawGrams: net,
      cookedFinalGrams: cooked,
    });
    return {
      severity: res.mermaPct > 35 ? 'warning' : 'ok',
      summaryLabel: `Rendimiento comestible ${res.edibleYieldPct}% · Merma ${res.mermaPct}% · Factor cocción ${res.cookingFactorPct}%`,
      computedValues: res,
      disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
    };
  }

  if (code === 'AX-07-068') {
    const prep = Math.max(1, Number(payload.preparedKg || 1));
    const waste = Math.max(0, Number(payload.wastedKg || 0));
    const pct = Math.round((waste / prep) * 1000) / 10;
    return {
      severity: pct > 15 ? 'alert' : pct > 8 ? 'warning' : 'ok',
      summaryLabel: `Desperdicio ${pct}% (${waste} kg sobre ${prep} kg)`,
      computedValues: { wastePct: pct },
      disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
    };
  }

  if (code === 'AX-07-071' || code === 'AX-07-078') {
    const pax = Number(payload.travelersCount || 22);
    const hours = Number(payload.tripDurationHours || 8);
    const plan = calculateTravelKitPlanPure({
      paxCount: pax,
      tripHours: hours,
      legsCount: 2,
      specialDietCount: 2,
    });
    return {
      severity: 'ok',
      summaryLabel: `${plan.snackKitsTotal} kits colación · ${plan.waterLitersRecommended} L agua · ${plan.coolerUnitsSuggested} conservadora(s)`,
      computedValues: plan,
      disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
    };
  }

  const label =
    String(
      payload.recipeName ||
        payload.menuCycleTitle ||
        payload.dishName ||
        payload.supplierName ||
        payload.tripName ||
        payload.workshopTitle ||
        payload.reportMonthLabel ||
        cap?.title ||
        code
    ).slice(0, 120);

  return {
    severity: 'ok',
    summaryLabel: `${label} · Trazabilidad activa`,
    computedValues: { code },
    disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
  };
}

// ============================================================================
// CICLO DE VIDA: TRANSICIONES, BLOQUEO Y ENMIENDAS ADITIVAS
// ============================================================================
export function transitionStage7WorkflowPure(params: {
  record: Stage7Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage7Record; error?: string } {
  const { record, nextStatus, actorUid, actorName, actorRole, actorAx02Code } = params;
  if (isDerivedClinicalViewerStage7Pure(actorAx02Code)) {
    return { ok: false, error: 'El perfil derivante AX-02-098 no puede modificar estados.' };
  }
  if (record.isLocked) {
    return { ok: false, error: 'Registro bloqueado tras cierre/aprobación. Usar enmienda aditiva.' };
  }

  const cap = getStage7Capability(record.ax07Code);
  if (
    cap?.code === 'AX-07-030' &&
    nextStatus === 'Aprobado Institucionalmente' &&
    !canApproveInstitutionalMenuPure(actorRole, actorAx02Code)
  ) {
    return {
      ok: false,
      error: 'Solo un Lic. en Nutrición o autoridad habilitada puede aprobar el menú institucional.',
    };
  }

  const nowISO = new Date().toISOString();
  const nextVersion = (record.versionNumber || 1) + 1;

  const updated: Stage7Record = {
    ...record,
    status: nextStatus,
    nutritionApproved:
      record.nutritionApproved ||
      (nextStatus.includes('Aprobado') && canApproveInstitutionalMenuPure(actorRole, actorAx02Code)),
    versionNumber: nextVersion,
    versionHistory: [
      {
        version: nextVersion,
        updatedAtISO: nowISO,
        actorName,
        reason: `Transición a estado ${nextStatus}`,
        summary: `Estado actualizado de "${record.status}" a "${nextStatus}"`,
      },
      ...(record.versionHistory || []),
    ].slice(0, 20),
    history: [
      {
        id: `h7_${Date.now()}`,
        atISO: nowISO,
        actorUid,
        actorName,
        actorRole,
        action: 'workflow_transition',
        summary: `${record.status} -> ${nextStatus}`,
      },
      ...(record.history || []),
    ].slice(0, 30),
    updatedAtISO: nowISO,
  };

  return { ok: true, record: updated };
}

export function closeAndLockStage7RecordPure(params: {
  record: Stage7Record;
  actorUid: string;
  actorName: string;
  actorRole: string;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage7Record; error?: string } {
  const { record, actorUid, actorName, actorRole, actorAx02Code } = params;
  if (isDerivedClinicalViewerStage7Pure(actorAx02Code)) {
    return { ok: false, error: 'El perfil derivante AX-02-098 no puede cerrar ni bloquear registros.' };
  }
  const cap = getStage7Capability(record.ax07Code);
  if (
    (record.protectionLevel === 'strict_nutrition_clinical' || cap?.code === 'AX-07-030') &&
    !canManageStage7SpecialDietPure(actorRole, actorAx02Code)
  ) {
    return {
      ok: false,
      error: 'Solo un Lic. en Nutrición o autoridad clínica habilitada puede cerrar y bloquear este registro.',
    };
  }

  const nowISO = new Date().toISOString();
  return {
    ok: true,
    record: {
      ...record,
      status: 'Cerrado y Bloqueado',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: actorName,
      updatedAtISO: nowISO,
      history: [
        {
          id: `h7_lock_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName,
          actorRole,
          action: 'lock_record',
          summary: `Registro cerrado e inmutable por ${actorName}`,
        },
        ...(record.history || []),
      ].slice(0, 30),
    },
  };
}

export function appendStage7CorrectionPure(params: {
  record: Stage7Record;
  actorUid: string;
  actorName: string;
  actorRole: string;
  actorAx02Code?: string;
  reason: string;
  correctionText: string;
}): { ok: boolean; record?: Stage7Record; error?: string } {
  const { record, actorUid, actorName, actorRole, actorAx02Code, reason, correctionText } = params;
  if (isDerivedClinicalViewerStage7Pure(actorAx02Code)) {
    return { ok: false, error: 'Perfil solo lectura no puede añadir enmiendas.' };
  }
  if (!reason.trim() || !correctionText.trim()) {
    return { ok: false, error: 'Debe indicar motivo y texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX.test(correctionText)) {
    return {
      ok: false,
      error: 'La enmienda contiene términos clínicos automáticos no permitidos.',
    };
  }
  const cap = getStage7Capability(record.ax07Code);
  if (
    cap &&
    (record.protectionLevel === 'strict_nutrition_clinical' || cap.code === 'AX-07-030') &&
    !canManageStage7SpecialDietPure(actorRole, actorAx02Code)
  ) {
    return { ok: false, error: 'Enmienda restringida al profesional nutricional habilitado.' };
  }

  const nowISO = new Date().toISOString();
  const nextVer = (record.versionNumber || 1) + 1;
  const entry: Stage7CorrectionEntry = {
    id: `corr7_${Date.now()}`,
    atISO: nowISO,
    actorUid,
    actorName,
    actorRole,
    reason: reason.trim(),
    correctionText: correctionText.trim(),
  };

  return {
    ok: true,
    record: {
      ...record,
      versionNumber: nextVer,
      corrections: [entry, ...(record.corrections || [])].slice(0, 25),
      versionHistory: [
        {
          version: nextVer,
          updatedAtISO: nowISO,
          actorName,
          reason: `Enmienda: ${reason.trim()}`,
          summary: correctionText.trim().slice(0, 140),
        },
        ...(record.versionHistory || []),
      ].slice(0, 20),
      history: [
        {
          id: `h7_corr_${Date.now()}`,
          atISO: nowISO,
          actorUid,
          actorName,
          actorRole,
          action: 'additive_correction',
          summary: `Enmienda v${nextVer}: ${reason.trim()}`,
        },
        ...(record.history || []),
      ].slice(0, 30),
      updatedAtISO: nowISO,
    },
  };
}

// ============================================================================
// OPERACIONES MASIVAS: VISTA PREVIA + CONFIRMACIÓN + IDEMPOTENCIA
// ============================================================================
export interface Stage7BatchRowInput {
  rowNumber?: number;
  title: string;
  sedeName?: string;
  discipline?: string;
  athleteId?: string;
  athleteName?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  foodDataSource?: string;
  validatedByName?: string;
  payload?: Record<string, unknown>;
}

export interface Stage7BatchPreviewResult {
  validRows: Array<{ rowNumber: number; normalized: Stage7BatchRowInput }>;
  invalidRows: Array<{ rowNumber: number; title: string; errors: string[] }>;
  totalRows: number;
}

export function buildStage7BatchPreviewPure(params: {
  ax07Code: string;
  rows: Stage7BatchRowInput[];
  actorRole: string;
  actorAx02Code?: string;
}): Stage7BatchPreviewResult {
  const cap = getStage7Capability(params.ax07Code);
  const validRows: Stage7BatchPreviewResult['validRows'] = [];
  const invalidRows: Stage7BatchPreviewResult['invalidRows'] = [];

  params.rows.forEach((raw, idx) => {
    const rowNumber = raw.rowNumber ?? idx + 1;
    if (!cap) {
      invalidRows.push({
        rowNumber,
        title: raw.title || `Fila ${rowNumber}`,
        errors: [`Código AX-07 desconocido: ${params.ax07Code}`],
      });
      return;
    }

    const mergedPayload: Record<string, unknown> = {
      recipeOrItemTitle: raw.title,
      ...(raw.payload || {}),
    };
    const firstField = cap.fields[0];
    if (firstField && !mergedPayload[firstField.key] && raw.title) {
      mergedPayload[firstField.key] = raw.title;
    }

    const check = validateStage7DraftPure({
      cap,
      payload: mergedPayload,
      actorRole: params.actorRole,
      actorAx02Code: params.actorAx02Code,
      isMinor: raw.isMinor,
      guardianVerified: raw.guardianVerified,
      guardianConsentVerified: raw.guardianConsentVerified,
      foodDataSource: raw.foodDataSource || 'Planilla institucional verificada',
      validatedByName: raw.validatedByName,
    });

    if (!check.ok) {
      invalidRows.push({
        rowNumber,
        title: raw.title || `Fila ${rowNumber}`,
        errors: check.errors,
      });
    } else {
      validRows.push({
        rowNumber,
        normalized: {
          ...raw,
          rowNumber,
          foodDataSource: raw.foodDataSource || 'Planilla institucional verificada',
          payload: mergedPayload,
        },
      });
    }
  });

  return {
    validRows,
    invalidRows,
    totalRows: params.rows.length,
  };
}

// ============================================================================
// EXPORTACIÓN CON MINIMIZACIÓN DE DATOS
// ============================================================================
export interface Stage7MinimizedExportRow {
  ax07Code: string;
  categoria: string;
  titulo: string;
  sede: string;
  disciplina: string;
  estado: string;
  fuenteDatos: string;
  validadoPor: string;
  resumenCalculado: string;
  fechaActualizacion: string;
  avisoNoDiagnostico: string;
}

export function buildMinimizedStage7ExportPure(
  records: Stage7Record[],
  viewer: Stage7ViewerContext
): Stage7MinimizedExportRow[] {
  const out: Stage7MinimizedExportRow[] = [];
  for (const r of records) {
    const safe = sanitizeStage7RecordForViewerPure(r, viewer);
    if (!safe) continue;
    const cap = getStage7Capability(safe.ax07Code);
    out.push({
      ax07Code: safe.ax07Code,
      categoria: cap?.categoryTitle || safe.categoryId,
      titulo:
        String(
          safe.payload.recipeName ||
            safe.payload.menuCycleTitle ||
            safe.payload.dishName ||
            safe.payload.tripName ||
            safe.payload.operationalKitchenLabel ||
            cap?.title ||
            safe.ax07Code
        ),
      sede: safe.sedeName || 'Sede Central',
      disciplina: safe.discipline || 'Multi-deporte',
      estado: safe.isLocked ? `${safe.status} (Cerrado)` : safe.status,
      fuenteDatos: safe.foodDataSource || STAGE7_SOURCE_ESTIMATION_NOTICE,
      validadoPor: safe.validatedByName || 'Operación Cocina / Por validar',
      resumenCalculado: safe.derivedMetrics?.summaryLabel || 'Sin métricas derivadas',
      fechaActualizacion: safe.updatedAtISO.slice(0, 10),
      avisoNoDiagnostico: STAGE7_NON_DIAGNOSTIC_NOTICE,
    });
  }
  return out;
}

// ============================================================================
// DATOS DE DESARROLLO CLARAMENTE SEPARADOS (DEV_) POR INSTITUCIÓN
// ============================================================================
export function buildDevSeedStage7Records(institutionId: string): Stage7Record[] {
  const nowISO = new Date().toISOString();
  const isSecondaryDev = institutionId.includes('beta') || institutionId.includes('2');
  const devPrefix = `DEV_${institutionId.toUpperCase().slice(0, 10)}`;

  const sample1 = STAGE7_SAMPLE_RECIPES[0];
  const calc1 = calculateRecipeCompositionPure({
    ingredients: sample1.ingredients,
    baseServings: sample1.baseServings,
    targetServings: sample1.baseServings,
  });

  const baseRecords: Stage7Record[] = [
    {
      id: `st7_${institutionId}_rec_01`,
      institutionId,
      ax07Code: 'AX-07-001',
      categoryId: '7.1',
      sedeName: isSecondaryDev ? 'DEV Sede Anexo Norte' : 'DEV Sede Central',
      discipline: isSecondaryDev ? 'Básquetbol' : 'Fútbol',
      teamOrDelegation: isSecondaryDev ? 'DEV Primera Básquet' : 'DEV Primera Fútbol',
      status: 'Validado',
      privacyTier: 'kitchen_operations',
      protectionLevel: 'non_clinical_food_operations',
      nutritionApproved: true,
      validatedByName: 'DEV Lic. Sofía Navarro (MP 4128)',
      foodDataSource: sample1.sourceRef,
      photoReferenceUrl: '/src/assets/images/card_nutrition_hydration_1797186113426.jpg',
      payload: {
        recipeName: `${devPrefix} · ${sample1.name}`,
        ingredientsSummary: calc1.ingredients
          .map((i) => `${i.foodName}: ${i.netGramsTotal}g neto (${i.grossPurchaseGrams}g bruto)`)
          .join(' | '),
        totalWeightGrams: calc1.totalsBatch.netGrams,
        yieldServings: sample1.baseServings,
        dayMoment: sample1.moment,
        culinaryTechnique: sample1.technique,
        foodDataSource: sample1.sourceRef,
        validatedByName: 'DEV Lic. Sofía Navarro (MP 4128)',
      },
      derivedMetrics: {
        severity: 'ok',
        summaryLabel: `${calc1.perServing.kcal} kcal/porción · P ${calc1.perServing.proteinG}g · ARS$ ${calc1.perServing.costARS}/ración`,
        computedValues: {
          kcalPerServing: calc1.perServing.kcal,
          costPerServingARS: calc1.perServing.costARS,
        },
        disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
      },
      versionNumber: 1,
      versionHistory: [
        {
          version: 1,
          updatedAtISO: nowISO,
          actorName: 'DEV Chef Martín Ríos',
          reason: 'Alta inicial DEV en biblioteca institucional',
          kcalPerServing: calc1.perServing.kcal,
          costPerServingARS: calc1.perServing.costARS,
          summary: 'Versión inicial pesada en gramos y costeada',
        },
      ],
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: 'h7_seed_1',
          atISO: nowISO,
          actorUid: 'dev_chef_1',
          actorName: 'DEV Chef Martín Ríos',
          actorRole: 'Profesor',
          action: 'create',
          summary: 'Receta base cargada en entorno DEV',
        },
      ],
      createdByUid: 'dev_chef_1',
      createdByName: 'DEV Chef Martín Ríos',
      createdByRole: 'Profesor',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    },
    {
      id: `st7_${institutionId}_menu_30`,
      institutionId,
      ax07Code: 'AX-07-030',
      categoryId: '7.3',
      sedeName: isSecondaryDev ? 'DEV Sede Anexo Norte' : 'DEV Sede Central',
      discipline: isSecondaryDev ? 'Básquetbol' : 'Fútbol',
      teamOrDelegation: 'DEV Plantel Superior',
      status: 'Aprobado Institucionalmente',
      privacyTier: 'nutrition_professional_team',
      protectionLevel: 'non_clinical_food_operations',
      nutritionApproved: true,
      validatedByName: 'DEV Lic. Sofía Navarro (MP 4128)',
      foodDataSource: 'ARGENFOODS UNLu · Ciclo Semanal Comedor',
      isLocked: true,
      lockedAtISO: nowISO,
      lockedByName: 'DEV Lic. Sofía Navarro (MP 4128)',
      payload: {
        menuCycleTitle: `${devPrefix} · Menú Semanal Concentración #01`,
        validatedByName: 'DEV Lic. Sofía Navarro (MP 4128)',
        licenseNumber: 'MP-4128',
        approvalObservation: 'Adecuación energética y variedad alimentaria verificadas (sin prescripción médica).',
        foodDataSource: 'ARGENFOODS UNLu · Ciclo Semanal Comedor',
      },
      derivedMetrics: {
        severity: 'ok',
        summaryLabel: 'Aprobado por Lic. Nutrición · Listo para Compras y Cocina',
        computedValues: { approved: true },
        disclaimer: STAGE7_SOURCE_ESTIMATION_NOTICE,
      },
      versionNumber: 1,
      versionHistory: [],
      corrections: [],
      accessLogs: [],
      history: [],
      createdByUid: 'dev_nutri_1',
      createdByName: 'DEV Lic. Sofía Navarro',
      createdByRole: 'Nutricionista',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    },
    {
      id: `st7_${institutionId}_haccp_55`,
      institutionId,
      ax07Code: 'AX-07-055',
      categoryId: '7.6',
      sedeName: isSecondaryDev ? 'DEV Sede Anexo Norte' : 'DEV Sede Central',
      discipline: 'Comedor General',
      status: 'Validado',
      privacyTier: 'kitchen_operations',
      protectionLevel: 'non_clinical_food_operations',
      foodDataSource: 'Protocolo HACCP Interno Cocina',
      payload: {
        preparationTitle: `${devPrefix} · Pechuga de pollo lote A1`,
        haccpStage: 'Cocción núcleo (>=75°C)',
        measuredTempC: 78.4,
        correctiveAction: 'En rango térmico inocuo',
        foodDataSource: 'Protocolo HACCP Interno Cocina',
      },
      derivedMetrics: computeStage7DerivedMetricsPure('AX-07-055', {
        preparationTitle: 'Pechuga lote A1',
        haccpStage: 'Cocción núcleo (>=75°C)',
        measuredTempC: 78.4,
      }),
      versionNumber: 1,
      versionHistory: [],
      corrections: [],
      accessLogs: [],
      history: [],
      createdByUid: 'dev_brom_1',
      createdByName: 'DEV Técnico Alimentos',
      createdByRole: 'Profesor',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    },
    {
      id: `st7_${institutionId}_diet_64`,
      institutionId,
      ax07Code: 'AX-07-064',
      categoryId: '7.7',
      sedeName: isSecondaryDev ? 'DEV Sede Anexo Norte' : 'DEV Sede Central',
      discipline: isSecondaryDev ? 'Básquetbol' : 'Fútbol',
      athleteId: isSecondaryDev ? 'dev_ath_beta_1' : 'dev_ath_alpha_1',
      athleteName: isSecondaryDev ? 'DEV Mateo Silva' : 'DEV Valentín Gómez',
      athleteDniMasked: '•••••482',
      status: 'Validado',
      privacyTier: 'special_diet_clinical_private',
      protectionLevel: 'strict_nutrition_clinical',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      nutritionApproved: true,
      validatedByName: 'DEV Lic. Sofía Navarro (MP 4128)',
      foodDataSource: 'Evaluación Nutricional Profesional + ANMAT Sin TACC',
      payload: {
        clinicalDietCode: `${devPrefix}-DIET-004`,
        clinicalJustification:
          'Solo visible para Nutricionista/Salud: adaptación estricta libre de prolaminas y baja carga FODMAP post-cuadro gastrointestinal.',
        operationalKitchenLabel: 'Bandeja Especial #04 — Sector Sin TACC + textura suave',
        validatedByName: 'DEV Lic. Sofía Navarro (MP 4128)',
        foodDataSource: 'Evaluación Nutricional Profesional + ANMAT Sin TACC',
      },
      derivedMetrics: {
        severity: 'ok',
        summaryLabel: 'Dieta especial autorizada (protegida) · Etiqueta segura para cocina emitida',
        computedValues: { protected: true },
        disclaimer: STAGE7_NON_DIAGNOSTIC_NOTICE,
      },
      versionNumber: 1,
      versionHistory: [],
      corrections: [],
      accessLogs: [],
      history: [],
      createdByUid: 'dev_nutri_1',
      createdByName: 'DEV Lic. Sofía Navarro',
      createdByRole: 'Nutricionista',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    },
  ];

  return baseRecords;
}
