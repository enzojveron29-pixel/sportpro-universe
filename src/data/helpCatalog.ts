import {
  ALL_ROLES,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
} from './catalog.ts';
import {
  ALL_PLATFORM_FUNCTIONS,
  FUNCTIONS_BY_MODULE_ID,
  type NormalizedModuleFunction,
} from '../lib/platformCatalogExplorer.ts';
import { CURATED_ARTICLES_PART_1 } from './helpCatalogPart1.ts';
import { CURATED_ARTICLES_PART_2 } from './helpCatalogPart2.ts';
import { CURATED_ARTICLES_PART_3 } from './helpCatalogPart3.ts';
import type {
  HelpAreaEntity,
  HelpArticleEntity,
  HelpChangelogEntry,
  HelpCoverageAuditItem,
  HelpFaqItem,
  HelpGlossaryTerm,
  HelpModuleEntity,
  HelpSubfunctionEntity,
  HelpTutorialEntity,
} from '../types/helpCenter.ts';
import type { SportProRole, SystemArea, SystemModule } from '../types/sportpro.ts';

export const CURATED_HELP_ARTICLES: HelpArticleEntity[] = [
  ...CURATED_ARTICLES_PART_1,
  ...CURATED_ARTICLES_PART_2,
  ...CURATED_ARTICLES_PART_3,
];

export const CURATED_ARTICLE_MAP: Record<string, HelpArticleEntity> = CURATED_HELP_ARTICLES.reduce<
  Record<string, HelpArticleEntity>
>((acc, art) => {
  acc[art.id] = art;
  return acc;
}, {});

export const HELP_AREA_ENTITIES: HelpAreaEntity[] = SYSTEM_AREAS.map((a) => ({
  id: a.id,
  name: a.name,
  shortName: a.shortName,
  description: a.description,
  moduleCount: SYSTEM_MODULES.filter((m) => m.areaId === a.id).length,
}));

export const HELP_MODULE_ENTITIES: HelpModuleEntity[] = SYSTEM_MODULES.map((m) => ({
  id: m.id,
  areaId: m.areaId,
  title: m.title,
  shortTitle: m.shortTitle,
  description: m.description,
  allowedRoles: m.allowedRoles ?? ALL_ROLES,
}));

export const HELP_SUBFUNCTION_ENTITIES: HelpSubfunctionEntity[] = CURATED_HELP_ARTICLES.filter(
  (a) => a.kind === 'subfunction' || a.kind === 'field' || a.kind === 'button' || a.kind === 'config' || a.kind === 'tool'
).map((a) => ({
  id: a.id,
  parentHelpId: a.moduleId,
  moduleId: a.moduleId,
  title: a.subfunctionName || a.functionName,
  summary: a.quickSummary,
  kind:
    a.kind === 'field' || a.kind === 'button' || a.kind === 'config' || a.kind === 'report'
      ? a.kind
      : 'subfunction',
}));

