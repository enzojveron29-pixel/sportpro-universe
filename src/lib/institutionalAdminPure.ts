import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import type {
  AdminGroupKey,
  AdminModuleKey,
  AdvancedToolKey,
  DigitalTwinBranchNode,
  Expediente360Result,
  InstitutionalAIResponse,
  InstitutionalAdminBundle,
  InstitutionalDecisionItem,
  InstitutionalIdentityConfig,
  OrgTreeNode,
  SemaforoDimension,
} from '../types/institutionalAdmin';
import type { AuditLogEntry, Institution, InstitutionBranch, ModuleItem } from '../types/sportpro';
import type { CentralPersonRecord, JoinRequestRecord, PersonPrivateDossier } from './personasFirestore';
import type { FinanzasStoreState } from './finanzasUtils';
import type { HRStoreState } from './hrUtils';
import type { InstalacionesStoreState } from './instalacionesUtils';
import type { CategoryDivisionRecord, DisciplineRecord } from './categoriesUtils';

export interface AdminGroupMeta {
  key: AdminGroupKey;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  accentHex: string;
}

export interface AdminModuleMeta {
  key: AdminModuleKey;
  number: number;
  groupKey: AdminGroupKey;
  title: string;
  shortTitle: string;
  description: string;
  legacyModuleIds: string[];
}

export interface AdvancedToolMeta {
  key: AdvancedToolKey;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
}

export const ADMIN_GROUPS: AdminGroupMeta[] = [
  {
    key: 'gobierno',
    code: 'A',
    title: 'Gobierno Institucional',
    shortTitle: 'Gobierno',
    description: 'Identidad, sedes, autoridades, comisiones, actas, reglamentos y ciclos/temporadas.',
    accentHex: '#C83246',
  },
  {
    key: 'personas',
    code: 'B',
    title: 'Gestión de Personas',
    shortTitle: 'Personas',
    description: 'Socios/miembros, roles y matriz de permisos, recursos humanos y disciplinas/categorías.',
    accentHex: '#3B7DDD',
  },
  {
    key: 'economica',
    code: 'C',
    title: 'Gestión Económica',
    shortTitle: 'Economía',
    description: 'Tesorería, cajas, cuentas bancarias, cuotas, becas, presupuestos, compras y proveedores.',
    accentHex: '#10B981',
  },
  {
    key: 'operaciones',
    code: 'D',
    title: 'Operaciones Institucionales',
    shortTitle: 'Operaciones',
    description: 'Instalaciones y patrimonio, documentación, inscripciones/admisiones y asistencia.',
    accentHex: '#F59E0B',
  },
  {
    key: 'relaciones',
    code: 'E',
    title: 'Relaciones y Comunicación',
    shortTitle: 'Relaciones',
    description: 'Comunicación institucional, convenios/alianzas y atención al miembro.',
    accentHex: '#8B5CF6',
  },
  {
    key: 'control',
    code: 'F',
    title: 'Control e Inteligencia',
    shortTitle: 'Control',
    description: 'Seguridad, auditoría, backups, indicadores de supervisión, ajustes y automatizaciones.',
    accentHex: '#06B6D4',
  },
];

