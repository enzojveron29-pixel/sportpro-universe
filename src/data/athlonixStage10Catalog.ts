import type { SportProRole } from '../types/sportpro.ts';

export type Ax10CategoryId =
  | '10.1'
  | '10.2'
  | '10.3'
  | '10.4'
  | '10.5'
  | '10.6'
  | '10.7'
  | '10.8'
  | '10.9'
  | '10.10';

export type Ax10AuditStatus = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type Stage10PrivacyTier =
  | 'studio_member_shared'
  | 'instructor_private_notes'
  | 'equipment_hygiene_ops'
  | 'coach_dev_scoped'
  | 'studio_leadership_private';

export type Stage10ProtectionLevel =
  | 'studio_shared'
  | 'instructor_notes'
  | 'studio_ops_hygiene'
  | 'instructor_dev'
  | 'leadership_executive';

export type Stage10CalculatorKind =
  | 'pilates_yoga_builder'
  | 'indoor_cycling'
  | 'functional_circuit'
  | 'dance_choreo'
  | 'substitute_waitlist'
  | 'studio_profitability'
  | 'room_layout_capacity'
  | 'none';

export type Stage10FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'checkbox'
  | 'date'
  | 'time';

export interface Ax10FieldDef {
  key: string;
  label: string;
  type: Stage10FieldType;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  unit?: string;
}

export interface Ax10CapabilityProfile {
  number: number;
  code: string;
  categoryId: Ax10CategoryId;
  categoryTitle: string;
  title: string;
  description: string;
  auditBaseline: Ax10AuditStatus;
  auditEvidence: string;
  hostModuleId: string;
  hostTab: string;
  allowedRoles: SportProRole[];
  privacyTier: Stage10PrivacyTier;
  protectionLevel: Stage10ProtectionLevel;
  requiresLeadershipApproval?: boolean;
  requiresMinorConsentCheck?: boolean;
  requiresHealthReferralIfFlagged?: boolean;
  lockable: boolean;
  supportsBatch?: boolean;
  calculatorKind: Stage10CalculatorKind;
  workflowStates: string[];
  fields: Ax10FieldDef[];
}

export interface Ax10CategoryMeta {
  id: Ax10CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  hostModules: string[];
  accentHex: string;
}

export const STAGE10_NON_CLINICAL_BOUNDARY_NOTICE =
  'Módulo de Pilates, Yoga, Ciclismo Indoor, Funcional en Grupo, Ritmos y Gestión de Estudios ATHLONIX. No emite diagnósticos médicos, tratamientos kinésicos, rehabilitación terapéutica ni recomendaciones clínicas automáticas. Ante molestias o restricciones físicas declaradas, se limita a adaptar o pausar el ejercicio y sugerir consulta con un profesional de Salud habilitado.';

export const STAGE10_LOCAL_ANALYTICS_NOTICE =
  'Motor determinístico local para secuencias de Pilates/Yoga, perfiles de ciclismo indoor por %FTP/RPM, circuitos funcionales y rotación, coreografías en bloques de 8/32 tiempos, mapas de sala, reemplazos de instructores y rentabilidad por formato en ARS$. Cero APIs pagas de IA.';

export interface Stage10PilatesRepertoireEntry {
  id: string;
  name: string;
  apparatus: 'Mat' | 'Reformer' | 'Cadillac' | 'Props';
  defaultSprings: string;
  level: 'Inicial' | 'Intermedio' | 'Avanzado';
  posturalGoal: string;
  propOption: string;
  durationMin: number;
}

export const STAGE10_PILATES_REPERTOIRE: Stage10PilatesRepertoireEntry[] = [
  {
    id: 'pil_hundred',
    name: 'The Hundred (Cien)',
    apparatus: 'Mat',
    defaultSprings: 'Peso corporal / Aro mágico',
    level: 'Inicial',
    posturalGoal: 'Control abdominal profundo y estabilidad cervical',
    propOption: 'Pelota blanda entre rodillas o piernas a 90°',
    durationMin: 4,
  },
  {
    id: 'pil_footwork',
    name: 'Footwork Series',
    apparatus: 'Reformer',
    defaultSprings: '2 Rojos + 1 Azul (Media-Alta)',
    level: 'Inicial',
    posturalGoal: 'Alineación de tobillo-rodilla-cadera y empuje simétrico',
    propOption: 'Caja corta o almohadilla cervical plana',
    durationMin: 6,
  },
  {
    id: 'pil_leg_circles',
    name: 'Leg Circles & Frog en Correas',
    apparatus: 'Reformer',
    defaultSprings: '2 Rojos (Media)',
    level: 'Intermedio',
    posturalGoal: 'Estabilidad pélvica neutra y movilidad de cadera',
    propOption: 'Banda elástica suave si no hay Reformer',
    durationMin: 6,
  },
  {
    id: 'pil_long_stretch',
    name: 'Long Stretch / Elephant',
    apparatus: 'Reformer',
    defaultSprings: '1 Rojo + 1 Amarillo (Control Core)',
    level: 'Avanzado',
    posturalGoal: 'Integración escapular y cadena anterior',
    propOption: 'Bloques bajo manos en versión Mat',
    durationMin: 5,
  },
  {
    id: 'pil_roll_down_bar',
    name: 'Roll Down con Barra',
    apparatus: 'Cadillac',
    defaultSprings: '2 Resortes Largos Medios desde arriba',
    level: 'Inicial',
    posturalGoal: 'Articulación vertebral segmentaria y descarga lumbar',
    propOption: 'Banda larga anclada en versión Mat',
    durationMin: 5,
  },
  {
    id: 'pil_push_through',
    name: 'Swan / Push-Through Sentado',
    apparatus: 'Cadillac',
    defaultSprings: '1 Resorte Azul desde abajo con correa de seguridad',
    level: 'Intermedio',
    posturalGoal: 'Extensión torácica suave y movilidad escapular',
    propOption: 'Pelota Fitball o rodillo foam en colchoneta',
    durationMin: 6,
  },
  {
    id: 'pil_magic_ring',
    name: 'Aducción y Rotación con Aro Mágico',
    apparatus: 'Props',
    defaultSprings: 'Tensión progresiva de aro / banda media',
    level: 'Inicial',
    posturalGoal: 'Estabilidad de cintura pélvica y simetría postural',
    propOption: 'Aro de Pilates o pelota de 25 cm',
    durationMin: 5,
  },
];

export interface Stage10YogaAsanaEntry {
  id: string;
  name: string;
  style: 'Hatha' | 'Vinyasa' | 'Yin / Restaurativo' | 'Yoga en Silla';
  level: 'Inicial' | 'Intermedio' | 'Avanzado';
  transitionCue: string;
  propSupport: string;
  breathPattern: string;
  holdSec: number;
}

export const STAGE10_YOGA_ASANAS: Stage10YogaAsanaEntry[] = [
  {
    id: 'yog_cat_cow',
    name: 'Marjaryasana - Bitilasana (Gato-Vaca)',
    style: 'Hatha',
    level: 'Inicial',
    transitionCue: 'Inhalar al abrir el pecho, exhalar redondeando columna',
    propSupport: 'Manta doblada bajo rodillas o versión sentado en silla',
    breathPattern: '4s inhalar / 4s exhalar nasal',
    holdSec: 120,
  },
  {
    id: 'yog_surya_a',
    name: 'Surya Namaskar A Adaptado',
    style: 'Vinyasa',
    level: 'Intermedio',
    transitionCue: 'Tadasana -> Urdhva Hastasana -> Ardha Uttanasana -> Plancha alta',
    propSupport: 'Dos bloques altos al frente del mat para manos',
    breathPattern: '1 respiración por transición fluida',
    holdSec: 240,
  },
  {
    id: 'yog_virabhadrasana_2',
    name: 'Virabhadrasana II (Guerrero II)',
    style: 'Vinyasa',
    level: 'Inicial',
    transitionCue: 'Desde perro abajo paso suave hacia delante alineando talón-arco',
    propSupport: 'Silla debajo del muslo delantero para reducir fatiga',
    breathPattern: '5 respiraciones estables',
    holdSec: 150,
  },
  {
    id: 'yog_vrksasana',
    name: 'Vrksasana (Árbol de Equilibrio)',
    style: 'Hatha',
    level: 'Inicial',
    transitionCue: 'Enraizar pie de base antes de elevar planta a pantorrilla o muslo',
    propSupport: 'Apoyo lateral cercano a pared o respaldo de silla',
    breathPattern: '4s inhalar / 6s exhalar focalizando drishti',
    holdSec: 120,
  },
  {
    id: 'yog_chair_twist',
    name: 'Torsión Suave en Silla (Bharadvajasana Silla)',
    style: 'Yoga en Silla',
    level: 'Inicial',
    transitionCue: 'Crecer desde coronilla al inhalar y rotar dorsal al exhalar',
    propSupport: 'Silla estable sin ruedas + bloque bajo pies si no llegan al piso',
    breathPattern: '4s inhalar / 5s exhalar sin forzar cuello',
    holdSec: 150,
  },
  {
    id: 'yog_supta_baddha',
    name: 'Supta Baddha Konasana con Bolster',
    style: 'Yin / Restaurativo',
    level: 'Inicial',
    transitionCue: 'Recostarse lentamente sobre bolster longitudinal y soltar hombros',
    propSupport: '1 bolster dorsal + 2 bloques bajo muslos + correa suave',
    breathPattern: 'Respiración abdominal lenta 4-6 segundos',
    holdSec: 300,
  },
  {
    id: 'yog_savasana',
    name: 'Savasana Guiado de Cierre',
    style: 'Yin / Restaurativo',
    level: 'Inicial',
    transitionCue: 'Escaneo corporal descendente sin esfuerzo de control respiratorio',
    propSupport: 'Rodillo o manta enrollada bajo rodillas',
    breathPattern: 'Respiración espontánea y natural',
    holdSec: 360,
  },
];

export interface Stage10CyclingProfileTemplate {
  id: string;
  name: string;
  routeStyle: 'Llano / Cadencia' | 'Montaña / Fuerza' | 'Intervalos HIIT' | 'Temática Musical';
  blocks: Array<{
    label: string;
    durationMin: number;
    targetRpm: string;
    ftpZone: string;
    rpeTarget: number;
    resistanceHint: string;
  }>;
}

export const STAGE10_CYCLING_PROFILES: Stage10CyclingProfileTemplate[] = [
  {
    id: 'cyc_endurance_mix',
    name: 'Ruta Costera 45m · Cadencia & Subidas Progresivas',
    routeStyle: 'Llano / Cadencia',
    blocks: [
      { label: 'Entrada en Calor', durationMin: 8, targetRpm: '85-95 RPM', ftpZone: 'Z1-Z2 (55-68%)', rpeTarget: 4, resistanceHint: 'Ligera fluida' },
      { label: 'Llano Sostenido', durationMin: 12, targetRpm: '90-100 RPM', ftpZone: 'Z3 Tempo (76-85%)', rpeTarget: 6, resistanceHint: 'Media constante' },
      { label: 'Puerto Corto 4%', durationMin: 10, targetRpm: '65-75 RPM', ftpZone: 'Z4 Umbral (90-100%)', rpeTarget: 8, resistanceHint: 'Carga alta sentado/parado' },
      { label: 'Sprints Controlados', durationMin: 9, targetRpm: '100-112 RPM', ftpZone: 'Z5 VO2 (106-115%)', rpeTarget: 9, resistanceHint: '30s rápido / 60s suave' },
      { label: 'Vuelta a la Calma', durationMin: 6, targetRpm: '75-85 RPM', ftpZone: 'Z1 (<55%)', rpeTarget: 3, resistanceHint: 'Mínima + estiramiento' },
    ],
  },
  {
    id: 'cyc_alpine_climb',
    name: 'Ascenso Alpino 50m · Fuerza Resistencia',
    routeStyle: 'Montaña / Fuerza',
    blocks: [
      { label: 'Activación Progresiva', durationMin: 8, targetRpm: '80-90 RPM', ftpZone: 'Z2 (65%)', rpeTarget: 4, resistanceHint: 'Subir 1/4 giro cada 2 min' },
      { label: 'Rampa 6% Sentado', durationMin: 14, targetRpm: '62-70 RPM', ftpZone: 'Z3-Z4 (85-95%)', rpeTarget: 7, resistanceHint: 'Alta controlada sin rebotes' },
      { label: 'Ataques en Montaña', durationMin: 12, targetRpm: '68-78 RPM', ftpZone: 'Z4-Z5 (95-110%)', rpeTarget: 8, resistanceHint: 'Alternar 2m parado / 2m sentado' },
      { label: 'Descenso Cadencia', durationMin: 10, targetRpm: '92-102 RPM', ftpZone: 'Z2-Z3 (70-80%)', rpeTarget: 5, resistanceHint: 'Fluida sin perder tensión' },
      { label: 'Desaceleración', durationMin: 6, targetRpm: '75-80 RPM', ftpZone: 'Z1 (<55%)', rpeTarget: 2, resistanceHint: 'Descarga gradual' },
    ],
  },
];

