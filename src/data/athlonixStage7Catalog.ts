import type { SportProRole } from '../types/sportpro.ts';

export type Ax07CategoryId =
  | '7.1'
  | '7.2'
  | '7.3'
  | '7.4'
  | '7.5'
  | '7.6'
  | '7.7'
  | '7.8'
  | '7.9'
  | '7.10';

export type Ax07AuditStatus = 'EXISTENTE' | 'PARCIAL' | 'FALTANTE';

export type Stage7PrivacyTier =
  | 'special_diet_clinical_private'
  | 'nutrition_professional_team'
  | 'operational_food_allergies'
  | 'kitchen_operations'
  | 'athlete_shared'
  | 'family_authorized'
  | 'service_operations';

export type Stage7ProtectionLevel =
  | 'strict_nutrition_clinical'
  | 'non_clinical_food_operations'
  | 'administrative_service';

export type Stage7CalculatorKind =
  | 'recipe_scaler'
  | 'unit_converter'
  | 'local_nutrition'
  | 'variant_comparator'
  | 'yield_merma'
  | 'cost_breakdown'
  | 'menu_variety'
  | 'shopping_consolidator'
  | 'haccp_temperature'
  | 'travel_kit_planner'
  | 'quality_audit'
  | 'none';

export type Stage7FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'checkbox'
  | 'date'
  | 'time';

export interface Ax07FieldDef {
  key: string;
  label: string;
  type: Stage7FieldType;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  unit?: string;
}

export interface Ax07CapabilityProfile {
  number: number;
  code: string;
  categoryId: Ax07CategoryId;
  categoryTitle: string;
  title: string;
  description: string;
  auditBaseline: Ax07AuditStatus;
  auditEvidence: string;
  hostModuleId: string;
  hostTab: string;
  allowedRoles: SportProRole[];
  privacyTier: Stage7PrivacyTier;
  protectionLevel: Stage7ProtectionLevel;
  requiresNutritionProfessionalValidation?: boolean;
  requiresMinorConsentCheck?: boolean;
  requiresSourceNotice?: boolean;
  requiresClinicalDietAccess?: boolean;
  lockable: boolean;
  supportsBatch?: boolean;
  calculatorKind: Stage7CalculatorKind;
  workflowStates: string[];
  fields: Ax07FieldDef[];
}

export interface Ax07CategoryMeta {
  id: Ax07CategoryId;
  title: string;
  shortTitle: string;
  description: string;
  hostModules: string[];
  accentHex: string;
}

export const STAGE7_NON_DIAGNOSTIC_NOTICE =
  'Módulo de Cocina, Comedor, Menús y Calidad Alimentaria ATHLONIX. No genera diagnósticos médicos, tratamientos ni dietas terapéuticas clínicas automáticas. Las preparaciones, tablas locales de composición, alérgenos declarados y costos son orientativos/operativos y requieren fuente declarada más validación del Lic. en Nutrición cuando corresponda.';

export const STAGE7_SOURCE_ESTIMATION_NOTICE =
  'Cálculo local referencial basado en tablas públicas declaradas (ARGENFOODS UNLu / CENEXA / USDA FDC) y pesos brutos/netos estimados. Cero APIs externas de IA.';

export const ATHLONIX_STAGE7_CATEGORIES: Ax07CategoryMeta[] = [
  {
    id: '7.1',
    title: '7.1 Biblioteca de recetas',
    shortTitle: 'Recetas',
    description:
      'Fichas técnicas con ingredientes pesados, porciones, tiempos, momentos del día, técnicas, costo por ración, foto del establecimiento, versión familiar/individual y control de autoría y cambios.',
    hostModules: ['bufet_cantina', 'nutricion'],
    accentHex: '#C96846',
  },
  {
    id: '7.2',
    title: '7.2 Filtros y necesidades alimentarias',
    shortTitle: 'Necesidades',
    description:
      'Colecciones filtrables sin alérgenos declarados, Sin TACC verificado, sin lácteos, vegetariano deportivo, vegano con revisión profesional, texturas adaptadas, bajo costo, cocción en lote y pre-entreno rápido.',
    hostModules: ['nutricion', 'bufet_cantina', 'ficha_medica'],
    accentHex: '#2E8B6D',
  },
  {
    id: '7.3',
    title: '7.3 Menús y ciclos de comidas',
    shortTitle: 'Menús',
    description:
      'Planificadores semanales, rotativos mensuales, concentraciones, campus multi-día, franjas de entreno, edad/servicio, multideporte, estacionalidad, variedad y aprobación profesional institucional.',
    hostModules: ['bufet_cantina', 'nutricion', 'campus_clinicas', 'eventos'],
    accentHex: '#3B7DDD',
  },
  {
    id: '7.4',
    title: '7.4 Cálculo y composición de recetas',
    shortTitle: 'Composición',
    description:
      'Escalado automático por comensales, conversión culinaria, matemática nutricional desde base local, comparación de variantes, rendimiento real tras cocción, merma, ficha de alérgenos, costos y versionado.',
    hostModules: ['nutricion', 'bufet_cantina'],
    accentHex: '#735EC2',
  },
  {
    id: '7.5',
    title: '7.5 Organización de compras',
    shortTitle: 'Compras',
    description:
      'Lista derivada del menú semanal, consolidación de repetidos, stock mínimo, padrón de proveedores alimentarios, comparador de precios internos, plan estacional, recepción por lote, vencimientos, trazabilidad y alertas de faltantes.',
    hostModules: ['compras_proveedores', 'inventario'],
    accentHex: '#C68A32',
  },
  {
    id: '7.6',
    title: '7.6 Producción de cocina',
    shortTitle: 'Cocina',
    description:
      'Orden diaria, hoja de producción por raciones, responsables, secuencia de tareas, control térmico interno, enfriamiento/conservación, higiene por estación, utensilios/superficies, incidentes y cierre de producción.',
    hostModules: ['bufet_cantina', 'inventario'],
    accentHex: '#C83246',
  },
  {
    id: '7.7',
    title: '7.7 Servicio de comedor',
    shortTitle: 'Comedor',
    description:
      'Reserva de turnos, raciones por equipo, menú efectivamente entregado, dietas especiales autorizadas bajo resguardo clínico, identificación privada de raciones, rechazos/cambios, encuestas, desperdicio, consumo y preferencias.',
    hostModules: ['bufet_cantina', 'portal_deportista', 'nutricion'],
    accentHex: '#2B8499',
  },
  {
    id: '7.8',
    title: '7.8 Preparación para viajes',
    shortTitle: 'Viajes',
    description:
      'Listados por duración, kits de colaciones por tramo, aprovisionamiento en ruta, menús en hoteles/sedes, hoja de restricciones autorizadas, control de conservadoras, entrega de viandas, hidratación, plan de demoras y dossier de delegación.',
    hostModules: ['giras_logistica', 'campus_clinicas'],
    accentHex: '#3B7DDD',
  },
  {
    id: '7.9',
    title: '7.9 Educación culinaria',
    shortTitle: 'Educación',
    description:
      'Recetario formativo juvenil, talleres de desayuno, guías de meriendas, cursos para familias, videos instructivos internos, fichas de técnicas saludables, calendario y evaluación de talleres, higiene y recetas económicas locales.',
    hostModules: ['documentos', 'cursos', 'portal_familias', 'portal_deportista'],
    accentHex: '#B54B74',
  },
  {
    id: '7.10',
    title: '7.10 Control de calidad alimentaria',
    shortTitle: 'Calidad',
    description:
      'Recepción con criterios de aceptación, cadena de frío documentada, limpieza de equipos, matriz de alérgenos por zona, protocolo contaminación cruzada, retiro preventivo de lote, reclamos, auditoría de menú, satisfacción y cierre mensual.',
    hostModules: ['auditoria', 'reportes', 'bufet_cantina', 'compras_proveedores'],
    accentHex: '#2B8499',
  },
];

// ============================================================================
// BASE LOCAL DE ALIMENTOS (SIN IA PAGA — TABLA REFERENCIAL ARGENFOODS/CENEXA/USDA)
// ============================================================================
export interface LocalFoodCompositionItem {
  id: string;
  name: string;
  foodGroup:
    | 'Cereales & Tubérculos'
    | 'Proteínas Animales'
    | 'Legumbres & Vegetales'
    | 'Lácteos & Alternativas'
    | 'Frutas'
    | 'Grasas & Semillas'
    | 'Condimentos & Otros';
  unitDefault: 'g' | 'ml' | 'unidad';
  gramsPerUnit?: number;
  kcalPer100g: number;
  proteinGPer100g: number;
  carbsGPer100g: number;
  fatGPer100g: number;
  fiberGPer100g: number;
  sodiumMgPer100g: number;
  ironMgPer100g: number;
  calciumMgPer100g: number;
  defaultMermaPct: number;
  estimatedCostPerKgARS: number;
  allergens: string[];
  glutenFreeVerified: boolean;
  dairyFree: boolean;
  vegetarian: boolean;
  vegan: boolean;
  sourceRef: string;
}