export const ADMIN_MODULES: AdminModuleMeta[] = [
  {
    key: 'm01_identidad',
    number: 1,
    groupKey: 'gobierno',
    title: 'Identidad y Configuración Institucional',
    shortTitle: 'Identidad & Sedes',
    description: 'Perfil legal y fiscal, escudo, colores, historia, misión/visión, sedes, horarios y contactos.',
    legacyModuleIds: ['personalizacion', 'configuracion'],
  },
  {
    key: 'm02_autoridades',
    number: 2,
    groupKey: 'gobierno',
    title: 'Autoridades y Directivos',
    shortTitle: 'Autoridades',
    description: 'Comisión directiva, consejo administrativo, dirección deportiva, períodos, actas y votaciones.',
    legacyModuleIds: ['asambleas_actas'],
  },
  {
    key: 'm03_reglamentos',
    number: 3,
    groupKey: 'gobierno',
    title: 'Reglamentos y Normativas',
    shortTitle: 'Reglamentos',
    description: 'Estatutos, código de convivencia, protocolos de seguridad/emergencia, versionado y aceptaciones.',
    legacyModuleIds: ['legales_cumplimiento_etica'],
  },
  {
    key: 'm04_temporadas',
    number: 4,
    groupKey: 'gobierno',
    title: 'Temporadas y Ciclos Institucionales',
    shortTitle: 'Temporadas',
    description: 'Planificación anual, apertura/cierre de ciclos, migración de planteles y comparativa histórica.',
    legacyModuleIds: ['comparativa', 'planificaciones'],
  },
  {
    key: 'm05_miembros',
    number: 5,
    groupKey: 'personas',
    title: 'Usuarios y Miembros',
    shortTitle: 'Padrón & Socios',
    description: 'Padrón unificado, legajo digital, DNI, número de socio, tutores, importación/exportación y duplicados.',
    legacyModuleIds: ['personas', 'pasaporte_socio'],
  },
  {
    key: 'm06_roles_permisos',
    number: 6,
    groupKey: 'personas',
    title: 'Roles y Permisos',
    shortTitle: 'Roles & Permisos',
    description: 'Roles personalizados, admins secundarios, matriz por área/sede/disciplina, delegación y simulador.',
    legacyModuleIds: ['gobernanza_historial_config'],
  },
  {
    key: 'm07_rrhh',
    number: 7,
    groupKey: 'personas',
    title: 'Recursos Humanos',
    shortTitle: 'RRHH & Personal',
    description: 'Legajos de personal, contratos, horarios, licencias, vacaciones, liquidaciones y evaluaciones.',
    legacyModuleIds: ['recursos_humanos', 'contratos_fichajes'],
  },
  {
    key: 'm08_disciplinas_categorias',
    number: 8,
    groupKey: 'personas',
    title: 'Disciplinas y Categorías',
    shortTitle: 'Disciplinas',
    description: 'Deportes, categorías por edad/nivel, cupos, responsables, asignación de espacios e historial.',
    legacyModuleIds: ['categorias'],
  },
  {
    key: 'm09_finanzas',
    number: 9,
    groupKey: 'economica',
    title: 'Administración Financiera',
    shortTitle: 'Finanzas',
    description: 'Cajas, bancos, ingresos/egresos, presupuestos, cuotas, mora, becas, exenciones, planes y comprobantes.',
    legacyModuleIds: ['finanzas', 'cuotas_planes_cobros', 'becas_beneficios', 'arqueo_caja', 'presupuesto_actividades', 'suite_institucional'],
  },
  {
    key: 'm10_compras_proveedores',
    number: 10,
    groupKey: 'economica',
    title: 'Compras y Proveedores',
    shortTitle: 'Compras',
    description: 'Proveedores, comparador de cotizaciones, órdenes de compra, aprobaciones, recepción y evaluación.',
    legacyModuleIds: ['compras_proveedores'],
  },
  {
    key: 'm11_instalaciones_patrimonio',
    number: 11,
    groupKey: 'operaciones',
    title: 'Instalaciones y Patrimonio',
    shortTitle: 'Instalaciones',
    description: 'Sedes, canchas, gimnasios, vestuarios, inventario, reservas, mantenimiento y reportes de daños.',
    legacyModuleIds: ['instalaciones', 'inventario', 'mantenimiento_preventivo', 'turnos'],
  },
  {
    key: 'm12_documentacion',
    number: 12,
    groupKey: 'operaciones',
    title: 'Documentación Institucional',
    shortTitle: 'Documentación',
    description: 'Archivo central, contratos, seguros, habilitaciones, firma digital, vencimientos y versionado.',
    legacyModuleIds: ['documentos', 'seguros_cumplimiento', 'gestion_administrativa'],
  },
  {
    key: 'm13_inscripciones_admisiones',
    number: 13,
    groupKey: 'operaciones',
    title: 'Inscripciones y Admisiones',
    shortTitle: 'Admisiones',
    description: 'Solicitudes pendientes, formularios, lista de espera, validaciones, renovaciones y credenciales QR.',
    legacyModuleIds: ['inscripcion_integral', 'aprobacion_usuarios', 'habilitaciones_pases'],
  },
  {
    key: 'm14_asistencia_institucional',
    number: 14,
    groupKey: 'operaciones',
    title: 'Asistencia Institucional',
    shortTitle: 'Asistencia',
    description: 'Control diario/mensual de socios, atletas y personal, llegadas tarde, ausencias y reportes.',
    legacyModuleIds: ['asistencia', 'check_in_facial_rfid'],
  },
  {
    key: 'm15_comunicacion',
    number: 15,
    groupKey: 'relaciones',
    title: 'Comunicación Institucional',
    shortTitle: 'Comunicación',
    description: 'Comunicados oficiales, circulares con lectura, boletines, convocatorias, avisos y emergencias.',
    legacyModuleIds: ['noticias_internas', 'email_oficial', 'chat', 'emergencias'],
  },
  {
    key: 'm16_convenios_relaciones',
    number: 16,
    groupKey: 'relaciones',
    title: 'Convenios y Relaciones',
    shortTitle: 'Convenios',
    description: 'Clubes asociados, federaciones, municipios, escuelas, sponsors, acuerdos y renovaciones.',
    legacyModuleIds: ['patrocinios_sponsors', 'federacion_afiliaciones_clubes'],
  },
  {
    key: 'm17_atencion_miembro',
    number: 17,
    groupKey: 'relaciones',
    title: 'Atención al Miembro',
    shortTitle: 'Atención',
    description: 'Reclamos, consultas, turnos administrativos, constancias PDF, retención de bajas y encuestas NPS.',
    legacyModuleIds: ['mesa_ayuda', 'encuestas'],
  },
  {
    key: 'm18_seguridad_auditoria',
    number: 18,
    groupKey: 'control',
    title: 'Seguridad y Auditoría',
    shortTitle: 'Seguridad & Auditoría',
    description: 'Registro de acciones, sesiones/dispositivos activos, alertas de seguridad, incidentes y backups.',
    legacyModuleIds: ['auditoria', 'papelera', 'almacenamiento'],
  },
  {
    key: 'm19_indicadores_supervision',
    number: 19,
    groupKey: 'control',
    title: 'Indicadores y Supervisión',
    shortTitle: 'Indicadores',
    description: 'KPIs ejecutivos, reportes institucionales, métricas de actividad, finanzas, asistencia y morosidad.',
    legacyModuleIds: ['reportes', 'analitica_avanzada', 'radar_retencion'],
  },
  {
    key: 'm20_configuracion_automatizaciones',
    number: 20,
    groupKey: 'control',
    title: 'Configuración y Automatizaciones',
    shortTitle: 'Automatizaciones',
    description: 'Reglas automáticas ejecutables, activación de módulos, campos dinámicos, plantillas e integraciones.',
    legacyModuleIds: ['automatizaciones', 'campos_personalizados', 'qr_hub', 'configuracion'],
  },
];

export const ADVANCED_ADMIN_TOOLS: AdvancedToolMeta[] = [
  {
    key: 'gemelo_digital',
    code: 'A',
    title: 'Gemelo Digital Institucional',
    shortTitle: 'Gemelo Digital',
    description: 'Mapa operativo vivo de sedes, espacios, ocupación, personal, disciplinas e incidencias.',
  },
  {
    key: 'organigrama',
    code: 'B',
    title: 'Organigrama Inteligente',
    shortTitle: 'Organigrama',
    description: 'Estructura jerárquica interactiva conectada con Autoridades, RRHH y Disciplinas.',
  },
  {
    key: 'centro_decisiones',
    code: 'C',
    title: 'Centro de Decisiones',
    shortTitle: 'Decisiones',
    description: 'Bandeja única de aprobaciones: admisiones, compras, licencias, actas, vencimientos y bajas.',
  },
  {
    key: 'expediente_360',
    code: 'D',
    title: 'Expediente Digital Único',
    shortTitle: 'Expediente 360°',
    description: 'Ficha integral 360° del socio/personal unificando legajo, cuotas, asistencia, documentos y auditoría.',
  },
  {
    key: 'semaforo',
    code: 'E',
    title: 'Semáforo Institucional',
    shortTitle: 'Semáforo',
    description: 'Indicadores en tiempo real de documentación, finanzas, asistencia, personal, instalaciones y cumplimiento.',
  },
  {
    key: 'plan_estrategico',
    code: 'F',
    title: 'Plan Estratégico Institucional',
    shortTitle: 'Plan Estratégico',
    description: 'Objetivos institucionales, KPIs, responsables, fechas, presupuestos y matriz estratégica.',
  },
  {
    key: 'riesgos',
    code: 'G',
    title: 'Gestión de Riesgos',
    shortTitle: 'Riesgos',
    description: 'Matriz probabilidad × impacto para riesgos financieros, operativos, legales y de infraestructura.',
  },
  {
    key: 'responsabilidades',
    code: 'H',
    title: 'Tablero de Responsabilidades',
    shortTitle: 'Responsabilidades',
    description: 'Seguimiento ejecutivo de tareas institucionales, asignados, prioridades y fechas límite.',
  },
  {
    key: 'asistente_ia',
    code: 'I',
    title: 'Asistente Administrativo IA',
    shortTitle: 'Asistente IA',
    description: 'Consultas en lenguaje natural sobre datos reales de la institución y generación de reportes.',
  },
];

