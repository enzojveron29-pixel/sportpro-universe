import assert from 'node:assert/strict';
import {
  ATHLONIX_ORG_PROFILES,
  ATHLONIX_SECTORS,
  getDietaryAllergySafetyNotice,
  getOrgProfile,
  getOrgProfilesBySector,
  inferOrgProfileFromInstitution,
} from '../src/data/athlonixOrgCatalog';
import {
  buildBulkDryRunPreviewPure,
  computeDeterministicIdempotencyKeyPure,
  resolveMembershipForInstitutionPure,
  validateAdaptiveOnboardingPure,
} from '../src/lib/athlonixValidation';
import { UserProfile } from '../src/types/sportpro';

// 1. Catalog Integrity: exact 100 AX-01-001 .. AX-01-100 across 10 sectors
assert.equal(ATHLONIX_SECTORS.length, 10, 'Must expose exactly 10 sectors');
assert.equal(ATHLONIX_ORG_PROFILES.length, 100, 'Must expose exactly 100 AX-01 profiles');

const seenIds = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const expectedCode = `AX-01-${String(i).padStart(3, '0')}`;
  const profile = getOrgProfile(expectedCode);
  assert.equal(profile.code, expectedCode, `Profile ${expectedCode} must resolve`);
  assert.equal(profile.number, i);
  assert.ok(!seenIds.has(profile.code), `Duplicate code ${expectedCode}`);
  seenIds.add(profile.code);
  assert.ok(profile.adaptedRoles.length >= 4, `${expectedCode} must have adapted roles`);
  assert.ok(profile.defaultDisciplinesOrServices.length >= 2, `${expectedCode} must have services`);
}

for (const sector of ATHLONIX_SECTORS) {
  const inSec = getOrgProfilesBySector(sector.id);
  assert.equal(inSec.length, 10, `Sector ${sector.id} must have 10 profiles`);
}

// 2. Institution inference across diverse sectors
assert.equal(inferOrgProfileFromInstitution({ name: 'Consultorio Kinesio Sur', rubro: 'Kinesiología' }).code, 'AX-01-021');
assert.equal(inferOrgProfileFromInstitution({ name: 'Colegio San Martín', rubro: 'Escuela Primaria' }).code, 'AX-01-032');
assert.equal(inferOrgProfileFromInstitution({ name: 'Polideportivo Municipal Oeste', rubro: 'Municipal' }).code, 'AX-01-073');
assert.equal(inferOrgProfileFromInstitution({ name: 'Programa Bienestar Empresa S.A.', rubro: 'Corporativo' }).code, 'AX-01-081');

// 3. Adaptive validation: minor protection & guardian consent
const primarySchool = getOrgProfile('AX-01-032');
const minorNoGuardian = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Lucia Alumno',
    dni: '49555666',
    birthDateISO: '2015-05-10',
    role: 'Alumno',
    discipline: 'Primaria',
    categoryName: '4° Grado',
    minorConsentAccepted: false,
  },
  primarySchool
);
assert.equal(minorNoGuardian.valid, false, 'Minor without guardian and consent must fail');
assert.ok(minorNoGuardian.errors.length >= 3);

const minorValid = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Lucia Alumno',
    dni: '49555666',
    birthDateISO: '2015-05-10',
    role: 'Alumno',
    discipline: 'Primaria',
    categoryName: '4° Grado',
    guardianName: 'DEV_TEST_Carlos Alumno',
    guardianDni: '28111222',
    guardianPhone: '+54 9 11 4444-5555',
    minorConsentAccepted: true,
  },
  primarySchool
);
assert.equal(minorValid.valid, true, 'Minor with complete guardian & consent must pass');

// 4. Health sector requires professional license & clinical privacy ack
const kinesioClinic = getOrgProfile('AX-01-021');
const fisioNoLicense = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Kinesio Uno',
    dni: '33111222',
    birthDateISO: '1990-01-12',
    role: 'Fisioterapeuta',
    discipline: 'Kinesiología Deportiva',
    categoryName: 'Turnos',
    clinicalPrivacyAck: true,
  },
  kinesioClinic
);
assert.equal(fisioNoLicense.valid, false, 'Clinical role without license must fail');

const fisioValid = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Kinesio Uno',
    dni: '33111222',
    birthDateISO: '1990-01-12',
    role: 'Fisioterapeuta',
    discipline: 'Kinesiología Deportiva',
    categoryName: 'Turnos',
    professionalLicense: 'MN-98712',
    clinicalPrivacyAck: true,
  },
  kinesioClinic
);
assert.equal(fisioValid.valid, true, 'Clinical role with license and ack must pass');