export const HELP_TUTORIALS: HelpTutorialEntity[] = [
  {
    id: 'tut_inscripcion_integral',
    title: 'Cómo completar una Inscripción Integral paso a paso',
    summary: 'Guía práctica para dar de alta un nuevo socio o deportista con DNI, tutor en menores, cuota en ARS$ y apto médico.',
    moduleId: 'inscripcion_integral',
    areaId: 'area_personas',
    roleScope: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico', 'Nutricionista', 'Fisioterapeuta'],
    estimatedMinutes: 3,
    supportsSafeDemo: true,
    status: 'published',
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    steps: [
      {
        stepNumber: 1,
        title: 'Ingresar al módulo de Inscripción Integral',
        screenName: 'Inscripción Integral',
        targetModuleId: 'inscripcion_integral',
        targetHelpId: 'inscripcion_integral',
        targetSelector: '[data-help-id="inscripcion_integral"]',
        elementToSelect: 'Módulo Inscripción Integral en Personas y Plantel',
        actionButton: 'Abrir Inscripción Integral',
        expectedResult: 'Se muestra el formulario completo de alta unificada.',
      },
      {
        stepNumber: 2,
        title: 'Completar identidad y documento único',
        screenName: 'Inscripción Integral → Datos Personales',
        targetModuleId: 'inscripcion_integral',
        targetHelpId: 'inscripcion.campo_dni',
        targetSelector: '[data-help-id="inscripcion.campo_dni"]',
        elementToSelect: 'Nombre completo, DNI y Fecha de nacimiento',
        dataToEnter: 'Nombre real + DNI sin puntos + Fecha de nacimiento exacta',
        actionButton: 'Completar campos personales',
        expectedResult: 'El sistema detecta automáticamente si es menor de 18 años y valida que no exista duplicado.',
        safetyNote: 'Si el socio es menor de edad, el bloque Tutor pasa a ser obligatorio.',
      },
      {
        stepNumber: 3,
        title: 'Cargar contacto de tutor o emergencia',
        screenName: 'Inscripción Integral → Tutor / Emergencias',
        targetModuleId: 'inscripcion_integral',
        targetHelpId: 'inscripcion.campo_tutor',
        targetSelector: '[data-help-id="inscripcion.campo_tutor"]',
        elementToSelect: 'Datos del Tutor y Teléfono de Emergencia',
        dataToEnter: 'Nombre del responsable + Teléfono móvil WhatsApp',
        actionButton: 'Completar datos de contacto',
        expectedResult: 'Queda asegurado el contacto inmediato ante emergencias médicas o retiros.',
      },
      {
        stepNumber: 4,
        title: 'Elegir plan de cuota en ARS$ y estado de apto médico',
        screenName: 'Inscripción Integral → Plan y Apto',
        targetModuleId: 'inscripcion_integral',
        targetHelpId: 'inscripcion.campo_plan',
        targetSelector: '[data-help-id="inscripcion.campo_plan"]',
        elementToSelect: 'Selector de Plan / Cuota (ARS$) y Apto Médico',
        dataToEnter: 'Tarifa en ARS$ y estado Vigente / Pendiente',
        actionButton: 'Seleccionar plan y apto',
        expectedResult: 'El socio queda preconfigurado con su cuota mensual y semáforo médico.',
      },
      {
        stepNumber: 5,
        title: 'Confirmar el alta integral',
        screenName: 'Inscripción Integral → Confirmación',
        targetModuleId: 'inscripcion_integral',
        targetHelpId: 'inscripcion.boton_confirmar',
        targetSelector: '[data-help-id="inscripcion.boton_confirmar"]',
        elementToSelect: 'Botón Confirmar Inscripción',
        actionButton: 'Confirmar Inscripción',
        expectedResult: 'El socio queda creado simultáneamente en Padrón, Pasaporte QR y Cuotas.',
      },
    ],
  },
  {
    id: 'tut_personas_padron',
    title: 'Administrar Personas, Buscar Duplicados y Asignar Roles',
    summary: 'Aprende a buscar, filtrar por categoría/estado, crear personas y controlar permisos sin duplicar legajos.',
    moduleId: 'personas',
    areaId: 'area_personas',
    roleScope: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico', 'Nutricionista', 'Fisioterapeuta'],
    estimatedMinutes: 3,
    supportsSafeDemo: true,
    status: 'published',
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    steps: [
      {
        stepNumber: 1,
        title: 'Abrir el Padrón Central',
        screenName: 'Personas / Plantel',
        targetModuleId: 'personas',
        targetHelpId: 'personas',
        targetSelector: '[data-help-id="personas"]',
        elementToSelect: 'Módulo Personas / Plantel',
        actionButton: 'Ingresar a Personas / Plantel',
        expectedResult: 'Visualizas el directorio institucional y sus métricas superiores.',
      },
      {
        stepNumber: 2,
        title: 'Buscar antes de dar un alta',
        screenName: 'Personas / Plantel → Buscador',
        targetModuleId: 'personas',
        targetHelpId: 'personas.buscador',
        targetSelector: '[data-help-id="personas.buscador"]',
        elementToSelect: 'Buscador del Padrón',
        dataToEnter: 'DNI o Apellido de la persona',
        actionButton: 'Escribir en el buscador',
        expectedResult: 'Confirmas en segundos si la persona ya tenía legajo activo o inactivo.',
      },
      {
        stepNumber: 3,
        title: 'Filtrar por Rol, Disciplina o Estado',
        screenName: 'Personas / Plantel → Filtros',
        targetModuleId: 'personas',
        targetHelpId: 'personas.filtros',
        targetSelector: '[data-help-id="personas.filtros"]',
        elementToSelect: 'Filtros rápidos',
        actionButton: 'Seleccionar un filtro de rol o categoría',
        expectedResult: 'La tabla muestra solo el segmento elegido.',
      },
      {
        stepNumber: 4,
        title: 'Crear o editar una ficha verificando DNI y Rol',
        screenName: 'Personas / Plantel → Nueva Persona',
        targetModuleId: 'personas',
        targetHelpId: 'personas.crear_persona',
        targetSelector: '[data-help-id="personas.crear_persona"]',
        elementToSelect: 'Botón Nueva Persona',
        dataToEnter: 'Nombre completo, correo válido, DNI único y rol exacto',
        actionButton: 'Guardar Ficha',
        expectedResult: 'Ficha almacenada y disponible en Pasaporte y Asistencia.',
        safetyNote: 'Solo asigna roles directivos cuando corresponda por jerarquía.',
      },
    ],
  },
  {
    id: 'tut_asistencia_diaria',
    title: 'Tomar Asistencia Manual y con Escáner QR',
    summary: 'Domina el control diario de presentes, ausentes, tardanzas y exportación de partes mensuales.',
    moduleId: 'asistencia',
    areaId: 'area_operacion',
    roleScope: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico', 'Nutricionista', 'Fisioterapeuta'],
    estimatedMinutes: 2,
    supportsSafeDemo: true,
    status: 'published',
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    steps: [
      {
        stepNumber: 1,
        title: 'Abrir Asistencia y elegir modalidad',
        screenName: 'Operación Diaria → Asistencia',
        targetModuleId: 'asistencia',
        targetHelpId: 'asistencia',
        targetSelector: '[data-help-id="asistencia"]',
        elementToSelect: 'Módulo Asistencia',
        actionButton: 'Abrir Asistencia',
        expectedResult: 'Se muestra la fecha del día, filtro por categoría y acceso a planilla/QR.',
      },
      {
        stepNumber: 2,
        title: 'Registrar ingresos por QR o Lista',
        screenName: 'Asistencia → Planilla / Escáner QR',
        targetModuleId: 'asistencia',
        targetHelpId: 'asistencia.escaner_qr',
        targetSelector: '[data-help-id="asistencia.escaner_qr"]',
        elementToSelect: 'Escáner QR o botones Presente / Ausente / Tarde',
        actionButton: 'Marcar Presente o Escanear QR',
        expectedResult: 'Se registra la marca horaria y se actualiza el porcentaje de presentismo.',
      },
      {
        stepNumber: 3,
        title: 'Exportar el parte del período',
        screenName: 'Asistencia → Exportación',
        targetModuleId: 'asistencia',
        targetHelpId: 'asistencia.exportar',
        targetSelector: '[data-help-id="asistencia.exportar"]',
        elementToSelect: 'Botón Exportar CSV',
        actionButton: 'Exportar CSV',
        expectedResult: 'Se descarga el reporte tabular listo para Excel o Sheets.',
      },
    ],
  },
  {
    id: 'tut_finanzas_ars',
    title: 'Registrar Movimientos Financieros en ARS$ y Cuadrar Caja',
    summary: 'Aprende a cargar ingresos/egresos en Pesos Argentinos (ARS$), cobrar cuotas y realizar arqueo de turno.',
    moduleId: 'finanzas',
    areaId: 'area_finanzas',
    roleScope: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'],
    estimatedMinutes: 3,
    supportsSafeDemo: true,
    status: 'published',
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    steps: [
      {
        stepNumber: 1,
        title: 'Revisar el tablero de Tesorería en ARS$',
        screenName: 'Tesorería y Caja',
        targetModuleId: 'finanzas',
        targetHelpId: 'finanzas',
        targetSelector: '[data-help-id="finanzas"]',
        elementToSelect: 'Resumen de Ingresos, Egresos y Balance Neto (ARS$)',
        actionButton: 'Abrir Tesorería',
        expectedResult: 'Visualizas la liquidez actualizada del período en ARS$.',
      },
      {
        stepNumber: 2,
        title: 'Asentar un movimiento con respaldo claro',
        screenName: 'Tesorería → Nuevo Movimiento',
        targetModuleId: 'finanzas',
        targetHelpId: 'finanzas.nuevo_movimiento',
        targetSelector: '[data-help-id="finanzas.nuevo_movimiento"]',
        elementToSelect: 'Botón Nuevo Movimiento',
        dataToEnter: 'Tipo (Ingreso/Egreso), Concepto con comprobante, Monto positivo en ARS$',
        actionButton: 'Registrar Movimiento',
        expectedResult: 'El libro diario agrega el movimiento y recalcula el balance.',
        safetyNote: 'Verifica siempre Ingreso vs Egreso y el monto en ARS$ antes de confirmar.',
      },
      {
        stepNumber: 3,
        title: 'Cuadrar efectivo en Arqueo de Caja',
        screenName: 'Arqueo de Caja',
        targetModuleId: 'arqueo_caja',
        targetHelpId: 'arqueo_caja',
        targetSelector: '[data-help-id="arqueo_caja"]',
        elementToSelect: 'Campo Conteo Físico y Cierre',
        actionButton: 'Cerrar Turno',
        expectedResult: 'Se calcula diferencia entre caja física y saldo teórico del sistema.',
      },
    ],
  },
  {
    id: 'tut_emergencias_sos',
    title: 'Protocolo de Emergencias, SOS y Metrónomo RCP',
    summary: 'Recorrido preventivo para saber exactamente dónde pulsar ante una urgencia médica o de seguridad.',
    moduleId: 'emergencias',
    areaId: 'area_operacion',
    roleScope: ALL_ROLES,
    estimatedMinutes: 2,
    supportsSafeDemo: true,
    status: 'published',
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    steps: [
      {
        stepNumber: 1,
        title: 'Ubicar el Centro de Emergencias',
        screenName: 'Emergencias, Seguridad & Incidentes',
        targetModuleId: 'emergencias',
        targetHelpId: 'emergencias',
        targetSelector: '[data-help-id="emergencias"]',
        elementToSelect: 'Módulo Emergencias (siempre disponible)',
        actionButton: 'Ingresar a Emergencias',
        expectedResult: 'Se despliegan protocolos activos, teléfonos 112/080 y herramientas de respuesta.',
        safetyNote: 'En Modo Simulación Guiada NO se disparan alarmas reales de sede.',
      },
      {
        stepNumber: 2,
        title: 'Conocer el Metrónomo RCP (110 LPM) y protocolos',
        screenName: 'Emergencias → Herramientas de Respuesta',
        targetModuleId: 'emergencias',
        targetHelpId: 'emergencias',
        elementToSelect: 'Guía RCP 110 LPM y Lista de Protocolos',
        actionButton: 'Revisar protocolo correspondiente',
        expectedResult: 'Comprendes los pasos exactos antes de cualquier evento real.',
      },
    ],
  },
  {
    id: 'tut_centro_ayuda',
    title: 'Cómo aprovechar el Centro de Información y Ayuda Inteligente',
    summary: 'Aprende a usar botones (i), cambiar niveles de detalle, buscar por preguntas naturales y personalizar tus preferencias.',
    moduleId: 'centro_ayuda',
    areaId: 'area_sistema',
    roleScope: ALL_ROLES,
    estimatedMinutes: 2,
    supportsSafeDemo: true,
    status: 'published',
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    steps: [
      {
        stepNumber: 1,
        title: 'Pulsar cualquier botón (i) contextual',
        screenName: 'Cualquier pantalla de SPORTPRO UNIVERSE',
        targetModuleId: 'centro_ayuda',
        targetHelpId: 'centro_ayuda',
        elementToSelect: 'Ícono (i) azul junto a títulos, campos y botones',
        actionButton: 'Abrir panel lateral de ayuda',
        expectedResult: 'Se abre la ficha exacta de ese elemento sin sacarte de tu trabajo.',
      },
      {
        stepNumber: 2,
        title: 'Alternar entre los 6 modos de lectura',
        screenName: 'Panel Contextual (i)',
        targetModuleId: 'centro_ayuda',
        targetHelpId: 'centro_ayuda',
        elementToSelect: 'Selector de Nivel (Rápida, Completa, Tutorial, Ejemplo, Problemas, Avanzada)',
        actionButton: 'Cambiar nivel de explicación',
        expectedResult: 'La vista se adapta inmediatamente a tu necesidad del momento.',
      },
      {
        stepNumber: 3,
        title: 'Personalizar o restaurar preferencias propias',
        screenName: 'Centro de Ayuda → Mis Preferencias',
        targetModuleId: 'centro_ayuda',
        targetHelpId: 'config.preferencias_ayuda',
        elementToSelect: 'Pestaña Preferencias de Ayuda',
        actionButton: 'Ajustar interruptores personales',
        expectedResult: 'Tu experiencia cambia solo para tu usuario, preservando siempre alertas de seguridad.',
      },
    ],
  },
];