export const EMPTY_ADMIN_BUNDLE: InstitutionalAdminBundle = {
  identity: null,
  authorities: [],
  votes: [],
  regulations: [],
  acceptances: [],
  seasons: [],
  customRoles: [],
  delegations: [],
  permissionAudits: [],
  staffEvaluations: [],
  financeAccounts: [],
  paymentPlans: [],
  invoices: [],
  quoteComparisons: [],
  supplierEvals: [],
  documents: [],
  damageReports: [],
  agreements: [],
  memberServices: [],
  securityIncidents: [],
  risks: [],
  tasks: [],
  automations: [],
  prefs: null,
};

export function createDefaultIdentityFromInstitution(
  inst: Institution
): InstitutionalIdentityConfig {
  return {
    id: `identity_${inst.id || 'default'}`,
    institutionId: inst.id,
    legalName: inst.name,
    commercialName: inst.name,
    taxId: '',
    legalStatus: inst.orgProfileTitle || inst.rubro || 'Entidad Deportiva',
    foundationYear: '',
    history: '',
    mission: '',
    vision: '',
    legalAddress: inst.branches?.[0]?.address || '',
    officialEmail: '',
    officialPhone: '',
    whatsappOfficial: '',
    websiteUrl: '',
    instagramHandle: '',
    facebookUrl: '',
    youtubeUrl: '',
    generalSchedule: 'Lunes a Sábado · 08:00 a 22:00',
    adminOfficeHours: 'Lunes a Viernes · 09:00 a 18:00',
    retentionDays: 90,
    updatedAtISO: new Date().toISOString(),
  };
}

export function computeRiskLevel(
  probability: number,
  impact: number
): { score: number; level: 'Bajo' | 'Medio' | 'Alto' | 'Crítico' } {
  const p = Math.max(1, Math.min(5, Math.round(probability)));
  const i = Math.max(1, Math.min(5, Math.round(impact)));
  const score = p * i;
  if (score >= 16) return { score, level: 'Crítico' };
  if (score >= 10) return { score, level: 'Alto' };
  if (score >= 5) return { score, level: 'Medio' };
  return { score, level: 'Bajo' };
}

export function computeDaysUntilISO(dateISO?: string): number | null {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}/.test(dateISO)) return null;
  const target = new Date(`${dateISO.slice(0, 10)}T12:00:00`).getTime();
  if (!Number.isFinite(target)) return null;
  const now = new Date();
  const todayMid = new Date(now.toISOString().slice(0, 10) + 'T12:00:00').getTime();
  return Math.round((target - todayMid) / 86400000);
}

