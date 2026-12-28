import assert from 'node:assert/strict';
import {
  ATHLONIX_ROLE_BY_ID,
  ATHLONIX_ROLE_CATEGORIES,
  ATHLONIX_ROLE_PROFILES,
  getAx02AuditSummary,
  getAx02RoleProfile,
  getAx02RolesByCategory,
  getAx02RolesForSector,
  inferDefaultAx02RoleForBaseRole,
  isAx02ClinicalAuthorized,
} from '../src/data/athlonixRoleCatalog';
import { getOrgProfile } from '../src/data/athlonixOrgCatalog';
import {
  buildBulkDryRunPreviewPure,
  evaluateAx02RoleAssignmentPure,
  resolveMembershipForInstitutionPure,
  validateAdaptiveOnboardingPure,
} from '../src/lib/athlonixValidation';
import {
  canAccessPersonPrivateDossier,
  type CentralPersonRecord,
} from '../src/lib/personasFirestore';
import type { UserProfile } from '../src/types/sportpro';

// 1. Exact 100-role catalog integrity across categories 2.1 .. 2.10
assert.equal(ATHLONIX_ROLE_CATEGORIES.length, 10, 'Must expose exactly 10 AX-02 role categories');
assert.equal(ATHLONIX_ROLE_PROFILES.length, 100, 'Must expose exactly 100 AX-02 role profiles');

const seenCodes = new Set<string>();
for (let i = 1; i <= 100; i++) {
  const code = `AX-02-${String(i).padStart(3, '0')}`;
  const prof = ATHLONIX_ROLE_BY_ID[code];
  assert.ok(prof, `Role ${code} must exist in ATHLONIX_ROLE_BY_ID`);
  assert.equal(prof.code, code);
  assert.equal(prof.number, i);
  assert.ok(!seenCodes.has(code), `Duplicate AX-02 code: ${code}`);
  seenCodes.add(code);
  assert.ok(prof.title.length >= 4, `${code} must have valid Spanish title`);
  assert.ok(prof.permissions.length >= 2, `${code} must define explicit granular permissions`);
  assert.ok(prof.compatibleSectors.length >= 1, `${code} must bind compatible AX-01 sectors`);
  assert.ok(
    prof.auditBaseline === 'EXISTENTE' ||
      prof.auditBaseline === 'PARCIAL' ||
      prof.auditBaseline === 'FALTANTE',
    `${code} must record baseline audit status`
  );
  assert.ok(prof.auditEvidence.trim().length >= 5, `${code} must include technical audit evidence`);
  assert.equal(getAx02RoleProfile(code)?.code, code);
}

for (const cat of ATHLONIX_ROLE_CATEGORIES) {
  const items = getAx02RolesByCategory(cat.id);
  assert.equal(items.length, 10, `Category ${cat.id} must have 10 roles`);
}

const auditSummary = getAx02AuditSummary();
assert.equal(auditSummary.total, 100);
assert.equal(
  auditSummary.existente + auditSummary.parcial + auditSummary.faltante,
  100,
  'Audit breakdown must sum to 100'
);

// 2. Adaptive sector adaptation (Club deportivo vs Centro de kinesiología vs Colegio)
const clubRoles = getAx02RolesForSector('1.1');
const clinicRoles = getAx02RolesForSector('1.3');
const eduRoles = getAx02RolesForSector('1.4');

assert.ok(clubRoles.some((r) => r.code === 'AX-02-024'), 'Club must expose Entrenador principal');
assert.ok(clinicRoles.some((r) => r.code === 'AX-02-041'), 'Clinic must expose Kinesiólogo responsable');
assert.ok(eduRoles.some((r) => r.code === 'AX-02-061'), 'Education must expose Rector / Director académico');
assert.ok(
  !clinicRoles.some((r) => r.code === 'AX-02-026'),
  'Clinic should not treat Entrenador de arqueros as primary sector role'
);

// 3. Clinical isolation & derived read-only permissions
const clinicalCodes = ['AX-02-041', 'AX-02-042', 'AX-02-043', 'AX-02-044', 'AX-02-045', 'AX-02-050', 'AX-02-051', 'AX-02-057'];
const nonClinicalHealthWellnessCodes = ['AX-02-047', 'AX-02-053', 'AX-02-054', 'AX-02-055', 'AX-02-056', 'AX-02-058', 'AX-02-059', 'AX-02-060'];

for (const c of clinicalCodes) {
  assert.equal(isAx02ClinicalAuthorized(c), true, `${c} must have full clinical authorization`);
}
for (const nc of nonClinicalHealthWellnessCodes) {
  assert.equal(isAx02ClinicalAuthorized(nc), false, `${nc} must NEVER access restricted clinical notes`);
}
assert.equal(isAx02ClinicalAuthorized('AX-02-098'), false, 'Derived read-only AX-02-098 is not full clinical editor');

