import type { SportProRole } from '../types/sportpro';

export type Ax15CategoryId =
  | '15.1'
  | '15.2'
  | '15.3'
  | '15.4'
  | '15.5'
  | '15.6'
  | '15.7'
  | '15.8'
  | '15.9'
  | '15.10';

export type Stage15AuditBaseline = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type Stage15PrivacyTier =
  | 'combat_participant_shared'
  | 'instructor_technical_notes'
  | 'combat_safety_clinical_guarded'
  | 'dojo_facility_ops'
  | 'family_minor_safeguarding'
  | 'martial_direction_private';

export type Stage15ProtectionLevel = 'STANDARD' | 'CONFIDENTIAL' | 'RESTRICTED';

export type Stage15FieldType = 'text' | 'number' | 'date' | 'select' | 'boolean' | 'textarea' | 'url';

export type Stage15CalculatorKind =
  | 'grade_progression_attendance'
  | 'controlled_sparring_pairing'
  | 'combat_conditioning_load'
  | 'tournament_weighin_match'
  | 'dojo_ops_instructor_pathway';

export interface Ax15CapabilityField {
  key: string;
  label: string;
  type: Stage15FieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  unit?: string;
  min?: number;
  max?: number;
}

export interface Ax15CapabilityProfile {
  number: number;
  code: string;
  categoryId: Ax15CategoryId;
  categoryTitle: string;
  title: string;
  description: string;
  hostModuleId: string;
  auditBaseline: Stage15AuditBaseline;
  auditEvidence: string;
  privacyTier: Stage15PrivacyTier;
  protectionLevel: Stage15ProtectionLevel;
  allowedRoles: SportProRole[];
  writeRoles: SportProRole[];
  workflowStates: string[];
  lockable: boolean;
  supportsBatch: boolean;
  requiresMinorConsent?: boolean;
  requiresContactAuthorization?: boolean;
  requiresClinicalRestrictionGuard?: boolean;
  requiresSafeguardingGuard?: boolean;
  calculatorKind: Stage15CalculatorKind;
  fields: Ax15CapabilityField[];
}

export interface Ax15CategoryMeta {
  id: Ax15CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  hostModules: string[];
  accentColor: string;
}

export const STAGE15_LOCAL_ANALYTICS_NOTICE =
  'Motor marcial determinístico local sin IA paga: reglas de graduación y asistencia mínima, emparejamiento seguro de sparring por peso/grado, bloques por asaltos, pesaje oficial y operación de tatamis operan con código propio y librerías gratuitas.';

export const STAGE15_NON_CLINICAL_BOUNDARY_NOTICE =
  'ALCANCE EDUCATIVO, TÉCNICO Y OPERATIVO NO CLÍNICO: ATHLONIX no emite diagnósticos médicos, tratamientos kinésicos, dietas clínicas ni rehabilitaciones automáticas. Las restricciones temporales de contacto y derivaciones reservadas se registran únicamente por personal autorizado a partir de indicación profesional externa verificable.';

export const STAGE15_MARTIAL_DISCIPLINES: string[] = [
  'Karate-Do Tradicional / WKF',
  'Taekwondo WT / ITF',
  'Judo Olímpico',
  'Jiu-Jitsu Brasileño (BJJ)',
  'Boxeo Olímpico / Amateur',
  'Kickboxing / Muay Thai',
  'Artes Marciales Mixtas (MMA)',
  'Kung Fu / Wushu',
  'Aikido / Defensa Personal',
];

export const STAGE15_BELT_RANKS: string[] = [
  'Blanco (Inicial / 10° Kyu)',
  'Punta Amarilla / Amarillo',
  'Naranja / Verde',
  'Azul / Violeta',
  'Marrón / Rojo',
  'Cinturón Negro 1° Dan',
  'Cinturón Negro 2°+ Dan / Maestro',
  'Sin Cinturón — Inicial (Boxeo / MMA)',
  'Sin Cinturón — Amateur / Competidor',
];

export const STAGE15_WEIGHT_DIVISIONS: string[] = [
  'Infantil / Juvenil por Rango',
  'Mosca (hasta 57 kg)',
  'Pluma (hasta 61.2 kg)',
  'Ligero (hasta 70.3 kg)',
  'Welter (hasta 77.1 kg)',
  'Mediano (hasta 83.9 kg)',
  'Semipesado (hasta 93.0 kg)',
  'Pesado (+93.0 kg)',
];

export const STAGE15_TATAMI_ZONES: string[] = [
  'Tatami Principal A (80 m² · WKF/BJJ)',
  'Tatami Formativo B (55 m² · Infantil/Iniciación)',
  'Ring / Área de Combate Controlado',
  'Zona de Sacos, Paos y Escudos',
  'Sala Auxiliar de Armas Tradicionales / Katas',
];

export const ATHLONIX_STAGE15_CATEGORIES: Ax15CategoryMeta[] = [
  {
    id: '15.1',
    title: 'Grados y progresión técnica',
    shortTitle: 'Grados',
    description: 'Cinturón/rango actual, historial de graduaciones, requisitos por nivel, katas, asistencia mínima, actas de examen y credencial verificable.',
    hostModules: ['categorias', 'evaluaciones', 'asistencias', 'pasaporte_socio'],
    accentColor: '#C83246',
  },
  {
    id: '15.2',
    title: 'Técnica y repertorio',
    shortTitle: 'Técnica',
    description: 'Fundamentos de guardia, desplazamientos, combinaciones, bloqueos, caídas/ukemi, distancia y timing, formas tradicionales y técnica de suelo.',
    hostModules: ['ejercicios', 'entrenamientos', 'planificaciones', 'tactica'],
    accentColor: '#C96846',
  },
  {
    id: '15.3',
    title: 'Combate controlado y seguridad',
    shortTitle: 'Combate Seguro',
    description: 'Matriz de contacto por nivel, emparejamiento por peso y experiencia, intensidad de sparring, protecciones, tatami, incidentes y restricciones profesionales.',
    hostModules: ['emergencias', 'entrenamientos', 'kinesiologia_rtp', 'ficha_medica'],
    accentColor: '#C83246',
  },
  {
    id: '15.4',
    title: 'Preparación física específica',
    shortTitle: 'Prep. Combate',
    description: 'Acondicionamiento por asaltos, potencia rotacional, reacción, coordinación ojo-mano, fuerza de agarre, velocidad de golpeo, movilidad y carga técnica.',
    hostModules: ['entrenamientos', 'gps_cargas', 'evaluaciones'],
    accentColor: '#EA580C',
  },
  {
    id: '15.5',
    title: 'Competencias y torneos',
    shortTitle: 'Torneos',
    description: 'Fichas por reglamento, categorías de peso, documentación habilitante, pesaje oficial, historial de bouts, scouting de rivales, esquinas y actas.',
    hostModules: ['competencias', 'partidos', 'scouting_rivales', 'arbitraje'],
    accentColor: '#6E5DC6',
  },
  {
    id: '15.6',
    title: 'Clases por edad y experiencia',
    shortTitle: 'Grupos & Edades',
    description: 'Iniciación infantil segura, fundamentos juveniles, adultos iniciales, avanzados, clases sin combate, adaptaciones motrices, mayores y autonomía.',
    hostModules: ['categorias', 'planificaciones', 'inscripcion_integral'],
    accentColor: '#3B7DDD',
  },
  {
    id: '15.7',
    title: 'Gestión del dojo o academia',
    shortTitle: 'Dojo & Ops',
    description: 'Mapa de tatamis, distribución de instructores, apertura, limpieza de tatamis, mantenimiento de bolsas, protecciones compartidas, préstamos y seminarios.',
    hostModules: ['instalaciones', 'mantenimiento', 'inventario', 'reservas', 'eventos'],
    accentColor: '#2B8499',
  },
  {
    id: '15.8',
    title: 'Familias y protección de menores',
    shortTitle: 'Familias',
    description: 'Autorización de contacto físico, adultos presentes, retiros seguros, consentimientos de torneo, convivencia, derivación reservada y vestuarios infantiles.',
    hostModules: ['portal_familias', 'lockers_accesos', 'mensajeria'],
    accentColor: '#2E8B6D',
  },
  {
    id: '15.9',
    title: 'Formación de instructores',
    shortTitle: 'Instructores',
    description: 'Trayecto de asistente a instructor certificado, horas supervisadas, mentoría de maestro, portafolio, primeros auxilios, enseñanza infantil y validación anual.',
    hostModules: ['recursos_humanos', 'cursos', 'evaluaciones'],
    accentColor: '#C68A32',
  },
  {
    id: '15.10',
    title: 'Cultura y comunidad marcial',
    shortTitle: 'Cultura Marcial',
    description: 'Linaje y escuela de referencia, historia marcial, ceremonias, academias visitantes, intercambios técnicos, becas, código de conducta y archivo histórico.',
    hostModules: ['eventos', 'noticias_internas', 'encuestas', 'reportes'],
    accentColor: '#735EC2',
  },
];

const LEADERSHIP_WRITE: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const MASTER_INSTRUCTOR_WRITE: SportProRole[] = [
  ...LEADERSHIP_WRITE,
  'Director Técnico (DT)',
  'Profesor',
  'Entrenador',
  'Preparador Físico',
];
const HEALTH_SAFEGUARDING_WRITE: SportProRole[] = [
  ...LEADERSHIP_WRITE,
  'Director Técnico (DT)',
  'Fisioterapeuta',
];
const GUARDED_READ: SportProRole[] = [
  ...LEADERSHIP_WRITE,
  'Director Técnico (DT)',
  'Profesor',
  'Entrenador',
  'Fisioterapeuta',
  'Usuario general',
];
const STAFF_ONLY_READ: SportProRole[] = [
  ...MASTER_INSTRUCTOR_WRITE,
  'Fisioterapeuta',
  'Nutricionista',
];
const ALL_DOJO_READ: SportProRole[] = [
  ...MASTER_INSTRUCTOR_WRITE,
  'Fisioterapeuta',
  'Nutricionista',
  'Alumno',
  'Atleta/Deportista',
  'Cliente',
  'Usuario general',
];

const BASE_WORKFLOW = ['Borrador', 'Activo', 'Validado', 'Cerrado'];

interface CapSeedSpec {
  num: number;
  cat: Ax15CategoryId;
  title: string;
  desc: string;
  host: string;
  baseline?: Stage15AuditBaseline;
  evidence: string;
  tier: Stage15PrivacyTier;
  protection?: Stage15ProtectionLevel;
  readRoles?: SportProRole[];
  writeRoles?: SportProRole[];
  calc: Stage15CalculatorKind;
  lockable?: boolean;
  batch?: boolean;
  minorConsent?: boolean;
  contactAuth?: boolean;
  clinicalGuard?: boolean;
  safeguardingGuard?: boolean;
  extraFields?: Ax15CapabilityField[];
}