export function computeSemaforoDimensions(params: {
  bundle: InstitutionalAdminBundle;
  finanzas: FinanzasStoreState;
  hr: HRStoreState;
  instalaciones: InstalacionesStoreState;
  persons: CentralPersonRecord[];
  dossiers: Record<string, PersonPrivateDossier>;
  averageAttendancePct: number;
}): SemaforoDimension[] {
  const { bundle, finanzas, hr, instalaciones, persons, averageAttendancePct } = params;

  // 1. Documentación
  const expiredDocs = bundle.documents.filter((d) => {
    const days = computeDaysUntilISO(d.expiresAtISO);
    return d.status === 'Vencido' || (days !== null && days < 0);
  });
  const expiringDocs = bundle.documents.filter((d) => {
    const days = computeDaysUntilISO(d.expiresAtISO);
    return d.status === 'Por Vencer' || (days !== null && days >= 0 && days <= 30);
  });
  const expiredPolicies = finanzas.policies.filter((p) => p.status === 'Vencido');
  const expiringPolicies = finanzas.policies.filter((p) => p.status === 'Por Vencer');
  const expiredMedical = persons.filter((p) => p.medicalBadge === 'Vencido').length;

  const docAlerts: string[] = [];
  if (expiredDocs.length > 0) docAlerts.push(`${expiredDocs.length} documento(s) institucional(es) vencido(s)`);
  if (expiringDocs.length > 0) docAlerts.push(`${expiringDocs.length} documento(s) por vencer (<30 días)`);
  if (expiredPolicies.length > 0) docAlerts.push(`${expiredPolicies.length} póliza(s)/habilitación(es) vencida(s)`);
  if (expiringPolicies.length > 0) docAlerts.push(`${expiringPolicies.length} póliza(s) próximas a vencer`);
  if (expiredMedical > 0) docAlerts.push(`${expiredMedical} miembro(s) con apto médico vencido`);

  const docScore = Math.max(
    15,
    100 - expiredDocs.length * 18 - expiredPolicies.length * 20 - expiringDocs.length * 7 - Math.min(20, expiredMedical * 4)
  );
  const docStatus: SemaforoDimension['status'] =
    expiredDocs.length > 0 || expiredPolicies.length > 0
      ? 'rojo'
      : expiringDocs.length > 0 || expiringPolicies.length > 0 || expiredMedical > 0
      ? 'amarillo'
      : 'verde';

  // 2. Finanzas
  const totalIngresos = finanzas.ledger
    .filter((t) => t.type === 'Ingreso')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalEgresos = finanzas.ledger
    .filter((t) => t.type === 'Egreso')
    .reduce((acc, t) => acc + t.amount, 0);
  const activeDebtors = finanzas.debtors.filter((d) => d.status === 'Mora');
  const pendingDebtARS = activeDebtors.reduce((acc, d) => acc + d.amount, 0);
  const budgetOverruns = finanzas.budgets.filter((b) => b.spent > b.assigned);
  const finAlerts: string[] = [];
  if (totalEgresos > totalIngresos && (totalIngresos > 0 || totalEgresos > 0)) {
    finAlerts.push('Balance del período con egresos superiores a ingresos');
  }
  if (activeDebtors.length > 0) {
    finAlerts.push(`${activeDebtors.length} cuenta(s) en mora (ARS$ ${Math.round(pendingDebtARS).toLocaleString('es-AR')})`);
  }
  if (budgetOverruns.length > 0) {
    finAlerts.push(`${budgetOverruns.length} partida(s) presupuestaria(s) excedida(s)`);
  }
  const finScore = Math.max(
    20,
    100 - (totalEgresos > totalIngresos ? 25 : 0) - Math.min(35, activeDebtors.length * 6) - budgetOverruns.length * 15
  );
  const finStatus: SemaforoDimension['status'] =
    (totalEgresos > totalIngresos && totalIngresos > 0) || budgetOverruns.length >= 2
      ? 'rojo'
      : activeDebtors.length > 0 || budgetOverruns.length > 0
      ? 'amarillo'
      : 'verde';

  // 3. Asistencia
  const attPct = persons.length > 0 ? Math.round(averageAttendancePct) : 100;
  const attAlerts: string[] = [];
  if (persons.length > 0 && attPct < 70) attAlerts.push(`Asistencia promedio baja (${attPct}%)`);
  else if (persons.length > 0 && attPct < 85) attAlerts.push(`Asistencia en seguimiento (${attPct}%)`);
  const attStatus: SemaforoDimension['status'] =
    persons.length === 0 ? 'verde' : attPct < 70 ? 'rojo' : attPct < 85 ? 'amarillo' : 'verde';

  // 4. Personal (RRHH)
  const pendingLeaves = hr.leaves.filter((l) => l.status === 'Pendiente').length;
  const expiredStaffCerts = hr.staff.reduce(
    (acc, s) => acc + s.certifications.filter((c) => c.status === 'Vencida').length,
    0
  );
  const hrAlerts: string[] = [];
  if (pendingLeaves > 0) hrAlerts.push(`${pendingLeaves} licencia(s) de personal pendiente(s)`);
  if (expiredStaffCerts > 0) hrAlerts.push(`${expiredStaffCerts} matrícula(s)/certificación(es) de staff vencida(s)`);
  const hrScore = Math.max(25, 100 - expiredStaffCerts * 18 - pendingLeaves * 8);
  const hrStatus: SemaforoDimension['status'] =
    expiredStaffCerts > 0 ? 'rojo' : pendingLeaves > 0 ? 'amarillo' : 'verde';

  // 5. Instalaciones
  const closedSpaces = instalaciones.spaces.filter((s) => s.status === 'Clausurada').length;
  const critMaintenance = instalaciones.maintenanceTickets.filter(
    (t) => t.status !== 'Resuelto' && (t.priority === 'Crítica' || t.priority === 'Alta')
  ).length;
  const critDamage = bundle.damageReports.filter(
    (r) => r.status !== 'Resuelto' && (r.severity === 'Crítica' || r.severity === 'Alta')
  ).length;
  const facAlerts: string[] = [];
  if (closedSpaces > 0) facAlerts.push(`${closedSpaces} espacio(s) clausurado(s)`);
  if (critMaintenance > 0) facAlerts.push(`${critMaintenance} orden(es) de mantenimiento alta/crítica`);
  if (critDamage > 0) facAlerts.push(`${critDamage} reporte(s) de daño abierto(s)`);
  const facScore = Math.max(20, 100 - closedSpaces * 25 - critMaintenance * 12 - critDamage * 12);
  const facStatus: SemaforoDimension['status'] =
    closedSpaces > 0 || critDamage > 1 ? 'rojo' : critMaintenance > 0 || critDamage > 0 ? 'amarillo' : 'verde';

  // 6. Cumplimiento & Riesgos
  const criticalRisks = bundle.risks.filter(
    (r) => r.status !== 'Controlado' && (r.level === 'Crítico' || r.level === 'Alto')
  ).length;
  const openSecurityAlerts = bundle.securityIncidents.filter(
    (s) => s.severity === 'Crítica' && s.status !== 'Cerrado' && s.status !== 'Mitigado'
  ).length;
  const activeRegulationsCount = bundle.regulations.filter((r) => r.status === 'Vigente').length;
  const compAlerts: string[] = [];
  if (criticalRisks > 0) compAlerts.push(`${criticalRisks} riesgo(s) alto/crítico sin controlar`);
  if (openSecurityAlerts > 0) compAlerts.push(`${openSecurityAlerts} alerta(s) de seguridad abierta(s)`);
  if (activeRegulationsCount === 0) compAlerts.push('Sin reglamentos vigentes publicados en la institución');
  const compScore = Math.max(
    20,
    100 - openSecurityAlerts * 25 - criticalRisks * 14 - (activeRegulationsCount === 0 ? 15 : 0)
  );
  const compStatus: SemaforoDimension['status'] =
    openSecurityAlerts > 0 || criticalRisks >= 2
      ? 'rojo'
      : criticalRisks > 0 || activeRegulationsCount === 0
      ? 'amarillo'
      : 'verde';

  return [
    {
      key: 'documentacion',
      label: 'Documentación y Pólizas',
      status: docStatus,
      scorePct: docScore,
      summary: docAlerts.length ? docAlerts[0] : 'Documentación societaria y habilitaciones al día.',
      alerts: docAlerts,
      targetModuleKey: 'm12_documentacion',
    },
    {
      key: 'finanzas',
      label: 'Salud Financiera',
      status: finStatus,
      scorePct: finScore,
      summary: finAlerts.length ? finAlerts[0] : 'Flujo financiero y presupuestos equilibrados.',
      alerts: finAlerts,
      targetModuleKey: 'm09_finanzas',
    },
    {
      key: 'asistencia',
      label: 'Asistencia Institucional',
      status: attStatus,
      scorePct: attPct,
      summary: persons.length > 0 ? `Asistencia global registrada: ${attPct}%` : 'Sin planillas cargadas todavía.',
      alerts: attAlerts,
      targetModuleKey: 'm14_asistencia_institucional',
    },
    {
      key: 'personal',
      label: 'Recursos Humanos',
      status: hrStatus,
      scorePct: hrScore,
      summary: hrAlerts.length ? hrAlerts[0] : `${hr.staff.length} miembro(s) de staff en estado operativo.`,
      alerts: hrAlerts,
      targetModuleKey: 'm07_rrhh',
    },
    {
      key: 'instalaciones',
      label: 'Instalaciones y Patrimonio',
      status: facStatus,
      scorePct: facScore,
      summary: facAlerts.length ? facAlerts[0] : `${instalaciones.spaces.length} espacio(s) operativo(s) sin novedades críticas.`,
      alerts: facAlerts,
      targetModuleKey: 'm11_instalaciones_patrimonio',
    },
    {
      key: 'cumplimiento',
      label: 'Cumplimiento y Riesgos',
      status: compStatus,
      scorePct: compScore,
      summary: compAlerts.length ? compAlerts[0] : 'Controles normativos, auditoría y riesgos estabilizados.',
      alerts: compAlerts,
      targetModuleKey: 'm18_seguridad_auditoria',
    },
  ];
}

