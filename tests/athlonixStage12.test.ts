import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FieldValue, Timestamp, serverTimestamp } from 'firebase/firestore';
import {
  ATHLONIX_STAGE12_CAPABILITIES,
  ATHLONIX_STAGE12_CATEGORIES,
  STAGE12_CATEGORY_DROPOUT_RULES,
  STAGE12_COMPETENCY_RUBRICS,
  STAGE12_COMPETENCY_TRACKS,
  STAGE12_LOCAL_ANALYTICS_NOTICE,
  STAGE12_MANDATORY_STAFF_MATRIX,
  STAGE12_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage12AuditSummary,
  getStage12Capability,
} from '../src/data/athlonixStage12Catalog';
import {
  appendStage12AccessLogPure,
  appendStage12CorrectionPure,
  buildDevSeedStage12Records,
  buildMinimizedStage12ExportPure,
  buildStage12BatchPreviewPure,
  canWriteStage12RecordPure,
  closeAndLockStage12RecordPure,
  computeStage12AnalyticsPure,
  computeStage12DerivedMetricsPure,
  evaluateAdmissionAndWaitlistPure,
  evaluateCompetencyRubricAndDropoutPure,
  evaluateCredentialEligibilityAndVerifyPure,
  evaluateProgramHoursMatrixPure,
  evaluateStaffComplianceAndCenterKpisPure,
  evaluateStage12AccessPure,
  isClinicalTrainingAuthorizedStage12Pure,
  isDerivedViewerStage12Pure,
  isHttpsMediaUrlStage12Pure,
  isLeadershipStage12Pure,
  isTrainingStaffStage12Pure,
  maskDniStage12Pure,
  sanitizeStage12RecordForViewerPure,
  transitionStage12WorkflowPure,
  validateStage12DraftPure,
  type Stage12Record,
} from '../src/lib/athlonixStage12Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-12 functions
assert.equal(ATHLONIX_STAGE12_CATEGORIES.length, 10, 'Must define exactly 10 Stage 12 categories (12.1..12.10)');
assert.equal(ATHLONIX_STAGE12_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 12 capabilities');
assert.ok(STAGE12_COMPETENCY_TRACKS.length >= 6);
assert.ok(STAGE12_COMPETENCY_RUBRICS.length >= 3);
assert.ok(STAGE12_MANDATORY_STAFF_MATRIX.length >= 5);
assert.equal(STAGE12_CATEGORY_DROPOUT_RULES.minAttendancePct, 75);
assert.ok(STAGE12_NON_CLINICAL_BOUNDARY_NOTICE.includes('No emite diagnósticos'));

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-12-${String(i).padStart(3, '0')}`;
  const cap = getStage12Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE12_CAPABILITIES`);
  assert.equal(cap.code, code);
  assert.equal(cap.number, i);
  assert.ok(!seenCodes.has(code), `Duplicate capability code: ${code}`);
  seenCodes.add(code);
  assert.ok(cap.title.length >= 4, `${code} must have a valid title`);
  assert.ok(cap.hostModuleId.length >= 3, `${code} must map to a host module`);
  assert.ok(cap.auditEvidence.trim().length >= 8, `${code} must include audit evidence`);
  assert.ok(cap.fields.length >= 1, `${code} must define structured fields`);
  assert.ok(cap.workflowStates.length >= 2, `${code} must define workflow states`);
}

for (const cat of ATHLONIX_STAGE12_CATEGORIES) {
  const count = ATHLONIX_STAGE12_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage12AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.categoriesCount, 10);
assert.equal(audit.implementedNow, 100);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.ok(audit.parcial > 0 && audit.faltante > 0);

