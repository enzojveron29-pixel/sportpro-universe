import type { Institution, RoleGroup, SportProRole } from '../types/sportpro.ts';
import {
  type Ax02ClinicalTier,
  type Ax02ScopeLevel,
  getAx02RolesForSector,
  inferDefaultAx02RoleForBaseRole,
} from './athlonixRoleCatalog.ts';

export type AthlonixSectorId =
  | '1.1'
  | '1.2'
  | '1.3'
  | '1.4'
  | '1.5'
  | '1.6'
  | '1.7'
  | '1.8'
  | '1.9'
  | '1.10';

export type AuditClassification = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type OrgClinicalScope = 'none' | 'wellness' | 'clinical_restricted';

export type OrgMinorProtection = 'optional' | 'required_for_minors' | 'primary_minor_scope';

export interface AthlonixSectorMeta {
  id: AthlonixSectorId;
  code: string;
  name: string;
  description: string;
  accentColor: string;
  defaultPlan: Institution['plan'];
  branchTerm: 'Sede' | 'Sucursal' | 'Consultorio' | 'Campus' | 'Centro' | 'Establecimiento';
  memberLabel: string;
  memberPlural: string;
  disciplineLabel: string;
  groupLabel: string;
  clinicalScope: OrgClinicalScope;
  minorProtectionDefault: OrgMinorProtection;
  recommendedModules: string[];
}

export interface AdaptedRoleOption {
  baseRole: SportProRole;
  ax02Code?: string;
  displayLabel: string;
  description?: string;
  group: RoleGroup;
  isClinical?: boolean;
  clinicalAccessTier?: Ax02ClinicalTier;
  scopeLevel?: Ax02ScopeLevel;
  canApproveOnboarding?: boolean;
  canApproveMinors?: boolean;
  minorSafeguardingRole?: boolean;
  requiresLicense?: boolean;
  requiresExpiration?: boolean;
}

export interface AdaptiveOnboardingField {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'number' | 'select' | 'boolean';
  required?: boolean;
  options?: string[];
  helpText?: string;
}

export interface AthlonixOrgProfile {
  id: string; // e.g. 'AX-01-001'
  number: number; // 1..100
  code: string; // 'AX-01-001'
  sectorId: AthlonixSectorId;
  sectorName: string;
  title: string;
  description: string;
  active: boolean;
  planSuggested: Institution['plan'];
  branchTerm: AthlonixSectorMeta['branchTerm'];
  supportsMultiBranch: boolean;
  memberLabel: string;
  memberPlural: string;
  disciplineLabel: string;
  groupLabel: string;
  clinicalScope: OrgClinicalScope;
  minorProtectionDefault: OrgMinorProtection;
  defaultDisciplinesOrServices: string[];
  defaultCategories: string[];
  recommendedModules: string[];
  adaptedRoles: AdaptedRoleOption[];
  adaptiveFields: AdaptiveOnboardingField[];
  auditBaseline: AuditClassification;
  auditEvidence: string;
  notes?: string;
}

export const ATHLONIX_SECTORS: AthlonixSectorMeta[] = [
  {
    id: '1.1',
    code: 'SEC-DEP',
    name: 'Clubes y organizaciones deportivas',
    description: 'Clubes barriales, profesionales, asociaciones, federaciones, ligas y academias deportivas.',
    accentColor: '#C83246',
    defaultPlan: 'Pro Club',
    branchTerm: 'Sede',
    memberLabel: 'Deportista',
    memberPlural: 'Deportistas',
    disciplineLabel: 'Disciplina',
    groupLabel: 'Categoría / Plantel',
    clinicalScope: 'wellness',
    minorProtectionDefault: 'required_for_minors',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'entrenamiento', 'asistencia_avanzada', 'tesoreria', 'familia'],
  },
  {
    id: '1.2',
    code: 'SEC-FIT',
    name: 'Gimnasios y negocios de fitness',
    description: 'Salas de musculación, estudios boutique, Cross Training, Pilates, yoga, spinning y cadenas.',
    accentColor: '#3B7DDD',
    defaultPlan: 'Smart Gym',
    branchTerm: 'Sucursal',
    memberLabel: 'Socio / Alumno',
    memberPlural: 'Socios / Alumnos',
    disciplineLabel: 'Actividad / Modalidad',
    groupLabel: 'Turno / Clase',
    clinicalScope: 'wellness',
    minorProtectionDefault: 'required_for_minors',
    recommendedModules: ['dashboard', 'smart_gym', 'turnos', 'personas', 'inscripcion_integral', 'tesoreria', 'planes'],
  },
  {
    id: '1.3',
    code: 'SEC-SAL',
    name: 'Salud, rehabilitación y bienestar',
    description: 'Kinesiología, nutrición deportiva, medicina deportiva, psicología, rehabilitación y bienestar integral.',
    accentColor: '#2E8B6D',
    defaultPlan: 'Academia Elite',
    branchTerm: 'Consultorio',
    memberLabel: 'Paciente / Usuario',
    memberPlural: 'Pacientes / Usuarios',
    disciplineLabel: 'Especialidad / Servicio',
    groupLabel: 'Agenda / Cohorte',
    clinicalScope: 'clinical_restricted',
    minorProtectionDefault: 'required_for_minors',
    recommendedModules: ['dashboard', 'ficha_medica', 'kinesiologia_rtp', 'nutricion', 'psicologia', 'turnos', 'personas'],
  },
  {
    id: '1.4',
    code: 'SEC-EDU',
    name: 'Educación formal',
    description: 'Jardines maternales, escuelas primarias, secundarias, terciarios, universidades y campus.',
    accentColor: '#C68A32',
    defaultPlan: 'Universe Enterprise',
    branchTerm: 'Establecimiento',
    memberLabel: 'Estudiante / Alumno',
    memberPlural: 'Estudiantes / Alumnos',
    disciplineLabel: 'Nivel / Orientación',
    groupLabel: 'Sala / Curso / Año',
    clinicalScope: 'wellness',
    minorProtectionDefault: 'primary_minor_scope',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'familia', 'asistencia_avanzada', 'noticias', 'emergencias'],
  },
  {
    id: '1.5',
    code: 'SEC-CAP',
    name: 'Capacitación y formación profesional',
    description: 'Institutos laborales, academias de entrenadores, árbitros, certificaciones y campus virtuales.',
    accentColor: '#735EC2',
    defaultPlan: 'Academia Elite',
    branchTerm: 'Campus',
    memberLabel: 'Cursante / Profesional',
    memberPlural: 'Cursantes / Profesionales',
    disciplineLabel: 'Programa / Trayecto',
    groupLabel: 'Cohorte / Comisión',
    clinicalScope: 'none',
    minorProtectionDefault: 'optional',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'planificacion', 'evaluaciones', 'noticias', 'tesoreria'],
  },
  {
    id: '1.6',
    code: 'SEC-ART',
    name: 'Arte, cultura y expresión',
    description: 'Danza, música, teatro, artes visuales, circo, canto, audiovisual y festivales culturales.',
    accentColor: '#B54B74',
    defaultPlan: 'Academia Elite',
    branchTerm: 'Centro',
    memberLabel: 'Participante / Alumno',
    memberPlural: 'Participantes / Alumnos',
    disciplineLabel: 'Taller / Disciplina',
    groupLabel: 'Nivel / Ensamble',
    clinicalScope: 'none',
    minorProtectionDefault: 'required_for_minors',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'turnos', 'familia', 'eventos', 'noticias'],
  },
  {
    id: '1.7',
    code: 'SEC-AGU',
    name: 'Agua, naturaleza y aventura',
    description: 'Natatorios, remo, buceo, surf, escalada, turismo aventura, trekking, campamentos e hípica.',
    accentColor: '#2B8499',
    defaultPlan: 'Pro Club',
    branchTerm: 'Sede',
    memberLabel: 'Participante / Atleta',
    memberPlural: 'Participantes / Atletas',
    disciplineLabel: 'Actividad / Nivel',
    groupLabel: 'Grupo / Expedición',
    clinicalScope: 'wellness',
    minorProtectionDefault: 'required_for_minors',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'emergencias', 'familia', 'turnos', 'inventario'],
  },
  {
    id: '1.8',
    code: 'SEC-PUB',
    name: 'Organizaciones públicas y comunitarias',
    description: 'Direcciones municipales, secretarías, polideportivos, centros vecinales, programas sociales y ONGs.',
    accentColor: '#3B7DDD',
    defaultPlan: 'Universe Enterprise',
    branchTerm: 'Centro',
    memberLabel: 'Ciudadano / Beneficiario',
    memberPlural: 'Ciudadanos / Beneficiarios',
    disciplineLabel: 'Programa / Taller',
    groupLabel: 'Sede / Cupo',
    clinicalScope: 'wellness',
    minorProtectionDefault: 'required_for_minors',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'asistencia_avanzada', 'auditoria', 'noticias', 'emergencias'],
  },
  {
    id: '1.9',
    code: 'SEC-EMP',
    name: 'Empresas y organizaciones laborales',
    description: 'Bienestar corporativo, pausas activas, salud ocupacional, ergonomía y ligas interempresariales.',
    accentColor: '#6E5DC6',
    defaultPlan: 'Universe Enterprise',
    branchTerm: 'Sucursal',
    memberLabel: 'Colaborador',
    memberPlural: 'Colaboradores',
    disciplineLabel: 'Programa / Área',
    groupLabel: 'Equipo / Planta',
    clinicalScope: 'wellness',
    minorProtectionDefault: 'optional',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'turnos', 'ergonomia', 'torneos', 'noticias'],
  },
  {
    id: '1.10',
    code: 'SEC-ESP',
    name: 'Modelos especializados y emergentes',
    description: 'Esports, laboratorios de ciencia, biomecánica, artes marciales, adultos mayores, prenatal y recreación.',
    accentColor: '#B63A4E',
    defaultPlan: 'Academia Elite',
    branchTerm: 'Centro',
    memberLabel: 'Participante / Usuario',
    memberPlural: 'Participantes / Usuarios',
    disciplineLabel: 'Especialidad / Línea',
    groupLabel: 'Programa / Cohorte',
    clinicalScope: 'wellness',
    minorProtectionDefault: 'required_for_minors',
    recommendedModules: ['dashboard', 'personas', 'inscripcion_integral', 'evaluaciones', 'turnos', 'ficha_medica', 'noticias'],
  },
];

interface RawProfileSeed {
  number: number;
  code: string;
  sectorId: AthlonixSectorId;
  title: string;
  description: string;
  auditBaseline: AuditClassification;
  auditEvidence: string;
  supportsMultiBranch?: boolean;
  minorScope?: OrgMinorProtection;
  clinicalScope?: OrgClinicalScope;
  planSuggested?: Institution['plan'];
  disciplines?: string[];
  categories?: string[];
  memberLabel?: string;
  memberPlural?: string;
  disciplineLabel?: string;
  groupLabel?: string;
  extraFields?: AdaptiveOnboardingField[];
  notes?: string;
}

