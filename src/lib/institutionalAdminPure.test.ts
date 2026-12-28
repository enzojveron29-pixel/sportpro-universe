import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_GROUPS,
  ADMIN_MODULES,
  ADVANCED_ADMIN_TOOLS,
  EMPTY_ADMIN_BUNDLE,
  answerInstitutionalQueryLocal,
  buildDigitalTwinNodes,
  buildExpediente360,
  buildOrgTreeNodes,
  computeDecisionCenterItems,
  computeDaysUntilISO,
  computeRiskLevel,
  computeSemaforoDimensions,
} from './institutionalAdminPure';
import { buildEmptyFinanzasStore } from './finanzasUtils';
import type { HRStoreState } from './hrUtils';
import type { InstalacionesStoreState } from './instalacionesUtils';
import type { Institution } from '../types/sportpro';
import type { CentralPersonRecord } from './personasFirestore';

const MOCK_INSTITUTION: Institution = {
  id: 'inst_test_1',
  name: 'Club Atlético Prueba',
  code: 'CAP-01',
  rubro: 'Club Polideportivo',
  orgProfileId: 'AX-01-001',
  sectorCode: 'S1',
  orgProfileTitle: 'Club Polideportivo',
  primaryColor: '#C83246',
  secondaryColor: '#3B7DDD',
  crestInitials: 'CAP',
  plan: 'Pro Club',
  feeStatus: 'Vigente',
  currency: 'ARS$',
  ownerId: 'uid_owner',
  minorGuardianRequired: true,
  clinicalPrivacyEnabled: false,
  enabledServices: ['Fútbol', 'Natación'],
  branches: [
    {
      id: 'br_1',
      name: 'Sede Central',
      code: 'CENTRAL',
      address: 'Av. Principal 100',
      isPrimary: true,
      active: true,
    },
    {
      id: 'br_2',
      name: 'Anexo Norte',
      code: 'NORTE',
      address: 'Calle Norte 200',
      isPrimary: false,
      active: true,
    },
  ],
};

const MOCK_HR: HRStoreState = {
  staff: [
    {
      id: 'st_1',
      legajoCode: 'LEG-001',
      fullName: 'Laura Gómez',
      dni: '30111222',
      cuil: '27-30111222-3',
      roleTitle: 'Entrenadora Principal',
      department: 'Cuerpo Técnico',
      contractType: 'Relación de Dependencia',
      status: 'Activo',
      hourlyRateARS: 0,
      fixedMonthlyARS: 600000,
      weeklyTargetHours: 30,
      loggedHoursMonth: 120,
      bankAlias: 'laura.club',
      phone: '1155551111',
      email: 'laura@club.com',
      hireDateISO: '2024-02-01',
      assignedCategories: 'Sede Central · Primera',
      certifications: [],
      updatedAtISO: '2026-01-01T00:00:00.000Z',
    },
  ],
  payrolls: [],
  shifts: [],
  leaves: [
    {
      id: 'lv_1',
      staffId: 'st_1',
      staffName: 'Laura Gómez',
      leaveType: 'Capacitación / Congreso',
      startDateISO: '2026-05-10',
      endDateISO: '2026-05-12',
      replacementName: 'Marcos Díaz',
      reason: 'Congreso FIFA',
      status: 'Pendiente',
      createdAtISO: '2026-05-01T10:00:00.000Z',
    },
  ],
};

const MOCK_INSTALACIONES: InstalacionesStoreState = {
  spaces: [
    {
      id: 'sp_1',
      code: 'C-01',
      name: 'Cancha 1',
      venue: 'Sede Central',
      type: 'Campo / Cancha',
      capacity: 40,
      occupied: 30,
      status: 'Operativa',
      manager: 'Encargado Predio',
      surface: 'Césped',
      hourlyRate: 0,
      nextSlot: '19:00',
    },
  ],
  maintenanceTickets: [],
  inventoryItems: [],
  inventoryLoans: [],
  lockers: [],
  accessLogs: [],
  gymMembers: [],
  smartMachines: [],
  kitDeliveries: [],
  kitStock: [],
  lostItems: [],
};

