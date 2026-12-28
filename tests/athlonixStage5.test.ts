import assert from 'node:assert/strict';
import {
  ATHLONIX_STAGE5_CAPABILITIES,
  ATHLONIX_STAGE5_CATEGORIES,
  STAGE5_BODY_MAP_ZONES,
  STAGE5_CONSENT_TEMPLATES,
  STAGE5_FUNCTIONAL_SCALES,
  STAGE5_REGION_ROUTES,
  STAGE5_VALIDATED_EXERCISES,
  getStage5AuditSummary,
  getStage5Capability,
} from '../src/data/athlonixStage5Catalog';
import {
  appendClinicalCorrectionPure,
  buildDevSeedStage5Records,
  buildMinimizedClinicalExportPure,
  buildStage5BatchPreviewPure,
  closeAndLockStage5NotePure,
  computeStage5AnalyticsPure,
  computeStage5DerivedMetricsPure,
  evaluateStage5AccessPure,
  isDerivedClinicalViewerStage5Pure,
  isKineClinicalAuthorStage5Pure,
  maskDniPure,
  sanitizeStage5RecordForViewerPure,
  transitionStage5WorkflowPure,
  validateStage5DraftPure,
  type Stage5Record,
} from '../src/lib/athlonixStage5Pure';

// 1. Exact 10 categories x 10 capabilities = 100 unique AX-05 functions
assert.equal(ATHLONIX_STAGE5_CATEGORIES.length, 10, 'Must define exactly 10 Stage 5 categories');
assert.equal(ATHLONIX_STAGE5_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 5 capabilities');
assert.equal(STAGE5_REGION_ROUTES.length, 10, 'Must define all 10 anatomical rehab routes (AX-05-041..050)');
assert.equal(STAGE5_BODY_MAP_ZONES.length, 14, 'Must define 14 interactive body map zones (AX-05-003)');
assert.equal(STAGE5_VALIDATED_EXERCISES.length, 8, 'Must define 8 curated therapeutic exercises (AX-05-023)');
assert.equal(STAGE5_FUNCTIONAL_SCALES.length, 6, 'Must define 6 validated functional scales (AX-05-019)');
assert.equal(STAGE5_CONSENT_TEMPLATES.length, 3, 'Must define 3 consent templates (AX-05-008/098)');

const seen = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-05-${String(i).padStart(3, '0')}`;
  const cap = getStage5Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE5_CAPABILITIES`);
  assert.equal(cap.code, code);
  assert.equal(cap.number, i);
  assert.ok(!seen.has(code), `Duplicate AX-05 code: ${code}`);
  seen.add(code);
  assert.ok(cap.title.length >= 4, `${code} must have a title`);
  assert.ok(cap.hostModuleId.length >= 3, `${code} must bind to an existing host module`);
  assert.ok(cap.auditEvidence.trim().length >= 8, `${code} must include technical audit evidence`);
  assert.ok(cap.fields.length >= 1, `${code} must define structured fields`);
  assert.ok(cap.workflowStates.length >= 2, `${code} must define workflow states`);
}

