import type { SportProRole } from '../types/sportpro';

export type Ax14CategoryId =
  | '14.1'
  | '14.2'
  | '14.3'
  | '14.4'
  | '14.5'
  | '14.6'
  | '14.7'
  | '14.8'
  | '14.9'
  | '14.10';

export type Stage14AuditBaseline = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type Stage14PrivacyTier =
  | 'aquatic_participant_shared'
  | 'instructor_safety_notes'
  | 'pool_safety_clinical_guarded'
  | 'water_quality_ops'
  | 'family_minor_safeguarding'
  | 'aquatic_direction_private';

export type Stage14ProtectionLevel = 'STANDARD' | 'CONFIDENTIAL' | 'RESTRICTED';

export type Stage14FieldType = 'text' | 'number' | 'date' | 'select' | 'boolean' | 'textarea' | 'url';

export type Stage14CalculatorKind =
  | 'swim_progression_pace'
  | 'pool_safety_watch_coverage'
  | 'water_quality_environment'
  | 'swim_meet_heats_times'
  | 'complex_utilization_programs';

export interface Ax14CapabilityField {
  key: string;
  label: string;
  type: Stage14FieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  unit?: string;
  min?: number;
  max?: number;
}

export interface Ax14CapabilityProfile {
  number: number;
  code: string;
  categoryId: Ax14CategoryId;
  categoryTitle: string;
  title: string;
  description: string;
  hostModuleId: string;
  auditBaseline: Stage14AuditBaseline;
  auditEvidence: string;
  privacyTier: Stage14PrivacyTier;
  protectionLevel: Stage14ProtectionLevel;
  allowedRoles: SportProRole[];
  writeRoles: SportProRole[];
  workflowStates: string[];
  lockable: boolean;
  supportsBatch: boolean;
  requiresMinorConsent?: boolean;
  requiresAptitudeClearance?: boolean;
  requiresNonClinicalBoundary?: boolean;
  requiresSafetyRestriction?: boolean;
  calculatorKind: Stage14CalculatorKind;
  fields: Ax14CapabilityField[];
}

export interface Ax14CategoryMeta {
  id: Ax14CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  hostModules: string[];
  accentColor: string;
}

export const STAGE14_LOCAL_ANALYTICS_NOTICE =
  'Motor acuático determinístico local sin IA paga: reglas de seguridad en piscina, control de calidad de agua, grillas de carriles, series de entrenamiento y Heat Sheets operan con lógica propia y librerías gratuitas.';

export const STAGE14_NON_CLINICAL_BOUNDARY_NOTICE =
  'ALCANCE EDUCATIVO, PREVENTIVO Y OPERATIVO NO CLÍNICO: ATHLONIX no emite diagnósticos médicos, tratamientos kinésicos, indicaciones obstétricas ni terapias clínicas automáticas. Las actividades de movilidad o embarazo exigen certificado de apto físico profesional externo vigente y validación de profesional habilitado.';

export const STAGE14_AQUATIC_DISCIPLINES: string[] = [
  'Matronatación / Bebés (con adulto)',
  'Ambientación y Flotación Inicial',
  'Escuela de Natación — Nivel Inicial',
  'Escuela de Natación — Crol y Espalda',
  'Escuela de Natación — Pecho y Mariposa',
  'Perfeccionamiento y Pre-Equipo',
  'Natación Competitiva y Entrenamiento',
  'Aquagym y Fitness Acuático',
  'Natación Adultos & Miedo al Agua',
  'Aguas Abiertas & Triatlón',
  'Actividad Acuática Preventiva / Movilidad',
  'Programa Acuático Embarazadas (con Apto)',
];

export const STAGE14_WATER_QUALITY_STANDARDS = {
  phMin: 7.2,
  phMax: 7.6,
  freeChlorineMinPpm: 1.0,
  freeChlorineMaxPpm: 3.0,
  combinedChlorineMaxPpm: 0.4,
  turbidityMaxNtu: 0.5,
  sportPoolTempMinC: 26.0,
  sportPoolTempMaxC: 28.5,
  teachingPoolTempMinC: 29.0,
  teachingPoolTempMaxC: 31.0,
  indoorHumidityMinPct: 50,
  indoorHumidityMaxPct: 70,
};

export const ATHLONIX_STAGE14_CATEGORIES: Ax14CategoryMeta[] = [
  {
    id: '14.1',
    title: 'Escuela de natación',
    shortTitle: 'Escuela',
    description: 'Adaptación inicial, niveles de dominio del agua, progresión de 4 estilos, autonomía profunda y pases de nivel.',
    hostModules: ['categorias', 'evaluaciones', 'planificaciones'],
    accentColor: '#3B7DDD',
  },
  {
    id: '14.2',
    title: 'Organización de carriles y grupos',
    shortTitle: 'Carriles',
    description: 'Mapa de carriles por ritmo, cupos máximos, grillas horarias, reubicaciones, listas de espera y asistencia.',
    hostModules: ['turnos', 'instalaciones', 'asistencias'],
    accentColor: '#0284C7',
  },
  {
    id: '14.3',
    title: 'Planificación de entrenamiento acuático',
    shortTitle: 'Entrenamiento',
    description: 'Series con send-off, técnica, accesorios, partidas/vueltas, SWOLF, cronómetros, marcas y transferencia.',
    hostModules: ['entrenamientos', 'planificaciones', 'evaluaciones'],
    accentColor: '#3B7DDD',
  },
  {
    id: '14.4',
    title: 'Seguridad y prevención en piscina',
    shortTitle: 'Seguridad',
    description: 'Rondas de vigilancia, apertura/cierre, elementos de rescate, zona profunda, incidentes y supervisión reforzada.',
    hostModules: ['emergencias', 'evaluaciones', 'instalaciones'],
    accentColor: '#C83246',
  },
  {
    id: '14.5',
    title: 'Calidad del agua y ambiente',
    shortTitle: 'Agua & Clima',
    description: 'Control de pH, cloro libre/combinado, temperatura, químicos, turbidez, filtración, ambiente y alertas automáticas.',
    hostModules: ['mantenimiento', 'instalaciones', 'reportes'],
    accentColor: '#2B8499',
  },
  {
    id: '14.6',
    title: 'Competencias y eventos acuáticos',
    shortTitle: 'Torneos',
    description: 'Torneos internos, armado de series (heats), tiempos, PBs, postas, jueces/DQ, Heat Sheets y pruebas participativas.',
    hostModules: ['competencias', 'eventos', 'arbitraje'],
    accentColor: '#6E5DC6',
  },
  {
    id: '14.7',
    title: 'Actividades acuáticas especiales',
    shortTitle: 'Especiales',
    description: 'Aquagym, adultos, nado libre, adultos mayores, movilidad preventiva, matronatación, embarazadas con apto y triatlón.',
    hostModules: ['entrenamientos', 'turnos', 'inscripcion_integral'],
    accentColor: '#735EC2',
  },
  {
    id: '14.8',
    title: 'Staff acuático',
    shortTitle: 'Staff',
    description: 'Reválidas de guardavidas, matriz de guardia, asignación docente, RCP/DEA, evaluaciones, suplentes y briefings.',
    hostModules: ['recursos_humanos', 'emergencias', 'cursos'],
    accentColor: '#C68A32',
  },
  {
    id: '14.9',
    title: 'Familias y alumnos',
    shortTitle: 'Familias',
    description: 'Autorización de vestuarios, retiros seguros, primera clase, avisos de pase, vista familiar, hallazgos, kits y encuestas.',
    hostModules: ['portal_familias', 'objetos_perdidos', 'equipaciones_kit', 'encuestas'],
    accentColor: '#2E8B6D',
  },
  {
    id: '14.10',
    title: 'Operación del complejo acuático',
    shortTitle: 'Operación',
    description: 'Agenda multipileta, alquiler externo de carriles, armado de eventos, vestuarios, préstamos, calderas, señalética y reportes.',
    hostModules: ['instalaciones', 'lockers_accesos', 'inventario', 'mantenimiento', 'reportes'],
    accentColor: '#2B8499',
  },
];

