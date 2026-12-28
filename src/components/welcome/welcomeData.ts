import {
  ALL_ROLES,
  ROLE_GROUPS,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
} from '../../data/catalog';
import {
  ATHLONIX_ORG_PROFILES,
  ATHLONIX_SECTORS,
} from '../../data/athlonixOrgCatalog';
import {
  ATHLONIX_ROLE_CATEGORIES,
  ATHLONIX_ROLE_PROFILES,
} from '../../data/athlonixRoleCatalog';
import heroArenaImg from '../../assets/images/hero_athletic_arena_1797184780137.jpg';
import aboutCommandImg from '../../assets/images/about_command_telemetry_1797184779346.jpg';
import tacticalStudioImg from '../../assets/images/module_tactical_studio_1797184782117.jpg';
import smartGymImg from '../../assets/images/module_smart_gym_1797184782636.jpg';
import outdoorExpeditionImg from '../../assets/images/module_outdoor_expedition_1797184780925.jpg';
import galleryTorneosImg from '../../assets/images/gallery_torneos_night_1797184780930.jpg';
import { ALL_PLATFORM_FUNCTIONS } from './welcomeCatalogExplorer';
import type { SystemArea, SystemModule } from '../../types/sportpro';

export const WELCOME_IMAGES = {
  heroArena: heroArenaImg,
  aboutCommand: aboutCommandImg,
  tacticalStudio: tacticalStudioImg,
  smartGym: smartGymImg,
  outdoorExpedition: outdoorExpeditionImg,
  galleryTorneos: galleryTorneosImg,
} as const;

export interface VerifiedMetricItem {
  id: string;
  value: number;
  suffix?: string;
  label: string;
  detail: string;
}

export const VERIFIED_PLATFORM_METRICS: VerifiedMetricItem[] = [
  {
    id: 'areas',
    value: SYSTEM_AREAS.length,
    label: 'Áreas en Barra Lateral',
    detail: 'Operación diaria, táctica, salud, finanzas, gimnasio, colonias y gobernanza.',
  },
  {
    id: 'modules',
    value: SYSTEM_MODULES.length,
    label: 'Módulos integrados',
    detail: 'Visibilidad controlada dinámicamente según institución y jerarquía de rol.',
  },
  {
    id: 'functions',
    value: ALL_PLATFORM_FUNCTIONS.length,
    label: 'Funciones internas reales',
    detail: `Capacidades especializadas y gestiones operativas distribuidas en los ${SYSTEM_MODULES.length} módulos.`,
  },
  {
    id: 'sectors',
    value: ATHLONIX_ORG_PROFILES.length,
    suffix: ` / ${ALL_ROLES.length}+${ATHLONIX_ROLE_PROFILES.length}`,
    label: 'Tipos de Institución y Roles',
    detail: `${ATHLONIX_SECTORS.length} sectores configurables, ${ALL_ROLES.length} roles base y ${ATHLONIX_ROLE_PROFILES.length} perfiles especializados.`,
  },
];

export interface AreaEnrichment {
  areaId: string;
  purpose: string;
  userCanDo: string;
  benefit: string;
  permissionSummary: string;
  image: string;
  imageAlt: string;
}

