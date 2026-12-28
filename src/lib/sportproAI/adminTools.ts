import crypto from 'crypto';
import type { AICallerContext, AIStructuredBlock } from './types.ts';
import type {
  AIAdminCategoryRecord,
  AIAdminClientSyncPayload,
  AIAdminDiffRow,
  AIAdminExerciseRecord,
  AIAdminMissingField,
  AIAdminToolDescriptor,
  AIAdminUserCard,
  AIExerciseFormat,
} from './adminActionTypes.ts';
import { AIAdminActionStore, scrubAuditValue } from './adminActionStore.ts';
import type { ServerDataAccessAdapter } from './queryLayer.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Herramientas Administrativas Reales (Backend Seguro)
 * - Control estricto de permisos (RBAC) en servidor antes de cada operación.
 * - Solo herramientas tipadas y validadas (sin SQL arbitrario ni eval/shell).
 * - Confirmación obligatoria en modificaciones sensibles, eliminaciones y lotes.
 * - Verificación posterior real en almacenamiento y registro en auditoría.
 * ============================================================================ */

export interface AdminUserCreateInput {
  dni: string;
  firstName: string;
  lastName: string;
  fullName: string;
  birthDateISO?: string;
  email: string;
  phone: string;
  address?: string;
  category?: string;
  disciplines?: string[];
  role: string;
  avatarUrl?: string;
  institutionId: string;
  institutionName?: string;
}

export interface AdminUserMutationPatch {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  dni?: string;
  birthDateISO?: string;
  email?: string;
  phone?: string;
  address?: string;
  category?: string;
  disciplines?: string[];
  avatarUrl?: string;
  role?: string;
  status?: 'Pendiente' | 'Aprobado' | 'Rechazado' | 'Inactivo';
}

export interface AdminDataMutationAdapter {
  findUsers(params: {
    query?: string;
    dni?: string;
    email?: string;
    userId?: string;
    officialId?: string;
    institutionId?: string;
    isSuperadmin: boolean;
    role?: string;
    status?: string;
    category?: string;
  }): AIAdminUserCard[];
  getUserById(userId: string): AIAdminUserCard | null;
  createUser(input: AdminUserCreateInput, actorUid: string): AIAdminUserCard;
  updateUser(userId: string, patch: AdminUserMutationPatch, actorUid: string): AIAdminUserCard;
  deleteUser(userId: string, actorUid: string): AIAdminUserCard | null;
}

export const AI_ADMIN_TOOL_DESCRIPTORS: AIAdminToolDescriptor[] = [
  {
    name: 'admin_search_user',
    label: 'Buscar Usuarios',
    description: 'Busca usuarios reales por DNI, nombre, apellido, correo electrónico o identificador interno.',
    category: 'usuarios',
    riskLevel: 'query',
    requiresConfirmation: false,
    readOnly: true,
  },
  {
    name: 'admin_create_user',
    label: 'Crear Usuario',
    description: 'Registra un usuario verificando duplicados de DNI/correo y solicitando datos faltantes sin inventarlos.',
    category: 'usuarios',
    riskLevel: 'create',
    requiresConfirmation: false,
    readOnly: false,
  },
  {
    name: 'admin_update_user',
    label: 'Modificar Usuario',
    description: 'Prepara y aplica cambios de fecha de nacimiento, DNI, correo, teléfono, domicilio, categoría, foto o estado con confirmación previa.',
    category: 'usuarios',
    riskLevel: 'sensitive_update',
    requiresConfirmation: true,
    readOnly: false,
  },
  {
    name: 'admin_toggle_user_status',
    label: 'Activar / Desactivar Usuario',
    description: 'Cambia el estado de una cuenta (Aprobado / Inactivo / Rechazado) con confirmación explícita.',
    category: 'usuarios',
    riskLevel: 'sensitive_update',
    requiresConfirmation: true,
    readOnly: false,
  },
  {
    name: 'admin_delete_user',
    label: 'Eliminar Usuario',
    description: 'Elimina permanentemente un registro de usuario con doble confirmación humana obligatoria.',
    category: 'usuarios',
    riskLevel: 'delete',
    requiresConfirmation: true,
    readOnly: false,
  },
  {
    name: 'admin_detect_duplicates',
    label: 'Detectar Usuarios Duplicados',
    description: 'Identifica posibles duplicados por DNI, correo electrónico o nombre + fecha de nacimiento.',
    category: 'usuarios',
    riskLevel: 'query',
    requiresConfirmation: false,
    readOnly: true,
  },
  {
    name: 'admin_create_exercises',
    label: 'Crear Ejercicios (Individual o Lote)',
    description: 'Crea uno o varios ejercicios reales (prácticos o evaluativos: opción múltiple, V/F, completar, relacionar, desarrollo) en la biblioteca persistente.',
    category: 'ejercicios',
    riskLevel: 'create',
    requiresConfirmation: false,
    readOnly: false,
  },
  {
    name: 'admin_update_exercise',
    label: 'Modificar / Asignar Ejercicio',
    description: 'Actualiza ficha técnica, categoría, objetivos, descripción o estado de publicación de un ejercicio existente.',
    category: 'ejercicios',
    riskLevel: 'sensitive_update',
    requiresConfirmation: true,
    readOnly: false,
  },
  {
    name: 'admin_duplicate_exercise',
    label: 'Duplicar Ejercicio',
    description: 'Duplica un ejercicio existente conservando su estructura técnica con un nuevo código.',
    category: 'ejercicios',
    riskLevel: 'create',
    requiresConfirmation: false,
    readOnly: false,
  },
  {
    name: 'admin_delete_exercise',
    label: 'Eliminar Ejercicio',
    description: 'Elimina un ejercicio de la biblioteca persistente previa confirmación humana.',
    category: 'ejercicios',
    riskLevel: 'delete',
    requiresConfirmation: true,
    readOnly: false,
  },
  {
    name: 'admin_review_incomplete_exercises',
    label: 'Revisar Ejercicios Incompletos',
    description: 'Detecta ejercicios sin descripción, sin pasos, sin categoría o sin objetivos definidos.',
    category: 'ejercicios',
    riskLevel: 'query',
    requiresConfirmation: false,
    readOnly: true,
  },
  {
    name: 'admin_create_category',
    label: 'Crear Categoría',
    description: 'Crea una nueva categoría verificando que no exista otra igual en la institución.',
    category: 'categorias',
    riskLevel: 'create',
    requiresConfirmation: false,
    readOnly: false,
  },
  {
    name: 'admin_update_category',
    label: 'Modificar Categoría',
    description: 'Actualiza nombre, descripción, disciplina o estado de una categoría existente.',
    category: 'categorias',
    riskLevel: 'sensitive_update',
    requiresConfirmation: true,
    readOnly: false,
  },
  {
    name: 'admin_audit_platform_health',
    label: 'Auditoría Proactiva de Calidad',
    description: 'Revisa registros incompletos, duplicados, ejercicios sin completar y categorías vacías sin alterar datos.',
    category: 'auditoria',
    riskLevel: 'query',
    requiresConfirmation: false,
    readOnly: true,
  },
  {
    name: 'admin_generate_report',
    label: 'Generar Informe Administrativo',
    description: 'Genera informes ejecutivos consolidados de usuarios, ejercicios, categorías y actividad.',
    category: 'reportes',
    riskLevel: 'query',
    requiresConfirmation: false,
    readOnly: true,
  },
];

export function canUseAIAdminMode(caller: AICallerContext): boolean {
  if (caller.isSuperadmin) return true;
  const role = String(caller.role || '').toLowerCase();
  return /(presidente|administrador|\badmin\b|due[ñn]o|director|coordinador general|gerente|subdirector)/i.test(
    role
  );
}

export function normalizeDigits(value: string): string {
  return String(value || '').replace(/\D/g, '');
}

export function parseDateToISO(input?: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = trimmed.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900 && year <= 2100) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }
  return null;
}

