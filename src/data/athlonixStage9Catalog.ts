import type { SportProRole } from '../types/sportpro.ts';

export type Ax09CategoryId =
  | '9.1'
  | '9.2'
  | '9.3'
  | '9.4'
  | '9.5'
  | '9.6'
  | '9.7'
  | '9.8'
  | '9.9'
  | '9.10';

export type Ax09AuditStatus = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type Stage9PrivacyTier =
  | 'trainer_client_shared'
  | 'trainer_private_library'
  | 'health_referral_restricted'
  | 'coach_development_private'
  | 'leadership_coaching_review'
  | 'member_self_report';

export type Stage9ProtectionLevel =
  | 'client_coaching_shared'
  | 'trainer_private_notes'
  | 'health_referral_guarded'
  | 'coach_dev_scoped'
  | 'leadership_review';

export type Stage9CalculatorKind =
  | 'program_builder'
  | 'session_compare'
  | 'alternative_exercise'
  | 'progression_1rm'
  | 'fatigue_adjustment'
  | 'package_balance'
  | 'coach_competency'
  | 'none';

export type Stage9FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'checkbox'
  | 'date'
  | 'time';

export interface Ax09FieldDef {
  key: string;
  label: string;
  type: Stage9FieldType;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  unit?: string;
}

export interface Ax09CapabilityProfile {
  number: number;
  code: string;
  categoryId: Ax09CategoryId;
  categoryTitle: string;
  title: string;
  description: string;
  auditBaseline: Ax09AuditStatus;
  auditEvidence: string;
  hostModuleId: string;
  hostTab: string;
  allowedRoles: SportProRole[];
  privacyTier: Stage9PrivacyTier;
  protectionLevel: Stage9ProtectionLevel;
  requiresLeadershipApproval?: boolean;
  requiresMinorConsentCheck?: boolean;
  requiresHealthReferralIfFlagged?: boolean;
  lockable: boolean;
  supportsBatch?: boolean;
  calculatorKind: Stage9CalculatorKind;
  workflowStates: string[];
  fields: Ax09FieldDef[];
}

export interface Ax09CategoryMeta {
  id: Ax09CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  hostModules: string[];
  accentHex: string;
}

export const STAGE9_NON_CLINICAL_BOUNDARY_NOTICE =
  'Módulo de Entrenamiento Personal, Programación Individual y Acompañamiento ATHLONIX. No emite diagnósticos médicos, tratamientos kinésicos, rehabilitación clínica ni dietas terapéuticas. Ante signos de alarma o restricciones declaradas, el sistema restringe cargas intensas y deriva al área de Salud autorizada.';

export const STAGE9_LOCAL_ANALYTICS_NOTICE =
  'Cálculo determinístico local de rutinas por objetivo, tonelaje, 1RM estimado (Epley), sustituciones por patrón de movimiento, adherencia y ajuste por fatiga dentro de la institución activa. Cero uso de APIs externas de IA paga.';

export const STAGE9_MOVEMENT_PATTERNS = [
  'Empuje Horizontal',
  'Empuje Vertical',
  'Tracción Horizontal',
  'Tracción Vertical',
  'Dominante de Rodilla',
  'Dominante de Cadera',
  'Core y Antirotación',
  'Acondicionamiento Cíclico',
  'Movilidad y Control Motor',
] as const;

export interface Stage9GymExerciseCatalogEntry {
  id: string;
  name: string;
  equipmentType: 'Máquina' | 'Peso Libre' | 'Bandas' | 'Peso Corporal';
  movementPattern: (typeof STAGE9_MOVEMENT_PATTERNS)[number];
  level: 'Principiante' | 'Intermedio' | 'Avanzado';
  homeFriendly: boolean;
  lowImpactSafe: boolean;
  setupCue: string;
  safetyWarning: string;
  regression: string;
  progression: string;
}

export const STAGE9_GYM_EXERCISES_CATALOG: Stage9GymExerciseCatalogEntry[] = [
  {
    id: 'ex9_sentadilla_goblet',
    name: 'Sentadilla Goblet con Mancuerna',
    equipmentType: 'Peso Libre',
    movementPattern: 'Dominante de Rodilla',
    level: 'Principiante',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Pies al ancho de hombros, mancuerna pegada al esternón, rodillas alineadas con puntas.',
    safetyWarning: 'Evitar colapso interno de rodillas o despegar talones del piso.',
    regression: 'Sentadilla al cajón con peso corporal',
    progression: 'Sentadilla Frontal con Barra o Búlgara',
  },
  {
    id: 'ex9_prensa_45',
    name: 'Prensa de Piernas 45° en Máquina',
    equipmentType: 'Máquina',
    movementPattern: 'Dominante de Rodilla',
    level: 'Principiante',
    homeFriendly: false,
    lowImpactSafe: true,
    setupCue: 'Respaldo firme, lumbar apoyada sin despegar sacro al bajar, pies medios en plataforma.',
    safetyWarning: 'No bloquear rodillas al extender; asegurar trabas laterales al finalizar.',
    regression: 'Extensión de rodilla guiada rango medio',
    progression: 'Prensa unilateral controlada (tempo 3-1-1)',
  },
  {
    id: 'ex9_estocada_asistida',
    name: 'Zancada Estática / Estocada en Casa',
    equipmentType: 'Peso Corporal',
    movementPattern: 'Dominante de Rodilla',
    level: 'Principiante',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Paso cómodo, tronco erguido, descenso vertical repartiendo peso 70/30.',
    safetyWarning: 'Apoyar mano en soporte estable si hay inestabilidad o adulto mayor.',
    regression: 'Subida a step bajo asistido (15 cm)',
    progression: 'Sentadilla Búlgara con mancuernas',
  },
  {
    id: 'ex9_peso_muerto_rumano_manc',
    name: 'Peso Muerto Rumano con Mancuernas',
    equipmentType: 'Peso Libre',
    movementPattern: 'Dominante de Cadera',
    level: 'Intermedio',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Bisagra de cadera hacia atrás manteniendo columna neutra y mancuernas cerca de muslos.',
    safetyWarning: 'Detener descenso antes de flexionar zona lumbar; activar escápulas.',
    regression: 'Bisagra de cadera con bastón o banda elástica',
    progression: 'Peso Muerto Rumano con Barra o Unilateral',
  },
  {
    id: 'ex9_puente_gluteo_banda',
    name: 'Puente de Glúteos con Banda',
    equipmentType: 'Bandas',
    movementPattern: 'Dominante de Cadera',
    level: 'Principiante',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Talones cerca de glúteos, banda sobre rodillas, extensión hasta alinear hombro-cadera-rodilla.',
    safetyWarning: 'No hiperextender zona lumbar arriba; mantener costillas abajo.',
    regression: 'Puente bipodal sin banda',
    progression: 'Hip Thrust con barra o puente unilateral',
  },
  {
    id: 'ex9_press_pecho_maquina',
    name: 'Press de Pecho Convergente en Máquina',
    equipmentType: 'Máquina',
    movementPattern: 'Empuje Horizontal',
    level: 'Principiante',
    homeFriendly: false,
    lowImpactSafe: true,
    setupCue: 'Asiento regulado con manijas a altura media del pecho y escápulas retraídas.',
    safetyWarning: 'Mantener muñecas neutras y codos levemente por debajo de línea de hombros.',
    regression: 'Flexiones inclinadas contra pared o banco alto',
    progression: 'Press de Banca con Mancuernas',
  },
  {
    id: 'ex9_flexiones_banda_inclinadas',
    name: 'Flexiones Inclinadas / Empuje con Banda',
    equipmentType: 'Peso Corporal',
    movementPattern: 'Empuje Horizontal',
    level: 'Principiante',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Cuerpo en bloque sólido desde talones a coronilla, codos a 45 grados.',
    safetyWarning: 'Si la cadera cae en arco lumbar, elevar la altura de apoyo de manos.',
    regression: 'Empuje de pared controlado',
    progression: 'Flexiones estándar en piso o con lastre/banda',
  },
  {
    id: 'ex9_remo_polea_baja',
    name: 'Remo Sentado en Polea Baja',
    equipmentType: 'Máquina',
    movementPattern: 'Tracción Horizontal',
    level: 'Principiante',
    homeFriendly: false,
    lowImpactSafe: true,
    setupCue: 'Pecho alto, hombros lejos de orejas, tracción hacia abdomen bajo juntando escápulas.',
    safetyWarning: 'Evitar balanceo lumbar para impulsar cargas excesivas.',
    regression: 'Remo con banda elástica sentado',
    progression: 'Remo con mancuerna a un brazo en banco',
  },
  {
    id: 'ex9_remo_banda_puerta',
    name: 'Remo Horizontal con Banda Elástica',
    equipmentType: 'Bandas',
    movementPattern: 'Tracción Horizontal',
    level: 'Principiante',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Anclaje firme a altura de esternón, tracción simétrica sosteniendo 1 segundo atrás.',
    safetyWarning: 'Revisar estado de la banda y anclaje antes de iniciar cada serie.',
    regression: 'Retracción escapular en posición erguida',
    progression: 'Remo invertido en suspensión / TRX',
  },
  {
    id: 'ex9_jalon_pecho',
    name: 'Jalón al Pecho en Polea Alta',
    equipmentType: 'Máquina',
    movementPattern: 'Tracción Vertical',
    level: 'Principiante',
    homeFriendly: false,
    lowImpactSafe: true,
    setupCue: 'Rodilleras firmes, agarre medio, descenso hacia parte alta del pecho.',
    safetyWarning: 'No llevar la barra tras nuca ni encoger trapecios al subir.',
    regression: 'Pull-down con banda elástica de rodillas',
    progression: 'Dominadas asistidas o con peso corporal',
  },
  {
    id: 'ex9_press_hombro_manc_sentado',
    name: 'Press Vertical Sentado con Mancuernas',
    equipmentType: 'Peso Libre',
    movementPattern: 'Empuje Vertical',
    level: 'Intermedio',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Respaldo a 80-85°, codos ligeramente por delante del plano escapular.',
    safetyWarning: 'Evitar hiperextender cuello o compensar arqueando zona lumbar.',
    regression: 'Press Landmine o empuje alternado con banda liviana',
    progression: 'Press Militar de pie con barra',
  },
  {
    id: 'ex9_pallof_banda',
    name: 'Press Pallof Antirotación con Banda / Polea',
    equipmentType: 'Bandas',
    movementPattern: 'Core y Antirotación',
    level: 'Principiante',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Extender brazos frente al esternón resistiendo la tracción lateral sin rotar tronco.',
    safetyWarning: 'Mantener respiración fluida y rodillas levemente flexionadas.',
    regression: 'Bicho muerto (Dead Bug) en colchoneta',
    progression: 'Press Pallof con paso lateral o carga progresiva',
  },
  {
    id: 'ex9_bici_remo_continuo',
    name: 'Ciclismo Estacionario / Remo Zona 2',
    equipmentType: 'Máquina',
    movementPattern: 'Acondicionamiento Cíclico',
    level: 'Principiante',
    homeFriendly: false,
    lowImpactSafe: true,
    setupCue: 'Altura de sillín a cresta ilíaca; ritmo constante conversacional (RPE 5-6).',
    safetyWarning: 'Detener ante mareo, opresión o disnea inusual y derivar a Salud.',
    regression: 'Pedaleo suave sin resistencia 10 min',
    progression: 'Intervalos aeróbicos 4x3 min RPE 7',
  },
  {
    id: 'ex9_movilidad_toracica_cadera',
    name: 'Circuito Movilidad Torácica y Cadera 90/90',
    equipmentType: 'Peso Corporal',
    movementPattern: 'Movilidad y Control Motor',
    level: 'Principiante',
    homeFriendly: true,
    lowImpactSafe: true,
    setupCue: 'Movimientos lentos y controlados sin rebote en rango cómodo libre de dolor.',
    safetyWarning: 'Respetar rango confortable; nunca forzar articulaciones con dolor agudo.',
    regression: 'Movilidad sentado en silla estable',
    progression: 'Flujo dinámico con control excéntrico',
  },
];

export interface Stage9ProgramTemplate {
  id: string;
  label: string;
  goal: string;
  level: 'Principiante' | 'Intermedio' | 'Avanzado';
  environment: 'Gimnasio Sala' | 'Casa / Poco Equipamiento' | 'Híbrido';
  recommendedWeeks: number;
  sessionsPerWeek: number;
  rpeRange: string;
  notes: string;
}

export const STAGE9_PROGRAM_TEMPLATES: Stage9ProgramTemplate[] = [
  {
    id: 'tpl9_fuerza_inicial',
    label: 'Adaptación Anatómica & Fuerza Inicial Sala',
    goal: 'Fuerza Base',
    level: 'Principiante',
    environment: 'Gimnasio Sala',
    recommendedWeeks: 6,
    sessionsPerWeek: 3,
    rpeRange: '6 - 7',
    notes: 'Prioriza máquinas guiadas estables, técnica limpia y progresión gradual semanal.',
  },
  {
    id: 'tpl9_hipertrofia_bloques',
    label: 'Hipertrofia Estructurada Torso / Pierna',
    goal: 'Hipertrofia',
    level: 'Intermedio',
    environment: 'Gimnasio Sala',
    recommendedWeeks: 8,
    sessionsPerWeek: 4,
    rpeRange: '7 - 8',
    notes: 'Combina ejercicios multiarticulares y accesorios con control de RIR 2-3.',
  },
  {
    id: 'tpl9_casa_bandas',
    label: 'Entrenamiento Funcional en Casa (Bandas + Corporal)',
    goal: 'Salud y Tono',
    level: 'Principiante',
    environment: 'Casa / Poco Equipamiento',
    recommendedWeeks: 6,
    sessionsPerWeek: 3,
    rpeRange: '6 - 7',
    notes: 'Requiere solo colchoneta, bandas elásticas y silla firme; 100% adaptable a espacios reducidos.',
  },
  {
    id: 'tpl9_hibrido_remoto',
    label: 'Plan Híbrido (2 Sala + 1 Casa Remoto)',
    goal: 'Adherencia y Composición',
    level: 'Intermedio',
    environment: 'Híbrido',
    recommendedWeeks: 8,
    sessionsPerWeek: 3,
    rpeRange: '6 - 8',
    notes: 'Integra cargas principales en gimnasio y bloque metabólico/movilidad a distancia.',
  },
  {
    id: 'tpl9_adulto_mayor_bajo_impacto',
    label: 'Adulto Mayor & Bajo Impacto Seguro',
    goal: 'Movilidad y Fuerza Funcional',
    level: 'Principiante',
    environment: 'Gimnasio Sala',
    recommendedWeeks: 8,
    sessionsPerWeek: 2,
    rpeRange: '5 - 6',
    notes: 'Enfocado en estabilidad, sentarse/levantarse, tracción postural y ausencia de impactos.',
  },
  {
    id: 'tpl9_retorno_sedentarismo',
    label: 'Vuelta al Movimiento Post-Sedentarismo',
    goal: 'Reacondicionamiento',
    level: 'Principiante',
    environment: 'Casa / Poco Equipamiento',
    recommendedWeeks: 4,
    sessionsPerWeek: 3,
    rpeRange: '4 - 6',
    notes: 'Inicio gradual sin sobrecarga inicial, pausas activas y construcción de hábito.',
  },
];