const devPatient: CentralPersonRecord = {
  id: 'dev_per_1',
  institutionId: 'inst_dev_clinica',
  ownerUid: 'dev_owner',
  linkedUserId: 'dev_uid_patient',
  legajoCode: 'DEV-001',
  dedupeHash: 'h_dev_001',
  fullName: 'DEV_TEST_Paciente Uno',
  profileKind: 'Deportista',
  roleTag: 'Atleta/Deportista',
  primaryDiscipline: 'Kinesiología',
  disciplineIds: ['disc_kin'],
  categoryName: 'Rehabilitación',
  groupNames: [],
  squadRole: 'Titular',
  jerseyNumber: '10',
  positionOrSpecialty: 'Rodilla LCA',
  status: 'Rehabilitación',
  isMinor: false,
  minorProtectionLevel: 'standard',
  availabilityPct: 60,
  attendancePct: 95,
  medicalBadge: 'Vigente',
  feeStatus: 'Al día',
  passportScore: 88,
  smartQrCode: 'QR-DEV-001',
  guardianUids: [],
  createdAtISO: '2026-12-01T10:00:00.000Z',
  updatedAtISO: '2026-12-01T10:00:00.000Z',
};

const kitchenDossierAccess = canAccessPersonPrivateDossier({
  role: 'Nutricionista',
  ax02RoleCode: 'AX-02-054',
  currentUid: 'dev_uid_viandas',
  person: devPatient,
});
assert.equal(
  kitchenDossierAccess.canViewClinicalNotes,
  false,
  'AX-02-054 (Encargado de viandas) cannot read clinical notes even with baseRole Nutricionista'
);

const derivedDossierAccess = canAccessPersonPrivateDossier({
  role: 'Fisioterapeuta',
  ax02RoleCode: 'AX-02-098',
  currentUid: 'dev_uid_derivante',
  person: devPatient,
});
assert.equal(derivedDossierAccess.allowed, true);
assert.equal(derivedDossierAccess.canViewClinicalNotes, true);
assert.equal(derivedDossierAccess.canEdit, false, 'AX-02-098 must be strictly read-only');
assert.equal(derivedDossierAccess.isDerivedReadOnly, true);

const kinesioDossierAccess = canAccessPersonPrivateDossier({
  role: 'Fisioterapeuta',
  ax02RoleCode: 'AX-02-041',
  currentUid: 'dev_uid_kinesio',
  person: devPatient,
});
assert.equal(kinesioDossierAccess.allowed, true);
assert.equal(kinesioDossierAccess.canViewClinicalNotes, true);
assert.equal(kinesioDossierAccess.canEdit, true);

// 4. License, expiration & minor safeguarding enforcement
const clinicOrg = getOrgProfile('AX-01-021');

const medMissingLicense = evaluateAx02RoleAssignmentPure({
  ax02RoleCode: 'AX-02-044',
  orgProfileId: clinicOrg.id,
  clinicalPrivacyAck: true,
});
assert.equal(medMissingLicense.valid, false, 'AX-02-044 without license must fail');

const medValid = evaluateAx02RoleAssignmentPure({
  ax02RoleCode: 'AX-02-044',
  orgProfileId: clinicOrg.id,
  professionalLicense: 'MN-55410',
  clinicalPrivacyAck: true,
});
assert.equal(medValid.valid, true, 'AX-02-044 with license and clinical privacy ack must pass');
assert.equal(medValid.clinicalAccessTier, 'clinical_restricted');
assert.equal(medValid.canEditClinicalDossier, true);

const tempMissingExpiry = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Invitado Temporal',
    dni: '36444555',
    birthDateISO: '1994-03-11',
    role: 'Usuario general',
    ax02RoleCode: 'AX-02-100',
    discipline: 'Invitados',
    categoryName: 'Acceso Temporal',
  },
  getOrgProfile('AX-01-001')
);
assert.equal(tempMissingExpiry.valid, false, 'AX-02-100 without expiresAtISO must fail');

const tempPastExpiry = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Invitado Vencido',
    dni: '36444556',
    birthDateISO: '1994-03-11',
    role: 'Usuario general',
    ax02RoleCode: 'AX-02-100',
    expiresAtISO: '2020-01-01',
    discipline: 'Invitados',
    categoryName: 'Acceso Temporal',
  },
  getOrgProfile('AX-01-001')
);
assert.equal(tempPastExpiry.valid, false, 'AX-02-100 with past expiresAtISO must fail');