export function computeDecisionCenterItems(params: {
  bundle: InstitutionalAdminBundle;
  finanzas: FinanzasStoreState;
  hr: HRStoreState;
  joinRequests: JoinRequestRecord[];
}): InstitutionalDecisionItem[] {
  const { bundle, finanzas, hr, joinRequests } = params;
  const items: InstitutionalDecisionItem[] = [];

  for (const jr of joinRequests) {
    if (jr.status === 'Pendiente') {
      items.push({
        id: `dec_jr_${jr.id}`,
        source: 'admisiones',
        categoryLabel: 'Admisión de Usuario',
        title: `Alta solicitada: ${jr.fullName}`,
        subtitle: `Rol: ${jr.requestedRole} · DNI ${jr.dni} · ${jr.discipline || 'General'}`,
        priority: 'Alta',
        dateISO: jr.createdAtISO.slice(0, 10),
        targetModuleKey: 'm13_inscripciones_admisiones',
        rawId: jr.id,
        canQuickApprove: false,
      });
    }
  }

  for (const po of finanzas.purchaseOrders) {
    if (po.status === 'Solicitada') {
      items.push({
        id: `dec_po_${po.id}`,
        source: 'compras',
        categoryLabel: 'Orden de Compra',
        title: `${po.code}: ${po.concept}`,
        subtitle: `Proveedor: ${po.supplierName} · ARS$ ${Math.round(po.amount).toLocaleString('es-AR')}`,
        priority: po.amount >= 250000 ? 'Crítica' : 'Alta',
        dateISO: po.dateISO,
        targetModuleKey: 'm10_compras_proveedores',
        rawId: po.id,
        canQuickApprove: true,
      });
    }
  }

  for (const lv of hr.leaves) {
    if (lv.status === 'Pendiente') {
      items.push({
        id: `dec_lv_${lv.id}`,
        source: 'rrhh',
        categoryLabel: 'Licencia de Personal',
        title: `${lv.staffName} · ${lv.leaveType}`,
        subtitle: `Del ${lv.startDateISO} al ${lv.endDateISO} · Reemplazo: ${lv.replacementName || 'Sin asignar'}`,
        priority: 'Alta',
        dateISO: lv.createdAtISO.slice(0, 10),
        targetModuleKey: 'm07_rrhh',
        rawId: lv.id,
        canQuickApprove: true,
      });
    }
  }

  for (const vt of bundle.votes) {
    if (vt.status === 'Abierta') {
      items.push({
        id: `dec_vt_${vt.id}`,
        source: 'gobierno',
        categoryLabel: 'Votación Directiva',
        title: `${vt.code}: ${vt.title}`,
        subtitle: `${vt.governingBody} · A favor ${vt.votesFor} / En contra ${vt.votesAgainst}`,
        priority: 'Alta',
        dateISO: vt.dateISO,
        targetModuleKey: 'm02_autoridades',
        rawId: vt.id,
        canQuickApprove: true,
      });
    }
  }

  for (const doc of bundle.documents) {
    const days = computeDaysUntilISO(doc.expiresAtISO);
    if (doc.status === 'Vencido' || doc.status === 'Por Vencer' || (days !== null && days <= 30)) {
      items.push({
        id: `dec_doc_${doc.id}`,
        source: 'documentacion',
        categoryLabel: 'Vencimiento Documental',
        title: `${doc.docType}: ${doc.title}`,
        subtitle: `Vence ${doc.expiresAtISO || 'próximamente'} · ${doc.entityOrCounterparty}`,
        priority: days !== null && days < 0 ? 'Crítica' : 'Media',
        dateISO: doc.expiresAtISO || doc.issuedAtISO,
        targetModuleKey: 'm12_documentacion',
        rawId: doc.id,
        canQuickApprove: false,
      });
    }
  }

  for (const srv of bundle.memberServices) {
    if (srv.status === 'Pendiente') {
      items.push({
        id: `dec_srv_${srv.id}`,
        source: 'atencion',
        categoryLabel: srv.requestType,
        title: `${srv.memberName} · ${srv.subject}`,
        subtitle: srv.detail.slice(0, 90),
        priority: srv.requestType === 'Solicitud de Baja' ? 'Crítica' : 'Media',
        dateISO: srv.updatedAtISO.slice(0, 10),
        targetModuleKey: 'm17_atencion_miembro',
        rawId: srv.id,
        canQuickApprove: true,
      });
    }
  }

  const orderRank = { Crítica: 0, Alta: 1, Media: 2 };
  return items.sort((a, b) => orderRank[a.priority] - orderRank[b.priority] || b.dateISO.localeCompare(a.dateISO));
}

