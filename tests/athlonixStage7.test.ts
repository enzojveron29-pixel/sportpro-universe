import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ATHLONIX_STAGE7_CAPABILITIES,
  ATHLONIX_STAGE7_CATEGORIES,
  STAGE7_ALLERGEN_LIST,
  STAGE7_CULINARY_UNITS,
  STAGE7_LOCAL_FOOD_DB,
  STAGE7_SAMPLE_RECIPES,
  getStage7AuditSummary,
  getStage7Capability,
} from '../src/data/athlonixStage7Catalog';
import {
  STAGE7_NON_DIAGNOSTIC_NOTICE,
  appendStage7CorrectionPure,
  buildDevSeedStage7Records,
  buildMinimizedStage7ExportPure,
  buildStage7BatchPreviewPure,
  calculateRecipeCompositionPure,
  calculateTravelKitPlanPure,
  calculateYieldAndMermaPure,
  closeAndLockStage7RecordPure,
  compareMenuIngredientVarietyPure,
  compareRecipeVariantsPure,
  computeStage7AnalyticsPure,
  computeStage7DerivedMetricsPure,
  consolidateShoppingListPure,
  convertCulinaryUnitPure,
  evaluateHaccpTemperaturePure,
  evaluateStage7AccessPure,
  isDerivedClinicalViewerStage7Pure,
  isNutritionProfessionalStage7Pure,
  maskDniFoodPure,
  sanitizeStage7RecordForViewerPure,
  transitionStage7WorkflowPure,
  validateStage7DraftPure,
  type Stage7Record,
} from '../src/lib/athlonixStage7Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-07 functions
assert.equal(ATHLONIX_STAGE7_CATEGORIES.length, 10, 'Must define exactly 10 Stage 7 categories (7.1..7.10)');
assert.equal(ATHLONIX_STAGE7_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 7 capabilities');
assert.ok(STAGE7_LOCAL_FOOD_DB.length >= 25, 'Local ARGENFOODS/USDA DB must contain food items');
assert.ok(STAGE7_ALLERGEN_LIST.length >= 8, 'Allergen dictionary must contain core allergens');
assert.ok(STAGE7_CULINARY_UNITS.length >= 8, 'Culinary units dictionary must exist');
assert.ok(STAGE7_SAMPLE_RECIPES.length >= 4, 'Must define structured sample recipes');

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-07-${String(i).padStart(3, '0')}`;
  const cap = getStage7Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE7_CAPABILITIES`);
  assert.equal(cap.code, code);
  assert.equal(cap.number, i);
  assert.ok(!seenCodes.has(code), `Duplicate capability code: ${code}`);
  seenCodes.add(code);
  assert.ok(cap.title.length >= 4, `${code} must have a valid title`);
  assert.ok(cap.hostModuleId.length >= 3, `${code} must map to a host module`);
  assert.ok(cap.auditEvidence.trim().length >= 8, `${code} must include technical audit evidence`);
  assert.ok(cap.fields.length >= 1, `${code} must define structured form fields`);
  assert.ok(cap.workflowStates.length >= 2, `${code} must define workflow states`);
}

for (const cat of ATHLONIX_STAGE7_CATEGORIES) {
  const count = ATHLONIX_STAGE7_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage7AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);

// 2. Zero Paid AI Guard across all Stage 7 files
const stage7SourcePaths = [
  path.resolve('src/data/athlonixStage7Catalog.ts'),
  path.resolve('src/lib/athlonixStage7Pure.ts'),
  path.resolve('src/lib/athlonixStage7Service.ts'),
  path.resolve('src/components/modules/shared/Stage7CapabilityWorkbench.tsx'),
];
for (const filePath of stage7SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 7 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}

// 3. Deterministic Calculators (Zero Paid AI)
// 3a. Unit converter (AX-07-032)
const unitRes = convertCulinaryUnitPure(2, 'taza', 'g');
assert.equal(unitRes.equivalentGrams, 400);
assert.equal(unitRes.convertedQty, 400);

