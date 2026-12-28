import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FieldValue, Timestamp, serverTimestamp } from 'firebase/firestore';
import { inferOrgProfileFromInstitution } from '../src/data/athlonixOrgCatalog';
import {
  ATHLONIX_STAGE13_CAPABILITIES,
  ATHLONIX_STAGE13_CATEGORIES,
  STAGE13_LOCAL_ANALYTICS_NOTICE,
  STAGE13_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage13AuditSummary,
  getStage13Capability,
} from '../src/data/athlonixStage13Catalog';
import {
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE13,
  appendStage13AccessLogPure,
  appendStage13CorrectionPure,
  buildDevSeedStage13Records,
  buildStage13BatchPreviewPure,
  canWriteStage13RecordPure,
  closeAndLockStage13RecordPure,
  computeStage13AnalyticsPure,
  evaluateArtisticPedagogyAndRetentionPure,
  evaluateAuditionRubricAndTiesPure,
  evaluatePracticeConditioningVocalPure,
  evaluateRehearsalRunSheetAndShowcasePure,
  evaluateStage13AccessPure,
  evaluateWardrobeLoansAndBudgetPure,
  isArtisticFacultyStage13Pure,
  isDerivedViewerStage13Pure,
  isHttpsMediaUrlStage13Pure,
  isLeadershipStage13Pure,
  mapStage13RecordToMinimizedExportRowPure,
  maskDniStage13Pure,
  sanitizeStage13RecordForViewerPure,
  transitionStage13WorkflowPure,
  validateStage13DraftPure,
} from '../src/lib/athlonixStage13Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-13 functions
assert.equal(ATHLONIX_STAGE13_CATEGORIES.length, 10, 'Must define exactly 10 Stage 13 categories (13.1..13.10)');
assert.equal(ATHLONIX_STAGE13_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 13 capabilities');
assert.ok(STAGE13_NON_CLINICAL_BOUNDARY_NOTICE.includes('no emite diagnósticos médicos'));
assert.ok(STAGE13_LOCAL_ANALYTICS_NOTICE.includes('sin IA paga'));

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-13-${String(i).padStart(3, '0')}`;
  const cap = getStage13Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE13_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE13_CATEGORIES) {
  const count = ATHLONIX_STAGE13_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage13AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente, 0);
assert.equal(audit.parcial, 28);
assert.equal(audit.faltante, 72);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);

// 2. Adaptive Institution Profile Selection for Artistic Institutions (SEC-ART)
const danceProfile = inferOrgProfileFromInstitution({ name: 'Academia de Danza Vanguardia', rubro: 'Ballet y Contemporáneo' });
assert.equal(danceProfile.sectorId, '1.6');
assert.equal(danceProfile.code, 'AX-01-051');
const musicProfile = inferOrgProfileFromInstitution({ name: 'Conservatorio de Música del Sur' });
assert.equal(musicProfile.sectorId, '1.6');
assert.equal(musicProfile.code, 'AX-01-052');
const theaterProfile = inferOrgProfileFromInstitution({ name: 'Escuela de Teatro y Centro Cultural Municipal' });
assert.equal(theaterProfile.sectorId, '1.6');
assert.equal(theaterProfile.code, 'AX-01-053');

// 3. Zero Paid AI Guard across all Stage 13 files and server.ts Stage 13 routes
const stage13SourcePaths = [
  path.resolve('src/data/athlonixStage13Catalog.ts'),
  path.resolve('src/lib/athlonixStage13Pure.ts'),
  path.resolve('src/lib/athlonixStage13Service.ts'),
  path.resolve('src/components/modules/shared/Stage13CapabilityWorkbench.tsx'),
];
for (const filePath of stage13SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 13 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage13ServerIdx = serverSrc.indexOf('/api/stage13/catalog');
const stage14ServerIdx = serverSrc.indexOf('/api/stage14/catalog');
assert.ok(stage13ServerIdx > 0 && stage14ServerIdx > stage13ServerIdx, 'server.ts must expose /api/stage13/catalog before /api/stage14/catalog');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage13ServerIdx, stage14ServerIdx)),
  false,
  'Stage 13 backend routes must NOT invoke paid AI SDKs'
);

// 4. Five Deterministic Local Artistic Calculators
const vocalRes = evaluatePracticeConditioningVocalPure({
  disciplineLabel: 'Canto Popular & Lírico',
  practiceHoursWeek: 8,
  rehearsalHoursWeek: 7,
  restDaysPerWeek: 1,
  perceivedFatigue1to10: 8,
  hoarsenessOrPainFlag: true,
  isMinor: true,
});
assert.equal(vocalRes.totalLoadHours, 15);
assert.equal(vocalRes.maxRecommendedHours, 12);
assert.equal(vocalRes.healthReferralRecommended, true);
assert.equal(vocalRes.severity, 'alert');
assert.ok(vocalRes.warnings.length >= 3);

const auditionRes = evaluateAuditionRubricAndTiesPure({
  productionTitle: 'Festival Arte Vanguardia 2026',
  passingScorePct: 75,
  openSlots: 2,
  candidates: [
    { candidateCode: 'POST-01', candidateName: 'Sofía Navarro', jurorScores: [90, 90, 90], techniquePct: 91 },
    { candidateCode: 'POST-02', candidateName: 'Julián Acosta', jurorScores: [90, 90, 90], techniquePct: 88 },
    { candidateCode: 'POST-03', candidateName: 'Mateo Ferreyra', jurorScores: [62, 84, 70], techniquePct: 72 },
  ],
});
assert.equal(auditionRes.tieDetected, true);
assert.equal(auditionRes.highSpreadDetected, true);
assert.equal(auditionRes.ranking[0].selectionBand, '2da Ronda (Empate)');
assert.equal(auditionRes.ranking[2].needsDeliberationReview, true);

const runSheetRes = evaluateRehearsalRunSheetAndShowcasePure({
  productionTitle: 'Gala Anual',
  intermissionMin: 15,
  venueCapacity: 200,
  ticketsIssued: 215,
  numbers: [
    { order: 1, title: 'Apertura Ballet', durationMin: 12, castTag: 'Elenco A', cueVerified: true },
    { order: 2, title: 'Dúo Contemporáneo', durationMin: 8, castTag: 'Elenco A', cueVerified: false },
  ],
});
assert.equal(runSheetRes.totalShowMinutes, 35);
assert.equal(runSheetRes.quickChangeAlerts.length, 1);
assert.equal(runSheetRes.unverifiedCues.length, 1);
assert.equal(runSheetRes.overCapacity, true);
assert.equal(runSheetRes.severity, 'alert');

const wardrobeRes = evaluateWardrobeLoansAndBudgetPure({
  productionTitle: 'Obra El Jardín',
  allocatedBudgetARS: 500000,
  costumeSpendARS: 430000,
  laundryAndRepairARS: 95000,
  instrumentsTotal: 14,
  instrumentsOverdue: 2,
  castNeedingWardrobe: 20,
  wardrobeReadyCount: 16,
});
assert.equal(wardrobeRes.totalSpendARS, 525000);
assert.equal(wardrobeRes.varianceARS, -25000);
assert.equal(wardrobeRes.wardrobeCoveragePct, 80);
assert.equal(wardrobeRes.severity, 'alert');
assert.equal(wardrobeRes.alerts.length, 3);

const pedagogyRes = evaluateArtisticPedagogyAndRetentionPure({
  scopeLabel: 'Ciclo Lectivo 2026',
  enrolledStart: 100,
  retainedEnd: 74,
  scholarshipStudents: 20,
  scholarshipRetained: 18,
  eligibleCastStudents: 40,
  studentsWithFeaturedRole: 20,
  curricularObjectivesPlanned: 10,
  curricularObjectivesCompleted: 7,
});
assert.equal(pedagogyRes.retentionPct, 74);
assert.equal(pedagogyRes.scholarshipRetentionPct, 90);
assert.equal(pedagogyRes.rotationEquityPct, 50);
assert.equal(pedagogyRes.pedagogicalCoherencePct, 70);
assert.equal(pedagogyRes.severity, 'warning');
assert.equal(pedagogyRes.alerts.length, 3);

// 5. Multi-Institution Isolation & Multi-Role RBAC + Jury/Wardrobe Privacy + AX-02-098 Block
const seedsA = buildDevSeedStage13Records('inst_club_arte_vanguardia');
const seedsB = buildDevSeedStage13Records('inst_conservatorio_danza_sur');
assert.notEqual(seedsA[0].institutionId, seedsB[0].institutionId);

const crossTenant = evaluateStage13AccessPure(seedsA[0], {
  uid: 'admin_b',
  institutionId: 'inst_conservatorio_danza_sur',
  role: 'Administrador',
});
assert.equal(crossTenant.allowed, false);

const derivedViewer = evaluateStage13AccessPure(seedsA[0], {
  uid: 'ext_viewer',
  institutionId: 'inst_club_arte_vanguardia',
  role: 'Fisioterapeuta',
  ax02Code: 'AX-02-098',
});
assert.equal(derivedViewer.allowed, false);
assert.equal(isDerivedViewerStage13Pure('AX-02-098'), true);
assert.equal(isLeadershipStage13Pure('Administrador', 'AX-02-098'), false);
assert.equal(isArtisticFacultyStage13Pure('Profesor', 'AX-02-072'), true);

const juryRec = seedsA.find((r) => r.ax13Code === 'AX-13-054')!;
assert.equal(
  evaluateStage13AccessPure(juryRec, { uid: 'uid_alumno_1', institutionId: 'inst_club_arte_vanguardia', role: 'Alumno' }).allowed,
  false,
  'Students must never read jury_deliberation_private (AX-13-054)'
);
assert.equal(
  evaluateStage13AccessPure(juryRec, { uid: 'dir_1', institutionId: 'inst_club_arte_vanguardia', role: 'Director Técnico (DT)', ax02Code: 'AX-02-071' }).allowed,
  true
);

const wardrobeRec = seedsA.find((r) => r.ax13Code === 'AX-13-071')!;
assert.equal(
  evaluateStage13AccessPure(wardrobeRec, { uid: 'uid_otro_alumno', institutionId: 'inst_club_arte_vanguardia', role: 'Alumno' }).allowed,
  false,
  'Other peers must not read restricted wardrobe measurements (AX-13-071)'
);
assert.equal(
  evaluateStage13AccessPure(wardrobeRec, { uid: 'uid_alumno_1', institutionId: 'inst_club_arte_vanguardia', role: 'Alumno' }).allowed,
  true,
  'Titular artist can read own wardrobe measurements'
);
assert.equal(
  evaluateStage13AccessPure(wardrobeRec, { uid: 'uid_tutor_1', institutionId: 'inst_club_arte_vanguardia', role: 'Familiar/Tutor', ax02Code: 'AX-02-091' }).allowed,
  true,
  'Verified guardian can read ward wardrobe measurements'
);

const sanitizedJuryForFaculty = sanitizeStage13RecordForViewerPure(juryRec, {
  uid: 'prof_1',
  institutionId: 'inst_club_arte_vanguardia',
  role: 'Profesor',
});
assert.ok(sanitizedJuryForFaculty?.payload.privateJuryNotes);

// 6. Validation Gates: Non-Clinical Prohibition, Minor Consent, Media URL & Permissions
assert.equal(FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE13.test('Se indica diagnóstico médico y prescripción clínica automática'), true);

const cap030 = getStage13Capability('AX-13-030')!;
const clinicalReject = validateStage13DraftPure({
  cap: cap030,
  payload: {
    artistName: 'Valentina Ruiz',
    pedagogicalSource: 'Manual de Higiene Vocal Docente (Uso Educativo No Clínico)',
    hygieneRecommendation: 'Prescripción médica y tratamiento farmacológico por disfonía.',
  },
  actorRole: 'Profesor',
  sedeName: 'Sede Central',
  disciplineOrService: 'Canto Popular & Lírico',
  responsibleName: 'Prof. Vocal',
});
assert.equal(clinicalReject.ok, false);

const missingSourceReject = validateStage13DraftPure({
  cap: cap030,
  payload: {
    artistName: 'Valentina Ruiz',
    pedagogicalSource: '',
    hygieneRecommendation: 'Calentamiento progresivo de 10 minutos.',
  },
  actorRole: 'Profesor',
  sedeName: 'Sede Central',
  disciplineOrService: 'Canto Popular & Lírico',
  responsibleName: 'Prof. Vocal',
});
assert.equal(missingSourceReject.ok, false);

const cap089 = getStage13Capability('AX-13-089')!;
const minorImageNoConsent = validateStage13DraftPure({
  cap: cap089,
  payload: {
    productionTitle: 'Gala Primavera',
    mediaTitle: 'Video Final',
    consentVerifiedRef: 'Pendiente',
  },
  actorRole: 'Director Técnico (DT)',
  sedeName: 'Sede Central',
  disciplineOrService: 'Danza Clásica',
  responsibleName: 'Dirección',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: false,
});
assert.equal(minorImageNoConsent.ok, false);

assert.equal(isHttpsMediaUrlStage13Pure('javascript:alert(1)'), false);
assert.equal(isHttpsMediaUrlStage13Pure('https://cdn.athlonix.org/gala-2026.mp4'), true);

const cap091 = getStage13Capability('AX-13-091')!;
assert.equal(canWriteStage13RecordPure({ uid: 'alu_1', institutionId: 'inst_club_arte_vanguardia', role: 'Alumno' }, cap091), false);
assert.equal(canWriteStage13RecordPure({ uid: 'dir_1', institutionId: 'inst_club_arte_vanguardia', role: 'Administrador' }, cap091), true);

// 7. Workflow Transition, Lock, Additive Amendment, Batch Preview, Minimized Export & Analytics
const unlockedRec = seedsA[0];
const trRes = transitionStage13WorkflowPure({
  record: unlockedRec,
  nextStatus: 'Validado',
  actorUid: 'prof_1',
  actorName: 'Mtra. Laura Paz',
  actorRole: 'Profesor',
});
assert.equal(trRes.ok, true);
assert.equal(trRes.record?.status, 'Validado');

const lockRes = closeAndLockStage13RecordPure({
  record: trRes.record!,
  actorUid: 'dir_1',
  actorName: 'Dir. Martín Sosa',
  actorRole: 'Director Técnico (DT)',
  actorAx02Code: 'AX-02-071',
});
assert.equal(lockRes.ok, true);
assert.equal(lockRes.record?.isLocked, true);

const blockedTransitionAfterLock = transitionStage13WorkflowPure({
  record: lockRes.record!,
  nextStatus: 'Borrador',
  actorUid: 'dir_1',
  actorName: 'Dir. Martín Sosa',
  actorRole: 'Director Técnico (DT)',
});
assert.equal(blockedTransitionAfterLock.ok, false);

const amendRes = appendStage13CorrectionPure({
  record: lockRes.record!,
  actorUid: 'dir_1',
  actorName: 'Dir. Martín Sosa',
  actorRole: 'Director Técnico (DT)',
  reason: 'Revisión de eje en barra',
  correctionText: 'Se deja constancia aditiva de mejora técnica en desplazamiento lateral.',
});
assert.equal(amendRes.ok, true);
assert.equal(amendRes.record?.corrections.length, 1);

const logged = appendStage13AccessLogPure(
  amendRes.record!,
  { uid: 'dir_1', institutionId: 'inst_club_arte_vanguardia', role: 'Director Técnico (DT)' },
  'EXPORT_MINIMIZADO'
);
assert.equal(logged.accessLogs.length, 1);

const batchPreview = buildStage13BatchPreviewPure([
  { artistName: 'Lucía Molina', disciplineOrService: 'Danza Clásica', isMinor: true, guardianVerified: true, guardianConsentVerified: true },
  { artistName: 'Tomás Díaz', disciplineOrService: 'Teatro', isMinor: true, guardianVerified: true, guardianConsentVerified: false },
]);
assert.equal(batchPreview.totalRows, 2);
assert.equal(batchPreview.validRows.length, 1);
assert.equal(batchPreview.invalidRows.length, 1);

const csvRow = mapStage13RecordToMinimizedExportRowPure(seedsA[0]);
assert.equal(csvRow.codigo, 'AX-13-001');
assert.equal((csvRow as Record<string, unknown>).artistDniMasked, undefined);

const analytics = computeStage13AnalyticsPure(seedsA);
assert.equal(analytics.totalRecords, 5);
assert.equal(analytics.lockedCount, 1);
assert.equal(analytics.minorConsentOkCount, 2);
assert.equal(analytics.nonClinicalCount, 1);
assert.equal(maskDniStage13Pure('45982311'), '••••311');

// 8. Firestore FieldValue & Timestamp preservation regression check
const { sanitizeFirestoreValueStage13 } = await import('../src/lib/athlonixStage13Service');
const sanitizedDoc = sanitizeFirestoreValueStage13({
  nested: { a: undefined, b: 'ok' },
  updatedAt: serverTimestamp(),
  createdAt: Timestamp.now(),
}) as Record<string, unknown>;
assert.equal(sanitizedDoc.updatedAt instanceof FieldValue, true, 'serverTimestamp() must remain a Firestore FieldValue');
assert.equal(sanitizedDoc.createdAt instanceof Timestamp, true, 'Timestamp must remain a Firestore Timestamp');
assert.deepEqual(sanitizedDoc.nested, { b: 'ok' });

console.log('ATHLONIX Stage 13 comprehensive unit & security verification passed (100/100 AX-13 functions).');