export function buildOrgTreeNodes(params: {
  institutionName: string;
  bundle: InstitutionalAdminBundle;
  hr: HRStoreState;
  disciplines: DisciplineRecord[];
}): OrgTreeNode {
  const { institutionName, bundle, hr, disciplines } = params;
  const activeAuth = bundle.authorities.filter((a) => a.status === 'Vigente');

  const nodeMap = new Map<string, OrgTreeNode>();
  for (const auth of activeAuth) {
    nodeMap.set(auth.id, {
      id: auth.id,
      name: auth.fullName,
      roleTitle: auth.positionTitle,
      governingBody: auth.governingBody,
      sedeName: auth.sedeName,
      status: auth.status,
      email: auth.email,
      children: [],
    });
  }

  const topRoots: OrgTreeNode[] = [];
  for (const auth of activeAuth) {
    const node = nodeMap.get(auth.id);
    if (!node) continue;
    if (auth.reportsToId && nodeMap.has(auth.reportsToId) && auth.reportsToId !== auth.id) {
      nodeMap.get(auth.reportsToId)!.children.push(node);
    } else {
      topRoots.push(node);
    }
  }

  // Group HR staff by department if no explicit authority child matches
  const deptNodes: OrgTreeNode[] = [];
  const byDept = new Map<string, HRStoreState['staff']>();
  for (const st of hr.staff) {
    const arr = byDept.get(st.department) || [];
    arr.push(st);
    byDept.set(st.department, arr);
  }
  byDept.forEach((members, dept) => {
    deptNodes.push({
      id: `org_dept_${dept}`,
      name: `${dept} (${members.length})`,
      roleTitle: 'Departamento Operativo RRHH',
      governingBody: 'Dirección Ejecutiva',
      sedeName: 'Institucional',
      status: 'Activo',
      children: members.slice(0, 8).map((m) => ({
        id: `org_hr_${m.id}`,
        name: m.fullName,
        roleTitle: m.roleTitle,
        governingBody: m.department,
        sedeName: m.assignedCategories || 'Sede Central',
        status: m.status,
        email: m.email,
        children: [],
      })),
    });
  });

  if (disciplines.length > 0) {
    deptNodes.push({
      id: 'org_disciplines',
      name: `Coordinación Deportiva (${disciplines.length} disciplinas)`,
      roleTitle: 'Estructura Deportiva',
      governingBody: 'Dirección Deportiva',
      sedeName: 'Multi-sede',
      status: 'Activo',
      children: disciplines.map((d) => ({
        id: `org_disc_${d.id}`,
        name: d.coordinator || 'Coordinador sin asignar',
        roleTitle: `Coord. ${d.name}`,
        governingBody: d.modality,
        sedeName: d.mainVenue || 'Sede Central',
        status: d.active ? 'Activo' : 'Inactivo',
        children: [],
      })),
    });
  }

  return {
    id: 'org_root_inst',
    name: institutionName,
    roleTitle: 'Gobierno Institucional',
    governingBody: 'Asamblea & Presidencia',
    sedeName: 'Todas las Sedes',
    status: 'Vigente',
    children: [...topRoots, ...deptNodes],
  };
}

export function buildExpediente360(params: {
  person: CentralPersonRecord;
  dossier?: PersonPrivateDossier;
  finanzas: FinanzasStoreState;
  bundle: InstitutionalAdminBundle;
  moduleItems: ModuleItem[];
  auditLogs: AuditLogEntry[];
}): Expediente360Result {
  const { person, dossier, finanzas, bundle, moduleItems, auditLogs } = params;
  const normName = person.fullName.trim().toLowerCase();
  const normDni = (dossier?.dni || '').trim();

  const matchingDebtors = finanzas.debtors.filter(
    (d) =>
      d.status === 'Mora' &&
      ((normDni && d.dni === normDni) || d.member.trim().toLowerCase() === normName)
  );
  const financialDebtARS = matchingDebtors.reduce((acc, d) => acc + d.amount, 0);

  const scholarships = finanzas.scholarships
    .filter((s) => s.status === 'Activa' && s.beneficiary.toLowerCase().includes(normName.split(' ')[0] || '___'))
    .map((s) => `${s.reason} (${s.discountType === 'Porcentaje %' ? `${s.value}%` : `ARS$ ${s.value}`})`);

  const docs: Expediente360Result['documents'] = [
    ...(dossier?.documents || []).map((d) => ({
      title: d.title,
      docType: d.docType,
      status: d.verified ? 'Verificado' : 'Pendiente',
      expiresAtISO: d.expiresAtISO,
    })),
    ...bundle.documents
      .filter((d) => d.entityOrCounterparty.toLowerCase().includes(normName) || d.ownerName.toLowerCase().includes(normName))
      .map((d) => ({
        title: d.title,
        docType: d.docType,
        status: d.status,
        expiresAtISO: d.expiresAtISO,
      })),
  ];

  const contractsCount = moduleItems.filter(
    (i) => !i.deleted && i.moduleId === 'contratos_fichajes' && i.title.toLowerCase().includes(normName)
  ).length;
  const enrollmentsCount = moduleItems.filter(
    (i) => !i.deleted && i.moduleId === 'inscripcion_integral' && i.title.toLowerCase().includes(normName)
  ).length;

  const recentAuditLines = auditLogs
    .filter(
      (a) =>
        a.details.toLowerCase().includes(normName) ||
        a.actorName.toLowerCase().includes(normName)
    )
    .slice(0, 8)
    .map((a) => `${a.createdAt.slice(0, 16).replace('T', ' ')} · ${a.action}: ${a.details}`);

  return {
    personId: person.id,
    legajoCode: person.legajoCode,
    fullName: person.fullName,
    profileKind: person.profileKind,
    roleTag: person.ax02RoleTitle || person.roleTag,
    status: person.status,
    sedeName: person.sedeName || 'Sede Central',
    discipline: person.primaryDiscipline || 'General',
    categoryName: person.categoryName || 'General',
    medicalBadge: person.medicalBadge,
    feeStatus: person.feeStatus,
    attendancePct: person.attendancePct,
    passportScore: person.passportScore,
    smartQrCode: person.smartQrCode,
    isMinor: person.isMinor,
    dni: dossier?.dni,
    email: dossier?.email,
    phone: dossier?.phone,
    guardianName: dossier?.guardianName,
    guardianPhone: dossier?.guardianPhone,
    emergencyPhone: dossier?.emergencyPhone,
    documents: docs,
    financialDebtARS,
    scholarships,
    contractsCount,
    enrollmentsCount,
    recentAuditLines,
  };
}