const MOCK_PERSON: CentralPersonRecord = {
  id: 'per_1',
  institutionId: 'inst_test_1',
  ownerUid: 'uid_owner',
  dedupeHash: '48123456_lucia',
  legajoCode: 'SOC-0001',
  fullName: 'Lucía Fernández',
  profileKind: 'Deportista',
  roleTag: 'Atleta/Deportista',
  ax02RoleTitle: 'Deportista Federado',
  status: 'Activo',
  sedeName: 'Sede Central',
  primaryDiscipline: 'Fútbol',
  disciplineIds: ['disc_fut'],
  categoryName: 'Sub-17',
  groupNames: ['Sub-17 A'],
  medicalBadge: 'Vigente',
  feeStatus: 'Pendiente',
  attendancePct: 88,
  passportScore: 92,
  smartQrCode: 'QR-SOC-0001',
  isMinor: true,
  tags: [],
  guardianIds: [],
  familyIds: [],
  linkedUserIds: [],
  squadRole: 'Titular',
  jerseyNumber: '10',
  positionOrSpecialty: 'Delantera',
  minorProtectionLevel: 'Protegido',
  createdAtISO: '2026-01-01T00:00:00.000Z',
  updatedAtISO: '2026-05-01T00:00:00.000Z',
} as unknown as CentralPersonRecord;

test('Metadata completeness: 6 groups, 20 modules, 9 advanced tools', () => {
  assert.equal(ADMIN_GROUPS.length, 6);
  assert.equal(ADMIN_MODULES.length, 20);
  assert.equal(ADVANCED_ADMIN_TOOLS.length, 9);
});

test('computeRiskLevel classifies probability × impact accurately', () => {
  assert.deepEqual(computeRiskLevel(1, 3), { score: 3, level: 'Bajo' });
  assert.deepEqual(computeRiskLevel(2, 3), { score: 6, level: 'Medio' });
  assert.deepEqual(computeRiskLevel(3, 4), { score: 12, level: 'Alto' });
  assert.deepEqual(computeRiskLevel(4, 5), { score: 20, level: 'Crítico' });
});

test('computeDaysUntilISO returns integer delta or null for invalid inputs', () => {
  assert.equal(computeDaysUntilISO(undefined), null);
  assert.equal(computeDaysUntilISO('not-a-date'), null);
  const future = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const days = computeDaysUntilISO(future);
  assert.ok(days !== null && days >= 9 && days <= 11);
});

test('computeSemaforoDimensions and computeDecisionCenterItems reflect real state', () => {
  const fin = buildEmptyFinanzasStore();
  fin.debtors.push({
    id: 'deb_1',
    member: 'Lucía Fernández',
    dni: '48123456',
    plan: 'Cuota Juvenil',
    daysLate: 18,
    amount: 45000,
    status: 'Mora',
  });
  fin.purchaseOrders.push({
    id: 'po_1',
    code: 'OC-001',
    supplierName: 'Deportes Sur',
    concept: 'Pelotas Oficiales',
    costCenter: 'Fútbol',
    dateISO: '2026-05-02',
    amount: 320000,
    status: 'Solicitada',
  });

  const semaforo = computeSemaforoDimensions({
    bundle: EMPTY_ADMIN_BUNDLE,
    finanzas: fin,
    hr: MOCK_HR,
    instalaciones: MOCK_INSTALACIONES,
    persons: [MOCK_PERSON],
    dossiers: {},
    averageAttendancePct: 88,
  });

  assert.equal(semaforo.length, 6);
  const finDim = semaforo.find((s) => s.key === 'finanzas');
  assert.equal(finDim?.status, 'amarillo');

  const decisions = computeDecisionCenterItems({
    bundle: EMPTY_ADMIN_BUNDLE,
    finanzas: fin,
    hr: MOCK_HR,
    joinRequests: [
      {
        id: 'jr_1',
        institutionId: 'inst_test_1',
        fullName: 'Mateo Silva',
        dni: '45111222',
        email: 'mateo@test.com',
        phone: '11223344',
        requestedRole: 'Atleta/Deportista',
        profileKind: 'Deportista',
        discipline: 'Fútbol',
        category: 'Sub-17',
        categoryName: 'Sub-17',
        isMinor: true,
        note: '',
        applicantUid: 'uid_mateo',
        status: 'Pendiente',
        createdAtISO: '2026-05-03T12:00:00.000Z',
        updatedAtISO: '2026-05-03T12:00:00.000Z',
      } as never,
    ],
  });

  assert.equal(decisions.length, 3);
  assert.equal(decisions[0].priority, 'Crítica'); // OC >= 250000
});