export const HELP_GLOSSARY: HelpGlossaryTerm[] = [
  { term: 'ACWR (Relación Carga Aguda:Crónica)', category: 'Ciencias del Deporte', definition: 'Cociente entre la carga promedio de los últimos 7 días y la de los últimos 28 días. Zona óptima habitual: 0.80 a 1.30; valores mayores a 1.50 indican alerta de sobrecarga.', relatedModuleId: 'pizarra_cargas_rpe' },
  { term: 'sRPE (Carga Interna de Sesión)', category: 'Ciencias del Deporte', definition: 'Indicador calculado multiplicando el esfuerzo percibido del deportista (escala RPE 1–10) por la duración total en minutos de la sesión.', relatedModuleId: 'entrenamientos' },
  { term: '1RM (Repetición Máxima)', category: 'Fuerza', definition: 'Peso máximo que un deportista puede levantar una sola vez con técnica correcta; se utiliza para prescribir porcentajes de entrenamiento.', relatedModuleId: 'generador_rutinas' },
  { term: 'ARS$ (Peso Argentino)', category: 'Finanzas', definition: 'Moneda unificada utilizada en toda la suite financiera de SPORTPRO UNIVERSE: cuotas, caja, becas, bufet, honorarios y reportes.', relatedModuleId: 'finanzas' },
  { term: 'Arqueo de Caja', category: 'Finanzas', definition: 'Comparación formal al cierre de un turno entre el dinero físico contado y el saldo teórico calculado por los movimientos registrados.', relatedModuleId: 'arqueo_caja' },
  { term: 'Apto Físico / Médico', category: 'Salud', definition: 'Certificado médico firmado que habilita al deportista a entrenar y competir; posee fecha de vencimiento controlada en Ficha Médica y Pasaporte.', relatedModuleId: 'ficha_medica' },
  { term: 'Pasaporte del Socio', category: 'Identidad', definition: 'Credencial digital unificada con código QR único, vigencia de apto médico, categoría y estado de habilitación.', relatedModuleId: 'pasaporte_socio' },
  { term: 'RBAC (Control de Acceso Basado en Roles)', category: 'Seguridad', definition: 'Mecanismo de seguridad que define qué áreas y módulos puede ver u operar cada uno de los 14 roles de la plataforma.', relatedModuleId: 'superadmin_rbac' },
  { term: 'RTP (Return-to-Play)', category: 'Salud', definition: 'Protocolo progresivo por fases que guía el regreso seguro de un deportista lesionado desde la rehabilitación clínica hasta el alta competitiva.', relatedModuleId: 'kinesiologia_rtp' },
  { term: 'Wellness (Cuestionario Matutino)', category: 'Bienestar', definition: 'Breve autoevaluación diaria (1–5) de sueño, fatiga, dolor muscular, estrés y ánimo antes de entrenar.', relatedModuleId: 'recuperacion_wellness' },
  { term: 'Modo Estudio', category: 'Interfaz', definition: 'Vista ampliada sin distracciones disponible en módulos espaciales/tácticos como Pizarra Táctica PRO, VideoLab y Escena 3D.', relatedModuleId: 'tactica' },
  { term: 'Metrónomo RCP 110 LPM', category: 'Emergencias', definition: 'Guía auditiva y visual a 110 latidos por minuto integrada en Emergencias para asistir compresiones torácicas ante paro cardiorrespiratorio.', relatedModuleId: 'emergencias' },
];

export const HELP_CHANGELOG: HelpChangelogEntry[] = [
  {
    id: 'chg_help_v1',
    version: 'v3.4.0',
    dateISO: '2026-12-15',
    title: 'Lanzamiento del Centro de Información y Ayuda Inteligente',
    changes: [
      'Botón contextual (i) integrado en encabezados de módulos, menús, formularios críticos, botones de guardado y controles de barra superior.',
      'Fichas completas A–O con 6 modos de lectura (Rápida, Completa, Tutorial, Ejemplo, Solución de problemas y Avanzada).',
      'Buscador inteligente de ayuda por preguntas naturales y mensajes de error respetando permisos RBAC.',
      'Panel de Preferencias de Ayuda aislado por usuario y consola administrativa con auditor de cobertura y analíticas.',
    ],
    affectedHelpIds: ['centro_ayuda', 'config.preferencias_ayuda', 'personas', 'inscripcion_integral', 'finanzas', 'asistencia'],
  },
  {
    id: 'chg_extended_44',
    version: 'v3.3.0',
    dateISO: '2026-11-28',
    title: 'Expansión a 44 Áreas Especializadas y Auditoría RBAC',
    changes: [
      'Incorporación de áreas especializadas (Acuáticos, Combate, Raqueta, Deporte Adaptado, Escuelas, Cuerpo Técnico, Colegio Arbitral y más).',
      'Refuerzo de privacidad clínica y validación de tutoría obligatoria para menores.',
    ],
    affectedHelpIds: ['superadmin_rbac', 'ficha_medica', 'inscripcion.campo_nacimiento'],
  },
  {
    id: 'chg_extended_64',
    version: 'v3.4.0',
    dateISO: '2026-12-16',
    title: 'Expansión a 64 Áreas y +40 Módulos Deportivos e Institucionales',
    changes: [
      'Suma de 20 nuevas áreas (Áreas 45–64): Motor/Karting, Escalada, Patín, Gimnasia, Halterofilia, Esgrima, Vóley/Beach, Rugby, Hockey, Básquet/3x3, Boxeo, Tenis de Mesa/Pickleball, Coaching, Delegados/Padres, Agronomía, Textil, Carrera Dual, Licitaciones, Ceremonial y Calidad ISO.',
      '40 nuevos módulos interactivos con persistencia por sede y 80 funciones internas catalogadas con cobertura completa A–O en el Centro de Ayuda.',
    ],
    affectedHelpIds: ['centro_ayuda', 'area:area_deportes_motor_karting', 'area:area_datos_abiertos_calidad_iso'],
  },
  {
    id: 'chg_extended_80',
    version: 'v3.5.0',
    dateISO: '2026-12-16',
    title: 'Ecosistema de Autogestión para Clientes, Usuarios, Deportistas y Estudiantes (80 Áreas)',
    changes: [
      'Incorporación de 16 nuevas áreas (Áreas 65–80) con 32 módulos y 64 funciones pensadas para el usuario final: Mi Progreso & Calculadoras (1RM, Pace, FC), Mis Cuotas & Pases QR, Mi Agenda & Parejas, Portal del Estudiante, Mi Salud & Apto, Hidratación & Viandas, Rutinas en Casa + Cronómetro Tabata/EMOM/AMRAP, Retos, Beneficios, Equipamiento, Bienvenida, Trámites, Mis Estadísticas, Becas/Créditos, Retiro Seguro y Accesibilidad.',
      'Herramientas interactivas en vivo para deportistas, clientes y alumnos integradas directamente en sus espacios de trabajo.',
    ],
    affectedHelpIds: [
      'centro_ayuda',
      'mem_calculadora_rm_ritmos_zonas',
      'mem_temporizador_tabata_emom_amrap',
      'mem_tracker_agua_comidas_diario',
      'est_horario_cursada_apuntes_aula',
    ],
  },
];

