import assert from 'node:assert/strict';
import { ATHLONIX_ROLE_PROFILES, isAx02ClinicalAuthorized } from '../src/data/athlonixRoleCatalog';
import { ALL_ROLES, SYSTEM_MODULES } from '../src/data/catalog';
import {
  doesRoleRequireAssignedProfessor,
  isProfessorCoachRole,
} from '../src/lib/membershipUtils';
import {
  canAccessPersonPrivateDossier,
  isHealthClinicalRole,
  roleToCentralProfileKind,
  type CentralPersonRecord,
} from '../src/lib/personasFirestore';
import {
  getActivityCapabilityProfile,
  getActivityQuickNodes,
  getRoleCapabilityMatrixAuditSummary,
  isActivityAssignableCoach,
  isActivityRegistrationApprover,
  isFunctionAllowedForActivity,
  isModuleAllowedForActivity,
} from '../src/lib/roleCapabilityMatrix';
import type { SportProRole } from '../src/types/sportpro';

const allModuleIds = new Set(SYSTEM_MODULES.map((m) => m.id));

// 1. Audit summary & coverage across all 14 base roles + 100 AX-02 roles
const audit = getRoleCapabilityMatrixAuditSummary();
assert.equal(audit.totalAx02Profiles, ATHLONIX_ROLE_PROFILES.length);
assert.equal(audit.totalAx02Profiles, 100);
assert.deepEqual(audit.emptyProfiles, []);

for (const baseRole of ALL_ROLES) {
  const prof = getActivityCapabilityProfile({ baseRole });
  assert.ok(prof.allowedModuleIds.size > 0, `Base role ${baseRole} must allow at least 1 module`);
  for (const qId of prof.quickNodeIds) {
    assert.ok(allModuleIds.has(qId), `Quick node "${qId}" for ${baseRole} must exist in SYSTEM_MODULES`);
  }
  const quickNodes = getActivityQuickNodes(baseRole);
  assert.ok(quickNodes.length > 0, `Base role ${baseRole} must expose quick navigation nodes`);
}

for (const ax of ATHLONIX_ROLE_PROFILES) {
  const cap = getActivityCapabilityProfile({ baseRole: ax.baseRole, ax02RoleCode: ax.code });
  assert.ok(
    cap.allowedModuleIds.size >= 3,
    `${ax.code} (${ax.title}) must enable >= 3 operational modules (got ${cap.allowedModuleIds.size})`
  );
  assert.ok(
    cap.quickNodeIds.length >= 2,
    `${ax.code} (${ax.title}) must expose >= 2 quick nodes`
  );
  for (const modId of cap.allowedModuleIds) {
    assert.ok(allModuleIds.has(modId), `${ax.code} references unknown module "${modId}"`);
  }
  for (const qId of cap.quickNodeIds) {
    assert.ok(allModuleIds.has(qId), `${ax.code} quick node "${qId}" must exist in SYSTEM_MODULES`);
  }
}

// 2. Scoped Admin & Support separation (vs Leadership Approvers)
const nonApproverScopedAdmins = [
  'AX-02-014', // Recepción
  'AX-02-015', // Asesor de inscripciones
  'AX-02-020', // Caja / mostrador
  'AX-02-054', // Encargado comedor
  'AX-02-081', // Mantenimiento
  'AX-02-084', // Seguridad e higiene
  'AX-02-086', // Transporte
  'AX-02-088', // Soporte IT
  'AX-02-089', // Auditor de cumplimiento
];

for (const code of nonApproverScopedAdmins) {
  const ax = ATHLONIX_ROLE_PROFILES.find((r) => r.code === code)!;
  assert.equal(
    isActivityRegistrationApprover(ax.baseRole, ax.code),
    false,
    `${code} (${ax.title}) must NOT approve pending registrations`
  );
  const cap = getActivityCapabilityProfile({ baseRole: ax.baseRole, ax02RoleCode: ax.code });
  assert.equal(cap.canApproveOnboarding, false);
  assert.ok(!cap.allowedModuleIds.has('aprobacion_usuarios'), `${code} must not unlock aprobacion_usuarios`);
  assert.ok(!cap.allowedModuleIds.has('contratos_fichajes'), `${code} must not unlock contratos_fichajes`);
  assert.ok(!cap.allowedModuleIds.has('ficha_medica'), `${code} must not unlock clinical ficha_medica`);
}

// Cashier gets POS/billing/wallet, not approvals or clinical records
const cashierCap = getActivityCapabilityProfile({ baseRole: 'Administrador', ax02RoleCode: 'AX-02-020' });
assert.ok(cashierCap.allowedModuleIds.has('cuotas_planes_cobros'));
assert.ok(cashierCap.allowedModuleIds.has('billetera_virtual'));
assert.ok(!cashierCap.allowedModuleIds.has('aprobacion_usuarios'));

