import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ATHLONIX_STAGE10_CAPABILITIES,
  ATHLONIX_STAGE10_CATEGORIES,
  STAGE10_CYCLING_PROFILES,
  STAGE10_DANCE_FORMATS,
  STAGE10_FUNCTIONAL_STATIONS,
  STAGE10_PILATES_REPERTOIRE,
  STAGE10_STUDIO_LAYOUT_STANDARDS,
  STAGE10_YOGA_ASANAS,
  getStage10AuditSummary,
  getStage10Capability,
} from '../src/data/athlonixStage10Catalog';
import {
  STAGE10_LOCAL_ANALYTICS_NOTICE,
  STAGE10_NON_CLINICAL_BOUNDARY_NOTICE,
  appendStage10CorrectionPure,
  buildDanceChoreoSegmentsPure,
  buildDevSeedStage10Records,
  buildIndoorCyclingProfilePure,
  buildMinimizedStage10ExportPure,
  buildPilatesAndYogaSequencePure,
  buildStage10BatchPreviewPure,
  canWriteStage10RecordPure,
  closeAndLockStage10RecordPure,
  computeStage10AnalyticsPure,
  computeStage10DerivedMetricsPure,
  designFunctionalCircuitAndRotationPure,
  evaluateStage10AccessPure,
  evaluateStudioClassProfitabilityAndRetentionPure,
  evaluateStudioRoomCapacityAndLayoutPure,
  findSubstituteAndWaitlistAlternativesPure,
  isDerivedViewerStage10Pure,
  isHttpsMediaUrlStage10Pure,
  isInstructorOrStaffStage10Pure,
  isLeadershipStage10Pure,
  maskDniStage10Pure,
  sanitizeStage10RecordForViewerPure,
  transitionStage10WorkflowPure,
  validateStage10DraftPure,
  type Stage10Record,
} from '../src/lib/athlonixStage10Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-10 functions
assert.equal(ATHLONIX_STAGE10_CATEGORIES.length, 10, 'Must define exactly 10 Stage 10 categories (10.1..10.10)');
assert.equal(ATHLONIX_STAGE10_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 10 capabilities');
assert.ok(STAGE10_PILATES_REPERTOIRE.length >= 6);
assert.ok(STAGE10_YOGA_ASANAS.length >= 6);
assert.ok(STAGE10_CYCLING_PROFILES.length >= 2);
assert.ok(STAGE10_FUNCTIONAL_STATIONS.length >= 5);
assert.ok(STAGE10_DANCE_FORMATS.length >= 4);
assert.ok(STAGE10_STUDIO_LAYOUT_STANDARDS.length >= 5);

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-10-${String(i).padStart(3, '0')}`;
  const cap = getStage10Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE10_CAPABILITIES`);
  assert.equal(cap.code, code);
  assert.equal(cap.number, i);
  assert.ok(!seenCodes.has(code), `Duplicate capability code: ${code}`);
  seenCodes.add(code);
  assert.ok(cap.title.length >= 4, `${code} must have a valid title`);
  assert.ok(cap.hostModuleId.length >= 3, `${code} must map to a host module`);
  assert.ok(cap.auditEvidence.trim().length >= 8, `${code} must include audit evidence`);
  assert.ok(cap.fields.length >= 1, `${code} must define structured fields`);
  assert.ok(cap.workflowStates.length >= 1, `${code} must define workflow states`);
}

for (const cat of ATHLONIX_STAGE10_CATEGORIES) {
  const count = ATHLONIX_STAGE10_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage10AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.implementedAfterStage10, 100);
assert.equal(audit.pending, 0);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.ok(audit.parcial > 0 && audit.faltante > 0);

// 2. Zero Paid AI Guard across all Stage 10 source files and server.ts Stage 10 block
const stage10SourcePaths = [
  path.resolve('src/data/athlonixStage10Catalog.ts'),
  path.resolve('src/lib/athlonixStage10Pure.ts'),
  path.resolve('src/lib/athlonixStage10Service.ts'),
  path.resolve('src/components/modules/shared/Stage10CapabilityWorkbench.tsx'),
];
for (const filePath of stage10SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 10 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage10ServerIdx = serverSrc.indexOf('/api/stage10/catalog');
const stage11ServerIdx = serverSrc.indexOf('/api/stage11/catalog');
assert.ok(stage10ServerIdx > 0 && stage11ServerIdx > stage10ServerIdx, 'server.ts must expose /api/stage10/catalog before /api/stage11/catalog');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage10ServerIdx, stage11ServerIdx)),
  false,
  'Stage 10 backend section must NOT invoke paid AI SDKs'
);

