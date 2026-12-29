import type {
  AICallerContext,
  AIToolDescriptor,
  AIToolExecutionResult,
  InstitutionalContextSnapshot,
} from './types.ts';
import {
  describeSportProOverview,
  getPlatformKnowledge,
  searchPlatformModules,
} from './platformKnowledgeBase.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Capa Global de Consultas Autorizadas (Solo Lectura)
 * Conecta la IA con los registros REALES de servidor (.registration_data/*,
 * chat, feed) y el snapshot estructural no-PII validado de la institución.
 * NUNCA inventa instituciones, usuarios ni estadísticas.
 * ============================================================================ */

export interface ServerInstitutionSummary {
  id: string;
  name: string;
  code: string;
  rubro: string;
  orgProfileId?: string;
  orgProfileTitle?: string;
  sectorCode?: string;
  plan: string;
  feeStatus: string;
  currency: string;
  enabledServices: string[];
  branchesCount: number;
  minorGuardianRequired?: boolean;
  clinicalPrivacyEnabled?: boolean;
  createdAtISO?: string;
  updatedAtISO?: string;
}

export interface ServerUserSummary {
  id: string;
  officialId: string;
  institutionId: string;
  institutionName: string;
  role: string;
  roleLabel?: string;
  disciplines: string[];
  status: 'Pendiente' | 'En revisión' | 'Requiere corrección' | 'Aprobado' | 'Rechazado';
  isMinor: boolean;
  membershipPlanName?: string;
  createdAtISO: string;
}

export interface ServerAttendanceSummary {
  id: string;
  institutionId: string;
  role: string;
  discipline: string;
  categoryName?: string;
  mark: 'P' | 'T';
  method: string;
  dateISO: string;
}

export interface ServerActivityCounts {
  chatMessagesByInst: Record<string, number>;
  feedPostsByInst: Record<string, number>;
}

export interface ServerDataAccessAdapter {
  getInstitutions(): ServerInstitutionSummary[];
  getRegistrations(): ServerUserSummary[];
  getAttendance(): ServerAttendanceSummary[];
  getActivityCounts(): ServerActivityCounts;
}

export const AI_TOOL_DESCRIPTORS: AIToolDescriptor[] = [
  {
    name: 'consultarInstituciones',
    label: 'Consultar Instituciones',
    description: 'Lista y clasifica instituciones reales (clubes, gimnasios, escuelas, academias). Alcance global solo para Superadmin.',
    category: 'instituciones',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { tipo: { type: 'string' } } },
  },
  {
    name: 'consultarResumenInstitucional',
    label: 'Resumen Institucional',
    description: 'Información consolidada de una institución autorizada: servicios, sedes, plan, estado, módulos y totales.',
    category: 'instituciones',
    superadminGlobalCapable: false,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarUsuarios',
    label: 'Consultar Usuarios',
    description: 'Totales agregados de usuarios registrados (activos, pendientes, rechazados, altas del mes). Sin contraseñas ni DNI.',
    category: 'usuarios',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { period: { type: 'string' } } },
  },
  {
    name: 'contarUsuariosPorRol',
    label: 'Usuarios por Rol',
    description: 'Distribución real de usuarios agrupados por rol institucional o global (Superadmin).',
    category: 'usuarios',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarDisciplinas',
    label: 'Consultar Disciplinas',
    description: 'Disciplinas deportivas activas por institución y cantidad de categorías asociadas.',
    category: 'deporte',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarCategorias',
    label: 'Consultar Categorías',
    description: 'Categorías y divisiones registradas con deportistas, entrenadores y grupos vinculados.',
    category: 'deporte',
    superadminGlobalCapable: false,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { categoria: { type: 'string' } } },
  },
  {
    name: 'consultarEquipos',
    label: 'Consultar Equipos',
    description: 'Equipos y planteles organizados por disciplina y categoría.',
    category: 'deporte',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { disciplina: { type: 'string' } } },
  },
  {
    name: 'consultarDeportistas',
    label: 'Consultar Deportistas',
    description: 'Cantidad real y distribución agregada de deportistas por categoría, disciplina y estado (sin PII de menores).',
    category: 'deporte',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { categoria: { type: 'string' }, comparar: { type: 'array', items: { type: 'string' } } } },
  },
  {
    name: 'consultarEntrenadores',
    label: 'Consultar Entrenadores y Profesores',
    description: 'Cantidad real de entrenadores, profesores, DT y preparadores físicos autorizados.',
    category: 'usuarios',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { tipo: { type: 'string' } } },
  },
  {
    name: 'consultarEntrenamientos',
    label: 'Consultar Entrenamientos',
    description: 'Sesiones, entrenamientos diarios, planificaciones y ejercicios registrados por equipo o categoría.',
    category: 'deporte',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { categoria: { type: 'string' } } },
  },
  {
    name: 'consultarEvaluaciones',
    label: 'Consultar Evaluaciones Físicas',
    description: 'Evaluaciones físicas agregadas por tipo, categoría y período (sin información clínica personal).',
    category: 'deporte',
    superadminGlobalCapable: false,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { period: { type: 'string' } } },
  },
  {
    name: 'consultarAsistencias',
    label: 'Consultar Asistencias',
    description: 'Registros reales de presentismo QR/planilla por disciplina, categoría, rol y método.',
    category: 'operacion',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: { period: { type: 'string' } } },
  },
  {
    name: 'consultarInstalaciones',
    label: 'Consultar Instalaciones',
    description: 'Espacios deportivos, canchas y sedes registradas.',
    category: 'operacion',
    superadminGlobalCapable: false,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarReservas',
    label: 'Consultar Reservas y Turnos',
    description: 'Turnos y reservas registradas por estado.',
    category: 'operacion',
    superadminGlobalCapable: false,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarResumenFinanciero',
    label: 'Resumen Financiero Agregado',
    description: 'Totales financieros agregados (cuotas vigentes/pendientes, ingresos/gastos) sin datos bancarios sensibles.',
    category: 'finanzas',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarEstadisticas',
    label: 'Estadísticas Globales / Institucionales',
    description: 'Panel de indicadores agregados reales según el alcance del usuario.',
    category: 'analitica',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarModulosHabilitados',
    label: 'Módulos Habilitados',
    description: 'Inventario real de módulos implementados y habilitados por institución o rol.',
    category: 'conocimiento',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'public',
    parameters: { type: 'object', properties: { modulo: { type: 'string' } } },
  },
  {
    name: 'consultarActividadInstitucional',
    label: 'Actividad Institucional',
    description: 'Ranking de actividad real por institución (usuarios, asistencias, chat, publicaciones y registros operativos).',
    category: 'analitica',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'consultarDocumentacionModulo',
    label: 'Documentación Funcional',
    description: 'Explica el funcionamiento real, pasos de uso e indicadores de cualquier módulo implementado en SportPro.',
    category: 'conocimiento',
    superadminGlobalCapable: false,
    readOnly: true,
    dataClassification: 'public',
    parameters: { type: 'object', properties: { query: { type: 'string' } } },
  },
  {
    name: 'cruzarInformacion',
    label: 'Cruce Relacional Multi-Módulo',
    description: 'Relaciona instituciones, usuarios, disciplinas, categorías, equipos, entrenamientos, evaluaciones y módulos habilitados.',
    category: 'cruce',
    superadminGlobalCapable: true,
    readOnly: true,
    dataClassification: 'institutional',
    parameters: {
      type: 'object',
      properties: {
        cruce: { type: 'string' },
      },
    },
  },
];