// ============================================================================
// GENERACIÓN DINÁMICA DETERMINÍSTICA PARA TODAS LAS ÁREAS, MÓDULOS Y FUNCIONES
// ============================================================================

export function buildDynamicAreaArticle(area: SystemArea): HelpArticleEntity {
  const areaModules = SYSTEM_MODULES.filter((m) => m.areaId === area.id);
  const roles = Array.from(new Set(areaModules.flatMap((m) => m.allowedRoles ?? ALL_ROLES)));

  return {
    id: `area:${area.id}`,
    kind: 'area',
    moduleId: areaModules[0]?.id ?? 'centro_ayuda',
    moduleName: area.name,
    areaId: area.id,
    areaName: area.name,
    screenName: `Área ${area.number}: ${area.name}`,
    functionName: `Guía del Área ${area.name}`,
    category: 'Áreas del Sistema',
    systemLocation: `Navegación Principal → Área ${area.number} (${area.shortName})`,
    whatIsIt: `Área funcional #${area.number} de SPORTPRO UNIVERSE: ${area.description}`,
    whatIsItFor: `Agrupa ${areaModules.length} módulo(s) especializados para cubrir de forma ordenada las operaciones de ${area.shortName}.`,
    capabilities: areaModules.slice(0, 8).map((m) => `${m.title}: ${m.description}`),
    howItWorks: {
      inputs: 'Selección de cualquier módulo perteneciente a esta área desde la barra lateral o Centro de Comando.',
      validations: 'Cada módulo interno evalúa automáticamente si tu rol actual cuenta con permiso de acceso.',
      processes: 'Centraliza flujos vinculados a la misma especialidad operativa para reducir cambios innecesarios de pantalla.',
      outputs: 'Acceso directo a tableros, formularios y registros propios del área.',
      modifications: 'Las modificaciones se realizan dentro de cada módulo concreto siguiendo sus reglas de validación.',
      conditions: area.superadminOnly ? 'Área exclusiva de administración global (Superadmin).' : 'Acceso sujeto a matriz RBAC institucional.',
      completion: 'Permite alternar fluidamente entre tareas relacionadas del mismo dominio.',
    },
    practicalSteps: [
      'Abre el menú de Áreas o el Centro de Comando.',
      `Ubica el área "${area.name}" (#${area.number}).`,
      'Selecciona el módulo específico que necesites operar.',
      'Pulsa el ícono (i) dentro del módulo elegido para ver su ficha detallada.',
    ],
    practicalExample: {
      id: `ex_area_${area.id}`,
      helpId: `area:${area.id}`,
      title: `Explorar y operar en ${area.name}`,
      initialSituation: `Necesitas resolver una tarea vinculada a ${area.shortName}.`,
      problemOrNeed: 'Identificar rápidamente qué módulo del área corresponde usar.',
      dataToEnter: [`Navegar hacia ${area.shortName}`],
      procedure: ['Abrir área', 'Leer resumen de cada tarjeta de módulo', 'Ingresar al módulo correspondiente'],
      expectedResult: 'Accedes a la herramienta exacta sin perder tiempo buscando en otras secciones.',
      interpretation: 'Cada área agrupa herramientas afines bajo un mismo criterio operativo.',
    },
    prerequisites: ['Haber seleccionado la institución correcta en la barra superior.'],
    bestPractices: ['Marca como Favoritos los 2 o 3 módulos de esta área que utilices con mayor frecuencia.'],
    warnings: area.superadminOnly
      ? ['Área administrativa global: los cambios impactan en la configuración general multi-sede.']
      : ['Verifica tu institución activa antes de registrar datos en cualquiera de los módulos del área.'],
    commonErrors: [
      {
        problem: `No veo todos los módulos dentro de ${area.shortName}.`,
        cause: 'La plataforma filtra automáticamente los módulos según tu rol actual y rubro institucional.',
        solution: 'Consulta con tu Administrador si necesitas acceso adicional en la matriz RBAC.',
      },
    ],
    relatedFunctions: areaModules.slice(0, 5).map((m) => ({
      targetHelpId: m.id,
      targetModuleId: m.id,
      label: m.title,
      relationship: 'Módulo integrante de esta área.',
      whenToUseTogether: m.description,
    })),
    expectedResult: `Visión clara de los ${areaModules.length} módulos disponibles en ${area.name}.`,
    verificationSteps: ['Confirma que el módulo abierto corresponde al objetivo buscado.'],
    faqs: [
      {
        id: `faq_area_${area.id}_1`,
        helpId: `area:${area.id}`,
        question: `¿Cuántos módulos tiene ${area.shortName}?`,
        answer: `Actualmente agrupa ${areaModules.length} módulos especializados.`,
        category: 'Áreas',
      },
    ],
    additionalTips: ['Usa el buscador superior si recuerdas directamente el nombre del módulo.'],
    allowedRoles: area.superadminOnly ? ['Superadmin'] : roles,
    quickSummary: `${area.description} Incluye ${areaModules.length} módulos operativos.`,
    advancedNotes: `Área ID: ${area.id} · Orden: #${area.number} · Módulos: ${areaModules.map((m) => m.id).join(', ')}.`,
    keywords: [area.id, area.name.toLowerCase(), area.shortName.toLowerCase(), ...areaModules.flatMap((m) => m.keywords)],
    status: 'published',
    availableLevels: ['quick', 'complete', 'example', 'troubleshooting', 'advanced'],
    version: 1,
    sourceSignature: `${area.name}|${area.description}|${areaModules.length}`,
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    updatedByName: 'Catálogo Dinámico SportPro',
    isSystemGenerated: true,
  };
}