// 2. Zero Paid AI Guard across all Stage 12 files and server.ts Stage 12 routes
const stage12SourcePaths = [
  path.resolve('src/data/athlonixStage12Catalog.ts'),
  path.resolve('src/lib/athlonixStage12Pure.ts'),
  path.resolve('src/lib/athlonixStage12Service.ts'),
  path.resolve('src/components/modules/shared/Stage12CapabilityWorkbench.tsx'),
];
for (const filePath of stage12SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 12 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage12ServerIdx = serverSrc.indexOf('/api/stage12/catalog');
const stage13ServerIdx = serverSrc.indexOf('/api/stage13/catalog');
assert.ok(stage12ServerIdx > 0 && stage13ServerIdx > stage12ServerIdx, 'server.ts must expose /api/stage12/catalog before /api/stage13/catalog');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage12ServerIdx, stage13ServerIdx)),
  false,
  'Stage 12 backend routes must NOT invoke paid AI SDKs'
);

// 3. Five Deterministic Local Training Calculators
const hrsRes = evaluateProgramHoursMatrixPure({
  courseTitle: 'Dirección Técnica Juvenil',
  presencialHours: 20,
  practiceHours: 12,
  autonomousHours: 8,
  minAttendancePct: 75,
  modulesCount: 4,
  hasSyllabusAndRubric: true,
});
assert.equal(hrsRes.totalHours, 40);
assert.equal(hrsRes.syncPracticePct, 80);
assert.equal(hrsRes.minRequiredAttendanceHours, 24);
assert.equal(hrsRes.academicPublishReady, true);

const admWait = evaluateAdmissionAndWaitlistPure({
  cohortCode: 'COH-2026-01',
  maxCapacity: 30,
  confirmedCount: 30,
  diagnosticScorePct: 86,
  prereqsMet: true,
  docsVerified: true,
  baseFeeARS: 100000,
  scholarshipPct: 50,
});
assert.equal(admWait.cohortClosedByQuota, true);
assert.equal(admWait.admissionDecision, 'Lista de Espera por Cupo');
assert.equal(admWait.finalFeeARS, 50000);
assert.equal(admWait.suggestedCommission, 'Comisión Avanzada');

const admMinorBlocked = evaluateAdmissionAndWaitlistPure({
  cohortCode: 'COH-2026-01',
  maxCapacity: 30,
  confirmedCount: 15,
  diagnosticScorePct: 75,
  prereqsMet: true,
  docsVerified: true,
  isMinor: true,
  guardianConsentVerified: false,
  baseFeeARS: 100000,
  scholarshipPct: 0,
});
assert.equal(admMinorBlocked.admissionDecision, 'Bloqueado Consentimiento Menor');

const rubDropRes = evaluateCompetencyRubricAndDropoutPure({
  participantName: 'Federico Quiroga',
  rubricPresetName: STAGE12_COMPETENCY_RUBRICS[0].name,
  criterionScores: [80, 90, 80, 80],
  attendancePct: 68,
  pendingDeliverables: 3,
  daysInactive: 16,
  criticalSafetyErrors: 0,
});
assert.equal(rubDropRes.passedRubric, true);
assert.equal(rubDropRes.dropoutRiskTier, 'Alerta Deserción');
assert.equal(rubDropRes.triggeredRules.length, 3);

const seedsA = buildDevSeedStage12Records('inst_dev_a');
const credCheckDup = evaluateCredentialEligibilityAndVerifyPure({
  institutionId: 'inst_dev_a',
  participantName: 'Prof. Sofía Méndez',
  courseCode: 'CAP-DT-2026',
  cohortCode: 'COH-2026-01',
  attendancePct: 95,
  assessmentScorePct: 90,
  practiceApproved: true,
  isRevalidation: false,
  existingRecords: seedsA,
  lookupCode: 'CERT-ATHX-CAPDT-20814',
});
assert.equal(credCheckDup.duplicateBlocked, true);
assert.equal(credCheckDup.verificationResult.found, true);
assert.equal(credCheckDup.eligibleDocumentType, 'Certificado de Aprobación por Competencias');