export interface Stage10FunctionalStationEntry {
  id: string;
  name: string;
  pattern: string;
  defaultEquipment: string;
  quickSubstitute: string;
  beginnerOption: string;
  advancedOption: string;
  minSpaceM2: number;
}

export const STAGE10_FUNCTIONAL_STATIONS: Stage10FunctionalStationEntry[] = [
  {
    id: 'fn_kb_swing',
    name: 'Kettlebell Swing Ruso',
    pattern: 'Bisagra de Cadera',
    defaultEquipment: 'Kettlebell 12-16 kg',
    quickSubstitute: 'Peso muerto con mancuernas o banda pesada',
    beginnerOption: 'Kettlebell 8 kg o bisagra sin carga',
    advancedOption: 'Kettlebell 20-24 kg a ritmo continuo',
    minSpaceM2: 4.5,
  },
  {
    id: 'fn_sled_or_trx',
    name: 'Remo en TRX / Anillas',
    pattern: 'Tracción Horizontal',
    defaultEquipment: 'Banda suspensión TRX',
    quickSubstitute: 'Remo inclinado con mancuernas o barra',
    beginnerOption: 'Ángulo alto 60° pies cómodos',
    advancedOption: 'Ángulo horizontal 30° con pausa isométrica',
    minSpaceM2: 3.5,
  },
  {
    id: 'fn_box_step',
    name: 'Subidas al Cajón / Step',
    pattern: 'Dominante de Rodilla',
    defaultEquipment: 'Cajón pliométrico 40-50 cm',
    quickSubstitute: 'Estocadas alternadas en el lugar',
    beginnerOption: 'Step bajo 20-30 cm paso controlado',
    advancedOption: 'Cajón 50 cm con carga frontal',
    minSpaceM2: 3.5,
  },
  {
    id: 'fn_battle_rope',
    name: 'Soga Ondulatoria / Battle Rope',
    pattern: 'Metabólico Tren Superior',
    defaultEquipment: 'Soga 12 m anclada',
    quickSubstitute: 'Shadow boxing rápido o skipping en colchoneta',
    beginnerOption: 'Ondas alternadas 20s suaves',
    advancedOption: 'Dobles slams continuos con sentadilla',
    minSpaceM2: 6.0,
  },
  {
    id: 'fn_core_pallof',
    name: 'Plancha con Toque de Hombros / Pallof',
    pattern: 'Core y Antirotación',
    defaultEquipment: 'Colchoneta + banda media',
    quickSubstitute: 'Dead bug controlado en colchoneta',
    beginnerOption: 'Plancha inclinada con apoyo en cajón',
    advancedOption: 'Plancha con desplazamiento lateral con banda',
    minSpaceM2: 3.5,
  },
];

export const STAGE10_DANCE_FORMATS = [
  'Ritmos Latinos / Mix Urbano',
  'Zumba & Cardio Dance',
  'Step Coreográfico',
  'Aero-Box Rítmico',
  'Muestra de Ciclo / Coreografía Grupal',
] as const;

export const STAGE10_STUDIO_LAYOUT_STANDARDS = [
  { id: 'pilates_mat', label: 'Sala Pilates Mat / Yoga', m2PerPerson: 3.6, defaultEquip: 'Mats + Bloques + Aros' },
  { id: 'pilates_reformer', label: 'Estudio Reformer / Cadillac', m2PerPerson: 6.2, defaultEquip: 'Reformers + 1 Cadillac' },
  { id: 'indoor_cycling', label: 'Sala Ciclismo Indoor', m2PerPerson: 2.8, defaultEquip: 'Bicicletas de Ciclo + Ventilación' },
  { id: 'functional_box', label: 'Zona Funcional Grupal', m2PerPerson: 4.5, defaultEquip: 'Estaciones, TRX, KBs y Cajones' },
  { id: 'dance_studio', label: 'Salón de Ritmos y Danza', m2PerPerson: 3.2, defaultEquip: 'Espejos, Audio 32-count, Piso flotante' },
] as const;

export const ATHLONIX_STAGE10_CATEGORIES: Ax10CategoryMeta[] = [
  {
    id: '10.1',
    title: '10.1 Pilates y control postural',
    shortTitle: 'Pilates & Postura',
    description: 'Mat, Reformer, Cadillac, configuración de resortes, variantes por nivel, preparación articular, props y evolución no diagnóstica.',
    hostModules: ['gimnasio', 'entrenamientos', 'planificaciones', 'ejercicios'],
    accentHex: '#3B7DDD',
  },
  {
    id: '10.2',
    title: '10.2 Yoga y movimiento consciente',
    shortTitle: 'Yoga & Movilidad',
    description: 'Estilos, asanas, transiciones, respiración consciente no clínica, bloques/correas, Yoga en silla, Savasana y diario de práctica.',
    hostModules: ['gimnasio', 'entrenamientos', 'planificaciones', 'ejercicios', 'portal_deportista'],
    accentHex: '#2E8B6D',
  },
  {
    id: '10.3',
    title: '10.3 Ciclismo indoor',
    shortTitle: 'Ciclismo Indoor',
    description: 'Bloques por intensidad (%FTP/RPM), rutas simuladas, playlists sincronizadas, asignación y ajuste de bici, mantenimiento y RPE.',
    hostModules: ['gimnasio', 'smart_gym', 'musica', 'turnos'],
    accentHex: '#C96846',
  },
  {
    id: '10.4',
    title: '10.4 Entrenamiento funcional en grupo',
    shortTitle: 'Funcional Grupo',
    description: 'Circuitos por estaciones, rotación de participantes, escalado por nivel, sustituciones por material, timer integrado y seguridad espacial.',
    hostModules: ['entrenamientos', 'planificaciones', 'gimnasio', 'musica'],
    accentHex: '#C83246',
  },
  {
    id: '10.5',
    title: '10.5 Danza fitness y ritmos',
    shortTitle: 'Danza & Ritmos',
    description: 'Coreografías por dificultad, tramos musicales de 8/32 tiempos, derechos musicales, pasos básicos, muestras de cierre e impacto.',
    hostModules: ['ejercicios', 'musica', 'eventos', 'planificaciones'],
    accentHex: '#B54B74',
  },
  {
    id: '10.6',
    title: '10.6 Programación de instructores',
    shortTitle: 'Instructores',
    description: 'Grilla maestra por sala, suplencias, traspaso de plan, banco de clases backup, evaluación de dictado, observación y topes horarios.',
    hostModules: ['turnos', 'recursos_humanos', 'gimnasio', 'cursos'],
    accentHex: '#6E5DC6',
  },
  {
    id: '10.7',
    title: '10.7 Experiencia y niveles de participantes',
    shortTitle: 'Experiencia & Niveles',
    description: 'Inscripción por nivel técnico, prueba de familiarización, guía de primera clase, constancia, preferencias y alternativas ante cupo lleno.',
    hostModules: ['turnos', 'portal_deportista', 'documentos', 'encuestas'],
    accentHex: '#2B8499',
  },
  {
    id: '10.8',
    title: '10.8 Salas y materiales específicos',
    shortTitle: 'Salas & Props',
    description: 'Mapas de mats y bicis, inventario de props Pilates, almacenamiento de bloques/bandas, higiene compartida, desgaste e inspección de cierre.',
    hostModules: ['instalaciones', 'inventario', 'smart_gym', 'gimnasio'],
    accentHex: '#C68A32',
  },
  {
    id: '10.9',
    title: '10.9 Talleres y experiencias especiales',
    shortTitle: 'Talleres & Retiros',
    description: 'Masterclasses con invitados, talleres intensivos, cupos por nivel, retiros de Yoga, jornadas de movilidad, Open House y certificados.',
    hostModules: ['eventos', 'documentos', 'encuestas', 'gimnasio'],
    accentHex: '#735EC2',
  },
  {
    id: '10.10',
    title: '10.10 Gestión del estudio',
    shortTitle: 'Gestión Estudio',
    description: 'Ocupación por disciplina, cancelaciones por franja, retención y rentabilidad por formato (ARS$), lista de espera y reporte semanal.',
    hostModules: ['gimnasio', 'reportes', 'analitica_avanzada', 'turnos'],
    accentHex: '#2B8499',
  },
];

const STAFF_ROLES_WRITE: SportProRole[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
  'Profesor',
  'Entrenador',
  'Preparador Físico',
  'Director Técnico (DT)',
];

