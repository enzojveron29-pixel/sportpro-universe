import type { SportProRole } from '../types/sportpro.ts';

export type Ax08CategoryId =
  | '8.1'
  | '8.2'
  | '8.3'
  | '8.4'
  | '8.5'
  | '8.6'
  | '8.7'
  | '8.8'
  | '8.9'
  | '8.10';

export type Ax08AuditStatus = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type Stage8PrivacyTier =
  | 'owner_executive_private'
  | 'branch_management_team'
  | 'staff_hr_private'
  | 'commercial_team'
  | 'gym_operations'
  | 'member_shared'
  | 'public_cleanliness_display';

export type Stage8ProtectionLevel =
  | 'strict_executive_finance'
  | 'strict_hr_staff'
  | 'commercial_crm'
  | 'operational_gym'
  | 'member_visible';

export type Stage8CalculatorKind =
  | 'business_capacity'
  | 'congestion_predictor'
  | 'stay_duration'
  | 'idle_equipment'
  | 'weekday_demand'
  | 'class_quota_area'
  | 'plan_proration'
  | 'freeze_rules'
  | 'branch_profitability'
  | 'retention_cohort'
  | 'inactivity_churn'
  | 'executive_deviation'
  | 'none';

export type Stage8FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'checkbox'
  | 'date'
  | 'time';

export interface Ax08FieldDef {
  key: string;
  label: string;
  type: Stage8FieldType;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  unit?: string;
}

export interface Ax08CapabilityProfile {
  number: number;
  code: string;
  categoryId: Ax08CategoryId;
  categoryTitle: string;
  title: string;
  description: string;
  auditBaseline: Ax08AuditStatus;
  auditEvidence: string;
  hostModuleId: string;
  hostTab: string;
  allowedRoles: SportProRole[];
  privacyTier: Stage8PrivacyTier;
  protectionLevel: Stage8ProtectionLevel;
  requiresLeadershipApproval?: boolean;
  requiresMinorConsentCheck?: boolean;
  lockable: boolean;
  supportsBatch?: boolean;
  calculatorKind: Stage8CalculatorKind;
  workflowStates: string[];
  fields: Ax08FieldDef[];
}

export interface Ax08CategoryMeta {
  id: Ax08CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  hostModules: string[];
  accentHex: string;
}

export const STAGE8_NON_CLINICAL_BOUNDARY_NOTICE =
  'Módulo Comercial, Operativo, de Aforo, Sucursales y Gerencia de Gimnasios ATHLONIX. No emite diagnósticos médicos, tratamientos clínicos ni prescripciones terapéuticas. Cualquier restricción o evaluación física se registra en su alcance operativo no clínico o se deriva al área de Salud autorizada.';

export const STAGE8_LOCAL_ANALYTICS_NOTICE =
  'Cálculo determinístico local sobre históricos de ingresos, ocupación de zonas, asistencias y planes dentro de la institución activa. Cero uso de APIs externas de IA paga.';

export const ATHLONIX_STAGE8_CATEGORIES: Ax08CategoryMeta[] = [
  {
    id: '8.1',
    title: '8.1 Modelo de negocio y propuesta',
    shortTitle: 'Modelo de Negocio',
    description:
      'Concepto comercial, segmentos de clientes, niveles de servicio por plan, mapa de incluidos/adicionales, horarios pico, capacidad comercial, crecimiento anual, alianzas, competidores y objetivos del propietario.',
    hostModules: ['suite_institucional', 'finanzas', 'gimnasio'],
    accentHex: '#3B7DDD',
  },
  {
    id: '8.2',
    title: '8.2 Operación diaria del gimnasio',
    shortTitle: 'Operación Diaria',
    description:
      'Checklist de apertura y cierre por turno, parte de novedades entre encargados, control de ocupación por franja, incidencias de clientes, tareas de recepción, rondas, limpieza, contingencia de salas y bitácora del gerente.',
    hostModules: ['gimnasio', 'instalaciones', 'turnos'],
    accentHex: '#C96846',
  },
  {
    id: '8.3',
    title: '8.3 Gestión de capacidad y aforo',
    shortTitle: 'Capacidad y Aforo',
    description:
      'Mapa de capacidad máxima por zona, límite simultáneo configurable, ocupación por máquina, predicción estadística de congestión, permanencia promedio, avisos de saturación, equipamiento ocioso, demanda semanal y cupo por m².',
    hostModules: ['instalaciones', 'smart_gym', 'lockers_accesos', 'turnos'],
    accentHex: '#C68A32',
  },
  {
    id: '8.4',
    title: '8.4 Calidad de servicio y estándares',
    shortTitle: 'Calidad y Estándares',
    description:
      'Manual operativo por formato de sucursal, checklist de experiencia de ingreso, limpieza visible al socio, evaluación de recepción, vestuarios, insumos básicos, ambientación, fotos autorizadas, plan correctivo y cierre mensual.',
    hostModules: ['gimnasio', 'instalaciones', 'auditoria'],
    accentHex: '#2E8B6D',
  },
  {
    id: '8.5',
    title: '8.5 Gestión comercial del gimnasio',
    shortTitle: 'Gestión Comercial',
    description:
      'Embudo de prospectos y pases de prueba, cola de no convertidos, protocolo de bienvenida, campañas internas, motivos de no inscripción, comparador por asesor, renovaciones anticipadas, winback de exsocios y canal de captación.',
    hostModules: ['inscripcion_integral', 'gimnasio', 'scouting'],
    accentHex: '#B54B74',
  },
  {
    id: '8.6',
    title: '8.6 Servicios, planes y paquetes',
    shortTitle: 'Servicios y Planes',
    description:
      'Paquetes de entrenamiento personal (PT), planes combinados gym + clases, evaluaciones físicas no clínicas, convenios corporativos, planes por créditos, descuentos off-peak, pases diarios, reglas de congelamiento, prorrateo y términos aceptados.',
    hostModules: ['gimnasio', 'inscripcion_integral', 'finanzas', 'turnos'],
    accentHex: '#735EC2',
  },
  {
    id: '8.7',
    title: '8.7 Gestión de sucursales',
    shortTitle: 'Sucursales',
    description:
      'Comparador multi-sucursal, rentabilidad por espacio funcional, checklist de apertura e incorporación, semáforo readiness, préstamo inter-sede de equipos, cobertura de personal, revisión del gerente, mantenimientos mayores, metas y resumen semanal.',
    hostModules: ['analitica_avanzada', 'comparativa', 'instalaciones', 'recursos_humanos'],
    accentHex: '#2B8499',
  },
  {
    id: '8.8',
    title: '8.8 Control del equipo de trabajo',
    shortTitle: 'Equipo de Trabajo',
    description:
      'Distribución operativa por turno, evaluación de recepción e instructores de sala, feedback de socios sobre clases, onboarding de staff, capacitaciones obligatorias, matriz de reemplazos, minuta semanal, reconocimientos y clima laboral interno.',
    hostModules: ['recursos_humanos', 'encuestas', 'gimnasio'],
    accentHex: '#B63A4E',
  },
  {
    id: '8.9',
    title: '8.9 Retención, permanencia y membresías',
    shortTitle: 'Retención',
    description:
      'Regla de inactividad, detector de caída progresiva de asistencia, contacto preventivo no invasivo, motivos de pausa/baja, seguimiento primeros 30 días, mora temprana, reactivación post-freeze, score de riesgo, cohortes y fidelización.',
    hostModules: ['gimnasio', 'asistencia', 'finanzas'],
    accentHex: '#2B8499',
  },
  {
    id: '8.10',
    title: '8.10 Control gerencial y decisiones',
    shortTitle: 'Control Gerencial',
    description:
      'KPIs semanales del propietario, ingresos por servicio/plan, costos por sucursal y franja, evolución de socios activos, índice comercial pico/valle, bitácora de decisiones, presupuesto de gimnasio, metas trimestrales, desvíos y cierre mensual.',
    hostModules: ['finanzas', 'presupuesto_actividades', 'reportes', 'analitica_avanzada'],
    accentHex: '#3B7DDD',
  },
];

// ============================================================================
// CATÁLOGOS LOCALES DE REFERENCIA (CERO IA PAGA)
// ============================================================================
export const STAGE8_OPENING_CHECKLIST_ITEMS: string[] = [
  'Encendido general de iluminación, climatización y audio ambiental',
  'Verificación de molinetes, lector QR y terminales de recepción',
  'Inspección visual de pisos, racks, poleas y cables libres de trabas',
  'Control de limpieza y reposición inicial en vestuarios y sanitarios',
  'Apertura de caja operativa con fondo fijo verificado',
  'Disponibilidad de botiquín, DEA y planilla de emergencias visible',
];

export const STAGE8_CLOSING_CHECKLIST_ITEMS: string[] = [
  'Descarga y orden completo de discos, barras y mancuernas en racks',
  'Revisión de lockers diarios vaciados e incidencias de objetos olvidados',
  'Limpieza profunda de zonas húmedas, colchonetas y cardio',
  'Cierre de caja y conciliación de medios de pago del turno',
  'Apagado selectivo de climatización, pantallas y equipos eléctricos',
  'Carga de novedades operativas para el turno entrante',
];

export const STAGE8_BRANCH_FORMAT_MANUALS: Array<{
  format: string;
  targetM2PerMember: number;
  receptionResponseSec: number;
  cleaningCycleMin: number;
  standardSummary: string;
}> = [
  {
    format: 'Musculación & Smart Gym',
    targetM2PerMember: 4.5,
    receptionResponseSec: 45,
    cleaningCycleMin: 90,
    standardSummary: 'Foco en fluidez de carga, orden de pesos libres, QR operativo por máquina y supervisión activa en piso.',
  },
  {
    format: 'Estudio Boutique / Clases',
    targetM2PerMember: 3.8,
    receptionResponseSec: 30,
    cleaningCycleMin: 60,
    standardSummary: 'Check-in puntual 10 min antes, ambientación sonora controlada, cupo cerrado por reserva y bienvenida nominal.',
  },
  {
    format: 'Cross Training / Funcional',
    targetM2PerMember: 5.5,
    receptionResponseSec: 45,
    cleaningCycleMin: 75,
    standardSummary: 'Control de distancia entre estaciones, revisión de pisos de caucho, magnesio y briefing inicial de seguridad.',
  },
  {
    format: 'Sede Multidisciplina / Cadena',
    targetM2PerMember: 4.2,
    receptionResponseSec: 40,
    cleaningCycleMin: 60,
    standardSummary: 'Estandarización inter-sede de señalética, lockers, atención en recepción y tablero único de aforo por zona.',
  },
];

export const STAGE8_COMMERCIAL_CHANNELS: string[] = [
  'Instagram / Redes Locales',
  'Referido de Socio Activo',
  'Walk-in / Consulta Presencial',
  'Convenio Corporativo / Empresa',
  'WhatsApp / Web Institucional',
  'Pase de Prueba / Evento Abierto',
];

export const STAGE8_REJECTION_REASONS: string[] = [
  'Valor de cuota mensual fuera de presupuesto',
  'Horarios de clases incompatibles con su jornada',
  'Saturación percibida en horario pico',
  'Distancia / falta de estacionamiento cercano',
  'Comparación con oferta de competidor zonal',
  'Postergación personal por agenda o viaje',
];

export const STAGE8_CHURN_REASONS: string[] = [
  'Falta de tiempo / cambio laboral o de estudio',
  'Ajuste económico / presupuesto familiar',
  'Mudanza fuera del radio de la sede',
  'Molestia física o pausa preventiva declarada (sin detalle clínico)',
  'Falta de hábito o acompañamiento inicial',
  'Insatisfacción con disponibilidad horaria o equipamiento',
];

export const STAGE8_PLAN_TEMPLATES: Array<{
  code: string;
  name: string;
  kind: 'Membresía Base' | 'Combinado Gym + Clases' | 'Pack PT' | 'Créditos / Visitas' | 'Off-Peak' | 'Corporativo' | 'Pase Diario';
  monthlyPriceARS: number;
  includedVisits: number;
  includedClasses: number;
  maxFreezeDaysPerYear: number;
  offPeakDiscountPct: number;
}> = [
  {
    code: 'PLN-FULL',
    name: 'Full Smart Gym',
    kind: 'Combinado Gym + Clases',
    monthlyPriceARS: 48000,
    includedVisits: 31,
    includedClasses: 12,
    maxFreezeDaysPerYear: 30,
    offPeakDiscountPct: 0,
  },
  {
    code: 'PLN-OFFPEAK',
    name: 'Plan Valle Off-Peak (09:00-16:00)',
    kind: 'Off-Peak',
    monthlyPriceARS: 36000,
    includedVisits: 31,
    includedClasses: 4,
    maxFreezeDaysPerYear: 15,
    offPeakDiscountPct: 25,
  },
  {
    code: 'PLN-12VIS',
    name: 'Pase 12 Sesiones Mensuales',
    kind: 'Créditos / Visitas',
    monthlyPriceARS: 34000,
    includedVisits: 12,
    includedClasses: 4,
    maxFreezeDaysPerYear: 10,
    offPeakDiscountPct: 0,
  },
  {
    code: 'PLN-PT8',
    name: 'Pack Entrenamiento Personal 8 Sesiones',
    kind: 'Pack PT',
    monthlyPriceARS: 96000,
    includedVisits: 8,
    includedClasses: 0,
    maxFreezeDaysPerYear: 15,
    offPeakDiscountPct: 0,
  },
  {
    code: 'PLN-CORP',
    name: 'Convenio Corporativo Empresa',
    kind: 'Corporativo',
    monthlyPriceARS: 39500,
    includedVisits: 31,
    includedClasses: 8,
    maxFreezeDaysPerYear: 30,
    offPeakDiscountPct: 18,
  },
  {
    code: 'PLN-DAYPASS',
    name: 'Pase Diario Visitante',
    kind: 'Pase Diario',
    monthlyPriceARS: 9500,
    includedVisits: 1,
    includedClasses: 1,
    maxFreezeDaysPerYear: 0,
    offPeakDiscountPct: 0,
  },
];

export const STAGE8_BRANCH_READINESS_AREAS: string[] = [
  'Habilitación municipal, seguro RC y plan de evacuación',
  'Equipamiento instalado, calibrado y etiquetado QR',
  'Conectividad, molinetes, lockers y sistema POS operativo',
  'Equipo completo contratado con inducción y suplentes',
  'Limpieza final, señalética y checklist de experiencia aprobado',
];

export const STAGE8_GYM_BUDGET_AREAS: string[] = [
  'Staff de Sala, Profesores & Recepción',
  'Mantenimiento Preventivo & Repuestos de Máquinas',
  'Limpieza, Higiene & Insumos de Vestuarios',
  'Marketing Local, Campañas & Captación',
  'Servicios Públicos, Climatización & Alquiler de Sede',
];