const kgRes = convertCulinaryUnitPure(1.5, 'kg', 'g');
assert.equal(kgRes.convertedQty, 1500);

// 3b. Recipe scaler, local nutrition, merma & packaging cost (AX-07-031/033/038/006)
const chickenCalc = calculateRecipeCompositionPure({
  ingredients: STAGE7_SAMPLE_RECIPES[0].ingredients,
  baseServings: STAGE7_SAMPLE_RECIPES[0].baseServings,
  targetServings: 25,
  packagingCostPerServingARS: 200,
});
assert.equal(chickenCalc.scaleFactor, 2.5);
assert.equal(chickenCalc.totalsBatch.packagingCostARS, 5000);
assert.ok(chickenCalc.perServing.kcal > 250);
assert.ok(chickenCalc.perServing.proteinG > 20);
assert.ok(chickenCalc.perServing.costARS > 200);
assert.equal(chickenCalc.dietFlags.glutenFreeVerified, true);
assert.ok(chickenCalc.sources.length >= 1);

const veganCalc = calculateRecipeCompositionPure({
  ingredients: STAGE7_SAMPLE_RECIPES[1].ingredients,
  baseServings: STAGE7_SAMPLE_RECIPES[1].baseServings,
  targetServings: 25,
  packagingCostPerServingARS: 200,
});
assert.equal(veganCalc.dietFlags.vegan, true);
assert.equal(veganCalc.dietFlags.dairyFree, true);

// 3c. Variant comparator (AX-07-034)
const variantDiff = compareRecipeVariantsPure(chickenCalc, veganCalc);
assert.equal(typeof variantDiff.deltaKcalPerServing, 'number');
assert.equal(typeof variantDiff.deltaCostARSPerServing, 'number');

// 3d. Yield & Merma (AX-07-035/036)
const merma = calculateYieldAndMermaPure({
  grossGrams: 2000,
  netRawGrams: 1600,
  cookedFinalGrams: 1200,
  grossUnitCostPerKgARS: 8000,
});
assert.equal(merma.mermaGrams, 400);
assert.equal(merma.mermaPct, 20);
assert.equal(merma.edibleYieldPct, 80);
assert.equal(merma.cookingFactorPct, 75);
assert.equal(merma.totalYieldPct, 60);
assert.equal(merma.effectiveNetCostPerKgARS, 10000);

// 3e. Menu variety comparator (AX-07-029)
const variety = compareMenuIngredientVarietyPure(
  STAGE7_SAMPLE_RECIPES[0].ingredients.map((i) => i.foodId),
  STAGE7_SAMPLE_RECIPES[1].ingredients.map((i) => i.foodId)
);
assert.ok(variety.uniqueCountA >= 4);
assert.ok(variety.uniqueCountB >= 4);
assert.ok(variety.overlapPct < 50);

// 3f. Shopping consolidator (AX-07-041/042/050)
const consolidated = consolidateShoppingListPure(
  [
    { recipeIngredients: STAGE7_SAMPLE_RECIPES[0].ingredients, baseServings: 10, targetServings: 20 },
    { recipeIngredients: STAGE7_SAMPLE_RECIPES[1].ingredients, baseServings: 12, targetServings: 24 },
  ],
  [{ foodId: 'food_arroz_blanco', availableGrams: 500, minStockGrams: 1000 }]
);
assert.ok(consolidated.uniqueItemsCount >= 6);
assert.ok(consolidated.criticalShortagesCount >= 1);
const riceRow = consolidated.lines.find((l) => l.foodId === 'food_arroz_blanco');
assert.ok(riceRow && riceRow.netToBuyGrams > 0 && riceRow.stockAlert === 'FALTANTE_CRITICO');

