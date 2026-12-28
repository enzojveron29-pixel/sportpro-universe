import { SYSTEM_AREAS, SYSTEM_MODULES } from '../data/catalog';
import {
  ALL_PLATFORM_FUNCTIONS,
  FUNCTIONS_BY_MODULE_ID,
  type NormalizedModuleFunction,
} from './platformCatalogExplorer';
import type { SystemArea, SystemModule } from '../types/sportpro';

export interface PrincipalAreaDef {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  subareaIds: string[];
  superadminOnly?: boolean;
}

export interface SecondaryShortcutLink {
  targetModuleId: string;
  label: string;
  relationship: string;
}

export interface ModuleClassificationMeta {
  moduleId: string;
  domainGroup: string;
  purpose: string;
  reorganizedFromAreaId?: string;
  secondaryLinks: SecondaryShortcutLink[];
  overlapNote?: string;
}

export interface HierarchyBreadcrumbResolution {
  principalArea: PrincipalAreaDef;
  subarea: SystemArea;
  module: SystemModule;
  activeFunction?: NormalizedModuleFunction;
  moduleFunctions: NormalizedModuleFunction[];
  classification: ModuleClassificationMeta;
  secondaryModules: Array<{
    module: SystemModule;
    principalArea: PrincipalAreaDef;
    label: string;
    relationship: string;
  }>;
  siblingModules: SystemModule[];
}

export const PRINCIPAL_AREAS: PrincipalAreaDef[] = [
  {
    id: 'pa_inicio',
    order: 1,
    title: 'Inicio y Portal Personal',
    shortTitle: 'Inicio & Portal',
    description:
      'Panel principal del día, pulso en vivo, alertas y espacios de autogestión personal para deportistas, socios, alumnos y familias.',
    accentColor: '#C83246',
    subareaIds: [
      'area_inicio',
      'area_mi_progreso_fuerza_marca',
      'area_mi_membresia_cuotas_pases',
      'area_mis_reservas_agenda_personal',
      'area_estudiante_estudio_examenes',
      'area_mi_salud_descanso_chequeos',
      'area_mi_nutricion_agua_viandas',
      'area_mi_rutina_casa_viaje',
      'area_comunidad_desafios_amigos',
      'area_beneficios_descuentos_comercios',
      'area_mi_equipamiento_calzado_raqueta',
      'area_primeros_pasos_induccion_socio',
      'area_autoservicio_tramites_sugerencias',
      'area_mis_partidos_highlights_carnet',
      'area_educacion_financiera_becas_alumno',
      'area_seguridad_personal_retiro_seguro',
      'area_accesibilidad_idiomas_lectura',
    ],
  },
  {
    id: 'pa_operacion',
    order: 2,
    title: 'Operación Diaria, Agenda y Logística',
    shortTitle: 'Operación',
    description:
      'Asistencia, calendario institucional, turnos, catálogo 340+ gestiones, emergencias SOS, mesa de ayuda, viajes y logística diaria.',
    accentColor: '#E11D48',
    subareaIds: [
      'area_operacion',
      'area_logistica_viajes',
      'area_colonias_aire_libre',
      'area_comedores_gastronomia',
      'area_grandes_eventos_voluntariado',
    ],
  },
  {
    id: 'pa_personas',
    order: 3,
    title: 'Personas, Familias y Formación',
    shortTitle: 'Personas & Academia',
    description:
      'Padrón anti-duplicados, inscripciones, pasaporte QR, familias, RRHH, scouting, contratos, escuelas formativas y capacitación docente.',
    accentColor: '#3B7DDD',
    subareaIds: [
      'area_personas',
      'area_academia',
      'area_pedagogia_profesores',
      'area_psicopedagogia_coaching_mental',
      'area_relaciones_familia_comisiones',
      'area_empleabilidad_pasantias_egresados',
      'area_ludoteca_guarderia_infantil',
    ],
  },
  {
    id: 'pa_entrenamiento',
    order: 4,
    title: 'Entrenamiento, Pizarra Táctica y VideoLab',
    shortTitle: 'Entreno & Táctica',
    description:
      'Periodización, sesiones, biblioteca de ejercicios, Pizarra 2D/3D, estrategia ABP, VideoLab, Gemelo Digital, cuerpo técnico e IoT.',
    accentColor: '#F59E0B',
    subareaIds: [
      'area_entrenamiento',
      'area_cuerpo_tecnico_dt',
      'area_taller_tecnico_dt',
      'area_arqueros_especialistas',
      'area_esports_innovacion',
    ],
  },
  {
    id: 'pa_competicion',
    order: 5,
    title: 'Competición, Torneos y Disciplinas',
    shortTitle: 'Competición',
    description:
      'Partidos, convocatorias, planillero en vivo, fixture PRO, arbitraje, tribunal de disciplina, federaciones y 31 áreas por disciplina deportiva.',
    accentColor: '#F97316',
    subareaIds: [
      'area_competicion',
      'area_arbitraje_mesas_reglamentos',
      'area_federaciones_ligas',
      'area_acuaticos',
      'area_combate_marciales',
      'area_arte_cultura',
      'area_raqueta_canchas',
      'area_deporte_adaptado',
      'area_running_ciclismo_triatlon',
      'area_nautica_remo_vela',
      'area_golf_hipica_precision',
      'area_deportes_motor_karting',
      'area_escalada_montana_boulder',
      'area_patinaje_hockey_ruedas',
      'area_gimnasia_acrobatica_trampolin',
      'area_crossfit_halterofilia_strongman',
      'area_esgrima_tiro_olimpico',
      'area_voleibol_beach_voley',
      'area_rugby_scrum_contacto',
      'area_hockey_cesped_sintetico',
      'area_basquet_formacion_shooting',
      'area_boxeo_olimpico_ring',
      'area_tenis_mesa_badminton_pickleball',
      'area_handball_futsal_tactico',
      'area_beisbol_softbol_diamante',
      'area_atletismo_pista_campo',
      'area_surf_ola_viento',
      'area_nieve_esqui_snowboard',
      'area_ajedrez_mentes_elo',
      'area_skate_bmx_urbano',
      'area_fronton_paleta_squash',
      'area_hielo_hockey_curling',
      'area_cricket_lacrosse_alternativos',
      'area_orientacion_aventura_gps',
      'area_calistenia_parkour_ocr',
      'area_buceo_actividades_subacuaticas',
    ],
  },
  {
    id: 'pa_salud',
    order: 6,
    title: 'Rendimiento, Evaluaciones y Salud',
    shortTitle: 'Salud & Evaluaciones',
    description:
      'Evaluaciones físicas, Progreso 360°, laboratorio de biomecánica/VO2/ISAK/CMJ, ficha médico-deportiva, kinesiología RTP, nutrición y wellness.',
    accentColor: '#10B981',
    subareaIds: [
      'area_salud',
      'area_bienestar_spa',
      'area_odontologia_podologia_preventiva',
      'area_fuerza_isocinetica_cmj',
      'area_car_altura_hipoxia',
      'area_medicina_laboratorio_dopaje',
      'area_ciencias_sueno_recuperacion',
    ],
  },
  {
    id: 'pa_instalaciones',
    order: 7,
    title: 'Instalaciones, Gimnasio y Equipamiento',
    shortTitle: 'Instalaciones',
    description:
      'Sedes, canchas, gimnasio, Smart Gym QR, lockers, molinetes, mantenimiento, ropero, bolsa de equipamiento, utilería textil y estadio.',
    accentColor: '#06B6D4',
    subareaIds: [
      'area_instalaciones',
      'area_boutique_fitness',
      'area_turismo_residencias',
      'area_infraestructura_seguridad',
      'area_turf_cesped_agronomia',
      'area_kiosco_indumentaria_merch_pro',
      'area_estadio_ticketing_tribunas',
      'area_energia_hidrica_solar',
      'area_sostenibilidad_huella_economia',
      'area_arquitectura_proyectos_expansion',
      'area_estacionamiento_movilidad',
      'area_gimnasio_hub',
    ],
  },
  {
    id: 'pa_finanzas',
    order: 8,
    title: 'Administración, Finanzas y Legal',
    shortTitle: 'Finanzas & Legal',
    description:
      'Suite ARS$, cuotas y morosidad, caja diaria, bufet POS, presupuestos, compras, sponsors, tienda oficial, becas, legales y privacidad.',
    accentColor: '#22C55E',
    subareaIds: [
      'area_finanzas',
      'area_gestion_publica',
      'area_legales_sostenibilidad',
      'area_becas_patronato_social',
      'area_compras_licitaciones_patrimonio',
      'area_privacidad_gdpr_compliance',
      'area_licencias_activaciones_marcas',
      'area_contabilidad_balances',
      'area_tesoreria_bancos_inversiones',
      'area_impuestos_facturacion_fiscal',
      'area_costos_rentabilidad_control',
      'area_nomina_sueldos_honorarios',
      'area_auditoria_financiera_obras',
      'area_gobierno_riesgos_continuidad',
      'area_elecciones_padron_societario',
    ],
  },
  {
    id: 'pa_comunidad',
    order: 9,
    title: 'Comunidad, Comunicación y Eventos',
    shortTitle: 'Comunidad',
    description:
      'Chat institucional, noticias, muro social, tablón, email, prensa, streaming/marcador TV, encuestas, marketing de socios, rewards y ceremonial.',
    accentColor: '#EC4899',
    subareaIds: [
      'area_comunidad',
      'area_marketing_socios',
      'area_audiovisual_broadcast_club',
      'area_eventos_concesiones_ferias',
      'area_patrimonio_museo_socios_vitalicios',
      'area_protocolo_ceremonial_diplomacia',
      'area_relaciones_institucionales_alianzas',
      'area_fidelizacion_socios_crm',
      'area_radio_podcast_editorial',
    ],
  },
  {
    id: 'pa_analitica',
    order: 10,
    title: 'Analítica, Estrategia e Inteligencia',
    shortTitle: 'Analítica & IA',
    description:
      'Estadísticas deportivas, analítica avanzada, comparativa histórica, reportes ejecutivos, estrategia FODA/BSC/IA, retención, ISO y simulación.',
    accentColor: '#8B5CF6',
    subareaIds: [
      'area_analitica',
      'area_datos_abiertos_calidad_iso',
      'area_ia_predictiva_rendimiento',
      'area_estrategia_simulacion_temporada',
    ],
  },
  {
    id: 'pa_herramientas',
    order: 11,
    title: 'Herramientas, Integraciones y Sistema',
    shortTitle: 'Sistema & Tools',
    description:
      'Hub QR, automatizaciones, Google Drive OAuth, documentos oficiales, Android Hub, Centro de Ayuda, Diseñador Universo, ajustes y auditoría.',
    accentColor: '#64748B',
    subareaIds: ['area_herramientas', 'area_sistema', 'area_innovacion_tecnologia_iot'],
  },
  {
    id: 'pa_superadmin',
    order: 12,
    title: 'Consola Superadmin Multi-Sede',
    shortTitle: 'Superadmin',
    description:
      'Gobernanza global de la plataforma: alta de instituciones, RBAC maestro, planes ARS$, auditoría global y Ultra Live App Editor 3.0.',
    accentColor: '#EF4444',
    subareaIds: ['area_superadmin'],
    superadminOnly: true,
  },
];

