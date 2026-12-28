import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ATHLONIX_STAGE6_CAPABILITIES,
  ATHLONIX_STAGE6_CATEGORIES,
  STAGE6_CONSENT_TEMPLATES,
  STAGE6_EDUCATION_LIBRARY,
  STAGE6_FOOD_SUBSTITUTIONS,
  STAGE6_HYDRATION_GUIDELINES,
  STAGE6_MEAL_TEMPLATES,
  STAGE6_STANDARD_FOOD_SOURCES,
  getStage6AuditSummary,
  getStage6Capability,
} from '../src/data/athlonixStage6Catalog';
import {
  STAGE6_NON_DIAGNOSTIC_NOTICE,
  STAGE6_SOURCE_ESTIMATION_NOTICE,
  appendNutritionCorrectionPure,
  buildDevSeedStage6Records,
  buildMinimizedNutritionExportPure,
  buildStage6BatchPreviewPure,
  closeAndLockStage6NotePure,
  computeStage6AnalyticsPure,
  computeStage6DerivedMetricsPure,
  evaluateStage6AccessPure,
  isDerivedClinicalViewerStage6Pure,
  isKitchenFoodOpsRolePure,
  isNutritionClinicalAuthorStage6Pure,
  maskDniNutritionPure,
  sanitizeStage6RecordForViewerPure,
  transitionStage6WorkflowPure,
  validateStage6DraftPure,
  type Stage6Record,
} from '../src/lib/athlonixStage6Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-06 functions
assert.equal(ATHLONIX_STAGE6_CATEGORIES.length, 10, 'Must define exactly 10 Stage 6 categories (6.1..6.10)');
assert.equal(ATHLONIX_STAGE6_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 6 capabilities');
assert.equal(STAGE6_MEAL_TEMPLATES.length, 4, 'Must define 4 structured meal templates');
assert.equal(STAGE6_FOOD_SUBSTITUTIONS.length, 5, 'Must define 5 approved food substitutions with sources');
assert.equal(STAGE6_HYDRATION_GUIDELINES.length, 4, 'Must define 4 WBGT hydration climate guidelines');
assert.equal(STAGE6_EDUCATION_LIBRARY.length, 4, 'Must define 4 food education library resources');
assert.equal(STAGE6_CONSENT_TEMPLATES.length, 2, 'Must define 2 consent templates');

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-06-${String(i).padStart(3, '0')}`;
  const cap = getStage6Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE6_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE6_CATEGORIES) {
  const count = ATHLONIX_STAGE6_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.name}) must contain exactly 10 capabilities`);
}

const audit = getStage6AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);

// 2. Zero Paid AI Guard across all Stage 6 files
const stage6SourcePaths = [
  path.resolve('src/data/athlonixStage6Catalog.ts'),
  path.resolve('src/lib/athlonixStage6Pure.ts'),
  path.resolve('src/lib/athlonixStage6Service.ts'),
  path.resolve('src/components/modules/shared/Stage6CapabilityWorkbench.tsx'),
];
for (const filePath of stage6SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 6 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}

// 3. All 12 Deterministic Calculators
// 3a. energy_macro_estimate (AX-06-021)
const macroCalc = computeStage6DerivedMetricsPure('AX-06-021', {
  weightKg: 70,
  heightCm: 178,
  ageYears: 22,
  sex: 'M',
  activityFactor: 1.75,
  nutritionGoal: 'Rendimiento / Mantenimiento',
});
assert.ok(Number(macroCalc.values.targetKcal) > 2000);
assert.ok(Number(macroCalc.values.proteinPerKg) > 1.2);
assert.ok(macroCalc.sourceAndEstimationNotice?.includes('estimaciones orientativas'));
assert.equal(macroCalc.nonDiagnosticNotice, STAGE6_NON_DIAGNOSTIC_NOTICE);

// 3b. anthropometry_summary (AX-06-014 with ISAK 6 skinfolds + AX-06-011 weight/height only)
const isakCalc = computeStage6DerivedMetricsPure('AX-06-014', {
  sex: 'M',
  weightKg: 74.8,
  heightCm: 179,
  tricepsMm: 6.2,
  subscapMm: 7.4,
  supraMm: 6.1,
  abdomMm: 8.9,
  thighMm: 9.2,
  calfMm: 5.4,
});
assert.ok(Number(isakCalc.values.sum6Mm) > 40);
assert.ok(Number(isakCalc.values.bodyFatPctRef) > 5);
assert.ok(isakCalc.summaryLabel.includes('Σ6 Pliegues'));

