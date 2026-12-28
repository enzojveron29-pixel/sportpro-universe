import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FieldValue, Timestamp, serverTimestamp } from 'firebase/firestore';
import { inferOrgProfileFromInstitution } from '../src/data/athlonixOrgCatalog.ts';
import { ATHLONIX_ROLE_PROFILES } from '../src/data/athlonixRoleCatalog.ts';
import {
  ATHLONIX_STAGE20_CAPABILITIES,
  ATHLONIX_STAGE20_CATEGORIES,
  STAGE20_GEODATA_PROTECTION_NOTICE,
  STAGE20_LOCAL_ANALYTICS_NOTICE,
  STAGE20_NON_CLINICAL_BOUNDARY_NOTICE,
  getStage20AuditSummary,
  getStage20Capability,
} from '../src/data/athlonixStage20Catalog.ts';
import {
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE20,
  SENSITIVE_GEODATA_REGEX_STAGE20,
  appendStage20AccessLogPure,
  appendStage20CorrectionPure,
  buildStage20BatchPreviewPure,
  buildStage20DevelopmentSeeds,
  canWriteStage20RecordPure,
  closeAndLockStage20RecordPure,
  computeStage20AnalyticsPure,
  evaluateFamilyCommsAndSeasonEvalPure,
  evaluateGearFirstAidAndConsumablesPure,
  evaluateGroupRatioAndPickupSafetyPure,
  evaluateLodgingDiningAndEcoWastePure,
  evaluateRouteWeatherAndContingencyPure,
  evaluateStage20AccessPure,
  hasSensitiveGeodataStage20Pure,
  isCampCoordinatorOrStaffStage20Pure,
  isDerivedViewerStage20Pure,
  isHealthClinicalRoleStage20Pure,
  isHttpsMediaUrlStage20Pure,
  isLeadershipStage20Pure,
  mapStage20RecordToMinimizedExportRowPure,
  maskDniStage20Pure,
  sanitizeStage20RecordForViewerPure,
  transitionStage20WorkflowPure,
  validateStage20DraftPure,
} from '../src/lib/athlonixStage20Pure.ts';