export function formatISOToDMY(iso?: string): string {
  if (!iso) return 'No cargado';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function computeMissingUserFields(u: Partial<AIAdminUserCard>): string[] {
  const missing: string[] = [];
  if (!u.dni || !normalizeDigits(u.dni)) missing.push('DNI');
  if (!u.fullName || u.fullName.trim().length < 2) missing.push('Nombre completo');
  if (!u.birthDateISO) missing.push('Fecha de nacimiento');
  if (!u.email || !u.email.includes('@')) missing.push('Correo electrónico');
  if (!u.phone || normalizeDigits(u.phone).length < 6) missing.push('Teléfono');
  return missing;
}

const USER_FIELD_LABELS: Record<string, string> = {
  fullName: 'Nombre completo',
  firstName: 'Nombre',
  lastName: 'Apellido',
  dni: 'DNI',
  birthDateISO: 'Fecha de nacimiento',
  email: 'Correo electrónico',
  phone: 'Teléfono',
  address: 'Domicilio',
  category: 'Categoría',
  disciplines: 'Disciplinas',
  avatarUrl: 'Fotografía de perfil',
  role: 'Tipo de usuario / Rol',
  status: 'Estado de cuenta',
};

export function buildUserDiff(
  before: AIAdminUserCard,
  patch: AdminUserMutationPatch
): AIAdminDiffRow[] {
  const rows: AIAdminDiffRow[] = [];
  for (const [key, rawNext] of Object.entries(patch)) {
    if (rawNext === undefined) continue;
    const prevRaw = (before as unknown as Record<string, unknown>)[key];
    const fmt = (v: unknown): string => {
      if (key === 'birthDateISO') return formatISOToDMY(v ? String(v) : undefined);
      if (Array.isArray(v)) return v.length ? v.join(', ') : 'Sin asignar';
      if (v === null || v === undefined || String(v).trim() === '') return 'Sin cargar';
      return String(v);
    };
    const beforeVal = fmt(prevRaw);
    const afterVal = fmt(rawNext);
    if (beforeVal !== afterVal) {
      rows.push({
        field: key,
        label: USER_FIELD_LABELS[key] || key,
        beforeValue: beforeVal,
        afterValue: afterVal,
        sensitive: ['dni', 'birthDateISO', 'email', 'role', 'status'].includes(key),
      });
    }
  }
  return rows;
}

export interface AdminToolOutcome {
  ok: boolean;
  text: string;
  blocks: AIStructuredBlock[];
  toolName: string;
  auditId?: string;
  followUpSuggestions?: string[];
  clientSync?: AIAdminClientSyncPayload;
  targetUserId?: string;
  pendingFollowUp?: {
    kind: 'await_field_value' | 'await_user_selection' | 'await_create_user_field';
    userId?: string;
    field?: keyof AdminUserMutationPatch;
    fieldLabel?: string;
    candidates?: AIAdminUserCard[];
  } | null;
}

export interface AdminToolDeps {
  store: AIAdminActionStore;
  readAdapter: ServerDataAccessAdapter;
  mutationAdapter: AdminDataMutationAdapter;
  caller: AICallerContext;
}

function resolveTargetInstitution(caller: AICallerContext, readAdapter: ServerDataAccessAdapter): {
  id: string;
  name: string;
} {
  if (caller.institutionId && caller.institutionId !== 'global') {
    return { id: caller.institutionId, name: caller.institutionName || caller.institutionId };
  }
  const insts = readAdapter.getInstitutions();
  if (insts.length > 0) {
    return { id: insts[0].id, name: insts[0].name };
  }
  return { id: 'default', name: 'SportPro' };
}

function ensureAdminPermission(deps: AdminToolDeps, toolName: string): AdminToolOutcome | null {
  if (canUseAIAdminMode(deps.caller)) return null;
  const audit = deps.store.recordAudit({
    adminUid: deps.caller.uid,
    adminName: deps.caller.displayName,
    adminRole: String(deps.caller.role),
    institutionId: deps.caller.institutionId || 'global',
    institutionName: deps.caller.institutionName || 'Global',
    operation: 'acceso_denegado',
    targetType: 'platform',
    targetId: toolName,
    targetLabel: toolName,
    toolName,
    riskLevel: 'query',
    result: 'denied',
    confirmationStatus: 'not_required',
    errorMessage: 'El usuario no posee permisos administrativos.',
    summary: `Intento bloqueado de ejecutar ${toolName} sin rol administrativo.`,
  });
  return {
    ok: false,
    toolName,
    auditId: audit.id,
    text: 'No tenés permisos para ejecutar acciones administrativas con la IA. Esta función está reservada exclusivamente a administradores autorizados o Superadmin.',
    blocks: [
      {
        type: 'error_notice',
        code: 'permission_denied',
        title: 'Permiso administrativo requerido',
        detail: `Tu rol actual (${String(deps.caller.role)}) no está autorizado para ejecutar "${toolName}".`,
        nextStep: 'Cambiá a Modo Asistente para consultas o solicitá autorización a un administrador.',
      },
    ],
  };
}

function assertInstitutionScopeForTarget(caller: AICallerContext, targetInstitutionId: string): boolean {
  if (caller.isSuperadmin) return true;
  if (!targetInstitutionId) return false;
  return caller.authorizedInstitutionIds.includes(targetInstitutionId);
}

/* ---- 1. USERS TOOLS ---- */

export function toolSearchUsers(
  deps: AdminToolDeps,
  params: { query?: string; dni?: string; email?: string; userId?: string; officialId?: string }
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_search_user');
  if (denied) return denied;

  const matches = deps.mutationAdapter.findUsers({
    query: params.query,
    dni: params.dni,
    email: params.email,
    userId: params.userId,
    officialId: params.officialId,
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });

  if (matches.length === 0) {
    const label = params.dni || params.email || params.query || params.officialId || params.userId || 'búsqueda';
    return {
      ok: true,
      toolName: 'admin_search_user',
      text: `No encontré usuarios registrados que coincidan con **${label}** dentro de tu alcance autorizado (${deps.caller.institutionName}).`,
      blocks: [
        {
          type: 'error_notice',
          code: 'not_found',
          title: 'Sin coincidencias de usuario',
          detail: `No existe un registro para "${label}".`,
          nextStep: 'Podés buscar por DNI sin puntos, correo electrónico o nombre completo, o crear el usuario.',
        },
      ],
      followUpSuggestions: ['Detectá usuarios duplicados', 'Creá un nuevo usuario', 'Mostrame el estado general'],
    };
  }

  if (matches.length === 1) {
    const u = matches[0];
    return {
      ok: true,
      toolName: 'admin_search_user',
      targetUserId: u.id,
      text: `Encontré **1 usuario**: **${u.fullName}** (DNI: ${u.dni || 'sin cargar'}, Rol: ${u.role}, Estado: ${u.status}).\n¿Qué querés modificar o revisar?`,
      blocks: [
        {
          type: 'admin_users_list',
          title: 'Usuario encontrado',
          users: matches,
          selectable: true,
          hint: 'Podés pedir por ejemplo: "Cambiale la fecha de nacimiento", "Cambiale el correo", "Desactivalo" o "Eliminalo".',
        },
      ],
      followUpSuggestions: [
        'Cambiale la fecha de nacimiento',
        'Cambiale el correo electrónico',
        'Cambiale el teléfono',
        u.status === 'Aprobado' ? 'Desactivá este usuario' : 'Activá este usuario',
      ],
    };
  }

  return {
    ok: true,
    toolName: 'admin_search_user',
    text: `Encontré **${matches.length} usuarios** con datos similares. Seleccioná el registro correcto para continuar sin cometer errores.`,
    blocks: [
      {
        type: 'admin_users_list',
        title: `Coincidencias encontradas (${matches.length})`,
        users: matches.slice(0, 15),
        selectable: true,
        hint: 'Hacé clic en "Seleccionar" en la persona correcta o indicame su DNI exacto.',
      },
    ],
    pendingFollowUp: {
      kind: 'await_user_selection',
      candidates: matches.slice(0, 15),
    },
  };
}

export function buildMissingUserFormFields(prefill: Partial<AdminUserCreateInput>): AIAdminMissingField[] {
  return [
    { key: 'dni', label: 'DNI', type: 'text', required: true, placeholder: 'Ej: 38123456', value: prefill.dni || '' },
    { key: 'firstName', label: 'Nombre', type: 'text', required: true, placeholder: 'Ej: Juan', value: prefill.firstName || '' },
    { key: 'lastName', label: 'Apellido', type: 'text', required: true, placeholder: 'Ej: Pérez', value: prefill.lastName || '' },
    { key: 'birthDateISO', label: 'Fecha de nacimiento', type: 'date', required: true, value: prefill.birthDateISO || '' },
    { key: 'email', label: 'Correo electrónico', type: 'email', required: true, placeholder: 'nombre@correo.com', value: prefill.email || '' },
    { key: 'phone', label: 'Teléfono', type: 'tel', required: true, placeholder: 'Ej: +54 9 11 5555-1234', value: prefill.phone || '' },
    { key: 'address', label: 'Domicilio', type: 'text', required: false, placeholder: 'Calle y número', value: prefill.address || '' },
    { key: 'category', label: 'Categoría', type: 'text', required: false, placeholder: 'Ej: Sub-17 / Primera / Libre', value: prefill.category || '' },
    {
      key: 'role',
      label: 'Tipo de usuario / Rol',
      type: 'select',
      required: true,
      value: prefill.role || 'Deportista / Atleta',
      options: [
        'Deportista / Atleta',
        'Alumno / Cliente',
        'Entrenador / DT',
        'Preparador Físico',
        'Profesor',
        'Kinesiólogo / Médico',
        'Padre / Tutor',
        'Administrador',
      ],
    },
  ];
}

export function toolCreateUser(
  deps: AdminToolDeps,
  rawInput: Partial<AdminUserCreateInput>,
  fromForm = false
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_create_user');
  if (denied) return denied;

  const targetInst =
    rawInput.institutionId && assertInstitutionScopeForTarget(deps.caller, rawInput.institutionId)
      ? { id: rawInput.institutionId, name: rawInput.institutionName || deps.caller.institutionName }
      : resolveTargetInstitution(deps.caller, deps.readAdapter);

  const firstName = (rawInput.firstName || '').trim();
  const lastName = (rawInput.lastName || '').trim();
  const fullName = (rawInput.fullName || `${firstName} ${lastName}`).trim();
  const dni = normalizeDigits(rawInput.dni || '');
  const email = (rawInput.email || '').trim().toLowerCase();
  const phone = (rawInput.phone || '').trim();
  const birthDateISO = parseDateToISO(rawInput.birthDateISO) || '';
  const role = (rawInput.role || 'Deportista / Atleta').trim();

  // Check duplicates BEFORE asking or saving if DNI/email were provided
  if (dni || email) {
    const dupByDni = dni
      ? deps.mutationAdapter.findUsers({ dni, isSuperadmin: true })
      : [];
    const dupByEmail = email
      ? deps.mutationAdapter.findUsers({ email, isSuperadmin: true })
      : [];
    const existing = dupByDni[0] || dupByEmail[0];
    if (existing) {
      const reason = dupByDni[0]
        ? `el DNI **${dni}**`
        : `el correo electrónico **${email}**`;
      const audit = deps.store.recordAudit({
        adminUid: deps.caller.uid,
        adminName: deps.caller.displayName,
        adminRole: String(deps.caller.role),
        institutionId: targetInst.id,
        institutionName: targetInst.name,
        operation: 'crear_usuario_duplicado',
        targetType: 'user',
        targetId: existing.id,
        targetLabel: existing.fullName,
        toolName: 'admin_create_user',
        riskLevel: 'create',
        result: 'error',
        confirmationStatus: 'not_required',
        errorMessage: `Ya existe un usuario registrado con ${dupByDni[0] ? `DNI ${dni}` : `correo ${email}`}.`,
        summary: `Alta cancelada por duplicado existente: ${existing.fullName}.`,
      });
      return {
        ok: false,
        toolName: 'admin_create_user',
        auditId: audit.id,
        text: `No creé un usuario duplicado: ya existe un registro con ${reason} (**${existing.fullName}**, ID: \`${existing.officialId}\`).`,
        blocks: [
          {
            type: 'admin_users_list',
            title: 'Usuario ya existente',
            users: [existing],
            selectable: true,
          },
        ],
      };
    }
  }

  // Strictly refuse to invent missing required fields — return inline form!
  const missing: string[] = [];
  if (!dni || dni.length < 6) missing.push('DNI');
  if (!fullName || fullName.length < 3) missing.push('Nombre y apellido');
  if (!birthDateISO) missing.push('Fecha de nacimiento');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) missing.push('Correo electrónico');
  if (!phone || normalizeDigits(phone).length < 6) missing.push('Teléfono');

  if (missing.length > 0) {
    const prefill: Partial<AdminUserCreateInput> = {
      dni,
      firstName: firstName || fullName.split(' ')[0] || '',
      lastName: lastName || fullName.split(' ').slice(1).join(' ') || '',
      birthDateISO,
      email,
      phone,
      address: rawInput.address || '',
      category: rawInput.category || '',
      role,
      institutionId: targetInst.id,
      institutionName: targetInst.name,
    };
    const pending = deps.store.createPendingAction({
      kind: 'form',
      toolName: 'admin_create_user',
      operation: 'crear_usuario',
      targetType: 'user',
      targetId: 'new',
      targetLabel: fullName || 'Nuevo usuario',
      riskLevel: 'create',
      ownerUid: deps.caller.uid,
      ownerName: deps.caller.displayName,
      ownerRole: String(deps.caller.role),
      institutionId: targetInst.id,
      institutionName: targetInst.name,
      isSuperadmin: deps.caller.isSuperadmin,
      title: 'Completar datos para registrar usuario',
      summary: `Faltan campos obligatorios: ${missing.join(', ')}.`,
      formFields: buildMissingUserFormFields(prefill),
      payload: prefill as Record<string, unknown>,
    });
    return {
      ok: true,
      toolName: 'admin_create_user',
      text: `Para registrar al usuario sin inventar datos, necesito completar: **${missing.join(', ')}**.\nPodés cargarlos directamente en el formulario seguro o escribirlos aquí.`,
      blocks: [
        {
          type: 'admin_missing_fields',
          actionId: pending.actionId,
          title: 'Datos necesarios para el alta',
          description: `Institución destino: ${targetInst.name}. Se verificará que no exista otro usuario con el mismo DNI o correo.`,
          fields: pending.formFields || [],
          status: 'pending',
        },
      ],
    };
  }

  try {
    const created = deps.mutationAdapter.createUser(
      {
        dni,
        firstName: firstName || fullName.split(' ')[0],
        lastName: lastName || fullName.split(' ').slice(1).join(' '),
        fullName,
        birthDateISO,
        email,
        phone,
        address: rawInput.address?.trim() || '',
        category: rawInput.category?.trim() || '',
        disciplines: rawInput.disciplines?.length
          ? rawInput.disciplines
          : rawInput.category?.trim()
          ? [rawInput.category.trim()]
          : ['General'],
        role,
        avatarUrl: rawInput.avatarUrl,
        institutionId: targetInst.id,
        institutionName: targetInst.name,
      },
      deps.caller.uid
    );

    // Verify real persistence by reading back
    const reread = deps.mutationAdapter.getUserById(created.id);
    if (!reread) {
      throw new Error('La base de datos no confirmó la persistencia del nuevo usuario.');
    }

    const audit = deps.store.recordAudit({
      adminUid: deps.caller.uid,
      adminName: deps.caller.displayName,
      adminRole: String(deps.caller.role),
      institutionId: targetInst.id,
      institutionName: targetInst.name,
      operation: 'crear_usuario',
      targetType: 'user',
      targetId: reread.id,
      targetLabel: reread.fullName,
      toolName: 'admin_create_user',
      riskLevel: 'create',
      beforeSnapshot: null,
      afterSnapshot: scrubAuditValue({
        id: reread.id,
        officialId: reread.officialId,
        fullName: reread.fullName,
        dni: reread.dni,
        birthDateISO: reread.birthDateISO,
        email: reread.email,
        phone: reread.phone,
        role: reread.role,
        category: reread.category,
        status: reread.status,
      }),
      result: 'ok',
      confirmationStatus: fromForm ? 'confirmed' : 'executed',
      summary: `Usuario creado y verificado en ${targetInst.name}: ${reread.fullName} (${reread.officialId}).`,
    });

    return {
      ok: true,
      toolName: 'admin_create_user',
      auditId: audit.id,
      targetUserId: reread.id,
      text: `Usuario **${reread.fullName}** registrado y verificado en **${targetInst.name}** (ID oficial: \`${reread.officialId}\`, DNI: ${reread.dni}, Estado: ${reread.status}).`,
      blocks: [
        {
          type: 'admin_action_result',
          ok: true,
          title: 'Usuario registrado correctamente',
          summary: `Registro persistido y verificado con ID ${reread.officialId}.`,
          auditId: audit.id,
          operation: 'crear_usuario',
          targetLabel: reread.fullName,
          verifiedPersisted: true,
        },
        {
          type: 'admin_users_list',
          title: 'Ficha creada',
          users: [reread],
          selectable: true,
        },
      ],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error guardando el usuario.';
    const audit = deps.store.recordAudit({
      adminUid: deps.caller.uid,
      adminName: deps.caller.displayName,
      adminRole: String(deps.caller.role),
      institutionId: targetInst.id,
      institutionName: targetInst.name,
      operation: 'crear_usuario',
      targetType: 'user',
      targetId: 'new',
      targetLabel: fullName,
      toolName: 'admin_create_user',
      riskLevel: 'create',
      result: 'error',
      confirmationStatus: 'failed',
      errorMessage: msg,
      summary: `Error creando usuario ${fullName}: ${msg}`,
    });
    return {
      ok: false,
      toolName: 'admin_create_user',
      auditId: audit.id,
      text: `No se pudo crear el usuario: **${msg}**`,
      blocks: [
        {
          type: 'error_notice',
          code: 'connection_error',
          title: 'Error al registrar usuario',
          detail: msg,
        },
      ],
    };
  }
}

export function toolPrepareUpdateUser(
  deps: AdminToolDeps,
  userId: string,
  patch: AdminUserMutationPatch,
  toolName: 'admin_update_user' | 'admin_toggle_user_status' = 'admin_update_user'
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, toolName);
  if (denied) return denied;

  const target = deps.mutationAdapter.getUserById(userId);
  if (!target) {
    return {
      ok: false,
      toolName,
      text: 'No encontré el usuario indicado para modificar.',
      blocks: [
        {
          type: 'error_notice',
          code: 'not_found',
          title: 'Usuario no encontrado',
          detail: `No existe ningún registro con ID ${userId}.`,
        },
      ],
    };
  }

  if (!assertInstitutionScopeForTarget(deps.caller, target.institutionId)) {
    return ensureAdminPermission(
      { ...deps, caller: { ...deps.caller, isSuperadmin: false, role: 'Usuario sin alcance' } },
      toolName
    )!;
  }

  // Normalize patch fields
  const cleanPatch: AdminUserMutationPatch = { ...patch };
  if (cleanPatch.birthDateISO) {
    const parsed = parseDateToISO(cleanPatch.birthDateISO);
    if (!parsed) {
      return {
        ok: false,
        toolName,
        text: `La fecha "${cleanPatch.birthDateISO}" no tiene un formato válido. Usá DD/MM/AAAA (ejemplo: 15/08/2001).`,
        blocks: [
          {
            type: 'error_notice',
            code: 'incomplete_data',
            title: 'Fecha inválida',
            detail: 'Ingresá la fecha en formato DD/MM/AAAA o AAAA-MM-DD.',
          },
        ],
      };
    }
    cleanPatch.birthDateISO = parsed;
  }
  if (cleanPatch.dni) {
    cleanPatch.dni = normalizeDigits(cleanPatch.dni);
    const conflict = deps.mutationAdapter
      .findUsers({ dni: cleanPatch.dni, isSuperadmin: true })
      .find((u) => u.id !== target.id);
    if (conflict) {
      return {
        ok: false,
        toolName,
        text: `No se puede asignar el DNI **${cleanPatch.dni}** porque ya pertenece a **${conflict.fullName}**.`,
        blocks: [
          {
            type: 'error_notice',
            code: 'policy_blocked',
            title: 'DNI duplicado detectado',
            detail: `El documento ${cleanPatch.dni} ya está en uso por ${conflict.fullName}.`,
          },
        ],
      };
    }
  }
  if (cleanPatch.email) {
    cleanPatch.email = cleanPatch.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanPatch.email)) {
      return {
        ok: false,
        toolName,
        text: `El correo "${cleanPatch.email}" no es válido.`,
        blocks: [
          {
            type: 'error_notice',
            code: 'incomplete_data',
            title: 'Correo electrónico inválido',
            detail: 'Verificá el formato del correo electrónico.',
          },
        ],
      };
    }
  }

  const diff = buildUserDiff(target, cleanPatch);
  if (diff.length === 0) {
    return {
      ok: true,
      toolName,
      targetUserId: target.id,
      text: `Los datos nuevos coinciden con los actuales de **${target.fullName}**. No hay cambios para aplicar.`,
      blocks: [],
    };
  }

  const operation = toolName === 'admin_toggle_user_status' ? 'cambiar_estado_usuario' : 'modificar_usuario';
  const pending = deps.store.createPendingAction({
    kind: 'confirm',
    toolName,
    operation,
    targetType: 'user',
    targetId: target.id,
    targetLabel: target.fullName,
    riskLevel: 'sensitive_update',
    ownerUid: deps.caller.uid,
    ownerName: deps.caller.displayName,
    ownerRole: String(deps.caller.role),
    institutionId: target.institutionId,
    institutionName: target.institutionName || deps.caller.institutionName,
    isSuperadmin: deps.caller.isSuperadmin,
    title: `Confirmar modificación de ${target.fullName}`,
    summary: diff.map((d) => `${d.label}: "${d.beforeValue}" → "${d.afterValue}"`).join(' · '),
    diff,
    payload: { userId: target.id, patch: cleanPatch },
  });

  const textLines = [
    `Revisá los cambios para **${target.fullName}** (${target.officialId}):`,
    ...diff.map((d) => `- **${d.label}**: actual \`${d.beforeValue}\` → nuevo \`${d.afterValue}\``),
    '',
    '¿Confirmás el cambio?',
  ];

  return {
    ok: true,
    toolName,
    targetUserId: target.id,
    text: textLines.join('\n'),
    blocks: [
      {
        type: 'admin_confirmation',
        actionId: pending.actionId,
        title: pending.title,
        summary: 'Confirmación requerida antes de guardar en la base de datos.',
        riskLevel: 'sensitive_update',
        targetLabel: target.fullName,
        diff,
        status: 'pending',
        confirmLabel: 'Confirmar cambio',
        cancelLabel: 'Cancelar',
      },
    ],
  };
}

