import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ATHLONIX_STAGE8_CAPABILITIES,
  ATHLONIX_STAGE8_CATEGORIES,
  STAGE8_BRANCH_FORMAT_MANUALS,
  STAGE8_CLOSING_CHECKLIST_ITEMS,
  STAGE8_GYM_BUDGET_AREAS,
  STAGE8_OPENING_CHECKLIST_ITEMS,
  STAGE8_PLAN_TEMPLATES,
  getStage8AuditSummary,
  getStage8Capability,
} from '../src/data/athlonixStage8Catalog';
import {
  STAGE8_NON_CLINICAL_BOUNDARY_NOTICE,
  analyzeIdleEquipmentPure,
  appendStage8CorrectionPure,
  buildDevSeedStage8Records,
  buildMinimizedStage8ExportPure,
  buildStage8BatchPreviewPure,
  calculateBranchProfitabilityPure,
  calculateBusinessCapacityPure,
  calculateClassQuotaByAreaPure,
  calculateExecutiveDeviationPure,
  calculateInactivityAndChurnRiskPure,
  calculatePlanProrationPure,
  closeAndLockStage8RecordPure,
  compareWeekdayDemandPure,
  computeCohortRetentionMatrixPure,
  computeStage8AnalyticsPure,
  computeStage8DerivedMetricsPure,
  evaluateFreezeAllowancePure,
  evaluateStage8AccessPure,
  isDerivedViewerStage8Pure,
  isGymOpsStaffStage8Pure,
  isLeadershipStage8Pure,
  maskDniGymPure,
  predictSlotCongestionPure,
  sanitizeStage8RecordForViewerPure,
  transitionStage8WorkflowPure,
  validateStage8DraftPure,
  type Stage8Record,
} from '../src/lib/athlonixStage8Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-08 functions
assert.equal(ATHLONIX_STAGE8_CATEGORIES.length, 10, 'Must define exactly 10 Stage 8 categories (8.1..8.10)');
assert.equal(ATHLONIX_STAGE8_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 8 capabilities');
assert.ok(STAGE8_OPENING_CHECKLIST_ITEMS.length >= 5);
assert.ok(STAGE8_CLOSING_CHECKLIST_ITEMS.length >= 5);
assert.ok(STAGE8_BRANCH_FORMAT_MANUALS.length >= 4);
assert.ok(STAGE8_PLAN_TEMPLATES.length >= 4);
assert.ok(STAGE8_GYM_BUDGET_AREAS.length >= 5);

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-08-${String(i).padStart(3, '0')}`;
  const cap = getStage8Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE8_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE8_CATEGORIES) {
  const count = ATHLONIX_STAGE8_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage8AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente, 1, 'AX-08-021 is the single EXISTENTE baseline capability');
assert.equal(audit.parcial, 42);
assert.equal(audit.faltante, 57);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);

// 2. Zero Paid AI Guard across all Stage 8 files
const stage8SourcePaths = [
  path.resolve('src/data/athlonixStage8Catalog.ts'),
  path.resolve('src/lib/athlonixStage8Pure.ts'),
  path.resolve('src/lib/athlonixStage8Service.ts'),
  path.resolve('src/components/modules/shared/Stage8CapabilityWorkbench.tsx'),
];
for (const filePath of stage8SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 8 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}

// 3. Deterministic Calculators (Zero Paid AI)
// 3a. Commercial Capacity (AX-08-006)
const capBiz = calculateBusinessCapacityPure({
  usableM2: 450,
  simultaneousCap: 80,
  weeklyVisitsPerMember: 3,
  activeMembersCurrent: 520,
});
assert.equal(capBiz.m2PerSimultaneousUser, 5.63);
assert.ok(capBiz.maxSustainableActiveMembers > 500);
assert.equal(capBiz.statusLabel, 'CERCANA_AL_TECHO');

// 3b. Historical Slot Congestion Prediction (AX-08-024)
const congMonPeak = predictSlotCongestionPure({
  targetDay: 'Lunes',
  timeWindow: '18:00-21:00',
  historicalAvgUsers: 72,
  roomCapacity: 85,
});
assert.ok(congMonPeak.projectedUsers >= 85);
assert.equal(congMonPeak.riskBand, 'SATURACIÓN');

const congSun = predictSlotCongestionPure({
  targetDay: 'Domingo',
  timeWindow: '10:00-12:00',
  historicalAvgUsers: 40,
  roomCapacity: 80,
});
assert.equal(congSun.riskBand, 'ÓPTIMO');

// 3c. Idle Equipment Detector (AX-08-027)
const eqUsage = analyzeIdleEquipmentPure([
  { id: 'm1', code: 'EQ-01', name: 'Cinta 1', zone: 'Cardio', cyclesToday: 50, status: 'Operativa' },
  { id: 'm2', code: 'EQ-02', name: 'Prensa 45°', zone: 'Fuerza', cyclesToday: 44, status: 'Operativa' },
  { id: 'm3', code: 'EQ-03', name: 'Remo Olvidado', zone: 'Cardio', cyclesToday: 8, status: 'Operativa' },
]);
assert.equal(eqUsage.medianCycles, 44);
assert.equal(eqUsage.idleMachines.length, 1);
assert.equal(eqUsage.idleMachines[0].code, 'EQ-03');

// 3d. Weekday Demand Comparator (AX-08-028)
const weekCmp = compareWeekdayDemandPure({
  mondayVisits: 380,
  tuesdayVisits: 350,
  wednesdayVisits: 320,
  thursdayVisits: 290,
  fridayVisits: 240,
  weekendVisits: 280,
});
assert.equal(weekCmp.peakDayLabel, 'Lunes');
assert.equal(weekCmp.valleyDayLabel, 'Finde (prom/día)');
assert.equal(weekCmp.totalWeeklyVisits, 1860);

// 3e. Class Quota by M2 (AX-08-029)
const quotaRes = calculateClassQuotaByAreaPure({
  roomM2: 80,
  disciplineType: 'Funcional / HIIT (4.5 m²/pax)',
  instructorBufferM2: 8,
});
assert.equal(quotaRes.netUsableM2, 72);
assert.equal(quotaRes.recommendedMaxQuota, 16);
assert.equal(quotaRes.comfortQuota, 13);

// 3f. Plan Proration & Freeze Policy (AX-08-058 / 059)
const proUpgrade = calculatePlanProrationPure({
  currentPlanFeeARS: 30000,
  newPlanFeeARS: 45000,
  daysRemainingInCycle: 10,
});
assert.equal(proUpgrade.movementType, 'UPGRADE_A_COBRAR');
assert.equal(proUpgrade.proratedAdjustmentARS, 5000);

const freezeOk = evaluateFreezeAllowancePure({
  requestedDays: 14,
  minFreezeDays: 7,
  maxFreezeDaysYear: 30,
  usedFreezeDaysYear: 10,
  freezeAdminFeeARS: 3500,
});
assert.equal(freezeOk.approved, true);
assert.equal(freezeOk.remainingFreezeDaysAfter, 6);

const freezeOver = evaluateFreezeAllowancePure({
  requestedDays: 25,
  minFreezeDays: 7,
  maxFreezeDaysYear: 30,
  usedFreezeDaysYear: 10,
  freezeAdminFeeARS: 3500,
});
assert.equal(freezeOver.approved, false);

// 3g. Branch Space Profitability (AX-08-062)
const branchProfit = calculateBranchProfitabilityPure({
  revenueARS: 4200000,
  directCostARS: 1750000,
  spaceM2: 140,
});
assert.equal(branchProfit.netMarginARS, 2450000);
assert.equal(branchProfit.marginPct, 58.3);
assert.equal(branchProfit.netPerM2ARS, 17500);

// 3h. Inactivity, Churn Risk & Cohorts (AX-08-081 / 082 / 088 / 089)
const churnCrit = calculateInactivityAndChurnRiskPure({
  daysSinceLastVisit: 22,
  inactivityRuleDays: 10,
  baselineMonthlyVisits: 16,
  recentMonthlyVisits: 4,
  daysLatePayment: 12,
});
assert.equal(churnCrit.inactiveAlert, true);
assert.equal(churnCrit.riskTier, 'CRÍTICO');
assert.equal(churnCrit.riskScore, 100);

const cohorts = computeCohortRetentionMatrixPure([
  { cohortMonth: '2026-09', initialMembersCount: 100, retainedM1: 86, retainedM3: 72, retainedM6: 60 },
  { cohortMonth: '2026-10', initialMembersCount: 80, retainedM1: 68, retainedM3: 56, retainedM6: 0 },
]);
assert.equal(cohorts.avgM1Pct, 86);
assert.equal(cohorts.avgM3Pct, 71);

// 3i. Executive Deviation (AX-08-099)
const devRes = calculateExecutiveDeviationPure({
  plannedValue: 1000000,
  actualValue: 820000,
  higherIsBetter: true,
});
assert.equal(devRes.status, 'DESVÍO_CRÍTICO');
assert.equal(devRes.deviationPct, -18);

// 4. Multi-Institution & Multi-Role RBAC Tests
const seedApex = buildDevSeedStage8Records('inst_dev_apex_gym');
const seedClub = buildDevSeedStage8Records('inst_dev_club_beta');
assert.ok(seedApex.length >= 8);
assert.ok(seedClub.length >= 8);

// 4a. Executive / Finance record private to Ownership & Admin (AX-08-097)
const execRecord = seedApex.find((r) => r.ax08Code === 'AX-08-097')!;
assert.ok(execRecord);
assert.equal(isLeadershipStage8Pure('Dueño de Gimnasio'), true);
assert.equal(isGymOpsStaffStage8Pure('Profesor'), true);
assert.equal(isDerivedViewerStage8Pure('AX-02-098'), true);

const ownerAccess = evaluateStage8AccessPure(execRecord, {
  uid: 'u_owner_apex',
  institutionId: 'inst_dev_apex_gym',
  role: 'Dueño de Gimnasio',
});
assert.equal(ownerAccess.allowed, true);
assert.equal(ownerAccess.readOnly, false);

const coachAccessExec = evaluateStage8AccessPure(execRecord, {
  uid: 'u_prof_apex',
  institutionId: 'inst_dev_apex_gym',
  role: 'Profesor',
});
assert.equal(coachAccessExec.allowed, false, 'Profesor MUST NOT read private executive finances AX-08-097');

// 4b. Cross-institution strict isolation even for Superadmin / Dueño
const crossInstAccess = evaluateStage8AccessPure(execRecord, {
  uid: 'u_owner_beta',
  institutionId: 'inst_dev_club_beta',
  role: 'Dueño de Gimnasio',
});
assert.equal(crossInstAccess.allowed, false, 'Cross-institution access MUST be denied');
assert.equal(
  sanitizeStage8RecordForViewerPure(seedClub[0], {
    uid: 'u_owner_apex',
    institutionId: 'inst_dev_apex_gym',
    role: 'Superadmin',
  }),
  null
);

// 4c. HR Evaluation private isolation (AX-08-072) & Derived AX-02-098 read-only
const cap072 = getStage8Capability('AX-08-072')!;
const hrRecord: Stage8Record = {
  ...seedApex[0],
  id: 'rec_hr_072_apex',
  ax08Code: 'AX-08-072',
  categoryId: '8.8',
  privacyTier: 'staff_hr_private',
  protectionLevel: 'strict_hr_staff',
  createdByUid: 'u_owner_apex',
  payload: {
    staffEvaluated: 'Recepcionista Juan Pérez',
    coachingFeedback: 'Excelente trato y resolución en picos',
  },
};
assert.equal(
  evaluateStage8AccessPure(hrRecord, {
    uid: 'u_other_prof',
    institutionId: 'inst_dev_apex_gym',
    role: 'Profesor',
  }).allowed,
  false
);
assert.equal(
  evaluateStage8AccessPure(hrRecord, {
    uid: 'u_owner_apex',
    institutionId: 'inst_dev_apex_gym',
    role: 'Dueño de Gimnasio',
  }).allowed,
  true
);

// Derived AX-02-098 cannot write anything
const derivedDraft = validateStage8DraftPure({
  cap: cap072,
  payload: { staffEvaluated: 'Juan', shiftEvaluated: 'Mañana', responseScore: 9 },
  actorRole: 'Dueño de Gimnasio',
  actorAx02Code: 'AX-02-098',
});
assert.equal(derivedDraft.ok, false);

// 4d. Minor guardian consent, unsafe data: URL and forbidden clinical text
const cap053 = getStage8Capability('AX-08-053')!;
const minorBlocked = validateStage8DraftPure({
  cap: cap053,
  payload: {
    evaluationFocus: 'Composición corporal básica',
    evaluatorProf: 'Prof. Martín',
    disclaimerAccepted: true,
  },
  actorRole: 'Profesor',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: false,
});
assert.equal(minorBlocked.ok, false, 'Minor evaluation MUST require guardianConsentVerified');

const unsafeUrlBlocked = validateStage8DraftPure({
  cap: getStage8Capability('AX-08-035')!,
  payload: {
    lockerRoomArea: 'Vestuario Damas',
    cleanlinessRating: 5,
    supervisorName: 'Sofía Paz',
  },
  actorRole: 'Profesor',
  photoReferenceUrl: 'data:image/png;base64,iVBORw0KGgo=',
});
assert.equal(unsafeUrlBlocked.ok, false, 'Must reject data: URLs in operational photo proof');

const clinicalBlocked = validateStage8DraftPure({
  cap: getStage8Capability('AX-08-053')!,
  payload: {
    evaluationFocus: 'Diagnóstico médico de lesión y prescripción médica automática',
    evaluatorProf: 'Prof. Martín',
    disclaimerAccepted: true,
  },
  actorRole: 'Profesor',
});
assert.equal(clinicalBlocked.ok, false, 'Must block automatic medical diagnosis / prescription language');

// 5. Workflow transition, Lock immutability & Additive Amendments
const closingCap = getStage8Capability('AX-08-100')!;
assert.equal(closingCap.lockable, true);
const closeRec: Stage8Record = {
  ...seedApex[0],
  id: 'rec_close_100',
  ax08Code: 'AX-08-100',
  categoryId: '8.10',
  status: 'Borrador de Cierre',
  privacyTier: 'owner_executive_private',
  protectionLevel: 'strict_executive_finance',
  payload: {
    closingPeriod: '2026-12',
    totalNetRevenueARS: 12500000,
    totalOperatingCostARS: 8100000,
    executiveSignoffNotes: 'Cierre mensual auditado sin desvíos.',
  },
};

// Staff cannot close/lock executive AX-08-100
const profLock = closeAndLockStage8RecordPure({
  record: closeRec,
  actorUid: 'u_prof_apex',
  actorName: 'Prof. Carlos',
  actorRole: 'Profesor',
});
assert.equal(profLock.ok, false);

// Dueño de Gimnasio transitions & locks AX-08-100
const ownerTransition = transitionStage8WorkflowPure({
  record: closeRec,
  nextStatus: 'Auditado',
  actorUid: 'u_owner_apex',
  actorName: 'Martín Echeverría',
  actorRole: 'Dueño de Gimnasio',
});
assert.equal(ownerTransition.ok, true);

const ownerLock = closeAndLockStage8RecordPure({
  record: ownerTransition.record!,
  actorUid: 'u_owner_apex',
  actorName: 'Martín Echeverría',
  actorRole: 'Dueño de Gimnasio',
});
assert.equal(ownerLock.ok, true);
assert.equal(ownerLock.record?.isLocked, true);

// Locked record blocks direct transitions
const mutateLocked = transitionStage8WorkflowPure({
  record: ownerLock.record!,
  nextStatus: 'Borrador',
  actorUid: 'u_owner_apex',
  actorName: 'Martín Echeverría',
  actorRole: 'Dueño de Gimnasio',
});
assert.equal(mutateLocked.ok, false);

// Additive amendment succeeds and bumps version
const amended = appendStage8CorrectionPure({
  record: ownerLock.record!,
  actorUid: 'u_owner_apex',
  actorName: 'Martín Echeverría',
  actorRole: 'Dueño de Gimnasio',
  reason: 'Ajuste de nota de crédito proveedor climatización',
  correctionText: 'Se incorpora nota de crédito ARS$ 45.000 aplicada sobre factura energética de diciembre.',
});
assert.equal(amended.ok, true);
assert.equal(amended.record?.corrections.length, 1);
assert.equal(amended.record?.versionNumber, 2);

// 6. Batch Dry-Run Preview, Derived Metrics, Analytics & Minimized Export
const batchPreview = buildStage8BatchPreviewPure({
  ax08Code: 'AX-08-011',
  actorRole: 'Profesor',
  rows: [
    {
      rowNumber: 1,
      title: 'Apertura Mañana Sucursal Palermo',
      sedeName: 'Sucursal Palermo',
      disciplineOrService: 'Operación Sala',
      responsibleName: 'Sofía Paz',
      payload: { shiftName: 'Turno Mañana (06:30)', itemsVerifiedCount: 6, emergencyKitOk: true },
    },
    {
      rowNumber: 2,
      title: 'Fila inválida sin botiquín ni turno',
      sedeName: 'Sucursal Palermo',
      disciplineOrService: 'Operación Sala',
      responsibleName: 'Sofía Paz',
      payload: { shiftName: '', itemsVerifiedCount: 2, emergencyKitOk: false },
    },
  ],
});
assert.equal(batchPreview.validRows.length, 1);
assert.equal(batchPreview.invalidRows.length, 1);

assert.equal(maskDniGymPure('38451209'), '•••••209');
const exportRows = buildMinimizedStage8ExportPure(seedApex, {
  uid: 'u_owner_apex',
  institutionId: 'inst_dev_apex_gym',
  role: 'Dueño de Gimnasio',
});
assert.equal(exportRows.length, seedApex.length);
assert.equal(exportRows[0].avisoAlcanceNoClinico, STAGE8_NON_CLINICAL_BOUNDARY_NOTICE);

const analytics = computeStage8AnalyticsPure(seedApex);
assert.equal(analytics.totalRecords, seedApex.length);
const derivedChurn = computeStage8DerivedMetricsPure('AX-08-088', {
  daysSinceLastVisit: 20,
  inactivityDaysThreshold: 10,
  baselineMonthlyVisits: 12,
  recentMonthlyVisits: 4,
  daysLatePayment: 12,
});
assert.equal(derivedChurn.severity, 'alert');

console.log('✅ ATHLONIX Stage 8 verification suite passed (100 capabilities, zero paid AI, deterministic engines, 2 roles x 2 institutions RBAC & isolation).');