// Leadership & Head Coaches can approve registrations
for (const code of ['AX-02-001', 'AX-02-002', 'AX-02-004', 'AX-02-011', 'AX-02-016', 'AX-02-061', 'AX-02-090']) {
  const ax = ATHLONIX_ROLE_PROFILES.find((r) => r.code === code)!;
  assert.equal(
    isActivityRegistrationApprover(ax.baseRole, ax.code),
    true,
    `${code} (${ax.title}) should be allowed to approve registrations`
  );
}

// 3. Strict clinical isolation & function-level gating
const nonClinicalWellness = ['AX-02-047', 'AX-02-053', 'AX-02-054', 'AX-02-055', 'AX-02-056', 'AX-02-058', 'AX-02-059', 'AX-02-060'];
for (const code of nonClinicalWellness) {
  const ax = ATHLONIX_ROLE_PROFILES.find((r) => r.code === code)!;
  assert.equal(isAx02ClinicalAuthorized(code), false);
  assert.equal(isHealthClinicalRole(ax.baseRole, code), false);

  const psychMod = SYSTEM_MODULES.find((m) => m.id === 'psicologia_deportiva')!;
  const kineMod = SYSTEM_MODULES.find((m) => m.id === 'kinesiologia_rtp')!;
  const fichaMedMod = SYSTEM_MODULES.find((m) => m.id === 'ficha_medica')!;
  assert.equal(isModuleAllowedForActivity(psychMod, { baseRole: ax.baseRole, ax02RoleCode: code }), false);
  assert.equal(isModuleAllowedForActivity(kineMod, { baseRole: ax.baseRole, ax02RoleCode: code }), false);
  assert.equal(isModuleAllowedForActivity(fichaMedMod, { baseRole: ax.baseRole, ax02RoleCode: code }), false);

  assert.equal(
    isFunctionAllowedForActivity(
      { id: 'test_clinical_fn_blocked', hostModuleId: 'entrenamientos', allowedRoles: ALL_ROLES, requiresClinicalRestriction: true },
      { baseRole: ax.baseRole, ax02RoleCode: code }
    ),
    false,
    `${code} must be blocked from requiresClinicalRestriction functions`
  );
}

// Clinical authors retain clinical access
const kineCap = getActivityCapabilityProfile({ baseRole: 'Fisioterapeuta', ax02RoleCode: 'AX-02-041' });
assert.equal(kineCap.clinicalAccessTier, 'clinical_restricted');
assert.ok(kineCap.allowedModuleIds.has('kinesiologia_rtp'));
assert.ok(kineCap.allowedModuleIds.has('ficha_medica'));
assert.equal(
  isFunctionAllowedForActivity(
    { id: 'test_clinical_fn_allowed', hostModuleId: 'kinesiologia_rtp', allowedRoles: ALL_ROLES, requiresClinicalRestriction: true },
    { baseRole: 'Fisioterapeuta', ax02RoleCode: 'AX-02-041' }
  ),
  true
);

// Dossier privacy: 098 derived readonly vs 047 massage vs 041 kine
const dummyPerson: CentralPersonRecord = {
  id: 'per_test',
  institutionId: 'inst_1',
  ownerUid: 'u1',
  linkedUserId: 'u_athlete',
  legajoCode: 'LEG-1',
  dedupeHash: 'h_1',
  fullName: 'Atleta Prueba',
  profileKind: 'Deportista',
  roleTag: 'Atleta/Deportista',
  primaryDiscipline: 'Fútbol',
  disciplineIds: ['disc_1'],
  categoryName: 'Primera',
  groupNames: [],
  squadRole: 'Titular',
  jerseyNumber: '9',
  positionOrSpecialty: 'Delantero',
  status: 'Activo',
  isMinor: false,
  minorProtectionLevel: 'standard',
  availabilityPct: 100,
  attendancePct: 90,
  medicalBadge: 'Vigente',
  feeStatus: 'Al día',
  passportScore: 85,
  smartQrCode: 'QR-1',
  guardianUids: [],
  createdAtISO: '2026-01-01T00:00:00Z',
  updatedAtISO: '2026-01-01T00:00:00Z',
};

const massageDossier = canAccessPersonPrivateDossier({
  currentUid: 'u_mas',
  role: 'Fisioterapeuta',
  ax02RoleCode: 'AX-02-047',
  person: dummyPerson,
});
assert.equal(massageDossier.canViewClinicalNotes, false);

const derivanteDossier = canAccessPersonPrivateDossier({
  currentUid: 'u_der',
  role: 'Usuario general',
  ax02RoleCode: 'AX-02-098',
  person: dummyPerson,
});
assert.equal(derivanteDossier.canViewClinicalNotes, true);
assert.equal(derivanteDossier.canEdit, false);

const kineDossier = canAccessPersonPrivateDossier({
  currentUid: 'u_kin',
  role: 'Fisioterapeuta',
  ax02RoleCode: 'AX-02-041',
  person: dummyPerson,
});
assert.equal(kineDossier.canViewClinicalNotes, true);
assert.equal(kineDossier.canEdit, true);