export const PRINCIPAL_AREA_BY_ID: Record<string, PrincipalAreaDef> = Object.fromEntries(
  PRINCIPAL_AREAS.map((pa) => [pa.id, pa])
);

const AREA_ID_TO_PRINCIPAL_ID: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const pa of PRINCIPAL_AREAS) {
    for (const subId of pa.subareaIds) {
      map[subId] = pa.id;
    }
  }
  return map;
})();

const AREA_BY_ID = new Map<string, SystemArea>(SYSTEM_AREAS.map((a) => [a.id, a]));
const MODULE_BY_ID = new Map<string, SystemModule>(SYSTEM_MODULES.map((m) => [m.id, m]));

export function getPrincipalAreaForAreaId(areaId: string): PrincipalAreaDef {
  const paId = AREA_ID_TO_PRINCIPAL_ID[areaId] || 'pa_herramientas';
  return PRINCIPAL_AREA_BY_ID[paId] ?? PRINCIPAL_AREAS[0];
}

export function getPrincipalAreaForModule(moduleId: string): PrincipalAreaDef {
  const mod = MODULE_BY_ID.get(moduleId);
  if (!mod) return PRINCIPAL_AREA_BY_ID.pa_inicio;
  return getPrincipalAreaForAreaId(mod.areaId);
}

export function getSubareasForPrincipalArea(principalAreaId: string): SystemArea[] {
  const pa = PRINCIPAL_AREA_BY_ID[principalAreaId];
  if (!pa) return [];
  return pa.subareaIds
    .map((id) => AREA_BY_ID.get(id))
    .filter((a): a is SystemArea => Boolean(a));
}

export function getModulesForPrincipalArea(principalAreaId: string): SystemModule[] {
  const pa = PRINCIPAL_AREA_BY_ID[principalAreaId];
  if (!pa) return [];
  const subSet = new Set(pa.subareaIds);
  return SYSTEM_MODULES.filter((m) => subSet.has(m.areaId));
}

/**
 * Clasificación inteligente por módulo:
 * Define una única ubicación canónica, su finalidad real, subgrupo temático (domainGroup)
 * y accesos secundarios transversales sin duplicar lógica ni datos.
 */
export const MODULE_CLASSIFICATION_OVERRIDES: Record<
  string,
  Omit<ModuleClassificationMeta, 'moduleId'>