// 3g. HACCP thermal checks (AX-07-055/056/091/092)
assert.equal(evaluateHaccpTemperaturePure({ stage: 'coccion', tempC: 77 }).status, 'EN_RANGO');
assert.equal(evaluateHaccpTemperaturePure({ stage: 'coccion', tempC: 65 }).status, 'FUERA_DE_RANGO');
assert.equal(evaluateHaccpTemperaturePure({ stage: 'heladera', tempC: 3.5 }).status, 'EN_RANGO');
assert.equal(evaluateHaccpTemperaturePure({ stage: 'heladera', tempC: 9.0 }).status, 'FUERA_DE_RANGO');
assert.equal(evaluateHaccpTemperaturePure({ stage: 'freezer', tempC: -19 }).status, 'EN_RANGO');
assert.equal(
  evaluateHaccpTemperaturePure({ stage: 'enfriamiento', tempC: 3.8, coolingDurationMin: 240 }).status,
  'EN_RANGO'
);
assert.equal(
  evaluateHaccpTemperaturePure({ stage: 'enfriamiento', tempC: 10, coolingDurationMin: 400 }).status,
  'FUERA_DE_RANGO'
);

// 3h. Travel kit calculator (AX-07-071/072/078)
const travelPlan = calculateTravelKitPlanPure({
  paxCount: 25,
  tripHours: 10,
  legsCount: 2,
  specialDietCount: 3,
});
assert.equal(travelPlan.snackKitsTotal, 50);
assert.equal(travelPlan.snackKitsSpecialIdentified, 6);
assert.equal(travelPlan.snackKitsRegular, 44);
assert.ok(travelPlan.coolerUnitsSuggested >= 1);
assert.ok(travelPlan.delayContingencyRations >= 25);

// 4. RBAC, Special Diets Isolation, Minor Consent & URL/Text Validation
const seedAlpha = buildDevSeedStage7Records('inst_dev_alpha');
const seedBeta = buildDevSeedStage7Records('inst_dev_beta');
assert.ok(seedAlpha.length >= 3);

// 4a. Special clinical diet isolation (AX-07-064)
const cap064 = getStage7Capability('AX-07-064')!;
const coachDraftSpecial = validateStage7DraftPure({
  cap: cap064,
  payload: {
    athleteName: 'Lucas',
    clinicalDietNote: 'Enfermedad celíaca severa',
    operationalKitchenLabel: 'Ración Sin TACC sellada',
    validatedByName: 'Entrenador',
    foodDataSource: 'Ficha médica',
  },
  actorRole: 'Entrenador',
});
assert.equal(coachDraftSpecial.ok, false, 'Coach must NOT author special clinical diets AX-07-064');

const nutriDraftSpecial = validateStage7DraftPure({
  cap: cap064,
  payload: {
    clinicalDietCode: 'TACC-04',
    clinicalJustification: 'Adaptación celíaca validada en consulta',
    operationalKitchenLabel: 'Ración Sin TACC sellada',
    validatedByName: 'Lic. Sofía Pereyra',
    foodDataSource: 'Consulta Nutricional',
  },
  actorRole: 'Nutricionista',
});
assert.equal(nutriDraftSpecial.ok, true, 'Nutritionist CAN author AX-07-064 with source & validator');

// Kitchen ops role (AX-02-054) reading AX-07-064 gets redacted clinical notes
const specialRecordAlpha: Stage7Record = {
  ...seedAlpha[0],
  id: 'rec_diet_064_alpha',
  ax07Code: 'AX-07-064',
  categoryId: '7.7',
  privacyTier: 'special_diet_clinical_private',
  protectionLevel: 'strict_nutrition_clinical',
  payload: {
    athleteName: 'Lucas',
    clinicalDietNote: 'Patología gastrointestinal privada de historia clínica',
    operationalKitchenLabel: 'Bandeja #14 Sin TACC ni lactosa',
  },
};

const kitchenViewSpecial = evaluateStage7AccessPure(specialRecordAlpha, {
  uid: 'u_cook',
  institutionId: 'inst_dev_alpha',
  role: 'Administrador',
  ax02Code: 'AX-02-054',
});
assert.equal(kitchenViewSpecial.allowed, true);
assert.equal(kitchenViewSpecial.redactedSpecialDietFields, true);
assert.equal(kitchenViewSpecial.readOnly, true);

