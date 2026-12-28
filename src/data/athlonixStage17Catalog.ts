import type { SportProRole } from '../types/sportpro';

export type Ax17CategoryId =
  | '17.1'
  | '17.2'
  | '17.3'
  | '17.4'
  | '17.5'
  | '17.6'
  | '17.7'
  | '17.8'
  | '17.9'
  | '17.10';

export type Stage17AuditBaseline = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type Stage17PrivacyTier =
  | 'wellness_participant_shared'
  | 'therapist_session_notes'
  | 'wellness_safety_contraindications_guarded'
  | 'cabin_consumables_ops'
  | 'family_minor_safeguarding'
  | 'wellness_direction_private';

export type Stage17ProtectionLevel = 'STANDARD' | 'CONFIDENTIAL' | 'RESTRICTED';

export type Stage17FieldType = 'text' | 'number' | 'date' | 'select' | 'boolean' | 'textarea' | 'url';

export type Stage17CalculatorKind =
  | 'treatment_safety_protocol'
  | 'experience_comfort_trend'
  | 'recovery_circuit_capacity'
  | 'consumables_allergy_stock'
  | 'cabin_occupancy_quality_noise';

export interface Ax17CapabilityField {
  key: string;
  label: string;
  type: Stage17FieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  unit?: string;
  min?: number;
  max?: number;
}

export interface Ax17CapabilityProfile {
  number: number;
  code: string;
  categoryId: Ax17CategoryId;
  categoryTitle: string;
  title: string;
  description: string;
  hostModuleId: string;
  auditBaseline: Stage17AuditBaseline;
  auditEvidence: string;
  privacyTier: Stage17PrivacyTier;
  protectionLevel: Stage17ProtectionLevel;
  allowedRoles: SportProRole[];
  writeRoles: SportProRole[];
  workflowStates: string[];
  lockable: boolean;
  supportsBatch: boolean;
  requiresMinorConsent?: boolean;
  requiresProtocolVerification?: boolean;
  requiresContraindicationGuard?: boolean;
  requiresAllergySourceGuard?: boolean;
  calculatorKind: Stage17CalculatorKind;
  fields: Ax17CapabilityField[];
}

export interface Ax17CategoryMeta {
  id: Ax17CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  hostModules: string[];
  accentColor: string;
}

export const STAGE17_LOCAL_ANALYTICS_NOTICE =
  'Motor determinístico local de bienestar, cabinas y recuperación sin IA paga: reglas de seguridad por modalidad, contraste de confort entre visitas, circuitos por estaciones, vencimiento/alergias de insumos y ocupación/calidad operan con código propio y librerías gratuitas.';

export const STAGE17_NON_CLINICAL_BOUNDARY_NOTICE =
  'ALCANCE NO CLÍNICO DE RECUPERACIÓN, MASOTERAPIA Y BIENESTAR: ATHLONIX no emite diagnósticos médicos, tratamientos kinésicos ni prescripciones clínicas automáticas. Las contraindicaciones declaradas, alergias cosméticas y derivaciones ante síntomas o a kinesiología muestran fuente declarada y requieren revisión o intervención de profesional habilitado.';

export const STAGE17_WELLNESS_MODALITIES: string[] = [
  'Masaje Deportivo',
  'Masaje de Relajación',
  'Movilidad Asistida Suave',
  'Descarga Muscular',
  'Presoterapia Secuencial',
  'Termoterapia Habilitada',
  'Crioterapia con Protocolo',
  'Circuito de Hidroterapia',
  'Liberación Miofascial',
  'Sesión de Respiración y Descanso',
];

export const STAGE17_CABIN_ZONES: string[] = [
  'Cabina 1 — Masoterapia Deportiva',
  'Cabina 2 — Relajación y Miofascial',
  'Cabina 3 — Presoterapia y Descarga',
  'Box Crioterapia / Inmersión Controlada',
  'Circuito Hidroterapia & Movilidad',
  'Sala Silenciosa — Respiración & Estiramiento',
];

export const STAGE17_PRESSURE_LEVELS: string[] = [
  'Muy Suave (Relajación)',
  'Suave / Moderada',
  'Media Balanceada',
  'Firme (Descarga Profunda según criterio)',
];

export const STAGE17_RECOMMENDED_ENV_RANGES = {
  cabinTempMinC: 19,
  cabinTempMaxC: 25,
  maxQuietNoiseDb: 48,
  defaultHygieneBufferMin: 15,
};

export const ATHLONIX_STAGE17_CATEGORIES: Ax17CategoryMeta[] = [
  {
    id: '17.1',
    title: 'Catálogo de tratamientos',
    shortTitle: 'Tratamientos',
    description: 'Modalidades no invasivas disponibles, masaje deportivo/relajación, movilidad asistida, presoterapia, termoterapia, crioterapia con protocolo, hidroterapia y liberación miofascial.',
    hostModules: ['recuperacion_wellness', 'kinesiologia_rtp'],
    accentColor: '#2E8B6D',
  },
  {
    id: '17.2',
    title: 'Reserva y preparación de sesión',
    shortTitle: 'Reserva Cabina',
    description: 'Preferencias previas, contraindicaciones declaradas para revisión, consentimiento específico, duración configurable, asignación cabina-profesional, checklist, productos y hoja de cierre.',
    hostModules: ['turnos', 'recuperacion_wellness'],
    accentColor: '#2B8499',
  },
  {
    id: '17.3',
    title: 'Seguimiento de experiencia',
    shortTitle: 'Experiencia',
    description: 'Encuesta post-sesión, satisfacción, diario opcional de sensación, reacciones comunicadas, continuidad, comparador percibido entre visitas, pausa, reclamos y resumen próxima visita.',
    hostModules: ['encuestas', 'recuperacion_wellness'],
    accentColor: '#3B7DDD',
  },
  {
    id: '17.4',
    title: 'Protocolos y seguridad de servicio',
    shortTitle: 'Seguridad',
    description: 'Higiene entre turnos, sanitización de camilla, temperatura ambiental, checklist pre-uso, mantenimiento, suspensión por rango, incidentes, derivación y auditoría.',
    hostModules: ['instalaciones', 'mantenimiento', 'emergencias'],
    accentColor: '#C83246',
  },
  {
    id: '17.5',
    title: 'Circuitos de recuperación',
    shortTitle: 'Circuitos',
    description: 'Constructor por tiempo, estaciones de movilidad suave, recuperación post evento, aforo por zona, reservas por equipo, orden de paso, uso por estación y delegaciones.',
    hostModules: ['recuperacion_wellness', 'turnos'],
    accentColor: '#2B8499',
  },
  {
    id: '17.6',
    title: 'Gestión de productos y consumibles',
    shortTitle: 'Insumos',
    description: 'Aceites y cremas, trazabilidad por lote, vencimientos, alergias declaradas a cosméticos, stock de textiles/sábanas, descartables, proveedores, almacenamiento y consumo mensual.',
    hostModules: ['inventario', 'compras_proveedores'],
    accentColor: '#C68A32',
  },
  {
    id: '17.7',
    title: 'Profesionales y cabinas',
    shortTitle: 'Terapeutas',
    description: 'Especialidades del terapeuta, agenda por cabina, buffer entre turnos, sustituciones, evaluación de atención, capacitación, credenciales, supervisión y ocupación.',
    hostModules: ['recursos_humanos', 'turnos', 'cursos'],
    accentColor: '#3B7DDD',
  },
  {
    id: '17.8',
    title: 'Servicio a deportistas',
    shortTitle: 'Deportistas',
    description: 'Agenda postpartido, recuperación en concentración, preferencias, coordinación con PF, derivación a kinesiología, consentimiento menor, delegaciones y resumen no clínico.',
    hostModules: ['kinesiologia_rtp', 'portal_familias', 'eventos', 'entrenamientos'],
    accentColor: '#6E5DC6',
  },
  {
    id: '17.9',
    title: 'Paquetes y programas de bienestar',
    shortTitle: 'Paquetes',
    description: 'Paquetes por objetivo, programas mensuales, planes frecuentes, membresías wellness, beneficios corporativos, talleres de automasaje seguro, adultos mayores, relajación y renovación.',
    hostModules: ['becas_beneficios', 'finanzas', 'cursos', 'encuestas'],
    accentColor: '#735EC2',
  },
  {
    id: '17.10',
    title: 'Operación y calidad del centro',
    shortTitle: 'Calidad Centro',
    description: 'Ocupación de cabinas, análisis de cancelaciones, turnaround medio, puntualidad, observaciones, privacidad de cabinas, apertura/cierre, ruido ambiental e informe mensual.',
    hostModules: ['reportes', 'analitica_avanzada', 'instalaciones'],
    accentColor: '#B54B74',
  },
];

const LEADERSHIP_WRITE: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const WELLNESS_STAFF_WRITE: SportProRole[] = [
  ...LEADERSHIP_WRITE,
  'Director Técnico (DT)',
  'Fisioterapeuta',
  'Preparador Físico',
  'Profesor',
  'Entrenador',
];
const SAFETY_GUARDED_WRITE: SportProRole[] = [
  ...LEADERSHIP_WRITE,
  'Director Técnico (DT)',
  'Fisioterapeuta',
];
const GUARDED_READ: SportProRole[] = [
  ...LEADERSHIP_WRITE,
  'Director Técnico (DT)',
  'Fisioterapeuta',
  'Preparador Físico',
  'Usuario general',
  'Atleta/Deportista',
  'Cliente',
];
const STAFF_ONLY_READ: SportProRole[] = [
  ...WELLNESS_STAFF_WRITE,
  'Nutricionista',
];
const ALL_WELLNESS_READ: SportProRole[] = [
  ...WELLNESS_STAFF_WRITE,
  'Nutricionista',
  'Atleta/Deportista',
  'Cliente',
  'Alumno',
  'Usuario general',
];