for (const cat of ATHLONIX_STAGE5_CATEGORIES) {
  const count = ATHLONIX_STAGE5_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} must have exactly 10 capabilities`);
}

const audit = getStage5AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);

// 2. Deterministic Calculators (Zero Paid AI)
// 2a. Pain Scale Delta (AX-05-005)
const painCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-005')!, {
  painRest: 2,
  painLoad: 7,
  painMax24h: 8,
});
assert.ok(painCalc && painCalc.raw.delta === 5 && painCalc.severity === 'alert');

// 2b. ROM Deficit (AX-05-011)
const romCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-011')!, {
  jointMotion: 'Flexión rodilla',
  affectedDeg: 112,
  contralateralDeg: 140,
});
assert.ok(romCalc && romCalc.raw.ratioPct === 80 && romCalc.raw.deficitDeg === 28 && romCalc.severity === 'warning');

// 2c. MMT Strength Symmetry (AX-05-012)
const mmtCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-012')!, {
  muscleGroup: 'Cuádriceps',
  affectedForce: 27,
  healthyForce: 30,
});
assert.ok(mmtCalc && mmtCalc.raw.lsiPct === 90 && mmtCalc.severity === 'ok');

// 2d. Dynamic Balance Composite Score (AX-05-014)
const balCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-014')!, {
  affectedSec: 88,
  contralateralSec: 94,
  errorCount: 1,
});
assert.ok(balCalc && balCalc.raw.symPct === 93.6 && balCalc.severity === 'ok');

// 2e. Hop LSI Protocol (AX-05-017)
const hopCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-017')!, {
  hopProtocol: 'Single Hop',
  affectedHop: 150,
  contralateralHop: 190,
});
assert.ok(hopCalc && hopCalc.raw.lsiPct === 78.9 && hopCalc.severity === 'alert');

// 2f. Functional Scale Inverse vs Positive (AX-05-019)
const lefsCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-019')!, {
  scaleId: 'LEFS · Lower Extremity Functional Scale',
  rawScore: 68,
  maxPossibleScore: 80,
  directionMode: 'Mayor puntaje = Mejor función',
});
assert.ok(lefsCalc && lefsCalc.raw.functionalPct === 85 && lefsCalc.severity === 'ok');

const dashCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-019')!, {
  scaleId: 'QuickDASH · Miembro Superior',
  rawScore: 45,
  maxPossibleScore: 100,
  directionMode: 'Menor puntaje = Mejor función (discapacidad %)',
});
assert.ok(dashCalc && dashCalc.raw.functionalPct === 55 && dashCalc.severity === 'alert');

// 2g. T0 vs T1 Control Comparison (AX-05-020)
const cmpCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-020')!, {
  metricLabel: 'Hop Distance',
  baselineValue: 140,
  currentValue: 168,
  targetGoalValue: 170,
});
assert.ok(cmpCalc && cmpCalc.raw.delta === 28 && cmpCalc.raw.pctChange === 20 && cmpCalc.severity === 'ok');

// 2h. Weekly Symptom Delta (AX-05-036)
const wkCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-036')!, {
  prevWeekPain: 3,
  currWeekPain: 5.5,
  prevWeekFunctionPct: 75,
  currWeekFunctionPct: 68,
});
assert.ok(wkCalc && wkCalc.raw.painDelta === 2.5 && wkCalc.severity === 'alert');

// 2i. RTW 6-Criteria Matrix (AX-05-051)
const rtwFull = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-051')!, {
  criterionPainFree: true,
  criterionFullRom: true,
  criterionStrength90: true,
  criterionHopLsi90: true,
  criterionSportGestures: true,
  criterionPsychReady: true,
});
assert.ok(rtwFull && rtwFull.raw.passed === 6 && rtwFull.raw.readinessPct === 100 && rtwFull.severity === 'ok');

// 2j. Sessions Utilization (AX-05-067), Service Interval (AX-05-094), Continuity (AX-05-095), Retention (AX-05-079)
const sesCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-067')!, {
  authorizedSessions: 10,
  usedSessions: 9,
});
assert.ok(sesCalc && sesCalc.raw.remainingSessions === 1 && sesCalc.severity === 'warning');

const intCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-094')!, {
  initialEvalDateISO: '2026-12-01',
  firstSessionDateISO: '2026-12-03',
  slaMaxDays: 3,
});
assert.ok(intCalc && intCalc.raw.intervalDays === 2 && intCalc.severity === 'ok');

const contCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-095')!, {
  scheduledSessionsCount: 40,
  completedSessionsCount: 38,
  dropoutsCount: 1,
});
assert.ok(contCalc && contCalc.raw.continuityPct === 95 && contCalc.severity === 'ok');

const retCalc = computeStage5DerivedMetricsPure(getStage5Capability('AX-05-079')!, {
  retentionYears: 10,
  autoExtendForMinors: true,
});
assert.ok(retCalc && String(retCalc.headline).includes('Conservación configurada: 10 años'));

// 3. RBAC, Clinical Privacy, AX-02 Non-Clinical Roles, Treating-Clinician Scoping & Redaction
assert.equal(isKineClinicalAuthorStage5Pure('Fisioterapeuta'), true);
assert.equal(isKineClinicalAuthorStage5Pure('Preparador Físico'), false);
assert.equal(isKineClinicalAuthorStage5Pure('Director Técnico (DT)'), false);
// Non-clinical AX-02 codes (e.g. AX-02-047 masajista deportivo) must be blocked even if baseRole says Fisioterapeuta
assert.equal(isKineClinicalAuthorStage5Pure('Fisioterapeuta', 'AX-02-047'), false);
// Derived clinical viewer AX-02-098 is read-only derived, not clinical author
assert.equal(isDerivedClinicalViewerStage5Pure('AX-02-098'), true);
assert.equal(isKineClinicalAuthorStage5Pure('Fisioterapeuta', 'AX-02-098'), false);

// Treating-clinician scoping (AX-05-078)
const cap078 = getStage5Capability('AX-05-078')!;
const privateNoteRec: Stage5Record = {
  ...buildDevSeedStage5Records('inst_vanguardia')[0],
  id: 'rec_078_priv',
  ax05Code: 'AX-05-078',
  categoryId: '5.8',
  privacyTier: cap078.privacyTier,
  clinicalProtectionLevel: cap078.clinicalProtectionLevel,
  treatingClinicianUid: 'kine_alpha',
  authorizedClinicianUids: ['kine_alpha'],
  clinicalPrivateNotes: 'Secreto profesional estricto del tratante alpha.',
};

const otherKineAccess = evaluateStage5AccessPure({
  capability: cap078,
  viewerUid: 'kine_beta',
  viewerRole: 'Fisioterapeuta',
  viewerInstitutionId: 'inst_vanguardia',
  recordInstitutionId: privateNoteRec.institutionId,
  recordPrivacyTier: privateNoteRec.privacyTier,
  recordProtectionLevel: privateNoteRec.clinicalProtectionLevel,
  recordOwnerUid: 'kine_alpha',
  treatingClinicianUid: privateNoteRec.treatingClinicianUid,
  authorizedClinicianUids: privateNoteRec.authorizedClinicianUids,
});
assert.equal(otherKineAccess.allowed, false, 'Non-authorized clinician cannot read AX-05-078 treating-scoped record');

const alphaKineAccess = evaluateStage5AccessPure({
  capability: cap078,
  viewerUid: 'kine_alpha',
  viewerRole: 'Fisioterapeuta',
  viewerInstitutionId: 'inst_vanguardia',
  recordInstitutionId: privateNoteRec.institutionId,
  recordPrivacyTier: privateNoteRec.privacyTier,
  recordProtectionLevel: privateNoteRec.clinicalProtectionLevel,
  recordOwnerUid: 'kine_alpha',
  treatingClinicianUid: privateNoteRec.treatingClinicianUid,
  authorizedClinicianUids: privateNoteRec.authorizedClinicianUids,
});
assert.equal(alphaKineAccess.allowed, true);
assert.equal(alphaKineAccess.canEditClinical, true);

// Coach viewing AX-05-083 gets non-clinical operational summary only, with clinical details redacted
const cap083 = getStage5Capability('AX-05-083')!;
const coachRec083 = buildDevSeedStage5Records('inst_vanguardia').find((r) => r.ax05Code === 'AX-05-083')!;
const coachAccess = evaluateStage5AccessPure({
  capability: cap083,
  viewerUid: 'dt_1',
  viewerRole: 'Director Técnico (DT)',
  viewerInstitutionId: 'inst_vanguardia',
  recordInstitutionId: coachRec083.institutionId,
  recordPrivacyTier: coachRec083.privacyTier,
  recordProtectionLevel: coachRec083.clinicalProtectionLevel,
});
assert.equal(coachAccess.allowed, true);
assert.equal(coachAccess.redactedClinical, true);
const sanitizedForCoach = sanitizeStage5RecordForViewerPure(coachRec083, 'Director Técnico (DT)');
assert.equal(sanitizedForCoach.clinicalPrivateNotes, undefined, 'Clinical private notes must be stripped for DT');
assert.ok(sanitizedForCoach.functionalRestrictionsSummary?.includes('Práctica parcial'), 'Operational functional restriction must remain visible to DT');

// 4. Validation: Non-Diagnostic Guard, Unsafe URL Blocking, Minor Guardian Consent
const cap001 = getStage5Capability('AX-05-001')!;
const nonHealthDraftCheck = validateStage5DraftPure(cap001, {
  title: 'Ficha Kinésica Test',
  institutionId: 'inst_vanguardia',
  responsibleRole: 'Preparador Físico',
  payload: { chiefComplaint: 'Dolor rodilla', onsetDateISO: '2026-12-09' },
});
assert.equal(nonHealthDraftCheck.valid, false, 'Non-health PF role cannot author AX-05-001 clinical record');

const minorNoConsentCheck = validateStage5DraftPure(getStage5Capability('AX-05-008')!, {
  title: 'Consentimiento Sub-14 sin firma',
  institutionId: 'inst_vanguardia',
  isMinorSubject: true,
  guardianConsentVerified: false,
  responsibleRole: 'Fisioterapeuta',
  payload: {
    consentTemplateCode: 'CONS-EVAL-FIS',
    patientUnderstandsScope: true,
    consentDateISO: '2026-12-09',
  },
});
assert.equal(minorNoConsentCheck.valid, false, 'Minor without verified legal guardian consent must fail validation');

const forbiddenDiagCheck = validateStage5DraftPure(cap001, {
  title: 'Ficha prohibida',
  institutionId: 'inst_vanguardia',
  responsibleRole: 'Fisioterapeuta',
  payload: {
    chiefComplaint: 'Emito diagnostico medico definitivo y prescribo farmaco corticoides',
    onsetDateISO: '2026-12-09',
  },
});
assert.equal(forbiddenDiagCheck.valid, false, 'Automatic medical diagnosis or pharmacological Rx must be rejected');

const unsafeUrlCheck = validateStage5DraftPure(getStage5Capability('AX-05-073')!, {
  title: 'Adjunto inseguro',
  institutionId: 'inst_vanguardia',
  responsibleRole: 'Fisioterapeuta',
  externalReportUrl: 'javascript:alert(1)',
  payload: { reportType: 'Resonancia Magnética', studyDateISO: '2026-12-08', externalSourceLabel: 'Centro RX' },
});
assert.equal(unsafeUrlCheck.valid, false, 'Unsafe javascript:/data: external attachment URLs must be blocked');

// 5. Closed-Note Locking (AX-05-077) & Additive Clinical Corrections (AX-05-080)
const draft071: Stage5Record = {
  ...buildDevSeedStage5Records('inst_vanguardia')[0],
  id: 'rec_lock_test',
  ax05Code: 'AX-05-071',
  categoryId: '5.8',
  isLocked: false,
  status: 'Borrador Clínico',
  payload: { subjectiveSummary: 'S', objectiveMeasurements: 'O', functionalAssessment: 'A', sessionPlan: 'P' },
};

const lockedRes = closeAndLockStage5NotePure({
  record: draft071,
  actorUid: 'kine_1',
  actorName: 'Lic. Sofía Martínez',
  actorRole: 'Fisioterapeuta',
});
assert.equal(lockedRes.ok, true);
assert.equal(lockedRes.record?.isLocked, true);
assert.equal(lockedRes.record?.status, 'Cerrada (Bloqueada)');

const editAfterLock = validateStage5DraftPure(getStage5Capability('AX-05-071')!, {
  title: draft071.title,
  institutionId: draft071.institutionId,
  responsibleRole: 'Fisioterapeuta',
  isLockedExisting: lockedRes.record!.isLocked,
  payload: draft071.payload,
});
assert.equal(editAfterLock.valid, false, 'Locked note cannot be overwritten directly (AX-05-077)');

const transitionAfterLock = transitionStage5WorkflowPure({
  record: lockedRes.record!,
  nextStatus: 'En Revisión',
  actorUid: 'kine_1',
  actorName: 'Lic. Sofía Martínez',
  actorRole: 'Fisioterapeuta',
});
assert.equal(transitionAfterLock.ok, false, 'Locked note status cannot transition once locked');

const corrRes = appendClinicalCorrectionPure({
  record: lockedRes.record!,
  actorUid: 'kine_1',
  actorName: 'Lic. Sofía Martínez',
  actorRole: 'Fisioterapeuta',
  reason: 'Aclaración de lateralidad de prueba hop',
  addendumText: 'Se aclara que la medición T1 corresponde a extremidad derecha.',
});
assert.equal(corrRes.ok, true);
assert.equal(corrRes.record?.corrections.length, 1);
assert.equal(corrRes.record?.versionHistory.length, 2, 'Original snapshot preserved alongside lock snapshot');

// 6. Data-Minimized Export (AX-05-075), Batch Preview Idempotency, Multi-Institution Isolation
const masked = maskDniPure('38442199');
assert.equal(masked, '***199');
const minExport = buildMinimizedClinicalExportPure({
  records: buildDevSeedStage5Records('inst_vanguardia'),
  includeFunctionalRestrictionsOnly: true,
});
assert.ok(minExport.rows.length > 0);
assert.ok(minExport.rows.every((r) => !String(r.patientInitials).includes('Valenzuela')));

const batchPreview1 = buildStage5BatchPreviewPure({
  ax05Code: 'AX-05-011',
  institutionId: 'inst_vanguardia',
  responsibleRole: 'Fisioterapeuta',
  rows: [
    {
      title: 'Goniometría Tobillo Izq',
      personName: 'DEV_Mateo',
      payload: { jointMotion: 'Dorsiflexión', affectedDeg: 18, contralateralDeg: 21 },
    },
  ],
});
const batchPreview2 = buildStage5BatchPreviewPure({
  ax05Code: 'AX-05-011',
  institutionId: 'inst_vanguardia',
  responsibleRole: 'Fisioterapeuta',
  rows: [
    {
      title: 'Goniometría Tobillo Izq',
      personName: 'DEV_Mateo',
      payload: { jointMotion: 'Dorsiflexión', affectedDeg: 18, contralateralDeg: 21 },
    },
  ],
});
assert.equal(batchPreview1.idempotencyKey, batchPreview2.idempotencyKey, 'Identical batch must produce identical idempotency key');

const seedClub = buildDevSeedStage5Records('inst_vanguardia');
const seedGym = buildDevSeedStage5Records('inst_apex_gym');
assert.ok(seedClub.every((r) => r.institutionId === 'inst_vanguardia' && r.isDevSeed));
assert.ok(seedGym.every((r) => r.institutionId === 'inst_apex_gym' && r.isDevSeed));
assert.notEqual(seedClub.length, 0);
assert.notEqual(seedGym.length, 0);

const kpis = computeStage5AnalyticsPure(seedClub);
assert.equal(kpis.totalRecords, seedClub.length);
assert.ok(kpis.lockedNotesCount >= 1);

console.log(
  `[Stage 5 Tests PASS] ${ATHLONIX_STAGE5_CAPABILITIES.length} AX-05 capabilities, 10 anatomical routes, 13 calculators, clinical privacy, locked-note immutability, additive corrections, minimized export & multi-institution DEV_ isolation verified.`
);