const sanitizedForKitchen = sanitizeStage7RecordForViewerPure(specialRecordAlpha, {
  uid: 'u_cook',
  institutionId: 'inst_dev_alpha',
  role: 'Administrador',
  ax02Code: 'AX-02-054',
});
assert.ok(sanitizedForKitchen);
assert.equal(sanitizedForKitchen.payload.clinicalDietNote, undefined, 'Private clinical rationale MUST be stripped for kitchen');
assert.equal(sanitizedForKitchen.payload.operationalKitchenLabel, 'Bandeja #14 Sin TACC ni lactosa');

// 4b. Forbidden clinical auto-diagnosis strings + unsafe data: URL + minor consent
const cap007 = getStage7Capability('AX-07-007')!;
const unsafeUrlRes = validateStage7DraftPure({
  cap: cap007,
  payload: {
    recipeName: 'Plato demo',
    photoReferenceUrl: 'data:image/png;base64,AAAA',
    platingStandard: 'Porción centrada en plato playo',
  },
  actorRole: 'Nutricionista',
  foodDataSource: 'Cocina Central',
  photoReferenceUrl: 'data:image/png;base64,AAAA',
});
assert.equal(unsafeUrlRes.ok, false, 'Must reject data: URLs in recipe photos');

const forbiddenDiagnosisRes = validateStage7DraftPure({
  cap: getStage7Capability('AX-07-001')!,
  payload: {
    recipeName: 'Ensalada con diagnóstico médico de anemia y dieta terapéutica automática',
    ingredientsSummary: 'Espinaca 100g',
    totalWeightGrams: 250,
    yieldServings: 1,
  },
  actorRole: 'Nutricionista',
  foodDataSource: 'ARGENFOODS UNLu',
});
assert.equal(forbiddenDiagnosisRes.ok, false, 'Must block automatic medical diagnoses/therapeutic diets');

const minorNoConsent = validateStage7DraftPure({
  cap: getStage7Capability('AX-07-026')!,
  payload: {
    ageSegment: 'Cadetes / Juveniles (13-17 años)',
    serviceMode: 'Vianda sellada',
    portionRuleSummary: 'Yogur y fruta adaptada',
  },
  actorRole: 'Nutricionista',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: false,
  foodDataSource: 'ARGENFOODS',
  validatedByName: 'Lic. Nutrición',
});
assert.equal(minorNoConsent.ok, false, 'Minor menu must fail without explicit guardianConsentVerified');

// 5. Menu institutional approval gate (AX-07-030) & AX-02-098 derived read-only
const menuRecord: Stage7Record = {
  ...seedAlpha[0],
  id: 'menu_030_alpha',
  ax07Code: 'AX-07-030',
  categoryId: '7.3',
  status: 'En Revisión Nutricional',
  privacyTier: 'nutrition_professional_team',
  protectionLevel: 'non_clinical_food_operations',
  payload: { menuTitle: 'Menú Semanal Diciembre' },
};

const coachApprove = transitionStage7WorkflowPure({
  record: menuRecord,
  nextStatus: 'Aprobado Institucionalmente',
  actorUid: 'u_coach',
  actorName: 'DT Carlos',
  actorRole: 'Entrenador',
});
assert.equal(coachApprove.ok, false, 'Coach CANNOT sign institutional menu approval AX-07-030');

const derivedViewerLock = closeAndLockStage7RecordPure({
  record: menuRecord,
  actorUid: 'u_derived',
  actorName: 'Derivado',
  actorRole: 'Nutricionista',
  actorAx02Code: 'AX-02-098',
});
assert.equal(derivedViewerLock.ok, false);
assert.equal(isDerivedClinicalViewerStage7Pure('AX-02-098'), true);
assert.equal(isNutritionProfessionalStage7Pure('Nutricionista', 'AX-02-051'), true);