export interface Stage9SpecialGuide {
  id: string;
  population: string;
  focus: string;
  maxRecommendedRpe: number;
  contraindicatedPatterns: string[];
  recommendedCue: string;
  referralTrigger: string;
}

export const STAGE9_SPECIAL_POPULATIONS_GUIDES: Stage9SpecialGuide[] = [
  {
    id: 'sp_principiante',
    population: 'Principiante en Sala',
    focus: 'Aprendizaje motor, postura neutra y tolerancia articular progresiva',
    maxRecommendedRpe: 7,
    contraindicatedPatterns: ['Pliometría de alto impacto', 'Máximos 1RM reales'],
    recommendedCue: 'Mantener 2 a 3 repeticiones en reserva (RIR) durante las primeras 4 semanas.',
    referralTrigger: 'Dolor articular punzante repetido en el mismo gesto.',
  },
  {
    id: 'sp_adulto_mayor',
    population: 'Adulto Mayor',
    focus: 'Fuerza funcional, equilibrio asistido, densidad ósea y autonomía',
    maxRecommendedRpe: 6,
    contraindicatedPatterns: ['Saltos balísticos', 'Cambios bruscos de decúbito'],
    recommendedCue: 'Priorizar apoyos estables, control excéntrico y transiciones pausadas.',
    referralTrigger: 'Mareo, pérdida de equilibrio o antecedente médico sin apto vigente.',
  },
  {
    id: 'sp_movilidad_reducida',
    population: 'Movilidad Reducida / Rango Limitado',
    focus: 'Adaptación de amplitudes útiles, isometrías y apoyos seguros',
    maxRecommendedRpe: 6,
    contraindicatedPatterns: ['Rango forzado con carga axial elevada'],
    recommendedCue: 'Ajustar recorridos con topes mecánicos y variantes unilaterales sentadas.',
    referralTrigger: 'Limitación aguda o inflamación articular -> derivar a Kinesiología.',
  },
  {
    id: 'sp_sedentarismo',
    population: 'Inicio tras Sedentarismo / Pausa Activa',
    focus: 'Adherencia, baja percepción de amenaza y micro-dosis de movimiento',
    maxRecommendedRpe: 5,
    contraindicatedPatterns: ['Circuitos extenuantes iniciales', 'Alto volumen excéntrico'],
    recommendedCue: 'Terminar la sesión sintiendo más energía que al inicio (RPE 4-5).',
    referralTrigger: 'Fatiga extrema persistente o dolor torácico -> pausa y evaluación médica.',
  },
];

export const STAGE9_EDU_PILLARS = [
  {
    id: 'edu_tecnica',
    title: 'Técnica Antes que Carga',
    summary: 'Control del tempo, respiración y rango completo sin compensaciones.',
    actionableTip: 'Filmar una serie lateral cada 2 semanas para validar alineación.',
  },
  {
    id: 'edu_descanso',
    title: 'Descanso y Recuperación No Clínica',
    summary: 'El músculo y el sistema nervioso se adaptan entre sesiones con sueño regular.',
    actionableTip: 'Apuntar a 7–8 horas de descanso nocturno y respetar días de baja intensidad.',
  },
  {
    id: 'edu_neat',
    title: 'Movimiento Diario (NEAT y Pausas Activas)',
    summary: 'Caminar 6.000–8.000 pasos y cortar bloques sedentarios cada 60 minutos.',
    actionableTip: 'Sumar bloques de 5 minutos de movilidad suave en jornadas de oficina.',
  },
  {
    id: 'edu_maquinas',
    title: 'Uso Seguro de Máquinas y Peso Libre',
    summary: 'Regular pines, respaldos, trabas y collares antes de iniciar la serie.',
    actionableTip: 'Dejar discos y mancuernas ordenados y consultar al profesor ante dudas.',
  },
  {
    id: 'edu_expectativas',
    title: 'Expectativas Realistas por Etapa',
    summary: 'Semanas 1–4 mejoras neurales y coordinación; semanas 5–12 cambios estructurales sostenibles.',
    actionableTip: 'Evaluar progreso por consistencia, técnica y marcas funcionales, sin metas extremas.',
  },
] as const;

export const ATHLONIX_STAGE9_CATEGORIES: Ax09CategoryMeta[] = [
  {
    id: '9.1',
    title: '9.1 Alta y evaluación del cliente',
    shortTitle: 'Alta & Evaluación',
    description:
      'Entrevista inicial de objetivos, experiencia previa, disponibilidad semanal, preferencias, restricciones declaradas, postura/movilidad base no diagnóstica, consentimiento y resumen de perfil.',
    hostModules: ['gimnasio', 'evaluaciones', 'portal_deportista'],
    accentHex: '#3B7DDD',
  },
  {
    id: '9.2',
    title: '9.2 Programas personalizados',
    shortTitle: 'Programas PT',
    description:
      'Creador de rutinas por objetivo, plantillas por nivel y casa/poco equipo, división semanal, cargas iniciales, progresión en bloques, reglas de ajuste, duplicación y versión digital/imprimible.',
    hostModules: ['gimnasio', 'planificaciones', 'entrenamientos'],
    accentHex: '#2E8B6D',
  },
  {
    id: '9.3',
    title: '9.3 Registro de sesión individual',
    shortTitle: 'Sesión 1-a-1',
    description:
      'Ejecución de sesión PT con fecha/duración, series/reps/cargas reales, RPE, notas técnicas, omitidos/reemplazados, descansos, sensaciones, historial cronológico y comparativa plan vs real.',
    hostModules: ['entrenamientos', 'gimnasio', 'portal_deportista'],
    accentHex: '#C68A32',
  },
  {
    id: '9.4',
    title: '9.4 Biblioteca de ejercicios para sala',
    shortTitle: 'Biblioteca Sala',
    description:
      'Fichas de máquinas, peso libre/bandas/corporal, demostraciones cortas, advertencias de seguridad, regresiones/progresiones, filtros por patrón/espacio, alternativas ante máquina ocupada, colecciones y circuitos.',
    hostModules: ['ejercicios', 'smart_gym', 'gimnasio'],
    accentHex: '#735EC2',
  },
  {
    id: '9.5',
    title: '9.5 Progresión y resultados',
    shortTitle: 'Progresión & PRs',
    description:
      'Marcas personales de fuerza/resistencia, medidas básicas no clínicas, comparativa por ciclos, adherencia semanal, hitos, reevaluaciones programadas, evolución visual, informe claro y alertas de estancamiento.',
    hostModules: ['laboratorio_progresion', 'evaluaciones', 'portal_deportista'],
    accentHex: '#B54B74',
  },
  {
    id: '9.6',
    title: '9.6 Atención y agenda del profesional',
    shortTitle: 'Agenda Entrenador',
    description:
      'Agenda personal del entrenador, bloqueo de franjas disponibles, confirmación, reprogramación con motivo, lista de espera, recordatorios, consultas de sala abierta, cartera de clientes y paquetes de sesiones.',
    hostModules: ['turnos', 'gimnasio'],
    accentHex: '#2B8499',
  },
  {
    id: '9.7',
    title: '9.7 Entrenamiento remoto',
    shortTitle: 'Entreno Remoto',
    description:
      'Envío semanal de planes remotos, checklist desde portal del cliente, carga controlada de videos de técnica, devolución del entrenador, mensajería de rutina, check-in semanal, hábitos, híbridos y alertas de inactividad.',
    hostModules: ['portal_deportista', 'entrenamientos', 'gimnasio'],
    accentHex: '#6E5DC6',
  },
  {
    id: '9.8',
    title: '9.8 Clientes con necesidades específicas',
    shortTitle: 'Poblaciones Específicas',
    description:
      'Principiantes, adulto mayor de bajo impacto, movilidad reducida, pausa activa tras sedentarismo, inicio gradual, alertas físicas con bloqueo/derivación, ajuste por fatiga, sustituciones seguras y derivación a Salud.',
    hostModules: ['gimnasio', 'recuperacion_wellness', 'kinesiologia_rtp'],
    accentHex: '#C96846',
  },
  {
    id: '9.9',
    title: '9.9 Educación y acompañamiento',
    shortTitle: 'Educación Cliente',
    description:
      'Guías prácticas de técnica, descanso no clínico, movimiento diario NEAT, uso seguro de máquinas, material breve, encuestas de satisfacción, FAQ, refuerzo por constancia, preparación 1ª sesión y expectativas realistas.',
    hostModules: ['portal_deportista', 'cursos', 'gimnasio'],
    accentHex: '#2E8B6D',
  },
  {
    id: '9.10',
    title: '9.10 Desarrollo profesional del entrenador',
    shortTitle: 'Desarrollo PT',
    description:
      'Autoevaluación mensual, observaciones entre colegas, historial de certificaciones y cursos, alertas de vencimiento, satisfacción recibida, metas de mejora, buenas prácticas, plan de formación, competencias y reporte a dirección.',
    hostModules: ['recursos_humanos', 'reportes', 'gimnasio'],
    accentHex: '#C83246',
  },
];

const PT_STAFF_ROLES: SportProRole[] = [
  'Profesor',
  'Entrenador',
  'Preparador Físico',
  'Director Técnico (DT)',
  'Dueño de Gimnasio',
  'Administrador',
  'Presidente',
  'Superadmin',
];

const LEADERSHIP_ROLES: SportProRole[] = [
  'Dueño de Gimnasio',
  'Administrador',
  'Presidente',
  'Superadmin',
];

const CLIENT_PLUS_PT_ROLES: SportProRole[] = [
  ...PT_STAFF_ROLES,
  'Cliente',
  'Atleta/Deportista',
  'Alumno',
];

const HEALTH_PLUS_PT_ROLES: SportProRole[] = [
  ...PT_STAFF_ROLES,
  'Fisioterapeuta',
  'Nutricionista',
];

function cap(
  number: number,
  categoryId: Ax09CategoryId,
  title: string,
  description: string,
  auditBaseline: Ax09AuditStatus,
  auditEvidence: string,
  hostModuleId: string,
  hostTab: string,
  privacyTier: Stage9PrivacyTier,
  protectionLevel: Stage9ProtectionLevel,
  allowedRoles: SportProRole[],
  workflowStates: string[],
  fields: Ax09FieldDef[],
  opts?: {
    lockable?: boolean;
    supportsBatch?: boolean;
    requiresLeadershipApproval?: boolean;
    requiresMinorConsentCheck?: boolean;
    requiresHealthReferralIfFlagged?: boolean;
    calculatorKind?: Stage9CalculatorKind;
  }
): Ax09CapabilityProfile {
  const catMeta = ATHLONIX_STAGE9_CATEGORIES.find((c) => c.id === categoryId)!;
  return {
    number,
    code: `AX-09-${String(number).padStart(3, '0')}`,
    categoryId,
    categoryTitle: catMeta.title,
    title,
    description,
    auditBaseline,
    auditEvidence,
    hostModuleId,
    hostTab,
    allowedRoles,
    privacyTier,
    protectionLevel,
    requiresLeadershipApproval: opts?.requiresLeadershipApproval,
    requiresMinorConsentCheck: opts?.requiresMinorConsentCheck,
    requiresHealthReferralIfFlagged: opts?.requiresHealthReferralIfFlagged,
    lockable: opts?.lockable ?? true,
    supportsBatch: opts?.supportsBatch ?? false,
    calculatorKind: opts?.calculatorKind ?? 'none',
    workflowStates,
    fields,
  };
}