const LEADERSHIP_ROLES_WRITE: SportProRole[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const MEMBER_SHARED_ROLES: SportProRole[] = [
  ...STAFF_ROLES_WRITE,
  'Atleta/Deportista',
  'Cliente',
  'Alumno',
];

interface RawCapSeed {
  number: number;
  categoryId: Ax10CategoryId;
  title: string;
  description: string;
  auditBaseline: Ax10AuditStatus;
  auditEvidence: string;
  hostModuleId: string;
  hostTab: string;
  privacyTier?: Stage10PrivacyTier;
  protectionLevel?: Stage10ProtectionLevel;
  calculatorKind?: Stage10CalculatorKind;
  requiresLeadershipApproval?: boolean;
  requiresMinorConsentCheck?: boolean;
  requiresHealthReferralIfFlagged?: boolean;
  supportsBatch?: boolean;
  extraFields?: Ax10FieldDef[];
}

const RAW_STAGE10_SEEDS: RawCapSeed[] = [
  // ── 10.1 Pilates y control postural (AX-10-001 .. AX-10-010) ────────────────────────
  {
    number: 1,
    categoryId: '10.1',
    title: 'Secuencias de Pilates Mat',
    description: 'Diseño secuencial de bloques de Pilates en colchoneta con progresión respiratoria, orden de ejercicios, duración y variantes por nivel.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe diseñador específico de secuencias de Pilates Mat en planificaciones ni gimnasio.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    supportsBatch: true,
    extraFields: [
      { key: 'apparatus', label: 'Formato', type: 'select', options: ['Mat Clásico', 'Mat con Props', 'Mat Fluido'], required: true },
      { key: 'level', label: 'Nivel sugerido', type: 'select', options: ['Inicial', 'Intermedio', 'Avanzado'], required: true },
      { key: 'sequenceList', label: 'Orden de ejercicios Mat', type: 'textarea', placeholder: 'Hundred · Roll Up · Single Leg Circle · Spine Stretch...' },
      { key: 'durationMin', label: 'Duración total (min)', type: 'number', unit: 'min' },
    ],
  },
  {
    number: 2,
    categoryId: '10.1',
    title: 'Clases en Reformer',
    description: 'Planificación de clases grupales en Reformer con cantidad de carros, posición de barra, correas y transiciones de bajo tiempo muerto.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Solo existe gestión genérica de máquinas en smart_gym sin protocolo de Reformer.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'reformerCount', label: 'Cantidad de Reformers activos', type: 'number', required: true },
      { key: 'footbarPosition', label: 'Posición barra de pies', type: 'select', options: ['Alta', 'Media', 'Baja', 'Plana'], required: true },
      { key: 'blocksSummary', label: 'Bloques en Reformer', type: 'textarea', placeholder: 'Footwork · Abdominales en correas · Brazos sentado...' },
    ],
  },
  {
    number: 3,
    categoryId: '10.1',
    title: 'Estaciones en Cadillac',
    description: 'Organización de estaciones individuales o en circuito corto con Cadillac (barra push-through, trapecio y roll-down bar).',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin módulo ni plantilla de estaciones Cadillac en inventario o entrenamientos.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'cadillacAnchor', label: 'Anclaje y elemento', type: 'select', options: ['Push-Through desde arriba', 'Push-Through desde abajo + correa', 'Roll-Down Bar', 'Leg Springs'], required: true },
      { key: 'safetyCheck', label: 'Correa de seguridad verificada', type: 'checkbox' },
    ],
  },
  {
    number: 4,
    categoryId: '10.1',
    title: 'Configuración de resortes por aparato',
    description: 'Tabla determinística de colores y tensiones de resortes por ejercicio, altura/nivel del participante y aparato.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe selector de resortes ni equivalencia de tensiones en el proyecto.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    supportsBatch: true,
    extraFields: [
      { key: 'apparatusModel', label: 'Aparato', type: 'select', options: ['Reformer', 'Cadillac', 'Wunda Chair'], required: true },
      { key: 'springCombo', label: 'Combinación de resortes', type: 'text', placeholder: 'Ej. 2 Rojos + 1 Azul', required: true },
      { key: 'tensionPurpose', label: 'Intención de carga', type: 'select', options: ['Asistencia / Control', 'Carga Media Equilibrada', 'Resistencia Tren Inferior'], required: true },
    ],
  },
  {
    number: 5,
    categoryId: '10.1',
    title: 'Variantes por nivel en Pilates',
    description: 'Matriz práctica de regresiones y progresiones de un mismo ejercicio de Pilates para convivir distintos niveles en clase grupal.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'ExerciseLibraryStudio soporta variantes genéricas pero sin escala de 3 niveles de Pilates.',
    hostModuleId: 'ejercicios',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'baseExercise', label: 'Ejercicio base', type: 'text', required: true },
      { key: 'regressionText', label: 'Variante Inicial (Regresión)', type: 'text', required: true },
      { key: 'progressionText', label: 'Variante Avanzada (Progresión)', type: 'text', required: true },
    ],
  },
  {
    number: 6,
    categoryId: '10.1',
    title: 'Objetivos de postura y movilidad',
    description: 'Registro de objetivos funcionales no diagnósticos (alineación consciente, movilidad torácica, control lumbar) con salvaguardas frente a molestias.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-04-041..050 cubre movilidad genérica; faltan metas posturales orientadas a estudio Pilates sin diagnóstico.',
    hostModuleId: 'planificaciones',
    hostTab: 'estudio_ax10',
    requiresHealthReferralIfFlagged: true,
    extraFields: [
      { key: 'posturalGoal', label: 'Foco postural no diagnóstico', type: 'select', options: ['Movilidad torácica y hombros', 'Control pélvico neutro', 'Elongación cadena posterior', 'Equilibrio y alineación de pie'], required: true },
      { key: 'discomfortFlag', label: 'Participante declara molestia que requiere ajuste', type: 'checkbox' },
      { key: 'practiceNotes', label: 'Pautas de ejecución cómoda', type: 'textarea' },
    ],
  },
  {
    number: 7,
    categoryId: '10.1',
    title: 'Preparación articular inicial',
    description: 'Rutina breve de 5 a 10 minutos de activación respiratoria, movilidad cervical-escapular y pélvica previa al trabajo central.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SessionBuilderTab permite bloque de entrada en calor sin protocolo específico de preparación articular Pilates.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'warmupMin', label: 'Duración preparación (min)', type: 'number', unit: 'min', required: true },
      { key: 'jointFocus', label: 'Zonas articuladas', type: 'text', placeholder: 'Columna torácica, caderas, escápulas y tobillos', required: true },
    ],
  },
  {
    number: 8,
    categoryId: '10.1',
    title: 'Progresión de repertorio Pilates',
    description: 'Planilla de avance multi-semana del repertorio dominado por grupo o alumno desde fundamentos hasta secuencias intermedias/avanzadas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin historial de repertorio Pilates dominado por ciclo.',
    hostModuleId: 'planificaciones',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'cycleWeeks', label: 'Semanas del ciclo', type: 'number', unit: 'sem', required: true },
      { key: 'masteredPercent', label: 'Dominio actual del repertorio (%)', type: 'number', unit: '%' },
      { key: 'nextRepertoireStep', label: 'Próximo bloque a incorporar', type: 'text' },
    ],
  },
  {
    number: 9,
    categoryId: '10.1',
    title: 'Adaptación con props: pelota, aro y banda',
    description: 'Sustituciones y asistencias usando fitball, softball 25 cm, aro mágico y bandas elásticas para ajustar dificultad o reemplazo de máquina.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe guía estructurada de props Pilates en biblioteca de ejercicios.',
    hostModuleId: 'ejercicios',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'propType', label: 'Prop principal', type: 'select', options: ['Aro Mágico', 'Pelota Soft 25 cm', 'Fitball 65 cm', 'Banda Elástica', 'Rodillo Foam'], required: true },
      { key: 'adaptationRole', label: 'Función del prop', type: 'select', options: ['Asistencia postural', 'Mayor desafío de estabilidad', 'Reemplazo de aparato'], required: true },
    ],
  },
  {
    number: 10,
    categoryId: '10.1',
    title: 'Informe de evolución de práctica individual',
    description: 'Resumen claro de constancia, control técnico percibido y logros en postura/movilidad de práctica compartible con el socio.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Stage9 emite progreso PT de fuerza; faltaba informe específico de práctica Pilates/Postura.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    requiresMinorConsentCheck: true,
    extraFields: [
      { key: 'sessionsCompleted', label: 'Clases completadas en ciclo', type: 'number', required: true },
      { key: 'controlScore', label: 'Control técnico observado (1-10)', type: 'number' },
      { key: 'memberSummary', label: 'Síntesis para el participante', type: 'textarea', required: true },
    ],
  },

  // ── 10.2 Yoga y movimiento consciente (AX-10-011 .. AX-10-020) ──────────────────────
  {
    number: 11,
    categoryId: '10.2',
    title: 'Planificador por estilo de Yoga',
    description: 'Estructura de clase diferenciada por Hatha, Vinyasa, Ashtanga adaptado, Yin/Restaurativo o Yoga en Silla con ritmo y tiempos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe planificador por estilos de Yoga en entrenamientos ni planificaciones.',
    hostModuleId: 'planificaciones',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'yogaStyle', label: 'Estilo de Yoga', type: 'select', options: ['Hatha', 'Vinyasa Fluido', 'Yin / Restaurativo', 'Yoga en Silla', 'Movilidad Consciente'], required: true },
      { key: 'sessionPace', label: 'Ritmo de clase', type: 'select', options: ['Suave / Pausado', 'Moderado Fluido', 'Dinámico'], required: true },
      { key: 'durationMin', label: 'Duración total (min)', type: 'number', unit: 'min' },
    ],
  },
  {
    number: 12,
    categoryId: '10.2',
    title: 'Secuencia de asanas por clase',
    description: 'Constructor ordenado de posturas con tiempo de permanencia en segundos, simetría derecha/izquierda y pico de la práctica.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin secuenciador de asanas ni tiempos de permanencia en biblioteca.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    supportsBatch: true,
    extraFields: [
      { key: 'peakAsana', label: 'Postura eje / pico', type: 'text', required: true },
      { key: 'asanaSequence', label: 'Lista de asanas en orden', type: 'textarea', required: true },
      { key: 'holdSecondsAvg', label: 'Permanencia promedio (seg)', type: 'number', unit: 's' },
    ],
  },
  {
    number: 13,
    categoryId: '10.2',
    title: 'Biblioteca de transiciones fluidas',
    description: 'Enlaces seguros y fluidos entre posturas de pie, suelo y equilibrio con indicaciones verbales claras.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No hay registro de enlaces o transiciones entre posturas en ExerciseLibraryStudio.',
    hostModuleId: 'ejercicios',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'fromAsana', label: 'Postura origen', type: 'text', required: true },
      { key: 'toAsana', label: 'Postura destino', type: 'text', required: true },
      { key: 'breathCue', label: 'Consigna respiratoria de enlace', type: 'text', required: true },
    ],
  },
  {
    number: 14,
    categoryId: '10.2',
    title: 'Guía breve de respiración consciente',
    description: 'Pautas no clínicas de respiración nasal pausada para apertura y cierre de clase (sin afirmaciones terapéuticas ni respiratorias médicas).',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin guiones de respiración consciente no clínica en el sistema.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'breathTechnique', label: 'Patrón rítmico no clínico', type: 'select', options: ['Respiración nasal 4-4', 'Exhalación prolongada 4-6', 'Respiración completa en 3 tiempos'], required: true },
      { key: 'minutes', label: 'Duración (min)', type: 'number', unit: 'min', required: true },
      { key: 'guideText', label: 'Guión breve del instructor', type: 'textarea' },
    ],
  },
  {
    number: 15,
    categoryId: '10.2',
    title: 'Variantes con bloques y correas',
    description: 'Adaptación inmediata de alcance y alineación con ladrillos de espuma/corcho, correas y mantas para comodidad articular.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin catálogo de variantes con bloques o correas.',
    hostModuleId: 'ejercicios',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'asanaName', label: 'Asana adaptada', type: 'text', required: true },
      { key: 'propSetup', label: 'Disposición de bloque/correa', type: 'text', placeholder: '2 bloques verticales bajo manos o correa en metatarso', required: true },
    ],
  },
  {
    number: 16,
    categoryId: '10.2',
    title: 'Registro de nivel de práctica declarado',
    description: 'Autodeclaración del participante sobre experiencia previa en Yoga y comodidad en posturas invertidas o suelo.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-09-001 cubre onboarding general pero no nivel específico de práctica consciente ni comodidad en posturas.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    requiresMinorConsentCheck: true,
    extraFields: [
      { key: 'declaredLevel', label: 'Experiencia declarada', type: 'select', options: ['Primera vez / Nunca practiqué', 'Principiante (<6 meses)', 'Intermedio', 'Práctica regular avanzada'], required: true },
      { key: 'floorComfort', label: 'Comodidad arrodillado / suelo', type: 'select', options: ['Cómodo', 'Requiere manta/bloque', 'Prefiere silla'], required: true },
    ],
  },
  {
    number: 17,
    categoryId: '10.2',
    title: 'Progresión de equilibrio y estabilidad',
    description: 'Escala de complejidad desde apoyo bipodal y pared hasta posturas unipodales sostenidas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin ruta de progresión de equilibrio para clases de Yoga.',
    hostModuleId: 'planificaciones',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'balancePhase', label: 'Etapa de equilibrio', type: 'select', options: ['Fase 1 · Con apoyo en pared/silla', 'Fase 2 · Pie bajo en pantorrilla', 'Fase 3 · Unipodal libre 30s'], required: true },
      { key: 'targetHoldSec', label: 'Objetivo por lado (seg)', type: 'number', unit: 's' },
    ],
  },
  {
    number: 18,
    categoryId: '10.2',
    title: 'Secuencias de relajación y Savasana',
    description: 'Cierre estructurado de 5 a 10 minutos con temperatura de sala, iluminación tenue, apoyo de rodillas y salida progresiva.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'MusicAndTVModule posee preset Elongación & Calma pero sin guía de cierre ni chequeo de apoyos.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'relaxDurationMin', label: 'Duración cierre (min)', type: 'number', unit: 'min', required: true },
      { key: 'supportOption', label: 'Apoyo sugerido', type: 'select', options: ['Manta bajo rodillas', 'Manta cubriendo cuerpo', 'Posición lateral cómoda', 'Sentado en silla'], required: true },
    ],
  },
  {
    number: 19,
    categoryId: '10.2',
    title: 'Adaptación de Yoga en silla',
    description: 'Programa completo de movilidad articular, torsiones suaves y estiramiento sin necesidad de descender al suelo.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'AX-04-098 cubre adulto mayor en gimnasio pero sin formato de Yoga en silla.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    calculatorKind: 'pilates_yoga_builder',
    extraFields: [
      { key: 'chairRequirements', label: 'Tipo de silla verificada', type: 'select', options: ['Fija sin ruedas ni apoyabrazos', 'Fija con respaldo firme', 'Con bloque bajo pies'], required: true },
      { key: 'chairAsanas', label: 'Bloque en silla', type: 'textarea', placeholder: 'Gato-Vaca sentado · Torsión dorsal · Guerrero en silla...' },
    ],
  },
  {
    number: 20,
    categoryId: '10.2',
    title: 'Diario personal de clase',
    description: 'Bitácora privada del alumno sobre sensaciones de bienestar, concentración y notas personales post-práctica (sin enfoque clínico).',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AthletePortalModule tiene check-in general wellness; faltaba diario personal específico por clase grupal.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    requiresMinorConsentCheck: true,
    extraFields: [
      { key: 'classFormat', label: 'Clase realizada', type: 'text', required: true },
      { key: 'postClassFeeling', label: 'Sensación post-práctica (1-10)', type: 'number', required: true },
      { key: 'personalReflection', label: 'Nota personal de práctica', type: 'textarea' },
    ],
  },

  // ── 10.3 Ciclismo indoor (AX-10-021 .. AX-10-030) ───────────────────────────────────
  {
    number: 21,
    categoryId: '10.3',
    title: 'Constructor de bloques por intensidad',
    description: 'Diseño determinístico de intervalos de ciclismo por zona %FTP, RPM objetivo y duración exacta por segmento.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'MusicAndTVModule posee timer HIIT genérico trabajo/pausa sin zonas de ciclismo %FTP ni cadencia RPM.',
    hostModuleId: 'smart_gym',
    hostTab: 'estudio_ax10',
    calculatorKind: 'indoor_cycling',
    supportsBatch: true,
    extraFields: [
      { key: 'profileName', label: 'Nombre de la sesión', type: 'text', required: true },
      { key: 'totalMinutes', label: 'Duración total (min)', type: 'number', unit: 'min', required: true },
      { key: 'avgFtpPct', label: '%FTP objetivo promedio', type: 'number', unit: '%' },
      { key: 'rpmRange', label: 'Rango RPM principal', type: 'text', placeholder: '80-100 RPM' },
    ],
  },
  {
    number: 22,
    categoryId: '10.3',
    title: 'Perfil de ruta simulada de ciclismo',
    description: 'Curva altimétrica y de pendiente estimada (llano, falso llano, puerto 6%, descenso) proyectable en sala.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe simulador de ruta ni pendientes por bloque en smart_gym.',
    hostModuleId: 'smart_gym',
    hostTab: 'estudio_ax10',
    calculatorKind: 'indoor_cycling',
    extraFields: [
      { key: 'routeTerrain', label: 'Perfil altimétrico', type: 'select', options: ['Llano / Cadencia', 'Montaña / Fuerza', 'Intervalos HIIT', 'Mixto On-Off'], required: true },
      { key: 'elevationGainM', label: 'Desnivel simulado (m)', type: 'number', unit: 'm' },
    ],
  },
  {
    number: 23,
    categoryId: '10.3',
    title: 'Playlist musical vinculada con tiempos de bloque',
    description: 'Asociación de canciones y BPM a cada bloque del perfil de ciclismo para cuadrar cambios de cadencia con el ritmo musical.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'MusicAndTVModule administra colas y BPM pero sin vínculo bloque a bloque con duración exacta de ciclismo.',
    hostModuleId: 'musica',
    hostTab: 'estudio_ax10',
    calculatorKind: 'indoor_cycling',
    extraFields: [
      { key: 'playlistTitle', label: 'Nombre de Playlist', type: 'text', required: true },
      { key: 'targetBpmRange', label: 'Rango BPM música', type: 'text', placeholder: '124-136 BPM', required: true },
      { key: 'syncBlocksSummary', label: 'Bloques vinculados', type: 'textarea' },
    ],
  },
  {
    number: 24,
    categoryId: '10.3',
    title: 'Asignación de bicicleta por participante',
    description: 'Reserva numerada de bicicleta (#B1..#B30) por participante inscrito en el turno de la clase.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'BookingsModule gestiona cupo numérico total sin asignación por puesto o bicicleta.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'room_layout_capacity',
    supportsBatch: true,
    extraFields: [
      { key: 'bikeNumber', label: 'Número de bicicleta', type: 'number', required: true },
      { key: 'participantName', label: 'Participante asignado', type: 'text', required: true },
      { key: 'rowZone', label: 'Fila / Sector', type: 'select', options: ['Fila 1 (Cercana)', 'Fila 2 (Media)', 'Fila 3 (Posterior)'], required: true },
    ],
  },
  {
    number: 25,
    categoryId: '10.3',
    title: 'Verificación de ajuste previo de bicicleta',
    description: 'Checklist rápido antes de largar: altura de sillín a cresta ilíaca, avance de sillín, altura de manubrio y calas/punteras.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin ficha de ajuste ergonómico previo de bicicleta.',
    hostModuleId: 'smart_gym',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'bikeCode', label: 'ID Bicicleta', type: 'text', placeholder: 'BICI-04', required: true },
      { key: 'saddleHeightHole', label: 'Punto altura sillín', type: 'number', required: true },
      { key: 'handlebarLevel', label: 'Posición manubrio', type: 'select', options: ['Igual que sillín', '+1 por encima (Inicial)', '-1 por debajo'], required: true },
      { key: 'pedalsChecked', label: 'Correas / Calas firmes verificadas', type: 'checkbox' },
    ],
  },
  {
    number: 26,
    categoryId: '10.3',
    title: 'Control de mantenimiento de bicicletas',
    description: 'Bitácora por unidad de freno magnético/zapata, correa/cadena, pedalier, ruido y estado operativo.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'FacilitiesAndGymModules gestiona tickets de máquinas pero sin chequeo específico por bicicleta de indoor cycling.',
    hostModuleId: 'smart_gym',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    supportsBatch: true,
    extraFields: [
      { key: 'bikeCode', label: 'Unidad #', type: 'text', required: true },
      { key: 'brakeStatus', label: 'Resistencia / Freno', type: 'select', options: ['Óptimo', 'Requiere calibración', 'Fuera de servicio'], required: true },
      { key: 'crankStatus', label: 'Pedalier / Transmisión', type: 'select', options: ['Óptimo', 'Holgura leve', 'Bloquear para service'], required: true },
    ],
  },
  {
    number: 27,
    categoryId: '10.3',
    title: 'Clases temáticas de ciclismo indoor',
    description: 'Formato especial de sesiones temáticas (años 90, rock estadio, batalla de cadencias, fondo 60 min) con guion y ambiente TV.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin catálogo de sesiones temáticas en Música ni Turnos.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'themeName', label: 'Temática de la sesión', type: 'text', placeholder: 'Clásicos Rock vs Electrónica 130 BPM', required: true },
      { key: 'visualMode', label: 'Ambiente TV sugerido', type: 'select', options: ['Luces bajas + Pulso BPM', 'Video Ruta Alpina', 'Pizarra Bloques'], required: true },
    ],
  },
  {
    number: 28,
    categoryId: '10.3',
    title: 'Registro de esfuerzo percibido (RPE) post-clase',
    description: 'Captura simple de escala 1-10 post-clase grupal para calibrar futuras intensidades de ruta.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'TrainingsModule registra RPE para planteles; faltaba registro consolidado de esfuerzo post-clase en estudio.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'sessionRpe', label: 'RPE percibido (1-10)', type: 'number', required: true },
      { key: 'cadenceComfort', label: 'Ritmo percibido', type: 'select', options: ['Cómodo', 'Desafiante justo', 'Muy exigente'], required: true },
    ],
  },
  {
    number: 29,
    categoryId: '10.3',
    title: 'Alternativas de cadencia por nivel',
    description: 'Bandas paralelas de RPM y resistencia para alumnos principiantes, intermedios y avanzados en la misma clase.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existen rangos diferenciados de RPM por nivel dentro de una sesión.',
    hostModuleId: 'smart_gym',
    hostTab: 'estudio_ax10',
    calculatorKind: 'indoor_cycling',
    extraFields: [
      { key: 'baseRpm', label: 'Cadencia base de la clase (RPM)', type: 'number', unit: 'RPM', required: true },
      { key: 'levelCue', label: 'Ajuste por nivel', type: 'text', placeholder: 'Inicial 75-85 RPM / Avanzado 95-105 RPM', required: true },
    ],
  },
  {
    number: 30,
    categoryId: '10.3',
    title: 'Historial de sesiones del instructor',
    description: 'Archivo cronológico de perfiles dictados, duración, asistencia promedio y RPE grupal por instructor de ciclismo.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule muestra turnos pasados por coach pero sin analítica de formatos ni RPE promedio.',
    hostModuleId: 'recursos_humanos',
    hostTab: 'estudio_ax10',
    privacyTier: 'coach_dev_scoped',
    protectionLevel: 'instructor_dev',
    extraFields: [
      { key: 'instructorName', label: 'Instructor', type: 'text', required: true },
      { key: 'classesCount', label: 'Clases dictadas en período', type: 'number', required: true },
      { key: 'avgAttendance', label: 'Asistencia promedio', type: 'number' },
    ],
  },

  // ── 10.4 Entrenamiento funcional en grupo (AX-10-031 .. AX-10-040) ──────────────────
  {
    number: 31,
    categoryId: '10.4',
    title: 'Diseño de circuitos por estaciones',
    description: 'Armado de circuitos de 4 a 12 estaciones con patrón de movimiento equilibrado, material asignado y rounds.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SessionBuilderTab soporta modo circuito básico; faltaba diseñador dedicado con patrones, cupo por estación y variantes.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    supportsBatch: true,
    extraFields: [
      { key: 'stationCount', label: 'Cantidad de estaciones', type: 'number', required: true },
      { key: 'rounds', label: 'Vueltas / Rondas', type: 'number', required: true },
      { key: 'workSec', label: 'Trabajo por estación (seg)', type: 'number', unit: 's', required: true },
      { key: 'restSec', label: 'Pausa / Rotación (seg)', type: 'number', unit: 's', required: true },
    ],
  },
  {
    number: 32,
    categoryId: '10.4',
    title: 'Flujo de rotación de participantes',
    description: 'Cálculo exacto de parejas/tríos por estación, dirección de giro (1->N) y tiempo de transición sin cuellos de botella.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe calculador de rotación de participantes por estación.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    extraFields: [
      { key: 'participantsTotal', label: 'Participantes totales', type: 'number', required: true },
      { key: 'stationCount', label: 'Estaciones activas', type: 'number', required: true },
      { key: 'rotationDirection', label: 'Orden de giro', type: 'select', options: ['Sentido horario (1 → N)', 'Subgrupos A/B independientes', 'Parejas fijas'], required: true },
    ],
  },
  {
    number: 33,
    categoryId: '10.4',
    title: 'Escalado de tareas por nivel',
    description: 'Opciones Inicial / Intermedio / Avanzado visibles en cada estación para que el grupo trabaje junto sin desbordar capacidad.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-04 y AX-09 escalan cargas individuales; faltaba hoja múltiple por estación para clase grupal.',
    hostModuleId: 'planificaciones',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    extraFields: [
      { key: 'stationName', label: 'Estación', type: 'text', required: true },
      { key: 'rxStandard', label: 'Nivel Estándar', type: 'text', required: true },
      { key: 'scaledOption', label: 'Opción Inicial / Sin impacto', type: 'text', required: true },
    ],
  },
  {
    number: 34,
    categoryId: '10.4',
    title: 'Sustituciones rápidas por material faltante',
    description: 'Reemplazo instantáneo por patrón motor cuando falta un accesorio o una estación queda saturada.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage9 sustituye máquinas 1-a-1; faltaba reemplazo específico de estaciones funcionales grupales.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    extraFields: [
      { key: 'missingItem', label: 'Material faltante', type: 'text', required: true },
      { key: 'replacementExercise', label: 'Sustitución aplicada', type: 'text', required: true },
    ],
  },
  {
    number: 35,
    categoryId: '10.4',
    title: 'Timer integrado de rondas y descansos',
    description: 'Reutilización del motor HIIT/circuito de sala con bloques de trabajo, transición y pausa entre vueltas.',
    auditBaseline: 'EXISTENTE',
    auditEvidence: 'MusicAndTVModule (L1035) y TrainingLabTimersAndLive.tsx ya ejecutan timers HIIT/circuito en vivo.',
    hostModuleId: 'musica',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    extraFields: [
      { key: 'workSec', label: 'Trabajo (seg)', type: 'number', unit: 's', required: true },
      { key: 'restSec', label: 'Descanso (seg)', type: 'number', unit: 's', required: true },
      { key: 'rounds', label: 'Rondas totales', type: 'number', required: true },
    ],
  },
  {
    number: 36,
    categoryId: '10.4',
    title: 'Agrupamiento por nivel de experiencia',
    description: 'Armado de duplas o subgrupos equilibrados al ingreso para cuidar técnica e intensidad.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'TrainingsModule agrupa por categoría deportiva; faltaba agrupamiento rápido de clase funcional en gimnasio.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'groupCriteria', label: 'Criterio de armado', type: 'select', options: ['Por experiencia declarada', 'Por ritmo similar', 'Mixto tutorizado'], required: true },
      { key: 'subgroupsSummary', label: 'Distribución de subgrupos', type: 'textarea' },
    ],
  },
  {
    number: 37,
    categoryId: '10.4',
    title: 'Cargas y material compartido entre estaciones',
    description: 'Control de mancuernas, kettlebells y discos necesarios para evitar faltantes simultáneos entre estaciones.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe verificador de colisión de equipamiento entre estaciones activas.',
    hostModuleId: 'inventario',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    extraFields: [
      { key: 'sharedEquipList', label: 'Material compartido requerido', type: 'textarea', required: true },
      { key: 'stockVerified', label: 'Stock simultáneo verificado', type: 'checkbox' },
    ],
  },
  {
    number: 38,
    categoryId: '10.4',
    title: 'Seguridad y espacio mínimo en circuito',
    description: 'Validación determinística de m² útiles por estación y pasillo libre para evitar choques durante rotaciones.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08-028 calcula aforo general por m² pero sin margen de seguridad por estación funcional.',
    hostModuleId: 'instalaciones',
    hostTab: 'estudio_ax10',
    calculatorKind: 'room_layout_capacity',
    extraFields: [
      { key: 'zoneM2', label: 'Superficie útil zona (m²)', type: 'number', unit: 'm²', required: true },
      { key: 'stationsPlanned', label: 'Estaciones instaladas', type: 'number', required: true },
      { key: 'safetyZoneOk', label: 'Pasillos y radio de giro despejados', type: 'checkbox' },
    ],
  },
  {
    number: 39,
    categoryId: '10.4',
    title: 'Variantes para clases con alta concurrencia',
    description: 'Protocolo automático IGo-YouGo, estaciones espejo o duplas para absorber picos de concurrencia sin perder fluidez.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin modos de desdoblamiento para clases masivas en estudio.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    extraFields: [
      { key: 'attendanceCount', label: 'Asistencia real en puerta', type: 'number', required: true },
      { key: 'highDensityMode', label: 'Esquema aplicado', type: 'select', options: ['Parejas IGo-YouGo', 'Estaciones Espejo A/B', 'Subgrupo Cardio Alterno'], required: true },
    ],
  },
  {
    number: 40,
    categoryId: '10.4',
    title: 'Resumen de trabajo y volumen de sesión',
    description: 'Cálculo consolidado de tiempo efectivo de trabajo, densidad trabajo:pausa y volumen grupal al cerrar la clase.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'TrainingsModule calcula carga AU de plantel; faltaba resumen trabajo:pausa de circuito grupal.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'functional_circuit',
    extraFields: [
      { key: 'effectiveWorkMin', label: 'Tiempo efectivo de trabajo (min)', type: 'number', unit: 'min', required: true },
      { key: 'avgClassRpe', label: 'RPE promedio del grupo', type: 'number' },
    ],
  },

  // ── 10.5 Danza fitness y ritmos (AX-10-041 .. AX-10-050) ─────────────────────────────
  {
    number: 41,
    categoryId: '10.5',
    title: 'Biblioteca de coreografías por dificultad',
    description: 'Catálogo interno de coreografías por estilo musical, BPM, nivel de coordinación y enlace de video HTTPS.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'ExerciseLibraryStudio no cuenta con catálogo de coreografías de ritmos o danza fitness.',
    hostModuleId: 'ejercicios',
    hostTab: 'estudio_ax10',
    calculatorKind: 'dance_choreo',
    supportsBatch: true,
    extraFields: [
      { key: 'choreoTitle', label: 'Nombre coreografía / tema', type: 'text', required: true },
      { key: 'rhythmStyle', label: 'Estilo', type: 'select', options: [...STAGE10_DANCE_FORMATS], required: true },
      { key: 'difficulty', label: 'Dificultad', type: 'select', options: ['Básica', 'Intermedia', 'Avanzada'], required: true },
      { key: 'bpm', label: 'Tempo (BPM)', type: 'number', unit: 'BPM', required: true },
      { key: 'mediaUrl', label: 'Video guía HTTPS (opcional)', type: 'text', placeholder: 'https://...' },
    ],
  },
  {
    number: 42,
    categoryId: '10.5',
    title: 'Constructor de clases por tramos musicales',
    description: 'Organización de clase en bloques de entrada en calor, pico rítmico, mezcla cardio y vuelta a la calma.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin armador de estructura por tramos musicales para clases de ritmos.',
    hostModuleId: 'musica',
    hostTab: 'estudio_ax10',
    calculatorKind: 'dance_choreo',
    extraFields: [
      { key: 'trackCount', label: 'Cantidad de tracks', type: 'number', required: true },
      { key: 'classStructure', label: 'Tramos musicales', type: 'textarea', placeholder: 'Warmup 120 BPM · Bloque Latino 132 BPM · Pico Urbano 138 BPM · Calma 92 BPM', required: true },
    ],
  },
  {
    number: 43,
    categoryId: '10.5',
    title: 'Registro de derechos y fuentes musicales',
    description: 'Control administrativo de licencias públicas, repertorio libre de regalías o declaratorias institucionales de audio en estudio.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'MusicAndTVModule reproduce pistas sin registro de fuente o licencia institucional.',
    hostModuleId: 'musica',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    requiresLeadershipApproval: true,
    extraFields: [
      { key: 'sourceType', label: 'Fuente / Licencia', type: 'select', options: ['Licencia institucional vigente (SADAIC/AADI)', 'Catálogo libre de regalías', 'Audio propio del estudio'], required: true },
      { key: 'licenseRef', label: 'Comprobante / Referencia', type: 'text', required: true },
      { key: 'validUntil', label: 'Vigencia hasta', type: 'date' },
    ],
  },
  {
    number: 44,
    categoryId: '10.5',
    title: 'Secuencia por cuentas musicales',
    description: 'Desglose estructurado en frases de 8 y bloques de 32 tiempos para enseñanza clara y cueing anticipado.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe marcador ni tabla de bloques de 8/32 tiempos.',
    hostModuleId: 'musica',
    hostTab: 'estudio_ax10',
    calculatorKind: 'dance_choreo',
    extraFields: [
      { key: 'countsPerBlock', label: 'Estructura métrica', type: 'select', options: ['4 bloques de 8 (32 tiempos)', '2 bloques de 8 (16 tiempos)', 'Frase libre'], required: true },
      { key: 'cueingNotes', label: 'Pasos por cuenta 1-8', type: 'textarea', required: true },
    ],
  },
  {
    number: 45,
    categoryId: '10.5',
    title: 'Plan de enseñanza de pasos básicos',
    description: 'Guía progresiva de pasos base (step touch, V-step, mambo, cha-cha, grapevine) antes de encadenar coreografías.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin módulo didáctico de pasos básicos.',
    hostModuleId: 'planificaciones',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'baseStepsList', label: 'Pasos base incluidos', type: 'textarea', placeholder: 'Marcha · Step touch · Mambo · Grapevine', required: true },
      { key: 'teachingMethod', label: 'Método didáctico', type: 'select', options: ['Adición progresiva', 'Pirámide inversa', 'Bloque espejo'], required: true },
    ],
  },
  {
    number: 46,
    categoryId: '10.5',
    title: 'Progresión de coordinación rítmica',
    description: 'Seguimiento por ciclo de complejidad: solo tren inferior, incorporación de brazos y cambios de frente.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin seguimiento de progresión rítmica en planificaciones.',
    hostModuleId: 'planificaciones',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'coordStage', label: 'Nivel coordinación', type: 'select', options: ['Etapa 1 · Base piernas', 'Etapa 2 · Brazos integrados', 'Etapa 3 · Cambios de frente/giros'], required: true },
    ],
  },
  {
    number: 47,
    categoryId: '10.5',
    title: 'Organizador de muestra de cierre de ciclo',
    description: 'Coordinación de orden de presentación, vestuario/temática, sonido y cupo de invitados para muestras del estudio.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'EventsModule organiza eventos generales pero sin grilla coreográfica ni orden de pasadas.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    requiresMinorConsentCheck: true,
    extraFields: [
      { key: 'showcaseTitle', label: 'Nombre de la muestra', type: 'text', required: true },
      { key: 'eventDate', label: 'Fecha de muestra', type: 'date', required: true },
      { key: 'lineupNotes', label: 'Orden de coreografías', type: 'textarea' },
    ],
  },
  {
    number: 48,
    categoryId: '10.5',
    title: 'Control de asistencia a ensayos',
    description: 'Registro específico de presencia a ensayos de muestra y estado de armado grupal.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule controla turnos regulares sin seguimiento de ensayos hacia una muestra.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    supportsBatch: true,
    extraFields: [
      { key: 'rehearsalDate', label: 'Fecha ensayo', type: 'date', required: true },
      { key: 'attendeesCount', label: 'Asistentes presentes', type: 'number', required: true },
      { key: 'choreoReadyPct', label: 'Avance coreográfico (%)', type: 'number', unit: '%' },
    ],
  },
  {
    number: 49,
    categoryId: '10.5',
    title: 'Variantes de bajo/alto impacto para misma coreografía',
    description: 'Alternativas simultáneas sin salto para articulaciones sensibles manteniendo la música y el pulso grupal.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existen pares impacto bajo/alto dentro del catálogo de ritmos.',
    hostModuleId: 'ejercicios',
    hostTab: 'estudio_ax10',
    calculatorKind: 'dance_choreo',
    extraFields: [
      { key: 'highImpactStep', label: 'Paso alto impacto', type: 'text', required: true },
      { key: 'lowImpactOption', label: 'Opción bajo impacto sin salto', type: 'text', required: true },
    ],
  },
  {
    number: 50,
    categoryId: '10.5',
    title: 'Historial de repertorio aprendido',
    description: 'Registro de coreografías dominadas por grupo o alumno para evitar repetición excesiva y rotar estilos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin historial de coreografías enseñadas por grupo.',
    hostModuleId: 'ejercicios',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'groupLabel', label: 'Grupo / Franja', type: 'text', required: true },
      { key: 'learnedCount', label: 'Coreografías aprendidas', type: 'number', required: true },
      { key: 'repertoireNotes', label: 'Temas completados', type: 'textarea' },
    ],
  },

  // ── 10.6 Programación de instructores (AX-10-051 .. AX-10-060) ──────────────────────
  {
    number: 51,
    categoryId: '10.6',
    title: 'Grilla maestra de instructores por sala',
    description: 'Vista semanal por sala especializada, disciplina grupal e instructor titular con chequeo de superposiciones.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule y CalendarModule gestionan turnos por espacio pero sin grilla maestra cruzada instructor-sala.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'substitute_waitlist',
    supportsBatch: true,
    extraFields: [
      { key: 'studioRoom', label: 'Sala / Estudio', type: 'text', required: true },
      { key: 'discipline', label: 'Disciplina grupal', type: 'select', options: ['Pilates Mat', 'Pilates Reformer', 'Yoga', 'Ciclismo Indoor', 'Funcional Grupo', 'Danza & Ritmos'], required: true },
      { key: 'leadInstructor', label: 'Instructor titular', type: 'text', required: true },
      { key: 'scheduleSlot', label: 'Días y horario', type: 'text', placeholder: 'Lun/Mié/Vie 18:30 hs', required: true },
    ],
  },
  {
    number: 52,
    categoryId: '10.6',
    title: 'Ficha de reemplazos y suplencias de instructores',
    description: 'Protocolo rápido para asignar reemplazo certificado por disciplina y notificar la cobertura en turno.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'HRModule y AX-08-078 registran reemplazos de recepción/staff sin match por disciplina grupal.',
    hostModuleId: 'recursos_humanos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'substitute_waitlist',
    extraFields: [
      { key: 'absentInstructor', label: 'Instructor ausente', type: 'text', required: true },
      { key: 'substituteInstructor', label: 'Instructor suplente', type: 'text', required: true },
      { key: 'classDate', label: 'Fecha a cubrir', type: 'date', required: true },
      { key: 'reason', label: 'Motivo de suplencia', type: 'text', required: true },
    ],
  },
  {
    number: 53,
    categoryId: '10.6',
    title: 'Traspaso operativo de plan de clase a suplente',
    description: 'Envío de secuencia, playlist, intensidad prevista y notas del grupo al instructor suplente asignado.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin ficha de handover operativo de clase entre titular y suplente.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'substituteName', label: 'Suplente receptor', type: 'text', required: true },
      { key: 'classPlanBrief', label: 'Resumen de secuencia/música', type: 'textarea', required: true },
      { key: 'specialAlerts', label: 'Avisos de nivel o equipamiento', type: 'text' },
    ],
  },
  {
    number: 54,
    categoryId: '10.6',
    title: 'Banco de clases backup listas para cubrir',
    description: 'Repositorio de sesiones listas para ejecutar ante imprevistos en Pilates, Yoga, Ciclo, Funcional y Ritmos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe banco de sesiones backup listas por disciplina.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    calculatorKind: 'substitute_waitlist',
    extraFields: [
      { key: 'discipline', label: 'Disciplina', type: 'select', options: ['Pilates Mat', 'Pilates Reformer', 'Yoga', 'Ciclismo Indoor', 'Funcional Grupo', 'Danza & Ritmos'], required: true },
      { key: 'backupTitle', label: 'Título clase lista', type: 'text', required: true },
      { key: 'prepTimeMin', label: 'Tiempo preparación (min)', type: 'number', unit: 'min' },
    ],
  },
  {
    number: 55,
    categoryId: '10.6',
    title: 'Evaluación de calidad de dictado',
    description: 'Rúbrica interna de coordinación sobre puntualidad, claridad de indicaciones, control técnico del grupo y clima.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'HRModule y AX-08-072 evalúan personal en general pero sin indicadores propios de clase grupal.',
    hostModuleId: 'recursos_humanos',
    hostTab: 'estudio_ax10',
    privacyTier: 'coach_dev_scoped',
    protectionLevel: 'instructor_dev',
    requiresLeadershipApproval: true,
    extraFields: [
      { key: 'instructorName', label: 'Instructor evaluado', type: 'text', required: true },
      { key: 'clarityScore', label: 'Claridad de indicaciones (1-10)', type: 'number', required: true },
      { key: 'safetyControlScore', label: 'Cuidado técnico del grupo (1-10)', type: 'number', required: true },
    ],
  },
  {
    number: 56,
    categoryId: '10.6',
    title: 'Encuesta breve por tipo de clase',
    description: 'Micro-encuesta de 3 puntos para participantes sobre ritmo, claridad del instructor y ambiente de la clase.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'CommunityAndCommsModules tiene encuestas genéricas sin segmentación por formato de estudio.',
    hostModuleId: 'encuestas',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'classFormat', label: 'Formato evaluado', type: 'text', required: true },
      { key: 'rating1to5', label: 'Valoración general (1-5)', type: 'number', required: true },
      { key: 'comment', label: 'Sugerencia breve', type: 'text' },
    ],
  },
  {
    number: 57,
    categoryId: '10.6',
    title: 'Observación pedagógica entre pares instructores',
    description: 'Registro constructivo de observación cruzada entre instructores para compartir buenas prácticas de cueing y ritmo.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'AX-03-096 cubre observación táctica deportiva; faltaba observación pedagógica entre instructores de estudio.',
    hostModuleId: 'recursos_humanos',
    hostTab: 'estudio_ax10',
    privacyTier: 'coach_dev_scoped',
    protectionLevel: 'instructor_dev',
    extraFields: [
      { key: 'observerName', label: 'Instructor observador', type: 'text', required: true },
      { key: 'observedName', label: 'Instructor observado', type: 'text', required: true },
      { key: 'strengths', label: 'Fortalezas destacadas', type: 'textarea', required: true },
    ],
  },
  {
    number: 58,
    categoryId: '10.6',
    title: 'Plan de capacitación técnica por disciplina',
    description: 'Trayecto formativo interno para actualizar instructores en Reformer, cadencias, ritmos o escalado seguro.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Cursos y HRModule tienen capacitaciones genéricas; faltaba plan técnico por disciplina de estudio.',
    hostModuleId: 'cursos',
    hostTab: 'estudio_ax10',
    privacyTier: 'coach_dev_scoped',
    protectionLevel: 'instructor_dev',
    extraFields: [
      { key: 'discipline', label: 'Disciplina objetivo', type: 'text', required: true },
      { key: 'moduleTopic', label: 'Contenido formativo', type: 'text', required: true },
      { key: 'completionDate', label: 'Fecha estimada', type: 'date' },
    ],
  },
  {
    number: 59,
    categoryId: '10.6',
    title: 'Control de cupos y tope horario por instructor',
    description: 'Límite semanal de clases de alta demanda física (ciclismo, ritmos, funcional) para cuidar calidad y salud vocal/física del instructor.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin control de tope de horas semanales por instructor en turnos ni RRHH.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    extraFields: [
      { key: 'instructorName', label: 'Instructor', type: 'text', required: true },
      { key: 'assignedWeeklyClasses', label: 'Clases asignadas semana', type: 'number', required: true },
      { key: 'maxWeeklyCap', label: 'Tope máximo recomendado', type: 'number', required: true },
    ],
  },
  {
    number: 60,
    categoryId: '10.6',
    title: 'Historial de cambios de grilla',
    description: 'Registro trazable de modificaciones de horario, sala, cupo o instructor titular con motivo operativo.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'LogAudit general guarda acciones sueltas pero sin bitácora filtrable por cambio de grilla.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'slotTitle', label: 'Clase modificada', type: 'text', required: true },
      { key: 'changeDetail', label: 'Detalle del cambio', type: 'text', required: true },
      { key: 'changeReason', label: 'Motivo', type: 'text', required: true },
    ],
  },

  // ── 10.7 Experiencia y niveles de participantes (AX-10-061 .. AX-10-070) ─────────────
  {
    number: 61,
    categoryId: '10.7',
    title: 'Inscripción de clase por nivel técnico',
    description: 'Validación del nivel declarado del participante antes de confirmar reserva en clases Intermedias o Avanzadas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule inscribe por cupo general sin validar nivel técnico por disciplina.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'classLevel', label: 'Nivel requerido', type: 'select', options: ['Todos los niveles', 'Inicial / Primeros pasos', 'Intermedio', 'Avanzado'], required: true },
      { key: 'participantLevel', label: 'Nivel del socio', type: 'select', options: ['Inicial', 'Intermedio', 'Avanzado'], required: true },
    ],
  },
  {
    number: 62,
    categoryId: '10.7',
    title: 'Prueba de familiarización para alumnos nuevos',
    description: 'Sesión introductoria breve de 15 min para explicar ajuste de bicicleta, resortes de Reformer o dinámica del circuito.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin flujo específico de familiarización técnica previa para alumnos nuevos.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    requiresMinorConsentCheck: true,
    extraFields: [
      { key: 'discipline', label: 'Disciplina de ingreso', type: 'text', required: true },
      { key: 'familiarizationDone', label: 'Familiarización técnica completada', type: 'checkbox' },
    ],
  },
  {
    number: 63,
    categoryId: '10.7',
    title: 'Guía de primera clase por disciplina',
    description: 'Ficha de bienvenida descargable con qué llevar (toalla, medias antideslizantes, hidratación), llegada anticipada y reglas de sala.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existen guías de primera clase en documentos ni portal del deportista.',
    hostModuleId: 'documentos',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'discipline', label: 'Disciplina', type: 'text', required: true },
      { key: 'itemsRequired', label: 'Elementos sugeridos', type: 'text', placeholder: 'Medias antideslizantes, botella de agua y toalla', required: true },
      { key: 'guideContent', label: 'Recomendaciones prácticas', type: 'textarea', required: true },
    ],
  },
  {
    number: 64,
    categoryId: '10.7',
    title: 'Seguimiento de avance de nivel del participante',
    description: 'Registro de hitos técnicos alcanzados para habilitar paso de nivel Inicial a Intermedio o Avanzado.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage9 sigue progresión individual de pesas; faltaba avance de nivel en clases grupales.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'currentLevel', label: 'Nivel actual', type: 'select', options: ['Inicial', 'Intermedio', 'Avanzado'], required: true },
      { key: 'milestoneNotes', label: 'Hito técnico alcanzado', type: 'text', required: true },
    ],
  },
  {
    number: 65,
    categoryId: '10.7',
    title: 'Registro de preferencias de intensidad',
    description: 'Preferencias declaradas del alumno (música moderada, bajo impacto, corrección verbal o manual consentida).',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin ficha de preferencias de intensidad y contacto en clase grupal.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    requiresMinorConsentCheck: true,
    extraFields: [
      { key: 'intensityPref', label: 'Intensidad preferida', type: 'select', options: ['Suave / Restaurativa', 'Moderada constante', 'Intensa / Desafiante'], required: true },
      { key: 'tactileCueConsent', label: 'Acepta ajuste postural guiado', type: 'checkbox' },
    ],
  },
  {
    number: 66,
    categoryId: '10.7',
    title: 'Panel de permanencia por formato de clase',
    description: 'Seguimiento de cuántos meses continúan activos los alumnos según su formato principal (Pilates, Yoga, Ciclo, Funcional, Ritmos).',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08 analiza permanencia general de socios sin abrir por formato de clase grupal.',
    hostModuleId: 'analitica_avanzada',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    extraFields: [
      { key: 'classFormat', label: 'Formato', type: 'text', required: true },
      { key: 'avgTenureMonths', label: 'Permanencia promedio (meses)', type: 'number', unit: 'meses', required: true },
      { key: 'retention90dPct', label: 'Retención a 90 días (%)', type: 'number', unit: '%' },
    ],
  },
  {
    number: 67,
    categoryId: '10.7',
    title: 'Recomendación de clase alternativa ante cupo completo',
    description: 'Motor determinístico de sugerencia inmediata de horarios cercanos o formatos afines con vacantes abiertas.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'BookingsModule solo agrega a lista de espera sin recomendar turnos alternativos.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'substitute_waitlist',
    extraFields: [
      { key: 'fullSlotTitle', label: 'Clase solicitada sin cupo', type: 'text', required: true },
      { key: 'preferredWindow', label: 'Franja horaria deseada', type: 'select', options: ['Mañana', 'Mediodía', 'Tarde', 'Noche'], required: true },
    ],
  },
  {
    number: 68,
    categoryId: '10.7',
    title: 'Control de asistencia por ciclo completo',
    description: 'Cómputo de presentismo sobre ciclos mensuales o trimestrales (ej. 10/12 clases cumplidas).',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule marca asistencia individual sin acumulado por ciclo.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'cycleLabel', label: 'Ciclo evaluado', type: 'text', placeholder: 'Ciclo Marzo 2026', required: true },
      { key: 'attendedCount', label: 'Clases asistidas', type: 'number', required: true },
      { key: 'plannedCount', label: 'Clases del ciclo', type: 'number', required: true },
    ],
  },
  {
    number: 69,
    categoryId: '10.7',
    title: 'Reconocimiento de constancia de práctica',
    description: 'Hitos no competitivos de asistencia sostenida (10, 25, 50 y 100 clases completadas) visibles en el portal.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin insignias o hitos de constancia para clases grupales.',
    hostModuleId: 'portal_deportista',
    hostTab: 'clases_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'milestoneReached', label: 'Hito alcanzado', type: 'select', options: ['10 Clases · Inicio Firme', '25 Clases · Hábito Activo', '50 Clases · Constancia Total', '100 Clases · Referente Estudio'], required: true },
      { key: 'recognitionNote', label: 'Mensaje institucional', type: 'text' },
    ],
  },
  {
    number: 70,
    categoryId: '10.7',
    title: 'Encuesta de objetivos personales de asistencia',
    description: 'Relevamiento breve al socio sobre días buscados por semana y horarios ideales para ajustar oferta.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin encuesta orientada a frecuencia semanal y horarios buscados de clases grupales.',
    hostModuleId: 'encuestas',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'targetDaysPerWeek', label: 'Días objetivo por semana', type: 'number', required: true },
      { key: 'preferredSlot', label: 'Franja preferida', type: 'select', options: ['07:00-10:00', '12:00-15:00', '17:00-19:30', '19:30-22:00'], required: true },
    ],
  },

  // ── 10.8 Salas y materiales específicos (AX-10-071 .. AX-10-080) ─────────────────────
  {
    number: 71,
    categoryId: '10.8',
    title: 'Mapa de distribución de mats / colchonetas',
    description: 'Cálculo determinístico de filas, separación mínima y aforo óptimo según m² útiles de la sala.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe calculador ni plano de disposición de colchonetas en instalaciones.',
    hostModuleId: 'instalaciones',
    hostTab: 'estudio_ax10',
    calculatorKind: 'room_layout_capacity',
    extraFields: [
      { key: 'roomName', label: 'Nombre de sala', type: 'text', required: true },
      { key: 'roomWidthM', label: 'Ancho sala (m)', type: 'number', unit: 'm', required: true },
      { key: 'roomLengthM', label: 'Largo sala (m)', type: 'number', unit: 'm', required: true },
    ],
  },
  {
    number: 72,
    categoryId: '10.8',
    title: 'Inventario específico de props de Pilates',
    description: 'Control de cantidades disponibles y estado de aros mágicos, softballs, fitballs, bandas, cajas y bosu.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Inventario general no discrimina sub-stock por prop específico de Pilates y estudio.',
    hostModuleId: 'inventario',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    supportsBatch: true,
    extraFields: [
      { key: 'propName', label: 'Accesorio', type: 'text', required: true },
      { key: 'unitsTotal', label: 'Unidades totales', type: 'number', required: true },
      { key: 'unitsUsable', label: 'Unidades aptas', type: 'number', required: true },
    ],
  },
  {
    number: 73,
    categoryId: '10.8',
    title: 'Distribución de bicicletas por sala y clase',
    description: 'Disposición en filas escalonadas con corredor de emergencia y numeración visible de cada bici.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin mapa espacial de bicicletas por sala de ciclismo indoor.',
    hostModuleId: 'instalaciones',
    hostTab: 'estudio_ax10',
    calculatorKind: 'room_layout_capacity',
    extraFields: [
      { key: 'roomName', label: 'Sala Ciclismo', type: 'text', required: true },
      { key: 'bikeRows', label: 'Cantidad de filas', type: 'number', required: true },
      { key: 'bikesPerRow', label: 'Bicicletas por fila', type: 'number', required: true },
    ],
  },
  {
    number: 74,
    categoryId: '10.8',
    title: 'Control de almacenamiento de bloques y bandas',
    description: 'Ubicación ordenada de carros, estantes y racks de bloques de Yoga, correas, mancuernas y bandas.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Inventario controla stock global pero sin mapa de guardado por sala.',
    hostModuleId: 'inventario',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    extraFields: [
      { key: 'storageZone', label: 'Sector / Rack', type: 'text', required: true },
      { key: 'itemsStored', label: 'Material asignado', type: 'text', required: true },
      { key: 'orderVerified', label: 'Estantería ordenada y completa', type: 'checkbox' },
    ],
  },
  {
    number: 75,
    categoryId: '10.8',
    title: 'Control de higiene de accesorios compartidos',
    description: 'Registro de desinfección entre turnos de colchonetas, manillares, correas de Reformer y bloques.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08 cubre limpieza de vestuarios; faltaba protocolo puntual entre clases de accesorios compartidos.',
    hostModuleId: 'instalaciones',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    supportsBatch: true,
    extraFields: [
      { key: 'roomName', label: 'Sala / Sector', type: 'text', required: true },
      { key: 'sanitizedBatch', label: 'Lote desinfectado', type: 'text', placeholder: '20 mats + 18 aros + manillares bici', required: true },
      { key: 'disinfectantOk', label: 'Paños y rociadores repuestos', type: 'checkbox' },
    ],
  },
  {
    number: 76,
    categoryId: '10.8',
    title: 'Registro de desgaste y reposición de mats',
    description: 'Seguimiento de adherencia, grietas o pérdida de espesor en colchonetas para programar baja y compra.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin historial de vida útil o desgaste de mats.',
    hostModuleId: 'inventario',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    extraFields: [
      { key: 'matLot', label: 'Lote / Marca de mats', type: 'text', required: true },
      { key: 'wornUnits', label: 'Unidades con desgaste crítico', type: 'number', required: true },
      { key: 'wearReason', label: 'Observación', type: 'select', options: ['Resbala / perdió grip', 'Grietas o desgarro', 'Aplastamiento de espuma'], required: true },
    ],
  },
  {
    number: 77,
    categoryId: '10.8',
    title: 'Checklist de material necesario por tipo de clase',
    description: 'Listado automático previo para preparar sala 15 minutos antes según formato y cantidad de inscritos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe checklist dinámico de armado de sala por clase grupal.',
    hostModuleId: 'entrenamientos',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    extraFields: [
      { key: 'classFormat', label: 'Tipo de clase', type: 'text', required: true },
      { key: 'bookedCount', label: 'Inscriptos confirmados', type: 'number', required: true },
      { key: 'materialChecklist', label: 'Material a preparar', type: 'textarea', required: true },
    ],
  },
  {
    number: 78,
    categoryId: '10.8',
    title: 'Solicitud de reposición de accesorios',
    description: 'Pedido interno formal con prioridad y presupuesto estimado para reponer bandas, resortes, correas o mats.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Inventario soporta compras generales; faltaba flujo directo de reposición desde desgaste de estudio.',
    hostModuleId: 'inventario',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    extraFields: [
      { key: 'itemRequested', label: 'Accesorio solicitado', type: 'text', required: true },
      { key: 'qtyRequested', label: 'Cantidad', type: 'number', required: true },
      { key: 'estimatedCostArs', label: 'Costo estimado (ARS$)', type: 'number', unit: 'ARS$' },
    ],
  },
  {
    number: 79,
    categoryId: '10.8',
    title: 'Inspección previa de equipamiento de sala',
    description: 'Control pre-clase de anclajes, resortes, bicicletas, sonido, ventilación e iluminación antes de abrir puerta.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08-011 hace apertura de sede pero no inspección técnica pre-clase de estudio.',
    hostModuleId: 'instalaciones',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    extraFields: [
      { key: 'roomName', label: 'Sala inspeccionada', type: 'text', required: true },
      { key: 'audioAndVentOk', label: 'Audio, TV y ventilación OK', type: 'checkbox' },
      { key: 'anchorsAndFloorsOk', label: 'Anclajes, resortes y piso secos y firmes', type: 'checkbox' },
    ],
  },
  {
    number: 80,
    categoryId: '10.8',
    title: 'Checklist de cierre de sala especializada',
    description: 'Verificación de guardado de props, descarga de resortes Reformer, apagado de audio/climatización y cierre.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08-012 cubre cierre global de gimnasio sin pasos específicos de estudios especializados.',
    hostModuleId: 'instalaciones',
    hostTab: 'estudio_ax10',
    privacyTier: 'equipment_hygiene_ops',
    protectionLevel: 'studio_ops_hygiene',
    extraFields: [
      { key: 'roomName', label: 'Sala cerrada', type: 'text', required: true },
      { key: 'springsUnloaded', label: 'Resortes en reposo / accesorios guardados', type: 'checkbox' },
      { key: 'powerOffOk', label: 'Audio, TV, luces y climatización apagados', type: 'checkbox' },
    ],
  },

  // ── 10.9 Talleres y experiencias especiales (AX-10-081 .. AX-10-090) ───────────────────
  {
    number: 81,
    categoryId: '10.9',
    title: 'Organizador de masterclasses con invitado',
    description: 'Producción completa de masterclasses de fin de semana con docente invitado, ficha técnica, sala y cronograma.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'EventsModule soporta eventos generales pero sin ficha pedagógica de masterclass con docente invitado.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'masterclassTitle', label: 'Título Masterclass', type: 'text', required: true },
      { key: 'guestInstructor', label: 'Docente invitado', type: 'text', required: true },
      { key: 'eventDate', label: 'Fecha', type: 'date', required: true },
      { key: 'capacity', label: 'Cupo total', type: 'number', required: true },
    ],
  },
  {
    number: 82,
    categoryId: '10.9',
    title: 'Inscripción a talleres intensivos',
    description: 'Gestión de cupos, arancel preferencial para socios e invitados y requisitos previos por taller.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'EventsModule vende entradas EVT genéricas sin control de prerequisito de nivel del taller.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    requiresMinorConsentCheck: true,
    extraFields: [
      { key: 'workshopName', label: 'Taller intensivo', type: 'text', required: true },
      { key: 'memberPriceArs', label: 'Arancel socio (ARS$)', type: 'number', unit: 'ARS$' },
      { key: 'prereqLevel', label: 'Requisito sugerido', type: 'text' },
    ],
  },
  {
    number: 83,
    categoryId: '10.9',
    title: 'Gestión de cupos diferenciados por nivel',
    description: 'Reserva de bloques de vacantes dentro de un mismo evento para iniciales, intermedios o practicantes con material propio.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'EventsModule maneja un único contador de capacidad sin subcupos por nivel.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'eventTitle', label: 'Evento / Taller', type: 'text', required: true },
      { key: 'tierInitialQuota', label: 'Cupo Inicial', type: 'number', required: true },
      { key: 'tierAdvQuota', label: 'Cupo Intermedio/Avanzado', type: 'number', required: true },
    ],
  },
  {
    number: 84,
    categoryId: '10.9',
    title: 'Registro de materiales especiales del evento',
    description: 'Inventario reservado para jornadas especiales (bolsters extra, micrófono vincha, agua/fruta de cortesía, mats extra).',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin lista de materiales reservados dedicada para experiencias de estudio.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'eventTitle', label: 'Evento', type: 'text', required: true },
      { key: 'specialItems', label: 'Materiales requeridos', type: 'textarea', required: true },
    ],
  },
  {
    number: 85,
    categoryId: '10.9',
    title: 'Programa de retiros de Yoga y bienestar',
    description: 'Agenda multi-día o jornada extendida de práctica consciente, caminatas suaves, descansos y logística grupal.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin plantilla de programa de retiros en Eventos ni Planificaciones.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'retreatTitle', label: 'Nombre del retiro', type: 'text', required: true },
      { key: 'durationDays', label: 'Duración (días)', type: 'number', unit: 'días', required: true },
      { key: 'scheduleSummary', label: 'Bloques de práctica y pausas', type: 'textarea', required: true },
    ],
  },
  {
    number: 86,
    categoryId: '10.9',
    title: 'Plan de jornadas de movilidad articular',
    description: 'Taller práctico de 60-90 min enfocado en amplitud cómoda de cadera, hombros y columna para socios activos.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin formato estructurado de jornada abierta de movilidad articular.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'mobilityFocus', label: 'Zonas principales', type: 'text', placeholder: 'Cadera, tórax, hombros y tobillo', required: true },
      { key: 'durationMin', label: 'Duración (min)', type: 'number', unit: 'min', required: true },
    ],
  },
  {
    number: 87,
    categoryId: '10.9',
    title: 'Gestión de Open House / jornada abierta',
    description: 'Organización de mini-clases de muestra de 25 min para invitados, registro de interesados y seguimiento posterior.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08-043 gestiona pase diario; faltaba formato Open House con bloques rotativos de 25 min.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'openHouseDate', label: 'Fecha Open House', type: 'date', required: true },
      { key: 'miniClassSlots', label: 'Mini-clases programadas', type: 'textarea', placeholder: '10:00 Pilates · 10:40 Yoga · 11:20 Ciclo · 12:00 Ritmos', required: true },
    ],
  },
  {
    number: 88,
    categoryId: '10.9',
    title: 'Encuesta post-evento de estudio',
    description: 'Evaluación breve de satisfacción sobre docente, logística de sala y temáticas sugeridas para próximas ediciones.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Encuestas genéricas disponibles pero sin evaluación post-experiencia de estudio.',
    hostModuleId: 'encuestas',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'eventTitle', label: 'Evento / Taller', type: 'text', required: true },
      { key: 'satisfaction1to10', label: 'Satisfacción general (1-10)', type: 'number', required: true },
      { key: 'nextTopicWish', label: 'Tema deseado para próximo taller', type: 'text' },
    ],
  },
  {
    number: 89,
    categoryId: '10.9',
    title: 'Certificado de participación en taller',
    description: 'Emisión interna verificada de constancia de asistencia y horas cumplidas en talleres o masterclasses (con exportación PDF).',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin generador de constancias o certificados de asistencia a talleres.',
    hostModuleId: 'documentos',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_member_shared',
    protectionLevel: 'studio_shared',
    extraFields: [
      { key: 'participantName', label: 'Asistente', type: 'text', required: true },
      { key: 'workshopTitle', label: 'Taller completado', type: 'text', required: true },
      { key: 'hoursCompleted', label: 'Carga horaria acreditada', type: 'number', unit: 'hs', required: true },
    ],
  },
  {
    number: 90,
    categoryId: '10.9',
    title: 'Historial de experiencias especiales del estudio',
    description: 'Archivo histórico de ediciones realizadas, asistencia real, ingresos y aprendizajes operativos por evento.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'EventsModule lista eventos sin comparativa histórica de experiencias del estudio.',
    hostModuleId: 'eventos',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'editionLabel', label: 'Edición / Evento', type: 'text', required: true },
      { key: 'actualAttendees', label: 'Asistentes reales', type: 'number', required: true },
      { key: 'keyTakeaway', label: 'Aprendizaje operativo', type: 'text' },
    ],
  },

  // ── 10.10 Gestión del estudio (AX-10-091 .. AX-10-100) ────────────────────────────────
  {
    number: 91,
    categoryId: '10.10',
    title: 'Tablero de ocupación por disciplina grupal',
    description: 'Cruce en tiempo real de plazas ocupadas vs capacidad instalada por Pilates, Yoga, Ciclismo, Funcional y Ritmos.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule muestra ocupación de turnos individuales sin consolidado comparativo por disciplina grupal.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    calculatorKind: 'studio_profitability',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    extraFields: [
      { key: 'discipline', label: 'Disciplina', type: 'text', required: true },
      { key: 'occupancyPct', label: 'Ocupación media (%)', type: 'number', unit: '%', required: true },
    ],
  },
  {
    number: 92,
    categoryId: '10.10',
    title: 'Análisis de cancelaciones por franja horaria',
    description: 'Medición de cancelaciones tardías y no-show por horario para ajustar políticas de aviso y lista de espera.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule marca estados No Show y Cancelado sin tasa histórica por franja horaria.',
    hostModuleId: 'reportes',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    extraFields: [
      { key: 'timeSlot', label: 'Franja horaria', type: 'text', required: true },
      { key: 'cancelRatePct', label: 'Tasa de cancelación (%)', type: 'number', unit: '%', required: true },
    ],
  },
  {
    number: 93,
    categoryId: '10.10',
    title: 'Comparativa de retención por formato de clase',
    description: 'Análisis determinístico comparando adherencia, frecuencia mensual y deserción por tipo de clase del estudio.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'AnalyticsSuiteModules no desglosa retención por formato de clase grupal.',
    hostModuleId: 'analitica_avanzada',
    hostTab: 'estudio_ax10',
    calculatorKind: 'studio_profitability',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    extraFields: [
      { key: 'formatA', label: 'Formato comparado', type: 'text', required: true },
      { key: 'retentionPct', label: 'Retención mensual (%)', type: 'number', unit: '%', required: true },
    ],
  },
  {
    number: 94,
    categoryId: '10.10',
    title: 'Matriz de rentabilidad por tipo de sesión',
    description: 'Cálculo exacto en ARS$ de ingresos por asistente, honorario del instructor, desgaste de props y margen neto por clase.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existe matriz de margen neto por formato de clase grupal en ARS$.',
    hostModuleId: 'analitica_avanzada',
    hostTab: 'estudio_ax10',
    calculatorKind: 'studio_profitability',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    requiresLeadershipApproval: true,
    extraFields: [
      { key: 'classFormat', label: 'Formato de sesión', type: 'text', required: true },
      { key: 'avgAttendees', label: 'Asistentes promedio', type: 'number', required: true },
      { key: 'feePerAttendeeArs', label: 'Ingreso por asistente (ARS$)', type: 'number', unit: 'ARS$', required: true },
      { key: 'instructorCostArs', label: 'Honorario instructor (ARS$)', type: 'number', unit: 'ARS$', required: true },
      { key: 'propWearCostArs', label: 'Desgaste/sala por clase (ARS$)', type: 'number', unit: 'ARS$' },
    ],
  },
  {
    number: 95,
    categoryId: '10.10',
    title: 'Bitácora de comentarios de instructores',
    description: 'Notas internas post-clase de instructores sobre clima del grupo, nivel adecuado, audio o necesidad de ajuste en sala.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin canal estructurado de feedback post-clase de instructores hacia dirección del estudio.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    privacyTier: 'instructor_private_notes',
    protectionLevel: 'instructor_notes',
    extraFields: [
      { key: 'classFormat', label: 'Clase dictada', type: 'text', required: true },
      { key: 'instructorNote', label: 'Observación operativa del instructor', type: 'textarea', required: true },
    ],
  },
  {
    number: 96,
    categoryId: '10.10',
    title: 'Seguimiento de alumnos que toman clase de prueba',
    description: 'Control de contacto post-clase prueba (24-72h) y tasa de conversión hacia abono o pack del estudio.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08-043 gestiona pases de prueba generales; faltaba conversión específica desde clase grupal.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'trialMember', label: 'Alumno en prueba', type: 'text', required: true },
      { key: 'trialDiscipline', label: 'Clase probada', type: 'text', required: true },
      { key: 'conversionStatus', label: 'Estado seguimiento', type: 'select', options: ['Pendiente contacto 24h', 'Invitado a 2da clase', 'Convertido a plan', 'Sin interés actual'], required: true },
    ],
  },
  {
    number: 97,
    categoryId: '10.10',
    title: 'Programa de incorporación de nuevos miembros al estudio',
    description: 'Ruta de primeras 4 semanas para que el nuevo socio conozca formatos iniciales y consolide asistencia.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AX-08-087 cubre onboarding general de gimnasio sin ruta guiada de clases de estudio.',
    hostModuleId: 'gimnasio',
    hostTab: 'estudio_ax10',
    extraFields: [
      { key: 'memberName', label: 'Nuevo miembro', type: 'text', required: true },
      { key: 'weekStage', label: 'Etapa de incorporación', type: 'select', options: ['Semana 1 · Familiarización', 'Semana 2 · 2da Disciplina', 'Semana 3 · Consolidación', 'Semana 4 · Revisión'], required: true },
    ],
  },
  {
    number: 98,
    categoryId: '10.10',
    title: 'Panel de gestión de lista de espera',
    description: 'Cola consolidada por horario lleno con promoción automática y sugerencia de clases hermanas con cupo.',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule implementa autoPromoteWaitlist por turno aislado sin panel maestro de todas las esperas del estudio.',
    hostModuleId: 'turnos',
    hostTab: 'estudio_ax10',
    calculatorKind: 'substitute_waitlist',
    extraFields: [
      { key: 'slotTitle', label: 'Clase con lista de espera', type: 'text', required: true },
      { key: 'waitingCount', label: 'Personas en espera', type: 'number', required: true },
      { key: 'autoPromotedCount', label: 'Promovidos al liberar cupo', type: 'number' },
    ],
  },
  {
    number: 99,
    categoryId: '10.10',
    title: 'Informe semanal para dueño del estudio',
    description: 'Síntesis semanal de ocupación, disciplinas top, suplencias cubiertas, alertas de materiales y margen neto en ARS$.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'ReportesModule tiene cierre mensual de gimnasio (AX-08-100) pero sin reporte semanal del estudio de clases.',
    hostModuleId: 'reportes',
    hostTab: 'estudio_ax10',
    calculatorKind: 'studio_profitability',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    requiresLeadershipApproval: true,
    extraFields: [
      { key: 'weekLabel', label: 'Semana reportada', type: 'text', placeholder: 'Semana 10-16 Mar', required: true },
      { key: 'weeklyOccupancyPct', label: 'Ocupación global (%)', type: 'number', unit: '%', required: true },
      { key: 'ownerSummary', label: 'Conclusiones ejecutivas', type: 'textarea', required: true },
    ],
  },
  {
    number: 100,
    categoryId: '10.10',
    title: 'Plan de mejora por disciplina grupal',
    description: 'Acciones concretas trimestrales sobre grilla, capacitación docente, props o difusión según indicadores de cada disciplina.',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Sin plan de acción estructurado por disciplina de estudio.',
    hostModuleId: 'analitica_avanzada',
    hostTab: 'estudio_ax10',
    privacyTier: 'studio_leadership_private',
    protectionLevel: 'leadership_executive',
    requiresLeadershipApproval: true,
    extraFields: [
      { key: 'discipline', label: 'Disciplina objetivo', type: 'text', required: true },
      { key: 'targetKpi', label: 'Meta operativa', type: 'text', placeholder: 'Subir ocupación tarde de 62% a 80%', required: true },
      { key: 'actionPlan', label: 'Acciones concretas', type: 'textarea', required: true },
    ],
  },
];