const weightHeightCalc = computeStage6DerivedMetricsPure('AX-06-011', {
  weightKg: 68,
  heightCm: 170,
  waistCm: 74,
});
assert.equal(Number(weightHeightCalc.values.bmiRef), 23.5);
assert.equal(Number(weightHeightCalc.values.waistToHeightRatio), 0.44);

// 3c. anthropometry_delta (AX-06-018)
const anthroDelta = computeStage6DerivedMetricsPure('AX-06-018', {
  baselineWeightKg: 75,
  currentWeightKg: 70,
  baselineSum6Mm: 60,
  currentSum6Mm: 48,
});
assert.equal(anthroDelta.values.deltaWeightKg, -5);
assert.equal(anthroDelta.values.deltaSumMm, -12);
assert.equal(anthroDelta.severity, 'warning');

// 3d. hydric_sweat_balance (AX-06-041)
const sweatCalc = computeStage6DerivedMetricsPure('AX-06-041', {
  preWeightKg: 75,
  postWeightKg: 73.2,
  fluidIntakeL: 0.7,
  durationMin: 90,
});
assert.equal(sweatCalc.values.bodyMassLossKg, 1.8);
assert.equal(sweatCalc.values.dehydrationPct, 2.4);
assert.equal(sweatCalc.severity, 'alert');

// 3e. hydric_replacement_plan (AX-06-042)
const replCalc = computeStage6DerivedMetricsPure('AX-06-042', {
  netLossLiters: 1.4,
  targetWindowHours: 4,
  climateIntensity: 'Calor extremo',
});
assert.equal(replCalc.values.targetReplacementL, 2.1);
assert.equal(replCalc.values.naPerLiterMg, 750);
assert.equal(replCalc.severity, 'alert');

// 3f. gi_tolerance_index (AX-06-044)
const giAlert = computeStage6DerivedMetricsPure('AX-06-044', {
  giDiscomfortScore: 8,
  choConcentrationPct: 10,
});
assert.equal(giAlert.severity, 'alert');
assert.equal(giAlert.values.tolerancePct, 20);

// 3g. adherence_period_delta (AX-06-052)
const adhCalc = computeStage6DerivedMetricsPure('AX-06-052', {
  prevPeriodAdherencePct: 80,
  currentPeriodAdherencePct: 60,
});
assert.equal(adhCalc.values.deltaAdherencePct, -20);
assert.equal(adhCalc.severity, 'warning');

// 3h. energy_availability_screening (AX-06-048)
const leaAlert = computeStage6DerivedMetricsPure('AX-06-048', {
  skippedMealsPerWeek: 5,
  fatigueScore1to10: 8,
  unintendedWeightDrop: true,
  frequentIllnessOrCycleChange: false,
});
assert.equal(leaAlert.values.riskPoints, 6);
assert.equal(leaAlert.values.interconsultRecommended, true);
assert.equal(leaAlert.severity, 'alert');

// 3i. menu_allergen_coverage (AX-06-086)
const allergenGap = computeStage6DerivedMetricsPure('AX-06-086', {
  totalAthletesCount: 25,
  allergiesDeclaredCount: 4,
  adaptedMenusCount: 3,
  declaredAllergensInRecipe: 'Sin TACC, Sin maní',
});
assert.equal(allergenGap.values.coveragePct, 75);
assert.equal(allergenGap.severity, 'alert');

// 3j. sessions_utilization (AX-06-095)
const sessionsCalc = computeStage6DerivedMetricsPure('AX-06-095', {
  authorizedConsults: 8,
  usedConsults: 7,
});
assert.equal(sessionsCalc.values.remainingConsults, 1);
assert.equal(sessionsCalc.values.utilizationPct, 88);
assert.equal(sessionsCalc.severity, 'warning');

// 3k. service_continuity_rate (AX-06-094)
const contCalc = computeStage6DerivedMetricsPure('AX-06-094', {
  scheduledConsultsCount: 20,
  completedConsultsCount: 15,
  noShowCount: 4,
});
assert.equal(contCalc.values.continuityPct, 75);
assert.equal(contCalc.values.noShowRatePct, 20);
assert.equal(contCalc.severity, 'alert');