const LEADERSHIP_WRITE: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const INSTRUCTOR_TEAM_WRITE: SportProRole[] = [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Profesor', 'Entrenador', 'Preparador Físico'];
const OPS_STAFF_WRITE: SportProRole[] = [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Profesor', 'Entrenador'];
const SAFETY_HEALTH_WRITE: SportProRole[] = [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Profesor', 'Fisioterapeuta'];
const ALL_AQUATIC_READ: SportProRole[] = [
  ...INSTRUCTOR_TEAM_WRITE,
  'Fisioterapeuta',
  'Nutricionista',
  'Alumno',
  'Atleta/Deportista',
  'Cliente',
  'Usuario general',
];
const STAFF_ONLY_READ: SportProRole[] = [...INSTRUCTOR_TEAM_WRITE, 'Fisioterapeuta', 'Nutricionista'];
const GUARDED_READ: SportProRole[] = [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Profesor', 'Fisioterapeuta', 'Usuario general'];

const BASE_WORKFLOW = ['Borrador', 'Activo', 'Validado', 'Cerrado'];

interface CapSeedSpec {
  num: number;
  cat: Ax14CategoryId;
  title: string;
  desc: string;
  host: string;
  baseline?: Stage14AuditBaseline;
  evidence: string;
  tier: Stage14PrivacyTier;
  protection?: Stage14ProtectionLevel;
  readRoles?: SportProRole[];
  writeRoles?: SportProRole[];
  calc: Stage14CalculatorKind;
  lockable?: boolean;
  batch?: boolean;
  minorConsent?: boolean;
  aptitudeClearance?: boolean;
  nonClinical?: boolean;
  safetyRestricted?: boolean;
  extraFields?: Ax14CapabilityField[];
}

const CAT_TITLES: Record<Ax14CategoryId, string> = {
  '14.1': 'Escuela de natación',
  '14.2': 'Organización de carriles y grupos',
  '14.3': 'Planificación de entrenamiento acuático',
  '14.4': 'Seguridad y prevención en piscina',
  '14.5': 'Calidad del agua y ambiente',
  '14.6': 'Competencias y eventos acuáticos',
  '14.7': 'Actividades acuáticas especiales',
  '14.8': 'Staff acuático',
  '14.9': 'Familias y alumnos',
  '14.10': 'Operación del complejo acuático',
};

const CORE_SWIM_FIELDS: Ax14CapabilityField[] = [
  { key: 'basinName', label: 'Pileta / Vaso', type: 'select', required: true, options: ['Piscina Climatizada 25m (6 carriles)', 'Piscina Olímpica 50m (8 carriles)', 'Pileta de Enseñanza (Poco Profunda)', 'Pileta Terapéutica / Matronatación'] },
  { key: 'targetLevel', label: 'Nivel / Grupo', type: 'select', required: false, options: ['Ambientación', 'Flotación Inicial', 'Nivel 1 (Crol Básico)', 'Nivel 2 (Espalda/Crol)', 'Nivel 3 (Pecho/Mariposa)', 'Pre-Equipo / Equipo', 'Adultos / Aquagym'] },
  { key: 'summaryNotes', label: 'Observaciones técnicas u operativas', type: 'textarea', required: true, placeholder: 'Registrar detalle técnico, pedagógico o de seguridad...' },
];

const CAP_SPECS: CapSeedSpec[] = [
  // 14.1 Escuela de natación (001-010)
  {
    num: 1, cat: '14.1', title: 'Evaluación de adaptación inicial al medio acuático',
    desc: 'Valoración diagnóstica pedagógica del ingreso al agua, inmersión de rostro, control de pánico y comodidad inicial.',
    host: 'evaluaciones', baseline: 'FALTANTE', evidence: 'Existían evaluaciones deportivas genéricas sin ficha de adaptación inicial al medio acuático.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace', minorConsent: true,
    extraFields: [
      { key: 'waterConfidenceScore', label: 'Confianza inicial (1-5)', type: 'number', min: 1, max: 5, required: true },
      { key: 'faceImmersionOk', label: 'Sumersión facial voluntaria', type: 'boolean' },
      { key: 'bubbleControlOk', label: 'Exhalación (burbujas) en agua', type: 'boolean' },
    ],
  },
  {
    num: 2, cat: '14.1', title: 'Clasificación por nivel de dominio del agua',
    desc: 'Ubicación estructurada del alumno por nivel acuático (Burbuja, Pez, Delfín, Tiburón, Perfeccionamiento).',
    host: 'categorias', baseline: 'PARCIAL', evidence: 'categoriesUtils.ts incluye presets de niveles para Natación y AX-01-062 define niveles escuela, sin motor de clasificación por dominio.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace', batch: true,
    extraFields: [
      { key: 'assignedLevelBadge', label: 'Nivel asignado', type: 'select', required: true, options: ['Burbuja / Inicial', 'Pez / Flotación', 'Delfín / Crol-Espalda', 'Tiburón / 4 Estilos', 'Perfeccionamiento'] },
      { key: 'maxWaterDepthCm', label: 'Profundidad máxima habilitada (cm)', type: 'number', min: 50, max: 300, unit: 'cm' },
    ],
  },
  {
    num: 3, cat: '14.1', title: 'Progresión de flotación y respiración',
    desc: 'Seguimiento paso a paso de flotación ventral, dorsal, rolido postural y ritmo respiratorio acuático.',
    host: 'categorias', baseline: 'FALTANTE', evidence: 'No existía matriz pedagógica de flotación ventral/dorsal y control respiratorio.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'ventralFloatSec', label: 'Flotación ventral (seg)', type: 'number', min: 0, max: 120, unit: 's' },
      { key: 'dorsalFloatSec', label: 'Flotación dorsal (seg)', type: 'number', min: 0, max: 120, unit: 's' },
    ],
  },
  {
    num: 4, cat: '14.1', title: 'Secuencia pedagógica de desplazamiento básico',
    desc: 'Progresión desde desplazamiento asistido y deslizamiento hidrodinámico hasta patada continua autónoma.',
    host: 'planificaciones', baseline: 'FALTANTE', evidence: 'No existía registro secuencial de deslizamiento y desplazamiento elemental sin apoyos.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'autonomousMeters', label: 'Metros autónomos continuos', type: 'number', min: 0, max: 100, unit: 'm' },
      { key: 'glideDistanceM', label: 'Deslizamiento sin batido (m)', type: 'number', min: 0, max: 15, unit: 'm' },
    ],
  },
  {
    num: 5, cat: '14.1', title: 'Plan de enseñanza de crol por nivel',
    desc: 'Contenidos escalonados de patada alternada, brazada aérea, recobro, rolido y respiración lateral en crol.',
    host: 'planificaciones', baseline: 'FALTANTE', evidence: 'Faltaba currícula progresiva específica de enseñanza de estilo crol.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace', batch: true,
    extraFields: [
      { key: 'strokeStage', label: 'Etapa técnica Crol', type: 'select', options: ['Patada con tabla', 'Brazada unilateral', 'Coordinación completa 25m', 'Respiración bilateral 50m+'] },
    ],
  },
  {
    num: 6, cat: '14.1', title: 'Plan de enseñanza de espalda por nivel',
    desc: 'Enseñanza progresiva de posición dorsal horizontal, patada continua, recobro con pulgar arriba y orientación con banderines.',
    host: 'planificaciones', baseline: 'FALTANTE', evidence: 'No existía plan curricular por etapas de estilo espalda.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace', batch: true,
    extraFields: [
      { key: 'strokeStage', label: 'Etapa técnica Espalda', type: 'select', options: ['Flotación dorsal + patada', 'Brazada alternada sin rolido', 'Rolido de hombros + banderines', 'Vuelta dorsal completa'] },
    ],
  },
  {
    num: 7, cat: '14.1', title: 'Plan de enseñanza de pecho por nivel',
    desc: 'Coordinación específica de patada simétrica con dorsiflexión de tobillo, tracción subacuática y fase de deslizamiento en pecho.',
    host: 'planificaciones', baseline: 'FALTANTE', evidence: 'No existía plan pedagógico específico para coordinación simétrica de pecho.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'strokeStage', label: 'Etapa técnica Pecho', type: 'select', options: ['Patada fuera/borde', 'Patada con tabla sin látigo ilegal', 'Respiración + tracción', 'Timing completo y filipina'] },
    ],
  },
  {
    num: 8, cat: '14.1', title: 'Plan de enseñanza de mariposa por nivel',
    desc: 'Enseñanza progresiva de ondulación corporal, doble patada delfín por ciclo, entrada simétrica y respiración oportuna.',
    host: 'planificaciones', baseline: 'FALTANTE', evidence: 'No existía progresión pedagógica de estilo mariposa por niveles.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'strokeStage', label: 'Etapa técnica Mariposa', type: 'select', options: ['Ondulación subacuática', 'Un brazo + respiración frontal', 'Mariposa 2-2-2', '25m/50m ritmo completo'] },
    ],
  },
  {
    num: 9, cat: '14.1', title: 'Control de autonomía y desplazamiento sin apoyo en zona profunda',
    desc: 'Habilitación formal de flotación vertical, cambio de dirección y salida segura desde zona de mayor profundidad.',
    host: 'categorias', baseline: 'FALTANTE', evidence: 'No existía compuerta formal de autonomía antes de acceder a zona profunda.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'pool_safety_watch_coverage', minorConsent: true, lockable: true,
    extraFields: [
      { key: 'deepZoneCleared', label: 'Apto zona profunda (>1.40m)', type: 'boolean', required: true },
      { key: 'treadingWaterSec', label: 'Flotación vertical sostenida (seg)', type: 'number', min: 0, max: 300, unit: 's' },
    ],
  },
  {
    num: 10, cat: '14.1', title: 'Evaluación periódica de pase de nivel en escuela de natación',
    desc: 'Acta pedagógica de evaluación trimestral o mensual para promover de nivel y habilitar nuevos carriles y horarios.',
    host: 'evaluaciones', baseline: 'FALTANTE', evidence: 'No existía rúbrica de promoción de nivel ni emisión de pase de escuela.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace', lockable: true, batch: true, minorConsent: true,
    extraFields: [
      { key: 'promotionApproved', label: 'Aprueba pase de nivel', type: 'boolean', required: true },
      { key: 'nextLevelTarget', label: 'Nivel destino', type: 'select', options: ['Pez / Flotación', 'Delfín / Crol-Espalda', 'Tiburón / 4 Estilos', 'Perfeccionamiento', 'Pre-Equipo'] },
    ],
  },

  // 14.2 Organización de carriles y grupos (011-020)
  {
    num: 11, cat: '14.2', title: 'Mapa de carriles por nivel y ritmo de nado',
    desc: 'Distribución visual y operativa de los andariveles 1 a 8 según velocidad base (seg/100m) y nivel de dominio.',
    host: 'turnos', baseline: 'PARCIAL', evidence: 'instalacionesUtils.ts define sp_3 con 6 andariveles pero sin mapa por ritmo ni nivel.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'laneNumber', label: 'Número de carril', type: 'number', min: 1, max: 10, required: true },
      { key: 'basePace100mSec', label: 'Ritmo base 100m (seg)', type: 'number', min: 45, max: 240, unit: 's', required: true },
    ],
  },
  {
    num: 12, cat: '14.2', title: 'Asignación de alumnos a carriles según velocidad y objetivo',
    desc: 'Emparejamiento ordenado de nadadores en andariveles compatibles para evitar congestión y choques en vueltas.',
    host: 'turnos', baseline: 'FALTANTE', evidence: 'Las reservas de turno no asignaban carril ni compatibilidad de velocidad.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace', batch: true,
    extraFields: [
      { key: 'laneNumber', label: 'Carril asignado', type: 'number', min: 1, max: 10, required: true },
      { key: 'basePace100mSec', label: 'Tiempo promedio 100m (seg)', type: 'number', min: 45, max: 240, unit: 's' },
    ],
  },
  {
    num: 13, cat: '14.2', title: 'Control de capacidad máxima de nadadores por carril',
    desc: 'Límite estricto por ancho de andarivel, modalidad (escuela vs entrenamiento vs nado libre) y visibilidad.',
    host: 'instalaciones', baseline: 'PARCIAL', evidence: 'sp_3 registra capacidad global (28) pero no límite máximo granular por carril.',
    tier: 'water_quality_ops', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'laneNumber', label: 'Carril', type: 'number', min: 1, max: 10, required: true },
      { key: 'assignedSwimmers', label: 'Nadadores asignados', type: 'number', min: 0, max: 20, required: true },
      { key: 'maxSwimmersPerLane', label: 'Tope máximo del carril', type: 'number', min: 1, max: 14, required: true },
    ],
  },
  {
    num: 14, cat: '14.2', title: 'Grilla horaria de carriles por pileta y franja',
    desc: 'Matriz horaria de bloques de 45/60 minutos indicando qué grupo, escuela o equipo ocupa cada carril.',
    host: 'turnos', baseline: 'PARCIAL', evidence: 'BookingsModule cubre franjas horarias de reserva pero sin desglose por carril y pileta.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs', batch: true,
    extraFields: [
      { key: 'timeSlot', label: 'Franja horaria', type: 'text', required: true, placeholder: 'Ej: 18:00 - 18:50' },
      { key: 'laneNumber', label: 'Carril', type: 'number', min: 1, max: 10 },
    ],
  },
  {
    num: 15, cat: '14.2', title: 'Reglas de convivencia y sentido de circulación en carril',
    desc: 'Normativa de nado por derecha (sentido antihorario), sobrepasos en pared, descanso en esquinas y respeto de send-off.',
    host: 'instalaciones', baseline: 'FALTANTE', evidence: 'No existía reglamento estructurado de circulación y etiqueta de carril.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'circulationDirection', label: 'Sentido de nado', type: 'select', options: ['Derecha (Antihorario estándar)', 'Carril doble paralelo (2 personas)', 'Unidireccional serie'] },
    ],
  },
  {
    num: 16, cat: '14.2', title: 'Distribución de carriles para nado libre, escuela y equipo',
    desc: 'Balance diario entre carriles dedicados a escuela infantil, nado libre recreativo, aquagym y plantel competitivo.',
    host: 'turnos', baseline: 'FALTANTE', evidence: 'No existía asignación porcentual por modalidad dentro de la misma pileta.',
    tier: 'water_quality_ops', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'modalityUse', label: 'Modalidad principal', type: 'select', required: true, options: ['Escuela de Natación', 'Nado Libre Socios', 'Plantel Competitivo', 'Aquagym / Especial', 'Alquiler Externo'] },
      { key: 'lanesCount', label: 'Cantidad de carriles', type: 'number', min: 1, max: 10 },
    ],
  },
  {
    num: 17, cat: '14.2', title: 'Gestión de cambios y reubicación de nivel/carril',
    desc: 'Flujo trazado para mover a un alumno a otro ritmo o turno tras evaluación o cambio de disponibilidad.',
    host: 'turnos', baseline: 'FALTANTE', evidence: 'No existía registro formal de reubicación de carril con historial y aviso.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'previousLane', label: 'Carril / Nivel previo', type: 'text', required: true },
      { key: 'newLane', label: 'Carril / Nivel nuevo', type: 'text', required: true },
    ],
  },
  {
    num: 18, cat: '14.2', title: 'Control de cupos y lista de espera por nivel y horario',
    desc: 'Cola ordenada de interesados cuando el carril/nivel alcanza su tope de seguridad.',
    host: 'turnos', baseline: 'FALTANTE', evidence: 'BookingsModule no diferenciaba lista de espera por nivel acuático y horario.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'waitlistCount', label: 'Personas en espera', type: 'number', min: 0, max: 100 },
      { key: 'availableSpots', label: 'Cupos libres actuales', type: 'number', min: 0, max: 30 },
    ],
  },
  {
    num: 19, cat: '14.2', title: 'Tablero de ocupación de carriles en tiempo real',
    desc: 'Saturación actual por carril y porcentaje de ocupación respecto del tope seguro de natatorio.',
    host: 'instalaciones', baseline: 'FALTANTE', evidence: 'No existía indicador de densidad por carril para recepción y deck.',
    tier: 'water_quality_ops', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'assignedSwimmers', label: 'Nadadores en agua', type: 'number', min: 0, max: 120, required: true },
      { key: 'maxCapacity', label: 'Capacidad total activa', type: 'number', min: 1, max: 120, required: true },
    ],
  },
  {
    num: 20, cat: '14.2', title: 'Registro de asistencia por grupo, nivel y carril',
    desc: 'Toma de presente en borde de pileta verificando ingreso al agua, carril asignado y ausencias para recupero.',
    host: 'asistencias', baseline: 'PARCIAL', evidence: 'AttendanceModule permite presente general pero sin trazabilidad por nivel acuático y carril.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs', batch: true,
    extraFields: [
      { key: 'presentCount', label: 'Presentes en agua', type: 'number', min: 0, max: 40, required: true },
      { key: 'enrolledCount', label: 'Inscriptos del turno', type: 'number', min: 1, max: 40, required: true },
    ],
  },

  // 14.3 Planificación de entrenamiento acuático (021-030)
  {
    num: 21, cat: '14.3', title: 'Planificación semanal de sesiones de entrenamiento acuático',
    desc: 'Macro y microciclo semanal en metros, zonas energéticas, estilos y objetivos técnicos de natación.',
    host: 'planificaciones', baseline: 'PARCIAL', evidence: 'planningUtils.ts contempla la disciplina Natación de manera general sin métricas acuáticas semanales.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'weeklyPlannedMeters', label: 'Volumen semanal objetivo (m)', type: 'number', min: 500, max: 90000, unit: 'm', required: true },
      { key: 'sessionsCount', label: 'Sesiones semanales', type: 'number', min: 1, max: 14 },
    ],
  },
  {
    num: 22, cat: '14.3', title: 'Constructor de series, bloques, distancias y pausas (send-off)',
    desc: 'Diseño estructurado de entrada en calor, bloque técnico, serie principal y vuelta a la calma con intervalos en seg.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'TrainingsModule no calculaba volumen en metros ni tiempos send-off de natación.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'repsCount', label: 'Repeticiones', type: 'number', min: 1, max: 50, required: true },
      { key: 'repDistanceMeters', label: 'Distancia por repetición (m)', type: 'number', min: 25, max: 1500, unit: 'm', required: true },
      { key: 'sendOffSec', label: 'Salida / Send-off (seg)', type: 'number', min: 20, max: 1200, unit: 's' },
    ],
  },
  {
    num: 23, cat: '14.3', title: 'Registro de trabajo de patada, técnica y accesorios',
    desc: 'Control de metros específicos con tabla, pull-buoy, manoplas, snorkel frontal o aletas cortas.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía discriminación de volumen con accesorios ni proporción de patada/técnica.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'gearUsed', label: 'Accesorio principal', type: 'select', options: ['Tabla de patada', 'Pull-buoy', 'Manoplas', 'Aletas cortas', 'Snorkel frontal', 'Sin accesorios'] },
      { key: 'drillMeters', label: 'Metros de técnica/patada', type: 'number', min: 50, max: 6000, unit: 'm' },
    ],
  },
  {
    num: 24, cat: '14.3', title: 'Progresión técnica de partidas y vueltas americanas/olímpicas',
    desc: 'Evaluación de reacción desde partidor, flecha subacuática (hasta 15m reglamentarios), toque y giro rápido.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'Faltaba módulo técnico de salidas desde banco y virajes en pared.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'turnType', label: 'Tipo de viraje / salida', type: 'select', options: ['Salida track-start', 'Vuelta americana (crol/espalda)', 'Vuelta abierta (pecho/mariposa)', 'Relevo en plataforma'] },
      { key: 'underwaterMeters', label: 'Subacuático observado (m)', type: 'number', min: 0, max: 15, unit: 'm' },
    ],
  },
  {
    num: 25, cat: '14.3', title: 'Control de frecuencia y eficiencia de brazada (SWOLF)',
    desc: 'Cálculo determinístico del índice SWOLF (segundos en largo + cantidad de brazadas) para eficiencia técnica.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía cálculo de SWOLF ni conteo de ciclos por largo de 25m/50m.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'lengthSeconds', label: 'Tiempo en 25m (seg)', type: 'number', min: 10, max: 90, unit: 's', required: true },
      { key: 'strokeCount', label: 'Brazadas en 25m', type: 'number', min: 8, max: 45, required: true },
    ],
  },
  {
    num: 26, cat: '14.3', title: 'Ejercicios de respiración bilateral y control subacuático',
    desc: 'Control de patrón respiratorio cada 3/5 brazadas, simetría de rolido y apneas seguras siempre supervisadas.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía registro de ejercicios de respiración bilateral con reglas de seguridad subacuática.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'breathingPattern', label: 'Patrón respiratorio', type: 'select', options: ['Cada 2 brazadas (lateral)', 'Bilateral cada 3 brazadas', 'Pirámide 3-5-3 supervisada'] },
    ],
  },
  {
    num: 27, cat: '14.3', title: 'Test cronometrado de distancias de referencia',
    desc: 'Toma estandarizada de marcas en 25m, 50m, 100m, 200m o 400m libre/estilo para ajustar carriles y zonas.',
    host: 'evaluaciones', baseline: 'FALTANTE', evidence: 'Evaluaciones físicas no incluían tests cronometrados por distancia de piscina.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times', batch: true,
    extraFields: [
      { key: 'distanceMeters', label: 'Distancia prueba', type: 'select', required: true, options: ['25m', '50m', '100m', '200m', '400m'] },
      { key: 'recordedTimeSec', label: 'Tiempo registrado (seg)', type: 'number', min: 10, max: 900, unit: 's', required: true },
    ],
  },
  {
    num: 28, cat: '14.3', title: 'Comparativa histórica de tiempos y marcas por estilo',
    desc: 'Evolución cronológica de tiempos por nadador, estilo y longitud de piscina (25m vs 50m).',
    host: 'evaluaciones', baseline: 'FALTANTE', evidence: 'No existía comparador de delta de tiempo frente a marca previa por prueba acuática.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times',
    extraFields: [
      { key: 'previousBestSec', label: 'Marca previa (seg)', type: 'number', min: 10, max: 900, unit: 's', required: true },
      { key: 'currentTimeSec', label: 'Marca actual (seg)', type: 'number', min: 10, max: 900, unit: 's', required: true },
    ],
  },
  {
    num: 29, cat: '14.3', title: 'Control de volumen semanal acumulado en metros y zonas',
    desc: 'Auditoría determinística del metraje total acumulado (Z1 regenerativo a Z5 velocidad) sin sobresaturación.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía acumulador semanal de metros nadados por zona aeróbica/anaeróbica.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'aerobicMeters', label: 'Metros aeróbicos (Z1-Z3)', type: 'number', min: 0, max: 60000, unit: 'm' },
      { key: 'thresholdSpeedMeters', label: 'Metros umbral/velocidad (Z4-Z5)', type: 'number', min: 0, max: 25000, unit: 'm' },
    ],
  },
  {
    num: 30, cat: '14.3', title: 'Registro técnico de transferencia a aguas abiertas / triatlón',
    desc: 'Simulación en piscina de orientación visual (sighting), nado en grupo (drafting) y ritmo sostenido.',
    host: 'evaluaciones', baseline: 'FALTANTE', evidence: 'Faltaba módulo de habilidades de aguas abiertas dentro del natatorio.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'sightingFrequency', label: 'Frecuencia de avistaje', type: 'select', options: ['Cada 6 brazadas', 'Cada 8 brazadas', 'Cada 10 brazadas'] },
      { key: 'targetPace100mSec', label: 'Ritmo crucero 100m (seg)', type: 'number', min: 60, max: 240, unit: 's' },
    ],
  },

  // 14.4 Seguridad y prevención en piscina (031-040)
  {
    num: 31, cat: '14.4', title: 'Rondas periódicas de vigilancia y verificación de visibilidad del fondo',
    desc: 'Bitácora horaria del guardavidas verificando visibilidad cristalina de la línea de fondo y ausencias de puntos ciegos.',
    host: 'emergencias', baseline: 'FALTANTE', evidence: 'No existía bitácora de rondas visuales ni checklist de visibilidad del fondo de pileta.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage', batch: true,
    extraFields: [
      { key: 'bottomDrainVisible', label: 'Rejilla de fondo 100% visible', type: 'boolean', required: true },
      { key: 'swimmersInWater', label: 'Bañistas en espejo de agua', type: 'number', min: 0, max: 150, required: true },
      { key: 'activeLifeguards', label: 'Guardavidas en puesto activo', type: 'number', min: 0, max: 8, required: true },
    ],
  },
  {
    num: 32, cat: '14.4', title: 'Plan de prevención y protocolo de rescate acuático por pileta',
    desc: 'Procedimiento específico por vaso (acceso ambulancia, zonas de extracción, roles de primer y segundo interviniente).',
    host: 'emergencias', baseline: 'PARCIAL', evidence: 'emergencyUtils.ts incluye la emergencia Ahogamiento / Piscina pero sin ficha específica por vaso.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage', lockable: true,
    extraFields: [
      { key: 'extractionPoint', label: 'Punto de extracción en deck', type: 'text', required: true, placeholder: 'Ej: Borde lateral oeste acceso ambulancia' },
    ],
  },
  {
    num: 33, cat: '14.4', title: 'Checklist de apertura y cierre seguro del natatorio',
    desc: 'Verificación pre-apertura (agua, rescate, cubiertas retiradas, cerraduras) y cierre sin personas en vestuarios o vasos.',
    host: 'emergencias', baseline: 'FALTANTE', evidence: 'No existía checklist obligatorio de apertura y cierre seguro de piscina.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage', lockable: true,
    extraFields: [
      { key: 'shiftMoment', label: 'Momento operativo', type: 'select', required: true, options: ['Apertura matutina', 'Cambio de turno', 'Cierre nocturno'] },
      { key: 'waterClearVerified', label: 'Espejo de agua despejado verificado', type: 'boolean', required: true },
    ],
  },
  {
    num: 34, cat: '14.4', title: 'Inventario y revisión de elementos de rescate',
    desc: 'Inspección diaria de torpedo, aro salvavidas, tabla espinal con sujetadores, botiquín de oxígeno y DEA operativo.',
    host: 'emergencias', baseline: 'PARCIAL', evidence: 'EmergencyModule lista tabla espinal y DEA generales sin checklist diario específico de rescate acuático.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage',
    extraFields: [
      { key: 'rescueTubeOk', label: 'Torpedo / Zunchos íntegros', type: 'boolean', required: true },
      { key: 'spinalBoardReady', label: 'Tabla espinal + inmovilizador listo', type: 'boolean', required: true },
      { key: 'deaBatteryOk', label: 'DEA con parches vigentes', type: 'boolean', required: true },
    ],
  },
  {
    num: 35, cat: '14.4', title: 'Control de zonas de profundidad y habilitación de acceso a zona profunda',
    desc: 'Señalización física (corchera divisoria) y permiso verificado antes de cruzar a sectores de >1.40m.',
    host: 'emergencias', baseline: 'PARCIAL', evidence: 'emergencyUtils.ts registra safetyPoints genéricos sin control de línea divisoria ni pase a zona profunda.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'pool_safety_watch_coverage', minorConsent: true,
    extraFields: [
      { key: 'depthBoundaryDividerInstalled', label: 'Corchera divisoria de profundidad instalada', type: 'boolean', required: true },
      { key: 'zoneDepthCm', label: 'Profundidad máxima de la zona (cm)', type: 'number', min: 60, max: 350, unit: 'cm' },
    ],
  },
  {
    num: 36, cat: '14.4', title: 'Registro confidencial de incidentes, rescates y asistencia en piscina',
    desc: 'Bitácora restringida de asistencias preventivas, rescates en agua, derivaciones médicas y trazabilidad legal.',
    host: 'emergencias', baseline: 'PARCIAL', evidence: 'EmergencyModule posee registro PIR general pero sin campos acuáticos ni restricción confidencial reforzada.',
    tier: 'pool_safety_clinical_guarded', protection: 'RESTRICTED', calc: 'pool_safety_watch_coverage', readRoles: GUARDED_READ, writeRoles: SAFETY_HEALTH_WRITE, lockable: true, nonClinical: true, safetyRestricted: true,
    extraFields: [
      { key: 'incidentSeverity', label: 'Clasificación del evento', type: 'select', required: true, options: ['Asistencia preventiva menor', 'Extracción con consciencia', 'Emergencia con derivación sanitaria', 'Golpe / Trauma en deck'] },
      { key: 'medicalReferralDone', label: 'Derivación a profesional de salud / 107', type: 'boolean' },
    ],
  },
  {
    num: 37, cat: '14.4', title: 'Validación de autonomía de nado para permanencia sin elementos de flotación',
    desc: 'Aprobación registrada de retiro de flotadores tras demostrar flotación y desplazamiento seguro sin asistencia.',
    host: 'evaluaciones', baseline: 'FALTANTE', evidence: 'No existía autorización registrada para retirar elementos de flotación en menores.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'swim_progression_pace', minorConsent: true, lockable: true,
    extraFields: [
      { key: 'withoutFloatationApproved', label: 'Autonomía sin flotadores aprobada', type: 'boolean', required: true },
    ],
  },
  {
    num: 38, cat: '14.4', title: 'Prueba de suficiencia acuática para actividades en agua profunda',
    desc: 'Prueba práctica obligatoria (25m continuos + flotación vertical 60s + salida por borde) para campamentos o agua profunda.',
    host: 'evaluaciones', baseline: 'FALTANTE', evidence: 'No existía examen estandarizado de suficiencia acuática previa a actividades en profundidad.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'pool_safety_watch_coverage', minorConsent: true, lockable: true,
    extraFields: [
      { key: 'testPassed', label: 'Prueba 25m + 60s vertical aprobada', type: 'boolean', required: true },
      { key: 'testDistanceM', label: 'Distancia completada sin apoyo (m)', type: 'number', min: 0, max: 100, unit: 'm' },
    ],
  },
  {
    num: 39, cat: '14.4', title: 'Nómina confidencial de alumnos bajo supervisión reforzada en pileta',
    desc: 'Lista de resguardo interno para profesores y guardavidas sobre alumnos que requieren brazalete identificador o vigilancia cercana (sin diagnóstico clínico).',
    host: 'emergencias', baseline: 'FALTANTE', evidence: 'No existía nómina operativa confidencial de supervisión reforzada con protección de privacidad.',
    tier: 'pool_safety_clinical_guarded', protection: 'RESTRICTED', calc: 'pool_safety_watch_coverage', readRoles: GUARDED_READ, writeRoles: SAFETY_HEALTH_WRITE, minorConsent: true, nonClinical: true, safetyRestricted: true,
    extraFields: [
      { key: 'supervisionMeasure', label: 'Medida operativa preventiva', type: 'select', required: true, options: ['Pulsera identificatoria visible', 'Asignación a carril próximo al borde', 'Acompañamiento 1:1 en agua', 'Restricción temporal a zona baja'] },
    ],
  },
  {
    num: 40, cat: '14.4', title: 'Registro de simulacros de evacuación y rescate en espejo de agua',
    desc: 'Actas de simulacros cronometrados con medición de tiempo de respuesta, extracción con tabla y coordinación de llamadas.',
    host: 'emergencias', baseline: 'FALTANTE', evidence: 'No existía registro cronometrado de simulacros de rescate en espejo de agua.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage', lockable: true,
    extraFields: [
      { key: 'responseSeconds', label: 'Tiempo total de extracción (seg)', type: 'number', min: 10, max: 600, unit: 's', required: true },
      { key: 'participantsCount', label: 'Integrantes de staff participantes', type: 'number', min: 1, max: 40 },
    ],
  },

  // 14.5 Calidad del agua y ambiente (041-050)
  {
    num: 41, cat: '14.5', title: 'Registro diario de pH del agua por pileta y franja horaria',
    desc: 'Medición periódica (mañana/tarde/noche) evaluando rango óptimo 7.2 a 7.6 con alerta inmediata por desvío.',
    host: 'mantenimiento', baseline: 'PARCIAL', evidence: 'instalacionesUtils.ts tiene ticket puntual mnt_2 de pH/cloro sin series horarias ni validación numérica.',
    tier: 'water_quality_ops', calc: 'water_quality_environment', batch: true,
    extraFields: [
      { key: 'phValue', label: 'Valor pH medido', type: 'number', min: 5.5, max: 9.0, required: true },
      { key: 'measurementHour', label: 'Franja horaria', type: 'select', required: true, options: ['07:00 Apertura', '13:00 Mediodía', '18:00 Pico Tarde', '21:30 Cierre'] },
    ],
  },
  {
    num: 42, cat: '14.5', title: 'Registro de cloro libre, cloro combinado y desinfección',
    desc: 'Control fotométrico/DPD de cloro libre (1.0–3.0 ppm) y cloraminas (<0.4 ppm) para seguridad sanitaria.',
    host: 'mantenimiento', baseline: 'PARCIAL', evidence: 'mnt_2 y toxicología mencionan cloro sin planilla diaria de cloro libre y combinado.',
    tier: 'water_quality_ops', calc: 'water_quality_environment', batch: true,
    extraFields: [
      { key: 'freeChlorinePpm', label: 'Cloro libre (ppm)', type: 'number', min: 0, max: 10, unit: 'ppm', required: true },
      { key: 'combinedChlorinePpm', label: 'Cloro combinado (ppm)', type: 'number', min: 0, max: 5, unit: 'ppm', required: true },
    ],
  },
  {
    num: 43, cat: '14.5', title: 'Control de temperatura del agua según tipo de pileta y uso',
    desc: 'Lectura térmica diferenciada entre pileta deportiva (26.0–28.5°C) y pileta de enseñanza/bebés (29.0–31.0°C).',
    host: 'mantenimiento', baseline: 'PARCIAL', evidence: 'sp_3 muestra un texto estático 27.5°C pero sin monitoreo histórico ni reglas por tipo de vaso.',
    tier: 'water_quality_ops', calc: 'water_quality_environment',
    extraFields: [
      { key: 'waterTempC', label: 'Temperatura del agua (°C)', type: 'number', min: 15, max: 40, unit: '°C', required: true },
      { key: 'poolUseCategory', label: 'Categoría térmica', type: 'select', required: true, options: ['Deportiva / Entrenamiento (26-28.5°C)', 'Enseñanza / Matronatación (29-31°C)'] },
    ],
  },
  {
    num: 44, cat: '14.5', title: 'Registro de reposición y dosificación segura de productos químicos',
    desc: 'Trazabilidad de carga de hipoclorito, reductor de pH o floculante indicando horario sin bañistas y EPP utilizado.',
    host: 'mantenimiento', baseline: 'PARCIAL', evidence: 'Existía entrada toxicológica de cloro pero sin trazabilidad de dosificación ni control de ingreso sin público.',
    tier: 'water_quality_ops', calc: 'water_quality_environment',
    extraFields: [
      { key: 'chemicalProduct', label: 'Producto dosificado', type: 'select', required: true, options: ['Hipoclorito de sodio', 'Cloro granulado / Pastillas', 'Regulador de pH (-)', 'Incrementador de pH (+)', 'Alguicida / Clarificador'] },
      { key: 'doseQuantityKgOrL', label: 'Cantidad aplicada (L o kg)', type: 'number', min: 0.1, max: 200, required: true },
    ],
  },
  {
    num: 45, cat: '14.5', title: 'Control de turbidez, transparencia y estado sanitario del espejo de agua',
    desc: 'Inspección óptica y en NTU (<0.5 NTU) confirmando ausencia de algas, turbidez o residuos flotantes.',
    host: 'mantenimiento', baseline: 'FALTANTE', evidence: 'No existía indicador de turbidez NTU ni registro de transparencia sanitaria.',
    tier: 'water_quality_ops', calc: 'water_quality_environment',
    extraFields: [
      { key: 'turbidityNtu', label: 'Turbidez (NTU)', type: 'number', min: 0, max: 10, unit: 'NTU', required: true },
    ],
  },
  {
    num: 46, cat: '14.5', title: 'Registro de filtración, retrolavado de filtros y funcionamiento de bombas',
    desc: 'Control de presión en manómetros, horas de recirculación diaria y ejecución de retrolavados preventivos.',
    host: 'mantenimiento', baseline: 'FALTANTE', evidence: 'No existía bitácora de sala de máquinas, bombas y retrolavados de arena/vidrio.',
    tier: 'water_quality_ops', calc: 'water_quality_environment',
    extraFields: [
      { key: 'filtrationHours', label: 'Horas de filtración continua', type: 'number', min: 0, max: 24, unit: 'h', required: true },
      { key: 'backwashExecuted', label: 'Retrolavado realizado', type: 'boolean' },
    ],
  },
  {
    num: 47, cat: '14.5', title: 'Control de temperatura ambiente, humedad y ventilación de nave cerrada',
    desc: 'Lectura de humedad relativa (50–70%), temperatura de ambiente y renovación de aire para evitar condensación y vapores.',
    host: 'instalaciones', baseline: 'FALTANTE', evidence: 'No existía monitoreo ambiental de nave climatizada ni control de humedad relativa.',
    tier: 'water_quality_ops', calc: 'water_quality_environment',
    extraFields: [
      { key: 'airTempC', label: 'Temperatura ambiente (°C)', type: 'number', min: 15, max: 40, unit: '°C', required: true },
      { key: 'humidityPct', label: 'Humedad relativa (%)', type: 'number', min: 20, max: 100, unit: '%', required: true },
    ],
  },
  {
    num: 48, cat: '14.5', title: 'Alertas automáticas determinísticas por parámetros fuera de rango y cierre preventivo',
    desc: 'Reglas determinísticas locales que disparan alerta crítica y bloqueo de pileta si pH <7.0/>7.8 o cloro libre <0.8/>3.5 ppm.',
    host: 'mantenimiento', baseline: 'FALTANTE', evidence: 'No existían reglas automáticas de cierre preventivo ante parámetros químicos fuera de norma.',
    tier: 'water_quality_ops', calc: 'water_quality_environment', lockable: true,
    extraFields: [
      { key: 'phValue', label: 'pH detectado', type: 'number', min: 5.5, max: 9.0, required: true },
      { key: 'freeChlorinePpm', label: 'Cloro libre detectado (ppm)', type: 'number', min: 0, max: 10, unit: 'ppm', required: true },
      { key: 'waterTempC', label: 'Temp agua (°C)', type: 'number', min: 15, max: 40, unit: '°C', required: true },
    ],
  },
  {
    num: 49, cat: '14.5', title: 'Bitácora de limpieza de bordes, rejillas perimetrales, duchas y pediluvios',
    desc: 'Control de desinfección de zonas húmedas, antideslizantes y renovación de soluciones en pediluvios.',
    host: 'mantenimiento', baseline: 'FALTANTE', evidence: 'No existía checklist sanitario de pediluvios, rejillas y bordes.',
    tier: 'water_quality_ops', calc: 'water_quality_environment',
    extraFields: [
      { key: 'footbathRefreshed', label: 'Pediluvios renovados y dosificados', type: 'boolean', required: true },
      { key: 'deckSanitized', label: 'Bordes y rejillas cepillados', type: 'boolean', required: true },
    ],
  },
  {
    num: 50, cat: '14.5', title: 'Reporte técnico diario de calidad de agua y condiciones ambientales',
    desc: 'Consolidado diario firmable y exportable en PDF/CSV con todas las mediciones de pH, cloro, temperatura y sala de máquinas.',
    host: 'reportes', baseline: 'FALTANTE', evidence: 'No existía reporte técnico consolidado diario de calidad de agua.',
    tier: 'water_quality_ops', calc: 'water_quality_environment', lockable: true,
    extraFields: [
      { key: 'phValue', label: 'pH promedio día', type: 'number', min: 5.5, max: 9.0, required: true },
      { key: 'freeChlorinePpm', label: 'Cloro libre promedio (ppm)', type: 'number', min: 0, max: 10, unit: 'ppm', required: true },
      { key: 'waterTempC', label: 'Temp agua promedio (°C)', type: 'number', min: 15, max: 40, unit: '°C', required: true },
    ],
  },

  // 14.6 Competencias y eventos acuáticos (051-060)
  {
    num: 51, cat: '14.6', title: 'Calendario e inscripción de torneos internos y festivales acuáticos',
    desc: 'Programación de fechas, pruebas por categoría de edad, tiempos de inscripción y estado habilitado de participantes.',
    host: 'competencias', baseline: 'PARCIAL', evidence: 'CompetenciasModule tiene preset Natación genérico sin tiempos de inscripción ni pruebas por distancia/estilo.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times', batch: true,
    extraFields: [
      { key: 'meetEventName', label: 'Prueba del torneo', type: 'text', required: true, placeholder: 'Ej: 50m Libre Cadetes' },
      { key: 'seedTimeSec', label: 'Tiempo base inscripción (seg)', type: 'number', min: 10, max: 1200, unit: 's' },
    ],
  },
  {
    num: 52, cat: '14.6', title: 'Armado automático de series (heats) y asignación de andariveles por tiempo base',
    desc: 'Siembra determinística con patrón reglamentario de carriles centrales (4-5-3-6-2-7-1-8) desde tiempos de inscripción.',
    host: 'competencias', baseline: 'FALTANTE', evidence: 'No existía sembrador automático de series ni distribución piramidal de andariveles.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times',
    extraFields: [
      { key: 'lanesAvailable', label: 'Carriles disponibles en pileta', type: 'select', required: true, options: ['6', '8'] },
      { key: 'swimmersSeedCount', label: 'Cantidad de nadadores inscriptos', type: 'number', min: 1, max: 64, required: true },
    ],
  },
  {
    num: 53, cat: '14.6', title: 'Registro de tiempos oficiales, parciales y puestos por prueba',
    desc: 'Carga validada de tiempos finales y splits intermedios por serie, carril y nadador.',
    host: 'competencias', baseline: 'FALTANTE', evidence: 'No existía planilla cronometrada de parciales y tiempos finales por serie.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times', lockable: true, batch: true,
    extraFields: [
      { key: 'officialTimeSec', label: 'Tiempo oficial (seg)', type: 'number', min: 8, max: 1500, unit: 's', required: true },
      { key: 'splitTimeSec', label: 'Parcial intermedio (seg)', type: 'number', min: 8, max: 750, unit: 's' },
    ],
  },
  {
    num: 54, cat: '14.6', title: 'Seguimiento de mejores marcas personales (PB) y récords del natatorio',
    desc: 'Detección automática de Personal Best (PB) y récord institucional comparando marca nueva vs histórico del nadador.',
    host: 'competencias', baseline: 'FALTANTE', evidence: 'No existía detector de marcas personales ni tabla de récords de piscina.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times',
    extraFields: [
      { key: 'previousBestSec', label: 'Mejor marca previa (seg)', type: 'number', min: 8, max: 1500, unit: 's', required: true },
      { key: 'currentTimeSec', label: 'Marca lograda (seg)', type: 'number', min: 8, max: 1500, unit: 's', required: true },
    ],
  },
  {
    num: 55, cat: '14.6', title: 'Conformación de postas / relevos y orden de nadadores',
    desc: 'Armado de equipos de 4 nadadores (4x25m, 4x50m Libre o Combinado) calculando suma estimada de tiempos.',
    host: 'competencias', baseline: 'PARCIAL', evidence: 'Competencias soporta equipos pero sin cálculo de relevos acuáticos ni orden de estilos.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times',
    extraFields: [
      { key: 'relayFormat', label: 'Formato de posta', type: 'select', required: true, options: ['4x25m Libre', '4x50m Libre', '4x50m Combinado (Espalda-Pecho-Mariposa-Crol)', '4x100m Libre'] },
      { key: 'relayEstimatedTotalSec', label: 'Suma estimada (seg)', type: 'number', min: 40, max: 600, unit: 's' },
    ],
  },
  {
    num: 56, cat: '14.6', title: 'Planilla de jueces, cronometristas y control de descalificaciones (DQ)',
    desc: 'Registro oficial de faltas técnicas (salida adelantada, toque a una mano en pecho/mariposa, vuelta ilegal) con código.',
    host: 'competencias', baseline: 'PARCIAL', evidence: 'ArbitrajeModule gestiona jueces genéricos pero sin códigos DQ de natación.',
    tier: 'instructor_safety_notes', calc: 'swim_meet_heats_times', lockable: true,
    extraFields: [
      { key: 'dqCode', label: 'Código de falta técnica', type: 'select', required: true, options: ['Sin falta (Válido)', 'SW 4.4 Salida anticipada', 'SW 7.6 Toque no simultáneo Pecho', 'SW 8.4 Recobro no simultáneo Mariposa', 'SW 6.4 Salida de espalda en vuelta'] },
    ],
  },
  {
    num: 57, cat: '14.6', title: 'Hoja de calentamiento previo y cámara de llamada para competencias',
    desc: 'Organización de carriles de ablande previo por edad y control de presentación en cámara antes de largar cada serie.',
    host: 'eventos', baseline: 'FALTANTE', evidence: 'EventsModule no incluía turnos de calentamiento en pileta ni cámara de llamada.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times',
    extraFields: [
      { key: 'warmupWindow', label: 'Ventana de calentamiento', type: 'text', required: true, placeholder: 'Ej: 08:15 - 08:45 Carriles 1-6' },
    ],
  },
  {
    num: 58, cat: '14.6', title: 'Generación de programa de pruebas (Heat Sheet) y resultados exportables',
    desc: 'Emisión imprimible/PDF de programa oficial de series, andariveles, tiempos base y planilla de resultados.',
    host: 'eventos', baseline: 'FALTANTE', evidence: 'No existía exportador específico de Heat Sheet de natación.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times',
    extraFields: [
      { key: 'heatCount', label: 'Cantidad de series en programa', type: 'number', min: 1, max: 80, required: true },
    ],
  },
  {
    num: 59, cat: '14.6', title: 'Registro de pruebas participativas para escuela de natación sin podio competitivo',
    desc: 'Festivales pedagógicos y encuentros recreativos enfocados en logros individuales, diplomas y disfrute sin eliminación.',
    host: 'eventos', baseline: 'FALTANTE', evidence: 'No existía formato de encuentro formativo acuático sin ranking competitivo.',
    tier: 'aquatic_participant_shared', calc: 'swim_meet_heats_times',
    extraFields: [
      { key: 'achievementBadge', label: 'Logro formativo alcanzado', type: 'text', required: true, placeholder: 'Ej: Completó 25m continuos con alegría' },
    ],
  },
  {
    num: 60, cat: '14.6', title: 'Actas de premiación, medallero y habilitación federativa de marcas',
    desc: 'Consolidado final cerrado del torneo con puntajes por club/categoría y trazabilidad de marcas válidas.',
    host: 'competencias', baseline: 'FALTANTE', evidence: 'No existía acta cerrada de torneo acuático con validación de cronometraje.',
    tier: 'aquatic_direction_private', protection: 'CONFIDENTIAL', calc: 'swim_meet_heats_times', readRoles: STAFF_ONLY_READ, writeRoles: LEADERSHIP_WRITE, lockable: true,
    extraFields: [
      { key: 'refereeSignedName', label: 'Árbitro general firmante', type: 'text', required: true },
    ],
  },

  // 14.7 Actividades acuáticas especiales (061-070)
  {
    num: 61, cat: '14.7', title: 'Gestión de clases de Aquagym y fitness acuático por intensidad',
    desc: 'Organización de sesiones de Aquagym, hidrobike y fitness en agua según profundidad, BPM e intensidad.',
    host: 'entrenamientos', baseline: 'PARCIAL', evidence: 'enrollmentUtils y AX-01-061 contemplan Aquagym sin planificador por intensidad ni profundidad.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'intensityBand', label: 'Intensidad / Profundidad', type: 'select', required: true, options: ['Suave (Agua poco profunda)', 'Moderada-Alta (1.20m-1.40m)', 'Deep Water (Con cinturón flotador)'] },
      { key: 'enrolledParticipants', label: 'Participantes en clase', type: 'number', min: 1, max: 40, required: true },
    ],
  },
  {
    num: 62, cat: '14.7', title: 'Programa de natación para adultos principiantes y superación de miedo al agua',
    desc: 'Seguimiento pedagógico gradual para adultos sin experiencia previa en pileta baja y ritmo respetuoso.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía programa específico para adultos principiantes ni registro de confianza progresiva.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'confidenceStage', label: 'Etapa de confianza', type: 'select', options: ['Ingreso y postura en pie', 'Sumersión facial controlada', 'Flotación dorsal asistida', 'Desplazamiento 12m autónomo'] },
    ],
  },
  {
    num: 63, cat: '14.7', title: 'Nado recreativo supervisado y sesiones de entrenamiento libre para socios',
    desc: 'Control de ingreso, carriles libres disponibles y supervisión de guardavidas durante horarios abiertos.',
    host: 'turnos', baseline: 'FALTANTE', evidence: 'No existía flujo diferenciado de nado libre con carriles por velocidad para socios.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'swimSpeedLane', label: 'Carril elegido', type: 'select', options: ['Lento / Recreativo', 'Ritmo Medio', 'Rápido / Entrenamiento'] },
    ],
  },
  {
    num: 64, cat: '14.7', title: 'Actividad acuática adaptada para adultos mayores (alcance preventivo no clínico)',
    desc: 'Sesiones grupales suaves para adultos mayores orientadas a equilibrio, coordinación y bienestar (sin indicación médica).',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía programa acuático preventivo para adultos mayores con límite explícito no clínico.',
    tier: 'instructor_safety_notes', calc: 'complex_utilization_programs', nonClinical: true,
    extraFields: [
      { key: 'aptitudeCertificateRef', label: 'Referencia de apto físico presentado', type: 'text', required: true, placeholder: 'Ej: Apto físico anual verificado en recepción' },
    ],
  },
  {
    num: 65, cat: '14.7', title: 'Sesiones de movilidad y descarga articular en agua (no clínico, derivación profesional)',
    desc: 'Práctica suave de movilidad acuática preventiva; ante dolor o patología se deriva a kinesiología/medicina.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía registro de movilidad en agua con bloqueo expreso de diagnósticos o tratamientos.',
    tier: 'instructor_safety_notes', calc: 'complex_utilization_programs', nonClinical: true,
    extraFields: [
      { key: 'aptitudeCertificateRef', label: 'Apto físico / Derivación profesional', type: 'text', required: true },
    ],
  },
  {
    num: 66, cat: '14.7', title: 'Programa de matronatación y estimulación temprana con adulto acompañante',
    desc: 'Sesiones para bebés y niños pequeños en pileta templada (29–31°C) con acompañamiento obligatorio de adulto responsable.',
    host: 'inscripcion_integral', baseline: 'PARCIAL', evidence: 'AX-01-062 contempla Matronatación en disciplina pero faltaba validación de adulto acompañante y temperatura.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'complex_utilization_programs', minorConsent: true,
    extraFields: [
      { key: 'companionAdultName', label: 'Adulto acompañante en agua', type: 'text', required: true },
      { key: 'babyAgeMonths', label: 'Edad del niño/a (meses)', type: 'number', min: 3, max: 48, unit: 'meses' },
    ],
  },
  {
    num: 67, cat: '14.7', title: 'Clases acuáticas para embarazadas con apto médico obstétrico obligatorio',
    desc: 'Actividad acuática recreativa de bajo impacto; exige carga y verificación de certificado obstétrico vigente sin prescripción clínica del sistema.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía compuerta obligatoria de apto obstétrico externo ni resguardo de privacidad.',
    tier: 'pool_safety_clinical_guarded', protection: 'RESTRICTED', calc: 'complex_utilization_programs', readRoles: GUARDED_READ, writeRoles: SAFETY_HEALTH_WRITE, aptitudeClearance: true, nonClinical: true, safetyRestricted: true, lockable: true,
    extraFields: [
      { key: 'aptitudeCertificateRef', label: 'N° / Ref. Apto médico obstétrico vigente', type: 'text', required: true, placeholder: 'Ej: Cert. Obstétrico Dra. Pérez vto. 11/2026' },
      { key: 'aptitudeExpiryDate', label: 'Vigencia del certificado', type: 'date', required: true },
    ],
  },
  {
    num: 68, cat: '14.7', title: 'Sesiones específicas de natación para triatlón y aguas abiertas',
    desc: 'Grupos orientados a resistencia continua, drafting en carril y simulación de boya sin aguas abiertas.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía grupo ni métricas de resistencia de triatlón en el natatorio.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'targetEventDistance', label: 'Distancia objetivo', type: 'select', options: ['Sprint 750m', 'Olímpico 1500m', 'Media distancia 1900m', 'Larga distancia 3800m'] },
    ],
  },
  {
    num: 69, cat: '14.7', title: 'Colonia acuática recreativa y juegos dirigidos por edad y nivel',
    desc: 'Actividades lúdicas de verano e invierno organizadas por nivel de flotación y ratio estricto de docentes/guardavidas.',
    host: 'eventos', baseline: 'FALTANTE', evidence: 'No existía agrupación lúdica por nivel acuático y ratio de vigilancia en colonia.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'pool_safety_watch_coverage', minorConsent: true,
    extraFields: [
      { key: 'ageBand', label: 'Franja etaria', type: 'select', required: true, options: ['4-5 años (Pileta baja)', '6-8 años', '9-12 años'] },
      { key: 'swimmersInWater', label: 'Chicos en agua', type: 'number', min: 1, max: 40, required: true },
    ],
  },
  {
    num: 70, cat: '14.7', title: 'Programa acuático de bajo impacto articular con control preventivo y derivación sanitaria',
    desc: 'Actividad física adaptada en medio acuático sin diagnóstico ni rehabilitación clínica automática; requiere derivación ante síntomas.',
    host: 'entrenamientos', baseline: 'FALTANTE', evidence: 'No existía programa preventivo de bajo impacto con cláusula de derivación sanitaria.',
    tier: 'instructor_safety_notes', calc: 'complex_utilization_programs', nonClinical: true,
    extraFields: [
      { key: 'aptitudeCertificateRef', label: 'Apto físico presentado', type: 'text', required: true },
    ],
  },

  // 14.8 Staff acuático (071-080)
  {
    num: 71, cat: '14.8', title: 'Legajo y control de reválida anual de guardavidas habilitados',
    desc: 'Registro confidencial de libreta/matrícula de guardavidas, fecha de última reválida anual y bloqueo si está vencida.',
    host: 'recursos_humanos', baseline: 'FALTANTE', evidence: 'HRModule no validaba reválida anual ni habilitación específica de guardavidas.',
    tier: 'aquatic_direction_private', protection: 'RESTRICTED', calc: 'pool_safety_watch_coverage', readRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)'], writeRoles: LEADERSHIP_WRITE, lockable: true, safetyRestricted: true,
    extraFields: [
      { key: 'lifeguardCredentialId', label: 'N° Libreta / Matrícula Guardavidas', type: 'text', required: true },
      { key: 'revalidationExpiryDate', label: 'Vencimiento de reválida anual', type: 'date', required: true },
    ],
  },
  {
    num: 72, cat: '14.8', title: 'Matriz de cobertura de guardia y rotación de guardavidas por turno y pileta',
    desc: 'Planilla horaria garantizando presencia ininterrumpida en silla/deck en cada vaso habilitado.',
    host: 'recursos_humanos', baseline: 'PARCIAL', evidence: 'HRModule gestiona turnos generales pero sin verificación continua por vaso y relevo.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage',
    extraFields: [
      { key: 'activeLifeguards', label: 'Guardavidas cubriendo turno', type: 'number', min: 1, max: 10, required: true },
      { key: 'swimmersInWater', label: 'Aforo máximo cubierto', type: 'number', min: 1, max: 150, required: true },
    ],
  },
  {
    num: 73, cat: '14.8', title: 'Asignación de profesores e instructores por nivel, edad y carril',
    desc: 'Relación clara entre docente responsable y cada nivel de escuela o carril para trazabilidad pedagógica.',
    host: 'recursos_humanos', baseline: 'FALTANTE', evidence: 'No existía matriz docente-carril-nivel en escuela de natación.',
    tier: 'instructor_safety_notes', calc: 'swim_progression_pace', batch: true,
    extraFields: [
      { key: 'assignedLanesText', label: 'Carriles asignados', type: 'text', required: true, placeholder: 'Ej: Carriles 1 y 2 - Nivel Pez' },
    ],
  },
  {
    num: 74, cat: '14.8', title: 'Registro de prácticas de rescate y actualización en RCP / DEA del staff',
    desc: 'Historial individual de simulacros prácticos y certificaciones RCP/DEA vigentes de profesores, guardavidas y recepción.',
    host: 'emergencias', baseline: 'FALTANTE', evidence: 'No existía seguimiento de prácticas periódicas RCP/DEA del equipo acuático.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage',
    extraFields: [
      { key: 'cprExpiryDate', label: 'Vigencia curso RCP / DEA', type: 'date', required: true },
      { key: 'rescueDrillPassed', label: 'Práctica de extracción en agua aprobada', type: 'boolean', required: true },
    ],
  },
  {
    num: 75, cat: '14.8', title: 'Evaluación periódica de desempeño docente y manejo de grupo en agua',
    desc: 'Observación confidencial de seguridad de borde, claridad de consignas, corrección técnica y trato con alumnos.',
    host: 'recursos_humanos', baseline: 'PARCIAL', evidence: 'HRModule tiene evaluaciones generales sin rúbrica específica de clase en agua.',
    tier: 'aquatic_direction_private', protection: 'RESTRICTED', calc: 'complex_utilization_programs', readRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)'], writeRoles: LEADERSHIP_WRITE, lockable: true, safetyRestricted: true,
    extraFields: [
      { key: 'deckSafetyScore', label: 'Seguridad y control visual (1-5)', type: 'number', min: 1, max: 5, required: true },
      { key: 'pedagogyClarityScore', label: 'Claridad técnica y trato (1-5)', type: 'number', min: 1, max: 5, required: true },
    ],
  },
  {
    num: 76, cat: '14.8', title: 'Banco de suplentes y cobertura urgente de profesores o guardavidas',
    desc: 'Nómina de reemplazos habilitados con contacto verificado para no dejar ningún turno descubierto.',
    host: 'recursos_humanos', baseline: 'FALTANTE', evidence: 'No existía banco de suplentes con filtro de reválida vigente.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage',
    extraFields: [
      { key: 'substituteRole', label: 'Cobertura habilitada', type: 'select', required: true, options: ['Guardavidas habilitado', 'Profesor Escuela de Natación', 'Instructor Aquagym'] },
    ],
  },
  {
    num: 77, cat: '14.8', title: 'Registro de certificaciones pedagógicas (matronatación, estilos, aquagym)',
    desc: 'Validación de cursos y especialidades docentes para dictar matronatación, adultos mayores o entrenamiento.',
    host: 'cursos', baseline: 'FALTANTE', evidence: 'No existía legajo de especializaciones acuáticas por docente.',
    tier: 'instructor_safety_notes', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'specialtyCert', label: 'Certificación acuática', type: 'select', required: true, options: ['Matronatación', 'Estilos y Técnica', 'Aquagym / Hidrobike', 'Aguas Abiertas'] },
    ],
  },
  {
    num: 78, cat: '14.8', title: 'Control de horarios de pileta, descansos de vigilancia y relevos en deck',
    desc: 'Rotación activa cada 30–45 minutos para evitar fatiga visual del guardavidas manteniendo cobertura continua.',
    host: 'recursos_humanos', baseline: 'FALTANTE', evidence: 'No existía trazabilidad de rotaciones cortas en puesto de vigilancia.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage',
    extraFields: [
      { key: 'watchMinutesBlock', label: 'Duración del turno visual (min)', type: 'number', min: 15, max: 90, unit: 'min', required: true },
    ],
  },
  {
    num: 79, cat: '14.8', title: 'Charlas previas de seguridad (briefings) y asignación de zonas de cobertura',
    desc: 'Registro confidencial previo al turno delimitando zona primaria de cada guardavidas y consignas del día.',
    host: 'emergencias', baseline: 'PARCIAL', evidence: 'Existen alertas de emergencia pero no briefings firmados con zonas de cobertura de pileta.',
    tier: 'aquatic_direction_private', protection: 'CONFIDENTIAL', calc: 'pool_safety_watch_coverage', readRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Profesor'], writeRoles: OPS_STAFF_WRITE,
    extraFields: [
      { key: 'coverageZoneLabel', label: 'Zona asignada en espejo de agua', type: 'text', required: true, placeholder: 'Ej: Carriles 1-3 + Cabecera profunda' },
    ],
  },
  {
    num: 80, cat: '14.8', title: 'Plan de capacitación continua de seguridad acuática y protocolos internos',
    desc: 'Calendario anual de talleres internos en rescate, manejo químico y salvaguarda infantil.',
    host: 'cursos', baseline: 'PARCIAL', evidence: 'Cursos internos existían genéricamente sin malla curricular de seguridad acuática.',
    tier: 'instructor_safety_notes', calc: 'pool_safety_watch_coverage',
    extraFields: [
      { key: 'trainingTopic', label: 'Módulo de capacitación', type: 'select', required: true, options: ['Rescate en pileta profunda', 'Manejo seguro de cloro y pH', 'Salvaguarda infantil en vestuarios', 'RCP y uso de DEA'] },
    ],
  },

  // 14.9 Familias y alumnos (081-090)
  {
    num: 81, cat: '14.9', title: 'Autorización familiar de ingreso y uso autónomo de vestuarios para menores',
    desc: 'Consentimiento verificado del responsable legal detallando edad, vestuario correspondiente o ingreso con acompañante.',
    host: 'portal_familias', baseline: 'FALTANTE', evidence: 'No existía autorización diferenciada de vestuarios para menores en natatorio.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'complex_utilization_programs', minorConsent: true, lockable: true,
    extraFields: [
      { key: 'lockerAuthorizationMode', label: 'Modalidad autorizada', type: 'select', required: true, options: ['Vestuario familiar con tutor', 'Uso autónomo de vestuario infantil', 'Requiere asistencia en puerta de vestuario'] },
    ],
  },
  {
    num: 82, cat: '14.9', title: 'Registro de personas autorizadas para retiro de menores al finalizar la clase',
    desc: 'Nómina verificada de adultos autorizados con DNI enmascarado y vínculo para retiro seguro en puerta de pileta.',
    host: 'portal_familias', baseline: 'PARCIAL', evidence: 'FamiliesPortalModule tiene pickupContacts generales sin vinculación con salida de vestuario húmedo.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'complex_utilization_programs', minorConsent: true,
    extraFields: [
      { key: 'authorizedPickupName', label: 'Persona autorizada al retiro', type: 'text', required: true },
      { key: 'pickupRelationship', label: 'Vínculo familiar', type: 'select', required: true, options: ['Madre / Padre', 'Tutor Legal', 'Abuelo/a autorizado', 'Tío/a autorizado'] },
    ],
  },
  {
    num: 83, cat: '14.9', title: 'Acompañamiento de primera clase, adaptación inicial y pautas para padres',
    desc: 'Checklist de primera clase con adulto tutor: ubicación en grada/borde, tolerancia de llanto inicial y normas de ducha.',
    host: 'portal_familias', baseline: 'FALTANTE', evidence: 'No existía protocolo de primera clase en escuela de natación para familias.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'swim_progression_pace', minorConsent: true,
    extraFields: [
      { key: 'firstClassCompleted', label: 'Inducción primera clase completada', type: 'boolean', required: true },
    ],
  },
  {
    num: 84, cat: '14.9', title: 'Notificaciones automáticas de pase de nivel y logros en escuela de natación',
    desc: 'Aviso estructurado a alumno y familia cuando aprueba nivel, habilitando nuevos horarios y pulsera correspondiente.',
    host: 'portal_familias', baseline: 'FALTANTE', evidence: 'No existía notificación específica de promoción de nivel acuático.',
    tier: 'aquatic_participant_shared', calc: 'swim_progression_pace',
    extraFields: [
      { key: 'achievedLevelLabel', label: 'Nivel o logro comunicado', type: 'text', required: true, placeholder: 'Ej: Pase a Nivel Delfín (Crol y Espalda)' },
    ],
  },
  {
    num: 85, cat: '14.9', title: 'Vista familiar de progreso técnico, asistencia y autonomía en el agua',
    desc: 'Resumen comprensible para familias de habilidades logradas, autonomía de flotación y asistencia mensual.',
    host: 'portal_familias', baseline: 'PARCIAL', evidence: 'Portal de familias mostraba asistencia general sin progreso técnico ni autonomía en pileta.',
    tier: 'family_minor_safeguarding', protection: 'CONFIDENTIAL', calc: 'swim_progression_pace', minorConsent: true,
    extraFields: [
      { key: 'autonomyProgressPct', label: 'Progreso de autonomía (%)', type: 'number', min: 0, max: 100, unit: '%', required: true },
    ],
  },
  {
    num: 86, cat: '14.9', title: 'Control de objetos perdidos y hallazgos en vestuarios y zona húmeda',
    desc: 'Registro con fecha, foto opcional HTTPS, sector de hallazgo y entrega con firma en recepción del natatorio.',
    host: 'objetos_perdidos', baseline: 'PARCIAL', evidence: 'ObjetosPerdidosTab incluye ubicación Piscina Climatizada pero sin seguimiento específico de zona húmeda.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'foundItemLabel', label: 'Objeto hallado', type: 'text', required: true, placeholder: 'Ej: Antiparras azules + gorra silicona' },
      { key: 'foundSector', label: 'Sector exacto', type: 'select', options: ['Vestuario Damas', 'Vestuario Caballeros', 'Borde de Pileta', 'Duchas / Lockers'] },
    ],
  },
  {
    num: 87, cat: '14.9', title: 'Entrega y seguimiento de kit acuático (gorra, antiparras, pulsera de nivel)',
    desc: 'Registro de entrega, talle y color identificador por nivel de escuela de natación.',
    host: 'equipaciones_kit', baseline: 'PARCIAL', evidence: 'EquipacionesKitTab cubre entregas de indumentaria sin trazabilidad de pulsera de nivel acuático.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs', batch: true,
    extraFields: [
      { key: 'kitItemsSummary', label: 'Elementos entregados', type: 'text', required: true, placeholder: 'Ej: Gorra roja nivel + Pulsera Delfín' },
    ],
  },
  {
    num: 88, cat: '14.9', title: 'Encuesta de satisfacción, adaptación al agua y experiencia familiar en natatorio',
    desc: 'Medición periódica de temperatura percibida, limpieza de vestuarios, trato docente y confianza del alumno.',
    host: 'encuestas', baseline: 'FALTANTE', evidence: 'Encuestas genéricas no evaluaban percepción térmica del agua ni higiene húmeda.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'overallSatisfactionScore', label: 'Valoración general (1-5)', type: 'number', min: 1, max: 5, required: true },
      { key: 'waterTempPerception', label: 'Percepción temperatura del agua', type: 'select', options: ['Óptima', 'Algo fría', 'Algo cálida'] },
    ],
  },
  {
    num: 89, cat: '14.9', title: 'Indicadores de continuidad, deserción temprana y recuperación de clases perdidas',
    desc: 'Cálculo de retención mensual por grupo y gestión ordenada de clases recuperatorias en horarios compatibles.',
    host: 'portal_familias', baseline: 'FALTANTE', evidence: 'No existía seguimiento de deserción temprana por nivel ni cupos de recupero en natación.',
    tier: 'instructor_safety_notes', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'activeMembersCount', label: 'Alumnos activos mes', type: 'number', min: 1, max: 500, required: true },
      { key: 'renewedNextMonthCount', label: 'Continúan mes siguiente', type: 'number', min: 0, max: 500, required: true },
    ],
  },
  {
    num: 90, cat: '14.9', title: 'Guía de elementos obligatorios, higiene previa (ducha) y reglamento de uso',
    desc: 'Cartilla digital con aceptación obligatoria: ducha previa, gorra obligatoria, ojotas antideslizantes y malla reglamentaria.',
    host: 'portal_familias', baseline: 'FALTANTE', evidence: 'No existía constancia digital de lectura del reglamento higiénico del natatorio.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'rulesAccepted', label: 'Reglamento higiénico y ducha previa aceptado', type: 'boolean', required: true },
    ],
  },

  // 14.10 Operación del complejo acuático (091-100)
  {
    num: 91, cat: '14.10', title: 'Agenda integrada multipileta (25m, 50m, enseñanza, terapéutica no clínica)',
    desc: 'Vista unificada de programación de todos los espejos de agua de la sede sin solapamiento operativo.',
    host: 'instalaciones', baseline: 'PARCIAL', evidence: 'FacilitiesAndGymModules lista sp_3 como unidad única sin coordinación multipileta.',
    tier: 'water_quality_ops', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'activeBasinsCount', label: 'Piletas operativas simultáneas', type: 'number', min: 1, max: 6, required: true },
      { key: 'totalOccupiedLanes', label: 'Carriles ocupados totales', type: 'number', min: 0, max: 40, required: true },
    ],
  },
  {
    num: 92, cat: '14.10', title: 'Gestión de alquiler externo de carriles para clubes, colegios o eventos',
    desc: 'Reserva contractual por carril y hora con verificación de guardavidas propio o institucional y seguro vigente.',
    host: 'turnos', baseline: 'FALTANTE', evidence: 'No existía módulo de cesión/alquiler externo por carril para colegios o clubes visitantes.',
    tier: 'aquatic_direction_private', protection: 'CONFIDENTIAL', calc: 'complex_utilization_programs', readRoles: STAFF_ONLY_READ, writeRoles: LEADERSHIP_WRITE,
    extraFields: [
      { key: 'externalEntityName', label: 'Club / Colegio locatario', type: 'text', required: true },
      { key: 'rentedLanesCount', label: 'Carriles alquilados', type: 'number', min: 1, max: 8, required: true },
    ],
  },
  {
    num: 93, cat: '14.10', title: 'Checklist de armado de pileta para competencias, festivales o clases especiales',
    desc: 'Verificación de partidores, banderines de espalda a 5m, línea de falsa partida, cronómetros y vallas de público.',
    host: 'eventos', baseline: 'FALTANTE', evidence: 'No existía checklist técnico de armado de pileta previa a competencias.',
    tier: 'water_quality_ops', calc: 'swim_meet_heats_times', lockable: true,
    extraFields: [
      { key: 'backstrokeFlagsVerified', label: 'Banderines 5m y cuerda falsa partida OK', type: 'boolean', required: true },
    ],
  },
  {
    num: 94, cat: '14.10', title: 'Control de aforo y flujo operativo en vestuarios húmedos y duchas',
    desc: 'Monitoreo de capacidad máxima simultánea en vestuarios para evitar congestión entre turnos sucesivos.',
    host: 'lockers_accesos', baseline: 'PARCIAL', evidence: 'LockersAccesosTab controla lockers generales sin umbral específico de flujo en vestuarios húmedos.',
    tier: 'water_quality_ops', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'lockerUsersPresent', label: 'Personas en vestuario', type: 'number', min: 0, max: 120, required: true },
      { key: 'lockerMaxCap', label: 'Aforo seguro vestuario', type: 'number', min: 10, max: 120, required: true },
    ],
  },
  {
    num: 95, cat: '14.10', title: 'Préstamo y reposición de material acuático (tablas, pull-buoys, flotadores, aletas)',
    desc: 'Stock por canasto y devolución desinfectada del material didáctico de pileta.',
    host: 'inventario', baseline: 'PARCIAL', evidence: 'InventarioStockTab soporta préstamos genéricos sin control de desinfección y bajas de goma EVA.',
    tier: 'water_quality_ops', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'materialBatchSummary', label: 'Lote de material', type: 'text', required: true, placeholder: 'Ej: 20 tablas EVA + 15 pull-buoys' },
      { key: 'unitsCount', label: 'Unidades en estado útil', type: 'number', min: 0, max: 500 },
    ],
  },
  {
    num: 96, cat: '14.10', title: 'Estado de climatización, cubiertas térmicas y eficiencia energética de calderas',
    desc: 'Seguimiento de encendido de calderas, colocación nocturna de mantas térmicas y ahorro energético.',
    host: 'mantenimiento', baseline: 'PARCIAL', evidence: 'mantenimiento incluye ticket de caldera térmica pero sin registro de mantas térmicas y eficiencia.',
    tier: 'water_quality_ops', calc: 'water_quality_environment',
    extraFields: [
      { key: 'thermalCoverPlaced', label: 'Manta térmica colocada al cierre', type: 'boolean', required: true },
      { key: 'boilerStatus', label: 'Estado caldera', type: 'select', required: true, options: ['Operativa Nominal', 'Modo Eco Nocturno', 'Revisión Preventiva', 'Fuera de Servicio'] },
    ],
  },
  {
    num: 97, cat: '14.10', title: 'Verificación de señalética obligatoria de profundidades, prohibición de zambullida y seguridad',
    desc: 'Auditoría periódica de cartelería legible en ambos bordes, duchas y zonas poco profundas.',
    host: 'instalaciones', baseline: 'FALTANTE', evidence: 'No existía checklist de integridad de cartelería obligatoria de seguridad en pileta.',
    tier: 'water_quality_ops', calc: 'pool_safety_watch_coverage',
    extraFields: [
      { key: 'depthSignsLegible', label: 'Carteles de profundidad y No Zambullirse legibles', type: 'boolean', required: true },
    ],
  },
  {
    num: 98, cat: '14.10', title: 'Protocolo operativo de contingencia por cierre temporal o falla eléctrica/sanitaria',
    desc: 'Acción inmediata ante turbidez, accidente fecal/vómito, tormenta eléctrica o corte de luz con evacuación y aviso a familias.',
    host: 'emergencias', baseline: 'PARCIAL', evidence: 'EmergencyModule tenía contingencias edilicias generales sin tiempos de desinfección/evacuación de pileta.',
    tier: 'water_quality_ops', calc: 'water_quality_environment', lockable: true,
    extraFields: [
      { key: 'contingencyCause', label: 'Motivo de contingencia', type: 'select', required: true, options: ['Corte de energía / Bombas', 'Desvío crítico Cloro/pH', 'Incidente sanitario en agua', 'Tormenta eléctrica (pileta abierta)'] },
      { key: 'reopeningDelayHours', label: 'Horas estimadas hasta reapertura', type: 'number', min: 0, max: 72, unit: 'h' },
    ],
  },
  {
    num: 99, cat: '14.10', title: 'Tablero diario de disponibilidad por pileta, temperatura y carriles activos',
    desc: 'Resumen en tiempo real para recepción, familias y socios sobre qué vasos y carriles están habilitados hoy.',
    host: 'instalaciones', baseline: 'FALTANTE', evidence: 'No existía tablero diario unificado de disponibilidad y temperatura por pileta.',
    tier: 'aquatic_participant_shared', calc: 'complex_utilization_programs',
    extraFields: [
      { key: 'poolOperationalState', label: 'Estado de habilitación', type: 'select', required: true, options: ['Habilitada Normal', 'Habilitación Parcial (Carriles acotados)', 'Cerrada Preventivamente'] },
    ],
  },
  {
    num: 100, cat: '14.10', title: 'Reporte mensual operativo de ocupación, seguridad y actividad del complejo acuático',
    desc: 'Informe mensual ejecutivo con tasa de uso de carriles, cumplimiento químico, horas de guardia, atenciones y asistencia total.',
    host: 'reportes', baseline: 'FALTANTE', evidence: 'AnalyticsSuiteModules no consolidaba KPIs mensuales integrados del complejo acuático.',
    tier: 'aquatic_direction_private', protection: 'CONFIDENTIAL', calc: 'complex_utilization_programs', readRoles: STAFF_ONLY_READ, writeRoles: LEADERSHIP_WRITE, lockable: true,
    extraFields: [
      { key: 'monthlySwimmerVisits', label: 'Ingresos totales del mes', type: 'number', min: 0, max: 100000, required: true },
      { key: 'laneOccupancyPct', label: 'Ocupación media de carriles (%)', type: 'number', min: 0, max: 100, unit: '%', required: true },
    ],
  },
];