const BASE_WORKFLOW = ['Borrador', 'Activo', 'Validado', 'Cerrado'];

interface CapSeedSpec {
  num: number;
  cat: Ax17CategoryId;
  title: string;
  desc: string;
  host: string;
  baseline: Stage17AuditBaseline;
  evidence: string;
  tier: Stage17PrivacyTier;
  protection?: Stage17ProtectionLevel;
  readRoles?: SportProRole[];
  writeRoles?: SportProRole[];
  calc: Stage17CalculatorKind;
  lockable?: boolean;
  batch?: boolean;
  minorConsent?: boolean;
  protocolReq?: boolean;
  contraindicationGuard?: boolean;
  allergySourceGuard?: boolean;
  extraFields?: Ax17CapabilityField[];
}

const CORE_WELLNESS_FIELDS: Ax17CapabilityField[] = [
  { key: 'modalityName', label: 'Modalidad / Servicio de bienestar', type: 'select', options: STAGE17_WELLNESS_MODALITIES },
  { key: 'pressurePreference', label: 'Preferencia de presión', type: 'select', options: STAGE17_PRESSURE_LEVELS },
  { key: 'summaryNotes', label: 'Observación operativa / descriptiva (sin diagnóstico médico)', type: 'textarea', placeholder: 'Registrar pauta operativa no clínica...' },
];