// 5. Dietary/allergy safety notices (non-diagnostic + source + estimation)
const allergyWarningResult = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Paciente Dos',
    dni: '35222333',
    birthDateISO: '1992-07-19',
    role: 'Usuario general',
    discipline: 'Nutrición',
    categoryName: 'Seguimiento',
    allergies: 'Alergia al maní',
    clinicalPrivacyAck: true,
  },
  getOrgProfile('AX-01-022')
);
assert.equal(allergyWarningResult.warnings.length, 2, 'Missing allergy source and validator should emit safety warnings');
const safetyNotice = getDietaryAllergySafetyNotice();
assert.ok(safetyNotice.nonDiagnosticNotice.toLowerCase().includes('no emite diagnósticos'));

// 6. Multi-institution membership & distinct role resolution across 2 dev institutions
const devMultiUser: UserProfile = {
  uid: 'dev_usr_multi_01',
  officialId: 'DEV-USR-01',
  displayName: 'DEV_TEST_Multi Role',
  email: 'multi.dev@athlonix.test',
  dni: '32000111',
  phone: '+54 9 11 0000-0001',
  role: 'Usuario general',
  feeStatus: 'Vigente',
  authMode: 'firebase',
  institutionIds: ['inst_dev_club', 'inst_dev_clinica'],
  activeInstitutionId: 'inst_dev_club',
  memberships: {
    inst_dev_club: {
      institutionId: 'inst_dev_club',
      userId: 'dev_usr_multi_01',
      role: 'Administrador',
      roleLabel: 'Responsable de Registro',
      sedeName: 'Sede Norte',
      status: 'active',
    },
    inst_dev_clinica: {
      institutionId: 'inst_dev_clinica',
      userId: 'dev_usr_multi_01',
      role: 'Fisioterapeuta',
      roleLabel: 'Kinesiólogo Matriculado',
      sedeName: 'Consultorio 2',
      status: 'active',
    },
  },
};

const memClub = resolveMembershipForInstitutionPure(devMultiUser, 'inst_dev_club');
const memClinic = resolveMembershipForInstitutionPure(devMultiUser, 'inst_dev_clinica');
assert.equal(memClub?.role, 'Administrador');
assert.equal(memClinic?.role, 'Fisioterapeuta');
assert.notEqual(memClub?.role, memClinic?.role, 'Same user must hold distinct roles across 2 institutions');

// 7. Bulk dry-run preview: create, update_existing, batch duplicate error, minor error & idempotency key stability
const sampleCsv = [
  'nombre,dni,email,telefono,fechaNacimiento,rol,disciplina,categoria,esMenor,responsable,dniTutor,telefonoTutor,consentimiento,sede,alergias,fuenteAlergias',
  'DEV_TEST_Alta Nueva,40111222,alta1@athlonix.test,+54 9 11 1111-2222,1996-02-10,Atleta/Deportista,Fútbol,Primera,no,,,,,Sede Sur,,',
  'DEV_TEST_Existente,38999000,exist@athlonix.test,+54 9 11 3333-4444,1995-04-12,Atleta/Deportista,Fútbol,Primera,no,,,,,Sede Sur,,',
  'DEV_TEST_Menor Invalido,49888777,minor.err@athlonix.test,+54 9 11 5555-6666,2014-01-05,Atleta/Deportista,Fútbol,Infantil,si,,,,,Sede Sur,,',
  'DEV_TEST_Duplicado Lote,40111222,alta1@athlonix.test,+54 9 11 1111-2222,1996-02-10,Atleta/Deportista,Fútbol,Primera,no,,,,,Sede Sur,,',
].join('\n');

const preview1 = buildBulkDryRunPreviewPure({
  rawText: sampleCsv,
  institutionId: 'inst_dev_club',
  orgProfileId: 'AX-01-001',
  existingMatchers: [
    { id: 'per_existing_1', fullName: 'DEV_TEST_Existente', dni: '38999000', email: 'exist@athlonix.test' },
  ],
});
const preview2 = buildBulkDryRunPreviewPure({
  rawText: sampleCsv,
  institutionId: 'inst_dev_club',
  orgProfileId: 'AX-01-001',
  existingMatchers: [
    { id: 'per_existing_1', fullName: 'DEV_TEST_Existente', dni: '38999000', email: 'exist@athlonix.test' },
  ],
});

assert.equal(preview1.totalRows, 4);
assert.equal(preview1.validCreateCount, 1);
assert.equal(preview1.validUpdateCount, 1);
assert.equal(preview1.errorCount, 2);
assert.equal(preview1.idempotencyKey, preview2.idempotencyKey, 'Idempotency key must be deterministic');
assert.equal(
  computeDeterministicIdempotencyKeyPure('a') !== computeDeterministicIdempotencyKeyPure('b'),
  true
);

// 8. Verification of AX-01-098, AX-01-099, AX-01-100 exact titles, adaptive fields & permissions
const p098 = getOrgProfile('AX-01-098');
const p099 = getOrgProfile('AX-01-099');
const p100 = getOrgProfile('AX-01-100');
assert.equal(p098.title, 'Centro de recreación infantil');
assert.equal(p099.title, 'Operador de colonias y vacaciones');
assert.equal(p100.title, 'Plataforma de profesionales independientes');

