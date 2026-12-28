import assert from 'node:assert/strict';
import {
  ATHLONIX_STAGE3_BY_CODE,
  ATHLONIX_STAGE3_CAPABILITIES,
  ATHLONIX_STAGE3_CATEGORIES,
  getStage3AuditSummary,
  getStage3CapabilitiesByCategory,
  getStage3Capability,
} from '../src/data/athlonixStage3Catalog';
import {
  buildDevSeedStage3Records,
  buildStage3BatchPreviewPure,
  computeStage3AnalyticsPure,
  evaluateStage3AccessPure,
  isDerivedClinicalViewerPure,
  isHealthClinicalViewerPure,
  sanitizeInterdisciplinaryRecordForViewerPure,
  transitionStage3WorkflowPure,
  validateStage3DraftPure,
  type Stage3Record,
} from '../src/lib/athlonixStage3Pure';

// 1. Exact 10 categories x 10 capabilities = 100 AX-03 functions with zero omissions
assert.equal(ATHLONIX_STAGE3_CATEGORIES.length, 10, 'Must define exactly 10 Stage 3 categories');
assert.equal(ATHLONIX_STAGE3_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 3 capabilities');

const seen = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-03-${String(i).padStart(3, '0')}`;
  const cap = ATHLONIX_STAGE3_BY_CODE[code];
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE3_BY_CODE`);
  assert.equal(cap.code, code);
  assert.equal(cap.number, i);
  assert.ok(!seen.has(code), `Duplicate AX-03 code: ${code}`);
  seen.add(code);
  assert.ok(cap.title.length >= 4, `${code} must have a valid title`);
  assert.ok(cap.hostModuleId.length >= 3, `${code} must bind to an existing host module`);
  assert.ok(cap.auditEvidence.trim().length >= 8, `${code} must specify technical audit evidence`);
  assert.ok(cap.fields.length >= 1, `${code} must define interactive fields`);
  assert.ok(cap.workflowStates.length >= 2, `${code} must define workflow states`);
  assert.equal(getStage3Capability(code)?.code, code);
}

for (const cat of ATHLONIX_STAGE3_CATEGORIES) {
  const list = getStage3CapabilitiesByCategory(cat.id);
  assert.equal(list.length, 10, `Category ${cat.id} (${cat.name}) must contain 10 items`);
}

const audit = getStage3AuditSummary();
assert.equal(audit.total, 100);
assert.equal(
  audit.existente + audit.parcial + audit.faltante,
  100,
  'Audit baseline breakdown must sum to 100'
);

// 2. Multi-institution isolation (DEV Club A vs DEV Club B)
const cap001 = getStage3Capability('AX-03-001')!;
const crossTenantCheck = evaluateStage3AccessPure({
  capability: cap001,
  viewerRole: 'Director Técnico (DT)',
  viewerUid: 'dev_dt_club_a',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_b',
});
assert.equal(crossTenantCheck.allowed, false, 'Cross-tenant read must be denied');

// 3. Dual-role RBAC checks on staff_internal vs athlete_shared
const athleteDeniedStaffInternal = evaluateStage3AccessPure({
  capability: cap001,
  viewerRole: 'Atleta/Deportista',
  viewerUid: 'dev_ath_1',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
});
assert.equal(athleteDeniedStaffInternal.allowed, false, 'Athletes cannot read staff_internal plans');

const cap068 = getStage3Capability('AX-03-068')!; // Encuesta breve al jugador
const athleteAllowedOwnSurvey = evaluateStage3AccessPure({
  capability: cap068,
  viewerRole: 'Atleta/Deportista',
  viewerUid: 'dev_ath_1',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
  recordLinkedUserId: 'dev_ath_1',
});
assert.equal(athleteAllowedOwnSurvey.allowed, true, 'Linked athlete can access own survey');

const athleteDeniedOtherSurvey = evaluateStage3AccessPure({
  capability: cap068,
  viewerRole: 'Atleta/Deportista',
  viewerUid: 'dev_ath_2',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
  recordLinkedUserId: 'dev_ath_1',
});
assert.equal(athleteDeniedOtherSurvey.allowed, false, 'Athlete cannot access another player survey');