const CAP_SPECS: CapSeedSpec[] = [
  // ============================================================================
  // 17.1 Catálogo de tratamientos (001-010)
  // ============================================================================
  {
    num: 1, cat: '17.1',
    title: 'Ficha de masaje deportivo por modalidad',
    desc: 'Catálogo operativo de técnicas de masaje deportivo pre-competencia, mantenimiento y descarga no clínica.',
    host: 'recuperacion_wellness', baseline: 'PARCIAL',
    evidence: 'AX-01-026 y kinesiologia_rtp cubrían texto libre sin ficha parametrizada de masaje deportivo por modalidad.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol', batch: true,
    extraFields: [
      { key: 'sessionTimingFocus', label: 'Momento deportivo', type: 'select', options: ['Pre-Competencia Activación', 'Post-Competencia Descarga', 'Mantenimiento Semanal'] },
      { key: 'durationMinutes', label: 'Duración estándar (min)', type: 'number', min: 15, max: 120 },
    ],
  },
  {
    num: 2, cat: '17.1',
    title: 'Servicio de masaje de relajación',
    desc: 'Ficha de servicio de relajación muscular suave, ritmo pausado y confort ambiental sin finalidad clínica.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin servicio específico de masaje de relajación diferenciado del área clínica.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'aromatherapyAllowed', label: 'Aromaterapia neutra apta', type: 'boolean' },
      { key: 'durationMinutes', label: 'Duración estándar (min)', type: 'number', min: 20, max: 90 },
    ],
  },
  {
    num: 3, cat: '17.1',
    title: 'Sesión de movilidad asistida',
    desc: 'Estiramientos y rangos suaves asistidos en camilla o colchoneta respetando tolerancia declarada por el usuario.',
    host: 'recuperacion_wellness', baseline: 'PARCIAL',
    evidence: 'Existes sesiones de movilidad en Stage 4/9 sin protocolo específico de camilla asistida de spa.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'targetBodyZones', label: 'Zonas enfocadas (ej. cadera, torácica)', type: 'text', required: true },
    ],
  },
  {
    num: 4, cat: '17.1',
    title: 'Sesión de descarga muscular según criterio profesional',
    desc: 'Descarga muscular intensa planificada según tolerancia del usuario y criterio del operador habilitado.',
    host: 'recuperacion_wellness', baseline: 'PARCIAL',
    evidence: 'Rol AX-02-047 existía en catálogo sin ficha operativa de criterio profesional y control de presión.',
    tier: 'therapist_session_notes', protection: 'CONFIDENTIAL', calc: 'treatment_safety_protocol', protocolReq: true,
    extraFields: [
      { key: 'operatorCredentialVerified', label: 'Competencia de operador verificada', type: 'boolean', required: true },
      { key: 'protocolVerified', label: 'Protocolo interno verificado', type: 'boolean', required: true },
    ],
  },
  {
    num: 5, cat: '17.1',
    title: 'Servicio de presoterapia con protocolo del centro',
    desc: 'Sesión con botas secuenciales bajo presión nominal parametrizada y revisión previa de contraindicaciones.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin ficha parametrizada de presión nominal, ciclos ni protocolo de presoterapia.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol', protocolReq: true,
    extraFields: [
      { key: 'pressureMmHgSetting', label: 'Presión nominal protocolo (mmHg)', type: 'number', min: 20, max: 120, required: true },
      { key: 'protocolVerified', label: 'Protocolo del centro verificado', type: 'boolean', required: true },
    ],
  },
  {
    num: 6, cat: '17.1',
    title: 'Sesión de termoterapia habilitada',
    desc: 'Aplicación de calor superficial o sauna seco/húmedo dentro de banda segura de temperatura y tiempo.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin registro ni control de temperatura máxima y duración para termoterapia.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol', protocolReq: true,
    extraFields: [
      { key: 'modalityTempC', label: 'Temperatura objetivo (°C)', type: 'number', min: 35, max: 90, required: true },
      { key: 'exposureMinutes', label: 'Tiempo máximo de exposición (min)', type: 'number', min: 5, max: 35, required: true },
      { key: 'protocolVerified', label: 'Protocolo térmico verificado', type: 'boolean', required: true },
    ],
  },
  {
    num: 7, cat: '17.1',
    title: 'Sesión de crioterapia solo con protocolo y personal competente',
    desc: 'Inmersión fría o criocabina habilitada estrictamente cuando consta protocolo firmado y operador competente.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin bloqueo técnico ni validación obligatoria de protocolo y credencial para crioterapia.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'RESTRICTED',
    readRoles: GUARDED_READ, writeRoles: SAFETY_GUARDED_WRITE,
    calc: 'treatment_safety_protocol', protocolReq: true, lockable: true,
    extraFields: [
      { key: 'cryoTempC', label: 'Temperatura registrada (°C)', type: 'number', min: -160, max: 18, required: true },
      { key: 'exposureMinutes', label: 'Exposición máx. (min)', type: 'number', min: 1, max: 15, required: true },
      { key: 'protocolVerified', label: 'Protocolo de crioterapia verificado', type: 'boolean', required: true },
      { key: 'operatorCredentialVerified', label: 'Personal competente habilitado', type: 'boolean', required: true },
    ],
  },
  {
    num: 8, cat: '17.1',
    title: 'Circuito de hidroterapia',
    desc: 'Recorrido de contraste térmico acuático o hidromasaje recreativo con tiempos sugeridos entre piletas.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin configuración de estaciones de contraste ni tiempos por vaso en recuperación.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'stationsCount', label: 'Cantidad de estaciones de agua', type: 'number', min: 1, max: 8 },
      { key: 'stationMinutes', label: 'Minutos por estación', type: 'number', min: 2, max: 30 },
    ],
  },
  {
    num: 9, cat: '17.1',
    title: 'Servicio de liberación miofascial',
    desc: 'Técnicas manuales o con herramientas no invasivas de descarga miofascial registradas con zona y tolerancia.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin ficha diferenciada para liberación miofascial manual o instrumental.',
    tier: 'therapist_session_notes', protection: 'CONFIDENTIAL', calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'toolOrManual', label: 'Modo utilizado', type: 'select', options: ['Manual exclusivo', 'Pistola percusión suave', 'Foam roller / Pelota asistida'] },
    ],
  },
  {
    num: 10, cat: '17.1',
    title: 'Ficha de tratamientos no invasivos disponibles',
    desc: 'Catálogo maestro institucional de servicios no invasivos habilitados, contraindicaciones generales y tarifas de referencia.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin catálogo maestro unificado de modalidades no invasivas por sede y cabina.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol', batch: true, lockable: true,
    extraFields: [
      { key: 'nonInvasiveDeclared', label: 'Confirmado 100% no invasivo (sin actos médicos)', type: 'boolean', required: true },
    ],
  },

  // ============================================================================
  // 17.2 Reserva y preparación de sesión (011-020)
  // ============================================================================
  {
    num: 11, cat: '17.2',
    title: 'Formulario de preferencias de tratamiento',
    desc: 'Registro previo de música ambiental, temperatura de camilla, foco corporal y zonas a evitar.',
    host: 'turnos', baseline: 'FALTANTE',
    evidence: 'BookingsModule permitía reservar turno sin formulario de preferencias sensoriales ni foco corporal.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'focusZones', label: 'Zonas solicitadas', type: 'text', required: true },
      { key: 'avoidZones', label: 'Zonas a evitar', type: 'text' },
    ],
  },
  {
    num: 12, cat: '17.2',
    title: 'Registro de contraindicaciones declaradas para revisión',
    desc: 'Declaración jurada de lesiones recientes, fiebre, cirugías o sensibilidad para revisión obligatoria antes de atender (sin diagnóstico automático).',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'ficha_medica guardaba antecedentes generales; faltaba bloqueo operativo previo a sesión de cabina.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'RESTRICTED',
    readRoles: GUARDED_READ, writeRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Fisioterapeuta', 'Usuario general', 'Cliente', 'Atleta/Deportista'],
    calc: 'treatment_safety_protocol', contraindicationGuard: true,
    extraFields: [
      { key: 'hasDeclaredContraindication', label: '¿Declara contraindicación o alerta previa?', type: 'boolean', required: true },
      { key: 'declaredSource', label: 'Fuente declarada', type: 'text', required: true, placeholder: 'Declarado por titular / constancia médica externa' },
      { key: 'reviewedByOperator', label: 'Revisado por profesional antes de iniciar', type: 'boolean' },
    ],
  },
  {
    num: 13, cat: '17.2',
    title: 'Consentimiento específico por modalidad',
    desc: 'Aceptación informada de alcance no clínico, condiciones y cuidados de la modalidad seleccionada.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'documentos proveía notas genéricas sin consentimiento por modalidad específica de spa/recuperación.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'treatment_safety_protocol', minorConsent: true, lockable: true,
    extraFields: [
      { key: 'modalityConsentVerified', label: 'Consentimiento informado aceptado', type: 'boolean', required: true },
    ],
  },
  {
    num: 14, cat: '17.2',
    title: 'Duración configurable por tipo de servicio',
    desc: 'Parametrización de bloque neto de atención (25/45/60/75 min) más buffer de higienización por servicio.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'BookingsModule manejaba horarios por turno sin regla duración + buffer por tipo de tratamiento.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, writeRoles: WELLNESS_STAFF_WRITE, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'durationMinutes', label: 'Duración de sesión (min)', type: 'number', min: 15, max: 120, required: true },
      { key: 'requiredHygieneBufferMin', label: 'Buffer higiene entre turnos (min)', type: 'number', min: 10, max: 45, required: true },
    ],
  },
  {
    num: 15, cat: '17.2',
    title: 'Asignación de cabina y profesional',
    desc: 'Vinculación sin solapamiento entre cabina equipada, terapeuta habilitado y horario reservado.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'BookingsModule asignaba espacio sin validar terapeuta ni equipamiento específico de cabina.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise', batch: true,
    extraFields: [
      { key: 'cabinTempC', label: 'Temperatura preparada de cabina (°C)', type: 'number', min: 16, max: 30 },
    ],
  },
  {
    num: 16, cat: '17.2',
    title: 'Checklist previo a recibir al usuario',
    desc: 'Verificación de camilla vestida, insumos dispuestos, temperatura agradable, luz tenue y revisión de ficha.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin lista de preparación previa de cabina previa al ingreso del cliente/deportista.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'cleanLinenReady', label: 'Sábanas e insumos listos', type: 'boolean', required: true },
      { key: 'contraindicationChecked', label: 'Contraindicaciones verificadas', type: 'boolean', required: true },
    ],
  },
  {
    num: 17, cat: '17.2',
    title: 'Registro de productos utilizados',
    desc: 'Trazabilidad de aceite, gel, crema neutra o elemento aplicado durante la sesión con código de lote.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin vinculación entre sesión atendida y lote de aceite/crema aplicado.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'productName', label: 'Producto utilizado', type: 'text', required: true },
      { key: 'lotNumber', label: 'Número de lote', type: 'text', required: true },
    ],
  },
  {
    num: 18, cat: '17.2',
    title: 'Preferencia de presión o intensidad comunicada',
    desc: 'Escala clara de presión comunicada antes y ajustada durante la sesión según comodidad del usuario.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin registro longitudinal de intensidad de presión tolerada por usuario.',
    tier: 'therapist_session_notes', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'pressureScore1to5', label: 'Nivel de intensidad preferido (1-5)', type: 'number', min: 1, max: 5, required: true },
    ],
  },
  {
    num: 19, cat: '17.2',
    title: 'Confirmación de sesión y condiciones',
    desc: 'Comprobante de reserva confirmada con horarios, recomendaciones de llegada, hidratación y política de cancelación.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'BookingsModule confirmaba cupo pero sin detalle de preparación e hidratación previa a cabina.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'arrivalLeadMin', label: 'Anticipación sugerida (min)', type: 'number', min: 5, max: 30 },
    ],
  },
  {
    num: 20, cat: '17.2',
    title: 'Hoja de cierre y recomendaciones del profesional',
    desc: 'Resumen post-sesión con pautas generales de hidratación y descanso (expresamente no clínico ni diagnóstico).',
    host: 'recuperacion_wellness', baseline: 'PARCIAL',
    evidence: 'Stage5 cerraba evoluciones kinésicas clínicas; faltaba hoja no clínica para masoterapia y bienestar.',
    tier: 'therapist_session_notes', protection: 'CONFIDENTIAL', calc: 'experience_comfort_trend', lockable: true,
    extraFields: [
      { key: 'hydrationReminderSent', label: 'Recomendación general de hidratación y descanso entregada', type: 'boolean' },
    ],
  },

  // ============================================================================
  // 17.3 Seguimiento de experiencia (021-030)
  // ============================================================================
  {
    num: 21, cat: '17.3',
    title: 'Encuesta de confort después de sesión',
    desc: 'Valoración simple 1-10 del confort térmico, trato, presión y alivio subjetivo tras salir de cabina.',
    host: 'encuestas', baseline: 'PARCIAL',
    evidence: 'OperationalModuleRenderer cubría encuestas generales sin métricas de confort de cabina y presión.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'comfortScore1to10', label: 'Confort percibido post-sesión (1-10)', type: 'number', min: 1, max: 10, required: true },
    ],
  },
  {
    num: 22, cat: '17.3',
    title: 'Registro de satisfacción por tratamiento',
    desc: 'Indicador segmentado por modalidad para evaluar percepción del usuario por servicio ofrecido.',
    host: 'encuestas', baseline: 'FALTANTE',
    evidence: 'Sin desagregación de satisfacción por modalidad de masaje, presoterapia o crioterapia.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'satisfactionScore1to5', label: 'Satisfacción general (1-5)', type: 'number', min: 1, max: 5, required: true },
    ],
  },
  {
    num: 23, cat: '17.3',
    title: 'Diario opcional de sensación posterior',
    desc: 'Autoreporte opcional a las 24h sobre sensación de ligereza, descanso nocturno y relajación.',
    host: 'recuperacion_wellness', baseline: 'PARCIAL',
    evidence: 'recuperacion_wellness registraba wellness genérico sin vinculación a sesión previa de cabina.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'sensation24hScore', label: 'Sensación de bienestar a 24h (1-10)', type: 'number', min: 1, max: 10 },
    ],
  },
  {
    num: 24, cat: '17.3',
    title: 'Seguimiento de preferencia de modalidad',
    desc: 'Histórico de modalidades mejor recibidas por cada usuario para agilizar futuras reservas.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin perfil histórico de afinidad de modalidad por socio/deportista.',
    tier: 'wellness_participant_shared', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'preferredDurationMin', label: 'Duración habitual preferida (min)', type: 'number', min: 20, max: 90 },
    ],
  },
  {
    num: 25, cat: '17.3',
    title: 'Registro de reacciones comunicadas por usuario',
    desc: 'Registro reservado de molestias, enrojecimiento o sensibilidad comunicada post-sesión para ajuste preventivo.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin bitácora específica de reacciones cutáneas o molestias comunicadas tras uso de cabina.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'RESTRICTED',
    readRoles: GUARDED_READ, writeRoles: WELLNESS_STAFF_WRITE, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'reactionReported', label: '¿Comunicó reacción o molestia?', type: 'boolean', required: true },
      { key: 'declaredSource', label: 'Origen del reporte', type: 'text', required: true, placeholder: 'Comunicado por usuario / responsable' },
    ],
  },
  {
    num: 26, cat: '17.3',
    title: 'Control de continuidad de sesiones',
    desc: 'Seguimiento de regularidad entre visitas para evitar abandonos y sostener hábitos de recuperación.',
    host: 'recuperacion_wellness', baseline: 'PARCIAL',
    evidence: 'AttendanceModule cubría presentismo general pero no cadencia de sesiones de cabina.',
    tier: 'wellness_participant_shared', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'daysSinceLastSession', label: 'Días desde última sesión', type: 'number', min: 0, max: 365 },
    ],
  },
  {
    num: 27, cat: '17.3',
    title: 'Comparador de valoración percibida entre visitas',
    desc: 'Contraste determinístico entre el confort inicial y el confort de la visita actual sin diagnósticos.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin comparador cuantitativo de confort percibido entre sesiones consecutivas.',
    tier: 'therapist_session_notes', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'previousComfortScore', label: 'Confort visita anterior (1-10)', type: 'number', min: 1, max: 10, required: true },
      { key: 'comfortScore1to10', label: 'Confort visita actual (1-10)', type: 'number', min: 1, max: 10, required: true },
    ],
  },
  {
    num: 28, cat: '17.3',
    title: 'Solicitud de pausa o modificación de tratamiento',
    desc: 'Pedido del usuario o del profesional para pausar o cambiar de modalidad con trazabilidad.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin flujo formal para pausar o ajustar modalidad dentro de un paquete activo.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'requestedChangeType', label: 'Acción solicitada', type: 'select', options: ['Pausa temporal', 'Cambio a modalidad más suave', 'Reducción de presión', 'Derivación a evaluación'] },
    ],
  },
  {
    num: 29, cat: '17.3',
    title: 'Registro de reclamos por experiencia',
    desc: 'Canal privado de seguimiento para quejas de puntualidad, ruido, temperatura o atención en cabina.',
    host: 'encuestas', baseline: 'PARCIAL',
    evidence: 'mesa_ayuda cubría tickets generales sin tipificación reservada de experiencia en spa/cabina.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: LEADERSHIP_WRITE, writeRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Cliente', 'Usuario general'],
    calc: 'cabin_occupancy_quality_noise', lockable: true,
    extraFields: [
      { key: 'complaintCategory', label: 'Motivo del reclamo', type: 'select', options: ['Puntualidad', 'Temperatura/Ambiente', 'Ruido Externo', 'Presión/Técnica', 'Higiene/Textiles'] },
    ],
  },
  {
    num: 30, cat: '17.3',
    title: 'Resumen de preferencias para próxima visita',
    desc: 'Ficha consolidada lista para cabina con aceite preferido, presión, temperatura y alergias verificadas.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin vista rápida de preferencias acumuladas al abrir un nuevo turno de cabina.',
    tier: 'therapist_session_notes', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'nextVisitPriorityNote', label: 'Nota de confort próxima visita', type: 'text', required: true },
    ],
  },

  // ============================================================================
  // 17.4 Protocolos y seguridad de servicio (031-040)
  // ============================================================================
  {
    num: 31, cat: '17.4',
    title: 'Checklist de higiene de cabina entre turnos',
    desc: 'Verificación obligatoria de recambio de lencería, ventilación, limpieza de superficies y reposición.',
    host: 'instalaciones', baseline: 'PARCIAL',
    evidence: 'FacilitiesAndGymModules registraba limpieza general sin chequeo obligatorio cabina-por-cabina entre turnos.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'treatment_safety_protocol', batch: true,
    extraFields: [
      { key: 'hygieneChecklistPassed', label: 'Higiene entre turnos aprobada', type: 'boolean', required: true },
    ],
  },
  {
    num: 32, cat: '17.4',
    title: 'Registro de sanitización de camilla',
    desc: 'Log con horario, operador y producto desinfectante aprobado usado en camilla y apoya-cabezas.',
    host: 'instalaciones', baseline: 'FALTANTE',
    evidence: 'Sin bitácora específica de desinfección de camillas y apoya-cabezas.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'sanitizerProductName', label: 'Desinfectante utilizado', type: 'text', required: true },
      { key: 'stretcherSanitized', label: 'Camilla sanitizada y protegida', type: 'boolean', required: true },
    ],
  },
  {
    num: 33, cat: '17.4',
    title: 'Control de temperatura ambiental de sala',
    desc: 'Medición periódica de temperatura y ventilación por cabina para garantizar confort térmico (19–25 °C).',
    host: 'instalaciones', baseline: 'FALTANTE',
    evidence: 'Sin control ambiental por cabina con alertas fuera de banda.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'cabinTempC', label: 'Temperatura ambiental medida (°C)', type: 'number', min: 10, max: 40, required: true },
    ],
  },
  {
    num: 34, cat: '17.4',
    title: 'Lista de verificación de equipo antes de uso',
    desc: 'Chequeo de mangueras de presoterapia, termostato, cables, agua y botones de paro antes de cada turno.',
    host: 'instalaciones', baseline: 'FALTANTE',
    evidence: 'Sin checklist técnico previo de equipamiento de spa/recuperación.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'equipmentUnitName', label: 'Equipo verificado', type: 'text', required: true },
      { key: 'preUseCheckPassed', label: 'Verificación pre-uso aprobada', type: 'boolean', required: true },
    ],
  },
  {
    num: 35, cat: '17.4',
    title: 'Registro de mantenimiento preventivo del equipo',
    desc: 'Calendario técnico de calibración, filtros y revisión eléctrica de equipos de cabina.',
    host: 'instalaciones', baseline: 'PARCIAL',
    evidence: 'FacilitiesAndGymModules cubría tickets generales de mantenimiento sin ficha técnica de equipos de cabina.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'nextPreventiveDueDate', label: 'Próximo mantenimiento preventivo', type: 'date', required: true },
    ],
  },
  {
    num: 36, cat: '17.4',
    title: 'Procedimiento de suspensión por parámetro fuera de rango',
    desc: 'Bloqueo preventivo inmediato de cabina o equipo ante temperatura, presión, higiene o fallo fuera de umbral.',
    host: 'emergencias', baseline: 'FALTANTE',
    evidence: 'Sin procedimiento automático/manual de suspensión de cabina por parámetro fuera de banda.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, writeRoles: SAFETY_GUARDED_WRITE, calc: 'treatment_safety_protocol', lockable: true,
    extraFields: [
      { key: 'outOfRangeParameter', label: 'Parámetro fuera de rango', type: 'text', required: true },
      { key: 'equipmentSuspended', label: 'Cabina/Equipo suspendido preventivamente', type: 'boolean', required: true },
    ],
  },
  {
    num: 37, cat: '17.4',
    title: 'Registro de incidentes durante servicio',
    desc: 'Parte reservado de incidentes, mareos, fallas técnicas o percances en sala con acción inmediata tomada.',
    host: 'emergencias', baseline: 'PARCIAL',
    evidence: 'EmergencyModule cubría incidentes generales sin contexto específico de cabina de masoterapia/spa.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'RESTRICTED',
    readRoles: GUARDED_READ, writeRoles: WELLNESS_STAFF_WRITE, calc: 'treatment_safety_protocol', lockable: true,
    extraFields: [
      { key: 'incidentType', label: 'Tipo de incidente', type: 'select', options: ['Malestar/Mareo leve', 'Sensibilidad cutánea', 'Falla de equipo', 'Resbalón en zona húmeda', 'Otro'] },
    ],
  },
  {
    num: 38, cat: '17.4',
    title: 'Ruta de derivación ante síntomas inesperados',
    desc: 'Protocolo reservado de derivación a profesional de salud habilitado ante síntomas inusuales (sin diagnosticar).',
    host: 'emergencias', baseline: 'FALTANTE',
    evidence: 'Sin protocolo reservado de derivación externa/clínica desde cabinas no clínicas.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'RESTRICTED',
    readRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Fisioterapeuta'],
    writeRoles: SAFETY_GUARDED_WRITE, calc: 'treatment_safety_protocol', lockable: true,
    extraFields: [
      { key: 'referralTargetRole', label: 'Profesional destinatario de derivación', type: 'select', options: ['Kinesiología / Fisioterapia', 'Médico de Guardia / Emergencia', 'Médico Deportólogo', 'Evaluación Externa'] },
      { key: 'declaredSource', label: 'Responsable que activa derivación', type: 'text', required: true },
    ],
  },
  {
    num: 39, cat: '17.4',
    title: 'Control de credenciales del operador',
    desc: 'Verificación de capacitaciones internas, matrícula/certificación y habilitación para aparatología de cabina.',
    host: 'recursos_humanos', baseline: 'PARCIAL',
    evidence: 'HRModule gestionaba legajos generales sin matriz habilitante por modalidad de spa/recuperación.',
    tier: 'wellness_direction_private', protection: 'RESTRICTED',
    readRoles: STAFF_ONLY_READ, writeRoles: LEADERSHIP_WRITE, calc: 'cabin_occupancy_quality_noise', lockable: true,
    extraFields: [
      { key: 'operatorCredentialVerified', label: 'Credencial habilitante vigente', type: 'boolean', required: true },
      { key: 'credentialExpiryDate', label: 'Vencimiento habilitación', type: 'date', required: true },
    ],
  },
  {
    num: 40, cat: '17.4',
    title: 'Auditoría de aplicación de protocolo interno',
    desc: 'Revisión periódica de cumplimiento de consentimientos, higiene, tiempos de exposición y registro de lotes.',
    host: 'reportes', baseline: 'FALTANTE',
    evidence: 'Sin auditoría interna consolidada de cumplimiento de protocolos de bienestar.',
    tier: 'wellness_direction_private', protection: 'RESTRICTED',
    readRoles: LEADERSHIP_WRITE, writeRoles: LEADERSHIP_WRITE, calc: 'cabin_occupancy_quality_noise', lockable: true,
    extraFields: [
      { key: 'auditScorePct', label: 'Cumplimiento auditado (%)', type: 'number', min: 0, max: 100, required: true },
    ],
  },

  // ============================================================================
  // 17.5 Circuitos de recuperación (041-050)
  // ============================================================================
  {
    num: 41, cat: '17.5',
    title: 'Constructor de circuito de recuperación por tiempo',
    desc: 'Armado determinístico de estaciones secuenciales (movilidad, presoterapia, frío/calor, relajación) ajustado al tiempo disponible.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin constructor de circuitos multi-estación con cálculo total de minutos y transiciones.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity', batch: true,
    extraFields: [
      { key: 'stationsCount', label: 'Cantidad de estaciones', type: 'number', min: 1, max: 10, required: true },
      { key: 'stationMinutes', label: 'Minutos por estación', type: 'number', min: 3, max: 45, required: true },
      { key: 'transitionMinutes', label: 'Minutos transición entre estaciones', type: 'number', min: 1, max: 15 },
    ],
  },
  {
    num: 42, cat: '17.5',
    title: 'Secuencia de estaciones de movilidad suave',
    desc: 'Estaciones progresivas de descarga y movilidad suave sin carga máxima para regeneración.',
    host: 'entrenamientos', baseline: 'FALTANTE',
    evidence: 'TrainingsModule carecía de secuencia guiada específica de estaciones regenerativas post-esfuerzo.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'sequenceOrderSummary', label: 'Orden de estaciones', type: 'text', required: true },
    ],
  },
  {
    num: 43, cat: '17.5',
    title: 'Agenda de recuperación post evento',
    desc: 'Ventana horaria dedicada tras torneos, maratones o partidos con flujo escalonado de atención.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'BookingsModule permitía turnos sueltos sin plantilla de ventana masiva post-evento.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity', batch: true,
    extraFields: [
      { key: 'eventReference', label: 'Evento / Partido de origen', type: 'text', required: true },
    ],
  },
  {
    num: 44, cat: '17.5',
    title: 'Control de aforo por zona de recuperación',
    desc: 'Límite máximo simultáneo de usuarios por zona húmeda, sala de presoterapia o box térmico.',
    host: 'instalaciones', baseline: 'PARCIAL',
    evidence: 'FacilitiesAndGymModules controlaba aforo de gimnasio general sin desglose por zonas húmedas/cabinas.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'zoneMaxCapacity', label: 'Cupo máximo simultáneo', type: 'number', min: 1, max: 60, required: true },
      { key: 'activeUsersInZone', label: 'Usuarios activos actuales', type: 'number', min: 0, max: 60, required: true },
    ],
  },
  {
    num: 45, cat: '17.5',
    title: 'Reserva de estaciones por equipo',
    desc: 'Bloqueo grupal de estaciones para clubes o planteles con turnos rotativos asignados.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'BookingsModule tenía inscripción individual sin bloqueo por equipo/estación.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity', batch: true,
    extraFields: [
      { key: 'athletesPerWave', label: 'Deportistas por tanda', type: 'number', min: 1, max: 30, required: true },
    ],
  },
  {
    num: 46, cat: '17.5',
    title: 'Orden de paso por tratamientos',
    desc: 'Regla secuencial operativa (ej. movilidad suave -> presoterapia -> ducha/hidroterapia) sin cruces.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin validación de orden lógico de estaciones dentro de un circuito de spa deportivo.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'sequenceOrderSummary', label: 'Secuencia obligatoria de paso', type: 'text', required: true },
    ],
  },
  {
    num: 47, cat: '17.5',
    title: 'Registro de tiempo de uso de cada estación',
    desc: 'Control efectivo de minutos de permanencia por usuario en hidroterapia, crioterapia o botas.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin medición de tiempo real utilizado por estación para seguridad y rotación.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'actualStationMinutes', label: 'Tiempo real registrado (min)', type: 'number', min: 1, max: 90, required: true },
    ],
  },
  {
    num: 48, cat: '17.5',
    title: 'Coordinación de recuperación para delegación',
    desc: 'Logística integral de turnos y cabinas para delegaciones visitantes o torneos en sede.',
    host: 'eventos', baseline: 'FALTANTE',
    evidence: 'EventsModule cubría acreditaciones sin agenda de cabinas para delegaciones visitantes.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity', batch: true,
    extraFields: [
      { key: 'delegationName', label: 'Club / Delegación atendida', type: 'text', required: true },
      { key: 'delegationSize', label: 'Integrantes programados', type: 'number', min: 1, max: 80 },
    ],
  },
  {
    num: 49, cat: '17.5',
    title: 'Panel de disponibilidad de espacios',
    desc: 'Vista en tiempo real de cabinas libres, en limpieza, en uso o bloqueadas por mantenimiento.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'BookingsModule mostraba espacios genéricos sin estado de higienización intermedia de cabina.',
    tier: 'wellness_participant_shared', calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'spaceOperationalState', label: 'Estado actual del espacio', type: 'select', options: ['Disponible', 'En Sesión', 'En Higienización', 'En Mantenimiento'] },
    ],
  },
  {
    num: 50, cat: '17.5',
    title: 'Informe de uso de circuito por jornada',
    desc: 'Resumen diario de usuarios atendidos, rotaciones completadas y estaciones más demandadas.',
    host: 'reportes', baseline: 'FALTANTE',
    evidence: 'Sin reporte consolidado de rendimiento diario por circuito de recuperación.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'recovery_circuit_capacity', lockable: true,
    extraFields: [
      { key: 'completedUsersDay', label: 'Usuarios completados en jornada', type: 'number', min: 0, max: 500, required: true },
    ],
  },

  // ============================================================================
  // 17.6 Gestión de productos y consumibles (051-060)
  // ============================================================================
  {
    num: 51, cat: '17.6',
    title: 'Ficha de aceites y productos de masaje',
    desc: 'Catálogo técnico de aceites neutros, geles criogénicos y cremas hipoalergénicas con componentes declarados.',
    host: 'inventario', baseline: 'FALTANTE',
    evidence: 'InventarioModule no distinguía fórmulas cosméticas ni componentes alergénicos declarados.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock', batch: true,
    extraFields: [
      { key: 'productName', label: 'Nombre del aceite / producto', type: 'text', required: true },
      { key: 'productIngredients', label: 'Componentes principales declarados', type: 'text', required: true },
    ],
  },
  {
    num: 52, cat: '17.6',
    title: 'Registro de lote de consumibles utilizados',
    desc: 'Trazabilidad por número de lote abierto en cabina para retiro inmediato ante cualquier eventualidad.',
    host: 'inventario', baseline: 'PARCIAL',
    evidence: 'Stage 7 trazaba lotes alimentarios; faltaba trazabilidad equivalente para aceites y geles de cabina.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'lotNumber', label: 'Lote del producto', type: 'text', required: true },
    ],
  },
  {
    num: 53, cat: '17.6',
    title: 'Control de vencimiento de productos',
    desc: 'Semáforo automático por fecha de caducidad y PAO (meses desde apertura) de aceites y cremas.',
    host: 'inventario', baseline: 'PARCIAL',
    evidence: 'InventarioModule carecía de alertas automáticas de caducidad cosmética para cabinas.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'productExpiryDate', label: 'Fecha de vencimiento', type: 'date', required: true },
    ],
  },
  {
    num: 54, cat: '17.6',
    title: 'Ficha de alergias declaradas a cosméticos',
    desc: 'Alerta obligatoria de alergias a fragancias, almendras, látex o árnica mostrando fuente declarada antes de cabina.',
    host: 'inventario', baseline: 'PARCIAL',
    evidence: 'ficha_medica guardaba alergias médicas generales sin cruce con componentes de aceites/geles.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'RESTRICTED',
    readRoles: GUARDED_READ, writeRoles: [...WELLNESS_STAFF_WRITE, 'Usuario general', 'Cliente', 'Atleta/Deportista'],
    calc: 'consumables_allergy_stock', allergySourceGuard: true,
    extraFields: [
      { key: 'declaredAllergies', label: 'Alergias declaradas a cosméticos/fragancias', type: 'text', required: true },
      { key: 'declaredSource', label: 'Fuente declarada', type: 'text', required: true, placeholder: 'Declarado por titular / tutor con revisión' },
    ],
  },
  {
    num: 55, cat: '17.6',
    title: 'Stock de textiles y sábanas',
    desc: 'Control de toallas, sábanas de camilla, batas en circulación, lavandería y stock limpio disponible.',
    host: 'inventario', baseline: 'PARCIAL',
    evidence: 'FacilitiesAndGymModules gestionaba ropa deportiva sin circuito limpio/lavandería de cabina.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'availableUnits', label: 'Juegos de textiles limpios disponibles', type: 'number', min: 0, max: 2000, required: true },
      { key: 'sessionsScheduledToday', label: 'Sesiones previstas hoy', type: 'number', min: 0, max: 500 },
    ],
  },
  {
    num: 56, cat: '17.6',
    title: 'Reposición de elementos descartables',
    desc: 'Control de cubre-camillas, cubre-pies, cofias y descartables por cabina con punto de reposición.',
    host: 'inventario', baseline: 'FALTANTE',
    evidence: 'Sin stock mínimo de descartables por cabina ni cálculo de cobertura de turnos.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'availableUnits', label: 'Unidades en stock', type: 'number', min: 0, max: 10000, required: true },
      { key: 'minThresholdUnits', label: 'Stock mínimo de alerta', type: 'number', min: 0, max: 2000 },
    ],
  },
  {
    num: 57, cat: '17.6',
    title: 'Registro de proveedor de insumos',
    desc: 'Proveedores habilitados de aceites, descartables y lavandería sincronizados con Compras y Proveedores.',
    host: 'compras_proveedores', baseline: 'PARCIAL',
    evidence: 'FinanceSuiteModules (compras_proveedores) gestionaba órdenes sin ficha específica de insumos de spa.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, writeRoles: LEADERSHIP_WRITE, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'supplierName', label: 'Proveedor habilitado', type: 'text', required: true },
    ],
  },
  {
    num: 58, cat: '17.6',
    title: 'Consumo de producto por servicio',
    desc: 'Estimación de ml de aceite o descartables consumidos por modalidad para reposición automática.',
    host: 'inventario', baseline: 'FALTANTE',
    evidence: 'Sin ratio de consumo unitario por tipo de masaje o circuito.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'unitsPerSession', label: 'Consumo por sesión (ml o unid.)', type: 'number', min: 1, max: 200, required: true },
    ],
  },
  {
    num: 59, cat: '17.6',
    title: 'Control de almacenamiento de productos',
    desc: 'Verificación de guardado al abrigo de luz/calor, envases cerrados y etiquetado legible en depósito.',
    host: 'inventario', baseline: 'FALTANTE',
    evidence: 'Sin inspección de condiciones de guarda para productos de cabina.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'consumables_allergy_stock',
    extraFields: [
      { key: 'storageTempC', label: 'Temperatura de depósito (°C)', type: 'number', min: 5, max: 35, required: true },
      { key: 'storageCompliant', label: 'Almacenamiento limpio y rotulado', type: 'boolean', required: true },
    ],
  },
  {
    num: 60, cat: '17.6',
    title: 'Informe mensual de consumo de cabina',
    desc: 'Balance mensual de consumo por modalidad, mermas por vencimiento y proyección de reposición.',
    host: 'reportes', baseline: 'FALTANTE',
    evidence: 'Sin cierre mensual consolidado de consumo e insumos de bienestar.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: LEADERSHIP_WRITE, writeRoles: LEADERSHIP_WRITE, calc: 'consumables_allergy_stock', lockable: true,
    extraFields: [
      { key: 'monthlyCostArs', label: 'Costo mensual insumos (ARS)', type: 'number', min: 0 },
    ],
  },

  // ============================================================================
  // 17.7 Profesionales y cabinas (061-070)
  // ============================================================================
  {
    num: 61, cat: '17.7',
    title: 'Perfil de especialidades del terapeuta',
    desc: 'Matriz de modalidades habilitadas por masoterapeuta/operador (miofascial, deportivo, presoterapia, crioterapia).',
    host: 'recursos_humanos', baseline: 'FALTANTE',
    evidence: 'HRModule no detallaba especialidades de recuperación ni habilitación por aparatología.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'certifiedModalities', label: 'Modalidades certificadas', type: 'text', required: true },
    ],
  },
  {
    num: 62, cat: '17.7',
    title: 'Agenda de disponibilidad por cabina',
    desc: 'Grilla horaria por cabina con asignación de franjas y bloqueo de higiene/mantenimiento.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'BookingsModule operaba agenda general sin vista por cabina ni buffer de higienización.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'availableMinutesDay', label: 'Minutos disponibles jornada', type: 'number', min: 60, max: 960, required: true },
      { key: 'bookedMinutesDay', label: 'Minutos reservados jornada', type: 'number', min: 0, max: 960, required: true },
    ],
  },
  {
    num: 63, cat: '17.7',
    title: 'Configuración de duración entre turnos',
    desc: 'Tiempo mínimo obligatorio entre sesiones para sanitización, ventilación y descanso del operador.',
    host: 'turnos', baseline: 'PARCIAL',
    evidence: 'Stage 6/9 definía duraciones para consultorio y PT, no para turnaround de cabinas de masoterapia.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'requiredHygieneBufferMin', label: 'Mínimo requerido entre turnos (min)', type: 'number', min: 10, max: 45, required: true },
      { key: 'actualTurnaroundMin', label: 'Turnaround observado (min)', type: 'number', min: 0, max: 60 },
    ],
  },
  {
    num: 64, cat: '17.7',
    title: 'Registro de sustitución de profesional',
    desc: 'Reasignación transparente de cabina ante licencia de terapeuta manteniendo competencias equivalentes y aviso previo.',
    host: 'recursos_humanos', baseline: 'PARCIAL',
    evidence: 'HRModule y Stage 10 cubrían suplencias deportivas sin validar compatibilidad de especialidad en cabina.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'substituteStaffName', label: 'Profesional reemplazante', type: 'text', required: true },
    ],
  },
  {
    num: 65, cat: '17.7',
    title: 'Evaluación de experiencia de atención',
    desc: 'Devolución interna basada en puntualidad, trato respetuoso, confort y cumplimiento de protocolos.',
    host: 'recursos_humanos', baseline: 'FALTANTE',
    evidence: 'Sin indicador de experiencia de atención por terapeuta de cabina.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: LEADERSHIP_WRITE, writeRoles: LEADERSHIP_WRITE, calc: 'experience_comfort_trend', lockable: true,
    extraFields: [
      { key: 'serviceExperienceScore', label: 'Puntaje experiencia atención (1-5)', type: 'number', min: 1, max: 5, required: true },
    ],
  },
  {
    num: 66, cat: '17.7',
    title: 'Plan de capacitación en protocolos',
    desc: 'Formación continua en higiene de cabinas, uso seguro de frío/calor, trato al usuario y señales de alerta.',
    host: 'cursos', baseline: 'PARCIAL',
    evidence: 'OperationalModuleRenderer cursos cubría capacitaciones genéricas sin módulo de protocolos de spa.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'trainingTopic', label: 'Módulo de protocolo', type: 'text', required: true },
    ],
  },
  {
    num: 67, cat: '17.7',
    title: 'Control de documentación habilitante',
    desc: 'Control de certificaciones, RCP, constancias de formación y vigencia anual de cada operador.',
    host: 'recursos_humanos', baseline: 'PARCIAL',
    evidence: 'HRModule almacenaba documentos sin vencimiento específico de habilitación en bienestar y crioterapia.',
    tier: 'wellness_direction_private', protection: 'RESTRICTED',
    readRoles: LEADERSHIP_WRITE, writeRoles: LEADERSHIP_WRITE, calc: 'treatment_safety_protocol', lockable: true,
    extraFields: [
      { key: 'operatorCredentialVerified', label: 'Documentación vigente aprobada', type: 'boolean', required: true },
      { key: 'credentialExpiryDate', label: 'Fecha vencimiento', type: 'date', required: true },
    ],
  },
  {
    num: 68, cat: '17.7',
    title: 'Registro de supervisión de personal nuevo',
    desc: 'Acompañamiento práctico de ingresos recientes antes de operar cabinas o circuitos de manera autónoma.',
    host: 'recursos_humanos', baseline: 'FALTANTE',
    evidence: 'Sin historial de sesiones observadas o supervisadas para nuevos masoterapeutas.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: STAFF_ONLY_READ, writeRoles: LEADERSHIP_WRITE, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'supervisedSessionsDone', label: 'Sesiones supervisadas completadas', type: 'number', min: 0, max: 100, required: true },
    ],
  },
  {
    num: 69, cat: '17.7',
    title: 'Distribución de servicios por operador',
    desc: 'Balanceo de carga diaria de sesiones manuales por masoterapeuta para cuidar ergonomía y calidad.',
    host: 'recursos_humanos', baseline: 'FALTANTE',
    evidence: 'Sin límite operativo ni balanceo de sesiones manuales diarias por terapeuta.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'assignedManualSessionsDay', label: 'Sesiones manuales asignadas hoy', type: 'number', min: 0, max: 20, required: true },
    ],
  },
  {
    num: 70, cat: '17.7',
    title: 'Informe de ocupación por terapeuta',
    desc: 'Reporte de horas productivas, cancelaciones recibidas y utilización de agenda por profesional.',
    host: 'reportes', baseline: 'PARCIAL',
    evidence: 'HRModule y Analytics mostraban métricas de asistencia sin ocupación de cabina por profesional.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: LEADERSHIP_WRITE, writeRoles: LEADERSHIP_WRITE, calc: 'cabin_occupancy_quality_noise', lockable: true,
    extraFields: [
      { key: 'bookedMinutesDay', label: 'Minutos atendidos período', type: 'number', min: 0, max: 20000, required: true },
    ],
  },

  // ============================================================================
  // 17.8 Servicio a deportistas (071-080)
  // ============================================================================
  {
    num: 71, cat: '17.8',
    title: 'Agenda postpartido para plantel',
    desc: 'Bloque organizado por oleadas tras competencia para descarga muscular, presoterapia y contraste del plantel.',
    host: 'kinesiologia_rtp', baseline: 'PARCIAL',
    evidence: 'PartidosModule cerraba actas de partido sin generar turnos de recuperación del plantel en cabina.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity', batch: true,
    extraFields: [
      { key: 'matchOrEventName', label: 'Partido / Competencia', type: 'text', required: true },
      { key: 'athletesPerWave', label: 'Deportistas por tanda', type: 'number', min: 1, max: 35, required: true },
    ],
  },
  {
    num: 72, cat: '17.8',
    title: 'Circuito de recuperación en concentración',
    desc: 'Esquema portátil o fijo de estaciones de recuperación durante concentraciones y giras deportivas.',
    host: 'kinesiologia_rtp', baseline: 'PARCIAL',
    evidence: 'GirasLogisticaModule organizaba traslados/hoteles sin agenda de circuito de recuperación.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'campLocationName', label: 'Hotel / Predio de concentración', type: 'text', required: true },
    ],
  },
  {
    num: 73, cat: '17.8',
    title: 'Ficha de preferencia del deportista',
    desc: 'Preferencias individuales de recuperación post-partido (presoterapia, contraste, relajación o movilidad).',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin ficha de preferencia de recuperación asociada al perfil del deportista.',
    tier: 'therapist_session_notes', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'preferredRecoveryTiming', label: 'Momento habitual elegido', type: 'select', options: ['Inmediato Post-Partido', 'Día +1 Regenerativo', 'Pre-Competencia'] },
    ],
  },
  {
    num: 74, cat: '17.8',
    title: 'Coordinación de sesiones con preparador físico',
    desc: 'Sincronización de horarios entre carga en campo y descarga/movilidad sin interferir con estímulos de fuerza.',
    host: 'entrenamientos', baseline: 'PARCIAL',
    evidence: 'TrainingsModule coordinaba cargas físicas sin ventana explícita con el centro de recuperación.',
    tier: 'therapist_session_notes', calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'coachOrPfName', label: 'Preparador físico coordinador', type: 'text', required: true },
    ],
  },
  {
    num: 75, cat: '17.8',
    title: 'Derivación a kinesiología cuando corresponda',
    desc: 'Canal reservado para derivar molestias persistentes al área clínica de kinesiología (sin diagnóstico automático).',
    host: 'kinesiologia_rtp', baseline: 'PARCIAL',
    evidence: 'kinesiologia_rtp existía como módulo clínico; faltaba derivación bidireccional no diagnóstica desde cabina.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'RESTRICTED',
    readRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Fisioterapeuta'],
    writeRoles: SAFETY_GUARDED_WRITE, calc: 'treatment_safety_protocol', lockable: true,
    extraFields: [
      { key: 'declaredSource', label: 'Operador / Profesional que deriva', type: 'text', required: true },
      { key: 'kinesiologyUnitRef', label: 'Profesional / Consultorio destino', type: 'text', required: true },
    ],
  },
  {
    num: 76, cat: '17.8',
    title: 'Control de consentimiento de atleta menor',
    desc: 'Bloqueo obligatorio que exige firma de responsable legal verificado antes de atender a deportistas menores.',
    host: 'portal_familias', baseline: 'PARCIAL',
    evidence: 'FamiliesPortalModule tenía autorizaciones generales sin consentimiento expreso para cabina/masoterapia.',
    tier: 'family_minor_safeguarding', protection: 'RESTRICTED',
    readRoles: [...WELLNESS_STAFF_WRITE, 'Usuario general', 'Atleta/Deportista', 'Alumno'],
    writeRoles: [...LEADERSHIP_WRITE, 'Director Técnico (DT)', 'Fisioterapeuta', 'Usuario general'],
    calc: 'treatment_safety_protocol', minorConsent: true, lockable: true,
    extraFields: [
      { key: 'guardianFullName', label: 'Responsable legal firmante', type: 'text', required: true },
      { key: 'modalityConsentVerified', label: 'Consentimiento de sesión en menor firmado', type: 'boolean', required: true },
    ],
  },
  {
    num: 77, cat: '17.8',
    title: 'Registro de servicio recibido por delegación',
    desc: 'Conteo operativo de sesiones y estaciones utilizadas por un plantel o delegación visitante para control administrativo.',
    host: 'eventos', baseline: 'FALTANTE',
    evidence: 'Sin planilla verificable de servicios consumidos por delegación visitante.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'delegationName', label: 'Delegación', type: 'text', required: true },
      { key: 'totalSessionsDelivered', label: 'Servicios ejecutados', type: 'number', min: 1, max: 500, required: true },
    ],
  },
  {
    num: 78, cat: '17.8',
    title: 'Resumen no clínico para staff autorizado',
    desc: 'Disponibilidad operativa agregada para cuerpo técnico (ej. "Completó descarga / Movilidad suave") sin datos clínicos.',
    host: 'kinesiologia_rtp', baseline: 'PARCIAL',
    evidence: 'SportsScienceModules separaba vistas pero faltaba resumen no clínico específico de sesiones de cabina.',
    tier: 'wellness_safety_contraindications_guarded', protection: 'CONFIDENTIAL',
    readRoles: WELLNESS_STAFF_WRITE, writeRoles: SAFETY_GUARDED_WRITE, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'operationalReadinessTag', label: 'Estado operativo no clínico', type: 'select', options: ['Completó descarga regenerativa', 'Movilidad suave / Sin contacto', 'Pendiente evaluación kinésica'] },
    ],
  },
  {
    num: 79, cat: '17.8',
    title: 'Plan de disponibilidad en torneos',
    desc: 'Guardias de masoterapeutas y camillas portátiles durante jornadas completas de competencias.',
    host: 'eventos', baseline: 'PARCIAL',
    evidence: 'EventsModule cubría cronogramas generales sin asignación específica de carpa/cabina de recuperación.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'tournamentDate', label: 'Fecha de torneo', type: 'date', required: true },
    ],
  },
  {
    num: 80, cat: '17.8',
    title: 'Evaluación de experiencia del equipo',
    desc: 'Feedback consolidado del plantel y staff tras ciclos de recuperación en torneo o pretemporada.',
    host: 'encuestas', baseline: 'FALTANTE',
    evidence: 'Sin encuesta consolidada específica para evaluar logística y eficacia percibida del servicio al plantel.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'comfortScore1to10', label: 'Valoración grupal de recuperación (1-10)', type: 'number', min: 1, max: 10, required: true },
    ],
  },

  // ============================================================================
  // 17.9 Paquetes y programas de bienestar (081-090)
  // ============================================================================
  {
    num: 81, cat: '17.9',
    title: 'Paquete de sesiones por objetivo de bienestar',
    desc: 'Bonos de 4, 8 o 12 sesiones combinadas (ej. descarga + movilidad o relajación + hidroterapia) con control de saldo.',
    host: 'becas_beneficios', baseline: 'FALTANTE',
    evidence: 'FinanceSuiteModules carecía de control de saldo por créditos de sesiones en cabina/spa.',
    tier: 'wellness_participant_shared', calc: 'experience_comfort_trend', batch: true,
    extraFields: [
      { key: 'packageTotalSessions', label: 'Sesiones incluidas en paquete', type: 'number', min: 1, max: 50, required: true },
      { key: 'packageUsedSessions', label: 'Sesiones consumidas', type: 'number', min: 0, max: 50, required: true },
    ],
  },
  {
    num: 82, cat: '17.9',
    title: 'Programa mensual de movilidad y descanso',
    desc: 'Calendario mensual estructurado de estiramiento guiado, respiración y sesiones regenerativas no clínicas.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin programa mensual combinado de movilidad suave y descanso.',
    tier: 'wellness_participant_shared', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'programWeeksDuration', label: 'Semanas del programa', type: 'number', min: 2, max: 24 },
    ],
  },
  {
    num: 83, cat: '17.9',
    title: 'Plan de recuperación para usuarios frecuentes',
    desc: 'Esquema recurrente semanal de descarga para corredores, tenistas o usuarios de alta carga recreativa.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin plan preventivo frecuente diferenciado para deportistas amateurs recurrentes.',
    tier: 'wellness_participant_shared', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'weeklyFrequencyTarget', label: 'Visitas mensuales objetivo', type: 'number', min: 1, max: 20 },
    ],
  },
  {
    num: 84, cat: '17.9',
    title: 'Membresía de acceso a zona wellness',
    desc: 'Pase mensual específico para uso de circuitos de hidroterapia, sauna y sala silenciosa dentro de aforo.',
    host: 'becas_beneficios', baseline: 'PARCIAL',
    evidence: 'Stage 8 cubría membresías generales de gimnasio sin regla de acceso a zona wellness.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'membershipTierName', label: 'Nivel de membresía wellness', type: 'text', required: true },
    ],
  },
  {
    num: 85, cat: '17.9',
    title: 'Beneficios corporativos de recuperación',
    desc: 'Convenios con empresas para pausas activas, masaje anti-estrés o vouchers mensuales para colaboradores.',
    host: 'becas_beneficios', baseline: 'PARCIAL',
    evidence: 'becas_beneficios cubría descuentos individuales; faltaba convenio corporativo para paquetes wellness.',
    tier: 'wellness_participant_shared', calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'corporatePartnerName', label: 'Empresa / Convenio', type: 'text', required: true },
      { key: 'allocatedVouchersCount', label: 'Vouchers habilitados', type: 'number', min: 1, max: 1000 },
    ],
  },
  {
    num: 86, cat: '17.9',
    title: 'Calendario de talleres de automasaje seguro',
    desc: 'Talleres grupales educativos con pelota y foam roller enseñando límites seguros sin presión sobre articulaciones.',
    host: 'cursos', baseline: 'FALTANTE',
    evidence: 'Sin calendario ni guía educativa de talleres de automasaje seguro.',
    tier: 'wellness_participant_shared', calc: 'recovery_circuit_capacity',
    extraFields: [
      { key: 'workshopDate', label: 'Fecha del taller', type: 'date', required: true },
    ],
  },
  {
    num: 87, cat: '17.9',
    title: 'Programa de cuidado corporal para adultos mayores',
    desc: 'Sesiones de bienestar no clínico enfocadas en movilidad amable, confort térmico y relajación adaptada.',
    host: 'recuperacion_wellness', baseline: 'PARCIAL',
    evidence: 'Stage 4/9/14 cubrían entrenamientos de adultos mayores; faltaba programa específico de cabina/bienestar.',
    tier: 'wellness_participant_shared', calc: 'treatment_safety_protocol',
    extraFields: [
      { key: 'mobilityAdaptationLevel', label: 'Nivel de adaptación postural', type: 'select', options: ['Camilla con altura asistida', 'Sillón ergonómico', 'Estación en colchoneta asistida'] },
    ],
  },
  {
    num: 88, cat: '17.9',
    title: 'Ciclo de relajación y respiración',
    desc: 'Sesiones guiadas de respiración diafragmática y relajación progresiva en sala silenciosa.',
    host: 'recuperacion_wellness', baseline: 'FALTANTE',
    evidence: 'Sin programación dedicada de ciclos grupales o individuales de respiración y relajación.',
    tier: 'wellness_participant_shared', calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'measuredNoiseDb', label: 'Nivel sonoro verificado en sala (dB)', type: 'number', min: 20, max: 85 },
    ],
  },
  {
    num: 89, cat: '17.9',
    title: 'Encuesta de uso del paquete contratado',
    desc: 'Relevamiento de satisfacción, facilidad de reserva y aprovechamiento real de sesiones incluidas.',
    host: 'encuestas', baseline: 'PARCIAL',
    evidence: 'encuestas cubría satisfacción genérica sin evaluación específica de paquetes/bonos de cabina.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'packageEaseScore1to5', label: 'Facilidad de reserva del paquete (1-5)', type: 'number', min: 1, max: 5, required: true },
    ],
  },
  {
    num: 90, cat: '17.9',
    title: 'Renovación de programa con revisión de objetivos',
    desc: 'Balance de sesiones realizadas y objetivos personales de bienestar antes de renovar o cambiar de plan.',
    host: 'becas_beneficios', baseline: 'FALTANTE',
    evidence: 'Sin revisión estructurada de objetivos de bienestar previa a la renovación de paquete.',
    tier: 'wellness_participant_shared', calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'objectiveProgressPct', label: 'Cumplimiento percibido de objetivos (%)', type: 'number', min: 0, max: 100, required: true },
    ],
  },

  // ============================================================================
  // 17.10 Operación y calidad del centro (091-100)
  // ============================================================================
  {
    num: 91, cat: '17.10',
    title: 'Panel de ocupación de cabinas',
    desc: 'Tasa real de utilización de cabinas y circuitos respecto a horas operativas disponibles por sede.',
    host: 'analitica_avanzada', baseline: 'PARCIAL',
    evidence: 'Stage 8 medía ocupación de gimnasio general; faltaba cálculo específico por cabina y box térmico.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'availableMinutesDay', label: 'Minutos totales ofertados', type: 'number', min: 60, max: 50000, required: true },
      { key: 'bookedMinutesDay', label: 'Minutos efectivamente ocupados', type: 'number', min: 0, max: 50000, required: true },
    ],
  },
  {
    num: 92, cat: '17.10',
    title: 'Análisis de cancelaciones por servicio',
    desc: 'Tasa de cancelación tardía o ausencias desagregada por modalidad y franja horaria.',
    host: 'analitica_avanzada', baseline: 'PARCIAL',
    evidence: 'BookingsModule registraba estado cancelado sin análisis porcentual por tipo de tratamiento.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: STAFF_ONLY_READ, writeRoles: LEADERSHIP_WRITE, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'scheduledSessionsCount', label: 'Turnos agendados en período', type: 'number', min: 1, max: 5000, required: true },
      { key: 'cancelledSessionsCount', label: 'Turnos cancelados/ausentes', type: 'number', min: 0, max: 5000, required: true },
    ],
  },
  {
    num: 93, cat: '17.10',
    title: 'Tiempo medio entre sesiones por tratamiento',
    desc: 'Medición del tiempo efectivo empleado en higienizar y preparar cabina frente al mínimo estipulado.',
    host: 'analitica_avanzada', baseline: 'FALTANTE',
    evidence: 'Sin cálculo de turnaround real promedio entre sesiones de cabina.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'actualTurnaroundMin', label: 'Tiempo medio observado entre sesiones (min)', type: 'number', min: 1, max: 90, required: true },
      { key: 'requiredHygieneBufferMin', label: 'Mínimo exigido por protocolo (min)', type: 'number', min: 10, max: 45 },
    ],
  },
  {
    num: 94, cat: '17.10',
    title: 'Control de puntualidad de turnos',
    desc: 'Seguimiento de inicio a tiempo de cabinas respecto al horario reservado y demoras operativas.',
    host: 'turnos', baseline: 'FALTANTE',
    evidence: 'Sin métrica específica de puntualidad de inicio de atención en cabinas.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'onTimeSessionsCount', label: 'Sesiones iniciadas en horario', type: 'number', min: 0, max: 5000, required: true },
      { key: 'scheduledSessionsCount', label: 'Total sesiones evaluadas', type: 'number', min: 1, max: 5000, required: true },
    ],
  },
  {
    num: 95, cat: '17.10',
    title: 'Registro de observaciones de usuarios',
    desc: 'Buzón de sugerencias de mejora ambiental, aromas, música, turnos y comodidades del centro.',
    host: 'encuestas', baseline: 'PARCIAL',
    evidence: 'encuestas/mesa_ayuda cubrían comentarios generales sin clasificación de ambiente wellness.',
    tier: 'wellness_participant_shared', writeRoles: ALL_WELLNESS_READ, calc: 'experience_comfort_trend',
    extraFields: [
      { key: 'observationTopic', label: 'Eje de mejora', type: 'select', options: ['Cabinas y Camilla', 'Aromas / Textiles', 'Horarios / Turnos', 'Zona Húmeda / Circuito', 'Atención / Recepción'] },
    ],
  },
  {
    num: 96, cat: '17.10',
    title: 'Auditoría de privacidad de cabinas',
    desc: 'Verificación de cerraduras internas, cortinas/mamparas, resguardo acústico y ausencia total de cámaras en zonas íntimas.',
    host: 'instalaciones', baseline: 'FALTANTE',
    evidence: 'Sin acta formal periódica de auditoría de privacidad visual y acústica de cabinas.',
    tier: 'wellness_direction_private', protection: 'RESTRICTED',
    readRoles: LEADERSHIP_WRITE, writeRoles: LEADERSHIP_WRITE, calc: 'cabin_occupancy_quality_noise', lockable: true,
    extraFields: [
      { key: 'visualAcousticPrivacyOk', label: 'Privacidad visual y acústica conforme', type: 'boolean', required: true },
      { key: 'noCamerasZoneVerified', label: 'Zona libre de cámaras confirmada', type: 'boolean', required: true },
    ],
  },
  {
    num: 97, cat: '17.10',
    title: 'Lista diaria de apertura del centro',
    desc: 'Checklist matinal de climatización, encendido controlado de equipos, textiles disponibles y sanitización inicial.',
    host: 'instalaciones', baseline: 'PARCIAL',
    evidence: 'Stage 8/15 tenían apertura de gimnasio/dojo; faltaba apertura específica de cabinas y calderas/crio.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: STAFF_ONLY_READ, writeRoles: WELLNESS_STAFF_WRITE, calc: 'treatment_safety_protocol', lockable: true,
    extraFields: [
      { key: 'openingChecklistCompleted', label: 'Apertura integral verificada', type: 'boolean', required: true },
    ],
  },
  {
    num: 98, cat: '17.10',
    title: 'Cierre operativo de zona de bienestar',
    desc: 'Verificación de apagado de equipos térmicos/presoterapia, reposición nocturna de textiles y cierre bloqueado.',
    host: 'instalaciones', baseline: 'FALTANTE',
    evidence: 'Sin acta bloqueable de cierre diario específico para equipos de calor, frío y cabinas.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: STAFF_ONLY_READ, writeRoles: WELLNESS_STAFF_WRITE, calc: 'cabin_occupancy_quality_noise', lockable: true,
    extraFields: [
      { key: 'thermalUnitsPoweredDown', label: 'Equipos apagados y asegurados', type: 'boolean', required: true },
    ],
  },
  {
    num: 99, cat: '17.10',
    title: 'Control de ruido y privacidad ambiental',
    desc: 'Medición de decibeles en pasillos y salas silenciosas (meta <= 48 dB) para preservar descanso y confidencialidad.',
    host: 'instalaciones', baseline: 'FALTANTE',
    evidence: 'Sin monitoreo de nivel sonoro ambiental dB para zonas de relajación y cabinas.',
    tier: 'cabin_consumables_ops', readRoles: STAFF_ONLY_READ, calc: 'cabin_occupancy_quality_noise',
    extraFields: [
      { key: 'measuredNoiseDb', label: 'Nivel acústico medido (dB)', type: 'number', min: 20, max: 100, required: true },
      { key: 'targetMaxDb', label: 'Tope máximo sala (dB)', type: 'number', min: 30, max: 65 },
    ],
  },
  {
    num: 100, cat: '17.10',
    title: 'Informe mensual de calidad de servicio',
    desc: 'Consolidado mensual inmovilizable con ocupación de cabinas, satisfacción, puntualidad, seguridad e incidencias.',
    host: 'reportes', baseline: 'PARCIAL',
    evidence: 'Reportes exportaba tableros generales; faltaba cierre mensual específico de calidad de spa y recuperación.',
    tier: 'wellness_direction_private', protection: 'CONFIDENTIAL',
    readRoles: ALL_WELLNESS_READ, writeRoles: LEADERSHIP_WRITE, calc: 'cabin_occupancy_quality_noise', lockable: true,
    extraFields: [
      { key: 'reportingMonthLabel', label: 'Período reportado', type: 'text', required: true, placeholder: 'Diciembre 2026' },
      { key: 'comfortScore1to10', label: 'Promedio satisfacción mensual (1-10)', type: 'number', min: 1, max: 10 },
    ],
  },
];