export function toolPrepareDeleteUser(deps: AdminToolDeps, userId: string): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_delete_user');
  if (denied) return denied;

  const target = deps.mutationAdapter.getUserById(userId);
  if (!target) {
    return {
      ok: false,
      toolName: 'admin_delete_user',
      text: 'No encontré el usuario indicado para eliminar.',
      blocks: [
        {
          type: 'error_notice',
          code: 'not_found',
          title: 'Usuario no encontrado',
          detail: `ID: ${userId}`,
        },
      ],
    };
  }
  if (!assertInstitutionScopeForTarget(deps.caller, target.institutionId)) {
    return ensureAdminPermission(
      { ...deps, caller: { ...deps.caller, isSuperadmin: false, role: 'Usuario sin alcance' } },
      'admin_delete_user'
    )!;
  }

  const pending = deps.store.createPendingAction({
    kind: 'confirm',
    toolName: 'admin_delete_user',
    operation: 'eliminar_usuario',
    targetType: 'user',
    targetId: target.id,
    targetLabel: target.fullName,
    riskLevel: 'delete',
    ownerUid: deps.caller.uid,
    ownerName: deps.caller.displayName,
    ownerRole: String(deps.caller.role),
    institutionId: target.institutionId,
    institutionName: target.institutionName || deps.caller.institutionName,
    isSuperadmin: deps.caller.isSuperadmin,
    title: `Eliminar permanentemente a ${target.fullName}`,
    summary: `Esta operación eliminará el registro ${target.officialId} (${target.role}, DNI: ${target.dni || 'sin cargar'}).`,
    affectedItems: [
      `${target.fullName} — ID ${target.officialId}`,
      `Rol: ${target.role} · Estado: ${target.status}`,
      `Institución: ${target.institutionName || target.institutionId}`,
    ],
    payload: { userId: target.id },
  });

  return {
    ok: true,
    toolName: 'admin_delete_user',
    targetUserId: target.id,
    text: `Vas a **eliminar permanentemente** a **${target.fullName}** (\`${target.officialId}\`, DNI: ${target.dni || 'sin cargar'}).\nEsta acción requiere confirmación explícita. ¿Confirmás la eliminación?`,
    blocks: [
      {
        type: 'admin_confirmation',
        actionId: pending.actionId,
        title: pending.title,
        summary: pending.summary,
        riskLevel: 'delete',
        targetLabel: target.fullName,
        affectedItems: pending.affectedItems,
        status: 'pending',
        confirmLabel: 'Confirmar eliminación',
        cancelLabel: 'Cancelar',
        requiresDoubleConfirmation: true,
      },
    ],
  };
}

export function toolDetectDuplicateUsers(deps: AdminToolDeps): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_detect_duplicates');
  if (denied) return denied;

  const users = deps.mutationAdapter.findUsers({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });

  const byDni = new Map<string, AIAdminUserCard[]>();
  const byEmail = new Map<string, AIAdminUserCard[]>();
  for (const u of users) {
    const d = normalizeDigits(u.dni || '');
    if (d.length >= 6) {
      byDni.set(d, [...(byDni.get(d) || []), u]);
    }
    const e = (u.email || '').trim().toLowerCase();
    if (e.includes('@')) {
      byEmail.set(e, [...(byEmail.get(e) || []), u]);
    }
  }

  const rows: Array<Record<string, string | number>> = [];
  for (const [dni, list] of byDni.entries()) {
    if (list.length > 1) {
      rows.push({
        criterio: 'DNI repetido',
        valor: dni,
        cantidad: list.length,
        usuarios: list.map((u) => `${u.fullName} (${u.officialId})`).join(', '),
      });
    }
  }
  for (const [email, list] of byEmail.entries()) {
    if (list.length > 1) {
      rows.push({
        criterio: 'Correo repetido',
        valor: email,
        cantidad: list.length,
        usuarios: list.map((u) => `${u.fullName} (${u.officialId})`).join(', '),
      });
    }
  }

  if (rows.length === 0) {
    return {
      ok: true,
      toolName: 'admin_detect_duplicates',
      text: `Revisé **${users.length} usuarios** y no se detectaron DNI ni correos electrónicos duplicados.`,
      blocks: [],
    };
  }

  return {
    ok: true,
    toolName: 'admin_detect_duplicates',
    text: `Detecté **${rows.length} grupo(s) de posibles duplicados** entre ${users.length} usuarios analizados. No modifiqué ningún registro automáticamente.`,
    blocks: [
      {
        type: 'table',
        title: 'Posibles usuarios duplicados',
        columns: [
          { key: 'criterio', label: 'Criterio' },
          { key: 'valor', label: 'Valor' },
          { key: 'cantidad', label: 'Cant.', align: 'right' },
          { key: 'usuarios', label: 'Registros afectados' },
        ],
        rows,
      },
    ],
  };
}

/* ---- 2. EXERCISES TOOLS ---- */

interface ExerciseTemplateSeed {
  name: string;
  nameEn: string;
  blockType: string;
  muscleGroup: string;
  equipment: string;
  difficulty: 'Básico' | 'Intermedio' | 'Avanzado';
  description: string;
  initialPosition: string;
  steps: string[];
  breathing: string;
  errors: string[];
  sets: string;
  reps: string;
  rest: string;
  objective: string;
}

