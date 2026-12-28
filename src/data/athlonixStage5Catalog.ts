import type { AuditClassification } from './athlonixOrgCatalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export type Ax05CategoryId =
  | '5.1'
  | '5.2'
  | '5.3'
  | '5.4'
  | '5.5'
  | '5.6'
  | '5.7'
  | '5.8'
  | '5.9'
  | '5.10';

export type Ax05PrivacyTier =
  | 'clinical_restricted'
  | 'interdisciplinary_functional'
  | 'patient_shared'
  | 'family_authorized'
  | 'service_operations';

export type Ax05ClinicalProtectionLevel =
  | 'strict_health_only'
  | 'treating_clinician_scoped'
  | 'non_clinical_functional_only'
  | 'administrative_service';

export type Ax05CalculatorKind =
  | 'none'
  | 'pain_scale_delta'
  | 'rom_deficit'
  | 'mmt_strength_symmetry'
  | 'balance_score'
  | 'hop_lsi_protocol'
  | 'functional_scale_pct'
  | 'control_comparison'
  | 'weekly_symptom_delta'
  | 'rtw_readiness_matrix'
  | 'sessions_utilization'
  | 'service_interval_days'
  | 'service_continuity_rate'
  | 'retention_deadline';

export interface Ax05FieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select' | 'date' | 'boolean';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  unit?: string;
  defaultValue?: string | number | boolean;
  clinicalProtected?: boolean;
}

export interface Ax05CategoryMeta {
  id: Ax05CategoryId;
  name: string;
  description: string;
  primaryHostModuleId: string;
  accentColor: string;
}

export interface Ax05CapabilityProfile {
  id: string;
  number: number;
  code: string;
  categoryId: Ax05CategoryId;
  categoryName: string;
  title: string;
  description: string;
  hostModuleId: string;
  hostTab: string;
  auditBaseline: AuditClassification;
  auditEvidence: string;
  allowedRoles: SportProRole[];
  privacyTier: Ax05PrivacyTier;
  clinicalProtectionLevel: Ax05ClinicalProtectionLevel;
  requiresMinorConsentCheck: boolean;
  requiresHealthAuthor: boolean;
  supportsLocking: boolean;
  supportsMinimizedExport: boolean;
  supportsBatch: boolean;
  calculatorKind: Ax05CalculatorKind;
  workflowStates: string[];
  fields: Ax05FieldDef[];
}

const LEADERSHIP_ROLES: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const HEALTH_ROLES: SportProRole[] = ['Fisioterapeuta', 'Nutricionista'];
const COACH_PF_ROLES: SportProRole[] = ['Preparador Físico', 'Director Técnico (DT)', 'Entrenador', 'Profesor'];
const HEALTH_AND_LEAD: SportProRole[] = [...LEADERSHIP_ROLES, ...HEALTH_ROLES];
const INTERDISCIPLINARY_ROLES: SportProRole[] = [...HEALTH_AND_LEAD, ...COACH_PF_ROLES];
const PATIENT_VISIBLE_ROLES: SportProRole[] = [...INTERDISCIPLINARY_ROLES, 'Atleta/Deportista', 'Alumno'];
const FAMILY_VISIBLE_ROLES: SportProRole[] = [...PATIENT_VISIBLE_ROLES, 'Usuario general'];

export const ATHLONIX_STAGE5_CATEGORIES: Ax05CategoryMeta[] = [
  {
    id: '5.1',
    name: 'Ingreso y evaluación kinésica',
    description: 'Motivo de consulta, mecanismo de lesión referido, mapa corporal, historial funcional, dolor, AVD, derivación y consentimiento físico.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#2E8B6D',
  },
  {
    id: '5.2',
    name: 'Medición funcional',
    description: 'Goniometría ROM, fuerza manual (MMT), equilibrio estático/dinámico, control motor de tronco, sentadilla, salto, marcha y escalas validadas.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#3B7DDD',
  },
  {
    id: '5.3',
    name: 'Plan terapéutico',
    description: 'Objetivos por fase, agenda terapéutica, biblioteca validada, domiciliarios, dosificación, tolerancia, equipamiento y progresión funcional.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#2B8499',
  },
  {
    id: '5.4',
    name: 'Seguimiento de síntomas y respuesta',
    description: 'Diario entre sesiones, carga terapéutica, rigidez matinal, inflamación observada, comparador semanal, eventos adversos y sueño.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#C68A32',
  },
  {
    id: '5.5',
    name: 'Rehabilitación por región corporal',
    description: '10 rutas operativas por segmento: tobillo, rodilla, cadera, lumbar, dorsal/cervical, hombro, codo/muñeca, muscular, tendinosa y postoperatoria.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#735EC2',
  },
  {
    id: '5.6',
    name: 'Retorno a actividad y deporte',
    description: 'Matriz de criterios de retorno, carrera gradual, COD, saltos pre-retorno, gestos deportivos, restricciones, reintegro y acta profesional.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#2E8B6D',
  },
  {
    id: '5.7',
    name: 'Atención y continuidad del paciente',
    description: 'Agenda por recurso, lista de espera kinésica, recordatorios, inasistencias, continuidad entre profesionales, sesiones por plan y alta.',
    primaryHostModuleId: 'turnos',
    accentColor: '#B54B74',
  },
  {
    id: '5.8',
    name: 'Documentación clínica protegida',
    description: 'Plantillas privadas, versionado, informes externos, registro de acceso, exportación minimizada, bloqueo post-cierre y trazabilidad de correcciones.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#B63A4E',
  },
  {
    id: '5.9',
    name: 'Coordinación interdisciplinaria',
    description: 'Derivación médica, consulta PF, informe funcional a DT, nutrición, psicología, reunión de salud, restricciones y cierre de episodio.',
    primaryHostModuleId: 'kinesiologia_rtp',
    accentColor: '#3B7DDD',
  },
  {
    id: '5.10',
    name: 'Calidad y gestión del servicio',
    description: 'Ocupación de boxes, camillas/equipos, mantenimiento terapéutico, intervalo inicial, continuidad, cancelaciones, consentimientos y reporte mensual.',
    primaryHostModuleId: 'instalaciones',
    accentColor: '#2B8499',
  },
];

// ============================================================================
// DETERMINISTIC KNOWLEDGE BASES (ZERO PAID AI)
// ============================================================================
export interface Stage5BodyRegionZone {
  id: string;
  label: string;
  sideRequired: boolean;
  cx: number;
  cy: number;
  linkedRouteCode: string;
}

export const STAGE5_BODY_MAP_ZONES: Stage5BodyRegionZone[] = [
  { id: 'cervical_dorsal', label: 'Columna Cervical / Dorsal', sideRequired: false, cx: 100, cy: 48, linkedRouteCode: 'AX-05-045' },
  { id: 'hombro_izq', label: 'Hombro Izquierdo', sideRequired: true, cx: 66, cy: 66, linkedRouteCode: 'AX-05-046' },
  { id: 'hombro_der', label: 'Hombro Derecho', sideRequired: true, cx: 134, cy: 66, linkedRouteCode: 'AX-05-046' },
  { id: 'lumbar', label: 'Columna Lumbar / Core', sideRequired: false, cx: 100, cy: 112, linkedRouteCode: 'AX-05-044' },
  { id: 'codo_muneca_izq', label: 'Codo / Muñeca Izq.', sideRequired: true, cx: 50, cy: 118, linkedRouteCode: 'AX-05-047' },
  { id: 'codo_muneca_der', label: 'Codo / Muñeca Der.', sideRequired: true, cx: 150, cy: 118, linkedRouteCode: 'AX-05-047' },
  { id: 'cadera_izq', label: 'Cadera / Aductor Izq.', sideRequired: true, cx: 80, cy: 138, linkedRouteCode: 'AX-05-043' },
  { id: 'cadera_der', label: 'Cadera / Aductor Der.', sideRequired: true, cx: 120, cy: 138, linkedRouteCode: 'AX-05-043' },
  { id: 'muslo_muscular', label: 'Muslo (Cuádriceps / Isquio)', sideRequired: true, cx: 82, cy: 175, linkedRouteCode: 'AX-05-048' },
  { id: 'rodilla_izq', label: 'Rodilla Izquierda', sideRequired: true, cx: 82, cy: 210, linkedRouteCode: 'AX-05-042' },
  { id: 'rodilla_der', label: 'Rodilla Derecha', sideRequired: true, cx: 118, cy: 210, linkedRouteCode: 'AX-05-042' },
  { id: 'tendon_aquiles_rot', label: 'Complejo Tendinoso (Rotuliano / Aquiles)', sideRequired: true, cx: 118, cy: 245, linkedRouteCode: 'AX-05-049' },
  { id: 'tobillo_izq', label: 'Tobillo / Pie Izq.', sideRequired: true, cx: 82, cy: 274, linkedRouteCode: 'AX-05-041' },
  { id: 'tobillo_der', label: 'Tobillo / Pie Der.', sideRequired: true, cx: 118, cy: 274, linkedRouteCode: 'AX-05-041' },
];

export interface Stage5RegionRoutePreset {
  ax05Code: string;
  regionName: string;
  phase1Focus: string;
  phase2Focus: string;
  phase3Focus: string;
  phase4Focus: string;
  dischargeBenchmarks: string;
  redFlagsAlert: string;
}

export const STAGE5_REGION_ROUTES: Stage5RegionRoutePreset[] = [
  {
    ax05Code: 'AX-05-041',
    regionName: 'Tobillo',
    phase1Focus: 'Control edema/inflamación, carga protegida y movilidad sagital sin pinzamiento.',
    phase2Focus: 'Dorsiflexión Knee-to-Wall (>=10 cm o simetría <=1.5 cm), inversión/eversión con banda.',
    phase3Focus: 'Balance unipodal ojos cerrados, elevación de talón excéntrica y aterrizajes bi/unipodales.',
    phase4Focus: 'Saltos laterales, COD controlado 45°–90° y carrera multidireccional sin inestabilidad.',
    dischargeBenchmarks: 'LSI >= 90% en Side Hop / Single Hop, Knee-to-Wall simétrico y EVA <= 1/10.',
    redFlagsAlert: 'Bloquear progresión si aparece derrame articular recurrente o sensación de fallo.',
  },
  {
    ax05Code: 'AX-05-042',
    regionName: 'Rodilla',
    phase1Focus: 'Extensión completa 0°, activación cuadricipital (isométricos), control inflamación.',
    phase2Focus: 'Flexión simétrica, prensa unilateral controlada, isometría español / RDL.',
    phase3Focus: 'Sentadilla unipodal, desaceleración controlada y pliometría de bajo impacto.',
    phase4Focus: 'Sprints lineales, cortes angulares, saltos con aterrizaje y gestos deportivos.',
    dischargeBenchmarks: 'LSI fuerza cuádriceps/isquios >= 90%, Hop Test >= 90% y sin derrame post-carga.',
    redFlagsAlert: 'Derivar a médico tratante ante bloqueo mecánico, inestabilidad o derrame agudo.',
  },
  {
    ax05Code: 'AX-05-043',
    regionName: 'Cadera',
    phase1Focus: 'Modulación carga en flexión/rotación, activación glúteo medio y control pélvico.',
    phase2Focus: 'Fuerza aductora Copenhagen asistida, puentes unilaterales y movilidad capsular.',
    phase3Focus: 'Bisagra de cadera con carga, empujes laterales y absorción de impacto frontal.',
    phase4Focus: 'Aceleración, pateo/desplazamiento lateral y frenado excéntrico de alta velocidad.',
    dischargeBenchmarks: 'Aducción isométrica simétrica (>= 90%), Squeeze Test indoloro y rango rotacional simétrico.',
    redFlagsAlert: 'Suspender compresión profunda si persiste dolor inguinal punzante > 3/10.',
  },
  {
    ax05Code: 'AX-05-044',
    regionName: 'Columna Lumbar',
    phase1Focus: 'Posiciones de confort, respiración diafragmática y caminata fraccionada tolerada.',
    phase2Focus: 'Estabilidad anti-rotación/anti-extensión (McGill Big 3) y disociación lumbo-pélvica.',
    phase3Focus: 'Patrón bisagra con barra/kettlebell liviana, transporte asimétrico y rotación controlada.',
    phase4Focus: 'Cargas axiales progresivas, saltos con rigidez de tronco y gestos competitivos.',
    dischargeBenchmarks: 'Control motor de tronco estable sin dolor nocturno ni irradiación periférica.',
    redFlagsAlert: 'Derivación médica inmediata ante parestesias progresivas, pérdida de fuerza distal o banderas rojas.',
  },
  {
    ax05Code: 'AX-05-045',
    regionName: 'Columna Dorsal y Cervical',
    phase1Focus: 'Descarga tensional, movilidad torácica en extensión/rotación y control postural.',
    phase2Focus: 'Activación flexores cervicales profundos y estabilizadores escapulares bajos.',
    phase3Focus: 'Integración escapulotorácica con carga moderada y rotaciones balísticas suaves.',
    phase4Focus: 'Exposición a impactos/contactos o gestos aéreos con control cervical activo.',
    dischargeBenchmarks: 'ROM cervical/torácico completo indoloro y resistencia flexora profunda simétrica.',
    redFlagsAlert: 'Detener y derivar ante mareos, cefalea intensa, hormigueo en MS o trauma reciente.',
  },
  {
    ax05Code: 'AX-05-046',
    regionName: 'Hombro',
    phase1Focus: 'Elevación asistida en plano escapular e isométricos rotadores externos/internos.',
    phase2Focus: 'Ritmo escapulohumeral, remo/empuje en rango protegido y control serrato/trapecio inferior.',
    phase3Focus: 'Cargas por encima de la cabeza (overhead) progresivas y cadena cinética cerrada.',
    phase4Focus: 'Lanzamientos/saques/bloqueos con progresión de velocidad y volumen controlado.',
    dischargeBenchmarks: 'Ratio RE/RI >= 0.65, ROM elevación/rotación simétrico y CKCUEST dentro de norma.',
    redFlagsAlert: 'Reevaluar si aparece dolor nocturno persistente o aprehensión en abducción-rotación externa.',
  },
  {
    ax05Code: 'AX-05-047',
    regionName: 'Codo y Muñeca',
    phase1Focus: 'Movilidad activa sin carga y control de agarre submáximo indoloro.',
    phase2Focus: 'Excéntricos de extensores/flexores de antebrazo y pronosupinación controlada.',
    phase3Focus: 'Carga axial en apoyo (cuadrupedia/plancha) y fuerza de prensión bilateral.',
    phase4Focus: 'Golpes, lanzamientos, recepciones o carga reactiva de muñeca según disciplina.',
    dischargeBenchmarks: 'Prensión manual >= 90% contralateral y apoyo en extensión sin molestia.',
    redFlagsAlert: 'Vigilar síntomas neurales (cubital/mediano) o dolor puntual óseo.',
  },
  {
    ax05Code: 'AX-05-048',
    regionName: 'Lesiones Musculares',
    phase1Focus: 'Carga temprana indolora, isométricos en ángulo largo y movilidad activa suave.',
    phase2Focus: 'Fuerza concéntrica/excéntrica progresiva (ej. Nordic/Copenhagen adaptado) sin dolor.',
    phase3Focus: 'Velocidad de contracción creciente, carrera progresiva hasta 75–85% Vmax.',
    phase4Focus: 'Exposición a sprints >= 95% Vmax, desaceleraciones y volumen específico de partido.',
    dischargeBenchmarks: 'Palpación y estiramiento máximo indoloros, fuerza excéntrica >= 90% y sprint 95%+ tolerado.',
    redFlagsAlert: 'Retroceder fase si aparece tirón puntual o rigidez progresiva durante la carrera.',
  },
  {
    ax05Code: 'AX-05-049',
    regionName: 'Sobrecargas Tendinosas',
    phase1Focus: 'Gestión de carga mecánica (reducción picos almacenamiento) + isométricos analgésicos.',
    phase2Focus: 'Fuerza lenta pesada (HSR 3-4 seg exc/conc) monitorizando dolor <= 3/10 a 24h.',
    phase3Focus: 'Almacenamiento y liberación de energía (saltos submáximos y reactividad lineal).',
    phase4Focus: 'Pliometría de alta demanda y sesiones consecutivas con respuesta estable a 24 horas.',
    dischargeBenchmarks: 'Rigidez matinal estable/en descenso a las 24h post-carga y fuerza >= 90%.',
    redFlagsAlert: 'Ajustar volumen si el dolor matinal siguiente sube >= 2 puntos respecto al basal.',
  },
  {
    ax05Code: 'AX-05-050',
    regionName: 'Recuperación Postoperatoria Configurable',
    phase1Focus: 'Protección tisular según protocolo quirúrgico del cirujano, control edema y activación.',
    phase2Focus: 'Recuperación progresiva de ROM permitido y carga parcial/total autorizada.',
    phase3Focus: 'Fuerza analítica e integrada controlada respetando tiempos biológicos del injerto/reparación.',
    phase4Focus: 'Readaptación funcional, carrera en línea, COD y criterios objetivos interdisciplinarios.',
    dischargeBenchmarks: 'Aprobación explícita de cirujano/médico tratante + batería funcional completa >= 90%.',
    redFlagsAlert: 'Nunca acelerar plazos biológicos sin visto bueno escrito del equipo quirúrgico.',
  },
];

