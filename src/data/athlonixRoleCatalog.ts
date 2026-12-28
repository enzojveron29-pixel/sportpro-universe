import type { RoleGroup, SportProRole } from '../types/sportpro.ts';
import type { AthlonixSectorId } from './athlonixOrgCatalog.ts';

export type Ax02RoleCategoryId =
  | '2.1'
  | '2.2'
  | '2.3'
  | '2.4'
  | '2.5'
  | '2.6'
  | '2.7'
  | '2.8'
  | '2.9'
  | '2.10';

export type Ax02ScopeLevel =
  | 'institution'
  | 'branch'
  | 'discipline'
  | 'group'
  | 'external'
  | 'self_family';

export type Ax02ClinicalTier =
  | 'clinical_restricted'
  | 'wellness_non_clinical'
  | 'derived_readonly'
  | 'none';

export type Ax02ProfileKind =
  | 'Deportista'
  | 'Socio Gym'
  | 'Cuerpo Técnico'
  | 'Staff Salud'
  | 'Directivo / Admin'
  | 'Padre/Tutor';

export interface Ax02RoleCategoryMeta {
  id: Ax02RoleCategoryId;
  name: string;
  description: string;
}

export interface Ax02RoleProfile {
  id: string;
  number: number;
  code: string;
  categoryId: Ax02RoleCategoryId;
  categoryName: string;
  title: string;
  description: string;
  active: boolean;
  baseRole: SportProRole;
  roleGroup: RoleGroup;
  profileKind: Ax02ProfileKind;
  compatibleSectors: AthlonixSectorId[];
  scopeLevel: Ax02ScopeLevel;
  clinicalAccessTier: Ax02ClinicalTier;
  requiresLicense: boolean;
  requiresExpiration: boolean;
  minorSafeguardingRole: boolean;
  canApproveOnboarding: boolean;
  canApproveMinors: boolean;
  permissions: string[];
  recommendedModules: string[];
  auditBaseline: 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';
  auditEvidence: string;
  notes?: string;
}

export const ATHLONIX_ROLE_CATEGORIES: Ax02RoleCategoryMeta[] = [
  {
    id: '2.1',
    name: 'Dirección y propiedad',
    description: 'Titulares, socios propietarios, directores ejecutivos, deportivos, académicos y gerencias de sede o franquicia.',
  },
  {
    id: '2.2',
    name: 'Administración y atención',
    description: 'Gestión administrativa, recepción, admisión, atención a familias, membresías y caja/mostrador.',
  },
  {
    id: '2.3',
    name: 'Conducción deportiva',
    description: 'Coordinación deportiva, divisiones formativas, dirección técnica, preparación física, analítica y scouting.',
  },
  {
    id: '2.4',
    name: 'Gimnasio y fitness',
    description: 'Jefatura de sala, profesores de educación física, entrenadores personales e instructores de disciplinas grupales.',
  },
  {
    id: '2.5',
    name: 'Salud y rehabilitación',
    description: 'Kinesiología, fisioterapia, medicina deportiva y clínica, enfermería, terapia ocupacional y rehabilitación.',
  },
  {
    id: '2.6',
    name: 'Nutrición y bienestar',
    description: 'Nutrición deportiva/clínica, comedor saludable, hidratación, psicología deportiva, sueño y hábitos saludables.',
  },
  {
    id: '2.7',
    name: 'Educación y capacitación',
    description: 'Rectoría, secretaría académica, coordinación pedagógica, docentes, tutores, preceptores e instructores.',
  },
  {
    id: '2.8',
    name: 'Arte, cultura y recreación',
    description: 'Dirección artística, danza, música, teatro, talleres culturales, campamentos, aire libre y recreación.',
  },
  {
    id: '2.9',
    name: 'Soporte operativo y técnico',
    description: 'Mantenimiento, instalaciones, higiene y seguridad, transporte, inventario, soporte IT, auditoría interna y protección de menores.',
  },
  {
    id: '2.10',
    name: 'Familias, comunidad y externos',
    description: 'Tutores legales, adultos autorizados, delegados, capitanes, voluntarios, colaboradores, proveedores, derivantes y temporales.',
  },
];

const ALL_SECTORS: AthlonixSectorId[] = [
  '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9', '1.10',
];

interface RawAx02Seed {
  number: number;
  code: string;
  categoryId: Ax02RoleCategoryId;
  title: string;
  description: string;
  baseRole: SportProRole;
  roleGroup: RoleGroup;
  profileKind: Ax02ProfileKind;
  compatibleSectors: AthlonixSectorId[];
  scopeLevel: Ax02ScopeLevel;
  clinicalAccessTier: Ax02ClinicalTier;
  requiresLicense?: boolean;
  requiresExpiration?: boolean;
  minorSafeguardingRole?: boolean;
  canApproveOnboarding?: boolean;
  canApproveMinors?: boolean;
  permissions: string[];
  recommendedModules: string[];
  auditBaseline: 'PARCIAL' | 'FALTANTE';
  auditEvidence: string;
  notes?: string;
}

