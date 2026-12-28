import assert from 'node:assert/strict';
import {
  ATHLONIX_STAGE4_CAPABILITIES,
  ATHLONIX_STAGE4_CATEGORIES,
  STAGE4_SPORT_CONDITIONING_PRESETS,
  getStage4AuditSummary,
  getStage4Capability,
} from '../src/data/athlonixStage4Catalog';
import {
  buildDevSeedStage4Records,
  buildStage4BatchPreviewPure,
  computeStage4AnalyticsPure,
  computeStage4DerivedMetricsPure,
  evaluateStage4AccessPure,
  isDerivedClinicalViewerStage4Pure,
  isHealthClinicalViewerStage4Pure,
  sanitizeStage4RecordForViewerPure,
  transitionStage4WorkflowPure,
  validateStage4DraftPure,
  type Stage4Record,
} from '../src/lib/athlonixStage4Pure';

// 1. Exact 10 categories x 10 capabilities = 100 AX-04 functions with zero omissions
assert.equal(ATHLONIX_STAGE4_CATEGORIES.length, 10, 'Must define exactly 10 Stage 4 categories');
assert.equal(ATHLONIX_STAGE4_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 4 capabilities');
assert.equal(STAGE4_SPORT_CONDITIONING_PRESETS.length, 10, 'Must define 10 sports conditioning presets (AX-04-061..070)');

const seen = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-04-${String(i).padStart(3, '0')}`;
  const cap = getStage4Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE4_CAPABILITIES`);
  assert.equal(cap.code, code);
  assert.equal(cap.number, i);
  assert.ok(!seen.has(code), `Duplicate AX-04 code: ${code}`);
  seen.add(code);
  assert.ok(cap.title.length >= 4, `${code} must have a title`);
  assert.ok(cap.hostModuleId.length >= 3, `${code} must bind to an existing host module`);
  assert.ok(cap.auditEvidence.trim().length >= 8, `${code} must specify technical audit evidence`);
  assert.ok(cap.fields.length >= 1, `${code} must define interactive fields`);
  assert.ok(cap.workflowStates.length >= 2, `${code} must define workflow states`);
}

for (const cat of ATHLONIX_STAGE4_CATEGORIES) {
  const list = ATHLONIX_STAGE4_CAPABILITIES.filter((c) => c.categoryId === cat.id);
  assert.equal(list.length, 10, `Category ${cat.id} (${cat.name}) must contain 10 capabilities`);
}

const audit = getStage4AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100, 'Audit breakdown must sum to 100');

// 2. Deterministic Calculators (Zero Paid AI)
// 2a. Epley 1RM + detraining safety adjustment (AX-04-002)
const cap002 = getStage4Capability('AX-04-002')!;
const rmCalc = computeStage4DerivedMetricsPure(cap002, {
  experienceLevel: 'Avanzado',
  loadKg: 100,
  repsDone: 6,
  targetIntensityPct: 85,
  detrainingWeeks: 4,
});
assert.ok(rmCalc && rmCalc.raw.est1Rm === 120, 'Epley 1RM(100kg x 6) must equal 120 kg');
assert.equal(rmCalc.raw.adjustedPct, 75, 'Detraining >= 3 weeks must safely scale intensity -10%');
assert.equal(rmCalc.severity, 'warning');

// 2b. Hypertrophy MAV/MRV check (AX-04-003)
const cap003 = getStage4Capability('AX-04-003')!;
const hypCalc = computeStage4DerivedMetricsPure(cap003, {
  muscleGroup: 'Cuádriceps',
  weeklySets: 14,
  rirTarget: 2,
});
assert.ok(hypCalc && String(hypCalc.badge).includes('MAV'));

// 2c. VBT cutoff (AX-04-004)
const cap004 = getStage4Capability('AX-04-004')!;
const vbtCalc = computeStage4DerivedMetricsPure(cap004, {
  targetVelocityMs: 0.9,
  velocityLossCutoffPct: 10,
});
assert.ok(vbtCalc && vbtCalc.raw.minAcceptableMs === 0.81, 'Cutoff 10% below 0.9 m/s must equal 0.81 m/s');

// 2d. Aerobic interval distance by MAS/VAM (AX-04-011)
const cap011 = getStage4Capability('AX-04-011')!;
const masCalc = computeStage4DerivedMetricsPure(cap011, {
  masKmh: 18,
  intensityPct: 100,
  workSec: 15,
  restSec: 15,
  repsPerSet: 10,
  setsCount: 2,
});
assert.ok(masCalc && masCalc.raw.metersPerRep === 75, '18 km/h (5 m/s) x 15s = 75m per rep');
assert.equal(masCalc.raw.totalMeters, 1500);