export interface Stage5TherapeuticExercise {
  id: string;
  title: string;
  region: string;
  goal: string;
  defaultDose: string;
  equipment: string;
  equipmentAlternative: string;
  contraindicationHint: string;
}

export const STAGE5_VALIDATED_EXERCISES: Stage5TherapeuticExercise[] = [
  {
    id: 'kex_01',
    title: 'Isometría de Cuádriceps en Prensa/Wall Sit (45°-60°)',
    region: 'Rodilla / Tendón Rotuliano',
    goal: 'Modulación del dolor y activación cuadricipital controlada',
    defaultDose: '5 x 45s · Pausa 90s · RPE 6',
    equipment: 'Pared / Prensa',
    equipmentAlternative: 'Sentadilla española con banda o cincha',
    contraindicationHint: 'Evitar si genera dolor articular agudo > 3/10.',
  },
  {
    id: 'kex_02',
    title: 'Elevación de Talón Excéntrica (Rodilla Extendida + Flexionada)',
    region: 'Tobillo / Tendón Aquiles',
    goal: 'Capacidad de carga en complejo gastrocnemio-sóleo',
    defaultDose: '3 x 12 (3s bajada) · Pausa 90s',
    equipment: 'Escalón / Step + Mancuerna',
    equipmentAlternative: 'Escalón sin carga externa o barra guiada',
    contraindicationHint: 'Limitar dorsiflexión excesiva en tendinopatía insercional aguda.',
  },
  {
    id: 'kex_03',
    title: 'Puente Unipodal con Deslizamiento Controlado (Slider)',
    region: 'Isquiotibiales / Cadera',
    goal: 'Control excéntrico y estabilidad lumbo-pélvica',
    defaultDose: '3 x 8/lado · Pausa 75s',
    equipment: 'Slider / Colchoneta',
    equipmentAlternative: 'Media deslizante sobre piso liso o Fitball',
    contraindicationHint: 'Mantener pelvis neutra; detener ante calambre o tirón focal.',
  },
  {
    id: 'kex_04',
    title: 'McGill Big 3 (Curl-Up + Plancha Lateral + Bird-Dog)',
    region: 'Columna Lumbar / Tronco',
    goal: 'Resistencia de estabilidad central sin cizallamiento lumbar',
    defaultDose: '3 rondas (6-4-2 reps x 8s hold) · Pausa 45s',
    equipment: 'Colchoneta',
    equipmentAlternative: 'Colchoneta con apoyo elevado de rodillas',
    contraindicationHint: 'Evitar hiperextensión lumbar en Bird-Dog.',
  },
  {
    id: 'kex_05',
    title: 'Rotación Externa Escapular en 90/0 con Banda Elástica',
    region: 'Hombro',
    goal: 'Fortalecimiento del manguito rotador y control escapular',
    defaultDose: '3 x 15/lado · Tempo 2-1-2 · Pausa 60s',
    equipment: 'Banda elástica ligera/media',
    equipmentAlternative: 'Mancuerna 1-2 kg en decúbito lateral',
    contraindicationHint: 'Evitar compensación con elevación del trapecio superior.',
  },
  {
    id: 'kex_06',
    title: 'Aducción Isométrica Copenhagen Asistida (Palanca Corta)',
    region: 'Cadera / Aductores',
    goal: 'Tolerancia a carga medial de cadera y sínfisis',
    defaultDose: '3 x 20-30s/lado · Pausa 60s',
    equipment: 'Banco / Cajón',
    equipmentAlternative: 'Presión isométrica de balón entre rodillas en supino',
    contraindicationHint: 'Progresar a palanca larga solo con dolor <= 2/10.',
  },
  {
    id: 'kex_07',
    title: 'Estabilidad Unipodal Dinámica en Y-Balance / Reloj',
    region: 'Tobillo / Rodilla',
    goal: 'Propiocepción y control neuromuscular en cadena cerrada',
    defaultDose: '3 x 6 alcances/dirección · Pausa 45s',
    equipment: 'Conos / Cinta en piso',
    equipmentAlternative: 'Marcadores visuales en el suelo sin equipamiento',
    contraindicationHint: 'Vigilar valgo dinámico de rodilla en la pierna de apoyo.',
  },
  {
    id: 'kex_08',
    title: 'Excéntrico de Extensores de Muñeca con Mancuerna (Tyler Twist)',
    region: 'Codo / Muñeca',
    goal: 'Remodelación mecánica de epicondilar lateral/medial',
    defaultDose: '3 x 15 · 3s excéntrico · Pausa 60s',
    equipment: 'Mancuerna 1-3 kg / FlexBar',
    equipmentAlternative: 'Botella de agua con peso regulable',
    contraindicationHint: 'Mantener antebrazo apoyado; sin parestesias.',
  },
];

export const STAGE5_FUNCTIONAL_SCALES = [
  { id: 'LEFS', name: 'LEFS (Extremidad Inferior)', maxScore: 80, higherIsBetter: true },
  { id: 'KOOS_SHORT', name: 'KOOS-PS (Rodilla Funcional)', maxScore: 100, higherIsBetter: true },
  { id: 'FAAM', name: 'FAAM (Tobillo y Pie)', maxScore: 84, higherIsBetter: true },
  { id: 'QUICKDASH', name: 'QuickDASH (Miembro Superior % discapacidad)', maxScore: 100, higherIsBetter: false },
  { id: 'OSWESTRY', name: 'Oswestry ODI (Columna Lumbar %)', maxScore: 100, higherIsBetter: false },
  { id: 'VISA_P_A', name: 'VISA-P / VISA-A (Tendón)', maxScore: 100, higherIsBetter: true },
];

export const STAGE5_CONSENT_TEMPLATES = [
  {
    code: 'CONS-EVAL-FIS',
    procedure: 'Evaluación Física Kinésica Inicial y Pruebas Funcionales',
    keyPoints: 'Alcance no invasivo de inspección, palpación, ROM, fuerza manual y pruebas de salto/equilibrio.',
    requiresMinorGuardian: true,
  },
  {
    code: 'CONS-READAPT-CAMPO',
    procedure: 'Pruebas de Retorno Deportivo (Carrera, COD y Saltos)',
    keyPoints: 'Exposición progresiva bajo protocolo; autorización de compartir restricciones operativas con PF/DT.',
    requiresMinorGuardian: true,
  },
  {
    code: 'CONS-TERAPIA-MANUAL',
    procedure: 'Intervención Kinésica en Box y Agentes Físicos',
    keyPoints: 'Consentimiento informado de técnicas manuales, agentes físicos y comunicación de eventos adversos.',
    requiresMinorGuardian: true,
  },
];

interface RawAx05Seed {
  number: number;
  code: string;
  categoryId: Ax05CategoryId;
  title: string;
  description: string;
  hostModuleId: string;
  hostTab: string;
  auditBaseline: AuditClassification;
  auditEvidence: string;
  allowedRoles: SportProRole[];
  privacyTier: Ax05PrivacyTier;
  clinicalProtectionLevel: Ax05ClinicalProtectionLevel;
  requiresMinorConsentCheck?: boolean;
  requiresHealthAuthor?: boolean;
  supportsLocking?: boolean;
  supportsMinimizedExport?: boolean;
  supportsBatch?: boolean;
  calculatorKind?: Ax05CalculatorKind;
  workflowStates: string[];
  fields: Ax05FieldDef[];
}

const F_TEXT = (key: string, label: string, placeholder = '', required = false, clinicalProtected = false): Ax05FieldDef => ({
  key,
  label,
  type: 'text',
  placeholder,
  required,
  clinicalProtected,
});

const F_AREA = (key: string, label: string, placeholder = '', required = false, clinicalProtected = false): Ax05FieldDef => ({
  key,
  label,
  type: 'textarea',
  placeholder,
  required,
  clinicalProtected,
});

const F_NUM = (key: string, label: string, unit = '', defaultValue = 0, required = false): Ax05FieldDef => ({
  key,
  label,
  type: 'number',
  unit,
  defaultValue,
  required,
});

const F_SEL = (key: string, label: string, options: string[], defaultValue?: string): Ax05FieldDef => ({
  key,
  label,
  type: 'select',
  options,
  defaultValue: defaultValue ?? options[0],
});

const F_DATE = (key: string, label: string, required = false): Ax05FieldDef => ({
  key,
  label,
  type: 'date',
  required,
});

const F_BOOL = (key: string, label: string, defaultValue = false): Ax05FieldDef => ({
  key,
  label,
  type: 'boolean',
  defaultValue,
});