// 3l. retention_deadline (AX-06-100)
const retCalc = computeStage6DerivedMetricsPure('AX-06-100', {
  retentionYears: 10,
  autoExtendForMinors: true,
});
assert.ok(String(retCalc.summaryLabel).includes('Retención mínima 10 años'));
assert.equal(retCalc.values.retentionYears, 10);

// 4. RBAC, Multi-Institution Isolation, Treating-Clinician Scoping & Kitchen Ops Redaction
assert.equal(isNutritionClinicalAuthorStage6Pure('Nutricionista'), true);
assert.equal(isNutritionClinicalAuthorStage6Pure('Preparador Físico'), false);
assert.equal(isNutritionClinicalAuthorStage6Pure('Director Técnico (DT)'), false);
// Non-clinical AX-02 roles (e.g. masajista AX-02-047 or chef AX-02-054) must NEVER hold clinical author rights
assert.equal(isNutritionClinicalAuthorStage6Pure('Nutricionista', 'AX-02-047'), false);
assert.equal(isNutritionClinicalAuthorStage6Pure('Nutricionista', 'AX-02-054'), false);
assert.equal(isDerivedClinicalViewerStage6Pure('AX-02-098'), true);
assert.equal(isKitchenFoodOpsRolePure('Usuario general', 'AX-02-054'), true);

const devClubSeeds = buildDevSeedStage6Records('DEV_inst_1');
const devGymSeeds = buildDevSeedStage6Records('DEV_inst_2');
assert.ok(devClubSeeds.length >= 5);
assert.ok(devGymSeeds.length >= 5);
assert.ok(devClubSeeds.every((r) => r.institutionId === 'DEV_inst_1'));
assert.ok(devGymSeeds.every((r) => r.institutionId === 'DEV_inst_2'));

// Multi-institution isolation: DEV_inst_2 nutritionist cannot read DEV_inst_1 record
const cap001 = getStage6Capability('AX-06-001')!;
const privateRec001: Stage6Record = {
  ...devClubSeeds[0],
  id: 'rec_001_priv',
  ax06Code: 'AX-06-001',
  categoryId: '6.1',
  privacyTier: cap001.privacyTier,
  protectionLevel: cap001.protectionLevel,
  treatingClinicianUid: 'nutri_alpha',
  authorizedClinicianUids: ['nutri_alpha'],
  clinicalPrivateNotes: 'Antecedente personal reservado en consulta.',
  payload: {
    dailyMealsCount: 4,
    foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[0],
  },
};

const crossInstDecision = evaluateStage6AccessPure(
  privateRec001,
  { uid: 'nutri_alpha', institutionId: 'DEV_inst_2', role: 'Nutricionista' },
  cap001
);
assert.equal(crossInstDecision.allowed, false, 'Cross-institution access must be blocked');

// Treating-clinician scoping on nutrition_clinical_private
const nonAssignedNutri = evaluateStage6AccessPure(
  privateRec001,
  { uid: 'nutri_beta', institutionId: 'DEV_inst_1', role: 'Nutricionista' },
  cap001
);
assert.equal(nonAssignedNutri.allowed, false, 'Unassigned clinician cannot access treating-scoped record');

const assignedNutri = evaluateStage6AccessPure(
  privateRec001,
  { uid: 'nutri_alpha', institutionId: 'DEV_inst_1', role: 'Nutricionista' },
  cap001
);
assert.equal(assignedNutri.allowed, true);
assert.equal(assignedNutri.readOnly, false);

// Explicit non-clinical AX-02-054 (chef/comedor) blocked from private clinical records
const chefOnPrivate = evaluateStage6AccessPure(
  privateRec001,
  { uid: 'chef_1', institutionId: 'DEV_inst_1', role: 'Usuario general', ax02Code: 'AX-02-054' },
  cap001
);
assert.equal(chefOnPrivate.allowed, false);

// Derived AX-02-098 gets read-only access with clinical private notes redacted
const derivedView = sanitizeStage6RecordForViewerPure(privateRec001, {
  uid: 'coord_derived',
  institutionId: 'DEV_inst_1',
  role: 'Nutricionista',
  ax02Code: 'AX-02-098',
});
assert.ok(derivedView);
assert.equal(derivedView.clinicalPrivateNotes, undefined, 'AX-02-098 must see private notes stripped');