assert.equal(inferOrgProfileFromInstitution({ name: 'Centro Recreación Infantil Arcoíris', rubro: 'Recreación infantil' }).code, 'AX-01-098');
assert.equal(inferOrgProfileFromInstitution({ name: 'Colonia de Vacaciones Verano Feliz', rubro: 'Colonias' }).code, 'AX-01-099');
assert.equal(inferOrgProfileFromInstitution({ name: 'Red Profesionales Independientes Salud', rubro: 'Independientes' }).code, 'AX-01-100');

const p098MissingPickup = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Nino 098',
    dni: '51000981',
    birthDateISO: '2016-06-15',
    role: 'Alumno',
    discipline: 'Juegos Recreativos',
    categoryName: 'Sala 6-8',
    guardianName: 'DEV_TEST_Mama 098',
    guardianDni: '29000981',
    guardianPhone: '+54 9 11 4000-0098',
    minorConsentAccepted: true,
  },
  p098
);
assert.equal(p098MissingPickup.valid, false, 'AX-01-098 must require authorizedPickups');

const p098Valid = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Nino 098',
    dni: '51000981',
    birthDateISO: '2016-06-15',
    role: 'Alumno',
    discipline: 'Juegos Recreativos',
    categoryName: 'Sala 6-8',
    guardianName: 'DEV_TEST_Mama 098',
    guardianDni: '29000981',
    guardianPhone: '+54 9 11 4000-0098',
    minorConsentAccepted: true,
    extraFields: { authorizedPickups: 'Madre DNI 29000981 / Abuelo 14222333' },
  },
  p098
);
assert.equal(p098Valid.valid, true, 'AX-01-098 with guardian, consent and authorizedPickups must pass');

const p099Valid = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Colono 099',
    dni: '51000991',
    birthDateISO: '2015-03-20',
    role: 'Alumno',
    discipline: 'Colonia de Verano',
    categoryName: 'Grupo B',
    guardianName: 'DEV_TEST_Papa 099',
    guardianDni: '28000991',
    guardianPhone: '+54 9 11 4000-0099',
    minorConsentAccepted: true,
    extraFields: { seasonTurn: 'Enero · Turno Mañana' },
  },
  p099
);
assert.equal(p099Valid.valid, true, 'AX-01-099 with guardian, consent and seasonTurn must pass');

const p100ClinicalNoLicense = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Pro 100',
    dni: '33001001',
    birthDateISO: '1989-08-12',
    role: 'Fisioterapeuta',
    discipline: 'Kinesiología',
    categoryName: 'Agenda Online',
    clinicalPrivacyAck: true,
    extraFields: { professionalSpecialty: 'Kinesiología Deportiva', serviceModality: 'Híbrida' },
  },
  p100
);
assert.equal(p100ClinicalNoLicense.valid, false, 'AX-01-100 clinical role without license must fail');

const p100TrainerValid = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Coach 100',
    dni: '34001002',
    birthDateISO: '1991-09-05',
    role: 'Entrenador',
    discipline: 'Entrenamiento Personal',
    categoryName: 'Agenda Presencial',
    clinicalPrivacyAck: true,
    extraFields: { professionalSpecialty: 'Entrenamiento Funcional', serviceModality: 'Presencial' },
  },
  p100
);
assert.equal(p100TrainerValid.valid, true, 'AX-01-100 non-clinical Entrenador with specialty must pass');

const bulk098Json = JSON.stringify([
  {
    fullName: 'DEV_TEST_Colono Uno',
    dni: '52111098',
    email: 'colono1@athlonix.test',
    phone: '+54 9 11 6000-0001',
    birthDate: '2016-01-15',
    role: 'Alumno',
    discipline: 'Juegos Recreativos',
    categoryName: 'Sala 6-8',
    isMinor: true,
    guardianName: 'Tutor 098',
    guardianDni: '27111098',
    guardianPhone: '+54 9 11 6000-0099',
    minorConsentAccepted: true,
    authorizedPickups: 'Tutor 098 DNI 27111098',
  },
]);
const bulk098Preview = buildBulkDryRunPreviewPure({
  rawText: bulk098Json,
  institutionId: 'inst_dev_098',
  orgProfileId: 'AX-01-098',
});
assert.equal(bulk098Preview.validCreateCount, 1, 'Bulk AX-01-098 JSON with authorizedPickups should succeed');
assert.equal(bulk098Preview.errorCount, 0);

console.log('ALL ATHLONIX AX-01 VERIFICATION ASSERTIONS PASSED (100 profiles including 098-100, multi-membership, minor protection, clinical gating, bulk dry-run & idempotency).');