// 1. Catalog Completeness: 10 categories x 10 capabilities = 100 unique AX-20 functions
assert.equal(ATHLONIX_STAGE20_CATEGORIES.length, 10, 'Must define exactly 10 Stage 20 categories (20.1..20.10)');
assert.equal(ATHLONIX_STAGE20_CAPABILITIES.length, 100, 'Must define exactly 100 Stage 20 capabilities');
assert.ok(STAGE20_NON_CLINICAL_BOUNDARY_NOTICE.includes('no emite diagnósticos médicos'));
assert.ok(STAGE20_LOCAL_ANALYTICS_NOTICE.includes('sin IA paga'));
assert.ok(STAGE20_GEODATA_PROTECTION_NOTICE.includes('AX-20-072'));

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-20-${String(i).padStart(3, '0')}`;
  const cap = getStage20Capability(code);
  assert.ok(cap, `${code} must exist in ATHLONIX_STAGE20_CAPABILITIES`);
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

for (const cat of ATHLONIX_STAGE20_CATEGORIES) {
  const count = ATHLONIX_STAGE20_CAPABILITIES.filter((c) => c.categoryId === cat.id).length;
  assert.equal(count, 10, `Category ${cat.id} (${cat.shortTitle}) must contain exactly 10 capabilities`);
}

const audit = getStage20AuditSummary();
assert.equal(audit.total, 100);
assert.equal(audit.categoriesCount, 10);
assert.equal(audit.existente, 0);
assert.equal(audit.parcial, 34);
assert.equal(audit.faltante, 66);
assert.equal(audit.existente + audit.parcial + audit.faltante, 100);
assert.equal(audit.implementedNow, 100);

// 2. Adaptive Institution Profile Inference & Camp/Colony Role Adaptation
const trekkingProfile = inferOrgProfileFromInstitution({
  name: 'Club Andino & Senderismo Cumbre',
  rubro: 'Trekking, Montaña y Salidas al Aire Libre',
});
assert.equal(trekkingProfile.code, 'AX-01-068');

const campProfile = inferOrgProfileFromInstitution({
  name: 'Colonia de Vacaciones Bosque Sur',
  rubro: 'Colonias y Campamentos Educativos',
});
assert.equal(campProfile.code, 'AX-01-069');
assert.ok(campProfile.adaptedRoles.length > 0, 'Camp profile must expose adapted roles');

for (const roleCode of ['AX-02-078', 'AX-02-079', 'AX-02-080', 'AX-02-090', 'AX-02-091', 'AX-02-092']) {
  assert.ok(
    ATHLONIX_ROLE_PROFILES.find((r) => r.code === roleCode),
    `${roleCode} role profile must exist in ATHLONIX_ROLE_PROFILES`
  );
}

// 3. Zero Paid AI Guard across all Stage 20 files and server.ts Stage 20 routes
const stage20SourcePaths = [
  path.resolve('src/data/athlonixStage20Catalog.ts'),
  path.resolve('src/lib/athlonixStage20Pure.ts'),
  path.resolve('src/lib/athlonixStage20Service.ts'),
  path.resolve('src/components/modules/shared/Stage20CapabilityWorkbench.tsx'),
];
for (const filePath of stage20SourcePaths) {
  const content = fs.readFileSync(filePath, 'utf8');
  assert.equal(
    /(@google\/genai|GoogleGenAI|openai|anthropic|claude-3|gpt-4)/i.test(content),
    false,
    `Stage 20 module ${path.basename(filePath)} must NOT import or invoke paid AI SDKs`
  );
}

const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
const stage20ServerIdx = serverSrc.indexOf('/api/stage20/catalog');
const videolabServerIdx = serverSrc.indexOf('VIDEOLAB PRO BACKEND');
assert.ok(stage20ServerIdx > 0 && videolabServerIdx > stage20ServerIdx, 'server.ts must expose /api/stage20/catalog before VIDEOLAB PRO BACKEND');
assert.equal(
  /(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(serverSrc.slice(stage20ServerIdx, videolabServerIdx)),
  false,
  'Stage 20 backend routes must NOT invoke paid AI SDKs'
);
for (const routeFragment of [
  '/api/stage20/records',
  '/api/stage20/records/:recordId/transition',
  '/api/stage20/records/:recordId/lock',
  '/api/stage20/records/:recordId/corrections',
  '/api/stage20/records/:recordId/history',
  '/api/stage20/export-minimized',
  '/api/stage20/records/bulk',
  '/api/stage20/calculators/group-ratio',
  '/api/stage20/calculators/route-weather',
  '/api/stage20/calculators/gear-stock',
  '/api/stage20/calculators/lodging-eco',
  '/api/stage20/calculators/season-eval',
]) {
  assert.ok(serverSrc.includes(routeFragment), `server.ts must expose ${routeFragment}`);
}

// 4. Five Deterministic Local Camp & Recreation Calculators
const ratioBlocked = evaluateGroupRatioAndPickupSafetyPure({
  ageTier: 'Inicial (4-5 años · Acompañamiento Permanente)',
  participantsCount: 18,
  leadersCount: 2,
  maxRatioLimit: 6,
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: true,
  outdoorActivityConsentVerified: false,
  pickupAuthorizedVerified: false,
});
assert.equal(ratioBlocked.exceedsRatio, true);
assert.equal(ratioBlocked.ratioActual, 9);
assert.equal(ratioBlocked.severity, 'alert');

const ratioOk = evaluateGroupRatioAndPickupSafetyPure({
  ageTier: 'Infantil B (9-11 años · Autonomía Media)',
  participantsCount: 16,
  leadersCount: 2,
  maxRatioLimit: 10,
  isMinor: true,
  guardianVerified: true,
  guardianConsentVerified: true,
  outdoorActivityConsentVerified: true,
  pickupAuthorizedVerified: true,
});
assert.equal(ratioOk.exceedsRatio, false);
assert.equal(ratioOk.readinessPct, 100);
assert.equal(ratioOk.severity, 'ok');

const weatherStorm = evaluateRouteWeatherAndContingencyPure({
  routeDistanceKm: 6,
  routeElevationM: 180,
  routeDifficulty: 'Alta',
  weatherCondition: 'Alerta Tormenta / Calor Extremo (Activar Alternativa)',
  tempC: 38,
  windKmh: 58,
  hasLeadGuide: true,
  hasBackupGuide: false,
  hasExternalPermit: false,
});
assert.equal(weatherStorm.weatherAction, 'SUSPENDER_SALIDA');
assert.equal(weatherStorm.safetyChecklistReady, false);
assert.equal(weatherStorm.severity, 'alert');

const weatherClear = evaluateRouteWeatherAndContingencyPure({
  routeDistanceKm: 4.5,
  routeElevationM: 90,
  routeDifficulty: 'Baja',
  weatherCondition: 'Despejado / Óptimo',
  tempC: 22,
  windKmh: 10,
  hasLeadGuide: true,
  hasBackupGuide: true,
  hasExternalPermit: true,
});
assert.equal(weatherClear.weatherAction, 'OPERAR_NORMAL');
assert.equal(weatherClear.safetyChecklistReady, true);
assert.equal(weatherClear.severity, 'ok');

const gearShort = evaluateGearFirstAidAndConsumablesPure({
  itemsExpected: 20,
  itemsReturnedOrOk: 12,
  firstAidExpiryISO: '2026-01-01',
  radiosAssigned: 2,
  groupsCount: 4,
});
assert.equal(gearShort.shortageFlag, true);
assert.equal(gearShort.expiryRisk, true);
assert.equal(gearShort.missingOrDamaged, 8);
assert.equal(gearShort.severity, 'alert');

const lodgingAlert = evaluateLodgingDiningAndEcoWastePure({
  capacityBeds: 12,
  occupiedBeds: 14,
  wasteTotalKg: 10,
  recycledKg: 3,
  participantsCount: 14,
  nightLeadersOnDuty: 0,
  requiredNightWatch: 1,
  hasAllergyNotes: true,
  declaredSource: '',
});
assert.equal(lodgingAlert.overbooked, true);
assert.equal(lodgingAlert.nightWatchCovered, false);
assert.equal(lodgingAlert.allergyGuardStatus, 'PENDIENTE_FUENTE');
assert.equal(lodgingAlert.severity, 'alert');

const lodgingOk = evaluateLodgingDiningAndEcoWastePure({
  capacityBeds: 20,
  occupiedBeds: 16,
  wasteTotalKg: 10,
  recycledKg: 7,
  participantsCount: 16,
  nightLeadersOnDuty: 2,
  requiredNightWatch: 1,
  hasAllergyNotes: true,
  declaredSource: 'Tutor Legal + Nutrición Institucional',
});
assert.equal(lodgingOk.allergyGuardStatus, 'CON_FUENTE_VALIDADA');
assert.equal(lodgingOk.severity, 'ok');

const seasonOk = evaluateFamilyCommsAndSeasonEvalPure({
  costTotalARS: 1000000,
  campDaysCount: 10,
  participantsCount: 50,
  previousSeasonParticipants: 40,
  continuingParticipantsCount: 38,
  satisfactionScore: 4.7,
});
assert.equal(seasonOk.costPerDayARS, 100000);
assert.equal(seasonOk.costPerParticipantDayARS, 2000);
assert.equal(seasonOk.attendanceDeltaPct, 25);
assert.equal(seasonOk.continuityRatePct, 76);
assert.equal(seasonOk.severity, 'ok');

// 5. Dual-Institution Isolation, Multi-Role RBAC, Derived Role Block & Privacy Redaction
const seedsNorte = buildStage20DevelopmentSeeds('inst_colonia_norte');
const seedsSur = buildStage20DevelopmentSeeds('inst_camp_sur');
assert.ok(seedsNorte.length >= 8);
assert.ok(seedsSur.length >= 8);
assert.notEqual(seedsNorte[0].institutionId, seedsSur[0].institutionId);

const crossTenant = evaluateStage20AccessPure(seedsNorte[0], {
  uid: 'admin_sur',
  institutionId: 'inst_camp_sur',
  role: 'Administrador',
});
assert.equal(crossTenant.allowed, false);

const derivedViewer = evaluateStage20AccessPure(seedsNorte[0], {
  uid: 'derived_readonly_1',
  institutionId: 'inst_colonia_norte',
  role: 'Fisioterapeuta',
  ax02Code: 'AX-02-098',
});
assert.equal(derivedViewer.allowed, false);
assert.equal(isDerivedViewerStage20Pure('AX-02-098'), true);
assert.equal(isLeadershipStage20Pure('Administrador', 'AX-02-098'), false);
assert.equal(isCampCoordinatorOrStaffStage20Pure('Profesor', 'AX-02-078'), true);
assert.equal(isHealthClinicalRoleStage20Pure('Fisioterapeuta', 'AX-02-047'), false);
assert.equal(isHealthClinicalRoleStage20Pure('Nutricionista', 'AX-02-043'), true);

// Allergy record AX-20-006 blocked for unrelated general user, allowed read-only for guardian, writable for staff/clinical
const rec006Sur = seedsSur.find((r) => r.ax20Code === 'AX-20-006')!;
assert.ok(rec006Sur);
assert.equal(
  evaluateStage20AccessPure(rec006Sur, {
    uid: 'peer_user_sur_99',
    institutionId: 'inst_camp_sur',
    role: 'Cliente',
  }).allowed,
  false
);
const guardianAccess006 = evaluateStage20AccessPure(rec006Sur, {
  uid: 'dev_uid_tutor_1',
  institutionId: 'inst_camp_sur',
  role: 'Usuario general',
  ax02Code: 'AX-02-091',
});
assert.equal(guardianAccess006.allowed, true);
assert.equal(guardianAccess006.readOnly, true);

// Sanitization removes gps fields on AX-20-072 even if injected and masks private fields when redacted
const dirty072 = {
  ...seedsNorte.find((r) => r.ax20Code === 'AX-20-072')!,
  payload: {
    speciesLabel: 'Hornero común',
    sectorLabelNoGps: 'Sendero Norte',
    latitude: -34.6037,
    longitude: -58.3816,
    gpsCoordinates: '-34.6037, -58.3816',
  },
};
const clean072 = sanitizeStage20RecordForViewerPure(dirty072, {
  uid: 'coord_norte_1',
  institutionId: 'inst_colonia_norte',
  role: 'Profesor',
  ax02Code: 'AX-02-078',
});
assert.ok(clean072);
assert.equal(clean072?.payload.latitude, undefined);
assert.equal(clean072?.payload.longitude, undefined);
assert.equal(clean072?.payload.gpsCoordinates, undefined);

const rec001SanitizedForTutor = sanitizeStage20RecordForViewerPure(seedsNorte[0], {
  uid: 'dev_uid_tutor_1',
  institutionId: 'inst_colonia_norte',
  role: 'Usuario general',
  ax02Code: 'AX-02-091',
});
assert.ok(rec001SanitizedForTutor);
assert.equal(rec001SanitizedForTutor?.participantDniMasked, '***-312');

assert.equal(
  canWriteStage20RecordPure(getStage20Capability('AX-20-099')!, { role: 'Profesor', ax02Code: 'AX-02-078' }),
  false
);
assert.equal(
  canWriteStage20RecordPure(getStage20Capability('AX-20-099')!, { role: 'Administrador', ax02Code: 'AX-02-002' }),
  true
);
assert.equal(
  canWriteStage20RecordPure(getStage20Capability('AX-20-068')!, { role: 'Usuario general', ax02Code: 'AX-02-090' }),
  true
);

// 6. Safety Gates: Non-Clinical Boundary, AX-20-072 GPS Block, Minor Consents, Allergy Source, Ratio & HTTPS Media
assert.equal(
  FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE20.test('Se prescribe dieta clínica automática y diagnóstico médico'),
  true
);
assert.equal(SENSITIVE_GEODATA_REGEX_STAGE20.test('Avistaje en -34.60372, -58.38159 cerca del lago'), true);
assert.equal(hasSensitiveGeodataStage20Pure('Sendero Arroyo Claro tramo norte'), false);

const gpsBlocked072 = validateStage20DraftPure(
  {
    institutionId: 'inst_colonia_norte',
    ax20Code: 'AX-20-072',
    sedeName: 'DEV_Colonia Norte',
    campZone: 'Sendero Interpretativo Arroyo Claro',
    disciplineOrService: 'Educación Ambiental',
    responsibleName: 'Guía Camila Ibarra',
    payload: {
      speciesLabel: 'Picaflor común',
      sectorLabelNoGps: 'Sendero Arroyo Claro',
      latitude: -34.6123,
      notes: 'coord: -34.6123, -58.3912',
    },
  },
  getStage20Capability('AX-20-072')!
);
assert.equal(gpsBlocked072.valid, false);
assert.ok(gpsBlocked072.errors.some((e) => e.includes('AX-20-072')));

const safe072 = validateStage20DraftPure(
  {
    institutionId: 'inst_colonia_norte',
    ax20Code: 'AX-20-072',
    sedeName: 'DEV_Colonia Norte',
    campZone: 'Sendero Interpretativo Arroyo Claro',
    disciplineOrService: 'Educación Ambiental',
    responsibleName: 'Guía Camila Ibarra',
    payload: {
      speciesLabel: 'Picaflor común',
      sectorLabelNoGps: 'Sendero Arroyo Claro — Sector Sauce Viejo',
      scheduledDateISO: '2026-07-15',
    },
  },
  getStage20Capability('AX-20-072')!
);
assert.equal(safe072.valid, true);

const minorMissingOutdoor = validateStage20DraftPure(
  {
    institutionId: 'inst_colonia_norte',
    ax20Code: 'AX-20-004',
    sedeName: 'DEV_Colonia Norte',
    campZone: 'Predio Central — Parque & Bosque Norte',
    disciplineOrService: 'Colonia',
    responsibleName: 'Coord. Martín Soria',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: true,
    outdoorActivityConsentVerified: false,
    payload: {
      guardianFullName: 'Laura Pereyra',
      routeName: 'Sendero Arroyo Claro',
    },
  },
  getStage20Capability('AX-20-004')!
);
assert.equal(minorMissingOutdoor.valid, false);
assert.ok(minorMissingOutdoor.errors.some((e) => e.includes('outdoorActivityConsentVerified')));

const minorMissingPickup = validateStage20DraftPure(
  {
    institutionId: 'inst_colonia_norte',
    ax20Code: 'AX-20-025',
    sedeName: 'DEV_Colonia Norte',
    campZone: 'Predio Central — Parque & Bosque Norte',
    disciplineOrService: 'Colonia',
    responsibleName: 'Coord. Martín Soria',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: true,
    pickupAuthorizedVerified: false,
    payload: {
      groupName: 'Grupo Zorros',
      pickupAuthorizedNames: 'Laura Pereyra',
    },
  },
  getStage20Capability('AX-20-025')!
);
assert.equal(minorMissingPickup.valid, false);
assert.ok(minorMissingPickup.errors.some((e) => e.includes('pickupAuthorizedVerified')));

const minorMissingImage = validateStage20DraftPure(
  {
    institutionId: 'inst_colonia_norte',
    ax20Code: 'AX-20-084',
    sedeName: 'DEV_Colonia Norte',
    campZone: 'Sector Fogón y Talleres Recreativos',
    disciplineOrService: 'Colonia',
    responsibleName: 'Coord. Martín Soria',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: true,
    imageConsentVerified: false,
    payload: {
      turnLabel: 'Turno 1',
      activityTitle: 'Fogón Cooperativo',
    },
  },
  getStage20Capability('AX-20-084')!
);
assert.equal(minorMissingImage.valid, false);
assert.ok(minorMissingImage.errors.some((e) => e.includes('imageConsentVerified')));

const minorMissingTravelComm = validateStage20DraftPure(
  {
    institutionId: 'inst_colonia_norte',
    ax20Code: 'AX-20-088',
    sedeName: 'DEV_Colonia Norte',
    campZone: 'Predio Central — Parque & Bosque Norte',
    disciplineOrService: 'Campamento',
    responsibleName: 'Coord. Martín Soria',
    isMinor: true,
    guardianVerified: true,
    guardianConsentVerified: true,
    travelCommConsentVerified: false,
    payload: {
      guardianFullName: 'Laura Pereyra',
      notes: 'Ventana de comunicación 19:30 hs.',
    },
  },
  getStage20Capability('AX-20-088')!
);
assert.equal(minorMissingTravelComm.valid, false);
assert.ok(minorMissingTravelComm.errors.some((e) => e.includes('travelCommConsentVerified')));

const allergyMissingSource = validateStage20DraftPure(
  {
    institutionId: 'inst_camp_sur',
    ax20Code: 'AX-20-066',
    sedeName: 'DEV_Sede Sur',
    campZone: 'Comedor Central & Enfermería de Campo',
    disciplineOrService: 'Comedor Campamento',
    responsibleName: 'Coord. Martín Soria',
    declaredSource: '',
    payload: {
      declaredAllergies: 'Sin TACC para 2 participantes',
    },
  },
  getStage20Capability('AX-20-066')!
);
assert.equal(allergyMissingSource.valid, false);
assert.ok(allergyMissingSource.errors.some((e) => e.includes('fuente verificable')));

const ratioExceededDraft = validateStage20DraftPure(
  {
    institutionId: 'inst_colonia_norte',
    ax20Code: 'AX-20-022',
    sedeName: 'DEV_Colonia Norte',
    campZone: 'Predio Central — Parque & Bosque Norte',
    disciplineOrService: 'Colonia',
    responsibleName: 'Coord. Martín Soria',
    payload: {
      groupName: 'Grupo Zorros',
      ageTier: 'Inicial (4-5 años · Acompañamiento Permanente)',
      participantsCount: 15,
      leadersCount: 2,
      maxRatioLimit: 6,
    },
  },
  getStage20Capability('AX-20-022')!
);
assert.equal(ratioExceededDraft.valid, false);
assert.ok(ratioExceededDraft.errors.some((e) => e.includes('AX-20-022')));

assert.equal(isHttpsMediaUrlStage20Pure('javascript:alert(1)'), false);
assert.equal(isHttpsMediaUrlStage20Pure('data:image/png;base64,abc'), false);
assert.equal(isHttpsMediaUrlStage20Pure('https://cdn.athlonix.org/autorizacion-colonia.pdf'), true);

// 7. Workflow Transitions, Lock Immutability, Additive Amendments, Batch Preview, Analytics & CSV
const trRes = transitionStage20WorkflowPure(seedsNorte[0], 'Documentación En Revisión', {
  uid: 'dir_norte_1',
  name: 'Dir. Luciana Méndez',
  role: 'Administrador',
});
assert.equal(trRes.ok, true);
assert.equal(trRes.record?.status, 'Documentación En Revisión');

const lockRes = closeAndLockStage20RecordPure(trRes.record!, {
  uid: 'dir_norte_1',
  name: 'Dir. Luciana Méndez',
  role: 'Administrador',
});
assert.equal(lockRes.ok, true);
assert.equal(lockRes.record?.isLocked, true);

const blockedAfterLock = transitionStage20WorkflowPure(lockRes.record!, 'Borrador', {
  uid: 'dir_norte_1',
  name: 'Dir. Luciana Méndez',
  role: 'Administrador',
});
assert.equal(blockedAfterLock.ok, false);

const amendRes = appendStage20CorrectionPure(
  lockRes.record!,
  {
    reason: 'Actualización de autorización de retiro en turno',
    correctionText: 'Se incorpora tío autorizado con DNI verificado en mesa de entrada.',
  },
  { uid: 'dir_norte_1', name: 'Dir. Luciana Méndez', role: 'Administrador' }
);
assert.equal(amendRes.ok, true);
assert.equal(amendRes.record?.corrections.length, 1);

const amendGpsBlocked = appendStage20CorrectionPure(
  seedsNorte.find((r) => r.ax20Code === 'AX-20-072')!,
  {
    reason: 'Nota ambiental',
    correctionText: 'Avistaje registrado en lat: -34.60372, lon: -58.38159',
  },
  { uid: 'dir_norte_1', name: 'Dir. Luciana Méndez', role: 'Administrador' }
);
assert.equal(amendGpsBlocked.ok, false);

const logged = appendStage20AccessLogPure(
  amendRes.record!,
  { uid: 'dir_norte_1', institutionId: 'inst_colonia_norte', role: 'Administrador' },
  'EXPORT_EXCURSION_SHEET'
);
assert.equal(logged.accessLogs.length, 1);

const batchPreview = buildStage20BatchPreviewPure(
  'inst_colonia_norte',
  [
    {
      ax20Code: 'AX-20-001',
      sedeName: 'DEV_Colonia Norte',
      campZone: 'Predio Central — Parque & Bosque Norte',
      disciplineOrService: 'Colonia',
      responsibleName: 'Coord. Martín Soria',
      participantName: 'DEV_Tomás Valdez (9 años)',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      payload: {
        turnLabel: 'Turno 1',
        ageTier: 'Infantil B (9-11 años)',
        guardianFullName: 'Laura Pereyra',
        guardianPhone: '+54 9 11 4500-9012',
      },
    },
    {
      ax20Code: 'AX-20-001',
      sedeName: 'DEV_Colonia Norte',
      campZone: 'Predio Central — Parque & Bosque Norte',
      disciplineOrService: 'Colonia',
      responsibleName: 'Coord. Martín Soria',
      participantName: 'DEV_Mateo Silva (10 años)',
      isMinor: true,
      guardianVerified: true,
      guardianConsentVerified: true,
      payload: {
        turnLabel: 'Turno 1',
        ageTier: 'Infantil B (9-11 años)',
        guardianFullName: 'Patricia Silva',
        guardianPhone: '+54 9 11 4500-2211',
      },
    },
  ],
  seedsNorte
);
assert.equal(batchPreview.totalRows, 2);
assert.equal(batchPreview.duplicateRows, 1);
assert.equal(batchPreview.validRows, 1);
assert.equal(batchPreview.invalidRows, 1);

const csvRow = mapStage20RecordToMinimizedExportRowPure(seedsNorte[0]);
assert.equal(csvRow.codigo, 'AX-20-001');
assert.equal(maskDniStage20Pure('44987654'), '***-654');

const analytics = computeStage20AnalyticsPure(seedsNorte);
assert.equal(analytics.totalRecords, seedsNorte.length);
assert.ok(analytics.lockedRecords >= 1);
assert.ok(analytics.minorRecords >= 1);
assert.equal(analytics.consentedMinorRatePct, 100);
assert.ok(analytics.byCategory.length >= 6);

// 8. Firestore FieldValue & Timestamp preservation check
const { sanitizeFirestoreValueStage20 } = await import('../src/lib/athlonixStage20Service.ts');
const sanitizedDoc = sanitizeFirestoreValueStage20({
  nested: { a: undefined, b: 'ok' },
  updatedAt: serverTimestamp(),
  createdAt: Timestamp.now(),
}) as Record<string, unknown>;
assert.equal(sanitizedDoc.updatedAt instanceof FieldValue, true, 'serverTimestamp() must remain a Firestore FieldValue');
assert.equal(sanitizedDoc.createdAt instanceof Timestamp, true, 'Timestamp must remain a Firestore Timestamp');
assert.deepEqual(sanitizedDoc.nested, { b: 'ok' });

console.log('ATHLONIX Stage 20 comprehensive unit & security verification passed (100/100 AX-20 functions).');