const RAW_AX05_SEEDS: RawAx05Seed[] = [
  // =========================================================================
  // 5.1 INGRESO Y EVALUACIÓN KINÉSICA (001-010)
  // =========================================================================
  {
    number: 1, code: 'AX-05-001', categoryId: '5.1',
    title: 'Ficha de motivo de consulta kinésica',
    description: 'Registro estructurado del motivo de consulta, inicio, evolución y expectativa funcional del paciente sin generar diagnósticos automáticos.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludClinicalMedicalTab.tsx permite crear KineInjuryCase con título básico, pero carece de motivo de consulta estructurado y control profesional.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, requiresMinorConsentCheck: true,
    workflowStates: ['Ingreso Registrado', 'En Evaluación', 'Validado Profesional'],
    fields: [
      F_AREA('chiefComplaint', 'Motivo de consulta referido por el paciente', 'Ej. Molestia en cara lateral de tobillo tras caída...', true, true),
      F_DATE('onsetDateISO', 'Fecha aproximada de inicio', true),
      F_SEL('onsetMode', 'Forma de aparición', ['Aguda / Traumática', 'Progresiva / Sobrecarga', 'Recidiva', 'Control Postoperatorio']),
      F_TEXT('patientGoal', 'Objetivo funcional referido', 'Ej. Caminar sin molestia y retomar entrenamientos'),
    ],
  },
  {
    number: 2, code: 'AX-05-002', categoryId: '5.1',
    title: 'Registro de mecanismo de lesión referido',
    description: 'Documentación del gesto, contacto, superficie, dirección de fuerza y momento deportivo en que ocurrió el episodio.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'KineInjuryCase en saludUtils.ts no contempla mecanismo de lesión, gesto ni contexto de aparición.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Registrado', 'Revisado en Evaluación'],
    fields: [
      F_SEL('contextEvent', 'Contexto del episodio', ['Entrenamiento', 'Competencia / Partido', 'Actividad cotidiana / Laboral', 'Sala / Gimnasio']),
      F_SEL('contactType', 'Tipo de mecanismo', ['Sin contacto (desaceleración / giro)', 'Contacto directo', 'Aterrizaje', 'Sobrecarga acumulada']),
      F_TEXT('surfaceCondition', 'Superficie / Calzado', 'Césped sintético / Parqué / Calzado habitual'),
      F_AREA('mechanismNarrative', 'Descripción del gesto referido', 'Relato detallado de posición articular y dirección de fuerza...', true, true),
    ],
  },
  {
    number: 3, code: 'AX-05-003', categoryId: '5.1',
    title: 'Mapa corporal de zona sintomática',
    description: 'Selector anatómico interactivo por zona, lateralidad y foco primario/secundario conectado a las rutas de rehabilitación.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'KineInjuryCase posee solo un string libre bodyZone y Stage4 posee mapa articular de movilidad; faltaba mapa corporal interactivo sintomático.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Mapeado', 'Actualizado en Control'],
    fields: [
      F_SEL('primaryZoneId', 'Zona anatómica principal', STAGE5_BODY_MAP_ZONES.map((z) => z.id), 'rodilla_der'),
      F_SEL('laterality', 'Lateralidad', ['Derecha', 'Izquierda', 'Bilateral', 'Central / Axial']),
      F_TEXT('secondaryZones', 'Zonas secundarias / irradiación referida', 'Ej. Cara anterior de pierna / pantorrilla'),
      F_SEL('symptomQuality', 'Cualidad referida', ['Localizado / Punzante', 'Difuso / Tensional', 'Inestabilidad subjetiva', 'Rigidez']),
    ],
  },
  {
    number: 4, code: 'AX-05-004', categoryId: '5.1',
    title: 'Historial funcional relevante para rehabilitación',
    description: 'Antecedentes de lesiones previas en el segmento, dominancia lateral, volumen semanal habitual y demanda física.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Ficha médica general no diferencia historial funcional segmentario ni lateralidad dominante para rehabilitación.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Relevado', 'Validado'],
    fields: [
      F_SEL('dominantLimb', 'Lateralidad dominante', ['Derecha', 'Izquierda', 'Ambidiestro']),
      F_AREA('priorFunctionalInjuries', 'Episodios previos en la región o cadena cinética', 'Ej. Esguince tobillo derecho en 2024 sin secuela...', false, true),
      F_NUM('weeklyTrainingHours', 'Carga semanal previa habitual', 'h/sem', 6),
      F_TEXT('footwearOrOrthotics', 'Órtesis, plantillas o vendaje habitual', 'Ninguna / Plantilla deportiva'),
    ],
  },
  {
    number: 5, code: 'AX-05-005', categoryId: '5.1',
    title: 'Escala de dolor informada por paciente',
    description: 'Registro cuantitativo EVA/NPRS (reposo, carga y máximo 24h) informado por el paciente con cálculo de delta.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludClinicalMedicalTab.tsx incluye slider único painVas (0-10) sin desglose reposo/carga/24h ni histórico.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    calculatorKind: 'pain_scale_delta',
    workflowStates: ['Informado', 'Revisado por Kinesiólogo'],
    fields: [
      F_NUM('painRest', 'Dolor en reposo (0-10)', '/10', 2, true),
      F_NUM('painLoad', 'Dolor al movimiento / carga (0-10)', '/10', 4, true),
      F_NUM('painMax24h', 'Pico máximo en últimas 24h (0-10)', '/10', 5),
      F_TEXT('painTrigger', 'Momento o gesto agravante', 'Ej. Bajar escaleras o primeros pasos'),
    ],
  },
  {
    number: 6, code: 'AX-05-006', categoryId: '5.1',
    title: 'Registro de limitaciones en actividades cotidianas',
    description: 'Impacto funcional en marcha, escaleras, bipedestación, sedestación, descanso y trabajo/estudio.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía registro estructurado de limitaciones en actividades de la vida diaria (AVD).',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Registrado', 'En Reevaluación'],
    fields: [
      F_SEL('walkingTolerance', 'Tolerancia a la marcha', ['Sin limitación', 'Molestia > 20 min', 'Limitada < 10 min', 'Requiere asistencia']),
      F_SEL('stairsTolerance', 'Subir / bajar escaleras', ['Normal', 'Con leve molestia', 'Asistido con baranda', 'Incapaz actualmente']),
      F_SEL('sleepDisturbance', 'Alteración del descanso nocturno', ['No interfiere', 'Despierta al girar', 'Dificulta conciliar sueño']),
      F_AREA('dailyLimitationsDetail', 'Otras restricciones cotidianas o deportivas', 'Detalle funcional cotidiano...'),
    ],
  },
  {
    number: 7, code: 'AX-05-007', categoryId: '5.1',
    title: 'Ficha de antecedentes de tratamientos previos',
    description: 'Registro informativo de terapias kinésicas anteriores, cirugías, inmovilizaciones y respuesta percibida.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía ficha dedicada de antecedentes terapéuticos previos en Salud.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Registrado', 'Verificado'],
    fields: [
      F_BOOL('hadPriorRehab', '¿Realizó rehabilitación previa por este cuadro?', false),
      F_BOOL('hadPriorSurgery', '¿Antecedente quirúrgico en la zona?', false),
      F_TEXT('immobilizationHistory', 'Inmovilización / bota / férula previa', 'Ej. Ninguna / 2 semanas bota walker'),
      F_AREA('priorTreatmentResponse', 'Respuesta observada a tratamientos previos', 'Qué alivió o agravó el cuadro...', false, true),
    ],
  },
  {
    number: 8, code: 'AX-05-008', categoryId: '5.1',
    title: 'Consentimiento específico para evaluación física',
    description: 'Constancia de consentimiento informado para evaluación kinésica física, con validación obligatoria de responsable legal en menores.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'FamiliesPortalModule maneja autorizaciones generales; faltaba consentimiento específico para evaluación física kinésica.',
    allowedRoles: FAMILY_VISIBLE_ROLES, privacyTier: 'family_authorized', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresMinorConsentCheck: true, supportsMinimizedExport: true,
    workflowStates: ['Pendiente Consentimiento', 'Consentimiento Verificado', 'Revocado'],
    fields: [
      F_SEL('consentTemplateCode', 'Plantilla aplicada', STAGE5_CONSENT_TEMPLATES.map((t) => `${t.code} · ${t.procedure}`)),
      F_BOOL('patientUnderstandsScope', 'El paciente/responsable comprende que no constituye diagnóstico médico automático', true),
      F_TEXT('legalGuardianName', 'Responsable legal (si es menor)', 'Nombre y vínculo del tutor'),
      F_DATE('consentDateISO', 'Fecha de firma / aceptación', true),
    ],
  },
  {
    number: 9, code: 'AX-05-009', categoryId: '5.1',
    title: 'Registro de profesional derivante',
    description: 'Identificación del médico o profesional derivante, matrícula, especialidad, fecha de orden y alcance de derivación.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'athlonixRoleCatalog define AX-02-098 (Profesional derivante solo lectura), sin formulario de registro de derivación.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Derivación Cargada', 'Orden Verificada'],
    fields: [
      F_TEXT('referringProfName', 'Nombre profesional derivante', 'Dr./Dra. ...', true),
      F_TEXT('referringLicense', 'Matrícula profesional', 'MN / MP ...', true),
      F_SEL('referringSpecialty', 'Especialidad', ['Medicina del Deporte', 'Traumatología y Ortopedia', 'Médico Clínico / Pediatra', 'Otro Profesional Habilitado']),
      F_DATE('referralDateISO', 'Fecha de derivación', true),
      F_AREA('referralIndicationNote', 'Indicaciones / precauciones de la orden médica', 'Ej. Rehabilitación progresiva sin impacto por 3 semanas', false, true),
    ],
  },
  {
    number: 10, code: 'AX-05-010', categoryId: '5.1',
    title: 'Resumen estructurado de evaluación inicial',
    description: 'Consolidado estructurado de ingreso kinésico validado por el profesional para iniciar plan terapéutico.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.1 Ingreso',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía ficha consolidada de evaluación inicial kinésica con cierre y derivación a fase.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'treating_clinician_scoped',
    requiresHealthAuthor: true, supportsLocking: true, supportsMinimizedExport: true,
    workflowStates: ['Borrador', 'Evaluación Completada', 'Cerrada (Bloqueada)'],
    fields: [
      F_TEXT('bodyRegionPrimary', 'Región principal evaluada', 'Rodilla / Tobillo / Hombro', true),
      F_SEL('initialPhase', 'Fase inicial asignada', ['Fase 1 · Aguda / Control', 'Fase 2 · Movilidad y Activación', 'Fase 3 · Fuerza y Control', 'Fase 4 · Readaptación']),
      F_AREA('functionalFindingsSummary', 'Síntesis funcional profesional (sin diagnóstico médico automático)', 'Déficits funcionales observados y objetivos iniciales...', true, true),
      F_AREA('operationalRestrictions', 'Restricciones funcionales operativas (visibles a PF/DT sin clínica)', 'Ej. Evitar impacto y giros bruscos por 10 días'),
    ],
  },

  // =========================================================================
  // 5.2 MEDICIÓN FUNCIONAL (011-020)
  // =========================================================================
  {
    number: 11, code: 'AX-05-011', categoryId: '5.2',
    title: 'Registro de rango articular por segmento',
    description: 'Goniometría activa/pasiva comparativa entre lado afectado y contralateral con cálculo automático de déficit.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludClinicalMedicalTab tenía checkbox genérico fullRom; Stage4 incluye movilidad por articulación pero faltaba goniometría clínica comparativa.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, calculatorKind: 'rom_deficit', supportsBatch: true,
    workflowStates: ['Medido', 'Control Comparado'],
    fields: [
      F_TEXT('jointMotion', 'Articulación y movimiento', 'Ej. Flexión de rodilla / Dorsiflexión tobillo', true),
      F_NUM('affectedDeg', 'Grados lado evaluado (°)', '°', 110, true),
      F_NUM('contralateralDeg', 'Grados contralateral / referencia (°)', '°', 135, true),
      F_SEL('motionMode', 'Tipo de medición', ['Activo indoloro', 'Activo con molestia final', 'Pasivo']),
    ],
  },
  {
    number: 12, code: 'AX-05-012', categoryId: '5.2',
    title: 'Medición de fuerza manual por grupo muscular',
    description: 'Evaluación muscular manual (escala MRC 0-5) y dinamometría manual comparativa (N/kg) con cálculo de simetría.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludClinicalMedicalTab solo tenía checkbox strengthSymmetry90; no existía registro cuantitativo por grupo muscular ni escala MRC.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, calculatorKind: 'mmt_strength_symmetry', supportsBatch: true,
    workflowStates: ['Medido', 'Validado'],
    fields: [
      F_TEXT('muscleGroup', 'Grupo muscular evaluado', 'Ej. Cuádriceps / Glúteo medio / Manguito rotador', true),
      F_SEL('mrcGrade', 'Escala manual (MRC 0-5)', ['5/5 Normal', '4+/5 Resistencia submáxima alta', '4/5 Resistencia moderada', '3/5 Vence gravedad', '2/5 Sin gravedad', '1/5 Contracción palpable']),
      F_NUM('affectedForce', 'Dinamometría afectada (kg o N)', 'kg', 32, true),
      F_NUM('healthyForce', 'Dinamometría contralateral (kg o N)', 'kg', 40, true),
    ],
  },
  {
    number: 13, code: 'AX-05-013', categoryId: '5.2',
    title: 'Evaluación de equilibrio estático',
    description: 'Control postural unipodal / tándem con ojos abiertos y cerrados, registrando tiempos y errores de apoyo.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía protocolo de equilibrio estático unipodal ni BESS en evaluaciones.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    calculatorKind: 'balance_score',
    workflowStates: ['Evaluado', 'En Mejora', 'Objetivo Cumplido'],
    fields: [
      F_SEL('stanceCondition', 'Condición evaluada', ['Unipodal Ojos Abiertos', 'Unipodal Ojos Cerrados', 'Tándem Inestable']),
      F_NUM('affectedSec', 'Tiempo sostenido lado evaluado', 's', 22, true),
      F_NUM('contralateralSec', 'Tiempo sostenido contralateral', 's', 30, true),
      F_NUM('errorCount', 'Errores / apoyos compensatorios', 'err', 2),
    ],
  },
  {
    number: 14, code: 'AX-05-014', categoryId: '5.2',
    title: 'Evaluación de equilibrio dinámico',
    description: 'Alcances dinámicos (Y-Balance / Star Excursion) anterior, posteromedial y posterolateral con asimetría en cm.',
    hostModuleId: 'evaluaciones', hostTab: '5.2 Medición',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Evaluaciones y biomecánica no registraban Y-Balance ni excursión multidireccional comparativa.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    calculatorKind: 'balance_score',
    workflowStates: ['Evaluado', 'Validado'],
    fields: [
      F_NUM('anteriorAffectedCm', 'Alcance anterior afectado', 'cm', 58, true),
      F_NUM('anteriorHealthyCm', 'Alcance anterior contralateral', 'cm', 63, true),
      F_NUM('affectedSec', 'Puntaje compuesto afectado (%)', '%', 86),
      F_NUM('contralateralSec', 'Puntaje compuesto contralateral (%)', '%', 94),
      F_TEXT('dynamicNotes', 'Observación cualitativa de alineación', 'Control de valgo / caída pélvica'),
    ],
  },
  {
    number: 15, code: 'AX-05-015', categoryId: '5.2',
    title: 'Registro de control motor de tronco',
    description: 'Pruebas de estabilidad lumbo-pélvica, anti-rotación, alineación respiratoria y resistencia de tronco.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Stage4 tiene planchas en fuerza; faltaba evaluación específica kinésica de control motor del tronco.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Evaluado', 'Reevaluado'],
    fields: [
      F_SEL('trunkTest', 'Prueba de control motor', ['Control lumbo-pélvico en elevación de pierna (ASLR)', 'Resistencia flexores/extensores', 'Plancha lateral simétrica', 'Disociación tronco-cadera']),
      F_SEL('motorQuality', 'Calidad de ejecución', ['Óptima sin compensación', 'Compensación leve al final', 'Pérdida de alineación temprana', 'Dolor durante prueba']),
      F_NUM('holdSeconds', 'Tiempo bajo control', 's', 45),
      F_TEXT('compensationPattern', 'Compensación observada', 'Ej. Basculación pélvica anterior'),
    ],
  },
  {
    number: 16, code: 'AX-05-016', categoryId: '5.2',
    title: 'Prueba funcional de sentadilla',
    description: 'Observación estandarizada bipodal y unipodal (profundidad, simetría de carga, tracking patelar, talón y tronco).',
    hostModuleId: 'biomecanica', hostTab: '5.2 Medición',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludPerformanceOverviewTab incluye batería FMS básica sin desglose kinésico de sentadilla bipodal/unipodal.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Evaluado', 'En Corrección', 'Aprobado'],
    fields: [
      F_SEL('squatVariant', 'Variante evaluada', ['Sentadilla Bipodal (Overhead / Bodyweight)', 'Sentadilla Unipodal (Single Leg Squat)', 'Step Down Test']),
      F_SEL('kneeTracking', 'Alineación de rodilla', ['Neutra sobre 2do dedo', 'Valgo dinámico leve', 'Valgo dinámico marcado']),
      F_SEL('pelvicControl', 'Control pélvico y talones', ['Estable sin despegue', 'Despegue de talón / caída pélvica']),
      F_NUM('painDuringTest', 'Dolor durante la prueba (0-10)', '/10', 1),
    ],
  },
  {
    number: 17, code: 'AX-05-017', categoryId: '5.2',
    title: 'Prueba funcional de salto bajo protocolo',
    description: 'Single Hop, Triple Hop o Side Hop bajo protocolo seguro (solo fases habilitadas) con cálculo automático de LSI.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage4 AX-04-039 calcula LSI en PF; aquí se incorpora con criterio de fase kinésica y control de aterrizaje.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    calculatorKind: 'hop_lsi_protocol',
    workflowStates: ['Habilitado para Test', 'Medido', 'LSI >= 90%'],
    fields: [
      F_SEL('hopProtocol', 'Protocolo aplicado', ['Single Hop Distance (cm)', 'Triple Hop Distance (cm)', 'Side Hop 30s (reps)', 'Drop Jump Aterrizaje Controlado']),
      F_NUM('affectedHop', 'Marca pierna afectada', 'cm/reps', 162, true),
      F_NUM('contralateralHop', 'Marca pierna contralateral', 'cm/reps', 180, true),
      F_SEL('landingQuality', 'Calidad de amortiguación', ['Aterrizaje estable 2s', 'Inestabilidad leve', 'Compensación / Dolor']),
    ],
  },
  {
    number: 18, code: 'AX-05-018', categoryId: '5.2',
    title: 'Registro de marcha y carrera observada',
    description: 'Análisis observacional de patrón de marcha (apoyo, despegue, cadencia) y carrera submáxima en readaptación.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía ficha observacional de fases de la marcha y carrera en kinesiología.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Observado', 'Corregido', 'Simétrico'],
    fields: [
      F_SEL('gaitMode', 'Modalidad observada', ['Marcha libre sin ayuda', 'Marcha con carga parcial', 'Trote continuo suave', 'Carrera progresiva 60-80%']),
      F_SEL('symmetryObservation', 'Simetría tiempo de contacto y zancada', ['Simétrica sin claudicación', 'Asimetría leve por protección', 'Claudicación evidente']),
      F_TEXT('gaitFindings', 'Observaciones biomecánicas de apoyo/oscilación', 'Ej. Acortamiento fase de apoyo derecho'),
    ],
  },
  {
    number: 19, code: 'AX-05-019', categoryId: '5.2',
    title: 'Escala funcional seleccionada por profesional',
    description: 'Aplicación de cuestionario funcional estandarizado (LEFS, KOOS, FAAM, QuickDASH, Oswestry, VISA) con cálculo porcentual.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existían escalas funcionales kinésicas validadas en la plataforma.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, calculatorKind: 'functional_scale_pct',
    workflowStates: ['Aplicada', 'Reevaluada'],
    fields: [
      F_SEL('scaleId', 'Escala funcional estandarizada', STAGE5_FUNCTIONAL_SCALES.map((s) => `${s.id} · ${s.name}`)),
      F_NUM('rawScore', 'Puntaje obtenido', 'pts', 58, true),
      F_NUM('maxPossibleScore', 'Puntaje máximo de la escala', 'pts', 80, true),
      F_SEL('directionMode', 'Interpretación de puntaje', ['Mayor puntaje = Mejor función', 'Menor puntaje = Mejor función (discapacidad %)']),
    ],
  },
  {
    number: 20, code: 'AX-05-020', categoryId: '5.2',
    title: 'Comparación de mediciones entre controles',
    description: 'Comparador determinístico entre medición basal y control actual (ROM, fuerza, LSI o escala) con porcentaje de cambio.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.2 Medición',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía comparador longitudinal entre evaluaciones kinésicas T0 vs T1.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, calculatorKind: 'control_comparison',
    workflowStates: ['Comparado', 'Objetivo Superado'],
    fields: [
      F_TEXT('metricLabel', 'Parámetro comparado', 'Ej. Flexión Rodilla / Single Hop LSI / LEFS', true),
      F_NUM('baselineValue', 'Valor medición inicial (T0)', '', 95, true),
      F_NUM('currentValue', 'Valor control actual (T1)', '', 128, true),
      F_NUM('targetGoalValue', 'Meta de referencia / alta', '', 135, true),
    ],
  },

  // =========================================================================
  // 5.3 PLAN TERAPÉUTICO (021-030)
  // =========================================================================
  {
    number: 21, code: 'AX-05-021', categoryId: '5.3',
    title: 'Plan de objetivos funcionales por fase',
    description: 'Definición de metas funcionales medibles por fase (control agudo, movilidad, fuerza, readaptación) sin prescripción farmacológica.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludUtils define 5 etiquetas RTP genéricas; faltaba un constructor de objetivos funcionales por fase.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Planificado', 'En Curso', 'Metas Cumplidas'],
    fields: [
      F_SEL('phaseName', 'Fase terapéutica', ['Fase 1 · Protección y Control', 'Fase 2 · Movilidad y Activación', 'Fase 3 · Fuerza y Estabilidad', 'Fase 4 · Readaptación Funcional']),
      F_AREA('phaseGoals', 'Objetivos funcionales medibles de la fase', 'Ej. Lograr extensión 0° y marcha sin claudicación...', true),
      F_DATE('targetReviewDateISO', 'Fecha prevista de reevaluación', true),
    ],
  },
  {
    number: 22, code: 'AX-05-022', categoryId: '5.3',
    title: 'Agenda de sesiones de rehabilitación',
    description: 'Planificación de frecuencia semanal, duración, box y profesional asignado para las sesiones del plan.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule gestiona turnos generales; faltaba vínculo directo a sesiones del plan terapéutico.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Agendada', 'Asistida', 'Reprogramada'],
    fields: [
      F_DATE('sessionDateISO', 'Fecha programada', true),
      F_TEXT('timeSlot', 'Horario / Duración', '10:00 · 45 min', true),
      F_SEL('resourceBox', 'Box / Espacio terapéutico', ['Box Kine 1', 'Box Kine 2', 'Gimnasio Readaptación', 'Campo / Pista']),
      F_TEXT('sessionFocus', 'Foco de la sesión', 'Movilidad + carga progresiva controlada'),
    ],
  },
  {
    number: 23, code: 'AX-05-023', categoryId: '5.3',
    title: 'Biblioteca de ejercicios terapéuticos validados internamente',
    description: 'Catálogo institucional de ejercicios kinésicos curados por el equipo de salud con región, dosis base y precauciones.',
    hostModuleId: 'ejercicios', hostTab: '5.3 Plan',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'ExerciseLibraryStudio gestiona ejercicios de entrenamiento; faltaba catálogo curado de ejercicios terapéuticos validados internamente.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Validado Internamente', 'En Revisión', 'Archivado'],
    fields: [
      F_SEL('validatedExerciseId', 'Ejercicio validado base', STAGE5_VALIDATED_EXERCISES.map((ex) => `${ex.id} · ${ex.title}`)),
      F_TEXT('targetRegion', 'Región / Objetivo terapéutico', 'Rodilla / Estabilidad unipodal', true),
      F_TEXT('clinicalValidatorName', 'Validado internamente por', 'Lic. Kinesiólogo Responsable', true),
      F_AREA('executionCues', 'Consignas técnicas y criterios de detención', 'Tempo lento controlado; detener si dolor > 3/10'),
    ],
  },
  {
    number: 24, code: 'AX-05-024', categoryId: '5.3',
    title: 'Prescripción de ejercicios domiciliarios',
    description: 'Asignación clara de rutina domiciliaria segura al paciente/familia con frecuencia diaria y señales de pausa.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía módulo de prescripción domiciliaria estructurada visible para paciente/tutor.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresHealthAuthor: true, supportsMinimizedExport: true,
    workflowStates: ['Prescripto', 'Entregado al Paciente', 'Completado'],
    fields: [
      F_AREA('homeRoutineList', 'Ejercicios indicados para el domicilio', '1) Movilidad tobillo 2x12 · 2) Isometría cuádriceps 4x45s...', true),
      F_SEL('dailyFrequency', 'Frecuencia', ['1 vez por día', '2 veces por día', 'Días alternos (3x/sem)', 'Previo a actividad']),
      F_TEXT('stopSignalRule', 'Criterio de pausa domiciliaria', 'Detener si dolor supera 3/10 o persiste molestia al día siguiente'),
    ],
  },
  {
    number: 25, code: 'AX-05-025', categoryId: '5.3',
    title: 'Dosificación de repeticiones y pausas',
    description: 'Especificación exacta de series, repeticiones/tiempo bajo tensión, tempo excéntrico-concéntrico y pausas.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'WorkoutBuilder maneja series/reps para entrenamiento general; aquí se estructura dosificación terapéutica (tiempo isométrico, tempo, RPE techo).',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresHealthAuthor: true,
    workflowStates: ['Dosificado', 'Progresado'],
    fields: [
      F_TEXT('exerciseName', 'Ejercicio terapéutico', 'Ej. Elevación talón excéntrica', true),
      F_NUM('sets', 'Series', 'series', 3, true),
      F_NUM('repsOrSeconds', 'Repeticiones o segundos', 'reps/s', 12, true),
      F_NUM('restSeconds', 'Pausa entre series', 's', 90, true),
      F_TEXT('tempoAndRpeCap', 'Tempo y RPE máximo', '3-1-1 · RPE máx 6/10'),
    ],
  },
  {
    number: 26, code: 'AX-05-026', categoryId: '5.3',
    title: 'Registro de tolerancia a cada ejercicio',
    description: 'Control intra-sesión y a 24h de dolor percibido (EVA), calidad técnica y fatiga local por cada tarea ejecutada.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía registro por ejercicio de tolerancia terapéutica (EVA durante y 24h después).',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, calculatorKind: 'pain_scale_delta',
    workflowStates: ['Tolerado', 'Ajustar Carga', 'Suspendido'],
    fields: [
      F_TEXT('exerciseName', 'Ejercicio evaluado', 'Ej. Step Down excéntrico', true),
      F_NUM('painRest', 'Dolor previo (0-10)', '/10', 1),
      F_NUM('painLoad', 'Dolor durante ejecución (0-10)', '/10', 2, true),
      F_NUM('painMax24h', 'Respuesta a las 24h (0-10)', '/10', 2),
      F_SEL('toleranceVerdict', 'Decisión sobre la tarea', ['Mantener dosis', 'Progresar en próxima sesión', 'Reducir carga/rango', 'Reemplazar ejercicio']),
    ],
  },
  {
    number: 27, code: 'AX-05-027', categoryId: '5.3',
    title: 'Adaptación de tareas por equipamiento disponible',
    description: 'Equivalencias terapéuticas según el entorno (consultorio equipado, gimnasio, campo o domicilio sin material).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage4 AX-04-054 cubre sustituciones de PF; aquí se adapta la prescripción kinésica por entorno consultorio/domicilio.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Adaptado', 'Validado'],
    fields: [
      F_TEXT('originalTask', 'Tarea terapéutica original', 'Prensa unilateral / Polea', true),
      F_SEL('availableSetting', 'Entorno disponible', ['Domicilio sin equipamiento', 'Bandas elásticas y colchoneta', 'Gimnasio completo', 'Campo / Pista']),
      F_AREA('adaptedPrescription', 'Adaptación equivalente validada', 'Reemplazar por Split Squat asistido con silla + banda...', true),
    ],
  },
  {
    number: 28, code: 'AX-05-028', categoryId: '5.3',
    title: 'Plan de progresión por criterio funcional',
    description: 'Reglas claras de avance de fase basadas en hitos objetivos (dolor, ROM, simetría y control) y no solo en días calendario.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludClinicalMedicalTab tiene 4 checkboxes fijos de alta; faltaba plan de progresión por criterios entre fases.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Criterios Definidos', 'Criterios Alcanzados', 'Pasó a Siguiente Fase'],
    fields: [
      F_TEXT('transitionRoute', 'Transición de fase', 'Fase 2 -> Fase 3', true),
      F_AREA('exitCriteriaList', 'Criterios objetivos requeridos para avanzar', '1) EVA <= 2/10 · 2) ROM simétrico >= 95% · 3) Fuerza >= 80% contralateral', true),
      F_BOOL('allCriteriaVerified', 'Criterios verificados por el profesional', false),
    ],
  },
  {
    number: 29, code: 'AX-05-029', categoryId: '5.3',
    title: 'Registro de indicaciones y contraindicaciones profesionales',
    description: 'Pautas de resguardo, movimientos contraindicados temporalmente y alertas compartibles en formato no-clínico.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.3 Plan',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía registro formal de contraindicaciones temporales separado de notas clínicas reservadas.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Vigente', 'Actualizado', 'Levantado'],
    fields: [
      F_AREA('clinicalIndications', 'Indicaciones terapéuticas reservadas', 'Trabajo concéntrico/isométrico en ángulo protegido...', true, true),
      F_AREA('contraindications', 'Contraindicaciones activas', 'Prohibida carga balística en valgo o impacto profundo hasta control T2', true),
      F_TEXT('operationalSummaryForStaff', 'Resumen operativo para entrenador/PF (no clínico)', 'Sin saltos ni giros bruscos hasta reevaluación.'),
    ],
  },
  {
    number: 30, code: 'AX-05-030', categoryId: '5.3',
    title: 'Resumen del plan entregado al paciente',
    description: 'Hoja de ruta comprensible para paciente y familia autorizada con objetivos, rutina domiciliaria y próximos controles.',
    hostModuleId: 'portal_deportista', hostTab: '5.3 Plan',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'AthletePortalModule y FamiliesPortalModule no recibían un resumen estructurado del plan kinésico.',
    allowedRoles: FAMILY_VISIBLE_ROLES, privacyTier: 'family_authorized', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresMinorConsentCheck: true, supportsMinimizedExport: true,
    workflowStates: ['Borrador', 'Entregado al Paciente', 'Publicado a Familias'],
    fields: [
      F_TEXT('currentStageFriendly', 'Etapa actual explicada en lenguaje claro', 'Etapa 2: Recuperando movilidad y fuerza base', true),
      F_AREA('homeGuidelinesFriendly', 'Qué hacer y qué evitar en casa / práctica', 'Realizar ejercicios diarios; evitar correr sin autorización...', true),
      F_DATE('nextControlDateISO', 'Próximo control programado', true),
    ],
  },

  // =========================================================================
  // 5.4 SEGUIMIENTO DE SÍNTOMAS Y RESPUESTA (031-040)
  // =========================================================================
  {
    number: 31, code: 'AX-05-031', categoryId: '5.4',
    title: 'Diario de síntomas entre sesiones',
    description: 'Registro cotidiano del paciente entre sesiones sobre molestias, sensación de estabilidad y cumplimiento domiciliario.',
    hostModuleId: 'portal_deportista', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'RecuperacionWellness mide fatiga general, pero no síntomas focalizados entre sesiones kinésicas.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    calculatorKind: 'pain_scale_delta',
    workflowStates: ['Registrado', 'Revisado por Kinesiólogo'],
    fields: [
      F_DATE('entryDateISO', 'Fecha del registro', true),
      F_NUM('painRest', 'Molestia basal del día (0-10)', '/10', 2, true),
      F_NUM('painLoad', 'Molestia tras actividad / ejercicios (0-10)', '/10', 3, true),
      F_BOOL('homeExercisesDone', '¿Completó rutina domiciliaria?', true),
      F_AREA('symptomComment', 'Comentario breve del paciente', 'Se sintió más suelto al caminar...'),
    ],
  },
  {
    number: 32, code: 'AX-05-032', categoryId: '5.4',
    title: 'Registro de respuesta a carga terapéutica',
    description: 'Evaluación profesional de la respuesta biológica 24-48h después de incrementar volumen o intensidad terapéutica.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía control 24-48h de respuesta a progresión de carga kinésica.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Respuesta Estable', 'Carga Ajustada', 'Alerta Clínica'],
    fields: [
      F_TEXT('stimulusApplied', 'Estímulo / progresión aplicada', 'Ej. Incremento a carga excéntrica +15%', true),
      F_SEL('response24h', 'Respuesta a 24-48h', ['Sin reactividad (estable)', 'Molestia transitoria < 24h (aceptable)', 'Aumento de dolor/rigidez >= 2 pts (ajustar)']),
      F_TEXT('loadAdjustmentAction', 'Ajuste para siguiente sesión', 'Mantener carga actual 2 sesiones antes de subir'),
    ],
  },
  {
    number: 33, code: 'AX-05-033', categoryId: '5.4',
    title: 'Seguimiento de rigidez matinal informada',
    description: 'Monitoreo de intensidad (0-10) y duración (minutos) de la rigidez al despertar, clave en tendinopatías y articulaciones.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía seguimiento específico de rigidez matinal en minutos e intensidad.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Registrado', 'Revisado'],
    fields: [
      F_NUM('morningStiffnessScore', 'Intensidad rigidez matinal (0-10)', '/10', 2, true),
      F_NUM('morningStiffnessMinutes', 'Duración hasta ceder', 'min', 10, true),
      F_SEL('trendVsPrevious', 'Comparado con ayer', ['Mejor', 'Igual', 'Mayor rigidez']),
    ],
  },
  {
    number: 34, code: 'AX-05-034', categoryId: '5.4',
    title: 'Registro de inflamación observada por profesional',
    description: 'Medición objetiva profesional de edema/derrame (perimetría en cm, signo de fóvea/témpano y temperatura local).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía registro objetivo de perimetría o grado de derrame articular.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Registrado', 'En Descenso', 'Resuelto'],
    fields: [
      F_SEL('effusionGrade', 'Grado de inflamación / derrame observado', ['Ausente (0)', 'Leve (1+)', 'Moderado (2+)', 'Marcado (3+)']),
      F_NUM('perimeterAffectedCm', 'Perimetría segmento afectado', 'cm', 36.5),
      F_NUM('perimeterHealthyCm', 'Perimetría contralateral', 'cm', 35.8),
      F_BOOL('localWarmthPresent', 'Aumento de temperatura local observado', false),
    ],
  },
  {
    number: 35, code: 'AX-05-035', categoryId: '5.4',
    title: 'Control de tolerancia a actividades diarias',
    description: 'Evolución periódica de la tolerancia funcional a caminar, subir escaleras, conducir o estudiar/trabajar.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía seguimiento longitudinal de tolerancia a actividades cotidianas.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Limitado', 'Tolerancia Parcial', 'Sin Restricción AVD'],
    fields: [
      F_NUM('dailyFunctionPct', 'Capacidad percibida en AVD (%)', '%', 75, true),
      F_TEXT('improvedActivity', 'Actividad lograda esta semana', 'Ej. Subir 3 pisos sin pausa'),
      F_TEXT('pendingActivity', 'Actividad cotidiana aún molesta', 'Ej. Permanecer > 40 min de pie'),
    ],
  },
  {
    number: 36, code: 'AX-05-036', categoryId: '5.4',
    title: 'Comparador semanal de evolución de síntomas',
    description: 'Cálculo determinístico entre semana anterior y semana actual (dolor EVA, rigidez y función) con tendencia porcentual.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía comparador semanal de evolución sintomática kinésica.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, calculatorKind: 'weekly_symptom_delta',
    workflowStates: ['Analizado', 'Tendencia Favorable', 'Requiere Ajuste'],
    fields: [
      F_NUM('prevWeekPain', 'EVA promedio semana previa (0-10)', '/10', 5.2, true),
      F_NUM('currWeekPain', 'EVA promedio semana actual (0-10)', '/10', 2.8, true),
      F_NUM('prevWeekFunctionPct', 'Función AVD semana previa (%)', '%', 62),
      F_NUM('currWeekFunctionPct', 'Función AVD semana actual (%)', '%', 82),
    ],
  },
  {
    number: 37, code: 'AX-05-037', categoryId: '5.4',
    title: 'Registro de eventos adversos durante sesión',
    description: 'Documentación inmediata de mareos, dolor agudo inesperado, reacciones cutáneas o incidentes durante atención en box/campo.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Solo existían emergencias globales; faltaba registro específico de eventos adversos en sesión terapéutica.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['Reportado', 'Evaluado por Equipo Salud', 'Cerrado (Bloqueado)'],
    fields: [
      F_SEL('severityLevel', 'Gravedad del evento', ['Leve (molestia transitoria)', 'Moderado (requirió suspender tarea)', 'Significativo (derivación médica)']),
      F_AREA('eventDescription', 'Descripción objetiva del evento en sesión', 'Qué tarea se ejecutaba, síntomas y signos...', true, true),
      F_AREA('immediateActionTaken', 'Conducta inmediata tomada', 'Reposo, control de signos, comunicación a médico/tutor', true),
    ],
  },
  {
    number: 38, code: 'AX-05-038', categoryId: '5.4',
    title: 'Seguimiento de calidad de sueño durante recuperación',
    description: 'Registro de horas dormidas, despertares por molestia y descanso subjetivo integrado con la etapa de rehabilitación.',
    hostModuleId: 'cronobiologia_sueno', hostTab: '5.4 Síntomas',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludLoadTelemetryTab registra SleepCircadianEntry general sin vínculo directo a dolor/rehabilitación.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Registrado', 'Revisado'],
    fields: [
      F_NUM('hoursSlept', 'Horas de sueño', 'h', 7.5, true),
      F_NUM('sleepQualityScore', 'Calidad de sueño (1-10)', '/10', 8, true),
      F_NUM('painWakeups', 'Despertares por dolor/incomodidad', 'veces', 0),
    ],
  },
  {
    number: 39, code: 'AX-05-039', categoryId: '5.4',
    title: 'Bitácora de recuperación percibida',
    description: 'Percepción global de cambio (GROC -5 a +5) y confianza funcional expresada por el paciente.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía bitácora GROC de percepción global de cambio del paciente.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Registrada', 'Integrada al Control'],
    fields: [
      F_NUM('grocScore', 'Cambio percibido (-5 mucho peor a +5 recuperado)', 'pts', 3, true),
      F_NUM('movementConfidencePct', 'Confianza al mover/cargar la zona (%)', '%', 80, true),
      F_AREA('recoveryReflection', 'Notas del paciente sobre su evolución', 'Siento mayor seguridad al trotar...'),
    ],
  },
  {
    number: 40, code: 'AX-05-040', categoryId: '5.4',
    title: 'Panel de evolución por objetivos',
    description: 'Tablero consolidado que cruza cumplimiento de hitos funcionales, tendencia de síntomas y estado del episodio.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.4 Síntomas',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'progreso_360 muestra KPIs deportivos generales; faltaba tablero específico por objetivos de rehabilitación.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['En Seguimiento', 'Objetivos Alcanzados'],
    fields: [
      F_NUM('completedMilestones', 'Hitos funcionales cumplidos', 'hitos', 4, true),
      F_NUM('totalMilestones', 'Total de hitos del plan', 'hitos', 6, true),
      F_TEXT('nextMilestoneFocus', 'Próximo hito prioritario', 'Aprobar Single Hop LSI >= 90%'),
    ],
  },

  // =========================================================================
  // 5.5 REHABILITACIÓN POR REGIÓN CORPORAL (041-050)
  // =========================================================================
  ...STAGE5_REGION_ROUTES.map((route, idx): RawAx05Seed => ({
    number: 41 + idx,
    code: route.ax05Code,
    categoryId: '5.5',
    title:
      idx <= 6
        ? `Ruta de rehabilitación para ${route.regionName.toLowerCase()}`
        : idx === 7
        ? 'Ruta para lesiones musculares'
        : idx === 8
        ? 'Ruta para sobrecargas tendinosas'
        : 'Ruta para recuperación postoperatoria configurable',
    description: `Protocolo estructurado por fases para ${route.regionName}: ${route.phase1Focus} Metas de egreso: ${route.dischargeBenchmarks}`,
    hostModuleId: 'kinesiologia_rtp',
    hostTab: '5.5 Rutas Regionales',
    auditBaseline: 'FALTANTE',
    auditEvidence: `No existía ruta específica por región corporal para ${route.regionName} en SaludClinicalMedicalTab ni saludUtils.`,
    allowedRoles: HEALTH_AND_LEAD,
    privacyTier: 'clinical_restricted',
    clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Fase 1 · Aguda', 'Fase 2 · Movilidad', 'Fase 3 · Fuerza', 'Fase 4 · Readaptación', 'Criterios Cumplidos'],
    fields: [
      F_SEL('currentPhase', 'Fase actual en ruta', ['Fase 1', 'Fase 2', 'Fase 3', 'Fase 4'], 'Fase 2'),
      F_TEXT('specificStructure', 'Estructura / Segmento específico', route.regionName, true),
      F_AREA('phaseProtocolApplied', 'Contenidos terapéuticos aplicados', route.phase2Focus, true),
      F_AREA('benchmarksVerified', 'Criterios objetivos de transición/alta', route.dischargeBenchmarks),
      ...(idx === 9
        ? [
            F_TEXT('surgeryTypeConfig', 'Procedimiento quirúrgico configurable', 'Ej. Reconstrucción LCA / Reparación manguito', true),
            F_NUM('postOpWeeks', 'Semanas postoperatorias', 'sem', 6, true),
            F_BOOL('surgeonClearanceReceived', 'Autorización médica quirúrgica de carga registrada', false),
          ]
        : []),
    ],
  })),

  // =========================================================================
  // 5.6 RETORNO A ACTIVIDAD Y DEPORTE (051-060)
  // =========================================================================
  {
    number: 51, code: 'AX-05-051', categoryId: '5.6',
    title: 'Matriz de criterios funcionales de retorno',
    description: 'Evaluación multicriterio (dolor, ROM, fuerza, hop/LSI, gestos y confianza) con cálculo de porcentaje de preparación.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludClinicalMedicalTab solo tenía 4 checkboxes simples; se amplía con matriz objetiva ponderada y verificación interdisciplinaria.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresHealthAuthor: true, calculatorKind: 'rtw_readiness_matrix',
    workflowStates: ['En Evaluación RTW', 'Parcialmente Apto', 'Criterios Cumplidos'],
    fields: [
      F_BOOL('criterionPainFree', 'Sin dolor ni derrame post-carga', false),
      F_BOOL('criterionFullRom', 'Rango articular simétrico completo', false),
      F_BOOL('criterionStrength90', 'Fuerza bilateral >= 90% contralateral', false),
      F_BOOL('criterionHopLsi90', 'Tests de salto / agilidad LSI >= 90%', false),
      F_BOOL('criterionSportGestures', 'Gestos deportivos específicos tolerados', false),
      F_BOOL('criterionPsychReady', 'Confianza y disposición psicológica adecuada', false),
    ],
  },
  {
    number: 52, code: 'AX-05-052', categoryId: '5.6',
    title: 'Registro de exposición gradual a carrera',
    description: 'Progresión controlada de caminata-trote, volumen de metros, % velocidad máxima y respuesta post-sesión.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Telemetría GPS mide sesiones totales, pero no existía planilla de exposición gradual a carrera desde caminata/trote.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Nivel Inicial', 'Progresando', 'Carrera Libre Tolerada'],
    fields: [
      F_SEL('runningStage', 'Escalón de carrera', ['1) Caminata/Trote alternado', '2) Trote continuo 15-20 min', '3) Rectas 60-75% Vmax', '4) Sprints progresivos 85-95% Vmax']),
      F_NUM('totalRunMeters', 'Metraje acumulado en sesión', 'm', 1800, true),
      F_NUM('maxTargetSpeedPct', 'Tope de velocidad (% Vmax)', '%', 75, true),
      F_NUM('postRunPainVas', 'Molestia post-carrera (0-10)', '/10', 1),
    ],
  },
  {
    number: 53, code: 'AX-05-053', categoryId: '5.6',
    title: 'Control de tolerancia a cambios de dirección',
    description: 'Evaluación progresiva de frenado y corte (45°, 90°, 180° y reactivo) previo al retorno a entrenamiento con oposición.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía control kinésico de ángulos y velocidad de cambio de dirección (COD) pre-retorno.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Pre-planeado 45°', 'Cortes 90°-180°', 'COD Reactivo Aprobado'],
    fields: [
      F_SEL('codAngle', 'Ángulo evaluado', ['Cambios suaves < 45°', 'Cortes 90° pre-planeados', 'Giros 180° desaceleración alta', 'COD Reactivo con estímulo']),
      F_NUM('approachIntensityPct', 'Velocidad de aproximación (%)', '%', 80, true),
      F_SEL('brakingQuality', 'Control de frenado y rodilla/tobillo', ['Estable y simétrico', 'Incertidumbre / valgo leve', 'No tolerado']),
    ],
  },
  {
    number: 54, code: 'AX-05-054', categoryId: '5.6',
    title: 'Progresión de saltos pre retorno',
    description: 'Escalonamiento desde aterrizajes bilaterales controlados hasta saltos reactivos unipodales y perturbaciones.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage4 cubre contactos pliométricos generales; aquí se estructura la progresión clínica pre-alta.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    calculatorKind: 'hop_lsi_protocol',
    workflowStates: ['Bipodal Controlado', 'Unipodal Estabilización', 'Reactivo Pre-Alta'],
    fields: [
      F_SEL('plyoRehabStage', 'Nivel de salto habilitado', ['Nivel 1: Bipodal bajo impacto', 'Nivel 2: Unipodal con pausa de estabilización', 'Nivel 3: Saltos continuos / multidireccionales']),
      F_NUM('affectedHop', 'Rendimiento lado afectado (cm/altura)', 'cm', 170, true),
      F_NUM('contralateralHop', 'Rendimiento lado sano', 'cm', 182, true),
      F_NUM('contactsDone', 'Contactos totales realizados', 'cont', 36),
    ],
  },
  {
    number: 55, code: 'AX-05-055', categoryId: '5.6',
    title: 'Validación de gestos específicos del deporte',
    description: 'Checklist técnico-funcional de acciones propias de la disciplina (pateo, lanzamiento, saque, tackle, giro, frenado).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía validación conjunta kinesiólogo/entrenador de gestos específicos por disciplina.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['En Prueba', 'Tolerado Parcial', 'Gesto Validado'],
    fields: [
      F_TEXT('sportDiscipline', 'Disciplina', 'Fútbol / Básquet / Tenis / Running', true),
      F_AREA('validatedGestures', 'Gestos específicos evaluados', 'Pase largo, remate submáximo, salto en bandeja, saque...', true),
      F_SEL('gestureResult', 'Resultado funcional', ['Ejecución fluida e indolora', 'Requiere adaptación de volumen', 'Posponer gesto']),
    ],
  },
  {
    number: 56, code: 'AX-05-056', categoryId: '5.6',
    title: 'Checklist de comunicación de restricciones',
    description: 'Confirmación trazable de que cuerpo técnico, PF, deportista y familia (si es menor) recibieron las restricciones operativas.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía checklist de notificación y confirmación de lectura de restricciones operativas.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresMinorConsentCheck: true,
    workflowStates: ['Emitido', 'Notificado a Staff', 'Confirmado'],
    fields: [
      F_AREA('operationalRestrictions', 'Restricciones operativas vigentes (sin datos clínicos sensibles)', 'Ej. Sin duelos de contacto ni sprints > 85% durante 7 días.', true),
      F_BOOL('ackCoach', 'Entrenador / DT notificado', false),
      F_BOOL('ackPf', 'Preparador Físico notificado', false),
      F_BOOL('ackAthleteOrGuardian', 'Deportista / Tutor notificado', false),
    ],
  },
  {
    number: 57, code: 'AX-05-057', categoryId: '5.6',
    title: 'Reunión interdisciplinaria de retorno',
    description: 'Minuta estructurada entre Kinesiólogo, Médico, PF y DT para acordar el pasaje a reintegro parcial o total.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía registro formal de reunión interdisciplinaria de Return to Play.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresHealthAuthor: true,
    workflowStates: ['Convocada', 'Acordada', 'Cerrada'],
    fields: [
      F_DATE('meetingDateISO', 'Fecha de reunión', true),
      F_TEXT('participantsList', 'Profesionales participantes', 'Kinesiólogo, Médico, PF, Entrenador', true),
      F_AREA('interdisciplinaryConsensus', 'Acuerdo operativo consensuado', 'Habilitar primeros 30 min de práctica sin contacto y reevaluar a 48h.', true),
    ],
  },
  {
    number: 58, code: 'AX-05-058', categoryId: '5.6',
    title: 'Plan de reintegro parcial a prácticas',
    description: 'Dosificación gradual de minutos, bloques permitidos (técnica sin contacto, comodín, práctica controlada) antes del alta plena.',
    hostModuleId: 'entrenamientos', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'TrainingsModule no contaba con plan de reintegro parcial escalonado emitido desde kinesiología.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Bloque Sin Contacto', 'Comodín / Parcial', 'Práctica Completa'],
    fields: [
      F_NUM('allowedMinutes', 'Minutos máximos de práctica grupal', 'min', 35, true),
      F_SEL('contactExposure', 'Nivel de contacto permitido', ['Sin contacto (técnica individual)', 'Contacto controlado / comodín', 'Práctica formal acotada']),
      F_AREA('sessionConditions', 'Condiciones para el cuerpo técnico', 'Pausar ante fatiga marcada o dolor >= 3/10.', true),
    ],
  },
  {
    number: 59, code: 'AX-05-059', categoryId: '5.6',
    title: 'Seguimiento tras primera práctica completa',
    description: 'Control obligatorio a las 24-48h luego del primer entrenamiento completo (síntomas, inflamación, fatiga y confianza).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía check-up específico posterior a la primera práctica completa.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Pendiente Control 24-48h', 'Tolerado Sin Reactividad', 'Requiere Ajuste'],
    fields: [
      F_DATE('firstFullPracticeDateISO', 'Fecha de primera práctica completa', true),
      F_NUM('pain24hPost', 'Dolor a las 24h (0-10)', '/10', 1, true),
      F_BOOL('swellingObserved', '¿Se observó inflamación o rigidez aumentada?', false),
      F_SEL('postPracticeDecision', 'Resolución posterior', ['Consolidar alta competitiva', 'Repetir carga parcial 1 semana', 'Retroceder a readaptación']),
    ],
  },
  {
    number: 60, code: 'AX-05-060', categoryId: '5.6',
    title: 'Acta de decisión profesional de retorno',
    description: 'Documento formal cerrado y bloqueable firmado por el profesional responsable dejando constancia de la decisión de retorno.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.6 Retorno',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía acta formal bloqueable con firma profesional y trazabilidad de decisión de retorno.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'treating_clinician_scoped',
    requiresHealthAuthor: true, requiresMinorConsentCheck: true, supportsLocking: true, supportsMinimizedExport: true,
    workflowStates: ['Borrador', 'Emitida', 'Cerrada (Bloqueada)'],
    fields: [
      F_SEL('returnDecision', 'Decisión profesional', ['Apto para retorno progresivo', 'Apto para competencia plena', 'Postergar retorno / continuar rehabilitación']),
      F_TEXT('professionalLicense', 'Matrícula profesional firmante', 'MN / MP ...', true),
      F_AREA('decisionRationale', 'Fundamento funcional objetivo (criterios alcanzados)', 'Cumple matriz RTW >= 90% y toleró primera práctica completa...', true),
    ],
  },

  // =========================================================================
  // 5.7 ATENCIÓN Y CONTINUIDAD DEL PACIENTE (061-070)
  // =========================================================================
  {
    number: 61, code: 'AX-05-061', categoryId: '5.7',
    title: 'Agenda de turnos por recurso terapéutico',
    description: 'Asignación de turnos vinculando paciente, kinesiólogo, box y camilla/equipo para evitar superposiciones.',
    hostModuleId: 'turnos', hostTab: '5.7 Continuidad',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule agenda espacios generales; faltaba vinculación específica por recurso terapéutico kinésico.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Confirmado', 'En Box', 'Atendido', 'Cancelado'],
    fields: [
      F_DATE('appointmentDateISO', 'Fecha del turno', true),
      F_TEXT('timeSlot', 'Franja horaria', '09:30 - 10:15', true),
      F_SEL('therapeuticResource', 'Recurso terapéutico', ['Box 1 + Camilla Hidráulica', 'Box 2 + Magneto/US', 'Zona Readaptación Funcional', 'Consultorio Evaluación']),
      F_TEXT('assignedClinician', 'Kinesiólogo asignado', 'Lic. Sofía Martínez', true),
    ],
  },
  {
    number: 62, code: 'AX-05-062', categoryId: '5.7',
    title: 'Lista de espera por especialidad kinésica',
    description: 'Cola priorizada por urgencia funcional y especialidad (deportiva, traumatológica, piso pélvico, respiratoria/post-op).',
    hostModuleId: 'turnos', hostTab: '5.7 Continuidad',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule/CategoriesModule tienen listas de espera genéricas sin prioridad por especialidad kinésica.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['En Espera', 'Turno Ofrecido', 'Asignado'],
    fields: [
      F_SEL('kineSpecialty', 'Especialidad kinésica', ['Kinesiología Deportiva', 'Traumatología / Postoperatorio', 'Columna y Control Motor', 'Readaptación de Campo']),
      F_SEL('priorityTier', 'Prioridad operativa', ['Alta (agudo / post-op reciente)', 'Media (continuidad)', 'Programable']),
      F_TEXT('preferredSchedule', 'Disponibilidad horaria', 'Mañana 08:00-12:00'),
    ],
  },
  {
    number: 63, code: 'AX-05-063', categoryId: '5.7',
    title: 'Recordatorio de ejercicios domiciliarios',
    description: 'Programación de recordatorios amigables para adherencia al plan en casa sin exponer diagnósticos.',
    hostModuleId: 'portal_deportista', hostTab: '5.7 Continuidad',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existían recordatorios programados de rutina kinésica domiciliaria.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Programado', 'Enviado', 'Cumplido'],
    fields: [
      F_TEXT('reminderLabel', 'Recordatorio no-clínico', 'Recordatorio: 15 min de rutina asignada por tu kinesiólogo', true),
      F_SEL('frequency', 'Periodicidad', ['Diario', 'Lunes-Miércoles-Viernes', '2 veces al día']),
      F_TEXT('preferredHour', 'Horario preferido', '19:00'),
    ],
  },
  {
    number: 64, code: 'AX-05-064', categoryId: '5.7',
    title: 'Registro de inasistencia y reprogramación',
    description: 'Trazabilidad de ausencias (con o sin aviso), motivo declarado y nueva fecha asignada para sostener continuidad.',
    hostModuleId: 'turnos', hostTab: '5.7 Continuidad',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'BookingsModule marca cancelaciones simples sin seguimiento obligatorio de reprogramación kinésica.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Inasistencia Registrada', 'Reprogramado', 'Caso Cerrado por Abandono'],
    fields: [
      F_DATE('missedDateISO', 'Fecha de turno ausente', true),
      F_SEL('absenceReason', 'Motivo registrado', ['Sin aviso previo', 'Viaje / Competencia', 'Síntoma / Malestar', 'Conflicto horario / Transporte', 'Motivo administrativo']),
      F_DATE('rescheduledDateISO', 'Nueva fecha reprogramada'),
      F_BOOL('contactedPatient', 'Se contactó al paciente/tutor para reprogramar', true),
    ],
  },
  {
    number: 65, code: 'AX-05-065', categoryId: '5.7',
    title: 'Resumen de continuidad entre profesionales',
    description: 'Nota de traspaso estructurado cuando el paciente cambia de kinesiólogo o sede dentro de la institución.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.7 Continuidad',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía flujo de handover / pase de caso entre profesionales tratantes.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Emitido', 'Recibido por Nuevo Tratante'],
    fields: [
      F_TEXT('receivingClinician', 'Profesional receptor', 'Lic. ...', true),
      F_TEXT('receivingBranch', 'Sede destino', 'Sede Central / Anexo Norte'),
      F_AREA('handoverSummary', 'Estado actual, última carga tolerada y precauciones', 'Evolución favorable Fase 3; vigilar carga excéntrica...', true, true),
    ],
  },
  {
    number: 66, code: 'AX-05-066', categoryId: '5.7',
    title: 'Ficha de objetivos compartida con autorización',
    description: 'Vista simplificada de objetivos de recuperación compartida con paciente, familia o entrenador bajo autorización explícita.',
    hostModuleId: 'portal_familias', hostTab: '5.7 Continuidad',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'FamiliesPortalModule no contaba con ficha de objetivos kinésicos compartida con consentimiento.',
    allowedRoles: FAMILY_VISIBLE_ROLES, privacyTier: 'family_authorized', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresMinorConsentCheck: true,
    workflowStates: ['Borrador', 'Autorizada y Compartida'],
    fields: [
      F_TEXT('sharedGoalsHeadline', 'Metas actuales en formato accesible', 'Recuperar apoyo completo y trote suave sin molestia', true),
      F_BOOL('authorizedForFamily', 'Autorizado por paciente / tutor para vista familiar', true),
      F_NUM('progressPct', 'Avance estimado hacia metas (%)', '%', 65),
    ],
  },
  {
    number: 67, code: 'AX-05-067', categoryId: '5.7',
    title: 'Control de sesiones utilizadas por plan',
    description: 'Contador de sesiones autorizadas vs. consumidas y restantes por cobertura o paquete institucional.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.7 Continuidad',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'KineInjuryCase contaba solo sesiones acumuladas totales (sessionsDone), sin tope ni saldo del plan.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    calculatorKind: 'sessions_utilization',
    workflowStates: ['Vigente con Saldo', 'Próximo a Agotar', 'Renovación Requerida'],
    fields: [
      F_TEXT('planOrCoverage', 'Plan / Cobertura / Paquete', 'Plan Rehabilitación 10 sesiones', true),
      F_NUM('authorizedSessions', 'Sesiones autorizadas', 'ses', 10, true),
      F_NUM('usedSessions', 'Sesiones consumidas', 'ses', 7, true),
    ],
  },
  {
    number: 68, code: 'AX-05-068', categoryId: '5.7',
    title: 'Flujo de cierre de tratamiento',
    description: 'Cierre formal del episodio kinésico por alta funcional, derivación o baja voluntaria con checklist completo.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.7 Continuidad',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludClinicalMedicalTab permitía pasar a Alta Deportiva sin flujo de cierre formal ni verificación de documentación.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'treating_clinician_scoped',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['En Cierre', 'Cerrado (Bloqueada)'],
    fields: [
      F_SEL('closureReason', 'Motivo de cierre', ['Alta funcional / deportiva cumplida', 'Derivación a otra especialidad', 'Finalización de plan / traslado', 'Alta voluntaria / abandono']),
      F_AREA('closureSummary', 'Síntesis de cierre y recomendaciones preventivas', 'Egresa con simetría >= 90% y rutina preventiva 2x/sem.', true),
      F_BOOL('postDischargeScheduled', 'Seguimiento post alta agendado', true),
    ],
  },
  {
    number: 69, code: 'AX-05-069', categoryId: '5.7',
    title: 'Encuesta de experiencia del paciente',
    description: 'Valoración confidencial del paciente sobre trato, claridad de indicaciones, puntualidad y comodidad del servicio.',
    hostModuleId: 'portal_deportista', hostTab: '5.7 Continuidad',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'EncuestasModule es genérico; faltaba encuesta de experiencia asistencial en kinesiología.',
    allowedRoles: PATIENT_VISIBLE_ROLES, privacyTier: 'patient_shared', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Enviada', 'Consolidada en Calidad'],
    fields: [
      F_NUM('clarityRating', 'Claridad de indicaciones (1-5)', '/5', 5, true),
      F_NUM('attentionRating', 'Trato y puntualidad (1-5)', '/5', 5, true),
      F_AREA('patientFeedback', 'Sugerencias de mejora del servicio', 'Excelente acompañamiento en la recuperación.'),
    ],
  },
  {
    number: 70, code: 'AX-05-070', categoryId: '5.7',
    title: 'Seguimiento de recomendación post alta',
    description: 'Control programado a los 15/30 días del alta para verificar mantenimiento de hábitos preventivos y ausencia de recaída.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.7 Continuidad',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía seguimiento post alta en kinesiología.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'patient_shared', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Programado', 'Contactado Sin Recaída', 'Requiere Reevaluación'],
    fields: [
      F_DATE('followUpDateISO', 'Fecha de control post alta', true),
      F_BOOL('preventiveRoutineMaintained', 'Mantiene rutina preventiva indicada', true),
      F_NUM('currentDiscomfort', 'Molestia actual en actividad (0-10)', '/10', 0),
    ],
  },

  // =========================================================================
  // 5.8 DOCUMENTACIÓN CLÍNICA PROTEGIDA (071-080)
  // =========================================================================
  {
    number: 71, code: 'AX-05-071', categoryId: '5.8',
    title: 'Plantillas privadas de evolución diaria',
    description: 'Plantillas SOAP/funcionales de acceso exclusivo para profesionales de salud habilitados (ocultas a entrenadores y socios).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'treatmentNotes en SaludClinicalMedicalTab era un textarea sin plantilla privada ni cifrado lógico de rol.',
    allowedRoles: HEALTH_ROLES, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['Borrador', 'Firmada', 'Cerrada (Bloqueada)'],
    fields: [
      F_TEXT('subjectiveReport', 'S — Referido por paciente en sesión', 'Refiere buena tolerancia al ejercicio domiciliario...', true, true),
      F_TEXT('objectiveObservation', 'O — Observación clínica y mediciones', 'Sin edema; ROM activo completo indoloro...', true, true),
      F_AREA('interventionPlan', 'A/P — Intervención realizada y pauta siguiente', 'Terapia manual + fuerza excéntrica progresiva...', true, true),
    ],
  },
  {
    number: 72, code: 'AX-05-072', categoryId: '5.8',
    title: 'Notas clínicas con control de versiones',
    description: 'Historial inmutable de versiones de cada nota clínica conservando autor, timestamp y resumen diferencial.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'SaludClinicalMedicalTab sobrescribía treatmentNotes sin guardar versiones anteriores.',
    allowedRoles: HEALTH_ROLES, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'treating_clinician_scoped',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['v1 Activa', 'Nueva Versión Guardada', 'Cerrada (Bloqueada)'],
    fields: [
      F_TEXT('noteTitle', 'Título de nota clínica', 'Evolución Clínica Semanal', true, true),
      F_AREA('noteBody', 'Contenido clínico de la versión actual', 'Detalle clínico reservado...', true, true),
      F_TEXT('versionChangeSummary', 'Motivo de actualización de versión', 'Actualización tras reevaluación de carga'),
    ],
  },
  {
    number: 73, code: 'AX-05-073', categoryId: '5.8',
    title: 'Adjunto seguro de informes externos',
    description: 'Metadatos y vínculo seguro (https o Storage institucional, prohibiendo data:/javascript:) de ecografías, RMN o informes médicos.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.8 Documentación',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SportsScienceModules adjunta media genérica sin restricción clínica estricta ni validación de tipo de informe externo.',
    allowedRoles: HEALTH_ROLES, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Adjuntado', 'Verificado por Profesional', 'Archivado'],
    fields: [
      F_SEL('reportKind', 'Tipo de informe externo', ['Informe de Imagenología (Eco/RMN/Rx)', 'Resumen Médico / Quirúrgico', 'Epicrisis / Derivación', 'Estudio Biomecánico Externo']),
      F_TEXT('issuingCenter', 'Centro / Profesional emisor', 'Centro Diagnóstico...', true),
      F_TEXT('secureAttachmentUrl', 'URL segura / Referencia Storage (https://)', 'https://storage.athlonix.local/docs/...', true, true),
      F_AREA('clinicalSynthesis', 'Síntesis relevante para rehabilitación', 'Hallazgo relevante para resguardo funcional...', false, true),
    ],
  },
  {
    number: 74, code: 'AX-05-074', categoryId: '5.8',
    title: 'Registro de acceso a ficha kinésica',
    description: 'Bitácora de auditoría que registra cada apertura, lectura, modificación o exportación de la ficha kinésica protegida.',
    hostModuleId: 'auditoria', hostTab: '5.8 Documentación',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SportProContext.logAudit registra escrituras generales, pero no trazaba lecturas/accesos a fichas clínicas.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    workflowStates: ['Registrado (Inmutable)', 'Auditado'],
    fields: [
      F_TEXT('accessedRecordId', 'ID de ficha accedida', 'dev_st5_...', true),
      F_SEL('accessAction', 'Acción auditada', ['Lectura ficha clínica', 'Descarga/Exportación minimizada', 'Corrección enmienda', 'Intento bloqueado por permisos']),
      F_TEXT('accessPurpose', 'Motivo asistencial / auditoría', 'Control evolutivo programado', true),
    ],
  },
  {
    number: 75, code: 'AX-05-075', categoryId: '5.8',
    title: 'Exportación clínica con datos minimizados',
    description: 'Generación de reporte CSV/PDF omitiendo DNI completo, domicilio, contactos personales y notas privadas no autorizadas.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'exportSaludModuleCSV exportaba DNI y alergias en claro sin minimización ni enmascaramiento.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    supportsMinimizedExport: true,
    workflowStates: ['Listo para Exportar', 'Exportado Minimizado'],
    fields: [
      F_SEL('exportAudience', 'Destinatario de la exportación', ['Interconsulta profesional (con iniciales)', 'Resumen operativo staff (sin datos clínicos)', 'Constancia para paciente/familia']),
      F_BOOL('maskIdentifiers', 'Enmascarar DNI / contacto y omitir domicilio', true),
      F_BOOL('stripPrivateNotes', 'Excluir notas clínicas privadas del archivo', true),
    ],
  },
  {
    number: 76, code: 'AX-05-076', categoryId: '5.8',
    title: 'Constancia de comprensión de ejercicios domiciliarios',
    description: 'Confirmación expresa del paciente o responsable legal de haber comprendido la ejecución y señales de pausa domiciliaria.',
    hostModuleId: 'portal_deportista', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía constancia trazable de comprensión de pautas domiciliarias.',
    allowedRoles: FAMILY_VISIBLE_ROLES, privacyTier: 'family_authorized', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresMinorConsentCheck: true,
    workflowStates: ['Pendiente Confirmación', 'Comprensión Confirmada'],
    fields: [
      F_BOOL('understoodExecution', 'Comprendo técnica, dosis y pausas de los ejercicios', true),
      F_BOOL('understoodStopRule', 'Comprendo cuándo detenerme y avisar al profesional', true),
      F_TEXT('confirmedByName', 'Nombre de quien confirma (paciente o tutor)', 'Nombre y apellido', true),
    ],
  },
  {
    number: 77, code: 'AX-05-077', categoryId: '5.8',
    title: 'Bloqueo de edición tras cierre de nota',
    description: 'Inmutabilidad efectiva de notas cerradas y firmadas: impide sobrescritura directa tanto en UI como en servidor y Firestore.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Las notas kinésicas podían editarse indefinidamente sin estado de cierre ni bloqueo.',
    allowedRoles: HEALTH_ROLES, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'treating_clinician_scoped',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['Abierta', 'Cerrada (Bloqueada)'],
    fields: [
      F_TEXT('noteRef', 'Nota a cerrar y bloquear', 'Evolución Sesión #6', true, true),
      F_AREA('finalContent', 'Contenido definitivo previo al cierre', 'Registro definitivo validado por profesional tratante.', true, true),
      F_BOOL('lockImmediately', 'Bloquear edición al guardar', true),
    ],
  },
  {
    number: 78, code: 'AX-05-078', categoryId: '5.8',
    title: 'Permisos por profesional tratante',
    description: 'Restricción adicional de lectura/edición clínica por profesional tratante asignado y co-tratantes autorizados.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'Solo existía permiso general por rol, sin lista de profesional tratante asignado por ficha.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'treating_clinician_scoped',
    requiresHealthAuthor: true,
    workflowStates: ['Asignado', 'Co-tratantes Configurados'],
    fields: [
      F_TEXT('treatingClinicianUid', 'UID / Identificador del tratante principal', 'dev_kine_1', true),
      F_TEXT('treatingClinicianName', 'Profesional tratante principal', 'Lic. Sofía Martínez', true),
      F_TEXT('authorizedCoClinicians', 'Co-tratantes autorizados (separados por coma)', 'dev_med_1'),
      F_BOOL('restrictToAssignedTeam', 'Restringir notas privadas solo al equipo tratante asignado', true),
    ],
  },
  {
    number: 79, code: 'AX-05-079', categoryId: '5.8',
    title: 'Reglas de retención documental configurables',
    description: 'Configuración institucional de años de conservación legal (mínimo para menores hasta mayoría de edad + plazo legal) y archivo.',
    hostModuleId: 'documentos', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existían políticas de retención temporal ni fecha calculada de conservación para documentación clínica.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    calculatorKind: 'retention_deadline',
    workflowStates: ['Política Activa', 'En Custodia Legal', 'Apto para Archivo'],
    fields: [
      F_SEL('documentClass', 'Categoría documental', ['Historia clínica kinésica adultos', 'Historia clínica menores de edad', 'Consentimientos informados', 'Informes de alta']),
      F_NUM('retentionYears', 'Plazo de retención configurado', 'años', 10, true),
      F_BOOL('autoExtendForMinors', 'Extender automáticamente hasta mayoría de edad + plazo legal', true),
    ],
  },
  {
    number: 80, code: 'AX-05-080', categoryId: '5.8',
    title: 'Trazabilidad de correcciones clínicas',
    description: 'Enmiendas aditivas obligatorias para notas cerradas, conservando versión original intacta, motivo, autor y timestamp.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.8 Documentación',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía mecanismo aditivo de corrección clínica sobre notas bloqueadas.',
    allowedRoles: HEALTH_ROLES, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'treating_clinician_scoped',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['Enmienda Registrada', 'Auditada'],
    fields: [
      F_TEXT('targetLockedNoteId', 'ID de nota cerrada referenciada', 'dev_st5_note_1', true),
      F_TEXT('correctionReason', 'Motivo formal de la enmienda', 'Aclaración de lateralidad en medición ROM', true),
      F_AREA('addendumText', 'Texto aditivo de corrección (no borra el original)', 'Se aclara que la medición de 122° corresponde a rodilla derecha.', true, true),
    ],
  },

  // =========================================================================
  // 5.9 COORDINACIÓN INTERDISCIPLINARIA (081-090)
  // =========================================================================
  {
    number: 81, code: 'AX-05-081', categoryId: '5.9',
    title: 'Derivación estructurada a médico tratante',
    description: 'Envío reservado de interconsulta al médico del club o tratante externo ante evolución atípica o signos de alarma.',
    hostModuleId: 'ficha_medica', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía flujo estructurado de derivación desde Kinesiología hacia Ficha Médica.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Derivación Enviada', 'Recibida por Médico', 'Respondida'],
    fields: [
      F_TEXT('targetPhysicianName', 'Médico destinatario', 'Dr. Alejandro Gómez (Deportólogo)', true),
      F_SEL('urgencyLevel', 'Prioridad clínica', ['Programada (control)', 'Prioritaria (48h)', 'Inmediata (evaluación médica hoy)']),
      F_AREA('clinicalReason', 'Motivo objetivo de la derivación', 'Persistencia de derrame y molestia focal tras 10 días de descarga.', true, true),
    ],
  },
  {
    number: 82, code: 'AX-05-082', categoryId: '5.9',
    title: 'Consulta autorizada a preparador físico',
    description: 'Canal operativo de consulta/coordinación con PF exponiendo únicamente capacidades, volúmenes y restricciones no clínicas.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage4 AX-04-096 cubre el lado PF; aquí se implementa la consulta autorizada originada desde Kinesiología con privacidad garantizada.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Consulta Enviada', 'Acordado con PF'],
    fields: [
      F_TEXT('pfRecipientName', 'Preparador Físico destinatario', 'Prof. Matías Rojas', true),
      F_AREA('loadAdaptationQuery', 'Consulta / pauta de carga no-clínica', '¿Podemos integrar tren superior y bicicleta aeróbica RPE <= 6 en paralelo?', true),
      F_TEXT('contraindicatedZones', 'Restricciones visibles', 'Sin impacto ni flexión profunda bajo carga'),
    ],
  },
  {
    number: 83, code: 'AX-05-083', categoryId: '5.9',
    title: 'Informe funcional para entrenador',
    description: 'Reporte semafórico de disponibilidad en cancha, minutos sugeridos y tareas permitidas sin revelar historia clínica.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage3 AX-03-084 cubre recepción en DT; faltaba generador de informe funcional desde Kinesiología sin exposición clínica.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    supportsMinimizedExport: true,
    workflowStates: ['Emitido para DT', 'Confirmado por DT'],
    fields: [
      F_SEL('fieldAvailability', 'Estado funcional en campo', ['Solo gimnasio / diferenciado', 'Campo sin contacto', 'Práctica parcial con restricciones', 'Apto entrenamiento completo']),
      F_NUM('suggestedMaxMinutes', 'Tope de minutos sugerido', 'min', 30),
      F_AREA('coachOperationalNote', 'Indicaciones operativas para el entrenador (cero diagnóstico)', 'Habilitado para rondos y pases; evitar sprints > 80% y bloqueos.', true),
    ],
  },
  {
    number: 84, code: 'AX-05-084', categoryId: '5.9',
    title: 'Solicitud de evaluación nutricional',
    description: 'Derivación interna al área de Nutrición para acompañamiento de composición corporal, hidratación o recuperación tisular.',
    hostModuleId: 'nutricion', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SaludLabBiometricsTab gestiona planes nutricionales pero no existía solicitud formal desde rehabilitación.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Solicitada', 'En Evaluación Nutricional', 'Validada Nutricionista'],
    fields: [
      F_SEL('nutritionSupportGoal', 'Objetivo de derivación', ['Soporte recuperación tisular y masa magra', 'Control peso durante reposo relativo', 'Hidratación en readaptación']),
      F_AREA('kineContextNote', 'Contexto funcional para Nutrición (sin dietas automáticas)', 'Descenso temporal de gasto energético por reducción de carrera.', true),
      F_BOOL('requiresAllergyReview', 'Revisar fuente y validación de alergias declaradas', true),
    ],
  },
  {
    number: 85, code: 'AX-05-085', categoryId: '5.9',
    title: 'Coordinación con apoyo psicológico',
    description: 'Interconsulta reservada a Psicología Deportiva por ansiedad de re-lesión, baja adherencia o estrés prolongado de lesión.',
    hostModuleId: 'psicologia_deportiva', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'SaludLoadTelemetryTab registra check-in mental sin circuito reservado de coordinación con Kinesiología.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true,
    workflowStates: ['Derivado Reservado', 'En Acompañamiento', 'Coordinado'],
    fields: [
      F_SEL('psychFocus', 'Foco de acompañamiento', ['Confianza pre-retorno (miedo a re-lesión)', 'Adherencia en lesión de larga duración', 'Manejo de ansiedad competitiva']),
      F_AREA('reservedCoordinationNote', 'Nota reservada entre profesionales de salud', 'Manifiesta inseguridad ante primeros cambios de dirección.', true, true),
    ],
  },
  {
    number: 86, code: 'AX-05-086', categoryId: '5.9',
    title: 'Reunión de caso entre equipo de salud',
    description: 'Ateneo clínico reservado exclusivamente a profesionales de salud (médicos, kinesiólogos, nutricionistas y psicólogos).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía registro de ateneo reservado exclusivo para el área de salud.',
    allowedRoles: HEALTH_ROLES, privacyTier: 'clinical_restricted', clinicalProtectionLevel: 'strict_health_only',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['Ateneo Registrado', 'Acuerdo Salud Cerrado'],
    fields: [
      F_DATE('caseMeetingDateISO', 'Fecha del ateneo clínico', true),
      F_TEXT('healthAttendees', 'Profesionales de salud participantes', 'Kinesiólogo, Médico, Nutricionista, Psicólogo', true),
      F_AREA('clinicalCaseMinutes', 'Síntesis reservada del equipo de salud', 'Discusión integrada de tiempos biológicos y cargas...', true, true),
    ],
  },
  {
    number: 87, code: 'AX-05-087', categoryId: '5.9',
    title: 'Plan compartido de restricciones funcionales',
    description: 'Tabla unificada de semáforos funcionales (qué puede y qué no puede hacer hoy el deportista) visible a todo el staff.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Stage3 AX-03-085 y Stage4 AX-04-096 muestran restricciones; aquí se consolida la matriz operativa emitida por Kinesiología.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Publicado a Staff', 'Actualizado', 'Levantado'],
    fields: [
      F_TEXT('allowedActivities', 'Actividades habilitadas (Verde)', 'Gimnasio tren superior, bici, técnica lineal suave', true),
      F_TEXT('cautionActivities', 'Actividades condicionadas (Amarillo)', 'Trote continuo hasta 70% sin fatiga', true),
      F_TEXT('restrictedActivities', 'Actividades restringidas (Rojo)', 'Contacto físico, saltos máximos y COD > 90°', true),
      F_DATE('validUntilISO', 'Vigencia hasta próximo control', true),
    ],
  },
  {
    number: 88, code: 'AX-05-088', categoryId: '5.9',
    title: 'Aviso de cambio de estado de rehabilitación',
    description: 'Notificación automática al cambiar de fase o condición de disponibilidad operativa (sin filtrar detalles clínicos).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'SportsScienceModules envía notificaciones genéricas; se estructura el aviso específico de cambio de estado RTP.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Emitido', 'Recibido por Áreas'],
    fields: [
      F_SEL('previousRtpState', 'Estado previo', ['Reposo / Fase 1', 'Fase 2 Gimnasio', 'Fase 3 Readaptación', 'Reintegro Parcial']),
      F_SEL('newRtpState', 'Nuevo estado operativo', ['Fase 2 Gimnasio', 'Fase 3 Readaptación', 'Reintegro Parcial', 'Alta Deportiva']),
      F_TEXT('publicNonClinicalNotice', 'Mensaje operativo para áreas vinculadas', 'Habilitado pasaje a Readaptación en campo sin contacto.', true),
    ],
  },
  {
    number: 89, code: 'AX-05-089', categoryId: '5.9',
    title: 'Registro de recomendaciones cruzadas',
    description: 'Aportes bidireccionales entre Kinesiología, PF, Nutrición, Psicología y Entrenadores vinculados al mismo episodio.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía hilo estructurado de recomendaciones cruzadas por episodio.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    workflowStates: ['Registrada', 'Adoptada en Plan'],
    fields: [
      F_SEL('originArea', 'Área emisora', ['Kinesiología', 'Medicina', 'Preparación Física', 'Nutrición', 'Psicología', 'Cuerpo Técnico']),
      F_SEL('targetArea', 'Área receptora', ['Preparación Física', 'Kinesiología', 'Cuerpo Técnico', 'Nutrición', 'Psicología']),
      F_AREA('recommendationText', 'Recomendación operativa concreta', 'Priorizar trabajo isométrico de entrada antes de bloque técnico.', true),
    ],
  },
  {
    number: 90, code: 'AX-05-090', categoryId: '5.9',
    title: 'Cierre interdisciplinario de episodio',
    description: 'Validación conjunta final de Kinesiología, Salud y Preparación Física cerrando el episodio y pasando a prevención.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.9 Interdisciplina',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía cierre coordinado multi-área de episodio kinésico.',
    allowedRoles: INTERDISCIPLINARY_ROLES, privacyTier: 'interdisciplinary_functional', clinicalProtectionLevel: 'non_clinical_functional_only',
    requiresHealthAuthor: true, supportsLocking: true,
    workflowStates: ['Pendiente Firmas', 'Cerrado (Bloqueada)'],
    fields: [
      F_BOOL('kineSignedOff', 'Visto bueno Kinesiología', true),
      F_BOOL('pfSignedOff', 'Visto bueno Preparación Física', false),
      F_BOOL('coachNotified', 'Cuerpo Técnico / Dirección notificados', false),
      F_AREA('preventiveContinuityNote', 'Pauta preventiva post-episodio', 'Mantener rutina preventiva 2x/semana en calentamiento.', true),
    ],
  },

  // =========================================================================
  // 5.10 CALIDAD Y GESTIÓN DEL SERVICIO (091-100)
  // =========================================================================
  {
    number: 91, code: 'AX-05-091', categoryId: '5.10',
    title: 'Control de ocupación de boxes de tratamiento',
    description: 'Monitoreo por sede, turno y franja horaria de la ocupación de boxes y consultorios de kinesiología.',
    hostModuleId: 'instalaciones', hostTab: '5.10 Gestión',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Instalaciones gestiona canchas y gimnasio; faltaba control específico de ocupación de boxes kinésicos.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Disponible', 'Ocupado', 'En Higienización'],
    fields: [
      F_TEXT('boxName', 'Identificación de box / consultorio', 'Box Kine 1', true),
      F_NUM('slotsBookedToday', 'Turnos ocupados hoy', 'turnos', 8, true),
      F_NUM('slotsCapacityToday', 'Capacidad diaria del box', 'turnos', 10, true),
      F_SEL('boxStatus', 'Estado operativo actual', ['Disponible', 'Ocupado en atención', 'Higienización / Preparación', 'Fuera de servicio']),
    ],
  },
  {
    number: 92, code: 'AX-05-092', categoryId: '5.10',
    title: 'Disponibilidad de camillas y equipos',
    description: 'Inventario en tiempo real de camillas, electroterapia, láser, ultrasonido, compresores y material de readaptación.',
    hostModuleId: 'inventario', hostTab: '5.10 Gestión',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'FacilitiesAndGymModules controla máquinas de gimnasio e inventario general, sin stock específico de equipos terapéuticos.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Operativo', 'En Uso', 'Reservado', 'En Revisión'],
    fields: [
      F_TEXT('equipmentName', 'Camilla o equipo terapéutico', 'Camilla Hidráulica #2 / Magnetoterapia', true),
      F_NUM('unitsAvailable', 'Unidades operativas', 'u', 3, true),
      F_NUM('unitsTotal', 'Dotación total', 'u', 4, true),
      F_TEXT('assignedArea', 'Ubicación / Sede', 'Consultorio Central'),
    ],
  },
  {
    number: 93, code: 'AX-05-093', categoryId: '5.10',
    title: 'Mantenimiento de dispositivos terapéuticos',
    description: 'Calendario de calibración, seguridad eléctrica, tapizado y mantenimiento preventivo/correctivo de aparatología.',
    hostModuleId: 'mantenimiento', hostTab: '5.10 Gestión',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'FacilitiesAndGymModules maneja maintenanceTickets genéricos; se incorpora mantenimiento biomédico/terapéutico con calibración.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Calibrado Vigente', 'Mantenimiento Programado', 'En Taller / Bloqueado'],
    fields: [
      F_TEXT('deviceCode', 'Código / Nombre del dispositivo', 'DEV-US-01 · Ultrasonido Terapéutico', true),
      F_SEL('maintenanceType', 'Tipo de tarea', ['Calibración periódica', 'Control eléctrico / seguridad', 'Limpieza profunda / tapizado', 'Reparación correctiva']),
      F_DATE('nextDueDateISO', 'Próximo vencimiento de control', true),
      F_BOOL('safeForClinicalUse', 'Apto para uso asistencial', true),
    ],
  },
  {
    number: 94, code: 'AX-05-094', categoryId: '5.10',
    title: 'Indicador de intervalo entre evaluación inicial y primera sesión',
    description: 'Cálculo determinístico de días de espera entre ingreso/evaluación inicial y el inicio efectivo del tratamiento.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.10 Gestión',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía KPI de demora entre evaluación inicial y primera sesión.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    calculatorKind: 'service_interval_days',
    workflowStates: ['Calculado', 'En Meta SLA', 'Demora Excedida'],
    fields: [
      F_DATE('initialEvalDateISO', 'Fecha evaluación inicial', true),
      F_DATE('firstSessionDateISO', 'Fecha primera sesión efectiva', true),
      F_NUM('slaMaxDays', 'Meta institucional máxima (días)', 'días', 3, true),
    ],
  },
  {
    number: 95, code: 'AX-05-095', categoryId: '5.10',
    title: 'Indicador de continuidad de sesiones',
    description: 'Cálculo de tasa de continuidad (% de sesiones completadas sobre programadas sin interrupción > 10 días).',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.10 Gestión',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía indicador de adherencia/continuidad del servicio de kinesiología.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    calculatorKind: 'service_continuity_rate',
    workflowStates: ['Calculado', 'Continuidad Alta', 'Alerta Deserción'],
    fields: [
      F_NUM('scheduledSessionsCount', 'Sesiones programadas en período', 'ses', 40, true),
      F_NUM('completedSessionsCount', 'Sesiones efectivamente realizadas', 'ses', 36, true),
      F_NUM('dropoutsCount', 'Cortes sin reprogramar', 'casos', 1),
    ],
  },
  {
    number: 96, code: 'AX-05-096', categoryId: '5.10',
    title: 'Análisis de cancelaciones por motivo',
    description: 'Clasificación cuantitativa de cancelaciones (clima, competencia, horario, síntoma, administrativo) para gestión operativa.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.10 Gestión',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía desglose estadístico de motivos de cancelación en kinesiología.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Consolidado', 'Acción Aplicada'],
    fields: [
      F_SEL('cancellationCategory', 'Motivo predominante', ['Competencia / Viaje plantel', 'Síntoma / Intercurrencia médica', 'Ausencia sin aviso', 'Conflicto horario / estudio', 'Reprogramación de sala']),
      F_NUM('cancelledCount', 'Cantidad de cancelaciones en período', 'turnos', 4, true),
      F_TEXT('mitigationAction', 'Acción operativa sugerida', 'Confirmación 24h antes vía Portal'),
    ],
  },
  {
    number: 97, code: 'AX-05-097', categoryId: '5.10',
    title: 'Control de documentación pendiente',
    description: 'Semáforo operativo de legajos kinésicos a los que les falta consentimiento, derivación, cierre o consentimiento de menor.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.10 Gestión',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'AlertCenterModule detecta aptos vencidos generales; no auditaba documentación kinésica pendiente.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Con Pendientes', 'Regularizado'],
    fields: [
      F_SEL('missingDocType', 'Documentación pendiente detectada', ['Consentimiento evaluación física (AX-05-008)', 'Consentimiento menor responsable legal', 'Orden profesional derivante', 'Cierre de nota abierta', 'Constancia comprensión domiciliaria']),
      F_TEXT('responsibleAssignee', 'Responsable de seguimiento', 'Lic. Sofía Martínez', true),
      F_DATE('dueDateISO', 'Fecha límite de regularización', true),
    ],
  },
  {
    number: 98, code: 'AX-05-098', categoryId: '5.10',
    title: 'Plantillas de consentimiento por procedimiento',
    description: 'Repositorio versionado de textos de consentimiento por tipo de procedimiento físico con cláusula de menores y no-diagnóstico.',
    hostModuleId: 'documentos', hostTab: '5.10 Gestión',
    auditBaseline: 'PARCIAL',
    auditEvidence: 'Documentos genera constancias generales; faltaban plantillas por procedimiento kinésico.',
    allowedRoles: FAMILY_VISIBLE_ROLES, privacyTier: 'family_authorized', clinicalProtectionLevel: 'administrative_service',
    requiresMinorConsentCheck: true, supportsMinimizedExport: true,
    workflowStates: ['Vigente', 'Publicado a Familias', 'Archivado'],
    fields: [
      F_TEXT('templateCode', 'Código de plantilla', 'CONS-EVAL-FIS', true),
      F_TEXT('procedureTitle', 'Procedimiento cubierto', 'Evaluación Física Kinésica y Pruebas Funcionales', true),
      F_AREA('consentClauses', 'Texto informativo y cláusula de protección de menores', 'El procedimiento es físico funcional y requiere consentimiento expreso del responsable legal en menores.', true),
      F_BOOL('requiresGuardianSignature', 'Exige firma digital del responsable legal en menores', true),
    ],
  },
  {
    number: 99, code: 'AX-05-099', categoryId: '5.10',
    title: 'Evaluación interna de calidad asistencial',
    description: 'Auditoría periódica interna de cumplimiento de protocolos, completitud de fichas, tiempos y satisfacción sin exponer datos personales.',
    hostModuleId: 'kinesiologia_rtp', hostTab: '5.10 Gestión',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'No existía herramienta de autoevaluación de calidad asistencial del servicio de kinesiología.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    workflowStates: ['Evaluado', 'Plan de Mejora Activo', 'Cerrado'],
    fields: [
      F_TEXT('auditPeriod', 'Período evaluado', '2026-12', true),
      F_NUM('protocolCompliancePct', 'Cumplimiento de protocolos (%)', '%', 94, true),
      F_NUM('avgSatisfactionScore', 'Satisfacción promedio pacientes (1-5)', '/5', 4.8, true),
      F_AREA('qualityImprovementNotes', 'Acciones de mejora continua', 'Estandarizar control post-alta a 15 días en todas las sedes.'),
    ],
  },
  {
    number: 100, code: 'AX-05-100', categoryId: '5.10',
    title: 'Informe mensual del servicio de kinesiología',
    description: 'Resumen gerencial mensual agregado (episodios activos, altas, sesiones, continuidad, intervalo inicial y ocupación) con datos minimizados.',
    hostModuleId: 'reportes', hostTab: '5.10 Gestión',
    auditBaseline: 'FALTANTE',
    auditEvidence: 'ReportesModule no contaba con informe mensual agregado específico del servicio de kinesiología.',
    allowedRoles: HEALTH_AND_LEAD, privacyTier: 'service_operations', clinicalProtectionLevel: 'administrative_service',
    supportsMinimizedExport: true,
    workflowStates: ['Generado', 'Aprobado Dirección'],
    fields: [
      F_TEXT('reportMonth', 'Mes / Período (YYYY-MM)', '2026-12', true),
      F_NUM('activeEpisodesCount', 'Episodios activos en el mes', 'casos', 12, true),
      F_NUM('dischargesCount', 'Altas deportivas/funcionales logradas', 'altas', 5, true),
      F_NUM('sessionsDelivered', 'Total de sesiones brindadas', 'ses', 86, true),
      F_AREA('executiveSummary', 'Conclusiones agregadas del servicio (sin PII individual)', 'Continuidad > 90% y demora inicial <= 2 días.', true),
    ],
  },
];