const tempValidExpiry = validateAdaptiveOnboardingPure(
  {
    fullName: 'DEV_TEST_Invitado Vigente',
    dni: '36444557',
    birthDateISO: '1994-03-11',
    role: 'Usuario general',
    ax02RoleCode: 'AX-02-100',
    expiresAtISO: '2027-12-31',
    discipline: 'Invitados',
    categoryName: 'Acceso Temporal',
  },
  getOrgProfile('AX-01-001')
);
assert.equal(tempValidExpiry.valid, true, 'AX-02-100 with future expiresAtISO must pass');

// 5. Multi-institution distinct AX-02 roles on same dev user
const devMultiAx02User: UserProfile = {
  uid: 'dev_usr_ax02_01',
  officialId: 'DEV-AX02-01',
  displayName: 'DEV_TEST_Doble Rol',
  email: 'doble.ax02@athlonix.test',
  dni: '31222333',
  phone: '+54 9 11 5555-0101',
  role: 'Entrenador',
  feeStatus: 'Vigente',
  authMode: 'firebase',
  institutionIds: ['inst_dev_club', 'inst_dev_clinica'],
  activeInstitutionId: 'inst_dev_club',
  memberships: {
    inst_dev_club: {
      institutionId: 'inst_dev_club',
      userId: 'dev_usr_ax02_01',
      role: 'Entrenador',
      ax02RoleCode: 'AX-02-024',
      ax02RoleTitle: 'Entrenador principal',
      scopeLevel: 'discipline',
      sedeName: 'Campo Central',
      status: 'active',
    },
    inst_dev_clinica: {
      institutionId: 'inst_dev_clinica',
      userId: 'dev_usr_ax02_01',
      role: 'Fisioterapeuta',
      ax02RoleCode: 'AX-02-041',
      ax02RoleTitle: 'Kinesiólogo responsable',
      scopeLevel: 'institution',
      professionalLicense: 'MN-77889',
      sedeName: 'Sede Salud',
      status: 'active',
    },
  },
};

const clubMem = resolveMembershipForInstitutionPure(devMultiAx02User, 'inst_dev_club');
const clinicaMem = resolveMembershipForInstitutionPure(devMultiAx02User, 'inst_dev_clinica');
assert.equal(clubMem?.ax02RoleCode, 'AX-02-024');
assert.equal(clinicaMem?.ax02RoleCode, 'AX-02-041');
assert.equal(isAx02ClinicalAuthorized(clubMem?.ax02RoleCode), false);
assert.equal(isAx02ClinicalAuthorized(clinicaMem?.ax02RoleCode), true);

// 6. Bulk dry-run preview with rolAx02 & fechaExpiracion
const bulkCsvAx02 = [
  'nombre,dni,email,telefono,fechaNacimiento,rol,disciplina,categoria,esMenor,responsable,dniTutor,telefonoTutor,consentimiento,sede,alergias,fuenteAlergias,matricula,rolAx02,fechaExpiracion',
  'DEV_TEST_Med Salud,31000444,med.dev@athlonix.test,+54 9 11 4000-1000,1988-02-15,Fisioterapeuta,Medicina Deportiva,Staff,no,,,,,,,,MN-12345,AX-02-044,',
  'DEV_TEST_Med SinMatricula,31000445,med2.dev@athlonix.test,+54 9 11 4000-1001,1988-02-15,Fisioterapeuta,Medicina Deportiva,Staff,no,,,,,,,,,AX-02-044,',
  'DEV_TEST_Temp Valido,32000446,temp.dev@athlonix.test,+54 9 11 4000-1002,1995-07-01,Usuario general,Invitados,Temporal,no,,,,,,,,,AX-02-100,2027-06-30',
].join('\n');

const previewAx02 = buildBulkDryRunPreviewPure({
  rawText: bulkCsvAx02,
  institutionId: 'inst_dev_clinica',
  orgProfileId: 'AX-01-021',
});

assert.equal(previewAx02.totalRows, 3);
assert.equal(previewAx02.validCreateCount, 2, 'Two rows (licensed AX-02-044 + expiring AX-02-100) must pass');
assert.equal(previewAx02.errorCount, 1, 'Unlicensed AX-02-044 must fail dry-run');
assert.ok(inferDefaultAx02RoleForBaseRole('Fisioterapeuta'));

console.log(
  `ALL ATHLONIX AX-02 VERIFICATION ASSERTIONS PASSED (100 roles AX-02-001..AX-02-100, audit baseline=${auditSummary.existente}E/${auditSummary.parcial}P/${auditSummary.faltante}F, clinical isolation, derived readonly, license/expiry & multi-institution tests).`
);
