import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FieldValue, Timestamp, serverTimestamp } from 'firebase/firestore';
import { inferOrgProfileFromInstitution } from '../src/data/athlonixOrgCatalog';
import { ATHLONIX_ROLE_PROFILES } from '../src/data/athlonixRoleCatalog';
import {
  ATHLONIX_STAGE15_CAPABILITIES,
  ATHLONIX_STAGE15_CATEGORIES,
  STAGE15_LOCAL_ANALYTICS_NOTICE,
  STAGE15_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage15AuditSummary,
  getStage15Capability,
} from '../src/data/athlonixStage15Catalog';
import {
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE15,
  appendStage15AccessLogPure,
  appendStage15CorrectionPure,
  buildStage15BatchFingerprint,
  buildStage15BatchPreviewPure,
  buildStage15DevelopmentSeeds,
  canWriteStage15RecordPure,
  closeAndLockStage15RecordPure,
  computeStage15AnalyticsPure,
  evaluateCombatConditioningAndLoadPure,
  evaluateControlledSparringAndPairingPure,
  evaluateDojoOpsAndInstructorPathwayPure,
  evaluateGradeProgressionAndAttendancePure,
  evaluateStage15AccessPure,
  evaluateTournamentWeighInAndMatchPure,
  isDerivedViewerStage15Pure,
  isHttpsMediaUrlStage15Pure,
  isLeadershipStage15Pure,
  isMartialInstructorStage15Pure,
  mapStage15RecordToMinimizedExportRowPure,
  maskDniStage15Pure,
  sanitizeStage15RecordForViewerPure,
  transitionStage15WorkflowPure,
  validateStage15DraftPure,
} from '../src/lib/athlonixStage15Pure';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-15 functions
assert.equal(ATHLONIX_STAGE15_CATEGORIES.length, 10, 'Must define exactly 10 Stage 15 categories (15.1..15.10)');
assert.equal(ATHLONIX_STAGE15_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 15 capabilities');
assert.ok(STAGE15_NON_CLINICAL_BOUNDARY_NOTICE.includes('no emite diagnósticos médicos'));
assert.ok(STAGE15_LOCAL_ANALYTICS_NOTICE.includes('sin IA paga'));

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-15-${String(i).padStart(3, '0')}`;
  const cap = getStage15Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE15_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE15_CATEGORIES) {
  const count = ATHLONIX_STAGE15_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage15AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.existente, 0);
assert.equal(audit.parcial, 44);
assert.equal(audit.faltante, 56);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.equal(audit.implementedNow, 100);

// 2. Adaptive Institution Profile Inference & Sector 1.10 Martial Role Adaptation
const dojoProfile = inferOrgProfileFromInstitution({
  name: 'Dojo Dragón Central Karate & BJJ',
  rubro: 'Artes Marciales y Combate',
});
assert.equal(dojoProfile.code, 'AX-01-095');

const combatGymProfile = inferOrgProfileFromInstitution({
  name: 'Academia Combate Norte Boxeo y MMA',
  rubro: 'Kickboxing y Muay Thai',
});
assert.equal(combatGymProfile.code, 'AX-01-095');

const martialRoles = dojoProfile.adaptedRoles;
assert.ok(martialRoles.length > 0, 'Martial org profile must provide adapted roles');
assert.ok(
  martialRoles.some((r) => /Sensei|Maestro|Dojo|Combate|Instructor/i.test(r.displayLabel)),
  'Adapted role labels must reflect martial arts / dojo terminology'
);
for (const roleCode of ['AX-02-021', 'AX-02-024', 'AX-02-033', 'AX-02-041', 'AX-02-081']) {
  const roleProf = ATHLONIX_ROLE_PROFILES.find((r) => r.code === roleCode);
  assert.ok(roleProf, `Role ${roleCode} must exist`);
}

// 3. Zero Paid AI Guard across all Stage 15 files and server.ts Stage 15 routes
const stage15SourcePaths = [
  path.resolve('src/data/athlonixStage15Catalog.ts'),
  path.resolve('src/lib/athlonixStage15Pure.ts'),
  path.resolve('src/lib/athlonixStage15Service.ts'),
  path.resolve('src/components/modules/shared/Stage15CapabilityWorkbench.tsx'),
];
for (const filePath of stage15SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 15 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}
const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage15ServerIdx = serverSrc.indexOf('/api/stage15/catalog');
const stage17ServerIdx = serverSrc.indexOf('/api/stage17/catalog');
assert.ok(stage15ServerIdx > 0 && stage17ServerIdx > stage15ServerIdx, 'server.ts must expose /api/stage15/catalog before /api/stage17/catalog');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage15ServerIdx, stage17ServerIdx)),
  false,
  'Stage 15 backend routes must NOT invoke paid AI SDKs'
);

// 4. Five Deterministic Local Martial Calculators
const gradeOkRes = evaluateGradeProgressionAndAttendancePure({
  attendedClassesCount: 36,
  requiredMinClasses: 32,
  monthsInCurrentBelt: 7,
  requiredMonthsInRank: 6,
  masteredTechniquesCount: 19,
  requiredTechniquesCount: 20,
  kataTechnicalScore: 8.6,
  rhythmPresentationScore: 8.4,
});
assert.equal(gradeOkRes.examEligibilityStatus, 'HABILITADO_EXAMEN');
assert.equal(gradeOkRes.severity, 'ok');
assert.ok(gradeOkRes.kataCompositeScore > 8.0);

const gradePendingRes = evaluateGradeProgressionAndAttendancePure({
  attendedClassesCount: 18,
  requiredMinClasses: 32,
  masteredTechniquesCount: 10,
  requiredTechniquesCount: 20,
  kataTechnicalScore: 5.5,
  rhythmPresentationScore: 5.8,
});
assert.equal(gradePendingRes.examEligibilityStatus, 'PENDIENTE_REQUISITOS');
assert.equal(gradePendingRes.severity, 'alert');

const sparringBlockedMinor = evaluateControlledSparringAndPairingPure({
  practitionerWeightKg: 52,
  partnerWeightKg: 54,
  experienceGapLevels: 1,
  declaredSparringIntensity: 5,
  protectiveGearVerified: true,
  surfaceSafeVerified: true,
  isMinor: true,
  guardianConsentVerified: true,
  contactAuthorizedVerified: false,
  clinicalRestrictionActive: false,
});
assert.equal(sparringBlockedMinor.pairingStatus, 'BLOQUEADO_SEGURIDAD');
assert.equal(sparringBlockedMinor.allowedContactCeiling, 'SIN_CONTACTO');
assert.equal(sparringBlockedMinor.severity, 'alert');

const sparringRestricted = evaluateControlledSparringAndPairingPure({
  practitionerWeightKg: 70,
  partnerWeightKg: 71,
  clinicalRestrictionActive: true,
});
assert.equal(sparringRestricted.pairingStatus, 'BLOQUEADO_SEGURIDAD');
assert.equal(sparringRestricted.allowedContactCeiling, 'SIN_CONTACTO');

const sparringGap = evaluateControlledSparringAndPairingPure({
  practitionerWeightKg: 60,
  partnerWeightKg: 76,
  experienceGapLevels: 1,
  protectiveGearVerified: true,
  surfaceSafeVerified: true,
  isMinor: false,
});
assert.equal(sparringGap.pairingStatus, 'PRECAUCION_BRECHA');
assert.equal(sparringGap.allowedContactCeiling, 'CONTACTO_MARCADO');

const condHighLoad = evaluateCombatConditioningAndLoadPure({
  roundsTarget: 5,
  roundDurationSec: 180,
  restDurationSec: 60,
  sessionDurationMin: 75,
  sessionRpe1to10: 9,
  firstRoundActions: 50,
  lastRoundActions: 31,
  hrPeakBpm: 184,
  hrAfter60sBpm: 172,
  strikesIn10Sec: 36,
});
assert.equal(condHighLoad.sessionLoadAU, 675);
assert.equal(condHighLoad.workToRestRatio, '3:1');
assert.equal(condHighLoad.hrRecovery60sBpm, 12);
assert.equal(condHighLoad.severity, 'alert');

const tournamentBlocked = evaluateTournamentWeighInAndMatchPure({
  divisionLimitKg: 70.3,
  currentWeightKg: 71.1,
  medicalAptitudeVerified: true,
  insuranceActiveVerified: true,
  isMinor: false,
  winsCount: 4,
  boutsCount: 5,
  pointsFor: 14,
  pointsAgainst: 8,
  warningsCount: 1,
});
assert.equal(tournamentBlocked.withinWeightLimit, false);
assert.equal(tournamentBlocked.severity, 'alert');

const tournamentCleared = evaluateTournamentWeighInAndMatchPure({
  divisionLimitKg: 70.3,
  currentWeightKg: 69.1,
  medicalAptitudeVerified: true,
  insuranceActiveVerified: true,
  isMinor: true,
  guardianConsentVerified: true,
});
assert.equal(tournamentCleared.withinWeightLimit, true);
assert.equal(tournamentCleared.documentationCleared, true);
assert.equal(tournamentCleared.severity, 'ok');

const dojoOpsAlert = evaluateDojoOpsAndInstructorPathwayPure({
  tatamiAreaSqm: 45,
  assignedPractitioners: 20,
  instructorsAssignedCount: 1,
  sanitizationVerified: true,
  loggedSupervisedHours: 40,
  requiredSupervisedHours: 50,
  firstAidExpiryDate: '2025-05-01',
  referenceDateISO: '2026-12-13',
});
assert.equal(dojoOpsAlert.tatamiDensityStatus, 'SOBRECUPO');
assert.equal(dojoOpsAlert.firstAidExpired, true);
assert.equal(dojoOpsAlert.severity, 'alert');

// 5. Dual-Institution Isolation, Derived Role Block, Privacy Redaction & RBAC
const seedsDragon = buildStage15DevelopmentSeeds('inst_dojo_dragon_central');
const seedsNorte = buildStage15DevelopmentSeeds('inst_academia_combate_norte');
assert.ok(seedsDragon.length >= 4);
assert.ok(seedsNorte.length >= 3);
assert.notEqual(seedsDragon[0].institutionId, seedsNorte[0].institutionId);

const crossTenant = evaluateStage15AccessPure(seedsDragon[0], {
  uid: 'admin_norte',
  institutionId: 'inst_academia_combate_norte',
  role: 'Administrador',
});
assert.equal(crossTenant.allowed, false);

const derivedViewer = evaluateStage15AccessPure(seedsDragon[0], {
  uid: 'derived_1',
  institutionId: 'inst_dojo_dragon_central',
  role: 'Fisioterapeuta',
  ax02Code: 'AX-02-098',
});
assert.equal(derivedViewer.allowed, false);
assert.equal(isDerivedViewerStage15Pure('AX-02-098'), true);
assert.equal(isLeadershipStage15Pure('Administrador', 'AX-02-098'), false);
assert.equal(isMartialInstructorStage15Pure('Profesor', 'AX-02-024'), true);

// AX-15-077 strictly blocked for students/general members, allowed for leadership & health
const cap077 = getStage15Capability('AX-15-077')!;
const rec077 = {
  ...seedsDragon[0],
  ax15Code: 'AX-15-077',
  categoryId: '15.8' as const,
  privacyTier: cap077.privacyTier,
  protectionLevel: cap077.protectionLevel,
  participantUid: 'uid_minor_1',
  guardianUid: 'uid_tutor_1',
};
assert.equal(
  evaluateStage15AccessPure(rec077, {
    uid: 'uid_minor_1',
    institutionId: 'inst_dojo_dragon_central',
    role: 'Alumno',
  }).allowed,
  false
);
assert.equal(
  evaluateStage15AccessPure(rec077, {
    uid: 'uid_physio_1',
    institutionId: 'inst_dojo_dragon_central',
    role: 'Fisioterapeuta',
  }).allowed,
  true
);

// AX-15-027 clinical contact restriction redacted for athlete titular, unredacted for health/leadership
const rec027Norte = seedsNorte.find((r) => r.ax15Code === 'AX-15-027')!;
assert.ok(rec027Norte);
const sanitizedOwner = sanitizeStage15RecordForViewerPure(rec027Norte, {
  uid: 'athlete_norte_03',
  institutionId: 'inst_academia_combate_norte',
  role: 'Atleta/Deportista',
});
assert.ok(sanitizedOwner);
assert.equal(sanitizedOwner?.payload.internalSafetyNote, '[Reservado para Staff / Dirección / Salud]');
assert.equal(canWriteStage15RecordPure(getStage15Capability('AX-15-027')!, { role: 'Profesor' }), false);
assert.equal(canWriteStage15RecordPure(getStage15Capability('AX-15-027')!, { role: 'Fisioterapeuta' }), true);

// 6. Safety Gates: Non-Clinical Auto Prohibition, Minor Consent & Contact Auth, AX-15-027 External Source, Media HTTPS
assert.equal(
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE15.test('Diagnóstico médico automático y receta kinésica'),
  true
);

const cap027 = getStage15Capability('AX-15-027')!;
const restrictionMissingSource = validateStage15DraftPure(
  {
    institutionId: 'inst_academia_combate_norte',
    ax15Code: 'AX-15-027',
    sedeName: 'Sede Norte',
    tatamiZone: 'Ring / Área de Combate Controlado',
    disciplineOrService: 'Artes Marciales Mixtas (MMA)',
    responsibleName: 'Coord. Lucas Vera',
    clinicalRestrictionActive: true,
    externalProfessionalSource: '',
    restrictionUntilDate: '',
    payload: { contactRestrictionActive: true },
  },
  cap027
);
assert.equal(restrictionMissingSource.valid, false);
assert.ok(restrictionMissingSource.errors.some((e) => e.includes('profesional o institución externa')));

const cap021 = getStage15Capability('AX-15-021')!;
const minorSparringNoAuth = validateStage15DraftPure(
  {
    institutionId: 'inst_dojo_dragon_central',
    ax15Code: 'AX-15-021',
    sedeName: 'Dojo Central Dragón',
    tatamiZone: 'Tatami Formativo B (55 m² · Infantil/Iniciación)',
    disciplineOrService: 'Karate-Do Tradicional / WKF',
    responsibleName: 'Sensei Kenji Takahashi',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: true,
    contactAuthorizedVerified: false,
    payload: { contactLevelAllowed: 'Sparring técnico supervisado' },
  },
  cap021
);
assert.equal(minorSparringNoAuth.valid, false);
assert.ok(minorSparringNoAuth.errors.some((e) => e.includes('autorización expresa de contacto físico')));

const minorNoConsent = validateStage15DraftPure(
  {
    institutionId: 'inst_dojo_dragon_central',
    ax15Code: 'AX-15-071',
    sedeName: 'Dojo Central Dragón',
    tatamiZone: 'Tatami Formativo B',
    disciplineOrService: 'Judo Olímpico',
    responsibleName: 'Tutor',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: false,
    contactAuthorizedVerified: false,
    payload: { authorizedContactTier: 'Contacto marcado en paos' },
  },
  getStage15Capability('AX-15-071')!
);
assert.equal(minorNoConsent.valid, false);

const clinicalAutoBlocked = validateStage15DraftPure(
  {
    institutionId: 'inst_dojo_dragon_central',
    ax15Code: 'AX-15-005',
    sedeName: 'Dojo Central Dragón',
    tatamiZone: 'Tatami Principal A',
    disciplineOrService: 'Karate-Do Tradicional / WKF',
    responsibleName: 'Sensei Kenji Takahashi',
    payload: { summaryNotes: 'Plan incluye prescripción farmacológica y diagnóstico clínico automático' },
  },
  getStage15Capability('AX-15-005')!
);
assert.equal(clinicalAutoBlocked.valid, false);

assert.equal(isHttpsMediaUrlStage15Pure('javascript:alert(1)'), false);
assert.equal(isHttpsMediaUrlStage15Pure('data:text/html;base64,abc'), false);
assert.equal(isHttpsMediaUrlStage15Pure('https://cdn.athlonix.org/acta-cinturon.pdf'), true);

// 7. Workflow Transitions, Locking, Additive Amendments, Batch Idempotency, Minimized CSV & Analytics
const trRes = transitionStage15WorkflowPure(seedsDragon[0], 'Validado', {
  uid: 'sensei_1',
  name: 'Sensei Kenji Takahashi',
  role: 'Director Técnico (DT)',
});
assert.equal(trRes.ok, true);
assert.equal(trRes.record?.status, 'Validado');

const lockRes = closeAndLockStage15RecordPure(trRes.record!, {
  uid: 'sensei_1',
  name: 'Sensei Kenji Takahashi',
  role: 'Director Técnico (DT)',
});
assert.equal(lockRes.ok, true);
assert.equal(lockRes.record?.isLocked, true);

const blockedAfterLock = transitionStage15WorkflowPure(lockRes.record!, 'Borrador', {
  uid: 'sensei_1',
  name: 'Sensei Kenji Takahashi',
  role: 'Director Técnico (DT)',
});
assert.equal(blockedAfterLock.ok, false);

const amendRes = appendStage15CorrectionPure(
  lockRes.record!,
  {
    reason: 'Corrección de nombre de segundo examinador en acta',
    correctionText: 'Se deja constancia aditiva: integró la mesa el Inst. Martín Álvarez (3° Dan).',
  },
  { uid: 'sensei_1', name: 'Sensei Kenji Takahashi', role: 'Director Técnico (DT)' }
);
assert.equal(amendRes.ok, true);
assert.equal(amendRes.record?.corrections.length, 1);

const logged = appendStage15AccessLogPure(
  amendRes.record!,
  { uid: 'sensei_1', institutionId: 'inst_dojo_dragon_central', role: 'Director Técnico (DT)' },
  'EXPORT_CREDENTIAL'
);
assert.equal(logged.accessLogs.length, 1);

const fp = buildStage15BatchFingerprint('inst_dojo_dragon_central', {
  ax15Code: 'AX-15-008',
  sedeName: 'Dojo Central Dragón',
  tatamiZone: 'Tatami Principal A (80 m² · WKF/BJJ)',
  disciplineOrService: 'Karate-Do Tradicional / WKF',
  responsibleName: 'Sensei Kenji Takahashi (5° Dan)',
  participantName: 'Lucía Fernández',
});
assert.ok(fp.includes('AX-15-008'));

const batchPreview = buildStage15BatchPreviewPure(
  'inst_dojo_dragon_central',
  [
    {
      ax15Code: 'AX-15-008',
      sedeName: 'Dojo Central Dragón',
      tatamiZone: 'Tatami Principal A (80 m² · WKF/BJJ)',
      disciplineOrService: 'Karate-Do Tradicional / WKF',
      responsibleName: 'Sensei Kenji Takahashi (5° Dan)',
      participantName: 'Lucía Fernández',
    },
    {
      ax15Code: 'AX-15-008',
      sedeName: 'Dojo Central Dragón',
      tatamiZone: 'Tatami Principal A (80 m² · WKF/BJJ)',
      disciplineOrService: 'Karate-Do Tradicional / WKF',
      responsibleName: 'Sensei Kenji Takahashi (5° Dan)',
      participantName: 'Tomás Ibáñez',
    },
  ],
  seedsDragon
);
assert.equal(batchPreview.totalRows, 2);
assert.equal(batchPreview.duplicateCount, 1);
assert.equal(batchPreview.validCount, 1);
assert.equal(batchPreview.invalidCount, 1);

const csvRow = mapStage15RecordToMinimizedExportRowPure(seedsDragon[0]);
assert.equal(csvRow.codigo, 'AX-15-008');
assert.equal(csvRow.dniEnmascarado, '***-342');
assert.equal(maskDniStage15Pure('44987654'), '***-654');

const analytics = computeStage15AnalyticsPure(seedsDragon);
assert.equal(analytics.totalRecords, seedsDragon.length);
assert.ok(analytics.lockedCount >= 1);
assert.ok(analytics.minorConsentCompleteCount >= 1);

// 8. Firestore FieldValue & Timestamp preservation check
const { sanitizeFirestoreValueStage15 } = await import('../src/lib/athlonixStage15Service');
const sanitizedDoc = sanitizeFirestoreValueStage15({
  nested: { a: undefined, b: 'ok' },
  updatedAt: serverTimestamp(),
  createdAt: Timestamp.now(),
}) as Record<string, unknown>;
assert.equal(sanitizedDoc.updatedAt instanceof FieldValue, true, 'serverTimestamp() must remain a Firestore FieldValue');
assert.equal(sanitizedDoc.createdAt instanceof Timestamp, true, 'Timestamp must remain a Firestore Timestamp');
assert.deepEqual(sanitizedDoc.nested, { b: 'ok' });

console.log('ATHLONIX Stage 15 comprehensive unit & security verification passed (100/100 AX-15 functions).');