const CAT_TITLES: Record<Ax15CategoryId, string> = {
  '15.1': 'Grados y progresión técnica',
  '15.2': 'Técnica y repertorio',
  '15.3': 'Combate controlado y seguridad',
  '15.4': 'Preparación física específica',
  '15.5': 'Competencias y torneos',
  '15.6': 'Clases por edad y experiencia',
  '15.7': 'Gestión del dojo o academia',
  '15.8': 'Familias y protección de menores',
  '15.9': 'Formación de instructores',
  '15.10': 'Cultura y comunidad marcial',
};

const CORE_MARTIAL_FIELDS: Ax15CapabilityField[] = [
  { key: 'tatamiZone', label: 'Tatami / Área de combate', type: 'select', required: true, options: STAGE15_TATAMI_ZONES },
  { key: 'currentBeltOrRank', label: 'Grado / Cinturón de referencia', type: 'select', required: false, options: STAGE15_BELT_RANKS },
  { key: 'summaryNotes', label: 'Observaciones técnicas o de seguridad', type: 'textarea', required: true, placeholder: 'Registrar detalle técnico, progresión, reglamento o resguardo operativo...' },
];

const CAP_SPECS: CapSeedSpec[] = [
  // 15.1 Grados y progresión técnica (001-010)
  {
    num: 1,
    cat: '15.1',
    title: 'Registro de grado o cinturón actual',
    desc: 'Alta y actualización del grado, cinturón, dan/kyu y fecha de obtención por alumno y disciplina.',
    host: 'categorias',
    baseline: 'PARCIAL',
    evidence: 'athlonixOrgCatalog AX-01-095 incluía campo libre beltOrRank; faltaba registro tipificado por disciplina y fecha de grado.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    batch: true,
    extraFields: [
      { key: 'targetNextBelt', label: 'Próximo grado objetivo', type: 'select', options: STAGE15_BELT_RANKS },
      { key: 'gradeGrantedDate', label: 'Fecha de obtención actual', type: 'date' },
    ],
  },
  {
    num: 2,
    cat: '15.1',
    title: 'Historial de graduaciones por alumno',
    desc: 'Línea de tiempo completa de exámenes aprobados, saltos de grado y observaciones de tribunal por alumno.',
    host: 'categorias',
    baseline: 'FALTANTE',
    evidence: 'Sin historial cronológico de graduaciones y cambios de cinturón por persona.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    lockable: true,
    extraFields: [
      { key: 'previousBelt', label: 'Grado anterior', type: 'select', options: STAGE15_BELT_RANKS },
      { key: 'graduationCycleLabel', label: 'Ciclo / Convocatoria', type: 'text', placeholder: 'Mesa Invierno 2026' },
    ],
  },
  {
    num: 3,
    cat: '15.1',
    title: 'Requisitos técnicos por nivel',
    desc: 'Definición oficial de tiempo mínimo en grado, horas de tatami y contenidos obligatorios por nivel.',
    host: 'planificaciones',
    baseline: 'FALTANTE',
    evidence: 'PlanificacionesModule cubría ciclos genéricos sin requisitos normativos por cinturón.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'requiredMonthsInRank', label: 'Meses mínimos en grado', type: 'number', min: 1, max: 60 },
      { key: 'requiredMinClasses', label: 'Clases mínimas requeridas', type: 'number', min: 4, max: 500 },
    ],
  },
  {
    num: 4,
    cat: '15.1',
    title: 'Matriz de técnicas obligatorias por grado',
    desc: 'Inventario de técnicas base, proyecciones, golpes o llaves requeridas para habilitar examen de cinturón.',
    host: 'categorias',
    baseline: 'FALTANTE',
    evidence: 'Sin matriz de verificación técnica por cinturón y modalidad marcial.',
    tier: 'instructor_technical_notes',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'requiredTechniquesCount', label: 'Total de técnicas obligatorias', type: 'number', min: 1, max: 120 },
      { key: 'masteredTechniquesCount', label: 'Técnicas dominadas actuales', type: 'number', min: 0, max: 120 },
    ],
  },
  {
    num: 5,
    cat: '15.1',
    title: 'Plan de preparación para examen de grado',
    desc: 'Microciclo personalizado previo a mesa examinadora con foco en katas, defensa y resistencia técnica.',
    host: 'planificaciones',
    baseline: 'PARCIAL',
    evidence: 'PlanificacionesModule soporta planes de sesión pero sin ruta enfocada a fecha de examen de grado.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'examTargetDate', label: 'Fecha estimada de examen', type: 'date', required: true },
      { key: 'prepWeeksCount', label: 'Semanas de preparación', type: 'number', min: 1, max: 24 },
    ],
  },
  {
    num: 6,
    cat: '15.1',
    title: 'Evaluación de formas o katas',
    desc: 'Rúbrica determinística de precisión postural, ritmo, kime, trayectoria y equilibrio en katas o poomsae.',
    host: 'evaluaciones',
    baseline: 'PARCIAL',
    evidence: 'SportsScienceModules evaluaba variables físicas generales sin rúbrica específica de formas tradicionales.',
    tier: 'instructor_technical_notes',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'formName', label: 'Nombre de la forma / kata / poomsae', type: 'text', required: true, placeholder: 'Heian Shodan / Taegeuk Il Jang' },
      { key: 'kataTechnicalScore', label: 'Puntaje técnico (0 a 10)', type: 'number', min: 0, max: 10 },
      { key: 'rhythmPresentationScore', label: 'Puntaje ritmo y actitud (0 a 10)', type: 'number', min: 0, max: 10 },
    ],
  },
  {
    num: 7,
    cat: '15.1',
    title: 'Registro de asistencia mínima para graduación',
    desc: 'Cómputo de clases asistidas en tatami versus mínimo exigido para habilitar inscripción a examen.',
    host: 'asistencias',
    baseline: 'PARCIAL',
    evidence: 'AttendanceModule registra asistencia diaria sin validar umbral porcentual por ciclo de examen.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    batch: true,
    extraFields: [
      { key: 'attendedClassesCount', label: 'Clases asistidas en ciclo', type: 'number', min: 0, max: 500, required: true },
      { key: 'requiredMinClasses', label: 'Clases mínimas exigidas', type: 'number', min: 1, max: 500, required: true },
    ],
  },
  {
    num: 8,
    cat: '15.1',
    title: 'Acta digital de examen de cinturón',
    desc: 'Acta formal de evaluación de mesa examinadora con resultado aprobado/en proceso y bloqueo inmutable.',
    host: 'evaluaciones',
    baseline: 'FALTANTE',
    evidence: 'No existía acta digital oficial de examen de pase de grado marcial.',
    tier: 'combat_participant_shared',
    protection: 'CONFIDENTIAL',
    writeRoles: MASTER_INSTRUCTOR_WRITE,
    calc: 'grade_progression_attendance',
    lockable: true,
    minorConsent: true,
    extraFields: [
      { key: 'examResult', label: 'Dictamen del tribunal', type: 'select', required: true, options: ['Aprobado — Promovido', 'Aprobado con Mención', 'Reevaluación Programada', 'No Apto Técnico aún'] },
      { key: 'grantedBeltRank', label: 'Grado otorgado / ratificado', type: 'select', required: true, options: STAGE15_BELT_RANKS },
      { key: 'examinerPanelNames', label: 'Integrantes de mesa examinadora', type: 'text', required: true },
    ],
  },
  {
    num: 9,
    cat: '15.1',
    title: 'Historial de instructores examinadores',
    desc: 'Trazabilidad reservada de maestros e instructores habilitados que integraron mesas examinadoras por sede.',
    host: 'recursos_humanos',
    baseline: 'FALTANTE',
    evidence: 'Sin historial de mesas examinadoras asignadas por instructor y dan habilitante.',
    tier: 'martial_direction_private',
    protection: 'RESTRICTED',
    readRoles: STAFF_ONLY_READ,
    writeRoles: LEADERSHIP_WRITE,
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'examinerCredentialCode', label: 'Código / Dan examinador', type: 'text', required: true },
      { key: 'examinedCandidatesCount', label: 'Postulantes evaluados', type: 'number', min: 1, max: 300 },
    ],
  },
  {
    num: 10,
    cat: '15.1',
    title: 'Credencial de grado verificable internamente',
    desc: 'Emisión de credencial con código verificable interno por institución, disciplina y examen aprobado.',
    host: 'pasaporte_socio',
    baseline: 'PARCIAL',
    evidence: 'pasaporte_socio y qr_hub identificaban socios generales sin código de grado marcial verificable.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    lockable: true,
    extraFields: [
      { key: 'credentialVerifyCode', label: 'Código verificable interno', type: 'text', required: true, placeholder: 'AX15-DOJO-2026-001' },
      { key: 'examActReference', label: 'Referencia de acta de examen', type: 'text' },
    ],
  },

  // 15.2 Técnica y repertorio (011-020)
  {
    num: 11,
    cat: '15.2',
    title: 'Biblioteca de fundamentos de guardia',
    desc: 'Guía estructurada de guardias ortodoxa, zurda, abierta, cerrada y postura base con puntos de control.',
    host: 'ejercicios',
    baseline: 'PARCIAL',
    evidence: 'ejercicios en TrainingsModule almacena ejercicios generales sin taxonomía específica de guardias de combate.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'guardType', label: 'Tipo de guardia', type: 'select', required: true, options: ['Guardia Ortodoxa / Diestra', 'Guardia Zurda / Southpaw', 'Guardia Alta Boxeo/Muay', 'Guardia Cerrada (Suelo)', 'Guardia Abierta / De La Riva', 'Postura Natural Shizentai'] },
    ],
  },
  {
    num: 12,
    cat: '15.2',
    title: 'Catálogo de desplazamientos por disciplina',
    desc: 'Repertorio de paso plano, pivote, ángulo lateral, entrada de derribo y trabajo de pies en línea.',
    host: 'ejercicios',
    baseline: 'PARCIAL',
    evidence: 'ejercicios tiene categorías deportivas sin desplazamientos específicos por reglamento de tatami o ring.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'footworkPattern', label: 'Patrón de desplazamiento', type: 'select', options: ['Tsugi-ashi / Ayumi-ashi', 'Pivote y salida en ángulo', 'Step-back y contraataque', 'Entrada de nivel / Shot', 'Desplazamiento circular en ring'] },
    ],
  },
  {
    num: 13,
    cat: '15.2',
    title: 'Registro de combinaciones técnicas practicadas',
    desc: 'Seguimiento de encadenamientos de manos, piernas, derribo y transición practicados en clase o sombra.',
    host: 'entrenamientos',
    baseline: 'PARCIAL',
    evidence: 'TrainingsModule registra ejercicios aislados sin secuencias encadenadas de golpes o transiciones.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'combinationSequence', label: 'Secuencia técnica', type: 'text', required: true, placeholder: 'Jab - Cross - Gancho - Low Kick salida' },
      { key: 'practicedReps', label: 'Repeticiones registradas', type: 'number', min: 1, max: 2000 },
    ],
  },
  {
    num: 14,
    cat: '15.2',
    title: 'Progresión de bloqueos y defensas',
    desc: 'Escala pedagógica de parries, esquivas, bloqueos bajos/altos, sprawl y defensa de agarres.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin progresión sistemática de defensas por nivel de experiencia.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'defenseFocus', label: 'Foco defensivo', type: 'select', options: ['Bloqueos básicos (Age-uke / Gedan-barai)', 'Esquivas de tronco (Slip / Roll)', 'Sprawl y defensa de derribo', 'Rotura de agarres (Kumi-kata)', 'Retención de guardia'] },
    ],
  },
  {
    num: 15,
    cat: '15.2',
    title: 'Secuencias de caídas y protección',
    desc: 'Enseñanza obligatoria de caídas seguras (ukemi lateral, frontal, dorsal y rodamiento) antes de proyecciones.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin módulo ni verificación de dominio de caídas seguras previas a lanzamientos.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'ukemiMastered', label: 'Caídas dominadas', type: 'select', options: ['Ushiro Ukemi (Atrás)', 'Yoko Ukemi (Lateral)', 'Mae Ukemi (Frontal)', 'Mae Mawari Ukemi (Rodamiento)', 'Todas validadas para proyección'] },
    ],
  },
  {
    num: 16,
    cat: '15.2',
    title: 'Plan de trabajo de distancia y timing',
    desc: 'Ejercicios estructurados de distancia larga, media y corta con lectura de momento de entrada.',
    host: 'planificaciones',
    baseline: 'FALTANTE',
    evidence: 'Sin planificación específica de control de rango (ma-ai) y timing.',
    tier: 'instructor_technical_notes',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'distanceRange', label: 'Rango trabajado', type: 'select', options: ['Larga distancia (Ma-ai / Punteo)', 'Media distancia (Intercambio controlado)', 'Distancia corta / Clinch', 'Transición pie-suelo'] },
    ],
  },
  {
    num: 17,
    cat: '15.2',
    title: 'Biblioteca de formas tradicionales',
    desc: 'Catálogo institucional de katas, poomsae, taolu o formas técnicas vinculadas por estilo y grado.',
    host: 'ejercicios',
    baseline: 'FALTANTE',
    evidence: 'Sin biblioteca ordenada de formas tradicionales por estilo marcial.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'formName', label: 'Nombre de la forma', type: 'text', required: true },
      { key: 'movementsCount', label: 'Cantidad de movimientos', type: 'number', min: 4, max: 180 },
    ],
  },
  {
    num: 18,
    cat: '15.2',
    title: 'Registro de técnicas de suelo',
    desc: 'Catálogo de inmovilizaciones, escapes de montada/espalda, raspados y controles posicionales.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin registro técnico de ne-waza / grappling y transiciones posicionales.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'groundPosition', label: 'Posición de suelo', type: 'select', options: ['Guardia Cerrada', 'Media Guardia', '100 Kilos / Side Control', 'Montada / Toma de Espalda', 'Escape de Inmovilización'] },
    ],
  },
  {
    num: 19,
    cat: '15.2',
    title: 'Mapa de objetivos técnicos por combate',
    desc: 'Definición de 2 a 3 objetivos táctico-técnicos medibles por sesión o combate controlado.',
    host: 'tactica',
    baseline: 'PARCIAL',
    evidence: 'tactica orientaba pizarras de deportes colectivos sin objetivos técnicos individuales de combate.',
    tier: 'instructor_technical_notes',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'tacticalObjective', label: 'Objetivo técnico prioritario', type: 'text', required: true, placeholder: 'Mantener guardia cerrada tras jab y salir en ángulo' },
    ],
  },
  {
    num: 20,
    cat: '15.2',
    title: 'Comparador de ejecución técnica entre ciclos',
    desc: 'Comparativa objetiva de progreso en guardia, velocidad, kata y repertorio entre evaluaciones periódicas.',
    host: 'evaluaciones',
    baseline: 'PARCIAL',
    evidence: 'evaluaciones comparaba marcas numéricas sin indicadores técnicos marciales comparados entre ciclos.',
    tier: 'instructor_technical_notes',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'previousCycleScore', label: 'Puntaje ciclo anterior (0-10)', type: 'number', min: 0, max: 10 },
      { key: 'currentCycleScore', label: 'Puntaje ciclo actual (0-10)', type: 'number', min: 0, max: 10 },
    ],
  },

  // 15.3 Combate controlado y seguridad (021-030)
  {
    num: 21,
    cat: '15.3',
    title: 'Matriz de autorización de contacto por nivel',
    desc: 'Regla obligatoria que define contacto nulo, marcado, técnico ligero o sparring supervisado según edad y grado.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin matriz de habilitación de contacto físico graduado por nivel y edad.',
    tier: 'combat_participant_shared',
    protection: 'CONFIDENTIAL',
    calc: 'controlled_sparring_pairing',
    contactAuth: true,
    minorConsent: true,
    extraFields: [
      { key: 'contactLevelAllowed', label: 'Nivel de contacto autorizado', type: 'select', required: true, options: ['Sin contacto (Sombra / Formas)', 'Contacto marcado (Escudos / Paos)', 'Contacto ligero controlado', 'Sparring técnico supervisado', 'Combate competitivo (Adulto habilitado)'] },
      { key: 'ageGroupSegment', label: 'Segmento etario', type: 'select', options: ['Infantil (5-11)', 'Juvenil (12-17)', 'Adulto (18+)', 'Senior (55+)'] },
    ],
  },
  {
    num: 22,
    cat: '15.3',
    title: 'Emparejamiento de práctica por peso y experiencia',
    desc: 'Validación determinística de parejas de sparring verificando brecha máxima de peso, edad y grado.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin algoritmo ni control de compatibilidad de parejas para práctica controlada.',
    tier: 'instructor_technical_notes',
    protection: 'CONFIDENTIAL',
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    extraFields: [
      { key: 'practitionerWeightKg', label: 'Peso practicante A (kg)', type: 'number', min: 18, max: 180, required: true },
      { key: 'partnerWeightKg', label: 'Peso pareja B (kg)', type: 'number', min: 18, max: 180, required: true },
      { key: 'experienceGapLevels', label: 'Diferencia de niveles/cinturones', type: 'number', min: 0, max: 10 },
    ],
  },
  {
    num: 23,
    cat: '15.3',
    title: 'Registro de intensidad de sparring declarada',
    desc: 'Declaración posterior de intensidad percibida (1-10) por ambos practicantes e instructor para prevenir excesos.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin registro de intensidad percibida en bloques de sparring.',
    tier: 'instructor_technical_notes',
    calc: 'controlled_sparring_pairing',
    extraFields: [
      { key: 'declaredSparringIntensity', label: 'Intensidad declarada (1-10)', type: 'number', min: 1, max: 10, required: true },
      { key: 'roundsCompleted', label: 'Asaltos realizados', type: 'number', min: 1, max: 20 },
    ],
  },
  {
    num: 24,
    cat: '15.3',
    title: 'Control de protecciones obligatorias',
    desc: 'Checklist previo al ingreso al área de combate: bucal, cabezal, guantes, tibiales, coquilla y peto.',
    host: 'emergencias',
    baseline: 'FALTANTE',
    evidence: 'Sin checklist obligatorio de equipamiento de protección antes de sparring.',
    tier: 'combat_participant_shared',
    calc: 'controlled_sparring_pairing',
    batch: true,
    extraFields: [
      { key: 'protectiveGearVerified', label: 'Protecciones completas verificadas', type: 'boolean', required: true },
      { key: 'gearChecklistDetail', label: 'Detalle de protecciones', type: 'text', placeholder: 'Cabezal + bucal + guantes 14oz + tibiales' },
    ],
  },
  {
    num: 25,
    cat: '15.3',
    title: 'Checklist de superficie y área de combate',
    desc: 'Inspección previa de uniones del tatami, cuerdas/esquineros de ring, limpieza libre de humedad y despeje perimetral.',
    host: 'instalaciones',
    baseline: 'PARCIAL',
    evidence: 'FacilitiesAndGymModules gestiona espacios generales sin checklist pre-práctica de tatami/ring.',
    tier: 'dojo_facility_ops',
    calc: 'controlled_sparring_pairing',
    extraFields: [
      { key: 'surfaceSafeVerified', label: 'Superficie segura y sin desniveles', type: 'boolean', required: true },
      { key: 'perimeterClearMeters', label: 'Despeje perimetral libre (m)', type: 'number', min: 0, max: 10 },
    ],
  },
  {
    num: 26,
    cat: '15.3',
    title: 'Parte de incidente durante práctica',
    desc: 'Registro confidencial de golpes accidentales, caídas, detenciones preventivas y notificación al responsable.',
    host: 'emergencias',
    baseline: 'PARCIAL',
    evidence: 'EmergencyModule posee PIR general; faltaba parte específico de práctica marcial con resguardo no-diagnóstico.',
    tier: 'combat_safety_clinical_guarded',
    protection: 'RESTRICTED',
    readRoles: GUARDED_READ,
    writeRoles: MASTER_INSTRUCTOR_WRITE,
    calc: 'controlled_sparring_pairing',
    lockable: true,
    minorConsent: true,
    extraFields: [
      { key: 'incidentActionTaken', label: 'Acción preventiva inmediata', type: 'select', required: true, options: ['Detención preventiva de combate', 'Primeros auxilios en borde de tatami', 'Aviso inmediato a tutor / contacto', 'Derivación a evaluación médica externa'] },
      { key: 'incidentTime', label: 'Hora / Bloque de práctica', type: 'text', placeholder: '19:35 · Bloque Sparring Ligero' },
    ],
  },
  {
    num: 27,
    cat: '15.3',
    title: 'Restricción temporal de contacto indicada por profesional',
    desc: 'Bloqueo operativo temporal de contacto tras indicación de profesional de salud externo (sin diagnóstico automático).',
    host: 'kinesiologia_rtp',
    baseline: 'PARCIAL',
    evidence: 'kinesiologia_rtp administra RTP clínico; faltaba bandera operativa marcial de restricción de contacto protegida.',
    tier: 'combat_safety_clinical_guarded',
    protection: 'RESTRICTED',
    readRoles: GUARDED_READ,
    writeRoles: HEALTH_SAFEGUARDING_WRITE,
    calc: 'controlled_sparring_pairing',
    clinicalGuard: true,
    lockable: true,
    minorConsent: true,
    extraFields: [
      { key: 'contactRestrictionActive', label: 'Restricción temporal de contacto activa', type: 'boolean', required: true },
      { key: 'externalProfessionalSource', label: 'Profesional / Institución emisora', type: 'text', required: true, placeholder: 'Dr./Lic. externo + matrícula' },
      { key: 'restrictionUntilDate', label: 'Vigencia estimada hasta', type: 'date', required: true },
    ],
  },
  {
    num: 28,
    cat: '15.3',
    title: 'Registro de supervisión en combate',
    desc: 'Control nominal del coordinador o instructor responsable a cargo de cada turno de combate controlado.',
    host: 'emergencias',
    baseline: 'FALTANTE',
    evidence: 'Sin bitácora de supervisor responsable por bloque de combate en tatami.',
    tier: 'instructor_technical_notes',
    calc: 'controlled_sparring_pairing',
    extraFields: [
      { key: 'activePairsCount', label: 'Parejas simultáneas en tatami', type: 'number', min: 1, max: 30, required: true },
      { key: 'supervisingInstructorsCount', label: 'Supervisores en borde', type: 'number', min: 1, max: 10, required: true },
    ],
  },
  {
    num: 29,
    cat: '15.3',
    title: 'Plan de reintegro progresivo tras pausa',
    desc: 'Etapas operativas graduales (solo formas -> sombra -> paos sin contacto -> técnico marcado) previo aval vigente.',
    host: 'kinesiologia_rtp',
    baseline: 'PARCIAL',
    evidence: 'kinesiologia_rtp maneja progresión deportiva genérica; faltaba escalera marcial por fases de contacto.',
    tier: 'combat_safety_clinical_guarded',
    protection: 'CONFIDENTIAL',
    readRoles: GUARDED_READ,
    writeRoles: HEALTH_SAFEGUARDING_WRITE,
    calc: 'controlled_sparring_pairing',
    clinicalGuard: true,
    extraFields: [
      { key: 'reintegrationPhase', label: 'Fase operativa de reintegro', type: 'select', required: true, options: ['Fase 1 · Movilidad y Sombra sin impacto', 'Fase 2 · Técnica al aire / Katas', 'Fase 3 · Paos / Escudos sin oposición', 'Fase 4 · Técnico marcado con autorización', 'Fase 5 · Alta completa verificada'] },
    ],
  },
  {
    num: 30,
    cat: '15.3',
    title: 'Cierre de práctica con revisión de seguridad',
    desc: 'Acta de cierre verificando ausencia de incidencias activas, entrega de protecciones y liberación segura del área.',
    host: 'emergencias',
    baseline: 'FALTANTE',
    evidence: 'Sin checklist ni firma de cierre seguro de sesiones de combate.',
    tier: 'dojo_facility_ops',
    calc: 'controlled_sparring_pairing',
    lockable: true,
    extraFields: [
      { key: 'allPractitionersCleared', label: 'Todos los participantes egresaron sin novedad', type: 'boolean', required: true },
    ],
  },

  // 15.4 Preparación física específica (031-040)
  {
    num: 31,
    cat: '15.4',
    title: 'Plan de acondicionamiento para combate por asaltos',
    desc: 'Dosificación interválica espejo a la duración reglamentaria de rounds y micropausas de combate.',
    host: 'entrenamientos',
    baseline: 'PARCIAL',
    evidence: 'WorkoutTimers cubría cronometría básica sin planificación de bloques por rounds marciales.',
    tier: 'combat_participant_shared',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'roundsTarget', label: 'Cantidad de asaltos', type: 'number', min: 1, max: 15, required: true },
      { key: 'roundDurationSec', label: 'Duración de asalto (seg)', type: 'number', min: 30, max: 600, required: true },
      { key: 'restDurationSec', label: 'Pausa entre asaltos (seg)', type: 'number', min: 15, max: 180, required: true },
    ],
  },
  {
    num: 32,
    cat: '15.4',
    title: 'Rutina de potencia rotacional',
    desc: 'Ejercicios de transferencia cadera-tronco con bandas, balón medicinal y golpes explosivos controlados.',
    host: 'entrenamientos',
    baseline: 'PARCIAL',
    evidence: 'Biblioteca de ejercicios incluye fuerza general sin métricas específicas de potencia rotacional de combate.',
    tier: 'combat_participant_shared',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'rotationalImplement', label: 'Elemento utilizado', type: 'select', options: ['Balón medicinal 3-5 kg', 'Bandas elásticas de tracción', 'Saco pesado', 'Landmine rotacional'] },
    ],
  },
  {
    num: 33,
    cat: '15.4',
    title: 'Trabajo de desplazamientos y reacción',
    desc: 'Estímulos de reacción visual/auditiva con cambios de guardia y cobertura de distancia.',
    host: 'evaluaciones',
    baseline: 'PARCIAL',
    evidence: 'evaluaciones no discriminaba estímulos específicos de reacción de guardia y salida lateral.',
    tier: 'combat_participant_shared',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'reactionLatencyMs', label: 'Tiempo de reacción promedio (ms)', type: 'number', min: 120, max: 1500 },
    ],
  },
  {
    num: 34,
    cat: '15.4',
    title: 'Sesión de coordinación ojo-mano',
    desc: 'Drills de precisión sobre focos, manoplas, pelota de reflejos y ritmo bilateral.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin sesiones ni métricas dedicadas a coordinación óculo-manual de combate.',
    tier: 'combat_participant_shared',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'accuracyHitsPct', label: 'Porcentaje de acierto en focos (%)', type: 'number', min: 0, max: 100 },
    ],
  },
  {
    num: 35,
    cat: '15.4',
    title: 'Plan de fuerza de agarre',
    desc: 'Progresión específica de agarre isométrico y resistencia de antebrazo para judo, BJJ y clinch.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin seguimiento específico de fuerza de grip ni suspensión en gi.',
    tier: 'combat_participant_shared',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'gripHangSec', label: 'Suspensión isométrica en gi/barra (seg)', type: 'number', min: 5, max: 300 },
    ],
  },
  {
    num: 36,
    cat: '15.4',
    title: 'Bloques de resistencia específica por round',
    desc: 'Control de volumen técnico sostenido round a round midiendo caída de rendimiento metabólico.',
    host: 'gps_cargas',
    baseline: 'FALTANTE',
    evidence: 'Sin comparación de volumen de golpes o proyecciones entre primer y último asalto.',
    tier: 'instructor_technical_notes',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'firstRoundActions', label: 'Acciones limpias Round 1', type: 'number', min: 1, max: 200 },
      { key: 'lastRoundActions', label: 'Acciones limpias Último Round', type: 'number', min: 0, max: 200 },
    ],
  },
  {
    num: 37,
    cat: '15.4',
    title: 'Rutina de velocidad de golpeo medida',
    desc: 'Test de frecuencia máxima de golpes/patadas en ráfagas de 10 y 30 segundos sin pérdida de guardia.',
    host: 'evaluaciones',
    baseline: 'FALTANTE',
    evidence: 'Sin medición periódica de cadencia de golpeo en saco o pao.',
    tier: 'combat_participant_shared',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'strikesIn10Sec', label: 'Golpes/patadas limpios en 10 seg', type: 'number', min: 1, max: 90, required: true },
    ],
  },
  {
    num: 38,
    cat: '15.4',
    title: 'Trabajo de movilidad de cadera y hombros',
    desc: 'Rutina preventiva de amplitud articular no clínica para patadas altas, guardia y rotación escapular.',
    host: 'entrenamientos',
    baseline: 'PARCIAL',
    evidence: 'ejercicios tiene movilidad general; faltaba registro específico de rango articular para patadas/clinch.',
    tier: 'combat_participant_shared',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'mobilityFocusArea', label: 'Segmento trabajado', type: 'select', options: ['Apertura de cadera (patadas)', 'Rotación interna/externa de hombro', 'Movilidad torácica y cuello', 'Tobillos y desplazamientos'] },
    ],
  },
  {
    num: 39,
    cat: '15.4',
    title: 'Registro de recuperación entre asaltos',
    desc: 'Seguimiento de descenso de frecuencia cardíaca o esfuerzo percibido durante los 60 segundos entre rounds.',
    host: 'gps_cargas',
    baseline: 'FALTANTE',
    evidence: 'Sin registro de recuperación intra-sesión al minuto entre asaltos.',
    tier: 'instructor_technical_notes',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'hrPeakBpm', label: 'FC pico fin de round (bpm)', type: 'number', min: 80, max: 220 },
      { key: 'hrAfter60sBpm', label: 'FC tras 60s de pausa (bpm)', type: 'number', min: 50, max: 200 },
    ],
  },
  {
    num: 40,
    cat: '15.4',
    title: 'Seguimiento de carga de práctica técnica',
    desc: 'Cálculo de carga semanal sRPE discriminando práctica técnica sin contacto versus sparring supervisado.',
    host: 'gps_cargas',
    baseline: 'PARCIAL',
    evidence: 'gps_cargas consolida carga de deportes de campo sin separar carga técnica marcial y sparring.',
    tier: 'instructor_technical_notes',
    calc: 'combat_conditioning_load',
    extraFields: [
      { key: 'sessionDurationMin', label: 'Duración total sesión (min)', type: 'number', min: 10, max: 240, required: true },
      { key: 'sessionRpe1to10', label: 'RPE de sesión (1-10)', type: 'number', min: 1, max: 10, required: true },
    ],
  },

  // 15.5 Competencias y torneos (041-050)
  {
    num: 41,
    cat: '15.5',
    title: 'Ficha de competidor por reglamento',
    desc: 'Perfil deportivo competitivo con modalidad reglamentaria, licencia federativa y récord actualizado.',
    host: 'competencias',
    baseline: 'PARCIAL',
    evidence: 'CompetenciasModule administra torneos generales sin ficha técnica por reglamento de combate.',
    tier: 'combat_participant_shared',
    calc: 'tournament_weighin_match',
    extraFields: [
      { key: 'rulesetCode', label: 'Reglamento aplicable', type: 'select', required: true, options: ['WKF Karate (Kumite/Kata)', 'WT Taekwondo', 'IJF Judo', 'IBJJF Jiu-Jitsu', 'FAB/AIBA Boxeo Amateur', 'WAKO Kickboxing / K1', 'MMA Amateur Reglamentado'] },
      { key: 'federationLicenseId', label: 'Licencia / Carnet federativo', type: 'text' },
    ],
  },
  {
    num: 42,
    cat: '15.5',
    title: 'Registro de categoría de peso habilitada',
    desc: 'Asignación de división de peso oficial y cálculo automático de margen respecto al tope reglamentario.',
    host: 'competencias',
    baseline: 'FALTANTE',
    evidence: 'Sin división de peso ni validación automática contra tope máximo de categoría.',
    tier: 'combat_participant_shared',
    calc: 'tournament_weighin_match',
    extraFields: [
      { key: 'weightDivision', label: 'Categoría de peso', type: 'select', required: true, options: STAGE15_WEIGHT_DIVISIONS },
      { key: 'divisionLimitKg', label: 'Tope máximo división (kg)', type: 'number', min: 20, max: 160, required: true },
      { key: 'currentWeightKg', label: 'Peso actual registrado (kg)', type: 'number', min: 20, max: 170, required: true },
    ],
  },
  {
    num: 43,
    cat: '15.5',
    title: 'Control de documentación previa a competencia',
    desc: 'Verificación de apto físico vigente, carnet federativo, seguro y consentimiento de menor antes de inscribir.',
    host: 'competencias',
    baseline: 'PARCIAL',
    evidence: 'ClearancesModule y documentos validan archivos generales sin checklist específico de torneo de combate.',
    tier: 'combat_participant_shared',
    protection: 'CONFIDENTIAL',
    calc: 'tournament_weighin_match',
    minorConsent: true,
    extraFields: [
      { key: 'medicalAptitudeVerified', label: 'Apto físico vigente presentado', type: 'boolean', required: true },
      { key: 'insuranceActiveVerified', label: 'Seguro / Licencia al día', type: 'boolean', required: true },
    ],
  },
  {
    num: 44,
    cat: '15.5',
    title: 'Agenda de pesaje oficial',
    desc: 'Programación de horarios de báscula oficial, tolerancias y control de pesaje previo.',
    host: 'competencias',
    baseline: 'FALTANTE',
    evidence: 'Sin agenda ni control de ventana oficial de pesaje.',
    tier: 'combat_participant_shared',
    calc: 'tournament_weighin_match',
    batch: true,
    extraFields: [
      { key: 'weighInDate', label: 'Fecha de pesaje', type: 'date', required: true },
      { key: 'weighInTimeWindow', label: 'Ventana horaria báscula', type: 'text', placeholder: '08:00 a 09:30 hs' },
    ],
  },
  {
    num: 45,
    cat: '15.5',
    title: 'Historial de combates y resultados',
    desc: 'Registro cronológico de peleas disputadas, oponentes, torneo, resultado y método de definición.',
    host: 'partidos',
    baseline: 'PARCIAL',
    evidence: 'PartidosModule registra partidos colectivos sin bouts individuales ni método (puntos, sumisión, RSC).',
    tier: 'combat_participant_shared',
    calc: 'tournament_weighin_match',
    lockable: true,
    extraFields: [
      { key: 'boutOutcome', label: 'Resultado del combate', type: 'select', required: true, options: ['Victoria por Puntos / Decisión', 'Victoria por Sumisión / Ippon', 'Victoria por Superioridad / RSC', 'Empate', 'Derrota por Puntos', 'Derrota por Sumisión / Ippon'] },
      { key: 'opponentClub', label: 'Academia / Rival', type: 'text', required: true },
    ],
  },
  {
    num: 46,
    cat: '15.5',
    title: 'Ficha de rivales con observaciones técnicas',
    desc: 'Scouting táctico individual de guardia dominante, ataques preferidos y patrones de entrada del rival.',
    host: 'scouting_rivales',
    baseline: 'PARCIAL',
    evidence: 'ScoutingRivalesModule se orientaba a equipos de cancha sin perfil táctico individual de combate.',
    tier: 'instructor_technical_notes',
    protection: 'CONFIDENTIAL',
    calc: 'tournament_weighin_match',
    extraFields: [
      { key: 'opponentStance', label: 'Guardia predominante del rival', type: 'select', options: ['Diestra / Ortodoxa', 'Zurda / Southpaw', 'Ambidiestra / Cambia guardia'] },
      { key: 'keyThreatPattern', label: 'Patrón técnico principal', type: 'text', required: true },
    ],
  },
  {
    num: 47,
    cat: '15.5',
    title: 'Registro de esquinas y asistentes acreditados',
    desc: 'Habilitación nominal de coach principal y asistente de esquina acreditados por competidor y llave.',
    host: 'competencias',
    baseline: 'FALTANTE',
    evidence: 'Sin nómina de coaches acreditados en esquina de combate.',
    tier: 'combat_participant_shared',
    calc: 'tournament_weighin_match',
    extraFields: [
      { key: 'cornerLeadName', label: 'Coach principal de esquina', type: 'text', required: true },
      { key: 'cornerAssistantName', label: 'Asistente acreditado', type: 'text' },
    ],
  },
  {
    num: 48,
    cat: '15.5',
    title: 'Plan de entrada en calor en torneo',
    desc: 'Secuencia cronometrada de activación previa al llamado a área de combate (movilidad + manoplas + foco).',
    host: 'competencias',
    baseline: 'FALTANTE',
    evidence: 'Sin protocolo de activación en zona de calentamiento pre-combate.',
    tier: 'combat_participant_shared',
    calc: 'tournament_weighin_match',
    extraFields: [
      { key: 'warmupMinutesBeforeCall', label: 'Inicio antes del llamado (min)', type: 'number', min: 5, max: 60 },
    ],
  },
  {
    num: 49,
    cat: '15.5',
    title: 'Acta de combate con sanciones reglamentarias',
    desc: 'Planilla oficial con puntuación por round, advertencias (shido, chui, hansoku, descuento) y firma de cierre.',
    host: 'arbitraje',
    baseline: 'PARCIAL',
    evidence: 'ArbitrajeModule y TribunalDisciplinaModule existen para ligas generales; faltaba acta con sanciones de round marcial.',
    tier: 'combat_participant_shared',
    protection: 'CONFIDENTIAL',
    calc: 'tournament_weighin_match',
    lockable: true,
    extraFields: [
      { key: 'warningsCount', label: 'Amonestaciones / Faltas registradas', type: 'number', min: 0, max: 10 },
      { key: 'pointsFor', label: 'Puntos a favor', type: 'number', min: 0, max: 100 },
      { key: 'pointsAgainst', label: 'Puntos en contra', type: 'number', min: 0, max: 100 },
    ],
  },
  {
    num: 50,
    cat: '15.5',
    title: 'Informe técnico posterior a competencia',
    desc: 'Evaluación técnica post-torneo con fortalezas observadas, ajustes de guardia y prioridades para el siguiente ciclo.',
    host: 'competencias',
    baseline: 'FALTANTE',
    evidence: 'Sin reporte técnico estructurado posterior a cada torneo.',
    tier: 'instructor_technical_notes',
    calc: 'tournament_weighin_match',
    lockable: true,
    extraFields: [
      { key: 'nextCyclePriority', label: 'Prioridad técnica próximo ciclo', type: 'text', required: true },
    ],
  },

  // 15.6 Clases por edad y experiencia (051-060)
  {
    num: 51,
    cat: '15.6',
    title: 'Programa infantil de iniciación segura',
    desc: 'Curricula lúdico-motriz para niños (5-11 años) sin combate pleno, enfocada en caídas, respeto y coordinación.',
    host: 'categorias',
    baseline: 'FALTANTE',
    evidence: 'Sin programa específico infantil marcial con prohibición de impacto pleno.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    minorConsent: true,
    extraFields: [
      { key: 'minAgeYears', label: 'Edad mínima grupo', type: 'number', min: 4, max: 12 },
      { key: 'maxAgeYears', label: 'Edad máxima grupo', type: 'number', min: 5, max: 13 },
    ],
  },
  {
    num: 52,
    cat: '15.6',
    title: 'Clase de fundamentos para adolescentes',
    desc: 'Programa juvenil (12-17 años) de técnica base, autocontrol emocional y preparación física segura.',
    host: 'categorias',
    baseline: 'PARCIAL',
    evidence: 'CategoriesModule agrupa por edades genéricas sin plan juvenil marcial ni consentimiento de contacto.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    minorConsent: true,
    extraFields: [
      { key: 'youthSubgroup', label: 'Franja juvenil', type: 'select', options: ['12-14 años (Técnico / Marcado)', '15-17 años (Controlado con tutor)'] },
    ],
  },
  {
    num: 53,
    cat: '15.6',
    title: 'Programa técnico para adultos iniciales',
    desc: 'Iniciación progresiva para adultos sin experiencia previa en combate, priorizando técnica y seguridad articular.',
    host: 'categorias',
    baseline: 'FALTANTE',
    evidence: 'Sin ruta de inicio dedicada para adultos principiantes en dojo.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'priorExperienceMonths', label: 'Experiencia previa (meses)', type: 'number', min: 0, max: 120 },
    ],
  },
  {
    num: 54,
    cat: '15.6',
    title: 'Grupo avanzado por especialidad',
    desc: 'Entrenamiento específico para cinturones avanzados/negros y competidores por especialidad reglamentaria.',
    host: 'categorias',
    baseline: 'PARCIAL',
    evidence: 'CategoriesModule soporta grupos avanzados sin filtro técnico de grado mínimo.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'minimumBeltRequired', label: 'Grado mínimo de ingreso', type: 'select', options: STAGE15_BELT_RANKS },
    ],
  },
  {
    num: 55,
    cat: '15.6',
    title: 'Clases recreativas sin combate',
    desc: 'Modalidad técnica, fitness marcial, saco y katas con contacto físico libre de sparring.',
    host: 'entrenamientos',
    baseline: 'FALTANTE',
    evidence: 'Sin modalidad etiquetada explícitamente como recreativa sin combate.',
    tier: 'combat_participant_shared',
    calc: 'controlled_sparring_pairing',
    extraFields: [
      { key: 'zeroSparringEnforced', label: 'Garantía sin combate / contacto entre pares', type: 'boolean', required: true },
    ],
  },
  {
    num: 56,
    cat: '15.6',
    title: 'Plan de ejercicios adaptados por movilidad',
    desc: 'Adaptaciones técnicas no clínicas por amplitud articular o condición declarada, priorizando control seguro.',
    host: 'planificaciones',
    baseline: 'FALTANTE',
    evidence: 'Sin catálogo de adaptaciones motrices no clínicas para práctica marcial.',
    tier: 'instructor_technical_notes',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'adaptationScope', label: 'Tipo de adaptación operativa', type: 'select', options: ['Patadas a altura baja/media', 'Sin proyecciones / Solo trabajo en pie', 'Trabajo técnico sin impacto articular', 'Ritmo progresivo con pausas extras'] },
    ],
  },
  {
    num: 57,
    cat: '15.6',
    title: 'Programa de práctica para mayores',
    desc: 'Práctica marcial suave de equilibrio, postura, katas y reflejos para adultos mayores (con apto vigente).',
    host: 'categorias',
    baseline: 'PARCIAL',
    evidence: 'AX-01-096 cubría perfil de adultos mayores a nivel institución; faltaba programa marcial específico.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'medicalAptitudeVerified', label: 'Apto físico vigente verificado', type: 'boolean', required: true },
    ],
  },
  {
    num: 58,
    cat: '15.6',
    title: 'Control de convivencia entre niveles',
    desc: 'Reglas de división de tatami y emparejamiento cuidado cuando comparten horario cinturones altos e iniciales.',
    host: 'categorias',
    baseline: 'FALTANTE',
    evidence: 'Sin control operativo de separación y cuidado entre distintos grados en clase mixta.',
    tier: 'instructor_technical_notes',
    calc: 'controlled_sparring_pairing',
    extraFields: [
      { key: 'mixedGroupRule', label: 'Regla aplicada en clase mixta', type: 'text', required: true, placeholder: 'Separación física zona A/B y ritmo guiado por nivel menor' },
    ],
  },
  {
    num: 59,
    cat: '15.6',
    title: 'Plan de transición de recreativo a competitivo',
    desc: 'Ruta escalonada de asistencia, acondicionamiento, control técnico y documentación para pasar a equipo competitivo.',
    host: 'planificaciones',
    baseline: 'FALTANTE',
    evidence: 'Sin plan de transición gradual entre práctica recreativa y torneo federado.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    minorConsent: true,
    extraFields: [
      { key: 'transitionReadinessPct', label: 'Avance de transición (%)', type: 'number', min: 0, max: 100 },
    ],
  },
  {
    num: 60,
    cat: '15.6',
    title: 'Evaluación de autonomía del practicante',
    desc: 'Valoración de etiqueta en tatami, autocontrol de fuerza, conocimiento de reglas de seguridad y autonomía.',
    host: 'evaluaciones',
    baseline: 'FALTANTE',
    evidence: 'Sin instrumento específico de autonomía y control de fuerza para practicar sin riesgo.',
    tier: 'instructor_technical_notes',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'forceControlScore', label: 'Control de fuerza y seguridad (1-5)', type: 'number', min: 1, max: 5, required: true },
      { key: 'etiquetteScore', label: 'Respeto y etiqueta marcial (1-5)', type: 'number', min: 1, max: 5, required: true },
    ],
  },

  // 15.7 Gestión del dojo o academia (061-070)
  {
    num: 61,
    cat: '15.7',
    title: 'Mapa de tatamis y zonas de práctica',
    desc: 'Definición de superficie útil en m², densidad segura por practicante y equipamiento por zona del dojo.',
    host: 'instalaciones',
    baseline: 'PARCIAL',
    evidence: 'FacilitiesAndGymModules lista espacios; faltaba mapa de tatamis con cálculo de m² por practicante.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'tatamiAreaSqm', label: 'Superficie útil (m²)', type: 'number', min: 10, max: 1200, required: true },
      { key: 'assignedPractitioners', label: 'Practicantes en turno', type: 'number', min: 1, max: 150, required: true },
    ],
  },
  {
    num: 62,
    cat: '15.7',
    title: 'Distribución de grupos por instructor',
    desc: 'Asignación de docentes principales y asistentes por horario verificando ratio seguro en clase.',
    host: 'turnos',
    baseline: 'PARCIAL',
    evidence: 'BookingsModule administra horarios sin validar ratio docente/alumnos según edad y contacto.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    batch: true,
    extraFields: [
      { key: 'assignedPractitioners', label: 'Alumnos inscriptos en turno', type: 'number', min: 1, max: 120 },
      { key: 'instructorsAssignedCount', label: 'Instructores asignados', type: 'number', min: 1, max: 10 },
    ],
  },
  {
    num: 63,
    cat: '15.7',
    title: 'Checklist de apertura del dojo',
    desc: 'Verificación diaria al abrir sede: ventilación, piso seco, botiquín completo, salida despejada y luces.',
    host: 'instalaciones',
    baseline: 'FALTANTE',
    evidence: 'Sin checklist diario de apertura específica para academias y dojos.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'openingChecklistOk', label: 'Apertura validada sin observaciones', type: 'boolean', required: true },
    ],
  },
  {
    num: 64,
    cat: '15.7',
    title: 'Registro de limpieza de tatamis',
    desc: 'Bitácora sanitaria con hora, producto desinfectante apto tatami y responsable de limpieza entre turnos.',
    host: 'mantenimiento',
    baseline: 'FALTANTE',
    evidence: 'Sin trazabilidad de desinfección sanitaria de tatamis entre bloques horarios.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    batch: true,
    extraFields: [
      { key: 'sanitizationVerified', label: 'Desinfección completada y seca', type: 'boolean', required: true },
      { key: 'disinfectantProduct', label: 'Producto / Dilución aplicada', type: 'text', placeholder: 'Amonio cuaternario neutro certificado' },
    ],
  },
  {
    num: 65,
    cat: '15.7',
    title: 'Control de mantenimiento de bolsas y escudos',
    desc: 'Revisión periódica de costuras, cadenas, mosquetones, sujeción en techo/rack, paos y escudos de impacto.',
    host: 'mantenimiento',
    baseline: 'PARCIAL',
    evidence: 'mantenimiento gestionaba tickets generales sin revisión preventiva específica de bolsas y escudos.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'heavyBagsCount', label: 'Unidades revisadas', type: 'number', min: 1, max: 100 },
      { key: 'equipmentDamageCount', label: 'Elementos retirados/reparación', type: 'number', min: 0, max: 50 },
    ],
  },
  {
    num: 66,
    cat: '15.7',
    title: 'Inventario de protecciones compartidas',
    desc: 'Stock, tallas, higiene y estado de uso de cabezales, petos, pecheras, tibiales y guantes de cortesía.',
    host: 'inventario',
    baseline: 'PARCIAL',
    evidence: 'inventario en FacilitiesAndGymModules no diferenciaba tallas ni higienización de protecciones de combate.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'sharedGearUnits', label: 'Unidades disponibles en buen estado', type: 'number', min: 0, max: 500 },
    ],
  },
  {
    num: 67,
    cat: '15.7',
    title: 'Reserva de espacio para exámenes de cinturón',
    desc: 'Bloqueo exclusivo de tatami, graderío y mesa evaluadora para exámenes oficiales de graduación.',
    host: 'reservas',
    baseline: 'PARCIAL',
    evidence: 'BookingsModule gestiona reservas generales sin bloqueo de ceremonia/examen de grado.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'examDate', label: 'Fecha reservada de examen', type: 'date', required: true },
      { key: 'candidatesExpected', label: 'Postulantes esperados', type: 'number', min: 1, max: 200 },
    ],
  },
  {
    num: 68,
    cat: '15.7',
    title: 'Control de préstamo de indumentaria',
    desc: 'Entrega con cargo y devolución de gi, dobok, cinturones de visita o fajas por talle y sede.',
    host: 'inventario',
    baseline: 'PARCIAL',
    evidence: 'inventario maneja préstamos genéricos sin control específico de gi/dobok/cinturones.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'garmentItem', label: 'Prenda / Talle prestado', type: 'text', required: true, placeholder: 'Dobok Talle 3 + Cinturón Blanco' },
      { key: 'loanReturned', label: 'Devuelto e higienizado', type: 'boolean' },
    ],
  },
  {
    num: 69,
    cat: '15.7',
    title: 'Organización de seminarios de maestros invitados',
    desc: 'Agenda técnica, cupos por grado, acreditación y emisión de constancias para seminarios especiales.',
    host: 'eventos',
    baseline: 'PARCIAL',
    evidence: 'EventsModule soporta eventos generales sin requisitos por grado marcial para seminarios.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'guestMasterName', label: 'Maestro invitado', type: 'text', required: true },
      { key: 'seminarDate', label: 'Fecha del seminario', type: 'date', required: true },
    ],
  },
  {
    num: 70,
    cat: '15.7',
    title: 'Reporte de estado de academia',
    desc: 'Consolidado ejecutivo reservado con ocupación de tatamis, retención, incidentes cerrados y calendario de exámenes.',
    host: 'reportes',
    baseline: 'PARCIAL',
    evidence: 'reportes generaba resumen global sin métricas específicas de dojo marcial.',
    tier: 'martial_direction_private',
    protection: 'CONFIDENTIAL',
    readRoles: STAFF_ONLY_READ,
    writeRoles: LEADERSHIP_WRITE,
    calc: 'dojo_ops_instructor_pathway',
    lockable: true,
    extraFields: [
      { key: 'reportingPeriod', label: 'Período reportado', type: 'text', required: true, placeholder: 'Diciembre 2026' },
    ],
  },

  // 15.8 Familias y protección de menores (071-080)
  {
    num: 71,
    cat: '15.8',
    title: 'Autorización de práctica con contacto físico',
    desc: 'Consentimiento expreso firmado por tutor legal habilitando práctica técnica con contacto controlado en menores.',
    host: 'portal_familias',
    baseline: 'FALTANTE',
    evidence: 'Sin formulario ni bloqueo operativo específico para autorizar contacto físico marcial en menores.',
    tier: 'family_minor_safeguarding',
    protection: 'CONFIDENTIAL',
    readRoles: [...MASTER_INSTRUCTOR_WRITE, 'Usuario general', 'Alumno'],
    writeRoles: [...MASTER_INSTRUCTOR_WRITE, 'Usuario general'],
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    contactAuth: true,
    safeguardingGuard: true,
    extraFields: [
      { key: 'guardianFullName', label: 'Responsable legal firmante', type: 'text', required: true },
      { key: 'authorizedContactTier', label: 'Contacto autorizado por tutor', type: 'select', required: true, options: ['Solo formas / Sin contacto', 'Contacto marcado en paos', 'Sparring ligero controlado'] },
    ],
  },
  {
    num: 72,
    cat: '15.8',
    title: 'Registro de adultos responsables presentes en clase',
    desc: 'Control de permanencia o identificación del padre/tutor acompañante en zona permitida durante clases infantiles.',
    host: 'portal_familias',
    baseline: 'FALTANTE',
    evidence: 'Sin registro nominal de adulto responsable acompañante durante la clase.',
    tier: 'family_minor_safeguarding',
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    extraFields: [
      { key: 'presentAdultName', label: 'Adulto responsable presente', type: 'text', required: true },
      { key: 'locationZone', label: 'Zona de espera', type: 'select', options: ['Grada / Ventanal', 'Recepción del Dojo', 'Acompaña iniciación'] },
    ],
  },
  {
    num: 73,
    cat: '15.8',
    title: 'Protocolo de ingreso y retiro de menores',
    desc: 'Verificación de persona autorizada al ingresar y entregar al menor en borde de tatami al finalizar el turno.',
    host: 'portal_familias',
    baseline: 'PARCIAL',
    evidence: 'FamiliesPortalModule tenía autorizados generales; faltaba entrega directa al borde del tatami con confirmación.',
    tier: 'family_minor_safeguarding',
    protection: 'CONFIDENTIAL',
    writeRoles: [...MASTER_INSTRUCTOR_WRITE, 'Usuario general'],
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    safeguardingGuard: true,
    batch: true,
    extraFields: [
      { key: 'authorizedPickupName', label: 'Persona autorizada al retiro', type: 'text', required: true },
      { key: 'pickupVerifiedAtTatami', label: 'Entrega verificada en borde de tatami', type: 'boolean', required: true },
    ],
  },
  {
    num: 74,
    cat: '15.8',
    title: 'Historial de comunicaciones con tutores',
    desc: 'Registro trazable de avisos de asistencia, evolución técnica, horarios de examen y devoluciones a familias.',
    host: 'mensajeria',
    baseline: 'PARCIAL',
    evidence: 'ChatInstitucionalModule y FamiliesPortalModule enviaban avisos sin historial marcial unificado.',
    tier: 'family_minor_safeguarding',
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    extraFields: [
      { key: 'communicationTopic', label: 'Motivo de comunicación', type: 'select', options: ['Progreso técnico / Pase de grado', 'Recordatorio de protecciones', 'Convocatoria de examen', 'Seguimiento de asistencia'] },
    ],
  },
  {
    num: 75,
    cat: '15.8',
    title: 'Consentimiento para participación en torneos',
    desc: 'Autorización específica por fecha, sede y modalidad competitiva firmada por responsable legal para menores.',
    host: 'portal_familias',
    baseline: 'FALTANTE',
    evidence: 'Sin consentimiento granular por torneo de combate para menores de edad.',
    tier: 'family_minor_safeguarding',
    protection: 'CONFIDENTIAL',
    writeRoles: [...MASTER_INSTRUCTOR_WRITE, 'Usuario general'],
    calc: 'tournament_weighin_match',
    minorConsent: true,
    safeguardingGuard: true,
    extraFields: [
      { key: 'tournamentName', label: 'Torneo / Encuentro autorizado', type: 'text', required: true },
      { key: 'tournamentDate', label: 'Fecha del torneo', type: 'date', required: true },
    ],
  },
  {
    num: 76,
    cat: '15.8',
    title: 'Registro de observaciones de convivencia',
    desc: 'Bitácora formativa sobre respeto entre compañeros, cuidado en clase y mediación preventiva de conflictos.',
    host: 'portal_familias',
    baseline: 'FALTANTE',
    evidence: 'Sin registro de convivencia y etiqueta marcial en grupo.',
    tier: 'family_minor_safeguarding',
    protection: 'CONFIDENTIAL',
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    extraFields: [
      { key: 'coexistenceAction', label: 'Acción formativa aplicada', type: 'select', options: ['Reconocimiento de compañerismo', 'Diálogo reflexivo post-clase', 'Reunión con responsable legal', 'Acuerdo de convivencia firmado'] },
    ],
  },
  {
    num: 77,
    cat: '15.8',
    title: 'Derivación reservada ante situación de riesgo',
    desc: 'Canal estrictamente confidencial restringido a Dirección, Safeguarding y Salud para derivar situaciones sensibles de menores.',
    host: 'emergencias',
    baseline: 'FALTANTE',
    evidence: 'Sin protocolo ni tier reservado de derivación protegida para protección de menores en dojo.',
    tier: 'combat_safety_clinical_guarded',
    protection: 'RESTRICTED',
    readRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Fisioterapeuta'],
    writeRoles: HEALTH_SAFEGUARDING_WRITE,
    calc: 'controlled_sparring_pairing',
    clinicalGuard: true,
    safeguardingGuard: true,
    lockable: true,
    minorConsent: true,
    extraFields: [
      { key: 'safeguardingOfficerName', label: 'Oficial de protección / Dirección interviniente', type: 'text', required: true },
      { key: 'externalAgencyRef', label: 'Referencia de derivación reservada', type: 'text', required: true },
    ],
  },
  {
    num: 78,
    cat: '15.8',
    title: 'Control de acceso a vestuarios infantiles',
    desc: 'Regulación de franjas exclusivas para menores, acompañamiento de tutores autorizados y prohibición de adultos ajenos.',
    host: 'lockers_accesos',
    baseline: 'PARCIAL',
    evidence: 'lockers_accesos gestionaba lockers generales sin control de acceso de vestuario infantil en dojo.',
    tier: 'family_minor_safeguarding',
    protection: 'CONFIDENTIAL',
    writeRoles: [...MASTER_INSTRUCTOR_WRITE, 'Usuario general'],
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    safeguardingGuard: true,
    extraFields: [
      { key: 'lockerScheduleSlot', label: 'Franja infantil exclusiva', type: 'text', required: true, placeholder: '17:45–18:10 con supervisión de salvaguarda' },
    ],
  },
  {
    num: 79,
    cat: '15.8',
    title: 'Política de fotografías en actividades',
    desc: 'Control de consentimiento expreso de imagen para ceremonias, entregas de cinturón y fotos grupales.',
    host: 'portal_familias',
    baseline: 'PARCIAL',
    evidence: 'FamiliesPortalModule tenía consentimiento genérico sin bloqueo de difusión por actividad/examen.',
    tier: 'family_minor_safeguarding',
    writeRoles: [...MASTER_INSTRUCTOR_WRITE, 'Usuario general'],
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    extraFields: [
      { key: 'photoScope', label: 'Alcance de autorización de imagen', type: 'select', required: true, options: ['No autoriza fotografías ni video', 'Solo archivo interno para familia', 'Autoriza comunicación institucional del dojo'] },
    ],
  },
  {
    num: 80,
    cat: '15.8',
    title: 'Confirmación de lectura de normas de academia',
    desc: 'Constancia digital de lectura aceptada del reglamento de seguridad, higiene, uñas cortas y respeto en tatami.',
    host: 'portal_familias',
    baseline: 'PARCIAL',
    evidence: 'FamiliesPortalModule aceptaba términos generales sin confirmación específica de normativa de seguridad marcial.',
    tier: 'family_minor_safeguarding',
    writeRoles: [...ALL_DOJO_READ],
    calc: 'controlled_sparring_pairing',
    minorConsent: true,
    extraFields: [
      { key: 'rulesVersionAccepted', label: 'Versión de reglamento aceptado', type: 'text', required: true, placeholder: 'Normativa Dojo v2026.1' },
    ],
  },

  // 15.9 Formación de instructores (081-090)
  {
    num: 81,
    cat: '15.9',
    title: 'Trayecto de asistente a instructor interno',
    desc: 'Plan formativo estructurado para promover asistentes (sempai) a instructores habilitados de la academia.',
    host: 'recursos_humanos',
    baseline: 'FALTANTE',
    evidence: 'Sin plan de carrera docente interno para formación de instructores marciales.',
    tier: 'instructor_technical_notes',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'pathwayStage', label: 'Etapa formativa', type: 'select', required: true, options: ['Aspirante / Sempai', 'Asistente Supervisado', 'Instructor Auxiliar', 'Instructor Certificado Interno'] },
      { key: 'requiredSupervisedHours', label: 'Horas totales meta', type: 'number', min: 10, max: 500, required: true },
    ],
  },
  {
    num: 82,
    cat: '15.9',
    title: 'Registro de horas de clase supervisada',
    desc: 'Acumulador de horas prácticas dictadas bajo observación directa de un maestro o coordinador titular.',
    host: 'recursos_humanos',
    baseline: 'FALTANTE',
    evidence: 'Sin contador acumulado de horas de práctica docente supervisada.',
    tier: 'instructor_technical_notes',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'loggedSupervisedHours', label: 'Horas acumuladas verificadas', type: 'number', min: 0, max: 1000, required: true },
      { key: 'requiredSupervisedHours', label: 'Horas mínimas requeridas', type: 'number', min: 10, max: 500, required: true },
    ],
  },
  {
    num: 83,
    cat: '15.9',
    title: 'Evaluación de conducción de clase',
    desc: 'Rúbrica pedagógica evaluando claridad demostrativa, corrección técnica, control de grupo y seguridad en tatami.',
    host: 'evaluaciones',
    baseline: 'FALTANTE',
    evidence: 'Sin evaluación de desempeño pedagógico para instructores en formación.',
    tier: 'instructor_technical_notes',
    protection: 'CONFIDENTIAL',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'pedagogicalRubricScore', label: 'Puntaje conducción (0-100)', type: 'number', min: 0, max: 100, required: true },
    ],
  },
  {
    num: 84,
    cat: '15.9',
    title: 'Mentoría de maestro principal',
    desc: 'Registro de sesiones de mentoría técnica, devolución didáctica y transmisión de criterio del maestro titular.',
    host: 'recursos_humanos',
    baseline: 'FALTANTE',
    evidence: 'Sin bitácora formal de mentoría maestro-instructor.',
    tier: 'instructor_technical_notes',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'mentorMasterName', label: 'Maestro mentor', type: 'text', required: true },
    ],
  },
  {
    num: 85,
    cat: '15.9',
    title: 'Portafolio de clases dictadas',
    desc: 'Archivo de clases planificadas y ejecutadas por el instructor con grupos cubiertos y aprendizajes clave.',
    host: 'recursos_humanos',
    baseline: 'FALTANTE',
    evidence: 'Sin portafolio histórico docente por instructor.',
    tier: 'instructor_technical_notes',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'classesTaughtTotal', label: 'Total clases dictadas en portafolio', type: 'number', min: 1, max: 5000 },
    ],
  },
  {
    num: 86,
    cat: '15.9',
    title: 'Curso de primeros auxilios para staff',
    desc: 'Acreditación obligatoria de RCP, uso de DEA y atención inicial de traumatismos de combate con vencimiento.',
    host: 'cursos',
    baseline: 'PARCIAL',
    evidence: 'HRModule y cursos administraban capacitaciones generales sin control de vencimiento de primeros auxilios en tatami.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    batch: true,
    extraFields: [
      { key: 'firstAidExpiryDate', label: 'Vencimiento curso RCP / Primeros Auxilios', type: 'date', required: true },
      { key: 'firstAidProvider', label: 'Entidad certificadora', type: 'text', required: true },
    ],
  },
  {
    num: 87,
    cat: '15.9',
    title: 'Capacitación en enseñanza infantil',
    desc: 'Módulo interno de pedagogía lúdica, límites seguros y protocolos de salvaguarda para clases con niños.',
    host: 'cursos',
    baseline: 'FALTANTE',
    evidence: 'Sin capacitación acreditada en enseñanza marcial infantil.',
    tier: 'instructor_technical_notes',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'childPedagogyCleared', label: 'Habilitación pedagógica infantil aprobada', type: 'boolean', required: true },
    ],
  },
  {
    num: 88,
    cat: '15.9',
    title: 'Actualización de reglamento deportivo',
    desc: 'Registro anual de seminario de actualización arbitral, puntuación y prohibiciones reglamentarias vigentes.',
    host: 'cursos',
    baseline: 'FALTANTE',
    evidence: 'Sin seguimiento anual de actualización de reglamentos federativos.',
    tier: 'instructor_technical_notes',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'rulesetUpdateYear', label: 'Edición reglamentaria cursada', type: 'text', placeholder: 'Reglamento WKF / IBJJF 2026' },
    ],
  },
  {
    num: 89,
    cat: '15.9',
    title: 'Registro de observación de clase por dirección técnica',
    desc: 'Acta confidencial de auditoría en vivo emitida por Dirección Técnica sobre seguridad y calidad de enseñanza.',
    host: 'recursos_humanos',
    baseline: 'FALTANTE',
    evidence: 'Sin registro estructurado de observación técnica de clases en vivo.',
    tier: 'martial_direction_private',
    protection: 'RESTRICTED',
    readRoles: STAFF_ONLY_READ,
    writeRoles: LEADERSHIP_WRITE,
    calc: 'dojo_ops_instructor_pathway',
    lockable: true,
    extraFields: [
      { key: 'observationOutcome', label: 'Resultado observación técnica', type: 'select', options: ['Conforme — Estándar Óptimo', 'Conforme con Recomendaciones', 'Requiere Acompañamiento de Mentor'] },
    ],
  },
  {
    num: 90,
    cat: '15.9',
    title: 'Validación anual de rol de instructor',
    desc: 'Renovación anual bloqueable verificando primeros auxilios vigentes, observación aprobada y habilitación de enseñanza.',
    host: 'recursos_humanos',
    baseline: 'FALTANTE',
    evidence: 'Sin acta anual consolidada para revalidar instructores marciales.',
    tier: 'martial_direction_private',
    protection: 'RESTRICTED',
    readRoles: STAFF_ONLY_READ,
    writeRoles: LEADERSHIP_WRITE,
    calc: 'dojo_ops_instructor_pathway',
    lockable: true,
    extraFields: [
      { key: 'annualValidationYear', label: 'Año de validación', type: 'text', required: true, placeholder: '2026' },
      { key: 'firstAidExpiryDate', label: 'Vigencia Primeros Auxilios', type: 'date', required: true },
    ],
  },

  // 15.10 Cultura y comunidad marcial (091-100)
  {
    num: 91,
    cat: '15.10',
    title: 'Registro de linaje y escuela de referencia',
    desc: 'Documentación institucional del linaje marcial, maestro fundador, federación afiliada y escuela madre.',
    host: 'noticias_internas',
    baseline: 'FALTANTE',
    evidence: 'Sin ficha institucional de linaje y afiliación marcial.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    lockable: true,
    extraFields: [
      { key: 'lineageRootSchool', label: 'Escuela / Linaje de referencia', type: 'text', required: true },
      { key: 'affiliationOrg', label: 'Federación o asociación', type: 'text' },
    ],
  },
  {
    num: 92,
    cat: '15.10',
    title: 'Biblioteca de historia de la disciplina',
    desc: 'Recursos culturales, origen histórico, principios filosóficos y glosario tradicional por disciplina.',
    host: 'noticias_internas',
    baseline: 'FALTANTE',
    evidence: 'Sin biblioteca histórica ni glosario de términos tradicionales marciales.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'historicalTopic', label: 'Eje temático o glosario', type: 'text', required: true },
    ],
  },
  {
    num: 93,
    cat: '15.10',
    title: 'Calendario de ceremonias y encuentros',
    desc: 'Agenda anual de entregas de cinturón, apertura de ciclo (Kagami Biraki), exhibiciones y encuentros comunitarios.',
    host: 'eventos',
    baseline: 'PARCIAL',
    evidence: 'EventsModule cubría eventos generales sin calendario de ceremonias marciales tradicionales.',
    tier: 'combat_participant_shared',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'ceremonyDate', label: 'Fecha de ceremonia', type: 'date', required: true },
      { key: 'ceremonyType', label: 'Tipo de ceremonia', type: 'select', options: ['Ceremonia de Graduación', 'Apertura de Ciclo / Kagami Biraki', 'Exhibición Anual del Dojo', 'Encuentro Inter-Academias'] },
    ],
  },
  {
    num: 94,
    cat: '15.10',
    title: 'Gestión de academias visitantes',
    desc: 'Acreditación de escuelas invitadas, instructores responsables, seguros y cupos para prácticas conjuntas.',
    host: 'eventos',
    baseline: 'FALTANTE',
    evidence: 'Sin registro de delegaciones y dojos visitantes en entrenamientos compartidos.',
    tier: 'dojo_facility_ops',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'visitingAcademyName', label: 'Academia visitante', type: 'text', required: true },
      { key: 'visitingCount', label: 'Cantidad de practicantes visitantes', type: 'number', min: 1, max: 150 },
    ],
  },
  {
    num: 95,
    cat: '15.10',
    title: 'Registro de intercambios técnicos',
    desc: 'Bitácora de entrenamientos inter-dojo, tópicos compartidos, reglas de cuidado mutuo y evaluación de la jornada.',
    host: 'eventos',
    baseline: 'FALTANTE',
    evidence: 'Sin historial de clínicas e intercambios técnicos entre academias.',
    tier: 'combat_participant_shared',
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'exchangeFocus', label: 'Temática técnica compartida', type: 'text', required: true },
    ],
  },
  {
    num: 96,
    cat: '15.10',
    title: 'Programa de becas de práctica',
    desc: 'Gestión transparente y reservada de becas totales o parciales por compromiso, inclusión o trayectoria.',
    host: 'portal_familias',
    baseline: 'PARCIAL',
    evidence: 'EnrollmentModule manejaba descuentos administrativos generales sin programa de becas marciales con seguimiento.',
    tier: 'martial_direction_private',
    protection: 'CONFIDENTIAL',
    readRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)'],
    writeRoles: LEADERSHIP_WRITE,
    calc: 'dojo_ops_instructor_pathway',
    minorConsent: true,
    extraFields: [
      { key: 'scholarshipPercentage', label: 'Cobertura de beca (%)', type: 'number', min: 10, max: 100, required: true },
      { key: 'scholarshipCriteria', label: 'Criterio de otorgamiento', type: 'select', options: ['Compromiso e Inclusión Social', 'Asistencia y Mérito Deportivo', 'Apoyo Familiar / Hermandad'] },
    ],
  },
  {
    num: 97,
    cat: '15.10',
    title: 'Reconocimientos por trayectoria de alumno',
    desc: 'Distinciones por años de constancia en el dojo, espíritu marcial, asistencia perfecta y compañerismo.',
    host: 'noticias_internas',
    baseline: 'FALTANTE',
    evidence: 'Sin registro de menciones ni distinciones por trayectoria marcial.',
    tier: 'combat_participant_shared',
    calc: 'grade_progression_attendance',
    extraFields: [
      { key: 'yearsInDojo', label: 'Años de trayectoria en academia', type: 'number', min: 1, max: 60 },
      { key: 'recognitionType', label: 'Mención otorgada', type: 'text', placeholder: 'Constancia y Espíritu Marcial 2026' },
    ],
  },
  {
    num: 98,
    cat: '15.10',
    title: 'Código de conducta por dojo',
    desc: 'Dojo Kun y reglas de respeto, puntualidad, uso limpio del uniforme y prohibición de uso indebido fuera del tatami.',
    host: 'noticias_internas',
    baseline: 'FALTANTE',
    evidence: 'Sin publicación oficial ni adhesión al código de conducta marcial por sede.',
    tier: 'combat_participant_shared',
    calc: 'dojo_ops_instructor_pathway',
    lockable: true,
    extraFields: [
      { key: 'codeVersion', label: 'Versión del Código de Conducta / Dojo Kun', type: 'text', required: true, placeholder: 'Dojo Kun v2026' },
    ],
  },
  {
    num: 99,
    cat: '15.10',
    title: 'Encuesta de pertenencia y clima grupal',
    desc: 'Medición periódica del respeto percibido, integración de nuevos alumnos y seguridad emocional en las clases.',
    host: 'encuestas',
    baseline: 'PARCIAL',
    evidence: 'OperationalModuleRenderer cubría encuestas simples sin indicadores específicos de clima y respeto en dojo.',
    tier: 'combat_participant_shared',
    writeRoles: ALL_DOJO_READ,
    calc: 'dojo_ops_instructor_pathway',
    extraFields: [
      { key: 'respectClimateScore', label: 'Clima de respeto percibido (1-5)', type: 'number', min: 1, max: 5, required: true },
      { key: 'safetyFeelingScore', label: 'Sensación de seguridad en clase (1-5)', type: 'number', min: 1, max: 5, required: true },
    ],
  },
  {
    num: 100,
    cat: '15.10',
    title: 'Archivo histórico de graduaciones y eventos',
    desc: 'Memoria anual inmovilizable de exámenes de cinturón, torneos, seminarios y reconocimientos de la academia.',
    host: 'reportes',
    baseline: 'FALTANTE',
    evidence: 'Sin archivo histórico consolidado y bloqueable de graduaciones y eventos marciales.',
    tier: 'martial_direction_private',
    protection: 'CONFIDENTIAL',
    readRoles: ALL_DOJO_READ,
    writeRoles: LEADERSHIP_WRITE,
    calc: 'grade_progression_attendance',
    lockable: true,
    extraFields: [
      { key: 'archiveSeasonYear', label: 'Año / Temporada archivada', type: 'text', required: true, placeholder: 'Temporada Marcial 2026' },
      { key: 'totalGraduatedInArchive', label: 'Graduaciones registradas en temporada', type: 'number', min: 0, max: 2000 },
    ],
  },
];