// 4. Clinical & Dietary Privacy Isolation (3.9)
assert.equal(isHealthClinicalViewerPure('Fisioterapeuta', 'AX-02-041'), true);
assert.equal(isHealthClinicalViewerPure('Nutricionista', 'AX-02-043'), true);
assert.equal(isHealthClinicalViewerPure('Director Técnico (DT)', 'AX-02-024'), false);
assert.equal(isDerivedClinicalViewerPure('AX-02-098'), true);

const cap084 = getStage3Capability('AX-03-084')!; // Apoyo psicopedagógico/motivacional
const coachBlockedClinicalWrite = validateStage3DraftPure(cap084, {
  title: 'DEV Nota psicopedagógica',
  institutionId: 'inst_dev_club_a',
  responsibleRole: 'Director Técnico (DT)',
  responsibleAx02RoleCode: 'AX-02-024',
  clinicalPrivateEvaluation: 'Diagnóstico reservado no permitido para DT',
  payload: {
    athleteName: 'DEV Jugador',
    supportFocus: 'Confianza',
    observationNote: 'Observación de campo',
    requiresSpecialist: false,
  },
});
assert.equal(coachBlockedClinicalWrite.valid, false, 'DT must not write reserved clinical evaluation');

const clinicalRecordSample: Stage3Record = {
  id: 'dev_rec_clin_1',
  institutionId: 'inst_dev_club_a',
  ax03Code: 'AX-03-082',
  categoryId: '3.9',
  title: 'DEV Plan RTP conjunto',
  status: 'Coordinado',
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
  functionalRestrictionsSummary: 'Sin sprints máximos por 72h.',
  clinicalPrivateEvaluation: 'Edema grado I en isquiotibial derecho.',
  payload: {
    athleteName: 'DEV Jugador',
    milestoneTarget: 'Trote lineal sin dolor',
    medicalClearancePct: 65,
    clinicalPrivateEvaluation: 'Edema grado I en isquiotibial derecho.',
  },
  history: [],
  createdAtISO: '2026-12-01T10:00:00.000Z',
  updatedAtISO: '2026-12-01T10:00:00.000Z',
};

const redactedForCoach = sanitizeInterdisciplinaryRecordForViewerPure(
  clinicalRecordSample,
  'Director Técnico (DT)',
  'AX-02-024'
);
assert.ok(
  redactedForCoach.clinicalPrivateEvaluation?.includes('RESERVADO'),
  'Clinical private evaluation must be redacted for coach view'
);
assert.equal(
  redactedForCoach.functionalRestrictionsSummary,
  'Sin sprints máximos por 72h.',
  'Coach still receives operational restriction summary'
);
assert.ok(redactedForCoach.safetyNotice?.includes('no genera diagnósticos'));
assert.ok(!redactedForCoach.safetyNotice?.includes('[object Object]'));

const visibleForPhysio = sanitizeInterdisciplinaryRecordForViewerPure(
  clinicalRecordSample,
  'Fisioterapeuta',
  'AX-02-041'
);
assert.equal(visibleForPhysio.clinicalPrivateEvaluation, 'Edema grado I en isquiotibial derecho.');

// Dietary allergy validation (AX-03-083)
const cap083 = getStage3Capability('AX-03-083')!;
const allergyMissingSource = validateStage3DraftPure(cap083, {
  title: 'DEV Hidratación y vianda',
  institutionId: 'inst_dev_club_a',
  responsibleRole: 'Nutricionista',
  responsibleAx02RoleCode: 'AX-02-043',
  payload: {
    athleteOrGroup: 'DEV Sub-17',
    hydrationProtocol: 'Isotónica 500ml pre-entreno',
    allergyDeclared: 'Celiaquía',
    allergySource: '',
    validatedByNutritionist: false,
  },
});
assert.equal(allergyMissingSource.valid, false, 'Declared allergy requires allergySource');
assert.ok(allergyMissingSource.safetyNotice?.includes('no genera diagnósticos'));
assert.ok(!allergyMissingSource.safetyNotice?.includes('[object Object]'));