// 3. Deterministic Studio Calculators
const pilatesRes = buildPilatesAndYogaSequencePure({
  modality: 'Pilates Reformer',
  level: 'Inicial',
  durationMin: 50,
  propsAvailable: ['Aro mágico', 'Pelota blanda'],
  discomfortDeclared: true,
});
assert.equal(pilatesRes.totalDurationMin, 50);
assert.ok(pilatesRes.blocks.length >= 3);
assert.equal(pilatesRes.healthReferralRecommended, true);
assert.ok(pilatesRes.safetyBoundaryNote.includes('Salud'));

const yogaChairRes = buildPilatesAndYogaSequencePure({
  modality: 'Yoga en Silla',
  level: 'Inicial',
  durationMin: 45,
  propsAvailable: ['Bloque', 'Silla'],
  discomfortDeclared: false,
});
assert.equal(yogaChairRes.modality, 'Yoga en Silla');
assert.ok(yogaChairRes.blocks.some((b) => b.apparatusOrStyle === 'Yoga en Silla'));

const cycRes = buildIndoorCyclingProfilePure({
  profileId: 'cyc_alpine_climb',
  durationMin: 50,
  baseFtpWatts: 200,
  participantLevel: 'Intermedio',
  bikeCount: 22,
});
assert.ok(cycRes.estimatedKcal > 150);
assert.equal(cycRes.blocks.length, 5);
assert.ok(cycRes.blocks.every((b) => b.targetWatts > 80));

const fnRes = designFunctionalCircuitAndRotationPure({
  stationCount: 5,
  rounds: 4,
  workSec: 40,
  restSec: 20,
  participantsCount: 14,
  zoneAreaM2: 65,
  missingEquipmentKeyword: 'Kettlebell',
});
assert.equal(fnRes.stationCount, 5);
assert.equal(fnRes.rounds, 4);
assert.equal(fnRes.workRestRatio, '2:1');
assert.ok(fnRes.stationsPlan[0].substituteApplied.startsWith('Sustituido'));
assert.equal(fnRes.spaceSafetyOk, true);

const danceRes = buildDanceChoreoSegmentsPure({
  title: 'Latino Mix',
  rhythmStyle: 'Ritmos Latinos / Mix Urbano',
  bpm: 132,
  durationMin: 50,
  difficulty: 'Intermedia',
});
assert.ok(danceRes.totalBlocks32Count > 150);
assert.equal(danceRes.segments.length, 4);

const roomRes = evaluateStudioRoomCapacityAndLayoutPure({
  roomTypeId: 'pilates_reformer',
  widthM: 8,
  lengthM: 10,
  requestedSpots: 10,
});
assert.equal(roomRes.areaM2, 80);
assert.equal(roomRes.recommendedMaxCapacity, 11);
assert.equal(roomRes.withinSafeCapacity, true);

const subRes = findSubstituteAndWaitlistAlternativesPure({
  discipline: 'Pilates Reformer',
  preferredWindow: '19:00',
  instructorAssignedWeeklyHours: 18,
  instructorMaxCapHours: 16,
  candidateInstructors: [
    { name: 'Prof. Lucía Ávalos', disciplines: ['Pilates Reformer'], weeklyHours: 10, maxCap: 16 },
    { name: 'Inst. Pedro Paz', disciplines: ['Ciclismo Indoor'], weeklyHours: 15, maxCap: 15 },
  ],
  availableAlternativeSlots: [
    { id: 's1', title: 'Pilates Reformer 20:00', discipline: 'Pilates Reformer', window: '20:00', freeSpots: 2 },
  ],
});
assert.equal(subRes.capStatus, 'Tope alcanzado');
assert.equal(subRes.eligibleSubstitutes.length, 1);
assert.equal(subRes.eligibleSubstitutes[0].name, 'Prof. Lucía Ávalos');
assert.equal(subRes.recommendedAlternativeSlots.length, 1);