// 2e. Sprint split m/s + km/h (AX-04-027)
const cap027 = getStage4Capability('AX-04-027')!;
const splitCalc = computeStage4DerivedMetricsPure(cap027, {
  split1DistM: 10,
  split1TimeSec: 1.6,
  split2DistM: 30,
  split2TimeSec: 3.6,
});
assert.ok(splitCalc && splitCalc.raw.peakEstKmh === 36, '20m in 2.0s must equal 10 m/s = 36 km/h');

// 2f. Bilateral symmetry LSI alert < 90% (AX-04-039)
const cap039 = getStage4Capability('AX-04-039')!;
const lsiAlert = computeStage4DerivedMetricsPure(cap039, {
  leftMetric: 160,
  rightMetric: 200,
  setsCount: 3,
  repsPerSet: 1,
  limbsMultiplier: 2,
});
assert.ok(lsiAlert && lsiAlert.raw.lsiPct === 80, '160/200 bilateral hop must equal 80% LSI');
assert.equal(lsiAlert.severity, 'alert', 'LSI < 85% must raise alert severity');

// 2g. Non-diagnostic pain substitution with VAS >= 4 escalation (AX-04-055)
const cap055 = getStage4Capability('AX-04-055')!;
const painCalc = computeStage4DerivedMetricsPure(cap055, {
  discomfortZone: 'rodilla_anterior',
  vasScore: 5,
});
assert.ok(painCalc && painCalc.severity === 'alert');
assert.equal(painCalc.raw.escalate, true, 'VAS >= 4 must trigger kinesiology escalation flag');
assert.ok(painCalc.badge.includes('Kinesiología'), 'VAS >= 4 badge must mention kinesiology derivation');

// 3. Multi-institution isolation & dual-role RBAC
const cap001 = getStage4Capability('AX-04-001')!;
const crossTenantDenied = evaluateStage4AccessPure({
  capability: cap001,
  viewerRole: 'Preparador Físico',
  viewerUid: 'dev_pf_club_a',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_b',
});
assert.equal(crossTenantDenied.allowed, false, 'Cross-tenant read must be denied');

const athleteDeniedStaffInternal = evaluateStage4AccessPure({
  capability: cap001,
  viewerRole: 'Atleta/Deportista',
  viewerUid: 'dev_ath_1',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
});
assert.equal(athleteDeniedStaffInternal.allowed, false, 'Athlete cannot read staff_internal plans');

const cap088 = getStage4Capability('AX-04-088')!;
const athleteOwnFeedback = evaluateStage4AccessPure({
  capability: cap088,
  viewerRole: 'Atleta/Deportista',
  viewerUid: 'dev_ath_1',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
  recordLinkedUserId: 'dev_ath_1',
});
assert.equal(athleteOwnFeedback.allowed, true, 'Linked athlete can view own AX-04-088 feedback');

const athleteOtherFeedback = evaluateStage4AccessPure({
  capability: cap088,
  viewerRole: 'Atleta/Deportista',
  viewerUid: 'dev_ath_2',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
  recordLinkedUserId: 'dev_ath_1',
});
assert.equal(athleteOtherFeedback.allowed, false, 'Athlete cannot view another athlete feedback');

// 4. Clinical Privacy, Nutrition Safeguards & Non-Diagnostic Guard
assert.equal(isHealthClinicalViewerStage4Pure('Fisioterapeuta', 'AX-02-041'), true);
assert.equal(isHealthClinicalViewerStage4Pure('Nutricionista', 'AX-02-043'), true);
assert.equal(isHealthClinicalViewerStage4Pure('Preparador Físico', 'AX-02-030'), false);
assert.equal(isDerivedClinicalViewerStage4Pure('AX-02-098'), true);

const cap096 = getStage4Capability('AX-04-096')!;
const pfBlockedClinicalNote = validateStage4DraftPure(cap096, {
  title: 'DEV Coordinación Kinesio -> PF',
  institutionId: 'inst_dev_club_a',
  responsibleRole: 'Preparador Físico',
  responsibleAx02RoleCode: 'AX-02-030',
  clinicalPrivateNotes: 'Desgarro grado II confirmado.',
  payload: {
    rtpPhase: 'Fase 2: Fuerza controlada en sala',
    functionalRestrictions: 'Evitar COD >90°.',
  },
});
assert.equal(pfBlockedClinicalNote.valid, false, 'Non-health PF cannot author reserved clinicalPrivateNotes');