> = {
  // Módulos reubicados durante la auditoría estructural
  abp_balon_parado: {
    domainGroup: 'Pizarra Táctica & Estrategia de Juego',
    purpose: 'Diseño táctico de jugadas a balón parado, córners, tiros libres y simulaciones de campo.',
    reorganizedFromAreaId: 'area_competicion',
    secondaryLinks: [
      { targetModuleId: 'tactica', label: 'Pizarra Táctica PRO', relationship: 'Herramienta base de diseño 2D/3D' },
      { targetModuleId: 'partidos', label: 'Partidos', relationship: 'Aplicación directa en plan de partido' },
      { targetModuleId: 'scouting_rivales', label: 'Scouting de Rivales', relationship: 'Ajuste según debilidades del rival' },
    ],
  },
  fan_engagement: {
    domainGroup: 'Marketing, Socios & Fidelización',
    purpose: 'Relación con socios e hinchas, activaciones comerciales, beneficios, votaciones y experiencia VIP.',
    reorganizedFromAreaId: 'area_personas',
    secondaryLinks: [
      { targetModuleId: 'rewards', label: 'SportPro Rewards', relationship: 'Canje de puntos y logros de socios' },
      { targetModuleId: 'marketing_campanas_captacion', label: 'Campañas de Captación', relationship: 'Embudo de nuevos socios' },
      { targetModuleId: 'contenidos', label: 'Muro Social', relationship: 'Difusión en el feed del club' },
    ],
  },
  rewards: {
    domainGroup: 'Marketing, Socios & Fidelización',
    purpose: 'Sistema de puntos, logros, rachas de asistencia y canje de recompensas institucionales.',
    reorganizedFromAreaId: 'area_inicio',
    secondaryLinks: [
      { targetModuleId: 'portal_deportista', label: 'Mi Portal Deportivo', relationship: 'Visualización personal de puntos' },
      { targetModuleId: 'mem_cupones_comercios_adheridos', label: 'Cupones y Descuentos', relationship: 'Canje en comercios adheridos' },
      { targetModuleId: 'fan_engagement', label: 'Fan Engagement', relationship: 'Activaciones para socios e hinchas' },
      { targetModuleId: 'crm_club_beneficios_niveles', label: 'Lealtad VIP & Niveles', relationship: 'Vinculado: categorías VIP y recompensas por antigüedad' },
      { targetModuleId: 'rel_convenios_empresas_salud', label: 'Convenios Corporativos', relationship: 'Vinculado: beneficios y acuerdos con aliados' },
    ],
    overlapNote: 'Vinculado con Programa de Lealtad VIP (CRM) y Convenios Corporativos para unificar puntos, niveles y beneficios.',
  },
  giras_logistica: {
    domainGroup: 'Logística, Traslados y Delegaciones',
    purpose: 'Planificación operativa de viajes, traslados, alojamientos, listas de delegación y cronogramas.',
    reorganizedFromAreaId: 'area_competicion',
    secondaryLinks: [
      { targetModuleId: 'logistica_flota_traslados', label: 'Flota & Hojas de Ruta', relationship: 'Asignación de unidades y choferes' },
      { targetModuleId: 'logistica_hospedajes_utileria', label: 'Hospedajes & Utilería', relationship: 'Distribución de habitaciones y carga' },
      { targetModuleId: 'partidos', label: 'Partidos', relationship: 'Eventos competitivos fuera de sede' },
      { targetModuleId: 'autorizaciones_viajes', label: 'Autorizaciones de Menores', relationship: 'Permisos digitales obligatorios antes de viajar' },
    ],
  },
  gestion_universal: {
    domainGroup: 'Centro Operativo & Trámites Diarios',
    purpose: 'Catálogo maestro de 340+ gestiones operativas transversales con SLA y derivación automática.',
    reorganizedFromAreaId: 'area_inicio',
    secondaryLinks: [
      { targetModuleId: 'mesa_ayuda', label: 'Mesa de Ayuda y Tickets', relationship: 'Seguimiento de solicitudes derivadas' },
      { targetModuleId: 'checklists_operativos', label: 'Checklists Operativos', relationship: 'Control diario por turno de sede' },
      { targetModuleId: 'auditoria', label: 'Auditoría', relationship: 'Trazabilidad de gestiones ejecutadas' },
    ],
  },
  centro_ayuda: {
    domainGroup: 'Documentación, Soporte y Preferencias',
    purpose: 'Manual interactivo A–O, tutoriales guiados, glosario, búsqueda inteligente y preferencias de asistencia.',
    reorganizedFromAreaId: 'area_inicio',
    secondaryLinks: [
      { targetModuleId: 'mesa_ayuda', label: 'Mesa de Ayuda y Tickets', relationship: 'Escalamiento de soporte humano' },
      { targetModuleId: 'superadmin_manual', label: 'Manual Técnico (Superadmin)', relationship: 'Documentación avanzada y fórmulas' },
    ],
  },
  musica: {
    domainGroup: 'Ambientación & Pantallas de Sala',
    purpose: 'Reproductor integrado de playlists por BPM y Modo Pantalla TV para salas de gimnasio y entrenamiento.',
    reorganizedFromAreaId: 'area_inicio',
    secondaryLinks: [
      { targetModuleId: 'gimnasio', label: 'Gimnasio', relationship: 'Ambientación diaria de sala de musculación' },
      { targetModuleId: 'smart_gym', label: 'Smart Gym Interactivo', relationship: 'Proyección sincronizada en pantallas' },
      { targetModuleId: 'generador_rutinas', label: 'Rutinas & WODs', relationship: 'Sincronización con bloques HIIT y WOD' },
    ],
  },
  streaming_vivo: {
    domainGroup: 'Broadcast, Streaming & Marcador TV',
    purpose: 'Transmisión audiovisual, consola de marcador en vivo, reloj de partido y ticker de incidencias.',
    reorganizedFromAreaId: 'area_comunidad',
    secondaryLinks: [
      { targetModuleId: 'med_streaming_camaras_tacticas', label: 'Producción & Cámaras Vivo', relationship: 'Gestión de señales de cámara y archivo' },
      { targetModuleId: 'planillero_vivo_actas', label: 'Planillero en Vivo', relationship: 'Sincronización directa de marcador oficial' },
      { targetModuleId: 'partidos', label: 'Partidos', relationship: 'Programación de encuentros transmitidos' },
    ],
  },
  cursos: {
    domainGroup: 'Academia, Formación y Certificaciones',
    purpose: 'Aulas virtuales, cursadas formativas, evaluaciones teóricas y emisión de certificados.',
    reorganizedFromAreaId: 'area_comunidad',
    secondaryLinks: [
      { targetModuleId: 'academia_escuelas_formativas', label: 'Escuelas Formativas', relationship: 'Grupos de formación por edad y nivel' },
      { targetModuleId: 'academia_certificaciones_docentes', label: 'Certificaciones & Trayectos', relationship: 'Titulaciones de entrenadores y oficiales' },
      { targetModuleId: 'est_horario_cursada_apuntes_aula', label: 'Portal Estudiante', relationship: 'Acceso del cursante a materiales' },
    ],
  },
  documentos: {
    domainGroup: 'Documentación Legal & Emisión Oficial',
    purpose: 'Generación, firma digital y archivo de certificados, deslindes, autorizaciones y notas oficiales.',
    reorganizedFromAreaId: 'area_comunidad',
    secondaryLinks: [
      { targetModuleId: 'gestion_administrativa', label: 'Expedientes y Trámites', relationship: 'Archivo administrativo oficial' },
      { targetModuleId: 'autorizaciones_viajes', label: 'Autorizaciones de Menores', relationship: 'Consentimientos familiares firmados' },
      { targetModuleId: 'mi_google_drive', label: 'Mi Google Drive', relationship: 'Respaldo y vinculación en la nube' },
    ],
  },
  bolsa_equipamiento: {
    domainGroup: 'Equipamiento, Indumentaria & Utilería',
    purpose: 'Circulación interna segura, inventario comunitario, trueque y renovación de indumentaria y calzado.',
    reorganizedFromAreaId: 'area_comunidad',
    secondaryLinks: [
      { targetModuleId: 'equipaciones_kit', label: 'Ropero y Equipaciones', relationship: 'Control institucional de entregas oficiales' },
      { targetModuleId: 'mem_control_km_zapatillas_botines', label: 'Mi Equipamiento', relationship: 'Seguimiento personal de vida útil' },
      { targetModuleId: 'tienda_oficial', label: 'Tienda Oficial', relationship: 'Adquisición de indumentaria nueva' },
    ],
  },

  // Vínculos contextuales clave en módulos ya bien ubicados (para navegación cruzada inteligente)
  entrenamientos: {
    domainGroup: 'Planificación y Ejecución de Sesiones',
    purpose: 'Diseño, asignación y control diario de sesiones de campo o sala.',
    secondaryLinks: [
      { targetModuleId: 'planificaciones', label: 'Periodización', relationship: 'Macrociclos y microciclos que originan cada sesión' },
      { targetModuleId: 'ejercicios', label: 'Biblioteca de Ejercicios', relationship: 'Catálogo de tareas reutilizables' },
      { targetModuleId: 'pizarra_cargas_rpe', label: 'Carga Interna (sRPE)', relationship: 'Control post-sesión de carga Foster' },
      { targetModuleId: 'asistencia', label: 'Asistencia', relationship: 'Control de presentes en la sesión' },
    ],
  },
  tactica: {
    domainGroup: 'Pizarra Táctica & Estrategia de Juego',
    purpose: 'Pizarra interactiva 2D/3D en Modo Estudio para sistemas de juego, formaciones y jugadas animadas.',
    secondaryLinks: [
      { targetModuleId: 'abp_balon_parado', label: 'Estrategia ABP', relationship: 'Archivo dedicado de balón parado' },
      { targetModuleId: 'videolab', label: 'VideoLab', relationship: 'Validación audiovisual de patrones tácticos' },
      { targetModuleId: 'dt_charlas_vestuario_objetivos', label: 'Plan de Partido DT', relationship: 'Bajado a charla técnica y convocatoria' },
    ],
  },
  videolab: {
    domainGroup: 'VideoLab & Análisis Audiovisual',
    purpose: 'Análisis cuadro a cuadro, creación de clips, etiquetado técnico-táctico y devoluciones a jugadores.',
    secondaryLinks: [
      { targetModuleId: 'banco_videos_analisis', label: 'Clips & Correcciones', relationship: 'Repositorio curado de clips por deportista' },
      { targetModuleId: 'tactica', label: 'Pizarra Táctica PRO', relationship: 'Modelado de correcciones sobre pizarra' },
      { targetModuleId: 'med_streaming_camaras_tacticas', label: 'Broadcast & Cámaras', relationship: 'Ingesta de filmación de partidos' },
    ],
  },
  partidos: {
    domainGroup: 'Gestión de Partidos y Competencias',
    purpose: 'Programación, convocatorias, actas de partido, incidencias y resultados oficiales.',
    secondaryLinks: [
      { targetModuleId: 'convocatorias_citaciones', label: 'Convocatorias & Dorsales', relationship: 'Armado de nómina y citación' },
      { targetModuleId: 'planillero_vivo_actas', label: 'Planillero en Vivo', relationship: 'Registro minuto a minuto del encuentro' },
      { targetModuleId: 'abp_balon_parado', label: 'Estrategia ABP', relationship: 'Jugadas preparadas del partido' },
      { targetModuleId: 'giras_logistica', label: 'Giras y Logística', relationship: 'Traslado y cronograma de delegación visitante' },
    ],
  },
  ficha_medica: {
    domainGroup: 'Salud Clínica, Aptos y Rehabilitación',
    purpose: 'Legajo médico-deportivo con aptos físicos, alergias, vacunas, vencimientos y consentimiento.',
    secondaryLinks: [
      { targetModuleId: 'kinesiologia_rtp', label: 'Kinesiología y RTP', relationship: 'Seguimiento de lesiones y alta deportiva' },
      { targetModuleId: 'emergencias', label: 'Protocolos SOS', relationship: 'Acción rápida ante emergencias sanitarias' },
      { targetModuleId: 'personas', label: 'Personas / Plantel', relationship: 'Padrón central vinculado al legajo' },
    ],
  },
  evaluaciones: {
    domainGroup: 'Evaluaciones Físicas, Técnicas y Baremo',
    purpose: 'Baterías evaluativas físicas/técnicas y seguimiento longitudinal por deportista.',
    secondaryLinks: [
      { targetModuleId: 'banco_pruebas_fisicas', label: 'Tests & Baremo', relationship: 'Tablas normativas de Yo-Yo, CMJ, Sprint y Cooper' },
      { targetModuleId: 'progreso_360', label: 'Centro Progreso 360°', relationship: 'Evolución consolidada de rendimiento' },
      { targetModuleId: 'antropometria_isak', label: 'Antropometría ISAK', relationship: 'Complemento de composición corporal' },
    ],
  },
  administracion_institucional: {
    domainGroup: 'Administración, Presupuestos & Gobernanza',
    purpose: 'Centro unificado de gobierno institucional, 20 módulos operativos y 9 herramientas ejecutivas 360°.',
    secondaryLinks: [
      { targetModuleId: 'finanzas', label: 'Tesorería & Libro Diario', relationship: 'Flujo contable, cuotas y presupuestos ARS$' },
      { targetModuleId: 'personas', label: 'Padrón Central de Personas', relationship: 'Legajos digitales de socios y deportistas' },
      { targetModuleId: 'recursos_humanos', label: 'Recursos Humanos', relationship: 'Staff, contratos, licencias y nómina' },
      { targetModuleId: 'instalaciones', label: 'Instalaciones & Patrimonio', relationship: 'Sedes, canchas, mantenimiento y stock' },
      { targetModuleId: 'inteligencia_estrategica', label: 'Plan Estratégico', relationship: 'OKRs, FODA, BSC y KPIs directivos' },
      { targetModuleId: 'auditoria', label: 'Auditoría & Trazabilidad', relationship: 'Historial de cambios y respaldo institucional' },
    ],
  },
  finanzas: {
    domainGroup: 'Tesorería Central, Cuotas y Flujo ARS$',
    purpose: 'Control contable centralizado de ingresos, egresos, cuotas, cobros y deudores en ARS$.',
    secondaryLinks: [
      { targetModuleId: 'cuotas_planes_cobros', label: 'Planes de Cuota & Recibos', relationship: 'Gestión operativa de cobranzas y morosidad' },
      { targetModuleId: 'arqueo_caja', label: 'Arqueo de Caja Diaria', relationship: 'Cierres diarios por turno' },
      { targetModuleId: 'flujo_caja_proyectado', label: 'Flujo de Caja Proyectado', relationship: 'Proyección de liquidez semanal/mensual' },
      { targetModuleId: 'cobranzas_mora_recupero', label: 'Cobranzas & Mora', relationship: 'Aging 30/60/90+ y refinanciación' },
      { targetModuleId: 'contabilidad_balances_resultados', label: 'Balances & Resultados', relationship: 'Consolidado contable del ejercicio' },
      { targetModuleId: 'bancos_conciliacion_extractos', label: 'Conciliación Bancaria', relationship: 'Cruce con extractos bancarios' },
      { targetModuleId: 'fiscal_facturacion_electronica', label: 'Facturación CAE', relationship: 'Comprobantes fiscales electrónicos' },
      { targetModuleId: 'cierres_mensuales_contables', label: 'Cierre Mensual Contable', relationship: 'Checklist de cierre de período' },
      { targetModuleId: 'reportes', label: 'Reportes Ejecutivos', relationship: 'Exportación contable y estados resumidos' },
    ],
  },
  chat: {
    domainGroup: 'Comunicación Institucional & Mensajería',
    purpose: 'Mensajería directa y grupal por canal/categoría con adjuntos y llamadas WebRTC.',
    secondaryLinks: [
      { targetModuleId: 'noticias_internas', label: 'Noticias Internas', relationship: 'Comunicados oficiales masivos' },
      { targetModuleId: 'portal_familias', label: 'Portal de Familias', relationship: 'Canal directo con padres y tutores' },
    ],
  },
  qr_hub: {
    domainGroup: 'Integraciones, QR y Automatización',
    purpose: 'Emisión y escaneo de códigos QR inteligentes para carnets, máquinas de gimnasio y asistencias.',
    secondaryLinks: [
      { targetModuleId: 'asistencia', label: 'Asistencia', relationship: 'Check-in rápido por lectura QR' },
      { targetModuleId: 'pasaporte_socio', label: 'Pasaporte del Socio', relationship: 'Credencial QR personal del socio/atleta' },
      { targetModuleId: 'smart_gym', label: 'Smart Gym Interactivo', relationship: 'QR técnico en equipamiento de sala' },
    ],
  },
  personalizacion: {
    domainGroup: 'Apariencia, Preferencias y Sistema',
    purpose: 'Diseñador visual de identidad de usuario/sede, tarjetas, colores, tipografía y fondos.',
    secondaryLinks: [
      { targetModuleId: 'configuracion', label: 'Ajustes Generales', relationship: 'Parámetros globales de la institución' },
      { targetModuleId: 'centro_ayuda', label: 'Centro de Ayuda', relationship: 'Preferencias personales de asistencia' },
    ],
  },

  // === Vínculos bidireccionales de módulos/funciones relacionadas o complementarias ===
  antidopaje: {
    domainGroup: 'Salud Clínica, Lesiones & Bienestar',
    purpose: 'Prevención, educación Clean Sport y verificación general antidopaje del plantel.',
    secondaryLinks: [
      { targetModuleId: 'med_control_antidopaje_tue', label: 'Protocolo Antidopaje & TUE', relationship: 'Vinculado: gestión de exenciones TUE y medicación declarada' },
      { targetModuleId: 'ficha_medica', label: 'Ficha Médico-Deportiva', relationship: 'Antecedentes clínicos y medicación habitual' },
    ],
    overlapNote: 'Vinculado con Protocolo Antidopaje & TUE (Área 109) para el seguimiento detallado de exenciones médicas.',
  },
  med_control_antidopaje_tue: {
    domainGroup: 'Medicina Deportiva & Antidopaje',
    purpose: 'Seguimiento confidencial de medicación declarada, exenciones terapéuticas (TUE) y vencimientos.',
    secondaryLinks: [
      { targetModuleId: 'antidopaje', label: 'Clean Sport / Antidopaje', relationship: 'Vinculado: educación y lineamientos generales antidopaje' },
      { targetModuleId: 'ficha_medica', label: 'Ficha Médico-Deportiva', relationship: 'Recetas y certificados médicos del deportista' },
    ],
    overlapNote: 'Complementa al módulo Clean Sport / Antidopaje de Área Salud con trazabilidad documental de TUE.',
  },
  cronobiologia_sueno: {
    domainGroup: 'Ciencias del Deporte & Laboratorio',
    purpose: 'Planificación circadiana, jet-lag en viajes y hábitos de descanso del deportista.',
    secondaryLinks: [
      { targetModuleId: 'rec_monitoreo_sueno_hrv', label: 'Sueño, HRV & Disposición', relationship: 'Vinculado: registro diario de sueño y variabilidad cardíaca' },
      { targetModuleId: 'mem_check_bienestar_sueno_energia', label: 'Chequeo Matinal Socio', relationship: 'Vinculado: autoevaluación diaria desde el portal personal' },
    ],
    overlapNote: 'Vinculado con Sueño & HRV (Área 110) y el Chequeo Matinal del portal personal.',
  },
  rec_monitoreo_sueno_hrv: {
    domainGroup: 'Recuperación, Sueño & Biofeedback',
    purpose: 'Seguimiento cuantitativo diario de horas de sueño, HRV y readiness pre-entrenamiento.',
    secondaryLinks: [
      { targetModuleId: 'cronobiologia_sueno', label: 'Cronobiología y Sueño', relationship: 'Vinculado: pautas de descanso y adaptación horaria' },
      { targetModuleId: 'mem_check_bienestar_sueno_energia', label: 'Chequeo Matinal Socio', relationship: 'Vinculado: entrada de bienestar reportada por el atleta' },
    ],
    overlapNote: 'Sincronizado conceptualmente con Cronobiología y Sueño y el Chequeo Matinal del deportista.',
  },
  mem_check_bienestar_sueno_energia: {
    domainGroup: 'Mi Salud, Descanso & Chequeos',
    purpose: 'Autoevaluación rápida diaria de energía, descanso y dolor muscular desde el portal personal.',
    secondaryLinks: [
      { targetModuleId: 'rec_monitoreo_sueno_hrv', label: 'Sueño, HRV & Disposición', relationship: 'Vinculado: análisis del cuerpo técnico y alertas' },
      { targetModuleId: 'cronobiologia_sueno', label: 'Cronobiología y Sueño', relationship: 'Vinculado: recomendaciones de higiene de sueño' },
    ],
  },
  bienestar_cabinas_terapias: {
    domainGroup: 'Bienestar & Spa Deportivo',
    purpose: 'Turnero y administración general de cabinas de bienestar, masoterapia y terapias térmicas.',
    secondaryLinks: [
      { targetModuleId: 'rec_crioterapia_contraste_bano', label: 'Crioterapia & Contraste', relationship: 'Vinculado: protocolos de inmersión fría/calor y sauna' },
      { targetModuleId: 'rec_botas_compresion_masaje', label: 'Presoterapia & Descarga', relationship: 'Vinculado: botas de compresión y descarga post-competencia' },
      { targetModuleId: 'recuperacion_wellness', label: 'Recuperación y Wellness', relationship: 'Seguimiento global de recuperación del plantel' },
    ],
    overlapNote: 'Vinculado con los módulos especializados de Crioterapia y Presoterapia del Área 110.',
  },
  rec_crioterapia_contraste_bano: {
    domainGroup: 'Recuperación, Sueño & Biofeedback',
    purpose: 'Programación de baños de contraste, inmersión fría y protocolos térmicos supervisados.',
    secondaryLinks: [
      { targetModuleId: 'bienestar_cabinas_terapias', label: 'Cabinas, Masoterapia & Spa', relationship: 'Vinculado: disponibilidad general de cabinas y terapias' },
      { targetModuleId: 'rec_botas_compresion_masaje', label: 'Presoterapia & Descarga', relationship: 'Secuencia combinada de recuperación post-partido' },
    ],
  },
  rec_botas_compresion_masaje: {
    domainGroup: 'Recuperación, Sueño & Biofeedback',
    purpose: 'Agenda de presoterapia, descarga muscular y percusión post-entrenamiento o partido.',
    secondaryLinks: [
      { targetModuleId: 'bienestar_cabinas_terapias', label: 'Cabinas, Masoterapia & Spa', relationship: 'Vinculado: agenda general de terapias de recuperación' },
      { targetModuleId: 'rec_crioterapia_contraste_bano', label: 'Crioterapia & Contraste', relationship: 'Complemento térmico de recuperación' },
    ],
  },
  recuperacion_wellness: {
    domainGroup: 'Ciencias del Deporte & Laboratorio',
    purpose: 'Indicadores globales de fatiga, bienestar y recuperación del plantel.',
    secondaryLinks: [
      { targetModuleId: 'rec_monitoreo_sueno_hrv', label: 'Sueño, HRV & Disposición', relationship: 'Vinculado: métricas de sueño y readiness' },
      { targetModuleId: 'bienestar_cabinas_terapias', label: 'Cabinas & Terapias', relationship: 'Derivación a recuperación física guiada' },
    ],
  },
  telemetria_gps: {
    domainGroup: 'Ciencias del Deporte & Laboratorio',
    purpose: 'Análisis deportivo de distancias, velocidades, sprints y carga externa por sesión.',
    secondaryLinks: [
      { targetModuleId: 'innovacion_sensores_iot', label: 'Wearables & Sensores IoT', relationship: 'Vinculado: ecosistema de wearables deportivos' },
      { targetModuleId: 'iot_sensores_cancha_gps', label: 'Inventario Chalecos GPS', relationship: 'Vinculado: stock, baterías, calibración y firmware' },
    ],
    overlapNote: 'Vinculado con Wearables/IoT y el inventario técnico de Chalecos GPS (Área 111).',
  },
  innovacion_sensores_iot: {
    domainGroup: 'Esports & Innovación',
    purpose: 'Gestión operativa de wearables, chalecos GPS y sensores aplicados a entrenamientos.',
    secondaryLinks: [
      { targetModuleId: 'iot_sensores_cancha_gps', label: 'Sensores de Cancha & GPS', relationship: 'Vinculado: control técnico, baterías y mantenimiento de flota GPS' },
      { targetModuleId: 'telemetria_gps', label: 'Telemetría GPS', relationship: 'Vinculado: lectura de métricas de carga externa' },
    ],
    overlapNote: 'Vinculado con Sensores de Cancha & GPS (Área 111) y Telemetría GPS para evitar duplicar stock de unidades.',
  },
  iot_sensores_cancha_gps: {
    domainGroup: 'Tecnología Deportiva & IoT',
    purpose: 'Inventario técnico, baterías, firmware y mantenimiento de chalecos GPS y sensores de cancha.',
    secondaryLinks: [
      { targetModuleId: 'innovacion_sensores_iot', label: 'Wearables & Sensores IoT', relationship: 'Vinculado: operación deportiva de wearables' },
      { targetModuleId: 'telemetria_gps', label: 'Telemetría GPS', relationship: 'Vinculado: análisis de carga externa capturada' },
    ],
    overlapNote: 'Complementa a Wearables & Sensores IoT con trazabilidad técnica de series y calibración.',
  },
  automatizaciones: {
    domainGroup: 'Herramientas & Automatización',
    purpose: 'Reglas automáticas internas de alertas, recordatorios y tareas programadas.',
    secondaryLinks: [
      { targetModuleId: 'iot_integraciones_api_webhooks', label: 'Integraciones & Webhooks', relationship: 'Vinculado: conectores externos y monitoreo de eventos' },
    ],
    overlapNote: 'Vinculado con Conectores Externos, Integraciones & Automatización (Área 111).',
  },
  iot_integraciones_api_webhooks: {
    domainGroup: 'Tecnología Deportiva & IoT',
    purpose: 'Catálogo de integraciones con pasarelas, molinetes y flujos de eventos externos.',
    secondaryLinks: [
      { targetModuleId: 'automatizaciones', label: 'Automatizaciones', relationship: 'Vinculado: reglas automáticas internas de alertas' },
      { targetModuleId: 'bancos_pasarelas_cobro', label: 'Pasarelas de Cobro POS', relationship: 'Integración de liquidaciones y cobros QR/tarjeta' },
    ],
  },
  radar_retencion: {
    domainGroup: 'Analítica & Retención',
    purpose: 'Indicadores analíticos de asistencia, permanencia y riesgo de deserción por disciplina.',
    secondaryLinks: [
      { targetModuleId: 'crm_retencion_riesgo_baja', label: 'Prevención de Bajas CRM', relationship: 'Vinculado: acciones comerciales, encuestas y recupero' },
      { targetModuleId: 'crm_captacion_leads_visitas', label: 'Embudo de Interesados', relationship: 'Conversión de nuevas altas frente a bajas' },
    ],
    overlapNote: 'Vinculado con Prevención de Bajas & Recupero de Socios (Área 112) para pasar del dato a la acción.',
  },
  crm_retencion_riesgo_baja: {
    domainGroup: 'CRM & Fidelización',
    purpose: 'Gestión comercial de socios en riesgo, encuestas de salida y planes de reactivación.',
    secondaryLinks: [
      { targetModuleId: 'radar_retencion', label: 'Radar de Asistencia', relationship: 'Vinculado: alertas analíticas de inactividad' },
      { targetModuleId: 'cobranzas_mora_recupero', label: 'Cobranzas & Mora', relationship: 'Cruce con socios que presentan deuda acumulada' },
    ],
    overlapNote: 'Complementa al Radar de Retención con seguimiento CRM y calculadora de churn %.',
  },
  crm_club_beneficios_niveles: {
    domainGroup: 'CRM & Fidelización',
    purpose: 'Estructura de niveles VIP, beneficios por antigüedad y recompensas exclusivas.',
    secondaryLinks: [
      { targetModuleId: 'rewards', label: 'SportPro Rewards', relationship: 'Vinculado: motor de puntos, rachas y canjes' },
      { targetModuleId: 'marketing_hospitality_palcos', label: 'Hospitality & Palcos VIP', relationship: 'Experiencias exclusivas y abonos preferenciales' },
    ],
    overlapNote: 'Vinculado con SportPro Rewards para compartir criterios de puntos y beneficios.',
  },
  marketing_hospitality_palcos: {
    domainGroup: 'Marketing, Socios & Fidelización',
    purpose: 'Gestión de experiencias premium, palcos VIP y abonos anuales preferenciales.',
    secondaryLinks: [
      { targetModuleId: 'crm_club_beneficios_niveles', label: 'Lealtad VIP & Niveles', relationship: 'Vinculado: beneficios y accesos para niveles superiores' },
    ],
  },
  legales_cumplimiento_etica: {
    domainGroup: 'Legales, Salvaguarda & Ética',
    purpose: 'Marco legal institucional, salvaguarda de menores y cumplimiento estatutario.',
    secondaryLinks: [
      { targetModuleId: 'gov_politicas_etica_denuncias', label: 'Código de Ética & Canal', relationship: 'Vinculado: adhesiones digitales y canal confidencial' },
      { targetModuleId: 'gov_matriz_riesgos_institucional', label: 'Matriz de Riesgos', relationship: 'Evaluación integral de riesgos legales y operativos' },
    ],
    overlapNote: 'Vinculado con Código de Ética & Canal Confidencial (Área 113).',
  },
  gov_politicas_etica_denuncias: {
    domainGroup: 'Gobierno Corporativo & Riesgos',
    purpose: 'Gestión reservada del código de conducta, conflictos de interés y canal confidencial.',
    secondaryLinks: [
      { targetModuleId: 'legales_cumplimiento_etica', label: 'Cumplimiento Legal & Ética', relationship: 'Vinculado: normativa estatutaria y salvaguarda' },
      { targetModuleId: 'gov_matriz_riesgos_institucional', label: 'Matriz de Riesgos', relationship: 'Registro de hallazgos éticos como riesgo institucional' },
    ],
  },
  auditoria: {
    domainGroup: 'Sistema & Auditoría Técnica',
    purpose: 'Log de auditoría del sistema: cambios, accesos y trazabilidad técnica.',
    secondaryLinks: [
      { targetModuleId: 'auditoria_comprobantes_control', label: 'Auditoría de Comprobantes', relationship: 'Vinculado: control interno contable y financiero' },
      { targetModuleId: 'auditoria_comision_revisora', label: 'Comisión Revisora', relationship: 'Vinculado: dictámenes societarios sobre balances' },
      { targetModuleId: 'cal_auditorias_internas_no_conf', label: 'Auditorías de Calidad ISO', relationship: 'Vinculado: no conformidades y planes de mejora' },
    ],
    overlapNote: 'Vinculado con Auditoría Contable (Área 106) y Auditorías de Calidad ISO para cubrir control técnico, financiero y operativo.',
  },
  auditoria_comprobantes_control: {
    domainGroup: 'Auditoría Contable & Obras',
    purpose: 'Verificación por muestreo de facturas, órdenes de compra, firmas y desvíos.',
    secondaryLinks: [
      { targetModuleId: 'auditoria', label: 'Auditoría del Sistema', relationship: 'Vinculado: trazabilidad técnica de acciones' },
      { targetModuleId: 'auditoria_comision_revisora', label: 'Comisión Revisora', relationship: 'Elevación de hallazgos a revisión societaria' },
      { targetModuleId: 'cal_auditorias_internas_no_conf', label: 'Auditorías de Calidad ISO', relationship: 'Vinculado: planes correctivos y no conformidades' },
    ],
  },
  auditoria_comision_revisora: {
    domainGroup: 'Auditoría Contable & Obras',
    purpose: 'Dictámenes, observaciones de balance y actas de conformidad de revisores de cuentas.',
    secondaryLinks: [
      { targetModuleId: 'auditoria_comprobantes_control', label: 'Auditoría de Comprobantes', relationship: 'Respaldo de controles y muestreos efectuados' },
      { targetModuleId: 'contabilidad_balances_resultados', label: 'Balances & Resultados', relationship: 'Estados contables revisados y dictaminados' },
    ],
  },
  cal_auditorias_internas_no_conf: {
    domainGroup: 'Datos Abiertos & Calidad ISO',
    purpose: 'Checklists de procesos, no conformidades operativas y planes de mejora continua.',
    secondaryLinks: [
      { targetModuleId: 'auditoria_comprobantes_control', label: 'Auditoría de Comprobantes', relationship: 'Vinculado: hallazgos de control interno' },
      { targetModuleId: 'auditoria', label: 'Auditoría del Sistema', relationship: 'Vinculado: logs de cumplimiento y cambios' },
    ],
  },
  presupuesto_actividades: {
    domainGroup: 'Administración, Presupuestos & Gobernanza',
    purpose: 'Presupuesto operativo por disciplina, evento o gira comparado contra el gasto real.',
    secondaryLinks: [
      { targetModuleId: 'centros_costo_rentabilidad', label: 'Centros de Costo', relationship: 'Imputación real por unidad y prorrateos' },
      { targetModuleId: 'estg_simulador_presupuesto_plantel', label: 'Simulador Temporada ARS$', relationship: 'Vinculado: proyección integral anual de plantel' },
      { targetModuleId: 'costos_punto_equilibrio', label: 'Punto de Equilibrio', relationship: 'Vinculado: cuotas mínimas para cubrir costos' },
    ],
    overlapNote: 'Vinculado con Simulador de Temporada y Punto de Equilibrio (Área 104) para alinear presupuesto y break-even.',
  },
  estg_simulador_presupuesto_plantel: {
    domainGroup: 'Estrategia & Simulación',
    purpose: 'Proyección macro de masa salarial, viajes e ingresos de temporada en ARS$.',
    secondaryLinks: [
      { targetModuleId: 'costos_punto_equilibrio', label: 'Punto de Equilibrio', relationship: 'Vinculado: cálculo detallado de break-even por unidad/cuota' },
      { targetModuleId: 'presupuesto_actividades', label: 'Presupuesto de Actividades', relationship: 'Vinculado: ejecución presupuestaria por disciplina' },
      { targetModuleId: 'flujo_caja_proyectado', label: 'Flujo de Caja Proyectado', relationship: 'Impacto en liquidez semanal/mensual' },
    ],
    overlapNote: 'Vinculado con Punto de Equilibrio (Área 104) y Presupuesto de Actividades (Área 9).',
  },
  costos_punto_equilibrio: {
    domainGroup: 'Costos & Rentabilidad',
    purpose: 'Cálculo exacto de socios/cuotas mínimas necesarias para cubrir costos fijos y variables.',
    secondaryLinks: [
      { targetModuleId: 'estg_simulador_presupuesto_plantel', label: 'Simulador Temporada ARS$', relationship: 'Vinculado: escenario financiero global del club' },
      { targetModuleId: 'costos_disciplina_margen', label: 'Rentabilidad por Disciplina', relationship: 'Margen neto real por actividad' },
      { targetModuleId: 'presupuesto_actividades', label: 'Presupuesto de Actividades', relationship: 'Asignación presupuestaria operativa' },
    ],
    overlapNote: 'Complementa al Simulador de Temporada con cálculo unitario por cuota y costo variable.',
  },
  centros_costo_rentabilidad: {
    domainGroup: 'Administración, Presupuestos & Gobernanza',
    purpose: 'Prorrateo de gastos fijos e indirectos por disciplina, sede o evento.',
    secondaryLinks: [
      { targetModuleId: 'presupuesto_actividades', label: 'Presupuesto de Actividades', relationship: 'Contraste contra partidas presupuestadas' },
      { targetModuleId: 'costos_disciplina_margen', label: 'Rentabilidad por Disciplina', relationship: 'Cálculo final de margen neto por unidad' },
    ],
  },
  infra_obras_proyectos: {
    domainGroup: 'Infraestructura & Seguridad',
    purpose: 'Gestión operativa de obras en curso, proyectos edilicios y habilitaciones técnicas.',
    secondaryLinks: [
      { targetModuleId: 'arq_masterplan_etapas_obra', label: 'Masterplan & Etapas', relationship: 'Vinculado: planificación plurianual e inversión por etapa' },
      { targetModuleId: 'arq_planos_permisos_habilitacion', label: 'Planos & Permisos', relationship: 'Vinculado: expedientes municipales y bomberos' },
      { targetModuleId: 'obras_fondos_subsidios', label: 'Fondos & Subsidios Obra', relationship: 'Vinculado: financiamiento y rendición de fondos' },
    ],
    overlapNote: 'Vinculado con el Área 114 (Masterplan & Obras) y Fondos de Obras (Área 106).',
  },
  obras_fondos_subsidios: {
    domainGroup: 'Auditoría Contable & Obras',
    purpose: 'Control financiero de subsidios, bonos contribución y fondos afectados a obras.',
    secondaryLinks: [
      { targetModuleId: 'arq_masterplan_etapas_obra', label: 'Masterplan & Etapas', relationship: 'Vinculado: avance financiero de cada etapa edilicia' },
      { targetModuleId: 'arq_proveedores_obra_certificados', label: 'Certificados de Obra', relationship: 'Vinculado: pagos contra certificación física' },
      { targetModuleId: 'infra_obras_proyectos', label: 'Obras & Proyectos', relationship: 'Seguimiento operativo de obras' },
    ],
  },
  arq_masterplan_etapas_obra: {
    domainGroup: 'Arquitectura & Masterplan',
    purpose: 'Plan director de infraestructura por etapas, cronograma macro y avance de inversión.',
    secondaryLinks: [
      { targetModuleId: 'infra_obras_proyectos', label: 'Obras & Proyectos', relationship: 'Vinculado: operación y ejecución de obra en sede' },
      { targetModuleId: 'obras_fondos_subsidios', label: 'Fondos & Subsidios Obra', relationship: 'Vinculado: origen y rendición del financiamiento' },
      { targetModuleId: 'arq_planos_permisos_habilitacion', label: 'Planos & Permisos', relationship: 'Documentación técnica habilitante' },
    ],
  },
  arq_planos_permisos_habilitacion: {
    domainGroup: 'Arquitectura & Masterplan',
    purpose: 'Repositorio técnico de planos aprobados, permisos municipales y certificados finales.',
    secondaryLinks: [
      { targetModuleId: 'infra_obras_proyectos', label: 'Obras & Proyectos', relationship: 'Vinculado: habilitaciones técnicas de obra' },
      { targetModuleId: 'seguros_cumplimiento', label: 'Seguros & Cumplimiento', relationship: 'Vencimiento de habilitaciones y pólizas' },
    ],
  },
  arq_proveedores_obra_certificados: {
    domainGroup: 'Arquitectura & Masterplan',
    purpose: 'Control de contratistas, certificados mensuales de avance físico y acopio de materiales.',
    secondaryLinks: [
      { targetModuleId: 'obras_fondos_subsidios', label: 'Fondos & Subsidios Obra', relationship: 'Respaldo para desembolsos y rendiciones' },
      { targetModuleId: 'compras_proveedores', label: 'Compras & Proveedores', relationship: 'Cuenta corriente y facturación de contratistas' },
    ],
  },
  recursos_humanos: {
    domainGroup: 'Personas & RRHH',
    purpose: 'Legajos de personal, contratos, asistencias, licencias y estructura del equipo.',
    secondaryLinks: [
      { targetModuleId: 'nomina_liquidacion_sueldos', label: 'Liquidación de Sueldos', relationship: 'Vinculado: haberes, cargas sociales y recibos' },
      { targetModuleId: 'nomina_honorarios_staff', label: 'Honorarios Staff', relationship: 'Vinculado: pagos a profesores, DT y arbitraje' },
      { targetModuleId: 'nomina_anticipos_cargas', label: 'Anticipos & Premios', relationship: 'Vinculado: adelantos, aguinaldo y vacaciones' },
    ],
    overlapNote: 'Vinculado con los 3 módulos de Nómina & Honorarios (Área 105) para separar legajos de liquidación salarial.',
  },
  nomina_liquidacion_sueldos: {
    domainGroup: 'Nómina, Sueldos & Honorarios',
    purpose: 'Liquidación salarial periódica, cargas patronales F.931 y control de acreditaciones.',
    secondaryLinks: [
      { targetModuleId: 'recursos_humanos', label: 'Recursos Humanos', relationship: 'Vinculado: legajos, novedades y asistencia del personal' },
      { targetModuleId: 'contabilidad_asientos_diario', label: 'Libro Diario', relationship: 'Asientos de devengamiento de sueldos y cargas' },
    ],
  },
  nomina_honorarios_staff: {
    domainGroup: 'Nómina, Sueldos & Honorarios',
    purpose: 'Certificación y pago de honorarios por hora cátedra, DT y arbitraje.',
    secondaryLinks: [
      { targetModuleId: 'recursos_humanos', label: 'Recursos Humanos', relationship: 'Vinculado: altas y contratos del cuerpo técnico' },
      { targetModuleId: 'fiscal_facturacion_electronica', label: 'Facturación CAE', relationship: 'Control de comprobantes recibidos y retenciones' },
    ],
  },
  sostenibilidad_club_verde: {
    domainGroup: 'Legales & Sostenibilidad',
    purpose: 'Iniciativas generales de club verde, eficiencia energética y metas ambientales.',
    secondaryLinks: [
      { targetModuleId: 'eco_huella_carbono_club', label: 'Huella de Carbono', relationship: 'Vinculado: cálculo CO₂e de consumos y traslados' },
      { targetModuleId: 'eco_reciclaje_residuos_sede', label: 'Reciclaje & Puntos Verdes', relationship: 'Vinculado: recuperación de residuos y compostaje' },
      { targetModuleId: 'enr_paneles_solares_baterias', label: 'Energía Solar & Agua', relationship: 'Generación solar y ahorro energético en sede' },
    ],
    overlapNote: 'Vinculado con Sostenibilidad Eco (Área 107) y Energía Solar (Área 95).',
  },
  eco_huella_carbono_club: {
    domainGroup: 'Sostenibilidad Eco',
    purpose: 'Estimación de emisiones CO₂e por electricidad, gas y traslados con metas de reducción.',
    secondaryLinks: [
      { targetModuleId: 'sostenibilidad_club_verde', label: 'Club Verde', relationship: 'Vinculado: iniciativas generales ambientales' },
      { targetModuleId: 'enr_paneles_solares_baterias', label: 'Energía Solar & Agua', relationship: 'Reducción de emisiones por autogeneración solar' },
    ],
  },
  eco_reciclaje_residuos_sede: {
    domainGroup: 'Sostenibilidad Eco',
    purpose: 'Gestión operativa de puntos verdes, pesajes y entrega a cooperativas.',
    secondaryLinks: [
      { targetModuleId: 'sostenibilidad_club_verde', label: 'Club Verde', relationship: 'Vinculado: campañas y difusión ambiental' },
    ],
  },
  patrocinios_sponsors: {
    domainGroup: 'Comercial, Tienda & Cantina',
    purpose: 'Contratos comerciales de sponsors, vigencias y seguimiento de entregables de marca.',
    secondaryLinks: [
      { targetModuleId: 'rel_convenios_empresas_salud', label: 'Convenios Corporativos', relationship: 'Vinculado: acuerdos de beneficios mutuos y empresas' },
      { targetModuleId: 'fiscal_facturacion_electronica', label: 'Facturación CAE', relationship: 'Emisión de facturas de sponsoreo' },
    ],
  },
  rel_convenios_empresas_salud: {
    domainGroup: 'Alianzas & Convenios',
    purpose: 'Convenios con empresas, obras sociales y comercios para beneficios cruzados.',
    secondaryLinks: [
      { targetModuleId: 'patrocinios_sponsors', label: 'Patrocinios & Sponsors', relationship: 'Vinculado: alianzas comerciales y visibilidad' },
      { targetModuleId: 'rewards', label: 'SportPro Rewards', relationship: 'Vinculado: beneficios y descuentos para socios' },
    ],
  },
  gov_matriz_riesgos_institucional: {
    domainGroup: 'Gobierno Corporativo & Riesgos',
    purpose: 'Mapa integral de riesgos operativos, legales y financieros con planes de mitigación.',
    secondaryLinks: [
      { targetModuleId: 'gov_plan_continuidad_crisis', label: 'Continuidad & Crisis', relationship: 'Protocolos ante materialización de riesgos' },
      { targetModuleId: 'seguros_cumplimiento', label: 'Seguros & Cumplimiento', relationship: 'Cobertura de pólizas, ART y habilitaciones' },
      { targetModuleId: 'gov_politicas_etica_denuncias', label: 'Código de Ética', relationship: 'Prevención de riesgos éticos y legales' },
    ],
  },
  gov_plan_continuidad_crisis: {
    domainGroup: 'Gobierno Corporativo & Riesgos',
    purpose: 'Protocolos de respuesta ante cortes, emergencias climáticas y simulacros anuales.',
    secondaryLinks: [
      { targetModuleId: 'gov_matriz_riesgos_institucional', label: 'Matriz de Riesgos', relationship: 'Priorización de escenarios críticos' },
      { targetModuleId: 'seguros_cumplimiento', label: 'Seguros & Cumplimiento', relationship: 'Coberturas vigentes ante siniestros' },
    ],
  },
  flujo_caja_proyectado: {
    domainGroup: 'Tesorería, Cuotas & Cajas ARS$',
    purpose: 'Proyección semanal/mensual de liquidez y escenarios de caja en ARS$.',
    secondaryLinks: [
      { targetModuleId: 'finanzas', label: 'Finanzas Central', relationship: 'Saldos reales e histórico de ingresos/egresos' },
      { targetModuleId: 'inversiones_plazos_fijos', label: 'Inversiones & Reservas', relationship: 'Colocación de excedentes de caja' },
      { targetModuleId: 'deuda_prestamos_financiamiento', label: 'Préstamos & Deuda', relationship: 'Vencimientos futuros de cuotas financieras' },
    ],
  },
  cobranzas_mora_recupero: {
    domainGroup: 'Tesorería, Cuotas & Cajas ARS$',
    purpose: 'Aging de deuda 30/60/90+, convenios de pago y recupero de cartera.',
    secondaryLinks: [
      { targetModuleId: 'cuotas_planes_cobros', label: 'Planes de Cuota & Recibos', relationship: 'Cuotas emitidas y estado de pago' },
      { targetModuleId: 'crm_retencion_riesgo_baja', label: 'Prevención de Bajas CRM', relationship: 'Vinculado: retención de socios en mora' },
    ],
  },
  cierres_mensuales_contables: {
    domainGroup: 'Administración, Presupuestos & Gobernanza',
    purpose: 'Checklist obligatorio de cierre de período, conciliaciones y bloqueo contable.',
    secondaryLinks: [
      { targetModuleId: 'contabilidad_balances_resultados', label: 'Balances & Resultados', relationship: 'Emisión de estados tras el cierre' },
      { targetModuleId: 'bancos_conciliacion_extractos', label: 'Conciliación Bancaria', relationship: 'Cruce previo de extractos bancarios' },
      { targetModuleId: 'fiscal_calendario_ddjj', label: 'Calendario Fiscal DDJJ', relationship: 'Presentaciones impositivas del período' },
    ],
  },
  contabilidad_asientos_diario: {
    domainGroup: 'Contabilidad & Balances',
    purpose: 'Registración de asientos de partida doble (Debe/Haber) y trazabilidad documental.',
    secondaryLinks: [
      { targetModuleId: 'contabilidad_plan_cuentas', label: 'Plan de Cuentas', relationship: 'Cuentas imputables habilitadas' },
      { targetModuleId: 'contabilidad_balances_resultados', label: 'Balances & Resultados', relationship: 'Consolidación de sumas y saldos' },
    ],
  },
  contabilidad_balances_resultados: {
    domainGroup: 'Contabilidad & Balances',
    purpose: 'Estados de situación patrimonial, cuadro de resultados y evolución anual.',
    secondaryLinks: [
      { targetModuleId: 'contabilidad_asientos_diario', label: 'Libro Diario', relationship: 'Detalle de asientos que componen el balance' },
      { targetModuleId: 'auditoria_comision_revisora', label: 'Comisión Revisora', relationship: 'Dictamen formal sobre el balance' },
      { targetModuleId: 'costos_kpis_ebitda', label: 'KPIs & Ratios EBITDA', relationship: 'Indicadores ejecutivos derivados del balance' },
    ],
  },
  bancos_conciliacion_extractos: {
    domainGroup: 'Bancos & Tesorería',
    purpose: 'Cruce entre libro banco y extractos bancarios con gestión de partidas pendientes.',
    secondaryLinks: [
      { targetModuleId: 'bancos_pasarelas_cobro', label: 'Pasarelas POS', relationship: 'Acreditaciones netas de tarjetas y QR' },
      { targetModuleId: 'bancos_cheques_valores', label: 'Cheques & eCheq', relationship: 'Valores depositados y acreditaciones' },
    ],
  },
  fiscal_facturacion_electronica: {
    domainGroup: 'Fiscal & Impuestos',
    purpose: 'Control de comprobantes electrónicos A/B/C/E, notas de crédito/débito y CAE.',
    secondaryLinks: [
      { targetModuleId: 'fiscal_libro_iva_retenciones', label: 'Libro IVA & Retenciones', relationship: 'Consolidación fiscal mensual' },
      { targetModuleId: 'fiscal_calendario_ddjj', label: 'Calendario Fiscal DDJJ', relationship: 'Vencimientos y presentaciones asociadas' },
    ],
  },
  // Vínculos por subfunciones con conceptos compartidos (riego/bombas, zonas FC, disponibilidad plantel)
  infra_energia_climatizacion: {
    domainGroup: 'Infraestructura & Seguridad',
    purpose: 'Control de energía, calderas, bombas y riego general de predios y canchas.',
    secondaryLinks: [
      { targetModuleId: 'hoc_riego_cancha_corners', label: 'Riego Cancha Hockey', relationship: 'Vinculado: función compartida de presión de bombas y riego pre-partido' },
    ],
    overlapNote: 'Vinculado con Riego de Cancha (Hockey) por compartir parámetros de presión de bombas y programación de aspersores.',
  },
  hoc_riego_cancha_corners: {
    domainGroup: 'Hockey Césped Sintético',
    purpose: 'Riego pre-partido y control de presión en cancha sintética de hockey.',
    secondaryLinks: [
      { targetModuleId: 'infra_energia_climatizacion', label: 'Energía & Climatización', relationship: 'Vinculado: gestión central de bombas y aspersores de sede' },
    ],
  },
  fisiologia_vo2_lactato: {
    domainGroup: 'Ciencias del Deporte & Laboratorio',
    purpose: 'Evaluación de VO2, umbrales VT1/VT2, curva de lactato y zonas de frecuencia cardíaca.',
    secondaryLinks: [
      { targetModuleId: 'mem_calculadora_rm_ritmos_zonas', label: 'Calculadora Ritmos & Zonas', relationship: 'Vinculado: uso personal de las 5 zonas de frecuencia cardíaca' },
    ],
    overlapNote: 'Vinculado con la Calculadora de Ritmos & Zonas del portal personal para alinear zonas FC.',
  },
  mem_calculadora_rm_ritmos_zonas: {
    domainGroup: 'Mi Progreso & Marcas',
    purpose: 'Cálculo personal de RM, ritmos de carrera y zonas de frecuencia cardíaca.',
    secondaryLinks: [
      { targetModuleId: 'fisiologia_vo2_lactato', label: 'Fisiología VO2 & Lactato', relationship: 'Vinculado: calibración científica de zonas FC y umbrales' },
    ],
  },
  dt_pizarra_convocatoria_titulares: {
    domainGroup: 'Cuerpo Técnico & DT',
    purpose: 'Armado de titulares, minutos jugados, rotaciones y disponibilidad por puesto.',
    secondaryLinks: [
      { targetModuleId: 'ia_riesgo_fatiga_tendencias', label: 'ACWR & Riesgo Fatiga', relationship: 'Vinculado: semáforo físico de disponibilidad por puesto del plantel' },
    ],
    overlapNote: 'Vinculado con el Simulador ACWR & Riesgo de Fatiga (Área 93) para consultar disponibilidad física real.',
  },
  ia_riesgo_fatiga_tendencias: {
    domainGroup: 'IA & Predicción',
    purpose: 'Relación carga aguda/crónica (ACWR) y semáforo semanal de disponibilidad por puesto.',
    secondaryLinks: [
      { targetModuleId: 'dt_pizarra_convocatoria_titulares', label: 'Pizarra & Convocatoria DT', relationship: 'Vinculado: decisión de titulares y rotaciones según disponibilidad' },
    ],
  },
  est_cocheras_abonos: {
    domainGroup: 'Estacionamiento & Movilidad',
    purpose: 'Asignación de cocheras, abonos mensuales ARS$, bicicleteros QR y playas VIP matchday.',
    secondaryLinks: [
      { targetModuleId: 'est_accesos_patentes_flujo', label: 'Accesos & Cargas', relationship: 'Control de patentes e ingresos diarios en portón' },
      { targetModuleId: 'finanzas', label: 'Finanzas & Cobros', relationship: 'Facturación e imputación de abonos mensuales ARS$' },
    ],
  },
  est_accesos_patentes_flujo: {
    domainGroup: 'Estacionamiento & Movilidad',
    purpose: 'Registro de patentes, proveedores, cargas y corredor prioritario de ambulancias.',
    secondaryLinks: [
      { targetModuleId: 'est_cocheras_abonos', label: 'Cocheras & Abonos', relationship: 'Verificación de plazas abonadas y reservas matchday' },
      { targetModuleId: 'emergencias', label: 'Emergencias 112', relationship: 'Despeje de corredor sanitario ante urgencias' },
    ],
  },
  cal_barras_progresiones: {
    domainGroup: 'Calistenia, Parkour & OCR',
    purpose: 'Progresiones de skills en barras, lastre en kg, 1RM relativo y mantenimiento del parque.',
    secondaryLinks: [
      { targetModuleId: 'cal_parkour_ocr_circuitos', label: 'Parkour & OCR', relationship: 'Aplicación de fuerza de tracción y agarre a obstáculos' },
      { targetModuleId: 'evaluaciones', label: 'Evaluaciones Físicas', relationship: 'Registro histórico de marcas de fuerza relativa' },
    ],
  },
  cal_parkour_ocr_circuitos: {
    domainGroup: 'Calistenia, Parkour & OCR',
    purpose: 'Trazado de circuitos OCR/parkour, tiempos parciales, penalizaciones y seguridad de pista.',
    secondaryLinks: [
      { targetModuleId: 'cal_barras_progresiones', label: 'Calistenia Skills', relationship: 'Progresión previa para obstáculos de suspensión' },
    ],
  },
  lud_turnos_sala_juegos: {
    domainGroup: 'Ludoteca & Guardería',
    purpose: 'Turnos simultáneos al entrenamiento de padres, ratio cuidador/niño y pulsera QR.',
    secondaryLinks: [
      { targetModuleId: 'lud_retiro_seguridad_talleres', label: 'Retiro & Talleres', relationship: 'Autorizaciones DNI y alertas de alergias de cada menor' },
      { targetModuleId: 'personas', label: 'Padrón 360°', relationship: 'Vinculación con grupo familiar y responsable legal' },
    ],
  },
  lud_retiro_seguridad_talleres: {
    domainGroup: 'Ludoteca & Guardería',
    purpose: 'Retiro autorizado con DNI, alertas de alergias y talleres lúdicos infantiles.',
    secondaryLinks: [
      { targetModuleId: 'lud_turnos_sala_juegos', label: 'Turnos Ludoteca', relationship: 'Control activo de niños presentes en sala' },
    ],
  },
  rad_radio_podcast_cabina: {
    domainGroup: 'Radio, Podcast & Biblioteca',
    purpose: 'Producción de radio del club, episodios de podcast, invitados y métricas de audiencia.',
    secondaryLinks: [
      { targetModuleId: 'noticias_internas', label: 'Noticias & Prensa', relationship: 'Difusión de episodios junto a comunicados oficiales' },
      { targetModuleId: 'rad_biblioteca_hemeroteca', label: 'Biblioteca Club', relationship: 'Archivo histórico de entrevistas y programas' },
    ],
  },
  rad_biblioteca_hemeroteca: {
    domainGroup: 'Radio, Podcast & Biblioteca',
    purpose: 'Catálogo de libros técnicos, préstamos a socios y hemeroteca digital histórica.',
    secondaryLinks: [
      { targetModuleId: 'cursos', label: 'Cursos & Academia', relationship: 'Bibliografía recomendada para alumnos y entrenadores' },
    ],
  },
  ele_padron_mesas_junta: {
    domainGroup: 'Elecciones & Padrón',
    purpose: 'Habilitación estatutaria de padrón, mesas electorales y simulación de quórum.',
    secondaryLinks: [
      { targetModuleId: 'ele_listas_escrutinio_actas', label: 'Listas & Escrutinio', relationship: 'Cruce de avales y actas por mesa electoral' },
      { targetModuleId: 'personas', label: 'Padrón 360°', relationship: 'Base de socios activos, vitalicios y antigüedad' },
    ],
  },
  ele_listas_escrutinio_actas: {
    domainGroup: 'Elecciones & Padrón',
    purpose: 'Oficialización de listas, avales, fiscales por mesa, escrutinio y actas firmadas.',
    secondaryLinks: [
      { targetModuleId: 'ele_padron_mesas_junta', label: 'Padrón & Mesas', relationship: 'Validación de mesas y quórum de la jornada' },
    ],
  },
  buc_equipos_compresor_tanques: {
    domainGroup: 'Buceo & Actividades Subacuáticas',
    purpose: 'Estación de carga aire/nitrox, pruebas hidráulicas y service de reguladores/chalecos.',
    secondaryLinks: [
      { targetModuleId: 'buc_salidas_tablas_certificaciones', label: 'Inmersiones & Apnea', relationship: 'Asignación de cilindros aptos a cada salida' },
    ],
  },
  buc_salidas_tablas_certificaciones: {
    domainGroup: 'Buceo & Actividades Subacuáticas',
    purpose: 'Bitácora de inmersiones, certificaciones, apnea y calculadora SAC de consumo de aire.',
    secondaryLinks: [
      { targetModuleId: 'buc_equipos_compresor_tanques', label: 'Compresor & Tanques', relationship: 'Verificación de carga y vencimientos del equipo usado' },
      { targetModuleId: 'ficha_medica', label: 'Ficha Médica', relationship: 'Control de apto físico/hiperbárico vigente' },
    ],
  },
  gim_pro_panel: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Panel central con tarjetas visuales para los 8 módulos del área de Gimnasio.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_planificaciones', label: 'Planificaciones', relationship: 'Acceso directo a programas' },
      { targetModuleId: 'gim_pro_alumnos', label: 'Alumnos', relationship: 'Acceso directo al padrón' },
    ],
  },
  gim_pro_planificaciones: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Diseño, duplicación y asignación de planificaciones por objetivos, nivel y días.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_rutinas', label: 'Rutinas', relationship: 'Importación de bloques desde rutinas' },
      { targetModuleId: 'gim_pro_alumnos', label: 'Alumnos', relationship: 'Asignación bidireccional a alumnos' },
    ],
  },
  gim_pro_alumnos: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Ficha personal y deportiva, asignaciones de planes/rutinas y acceso al progreso.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_progreso', label: 'Progreso', relationship: 'Gráficos de evolución del alumno' },
      { targetModuleId: 'gim_pro_planificaciones', label: 'Planificaciones', relationship: 'Planes asignados' },
    ],
  },
  gim_pro_ejercicios: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Biblioteca de ejercicios con clasificación muscular, equipamiento y media/GIF.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_rutinas', label: 'Rutinas', relationship: 'Base de ejercicios para rutinas' },
      { targetModuleId: 'gim_pro_categorias', label: 'Categorías', relationship: 'Clasificación por categoría' },
    ],
  },
  gim_pro_rutinas: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Constructor de rutinas por día con series, reps, peso, descanso y plantillas.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_ejercicios', label: 'Ejercicios', relationship: 'Selección desde la biblioteca' },
      { targetModuleId: 'gim_pro_planificaciones', label: 'Planificaciones', relationship: 'Integración en planificaciones' },
    ],
  },
  gim_pro_categorias: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Gestión de categorías y subcategorías de entrenamiento físico.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_ejercicios', label: 'Ejercicios', relationship: 'Agrupación de ejercicios' },
    ],
  },
  gim_pro_progreso: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Seguimiento de peso, medidas, cargas, marcas personales y gráficos de evolución.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_alumnos', label: 'Alumnos', relationship: 'Sincronización con ficha del alumno' },
      { targetModuleId: 'gim_pro_informes', label: 'Informes', relationship: 'Consolidación en reportes PDF/CSV' },
    ],
  },
  gim_pro_calendario: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Calendario diario, semanal y mensual de sesiones y rutinas asignadas.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_alumnos', label: 'Alumnos', relationship: 'Sesiones por alumno' },
      { targetModuleId: 'gim_pro_rutinas', label: 'Rutinas', relationship: 'Rutina vinculada a la sesión' },
    ],
  },
  gim_pro_informes: {
    domainGroup: 'Gimnasio & Entrenamiento Físico',
    purpose: 'Estadísticas de alumnos, planes, rutinas, evolución y exportación CSV/PDF.',
    secondaryLinks: [
      { targetModuleId: 'gim_pro_progreso', label: 'Progreso', relationship: 'Datos históricos de evolución' },
    ],
  },
};