// Kitchen ops role (AX-02-054) viewing operational allergy alert (AX-06-004) sees allergens + source, NEVER private clinical notes
const allergySeed = devClubSeeds.find((r) => r.ax06Code === 'AX-06-004')!;
const sanitizedKitchenAllergy = sanitizeStage6RecordForViewerPure(allergySeed, {
  uid: 'chef_1',
  institutionId: 'DEV_inst_1',
  role: 'Usuario general',
  ax02Code: 'AX-02-054',
});
assert.ok(sanitizedKitchenAllergy);
assert.equal(sanitizedKitchenAllergy.clinicalPrivateNotes, undefined, 'Kitchen ops must NEVER see clinicalPrivateNotes');
assert.ok(
  String(sanitizedKitchenAllergy.payload.allergiesDeclared).includes('Sin TACC'),
  'Kitchen ops must still see declared allergen alert'
);

// 5. Validation Guards: Non-Diagnostic Guard, Mandatory Food Source, Unsafe URL & Minor Guardian Check
const cap021 = getStage6Capability('AX-06-021')!;
const missingSourceCheck = validateStage6DraftPure(
  {
    ax06Code: 'AX-06-021',
    institutionId: 'DEV_inst_1',
    payload: {
      weightKg: 70,
      heightCm: 175,
      ageYears: 20,
      sex: 'M',
      activityFactor: 1.75,
      nutritionGoal: 'Rendimiento / Mantenimiento',
    },
  },
  cap021
);
assert.equal(missingSourceCheck.valid, false, 'Plans requiring source notice must reject empty foodDataSource');

const forbiddenDiagCheck = validateStage6DraftPure(
  {
    ax06Code: 'AX-06-021',
    institutionId: 'DEV_inst_1',
    foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[0],
    payload: {
      weightKg: 70,
      heightCm: 175,
      ageYears: 20,
      sex: 'M',
      activityFactor: 1.75,
      nutritionGoal: 'Rendimiento / Mantenimiento',
      foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[0],
      planNotes: 'Indico dieta terapéutica automática y diagnostico medico definitivo.',
    },
  },
  cap021
);
assert.equal(forbiddenDiagCheck.valid, false, 'Must reject automatic diagnosis or automated therapeutic diet');

const unsafeUrlCheck = validateStage6DraftPure(
  {
    ax06Code: 'AX-06-021',
    institutionId: 'DEV_inst_1',
    foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[0],
    attachments: [{ label: 'Adjunto malicioso', url: 'javascript:alert(1)' }],
    payload: {
      weightKg: 70,
      heightCm: 175,
      ageYears: 20,
      sex: 'M',
      activityFactor: 1.75,
      nutritionGoal: 'Rendimiento / Mantenimiento',
      foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[0],
    },
  },
  cap021
);
assert.equal(unsafeUrlCheck.valid, false, 'Must reject javascript: attachment URLs');

const cap010 = getStage6Capability('AX-06-010')!;
const minorBlocked = validateStage6DraftPure(
  {
    ax06Code: 'AX-06-010',
    institutionId: 'DEV_inst_1',
    isMinor: true,
    guardianConsentVerified: false,
    coordinatorApproved: true,
    payload: {
      consentTemplateId: cap010.fields[0].options?.[0] || 'Consentimiento',
      signedDateISO: '2026-12-10',
      guardianConsentVerified: false,
      coordinatorApproved: true,
    },
  },
  cap010
);
assert.equal(minorBlocked.valid, false, 'Minor coordinator approval without verified guardian consent must fail');

// 6. Closed-Note Locking & Additive Corrections (AX-06-097)
const unlockableRec: Stage6Record = {
  ...devClubSeeds.find((r) => r.ax06Code === 'AX-06-014')!,
  isLocked: false,
  status: 'Registrada',
};

const lockAttemptNonClinical = closeAndLockStage6NotePure(unlockableRec, {
  uid: 'pf_1',
  name: 'Prof. PF',
  role: 'Preparador Físico',
});
assert.equal(lockAttemptNonClinical.ok, false, 'Non-clinical role cannot lock nutrition history');