const diagnosticPhraseBlocked = validateStage4DraftPure(cap055, {
  title: 'DEV Sustitución inválida',
  institutionId: 'inst_dev_club_a',
  responsibleRole: 'Preparador Físico',
  payload: {
    discomfortZone: 'rodilla_anterior',
    vasScore: 3,
    originalExercise: 'Sentadilla',
    operationalNote: 'Emito diagnóstico médico y prescribo fármaco antiinflamatorio.',
  },
});
assert.equal(diagnosticPhraseBlocked.valid, false, 'Medical diagnosis or medication phrasing must be rejected');

const clinicalSample: Stage4Record = {
  id: 'dev_st4_clin_1',
  institutionId: 'inst_dev_club_a',
  ax04Code: 'AX-04-096',
  categoryId: '4.10',
  title: 'DEV Coordinación RTP',
  status: 'Pauta Operativa Emitida',
  privacyTier: 'interdisciplinary_clinical',
  clinicalRestrictionMode: 'clinical_restricted',
  guardianUids: [],
  isMinorSubject: false,
  guardianConsentVerified: false,
  coordinatorApproved: true,
  responsibleUid: 'dev_kine_1',
  responsibleName: 'DEV Kine',
  responsibleRole: 'Fisioterapeuta',
  ownerUid: 'dev_kine_1',
  functionalRestrictionsSummary: 'Sin saltos reactivos hasta completar Fase 2.',
  clinicalPrivateNotes: 'Ecografía: cicatrización favorable 90%.',
  payload: {
    rtpPhase: 'Fase 2: Fuerza controlada en sala',
    functionalRestrictions: 'Sin saltos reactivos.',
    clinicalPrivateNotes: 'Ecografía: cicatrización favorable 90%.',
  },
  history: [],
  createdAtISO: '2026-12-10T09:00:00.000Z',
  updatedAtISO: '2026-12-10T09:00:00.000Z',
};

const redactedForPF = sanitizeStage4RecordForViewerPure(clinicalSample, 'Preparador Físico', 'AX-02-030');
assert.ok(redactedForPF.clinicalPrivateNotes?.includes('RESERVADO'));
assert.ok(String(redactedForPF.payload.clinicalPrivateNotes).includes('RESERVADO'));
assert.equal(redactedForPF.functionalRestrictionsSummary, 'Sin saltos reactivos hasta completar Fase 2.');

const fullForPhysio = sanitizeStage4RecordForViewerPure(clinicalSample, 'Fisioterapeuta', 'AX-02-041');
assert.equal(fullForPhysio.clinicalPrivateNotes, 'Ecografía: cicatrización favorable 90%.');

// Dietary allergy source gate (AX-04-097)
const cap097 = getStage4Capability('AX-04-097')!;
const allergyWithoutSource = validateStage4DraftPure(cap097, {
  title: 'DEV Hidratación Plantel',
  institutionId: 'inst_dev_club_a',
  responsibleRole: 'Nutricionista',
  payload: {
    sessionEnergyDemand: 'Alta demanda',
    allergyDeclared: 'Alergia al maní',
    allergySource: '',
    validatedByNutritionist: false,
    functionalRestrictions: 'Evitar frutos secos en colaciones.',
  },
});
assert.equal(allergyWithoutSource.valid, false, 'Declared allergy requires allergySource');

// 5. Minor Consent Gates (AX-04-092 & AX-04-098)
const cap092 = getStage4Capability('AX-04-092')!;
const minorBlocked = validateStage4DraftPure(cap092, {
  title: 'DEV Batería Campo Menores',
  institutionId: 'inst_dev_club_a',
  isMinorSubject: true,
  guardianConsentVerified: false,
  payload: {
    batteryName: 'Test 10-30m',
    evaluationDateISO: '2026-12-20',
    participantAcknowledged: true,
    guardianConsentVerified: false,
  },
});
assert.equal(minorBlocked.valid, false, 'AX-04-092 minor subject requires verified guardian consent');