export function buildDigitalTwinNodes(params: {
  institution: Institution;
  branches: InstitutionBranch[];
  instalaciones: InstalacionesStoreState;
  persons: CentralPersonRecord[];
  hr: HRStoreState;
  disciplines: DisciplineRecord[];
  bundle: InstitutionalAdminBundle;
}): DigitalTwinBranchNode[] {
  const { institution, branches, instalaciones, persons, hr, disciplines, bundle } = params;
  const effectiveBranches: InstitutionBranch[] =
    branches.length > 0
      ? branches
      : [
          {
            id: `main_${institution.id}`,
            name: 'Sede Central',
            code: 'MAIN',
            address: bundle.identity?.legalAddress || 'Dirección Institucional',
            isPrimary: true,
            active: true,
          },
        ];

  return effectiveBranches.map((br, idx) => {
    const normBr = br.name.trim().toLowerCase();
    const matchedSpaces = instalaciones.spaces.filter(
      (sp) => sp.venue.toLowerCase().includes(normBr) || (idx === 0 && !sp.venue)
    );
    const spaces = matchedSpaces.length > 0 ? matchedSpaces : idx === 0 ? instalaciones.spaces : [];
    const totalCapacity = spaces.reduce((acc, s) => acc + s.capacity, 0);
    const currentOccupancy = spaces.reduce((acc, s) => acc + s.occupied, 0);
    const openDamageReports = bundle.damageReports.filter(
      (r) => r.status !== 'Resuelto' && (r.sedeName.toLowerCase().includes(normBr) || idx === 0)
    ).length;
    const maintenanceTickets = instalaciones.maintenanceTickets.filter(
      (t) =>
        t.status !== 'Resuelto' &&
        spaces.some((s) => s.id === t.spaceId || s.name === t.spaceName)
    ).length;

    const branchMembers = persons.filter(
      (p) => (p.sedeName || 'Sede Central').toLowerCase().includes(normBr) || (idx === 0 && !p.sedeName)
    ).length;
    const branchStaff = hr.staff.filter(
      (st) => st.assignedCategories.toLowerCase().includes(normBr) || idx === 0
    ).length;

    const closedSpaces = spaces.filter((s) => s.status === 'Clausurada').length;
    const healthStatus: DigitalTwinBranchNode['healthStatus'] =
      closedSpaces > 0 || openDamageReports > 1
        ? 'rojo'
        : maintenanceTickets > 0 || openDamageReports > 0
        ? 'amarillo'
        : 'verde';

    return {
      branchId: br.id,
      branchName: br.name,
      address: br.address || 'Dirección Institucional',
      isMain: Boolean(br.isPrimary ?? idx === 0),
      activeStatus: br.active,
      spacesCount: spaces.length,
      totalCapacity,
      currentOccupancy,
      staffCount: branchStaff,
      membersCount: branchMembers,
      disciplines: disciplines
        .filter((d) => d.active && (d.mainVenue.toLowerCase().includes(normBr) || idx === 0))
        .map((d) => d.name),
      openDamageReports,
      maintenanceTickets,
      healthStatus,
    };
  });
}