export function buildDynamicModuleArticle(mod: SystemModule): HelpArticleEntity {
  const area = SYSTEM_AREAS.find((a) => a.id === mod.areaId);
  const areaName = area?.name ?? 'Plataforma';
  const fns = FUNCTIONS_BY_MODULE_ID[mod.id] ?? [];
  const roles = mod.allowedRoles ?? ALL_ROLES;
  const siblingModules = SYSTEM_MODULES.filter((m) => m.areaId === mod.areaId && m.id !== mod.id).slice(0, 4);

  return {
    id: mod.id,
    kind: 'module',
    moduleId: mod.id,
    moduleName: mod.title,
    areaId: mod.areaId,
    areaName,
    screenName: mod.title,
    functionName: mod.title,
    category: area?.shortName ?? 'Módulo',
    systemLocation: `${areaName} → ${mod.title}`,
    whatIsIt: `${mod.title} es un módulo perteneciente al área ${areaName}: ${mod.description}`,
    whatIsItFor: `Permite gestionar de forma estructurada todo lo referido a ${mod.title.toLowerCase()} dentro de la institución activa, evitando planillas externas desconectadas.`,
    capabilities:
      fns.length > 0
        ? fns.slice(0, 8).map((fn) => `${fn.title}: ${fn.description}`)
        : [
            `Consultar y gestionar registros específicos de ${mod.title}.`,
            'Filtrar y organizar la información operativa del área.',
            'Mantener coherencia de datos con el resto de la institución.',
          ],
    howItWorks: {
      inputs: `Datos operativos ingresados en ${mod.title} y registros vinculados de la institución activa.`,
      validations: `Valida permisos de acceso (${roles.slice(0, 4).join(', ')}${roles.length > 4 ? '...' : ''}) y formatos requeridos en cada campo.`,
      processes: `Procesa las operaciones propias de ${mod.title} aplicando reglas de negocio de ${areaName}.`,
      outputs: 'Listados actualizados, indicadores operativos y estados visibles en pantalla.',
      modifications: `Actualiza los registros propios del módulo ${mod.shortTitle} dentro de la sede seleccionada.`,
      conditions: `Requiere sesión activa en la institución y permiso habilitado para tu rol.`,
      completion: 'Cada operación confirmada muestra retroalimentación visual y refleja el cambio de inmediato.',
    },
    practicalSteps: [
      `Verifica en la barra superior que estás trabajando sobre la institución correcta.`,
      `Ingresa a ${areaName} → ${mod.title} (o encuéntralo desde el buscador superior).`,
      'Revisa los indicadores o filtros iniciales en la parte superior del módulo.',
      'Utiliza los botones de acción principal para crear, filtrar o actualizar un registro.',
      'Completa los campos obligatorios respetando formatos indicados.',
      'Confirma la operación con el botón de guardado correspondiente.',
      'Verifica en el listado o tablero que el registro aparezca con los datos esperados.',
      'Consulta los módulos relacionados si necesitas continuar el flujo (por ej. Reportes o Asistencia).',
    ],
    practicalExample: {
      id: `ex_mod_${mod.id}`,
      helpId: mod.id,
      title: `Uso cotidiano de ${mod.title}`,
      initialSituation: `Un usuario habilitado en ${areaName} necesita consultar o registrar información en ${mod.title}.`,
      problemOrNeed: `Centralizar y mantener actualizada la gestión de ${mod.shortTitle} dentro del club o gimnasio.`,
      dataToEnter: ['Selección de sede activa', 'Filtros o campos propios del registro a cargar'],
      procedure: [
        `Abrir ${mod.title}`,
        'Revisar registros existentes para evitar duplicados',
        'Cargar o actualizar la información y confirmar',
      ],
      expectedResult: `La operación en ${mod.title} queda reflejada de forma ordenada y disponible para el resto del equipo autorizado.`,
      interpretation: 'El módulo mantiene sincronizada la información operativa de la sede.',
    },
    prerequisites: [
      'Sesión iniciada con un rol autorizado para este módulo.',
      'Institución activa seleccionada correctamente.',
    ],
    bestPractices: [
      'Revisa los registros existentes antes de crear nuevos para mantener datos limpios.',
      'Utiliza el botón (i) específico dentro de formularios o herramientas cuando necesites detalle puntual.',
    ],
    warnings: [
      'Comprueba siempre estar en la institución correcta antes de guardar cambios.',
      ...(fns.some((f) => f.requiresClinicalRestriction)
        ? ['Este módulo maneja información sensible de salud: respeta estrictamente la confidencialidad clínica.']
        : []),
      ...(fns.some((f) => f.requiresMinorConsent)
        ? ['Cuando involucra menores de edad, verifica consentimientos y tutorías vigentes.']
        : []),
    ],
    commonErrors: [
      {
        problem: `No puedo acceder o editar en ${mod.title}.`,
        cause: 'Tu rol actual puede tener acceso de solo lectura o restricción según la matriz RBAC.',
        solution: 'Solicita revisión de permisos al Administrador o Presidente de tu sede.',
      },
      {
        problem: 'No encuentro un registro recién cargado.',
        cause: 'Puede haber un filtro activo o estar seleccionada otra sede en la barra superior.',
        solution: 'Limpia los filtros de búsqueda y confirma la sede activa.',
      },
    ],
    relatedFunctions: [
      ...(fns.slice(0, 3).map((fn) => ({
        targetHelpId: `fn:${fn.id}`,
        targetModuleId: mod.id,
        label: fn.title,
        relationship: `Subfunción interna dentro de ${mod.title}.`,
        whenToUseTogether: fn.description,
      }))),
      ...siblingModules.map((sib) => ({
        targetHelpId: sib.id,
        targetModuleId: sib.id,
        label: sib.title,
        relationship: `Módulo complementario de ${areaName}.`,
        whenToUseTogether: sib.description,
      })),
    ],
    expectedResult: `Operación completada en ${mod.title} con actualización inmediata en pantalla.`,
    verificationSteps: [
      'Confirma el mensaje de éxito o actualización en la lista.',
      'Verifica que no quedaron alertas de validación pendientes.',
    ],
    faqs: [
      {
        id: `faq_${mod.id}_1`,
        helpId: mod.id,
        question: `¿Qué roles pueden acceder a ${mod.title}?`,
        answer: `Roles autorizados por defecto: ${roles.join(', ')}.`,
        category: area?.shortName,
      },
      {
        id: `faq_${mod.id}_2`,
        helpId: mod.id,
        question: `¿Dónde encuentro las funciones específicas dentro de ${mod.title}?`,
        answer:
          fns.length > 0
            ? `Este módulo incluye ${fns.length} funciones internas catalogadas (por ejemplo: ${fns
                .slice(0, 3)
                .map((f) => f.title)
                .join(', ')}).`
            : `Puedes navegar directamente las pestañas y acciones visibles en la pantalla de ${mod.title}.`,
        category: area?.shortName,
      },
    ],
    additionalTips: [
      mod.studioCapable
        ? 'Este módulo soporta Modo Estudio para trabajar a pantalla ampliada sin distracciones.'
        : 'Puedes agregar este módulo a Favoritos para abrirlo en un clic desde Inicio.',
    ],
    allowedRoles: roles,
    isMandatoryWarning: fns.some((f) => f.requiresClinicalRestriction || f.requiresLeadershipApproval),
    quickSummary: `${mod.description} Ubicado en ${areaName}.`,
    advancedNotes: `Module ID: ${mod.id} · Área: ${mod.areaId} · Funciones catalogadas: ${fns.length} · Roles base: ${roles.join(', ')}.`,
    keywords: [mod.id, mod.title.toLowerCase(), mod.shortTitle.toLowerCase(), areaName.toLowerCase(), ...mod.keywords],
    status: 'published',
    availableLevels: ['quick', 'complete', 'example', 'troubleshooting', 'advanced'],
    version: 1,
    sourceSignature: `${mod.title}|${mod.description}`,
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    updatedByName: 'Catálogo Dinámico SportPro',
    isSystemGenerated: true,
  };
}

