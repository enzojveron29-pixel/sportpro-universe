import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FieldValue, Timestamp, serverTimestamp } from 'firebase/firestore';
import { inferOrgProfileFromInstitution } from '../src/data/athlonixOrgCatalog.ts';
import { ATHLONIX_ROLE_PROFILES } from '../src/data/athlonixRoleCatalog.ts';
import {
  ATHLONIX_STAGE17_CAPABILITIES,
  ATHLONIX_STAGE17_CATEGORIES,
  STAGE17_LOCAL_ANALYTICS_NOTICE,
  STAGE17_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage17AuditSummary,
  getStage17Capability,
} from '../src/data/athlonixStage17Catalog.ts';
import {
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE17,
  appendStage17AccessLogPure,
  appendStage17CorrectionPure,
  buildStage17BatchFingerprint,
  buildStage17BatchPreviewPure,
  buildStage17DevelopmentSeeds,
  canWriteStage17RecordPure,
  closeAndLockStage17RecordPure,
  computeStage17AnalyticsPure,
  evaluateCabinOccupancyQualityAndNoisePure,
  evaluateConsumablesInventoryAndAllergyPure,
  evaluateExperienceAndComfortTrendPure,
  evaluateRecoveryCircuitAndCapacityPure,
  evaluateStage17AccessPure,
  evaluateTreatmentSafetyAndContraindicationsPure,
  isDerivedViewerStage17Pure,
  isHealthClinicalRoleStage17Pure,
  isHttpsMediaUrlStage17Pure,
  isLeadershipStage17Pure,
  isWellnessTherapistOrStaffStage17Pure,
  mapStage17RecordToMinimizedExportRowPure,
  maskDniStage17Pure,
  sanitizeStage17RecordForViewerPure,
  transitionStage17WorkflowPure,
  validateStage17DraftPure,
} from '../src/lib/athlonixStage17Pure.ts';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-17 functions
assert.equal(ATHLONIX_STAGE17_CATEGORIES.length, 10, 'Must define exactly 10 Stage 17 categories (17.1..17.10)');
assert.equal(ATHLONIX_STAGE17_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 17 capabilities');
assert.ok(STAGE17_NON_CLINICAL_BOUNDARY_NOTICE.includes('no emite diagnósticos médicos'));
assert.ok(STAGE17_LOCAL_ANALYTICS_NOTICE.includes('sin IA paga'));

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-17-${String(i).padStart(3, '0')}`;
  const cap = getStage17Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE17_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE17_CATEGORIES) {
  const count = ATHLONIX_STAGE17_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage17AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente, 0);
assert.equal(audit.parcial, 48);
assert.equal(audit.faltante, 52);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.equal(audit.implementedNow, 100);

// 2. Adaptive Institution Profile Inference & Non-Clinical Massage/Spa Role Adaptation
const masoterapiaProfile = inferOrgProfileFromInstitution({
  name: 'Vital Recovery & Masoterapia Deportiva',
  rubro: 'Masoterapia y Recuperación Física',
});
assert.equal(masoterapiaProfile.code, 'AX-01-026');

const spaProfile = inferOrgProfileFromInstitution({
  name: 'Spa Deportivo Aqua & Circuito Bienestar',
  rubro: 'Spa Deportivo y Bienestar Integral',
});
assert.equal(spaProfile.code, 'AX-01-029');

const adaptedRoles = masoterapiaProfile.adaptedRoles;
assert.ok(adaptedRoles.length > 0, 'Masoterapia profile must expose adapted roles');
assert.ok(
  adaptedRoles.some((r) => /Masoterapeuta|Bienestar|Cabinas|Recuperación/i.test(r.displayLabel)),
  'Adapted role labels must reflect wellness/massage center terminology'
);
assert.ok(ATHLONIX_ROLE_PROFILES.find((r) => r.code === 'AX-02-047'), 'AX-02-047 role profile must exist');

// 3. Zero Paid AI Guard across all Stage 17 files and server.ts Stage 17 routes
const stage17SourcePaths = [
  path.resolve('src/data/athlonixStage17Catalog.ts'),
  path.resolve('src/lib/athlonixStage17Pure.ts'),
  path.resolve('src/lib/athlonixStage17Service.ts'),
  path.resolve('src/components/modules/shared/Stage17CapabilityWorkbench.tsx'),
];
for (const filePath of stage17SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 17 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage17ServerIdx = serverSrc.indexOf('/api/stage17/catalog');
const stage20ServerIdx = serverSrc.indexOf('/api/stage20/catalog');
assert.ok(stage17ServerIdx > 0 && stage20ServerIdx > stage17ServerIdx, 'server.ts must expose /api/stage17/catalog before /api/stage20/catalog');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage17ServerIdx, stage20ServerIdx)),
  false,
  'Stage 17 backend routes must NOT invoke paid AI SDKs'
);

// 4. Five Deterministic Local Wellness & Recovery Calculators
const cryoBlocked = evaluateTreatmentSafetyAndContraindicationsPure({
  modalityName: 'Crioterapia con Protocolo',
  protocolVerified: false,
  operatorCredentialVerified: false,
  hygieneChecklistPassed: true,
  stretcherSanitized: true,
  cabinTempC: 21,
  exposureMinutes: 8,
});
assert.equal(cryoBlocked.clearanceStatus, 'BLOQUEADA');
assert.equal(cryoBlocked.severity, 'alert');

const safetyOk = evaluateTreatmentSafetyAndContraindicationsPure({
  modalityName: 'Masaje Deportivo',
  protocolVerified: true,
  operatorCredentialVerified: true,
  hygieneChecklistPassed: true,
  stretcherSanitized: true,
  cabinTempC: 22,
  exposureMinutes: 45,
});
assert.equal(safetyOk.clearanceStatus, 'HABILITADA');
assert.equal(safetyOk.thermalComfortBand, 'OPTIMA');
assert.equal(safetyOk.severity, 'ok');

const comfortAlert = evaluateExperienceAndComfortTrendPure({
  comfortScore1to10: 5,
  previousComfortScore: 8,
  satisfactionScore1to5: 2.5,
  daysSinceLastSession: 35,
  packageTotalSessions: 8,
  packageUsedSessions: 7,
  reactionReported: true,
});
assert.equal(comfortAlert.trendLabel, 'DESCENSO_CONFORT');
assert.equal(comfortAlert.packageRemainingSessions, 1);
assert.equal(comfortAlert.continuityStatus, 'RIESGO_ABANDONO');
assert.equal(comfortAlert.severity, 'alert');

const circuitSaturated = evaluateRecoveryCircuitAndCapacityPure({
  stationsCount: 3,
  stationMinutes: 12,
  transitionMinutes: 3,
  zoneMaxCapacity: 6,
  activeUsersInZone: 8,
  athletesPerWave: 15,
});
assert.equal(circuitSaturated.totalCircuitMinutes, 42);
assert.equal(circuitSaturated.capacityStatus, 'SATURADO');
assert.equal(circuitSaturated.wavesNeededForGroup, 3);
assert.equal(circuitSaturated.severity, 'alert');

const allergyAlert = evaluateConsumablesInventoryAndAllergyPure({
  availableUnits: 20,
  minThresholdUnits: 8,
  unitsPerSession: 1,
  sessionsScheduledToday: 6,
  productExpiryDate: '2027-05-01',
  declaredAllergies: 'almendras, lavanda',
  productIngredients: 'Aceite de almendras dulces y esencia natural',
  declaredSource: 'Declaración firmada del cliente',
  referenceDateISO: '2026-12-13',
});
assert.equal(allergyAlert.allergyConflictDetected, true);
assert.ok(allergyAlert.conflictingIngredients.includes('almendras'));
assert.equal(allergyAlert.severity, 'alert');

const cabinQualityBad = evaluateCabinOccupancyQualityAndNoisePure({
  availableMinutesDay: 480,
  bookedMinutesDay: 390,
  scheduledSessionsCount: 10,
  cancelledSessionsCount: 2,
  onTimeSessionsCount: 8,
  requiredHygieneBufferMin: 15,
  actualTurnaroundMin: 10,
  measuredNoiseDb: 54,
  targetMaxDb: 48,
  visualAcousticPrivacyOk: true,
  noCamerasZoneVerified: true,
});
assert.equal(cabinQualityBad.hygieneBufferCompliant, false);
assert.equal(cabinQualityBad.noiseCompliant, false);
assert.equal(cabinQualityBad.severity, 'alert');

// 5. Dual-Institution Isolation, Derived Role Block, AX-02-047 Non-Clinical Boundary & Privacy Redaction
const seedsVital = buildStage17DevelopmentSeeds('inst_spa_vital_central');
const seedsSur = buildStage17DevelopmentSeeds('inst_club_recovery_sur');
assert.ok(seedsVital.length >= 5);
assert.ok(seedsSur.length >= 3);
assert.notEqual(seedsVital[0].institutionId, seedsSur[0].institutionId);

const crossTenant = evaluateStage17AccessPure(seedsVital[0], {
  uid: 'admin_sur',
  institutionId: 'inst_club_recovery_sur',
  role: 'Administrador',
});
assert.equal(crossTenant.allowed, false);

const derivedViewer = evaluateStage17AccessPure(seedsVital[0], {
  uid: 'derived_1',
  institutionId: 'inst_spa_vital_central',
  role: 'Fisioterapeuta',
  ax02Code: 'AX-02-098',
});
assert.equal(derivedViewer.allowed, false);
assert.equal(isDerivedViewerStage17Pure('AX-02-098'), true);
assert.equal(isLeadershipStage17Pure('Administrador', 'AX-02-098'), false);
assert.equal(isHealthClinicalRoleStage17Pure('Fisioterapeuta', 'AX-02-047'), false);
assert.equal(isHealthClinicalRoleStage17Pure('Fisioterapeuta', 'AX-02-042'), true);
assert.equal(isWellnessTherapistOrStaffStage17Pure('Fisioterapeuta', 'AX-02-047'), true);

// AX-17-075 reserved referral strictly blocked for client/athlete peer, allowed for therapist/leadership/clinical
const rec075Sur = seedsSur.find((r) => r.ax17Code === 'AX-17-075')!;
assert.ok(rec075Sur);
assert.equal(
  evaluateStage17AccessPure(rec075Sur, {
    uid: 'athlete_sur_02',
    institutionId: 'inst_club_recovery_sur',
    role: 'Atleta/Deportista',
  }).allowed,
  false
);
assert.equal(
  evaluateStage17AccessPure(rec075Sur, {
    uid: 'therapist_sur_01',
    institutionId: 'inst_club_recovery_sur',
    role: 'Fisioterapeuta',
    ax02Code: 'AX-02-047',
  }).allowed,
  true
);
assert.equal(canWriteStage17RecordPure(getStage17Capability('AX-17-075')!, { role: 'Cliente' }), false);
assert.equal(canWriteStage17RecordPure(getStage17Capability('AX-17-075')!, { role: 'Fisioterapeuta', ax02Code: 'AX-02-042' }), true);

// Redaction on therapist_session_notes / wellness_safety_contraindications_guarded for client titular
const rec054Vital = seedsVital.find((r) => r.ax17Code === 'AX-17-054')!;
assert.ok(rec054Vital);
const sanitizedClient054 = sanitizeStage17RecordForViewerPure(rec054Vital, {
  uid: 'client_vital_02',
  institutionId: 'inst_spa_vital_central',
  role: 'Cliente',
});
assert.ok(sanitizedClient054);
assert.equal(sanitizedClient054?.participantDniMasked, undefined);
assert.equal(sanitizedClient054?.payload.internalSafetyNote, '[Reservado para Staff / Dirección del Centro]');

// 6. Safety Gates: Non-Clinical Auto Prohibition, Cryo Protocol+Credential, Contraindication Source, Minor Consent, Media HTTPS
assert.equal(
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE17.test('Diagnóstico médico automático y medicación indicada'),
  true
);

const cryoMissingGate = validateStage17DraftPure(
  {
    institutionId: 'inst_spa_vital_central',
    ax17Code: 'AX-17-007',
    sedeName: 'Sede Spa Vital Central',
    cabinZone: 'Box Crioterapia / Inmersión Controlada',
    disciplineOrService: 'Crioterapia con Protocolo',
    responsibleName: 'Op. Marina Salgado',
    protocolVerified: false,
    operatorCredentialVerified: false,
    payload: { modalityName: 'Crioterapia con Protocolo', cryoTempC: 8, exposureMinutes: 8 },
  },
  getStage17Capability('AX-17-007')!
);
assert.equal(cryoMissingGate.valid, false);
assert.ok(cryoMissingGate.errors.some((e) => e.includes('Crioterapia')));

const contraindicationMissingSource = validateStage17DraftPure(
  {
    institutionId: 'inst_spa_vital_central',
    ax17Code: 'AX-17-012',
    sedeName: 'Sede Spa Vital Central',
    cabinZone: 'Cabina 1 — Masoterapia Deportiva',
    disciplineOrService: 'Masaje Deportivo',
    responsibleName: 'Masot. Valeria Domínguez (AX-02-047)',
    hasDeclaredContraindication: true,
    declaredSource: '',
    payload: { hasDeclaredContraindication: true },
  },
  getStage17Capability('AX-17-012')!
);
assert.equal(contraindicationMissingSource.valid, false);
assert.ok(contraindicationMissingSource.errors.some((e) => e.includes('fuente declarada')));

const minorNoConsent = validateStage17DraftPure(
  {
    institutionId: 'inst_spa_vital_central',
    ax17Code: 'AX-17-076',
    sedeName: 'Sede Spa Vital Central',
    cabinZone: 'Cabina 2 — Relajación y Miofascial',
    disciplineOrService: 'Movilidad Asistida Suave',
    responsibleName: 'Masot. Valeria Domínguez (AX-02-047)',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: false,
    modalityConsentVerified: false,
    payload: { guardianFullName: 'Federico Álvarez' },
  },
  getStage17Capability('AX-17-076')!
);
assert.equal(minorNoConsent.valid, false);
assert.ok(minorNoConsent.errors.some((e) => e.includes('consentimiento expreso')));

const clinicalAutoBlocked = validateStage17DraftPure(
  {
    institutionId: 'inst_spa_vital_central',
    ax17Code: 'AX-17-001',
    sedeName: 'Sede Spa Vital Central',
    cabinZone: 'Cabina 1 — Masoterapia Deportiva',
    disciplineOrService: 'Masaje Deportivo',
    responsibleName: 'Masot. Valeria Domínguez (AX-02-047)',
    payload: { summaryNotes: 'Se indica tratamiento farmacológico y diagnóstico clínico automático.' },
  },
  getStage17Capability('AX-17-001')!
);
assert.equal(clinicalAutoBlocked.valid, false);

assert.equal(isHttpsMediaUrlStage17Pure('javascript:alert(1)'), false);
assert.equal(isHttpsMediaUrlStage17Pure('data:text/html;base64,abc'), false);
assert.equal(isHttpsMediaUrlStage17Pure('https://cdn.athlonix.org/consentimiento-wellness.pdf'), true);

// 7. Workflow Transitions, Locking, Additive Amendments, Batch Idempotency, Minimized CSV & Analytics
const trRes = transitionStage17WorkflowPure(seedsVital[0], 'Cerrado', {
  uid: 'dir_vital_1',
  name: 'Dir. Spa Marina Salgado',
  role: 'Administrador',
});
assert.equal(trRes.ok, true);
assert.equal(trRes.record?.status, 'Cerrado');

const lockRes = closeAndLockStage17RecordPure(trRes.record!, {
  uid: 'dir_vital_1',
  name: 'Dir. Spa Marina Salgado',
  role: 'Administrador',
});
assert.equal(lockRes.ok, true);
assert.equal(lockRes.record?.isLocked, true);

const blockedAfterLock = transitionStage17WorkflowPure(lockRes.record!, 'Borrador', {
  uid: 'dir_vital_1',
  name: 'Dir. Spa Marina Salgado',
  role: 'Administrador',
});
assert.equal(blockedAfterLock.ok, false);

const amendRes = appendStage17CorrectionPure(
  lockRes.record!,
  {
    reason: 'Aclaración de producto neutro utilizado en cabina',
    correctionText: 'Se deja constancia aditiva: se empleó gel neutro hipoalergénico lote LOT-2026-N1.',
  },
  { uid: 'dir_vital_1', name: 'Dir. Spa Marina Salgado', role: 'Administrador' }
);
assert.equal(amendRes.ok, true);
assert.equal(amendRes.record?.corrections.length, 1);

const logged = appendStage17AccessLogPure(
  amendRes.record!,
  { uid: 'dir_vital_1', institutionId: 'inst_spa_vital_central', role: 'Administrador' },
  'EXPORT_SESSION_SHEET'
);
assert.equal(logged.accessLogs.length, 1);

const fp = buildStage17BatchFingerprint('inst_spa_vital_central', {
  ax17Code: 'AX-17-001',
  sedeName: 'Sede Spa Vital Central',
  cabinZone: 'Cabina 1 — Masoterapia Deportiva',
  disciplineOrService: 'Masaje Deportivo',
  responsibleName: 'Masot. Valeria Domínguez (AX-02-047)',
  participantName: 'Camila Navarro',
});
assert.ok(fp.includes('AX-17-001'));

const batchPreview = buildStage17BatchPreviewPure(
  'inst_spa_vital_central',
  [
    {
      ax17Code: 'AX-17-001',
      sedeName: 'Sede Spa Vital Central',
      cabinZone: 'Cabina 1 — Masoterapia Deportiva',
      disciplineOrService: 'Masaje Deportivo',
      responsibleName: 'Masot. Valeria Domínguez (AX-02-047)',
      participantName: 'Camila Navarro',
    },
    {
      ax17Code: 'AX-17-001',
      sedeName: 'Sede Spa Vital Central',
      cabinZone: 'Cabina 1 — Masoterapia Deportiva',
      disciplineOrService: 'Masaje Deportivo',
      responsibleName: 'Masot. Valeria Domínguez (AX-02-047)',
      participantName: 'Mateo Silva',
    },
  ],
  seedsVital
);
assert.equal(batchPreview.totalRows, 2);
assert.equal(batchPreview.duplicateCount, 1);
assert.equal(batchPreview.validCount, 1);
assert.equal(batchPreview.invalidCount, 1);

const csvRow = mapStage17RecordToMinimizedExportRowPure(seedsVital[0]);
assert.equal(csvRow.codigo, 'AX-17-001');
assert.equal(csvRow.dniEnmascarado, '***-411');
assert.equal(maskDniStage17Pure('44987654'), '***-654');

const analytics = computeStage17AnalyticsPure(seedsVital);
assert.equal(analytics.totalRecords, seedsVital.length);
assert.ok(analytics.lockedCount >= 1);
assert.ok(analytics.minorRecordsCount >= 1);
assert.ok(analytics.minorConsentCompleteCount >= 1);
assert.ok(analytics.categoryBreakdown.length >= 4);

// 8. Firestore FieldValue & Timestamp preservation check
const { sanitizeFirestoreValueStage17 } = await import('../src/lib/athlonixStage17Service.ts');
const sanitizedDoc = sanitizeFirestoreValueStage17({
  nested: { a: undefined, b: 'ok' },
  updatedAt: serverTimestamp(),
  createdAt: Timestamp.now(),
}) as Record<string, unknown>;
assert.equal(sanitizedDoc.updatedAt instanceof FieldValue, true, 'serverTimestamp() must remain a Firestore FieldValue');
assert.equal(sanitizedDoc.createdAt instanceof Timestamp, true, 'Timestamp must remain a Firestore Timestamp');
assert.deepEqual(sanitizedDoc.nested, { b: 'ok' });

console.log('ATHLONIX Stage 17 comprehensive unit & security verification passed (100/100 AX-17 functions).');