const SPORT_EXERCISE_BANK: Record<string, ExerciseTemplateSeed[]> = {
  fuerza: [
    { name: 'Sentadilla Copa con Mancuerna', nameEn: 'Goblet Squat', blockType: 'Fuerza', muscleGroup: 'Cuádriceps / Glúteos / Core', equipment: 'Mancuerna o pesa rusa', difficulty: 'Básico', description: 'Sentadilla controlada sosteniendo carga frontal para fortalecer el tren inferior y estabilidad del tronco.', initialPosition: 'De pie, pies ancho de hombros, mancuerna pegada al pecho y codos hacia abajo.', steps: ['Inhalar y activar el core manteniendo la columna neutra.', 'Descender flexionando cadera y rodillas de forma simultánea.', 'Mantener talones apoyados y rodillas alineadas con la punta del pie.', 'Empujar el suelo con fuerza hasta regresar a la posición inicial.'], breathing: 'Inhalar al descender y exhalar al subir.', errors: ['Colapsar rodillas hacia adentro.', 'Redondear la zona lumbar.', 'Despegar talones del suelo.'], sets: '3', reps: '10-12', rest: '60 s', objective: 'Desarrollar fuerza base y técnica de sentadilla.' },
    { name: 'Peso Muerto Rumano con Mancuernas', nameEn: 'Romanian Deadlift', blockType: 'Fuerza', muscleGroup: 'Isquiotibiales / Glúteos / Espalda baja', equipment: 'Par de mancuernas', difficulty: 'Intermedio', description: 'Bisagra de cadera controlada enfocada en cadena posterior.', initialPosition: 'De pie, mancuernas frente a los muslos, rodillas semidesbloqueadas.', steps: ['Llevar la cadera hacia atrás deslizando las mancuernas pegadas al muslo.', 'Mantener escápulas retraídas y columna neutra.', 'Detener al sentir estiramiento activo en isquiotibiales.', 'Extender cadera contrayendo glúteos para volver arriba.'], breathing: 'Inhalar al bajar y exhalar al extender cadera.', errors: ['Flexionar la columna lumbar.', 'Alejar las mancuernas del cuerpo.'], sets: '3', reps: '10', rest: '75 s', objective: 'Fortalecer cadena posterior y prevenir lesiones.' },
    { name: 'Zancada Búlgara', nameEn: 'Bulgarian Split Squat', blockType: 'Fuerza', muscleGroup: 'Cuádriceps / Glúteo mayor / Estabilizadores', equipment: 'Banco + mancuernas opcionales', difficulty: 'Intermedio', description: 'Ejercicio unilateral para corregir asimetrías y potenciar fuerza en una pierna.', initialPosition: 'Pie trasero apoyado en banco, pie delantero firme al frente.', steps: ['Descender verticalmente flexionando la rodilla delantera.', 'Mantener el torso levemente inclinado y core firme.', 'Empujar con el mediopié delantero hasta la extensión completa.'], breathing: 'Inhalar al descender y exhalar al subir.', errors: ['Perder estabilidad lateral de la rodilla.', 'Acortar demasiado la zancada.'], sets: '3', reps: '8 por pierna', rest: '75 s', objective: 'Mejorar fuerza unilateral y estabilidad pélvica.' },
    { name: 'Puente de Glúteo Unilateral', nameEn: 'Single-Leg Glute Bridge', blockType: 'Fuerza', muscleGroup: 'Glúteos / Isquiotibiales / Core', equipment: 'Colchoneta', difficulty: 'Básico', description: 'Activación y fortalecimiento de cadera a una pierna.', initialPosition: 'Boca arriba, una rodilla flexionada apoyando talón y la otra pierna extendida.', steps: ['Presionar el talón contra el suelo y elevar la cadera.', 'Mantener ambas caderas niveladas durante 2 segundos arriba.', 'Descender de forma controlada sin apoyar glúteos bruscamente.'], breathing: 'Exhalar al elevar la cadera.', errors: ['Hiperextender la zona lumbar.', 'Rotar la pelvis hacia el lado libre.'], sets: '3', reps: '10 por lado', rest: '45 s', objective: 'Fortalecer estabilizadores de cadera y glúteo.' },
    { name: 'Press de Pecho con Mancuernas', nameEn: 'Dumbbell Bench Press', blockType: 'Fuerza', muscleGroup: 'Pectoral / Tríceps / Deltoides anterior', equipment: 'Banco plano + mancuernas', difficulty: 'Básico', description: 'Empuje horizontal para desarrollar fuerza en tren superior.', initialPosition: 'Recostado en banco, pies firmes en el piso, mancuernas sobre el pecho.', steps: ['Descender codos a unos 45 grados respecto al torso.', 'Bajar de forma controlada hasta la línea media del pecho.', 'Empujar arriba sin chocar las mancuernas y manteniendo escápulas fijas.'], breathing: 'Inhalar al bajar y exhalar al empujar.', errors: ['Abrir excesivamente los codos a 90°.', 'Despegar los pies del suelo.'], sets: '3', reps: '10', rest: '60 s', objective: 'Incrementar fuerza de empuje horizontal.' },
    { name: 'Remo a un Brazo con Mancuerna', nameEn: 'Single-Arm Dumbbell Row', blockType: 'Fuerza', muscleGroup: 'Dorsal ancho / Romboides / Bíceps', equipment: 'Banco + mancuerna', difficulty: 'Básico', description: 'Tracción unilateral para mejorar postura y fuerza de espalda.', initialPosition: 'Apoyo de rodilla y mano en banco, espalda paralela al suelo.', steps: ['Llevar el codo hacia atrás y arriba pegado al costado del cuerpo.', 'Apretar escápula durante un segundo en la parte alta.', 'Descender la mancuerna de manera controlada.'], breathing: 'Exhalar al traccionar.', errors: ['Rotar el tronco para impulsarse.', 'Encoger los hombros hacia las orejas.'], sets: '3', reps: '10 por lado', rest: '60 s', objective: 'Equilibrar la musculatura de tracción dorsal.' },
    { name: 'Plancha Frontal con Activación', nameEn: 'RKC Front Plank', blockType: 'Core', muscleGroup: 'Abdominales / Oblicuos / Glúteos', equipment: 'Colchoneta', difficulty: 'Básico', description: 'Isometría anti-extensión para máxima estabilidad lumbo-pélvica.', initialPosition: 'Antebrazos y puntas de pies apoyados, cuerpo alineado de cabeza a talones.', steps: ['Activar glúteos y abdomen manteniendo pelvis neutra.', 'Empujar suavemente el suelo con los antebrazos.', 'Sostener la postura sin hundir la cadera.'], breathing: 'Respiración nasal corta y constante.', errors: ['Arquear la espalda baja.', 'Elevar demasiado los glúteos.'], sets: '3', reps: '30-45 s', rest: '45 s', objective: 'Desarrollar resistencia y control del core.' },
    { name: 'Estocadas Caminando', nameEn: 'Walking Lunges', blockType: 'Fuerza', muscleGroup: 'Cuádriceps / Glúteos / Pantorrillas', equipment: 'Peso corporal o mancuernas', difficulty: 'Intermedio', description: 'Desplazamiento dinámico de fuerza unilateral para tren inferior.', initialPosition: 'De pie con postura erguida y abdomen firme.', steps: ['Dar un paso amplio al frente y descender hasta cerca de 90° en ambas rodillas.', 'Empujar desde el talón delantero para avanzar al siguiente paso.', 'Mantener el torso alineado durante todo el recorrido.'], breathing: 'Inhalar al descender y exhalar al avanzar.', errors: ['Golpear la rodilla trasera contra el piso.', 'Perder el equilibrio lateral.'], sets: '3', reps: '16 pasos', rest: '60 s', objective: 'Mejorar fuerza dinámica y coordinación.' },
    { name: 'Elevación de Gemelos en Escalón', nameEn: 'Calf Raise on Step', blockType: 'Fuerza', muscleGroup: 'Gastrocnemio / Sóleo', equipment: 'Escalón o cajón bajo', difficulty: 'Básico', description: 'Trabajo específico de tobillo para absorción de impactos y empuje.', initialPosition: 'Puntas de pies apoyadas sobre el borde del escalón.', steps: ['Elevar talones al máximo con pausa de 1 segundo arriba.', 'Descender lentamente hasta estirar por debajo de la horizontal.'], breathing: 'Exhalar al subir.', errors: ['Rebotar en la parte baja.', 'Realizar el movimiento demasiado rápido.'], sets: '3', reps: '15', rest: '45 s', objective: 'Fortalecer complejo tobillo-pantorrilla.' },
    { name: 'Press Militar de Pie', nameEn: 'Standing Overhead Press', blockType: 'Fuerza', muscleGroup: 'Deltoides / Tríceps / Core', equipment: 'Mancuernas o barra', difficulty: 'Intermedio', description: 'Empuje vertical que integra fuerza de hombro y estabilidad central.', initialPosition: 'De pie, mancuernas a la altura de los hombros, glúteos y core activos.', steps: ['Empujar verticalmente hasta extender los codos sin bloquear bruscamente.', 'Evitar arquear la espalda baja al pasar la cabeza.', 'Bajar de forma controlada hasta la altura de la clavícula.'], breathing: 'Exhalar al empujar arriba.', errors: ['Hiperextender la zona lumbar.', 'Adelantar demasiado la cabeza.'], sets: '3', reps: '8-10', rest: '75 s', objective: 'Desarrollar fuerza de empuje vertical y control postural.' },
    { name: 'Flexiones de Brazos', nameEn: 'Push-Ups', blockType: 'Fuerza', muscleGroup: 'Pectoral / Tríceps / Core', equipment: 'Peso corporal', difficulty: 'Básico', description: 'Empuje clásico con peso corporal adaptable a cualquier nivel.', initialPosition: 'Manos bajo los hombros, cuerpo recto desde cabeza a talones.', steps: ['Descender el pecho hacia el suelo con codos a 45°.', 'Mantener abdomen y glúteos activos durante todo el recorrido.', 'Empujar el suelo hasta volver a la posición inicial.'], breathing: 'Inhalar al bajar y exhalar al subir.', errors: ['Dejar caer la cadera.', 'Acortar el rango de movimiento.'], sets: '3', reps: '10-15', rest: '60 s', objective: 'Fortalecer tren superior y estabilidad del tronco.' },
    { name: 'Pallof Press Antirrotación', nameEn: 'Pallof Press', blockType: 'Core', muscleGroup: 'Oblicuos / Transverso abdominal', equipment: 'Banda elástica o polea', difficulty: 'Básico', description: 'Ejercicio de core anti-rotacional ideal para deportistas.', initialPosition: 'De costado al punto de anclaje, banda sostenida al centro del pecho.', steps: ['Extender ambos brazos al frente sin dejar que el tronco gire.', 'Sostener 2 segundos con core firme.', 'Regresar lentamente al pecho.'], breathing: 'Exhalar al extender brazos.', errors: ['Rotar la cadera o los hombros.', 'Encoger el cuello.'], sets: '3', reps: '10 por lado', rest: '45 s', objective: 'Mejorar estabilidad rotacional del tronco.' },
  ],
  futbol: [
    { name: 'Rondo 4 vs 1 de Posesión', nameEn: '4v1 Possession Rondo', blockType: 'Técnico-Táctico', muscleGroup: 'Agilidad / Coordinación / Cognitivo', equipment: 'Balón, 4 conos, 1 pechera', difficulty: 'Básico', description: 'Circulación rápida del balón con un máximo de dos toques para mejorar perfilación y pase.', initialPosition: 'Cuatro jugadores en cuadrado de 8x8 m y un recuperador al centro.', steps: ['Mantener postura perfilada antes de recibir el balón.', 'Dar pase firme a ras de piso al compañero libre.', 'Ofrecer línea de pase constante abriendo ángulo.', 'Rotar el rol central cada recuperación o error.'], breathing: 'Respiración aeróbica continua.', errors: ['Recibir de espaldas sin escanear.', 'Quedarse estático tras pasar.'], sets: '4', reps: '2 min', rest: '45 s', objective: 'Mejorar control orientado, pase rápido y toma de decisiones.' },
    { name: 'Conducción en Slalom con Cambio de Ritmo', nameEn: 'Slalom Dribble Acceleration', blockType: 'Técnico', muscleGroup: 'Tren inferior / Agilidad / Coordinación', equipment: '6 conos y 1 balón', difficulty: 'Básico', description: 'Zigzag de conducción alternando borde interno y externo seguido de aceleración final.', initialPosition: 'En fila detrás del cono de inicio con balón controlado.', steps: ['Conducir con toques cortos usando ambos pies entre los conos.', 'Mantener la cabeza levantada para observar el espacio.', 'Al superar el último cono, acelerar 10 metros en línea recta.'], breathing: 'Fluida y controlada durante la conducción.', errors: ['Alejar demasiado el balón en los giros.', 'Mirar fijamente el suelo todo el tiempo.'], sets: '4', reps: '3 pasadas', rest: '45 s', objective: 'Desarrollar conducción cercana y aceleración con balón.' },
    { name: 'Pase y Control Orientado en Triángulo', nameEn: 'Triangle Oriented First Touch', blockType: 'Técnico', muscleGroup: 'Tren inferior / Coordinación', equipment: '3 conos y balones', difficulty: 'Básico', description: 'Secuencia de pases en triángulo priorizando el primer control hacia la siguiente dirección.', initialPosition: 'Tres jugadores dispuestos en vértices separados por 10 metros.', steps: ['Recibir perfilado hacia el siguiente vértice.', 'Orientar el primer toque hacia el lado de salida.', 'Emitir pase tenso con borde interno.', 'Acompañar la rotación hacia el cono siguiente.'], breathing: 'Aeróbica ligera.', errors: ['Controlar hacia atrás frenando la dinámica.', 'Pases débiles o saltando.'], sets: '3', reps: '3 min', rest: '60 s', objective: 'Agilizar la conexión control-pase bajo orientación corporal.' },
    { name: 'Definición Tras Pared Rápida', nameEn: 'Give-and-Go Finishing', blockType: 'Táctico', muscleGroup: 'Potencia / Precisión / Tren inferior', equipment: 'Arco, balones, conos', difficulty: 'Intermedio', description: 'Combinación rápida de pase y devolución para finalizar al arco en movimiento.', initialPosition: 'Jugador frontal al área con un apoyo de espaldas a 18 metros.', steps: ['Entregar pase firme al apoyo y acelerar al espacio.', 'Recibir la devolución con carrera controlada.', 'Definir con precisión al segundo palo o rastrero.'], breathing: 'Exhalar en el momento del remate.', errors: ['Arrancar fuera de tiempo.', 'Rematar desequilibrado hacia atrás.'], sets: '4', reps: '4 ejecuciones', rest: '60 s', objective: 'Potenciar velocidad de decisión y eficacia en definición.' },
    { name: 'Frenadas y Cambios de Dirección 5-10-5', nameEn: 'Pro Agility Shuttle 5-10-5', blockType: 'Físico-Técnico', muscleGroup: 'Cuádriceps / Glúteos / Estabilizadores de tobillo', equipment: '3 conos', difficulty: 'Intermedio', description: 'Aceleración lateral y desaceleración controlada para duelos defensivos y ofensivos.', initialPosition: 'En el cono central con base baja y peso equilibrado.', steps: ['Acelerar 5 m a un lateral y tocar la línea con centro de gravedad bajo.', 'Cambiar de dirección y correr 10 m al extremo opuesto.', 'Regresar 5 m a máxima intensidad al cono inicial.'], breathing: 'Natural con exhalación en cada frenada.', errors: ['Frenar con piernas rígidas y torso erguido.', 'Cruzar pies descontroladamente.'], sets: '3', reps: '4 repeticiones', rest: '75 s', objective: 'Mejorar desaceleración, reactividad y agilidad específica.' },
    { name: 'Juego Reducido 3 vs 3 con Comodín', nameEn: '3v3 + 1 Small-Sided Game', blockType: 'Táctico', muscleGroup: 'Aeróbico / Anaeróbico / Cognitivo', equipment: '2 mini arcos, pecheras, balón', difficulty: 'Intermedio', description: 'Partido en espacio reducido buscando superioridad numérica constante.', initialPosition: 'Cancha de 25x20 m con 2 equipos de 3 jugadores y 1 comodín neutro.', steps: ['Aprovechar al comodín para generar superioridad 4 vs 3.', 'Presionar tras pérdida durante los primeros 5 segundos.', 'Buscar amplitud y profundidad antes de finalizar.'], breathing: 'Intensa y recuperada en pausas.', errors: ['Amontonarse alrededor del balón.', 'Desentenderse en la transición defensiva.'], sets: '4', reps: '3 min', rest: '90 s', objective: 'Transferir principios ofensivos y defensivos a situación real.' },
    { name: 'Centros Laterales y Cabezazo Coordinativo', nameEn: 'Crossing and Heading Coordination', blockType: 'Técnico', muscleGroup: 'Tren inferior / Core / Cuello', equipment: 'Arco, balones, conos', difficulty: 'Intermedio', description: 'Desborde por banda y sincronización de ataque al primer y segundo palo.', initialPosition: 'Dos rematadores en borde de área y extremos con balón en bandas.', steps: ['El extremo levanta la cabeza y ejecuta centro tenso al punto penal.', 'Los delanteros cruzan movimientos para atacar zonas distintas.', 'Impactar con la frente manteniendo ojos abiertos.'], breathing: 'Exhalar en el impacto.', errors: ['Correr al mismo espacio ambos delanteros.', 'Cerrar los ojos al cabecear.'], sets: '3', reps: '6 centros por lado', rest: '60 s', objective: 'Coordinar desmarque, centro preciso y remate aéreo.' },
    { name: 'Coberturas y Basculación Defensiva 4x2', nameEn: 'Defensive Line Shifting', blockType: 'Táctico', muscleGroup: 'Aeróbico / Desplazamientos laterales', equipment: 'Conos, balones, pecheras', difficulty: 'Avanzado', description: 'Organización colectiva de la línea defensiva ante circulación de balón rival.', initialPosition: 'Línea de 4 defensores frente a atacantes que mueven el balón.', steps: ['Mantener distancia corta entre líneas y compañeros.', 'El defensor cercano acosa mientras el adyacente realiza cobertura.', 'Bascular simultáneamente al cambiar el balón de banda.'], breathing: 'Continua con comunicación verbal activa.', errors: ['Salir desordenado rompiendo la línea.', 'No comunicarse al intercambiar marcas.'], sets: '3', reps: '4 min', rest: '60 s', objective: 'Mejorar coordinación defensiva y reducción de espacios.' },
    { name: 'Pases Largos y Cambio de Orientación', nameEn: 'Long Pass & Switch of Play', blockType: 'Técnico', muscleGroup: 'Tren inferior / Core / Coordinación', equipment: 'Conos y balones', difficulty: 'Intermedio', description: 'Golpeo con empeine interior para abrir el juego hacia la banda opuesta.', initialPosition: 'Dos parejas separadas por 25-35 metros.', steps: ['Dar paso de apoyo firme al costado del balón.', 'Impactar en la parte media-baja con empeine interior.', 'Seguir la trayectoria de la pierna hacia el objetivo.'], breathing: 'Exhalar al golpear.', errors: ['Golpear con la punta del pie.', 'No acompañar el movimiento del cuerpo.'], sets: '3', reps: '12 golpes por pierna', rest: '45 s', objective: 'Perfeccionar precisión y alcance en cambios de frente.' },
    { name: 'Sprint Repetido con Recuperación Activa', nameEn: 'Repeated Sprint Ability (RSA)', blockType: 'Físico', muscleGroup: 'Tren inferior / Capacidad anaeróbica', equipment: 'Conos cada 20 metros', difficulty: 'Avanzado', description: 'Sprints cortos repetidos simulando esfuerzos intermitentes de partido.', initialPosition: 'Línea de partida con postura atlética lista para salir.', steps: ['Ejecutar sprint de 20 metros al 90-95%.', 'Desacelerar gradualmente y volver trotando suave al punto inicial.', 'Salir nuevamente al cumplirse los 20 segundos.'], breathing: 'Recuperación nasal profunda en el retorno.', errors: ['Frenar bruscamente de golpe.', 'Salir sin recuperación mínima.'], sets: '2', reps: '6 sprints de 20 m', rest: '3 min', objective: 'Mejorar capacidad de repetir esfuerzos de alta intensidad.' },
    { name: 'Activación Neuromuscular FIFA 11+ Corta', nameEn: 'Short FIFA 11+ Activation', blockType: 'Entrada en calor', muscleGroup: 'Cuerpo completo / Prevención', equipment: 'Conos', difficulty: 'Básico', description: 'Secuencia preventiva de movilidad, estabilidad y activación articular antes de entrenar.', initialPosition: 'Dos filas separadas por 15 metros.', steps: ['Trote suave con elevación de rodillas y talones.', 'Apertura y cierre de cadera en desplazamiento.', 'Saltos cortos amortiguados con ambas rodillas alineadas.'], breathing: 'Natural y progresiva.', errors: ['Realizar los ejercicios con apuro sin control.', 'Valgo de rodilla en aterrizajes.'], sets: '1', reps: '8 min', rest: '—', objective: 'Reducir riesgo de lesiones y elevar temperatura corporal.' },
    { name: 'Transición Ataque-Defensa 2 vs 1', nameEn: '2v1 Transition Counter', blockType: 'Táctico', muscleGroup: 'Potencia / Toma de decisiones', equipment: 'Arco grande, conos, balón', difficulty: 'Intermedio', description: 'Resolución vertical de superioridad numérica en velocidad y repliegue defensivo.', initialPosition: 'Dos atacantes parten de mitad de cancha contra un defensor.', steps: ['El portador conduce fijando al defensor.', 'El compañero ataca el carril libre en diagonal.', 'Definir en menos de 6 segundos desde el inicio.'], breathing: 'Explosiva durante la transición.', errors: ['Retardar el pase permitiendo repliegue.', 'Quedar en fuera de juego.'], sets: '4', reps: '3 repeticiones', rest: '60 s', objective: 'Acelerar lectura táctica en contraataque.' },
  ],
};

