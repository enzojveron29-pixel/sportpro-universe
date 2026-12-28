import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ATHLONIX_STAGE11_CAPABILITIES,
  ATHLONIX_STAGE11_CATEGORIES,
  STAGE11_CURRICULAR_LEVELS,
  STAGE11_DIRECTOR_ALERT_RULES,
  STAGE11_INCLUSION_DUA_STRATEGIES,
  STAGE11_LOCAL_ANALYTICS_NOTICE,
  STAGE11_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE11_RUBRIC_PRESETS,
  STAGE11_TERTIARY_CORRELATIVITY_PRESETS,
  getStage11AuditSummary,
  getStage11Capability,
} from '../src/data/athlonixStage11Catalog';
import {
  appendStage11AccessLogPure,
  appendStage11CorrectionPure,
  buildDevSeedStage11Records,
  buildMinimizedStage11ExportPure,
  buildStage11BatchPreviewPure,
  canWriteStage11RecordPure,
  closeAndLockStage11RecordPure,
  computeStage11AnalyticsPure,
  computeStage11DerivedMetricsPure,
  evaluateAcademicDirectorAlertsPure,
  evaluateCurricularComparatorPure,
  evaluateRubricAndTrajectoryPure,
  evaluateStage11AccessPure,
  evaluateStudentSupportAndInclusionPure,
  evaluateTertiaryCorrelativityAndCreditsPure,
  isDerivedViewerStage11Pure,
  isEducationStaffStage11Pure,
  isHttpsMediaUrlStage11Pure,
  isLeadershipStage11Pure,
  isOrientationOrSafeguardingStage11Pure,
  maskDniStage11Pure,
  sanitizeStage11RecordForViewerPure,
  transitionStage11WorkflowPure,
  validateStage11DraftPure,
  type Stage11Record,
} from '../src/lib/athlonixStage11Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-11 functions
assert.equal(ATHLONIX_STAGE11_CATEGORIES.length, 10, 'Must define exactly 10 Stage 11 categories (11.1..11.10)');
assert.equal(ATHLONIX_STAGE11_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 11 capabilities');
assert.ok(STAGE11_CURRICULAR_LEVELS.length >= 6);
assert.ok(STAGE11_RUBRIC_PRESETS.length >= 3);
assert.ok(STAGE11_TERTIARY_CORRELATIVITY_PRESETS.length >= 6);
assert.ok(STAGE11_INCLUSION_DUA_STRATEGIES.length >= 4);
assert.equal(STAGE11_DIRECTOR_ALERT_RULES.minAttendanceAlertPct, 75);

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-11-${String(i).padStart(3, '0')}`;
  const cap = getStage11Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE11_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE11_CATEGORIES) {
  const count = ATHLONIX_STAGE11_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage11AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.categoriesCount, 10);
assert.equal(audit.implementedNow, 100);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.ok(audit.parcial > 0 && audit.faltante > 0);

// 2. Zero Paid AI Guard across all Stage 11 files and server.ts Stage 11 routes
const stage11SourcePaths = [
  path.resolve('src/data/athlonixStage11Catalog.ts'),
  path.resolve('src/lib/athlonixStage11Pure.ts'),
  path.resolve('src/lib/athlonixStage11Service.ts'),
  path.resolve('src/components/modules/shared/Stage11CapabilityWorkbench.tsx'),
];
for (const filePath of stage11SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 11 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage11ServerIdx = serverSrc.indexOf('/api/stage11/catalog');
const stage12ServerIdx = serverSrc.indexOf('/api/stage12/catalog');
assert.ok(stage11ServerIdx > 0 && stage12ServerIdx > stage11ServerIdx, 'server.ts must expose /api/stage11/catalog before /api/stage12/catalog');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage11ServerIdx, stage12ServerIdx)),
  false,
  'Stage 11 backend routes must NOT invoke paid AI SDKs'
);

// 3. Five Deterministic Local Education Calculators
const curCmp = evaluateCurricularComparatorPure({
  subjectLabel: 'Matemática 3° A',
  plannedClasses: 20,
  taughtClasses: 14,
  plannedTopics: 10,
  taughtTopics: 6,
  recoveryWeeksAvailable: 2,
  deviationCause: 'Feriados y jornada institucional',
});
assert.equal(curCmp.classCoveragePct, 70);
assert.equal(curCmp.topicCoveragePct, 60);
assert.equal(curCmp.pendingTopics, 4);
assert.equal(curCmp.topicsPerRecoveryWeek, 2);
assert.equal(curCmp.status, 'Requiere plan de recuperación');

const rubRes = evaluateRubricAndTrajectoryPure({
  studentName: 'Sofía Valenzuela',
  presetName: 'Proyecto Interdisciplinario y Feria de Ciencias',
  criterionScores: [92, 88, 90, 94],
  previousPeriodAvgPct: 82,
  attendancePct: 95,
});
assert.equal(rubRes.finalScorePct, 91);
assert.equal(rubRes.achievementTier, 'Destacado');
assert.equal(rubRes.deltaPct, 9);
assert.ok(rubRes.narrativeSummary.includes('Sofía Valenzuela'));

const supportBlocked = evaluateStudentSupportAndInclusionPure({
  studentName: 'Tomás Benítez',
  attendancePct: 70,
  missingAssignments: 4,
  duaAxesSelected: ['Presentación', 'Evaluación'],
  guardianConsentVerified: false,
  isMinor: true,
});
assert.equal(supportBlocked.consentComplete, false);
assert.equal(supportBlocked.needsOrientationReview, true);
assert.equal(supportBlocked.readinessStatus, 'Bloqueado por falta de consentimiento legal');
assert.equal(supportBlocked.recommendedDuaStrategies.length, 2);

const supportActive = evaluateStudentSupportAndInclusionPure({
  studentName: 'Tomás Benítez',
  attendancePct: 88,
  missingAssignments: 1,
  duaAxesSelected: ['Presentación'],
  guardianConsentVerified: true,
  isMinor: true,
});
assert.equal(supportActive.consentComplete, true);
assert.equal(supportActive.readinessStatus, 'Acompañamiento pedagógico activo');

const corrRes = evaluateTertiaryCorrelativityAndCreditsPure({
  targetSubjectCode: 'PEF-301',
  regularSubjects: ['PEF-101', 'PEF-102', 'PEF-201'],
  approvedSubjects: ['PEF-101', 'PEF-102'],
  requiredCareerCredits: 64,
  practicumHoursDone: 50,
  practicumHoursRequired: 80,
});
assert.equal(corrRes.subjectCode, 'PEF-301');
assert.equal(corrRes.canEnrollCourse, true);
assert.equal(corrRes.canTakeFinalExam, true);
assert.equal(corrRes.earnedCredits, 14);
assert.equal(corrRes.practicumRemainingHours, 30);

const corrBlocked = evaluateTertiaryCorrelativityAndCreditsPure({
  targetSubjectCode: 'PEF-401',
  regularSubjects: ['PEF-101', 'PEF-201'],
  approvedSubjects: ['PEF-101'],
});
assert.equal(corrBlocked.canEnrollCourse, false);
assert.ok(corrBlocked.missingRegular.includes('PEF-302'));
assert.ok(corrBlocked.missingApproved.includes('PEF-301'));

const dirAlerts = evaluateAcademicDirectorAlertsPure({
  scopeLabel: '3° Año B · Turno Mañana',
  attendanceAvgPct: 72,
  curricularCoveragePct: 68,
  pendingTopicsCount: 4,
  daysSinceLastFeedback: 16,
  enrolledCount: 100,
  retainedCount: 94,
  promotedCount: 88,
});
assert.equal(dirAlerts.alertTier, 'Prioritario Dirección');
assert.equal(dirAlerts.riskScore, 100);
assert.equal(dirAlerts.triggeredRules.length, 4);
assert.equal(dirAlerts.retentionRatePct, 94);
assert.equal(dirAlerts.promotionRatePct, 88);

// 4. Multi-Institution Isolation, Multi-Role RBAC, Reserved Privacy & Minor Consent
const schoolSeeds = buildDevSeedStage11Records('inst_escuela_modelo');
const tertiarySeeds = buildDevSeedStage11Records('inst_terciario_sur');
assert.equal(schoolSeeds.length, 7);
assert.equal(tertiarySeeds.length, 7);
assert.ok(schoolSeeds[0].sedeName.includes('Colegio'));
assert.ok(tertiarySeeds[0].sedeName.includes('Terciario'));

assert.equal(isLeadershipStage11Pure('Presidente', 'AX-02-061'), true);
assert.equal(isEducationStaffStage11Pure('Profesor', 'AX-02-064'), true);
assert.equal(isOrientationOrSafeguardingStage11Pure('Fisioterapeuta', 'AX-02-066'), true);
assert.equal(isDerivedViewerStage11Pure('AX-02-098'), true);
assert.equal(isLeadershipStage11Pure('Presidente', 'AX-02-098'), false);

const capIncident = getStage11Capability('AX-11-055')!;
const capInclusion = getStage11Capability('AX-11-082')!;
const capDirectorClose = getStage11Capability('AX-11-100')!;
const capShared = getStage11Capability('AX-11-028')!;

assert.equal(canWriteStage11RecordPure({ uid: 'p1', institutionId: 'inst_escuela_modelo', role: 'Profesor', ax02Code: 'AX-02-064' }, capIncident), true);
assert.equal(canWriteStage11RecordPure({ uid: 'a1', institutionId: 'inst_escuela_modelo', role: 'Alumno' }, capIncident), false);
assert.equal(canWriteStage11RecordPure({ uid: 'p1', institutionId: 'inst_escuela_modelo', role: 'Profesor' }, capDirectorClose), false);
assert.equal(canWriteStage11RecordPure({ uid: 'd1', institutionId: 'inst_escuela_modelo', role: 'Presidente', ax02Code: 'AX-02-061' }, capDirectorClose), true);
assert.equal(canWriteStage11RecordPure({ uid: 'ro1', institutionId: 'inst_escuela_modelo', role: 'Administrador', ax02Code: 'AX-02-098' }, capShared), false);

const incRec = schoolSeeds.find((r) => r.ax11Code === 'AX-11-055')!;
const ppiRec = schoolSeeds.find((r) => r.ax11Code === 'AX-11-082')!;
const dirRec = schoolSeeds.find((r) => r.ax11Code === 'AX-11-092')!;
const trayRec = schoolSeeds.find((r) => r.ax11Code === 'AX-11-028')!;

// Cross-institution isolation
assert.equal(
  evaluateStage11AccessPure(incRec, { uid: 'dir_other', institutionId: 'inst_terciario_sur', role: 'Presidente' }).allowed,
  false,
  'Cross-institution access must always be denied'
);

// AX-02-098 derived external role blocked
assert.equal(
  evaluateStage11AccessPure(trayRec, { uid: 'ext_ro', institutionId: 'inst_escuela_modelo', role: 'Presidente', ax02Code: 'AX-02-098' }).allowed,
  false,
  'AX-02-098 external derived role must not access Stage 11 school records'
);

// Reserved coexistence incidents (AX-11-055) blocked for student/guardian, allowed for EOE/Profesor
assert.equal(
  evaluateStage11AccessPure(incRec, { uid: 'stu_valenzuela', institutionId: 'inst_escuela_modelo', role: 'Alumno' }).allowed,
  false
);
assert.equal(
  evaluateStage11AccessPure(incRec, { uid: 'uid_tutor_valenzuela', institutionId: 'inst_escuela_modelo', role: 'Usuario general' }).allowed,
  false
);
assert.equal(
  evaluateStage11AccessPure(incRec, { uid: 'eoe_1', institutionId: 'inst_escuela_modelo', role: 'Fisioterapeuta', ax02Code: 'AX-02-066' }).allowed,
  true
);

// Inclusion PPI (AX-11-082) allows verified guardian read-only, denies unrelated family or unconsented minor
assert.equal(
  evaluateStage11AccessPure(ppiRec, { uid: 'uid_tutor_benitez', institutionId: 'inst_escuela_modelo', role: 'Usuario general' }).allowed,
  true
);
assert.equal(
  evaluateStage11AccessPure(ppiRec, { uid: 'uid_tutor_benitez', institutionId: 'inst_escuela_modelo', role: 'Usuario general' }).readOnly,
  true
);
assert.equal(
  evaluateStage11AccessPure(ppiRec, { uid: 'uid_other_parent', institutionId: 'inst_escuela_modelo', role: 'Usuario general' }).allowed,
  false
);
assert.equal(
  evaluateStage11AccessPure({ ...ppiRec, guardianConsentVerified: false }, { uid: 'uid_tutor_benitez', institutionId: 'inst_escuela_modelo', role: 'Usuario general' }).allowed,
  false
);

// Non-clinical diagnostic rejection, HTTPS URL check & minor consent check
const clinicalReject = validateStage11DraftPure({
  cap: capInclusion,
  payload: {
    ppiScope: '4° Año',
    prioritizedGoals: 'Diagnóstico médico de TDAH con medicación indicada',
    reviewCycleDateISO: '2026-10-01',
    familyCoSigned: true,
  },
  actorRole: 'Fisioterapeuta',
  sedeName: 'Sede Colegio Central',
  disciplineOrService: 'EOE',
  responsibleName: 'Lic. Camila Paz',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: true,
});
assert.equal(clinicalReject.ok, false);

const badHttpUrl = validateStage11DraftPure({
  cap: capShared,
  payload: {
    periodLabel: '2° Trimestre',
    attendancePct: 92,
    competencyAvgPct: 86,
    descriptiveNarrative: 'Buen progreso en resolución de problemas.',
  },
  actorRole: 'Profesor',
  sedeName: 'Sede Colegio Central',
  disciplineOrService: 'Matemática',
  responsibleName: 'Prof. Elena Ríos',
  mediaUrl: 'http://insecure.example.com/archivo.pdf',
});
assert.equal(badHttpUrl.ok, false);
assert.equal(isHttpsMediaUrlStage11Pure('https://cdn.athlonix.app/portfolio.pdf'), true);
assert.equal(isHttpsMediaUrlStage11Pure('javascript:alert(1)'), false);

const minorMissingConsent = validateStage11DraftPure({
  cap: capInclusion,
  payload: {
    ppiScope: '3° Año A',
    prioritizedGoals: 'Consignas claras y lectura fácil',
    reviewCycleDateISO: '2026-09-20',
    familyCoSigned: true,
  },
  actorRole: 'Profesor',
  sedeName: 'Sede Colegio Central',
  disciplineOrService: 'Inclusión',
  responsibleName: 'Lic. Paz',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: false,
});
assert.equal(minorMissingConsent.ok, false);

// 5. Workflow Transitions, Lock Immutability, Additive Amendments, Access Log, Batch Preview & Minimized Export
const trans = transitionStage11WorkflowPure({
  record: dirRec,
  nextStatus: 'Seguimiento',
  actorUid: 'dir_1',
  actorName: 'Director R. Salas',
  actorRole: 'Presidente',
  actorAx02Code: 'AX-02-061',
});
assert.equal(trans.ok, true);
assert.equal(trans.record?.status, 'Seguimiento');

const locked = closeAndLockStage11RecordPure({
  record: trans.record!,
  actorUid: 'dir_1',
  actorName: 'Director R. Salas',
  actorRole: 'Presidente',
  actorAx02Code: 'AX-02-061',
});
assert.equal(locked.ok, true);
assert.equal(locked.record?.isLocked, true);

const blockedAfterLock = transitionStage11WorkflowPure({
  record: locked.record!,
  nextStatus: 'Borrador',
  actorUid: 'dir_1',
  actorName: 'Director R. Salas',
  actorRole: 'Presidente',
});
assert.equal(blockedAfterLock.ok, false);

const amended = appendStage11CorrectionPure({
  record: locked.record!,
  actorUid: 'dir_1',
  actorName: 'Director R. Salas',
  actorRole: 'Presidente',
  reason: 'Aclaración de mesa de tutoría',
  correctionText: 'Se incorpora jornada de intensificación presencial en noviembre.',
});
assert.equal(amended.ok, true);
assert.equal(amended.record?.corrections.length, 1);

const logged = appendStage11AccessLogPure(
  amended.record!,
  { uid: 'dir_1', institutionId: 'inst_escuela_modelo', role: 'Presidente' },
  'LECTURA_PRUEBA'
);
assert.equal(logged.accessLogs.length, 1);

const batchPreview = buildStage11BatchPreviewPure({
  ax11Code: 'AX-11-011',
  actorRole: 'Profesor',
  rows: [
    {
      title: 'Clase #19 Matemática',
      sedeName: 'Sede Colegio Central',
      disciplineOrService: 'Matemática 3° A',
      responsibleName: 'Prof. Elena Ríos',
      payload: {
        classDateISO: '2026-09-12',
        courseLabel: '3° Año A',
        classNumber: 19,
        topicTitle: 'Funciones lineales y representación gráfica',
        classObservation: 'Resolución guiada en parejas.',
      },
    },
    {
      title: 'Registro clínico indebido',
      payload: {
        classDateISO: '2026-09-12',
        courseLabel: '3° Año A',
        classNumber: 20,
        topicTitle: 'Diagnóstico médico y medicación indicada',
      },
    },
  ],
});
assert.equal(batchPreview.totalRows, 2);
assert.equal(batchPreview.validCount, 1);
assert.equal(batchPreview.invalidCount, 1);

assert.equal(maskDniStage11Pure('45890123'), '••••123');
const sanitized = sanitizeStage11RecordForViewerPure(
  { ...trayRec, studentDniMasked: maskDniStage11Pure('45890123') } as Stage11Record,
  { uid: 'stu_valenzuela', institutionId: 'inst_escuela_modelo', role: 'Alumno' }
);
assert.ok(sanitized);

const exported = buildMinimizedStage11ExportPure(schoolSeeds, {
  uid: 'stu_1',
  institutionId: 'inst_escuela_modelo',
  role: 'Alumno',
});
assert.equal(exported.some((row) => row.codigo === 'AX-11-055'), false, 'Reserved incidents must not appear in student export');
assert.equal(exported.some((row) => row.codigo === 'AX-11-092'), false, 'Director alerts must not appear in student export');

const derived = computeStage11DerivedMetricsPure('AX-11-010', {
  subjectPeriod: 'Física 4°',
  plannedClasses: 20,
  taughtClasses: 14,
  plannedTopics: 10,
  taughtTopics: 6,
});
assert.equal(derived.severity, 'alert');

const analytics = computeStage11AnalyticsPure(schoolSeeds);
assert.equal(analytics.totalRecords, 7);
assert.equal(analytics.capabilitiesTotal, 100);
assert.ok(STAGE11_NON_CLINICAL_BOUNDARY_NOTICE.length > 40);
assert.ok(STAGE11_LOCAL_ANALYTICS_NOTICE.length > 40);

console.log('ATHLONIX Stage 11 (AX-11-001..AX-11-100) tests passed successfully!');