// 5. Minor consent & family report approval gate (AX-03-052)
const cap052 = getStage3Capability('AX-03-052')!;
const minorReportDraftBlocked = validateStage3DraftPure(cap052, {
  title: 'DEV Informe familia menor',
  institutionId: 'inst_dev_club_a',
  isMinorSubject: true,
  guardianConsentVerified: false,
  coordinatorApproved: false,
  payload: {
    athleteName: 'DEV Menor',
    summaryForFamily: 'Buen progreso técnico en control orientado.',
    coordinatorApproved: false,
    guardianConsentVerified: false,
  },
});
assert.equal(minorReportDraftBlocked.valid, false, 'Minor subject requires guardian consent verification');

const minorReportRecord: Stage3Record = {
  id: 'dev_rec_fam_1',
  institutionId: 'inst_dev_club_a',
  ax03Code: 'AX-03-052',
  categoryId: '3.6',
  title: 'DEV Informe familia Sub-15',
  status: 'Pendiente Autorización',
  privacyTier: 'family_authorized',
  clinicalRestrictionMode: 'none',
  linkedUserId: 'dev_minor_1',
  guardianUids: ['dev_guardian_1'],
  isMinorSubject: true,
  guardianConsentVerified: false,
  coordinatorApproved: false,
  responsibleUid: 'dev_dt_1',
  responsibleName: 'DEV DT',
  responsibleRole: 'Director Técnico (DT)',
  ownerUid: 'dev_dt_1',
  payload: {
    athleteName: 'DEV Menor',
    summaryForFamily: 'Buena semana técnica.',
  },
  history: [],
  createdAtISO: '2026-12-01T10:00:00.000Z',
  updatedAtISO: '2026-12-01T10:00:00.000Z',
};

const guardianBlockedBeforeApproval = evaluateStage3AccessPure({
  capability: cap052,
  viewerRole: 'Usuario general',
  viewerUid: 'dev_guardian_1',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
  recordPrivacyTier: 'family_authorized',
  recordGuardianUids: ['dev_guardian_1'],
  isMinorSubject: true,
  guardianConsentVerified: false,
  coordinatorApproved: false,
});
assert.equal(guardianBlockedBeforeApproval.allowed, false, 'Unapproved minor report must stay hidden from family');

const publishWithoutConsent = transitionStage3WorkflowPure({
  record: minorReportRecord,
  nextStatus: 'Publicado a Familias',
  actorUid: 'dev_coord_1',
  actorName: 'DEV Coord',
  actorRole: 'Presidente',
});
assert.equal(publishWithoutConsent.ok, false, 'Cannot publish minor family report without guardian consent');

const publishWithConsent = transitionStage3WorkflowPure({
  record: { ...minorReportRecord, guardianConsentVerified: true },
  nextStatus: 'Publicado a Familias',
  actorUid: 'dev_coord_1',
  actorName: 'DEV Coord',
  actorRole: 'Presidente',
  note: 'Aprobado con consentimiento verificado.',
});
assert.equal(publishWithConsent.ok, true);
assert.equal(publishWithConsent.record?.coordinatorApproved, true);
assert.equal(publishWithConsent.record?.history.length, 1);

const guardianAllowedAfterApproval = evaluateStage3AccessPure({
  capability: cap052,
  viewerRole: 'Usuario general',
  viewerUid: 'dev_guardian_1',
  viewerInstitutionId: 'inst_dev_club_a',
  recordInstitutionId: 'inst_dev_club_a',
  recordPrivacyTier: 'family_authorized',
  recordGuardianUids: ['dev_guardian_1'],
  isMinorSubject: true,
  guardianConsentVerified: true,
  coordinatorApproved: true,
});
assert.equal(guardianAllowedAfterApproval.allowed, true, 'Verified guardian can view approved & consented minor report');