const RAW_PROFILE_SEEDS: RawProfileSeed[] = [
  // 1.1 Clubes y organizaciones deportivas (001-010)
  {
    number: 1,
    code: 'AX-01-001',
    sectorId: '1.1',
    title: 'Club deportivo barrial con secciones múltiples',
    description: 'Entidad social y deportiva con múltiples disciplinas, comisión directiva, familias y tesorería.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Base en `inst_vanguardia` + `personas` + `inscripcion_integral`; faltaba perfil AX-01-001 y selector por secciones.',
    supportsMultiBranch: true,
    disciplines: ['Fútbol', 'Básquet', 'Vóley', 'Patinaje', 'Actividades Sociales'],
    categories: ['Escuelita', 'Infantiles', 'Juveniles', 'Primera', 'Socios Activos'],
  },
  {
    number: 2,
    code: 'AX-01-002',
    sectorId: '1.1',
    title: 'Club profesional con plantel superior y divisiones formativas',
    description: 'Estructura competitiva profesional con planteles, cuerpo técnico completo, contratos y juveniles.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Cubierto parcialmente por `Pro Club`, `contratos`, `scouting` y `plantel`; faltaba perfil AX-01-002 y roles adaptados.',
    supportsMultiBranch: true,
    disciplines: ['Fútbol Profesional', 'Reserva', 'Divisiones Formativas', 'Fútbol Femenino'],
    categories: ['Plantel Superior', 'Reserva', 'Sub-20', 'Sub-17', 'Sub-15'],
    planSuggested: 'Universe Enterprise',
  },
  {
    number: 3,
    code: 'AX-01-003',
    sectorId: '1.1',
    title: 'Asociación deportiva de varias disciplinas',
    description: 'Asociación regional coordinando reglamentos, padrones de clubes adheridos y categorías multideporte.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Soporte parcial en `personas` y `torneos`; faltaba jerarquía asociativa y alta multi-disciplina.',
    supportsMultiBranch: true,
    disciplines: ['Atletismo', 'Natación', 'Hándbol', 'Hockey', 'Tenis'],
    categories: ['Federados', 'Promocionales', 'Máster', 'Oficiales'],
  },
  {
    number: 4,
    code: 'AX-01-004',
    sectorId: '1.1',
    title: 'Federación con entidades afiliadas',
    description: 'Entidad rectora que gestiona clubes afiliados, habilitaciones, pases y licencias federativas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil ni campos de entidad afiliada, matrícula federativa o resolución.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    memberLabel: 'Federado / Delegado',
    memberPlural: 'Federados / Delegados',
    disciplines: ['Afiliaciones Institucionales', 'Licencias Federativas', 'Selecciones', 'Pases'],
    extraFields: [
      { key: 'federationRegNumber', label: 'N° Personería / Registro Federativo', placeholder: 'FED-AR-0042', type: 'text', required: true },
      { key: 'affiliatedEntitiesCount', label: 'Entidades afiliadas estimadas', placeholder: '24', type: 'number' },
    ],
  },
  {
    number: 5,
    code: 'AX-01-005',
    sectorId: '1.1',
    title: 'Liga o unión de clubes con calendario propio',
    description: 'Liga organizadora de torneos oficiales, planillas, tribunales de disciplina y fichajes de clubes.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Solo existía módulo genérico `torneos`; faltaba alta de liga con reglamento y clubes miembros.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    disciplines: ['Torneo Oficial', 'Copa Integración', 'Inferiores', 'Tribunal de Disciplina'],
    extraFields: [
      { key: 'leagueSeason', label: 'Temporada / Calendario', placeholder: 'Apertura / Clausura 2026', type: 'text', required: true },
      { key: 'participatingClubsCount', label: 'Cantidad de clubes en liga', placeholder: '16', type: 'number' },
    ],
  },
  {
    number: 6,
    code: 'AX-01-006',
    sectorId: '1.1',
    title: 'Escuela deportiva de iniciación',
    description: 'Formación lúdica y motriz para niños y adolescentes con seguimiento de familias y asistencia.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Solapado con `Academia Elite` y `familia`; faltaba perfil AX-01-006 con protección primaria de menores.',
    minorScope: 'primary_minor_scope',
    planSuggested: 'Academia Elite',
    memberLabel: 'Alumno/a',
    memberPlural: 'Alumnos/as',
    disciplines: ['Iniciación Deportiva', 'Multideporte Infantil', 'Coordinación Motriz'],
    categories: ['4-5 años', '6-8 años', '9-11 años', '12-14 años'],
  },
  {
    number: 7,
    code: 'AX-01-007',
    sectorId: '1.1',
    title: 'Academia de tecnificación por disciplina',
    description: 'Entrenamiento específico por puesto, técnica individual y seguimiento por turnos o cohortes.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Presente como `inst_academia_norte`; faltaba selector AX-01-007 y adaptación de campos técnicos.',
    supportsMultiBranch: true,
    planSuggested: 'Academia Elite',
    disciplines: ['Tecnificación Fútbol', 'Tenis / Pádel Pro', 'Tiro & Técnica', 'Arqueros'],
    categories: ['Nivel Inicial', 'Intermedio', 'Avanzado', 'Alto Potencial'],
  },
  {
    number: 8,
    code: 'AX-01-008',
    sectorId: '1.1',
    title: 'Centro de alto rendimiento deportivo',
    description: 'Centro multidisciplinario con evaluación biomecánica, carga GPS, nutrición y kinesiología.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Módulos `gps`, `nutricion`, `evaluaciones` existen; faltaba perfil unificado AX-01-008 con aislamiento clínico.',
    supportsMultiBranch: true,
    clinicalScope: 'clinical_restricted',
    planSuggested: 'Universe Enterprise',
    disciplines: ['Evaluación de Rendimiento', 'Fuerza & Potencia', 'Readaptación', 'Concentraciones'],
    categories: ['Becados Elite', 'Selecciones', 'Proyección', 'Staff Científico'],
  },
  {
    number: 9,
    code: 'AX-01-009',
    sectorId: '1.1',
    title: 'Organización de deporte adaptado',
    description: 'Entidad enfocada en accesibilidad, clasificaciones funcionales y apoyos personalizados.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil para apoyos de accesibilidad, clasificación funcional ni acompañantes.',
    minorScope: 'required_for_minors',
    clinicalScope: 'wellness',
    disciplines: ['Básquet en Silla', 'Natación Adaptada', 'Paratletismo', 'Boccia', 'Fútbol Adaptado'],
    categories: ['Inicial', 'Recreativo', 'Competitivo', 'Acompañantes'],
    extraFields: [
      { key: 'accessibilityNeeds', label: 'Requerimientos de accesibilidad / apoyo', placeholder: 'Rampa, intérprete LSA, silla deportiva...', type: 'text' },
      { key: 'functionalClassification', label: 'Clasificación funcional (si aplica)', placeholder: 'Clase funcional / Sin clasificación', type: 'text' },
    ],
  },
  {
    number: 10,
    code: 'AX-01-010',
    sectorId: '1.1',
    title: 'Promotora de eventos y campus deportivos',
    description: 'Organización de campus temporales, clínicas, torneos relámpago y viajes deportivos.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Soporte parcial en `eventos` y `viajes`; faltaba alta por edición/campus con autorizaciones rápidas.',
    supportsMultiBranch: true,
    disciplines: ['Campus de Verano/Invierno', 'Clínicas con Referentes', 'Torneos Invitacionales'],
    categories: ['Edición Vigente', 'Staff Evento', 'Participantes Externos'],
    extraFields: [
      { key: 'eventEditionCode', label: 'Código de Campus / Evento', placeholder: 'CAMP-2026-VER', type: 'text', required: true },
    ],
  },

  // 1.2 Gimnasios y negocios de fitness (011-020)
  {
    number: 11,
    code: 'AX-01-011',
    sectorId: '1.2',
    title: 'Gimnasio tradicional de sala de musculación',
    description: 'Control de accesos, planes mensuales, rutinas de sala y seguimiento de máquinas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Cubierto parcialmente por `smart_gym` y `Smart Gym`; faltaba perfil AX-01-011 y formulario de apto de sala.',
    disciplines: ['Musculación Libre', 'Cardio', 'Evaluación Inicial'],
    categories: ['Pase Libre', 'Turno Mañana', 'Turno Tarde', 'Pase Estudiantil'],
  },
  {
    number: 12,
    code: 'AX-01-012',
    sectorId: '1.2',
    title: 'Centro fitness con membresías y clases grupales',
    description: 'Club de fitness con grilla de clases grupales, reservas de cupo y membresías escalonadas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Base en `inst_apex_gym` y `turnos`; faltaba perfil AX-01-012 con selector de modalidades.',
    supportsMultiBranch: true,
    disciplines: ['Musculación', 'Funcional', 'GAP', 'Zumba / Ritmos', 'HIIT'],
    categories: ['Black Unlimited', 'Full Clases', 'Medio Día'],
  },
  {
    number: 13,
    code: 'AX-01-013',
    sectorId: '1.2',
    title: 'Estudio boutique de entrenamiento personalizado',
    description: 'Atención en grupos reducidos o 1:1 con planificación individual y seguimiento de adherencia.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Soporte en `entrenamiento` y `turnos`; faltaba alta boutique 1:1 / semi-personalizada.',
    planSuggested: 'Academia Elite',
    disciplines: ['Personal Training 1:1', 'Semi-Personalizado (4 pax)', 'Movilidad & Fuerza'],
    categories: ['Plan 2x Semana', 'Plan 3x Semana', 'Personalizado Full'],
  },
  {
    number: 14,
    code: 'AX-01-014',
    sectorId: '1.2',
    title: 'Box de entrenamiento funcional o Cross Training',
    description: 'Programación de WODs, benchmarks de fuerza, cupos por horario y comunidad del box.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Parcial en `gimnasio` y `entrenamientos`; faltaba perfil AX-01-014 con nivel de experiencia/WOD.',
    disciplines: ['Cross Training', 'Halterofilia', 'Gimnásticos', 'Endurance'],
    categories: ['Foundations / Inicial', 'Scaled', 'RX', 'Competitor'],
  },
  {
    number: 15,
    code: 'AX-01-015',
    sectorId: '1.2',
    title: 'Estudio de Pilates con aparatos',
    description: 'Gestión de camas Reformer, Cadillac, cupos reducidos por aparato y objetivos posturales.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil ni campos de equipamiento Reformer/postural en onboarding.',
    planSuggested: 'Academia Elite',
    disciplines: ['Pilates Reformer', 'Pilates Terapéutico', 'Mat & Accesorios', 'Control Postural'],
    categories: ['Inicial', 'Intermedio', 'Avanzado', 'Personalizado'],
    extraFields: [
      { key: 'apparatusCapacity', label: 'Camas / Equipos por turno', placeholder: '8 Reformers', type: 'text' },
    ],
  },
  {
    number: 16,
    code: 'AX-01-016',
    sectorId: '1.2',
    title: 'Estudio de yoga y movimiento consciente',
    description: 'Prácticas de Hatha, Vinyasa, Ashtanga, respiración y talleres de movimiento consciente.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil adaptado ni roles de instructor de yoga/práctica consciente.',
    planSuggested: 'Academia Elite',
    memberLabel: 'Practicante',
    memberPlural: 'Practicantes',
    disciplines: ['Hatha Yoga', 'Vinyasa Flow', 'Ashtanga', 'Movilidad & Respiración'],
    categories: ['Suave / Principiantes', 'Multinivel', 'Práctica Avanzada'],
  },
  {
    number: 17,
    code: 'AX-01-017',
    sectorId: '1.2',
    title: 'Centro de ciclismo indoor y spinning',
    description: 'Reserva de bicicletas numeradas, zonas de potencia/cadencia y clases temáticas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil ni campos de reserva por bicicleta o zonas FTP.',
    disciplines: ['Spinning Cadencia', 'Indoor Cycling Potencia', 'Endurance 60m'],
    categories: ['Sala Principal', 'Pack 8 Clases', 'Pack Libre'],
    extraFields: [
      { key: 'bikesCapacity', label: 'Cantidad de bicicletas en sala', placeholder: '28', type: 'number' },
    ],
  },
  {
    number: 18,
    code: 'AX-01-018',
    sectorId: '1.2',
    title: 'Centro de entrenamiento personal a domicilio',
    description: 'Entrenadores móviles con zonas de cobertura, agenda en domicilio/parques y equipamiento portátil.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil ni campos de zona operativa y modalidad a domicilio.',
    supportsMultiBranch: true,
    disciplines: ['Entrenamiento a Domicilio', 'Outdoor / Parques', 'Readaptación Domiciliaria'],
    categories: ['Zona Norte', 'Zona Centro', 'Zona Sur', 'Modalidad Mixta'],
    extraFields: [
      { key: 'coverageArea', label: 'Zona / Radio de cobertura', placeholder: 'CABA / GBA Norte', type: 'text', required: true },
    ],
  },
  {
    number: 19,
    code: 'AX-01-019',
    sectorId: '1.2',
    title: 'Cadena de gimnasios con sucursales',
    description: 'Operación multi-sucursal con membresía inter-sede, gerentes locales y auditoría central.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Tenía tabla `institutions`; faltaban sub-sedes `/branches` y membresías por sucursal.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    disciplines: ['Acceso Multisede', 'Musculación', 'Clases Grupales', 'Corporate Pass'],
    categories: ['Black Multisede', 'Sede Única', 'Convenio Corporativo'],
  },
  {
    number: 20,
    code: 'AX-01-020',
    sectorId: '1.2',
    title: 'Gimnasio de hotel, club o complejo residencial',
    description: 'Control de huéspedes, residentes o socios con pases temporales y reservas de horario.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Accesos por QR existen; faltaba perfil con pases de huésped/unidad funcional.',
    disciplines: ['Fitness Amenity', 'Spa & Recuperación', 'Pase Huésped / Residente'],
    categories: ['Residente / Propietario', 'Huésped Temporal', 'Invitado'],
    extraFields: [
      { key: 'unitOrRoomRef', label: 'Unidad / Habitación / Convenio (si aplica)', placeholder: 'Torre B / Amenity', type: 'text' },
    ],
  },

  // 1.3 Salud, rehabilitación y bienestar (021-030)
  {
    number: 21,
    code: 'AX-01-021',
    sectorId: '1.3',
    title: 'Centro de kinesiología y fisioterapia',
    description: 'Agenda terapéutica, evolución funcional y protocolos kinésicos con acceso clínico restringido.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existe `kinesiologia_rtp`; faltaba onboarding clínico con matrícula y bloqueo a no-clínicos.',
    supportsMultiBranch: true,
    clinicalScope: 'clinical_restricted',
    disciplines: ['Kinesiología Deportiva', 'Fisioterapia', 'Readaptación Funcional', 'Terapia Manual'],
    categories: ['Agudo / Post-quirúrgico', 'Readaptación', 'Preventivo'],
    extraFields: [
      { key: 'healthLicenseNumber', label: 'Matrícula Profesional de Referencia', placeholder: 'MN / MP', type: 'text', required: true },
    ],
  },
  {
    number: 22,
    code: 'AX-01-022',
    sectorId: '1.3',
    title: 'Consultorio de nutrición deportiva',
    description: 'Seguimiento antropométrico, alergias, intolerancias y educación alimentaria validada por nutricionista.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existe `nutricion`; faltaba onboarding con aviso obligatorio de fuente, estimación y validación profesional.',
    clinicalScope: 'clinical_restricted',
    disciplines: ['Nutrición Deportiva', 'Antropometría ISAK', 'Educación Alimentaria'],
    categories: ['Consulta Inicial', 'Seguimiento Mensual', 'Plantel / Equipo'],
    extraFields: [
      { key: 'nutritionLicense', label: 'Matrícula Nutricionista Responsable', placeholder: 'MN / MP Nutrición', type: 'text', required: true },
    ],
  },
  {
    number: 23,
    code: 'AX-01-023',
    sectorId: '1.3',
    title: 'Centro interdisciplinario de medicina deportiva',
    description: 'Equipo coordinado de médicos, kinesiólogos, nutricionistas y psicólogos con historia protegida.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Módulos médicos existen pero no exigían aislamiento clínico estricto en Firestore.',
    supportsMultiBranch: true,
    clinicalScope: 'clinical_restricted',
    planSuggested: 'Universe Enterprise',
    disciplines: ['Medicina del Deporte', 'Cardiología Deportiva', 'Kinesiología', 'Nutrición', 'Psicología'],
    categories: ['Apto Físico', 'Seguimiento Interdisciplinario', 'Alto Rendimiento'],
  },
  {
    number: 24,
    code: 'AX-01-024',
    sectorId: '1.3',
    title: 'Centro de rehabilitación física',
    description: 'Rehabilitación musculoesquelética, sesiones guiadas, control de carga y alta funcional.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Parcial vía `kinesiologia_rtp`; faltaba alta de centro de rehabilitación y derivación externa.',
    clinicalScope: 'clinical_restricted',
    disciplines: ['Rehabilitación Traumatológica', 'Gimnasio Terapéutico', 'Hidroterapia'],
    categories: ['Fase 1 Clínica', 'Fase 2 Gimnasio', 'Alta Funcional'],
  },
  {
    number: 25,
    code: 'AX-01-025',
    sectorId: '1.3',
    title: 'Consultorio de psicología del deporte',
    description: 'Atención confidencial de rendimiento mental, manejo de presión y acompañamiento a deportistas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existe módulo `psicologia`; faltaba perfil confidencial con bloqueo de notas a cuerpo técnico.',
    clinicalScope: 'clinical_restricted',
    disciplines: ['Psicología del Deporte', 'Coaching Cognitivo', 'Acompañamiento a Familias'],
    categories: ['Sesión Individual', 'Evaluación', 'Taller Grupal'],
  },
  {
    number: 26,
    code: 'AX-01-026',
    sectorId: '1.3',
    title: 'Centro de masoterapia y recuperación',
    description: 'Descarga muscular, masaje deportivo, crioterapia/presoterapia con protocolo, circuitos de recuperación y turnos por cabina.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía perfil AX-01-026 y rol AX-02-047; se completa con soporte multisede, modalidades no invasivas y gestión integral de cabinas.',
    supportsMultiBranch: true,
    clinicalScope: 'wellness',
    disciplines: ['Masoterapia Deportiva', 'Masaje de Relajación', 'Liberación Miofascial', 'Presoterapia', 'Crioterapia con Protocolo', 'Hidroterapia / Descarga'],
    categories: ['Sesión Cabina 45m/60m', 'Circuito Post-Partido', 'Paquete Bienestar', 'Convenio Club / Corporativo'],
  },
  {
    number: 27,
    code: 'AX-01-027',
    sectorId: '1.3',
    title: 'Centro de evaluación funcional',
    description: 'Evaluaciones FMS, fuerza isométrica, saltabilidad, lactato/VO2 y reportes objetivos sin diagnóstico médico.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Parcial en `evaluaciones`; faltaba perfil de centro evaluador y reporte no diagnóstico.',
    clinicalScope: 'wellness',
    disciplines: ['Evaluación Funcional FMS', 'Plataforma de Fuerza', 'Ergoespirometría', 'Antropometría'],
    categories: ['Batería Básica', 'Batería Pro', 'Re-test 90 días'],
  },
  {
    number: 28,
    code: 'AX-01-028',
    sectorId: '1.3',
    title: 'Clínica ambulatoria multidisciplinaria',
    description: 'Clínica con múltiples consultorios, admisión de pacientes, obras sociales y derivaciones internas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Cobertura parcial en `ficha_medica`; faltaba estructura de consultorios y admisión ambulatoria.',
    supportsMultiBranch: true,
    clinicalScope: 'clinical_restricted',
    planSuggested: 'Universe Enterprise',
    disciplines: ['Clínica Médica', 'Traumatología', 'Kinesiología', 'Nutrición', 'Diagnóstico'],
    categories: ['Obra Social / Prepaga', 'Particular', 'Convenio Institucional'],
  },
  {
    number: 29,
    code: 'AX-01-029',
    sectorId: '1.3',
    title: 'Centro de bienestar integral y spa deportivo',
    description: 'Programas combinados de recuperación física no clínica, spa deportivo, movilidad suave, relajación y cabinas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Existía perfil AX-01-029; se amplía a circuitos de spa deportivo, paquetes mensuales y operación de cabinas.',
    supportsMultiBranch: true,
    clinicalScope: 'wellness',
    disciplines: ['Spa Deportivo', 'Masoterapia & Relajación', 'Movilidad Asistida', 'Hidroterapia & Descanso', 'Respiración Consciente'],
    categories: ['Membresía Wellness', 'Paquete Recuperación', 'Beneficio Corporativo', 'Adulto Mayor Activo'],
  },
  {
    number: 30,
    code: 'AX-01-030',
    sectorId: '1.3',
    title: 'Consultorio profesional independiente con agenda propia',
    description: 'Profesional autónomo con agenda propia, historial restringido y turnos sin estructura compleja.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía alta liviana para consultorio unipersonal con agenda e historial protegido.',
    clinicalScope: 'clinical_restricted',
    planSuggested: 'Academia Elite',
    disciplines: ['Consulta Individual', 'Seguimiento Online/Presencial', 'Informes Profesionales'],
    categories: ['Primera Consulta', 'Control', 'Paquete Mensual'],
    extraFields: [
      { key: 'independentLicense', label: 'Matrícula Profesional Habilitante', placeholder: 'MP-12345', type: 'text', required: true },
    ],
  },

  // 1.4 Educación formal (031-040)
  {
    number: 31,
    code: 'AX-01-031',
    sectorId: '1.4',
    title: 'Jardín maternal o de infantes',
    description: 'Salas iniciales con control estricto de responsables legales, autorizados de retiro y alergias.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía sector educativo ni control obligatorio de responsables/retiros para primera infancia.',
    minorScope: 'primary_minor_scope',
    disciplines: ['Sala Maternal', 'Sala de 3', 'Sala de 4', 'Sala de 5', 'Educación Física Inicial'],
    categories: ['Turno Mañana', 'Turno Tarde', 'Jornada Completa'],
    extraFields: [
      { key: 'authorizedPickups', label: 'Personas autorizadas para retiro', placeholder: 'Nombre y DNI de autorizados', type: 'text', required: true },
    ],
  },
  {
    number: 32,
    code: 'AX-01-032',
    sectorId: '1.4',
    title: 'Escuela primaria',
    description: 'Gestión de grados, educación física escolar, autorizaciones de salidas y comunicación con familias.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil escolar primario ni selector de grado/división y consentimiento familiar.',
    supportsMultiBranch: true,
    minorScope: 'primary_minor_scope',
    disciplines: ['Educación Primaria', 'Educación Física', 'Talleres Extracurriculares', 'Deporte Escolar'],
    categories: ['1° a 3° Grado', '4° a 6°/7° Grado', 'Jornada Extendida'],
  },
  {
    number: 33,
    code: 'AX-01-033',
    sectorId: '1.4',
    title: 'Escuela secundaria',
    description: 'Cursos de nivel medio, orientaciones, torneos intercolegiales y legajos con tutela legal.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de nivel secundario ni registro de orientación/año.',
    supportsMultiBranch: true,
    minorScope: 'primary_minor_scope',
    disciplines: ['Ciclo Básico', 'Ciclo Orientado', 'Deportes Intercolegiales', 'Talleres'],
    categories: ['1° a 3° Año', '4° a 6° Año', 'Selecciones Colegiales'],
  },
  {
    number: 34,
    code: 'AX-01-034',
    sectorId: '1.4',
    title: 'Instituto terciario',
    description: 'Carreras técnicas y profesorados (ej. Educación Física), prácticas docentes y comisiones.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil terciario ni gestión por carrera/cohorte.',
    supportsMultiBranch: true,
    minorScope: 'optional',
    disciplines: ['Profesorado de Educación Física', 'Tecnicaturas', 'Prácticas Profesionales'],
    categories: ['1° Año', '2° Año', '3° Año', '4° Año'],
  },
  {
    number: 35,
    code: 'AX-01-035',
    sectorId: '1.4',
    title: 'Universidad o facultad',
    description: 'Facultades, bienestar universitario, deportes universitarios, becas y campus multi-sede.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil universitario ni estructura por facultad/deporte universitario.',
    supportsMultiBranch: true,
    minorScope: 'optional',
    disciplines: ['Deporte Universitario', 'Extensión', 'Bienestar Estudiantil', 'Cátedras'],
    categories: ['Estudiantes de Grado', 'Posgrado', 'Docentes / Nodocentes', 'Selecciones Univ.'],
  },
  {
    number: 36,
    code: 'AX-01-036',
    sectorId: '1.4',
    title: 'Centro de educación especial',
    description: 'Acompañamiento pedagógico adaptado, equipos interdisciplinarios y protocolos familiares reforzados.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de educación especial ni adaptaciones pedagógicas y de consentimiento.',
    minorScope: 'primary_minor_scope',
    clinicalScope: 'clinical_restricted',
    disciplines: ['Pedagogía Adaptada', 'Psicomotricidad', 'Integración Escolar', 'Talleres Inclusivos'],
    categories: ['Nivel Inicial', 'Primario Especial', 'Formación Integral'],
  },
  {
    number: 37,
    code: 'AX-01-037',
    sectorId: '1.4',
    title: 'Escuela técnica y de oficios',
    description: 'Talleres prácticos, normas de seguridad de taller, certificaciones y pasantías.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil técnico ni registro de especialidad/taller.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    disciplines: ['Talleres Técnicos', 'Oficios', 'Prácticas Profesionalizantes', 'Seguridad e Higiene'],
    categories: ['Ciclo Básico', 'Ciclo Superior', 'Formación Profesional'],
  },
  {
    number: 38,
    code: 'AX-01-038',
    sectorId: '1.4',
    title: 'Instituto de idiomas',
    description: 'Cursos por nivel MCER, exámenes internacionales, aulas presenciales/virtuales y cuotas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil para idiomas ni niveles de cursado.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    disciplines: ['Inglés', 'Portugués', 'Francés', 'Italiano', 'Español'],
    categories: ['Kids', 'Teens', 'Adultos A1-B2', 'Conversación / Exámenes'],
  },
  {
    number: 39,
    code: 'AX-01-039',
    sectorId: '1.4',
    title: 'Centro de apoyo escolar',
    description: 'Tutorías individuales y grupales, seguimiento de materias y reportes a padres/tutores.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de apoyo escolar ni flujo tutor-familia.',
    minorScope: 'primary_minor_scope',
    disciplines: ['Matemática & Exactas', 'Lengua & Lectocomprensión', 'Técnicas de Estudio', 'Inglés'],
    categories: ['Primario', 'Secundario', 'Ingreso Terciario/Univ.'],
  },
  {
    number: 40,
    code: 'AX-01-040',
    sectorId: '1.4',
    title: 'Residencia o campus educativo',
    description: 'Alojamiento estudiantil/deportivo, normas de convivencia, comidas/alergias y control de ingresos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de residencia educativa ni registro de alergias/tutores en pensión.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    clinicalScope: 'wellness',
    disciplines: ['Alojamiento & Convivencia', 'Comedor / Menú', 'Tutoría Académica', 'Deportes'],
    categories: ['Residentes Permanentes', 'Becados', 'Estadías Temporales'],
  },

  // 1.5 Capacitación y formación profesional (041-050)
  {
    number: 41,
    code: 'AX-01-041',
    sectorId: '1.5',
    title: 'Instituto de capacitación laboral',
    description: 'Cursos cortos orientados a salida laboral, asistencia práctica y emisión de certificados.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin sector de capacitación profesional ni cohortes laborales.',
    supportsMultiBranch: true,
    disciplines: ['Gestión Operativa', 'Oficios Modernos', 'Atención & Servicios'],
    categories: ['Cohorte Intensiva', 'Vespertino', 'Modalidad Híbrida'],
  },
  {
    number: 42,
    code: 'AX-01-042',
    sectorId: '1.5',
    title: 'Academia de entrenadores',
    description: 'Formación táctica, metodológica y pedagógica para entrenadores de distintas disciplinas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de escuela/academia formadora de entrenadores.',
    disciplines: ['Licencia C / B / A', 'Metodología del Entrenamiento', 'Análisis de Juego'],
    categories: ['Nivel Inicial', 'Intermedio', 'Licencia Pro'],
  },
  {
    number: 43,
    code: 'AX-01-043',
    sectorId: '1.5',
    title: 'Centro de formación de preparadores físicos',
    description: 'Capacitación en fuerza, fisiología aplicada, planificación de cargas y evaluación de campo.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil específico para formación de preparadores físicos.',
    disciplines: ['Fuerza & Acondicionamiento', 'Control de Cargas', 'Prevención de Lesiones'],
    categories: ['Diplomatura', 'Especialización', 'Prácticas en Campo'],
  },
  {
    number: 44,
    code: 'AX-01-044',
    sectorId: '1.5',
    title: 'Escuela de árbitros y oficiales',
    description: 'Formación arbitral, pruebas físicas, evaluaciones reglamentarias y designaciones.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil ni roles para árbitros, oficiales y comisiones técnicas.',
    disciplines: ['Reglamento Oficial', 'Preparación Física Arbitral', 'Video-test / VAR'],
    categories: ['Aspirantes', 'Categoría Regional', 'Categoría Nacional'],
  },
  {
    number: 45,
    code: 'AX-01-045',
    sectorId: '1.5',
    title: 'Centro de formación de kinesiólogos auxiliares',
    description: 'Cursos de asistencia kinésica supervisada con énfasis en límites de incumbencia profesional.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil formativo auxiliar ni advertencia de alcance profesional no habilitante médico.',
    clinicalScope: 'wellness',
    disciplines: ['Asistencia en Sala Kinésica', 'Vendaje Funcional Básico', 'Primeros Auxilios'],
    categories: ['Módulo Teórico', 'Práctica Supervisada'],
    notes: 'Alcance estrictamente auxiliar bajo supervisión de profesional matriculado; no habilita diagnóstico ni prescripción clínica.',
  },
  {
    number: 46,
    code: 'AX-01-046',
    sectorId: '1.5',
    title: 'Academia de instructores de gimnasio',
    description: 'Certificación de instructores de sala, clases grupales, técnica de ejercicios y seguridad.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil para formación de instructores de fitness/musculación.',
    disciplines: ['Instructor de Musculación', 'Clases Grupales', 'Entrenamiento Funcional'],
    categories: ['Nivel 1', 'Nivel 2', 'Actualización'],
  },
  {
    number: 47,
    code: 'AX-01-047',
    sectorId: '1.5',
    title: 'Centro de certificaciones técnicas',
    description: 'Evaluación por competencias, exámenes teóricos/prácticos y registro verificable de credenciales.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil para certificaciones técnicas ni emisión de código de credencial.',
    disciplines: ['Evaluación por Competencias', 'Recertificación Anual', 'Auditoría Técnica'],
    categories: ['Candidatos', 'Certificados Vigentes', 'Renovación'],
  },
  {
    number: 48,
    code: 'AX-01-048',
    sectorId: '1.5',
    title: 'Entidad de educación continua',
    description: 'Actualizaciones, posgrados cortos, créditos académicos y talleres para profesionales activos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de educación continua ni tracking de créditos/horas.',
    disciplines: ['Actualización Profesional', 'Seminarios Intensivos', 'Ateneos'],
    categories: ['Abiertos', 'Con Créditos', 'Corporativos'],
  },
  {
    number: 49,
    code: 'AX-01-049',
    sectorId: '1.5',
    title: 'Campus virtual de formación',
    description: 'Plataforma e-learning asincrónica y sincrónica con aulas remotas, cohortes y tutorías online.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil virtual/e-learning ni campos de modalidad online.',
    disciplines: ['Cursos Asincrónicos', 'Aulas en Vivo', 'Mentorías Remotas'],
    categories: ['Cohorte Mensual', 'On-Demand', 'Convenios'],
  },
  {
    number: 50,
    code: 'AX-01-050',
    sectorId: '1.5',
    title: 'Organizador de congresos y seminarios',
    description: 'Acreditación de asistentes, disertantes, tracks temáticos y constancias de asistencia.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil de congresos con acreditación QR y roles de disertante/asistente.',
    disciplines: ['Congreso Anual', 'Jornadas Científicas', 'Workshops Prácticos'],
    categories: ['Asistente', 'Disertante', 'Prensa / Sponsor'],
  },

  // 1.6 Arte, cultura y expresión (051-060)
  {
    number: 51,
    code: 'AX-01-051',
    sectorId: '1.6',
    title: 'Academia de danza clásica y contemporánea',
    description: 'Escuelas de ballet, danza contemporánea y urbana con niveles, muestras anuales y tutela infantil.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin sector cultural/artístico ni roles de coreógrafo/bailarín.',
    minorScope: 'required_for_minors',
    disciplines: ['Danza Clásica', 'Contemporánea', 'Danzas Urbanas', 'Elongación'],
    categories: ['Pre-Ballet (4-7)', 'Juvenil', 'Avanzado / Compañía', 'Adultos'],
  },
  {
    number: 52,
    code: 'AX-01-052',
    sectorId: '1.6',
    title: 'Escuela de música y conservatorio',
    description: 'Cátedras de instrumento, lenguaje musical, ensambles, audiciones y préstamo de salas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de conservatorio ni selección de instrumento/cátedra.',
    minorScope: 'required_for_minors',
    disciplines: ['Piano', 'Guitarra', 'Cuerdas', 'Vientos', 'Percusión', 'Audioperceptiva'],
    categories: ['Iniciación Musical', 'Ciclo Básico', 'Superior', 'Ensambles'],
  },
  {
    number: 53,
    code: 'AX-01-053',
    sectorId: '1.6',
    title: 'Taller de teatro y artes escénicas',
    description: 'Expresión corporal, improvisación, montaje de obras, elencos y funciones abiertas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de artes escénicas ni gestión de elencos.',
    minorScope: 'required_for_minors',
    disciplines: ['Actuación', 'Improvisación', 'Teatro Musical', 'Dramaturgia'],
    categories: ['Infantil', 'Adolescentes', 'Adultos Inicial', 'Elenco Estable'],
  },
  {
    number: 54,
    code: 'AX-01-054',
    sectorId: '1.6',
    title: 'Escuela de artes visuales',
    description: 'Dibujo, pintura, escultura, grabado y portfolio con gestión de talleres y muestras.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil para talleres plásticos ni gestión de materiales.',
    minorScope: 'required_for_minors',
    disciplines: ['Dibujo & Pintura', 'Escultura', 'Ilustración Digital', 'Grabado'],
    categories: ['Niños', 'Jóvenes', 'Adultos', 'Taller Libre'],
  },
  {
    number: 55,
    code: 'AX-01-055',
    sectorId: '1.6',
    title: 'Centro cultural comunitario',
    description: 'Espacio barrial con talleres múltiples, ciclos culturales, salas compartidas y voluntariado.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil cultural comunitario ni catálogo de talleres multi-edad.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    disciplines: ['Talleres Abiertos', 'Coro & Música', 'Teatro Comunitario', 'Arte Barrial'],
    categories: ['Infancias', 'Juventudes', 'Adultos', 'Personas Mayores'],
  },
  {
    number: 56,
    code: 'AX-01-056',
    sectorId: '1.6',
    title: 'Academia de circo y acrobacia',
    description: 'Telas, trapecio, acrobacia de piso, malabares y protocolos de seguridad en altura.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil acrobático ni control de seguridad de aparejos/colchonetas.',
    minorScope: 'required_for_minors',
    disciplines: ['Acrobacia Aérea (Telas/Aro)', 'Acrobacia de Piso', 'Malabares', 'Flexibilidad'],
    categories: ['Infantil', 'Principiantes', 'Intermedio', 'Compañía'],
  },
  {
    number: 57,
    code: 'AX-01-057',
    sectorId: '1.6',
    title: 'Escuela de canto y técnica vocal',
    description: 'Clases individuales y corales, higiene vocal, repertorio y muestras escénicas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil vocal ni agenda individual/coral.',
    minorScope: 'required_for_minors',
    disciplines: ['Técnica Vocal', 'Canto Popular', 'Canto Lírico', 'Ensamble Coral'],
    categories: ['Individual 1:1', 'Grupal', 'Coro Juvenil/Adulto'],
  },
  {
    number: 58,
    code: 'AX-01-058',
    sectorId: '1.6',
    title: 'Centro de fotografía y audiovisual',
    description: 'Talleres de cámara, iluminación, edición y préstamo de equipamiento de estudio.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil audiovisual ni tracking de estudios y equipos.',
    disciplines: ['Fotografía Inicial/Pro', 'Realización Audiovisual', 'Edición & Post', 'Iluminación'],
    categories: ['Cursos Cortos', 'Diplomatura', 'Práctica en Estudio'],
  },
  {
    number: 59,
    code: 'AX-01-059',
    sectorId: '1.6',
    title: 'Taller de cerámica y oficios creativos',
    description: 'Alfarería, torno, esmaltado, horneadas por turno y abonos mensuales.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de taller creativo ni reserva de turnos de horno/torno.',
    disciplines: ['Cerámica Manual', 'Torno Alfarero', 'Esmaltado', 'Textil / Oficios'],
    categories: ['Turno Mañana', 'Turno Tarde', 'Taller Libre'],
  },
  {
    number: 60,
    code: 'AX-01-060',
    sectorId: '1.6',
    title: 'Organización de festivales culturales',
    description: 'Acreditación de artistas, técnicos, escenarios, grilla y seguridad de eventos culturales.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de festival cultural ni gestión de artistas/escenarios.',
    disciplines: ['Programación Artística', 'Escenarios & Técnica', 'Feria / Talleres'],
    categories: ['Artistas', 'Staff Técnico', 'Voluntarios', 'Prensa'],
  },

  // 1.7 Agua, naturaleza y aventura (061-070)
  {
    number: 61,
    code: 'AX-01-061',
    sectorId: '1.7',
    title: 'Natatorio deportivo',
    description: 'Piscina climatizada, andariveles, entrenamiento federado, aquagym y control de guardavidas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Natación figura en `disciplinas` y `Ahogamiento / Piscina` en SOS; faltaba perfil natatorio con andariveles y apto.',
    disciplines: ['Nado Libre', 'Equipo Competitivo', 'Aquagym', 'Master Natación'],
    categories: ['Andarivel Suave', 'Medio', 'Avanzado', 'Plantel'],
  },
  {
    number: 62,
    code: 'AX-01-062',
    sectorId: '1.7',
    title: 'Escuela de natación por niveles',
    description: 'Progresión pedagógica acuática (ambientación a estilos), seguimiento de padres y cupos.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Parcial en categorías; faltaba progresión acuática por niveles y control obligatorio infantil.',
    minorScope: 'primary_minor_scope',
    disciplines: ['Matronatación', 'Ambientación', 'Estilos I & II', 'Perfeccionamiento'],
    categories: ['Bebés (con adulto)', 'Inicial 3-5', 'Infantil 6-12', 'Jóvenes/Adultos'],
  },
  {
    number: 63,
    code: 'AX-01-063',
    sectorId: '1.7',
    title: 'Club náutico y de remo',
    description: 'Guardería de botes, salidas al agua, regatas, mantenimiento de flota y seguridad náutica.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil náutico ni registro de embarcaciones/habilitación de timonel.',
    disciplines: ['Remo Olímpico', 'Canotaje / Kayak', 'Vela', 'Sup / Travesías'],
    categories: ['Escuela', 'Regatas', 'Recreativo', 'Guardería'],
  },
  {
    number: 64,
    code: 'AX-01-064',
    sectorId: '1.7',
    title: 'Centro de buceo y actividades subacuáticas',
    description: 'Certificaciones de buceo, bitácora de inmersiones, control médico estricto y equipos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil subacuático ni registro de certificación Open Water/apto hiperbárico.',
    clinicalScope: 'wellness',
    disciplines: ['Bautismos', 'Open Water / Avanzado', 'Apnea', 'Salidas de Buceo'],
    categories: ['Inicial', 'Certificado', 'Divemaster / Instructor'],
    extraFields: [
      { key: 'diveCertificationLevel', label: 'Nivel / Certificación de Buceo', placeholder: 'Sin certificación / Open Water / Advanced', type: 'text' },
    ],
  },
  {
    number: 65,
    code: 'AX-01-065',
    sectorId: '1.7',
    title: 'Escuela de surf y deportes de tabla',
    description: 'Clases según mareas/condiciones, alquiler de tablas/neoprene y campamentos de playa.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil para surf/tabla ni registro de saber nadar y alquiler.',
    minorScope: 'required_for_minors',
    disciplines: ['Surf', 'Stand Up Paddle', 'Bodyboard', 'Skate / Surfskate'],
    categories: ['Bautismo', 'Intermedio', 'Perfeccionamiento'],
    extraFields: [
      { key: 'swimmingSkillDeclared', label: 'Declaración de destreza en el agua', placeholder: 'Nada con autonomía / Requiere chaleco', type: 'select', options: ['Nada con autonomía', 'Básico - zona poco profunda', 'Requiere asistencia constante'] },
    ],
  },
  {
    number: 66,
    code: 'AX-01-066',
    sectorId: '1.7',
    title: 'Centro de escalada y montañismo',
    description: 'Muro de boulder y cuerda, habilitación de asegurador, alquiler de equipo y salidas a roca.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de escalada ni validación de aseguramiento/consentimiento de riesgo.',
    minorScope: 'required_for_minors',
    disciplines: ['Boulder', 'Escalada Deportiva (Cuerda)', 'Montañismo', 'Entrenamiento Específico'],
    categories: ['Iniciación', 'Intermedio', 'Autónomo Top-Rope/Primero', 'Equipo Juvenil'],
  },
  {
    number: 67,
    code: 'AX-01-067',
    sectorId: '1.7',
    title: 'Operador de turismo aventura',
    description: 'Excursiones habilitadas, guías certificados, fichas médicas preventivas y seguros de actividad.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de turismo aventura ni ficha de declaratoria física/seguro por salida.',
    supportsMultiBranch: true,
    disciplines: ['Rafting / Kayak', 'Canopy / Tienda', 'Cabalgatas', 'Expediciones'],
    categories: ['Excursión Día', 'Travesía Multi-día', 'Grupos Escolares/Corp.'],
  },
  {
    number: 68,
    code: 'AX-01-068',
    sectorId: '1.7',
    title: 'Escuela de trekking y orientación',
    description: 'Grupos por desnivel/dificultad, lectura de mapa/brújula y salidas progresivas en senderos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de trekking ni clasificación por nivel físico de sendero.',
    disciplines: ['Trekking Inicial', 'Media Montaña', 'Orientación & GPS', 'Trail Running'],
    categories: ['Nivel 1 Suave', 'Nivel 2 Moderado', 'Nivel 3 Exigente'],
  },
  {
    number: 69,
    code: 'AX-01-069',
    sectorId: '1.7',
    title: 'Campamento educativo y recreativo',
    description: 'Colonias y campamentos con fichas de alergias/alimentación, autorización de viaje y líderes de carpa.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de campamento con ficha integral de menor, alergias y retiros.',
    minorScope: 'primary_minor_scope',
    clinicalScope: 'wellness',
    disciplines: ['Vida en la Naturaleza', 'Juegos Cooperativos', 'Fogones & Talleres', 'Deportes'],
    categories: ['6-8 años', '9-11 años', '12-15 años', 'Líderes / Staff'],
  },
  {
    number: 70,
    code: 'AX-01-070',
    sectorId: '1.7',
    title: 'Centro ecuestre e hípico',
    description: 'Equitación, salto, equinoterapia, asignación de equinos/caballerizas y cascos obligatorios.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil hípico ni gestión de clases de monta/equinoterapia.',
    minorScope: 'required_for_minors',
    disciplines: ['Equitación Inicial', 'Salto', 'Adiestramiento', 'Equinoterapia'],
    categories: ['Pony Club', 'Juveniles', 'Adultos', 'Pensionado'],
  },

  // 1.8 Organizaciones públicas y comunitarias (071-080)
  {
    number: 71,
    code: 'AX-01-071',
    sectorId: '1.8',
    title: 'Dirección municipal de deportes',
    description: 'Coordinación de polideportivos, ligas municipales, becas y programas barriales gratuitos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía sector público/municipal ni gestión multi-polideportivo.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    disciplines: ['Escuelas Municipales', 'Juegos Locales', 'Deporte Social', 'Infraestructura'],
    categories: ['Distrito Norte', 'Distrito Centro', 'Distrito Sur', 'Programas Abiertos'],
  },
  {
    number: 72,
    code: 'AX-01-072',
    sectorId: '1.8',
    title: 'Secretaría municipal de educación y cultura',
    description: 'Red pública de centros educativos, talleres culturales, elencos y actividades ciudadanas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de secretaría pública educativo-cultural.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    disciplines: ['Centros Culturales', 'Educación No Formal', 'Eventos Públicos', 'Bibliotecas'],
    categories: ['Primera Infancia', 'Jóvenes', 'Adultos', 'Comunidad'],
  },
  {
    number: 73,
    code: 'AX-01-073',
    sectorId: '1.8',
    title: 'Polideportivo municipal',
    description: 'Padrón vecinal abierto, carnets gratuitos, turnos de canchas públicas y colonias.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de polideportivo estatal ni alta simplificada ciudadana.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    disciplines: ['Fútbol Barrial', 'Básquet', 'Natatorio Municipal', 'Atletismo', 'Colonia'],
    categories: ['Infantil', 'Juvenil', 'Adultos', 'Adultos Mayores'],
  },
  {
    number: 74,
    code: 'AX-01-074',
    sectorId: '1.8',
    title: 'Centro vecinal o comunitario',
    description: 'Comisión vecinal con actividades recreativas, apoyo comunitario, socios adherentes y espacios.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil vecinal ni gestión liviana de talleres y socios barriales.',
    minorScope: 'required_for_minors',
    disciplines: ['Talleres Vecinales', 'Actividad Física', 'Apoyo Comunitario', 'Salón de Usos'],
    categories: ['Vecinos Activos', 'Familias', 'Voluntariado'],
  },
  {
    number: 75,
    code: 'AX-01-075',
    sectorId: '1.8',
    title: 'Programa provincial de desarrollo deportivo',
    description: 'Detección de talentos regionales, selecciones provinciales, becas y sedes descentralizadas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil provincial ni seguimiento territorial multi-municipio.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    disciplines: ['Selecciones Provinciales', 'Detección de Talentos', 'Capacitación Territorial'],
    categories: ['Región 1', 'Región 2', 'Región 3', 'Becados'],
  },
  {
    number: 76,
    code: 'AX-01-076',
    sectorId: '1.8',
    title: 'Programa social de actividad física',
    description: 'Plazas activas, caminatas guiadas, inclusión sin arancel y control de asistencia comunitaria.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de programa territorial gratuito ni registro rápido en campo.',
    supportsMultiBranch: true,
    disciplines: ['Plazas Activas', 'Caminatas Saludables', 'Deporte Barrial', 'Recreación'],
    categories: ['Abierto a la Comunidad', 'Turno Mañana', 'Turno Tarde'],
  },
  {
    number: 77,
    code: 'AX-01-077',
    sectorId: '1.8',
    title: 'Organismo público de recreación',
    description: 'Parques recreativos, jornadas masivas, campamentos gratuitos y gestión de predios públicos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de organismo recreativo estatal.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    disciplines: ['Parques Recreativos', 'Jornadas Familiares', 'Campamentos Públicos'],
    categories: ['Familias', 'Escuelas Visitantes', 'Público General'],
  },
  {
    number: 78,
    code: 'AX-01-078',
    sectorId: '1.8',
    title: 'Centro de personas mayores',
    description: 'Actividades sociales, movimiento adaptado, memoria, viajes y contactos de emergencia accesibles.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil para centros de personas mayores ni ficha de emergencia adaptada.',
    clinicalScope: 'wellness',
    minorScope: 'optional',
    disciplines: ['Gimnasia Suave', 'Newcom', 'Memoria & Cultura', 'Caminatas'],
    categories: ['Turno Mañana', 'Turno Tarde', 'Comisión / Socios'],
  },
  {
    number: 79,
    code: 'AX-01-079',
    sectorId: '1.8',
    title: 'Organización no gubernamental de inclusión',
    description: 'ONG enfocada en deporte inclusivo, educación en valores, becas y voluntariado auditado.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de ONG ni roles de voluntario/beneficiario/tutor.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    disciplines: ['Deporte e Valores', 'Inclusión Social', 'Mentoría & Apoyo', 'Voluntariado'],
    categories: ['Beneficiarios', 'Voluntarios', 'Equipo Técnico'],
  },
  {
    number: 80,
    code: 'AX-01-080',
    sectorId: '1.8',
    title: 'Fundación de promoción de salud y movimiento',
    description: 'Campañas preventivas, talleres abiertos, convenios comunitarios y seguimiento de participación.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil para fundaciones de salud/movimiento.',
    supportsMultiBranch: true,
    clinicalScope: 'wellness',
    disciplines: ['Promoción de Hábitos', 'Prevención Cardiovascular', 'Escuelas Saludables'],
    categories: ['Participantes', 'Profesionales Aliados', 'Convenios'],
  },

  // 1.9 Empresas y organizaciones laborales (081-090)
  {
    number: 81,
    code: 'AX-01-081',
    sectorId: '1.9',
    title: 'Programa corporativo de bienestar',
    description: 'Beneficios de actividad física, desafíos internos, adherencia por área y encuestas de bienestar.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin sector empresarial/corporativo ni vínculo con áreas laborales.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    disciplines: ['Bienestar Físico', 'Desafíos Saludables', 'Nutrición Laboral', 'Mindfulness'],
    categories: ['Sede Central', 'Sucursales', 'Modalidad Remota'],
    extraFields: [
      { key: 'companyTaxId', label: 'CUIT / Identificador Corporativo', placeholder: '30-12345678-9', type: 'text', required: true },
    ],
  },
  {
    number: 82,
    code: 'AX-01-082',
    sectorId: '1.9',
    title: 'Servicio externo de actividad física laboral',
    description: 'Proveedores que operan grupos de running, gimnasia o bienestar para múltiples empresas clientes.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de proveedor B2B multi-empresa.',
    supportsMultiBranch: true,
    disciplines: ['Running Team Corporativo', 'Clases In-Company', 'Evaluación de Adherencia'],
    categories: ['Empresa Cliente A', 'Empresa Cliente B', 'Modalidad Mixta'],
  },
  {
    number: 83,
    code: 'AX-01-083',
    sectorId: '1.9',
    title: 'Centro de salud ocupacional',
    description: 'Controles laborales, aptitud ocupacional y prevención ergonómica bajo secreto profesional estricto.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de salud ocupacional ni aislamiento de datos laborales clínicos.',
    supportsMultiBranch: true,
    clinicalScope: 'clinical_restricted',
    disciplines: ['Medicina Laboral', 'Ergonomía Clínica', 'Exámenes Preocupacionales'],
    categories: ['Ingreso', 'Periódico', 'Seguimiento'],
  },
  {
    number: 84,
    code: 'AX-01-084',
    sectorId: '1.9',
    title: 'Departamento interno de capacitación',
    description: 'Formación interna de equipos, inducción, seguridad laboral y cumplimiento normativo.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de academia/capacitación interna corporativa.',
    supportsMultiBranch: true,
    disciplines: ['Onboarding Corporativo', 'Seguridad & Higiene', 'Liderazgo & Equipos'],
    categories: ['Operaciones', 'Comercial', 'Mandos Medios'],
  },
  {
    number: 85,
    code: 'AX-01-085',
    sectorId: '1.9',
    title: 'Club de empleados de empresa',
    description: 'Espacio recreativo y deportivo para colaboradores y sus grupos familiares.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de club corporativo con adherentes familiares.',
    minorScope: 'required_for_minors',
    disciplines: ['Fútbol', 'Pádel / Tenis', 'Colonia de Hijos', 'Gimnasio Interno'],
    categories: ['Colaborador Titular', 'Grupo Familiar', 'Invitado'],
  },
  {
    number: 86,
    code: 'AX-01-086',
    sectorId: '1.9',
    title: 'Operador de pausas activas',
    description: 'Sesiones breves de movilidad y estiramiento por planta, oficina o videoconferencia.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil específico para pausas activas por turnos/sectores.',
    supportsMultiBranch: true,
    disciplines: ['Pausa Activa Oficina', 'Pausa Activa Planta/Logística', 'Movilidad Virtual'],
    categories: ['Turno Mañana', 'Turno Tarde', 'Turno Noche'],
  },
  {
    number: 87,
    code: 'AX-01-087',
    sectorId: '1.9',
    title: 'Consultora de ergonomía y movimiento',
    description: 'Evaluación de puestos de trabajo, recomendaciones posturales y prevención musculoesquelética.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil ergonómico B2B (módulo `ergonomia` es genérico en deporte).',
    clinicalScope: 'wellness',
    disciplines: ['Auditoría de Puestos', 'Ergonomía Industrial', 'Capacitación Postural'],
    categories: ['Oficinas', 'Logística / Depósito', 'Home Office'],
  },
  {
    number: 88,
    code: 'AX-01-088',
    sectorId: '1.9',
    title: 'Proveedor de beneficios deportivos',
    description: 'Red de pases corporativos, acreditación multi-gimnasio y conciliación por uso.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de red de beneficios multi-sede.',
    supportsMultiBranch: true,
    planSuggested: 'Universe Enterprise',
    disciplines: ['Pase Multigimnasio', 'Clases Partner', 'Bienestar Digital'],
    categories: ['Plan Esencial', 'Plan Plus', 'Plan Executive'],
  },
  {
    number: 89,
    code: 'AX-01-089',
    sectorId: '1.9',
    title: 'Organización de ligas interempresariales',
    description: 'Torneos entre empresas, validación de nómina laboral, fixture y sedes de juego.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil interempresarial ni validación de pertenencia a empresa.',
    supportsMultiBranch: true,
    disciplines: ['Fútbol 5/8/11', 'Pádel', 'Running', 'Básquet', 'Esports'],
    categories: ['Copa Oro', 'Copa Plata', 'Femenino / Mixto'],
  },
  {
    number: 90,
    code: 'AX-01-090',
    sectorId: '1.9',
    title: 'Red de sedes recreativas corporativas',
    description: 'Predios recreativos, quinchos, piletas y canchas distribuidas en múltiples localidades.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil de red recreativa corporativa multi-predio.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    planSuggested: 'Universe Enterprise',
    disciplines: ['Predios Recreativos', 'Piletas & Solárium', 'Deportes', 'Eventos'],
    categories: ['Predio Norte', 'Predio Oeste', 'Predio Sur'],
  },

  // 1.10 Modelos especializados y emergentes (091-100)
  {
    number: 91,
    code: 'AX-01-091',
    sectorId: '1.10',
    title: 'Academia de deportes electrónicos',
    description: 'Equipos esports, bootcamps, análisis de VODs, ergonomía digital y control horario de menores.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil esports ni campos de juego/rol competitivo/tutela de menores.',
    minorScope: 'required_for_minors',
    disciplines: ['Valorant / FPS', 'League of Legends / MOBA', 'SimRacing', 'EA FC'],
    categories: ['Academy', 'Main Roster', 'Bootcamp / Torneos'],
    extraFields: [
      { key: 'gamertag', label: 'Nick / Gamertag Competitivo', placeholder: 'PlayerOne#LAS', type: 'text' },
    ],
  },
  {
    number: 92,
    code: 'AX-01-092',
    sectorId: '1.10',
    title: 'Centro de análisis y tecnología deportiva',
    description: 'Tracking GPS, videoanálisis táctico, telemetría y reportes cuantitativos para clubes o atletas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Módulos `gps`, `videoanalisis`, `ia_analitica` existen; faltaba perfil AX-01-092 de laboratorio tecnológico.',
    disciplines: ['Videoanálisis', 'Tracking GPS / Inercial', 'Scouting de Datos', 'Telemetría'],
    categories: ['Servicio por Partido', 'Abono Mensual Club', 'Evaluación Individual'],
  },
  {
    number: 93,
    code: 'AX-01-093',
    sectorId: '1.10',
    title: 'Laboratorio de ciencias del ejercicio',
    description: 'Fisiología del ejercicio, protocolos estandarizados, medición metabólica e investigación aplicada.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Parcial en `evaluaciones` y `biometria`; faltaba perfil de laboratorio científico con resguardo ético.',
    clinicalScope: 'clinical_restricted',
    disciplines: ['Fisiología del Ejercicio', 'Consumo de O2 / Lactato', 'Termorregulación', 'Investigación'],
    categories: ['Deportistas', 'Protocolos Estudio', 'Validación Tecnológica'],
  },
  {
    number: 94,
    code: 'AX-01-094',
    sectorId: '1.10',
    title: 'Centro de evaluación biomecánica',
    description: 'Captura de movimiento, análisis de pisada/carrera, gesto deportivo y prevención mecánica.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil biomecánico específico ni registro de estudio de marcha/gesto.',
    clinicalScope: 'wellness',
    disciplines: ['Biomecánica de Carrera', 'Estudio de Pisada', 'Gesto Deportivo 3D', 'Ciclismo Bike-Fit'],
    categories: ['Running', 'Ciclismo', 'Tenis / Golf', 'Fútbol'],
  },
  {
    number: 95,
    code: 'AX-01-095',
    sectorId: '1.10',
    title: 'Escuela de artes marciales y combate',
    description: 'Graduaciones por cinturón/rango, combate controlado, exámenes de pase de grado y tutela infantil.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Categorías genéricas existen; faltaba perfil marcial con graduación/cinturón, disciplina y control de combate.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    memberLabel: 'Practicante / Alumno',
    memberPlural: 'Practicantes / Alumnos',
    disciplineLabel: 'Arte Marcial / Combate',
    groupLabel: 'Grado / Cinturón / Categoría',
    disciplines: ['Taekwondo', 'Karate', 'Judo / BJJ', 'Boxeo', 'Kickboxing / MMA'],
    categories: ['Infantil', 'Cinturones Iniciales', 'Avanzados / Negros', 'Competidores'],
    extraFields: [
      { key: 'martialDiscipline', label: 'Arte marcial o modalidad de combate', placeholder: 'Karate / BJJ / Boxeo', type: 'select', required: true, options: ['Karate-Do', 'Taekwondo', 'Judo', 'Jiu-Jitsu Brasileño (BJJ)', 'Boxeo Olímpico', 'Kickboxing / Muay Thai', 'Artes Marciales Mixtas (MMA)', 'Defensa Personal'] },
      { key: 'beltOrRank', label: 'Graduación / Cinturón / Categoría de peso', placeholder: 'Blanco / Azul / -70 kg', type: 'text', required: true },
    ],
  },
  {
    number: 96,
    code: 'AX-01-096',
    sectorId: '1.10',
    title: 'Centro de entrenamiento para adultos mayores',
    description: 'Fuerza funcional segura, equilibrio, prevención de caídas y control de aptitud física vigente.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil especializado en fuerza y equilibrio para adultos mayores.',
    clinicalScope: 'wellness',
    minorScope: 'optional',
    disciplines: ['Fuerza Adaptada', 'Equilibrio & Prevención de Caídas', 'Movilidad Articular'],
    categories: ['Grupo Activo 60+', 'Movilidad Suave', 'Semi-Personalizado'],
  },
  {
    number: 97,
    code: 'AX-01-097',
    sectorId: '1.10',
    title: 'Programa de actividad física prenatal y posparto',
    description: 'Acompañamiento físico adaptado por trimestre/etapa con exigencia obligatoria de aval obstétrico.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin perfil prenatal/posparto ni validación de constancia médica obstétrica (sin diagnóstico automático).',
    clinicalScope: 'clinical_restricted',
    minorScope: 'optional',
    disciplines: ['Entrenamiento Prenatal', 'Recuperación Posparto', 'Suelo Pélvico & Postura'],
    categories: ['1°/2° Trimestre', '3° Trimestre', 'Posparto Inicial', 'Vuelta al Impacto'],
    extraFields: [
      { key: 'obstetricClearanceDeclared', label: 'Constancia / Aval médico obstétrico declarado', placeholder: 'Sí - presentado', type: 'select', required: true, options: ['Sí - presentado y vigente', 'Pendiente de carga (requerido antes de práctica)'] },
    ],
    notes: 'No genera diagnóstico ni indicación médica automática; exige constancia emitida por profesional obstétrico/médico.',
  },
  {
    number: 98,
    code: 'AX-01-098',
    sectorId: '1.10',
    title: 'Centro de recreación infantil',
    description: 'Espacios lúdicos, juegoteca, motricidad recreativa, control obligatorio de tutores y autorizados de retiro.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil específico de recreación infantil ni control obligatorio de responsables legales y retiros.',
    supportsMultiBranch: true,
    minorScope: 'primary_minor_scope',
    clinicalScope: 'wellness',
    memberLabel: 'Niño/a Participante',
    memberPlural: 'Niños/as Participantes',
    disciplineLabel: 'Taller / Actividad',
    groupLabel: 'Sala / Grupo etario',
    disciplines: ['Juegoteca Infantil', 'Talleres Lúdicos', 'Motricidad y Juego', 'Arte y Expresión', 'Recreación Recreativa'],
    categories: ['Sala 3-4 años', 'Sala 5-6 años', '7-9 años', '10-12 años'],
    extraFields: [
      { key: 'authorizedPickups', label: 'Personas autorizadas para retiro (Nombre y DNI)', placeholder: 'Ej. María Gómez (DNI 30111222)', type: 'text', required: true },
    ],
    notes: 'Alcance primario con menores: exige responsable legal, consentimiento digital y registro de personas autorizadas para retiro.',
  },
  {
    number: 99,
    code: 'AX-01-099',
    sectorId: '1.10',
    title: 'Operador de colonias y vacaciones',
    description: 'Gestión de colonias de verano/invierno, turnos quincenales, natatorio, campamentos, alergias y retiros.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil para operadores estacionales de colonias y vacaciones con contingentes, turnos y ficha de menores.',
    supportsMultiBranch: true,
    minorScope: 'primary_minor_scope',
    clinicalScope: 'wellness',
    memberLabel: 'Colono / Participante',
    memberPlural: 'Colonos / Participantes',
    disciplineLabel: 'Programa / Colonia',
    groupLabel: 'Turno / Contingente',
    disciplines: ['Colonia de Verano', 'Colonia de Invierno', 'Pileta y Juegos Acuáticos', 'Campamento Diario', 'Deportes y Talleres'],
    categories: ['Turno Mañana', 'Turno Tarde', 'Jornada Completa', 'Contingente Quincenal'],
    extraFields: [
      { key: 'seasonTurn', label: 'Temporada / Contingente operativo', placeholder: 'Ej. Verano 2026 · Enero Q1', type: 'text', required: true },
      { key: 'authorizedPickups', label: 'Autorizados de retiro y contacto de emergencia', placeholder: 'Nombre y DNI autorizados', type: 'text' },
    ],
    notes: 'Requiere responsable legal, consentimiento digital, declaración de fuente en alergias alimentarias y control estricto de turnos.',
  },
  {
    number: 100,
    code: 'AX-01-100',
    sectorId: '1.10',
    title: 'Plataforma de profesionales independientes',
    description: 'Red/directorio operativo para entrenadores, docentes, kinesiólogos, nutricionistas y psicólogos autónomos con agenda y sedes propias.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía perfil multi-profesional autónomo con roles mixtos (deportivos y sanitarios matriculados) y aislamiento clínico.',
    supportsMultiBranch: true,
    minorScope: 'required_for_minors',
    clinicalScope: 'clinical_restricted',
    planSuggested: 'Universe Enterprise',
    memberLabel: 'Cliente / Paciente',
    memberPlural: 'Clientes / Pacientes',
    disciplineLabel: 'Especialidad / Servicio',
    groupLabel: 'Modalidad / Agenda',
    disciplines: ['Entrenamiento Personalizado', 'Nutrición Deportiva', 'Kinesiología / Readaptación', 'Psicología del Deporte', 'Preparación Física Online'],
    categories: ['Agenda Presencial', 'Agenda Online / Remota', 'Modalidad Híbrida', 'Pack Mensual'],
    extraFields: [
      { key: 'professionalSpecialty', label: 'Especialidad o servicio independiente', placeholder: 'Ej. Kinesiología / Nutrición / Entrenamiento', type: 'text', required: true },
      { key: 'serviceModality', label: 'Modalidad de atención', placeholder: 'Presencial', type: 'select', options: ['Presencial', 'Online / Remota', 'Híbrida', 'A domicilio'] },
    ],
    notes: 'Los roles sanitarios requieren matrícula habilitante y aislamiento clínico; ATHLONIX no emite diagnósticos ni dietas automáticas.',
  },
];