const LEADERSHIP_ROLES: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const GYM_OPS_STAFF_ROLES: SportProRole[] = [
  ...LEADERSHIP_ROLES,
  'Profesor',
  'Entrenador',
  'Preparador Físico',
  'Director Técnico (DT)',
];
const ALL_GYM_READABLE_ROLES: SportProRole[] = [
  ...GYM_OPS_STAFF_ROLES,
  'Nutricionista',
  'Fisioterapeuta',
  'Cliente',
  'Atleta/Deportista',
  'Alumno',
  'Usuario general',
];

function cap(
  number: number,
  categoryId: Ax08CategoryId,
  title: string,
  description: string,
  auditBaseline: Ax08AuditStatus,
  auditEvidence: string,
  hostModuleId: string,
  hostTab: string,
  allowedRoles: SportProRole[],
  privacyTier: Stage8PrivacyTier,
  protectionLevel: Stage8ProtectionLevel,
  workflowStates: string[],
  fields: Ax08FieldDef[],
  opts?: {
    requiresLeadershipApproval?: boolean;
    requiresMinorConsentCheck?: boolean;
    lockable?: boolean;
    supportsBatch?: boolean;
    calculatorKind?: Stage8CalculatorKind;
  }
): Ax08CapabilityProfile {
  const cat = ATHLONIX_STAGE8_CATEGORIES.find((c) => c.id === categoryId)!;
  return {
    number,
    code: `AX-08-${String(number).padStart(3, '0')}`,
    categoryId,
    categoryTitle: cat.title,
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
    lockable: opts?.lockable ?? false,
    supportsBatch: opts?.supportsBatch ?? false,
    calculatorKind: opts?.calculatorKind ?? 'none',
    workflowStates,
    fields,
  };
}