export const AREA_ENRICHMENTS: Record<string, AreaEnrichment> = {
  area_inicio: {
    areaId: 'area_inicio',
    purpose: 'Centralizar la operación diaria del socio, staff o directivo desde el primer ingreso.',
    userCanDo: 'Consultar tablero KPI, alertas vencidas, pulso vivo, recompensas, música/TV y 340+ gestiones universales.',
    benefit: 'Reduce la dispersión operativa reuniendo accesos frecuentes, avisos y estado de la sede en una sola vista.',
    permissionSummary: 'Acceso general según rol; Pulso y Comando Vivo exclusivos de Staff y Dirección.',
    image: aboutCommandImg,
    imageAlt: 'Centro de comando y telemetría operativa en estética negro y rojo LED',
  },
  area_operacion: {
    areaId: 'area_operacion',
    purpose: 'Coordinar el pulso cotidiano de clases, asistencia, turnos, eventos y protocolos críticos.',
    userCanDo: 'Tomar asistencia con QR o planilla, reservar canchas/boxes, duplicar rutinas, abrir tickets o activar SOS 112 / RCP 110 LPM.',
    benefit: 'Asegura continuidad operativa y respuesta inmediata ante contingencias de campo o instalaciones.',
    permissionSummary: 'Calendario, turnos, emergencias y tickets para todos; asistencia y plantillas para Staff y Dirección.',
    image: heroArenaImg,
    imageAlt: 'Complejo deportivo iluminado con líneas LED rojas para operación continua',
  },
  area_personas: {
    areaId: 'area_personas',
    purpose: 'Unificar el ciclo completo de personas, tutores, contratos, pases y recursos humanos sin duplicados.',
    userCanDo: 'Inscribir por formulario adaptativo, emitir pasaporte QR, gestionar retiros de menores, scouting y legajos de RRHH.',
    benefit: 'Mantiene trazabilidad nominal por institución, resguardo de menores y vínculo seguro con familias.',
    permissionSummary: 'Portal de Familias y Pasaporte para socios; Padrón, RRHH, Contratos y Aprobaciones para Staff/Dirección.',
    image: aboutCommandImg,
    imageAlt: 'Gestión centralizada de personas y resguardo institucional',
  },
  area_entrenamiento: {
    areaId: 'area_entrenamiento',
    purpose: 'Planificar cargas, diseñar sesiones tácticas y analizar video o escenarios deportivos avanzados.',
    userCanDo: 'Armar macro/microciclos, dibujar en Pizarra Táctica 2D/3D, etiquetar VideoLab, explorar escena 3D y simular en Gemelo Digital.',
    benefit: 'Conecta la metodología del cuerpo técnico directamente con la agenda y seguimiento del deportista.',
    permissionSummary: 'Planificaciones y Cuaderno DT para Cuerpo Técnico y Dirección; sesiones visibles para deportistas.',
    image: tacticalStudioImg,
    imageAlt: 'Superficie táctica deportiva negra iluminada con vectores LED rojos',
  },
  area_competicion: {
    areaId: 'area_competicion',
    purpose: 'Administrar torneos, partidos, estrategia ABP, arbitraje, tribunal de disciplina, campus, colonias y giras.',
    userCanDo: 'Generar fixtures PRO, designar árbitros, registrar actas, gestionar giras/delegaciones y operar 100 funciones de colonias y campamentos.',
    benefit: 'Centraliza la logística competitiva y recreativa con seguridad en salidas, ratios por edad y cierre documentado.',
    permissionSummary: 'Partidos, Fixture y Campus abiertos a consulta; Giras, Arbitraje, Disciplina y Rivales restringidos por rol.',
    image: galleryTorneosImg,
    imageAlt: 'Pabellón de competencias nocturno con iluminación arquitectónica LED roja',
  },
  area_salud: {
    areaId: 'area_salud',
    purpose: 'Resguardar la salud deportiva y el seguimiento científico con estricto acceso profesional y límite no clínico.',
    userCanDo: 'Gestionar aptos médicos, kinesiología RTP, telemetría GPS/ACWR, nutrición, wellness, VO2/lactato, ISAK, biomecánica y Clean Sport.',
    benefit: 'Protege información médica sensible y coordina al equipo interdisciplinario sin automatizar diagnósticos ni dietas médicas.',
    permissionSummary: 'Datos clínicos y kinesiológicos restringidos a profesionales autorizados (Nutrición, Fisioterapia y Dirección habilitada).',
    image: aboutCommandImg,
    imageAlt: 'Laboratorio de rendimiento y ciencias del deporte con iluminación roja',
  },
  area_instalaciones: {
    areaId: 'area_instalaciones',
    purpose: 'Controlar espacios físicos, sala de musculación, máquinas Smart Gym con QR, lockers, ropero e inventario.',
    userCanDo: 'Administrar cupos de gimnasio, asociar códigos QR por máquina, asignar casilleros, prestar materiales y registrar objetos perdidos.',
    benefit: 'Evita pérdida de equipamiento, agiliza accesos en molinetes y ordena la rotación de salas y cabañas.',
    permissionSummary: 'Espacios, Smart Gym y Lockers para usuarios y staff; Inventario y Ropero para Staff y Dirección.',
    image: smartGymImg,
    imageAlt: 'Sala de musculación y Smart Gym en acero negro con tiras LED rojas',
  },
  area_finanzas: {
    areaId: 'area_finanzas',
    purpose: 'Ordenar ingresos, cuotas en ARS$, becas, asambleas, seguros, bufet POS y tienda institucional.',
    userCanDo: 'Realizar arqueos de caja, emitir comprobantes, administrar becas familiares, pólizas ART, presupuestos por actividad y venta de entradas.',
    benefit: 'Brinda transparencia administrativa y conciliación contable con consulta previa de cuotas por DNI.',
    permissionSummary: 'Suite financiera, caja, becas, seguros y compras exclusivos de Dirección/Administración; Tienda disponible para socios.',
    image: heroArenaImg,
    imageAlt: 'Infraestructura institucional administrada en ARS$',
  },
  area_comunidad: {
    areaId: 'area_comunidad',
    purpose: 'Comunicar a toda la comunidad mediante canales oficiales, videollamadas, encuestas, cursos y documentos firmables.',
    userCanDo: 'Chatear en vivo con llamadas WebRTC, difundir boletines, lanzar encuestas Radar, dictar cursos virtuales y firmar deslindes digitales.',
    benefit: 'Reemplaza canales informales dispersos por comunicación institucional auditada y accesible desde web o móvil.',
    permissionSummary: 'Chat, Noticias, Muro, Encuestas, Cursos y Documentos para toda la comunidad; Email Oficial y Prensa para Staff.',
    image: outdoorExpeditionImg,
    imageAlt: 'Base comunitaria y educación al aire libre con iluminación roja LED',
  },
  area_analitica: {
    areaId: 'area_analitica',
    purpose: 'Convertir los registros operativos y deportivos en reportes ejecutivos comparables.',
    userCanDo: 'Consultar estadísticas colectivas, cruces multidimensionales, comparativas históricas inter-temporada y exportar PDF, Excel/CSV o Word.',
    benefit: 'Facilita decisiones basadas en datos reales de asistencia, cobranza, rendimiento y continuidad.',
    permissionSummary: 'Estadísticas abiertas a la comunidad; Analítica Avanzada, Comparativa y Reportes para Staff y Dirección.',
    image: aboutCommandImg,
    imageAlt: 'Panel analítico comparativo sobre fondo negro con curvas rojo LED',
  },
  area_herramientas: {
    areaId: 'area_herramientas',
    purpose: 'Conectar el ecosistema con códigos QR dinámicos, Google Drive OAuth, automatizaciones y uso PWA/Android.',
    userCanDo: 'Generar Smart QR para carnets o máquinas, vincular archivos con Google Drive mediante OAuth, configurar reglas automáticas y usar modo offline.',
    benefit: 'Integra flujos móviles en cancha o campamento con respaldo directo en la nube del usuario.',
    permissionSummary: 'Hub QR, Drive, Multimedia y Android Hub para usuarios; Automatizaciones y Almacenamiento para Dirección.',
    image: smartGymImg,
    imageAlt: 'Ecosistema conectado con Hub QR e integraciones móviles',
  },
  area_sistema: {
    areaId: 'area_sistema',
    purpose: 'Adaptar la plataforma a la identidad visual, campos personalizados y auditoría interna de cada sede.',
    userCanDo: 'Configurar colores y moneda, ampliar formularios dinámicos, consultar auditoría detallada de cambios y restaurar registros desde papelera.',
    benefit: 'Permite personalizar la experiencia sin alterar el código base ni perder trazabilidad histórica.',
    permissionSummary: 'Exclusivo de Jefes, Administradores, Dueños de Sede y Superadmin.',
    image: heroArenaImg,
    imageAlt: 'Configuración de identidad institucional y gobernanza de sistema',
  },
  area_superadmin: {
    areaId: 'area_superadmin',
    purpose: 'Gobernar múltiples sedes, planes, matrices RBAC de 14 roles, plantillas sectoriales y parámetros globales.',
    userCanDo: 'Dar de alta instituciones, asignar administradores, ajustar visibilidad de barra lateral por rol y consultar reportes inter-sede.',
    benefit: 'Escalabilidad multi-institución con aislamiento estricto por institutionId y auditoría centralizada.',
    permissionSummary: 'Exclusivo del rol Superadmin de plataforma.',
    image: galleryTorneosImg,
    imageAlt: 'Consola global multi-institución en arquitectura oscura LED',
  },
  area_academia: {
    areaId: 'area_academia',
    purpose: 'Organizar escuelas formativas infanto-juveniles, progresión por niveles y seguimiento escolar con las familias.',
    userCanDo: 'Administrar grupos formativos por horario y docente, emitir boletines de progreso técnico y escolar, y compartir novedades por WhatsApp.',
    benefit: 'Integra el desarrollo deportivo con el acompañamiento educativo y la retención en categorías menores.',
    permissionSummary: 'Visible para toda la institución; edición guiada por docentes, entrenadores y dirección.',
    image: tacticalStudioImg,
    imageAlt: 'Área académica formativa y seguimiento de niveles',
  },
  area_logistica_viajes: {
    areaId: 'area_logistica_viajes',
    purpose: 'Planificar flota vehicular, choferes, hojas de ruta, hospedajes y utilería para competencias y giras.',
    userCanDo: 'Controlar VTV/seguros, asignar micros y horarios de partida, distribuir habitaciones y verificar baúles de utilería.',
    benefit: 'Evita imprevistos en viajes de delegaciones con trazabilidad de costos en ARS$ y responsables por turno.',
    permissionSummary: 'Gestión exclusiva para Staff habilitado y Dirección.',
    image: outdoorExpeditionImg,
    imageAlt: 'Logística integral de traslados, flota y delegaciones deportivas',
  },
  area_esports_innovacion: {
    areaId: 'area_esports_innovacion',
    purpose: 'Impulsar divisiones de eSports, torneos virtuales y control de hardware conectado (chalecos GPS, sensores IoT).',
    userCanDo: 'Gestionar rosters de juegos y scrims con rankings ELO, y asignar dispositivos IoT con estado de batería y calibración.',
    benefit: 'Moderniza la propuesta del club sumando innovación tecnológica y disciplinas digitales competitivas.',
    permissionSummary: 'Rosters y scrims abiertos a la comunidad; asignación de hardware IoT para Staff y Dirección.',
    image: smartGymImg,
    imageAlt: 'Innovación tecnológica deportiva, sensores IoT y eSports',
  },
  area_legales_sostenibilidad: {
    areaId: 'area_legales_sostenibilidad',
    purpose: 'Garantizar cumplimiento normativo, salvaguarda infantil, código de ética y compromiso ambiental del club.',
    userCanDo: 'Verificar certificados de antecedentes y protocolos del staff, y registrar acciones de reciclaje, ahorro e impacto comunitario.',
    benefit: 'Protege legalmente a la institución y posiciona al club como referente responsable y sustentable.',
    permissionSummary: 'Cumplimiento y salvaguarda para Dirección; Club Verde abierto a toda la comunidad.',
    image: heroArenaImg,
    imageAlt: 'Gobernanza ética, salvaguarda y sostenibilidad institucional',
  },
  area_acuaticos: {
    areaId: 'area_acuaticos',
    purpose: 'Gestionar escuelas de natación, carriles por ritmo, guardias de guardavidas, calidad de agua y torneos acuáticos.',
    userCanDo: 'Controlar pH/cloro libre, asignar andariveles, habilitar zonas profundas para menores y armar series de competición.',
    benefit: 'Seguridad hídrica preventiva y control operativo completo para natatorios climatizados y piletas de club.',
    permissionSummary: 'Escuela y torneos visibles para toda la sede; seguridad y química del agua para Staff.',
    image: outdoorExpeditionImg,
    imageAlt: 'Disciplinas acuáticas, carriles de natación y seguridad hídrica',
  },
  area_combate_marciales: {
    areaId: 'area_combate_marciales',
    purpose: 'Organizar grados, cinturones, exámenes técnicos, agendas de tatami, sparring controlado y pesajes de combate.',
    userCanDo: 'Validar horas de práctica, emparejar sparring seguro por peso/nivel y llevar llaves de torneos marciales.',
    benefit: 'Reduce riesgos de contacto desproporcionado y ordena la progresión oficial de cinturones y fajas.',
    permissionSummary: 'Progresión y agenda abierta; restricciones médicas de pesaje resguardadas.',
    image: galleryTorneosImg,
    imageAlt: 'Artes marciales, graduaciones de cinturón y tatami',
  },
  area_arte_cultura: {
    areaId: 'area_arte_cultura',
    purpose: 'Coordinar talleres artísticos de danza, música, teatro y canto, salas acústicas, vestuario, muestras y jurados.',
    userCanDo: 'Reservar salas con espejos/instrumentos, administrar préstamos de vestuario y cargar rúbricas de certámenes.',
    benefit: 'Reemplaza planillas dispersas en centros culturales y academias artísticas con control de menores.',
    permissionSummary: 'Habilitado para docentes artísticos, participantes y dirección cultural.',
    image: aboutCommandImg,
    imageAlt: 'Talleres artísticos, música, danza y producción de muestras',
  },
  area_colonias_aire_libre: {
    areaId: 'area_colonias_aire_libre',
    purpose: 'Operar colonias de vacaciones, grupos por edad, ratios líder/niño, retiros autorizados, campamentos y senderos.',
    userCanDo: 'Verificar proporciones seguras por turno, controlar autorizaciones de retiro por DNI/QR y activar contingencias climáticas.',
    benefit: 'Máxima tranquilidad para familias y coordinación de campo en actividades al aire libre.',
    permissionSummary: 'Grupos y retiros visibles por rol; rutas y contingencias bajo Staff y Dirección.',
    image: outdoorExpeditionImg,
    imageAlt: 'Colonias de vacaciones, campamentos educativos y senderismo',
  },
  area_comedores_gastronomia: {
    areaId: 'area_comedores_gastronomia',
    purpose: 'Planificar menús cíclicos, controlar alergias alimentarias con fuente verificada, producción de cocina HACCP y viandas.',
    userCanDo: 'Alertar casos Sin TACC/APLV en despacho, calcular escandallos de raciones en ARS$ y preparar viandas de gira.',
    benefit: 'Cero improvisación en comedores escolares y deportivos con trazabilidad sanitaria.',
    permissionSummary: 'Menús y alergias visibles según rol; producción y bromatología para Staff.',
    image: smartGymImg,
    imageAlt: 'Comedores institucionales, control de alergias y viandas deportivas',
  },
  area_boutique_fitness: {
    areaId: 'area_boutique_fitness',
    purpose: 'Administrar estudios de Pilates Reformer, Yoga, Cycling Indoor y programas grupales con packs de créditos.',
    userCanDo: 'Reservar cama/bici exacta en sala, gestionar listas de espera y controlar aptos de poblaciones especiales.',
    benefit: 'Experiencia premium en estudios boutique con ocupación optimizada y cero sobreventa.',
    permissionSummary: 'Reserva y packs para socios; grilla de instructores y aptos para Staff.',
    image: smartGymImg,
    imageAlt: 'Estudios boutique de Pilates, Yoga y ciclismo indoor',
  },
  area_bienestar_spa: {
    areaId: 'area_bienestar_spa',
    purpose: 'Coordinar cabinas de masoterapia, crioterapia, hidroterapia, pausas activas corporativas y ergonomía laboral.',
    userCanDo: 'Agendar sesiones por cabina y terapeuta, validar contraindicaciones y medir adherencia en empresas asociadas.',
    benefit: 'Integra recuperación física de atletas y programas de bienestar laboral en un único espacio.',
    permissionSummary: 'Agenda para usuarios y terapeutas; notas clínicas protegidas.',
    image: aboutCommandImg,
    imageAlt: 'Cabinas de recuperación, spa deportivo y bienestar laboral',
  },
  area_gestion_publica: {
    areaId: 'area_gestion_publica',
    purpose: 'Gestionar polideportivos municipales, escuelas barriales gratuitas, becas comunitarias y rendición pública.',
    userCanDo: 'Asignar cupos ciudadanos por distrito, auditar padrones sociales y exportar legajos de subsidios en ARS$.',
    benefit: 'Transparencia territorial, equidad de acceso y rendición auditable para municipios y ONGs.',
    permissionSummary: 'Programas barriales abiertos; subsidios y rendición reservados a Dirección.',
    image: heroArenaImg,
    imageAlt: 'Polideportivos municipales, inclusión social y rendición pública',
  },
  area_raqueta_canchas: {
    areaId: 'area_raqueta_canchas',
    purpose: 'Operar clubes de tenis, pádel y squash con grilla de pistas por superficie, luz LED, escaleras de desafíos y taller de encordado.',
    userCanDo: 'Reservar pistas, registrar retos de escalera, tomar órdenes de encordado por tensión en lbs y controlar stock Pro-Shop en ARS$.',
    benefit: 'Centraliza turnos, competencia social interna y taller técnico sin planillas separadas.',
    permissionSummary: 'Pistas, escalera y Pro-Shop accesibles para socios y staff de raqueta.',
    image: galleryTorneosImg,
    imageAlt: 'Deportes de raqueta, reservas de pistas, escaleras y taller de encordado',
  },
  area_deporte_adaptado: {
    areaId: 'area_deporte_adaptado',
    purpose: 'Acompañar programas de deporte adaptado, clasificación funcional, guías deportivos, intérpretes LSA y accesibilidad universal.',
    userCanDo: 'Registrar clasificaciones paradesportivas, asignar guías por turno y auditar sillas deportivas, rampas y grúas natatorias.',
    benefit: 'Garantiza inclusión real, apoyos oportunos y seguridad operativa en cada disciplina adaptada.',
    permissionSummary: 'Clasificación funcional resguardada para Staff; equipamiento y accesos para toda la sede.',
    image: aboutCommandImg,
    imageAlt: 'Deporte adaptado, clasificación funcional y equipamiento accesible',
  },
  area_federaciones_ligas: {
    areaId: 'area_federaciones_ligas',
    purpose: 'Coordinar federaciones, asociaciones y ligas regionales: clubes afiliados, pases interclubes, selecciones y boletines oficiales.',
    userCanDo: 'Validar personería y seguros de clubes, tramitar pases con aranceles en ARS$, citar preselecciones y emitir boletines numerados.',
    benefit: 'Ordena la gobernanza interclubes con trazabilidad reglamentaria y tesorería federativa.',
    permissionSummary: 'Afiliaciones y pases para Dirección; selecciones y boletines visibles para toda la comunidad.',
    image: heroArenaImg,
    imageAlt: 'Federaciones, clubes afiliados, selecciones regionales y boletines oficiales',
  },
  area_turismo_residencias: {
    areaId: 'area_turismo_residencias',
    purpose: 'Administrar pensiones juveniles de atletas, tutorías nocturnas, stages de pretemporada y delegaciones visitantes.',
    userCanDo: 'Controlar camas ocupadas y salidas autorizadas de residentes, y armar paquetes All-Inclusive de pretemporada en ARS$.',
    benefit: 'Articula el cuidado de menores alojados y monetiza la infraestructura recibiendo delegaciones.',
    permissionSummary: 'Gestión operativa exclusiva para Staff de residencias, tutores y Dirección.',
    image: outdoorExpeditionImg,
    imageAlt: 'Residencias deportivas, tutoría juvenil y stages de pretemporada',
  },
  area_marketing_socios: {
    areaId: 'area_marketing_socios',
    purpose: 'Impulsar campañas de captación, seguimiento de leads, programas de referidos, palcos VIP y abonos anuales.',
    userCanDo: 'Convertir clases de prueba en socios activos, medir referidos y asignar palcos corporativos y plateas en ARS$.',
    benefit: 'Acelera el crecimiento de socios y profesionaliza la experiencia Matchday VIP.',
    permissionSummary: 'Embudo comercial para Staff; experiencia VIP y abonos visibles para socios e invitados.',
    image: tacticalStudioImg,
    imageAlt: 'Marketing deportivo, captación de leads, referidos y palcos VIP',
  },
  area_infraestructura_seguridad: {
    areaId: 'area_infraestructura_seguridad',
    purpose: 'Supervisar obras civiles, habilitaciones técnicas, medidores de energía, riego automático, calderas y seguridad edilicia.',
    userCanDo: 'Controlar avance de obras en ARS$, alertas de bomberos, consumo eléctrico/riego, rondas nocturnas y garita de portón.',
    benefit: 'Previene clausuras, optimiza costos energéticos y protege las instalaciones las 24 horas.',
    permissionSummary: 'Obras y planos para Dirección; energía, riego y portería para Staff habilitado.',
    image: smartGymImg,
    imageAlt: 'Infraestructura edilicia, eficiencia energética, riego y seguridad perimetral',
  },
  area_cuerpo_tecnico_dt: {
    areaId: 'area_cuerpo_tecnico_dt',
    purpose: 'Dar al Director Técnico y su cuerpo técnico control integral de alineaciones, XI titular, charlas de vestuario, cambios y estaciones.',
    userCanDo: 'Confirmar esquemas y rotaciones de plantel, guionar charlas por fase de juego, repartir estaciones con AC/PF/Arq. y planificar ventanas de cambio.',
    benefit: 'Alinea a todo el cuerpo técnico antes de cada práctica y agiliza la toma de decisiones en banco el día del partido.',
    permissionSummary: 'Acceso dedicado para Directores Técnicos, Entrenadores, Preparadores Físicos y Dirección.',
    image: tacticalStudioImg,
    imageAlt: 'Cuerpo técnico, alineaciones titulares y planificación de partido para DTs',
  },
  area_pedagogia_profesores: {
    areaId: 'area_pedagogia_profesores',
    purpose: 'Facilitar la labor diaria de profesores y docentes con bitácoras de clase, rúbricas técnicas 1–5, pases de nivel y suplencias.',
    userCanDo: 'Registrar contenidos de cada comisión, evaluar fundamentos técnicos con devolución a familias, tomar suplencias y computar horas cátedra en ARS$.',
    benefit: 'Ordena la continuidad pedagógica entre turnos, reduce ausentismo y transparenta los honorarios docentes.',
    permissionSummary: 'Gestión docente para Profesores y Staff; rúbricas y promociones visibles para alumnos y familias.',
    image: aboutCommandImg,
    imageAlt: 'Pedagogía deportiva, diario de clases, rúbricas y agenda de profesores',
  },
  area_taller_tecnico_dt: {
    areaId: 'area_taller_tecnico_dt',
    purpose: 'Centralizar el banco de drills y espacios reducidos, planes de desarrollo individual (IDP) y reserva de sectores de cancha con kits.',
    userCanDo: 'Diseñar tareas por dimensiones y reglas de provocación, seguir metas IDP mano a mano cada 8 semanas y reservar medias canchas con conos/pecheras.',
    benefit: 'Elimina choques de horarios entre categorías y acelera el crecimiento individual de cada deportista.',
    permissionSummary: 'Drills y sectores para Profesores y Cuerpo Técnico; Plan IDP compartido con el jugador.',
    image: galleryTorneosImg,
    imageAlt: 'Taller metodológico de drills, planes IDP individuales y kits de entrenamiento',
  },
  area_arqueros_especialistas: {
    areaId: 'area_arqueros_especialistas',
    purpose: 'Especializar el entrenamiento de arqueros y las clínicas técnicas por puesto específico con microciclos propios.',
    userCanDo: 'Planificar reflejos, juego aéreo, primer pase con los pies y clínicas sectoriales para pívots, lanzadores, bases o backs.',
    benefit: 'Eleva la calidad técnica específica por puesto sin sobrecargar la sesión táctica grupal.',
    permissionSummary: 'Planificación para Entrenadores, DTs y Preparadores; seguimiento visible para Atletas.',
    image: tacticalStudioImg,
    imageAlt: 'Entrenamiento específico de arqueros y clínicas técnicas por puesto',
  },
  area_running_ciclismo_triatlon: {
    areaId: 'area_running_ciclismo_triatlon',
    purpose: 'Organizar grupos de running por ritmo, ciclismo de ruta/MTB, salidas de trail y entrenamiento de triatlón.',
    userCanDo: 'Controlar zonas pace min/km, series en pista, pelotones por FTP, transiciones T1/T2 y taller mecánico de bicicletas.',
    benefit: 'Da estructura segura a las disciplinas de resistencia y previene fallas mecánicas o sobrecargas.',
    permissionSummary: 'Acceso amplio para atletas de endurance, profesores de fondo y mecánicos habilitados.',
    image: outdoorExpeditionImg,
    imageAlt: 'Grupos de running, ciclismo de ruta, MTB y triatlón al aire libre',
  },
  area_nautica_remo_vela: {
    areaId: 'area_nautica_remo_vela',
    purpose: 'Gestionar guardería náutica de botes y kayaks, seguridad en río con partes de viento/mareas y calendario de regatas.',
    userCanDo: 'Asignar racks y cuotas de amarra en ARS$, revisar cascos y chalecos y registrar hora obligatoria de salida y regreso al agua.',
    benefit: 'Garantiza trazabilidad náutica en el río y preserva el estado de la flota del club.',
    permissionSummary: 'Guardería y reservas visibles para socios; parte de río y regatas operados por Staff náutico.',
    image: outdoorExpeditionImg,
    imageAlt: 'Guardería náutica de botes, kayaks, remo y regatas seguras',
  },
  area_golf_hipica_precision: {
    areaId: 'area_golf_hipica_precision',
    purpose: 'Administrar tee times y hándicaps de golf, establos y pistas hípicas y líneas de tiro con arco.',
    userCanDo: 'Reservar salidas cada 10 minutos, carritos y caddies, asignar turnos equinos y controlar distancias de 18/30/70 metros.',
    benefit: 'Ordena disciplinas de precisión de alto valor con control estricto de seguridad y mantenimiento.',
    permissionSummary: 'Reservas y hándicap para socios y atletas; control de pistas y establos por Staff.',
    image: smartGymImg,
    imageAlt: 'Disciplinas de golf, pistas hípicas y líneas de tiro con arco',
  },
  area_arbitraje_mesas_reglamentos: {
    areaId: 'area_arbitraje_mesas_reglamentos',
    purpose: 'Coordinar el colegio de árbitros, oficiales de mesa de control, planillas oficiales, reloj 24s y revisión de video.',
    userCanDo: 'Publicar ternas semanales, liquidar viáticos y honorarios en ARS$, asignar relojeros y adjuntar actas post-partido.',
    benefit: 'Profesionaliza la conducción arbitral y agiliza la resolución de reclamos o protestas reglamentarias.',
    permissionSummary: 'Operación exclusiva para Staff arbitral, Dirección y Cuerpo Técnico autorizado.',
    image: galleryTorneosImg,
    imageAlt: 'Colegio de árbitros, mesas de control y actas oficiales de torneo',
  },
  area_audiovisual_broadcast_club: {
    areaId: 'area_audiovisual_broadcast_club',
    purpose: 'Operar la TV del club, transmisiones streaming, cámaras tácticas/drones y el archivo fotográfico matchday.',
    userCanDo: 'Armar escaletas en vivo, asignar operadores y relatores, verificar cesión de imagen en menores y publicar galerías.',
    benefit: 'Convierte cada jornada en contenido institucional de alta calidad y resguarda derechos de imagen.',
    permissionSummary: 'Producción y broadcast para Staff de prensa; banco fotográfico habilitado para socios.',
    image: aboutCommandImg,
    imageAlt: 'Producción audiovisual, streaming deportivo y banco fotográfico del club',
  },
  area_odontologia_podologia_preventiva: {
    areaId: 'area_odontologia_podologia_preventiva',
    purpose: 'Prevenir lesiones y riesgos clínicos mediante podología deportiva, protectores bucales y screening cardiológico.',
    userCanDo: 'Registrar baropodometrías y entrega de plantillas, moldes bucales a medida y jornadas de ergometrías y ecocardiogramas.',
    benefit: 'Detecta patologías silenciosas pre-temporada y mejora pisada y protección mandibular en el plantel.',
    permissionSummary: 'Historiales y screening protegidos para Dirección, Salud y ficha personal del Atleta.',
    image: smartGymImg,
    imageAlt: 'Salud preventiva con estudio de pisada, odontología deportiva y cardiología',
  },
  area_becas_patronato_social: {
    areaId: 'area_becas_patronato_social',
    purpose: 'Canalizar la fundación del club, padrinos solidarios, becas de cuota en ARS$, ropero deportivo y acción barrial.',
    userCanDo: 'Vincular socios padrinos con jóvenes becados, rendir aportes en ARS$, administrar colectas de botines y organizar jornadas.',
    benefit: 'Amplía la inclusión social del barrio con transparencia total sobre cada beca otorgada.',
    permissionSummary: 'Participación solidaria abierta a toda la comunidad del club y familias.',
    image: heroArenaImg,
    imageAlt: 'Fundación solidaria, programa de padrinos, becas y jornadas barriales',
  },
  area_eventos_concesiones_ferias: {
    areaId: 'area_eventos_concesiones_ferias',
    purpose: 'Rentabilizar espacios sociales del predio con quinchos, salones, cumpleaños deportivos, foodtrucks y stands.',
    userCanDo: 'Gestionar reservas de parrillas con señas en ARS$, asignar animadores infantiles y habilitar cánones de concesiones.',
    benefit: 'Genera ingresos genuinos durante todo el año y ordena logística eléctrica y limpieza en grandes eventos.',
    permissionSummary: 'Quinchos y cumpleaños abiertos a socios; concesiones y stands administrados por Staff.',
    image: galleryTorneosImg,
    imageAlt: 'Alquiler de quinchos, salones, cumpleaños deportivos y concesiones de predio',
  },
  area_patrimonio_museo_socios_vitalicios: {
    areaId: 'area_patrimonio_museo_socios_vitalicios',
    purpose: 'Preservar la identidad histórica del club mediante el padrón de vitalicios, peñas, subcomisiones y museo de trofeos.',
    userCanDo: 'Organizar reconocimientos de vitalicios, coordinar agendas de peñas oficiales y agendar visitas guiadas al museo.',
    benefit: 'Fortalece el sentido de pertenencia intergeneracional y cuida el patrimonio histórico de la institución.',
    permissionSummary: 'Archivo patrimonial, peñas y visitas abiertas a socios, familias e instituciones invitadas.',
    image: heroArenaImg,
    imageAlt: 'Museo histórico, vitrina de trofeos, peñas y socios vitalicios del club',
  },
  area_deportes_motor_karting: {
    areaId: 'area_deportes_motor_karting',
    purpose: 'Gestionar boxes, tandas cronometradas de karting/automovilismo, verificación técnica y licencias médicas en pista.',
    userCanDo: 'Asignar boxes, registrar vueltas por transponder, validar cascos homologados y completar revisiones de comisarios.',
    benefit: 'Asegura orden operativo y cumplimiento de seguridad mecánica en circuitos y fechas oficiales.',
    permissionSummary: 'Boxes y cronometraje abiertos; verificación técnica y licencias restringidas a Staff.',
    image: aboutCommandImg,
    imageAlt: 'Boxes de karting, telemetría de vueltas y control técnico en pista',
  },
  area_escalada_montana_boulder: {
    areaId: 'area_escalada_montana_boulder',
    purpose: 'Organizar sectores de muro/boulder por grado, trazabilidad de cuerdas y arneses EPI y salidas a montaña.',
    userCanDo: 'Publicar vías V0–V12, rotar presas, registrar factor de caídas de cuerdas y autorizar aseguradores.',
    benefit: 'Eleva la seguridad vertical y mantiene los sectores siempre renovados para escaladores.',
    permissionSummary: 'Rutas y proyectos abiertos; control EPI de arneses y salidas a roca gestionados por Staff.',
    image: outdoorExpeditionImg,
    imageAlt: 'Muro de escalada deportiva, rutas de boulder y seguridad en montaña',
  },
  area_patinaje_hockey_ruedas: {
    areaId: 'area_patinaje_hockey_ruedas',
    purpose: 'Coordinar turnos de pista de patinaje artístico, carrera y hockey sobre ruedas junto a mallas y exámenes.',
    userCanDo: 'Programar pistas musicales, controlar dureza de ruedas y rulemanes, simular mesas de examen y gestionar mallas.',
    benefit: 'Evita superposiciones de música en pista y ordena preparaciones coreográficas y reglamentarias.',
    permissionSummary: 'Pista y mecánica abiertas; mesas de examen y puntuación artística para Staff.',
    image: galleryTorneosImg,
    imageAlt: 'Pista de patinaje artístico, coreografías y equipamiento sobre ruedas',
  },
  area_gimnasia_acrobatica_trampolin: {
    areaId: 'area_gimnasia_acrobatica_trampolin',
    purpose: 'Administrar aparatos olímpicos, progresiones seguras en foso de espuma, códigos de puntaje D+E y músicas.',
    userCanDo: 'Rotar grupos por viga/paralelas/suelo, validar pre-requisitos antes de elementos complejos y calcular notas D+E.',
    benefit: 'Reduce riesgos de lesión por progresiones apresuradas y alinea series con reglamentos oficiales.',
    permissionSummary: 'Aparatos abiertos; armado de series y evaluaciones para Cuerpo Técnico y Atletas.',
    image: smartGymImg,
    imageAlt: 'Gimnasia artística, aparatos olímpicos y progresiones metodológicas',
  },
  area_crossfit_halterofilia_strongman: {
    areaId: 'area_crossfit_halterofilia_strongman',
    purpose: 'Optimizar tarimas olímpicas, cálculo automático de porcentajes 1RM, jueces de tarima y tableros PR/WOD.',
    userCanDo: 'Reservar tarimas, calcular discos por lado de barra, validar intentos con 3 luces blancas y comparar benchmarks.',
    benefit: 'Profesionaliza entrenamientos de fuerza máxima y agiliza torneos internos de halterofilia/powerlifting.',
    permissionSummary: 'Tarimas, 1RM y tableros PR disponibles para socios, atletas y entrenadores.',
    image: smartGymImg,
    imageAlt: 'Tarimas olímpicas de halterofilia, discos calibrados y marcas PR',
  },
  area_esgrima_tiro_olimpico: {
    areaId: 'area_esgrima_tiro_olimpico',
    purpose: 'Controlar pedanas electrificadas, armería de florete/espada/sable, poules a 5 tocados y cuadros a 15.',
    userCanDo: 'Registrar tests de peso/punta de armas, calcular índices V/M en poules y llevar llaves de eliminación directa.',
    benefit: 'Mantiene armas homologadas y agiliza planillas de competencia sin errores de cálculo.',
    permissionSummary: 'Poules y cuadros abiertos; armería y seguridad de líneas reservadas a Staff.',
    image: galleryTorneosImg,
    imageAlt: 'Pedanas de esgrima, armería técnica y cuadros de competencia',
  },
  area_voleibol_beach_voley: {
    areaId: 'area_voleibol_beach_voley',
    purpose: 'Gestionar rotaciones K1/K2, estadística de recepción y bloqueo en indoor más canchas y circuitos de beach vóley.',
    userCanDo: 'Controlar formaciones P1–P6 y líbero, medir positividad de recepción y reservar canchas de arena para duplas.',
    benefit: 'Da respaldo estadístico inmediato por set y ordena circuitos estivales de arena.',
    permissionSummary: 'Beach vóley abierto a todos; rotaciones y scouting técnico para CT y deportistas.',
    image: tacticalStudioImg,
    imageAlt: 'Estadística de rotaciones de vóleibol y circuitos de beach vóley en arena',
  },
  area_rugby_scrum_contacto: {
    areaId: 'area_rugby_scrum_contacto',
    purpose: 'Asegurar acreditación de primeras líneas, talleres de tackle seguro, protocolo HIA y logística de tercer tiempo.',
    userCanDo: 'Validar pasaportes de scrum, bloquear retornos sin alta médica HIA y coordinar menús y anfitriones por camada.',
    benefit: 'Protege la salud cervical y neurológica de jugadores mientras ordena la tradición del tercer tiempo.',
    permissionSummary: 'Tercer tiempo abierto; scrum seguro y protocolo médico HIA restringidos a Staff y Salud.',
    image: outdoorExpeditionImg,
    imageAlt: 'Rugby seguro, formación de primeras líneas, protocolo HIA y tercer tiempo',
  },
  area_hockey_cesped_sintetico: {
    areaId: 'area_hockey_cesped_sintetico',
    purpose: 'Programar riego de canchas sintéticas, analizar variantes de córner corto y gestionar bolsos de arqueras y tiras.',
    userCanDo: 'Coordinar 15 min de riego pre-partido, medir eficacia de arrastradores y controlar subidas entre tiras A/B/C.',
    benefit: 'Evita sanciones por subidas indebidas y mantiene la superficie sintética y kits de arqueras en condiciones.',
    permissionSummary: 'Riego y córner corto para CT y jugadoras; inventario de bolsos y tiras para Staff.',
    image: outdoorExpeditionImg,
    imageAlt: 'Hockey sobre césped sintético, riego de cancha y planificación de córner corto',
  },
  area_basquet_formacion_shooting: {
    areaId: 'area_basquet_formacion_shooting',
    purpose: 'Analizar mapas de lanzamiento y eficiencia eFG% en cancha y organizar ligas callejeras 3x3 estilo FIBA.',
    userCanDo: 'Registrar zonas de tiro y rating +/- por cuarto o gestionar partidos 3x3 a 21 puntos con reloj de 12s.',
    benefit: 'Mejora la selección de tiro formativa y dinamiza torneos rápidos en playones exteriores.',
    permissionSummary: 'Ligas 3x3 abiertas a todos; Shooting Lab y estadística avanzada para CT y deportistas.',
    image: galleryTorneosImg,
    imageAlt: 'Básquetbol, mapa de lanzamientos y torneos 3x3 en playones',
  },
  area_boxeo_olimpico_ring: {
    areaId: 'area_boxeo_olimpico_ring',
    purpose: 'Controlar libretas sanitarias, pesajes semanales, sparring equilibrado, carteleras de veladas y vendajes.',
    userCanDo: 'Verificar aptitud de fondo de ojo/electro, emparejar rounds con guantes 14–16 oz y cargar tarjetas de jurados.',
    benefit: 'Prioriza la integridad física en el ring y garantiza veladas amateur transparentes.',
    permissionSummary: 'Libretas y pesaje protegidos por Salud/Staff; veladas fiscalizadas por Staff.',
    image: smartGymImg,
    imageAlt: 'Boxeo olímpico, ring oficial, control sanitario y sparring seguro',
  },
  area_tenis_mesa_badminton_pickleball: {
    areaId: 'area_tenis_mesa_badminton_pickleball',
    purpose: 'Organizar grillas de mesas de ping-pong y pistas de bádminton/pickleball con rankings Elo y clínicas sociales.',
    userCanDo: 'Reservar mesas/redes, cargar partidos al mejor de 5 sets para recalcular Elo y prestar paddles o plumas.',
    benefit: 'Fomenta competencias niveladas y amplia participación intergeneracional en raqueta indoor.',
    permissionSummary: 'Acceso abierto para reservas, ligas Elo y clínicas recreativas.',
    image: smartGymImg,
    imageAlt: 'Tenis de mesa, bádminton y pickleball con ranking Elo y reservas',
  },
  area_psicopedagogia_coaching_mental: {
    areaId: 'area_psicopedagogia_coaching_mental',
    purpose: 'Impulsar capitanías positivas, acuerdos de vestuario y compatibilidad entre estudio escolar y entrenamientos.',
    userCanDo: 'Elegir capitanes, registrar boletines escolares trimestrales, gestionar permisos por exámenes y turnos de aula.',
    benefit: 'Consolida valores grupales y evita deserción deportiva por exigencias académicas.',
    permissionSummary: 'Tutoría escolar abierta a familias; liderazgo grupal coordinado con CT y Salud.',
    image: aboutCommandImg,
    imageAlt: 'Coaching deportivo, capitanías de plantel y tutoría escolar en club',
  },
  area_relaciones_familia_comisiones: {
    areaId: 'area_relaciones_familia_comisiones',
    purpose: 'Ordenar la red de padres delegados por categoría, turnos de buffet, rifas y fondos comunes de viaje en ARS$.',
    userCanDo: 'Asignar guardias rotativas de padres, emitir actas de división y rendir bonos o rifas en ARS$ por camada.',
    benefit: 'Aporta total transparencia financiera y distribuye equitativamente el apoyo familiar.',
    permissionSummary: 'Participación colaborativa abierta a padres, delegados y Staff institucional.',
    image: heroArenaImg,
    imageAlt: 'Comisión de padres delegados, guardias y fondos de viaje transparentes',
  },
  area_turf_cesped_agronomia: {
    areaId: 'area_turf_cesped_agronomia',
    purpose: 'Llevar la bitácora agronómica de campos de césped natural, alturas de corte, resiembra, riego y maquinaria.',
    userCanDo: 'Registrar cortes en mm, aireaciones, programar sectores de aspersores y controlar service de tractores.',
    benefit: 'Prolonga la vida útil del césped en temporada alta y coordina vedas sin conflictos de agenda.',
    permissionSummary: 'Operación técnica exclusiva de cancheros, mantenimiento y Staff autorizado.',
    image: outdoorExpeditionImg,
    imageAlt: 'Agronomía deportiva, campos de césped natural y riego automatizado',
  },
  area_kiosco_indumentaria_merch_pro: {
    areaId: 'area_kiosco_indumentaria_merch_pro',
    purpose: 'Centralizar pedidos de sublimación textil por talles/dorsales, control de logos y circuito de lavadero post-partido.',
    userCanDo: 'Armar planillas sin dorsales repetidos, verificar sponsors en camisetas y auditar bolsos entregados/retirados.',
    benefit: 'Elimina errores en confección de juegos completos y pérdidas de indumentaria tras cada fecha.',
    permissionSummary: 'Gestión interna para utilería, coordinación deportiva y administración.',
    image: heroArenaImg,
    imageAlt: 'Utilería textil, sublimación de camisetas y control de lavadero',
  },
  area_empleabilidad_pasantias_egresados: {
    areaId: 'area_empleabilidad_pasantias_egresados',
    purpose: 'Conectar ex-deportistas y juveniles con bolsas laborales en sponsors, pasantías internas y transición post-retiro.',
    userCanDo: 'Publicar vacantes compatibles con entrenamientos, asignar tutorías de pasantía y otorgar becas de oficios.',
    benefit: 'Acompaña el proyecto de vida integral del deportista más allá de su etapa competitiva.',
    permissionSummary: 'Comunidad alumni, mentorías y bolsa laboral accesibles para toda la institución.',
    image: aboutCommandImg,
    imageAlt: 'Red de egresados, bolsa laboral con sponsors y pasantías formativas',
  },
  area_compras_licitaciones_patrimonio: {
    areaId: 'area_compras_licitaciones_patrimonio',
    purpose: 'Transparentar compulsas de 3 presupuestos en ARS$, órdenes de compra y trazabilidad de bienes de uso.',
    userCanDo: 'Comparar cotizaciones por precio/plazo, adjuntar remitos conformes y registrar series, garantías y seguros.',
    benefit: 'Fortalece el control patrimonial y la transparencia de inversiones mayores ante comisión directiva.',
    permissionSummary: 'Acceso restringido a Dirección, Tesorería y Superadmin.',
    image: aboutCommandImg,
    imageAlt: 'Licitaciones, compulsa de presupuestos ARS$ y control de bienes de uso',
  },
  area_protocolo_ceremonial_diplomacia: {
    areaId: 'area_protocolo_ceremonial_diplomacia',
    purpose: 'Organizar actos aniversario, abanderados, placas honoríficas y recepción oficial de delegaciones visitantes.',
    userCanDo: 'Armar escaletas minuto a minuto, acreditar comitivas en palco oficial y controlar stock de banderines y presentes.',
    benefit: 'Cuida la imagen institucional y asegura anfitrionía impecable en fechas históricas y clásicos.',
    permissionSummary: 'Planificación y protocolo operados por Staff, Prensa y Comisión Directiva.',
    image: galleryTorneosImg,
    imageAlt: 'Ceremonial institucional, actos aniversario y recepción de delegaciones',
  },
  area_datos_abiertos_calidad_iso: {
    areaId: 'area_datos_abiertos_calidad_iso',
    purpose: 'Sistematizar auditorías internas de calidad, acciones correctivas, índices NPS por área y cumplimiento de SLA.',
    userCanDo: 'Ejecutar checklists mensuales por sector, cerrar no conformidades con causa raíz y medir NPS de socios.',
    benefit: 'Impulsa mejora continua medible en servicios, limpieza, atención y tiempos de respuesta.',
    permissionSummary: 'Tablero de calidad, auditorías e indicadores SLA reservados a Dirección y Superadmin.',
    image: aboutCommandImg,
    imageAlt: 'Auditorías internas de calidad, indicadores NPS y mejora continua',
  },
  area_mi_progreso_fuerza_marca: {
    areaId: 'area_mi_progreso_fuerza_marca',
    purpose: 'Dar a cada deportista, cliente y alumno un diario personal de pesos/series y calculadoras de 1RM, pace y FC.',
    userCanDo: 'Anotar cargas levantadas, calcular porcentajes de 1RM, ritmos min/km, zonas cardíacas y guardar marcas PR.',
    benefit: 'Mide el avance real sesión a sesión con herramientas prácticas integradas sin apps externas.',
    permissionSummary: 'Autogestión abierta para Atletas/Deportistas, Clientes, Alumnos y todo Usuario.',
    image: smartGymImg,
    imageAlt: 'Diario personal de cargas, récords PR y calculadoras 1RM/Pace',
  },
  area_mi_membresia_cuotas_pases: {
    areaId: 'area_mi_membresia_cuotas_pases',
    purpose: 'Facilitar al socio la consulta de sus cuotas en ARS$, envío de comprobantes, pases para invitados y pausas de abono.',
    userCanDo: 'Revisar vencimientos ARS$, adjuntar comprobantes de transferencia, generar pases QR para amigos y pausar por viaje.',
    benefit: 'Evita demoras en recepción y da transparencia total sobre el estado de la membresía.',
    permissionSummary: 'Acceso directo para Clientes, Familias, Alumnos y Usuarios generales.',
    image: heroArenaImg,
    imageAlt: 'Consulta de cuotas ARS$, comprobantes y pases QR de invitado',
  },
  area_mis_reservas_agenda_personal: {
    areaId: 'area_mis_reservas_agenda_personal',
    purpose: 'Centralizar turnos reservados en clases o canchas, check-in QR rápido y búsqueda de compañeros de nivel similar.',
    userCanDo: 'Confirmar o liberar turnos a tiempo, revisar listas de espera y armar partidos con otros socios.',
    benefit: 'Reduce ausencias sin aviso y ayuda a nuevos socios a encontrar compañeros de práctica.',
    permissionSummary: 'Disponible para todos los socios, clientes, deportistas y alumnos.',
    image: galleryTorneosImg,
    imageAlt: 'Agenda personal de clases, check-in QR y búsqueda de compañeros',
  },
  area_estudiante_estudio_examenes: {
    areaId: 'area_estudiante_estudio_examenes',
    purpose: 'Brindar un portal exclusivo para alumnos y estudiantes con cursada, trabajos prácticos, apuntes y constancias.',
    userCanDo: 'Organizar entregas de TPs, fechas de parciales y solicitar constancias de alumno regular o diplomas.',
    benefit: 'Compatibiliza estudio y deporte evitando superposiciones y trámites presenciales.',
    permissionSummary: 'Espacio diseñado para Alumnos, Estudiantes y Deportistas en formación.',
    image: aboutCommandImg,
    imageAlt: 'Portal del estudiante con cursada, apuntes, entregas y constancias',
  },
  area_mi_salud_descanso_chequeos: {
    areaId: 'area_mi_salud_descanso_chequeos',
    purpose: 'Permitir al usuario llevar su chequeo diario de sueño/energía, vigencia de apto médico y tarjeta SOS personal.',
    userCanDo: 'Registrar horas de sueño y fatiga antes de entrenar, controlar cuándo vence su apto y guardar alergias.',
    benefit: 'Fomenta el entrenamiento seguro y evita rechazos en el ingreso por aptos vencidos.',
    permissionSummary: 'Autoregistro personal accesible para Atletas, Clientes, Alumnos y Usuarios.',
    image: aboutCommandImg,
    imageAlt: 'Chequeo diario de bienestar, vigencia de apto físico y tarjeta SOS',
  },
  area_mi_nutricion_agua_viandas: {
    areaId: 'area_mi_nutricion_agua_viandas',
    purpose: 'Ayudar al usuario a cumplir su hidratación diaria en ml, ordenar comidas y reservar viandas sin alérgenos.',
    userCanDo: 'Sumar agua con botones +250/+500 ml, anotar colaciones y encargar menús sin TACC o veggies en sede.',
    benefit: 'Mejora hábitos cotidianos de energía e hidratación con un toque rápido.',
    permissionSummary: 'Herramienta personal abierta a todos los usuarios de la sede.',
    image: smartGymImg,
    imageAlt: 'Contador diario de hidratación en ml y reserva de viandas saludables',
  },
  area_mi_rutina_casa_viaje: {
    areaId: 'area_mi_rutina_casa_viaje',
    purpose: 'Acompañar los días sin visita a la sede con rutinas express sin equipo y cronómetro Tabata/EMOM/AMRAP en vivo.',
    userCanDo: 'Elegir bloques de 15–30 min para casa o viaje y cronometrar rondas de trabajo y descanso en pantalla.',
    benefit: 'Mantiene la continuidad física aun en semanas de viaje, lluvia o exámenes.',
    permissionSummary: 'Acceso libre para Atletas/Deportistas, Clientes, Alumnos y Usuarios.',
    image: outdoorExpeditionImg,
    imageAlt: 'Rutinas express sin equipamiento y temporizador Tabata/EMOM en vivo',
  },
  area_comunidad_desafios_amigos: {
    areaId: 'area_comunidad_desafios_amigos',
    purpose: 'Impulsar la motivación con retos mensuales alcanzables, insignias personales y grupos sociales por ritmo.',
    userCanDo: 'Anotarse a desafíos de asistencia o km, coleccionar logros y sumarse a salidas grupales recreativas.',
    benefit: 'Convierte la constancia en un hábito social compartido y disfrutable.',
    permissionSummary: 'Comunidad participativa abierta a todos los perfiles.',
    image: galleryTorneosImg,
    imageAlt: 'Retos mensuales, insignias personales y salidas grupales de socios',
  },
  area_beneficios_descuentos_comercios: {
    areaId: 'area_beneficios_descuentos_comercios',
    purpose: 'Acercar cupones QR en comercios adheridos y canje de puntos por pases libres, toallas o clases extra.',
    userCanDo: 'Activar descuentos del 10% al 25% en indumentaria o librerías y canjear puntos acumulados por asistencia.',
    benefit: 'Multiplica el valor de la cuota con ahorros concretos y premios por constancia.',
    permissionSummary: 'Beneficios activos para Clientes, Alumnos, Deportistas y Familias.',
    image: heroArenaImg,
    imageAlt: 'Club de beneficios con cupones QR y canje de puntos por premios',
  },
  area_mi_equipamiento_calzado_raqueta: {
    areaId: 'area_mi_equipamiento_calzado_raqueta',
    purpose: 'Controlar kilómetros de desgaste de zapatillas o botines y guardar tensión de encordados o service de bici.',
    userCanDo: 'Sumar km a cada par de calzado y recibir alertas antes de perder amortiguación o grip.',
    benefit: 'Previene lesiones por desgaste oculto y evita olvidar medidas técnicas personales.',
    permissionSummary: 'Bitácora personal abierta a corredores, deportistas y socios.',
    image: smartGymImg,
    imageAlt: 'Control de kilómetros en calzado deportivo y mantenimiento de equipo',
  },
  area_primeros_pasos_induccion_socio: {
    areaId: 'area_primeros_pasos_induccion_socio',
    purpose: 'Guiar a socios y alumnos nuevos con checklist del primer día, explicación de máquinas QR y horarios de sede.',
    userCanDo: 'Seguir pasos simples de bienvenida, consultar horarios de pileta/sala y leer normas claras.',
    benefit: 'Elimina la incertidumbre inicial y mejora la experiencia desde el primer ingreso.',
    permissionSummary: 'Guía pública y de bienvenida accesible para todo Usuario y Cliente.',
    image: heroArenaImg,
    imageAlt: 'Guía de bienvenida, checklist del primer día y horarios de atención',
  },
  area_autoservicio_tramites_sugerencias: {
    areaId: 'area_autoservicio_tramites_sugerencias',
    purpose: 'Permitir trámites administrativos sin hacer fila y abrir un buzón participativo de ideas con votación.',
    userCanDo: 'Pedir cambios de horario o facturas ARS$ con ticket y votar propuestas de mejoras en el club.',
    benefit: 'Ahorra tiempo al cliente y canaliza sugerencias reales hacia la mejora continua.',
    permissionSummary: 'Autogestión abierta a Clientes, Alumnos, Familias y Socios.',
    image: aboutCommandImg,
    imageAlt: 'Autogestión de trámites, facturas ARS$ y buzón participativo de ideas',
  },
  area_mis_partidos_highlights_carnet: {
    areaId: 'area_mis_partidos_highlights_carnet',
    purpose: 'Ofrecer a cada deportista su historial propio de partidos, minutos, goles/puntos, clips y diplomas.',
    userCanDo: 'Llevar cuenta de titularidades y minutos de temporada y guardar sus highlights y menciones.',
    benefit: 'Da protagonismo al deportista y conserva sus recuerdos de cada torneo.',
    permissionSummary: 'Disponible para Atletas/Deportistas, Alumnos y Familias.',
    image: galleryTorneosImg,
    imageAlt: 'Planilla personal de partidos, minutos, goles, clips y diplomas',
  },
  area_educacion_financiera_becas_alumno: {
    areaId: 'area_educacion_financiera_becas_alumno',
    purpose: 'Mostrar en vivo cuántas clases quedan en el pack mensual y facilitar solicitudes de becas o descuento familiar.',
    userCanDo: 'Controlar créditos recuperables antes del vencimiento y calcular ahorros por hermanos o beca ARS$.',
    benefit: 'Da claridad sobre el aprovechamiento del abono y facilita el acceso a becas.',
    permissionSummary: 'Portal económico claro para Clientes, Estudiantes y Familias.',
    image: heroArenaImg,
    imageAlt: 'Saldo de créditos de clases, becas estudiantiles y ahorro familiar ARS$',
  },
  area_seguridad_personal_retiro_seguro: {
    areaId: 'area_seguridad_personal_retiro_seguro',
    purpose: 'Resguardar teléfonos SOS, obra social, adultos autorizados a retirar menores y avisos rápidos de demora al profe.',
    userCanDo: 'Actualizar contactos de emergencia con DNI y avisar en 2 toques si llega 10 min tarde o falta por examen.',
    benefit: 'Brinda tranquilidad a familias y mantiene informado al profesor en tiempo real.',
    permissionSummary: 'Cuidado personal y familiar abierto a todos los usuarios.',
    image: outdoorExpeditionImg,
    imageAlt: 'Contactos SOS, retiros autorizados de menores y aviso rápido al profe',
  },
  area_accesibilidad_idiomas_lectura: {
    areaId: 'area_accesibilidad_idiomas_lectura',
    purpose: 'Adaptar canales de notificación sin spam y ofrecer lectura simple, alto contraste y texto ampliado.',
    userCanDo: 'Configurar horarios de silencio, elegir WhatsApp o Email y activar tamaño de letra más cómodo.',
    benefit: 'Garantiza una plataforma amigable e inclusiva para todas las edades y perfiles.',
    permissionSummary: 'Preferencias personales disponibles para los 14 roles de usuario.',
    image: aboutCommandImg,
    imageAlt: 'Preferencias de notificaciones, modo lectura simple y accesibilidad visual',
  },
};