function buildAdaptedRolesForSector(sector: AthlonixSectorMeta, profile: RawProfileSeed): AdaptedRoleOption[] {
  const isWellnessSpaProfile = sector.id === '1.3' && (profile.number === 26 || profile.number === 29);
  const leaderLabel =
    sector.id === '1.4' || sector.id === '1.5'
      ? 'Director/a / Rector'
      : isWellnessSpaProfile
      ? 'Director/a de Spa & Recuperación'
      : sector.id === '1.3'
      ? 'Director/a Clínico / Responsable'
      : sector.id === '1.8'
      ? 'Director/a / Coordinador Público'
      : sector.id === '1.9'
      ? 'Líder de Bienestar / RRHH'
      : sector.id === '1.2'
      ? 'Dueño / Gerente de Sede'
      : 'Presidente / Titular';

  const adminLabel =
    sector.id === '1.4'
      ? 'Secretaría Académica / Registro'
      : isWellnessSpaProfile
      ? 'Coordinador de Cabinas & Turnos Wellness'
      : sector.id === '1.3'
      ? 'Admisión & Coordinación'
      : sector.id === '1.9'
      ? 'Coordinador Corporativo'
      : 'Administrador / Responsable de Registro';

  const coachLabel =
    sector.id === '1.4'
      ? 'Docente / Profesor de Sala'
      : sector.id === '1.5'
      ? 'Capacitador / Docente Formador'
      : sector.id === '1.6'
      ? 'Director Artístico / Tallerista'
      : sector.id === '1.7'
      ? 'Guía / Instructor Habilitado'
      : isWellnessSpaProfile
      ? 'Especialista de Movilidad / Recuperación'
      : sector.id === '1.2'
      ? 'Coach / Instructor de Sala'
      : 'Entrenador / Responsable de Grupo';

  const memberLabel = profile.memberLabel || sector.memberLabel;

  const baseList: AdaptedRoleOption[] = [
    {
      baseRole: 'Administrador',
      ax02Code: inferDefaultAx02RoleForBaseRole('Administrador', sector.id).code,
      displayLabel: adminLabel,
      group: 'Jefes & Alta Dirección',
      canApproveOnboarding: true,
    },
    {
      baseRole: sector.id === '1.2' ? 'Dueño de Gimnasio' : 'Presidente',
      ax02Code: inferDefaultAx02RoleForBaseRole(
        sector.id === '1.2' ? 'Dueño de Gimnasio' : 'Presidente',
        sector.id
      ).code,
      displayLabel: leaderLabel,
      group: 'Jefes & Alta Dirección',
      canApproveOnboarding: true,
    },
    {
      baseRole: 'Profesor',
      ax02Code: inferDefaultAx02RoleForBaseRole('Profesor', sector.id).code,
      displayLabel: coachLabel,
      group: 'Profesores & Cuerpo Técnico',
      canApproveOnboarding: sector.id === '1.4' || sector.id === '1.5' || sector.id === '1.6',
    },
  ];

  if (sector.id === '1.1' || sector.id === '1.7' || sector.id === '1.10') {
    baseList.push({
      baseRole: 'Director Técnico (DT)',
      ax02Code: 'AX-02-024',
      displayLabel:
        sector.id === '1.7'
          ? 'Jefe de Seguridad / Guía Líder'
          : sector.id === '1.10' && profile.number === 95
          ? 'Director Técnico / Coordinador de Combate'
          : 'Director Técnico / Coordinador Deportivo',
      group: 'Profesores & Cuerpo Técnico',
      canApproveOnboarding: true,
    });
    baseList.push({
      baseRole: 'Entrenador',
      ax02Code: inferDefaultAx02RoleForBaseRole('Entrenador', sector.id).code,
      displayLabel: sector.id === '1.10' && profile.number === 95 ? 'Maestro / Instructor Marcial' : 'Entrenador / Formador',
      group: 'Profesores & Cuerpo Técnico',
    });
    baseList.push({
      baseRole: 'Preparador Físico',
      ax02Code: 'AX-02-028',
      displayLabel: 'Preparador Físico / Evaluador',
      group: 'Profesores & Cuerpo Técnico',
    });
  } else if (sector.id === '1.2') {
    baseList.push({
      baseRole: 'Entrenador',
      ax02Code: 'AX-02-034',
      displayLabel: 'Personal Trainer / Coach de Box',
      group: 'Profesores & Cuerpo Técnico',
    });
    baseList.push({
      baseRole: 'Preparador Físico',
      ax02Code: 'AX-02-031',
      displayLabel: 'Especialista en Fuerza y Acondicionamiento',
      group: 'Profesores & Cuerpo Técnico',
    });
  }

  if (sector.clinicalScope !== 'none' || profile.clinicalScope) {
    if (isWellnessSpaProfile) {
      baseList.push({
        baseRole: 'Fisioterapeuta',
        ax02Code: 'AX-02-047',
        displayLabel: 'Masoterapeuta / Especialista en Recuperación (No Clínico)',
        group: 'Salud & Ciencias del Deporte',
        isClinical: false,
        clinicalAccessTier: 'wellness_non_clinical',
        requiresLicense: false,
      });
      baseList.push({
        baseRole: 'Preparador Físico',
        ax02Code: 'AX-02-028',
        displayLabel: 'Coordinador de Recuperación Post-Evento / PF',
        group: 'Profesores & Cuerpo Técnico',
      });
    }
    baseList.push({
      baseRole: 'Fisioterapeuta',
      ax02Code: sector.id === '1.3' ? 'AX-02-041' : 'AX-02-042',
      displayLabel: sector.id === '1.3' ? 'Kinesiólogo / Fisioterapeuta Matriculado (Derivación)' : 'Kinesiólogo / Profesional de Salud',
      group: 'Salud & Ciencias del Deporte',
      isClinical: true,
      clinicalAccessTier: 'clinical_restricted',
      requiresLicense: sector.clinicalScope === 'clinical_restricted' || profile.clinicalScope === 'clinical_restricted',
    });
    baseList.push({
      baseRole: 'Nutricionista',
      ax02Code: 'AX-02-051',
      displayLabel: 'Nutricionista / Educación Alimentaria',
      group: 'Salud & Ciencias del Deporte',
      isClinical: true,
      clinicalAccessTier: 'clinical_restricted',
      requiresLicense: sector.clinicalScope === 'clinical_restricted' || profile.clinicalScope === 'clinical_restricted',
    });
  }

  const memberBaseRole: SportProRole =
    sector.id === '1.2'
      ? 'Cliente'
      : sector.id === '1.4' || sector.id === '1.5' || sector.id === '1.6'
      ? 'Alumno'
      : sector.id === '1.1'
      ? 'Atleta/Deportista'
      : 'Usuario general';

  baseList.push({
    baseRole: memberBaseRole,
    ax02Code: sector.id === '1.1' ? 'AX-02-094' : 'AX-02-091',
    displayLabel: memberLabel,
    group: 'Deportistas, Clientes & Usuarios',
  });

  if ((profile.minorScope || sector.minorProtectionDefault) !== 'optional') {
    baseList.push({
      baseRole: 'Usuario general',
      ax02Code: 'AX-02-091',
      displayLabel: 'Responsable Legal / Padre, Madre o Tutor',
      group: 'Deportistas, Clientes & Usuarios',
    });
  }

  // Enrich with sector-compatible AX-02 institutional roles (deduplicated by ax02Code)
  const seenAx02 = new Set<string>(baseList.map((b) => b.ax02Code).filter(Boolean) as string[]);
  const ax02Compatible = getAx02RolesForSector(sector.id);
  for (const ax of ax02Compatible) {
    if (seenAx02.has(ax.code)) continue;
    seenAx02.add(ax.code);
    baseList.push({
      baseRole: ax.baseRole,
      ax02Code: ax.code,
      displayLabel: `${ax.title} (${ax.code})`,
      description: ax.description,
      group: ax.roleGroup,
      isClinical: ax.clinicalAccessTier === 'clinical_restricted',
      clinicalAccessTier: ax.clinicalAccessTier,
      scopeLevel: ax.scopeLevel,
      canApproveOnboarding: ax.canApproveOnboarding,
      canApproveMinors: ax.canApproveMinors,
      minorSafeguardingRole: ax.minorSafeguardingRole,
      requiresLicense: ax.requiresLicense,
      requiresExpiration: ax.requiresExpiration,
    });
  }

  return baseList;
}

