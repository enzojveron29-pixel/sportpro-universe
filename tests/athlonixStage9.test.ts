import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ATHLONIX_STAGE9_CAPABILITIES,
  ATHLONIX_STAGE9_CATEGORIES,
  STAGE9_EDU_PILLARS,
  STAGE9_GYM_EXERCISES_CATALOG,
  STAGE9_PROGRAM_TEMPLATES,
  STAGE9_SPECIAL_POPULATIONS_GUIDES,
  getStage9AuditSummary,
  getStage9Capability,
} from '../src/data/athlonixStage9Catalog';
import {
  STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
  adjustSessionByFatiguePure,
  appendStage9CorrectionPure,
  buildDevSeedStage9Records,
  buildMinimizedStage9ExportPure,
  buildStage9BatchPreviewPure,
  closeAndLockStage9RecordPure,
  comparePlannedVsCompletedSessionPure,
  computeCoachCompetencySummaryPure,
  computePersonalBestAndProgressionPure,
  computeStage9AnalyticsPure,
  computeStage9DerivedMetricsPure,
  evaluatePtPackageBalancePure,
  evaluateStage9AccessPure,
  generatePersonalizedProgramPure,
  isDerivedViewerStage9Pure,
  isHealthProfessionalStage9Pure,
  isLeadershipStage9Pure,
  isTrainerOrStaffStage9Pure,
  maskDniStage9Pure,
  sanitizeStage9RecordForViewerPure,
  suggestAlternativeExercisesPure,
  transitionStage9WorkflowPure,
  validateStage9DraftPure,
  type Stage9Record,
} from '../src/lib/athlonixStage9Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-09 functions
assert.equal(ATHLONIX_STAGE9_CATEGORIES.length, 10, 'Must define exactly 10 Stage 9 categories (9.1..9.10)');
assert.equal(ATHLONIX_STAGE9_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 9 capabilities');
assert.ok(STAGE9_GYM_EXERCISES_CATALOG.length >= 12);
assert.ok(STAGE9_PROGRAM_TEMPLATES.length >= 5);
assert.ok(STAGE9_SPECIAL_POPULATIONS_GUIDES.length >= 4);
assert.ok(STAGE9_EDU_PILLARS.length >= 5);

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-09-${String(i).padStart(3, '0')}`;
  const cap = getStage9Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE9_CAPABILITIES`);
  assert.equal(cap.code, code);
  assert.equal(cap.number, i);
  assert.ok(!seenCodes.has(code), `Duplicate capability code: ${code}`);
  seenCodes.add(code);
  assert.ok(cap.title.length >= 4, `${code} must have a valid title`);
  assert.ok(cap.hostModuleId.length >= 3, `${code} must map to a host module`);
  assert.ok(cap.auditEvidence.trim().length >= 8, `${code} must include technical audit evidence`);
  assert.ok(cap.fields.length >= 1, `${code} must define structured form fields`);
  assert.ok(cap.workflowStates.length >= 1, `${code} must define workflow states`);
}