const credAttendanceOnly = evaluateCredentialEligibilityAndVerifyPure({
  institutionId: 'inst_dev_a',
  participantName: 'Cursante Nuevo',
  courseCode: 'CAP-DT-2026',
  cohortCode: 'COH-2026-01',
  attendancePct: 88,
  assessmentScorePct: 50,
  practiceApproved: false,
  existingRecords: seedsA,
});
assert.equal(credAttendanceOnly.meetsAttendance, true);
assert.equal(credAttendanceOnly.meetsApproval, false);
assert.equal(credAttendanceOnly.eligibleDocumentType, 'Constancia de Asistencia (Sin Aprobación Evaluativa)');

const stfRes = evaluateStaffComplianceAndCenterKpisPure({
  roleTitle: STAGE12_MANDATORY_STAFF_MATRIX[0].roleTitle,
  completedMandatoryCount: 2,
  annualTrainingHoursDone: 18,
  annualTargetHours: 24,
  cohortEnrolled: 24,
  cohortCapacity: 30,
  cohortGraduated: 21,
  revenueARS: 2450000,
  costARS: 1120000,
  instructorSatisfaction5: 4.8,
});
assert.equal(stfRes.requiredMandatoryCount, 3);
assert.equal(stfRes.gapCount, 1);
assert.equal(stfRes.occupancyPct, 80);
assert.equal(stfRes.netMarginARS, 1330000);

// 4. Multi-Institution Isolation & RBAC + Derived Role (AX-02-098) Block
const seedsB = buildDevSeedStage12Records('inst_dev_b');
assert.notEqual(seedsA[0].institutionId, seedsB[0].institutionId);

const crossTenantAccess = evaluateStage12AccessPure(seedsA[0], {
  uid: 'user_b',
  institutionId: 'inst_dev_b',
  role: 'Administrador',
});
assert.equal(crossTenantAccess.allowed, false);

const derivedViewerAccess = evaluateStage12AccessPure(seedsA[0], {
  uid: 'ext_viewer',
  institutionId: 'inst_dev_a',
  role: 'Fisioterapeuta',
  ax02Code: 'AX-02-098',
});
assert.equal(derivedViewerAccess.allowed, false);
assert.equal(isDerivedViewerStage12Pure('AX-02-098'), true);
assert.equal(isLeadershipStage12Pure('Fisioterapeuta', 'AX-02-098'), false);
assert.equal(isClinicalTrainingAuthorizedStage12Pure('Fisioterapeuta', 'AX-02-041'), true);
assert.equal(isClinicalTrainingAuthorizedStage12Pure('Fisioterapeuta', 'AX-02-098'), false);

const kineCourseRec = {
  ...seedsA[0],
  ax12Code: 'AX-12-086',
  privacyTier: 'clinical_continuing_ed_restricted' as const,
};
const profOnKine = evaluateStage12AccessPure(kineCourseRec, {
  uid: 'coach_1',
  institutionId: 'inst_dev_a',
  role: 'Profesor',
});
assert.equal(profOnKine.allowed, false);

const kineOnKine = evaluateStage12AccessPure(kineCourseRec, {
  uid: 'kine_1',
  institutionId: 'inst_dev_a',
  role: 'Fisioterapeuta',
  ax02Code: 'AX-02-041',
});
assert.equal(kineOnKine.allowed, true);
assert.equal(kineOnKine.readOnly, false);

const studentOnLeadershipRec = evaluateStage12AccessPure(
  seedsA.find((r) => r.privacyTier === 'training_center_leadership_private')!,
  { uid: 'stu_1', institutionId: 'inst_dev_a', role: 'Alumno' }
);
assert.equal(studentOnLeadershipRec.allowed, false);