function buildAdaptiveFields(sector: AthlonixSectorMeta, seed: RawProfileSeed): AdaptiveOnboardingField[] {
  const fields: AdaptiveOnboardingField[] = [];
  if (seed.supportsMultiBranch) {
    fields.push({
      key: 'branchPreference',
      label: `${sector.branchTerm} asignada`,
      placeholder: `${sector.branchTerm} Principal`,
      type: 'text',
    });
  }
  const minorScope = seed.minorScope || sector.minorProtectionDefault;
  if (minorScope !== 'optional') {
    fields.push({
      key: 'minorConsentAccepted',
      label: 'Consentimiento digital de responsable legal (obligatorio para menores)',
      placeholder: 'Aceptado',
      type: 'boolean',
      required: minorScope === 'primary_minor_scope',
      helpText: 'Exigible siempre que la persona registrada sea menor de 18 años.',
    });
  }
  const clinicalScope = seed.clinicalScope || sector.clinicalScope;
  if (clinicalScope === 'clinical_restricted') {
    fields.push({
      key: 'clinicalPrivacyAck',
      label: 'Protocolo clínico restringido (sin diagnóstico automático)',
      placeholder: 'Confirmado',
      type: 'boolean',
      required: true,
      helpText: 'Datos clínicos visibles únicamente para profesionales autorizados.',
    });
  }
  if (seed.extraFields) {
    fields.push(...seed.extraFields);
  }
  return fields;
}