const cap098 = getStage4Capability('AX-04-098')!;
const familyRecord: Stage4Record = {
  id: 'dev_st4_fam_1',
  institutionId: 'inst_dev_club_a',
  ax04Code: 'AX-04-098',
  categoryId: '4.10',
  title: 'DEV Comunicación Familias Sub-15',
  status: 'Autorizado Coordinación',
  privacyTier: 'family_authorized',
  clinicalRestrictionMode: 'non_clinical_operational',
  guardianUids: ['dev_guardian_1'],
  isMinorSubject: true,
  guardianConsentVerified: false,
  coordinatorApproved: true,
  responsibleUid: 'dev_pf_1',
  responsibleName: 'DEV PF',
  responsibleRole: 'Preparador Físico',
  ownerUid: 'dev_pf_1',
  payload: {
    templateTopic: 'Hábitos de descanso',
    familyMessageBody: 'Hidratación y calzado adecuado.',
  },
  history: [],
  createdAtISO: '2026-12-10T09:00:00.000Z',
  updatedAtISO: '2026-12-10T09:00:00.000Z',
};

const blockedPublish = transitionStage4WorkflowPure({
  record: familyRecord,
  nextStatus: 'Publicado a Familias',
  actorUid: 'dev_pf_1',
  actorName: 'DEV PF',
  actorRole: 'Preparador Físico',
});
assert.equal(blockedPublish.ok, false, 'Cannot publish family communication for minor without guardian consent');

// 6. Workflow audit history, Batch Dry-Run, Idempotency & Multi-Institution Seed Separation
const workflowOk = transitionStage4WorkflowPure({
  record: { ...familyRecord, guardianConsentVerified: true },
  nextStatus: 'Publicado a Familias',
  actorUid: 'dev_pf_1',
  actorName: 'DEV PF',
  actorRole: 'Preparador Físico',
  note: 'Consentimiento verificado en secretaría.',
});
assert.equal(workflowOk.ok, true);
assert.equal(workflowOk.record?.history[0].fromStatus, 'Autorizado Coordinación');
assert.equal(workflowOk.record?.history[0].toStatus, 'Publicado a Familias');

const p1 = buildStage4BatchPreviewPure({
  ax04Code: 'AX-04-001',
  institutionId: 'inst_vanguardia',
  rows: [
    {
      title: 'DEV Fuerza Patrones A',
      payload: {
        primaryPattern: 'Dominante de Rodilla',
        secondaryPattern: 'Tracción Horizontal',
        setsCount: 4,
        repsTarget: 6,
        exerciseSequence: 'A1 Sentadilla Goblet 4x6 · A2 Remo Pecho 4x8',
      },
    },
    {
      title: 'X',
      payload: {
        primaryPattern: 'Bisagra de Cadera',
        secondaryPattern: 'Empuje Vertical',
      },
    },
  ],
});
const p2 = buildStage4BatchPreviewPure({
  ax04Code: 'AX-04-001',
  institutionId: 'inst_vanguardia',
  rows: [
    {
      title: 'DEV Fuerza Patrones A',
      payload: {
        primaryPattern: 'Dominante de Rodilla',
        secondaryPattern: 'Tracción Horizontal',
        setsCount: 4,
        repsTarget: 6,
        exerciseSequence: 'A1 Sentadilla Goblet 4x6 · A2 Remo Pecho 4x8',
      },
    },
    {
      title: 'X',
      payload: {
        primaryPattern: 'Bisagra de Cadera',
        secondaryPattern: 'Empuje Vertical',
      },
    },
  ],
});
assert.equal(p1.idempotencyKey, p2.idempotencyKey, 'Batch idempotency key must be deterministic');
assert.equal(p1.validRows, 1);
assert.equal(p1.errorRows, 1);

const clubSeeds = buildDevSeedStage4Records('inst_vanguardia');
const gymSeeds = buildDevSeedStage4Records('inst_apex_gym');
assert.ok(clubSeeds.every((r) => r.institutionId === 'inst_vanguardia' && r.isDevSeed));
assert.ok(gymSeeds.every((r) => r.institutionId === 'inst_apex_gym' && r.isDevSeed));
assert.ok(gymSeeds.some((r) => r.ax04Code === 'AX-04-079'), 'Gym DEV seeds must cover safe older-adult strength');

const analyticsClub = computeStage4AnalyticsPure(clubSeeds);
assert.equal(analyticsClub.totalRecords, clubSeeds.length);
assert.ok(analyticsClub.avgSymmetryLsiPct !== null && analyticsClub.avgSymmetryLsiPct < 90);

console.log('✅ ATHLONIX Stage 4 (AX-04-001..AX-04-100) unit & security tests passed:', {
  capabilities: ATHLONIX_STAGE4_CAPABILITIES.length,
  sportPresets: STAGE4_SPORT_CONDITIONING_PRESETS.length,
  audit,
  clubSeedCount: clubSeeds.length,
  gymSeedCount: gymSeeds.length,
});
process.exit(0);