for (const cat of ATHLONIX_STAGE9_CATEGORIES) {
  const count = ATHLONIX_STAGE9_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage9AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.ok(audit.parcial > 0 && audit.faltante > 0);

// 2. Zero Paid AI Guard across all Stage 9 source files and Stage 9 server endpoints
const stage9SourcePaths = [
  path.resolve('src/data/athlonixStage9Catalog.ts'),
  path.resolve('src/lib/athlonixStage9Pure.ts'),
  path.resolve('src/lib/athlonixStage9Service.ts'),
  path.resolve('src/components/modules/shared/Stage9CapabilityWorkbench.tsx'),
];
for (const filePath of stage9SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 9 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverContent = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage9ServerIdx = serverContent.indexOf('/api/stage9/catalog');
assert.ok(stage9ServerIdx > 0, 'server.ts must mount Stage 9 endpoints');
const stage9ServerBlock = serverContent.slice(stage9ServerIdx, stage9ServerIdx + 18000);
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(stage9ServerBlock),
  false,
  'Stage 9 server endpoints must NOT invoke paid AI APIs'
);

// 3. Deterministic Calculators (Zero Paid AI)
// 3a. Program Builder (Gym & Home) (AX-09-011 / AX-09-013)
const gymProg = generatePersonalizedProgramPure({
  goal: 'Fuerza Base',
  level: 'Principiante',
  environment: 'Gimnasio Sala',
  daysPerWeek: 3,
  durationWeeks: 6,
});
assert.equal(gymProg.sessionsPerWeek, 3);
assert.equal(gymProg.blocks.length, 3);
assert.ok(gymProg.blocks[0].exercises.length >= 3);

const homeProg = generatePersonalizedProgramPure({
  goal: 'Salud y Tono',
  level: 'Principiante',
  environment: 'Casa / Poco Equipamiento',
  daysPerWeek: 3,
  avoidLowImpact: true,
});
assert.equal(homeProg.blocks.length, 3);
for (const blk of homeProg.blocks) {
  for (const ex of blk.exercises) {
    const catEx = STAGE9_GYM_EXERCISES_CATALOG.find((e) => e.name === ex.name);
    assert.ok(catEx?.homeFriendly, `Home workout exercise ${ex.name} must be homeFriendly`);
  }
}

// 3b. Session Planned vs Actual Comparator (AX-09-022 / AX-09-030)
const cmp = comparePlannedVsCompletedSessionPure({
  plannedSets: 16,
  completedSets: 16,
  plannedReps: 10,
  completedReps: 10,
  plannedLoadKg: 50,
  actualLoadKg: 55,
  sessionRpe: 7,
  durationMin: 50,
});
assert.equal(cmp.plannedVolumeKg, 8000);
assert.equal(cmp.actualVolumeKg, 8800);
assert.equal(cmp.tonnageDeltaPct, 10);
assert.equal(cmp.seriesAdherencePct, 100);
assert.equal(cmp.internalLoadUA, 350);

// 3c. Occupied Machine Alternative Finder (AX-09-037 / AX-09-078)
const alts = suggestAlternativeExercisesPure({
  occupiedName: 'Prensa de Piernas 45° en Máquina',
  movementPattern: 'Dominante de Rodilla',
  availableEquipment: 'Peso Libre',
  lowImpactOnly: true,
});
assert.ok(alts.length >= 1);
assert.equal(alts.some((a) => a.name === 'Prensa de Piernas 45° en Máquina'), false);

// 3d. Epley 1RM & Cycle Progression (AX-09-041 / 043 / 044)
const prog1rm = computePersonalBestAndProgressionPure({
  loadKg: 60,
  reps: 10,
  previousBest1RmKg: 75,
  prevCycleVolumeKg: 4000,
  currCycleVolumeKg: 4600,
  plannedSessionsWeek: 4,
  completedSessionsWeek: 3,
});
assert.equal(prog1rm.estimated1RmKg, 80);
assert.equal(prog1rm.isNewPr, true);
assert.equal(prog1rm.delta1RmKg, 5);
assert.equal(prog1rm.cycleDeltaPct, 15);
assert.equal(prog1rm.weeklyAdherencePct, 75);

// 3e. Fatigue Adjustment & Health Referral Trigger (AX-09-077)
const fatigueOk = adjustSessionByFatiguePure({
  sleepHours: 8,
  perceivedFatigue: 4,
  reportedDiscomfort: false,
  plannedVolumeSets: 12,
});
assert.equal(fatigueOk.actionMode, 'Mantener Plan');
assert.equal(fatigueOk.requiresHealthReferral, false);

const fatigueAlert = adjustSessionByFatiguePure({
  sleepHours: 5,
  perceivedFatigue: 8,
  reportedDiscomfort: true,
  plannedVolumeSets: 12,
});
assert.equal(fatigueAlert.actionMode, 'Sesión Regenerativa / Derivar');
assert.equal(fatigueAlert.adjustedSets, 6);
assert.equal(fatigueAlert.maxRecommendedRpe, 5);
assert.equal(fatigueAlert.requiresHealthReferral, true);

// 3f. PT Package Balance & Cancel Policy (AX-09-054 / AX-09-059)
const pkg = evaluatePtPackageBalancePure({
  totalSessions: 12,
  consumedSessions: 9,
  lateCancelsCount: 1,
  noticeHours: 6,
});
assert.equal(pkg.remainingSessions, 2);
assert.equal(pkg.isLowBalance, true);
assert.equal(pkg.cancelPolicyResult, 'Fuera de término (<12h)');

// 3g. Coach Competency Summary (AX-09-099 / AX-09-100)
const compSum = computeCoachCompetencySummaryPure({
  techniqueScore: 4.8,
  programmingScore: 4.6,
  communicationScore: 4.7,
  safetyScore: 5.0,
  avgCsat: 4.9,
});
assert.equal(compSum.competencyAvg, 4.8);
assert.equal(compSum.tierLabel, 'Referente Senior PT');

// 4. Multi-Institution & Multi-Role RBAC Isolation Tests
const seedApex = buildDevSeedStage9Records('inst_dev_apex_gym');
const seedClub = buildDevSeedStage9Records('inst_dev_club_beta');
assert.ok(seedApex.length >= 8);
assert.ok(seedClub.length >= 8);

assert.equal(isLeadershipStage9Pure('Dueño de Gimnasio'), true);
assert.equal(isTrainerOrStaffStage9Pure('Profesor'), true);
assert.equal(isHealthProfessionalStage9Pure('Fisioterapeuta'), true);
assert.equal(isDerivedViewerStage9Pure('AX-02-098'), true);

// 4a. Coach development & Leadership Review isolation
const rec099 = seedApex.find((r) => r.ax09Code === 'AX-09-099')!;
assert.ok(rec099);

assert.equal(
  evaluateStage9AccessPure(rec099, {
    uid: 'u_owner_apex',
    institutionId: 'inst_dev_apex_gym',
    role: 'Dueño de Gimnasio',
  }).allowed,
  true
);

assert.equal(
  evaluateStage9AccessPure(rec099, {
    uid: 'u_other_prof_apex',
    institutionId: 'inst_dev_apex_gym',
    role: 'Profesor',
  }).allowed,
  false,
  'Another Profesor MUST NOT inspect another coach leadership review AX-09-099'
);

assert.equal(
  evaluateStage9AccessPure(rec099, {
    uid: 'dev_client_sofia',
    institutionId: 'inst_dev_apex_gym',
    role: 'Cliente',
  }).allowed,
  false,
  'Cliente MUST NOT read staff competency evaluations'
);

// 4b. Cross-institution strict isolation even for Superadmin
assert.equal(
  evaluateStage9AccessPure(rec099, {
    uid: 'u_superadmin_beta',
    institutionId: 'inst_dev_club_beta',
    role: 'Superadmin',
  }).allowed,
  false,
  'Cross-institution Stage 9 read MUST be denied'
);
assert.equal(
  sanitizeStage9RecordForViewerPure(seedClub[0], {
    uid: 'u_owner_apex',
    institutionId: 'inst_dev_apex_gym',
    role: 'Superadmin',
  }),
  null
);

// 4c. Health Referral Restriction (AX-09-080) & Derived Viewer AX-02-098 Read-Only
const cap080 = getStage9Capability('AX-09-080')!;
const refRec: Stage9Record = {
  ...seedApex[0],
  id: 'rec_ref_080',
  ax09Code: 'AX-09-080',
  categoryId: '9.8',
  privacyTier: cap080.privacyTier,
  protectionLevel: cap080.protectionLevel,
  healthReferralRequired: true,
  payload: {
    targetArea: 'Fisioterapia / Kinesiología',
    nonClinicalReason: 'Molestia persistente al empujar sobre cabeza.',
    trainingPausedUntilClearance: true,
  },
};
assert.equal(
  evaluateStage9AccessPure(refRec, {
    uid: 'u_kine_apex',
    institutionId: 'inst_dev_apex_gym',
    role: 'Fisioterapeuta',
  }).allowed,
  true
);
assert.equal(
  evaluateStage9AccessPure(refRec, {
    uid: 'u_client_random',
    institutionId: 'inst_dev_apex_gym',
    role: 'Cliente',
  }).allowed,
  false
);
assert.equal(
  evaluateStage9AccessPure(refRec, {
    uid: 'u_derived_viewer',
    institutionId: 'inst_dev_apex_gym',
    role: 'Profesor',
    ax02Code: 'AX-02-098',
  }).allowed,
  false,
  'Derived viewer AX-02-098 MUST NOT inspect health_referral_restricted records'
);

const derivedDraft = validateStage9DraftPure({
  cap: getStage9Capability('AX-09-001')!,
  payload: { primaryGoal: 'Fuerza Base', horizonWeeks: 8 },
  actorRole: 'Profesor',
  actorAx02Code: 'AX-02-098',
  sedeName: 'Sede Central',
  responsibleName: 'Prof. Lucía',
});
assert.equal(derivedDraft.ok, false, 'AX-02-098 read-only derived role cannot author records');

// 5. Clinical Blocking, HTTPS URL Enforcement & Minor Guardian Consent
const cap005 = getStage9Capability('AX-09-005')!;
const clinicalBlocked = validateStage9DraftPure({
  cap: cap005,
  payload: {
    declaredLimit: 'Diagnóstico médico de hernia y prescripción médica automática con antiinflamatorio recetado',
    affectedZone: 'Zona Lumbar',
    referralStatus: 'Derivar a Salud (Kinesiología/Médico)',
  },
  actorRole: 'Profesor',
  sedeName: 'Sede Central',
  responsibleName: 'Prof. Lucía',
});
assert.equal(clinicalBlocked.ok, false, 'Must block medical diagnosis / automatic prescription inside PT');

const unsafeUrlBlocked = validateStage9DraftPure({
  cap: getStage9Capability('AX-09-063')!,
  payload: {
    exerciseName: 'Sentadilla Goblet',
    demoVideoUrl: 'javascript:alert(1)',
    clientQuestion: '¿Bajar más?',
  },
  actorRole: 'Profesor',
  sedeName: 'Entrenamiento Remoto',
  responsibleName: 'Prof. Lucía',
  photoReferenceUrl: 'data:text/html,<script>1</script>',
});
assert.equal(unsafeUrlBlocked.ok, false, 'Must reject javascript: and data: URLs');

const minorBlocked = validateStage9DraftPure({
  cap: getStage9Capability('AX-09-009')!,
  payload: {
    activityReadinessNote: 'Sin antecedentes declarados',
    emergencyContactName: 'Madre Laura',
    consentSigned: true,
  },
  actorRole: 'Profesor',
  sedeName: 'Sede Central',
  responsibleName: 'Prof. Lucía',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: false,
});
assert.equal(minorBlocked.ok, false, 'Minor client intake MUST require verified guardian consent');

// 6. Workflow Transition, Lock Immutability & Additive Amendments
const cap100 = getStage9Capability('AX-09-100')!;
const closeRec: Stage9Record = {
  ...seedApex[0],
  id: 'rec_close9_100',
  ax09Code: 'AX-09-100',
  categoryId: '9.10',
  status: 'Borrador',
  privacyTier: cap100.privacyTier,
  protectionLevel: cap100.protectionLevel,
  payload: {
    periodLabel: '2026-12',
    teamCompetencyAvg: 4.6,
    certificationsValidPct: 95,
    executiveSummary: 'Cierre trimestral de equipo PT completado.',
  },
};

assert.equal(
  closeAndLockStage9RecordPure({
    record: closeRec,
    actorUid: 'u_prof',
    actorName: 'Prof. Tomás',
    actorRole: 'Profesor',
  }).ok,
  false,
  'Profesor cannot close leadership summary AX-09-100'
);

const transRes = transitionStage9WorkflowPure({
  record: closeRec,
  nextStatus: 'Aprobado y Bloqueado',
  actorUid: 'u_owner',
  actorName: 'Martín Echeverría',
  actorRole: 'Dueño de Gimnasio',
});
assert.equal(transRes.ok, true);

const lockRes = closeAndLockStage9RecordPure({
  record: transRes.record!,
  actorUid: 'u_owner',
  actorName: 'Martín Echeverría',
  actorRole: 'Dueño de Gimnasio',
});
assert.equal(lockRes.ok, true);
assert.equal(lockRes.record?.isLocked, true);

assert.equal(
  transitionStage9WorkflowPure({
    record: lockRes.record!,
    nextStatus: 'Borrador',
    actorUid: 'u_owner',
    actorName: 'Martín Echeverría',
    actorRole: 'Dueño de Gimnasio',
  }).ok,
  false,
  'Locked Stage 9 record must forbid direct transitions'
);

const amendRes = appendStage9CorrectionPure({
  record: lockRes.record!,
  actorUid: 'u_owner',
  actorName: 'Martín Echeverría',
  actorRole: 'Dueño de Gimnasio',
  reason: 'Incorporación certificado RCP renovado',
  correctionText: 'Se actualiza cobertura RCP vigente a 100% del staff PT.',
});
assert.equal(amendRes.ok, true);
assert.equal(amendRes.record?.corrections.length, 1);
assert.equal(amendRes.record?.versionNumber, 4);

// 7. Batch Dry-Run Preview, Derived Metrics, Minimized Export & Analytics
const batchPreview = buildStage9BatchPreviewPure({
  ax09Code: 'AX-09-021',
  actorRole: 'Profesor',
  rows: [
    {
      title: 'Sesión Sofía 1',
      sedeName: 'Sede Central',
      responsibleName: 'Prof. Lucía',
      payload: { sessionDateISO: '2026-12-12', actualDurationMin: 50, modality: 'Presencial 1-a-1' },
    },
    {
      title: 'Fila inválida sin fecha',
      sedeName: 'Sede Central',
      responsibleName: 'Prof. Lucía',
      payload: { sessionDateISO: '', actualDurationMin: 45 },
    },
  ],
});
assert.equal(batchPreview.validCount, 1);
assert.equal(batchPreview.invalidCount, 1);

assert.equal(maskDniStage9Pure('39841205'), '•••••205');
const exportRows = buildMinimizedStage9ExportPure(seedApex, {
  uid: 'u_owner_apex',
  institutionId: 'inst_dev_apex_gym',
  role: 'Dueño de Gimnasio',
});
assert.equal(exportRows.length, seedApex.length);
assert.ok(exportRows[0].avisoAlcanceNoClinico.includes('no clínico'));

const analytics = computeStage9AnalyticsPure(seedApex);
assert.equal(analytics.totalRecords, seedApex.length);
const derivedFatigue = computeStage9DerivedMetricsPure('AX-09-077', {
  sleepHours: 4,
  perceivedFatigue: 8,
  reportedDiscomfort: true,
  plannedVolumeSets: 12,
});
assert.equal(derivedFatigue.severity, 'alert');
assert.ok(STAGE9_NON_CLINICAL_BOUNDARY_NOTICE.includes('No emite diagnósticos médicos'));

console.log('✅ ATHLONIX Stage 9 verification suite passed (100 capabilities AX-09-001..100, zero paid AI, deterministic PT engines, multi-role & multi-institution isolation).');