// 5. Validation Gates: Non-clinical block, clinical source/validator, minor consent, https, anti-duplication & attendance separation
const cap001 = getStage12Capability('AX-12-001')!;
const diagReject = validateStage12DraftPure({
  cap: cap001,
  payload: {
    courseCode: 'CAP-X',
    programTitle: 'Curso Prueba',
    competencyTrack: 'Entrenamiento',
    targetCompetencies: 'Emite diagnóstico médico automático para atletas.',
  },
  actorRole: 'Administrador',
  sedeName: 'Sede Central',
  disciplineOrService: 'Formación',
  responsibleName: 'Coord.',
});
assert.equal(diagReject.ok, false);

const cap087 = getStage12Capability('AX-12-087')!;
const nutritionMissingValidator = validateStage12DraftPure({
  cap: cap087,
  payload: {
    sessionTitle: 'Hidratación',
    bibliographicSource: 'Consenso IOC',
    estimationNote: 'Valores referenciales estimativos.',
    validatedByNutritionist: '',
  },
  actorRole: 'Nutricionista',
  sedeName: 'Sede Central',
  disciplineOrService: 'Nutrición',
  responsibleName: 'Lic. Romero',
});
assert.equal(nutritionMissingValidator.ok, false);

const nutritionValid = validateStage12DraftPure({
  cap: cap087,
  payload: {
    sessionTitle: 'Hidratación',
    bibliographicSource: 'Consenso IOC 2025',
    estimationNote: 'Valores estimados referenciales; guía educativa orientativa.',
    validatedByNutritionist: 'Lic. Clara Romero (MN 8412)',
  },
  actorRole: 'Nutricionista',
  sedeName: 'Sede Central',
  disciplineOrService: 'Nutrición',
  responsibleName: 'Lic. Romero',
});
assert.equal(nutritionValid.ok, true);
assert.equal(nutritionValid.clinicalSourceValidated, true);

const cap011 = getStage12Capability('AX-12-011')!;
const minorNoConsent = validateStage12DraftPure({
  cap: cap011,
  payload: {
    courseCode: 'CAP-JUV',
    applicantName: 'Lucía Fernández',
    experienceSummary: 'Entrenadora asistente junior.',
    motivationNote: 'Completar formación metodológica.',
  },
  actorRole: 'Alumno',
  sedeName: 'Sede Central',
  disciplineOrService: 'Formación',
  responsibleName: 'Admisión',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: false,
});
assert.equal(minorNoConsent.ok, false);

assert.equal(isHttpsMediaUrlStage12Pure('javascript:alert(1)'), false);
assert.equal(isHttpsMediaUrlStage12Pure('https://campus.athlonix.org/doc.pdf'), true);

const cap064 = getStage12Capability('AX-12-064')!;
const invalidApprovalWithoutExam = validateStage12DraftPure({
  cap: cap064,
  payload: {
    participantName: 'Lucas Pereyra',
    documentKind: 'Certificado de Aprobación por Competencias',
    attendancePct: 95,
    assessmentPassed: false,
  },
  actorRole: 'Administrador',
  sedeName: 'Sede Central',
  disciplineOrService: 'Certificación',
  responsibleName: 'Secretaría',
});
assert.equal(invalidApprovalWithoutExam.ok, false);

// 6. Workflow Transition, Lock, Additive Amendment, Batch Preview & Minimized Export
const unlockedSeed = seedsA[0];
const trRes = transitionStage12WorkflowPure({
  record: unlockedSeed,
  nextStatus: 'Revisión Académica',
  actorUid: 'dir_1',
  actorName: 'Dir. General',
  actorRole: 'Administrador',
});
assert.equal(trRes.ok, true);
assert.equal(trRes.record?.status, 'Revisión Académica');

const lkRes = closeAndLockStage12RecordPure({
  record: trRes.record!,
  actorUid: 'dir_1',
  actorName: 'Dir. General',
  actorRole: 'Administrador',
});
assert.equal(lkRes.ok, true);
assert.equal(lkRes.record?.isLocked, true);

