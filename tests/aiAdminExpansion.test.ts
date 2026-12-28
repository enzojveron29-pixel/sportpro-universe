import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { AIAdminActionStore } from '../src/lib/sportproAI/adminActionStore.ts';
import { SportProAIStore } from '../src/lib/sportproAI/usageStore.ts';
import { SportProAICentralOrchestrator } from '../src/lib/sportproAI/orchestrator.ts';
import { AI_TOOL_DESCRIPTORS, type ServerDataAccessAdapter } from '../src/lib/sportproAI/queryLayer.ts';
import {
  executePendingAdminAction,
  submitPendingAdminForm,
  type AdminDataMutationAdapter,
} from '../src/lib/sportproAI/adminTools.ts';
import type { AICallerContext } from '../src/lib/sportproAI/types.ts';
import type { AIAdminUserCard } from '../src/lib/sportproAI/adminActionTypes.ts';

async function runTests() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sportpro-ai-test-'));
  const usersDb = new Map<string, AIAdminUserCard>();

  usersDb.set('u_1', {
    id: 'u_1',
    officialId: 'SP-001',
    fullName: 'Juan Pérez',
    firstName: 'Juan',
    lastName: 'Pérez',
    dni: '30123456',
    birthDateISO: '2000-05-12',
    email: 'juan@club.com',
    phone: '1155551111',
    role: 'Deportista / Atleta',
    disciplines: ['Fútbol'],
    category: 'Primera',
    status: 'Aprobado',
    institutionId: 'inst_a',
    institutionName: 'Club A',
    isMinor: false,
    missingFields: [],
  });
  usersDb.set('u_2', {
    id: 'u_2',
    officialId: 'SP-002',
    fullName: 'María López',
    firstName: 'María',
    lastName: 'López',
    dni: '30999888',
    birthDateISO: '1999-02-10',
    email: 'maria@club.com',
    phone: '',
    role: 'Deportista / Atleta',
    disciplines: ['Fútbol'],
    status: 'Pendiente',
    institutionId: 'inst_b',
    institutionName: 'Club B',
    isMinor: false,
    missingFields: ['Teléfono'],
  });

  const readAdapter: ServerDataAccessAdapter = {
    getInstitutions: () => [
      { id: 'inst_a', name: 'Club A', code: 'CA', rubro: 'Club Deportivo', plan: 'Pro', feeStatus: 'Al día', currency: 'ARS$', enabledServices: [], branchesCount: 1 },
      { id: 'inst_b', name: 'Club B', code: 'CB', rubro: 'Gimnasio', plan: 'Pro', feeStatus: 'Al día', currency: 'ARS$', enabledServices: [], branchesCount: 1 },
    ],
    getRegistrations: () =>
      Array.from(usersDb.values()).map((u) => ({
        id: u.id,
        officialId: u.officialId,
        institutionId: u.institutionId,
        institutionName: u.institutionName || '',
        role: u.role,
        disciplines: u.disciplines,
        status: u.status === 'Inactivo' ? 'Rechazado' : u.status,
        isMinor: u.isMinor,
        createdAtISO: '2026-01-01T00:00:00.000Z',
      })),
    getAttendance: () => [],
    getActivityCounts: () => ({ chatMessagesByInst: { inst_a: 12 }, feedPostsByInst: { inst_a: 4 } }),
  };

  let failNextWrite = false;
  const mutationAdapter: AdminDataMutationAdapter = {
    findUsers: (p) => {
      const dniDigits = (p.dni || '').replace(/\D/g, '');
      const email = (p.email || '').toLowerCase();
      const q = (p.query || '').toLowerCase();
      return Array.from(usersDb.values()).filter((u) => {
        if (!p.isSuperadmin && p.institutionId && u.institutionId !== p.institutionId) return false;
        if (dniDigits && (u.dni || '').replace(/\D/g, '') !== dniDigits) return false;
        if (email && (u.email || '').toLowerCase() !== email) return false;
        if (q && !`${u.fullName} ${u.dni} ${u.email} ${u.officialId}`.toLowerCase().includes(q)) return false;
        return true;
      });
    },
    getUserById: (id) => usersDb.get(id) || null,
    createUser: (input) => {
      if (failNextWrite) throw new Error('Simulated DB write failure');
      const id = `u_${usersDb.size + 1}`;
      const card: AIAdminUserCard = {
        id,
        officialId: `SP-00${usersDb.size + 1}`,
        fullName: input.fullName,
        firstName: input.firstName,
        lastName: input.lastName,
        dni: input.dni,
        birthDateISO: input.birthDateISO,
        email: input.email,
        phone: input.phone,
        address: input.address,
        category: input.category,
        disciplines: input.disciplines || ['General'],
        role: input.role,
        status: 'Aprobado',
        institutionId: input.institutionId,
        institutionName: input.institutionName,
        isMinor: false,
        missingFields: [],
      };
      usersDb.set(id, card);
      return card;
    },
    updateUser: (id, patch) => {
      const prev = usersDb.get(id)!;
      const next = { ...prev, ...patch };
      usersDb.set(id, next);
      return next;
    },
    deleteUser: (id) => {
      const prev = usersDb.get(id) || null;
      usersDb.delete(id);
      return prev;
    },
  };

  const store = new SportProAIStore(tmpDir);
  const adminStore = new AIAdminActionStore(tmpDir);
  const orch = new SportProAICentralOrchestrator({ store, adminStore, adapter: readAdapter, mutationAdapter });

  const superCaller: AICallerContext = {
    uid: 'admin_1',
    displayName: 'Enzo Superadmin',
    role: 'Superadmin',
    isSuperadmin: true,
    isStaff: true,
    institutionId: 'inst_a',
    institutionName: 'Club A',
    authorizedInstitutionIds: ['inst_a', 'inst_b'],
    mode: 'institution',
  };
  const athleteCaller: AICallerContext = {
    uid: 'athlete_1',
    displayName: 'Alumno Test',
    role: 'Deportista / Atleta',
    isSuperadmin: false,
    isStaff: false,
    institutionId: 'inst_a',
    institutionName: 'Club A',
    authorizedInstitutionIds: ['inst_a'],
    mode: 'institution',
  };
  const instAAdmin: AICallerContext = {
    uid: 'pres_a',
    displayName: 'Presidente Club A',
    role: 'Presidente',
    isSuperadmin: false,
    isStaff: true,
    institutionId: 'inst_a',
    institutionName: 'Club A',
    authorizedInstitutionIds: ['inst_a'],
    mode: 'institution',
  };

  // 1. Existing AI preserved (all 20 read tools + status)
  assert.ok(AI_TOOL_DESCRIPTORS.length >= 18, 'Existing read-only tools preserved');
  const status = orch.getStatusPayload();
  assert.strictEqual(status.connected, true);
  assert.strictEqual(status.adminModeSupported, true);
  assert.ok(status.adminToolsCount >= 14);
  const existingReadRes = await orch.runQuery({
    prompt: '¿Cuántas instituciones reales hay registradas?',
    caller: { ...superCaller, mode: 'global_superadmin', institutionId: 'global' },
    aiMode: 'assistant',
  });
  assert.strictEqual(existingReadRes.status, 'ok');
  assert.ok(existingReadRes.assistantMessage.toolsUsed && existingReadRes.assistantMessage.toolsUsed.length > 0);

  // 2. Non-admin strictly blocked from Admin mode
  const deniedRes = await orch.runQuery({
    prompt: 'Eliminá al usuario con DNI 30123456',
    caller: athleteCaller,
    aiMode: 'admin',
  });
  assert.strictEqual(deniedRes.status, 'permission_denied');
  assert.ok(usersDb.has('u_1'), 'User must NOT be deleted by unauthorized caller');

  // 3. Multi-turn search -> change DOB -> enter date -> confirm -> verify DB!
  const step1 = await orch.runQuery({
    prompt: 'Buscá a Juan Pérez por DNI 30123456',
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.ok(step1.assistantMessage.content.includes('Juan Pérez'));
  const step2 = await orch.runQuery({
    prompt: 'Cambiale la fecha de nacimiento',
    conversationId: step1.conversation.id,
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.ok(step2.assistantMessage.content.toLowerCase().includes('fecha de nacimiento'));
  const step3 = await orch.runQuery({
    prompt: '15/08/2001',
    conversationId: step1.conversation.id,
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.strictEqual(usersDb.get('u_1')!.birthDateISO, '2000-05-12', 'Must NOT mutate before confirmation');
  assert.ok(step3.assistantMessage.blocks?.some((b) => b.type === 'admin_confirmation'));
  const step4 = await orch.runQuery({
    prompt: 'Sí',
    conversationId: step1.conversation.id,
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.strictEqual(usersDb.get('u_1')!.birthDateISO, '2001-08-15', 'DOB must be updated after confirmation');
  assert.ok(step4.assistantMessage.content.toLowerCase().includes('confirmado'));

  // 4. Cross-institution isolation: inst_a admin cannot search inst_b user
  const crossInst = await orch.runQuery({
    prompt: 'Buscá al usuario con DNI 30999888',
    caller: instAAdmin,
    aiMode: 'admin',
  });
  assert.ok(crossInst.assistantMessage.content.toLowerCase().includes('no encontré'));

  // 5. Create user missing fields -> inline form -> submit -> duplicate blocked
  const createMissing = await orch.runQuery({
    prompt: 'Creame un nuevo usuario llamado Carlos Ruiz',
    caller: superCaller,
    aiMode: 'admin',
  });
  const formBlock = createMissing.assistantMessage.blocks?.find((b) => b.type === 'admin_missing_fields');
  assert.ok(formBlock && formBlock.type === 'admin_missing_fields', 'Must ask missing fields via form');
  const submitted = submitPendingAdminForm(
    { store: adminStore, readAdapter, mutationAdapter, caller: superCaller },
    formBlock.actionId,
    {
      dni: '40555666',
      firstName: 'Carlos',
      lastName: 'Ruiz',
      birthDateISO: '1998-03-20',
      email: 'carlos@club.com',
      phone: '1144445555',
      role: 'Deportista / Atleta',
    }
  );
  assert.strictEqual(submitted.ok, true);
  assert.strictEqual(usersDb.size, 3);

  // Duplicate DNI blocked
  const dupAttempt = await orch.runQuery({
    prompt: 'Registrá un usuario llamado Otro DNI 40555666',
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.ok(dupAttempt.assistantMessage.content.toLowerCase().includes('duplicado'));
  assert.strictEqual(usersDb.size, 3);

  // 6. Toggle status & Delete user with confirmation required
  const delPrep = await orch.runQuery({
    prompt: 'Eliminá al usuario con DNI 40555666',
    caller: superCaller,
    aiMode: 'admin',
  });
  const delConfirmBlock = delPrep.assistantMessage.blocks?.find((b) => b.type === 'admin_confirmation');
  assert.ok(delConfirmBlock && delConfirmBlock.type === 'admin_confirmation');
  assert.strictEqual(usersDb.size, 3, 'User must still exist before delete confirmation');
  const delExec = executePendingAdminAction(
    { store: adminStore, readAdapter, mutationAdapter, caller: superCaller },
    delConfirmBlock.actionId,
    true
  );
  assert.strictEqual(delExec.ok, true);
  assert.strictEqual(usersDb.size, 2);

  // 7. Create 10 real football exercises + quiz exercises + duplicate + delete
  const ex10 = await orch.runQuery({
    prompt: 'Creame 10 ejercicios de fútbol para Sub-15',
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.ok(ex10.assistantMessage.content.includes('10 ejercicio'));
  const storedEx = adminStore.listExercises({ isSuperadmin: true });
  assert.strictEqual(storedEx.length, 10);

  const quiz = await orch.runQuery({
    prompt: 'Creame 3 ejercicios de opción múltiple sobre entrenamiento de fuerza',
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.ok(quiz.assistantMessage.content.includes('3 ejercicio'));
  assert.strictEqual(adminStore.listExercises({ isSuperadmin: true }).length, 13);

  // 8. Category creation & proactive audit & report
  const catRes = await orch.runQuery({
    prompt: 'Creá la categoría "Sub-15 Élite" en Fútbol',
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.ok(catRes.assistantMessage.content.includes('Sub-15 Élite'));
  assert.strictEqual(adminStore.listCategories({ isSuperadmin: true }).length, 1);

  const auditHealth = await orch.runQuery({
    prompt: 'Ejecutá una auditoría de calidad de la plataforma',
    caller: superCaller,
    aiMode: 'admin',
  });
  assert.ok(auditHealth.assistantMessage.blocks?.some((b) => b.type === 'admin_health_audit'));

  // 9. Audit history persisted & scrubs secrets
  adminStore.recordAudit({
    adminUid: 'admin_1',
    adminName: 'Enzo',
    adminRole: 'Superadmin',
    institutionId: 'inst_a',
    institutionName: 'Club A',
    operation: 'test_scrub',
    targetType: 'platform',
    targetId: 't1',
    targetLabel: 'test',
    toolName: 'test',
    riskLevel: 'query',
    beforeSnapshot: { ok: 1, passwordHash: 'SECRET_HASH', apiKey: 'AIzaSyFakeSecretKeyValue1234567890' },
    afterSnapshot: { token: 'eyJhbGciOiJIUzI1NiJ9.eyJ0ZXN0IjoxfQ.signaturevalue' },
    result: 'ok',
    confirmationStatus: 'not_required',
    summary: 'Prueba de limpieza de secretos',
  });
  const history = adminStore.queryAudit({ limit: 50 }, { isSuperadmin: true, authorizedInstitutionIds: [] });
  assert.ok(history.length >= 8);
  const serialized = JSON.stringify(history);
  assert.ok(!serialized.includes('SECRET_HASH'), 'passwordHash must never appear in audit history');
  assert.ok(!serialized.includes('AIzaSyFakeSecretKeyValue1234567890'), 'API key must never appear in audit history');

  // 10. Failure reporting (never pretends success)
  failNextWrite = true;
  const errForm = await orch.runQuery({
    prompt: 'Creame un usuario llamado Test Error',
    caller: superCaller,
    aiMode: 'admin',
  });
  const errBlock = errForm.assistantMessage.blocks?.find((b) => b.type === 'admin_missing_fields');
  assert.ok(errBlock && errBlock.type === 'admin_missing_fields');
  const errSubmit = submitPendingAdminForm(
    { store: adminStore, readAdapter, mutationAdapter, caller: superCaller },
    errBlock.actionId,
    {
      dni: '49111222',
      firstName: 'Test',
      lastName: 'Error',
      birthDateISO: '2001-01-01',
      email: 'err@club.com',
      phone: '1122223333',
      role: 'Deportista / Atleta',
    }
  );
  assert.strictEqual(errSubmit.ok, false);
  assert.ok(errSubmit.text.includes('Simulated DB write failure'));

  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log('ALL_AI_ADMIN_EXPANSION_TESTS_PASSED');
}

runTests().catch((err) => {
  console.error('TEST_FAILED:', err);
  process.exit(1);
});
