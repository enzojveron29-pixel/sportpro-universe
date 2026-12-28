import type { AuditClassification } from './athlonixOrgCatalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export type Ax06CategoryId =
  | '6.1'
  | '6.2'
  | '6.3'
  | '6.4'
  | '6.5'
  | '6.6'
  | '6.7'
  | '6.8'
  | '6.9'
  | '6.10';

export type Ax06PrivacyTier =
  | 'nutrition_clinical_private'
  | 'nutrition_clinical_team'
  | 'operational_food_allergies'
  | 'athlete_shared'
  | 'family_authorized'
  | 'service_operations';

export type Ax06ProtectionLevel =
  | 'strict_nutrition_clinical'
  | 'treating_nutritionist_scoped'
  | 'non_clinical_food_operations'
  | 'administrative_service';

export type Ax06CalculatorKind =
  | 'none'
  | 'energy_macro_estimate'
  | 'anthropometry_summary'
  | 'anthropometry_delta'
  | 'hydric_sweat_balance'
  | 'hydric_replacement_plan'
  | 'gi_tolerance_index'
  | 'adherence_period_delta'
  | 'energy_availability_screening'
  | 'menu_allergen_coverage'
  | 'sessions_utilization'
  | 'service_continuity_rate'
  | 'retention_deadline';