export const ATHLONIX_STAGE9_CAPABILITIES: Ax09CapabilityProfile[] = [
  // =========================================================================
  // 9.1 Alta y evaluación del cliente (001–010)
  // =========================================================================
  cap(
    1,
    '9.1',
    'Entrevista inicial de objetivos de entrenamiento',
    'Relevamiento estructurado del objetivo principal, prioridades funcionales y horizonte temporal del cliente.',
    'FALTANTE',
    'GimnasioMembersTab solo registra campo simple goal; sin entrevista estructurada ni horizonte.',
    'gimnasio',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Entrevista Iniciada', 'Objetivos Acordados', 'Cerrado'],
    [
      { key: 'primaryGoal', label: 'Objetivo principal', type: 'select', options: ['Fuerza Base', 'Hipertrofia', 'Salud y Tono', 'Movilidad y Funcionalidad', 'Resistencia Cardiovascular', 'Retorno Gradual'], required: true },
      { key: 'secondaryGoal', label: 'Objetivo secundario', type: 'text', placeholder: 'Ej. Mejorar postura laboral / subir escaleras sin fatiga' },
      { key: 'horizonWeeks', label: 'Horizonte inicial (semanas)', type: 'number', unit: 'sem', required: true },
      { key: 'motivationNotes', label: 'Motivo y contexto personal', type: 'textarea', placeholder: 'Declaración libre no clínica del cliente' },
    ],
    { supportsBatch: true }
  ),
  cap(
    2,
    '9.1',
    'Registro de experiencia previa con ejercicio',
    'Historial declarativo de entrenamiento previo, dominio técnico de pesas/máquinas y pausas recientes.',
    'FALTANTE',
    'No existe ficha dedicada de experiencia previa de fitness en socios de gimnasio.',
    'gimnasio',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Registrado', 'Validado'],
    [
      { key: 'experienceLevel', label: 'Nivel declarado', type: 'select', options: ['Principiante', 'Intermedio', 'Avanzado'], required: true },
      { key: 'yearsActive', label: 'Años/meses previos', type: 'text', placeholder: 'Ej. 6 meses hace 1 año' },
      { key: 'knownModalities', label: 'Modalidades conocidas', type: 'text', placeholder: 'Máquinas, mancuernas, caminata, natación' },
      { key: 'technicalConfidence', label: 'Confianza técnica (1-5)', type: 'number', unit: '/5' },
    ]
  ),
  cap(
    3,
    '9.1',
    'Cuestionario de disponibilidad semanal',
    'Días disponibles, franja horaria, duración posible por sesión y lugar habitual (sala, casa o híbrido).',
    'FALTANTE',
    'BookingsModule reserva turnos puntuales, sin encuesta base de disponibilidad semanal del cliente.',
    'gimnasio',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Completado', 'Actualizado'],
    [
      { key: 'daysPerWeek', label: 'Días disponibles por semana', type: 'number', unit: 'días', required: true },
      { key: 'minutesPerSession', label: 'Minutos disponibles por sesión', type: 'number', unit: 'min', required: true },
      { key: 'preferredWindow', label: 'Franja horaria preferida', type: 'select', options: ['Mañana (07-11)', 'Mediodía (11-15)', 'Tarde (15-18)', 'Noche (18-22)'] },
      { key: 'environment', label: 'Lugar principal', type: 'select', options: ['Gimnasio Sala', 'Casa / Poco Equipamiento', 'Híbrido'] },
    ]
  ),
  cap(
    4,
    '9.1',
    'Ficha de preferencias de entrenamiento',
    'Preferencias por tipo de equipamiento, formato (individual, circuito, máquinas, aire libre) y música/ritmo.',
    'FALTANTE',
    'Sin registro estructurado de gustos y rechazos de entrenamiento individual.',
    'gimnasio',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Registrado', 'Aplicado al Plan'],
    [
      { key: 'preferredEquipment', label: 'Equipamiento preferido', type: 'select', options: ['Máquinas Guiadas', 'Peso Libre', 'Bandas y Corporal', 'Mixto'] },
      { key: 'sessionStyle', label: 'Estilo de sesión preferido', type: 'select', options: ['Fuerza pausada', 'Circuitos dinámicos', 'Cardio + Tono', 'Movilidad y Core'] },
      { key: 'dislikedMovements', label: 'Ejercicios que prefiere evitar o adaptar', type: 'text', placeholder: 'Ej. Impacto alto o burpees' },
    ]
  ),
  cap(
    5,
    '9.1',
    'Registro de restricciones declaradas por el cliente',
    'Molestias o limitaciones funcionales declaradas por el cliente con aviso no clínico y derivación automática a Salud si corresponde.',
    'PARCIAL',
    'SportsScienceModules y Stage4 registran restricciones operativas de plantel, pero falta ficha declarativa PT con derivación.',
    'gimnasio',
    'pt_ax09',
    'health_referral_restricted',
    'health_referral_guarded',
    HEALTH_PLUS_PT_ROLES,
    ['Declarado', 'Carga Adaptada', 'Derivado a Salud'],
    [
      { key: 'declaredLimit', label: 'Restricción funcional declarada (no diagnóstica)', type: 'textarea', required: true, placeholder: 'Ej. Molestia en hombro derecho al elevar sobre cabeza' },
      { key: 'avoidedPatterns', label: 'Patrones a evitar preventivamente', type: 'text', placeholder: 'Ej. Empuje vertical pesado' },
      { key: 'hasRedFlag', label: '¿Presenta señal de alarma física o dolor agudo?', type: 'checkbox' },
      { key: 'referralTarget', label: 'Derivación sugerida (si aplica)', type: 'select', options: ['No requiere por ahora', 'Kinesiología', 'Médico Deportólogo', 'Nutrición'] },
    ],
    { requiresHealthReferralIfFlagged: true }
  ),
  cap(
    6,
    '9.1',
    'Objetivos acordados con fecha de revisión',
    'Acuerdo explícito entre entrenador y cliente sobre metas realistas medibles y fecha pactada de reevaluación.',
    'PARCIAL',
    'GimnasioMembersTab solo guarda texto de meta sin fecha de revisión ni estado de acuerdo.',
    'gimnasio',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Acordado', 'En Seguimiento', 'Revisado'],
    [
      { key: 'agreedTargetMetric', label: 'Meta funcional acordada', type: 'text', required: true, placeholder: 'Ej. 3 sesiones/semana + 10 flexiones limpias' },
      { key: 'reviewDateISO', label: 'Fecha pactada de revisión', type: 'date', required: true },
      { key: 'adherenceTargetPct', label: 'Meta de adherencia semanal (%)', type: 'number', unit: '%' },
      { key: 'clientAgreed', label: 'Acuerdo confirmado con el cliente', type: 'checkbox' },
    ]
  ),
  cap(
    7,
    '9.1',
    'Evaluación inicial de postura básica no diagnóstica',
    'Observación descriptiva de alineación básica para adaptar ejercicios de sala sin emitir diagnósticos médicos.',
    'FALTANTE',
    'No existe observación postural descriptiva no diagnóstica en evaluación de clientes PT.',
    'evaluaciones',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Registrado', 'Aplicado'],
    [
      { key: 'postureObservation', label: 'Observación postural operativa (no diagnóstica)', type: 'textarea', required: true, placeholder: 'Ej. Hombros levemente adelantados por trabajo de oficina' },
      { key: 'recommendedFocus', label: 'Foco preventivo en rutina', type: 'text', placeholder: 'Priorizar tracción horizontal y movilidad torácica' },
      { key: 'nonDiagnosticAck', label: 'Confirmo alcance no diagnóstico (educativo/operativo)', type: 'checkbox' },
    ]
  ),
  cap(
    8,
    '9.1',
    'Evaluación inicial de movilidad funcional y fuerza base',
    'Batería básica de ingreso (sentadilla asistida, bisagra, estabilidad de tronco y movilidad) con escala operativa.',
    'PARCIAL',
    'evaluaciones y Stage4/Stage5 tienen tests competitivos, falta batería simple de ingreso fitness.',
    'evaluaciones',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Evaluado', 'Cerrado'],
    [
      { key: 'squatScore', label: 'Sentadilla base (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'hingeScore', label: 'Bisagra cadera (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'shoulderMobility', label: 'Movilidad hombros/tórax (1-5)', type: 'number', unit: '/5' },
      { key: 'plankHoldSec', label: 'Estabilidad core (seg)', type: 'number', unit: 's' },
    ]
  ),
  cap(
    9,
    '9.1',
    'Consentimiento informado de entrenamiento',
    'Consentimiento digital de participación en entrenamiento personal; obligatorio tutor verificado si el cliente es menor.',
    'PARCIAL',
    'AthletePortalModule tiene firma general y FamiliesPortal tiene autorizaciones; falta consentimiento específico PT.',
    'portal_deportista',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Pendiente Firma', 'Consentimiento Vigente', 'Cerrado'],
    [
      { key: 'consentVersion', label: 'Versión del consentimiento', type: 'text', required: true, placeholder: 'PT-CONSENT-2026' },
      { key: 'medicalClearanceDeclared', label: 'Apto físico declarado vigente', type: 'checkbox' },
      { key: 'signerName', label: 'Firmante (Cliente o Tutor Legal)', type: 'text', required: true },
      { key: 'signedDateISO', label: 'Fecha de firma', type: 'date', required: true },
    ],
    { requiresMinorConsentCheck: true }
  ),
  cap(
    10,
    '9.1',
    'Resumen inicial de perfil del cliente',
    'Consolidado de entrevista, nivel, disponibilidad, preferencias, restricciones y evaluación base para arrancar el programa.',
    'FALTANTE',
    'Sin ficha consolidada de perfil inicial PT vinculada al socio.',
    'gimnasio',
    'pt_ax09',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Borrador', 'Perfil Aprobado', 'Cerrado'],
    [
      { key: 'profileTier', label: 'Perfil resultante', type: 'select', options: ['Adaptación Inicial', 'Fuerza Intermedia', 'Avanzado Autónomo', 'Bajo Impacto / Específico'], required: true },
      { key: 'startingFrequency', label: 'Frecuencia inicial recomendada', type: 'number', unit: 'días/sem' },
      { key: 'executiveSummary', label: 'Síntesis operativa para entrenador y cliente', type: 'textarea', required: true },
    ]
  ),

  // =========================================================================
  // 9.2 Programas personalizados (011–020)
  // =========================================================================
  cap(
    11,
    '9.2',
    'Creador de rutina personalizada por objetivos',
    'Constructor determinístico de rutina PT (objetivo, ejercicios, series, reps, carga y RIR) sin uso de IA paga.',
    'PARCIAL',
    'GimnasioMembersTab edita líneas en texto plano; falta constructor estructurado conectable al socio.',
    'gimnasio',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Borrador', 'Asignado al Cliente', 'Cerrado'],
    [
      { key: 'goal', label: 'Objetivo del programa', type: 'select', options: ['Fuerza Base', 'Hipertrofia', 'Salud y Tono', 'Movilidad y Fuerza Funcional', 'Reacondicionamiento'], required: true },
      { key: 'level', label: 'Nivel', type: 'select', options: ['Principiante', 'Intermedio', 'Avanzado'], required: true },
      { key: 'environment', label: 'Entorno', type: 'select', options: ['Gimnasio Sala', 'Casa / Poco Equipamiento', 'Híbrido'] },
      { key: 'daysPerWeek', label: 'Sesiones/semana', type: 'number', unit: 'días', required: true },
      { key: 'durationWeeks', label: 'Duración (semanas)', type: 'number', unit: 'sem', required: true },
      { key: 'programTitle', label: 'Nombre de la rutina', type: 'text', required: true },
    ],
    { calculatorKind: 'program_builder', supportsBatch: true }
  ),
  cap(
    12,
    '9.2',
    'Plantillas por nivel principiante, intermedio y avanzado',
    'Catálogo base de estructuras progresivas listas para adaptar según nivel del cliente.',
    'PARCIAL',
    'planningUtils tiene plantillas de equipos deportivos; faltan plantillas individuales por nivel fitness.',
    'planificaciones',
    'rutinas_biblioteca',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Plantilla Activa', 'Archivada'],
    [
      { key: 'templateLevel', label: 'Nivel objetivo', type: 'select', options: ['Principiante', 'Intermedio', 'Avanzado'], required: true },
      { key: 'splitType', label: 'Distribución base', type: 'select', options: ['Full Body', 'Torso / Pierna', 'Empuje / Tracción / Pierna'] },
      { key: 'targetRpeRange', label: 'Rango RPE sugerido', type: 'text', placeholder: '6 - 7' },
    ]
  ),
  cap(
    13,
    '9.2',
    'Plantillas para entrenamiento en casa o con poco equipamiento',
    'Programas estructurados con peso corporal, bandas elásticas y espacio mínimo sin depender de máquinas.',
    'FALTANTE',
    'Las plantillas vigentes asumen sala de gimnasio o cancha; no existe filtro/plantilla hogar.',
    'planificaciones',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Disponible', 'Asignado'],
    [
      { key: 'homeKit', label: 'Equipamiento en casa', type: 'select', options: ['Solo Peso Corporal', 'Bandas Elásticas + Colchoneta', 'Mancuernas Ajustables'], required: true },
      { key: 'spaceM2', label: 'Espacio aproximado (m²)', type: 'number', unit: 'm²' },
      { key: 'noiseConstraint', label: 'Sin saltos / bajo ruido en departamento', type: 'checkbox' },
    ],
    { calculatorKind: 'program_builder' }
  ),
  cap(
    14,
    '9.2',
    'División semanal de sesiones por disponibilidad',
    'Distribución automática de sesiones (2 a 5 días) evitando solapar grupos musculares fatigados.',
    'FALTANTE',
    'No existe distribuidor determinístico de días de entrenamiento según disponibilidad del cliente.',
    'planificaciones',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Configurado', 'Activo'],
    [
      { key: 'selectedDays', label: 'Días elegidos', type: 'text', required: true, placeholder: 'Lun, Mié, Vie' },
      { key: 'splitStrategy', label: 'Criterio de división', type: 'select', options: ['Full Body 2-3 días', 'Torso/Pierna 4 días', 'Mixto Fuerza+Movilidad 3 días'] },
      { key: 'minRecoveryHours', label: 'Descanso mínimo mismo patrón (hs)', type: 'number', unit: 'hs' },
    ]
  ),
  cap(
    15,
    '9.2',
    'Asignación de cargas iniciales por ejercicio',
    'Cálculo y asignación conservadora de cargas de partida basadas en RIR objetivo y evaluación base.',
    'PARCIAL',
    'trainingLabUtils define objetivos globales; falta asignación de carga inicial por ejercicio PT.',
    'entrenamientos',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Calculado', 'Ajustado en Sala'],
    [
      { key: 'exerciseName', label: 'Ejercicio principal', type: 'text', required: true },
      { key: 'startingLoadKg', label: 'Carga inicial sugerida (kg)', type: 'number', unit: 'kg', required: true },
      { key: 'targetRir', label: 'Repeticiones en reserva (RIR)', type: 'number', unit: 'RIR' },
    ]
  ),
  cap(
    16,
    '9.2',
    'Progresión programada de volumen o dificultad',
    'Reglas determinísticas de incremento semanal de series, repeticiones, carga o variante técnica.',
    'PARCIAL',
    'Stage4 tiene sobrecarga colectiva; falta progresión individual por bloque de cliente PT.',
    'planificaciones',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Programado', 'En Curso'],
    [
      { key: 'progressionMethod', label: 'Método de progresión', type: 'select', options: ['Doble Progresión (Reps -> Carga)', 'Incremento Lineal Suave', 'Progresión por Variante Técnica'], required: true },
      { key: 'weeklyIncrementPct', label: 'Incremento máximo semanal (%)', type: 'number', unit: '%' },
      { key: 'deloadWeekNumber', label: 'Semana de descarga', type: 'number', unit: 'sem' },
    ]
  ),
  cap(
    17,
    '9.2',
    'Planificación de bloques de varias semanas',
    'Organización de mesociclos personales (adaptación, base, desarrollo y descarga) de 4 a 12 semanas.',
    'PARCIAL',
    'PlanificacionesModule maneja mesociclos de categorías de club; falta mesociclo individual de cliente.',
    'planificaciones',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Planificado', 'En Ejecución', 'Cerrado'],
    [
      { key: 'blockName', label: 'Nombre del bloque', type: 'text', required: true, placeholder: 'Bloque 1 · Adaptación y Fuerza Base' },
      { key: 'weeksCount', label: 'Duración (semanas)', type: 'number', unit: 'sem', required: true },
      { key: 'focusPhase', label: 'Fase', type: 'select', options: ['Adaptación', 'Base Técnica', 'Hipertrofia / Fuerza', 'Descarga / Mantenimiento'] },
    ]
  ),
  cap(
    18,
    '9.2',
    'Reglas de ajuste según evolución semanal',
    'Criterios claros para subir carga, mantener volumen o aplicar descarga según cumplimiento y RPE real.',
    'FALTANTE',
    'No existen reglas parametrizadas de ajuste automático/determinístico semanal en PT.',
    'planificaciones',
    'rutinas_biblioteca',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Regla Activa', 'Revisada'],
    [
      { key: 'triggerCondition', label: 'Condición evaluada', type: 'select', options: ['Cumple todas las reps con RPE <= 7', 'Adherencia < 60%', 'RPE >= 9 sostenido 2 sesiones'], required: true },
      { key: 'resultingAdjustment', label: 'Ajuste determinístico', type: 'text', required: true, placeholder: 'Ej. +2.5 kg próximo microciclo / -20% volumen si RPE >= 9' },
    ]
  ),
  cap(
    19,
    '9.2',
    'Duplicación y adaptación de programas',
    'Clonado de un programa existente a otro cliente manteniendo estructura y ajustando cargas/restricciones.',
    'PARCIAL',
    'PlanificacionesModule clona planes de plantel; falta duplicación y adaptación rápida para clientes PT.',
    'planificaciones',
    'rutinas_biblioteca',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Duplicado', 'Adaptado al Cliente'],
    [
      { key: 'sourceProgramTitle', label: 'Programa origen', type: 'text', required: true },
      { key: 'targetClientName', label: 'Cliente destino', type: 'text', required: true },
      { key: 'loadScaleFactorPct', label: 'Escala de carga respecto al origen (%)', type: 'number', unit: '%' },
    ]
  ),
  cap(
    20,
    '9.2',
    'Versión imprimible o digital para el cliente',
    'Exportación en formato limpio legible para el cliente (PDF/CSV minimizado y vista directa en Gimnasio/Portal).',
    'PARCIAL',
    'GimnasioMembersTab imprime rutina en texto básico; falta versión PT estructurada con series/reps/RPE.',
    'gimnasio',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Publicado en Portal', 'Impreso / Entregado'],
    [
      { key: 'deliveryChannel', label: 'Canal de entrega', type: 'select', options: ['Portal Cliente + PDF', 'Impreso en Sala', 'Modo Remoto Digital'], required: true },
      { key: 'includeTechnicalCues', label: 'Incluir indicaciones técnicas breves', type: 'checkbox' },
    ]
  ),

  // =========================================================================
  // 9.3 Registro de sesión individual (021–030)
  // =========================================================================
  cap(
    21,
    '9.3',
    'Registro de sesión ejecutada con fecha y duración',
    'Bitácora de sesión personal realizada con fecha, hora, sede/entorno y duración real en minutos.',
    'PARCIAL',
    'TrainingsModule registra sesiones colectivas y AthletePortal marca bloques; falta bitácora 1-a-1 PT.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['En Curso', 'Completada', 'Cerrada'],
    [
      { key: 'sessionDateISO', label: 'Fecha de sesión', type: 'date', required: true },
      { key: 'actualDurationMin', label: 'Duración real (min)', type: 'number', unit: 'min', required: true },
      { key: 'modality', label: 'Modalidad', type: 'select', options: ['Presencial 1-a-1', 'Sala Supervisada', 'Remota / Casa'] },
    ],
    { supportsBatch: true }
  ),
  cap(
    22,
    '9.3',
    'Registro de series, repeticiones y cargas reales',
    'Captura detallada de series ejecutadas, repeticiones y kilogramos para cálculo exacto de tonelaje.',
    'PARCIAL',
    'TrainingLabWorkspace registra cumplimiento de plantel; falta registro por serie/carga individual PT.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Registrado', 'Validado'],
    [
      { key: 'exerciseName', label: 'Ejercicio', type: 'text', required: true },
      { key: 'plannedSets', label: 'Series planificadas', type: 'number', required: true },
      { key: 'completedSets', label: 'Series completadas', type: 'number', required: true },
      { key: 'completedReps', label: 'Reps promedio por serie', type: 'number', required: true },
      { key: 'actualLoadKg', label: 'Carga real (kg)', type: 'number', unit: 'kg', required: true },
    ],
    { calculatorKind: 'session_compare' }
  ),
  cap(
    23,
    '9.3',
    'Registro de esfuerzo percibido de la sesión',
    'Captura de RPE subjetivo (1-10) al finalizar la sesión y cálculo automático de carga interna UA.',
    'PARCIAL',
    'AthletePortalModule y Stage4 guardan RPE general; falta enlace con volumen/tonelaje PT.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Registrado', 'Evaluado'],
    [
      { key: 'sessionRpe', label: 'Esfuerzo percibido RPE (1-10)', type: 'number', unit: '/10', required: true },
      { key: 'actualDurationMin', label: 'Duración (min)', type: 'number', unit: 'min', required: true },
      { key: 'expectedRpe', label: 'RPE objetivo (1-10)', type: 'number', unit: '/10' },
    ],
    { calculatorKind: 'session_compare' }
  ),
  cap(
    24,
    '9.3',
    'Notas técnicas sobre ejecución de ejercicios',
    'Observaciones puntuales del entrenador sobre postura, recorrido, control excéntrico o estabilidad.',
    'PARCIAL',
    'exerciseLibraryUtils tiene pautas genéricas; falta observación por sesión sobre el cliente.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Anotado', 'Compartido con Cliente'],
    [
      { key: 'exerciseRef', label: 'Ejercicio observado', type: 'text', required: true },
      { key: 'executionQuality', label: 'Calidad técnica (1-5)', type: 'number', unit: '/5' },
      { key: 'technicalFeedback', label: 'Corrección o refuerzo técnico', type: 'textarea', required: true },
    ]
  ),
  cap(
    25,
    '9.3',
    'Registro de ejercicios omitidos o reemplazados',
    'Trazabilidad de qué ejercicios se omitieron o cambiaron y su motivo (tiempo, máquina ocupada o fatiga).',
    'FALTANTE',
    'No existe registro estructurado de omisiones y reemplazos en sesiones individuales.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Registrado', 'Revisado'],
    [
      { key: 'originalExercise', label: 'Ejercicio planificado', type: 'text', required: true },
      { key: 'replacementExercise', label: 'Ejercicio ejecutado (o Omitido)', type: 'text', required: true },
      { key: 'swapReason', label: 'Motivo', type: 'select', options: ['Máquina ocupada', 'Falta de tiempo', 'Fatiga / Molestia leve', 'Preferencia de día'] },
    ]
  ),
  cap(
    26,
    '9.3',
    'Control de cumplimiento de descansos',
    'Seguimiento de pausas reales entre series respecto a los segundos prescritos para sostener la densidad.',
    'PARCIAL',
    'TrainingLabWorkspace posee cronómetro general de bloque; falta control de descanso entre series PT.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Dentro de Pausa', 'Ajustado'],
    [
      { key: 'targetRestSec', label: 'Descanso objetivo (seg)', type: 'number', unit: 's', required: true },
      { key: 'actualRestSec', label: 'Descanso real promedio (seg)', type: 'number', unit: 's', required: true },
      { key: 'densityNotes', label: 'Observación de ritmo/recuperación', type: 'text' },
    ]
  ),
  cap(
    27,
    '9.3',
    'Registro de sensaciones post-sesión',
    'Check-out breve del cliente tras entrenar (energía, disfrute, rigidez percibida) sin alcance médico.',
    'FALTANTE',
    'WellnessCheckIn del portal mide pre-sesión; falta sensación post-sesión PT.',
    'portal_deportista',
    'registro',
    'member_self_report',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Enviado', 'Leído por Entrenador'],
    [
      { key: 'postEnergyScore', label: 'Energía final (1-10)', type: 'number', unit: '/10', required: true },
      { key: 'muscleFatigueScore', label: 'Fatiga muscular percibida (1-10)', type: 'number', unit: '/10', required: true },
      { key: 'enjoymentNote', label: 'Comentario breve del cliente', type: 'text' },
    ]
  ),
  cap(
    28,
    '9.3',
    'Historial cronológico de sesiones por cliente',
    'Línea temporal ordenada de sesiones ejecutadas con tonelaje, duración y RPE acumulado.',
    'PARCIAL',
    'moduleItems almacena registros planos; falta historial PT específico con métricas acumuladas.',
    'gimnasio',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Activo', 'Archivado'],
    [
      { key: 'cycleLabel', label: 'Ciclo o mes', type: 'text', required: true, placeholder: '2026-12 · Semana 2' },
      { key: 'sessionsLogged', label: 'Sesiones acumuladas', type: 'number' },
      { key: 'avgRpe', label: 'RPE promedio del ciclo', type: 'number', unit: '/10' },
    ]
  ),
  cap(
    29,
    '9.3',
    'Cierre de sesión con observaciones para el próximo encuentro',
    'Nota de continuidad al terminar la sesión para recordar progresiones, ajustes de asiento o foco próximo.',
    'FALTANTE',
    'No existe cierre de sesión PT con recordatorio de próximo encuentro.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Abierto', 'Cerrado'],
    [
      { key: 'nextFocus', label: 'Foco próximo encuentro', type: 'text', required: true, placeholder: 'Subir 2.5 kg en Press de Pecho si mantiene 10 reps limpias' },
      { key: 'seatOrSetupNote', label: 'Ajustes de máquina / setup', type: 'text', placeholder: 'Asiento prensa nivel 4' },
      { key: 'readyToLock', label: 'Cerrar registro de sesión', type: 'checkbox' },
    ]
  ),
  cap(
    30,
    '9.3',
    'Comparativa rápida entre sesión planificada y realizada',
    'Cálculo determinístico de adherencia de series, tonelaje realizado vs planificado y variación de RPE.',
    'PARCIAL',
    'trainingLabUtils.computePlannedVsActualSummary cubre sesiones de equipo; falta comparador PT individual.',
    'entrenamientos',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Calculado', 'Validado'],
    [
      { key: 'plannedSets', label: 'Series planificadas totales', type: 'number', required: true },
      { key: 'completedSets', label: 'Series ejecutadas totales', type: 'number', required: true },
      { key: 'plannedLoadKg', label: 'Carga planificada prom. (kg)', type: 'number', unit: 'kg', required: true },
      { key: 'actualLoadKg', label: 'Carga real prom. (kg)', type: 'number', unit: 'kg', required: true },
      { key: 'plannedReps', label: 'Reps planificadas/serie', type: 'number', required: true },
      { key: 'completedReps', label: 'Reps realizadas/serie', type: 'number', required: true },
    ],
    { calculatorKind: 'session_compare' }
  ),

  // =========================================================================
  // 9.4 Biblioteca de ejercicios para sala (031–040)
  // =========================================================================
  cap(
    31,
    '9.4',
    'Fichas de ejercicios con máquinas de gimnasio',
    'Guías de uso de máquinas guiadas, regulación de asiento, recorrido seguro y errores frecuentes.',
    'PARCIAL',
    'SmartGymMachinesTab y Stage4 4.8 registran máquinas, falta guía técnica PT de regulación y errores.',
    'smart_gym',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Publicada', 'En Revisión'],
    [
      { key: 'machineName', label: 'Máquina / Estación', type: 'text', required: true },
      { key: 'seatSetupCue', label: 'Regulación de asiento y apoyos', type: 'text', required: true },
      { key: 'commonMistake', label: 'Error frecuente a corregir', type: 'text' },
    ]
  ),
  cap(
    32,
    '9.4',
    'Fichas de ejercicios con peso libre, bandas y peso corporal',
    'Reutilización directa de la Biblioteca de Ejercicios para mancuernas, barras, bandas elásticas y calistenia.',
    'EXISTENTE',
    'ExerciseLibraryStudio.tsx y planningUtils.ts ya proveen catálogo completo con equipment y isBodyweight.',
    'ejercicios',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Existente en Biblioteca', 'Vinculado a PT'],
    [
      { key: 'exerciseName', label: 'Ejercicio de biblioteca', type: 'text', required: true },
      { key: 'equipmentType', label: 'Equipamiento', type: 'select', options: ['Peso Libre', 'Bandas', 'Peso Corporal'] },
      { key: 'movementPattern', label: 'Patrón de movimiento', type: 'select', options: [...STAGE9_MOVEMENT_PATTERNS] },
    ]
  ),
  cap(
    33,
    '9.4',
    'Demostraciones cortas con puntos clave de técnica',
    'Clips HTTPS breves y 3 puntos clave visuales para que el cliente ejecute de forma segura.',
    'PARCIAL',
    'ExerciseMediaLightboxModal soporta video/GIF/imagen; falta resumen en 3 puntos clave para sala.',
    'ejercicios',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Activo', 'Actualizado'],
    [
      { key: 'exerciseName', label: 'Ejercicio', type: 'text', required: true },
      { key: 'keyPoint1', label: 'Punto clave 1 (Inicio)', type: 'text', required: true },
      { key: 'keyPoint2', label: 'Punto clave 2 (Ejecución)', type: 'text', required: true },
      { key: 'keyPoint3', label: 'Punto clave 3 (Respiración/Cierre)', type: 'text' },
      { key: 'demoVideoUrl', label: 'URL HTTPS de demo corta (opcional)', type: 'text', placeholder: 'https://...' },
    ]
  ),
  cap(
    34,
    '9.4',
    'Indicaciones de seguridad y advertencias por ejercicio',
    'Avisos operativos de postura, trabas y límites recomendados (sin emitir juicios clínicos).',
    'PARCIAL',
    'ExerciseCatalogItem posee campo precautions; falta bloque visible de seguridad de sala PT.',
    'ejercicios',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Validado', 'Publicado'],
    [
      { key: 'exerciseName', label: 'Ejercicio', type: 'text', required: true },
      { key: 'safetyNotice', label: 'Advertencia operativa de sala', type: 'textarea', required: true },
      { key: 'requiresSpotterOrStops', label: 'Requiere topes de seguridad o supervisión', type: 'checkbox' },
    ]
  ),
  cap(
    35,
    '9.4',
    'Regresiones para principiantes y progresiones para avanzados',
    'Escalamiento determinístico: versión más simple si falta control motor y versión avanzada si domina el patrón.',
    'PARCIAL',
    'ExerciseProgressionTreeTab tiene nodos de progresión; falta par directo regresión/progresión PT.',
    'ejercicios',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Publicado'],
    [
      { key: 'baseExercise', label: 'Ejercicio base', type: 'text', required: true },
      { key: 'regressionExercise', label: 'Regresión (Principiante)', type: 'text', required: true },
      { key: 'progressionExercise', label: 'Progresión (Avanzado)', type: 'text', required: true },
    ]
  ),
  cap(
    36,
    '9.4',
    'Filtros por grupo muscular, patrón de movimiento y espacio',
    'Búsqueda práctica combinando patrón funcional, músculo, equipamiento y viabilidad en casa/espacio reducido.',
    'PARCIAL',
    'ExerciseCatalogTab filtra por músculo y dificultad; falta filtro combinado por patrón y espacio hogar.',
    'ejercicios',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Disponible'],
    [
      { key: 'movementPattern', label: 'Patrón de movimiento', type: 'select', options: [...STAGE9_MOVEMENT_PATTERNS], required: true },
      { key: 'equipmentFilter', label: 'Equipamiento', type: 'select', options: ['Todos', 'Máquina', 'Peso Libre', 'Bandas', 'Peso Corporal'] },
      { key: 'homeOnly', label: 'Solo aptos para casa / espacio reducido', type: 'checkbox' },
    ],
    { calculatorKind: 'alternative_exercise' }
  ),
  cap(
    37,
    '9.4',
    'Ejercicios alternativos ante máquina ocupada',
    'Buscador determinístico de reemplazo inmediato manteniendo patrón de movimiento y estímulo cuando una estación está ocupada.',
    'FALTANTE',
    'No existe recomendador instantáneo de ejercicio alternativo por máquina ocupada.',
    'smart_gym',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Alternativa Seleccionada'],
    [
      { key: 'occupiedMachineOrExercise', label: 'Máquina / ejercicio ocupado', type: 'text', required: true, placeholder: 'Ej. Prensa de Piernas 45°' },
      { key: 'movementPattern', label: 'Patrón a conservar', type: 'select', options: [...STAGE9_MOVEMENT_PATTERNS], required: true },
      { key: 'availableEquipment', label: 'Material libre en ese momento', type: 'select', options: ['Peso Libre', 'Bandas', 'Peso Corporal', 'Máquina'] },
      { key: 'lowImpactOnly', label: 'Priorizar bajo impacto', type: 'checkbox' },
    ],
    { calculatorKind: 'alternative_exercise' }
  ),
  cap(
    38,
    '9.4',
    'Etiquetas de ejecución rápida para sala',
    'Micro-indicaciones visuales cortas (tempo, agarre, respiración, recorrido) visibles desde celular o pantalla.',
    'PARCIAL',
    'Stage4 4.8 usa orden de estación; faltan etiquetas rápidas de ejecución PT (tempo/agarre/ritmo).',
    'ejercicios',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Activo'],
    [
      { key: 'exerciseName', label: 'Ejercicio', type: 'text', required: true },
      { key: 'tempoTag', label: 'Tempo', type: 'text', placeholder: '3-1-1-0', required: true },
      { key: 'gripTag', label: 'Agarre / Apoyo', type: 'text', placeholder: 'Agarre neutro ancho hombros' },
      { key: 'breathingTag', label: 'Respiración', type: 'text', placeholder: 'Exhalar en empuje' },
    ]
  ),
  cap(
    39,
    '9.4',
    'Colecciones personales del entrenador',
    'Carpetas privadas del entrenador (ej. Principiantes Espalda Sana, Casa 20m) integradas con ExerciseLibraryProStore.',
    'PARCIAL',
    'ExerciseCollectionsPermissionsTab ya soporta colecciones scope personal; se conecta al flujo PT.',
    'ejercicios',
    'rutinas_biblioteca',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Privada', 'Compartida con Equipo'],
    [
      { key: 'collectionTitle', label: 'Nombre de colección personal', type: 'text', required: true },
      { key: 'focusTag', label: 'Enfoque', type: 'text', placeholder: 'Movilidad + Core para oficina' },
      { key: 'exercisesList', label: 'Ejercicios incluidos', type: 'textarea', required: true },
    ]
  ),
  cap(
    40,
    '9.4',
    'Bloques y circuitos reutilizables para entrenamiento individual',
    'Armado de súper-series, tábata suave o circuitos por tiempo listos para insertar en rutinas PT.',
    'PARCIAL',
    'Stage4 AX-04-071 arma circuitos grupales; falta librería de bloques/circuitos individuales PT.',
    'entrenamientos',
    'rutinas_biblioteca',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Plantilla Lista', 'Insertada en Rutina'],
    [
      { key: 'circuitName', label: 'Nombre del bloque o circuito', type: 'text', required: true },
      { key: 'format', label: 'Formato', type: 'select', options: ['Súper-serie (2 ejercicios)', 'Triserie', 'Circuito por tiempo 30/30', 'Bloque Activación 10m'] },
      { key: 'rounds', label: 'Vueltas / Series', type: 'number', required: true },
    ]
  ),

  // =========================================================================
  // 9.5 Progresión y resultados (041–050)
  // =========================================================================
  cap(
    41,
    '9.5',
    'Registro de marcas personales de fuerza o resistencia',
    'Cálculo determinístico de 1RM estimado (fórmula Epley) y marcas de resistencia por cliente.',
    'PARCIAL',
    'SportsScienceModules y AthletePortal muestran PRs de club; falta 1RM estimado PT por ejercicio.',
    'laboratorio_progresion',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Marca Registrada', 'Nuevo PR'],
    [
      { key: 'exerciseName', label: 'Ejercicio evaluado', type: 'text', required: true },
      { key: 'loadKg', label: 'Carga movida (kg)', type: 'number', unit: 'kg', required: true },
      { key: 'reps', label: 'Repeticiones limpias', type: 'number', required: true },
      { key: 'previousBest1RmKg', label: '1RM estimado previo (kg)', type: 'number', unit: 'kg' },
    ],
    { calculatorKind: 'progression_1rm' }
  ),
  cap(
    42,
    '9.5',
    'Registro básico de medidas corporales no clínicas',
    'Seguimiento optativo y consentido de perímetros básicos o peso de referencia (sin diagnóstico ni dieta clínica).',
    'PARCIAL',
    'evaluaciones y antropometria_isak existen para uso clínico/deportivo; falta registro básico no clínico PT.',
    'evaluaciones',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Consentido', 'Registrado'],
    [
      { key: 'weightKg', label: 'Peso de referencia (kg)', type: 'number', unit: 'kg' },
      { key: 'waistCm', label: 'Cintura (cm)', type: 'number', unit: 'cm' },
      { key: 'hipCm', label: 'Cadera (cm)', type: 'number', unit: 'cm' },
      { key: 'clientOptIn', label: 'Cliente consiente medición básica no clínica', type: 'checkbox' },
    ],
    { requiresMinorConsentCheck: true }
  ),
  cap(
    43,
    '9.5',
    'Comparación de evolución por períodos o ciclos',
    'Comparativa determinística de volumen, carga y repeticiones entre ciclo anterior y ciclo actual.',
    'PARCIAL',
    'AthletePortal grafica 6 semanas de ejemplo; falta comparador real entre bloques del cliente PT.',
    'laboratorio_progresion',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Comparado'],
    [
      { key: 'cyclePeriod', label: 'Período comparado', type: 'text', required: true, placeholder: 'Bloque 1 vs Bloque 2' },
      { key: 'prevCycleVolumeKg', label: 'Volumen ciclo anterior (kg)', type: 'number', unit: 'kg', required: true },
      { key: 'currCycleVolumeKg', label: 'Volumen ciclo actual (kg)', type: 'number', unit: 'kg', required: true },
    ],
    { calculatorKind: 'progression_1rm' }
  ),
  cap(
    44,
    '9.5',
    'Indicadores de adherencia y constancia semanal',
    'Relación porcentual entre sesiones completadas y planificadas por semana para sostener hábitos.',
    'PARCIAL',
    'AttendanceModule mide asistencia de plantel; falta tasa semanal PT cumplidas vs planificadas.',
    'gimnasio',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['En Meta', 'Alerta Baja Adherencia'],
    [
      { key: 'plannedSessionsWeek', label: 'Sesiones planificadas en semana', type: 'number', required: true },
      { key: 'completedSessionsWeek', label: 'Sesiones cumplidas', type: 'number', required: true },
      { key: 'streakWeeks', label: 'Semanas consecutivas en meta', type: 'number' },
    ],
    { calculatorKind: 'progression_1rm' }
  ),
  cap(
    45,
    '9.5',
    'Registro de hitos alcanzados por el cliente',
    'Hitos cualitativos y funcionales celebrables (primer mes completo, técnica limpia, 10km caminata, etc.).',
    'FALTANTE',
    'No existe bitácora de hitos individuales de entrenamiento personal.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Hito Logrado', 'Compartido'],
    [
      { key: 'milestoneTitle', label: 'Hito alcanzado', type: 'text', required: true, placeholder: 'Ej. 12 sesiones seguidas sin ausencias' },
      { key: 'achievedDateISO', label: 'Fecha del logro', type: 'date', required: true },
      { key: 'nextChallenge', label: 'Siguiente desafío realista', type: 'text' },
    ]
  ),
  cap(
    46,
    '9.5',
    'Reevaluación periódica cada X semanas',
    'Programación de revisiones cada 4, 6 u 8 semanas con cálculo de vencimiento y resultados comparados.',
    'FALTANTE',
    'No hay motor de cadencia automática de reevaluación PT cada X semanas.',
    'evaluaciones',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Programada', 'Próxima a Vencer', 'Completada'],
    [
      { key: 'cadenceWeeks', label: 'Cada cuántas semanas reevaluar', type: 'number', unit: 'sem', required: true },
      { key: 'lastEvalDateISO', label: 'Última evaluación', type: 'date', required: true },
      { key: 'nextEvalDateISO', label: 'Próxima fecha límite', type: 'date', required: true },
    ]
  ),
  cap(
    47,
    '9.5',
    'Comparativo visual de evolución del cliente',
    'Gráficos de evolución de carga/adherencia y respaldo visual opcional con URL HTTPS validada.',
    'FALTANTE',
    'Sin comparativo visual unificado PT de progreso por sesiones y referencias HTTPS.',
    'laboratorio_progresion',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Actualizado'],
    [
      { key: 'comparisonWindow', label: 'Ventana visual', type: 'text', required: true, placeholder: 'Semanas 1 a 8' },
      { key: 'photoReferenceUrl', label: 'URL HTTPS foto/captura de progreso (opcional)', type: 'text', placeholder: 'https://...' },
      { key: 'visualSummary', label: 'Resumen visual observado', type: 'textarea' },
    ]
  ),
  cap(
    48,
    '9.5',
    'Informe de progreso comprensible para el cliente',
    'Reporte en lenguaje claro y motivador sin jerga clínica ni tecnicismos complejos, exportable a PDF.',
    'FALTANTE',
    'Los reportes existentes son ejecutivos/club o clínicos; falta resumen comprensible para cliente PT.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Generado', 'Entregado al Cliente'],
    [
      { key: 'periodLabel', label: 'Período del informe', type: 'text', required: true },
      { key: 'achievementsPlain', label: 'Qué mejoraste este período (lenguaje simple)', type: 'textarea', required: true },
      { key: 'nextStepPlain', label: 'En qué nos enfocamos el próximo mes', type: 'textarea', required: true },
    ]
  ),
  cap(
    49,
    '9.5',
    'Alertas tempranas de estancamiento o baja adherencia',
    'Detección determinística de clientes que llevan >10 días sin avance de marcas o <50% de asistencia semanal.',
    'PARCIAL',
    'Stage8 AX-08-084 detecta churn comercial de socio; falta alerta técnica de estancamiento o adherencia PT.',
    'laboratorio_progresion',
    'progreso_desarrollo',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Alerta Detectada', 'Intervención Iniciada', 'Resuelta'],
    [
      { key: 'adherencePct', label: 'Adherencia reciente (%)', type: 'number', unit: '%', required: true },
      { key: 'weeksWithoutProgress', label: 'Semanas sin progresión de carga/reps', type: 'number', unit: 'sem', required: true },
      { key: 'actionPlan', label: 'Acción del entrenador (ajustar volumen/contacto)', type: 'text', required: true },
    ]
  ),
  cap(
    50,
    '9.5',
    'Historial de objetivos cumplidos y renovados',
    'Archivo cronológico de metas completadas por el cliente y apertura de nuevos objetivos trimestrales.',
    'FALTANTE',
    'No existe historial de renovación de objetivos del cliente en el tiempo.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Cumplido', 'Renovado'],
    [
      { key: 'closedGoal', label: 'Objetivo cumplido', type: 'text', required: true },
      { key: 'completionDateISO', label: 'Fecha de logro', type: 'date', required: true },
      { key: 'renewedGoal', label: 'Nuevo objetivo renovado', type: 'text', required: true },
    ]
  ),

  // =========================================================================
  // 9.6 Atención y agenda del profesional (051–060)
  // =========================================================================
  cap(
    51,
    '9.6',
    'Agenda personal del entrenador',
    'Vista operativa de sesiones individuales y evaluaciones agendadas del entrenador conectada con Turnos.',
    'PARCIAL',
    'BookingsModule maneja agenda por instalación; falta vista dedicada por cartera del entrenador.',
    'turnos',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Agendada', 'Confirmada', 'Completada'],
    [
      { key: 'sessionDateISO', label: 'Fecha', type: 'date', required: true },
      { key: 'timeRange', label: 'Franja horaria', type: 'text', required: true, placeholder: '18:00 - 19:00' },
      { key: 'serviceType', label: 'Tipo de atención', type: 'select', options: ['Sesión PT 1-a-1', 'Evaluación Inicial', 'Reevaluación', 'Control Remoto'] },
    ],
    { supportsBatch: true }
  ),
  cap(
    52,
    '9.6',
    'Bloqueo de horarios disponibles para atención',
    'Definición de ventanas de disponibilidad laboral del entrenador para evitar reservas fuera de turno.',
    'PARCIAL',
    'BookingsModule crea slots manuales; falta bloqueo recurrente de disponibilidad del profesional.',
    'turnos',
    'agenda_remoto',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Bloque Habilitado', 'Bloque Pausado'],
    [
      { key: 'weekday', label: 'Día / Días', type: 'text', required: true, placeholder: 'Lun a Vie' },
      { key: 'startTime', label: 'Hora inicio', type: 'time', required: true },
      { key: 'endTime', label: 'Hora fin', type: 'time', required: true },
      { key: 'sede', label: 'Sede o modalidad', type: 'text', placeholder: 'Sede Central / Online' },
    ]
  ),
  cap(
    53,
    '9.6',
    'Confirmación de sesiones individuales',
    'Confirmación explícita de asistencia previa entre cliente y entrenador antes del horario pautado.',
    'PARCIAL',
    'BookingsModule y AthletePortal tienen confirmación de eventos; falta confirmación 1-a-1 PT.',
    'turnos',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Pendiente Confirmación', 'Confirmada', 'Asistió'],
    [
      { key: 'sessionRef', label: 'Referencia de sesión', type: 'text', required: true },
      { key: 'confirmedByClient', label: 'Confirmado por el cliente', type: 'checkbox' },
      { key: 'confirmationWindowHours', label: 'Horas de antelación', type: 'number', unit: 'hs' },
    ]
  ),
  cap(
    54,
    '9.6',
    'Registro de cancelaciones y reprogramaciones',
    'Trazabilidad de cambios de horario, motivo y cumplimiento de ventana de aviso para paquetes PT.',
    'PARCIAL',
    'BookingsModule marca Cancelado en lista; falta motivo PT, ventana horaria y nueva fecha.',
    'turnos',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Reprogramada', 'Cancelada en Término', 'Cancelación Tardía'],
    [
      { key: 'originalDateISO', label: 'Fecha original', type: 'date', required: true },
      { key: 'newDateISO', label: 'Nueva fecha (si reprograma)', type: 'date' },
      { key: 'noticeHours', label: 'Antelación del aviso (hs)', type: 'number', unit: 'hs', required: true },
      { key: 'reason', label: 'Motivo', type: 'text', required: true },
    ],
    { calculatorKind: 'package_balance' }
  ),
  cap(
    55,
    '9.6',
    'Lista de espera para horarios solicitados',
    'Cola priorizada de clientes que aguardan liberación de un turno de entrenamiento personal.',
    'PARCIAL',
    'BookingsModule gestiona lista de espera de clases grupales; falta cola PT por horario del entrenador.',
    'turnos',
    'agenda_remoto',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['En Espera', 'Turno Ofrecido', 'Asignado'],
    [
      { key: 'desiredWindow', label: 'Franja deseada', type: 'text', required: true, placeholder: 'Mar/Jue 19:00' },
      { key: 'priorityNote', label: 'Prioridad (paquete por vencer, etc.)', type: 'text' },
    ]
  ),
  cap(
    56,
    '9.6',
    'Recordatorios automáticos de sesiones y seguimientos',
    'Reglas determinísticas de recordatorio (24h antes de sesión, check-in remoto y fecha de reevaluación).',
    'PARCIAL',
    'BookingRulesConfig tiene toggles generales; falta configuración específica de recordatorios PT.',
    'turnos',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Regla Activa', 'Enviado'],
    [
      { key: 'reminderType', label: 'Tipo de recordatorio', type: 'select', options: ['Sesión Presencial (-24h)', 'Check-in Remoto Semanal', 'Reevaluación Próxima'], required: true },
      { key: 'channel', label: 'Canal interno', type: 'select', options: ['Notificación App', 'Portal + Chat Interno'] },
    ]
  ),
  cap(
    57,
    '9.6',
    'Registro de atención en sala abierta',
    'Parte rápido de consultas técnicas atendidas en piso por profesores de turno para socios generales.',
    'FALTANTE',
    'No existe log de asistencias rápidas de piso en sala abierta.',
    'gimnasio',
    'agenda_remoto',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Atendido'],
    [
      { key: 'shiftWindow', label: 'Turno de sala', type: 'select', options: ['Mañana', 'Tarde', 'Noche'], required: true },
      { key: 'topic', label: 'Consulta o ajuste realizado', type: 'select', options: ['Regulación de máquina', 'Corrección técnica', 'Alternativa ocupada', 'Orientación rutina base'], required: true },
      { key: 'assistedCount', label: 'Socios asistidos en bloque', type: 'number' },
    ]
  ),
  cap(
    58,
    '9.6',
    'Ficha de clientes asignados por entrenador',
    'Cartera activa del profesional mostrando objetivo, fase, adherencia y estado de revisión de cada cliente.',
    'FALTANTE',
    'GimnasioMembersTab lista socios sin vista de cartera asignada al entrenador.',
    'gimnasio',
    'agenda_remoto',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Activo', 'En Seguimiento', 'Pausa'],
    [
      { key: 'clientCode', label: 'Código / Legajo socio', type: 'text', required: true },
      { key: 'currentPhase', label: 'Etapa del plan', type: 'text', required: true },
      { key: 'lastContactDateISO', label: 'Último seguimiento', type: 'date' },
    ]
  ),
  cap(
    59,
    '9.6',
    'Control de paquetes o sesiones contratadas',
    'Saldo determinístico de sesiones incluidas, consumidas, cancelaciones fuera de término y vencimiento del pack.',
    'PARCIAL',
    'AX-08-052/056 gestionan planes comerciales; falta control de saldo operativo 1-a-1 del entrenador.',
    'turnos',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Pack Vigente', 'Por Agotarse', 'Agotado'],
    [
      { key: 'packageName', label: 'Nombre del paquete', type: 'text', required: true, placeholder: 'Pack 12 Sesiones PT' },
      { key: 'totalSessions', label: 'Sesiones totales', type: 'number', required: true },
      { key: 'consumedSessions', label: 'Sesiones consumidas', type: 'number', required: true },
      { key: 'lateCancelsCount', label: 'Cancelaciones fuera de ventana', type: 'number' },
      { key: 'expiresAtISO', label: 'Vencimiento del paquete', type: 'date', required: true },
    ],
    { calculatorKind: 'package_balance' }
  ),
  cap(
    60,
    '9.6',
    'Resumen diario de sesiones y pendientes del profesional',
    'Agenda consolidada del día: clientes citados, reevaluaciones por vencer y mensajes remotos sin responder.',
    'FALTANTE',
    'No existe tablero diario consolidado específico para el entrenador personal.',
    'turnos',
    'agenda_remoto',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Día Abierto', 'Día Cerrado'],
    [
      { key: 'dateISO', label: 'Fecha', type: 'date', required: true },
      { key: 'scheduledSessionsCount', label: 'Sesiones programadas hoy', type: 'number', required: true },
      { key: 'pendingReviewsCount', label: 'Revisiones / mensajes pendientes', type: 'number' },
      { key: 'dailyNotes', label: 'Notas operativas del día', type: 'textarea' },
    ]
  ),

  // =========================================================================
  // 9.7 Entrenamiento remoto (061–070)
  // =========================================================================
  cap(
    61,
    '9.7',
    'Envío de planes de entrenamiento remoto',
    'Publicación semanal de rutina a distancia hacia el portal del cliente con confirmación de recepción.',
    'PARCIAL',
    'AthletePortal muestra rutinas estáticas de ejemplo; falta envío real de planes remotos PT.',
    'portal_deportista',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Enviado', 'Leído por Cliente', 'En Ejecución'],
    [
      { key: 'weekLabel', label: 'Semana / Microciclo', type: 'text', required: true, placeholder: 'Semana 3 · Remoto Casa' },
      { key: 'sessionsCount', label: 'Cantidad de sesiones enviadas', type: 'number', required: true },
      { key: 'remoteNotes', label: 'Indicaciones generales de envío', type: 'textarea' },
    ],
    { supportsBatch: true }
  ),
  cap(
    62,
    '9.7',
    'Registro de cumplimiento desde la app o portal del cliente',
    'Marcación remota de ejercicios completados, carga utilizada y RPE percibido por el cliente.',
    'PARCIAL',
    'AthletePortalModule marca bloques globales; falta checklist de cumplimiento remoto conectado a PT.',
    'portal_deportista',
    'agenda_remoto',
    'member_self_report',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Completado Remoto', 'Revisado por PT'],
    [
      { key: 'workoutTitle', label: 'Sesión remota completada', type: 'text', required: true },
      { key: 'completedPct', label: 'Porcentaje completado (%)', type: 'number', unit: '%', required: true },
      { key: 'sessionRpe', label: 'RPE percibido (1-10)', type: 'number', unit: '/10', required: true },
    ]
  ),
  cap(
    63,
    '9.7',
    'Carga controlada de videos cortos de técnica por el cliente',
    'Envío validado (solo URL HTTPS segura o referencia controlada) de clips breves para revisión técnica.',
    'PARCIAL',
    'MediaAttachmentUploader permite adjuntos locales; falta flujo controlado HTTPS PT con resguardo de privacidad.',
    'portal_deportista',
    'agenda_remoto',
    'member_self_report',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Enviado para Revisión', 'Revisado'],
    [
      { key: 'exerciseName', label: 'Ejercicio filmado', type: 'text', required: true },
      { key: 'photoReferenceUrl', label: 'URL HTTPS del video corto', type: 'text', required: true, placeholder: 'https://...' },
      { key: 'cameraAngle', label: 'Ángulo de toma', type: 'select', options: ['Lateral', 'Frontal', 'Diagonal 45°'] },
    ],
    { requiresMinorConsentCheck: true }
  ),
  cap(
    64,
    '9.7',
    'Devolución del entrenador sobre ejecución',
    'Respuesta técnica estructurada con aciertos, ajuste concreto por segundo/serie y variante sugerida.',
    'FALTANTE',
    'No existe respuesta técnica vinculada al video del cliente remoto.',
    'entrenamientos',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Devolución Enviada', 'Vista por Cliente'],
    [
      { key: 'videoRefTitle', label: 'Video / Ejercicio evaluado', type: 'text', required: true },
      { key: 'strengthPoints', label: 'Aspectos positivos observados', type: 'text', required: true },
      { key: 'technicalCorrection', label: 'Ajuste prioritario próximo intento', type: 'textarea', required: true },
    ]
  ),
  cap(
    65,
    '9.7',
    'Canal de consultas sobre la rutina entre sesiones',
    'Hilo estructurado de dudas sobre ejercicios, cargas o reemplazos sin mezclar canales sociales masivos.',
    'PARCIAL',
    'Existe chat general en CommunityAndCommsModules; falta consulta vinculada a la rutina del cliente.',
    'portal_deportista',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Consulta Abierta', 'Respondida'],
    [
      { key: 'routineTopic', label: 'Tema o ejercicio de consulta', type: 'text', required: true },
      { key: 'questionText', label: 'Consulta del cliente', type: 'textarea', required: true },
      { key: 'trainerReply', label: 'Respuesta del entrenador', type: 'textarea' },
    ]
  ),
  cap(
    66,
    '9.7',
    'Check-in semanal de entrenamiento a distancia',
    'Formulario semanal breve (energía, sueño, cumplimiento, molestias no clínicas) para ajustar la semana entrante.',
    'FALTANTE',
    'Sin formulario estructurado de check-in semanal remoto PT.',
    'portal_deportista',
    'agenda_remoto',
    'member_self_report',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Enviado', 'Evaluado por PT'],
    [
      { key: 'weekNumber', label: 'Semana del programa', type: 'number', required: true },
      { key: 'sleepQuality', label: 'Calidad de descanso (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'energyScore', label: 'Energía general (1-10)', type: 'number', unit: '/10', required: true },
      { key: 'adherenceReflection', label: 'Cómo te sentiste esta semana', type: 'textarea' },
    ]
  ),
  cap(
    67,
    '9.7',
    'Recordatorios de hábito y adherencia para clientes remotos',
    'Avisos configurables de hidratación, pausas de movimiento y registro de sesión remota.',
    'FALTANTE',
    'No existen recordatorios de hábitos para clientes de entrenamiento a distancia.',
    'portal_deportista',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Activo', 'Completado'],
    [
      { key: 'habitGoal', label: 'Hábito a reforzar', type: 'select', options: ['Caminata 20 min', 'Pausa activa laboral', 'Movilidad matinal 10m', 'Registrar sesión'], required: true },
      { key: 'preferredTime', label: 'Horario recordatorio', type: 'time', required: true },
    ]
  ),
  cap(
    68,
    '9.7',
    'Control de cumplimiento de planes híbridos',
    'Consolidado separado de sesiones presenciales en sala + sesiones remotas en casa dentro de la misma semana.',
    'FALTANTE',
    'Sin desglose combinado presencial vs remoto por cliente.',
    'gimnasio',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['En Seguimiento', 'Cerrado'],
    [
      { key: 'presencialDone', label: 'Presenciales cumplidas', type: 'number', required: true },
      { key: 'remotoDone', label: 'Remotas cumplidas', type: 'number', required: true },
      { key: 'plannedTotal', label: 'Total semanal planificado', type: 'number', required: true },
    ]
  ),
  cap(
    69,
    '9.7',
    'Alertas de clientes remotos sin registro reciente',
    'Alerta determinística cuando un cliente remoto supera X días sin registrar actividad ni check-in.',
    'FALTANTE',
    'No existe monitor de inactividad de clientes remotos en el flujo PT.',
    'gimnasio',
    'agenda_remoto',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Alerta Activa', 'Contactado', 'Reactivado'],
    [
      { key: 'daysWithoutLog', label: 'Días sin registro', type: 'number', unit: 'días', required: true },
      { key: 'thresholdDays', label: 'Umbral configurado (días)', type: 'number', unit: 'días', required: true },
      { key: 'followUpAction', label: 'Acción de acompañamiento', type: 'text' },
    ]
  ),
  cap(
    70,
    '9.7',
    'Informe de seguimiento remoto por período',
    'Balance de adherencia a distancia, devoluciones de video emitidas y ajuste de bloque para el próximo período.',
    'FALTANTE',
    'Reportes actuales no aíslan desempeño de coaching remoto.',
    'reportes',
    'agenda_remoto',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Emitido', 'Cerrado'],
    [
      { key: 'periodLabel', label: 'Período', type: 'text', required: true },
      { key: 'remoteAdherencePct', label: 'Adherencia remota (%)', type: 'number', unit: '%', required: true },
      { key: 'summaryNote', label: 'Conclusiones y próximos pasos', type: 'textarea', required: true },
    ]
  ),

  // =========================================================================
  // 9.8 Clientes con necesidades específicas (071–080)
  // =========================================================================
  cap(
    71,
    '9.8',
    'Programas guiados para principiantes en sala',
    'Secuencia estructurada de las primeras 4-6 semanas con progresión conservadora de técnica y confianza.',
    'PARCIAL',
    'Stage4 4.8 contempla principiantes de sala; se integra protocolo guiado PT de adaptación.',
    'gimnasio',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Semana 1-2', 'Semana 3-4', 'Completado'],
    [
      { key: 'onboardingWeek', label: 'Semana de adaptación', type: 'number', required: true },
      { key: 'confidenceScore', label: 'Confianza en máquinas/pesos (1-5)', type: 'number', unit: '/5' },
      { key: 'guidedNotes', label: 'Criterio de avance seguro', type: 'textarea', required: true },
    ]
  ),
  cap(
    72,
    '9.8',
    'Programas de bajo impacto y fuerza segura para adultos mayores',
    'Rutinas sin saltos, priorizando equilibrio asistido, fuerza funcional de piernas/espalda y control de RPE <= 6.',
    'PARCIAL',
    'Stage4 4.8 tiene bloque de adulto mayor seguro; se añade ficha PT con límites explícitos y seguimiento.',
    'gimnasio',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Activo', 'Revisado'],
    [
      { key: 'functionalFocus', label: 'Prioridad funcional', type: 'select', options: ['Sentarse/Levantarse + Equilibrio', 'Fuerza Postural + Hombro', 'Movilidad + Marcha'], required: true },
      { key: 'maxRpeLimit', label: 'Tope máximo RPE', type: 'number', unit: '/10', required: true },
      { key: 'supportEquipment', label: 'Apoyos de seguridad usados', type: 'text', placeholder: 'Silla estable, baranda o banda liviana' },
    ]
  ),
  cap(
    73,
    '9.8',
    'Adaptaciones para personas con movilidad reducida',
    'Ajuste operativo de amplitudes, posiciones sentadas o unilaterales sin emitir prescripción terapéutica.',
    'PARCIAL',
    'Stage4 AX-04-074 cubre movilidad general; falta registro PT de adaptaciones de rango y apoyos.',
    'gimnasio',
    'rutinas_biblioteca',
    'health_referral_restricted',
    'health_referral_guarded',
    HEALTH_PLUS_PT_ROLES,
    ['Adaptado', 'Validado con Salud'],
    [
      { key: 'affectedZone', label: 'Zona o patrón con movilidad acotada', type: 'text', required: true },
      { key: 'operationalAdaptation', label: 'Adaptación operativa en sala', type: 'textarea', required: true },
      { key: 'medicalClearanceRef', label: 'Referencia de apto / pauta de Salud', type: 'text' },
    ]
  ),
  cap(
    74,
    '9.8',
    'Planes de pausa activa o vuelta al ejercicio tras sedentarismo',
    'Micro-sesiones de 10-25 min de baja barrera de entrada para retomar movimiento sin agotamiento inicial.',
    'FALTANTE',
    'No existe catálogo específico de pausa activa laboral / retorno tras sedentarismo.',
    'portal_deportista',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Activo', 'Completado'],
    [
      { key: 'dailyDoseMin', label: 'Duración diaria (min)', type: 'number', unit: 'min', required: true },
      { key: 'setting', label: 'Contexto', type: 'select', options: ['Oficina / Pausa Activa', 'Casa Inicial', 'Caminata + Movilidad'] },
    ]
  ),
  cap(
    75,
    '9.8',
    'Protocolos de inicio gradual sin sobrecarga inicial',
    'Control estricto de volumen de entrada (<= 8 series por sesión semana 1) para prevenir agujetas incapacitantes.',
    'FALTANTE',
    'Falta regla explícita de tope de volumen inicial en programas PT.',
    'entrenamientos',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Aplicado', 'Completado'],
    [
      { key: 'maxWeeklySetsPerMuscle', label: 'Tope series/músculo semana 1', type: 'number', required: true },
      { key: 'maxRpeWeek1', label: 'RPE máximo inicial', type: 'number', unit: '/10', required: true },
      { key: 'rampSchedule', label: 'Progresión en 4 semanas', type: 'text', placeholder: 'S1 50% vol -> S2 65% -> S3 80% -> S4 90%' },
    ]
  ),
  cap(
    76,
    '9.8',
    'Registro de señales de alerta física reportadas',
    'Documentación inmediata de mareo, dolor punzante u opresión declarados por el cliente con bloqueo automático de carga alta.',
    'PARCIAL',
    'Stage4 y Stage5 gestionan alertas clínicas de plantel; falta reporte de alerta física en PT con derivación.',
    'recuperacion_wellness',
    'registro',
    'health_referral_restricted',
    'health_referral_guarded',
    HEALTH_PLUS_PT_ROLES,
    ['Alerta Registrada', 'Actividad Pausada', 'Derivado a Salud'],
    [
      { key: 'reportedSign', label: 'Señal reportada por el cliente', type: 'textarea', required: true },
      { key: 'sessionPaused', label: 'Sesión detenida / carga reducida preventivamente', type: 'checkbox' },
      { key: 'derivedToProfessional', label: 'Profesional de Salud notificado', type: 'select', options: ['Kinesiología', 'Médico', 'Guardia / Emergencias'] },
    ],
    { requiresHealthReferralIfFlagged: true }
  ),
  cap(
    77,
    '9.8',
    'Ajuste de sesión según fatiga o descanso declarado',
    'Calculadora determinística de escalado de series/carga cuando el cliente declara mal sueño o alta fatiga.',
    'PARCIAL',
    'Stage4 4.9 evalúa wellness de plantel; falta ajustador determinístico de sesión individual PT por fatiga.',
    'recuperacion_wellness',
    'registro',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Evaluado', 'Sesión Ajustada'],
    [
      { key: 'sleepHours', label: 'Horas de descanso anoche', type: 'number', unit: 'hs', required: true },
      { key: 'perceivedFatigue', label: 'Fatiga declarada (1-10)', type: 'number', unit: '/10', required: true },
      { key: 'reportedDiscomfort', label: '¿Declara molestia o señal física?', type: 'checkbox' },
      { key: 'plannedVolumeSets', label: 'Series planificadas hoy', type: 'number', required: true },
    ],
    { calculatorKind: 'fatigue_adjustment', requiresHealthReferralIfFlagged: true }
  ),
  cap(
    78,
    '9.8',
    'Opciones seguras de sustitución ante molestias',
    'Selección de variante de bajo impacto sin diagnóstico cuando el cliente refiere molestia leve en una articulación.',
    'FALTANTE',
    'No existe catálogo de sustituciones operativas seguras por molestia leve para PT.',
    'gimnasio',
    'rutinas_biblioteca',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Sustitución Aplicada', 'Seguimiento'],
    [
      { key: 'sensitivePattern', label: 'Patrón a sustituir', type: 'select', options: [...STAGE9_MOVEMENT_PATTERNS], required: true },
      { key: 'lowImpactSubstitute', label: 'Variante de bajo impacto elegida', type: 'text', required: true },
      { key: 'persistCheckNote', label: 'Si persiste > 48h, derivar a Kinesiología', type: 'checkbox' },
    ],
    { calculatorKind: 'alternative_exercise' }
  ),
  cap(
    79,
    '9.8',
    'Seguimiento de tolerancia en retorno gradual',
    'Monitoreo post-alta kinésica (24h y 48h) de tolerancia al reintegro gradual en sala sin prescribir rehabilitación.',
    'FALTANTE',
    'Stage5 cubre alta kinésica pero falta seguimiento de tolerancia en sala del entrenador.',
    'kinesiologia_rtp',
    'progreso_desarrollo',
    'health_referral_restricted',
    'health_referral_guarded',
    HEALTH_PLUS_PT_ROLES,
    ['Tolerancia Óptima', 'Ajustar Carga', 'Re-consultar Salud'],
    [
      { key: 'clearanceRef', label: 'Referencia de alta / pase de Kinesiología', type: 'text', required: true },
      { key: 'tolerance24h', label: 'Tolerancia a las 24h (1-10)', type: 'number', unit: '/10', required: true },
      { key: 'observations', label: 'Observaciones no clínicas para Kinesiología', type: 'textarea' },
    ]
  ),
  cap(
    80,
    '9.8',
    'Derivación a kinesiología o nutrición cuando exceda el alcance',
    'Flujo formal de derivación desde Entrenador Personal hacia Fisioterapeuta o Nutricionista autorizado.',
    'PARCIAL',
    'Stage5/Stage6 aceptan interconsultas, falta botón y registro de derivación PT con bloqueo de prescripción clínica.',
    'kinesiologia_rtp',
    'registro',
    'health_referral_restricted',
    'health_referral_guarded',
    HEALTH_PLUS_PT_ROLES,
    ['Derivación Enviada', 'Recibida por Salud', 'Respondida'],
    [
      { key: 'targetArea', label: 'Área de Salud destinataria', type: 'select', options: ['Fisioterapia / Kinesiología', 'Nutrición Deportiva', 'Evaluación Médica'], required: true },
      { key: 'nonClinicalReason', label: 'Motivo operativo de derivación', type: 'textarea', required: true },
      { key: 'trainingPausedUntilClearance', label: 'Pausar progresión intensa hasta devolución de Salud', type: 'checkbox' },
    ],
    { requiresHealthReferralIfFlagged: true }
  ),

  // =========================================================================
  // 9.9 Educación y acompañamiento (081–090)
  // =========================================================================
  cap(
    81,
    '9.9',
    'Guías prácticas de técnica correcta para clientes',
    'Fichas claras de ejecución segura para leer antes de entrenar (respiración, estabilidad, control).',
    'FALTANTE',
    'Las fichas actuales están redactadas para cuerpo técnico; faltan guías simples para clientes.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Publicado', 'Leído'],
    [
      { key: 'guideTitle', label: 'Título de guía técnica', type: 'text', required: true },
      { key: 'mainCues', label: '3 claves simples para el cliente', type: 'textarea', required: true },
    ]
  ),
  cap(
    82,
    '9.9',
    'Guías de descanso y recuperación saludable',
    'Contenido educativo no clínico sobre higiene del sueño, pausas entre sesiones y recuperación activa.',
    'FALTANTE',
    'No existen guías de descanso saludable orientadas a clientes de gimnasio.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Publicado'],
    [
      { key: 'topic', label: 'Tema de recuperación', type: 'text', required: true },
      { key: 'practicalHabit', label: 'Hábito práctico sugerido', type: 'textarea', required: true },
    ]
  ),
  cap(
    83,
    '9.9',
    'Guías de hábitos de movimiento diario',
    'Recomendaciones de actividad cotidiana (caminata, escaleras, pausas de escritorio) para sumar movimiento fuera de sala.',
    'FALTANTE',
    'Sin guías estructuradas de NEAT y movimiento diario para socios.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Publicado', 'Adoptado'],
    [
      { key: 'dailyStepGoal', label: 'Meta orientativa de pasos/día', type: 'number', unit: 'pasos' },
      { key: 'movementTip', label: 'Sugerencia práctica diaria', type: 'textarea', required: true },
    ]
  ),
  cap(
    84,
    '9.9',
    'Explicación de uso seguro de máquinas y pesas',
    'Cartilla de etiqueta y seguridad de sala (ajuste de pines, descarga de barras, limpieza y postura de carga).',
    'FALTANTE',
    'SmartGymMachinesTab lista telemetría, no cartilla educativa de seguridad para socios nuevos.',
    'smart_gym',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Publicado', 'Leído en Inducción'],
    [
      { key: 'zoneName', label: 'Zona / Equipamiento', type: 'text', required: true },
      { key: 'safetyChecklist', label: 'Pasos de seguridad y convivencia', type: 'textarea', required: true },
    ]
  ),
  cap(
    85,
    '9.9',
    'Material educativo breve de entrenamiento',
    'Micro-cápsulas de lectura de 2 minutos integrables en el módulo de Cursos y Portal del Cliente.',
    'PARCIAL',
    'cursos contiene talleres y educación culinaria AX-07; falta biblioteca breve de entrenamiento fitness.',
    'cursos',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Disponible'],
    [
      { key: 'capsuleTitle', label: 'Título de micro-cápsula', type: 'text', required: true },
      { key: 'readingMin', label: 'Tiempo de lectura (min)', type: 'number', unit: 'min' },
      { key: 'keyTakeaway', label: 'Idea principal', type: 'textarea', required: true },
    ]
  ),
  cap(
    86,
    '9.9',
    'Encuestas simples de satisfacción con el entrenamiento',
    'Valoración 1-5 de claridad, acompañamiento y confort por sesión/mes para mejora continua del servicio.',
    'FALTANTE',
    'AX-08-074 mide opinión sobre instalaciones; falta encuesta específica sobre el entrenamiento personal.',
    'portal_deportista',
    'progreso_desarrollo',
    'member_self_report',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Enviada', 'Evaluada'],
    [
      { key: 'rating1To5', label: 'Valoración general (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'clarityScore', label: 'Claridad de indicaciones (1-5)', type: 'number', unit: '/5' },
      { key: 'feedbackComment', label: '¿Qué te ayudó más o qué ajustarías?', type: 'textarea' },
    ]
  ),
  cap(
    87,
    '9.9',
    'Registro de preguntas frecuentes resueltas',
    'Base de respuestas validadas a dudas recurrentes de clientes sobre rutinas, dolores post-entreno normales y progresión.',
    'FALTANTE',
    'Sin base FAQ del servicio de entrenamiento personal.',
    'cursos',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Publicado'],
    [
      { key: 'question', label: 'Pregunta frecuente', type: 'text', required: true },
      { key: 'validatedAnswer', label: 'Respuesta clara y segura', type: 'textarea', required: true },
    ]
  ),
  cap(
    88,
    '9.9',
    'Mensajes de refuerzo por logros y constancia',
    'Reconocimiento oportuno del entrenador al cumplir rachas semanales o completar bloques planificados.',
    'FALTANTE',
    'Sin flujo de mensajes motivacionales vinculados a cumplimiento real en PT.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    PT_STAFF_ROLES,
    ['Enviado', 'Leído'],
    [
      { key: 'achievementReason', label: 'Motivo de refuerzo', type: 'text', required: true },
      { key: 'messageBody', label: 'Mensaje personalizado del entrenador', type: 'textarea', required: true },
    ]
  ),
  cap(
    89,
    '9.9',
    'Guía de preparación previa a la primera sesión',
    'Checklist simple antes del día 1 (ropa cómoda, botella de agua, llegar 10 min antes, desayuno ligero habitual).',
    'FALTANTE',
    'No existe guía de bienvenida previa a la primera sesión individual.',
    'gimnasio',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Enviado al Alta', 'Confirmado'],
    [
      { key: 'firstSessionDateISO', label: 'Fecha primera sesión', type: 'date', required: true },
      { key: 'essentialsChecklist', label: 'Qué traer y cómo prepararse', type: 'textarea', required: true },
    ]
  ),
  cap(
    90,
    '9.9',
    'Acompañamiento de expectativas realistas por etapa',
    'Encuadre transparente de tiempos reales de adaptación neural, fuerza y hábitos sostenibles sin promesas mágicas.',
    'FALTANTE',
    'Sin herramienta de encuadre de expectativas por etapa del proceso.',
    'portal_deportista',
    'progreso_desarrollo',
    'trainer_client_shared',
    'client_coaching_shared',
    CLIENT_PLUS_PT_ROLES,
    ['Revisado con Cliente'],
    [
      { key: 'stageWindow', label: 'Etapa del proceso', type: 'select', options: ['Semanas 1-4 (Adaptación)', 'Meses 2-3 (Consolidación)', 'Meses 4+ (Progresión Sostenida)'], required: true },
      { key: 'realisticExpectation', label: 'Resultados esperables realistas', type: 'textarea', required: true },
    ]
  ),

  // =========================================================================
  // 9.10 Desarrollo profesional del entrenador (091–100)
  // =========================================================================
  cap(
    91,
    '9.10',
    'Autoevaluación periódica del entrenador',
    'Reflexión estructurada del entrenador sobre puntualidad, claridad didáctica, seguridad y adaptación en sus sesiones.',
    'PARCIAL',
    'Stage3 3.10 cubre autoevaluación de DT de equipos; se extiende a entrenadores personales de sala.',
    'recursos_humanos',
    'progreso_desarrollo',
    'coach_development_private',
    'coach_dev_scoped',
    PT_STAFF_ROLES,
    ['Completada', 'Revisada por Dirección'],
    [
      { key: 'periodLabel', label: 'Período evaluado', type: 'text', required: true, placeholder: '2026-12' },
      { key: 'claritySelfScore', label: 'Claridad de consignas (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'safetySelfScore', label: 'Rigurosidad en seguridad (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'reflectionNote', label: 'Aprendizajes del período', type: 'textarea', required: true },
    ],
    { calculatorKind: 'coach_competency' }
  ),
  cap(
    92,
    '9.10',
    'Observaciones de práctica y mentoría entre colegas',
    'Anotaciones constructivas de pares o coordinación sobre clases/sesiones observadas en sala.',
    'PARCIAL',
    'Stage3 AX-03-095 registra mentoría de DT; falta observación práctica en sala de musculación/PT.',
    'recursos_humanos',
    'progreso_desarrollo',
    'coach_development_private',
    'coach_dev_scoped',
    PT_STAFF_ROLES,
    ['Observado', 'Retroalimentación Compartida'],
    [
      { key: 'observedTrainer', label: 'Entrenador observado', type: 'text', required: true },
      { key: 'strengthsObserved', label: 'Fortalezas en sala', type: 'textarea', required: true },
      { key: 'improvementProposal', label: 'Sugerencia práctica de mejora', type: 'textarea', required: true },
    ]
  ),
  cap(
    93,
    '9.10',
    'Registro de capacitaciones y cursos realizados',
    'Historial de formaciones completadas en fuerza, movilidad, poblaciones especiales y seguridad.',
    'PARCIAL',
    'Stage3 AX-03-094 registra cursos de técnicos; se conecta al legajo de entrenadores personales.',
    'recursos_humanos',
    'progreso_desarrollo',
    'coach_development_private',
    'coach_dev_scoped',
    PT_STAFF_ROLES,
    ['Registrado', 'Validado RRHH'],
    [
      { key: 'courseName', label: 'Curso o capacitación', type: 'text', required: true },
      { key: 'provider', label: 'Institución emisora', type: 'text', required: true },
      { key: 'hoursCount', label: 'Carga horaria', type: 'number', unit: 'hs' },
      { key: 'completedDateISO', label: 'Fecha de finalización', type: 'date', required: true },
    ]
  ),
  cap(
    94,
    '9.10',
    'Seguimiento de certificaciones profesionales y vencimientos',
    'Control de matrícula, título y RCP/primeros auxilios con alerta preventiva de renovación.',
    'PARCIAL',
    'HRModule.tsx evalúa vencimientos de certificaciones en RRHH; falta vista y alerta específica PT.',
    'recursos_humanos',
    'progreso_desarrollo',
    'coach_development_private',
    'coach_dev_scoped',
    PT_STAFF_ROLES,
    ['Vigente', 'Próxima a Vencer', 'Vencida'],
    [
      { key: 'credentialName', label: 'Certificación (ej. RCP / Profesorado / NSCA)', type: 'text', required: true },
      { key: 'licenseCode', label: 'Número de matrícula/certificado', type: 'text', required: true },
      { key: 'expiryDateISO', label: 'Fecha de vencimiento', type: 'date', required: true },
    ]
  ),
  cap(
    95,
    '9.10',
    'Indicadores de satisfacción recibida por entrenador',
    'Consolidado promedio de encuestas de clientes asignados al profesional (CSAT 1-5) sin exponer datos sensibles.',
    'PARCIAL',
    'Stage8 AX-08-073 evalúa instructores por turno; falta tablero de satisfacción por cartera PT.',
    'recursos_humanos',
    'progreso_desarrollo',
    'leadership_coaching_review',
    'leadership_review',
    PT_STAFF_ROLES,
    ['Calculado', 'Revisado'],
    [
      { key: 'avgCsat', label: 'Promedio CSAT clientes (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'responsesCount', label: 'Encuestas contabilizadas', type: 'number', required: true },
      { key: 'retentionRatePct', label: 'Continuidad de cartera (%)', type: 'number', unit: '%' },
    ],
    { calculatorKind: 'coach_competency' }
  ),
  cap(
    96,
    '9.10',
    'Metas de mejora técnica y comunicación del profesional',
    'Objetivos trimestrales personales en conducción de sala, escucha activa y seguimiento remoto.',
    'FALTANTE',
    'No existían metas trimestrales de mejora técnica/comunicacional para entrenadores personales.',
    'recursos_humanos',
    'progreso_desarrollo',
    'coach_development_private',
    'coach_dev_scoped',
    PT_STAFF_ROLES,
    ['Definida', 'En Progreso', 'Lograda'],
    [
      { key: 'goalTitle', label: 'Meta profesional trimestral', type: 'text', required: true },
      { key: 'targetQuarter', label: 'Trimestre', type: 'text', placeholder: 'Q1 2027', required: true },
      { key: 'evidenceMetric', label: 'Indicador de cumplimiento', type: 'text', required: true },
    ]
  ),
  cap(
    97,
    '9.10',
    'Biblioteca interna de buenas prácticas del equipo',
    'Repositorio interno institucional de protocolos de bienvenida, correcciones efectivas y manejo de sala.',
    'FALTANTE',
    'Sin repositorio interno de buenas prácticas pedagógicas para entrenadores de gimnasio.',
    'gimnasio',
    'progreso_desarrollo',
    'trainer_private_library',
    'trainer_private_notes',
    PT_STAFF_ROLES,
    ['Publicada en Equipo', 'Destacada'],
    [
      { key: 'practiceTitle', label: 'Buena práctica documentada', type: 'text', required: true },
      { key: 'categoryTag', label: 'Categoría', type: 'select', options: ['Primera Sesión', 'Corrección Técnica', 'Retención Remota', 'Seguridad en Sala'] },
      { key: 'practiceDetail', label: 'Paso a paso operativo', type: 'textarea', required: true },
    ]
  ),
  cap(
    98,
    '9.10',
    'Plan de capacitación y especialización del entrenador',
    'Hoja de ruta formativa semestral aprobada por coordinación/dirección con presupuesto o becas internas.',
    'PARCIAL',
    'Stage3 AX-03-099 define plan de crecimiento del DT; se adapta a especialidades PT y gimnasio.',
    'recursos_humanos',
    'progreso_desarrollo',
    'leadership_coaching_review',
    'leadership_review',
    PT_STAFF_ROLES,
    ['Propuesto', 'Aprobado por Dirección', 'En Curso'],
    [
      { key: 'specializationArea', label: 'Área de especialización', type: 'select', options: ['Fuerza & Hipertrofia', 'Adulto Mayor', 'Coaching Remoto', 'Control Motor'], required: true },
      { key: 'plannedCourses', label: 'Actividades formativas previstas', type: 'textarea', required: true },
      { key: 'targetCompletionDateISO', label: 'Fecha objetivo', type: 'date' },
    ],
    { requiresLeadershipApproval: true }
  ),
  cap(
    99,
    '9.10',
    'Seguimiento de competencias del entrenador',
    'Matriz determinística 1-5 en 4 pilares: técnica, programación individual, comunicación y seguridad operativa.',
    'FALTANTE',
    'No existe rúbrica de 4 competencias clave específica para entrenadores personales.',
    'recursos_humanos',
    'progreso_desarrollo',
    'leadership_coaching_review',
    'leadership_review',
    PT_STAFF_ROLES,
    ['Evaluado', 'Cerrado'],
    [
      { key: 'techniqueScore', label: 'Dominio Técnico (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'programmingScore', label: 'Programación Individual (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'communicationScore', label: 'Comunicación y Empatía (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'safetyScore', label: 'Seguridad y Alcance No Clínico (1-5)', type: 'number', unit: '/5', required: true },
    ],
    { calculatorKind: 'coach_competency', requiresLeadershipApproval: true }
  ),
  cap(
    100,
    '9.10',
    'Resumen de desarrollo profesional para dirección',
    'Informe consolidado de competencias, cursos vigentes, satisfacción de cartera y cierre mensual para gerencia.',
    'PARCIAL',
    'Stage3 AX-03-100 y Stage8 AX-08-100 reportan a dirección; falta consolidado específico de desarrollo PT.',
    'reportes',
    'progreso_desarrollo',
    'leadership_coaching_review',
    'leadership_review',
    LEADERSHIP_ROLES,
    ['Borrador', 'Aprobado y Bloqueado'],
    [
      { key: 'periodLabel', label: 'Período consolidado', type: 'text', required: true },
      { key: 'teamCompetencyAvg', label: 'Promedio competencias equipo (1-5)', type: 'number', unit: '/5', required: true },
      { key: 'certificationsValidPct', label: 'Certificaciones al día (%)', type: 'number', unit: '%', required: true },
      { key: 'executiveSummary', label: 'Resumen y prioridades para próximo trimestre', type: 'textarea', required: true },
    ],
    { requiresLeadershipApproval: true, calculatorKind: 'coach_competency' }
  ),
];

export function getStage9Capability(code?: string): Ax09CapabilityProfile | undefined {
  if (!code) return undefined;
  return ATHLONIX_STAGE9_CAPABILITIES.find((c) => c.code === code.trim().toUpperCase());
}

export function getStage9AuditSummary(): {
  total: number;
  existente: number;
  parcial: number;
  faltante: number;
} {
  let existente = 0;
  let parcial = 0;
  let faltante = 0;
  for (const c of ATHLONIX_STAGE9_CAPABILITIES) {
    if (c.auditBaseline === 'EXISTENTE') existente += 1;
    else if (c.auditBaseline === 'PARCIAL') parcial += 1;
    else faltante += 1;
  }
  return {
    total: ATHLONIX_STAGE9_CAPABILITIES.length,
    existente,
    parcial,
    faltante,
  };
}