export function buildDynamicFunctionArticle(fn: NormalizedModuleFunction): HelpArticleEntity {
  const hostMod = SYSTEM_MODULES.find((m) => m.id === fn.hostModuleId);
  const area = hostMod ? SYSTEM_AREAS.find((a) => a.id === hostMod.areaId) : undefined;
  const moduleName = hostMod?.title ?? fn.hostModuleId;
  const areaName = area?.name ?? fn.stageLabel;

  return {
    id: `fn:${fn.id}`,
    kind: 'function',
    moduleId: fn.hostModuleId,
    moduleName,
    areaId: area?.id ?? 'area_inicio',
    areaName,
    screenName: `${moduleName}${fn.hostSubSection ? ` → ${fn.hostSubSection}` : ''}`,
    functionName: fn.title,
    subfunctionName: fn.categoryTitle,
    category: fn.categoryTitle,
    systemLocation: `${areaName} → ${moduleName}${fn.hostSubSection ? ` → ${fn.hostSubSection}` : ''}`,
    whatIsIt: `${fn.title} es una función especializada alojada en ${moduleName}: ${fn.description}`,
    whatIsItFor: `Resuelve de forma puntual la necesidad de "${fn.categoryTitle}" dentro de ${moduleName}, manteniendo trazabilidad por rol.`,
    capabilities: [
      fn.description,
      `Clasificada en la línea operativa ${fn.stageLabel}.`,
      fn.requiresClinicalRestriction
        ? 'Protegida por restricción de privacidad clínica.'
        : fn.requiresLeadershipApproval
          ? 'Requiere validación o perfil directivo.'
          : 'Operación estándar dentro del módulo anfitrión.',
    ],
    howItWorks: {
      inputs: `Parámetros y registros propios de ${fn.categoryTitle} en ${moduleName}.`,
      validations: [
        `Roles habilitados: ${fn.allowedRoles.slice(0, 5).join(', ')}${fn.allowedRoles.length > 5 ? '...' : ''}.`,
        fn.requiresMinorConsent ? 'Exige control de autorización para menores.' : '',
        fn.requiresClinicalRestriction ? 'Aplica privacidad sanitaria estricta.' : '',
      ]
        .filter(Boolean)
        .join(' '),
      processes: `Ejecuta la lógica operativa "${fn.title}" dentro del contexto de ${moduleName}.`,
      outputs: 'Actualización inmediata en el módulo anfitrión y reportes asociados.',
      modifications: `Persiste cambios de estado o registros dentro de ${moduleName} para la sede actual.`,
      conditions: `Nivel de privacidad: ${fn.privacyTier}.`,
      completion: 'Operación completada dentro de la misma pantalla sin perder el contexto.',
    },
    practicalSteps: [
      `Ingresa al módulo anfitrión: ${areaName} → ${moduleName}.`,
      fn.hostSubSection ? `Ubica la pestaña o sección "${fn.hostSubSection}".` : `Localiza la herramienta "${fn.title}".`,
      'Completa los datos requeridos o selecciona el registro objetivo.',
      'Ejecuta la acción y verifica el resultado en la misma pantalla.',
    ],
    practicalExample: {
      id: `ex_fn_${fn.id}`,
      helpId: `fn:${fn.id}`,
      title: `Aplicar: ${fn.title}`,
      initialSituation: `Necesitas utilizar "${fn.title}" en el marco de ${moduleName}.`,
      problemOrNeed: fn.description,
      dataToEnter: ['Registros o filtros requeridos en la sección activa'],
      procedure: [`Abrir ${moduleName}`, `Ubicar ${fn.title}`, 'Completar y confirmar'],
      expectedResult: 'Acción completada con trazabilidad institucional.',
      interpretation: `La función «${fn.title}» quedó ejecutada dentro de su módulo anfitrión.`,
    },
    prerequisites: [
      `Acceso habilitado al módulo ${moduleName}.`,
      ...(fn.requiresLeadershipApproval ? ['Permisos directivos / de liderazgo aprobados.'] : []),
      ...(fn.requiresClinicalRestriction ? ['Autorización de área de salud / titularidad.'] : []),
    ],
    bestPractices: ['Asegura que los registros previos (personas, categorías o fechas) estén actualizados antes de usar esta función.'],
    warnings: [
      ...(fn.requiresClinicalRestriction ? ['Contiene información de salud protegida: no difundas datos clínicos fuera del equipo autorizado.'] : []),
      ...(fn.requiresMinorConsent ? ['Verifica que el menor cuente con consentimiento de su adulto responsable.'] : []),
      ...(fn.requiresLeadershipApproval ? ['Acción sujeta a supervisión directiva.'] : []),
      ...(!fn.requiresClinicalRestriction && !fn.requiresMinorConsent && !fn.requiresLeadershipApproval
        ? ['Verifica siempre la institución activa antes de confirmar modificaciones.']
        : []),
    ],
    commonErrors: [
      {
        problem: `No veo disponible "${fn.title}" en ${moduleName}.`,
        cause: `Requiere alguno de los roles autorizados (${fn.allowedRoles.slice(0, 4).join(', ')}...) o estar en la institución adecuada.`,
        solution: 'Revisa tus permisos con el Administrador o verifica la pestaña correcta dentro del módulo.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: fn.hostModuleId,
        targetModuleId: fn.hostModuleId,
        label: `Módulo ${moduleName}`,
        relationship: 'Módulo anfitrión donde vive y se ejecuta esta función.',
        whenToUseTogether: 'Siempre, ya que contiene el flujo completo.',
      },
    ],
    expectedResult: `${fn.title} ejecutada correctamente en ${moduleName}.`,
    verificationSteps: ['Comprueba el estado actualizado dentro de la pantalla del módulo.'],
    faqs: [
      {
        id: `faq_fn_${fn.id}_1`,
        helpId: `fn:${fn.id}`,
        question: `¿En qué módulo está "${fn.title}"?`,
        answer: `Se encuentra dentro de ${moduleName} (Área ${areaName}).`,
        category: fn.categoryTitle,
      },
    ],
    additionalTips: [`Forma parte de ${fn.stageLabel} dentro de ${moduleName}.`],
    allowedRoles: fn.allowedRoles,
    isMandatoryWarning: fn.requiresClinicalRestriction || fn.requiresMinorConsent || fn.requiresLeadershipApproval,
    quickSummary: `${fn.description} (Módulo: ${moduleName}).`,
    advancedNotes: `Módulo anfitrión: ${moduleName} · Línea operativa: ${fn.stageLabel} · Privacidad: ${fn.privacyTier}.`,
    keywords: [fn.id, fn.code.toLowerCase(), fn.title.toLowerCase(), fn.categoryTitle.toLowerCase(), fn.hostModuleId],
    status: 'published',
    availableLevels: ['quick', 'complete', 'example', 'troubleshooting', 'advanced'],
    version: 1,
    sourceSignature: `${fn.title}|${fn.description}`,
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    updatedByName: 'Catálogo Dinámico SportPro',
    isSystemGenerated: true,
  };
}

const HELP_ID_ALIASES: Record<string, string> = {
  convocatorias: 'convocatorias_citaciones',
  documentos_generador: 'documentos',
  gestiones: 'gestion_universal',
  gestiones_universales: 'gestion_universal',
  patrocinadores: 'patrocinios_sponsors',
  presupuestos: 'presupuesto_actividades',
  ultra: 'superadmin_ultra',
  ultra_control_center: 'superadmin_ultra',
};