export const STAGE7_LOCAL_FOOD_DB: LocalFoodCompositionItem[] = [
  {
    id: 'food_arroz_blanco',
    name: 'Arroz blanco largo fino (crudo)',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 360,
    proteinGPer100g: 7.0,
    carbsGPer100g: 79.0,
    fatGPer100g: 0.6,
    fiberGPer100g: 1.3,
    sodiumMgPer100g: 4,
    ironMgPer100g: 0.8,
    calciumMgPer100g: 10,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 2150,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Tabla Oficial Argentina',
  },
  {
    id: 'food_arroz_integral',
    name: 'Arroz integral (crudo)',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 356,
    proteinGPer100g: 7.8,
    carbsGPer100g: 75.5,
    fatGPer100g: 2.6,
    fiberGPer100g: 3.5,
    sodiumMgPer100g: 7,
    ironMgPer100g: 1.5,
    calciumMgPer100g: 23,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 2650,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Tabla Oficial Argentina',
  },
  {
    id: 'food_avena',
    name: 'Avena arrollada tradicional',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 378,
    proteinGPer100g: 13.5,
    carbsGPer100g: 66.0,
    fatGPer100g: 6.8,
    fiberGPer100g: 10.2,
    sodiumMgPer100g: 5,
    ironMgPer100g: 4.3,
    calciumMgPer100g: 54,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 2890,
    allergens: ['gluten_traza'],
    glutenFreeVerified: false,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Cereales',
  },
  {
    id: 'food_avena_sintacc',
    name: 'Avena certificada Sin TACC',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 374,
    proteinGPer100g: 13.0,
    carbsGPer100g: 65.5,
    fatGPer100g: 6.5,
    fiberGPer100g: 10.0,
    sodiumMgPer100g: 4,
    ironMgPer100g: 4.1,
    calciumMgPer100g: 52,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 4950,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ANMAT Listado Oficial ALG Sin TACC',
  },
  {
    id: 'food_fideos_semola',
    name: 'Fideos secos de sémola de trigo',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 358,
    proteinGPer100g: 12.2,
    carbsGPer100g: 73.0,
    fatGPer100g: 1.5,
    fiberGPer100g: 3.1,
    sodiumMgPer100g: 6,
    ironMgPer100g: 1.4,
    calciumMgPer100g: 21,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 2400,
    allergens: ['gluten'],
    glutenFreeVerified: false,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Pastas',
  },
  {
    id: 'food_fideos_maiz_sintacc',
    name: 'Fideos de maíz / arroz Sin TACC',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 354,
    proteinGPer100g: 7.2,
    carbsGPer100g: 78.0,
    fatGPer100g: 1.2,
    fiberGPer100g: 2.4,
    sodiumMgPer100g: 5,
    ironMgPer100g: 0.9,
    calciumMgPer100g: 14,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 4200,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ANMAT Listado Oficial ALG Sin TACC',
  },
  {
    id: 'food_papa',
    name: 'Papa blanca (con cáscara, bruta)',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 77,
    proteinGPer100g: 2.0,
    carbsGPer100g: 17.5,
    fatGPer100g: 0.1,
    fiberGPer100g: 2.1,
    sodiumMgPer100g: 6,
    ironMgPer100g: 0.8,
    calciumMgPer100g: 12,
    defaultMermaPct: 18,
    estimatedCostPerKgARS: 1250,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Vegetales',
  },
  {
    id: 'food_batata',
    name: 'Batata / Boniato (bruta)',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    kcalPer100g: 86,
    proteinGPer100g: 1.6,
    carbsGPer100g: 20.1,
    fatGPer100g: 0.1,
    fiberGPer100g: 3.0,
    sodiumMgPer100g: 36,
    ironMgPer100g: 0.6,
    calciumMgPer100g: 30,
    defaultMermaPct: 16,
    estimatedCostPerKgARS: 1450,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Vegetales',
  },
  {
    id: 'food_pollo_pechuga',
    name: 'Pechuga de pollo sin piel ni hueso',
    foodGroup: 'Proteínas Animales',
    unitDefault: 'g',
    kcalPer100g: 118,
    proteinGPer100g: 23.1,
    carbsGPer100g: 0.0,
    fatGPer100g: 2.6,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 65,
    ironMgPer100g: 0.7,
    calciumMgPer100g: 11,
    defaultMermaPct: 6,
    estimatedCostPerKgARS: 7400,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: false,
    vegan: false,
    sourceRef: 'ARGENFOODS UNLu · Carnes y Aves',
  },
  {
    id: 'food_carne_magra',
    name: 'Carne vacuna magra (nalga / peceto)',
    foodGroup: 'Proteínas Animales',
    unitDefault: 'g',
    kcalPer100g: 138,
    proteinGPer100g: 22.4,
    carbsGPer100g: 0.0,
    fatGPer100g: 4.8,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 58,
    ironMgPer100g: 2.6,
    calciumMgPer100g: 9,
    defaultMermaPct: 8,
    estimatedCostPerKgARS: 10800,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: false,
    vegan: false,
    sourceRef: 'ARGENFOODS UNLu · Carnes',
  },
  {
    id: 'food_merluza',
    name: 'Filete de merluza sin espinas',
    foodGroup: 'Proteínas Animales',
    unitDefault: 'g',
    kcalPer100g: 88,
    proteinGPer100g: 18.2,
    carbsGPer100g: 0.0,
    fatGPer100g: 1.5,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 82,
    ironMgPer100g: 0.6,
    calciumMgPer100g: 24,
    defaultMermaPct: 5,
    estimatedCostPerKgARS: 8900,
    allergens: ['pescado'],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: false,
    vegan: false,
    sourceRef: 'ARGENFOODS UNLu · Pescados',
  },
  {
    id: 'food_atun_agua',
    name: 'Atún al natural escurrido',
    foodGroup: 'Proteínas Animales',
    unitDefault: 'g',
    kcalPer100g: 112,
    proteinGPer100g: 25.0,
    carbsGPer100g: 0.0,
    fatGPer100g: 1.0,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 290,
    ironMgPer100g: 1.3,
    calciumMgPer100g: 14,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 14200,
    allergens: ['pescado'],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: false,
    vegan: false,
    sourceRef: 'USDA FDC · Referencia Local',
  },
  {
    id: 'food_huevo',
    name: 'Huevo de gallina entero (unidad 55g neto)',
    foodGroup: 'Proteínas Animales',
    unitDefault: 'unidad',
    gramsPerUnit: 55,
    kcalPer100g: 143,
    proteinGPer100g: 12.6,
    carbsGPer100g: 0.7,
    fatGPer100g: 9.8,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 140,
    ironMgPer100g: 1.8,
    calciumMgPer100g: 56,
    defaultMermaPct: 11,
    estimatedCostPerKgARS: 4800,
    allergens: ['huevo'],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: false,
    sourceRef: 'ARGENFOODS UNLu · Huevos',
  },
  {
    id: 'food_lentejas',
    name: 'Lentejas secas (crudas)',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 338,
    proteinGPer100g: 24.6,
    carbsGPer100g: 56.0,
    fatGPer100g: 1.1,
    fiberGPer100g: 11.4,
    sodiumMgPer100g: 6,
    ironMgPer100g: 7.5,
    calciumMgPer100g: 56,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 3100,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Legumbres',
  },
  {
    id: 'food_garbanzos',
    name: 'Garbanzos secos (crudos)',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 358,
    proteinGPer100g: 19.5,
    carbsGPer100g: 60.5,
    fatGPer100g: 5.5,
    fiberGPer100g: 12.2,
    sodiumMgPer100g: 24,
    ironMgPer100g: 6.2,
    calciumMgPer100g: 105,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 3250,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Legumbres',
  },
  {
    id: 'food_tofu',
    name: 'Tofu firme de soja',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 98,
    proteinGPer100g: 11.2,
    carbsGPer100g: 2.1,
    fatGPer100g: 5.2,
    fiberGPer100g: 0.9,
    sodiumMgPer100g: 9,
    ironMgPer100g: 2.7,
    calciumMgPer100g: 340,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 6800,
    allergens: ['soja'],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'USDA FDC · Referencia Local',
  },
  {
    id: 'food_zanahoria',
    name: 'Zanahoria fresca',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 41,
    proteinGPer100g: 0.9,
    carbsGPer100g: 9.6,
    fatGPer100g: 0.2,
    fiberGPer100g: 2.8,
    sodiumMgPer100g: 69,
    ironMgPer100g: 0.3,
    calciumMgPer100g: 33,
    defaultMermaPct: 14,
    estimatedCostPerKgARS: 1300,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Vegetales',
  },
  {
    id: 'food_tomate',
    name: 'Tomate redondo maduro',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 18,
    proteinGPer100g: 0.9,
    carbsGPer100g: 3.9,
    fatGPer100g: 0.2,
    fiberGPer100g: 1.2,
    sodiumMgPer100g: 5,
    ironMgPer100g: 0.3,
    calciumMgPer100g: 10,
    defaultMermaPct: 8,
    estimatedCostPerKgARS: 2100,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Vegetales',
  },
  {
    id: 'food_espinaca',
    name: 'Espinaca fresca lavada',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 23,
    proteinGPer100g: 2.9,
    carbsGPer100g: 3.6,
    fatGPer100g: 0.4,
    fiberGPer100g: 2.2,
    sodiumMgPer100g: 79,
    ironMgPer100g: 2.7,
    calciumMgPer100g: 99,
    defaultMermaPct: 22,
    estimatedCostPerKgARS: 2900,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Vegetales',
  },
  {
    id: 'food_brocoli',
    name: 'Brócoli en floretes',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 34,
    proteinGPer100g: 2.8,
    carbsGPer100g: 6.6,
    fatGPer100g: 0.4,
    fiberGPer100g: 2.6,
    sodiumMgPer100g: 33,
    ironMgPer100g: 0.7,
    calciumMgPer100g: 47,
    defaultMermaPct: 25,
    estimatedCostPerKgARS: 3100,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Vegetales',
  },
  {
    id: 'food_calabaza',
    name: 'Zapallo anco / Calabaza (bruta)',
    foodGroup: 'Legumbres & Vegetales',
    unitDefault: 'g',
    kcalPer100g: 38,
    proteinGPer100g: 1.0,
    carbsGPer100g: 9.2,
    fatGPer100g: 0.1,
    fiberGPer100g: 1.8,
    sodiumMgPer100g: 4,
    ironMgPer100g: 0.6,
    calciumMgPer100g: 28,
    defaultMermaPct: 24,
    estimatedCostPerKgARS: 1150,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Vegetales',
  },
  {
    id: 'food_banana',
    name: 'Banana mediana (neta sin cáscara)',
    foodGroup: 'Frutas',
    unitDefault: 'g',
    gramsPerUnit: 115,
    kcalPer100g: 89,
    proteinGPer100g: 1.1,
    carbsGPer100g: 22.8,
    fatGPer100g: 0.3,
    fiberGPer100g: 2.6,
    sodiumMgPer100g: 1,
    ironMgPer100g: 0.3,
    calciumMgPer100g: 5,
    defaultMermaPct: 32,
    estimatedCostPerKgARS: 2450,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Frutas',
  },
  {
    id: 'food_manzana',
    name: 'Manzana roja fresca',
    foodGroup: 'Frutas',
    unitDefault: 'g',
    gramsPerUnit: 150,
    kcalPer100g: 52,
    proteinGPer100g: 0.3,
    carbsGPer100g: 13.8,
    fatGPer100g: 0.2,
    fiberGPer100g: 2.4,
    sodiumMgPer100g: 1,
    ironMgPer100g: 0.1,
    calciumMgPer100g: 6,
    defaultMermaPct: 12,
    estimatedCostPerKgARS: 2300,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Frutas',
  },
  {
    id: 'food_naranja',
    name: 'Naranja de ombligo / jugo',
    foodGroup: 'Frutas',
    unitDefault: 'g',
    gramsPerUnit: 160,
    kcalPer100g: 47,
    proteinGPer100g: 0.9,
    carbsGPer100g: 11.8,
    fatGPer100g: 0.1,
    fiberGPer100g: 2.4,
    sodiumMgPer100g: 0,
    ironMgPer100g: 0.1,
    calciumMgPer100g: 40,
    defaultMermaPct: 28,
    estimatedCostPerKgARS: 1550,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Frutas',
  },
  {
    id: 'food_leche_descremada',
    name: 'Leche fluida parcialmente descremada',
    foodGroup: 'Lácteos & Alternativas',
    unitDefault: 'ml',
    kcalPer100g: 42,
    proteinGPer100g: 3.3,
    carbsGPer100g: 4.9,
    fatGPer100g: 1.0,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 45,
    ironMgPer100g: 0.1,
    calciumMgPer100g: 120,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 1650,
    allergens: ['lacteos'],
    glutenFreeVerified: true,
    dairyFree: false,
    vegetarian: true,
    vegan: false,
    sourceRef: 'ARGENFOODS UNLu · Lácteos',
  },
  {
    id: 'food_yogur_natural',
    name: 'Yogur natural firme descremado',
    foodGroup: 'Lácteos & Alternativas',
    unitDefault: 'g',
    kcalPer100g: 56,
    proteinGPer100g: 4.5,
    carbsGPer100g: 6.2,
    fatGPer100g: 1.2,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 55,
    ironMgPer100g: 0.1,
    calciumMgPer100g: 145,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 3400,
    allergens: ['lacteos'],
    glutenFreeVerified: true,
    dairyFree: false,
    vegetarian: true,
    vegan: false,
    sourceRef: 'ARGENFOODS UNLu · Lácteos',
  },
  {
    id: 'food_queso_fresco',
    name: 'Queso port salut magro Sin TACC',
    foodGroup: 'Lácteos & Alternativas',
    unitDefault: 'g',
    kcalPer100g: 235,
    proteinGPer100g: 21.5,
    carbsGPer100g: 1.2,
    fatGPer100g: 15.8,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 410,
    ironMgPer100g: 0.3,
    calciumMgPer100g: 640,
    defaultMermaPct: 2,
    estimatedCostPerKgARS: 9600,
    allergens: ['lacteos'],
    glutenFreeVerified: true,
    dairyFree: false,
    vegetarian: true,
    vegan: false,
    sourceRef: 'ANMAT Sin TACC / CENEXA',
  },
  {
    id: 'food_bebida_soja',
    name: 'Bebida vegetal de soja fortificada',
    foodGroup: 'Lácteos & Alternativas',
    unitDefault: 'ml',
    kcalPer100g: 44,
    proteinGPer100g: 3.2,
    carbsGPer100g: 3.5,
    fatGPer100g: 1.8,
    fiberGPer100g: 0.6,
    sodiumMgPer100g: 38,
    ironMgPer100g: 0.6,
    calciumMgPer100g: 120,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 3150,
    allergens: ['soja'],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'USDA FDC · Bebidas vegetales',
  },
  {
    id: 'food_aceite_oliva',
    name: 'Aceite de oliva extra virgen',
    foodGroup: 'Grasas & Semillas',
    unitDefault: 'ml',
    kcalPer100g: 884,
    proteinGPer100g: 0.0,
    carbsGPer100g: 0.0,
    fatGPer100g: 100.0,
    fiberGPer100g: 0.0,
    sodiumMgPer100g: 0,
    ironMgPer100g: 0.0,
    calciumMgPer100g: 0,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 16500,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Aceites',
  },
  {
    id: 'food_palta',
    name: 'Palta / Aguacate fresca (pulpa)',
    foodGroup: 'Grasas & Semillas',
    unitDefault: 'g',
    kcalPer100g: 160,
    proteinGPer100g: 2.0,
    carbsGPer100g: 8.5,
    fatGPer100g: 14.7,
    fiberGPer100g: 6.7,
    sodiumMgPer100g: 7,
    ironMgPer100g: 0.6,
    calciumMgPer100g: 12,
    defaultMermaPct: 26,
    estimatedCostPerKgARS: 5900,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'USDA FDC · Referencia Local',
  },
  {
    id: 'food_mani_pasta',
    name: 'Pasta de maní 100% natural sin azúcar',
    foodGroup: 'Grasas & Semillas',
    unitDefault: 'g',
    kcalPer100g: 588,
    proteinGPer100g: 25.0,
    carbsGPer100g: 20.0,
    fatGPer100g: 50.0,
    fiberGPer100g: 6.0,
    sodiumMgPer100g: 17,
    ironMgPer100g: 1.9,
    calciumMgPer100g: 49,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 7200,
    allergens: ['mani'],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Semillas y Frutos',
  },
  {
    id: 'food_almendras',
    name: 'Almendras crudas peladas',
    foodGroup: 'Grasas & Semillas',
    unitDefault: 'g',
    kcalPer100g: 579,
    proteinGPer100g: 21.2,
    carbsGPer100g: 21.6,
    fatGPer100g: 49.9,
    fiberGPer100g: 12.5,
    sodiumMgPer100g: 1,
    ironMgPer100g: 3.7,
    calciumMgPer100g: 269,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 17900,
    allergens: ['frutos_secos'],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'USDA FDC · Frutos secos',
  },
  {
    id: 'food_pan_integral',
    name: 'Pan integral de molde artesanal',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    gramsPerUnit: 30,
    kcalPer100g: 252,
    proteinGPer100g: 9.2,
    carbsGPer100g: 46.0,
    fatGPer100g: 3.4,
    fiberGPer100g: 6.0,
    sodiumMgPer100g: 420,
    ironMgPer100g: 2.4,
    calciumMgPer100g: 85,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 3800,
    allergens: ['gluten'],
    glutenFreeVerified: false,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ARGENFOODS UNLu · Panificados',
  },
  {
    id: 'food_galleta_arroz',
    name: 'Galletas de arroz inflado Sin TACC',
    foodGroup: 'Cereales & Tubérculos',
    unitDefault: 'g',
    gramsPerUnit: 10,
    kcalPer100g: 387,
    proteinGPer100g: 8.1,
    carbsGPer100g: 81.5,
    fatGPer100g: 2.8,
    fiberGPer100g: 4.2,
    sodiumMgPer100g: 210,
    ironMgPer100g: 1.5,
    calciumMgPer100g: 12,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 6400,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'ANMAT Listado Oficial ALG Sin TACC',
  },
  {
    id: 'food_miel',
    name: 'Miel pura de abejas',
    foodGroup: 'Condimentos & Otros',
    unitDefault: 'g',
    kcalPer100g: 304,
    proteinGPer100g: 0.3,
    carbsGPer100g: 82.4,
    fatGPer100g: 0.0,
    fiberGPer100g: 0.2,
    sodiumMgPer100g: 4,
    ironMgPer100g: 0.4,
    calciumMgPer100g: 6,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 5900,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: false,
    sourceRef: 'ARGENFOODS UNLu · Azúcares',
  },
  {
    id: 'food_cacao_amargo',
    name: 'Cacao amargo en polvo 100%',
    foodGroup: 'Condimentos & Otros',
    unitDefault: 'g',
    kcalPer100g: 228,
    proteinGPer100g: 19.6,
    carbsGPer100g: 57.9,
    fatGPer100g: 13.7,
    fiberGPer100g: 33.2,
    sodiumMgPer100g: 21,
    ironMgPer100g: 13.9,
    calciumMgPer100g: 128,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 14500,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'USDA FDC · Referencia Local',
  },
  {
    id: 'food_agua',
    name: 'Agua potable / mineral baja mineralización',
    foodGroup: 'Condimentos & Otros',
    unitDefault: 'ml',
    kcalPer100g: 0,
    proteinGPer100g: 0,
    carbsGPer100g: 0,
    fatGPer100g: 0,
    fiberGPer100g: 0,
    sodiumMgPer100g: 2,
    ironMgPer100g: 0,
    calciumMgPer100g: 3,
    defaultMermaPct: 0,
    estimatedCostPerKgARS: 450,
    allergens: [],
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    sourceRef: 'Código Alimentario Argentino',
  },
];