const profRes = evaluateStudioClassProfitabilityAndRetentionPure({
  classFormat: 'Pilates Reformer',
  avgAttendees: 8,
  capacity: 8,
  feePerAttendeeArs: 9500,
  instructorCostArs: 16500,
  propWearCostArs: 2800,
});
assert.equal(profRes.grossRevenueArs, 76000);
assert.equal(profRes.netMarginArs, 56700);
assert.equal(profRes.occupancyPct, 100);
assert.equal(profRes.healthSignal, 'Rentable y Sano');

// 4. Institutional Isolation, Multi-Role RBAC, Redaction, Non-Clinical, HTTPS Media & Minor Consent
const capProfit = getStage10Capability('AX-10-094')!; // studio_leadership_private
const capShared = getStage10Capability('AX-10-063')!; // studio_member_shared

assert.equal(isLeadershipStage10Pure('Dueño de Gimnasio'), true);
assert.equal(isInstructorOrStaffStage10Pure('Profesor'), true);
assert.equal(isDerivedViewerStage10Pure('AX-02-098'), true);
assert.equal(isLeadershipStage10Pure('Administrador', 'AX-02-098'), false);
assert.equal(
  canWriteStage10RecordPure({ uid: 'u1', institutionId: 'inst_a', role: 'Dueño de Gimnasio' }, capProfit),
  true
);
assert.equal(
  canWriteStage10RecordPure({ uid: 'u2', institutionId: 'inst_a', role: 'Profesor' }, capProfit),
  false
);
assert.equal(
  canWriteStage10RecordPure({ uid: 'u3', institutionId: 'inst_a', role: 'Administrador', ax02Code: 'AX-02-098' }, capShared),
  false
);

const seeds = buildDevSeedStage10Records('inst_dev_apex_gym');
assert.equal(seeds.length, 10);

const profitRec = seeds.find((r) => r.ax10Code === 'AX-10-094')!;
assert.equal(
  evaluateStage10AccessPure(profitRec, { uid: 'u_other', institutionId: 'inst_dev_club_beta', role: 'Dueño de Gimnasio' }).allowed,
  false,
  'Cross-institution access must always be denied'
);
assert.equal(
  evaluateStage10AccessPure(profitRec, { uid: 'u_prof', institutionId: 'inst_dev_apex_gym', role: 'Profesor' }).allowed,
  false,
  'Instructors must not read studio_leadership_private financial profitability records'
);
assert.equal(
  evaluateStage10AccessPure(profitRec, { uid: 'u_ro', institutionId: 'inst_dev_apex_gym', role: 'Dueño de Gimnasio', ax02Code: 'AX-02-098' }).allowed,
  false,
  'AX-02-098 derived read-only role must not read studio_leadership_private'
);

const sharedRec = seeds.find((r) => r.ax10Code === 'AX-10-063')!;
const sanitizedMember = sanitizeStage10RecordForViewerPure(
  { ...sharedRec, participantDniMasked: '38901456', payload: { ...sharedRec.payload, instructorCostArs: 12000 } },
  { uid: 'cli_1', institutionId: 'inst_dev_apex_gym', role: 'Cliente' }
);
assert.ok(sanitizedMember);
assert.equal(sanitizedMember.participantDniMasked, '••••456');
assert.equal(sanitizedMember.payload.instructorCostArs, undefined);

// Non-clinical & Minor & HTTPS validations
const clinicalBlock = validateStage10DraftPure({
  cap: getStage10Capability('AX-10-010')!,
  payload: { title: 'Evolución postural', notes: 'Diagnóstico médico de hernia discal' },
  actorRole: 'Profesor',
  sedeName: 'Estudio Central',
  disciplineOrService: 'Pilates',
  responsibleName: 'Prof. Sofía',
});
assert.equal(clinicalBlock.ok, false);