function buildCapabilityProfile(seed: RawCapSeed): Ax10CapabilityProfile {
  const catMeta = ATHLONIX_STAGE10_CATEGORIES.find((c) => c.id === seed.categoryId)!;
  const code = `AX-10-${String(seed.number).padStart(3, '0')}`;
  const isLeadershipCap =
    seed.privacyTier === 'studio_leadership_private' || seed.requiresLeadershipApproval;

  return {
    number: seed.number,
    code,
    categoryId: seed.categoryId,
    categoryTitle: catMeta.title,
    title: seed.title,
    description: seed.description,
    auditBaseline: seed.auditBaseline,
    auditEvidence: seed.auditEvidence,
    hostModuleId: seed.hostModuleId,
    hostTab: seed.hostTab,
    allowedRoles: isLeadershipCap
      ? LEADERSHIP_ROLES_WRITE
      : seed.privacyTier === 'studio_member_shared'
      ? MEMBER_SHARED_ROLES
      : STAFF_ROLES_WRITE,
    privacyTier: seed.privacyTier || 'studio_member_shared',
    protectionLevel: seed.protectionLevel || 'studio_shared',
    requiresLeadershipApproval: seed.requiresLeadershipApproval,
    requiresMinorConsentCheck: seed.requiresMinorConsentCheck,
    requiresHealthReferralIfFlagged: seed.requiresHealthReferralIfFlagged,
    lockable: true,
    supportsBatch: seed.supportsBatch,
    calculatorKind: seed.calculatorKind || 'none',
    workflowStates: isLeadershipCap
      ? ['Borrador', 'En Revisión', 'Aprobado', 'Archivado']
      : ['Borrador', 'Publicado', 'En Curso', 'Cerrado'],
    fields: [
      {
        key: 'title',
        label: 'Título operativo del registro',
        type: 'text',
        required: true,
        placeholder: `${code} · ${seed.title}`,
      },
      ...(seed.extraFields || []),
      {
        key: 'notes',
        label: 'Notas adicionales',
        type: 'textarea',
        placeholder: 'Observaciones no clínicas, ubicación en sede o referencias operativas.',
      },
    ],
  };
}

export const ATHLONIX_STAGE10_CAPABILITIES: Ax10CapabilityProfile[] =
  RAW_STAGE10_SEEDS.map(buildCapabilityProfile);

export function getStage10Capability(code: string): Ax10CapabilityProfile | undefined {
  return ATHLONIX_STAGE10_CAPABILITIES.find((c) => c.code === code);
}

export function getStage10AuditSummary(): {
  total: number;
  existente: number;
  parcial: number;
  faltante: number;
  implementedAfterStage10: number;
  pending: number;
} {
  let existente = 0;
  let parcial = 0;
  let faltante = 0;
  for (const cap of ATHLONIX_STAGE10_CAPABILITIES) {
    if (cap.auditBaseline === 'EXISTENTE') existente += 1;
    else if (cap.auditBaseline === 'PARCIAL') parcial += 1;
    else faltante += 1;
  }
  return {
    total: ATHLONIX_STAGE10_CAPABILITIES.length,
    existente,
    parcial,
    faltante,
    implementedAfterStage10: ATHLONIX_STAGE10_CAPABILITIES.length,
    pending: 0,
  };
}