function deriveDefaultDomainGroup(mod: SystemModule, subarea: SystemArea): string {
  if (mod.areaId === 'area_salud') {
    if (['progreso_360', 'evaluaciones', 'laboratorio_progresion', 'banco_pruebas_fisicas', 'objetivos_habitos'].includes(mod.id)) {
      return 'Evaluaciones Físicas, Progreso & Hábitos';
    }
    if (['ficha_medica', 'kinesiologia_rtp', 'antidopaje', 'salud_femenina', 'psicologia_deportiva'].includes(mod.id)) {
      return 'Salud Clínica, Lesiones & Bienestar';
    }
    if (['nutricion', 'termoregulacion_hidratacion', 'control_hidratacion_peso'].includes(mod.id)) {
      return 'Nutrición Deportiva & Hidratación';
    }
    return 'Ciencias del Deporte & Laboratorio';
  }
  if (mod.areaId === 'area_entrenamiento') {
    if (['tactica', 'abp_balon_parado', 'experiencia_interactiva', 'gemelo_digital_simulador'].includes(mod.id)) {
      return 'Pizarra Táctica, 3D & Simulación';
    }
    if (['videolab', 'banco_videos_analisis'].includes(mod.id)) {
      return 'VideoLab & Análisis Audiovisual';
    }
    return 'Planificación, Sesiones & Cargas';
  }
  if (mod.areaId === 'area_finanzas') {
    if (['finanzas', 'arqueo_caja', 'cuotas_planes_cobros', 'caja_chica_buffet_turnos', 'billetera_virtual'].includes(mod.id)) {
      return 'Tesorería, Cuotas & Cajas ARS$';
    }
    if (['bufet_cantina', 'tienda_oficial', 'patrocinios_sponsors'].includes(mod.id)) {
      return 'Comercial, Tienda & Cantina';
    }
    return 'Administración, Presupuestos & Gobernanza';
  }
  return subarea.shortName || subarea.name;
}