export interface SpotlightModuleCard {
  id: string;
  moduleId: string;
  categoryLabel: string;
  title: string;
  summary: string;
  highlights: string[];
  rolesNote: string;
  benefit: string;
  image: string;
  imageAlt: string;
}

export const SPOTLIGHT_MODULES: SpotlightModuleCard[] = [
  {
    id: 'spot-tactica',
    moduleId: 'tactica',
    categoryLabel: 'Entrenamiento y Táctica',
    title: 'Pizarra Táctica PRO, VideoLab & Escena 3D',
    summary:
      'Diseño de formaciones en Modo Estudio, jugadas animadas, estrategia ABP de balón parado, análisis de video con clips y simulador What-If.',
    highlights: [
      'Pizarra táctica 2D/3D a pantalla completa',
      'Etiquetado de clips y marcadores temporales en VideoLab',
      'Simulación predictiva de cargas y fatiga en Gemelo Digital',
    ],
    rolesNote: 'Cuerpo Técnico, DT, Preparador Físico y consulta de Atletas',
    benefit: 'Estandariza la preparación de partidos y la comunicación visual con el plantel.',
    image: tacticalStudioImg,
    imageAlt: 'Cancha táctica negra con trayectorias en rojo LED',
  },
  {
    id: 'spot-salud',
    moduleId: 'ficha_medica',
    categoryLabel: 'Rendimiento y Salud · 19 Módulos',
    title: 'Ciencias del Deporte, Ficha Médica & Telemetría GPS',
    summary:
      'Control de aptos médicos con firma digital, rehabilitación kinesiológica RTP, carga externa GPS/ACWR, nutrición, ISAK, VO2/lactato y biomecánica.',
    highlights: [
      'Historial médico-deportivo con control estricto de privacidad',
      'Protocolo Return to Play, Wellness diario y Salud Femenina',
      'Sin diagnósticos automáticos ni dietas médicas sin validación profesional',
    ],
    rolesNote: 'Acceso segmentado para Nutricionistas, Fisioterapeutas y Staff habilitado',
    benefit: 'Previene sobrecargas y cuida datos sensibles cumpliendo reglas de privacidad clínica.',
    image: aboutCommandImg,
    imageAlt: 'Estación de análisis biométrico y seguimiento de salud deportiva',
  },
  {
    id: 'spot-gimnasio',
    moduleId: 'smart_gym',
    categoryLabel: 'Instalaciones y Smart Gym',
    title: 'Smart Gym QR, Lockers, Accesos e Inventario',
    summary:
      'Administración integral de salas de musculación, membresías, máquinas con código QR interactivo, casilleros, ropero de talles e inventario.',
    highlights: [
      'Escaneo Smart QR en cada máquina y carnet del socio',
      'Control de molinetes, lockers asignados y vencimientos de pase',
      'Trazabilidad de préstamos de material y objetos perdidos',
    ],
    rolesNote: 'Socios en consulta/QR; Staff y Dirección en administración de stock',
    benefit: 'Agiliza el ingreso diario y reduce pérdidas de equipamiento institucional.',
    image: smartGymImg,
    imageAlt: 'Sala de musculación negra con iluminación vertical roja LED',
  },
  {
    id: 'spot-torneos',
    moduleId: 'torneos_fixture',
    categoryLabel: 'Competición y Colonias',
    title: 'Torneos & Fixture PRO, Giras y Colonias / Campamentos',
    summary:
      'Generación de llaves y tablas en vivo, designaciones arbitrales, tribunal disciplinario, logística de giras y herramientas integrales para colonias.',
    highlights: [
      'Cruces automáticos, actas de partido y scouting de rivales',
      'Ratios configurables por edad, rutas, clima y entregas seguras de menores',
      'Registro ambiental con bloqueo estricto de geodatos GPS',
    ],
    rolesNote: 'Organizadores, Árbitros, Coordinadores de Colonia y Familias',
    benefit: 'Cubre desde torneos federados hasta campamentos educativos con reglas claras.',
    image: galleryTorneosImg,
    imageAlt: 'Estadio cubierto de competición iluminado con bandas rojas LED',
  },
  {
    id: 'spot-familias',
    moduleId: 'portal_familias',
    categoryLabel: 'Personas, Familias & Seguridad',
    title: 'Padrón 360°, Portal de Familias & Emergencias SOS',
    summary:
      'Alta unificada anti-duplicados, vinculación multi-institución, consentimientos de menores, retiros autorizados y respuesta SOS 112 con metrónomo RCP.',
    highlights: [
      'Aprobación de ingresos, carnet QR digital y consulta de cuota por DNI',
      'Autorizaciones firmadas para salidas, viajes y uso de imagen',
      'Botón SOS institucional con alarma sonora y guía RCP 110 LPM',
    ],
    rolesNote: 'Padres/Tutores, Socios, Staff y Dirección con permisos granulares',
    benefit: 'Brinda tranquilidad a las familias y respaldo legal verificable a la institución.',
    image: outdoorExpeditionImg,
    imageAlt: 'Base de actividades y campamento iluminada con balizas rojas LED',
  },
  {
    id: 'spot-finanzas',
    moduleId: 'finanzas',
    categoryLabel: 'Administración en ARS$ & Comunidad',
    title: 'Finanzas ARS$, Bufet POS, WebRTC & Google Drive',
    summary:
      'Cobros, deudores, becas por hermanos, actas de asamblea, seguros ART, punto de venta, chat en vivo con videollamadas y sincronización con Google Drive.',
    highlights: [
      'Arqueo de caja por turno, presupuestos y tienda de entradas/kit',
      'Chat institucional con audio/video WebRTC y boletines segmentados',
      'Exportación local a PDF, Excel, Word (.docx) y CSV sin servicios pagos',
    ],
    rolesNote: 'Dirección en finanzas y asambleas; toda la comunidad en comunicación y Drive',
    benefit: 'Unifica gestión económica, documental y comunicacional bajo una misma sede.',
    image: heroArenaImg,
    imageAlt: 'Complejo administrativo y deportivo de alto nivel nocturno',
  },
];