const lockedTransAttempt = transitionStage12WorkflowPure({
  record: lkRes.record!,
  nextStatus: 'Borrador',
  actorUid: 'dir_1',
  actorName: 'Dir. General',
  actorRole: 'Administrador',
});
assert.equal(lockedTransAttempt.ok, false);

const amendRes = appendStage12CorrectionPure({
  record: lkRes.record!,
  actorUid: 'dir_1',
  actorName: 'Dir. General',
  actorRole: 'Administrador',
  reason: 'Actualización carga horaria cohorte',
  correctionText: 'Se aclara extensión de módulo práctico de 4h a 6h.',
});
assert.equal(amendRes.ok, true);
assert.equal(amendRes.record?.corrections.length, 1);

const logged = appendStage12AccessLogPure(amendRes.record!, {
  uid: 'dir_1',
  institutionId: 'inst_dev_a',
  role: 'Administrador',
}, 'LECTURA_PRUEBA');
assert.equal(logged.accessLogs.length, 1);

const batchPreview = buildStage12BatchPreviewPure({
  ax12Code: 'AX-12-073',
  actorRole: 'Administrador',
  rows: [
    {
      title: 'Inducción Seguridad Staff',
      sedeName: 'Sede Central',
      disciplineOrService: 'RRHH',
      responsibleName: 'RRHH',
      payload: {
        targetCohort: 'INT-Q4',
        departmentOrBranch: 'Sede Central',
        staffCount: 12,
        programTitle: 'Inducción Seguridad',
      },
    },
    {
      title: 'Fila con campo faltante',
      sedeName: 'Sede Central',
      disciplineOrService: 'RRHH',
      responsibleName: 'RRHH',
      payload: {
        departmentOrBranch: 'Sede Central',
      },
    },
  ],
});
assert.equal(batchPreview.totalRows, 2);
assert.equal(batchPreview.validCount, 1);
assert.equal(batchPreview.invalidCount, 1);

const coachExport = buildMinimizedStage12ExportPure(seedsA, {
  uid: 'coach_1',
  institutionId: 'inst_dev_a',
  role: 'Profesor',
});
assert.equal(
  coachExport.some((row) => row.codigo === 'AX-12-054' || row.codigo === 'AX-12-092' || row.codigo === 'AX-12-016'),
  false,
  'Minimized non-leadership export must omit tutoring/dropout and center leadership private tiers'
);

const analytics = computeStage12AnalyticsPure(seedsA);
assert.equal(analytics.capabilitiesTotal, 100);
assert.ok(analytics.totalRecords >= 7);
assert.equal(maskDniStage12Pure('34123456'), '••••456');
assert.equal(canWriteStage12RecordPure({ uid: 'p1', institutionId: 'inst_dev_a', role: 'Profesor' }, getStage12Capability('AX-12-059')!), false);
assert.equal(isTrainingStaffStage12Pure('Entrenador'), true);
assert.equal(STAGE12_LOCAL_ANALYTICS_NOTICE.includes('Cero APIs pagas de IA'), true);

// 7. Firestore FieldValue & Timestamp preservation regression check
const { sanitizeFirestoreValue } = await import('../src/lib/athlonixStage12Service');
const sanitizedDoc = sanitizeFirestoreValue({
  nested: { a: undefined, b: 'ok' },
  updatedAt: serverTimestamp(),
  createdAt: Timestamp.now(),
}) as Record<string, unknown>;
assert.equal(sanitizedDoc.updatedAt instanceof FieldValue, true, 'serverTimestamp() must remain a Firestore FieldValue');
assert.equal(sanitizedDoc.createdAt instanceof Timestamp, true, 'Timestamp must remain a Firestore Timestamp');
assert.deepEqual(sanitizedDoc.nested, { b: 'ok' });

console.log('ATHLONIX Stage 12 comprehensive unit & security verification passed (100/100 AX-12 functions).');