const RAW_AX02_SEEDS: RawAx02Seed[] = [
  // 2.1 Dirección y propiedad (001-010)
  {
    number: 1, code: 'AX-02-001', categoryId: '2.1',
    title: 'Propietario de institución',
    description: 'Titular legal y estratégico de la institución, con control total multi-sede, gobernanza y membresías.',
    baseRole: 'Presidente', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['org:manage', 'branch:manage', 'memberships:approve', 'finance:full', 'audit:read', 'roles:assign'],
    recommendedModules: ['dashboard', 'personas', 'tesoreria', 'facturacion', 'reportes', 'auditoria'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía el rol base Presidente en catalog.ts y ownerId en Institution, sin perfil granular AX-02-001 ni matriz de permisos.',
  },
  {
    number: 2, code: 'AX-02-002', categoryId: '2.1',
    title: 'Socio propietario de gimnasio',
    description: 'Propietario o co-titular de gimnasio, box o centro fitness con gobierno comercial y operativo de salas.',
    baseRole: 'Dueño de Gimnasio', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.2', '1.1', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['org:manage', 'branch:manage', 'gym:manage', 'memberships:approve', 'finance:full', 'roles:assign'],
    recommendedModules: ['dashboard', 'gimnasio', 'personas', 'cuotas', 'caja_pos', 'reportes'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía rol base Dueño de Gimnasio en catalog.ts, sin código AX-02-002 ni vinculación multi-sede tipificada.',
  },
  {
    number: 3, code: 'AX-02-003', categoryId: '2.1',
    title: 'Director ejecutivo',
    description: 'Dirección ejecutiva (CEO) responsable de resultados institucionales, presupuestos y cumplimiento.',
    baseRole: 'Presidente', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['org:manage', 'branch:manage', 'finance:full', 'audit:read', 'contracts:manage', 'roles:assign'],
    recommendedModules: ['dashboard', 'reportes', 'contratos', 'tesoreria', 'auditoria', 'personas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil específico de Director ejecutivo en catalog.ts ni reglas por rol.',
  },
  {
    number: 4, code: 'AX-02-004', categoryId: '2.1',
    title: 'Director deportivo',
    description: 'Máxima autoridad técnica y metodológica del proyecto deportivo en todas las disciplinas y categorías.',
    baseRole: 'Director Técnico (DT)', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.4', '1.7', '1.8', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: false,
    permissions: ['sport:methodology', 'sport:roster', 'sport:scouting', 'planning:approve', 'roles:assign_sport'],
    recommendedModules: ['planificaciones', 'entrenamientos', 'categorias', 'scouting', 'analitica', 'personas'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Parcialmente cubierto por Director Técnico (DT), sin diferenciación entre conducción de plantel y dirección deportiva global.',
  },
  {
    number: 5, code: 'AX-02-005', categoryId: '2.1',
    title: 'Director académico',
    description: 'Responsable del proyecto educativo, curricular, certificaciones y cuerpo docente en escuelas e institutos.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.4', '1.5', '1.6', '1.8'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['education:curriculum', 'education:grades', 'education:certificates', 'memberships:approve', 'minors:safeguarding'],
    recommendedModules: ['cursos_academicos', 'personas', 'inscripciones', 'asistencias', 'documentacion', 'reportes'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol de Director académico ni permisos curriculares diferenciados.',
  },
  {
    number: 6, code: 'AX-02-006', categoryId: '2.1',
    title: 'Director de sede',
    description: 'Responsable integral de una sede, campus o sucursal específica dentro de una red multi-sede.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['branch:manage', 'memberships:approve', 'ops:schedule', 'finance:branch', 'minors:safeguarding'],
    recommendedModules: ['dashboard', 'sedes', 'personas', 'agenda', 'reservas', 'asistencias'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía sección Admins de Sede en SuperadminOverviewAndNetwork, sin alcance restringido por sedeId ni AX-02-006.',
  },
  {
    number: 7, code: 'AX-02-007', categoryId: '2.1',
    title: 'Gerente general',
    description: 'Conducción operativa y financiera cotidiana de la organización bajo directivas de la propiedad.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['org:operate', 'branch:manage', 'finance:full', 'hr:manage', 'contracts:manage', 'memberships:approve'],
    recommendedModules: ['dashboard', 'tesoreria', 'rrhh', 'contratos', 'personas', 'reportes'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil diferenciado de Gerente general frente a Administrador.',
  },
  {
    number: 8, code: 'AX-02-008', categoryId: '2.1',
    title: 'Gerente de operaciones',
    description: 'Coordinación de procesos operativos, logística de espacios, turnos, mantenimiento y calidad de servicio.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: false,
    permissions: ['ops:schedule', 'ops:maintenance', 'ops:inventory', 'branch:manage', 'agenda:manage'],
    recommendedModules: ['agenda', 'reservas', 'mantenimiento', 'inventario', 'sedes', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol específico de Gerente de operaciones.',
  },
  {
    number: 9, code: 'AX-02-009', categoryId: '2.1',
    title: 'Gerente de sucursal',
    description: 'Gestión comercial, administrativa y de equipo local en una sucursal o box específico.',
    baseRole: 'Dueño de Gimnasio', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.2', '1.3', '1.5', '1.6', '1.9'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['branch:manage', 'gym:manage', 'finance:branch', 'memberships:approve', 'crm:manage'],
    recommendedModules: ['gimnasio', 'caja_pos', 'cuotas', 'personas', 'inscripciones', 'reportes'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Gerente de sucursal con alcance de sedeId.',
  },
  {
    number: 10, code: 'AX-02-010', categoryId: '2.1',
    title: 'Responsable de franquicia',
    description: 'Supervisión de estándares de marca, auditoría operativa y soporte entre sedes franquiciadas.',
    baseRole: 'Presidente', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.2', '1.3', '1.5', '1.6'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: false,
    permissions: ['franchise:audit', 'branch:manage', 'reports:network', 'audit:read'],
    recommendedModules: ['sedes', 'reportes', 'auditoria', 'personalizacion', 'membresias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil ni permisos específicos para Responsable de franquicia.',
  },

  // 2.2 Administración y atención (011-020)
  {
    number: 11, code: 'AX-02-011', categoryId: '2.2',
    title: 'Administrador institucional',
    description: 'Gestión integral de padrones, legajos, cuotas, habilitaciones y soporte operativo de toda la entidad.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['org:operate', 'memberships:approve', 'personas:manage', 'finance:full', 'documents:verify'],
    recommendedModules: ['personas', 'inscripciones', 'cuotas', 'documentacion', 'tesoreria', 'mensajeria'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía el rol Administrador en catalog.ts y PersonasModule, ahora catalogado con alcance AX-02-011.',
  },
  {
    number: 12, code: 'AX-02-012', categoryId: '2.2',
    title: 'Administrador de sede',
    description: 'Administración operativa, agenda, cobranzas y padrón acotada a una sede o sucursal.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['branch:operate', 'memberships:approve', 'personas:branch', 'finance:branch', 'asistencias:manage'],
    recommendedModules: ['personas', 'inscripciones', 'asistencias', 'reservas', 'cuotas', 'caja_pos'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía distinción entre Administrador institucional y Administrador de sede con scope branch.',
  },
  {
    number: 13, code: 'AX-02-013', categoryId: '2.2',
    title: 'Coordinador administrativo',
    description: 'Coordinación de circuitos administrativos, legajos, becas, facturación y seguimiento de vencimientos.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['personas:manage', 'documents:verify', 'finance:billing', 'crm:manage'],
    recommendedModules: ['inscripciones', 'documentacion', 'facturacion', 'cuotas', 'personas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Coordinador administrativo.',
  },
  {
    number: 14, code: 'AX-02-014', categoryId: '2.2',
    title: 'Recepcionista de gimnasio',
    description: 'Control de ingreso SmartQR en mostrador, atención presencial, validación de cuota y altas rápidas.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.2', '1.1', '1.3', '1.6', '1.10'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['checkin:qr', 'agenda:view', 'reservas:manage', 'personas:lookup', 'payments:collect'],
    recommendedModules: ['asistencias', 'gimnasio', 'reservas', 'cuotas', 'mensajeria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil operativo de Recepcionista de gimnasio ni restricción sobre ediciones clínicas/RRHH.',
  },
  {
    number: 15, code: 'AX-02-015', categoryId: '2.2',
    title: 'Asesor de inscripciones',
    description: 'Atención de preinscripciones, leads comerciales, recorridos guiados y conversión a membresía activa.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['crm:leads', 'enrollment:pre_register', 'plans:quote', 'agenda:view'],
    recommendedModules: ['inscripciones', 'crm_socios', 'membresias', 'agenda', 'personas'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'EnrollmentModule contaba con Preinscripciones (leads), sin perfil dedicado de Asesor de inscripciones.',
  },
  {
    number: 16, code: 'AX-02-016', categoryId: '2.2',
    title: 'Responsable de admisión',
    description: 'Revisión documental, aptos médicos, verificación de menores/tutores y aprobación final de solicitudes.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    minorSafeguardingRole: true,
    permissions: ['memberships:approve', 'documents:verify', 'minors:verify_guardian', 'enrollment:approve'],
    recommendedModules: ['aprobacion_usuarios', 'inscripciones', 'documentacion', 'personas', 'portal_familias'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'RequestsAndInvitesPanel cubría aprobaciones, sin rol específico de Responsable de admisión ni reglas de verificación.',
  },
  {
    number: 17, code: 'AX-02-017', categoryId: '2.2',
    title: 'Responsable de atención a familias',
    description: 'Canal institucional dedicado a padres, madres y tutores legales: autorizaciones, retiros y consultas.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.4', '1.6', '1.7', '1.8', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    minorSafeguardingRole: true,
    permissions: ['family:manage', 'minors:authorizations', 'minors:pickups', 'mensajeria:families'],
    recommendedModules: ['portal_familias', 'personas', 'mensajeria', 'noticias_internas', 'inscripciones'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía Portal de Familias (FamiliesUnifiedPanel), sin perfil específico de Responsable de atención a familias.',
  },
  {
    number: 18, code: 'AX-02-018', categoryId: '2.2',
    title: 'Gestor de membresías',
    description: 'Administración de planes, renovaciones, suspensiones, becas, pases y fidelización de socios.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.2', '1.5', '1.6', '1.8', '1.9'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: false,
    permissions: ['plans:manage', 'memberships:manage', 'cuotas:manage', 'crm:retention'],
    recommendedModules: ['membresias', 'cuotas', 'inscripciones', 'crm_socios', 'personas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil dedicado de Gestor de membresías.',
  },
  {
    number: 19, code: 'AX-02-019', categoryId: '2.2',
    title: 'Responsable de experiencia del socio',
    description: 'Seguimiento de satisfacción, onboarding, encuestas internas, adherencia y atención preventiva de bajas.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.2', '1.5', '1.6', '1.9'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['crm:retention', 'feed:publish', 'surveys:manage', 'mensajeria:broadcast'],
    recommendedModules: ['crm_socios', 'noticias_internas', 'mensajeria', 'reportes', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil ni permisos para Responsable de experiencia del socio.',
  },
  {
    number: 20, code: 'AX-02-020', categoryId: '2.2',
    title: 'Operador de caja y mostrador',
    description: 'Cobros en punto de venta, emisión de recibos, cierre de caja diario y entregas de indumentaria/pases.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['finance:cashier', 'payments:collect', 'checkin:qr', 'store:pos'],
    recommendedModules: ['caja_pos', 'cuotas', 'facturacion', 'asistencias', 'tienda'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil acotado de Operador de caja y mostrador.',
  },

  // 2.3 Conducción deportiva (021-030)
  {
    number: 21, code: 'AX-02-021', categoryId: '2.3',
    title: 'Coordinador de deportes',
    description: 'Articulación transversal entre múltiples disciplinas deportivas, calendarios competitivos y cuerpos técnicos.',
    baseRole: 'Director Técnico (DT)', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.4', '1.7', '1.8', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: false,
    permissions: ['sport:coordinate', 'sport:roster', 'planning:approve', 'competitions:manage'],
    recommendedModules: ['categorias', 'planificaciones', 'entrenamientos', 'competencias', 'agenda', 'personas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Coordinador de deportes diferenciado por alcance multi-disciplina.',
  },
  {
    number: 22, code: 'AX-02-022', categoryId: '2.3',
    title: 'Coordinador de disciplinas',
    description: 'Supervisión operativa, metodológica y de horarios de una o varias disciplinas específicas.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.4', '1.6', '1.7', '1.8', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['discipline:manage', 'sport:roster', 'planning:create', 'asistencias:manage'],
    recommendedModules: ['categorias', 'planificaciones', 'entrenamientos', 'asistencias', 'ejercicios'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol con scope a nivel disciplina (disciplineIds).',
  },
  {
    number: 23, code: 'AX-02-023', categoryId: '2.3',
    title: 'Jefe de divisiones formativas',
    description: 'Conducción integral de inferiores, canteras y escuelas deportivas con foco pedagógico y resguardo de menores.',
    baseRole: 'Director Técnico (DT)', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.4', '1.8', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    minorSafeguardingRole: true,
    permissions: ['sport:youth_manage', 'sport:roster', 'planning:approve', 'minors:safeguarding', 'scouting:view'],
    recommendedModules: ['categorias', 'personas', 'portal_familias', 'planificaciones', 'scouting', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Jefe de divisiones formativas con bandera de protección de menores.',
  },
  {
    number: 24, code: 'AX-02-024', categoryId: '2.3',
    title: 'Entrenador principal',
    description: 'Responsable táctico y técnico del plantel o grupo asignado, planificación de sesiones y convocatorias.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.4', '1.7', '1.8', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['sport:roster', 'planning:create', 'workouts:create', 'competitions:lineup', 'asistencias:manage'],
    recommendedModules: ['entrenamientos', 'planificaciones', 'tactica', 'competencias', 'asistencias', 'personas'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía rol base Entrenador y Director Técnico (DT) en catalog.ts y Training Lab.',
  },
  {
    number: 25, code: 'AX-02-025', categoryId: '2.3',
    title: 'Entrenador asistente',
    description: 'Asistencia técnica en campo, registro de asistencia, estaciones de ejercicio y seguimiento de grupo.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.4', '1.7', '1.8', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['workouts:assist', 'asistencias:manage', 'ejercicios:use', 'sport:roster_read'],
    recommendedModules: ['entrenamientos', 'asistencias', 'ejercicios', 'tactica'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía distinción de permisos entre Entrenador principal y Entrenador asistente.',
  },
  {
    number: 26, code: 'AX-02-026', categoryId: '2.3',
    title: 'Entrenador de arqueros',
    description: 'Especialista en metodología, técnica específica y cargas de arqueros/porteros por categoría.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['workouts:create', 'ejercicios:create', 'evaluations:position', 'asistencias:manage'],
    recommendedModules: ['entrenamientos', 'ejercicios', 'video_analisis', 'evaluaciones'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil especialista de Entrenador de arqueros.',
  },
  {
    number: 27, code: 'AX-02-027', categoryId: '2.3',
    title: 'Coordinador de preparación física',
    description: 'Diseño de la metodología condicional, umbrales ACWR, baterías de fuerza y supervisión de preparadores.',
    baseRole: 'Preparador Físico', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.7', '1.8', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    requiresLicense: true,
    permissions: ['strength:methodology', 'acwr:manage', 'evaluations:manage', 'planning:create', 'ejercicios:manage'],
    recommendedModules: ['planificaciones', 'entrenamientos', 'fuerza', 'gps_cargas', 'evaluaciones', 'ejercicios'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía nivel coordinador de preparación física separado del Preparador físico de plantel.',
  },
  {
    number: 28, code: 'AX-02-028', categoryId: '2.3',
    title: 'Preparador físico de plantel',
    description: 'Ejecución de cargas físicas, control RPE/GPS, entradas en calor y dosificación diaria de fuerza y resistencia.',
    baseRole: 'Preparador Físico', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.7', '1.8', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    requiresLicense: true,
    permissions: ['workouts:create', 'acwr:view', 'strength:assign', 'evaluations:run', 'asistencias:manage'],
    recommendedModules: ['entrenamientos', 'fuerza', 'gps_cargas', 'evaluaciones', 'ejercicios'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía el rol base Preparador Físico en catalog.ts y módulos de Fuerza/GPS.',
  },
  {
    number: 29, code: 'AX-02-029', categoryId: '2.3',
    title: 'Analista de rendimiento',
    description: 'Videoanálisis, métricas de partido/sesión, KPIs técnicos y tableros estadísticos (sin acceso clínico privado).',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.7', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['analytics:read', 'video:tag', 'gps:analyze', 'reports:sport'],
    recommendedModules: ['video_analisis', 'analitica', 'gps_cargas', 'competencias', 'tactica'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existían módulos video_analisis y analitica, sin perfil específico de Analista de rendimiento.',
  },
  {
    number: 30, code: 'AX-02-030', categoryId: '2.3',
    title: 'Responsable de scouting',
    description: 'Captación de talentos, registro de visorías, informes de pruebas y promoción de prospectos al padrón.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.8', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['scouting:manage', 'scouting:promote', 'evaluations:read'],
    recommendedModules: ['scouting', 'personas', 'video_analisis', 'evaluaciones'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía módulo scouting y scouting_records en personasFirestore.ts, sin perfil AX-02-030.',
  },

  // 2.4 Gimnasio y fitness (031-040)
  {
    number: 31, code: 'AX-02-031', categoryId: '2.4',
    title: 'Jefe de sala de musculación',
    description: 'Supervisión integral de sala de musculación, asignación de profesores de turno, máquinas QR y rutinas base.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.1', '1.9', '1.10'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    requiresLicense: true,
    permissions: ['gym:manage', 'gym:floor', 'workouts:create', 'equipment:inspect', 'ejercicios:manage'],
    recommendedModules: ['gimnasio', 'ejercicios', 'entrenamientos', 'fuerza', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Jefe de sala de musculación.',
  },
  {
    number: 32, code: 'AX-02-032', categoryId: '2.4',
    title: 'Profesor de educación física',
    description: 'Profesor habilitado para clases grupales, sala, enseñanza deportiva escolar o formativa y evaluaciones motrices.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'discipline', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    requiresLicense: true,
    permissions: ['classes:teach', 'workouts:create', 'asistencias:manage', 'evaluations:physical'],
    recommendedModules: ['entrenamientos', 'gimnasio', 'ejercicios', 'asistencias', 'evaluaciones'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía rol base Profesor en catalog.ts sin requisito explícito de título/matrícula según contexto.',
  },
  {
    number: 33, code: 'AX-02-033', categoryId: '2.4',
    title: 'Instructor de fitness grupal',
    description: 'Conducción de clases colectivas, control de cupos, música BPM y asistencia de participantes.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.6', '1.7', '1.8', '1.9', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['classes:teach', 'reservas:checkin', 'asistencias:manage'],
    recommendedModules: ['gimnasio', 'agenda', 'reservas', 'asistencias', 'musica_bpm'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil dedicado de Instructor de fitness grupal.',
  },
  {
    number: 34, code: 'AX-02-034', categoryId: '2.4',
    title: 'Entrenador personal',
    description: 'Planificación 1:1 presencial u online, seguimiento de progresiones de fuerza y agenda de clientes propios.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.10', '1.9'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['workouts:create', 'clients:personal_roster', 'evaluations:physical', 'agenda:own'],
    recommendedModules: ['entrenamientos', 'ejercicios', 'gimnasio', 'fuerza', 'agenda', 'evaluaciones'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía rol Entrenador y perfil AX-01-100 Profesional Independiente, sin código AX-02-034.',
  },
  {
    number: 35, code: 'AX-02-035', categoryId: '2.4',
    title: 'Instructor de Pilates',
    description: 'Instructor certificado de Pilates Reformer, Mat o terapéutico preventivo (no clínico diagnóstico).',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.3', '1.6', '1.9', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['classes:teach', 'reservas:checkin', 'workouts:create', 'asistencias:manage'],
    recommendedModules: ['gimnasio', 'agenda', 'reservas', 'ejercicios', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Existía AX-01-015 Estudio de Pilates pero faltaba el perfil AX-02-035.',
  },
  {
    number: 36, code: 'AX-02-036', categoryId: '2.4',
    title: 'Instructor de yoga',
    description: 'Guía de sesiones de yoga, respiración y movilidad en estudios, clubes o programas corporativos.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.6', '1.8', '1.9', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['classes:teach', 'reservas:checkin', 'asistencias:manage'],
    recommendedModules: ['agenda', 'reservas', 'asistencias', 'gimnasio'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Existía AX-01-016 Estudio de Yoga pero faltaba el rol específico AX-02-036.',
  },
  {
    number: 37, code: 'AX-02-037', categoryId: '2.4',
    title: 'Instructor de ciclismo indoor',
    description: 'Conducción de sesiones de spinning/ciclismo indoor por zonas de cadencia, potencia y BPM.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.9', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['classes:teach', 'reservas:checkin', 'musica:bpm', 'asistencias:manage'],
    recommendedModules: ['gimnasio', 'musica_bpm', 'reservas', 'asistencias', 'entrenamientos'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Existía AX-01-017 Estudio de Indoor Cycling sin perfil AX-02-037.',
  },
  {
    number: 38, code: 'AX-02-038', categoryId: '2.4',
    title: 'Instructor de entrenamiento funcional',
    description: 'Instructor de circuitos funcionales, HIIT, CrossFit y estaciones cronometradas.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.1', '1.7', '1.9', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['classes:teach', 'workouts:create', 'timers:operate', 'asistencias:manage'],
    recommendedModules: ['entrenamientos', 'gimnasio', 'ejercicios', 'fuerza', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil específico de Instructor de entrenamiento funcional.',
  },
  {
    number: 39, code: 'AX-02-039', categoryId: '2.4',
    title: 'Supervisor de sala',
    description: 'Cuidado técnico de técnica segura en sala de pesas, orden de elementos y asistencia al socio.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.1', '1.7', '1.8', '1.9'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['gym:floor', 'checkin:qr', 'equipment:report', 'asistencias:manage'],
    recommendedModules: ['gimnasio', 'asistencias', 'ejercicios', 'mantenimiento'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Supervisor de sala.',
  },
  {
    number: 40, code: 'AX-02-040', categoryId: '2.4',
    title: 'Responsable de evaluación física',
    description: 'Ejecución estandarizada de tests físicos de campo y aptitud funcional (sin emitir diagnósticos clínicos).',
    baseRole: 'Preparador Físico', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.4', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    requiresLicense: true,
    permissions: ['evaluations:manage', 'evaluations:run', 'reports:physical'],
    recommendedModules: ['evaluaciones', 'fuerza', 'gimnasio', 'analitica'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía módulo evaluaciones, sin rol dedicado ni separación respecto a diagnóstico médico.',
  },

  // 2.5 Salud y rehabilitación (041-050)
  {
    number: 41, code: 'AX-02-041', categoryId: '2.5',
    title: 'Kinesiólogo responsable',
    description: 'Profesional matriculado a cargo del área de kinesiología, protocolos RTP y validación clínica kinésica.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.4', '1.7', '1.8', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['clinical:read', 'clinical:write', 'kinesiologia:manage', 'rtp:approve', 'medical_clearance:review'],
    recommendedModules: ['kinesiologia_rtp', 'salud_medica', 'personas', 'evaluaciones', 'agenda'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Cubierto genéricamente por Fisioterapeuta; faltaba jerarquía de Kinesiólogo responsable y matrícula obligatoria.',
    notes: 'Acceso clínico estricto. Sin diagnósticos automáticos ni reemplazo de criterio médico.',
  },
  {
    number: 42, code: 'AX-02-042', categoryId: '2.5',
    title: 'Kinesiólogo tratante',
    description: 'Kinesiólogo matriculado que ejecuta sesiones terapéuticas, evolución de lesiones y readaptación.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.9', '1.10'],
    scopeLevel: 'branch', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:write', 'kinesiologia:treat', 'rtp:update'],
    recommendedModules: ['kinesiologia_rtp', 'salud_medica', 'personas', 'agenda'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Parcial en Fisioterapeuta, sin distinción entre responsable y tratante.',
  },
  {
    number: 43, code: 'AX-02-043', categoryId: '2.5',
    title: 'Fisioterapeuta',
    description: 'Profesional matriculado de fisioterapia y terapia física para recuperación funcional y prevención.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.7', '1.8', '1.9', '1.10'],
    scopeLevel: 'branch', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:write', 'kinesiologia:treat'],
    recommendedModules: ['kinesiologia_rtp', 'salud_medica', 'personas', 'agenda'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Rol base Fisioterapeuta existente en catalog.ts; se formaliza con AX-02-043 y matrícula.',
  },
  {
    number: 44, code: 'AX-02-044', categoryId: '2.5',
    title: 'Médico deportólogo',
    description: 'Médico especialista en medicina del deporte habilitado para aptos médicos, historia clínica y alta competitiva.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.7', '1.8', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:write', 'medical:clearance', 'medical:prescribe_manual', 'emergency:lead'],
    recommendedModules: ['salud_medica', 'kinesiologia_rtp', 'personas', 'evaluaciones', 'sos'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Médico deportólogo ni matrícula obligatoria diferenciada.',
  },
  {
    number: 45, code: 'AX-02-045', categoryId: '2.5',
    title: 'Médico clínico',
    description: 'Médico clínico institucional responsable de evaluación general, certificados de aptitud y seguimiento clínico.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.8', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:write', 'medical:clearance'],
    recommendedModules: ['salud_medica', 'personas', 'documentacion', 'sos'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Médico clínico en la plataforma.',
  },
  {
    number: 46, code: 'AX-02-046', categoryId: '2.5',
    title: 'Enfermero de institución',
    description: 'Profesional de enfermería habilitado para primeros auxilios, control de botiquín, triage inicial y registro asistencial.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.7', '1.8', '1.9'],
    scopeLevel: 'branch', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:triage', 'emergency:respond', 'medical:first_aid'],
    recommendedModules: ['salud_medica', 'sos', 'personas', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Enfermero de institución.',
  },
  {
    number: 47, code: 'AX-02-047', categoryId: '2.5',
    title: 'Masoterapeuta',
    description: 'Especialista en masaje deportivo, descarga muscular y recuperación física (no emite diagnósticos médicos).',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.9', '1.10'],
    scopeLevel: 'branch', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['wellness:massage', 'agenda:own', 'recovery:log'],
    recommendedModules: ['bienestar_cabinas_terapias', 'recuperacion_wellness', 'agenda', 'reservas', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol de Masoterapeuta ni separación respecto de acceso clínico médico restringido.',
  },
  {
    number: 48, code: 'AX-02-048', categoryId: '2.5',
    title: 'Terapeuta ocupacional',
    description: 'Profesional matriculado de terapia ocupacional orientada a autonomía funcional, ergonomía y reeducación motriz.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.3', '1.4', '1.8', '1.9', '1.10'],
    scopeLevel: 'branch', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:write', 'rehab:occupational'],
    recommendedModules: ['kinesiologia_rtp', 'salud_medica', 'personas', 'agenda'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Terapeuta ocupacional.',
  },
  {
    number: 49, code: 'AX-02-049', categoryId: '2.5',
    title: 'Responsable de rehabilitación',
    description: 'Conducción de planes de readaptación y retorno al juego/actividad entre kinesiología y preparación física.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:write', 'rtp:approve', 'kinesiologia:manage'],
    recommendedModules: ['kinesiologia_rtp', 'salud_medica', 'evaluaciones', 'entrenamientos'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Responsable de rehabilitación.',
  },
  {
    number: 50, code: 'AX-02-050', categoryId: '2.5',
    title: 'Coordinador de equipo de salud',
    description: 'Coordinación interdisciplinaria de médicos, kinesiólogos, nutricionistas y psicólogos bajo confidencialidad clínica.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.8', '1.9'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:coordinate', 'clinical:audit_access', 'medical_clearance:review'],
    recommendedModules: ['salud_medica', 'kinesiologia_rtp', 'nutricion', 'psicologia_deportiva', 'personas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Coordinador de equipo de salud.',
  },

  // 2.6 Nutrición y bienestar (051-060)
  {
    number: 51, code: 'AX-02-051', categoryId: '2.6',
    title: 'Nutricionista deportivo',
    description: 'Licenciado/a en nutrición matriculado especializado en periodización nutricional y composición corporal.',
    baseRole: 'Nutricionista', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.7', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'nutrition:validate', 'nutrition:clinical_plan', 'allergies:validate'],
    recommendedModules: ['nutricion', 'salud_medica', 'personas', 'evaluaciones'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía rol base Nutricionista; se especializa con matrícula y validación explícita de alergias/menús.',
  },
  {
    number: 52, code: 'AX-02-052', categoryId: '2.6',
    title: 'Nutricionista clínico',
    description: 'Licenciado/a en nutrición habilitado para abordaje clínico individualizado, alergias alimentarias e intolerancias.',
    baseRole: 'Nutricionista', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.3', '1.4', '1.8', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'nutrition:validate', 'nutrition:clinical_plan', 'allergies:validate'],
    recommendedModules: ['nutricion', 'salud_medica', 'personas', 'documentacion'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía diferenciación entre Nutricionista deportivo y Nutricionista clínico.',
  },
  {
    number: 53, code: 'AX-02-053', categoryId: '2.6',
    title: 'Técnico en alimentación',
    description: 'Soporte técnico en rotulado, control de alérgenos declarados y estándares bromatológicos (sin prescripción clínica).',
    baseRole: 'Profesor', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.7', '1.9'],
    scopeLevel: 'branch', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['kitchen:hygiene', 'allergies:read_declared', 'menus:prepare'],
    recommendedModules: ['comedor_menus_alergias', 'comedor_cocina_viandas', 'inventario', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol no-clínico de Técnico en alimentación con restricción de acceso a historia clínica.',
  },
  {
    number: 54, code: 'AX-02-054', categoryId: '2.6',
    title: 'Responsable de comedor deportivo',
    description: 'Gestión de turnos de comedor, viandas de delegación, control de alergias declaradas y stock de insumos.',
    baseRole: 'Administrador', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.4', '1.7', '1.8', '1.9'],
    scopeLevel: 'branch', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['kitchen:manage', 'allergies:read_declared', 'menus:schedule', 'ops:inventory'],
    recommendedModules: ['comedor_menus_alergias', 'comedor_cocina_viandas', 'inventario', 'agenda', 'personas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Responsable de comedor deportivo.',
  },
  {
    number: 55, code: 'AX-02-055', categoryId: '2.6',
    title: 'Chef de cocina saludable',
    description: 'Elaboración de recetas y menús con valores estimados referenciales y trazabilidad de ingredientes declarados.',
    baseRole: 'Profesor', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.3', '1.6', '1.9'],
    scopeLevel: 'branch', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['menus:prepare', 'recipes:author_estimated', 'allergies:read_declared'],
    recommendedModules: ['comedor_menus_alergias', 'comedor_cocina_viandas', 'inventario', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Chef de cocina saludable con aviso obligatorio de fuente y estimación.',
  },
  {
    number: 56, code: 'AX-02-056', categoryId: '2.6',
    title: 'Asesor de hidratación',
    description: 'Educación en pautas generales de reposición hídrica en entrenamiento y campamentos (sin prescripción médica).',
    baseRole: 'Preparador Físico', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.2', '1.7', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['hydration:guide_non_clinical', 'workouts:assist'],
    recommendedModules: ['control_hidratacion_peso', 'termoregulacion_hidratacion', 'entrenamientos', 'evaluaciones'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Solo existía fórmula de reposición hídrica en Manual, sin perfil AX-02-056.',
  },
  {
    number: 57, code: 'AX-02-057', categoryId: '2.6',
    title: 'Psicólogo deportivo',
    description: 'Profesional matriculado en psicología del deporte con notas confidenciales estrictamente aisladas.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.7', '1.8', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'clinical_restricted', requiresLicense: true,
    permissions: ['clinical:read', 'clinical:write', 'psychology:confidential'],
    recommendedModules: ['psicologia_deportiva', 'salud_medica', 'personas', 'agenda'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía módulo psicologia_deportiva, sin rol específico ni matrícula obligatoria.',
  },
  {
    number: 58, code: 'AX-02-058', categoryId: '2.6',
    title: 'Especialista en sueño',
    description: 'Seguimiento de higiene del sueño, recuperación y hábitos de descanso para rendimiento y bienestar.',
    baseRole: 'Preparador Físico', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.3', '1.9', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['wellness:sleep_habits', 'evaluations:read_wellness'],
    recommendedModules: ['cronobiologia_sueno', 'recuperacion_wellness', 'evaluaciones', 'gps_cargas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Especialista en sueño.',
  },
  {
    number: 59, code: 'AX-02-059', categoryId: '2.6',
    title: 'Coach de bienestar',
    description: 'Acompañamiento en hábitos de actividad física, pausa activa y bienestar organizacional no clínico.',
    baseRole: 'Entrenador', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.2', '1.5', '1.6', '1.8', '1.9', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['wellness:coaching', 'classes:teach', 'surveys:read'],
    recommendedModules: ['gimnasio', 'noticias_internas', 'agenda', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Coach de bienestar.',
  },
  {
    number: 60, code: 'AX-02-060', categoryId: '2.6',
    title: 'Coordinador de hábitos saludables',
    description: 'Diseño de campañas preventivas, pausas activas y desafíos comunitarios de bienestar no clínico.',
    baseRole: 'Profesor', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.4', '1.5', '1.6', '1.8', '1.9'],
    scopeLevel: 'institution', clinicalAccessTier: 'wellness_non_clinical', requiresLicense: false,
    permissions: ['wellness:programs', 'feed:publish', 'events:coordinate'],
    recommendedModules: ['noticias_internas', 'agenda', 'asistencias', 'cursos_academicos'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Coordinador de hábitos saludables.',
  },

  // 2.7 Educación y capacitación (061-070)
  {
    number: 61, code: 'AX-02-061', categoryId: '2.7',
    title: 'Rector o director escolar',
    description: 'Máxima autoridad directiva de institución educativa o centro de formación oficial.',
    baseRole: 'Presidente', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.4', '1.5'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', requiresLicense: true,
    canApproveOnboarding: true, canApproveMinors: true, minorSafeguardingRole: true,
    permissions: ['org:manage', 'education:curriculum', 'education:certificates', 'minors:safeguarding', 'memberships:approve'],
    recommendedModules: ['dashboard', 'personas', 'cursos_academicos', 'portal_familias', 'documentacion', 'reportes'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil formal de Rector o director escolar.',
  },
  {
    number: 62, code: 'AX-02-062', categoryId: '2.7',
    title: 'Secretario académico',
    description: 'Gestión de actas, legajos académicos, matrículas, equivalencias y emisión de certificados.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.4', '1.5'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['education:records', 'education:certificates', 'documents:verify', 'memberships:approve'],
    recommendedModules: ['inscripciones', 'documentacion', 'cursos_academicos', 'personas', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Secretario académico.',
  },
  {
    number: 63, code: 'AX-02-063', categoryId: '2.7',
    title: 'Coordinador pedagógico',
    description: 'Acompañamiento didáctico de docentes, planificación curricular y seguimiento de cohortes educativas.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.4', '1.5', '1.6'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: false, canApproveMinors: false,
    permissions: ['education:curriculum', 'education:review_plans', 'evaluations:academic'],
    recommendedModules: ['planificaciones', 'cursos_academicos', 'evaluaciones', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Coordinador pedagógico.',
  },
  {
    number: 64, code: 'AX-02-064', categoryId: '2.7',
    title: 'Docente titular',
    description: 'Profesor titular de cátedra, materia o curso con carga de asistencia, contenidos y calificaciones.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.4', '1.5', '1.6'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none', requiresLicense: true,
    permissions: ['education:teach', 'education:grades', 'asistencias:manage', 'evaluations:run'],
    recommendedModules: ['cursos_academicos', 'asistencias', 'evaluaciones', 'planificaciones', 'mensajeria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol específico de Docente titular.',
  },
  {
    number: 65, code: 'AX-02-065', categoryId: '2.7',
    title: 'Docente auxiliar',
    description: 'Acompañante de cátedra o taller, apoyo en prácticas, toma de asistencia y seguimiento de alumnos.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.4', '1.5', '1.6'],
    scopeLevel: 'group', clinicalAccessTier: 'none',
    permissions: ['education:assist', 'asistencias:manage'],
    recommendedModules: ['cursos_academicos', 'asistencias', 'entrenamientos'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Docente auxiliar.',
  },
  {
    number: 66, code: 'AX-02-066', categoryId: '2.7',
    title: 'Tutor educativo',
    description: 'Acompañamiento académico, orientación de trayectoria estudiantil y articulación con familias.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.4', '1.5'],
    scopeLevel: 'group', clinicalAccessTier: 'none', minorSafeguardingRole: true,
    permissions: ['education:tutoring', 'family:communicate', 'asistencias:view'],
    recommendedModules: ['personas', 'portal_familias', 'cursos_academicos', 'mensajeria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Tutor educativo.',
  },
  {
    number: 67, code: 'AX-02-067', categoryId: '2.7',
    title: 'Preceptor o inspector',
    description: 'Control diario de asistencia, convivencia escolar, autorizaciones de retiro de menores y comunicación operativa.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.4', '1.8'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', minorSafeguardingRole: true, canApproveMinors: false,
    permissions: ['asistencias:manage', 'minors:pickups_verify', 'family:notify', 'disciplinary:log'],
    recommendedModules: ['asistencias', 'portal_familias', 'personas', 'mensajeria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Preceptor o inspector.',
  },
  {
    number: 68, code: 'AX-02-068', categoryId: '2.7',
    title: 'Instructor de capacitación',
    description: 'Facilitador de cursos, certificaciones técnicas, talleres profesionales y clínicas prácticas.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.5', '1.4', '1.9', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none',
    permissions: ['training:deliver', 'evaluations:competency', 'asistencias:manage'],
    recommendedModules: ['cursos_academicos', 'asistencias', 'evaluaciones', 'documentacion'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Instructor de capacitación.',
  },
  {
    number: 69, code: 'AX-02-069', categoryId: '2.7',
    title: 'Diseñador instruccional',
    description: 'Estructuración de programas de estudio, guías pedagógicas, rúbricas y recursos formativos.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.4', '1.5', '1.9'],
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    permissions: ['education:curriculum', 'content:author'],
    recommendedModules: ['cursos_academicos', 'planificaciones', 'biblioteca_ejercicios'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Diseñador instruccional.',
  },
  {
    number: 70, code: 'AX-02-070', categoryId: '2.7',
    title: 'Evaluador de competencias',
    description: 'Evaluación objetiva de exámenes prácticos, acreditaciones y mesas evaluadoras de capacitación.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.4', '1.5', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none', requiresLicense: true,
    permissions: ['evaluations:competency', 'education:certificates_approve'],
    recommendedModules: ['evaluaciones', 'cursos_academicos', 'documentacion'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Evaluador de competencias.',
  },

  // 2.8 Arte, cultura y recreación (071-080)
  {
    number: 71, code: 'AX-02-071', categoryId: '2.8',
    title: 'Director artístico',
    description: 'Conducción creativa, programación de elencos, muestras y dirección general de academias culturales.',
    baseRole: 'Director Técnico (DT)', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.6', '1.4', '1.8'],
    scopeLevel: 'institution', clinicalAccessTier: 'none', canApproveOnboarding: true,
    permissions: ['culture:direct', 'events:schedule', 'classes:manage', 'roster:manage'],
    recommendedModules: ['agenda', 'planificaciones', 'reservas', 'personas', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Solo existía texto en buildAdaptedRolesForSector (1.6) sin perfil AX-02-071.',
  },
  {
    number: 72, code: 'AX-02-072', categoryId: '2.8',
    title: 'Coreógrafo',
    description: 'Creación y montaje de coreografías, ensayos por grupo y preparación escénica.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.6', '1.1', '1.4'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none',
    permissions: ['culture:choreography', 'workouts:create', 'asistencias:manage'],
    recommendedModules: ['entrenamientos', 'musica_bpm', 'agenda', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Coreógrafo.',
  },
  {
    number: 73, code: 'AX-02-073', categoryId: '2.8',
    title: 'Maestro de danza',
    description: 'Enseñanza técnica de estilos de danza, control de asistencia y progreso por nivel.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.6', '1.4', '1.8', '1.10'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none',
    permissions: ['classes:teach', 'asistencias:manage', 'evaluations:artistic'],
    recommendedModules: ['agenda', 'asistencias', 'reservas', 'musica_bpm', 'evaluaciones'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Maestro de danza.',
  },
  {
    number: 74, code: 'AX-02-074', categoryId: '2.8',
    title: 'Director musical',
    description: 'Dirección de ensambles, orquestas, coros y programación de repertorios y presentaciones.',
    baseRole: 'Director Técnico (DT)', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.6', '1.4', '1.8'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none',
    permissions: ['culture:music_direct', 'events:schedule', 'asistencias:manage'],
    recommendedModules: ['agenda', 'reservas', 'planificaciones', 'musica_bpm'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Director musical.',
  },
  {
    number: 75, code: 'AX-02-075', categoryId: '2.8',
    title: 'Profesor de instrumento',
    description: 'Docente de práctica instrumental individual o grupal, asignación de aulas y evaluaciones técnicas.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.6', '1.4', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none',
    permissions: ['classes:teach', 'reservas:room', 'asistencias:manage'],
    recommendedModules: ['agenda', 'reservas', 'asistencias', 'evaluaciones'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Profesor de instrumento.',
  },
  {
    number: 76, code: 'AX-02-076', categoryId: '2.8',
    title: 'Director de teatro',
    description: 'Conducción de talleres de teatro, puesta en escena, elencos y ensayos institucionales.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.6', '1.4', '1.8'],
    scopeLevel: 'discipline', clinicalAccessTier: 'none',
    permissions: ['culture:theater_direct', 'events:schedule', 'asistencias:manage'],
    recommendedModules: ['agenda', 'reservas', 'asistencias', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Director de teatro.',
  },
  {
    number: 77, code: 'AX-02-077', categoryId: '2.8',
    title: 'Tallerista cultural',
    description: 'Coordinación de talleres de artes plásticas, cerámica, idiomas, circo o expresión comunitaria.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.6', '1.4', '1.8', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none',
    permissions: ['classes:teach', 'asistencias:manage'],
    recommendedModules: ['agenda', 'asistencias', 'reservas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Tallerista cultural.',
  },
  {
    number: 78, code: 'AX-02-078', categoryId: '2.8',
    title: 'Coordinador de campamento',
    description: 'Dirección logística de colonias de vacaciones y campamentos con control de grupos, autorizaciones y retiros.',
    baseRole: 'Director Técnico (DT)', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.7', '1.8', '1.10', '1.1', '1.4'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', minorSafeguardingRole: true, canApproveMinors: false,
    permissions: ['camp:coordinate', 'minors:pickups_verify', 'asistencias:manage', 'emergency:respond'],
    recommendedModules: ['portal_familias', 'asistencias', 'agenda', 'sos', 'personas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Existían perfiles AX-01-098/099 pero faltaba el perfil AX-02-078.',
  },
  {
    number: 79, code: 'AX-02-079', categoryId: '2.8',
    title: 'Guía de actividades al aire libre',
    description: 'Guía habilitado para trekking, kayak, montaña, cicloturismo y salidas con protocolos de seguridad y SOS.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.7', '1.8', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none', requiresLicense: true,
    permissions: ['outdoor:guide', 'emergency:respond', 'asistencias:manage'],
    recommendedModules: ['sos', 'agenda', 'asistencias', 'reservas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Guía de actividades al aire libre.',
  },
  {
    number: 80, code: 'AX-02-080', categoryId: '2.8',
    title: 'Responsable de recreación',
    description: 'Organización de jornadas recreativas, juegos infantiles, actividades integradoras y animación grupal.',
    baseRole: 'Profesor', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.8', '1.10', '1.1', '1.4', '1.6'],
    scopeLevel: 'branch', clinicalAccessTier: 'none', minorSafeguardingRole: true,
    permissions: ['recreation:coordinate', 'asistencias:manage', 'events:schedule'],
    recommendedModules: ['agenda', 'asistencias', 'noticias_internas', 'portal_familias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Responsable de recreación.',
  },

  // 2.9 Soporte operativo y técnico (081-090)
  {
    number: 81, code: 'AX-02-081', categoryId: '2.9',
    title: 'Responsable de mantenimiento',
    description: 'Planificación preventiva y correctiva de instalaciones, canchas, piletas, climatización y edificios.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'branch', clinicalAccessTier: 'none',
    permissions: ['ops:maintenance', 'facilities:manage', 'tickets:resolve'],
    recommendedModules: ['mantenimiento', 'inventario', 'sedes', 'agenda'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía módulo mantenimiento sin perfil AX-02-081 ni permisos acotados.',
  },
  {
    number: 82, code: 'AX-02-082', categoryId: '2.9',
    title: 'Encargado de instalaciones',
    description: 'Apertura, cierre, preparación de canchas/salas, control de iluminación y recepción de turnos en predio.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.2', '1.4', '1.6', '1.7', '1.8'],
    scopeLevel: 'branch', clinicalAccessTier: 'none',
    permissions: ['facilities:operate', 'reservas:checkin', 'ops:maintenance_report'],
    recommendedModules: ['reservas', 'mantenimiento', 'agenda', 'asistencias'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Encargado de instalaciones.',
  },
  {
    number: 83, code: 'AX-02-083', categoryId: '2.9',
    title: 'Técnico de equipamiento',
    description: 'Calibración, reparación y seguridad técnica de máquinas de gimnasio, ergómetros, sensores y material deportivo.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.2', '1.1', '1.3', '1.7'],
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    permissions: ['equipment:calibrate', 'ops:maintenance', 'ops:inventory'],
    recommendedModules: ['gimnasio', 'mantenimiento', 'inventario'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Técnico de equipamiento.',
  },
  {
    number: 84, code: 'AX-02-084', categoryId: '2.9',
    title: 'Responsable de higiene y seguridad',
    description: 'Inspecciones de seguridad, protocolos SOS/evacuación, matafuegos, DEA, bioseguridad y habilitaciones.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none', requiresLicense: true,
    permissions: ['safety:inspect', 'emergency:manage', 'documents:safety', 'audit:read'],
    recommendedModules: ['sos', 'mantenimiento', 'documentacion', 'auditoria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Existían alertas SOS pero faltaba el perfil AX-02-084 con matrícula de Higiene y Seguridad.',
  },
  {
    number: 85, code: 'AX-02-085', categoryId: '2.9',
    title: 'Coordinador de transporte',
    description: 'Logística de traslados, giras deportivas, listas de pasajeros, choferes y control de autorizaciones de viaje.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ['1.1', '1.4', '1.7', '1.8', '1.10'],
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    permissions: ['transport:coordinate', 'minors:travel_check', 'competitions:logistics'],
    recommendedModules: ['logistica', 'viajes_giras', 'portal_familias', 'agenda'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existían módulos logistica y viajes_giras sin rol específico AX-02-085.',
  },
  {
    number: 86, code: 'AX-02-086', categoryId: '2.9',
    title: 'Responsable de inventario técnico',
    description: 'Control de stock de indumentaria, pelotas, materiales didácticos, entregas con firma y reposición.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    permissions: ['ops:inventory', 'equipment:assign'],
    recommendedModules: ['inventario', 'tienda', 'logistica'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía módulo inventario, sin rol específico AX-02-086.',
  },
  {
    number: 87, code: 'AX-02-087', categoryId: '2.9',
    title: 'Operador audiovisual',
    description: 'Captura de video de entrenamientos/partidos, transmisión streaming, fotografía y archivo multimedia institucional.',
    baseRole: 'Entrenador', roleGroup: 'Profesores & Cuerpo Técnico', profileKind: 'Cuerpo Técnico',
    compatibleSectors: ['1.1', '1.5', '1.6', '1.8'],
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    permissions: ['media:upload', 'video:capture', 'feed:media_assist'],
    recommendedModules: ['video_analisis', 'noticias_internas', 'streaming'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Operador audiovisual.',
  },
  {
    number: 88, code: 'AX-02-088', categoryId: '2.9',
    title: 'Soporte tecnológico',
    description: 'Soporte técnico de dispositivos SmartQR, sensores, redes, cuentas de acceso y mesas de ayuda.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    permissions: ['it:support', 'devices:manage', 'checkin:qr_troubleshoot'],
    recommendedModules: ['mensajeria', 'asistencias', 'gimnasio', 'documentacion'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Soporte tecnológico (acotado sin acceso clínico).',
  },
  {
    number: 89, code: 'AX-02-089', categoryId: '2.9',
    title: 'Auditor interno',
    description: 'Revisión de cumplimiento, trazabilidad de auditoría, control interno de pagos y permisos sin alteración clínica.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    permissions: ['audit:read', 'reports:compliance', 'finance:audit_readonly'],
    recommendedModules: ['auditoria', 'reportes', 'tesoreria', 'facturacion'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía módulo auditoria pero no un perfil de Auditor interno de solo revisión.',
  },
  {
    number: 90, code: 'AX-02-090', categoryId: '2.9',
    title: 'Responsable de protección de menores',
    description: 'Oficial de salvaguarda (Safeguarding Officer): verifica consentimientos, retiros autorizados, privacidad de menores y protocolos.',
    baseRole: 'Administrador', roleGroup: 'Jefes & Alta Dirección', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'institution', clinicalAccessTier: 'none',
    minorSafeguardingRole: true, canApproveOnboarding: true, canApproveMinors: true,
    permissions: ['minors:safeguarding', 'minors:audit_pii', 'minors:authorizations', 'minors:verify_guardian', 'audit:read'],
    recommendedModules: ['portal_familias', 'personas', 'aprobacion_usuarios', 'documentacion', 'auditoria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol específico de Responsable de protección de menores ni permisos dedicados de salvaguarda.',
  },

  // 2.10 Familias, comunidad y externos (091-100)
  {
    number: 91, code: 'AX-02-091', categoryId: '2.10',
    title: 'Tutor legal',
    description: 'Padre, madre o tutor legal acreditado de menores: firma consentimientos, gestiona retiros y visualiza estado de sus representados.',
    baseRole: 'Usuario general', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Padre/Tutor',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'self_family', clinicalAccessTier: 'none',
    minorSafeguardingRole: true, canApproveMinors: true,
    permissions: ['family:guardian', 'minors:sign_consent', 'minors:manage_pickups', 'family:payments'],
    recommendedModules: ['portal_familias', 'cuotas', 'mensajeria', 'agenda', 'noticias_internas'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía FamilyLinkRecord y FamiliesUnifiedPanel, sin perfil tipificado AX-02-091 en catálogo de roles.',
  },
  {
    number: 92, code: 'AX-02-092', categoryId: '2.10',
    title: 'Adulto responsable autorizado',
    description: 'Familiar o persona mayor autorizada por el tutor legal para retirar menores o asistir en traslados.',
    baseRole: 'Usuario general', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Padre/Tutor',
    compatibleSectors: ['1.1', '1.4', '1.6', '1.7', '1.8', '1.10'],
    scopeLevel: 'self_family', clinicalAccessTier: 'none',
    minorSafeguardingRole: true,
    permissions: ['family:pickup_authorized', 'qr:pickup_pass'],
    recommendedModules: ['portal_familias', 'agenda', 'mensajeria'],
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía lista pickupContacts en FamilyLinkRecord pero no como cuenta/rol AX-02-092.',
  },
  {
    number: 93, code: 'AX-02-093', categoryId: '2.10',
    title: 'Delegado de equipo',
    description: 'Referente organizativo de plantel o categoría para planillas, indumentaria, horarios y coordinación de viajes.',
    baseRole: 'Usuario general', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Deportista',
    compatibleSectors: ['1.1', '1.8', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none',
    permissions: ['team:delegate', 'agenda:team', 'competitions:roster_view', 'mensajeria:group'],
    recommendedModules: ['competencias', 'agenda', 'viajes_giras', 'mensajeria', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Delegado de equipo.',
  },
  {
    number: 94, code: 'AX-02-094', categoryId: '2.10',
    title: 'Capitán o referente de grupo',
    description: 'Deportista o participante referente del grupo con acceso a agenda grupal, comunicados y confirmación de asistencia.',
    baseRole: 'Atleta/Deportista', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Deportista',
    compatibleSectors: ['1.1', '1.2', '1.6', '1.7', '1.8', '1.10'],
    scopeLevel: 'group', clinicalAccessTier: 'none',
    permissions: ['athlete:self', 'team:captain_communications', 'agenda:team'],
    recommendedModules: ['mi_perfil', 'entrenamientos', 'agenda', 'mensajeria', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía rol específico de Capitán o referente de grupo.',
  },
  {
    number: 95, code: 'AX-02-095', categoryId: '2.10',
    title: 'Voluntario',
    description: 'Colaborador voluntario para eventos, torneos, jornadas comunitarias o campamentos con acceso acotado.',
    baseRole: 'Usuario general', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Deportista',
    compatibleSectors: ['1.1', '1.6', '1.7', '1.8', '1.10'],
    scopeLevel: 'external', clinicalAccessTier: 'none', requiresExpiration: false,
    permissions: ['events:volunteer', 'checkin:assist', 'agenda:view'],
    recommendedModules: ['agenda', 'asistencias', 'mensajeria', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Voluntario.',
  },
  {
    number: 96, code: 'AX-02-096', categoryId: '2.10',
    title: 'Socio colaborador',
    description: 'Miembro adherente o benefactor que participa de la comunidad, beneficios, eventos y noticias sin rol competitivo.',
    baseRole: 'Cliente', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Socio Gym',
    compatibleSectors: ['1.1', '1.6', '1.8', '1.10'],
    scopeLevel: 'self_family', clinicalAccessTier: 'none',
    permissions: ['member:community', 'benefits:access', 'events:rsvp'],
    recommendedModules: ['noticias_internas', 'cuotas', 'beneficios', 'agenda', 'tienda'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Socio colaborador.',
  },
  {
    number: 97, code: 'AX-02-097', categoryId: '2.10',
    title: 'Proveedor externo',
    description: 'Prestador externo de mantenimiento, equipamiento, indumentaria o transporte con acceso delimitado por orden.',
    baseRole: 'Usuario general', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Directivo / Admin',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'external', clinicalAccessTier: 'none',
    permissions: ['vendor:portal', 'tickets:assigned_view', 'agenda:delivery'],
    recommendedModules: ['mantenimiento', 'inventario', 'logistica', 'mensajeria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Proveedor externo.',
  },
  {
    number: 98, code: 'AX-02-098', categoryId: '2.10',
    title: 'Profesional derivante',
    description: 'Médico, kinesiólogo o especialista externo que deriva un paciente/atleta y consulta resúmenes autorizados de evolución.',
    baseRole: 'Fisioterapeuta', roleGroup: 'Salud & Ciencias del Deporte', profileKind: 'Staff Salud',
    compatibleSectors: ['1.1', '1.3', '1.4', '1.9', '1.10'],
    scopeLevel: 'external', clinicalAccessTier: 'derived_readonly', requiresLicense: true,
    permissions: ['clinical:referral_readonly', 'rtp:summary_view'],
    recommendedModules: ['kinesiologia_rtp', 'salud_medica', 'mensajeria'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Profesional derivante ni nivel de acceso clínico derivado solo lectura.',
  },
  {
    number: 99, code: 'AX-02-099', categoryId: '2.10',
    title: 'Observador autorizado',
    description: 'Auditor invitado, scout externo, autoridad federativa o inspector habilitado en modo solo lectura acotado.',
    baseRole: 'Usuario general', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Deportista',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'external', clinicalAccessTier: 'none',
    permissions: ['observer:readonly', 'competitions:view', 'reports:public_view'],
    recommendedModules: ['competencias', 'agenda', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de Observador autorizado.',
  },
  {
    number: 100, code: 'AX-02-100', categoryId: '2.10',
    title: 'Usuario invitado temporal',
    description: 'Pase de prueba, visitante diario o participante eventual con fecha de expiración obligatoria.',
    baseRole: 'Usuario general', roleGroup: 'Deportistas, Clientes & Usuarios', profileKind: 'Socio Gym',
    compatibleSectors: ALL_SECTORS,
    scopeLevel: 'external', clinicalAccessTier: 'none', requiresExpiration: true,
    permissions: ['guest:temporary_pass', 'checkin:qr_temp', 'agenda:view'],
    recommendedModules: ['agenda', 'asistencias', 'noticias_internas'],
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil temporal con fecha de expiración obligatoria (expiresAtISO).',
    notes: 'Requiere fecha de vencimiento explícita (expiresAtISO); acceso bloqueado automáticamente al expirar.',
  },
];

const CATEGORY_MAP: Record<Ax02RoleCategoryId, Ax02RoleCategoryMeta> = Object.fromEntries(
  ATHLONIX_ROLE_CATEGORIES.map((c) => [c.id, c])
) as Record<Ax02RoleCategoryId, Ax02RoleCategoryMeta>;

export const ATHLONIX_ROLE_PROFILES: Ax02RoleProfile[] = RAW_AX02_SEEDS.map((seed) => {
  const cat = CATEGORY_MAP[seed.categoryId];
  return {
    id: seed.code,
    number: seed.number,
    code: seed.code,
    categoryId: seed.categoryId,
    categoryName: cat.name,
    title: seed.title,
    description: seed.description,
    active: true,
    baseRole: seed.baseRole,
    roleGroup: seed.roleGroup,
    profileKind: seed.profileKind,
    compatibleSectors: seed.compatibleSectors,
    scopeLevel: seed.scopeLevel,
    clinicalAccessTier: seed.clinicalAccessTier,
    requiresLicense: Boolean(seed.requiresLicense),
    requiresExpiration: Boolean(seed.requiresExpiration),
    minorSafeguardingRole: Boolean(seed.minorSafeguardingRole),
    canApproveOnboarding: Boolean(seed.canApproveOnboarding),
    canApproveMinors: Boolean(seed.canApproveMinors),
    permissions: seed.permissions,
    recommendedModules: seed.recommendedModules,
    auditBaseline: seed.auditBaseline,
    auditEvidence: seed.auditEvidence,
    notes: seed.notes,
  };
});

export const ATHLONIX_ROLE_BY_ID: Record<string, Ax02RoleProfile> = Object.fromEntries(
  ATHLONIX_ROLE_PROFILES.map((r) => [r.id, r])
);

export function getAx02RoleProfile(roleCode?: string | null): Ax02RoleProfile | null {
  if (!roleCode) return null;
  const clean = roleCode.trim().toUpperCase();
  if (ATHLONIX_ROLE_BY_ID[clean]) return ATHLONIX_ROLE_BY_ID[clean];
  const byTitle = ATHLONIX_ROLE_PROFILES.find(
    (r) => r.title.toLowerCase() === roleCode.trim().toLowerCase()
  );
  return byTitle || null;
}

export function getAx02RolesByCategory(categoryId: Ax02RoleCategoryId): Ax02RoleProfile[] {
  return ATHLONIX_ROLE_PROFILES.filter((r) => r.categoryId === categoryId);
}

export function getAx02RolesForSector(
  sectorId: AthlonixSectorId,
  overrides?: Record<string, { active?: boolean; title?: string; notes?: string }>
): Ax02RoleProfile[] {
  return ATHLONIX_ROLE_PROFILES.filter((r) => {
    const ov = overrides?.[r.id];
    const isActive = ov?.active !== undefined ? ov.active : r.active;
    return isActive && r.compatibleSectors.includes(sectorId);
  }).map((r) => {
    const ov = overrides?.[r.id];
    if (!ov) return r;
    return {
      ...r,
      title: ov.title || r.title,
      notes: ov.notes ?? r.notes,
      active: ov.active ?? r.active,
    };
  });
}

export function isAx02ClinicalAuthorized(roleCode?: string | null, baseRole?: SportProRole): boolean {
  if (roleCode) {
    const prof = getAx02RoleProfile(roleCode);
    if (prof) {
      // Strictly clinical health roles or leadership governance; explicitly blocks non-clinical wellness/kitchen roles (AX-02-053..056, 058..060)
      return prof.clinicalAccessTier === 'clinical_restricted';
    }
  }
  return baseRole === 'Nutricionista' || baseRole === 'Fisioterapeuta' || baseRole === 'Superadmin';
}

export function inferDefaultAx02RoleForBaseRole(
  baseRole: SportProRole,
  sectorId?: AthlonixSectorId
): Ax02RoleProfile {
  const candidates = ATHLONIX_ROLE_PROFILES.filter(
    (r) => r.baseRole === baseRole && (!sectorId || r.compatibleSectors.includes(sectorId))
  );
  if (candidates.length > 0) return candidates[0];
  const fallback = ATHLONIX_ROLE_PROFILES.find((r) => r.baseRole === baseRole);
  return fallback || ATHLONIX_ROLE_PROFILES[10]; // AX-02-011 Administrador institucional
}

export function getAx02AuditSummary() {
  const existente = ATHLONIX_ROLE_PROFILES.filter((r) => r.auditBaseline === 'EXISTENTE').length;
  const parcial = ATHLONIX_ROLE_PROFILES.filter((r) => r.auditBaseline === 'PARCIAL').length;
  const faltante = ATHLONIX_ROLE_PROFILES.filter((r) => r.auditBaseline === 'FALTANTE').length;
  return {
    total: ATHLONIX_ROLE_PROFILES.length,
    categoriesCount: ATHLONIX_ROLE_CATEGORIES.length,
    existente,
    parcial,
    faltante,
    implementedNow: ATHLONIX_ROLE_PROFILES.length,
  };
}