export const STAGE7_ALLERGEN_LIST = [
  { code: 'gluten', label: 'Gluten / TACC (Trigo, Avena, Cebada, Centeno)' },
  { code: 'gluten_traza', label: 'Posibles trazas de gluten' },
  { code: 'lacteos', label: 'Lácteos / Proteína de leche y lactosa' },
  { code: 'huevo', label: 'Huevo y ovoproductos' },
  { code: 'soja', label: 'Soja y derivados' },
  { code: 'mani', label: 'Maní' },
  { code: 'frutos_secos', label: 'Frutos secos de cáscara (almendra, nuez, avellana)' },
  { code: 'pescado', label: 'Pescados y mariscos' },
  { code: 'sesamo', label: 'Sésamo' },
] as const;

export const STAGE7_CULINARY_UNITS = [
  { id: 'g', label: 'Gramos (g)', gramsFactor: 1 },
  { id: 'kg', label: 'Kilogramos (kg)', gramsFactor: 1000 },
  { id: 'mg', label: 'Miligramos (mg)', gramsFactor: 0.001 },
  { id: 'ml', label: 'Mililitros (ml)', gramsFactor: 1 },
  { id: 'l', label: 'Litros (l)', gramsFactor: 1000 },
  { id: 'taza', label: 'Taza medidora (240 ml / ~200g)', gramsFactor: 200 },
  { id: 'cda', label: 'Cucharada sopera (15 ml / ~15g)', gramsFactor: 15 },
  { id: 'cdta', label: 'Cucharadita té (5 ml / ~5g)', gramsFactor: 5 },
  { id: 'unidad', label: 'Unidad estándar (según alimento)', gramsFactor: 60 },
] as const;

export const STAGE7_HACCP_THRESHOLDS = {
  recepcionRefrigeradaMaxC: 4,
  recepcionCongeladaMaxC: -18,
  coccionNucleoMinC: 75,
  mantenimientoCalienteMinC: 65,
  enfriamientoPaso1MaxC: 20, // 60 -> 20 C en <= 2h
  enfriamientoPaso2MaxC: 4, // 20 -> 4 C en <= 4h
  heladeraOperativaMaxC: 4,
  freezerOperativoMaxC: -18,
  viandaFriaTransporteMaxC: 5,
};

export interface Stage7SampleRecipeTemplate {
  id: string;
  name: string;
  moment: 'Desayuno' | 'Almuerzo' | 'Merienda' | 'Cena' | 'Colación Pre-Entreno';
  technique: string;
  baseServings: number;
  prepTimeMin: number;
  cookTimeMin: number;
  glutenFreeVerified: boolean;
  dairyFree: boolean;
  vegetarian: boolean;
  vegan: boolean;
  lowCost: boolean;
  batchCookingReady: boolean;
  noImmediateFridge: boolean;
  quickPreTraining: boolean;
  adaptedTextureOption: string;
  sourceRef: string;
  authorName: string;
  ingredients: Array<{ foodId: string; quantityGrams: number }>;
}

export const STAGE7_SAMPLE_RECIPES: Stage7SampleRecipeTemplate[] = [
  {
    id: 'rec_bowl_pollo_arroz',
    name: 'Bowl Deportivo de Pollo al Horno, Arroz y Calabaza Asada',
    moment: 'Almuerzo',
    technique: 'Horneado / Vapor controlado',
    baseServings: 10,
    prepTimeMin: 20,
    cookTimeMin: 30,
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: false,
    vegan: false,
    lowCost: false,
    batchCookingReady: true,
    noImmediateFridge: false,
    quickPreTraining: false,
    adaptedTextureOption: 'Procesado suave / pollo desmenuzado con puré de calabaza',
    sourceRef: 'ARGENFOODS UNLu · Cocina Central ATHLONIX',
    authorName: 'Chef Cocina Saludable · Revisado Lic. Nutrición',
    ingredients: [
      { foodId: 'food_pollo_pechuga', quantityGrams: 1500 },
      { foodId: 'food_arroz_blanco', quantityGrams: 900 },
      { foodId: 'food_calabaza', quantityGrams: 1200 },
      { foodId: 'food_zanahoria', quantityGrams: 500 },
      { foodId: 'food_aceite_oliva', quantityGrams: 100 },
    ],
  },
  {
    id: 'rec_guiso_lentejas_vegano',
    name: 'Guiso Proteico de Lentejas, Arroz Integral y Vegetales (Vegano)',
    moment: 'Almuerzo',
    technique: 'Estofado lento en lote',
    baseServings: 12,
    prepTimeMin: 25,
    cookTimeMin: 45,
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    lowCost: true,
    batchCookingReady: true,
    noImmediateFridge: false,
    quickPreTraining: false,
    adaptedTextureOption: 'Crema tibia de lentejas y arroz procesada',
    sourceRef: 'ARGENFOODS UNLu · Validación Profesional Vegana AX-07-015',
    authorName: 'Lic. Nutrición Deportiva + Chef Institucional',
    ingredients: [
      { foodId: 'food_lentejas', quantityGrams: 960 },
      { foodId: 'food_arroz_integral', quantityGrams: 600 },
      { foodId: 'food_tomate', quantityGrams: 800 },
      { foodId: 'food_zanahoria', quantityGrams: 600 },
      { foodId: 'food_espinaca', quantityGrams: 400 },
      { foodId: 'food_aceite_oliva', quantityGrams: 90 },
    ],
  },
  {
    id: 'rec_porridge_avena_pre',
    name: 'Porridge Tibio de Avena Sin TACC, Banana y Cacao (Pre-Entreno)',
    moment: 'Desayuno',
    technique: 'Hervor suave / Hidratación rápida',
    baseServings: 4,
    prepTimeMin: 5,
    cookTimeMin: 8,
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    lowCost: true,
    batchCookingReady: false,
    noImmediateFridge: false,
    quickPreTraining: true,
    adaptedTextureOption: 'Papilla homogénea semilíquida',
    sourceRef: 'ANMAT Sin TACC + ARGENFOODS UNLu',
    authorName: 'Lic. Nutrición Institucional',
    ingredients: [
      { foodId: 'food_avena_sintacc', quantityGrams: 240 },
      { foodId: 'food_bebida_soja', quantityGrams: 800 },
      { foodId: 'food_banana', quantityGrams: 400 },
      { foodId: 'food_cacao_amargo', quantityGrams: 24 },
    ],
  },
  {
    id: 'rec_bocaditos_arroz_mani',
    name: 'Bocados Energéticos de Galleta de Arroz, Pasta de Maní y Banana',
    moment: 'Colación Pre-Entreno',
    technique: 'Ensamblado en frío (sin cocción)',
    baseServings: 6,
    prepTimeMin: 8,
    cookTimeMin: 0,
    glutenFreeVerified: true,
    dairyFree: true,
    vegetarian: true,
    vegan: true,
    lowCost: true,
    batchCookingReady: true,
    noImmediateFridge: true,
    quickPreTraining: true,
    adaptedTextureOption: 'Pasta blanda untable',
    sourceRef: 'ANMAT Sin TACC + Tabla CENEXA',
    authorName: 'Equipo Educación Alimentaria',
    ingredients: [
      { foodId: 'food_galleta_arroz', quantityGrams: 180 },
      { foodId: 'food_mani_pasta', quantityGrams: 120 },
      { foodId: 'food_banana', quantityGrams: 360 },
      { foodId: 'food_cacao_amargo', quantityGrams: 18 },
    ],
  },
];

// Helper compacto para construir definiciones limpias de AX-07
function cap(
  number: number,
  categoryId: Ax07CategoryId,
  title: string,
  description: string,
  opts: Partial<Omit<Ax07CapabilityProfile, 'number' | 'code' | 'categoryId' | 'categoryTitle' | 'title' | 'description'>> = {}
): Ax07CapabilityProfile {
  const catMeta = ATHLONIX_STAGE7_CATEGORIES.find((c) => c.id === categoryId)!;
  const code = `AX-07-${String(number).padStart(3, '0')}`;
  return {
    number,
    code,
    categoryId,
    categoryTitle: catMeta.title,
    title,
    description,
    auditBaseline: opts.auditBaseline ?? 'FALTANTE',
    auditEvidence:
      opts.auditEvidence ??
      'No existía implementación en la codebase previa; incorporado en Etapa 7 conectado a sede, institución y responsables.',
    hostModuleId: opts.hostModuleId ?? catMeta.hostModules[0],
    hostTab: opts.hostTab ?? catMeta.shortTitle,
    allowedRoles: opts.allowedRoles ?? [
      'Superadmin',
      'Presidente',
      'Administrador',
      'Nutricionista',
      'Profesor',
      'Entrenador',
    ],
    privacyTier: opts.privacyTier ?? 'kitchen_operations',
    protectionLevel: opts.protectionLevel ?? 'non_clinical_food_operations',
    requiresNutritionProfessionalValidation: opts.requiresNutritionProfessionalValidation ?? false,
    requiresMinorConsentCheck: opts.requiresMinorConsentCheck ?? false,
    requiresSourceNotice: opts.requiresSourceNotice ?? true,
    requiresClinicalDietAccess: opts.requiresClinicalDietAccess ?? false,
    lockable: opts.lockable ?? false,
    supportsBatch: opts.supportsBatch ?? false,
    calculatorKind: opts.calculatorKind ?? 'none',
    workflowStates: opts.workflowStates ?? ['Borrador', 'En revisión', 'Validado', 'Activo'],
    fields: opts.fields ?? [
      { key: 'recipeOrItemTitle', label: 'Nombre / Preparación', type: 'text', required: true },
      { key: 'responsibleName', label: 'Responsable asignado', type: 'text', required: true },
      { key: 'operationalNotes', label: 'Detalle operativo / observaciones', type: 'textarea' },
    ],
  };
}