export interface Ax06FieldDef {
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

export interface Ax06CategoryMeta {
  id: Ax06CategoryId;
  name: string;
  description: string;
  primaryHostModuleId: string;
  accentColor: string;
}

export interface Ax06CapabilityProfile {
  id: string;
  number: number;
  code: string;
  categoryId: Ax06CategoryId;
  categoryName: string;
  title: string;
  description: string;
  hostModuleId: string;
  hostTab: string;
  auditBaseline: AuditClassification;
  auditEvidence: string;
  allowedRoles: SportProRole[];
  privacyTier: Ax06PrivacyTier;
  protectionLevel: Ax06ProtectionLevel;
  requiresMinorConsentCheck: boolean;
  requiresNutritionClinicalAuthor: boolean;
  requiresSourceAndValidationNotice: boolean;
  supportsLocking: boolean;
  supportsMinimizedExport: boolean;
  supportsBatch: boolean;
  calculatorKind: Ax06CalculatorKind;
  workflowStates: string[];
  fields: Ax06FieldDef[];
}

export interface Stage6MealTemplatePreset {
  id: string;
  title: string;
  scenario: 'Entrenamiento Estándar' | 'Doble Turno' | 'Descanso / Descarga' | 'Pre-Competencia' | 'Vegetariano / Basado en Plantas';
  meals: Array<{
    slot: string;
    time: string;
    exampleFoods: string;
    approxKcal: number;
    proteinG: number;
    carbsG: number;
    fatsG: number;
  }>;
  source: string;
  estimationNotice: string;
  validationNote: string;
}

export interface Stage6FoodSubstitutionItem {
  id: string;
  group: 'Proteínas' | 'Carbohidratos' | 'Grasas Saludables' | 'Hidratación / Electrolitos' | 'Sin TACC / Alergia';
  originalFood: string;
  originalServing: string;
  substituteFood: string;
  substituteServing: string;
  nutrientParityNote: string;
  allergenTag: string;
  source: string;
}

export interface Stage6HydrationClimateGuideline {
  id: string;
  wbgtBand: string;
  intakeRangeMlHr: string;
  sodiumRangeMgL: string;
  breakIntervalMin: number;
  source: string;
}

export interface Stage6EducationResource {
  id: string;
  code: string;
  title: string;
  topic: string;
  audience: 'Deportistas' | 'Familias' | 'Staff Cocina / Comedor';
  summary: string;
  source: string;
}

export interface Stage6ConsentTemplate {
  id: string;
  title: string;
  scope: string;
  requiresGuardianForMinor: boolean;
  legalText: string;
}

const LEADERSHIP_ROLES: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const HEALTH_ROLES: SportProRole[] = ['Nutricionista', 'Fisioterapeuta'];
const COACH_PF_ROLES: SportProRole[] = ['Preparador Físico', 'Director Técnico (DT)', 'Entrenador', 'Profesor'];
const HEALTH_AND_LEAD: SportProRole[] = [...LEADERSHIP_ROLES, ...HEALTH_ROLES];
const INTERDISCIPLINARY_ROLES: SportProRole[] = [...HEALTH_AND_LEAD, ...COACH_PF_ROLES];
const KITCHEN_OPS_ROLES: SportProRole[] = [...INTERDISCIPLINARY_ROLES, 'Usuario general'];
const ATHLETE_VISIBLE_ROLES: SportProRole[] = [...INTERDISCIPLINARY_ROLES, 'Atleta/Deportista', 'Alumno'];
const FAMILY_VISIBLE_ROLES: SportProRole[] = [...ATHLETE_VISIBLE_ROLES, 'Usuario general'];

export const STAGE6_STANDARD_FOOD_SOURCES: string[] = [
  'Tablas de Composición de Alimentos ARGENFOODS (UNLu)',
  'USDA FoodData Central (Referencia estándar)',
  'Guías Alimentarias para la Población Argentina (GAPA - MSAL)',
  'Consenso COI / AIS Nutrición Deportiva (Referencia orientativa)',
  'Declaración directa de paciente / tutor + Etiqueta declarada del fabricante',
];

export const STAGE6_MEAL_TEMPLATES: Stage6MealTemplatePreset[] = [
  {
    id: 'tpl_std',
    title: 'Jornada de Entrenamiento Único (Referencia Orientativa)',
    scenario: 'Entrenamiento Estándar',
    meals: [
      { slot: 'Desayuno', time: '07:30', exampleFoods: 'Avena cocida + leche o bebida fortificada + banana + 2 huevos', approxKcal: 540, proteinG: 26, carbsG: 72, fatsG: 16 },
      { slot: 'Colación Media Mañana', time: '10:30', exampleFoods: 'Yogur natural + puñado de nueces + fruta de estación', approxKcal: 280, proteinG: 12, carbsG: 30, fatsG: 12 },
      { slot: 'Almuerzo', time: '13:00', exampleFoods: 'Pechuga grillada + arroz yamaní + vegetales mixtos + oliva', approxKcal: 680, proteinG: 44, carbsG: 78, fatsG: 20 },
      { slot: 'Merienda Pre-Entreno', time: '16:30', exampleFoods: 'Tostadas integrales + queso untable descremado + mermelada + infusión', approxKcal: 360, proteinG: 14, carbsG: 56, fatsG: 8 },
      { slot: 'Cena Recuperación', time: '21:00', exampleFoods: 'Filet de merluza / legumbres + batata al horno + ensalada verde', approxKcal: 620, proteinG: 38, carbsG: 68, fatsG: 19 },
    ],
    source: 'ARGENFOODS (UNLu) + Guías GAPA — Estimación orientativa de catálogo',
    estimationNotice: 'Valores energéticos y de macronutrientes estimativos sujetos a revisión individual por Nutricionista matriculado.',
    validationNote: 'No constituye dieta terapéutica automática. Validar alergias declaradas antes de publicar.',
  },
  {
    id: 'tpl_double',
    title: 'Esquema Doble Turno / Alta Demanda Energética',
    scenario: 'Doble Turno',
    meals: [
      { slot: 'Desayuno Pre-Turno 1', time: '07:00', exampleFoods: 'Pan masa madre + miel + clara/huevo revuelto + jugo diluido', approxKcal: 580, proteinG: 24, carbsG: 86, fatsG: 14 },
      { slot: 'Recuperación Entre Turnos', time: '10:45', exampleFoods: 'Leche chocolatada o batido lácteo/soja + banana madura', approxKcal: 380, proteinG: 18, carbsG: 62, fatsG: 6 },
      { slot: 'Almuerzo Central', time: '13:15', exampleFoods: 'Pastas al dente + salsa fileto magra + pollo desmenuzado + fruta', approxKcal: 820, proteinG: 46, carbsG: 118, fatsG: 16 },
      { slot: 'Merienda Pre-Turno 2', time: '16:45', exampleFoods: 'Barras de cereales caseras (sin frutos secos si alergia) + manzana', approxKcal: 340, proteinG: 9, carbsG: 64, fatsG: 5 },
      { slot: 'Cena Repletiva', time: '21:15', exampleFoods: 'Carne magra / tofu + puré de papa/zapallo + vegetales cocidos', approxKcal: 740, proteinG: 44, carbsG: 84, fatsG: 22 },
    ],
    source: 'Consenso COI Nutrición Deportiva + USDA FoodData Central',
    estimationNotice: 'Cálculo de referencia según gasto estimado de doble sesión; requiere ajuste presencial del profesional.',
    validationNote: 'Requiere validación por Lic. en Nutrición antes de asignación a menores.',
  },
  {
    id: 'tpl_precomp',
    title: 'Ventana Pre-Competencia (Baja Fibra / Alta Digestibilidad)',
    scenario: 'Pre-Competencia',
    meals: [
      { slot: 'Comida 3-4h Previas', time: '11:30', exampleFoods: 'Arroz blanco o fideos simples + pechuga sin piel + compota/banana', approxKcal: 610, proteinG: 32, carbsG: 102, fatsG: 7 },
      { slot: 'Snack 60-90 min Previos', time: '14:15', exampleFoods: 'Pan blanco + dulce de membrillo o gel isotónico conocido tolerado', approxKcal: 210, proteinG: 4, carbsG: 46, fatsG: 1 },
      { slot: 'Entretiempo / Pausa', time: '16:15', exampleFoods: 'Bebida isotónica 6% CHO o gajos de naranja + agua fresca', approxKcal: 120, proteinG: 0, carbsG: 30, fatsG: 0 },
      { slot: 'Post-Partido Inmediato', time: '17:45', exampleFoods: 'Yogur bebible o sándwich magro + hidratación 150% déficit', approxKcal: 420, proteinG: 22, carbsG: 66, fatsG: 7 },
    ],
    source: 'Consenso AIS / FIFA / COI Nutrición de Competencia',
    estimationNotice: 'Guía estándar orientativa; probar siempre tolerancia GI en entrenamientos previos.',
    validationNote: 'Verificar historial de alergias e intolerancias declaradas antes de despacho en gira.',
  },
  {
    id: 'tpl_plant',
    title: 'Adaptación Basada en Plantas / Vegetariana Balanceada',
    scenario: 'Vegetariano / Basado en Plantas',
    meals: [
      { slot: 'Desayuno', time: '07:30', exampleFoods: 'Bebida de soja fortificada + avena + semillas chía + frutos rojos', approxKcal: 490, proteinG: 22, carbsG: 66, fatsG: 15 },
      { slot: 'Almuerzo', time: '13:00', exampleFoods: 'Bowl quinoa + garbanzos + tofu grillado + palta + limón (vitamina C)', approxKcal: 670, proteinG: 32, carbsG: 84, fatsG: 22 },
      { slot: 'Merienda', time: '17:00', exampleFoods: 'Pan integral + pasta de maní/girasol + banana', approxKcal: 390, proteinG: 14, carbsG: 54, fatsG: 13 },
      { slot: 'Cena', time: '21:00', exampleFoods: 'Lentejas guisadas suaves + arroz + calabaza asada', approxKcal: 600, proteinG: 28, carbsG: 88, fatsG: 12 },
    ],
    source: 'USDA FoodData Central + Guías Nutrición Deportiva Vegetariana',
    estimationNotice: 'Estimación orientativa de combinación proteica vegetal; micronutrientes (B12/hierro) sujetos a control médico.',
    validationNote: 'No reemplaza control clínico ni suplementación médica supervisada.',
  },
];

export const STAGE6_FOOD_SUBSTITUTIONS: Stage6FoodSubstitutionItem[] = [
  {
    id: 'sub_1',
    group: 'Carbohidratos',
    originalFood: 'Arroz blanco cocido',
    originalServing: '150 g cocidos (~42 g CHO)',
    substituteFood: 'Papa / Batata hervida',
    substituteServing: '210 g cocidos (~42 g CHO)',
    nutrientParityNote: 'Equivalencia aproximada de carbohidratos complejos y energía.',
    allergenTag: 'Libre de gluten natural (verificar contaminación cruzada)',
    source: 'ARGENFOODS (UNLu)',
  },
  {
    id: 'sub_2',
    group: 'Proteínas',
    originalFood: 'Pechuga de pollo grillada',
    originalServing: '120 g cocidos (~32 g Prot)',
    substituteFood: 'Tofu firme + lentejas cocidas',
    substituteServing: '140 g tofu + 120 g lentejas (~30 g Prot)',
    nutrientParityNote: 'Intercambio para menú vegetariano manteniendo aporte proteico similar.',
    allergenTag: 'Contiene soja (tofu)',
    source: 'USDA FoodData Central',
  },
  {
    id: 'sub_3',
    group: 'Sin TACC / Alergia',
    originalFood: 'Fideos de trigo al dente',
    originalServing: '180 g cocidos (~45 g CHO)',
    substituteFood: 'Fideos de arroz / maíz certificados Sin TACC',
    substituteServing: '185 g cocidos (~45 g CHO)',
    nutrientParityNote: 'Mantiene carga glucémica pre-competencia sin gluten.',
    allergenTag: 'Apto celiaquía con sello certificado',
    source: 'Listado ANMAT / GAPA Referencia',
  },
  {
    id: 'sub_4',
    group: 'Proteínas',
    originalFood: 'Yogur descremado lácteo',
    originalServing: '200 ml (~8 g Prot)',
    substituteFood: 'Bebida/yogur de soja fortificado sin lactosa',
    substituteServing: '220 ml (~8 g Prot)',
    nutrientParityNote: 'Alternativa para intolerancia a la lactosa o alergia a proteína vacuna.',
    allergenTag: 'Contiene soja / Libre de lactosa',
    source: 'USDA FoodData Central',
  },
  {
    id: 'sub_5',
    group: 'Hidratación / Electrolitos',
    originalFood: 'Bebida deportiva comercial 6%',
    originalServing: '500 ml (~30 g CHO / 250 mg Na)',
    substituteFood: 'Agua + jugo cítrico diluido + pizca de sal y miel',
    substituteServing: '500 ml (180 ml jugo + 320 ml agua + 1.2 g sal)',
    nutrientParityNote: 'Alternativa económica artesanal con aporte aproximado de sodio y glucosa.',
    allergenTag: 'Sin aditivos comerciales',
    source: 'Consenso COI Hidratación Deportiva',
  },
];

export const STAGE6_HYDRATION_GUIDELINES: Stage6HydrationClimateGuideline[] = [
  { id: 'hyd_cool', wbgtBand: '< 18 °C (Templado / Fresco)', intakeRangeMlHr: '350 – 500 ml/h', sodiumRangeMgL: '200 – 400 mg/L', breakIntervalMin: 45, source: 'ACSM / COI Consenso Hidratación' },
  { id: 'hyd_mod', wbgtBand: '18 – 23 °C (Moderado)', intakeRangeMlHr: '500 – 750 ml/h', sodiumRangeMgL: '400 – 650 mg/L', breakIntervalMin: 30, source: 'ACSM / COI Consenso Hidratación' },
  { id: 'hyd_warm', wbgtBand: '23 – 28 °C (Calor Alto)', intakeRangeMlHr: '700 – 1000 ml/h', sodiumRangeMgL: '600 – 900 mg/L', breakIntervalMin: 20, source: 'FIFA Cooling Break / ACSM' },
  { id: 'hyd_ext', wbgtBand: '> 28 °C (Riesgo Térmico Extremo)', intakeRangeMlHr: '800 – 1200 ml/h + enfriamiento', sodiumRangeMgL: '700 – 1000 mg/L', breakIntervalMin: 15, source: 'FIFA Cooling Break / ACSM' },
];

export const STAGE6_EDUCATION_LIBRARY: Stage6EducationResource[] = [
  { id: 'edu_1', code: 'EDU-601', title: 'Lectura de Etiquetas Nutricionales e Ingredientes Alérgenos', topic: 'Etiquetado Frontal y Alérgenos', audience: 'Familias', summary: 'Guía práctica para identificar sellos de advertencia, azúcares añadidos, sodio oculto y alérgenos declarados.', source: 'Ley Etiquetado Frontal / MSAL Argentina' },
  { id: 'edu_2', code: 'EDU-602', title: 'Armado del Plato del Deportista según Carga del Día', topic: 'Porciones Visuales', audience: 'Deportistas', summary: 'Distribución visual 1/2 - 1/4 - 1/4 para descanso, carga media y doble turno sin conteo obsesivo.', source: 'USOC / AIS Athlete Plate Reference' },
  { id: 'edu_3', code: 'EDU-603', title: 'Cadena de Frío y Manipulación Segura en Viandas de Viaje', topic: 'Inocuidad Alimentaria', audience: 'Staff Cocina / Comedor', summary: 'Temperaturas seguras (<5°C o >60°C), separación crudo/cocido y prevención de contaminación cruzada Sin TACC.', source: 'Código Alimentario Argentino / ANMAT' },
  { id: 'edu_4', code: 'EDU-604', title: 'Mitos Nutricionales vs Evidencia y Riesgo en Suplementos', topic: 'Educación Antidopaje & Mitos', audience: 'Deportistas', summary: 'Por qué los suplementos no validados presentan riesgo de contaminación y cómo priorizar alimentos reales.', source: 'AIS Sports Supplement Framework (Grupo A-D)' },
];

export const STAGE6_CONSENT_TEMPLATES: Stage6ConsentTemplate[] = [
  {
    id: 'cons_nutri_minor',
    title: 'Consentimiento Informado Nutricional y Autorización en Menores',
    scope: 'Anamnesis, evaluación antropométrica ISAK no invasiva y publicación de guías familiares.',
    requiresGuardianForMinor: true,
    legalText:
      'Autorizo al profesional nutricionista matriculado de la institución a registrar hábitos alimentarios, alergias declaradas y mediciones antropométricas externas con fines orientativos y educativos. Las mediciones y planes no constituyen diagnóstico médico ni dieta clínica automática.',
  },
  {
    id: 'cons_allergy_kitchen',
    title: 'Autorización de Visibilidad Operativa de Alergias en Comedor / Giras',
    scope: 'Compartir exclusivamente alergias declaradas e intolerancias (con fuente) con Responsable de Comedor, Chef y Coordinador de Giras.',
    requiresGuardianForMinor: true,
    legalText:
      'Consiento comunicar al equipo de cocina y logística de delegación las restricciones por alergias o intolerancias alimentarias declaradas, manteniendo en reserva estricta la historia clínica nutricional.',
  },
];

export const ATHLONIX_STAGE6_CATEGORIES: Ax06CategoryMeta[] = [
  {
    id: '6.1',
    name: 'Consulta nutricional y anamnesis',
    description: 'Hábitos diarios, horarios, preferencias, alergias con fuente, historial dietario, contexto cultural, presupuesto, entorno culinario, suplementos y consentimiento.',
    primaryHostModuleId: 'nutricion',
    accentColor: '#2E8B6D',
  },
  {
    id: '6.2',
    name: 'Evaluación y antropometría',
    description: 'Peso contextualizado, talla/talla sentado, perímetros, pliegues ISAK, índices orientativos, calibración, evaluador acreditado, comparador longitudinal y exportación minimizada.',
    primaryHostModuleId: 'antropometria_isak',
    accentColor: '#3B7DDD',
  },
  {
    id: '6.3',
    name: 'Planificación de alimentación',
    description: 'Cálculo orientativo de macros (sin prescripción automática), constructor de tomas, sincronización con entrenamiento, doble turno, descanso, sustituciones con fuente, lista de compras, recetario y versionado.',
    primaryHostModuleId: 'nutricion',
    accentColor: '#2E8B6D',
  },
  {
    id: '6.4',
    name: 'Estrategias de competencia',
    description: 'Pre-competencia, intra-competencia, recuperación post-esfuerzo, torneos multi-partido, viandas de gira, cadena de frío, alojamiento, clima/altura, alergias de delegación y cierre post-evento.',
    primaryHostModuleId: 'giras_logistica',
    accentColor: '#C68A32',
  },
  {
    id: '6.5',
    name: 'Hidratación y disponibilidad energética',
    description: 'Tasa de sudoración, reposición 150%, agenda hídrica, tolerancia GI, escala de sed, WBGT, puntos de agua segura, alertas tempranas no diagnósticas, pausas y comparativas.',
    primaryHostModuleId: 'termoregulacion_hidratacion',
    accentColor: '#2B8499',
  },
  {
    id: '6.6',
    name: 'Seguimiento y adherencia',
    description: 'Diario alimentario, adherencia semanal, registro fotográfico privado, apetito/saciedad, regularidad, obstáculos, energía peri-entreno, síntomas GI referidos, comparador y ajustes.',
    primaryHostModuleId: 'nutricion',
    accentColor: '#735EC2',
  },
  {
    id: '6.7',
    name: 'Nutrición por edad y contexto',
    description: 'Infanto-juvenil con tutor, etapa PHV, colaciones escolares, adulto fitness, máster, alimentación basada en plantas, menús culturales/religiosos, presupuesto acotado, comedores y retorno post-lesión.',
    primaryHostModuleId: 'nutricion',
    accentColor: '#B54B74',
  },
  {
    id: '6.8',
    name: 'Educación alimentaria',
    description: 'Biblioteca validada por fuente, lectura de etiquetas, higiene y manipulación, hidratación saludable, talleres para deportistas y familias, mitos vs evidencia, platos visuales, encuestas y recursos.',
    primaryHostModuleId: 'documentos',
    accentColor: '#2B8499',
  },
  {
    id: '6.9',
    name: 'Comunicación y coordinación',
    description: 'Derivaciones desde PF/DT/Kine, interconsulta médica, coordinación con carga PF, articulación retorno kinésico, resumen no-clínico a CT, puente con comedor/chef sin nota clínica, guía familiar, mensajería, giras y auditoría.',
    primaryHostModuleId: 'nutricion',
    accentColor: '#C96846',
  },
  {
    id: '6.10',
    name: 'Gestión del consultorio nutricional',
    description: 'Agenda del consultorio, tipos/duración de consulta, lista de espera, ausencias, control de paquetes, gestión documental, bloqueo de historia cerrada, exportación minimizada, cierre mensual y retención/lotes.',
    primaryHostModuleId: 'turnos',
    accentColor: '#6E5DC6',
  },
];

// Compact field builders to keep 100 unique definitions crisp, clear, and type-safe
const F_TXT = (key: string, label: string, placeholder = '', required = false, clinicalProtected = false): Ax06FieldDef => ({
  key, label, type: 'text', placeholder, required, clinicalProtected,
});
const F_AREA = (key: string, label: string, placeholder = '', required = false, clinicalProtected = false): Ax06FieldDef => ({
  key, label, type: 'textarea', placeholder, required, clinicalProtected,
});
const F_NUM = (key: string, label: string, unit = '', defaultValue = 0, required = false, clinicalProtected = false): Ax06FieldDef => ({
  key, label, type: 'number', unit, defaultValue, required, clinicalProtected,
});
const F_SEL = (key: string, label: string, options: string[], defaultValue?: string, required = false, clinicalProtected = false): Ax06FieldDef => ({
  key, label, type: 'select', options, defaultValue: defaultValue ?? options[0], required, clinicalProtected,
});
const F_DATE = (key: string, label: string, required = false): Ax06FieldDef => ({
  key, label, type: 'date', required,
});
const F_BOOL = (key: string, label: string, defaultValue = false, clinicalProtected = false): Ax06FieldDef => ({
  key, label, type: 'boolean', defaultValue, clinicalProtected,
});

const F_SOURCE = (): Ax06FieldDef =>
  F_SEL('foodDataSource', 'Fuente de datos alimentarios / referencia', STAGE6_STANDARD_FOOD_SOURCES, STAGE6_STANDARD_FOOD_SOURCES[0], true);
const F_VALIDATOR = (): Ax06FieldDef =>
  F_TXT('validatedByName', 'Validado por profesional (Nutricionista)', 'Lic. Nutrición Mat. N°...', false);

interface RawStage6Def {
  num: number;
  cat: Ax06CategoryId;
  title: string;
  desc: string;
  host: string;
  tab: string;
  audit: AuditClassification;
  evidence: string;
  privacy: Ax06PrivacyTier;
  protection: Ax06ProtectionLevel;
  roles?: SportProRole[];
  minorCheck?: boolean;
  requiresNutri?: boolean;
  sourceNotice?: boolean;
  lockable?: boolean;
  minExport?: boolean;
  batch?: boolean;
  calc?: Ax06CalculatorKind;
  states: string[];
  fields: Ax06FieldDef[];
}

const RAW_STAGE6_DEFS: RawStage6Def[] = [
  // --------------------------------------------------------------------------
  // 6.1 CONSULTA NUTRICIONAL Y ANAMNESIS (AX-06-001 .. AX-06-010)
  // --------------------------------------------------------------------------
  {
    num: 1, cat: '6.1',
    title: 'Formulario de hábitos alimentarios diarios',
    desc: 'Relevamiento estructurado de comidas diarias, picoteo, consumo de agua y patrón general en consulta nutricional.',
    host: 'nutricion', tab: '6.1 Anamnesis',
    audit: 'FALTANTE',
    evidence: 'SaludLabBiometricsTab solo calcula TDEE/macros; no existía formulario clínico de hábitos diarios.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true, minExport: true,
    states: ['En entrevista', 'Anamnesis completa', 'Cerrada'],
    fields: [
      F_NUM('dailyMealsCount', 'Comidas estructuradas por día', 'tomas', 4, true, true),
      F_SEL('breakfastHabit', 'Hábito de desayuno', ['Diario completo', 'Ligero', 'Irregular', 'No desayuna'], 'Diario completo', true, true),
      F_AREA('habitDetail', 'Descripción de hábitos alimentarios habituales', 'Detalle de tomas, colaciones y bebidas...', true, true),
      F_TXT('clinicalPrivateNotes', 'Observación reservada del nutricionista', 'Solo lectura profesional salud', false, true),
    ],
  },
  {
    num: 2, cat: '6.1',
    title: 'Registro de horarios habituales de comida',
    desc: 'Mapa horario de desayuno, colaciones, almuerzo, merienda y cena vinculado con horarios escolares, laborales y de entrenamiento.',
    host: 'nutricion', tab: '6.1 Anamnesis',
    audit: 'FALTANTE',
    evidence: 'No existía grilla de horarios habituales de ingesta en SaludLabBiometricsTab.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    states: ['Relevado', 'Sincronizado con agenda'],
    fields: [
      F_TXT('breakfastTime', 'Horario desayuno', '07:30', true, true),
      F_TXT('lunchTime', 'Horario almuerzo', '13:00', true, true),
      F_TXT('snackTime', 'Horario merienda / pre-entreno', '17:00', true, true),
      F_TXT('dinnerTime', 'Horario cena', '21:15', true, true),
      F_AREA('scheduleNotes', 'Particularidades horarias (colegio/trabajo)', 'Ej: entrena 18:30 tras turno tarde', false, true),
    ],
  },
  {
    num: 3, cat: '6.1',
    title: 'Anamnesis de preferencias y aversiones',
    desc: 'Registro de alimentos aceptados, texturas rechazadas y preferencias culinarias para mejorar adherencia sin imposición.',
    host: 'nutricion', tab: '6.1 Anamnesis',
    audit: 'FALTANTE',
    evidence: 'No existía registro estructurado de preferencias y aversiones alimentarias.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Registrado', 'Aplicado en planificación'],
    fields: [
      F_AREA('preferredFoods', 'Alimentos preferidos / bien tolerados', 'Ej: arroz, pollo, palta, yogur...', true, true),
      F_AREA('foodAversions', 'Aversiones / rechazos alimentarios', 'Ej: pescado azul, brócoli cocido...', true, true),
      F_TXT('preferredPrepStyles', 'Preparaciones mejor aceptadas', 'Horno, grill, bowls, licuados', false, true),
    ],
  },
  {
    num: 4, cat: '6.1',
    title: 'Registro de alergias e intolerancias declaradas',
    desc: 'Dossier verificado de alergias, celiaquía e intolerancias con declaración obligatoria de fuente, severidad y validación profesional.',
    host: 'ficha_medica', tab: '6.1 Anamnesis',
    audit: 'PARCIAL',
    evidence: 'Existen campos allergies + allergySource en Ficha Médica e Inscripción; faltaba dossier nutricional con severidad y puente seguro a comedor.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, minorCheck: true, sourceNotice: true, minExport: true, batch: true,
    calc: 'menu_allergen_coverage',
    states: ['Declarada (Pendiente validación)', 'Validada por Salud', 'Activa en Comedor/Giras'],
    fields: [
      F_TXT('allergiesDeclared', 'Alergias / intolerancias declaradas', 'Ej: Celiaquía (sin TACC), maní, lactosa', true),
      F_SEL('allergySeverity', 'Nivel de severidad declarada', ['Leve / Intolerancia', 'Moderada', 'Severa / Anafilaxia referida'], 'Moderada', true),
      F_SOURCE(),
      F_VALIDATOR(),
      F_BOOL('visibleToKitchenOps', 'Compartir alerta operativa (sin historia clínica) con comedor/giras', true),
    ],
  },
  {
    num: 5, cat: '6.1',
    title: 'Historial de dietas informadas por paciente',
    desc: 'Antecedentes de dietas previas, restricciones autoadministradas y experiencia previa sin emitir juicio ni diagnóstico automático.',
    host: 'nutricion', tab: '6.1 Anamnesis',
    audit: 'FALTANTE',
    evidence: 'No existía bitácora previa de regímenes o restricciones informadas por el paciente.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    states: ['Registrado', 'Revisado en consulta'],
    fields: [
      F_TXT('previousDietsSummary', 'Esquemas previos informados', 'Ej: ayuno intermitente sin supervisión, sin lácteos...', true, true),
      F_SEL('adherenceDifficultyHistory', 'Experiencia referida previa', ['Sostenible', 'Abandono por hambre', 'Abandono por logística/costo', 'Malestar físico referido'], 'Abandono por logística/costo', true, true),
      F_AREA('clinicalPrivateNotes', 'Anotación clínica reservada', 'Contexto para acompañamiento nutricional', false, true),
    ],
  },
  {
    num: 6, cat: '6.1',
    title: 'Ficha de contexto cultural alimentario',
    desc: 'Relevamiento de costumbres familiares, tradiciones culturales y pautas religiosas para respetar identidad alimentaria.',
    host: 'nutricion', tab: '6.1 Anamnesis',
    audit: 'FALTANTE',
    evidence: 'No existía ficha cultural alimentaria en Personas ni Salud.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Documentado', 'Integrado en menú'],
    fields: [
      F_SEL('culturalPattern', 'Patrón cultural / religioso', ['Omnívoro tradicional', 'Vegetariano', 'Vegano', 'Halal', 'Kosher', 'Regional / Familiar específico'], 'Omnívoro tradicional', true),
      F_AREA('culturalDetails', 'Costumbres y alimentos propios del hogar', 'Ej: comidas familiares de fin de semana, ayunos religiosos...', true),
    ],
  },
  {
    num: 7, cat: '6.1',
    title: 'Registro de presupuesto y acceso alimentario',
    desc: 'Evaluación confidencial de acceso a alimentos frescos, heladera, viandas y presupuesto para proponer opciones realistas.',
    host: 'nutricion', tab: '6.1 Anamnesis',
    audit: 'FALTANTE',
    evidence: 'No existía registro de accesibilidad económica y disponibilidad alimentaria.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Evaluado', 'Plan adaptado a presupuesto'],
    fields: [
      F_SEL('budgetTier', 'Rango de presupuesto alimentario', ['Acotado / Prioridad básicos', 'Intermedio', 'Flexible'], 'Intermedio', true, true),
      F_BOOL('hasColdChainAtHome', 'Disponibilidad de heladera/freezer adecuada', true, true),
      F_AREA('accessBarriers', 'Barreras de acceso declaradas', 'Ej: traslados largos sin refrigeración...', false, true),
    ],
  },
  {
    num: 8, cat: '6.1',
    title: 'Evaluación de habilidades y entorno culinario',
    desc: 'Relevamiento de quién cocina en casa, equipamiento disponible (horno, microondas, balanza) y tiempo real de preparación.',
    host: 'nutricion', tab: '6.1 Anamnesis',
    audit: 'FALTANTE',
    evidence: 'Sin cobertura de entorno culinario y autonomía en cocina.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Relevado', 'Considerado en recetas'],
    fields: [
      F_SEL('primaryCook', 'Responsable habitual de cocinar', ['El propio deportista', 'Madre / Padre / Tutor', 'Comedor institucional', 'Mixto'], 'Madre / Padre / Tutor', true),
      F_SEL('cookingSkillLevel', 'Autonomía culinaria', ['Básica (ensamblado/hervido)', 'Intermedia', 'Avanzada (batch cooking)'], 'Básica (ensamblado/hervido)', true),
      F_TXT('availableAppliances', 'Equipamiento disponible', 'Hornalla, horno, licuadora, microondas', false),
    ],
  },
  {
    num: 9, cat: '6.1',
    title: 'Objetivos nutricionales acordados y suplementos informados',
    desc: 'Definición participativa de metas nutricionales acordadas en consulta (sin dieta clínica automática) junto con el registro declarativo de suplementos informados y fuentes.',
    host: 'antidopaje', tab: '6.1 Anamnesis',
    audit: 'PARCIAL',
    evidence: 'SaludLabBiometricsTab posee goal + campo texto simple supplements y Antidopaje existe aparte; faltaba ficha de metas acordadas con fuente, verificación y alerta Clean Sport.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, sourceNotice: true, lockable: true,
    states: ['Acordado en consulta', 'Revisado por Nutricionista', 'Observado (Revisar Clean Sport)'],
    fields: [
      F_AREA('agreedNutritionObjectives', 'Objetivos nutricionales acordados en consulta', 'Ej: regularizar desayuno previo al colegio y alcanzar hidratación basal 2.4 L/día', true, true),
      F_TXT('targetHorizonWeeks', 'Horizonte de seguimiento acordado', '4 a 6 semanas', true),
      F_TXT('supplementName', 'Suplemento informado (opcional, sin prescripción automática)', 'Ej: Ninguno / Monohidrato de creatina declarado', false, true),
      F_TXT('reportedDose', 'Dosis / frecuencia declarada', 'Ej: 5 g/día post-entreno', false, true),
      F_SOURCE(),
      F_VALIDATOR(),
      F_BOOL('cleanSportBatchChecked', 'Sello / lote certificado informado (Clean Sport)', false),
    ],
  },
  {
    num: 10, cat: '6.1',
    title: 'Consentimiento nutricional informado y autorización en menores',
    desc: 'Registro firmado de consentimiento informado nutricional, alcance no diagnóstico y verificación obligatoria de tutor legal en menores.',
    host: 'portal_familias', tab: '6.1 Consentimientos',
    audit: 'FALTANTE',
    evidence: 'FamiliesPortalModule maneja autorizaciones generales de viaje/retiro; faltaba consentimiento específico de atención y privacidad nutricional.',
    privacy: 'family_authorized', protection: 'strict_nutrition_clinical',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true, requiresNutri: true, lockable: true,
    states: ['Pendiente firma tutor', 'Consentimiento Verificado', 'Revocado'],
    fields: [
      F_SEL('consentTemplateId', 'Plantilla de consentimiento nutricional', STAGE6_CONSENT_TEMPLATES.map((t) => t.title), STAGE6_CONSENT_TEMPLATES[0].title, true),
      F_TXT('guardianFullName', 'Responsable legal (obligatorio en menores)', 'Nombre y apellido del tutor', false),
      F_DATE('signedDateISO', 'Fecha de consentimiento', true),
      F_BOOL('guardianConsentVerified', 'Consentimiento legal de tutor verificado', false),
      F_BOOL('coordinatorApproved', 'Aprobado para vista familiar segura', false),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.2 EVALUACIÓN Y ANTROPOMETRÍA (AX-06-011 .. AX-06-020)
  // --------------------------------------------------------------------------
  {
    num: 11, cat: '6.2',
    title: 'Registro de peso contextualizado',
    desc: 'Control de peso corporal con hora del día, ayuno/hidratación, vestimenta y relación con etapa de carga, sin interpretaciones estigmatizantes.',
    host: 'antropometria_isak', tab: '6.2 Antropometría',
    audit: 'PARCIAL',
    evidence: 'SaludAthleteProfile y Termorregulación registran weightKg; faltaba ficha contextualizada de hora, ayuno y balanza.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, minExport: true, batch: true,
    calc: 'anthropometry_summary',
    states: ['Registrado', 'Validado por evaluador'],
    fields: [
      F_NUM('weightKg', 'Peso corporal medido', 'kg', 70, true, true),
      F_NUM('heightCm', 'Talla de referencia', 'cm', 175, true, true),
      F_SEL('weighingContext', 'Contexto de toma', ['Ayuno matinal / pre-entreno', 'Post-sesión (hídrico)', 'Tarde con ingesta previa'], 'Ayuno matinal / pre-entreno', true),
      F_TXT('scaleModel', 'Balanza utilizada', 'Seca 813 calibrada', false),
    ],
  },
  {
    num: 12, cat: '6.2',
    title: 'Talla y talla sentado bajo protocolo ISAK',
    desc: 'Medición estandarizada de estatura en estiramiento y talla sentado para seguimiento de crecimiento y bio-banding.',
    host: 'antropometria_isak', tab: '6.2 Antropometría',
    audit: 'PARCIAL',
    evidence: 'Bio-banding usa heightCm/sittingHeightCm en memoria; faltaba registro longitudinal ISAK validado.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Medición única', 'Validada (doble toma)'],
    fields: [
      F_NUM('standingHeightCm', 'Talla de pie (estiramiento)', 'cm', 172, true, true),
      F_NUM('sittingHeightCm', 'Talla sentado', 'cm', 88, true, true),
      F_NUM('wingspanCm', 'Envergadura (opcional)', 'cm', 174, false, true),
    ],
  },
  {
    num: 13, cat: '6.2',
    title: 'Registro de perímetros corporales',
    desc: 'Medición de perímetros de brazo relajado/contraído, cintura, cadera, muslo medio y pantorrilla según protocolo ISAK.',
    host: 'antropometria_isak', tab: '6.2 Antropometría',
    audit: 'FALTANTE',
    evidence: 'SaludLabBiometricsTab solo implementa 6 pliegues; no existían perímetros musculares/cintura-cadera.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, minExport: true,
    states: ['Registrado', 'Revisado'],
    fields: [
      F_NUM('armRelaxedCm', 'Brazo relajado', 'cm', 29.5, true, true),
      F_NUM('armFlexedCm', 'Brazo flexionado en tensión', 'cm', 32.0, true, true),
      F_NUM('waistCm', 'Cintura mínima', 'cm', 75.0, true, true),
      F_NUM('hipCm', 'Cadera máxima', 'cm', 93.0, true, true),
      F_NUM('calfCm', 'Pantorrilla máxima', 'cm', 36.2, true, true),
    ],
  },
  {
    num: 14, cat: '6.2',
    title: 'Registro de pliegues cutáneos ISAK',
    desc: 'Captura de 6 u 8 pliegues ISAK (tríceps, subescapular, supraespinal, abdominal, muslo, pantorrilla, bíceps y cresta ilíaca) en mm.',
    host: 'antropometria_isak', tab: '6.2 Antropometría',
    audit: 'PARCIAL',
    evidence: 'SaludLabBiometricsTab + computeIsakComposition soportan 6 pliegues; se amplía con contexto ISAK, sitio y suma total.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, minExport: true, lockable: true,
    calc: 'anthropometry_summary',
    states: ['Toma registrada', 'Validada por Nutricionista'],
    fields: [
      F_NUM('tricepsMm', 'Pliegue Tríceps', 'mm', 7.2, true, true),
      F_NUM('subscapMm', 'Pliegue Subescapular', 'mm', 8.0, true, true),
      F_NUM('supraMm', 'Pliegue Supraespinal', 'mm', 6.5, true, true),
      F_NUM('abdomMm', 'Pliegue Abdominal', 'mm', 10.2, true, true),
      F_NUM('thighMm', 'Pliegue Muslo Anterior', 'mm', 9.8, true, true),
      F_NUM('calfMm', 'Pliegue Pantorrilla Medial', 'mm', 5.9, true, true),
      F_NUM('weightKg', 'Peso de referencia', 'kg', 70, true, true),
      F_NUM('heightCm', 'Talla de referencia', 'cm', 175, true, true),
    ],
  },
  {
    num: 15, cat: '6.2',
    title: 'Cálculo orientativo de índices corporales (sin diagnóstico)',
    desc: 'Cálculo matemático de sumatoria de 6 pliegues, IMC de referencia y relación cintura/talla con aviso explícito de estimación orientativa.',
    host: 'antropometria_isak', tab: '6.2 Antropometría',
    audit: 'PARCIAL',
    evidence: 'computeIsakComposition calcula % grasa Carter/Yuhasz y somatotipo; se incorpora relación cintura/talla y etiqueta no-diagnóstica.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, sourceNotice: true, minExport: true,
    calc: 'anthropometry_summary',
    states: ['Calculado', 'Revisado con deportista'],
    fields: [
      F_NUM('weightKg', 'Peso', 'kg', 71.5, true, true),
      F_NUM('heightCm', 'Talla', 'cm', 176, true, true),
      F_NUM('waistCm', 'Cintura', 'cm', 76, false, true),
      F_NUM('tricepsMm', 'Tríceps', 'mm', 6.8, false, true),
      F_NUM('subscapMm', 'Subescapular', 'mm', 7.9, false, true),
      F_NUM('supraMm', 'Supraespinal', 'mm', 6.4, false, true),
      F_NUM('abdomMm', 'Abdominal', 'mm', 9.5, false, true),
      F_NUM('thighMm', 'Muslo', 'mm', 9.0, false, true),
      F_NUM('calfMm', 'Pantorrilla', 'mm', 5.5, false, true),
      F_SOURCE(),
    ],
  },
  {
    num: 16, cat: '6.2',
    title: 'Control de calibración de plicómetro y balanza',
    desc: 'Bitácora de verificación técnica y calibración periódica de plicómetros (Harpenden/Slimguide), tallímetro y balanzas.',
    host: 'antropometria_isak', tab: '6.2 Auditoría Técnica',
    audit: 'FALTANTE',
    evidence: 'No existía control de calibración de instrumental antropométrico.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD,
    states: ['Calibrado vigente', 'Requiere revisión'],
    fields: [
      F_TXT('instrumentCode', 'Código / serie del instrumento', 'PLIC-Harpenden-02', true),
      F_DATE('calibratedAtISO', 'Fecha de verificación', true),
      F_DATE('nextCalibrationISO', 'Próxima verificación', true),
      F_NUM('errorMarginMm', 'Desvío observado en bloque patrón', 'mm', 0.1, false),
    ],
  },
  {
    num: 17, cat: '6.2',
    title: 'Registro de evaluador acreditado y nivel ISAK',
    desc: 'Asociación de cada toma antropométrica con evaluador responsable, nivel ISAK (N1/N2/N3) y error técnico de medición (ETM).',
    host: 'antropometria_isak', tab: '6.2 Auditoría Técnica',
    audit: 'FALTANTE',
    evidence: 'IsakRecord no almacenaba acreditación del evaluador ni ETM.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD,
    states: ['Acreditación vigente', 'Observado'],
    fields: [
      F_TXT('evaluatorName', 'Evaluador responsable', 'Lic. Sofía Pereyra', true),
      F_SEL('isakLevel', 'Nivel de acreditación', ['ISAK Nivel 1', 'ISAK Nivel 2', 'ISAK Nivel 3', 'Evaluador en supervisión'], 'ISAK Nivel 2', true),
      F_NUM('temPct', 'Error Técnico de Medición (% ETM)', '%', 2.4, true),
    ],
  },
  {
    num: 18, cat: '6.2',
    title: 'Comparador longitudinal de evaluaciones antropométricas',
    desc: 'Comparación objetiva entre toma basal (T0) y seguimiento (T1) en peso, sumatoria de pliegues y masa muscular estimada.',
    host: 'antropometria_isak', tab: '6.2 Evolución',
    audit: 'FALTANTE',
    evidence: 'No existía comparador diferencial T0 vs T1 con variación absoluta y porcentual.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, minExport: true,
    calc: 'anthropometry_delta',
    states: ['Comparativa generada', 'Validada'],
    fields: [
      F_NUM('baselineSum6Mm', 'Σ6 Pliegues Basal (T0)', 'mm', 52.0, true, true),
      F_NUM('currentSum6Mm', 'Σ6 Pliegues Actual (T1)', 'mm', 47.6, true, true),
      F_NUM('baselineWeightKg', 'Peso Basal (T0)', 'kg', 72.0, true, true),
      F_NUM('currentWeightKg', 'Peso Actual (T1)', 'kg', 71.4, true, true),
    ],
  },
  {
    num: 19, cat: '6.2',
    title: 'Notas técnicas de medición y condiciones previas',
    desc: 'Registro de cumplimiento de condiciones estandarizadas (sin ejercicio intenso previo, piel seca, marca anatómica verificada).',
    host: 'antropometria_isak', tab: '6.2 Antropometría',
    audit: 'FALTANTE',
    evidence: 'No había checklist de condiciones pre-toma para reproducibilidad antropométrica.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Protocolo cumplido', 'Protocolo parcial'],
    fields: [
      F_BOOL('noPriorIntenseExercise', 'Sin ejercicio intenso en las 12h previas', true),
      F_BOOL('anatomicalSitesMarked', 'Sitios anatómicos marcados con lápiz dermográfico', true),
      F_AREA('technicalNotes', 'Observaciones técnicas de toma', 'Ej: segunda medición repetida por diferencia >5% en pliegue abdominal', false),
    ],
  },
  {
    num: 20, cat: '6.2',
    title: 'Exportación autorizada y minimizada de informe antropométrico',
    desc: 'Emisión de reporte antropométrico minimizado (iniciales y DNI enmascarado) con descargo orientativo y autorización expresa.',
    host: 'antropometria_isak', tab: '6.2 Exportación',
    audit: 'FALTANTE',
    evidence: 'No existía exportación minimizada específica para antropometría nutricional.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, minExport: true, minorCheck: true,
    states: ['Borrador informe', 'Exportación autorizada'],
    fields: [
      F_TXT('recipientScope', 'Destinatario autorizado', 'Deportista / Tutor autorizado', true),
      F_BOOL('guardianConsentVerified', 'Consentimiento de tutor verificado (si menor)', false),
      F_TXT('validatedByName', 'Profesional firmante', 'Lic. Nutrición', true),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.3 PLANIFICACIÓN DE ALIMENTACIÓN (AX-06-021 .. AX-06-030)
  // --------------------------------------------------------------------------
  {
    num: 21, cat: '6.3',
    title: 'Calculador orientativo de energía y macronutrientes',
    desc: 'Estimación de Gasto Energético (Mifflin/TDEE) y macronutrientes en g y g/kg peso con fuente obligatoria y validación profesional (no es dieta automática).',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'PARCIAL',
    evidence: 'computeNutritionMacros existe en saludUtils.ts; faltaba expresar g/kg, fuente declarada y bloqueo de dieta terapéutica automática.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, sourceNotice: true, minExport: true, lockable: true,
    calc: 'energy_macro_estimate',
    states: ['Estimación borrador', 'Validado por Nutricionista', 'Publicado al deportista'],
    fields: [
      F_NUM('weightKg', 'Peso de referencia', 'kg', 70, true, true),
      F_NUM('heightCm', 'Talla', 'cm', 175, true, true),
      F_NUM('ageYears', 'Edad', 'años', 21, true, true),
      F_SEL('sex', 'Sexo biológico de referencia fórmula', ['M', 'F'], 'M', true),
      F_NUM('activityFactor', 'Factor actividad física', 'x', 1.75, true),
      F_SEL('nutritionGoal', 'Objetivo orientativo', ['Rendimiento / Mantenimiento', 'Superávit moderado / Masa magra', 'Déficit gradual controlado', 'Carga de glucógeno pre-competencia'], 'Rendimiento / Mantenimiento', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 22, cat: '6.3',
    title: 'Constructor de plan de comidas diarias por toma',
    desc: 'Armado estructurado de desayuno, colación, almuerzo, merienda y cena basado en plantillas validadas con fuente y alérgenos declarados.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'SaludLabBiometricsTab no tenía constructor comida por comida con horarios y equivalencias.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES, requiresNutri: true, sourceNotice: true, minorCheck: true, lockable: true,
    states: ['Borrador por tomas', 'Validado por Nutricionista', 'Compartido con deportista'],
    fields: [
      F_SEL('mealPreset', 'Plantilla base orientativa', STAGE6_MEAL_TEMPLATES.map((t) => t.title), STAGE6_MEAL_TEMPLATES[0].title, true),
      F_AREA('customMealsText', 'Ajuste por tomas (Desayuno / Almuerzo / Merienda / Cena)', 'Detalle práctico de comidas según preferencias y alergias', true),
      F_SOURCE(),
      F_VALIDATOR(),
      F_BOOL('coordinatorApproved', 'Aprobado por nutricionista para visualización', false),
    ],
  },
  {
    num: 23, cat: '6.3',
    title: 'Sincronización de plan nutricional con horarios de entrenamiento',
    desc: 'Alineación de tomas pre y post sesión según microciclo, turno de cancha o sala de Training Lab.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'No existía puente entre horario de sesión en Training Lab y ventana de ingesta pre/post.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES, requiresNutri: true, sourceNotice: true,
    states: ['Sincronizado', 'Requiere ajuste horario'],
    fields: [
      F_TXT('trainingWindow', 'Horario de sesión principal', '18:00 - 19:30 hs', true),
      F_TXT('preSessionMealWindow', 'Ventana comida previa (90-120 min antes)', '16:15 hs · CHO fácil digestión + agua', true),
      F_TXT('postSessionRecoveryWindow', 'Ventana recuperación post-sesión', '20:00 hs · Proteína + CHO + reposición hídrica', true),
      F_SOURCE(),
    ],
  },
  {
    num: 24, cat: '6.3',
    title: 'Esquema de alimentación para días de doble turno',
    desc: 'Protocolo específico para días de doble estímulo (mañana + tarde) con recuperación entre sesiones y fuente declarada.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'Solo existía multiplicador 1.95 sin guía de recuperación entre turnos.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES, requiresNutri: true, sourceNotice: true,
    states: ['Borrador doble turno', 'Validado por Nutricionista'],
    fields: [
      F_TXT('morningSessionTime', 'Horario turno mañana', '08:30 hs', true),
      F_TXT('afternoonSessionTime', 'Horario turno tarde', '17:00 hs', true),
      F_AREA('betweenSessionsProtocol', 'Estrategia entre turnos (recuperación)', 'Líquidos + carbohidratos de fácil digestión + almuerzo temprano', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 25, cat: '6.3',
    title: 'Plan de días de descanso y descarga energética',
    desc: 'Guía de adaptación moderada de porciones y densidad de carbohidratos en días regenerativos o de descanso completo.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'No existía diferenciación entre días de carga y días de descanso.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES, requiresNutri: true, sourceNotice: true,
    states: ['Definido', 'Validado por Nutricionista'],
    fields: [
      F_TXT('restDayPlateBalance', 'Distribución visual día descanso', '1/2 vegetales frescos · 1/4 proteína · 1/4 carbohidratos', true),
      F_NUM('restDayHydrationLiters', 'Meta hídrica basal día descanso', 'L', 2.4, true),
      F_SOURCE(),
    ],
  },
  {
    num: 26, cat: '6.3',
    title: 'Matriz de sustituciones e intercambios equivalentes',
    desc: 'Comparador de reemplazos alimentarios equivalentes por grupo y alérgeno (sin TACC, sin lactosa, vegetariano, económico) con fuente nutricional.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'No existía tabla de equivalencias ni sustituciones alimentarias seguras.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Activa', 'Validada por Nutricionista'],
    fields: [
      F_SEL('substitutionPreset', 'Sustitución equivalente sugerida', STAGE6_FOOD_SUBSTITUTIONS.map((s) => `${s.originalFood} → ${s.substituteFood}`), `${STAGE6_FOOD_SUBSTITUTIONS[0].originalFood} → ${STAGE6_FOOD_SUBSTITUTIONS[0].substituteFood}`, true),
      F_AREA('substitutionReason', 'Motivo de intercambio', 'Disponibilidad en el hogar / alergia declarada / preferencia', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 27, cat: '6.3',
    title: 'Generador de lista de compras semanal por hogar',
    desc: 'Listado organizado por rubros (frescos, secos, proteínas, hidratación) adaptado a presupuesto, refrigeración y alergias declaradas.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'No existía lista de compras estructurada en el módulo Nutrición.',
    privacy: 'family_authorized', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true, sourceNotice: true,
    states: ['Generada', 'Enviada a deportista/familia'],
    fields: [
      F_TXT('householdSize', 'Integrantes considerados', '1 deportista / grupo familiar de 3', true),
      F_AREA('shoppingItemsSummary', 'Rubros semanales sugeridos', 'Cereales, frutas de estación, vegetales, fuentes proteicas y agua/electrolitos', true),
      F_SOURCE(),
      F_BOOL('coordinatorApproved', 'Aprobada para portal familia', false),
    ],
  },
  {
    num: 28, cat: '6.3',
    title: 'Recetario institucional validado con fuente y alérgenos',
    desc: 'Recetas prácticas paso a paso con tiempos, porciones orientativas, declaración explícita de alérgenos, fuente nutricional y firma profesional.',
    host: 'nutricion', tab: '6.3 Recetario',
    audit: 'FALTANTE',
    evidence: 'No existía catálogo de recetas institucionales con control de alérgenos y fuente.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    calc: 'menu_allergen_coverage',
    states: ['Borrador receta', 'Validada por Nutricionista', 'Publicada en recetario'],
    fields: [
      F_TXT('recipeTitle', 'Nombre de la receta', 'Bowl de arroz yamaní, pollo/tofu y vegetales asados', true),
      F_TXT('declaredAllergensInRecipe', 'Alérgenos presentes declarados (obligatorio)', 'Ninguno / Soja si tofu / Sésamo opcional', true),
      F_AREA('preparationSteps', 'Pasos de preparación e inocuidad', 'Lavar vegetales, cocinar >74°C centro, conservar en frío si es vianda', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 29, cat: '6.3',
    title: 'Versionado histórico de planes nutricionales',
    desc: 'Historial comparativo de versiones emitidas (V1, V2, V3...) con fecha, motivo de cambio y autor profesional.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'NutritionPlanRecord sobrescribía sin trazabilidad de versiones ni motivo de ajuste.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    states: ['V1 Activa', 'Superada por nueva versión'],
    fields: [
      F_TXT('versionTag', 'Etiqueta de versión', 'V2 · Fase Competitiva Apertura', true),
      F_AREA('changeReason', 'Motivo de actualización del plan', 'Incremento de volumen semanal + mejora de adherencia en meriendas', true),
    ],
  },
  {
    num: 30, cat: '6.3',
    title: 'Validación profesional y publicación segura de guía alimentaria',
    desc: 'Compuerta obligatoria de validación por Nutricionista matriculado que incluye fuente, aviso de estimación orientativa y verificación de menor.',
    host: 'nutricion', tab: '6.3 Planificación',
    audit: 'FALTANTE',
    evidence: 'Faltaba compuerta explícita de validación profesional antes de compartir guías al portal del deportista/familias.',
    privacy: 'family_authorized', protection: 'strict_nutrition_clinical',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true, requiresNutri: true, sourceNotice: true, lockable: true,
    states: ['Pendiente validación', 'Validado y Publicado'],
    fields: [
      F_TXT('planTitleSummary', 'Guía alimentaria a publicar', 'Plan semanal base con sustituciones Sin TACC', true),
      F_SOURCE(),
      F_TXT('validatedByName', 'Matrícula / Nutricionista que valida', 'Lic. Nutrición Mat. 4120', true),
      F_BOOL('guardianConsentVerified', 'Consentimiento de tutor verificado (obligatorio menores)', false),
      F_BOOL('coordinatorApproved', 'Habilitado para entrega al deportista/familia', false),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.4 ESTRATEGIAS DE COMPETENCIA (AX-06-031 .. AX-06-040)
  // --------------------------------------------------------------------------
  {
    num: 31, cat: '6.4',
    title: 'Plan nutricional pre-competencia (48-24h y comida previa)',
    desc: 'Estrategia orientativa de carga glucogénica y última comida 3-4h antes del partido/prueba priorizando alimentos ya tolerados.',
    host: 'partidos', tab: '6.4 Competencia',
    audit: 'FALTANTE',
    evidence: 'PartidosModule no contemplaba estrategia nutricional previa al encuentro.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: ATHLETE_VISIBLE_ROLES, sourceNotice: true,
    states: ['Planificado', 'Comunicado a plantel'],
    fields: [
      F_TXT('matchOrEventTitle', 'Partido / competencia objetivo', 'Fecha 15 vs Deportivo Austral', true),
      F_TXT('preMatchMealTime', 'Horario comida principal (3-4h previas)', '12:00 hs', true),
      F_AREA('preMatchMenuOptions', 'Opciones recomendadas (baja fibra/grasa)', 'Arroz o fideos simples + pollo/huevo + fruta conocida', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 32, cat: '6.4',
    title: 'Estrategia nutricional intra-competencia / entretiempo',
    desc: 'Pautas de reposición rápida en pausas o entretiempo según duración del evento, clima y tolerancia digestiva.',
    host: 'partidos', tab: '6.4 Competencia',
    audit: 'FALTANTE',
    evidence: 'No existía logística de reposición de entretiempo en PartidosModule.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Definido para partido', 'Ejecutado en vestuario'],
    fields: [
      F_TXT('halftimeTiming', 'Momento de reposición', 'Entretiempo / pausa reglamentaria', true),
      F_TXT('intraItems', 'Insumos previstos (con fuente)', 'Bebida isotónica 6% CHO, gajos de fruta, agua fresca', true),
      F_SOURCE(),
    ],
  },
  {
    num: 33, cat: '6.4',
    title: 'Protocolo de recuperación nutricional post-partido',
    desc: 'Plan de las primeras 2 horas post-competencia (líquidos 150%, electrolitos, carbohidratos y proteínas) para acelerar recuperación.',
    host: 'partidos', tab: '6.4 Competencia',
    audit: 'FALTANTE',
    evidence: 'Sin protocolo nutricional de recuperación post-partido integrado.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Preparado', 'Entregado post-partido'],
    fields: [
      F_TXT('recoveryWindow', 'Ventana post-partido', 'Primeros 30-45 min en vestuario + cena 2h post', true),
      F_AREA('recoveryKit', 'Kit de recuperación / post-partido', 'Batido lácteo/soja o sándwich magro + fruta + 750ml hidratación', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 34, cat: '6.4',
    title: 'Cronograma alimentario en torneos con múltiples partidos',
    desc: 'Distribución de comidas y snacks rápidos en jornadas de varios partidos el mismo día o fines de semana consecutivos.',
    host: 'partidos', tab: '6.4 Competencia',
    audit: 'FALTANTE',
    evidence: 'Torneos & Fixture PRO gestiona llaves pero carece de agenda alimentaria entre encuentros.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Cronograma armado', 'Validado para torneo'],
    fields: [
      F_NUM('matchesPerDay', 'Partidos por jornada', 'partidos', 2, true),
      F_NUM('gapHoursBetweenMatches', 'Intervalo entre partidos', 'horas', 3.5, true),
      F_AREA('betweenMatchesPlan', 'Protocolo entre encuentros', 'Hidratación inmediata + snack glucídico liviano <1h post partido 1', true),
      F_SOURCE(),
    ],
  },
  {
    num: 35, cat: '6.4',
    title: 'Planificación de viandas saludables para traslados y giras',
    desc: 'Definición de viandas individuales/grupales para viaje en micro/avión con fuente nutricional, porciones y etiquetas de alergias.',
    host: 'giras_logistica', tab: '6.4 Giras y Viandas',
    audit: 'FALTANTE',
    evidence: 'GirasLogisticaModule solo tiene texto plano mealPlan ("Pensión Completa") sin detalle nutricional ni viandas.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true, batch: true,
    calc: 'menu_allergen_coverage',
    states: ['En armado', 'Validado por Nutrición', 'Despachado en gira'],
    fields: [
      F_TXT('tripTitle', 'Gira / Delegación vinculada', 'Copa Nacional Juvenil Córdoba', true),
      F_NUM('delegationSize', 'Cantidad total de viandas', 'viandas', 26, true),
      F_AREA('mealBoxContents', 'Detalle de vianda saludable', 'Sándwich integral pollo/queso o versión vegetal + fruta + barra + agua', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 36, cat: '6.4',
    title: 'Control de seguridad alimentaria y cadena de frío en viandas',
    desc: 'Checklist operativo de temperaturas (<5°C conservadoras), envases rotulados, horarios límite de consumo y trazabilidad de proveedor.',
    host: 'giras_logistica', tab: '6.4 Giras y Viandas',
    audit: 'FALTANTE',
    evidence: 'No existía control de inocuidad ni cadena de frío en GirasLogisticaModule.',
    privacy: 'service_operations', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Inspección pendiente', 'Apto inocuidad (<5°C)', 'Rechazado por desvío térmico'],
    fields: [
      F_NUM('coolerTempC', 'Temperatura medida en conservadora', '°C', 3.8, true),
      F_TXT('providerName', 'Elaborador / Proveedor responsable', 'Comedor Sede Central / Viandas Habilitadas', true),
      F_BOOL('allergyBoxesSeparated', 'Viandas con alérgenos rotuladas y aisladas en conservadora aparte', true),
      F_SOURCE(),
    ],
  },
  {
    num: 37, cat: '6.4',
    title: 'Protocolo alimentario para hotel y comedor en delegación',
    desc: 'Acuerdo operativo enviado al hotel/comedor con horarios de comidas, exclusión de frituras pesadas y control de contaminación cruzada.',
    host: 'giras_logistica', tab: '6.4 Giras y Viandas',
    audit: 'FALTANTE',
    evidence: 'GirasLogisticaModule registra nombre del hotel sin minuta ni instrucciones alimentarias operativas.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Minuta enviada a hotel', 'Confirmada por hotel'],
    fields: [
      F_TXT('hotelName', 'Hotel / Comedor sede', 'Hotel Delegaciones Centro', true),
      F_AREA('hotelMenuRequirements', 'Minuta acordada (sin información clínica privada)', 'Desayuno buffet con avena/frutas, almuerzo pastas/pollo sin cremas, opción Sin TACC aparte', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 38, cat: '6.4',
    title: 'Adaptación por clima, altura y huso horario en giras',
    desc: 'Ajustes de hidratación, hierro/carbohidratos y horarios de ingesta ante viajes a altura, calor extremo o cambio de huso horario.',
    host: 'giras_logistica', tab: '6.4 Giras y Viandas',
    audit: 'FALTANTE',
    evidence: 'Sin guía nutricional de aclimatación para viajes en altura/calor/jet-lag.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: INTERDISCIPLINARY_ROLES, sourceNotice: true,
    states: ['Configurado', 'Activo en gira'],
    fields: [
      F_SEL('environmentCondition', 'Condición ambiental de destino', ['Calor / Humedad elevada', 'Altura (> 1800 msnm)', 'Frío intenso', 'Cambio de huso horario (>3h)'], 'Calor / Humedad elevada', true),
      F_AREA('adaptationNotes', 'Pautas alimentarias e hídricas de viaje', 'Incremento líquidos + sodio previo, comidas ligeras durante traslado', true),
      F_SOURCE(),
    ],
  },
  {
    num: 39, cat: '6.4',
    title: 'Control de alergias e intolerancias en menú de delegación',
    desc: 'Listado operativo de participantes con alergias/celiaquía declaradas (solo nombres/habitación y alimento a evitar, sin historia clínica) + cobertura del menú.',
    host: 'giras_logistica', tab: '6.4 Giras y Viandas',
    audit: 'FALTANTE',
    evidence: 'El manifiesto de Giras no cruzaba alergias declaradas ni verificaba cobertura de menú seguro.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true, minorCheck: true,
    calc: 'menu_allergen_coverage',
    states: ['Nómina verificada', 'Menú seguro confirmado'],
    fields: [
      F_NUM('totalAthletesCount', 'Total integrantes en delegación', 'personas', 24, true),
      F_NUM('allergiesDeclaredCount', 'Integrantes con alergia/intolerancia declarada', 'personas', 2, true),
      F_NUM('adaptedMenusCount', 'Menús / viandas adaptadas confirmadas', 'menús', 2, true),
      F_TXT('allergensSummaryOps', 'Resumen operativo de restricciones (sin datos clínicos)', '2x Sin TACC (mesa diferenciada), 1x Sin lactosa', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 40, cat: '6.4',
    title: 'Evaluación operativa post-competencia de logística nutricional',
    desc: 'Balance de sobrantes, aceptación de viandas, cumplimiento horario y mejoras para próximos torneos y giras.',
    host: 'giras_logistica', tab: '6.4 Giras y Viandas',
    audit: 'FALTANTE',
    evidence: 'Sin cierre operativo nutricional tras finalizar un partido o gira.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: INTERDISCIPLINARY_ROLES,
    states: ['Evaluación cerrada'],
    fields: [
      F_NUM('acceptancePct', 'Aceptación de menú / viandas por delegación', '%', 92, true),
      F_AREA('logisticsIncidents', 'Observaciones de logística / sobrantes / mejoras', 'Ajustar cantidad de frutas y reforzar termo frío en micros largos', true),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.5 HIDRATACIÓN Y DISPONIBILIDAD ENERGÉTICA (AX-06-041 .. AX-06-050)
  // --------------------------------------------------------------------------
  {
    num: 41, cat: '6.5',
    title: 'Calculador de tasa de sudoración y balance hídrico pre/post sesión',
    desc: 'Cálculo exacto de pérdida hídrica en ml/h y % de deshidratación considerando peso pre, peso post e ingesta durante la sesión.',
    host: 'termoregulacion_hidratacion', tab: '6.5 Hidratación',
    audit: 'PARCIAL',
    evidence: 'SaludLabBiometricsTab tiene calculador de tasa de sudoración; faltaba persistencia estructurada por sesión/categoría y seguimiento longitudinal.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: INTERDISCIPLINARY_ROLES, sourceNotice: true, batch: true,
    calc: 'hydric_sweat_balance',
    states: ['Medido en sesión', 'Evaluado'],
    fields: [
      F_NUM('preWeightKg', 'Peso Pre-Sesión', 'kg', 71.2, true),
      F_NUM('postWeightKg', 'Peso Post-Sesión', 'kg', 69.9, true),
      F_NUM('fluidIntakeL', 'Líquido ingerido durante sesión', 'L', 0.7, true),
      F_NUM('durationMin', 'Duración de sesión', 'min', 90, true),
      F_SOURCE(),
    ],
  },
  {
    num: 42, cat: '6.5',
    title: 'Plan de reposición hídrica 150% y sodio orientativo',
    desc: 'Cálculo automático del volumen de reposición (1.5x pérdida neta) fraccionado en las horas posteriores con referencia de electrolitos y fuente.',
    host: 'termoregulacion_hidratacion', tab: '6.5 Hidratación',
    audit: 'PARCIAL',
    evidence: 'SaludLabBiometricsTab muestra cifra de reposición 150%; faltaba plan fraccionado post-sesión con guía de sodio y fuente.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: ATHLETE_VISIBLE_ROLES, sourceNotice: true,
    calc: 'hydric_replacement_plan',
    states: ['Plan emitido', 'Cumplido post-entreno'],
    fields: [
      F_NUM('netLossLiters', 'Pérdida hídrica neta estimada', 'L', 1.3, true),
      F_NUM('targetWindowHours', 'Ventana de reposición post-sesión', 'h', 3, true),
      F_SEL('climateIntensity', 'Condición climática de sesión', STAGE6_HYDRATION_GUIDELINES.map((g) => g.wbgtBand), STAGE6_HYDRATION_GUIDELINES[1].wbgtBand, true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 43, cat: '6.5',
    title: 'Agenda y recordatorios de hidratación diaria y peri-entreno',
    desc: 'Cronograma simple de tomas hídricas antes (2-4h / 20min), durante y después del entrenamiento visible en Portal del Deportista.',
    host: 'portal_deportista', tab: '6.5 Hidratación',
    audit: 'FALTANTE',
    evidence: 'AthletePortalModule registra ml diarios totales sin agenda fraccionada peri-entreno.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: ATHLETE_VISIBLE_ROLES, sourceNotice: true,
    states: ['Agenda activa'],
    fields: [
      F_NUM('dailyTargetLiters', 'Meta hídrica diaria orientativa', 'L', 2.8, true),
      F_TXT('periWorkoutSchedule', 'Fraccionamiento pre/intra/post', '500 ml 2h antes · 200 ml cada 20m · 750 ml post', true),
      F_SOURCE(),
    ],
  },
  {
    num: 44, cat: '6.5',
    title: 'Registro de tolerancia gastrointestinal a bebidas y geles',
    desc: 'Bitácora de tolerancia digestiva durante carga para validar concentración de carbohidratos y bebidas antes de competir.',
    host: 'termoregulacion_hidratacion', tab: '6.5 Hidratación',
    audit: 'FALTANTE',
    evidence: 'No existía índice de tolerancia gastrointestinal para bebidas o suplementos intra-esfuerzo.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    calc: 'gi_tolerance_index',
    states: ['Probado en entrenamiento', 'Validado para competencia', 'Descartado por intolerancia'],
    fields: [
      F_TXT('productTested', 'Bebida / gel / colación probada', 'Bebida isotónica 6% CHO', true, true),
      F_NUM('choConcentrationPct', 'Concentración CHO (%)', '%', 6, true, true),
      F_NUM('giDiscomfortScore', 'Malestar GI referido (0 = ninguno, 10 = severo)', 'pts', 1, true, true),
      F_TXT('symptomNote', 'Observación digestiva referida', 'Sin distensión ni náuseas a ritmo de partido', false, true),
    ],
  },
  {
    num: 45, cat: '6.5',
    title: 'Escala de percepción de sed y estado subjetivo de hidratación',
    desc: 'Autoreporte pre y post sesión de escala de sed (1-9) y coloración orientativa sin pruebas invasivas.',
    host: 'termoregulacion_hidratacion', tab: '6.5 Hidratación',
    audit: 'FALTANTE',
    evidence: 'No existía registro de escala de sed ni chequeo subjetivo pre-entreno.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: ATHLETE_VISIBLE_ROLES,
    states: ['Check-in completado'],
    fields: [
      F_NUM('thirstScale1to9', 'Escala de sed pre-sesión (1 nada - 9 extrema)', 'pts', 3, true),
      F_SEL('morningHydrationFeeling', 'Sensación subjetiva de hidratación', ['Adecuada / Clara', 'Moderada / Mejorar ingesta', 'Sed marcada pre-entreno'], 'Adecuada / Clara', true),
    ],
  },
  {
    num: 46, cat: '6.5',
    title: 'Integración WBGT y riesgo térmico ambiental para hidratación',
    desc: 'Cruce de temperatura y humedad ambiental con protocolo de pausas de refresco y reposición hídrica en campo.',
    host: 'termoregulacion_hidratacion', tab: '6.5 Hidratación',
    audit: 'PARCIAL',
    evidence: 'computeWbgtRisk existe en saludUtils.ts; se integra con recomendaciones operativas de hidratación y registro por jornada.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Monitoreado', 'Protocolo calor activado'],
    fields: [
      F_NUM('ambientTempC', 'Temperatura ambiente', '°C', 30, true),
      F_NUM('humidityPct', 'Humedad relativa', '%', 65, true),
      F_SEL('coolingBreakAction', 'Protocolo operativo en campo', STAGE6_HYDRATION_GUIDELINES.map((g) => g.wbgtBand), STAGE6_HYDRATION_GUIDELINES[2].wbgtBand, true),
      F_SOURCE(),
    ],
  },
  {
    num: 47, cat: '6.5',
    title: 'Auditoría de puntos de hidratación y agua segura en sede/cancha',
    desc: 'Verificación de disponibilidad de bidones rotulados, agua potable refrigerada, hielo higiénico y estaciones en sedes y canchas.',
    host: 'instalaciones', tab: '6.5 Logística Hídrica',
    audit: 'FALTANTE',
    evidence: 'Ni Instalaciones ni Termorregulación auditan puntos físicos de agua potable y limpieza de bidones.',
    privacy: 'service_operations', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES,
    states: ['Verificado apto', 'Requiere reposición / limpieza'],
    fields: [
      F_TXT('venueZone', 'Sede / cancha / gimnasio evaluado', 'Campo Principal + Sala Fuerza', true),
      F_NUM('individualBottlesReady', 'Bidones individuales rotulados limpios', 'u', 30, true),
      F_BOOL('potableWaterTempOk', 'Agua potable fresca y dispensador higienizado', true),
    ],
  },
  {
    num: 48, cat: '6.5',
    title: 'Seguimiento de disponibilidad energética y señales de alerta temprana',
    desc: 'Tamizaje orientativo de fatiga persistente, pérdida involuntaria de peso o salto de comidas para derivar oportunamente a evaluación médica (sin diagnóstico automático).',
    host: 'nutricion', tab: '6.5 Disponibilidad Energética',
    audit: 'FALTANTE',
    evidence: 'No existía monitoreo preventivo de baja disponibilidad energética ni circuito de alerta no-diagnóstica.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    calc: 'energy_availability_screening',
    states: ['Sin alertas referidas', 'Seguimiento nutricional', 'Sugerida interconsulta médica'],
    fields: [
      F_NUM('skippedMealsPerWeek', 'Tomas principales omitidas por semana', 'tomas', 1, true, true),
      F_NUM('fatigueScore1to10', 'Fatiga persistente referida (1-10)', 'pts', 4, true, true),
      F_BOOL('unintendedWeightDrop', 'Descenso de peso no buscado referido', false, true),
      F_BOOL('frequentIllnessOrCycleChange', 'Cansancio extremo / irregularidad referida (derivar a médico)', false, true),
      F_AREA('clinicalPrivateNotes', 'Nota reservada (nunca diagnóstico automático)', 'Registrar solo datos referidos y derivación si aplica', false, true),
    ],
  },
  {
    num: 49, cat: '6.5',
    title: 'Registro de pausas de hidratación en partidos y entrenamientos',
    desc: 'Log en tiempo real de pausas técnicas de hidratación (Cooling Breaks) y reposición de bidones en cancha.',
    host: 'partidos', tab: '6.5 Hidratación Campo',
    audit: 'FALTANTE',
    evidence: 'PartidosModule tiene checkbox checklist.hidratacion pero no registra minuto, volumen ni pausas ejecutadas.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES,
    states: ['Registrado en jornada'],
    fields: [
      F_TXT('sessionOrMatchRef', 'Sesión / Partido', 'Entreno MD-2 / Partido Fecha 15', true),
      F_NUM('coolingBreaksExecuted', 'Pausas de hidratación realizadas', 'pausas', 2, true),
      F_NUM('litersDeliveredTeam', 'Litros totales entregados al grupo', 'L', 18, true),
    ],
  },
  {
    num: 50, cat: '6.5',
    title: 'Reporte comparativo de hidratación por clima y categoría',
    desc: 'Consolidado comparativo de tasas de sudoración y déficit hídrico promedio entre categorías y rangos de temperatura.',
    host: 'termoregulacion_hidratacion', tab: '6.5 Analítica Hídrica',
    audit: 'FALTANTE',
    evidence: 'No existía análisis comparativo de hidratación entre categorías o estaciones.',
    privacy: 'service_operations', protection: 'non_clinical_food_operations',
    roles: INTERDISCIPLINARY_ROLES, minExport: true,
    states: ['Reporte generado'],
    fields: [
      F_TXT('periodLabel', 'Período comparado', 'Verano Febrero vs Otoño Abril', true),
      F_NUM('avgSweatRateLHr', 'Tasa sudoración promedio grupo', 'L/h', 1.15, true),
      F_AREA('hydricConclusions', 'Conclusiones operativas de logística hídrica', 'Aumentar bidones fríos en Sub-18 durante franja 15:00 hs', true),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.6 SEGUIMIENTO Y ADHERENCIA (AX-06-051 .. AX-06-060)
  // --------------------------------------------------------------------------
  {
    num: 51, cat: '6.6',
    title: 'Diario alimentario simplificado por tomas y horario',
    desc: 'Registro rápido de lo efectivamente consumido por toma en el Portal del Deportista para revisión en consulta.',
    host: 'portal_deportista', tab: '6.6 Seguimiento',
    audit: 'FALTANTE',
    evidence: 'AthletePortalModule no tenía diario alimentario por tomas.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES,
    states: ['Registrado por deportista', 'Revisado por Nutrición'],
    fields: [
      F_DATE('logDateISO', 'Fecha del registro', true),
      F_SEL('mealSlot', 'Toma registrada', ['Desayuno', 'Colación', 'Almuerzo', 'Merienda', 'Post-entreno', 'Cena'], 'Almuerzo', true),
      F_AREA('actualFoodsText', 'Alimentos consumidos (descripción simple)', 'Ej: Fideos con pollo y ensalada + 500 ml agua', true),
    ],
  },
  {
    num: 52, cat: '6.6',
    title: 'Registro de adherencia semanal al plan alimentario',
    desc: 'Porcentaje y frecuencia semanal de cumplimiento de comidas acordadas con revisión cualitativa sin penalizaciones.',
    host: 'nutricion', tab: '6.6 Adherencia',
    audit: 'PARCIAL',
    evidence: 'NutritionPlanRecord almacena un número único adherencePct sin historial semanal ni desglose.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES,
    calc: 'adherence_period_delta',
    states: ['Semana registrada', 'Revisada con nutricionista'],
    fields: [
      F_NUM('prevPeriodAdherencePct', 'Adherencia período anterior (%)', '%', 72, true),
      F_NUM('currentPeriodAdherencePct', 'Adherencia semana actual (%)', '%', 86, true),
      F_AREA('adherenceHighlights', 'Logros y puntos a sostener', 'Se consolidó merienda pre-entreno 5/5 días', true),
    ],
  },
  {
    num: 53, cat: '6.6',
    title: 'Registro fotográfico voluntario de comidas con privacidad',
    desc: 'Carga opcional de referencia fotográfica (URL segura validada, nunca visible a otros deportistas) para educación en porciones.',
    host: 'portal_deportista', tab: '6.6 Seguimiento',
    audit: 'FALTANTE',
    evidence: 'No existía flujo privado de registro fotográfico de comidas entre deportista y nutricionista.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: [...HEALTH_AND_LEAD, 'Atleta/Deportista', 'Alumno'],
    states: ['Subido voluntariamente', 'Comentado por Nutricionista'],
    fields: [
      F_TXT('mealCaption', 'Toma fotografiada (voluntaria)', 'Almuerzo pre-partido', true),
      F_TXT('photoRefUrl', 'Referencia segura de imagen (https:// o interno)', '', false),
      F_BOOL('sharedOnlyWithNutritionist', 'Mantener privado exclusivamente con Nutricionista', true),
    ],
  },
  {
    num: 54, cat: '6.6',
    title: 'Escala subjetiva de apetito, saciedad y energía diaria',
    desc: 'Autoevaluación de hambre, saciedad post-comida y energía percibida para ajustar volúmenes sin rigidez.',
    host: 'recuperacion_wellness', tab: '6.6 Adherencia',
    audit: 'FALTANTE',
    evidence: 'WellnessCheckIn evalúa sueño/dolor/ánimo pero no contempla apetito ni saciedad alimentaria.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES,
    states: ['Registrado'],
    fields: [
      F_NUM('appetiteScore1to10', 'Nivel de apetito (1-10)', 'pts', 7, true),
      F_NUM('satietyScore1to10', 'Saciedad post-comidas (1-10)', 'pts', 8, true),
      F_NUM('perceivedEnergy1to10', 'Energía percibida durante el día (1-10)', 'pts', 8, true),
    ],
  },
  {
    num: 55, cat: '6.6',
    title: 'Seguimiento de regularidad en rutinas y horarios de comida',
    desc: 'Control semanal de cumplimiento de las franjas horarias pactadas respecto de los horarios de entrenamiento y estudio.',
    host: 'nutricion', tab: '6.6 Adherencia',
    audit: 'FALTANTE',
    evidence: 'No existía seguimiento de regularidad horaria de ingesta.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['En seguimiento'],
    fields: [
      F_NUM('onScheduleDays', 'Días con horarios regulares en la semana (0-7)', 'días', 5, true),
      F_TXT('mostSkippedSlot', 'Toma con mayor dificultad horaria', 'Colación media mañana por horario escolar', true),
    ],
  },
  {
    num: 56, cat: '6.6',
    title: 'Registro de obstáculos y barreras de cumplimiento',
    desc: 'Identificación de obstáculos prácticos (falta de tiempo, costo, colegio, traslados) para co-diseñar soluciones realistas.',
    host: 'nutricion', tab: '6.6 Adherencia',
    audit: 'FALTANTE',
    evidence: 'No existía clasificación de barreras de adherencia alimentaria.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: [...HEALTH_AND_LEAD, 'Atleta/Deportista', 'Alumno'],
    states: ['Barrera identificada', 'Solución acordada'],
    fields: [
      F_SEL('barrierCategory', 'Barrera principal reportada', ['Falta de tiempo para cocinar', 'Traslados / colegio sin comedor', 'Costo de alimentos', 'Falta de apetito post-entreno', 'Viajes de fin de semana'], 'Traslados / colegio sin comedor', true),
      F_AREA('practicalWorkaround', 'Solución práctica acordada', 'Preparar vianda fría la noche anterior con sustituciones simples', true),
    ],
  },
  {
    num: 57, cat: '6.6',
    title: 'Registro de energía y hambre pre y post entrenamiento',
    desc: 'Evaluación simple de sensación energética previa y posterior al entrenamiento para calibrar colaciones.',
    host: 'portal_deportista', tab: '6.6 Seguimiento',
    audit: 'FALTANTE',
    evidence: 'No existía check-in energético nutricional peri-entrenamiento.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: ATHLETE_VISIBLE_ROLES,
    states: ['Registrado'],
    fields: [
      F_SEL('preTrainEnergy', 'Energía al iniciar entrenamiento', ['Óptima', 'Media', 'Baja / Sensación de vacío'], 'Óptima', true),
      F_SEL('postTrainHunger', 'Apetito 30 min post-entrenamiento', ['Normal', 'Muy elevado', 'Inapetencia transitoria'], 'Normal', true),
    ],
  },
  {
    num: 58, cat: '6.6',
    title: 'Seguimiento de síntomas digestivos referidos en carga',
    desc: 'Registro confidencial de molestias digestivas referidas durante esfuerzo intenso para ajustar timing sin emitir diagnóstico.',
    host: 'nutricion', tab: '6.6 Seguimiento Clínico',
    audit: 'FALTANTE',
    evidence: 'No existía bitácora confidencial de síntomas digestivos referidos.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    calc: 'gi_tolerance_index',
    states: ['Evaluado en consulta', 'Derivado a evaluación médica'],
    fields: [
      F_NUM('giDiscomfortScore', 'Intensidad referida (0-10)', 'pts', 2, true, true),
      F_SEL('timingOfDiscomfort', 'Momento referido', ['Pre-entreno', 'Durante intensidad alta', 'Post-entreno', 'Sin síntomas'], 'Durante intensidad alta', true, true),
      F_AREA('clinicalPrivateNotes', 'Nota reservada profesional (sin diagnóstico médico)', 'Se prueba separar ingesta sólida a 150 min previos', false, true),
    ],
  },
  {
    num: 59, cat: '6.6',
    title: 'Comparador de adherencia entre períodos y microciclos',
    desc: 'Comparativa de porcentaje de adherencia entre dos bloques (pretemporada vs competencia / microciclo anterior vs actual).',
    host: 'nutricion', tab: '6.6 Adherencia',
    audit: 'FALTANTE',
    evidence: 'No existía comparativa entre períodos de adherencia nutricional.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    calc: 'adherence_period_delta',
    states: ['Comparativa emitida'],
    fields: [
      F_NUM('prevPeriodAdherencePct', 'Adherencia Período A (%)', '%', 68, true),
      F_NUM('currentPeriodAdherencePct', 'Adherencia Período B (%)', '%', 84, true),
      F_TXT('periodsCompared', 'Bloques comparados', 'Pretemporada Feb vs Competencia Mar', true),
    ],
  },
  {
    num: 60, cat: '6.6',
    title: 'Revisión periódica conjunta e historial de ajustes nutricionales',
    desc: 'Acta cronológica de acuerdos y pequeños ajustes co-construidos con el deportista y familia en controles quincenales/mensuales.',
    host: 'nutricion', tab: '6.6 Seguimiento',
    audit: 'FALTANTE',
    evidence: 'No existía historial estructurado de acuerdos y ajustes nutricionales.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    states: ['Ajuste acordado', 'Cerrado en historia'],
    fields: [
      F_AREA('agreedAdjustments', 'Ajustes acordados para próximo ciclo', 'Sumar colación post-colegio y mantener hidratación de 2.5L', true),
      F_DATE('nextReviewDateISO', 'Próximo control sugerido', true),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.7 NUTRICIÓN POR EDAD Y CONTEXTO (AX-06-061 .. AX-06-070)
  // --------------------------------------------------------------------------
  {
    num: 61, cat: '6.7',
    title: 'Guías alimentarias para etapa infanto-juvenil (con tutor)',
    desc: 'Pautas educativas no restrictivas centradas en crecimiento, variedad y hábitos familiares, sujetas a consentimiento de tutor.',
    host: 'portal_familias', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'No existían guías nutricionales infanto-juveniles con control de tutor legal.',
    privacy: 'family_authorized', protection: 'strict_nutrition_clinical',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true, requiresNutri: true, sourceNotice: true,
    states: ['Pendiente autorización tutor', 'Validada y compartida con familia'],
    fields: [
      F_SEL('ageStage', 'Franja etaria formativa', ['Infantil (8-11 años)', 'Puberal temprana (12-14 años)', 'Juvenil (15-17 años)'], 'Juvenil (15-17 años)', true),
      F_AREA('familyGuidanceSummary', 'Recomendaciones orientativas para el hogar', 'Priorizar 4 comidas completas, colación escolar y evitar restricciones calóricas en crecimiento', true),
      F_SOURCE(),
      F_VALIDATOR(),
      F_BOOL('guardianConsentVerified', 'Consentimiento legal de tutor verificado', false),
      F_BOOL('coordinatorApproved', 'Aprobada para Portal Familias', false),
    ],
  },
  {
    num: 62, cat: '6.7',
    title: 'Seguimiento nutricional en etapa de pico de crecimiento (PHV)',
    desc: 'Acompañamiento de mayor demanda energética, calcio/vitamina D dietaria e hidratación durante estirón puberal en coordinación con Bio-Banding.',
    host: 'cantera_biobanding', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'cantera_biobanding calcula PHV pero no integraba soporte nutricional adaptado a maduración.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, minorCheck: true, requiresNutri: true, sourceNotice: true,
    states: ['Seguimiento PHV activo'],
    fields: [
      F_SEL('phvStatus', 'Estado madurativo referido', ['Pre-PHV', 'Circa-PHV (Estirón activo)', 'Post-PHV'], 'Circa-PHV (Estirón activo)', true),
      F_AREA('growthSupportFocus', 'Foco alimentario orientativo en crecimiento', 'Asegurar fuentes de calcio, hierro, proteínas y energía suficiente según apetito', true),
      F_SOURCE(),
      F_BOOL('guardianConsentVerified', 'Consentimiento de tutor verificado', false),
    ],
  },
  {
    num: 63, cat: '6.7',
    title: 'Planificación de alimentación escolar y colaciones compatibles',
    desc: 'Organización de desayunos, viandas escolares y meriendas rápidas previas al traslado directo al club/academia.',
    host: 'nutricion', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'Sin módulo para compatibilizar jornada escolar con entrenamientos vespertinos.',
    privacy: 'family_authorized', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true, sourceNotice: true,
    states: ['Plan escolar activo'],
    fields: [
      F_TXT('schoolSchedule', 'Horario escolar', '07:45 - 15:45 hs (entrena 16:30 hs)', true),
      F_AREA('schoolLunchAndSnackPlan', 'Vianda escolar + colación puente al club', 'Almuerzo escolar completo + snack portátil 15:45 (banana + sándwich/yogur)', true),
      F_SOURCE(),
      F_BOOL('guardianConsentVerified', 'Consentimiento de tutor verificado', false),
      F_BOOL('coordinatorApproved', 'Publicado para familia', false),
    ],
  },
  {
    num: 64, cat: '6.7',
    title: 'Adaptación nutricional para adulto activo y fitness recreativo',
    desc: 'Guía orientativa para socios de gimnasio o deportistas amateurs que combinan trabajo de oficina/turnos con entrenamiento.',
    host: 'nutricion', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'Las metas actuales estaban orientadas solo a alto rendimiento/partidos.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES, requiresNutri: true, sourceNotice: true,
    states: ['Activa para socio'],
    fields: [
      F_SEL('workScheduleType', 'Rutina laboral', ['Jornada oficina 9-18', 'Turnos rotativos', 'Teletrabajo flexible'], 'Jornada oficina 9-18', true),
      F_AREA('practicalFitnessGuidance', 'Estrategia práctica diaria', 'Vianda de oficina + hidratación en escritorio + cena liviana post-gimnasio', true),
      F_SOURCE(),
    ],
  },
  {
    num: 65, cat: '6.7',
    title: 'Pautas alimentarias orientativas para deportista máster (+35/+50)',
    desc: 'Enfoque nutricional en distribución proteica por toma, hidratación y recuperación articular en categorías máster.',
    host: 'nutricion', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'No existía plantilla específica para categorías Máster/Senior.',
    privacy: 'athlete_shared', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES, requiresNutri: true, sourceNotice: true,
    states: ['Validada para máster'],
    fields: [
      F_TXT('masterAgeBand', 'Categoría etaria', 'Máster +40', true),
      F_AREA('masterNutritionFocus', 'Prioridades orientativas', 'Distribuir proteína de calidad en 4 tomas + hidratación constante sin esperar sed', true),
      F_SOURCE(),
    ],
  },
  {
    num: 66, cat: '6.7',
    title: 'Adaptación para alimentación vegetariana o basada en plantas',
    desc: 'Estrategia de combinación de legumbres, cereales, soja/tofu, semillas y recordatorio de control clínico de B12/hierro (sin prescripción).',
    host: 'nutricion', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'No existía plantilla ni tabla de equivalencias vegetales en Nutrición.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: ATHLETE_VISIBLE_ROLES, requiresNutri: true, sourceNotice: true,
    states: ['Adaptado', 'Validado por Nutricionista'],
    fields: [
      F_SEL('plantBasedMode', 'Tipo de patrón', ['Ovo-lacto vegetariano', 'Vegetariano estricto / Vegano', 'Flexitariano'], 'Ovo-lacto vegetariano', true),
      F_AREA('plantProteinMix', 'Combinaciones proteicas recomendadas', 'Legumbres + cereales + vitamina C en almuerzos; derivados soja fortificados', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 67, cat: '6.7',
    title: 'Adaptación cultural y religiosa de menús institucionales',
    desc: 'Adecuación de menús de comedor, campus y giras para pautas Kosher, Halal, Sin TACC o tradiciones regionales con fuente declarada.',
    host: 'giras_logistica', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'Comedor y Giras no tenían flujo para adaptar menús por pautas culturales/religiosas.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Configurada para comedor/gira'],
    fields: [
      F_SEL('menuAdaptationType', 'Pauta requerida', ['Halal', 'Kosher', 'Sin TACC certificado', 'Sin carne vacuna / cerdo', 'Regional'], 'Sin TACC certificado', true),
      F_AREA('kitchenProcedure', 'Protocolo operativo en cocina/comedor', 'Preparación en zona separada con utensilios identificados', true),
      F_SOURCE(),
    ],
  },
  {
    num: 68, cat: '6.7',
    title: 'Guías nutricionales para presupuesto acotado y alimentos locales',
    desc: 'Menús deportivos accesibles basados en alimentos de estación, legumbres, huevo y compras económicas con densidad nutricional.',
    host: 'nutricion', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'Sin guía económica de alimentos locales en Nutrición.',
    privacy: 'family_authorized', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, sourceNotice: true,
    states: ['Publicada'],
    fields: [
      F_AREA('seasonalLocalFoods', 'Alimentos económicos prioritarios', 'Lentejas, arroz, avena, huevo, papa, zanahoria, banana y naranja de estación', true),
      F_AREA('batchSavingTips', 'Estrategias de ahorro y rendimiento', 'Cocción por lotes y congelado en porciones individuales', true),
      F_SOURCE(),
    ],
  },
  {
    num: 69, cat: '6.7',
    title: 'Protocolo nutricional en viajes prolongados y comedores de campus',
    desc: 'Organización alimentaria para concentraciones de más de 4 días, campus intensivos o becas en pensión deportiva.',
    host: 'campus_clinicas', tab: '6.7 Edad y Contexto',
    audit: 'FALTANTE',
    evidence: 'Campus y Clínicas carece de protocolo alimentario semanal de comedor.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Activo en campus'],
    fields: [
      F_NUM('campusDaysCount', 'Duración de estadía / campus', 'días', 7, true),
      F_AREA('cycleMenuOverview', 'Rotación semanal de comedor', 'Ciclo 7 días con estación de hidratación y control de alérgenos', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 70, cat: '6.7',
    title: 'Plan de retorno alimentario post-lesión o inmovilización',
    desc: 'Adecuación alimentaria coordinada con Kinesiología durante períodos de reposo relativo y transición a carga progresiva.',
    host: 'kinesiologia_rtp', tab: '6.7 Post-Lesión',
    audit: 'FALTANTE',
    evidence: 'Kinesiología RTP no contaba con ajuste nutricional de transición durante inmovilización/descarga.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, sourceNotice: true,
    states: ['Coordinado con Kinesiología', 'En transición a carga plena'],
    fields: [
      F_SEL('rehabStage', 'Fase de rehabilitación coordinada', ['Inmovilización / Reposo relativo', 'Carga parcial / Gimnasio adaptado', 'Retorno a campo (RTP)'], 'Carga parcial / Gimnasio adaptado', true),
      F_AREA('nutritionSupportFocus', 'Estrategia nutricional de soporte (sin dieta clínica automática)', 'Mantener ingesta proteica fraccionada, alimentos frescos e hidratación ajustada al gasto actual', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.8 EDUCACIÓN ALIMENTARIA (AX-06-071 .. AX-06-080)
  // --------------------------------------------------------------------------
  {
    num: 71, cat: '6.8',
    title: 'Biblioteca educativa de nutrición deportiva (con fuente)',
    desc: 'Repositorio institucional de guías, infografías y lecturas revisadas con cita bibliográfica oficial.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'No existía biblioteca educativa de nutrición deportiva con referencias.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, sourceNotice: true,
    states: ['Publicado en biblioteca'],
    fields: [
      F_SEL('libraryResourcePreset', 'Material educativo curado', STAGE6_EDUCATION_LIBRARY.map((e) => e.title), STAGE6_EDUCATION_LIBRARY[0].title, true),
      F_TXT('targetAudience', 'Público destinatario', 'Deportistas Sub-14 a Primera y Familias', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 72, cat: '6.8',
    title: 'Guía de lectura e interpretación de etiquetas nutricionales',
    desc: 'Material interactivo sobre lista de ingredientes, porción real, sellos frontales, sodio y alérgenos ocultos.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'No existía guía educativa de lectura de rótulos y sellos.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, sourceNotice: true,
    states: ['Disponible'],
    fields: [
      F_TXT('labelFocusTopic', 'Eje de lectura', 'Orden de ingredientes + declaración obligatoria de alérgenos', true),
      F_AREA('practicalExamples', 'Ejemplos comparativos', 'Comparar yogures naturales vs postres azucarados y cereales integrales vs ultraprocesados', true),
      F_SOURCE(),
    ],
  },
  {
    num: 73, cat: '6.8',
    title: 'Módulo de higiene, manipulación y conservación de alimentos',
    desc: 'Capacitación práctica para familias, deportistas y cocina sobre lavado, cadena de frío y contaminación cruzada.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'Faltaba módulo educativo de bromatología básica deportiva.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Módulo vigente'],
    fields: [
      F_TXT('hygieneTarget', 'Destinatarios', 'Staff de cocina, bufet y delegaciones', true),
      F_AREA('keyRules', 'Reglas clave de inocuidad', 'Higiene de manos, tablas diferenciadas para Sin TACC, refrigeración <5°C', true),
      F_SOURCE(),
    ],
  },
  {
    num: 74, cat: '6.8',
    title: 'Material sobre hidratación saludable y prevención de bebidas riesgosas',
    desc: 'Educación sobre diferencias entre agua, bebida deportiva isotónica y bebidas energizantes no aptas para menores.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'No existía guía preventiva contra bebidas energizantes en jóvenes.',
    privacy: 'family_authorized', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true, sourceNotice: true,
    states: ['Publicado'],
    fields: [
      F_AREA('hydrationMessage', 'Mensaje educativo central', 'Evitar bebidas energizantes con alta cafeína en menores; priorizar agua en actividades <60 min', true),
      F_SOURCE(),
      F_BOOL('coordinatorApproved', 'Aprobado para difusión a familias', true),
    ],
  },
  {
    num: 75, cat: '6.8',
    title: 'Talleres presenciales y virtuales para deportistas',
    desc: 'Programación de talleres prácticos grupales por categoría sobre hidratación, desayuno deportivo y viandas.',
    host: 'eventos', tab: '6.8 Talleres',
    audit: 'FALTANTE',
    evidence: 'Eventos gestiona jornadas generales sin fichas de talleres de nutrición deportiva.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: ATHLETE_VISIBLE_ROLES, sourceNotice: true,
    states: ['Programado', 'Dictado', 'Evaluado'],
    fields: [
      F_TXT('workshopTitle', 'Título del taller', 'Taller práctico: Mi merienda y botella para entrenar', true),
      F_DATE('workshopDateISO', 'Fecha del taller', true),
      F_NUM('expectedAttendees', 'Asistentes esperados', 'personas', 28, true),
      F_SOURCE(),
    ],
  },
  {
    num: 76, cat: '6.8',
    title: 'Charlas de educación alimentaria para familias y tutores',
    desc: 'Encuentros orientativos para madres, padres y tutores sobre compras accesibles, viandas escolares y acompañamiento positivo.',
    host: 'portal_familias', tab: '6.8 Educación Familiar',
    audit: 'FALTANTE',
    evidence: 'Portal de Familias no contaba con espacio de charlas educativas de nutrición.',
    privacy: 'family_authorized', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, sourceNotice: true,
    states: ['Convocatoria abierta', 'Realizada'],
    fields: [
      F_TXT('familyTalkTitle', 'Temática de la charla', 'Acompañar la alimentación juvenil sin presiones ni mitos', true),
      F_DATE('talkDateISO', 'Fecha', true),
      F_SOURCE(),
      F_BOOL('coordinatorApproved', 'Visible en Portal de Familias', true),
    ],
  },
  {
    num: 77, cat: '6.8',
    title: 'Cápsulas educativas de mitos alimentarios vs evidencia',
    desc: 'Fichas breves desmitificando creencias frecuentes (ej: eliminar carbohidratos, suplementos mágicos) con respaldo científico citado.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'Sin catálogo de mitos alimentarios vs evidencia científica.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, sourceNotice: true,
    states: ['Publicada'],
    fields: [
      F_TXT('mythStatement', 'Mito frecuente', '“Cenar carbohidratos impide rendir o siempre aumenta grasa”', true),
      F_AREA('evidenceClarification', 'Aclaración basada en evidencia', 'La reposición de glucógeno depende del balance diario y carga total, no de demonizar un horario', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 78, cat: '6.8',
    title: 'Fichas prácticas de armado de plato saludable y porciones visuales',
    desc: 'Láminas de referencia visual (plato suave/descanso, carga media y alta exigencia) sin balanza obligatoria.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'No existían fichas visuales de porciones y plato del deportista.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: FAMILY_VISIBLE_ROLES, sourceNotice: true,
    states: ['Publicada'],
    fields: [
      F_SEL('plateScenario', 'Tipo de plato visual', ['Día descanso / baja carga', 'Día entrenamiento moderado', 'Día doble turno / pre-competencia'], 'Día entrenamiento moderado', true),
      F_TXT('visualDistribution', 'Proporción visual del plato', '1/3 carbohidratos · 1/3 proteínas · 1/3 vegetales + fruta + agua', true),
      F_SOURCE(),
    ],
  },
  {
    num: 79, cat: '6.8',
    title: 'Encuesta de comprensión y hábitos educativos post-taller',
    desc: 'Cuestionario breve anónimo/vinculado para medir claridad del taller y adopción de hábitos prácticos.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'No existía evaluación de comprensión educativa en Nutrición.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true,
    states: ['Encuesta activa', 'Resultados consolidados'],
    fields: [
      F_NUM('comprehensionScorePct', 'Comprensión promedio alcanzada (%)', '%', 90, true),
      F_AREA('participantFeedback', 'Consultas y temas pedidos para el próximo taller', 'Más ideas de desayunos rápidos en 5 minutos', true),
      F_BOOL('guardianConsentVerified', 'Consentimiento verificado en participación de menores', false),
    ],
  },
  {
    num: 80, cat: '6.8',
    title: 'Registro de asistencia y descarga de recursos educativos',
    desc: 'Control de asistencia a talleres nutricionales y trazabilidad de guías descargadas por plantel/familias.',
    host: 'documentos', tab: '6.8 Educación',
    audit: 'FALTANTE',
    evidence: 'Sin historial de asistencia a capacitaciones nutricionales ni descargas.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: INTERDISCIPLINARY_ROLES, minExport: true,
    states: ['Cerrado con actas'],
    fields: [
      F_TXT('activityRef', 'Taller o recurso educativo', 'Ciclo Educación Alimentaria Q1', true),
      F_NUM('attendeesCount', 'Asistentes efectivos', 'personas', 24, true),
      F_NUM('downloadsCount', 'Descargas registradas de guía PDF', 'descargas', 38, true),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.9 COMUNICACIÓN Y COORDINACIÓN (AX-06-081 .. AX-06-090)
  // --------------------------------------------------------------------------
  {
    num: 81, cat: '6.9',
    title: 'Derivación formal hacia Nutrición desde PF / DT / Kinesiología',
    desc: 'Circuito formal de derivación interdisciplinaria con motivo operativo (sin exponer hipótesis diagnósticas) y asignación de turno.',
    host: 'nutricion', tab: '6.9 Coordinación',
    audit: 'PARCIAL',
    evidence: 'Stage 4 AX-04-096 y Stage 5 AX-05-082 solicitan interconsulta a Nutrición; faltaba bandeja receptora en Nutrición.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: INTERDISCIPLINARY_ROLES,
    states: ['Derivación recibida', 'Turno asignado', 'Evaluado en Nutrición'],
    fields: [
      F_TXT('referringArea', 'Área derivante', 'Preparación Física / Kinesiología / DT', true),
      F_AREA('operationalReferralReason', 'Motivo de derivación (no diagnóstico)', 'Solicita orientación de hidratación y carga en doble turno', true),
      F_SEL('priorityLevel', 'Prioridad sugerida', ['Normal', 'Preferente (próximos 7 días)', 'Urgente logística competencia'], 'Normal', true),
    ],
  },
  {
    num: 82, cat: '6.9',
    title: 'Solicitud de interconsulta médica ante señales de alerta',
    desc: 'Emisión reservada de derivación médica cuando el nutricionista detecta signos que exceden el ámbito alimentario.',
    host: 'ficha_medica', tab: '6.9 Coordinación',
    audit: 'PARCIAL',
    evidence: 'ficha_medica recibe alertas generales pero no existía interconsulta formal saliente desde Nutrición.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    states: ['Interconsulta emitida', 'Recibida por Médico Deportólogo', 'Con devolución médica'],
    fields: [
      F_TXT('medicalSpecialtyTarget', 'Especialidad solicitada', 'Medicina del Deporte / Pediatría / Clínica', true, true),
      F_AREA('clinicalPrivateNotes', 'Motivo clínico reservado (solo profesionales de salud)', 'Descenso ponderal sostenido referido + fatiga persistente para valoración médica', true, true),
    ],
  },
  {
    num: 83, cat: '6.9',
    title: 'Coordinación nutricional con Preparación Física según carga',
    desc: 'Sincronización entre volumen semanal de carga PF/Training Lab y requerimientos energéticos e hídricos sin compartir notas clínicas privadas.',
    host: 'nutricion', tab: '6.9 Coordinación',
    audit: 'PARCIAL',
    evidence: 'Stage 4 AX-04-096 coordina cargas pero faltaba el puente bidireccional de gasto/hidratación desde Nutrición.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: INTERDISCIPLINARY_ROLES, sourceNotice: true,
    states: ['Sincronizado con PF'],
    fields: [
      F_SEL('microcycleLoadLevel', 'Carga del microciclo (PF)', ['Descarga / Regenerativo', 'Carga Media', 'Choque / Doble Turno', 'Competitivo'], 'Carga Media', true),
      F_AREA('pfOperationalGuidance', 'Pauta operativa compartida con PF', 'Reforzar pausas de hidratación minuto 25 y disponibilidad de fruta post-campo', true),
      F_SOURCE(),
    ],
  },
  {
    num: 84, cat: '6.9',
    title: 'Pauta alimentaria operativa en retorno deportivo con Kinesiología',
    desc: 'Articulación entre fases de readaptación RTP (Stage 5) y soporte nutricional/hidratación no invasivo.',
    host: 'kinesiologia_rtp', tab: '6.9 Coordinación',
    audit: 'PARCIAL',
    evidence: 'Stage 5 AX-05-082 pide evaluación nutricional; aquí se registra la pauta operativa coordinada.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Coordinado Kine-Nutri'],
    fields: [
      F_TXT('rtpPhaseRef', 'Fase RTP coordinada', 'Fase 3 · Readaptación progresiva en campo', true),
      F_AREA('jointPlanSummary', 'Acuerdo interdisciplinario Kinesiología + Nutrición', 'Adecuar colación previa a carga creciente sin déficit energético', true),
    ],
  },
  {
    num: 85, cat: '6.9',
    title: 'Resumen no-clínico de soporte nutricional para cuerpo técnico',
    desc: 'Emisión de parte operativo para DT/PF con cumplimiento hídrico y disponibilidad práctica, ocultando estrictamente historia clínica nutricional.',
    host: 'nutricion', tab: '6.9 Coordinación',
    audit: 'FALTANTE',
    evidence: 'No existía vista sanitizada no-clínica para DT/Entrenadores en Nutrición.',
    privacy: 'athlete_shared', protection: 'non_clinical_food_operations',
    roles: INTERDISCIPLINARY_ROLES, minExport: true,
    states: ['Emitido a Cuerpo Técnico'],
    fields: [
      F_TXT('operationalGuidanceForCoaches', 'Resumen operativo visible para CT/PF (sin clínica privada)', 'Plantel apto para doble turno con pausas hídricas cada 20 min', true),
      F_TXT('clinicalPrivateNotes', 'Nota clínica privada (OCULTA para DT/PF)', 'Se redacta solo si sos Nutricionista autorizado', false, true),
    ],
  },
  {
    num: 86, cat: '6.9',
    title: 'Comunicación segura de menú, viandas y alergias a comedor/chef',
    desc: 'Puente estricto con roles no-clínicos (Chef/Comedor) mostrando SOLO menú, porciones y alergias con fuente—nunca datos clínicos.',
    host: 'nutricion', tab: '6.9 Comedor y Cocina',
    audit: 'FALTANTE',
    evidence: 'Aunque AX-02-053..055 existen en roles, faltaba orden operativa segura hacia comedor/chef.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    calc: 'menu_allergen_coverage',
    states: ['Orden enviada a comedor', 'Confirmada por Chef / Comedor'],
    fields: [
      F_TXT('kitchenServiceDate', 'Servicio y turno de comedor', 'Almuerzo Jueves · Comedor Central', true),
      F_NUM('totalAthletesCount', 'Comensales totales', 'platos', 35, true),
      F_NUM('allergiesDeclaredCount', 'Comensales con alergias declaradas', 'personas', 3, true),
      F_NUM('adaptedMenusCount', 'Platos adaptados preparados', 'platos', 3, true),
      F_AREA('kitchenOperationalOrder', 'Instrucción operativa de menú (cero datos clínicos)', '3 platos Sin TACC aislados; fruta de estación; sin salsa pesada', true),
      F_SOURCE(),
      F_VALIDATOR(),
    ],
  },
  {
    num: 87, cat: '6.9',
    title: 'Guía familiar autorizada para menores con consentimiento verificado',
    desc: 'Entrega segura al Portal de Familias únicamente cuando existe consentimiento de tutor legal verificado y aprobación nutricional.',
    host: 'portal_familias', tab: '6.9 Comunicación Familiar',
    audit: 'PARCIAL',
    evidence: 'FamiliesPortalModule tiene pestañas de informes Stage 3/4/5 pero no nutrición con compuerta de consentimiento.',
    privacy: 'family_authorized', protection: 'strict_nutrition_clinical',
    roles: FAMILY_VISIBLE_ROLES, minorCheck: true, requiresNutri: true, sourceNotice: true,
    states: ['Pendiente consentimiento', 'Aprobada y visible en Portal Familias'],
    fields: [
      F_AREA('familySummaryText', 'Guía alimentaria familiar orientativa', 'Ideas de viandas escolares, hidratación y merienda post-club sin lenguaje restrictivo', true),
      F_SOURCE(),
      F_VALIDATOR(),
      F_BOOL('guardianConsentVerified', 'Consentimiento de tutor legal verificado', false),
      F_BOOL('coordinatorApproved', 'Aprobado para publicación familiar', false),
    ],
  },
  {
    num: 88, cat: '6.9',
    title: 'Canal de seguimiento y mensajería operativa entre consultas',
    desc: 'Registro de dudas rápidas alimentarias entre controles (ej: reemplazo por falta de un ingrediente) con respuesta profesional trazada.',
    host: 'chat', tab: '6.9 Seguimiento',
    audit: 'PARCIAL',
    evidence: 'ChatInstitucionalModule maneja mensajería general; faltaba registro estructurado vinculado a seguimiento nutricional.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: [...HEALTH_AND_LEAD, 'Atleta/Deportista', 'Alumno'],
    states: ['Consulta recibida', 'Respondida por Nutricionista'],
    fields: [
      F_TXT('questionSubject', 'Tema de seguimiento', 'Sustitución de merienda en día de lluvia', true),
      F_AREA('nutriResponseSummary', 'Respuesta orientativa registrada', 'Reemplazar tostadas por avena tibia o fruta + yogur manteniendo hidratación', true),
    ],
  },
  {
    num: 89, cat: '6.9',
    title: 'Articulación nutricional en giras con logística y delegación',
    desc: 'Sincronización de paradas en ruta, horarios de cena post-partido y disponibilidad de agua segura con Coordinación de Giras.',
    host: 'giras_logistica', tab: '6.9 Giras',
    audit: 'FALTANTE',
    evidence: 'No existía nodo de articulación nutricional en el cronograma de GirasLogisticaModule.',
    privacy: 'operational_food_allergies', protection: 'non_clinical_food_operations',
    roles: KITCHEN_OPS_ROLES, sourceNotice: true,
    states: ['Sincronizado con itinerario de gira'],
    fields: [
      F_TXT('tripCodeRef', 'Código de gira', 'GIR-2026-01', true),
      F_AREA('routeStopsFoodPlan', 'Paradas programadas y provisión hídrica', 'Parada Km 180 para colación liviana; pack 3L agua por jugador en micro', true),
      F_SOURCE(),
    ],
  },
  {
    num: 90, cat: '6.9',
    title: 'Registro auditado de intercambios y derivaciones interdisciplinarias',
    desc: 'Bitácora inmutable de qué área recibió resúmenes no-clínicos, cuándo y bajo qué rol institucional.',
    host: 'auditoria', tab: '6.9 Auditoría',
    audit: 'FALTANTE',
    evidence: 'El log general del club no discriminaba intercambios nutricionales por nivel de privacidad.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD,
    states: ['Auditado'],
    fields: [
      F_TXT('exchangeType', 'Tipo de intercambio auditado', 'Envío de lista de alergias operativas a Comedor / Giras', true),
      F_TXT('targetRoleOrArea', 'Rol / área receptora', 'Responsable de comedor deportivo', true),
      F_BOOL('clinicalFieldsRedacted', 'Campos clínicos privados omitidos / redactados', true),
    ],
  },

  // --------------------------------------------------------------------------
  // 6.10 GESTIÓN DEL CONSULTORIO NUTRICIONAL (AX-06-091 .. AX-06-100)
  // --------------------------------------------------------------------------
  {
    num: 91, cat: '6.10',
    title: 'Agenda especializada del consultorio nutricional por sede y modalidad',
    desc: 'Agenda de turnos nutricionales presenciales o virtuales por sede/consultorio con asignación de profesional matriculado.',
    host: 'turnos', tab: '6.10 Consultorio',
    audit: 'PARCIAL',
    evidence: 'BookingsModule administra espacios generales; faltaba agenda específica del consultorio de Nutrición por modalidad.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: ATHLETE_VISIBLE_ROLES,
    states: ['Disponible', 'Reservado', 'Atendido', 'Cancelado'],
    fields: [
      F_TXT('consultingRoomName', 'Consultorio / Sede', 'Consultorio Nutrición #1 · Sede Central', true),
      F_SEL('modality', 'Modalidad', ['Presencial', 'Teleconsulta Virtual', 'Evaluación en Campo'], 'Presencial', true),
      F_DATE('appointmentDateISO', 'Fecha de turno', true),
      F_TXT('timeSlot', 'Franja horaria', '15:00 - 15:45 hs', true),
    ],
  },
  {
    num: 92, cat: '6.10',
    title: 'Configuración de duración y tipo de consulta nutricional',
    desc: 'Parametrización de tiempos estándar (Ingreso 50m, ISAK 40m, Seguimiento 25m, Taller grupal 60m).',
    host: 'turnos', tab: '6.10 Consultorio',
    audit: 'PARCIAL',
    evidence: 'BookingsModule usa duración libre sin tipificación nutricional estándar.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD,
    states: ['Configuración activa'],
    fields: [
      F_SEL('consultType', 'Tipo de consulta nutricional', ['Primera Consulta / Anamnesis (50 min)', 'Evaluación Antropométrica ISAK (40 min)', 'Control de Seguimiento (25 min)', 'Planificación Grupal / Plantel (60 min)'], 'Primera Consulta / Anamnesis (50 min)', true),
      F_NUM('durationMin', 'Duración configurada', 'min', 50, true),
      F_NUM('bufferMin', 'Tiempo de higiene/registro entre turnos', 'min', 10, true),
    ],
  },
  {
    num: 93, cat: '6.10',
    title: 'Gestión de lista de espera y reasignación nutricional',
    desc: 'Cola priorizada para cubrir bajas de último momento en consultorio nutricional por disciplina y urgencia operativa.',
    host: 'turnos', tab: '6.10 Consultorio',
    audit: 'PARCIAL',
    evidence: 'BookingsModule soporta waitlist por slot individual sin prioridad nutricional por evento/competencia.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD,
    states: ['En lista de espera', 'Reasignado a turno libre'],
    fields: [
      F_TXT('waitingAthleteName', 'Deportista / Socio en espera', 'Categoría Sub-18 / Socio Fitness', true),
      F_SEL('urgencyTag', 'Prioridad de reasignación', ['Pre-gira / Competencia próxima', 'Inicio plan', 'Control mensual'], 'Pre-gira / Competencia próxima', true),
    ],
  },
  {
    num: 94, cat: '6.10',
    title: 'Registro de ausencias, reprogramaciones y puntualidad',
    desc: 'Seguimiento operativo de asistencia a turnos nutricionales, avisos previos y tasa de continuidad.',
    host: 'turnos', tab: '6.10 Consultorio',
    audit: 'PARCIAL',
    evidence: 'BookingsModule marca ausentes por slot sin analítica longitudinal del consultorio nutricional.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD,
    calc: 'service_continuity_rate',
    states: ['Registrado'],
    fields: [
      F_NUM('scheduledConsultsCount', 'Turnos programados en período', 'turnos', 40, true),
      F_NUM('completedConsultsCount', 'Consultas concretadas', 'turnos', 36, true),
      F_NUM('noShowCount', 'Ausencias sin aviso', 'ausencias', 2, true),
    ],
  },
  {
    num: 95, cat: '6.10',
    title: 'Control de paquetes, sesiones y continuidad nutricional',
    desc: 'Seguimiento de controles incluidos en plan o abono nutricional (ej: 4 controles mensuales/trimestrales) y saldo disponible.',
    host: 'turnos', tab: '6.10 Consultorio',
    audit: 'PARCIAL',
    evidence: 'No existía control específico de paquetes de consultas nutricionales.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: ATHLETE_VISIBLE_ROLES,
    calc: 'sessions_utilization',
    states: ['Paquete activo', 'Por renovar', 'Completado'],
    fields: [
      F_NUM('authorizedConsults', 'Consultas incluidas en paquete/plan', 'consultas', 6, true),
      F_NUM('usedConsults', 'Consultas realizadas', 'consultas', 4, true),
      F_DATE('packageExpiresISO', 'Vigencia hasta', false),
    ],
  },
  {
    num: 96, cat: '6.10',
    title: 'Gestión documental de fichas, consentimientos y anexos del consultorio',
    desc: 'Índice centralizado de consentimientos, autorizaciones de alergias y guías adjuntas vinculadas a cada deportista e institución.',
    host: 'documentos', tab: '6.10 Documentación',
    audit: 'PARCIAL',
    evidence: 'CommunicationAndDriveModules genera plantillas generales; faltaba índice documental nutricional.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true,
    states: ['Indexado', 'Verificado completo'],
    fields: [
      F_TXT('docCategory', 'Tipo documental', 'Consentimiento menor + Dossier alergias + Informe ISAK', true),
      F_BOOL('guardianDocAttached', 'Autorización de responsable legal adjunta (si menor)', true),
    ],
  },
  {
    num: 97, cat: '6.10',
    title: 'Bloqueo e integridad de historia nutricional cerrada con enmiendas',
    desc: 'Sellado inmutable de fichas cerradas; tras bloquear, solo admite anexos de enmienda auditados sin sobrescribir datos originales.',
    host: 'nutricion', tab: '6.10 Seguridad Clínica',
    audit: 'FALTANTE',
    evidence: 'Faltaba bloqueo inmutable y trazabilidad de enmiendas aditivas en registros nutricionales.',
    privacy: 'nutrition_clinical_private', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, lockable: true,
    states: ['Abierta', 'Cerrada y Bloqueada'],
    fields: [
      F_TXT('closingSummary', 'Síntesis de cierre de consulta', 'Evaluación inicial y entrega de guía validada', true, true),
      F_BOOL('lockImmediately', 'Bloquear registro al guardar (solo enmiendas aditivas posteriores)', true),
    ],
  },
  {
    num: 98, cat: '6.10',
    title: 'Exportación minimizada y control de privacidad en informes nutricionales',
    desc: 'Emisión CSV/PDF minimizada con iniciales del paciente, DNI enmascarado y redacción automática de notas clínicas para roles no habilitados.',
    host: 'reportes', tab: '6.10 Privacidad y Reportes',
    audit: 'FALTANTE',
    evidence: 'Los exportadores previos en saludUtils exponían DNI y datos sin minimización ni redacción por rol.',
    privacy: 'nutrition_clinical_team', protection: 'strict_nutrition_clinical',
    roles: HEALTH_AND_LEAD, requiresNutri: true, minExport: true,
    states: ['Exportación minimizada ejecutada'],
    fields: [
      F_SEL('exportMode', 'Nivel de exportación', ['Minimizada operativa (iniciales + DNI enmascarado)', 'Resumen nutricional autorizado (profesionales salud)'], 'Minimizada operativa (iniciales + DNI enmascarado)', true),
      F_TXT('exportPurpose', 'Motivo de emisión', 'Auditoría interna / entrega institucional segura', true),
    ],
  },
  {
    num: 99, cat: '6.10',
    title: 'Cierre mensual de atención, adherencia y ocupación del consultorio',
    desc: 'Tablero de indicadores mensuales del servicio nutricional: consultas realizadas, asistencia, adherencia media y cobertura de alergias.',
    host: 'reportes', tab: '6.10 Cierre Mensual',
    audit: 'FALTANTE',
    evidence: 'AnalyticsSuiteModules no incluía KPIs específicos del consultorio nutricional.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD, minExport: true,
    calc: 'service_continuity_rate',
    states: ['Borrador mensual', 'Cierre mensual aprobado'],
    fields: [
      F_TXT('monthLabel', 'Período de cierre', '2026-04 · Abril', true),
      F_NUM('scheduledConsultsCount', 'Consultas agendadas', 'turnos', 48, true),
      F_NUM('completedConsultsCount', 'Consultas concretadas', 'turnos', 44, true),
      F_NUM('noShowCount', 'Ausencias', 'ausencias', 4, true),
      F_AREA('monthlyExecutiveNote', 'Resumen ejecutivo no-clínico del servicio', 'Alta demanda pre-torneo juvenil; 100% cobertura de alergias declaradas en giras', true),
    ],
  },
  {
    num: 100, cat: '6.10',
    title: 'Retención documental, auditoría de accesos y carga masiva idempotente',
    desc: 'Políticas de conservación de historia nutricional (extensión en menores), bitácora de accesos y carga masiva con vista previa e idempotencia.',
    host: 'auditoria', tab: '6.10 Gobernanza',
    audit: 'FALTANTE',
    evidence: 'No existía política de retención nutricional ni importación masiva idempotente con vista previa.',
    privacy: 'service_operations', protection: 'administrative_service',
    roles: HEALTH_AND_LEAD, requiresNutri: true, batch: true, minExport: true,
    calc: 'retention_deadline',
    states: ['Política activa', 'Lote ejecutado'],
    fields: [
      F_NUM('retentionYears', 'Plazo de conservación documental', 'años', 10, true),
      F_BOOL('autoExtendForMinors', 'Extender plazo automáticamente hasta mayoría de edad + 10 años', true),
      F_TXT('auditPolicyOwner', 'Responsable de custodia y auditoría', 'Coordinación Nutrición / Dirección', true),
    ],
  },
];

export const ATHLONIX_STAGE6_CAPABILITIES: Ax06CapabilityProfile[] = RAW_STAGE6_DEFS.map((d) => {
  const code = `AX-06-${String(d.num).padStart(3, '0')}`;
  const catMeta = ATHLONIX_STAGE6_CATEGORIES.find((c) => c.id === d.cat)!;
  return {
    id: code.toLowerCase(),
    number: d.num,
    code,
    categoryId: d.cat,
    categoryName: catMeta.name,
    title: d.title,
    description: d.desc,
    hostModuleId: d.host,
    hostTab: d.tab,
    auditBaseline: d.audit,
    auditEvidence: d.evidence,
    allowedRoles: d.roles || HEALTH_AND_LEAD,
    privacyTier: d.privacy,
    protectionLevel: d.protection,
    requiresMinorConsentCheck: Boolean(d.minorCheck),
    requiresNutritionClinicalAuthor: Boolean(d.requiresNutri),
    requiresSourceAndValidationNotice: Boolean(d.sourceNotice),
    supportsLocking: Boolean(d.lockable),
    supportsMinimizedExport: Boolean(d.minExport),
    supportsBatch: Boolean(d.batch),
    calculatorKind: d.calc || 'none',
    workflowStates:
      d.states.length >= 2
        ? d.states
        : d.states[0] === 'Registrado'
          ? ['Registrado', 'Validado']
          : ['Borrador', ...(d.states.length ? d.states : ['Registrado'])],
    fields: d.fields,
  };
});

export function getStage6Capability(code: string): Ax06CapabilityProfile | undefined {
  return ATHLONIX_STAGE6_CAPABILITIES.find((c) => c.code === code);
}

export function getStage6AuditSummary() {
  const total = ATHLONIX_STAGE6_CAPABILITIES.length;
  const existente = ATHLONIX_STAGE6_CAPABILITIES.filter((c) => c.auditBaseline === 'EXISTENTE').length;
  const parcial = ATHLONIX_STAGE6_CAPABILITIES.filter((c) => c.auditBaseline === 'PARCIAL').length;
  const faltante = ATHLONIX_STAGE6_CAPABILITIES.filter((c) => c.auditBaseline === 'FALTANTE').length;
  return { total, existente, parcial, faltante };
}