export interface BenefitItem {
  id: string;
  number: string;
  title: string;
  description: string;
  evidence: string;
}

export const PLATFORM_BENEFITS: BenefitItem[] = [
  {
    id: 'ben-isolation',
    number: '01',
    title: 'Aislamiento estricto multi-institución',
    description:
      'Una misma cuenta puede vincularse a múltiples clubes, gimnasios o colonias con roles distintos, manteniendo sus datos y permisos completamente separados por sede.',
    evidence: 'Controlado por institutionId en cliente, servidor y reglas de base de datos.',
  },
  {
    id: 'ben-rbac',
    number: '02',
    title: 'Permisos granulares reales en 14 roles',
    description:
      'Cada área respeta la función de Superadmin, Dirección, Cuerpo Técnico, Salud, Deportista o Usuario General, ocultando o protegiendo acciones según jerarquía.',
    evidence: '14 roles base + 100 perfiles especializados configurables.',
  },
  {
    id: 'ben-privacy',
    number: '03',
    title: 'Resguardo de menores y privacidad clínica',
    description:
      'Los datos médicos, kinesiológicos y nutricionales se restringen a profesionales habilitados; los menores exigen tutor legal, consentimientos y fuente declarada.',
    evidence: 'Sin diagnósticos ni dietas automáticas; bloqueo de geodatos sensibles en flora/fauna.',
  },
  {
    id: 'ben-qr-offline',
    number: '04',
    title: 'Acceso ágil con Smart QR y soporte PWA',
    description:
      'Lectura inmediata de carnets, máquinas de gimnasio y asistencias desde navegador o dispositivo Android con indicador offline y acciones en cola.',
    evidence: 'Hub QR Inteligente, Android Hub y Service Worker PWA integrados.',
  },
  {
    id: 'ben-reports',
    number: '05',
    title: 'Exportación documental completa sin sobrecostos',
    description:
      'Generación de actas, planillas de asistencia, informes ejecutivos y carnets en PDF, Excel/CSV y Word directamente en la plataforma.',
    evidence: 'Implementado con jspdf, exceljs y docx en ejecución local.',
  },
  {
    id: 'ben-audit',
    number: '06',
    title: 'Trazabilidad y cierres auditables',
    description:
      'Historial de altas, ediciones, aprobaciones, cobros de cuotas en ARS$ y actas bloqueables con enmiendas aditivas para conservar la memoria institucional.',
    evidence: 'Módulos dedicados de Auditoría, Gobernanza y Papelera de recuperación.',
  },
];