export interface ResolveHelpParams {
  helpId?: string | null;
  activeModuleId?: string | null;
  customArticles?: Record<string, HelpArticleEntity>;
}

export function resolveHelpArticle({
  helpId,
  activeModuleId,
  customArticles = {},
}: ResolveHelpParams): HelpArticleEntity {
  const candidates = [helpId, activeModuleId, 'centro_ayuda'].filter(
    (x): x is string => Boolean(x && x.trim())
  );

  for (const rawId of candidates) {
    const id = HELP_ID_ALIASES[rawId] ?? rawId;

    // 1) Admin override published in Firestore/local CMS
    const custom = customArticles[id];
    if (custom && custom.status === 'published') {
      return custom;
    }

    // 2) Curated hand-authored ficha
    const curated = CURATED_ARTICLE_MAP[id];
    if (curated) {
      return curated;
    }

    // 3) Area ficha (`area:...`)
    if (id.startsWith('area:')) {
      const areaId = id.slice(5);
      const area = SYSTEM_AREAS.find((a) => a.id === areaId);
      if (area) return buildDynamicAreaArticle(area);
    }

    // 4) Platform function ficha (`fn:...` or direct fn.id / fn.code)
    const fnId = id.startsWith('fn:') ? id.slice(3) : id;
    const fnMatch = ALL_PLATFORM_FUNCTIONS.find((f) => f.id === fnId || f.code === fnId);
    if (fnMatch) return buildDynamicFunctionArticle(fnMatch);

    // 5) Module ficha (`mod.id`)
    const modMatch = SYSTEM_MODULES.find((m) => m.id === id);
    if (modMatch) return buildDynamicModuleArticle(modMatch);

    // 6) Subfunction dotted prefix fallback (e.g. `personas.algo_nuevo` -> `personas`)
    if (id.includes('.')) {
      const rawParent = id.split('.')[0];
      const parentId = HELP_ID_ALIASES[rawParent] ?? rawParent;
      const parentCustom = customArticles[parentId];
      if (parentCustom && parentCustom.status === 'published') return parentCustom;
      if (CURATED_ARTICLE_MAP[parentId]) return CURATED_ARTICLE_MAP[parentId];
      const parentMod = SYSTEM_MODULES.find((m) => m.id === parentId);
      if (parentMod) return buildDynamicModuleArticle(parentMod);
    }
  }

  return CURATED_ARTICLE_MAP.centro_ayuda;
}

export function getScreenHelpElements(
  moduleId: string,
  customArticles: Record<string, HelpArticleEntity> = {}
): HelpArticleEntity[] {
  const seen = new Set<string>();
  const items: HelpArticleEntity[] = [];

  const pushUnique = (art: HelpArticleEntity) => {
    if (seen.has(art.id)) return;
    seen.add(art.id);
    items.push(art);
  };

  pushUnique(resolveHelpArticle({ helpId: moduleId, activeModuleId: moduleId, customArticles }));

  Object.values(customArticles).forEach((art) => {
    if (art.status === 'published' && art.moduleId === moduleId) {
      pushUnique(art);
    }
  });

  CURATED_HELP_ARTICLES.forEach((art) => {
    if (art.moduleId === moduleId) {
      pushUnique(art);
    }
  });

  const modFns = FUNCTIONS_BY_MODULE_ID[moduleId] ?? [];
  modFns.slice(0, 6).forEach((fn) => {
    pushUnique(buildDynamicFunctionArticle(fn));
  });

  return items;
}

export function getAllCuratedAndDynamicModuleArticles(
  customArticles: Record<string, HelpArticleEntity> = {}
): HelpArticleEntity[] {
  return SYSTEM_MODULES.map((m) =>
    resolveHelpArticle({ helpId: m.id, activeModuleId: m.id, customArticles })
  );
}

export function getAllHelpFaqs(
  customArticles: Record<string, HelpArticleEntity> = {}
): HelpFaqItem[] {
  const faqs: HelpFaqItem[] = [];
  const merged = new Map<string, HelpArticleEntity>();
  CURATED_HELP_ARTICLES.forEach((a) => merged.set(a.id, a));
  Object.values(customArticles).forEach((a) => {
    if (a.status === 'published') merged.set(a.id, a);
  });
  merged.forEach((art) => {
    art.faqs.forEach((f) => faqs.push(f));
  });
  return faqs;
}

// ============================================================================
// BÚSQUEDA INTELIGENTE POR LENGUAJE NATURAL, ERRORES Y RBAC
// ============================================================================

const NATURAL_INTENT_RULES: Array<{ patterns: RegExp[]; targetIds: string[]; boostReason: string }> = [
  {
    patterns: [/crear usuario|nuevo usuario|dar de alta|agregar persona|alta socio|nuevo socio|inscribir/i],
    targetIds: ['personas.crear_persona', 'inscripcion_integral', 'aprobacion_usuarios'],
    boostReason: 'Guía de alta de personas e inscripciones',
  },
  {
    patterns: [/no puedo guardar|no deja guardar|boton guardar|error al guardar|dni duplicado|ya existe/i],
    targetIds: ['personas.boton_guardar', 'inscripcion.campo_dni', 'inscripcion.campo_tutor', 'personas.campo_dni'],
    boostReason: 'Solución a bloqueos de guardado y validaciones',
  },
  {
    patterns: [/asignar permiso|cambiar rol|rbac|no ve el modulo|sin permiso|acceso denegado/i],
    targetIds: ['personas.campo_permisos', 'superadmin_rbac', 'personas.campo_rol'],
    boostReason: 'Permisos, roles y visibilidad por perfil',
  },
  {
    patterns: [/asistencia|escanear|qr|presente|ausente|carnet|pasaporte/i],
    targetIds: ['asistencia', 'asistencia.escaner_qr', 'asistencia.planilla', 'pasaporte_socio'],
    boostReason: 'Control de asistencia y credenciales QR',
  },
  {
    patterns: [/cuota|cobrar|pago|caja|ars|dinero|egreso|ingreso|arqueo|beca/i],
    targetIds: ['finanzas', 'cuotas_planes_cobros', 'finanzas.nuevo_movimiento', 'arqueo_caja', 'becas_beneficios'],
    boostReason: 'Suite financiera en ARS$, cobranzas y arqueo',
  },
  {
    patterns: [/emergencia|sos|rcp|accidente|lesion|medico|apto/i],
    targetIds: ['emergencias', 'ficha_medica', 'kinesiologia_rtp', 'inscripcion.campo_apto'],
    boostReason: 'Protocolo de emergencias y salud deportiva',
  },
  {
    patterns: [/ocultar.*ayuda|activar.*ayuda|boton.*i|preferencias|tutorial|configurar ayuda/i],
    targetIds: ['config.preferencias_ayuda', 'centro_ayuda', 'chrome.user_tools'],
    boostReason: 'Configuración personal del Centro de Información y Ayuda',
  },
  {
    patterns: [/cargar.*carga|acwr|rpe|rutina|1rm|pizarra|video/i],
    targetIds: ['pizarra_cargas_rpe', 'entrenamientos', 'generador_rutinas', 'tactica', 'videolab'],
    boostReason: 'Entrenamiento, cargas sRPE/ACWR y herramientas técnicas',
  },
];

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export interface HelpSearchResultItem {
  article: HelpArticleEntity;
  score: number;
  matchReason: string;
  accessible: boolean;
}