export const ATHLONIX_ORG_PROFILES: AthlonixOrgProfile[] = RAW_PROFILE_SEEDS.map((seed) => {
  const sector = ATHLONIX_SECTORS.find((s) => s.id === seed.sectorId) || ATHLONIX_SECTORS[0];
  return {
    id: seed.code,
    number: seed.number,
    code: seed.code,
    sectorId: seed.sectorId,
    sectorName: sector.name,
    title: seed.title,
    description: seed.description,
    active: true,
    planSuggested: seed.planSuggested || sector.defaultPlan,
    branchTerm: sector.branchTerm,
    supportsMultiBranch: Boolean(seed.supportsMultiBranch),
    memberLabel: seed.memberLabel || sector.memberLabel,
    memberPlural: seed.memberPlural || sector.memberPlural,
    disciplineLabel: seed.disciplineLabel || sector.disciplineLabel,
    groupLabel: seed.groupLabel || sector.groupLabel,
    clinicalScope: seed.clinicalScope || sector.clinicalScope,
    minorProtectionDefault: seed.minorScope || sector.minorProtectionDefault,
    defaultDisciplinesOrServices: seed.disciplines || ['Actividad Principal', 'Turno General'],
    defaultCategories: seed.categories || ['General', 'Inicial', 'Avanzado'],
    recommendedModules: sector.recommendedModules,
    adaptedRoles: buildAdaptedRolesForSector(sector, seed),
    adaptiveFields: buildAdaptiveFields(sector, seed),
    auditBaseline: seed.auditBaseline,
    auditEvidence: seed.auditEvidence,
    notes: seed.notes,
  };
});