export const ATHLONIX_STAGE8_CAPABILITIES: Ax08CapabilityProfile[] = [
  // ============================================================================
  // 8.1 MODELO DE NEGOCIO Y PROPUESTA (001-010)
  // ============================================================================
  cap(
    1, '8.1', 'Ficha de concepto comercial del gimnasio',
    'Definición formal del formato del gimnasio, propuesta de valor diferencial, ticket objetivo y capacidad comercial.',
    'PARCIAL', 'athlonixOrgCatalog.ts define sector SEC-FIT (1.2) y perfiles AX-01-011..020; faltaba ficha comercial por sede.',
    'suite_institucional', 'Comercial & Modelo', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Borrador', 'Validado por Propiedad', 'Vigente'],
    [
      { key: 'gymFormat', label: 'Formato comercial', type: 'select', options: ['Musculación & Smart Gym', 'Estudio Boutique / Clases', 'Cross Training / Funcional', 'Sede Multidisciplina / Cadena'], required: true },
      { key: 'valueProposition', label: 'Propuesta de valor central', type: 'textarea', placeholder: 'Ej. Entrenamiento guiado por datos sin masificación, horarios extendidos...', required: true },
      { key: 'targetAvgTicketARS', label: 'Ticket promedio objetivo', type: 'number', unit: 'ARS$', required: true },
      { key: 'positioningTier', label: 'Segmento de precio', type: 'select', options: ['Accesible / Alto Volumen', 'Medio / Valor Equilibrado', 'Premium / Boutique'] },
    ],
    { requiresLeadershipApproval: true, lockable: true }
  ),
  cap(
    2, '8.1', 'Catálogo de segmentos de clientes objetivo',
    'Segmentación comercial por edad, objetivo físico no clínico, frecuencia semanal y franja horaria preferente.',
    'FALTANTE', 'No existía catálogo configurable de segmentos comerciales de socios en gimnasio.',
    'suite_institucional', 'Segmentos', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['Borrador', 'Activo', 'Archivado'],
    [
      { key: 'segmentName', label: 'Nombre del segmento', type: 'text', placeholder: 'Ej. Profesionales 25-42 años turno tarde', required: true },
      { key: 'ageBracket', label: 'Rango etario', type: 'select', options: ['Juveniles 14-17 (con tutor)', 'Jóvenes 18-29', 'Adultos 30-49', 'Senior +50', 'Corporativo Empresas'], required: true },
      { key: 'preferredWindow', label: 'Franja principal', type: 'select', options: ['Mañana temprana (06-10h)', 'Valle mediodía (10-16h)', 'Pico tarde-noche (17-22h)', 'Fines de semana'] },
      { key: 'estimatedSharePct', label: 'Participación esperada (%)', type: 'number', unit: '%' },
    ],
    { supportsBatch: true }
  ),
  cap(
    3, '8.1', 'Definición de niveles de servicio por plan',
    'Matriz de SLA de atención, acompañamiento inicial, reserva anticipada y acceso por nivel de plan.',
    'PARCIAL', 'GimnasioMembersTab y EnrollmentModule listan planes base; faltaba definición estructurada de SLA por nivel.',
    'gimnasio', 'Planes y SLA', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['Borrador', 'Publicado', 'En Revisión'],
    [
      { key: 'planName', label: 'Plan comercial', type: 'text', placeholder: 'Ej. Full Smart Gym', required: true },
      { key: 'serviceLevel', label: 'Nivel de servicio', type: 'select', options: ['Esencial Autónomo', 'Guiado Periódico', 'Premium Personalizado'], required: true },
      { key: 'onboardingCheckinsIncluded', label: 'Seguimientos iniciales incluidos', type: 'number', required: true },
      { key: 'bookingAdvanceHours', label: 'Anticipación de reserva (hs)', type: 'number', unit: 'hs' },
    ]
  ),
  cap(
    4, '8.1', 'Mapa de servicios incluidos y adicionales',
    'Diferenciación clara entre prestaciones incluidas en cuota y servicios adicionales facturables (PT, locker fijo, toalla, evaluación).',
    'FALTANTE', 'Sin tabla separada de incluidos vs servicios adicionales facturables por plan.',
    'finanzas', 'Servicios y Adicionales', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['Borrador', 'Vigente', 'Actualizado'],
    [
      { key: 'planCode', label: 'Código de plan', type: 'text', placeholder: 'PLN-FULL', required: true },
      { key: 'includedServices', label: 'Servicios incluidos en cuota', type: 'textarea', placeholder: 'Sala musculación, QR máquinas, vestuarios, 12 clases/mes', required: true },
      { key: 'paidAddons', label: 'Adicionales facturables (upsell)', type: 'textarea', placeholder: 'Locker privado mensual, sesiones PT 1a1, pase invitado' },
      { key: 'addonMarginPct', label: 'Margen estimado en adicionales (%)', type: 'number', unit: '%' },
    ]
  ),
  cap(
    5, '8.1', 'Configurador de horarios de mayor demanda',
    'Definición comercial de franjas pico, valle y transición por día para pricing off-peak y refuerzo de staff.',
    'PARCIAL', 'BookingsModule define horarios de turnos; faltaba clasificación comercial de bandas pico y valle.',
    'turnos', 'Franjas Demanda', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Configurado', 'Activo', 'Ajustado'],
    [
      { key: 'dayScope', label: 'Días aplicables', type: 'select', options: ['Lunes a Viernes', 'Sábados', 'Domingos y Feriados', 'Toda la semana'], required: true },
      { key: 'peakHoursRange', label: 'Banda Pico (alta demanda)', type: 'text', placeholder: '18:00-21:30', required: true },
      { key: 'valleyHoursRange', label: 'Banda Valle (off-peak)', type: 'text', placeholder: '10:00-16:00', required: true },
      { key: 'saturationAlertPct', label: 'Umbral saturación (%)', type: 'number', unit: '%' },
    ]
  ),
  cap(
    6, '8.1', 'Análisis de capacidad comercial por sede',
    'Cálculo determinístico del techo comercial de socios activos sostenibles según m², aforo simultáneo y rotación horaria.',
    'PARCIAL', 'InstalacionesSpacesTab registra capacity de salas; faltaba cruce de capacidad física vs techo comercial de socios.',
    'instalaciones', 'Capacidad Comercial', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Calculado', 'Validado', 'Actualizado'],
    [
      { key: 'usableM2', label: 'Superficie útil de entrenamiento (m²)', type: 'number', unit: 'm²', required: true },
      { key: 'simultaneousCap', label: 'Aforo simultáneo máximo', type: 'number', unit: 'personas', required: true },
      { key: 'weeklyVisitsPerMember', label: 'Frecuencia promedio socio/semana', type: 'number', unit: 'visitas', required: true },
      { key: 'activeMembersCurrent', label: 'Socios activos actuales', type: 'number', required: true },
    ],
    { calculatorKind: 'business_capacity', requiresLeadershipApproval: true }
  ),
  cap(
    7, '8.1', 'Plan anual de crecimiento de socios',
    'Proyección anual de metas de altas, bajas proyectadas y crecimiento neto mensual por sede.',
    'FALTANTE', 'Sin módulo de proyección anual de crecimiento neto de cartera.',
    'finanzas', 'Plan Crecimiento', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Borrador', 'Aprobado', 'En Seguimiento'],
    [
      { key: 'yearLabel', label: 'Ejercicio anual', type: 'text', placeholder: '2026', required: true },
      { key: 'startingMembers', label: 'Base inicial de socios', type: 'number', required: true },
      { key: 'monthlyTargetNew', label: 'Meta altas/mes', type: 'number', required: true },
      { key: 'expectedMonthlyChurnPct', label: 'Baja mensual estimada (%)', type: 'number', unit: '%', required: true },
    ],
    { lockable: true, requiresLeadershipApproval: true }
  ),
  cap(
    8, '8.1', 'Registro de alianzas comerciales locales',
    'Gestión de acuerdos cruzados con comercios, clubes y empresas del barrio para captación y beneficios a socios.',
    'PARCIAL', 'suite_institucional posee registro genérico de alianzas; faltaba ficha comercial con beneficio recíproco y referidos.',
    'suite_institucional', 'Alianzas Locales', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['En Negociación', 'Vigente', 'Vencido'],
    [
      { key: 'partnerName', label: 'Comercio / Empresa aliada', type: 'text', placeholder: 'Ej. Tienda Saludable Barrio Norte', required: true },
      { key: 'benefitForMembers', label: 'Beneficio para nuestros socios', type: 'text', placeholder: '15% OFF presentando credencial QR', required: true },
      { key: 'benefitForPartner', label: 'Beneficio otorgado al aliado', type: 'text', placeholder: 'Bonificación 100% matrícula + 10% cuota' },
      { key: 'validUntilISO', label: 'Vigencia hasta', type: 'date', required: true },
    ],
    { supportsBatch: true }
  ),
  cap(
    9, '8.1', 'Comparador de propuestas frente a competidores',
    'Relevamiento estructurado de competidores locales: cuota, horario, diferenciadores y brechas de propuesta.',
    'FALTANTE', 'No existía comparador de competidores de gimnasio.',
    'suite_institucional', 'Competencia', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Relevado', 'Analizado', 'Actualizado'],
    [
      { key: 'competitorName', label: 'Competidor zonal', type: 'text', placeholder: 'Ej. FitCenter Plaza', required: true },
      { key: 'distanceBlocks', label: 'Distancia aproximada (cuadras)', type: 'number', required: true },
      { key: 'competitorFeeARS', label: 'Valor cuota comparable', type: 'number', unit: 'ARS$', required: true },
      { key: 'ourAdvantageSummary', label: 'Nuestra ventaja competitiva', type: 'textarea', required: true },
    ]
  ),
  cap(
    10, '8.1', 'Tablero de objetivos del propietario',
    'Definición y seguimiento de metas trimestrales/anuales del Dueño de Gimnasio: retención, margen, NPS y ocupación.',
    'PARCIAL', 'DashboardAndHomeModules muestra KPIs diarios generales; faltaban objetivos formales del propietario.',
    'dashboard', 'Objetivos Propiedad', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Definido', 'En Curso', 'Cerrado'],
    [
      { key: 'objectiveTitle', label: 'Objetivo estratégico', type: 'text', placeholder: 'Alcanzar 88% de retención trimestral', required: true },
      { key: 'kpiMetricName', label: 'Indicador clave', type: 'text', placeholder: 'Retención neta / Margen EBITDA / Ocupación valle', required: true },
      { key: 'targetValue', label: 'Meta numérica', type: 'number', required: true },
      { key: 'currentValue', label: 'Valor actual', type: 'number', required: true },
    ],
    { requiresLeadershipApproval: true, lockable: true }
  ),

  // ============================================================================
  // 8.2 OPERACIÓN DIARIA DEL GIMNASIO (011-020)
  // ============================================================================
  cap(
    11, '8.2', 'Apertura operativa con checklist por turno',
    'Verificación obligatoria de apertura de sede: luces, molinetes, pisos, máquinas, vestuarios, caja y botiquín.',
    'FALTANTE', 'Sin checklist estructurado de apertura operativa por turno de gimnasio.',
    'gimnasio', 'Apertura y Cierre', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Pendiente', 'En Verificación', 'Apertura Aprobada'],
    [
      { key: 'shiftName', label: 'Turno', type: 'select', options: ['Turno Mañana (06:30)', 'Turno Tarde (14:00)', 'Turno Sábado (08:00)'], required: true },
      { key: 'itemsVerifiedCount', label: 'Ítems verificados (sobre 6)', type: 'number', required: true },
      { key: 'openingObs', label: 'Novedades de apertura', type: 'textarea', placeholder: 'Sin anomalías / Cinta #2 calibrada' },
      { key: 'emergencyKitOk', label: 'Botiquín, DEA y accesos liberados', type: 'checkbox' },
    ],
    { lockable: true }
  ),
  cap(
    12, '8.2', 'Cierre operativo con novedades del día',
    'Cierre diario integral de sala, orden de equipamiento, lockers vaciados y resumen de novedades.',
    'PARCIAL', 'FinanzasTreasuryTab cubre arqueo de caja; faltaba cierre operativo de piso e instalaciones.',
    'gimnasio', 'Apertura y Cierre', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['En Curso', 'Cerrado', 'Revisado por Gerencia'],
    [
      { key: 'closingShift', label: 'Turno de cierre', type: 'select', options: ['Cierre Lunes-Viernes (22:30)', 'Cierre Sábado (20:00)', 'Cierre Feriado'], required: true },
      { key: 'equipmentOrdered', label: 'Discos, barras y mancuernas ordenados', type: 'checkbox' },
      { key: 'lockersCleared', label: 'Lockers diarios verificados y liberados', type: 'checkbox' },
      { key: 'closingNotes', label: 'Resumen de novedades del día', type: 'textarea', required: true },
    ],
    { lockable: true }
  ),
  cap(
    13, '8.2', 'Parte de novedades entre encargados',
    'Traspaso formal de guardia entre encargado saliente y entrante con pendientes críticos y firma operativa.',
    'FALTANTE', 'No existía libro de traspaso de turno entre encargados de gimnasio.',
    'gimnasio', 'Traspaso Encargados', GYM_OPS_STAFF_ROLES,
    'branch_management_team', 'operational_gym',
    ['Emitido', 'Recibido por Entrante', 'Resuelto'],
    [
      { key: 'outgoingManager', label: 'Encargado saliente', type: 'text', required: true },
      { key: 'incomingManager', label: 'Encargado entrante', type: 'text', required: true },
      { key: 'pendingTasks', label: 'Pendientes urgentes para el turno', type: 'textarea', required: true },
      { key: 'acknowledgedByIncoming', label: 'Conformidad del turno entrante', type: 'checkbox' },
    ]
  ),
  cap(
    14, '8.2', 'Control de ocupación de sala por franja horaria',
    'Registro por banda horaria de afluencia real vs capacidad asignada en sala de musculación y clases.',
    'PARCIAL', 'InstalacionesSpacesTab registra occupied actual; faltaba seguimiento histórico por franja horaria.',
    'instalaciones', 'Ocupación Franjas', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Registrado', 'Validado'],
    [
      { key: 'timeSlot', label: 'Franja horaria', type: 'select', options: ['07:00-09:00', '09:00-12:00', '12:00-16:00', '16:00-18:00', '18:00-21:00', '21:00-22:30'], required: true },
      { key: 'presentCount', label: 'Socios en franja', type: 'number', required: true },
      { key: 'maxCapacity', label: 'Capacidad de franja', type: 'number', required: true },
      { key: 'zoneName', label: 'Sector / Sala', type: 'text', placeholder: 'Sala Musculación Principal', required: true },
    ],
    { supportsBatch: true }
  ),
  cap(
    15, '8.2', 'Registro de incidencias de clientes',
    'Libro de reclamos, sugerencias o incidencias operativas de socios en piso o vestuarios con SLA de respuesta.',
    'PARCIAL', 'Mesa de Ayuda cubre tickets genéricos; faltaba flujo tipificado de incidencias de gimnasio.',
    'gimnasio', 'Incidencias Socios', GYM_OPS_STAFF_ROLES,
    'branch_management_team', 'operational_gym',
    ['Abierta', 'En Gestión', 'Respondida al Socio', 'Cerrada'],
    [
      { key: 'memberName', label: 'Socio / Referencia (sin diagnóstico médico)', type: 'text', required: true },
      { key: 'incidentCategory', label: 'Categoría', type: 'select', options: ['Equipamiento / Máquina', 'Limpieza / Vestuario', 'Atención / Recepción', 'Facturación / Cuota', 'Convivencia en Sala'], required: true },
      { key: 'severity', label: 'Prioridad', type: 'select', options: ['Baja', 'Media', 'Alta', 'Crítica'], required: true },
      { key: 'resolutionNote', label: 'Detalle y acción de respuesta', type: 'textarea', required: true },
    ]
  ),
  cap(
    16, '8.2', 'Seguimiento de tareas de recepción',
    'Control operativo de tareas de mostrador por turno: altas QR, entregas de llaves, llamadas de prueba y cobros.',
    'FALTANTE', 'Sin listado diario de cumplimiento de tareas de recepción.',
    'gimnasio', 'Recepción', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Pendiente', 'En Proceso', 'Completada'],
    [
      { key: 'taskTitle', label: 'Tarea de recepción', type: 'text', placeholder: 'Confirmar 6 clases de prueba del turno tarde', required: true },
      { key: 'receptionShift', label: 'Turno asignado', type: 'select', options: ['Mañana', 'Tarde', 'Noche'], required: true },
      { key: 'assignedStaff', label: 'Responsable de mostrador', type: 'text', required: true },
      { key: 'completedOnTime', label: 'Completada dentro del turno', type: 'checkbox' },
    ],
    { supportsBatch: true }
  ),
  cap(
    17, '8.2', 'Ronda de supervisión de instalaciones',
    'Recorrida programada por zonas (cardio, fuerza, funcional, vestuarios, emergencia) con reporte inmediato.',
    'PARCIAL', 'FacilityMaintenanceTicket registra fallas puntuales; faltaba ronda preventiva programada por sector.',
    'instalaciones', 'Rondas Supervisión', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Programada', 'Realizada OK', 'Con Hallazgos'],
    [
      { key: 'roundTime', label: 'Horario de ronda', type: 'time', required: true },
      { key: 'sectorsChecked', label: 'Sectores recorridos', type: 'text', placeholder: 'Cardio, Fuerza, Box Funcional, Vestuarios M/F', required: true },
      { key: 'safetyCheckOk', label: 'Salidas, extintores y cables sin riesgo', type: 'checkbox' },
      { key: 'findingsNote', label: 'Observaciones / Ticket generado', type: 'textarea' },
    ]
  ),
  cap(
    18, '8.2', 'Control de cumplimiento de rutinas de limpieza',
    'Registro horario de higienización por sector con firma operativa del personal asignado.',
    'FALTANTE', 'No existía control horario de rutinas de limpieza de gimnasio.',
    'instalaciones', 'Limpieza Diaria', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Pendiente', 'Higienizado', 'Verificado'],
    [
      { key: 'cleaningZone', label: 'Zona higienizada', type: 'select', options: ['Vestuarios y Duchas', 'Sala Musculación y Colchonetas', 'Zona Cardio y Pantallas', 'Salón de Clases', 'Recepción y Pasillos'], required: true },
      { key: 'scheduledTime', label: 'Hora programada', type: 'time', required: true },
      { key: 'cleanerName', label: 'Responsable de limpieza', type: 'text', required: true },
      { key: 'disinfectionDone', label: 'Desinfección y secado completos', type: 'checkbox' },
    ],
    { supportsBatch: true }
  ),
  cap(
    19, '8.2', 'Protocolo de contingencia por sala fuera de servicio',
    'Plan de acción al clausurar o mantener una sala: reubicación de clases, aviso a socios y reprogramación de turnos.',
    'PARCIAL', 'FacilitySpaceRecord permite marcar Clausurada/Mantenimiento; faltaba protocolo de reubicación y notificación.',
    'instalaciones', 'Contingencias', LEADERSHIP_ROLES,
    'branch_management_team', 'operational_gym',
    ['Activado', 'Socios Reubicados', 'Normalizado'],
    [
      { key: 'affectedSpace', label: 'Sala o sector afectado', type: 'text', required: true },
      { key: 'reasonType', label: 'Motivo operativo', type: 'select', options: ['Falla eléctrica / climatización', 'Mantenimiento de piso / equipo', 'Reparación hidráulica / vestuario', 'Evento especial'], required: true },
      { key: 'alternativeSpace', label: 'Espacio alternativo / Reprogramación', type: 'text', required: true },
      { key: 'estimatedRestoreDate', label: 'Restablecimiento estimado', type: 'date', required: true },
    ]
  ),
  cap(
    20, '8.2', 'Bitácora del gerente de sede',
    'Registro ejecutivo diario del gerente de sucursal con foco en dotación, incidencias resueltas y clima del local.',
    'PARCIAL', 'FacilitiesAndGymModules tiene bitácora inferior libre; faltaba bitácora gerencial tipificada de sede.',
    'gimnasio', 'Bitácora Gerente', LEADERSHIP_ROLES,
    'branch_management_team', 'strict_executive_finance',
    ['Abierta', 'Cerrada del Día'],
    [
      { key: 'branchManagerName', label: 'Gerente de sede', type: 'text', required: true },
      { key: 'dayHighlight', label: 'Hito / Observación clave del día', type: 'textarea', required: true },
      { key: 'staffCoverageOk', label: 'Dotación completa en todos los turnos', type: 'checkbox' },
      { key: 'priorityTomorrow', label: 'Prioridad #1 para mañana', type: 'text', required: true },
    ],
    { lockable: true }
  ),

  // ============================================================================
  // 8.3 GESTIÓN DE CAPACIDAD Y AFORO (021-030)
  // ============================================================================
  cap(
    21, '8.3', 'Mapa de capacidad máxima por zona',
    'Configuración por zona funcional (Cardio, Peso Libre, Poleas, Funcional, Clases) con aforo máximo y m².',
    'EXISTENTE', 'InstalacionesSpacesTab almacena spaces con capacity, occupied y surface; se integra como mapa de zonas.',
    'instalaciones', 'Mapa de Zonas', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Activo', 'Actualizado'],
    [
      { key: 'zoneName', label: 'Nombre de la zona', type: 'text', placeholder: 'Zona Peso Libre & Racks', required: true },
      { key: 'surfaceM2', label: 'Superficie (m²)', type: 'number', unit: 'm²', required: true },
      { key: 'maxCapacity', label: 'Capacidad máxima simultánea', type: 'number', unit: 'personas', required: true },
      { key: 'currentOccupied', label: 'Ocupación actual', type: 'number', unit: 'personas' },
    ],
    { calculatorKind: 'class_quota_area' }
  ),
  cap(
    22, '8.3', 'Límite configurable de usuarios simultáneos',
    'Regla maestra de aforo máximo simultáneo de sede y umbral de aviso en molinetes/recepción.',
    'PARCIAL', 'LockersAccesosTab registra AccessGateLog y FacilitySpaceRecord tiene capacity; faltaba límite unificado con umbral.',
    'lockers_accesos', 'Límite Aforo', LEADERSHIP_ROLES,
    'gym_operations', 'operational_gym',
    ['Configurado', 'Vigente'],
    [
      { key: 'globalMaxSimultaneous', label: 'Aforo máximo simultáneo de sede', type: 'number', unit: 'personas', required: true },
      { key: 'warningThresholdPct', label: 'Umbral de alerta temprana (%)', type: 'number', unit: '%', required: true },
      { key: 'blockTurnstileAt100', label: 'Bloquear ingreso automático al 100%', type: 'checkbox' },
      { key: 'priorityForBookedClass', label: 'Priorizar ingreso con turno reservado', type: 'checkbox' },
    ]
  ),
  cap(
    23, '8.3', 'Panel de ocupación por máquina',
    'Monitoreo de estado y tasa de uso por equipo Smart Gym conectado mediante QR y ciclos diarios.',
    'PARCIAL', 'SmartGymMachinesTab trackea status y cyclesToday por máquina; faltaba cálculo de saturación por estación.',
    'smart_gym', 'Ocupación Máquinas', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Monitoreado', 'Rebalanceado'],
    [
      { key: 'machineCode', label: 'Código máquina', type: 'text', placeholder: 'QR-MAC-101', required: true },
      { key: 'machineZone', label: 'Zona', type: 'text', required: true },
      { key: 'cyclesToday', label: 'Ciclos / usos registrados hoy', type: 'number', required: true },
      { key: 'avgSessionMinutes', label: 'Duración media por uso (min)', type: 'number', unit: 'min' },
    ]
  ),
  cap(
    24, '8.3', 'Predicción estadística de franjas congestionadas basada en históricos',
    'Modelo estadístico local determinístico (promedio móvil + factor día de semana) para anticipar picos sin IA paga.',
    'FALTANTE', 'No existía motor predictivo estadístico local sobre franjas horarias de gimnasio.',
    'smart_gym', 'Predicción Congestión', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Calculado', 'Publicado en Cartelera'],
    [
      { key: 'targetDay', label: 'Día proyectado', type: 'select', options: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], required: true },
      { key: 'timeWindow', label: 'Franja evaluada', type: 'select', options: ['07:00-09:00', '09:00-12:00', '12:00-16:00', '16:00-18:00', '18:00-21:00', '21:00-22:30'], required: true },
      { key: 'historicalAvgUsers', label: 'Promedio histórico últimas 4 semanas', type: 'number', required: true },
      { key: 'roomCapacity', label: 'Capacidad de sala/franja', type: 'number', required: true },
    ],
    { calculatorKind: 'congestion_predictor' }
  ),
  cap(
    25, '8.3', 'Registro de permanencia promedio por sector',
    'Cálculo de minutos promedio de estadía desde ingreso en molinete hasta egreso o cierre de turno por sector.',
    'FALTANTE', 'AccessGateLog registraba Ingreso/Egreso sin consolidar permanencia promedio por sector.',
    'lockers_accesos', 'Permanencia Sector', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Medido', 'Validado'],
    [
      { key: 'sectorName', label: 'Sector evaluado', type: 'text', placeholder: 'Musculación / Cardio / Clases', required: true },
      { key: 'avgStayMinutes', label: 'Permanencia promedio (min)', type: 'number', unit: 'min', required: true },
      { key: 'sampleCheckins', label: 'Cantidad de accesos analizados', type: 'number', required: true },
      { key: 'peakRotationNote', label: 'Observación de rotación', type: 'text' },
    ],
    { calculatorKind: 'stay_duration' }
  ),
  cap(
    26, '8.3', 'Aviso interno de saturación de sala',
    'Disparo operativo interno cuando una sala supera el umbral configurado para abrir zona auxiliar o derivar flujos.',
    'FALTANTE', 'Sin mecanismo específico de aviso interno de saturación de aforo.',
    'instalaciones', 'Alertas Aforo', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Emitido', 'Mitigado', 'Normalizado'],
    [
      { key: 'zoneAlerted', label: 'Zona saturada', type: 'text', required: true },
      { key: 'occupancyPct', label: 'Ocupación alcanzada (%)', type: 'number', unit: '%', required: true },
      { key: 'mitigationAction', label: 'Acción inmediata tomada', type: 'select', options: ['Abrir zona auxiliar funcional', 'Reasignar profesor a piso', 'Sugerir franja valle en recepción', 'Limitar pases diarios'], required: true },
      { key: 'notifiedStaff', label: 'Staff notificado', type: 'text' },
    ]
  ),
  cap(
    27, '8.3', 'Análisis de uso de equipamiento ocioso',
    'Detección determinística de máquinas o estaciones con baja rotación respecto al promedio de sala para reubicación o cambio.',
    'FALTANTE', 'No existía análisis de máquinas subutilizadas u ociosas.',
    'smart_gym', 'Equipos Ociosos', LEADERSHIP_ROLES,
    'branch_management_team', 'operational_gym',
    ['Analizado', 'Decisión Tomada'],
    [
      { key: 'equipmentName', label: 'Equipo analizado', type: 'text', required: true },
      { key: 'cyclesPerDay', label: 'Usos promedio por día', type: 'number', required: true },
      { key: 'floorMedianCycles', label: 'Mediana de usos de la sala', type: 'number', required: true },
      { key: 'recommendedAction', label: 'Recomendación operativa', type: 'select', options: ['Mantener en zona', 'Reubicar a zona visible', 'Incluir en rutinas base', 'Trasladar a otra sede / Dar de baja'] },
    ],
    { calculatorKind: 'idle_equipment' }
  ),
  cap(
    28, '8.3', 'Comparador de demanda entre días de semana',
    'Comparación estadística lunes a domingo para detectar días pico (típicamente lunes/martes) vs días de oportunidad.',
    'FALTANTE', 'Sin comparador semanal de demanda por día de gimnasio.',
    'turnos', 'Demanda Semanal', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Generado', 'Aplicado a Grilla'],
    [
      { key: 'mondayVisits', label: 'Visitas Lunes', type: 'number', required: true },
      { key: 'tuesdayVisits', label: 'Visitas Martes', type: 'number', required: true },
      { key: 'wednesdayVisits', label: 'Visitas Miércoles', type: 'number', required: true },
      { key: 'thursdayVisits', label: 'Visitas Jueves', type: 'number', required: true },
      { key: 'fridayVisits', label: 'Visitas Viernes', type: 'number', required: true },
      { key: 'weekendVisits', label: 'Visitas Sáb-Dom', type: 'number', required: true },
    ],
    { calculatorKind: 'weekday_demand' }
  ),
  cap(
    29, '8.3', 'Cupos recomendados por clase según espacio',
    'Calculadora de cupo máximo seguro según m² disponibles de salón, espacio de circulación y tipo de clase.',
    'FALTANTE', 'BookingsModule usa cupo manual sin recomendación geométrica por m².',
    'turnos', 'Cupos por m²', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Calculado', 'Aplicado al Turno'],
    [
      { key: 'roomName', label: 'Salón de clase', type: 'text', required: true },
      { key: 'roomM2', label: 'Superficie libre (m²)', type: 'number', unit: 'm²', required: true },
      { key: 'disciplineType', label: 'Modalidad', type: 'select', options: ['Spinning / Indoor Bike (2.8 m²/pax)', 'Yoga / Pilates Mat (3.2 m²/pax)', 'Funcional / HIIT (4.5 m²/pax)', 'Box / Combate (4.0 m²/pax)'], required: true },
      { key: 'instructorBufferM2', label: 'Zona reservada profesor (m²)', type: 'number', unit: 'm²' },
    ],
    { calculatorKind: 'class_quota_area' }
  ),
  cap(
    30, '8.3', 'Informe de utilización real del local',
    'Consolidado de horas-capacidad ofertadas vs horas-socio efectivamente ocupadas durante el mes.',
    'PARCIAL', 'AnaliticaInsightsTab tiene gráficos deportivos; faltaba tasa real de utilización de capacidad instalada.',
    'analitica_avanzada', 'Utilización Local', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Generado', 'Aprobado'],
    [
      { key: 'periodLabel', label: 'Período mensual', type: 'text', placeholder: '2026-12', required: true },
      { key: 'totalCapacityHours', label: 'Capacidad total ofertada (plazas-hora)', type: 'number', required: true },
      { key: 'utilizedHours', label: 'Plazas-hora ocupadas reales', type: 'number', required: true },
      { key: 'valleyOptimizationNote', label: 'Plan para franjas subutilizadas', type: 'textarea' },
    ],
    { lockable: true }
  ),

  // ============================================================================
  // 8.4 CALIDAD DE SERVICIO Y ESTÁNDARES (031-040)
  // ============================================================================
  cap(
    31, '8.4', 'Manual operativo por tipo de sucursal',
    'Estándares operativos parametrizados según formato de sede (Boutique, Musculación, Cross Training o Cadena).',
    'FALTANTE', 'Sin manual operativo adaptado por formato de sucursal de gimnasio.',
    'gimnasio', 'Estándares', LEADERSHIP_ROLES,
    'branch_management_team', 'operational_gym',
    ['Borrador', 'Publicado', 'Vigente'],
    [
      { key: 'branchFormat', label: 'Formato de sucursal', type: 'select', options: ['Musculación & Smart Gym', 'Estudio Boutique / Clases', 'Cross Training / Funcional', 'Sede Multidisciplina / Cadena'], required: true },
      { key: 'receptionSlaSec', label: 'Tiempo máx. atención en recepción (seg)', type: 'number', unit: 'seg', required: true },
      { key: 'cleaningCycleMin', label: 'Frecuencia de ronda de limpieza (min)', type: 'number', unit: 'min', required: true },
      { key: 'coreStandardsSummary', label: 'Pautas obligatorias del formato', type: 'textarea', required: true },
    ],
    { lockable: true }
  ),
  cap(
    32, '8.4', 'Checklist de experiencia al ingresar',
    'Auditoría sensorial y de servicio al cruzar la puerta: saludo, orden visual, temperatura, olor y fluidez de acceso.',
    'FALTANTE', 'Sin checklist de experiencia de ingreso del socio.',
    'gimnasio', 'Experiencia Ingreso', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Evaluado', 'Con Acciones', 'Aprobado'],
    [
      { key: 'warmGreetingDone', label: 'Saludo cordial e identificación rápida < 30s', type: 'checkbox' },
      { key: 'climateScore', label: 'Climatización y ventilación (1-5)', type: 'number', required: true },
      { key: 'musicOrderScore', label: 'Volumen musical y orden visual (1-5)', type: 'number', required: true },
      { key: 'entryNotes', label: 'Observaciones de experiencia', type: 'textarea' },
    ]
  ),
  cap(
    33, '8.4', 'Auditoría de limpieza visible para clientes',
    'Constancia de última higienización y calificación de limpieza apta para exhibición al socio sin exponer datos internos.',
    'FALTANTE', 'No existía vista de constancia de limpieza para exhibición al público.',
    'instalaciones', 'Limpieza Visible', GYM_OPS_STAFF_ROLES,
    'public_cleanliness_display', 'member_visible',
    ['Publicado Hoy', 'Actualizado'],
    [
      { key: 'sectorDisplayed', label: 'Sector certificado', type: 'text', placeholder: 'Vestuarios & Sala Principal', required: true },
      { key: 'lastCleanedAt', label: 'Última higienización verificada', type: 'time', required: true },
      { key: 'publicStatusLabel', label: 'Estado visible al socio', type: 'select', options: ['Óptimo · Higienizado', 'En Mantenimiento Programado'], required: true },
      { key: 'nextScheduledCheck', label: 'Próximo control programado', type: 'time' },
    ]
  ),
  cap(
    34, '8.4', 'Evaluación de atención de recepción',
    'Rúbrica interna sobre amabilidad, explicación de planes, resolución de dudas y carga correcta en sistema.',
    'FALTANTE', 'Sin evaluación específica de estándares de atención en mostrador.',
    'gimnasio', 'Calidad Recepción', LEADERSHIP_ROLES,
    'staff_hr_private', 'strict_hr_staff',
    ['Evaluada', 'Con Feedback', 'Cerrada'],
    [
      { key: 'staffEvaluated', label: 'Personal evaluado', type: 'text', required: true },
      { key: 'greetingAndToneScore', label: 'Trato y bienvenida (1-10)', type: 'number', required: true },
      { key: 'processAccuracyScore', label: 'Precisión en cobros/altas (1-10)', type: 'number', required: true },
      { key: 'coachingFeedback', label: 'Retroalimentación de mejora', type: 'textarea' },
    ]
  ),
  cap(
    35, '8.4', 'Inspección de estado de vestuarios',
    'Control periódico de duchas, desagües, lockers, espejos, secadores, ventilación y pisos antideslizantes.',
    'FALTANTE', 'Sin planilla de inspección específica de vestuarios y duchas.',
    'instalaciones', 'Vestuarios', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Inspeccionado OK', 'Requiere Mantenimiento', 'Reparado'],
    [
      { key: 'lockerRoomZone', label: 'Vestuario', type: 'select', options: ['Vestuario Damas', 'Vestuario Caballeros', 'Vestuario Accesible / Familiar'], required: true },
      { key: 'drainageAndHotWaterOk', label: 'Duchas, agua caliente y desagües OK', type: 'checkbox' },
      { key: 'ventilationAndFloorsOk', label: 'Ventilación y pisos secos antideslizantes', type: 'checkbox' },
      { key: 'lockerRoomNotes', label: 'Novedades / Reparación requerida', type: 'textarea' },
    ]
  ),
  cap(
    36, '8.4', 'Control de reposición de insumos básicos',
    'Seguimiento de stock y reposición en piso/vestuarios: papel, jabón, sanitizante, toallas de papel y vasos.',
    'PARCIAL', 'InventarioStockTab controla stock deportivo; faltaba checklist de reposición rápida de insumos higiénicos.',
    'instalaciones', 'Insumos Básicos', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['Stock OK', 'Stock Bajo — Reponer', 'Repuesto'],
    [
      { key: 'supplyItem', label: 'Insumo crítico', type: 'select', options: ['Sanitizante de máquinas + paños', 'Jabón líquido y alcohol en gel', 'Papel higiénico y toallas', 'Vasos / dispensers de hidratación', 'Magnesio / desodorante ambiental'], required: true },
      { key: 'remainingUnits', label: 'Unidades en depósito de sede', type: 'number', required: true },
      { key: 'minThreshold', label: 'Stock mínimo operativo', type: 'number', required: true },
      { key: 'replenishedStations', label: 'Puntos repuestos en el turno', type: 'checkbox' },
    ]
  ),
  cap(
    37, '8.4', 'Verificación de estándares de ambientación, señalética y audio',
    'Control de temperatura objetivo (19-22°C), decibeles, iluminación, cartelería QR de seguridad y reglamento visible.',
    'FALTANTE', 'Sin registro de ambientación y señalética de sala.',
    'gimnasio', 'Ambientación', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'operational_gym',
    ['En Estándar', 'Desvío Detectado', 'Corregido'],
    [
      { key: 'temperatureC', label: 'Temperatura ambiente sala (°C)', type: 'number', unit: '°C', required: true },
      { key: 'signageQrVisible', label: 'Cartelería QR y normas visibles y legibles', type: 'checkbox' },
      { key: 'audioLevelOk', label: 'Volumen de música y pantallas adecuado', type: 'checkbox' },
      { key: 'ambienceNotes', label: 'Ajustes realizados', type: 'text' },
    ]
  ),
  cap(
    38, '8.4', 'Registro fotográfico autorizado de hallazgos de calidad',
    'Carga de evidencia visual de desvíos o arreglos con verificación de que no aparecen socios identificables.',
    'PARCIAL', 'MediaAttachmentUploader permite fotos; faltaba verificación explícita de privacidad y autorización sin rostros.',
    'auditoria', 'Evidencia Calidad', LEADERSHIP_ROLES,
    'branch_management_team', 'operational_gym',
    ['Registrado', 'Vinculado a Plan Correctivo'],
    [
      { key: 'findingLocation', label: 'Ubicación exacta del hallazgo', type: 'text', required: true },
      { key: 'photoReferenceUrl', label: 'URL de evidencia fotográfica (HTTPS)', type: 'text', placeholder: 'https://...', required: true },
      { key: 'noMembersIdentifiable', label: 'Verificado: sin socios ni menores identificables en imagen', type: 'checkbox', required: true },
      { key: 'findingSummary', label: 'Descripción del desvío observado', type: 'textarea', required: true },
    ]
  ),
  cap(
    39, '8.4', 'Plan de acción correctiva por desvío de estándar',
    'Asignación de responsable, plazo de corrección y verificación de cierre para cualquier hallazgo de calidad.',
    'FALTANTE', 'No existía flujo CAPA de calidad de servicio en gimnasio.',
    'auditoria', 'Plan Correctivo', LEADERSHIP_ROLES,
    'branch_management_team', 'operational_gym',
    ['Asignado', 'En Ejecución', 'Verificado y Cerrado'],
    [
      { key: 'deviationTitle', label: 'Desvío a corregir', type: 'text', required: true },
      { key: 'actionOwner', label: 'Responsable de ejecución', type: 'text', required: true },
      { key: 'dueDateISO', label: 'Fecha límite de cierre', type: 'date', required: true },
      { key: 'verificationResult', label: 'Resultado de verificación final', type: 'textarea' },
    ]
  ),
  cap(
    40, '8.4', 'Cierre mensual de auditoría de calidad de sede',
    'Consolidado mensual bloqueable con puntaje global de limpieza, atención, vestuarios, ambientación y cierres correctivos.',
    'FALTANTE', 'Sin cierre mensual consolidado de auditoría de calidad del gimnasio.',
    'auditoria', 'Cierre Calidad', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['En Revisión', 'Aprobado', 'Cerrado y Bloqueado'],
    [
      { key: 'auditMonth', label: 'Mes auditado', type: 'text', placeholder: '2026-12', required: true },
      { key: 'cleanlinessScorePct', label: 'Cumplimiento limpieza (%)', type: 'number', unit: '%', required: true },
      { key: 'serviceExperienceScorePct', label: 'Experiencia y atención (%)', type: 'number', unit: '%', required: true },
      { key: 'openFindingsCount', label: 'Hallazgos aún abiertos', type: 'number', required: true },
    ],
    { lockable: true, requiresLeadershipApproval: true }
  ),

  // ============================================================================
  // 8.5 GESTIÓN COMERCIAL DEL GIMNASIO (041-050)
  // ============================================================================
  cap(
    41, '8.5', 'Registro de consultas de prospectos y leads de gimnasio',
    'Captura de consultas por canal con objetivo del interesado, franja buscada y asignación de asesor comercial.',
    'PARCIAL', 'EnrollmentModule tiene PreRegistrationLead y ScoutingModule prospectos deportivos; faltaba CRM comercial de gimnasio.',
    'inscripcion_integral', 'Prospectos Gym', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Nuevo Lead', 'Contactado', 'Visita Agendada', 'Convertido', 'Descartado'],
    [
      { key: 'prospectName', label: 'Nombre completo del interesado', type: 'text', required: true },
      { key: 'contactChannel', label: 'Canal de ingreso', type: 'select', options: STAGE8_COMMERCIAL_CHANNELS, required: true },
      { key: 'preferredSchedule', label: 'Franja de interés', type: 'select', options: ['Mañana', 'Mediodía / Valle', 'Tarde-Noche Pico', 'Fines de semana'], required: true },
      { key: 'assignedAdvisor', label: 'Asesor comercial asignado', type: 'text', required: true },
    ],
    { supportsBatch: true, requiresMinorConsentCheck: true }
  ),
  cap(
    42, '8.5', 'Agenda y seguimiento de pases o visitas de prueba',
    'Programación de día o clase de prueba sin cargo con confirmación de asistencia, profesor receptor y resultado.',
    'FALTANTE', 'No existía agenda dedicada a pases y visitas de prueba comerciales.',
    'inscripcion_integral', 'Visitas de Prueba', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Agendada', 'Asistió a Prueba', 'No Asistió', 'Convertido en Socio'],
    [
      { key: 'visitorName', label: 'Visitante', type: 'text', required: true },
      { key: 'trialDateISO', label: 'Fecha de prueba', type: 'date', required: true },
      { key: 'hostCoach', label: 'Profesor / Anfitrión receptor', type: 'text', required: true },
      { key: 'trialOutcomeNotes', label: 'Impresión y propuesta ofrecida', type: 'textarea' },
    ],
    { requiresMinorConsentCheck: true }
  ),
  cap(
    43, '8.5', 'Cola de seguimiento de interesados no convertidos',
    'Seguimiento ordenado a 48h y 7 días de prospectos o visitantes de prueba que aún no cerraron inscripción.',
    'FALTANTE', 'Sin cola automatizable de seguimiento post-consulta.',
    'inscripcion_integral', 'Seguimiento Leads', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Pendiente 48h', 'Segundo Contacto 7d', 'Convertido', 'Cerrado Sin Alta'],
    [
      { key: 'leadRef', label: 'Prospecto', type: 'text', required: true },
      { key: 'lastContactISO', label: 'Último contacto', type: 'date', required: true },
      { key: 'nextFollowUpISO', label: 'Próximo seguimiento', type: 'date', required: true },
      { key: 'nextStepSummary', label: 'Acción ofrecida (ej. plan off-peak / pack inicio)', type: 'text', required: true },
    ]
  ),
  cap(
    44, '8.5', 'Protocolo de llamadas y mensajes de bienvenida',
    'Secuencia de acompañamiento comercial y de hábito para socios recién inscriptos (Día 1, Día 7, Día 21).',
    'FALTANTE', 'Sin checklist de onboarding de bienvenida comercial para nuevos socios.',
    'gimnasio', 'Bienvenida Socios', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Día 1 Pendiente', 'Día 7 Completado', 'Día 21 Completado'],
    [
      { key: 'newMemberName', label: 'Socio nuevo', type: 'text', required: true },
      { key: 'touchpointStage', label: 'Hito de bienvenida', type: 'select', options: ['Día 1 · Bienvenida y app QR', 'Día 7 · Chequeo primeras sesiones', 'Día 21 · Revisión de hábito'], required: true },
      { key: 'memberSatisfaction', label: 'Percepción del socio', type: 'select', options: ['Muy conforme', 'Con dudas de horario/rutina', 'Requiere acompañamiento de profe'], required: true },
      { key: 'welcomeNotes', label: 'Detalle del contacto', type: 'textarea' },
    ]
  ),
  cap(
    45, '8.5', 'Gestor de campañas promocionales internas',
    'Administración de promociones de matrícula, plan amigo, temporada o combos trimestrales con cupo y vigencia.',
    'FALTANTE', 'Sin gestor de campañas comerciales internas de gimnasio.',
    'finanzas', 'Campañas', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['Planificada', 'Activa', 'Finalizada'],
    [
      { key: 'campaignName', label: 'Nombre de campaña', type: 'text', placeholder: 'Plan Amigo Diciembre 2x1 Matrícula', required: true },
      { key: 'discountRule', label: 'Regla promocional', type: 'text', placeholder: '50% OFF matrícula + 1 pase invitado', required: true },
      { key: 'maxRedemptions', label: 'Cupo máximo de altas', type: 'number', required: true },
      { key: 'endDateISO', label: 'Vigencia hasta', type: 'date', required: true },
    ]
  ),
  cap(
    46, '8.5', 'Registro estructurado de motivos de no inscripción',
    'Captura estandarizada de objeciones para ajustar oferta de planes, horarios o comunicación comercial.',
    'FALTANTE', 'Sin taxonomía de motivos de no cierre en leads.',
    'inscripcion_integral', 'Motivos No Alta', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Registrado', 'Consolidado'],
    [
      { key: 'prospectRef', label: 'Consulta / Lead', type: 'text', required: true },
      { key: 'rejectionReason', label: 'Motivo principal', type: 'select', options: STAGE8_REJECTION_REASONS, required: true },
      { key: 'counterOfferTested', label: 'Alternativa ofrecida', type: 'text', placeholder: 'Plan Valle / Pase 12 sesiones' },
      { key: 'advisorName', label: 'Asesor', type: 'text', required: true },
    ]
  ),
  cap(
    47, '8.5', 'Comparador de conversión por asesor y franja',
    'Medición determinística de tasa de cierre (altas / consultas) por integrante comercial y turno de atención.',
    'FALTANTE', 'Sin comparativa de conversión comercial por asesor y turno.',
    'analitica_avanzada', 'Conversión Asesores', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Calculado', 'Revisado'],
    [
      { key: 'advisorName', label: 'Asesor / Recepción', type: 'text', required: true },
      { key: 'shiftWindow', label: 'Turno', type: 'select', options: ['Mañana', 'Tarde', 'Sábados'], required: true },
      { key: 'leadsHandled', label: 'Consultas atendidas', type: 'number', required: true },
      { key: 'closedMemberships', label: 'Altas convertidas', type: 'number', required: true },
    ]
  ),
  cap(
    48, '8.5', 'Gestión de renovaciones anticipadas de membresía',
    'Seguimiento de socios con vencimiento a 7-15 días para renovación anticipada trimestral/semestral con beneficio.',
    'PARCIAL', 'GimnasioMembersTab permite renovar +30d puntual; faltaba gestión preventiva de renovaciones anticipadas.',
    'gimnasio', 'Renovaciones', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Por Contactar', 'Propuesta Enviada', 'Renovado Anticipado'],
    [
      { key: 'memberName', label: 'Socio', type: 'text', required: true },
      { key: 'currentExpiryISO', label: 'Vencimiento actual', type: 'date', required: true },
      { key: 'renewalOffer', label: 'Propuesta anticipada', type: 'select', options: ['Trimestral -10%', 'Semestral -15%', 'Anual -20%', 'Renovación mensual estándar'], required: true },
      { key: 'contactedBy', label: 'Gestionado por', type: 'text', required: true },
    ]
  ),
  cap(
    49, '8.5', 'Seguimiento de reactivación de exsocios (winback)',
    'Campaña dirigida a exsocios dados de baja hace >45 días con oferta segmentada según motivo de salida.',
    'FALTANTE', 'Sin módulo de winback / recuperación de exsocios.',
    'gimnasio', 'Winback Exsocios', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Seleccionado', 'Contactado', 'Pase Retorno Emitido', 'Reactivado'],
    [
      { key: 'formerMemberName', label: 'Exsocio', type: 'text', required: true },
      { key: 'churnDateISO', label: 'Fecha de baja anterior', type: 'date', required: true },
      { key: 'priorChurnReason', label: 'Motivo previo registrado', type: 'select', options: STAGE8_CHURN_REASONS, required: true },
      { key: 'winbackOffer', label: 'Oferta de retorno', type: 'text', placeholder: 'Matrícula bonificada + 1 semana sin cargo', required: true },
    ]
  ),
  cap(
    50, '8.5', 'Reporte de rendimiento por canal de captación',
    'Evaluación de volumen, tasa de conversión y costo de adquisición estimado por canal comercial.',
    'FALTANTE', 'Sin atribución y rendimiento por canal de captación.',
    'reportes', 'Canales Captación', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Calculado', 'Exportado'],
    [
      { key: 'channelName', label: 'Canal comercial', type: 'select', options: STAGE8_COMMERCIAL_CHANNELS, required: true },
      { key: 'leadsCount', label: 'Consultas del período', type: 'number', required: true },
      { key: 'enrollmentsCount', label: 'Altas efectivas', type: 'number', required: true },
      { key: 'campaignSpendARS', label: 'Inversión asignada al canal', type: 'number', unit: 'ARS$' },
    ],
    { lockable: true }
  ),

  // ============================================================================
  // 8.6 SERVICIOS, PLANES Y PAQUETES (051-060)
  // ============================================================================
  cap(
    51, '8.6', 'Configurador de paquetes de entrenamiento personal (PT)',
    'Armado de packs de 4, 8 o 12 sesiones 1a1 o dúo con vencimiento, entrenador asignado y saldo de sesiones.',
    'FALTANTE', 'Sin configurador de paquetes de entrenamiento personal con control de saldo.',
    'gimnasio', 'Paquetes PT', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Activo', 'En Uso', 'Completado', 'Vencido'],
    [
      { key: 'packTitle', label: 'Nombre del paquete PT', type: 'text', placeholder: 'Pack PT 8 Sesiones 1a1', required: true },
      { key: 'sessionsTotal', label: 'Sesiones totales', type: 'number', required: true },
      { key: 'validityDays', label: 'Vigencia (días)', type: 'number', unit: 'días', required: true },
      { key: 'packPriceARS', label: 'Precio del paquete', type: 'number', unit: 'ARS$', required: true },
    ]
  ),
  cap(
    52, '8.6', 'Definición de planes combinados gimnasio + clases',
    'Reglas de acceso combinado a sala de musculación más cupo mensual de clases grupales en BookingsModule.',
    'PARCIAL', 'GimnasioMembersTab y EnrollmentPlanConfig definen planes fijos sin desglose combinado de cupos de clase.',
    'turnos', 'Planes Combinados', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['Borrador', 'Publicado'],
    [
      { key: 'comboName', label: 'Nombre del plan combinado', type: 'text', placeholder: 'Full Smart Gym + 12 Clases', required: true },
      { key: 'gymAccessScope', label: 'Acceso sala musculación', type: 'select', options: ['Libre todos los días', 'Hasta 3 veces/semana', 'Horario Off-Peak'], required: true },
      { key: 'monthlyClassCredits', label: 'Créditos mensuales de clase', type: 'number', required: true },
      { key: 'monthlyPriceARS', label: 'Valor mensual', type: 'number', unit: 'ARS$', required: true },
    ]
  ),
  cap(
    53, '8.6', 'Paquetes de evaluaciones físicas periódicas no clínicas',
    'Servicio comercial de chequeos periódicos de progreso funcional (movilidad, fuerza, marcas) sin alcance médico/clínico.',
    'PARCIAL', 'Stage4CapabilityWorkbench registra evaluaciones; faltaba empaquetado comercial y frecuencia de seguimiento.',
    'gimnasio', 'Evaluaciones Servicio', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'operational_gym',
    ['Configurado', 'Vigente'],
    [
      { key: 'evalPackageName', label: 'Nombre del paquete no clínico', type: 'text', placeholder: 'Chequeo Funcional Trimestral', required: true },
      { key: 'frequencyDays', label: 'Periodicidad sugerida (días)', type: 'number', unit: 'días', required: true },
      { key: 'nonClinicalScopeConfirmed', label: 'Confirmado: evaluación física/funcional no clínica ni diagnóstica', type: 'checkbox', required: true },
      { key: 'includedInPlanOrPriceARS', label: 'Precio adicional (0 si incluido)', type: 'number', unit: 'ARS$' },
    ]
  ),
  cap(
    54, '8.6', 'Convenios corporativos y paquetes para empresas',
    'Planes B2B con nómina habilitada, porcentaje de bonificación por cantidad de colaboradores y facturación consolidada.',
    'PARCIAL', 'FinanceSuiteModules incluye convenios genéricos; faltaba plan corporativo con cupo y descuento por nómina.',
    'finanzas', 'Convenios Empresas', LEADERSHIP_ROLES,
    'commercial_team', 'strict_executive_finance',
    ['En Propuesta', 'Convenio Activo', 'Por Renovar'],
    [
      { key: 'companyName', label: 'Empresa / Organización', type: 'text', required: true },
      { key: 'cuit', label: 'CUIT empresa', type: 'text', required: true },
      { key: 'headcountQuota', label: 'Cupo de colaboradores', type: 'number', required: true },
      { key: 'corporateDiscountPct', label: 'Descuento corporativo (%)', type: 'number', unit: '%', required: true },
    ]
  ),
  cap(
    55, '8.6', 'Planes por cantidad de visitas o créditos mensuales',
    'Control de membresías por pack de ingresos (ej. 8 o 12 visitas/mes) con consumo por check-in y saldo.',
    'PARCIAL', 'Pase 12 Sesiones figuraba como texto en GimnasioMembersTab; faltaba control real de créditos consumidos y restantes.',
    'gimnasio', 'Planes por Visitas', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'commercial_crm',
    ['Activo', 'Saldo Bajo', 'Agotado'],
    [
      { key: 'memberName', label: 'Socio titular', type: 'text', required: true },
      { key: 'creditsTotal', label: 'Visitas / créditos del ciclo', type: 'number', required: true },
      { key: 'creditsUsed', label: 'Visitas consumidas', type: 'number', required: true },
      { key: 'cycleExpiryISO', label: 'Vencimiento del pack', type: 'date', required: true },
    ]
  ),
  cap(
    56, '8.6', 'Reglas de descuentos por horarios valle (off-peak)',
    'Configuración de tarifas reducidas válidas únicamente fuera de franja pico para redistribuir demanda.',
    'FALTANTE', 'Sin reglas de control horario y descuento off-peak.',
    'turnos', 'Reglas Off-Peak', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['Activa', 'Pausada'],
    [
      { key: 'ruleName', label: 'Nombre regla Off-Peak', type: 'text', placeholder: 'Valle Mañana/Siesta 09:30-16:00', required: true },
      { key: 'allowedStartTime', label: 'Ingreso habilitado desde', type: 'time', required: true },
      { key: 'allowedEndTime', label: 'Ingreso habilitado hasta', type: 'time', required: true },
      { key: 'discountPct', label: 'Descuento sobre cuota full (%)', type: 'number', unit: '%', required: true },
    ]
  ),
  cap(
    57, '8.6', 'Emisión y control de pases diarios de visitante',
    'Registro rápido de pase por el día con DNI, aceptación de normas de seguridad, verificación de tutor si es menor y pago.',
    'FALTANTE', 'No existía emisión tipificada de pases diarios de visitante.',
    'lockers_accesos', 'Pase Diario', GYM_OPS_STAFF_ROLES,
    'gym_operations', 'commercial_crm',
    ['Emitido', 'Ingresó en Molinete', 'Expirado'],
    [
      { key: 'visitorName', label: 'Nombre completo visitante', type: 'text', required: true },
      { key: 'visitorDni', label: 'DNI / Documento', type: 'text', required: true },
      { key: 'dayPassFeeARS', label: 'Tarifa pase diario', type: 'number', unit: 'ARS$', required: true },
      { key: 'rulesAccepted', label: 'Aceptó normas de convivencia y uso seguro', type: 'checkbox', required: true },
    ],
    { requiresMinorConsentCheck: true }
  ),
  cap(
    58, '8.6', 'Reglas de congelamiento (freeze) por plan',
    'Parametrización de días mínimos/máximos de pausa por año, cargo administrativo y fecha automática de reactivación.',
    'PARCIAL', 'GymMemberStatus incluía estado Congelado sin reglas ni límites por plan.',
    'gimnasio', 'Reglas Freeze', LEADERSHIP_ROLES,
    'commercial_team', 'commercial_crm',
    ['Vigente', 'Freeze Aplicado', 'Reactivación Programada'],
    [
      { key: 'planName', label: 'Plan aplicable', type: 'text', required: true },
      { key: 'minFreezeDays', label: 'Mínimo días por pausa', type: 'number', unit: 'días', required: true },
      { key: 'maxFreezeDaysYear', label: 'Máximo días anuales de freeze', type: 'number', unit: 'días', required: true },
      { key: 'freezeAdminFeeARS', label: 'Costo administrativo por período', type: 'number', unit: 'ARS$' },
    ],
    { calculatorKind: 'freeze_rules' }
  ),
  cap(
    59, '8.6', 'Calculadora de cambio de plan con prorrateo diario',
    'Cálculo exacto por días restantes del ciclo vigente al pasar de un plan actual a un nuevo plan (upgrade/downgrade).',
    'FALTANTE', 'Sin calculadora de prorrateo diario para cambios de plan.',
    'finanzas', 'Prorrateo Planes', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Calculado', 'Aplicado en Caja'],
    [
      { key: 'currentPlanFeeARS', label: 'Valor mensual plan actual', type: 'number', unit: 'ARS$', required: true },
      { key: 'newPlanFeeARS', label: 'Valor mensual plan destino', type: 'number', unit: 'ARS$', required: true },
      { key: 'daysRemainingInCycle', label: 'Días restantes del ciclo (sobre 30)', type: 'number', unit: 'días', required: true },
      { key: 'memberName', label: 'Socio solicitante', type: 'text', required: true },
    ],
    { calculatorKind: 'plan_proration' }
  ),
  cap(
    60, '8.6', 'Historial de términos comerciales aceptados por socio',
    'Bitácora inmutable de versiones de reglamento, políticas de freeze y baja aceptadas por el socio (o tutor en menores).',
    'PARCIAL', 'EnrollmentModule tiene checklist documental; faltaba historial versionado de términos comerciales aceptados.',
    'inscripcion_integral', 'Términos Aceptados', GYM_OPS_STAFF_ROLES,
    'member_shared', 'commercial_crm',
    ['Aceptado', 'Vigente', 'Reemplazado por Nueva Versión'],
    [
      { key: 'memberName', label: 'Socio / Titular', type: 'text', required: true },
      { key: 'termsVersion', label: 'Versión de reglamento y términos', type: 'text', placeholder: 'TYC-GYM-2026.2', required: true },
      { key: 'acceptanceDateISO', label: 'Fecha de aceptación', type: 'date', required: true },
      { key: 'acceptanceChannel', label: 'Medio de aceptación', type: 'select', options: ['Firma digital en recepción', 'Portal del Socio autenticado', 'Tutor legal verificado (menor)'], required: true },
    ],
    { lockable: true, requiresMinorConsentCheck: true }
  ),

  // ============================================================================
  // 8.7 GESTIÓN DE SUCURSALES (061-070)
  // ============================================================================
  cap(
    61, '8.7', 'Comparador operativo y comercial entre sucursales',
    'Comparación directa entre sedes: socios activos, tasa de ocupación pico, ticket medio, NPS e ingresos.',
    'PARCIAL', 'SuperadminConsole gestiona instituciones y branches; faltaba comparador operativo entre sucursales del gimnasio.',
    'comparativa', 'Comparador Sedes', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Generado', 'Revisado'],
    [
      { key: 'branchName', label: 'Sucursal comparada', type: 'text', required: true },
      { key: 'activeMembers', label: 'Socios activos', type: 'number', required: true },
      { key: 'occupancyPct', label: 'Ocupación promedio (%)', type: 'number', unit: '%', required: true },
      { key: 'monthlyRevenueARS', label: 'Ingresos mensuales', type: 'number', unit: 'ARS$', required: true },
    ],
    { calculatorKind: 'branch_profitability' }
  ),
  cap(
    62, '8.7', 'Análisis de rentabilidad por espacio funcional',
    'Margen neto y rendimiento por m² de cada zona (Musculación, Salón Clases, Box Funcional, Cantina/PT).',
    'FALTANTE', 'Sin análisis de rentabilidad desagregado por espacio funcional.',
    'finanzas', 'Rentabilidad Espacios', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Calculado', 'Aprobado'],
    [
      { key: 'functionalSpace', label: 'Espacio funcional', type: 'text', placeholder: 'Salón Clases Grupales', required: true },
      { key: 'spaceM2', label: 'Superficie asignada (m²)', type: 'number', unit: 'm²', required: true },
      { key: 'spaceRevenueARS', label: 'Ingresos atribuibles mes', type: 'number', unit: 'ARS$', required: true },
      { key: 'spaceDirectCostARS', label: 'Costos directos (profes + mant.)', type: 'number', unit: 'ARS$', required: true },
    ],
    { calculatorKind: 'branch_profitability' }
  ),
  cap(
    63, '8.7', 'Checklist de apertura e incorporación de nueva sucursal',
    'Plan maestro de hitos técnicos, legales, equipamiento, sistemas QR y dotación previo a inaugurar sucursal.',
    'FALTANTE', 'Superadmin permite crear institución/sede, pero faltaba checklist operativo de apertura de sucursal.',
    'instalaciones', 'Alta Nueva Sucursal', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['En Obra / Setup', 'Pre-Apertura', 'Habilitada'],
    [
      { key: 'newBranchName', label: 'Nombre nueva sucursal', type: 'text', required: true },
      { key: 'targetOpenDateISO', label: 'Fecha objetivo apertura', type: 'date', required: true },
      { key: 'areasCompletedCount', label: 'Áreas completadas (sobre 5)', type: 'number', required: true },
      { key: 'launchLeadName', label: 'Líder de apertura', type: 'text', required: true },
    ]
  ),
  cap(
    64, '8.7', 'Semáforo de preparación operativa (readiness) de sede',
    'Indicador ponderado Verde/Amarillo/Rojo del estado de alistamiento previo a apertura o auditoría mayor.',
    'FALTANTE', 'Sin semáforo de readiness de sucursal.',
    'instalaciones', 'Readiness Sede', LEADERSHIP_ROLES,
    'branch_management_team', 'strict_executive_finance',
    ['Rojo (<70%)', 'Amarillo (70-89%)', 'Verde (>=90% Listo)'],
    [
      { key: 'branchName', label: 'Sede evaluada', type: 'text', required: true },
      { key: 'legalSafetyPct', label: 'Legal, seguros y seguridad (%)', type: 'number', unit: '%', required: true },
      { key: 'techAndMachinesPct', label: 'Equipos, QR y molinetes (%)', type: 'number', unit: '%', required: true },
      { key: 'staffReadyPct', label: 'Dotación capacitada (%)', type: 'number', unit: '%', required: true },
    ]
  ),
  cap(
    65, '8.7', 'Asignación y préstamo de equipamiento entre sucursales',
    'Remito interno de traslado temporal o definitivo de máquinas, mancuernas o kits entre sucursales de la red.',
    'PARCIAL', 'InventarioStockTab gestiona préstamos internos dentro de una sede; faltaba remito inter-sucursal.',
    'instalaciones', 'Transferencia Equipos', LEADERSHIP_ROLES,
    'branch_management_team', 'operational_gym',
    ['Solicitado', 'En Tránsito', 'Recibido en Destino', 'Devuelto'],
    [
      { key: 'equipmentDesc', label: 'Equipamiento / Lote trasladado', type: 'text', required: true },
      { key: 'originBranch', label: 'Sede origen', type: 'text', required: true },
      { key: 'targetBranch', label: 'Sede destino', type: 'text', required: true },
      { key: 'returnDateISO', label: 'Fecha devolución (vacío si definitivo)', type: 'date' },
    ]
  ),
  cap(
    66, '8.7', 'Gestión de cobertura compartida de personal entre sedes',
    'Asignación de profesores, recepción o mantenimiento para cubrir turnos entre distintas sucursales sin solapamientos.',
    'PARCIAL', 'HRModule gestiona guardias de una sede; faltaba coordinación multi-sucursal con viáticos.',
    'recursos_humanos', 'Cobertura Multi-Sede', LEADERSHIP_ROLES,
    'staff_hr_private', 'strict_hr_staff',
    ['Propuesta', 'Confirmada', 'Cubierta'],
    [
      { key: 'staffName', label: 'Colaborador compartido', type: 'text', required: true },
      { key: 'homeBranch', label: 'Sede base', type: 'text', required: true },
      { key: 'coveringBranch', label: 'Sede a cubrir', type: 'text', required: true },
      { key: 'shiftDateTime', label: 'Fecha y franja horaria', type: 'text', placeholder: '2026-12-14 · 17:00-21:00', required: true },
    ]
  ),
  cap(
    67, '8.7', 'Revisión periódica de desempeño del gerente de sucursal',
    'Evaluación mensual/trimestral de cumplimiento de metas, calidad, retención y orden operativo por gerente de sede.',
    'FALTANTE', 'Sin evaluación periódica de gerentes de sucursal.',
    'recursos_humanos', 'Evaluación Gerentes', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_hr_staff',
    ['En Evaluación', 'Feedback Realizado', 'Firmado'],
    [
      { key: 'branchManagerName', label: 'Gerente de sucursal', type: 'text', required: true },
      { key: 'branchName', label: 'Sucursal a cargo', type: 'text', required: true },
      { key: 'kpiCompliancePct', label: 'Cumplimiento de metas sede (%)', type: 'number', unit: '%', required: true },
      { key: 'reviewSummary', label: 'Fortalezas y compromisos próximo período', type: 'textarea', required: true },
    ],
    { lockable: true, requiresLeadershipApproval: true }
  ),
  cap(
    68, '8.7', 'Calendario unificado de mantenimientos mayores por sede',
    'Planificación preventiva de service mayor (cintas, cables, aire acondicionado, calderas) minimizando impacto en horarios pico.',
    'PARCIAL', 'FacilityMaintenanceTicket cubre tickets reactivos; faltaba calendario preventivo de mantenimientos mayores.',
    'instalaciones', 'Mantenimiento Mayor', LEADERSHIP_ROLES,
    'branch_management_team', 'operational_gym',
    ['Programado', 'En Ejecución', 'Certificado OK'],
    [
      { key: 'branchName', label: 'Sucursal', type: 'text', required: true },
      { key: 'systemTarget', label: 'Sistema / Equipamiento', type: 'text', placeholder: 'Service integral 12 cintas + HVAC Sala B', required: true },
      { key: 'scheduledWindow', label: 'Ventana sin impacto pico', type: 'text', placeholder: 'Domingo 14:00-19:00', required: true },
      { key: 'estimatedCostARS', label: 'Presupuesto asignado', type: 'number', unit: 'ARS$', required: true },
    ]
  ),
  cap(
    69, '8.7', 'Tablero de metas de crecimiento por sucursal',
    'Objetivos mensuales desagregados por sede: nuevas altas, retención, facturación de adicionales y ocupación valle.',
    'FALTANTE', 'Sin desglose de metas de crecimiento por sucursal.',
    'analitica_avanzada', 'Metas Sucursales', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Definido', 'En Curso', 'Cerrado'],
    [
      { key: 'branchName', label: 'Sucursal', type: 'text', required: true },
      { key: 'targetNewMembers', label: 'Meta nuevas altas mes', type: 'number', required: true },
      { key: 'actualNewMembers', label: 'Altas logradas', type: 'number', required: true },
      { key: 'targetRetentionPct', label: 'Meta retención (%)', type: 'number', unit: '%', required: true },
    ]
  ),
  cap(
    70, '8.7', 'Resumen semanal ejecutivo de red para el propietario',
    'Consolidado semanal multi-sucursal para el Dueño de Gimnasio con variaciones, alertas operativas y flujo neto.',
    'FALTANTE', 'No existía resumen semanal consolidado multi-sede para propietario.',
    'reportes', 'Resumen Red Semanal', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Compilado', 'Revisado por Propiedad'],
    [
      { key: 'weekLabel', label: 'Semana reportada', type: 'text', placeholder: '2026-S50', required: true },
      { key: 'branchesReportingCount', label: 'Sucursales consolidadas', type: 'number', required: true },
      { key: 'networkNetMembersDelta', label: 'Variación neta de socios en red', type: 'number', required: true },
      { key: 'executiveHighlights', label: 'Alertas y decisiones requeridas', type: 'textarea', required: true },
    ],
    { lockable: true, requiresLeadershipApproval: true }
  ),

  // ============================================================================
  // 8.8 CONTROL DEL EQUIPO DE TRABAJO (071-080)
  // ============================================================================
  cap(
    71, '8.8', 'Distribución operativa de responsabilidades por turno',
    'Asignación explícita por franja de quién abre/cierra, atiende piso de musculación, dicta clases y cubre recepción.',
    'PARCIAL', 'HRModule tiene ShiftGuardRecord; faltaba distribución de responsabilidades operativas por puesto dentro del turno.',
    'recursos_humanos', 'Responsabilidades Turno', GYM_OPS_STAFF_ROLES,
    'branch_management_team', 'strict_hr_staff',
    ['Publicado', 'En Vigencia'],
    [
      { key: 'shiftWindow', label: 'Turno / Banda', type: 'select', options: ['Mañana 06:30-14:00', 'Tarde 14:00-22:30', 'Sábado 08:00-20:00'], required: true },
      { key: 'floorCoachName', label: 'Profesor responsable en piso', type: 'text', required: true },
      { key: 'receptionLeadName', label: 'Responsable de recepción y accesos', type: 'text', required: true },
      { key: 'openingClosingOwner', label: 'Encargado de apertura/cierre', type: 'text', required: true },
    ],
    { supportsBatch: true }
  ),
  cap(
    72, '8.8', 'Evaluación operativa de personal de recepción',
    'Seguimiento de puntualidad, calidad de registro de leads/pagos, resolución de consultas y actitud de servicio.',
    'FALTANTE', 'HRModule no contaba con rúbrica operativa para personal de recepción.',
    'recursos_humanos', 'Eval. Recepción', LEADERSHIP_ROLES,
    'staff_hr_private', 'strict_hr_staff',
    ['Borrador', 'Evaluado', 'Acordado'],
    [
      { key: 'staffName', label: 'Recepcionista evaluado', type: 'text', required: true },
      { key: 'punctualityPct', label: 'Puntualidad y asistencia (%)', type: 'number', unit: '%', required: true },
      { key: 'crmAndCashAccuracyPct', label: 'Exactitud en caja y CRM (%)', type: 'number', unit: '%', required: true },
      { key: 'evaluatorNote', label: 'Plan de desarrollo', type: 'textarea' },
    ]
  ),
  cap(
    73, '8.8', 'Supervisión de profesores e instructores de sala',
    'Evaluación de presencia activa en piso, corrección postural segura, puntualidad de clases y trato con socios.',
    'PARCIAL', 'HRModule gestiona legajos y certificaciones; faltaba rúbrica de supervisión de piso y clases.',
    'recursos_humanos', 'Supervisión Sala', LEADERSHIP_ROLES,
    'staff_hr_private', 'strict_hr_staff',
    ['Observado', 'Feedback Entregado', 'Validado'],
    [
      { key: 'instructorName', label: 'Profesor / Instructor', type: 'text', required: true },
      { key: 'proactivityScore', label: 'Proactividad y acompañamiento en sala (1-10)', type: 'number', required: true },
      { key: 'classPunctualityOk', label: 'Inicio y cierre puntual de clases', type: 'checkbox' },
      { key: 'supervisionNotes', label: 'Observaciones técnicas y de trato', type: 'textarea', required: true },
    ]
  ),
  cap(
    74, '8.8', 'Feedback de socios sobre atención y clases del equipo',
    'Encuesta breve asociada a clase, profesor o atención en recepción para detectar oportunidades de mejora.',
    'PARCIAL', 'Módulo Encuestas existe en Comunidad; faltaba evaluación vinculada a clases/equipo del gimnasio.',
    'encuestas', 'Feedback Clases/Staff', ALL_GYM_READABLE_ROLES,
    'member_shared', 'member_visible',
    ['Recibido', 'Analizado por Coordinación'],
    [
      { key: 'targetClassOrArea', label: 'Clase o sector evaluado', type: 'text', placeholder: 'Funcional 19:00 / Atención Recepción', required: true },
      { key: 'instructorOrStaff', label: 'Profesor / Colaborador (opcional)', type: 'text' },
      { key: 'ratingStars', label: 'Calificación (1 a 5)', type: 'number', required: true },
      { key: 'memberComment', label: 'Comentario constructivo', type: 'textarea' },
    ]
  ),
  cap(
    75, '8.8', 'Plan de incorporación (onboarding) de nuevo colaborador',
    'Checklist de inducción de 14 días: sistema ATHLONIX, protocolos de emergencia/DEA, estándares de sala y reglamento.',
    'FALTANTE', 'No existía plan estructurado de onboarding interno para nuevo staff.',
    'recursos_humanos', 'Onboarding Staff', LEADERSHIP_ROLES,
    'staff_hr_private', 'strict_hr_staff',
    ['Iniciado', 'Día 7 Verificado', 'Apto Operativo'],
    [
      { key: 'newStaffName', label: 'Nuevo colaborador', type: 'text', required: true },
      { key: 'roleTitle', label: 'Puesto asignado', type: 'text', required: true },
      { key: 'safetyAndDeaTrained', label: 'Capacitado en seguridad, emergencias y evacuación', type: 'checkbox', required: true },
      { key: 'mentorName', label: 'Tutor / Encargado guía', type: 'text', required: true },
    ]
  ),
  cap(
    76, '8.8', 'Registro de capacitaciones internas obligatorias',
    'Control de vigencia anual en RCP/DEA, atención al socio, manejo seguro de máquinas y protocolo de menores.',
    'PARCIAL', 'HRModule registra certificaciones generales y Cursos existe; faltaba matriz anual de obligatoriedad interna.',
    'recursos_humanos', 'Capacitaciones', LEADERSHIP_ROLES,
    'staff_hr_private', 'strict_hr_staff',
    ['Pendiente', 'Completada', 'Vencimiento Próximo'],
    [
      { key: 'staffName', label: 'Colaborador', type: 'text', required: true },
      { key: 'courseTopic', label: 'Capacitación obligatoria', type: 'select', options: ['RCP y uso de DEA', 'Atención al cliente y objeciones', 'Seguridad en sala y spotting', 'Protección de menores y privacidad'], required: true },
      { key: 'completedDateISO', label: 'Fecha de aprobación', type: 'date', required: true },
      { key: 'validUntilISO', label: 'Válida hasta', type: 'date', required: true },
    ],
    { supportsBatch: true }
  ),
  cap(
    77, '8.8', 'Matriz de reemplazos rápidos ante ausencias',
    'Listado preaprobado de suplentes calificados por disciplina y turno para cubrir imprevistos sin cancelar clases.',
    'PARCIAL', 'LeaveRequestRecord incluye replacementName manual; faltaba matriz preventiva de reemplazos por franja.',
    'recursos_humanos', 'Matriz Reemplazos', GYM_OPS_STAFF_ROLES,
    'branch_management_team', 'strict_hr_staff',
    ['Vigente', 'Activada en Guardia'],
    [
      { key: 'specialtyOrPost', label: 'Puesto o clase crítica', type: 'text', placeholder: 'Spinning / Apertura Mañana / Recepción Tarde', required: true },
      { key: 'primaryStaff', label: 'Titular habitual', type: 'text', required: true },
      { key: 'backup1Name', label: 'Suplente #1 (disponibilidad confirmada)', type: 'text', required: true },
      { key: 'backup2Name', label: 'Suplente #2 / Red inter-sede', type: 'text' },
    ]
  ),
  cap(
    78, '8.8', 'Acta de reunión semanal de jefes de área',
    'Minuta estructurada con participantes, métricas revisadas, compromisos de mejora y fecha de control.',
    'FALTANTE', 'Sin acta operativa semanal para jefes de sala, recepción, mantenimiento y comercial.',
    'recursos_humanos', 'Reunión Semanal', LEADERSHIP_ROLES,
    'branch_management_team', 'strict_hr_staff',
    ['Borrador', 'Aprobada por Equipo'],
    [
      { key: 'meetingDateISO', label: 'Fecha de reunión', type: 'date', required: true },
      { key: 'attendeesSummary', label: 'Jefes de área presentes', type: 'text', required: true },
      { key: 'agreementsList', label: 'Acuerdos y responsables asignados', type: 'textarea', required: true },
      { key: 'nextReviewDateISO', label: 'Próxima revisión', type: 'date', required: true },
    ],
    { lockable: true }
  ),
  cap(
    79, '8.8', 'Registro de reconocimientos y desempeño destacado',
    'Reconocimiento formal de logros del equipo: mejor atención, récord de retención de turno, asistencia perfecta.',
    'PARCIAL', 'RewardsModule premia socios/atletas; faltaba reconocimiento interno al equipo de trabajo.',
    'recursos_humanos', 'Reconocimientos', LEADERSHIP_ROLES,
    'branch_management_team', 'strict_hr_staff',
    ['Postulado', 'Otorgado'],
    [
      { key: 'recognizedStaff', label: 'Colaborador reconocido', type: 'text', required: true },
      { key: 'recognitionReason', label: 'Motivo destacado', type: 'select', options: ['Excelencia en atención al socio', 'Cero ausencias / puntualidad ejemplar', 'Liderazgo en apertura y orden de sala', 'Acompañamiento destacado en retención'], required: true },
      { key: 'periodLabel', label: 'Período', type: 'text', placeholder: '2026-12', required: true },
      { key: 'incentiveNote', label: 'Mención / Beneficio interno', type: 'text' },
    ]
  ),
  cap(
    80, '8.8', 'Encuesta interna de clima laboral de sucursal',
    'Pulso confidencial del equipo sobre herramientas, carga horaria, comunicación de encargados y bienestar laboral.',
    'PARCIAL', 'Encuestas Radar orientaba a comunidad externa; faltaba pulso confidencial interno por sede.',
    'encuestas', 'Clima Laboral', GYM_OPS_STAFF_ROLES,
    'staff_hr_private', 'strict_hr_staff',
    ['Enviado', 'Consolidado Anónimo'],
    [
      { key: 'workArea', label: 'Área (agregado sin exponer identidad individual)', type: 'select', options: ['Recepción y Ventas', 'Profesores e Instructores', 'Mantenimiento y Limpieza', 'Encargados de Turno'], required: true },
      { key: 'workClimateScore', label: 'Clima de equipo (1-5)', type: 'number', required: true },
      { key: 'toolsAndSupportScore', label: 'Herramientas y soporte de gerencia (1-5)', type: 'number', required: true },
      { key: 'anonymousSuggestion', label: 'Sugerencia de mejora laboral', type: 'textarea' },
    ]
  ),

  // ============================================================================
  // 8.9 RETENCIÓN, PERMANENCIA Y MEMBRESÍAS (081-090)
  // ============================================================================
  cap(
    81, '8.9', 'Regla configurable de detección de inactividad de socios',
    'Parámetro por tipo de plan para marcar alerta temprana cuando un socio supera X días sin check-in.',
    'FALTANTE', 'Sin regla configurable de días máximos sin asistencia en Gimnasio ni Asistencia.',
    'asistencia', 'Regla Inactividad', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'operational_gym',
    ['Activa', 'Alerta Generada'],
    [
      { key: 'ruleName', label: 'Nombre de regla', type: 'text', placeholder: 'Alerta Inactividad 10 días (Planes Full)', required: true },
      { key: 'inactivityDaysThreshold', label: 'Días sin asistir para alerta', type: 'number', unit: 'días', required: true },
      { key: 'applyToPlans', label: 'Planes incluidos', type: 'text', placeholder: 'Full Smart Gym, Pase Libre', required: true },
      { key: 'excludeFrozenMembers', label: 'Excluir socios en período de freeze vigente', type: 'checkbox' },
    ],
    { calculatorKind: 'inactivity_churn' }
  ),
  cap(
    82, '8.9', 'Detector estadístico de caída progresiva de asistencia',
    'Comparación determinística de visitas recientes (últimos 14/30 días) frente a la línea base previa del socio.',
    'FALTANTE', 'No existía detección estadística de caída porcentual de frecuencia por socio.',
    'asistencia', 'Caída Frecuencia', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'operational_gym',
    ['Detectado', 'En Seguimiento', 'Recuperado'],
    [
      { key: 'memberName', label: 'Socio analizado', type: 'text', required: true },
      { key: 'baselineMonthlyVisits', label: 'Promedio mensual previo', type: 'number', required: true },
      { key: 'recentMonthlyVisits', label: 'Visitas últimos 30 días', type: 'number', required: true },
      { key: 'daysSinceLastVisit', label: 'Días desde última visita', type: 'number', required: true },
    ],
    { calculatorKind: 'inactivity_churn' }
  ),
  cap(
    83, '8.9', 'Cola de tareas de contacto preventivo no invasivo',
    'Lista priorizada de mensajes/llamados de acompañamiento cordial sin spam ni datos clínicos.',
    'FALTANTE', 'Sin bandeja de tareas preventivas de retención.',
    'gimnasio', 'Contacto Preventivo', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Pendiente', 'Contacto Cordial Enviado', 'Socio Volvió a Sala', 'Pausa Acordada'],
    [
      { key: 'memberName', label: 'Socio a contactar', type: 'text', required: true },
      { key: 'contactReason', label: 'Motivo de acompañamiento', type: 'select', options: ['Inactividad > umbral', 'Caída de frecuencia >= 40%', 'Hito primeros 30 días', 'Fin próximo de freeze'], required: true },
      { key: 'nonInvasiveChannel', label: 'Canal autorizado', type: 'select', options: ['WhatsApp institucional amigable', 'Charla presencial en recepción', 'Mensaje en Portal del Socio'], required: true },
      { key: 'nonInvasiveRuleOk', label: 'Respeto límite máx. 1 contacto cada 14 días', type: 'checkbox', required: true },
    ]
  ),
  cap(
    84, '8.9', 'Registro tipificado de motivos de pausa o baja',
    'Clasificación estructurada al solicitar baja o freeze largo para retroalimentar retención sin almacenar diagnósticos médicos.',
    'FALTANTE', 'Sin taxonomía formal de bajas y pausas.',
    'gimnasio', 'Motivos Baja/Pausa', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Registrado', 'Alternativa Ofrecida', 'Baja Confirmada'],
    [
      { key: 'memberName', label: 'Socio', type: 'text', required: true },
      { key: 'actionType', label: 'Tipo de movimiento', type: 'select', options: ['Pausa temporal', 'Baja definitiva'], required: true },
      { key: 'churnReason', label: 'Motivo tipificado', type: 'select', options: STAGE8_CHURN_REASONS, required: true },
      { key: 'retentionAlternativeOffered', label: 'Opción ofrecida (downgrade/off-peak/freeze)', type: 'text' },
    ],
    { requiresMinorConsentCheck: true }
  ),
  cap(
    85, '8.9', 'Seguimiento de continuidad tras primeros 30 días',
    'Monitoreo de socios nuevos en sus primeros 30 días (objetivo >= 8 visitas iniciales y asignación de rutina).',
    'FALTANTE', 'Sin cohorte crítica de primeros 30 días para consolidación de hábito.',
    'asistencia', 'Primeros 30 Días', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'operational_gym',
    ['En Mes 1', 'Hábito Consolidado (>=8 visitas)', 'Riesgo Temprano (<4 visitas)'],
    [
      { key: 'memberName', label: 'Socio en primer mes', type: 'text', required: true },
      { key: 'joinDateISO', label: 'Fecha de alta', type: 'date', required: true },
      { key: 'visitsFirst30Days', label: 'Visitas acumuladas en primeros 30 días', type: 'number', required: true },
      { key: 'routineUpdated', label: 'Tiene rutina inicial cargada en sala', type: 'checkbox' },
    ]
  ),
  cap(
    86, '8.9', 'Control de vencimientos próximos y mora temprana',
    'Integración de socios Por Vencer (GimnasioMembersTab) y deuda temprana (FinanzasTreasuryTab) para gestión sin fricción.',
    'PARCIAL', 'GimnasioMembersTab marca Por Vencer/Vencido y Finanzas muestra deudores; faltaba flujo unificado de aviso temprano.',
    'finanzas', 'Vencimientos y Mora', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Por Vencer (<=5 días)', 'Recordatorio Enviado', 'Cobrado / Regularizado'],
    [
      { key: 'memberName', label: 'Socio', type: 'text', required: true },
      { key: 'dueDateISO', label: 'Fecha vencimiento cuota', type: 'date', required: true },
      { key: 'amountARS', label: 'Importe pendiente', type: 'number', unit: 'ARS$', required: true },
      { key: 'reminderMethod', label: 'Canal de aviso amigable', type: 'select', options: ['Link de pago QR', 'Aviso recepción', 'Débito / Transferencia'], required: true },
    ]
  ),
  cap(
    87, '8.9', 'Seguimiento de reincorporación post-congelamiento',
    'Recordatorio 72h antes de finalizar el freeze para confirmar fecha de regreso y ajustar rutina gradual.',
    'FALTANTE', 'Sin flujo de reactivación al terminar período de congelamiento.',
    'gimnasio', 'Post-Congelamiento', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'operational_gym',
    ['Freeze Próximo a Vencer', 'Reincorporado', 'Extendió Pausa'],
    [
      { key: 'memberName', label: 'Socio en freeze', type: 'text', required: true },
      { key: 'freezeEndDateISO', label: 'Fin del congelamiento', type: 'date', required: true },
      { key: 'assignedCoach', label: 'Profesor asignado para retorno', type: 'text', required: true },
      { key: 'returnConfirmed', label: 'Confirmó fecha de regreso', type: 'checkbox' },
    ]
  ),
  cap(
    88, '8.9', 'Índice de riesgo de abandono por socio',
    'Score determinístico 0-100 combinando días sin asistir, caída de frecuencia, primer mes débil y atraso de pago.',
    'FALTANTE', 'No existía cálculo compuesto de riesgo de abandono por socio.',
    'gimnasio', 'Índice Riesgo Baja', GYM_OPS_STAFF_ROLES,
    'commercial_team', 'commercial_crm',
    ['Riesgo Bajo', 'Riesgo Moderado', 'Riesgo Crítico'],
    [
      { key: 'memberName', label: 'Socio', type: 'text', required: true },
      { key: 'daysSinceLastVisit', label: 'Días sin asistir', type: 'number', required: true },
      { key: 'baselineMonthlyVisits', label: 'Visitas habituales/mes', type: 'number', required: true },
      { key: 'recentMonthlyVisits', label: 'Visitas últimos 30 días', type: 'number', required: true },
      { key: 'daysLatePayment', label: 'Días de mora en cuota (0 si al día)', type: 'number' },
    ],
    { calculatorKind: 'inactivity_churn' }
  ),
  cap(
    89, '8.9', 'Análisis de retención por cohorte de ingreso',
    'Matriz mensual de permanencia (Mes 1, Mes 2, Mes 3, Mes 6) según mes de alta para evaluar retención real.',
    'FALTANTE', 'Sin tablero de retención por cohorte de ingreso.',
    'analitica_avanzada', 'Cohortes Retención', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Calculado', 'Comparado'],
    [
      { key: 'cohortMonth', label: 'Mes de cohorte (alta)', type: 'text', placeholder: '2026-09', required: true },
      { key: 'initialMembersCount', label: 'Socios ingresados en cohorte', type: 'number', required: true },
      { key: 'retainedM1', label: 'Activos Mes 1', type: 'number', required: true },
      { key: 'retainedM3', label: 'Activos Mes 3', type: 'number', required: true },
      { key: 'retainedM6', label: 'Activos Mes 6', type: 'number' },
    ],
    { calculatorKind: 'retention_cohort' }
  ),
  cap(
    90, '8.9', 'Plan de fidelización por antigüedad y constancia',
    'Beneficios progresivos por permanencia ininterrumpida (3, 6, 12 meses) y constancia mensual sin sorteos engañosos.',
    'PARCIAL', 'RewardsModule gestiona puntos generales; faltaban niveles por antigüedad y constancia en gimnasio.',
    'gimnasio', 'Fidelización', GYM_OPS_STAFF_ROLES,
    'member_shared', 'member_visible',
    ['Activo', 'Beneficio Desbloqueado', 'Canjeado'],
    [
      { key: 'tierName', label: 'Nivel de constancia', type: 'select', options: ['Bronce (3 meses >= 8 vis/mes)', 'Plata (6 meses continuos)', 'Oro (12 meses continuos)', 'Embajador (+24 meses)'], required: true },
      { key: 'memberBenefit', label: 'Beneficio otorgado', type: 'text', placeholder: '2 pases invitado/mes + prioridad reserva 72h', required: true },
      { key: 'minTenureMonths', label: 'Antigüedad mínima (meses)', type: 'number', unit: 'meses', required: true },
      { key: 'minMonthlyVisits', label: 'Constancia mínima mensual', type: 'number', unit: 'visitas', required: true },
    ]
  ),

  // ============================================================================
  // 8.10 CONTROL GERENCIAL Y DECISIONES (091-100)
  // ============================================================================
  cap(
    91, '8.10', 'Reporte semanal de KPIs clave para el propietario',
    'Tablero semanal ejecutivo: socios activos netos, ocupación pico/valle, caja semanal, cobranza y alertas abiertas.',
    'PARCIAL', 'AnaliticaReportesTab exporta reportes generales; faltaba reporte semanal ejecutivo de gimnasio.',
    'reportes', 'KPIs Semanales', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Emitido', 'Revisado por Dueño'],
    [
      { key: 'weekCode', label: 'Semana', type: 'text', placeholder: '2026-S50', required: true },
      { key: 'activeMembersCount', label: 'Socios activos al cierre', type: 'number', required: true },
      { key: 'weeklyRevenueARS', label: 'Cobranza semanal total', type: 'number', unit: 'ARS$', required: true },
      { key: 'weeklyAttendanceTotal', label: 'Check-ins totales semana', type: 'number', required: true },
    ],
    { lockable: true, requiresLeadershipApproval: true }
  ),
  cap(
    92, '8.10', 'Desglose de ingresos por tipo de servicio y plan',
    'Apertura real de facturación entre membresías base, combinados, packs PT, pases diarios, corporativos y tienda/cantina.',
    'PARCIAL', 'FinanzasTreasuryTab registra ingresos por categoría genérica; faltaba desglose específico por línea de negocio fitness.',
    'finanzas', 'Desglose Ingresos', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Consolidado', 'Validado'],
    [
      { key: 'periodMonth', label: 'Período', type: 'text', placeholder: '2026-12', required: true },
      { key: 'membershipsARS', label: 'Membresías y Combinados', type: 'number', unit: 'ARS$', required: true },
      { key: 'ptPacksARS', label: 'Paquetes Entrenamiento Personal (PT)', type: 'number', unit: 'ARS$', required: true },
      { key: 'dayPassAndAddonsARS', label: 'Pases diarios, Lockers y Pos', type: 'number', unit: 'ARS$', required: true },
    ]
  ),
  cap(
    93, '8.10', 'Comparativa de costos operativos por sucursal y franja',
    'Cálculo del costo operativo por hora abierta (staff + energía + mantenimiento prorrateado) entre sedes y franjas.',
    'FALTANTE', 'Sin comparativa de costo operativo por sucursal y banda horaria.',
    'finanzas', 'Costos por Franja', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Calculado', 'Analizado'],
    [
      { key: 'branchName', label: 'Sucursal', type: 'text', required: true },
      { key: 'bandLabel', label: 'Franja analizada', type: 'select', options: ['Mañana', 'Valle Siesta', 'Pico Tarde-Noche', 'Fines de semana'], required: true },
      { key: 'staffCostBandARS', label: 'Costo horas staff en franja', type: 'number', unit: 'ARS$', required: true },
      { key: 'fixedAllocBandARS', label: 'Prorrateo fijos/energía/mant.', type: 'number', unit: 'ARS$', required: true },
    ]
  ),
  cap(
    94, '8.10', 'Evolución de socios activos por cohorte y estado',
    'Serie mensual discriminando Altas, Renovaciones, Congelados, Bajas y Cartera Activa Neta.',
    'PARCIAL', 'GimnasioMembersTab muestra foto actual por plan; faltaba evolución mensual neta de cartera.',
    'analitica_avanzada', 'Evolución Cartera', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Actualizado', 'Cerrado'],
    [
      { key: 'monthLabel', label: 'Mes', type: 'text', placeholder: '2026-12', required: true },
      { key: 'newJoins', label: 'Altas nuevas', type: 'number', required: true },
      { key: 'reactivatedCount', label: 'Reactivados / Post-freeze', type: 'number', required: true },
      { key: 'churnedCount', label: 'Bajas efectivas', type: 'number', required: true },
      { key: 'endingActive', label: 'Activos al cierre', type: 'number', required: true },
    ]
  ),
  cap(
    95, '8.10', 'Índice comercial de ocupación por hora pico/valle',
    'Cruce entre porcentaje de ocupación física e ingreso promedio generado por plaza ocupada en horas pico vs valle.',
    'FALTANTE', 'Sin índice comercial de rendimiento por hora pico vs valle.',
    'analitica_avanzada', 'Índice Pico/Valle', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Calculado', 'Publicado'],
    [
      { key: 'timeBand', label: 'Banda horaria', type: 'select', options: ['Pico (18:00-21:30)', 'Transición (07-10 y 16-18)', 'Valle (10:00-16:00)'], required: true },
      { key: 'avgOccupancyPct', label: 'Ocupación física promedio (%)', type: 'number', unit: '%', required: true },
      { key: 'revenuePerHourARS', label: 'Ingreso comercial atribuido / hora', type: 'number', unit: 'ARS$', required: true },
      { key: 'pricingActionNote', label: 'Ajuste comercial sugerido', type: 'text' },
    ]
  ),
  cap(
    96, '8.10', 'Bitácora formal de decisiones gerenciales',
    'Registro auditable de decisiones estratégicas (precios, horarios, inversión, personal) con hipótesis y fecha de revisión.',
    'FALTANTE', 'Sin bitácora formal de decisiones gerenciales del propietario.',
    'suite_institucional', 'Decisiones Gerencia', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Registrada', 'En Implementación', 'Evaluada'],
    [
      { key: 'decisionTitle', label: 'Decisión tomada', type: 'text', placeholder: 'Lanzar plan Off-Peak 09-16h con 25% OFF', required: true },
      { key: 'rationaleSummary', label: 'Fundamento basado en datos del local', type: 'textarea', required: true },
      { key: 'expectedImpact', label: 'Impacto esperado cuantificado', type: 'text', required: true },
      { key: 'reviewDateISO', label: 'Fecha de revisión de resultados', type: 'date', required: true },
    ],
    { lockable: true, requiresLeadershipApproval: true }
  ),
  cap(
    97, '8.10', 'Presupuesto operativo por área del gimnasio',
    'Control mensual de presupuesto asignado vs ejecutado por área específica del gimnasio (Sala, Mantenimiento, Limpieza, Marketing, Servicios).',
    'PARCIAL', 'FinanzasStoreState.budgets existe para deportes/eventos; se extiende para áreas operativas de gimnasio.',
    'presupuesto_actividades', 'Presupuesto Gym', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Aprobado', 'En Ejecución', 'Desvío Detectado'],
    [
      { key: 'gymBudgetArea', label: 'Área del gimnasio', type: 'select', options: STAGE8_GYM_BUDGET_AREAS, required: true },
      { key: 'budgetAssignedARS', label: 'Presupuesto asignado', type: 'number', unit: 'ARS$', required: true },
      { key: 'actualSpentARS', label: 'Gasto ejecutado real', type: 'number', unit: 'ARS$', required: true },
      { key: 'periodLabel', label: 'Período', type: 'text', placeholder: '2026-12', required: true },
    ],
    { calculatorKind: 'executive_deviation' }
  ),
  cap(
    98, '8.10', 'Seguimiento de metas trimestrales de negocio',
    'Control Q1-Q4 de objetivos clave del negocio fitness: socios netos, facturación, margen operativo y retención.',
    'FALTANTE', 'Sin tablero trimestral específico de metas de gimnasio.',
    'analitica_avanzada', 'Metas Trimestrales', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['En Curso', 'Cumplida', 'Con Desvío'],
    [
      { key: 'quarterCode', label: 'Trimestre', type: 'select', options: ['2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4'], required: true },
      { key: 'targetRevenueARS', label: 'Meta facturación trimestral', type: 'number', unit: 'ARS$', required: true },
      { key: 'actualRevenueARS', label: 'Facturación acumulada real', type: 'number', unit: 'ARS$', required: true },
      { key: 'targetMarginPct', label: 'Meta margen operativo (%)', type: 'number', unit: '%', required: true },
    ],
    { calculatorKind: 'executive_deviation' }
  ),
  cap(
    99, '8.10', 'Resumen ejecutivo de desvíos presupuestarios y operativos',
    'Cálculo automático de desvíos porcentuales y monetarios entre presupuesto/meta y ejecución real con plan correctivo.',
    'FALTANTE', 'Sin resumen ejecutivo automático de desvíos.',
    'reportes', 'Resumen Desvíos', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Emitido', 'Con Plan Correctivo', 'Aprobado'],
    [
      { key: 'scopeLabel', label: 'Rubro / Meta evaluada', type: 'text', required: true },
      { key: 'plannedValue', label: 'Valor presupuestado / meta', type: 'number', required: true },
      { key: 'actualValue', label: 'Valor real ejecutado', type: 'number', required: true },
      { key: 'correctivePlan', label: 'Acción correctiva ejecutiva', type: 'textarea', required: true },
    ],
    { calculatorKind: 'executive_deviation' }
  ),
  cap(
    100, '8.10', 'Cierre gerencial mensual bloqueable con historial aditivo',
    'Acta e informe final mensual del gimnasio: una vez cerrado y bloqueado queda inmutable, admitiendo solo enmiendas aditivas y exportación minimizada.',
    'FALTANTE', 'Sin cierre gerencial mensual bloqueable con trazabilidad e historial aditivo.',
    'reportes', 'Cierre Gerencial', LEADERSHIP_ROLES,
    'owner_executive_private', 'strict_executive_finance',
    ['Borrador de Cierre', 'Auditado', 'Cerrado y Bloqueado'],
    [
      { key: 'closingPeriod', label: 'Período mensual cerrado', type: 'text', placeholder: '2026-12', required: true },
      { key: 'totalNetRevenueARS', label: 'Ingresos netos del período', type: 'number', unit: 'ARS$', required: true },
      { key: 'totalOperatingCostARS', label: 'Costos operativos totales', type: 'number', unit: 'ARS$', required: true },
      { key: 'executiveSignoffNotes', label: 'Conclusión gerencial del período', type: 'textarea', required: true },
    ],
    { lockable: true, requiresLeadershipApproval: true, calculatorKind: 'executive_deviation' }
  ),
];