const CAT_TITLES: Record<Ax17CategoryId, string> = Object.fromEntries(
  ATHLONIX_STAGE17_CATEGORIES.map((c) => [c.id, c.title])
) as Record<Ax17CategoryId, string>;

export const ATHLONIX_STAGE17_CAPABILITIES: Ax17CapabilityProfile[] = CAP_SPECS.map((spec) => {
  const code = `AX-17-${String(spec.num).padStart(3, '0')}`;
  const writeRoles =
    spec.writeRoles ??
    (spec.tier === 'wellness_safety_contraindications_guarded'
      ? SAFETY_GUARDED_WRITE
      : spec.tier === 'wellness_direction_private'
      ? LEADERSHIP_WRITE
      : WELLNESS_STAFF_WRITE);
  const allowedRoles =
    spec.readRoles ??
    (spec.tier === 'wellness_safety_contraindications_guarded'
      ? GUARDED_READ
      : spec.tier === 'wellness_direction_private' || spec.tier === 'cabin_consumables_ops'
      ? STAFF_ONLY_READ
      : ALL_WELLNESS_READ);

  return {
    number: spec.num,
    code,
    categoryId: spec.cat,
    categoryTitle: CAT_TITLES[spec.cat],
    title: spec.title,
    description: spec.desc,
    hostModuleId: spec.host,
    auditBaseline: spec.baseline,
    auditEvidence: spec.evidence,
    privacyTier: spec.tier,
    protectionLevel: spec.protection ?? 'STANDARD',
    allowedRoles,
    writeRoles,
    workflowStates: BASE_WORKFLOW,
    lockable: Boolean(spec.lockable),
    supportsBatch: Boolean(spec.batch),
    requiresMinorConsent: Boolean(spec.minorConsent),
    requiresProtocolVerification: Boolean(spec.protocolReq),
    requiresContraindicationGuard: Boolean(spec.contraindicationGuard),
    requiresAllergySourceGuard: Boolean(spec.allergySourceGuard),
    calculatorKind: spec.calc,
    fields: [...CORE_WELLNESS_FIELDS, ...(spec.extraFields ?? [])],
  };
});