export interface HelpSearchOptions {
  query: string;
  effectiveRole: SportProRole;
  isModuleAllowed: (moduleId: string, role: SportProRole) => boolean;
  customArticles?: Record<string, HelpArticleEntity>;
  includeDynamicFunctions?: boolean;
  limit?: number;
}

export function searchHelpCenter({
  query,
  effectiveRole,
  isModuleAllowed,
  customArticles = {},
  includeDynamicFunctions = true,
  limit = 24,
}: HelpSearchOptions): HelpSearchResultItem[] {
  const normQuery = normalizeText(query);
  if (!normQuery) return [];

  const tokens = normQuery.split(/\s+/).filter((t) => t.length >= 2);
  const intentBoostMap = new Map<string, { score: number; reason: string }>();

  NATURAL_INTENT_RULES.forEach((rule) => {
    if (rule.patterns.some((rx) => rx.test(normQuery))) {
      rule.targetIds.forEach((id, idx) => {
        intentBoostMap.set(id, {
          score: 85 - idx * 8,
          reason: rule.boostReason,
        });
      });
    }
  });

  const pool = new Map<string, HelpArticleEntity>();
  CURATED_HELP_ARTICLES.forEach((a) => pool.set(a.id, a));
  Object.values(customArticles).forEach((a) => {
    if (a.status === 'published') pool.set(a.id, a);
  });
  SYSTEM_MODULES.forEach((m) => {
    if (!pool.has(m.id)) {
      pool.set(m.id, buildDynamicModuleArticle(m));
    }
  });
  SYSTEM_AREAS.forEach((a) => {
    const key = `area:${a.id}`;
    if (!pool.has(key)) {
      pool.set(key, buildDynamicAreaArticle(a));
    }
  });

  if (includeDynamicFunctions) {
    ALL_PLATFORM_FUNCTIONS.forEach((fn) => {
      const fnText = normalizeText(`${fn.code} ${fn.title} ${fn.description} ${fn.categoryTitle} ${fn.hostModuleId}`);
      if (tokens.some((t) => fnText.includes(t))) {
        const key = `fn:${fn.id}`;
        if (!pool.has(key)) {
          pool.set(key, buildDynamicFunctionArticle(fn));
        }
      }
    });
  }

  const results: HelpSearchResultItem[] = [];

  pool.forEach((art) => {
    let score = 0;
    let reason = '';

    const intentBoost = intentBoostMap.get(art.id);
    if (intentBoost) {
      score += intentBoost.score;
      reason = intentBoost.reason;
    }

    const titleNorm = normalizeText(`${art.functionName} ${art.subfunctionName || ''} ${art.moduleName}`);
    const quickNorm = normalizeText(`${art.whatIsIt} ${art.whatIsItFor} ${art.quickSummary}`);
    const errorNorm = normalizeText(
      art.commonErrors.map((e) => `${e.problem} ${e.cause} ${e.solution}`).join(' ')
    );
    const faqNorm = normalizeText(art.faqs.map((f) => `${f.question} ${f.answer}`).join(' '));
    const kwNorm = normalizeText(art.keywords.join(' '));

    if (titleNorm.includes(normQuery)) {
      score += 70;
      reason = reason || 'Coincidencia directa en título o función';
    }
    if (kwNorm.includes(normQuery)) {
      score += 45;
      reason = reason || 'Coincidencia por palabra clave';
    }

    let tokenHits = 0;
    tokens.forEach((t) => {
      if (titleNorm.includes(t)) {
        score += 24;
        tokenHits++;
      } else if (kwNorm.includes(t)) {
        score += 18;
        tokenHits++;
      } else if (errorNorm.includes(t)) {
        score += 16;
        reason = reason || 'Coincidencia en errores frecuentes y soluciones';
        tokenHits++;
      } else if (faqNorm.includes(t)) {
        score += 14;
        reason = reason || 'Coincidencia en preguntas frecuentes';
        tokenHits++;
      } else if (quickNorm.includes(t)) {
        score += 10;
        tokenHits++;
      }
    });

    if (tokens.length > 1 && tokenHits === tokens.length) {
      score += 22;
    }

    if (score >= 16) {
      const moduleAllowed =
        art.moduleId === 'centro_ayuda' ? true : isModuleAllowed(art.moduleId, effectiveRole);
      const roleAllowed = art.allowedRoles.includes(effectiveRole);
      const accessible = moduleAllowed && (roleAllowed || art.isSystemGenerated !== true ? moduleAllowed : false);

      results.push({
        article: art,
        score: accessible ? score : Math.max(10, score - 25),
        matchReason: reason || 'Coincidencia en ficha de ayuda',
        accessible,
      });
    }
  });

  results.sort((a, b) => {
    if (a.accessible !== b.accessible) return a.accessible ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return a.article.functionName.localeCompare(b.article.functionName, 'es');
  });

  return results.slice(0, limit);
}

// ============================================================================
// AUDITORÍA DE COBERTURA Y DETECCIÓN DE MÓDULOS SIN DOCUMENTAR / DESACTUALIZADOS
// ============================================================================

export function computeHelpCoverageReport(
  customArticles: Record<string, HelpArticleEntity> = {}
): HelpCoverageAuditItem[] {
  const items: HelpCoverageAuditItem[] = [];

  SYSTEM_MODULES.forEach((mod) => {
    const area = SYSTEM_AREAS.find((a) => a.id === mod.areaId);
    const areaName = area?.name ?? mod.areaId;
    const currentSignature = `${mod.title}|${mod.description}`;
    const custom = customArticles[mod.id];
    const curated = CURATED_ARTICLE_MAP[mod.id];

    if (custom) {
      if (custom.status === 'draft') {
        items.push({
          helpId: mod.id,
          label: mod.title,
          moduleId: mod.id,
          areaName,
          coverageStatus: 'draft',
          lastUpdatedISO: custom.updatedAtISO,
          reason: 'Ficha guardada en borrador sin publicar.',
        });
        return;
      }
      if (
        custom.status === 'pending_review' ||
        (custom.sourceSignature && custom.sourceSignature !== currentSignature)
      ) {
        items.push({
          helpId: mod.id,
          label: mod.title,
          moduleId: mod.id,
          areaName,
          coverageStatus: 'pending_review',
          lastUpdatedISO: custom.updatedAtISO,
          reason: 'El módulo cambió su descripción o título respecto de la ficha archivada.',
        });
        return;
      }
      items.push({
        helpId: mod.id,
        label: mod.title,
        moduleId: mod.id,
        areaName,
        coverageStatus: 'curated',
        lastUpdatedISO: custom.updatedAtISO,
      });
      return;
    }

    if (curated) {
      const outdated = curated.sourceSignature && curated.sourceSignature !== currentSignature;
      items.push({
        helpId: mod.id,
        label: mod.title,
        moduleId: mod.id,
        areaName,
        coverageStatus: outdated ? 'pending_review' : 'curated',
        lastUpdatedISO: curated.updatedAtISO,
        reason: outdated ? 'Cambio detectado en definición de módulo.' : undefined,
      });
      return;
    }

    // Módulos cubiertos por el motor dinámico sincronizado
    items.push({
      helpId: mod.id,
      label: mod.title,
      moduleId: mod.id,
      areaName,
      coverageStatus: mod.description.trim().length < 15 ? 'undocumented' : 'dynamic_synced',
      lastUpdatedISO: '2026-12-15T00:00:00.000Z',
      reason:
        mod.description.trim().length < 15
          ? 'Descripción fuente insuficiente.'
          : 'Documentación generada desde catálogo real; pendiente opcional de curación manual.',
    });
  });

  return items;
}