export const ATHLONIX_STAGE5_CAPABILITIES: Ax05CapabilityProfile[] = RAW_AX05_SEEDS.map((raw) => {
  const catMeta = ATHLONIX_STAGE5_CATEGORIES.find((c) => c.id === raw.categoryId)!;
  return {
    id: `stage5_${raw.code.toLowerCase().replace(/-/g, '_')}`,
    number: raw.number,
    code: raw.code,
    categoryId: raw.categoryId,
    categoryName: catMeta.name,
    title: raw.title,
    description: raw.description,
    hostModuleId: raw.hostModuleId,
    hostTab: raw.hostTab,
    auditBaseline: raw.auditBaseline,
    auditEvidence: raw.auditEvidence,
    allowedRoles: raw.allowedRoles,
    privacyTier: raw.privacyTier,
    clinicalProtectionLevel: raw.clinicalProtectionLevel,
    requiresMinorConsentCheck: Boolean(raw.requiresMinorConsentCheck),
    requiresHealthAuthor: Boolean(raw.requiresHealthAuthor),
    supportsLocking: Boolean(raw.supportsLocking),
    supportsMinimizedExport: Boolean(raw.supportsMinimizedExport),
    supportsBatch: Boolean(raw.supportsBatch),
    calculatorKind: raw.calculatorKind || 'none',
    workflowStates: raw.workflowStates,
    fields: raw.fields,
  };
});

export function getStage5Capability(code: string): Ax05CapabilityProfile | undefined {
  return ATHLONIX_STAGE5_CAPABILITIES.find((c) => c.code === code);
}

export function getStage5AuditSummary(): {
  total: number;
  existente: number;
  parcial: number;
  faltante: number;
} {
  let existente = 0;
  let parcial = 0;
  let faltante = 0;
  for (const cap of ATHLONIX_STAGE5_CAPABILITIES) {
    if (cap.auditBaseline === 'EXISTENTE') existente += 1;
    else if (cap.auditBaseline === 'PARCIAL') parcial += 1;
    else faltante += 1;
  }
  return {
    total: ATHLONIX_STAGE5_CAPABILITIES.length,
    existente,
    parcial,
    faltante,
  };
}