function norm(v: string): string {
  return (v || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function classifyInstitutionType(inst: ServerInstitutionSummary): string {
  const combined = norm(`${inst.rubro} ${inst.orgProfileTitle || ''} ${inst.plan} ${inst.name}`);
  if (/(gimnasio|gym|smart gym|fitness|boutique|pilates|yoga|crossfit)/.test(combined)) return 'Gimnasio';
  if (/(academia|escuela|formacion|instituto|colegio|universidad)/.test(combined)) return 'Academia / Escuela';
  if (/(federacion|asociacion|liga)/.test(combined)) return 'Federación / Liga';
  if (/(centro de entrenamiento|alto rendimiento|\bcar\b)/.test(combined)) return 'Centro de Entrenamiento';
  if (/(club|futbol|basquet|rugby|hockey|deportiv)/.test(combined)) return 'Club';
  return 'Otra institución';
}

function isCoachRole(role: string): boolean {
  const r = norm(role);
  return /(profesor|entrenador|director tecnico|\bdt\b|preparador fisico|coach)/.test(r);
}

function isAthleteRole(role: string): boolean {
  const r = norm(role);
  return /(atleta|deportista|jugador|alumno|cliente|socio)/.test(r);
}

function isThisMonth(iso?: string): boolean {
  if (!iso) return false;
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  return iso.slice(0, 7) === ym;
}

function currentMonthLabel(): string {
  const now = new Date();
  return now.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
}

function getScopeLabel(caller: AICallerContext): string {
  if (caller.mode === 'global_superadmin' && caller.isSuperadmin) {
    return 'Todas las instituciones (Modo Global Superadmin)';
  }
  return caller.institutionName || caller.institutionId || 'Institución activa';
}

function filterInstitutionsForCaller(
  all: ServerInstitutionSummary[],
  caller: AICallerContext
): ServerInstitutionSummary[] {
  if (caller.mode === 'global_superadmin' && caller.isSuperadmin) return all;
  const allowed = new Set(caller.authorizedInstitutionIds);
  if (caller.institutionId) allowed.add(caller.institutionId);
  return all.filter((i) => allowed.has(i.id));
}

function filterUsersForCaller(
  all: ServerUserSummary[],
  caller: AICallerContext
): ServerUserSummary[] {
  if (caller.mode === 'global_superadmin' && caller.isSuperadmin) return all;
  const allowed = new Set(caller.authorizedInstitutionIds);
  if (caller.institutionId) allowed.add(caller.institutionId);
  return all.filter((u) => allowed.has(u.institutionId));
}

function filterAttendanceForCaller(
  all: ServerAttendanceSummary[],
  caller: AICallerContext
): ServerAttendanceSummary[] {
  if (caller.mode === 'global_superadmin' && caller.isSuperadmin) return all;
  const allowed = new Set(caller.authorizedInstitutionIds);
  if (caller.institutionId) allowed.add(caller.institutionId);
  return all.filter((a) => allowed.has(a.institutionId));
}

function matchCategoryKey(key: string, filter: string): boolean {
  const k = norm(key);
  const f = norm(filter);
  if (!f) return true;
  if (k === f || k.includes(f) || f.includes(k)) return true;
  // Normalize "sub 17" vs "sub-17" vs "sub17"
  const kc = k.replace(/[\s\-_]+/g, '');
  const fc = f.replace(/[\s\-_]+/g, '');
  return kc.includes(fc) || fc.includes(kc);
}

/** Validates caller permission for global cross-institution queries. */
export function enforceToolAuthorization(
  toolName: string,
  caller: AICallerContext,
  requestedInstitutionId?: string
): { allowed: boolean; reason?: string } {
  if (!caller.uid) {
    return { allowed: false, reason: 'Se requiere sesión autenticada para consultar registros de SportPro.' };
  }
  if (
    requestedInstitutionId &&
    !caller.isSuperadmin &&
    !caller.authorizedInstitutionIds.includes(requestedInstitutionId) &&
    requestedInstitutionId !== caller.institutionId
  ) {
    return {
      allowed: false,
      reason: 'No tenés permisos para consultar información privada de otra institución.',
    };
  }
  if (toolName === 'consultarResumenFinanciero' && !caller.isSuperadmin && !caller.isStaff) {
    return {
      allowed: false,
      reason: 'Tu rol actual no tiene permisos para consultar resúmenes financieros institucionales.',
    };
  }
  return { allowed: true };
}

export async function executeAITool(params: {
  toolName: string;
  args?: Record<string, unknown>;
  caller: AICallerContext;
  adapter: ServerDataAccessAdapter;
  snapshot?: InstitutionalContextSnapshot | null;
}): Promise<AIToolExecutionResult> {
  const { toolName, args = {}, caller, adapter } = params;
  const started = Date.now();
  const scopeLabel = getScopeLabel(caller);

  // Strict authorization guard: never accept unauthorized snapshot institution
  const validSnapshot =
    params.snapshot &&
    (caller.isSuperadmin ||
      params.snapshot.institutionId === caller.institutionId ||
      caller.authorizedInstitutionIds.includes(params.snapshot.institutionId))
      ? params.snapshot
      : null;

  const requestedInst = typeof args.institutionId === 'string' ? args.institutionId : undefined;
  const authCheck = enforceToolAuthorization(toolName, caller, requestedInst);
  if (!authCheck.allowed) {
    return {
      toolName,
      ok: false,
      status: 'permission_denied',
      recordCount: 0,
      institutionScope: scopeLabel,
      originModules: ['Seguridad Multi-Institución'],
      originSources: ['Control de Permisos Backend'],
      filtersApplied: [],
      periodLabel: 'Acceso denegado',
      data: {},
      summaryText: authCheck.reason || 'Permiso insuficiente.',
      durationMs: Date.now() - started,
    };
  }

  const allInsts = adapter.getInstitutions();
  const insts = filterInstitutionsForCaller(allInsts, caller);
  const allRegs = adapter.getRegistrations();
  const regs = filterUsersForCaller(allRegs, caller);
  const allAtt = adapter.getAttendance();
  const att = filterAttendanceForCaller(allAtt, caller);
  const activity = adapter.getActivityCounts();
  const kb = getPlatformKnowledge();

  const makeResult = (
    partial: Omit<AIToolExecutionResult, 'toolName' | 'durationMs' | 'institutionScope'>
  ): AIToolExecutionResult => ({
    toolName,
    institutionScope: scopeLabel,
    durationMs: Math.max(1, Date.now() - started),
    ...partial,
  });

  switch (toolName) {
    case 'consultarInstituciones': {
      const tipoFilter = typeof args.tipo === 'string' ? norm(args.tipo) : '';
      const filtered = insts.filter((i) => {
        if (!tipoFilter) return true;
        return norm(classifyInstitutionType(i)).includes(tipoFilter) || norm(i.rubro).includes(tipoFilter);
      });
      const byType: Record<string, number> = {};
      const byPlan: Record<string, number> = {};
      for (const i of insts) {
        const t = classifyInstitutionType(i);
        byType[t] = (byType[t] || 0) + 1;
        byPlan[i.plan] = (byPlan[i.plan] || 0) + 1;
      }
      const thisMonth = filtered.filter((i) => isThisMonth(i.createdAtISO)).length;
      const rows = filtered.map((i) => ({
        id: i.id,
        nombre: i.name,
        codigo: i.code,
        tipo: classifyInstitutionType(i),
        plan: i.plan,
        estado: i.feeStatus,
        sedes: i.branchesCount,
        servicios: i.enabledServices.length,
        usuarios: regs.filter((r) => r.institutionId === i.id).length,
        fechaRegistro: i.createdAtISO ? i.createdAtISO.slice(0, 10) : 'Sin fecha',
      }));
      return makeResult({
        ok: true,
        status: filtered.length > 0 ? 'ok' : 'zero_records',
        recordCount: filtered.length,
        originModules: ['Superadministración', 'Instituciones Registradas'],
        originSources: ['Servidor SportPro (.registration_data/institutions.json)'],
        filtersApplied: tipoFilter ? [`Tipo: ${tipoFilter}`] : ['Sin filtro de tipo'],
        periodLabel: 'Acumulado histórico actual',
        data: { instituciones: rows, byType, byPlan, registradasEsteMes: thisMonth, totalGlobalDisponible: insts.length },
        summaryText:
          filtered.length > 0
            ? `Se encontraron ${filtered.length} institución(es) reales${tipoFilter ? ` del tipo "${tipoFilter}"` : ''}.`
            : `No hay instituciones registradas${tipoFilter ? ` del tipo "${tipoFilter}"` : ''} en el alcance autorizado.`,
      });
    }

    case 'consultarResumenInstitucional': {
      const target =
        insts.find((i) => i.id === caller.institutionId) || insts[0] || null;
      if (!target) {
        return makeResult({
          ok: true,
          status: 'not_found',
          recordCount: 0,
          originModules: ['Instituciones Registradas'],
          originSources: ['Servidor SportPro'],
          filtersApplied: [`ID: ${caller.institutionId || 'ninguno'}`],
          periodLabel: 'Actual',
          data: {},
          summaryText: 'No se encontró la institución solicitada dentro de tu alcance autorizado.',
        });
      }
      const instUsers = regs.filter((u) => u.institutionId === target.id);
      const instAtt = att.filter((a) => a.institutionId === target.id);
      const byRole: Record<string, number> = {};
      for (const u of instUsers) {
        byRole[u.role] = (byRole[u.role] || 0) + 1;
      }
      return makeResult({
        ok: true,
        status: 'ok',
        recordCount: 1,
        originModules: ['Inicio', 'Instituciones', 'Personas y Plantel'],
        originSources: [
          'Servidor SportPro (institutions.json / registrations.json / attendance.json)',
          ...(validSnapshot ? ['Snapshot no-PII de la institución activa'] : []),
        ],
        filtersApplied: [`Institución: ${target.name} (${target.code})`],
        periodLabel: 'Estado actual',
        data: {
          institucion: {
            id: target.id,
            nombre: target.name,
            codigo: target.code,
            tipo: classifyInstitutionType(target),
            rubro: target.rubro,
            plan: target.plan,
            estado: target.feeStatus,
            moneda: target.currency,
            sedes: target.branchesCount,
            serviciosHabilitados: target.enabledServices,
            proteccionMenores: Boolean(target.minorGuardianRequired),
            privacidadClinica: Boolean(target.clinicalPrivacyEnabled),
            fechaRegistro: target.createdAtISO?.slice(0, 10) || 'Sin fecha',
          },
          usuariosRegistrados: instUsers.length,
          usuariosAprobados: instUsers.filter((u) => u.status === 'Aprobado').length,
          usuariosPendientes: instUsers.filter((u) => u.status === 'Pendiente').length,
          asistenciasQr: instAtt.length,
          usuariosPorRol: byRole,
          snapshotResumen: validSnapshot
            ? {
                disciplinas: validSnapshot.disciplines.length,
                categorias: validSnapshot.categories.length,
                equipos: validSnapshot.teams.length,
                deportistasPadron: validSnapshot.personsSummary.athletes,
                entrenamientos: validSnapshot.trainingsSummary.totalWorkouts,
                evaluaciones: validSnapshot.evaluationsSummary.totalEvaluations,
                alertasAbiertas: validSnapshot.alertsSummary.open,
              }
            : null,
        },
        summaryText: `${target.name} (${target.code}) · Plan ${target.plan} · ${target.feeStatus} · ${instUsers.length} usuario(s) registrados en servidor.`,
      });
    }

    case 'consultarUsuarios': {
      const periodFilter = typeof args.period === 'string' ? norm(args.period) : '';
      const filteredRegs = periodFilter.includes('mes')
        ? regs.filter((r) => isThisMonth(r.createdAtISO))
        : regs;
      const byStatus: Record<string, number> = { Aprobado: 0, Pendiente: 0, Rechazado: 0 };
      const byInstitution: Record<string, number> = {};
      const byRole: Record<string, number> = {};
      for (const r of filteredRegs) {
        byStatus[r.status] = (byStatus[r.status] || 0) + 1;
        const instLabel = r.institutionName || r.institutionId;
        byInstitution[instLabel] = (byInstitution[instLabel] || 0) + 1;
        byRole[r.role] = (byRole[r.role] || 0) + 1;
      }
      const thisMonthCount = regs.filter((r) => isThisMonth(r.createdAtISO)).length;
      const personsExtra =
        validSnapshot && caller.mode !== 'global_superadmin' ? validSnapshot.personsSummary.total : 0;

      return makeResult({
        ok: true,
        status: filteredRegs.length > 0 || personsExtra > 0 ? 'ok' : 'zero_records',
        recordCount: filteredRegs.length,
        originModules: ['Superadministración', 'Usuarios de Plataforma', 'Personas y Plantel'],
        originSources: [
          'Servidor SportPro (registrations.json — sin contraseñas, DNI ni contactos)',
          ...(validSnapshot && personsExtra > 0 ? ['Padrón institucional (agregado no-PII)'] : []),
        ],
        filtersApplied: periodFilter.includes('mes') ? [`Período: ${currentMonthLabel()}`] : ['Todos los períodos'],
        periodLabel: periodFilter.includes('mes') ? currentMonthLabel() : 'Acumulado histórico actual',
        data: {
          totalCuentasServidor: filteredRegs.length,
          activosAprobados: byStatus.Aprobado,
          pendientes: byStatus.Pendiente,
          rechazados: byStatus.Rechazado,
          registradosEsteMes: thisMonthCount,
          porEstado: byStatus,
          porInstitucion: byInstitution,
          porRol: byRole,
          totalPadronPersonasSnapshot: personsExtra,
        },
        privacyNotice: 'No se exponen contraseñas, tokens, DNI, correos ni teléfonos personales.',
        summaryText: `Se registran ${filteredRegs.length} cuenta(s) en el servidor (${byStatus.Aprobado} aprobadas, ${byStatus.Pendiente} pendientes)${personsExtra > 0 ? ` y ${personsExtra} legajos en el padrón institucional` : ''}.`,
      });
    }

    case 'contarUsuariosPorRol': {
      const counts: Record<string, number> = {};
      for (const r of regs) {
        counts[r.role] = (counts[r.role] || 0) + 1;
      }
      // Include non-overlapping profile counts from institution snapshot if available
      const snapshotRoles: Record<string, number> = {};
      if (validSnapshot && caller.mode !== 'global_superadmin') {
        for (const [k, v] of Object.entries(validSnapshot.personsSummary.byProfileKind)) {
          snapshotRoles[k] = v;
        }
      }
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      return makeResult({
        ok: true,
        status: total > 0 || Object.keys(snapshotRoles).length > 0 ? 'ok' : 'zero_records',
        recordCount: total,
        originModules: ['Personas y Plantel', 'Roles y Permisos (RBAC)'],
        originSources: [
          'Servidor SportPro (registrations.json)',
          ...(Object.keys(snapshotRoles).length > 0 ? ['Padrón institucional (resumen por tipo de perfil)'] : []),
        ],
        filtersApplied: ['Agrupación: Rol'],
        periodLabel: 'Actual',
        data: {
          cuentasPorRol: counts,
          padronPorPerfil: snapshotRoles,
          rolesCatalogoTotal: kb.totalRoleProfiles,
        },
        summaryText:
          total > 0
            ? `Distribución real de ${total} cuenta(s) en ${Object.keys(counts).length} rol(es) registrados.`
            : 'No se encontraron cuentas de usuario en el alcance autorizado.',
      });
    }

    case 'consultarDisciplinas': {
      const rows: Array<{ institucion: string; disciplina: string; categorias: number; estado: string }> = [];
      const discInstCount: Record<string, number> = {};

      for (const inst of insts) {
        const services = inst.enabledServices || [];
        for (const s of services) {
          discInstCount[s] = (discInstCount[s] || 0) + 1;
          if (caller.mode === 'global_superadmin' || inst.id === caller.institutionId) {
            rows.push({
              institucion: inst.name,
              disciplina: s,
              categorias: 0,
              estado: 'Activa (Institución)',
            });
          }
        }
      }

      if (validSnapshot) {
        for (const d of validSnapshot.disciplines) {
          const existing = rows.find(
            (r) => r.institucion === (caller.institutionName || r.institucion) && norm(r.disciplina) === norm(d.name)
          );
          if (existing) {
            existing.categorias = d.categoryCount;
            existing.estado = d.status || 'Activa';
          } else {
            rows.push({
              institucion: caller.institutionName,
              disciplina: d.name,
              categorias: d.categoryCount,
              estado: d.status || 'Activa',
            });
          }
          if (!discInstCount[d.name]) discInstCount[d.name] = 1;
        }
      }

      return makeResult({
        ok: true,
        status: rows.length > 0 ? 'ok' : 'zero_records',
        recordCount: rows.length,
        originModules: ['Disciplinas y Categorías', 'Instituciones'],
        originSources: [
          'Servidor SportPro (institutions.json → enabledServices)',
          ...(validSnapshot?.disciplines.length ? ['Módulo Disciplinas y Categorías'] : []),
        ],
        filtersApplied: [],
        periodLabel: 'Actual',
        data: { disciplinas: rows, institucionesPorDisciplina: discInstCount },
        summaryText:
          rows.length > 0
            ? `Se detectaron ${rows.length} disciplina(s)/servicio(s) activos.`
            : 'No hay disciplinas cargadas en el alcance consultado.',
      });
    }

    case 'consultarCategorias': {
      const catFilter = typeof args.categoria === 'string' ? args.categoria.trim() : '';
      const cats = validSnapshot?.categories || [];
      const filtered = catFilter
        ? cats.filter((c) => matchCategoryKey(c.name, catFilter) || matchCategoryKey(c.disciplineName, catFilter))
        : cats;
      const athletesByCat = validSnapshot?.personsSummary.byCategory || {};
      const rows = filtered.map((c) => ({
        categoria: c.name,
        disciplina: c.disciplineName,
        estado: c.archiveStatus === 'archived' ? 'Archivada' : 'Activa',
        grupos: c.groupsCount,
        deportistas: c.athleteCount ?? athletesByCat[c.name] ?? 0,
        entrenadores: c.coachCount ?? 0,
      }));
      return makeResult({
        ok: true,
        status: rows.length > 0 ? 'ok' : 'zero_records',
        recordCount: rows.length,
        originModules: ['Disciplinas y Categorías'],
        originSources: [
          validSnapshot?.sourceFlags.firestoreCategories || validSnapshot?.sourceFlags.localCategories
            ? 'Módulo Disciplinas y Categorías (sincronizado)'
            : 'Snapshot institucional',
        ],
        filtersApplied: catFilter ? [`Categoría: ${catFilter}`] : ['Todas las categorías'],
        periodLabel: 'Actual',
        data: { categorias: rows },
        dataGaps: !validSnapshot
          ? ['El snapshot de categorías de la institución no fue enviado en esta sesión.']
          : undefined,
        summaryText:
          rows.length > 0
            ? `Se encontraron ${rows.length} categoría(s) reales${catFilter ? ` coincidiendo con "${catFilter}"` : ''}.`
            : `No hay categorías registradas${catFilter ? ` que coincidan con "${catFilter}"` : ''} en la institución actual.`,
      });
    }

    case 'consultarEquipos': {
      const discFilter = typeof args.disciplina === 'string' ? norm(args.disciplina) : '';
      const rawTeams = validSnapshot?.teams || [];
      const teams = discFilter
        ? rawTeams.filter((t) => norm(t.disciplineName).includes(discFilter) || norm(t.categoryName).includes(discFilter))
        : rawTeams;
      const byDiscipline: Record<string, number> = {};
      for (const t of teams) {
        const key = t.disciplineName || 'Sin disciplina';
        byDiscipline[key] = (byDiscipline[key] || 0) + 1;
      }
      return makeResult({
        ok: true,
        status: teams.length > 0 ? 'ok' : 'zero_records',
        recordCount: teams.length,
        originModules: ['Disciplinas y Categorías', 'Equipos / Planteles'],
        originSources: ['Módulo Disciplinas y Categorías (snapshot institucional)'],
        filtersApplied: discFilter ? [`Disciplina: ${discFilter}`] : [],
        periodLabel: 'Actual',
        data: { equipos: teams, porDisciplina: byDiscipline },
        summaryText:
          teams.length > 0
            ? `Se encontraron ${teams.length} equipo(s)/grupo(s) distribuidos en ${Object.keys(byDiscipline).length} disciplina(s).`
            : 'No se encontraron equipos o grupos vinculados registrados en este momento.',
      });
    }

    case 'consultarDeportistas': {
      const catFilter = typeof args.categoria === 'string' ? args.categoria.trim() : '';
      const serverAthletes = regs.filter((r) => isAthleteRole(r.role));
      const snapTotal = validSnapshot?.personsSummary.athletes || 0;
      const byCategory: Record<string, number> = {};
      const byDiscipline: Record<string, number> = {};

      if (validSnapshot) {
        for (const [k, v] of Object.entries(validSnapshot.personsSummary.byCategory)) {
          if (!catFilter || matchCategoryKey(k, catFilter)) {
            byCategory[k] = v;
          }
        }
        for (const [k, v] of Object.entries(validSnapshot.personsSummary.byDiscipline)) {
          byDiscipline[k] = v;
        }
      }

      // Also include server registrations disciplines if no snapshot category data
      if (Object.keys(byDiscipline).length === 0) {
        for (const a of serverAthletes) {
          for (const d of a.disciplines || []) {
            byDiscipline[d] = (byDiscipline[d] || 0) + 1;
          }
        }
      }

      const categoryMatchedTotal = catFilter
        ? Object.values(byCategory).reduce((acc, n) => acc + n, 0)
        : Math.max(snapTotal, serverAthletes.length);

      const dataGaps: string[] = [];
      if (snapTotal === 0 && serverAthletes.length === 0) {
        dataGaps.push('Todavía no hay deportistas registrados en el padrón ni cuentas de tipo Atleta/Deportista.');
      } else if (snapTotal === 0 && serverAthletes.length > 0 && catFilter) {
        dataGaps.push('Las cuentas del servidor no tienen categoría asignada aún; cargá deportistas en Personas / Categorías para ver el desglose.');
      }

      return makeResult({
        ok: true,
        status: categoryMatchedTotal > 0 ? 'ok' : 'zero_records',
        recordCount: categoryMatchedTotal,
        originModules: ['Personas y Plantel', 'Disciplinas y Categorías'],
        originSources: [
          'Servidor SportPro (registrations.json)',
          ...(validSnapshot ? ['Padrón Central de Personas (agregado anonimizado)'] : []),
        ],
        filtersApplied: catFilter ? [`Categoría: ${catFilter}`] : ['Todas las categorías'],
        periodLabel: 'Actual',
        data: {
          totalDeportistas: categoryMatchedTotal,
          enPadronInstitucional: snapTotal,
          cuentasDeportistaServidor: serverAthletes.length,
          porCategoria: byCategory,
          porDisciplina: byDiscipline,
          porEstado: validSnapshot?.personsSummary.byStatus || {},
          menoresRegistradosAgregado: validSnapshot?.personsSummary.minorsCount || 0,
        },
        privacyNotice: 'Conteos agregados y anonimizados; no se exponen datos personales ni identificables de menores.',
        dataGaps: dataGaps.length > 0 ? dataGaps : undefined,
        summaryText:
          categoryMatchedTotal > 0
            ? `Se registran ${categoryMatchedTotal} deportista(s)${catFilter ? ` en "${catFilter}"` : ''}.`
            : `No hay deportistas registrados${catFilter ? ` en "${catFilter}"` : ''} en el alcance autorizado (0 registros).`,
      });
    }

    case 'consultarEntrenadores': {
      const serverCoaches = regs.filter((r) => isCoachRole(r.role));
      const snapCoaches = validSnapshot?.personsSummary.coaches || 0;
      const byRole: Record<string, number> = {};
      const byInstitution: Record<string, number> = {};
      for (const c of serverCoaches) {
        byRole[c.role] = (byRole[c.role] || 0) + 1;
        byInstitution[c.institutionName || c.institutionId] =
          (byInstitution[c.institutionName || c.institutionId] || 0) + 1;
      }
      const total = Math.max(serverCoaches.length, snapCoaches);
      const professorsCount = serverCoaches.filter((c) => norm(c.role).includes('profesor')).length;

      return makeResult({
        ok: true,
        status: total > 0 ? 'ok' : 'zero_records',
        recordCount: total,
        originModules: ['Personas y Plantel', 'Recursos Humanos'],
        originSources: [
          'Servidor SportPro (registrations.json)',
          ...(validSnapshot ? ['Padrón Central de Personas (resumen Cuerpo Técnico)'] : []),
        ],
        filtersApplied: ['Roles: Entrenador, Profesor, DT, Preparador Físico'],
        periodLabel: 'Actual',
        data: {
          totalEntrenadoresYStaffTecnico: total,
          cuentasServidor: serverCoaches.length,
          enPadronInstitucional: snapCoaches,
          profesoresEnServidor: professorsCount,
          porRol: byRole,
          porInstitucion: byInstitution,
        },
        summaryText:
          total > 0
            ? `Se registran ${total} entrenador(es)/profesores/cuerpo técnico en el alcance autorizado.`
            : '0 entrenadores o profesores registrados en el alcance autorizado actualmente.',
      });
    }

    case 'consultarEntrenamientos': {
      const t = validSnapshot?.trainingsSummary;
      const catFilter = typeof args.categoria === 'string' ? args.categoria.trim() : '';
      const total = t ? t.totalWorkouts + t.totalPlans : 0;
      const byCategory: Record<string, number> = {};
      if (t) {
        for (const [k, v] of Object.entries(t.byCategory)) {
          if (!catFilter || matchCategoryKey(k, catFilter)) byCategory[k] = v;
        }
      }
      return makeResult({
        ok: true,
        status: total > 0 ? 'ok' : 'zero_records',
        recordCount: total,
        originModules: ['Entrenamientos', 'Planificaciones y Periodización', 'Biblioteca de Ejercicios', 'Pizarra Táctica PRO'],
        originSources: ['Snapshot institucional (dailyWorkouts, planning_records, ejercicios, pizarras)'],
        filtersApplied: catFilter ? [`Categoría: ${catFilter}`] : [],
        periodLabel: 'Actual / Este mes',
        data: {
          sesionesEntrenamiento: t?.totalWorkouts || 0,
          planificaciones: t?.totalPlans || 0,
          ejerciciosBiblioteca: t?.totalExercises || 0,
          pizarrasTacticas: t?.totalTacticalBoards || 0,
          entrenamientosEsteMes: t?.thisMonthCount || 0,
          porCategoria: byCategory,
          porEquipo: t?.byTeam || {},
          porEstado: t?.byStatus || {},
        },
        dataGaps: !validSnapshot
          ? ['No se recibió snapshot de entrenamientos de la institución en esta consulta.']
          : total === 0
          ? ['Todavía no hay entrenamientos ni planificaciones guardadas en esta institución.']
          : undefined,
        summaryText:
          total > 0
            ? `${t?.totalWorkouts || 0} entrenamiento(s), ${t?.totalPlans || 0} planificación(es), ${t?.totalExercises || 0} ejercicio(s) y ${t?.totalTacticalBoards || 0} pizarra(s).`
            : '0 entrenamientos y planificaciones registrados en la institución activa.',
      });
    }

    case 'consultarEvaluaciones': {
      const ev = validSnapshot?.evaluationsSummary;
      const total = ev?.totalEvaluations || 0;
      return makeResult({
        ok: true,
        status: total > 0 ? 'ok' : 'zero_records',
        recordCount: total,
        originModules: ['Evaluaciones Físicas PRO', 'Rendimiento'],
        originSources: ['Módulo Evaluaciones Físicas (agregado no clínico)'],
        filtersApplied: [],
        periodLabel: currentMonthLabel(),
        data: {
          totalEvaluaciones: total,
          evaluacionesEsteMes: ev?.evaluatedThisMonth || 0,
          deportistasEvaluadosUnicos: ev?.evaluatedAthletesCount || 0,
          porTipo: ev?.byType || {},
          porCategoria: ev?.byCategory || {},
          porMes: ev?.byMonth || {},
        },
        privacyNotice: 'Solo métricas agregadas de test físicos; ningún dato clínico o médico personal se expone.',
        dataGaps:
          total === 0
            ? ['Aún no se registraron evaluaciones físicas en esta institución.']
            : undefined,
        summaryText:
          total > 0
            ? `${total} evaluación(es) física(s) registrada(s), ${ev?.evaluatedThisMonth || 0} este mes.`
            : '0 evaluaciones físicas registradas en la institución activa.',
      });
    }

    case 'consultarAsistencias': {
      const periodFilter = typeof args.period === 'string' ? norm(args.period) : '';
      const filtered = periodFilter.includes('mes')
        ? att.filter((a) => isThisMonth(a.dateISO))
        : att;
      const byDiscipline: Record<string, number> = {};
      const byCategory: Record<string, number> = {};
      const byMethod: Record<string, number> = {};
      const byMark: Record<string, number> = { P: 0, T: 0 };
      for (const a of filtered) {
        byDiscipline[a.discipline || 'General'] = (byDiscipline[a.discipline || 'General'] || 0) + 1;
        byCategory[a.categoryName || 'Sin categoría'] = (byCategory[a.categoryName || 'Sin categoría'] || 0) + 1;
        byMethod[a.method || 'QR'] = (byMethod[a.method || 'QR'] || 0) + 1;
        byMark[a.mark] = (byMark[a.mark] || 0) + 1;
      }
      return makeResult({
        ok: true,
        status: filtered.length > 0 ? 'ok' : 'zero_records',
        recordCount: filtered.length,
        originModules: ['Operación Diaria', 'Asistencia'],
        originSources: ['Servidor SportPro (.registration_data/attendance.json)'],
        filtersApplied: periodFilter.includes('mes') ? [`Período: ${currentMonthLabel()}`] : ['Todos los períodos'],
        periodLabel: periodFilter.includes('mes') ? currentMonthLabel() : 'Histórico registrado',
        data: {
          totalRegistros: filtered.length,
          presentes: byMark.P,
          tardanzas: byMark.T,
          porDisciplina: byDiscipline,
          porCategoria: byCategory,
          porMetodo: byMethod,
        },
        summaryText:
          filtered.length > 0
            ? `${filtered.length} registro(s) reales de asistencia (${byMark.P} presentes, ${byMark.T} tardanzas).`
            : '0 registros de asistencia QR cargados todavía en el alcance autorizado.',
      });
    }

    case 'consultarInstalaciones': {
      const f = validSnapshot?.facilitiesSummary;
      const total = f?.totalSpaces || 0;
      return makeResult({
        ok: true,
        status: total > 0 ? 'ok' : 'zero_records',
        recordCount: total,
        originModules: ['Instalaciones y Espacios', 'Gimnasio'],
        originSources: ['Snapshot institucional (módulo Instalaciones)'],
        filtersApplied: [],
        periodLabel: 'Actual',
        data: { totalEspacios: total, porTipo: f?.spacesByType || {} },
        dataGaps: total === 0 ? ['No se registraron espacios o canchas cargados en el snapshot actual.'] : undefined,
        summaryText:
          total > 0
            ? `${total} espacio(s)/instalación(es) registrada(s).`
            : '0 espacios deportivos cargados en el snapshot de la institución.',
      });
    }

    case 'consultarReservas': {
      const f = validSnapshot?.facilitiesSummary;
      const total = f?.totalBookings || 0;
      return makeResult({
        ok: true,
        status: total > 0 ? 'ok' : 'zero_records',
        recordCount: total,
        originModules: ['Operación Diaria', 'Turnos y Reservas'],
        originSources: ['Snapshot institucional (módulo Turnos y Reservas)'],
        filtersApplied: [],
        periodLabel: 'Actual',
        data: { totalReservas: total, activas: f?.activeBookings || 0, porEstado: f?.bookingsByStatus || {} },
        dataGaps: total === 0 ? ['No se registraron turnos o reservas cargados en el snapshot actual.'] : undefined,
        summaryText:
          total > 0
            ? `${total} reserva(s)/turno(s) registrados (${f?.activeBookings || 0} activos).`
            : '0 reservas registradas en el snapshot actual.',
      });
    }

    case 'consultarResumenFinanciero': {
      const fin = validSnapshot?.financeSummary;
      const activeInstFees = insts.reduce((acc, i) => {
        acc[i.feeStatus] = (acc[i.feeStatus] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      const totalRecords = (fin?.totalEntries || 0) + (caller.mode === 'global_superadmin' ? insts.length : 0);
      return makeResult({
        ok: true,
        status: totalRecords > 0 ? 'ok' : 'zero_records',
        recordCount: totalRecords,
        originModules: ['Administración y Finanzas', 'Suscripciones'],
        originSources: [
          'Servidor SportPro (estado de suscripción de instituciones)',
          ...(fin?.hasRealFinancialData ? ['Módulo Finanzas (agregado sin datos bancarios)'] : []),
        ],
        filtersApplied: [],
        periodLabel: 'Actual',
        data: {
          moneda: fin?.currency || 'ARS$',
          movimientos: fin?.totalEntries || 0,
          ingresosArs: fin?.incomeTotalArs || 0,
          egresosArs: fin?.expenseTotalArs || 0,
          cuotasAlDia: fin?.paidFeesCount || 0,
          cuotasPendientes: fin?.pendingFeesCount || 0,
          estadoSuscripcionesInstituciones: activeInstFees,
          tieneMovimientosDetallados: Boolean(fin?.hasRealFinancialData),
        },
        privacyNotice: 'Solo resúmenes agregados; no se exponen CBU, CVU, tarjetas ni comprobantes privados.',
        dataGaps: !fin?.hasRealFinancialData
          ? ['No hay movimientos financieros detallados sincronizados todavía en el módulo de Finanzas de la institución.']
          : undefined,
        summaryText: fin?.hasRealFinancialData
          ? `Resumen financiero agregado: ${fin.totalEntries} movimientos, ingresos ${fin.currency} ${fin.incomeTotalArs.toLocaleString('es-AR')}, egresos ${fin.currency} ${fin.expenseTotalArs.toLocaleString('es-AR')}.`
          : `Estado de suscripciones institucionales: ${JSON.stringify(activeInstFees)}. Sin movimientos detallados de caja cargados.`,
      });
    }

    case 'consultarEstadisticas': {
      const instsByType: Record<string, number> = {};
      for (const i of insts) {
        const t = classifyInstitutionType(i);
        instsByType[t] = (instsByType[t] || 0) + 1;
      }
      const usersByRole: Record<string, number> = {};
      for (const u of regs) {
        usersByRole[u.role] = (usersByRole[u.role] || 0) + 1;
      }
      const totalModItems = validSnapshot
        ? Object.values(validSnapshot.moduleItemsByModule).reduce((a, b) => a + b, 0)
        : 0;
      return makeResult({
        ok: true,
        status: 'ok',
        recordCount: insts.length + regs.length + att.length,
        originModules: ['Analítica e Informes', 'Dashboard', 'Superadministración'],
        originSources: [
          'Servidor SportPro (institutions.json / registrations.json / attendance.json)',
          ...(validSnapshot ? ['Snapshot institucional no-PII'] : []),
        ],
        filtersApplied: [],
        periodLabel: 'Actual',
        data: {
          instituciones: insts.length,
          institucionesPorTipo: instsByType,
          usuariosServidor: regs.length,
          usuariosPorRol: usersByRole,
          asistenciasQr: att.length,
          registrosOperativosSnapshot: totalModItems,
          areasPlataforma: kb.totalAreas,
          modulosPlataforma: kb.totalModules,
          funcionesCatalogadas: kb.totalFunctions,
        },
        summaryText: `${insts.length} institución(es), ${regs.length} cuenta(s) en servidor, ${att.length} asistencia(s) QR y ${kb.totalModules} módulos implementados en SportPro.`,
      });
    }

    case 'consultarModulosHabilitados': {
      const modQuery = typeof args.modulo === 'string' ? norm(args.modulo) : '';
      const matched = modQuery ? searchPlatformModules(modQuery, 6) : kb.modules;
      const enabledByInst: Record<string, boolean> = {};
      for (const i of insts) {
        const hasOverride = validSnapshot?.enabledModulesOverride && i.id === caller.institutionId;
        enabledByInst[i.name] = hasOverride
          ? true
          : !modQuery || matched.length > 0;
      }
      return makeResult({
        ok: true,
        status: matched.length > 0 ? 'ok' : 'not_found',
        recordCount: matched.length,
        originModules: ['Configuración y Sistema', 'Módulos del Sistema'],
        originSources: ['Catálogo real de SportPro (SYSTEM_MODULES / SYSTEM_AREAS)'],
        filtersApplied: modQuery ? [`Búsqueda módulo: ${modQuery}`] : ['Inventario completo'],
        periodLabel: 'Actual',
        data: {
          totalAreas: kb.totalAreas,
          totalModulos: kb.totalModules,
          totalFunciones: kb.totalFunctions,
          modulosCoincidentes: matched.slice(0, 15).map((m) => ({
            id: m.id,
            titulo: m.title,
            area: m.areaName,
            funciones: m.functionsCount,
            rolesPermitidos: m.allowedRoles.length,
            implementado: m.implemented,
          })),
          habilitacionPorInstitucion: enabledByInst,
          notaTransparencia:
            'El inventario refleja los módulos realmente implementados en el código de SportPro. La habilitación individual por sede depende de la matriz RBAC y del Centro de Control Ultra.',
        },
        summaryText: modQuery
          ? matched.length > 0
            ? `Se encontraron ${matched.length} módulo(s) real(es) coincidiendo con "${modQuery}" (implementados en SportPro).`
            : `No se encontró un módulo implementado que coincida con "${modQuery}".`
          : `SportPro implementa ${kb.totalAreas} áreas, ${kb.totalModules} módulos reales y ${kb.totalFunctions.toLocaleString('es-AR')} funciones internas.`,
      });
    }

    case 'consultarActividadInstitucional': {
      const ranking = insts
        .map((i) => {
          const usersCount = regs.filter((u) => u.institutionId === i.id).length;
          const attCount = att.filter((a) => a.institutionId === i.id).length;
          const chatCount = activity.chatMessagesByInst[i.id] || 0;
          const feedCount = activity.feedPostsByInst[i.id] || 0;
          const snapItems =
            validSnapshot && i.id === validSnapshot.institutionId
              ? Object.values(validSnapshot.moduleItemsByModule).reduce((a, b) => a + b, 0)
              : 0;
          const score = usersCount * 3 + attCount * 2 + chatCount + feedCount * 2 + snapItems;
          return {
            institucion: i.name,
            codigo: i.code,
            usuarios: usersCount,
            asistencias: attCount,
            mensajesChat: chatCount,
            publicaciones: feedCount,
            registrosModulos: snapItems,
            puntajeActividad: score,
          };
        })
        .sort((a, b) => b.puntajeActividad - a.puntajeActividad);

      return makeResult({
        ok: true,
        status: ranking.length > 0 ? 'ok' : 'zero_records',
        recordCount: ranking.length,
        originModules: ['Analítica e Informes', 'Comunidad', 'Asistencia', 'Superadministración'],
        originSources: ['Servidor SportPro (registrations, attendance, chat, feed)'],
        filtersApplied: [],
        periodLabel: 'Actividad acumulada',
        data: { ranking },
        summaryText:
          ranking.length > 0
            ? `Institución con mayor actividad registrada: ${ranking[0].institucion} (índice ${ranking[0].puntajeActividad}).`
            : 'No hay actividad institucional registrada todavía.',
      });
    }

    case 'consultarDocumentacionModulo': {
      const q = typeof args.query === 'string' ? args.query : '';
      const matches = searchPlatformModules(q, 4);
      if (matches.length === 0) {
        return makeResult({
          ok: true,
          status: 'ok',
          recordCount: 1,
          originModules: ['Centro de Información y Ayuda'],
          originSources: ['Catálogo real de SportPro'],
          filtersApplied: q ? [`Consulta: ${q}`] : [],
          periodLabel: 'Vigente',
          data: { overview: describeSportProOverview(), matches: [] },
          summaryText: describeSportProOverview(),
        });
      }
      return makeResult({
        ok: true,
        status: 'ok',
        recordCount: matches.length,
        originModules: ['Centro de Información y Ayuda', ...matches.map((m) => m.title)],
        originSources: ['Documentación funcional sincronizada con el catálogo real de SportPro'],
        filtersApplied: [`Consulta: ${q}`],
        periodLabel: 'Vigente',
        data: {
          matches: matches.map((m) => ({
            id: m.id,
            title: m.title,
            areaName: m.areaName,
            description: m.description,
            functionsCount: m.functionsCount,
            howToSteps: m.howToSteps,
            keyIndicators: m.keyIndicators,
            implemented: m.implemented,
            canNavigate: !caller.allowedModuleIds || caller.allowedModuleIds.includes(m.id) || caller.isSuperadmin,
          })),
        },
        summaryText: `Guía funcional real para "${matches[0].title}" (${matches[0].areaName}).`,
      });
    }

    case 'cruzarInformacion': {
      const cruce = typeof args.cruce === 'string' ? args.cruce : 'general';
      const byInstUsers = insts.map((i) => ({
        institucion: i.name,
        codigo: i.code,
        tipo: classifyInstitutionType(i),
        usuarios: regs.filter((r) => r.institutionId === i.id).length,
        aprobados: regs.filter((r) => r.institutionId === i.id && r.status === 'Aprobado').length,
        pendientes: regs.filter((r) => r.institutionId === i.id && r.status === 'Pendiente').length,
        asistencias: att.filter((a) => a.institutionId === i.id).length,
        disciplinas: i.enabledServices.length,
      }));

      const playersByCategoryCross = validSnapshot
        ? Object.entries(validSnapshot.personsSummary.byCategory).map(([cat, deportistas]) => ({
            categoria: cat,
            deportistas,
            entrenamientos: validSnapshot.trainingsSummary.byCategory[cat] || 0,
            evaluaciones: validSnapshot.evaluationsSummary.byCategory[cat] || 0,
          }))
        : [];

      const teamsCross = validSnapshot
        ? validSnapshot.teams.map((t) => ({
            equipo: t.name,
            disciplina: t.disciplineName,
            categoria: t.categoryName,
            miembros: t.membersCount,
            entrenamientos: t.trainingsCount ?? validSnapshot.trainingsSummary.byTeam[t.name] ?? 0,
          }))
        : [];

      const totalCrossRows = byInstUsers.length + playersByCategoryCross.length + teamsCross.length;

      return makeResult({
        ok: true,
        status: totalCrossRows > 0 ? 'ok' : 'zero_records',
        recordCount: totalCrossRows,
        originModules: [
          'Instituciones',
          'Personas y Plantel',
          'Disciplinas y Categorías',
          'Entrenamientos',
          'Evaluaciones',
        ],
        originSources: [
          'Servidor SportPro (institutions, registrations, attendance)',
          ...(validSnapshot ? ['Snapshot relacional institucional'] : []),
        ],
        filtersApplied: [`Cruce: ${cruce}`],
        periodLabel: currentMonthLabel(),
        data: {
          institucionesUsuarios: byInstUsers,
          categoriasDeportistasEntrenamientos: playersByCategoryCross,
          equiposDisciplinaEntrenamientos: teamsCross,
          modulosVideoAnalisisImplementado: kb.modulesById.has('videolab'),
          institucionesConAccesoVideoAnalisis: insts.map((i) => ({
            institucion: i.name,
            plan: i.plan,
            moduloImplementado: kb.modulesById.has('videolab'),
          })),
        },
        summaryText: `Cruce relacional completado sobre ${insts.length} institución(es), ${playersByCategoryCross.length} categoría(s) y ${teamsCross.length} equipo(s).`,
      });
    }

    default:
      return makeResult({
        ok: false,
        status: 'not_found',
        recordCount: 0,
        originModules: ['Orquestador AI Central'],
        originSources: ['Registro de herramientas'],
        filtersApplied: [toolName],
        periodLabel: 'N/A',
        data: {},
        summaryText: `La herramienta solicitada "${toolName}" no existe en el registro autorizado.`,
      });
  }
}