export const ATHLONIX_STAGE17_CAPABILITY_BY_CODE: Record<string, Ax17CapabilityProfile> = Object.fromEntries(
  ATHLONIX_STAGE17_CAPABILITIES.map((c) => [c.code, c])
);

export function getStage17Capability(code: string): Ax17CapabilityProfile | undefined {
  return ATHLONIX_STAGE17_CAPABILITY_BY_CODE[code];
}

export function getStage17CapabilitiesByCategory(categoryId: Ax17CategoryId): Ax17CapabilityProfile[] {
  return ATHLONIX_STAGE17_CAPABILITIES.filter((c) => c.categoryId === categoryId);
}

export function getStage17AuditSummary() {
  const total = ATHLONIX_STAGE17_CAPABILITIES.length;
  const existente = ATHLONIX_STAGE17_CAPABILITIES.filter((c) => c.auditBaseline === 'EXISTENTE').length;
  const parcial = ATHLONIX_STAGE17_CAPABILITIES.filter((c) => c.auditBaseline === 'PARCIAL').length;
  const faltante = ATHLONIX_STAGE17_CAPABILITIES.filter((c) => c.auditBaseline === 'FALTANTE').length;
  return {
    total,
    existente,
    parcial,
    faltante,
    implementedNow: total,
  };
}