export const ATHLONIX_STAGE8_CAPABILITY_MAP: Record<string, Ax08CapabilityProfile> =
  Object.fromEntries(ATHLONIX_STAGE8_CAPABILITIES.map((c) => [c.code, c]));

export function getStage8Capability(code: string): Ax08CapabilityProfile | undefined {
  return ATHLONIX_STAGE8_CAPABILITY_MAP[code];
}

export function getStage8AuditSummary(): {
  total: number;
  existente: number;
  parcial: number;
  faltante: number;
  byCategory: Record<Ax08CategoryId, { total: number; existente: number; parcial: number; faltante: number }>;
} {
  const byCategory = {} as Record<
    Ax08CategoryId,
    { total: number; existente: number; parcial: number; faltante: number }
  >;
  for (const cat of ATHLONIX_STAGE8_CATEGORIES) {
    byCategory[cat.id] = { total: 0, existente: 0, parcial: 0, faltante: 0 };
  }
  let existente = 0;
  let parcial = 0;
  let faltante = 0;
  for (const capItem of ATHLONIX_STAGE8_CAPABILITIES) {
    const bucket = byCategory[capItem.categoryId];
    bucket.total += 1;
    if (capItem.auditBaseline === 'EXISTENTE') {
      existente += 1;
      bucket.existente += 1;
    } else if (capItem.auditBaseline === 'PARCIAL') {
      parcial += 1;
      bucket.parcial += 1;
    } else {
      faltante += 1;
      bucket.faltante += 1;
    }
  }
  return {
    total: ATHLONIX_STAGE8_CAPABILITIES.length,
    existente,
    parcial,
    faltante,
    byCategory,
  };
}