function buildQuizExercise(params: {
  idx: number;
  format: Exclude<AIExerciseFormat, 'practico'>;
  topic: string;
  discipline: string;
  category: string;
  institutionId: string;
  ownerUid: string;
  ownerName: string;
}): AIAdminExerciseRecord {
  const { idx, format, topic, discipline, category, institutionId, ownerUid, ownerName } = params;
  const now = new Date().toISOString();
  const id = `ex_ai_${crypto.randomBytes(6).toString('hex')}`;
  const code = `EV-${String(idx + 1).padStart(2, '0')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const labelMap: Record<Exclude<AIExerciseFormat, 'practico'>, string> = {
    multiple_choice: 'Opción múltiple',
    verdadero_falso: 'Verdadero / Falso',
    completar: 'Completar espacios',
    relacionar: 'Relacionar conceptos',
    desarrollo: 'Desarrollo teórico',
  };

  let question = '';
  let options: string[] | undefined;
  let correctAnswer: string | undefined;
  let pairs: Array<{ left: string; right: string }> | undefined;
  let rubric: string | undefined;

  if (format === 'multiple_choice') {
    const mcBank = [
      { q: `En ${topic}, ¿cuál es el principio prioritario para mejorar el rendimiento seguro?`, opts: ['Progresión gradual y técnica correcta', 'Entrenar siempre al fallo máximo', 'Eliminar la entrada en calor', 'Omitir el descanso'], ans: 'Progresión gradual y técnica correcta' },
      { q: `¿Qué indicador ayuda más a controlar la carga percibida en ${topic}?`, opts: ['Escala RPE (esfuerzo percibido)', 'Color de la indumentaria', 'Hora del día únicamente', 'Número de espectadores'], ans: 'Escala RPE (esfuerzo percibido)' },
      { q: `Respecto a ${topic}, ¿cuándo conviene aplicar corrección técnica?`, opts: ['De manera clara y oportuna durante la práctica', 'Solo al finalizar la temporada', 'Nunca dar devoluciones', 'Solo cuando ocurre una lesión'], ans: 'De manera clara y oportuna durante la práctica' },
      { q: `¿Qué componente es clave antes de iniciar una tarea intensa de ${topic}?`, opts: ['Activación neuromuscular y movilidad', 'Reposar inmóvil 30 minutos', 'Realizar el test máximo sin calentar', 'Comer pesado inmediatamente antes'], ans: 'Activación neuromuscular y movilidad' },
      { q: `Para evaluar progreso real en ${topic}, ¿qué estrategia resulta más confiable?`, opts: ['Registrar métricas consistentes a lo largo del tiempo', 'Adivinar sensaciones sin anotar', 'Compararse únicamente con desconocidos', 'Cambiar el test cada día'], ans: 'Registrar métricas consistentes a lo largo del tiempo' },
    ];
    const item = mcBank[idx % mcBank.length];
    question = item.q;
    options = item.opts;
    correctAnswer = item.ans;
  } else if (format === 'verdadero_falso') {
    const vfBank = [
      { q: `La hidratación y el descanso forman parte fundamental de la recuperación en ${topic}.`, ans: 'Verdadero' },
      { q: `En ${topic}, aumentar abruptamente la carga sin adaptación previa reduce el riesgo de lesión.`, ans: 'Falso' },
      { q: `La entrada en calor progresiva prepara articulaciones y sistema nervioso para ${topic}.`, ans: 'Verdadero' },
      { q: `Mantener registro de repeticiones, tiempos o RPE permite ajustar mejor ${topic}.`, ans: 'Verdadero' },
      { q: `No es necesario respetar las diferencias de edad o nivel al planificar ${topic}.`, ans: 'Falso' },
    ];
    const item = vfBank[idx % vfBank.length];
    question = item.q;
    options = ['Verdadero', 'Falso'];
    correctAnswer = item.ans;
  } else if (format === 'completar') {
    const compBank = [
      { q: `En ${topic}, la fase previa de preparación articular y activación se denomina ___________.`, ans: 'entrada en calor' },
      { q: `Para evitar fatiga acumulada en ${topic}, se alternan días de carga con días de ___________.`, ans: 'recuperación' },
      { q: `La percepción subjetiva del esfuerzo utilizada en ${topic} se mide con la escala ___________.`, ans: 'RPE' },
    ];
    const item = compBank[idx % compBank.length];
    question = item.q;
    correctAnswer = item.ans;
  } else if (format === 'relacionar') {
    question = `Relacioná cada componente clave de ${topic} con su función principal.`;
    pairs = [
      { left: 'Entrada en calor', right: 'Preparación articular y neuromuscular' },
      { left: 'Bloque principal', right: 'Desarrollo del objetivo técnico o físico' },
      { left: 'Vuelta a la calma', right: 'Descenso progresivo y recuperación' },
    ];
  } else {
    question = `Describí con tus palabras cómo aplicarías una progresión segura y medible en ${topic} para la categoría ${category || 'general'}.`;
    rubric = 'Evaluar claridad conceptual, criterios de progresión, control de carga y prevención de lesiones.';
  }

  return {
    id,
    code,
    name: `${labelMap[format]} #${idx + 1}: ${topic}`,
    nameEn: `${format.replace('_', ' ')} #${idx + 1}: ${topic}`,
    blockType: 'Evaluación',
    discipline,
    category,
    muscleGroup: 'Cognitivo / Teórico',
    primaryObjective: `Evaluar comprensión sobre ${topic} mediante formato ${labelMap[format]}.`,
    objectives: [`Validar conocimientos clave de ${topic}`, 'Brindar retroalimentación formativa'],
    difficulty: idx % 3 === 2 ? 'Avanzado' : idx % 2 === 1 ? 'Intermedio' : 'Básico',
    exerciseType: labelMap[format],
    targetMetric: 'Comprensión (%)',
    defaultDurationMin: format === 'desarrollo' ? 10 : 3,
    defaultRpe: 3,
    prRecord: '—',
    progressionLabel: 'Evaluativo',
    equipment: 'Ninguno (Teórico / Digital)',
    instructions: question,
    description: `${question}${options ? `\nOpciones: ${options.join(' | ')}` : ''}${correctAnswer ? `\nRespuesta correcta: ${correctAnswer}` : ''}`,
    stepByStep: options
      ? options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`)
      : pairs
      ? pairs.map((p) => `${p.left} ↔ ${p.right}`)
      : [rubric || 'Desarrollar respuesta fundamentada.'],
    technicalRecommendations: correctAnswer
      ? `Respuesta esperada: ${correctAnswer}`
      : rubric || 'Revisar coherencia y terminología técnica.',
    tags: [discipline, format, 'evaluacion', 'ia-central'],
    scope: 'institutional',
    status: 'publicado',
    ownerUid,
    ownerName,
    institutionId,
    isCustom: true,
    exerciseFormat: format,
    quizData: { format, question, options, correctAnswer, pairs, rubric },
    createdAtISO: now,
    updatedAtISO: now,
    progressionHistory: [],
  };
}

export function toolCreateExercises(
  deps: AdminToolDeps,
  params: {
    count: number;
    discipline: string;
    category?: string;
    topic?: string;
    format?: AIExerciseFormat;
    customNames?: string[];
  }
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_create_exercises');
  if (denied) return denied;

  const targetInst = resolveTargetInstitution(deps.caller, deps.readAdapter);
  const count = Math.max(1, Math.min(50, Math.floor(params.count || 1)));
  const discipline = (params.discipline || 'Preparación Física').trim();
  const category = (params.category || 'General').trim();
  const topic = (params.topic || discipline).trim();
  const format: AIExerciseFormat = params.format || 'practico';
  const now = new Date().toISOString();

  const bankKey = /f[uú]tbol/i.test(`${discipline} ${topic}`) ? 'futbol' : 'fuerza';
  const seeds = SPORT_EXERCISE_BANK[bankKey];
  const created: AIAdminExerciseRecord[] = [];

  for (let i = 0; i < count; i++) {
    if (format !== 'practico') {
      created.push(
        buildQuizExercise({
          idx: i,
          format,
          topic,
          discipline,
          category,
          institutionId: targetInst.id,
          ownerUid: deps.caller.uid,
          ownerName: deps.caller.displayName,
        })
      );
      continue;
    }

    const seed = seeds[i % seeds.length];
    const customName = params.customNames?.[i];
    const suffix = i >= seeds.length ? ` (Variante ${Math.floor(i / seeds.length) + 1})` : '';
    const finalName = customName || `${seed.name}${suffix}`;
    const id = `ex_ai_${crypto.randomBytes(6).toString('hex')}`;
    const code = `${discipline.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X')}-${String(i + 1).padStart(2, '0')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    created.push({
      id,
      code,
      name: finalName,
      nameEn: `${seed.nameEn}${suffix}`,
      blockType: seed.blockType,
      discipline,
      category,
      muscleGroup: seed.muscleGroup,
      involvedMuscles: seed.muscleGroup.split('/').map((s) => s.trim()),
      primaryObjective: `${seed.objective} (${category}).`,
      objectives: [seed.objective, `Adaptable a ${category}`],
      difficulty: seed.difficulty,
      level: category,
      exerciseType: seed.blockType,
      targetMetric: `${seed.sets}x${seed.reps}`,
      defaultDurationMin: 10,
      defaultRpe: 6,
      prRecord: '—',
      progressionLabel: 'Progresivo',
      equipment: seed.equipment,
      instructions: `${seed.description} Posición inicial: ${seed.initialPosition}`,
      description: seed.description,
      initialPosition: seed.initialPosition,
      stepByStep: seed.steps,
      breathing: seed.breathing,
      commonErrors: seed.errors,
      technicalRecommendations: `Priorizar control técnico antes de aumentar carga o velocidad. Descanso sugerido: ${seed.rest}.`,
      precautions: 'Detener ante molestia articular aguda y adaptar carga al nivel del deportista.',
      recommendedParams: {
        sets: seed.sets,
        reps: seed.reps,
        rest: seed.rest,
        intensity: seed.difficulty === 'Avanzado' ? 'RPE 7-8' : seed.difficulty === 'Intermedio' ? 'RPE 6-7' : 'RPE 5-6',
      },
      tags: [discipline, category, seed.blockType, 'ia-central'],
      scope: 'institutional',
      status: 'publicado',
      ownerUid: deps.caller.uid,
      ownerName: deps.caller.displayName,
      institutionId: targetInst.id,
      isCustom: true,
      exerciseFormat: 'practico',
      createdAtISO: now,
      updatedAtISO: now,
      progressionHistory: [],
    });
  }

  try {
    const persisted = deps.store.saveExercises(created);
    const audit = deps.store.recordAudit({
      adminUid: deps.caller.uid,
      adminName: deps.caller.displayName,
      adminRole: String(deps.caller.role),
      institutionId: targetInst.id,
      institutionName: targetInst.name,
      operation: persisted.length > 1 ? 'crear_ejercicios_lote' : 'crear_ejercicio',
      targetType: 'exercise',
      targetId: persisted.map((e) => e.id).slice(0, 5).join(','),
      targetLabel: `${persisted.length} ejercicio(s) · ${discipline} (${category})`,
      toolName: 'admin_create_exercises',
      riskLevel: persisted.length > 1 ? 'bulk' : 'create',
      beforeSnapshot: null,
      afterSnapshot: {
        count: persisted.length,
        discipline,
        category,
        format,
        codes: persisted.map((e) => e.code).slice(0, 20),
        names: persisted.map((e) => e.name).slice(0, 20),
      },
      result: 'ok',
      confirmationStatus: 'executed',
      summary: `Se crearon y verificaron ${persisted.length} ejercicio(s) reales de ${discipline} (${category}, formato: ${format}).`,
    });

    const clientSync: AIAdminClientSyncPayload = {
      kind: 'exercises_created',
      institutionId: targetInst.id,
      exercises: persisted,
    };

    return {
      ok: true,
      toolName: 'admin_create_exercises',
      auditId: audit.id,
      clientSync,
      text: `Creé y guardé **${persisted.length} ejercicio(s) reales** en la biblioteca de **${targetInst.name}** (${discipline} · ${category}${format !== 'practico' ? ` · formato: ${format}` : ''}).\nCada ejercicio incluye ficha técnica, pasos, parámetros y quedó registrado en el historial de auditoría.`,
      blocks: [
        {
          type: 'admin_action_result',
          ok: true,
          title: `${persisted.length} ejercicio(s) guardados`,
          summary: `Persistidos en el servidor y listos para sincronizar con la Biblioteca de Ejercicios.`,
          auditId: audit.id,
          operation: persisted.length > 1 ? 'crear_ejercicios_lote' : 'crear_ejercicio',
          targetLabel: `${discipline} · ${category}`,
          verifiedPersisted: true,
          clientSync,
        },
        {
          type: 'admin_exercises_created',
          title: `Ejercicios creados (${persisted.length})`,
          institutionId: targetInst.id,
          moduleLinkId: 'exercises',
          exercises: persisted.map((e) => ({
            id: e.id,
            code: e.code,
            name: e.name,
            discipline: e.discipline,
            category: e.category,
            difficulty: e.difficulty,
            exerciseFormat: e.exerciseFormat,
            status: e.status,
            summary: (e.description || e.instructions || '').slice(0, 140),
          })),
        },
      ],
      followUpSuggestions: [
        'Revisá ejercicios incompletos',
        'Creá una categoría para estos ejercicios',
        'Ejecutá una auditoría de calidad de la plataforma',
      ],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error guardando ejercicios.';
    deps.store.recordAudit({
      adminUid: deps.caller.uid,
      adminName: deps.caller.displayName,
      adminRole: String(deps.caller.role),
      institutionId: targetInst.id,
      institutionName: targetInst.name,
      operation: 'crear_ejercicios_lote',
      targetType: 'exercise',
      targetId: 'batch',
      targetLabel: `${count} ejercicios`,
      toolName: 'admin_create_exercises',
      riskLevel: count > 1 ? 'bulk' : 'create',
      result: 'error',
      confirmationStatus: 'failed',
      errorMessage: msg,
      summary: `Error creando ejercicios: ${msg}`,
    });
    return {
      ok: false,
      toolName: 'admin_create_exercises',
      text: `No se pudieron guardar los ejercicios: **${msg}**`,
      blocks: [{ type: 'error_notice', code: 'connection_error', title: 'Error de persistencia', detail: msg }],
    };
  }
}