export const ATHLONIX_STAGE14_CAPABILITIES: Ax14CapabilityProfile[] = CAP_SPECS.map((spec) => {
  const padded = String(spec.num).padStart(3, '0');
  const code = `AX-14-${padded}`;
  const writeRoles =
    spec.writeRoles ??
    (spec.tier === 'water_quality_ops'
      ? OPS_STAFF_WRITE
      : spec.tier === 'aquatic_direction_private'
      ? LEADERSHIP_WRITE
      : INSTRUCTOR_TEAM_WRITE);
  const allowedRoles =
    spec.readRoles ??
    (spec.tier === 'pool_safety_clinical_guarded'
      ? GUARDED_READ
      : spec.tier === 'aquatic_direction_private'
      ? STAFF_ONLY_READ
      : spec.tier === 'water_quality_ops'
      ? STAFF_ONLY_READ
      : ALL_AQUATIC_READ);

  return {
    number: spec.num,
    code,
    categoryId: spec.cat,
    categoryTitle: CAT_TITLES[spec.cat],
    title: spec.title,
    description: spec.desc,
    hostModuleId: spec.host,
    auditBaseline: spec.baseline ?? 'FALTANTE',
    auditEvidence: spec.evidence,
    privacyTier: spec.tier,
    protectionLevel: spec.protection ?? 'STANDARD',
    allowedRoles,
    writeRoles,
    workflowStates: BASE_WORKFLOW,
    lockable: Boolean(spec.lockable),
    supportsBatch: Boolean(spec.batch),
    requiresMinorConsent: Boolean(spec.minorConsent),
    requiresAptitudeClearance: Boolean(spec.aptitudeClearance),
    requiresNonClinicalBoundary: Boolean(spec.nonClinical),
    requiresSafetyRestriction: Boolean(spec.safetyRestricted),
    calculatorKind: spec.calc,
    fields: [...CORE_SWIM_FIELDS, ...(spec.extraFields ?? [])],
  };
});