export const ATHLONIX_PROFILE_BY_ID: Record<string, AthlonixOrgProfile> = Object.fromEntries(
  ATHLONIX_ORG_PROFILES.map((p) => [p.id, p])
);

export function getOrgProfile(profileId?: string | null): AthlonixOrgProfile {
  if (profileId && ATHLONIX_PROFILE_BY_ID[profileId]) {
    return ATHLONIX_PROFILE_BY_ID[profileId];
  }
  return ATHLONIX_ORG_PROFILES[0];
}

export function getOrgProfilesBySector(sectorId: AthlonixSectorId): AthlonixOrgProfile[] {
  return ATHLONIX_ORG_PROFILES.filter((p) => p.sectorId === sectorId);
}

export function inferOrgProfileFromInstitution(inst?: Partial<Institution> | null): AthlonixOrgProfile {
  if (inst?.orgProfileId && ATHLONIX_PROFILE_BY_ID[inst.orgProfileId]) {
    return ATHLONIX_PROFILE_BY_ID[inst.orgProfileId];
  }
  const text = `${inst?.id || ''} ${inst?.name || ''} ${inst?.rubro || ''} ${inst?.plan || ''}`.toLowerCase();
  if (text.includes('empresa') || text.includes('corporat')) return ATHLONIX_PROFILE_BY_ID['AX-01-081'];
  if (
    text.includes('masoterap') ||
    text.includes('masaj') ||
    text.includes('crioter') ||
    text.includes('presoter') ||
    text.includes('miofascial')
  ) {
    return ATHLONIX_PROFILE_BY_ID['AX-01-026'];
  }
  if (text.includes('spa') || text.includes('bienestar') || text.includes('wellness') || text.includes('relajaci')) {
    return ATHLONIX_PROFILE_BY_ID['AX-01-029'];
  }
  if (text.includes('recuperaci')) {
    return ATHLONIX_PROFILE_BY_ID['AX-01-026'];
  }
  if (text.includes('kine') || text.includes('fisio') || text.includes('rehab')) return ATHLONIX_PROFILE_BY_ID['AX-01-021'];
  if (text.includes('nutri')) return ATHLONIX_PROFILE_BY_ID['AX-01-022'];
  if (text.includes('psico')) return ATHLONIX_PROFILE_BY_ID['AX-01-025'];
  if (text.includes('danza') || text.includes('ballet') || text.includes('coreograf')) return ATHLONIX_PROFILE_BY_ID['AX-01-051'];
  if (text.includes('música') || text.includes('musica') || text.includes('conservatorio') || text.includes('instrumento')) return ATHLONIX_PROFILE_BY_ID['AX-01-052'];
  if (text.includes('teatro') || text.includes('escénic') || text.includes('escenic') || text.includes('dramat')) return ATHLONIX_PROFILE_BY_ID['AX-01-053'];
  if (text.includes('artes visuales') || text.includes('plástic') || text.includes('plastic') || text.includes('pintura') || text.includes('escultura')) return ATHLONIX_PROFILE_BY_ID['AX-01-054'];
  if (text.includes('centro cultural') || text.includes('cultural comunit')) return ATHLONIX_PROFILE_BY_ID['AX-01-055'];
  if (text.includes('circo') || text.includes('acrobac')) return ATHLONIX_PROFILE_BY_ID['AX-01-056'];
  if (text.includes('canto') || text.includes('vocal') || text.includes('coro')) return ATHLONIX_PROFILE_BY_ID['AX-01-057'];
  if (text.includes('fotograf') || text.includes('audiovisual') || text.includes('cine')) return ATHLONIX_PROFILE_BY_ID['AX-01-058'];
  if (text.includes('cerámic') || text.includes('ceramic') || text.includes('oficios creativos')) return ATHLONIX_PROFILE_BY_ID['AX-01-059'];
  if (
    text.includes('dojo') ||
    text.includes('marcial') ||
    text.includes('combate') ||
    text.includes('karate') ||
    text.includes('taekwondo') ||
    text.includes('judo') ||
    text.includes('jiu') ||
    text.includes('bjj') ||
    text.includes('boxeo') ||
    text.includes('kickboxing') ||
    text.includes('muay thai') ||
    text.includes('mma')
  ) {
    return ATHLONIX_PROFILE_BY_ID['AX-01-095'];
  }
  if (text.includes('artístic') || text.includes('artistic') || text.includes('arte') || text.includes('cultura')) return ATHLONIX_PROFILE_BY_ID['AX-01-051'];
  if (text.includes('escuela de nataci') || text.includes('matronataci')) return ATHLONIX_PROFILE_BY_ID['AX-01-062'];
  if (
    text.includes('natación') ||
    text.includes('natacion') ||
    text.includes('natatorio') ||
    text.includes('piscina') ||
    text.includes('pileta') ||
    text.includes('aquagym') ||
    text.includes('acuátic') ||
    text.includes('acuatic')
  ) {
    return ATHLONIX_PROFILE_BY_ID['AX-01-061'];
  }
  if (text.includes('gym') || text.includes('smart gym') || text.includes('apex')) return ATHLONIX_PROFILE_BY_ID['AX-01-012'];
  if (text.includes('cross')) return ATHLONIX_PROFILE_BY_ID['AX-01-014'];
  if (text.includes('pilates')) return ATHLONIX_PROFILE_BY_ID['AX-01-015'];
  if (text.includes('yoga')) return ATHLONIX_PROFILE_BY_ID['AX-01-016'];
  if (text.includes('academia') || text.includes('tenis') || text.includes('pádel') || text.includes('padel')) {
    return ATHLONIX_PROFILE_BY_ID['AX-01-007'];
  }
  if (text.includes('escuela') || text.includes('colegio')) return ATHLONIX_PROFILE_BY_ID['AX-01-032'];
  if (text.includes('jardín')) return ATHLONIX_PROFILE_BY_ID['AX-01-031'];
  if (text.includes('municipal') || text.includes('polideportivo')) return ATHLONIX_PROFILE_BY_ID['AX-01-073'];
  if (text.includes('empresa') || text.includes('corporat')) return ATHLONIX_PROFILE_BY_ID['AX-01-081'];
  if (
    text.includes('trekking') ||
    text.includes('senderismo') ||
    text.includes('orientación') ||
    text.includes('orientacion') ||
    text.includes('montaña') ||
    text.includes('montana') ||
    text.includes('aire libre')
  ) {
    return ATHLONIX_PROFILE_BY_ID['AX-01-068'];
  }
  if (text.includes('campamento')) return ATHLONIX_PROFILE_BY_ID['AX-01-069'];
  if (text.includes('recreaci') && text.includes('infantil')) return ATHLONIX_PROFILE_BY_ID['AX-01-098'];
  if (text.includes('colonia') || text.includes('vacaciones')) return ATHLONIX_PROFILE_BY_ID['AX-01-099'];
  if (text.includes('independiente') || text.includes('autónomo') || text.includes('autonomo')) return ATHLONIX_PROFILE_BY_ID['AX-01-100'];
  if (text.includes('vanguardia') || text.includes('pro club')) return ATHLONIX_PROFILE_BY_ID['AX-01-002'];
  return ATHLONIX_ORG_PROFILES[0];
}

export function getDietaryAllergySafetyNotice() {
  return {
    sourceLabel: 'Fuente declarada por el titular/responsable legal y ficha institucional',
    estimationDisclaimer:
      'Los valores nutricionales o calóricos mostrados son estimaciones orientativas basadas en tablas estándar de referencia.',
    nonDiagnosticNotice:
      'ATHLONIX no emite diagnósticos médicos, tratamientos clínicos ni dietas terapéuticas automáticas.',
    professionalValidationLabel:
      'Toda pauta alimentaria, manejo de alergias severas o protocolo clínico requiere validación expresa de un/a Nutricionista o profesional de salud habilitado.',
  };
}