// 6. Workflow authorization check on AX-03-058 (athlete cannot approve)
const devSeeds = buildDevSeedStage3Records('inst_dev_club_a');
assert.ok(devSeeds.length >= 6);
assert.ok(devSeeds.every((r) => r.isDevSeed === true && r.institutionId === 'inst_dev_club_a'));

const approvalByAthlete = transitionStage3WorkflowPure({
  record: devSeeds[0],
  nextStatus: 'Aprobado',
  actorUid: 'dev_ath_1',
  actorName: 'DEV Jugador',
  actorRole: 'Atleta/Deportista',
});
assert.equal(approvalByAthlete.ok, false, 'Athlete cannot approve institutional workflow');

// 7. Batch dry-run preview & deterministic idempotency key
const cap011 = getStage3Capability('AX-03-011')!;
const batchPreviewA = buildStage3BatchPreviewPure({
  ax03Code: 'AX-03-011',
  institutionId: 'inst_dev_club_a',
  rows: [
    {
      title: 'DEV Meta perfil izquierdo',
      personName: 'DEV Jugador 1',
      payload: {
        technicalGoal: 'Control orientado con izquierda',
        baselineScore: 6,
        targetScore: 8,
        targetDateISO: '2026-12-20',
      },
    },
    {
      title: 'DEV Fila inválida sin meta',
      personName: 'DEV Jugador 2',
      payload: {
        technicalGoal: '',
        baselineScore: 5,
        targetScore: 8,
        targetDateISO: '2026-12-20',
      },
    },
  ],
});
const batchPreviewB = buildStage3BatchPreviewPure({
  ax03Code: 'AX-03-011',
  institutionId: 'inst_dev_club_a',
  rows: [
    {
      title: 'DEV Meta perfil izquierdo',
      personName: 'DEV Jugador 1',
      payload: {
        technicalGoal: 'Control orientado con izquierda',
        baselineScore: 6,
        targetScore: 8,
        targetDateISO: '2026-12-20',
      },
    },
    {
      title: 'DEV Fila inválida sin meta',
      personName: 'DEV Jugador 2',
      payload: {
        technicalGoal: '',
        baselineScore: 5,
        targetScore: 8,
        targetDateISO: '2026-12-20',
      },
    },
  ],
});
assert.equal(batchPreviewA.validRows, 1);
assert.equal(batchPreviewA.errorRows, 1);
assert.equal(batchPreviewA.idempotencyKey, batchPreviewB.idempotencyKey, 'Idempotency key must be deterministic');

// 8. Deterministic analytics calculations (no paid AI)
const baseAnalytics = computeStage3AnalyticsPure(devSeeds);
assert.equal(baseAnalytics.totalRecords, devSeeds.length);
assert.equal(baseAnalytics.avgEffectivePracticeRatioPct, 76, 'Expected round(61/80*100) = 76%');
assert.equal(baseAnalytics.openInterdisciplinaryCount, 2);
assert.equal(baseAnalytics.pendingApprovalsCount, 2);
assert.ok(devSeeds.every((s) => !s.safetyNotice?.includes('[object Object]')));

const extendedAnalytics = computeStage3AnalyticsPure([
  ...devSeeds,
  {
    ...devSeeds[0],
    id: 'dev_066',
    ax03Code: 'AX-03-066',
    categoryId: '3.7',
    payload: { plannedMin: 90, actualMin: 85 },
  },
  {
    ...devSeeds[0],
    id: 'dev_067',
    ax03Code: 'AX-03-067',
    categoryId: '3.7',
    payload: { transferScore: 8 },
  },
  {
    ...devSeeds[0],
    id: 'dev_100',
    ax03Code: 'AX-03-100',
    categoryId: '3.10',
    payload: { planningScore: 9, pedagogyScore: 8.7, teamworkScore: 9 },
  },
]);
assert.equal(extendedAnalytics.avgTargetVsActualVarianceMin, -5);
assert.equal(extendedAnalytics.avgMatchTransferScore, 8);
assert.equal(extendedAnalytics.avgCoachPedagogyIndex, 8.9);

console.log('✅ ATHLONIX Stage 3 (AX-03-001..AX-03-100) verification suite passed completely!');
