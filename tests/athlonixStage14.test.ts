import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FieldValue, Timestamp, serverTimestamp } from 'firebase/firestore';
import { inferOrgProfileFromInstitution } from '../src/data/athlonixOrgCatalog';
import { ATHLONIX_ROLE_PROFILES } from '../src/data/athlonixRoleCatalog';
import {
  ATHLONIX_STAGE14_CAPABILITIES,
  ATHLONIX_STAGE14_CATEGORIES,
  STAGE14_LOCAL_ANALYTICS_NOTICE,
  STAGE14_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE14_WATER_QUALITY_STANDARDS,
  getStage14AuditSummary,
  getStage14Capability,
} from '../src/data/athlonixStage14Catalog';
import {
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE14,
  appendStage14AccessLogPure,
  appendStage14CorrectionPure,
  buildStage14BatchFingerprint,
  buildStage14BatchPreviewPure,
  buildStage14DevelopmentSeeds,
  canWriteStage14RecordPure,
  closeAndLockStage14RecordPure,
  computeStage14AnalyticsPure,
  evaluateAquaticComplexUtilizationAndProgramsPure,
  evaluatePoolSafetyAndWatchCoveragePure,
  evaluateStage14AccessPure,
  evaluateSwimMeetHeatsAndTimesPure,
  evaluateSwimSchoolProgressionAndPacePure,
  evaluateWaterQualityAndEnvironmentPure,
  isAquaticInstructorStage14Pure,
  isDerivedViewerStage14Pure,
  isHttpsMediaUrlStage14Pure,
  isLeadershipStage14Pure,
  mapStage14RecordToMinimizedExportRowPure,
  maskDniStage14Pure,
  sanitizeStage14RecordForViewerPure,
  transitionStage14WorkflowPure,
  validateStage14DraftPure,
} from '../src/lib/athlonixStage14Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-14 functions
assert.equal(ATHLONIX_STAGE14_CATEGORIES.length, 10, 'Must define exactly 10 Stage 14 categories (14.1..14.10)');
assert.equal(ATHLONIX_STAGE14_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 14 capabilities');
assert.ok(STAGE14_NON_CLINICAL_BOUNDARY_NOTICE.includes('no emite diagnósticos médicos'));
assert.ok(STAGE14_LOCAL_ANALYTICS_NOTICE.includes('sin IA paga'));
assert.equal(STAGE14_WATER_QUALITY_STANDARDS.phMin, 7.2);
assert.equal(STAGE14_WATER_QUALITY_STANDARDS.phMax, 7.6);

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-14-${String(i).padStart(3, '0')}`;
  const cap = getStage14Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE14_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE14_CATEGORIES) {
  const count = ATHLONIX_STAGE14_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage14AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente, 0);
assert.equal(audit.parcial, 32);
assert.equal(audit.faltante, 68);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.equal(audit.implementedNow, 100);

// 2. Adaptive Institution Profile Selection & Sector 1.7 Role Compatibility (SEC-AGU)
const natatorioProfile = inferOrgProfileFromInstitution({
  name: 'Academia de Natación Olímpica Central',
  rubro: 'Natatorio Climatizado 25m',
});
assert.equal(natatorioProfile.sectorId, '1.7');
assert.equal(natatorioProfile.code, 'AX-01-061');

const escuelaAcuaticaProfile = inferOrgProfileFromInstitution({
  name: 'Escuela de Natación Municipal Sur',
  rubro: 'Matronatación y Enseñanza',
});
assert.equal(escuelaAcuaticaProfile.sectorId, '1.7');
assert.equal(escuelaAcuaticaProfile.code, 'AX-01-062');

for (const roleCode of ['AX-02-033', 'AX-02-039', 'AX-02-041', 'AX-02-043', 'AX-02-084']) {
  const roleProf = ATHLONIX_ROLE_PROFILES.find((r) => r.code === roleCode);
  assert.ok(roleProf, `Role ${roleCode} must exist`);
  assert.ok(
    roleProf.compatibleSectors.includes('1.7'),
    `Role ${roleCode} must be compatible with Sector 1.7 (SEC-AGU)`
  );
}

// 3. Zero Paid AI Guard across all Stage 14 files and server.ts Stage 14 routes
const stage14SourcePaths = [
  path.resolve('src/data/athlonixStage14Catalog.ts'),
  path.resolve('src/lib/athlonixStage14Pure.ts'),
  path.resolve('src/lib/athlonixStage14Service.ts'),
  path.resolve('src/components/modules/shared/Stage14CapabilityWorkbench.tsx'),
];
for (const filePath of stage14SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 14 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage14ServerIdx = serverSrc.indexOf('/api/stage14/catalog');
const stage15ServerIdx = serverSrc.indexOf('/api/stage15/catalog');
assert.ok(stage14ServerIdx > 0 && stage15ServerIdx > stage14ServerIdx, 'server.ts must expose /api/stage14/catalog before /api/stage15/catalog');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage14ServerIdx, stage15ServerIdx)),
  false,
  'Stage 14 backend routes must NOT invoke paid AI SDKs'
);

// 4. Five Deterministic Local Aquatic Calculators
const progRes = evaluateSwimSchoolProgressionAndPacePure({
  waterConfidenceScore: 4,
  autonomousMeters: 60,
  deepZoneCleared: true,
  basePace100mSec: 78,
  assignedSwimmers: 10,
  maxSwimmersPerLane: 8,
  repsCount: 6,
  repDistanceMeters: 50,
  lengthSeconds: 18,
  strokeCount: 16,
});
assert.equal(progRes.recommendedLevel, 'Tiburón (Crol, Espalda, Pecho y Zona Profunda)');
assert.equal(progRes.assignedLaneTier, 'Carril Rápido (Competitivo / Triatlón)');
assert.equal(progRes.totalProgrammedMeters, 300);
assert.equal(progRes.swolfIndex, 34);
assert.equal(progRes.laneCapacityRatioPct, 125);
assert.equal(progRes.severity, 'alert');

const safetyRes = evaluatePoolSafetyAndWatchCoveragePure({
  swimmersInWater: 42,
  activeLifeguards: 1,
  bottomDrainVisible: true,
  revalidationExpiryDate: '2025-01-01',
  deepZoneCleared: true,
  isMinor: true,
  guardianConsentVerified: false,
  referenceDateISO: '2026-12-13',
});
assert.equal(safetyRes.guardCoverageStatus, 'CRITICA');
assert.equal(safetyRes.revalidationExpired, true);
assert.equal(safetyRes.minorDeepZoneAllowed, false);
assert.equal(safetyRes.severity, 'alert');

const waterClosureRes = evaluateWaterQualityAndEnvironmentPure({
  phValue: 6.7,
  freeChlorinePpm: 0.4,
  combinedChlorinePpm: 0.6,
  waterTempC: 27.5,
  poolUseCategory: 'sport',
  humidityPct: 75,
  turbidityNtu: 1.2,
});
assert.equal(waterClosureRes.overallState, 'CIERRE_PREVENTIVO');
assert.equal(waterClosureRes.phInRange, false);
assert.equal(waterClosureRes.freeChlorineInRange, false);
assert.equal(waterClosureRes.severity, 'alert');
assert.ok(waterClosureRes.alerts.length >= 4);

const waterOkRes = evaluateWaterQualityAndEnvironmentPure({
  phValue: 7.4,
  freeChlorinePpm: 1.8,
  combinedChlorinePpm: 0.2,
  waterTempC: 30.0,
  poolUseCategory: 'teaching',
  humidityPct: 60,
  turbidityNtu: 0.2,
});
assert.equal(waterOkRes.overallState, 'HABILITADA');
assert.equal(waterOkRes.severity, 'ok');

const meetRes = evaluateSwimMeetHeatsAndTimesPure({
  lanesAvailable: 6,
  entries: [
    { swimmerName: 'Ana Luz', seedTimeSec: 28.4 },
    { swimmerName: 'Bruno Paz', seedTimeSec: 29.1 },
    { swimmerName: 'Carla Gil', seedTimeSec: 30.2 },
    { swimmerName: 'Diego Rey', seedTimeSec: 31.0 },
    { swimmerName: 'Elena Sol', seedTimeSec: 32.5 },
    { swimmerName: 'Fede Cruz', seedTimeSec: 33.8 },
    { swimmerName: 'Gala Vega', seedTimeSec: 35.0 },
  ],
  previousBestSec: 29.5,
  currentTimeSec: 28.4,
  relaySplitsSec: [28.4, 29.1, 28.9, 27.8],
});
assert.equal(meetRes.totalHeats, 2);
assert.deepEqual(meetRes.laneOrderPattern, [3, 4, 2, 5, 1, 6]);
assert.equal(meetRes.pbImproved, true);
assert.equal(meetRes.deltaSeconds, -1.1);
assert.equal(meetRes.relayTotalSeconds, 114.2);

const complexBlocked = evaluateAquaticComplexUtilizationAndProgramsPure({
  totalOccupiedLanes: 5,
  totalAvailableLanes: 6,
  lockerUsersPresent: 20,
  lockerMaxCap: 40,
  activeMembersCount: 100,
  renewedNextMonthCount: 88,
  presentCount: 12,
  enrolledCount: 15,
  aptitudeRequired: true,
  aptitudeVerified: false,
});
assert.equal(complexBlocked.readinessState, 'BLOQUEO_AFORO');
assert.equal(complexBlocked.severity, 'alert');

// 5. Multi-Institution Isolation, Derived Role Block, Privacy Redaction & RBAC
const seedsCentral = buildStage14DevelopmentSeeds('inst_natatorio_olimpico_central');
const seedsSur = buildStage14DevelopmentSeeds('inst_escuela_acuatica_sur');
assert.ok(seedsCentral.length >= 4);
assert.ok(seedsSur.length >= 4);
assert.notEqual(seedsCentral[0].institutionId, seedsSur[0].institutionId);

const crossTenant = evaluateStage14AccessPure(seedsCentral[0], {
  uid: 'admin_sur',
  institutionId: 'inst_escuela_acuatica_sur',
  role: 'Administrador',
});
assert.equal(crossTenant.allowed, false);

const derivedViewer = evaluateStage14AccessPure(seedsCentral[0], {
  uid: 'derived_1',
  institutionId: 'inst_natatorio_olimpico_central',
  role: 'Fisioterapeuta',
  ax02Code: 'AX-02-098',
});
assert.equal(derivedViewer.allowed, false);
assert.equal(isDerivedViewerStage14Pure('AX-02-098'), true);
assert.equal(isLeadershipStage14Pure('Administrador', 'AX-02-098'), false);
assert.equal(isAquaticInstructorStage14Pure('Profesor', 'AX-02-033'), true);

// AX-14-039 reinforced watch note redacted for titular/guardian, visible to leadership
const rec039 = {
  ...seedsCentral[1],
  ax14Code: 'AX-14-039',
  privacyTier: 'pool_safety_clinical_guarded' as const,
  protectionLevel: 'CONFIDENTIAL' as const,
  participantUid: 'uid_swimmer_1',
  guardianUid: 'uid_guardian_1',
  payload: { supervisionMeasure: 'Observación directa de instructor en andarivel 1' },
};
const sanitizedPeer = sanitizeStage14RecordForViewerPure(rec039, {
  uid: 'uid_swimmer_1',
  institutionId: 'inst_natatorio_olimpico_central',
  role: 'Alumno',
});
assert.ok(sanitizedPeer);
assert.equal(sanitizedPeer?.payload.supervisionMeasure, '[Medida interna reservada al deck]');

// AX-14-071 lifeguard credentials restricted to direction
const rec071 = {
  ...seedsCentral[0],
  ax14Code: 'AX-14-071',
  categoryId: '14.8' as const,
  privacyTier: 'aquatic_direction_private' as const,
  protectionLevel: 'RESTRICTED' as const,
};
assert.equal(
  evaluateStage14AccessPure(rec071, {
    uid: 'uid_alu_1',
    institutionId: 'inst_natatorio_olimpico_central',
    role: 'Alumno',
  }).allowed,
  false
);
assert.equal(
  evaluateStage14AccessPure(rec071, {
    uid: 'uid_dir_1',
    institutionId: 'inst_natatorio_olimpico_central',
    role: 'Director Técnico (DT)',
  }).allowed,
  true
);

// 6. Safety Gates: Non-Clinical Prohibition, Pregnancy Obstetric Aptitude, Minor Consent & Media URL
assert.equal(
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE14.test('Diagnóstico obstétrico y tratamiento farmacológico indicado'),
  true
);

const cap067 = getStage14Capability('AX-14-067')!;
const pregnancyNoCert = validateStage14DraftPure(
  {
    institutionId: 'inst_natatorio_olimpico_central',
    ax14Code: 'AX-14-067',
    sedeName: 'Sede Central',
    basinName: 'Pileta Enseñanza 30°C',
    disciplineOrService: 'Programa Acuático Embarazadas (con Apto)',
    responsibleName: 'Prof. Laura Giménez',
    aptitudeClearanceVerified: false,
    aptitudeCertificateRef: '',
    payload: { gestationWeek: 24 },
  },
  cap067
);
assert.equal(pregnancyNoCert.valid, false);
assert.ok(pregnancyNoCert.errors.some((e) => e.includes('apto médico')));

const pregnancyExpiredCert = validateStage14DraftPure(
  {
    institutionId: 'inst_natatorio_olimpico_central',
    ax14Code: 'AX-14-067',
    sedeName: 'Sede Central',
    basinName: 'Pileta Enseñanza 30°C',
    disciplineOrService: 'Programa Acuático Embarazadas (con Apto)',
    responsibleName: 'Prof. Laura Giménez',
    aptitudeClearanceVerified: true,
    aptitudeCertificateRef: 'CERT-OBS-2025-01',
    aptitudeExpiryDate: '2024-01-15',
    payload: { gestationWeek: 24 },
  },
  cap067
);
assert.equal(pregnancyExpiredCert.valid, false);

const pregnancyClinicalBlock = validateStage14DraftPure(
  {
    institutionId: 'inst_natatorio_olimpico_central',
    ax14Code: 'AX-14-067',
    sedeName: 'Sede Central',
    basinName: 'Pileta Enseñanza 30°C',
    disciplineOrService: 'Programa Acuático Embarazadas (con Apto)',
    responsibleName: 'Prof. Laura Giménez',
    aptitudeClearanceVerified: true,
    aptitudeCertificateRef: 'CERT-OBS-2026-99',
    aptitudeExpiryDate: '2027-06-30',
    payload: { notes: 'Diagnóstico obstétrico automático y medicación indicada' },
  },
  cap067
);
assert.equal(pregnancyClinicalBlock.valid, false);

const cap081 = getStage14Capability('AX-14-081')!;
const minorNoConsent = validateStage14DraftPure(
  {
    institutionId: 'inst_escuela_acuatica_sur',
    ax14Code: 'AX-14-081',
    sedeName: 'Sede Sur',
    basinName: 'Pileta Enseñanza',
    disciplineOrService: 'Escuela de Natación',
    responsibleName: 'Tutor',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: false,
    payload: { lockerAccessPreference: 'Vestuario Familiar' },
  },
  cap081
);
assert.equal(minorNoConsent.valid, false);
assert.equal(isHttpsMediaUrlStage14Pure('javascript:alert(1)'), false);
assert.equal(isHttpsMediaUrlStage14Pure('https://cdn.athlonix.org/apto-obs.pdf'), true);

const cap071 = getStage14Capability('AX-14-071')!;
assert.equal(
  canWriteStage14RecordPure(cap071, { role: 'Alumno' }),
  false
);
assert.equal(
  canWriteStage14RecordPure(cap071, { role: 'Administrador' }),
  true
);

// 7. Workflow Transitions, Locking, Additive Amendments, Batch Idempotency, Minimized CSV & Analytics
const trRes = transitionStage14WorkflowPure(seedsSur[0], 'Validado', {
  uid: 'prof_sur_1',
  name: 'Prof. Luciana Méndez',
  role: 'Profesor',
});
assert.equal(trRes.ok, true);
assert.equal(trRes.record?.status, 'Validado');

const lockRes = closeAndLockStage14RecordPure(trRes.record!, {
  uid: 'dir_sur_1',
  name: 'Dir. Marcos Paz',
  role: 'Director Técnico (DT)',
});
assert.equal(lockRes.ok, true);
assert.equal(lockRes.record?.isLocked, true);

const blockedAfterLock = transitionStage14WorkflowPure(lockRes.record!, 'Borrador', {
  uid: 'dir_sur_1',
  name: 'Dir. Marcos Paz',
  role: 'Director Técnico (DT)',
});
assert.equal(blockedAfterLock.ok, false);

const amendRes = appendStage14CorrectionPure(
  lockRes.record!,
  {
    reason: 'Actualización de profundidad máxima habilitada',
    correctionText: 'Se deja constancia aditiva: habilitado para zona 1.40m con supervisión de profesor.',
  },
  { uid: 'dir_sur_1', name: 'Dir. Marcos Paz', role: 'Director Técnico (DT)' }
);
assert.equal(amendRes.ok, true);
assert.equal(amendRes.record?.corrections.length, 1);

const logged = appendStage14AccessLogPure(
  amendRes.record!,
  { uid: 'dir_sur_1', institutionId: 'inst_escuela_acuatica_sur', role: 'Director Técnico (DT)' },
  'EXPORT_MINIMIZADO'
);
assert.equal(logged.accessLogs.length, 1);

const fp = buildStage14BatchFingerprint('inst_escuela_acuatica_sur', {
  ax14Code: 'AX-14-002',
  sedeName: 'Sede Sur',
  basinName: 'Pileta de Enseñanza (Poco Profunda)',
  disciplineOrService: 'Escuela de Natación',
  responsibleName: 'Prof. Luciana Méndez',
  participantName: 'Tomás Ibáñez',
});
assert.ok(fp.includes('AX-14-002'));

const batchPreview = buildStage14BatchPreviewPure(
  'inst_escuela_acuatica_sur',
  [
    {
      ax14Code: 'AX-14-002',
      sedeName: 'Sede Sur',
      basinName: 'Pileta de Enseñanza (Poco Profunda)',
      disciplineOrService: 'Escuela de Natación',
      responsibleName: 'Prof. Luciana Méndez',
      participantName: 'Tomás Ibáñez',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
    },
    {
      ax14Code: 'AX-14-002',
      sedeName: 'Sede Sur',
      basinName: 'Pileta Nueva',
      disciplineOrService: 'Escuela de Natación',
      responsibleName: 'Prof. Luciana Méndez',
      participantName: 'Camila Vera',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
    },
  ],
  seedsSur
);
assert.equal(batchPreview.totalRows, 2);
assert.equal(batchPreview.duplicateCount, 1);
assert.equal(batchPreview.validCount, 1);
assert.equal(batchPreview.invalidCount, 1);

const csvRow = mapStage14RecordToMinimizedExportRowPure(seedsSur[0]);
assert.equal(csvRow.codigo, 'AX-14-002');
assert.equal(csvRow.dniEnmascarado, '***-814');
assert.equal(maskDniStage14Pure('45123789'), '***-789');

const analytics = computeStage14AnalyticsPure(seedsSur);
assert.equal(analytics.totalRecords, seedsSur.length);
assert.ok(analytics.minorConsentCompleteCount >= 2);

// 8. Firestore FieldValue & Timestamp preservation check
const { sanitizeFirestoreValueStage14 } = await import('../src/lib/athlonixStage14Service');
const sanitizedDoc = sanitizeFirestoreValueStage14({
  nested: { a: undefined, b: 'ok' },
  updatedAt: serverTimestamp(),
  createdAt: Timestamp.now(),
}) as Record<string, unknown>;
assert.equal(sanitizedDoc.updatedAt instanceof FieldValue, true, 'serverTimestamp() must remain a Firestore FieldValue');
assert.equal(sanitizedDoc.createdAt instanceof Timestamp, true, 'Timestamp must remain a Firestore Timestamp');
assert.deepEqual(sanitizedDoc.nested, { b: 'ok' });

console.log('ATHLONIX Stage 14 comprehensive unit & security verification passed (100/100 AX-14 functions).');