const nutriApprove = transitionStage7WorkflowPure({
  record: menuRecord,
  nextStatus: 'Aprobado Institucionalmente',
  actorUid: 'u_nutri',
  actorName: 'Lic. Sofía',
  actorRole: 'Nutricionista',
  actorAx02Code: 'AX-02-051',
});
assert.equal(nutriApprove.ok, true);
assert.equal(nutriApprove.record?.nutritionApproved, true);

// 6. Lock immutability & Additive Amendments
const locked = closeAndLockStage7RecordPure({
  record: nutriApprove.record!,
  actorUid: 'u_nutri',
  actorName: 'Lic. Sofía',
  actorRole: 'Nutricionista',
  actorAx02Code: 'AX-02-051',
});
assert.equal(locked.ok, true);
assert.equal(locked.record?.isLocked, true);

const mutateLocked = transitionStage7WorkflowPure({
  record: locked.record!,
  nextStatus: 'Borrador',
  actorUid: 'u_nutri',
  actorName: 'Lic. Sofía',
  actorRole: 'Nutricionista',
});
assert.equal(mutateLocked.ok, false, 'Locked record MUST be immutable to direct state changes');

const amended = appendStage7CorrectionPure({
  record: locked.record!,
  actorUid: 'u_nutri',
  actorName: 'Lic. Sofía',
  actorRole: 'Nutricionista',
  reason: 'Reemplazo estacional de fruta de estación',
  correctionText: 'Se sustituye durazno por pera madura por disponibilidad regional.',
});
assert.equal(amended.ok, true);
assert.equal(amended.record?.corrections.length, 1);
assert.ok((amended.record?.versionNumber || 0) > (locked.record?.versionNumber || 0));

// 7. Batch dry-run preview & Cross-institution isolation & Minimized export
const preview = buildStage7BatchPreviewPure({
  ax07Code: 'AX-07-047',
  actorRole: 'Administrador',
  actorAx02Code: 'AX-02-054',
  rows: [
    {
      rowNumber: 1,
      title: 'Recepción Lácteos Lote A1',
      foodDataSource: 'Remito Oficial',
      payload: {
        supplierName: 'Lácteos Sur',
        ingredientName: 'Yogur Sin TACC',
        lotCode: 'A1',
        receivedQty: '24 L',
        deliveryNoteNumber: 'REM-101',
      },
    },
    {
      rowNumber: 2,
      title: 'Fila inválida sin lote ni remito',
      foodDataSource: '',
      payload: { lotCode: '' },
    },
  ],
});
assert.equal(preview.validRows.length, 1);
assert.equal(preview.invalidRows.length, 1);

const crossTenantCheck = evaluateStage7AccessPure(seedAlpha[0], {
  uid: 'u_beta',
  institutionId: 'inst_dev_beta',
  role: 'Superadmin',
});
assert.equal(crossTenantCheck.allowed, false, 'Cross-institution access must ALWAYS be denied');
assert.equal(
  sanitizeStage7RecordForViewerPure(seedBeta[0], {
    uid: 'u_alpha',
    institutionId: 'inst_dev_alpha',
    role: 'Superadmin',
  }),
  null
);

assert.equal(maskDniFoodPure('41880219'), '•••••219');
const exportRows = buildMinimizedStage7ExportPure([specialRecordAlpha], {
  uid: 'u_cook',
  institutionId: 'inst_dev_alpha',
  role: 'Administrador',
  ax02Code: 'AX-02-054',
});
assert.equal(exportRows.length, 1);
assert.equal(exportRows[0].avisoNoDiagnostico, STAGE7_NON_DIAGNOSTIC_NOTICE);

// 8. Quality analytics & Derived metrics check
const analytics = computeStage7AnalyticsPure(seedAlpha);
assert.equal(analytics.totalRecords, seedAlpha.length);
const haccpMetric = computeStage7DerivedMetricsPure('AX-07-055', {
  haccpStage: 'coccion',
  measuredTempC: 76.8,
});
assert.equal(haccpMetric.severity, 'ok');

console.log('✅ ATHLONIX Stage 7 verification suite passed (100 capabilities, zero paid AI, RBAC, HACCP, merma, consolidation & isolation).');