export const ATHLONIX_STAGE15_CAPABILITIES: Ax15CapabilityProfile[] = CAP_SPECS.map((spec) => {
  const code = `AX-15-${String(spec.num).padStart(3, '0')}`;
  const writeRoles =
    spec.writeRoles ??
    (spec.tier === 'combat_safety_clinical_guarded'
      ? HEALTH_SAFEGUARDING_WRITE
      : spec.tier === 'martial_direction_private'
      ? LEADERSHIP_WRITE
      : MASTER_INSTRUCTOR_WRITE);
  const allowedRoles =
    spec.readRoles ??
    (spec.tier === 'combat_safety_clinical_guarded'
      ? GUARDED_READ
      : spec.tier === 'martial_direction_private'
      ? STAFF_ONLY_READ
      : spec.tier === 'dojo_facility_ops'
      ? STAFF_ONLY_READ
      : ALL_DOJO_READ);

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
    requiresContactAuthorization: Boolean(spec.contactAuth),
    requiresClinicalRestrictionGuard: Boolean(spec.clinicalGuard),
    requiresSafeguardingGuard: Boolean(spec.safeguardingGuard),
    calculatorKind: spec.calc,
    fields: [...CORE_MARTIAL_FIELDS, ...(spec.extraFields ?? [])],
  };
});