export function toolReviewIncompleteExercises(deps: AdminToolDeps): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_review_incomplete_exercises');
  if (denied) return denied;

  const list = deps.store.listExercises({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const incomplete = list
    .map((ex) => {
      const missing: string[] = [];
      if (!ex.description && !ex.instructions) missing.push('Descripción');
      if (!ex.category) missing.push('Categoría');
      if (!ex.stepByStep || ex.stepByStep.length === 0) missing.push('Pasos');
      if (!ex.primaryObjective) missing.push('Objetivo');
      if (!ex.equipment) missing.push('Equipamiento');
      return { ex, missing };
    })
    .filter((item) => item.missing.length > 0);

  if (incomplete.length === 0) {
    return {
      ok: true,
      toolName: 'admin_review_incomplete_exercises',
      text: list.length === 0
        ? 'Todavía no hay ejercicios creados desde la IA en el almacenamiento del servidor.'
        : `Revisé **${list.length} ejercicio(s)** y todos tienen su ficha completa (descripción, categoría, pasos, objetivo y equipamiento).`,
      blocks: [],
    };
  }

  return {
    ok: true,
    toolName: 'admin_review_incomplete_exercises',
    text: `Encontré **${incomplete.length} ejercicio(s) incompleto(s)** de ${list.length} analizados.`,
    blocks: [
      {
        type: 'table',
        title: 'Ejercicios con datos faltantes',
        columns: [
          { key: 'code', label: 'Código' },
          { key: 'name', label: 'Ejercicio' },
          { key: 'discipline', label: 'Disciplina' },
          { key: 'missing', label: 'Campos faltantes' },
        ],
        rows: incomplete.map((item) => ({
          code: item.ex.code,
          name: item.ex.name,
          discipline: item.ex.discipline,
          missing: item.missing.join(', '),
        })),
      },
    ],
  };
}

export function toolDuplicateExercise(deps: AdminToolDeps, exerciseIdOrQuery: string): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_duplicate_exercise');
  if (denied) return denied;

  const list = deps.store.listExercises({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const q = exerciseIdOrQuery.trim().toLowerCase();
  const byId = deps.store.getExerciseById(exerciseIdOrQuery);
  const source =
    (byId && (assertInstitutionScopeForTarget(deps.caller, byId.institutionId) || byId.scope === 'global') ? byId : null) ||
    list.find((e) => e.code.toLowerCase() === q || e.name.toLowerCase().includes(q));
  if (!source) {
    return {
      ok: false,
      toolName: 'admin_duplicate_exercise',
      text: `No encontré el ejercicio "${exerciseIdOrQuery}" para duplicar.`,
      blocks: [{ type: 'error_notice', code: 'not_found', title: 'Ejercicio no encontrado', detail: exerciseIdOrQuery }],
    };
  }
  const now = new Date().toISOString();
  const clone: AIAdminExerciseRecord = {
    ...source,
    id: `ex_ai_${crypto.randomBytes(6).toString('hex')}`,
    code: `${source.code.slice(0, 8)}-C${crypto.randomBytes(1).toString('hex').toUpperCase()}`,
    name: `${source.name} (Copia)`,
    status: 'borrador',
    createdAtISO: now,
    updatedAtISO: now,
  };
  const [saved] = deps.store.saveExercises([clone]);
  const audit = deps.store.recordAudit({
    adminUid: deps.caller.uid,
    adminName: deps.caller.displayName,
    adminRole: String(deps.caller.role),
    institutionId: saved.institutionId,
    institutionName: deps.caller.institutionName,
    operation: 'duplicar_ejercicio',
    targetType: 'exercise',
    targetId: saved.id,
    targetLabel: saved.name,
    toolName: 'admin_duplicate_exercise',
    riskLevel: 'create',
    beforeSnapshot: { sourceId: source.id, sourceName: source.name },
    afterSnapshot: { id: saved.id, code: saved.code, name: saved.name },
    result: 'ok',
    confirmationStatus: 'executed',
    summary: `Ejercicio duplicado: "${source.name}" → "${saved.name}" (${saved.code}).`,
  });
  return {
    ok: true,
    toolName: 'admin_duplicate_exercise',
    auditId: audit.id,
    clientSync: { kind: 'exercises_created', institutionId: saved.institutionId, exercises: [saved] },
    text: `Dupliqué **${source.name}** como **${saved.name}** (código \`${saved.code}\`, estado: borrador).`,
    blocks: [
      {
        type: 'admin_action_result',
        ok: true,
        title: 'Ejercicio duplicado',
        summary: `Nuevo código: ${saved.code}`,
        auditId: audit.id,
        operation: 'duplicar_ejercicio',
        targetLabel: saved.name,
        verifiedPersisted: true,
        clientSync: { kind: 'exercises_created', institutionId: saved.institutionId, exercises: [saved] },
      },
    ],
  };
}

export function toolPrepareDeleteExercise(deps: AdminToolDeps, exerciseIdOrQuery: string): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_delete_exercise');
  if (denied) return denied;

  const list = deps.store.listExercises({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const q = exerciseIdOrQuery.trim().toLowerCase();
  const byId = deps.store.getExerciseById(exerciseIdOrQuery);
  const target =
    (byId && assertInstitutionScopeForTarget(deps.caller, byId.institutionId) ? byId : null) ||
    list.find((e) => e.code.toLowerCase() === q || e.name.toLowerCase().includes(q));
  if (!target) {
    return {
      ok: false,
      toolName: 'admin_delete_exercise',
      text: `No encontré el ejercicio "${exerciseIdOrQuery}" para eliminar.`,
      blocks: [{ type: 'error_notice', code: 'not_found', title: 'Ejercicio no encontrado', detail: exerciseIdOrQuery }],
    };
  }
  const pending = deps.store.createPendingAction({
    kind: 'confirm',
    toolName: 'admin_delete_exercise',
    operation: 'eliminar_ejercicio',
    targetType: 'exercise',
    targetId: target.id,
    targetLabel: target.name,
    riskLevel: 'delete',
    ownerUid: deps.caller.uid,
    ownerName: deps.caller.displayName,
    ownerRole: String(deps.caller.role),
    institutionId: target.institutionId,
    institutionName: deps.caller.institutionName,
    isSuperadmin: deps.caller.isSuperadmin,
    title: `Eliminar ejercicio "${target.name}"`,
    summary: `Se eliminará permanentemente el ejercicio ${target.code} (${target.discipline}).`,
    affectedItems: [`${target.name} (${target.code})`, `Categoría: ${target.category || 'Sin categoría'}`],
    payload: { exerciseId: target.id },
  });
  return {
    ok: true,
    toolName: 'admin_delete_exercise',
    text: `Vas a eliminar el ejercicio **${target.name}** (\`${target.code}\`). ¿Confirmás la eliminación?`,
    blocks: [
      {
        type: 'admin_confirmation',
        actionId: pending.actionId,
        title: pending.title,
        summary: pending.summary,
        riskLevel: 'delete',
        targetLabel: target.name,
        affectedItems: pending.affectedItems,
        status: 'pending',
        confirmLabel: 'Eliminar ejercicio',
        cancelLabel: 'Cancelar',
        requiresDoubleConfirmation: true,
      },
    ],
  };
}

export function toolUpdateExerciseDirectOrConfirm(
  deps: AdminToolDeps,
  exerciseIdOrQuery: string,
  patch: Partial<AIAdminExerciseRecord>
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_update_exercise');
  if (denied) return denied;

  const list = deps.store.listExercises({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const q = exerciseIdOrQuery.trim().toLowerCase();
  const byId = deps.store.getExerciseById(exerciseIdOrQuery);
  const target =
    (byId && assertInstitutionScopeForTarget(deps.caller, byId.institutionId) ? byId : null) ||
    list.find((e) => e.code.toLowerCase() === q || e.name.toLowerCase().includes(q));
  if (!target) {
    return {
      ok: false,
      toolName: 'admin_update_exercise',
      text: `No encontré el ejercicio "${exerciseIdOrQuery}" para actualizar.`,
      blocks: [{ type: 'error_notice', code: 'not_found', title: 'Ejercicio no encontrado', detail: exerciseIdOrQuery }],
    };
  }
  const diff: AIAdminDiffRow[] = [];
  if (patch.name && patch.name !== target.name) diff.push({ field: 'name', label: 'Nombre', beforeValue: target.name, afterValue: patch.name });
  if (patch.category && patch.category !== target.category) diff.push({ field: 'category', label: 'Categoría', beforeValue: target.category || 'Sin cargar', afterValue: patch.category });
  if (patch.status && patch.status !== target.status) diff.push({ field: 'status', label: 'Estado', beforeValue: target.status, afterValue: patch.status });
  if (patch.description && patch.description !== target.description) diff.push({ field: 'description', label: 'Descripción', beforeValue: (target.description || '').slice(0, 60), afterValue: patch.description.slice(0, 60) });
  if (diff.length === 0) {
    return { ok: true, toolName: 'admin_update_exercise', text: 'No hay diferencias respecto a los datos actuales del ejercicio.', blocks: [] };
  }
  const pending = deps.store.createPendingAction({
    kind: 'confirm',
    toolName: 'admin_update_exercise',
    operation: 'modificar_ejercicio',
    targetType: 'exercise',
    targetId: target.id,
    targetLabel: target.name,
    riskLevel: 'sensitive_update',
    ownerUid: deps.caller.uid,
    ownerName: deps.caller.displayName,
    ownerRole: String(deps.caller.role),
    institutionId: target.institutionId,
    institutionName: deps.caller.institutionName,
    isSuperadmin: deps.caller.isSuperadmin,
    title: `Confirmar actualización de "${target.name}"`,
    summary: diff.map((d) => `${d.label}: ${d.beforeValue} → ${d.afterValue}`).join(' · '),
    diff,
    payload: { exerciseId: target.id, patch },
  });
  return {
    ok: true,
    toolName: 'admin_update_exercise',
    text: `Confirmá los cambios para el ejercicio **${target.name}** (\`${target.code}\`).`,
    blocks: [
      {
        type: 'admin_confirmation',
        actionId: pending.actionId,
        title: pending.title,
        summary: pending.summary,
        riskLevel: 'sensitive_update',
        targetLabel: target.name,
        diff,
        status: 'pending',
        confirmLabel: 'Aplicar cambios',
        cancelLabel: 'Cancelar',
      },
    ],
  };
}

/* ---- 3. CATEGORIES TOOLS ---- */

export function toolCreateCategory(
  deps: AdminToolDeps,
  params: { name: string; discipline?: string; description?: string; color?: string }
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_create_category');
  if (denied) return denied;

  const targetInst = resolveTargetInstitution(deps.caller, deps.readAdapter);
  const name = (params.name || '').trim();
  if (name.length < 2) {
    return {
      ok: false,
      toolName: 'admin_create_category',
      text: 'Indicá un nombre válido para la categoría (mínimo 2 caracteres).',
      blocks: [{ type: 'error_notice', code: 'incomplete_data', title: 'Nombre requerido', detail: 'Ejemplo: "Creá la categoría Sub-15 en Fútbol".' }],
    };
  }
  const existing = deps.store
    .listCategories({ institutionId: targetInst.id, isSuperadmin: deps.caller.isSuperadmin })
    .find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    return {
      ok: false,
      toolName: 'admin_create_category',
      text: `La categoría **${existing.name}** ya existe en ${targetInst.name}.`,
      blocks: [],
    };
  }

  const now = new Date().toISOString();
  const record: AIAdminCategoryRecord = {
    id: `cat_ai_${crypto.randomBytes(5).toString('hex')}`,
    institutionId: targetInst.id,
    name,
    discipline: (params.discipline || 'General').trim(),
    description: (params.description || `Categoría creada desde SPORTPRO AI CENTRAL (${targetInst.name}).`).trim(),
    color: params.color || '#C83246',
    status: 'active',
    createdByUid: deps.caller.uid,
    createdByName: deps.caller.displayName,
    createdAtISO: now,
    updatedAtISO: now,
  };
  const saved = deps.store.saveCategory(record);
  const audit = deps.store.recordAudit({
    adminUid: deps.caller.uid,
    adminName: deps.caller.displayName,
    adminRole: String(deps.caller.role),
    institutionId: targetInst.id,
    institutionName: targetInst.name,
    operation: 'crear_categoria',
    targetType: 'category',
    targetId: saved.id,
    targetLabel: saved.name,
    toolName: 'admin_create_category',
    riskLevel: 'create',
    beforeSnapshot: null,
    afterSnapshot: scrubAuditValue({ ...saved }),
    result: 'ok',
    confirmationStatus: 'executed',
    summary: `Categoría "${saved.name}" (${saved.discipline}) creada y verificada en ${targetInst.name}.`,
  });

  const clientSync: AIAdminClientSyncPayload = {
    kind: 'category_changed',
    institutionId: targetInst.id,
    category: saved,
  };
  return {
    ok: true,
    toolName: 'admin_create_category',
    auditId: audit.id,
    clientSync,
    text: `Categoría **${saved.name}** (${saved.discipline}) creada y guardada correctamente en **${targetInst.name}**.`,
    blocks: [
      {
        type: 'admin_action_result',
        ok: true,
        title: 'Categoría creada',
        summary: `${saved.name} · ${saved.discipline}`,
        auditId: audit.id,
        operation: 'crear_categoria',
        targetLabel: saved.name,
        verifiedPersisted: true,
        clientSync,
      },
    ],
  };
}

/* ---- 4. PROACTIVE PLATFORM HEALTH AUDIT & REPORTS ---- */

export function toolAuditPlatformHealth(deps: AdminToolDeps): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_audit_platform_health');
  if (denied) return denied;

  const users = deps.mutationAdapter.findUsers({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const exercises = deps.store.listExercises({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const categories = deps.store.listCategories({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });

  const incompleteUsers = users.filter((u) => u.missingFields.length > 0);
  const pendingUsers = users.filter((u) => u.status === 'Pendiente');

  const dniCounts = new Map<string, number>();
  for (const u of users) {
    const d = normalizeDigits(u.dni || '');
    if (d.length >= 6) dniCounts.set(d, (dniCounts.get(d) || 0) + 1);
  }
  const duplicateDnis = Array.from(dniCounts.values()).filter((c) => c > 1).length;

  const incompleteExercises = exercises.filter(
    (e) => (!e.description && !e.instructions) || !e.category || !e.stepByStep?.length
  );
  const emptyCategories = categories.filter(
    (c) => !exercises.some((e) => (e.category || '').toLowerCase() === c.name.toLowerCase())
  );

  const findings: Array<{
    severity: 'info' | 'warning' | 'critical';
    category: string;
    title: string;
    count: number;
    detail: string;
    suggestedPrompt?: string;
  }> = [
    {
      severity: duplicateDnis > 0 ? 'critical' : 'info',
      category: 'Usuarios',
      title: 'DNI duplicados',
      count: duplicateDnis,
      detail: duplicateDnis > 0
        ? `Se detectaron ${duplicateDnis} número(s) de DNI repetidos.`
        : 'No hay DNI duplicados en los registros revisados.',
      suggestedPrompt: duplicateDnis > 0 ? 'Detectá usuarios duplicados' : undefined,
    },
    {
      severity: incompleteUsers.length > 0 ? 'warning' : 'info',
      category: 'Usuarios',
      title: 'Fichas con datos incompletos',
      count: incompleteUsers.length,
      detail: incompleteUsers.length > 0
        ? `${incompleteUsers.length} de ${users.length} usuario(s) tienen campos pendientes (DNI, fecha de nacimiento, correo o teléfono).`
        : 'Todas las fichas revisadas tienen los datos principales completos.',
    },
    {
      severity: pendingUsers.length > 0 ? 'warning' : 'info',
      category: 'Usuarios',
      title: 'Solicitudes pendientes de aprobación',
      count: pendingUsers.length,
      detail: pendingUsers.length > 0
        ? `${pendingUsers.length} cuenta(s) están en estado Pendiente.`
        : 'No hay solicitudes pendientes de aprobación.',
    },
    {
      severity: incompleteExercises.length > 0 ? 'warning' : 'info',
      category: 'Ejercicios',
      title: 'Ejercicios sin ficha completa',
      count: incompleteExercises.length,
      detail: exercises.length === 0
        ? 'No hay ejercicios creados por IA en este almacenamiento aún.'
        : incompleteExercises.length > 0
        ? `${incompleteExercises.length} ejercicio(s) necesitan descripción, categoría o pasos.`
        : `Los ${exercises.length} ejercicio(s) registrados tienen ficha completa.`,
      suggestedPrompt: incompleteExercises.length > 0 ? 'Revisá ejercicios incompletos' : undefined,
    },
    {
      severity: emptyCategories.length > 0 ? 'warning' : 'info',
      category: 'Categorías',
      title: 'Categorías sin ejercicios vinculados',
      count: emptyCategories.length,
      detail: emptyCategories.length > 0
        ? `Categorías vacías: ${emptyCategories.map((c) => c.name).slice(0, 6).join(', ')}.`
        : 'No se detectaron categorías vacías en el catálogo IA.',
    },
  ];

  const audit = deps.store.recordAudit({
    adminUid: deps.caller.uid,
    adminName: deps.caller.displayName,
    adminRole: String(deps.caller.role),
    institutionId: deps.caller.institutionId || 'global',
    institutionName: deps.caller.institutionName || 'Global',
    operation: 'auditoria_proactiva',
    targetType: 'platform',
    targetId: deps.caller.institutionId || 'global',
    targetLabel: deps.caller.institutionName || 'Plataforma completa',
    toolName: 'admin_audit_platform_health',
    riskLevel: 'query',
    result: 'ok',
    confirmationStatus: 'not_required',
    summary: `Auditoría completada: ${users.length} usuarios, ${exercises.length} ejercicios, ${categories.length} categorías.`,
  });

  return {
    ok: true,
    toolName: 'admin_audit_platform_health',
    auditId: audit.id,
    text: `Completé una **auditoría preventiva de calidad** (solo lectura, sin modificar registros). Analicé **${users.length} usuarios**, **${exercises.length} ejercicios** y **${categories.length} categorías**.`,
    blocks: [
      {
        type: 'admin_health_audit',
        title: 'Diagnóstico proactivo de la plataforma',
        checkedAtISO: new Date().toISOString(),
        findings,
      },
    ],
  };
}

export function toolGenerateAdminReport(deps: AdminToolDeps): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'admin_generate_report');
  if (denied) return denied;

  const insts = deps.readAdapter.getInstitutions();
  const users = deps.mutationAdapter.findUsers({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const exercises = deps.store.listExercises({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const categories = deps.store.listCategories({
    institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
    isSuperadmin: deps.caller.isSuperadmin,
  });
  const auditRecent = deps.store.queryAudit(
    { limit: 50 },
    { isSuperadmin: deps.caller.isSuperadmin, authorizedInstitutionIds: deps.caller.authorizedInstitutionIds }
  );

  const byStatus: Record<string, number> = {};
  for (const u of users) byStatus[u.status] = (byStatus[u.status] || 0) + 1;

  return {
    ok: true,
    toolName: 'admin_generate_report',
    text: `Informe ejecutivo generado para **${deps.caller.institutionName}** con datos reales y verificables. Podés descargarlo en CSV desde la tabla.`,
    blocks: [
      {
        type: 'kpi_grid',
        title: 'Indicadores administrativos clave',
        items: [
          { label: 'Usuarios en alcance', value: users.length, tone: 'sky' },
          { label: 'Aprobados / Activos', value: byStatus['Aprobado'] || 0, tone: 'emerald' },
          { label: 'Pendientes', value: byStatus['Pendiente'] || 0, tone: 'amber' },
          { label: 'Ejercicios IA', value: exercises.length, tone: 'violet' },
          { label: 'Categorías IA', value: categories.length, tone: 'default' },
          { label: 'Acciones auditadas', value: auditRecent.length, tone: 'default' },
        ],
      },
      {
        type: 'table',
        title: 'Resumen ejecutivo exportable',
        columns: [
          { key: 'metrica', label: 'Métrica' },
          { key: 'valor', label: 'Valor', align: 'right' },
          { key: 'detalle', label: 'Detalle' },
        ],
        rows: [
          { metrica: 'Instituciones visibles', valor: deps.caller.isSuperadmin ? insts.length : 1, detalle: deps.caller.isSuperadmin ? 'Alcance global Superadmin' : deps.caller.institutionName },
          { metrica: 'Total de usuarios', valor: users.length, detalle: Object.entries(byStatus).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'Sin registros' },
          { metrica: 'Ejercicios en biblioteca servidor', valor: exercises.length, detalle: `${exercises.filter((e) => e.status === 'publicado').length} publicados` },
          { metrica: 'Categorías registradas (IA)', valor: categories.length, detalle: categories.map((c) => c.name).slice(0, 5).join(', ') || 'Sin categorías' },
          { metrica: 'Acciones IA recientes', valor: auditRecent.length, detalle: `${auditRecent.filter((a) => a.result === 'ok').length} exitosas` },
        ],
        footnote: `Generado el ${new Date().toLocaleString('es-AR')} por ${deps.caller.displayName}.`,
      },
    ],
  };
}

/* ---- 5. EXECUTE CONFIRMED PENDING ACTION (Single-use & Verified) ---- */

export function executePendingAdminAction(
  deps: AdminToolDeps,
  actionId: string,
  confirmed: boolean
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'confirm_pending_action');
  if (denied) return denied;

  const pending = deps.store.getPendingAction(actionId);
  if (!pending) {
    return {
      ok: false,
      toolName: 'confirm_pending_action',
      text: 'No encontré esa acción pendiente. Puede haber expirado o sido eliminada.',
      blocks: [{ type: 'error_notice', code: 'not_found', title: 'Acción no encontrada', detail: `ID: ${actionId}` }],
    };
  }
  if (pending.ownerUid !== deps.caller.uid && !deps.caller.isSuperadmin) {
    return {
      ok: false,
      toolName: 'confirm_pending_action',
      text: 'Solo el administrador que solicitó esta acción puede confirmarla o cancelarla.',
      blocks: [{ type: 'error_notice', code: 'permission_denied', title: 'Propietario inválido', detail: 'Acción vinculada a otro administrador.' }],
    };
  }
  if (pending.status !== 'pending') {
    return {
      ok: false,
      toolName: pending.toolName,
      text: `Esta acción ya fue procesada anteriormente (estado actual: **${pending.status}**).`,
      blocks: [],
    };
  }

  if (!confirmed) {
    deps.store.resolvePendingAction(actionId, 'cancelled');
    const audit = deps.store.recordAudit({
      adminUid: deps.caller.uid,
      adminName: deps.caller.displayName,
      adminRole: String(deps.caller.role),
      institutionId: pending.institutionId,
      institutionName: pending.institutionName,
      operation: pending.operation,
      targetType: pending.targetType,
      targetId: pending.targetId,
      targetLabel: pending.targetLabel,
      toolName: pending.toolName,
      riskLevel: pending.riskLevel,
      result: 'cancelled',
      confirmationStatus: 'cancelled',
      summary: `Acción cancelada por el administrador: ${pending.title}.`,
    });
    return {
      ok: true,
      toolName: pending.toolName,
      auditId: audit.id,
      text: `Acción **cancelada**. No se realizó ningún cambio en **${pending.targetLabel}**.`,
      blocks: [
        {
          type: 'admin_action_result',
          ok: true,
          title: 'Acción cancelada',
          summary: `No se aplicaron cambios a ${pending.targetLabel}.`,
          auditId: audit.id,
          operation: pending.operation,
          targetLabel: pending.targetLabel,
          verifiedPersisted: false,
        },
      ],
    };
  }

  try {
    if (pending.toolName === 'admin_update_user' || pending.toolName === 'admin_toggle_user_status') {
      const userId = String(pending.payload.userId || '');
      const patch = (pending.payload.patch || {}) as AdminUserMutationPatch;
      const before = deps.mutationAdapter.getUserById(userId);
      if (!before) throw new Error('El usuario objetivo ya no existe.');
      if (!assertInstitutionScopeForTarget(deps.caller, before.institutionId)) {
        throw new Error('No tenés permisos sobre la institución de este usuario.');
      }

      const updated = deps.mutationAdapter.updateUser(userId, patch, deps.caller.uid);
      const reread = deps.mutationAdapter.getUserById(userId);
      if (!reread) throw new Error('No se pudo verificar el usuario luego de guardar.');

      deps.store.resolvePendingAction(actionId, 'executed');
      const diff = buildUserDiff(before, patch);
      const audit = deps.store.recordAudit({
        adminUid: deps.caller.uid,
        adminName: deps.caller.displayName,
        adminRole: String(deps.caller.role),
        institutionId: updated.institutionId,
        institutionName: updated.institutionName || deps.caller.institutionName,
        operation: pending.operation,
        targetType: 'user',
        targetId: updated.id,
        targetLabel: updated.fullName,
        toolName: pending.toolName,
        riskLevel: pending.riskLevel,
        beforeSnapshot: scrubAuditValue(before as unknown as Record<string, unknown>),
        afterSnapshot: scrubAuditValue(reread as unknown as Record<string, unknown>),
        result: 'ok',
        confirmationStatus: 'confirmed',
        summary: `Actualización confirmada y verificada para ${reread.fullName}: ${diff.map((d) => `${d.label} (${d.beforeValue} → ${d.afterValue})`).join(', ')}.`,
      });
      return {
        ok: true,
        toolName: pending.toolName,
        auditId: audit.id,
        targetUserId: reread.id,
        text: `Cambio confirmado y guardado en la base de datos para **${reread.fullName}** (${reread.officialId}).`,
        blocks: [
          {
            type: 'admin_action_result',
            ok: true,
            title: 'Cambio guardado y verificado',
            summary: `${diff.length} campo(s) actualizado(s) en ${reread.fullName}.`,
            auditId: audit.id,
            operation: pending.operation,
            targetLabel: reread.fullName,
            verifiedPersisted: true,
            diff,
          },
        ],
      };
    }

    if (pending.toolName === 'admin_delete_user') {
      const userId = String(pending.payload.userId || '');
      const before = deps.mutationAdapter.getUserById(userId);
      if (!before) throw new Error('El usuario ya no existe.');
      if (!assertInstitutionScopeForTarget(deps.caller, before.institutionId)) {
        throw new Error('No tenés permisos sobre la institución de este usuario.');
      }
      const deleted = deps.mutationAdapter.deleteUser(userId, deps.caller.uid);
      if (!deleted) throw new Error('No se pudo eliminar el registro.');
      const stillExists = deps.mutationAdapter.getUserById(userId);
      if (stillExists) throw new Error('La eliminación no se confirmó en almacenamiento.');

      deps.store.resolvePendingAction(actionId, 'executed');
      const audit = deps.store.recordAudit({
        adminUid: deps.caller.uid,
        adminName: deps.caller.displayName,
        adminRole: String(deps.caller.role),
        institutionId: before.institutionId,
        institutionName: before.institutionName || deps.caller.institutionName,
        operation: 'eliminar_usuario',
        targetType: 'user',
        targetId: before.id,
        targetLabel: before.fullName,
        toolName: 'admin_delete_user',
        riskLevel: 'delete',
        beforeSnapshot: scrubAuditValue(before as unknown as Record<string, unknown>),
        afterSnapshot: null,
        result: 'ok',
        confirmationStatus: 'confirmed',
        summary: `Usuario eliminado permanentemente con confirmación explícita: ${before.fullName} (${before.officialId}).`,
      });
      return {
        ok: true,
        toolName: 'admin_delete_user',
        auditId: audit.id,
        text: `Usuario **${before.fullName}** (\`${before.officialId}\`) eliminado permanentemente y registrado en el historial de auditoría.`,
        blocks: [
          {
            type: 'admin_action_result',
            ok: true,
            title: 'Usuario eliminado',
            summary: `Baja confirmada y verificada para ${before.fullName}.`,
            auditId: audit.id,
            operation: 'eliminar_usuario',
            targetLabel: before.fullName,
            verifiedPersisted: true,
          },
        ],
      };
    }

    if (pending.toolName === 'admin_delete_exercise') {
      const exerciseId = String(pending.payload.exerciseId || '');
      const existingEx = deps.store.getExerciseById(exerciseId);
      if (!existingEx) throw new Error('El ejercicio ya no existe.');
      if (!assertInstitutionScopeForTarget(deps.caller, existingEx.institutionId)) {
        throw new Error('No tenés permisos sobre la institución de este ejercicio.');
      }
      const removed = deps.store.deleteExercise(exerciseId);
      if (!removed) throw new Error('El ejercicio ya no existe.');
      deps.store.resolvePendingAction(actionId, 'executed');
      const audit = deps.store.recordAudit({
        adminUid: deps.caller.uid,
        adminName: deps.caller.displayName,
        adminRole: String(deps.caller.role),
        institutionId: removed.institutionId,
        institutionName: deps.caller.institutionName,
        operation: 'eliminar_ejercicio',
        targetType: 'exercise',
        targetId: removed.id,
        targetLabel: removed.name,
        toolName: 'admin_delete_exercise',
        riskLevel: 'delete',
        beforeSnapshot: scrubAuditValue(removed as unknown as Record<string, unknown>),
        afterSnapshot: null,
        result: 'ok',
        confirmationStatus: 'confirmed',
        summary: `Ejercicio eliminado: ${removed.name} (${removed.code}).`,
      });
      const clientSync: AIAdminClientSyncPayload = {
        kind: 'exercise_deleted',
        institutionId: removed.institutionId,
        deletedExerciseId: removed.id,
      };
      return {
        ok: true,
        toolName: 'admin_delete_exercise',
        auditId: audit.id,
        clientSync,
        text: `Ejercicio **${removed.name}** (\`${removed.code}\`) eliminado correctamente.`,
        blocks: [
          {
            type: 'admin_action_result',
            ok: true,
            title: 'Ejercicio eliminado',
            summary: `${removed.name} eliminado de la biblioteca.`,
            auditId: audit.id,
            operation: 'eliminar_ejercicio',
            targetLabel: removed.name,
            verifiedPersisted: true,
            clientSync,
          },
        ],
      };
    }

    if (pending.toolName === 'admin_update_exercise') {
      const exerciseId = String(pending.payload.exerciseId || '');
      const patch = (pending.payload.patch || {}) as Partial<AIAdminExerciseRecord>;
      const before = deps.store.getExerciseById(exerciseId);
      if (!before) throw new Error('El ejercicio ya no existe.');
      if (!assertInstitutionScopeForTarget(deps.caller, before.institutionId)) {
        throw new Error('No tenés permisos sobre la institución de este ejercicio.');
      }
      const updated = deps.store.updateExercise(exerciseId, patch);
      if (!updated) throw new Error('No se pudo actualizar el ejercicio.');
      deps.store.resolvePendingAction(actionId, 'executed');
      const audit = deps.store.recordAudit({
        adminUid: deps.caller.uid,
        adminName: deps.caller.displayName,
        adminRole: String(deps.caller.role),
        institutionId: updated.institutionId,
        institutionName: deps.caller.institutionName,
        operation: 'modificar_ejercicio',
        targetType: 'exercise',
        targetId: updated.id,
        targetLabel: updated.name,
        toolName: 'admin_update_exercise',
        riskLevel: 'sensitive_update',
        beforeSnapshot: scrubAuditValue({ name: before.name, category: before.category, status: before.status }),
        afterSnapshot: scrubAuditValue({ name: updated.name, category: updated.category, status: updated.status }),
        result: 'ok',
        confirmationStatus: 'confirmed',
        summary: `Ejercicio actualizado: ${updated.name} (${updated.code}).`,
      });
      const clientSync: AIAdminClientSyncPayload = {
        kind: 'exercise_updated',
        institutionId: updated.institutionId,
        exercises: [updated],
      };
      return {
        ok: true,
        toolName: 'admin_update_exercise',
        auditId: audit.id,
        clientSync,
        text: `Ejercicio **${updated.name}** (\`${updated.code}\`) actualizado y verificado.`,
        blocks: [
          {
            type: 'admin_action_result',
            ok: true,
            title: 'Ejercicio actualizado',
            summary: `Cambios guardados en ${updated.name}.`,
            auditId: audit.id,
            operation: 'modificar_ejercicio',
            targetLabel: updated.name,
            verifiedPersisted: true,
            clientSync,
          },
        ],
      };
    }

    throw new Error(`Tipo de acción pendiente no soportado: ${pending.toolName}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error ejecutando la acción confirmada.';
    deps.store.resolvePendingAction(actionId, 'failed');
    deps.store.recordAudit({
      adminUid: deps.caller.uid,
      adminName: deps.caller.displayName,
      adminRole: String(deps.caller.role),
      institutionId: pending.institutionId,
      institutionName: pending.institutionName,
      operation: pending.operation,
      targetType: pending.targetType,
      targetId: pending.targetId,
      targetLabel: pending.targetLabel,
      toolName: pending.toolName,
      riskLevel: pending.riskLevel,
      result: 'error',
      confirmationStatus: 'failed',
      errorMessage: msg,
      summary: `Falló la ejecución confirmada de ${pending.title}: ${msg}`,
    });
    return {
      ok: false,
      toolName: pending.toolName,
      text: `No se pudo completar la acción confirmada: **${msg}**`,
      blocks: [{ type: 'error_notice', code: 'connection_error', title: 'Error ejecutando cambio', detail: msg }],
    };
  }
}

export function submitPendingAdminForm(
  deps: AdminToolDeps,
  actionId: string,
  values: Record<string, string>
): AdminToolOutcome {
  const denied = ensureAdminPermission(deps, 'submit_pending_form');
  if (denied) return denied;

  const pending = deps.store.getPendingAction(actionId);
  if (!pending || pending.status !== 'pending' || pending.kind !== 'form') {
    return {
      ok: false,
      toolName: 'submit_pending_form',
      text: 'El formulario ya no está activo o expiró.',
      blocks: [{ type: 'error_notice', code: 'not_found', title: 'Formulario inválido', detail: `ID: ${actionId}` }],
    };
  }
  if (pending.ownerUid !== deps.caller.uid && !deps.caller.isSuperadmin) {
    return {
      ok: false,
      toolName: 'submit_pending_form',
      text: 'No podés enviar un formulario iniciado por otro administrador.',
      blocks: [{ type: 'error_notice', code: 'permission_denied', title: 'Sin permiso', detail: 'Propietario distinto.' }],
    };
  }

  deps.store.resolvePendingAction(actionId, 'executed');

  if (pending.toolName === 'admin_create_user') {
    const merged: Partial<AdminUserCreateInput> = {
      ...(pending.payload as Partial<AdminUserCreateInput>),
      dni: values.dni ?? String(pending.payload.dni || ''),
      firstName: values.firstName ?? String(pending.payload.firstName || ''),
      lastName: values.lastName ?? String(pending.payload.lastName || ''),
      birthDateISO: values.birthDateISO ?? String(pending.payload.birthDateISO || ''),
      email: values.email ?? String(pending.payload.email || ''),
      phone: values.phone ?? String(pending.payload.phone || ''),
      address: values.address ?? String(pending.payload.address || ''),
      category: values.category ?? String(pending.payload.category || ''),
      role: values.role ?? String(pending.payload.role || 'Deportista / Atleta'),
      institutionId: pending.institutionId,
      institutionName: pending.institutionName,
    };
    return toolCreateUser(deps, merged, true);
  }

  return {
    ok: false,
    toolName: pending.toolName,
    text: 'Tipo de formulario no reconocido.',
    blocks: [],
  };
}