export function getModuleClassification(moduleId: string): ModuleClassificationMeta {
  const mod = MODULE_BY_ID.get(moduleId);
  const subarea = mod ? AREA_BY_ID.get(mod.areaId) : undefined;
  const override = MODULE_CLASSIFICATION_OVERRIDES[moduleId];
  if (override) {
    return {
      moduleId,
      ...override,
    };
  }
  return {
    moduleId,
    domainGroup: mod && subarea ? deriveDefaultDomainGroup(mod, subarea) : 'General',
    purpose: mod?.description || 'Módulo operativo institucional.',
    secondaryLinks: [],
  };
}

export function resolveHierarchyBreadcrumb(
  moduleId: string,
  activeFunctionCodeOrId?: string | null
): HierarchyBreadcrumbResolution | null {
  const mod = MODULE_BY_ID.get(moduleId);
  if (!mod) return null;
  const subarea = AREA_BY_ID.get(mod.areaId) ?? SYSTEM_AREAS[1];
  const principalArea = getPrincipalAreaForAreaId(subarea.id);
  const moduleFunctions = FUNCTIONS_BY_MODULE_ID[mod.id] || [];
  const activeFunction = activeFunctionCodeOrId
    ? moduleFunctions.find(
        (fn) => fn.code === activeFunctionCodeOrId || fn.id === activeFunctionCodeOrId
      ) ||
      ALL_PLATFORM_FUNCTIONS.find(
        (fn) => fn.code === activeFunctionCodeOrId || fn.id === activeFunctionCodeOrId
      )
    : undefined;

  const classification = getModuleClassification(mod.id);
  const secondaryModules = classification.secondaryLinks
    .map((link) => {
      const targetMod = MODULE_BY_ID.get(link.targetModuleId);
      if (!targetMod) return null;
      return {
        module: targetMod,
        principalArea: getPrincipalAreaForModule(targetMod.id),
        label: link.label,
        relationship: link.relationship,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const siblingModules = SYSTEM_MODULES.filter((m) => m.areaId === mod.areaId);

  return {
    principalArea,
    subarea,
    module: mod,
    activeFunction,
    moduleFunctions,
    classification,
    secondaryModules,
    siblingModules,
  };
}

/**
 * Módulos de area_salud que pertenecen al subdominio de evaluaciones/hábitos/nutrición
 * y NO constituyen historia clínica restringida per se.
 */
export const NON_CLINICAL_HEALTH_MODULE_IDS = new Set([
  'progreso_360',
  'evaluaciones',
  'laboratorio_progresion',
  'objetivos_habitos',
  'banco_pruebas_fisicas',
  'recuperacion_wellness',
]);

export const PLATFORM_AUDIT_SUMMARY = {
  totalPrincipalAreas: PRINCIPAL_AREAS.length,
  totalSubareas: SYSTEM_AREAS.length,
  totalModules: SYSTEM_MODULES.length,
  reorganizedModulesCount: Object.values(MODULE_CLASSIFICATION_OVERRIDES).filter(
    (c) => Boolean(c.reorganizedFromAreaId)
  ).length,
};