export const ATHLONIX_STAGE15_CAPABILITY_BY_CODE: Record<string, Ax15CapabilityProfile> = Object.fromEntries(
  ATHLONIX_STAGE15_CAPABILITIES.map((c) => [c.code, c])
);

export function getStage15Capability(code: string): Ax15CapabilityProfile | undefined {
  return ATHLONIX_STAGE15_CAPABILITY_BY_CODE[code];
}

export function getStage15CapabilitiesByCategory(categoryId: Ax15CategoryId): Ax15CapabilityProfile[] {
  return ATHLONIX_STAGE15_CAPABILITIES.filter((c) => c.categoryId === categoryId);
}

export function getStage15AuditSummary() {
  const total = ATHLONIX_STAGE15_CAPABILITIES.length;
  const existente = ATHLONIX_STAGE15_CAPABILITIES.filter((c) => c.auditBaseline === 'EXISTENTE').length;
  const parcial = ATHLONIX_STAGE15_CAPABILITIES.filter((c) => c.auditBaseline === 'PARCIAL').length;
  const faltante = ATHLONIX_STAGE15_CAPABILITIES.filter((c) => c.auditBaseline === 'FALTANTE').length;
  return {
    total,
    existente,
    parcial,
    faltante,
    implementedNow: total,
  };
}