export const ATHLONIX_STAGE14_CAPABILITY_BY_CODE: Record<string, Ax14CapabilityProfile> = Object.fromEntries(
  ATHLONIX_STAGE14_CAPABILITIES.map((c) => [c.code, c])
);

export function getStage14Capability(code: string): Ax14CapabilityProfile | undefined {
  return ATHLONIX_STAGE14_CAPABILITY_BY_CODE[code];
}

export function getStage14CapabilitiesByCategory(categoryId: Ax14CategoryId): Ax14CapabilityProfile[] {
  return ATHLONIX_STAGE14_CAPABILITIES.filter((c) => c.categoryId === categoryId);
}

export function getStage14AuditSummary() {
  const total = ATHLONIX_STAGE14_CAPABILITIES.length;
  const existente = ATHLONIX_STAGE14_CAPABILITIES.filter((c) => c.auditBaseline === 'EXISTENTE').length;
  const parcial = ATHLONIX_STAGE14_CAPABILITIES.filter((c) => c.auditBaseline === 'PARCIAL').length;
  const faltante = ATHLONIX_STAGE14_CAPABILITIES.filter((c) => c.auditBaseline === 'FALTANTE').length;
  return {
    total,
    existente,
    parcial,
    faltante,
    implementedNow: total,
  };
}