test('OrgTree, Expediente360, DigitalTwin, and Local Grounded AI integrate properly', () => {
  const fin = buildEmptyFinanzasStore();
  fin.debtors.push({
    id: 'deb_1',
    member: 'Lucía Fernández',
    dni: '48123456',
    plan: 'Cuota Juvenil',
    daysLate: 15,
    amount: 45000,
    status: 'Mora',
  });

  const org = buildOrgTreeNodes({
    institutionName: MOCK_INSTITUTION.name,
    bundle: EMPTY_ADMIN_BUNDLE,
    hr: MOCK_HR,
    disciplines: [],
  });
  assert.equal(org.name, MOCK_INSTITUTION.name);
  assert.ok(org.children.length >= 1);

  const exp = buildExpediente360({
    person: MOCK_PERSON,
    dossier: {
      id: 'dos_1',
      personId: MOCK_PERSON.id,
      institutionId: 'inst_test_1',
      ownerUid: 'uid_owner',
      isMinor: true,
      dni: '48123456',
      birthDateISO: '2008-03-10',
      phone: '11223344',
      email: 'lucia@test.com',
      address: 'Av. Test 123',
      bloodType: 'O+',
      medicalInsurance: 'OSDE',
      allergies: '',
      medicalNotes: '',
      medicalExpiryISO: '2027-01-01',
      guardianName: 'Carlos Fernández',
      guardianDni: '28111222',
      guardianPhone: '11998877',
      guardianEmail: 'carlos@test.com',
      guardianRelation: 'Padre',
      guardianUids: [],
      emergencyPhone: '11998877',
      documents: [],
      notes: [],
      updatedAtISO: '2026-05-01T00:00:00.000Z',
    },
    finanzas: fin,
    bundle: EMPTY_ADMIN_BUNDLE,
    moduleItems: [],
    auditLogs: [],
  });
  assert.equal(exp.financialDebtARS, 45000);
  assert.equal(exp.legajoCode, 'SOC-0001');

  const twin = buildDigitalTwinNodes({
    institution: MOCK_INSTITUTION,
    branches: MOCK_INSTITUTION.branches || [],
    instalaciones: MOCK_INSTALACIONES,
    persons: [MOCK_PERSON],
    hr: MOCK_HR,
    disciplines: [],
    bundle: EMPTY_ADMIN_BUNDLE,
  });
  assert.equal(twin.length, 2);
  assert.equal(twin[0].branchName, 'Sede Central');

  const semaforo = computeSemaforoDimensions({
    bundle: EMPTY_ADMIN_BUNDLE,
    finanzas: fin,
    hr: MOCK_HR,
    instalaciones: MOCK_INSTALACIONES,
    persons: [MOCK_PERSON],
    dossiers: {},
    averageAttendancePct: 88,
  });
  const ai = answerInstitutionalQueryLocal({
    prompt: '¿Cuál es la situación financiera y morosidad?',
    institutionName: MOCK_INSTITUTION.name,
    currency: 'ARS$',
    bundle: EMPTY_ADMIN_BUNDLE,
    finanzas: fin,
    hr: MOCK_HR,
    instalaciones: MOCK_INSTALACIONES,
    persons: [MOCK_PERSON],
    disciplines: [],
    categories: [],
    semaforo,
    decisions: [],
  });
  assert.equal(ai.engineUsed, 'sportpro-local-grounded');
  const expectedMora = (45000).toLocaleString('es-AR');
  assert.ok(ai.answer.includes(expectedMora), `Expected ${expectedMora} in ${ai.answer}`);
  assert.ok(ai.reportMarkdown?.toLowerCase().includes('semáforo'));
});