export interface WorkflowStepItem {
  step: string;
  title: string;
  description: string;
  detail: string;
}

export const WORKFLOW_STEPS: WorkflowStepItem[] = [
  {
    step: '01',
    title: 'Explorá el ecosistema',
    description: `Recorré las ${SYSTEM_AREAS.length} áreas, ${SYSTEM_MODULES.length} módulos reales y niveles de permisos disponibles antes de ingresar.`,
    detail: 'Información transparente sin exponer datos internos.',
  },
  {
    step: '02',
    title: 'Pulsá «INICIAR SESIÓN»',
    description: 'Accedé al núcleo interactivo original para iniciar sesión, crear cuenta, vincular sede o recuperar clave.',
    detail: 'Compatible con correo institucional, Google o credencial USR.',
  },
  {
    step: '03',
    title: 'Seleccioná institución y rol',
    description: 'Entrá a tu club, gimnasio, academia o colonia con el perfil operativo asignado para esa sede.',
    detail: 'Formularios adaptativos según tipo de organización.',
  },
  {
    step: '04',
    title: 'Operá tus módulos autorizados',
    description: 'Trabajá en tu panel con barra lateral inteligente, accesos favoritos, Modo Estudio y herramientas diarias.',
    detail: 'Solo ves y editás lo que corresponde a tu rol.',
  },
  {
    step: '05',
    title: 'Conectá equipo, campo y reportes',
    description: 'Coordiná asistencia QR, pizarra, salud, finanzas ARS$, familias y exportaciones PDF/Excel en un mismo entorno.',
    detail: 'Trazabilidad completa de principio a fin.',
  },
];

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  caption: string;
  image: string;
  aspect: 'wide' | 'square' | 'tall';
}