const lockAttemptOk = closeAndLockStage6NotePure(unlockableRec, {
  uid: 'nutri_1',
  name: 'Lic. Sofía Pereyra',
  role: 'Nutricionista',
});
assert.equal(lockAttemptOk.ok, true);
assert.equal(lockAttemptOk.updated?.isLocked, true);

const editAfterLock = validateStage6DraftPure(
  {
    ax06Code: unlockableRec.ax06Code,
    institutionId: unlockableRec.institutionId,
    payload: unlockableRec.payload,
  },
  getStage6Capability(unlockableRec.ax06Code),
  lockAttemptOk.updated
);
assert.equal(editAfterLock.valid, false, 'Direct overwrite of locked nutrition note must be rejected');

const transitionAfterLock = transitionStage6WorkflowPure(
  lockAttemptOk.updated!,
  'Validada por Nutricionista',
  { uid: 'nutri_1', name: 'Lic. Sofía Pereyra', role: 'Nutricionista' }
);
assert.equal(transitionAfterLock.ok, false, 'Workflow transition after lock must be blocked');

const amendmentRes = appendNutritionCorrectionPure(
  lockAttemptOk.updated!,
  { uid: 'nutri_1', name: 'Lic. Sofía Pereyra', role: 'Nutricionista' },
  'Rectificación de pliegue pantorrilla',
  'Calibración verificada del plicómetro: valor pantorrilla confirmado en 5.5 mm.'
);
assert.equal(amendmentRes.ok, true);
assert.equal(amendmentRes.updated?.corrections.length, 1);
assert.equal(amendmentRes.updated?.versionNumber, 2);

// 7. Data-Minimized Export, Batch Preview Idempotency & KPIs
assert.equal(maskDniNutritionPure('41880219'), '****0219');
const minExport = buildMinimizedNutritionExportPure(devClubSeeds, {
  uid: 'nutri_1',
  institutionId: 'DEV_inst_1',
  role: 'Nutricionista',
});
assert.equal(minExport.length, devClubSeeds.length);
assert.ok(minExport.every((row) => !row.dniEnmascarado.includes('4188') && !row.deportistaIniciales.includes('Valenzuela')));
assert.ok(minExport.every((row) => row.avisoNoDiagnostico === STAGE6_NON_DIAGNOSTIC_NOTICE));

const batchRows = [
  {
    ax06Code: 'AX-06-004',
    athleteName: 'DEV_Santino Vera',
    sedeName: 'DEV_Sede Central',
    isMinor: true,
    guardianConsentVerified: true,
    foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[2],
    validatedByName: 'Lic. Sofía Pereyra',
    payload: {
      allergiesDeclared: 'Sin lactosa',
      allergySeverity: 'Leve / Intolerancia',
      foodDataSource: STAGE6_STANDARD_FOOD_SOURCES[2],
      validatedByName: 'Lic. Sofía Pereyra',
      visibleToKitchenOps: true,
    },
  },
];
const preview1 = buildStage6BatchPreviewPure(batchRows, 'DEV_inst_1', devClubSeeds);
const preview2 = buildStage6BatchPreviewPure(batchRows, 'DEV_inst_1', devClubSeeds);
assert.equal(preview1.validRows, 1);
assert.equal(preview1.rows[0].idempotencyKey, preview2.rows[0].idempotencyKey, 'Identical rows must yield identical idempotencyKey');

const fakeExistingFromBatch: Stage6Record = {
  ...devClubSeeds[0],
  idempotencyKey: preview1.rows[0].idempotencyKey,
};
const previewDup = buildStage6BatchPreviewPure(batchRows, 'DEV_inst_1', [...devClubSeeds, fakeExistingFromBatch]);
assert.equal(previewDup.duplicateRows, 1, 'Existing idempotencyKey must be flagged as duplicate');
assert.equal(previewDup.validRows, 0);

const kpis = computeStage6AnalyticsPure(devClubSeeds);
assert.equal(kpis.totalRecords, devClubSeeds.length);
assert.ok(kpis.allergyRecordsCount >= 1);
assert.equal(STAGE6_SOURCE_ESTIMATION_NOTICE.length > 20, true);

console.log(
  `[Stage 6 Tests PASS] ${ATHLONIX_STAGE6_CAPABILITIES.length} AX-06 capabilities, zero paid AI, 12 deterministic calculators, RBAC + kitchen allergen redaction, minor guardian gate, closed-note immutability & idempotent batch verified.`
);