export const ATHLONIX_STAGE7_CAPABILITIES: Ax07CapabilityProfile[] = [
  // ============================================================================
  // 7.1 BIBLIOTECA DE RECETAS (AX-07-001 .. AX-07-010)
  // ============================================================================
  cap(
    1,
    '7.1',
    'Ficha de receta con ingredientes pesados',
    'Ficha técnica estandarizada con gramajes/mililitros brutos y netos, fuente alimentaria y cálculo local.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence:
        'Stage 6 (AX-06-022/028) proveía plantillas cualitativas de comida sin ficha pesada en gramos/ml.',
      hostModuleId: 'nutricion',
      calculatorKind: 'local_nutrition',
      supportsBatch: true,
      fields: [
        { key: 'recipeName', label: 'Nombre de la receta', type: 'text', required: true },
        { key: 'ingredientsSummary', label: 'Ingredientes pesados (g / ml)', type: 'textarea', required: true },
        { key: 'totalWeightGrams', label: 'Peso total preparado (g)', type: 'number', unit: 'g', required: true },
        { key: 'yieldServings', label: 'Porciones base', type: 'number', required: true },
      ],
    }
  ),
  cap(
    2,
    '7.1',
    'Receta con rendimiento por porciones',
    'Definición de cantidad de porciones, peso estándar por ración servida y factor de rendimiento.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'recipe_scaler',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'baseServings', label: 'Porciones que rinde la tanda', type: 'number', required: true },
        { key: 'portionWeightGrams', label: 'Gramaje por porción servida (g)', type: 'number', unit: 'g', required: true },
        { key: 'serviceFormat', label: 'Formato de servicio', type: 'select', options: ['Plato principal', 'Guarnición', 'Desayuno/Merienda', 'Vianda individual'] },
      ],
    }
  ),
  cap(
    3,
    '7.1',
    'Receta con tiempos de preparación y cocción',
    'Desglose de mise en place, cocción activa, reposo/enfriamiento y tiempo total en cocina.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'prepTimeMin', label: 'Preparación / Mise en place (min)', type: 'number', unit: 'min', required: true },
        { key: 'cookTimeMin', label: 'Cocción activa (min)', type: 'number', unit: 'min', required: true },
        { key: 'coolingOrRestMin', label: 'Reposo / Enfriamiento seguro (min)', type: 'number', unit: 'min' },
      ],
    }
  ),
  cap(
    4,
    '7.1',
    'Receta clasificada por momento del día',
    'Clasificación operativa por franja: Desayuno, Almuerzo, Merienda, Cena o Colación peri-entrenamiento.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-022/023 cubrían franjas de plan individual; se extiende a recetario institucional.',
      hostModuleId: 'nutricion',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'dayMoment', label: 'Momento del día', type: 'select', options: ['Desayuno', 'Media Mañana', 'Almuerzo', 'Merienda', 'Cena', 'Colación Pre-Entreno', 'Recuperación Post-Entreno'], required: true },
        { key: 'serviceWindow', label: 'Franja horaria sugerida', type: 'text', placeholder: 'Ej. 12:00 a 14:30 hs' },
      ],
    }
  ),
  cap(
    5,
    '7.1',
    'Receta etiquetada por técnica culinaria',
    'Etiquetado de método de cocción (vapor, horno convector, plancha, hervido, estofado, frío) para conservar nutrientes.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'culinaryTechnique', label: 'Técnica culinaria principal', type: 'select', options: ['Horneado controlado', 'Vapor / Hervor suave', 'Plancha / Grill', 'Estofado lento', 'Salteado breve', 'Ensamblado en frío / Sin cocción'], required: true },
        { key: 'equipmentRequired', label: 'Equipamiento de cocina requerido', type: 'text', placeholder: 'Ej. Horno convector / Plancha dedicada Sin TACC' },
      ],
    }
  ),
  cap(
    6,
    '7.1',
    'Receta con costo estimado por porción',
    'Cálculo automático del costo unitario estimado por ración a partir de precios locales de materias primas.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'cost_breakdown',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'batchCostARS', label: 'Costo total tanda (ARS$)', type: 'number', required: true },
        { key: 'servingsCount', label: 'Raciones totales', type: 'number', required: true },
        { key: 'costTier', label: 'Rango presupuestario', type: 'select', options: ['Económica', 'Estándar', 'Alta densidad / Competencia'] },
      ],
    }
  ),
  cap(
    7,
    '7.1',
    'Receta con fotografía propia del establecimiento',
    'Registro visual de emplatado estándar institucional (URL segura / MediaAttachment sin URIs prohibidas).',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'photoReferenceUrl', label: 'Referencia de foto institucional (HTTPS o galería local)', type: 'text', placeholder: 'https://... o /assets/...' },
        { key: 'platingStandard', label: 'Criterio de emplatado estándar', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    8,
    '7.1',
    'Receta con versión familiar y versión individual',
    'Doble vista simultánea de cantidades para preparación domiciliaria (4 porciones) e individual (1 deportista).',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-029 cubría lote familiar básico; se unifica con vista individual y escalado directo.',
      hostModuleId: 'nutricion',
      calculatorKind: 'recipe_scaler',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'individualGramsSummary', label: 'Cantidades versión 1 porción', type: 'textarea', required: true },
        { key: 'familyServings', label: 'Porciones versión familiar', type: 'number', required: true },
        { key: 'familyGramsSummary', label: 'Cantidades versión familiar', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    9,
    '7.1',
    'Historial de modificaciones de receta',
    'Trazabilidad cronológica de cambios de ingredientes, pesos, técnica o costo con usuario y motivo.',
    {
      hostModuleId: 'bufet_cantina',
      lockable: true,
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'versionLabel', label: 'Versión (ej. v2.1)', type: 'text', required: true },
        { key: 'changeSummary', label: 'Detalle del cambio realizado', type: 'textarea', required: true },
        { key: 'changeReason', label: 'Motivo (estacionalidad / costo / tolerancia)', type: 'text', required: true },
      ],
    }
  ),
  cap(
    10,
    '7.1',
    'Control de autor y fuente de receta',
    'Registro obligatorio de creador culinario, fuente bibliográfica/tabla local y revisor nutricional profesional.',
    {
      hostModuleId: 'nutricion',
      privacyTier: 'nutrition_professional_team',
      requiresSourceNotice: true,
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'authorChefOrCoach', label: 'Autor de la receta', type: 'text', required: true },
        { key: 'foodDataSource', label: 'Fuente nutricional / receta base', type: 'text', required: true },
        { key: 'validatedByName', label: 'Profesional revisor (Lic. en Nutrición)', type: 'text' },
      ],
    }
  ),

  // ============================================================================
  // 7.2 FILTROS Y NECESIDADES ALIMENTARIAS (AX-07-011 .. AX-07-020)
  // ============================================================================
  cap(
    11,
    '7.2',
    'Filtro de recetas sin ingredientes declarados como alérgenos',
    'Segmentación operativa segura excluyendo gluten, lácteos, huevo, soja, maní, frutos secos o pescado declarados.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-004 y AX-06-086 gestionaban declaración de alergias; faltaba filtrado automático sobre recetario.',
      hostModuleId: 'nutricion',
      privacyTier: 'operational_food_allergies',
      fields: [
        { key: 'excludedAllergens', label: 'Alérgenos excluidos', type: 'text', placeholder: 'Ej. gluten, lacteos, mani', required: true },
        { key: 'recipeName', label: 'Preparación verificada libre de alérgenos', type: 'text', required: true },
        { key: 'crossContamWarning', label: 'Observación de trazas / cocina dedicada', type: 'textarea' },
      ],
    }
  ),
  cap(
    12,
    '7.2',
    'Colección de preparaciones sin gluten verificadas',
    'Recetario controlado Sin TACC con marcas/productos habilitados ANMAT y validación profesional.',
    {
      hostModuleId: 'nutricion',
      privacyTier: 'operational_food_allergies',
      requiresNutritionProfessionalValidation: true,
      lockable: true,
      fields: [
        { key: 'recipeName', label: 'Preparación Sin TACC', type: 'text', required: true },
        { key: 'certifiedIngredientsCheck', label: 'Todos los insumos poseen logo/certificación Sin TACC verificada', type: 'checkbox', required: true },
        { key: 'dedicatedSurfaceProtocol', label: 'Sector / utensilios exclusivos libres de gluten', type: 'text', required: true },
      ],
    }
  ),
  cap(
    13,
    '7.2',
    'Colección de opciones sin lácteos',
    'Preparaciones libres de leche, quesos, crema o suero lácteo con reemplazos nutricionales equivalentes.',
    {
      hostModuleId: 'nutricion',
      privacyTier: 'operational_food_allergies',
      fields: [
        { key: 'recipeName', label: 'Preparación sin lácteos', type: 'text', required: true },
        { key: 'dairyReplacement', label: 'Reemplazo utilizado (ej. bebida soja fortificada)', type: 'text', required: true },
        { key: 'calciumNote', label: 'Nota orientativa de aporte cálcico', type: 'text' },
      ],
    }
  ),
  cap(
    14,
    '7.2',
    'Recetario vegetariano para deportistas',
    'Catálogo ovo-lácteo-vegetariano balanceado con fuentes proteicas completas y absorción de hierro.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-066 cubría educación de alimentación vegetal; faltaba catálogo técnico de recetas vegetarianas.',
      hostModuleId: 'nutricion',
      fields: [
        { key: 'recipeName', label: 'Receta vegetariana deportiva', type: 'text', required: true },
        { key: 'proteinComplement', label: 'Combinación proteica (legumbres + cereales / huevo / lácteo)', type: 'text', required: true },
        { key: 'ironEnhancer', label: 'Facilitador de absorción (ej. vitamina C)', type: 'text' },
      ],
    }
  ),
  cap(
    15,
    '7.2',
    'Recetario vegano con revisión profesional',
    'Preparaciones 100% vegetales auditadas obligatoriamente por Lic. en Nutrición (sin dietas terapéuticas automáticas).',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-066 mencionaba alimentación basada en plantas; se añade compuerta obligatoria de revisión profesional.',
      hostModuleId: 'nutricion',
      privacyTier: 'nutrition_professional_team',
      requiresNutritionProfessionalValidation: true,
      lockable: true,
      fields: [
        { key: 'recipeName', label: 'Receta vegana', type: 'text', required: true },
        { key: 'proteinGramsPerServing', label: 'Proteína estimada por porción (g)', type: 'number', unit: 'g', required: true },
        { key: 'professionalReviewNotes', label: 'Observaciones de revisión profesional (Lic. Nutrición)', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    16,
    '7.2',
    'Opciones de textura adaptada',
    'Variantes blandas, procesadas o de fácil deglución/digestión para post-competencia o recuperación.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'recipeName', label: 'Receta base', type: 'text', required: true },
        { key: 'textureLevel', label: 'Nivel de textura', type: 'select', options: ['Blanda / Desmenuzada', 'Puré / Procesada homogénea', 'Licuada / Semilíquida', 'Baja en fibra residual'], required: true },
        { key: 'adaptationSteps', label: 'Instrucción culinaria de adaptación', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    17,
    '7.2',
    'Recetas de bajo costo por ración',
    'Preparaciones optimizadas por eficiencia nutricional y económica con ingredientes estacionales locales.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-067 brindaba pautas de alimentación económica; se implementa recetario costeado por ración.',
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'cost_breakdown',
      fields: [
        { key: 'recipeName', label: 'Receta económica', type: 'text', required: true },
        { key: 'maxCostPerPortionARS', label: 'Costo por ración (ARS$)', type: 'number', required: true },
        { key: 'localSubstitutes', label: 'Insumos locales de bajo costo', type: 'text', required: true },
      ],
    }
  ),
  cap(
    18,
    '7.2',
    'Recetas para cocinar en lote',
    'Fórmulas preparadas para batch cooking (10 a 150 raciones) con criterio de conservación y recalentamiento.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-029 cubría lote familiar; se escala a producción institucional de comedor y campus.',
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'recipe_scaler',
      fields: [
        { key: 'recipeName', label: 'Receta de cocción en lote', type: 'text', required: true },
        { key: 'batchServings', label: 'Tamaño estándar de lote (raciones)', type: 'number', required: true },
        { key: 'coldStorageDays', label: 'Vida útil refrigerada máxima (días)', type: 'number', required: true },
        { key: 'reheatProtocol', label: 'Protocolo de regeneración térmica', type: 'text', required: true },
      ],
    }
  ),
  cap(
    19,
    '7.2',
    'Recetas sin refrigeración inmediata',
    'Preparaciones seguras para traslados cortos o bolsos deportivos con baja actividad de agua (sin riesgo microbiológico).',
    {
      hostModuleId: 'giras_logistica',
      fields: [
        { key: 'recipeName', label: 'Preparación sin frío inmediato', type: 'text', required: true },
        { key: 'maxAmbientHours', label: 'Horas máximas seguras a temperatura ambiente', type: 'number', unit: 'h', required: true },
        { key: 'packagingSpec', label: 'Envase hermético / rotulado recomendado', type: 'text', required: true },
      ],
    }
  ),
  cap(
    20,
    '7.2',
    'Recetas de rápida preparación antes de entrenar',
    'Opciones de digestión ligera ejecutables en ≤ 10 minutos para ventanas previas al entrenamiento.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-028 listaba colaciones pre-entreno; se formaliza ficha pesada con tiempos y digestibilidad.',
      hostModuleId: 'nutricion',
      fields: [
        { key: 'recipeName', label: 'Preparación rápida pre-entreno', type: 'text', required: true },
        { key: 'totalPrepMin', label: 'Tiempo total de armado (min)', type: 'number', unit: 'min', required: true },
        { key: 'preWorkoutLeadMin', label: 'Antelación recomendada antes de entrenar', type: 'select', options: ['30-45 min antes', '60-90 min antes', '120 min antes'], required: true },
      ],
    }
  ),

  // ============================================================================
  // 7.3 MENÚS Y CICLOS DE COMIDAS (AX-07-021 .. AX-07-030)
  // ============================================================================
  cap(
    21,
    '7.3',
    'Planificador de menú semanal por equipo',
    'Grilla semanal Lun–Dom asignada a un plantel/disciplina y sede con cobertura de momentos del día.',
    {
      hostModuleId: 'bufet_cantina',
      supportsBatch: true,
      fields: [
        { key: 'teamOrSquad', label: 'Equipo / Plantel', type: 'text', required: true },
        { key: 'weekStartISO', label: 'Semana desde', type: 'date', required: true },
        { key: 'weeklyGridSummary', label: 'Esquema Lun–Dom (Desayuno/Almuerzo/Merienda/Cena)', type: 'textarea', required: true },
        { key: 'estimatedDailyDiners', label: 'Comensales diarios estimados', type: 'number', required: true },
      ],
    }
  ),
  cap(
    22,
    '7.3',
    'Menú rotativo mensual del comedor',
    'Ciclo de 4 semanas (Semana 1 a Semana 4) para evitar fatiga de menú y optimizar compras mensuales.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'cycleMonthLabel', label: 'Mes / Ciclo', type: 'text', placeholder: 'Ej. Ciclo Marzo 2027 (4 semanas)', required: true },
        { key: 'rotationWeeksCount', label: 'Semanas de rotación', type: 'number', required: true },
        { key: 'cycleHighlights', label: 'Platos troncales por semana', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    23,
    '7.3',
    'Menú para concentración deportiva',
    'Ciclo operativo específico para planteles concentrados (cargas de glucógeno previas, recuperación y colación nocturna).',
    {
      hostModuleId: 'campus_clinicas',
      fields: [
        { key: 'concentrationTitle', label: 'Concentración / Torneo', type: 'text', required: true },
        { key: 'daysCount', label: 'Cantidad de días', type: 'number', required: true },
        { key: 'menuFocus', label: 'Estructura alimentaria de concentración', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    24,
    '7.3',
    'Menú para campus de varios días',
    'Planificación integrada al módulo Campus y Clínicas diferenciando jornadas de doble turno y horarios de almuerzo.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'CampusClinicasModule registra includesLunch; se integra menú detallado multi-día.',
      hostModuleId: 'campus_clinicas',
      fields: [
        { key: 'campusTitle', label: 'Campus / Clínica', type: 'text', required: true },
        { key: 'campusDaysCount', label: 'Días del campus', type: 'number', required: true },
        { key: 'dailyMenusSummary', label: 'Detalle diario (almuerzo / colaciones / hidratación)', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    25,
    '7.3',
    'Menú por franja horaria de entrenamiento',
    'Adaptación de horarios de comedor y tipo de preparación según turnos mañana, tarde o nocturno.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'trainingSlot', label: 'Franja de entrenamiento', type: 'select', options: ['Turno Mañana (07:00-11:00)', 'Doble Turno', 'Turno Tarde (15:00-19:00)', 'Turno Noche (19:30-22:30)'], required: true },
        { key: 'diningOpenTime', label: 'Apertura comedor', type: 'time', required: true },
        { key: 'menuAdaptationSummary', label: 'Criterio de menú para la franja', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    26,
    '7.3',
    'Menú diferenciado por edad y servicio',
    'Adecuación de porciones, presentación y densidad para escuelita infantil, juveniles, mayores y modalidad bufet/vianda.',
    {
      hostModuleId: 'bufet_cantina',
      requiresMinorConsentCheck: true,
      fields: [
        { key: 'ageSegment', label: 'Franja etaria', type: 'select', options: ['Infantil (6-12 años)', 'Cadetes / Juveniles (13-17 años)', 'Mayores / Primera', 'Adultos / Recreativo'], required: true },
        { key: 'serviceMode', label: 'Tipo de servicio', type: 'select', options: ['Comedor servido en bandeja', 'Bufet asistido', 'Vianda sellada'], required: true },
        { key: 'portionRuleSummary', label: 'Criterio de porción y presentación', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    27,
    '7.3',
    'Menú para evento con múltiples disciplinas',
    'Coordinación de menú común más estaciones de alérgenos e hidratación para encuentros interdisciplinarios masivos.',
    {
      hostModuleId: 'eventos',
      fields: [
        { key: 'eventName', label: 'Evento multideporte', type: 'text', required: true },
        { key: 'disciplinesCovered', label: 'Disciplinas participantes', type: 'text', required: true },
        { key: 'totalRationsPlanned', label: 'Raciones totales estimadas', type: 'number', required: true },
        { key: 'serviceStationsPlan', label: 'Distribución por postas / sectores', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    28,
    '7.3',
    'Menú alternativo por disponibilidad estacional',
    'Matriz de sustitución automática entre menú Verano/Otoño/Invierno/Primavera ante variación de frutas y verduras.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'season', label: 'Temporada', type: 'select', options: ['Verano', 'Otoño', 'Invierno', 'Primavera'], required: true },
        { key: 'baseDish', label: 'Plato principal original', type: 'text', required: true },
        { key: 'seasonalAlternativeDish', label: 'Alternativa de estación equivalente', type: 'text', required: true },
      ],
    }
  ),
  cap(
    29,
    '7.3',
    'Comparador de variedad de ingredientes',
    'Análisis determinístico de diversidad alimentaria entre dos menús o semanas (grupos presentes e ingredientes repetidos).',
    {
      hostModuleId: 'nutricion',
      calculatorKind: 'menu_variety',
      fields: [
        { key: 'menuALabel', label: 'Menú A', type: 'text', required: true },
        { key: 'menuBLabel', label: 'Menú B', type: 'text', required: true },
        { key: 'diversityResultSummary', label: 'Resultado comparativo de variedad', type: 'textarea' },
      ],
    }
  ),
  cap(
    30,
    '7.3',
    'Aprobación profesional de menú institucional',
    'Compuerta formal que exige firma/validación de Lic. en Nutrición antes de pasar el menú a Compras y Cocina.',
    {
      hostModuleId: 'nutricion',
      allowedRoles: ['Superadmin', 'Presidente', 'Nutricionista', 'Administrador'],
      privacyTier: 'nutrition_professional_team',
      requiresNutritionProfessionalValidation: true,
      lockable: true,
      workflowStates: ['Borrador Cocina', 'Pendiente Revisión Nutrición', 'Aprobado Institucionalmente', 'Cerrado'],
      fields: [
        { key: 'menuCycleTitle', label: 'Menú institucional a aprobar', type: 'text', required: true },
        { key: 'validatedByName', label: 'Profesional Nutricionista aprobador', type: 'text', required: true },
        { key: 'licenseNumber', label: 'Matrícula profesional', type: 'text', required: true },
        { key: 'approvalObservation', label: 'Dictamen técnico no-clínico de aprobación', type: 'textarea', required: true },
      ],
    }
  ),

  // ============================================================================
  // 7.4 CÁLCULO Y COMPOSICIÓN DE RECETAS (AX-07-031 .. AX-07-040)
  // ============================================================================
  cap(
    31,
    '7.4',
    'Escalado automático de cantidades por comensales',
    'Recálculo proporcional instantáneo de ingredientes desde la receta base hacia N comensales reales.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'recipe_scaler',
      fields: [
        { key: 'recipeName', label: 'Receta base', type: 'text', required: true },
        { key: 'baseServings', label: 'Porciones base', type: 'number', required: true },
        { key: 'targetDiners', label: 'Comensales objetivo', type: 'number', required: true },
        { key: 'scaledFormulaSummary', label: 'Resumen escalado (g / kg / L)', type: 'textarea' },
      ],
    }
  ),
  cap(
    32,
    '7.4',
    'Conversión de unidades culinarias',
    'Conversor local exacto entre g, kg, mg, ml, L, tazas, cucharadas soperas, cucharaditas y unidades por alimento.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'unit_converter',
      fields: [
        { key: 'inputQty', label: 'Cantidad original', type: 'number', required: true },
        { key: 'fromUnit', label: 'Unidad origen', type: 'select', options: ['g', 'kg', 'ml', 'l', 'taza', 'cda', 'cdta', 'unidad'], required: true },
        { key: 'toUnit', label: 'Unidad destino', type: 'select', options: ['g', 'kg', 'ml', 'l', 'taza', 'cda', 'cdta', 'unidad'], required: true },
        { key: 'convertedSummary', label: 'Equivalencia resultante', type: 'text' },
      ],
    }
  ),
  cap(
    33,
    '7.4',
    'Cálculo nutricional desde base local de alimentos',
    'Cálculo determinístico local de energía, macros, fibra, sodio, hierro y calcio (ARGENFOODS/CENEXA/USDA, cero IA paga).',
    {
      hostModuleId: 'nutricion',
      privacyTier: 'nutrition_professional_team',
      calculatorKind: 'local_nutrition',
      requiresSourceNotice: true,
      fields: [
        { key: 'recipeName', label: 'Receta evaluada', type: 'text', required: true },
        { key: 'kcalPerServing', label: 'Energía estimada por porción (kcal)', type: 'number', unit: 'kcal', required: true },
        { key: 'macrosSummary', label: 'Macros P / C / G / Fibra por porción', type: 'text', required: true },
        { key: 'foodDataSource', label: 'Base local de referencia', type: 'text', required: true },
      ],
    }
  ),
  cap(
    34,
    '7.4',
    'Comparación de nutrientes entre variantes',
    'Comparador lado a lado entre receta estándar y variante (ej. Sin TACC, sin lácteos, vegana o baja en sodio).',
    {
      hostModuleId: 'nutricion',
      calculatorKind: 'variant_comparator',
      requiresSourceNotice: true,
      fields: [
        { key: 'variantALabel', label: 'Variante A (base)', type: 'text', required: true },
        { key: 'variantBLabel', label: 'Variante B (adaptada)', type: 'text', required: true },
        { key: 'nutrientDiffSummary', label: 'Diferencial kcal / proteína / carbs / grasas / costo', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    35,
    '7.4',
    'Registro de rendimiento real tras cocción',
    'Medición del peso final cocido vs peso neto crudo para ajustar factor de absorción o deshidratación.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'yield_merma',
      fields: [
        { key: 'recipeName', label: 'Receta pesada', type: 'text', required: true },
        { key: 'netRawGrams', label: 'Peso neto crudo (g)', type: 'number', unit: 'g', required: true },
        { key: 'cookedFinalGrams', label: 'Peso final tras cocción (g)', type: 'number', unit: 'g', required: true },
        { key: 'cookingYieldFactorPct', label: 'Rendimiento de cocción (%)', type: 'number', unit: '%' },
      ],
    }
  ),
  cap(
    36,
    '7.4',
    'Ajuste de merma y desperdicio por ingrediente',
    'Cálculo de peso bruto requerido en compra considerando % de merma por pelado, recorte o hueso.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'yield_merma',
      fields: [
        { key: 'ingredientName', label: 'Ingrediente', type: 'text', required: true },
        { key: 'grossGrams', label: 'Peso bruto adquirido (g)', type: 'number', unit: 'g', required: true },
        { key: 'netEdibleGrams', label: 'Peso neto comestible (g)', type: 'number', unit: 'g', required: true },
        { key: 'mermaPct', label: 'Merma real calculada (%)', type: 'number', unit: '%' },
      ],
    }
  ),
  cap(
    37,
    '7.4',
    'Ficha de alérgenos por preparación',
    'Declaración automática de alérgenos presentes y posibles trazas por cada ingrediente de la receta.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-086 mostraba alérgenos generales; se automatiza ficha derivada ingrediente por ingrediente.',
      hostModuleId: 'nutricion',
      privacyTier: 'operational_food_allergies',
      lockable: true,
      fields: [
        { key: 'recipeName', label: 'Preparación', type: 'text', required: true },
        { key: 'detectedAllergens', label: 'Alérgenos declarados presentes', type: 'text', required: true },
        { key: 'possibleTraces', label: 'Posibles contaminaciones cruzadas / trazas', type: 'text' },
        { key: 'foodDataSource', label: 'Fuente / Etiquetado de proveedor', type: 'text', required: true },
      ],
    }
  ),
  cap(
    38,
    '7.4',
    'Desglose de costo por ingrediente',
    'Tabla de participación económica de cada ingrediente dentro de la receta según peso bruto.',
    {
      hostModuleId: 'compras_proveedores',
      calculatorKind: 'cost_breakdown',
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'topCostIngredient', label: 'Ingrediente de mayor incidencia', type: 'text', required: true },
        { key: 'breakdownNotes', label: 'Detalle por ingrediente (kg x precio)', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    39,
    '7.4',
    'Costo total de tanda y de ración',
    'Consolidado financiero de tanda completa (materia prima + envase/vianda) y costo unitario por comensal.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'cost_breakdown',
      fields: [
        { key: 'recipeName', label: 'Receta / Tanda', type: 'text', required: true },
        { key: 'dinersCount', label: 'Raciones producidas', type: 'number', required: true },
        { key: 'totalBatchCostARS', label: 'Costo total tanda (ARS$)', type: 'number', required: true },
        { key: 'costPerRationARS', label: 'Costo por ración (ARS$)', type: 'number', required: true },
      ],
    }
  ),
  cap(
    40,
    '7.4',
    'Versionado nutricional de recetas',
    'Congelamiento de versiones nutricionales numeradas cada vez que cambia la formulación de un plato.',
    {
      hostModuleId: 'nutricion',
      privacyTier: 'nutrition_professional_team',
      lockable: true,
      fields: [
        { key: 'recipeName', label: 'Receta', type: 'text', required: true },
        { key: 'versionTag', label: 'Versión nutricional', type: 'text', placeholder: 'Ej. NUT-v3.0', required: true },
        { key: 'snapshotMacros', label: 'Instantánea kcal / macros / alérgenos', type: 'textarea', required: true },
      ],
    }
  ),

  // ============================================================================
  // 7.5 ORGANIZACIÓN DE COMPRAS (AX-07-041 .. AX-07-050)
  // ============================================================================
  cap(
    41,
    '7.5',
    'Lista de compras desde menú semanal',
    'Generación directa de requerimientos de compra a partir de menús aprobados y comensales previstos.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-027 generaba lista semanal básica para deportista/familia; se implementa lista institucional desde menú de equipo.',
      hostModuleId: 'compras_proveedores',
      calculatorKind: 'shopping_consolidator',
      supportsBatch: true,
      fields: [
        { key: 'menuSourceTitle', label: 'Menú semanal origen', type: 'text', required: true },
        { key: 'dinersEstimate', label: 'Comensales cubiertos', type: 'number', required: true },
        { key: 'shoppingItemsSummary', label: 'Ítems requeridos para compra', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    42,
    '7.5',
    'Consolidación automática de ingredientes repetidos',
    'Unificación determinística de ingredientes coincidentes en distintas recetas sumando cantidades totales en kg/L.',
    {
      hostModuleId: 'compras_proveedores',
      calculatorKind: 'shopping_consolidator',
      fields: [
        { key: 'periodLabel', label: 'Período consolidado', type: 'text', required: true },
        { key: 'uniqueIngredientsCount', label: 'Cantidad de ítems consolidados', type: 'number', required: true },
        { key: 'consolidatedListText', label: 'Resumen unificado en unidades de compra', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    43,
    '7.5',
    'Control de stock mínimo de alimentos',
    'Monitoreo de existencias alimentarias contra umbral mínimo de reposición conectado a Inventario.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'InventarioStockTab gestiona SKU y minStock general; se especializa con insumos alimentarios y lotes.',
      hostModuleId: 'inventario',
      fields: [
        { key: 'foodSkuName', label: 'Alimento / Insumo', type: 'text', required: true },
        { key: 'currentStockQty', label: 'Stock actual (kg / L / u)', type: 'number', required: true },
        { key: 'minStockThreshold', label: 'Stock mínimo operativo', type: 'number', required: true },
        { key: 'storageZone', label: 'Depósito / Cámara', type: 'select', options: ['Economato seco', 'Cámara refrigerada 0-4°C', 'Freezer -18°C', 'Sector Sin TACC cerrado'], required: true },
      ],
    }
  ),
  cap(
    44,
    '7.5',
    'Registro de proveedores alimentarios',
    'Padrón de proveedores gastronómicos con RNE/RNPA, rubros, certificación Sin TACC, condiciones y contacto.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'FinanzasPosCommerceTab posee registro general de proveedores; se extiende con habilitación bromatológica RNE/SENASA.',
      hostModuleId: 'compras_proveedores',
      fields: [
        { key: 'supplierName', label: 'Razón social / Proveedor', type: 'text', required: true },
        { key: 'foodSafetyRegistration', label: 'RNE / Habilitación bromatológica', type: 'text', required: true },
        { key: 'supplyCategories', label: 'Rubros abastecidos', type: 'text', required: true },
        { key: 'deliveryDays', label: 'Días y ventana de entrega', type: 'text' },
      ],
    }
  ),
  cap(
    45,
    '7.5',
    'Comparador de precios internos por proveedor',
    'Comparación de cotizaciones históricas y vigentes por kg/L entre proveedores habilitados para optimizar presupuesto.',
    {
      hostModuleId: 'compras_proveedores',
      calculatorKind: 'cost_breakdown',
      fields: [
        { key: 'ingredientName', label: 'Insumo comparado', type: 'text', required: true },
        { key: 'supplierAQuote', label: 'Proveedor A (Nombre y ARS$/kg)', type: 'text', required: true },
        { key: 'supplierBQuote', label: 'Proveedor B (Nombre y ARS$/kg)', type: 'text', required: true },
        { key: 'recommendedAward', label: 'Selección recomendada', type: 'text', required: true },
      ],
    }
  ),
  cap(
    46,
    '7.5',
    'Plan de compra por temporada',
    'Proyección trimestral/semestral de abastecimiento de secos, congelados y frescos según calendario deportivo.',
    {
      hostModuleId: 'compras_proveedores',
      fields: [
        { key: 'seasonQuarter', label: 'Temporada / Trimestre', type: 'text', required: true },
        { key: 'projectedBudgetARS', label: 'Presupuesto estimado (ARS$)', type: 'number', required: true },
        { key: 'procurementStrategy', label: 'Criterio de compras (frecuencia y stock de resguardo)', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    47,
    '7.5',
    'Control de recepción de materia prima por lote',
    'Acta de ingreso de mercadería con número de lote, cantidad recibida, remito y estado del envase.',
    {
      hostModuleId: 'compras_proveedores',
      supportsBatch: true,
      fields: [
        { key: 'supplierName', label: 'Proveedor', type: 'text', required: true },
        { key: 'ingredientName', label: 'Producto recibido', type: 'text', required: true },
        { key: 'lotCode', label: 'Número de lote', type: 'text', required: true },
        { key: 'receivedQty', label: 'Cantidad recibida', type: 'text', required: true },
        { key: 'deliveryNoteNumber', label: 'Nº Remito / Factura', type: 'text', required: true },
      ],
    }
  ),
  cap(
    48,
    '7.5',
    'Registro de fechas de vencimiento',
    'Control FEFO (Primero en Vencer, Primero en Salir) con alertas anticipadas de vencimiento próximo.',
    {
      hostModuleId: 'inventario',
      fields: [
        { key: 'ingredientName', label: 'Producto', type: 'text', required: true },
        { key: 'lotCode', label: 'Lote', type: 'text', required: true },
        { key: 'expiryDateISO', label: 'Fecha de vencimiento', type: 'date', required: true },
        { key: 'fefoAction', label: 'Prioridad de consumo / Acción', type: 'select', options: ['Consumo inmediato (<=7d)', 'Uso prioritario (<=30d)', 'Vigente (>30d)', 'Retirado por vencimiento'], required: true },
      ],
    }
  ),
  cap(
    49,
    '7.5',
    'Trazabilidad de lote e ingrediente',
    'Vinculación completa desde proveedor -> lote -> stock -> orden de producción -> servicio de comedor.',
    {
      hostModuleId: 'compras_proveedores',
      lockable: true,
      fields: [
        { key: 'lotCode', label: 'Código de lote trazado', type: 'text', required: true },
        { key: 'supplierAndOrigin', label: 'Proveedor y remito origen', type: 'text', required: true },
        { key: 'usedInDishes', label: 'Preparaciones / fechas donde se utilizó', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    50,
    '7.5',
    'Alerta de faltantes frente a menús aprobados',
    'Cruce automático entre stock disponible y menús institucionales aprobados detectando quiebres antes de cocinar.',
    {
      hostModuleId: 'compras_proveedores',
      calculatorKind: 'shopping_consolidator',
      fields: [
        { key: 'menuTitle', label: 'Menú aprobado verificado', type: 'text', required: true },
        { key: 'shortageItems', label: 'Faltantes detectados (insumo + cantidad faltante)', type: 'textarea', required: true },
        { key: 'urgencyWindow', label: 'Ventana para reposición', type: 'select', options: ['Crítica (<24h)', 'Próxima (24-72h)', 'Cubierto sin faltantes'], required: true },
      ],
    }
  ),

  // ============================================================================
  // 7.6 PRODUCCIÓN DE COCINA (AX-07-051 .. AX-07-060)
  // ============================================================================
  cap(
    51,
    '7.6',
    'Orden diaria de preparación por horario',
    'Cronograma operativo de cocina organizado por hora de despacho (Desayuno, Almuerzo Turno 1/2, Merienda, Cena).',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'productionDateISO', label: 'Fecha de producción', type: 'date', required: true },
        { key: 'dispatchTime', label: 'Hora de servicio objetivo', type: 'time', required: true },
        { key: 'prepQueueSummary', label: 'Preparaciones programadas en la orden', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    52,
    '7.6',
    'Hoja de producción por cantidad de raciones',
    'Parte de cocina con cantidad exacta de raciones normales, Sin TACC, sin lácteos y vegetarianas/veganas.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'recipe_scaler',
      fields: [
        { key: 'dishName', label: 'Plato / Preparación', type: 'text', required: true },
        { key: 'regularRations', label: 'Raciones estándar', type: 'number', required: true },
        { key: 'allergenFreeRations', label: 'Raciones Sin TACC / adaptadas (cant. operativa)', type: 'number', required: true },
        { key: 'productionNotes', label: 'Observaciones de despacho', type: 'textarea' },
      ],
    }
  ),
  cap(
    53,
    '7.6',
    'Asignación de responsables por preparación',
    'Designación explícita de cocinero, ayudante o técnico bromatológico a cargo de cada partida.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'preparationTitle', label: 'Partida / Preparación', type: 'text', required: true },
        { key: 'assigneeName', label: 'Responsable asignado', type: 'text', required: true },
        { key: 'kitchenStation', label: 'Estación de trabajo', type: 'select', options: ['Cuarto caliente', 'Cuarto frío / Ensaladas', 'Sector exclusivo Sin TACC', 'Pastelería / Colaciones', 'Emplatado y viandas'], required: true },
      ],
    }
  ),
  cap(
    54,
    '7.6',
    'Secuencia de tareas en cocina',
    'Paso a paso ordenado (lavado/sanitización, corte, cocción, abatimiento, rotulado) con tiempos estimados.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'preparationTitle', label: 'Preparación', type: 'text', required: true },
        { key: 'orderedSteps', label: 'Secuencia cronológica de tareas', type: 'textarea', required: true },
        { key: 'criticalControlPoint', label: 'Punto crítico operativo', type: 'text', required: true },
      ],
    }
  ),
  cap(
    55,
    '7.6',
    'Control de temperaturas según protocolo interno',
    'Medición HACCP en núcleo de cocción (≥ 75°C) y mantenimiento caliente/frío con alerta automática fuera de rango.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'haccp_temperature',
      supportsBatch: true,
      fields: [
        { key: 'preparationTitle', label: 'Preparación medida', type: 'text', required: true },
        { key: 'haccpStage', label: 'Etapa de control', type: 'select', options: ['Cocción núcleo (>=75°C)', 'Mantenimiento caliente (>=65°C)', 'Heladera operativa (<=4°C)', 'Freezer (<= -18°C)'], required: true },
        { key: 'measuredTempC', label: 'Temperatura registrada (°C)', type: 'number', unit: '°C', required: true },
        { key: 'correctiveAction', label: 'Acción correctiva (si fuera de rango)', type: 'text' },
      ],
    }
  ),
  cap(
    56,
    '7.6',
    'Registro de enfriamiento y conservación',
    'Curva de abatimiento seguro (60°C a 20°C ≤ 2h y 20°C a 4°C ≤ 4h) con rotulado de fecha y hora de guarda.',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'haccp_temperature',
      fields: [
        { key: 'preparationTitle', label: 'Lote enfriado', type: 'text', required: true },
        { key: 'startTempC', label: 'Temperatura inicial (°C)', type: 'number', unit: '°C', required: true },
        { key: 'endTempC', label: 'Temperatura final en cámara (°C)', type: 'number', unit: '°C', required: true },
        { key: 'coolingDurationMin', label: 'Duración total de abatimiento (min)', type: 'number', unit: 'min', required: true },
      ],
    }
  ),
  cap(
    57,
    '7.6',
    'Checklist de higiene por estación',
    'Verificación diaria de mesadas, piletas, lavamanos, uso de cofia/delantal y solución sanitizante por estación.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'kitchenStation', label: 'Estación inspeccionada', type: 'select', options: ['Cuarto caliente', 'Cuarto frío', 'Sector Sin TACC', 'Depósito / Cámaras', 'Línea de despacho'], required: true },
        { key: 'sanitizerPpmVerified', label: 'Concentración sanitizante y limpieza visual OK', type: 'checkbox', required: true },
        { key: 'inspectorName', label: 'Responsable de control', type: 'text', required: true },
      ],
    }
  ),
  cap(
    58,
    '7.6',
    'Control de utensilios y superficies',
    'Verificación de tablas por código de color (crudo/cocido/vegetales/Sin TACC) e integridad de utensilios.',
    {
      hostModuleId: 'inventario',
      fields: [
        { key: 'colorCodedBoardZone', label: 'Código de tabla / utensilio', type: 'select', options: ['Verde (Vegetales)', 'Roja (Carnes crudas)', 'Blanca (Lácteos/Panificados)', 'Violeta (Exclusiva Sin TACC)', 'Amarilla (Aves)'], required: true },
        { key: 'integrityCheck', label: 'Estado de superficie / filo / desinfección', type: 'select', options: ['Apto en uso', 'Requiere reemplazo', 'Separado para desinfección profunda'], required: true },
        { key: 'notes', label: 'Observaciones', type: 'text' },
      ],
    }
  ),
  cap(
    59,
    '7.6',
    'Registro de incidentes en manipulación de alimentos',
    'Documentación formal de desvíos térmicos, roturas de envase, caída o sospecha de contaminación con disposición final.',
    {
      hostModuleId: 'auditoria',
      lockable: true,
      fields: [
        { key: 'incidentType', label: 'Tipo de incidente', type: 'select', options: ['Desvío térmico', 'Ruptura de envase', 'Sospecha contaminación cruzada', 'Corte eléctrico en cámara', 'Otro'], required: true },
        { key: 'affectedLotOrDish', label: 'Lote / Preparación afectada', type: 'text', required: true },
        { key: 'dispositionAction', label: 'Disposición tomada (descarte / reproceso seguro)', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    60,
    '7.6',
    'Cierre de producción con raciones reales',
    'Consolidado de fin de turno comparando raciones planificadas vs producidas, remanente seguro y firma de encargado.',
    {
      hostModuleId: 'bufet_cantina',
      lockable: true,
      workflowStates: ['En Producción', 'Pendiente Cierre', 'Cerrado y Bloqueado'],
      fields: [
        { key: 'serviceDateISO', label: 'Fecha', type: 'date', required: true },
        { key: 'plannedRations', label: 'Raciones planificadas', type: 'number', required: true },
        { key: 'actualProducedRations', label: 'Raciones realmente producidas', type: 'number', required: true },
        { key: 'leftoverDisposition', label: 'Destino de excedente', type: 'select', options: ['Abatimiento y guarda 48h', 'Sin excedente', 'Descarte registrado'], required: true },
      ],
    }
  ),

  // ============================================================================
  // 7.7 SERVICIO DE COMEDOR (AX-07-061 .. AX-07-070)
  // ============================================================================
  cap(
    61,
    '7.7',
    'Reserva de turno de comida por deportista',
    'Inscripción previa de comensales a franjas de comedor para proyectar raciones con precisión.',
    {
      hostModuleId: 'portal_deportista',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'mealDateISO', label: 'Fecha de reserva', type: 'date', required: true },
        { key: 'mealSlot', label: 'Turno de comida', type: 'select', options: ['Desayuno', 'Almuerzo Turno 1', 'Almuerzo Turno 2', 'Merienda', 'Cena'], required: true },
        { key: 'menuChoice', label: 'Opción elegida', type: 'select', options: ['Estándar del día', 'Vegetariana', 'Sin TACC (pre-autorizada)', 'Vianda para llevar'], required: true },
      ],
    }
  ),
  cap(
    62,
    '7.7',
    'Control de raciones servidas por equipo',
    'Conteo en línea de despacho por plantel/categoría para imputación de costos y seguimiento de asistencia.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'teamOrCategory', label: 'Equipo / Categoría', type: 'text', required: true },
        { key: 'serviceDateISO', label: 'Fecha', type: 'date', required: true },
        { key: 'servedRationsCount', label: 'Raciones efectivamente servidas', type: 'number', required: true },
        { key: 'serviceShift', label: 'Servicio', type: 'select', options: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'], required: true },
      ],
    }
  ),
  cap(
    63,
    '7.7',
    'Registro de menú efectivamente entregado',
    'Bitácora fiel de los platos realmente servidos en mostrador incluyendo reemplazos de último momento.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'serviceDateISO', label: 'Fecha', type: 'date', required: true },
        { key: 'deliveredDishesSummary', label: 'Platos realmente servidos', type: 'textarea', required: true },
        { key: 'hadDeviationFromApproved', label: '¿Hubo cambio respecto al menú aprobado?', type: 'checkbox' },
        { key: 'deviationReason', label: 'Motivo del reemplazo (si aplica)', type: 'text' },
      ],
    }
  ),
  cap(
    64,
    '7.7',
    'Control de dietas especiales autorizadas',
    'Control estricto reservado a profesionales de salud/nutrición habilitados para dietas clínicas autorizadas.',
    {
      hostModuleId: 'nutricion',
      allowedRoles: ['Superadmin', 'Presidente', 'Nutricionista', 'Fisioterapeuta'],
      privacyTier: 'special_diet_clinical_private',
      protectionLevel: 'strict_nutrition_clinical',
      requiresClinicalDietAccess: true,
      requiresNutritionProfessionalValidation: true,
      requiresMinorConsentCheck: true,
      lockable: true,
      fields: [
        { key: 'clinicalDietCode', label: 'Código de adaptación autorizada', type: 'text', required: true },
        { key: 'clinicalJustification', label: 'Fundamento clínico profesional (solo salud)', type: 'textarea', required: true },
        { key: 'operationalKitchenLabel', label: 'Etiqueta operativa segura visible para cocina', type: 'text', placeholder: 'Ej. Bandeja Especial #04 - Sin Gluten y Bajo Residuo', required: true },
        { key: 'validatedByName', label: 'Lic. en Nutrición autorizante', type: 'text', required: true },
      ],
    }
  ),
  cap(
    65,
    '7.7',
    'Identificación privada de raciones individuales',
    'Rotulado con código reservado de bandeja/vianda individual vinculando persona autorizada sin exponer diagnóstico público.',
    {
      hostModuleId: 'nutricion',
      allowedRoles: ['Superadmin', 'Presidente', 'Nutricionista', 'Fisioterapeuta', 'Administrador'],
      privacyTier: 'special_diet_clinical_private',
      protectionLevel: 'strict_nutrition_clinical',
      requiresClinicalDietAccess: true,
      lockable: true,
      fields: [
        { key: 'privateRationTagCode', label: 'Código privado de bandeja / QR', type: 'text', required: true },
        { key: 'mealSlot', label: 'Turno de entrega', type: 'select', options: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena', 'Vianda Viaje'], required: true },
        { key: 'kitchenSafeSummary', label: 'Indicación operativa neutralizada (sin diagnóstico)', type: 'text', required: true },
      ],
    }
  ),
  cap(
    66,
    '7.7',
    'Registro de rechazos o cambios de plato',
    'Seguimiento operativo de platos devueltos o sustituidos en comedor por intolerancia, temperatura o preferencia.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'dishName', label: 'Plato rechazado / sustituido', type: 'text', required: true },
        { key: 'rejectionCount', label: 'Cantidad de casos en el servicio', type: 'number', required: true },
        { key: 'rejectionReason', label: 'Causa principal', type: 'select', options: ['Preferencia de sabor', 'Textura / Cocción', 'Temperatura', 'Restricción declarada', 'Otro'], required: true },
        { key: 'replacementProvided', label: 'Alternativa entregada', type: 'text', required: true },
      ],
    }
  ),
  cap(
    67,
    '7.7',
    'Encuesta de aceptación de menú',
    'Votación rápida y puntuación post-servicio por plato conectada a deportistas y comunidad.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'encuestas en Comunidad cubría votaciones generales; se integra encuesta específica de aceptación gastronómica.',
      hostModuleId: 'encuestas',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'dishOrMenuEvaluated', label: 'Menú / Plato evaluado', type: 'text', required: true },
        { key: 'acceptanceScore1to5', label: 'Puntaje de aceptación (1 a 5)', type: 'number', required: true },
        { key: 'feedbackComment', label: 'Comentario del comensal', type: 'textarea' },
      ],
    }
  ),
  cap(
    68,
    '7.7',
    'Control de desperdicio por preparación',
    'Pesaje en kilogramos de sobrante en línea y resto en plato para medir merma de servicio (% desperdicio).',
    {
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'quality_audit',
      fields: [
        { key: 'dishName', label: 'Preparación pesada', type: 'text', required: true },
        { key: 'preparedKg', label: 'Total producido (kg)', type: 'number', unit: 'kg', required: true },
        { key: 'wastedKg', label: 'Desperdicio medido (kg)', type: 'number', unit: 'kg', required: true },
        { key: 'wasteCause', label: 'Motivo principal de desperdicio', type: 'text' },
      ],
    }
  ),
  cap(
    69,
    '7.7',
    'Reporte de consumo por delegación',
    'Consolidado de desayunos, almuerzos, meriendas y cenas consumidos por delegación visitante o propia.',
    {
      hostModuleId: 'bufet_cantina',
      fields: [
        { key: 'delegationName', label: 'Delegación / Plantel', type: 'text', required: true },
        { key: 'periodOrEvent', label: 'Período / Evento', type: 'text', required: true },
        { key: 'totalRationsConsumed', label: 'Total raciones consumidas', type: 'number', required: true },
        { key: 'estimatedValuationARS', label: 'Valorización estimada (ARS$)', type: 'number' },
      ],
    }
  ),
  cap(
    70,
    '7.7',
    'Historial de preferencias declaradas',
    'Registro no clínico de gustos, aversiones culturales y hábitos declarados por deportista o familia.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-003 capturaba preferencias declaradas; se vincula al historial operativo de comedor y reservas.',
      hostModuleId: 'portal_deportista',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'preferencePattern', label: 'Preferencia / Hábito declarado', type: 'select', options: ['Estándar sin restricciones', 'Sin carne vacuna', 'Sin cerdo', 'Vegetariano declarado', 'Aversiones específicas'], required: true },
        { key: 'dislikedFoods', label: 'Alimentos que prefiere evitar', type: 'text' },
        { key: 'preferredPreTrainingOption', label: 'Colación preferida habitual', type: 'text' },
      ],
    }
  ),

  // ============================================================================
  // 7.8 PREPARACIÓN PARA VIAJES (AX-07-071 .. AX-07-080)
  // ============================================================================
  cap(
    71,
    '7.8',
    'Lista de alimentación de viaje por duración',
    'Cálculo automático de víveres, colaciones e hidratación según horas/días de viaje y tamaño de delegación.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'GirasLogisticaModule contemplaba mealPlan básico y AX-06-035; se agrega planificador cuantificado por duración.',
      hostModuleId: 'giras_logistica',
      calculatorKind: 'travel_kit_planner',
      fields: [
        { key: 'tripName', label: 'Gira / Viaje', type: 'text', required: true },
        { key: 'tripDurationHours', label: 'Duración total (horas)', type: 'number', unit: 'h', required: true },
        { key: 'travelersCount', label: 'Integrantes de delegación', type: 'number', required: true },
        { key: 'travelFoodListSummary', label: 'Listado generado por tramo', type: 'textarea' },
      ],
    }
  ),
  cap(
    72,
    '7.8',
    'Kit de colaciones por tramo',
    'Armado de bolsas individuales etiquetadas por etapa del viaje (salida, escala, post-partido, regreso).',
    {
      hostModuleId: 'giras_logistica',
      calculatorKind: 'travel_kit_planner',
      fields: [
        { key: 'tripLegLabel', label: 'Tramo del viaje', type: 'text', placeholder: 'Ej. Tramo 1 - Micro nocturno', required: true },
        { key: 'kitsCount', label: 'Cantidad de kits', type: 'number', required: true },
        { key: 'kitContents', label: 'Contenido estándar del kit', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    73,
    '7.8',
    'Plan de aprovisionamiento en ruta',
    'Mapa de paradas habilitadas, proveedores en destino y compras seguras en ruta evitando improvisaciones.',
    {
      hostModuleId: 'giras_logistica',
      fields: [
        { key: 'routeCorridor', label: 'Corredor / Ruta de viaje', type: 'text', required: true },
        { key: 'approvedStopsAndVendors', label: 'Paradores y comercios validados', type: 'textarea', required: true },
        { key: 'cashOrVoucherBudgetARS', label: 'Fondo asignado de ruta (ARS$)', type: 'number' },
      ],
    }
  ),
  cap(
    74,
    '7.8',
    'Menú para hotel o sede externa',
    'Acuerdo de menú escrito con hotel o comedor anfitrión indicando horarios, técnica culinaria y control de grasas/frituras.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-038 enviaba pautas generales a hoteles; se formaliza especificación de menú externo.',
      hostModuleId: 'giras_logistica',
      fields: [
        { key: 'hotelOrVenueName', label: 'Hotel / Sede receptora', type: 'text', required: true },
        { key: 'mealScheduleAgreement', label: 'Cronograma acordado de comidas', type: 'textarea', required: true },
        { key: 'culinarySpecNotes', label: 'Condiciones culinarias (aceite, sal, opciones Sin TACC)', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    75,
    '7.8',
    'Hoja de restricciones alimentarias autorizadas',
    'Resumen operativo autorizado de alergias e intolerancias de viajeros sin exponer diagnósticos clínicos sensibles.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-039 proveía listado de alergias en viaje; se consolida hoja autorizada para coordinación.',
      hostModuleId: 'giras_logistica',
      privacyTier: 'operational_food_allergies',
      requiresMinorConsentCheck: true,
      fields: [
        { key: 'delegationName', label: 'Delegación', type: 'text', required: true },
        { key: 'operationalAllergyCounts', label: 'Cantidad por restricción (Sin TACC / Sin Lácteos / Otros)', type: 'textarea', required: true },
        { key: 'validatedByName', label: 'Validado por profesional', type: 'text', required: true },
      ],
    }
  ),
  cap(
    76,
    '7.8',
    'Control de conservadoras y equipos de transporte',
    'Inspección previa y en tránsito de heladeras portátiles, acumuladores eutécticos, termómetros y sellado.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-036 controlaba cadena de frío en traslado; se amplía a checklist de equipo y tiempo térmico.',
      hostModuleId: 'giras_logistica',
      calculatorKind: 'haccp_temperature',
      fields: [
        { key: 'coolerCode', label: 'Conservadora / Equipo ID', type: 'text', required: true },
        { key: 'preTripTempC', label: 'Temperatura inicial antes de cargar (°C)', type: 'number', unit: '°C', required: true },
        { key: 'eutecticPacksVerified', label: 'Geles eutécticos congelados y cierre hermético verificados', type: 'checkbox', required: true },
      ],
    }
  ),
  cap(
    77,
    '7.8',
    'Registro de entrega de viandas',
    'Confirmación nominal por tramo o evento de entrega de vianda estándar y vianda identificada especial.',
    {
      hostModuleId: 'giras_logistica',
      supportsBatch: true,
      fields: [
        { key: 'tripName', label: 'Gira / Traslado', type: 'text', required: true },
        { key: 'deliveredCount', label: 'Viandas entregadas', type: 'number', required: true },
        { key: 'specialRationsDelivered', label: 'Viandas adaptadas entregadas', type: 'number' },
        { key: 'deliveryResponsible', label: 'Responsable de entrega', type: 'text', required: true },
      ],
    }
  ),
  cap(
    78,
    '7.8',
    'Checklist de agua y bebidas para traslado',
    'Control de bidones, botellas individuales identificadas, bebidas isotónicas y vasos descartables por micro/combi.',
    {
      hostModuleId: 'giras_logistica',
      calculatorKind: 'travel_kit_planner',
      fields: [
        { key: 'waterLitersLoaded', label: 'Litros de agua potable cargados', type: 'number', unit: 'L', required: true },
        { key: 'isotonicServingsLoaded', label: 'Porciones hidratación isotónica', type: 'number' },
        { key: 'personalBottlesCheck', label: 'Botellas individuales rotuladas verificadas', type: 'checkbox', required: true },
      ],
    }
  ),
  cap(
    79,
    '7.8',
    'Plan alternativo ante demoras de viaje',
    'Protocolo de contingencia ante retrasos en ruta/vuelos (reservas no perecederas, reemplazo seguro y contacto médico/nutrición).',
    {
      hostModuleId: 'giras_logistica',
      fields: [
        { key: 'delayTriggerHours', label: 'Umbral de demora (horas)', type: 'number', unit: 'h', required: true },
        { key: 'backupReserveItems', label: 'Stock no perecedero de contingencia', type: 'textarea', required: true },
        { key: 'escalationContact', label: 'Responsable de activación en destino', type: 'text', required: true },
      ],
    }
  ),
  cap(
    80,
    '7.8',
    'Resumen alimentario de delegación para responsable',
    'Paquete consolidado imprimible/PDF para el jefe de delegación con horarios, alergias operativas, hidratación y reservas.',
    {
      hostModuleId: 'giras_logistica',
      lockable: true,
      fields: [
        { key: 'delegationLeaderName', label: 'Jefe / Responsable de delegación', type: 'text', required: true },
        { key: 'tripSummaryBrief', label: 'Síntesis alimentaria integral del viaje', type: 'textarea', required: true },
        { key: 'foodDataSource', label: 'Fuente y aprobación institucional', type: 'text', required: true },
      ],
    }
  ),

  // ============================================================================
  // 7.9 EDUCACIÓN CULINARIA (AX-07-081 .. AX-07-090)
  // ============================================================================
  cap(
    81,
    '7.9',
    'Recetario formativo para deportistas jóvenes',
    'Colección pedagógica paso a paso adaptada a categorías juveniles con foco en autonomía alimentaria.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-071 ofrecía biblioteca educativa general; se agrega recetario culinario formativo juvenil.',
      hostModuleId: 'documentos',
      privacyTier: 'athlete_shared',
      requiresMinorConsentCheck: true,
      fields: [
        { key: 'cookbookTitle', label: 'Receta formativa', type: 'text', required: true },
        { key: 'targetAgeGroup', label: 'Edad sugerida', type: 'select', options: ['11-13 años (con adulto)', '14-16 años', '17-20 años'], required: true },
        { key: 'learningObjectives', label: 'Habilidades culinarias trabajadas', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    82,
    '7.9',
    'Taller de preparación de desayunos',
    'Guía práctica y sesiones demostrativas de desayunos energéticos y balanceados antes de escuela o entreno.',
    {
      hostModuleId: 'cursos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'workshopTitle', label: 'Título del taller', type: 'text', required: true },
        { key: 'breakfastOptionsCovered', label: 'Opciones trabajadas (salado / dulce / Sin TACC)', type: 'textarea', required: true },
        { key: 'facilitatorName', label: 'Docente / Nutricionista', type: 'text', required: true },
      ],
    }
  ),
  cap(
    83,
    '7.9',
    'Guía de meriendas prácticas',
    'Material visual de colaciones económicas y transportables para colegio, club y post-entrenamiento.',
    {
      hostModuleId: 'documentos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'guideTitle', label: 'Título de guía', type: 'text', required: true },
        { key: 'snackIdeasList', label: 'Opciones rápidas y transportables', type: 'textarea', required: true },
        { key: 'foodDataSource', label: 'Fuente de referencia', type: 'text', required: true },
      ],
    }
  ),
  cap(
    84,
    '7.9',
    'Curso de cocina saludable para familias',
    'Programa abierto a padres y tutores conectado al Portal de Familias con recetario económico y lectura de rótulos.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-076 cubría charlas familiares generales; se estructura curso práctico de cocina saludable familiar.',
      hostModuleId: 'portal_familias',
      privacyTier: 'family_authorized',
      requiresMinorConsentCheck: true,
      fields: [
        { key: 'courseTitle', label: 'Nombre del curso familiar', type: 'text', required: true },
        { key: 'modulesCount', label: 'Cantidad de encuentros', type: 'number', required: true },
        { key: 'syllabusSummary', label: 'Contenidos prácticos del curso', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    85,
    '7.9',
    'Videos cortos internos de preparación',
    'Repositorio de micro-cápsulas internas (URL institucional / archivo local) sobre cortes, cocción y armado de viandas.',
    {
      hostModuleId: 'documentos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'videoTitle', label: 'Título del micro-video', type: 'text', required: true },
        { key: 'durationSeconds', label: 'Duración (seg)', type: 'number', unit: 's', required: true },
        { key: 'videoUrlRef', label: 'URL interna o referencia de media', type: 'text', required: true },
      ],
    }
  ),
  cap(
    86,
    '7.9',
    'Fichas de técnicas culinarias saludables',
    'Guías técnicas sobre reemplazo de frituras, blanqueado de vegetales, sellado y reducción de sodio sin perder sabor.',
    {
      hostModuleId: 'documentos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'techniqueName', label: 'Técnica saludable', type: 'text', required: true },
        { key: 'benefitSummary', label: 'Beneficio nutricional / bromatológico', type: 'textarea', required: true },
        { key: 'practicalTips', label: 'Recomendaciones paso a paso', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    87,
    '7.9',
    'Calendario de talleres de cocina',
    'Programación mensual por sede y categoría de actividades educativas presenciales o híbridas.',
    {
      hostModuleId: 'cursos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'sessionTitle', label: 'Taller programado', type: 'text', required: true },
        { key: 'scheduledDateISO', label: 'Fecha', type: 'date', required: true },
        { key: 'scheduledTime', label: 'Horario', type: 'time', required: true },
        { key: 'capacitySpots', label: 'Cupos disponibles', type: 'number', required: true },
      ],
    }
  ),
  cap(
    88,
    '7.9',
    'Evaluación práctica de talleres',
    'Rúbrica de desempeño práctico en taller (higiene de manos, pesaje, cocción y comprensión de etiqueta).',
    {
      hostModuleId: 'cursos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'workshopTitle', label: 'Taller evaluado', type: 'text', required: true },
        { key: 'participantGroup', label: 'Grupo / Categoría', type: 'text', required: true },
        { key: 'practicalScorePct', label: 'Cumplimiento práctico (%)', type: 'number', unit: '%', required: true },
        { key: 'evaluatorFeedback', label: 'Devolución pedagógica', type: 'textarea' },
      ],
    }
  ),
  cap(
    89,
    '7.9',
    'Material de higiene alimentaria para usuarios',
    'Infografías de las 5 claves de inocuidad alimentaria OMS/ANMAT para deportistas, familias y delegaciones.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'EDU-603 en Stage 6 incluía guía breve de higiene en viandas; se amplía a material formativo completo.',
      hostModuleId: 'documentos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'materialTitle', label: 'Guía / Afiche de higiene', type: 'text', required: true },
        { key: 'keySafetyRules', label: 'Claves de inocuidad (lavado, cocción, frío, agua segura)', type: 'textarea', required: true },
        { key: 'foodDataSource', label: 'Fuente sanitaria (ANMAT / OMS)', type: 'text', required: true },
      ],
    }
  ),
  cap(
    90,
    '7.9',
    'Biblioteca de preparaciones económicas locales',
    'Recetario comunitario basado en legumbres, harinas y vegetales de estación accesibles en la región.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-067 brindaba consejos económicos sin librería estructurada de preparaciones locales.',
      hostModuleId: 'documentos',
      privacyTier: 'athlete_shared',
      fields: [
        { key: 'recipeName', label: 'Preparación económica local', type: 'text', required: true },
        { key: 'estimatedRationCostARS', label: 'Costo estimado por porción (ARS$)', type: 'number', required: true },
        { key: 'regionalIngredients', label: 'Ingredientes locales de estación', type: 'textarea', required: true },
      ],
    }
  ),

  // ============================================================================
  // 7.10 CONTROL DE CALIDAD ALIMENTARIA (AX-07-091 .. AX-07-100)
  // ============================================================================
  cap(
    91,
    '7.10',
    'Registro de recepción con criterio de aceptación',
    'Checklist de ingreso con umbral térmico, integridad de envase y decisión explícita (Aceptado / Rechazado / Condicional).',
    {
      hostModuleId: 'compras_proveedores',
      calculatorKind: 'haccp_temperature',
      fields: [
        { key: 'supplierName', label: 'Proveedor', type: 'text', required: true },
        { key: 'productAndLot', label: 'Producto y lote', type: 'text', required: true },
        { key: 'receptionTempC', label: 'Temperatura al recibir (°C)', type: 'number', unit: '°C', required: true },
        { key: 'acceptanceDecision', label: 'Dictamen de recepción', type: 'select', options: ['Aceptado conforme', 'Aceptado con observación', 'Rechazado y devuelto'], required: true },
      ],
    }
  ),
  cap(
    92,
    '7.10',
    'Control de cadena de frío documentado',
    'Bitácora de lecturas térmicas de cámaras, heladeras y freezers por turno con alerta inmediata si excede rango.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'AX-06-036 cubría frío en traslados de giras; se implementa bitácora completa de equipos en cocina y depósito.',
      hostModuleId: 'bufet_cantina',
      calculatorKind: 'haccp_temperature',
      supportsBatch: true,
      fields: [
        { key: 'equipmentUnit', label: 'Cámara / Heladera / Freezer', type: 'text', required: true },
        { key: 'equipmentType', label: 'Régimen térmico', type: 'select', options: ['Heladera (<=4°C)', 'Freezer (<=-18°C)', 'Transporte frío (<=5°C)'], required: true },
        { key: 'measuredTempC', label: 'Temperatura medida (°C)', type: 'number', unit: '°C', required: true },
        { key: 'recordedShift', label: 'Turno', type: 'select', options: ['Apertura mañana', 'Mediodía', 'Cierre noche'], required: true },
      ],
    }
  ),
  cap(
    93,
    '7.10',
    'Registro de limpieza de equipos de cocina',
    'Control POE/POES de limpieza y desinfección de hornos, cortadoras, campanas, licuadoras y cámaras.',
    {
      hostModuleId: 'inventario',
      fields: [
        { key: 'equipmentName', label: 'Equipo higienizado', type: 'text', required: true },
        { key: 'cleaningFrequency', label: 'Frecuencia POE', type: 'select', options: ['Post-uso inmediato', 'Diaria', 'Semanal profunda', 'Mensual técnica'], required: true },
        { key: 'chemicalUsed', label: 'Detergente / Desinfectante utilizado', type: 'text', required: true },
        { key: 'verifiedBy', label: 'Verificado por', type: 'text', required: true },
      ],
    }
  ),
  cap(
    94,
    '7.10',
    'Matriz de alérgenos por área de producción',
    'Mapa de riesgo por sector de cocina mostrando alérgenos manipulados, segregación horaria y limpieza intermedia.',
    {
      hostModuleId: 'bufet_cantina',
      privacyTier: 'operational_food_allergies',
      lockable: true,
      fields: [
        { key: 'productionArea', label: 'Área de producción', type: 'text', required: true },
        { key: 'presentAllergens', label: 'Alérgenos manipulados en el área', type: 'text', required: true },
        { key: 'segregationMeasure', label: 'Medida de separación (horario / sector / color)', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    95,
    '7.10',
    'Procedimiento interno frente a contaminación cruzada',
    'Protocolo paso a paso de bloqueo de partida, higienización profunda, notificación y reposición segura.',
    {
      hostModuleId: 'auditoria',
      privacyTier: 'operational_food_allergies',
      lockable: true,
      fields: [
        { key: 'protocolTitle', label: 'Escenario / Procedimiento', type: 'text', required: true },
        { key: 'immediateStopSteps', label: 'Pasos de contención inmediata', type: 'textarea', required: true },
        { key: 'sanitationValidationSteps', label: 'Limpieza y validación antes de reanudar', type: 'textarea', required: true },
      ],
    }
  ),
  cap(
    96,
    '7.10',
    'Retiro preventivo de lote de ingredientes',
    'Flujo de cuarentena y retiro inmediato de lote trazado ante alerta de proveedor, desvío térmico o vencimiento.',
    {
      hostModuleId: 'compras_proveedores',
      lockable: true,
      workflowStates: ['Alerta Emitida', 'Lote en Cuarentena', 'Retiro Completado', 'Cerrado'],
      fields: [
        { key: 'lotCode', label: 'Lote retirado', type: 'text', required: true },
        { key: 'ingredientName', label: 'Ingrediente', type: 'text', required: true },
        { key: 'recallReason', label: 'Motivo del retiro preventivo', type: 'textarea', required: true },
        { key: 'quarantineLocation', label: 'Ubicación de cuarentena / descarte', type: 'text', required: true },
      ],
    }
  ),
  cap(
    97,
    '7.10',
    'Registro de reclamos alimentarios',
    'Canal formal para quejas por temperatura, cocción, presencia de ingrediente no deseado o servicio, con resolución.',
    {
      hostModuleId: 'auditoria',
      lockable: true,
      workflowStates: ['Abierto', 'En Investigación', 'Acción Correctiva Aplicada', 'Cerrado'],
      fields: [
        { key: 'claimSubject', label: 'Resumen del reclamo', type: 'text', required: true },
        { key: 'serviceDateISO', label: 'Fecha del servicio', type: 'date', required: true },
        { key: 'severity', label: 'Prioridad', type: 'select', options: ['Leve (calidad/sabor)', 'Media (servicio/temperatura)', 'Alta (alérgeno/inocuidad)'], required: true },
        { key: 'resolutionSummary', label: 'Respuesta y acción correctiva', type: 'textarea' },
      ],
    }
  ),
  cap(
    98,
    '7.10',
    'Auditoría de cumplimiento de menú aprobado',
    'Cotejo objetivo entre el menú institucional aprobado por Nutrición y lo efectivamente producido y entregado.',
    {
      hostModuleId: 'auditoria',
      calculatorKind: 'quality_audit',
      lockable: true,
      fields: [
        { key: 'auditPeriod', label: 'Período auditado', type: 'text', required: true },
        { key: 'approvedServicesCount', label: 'Servicios aprobados auditados', type: 'number', required: true },
        { key: 'compliantServicesCount', label: 'Servicios cumplidos sin desvío', type: 'number', required: true },
        { key: 'auditFindings', label: 'Hallazgos y desvíos documentados', type: 'textarea' },
      ],
    }
  ),
  cap(
    99,
    '7.10',
    'Evaluación de satisfacción del comedor',
    'Indicadores consolidados de satisfacción de deportistas y familias sobre calidad, temperatura, variedad y atención.',
    {
      auditBaseline: 'PARCIAL',
      auditEvidence: 'encuestas en Comunidad cubría sondeos generales; se especializa en KPI de satisfacción de comedor.',
      hostModuleId: 'encuestas',
      privacyTier: 'service_operations',
      fields: [
        { key: 'evaluationCycle', label: 'Período evaluado', type: 'text', required: true },
        { key: 'responsesCount', label: 'Respuestas recibidas', type: 'number', required: true },
        { key: 'satisfactionPct', label: 'Índice de satisfacción (%)', type: 'number', unit: '%', required: true },
        { key: 'topImprovementRequests', label: 'Principales sugerencias', type: 'textarea' },
      ],
    }
  ),
  cap(
    100,
    '7.10',
    'Reporte mensual de calidad alimentaria',
    'Cierre ejecutivo mensual con cumplimiento de menú, cadena de frío, desperdicio, reclamos, retiros e indicadores por sede.',
    {
      hostModuleId: 'reportes',
      allowedRoles: ['Superadmin', 'Presidente', 'Administrador', 'Nutricionista'],
      privacyTier: 'service_operations',
      protectionLevel: 'administrative_service',
      lockable: true,
      calculatorKind: 'quality_audit',
      workflowStates: ['Borrador Mensual', 'Validado Bromatología/Nutrición', 'Cerrado y Archivado'],
      fields: [
        { key: 'reportMonthLabel', label: 'Mes del reporte', type: 'text', placeholder: 'Ej. Diciembre 2026', required: true },
        { key: 'menuCompliancePct', label: 'Cumplimiento menú aprobado (%)', type: 'number', unit: '%', required: true },
        { key: 'coldChainOkPct', label: 'Controles de frío en rango (%)', type: 'number', unit: '%', required: true },
        { key: 'wastePct', label: 'Desperdicio promedio (%)', type: 'number', unit: '%', required: true },
        { key: 'executiveConclusions', label: 'Conclusiones y plan de mejora mensual', type: 'textarea', required: true },
      ],
    }
  ),
];

export function getStage7Capability(code: string): Ax07CapabilityProfile | undefined {
  return ATHLONIX_STAGE7_CAPABILITIES.find((c) => c.code === code);
}

export function getStage7AuditSummary() {
  const existente = ATHLONIX_STAGE7_CAPABILITIES.filter((c) => c.auditBaseline === 'EXISTENTE').length;
  const parcial = ATHLONIX_STAGE7_CAPABILITIES.filter((c) => c.auditBaseline === 'PARCIAL').length;
  const faltante = ATHLONIX_STAGE7_CAPABILITIES.filter((c) => c.auditBaseline === 'FALTANTE').length;
  return {
    total: ATHLONIX_STAGE7_CAPABILITIES.length,
    existente,
    parcial,
    faltante,
  };
}