const badHttpMedia = validateStage10DraftPure({
  cap: capShared,
  payload: { title: 'Guía primera clase', discipline: 'Pilates', guideContent: 'Traer medias' },
  actorRole: 'Profesor',
  sedeName: 'Estudio Central',
  disciplineOrService: 'Pilates',
  responsibleName: 'Prof. Sofía',
  mediaUrl: 'http://insecure.example.com/video.mp4',
});
assert.equal(badHttpMedia.ok, false);
assert.equal(isHttpsMediaUrlStage10Pure('https://cdn.athlonix.app/demo.mp4'), true);

const minorMissingConsent = validateStage10DraftPure({
  cap: capShared,
  payload: { title: 'Ingreso juvenil', discipline: 'Ritmos', guideContent: 'Hidratación' },
  actorRole: 'Profesor',
  sedeName: 'Estudio Central',
  disciplineOrService: 'Ritmos',
  responsibleName: 'Inst. Valeria',
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: false,
});
assert.equal(minorMissingConsent.ok, false);

// 5. Workflow, Lock, Additive Amendments, Batch Preview & Minimized Export
const trans = transitionStage10WorkflowPure({
  record: sharedRec,
  nextStatus: 'Cerrado',
  actorUid: 'prof_1',
  actorName: 'Prof. Sofía',
  actorRole: 'Profesor',
});
assert.equal(trans.ok, true);
assert.equal(trans.record?.status, 'Cerrado');

const locked = closeAndLockStage10RecordPure({
  record: trans.record!,
  actorUid: 'prof_1',
  actorName: 'Prof. Sofía',
  actorRole: 'Profesor',
});
assert.equal(locked.ok, true);
assert.equal(locked.record?.isLocked, true);

const blockedAfterLock = transitionStage10WorkflowPure({
  record: locked.record!,
  nextStatus: 'Publicado',
  actorUid: 'prof_1',
  actorName: 'Prof. Sofía',
  actorRole: 'Profesor',
});
assert.equal(blockedAfterLock.ok, false);

const nonLeaderAmend = appendStage10CorrectionPure({
  record: locked.record!,
  actorUid: 'prof_1',
  actorName: 'Prof. Sofía',
  actorRole: 'Profesor',
  reason: 'Ajuste',
  correctionText: 'Corregir nota',
});
assert.equal(nonLeaderAmend.ok, false);

const leaderAmend = appendStage10CorrectionPure({
  record: locked.record!,
  actorUid: 'own_1',
  actorName: 'Dueño',
  actorRole: 'Dueño de Gimnasio',
  reason: 'Aclaración operativa',
  correctionText: 'Se suma sala auxiliar por cupo completo',
});
assert.equal(leaderAmend.ok, true);
assert.equal(leaderAmend.record?.corrections.length, 1);

const batch = buildStage10BatchPreviewPure({
  ax10Code: 'AX-10-001',
  actorRole: 'Profesor',
  rows: [
    { title: 'Pilates Mat Inicial', sedeName: 'Estudio Central', payload: { apparatus: 'Mat Clásico', level: 'Inicial' } },
    { title: 'Plan inválido', payload: { apparatus: 'Mat Clásico', level: 'Inicial', notes: 'Prescripción médica obligatoria' } },
  ],
});
assert.equal(batch.validRows.length, 1);
assert.equal(batch.invalidRows.length, 1);

const exported = buildMinimizedStage10ExportPure(
  [{ ...(sharedRec as Stage10Record), participantDniMasked: '40111999' }],
  { uid: 'own_1', institutionId: 'inst_dev_apex_gym', role: 'Dueño de Gimnasio' }
);
assert.equal(exported.length, 1);
assert.equal(maskDniStage10Pure('40111999'), '••••999');

const derivedMetrics = computeStage10DerivedMetricsPure('AX-10-031', {
  stationCount: 6,
  rounds: 4,
  workSec: 40,
  restSec: 20,
});
assert.ok(derivedMetrics.summaryLabel.includes('6 estaciones'));

const analyticsSnap = computeStage10AnalyticsPure(seeds);
assert.equal(analyticsSnap.totalRecords, 10);
assert.equal(analyticsSnap.byCategory.length, 10);
assert.ok(STAGE10_NON_CLINICAL_BOUNDARY_NOTICE.length > 40);
assert.ok(STAGE10_LOCAL_ANALYTICS_NOTICE.length > 40);

console.log('ATHLONIX Stage 10 (AX-10-001..AX-10-100) tests passed successfully!');