export function answerInstitutionalQueryLocal(params: {
  prompt: string;
  institutionName: string;
  currency: string;
  bundle: InstitutionalAdminBundle;
  finanzas: FinanzasStoreState;
  hr: HRStoreState;
  instalaciones: InstalacionesStoreState;
  persons: CentralPersonRecord[];
  disciplines: DisciplineRecord[];
  categories: CategoryDivisionRecord[];
  semaforo: SemaforoDimension[];
  decisions: InstitutionalDecisionItem[];
}): InstitutionalAIResponse {
  const {
    prompt,
    institutionName,
    currency,
    bundle,
    finanzas,
    hr,
    instalaciones,
    persons,
    disciplines,
    categories,
    semaforo,
    decisions,
  } = params;
  const q = prompt.trim().toLowerCase();

  const totalIngresos = finanzas.ledger
    .filter((t) => t.type === 'Ingreso')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalEgresos = finanzas.ledger
    .filter((t) => t.type === 'Egreso')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalMora = finanzas.debtors
    .filter((d) => d.status === 'Mora')
    .reduce((acc, d) => acc + d.amount, 0);
  const expiringDocs = bundle.documents.filter((d) => {
    const days = computeDaysUntilISO(d.expiresAtISO);
    return d.status === 'Vencido' || d.status === 'Por Vencer' || (days !== null && days <= 30);
  });
  const criticalRisks = bundle.risks.filter((r) => r.level === 'Crítico' || r.level === 'Alto');

  const highlights: InstitutionalAIResponse['highlights'] = [
    { label: 'Miembros en Padrón', value: String(persons.length), source: 'Gestión de Personas' },
    { label: 'Personal RRHH', value: String(hr.staff.length), source: 'Recursos Humanos' },
    { label: 'Ingresos Registrados', value: `${currency} ${Math.round(totalIngresos).toLocaleString('es-AR')}`, source: 'Finanzas' },
    { label: 'Morosidad Activa', value: `${currency} ${Math.round(totalMora).toLocaleString('es-AR')}`, source: 'Cuotas y Cobros' },
    { label: 'Decisiones Pendientes', value: String(decisions.length), source: 'Centro de Decisiones' },
  ];

  const recommendations: string[] = [];
  if (decisions.length > 0) {
    recommendations.push(`Resolver ${decisions.length} elemento(s) pendiente(s) en el Centro de Decisiones.`);
  }
  if (expiringDocs.length > 0) {
    recommendations.push(`Renovar ${expiringDocs.length} documento(s)/póliza(s) próximo(s) a vencer o vencido(s).`);
  }
  if (totalMora > 0) {
    recommendations.push(`Activar gestión de cobranza sobre ${currency} ${Math.round(totalMora).toLocaleString('es-AR')} en mora.`);
  }
  if (criticalRisks.length > 0) {
    recommendations.push(`Ejecutar plan de mitigación en ${criticalRisks.length} riesgo(s) alto(s)/crítico(s).`);
  }
  if (recommendations.length === 0) {
    recommendations.push('Mantener auditoría semanal y revisión de cumplimiento de reglamentos vigentes.');
  }

  let answer = '';
  if (
    q.includes('finanz') ||
    q.includes('financier') ||
    q.includes('ingreso') ||
    q.includes('egreso') ||
    q.includes('balance') ||
    q.includes('cuota') ||
    q.includes('mora') ||
    q.includes('moros') ||
    q.includes('deud') ||
    q.includes('dinero')
  ) {
    answer = `Resumen Financiero de ${institutionName}: Ingresos acumulados ${currency} ${Math.round(totalIngresos).toLocaleString('es-AR')}, Egresos ${currency} ${Math.round(totalEgresos).toLocaleString('es-AR')}, Balance neto ${currency} ${Math.round(totalIngresos - totalEgresos).toLocaleString('es-AR')}. Se registran ${finanzas.debtors.filter((d) => d.status === 'Mora').length} socios en mora por ${currency} ${Math.round(totalMora).toLocaleString('es-AR')} y ${finanzas.purchaseOrders.filter((p) => p.status === 'Solicitada').length} órdenes de compra pendientes de aprobación.`;
  } else if (q.includes('document') || q.includes('venc') || q.includes('seguro') || q.includes('poliza') || q.includes('contrato')) {
    answer = `Estado Documental de ${institutionName}: Hay ${bundle.documents.length} documento(s) institucional(es) registrado(s) y ${finanzas.policies.length} póliza(s) de seguro/habilitación. Actualmente ${expiringDocs.length} documento(s) requieren renovación o revisión por vencimiento cercano (<30 días).`;
  } else if (q.includes('riesg') || q.includes('semafor') || q.includes('alerta') || q.includes('estado')) {
    const redDims = semaforo.filter((s) => s.status === 'rojo').map((s) => s.label);
    const yellowDims = semaforo.filter((s) => s.status === 'amarillo').map((s) => s.label);
    answer = `Estado General y Semáforo de ${institutionName}: Dimensiones en rojo: ${redDims.length ? redDims.join(', ') : 'Ninguna'}. Dimensiones en atención (amarillo): ${yellowDims.length ? yellowDims.join(', ') : 'Ninguna'}. Matriz de riesgos con ${bundle.risks.length} riesgo(s) (${criticalRisks.length} alto/crítico) y ${decisions.length} decisión(es) pendiente(s).`;
  } else {
    answer = `Diagnóstico Ejecutivo de ${institutionName}: La institución cuenta con ${persons.length} persona(s) en padrón, ${hr.staff.length} miembro(s) de personal RRHH, ${disciplines.length} disciplina(s), ${categories.length} categoría(s) y ${instalaciones.spaces.length} espacio(s). Ingresos: ${currency} ${Math.round(totalIngresos).toLocaleString('es-AR')} | Egresos: ${currency} ${Math.round(totalEgresos).toLocaleString('es-AR')}. Tienes ${decisions.length} aprobaciones pendientes y ${bundle.tasks.filter((t) => t.status !== 'Completada').length} tarea(s) operativa(s) abierta(s).`;
  }

  const reportMarkdown = [
    `# INFORME EJECUTIVO INSTITUCIONAL — ${institutionName.toUpperCase()}`,
    `Fecha de emisión: ${new Date().toISOString().slice(0, 10)}`,
    ``,
    `## 1. Resumen Ejecutivo`,
    answer,
    ``,
    `## 2. Semáforo Institucional (6 Dimensiones)`,
    ...semaforo.map((s) => `- **${s.label}**: ${s.status.toUpperCase()} (${s.scorePct}%) — ${s.summary}`),
    ``,
    `## 3. Indicadores Económicos y Operativos`,
    `- Ingresos totales: ${currency} ${Math.round(totalIngresos).toLocaleString('es-AR')}`,
    `- Egresos totales: ${currency} ${Math.round(totalEgresos).toLocaleString('es-AR')}`,
    `- Cartera en mora: ${currency} ${Math.round(totalMora).toLocaleString('es-AR')}`,
    `- Documentos críticos/por vencer: ${expiringDocs.length}`,
    `- Aprobaciones pendientes en Centro de Decisiones: ${decisions.length}`,
    ``,
    `## 4. Recomendaciones Prioritarias`,
    ...recommendations.map((r, i) => `${i + 1}. ${r}`),
  ].join('\n');

  return {
    answer,
    reportTitle: `Informe Ejecutivo · ${institutionName}`,
    reportMarkdown,
    highlights,
    recommendations,
    engineUsed: 'sportpro-local-grounded',
    generatedAtISO: new Date().toISOString(),
  };
}

export function exportInstitutionalTableCSV(
  filenamePrefix: string,
  headers: string[],
  rows: (string | number | boolean)[][]
): void {
  const esc = (v: string | number | boolean) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportInstitutionalTablePDF(params: {
  institutionName: string;
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  filenamePrefix: string;
}): void {
  const doc = new jsPDF({ orientation: params.headers.length > 5 ? 'landscape' : 'portrait' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(params.institutionName.toUpperCase(), 14, 12);
  doc.setFontSize(10);
  doc.text(params.title, 14, 20);
  if (params.subtitle) {
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(9);
    doc.text(params.subtitle, 14, 35);
  }
  autoTable(doc, {
    startY: params.subtitle ? 40 : 34,
    head: [params.headers],
    body: params.rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [200, 50, 70], textColor: [255, 255, 255] },
  });
  doc.save(`${params.filenamePrefix}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export async function exportInstitutionalExcel(params: {
  institutionName: string;
  sheetTitle: string;
  headers: string[];
  rows: (string | number | boolean)[][];
  filenamePrefix: string;
}): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = params.institutionName;
  const ws = wb.addWorksheet(params.sheetTitle.slice(0, 30) || 'Reporte');
  ws.addRow([params.institutionName, params.sheetTitle, new Date().toISOString().slice(0, 10)]);
  ws.addRow([]);
  const headerRow = ws.addRow(params.headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFC83246' },
    };
  });
  for (const r of params.rows) {
    ws.addRow(r);
  }
  ws.columns.forEach((col) => {
    col.width = 24;
  });
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${params.filenamePrefix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