export const WELCOME_GALLERY: GalleryItem[] = [
  {
    id: 'gal-arena',
    title: 'Complejo Multisede en Operación Nocturna',
    category: 'Infraestructura & Sedes',
    caption: 'Arquitectura unificada para clubes polideportivos, complejos de canchas y sedes conectadas.',
    image: heroArenaImg,
    aspect: 'wide',
  },
  {
    id: 'gal-telemetry',
    title: 'Centro de Telemetría y Ciencias del Deporte',
    category: 'Rendimiento & Salud',
    caption: 'Monitoreo de cargas, wellness, VO2, ISAK y protocolos RTP con acceso restringido por rol.',
    image: aboutCommandImg,
    aspect: 'square',
  },
  {
    id: 'gal-tactical',
    title: 'Pizarra Táctica PRO & Estrategia ABP',
    category: 'Entrenamiento & Táctica',
    caption: 'Formaciones, movimientos animados, VideoLab y simulador What-If en Modo Estudio.',
    image: tacticalStudioImg,
    aspect: 'square',
  },
  {
    id: 'gal-gym',
    title: 'Sala Smart Gym con Trazabilidad QR',
    category: 'Instalaciones & Gimnasio',
    caption: 'Control de aforo, lockers, equipaciones y guías interactivas QR por aparato.',
    image: smartGymImg,
    aspect: 'square',
  },
  {
    id: 'gal-outdoor',
    title: 'Colonias, Campamentos y Rutas Educativas',
    category: 'Aire Libre & Recreación',
    caption: 'Gestión de turnos, ratios por edad, retiros autorizados y observación ambiental sin GPS.',
    image: outdoorExpeditionImg,
    aspect: 'square',
  },
  {
    id: 'gal-torneos',
    title: 'Pabellón de Torneos & Fixture PRO',
    category: 'Competición & Eventos',
    caption: 'Llaves, tablas, designaciones arbitrales, actas y ticketing oficial en una sola vista.',
    image: galleryTorneosImg,
    aspect: 'wide',
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const PLATFORM_FAQS: FaqItem[] = [
  {
    id: 'faq-what',
    question: '¿Qué es SPORTPRO UNIVERSE y qué tipo de organizaciones pueden usarla?',
    answer:
      'Es una plataforma de gestión integral pensada para clubes deportivos, gimnasios, academias formativas, complejos multi-cancha, centros de alto rendimiento, colonias y campamentos educativos. Adapta formularios, roles y módulos según el sector seleccionado entre 100 perfiles institucionales.',
  },
  {
    id: 'faq-login',
    question: '¿Cómo accedo al sistema o creo mi cuenta?',
    answer:
      'Al pulsar «INICIAR SESIÓN» se despliega la pantalla de acceso original con el núcleo interactivo. Desde allí podés ingresar con tus credenciales o Google, registrarte vinculándote a una institución existente por código, dar de alta una sede nueva o recuperar tu acceso.',
  },
  {
    id: 'faq-session',
    question: 'Si ya tengo una sesión abierta, ¿tengo que recorrer la bienvenida cada vez?',
    answer:
      'No. Cuando tu sesión está activa, la aplicación respeta el comportamiento existente y te dirige directamente a tu panel principal de trabajo.',
  },
  {
    id: 'faq-roles',
    question: '¿Qué roles y permisos existen dentro de una institución?',
    answer:
      'Trabaja con 14 roles principales (Superadmin, Presidente, Administrador, Dueño de Gimnasio, Director Técnico, Profesor, Entrenador, Preparador Físico, Nutricionista, Fisioterapeuta, Atleta/Deportista, Cliente, Alumno y Usuario general) y 100 perfiles específicos. Un mismo usuario puede tener roles distintos en diferentes instituciones.',
  },
  {
    id: 'faq-privacy',
    question: '¿Cómo se protegen los datos médicos y de menores de edad?',
    answer:
      'Los módulos clínicos, kinesiológicos, nutricionales y psicológicos están restringidos a profesionales autorizados y no generan diagnósticos ni dietas automáticas. Para participantes menores se exigen verificaciones de adulto responsable, consentimientos específicos, fuentes declaradas en alergias y autorizaciones de retiro.',
  },
  {
    id: 'faq-tools',
    question: '¿Puedo consultar cuotas o usar códigos QR antes o durante la operación?',
    answer:
      'Sí. La pantalla de acceso original mantiene la verificación rápida de mensualidad por DNI y el acceso Smart QR, mientras que dentro del sistema se integra el Hub QR Inteligente para carnets, máquinas de gimnasio y registro de asistencias.',
  },
];

export function getWelcomeAreaGroups(): Array<{
  area: SystemArea;
  modules: SystemModule[];
  enrichment: AreaEnrichment;
}> {
  return SYSTEM_AREAS.map((area) => ({
    area,
    modules: SYSTEM_MODULES.filter((m) => m.areaId === area.id),
    enrichment: AREA_ENRICHMENTS[area.id] ?? AREA_ENRICHMENTS.area_inicio,
  }));
}

export {
  ALL_PLATFORM_FUNCTIONS,
  ALL_ROLES,
  ATHLONIX_ROLE_CATEGORIES,
  ROLE_GROUPS,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
};