// 4. Coach assignability & registration professor requirement
const nonAssignableCoachRoles = ['AX-02-029', 'AX-02-030', 'AX-02-054', 'AX-02-067', 'AX-02-069', 'AX-02-070', 'AX-02-087'];
for (const code of nonAssignableCoachRoles) {
  const ax = ATHLONIX_ROLE_PROFILES.find((r) => r.code === code)!;
  assert.equal(isActivityAssignableCoach(ax.baseRole, code), false);
  assert.equal(isProfessorCoachRole(ax.baseRole, code), false);
}

for (const code of ['AX-02-021', 'AX-02-024', 'AX-02-031', 'AX-02-063', 'AX-02-072']) {
  const ax = ATHLONIX_ROLE_PROFILES.find((r) => r.code === code)!;
  assert.equal(isActivityAssignableCoach(ax.baseRole, code), true);
  assert.equal(isProfessorCoachRole(ax.baseRole, code), true);
}

// Roles that require vs do NOT require selecting an assigned professor on signup
const noProfRequiredCases: Array<[SportProRole, string?]> = [
  ['Presidente', 'AX-02-001'],
  ['Administrador', 'AX-02-014'],
  ['Administrador', 'AX-02-020'],
  ['Fisioterapeuta', 'AX-02-041'],
  ['Nutricionista', 'AX-02-050'],
  ['Usuario general', 'AX-02-091'], // Tutor legal
  ['Usuario general', 'AX-02-092'], // Adulto autorizado retiro
  ['Usuario general', 'AX-02-093'], // Delegado
  ['Usuario general', 'AX-02-095'], // Voluntario
  ['Usuario general', 'AX-02-096'], // Socio colaborador
  ['Usuario general', 'AX-02-097'], // Proveedor externo
  ['Usuario general', 'AX-02-098'], // Profesional derivante
  ['Usuario general', 'AX-02-099'], // Observador solo lectura
  ['Usuario general', 'AX-02-100'], // Invitado temporal
];

for (const [role, code] of noProfRequiredCases) {
  assert.equal(
    doesRoleRequireAssignedProfessor(role, code),
    false,
    `${role} (${code ?? 'base'}) must NOT require selecting a coach during registration`
  );
}

const profRequiredCases: Array<[SportProRole, string?]> = [
  ['Atleta/Deportista', undefined],
  ['Alumno', undefined],
  ['Cliente', undefined],
  ['Atleta/Deportista', 'AX-02-094'], // Capitán
  ['Cliente', 'AX-02-039'], // Socio / cliente recurrente
];

for (const [role, code] of profRequiredCases) {
  assert.equal(
    doesRoleRequireAssignedProfessor(role, code),
    true,
    `${role} (${code ?? 'base'}) should require selecting an assigned coach`
  );
}

// 5. External & Family specialized profiles (2.10) have tailored modules + CentralProfileKind
assert.equal(roleToCentralProfileKind('Usuario general', 'AX-02-091'), 'Padre/Tutor');

const tutorCap = getActivityCapabilityProfile({ baseRole: 'Usuario general', ax02RoleCode: 'AX-02-091' });
assert.ok(tutorCap.allowedModuleIds.has('mem_mis_cuotas_comprobantes_ars'));
assert.ok(tutorCap.allowedModuleIds.has('portal_familias'));
assert.ok(!tutorCap.allowedModuleIds.has('cuotas_planes_cobros'));

const pickupCap = getActivityCapabilityProfile({ baseRole: 'Usuario general', ax02RoleCode: 'AX-02-092' });
assert.ok(pickupCap.allowedModuleIds.has('mem_mis_autorizados_retiro_emergencia'));
assert.ok(pickupCap.allowedModuleIds.has('pasaporte_socio'));
assert.ok(!pickupCap.allowedModuleIds.has('billetera_virtual'));

const vendorCap = getActivityCapabilityProfile({ baseRole: 'Usuario general', ax02RoleCode: 'AX-02-097' });
assert.ok(vendorCap.allowedModuleIds.has('compras_proveedores'));
assert.ok(vendorCap.allowedModuleIds.has('inventario'));
assert.ok(!vendorCap.allowedModuleIds.has('portal_deportista'));

const observerCap = getActivityCapabilityProfile({ baseRole: 'Usuario general', ax02RoleCode: 'AX-02-099' });
assert.ok(observerCap.allowedModuleIds.has('competencias'));
assert.ok(observerCap.allowedModuleIds.has('estadisticas'));
assert.ok(!observerCap.allowedModuleIds.has('billetera_virtual'));
assert.ok(!observerCap.allowedModuleIds.has('auditoria'));

const guestCap = getActivityCapabilityProfile({ baseRole: 'Usuario general', ax02RoleCode: 'AX-02-100' });
assert.ok(guestCap.allowedModuleIds.has('calendario'));
assert.ok(!guestCap.allowedModuleIds.has('ficha_medica'));

console.log('roleCapabilityMatrix.test.ts PASSED (all base + 100 AX-02 activity RBAC checks)');
