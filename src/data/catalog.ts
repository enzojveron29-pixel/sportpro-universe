import type {
  EmergencyType,
  Institution,
  ModuleItem,
  SportProRole,
  SystemArea,
  SystemModule,
} from '../types/sportpro.ts';

export const ROLE_GROUPS: Array<{ group: string; roles: SportProRole[] }> = [
  { group: 'Plataforma Global', roles: ['Superadmin'] },
  { group: 'Jefes & Alta Dirección', roles: ['Presidente', 'Administrador', 'Dueño de Gimnasio'] },
  { group: 'Profesores & Cuerpo Técnico', roles: ['Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico'] },
  { group: 'Salud & Ciencias del Deporte', roles: ['Nutricionista', 'Fisioterapeuta'] },
  { group: 'Deportistas, Clientes & Usuarios', roles: ['Atleta/Deportista', 'Cliente', 'Alumno', 'Usuario general'] },
];

export const ALL_ROLES: SportProRole[] = ROLE_GROUPS.flatMap((g) => g.roles);

const LEADERSHIP_ROLES: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const COACH_ROLES: SportProRole[] = ['Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico'];
const HEALTH_ROLES: SportProRole[] = ['Nutricionista', 'Fisioterapeuta'];
const MEMBER_ROLES: SportProRole[] = ['Atleta/Deportista', 'Cliente', 'Alumno', 'Usuario general'];
const STAFF_ROLES: SportProRole[] = [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES];
const COMPETITIVE_ROLES: SportProRole[] = [...STAFF_ROLES, 'Atleta/Deportista'];
const PRACTICE_MEMBER_ROLES: SportProRole[] = [...STAFF_ROLES, 'Atleta/Deportista', 'Cliente', 'Alumno'];
const ACADEMIC_ROLES: SportProRole[] = [...LEADERSHIP_ROLES, 'Profesor', 'Entrenador', 'Director Técnico (DT)', ...HEALTH_ROLES, 'Atleta/Deportista', 'Alumno', 'Usuario general'];
const CLUB_FAMILY_ROLES: SportProRole[] = [...STAFF_ROLES, 'Atleta/Deportista', 'Alumno', 'Usuario general'];
const GYM_STUDIO_ROLES: SportProRole[] = [...LEADERSHIP_ROLES, 'Profesor', 'Entrenador', 'Preparador Físico', ...HEALTH_ROLES, 'Atleta/Deportista', 'Cliente', 'Usuario general'];

export const SYSTEM_AREAS: SystemArea[] = [
  { id: 'area_superadmin', number: 1, name: 'Administración de Plataforma', shortName: 'Superadmin', description: 'Consola global multi-sede, RBAC, planes, auditoría y editor maestro.', superadminOnly: true },
  { id: 'area_inicio', number: 2, name: 'Inicio', shortName: 'Inicio', description: 'Panel principal, pulso vivo, alertas, portal personal y gestiones universales.' },
  { id: 'area_operacion', number: 3, name: 'Operación Diaria', shortName: 'Operación', description: 'Asistencia, calendario, turnos, eventos, emergencias 112 y mesa de ayuda.' },
  { id: 'area_personas', number: 4, name: 'Personas y Plantel', shortName: 'Personas', description: 'Padrón 360°, inscripciones, familias, RRHH, scouting, contratos y pases.' },
  { id: 'area_entrenamiento', number: 5, name: 'Entrenamiento y Táctica', shortName: 'Táctica', description: 'Periodización, sesiones, pizarra táctica, VideoLab, 3D y Gemelo Digital.' },
  { id: 'area_competicion', number: 6, name: 'Competición y Torneos', shortName: 'Torneos', description: 'Partidos, scouting rival, ABP, fixture PRO, arbitraje, disciplina y giras.' },
  { id: 'area_salud', number: 7, name: 'Rendimiento y Salud', shortName: 'Salud & Lab', description: 'Ciencias del deporte, ficha médica, GPS, kinesiología, VO2, ISAK y biomecánica.' },
  { id: 'area_instalaciones', number: 8, name: 'Instalaciones y Gimnasio', shortName: 'Gimnasio', description: 'Espacios, socios de gimnasio, máquinas Smart QR, lockers, inventario y ropero.' },
  { id: 'area_finanzas', number: 9, name: 'Administración y Finanzas', shortName: 'Finanzas', description: 'Suite institucional en ARS$, caja, becas, bufet POS, sponsors y tienda.' },
  { id: 'area_comunidad', number: 10, name: 'Comunidad y Comunicación', shortName: 'Comunidad', description: 'Chat en vivo con llamadas WebRTC, noticias, muro, prensa, encuestas y cursos.' },
  { id: 'area_analitica', number: 11, name: 'Analítica e Informes', shortName: 'Analítica', description: 'Estadísticas deportivas, analítica predictiva, comparativa histórica y reportes.' },
  { id: 'area_herramientas', number: 12, name: 'Herramientas e Integraciones', shortName: 'Integraciones', description: 'Hub QR inteligente, Google Drive OAuth, automatizaciones, multimedia y Android.' },
  { id: 'area_sistema', number: 13, name: 'Configuración y Sistema', shortName: 'Sistema', description: 'Ajustes generales, Diseñador Universo, campos dinámicos, auditoría y papelera.' },
  { id: 'area_academia', number: 14, name: 'Academia, Escuelas y Formación', shortName: 'Academia', description: 'Escuelas formativas infanto-juveniles, niveles técnicos, boletines y seguimiento escolar.' },
  { id: 'area_logistica_viajes', number: 15, name: 'Logística, Flota y Delegaciones', shortName: 'Logística', description: 'Flota vehicular, choferes, hojas de ruta, hospedajes, habitaciones y utilería de viaje.' },
  { id: 'area_esports_innovacion', number: 16, name: 'eSports, Simulación e Innovación', shortName: 'Innovación', description: 'Rosters de eSports, scrims, rankings, wearables, chalecos GPS y sensores IoT.' },
  { id: 'area_legales_sostenibilidad', number: 17, name: 'Legales, Gobernanza y Club Sostenible', shortName: 'Sostenibilidad', description: 'Salvaguarda al menor, código de ética, cumplimiento legal y programas de club verde.' },
  { id: 'area_acuaticos', number: 18, name: 'Disciplinas Acuáticas y Natatorios', shortName: 'Acuáticos', description: 'Escuela de natación, carriles por ritmo, guardavidas, calidad de agua y torneos acuáticos.' },
  { id: 'area_combate_marciales', number: 19, name: 'Artes Marciales y Deportes de Combate', shortName: 'Combate', description: 'Grados, cinturones, mesas de examen, gestión de tatami, sparring seguro, pesaje y llaves.' },
  { id: 'area_arte_cultura', number: 20, name: 'Arte, Danza, Música y Cultura', shortName: 'Arte & Cultura', description: 'Talleres artísticos, ensambles, salas acústicas, muestras, vestuario, escenografía y jurados.' },
  { id: 'area_colonias_aire_libre', number: 21, name: 'Colonias, Campamentos y Aire Libre', shortName: 'Colonias', description: 'Colonias de vacaciones, ratios líder/niño, retiros autorizados, campamentos, senderos y clima.' },
  { id: 'area_comedores_gastronomia', number: 22, name: 'Comedores, Cocina y Seguridad Alimentaria', shortName: 'Comedores', description: 'Menús cíclicos, control de alergias con fuente verificada, cocina HACCP, raciones y viandas.' },
  { id: 'area_boutique_fitness', number: 23, name: 'Estudios Boutique, Pilates, Yoga y Fitness', shortName: 'Boutique Fit', description: 'Reserva exacta de camas Reformer/bicis, grilla grupal, packs de créditos y poblaciones especiales.' },
  { id: 'area_bienestar_spa', number: 24, name: 'Bienestar, Spa Deportivo y Recuperación', shortName: 'Bienestar & Spa', description: 'Cabinas, masoterapia, crioterapia, hidroterapia, pausas activas y bienestar laboral.' },
  { id: 'area_gestion_publica', number: 25, name: 'Gestión Pública, Municipal y Programas Sociales', shortName: 'Sector Público', description: 'Polideportivos municipales, cupos sociales gratuitos, becas comunitarias y rendición pública.' },
  { id: 'area_raqueta_canchas', number: 26, name: 'Deportes de Raqueta, Pistas y Rankings', shortName: 'Raqueta & Pistas', description: 'Tenis, pádel y squash: grilla de canchas, escaleras internas, desafíos, encordado y pro-shop.' },
  { id: 'area_deporte_adaptado', number: 27, name: 'Deporte Adaptado, Inclusión y Paradesporto', shortName: 'Adaptado', description: 'Clasificación funcional, apoyos técnicos, sillas deportivas, accesibilidad universal y traslados.' },
  { id: 'area_federaciones_ligas', number: 28, name: 'Federaciones, Asociaciones y Ligas Regionales', shortName: 'Federaciones', description: 'Afiliación de clubes, pases federados, selecciones regionales, boletines y reglamentos.' },
  { id: 'area_turismo_residencias', number: 29, name: 'Residencias, Pretemporadas y Turismo Deportivo', shortName: 'Residencias', description: 'Pensión juvenil de atletas, tutoría residencial, stages de pretemporada y delegaciones visitantes.' },
  { id: 'area_marketing_socios', number: 30, name: 'Marketing, Captación y Experiencia VIP', shortName: 'Marketing', description: 'Campañas de captación, programa de referidos, hospitality, palcos VIP y abonos anuales.' },
  { id: 'area_infraestructura_seguridad', number: 31, name: 'Infraestructura, Energía y Seguridad Edilicia', shortName: 'Infraestructura', description: 'Obras civiles, habilitaciones técnicas, medidores de energía/riego, vigilancia y control de portón.' },
  { id: 'area_cuerpo_tecnico_dt', number: 32, name: 'Cuerpo Técnico, Charlas y Dirección de Equipo', shortName: 'Cuerpo Técnico', description: 'XI titular, rotaciones, charlas de vestuario, plan de partido, ventanas de cambios y mesa del staff DT.' },
  { id: 'area_pedagogia_profesores', number: 33, name: 'Pedagogía, Clases y Gestión de Profesores', shortName: 'Profesores', description: 'Diario docente por comisión, rúbricas técnicas 1–5, pases de nivel, suplencias y horas cátedra ARS$.' },
  { id: 'area_taller_tecnico_dt', number: 34, name: 'Taller Metodológico, Drills y Desarrollo Individual', shortName: 'Taller Técnico', description: 'Constructor de tareas/drills y espacios reducidos, planes IDP mano a mano y reserva de zonas/kits.' },
  { id: 'area_arqueros_especialistas', number: 35, name: 'Entrenamiento Específico de Arqueros y Puestos', shortName: 'Arqueros & Puestos', description: 'Escuela de arqueros, reflejos, juego aéreo/pies y clínicas técnicas específicas por puesto de juego.' },
  { id: 'area_running_ciclismo_triatlon', number: 36, name: 'Running, Ciclismo, Trail y Triatlón', shortName: 'Endurance & Trail', description: 'Grupos de running por ritmos pace, series en pista, pelotones de ruta/MTB, transiciones y mecánica.' },
  { id: 'area_nautica_remo_vela', number: 37, name: 'Náutica, Remo, Canotaje y Deportes de Agua', shortName: 'Náutica & Remo', description: 'Guardería de botes y kayaks, asignaciones de salida al río, partes de viento/mareas y regatas.' },
  { id: 'area_golf_hipica_precision', number: 38, name: 'Golf, Hípica, Tiro con Arco y Precisión', shortName: 'Golf & Precisión', description: 'Tee times y hándicaps de golf, establos y pistas hípicas, líneas de arquería y seguridad de tiro.' },
  { id: 'area_arbitraje_mesas_reglamentos', number: 39, name: 'Colegio de Árbitros, Mesas de Control y Planillas', shortName: 'Colegio Arbitral', description: 'Designaciones arbitrales, viáticos en ARS$, oficiales de mesa, reloj 24s y revisión técnica.' },
  { id: 'area_audiovisual_broadcast_club', number: 40, name: 'TV del Club, Broadcast, Fotografía y Archivo', shortName: 'TV & Broadcast', description: 'Producción de streaming y cámaras tácticas en vivo, banco fotográfico matchday y derechos.' },
  { id: 'area_odontologia_podologia_preventiva', number: 41, name: 'Salud Preventiva, Odontología y Podología Deportiva', shortName: 'Salud Preventiva', description: 'Estudios de pisada y plantillas, protectores bucales a medida y screening cardiológico pre-temporada.' },
  { id: 'area_becas_patronato_social', number: 42, name: 'Fundación del Club, Padrinos y Acción Social', shortName: 'Fundación & Social', description: 'Programa de padrinos y becas solidarias en ARS$, ropero deportivo y jornadas comunitarias barriales.' },
  { id: 'area_eventos_concesiones_ferias', number: 43, name: 'Alquiler de Predio, Concesiones y Eventos Masivos', shortName: 'Eventos & Predio', description: 'Alquiler de quinchos y salones con señas en ARS$, cumpleaños deportivos, foodtrucks y stands.' },
  { id: 'area_patrimonio_museo_socios_vitalicios', number: 44, name: 'Historia, Museo, Socios Vitalicios y Subcomisiones', shortName: 'Museo & Vitalicios', description: 'Padrón de socios vitalicios, peñas, subcomisiones, vitrina de trofeos y visitas guiadas al club.' },
  { id: 'area_deportes_motor_karting', number: 45, name: 'Automovilismo, Karting y Deportes de Motor', shortName: 'Motor & Karting', description: 'Boxes, cronometraje de vueltas, telemetría, licencias médicas, verificación técnica y seguridad de pista.' },
  { id: 'area_escalada_montana_boulder', number: 46, name: 'Escalada Deportiva, Boulder y Montañismo', shortName: 'Escalada & Boulder', description: 'Sectores de muro, rutas por grado, rotación de presas, control de arneses/cuerdas y salidas a roca.' },
  { id: 'area_patinaje_hockey_ruedas', number: 47, name: 'Patinaje Artístico, Carrera y Hockey sobre Ruedas', shortName: 'Patín & Ruedas', description: 'Turnos de pista, coreografías, mantenimiento de ruedas/rulemanes, mallas y mesas de examen técnico.' },
  { id: 'area_gimnasia_acrobatica_trampolin', number: 48, name: 'Gimnasia Artística, Rítmica y Acrobacia', shortName: 'Gimnasia & Acro', description: 'Aparatos olímpicos, foso de espuma, progresiones por nivel, armado de series y códigos de puntaje.' },
  { id: 'area_crossfit_halterofilia_strongman', number: 49, name: 'Halterofilia, Powerlifting y Cross-Training', shortName: 'Fuerza & Halterofilia', description: 'Tarimas olímpicas, cálculo de % 1RM, jueces de validez técnica, marcas PR y tableros benchmark.' },
  { id: 'area_esgrima_tiro_olimpico', number: 50, name: 'Esgrima, Tiro Deportivo y Pentatlón', shortName: 'Esgrima & Tiro', description: 'Pedanas electrificadas, armería y test de armas, poules clasificatorias, asaltos y eliminación directa.' },
  { id: 'area_voleibol_beach_voley', number: 51, name: 'Vóleibol Indoor, Beach Vóley y Arena', shortName: 'Vóley & Beach', description: 'Rotaciones K1/K2, estadística de recepción y bloqueo, canchas de arena, duplas y circuitos de verano.' },
  { id: 'area_rugby_scrum_contacto', number: 52, name: 'Rugby, Scrum Seguro y Gestión de Tercer Tiempo', shortName: 'Rugby & Scrum', description: 'Acreditación de primeras líneas, scrum seguro, protocolo HIA de conmoción, camadas y tercer tiempo.' },
  { id: 'area_hockey_cesped_sintetico', number: 53, name: 'Hockey sobre Césped, Sintético y Riego de Cancha', shortName: 'Hockey & Sintético', description: 'Turnos de riego en cancha sintética, córner corto, equipamiento de arqueras y tiras competitivas.' },
  { id: 'area_basquet_formacion_shooting', number: 54, name: 'Básquetbol, Shooting Lab y Ligas 3x3', shortName: 'Básquet & 3x3', description: 'Mapas de tiro y porcentajes por zona, posesiones, canchas exteriores y torneos 3x3 estilo FIBA.' },
  { id: 'area_boxeo_olimpico_ring', number: 55, name: 'Boxeo Olímpico, Amateur y Gestión de Ring', shortName: 'Boxeo & Ring', description: 'Rondas de sparring controlado, libreta sanitaria, pesaje oficial, carteleras de veladas y vendajes.' },
  { id: 'area_tenis_mesa_badminton_pickleball', number: 56, name: 'Tenis de Mesa, Bádminton y Pickleball', shortName: 'Mesa & Pickleball', description: 'Reserva de mesas y pistas, ligas por niveles con ranking Elo, control de equipamiento y clínicas.' },
  { id: 'area_psicopedagogia_coaching_mental', number: 57, name: 'Coaching Deportivo, Tutoría Académica y Liderazgo', shortName: 'Coaching & Liderazgo', description: 'Capitanías, liderazgo de vestuario, acuerdos grupales, boletines escolares y compatibilidad de exámenes.' },
  { id: 'area_relaciones_familia_comisiones', number: 58, name: 'Comisión de Padres, Delegados y Peñas Barriales', shortName: 'Padres & Delegados', description: 'Red de delegados por categoría, guardias de buffet, bonos contribución, rifas y fondos de viaje ARS$.' },
  { id: 'area_turf_cesped_agronomia', number: 59, name: 'Agronomía Deportiva, Campos de Juego y Riego', shortName: 'Agronomía & Campos', description: 'Bitácora de corte, aireación, resiembra, fertilización de césped natural, circuitos de riego y maquinaria.' },
  { id: 'area_kiosco_indumentaria_merch_pro', number: 60, name: 'Utilería Textil, Sublimación y Customización', shortName: 'Textil & Utilería', description: 'Pedidos de camisetas sublimadas por talle/número, escudos, lavadero post-partido y bolsos de utilería.' },
  { id: 'area_empleabilidad_pasantias_egresados', number: 61, name: 'Egresados, Bolsa de Trabajo y Desarrollo Dual', shortName: 'Carrera Dual', description: 'Red de ex-deportistas, bolsa laboral con sponsors, mentorías y pasantías para transición post-retiro.' },
  { id: 'area_compras_licitaciones_patrimonio', number: 62, name: 'Licitaciones, Obras Menores y Compras Corporativas', shortName: 'Licitaciones & Compras', description: 'Compulsa de 3 presupuestos en ARS$, cuadro comparativo de adjudicación, bienes de uso y garantías.' },
  { id: 'area_protocolo_ceremonial_diplomacia', number: 63, name: 'Ceremonial, Protocolo Oficial y Visitas Institucionales', shortName: 'Ceremonial & Actos', description: 'Actos patrios, aniversarios, placas conmemorativas, recepción de delegaciones visitantes y palco oficial.' },
  { id: 'area_datos_abiertos_calidad_iso', number: 64, name: 'Calidad Institucional, Auditoría ISO y Mejora Continua', shortName: 'Calidad & ISO', description: 'Auditorías internas de servicio, registro de no conformidades, planes de mejora, NPS por área y SLA.' },
  { id: 'area_mi_progreso_fuerza_marca', number: 65, name: 'Mi Progreso, Marcas PR y Bitácora Personal', shortName: 'Mi Progreso & PR', description: 'Diario personal de entrenamiento, cargas levantadas, metas de fuerza y calculadoras de 1RM, pace y FC.' },
  { id: 'area_mi_membresia_cuotas_pases', number: 66, name: 'Mis Cuotas, Pases QR y Renovación Online', shortName: 'Mis Cuotas & Pases', description: 'Estado de cuotas en ARS$, descarga de comprobantes, pases para invitados y pausas de abono por viaje.' },
  { id: 'area_mis_reservas_agenda_personal', number: 67, name: 'Mi Agenda, Turnos y Lista de Espera', shortName: 'Mi Agenda & Turnos', description: 'Gestión de clases reservadas, cancelaciones a tiempo, check-in QR y buscador de compañeros de juego.' },
  { id: 'area_estudiante_estudio_examenes', number: 68, name: 'Portal del Estudiante, Apuntes y Certificados', shortName: 'Portal Estudiante', description: 'Horarios de cursada, entrega de trabajos prácticos, apuntes del curso y constancias de alumno regular.' },
  { id: 'area_mi_salud_descanso_chequeos', number: 69, name: 'Mi Salud, Chequeo Diario y Apto Médico', shortName: 'Mi Salud & Apto', description: 'Registro personal de energía, descanso y molestias musculares junto al vencimiento de tu apto físico.' },
  { id: 'area_mi_nutricion_agua_viandas', number: 70, name: 'Mi Hidratación, Comidas y Viandas del Día', shortName: 'Mi Nutrición', description: 'Contador diario de agua en ml, registro simple de comidas y reserva de viandas sin alérgenos en sede.' },
  { id: 'area_mi_rutina_casa_viaje', number: 71, name: 'Rutinas en Casa, Viaje y Temporizador WOD', shortName: 'Entreno en Casa', description: 'Sesiones rápidas sin equipamiento para entrenar en casa o de viaje y cronómetro Tabata, EMOM y descansos.' },
  { id: 'area_comunidad_desafios_amigos', number: 72, name: 'Retos Personales, Grupos y Rankings Amistosos', shortName: 'Retos & Amigos', description: 'Desafíos mensuales de asistencia y kilómetros, insignias desbloqueables y salidas grupales entre socios.' },
  { id: 'area_beneficios_descuentos_comercios', number: 73, name: 'Club de Beneficios, Descuentos y Canjes', shortName: 'Beneficios & Canjes', description: 'Cupones QR en comercios adheridos de deportes/nutrición y canje de puntos por clases o merchandising.' },
  { id: 'area_mi_equipamiento_calzado_raqueta', number: 74, name: 'Mi Equipamiento, Desgaste de Calzado y Raqueta', shortName: 'Mi Equipamiento', description: 'Contador de kilómetros de tus zapatillas o botines y bitácora de encordado, cuerdas y service de bici.' },
  { id: 'area_primeros_pasos_induccion_socio', number: 75, name: 'Guía de Bienvenida, Inducción y Mapa de Sede', shortName: 'Bienvenida Socio', description: 'Checklist del primer día, tutorial rápido de máquinas QR, uso de lockers y horarios completos de atención.' },
  { id: 'area_autoservicio_tramites_sugerencias', number: 76, name: 'Mis Trámites, Reclamos y Buzón de Ideas', shortName: 'Mis Trámites', description: 'Pedidos autogestionados de cambio de horario, baja temporal, facturas ARS$ y votación de mejoras del club.' },
  { id: 'area_mis_partidos_highlights_carnet', number: 77, name: 'Mis Partidos, Minutos, Goles y Highlights', shortName: 'Mis Estadísticas', description: 'Resumen personal de partidos jugados, minutos, goles/puntos, fotos matchday y diplomas descargables.' },
  { id: 'area_educacion_financiera_becas_alumno', number: 78, name: 'Mis Becas, Créditos de Clase y Ahorro Familiar', shortName: 'Mis Becas & Créditos', description: 'Saldo en vivo de pases y packs de clases restantes, fechas límite y solicitud de becas o descuentos.' },
  { id: 'area_seguridad_personal_retiro_seguro', number: 79, name: 'Ayuda Rápida, Retiros Seguros y Aviso de Llegada', shortName: 'Mi Seguridad', description: 'Tus contactos SOS, obra social, personas autorizadas a retirar menores y aviso rápido al profe si llegás tarde.' },
  { id: 'area_accesibilidad_idiomas_lectura', number: 80, name: 'Mi Experiencia, Preferencias Visuales y Avisos', shortName: 'Mi Experiencia', description: 'Configuración personal de canales de aviso (WhatsApp/Email), lectura simple, alto contraste y tamaño de texto.' },
  { id: 'area_handball_futsal_tactico', number: 81, name: 'Handball, Futsal y Deportes de Cancha Cubierta', shortName: 'Handball & Futsal', description: 'Reloj de exclusiones 2 min, faltas acumuladas, rotaciones 4x0/3x1, defensa 6:0/5:1 y pizarra posicional.' },
  { id: 'area_beisbol_softbol_diamante', number: 82, name: 'Béisbol, Sóftbol y Control de Diamante', shortName: 'Béisbol & Sóftbol', description: 'Conteo oficial de lanzamientos (Pitch Smart), bullpen, días de descanso, line-up de bateo y jaulas.' },
  { id: 'area_atletismo_pista_campo', number: 83, name: 'Atletismo de Pista, Postas y Campo', shortName: 'Atletismo & Campo', description: 'Series de velocidad y mediofondo, cálculo de postas 4x100/4x400, tablillas de saltos y lanzamientos.' },
  { id: 'area_surf_ola_viento', number: 84, name: 'Surf, Bodyboard y Deportes de Oleaje', shortName: 'Surf & Deportes Ola', description: 'Parte diario de swell, período y viento offshore, volumen de quillas/tablas y baterías heats con prioridad.' },
  { id: 'area_nieve_esqui_snowboard', number: 85, name: 'Deportes de Nieve, Esquí y Snowboard', shortName: 'Nieve & Montaña', description: 'Alquiler de equipos y cálculo ISO de fijaciones DIN, pases QR de medios y parte diario de nieve y pistas.' },
  { id: 'area_ajedrez_mentes_elo', number: 86, name: 'Ajedrez, Deportes de Mente y Ranking Elo', shortName: 'Ajedrez & Mentes', description: 'Torneos por sistema suizo, reloj Fischer dual con incremento, variación de Elo FIDE y repertorio de aperturas.' },
  { id: 'area_skate_bmx_urbano', number: 87, name: 'Skateboarding, BMX Freestyle y Cultura Urbana', shortName: 'Skate, BMX & Urbano', description: 'Puntuación olímpica de pasadas y Best Trick con 3 jueces, inspección de rampas, cascos y protecciones.' },
  { id: 'area_fronton_paleta_squash', number: 88, name: 'Frontón, Pelota Paleta, Padel-Wall y Squash', shortName: 'Frontón & Squash', description: 'Tanteadores de sets a 11/15/30 tantos, control de Let/Stroke, rotación de canchas cerradas y pelotas.' },
  { id: 'area_hielo_hockey_curling', number: 89, name: 'Deportes sobre Hielo, Ice Hockey y Curling', shortName: 'Deportes de Hielo', description: 'Turnos de líneas (45s), cuenta regresiva de máquina Zamboni, afilado de cuchillas y piedras de curling.' },
  { id: 'area_cricket_lacrosse_alternativos', number: 90, name: 'Cricket, Lacrosse y Deportes Alternativos', shortName: 'Cricket & Lacrosse', description: 'Control de overs, wickets y Run Rate (CRR/RRR), inspección de cascos, sticks, mallas y campos mixtos.' },
  { id: 'area_orientacion_aventura_gps', number: 91, name: 'Carreras de Orientación, Aventura y Navegación', shortName: 'Orientación & Aventura', description: 'Balizas de control, mapas topográficos, rumbos con brújula, rastreo GPS en vivo y kit de supervivencia.' },
  { id: 'area_estadio_ticketing_tribunas', number: 92, name: 'Operación de Estadio, Molinetes y Ticketing', shortName: 'Estadio & Ticketing', description: 'Aforo en tiempo real por tribuna y molinete, emisión QR de abonos matchday, transferencias y reventa oficial.' },
  { id: 'area_ia_predictiva_rendimiento', number: 93, name: 'Analítica Predictiva, Carga ACWR e Inteligencia Aplicada', shortName: 'IA & Predicción', description: 'Modelos de relación carga aguda/crónica (ACWR), alertas de fatiga muscular y ajuste inteligente de microciclos.' },
  { id: 'area_fuerza_isocinetica_cmj', number: 94, name: 'Laboratorio de Fuerza Isocinética y Plataformas CMJ', shortName: 'Lab Fuerza & CMJ', description: 'Evaluación de salto CMJ por tiempo de vuelo, índice de simetría bilateral LSI% y ratios H:Q isocinéticos.' },
  { id: 'area_energia_hidrica_solar', number: 95, name: 'Autonomía Energética, Solar y Gestión Hídrica', shortName: 'Energía & Agua Pro', description: 'Generación solar kWp en techos de sede, ahorro tarifario ARS$, cosecha de lluvia y riego de bajo consumo.' },
  { id: 'area_licencias_activaciones_marcas', number: 96, name: 'Activaciones Comerciales, Licencias y Derechos de Marca', shortName: 'Marcas & Derechos', description: 'Inventario de activos publicitarios matchday, métricas de visibilidad y cumplimiento contractual de sponsors.' },
  { id: 'area_privacidad_gdpr_compliance', number: 97, name: 'Privacidad de Datos, Consentimientos y Compliance Legal', shortName: 'Privacidad & Legal', description: 'Consentimientos digitales de imagen y biometría, trazabilidad de accesos a legajos sensibles y retención.' },
  { id: 'area_car_altura_hipoxia', number: 98, name: 'Centro de Alto Rendimiento, Altura e Hipoxia', shortName: 'CAR & Hipoxia', description: 'Cámaras y carpas de hipoxia normobárica, seguimiento de FiO2% y SpO2, y concentraciones de aclimatación.' },
  { id: 'area_grandes_eventos_voluntariado', number: 99, name: 'Operación de Copas Masivas, Sedes y Brigadas', shortName: 'Copas & Voluntarios', description: 'Acreditaciones por anillos de seguridad en copas regionales, brigadas por idioma y coordinación de turnos.' },
  { id: 'area_estrategia_simulacion_temporada', number: 100, name: 'Planificación Estratégica, Presupuesto y Simulación', shortName: 'Estrategia & Temporada', description: 'Simulador financiero de punto de equilibrio de plantel ARS$, escenarios de clasificación y OKRs anuales.' },
  { id: 'area_contabilidad_balances', number: 101, name: 'Contabilidad General, Libros y Balances', shortName: 'Contabilidad & Balances', description: 'Plan de cuentas, libro diario, asientos contables, mayores, balance general y estado de resultados.' },
  { id: 'area_tesoreria_bancos_inversiones', number: 102, name: 'Tesorería, Bancos, Cheques y Pasarelas', shortName: 'Bancos & Tesorería', description: 'Conciliación bancaria de extractos, cartera de cheques y eCheq, pasarelas de cobro y liquidaciones POS.' },
  { id: 'area_impuestos_facturacion_fiscal', number: 103, name: 'Impuestos, Facturación Electrónica y Compliance Fiscal', shortName: 'Fiscal & Impuestos', description: 'Facturación electrónica con CAE, libro IVA compras/ventas, retenciones, percepciones y calendario DDJJ.' },
  { id: 'area_costos_rentabilidad_control', number: 104, name: 'Control de Costos, Rentabilidad y KPIs Financieros', shortName: 'Costos & Rentabilidad', description: 'Margen por disciplina y sede, análisis de punto de equilibrio, costos fijos/variables y KPIs EBITDA.' },
  { id: 'area_nomina_sueldos_honorarios', number: 105, name: 'Nómina, Liquidación de Sueldos y Honorarios', shortName: 'Nómina & Honorarios', description: 'Liquidación de haberes y cargas sociales, honorarios de staff y arbitraje, anticipos y premios.' },
  { id: 'area_auditoria_financiera_obras', number: 106, name: 'Auditoría Contable, Obras y Financiamiento', shortName: 'Auditoría & Obras', description: 'Control interno de comprobantes, dictámenes de comisión revisora, fondos para obras y subsidios.' },
  { id: 'area_sostenibilidad_huella_economia', number: 107, name: 'Sostenibilidad, Huella de Carbono y Economía Circular', shortName: 'Sostenibilidad Eco', description: 'Medición de huella de carbono, separación de residuos, puntos verdes y movilidad sustentable.' },
  { id: 'area_relaciones_institucionales_alianzas', number: 108, name: 'Relaciones Institucionales, Convenios y Alianzas', shortName: 'Alianzas & Convenios', description: 'Convenios corporativos y de salud, articulación con municipios/ONGs y hermanamientos interclubes.' },
  { id: 'area_medicina_laboratorio_dopaje', number: 109, name: 'Medicina Deportiva, Antidopaje y Rehabilitación Avanzada', shortName: 'Medicina & Antidopaje', description: 'Protocolo antidopaje y exenciones TUE, biomarcadores clínicos y protocolo de conmoción cerebral.' },
  { id: 'area_ciencias_sueno_recuperacion', number: 110, name: 'Recuperación, Sueño, Crioterapia y Biofeedback', shortName: 'Recuperación & Sueño', description: 'Monitoreo de sueño y HRV, baños de contraste/crioterapia y agenda de presoterapia y descarga.' },
  { id: 'area_innovacion_tecnologia_iot', number: 111, name: 'Tecnología Deportiva, Sensores IoT y Automatización', shortName: 'Tech & Sensores IoT', description: 'Sensores y telemetría GPS de cancha, mantenimiento de tableros/LED/WiFi e integraciones API/webhooks.' },
  { id: 'area_fidelizacion_socios_crm', number: 112, name: 'CRM de Socios, Retención y Experiencia VIP', shortName: 'CRM & Fidelización', description: 'Embudo de captación y visitas guiadas, prevención de bajas y programa de lealtad por niveles.' },
  { id: 'area_gobierno_riesgos_continuidad', number: 113, name: 'Gobierno Corporativo, Riesgos y Continuidad Operativa', shortName: 'Riesgos & Gobierno', description: 'Matriz de riesgos institucionales, plan de continuidad ante crisis y código de ética/canal confidencial.' },
  { id: 'area_arquitectura_proyectos_expansion', number: 114, name: 'Arquitectura, Masterplan y Expansión de Sedes', shortName: 'Masterplan & Obras', description: 'Plan director de infraestructura por etapas, planos y permisos municipales y certificados de avance.' },
  { id: 'area_estacionamiento_movilidad', number: 115, name: 'Estacionamiento, Accesos Vehiculares y Movilidad', shortName: 'Estacionamiento', description: 'Cocheras, abonos mensuales ARS$, sectores VIP matchday, control de patentes, proveedores y cargas.' },
  { id: 'area_calistenia_parkour_ocr', number: 116, name: 'Calistenia, Parkour y Carreras de Obstáculos (OCR)', shortName: 'Calistenia & OCR', description: 'Parque de barras y paralelas, progresiones con lastre, circuitos parkour y tiempos por obstáculo OCR.' },
  { id: 'area_ludoteca_guarderia_infantil', number: 117, name: 'Ludoteca Deportiva y Guardería para Familias', shortName: 'Ludoteca & Niños', description: 'Turnos de ludoteca simultáneos al entrenamiento de padres, pulsera QR, retiros con DNI y talleres.' },
  { id: 'area_radio_podcast_editorial', number: 118, name: 'Radio del Club, Podcast y Biblioteca Deportiva', shortName: 'Radio & Biblioteca', description: 'Cabina de radio, grilla de podcasts, entrevistas, biblioteca técnica de entrenamiento y hemeroteca.' },
  { id: 'area_elecciones_padron_societario', number: 119, name: 'Elecciones, Padrón Electoral y Asambleas', shortName: 'Elecciones & Padrón', description: 'Junta electoral, padrón provisorio/definitivo, mesas, listas oficializadas, avales y escrutinio.' },
  { id: 'area_buceo_actividades_subacuaticas', number: 120, name: 'Buceo Deportivo, Apnea y Actividades Subacuáticas', shortName: 'Buceo & Apnea', description: 'Compresor, cilindros aire/nitrox, pruebas hidráulicas, certificaciones, bitácora de inmersiones y seguridad.' },
  { id: 'area_gimnasio_hub', number: 121, name: 'Gimnasio', shortName: 'Gimnasio', description: 'Panel integral de gimnasio: planificaciones, alumnos, biblioteca de ejercicios con media/GIF, rutinas, categorías, progreso, calendario e informes.' },
];

export const SYSTEM_MODULES: SystemModule[] = [
  // 1) Administración de Plataforma
  { id: 'superadmin', areaId: 'area_superadmin', title: 'Dashboard Global', shortTitle: 'Dashboard', description: 'Resumen multi-sede: instituciones activas, cuentas, módulos y gestiones.', keywords: ['superadmin', 'dashboard', 'plataforma', 'global', 'consola'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_insts', areaId: 'area_superadmin', title: 'Instituciones Registradas', shortTitle: 'Instituciones', description: 'Alta de nuevas sedes, planes, estado de cuotas, activación y suspensión.', keywords: ['superadmin', 'instituciones', 'sedes', 'clubes', 'alta'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_inst_types', areaId: 'area_superadmin', title: 'Tipos de Instituciones', shortTitle: 'Tipos Sede', description: 'Plantillas sectoriales y rubros compatibles con las gestiones configurables.', keywords: ['superadmin', 'tipos', 'rubros', 'plantillas', 'sectores'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_admins', areaId: 'area_superadmin', title: 'Administradores de Sede', shortTitle: 'Admins Sede', description: 'Asignación y gestión de responsables y dueños por cada institución.', keywords: ['superadmin', 'administradores', 'sede', 'responsables'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_users', areaId: 'area_superadmin', title: 'Usuarios de Plataforma', shortTitle: 'Usuarios', description: 'Directorio global de cuentas, USR, simulación de rol y estado operativo.', keywords: ['superadmin', 'usuarios', 'cuentas', 'directorio', 'usr'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_rbac', areaId: 'area_superadmin', title: 'Roles, Permisos & RBAC', shortTitle: 'RBAC', description: 'Matriz global de permisos y visibilidad de módulos para los 14 roles.', keywords: ['superadmin', 'roles', 'permisos', 'rbac', 'acceso'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_sidebar_role', areaId: 'area_superadmin', title: 'Barra Lateral por Rol', shortTitle: 'Barra Rol', description: 'Configuración de módulos visibles en la navegación lateral según rol.', keywords: ['superadmin', 'barra', 'lateral', 'sidebar', 'rol'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_sys_mods', areaId: 'area_superadmin', title: 'Módulos del Sistema', shortTitle: 'Módulos', description: 'Activación global de módulos y edición de etiquetas visibles.', keywords: ['superadmin', 'modulos', 'sistema', 'etiquetas'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_plans', areaId: 'area_superadmin', title: 'Planes & Suscripciones', shortTitle: 'Planes', description: 'Tarifas mensuales en ARS$, cupos de socios y configuración de planes.', keywords: ['superadmin', 'planes', 'suscripciones', 'ars', 'precios'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_reports', areaId: 'area_superadmin', title: 'Reportes & Estadísticas', shortTitle: 'Reportes', description: 'Analítica consolidada inter-institucional y exportación CSV.', keywords: ['superadmin', 'reportes', 'estadisticas', 'consolidado', 'csv'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_audit', areaId: 'area_superadmin', title: 'Auditoría & Actividad', shortTitle: 'Auditoría', description: 'Registro global de acciones críticas, cambios y trazabilidad multi-sede.', keywords: ['superadmin', 'auditoria', 'actividad', 'logs'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_params', areaId: 'area_superadmin', title: 'Parámetros Globales', shortTitle: 'Parámetros', description: 'SuperadminGlobalEditor, colores de sede, reglas de registro y mantenimiento.', keywords: ['superadmin', 'parametros', 'globales', 'editor', 'mantenimiento'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_splash', areaId: 'area_superadmin', title: 'Personalización de Pantalla de Inicio', shortTitle: 'Pantalla Inicio', description: 'Animación cinematográfica, logotipo, mensajes, paleta y comportamiento inteligente de arranque.', keywords: ['superadmin', 'splash', 'inicio', 'animacion', 'boot', 'logotipo'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_manual', areaId: 'area_superadmin', title: 'Manual Interactivo (ⓘ)', shortTitle: 'Manual', description: 'Documentación oficial de plataforma, fórmulas deportivas y exportación .docx.', keywords: ['superadmin', 'manual', 'interactivo', 'docx', 'formulas'], allowedRoles: ['Superadmin'] },
  { id: 'superadmin_ultra', areaId: 'area_superadmin', title: 'Centro de Control Ultra 3.0', shortTitle: 'Control Ultra', description: 'Ultra Live App Editor 3.0: diseño visual, Drag & Drop, constructor no-code, botones, contactos, automatizaciones y seguridad.', keywords: ['ultra', 'editor', 'live', 'control total', 'drag', 'nocode', 'superadmin'], highlighted: true, allowedRoles: ['Superadmin'] },

  // 2) Inicio
  { id: 'dashboard', areaId: 'area_inicio', title: 'Panel Principal', shortTitle: 'Inicio', description: 'Tablero personalizable con KPIs del día, accesos rápidos y estado institucional.', keywords: ['inicio', 'kpi', 'tablero', 'resumen'], allowedRoles: ALL_ROLES },
  { id: 'sportpro_ai_central', areaId: 'area_inicio', title: 'SPORTPRO AI CENTRAL', shortTitle: 'AI Central', description: 'Cerebro inteligente unificado de toda la plataforma: consultas verificables, gráficos, tablas, guías y analítica multi-institución segura.', keywords: ['ia', 'ai', 'inteligencia artificial', 'asistente', 'copiloto', 'chat', 'graficos', 'reportes', 'estadisticas', 'ayuda'], allowedRoles: ALL_ROLES, highlighted: true },
  { id: 'alertas', areaId: 'area_inicio', title: 'Centro de Alertas', shortTitle: 'Alertas', description: 'Bandeja unificada de alertas operativas, vencimientos, salud y sistema.', keywords: ['alertas', 'avisos', 'vencimientos'], allowedRoles: ALL_ROLES },
  { id: 'calidad_registros', areaId: 'area_sistema', title: 'Centro de Calidad de Registros', shortTitle: 'Calidad de datos', description: 'Detecta registros operativos incompletos, fechas inválidas y posibles duplicados en los módulos habilitados.', keywords: ['calidad', 'datos', 'integridad', 'duplicados', 'registros', 'auditoria'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'planes_contingencia', areaId: 'area_operacion', title: 'Planes de Contingencia', shortTitle: 'Contingencias', description: 'Prepara protocolos operativos y sigue sus pasos ante interrupciones de la actividad.', keywords: ['contingencia', 'protocolo', 'lluvia', 'continuidad', 'checklist'], allowedRoles: STAFF_ROLES },
  { id: 'simulador_aforo', areaId: 'area_finanzas', title: 'Simulador de Aforo y Presupuesto', shortTitle: 'Simulador de aforo', description: 'Compara escenarios de asistentes, capacidad, ingresos y costos para actividades.', keywords: ['aforo', 'presupuesto', 'simulador', 'eventos', 'costos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'monitor_sincronizacion', areaId: 'area_sistema', title: 'Monitor de Sincronización', shortTitle: 'Sincronización', description: 'Consulta la conexión, el estado de la sesión y las operaciones pendientes de envío.', keywords: ['conexion', 'nube', 'offline', 'sincronizacion', 'cola'], allowedRoles: ALL_ROLES },
  { id: 'favoritos', areaId: 'area_inicio', title: 'Favoritos', shortTitle: 'Favoritos', description: 'Accesos marcados por el usuario para entrar en 1 clic.', keywords: ['favoritos', 'estrella', 'accesos'], allowedRoles: ALL_ROLES },
  { id: 'portal_deportista', areaId: 'area_inicio', title: 'Mi Portal Deportivo', shortTitle: 'Mi Ficha', description: 'Vista personal del atleta/alumno: rutinas, asistencia, cuotas, objetivos y carnets.', keywords: ['portal', 'deportista', 'carnet', 'rutina'], allowedRoles: ALL_ROLES },
  { id: 'pulso_vivo', areaId: 'area_inicio', title: 'Pulso Vivo', shortTitle: 'Pulso Vivo', description: 'Monitor en tiempo real del estado diario institucional.', keywords: ['pulso', 'vivo', 'monitoreo', 'tiempo real'], allowedRoles: STAFF_ROLES },
  { id: 'comando_vivo', areaId: 'area_inicio', title: 'Radar Comando Vivo', shortTitle: 'Comando Vivo', description: 'Tablero táctico de monitoreo en vivo de actividad y sesiones.', keywords: ['radar', 'comando', 'sesiones', 'vivo'], allowedRoles: STAFF_ROLES },
  { id: 'gestion_universal', areaId: 'area_operacion', title: 'Centro Universal de Gestiones', shortTitle: '340+ Gestiones', description: 'Catálogo con 340+ gestiones y operaciones adaptables según tipo de institución.', keywords: ['gestiones', 'catalogo', '340', 'operaciones'], allowedRoles: ALL_ROLES },
  { id: 'centro_ayuda', areaId: 'area_sistema', title: 'Centro de Información y Ayuda', shortTitle: 'Centro Ayuda', description: 'Manual interactivo, fichas A–O, tutoriales guiados, buscador inteligente, preferencias personales y CMS.', keywords: ['ayuda', 'manual', 'centro', 'tutorial', 'guias', 'faq', 'soporte', 'glosario'], allowedRoles: ALL_ROLES },
  { id: 'rewards', areaId: 'area_marketing_socios', title: 'SportPro Rewards', shortTitle: 'Rewards', description: 'Puntos, logros, rachas y recompensas por asistencia y cumplimiento.', keywords: ['rewards', 'puntos', 'logros', 'rachas'], allowedRoles: ALL_ROLES },
  { id: 'musica', areaId: 'area_instalaciones', title: 'Música & Modo TV', shortTitle: 'Música & TV', description: 'Reproductor integrado, playlists YouTube y Modo Pantalla TV para gimnasio.', keywords: ['musica', 'playlist', 'tv', 'gimnasio'], allowedRoles: ALL_ROLES },

  // 3) Operación Diaria
  { id: 'asistencia', areaId: 'area_operacion', title: 'Asistencia', shortTitle: 'Asistencia', description: 'Control de presentes/ausentes, escaneo rápido, historial y presentismo.', keywords: ['asistencia', 'presentes', 'qr', 'presentismo'], allowedRoles: STAFF_ROLES },
  { id: 'calendario', areaId: 'area_operacion', title: 'Calendario', shortTitle: 'Calendario', description: 'Agenda institucional unificada de entrenamientos, partidos, turnos y eventos.', keywords: ['calendario', 'agenda', 'horarios'], allowedRoles: ALL_ROLES },
  { id: 'turnos', areaId: 'area_operacion', title: 'Turnos y Reservas', shortTitle: 'Turnos', description: 'Reserva de horarios, canchas, clases o boxes con control de cupos.', keywords: ['turnos', 'reservas', 'canchas', 'clases'], allowedRoles: ALL_ROLES },
  { id: 'eventos', areaId: 'area_operacion', title: 'Eventos', shortTitle: 'Eventos', description: 'Organización integral de jornadas, torneos internos, actos y peñas.', keywords: ['eventos', 'jornadas', 'actos'], allowedRoles: ALL_ROLES },
  { id: 'plantillas_recurrencia', areaId: 'area_operacion', title: 'Plantillas y Recurrencia', shortTitle: 'Recurrencia', description: 'Duplicación automática de rutinas, sesiones, clases y agendas recurrentes.', keywords: ['plantillas', 'recurrencia', 'duplicar'], allowedRoles: STAFF_ROLES },
  { id: 'emergencias', areaId: 'area_operacion', title: 'Emergencias, Seguridad & Incidentes', shortTitle: 'Emergencias', description: 'Botón SOS, 112/080, alarma sonora, metrónomo RCP 110 LPM y respuesta en vivo.', keywords: ['emergencias', 'sos', 'rcp', '112', 'incidente'], highlighted: true, allowedRoles: ALL_ROLES },
  { id: 'mesa_ayuda', areaId: 'area_operacion', title: 'Mesa de Ayuda y Tickets', shortTitle: 'Mesa Ayuda', description: 'Gestión de reclamos, solicitudes internas e incidencias con seguimiento.', keywords: ['tickets', 'reclamos', 'soporte'], allowedRoles: ALL_ROLES },
  { id: 'reservas_transporte', areaId: 'area_operacion', title: 'Traslados, Combis & Carpooling', shortTitle: 'Traslados', description: 'Reserva de asientos en combis del club, micros de delegación y carpooling entre familias.', keywords: ['transporte', 'combi', 'carpooling', 'viajes', 'traslados'], allowedRoles: ALL_ROLES },
  { id: 'checklists_operativos', areaId: 'area_operacion', title: 'Checklists Operativos & Apertura', shortTitle: 'Checklists', description: 'Control diario de apertura/cierre de sede, vestuarios, luces, botiquín DEA y seguridad por turno.', keywords: ['checklists', 'apertura', 'cierre', 'turnos', 'control'], allowedRoles: STAFF_ROLES },
  { id: 'protocolo_lluvia_canchas', areaId: 'area_operacion', title: 'Estado de Canchas, Clima & Reprogramación', shortTitle: 'Canchas & Clima', description: 'Semáforo de campos por lluvia/mantenimiento, reprogramación de horarios y avisos por WhatsApp.', keywords: ['canchas', 'lluvia', 'clima', 'suspension', 'reprogramacion'], allowedRoles: ALL_ROLES },

  // 4) Personas y Plantel
  { id: 'inscripcion_integral', areaId: 'area_personas', title: 'Inscripción Integral', shortTitle: 'Inscripción', description: 'Alta unificada con datos personales, ficha médica, tutor, cuota y documentación.', keywords: ['inscripcion', 'alta', 'socio'], allowedRoles: STAFF_ROLES },
  { id: 'aprobacion_usuarios', areaId: 'area_personas', title: 'Aprobación de Usuarios', shortTitle: 'Aprobaciones', description: 'Bandeja para revisar, aprobar o rechazar solicitudes de registro pendientes e invitaciones.', keywords: ['aprobacion', 'solicitudes', 'pendientes', 'invitaciones'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'personas', areaId: 'area_personas', title: 'Personas / Plantel', shortTitle: 'Personas', description: 'Padrón central anti-duplicados de deportistas, socios, alumnos y staff con ficha 360°.', keywords: ['personas', 'plantel', 'deportistas', 'socios', 'padron'], allowedRoles: STAFF_ROLES },
  { id: 'pasaporte_socio', areaId: 'area_personas', title: 'Pasaporte del Socio', shortTitle: 'Pasaporte', description: 'Pasaporte integral, credencial digital QR, historial deportivo, aptos y bóveda protegida.', keywords: ['pasaporte', 'socio', 'credencial', 'qr', 'carnet'], allowedRoles: ALL_ROLES },
  { id: 'categorias', areaId: 'area_personas', title: 'Disciplinas y Categorías', shortTitle: 'Categorías', description: 'Organización de deportes, divisiones, niveles y grupos de entrenamiento.', keywords: ['disciplinas', 'categorias', 'divisiones'], allowedRoles: STAFF_ROLES },
  { id: 'portal_familias', areaId: 'area_personas', title: 'Portal de Familias', shortTitle: 'Familias', description: 'Vista y comunicación orientada a padres/tutores: autorizaciones, asistencia y cuotas.', keywords: ['familias', 'padres', 'tutores'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'recursos_humanos', areaId: 'area_personas', title: 'Recursos Humanos', shortTitle: 'RRHH', description: 'Gestión de profesores, cuerpo técnico, legajos, honorarios y guardias.', keywords: ['rrhh', 'profesores', 'honorarios', 'legajos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'scouting', areaId: 'area_personas', title: 'Scouting y Captación', shortTitle: 'Scouting', description: 'Seguimiento de prospectos, pruebas, informes de visoría y potencial.', keywords: ['scouting', 'captacion', 'prospectos'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'contratos_fichajes', areaId: 'area_personas', title: 'Contratos y Fichajes', shortTitle: 'Contratos', description: 'Gestión de vínculos, cláusulas, vencimientos y renovaciones.', keywords: ['contratos', 'fichajes', 'clausulas'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'habilitaciones_pases', areaId: 'area_personas', title: 'Habilitaciones y Pases', shortTitle: 'Habilitaciones', description: 'Control de carnets habilitantes, pases entre clubes y requisitos reglamentarios.', keywords: ['habilitaciones', 'pases', 'carnets'], allowedRoles: STAFF_ROLES },
  { id: 'fan_engagement', areaId: 'area_marketing_socios', title: 'Fan Engagement', shortTitle: 'Hinchas', description: 'Interacción con socios e hinchas, encuestas, beneficios y fidelización.', keywords: ['fans', 'hinchas', 'socios', 'beneficios'], allowedRoles: ALL_ROLES },
  { id: 'voluntarios_staff', areaId: 'area_personas', title: 'Voluntarios & Staff de Jornada', shortTitle: 'Voluntarios', description: 'Coordinación de colaboradores, mesas de control, accesos y turnos en torneos o eventos.', keywords: ['voluntarios', 'staff', 'jornada', 'turnos', 'colaboradores'], allowedRoles: STAFF_ROLES },
  { id: 'autorizaciones_viajes', areaId: 'area_personas', title: 'Autorizaciones de Menores & Salidas', shortTitle: 'Autorizaciones', description: 'Permisos digitales de padres/tutores para viajes, torneos, traslados y uso de imagen.', keywords: ['autorizaciones', 'menores', 'permisos', 'viajes', 'tutores'], allowedRoles: CLUB_FAMILY_ROLES },

  // 5) Entrenamiento y Táctica
  { id: 'planificaciones', areaId: 'area_entrenamiento', title: 'Planificaciones y Periodización', shortTitle: 'Periodización', description: 'Macrociclos, mesociclos, microciclos y cargas por temporada.', keywords: ['planificaciones', 'periodizacion', 'macrociclo'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'entrenamientos', areaId: 'area_entrenamiento', title: 'Entrenamientos', shortTitle: 'Entrenar', description: 'Diseño, asignación y seguimiento de sesiones diarias de campo o sala.', keywords: ['entrenamientos', 'sesiones', 'campo'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'ejercicios', areaId: 'area_entrenamiento', title: 'Biblioteca de Ejercicios', shortTitle: 'Ejercicios', description: 'Catálogo técnico con grupos musculares, videos y progresión histórica.', keywords: ['ejercicios', 'biblioteca', 'progresion'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'cuaderno_dt', areaId: 'area_entrenamiento', title: 'Cuaderno del DT', shortTitle: 'Cuaderno DT', description: 'Notas tácticas personales, observaciones de plantel y bitácora técnica.', keywords: ['cuaderno', 'dt', 'bitacora'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'centro_dt', areaId: 'area_entrenamiento', title: 'Centro Metodológico DT', shortTitle: 'Metodología', description: 'Lineamientos metodológicos del club, modelo de juego y contenidos.', keywords: ['metodologia', 'modelo de juego', 'dt'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'tactica', areaId: 'area_entrenamiento', title: 'Pizarra Táctica PRO', shortTitle: 'Pizarra 2D/3D', description: 'Pizarra interactiva en Modo Estudio para formaciones, movimientos y jugadas animadas.', keywords: ['pizarra', 'tactica', 'formaciones', 'jugadas'], studioCapable: true, allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },
  { id: 'videolab', areaId: 'area_entrenamiento', title: 'VideoAnálisis PRO', shortTitle: 'VideoAnálisis', description: 'Plataforma profesional de análisis de video, seguimiento automático de jugadores con IA, pizarra táctica, análisis colectivo e informes.', keywords: ['video', 'videolab', 'videoanalisis', 'tracking', 'clips', 'etiquetado'], studioCapable: true, allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },
  { id: 'experiencia_interactiva', areaId: 'area_entrenamiento', title: 'Experiencia Interactiva 3D', shortTitle: 'Escena 3D', description: 'Entorno visual 3D interactivo para exploración deportiva y táctica.', keywords: ['3d', 'interactiva', 'espacial'], studioCapable: true, allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'gemelo_digital_simulador', areaId: 'area_entrenamiento', title: "Gemelo Digital 'What-If'", shortTitle: 'Gemelo Digital', description: 'Simulador predictivo para probar escenarios de carga, alineaciones y fatiga.', keywords: ['gemelo', 'simulador', 'what-if', 'fatiga'], studioCapable: true, allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'generador_rutinas', areaId: 'area_entrenamiento', title: 'Generador de Rutinas & WODs', shortTitle: 'Rutinas & 1RM', description: 'Constructor de rutinas por bloques, cálculo automático de % 1RM, timer de descanso y plantillas CSV.', keywords: ['rutinas', 'wod', '1rm', 'fuerza', 'bloques'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'marcas_personales', areaId: 'area_entrenamiento', title: 'Marcas Personales & Récords (PRs)', shortTitle: 'Récords PR', description: 'Registro histórico de marcas personales, 1RM, velocidad, saltos y progresión por deportista.', keywords: ['marcas', 'records', 'pr', '1rm', 'progresion'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'pizarra_cargas_rpe', areaId: 'area_entrenamiento', title: 'Control de Carga Interna (sRPE)', shortTitle: 'Carga sRPE', description: 'Cálculo de carga Foster (RPE x min), monotonía semanal, fatiga y alerta ACWR por plantel.', keywords: ['rpe', 'srpe', 'carga', 'monotonia', 'acwr', 'fatiga'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES, 'Atleta/Deportista'] },
  { id: 'banco_videos_analisis', areaId: 'area_entrenamiento', title: 'Clips Tácticos & Correcciones por Jugador', shortTitle: 'Clips & Feedback', description: 'Registro de momentos de video con marca de tiempo, fase de juego y seguimiento de correcciones.', keywords: ['clips', 'video', 'correcciones', 'feedback', 'analisis'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },

  // 6) Competición y Torneos
  { id: 'partidos', areaId: 'area_competicion', title: 'Partidos', shortTitle: 'Partidos', description: 'Programación, convocatorias, resultados, actas de partido e incidencias.', keywords: ['partidos', 'convocatorias', 'actas'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'scouting_rivales', areaId: 'area_competicion', title: 'Scouting de Rivales', shortTitle: 'Rivales', description: 'Análisis de equipos contrarios, sistemas tácticos, fortalezas y jugadores clave.', keywords: ['rivales', 'scouting', 'analisis'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'abp_balon_parado', areaId: 'area_entrenamiento', title: 'Estrategia ABP — Balón Parado', shortTitle: 'Balón Parado', description: 'Diseño y archivo de jugadas de córners, tiros libres, penales y saques.', keywords: ['abp', 'balon parado', 'corners', 'tiros libres'], studioCapable: true, allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'competencias', areaId: 'area_competicion', title: 'Competencias', shortTitle: 'Competencias', description: 'Gestión de ligas, copas, tablas y participaciones del club.', keywords: ['competencias', 'ligas', 'copas', 'tablas'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'torneos_fixture', areaId: 'area_competicion', title: 'Torneos & Fixture PRO', shortTitle: 'Fixture PRO', description: 'Generador de llaves, zonas, fixture automático, cruces y tablas en vivo.', keywords: ['torneos', 'fixture', 'llaves', 'cruces'], allowedRoles: ALL_ROLES },
  { id: 'campus_clinicas', areaId: 'area_competicion', title: 'Campus y Clínicas', shortTitle: 'Campus', description: 'Administración de campus intensivos, tecnificaciones y clínicas deportivas.', keywords: ['campus', 'clinicas', 'tecnificacion'], allowedRoles: ALL_ROLES },
  { id: 'arbitraje_oficiales', areaId: 'area_competicion', title: 'Arbitraje y Oficiales', shortTitle: 'Arbitraje', description: 'Designaciones de árbitros, planilleros, honorarios y evaluaciones arbitrales.', keywords: ['arbitraje', 'arbitros', 'planilleros'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'tribunal_disciplina', areaId: 'area_competicion', title: 'Tribunal de Disciplina', shortTitle: 'Disciplina', description: 'Sanciones, tarjetas acumuladas, suspensiones, descargos y resoluciones.', keywords: ['disciplina', 'tarjetas', 'sanciones'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'giras_logistica', areaId: 'area_logistica_viajes', title: 'Giras y Logística', shortTitle: 'Giras', description: 'Organización de viajes, traslados, alojamientos, listas de delegación y cronogramas.', keywords: ['giras', 'viajes', 'delegacion', 'logistica'], allowedRoles: STAFF_ROLES },
  { id: 'convocatorias_citaciones', areaId: 'area_competicion', title: 'Convocatorias, Citaciones & Dorsales', shortTitle: 'Convocatorias', description: 'Armado de citaciones oficiales, dorsales, punto de encuentro y confirmación de asistencia.', keywords: ['convocatorias', 'citaciones', 'dorsales', 'partido', 'lista'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'planillero_vivo_actas', areaId: 'area_competicion', title: 'Planillero en Vivo & Minuto a Minuto', shortTitle: 'Planillero Vivo', description: 'Cronómetro de partido, marcador, goles, tarjetas, cambios y parte oficial por WhatsApp.', keywords: ['planillero', 'minuto a minuto', 'tarjetas', 'goles', 'cambios'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },
  { id: 'torneo_goleadores_tablas', areaId: 'area_competicion', title: 'Tabla de Posiciones, Goleadores & Valla', shortTitle: 'Posiciones & Gol', description: 'Tabla de posiciones ordenada automáticamente, ranking de goleadores, asistencias y valla invicta.', keywords: ['tabla', 'posiciones', 'goleadores', 'asistencias', 'torneo'], allowedRoles: CLUB_FAMILY_ROLES },

  // 7) Rendimiento y Salud
  { id: 'progreso_360', areaId: 'area_salud', title: 'Centro Progreso 360°', shortTitle: 'Progreso 360°', description: 'Tablero integral de evolución física, técnica, médica y cargas del deportista.', keywords: ['progreso', '360', 'evolucion'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'evaluaciones', areaId: 'area_salud', title: 'Evaluación Física PRO', shortTitle: 'Evaluación Física', description: 'Tests físicos, análisis comparativo, recomendaciones personalizadas, planes de mejora e informes PDF.', keywords: ['evaluaciones', 'evaluacion fisica', 'cooper', 'tests', 'baterias', 'planes de mejora'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'laboratorio_progresion', areaId: 'area_salud', title: 'Laboratorio de Progresión', shortTitle: 'Lab Progresión', description: 'Curvas comparativas de mejora de cargas, marcas y récords.', keywords: ['laboratorio', 'curvas', 'records'], allowedRoles: STAFF_ROLES },
  { id: 'ficha_medica', areaId: 'area_salud', title: 'Ficha Médico-Deportiva', shortTitle: 'Ficha Médica', description: 'Aptos médicos, alergias, vacunas, antecedentes, vencimientos y firma digital.', keywords: ['ficha medica', 'apto', 'vacunas', 'firma'], allowedRoles: ALL_ROLES },
  { id: 'kinesiologia_rtp', areaId: 'area_salud', title: 'Kinesiología y RTP', shortTitle: 'Kinesiología', description: 'Seguimiento de lesiones, sesiones de rehabilitación y protocolo Return to Play.', keywords: ['kinesiologia', 'lesiones', 'rtp'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'telemetria_gps', areaId: 'area_salud', title: 'Telemetría GPS', shortTitle: 'GPS', description: 'Métricas externas: distancia, alta intensidad, sprints, aceleraciones y ACWR.', keywords: ['gps', 'telemetria', 'sprints', 'acwr'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'nutricion', areaId: 'area_salud', title: 'Nutrición', shortTitle: 'Nutrición', description: 'Planes alimentarios, objetivos calóricos, hidratación y seguimiento nutricional.', keywords: ['nutricion', 'calorias', 'hidratacion'], allowedRoles: ALL_ROLES },
  { id: 'recuperacion_wellness', areaId: 'area_salud', title: 'Recuperación y Wellness', shortTitle: 'Wellness', description: 'Cuestionarios diarios de fatiga, dolor muscular, estrés, ánimo y recuperación.', keywords: ['wellness', 'fatiga', 'recuperacion'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'psicologia_deportiva', areaId: 'area_salud', title: 'Psicología Deportiva', shortTitle: 'Psicología', description: 'Seguimiento mental, concentración, manejo de presión y entrevistas.', keywords: ['psicologia', 'mental', 'concentracion'], allowedRoles: STAFF_ROLES },
  { id: 'cronobiologia_sueno', areaId: 'area_salud', title: 'Cronobiología y Sueño', shortTitle: 'Sueño', description: 'Calidad y horas de sueño, ritmo circadiano y jet-lag en giras.', keywords: ['sueno', 'cronobiologia', 'circadiano'], allowedRoles: COMPETITIVE_ROLES },
  { id: 'salud_femenina', areaId: 'area_salud', title: 'Salud Femenina y Ciclo', shortTitle: 'Ciclo Femenino', description: 'Monitoreo del ciclo menstrual y adaptación inteligente de cargas.', keywords: ['salud femenina', 'ciclo', 'cargas'], allowedRoles: COMPETITIVE_ROLES },
  { id: 'cantera_biobanding', areaId: 'area_salud', title: 'Cantera & Bio-Banding', shortTitle: 'Bio-Banding', description: 'Maduración biológica, PHV y agrupación por edad biológica vs. cronológica.', keywords: ['cantera', 'biobanding', 'phv'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'biomecanica', areaId: 'area_salud', title: 'Laboratorio de Biomecánica', shortTitle: 'Biomecánica', description: 'Ángulos articulares, asimetrías, técnica de carrera/gesto y saltos.', keywords: ['biomecanica', 'asimetrias', 'saltos'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'neuro_deporte', areaId: 'area_salud', title: 'Neuro-Deporte', shortTitle: 'Neuro-Deporte', description: 'Entrenamiento cognitivo, tiempo de reacción, visión periférica y decisiones.', keywords: ['neuro', 'reaccion', 'cognitivo'], allowedRoles: COMPETITIVE_ROLES },
  { id: 'termoregulacion_hidratacion', areaId: 'area_salud', title: 'Termorregulación e Hidratación', shortTitle: 'Hidratación', description: 'Tasa de sudoración, reposición hídrica y riesgo térmico ambiental.', keywords: ['termoregulacion', 'sudoracion', 'hidratacion'], allowedRoles: STAFF_ROLES },
  { id: 'fisiologia_vo2_lactato', areaId: 'area_salud', title: 'Fisiología VO2 & Lactato', shortTitle: 'VO2 & Lactato', description: 'Umbrales aeróbico/anaeróbico, zonas de frecuencia cardíaca y curvas de lactato.', keywords: ['vo2', 'lactato', 'umbrales', 'fc'], allowedRoles: STAFF_ROLES },
  { id: 'antropometria_isak', areaId: 'area_salud', title: 'Antropometría ISAK', shortTitle: 'ISAK', description: 'Pliegues, perímetros, somatotipo y composición corporal.', keywords: ['isak', 'antropometria', 'somatotipo'], allowedRoles: STAFF_ROLES },
  { id: 'perfil_fuerza_velocidad', areaId: 'area_salud', title: 'Perfil Fuerza-Velocidad', shortTitle: 'Perfil F-V', description: 'Curvas F-V en sprint y salto, potencia pico y déficit de fuerza/velocidad.', keywords: ['fuerza', 'velocidad', 'potencia'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'antidopaje', areaId: 'area_salud', title: 'Clean Sport / Antidopaje', shortTitle: 'Clean Sport', description: 'Educación, controles, listado de sustancias y autorización terapéutica (AUT).', keywords: ['antidopaje', 'aut', 'wada', 'clean sport'], allowedRoles: COMPETITIVE_ROLES },
  { id: 'objetivos_habitos', areaId: 'area_salud', title: 'Metas, Hábitos & Desafíos', shortTitle: 'Metas & Hábitos', description: 'Tracker diario de hábitos deportivos, rachas de hidratación/sueño y metas cuantificables.', keywords: ['metas', 'habitos', 'rachas', 'desafios', 'objetivos'], allowedRoles: ALL_ROLES },
  { id: 'banco_pruebas_fisicas', areaId: 'area_salud', title: 'Batería de Tests Físicos & Baremo', shortTitle: 'Tests & Baremo', description: 'Protocolos Yo-Yo, CMJ, Sprint y Cooper con baremo automático de nivel y rankings.', keywords: ['tests', 'baremo', 'yoyo', 'cmj', 'sprint', 'cooper'], allowedRoles: [...STAFF_ROLES, 'Atleta/Deportista', 'Alumno'] },
  { id: 'control_hidratacion_peso', areaId: 'area_salud', title: 'Pesaje Pre/Post & Tasa de Sudoración', shortTitle: 'Sudoración', description: 'Cálculo automático de pérdida de peso corporal (%), tasa L/h y reposición hídrica post-sesión.', keywords: ['hidratacion', 'pesaje', 'sudoracion', 'agua', 'deshidratacion'], allowedRoles: COMPETITIVE_ROLES },

  // 8) Instalaciones y Gimnasio
  { id: 'instalaciones', areaId: 'area_instalaciones', title: 'Instalaciones y Espacios', shortTitle: 'Instalaciones', description: 'Mapa de sedes, canchas, salas, ocupación y estados operativos.', keywords: ['instalaciones', 'canchas', 'espacios'], allowedRoles: ALL_ROLES },
  { id: 'gimnasio', areaId: 'area_instalaciones', title: 'Gimnasio', shortTitle: 'Gimnasio', description: 'Socios, pases/membresías, rutinas de sala, ingresos y vencimientos.', keywords: ['gimnasio', 'membresias', 'rutinas'], allowedRoles: ALL_ROLES },
  { id: 'smart_gym', areaId: 'area_instalaciones', title: 'Smart Gym Interactivo', shortTitle: 'Smart Gym', description: 'Equipamiento conectado, máquinas, QR por aparato y guías de uso.', keywords: ['smart gym', 'maquinas', 'qr'], allowedRoles: ALL_ROLES },
  { id: 'lockers_accesos', areaId: 'area_instalaciones', title: 'Lockers y Accesos', shortTitle: 'Lockers', description: 'Asignación de casilleros, llaves/tarjetas y control de molinetes/ingresos.', keywords: ['lockers', 'molinetes', 'accesos'], allowedRoles: ALL_ROLES },
  { id: 'inventario', areaId: 'area_instalaciones', title: 'Inventario, Préstamos y Mantenimiento', shortTitle: 'Inventario', description: 'Stock de materiales, entrega/devolución de elementos y reparaciones.', keywords: ['inventario', 'stock', 'prestamos'], allowedRoles: STAFF_ROLES },
  { id: 'equipaciones_kit', areaId: 'area_instalaciones', title: 'Ropero y Equipaciones', shortTitle: 'Equipaciones', description: 'Talles, entregas de indumentaria oficial, dorsales y control de devoluciones.', keywords: ['ropero', 'indumentaria', 'dorsales'], allowedRoles: STAFF_ROLES },
  { id: 'objetos_perdidos', areaId: 'area_instalaciones', title: 'Objetos Perdidos', shortTitle: 'Perdidos', description: 'Registro fotográfico, ubicación de hallazgo y acta de devolución.', keywords: ['objetos perdidos', 'hallazgo'], allowedRoles: ALL_ROLES },
  { id: 'check_in_facial_rfid', areaId: 'area_instalaciones', title: 'Control de Molinetes & Pases Visita', shortTitle: 'Molinetes', description: 'Validación en vivo de ingresos por DNI/QR/RFID, estado de cuota y emisión de pases de visita.', keywords: ['molinetes', 'rfid', 'pases', 'visita', 'acceso'], allowedRoles: STAFF_ROLES },
  { id: 'mantenimiento_preventivo', areaId: 'area_instalaciones', title: 'Mantenimiento Preventivo & Órdenes', shortTitle: 'Mantenimiento', description: 'Órdenes de trabajo técnico para canchas, máquinas Smart Gym, luminarias y vestuarios.', keywords: ['mantenimiento', 'reparaciones', 'ordenes', 'canchas', 'maquinas'], allowedRoles: STAFF_ROLES },
  { id: 'control_vestuarios_botiquin', areaId: 'area_instalaciones', title: 'Control de Vestuarios & Botiquín DEA', shortTitle: 'Vestuarios & DEA', description: 'Asignación de vestuarios, llaves, higiene y stock/vencimientos de botiquín y DEA.', keywords: ['vestuarios', 'botiquin', 'dea', 'llaves', 'insumos'], allowedRoles: STAFF_ROLES },

  // 9) Administración y Finanzas
  { id: 'administracion_institucional', areaId: 'area_finanzas', title: 'Administración Institucional 360°', shortTitle: 'Admin Institucional', description: 'Sistema unificado de Gobierno, Personas, Economía, Operaciones, Relaciones, Control, Gemelo Digital, Semáforo, Riesgos e IA.', keywords: ['administracion institucional', 'gobierno', 'comision', 'reglamentos', 'temporadas', 'organigrama', 'semaforo', 'riesgos', 'expediente 360', 'gemelo digital'], highlighted: true, allowedRoles: LEADERSHIP_ROLES },
  { id: 'suite_institucional', areaId: 'area_finanzas', title: 'Centro Institucional Plus', shortTitle: 'Suite ARS$', description: 'Suite de 8 módulos integrados en ARS$: resumen, becas, actas, seguros, alianzas, voluntarios, flota y obras.', keywords: ['suite', 'ars', 'institucional', 'becas', 'actas'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'becas_beneficios', areaId: 'area_finanzas', title: 'Becas y Beneficios', shortTitle: 'Becas', description: 'Descuentos deportivos o por grupo familiar (hermanos), porcentaje o monto fijo.', keywords: ['becas', 'beneficios', 'descuentos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'asambleas_actas', areaId: 'area_finanzas', title: 'Asambleas y Actas', shortTitle: 'Asambleas', description: 'Reuniones de Comisión Directiva, quórum, mociones, votación y acta PDF.', keywords: ['asambleas', 'actas', 'comision', 'pdf'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'seguros_cumplimiento', areaId: 'area_finanzas', title: 'Seguros y Cumplimiento', shortTitle: 'Seguros', description: 'Pólizas, ART, habilitaciones municipales y alertas de vencimiento.', keywords: ['seguros', 'art', 'habilitaciones'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'bufet_cantina', areaId: 'area_finanzas', title: 'Bufet / Cantina POS', shortTitle: 'Cantina POS', description: 'Punto de venta rápido, stock de cantina y caja del turno.', keywords: ['bufet', 'cantina', 'pos', 'caja'], allowedRoles: STAFF_ROLES },
  { id: 'gestion_administrativa', areaId: 'area_finanzas', title: 'Gestión Administrativa', shortTitle: 'Expedientes', description: 'Expedientes, trámites internos, documentación societaria y mesa de entradas.', keywords: ['expedientes', 'tramites', 'administracion'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'finanzas', areaId: 'area_finanzas', title: 'Finanzas', shortTitle: 'Finanzas', description: 'Ingresos, egresos, cuotas, cobros, deudores, comprobantes y flujo de caja.', keywords: ['finanzas', 'cuotas', 'cobros', 'deudores'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'arqueo_caja', areaId: 'area_finanzas', title: 'Arqueo de Caja Diaria', shortTitle: 'Arqueo Caja', description: 'Apertura/cierre de caja por turno, medios de pago y diferencias.', keywords: ['arqueo', 'caja', 'turnos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'presupuesto_actividades', areaId: 'area_finanzas', title: 'Presupuesto de Actividades', shortTitle: 'Presupuestos', description: 'Presupuesto por disciplina, evento o gira vs. gasto real.', keywords: ['presupuesto', 'disciplinas', 'gasto'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'compras_proveedores', areaId: 'area_finanzas', title: 'Compras y Proveedores', shortTitle: 'Compras', description: 'Pedidos de compra, cotizaciones, proveedores y facturas.', keywords: ['compras', 'proveedores', 'facturas'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'patrocinios_sponsors', areaId: 'area_finanzas', title: 'Patrocinios y Sponsors', shortTitle: 'Sponsors', description: 'Contratos de sponsors, entregables de marca y vigencias.', keywords: ['sponsors', 'patrocinios', 'marca'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'tienda_oficial', areaId: 'area_finanzas', title: 'Tienda Oficial y Ticketing', shortTitle: 'Tienda & Tickets', description: 'Venta de merchandising/indumentaria y entradas para eventos o partidos.', keywords: ['tienda', 'ticketing', 'entradas', 'merchandising'], allowedRoles: ALL_ROLES },
  { id: 'billetera_virtual', areaId: 'area_finanzas', title: 'Billetera Virtual & Pases', shortTitle: 'Billetera', description: 'Saldo en ARS$, carga de créditos, packs de clases y pagos rápidos en cantina/tienda.', keywords: ['billetera', 'saldo', 'creditos', 'packs', 'pagos'], allowedRoles: ALL_ROLES },
  { id: 'viaticos_rendiciones', areaId: 'area_finanzas', title: 'Viáticos, Fondo Común & Rendiciones', shortTitle: 'Viáticos ARS$', description: 'Control de viáticos de delegaciones, carga de comprobantes, aprobaciones y reembolsos en ARS$.', keywords: ['viaticos', 'rendiciones', 'gastos', 'delegacion', 'reembolsos'], allowedRoles: STAFF_ROLES },
  { id: 'cuotas_planes_cobros', areaId: 'area_finanzas', title: 'Planes de Cuota, Morosidad & Recibos', shortTitle: 'Cuotas & Recibos', description: 'Planes arancelarios en ARS$, registro de pagos, recordatorios WhatsApp y recibos.', keywords: ['cuotas', 'morosidad', 'recibos', 'planes', 'cobros', 'ars'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'caja_chica_buffet_turnos', areaId: 'area_finanzas', title: 'Caja Chica, Rendición de Turno & Proveedores', shortTitle: 'Caja Chica ARS$', description: 'Control de saldo inicial, ingresos/egresos con comprobante y arqueo de turno en ARS$.', keywords: ['caja chica', 'arqueo', 'egresos', 'turnos', 'comprobantes', 'ars'], allowedRoles: STAFF_ROLES },
  { id: 'flujo_caja_proyectado', areaId: 'area_finanzas', title: 'Flujo de Caja Proyectado & Escenarios', shortTitle: 'Cash Flow', description: 'Proyección semanal y mensual de liquidez en ARS$/USD, ingresos estimados, egresos comprometidos y reservas.', keywords: ['flujo de caja', 'cash flow', 'liquidez', 'proyeccion', 'escenarios', 'tesoreria', 'ars', 'usd'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'cobranzas_mora_recupero', areaId: 'area_finanzas', title: 'Cobranzas, Mora & Recupero de Cartera', shortTitle: 'Cobranzas & Mora', description: 'Aging de deuda 30/60/90+ días, planes de refinanciación, débito automático y seguimiento de recupero.', keywords: ['cobranzas', 'mora', 'aging', 'deuda', 'refinanciacion', 'recupero', 'debito'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'centros_costo_rentabilidad', areaId: 'area_finanzas', title: 'Centros de Costo & Prorrateos', shortTitle: 'Centros Costo', description: 'Asignación de gastos directos e indirectos por disciplina, sede, evento y unidad de negocio.', keywords: ['centros de costo', 'prorrateo', 'gastos', 'asignacion', 'unidades'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'inversiones_plazos_fijos', areaId: 'area_finanzas', title: 'Inversiones, Plazos Fijos & Reservas', shortTitle: 'Inversiones', description: 'Cartera de plazos fijos, fondos comunes, tasas TNA/TEA y reserva anticíclica institucional.', keywords: ['inversiones', 'plazos fijos', 'fci', 'tna', 'tea', 'reservas', 'intereses'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'deuda_prestamos_financiamiento', areaId: 'area_finanzas', title: 'Préstamos, Créditos & Deuda Financiera', shortTitle: 'Préstamos & Deuda', description: 'Cronograma de amortización de cuotas, capital/interés, vencimientos bancarios y líneas de crédito.', keywords: ['prestamos', 'creditos', 'deuda', 'amortizacion', 'cuotas', 'financiamiento'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'cierres_mensuales_contables', areaId: 'area_finanzas', title: 'Cierres Mensuales & Anuales Contables', shortTitle: 'Cierre Mensual', description: 'Checklist de cierre de período, conciliaciones obligatorias, bloqueos de edición y acta financiera.', keywords: ['cierre', 'mensual', 'anual', 'periodo', 'conciliacion', 'contable'], allowedRoles: LEADERSHIP_ROLES },

  // 10) Comunidad y Comunicación
  { id: 'chat', areaId: 'area_comunidad', title: 'Chat Institucional', shortTitle: 'Chat', description: 'Mensajería directa y grupal en tiempo real, adjuntos, notas de voz y llamadas WebRTC.', keywords: ['chat', 'mensajes', 'webrtc', 'llamadas'], allowedRoles: ALL_ROLES },
  { id: 'noticias_internas', areaId: 'area_comunidad', title: 'Noticias Internas', shortTitle: 'Noticias', description: 'Comunicados oficiales y boletines segmentados.', keywords: ['noticias', 'boletines', 'comunicados'], allowedRoles: ALL_ROLES },
  { id: 'contenidos', areaId: 'area_comunidad', title: 'Muro / Contenidos', shortTitle: 'Muro Social', description: 'Feed social del club con publicaciones, fotos, reacciones y novedades.', keywords: ['muro', 'feed', 'publicaciones'], allowedRoles: ALL_ROLES },
  { id: 'tareas_comunicados_tablon', areaId: 'area_comunidad', title: 'Tablón de Tareas y Comunicados', shortTitle: 'Tablón', description: 'Tareas asignadas al equipo, prioridades y comunicados fijados.', keywords: ['tareas', 'tablon', 'prioridades'], allowedRoles: ALL_ROLES },
  { id: 'email_oficial', areaId: 'area_comunidad', title: 'Email Oficial', shortTitle: 'Email Oficial', description: 'Envío y gestión de correos institucionales.', keywords: ['email', 'correo', 'institucional'], allowedRoles: STAFF_ROLES },
  { id: 'prensa_medios', areaId: 'area_comunidad', title: 'Prensa y Medios', shortTitle: 'Prensa', description: 'Acreditaciones, gacetillas, zona mixta y agenda de prensa.', keywords: ['prensa', 'gacetillas', 'medios'], allowedRoles: STAFF_ROLES },
  { id: 'encuestas', areaId: 'area_comunidad', title: 'Encuestas Radar', shortTitle: 'Encuestas', description: 'Sondeos de satisfacción, clima interno y votaciones rápidas.', keywords: ['encuestas', 'radar', 'votaciones'], allowedRoles: ALL_ROLES },
  { id: 'cursos', areaId: 'area_academia', title: 'Cursos y Capacitación', shortTitle: 'Cursos', description: 'Aulas virtuales, material formativo y certificados para entrenadores/alumnos.', keywords: ['cursos', 'capacitacion', 'certificados'], allowedRoles: ALL_ROLES },
  { id: 'documentos', areaId: 'area_herramientas', title: 'Generador de Documentos', shortTitle: 'Documentos', description: 'Plantillas de certificados, deslindes, autorizaciones y notas oficiales listas para firmar.', keywords: ['documentos', 'deslindes', 'firma', 'certificados'], allowedRoles: ALL_ROLES },
  { id: 'streaming_vivo', areaId: 'area_audiovisual_broadcast_club', title: 'Streaming, Marcador TV & En Vivo', shortTitle: 'Marcador TV', description: 'Consola de marcador deportivo en vivo, reloj de partido y ticker de incidencias.', keywords: ['streaming', 'marcador', 'tv', 'en vivo', 'scoreboard'], allowedRoles: ALL_ROLES },
  { id: 'bolsa_equipamiento', areaId: 'area_instalaciones', title: 'Bolsa de Equipamiento & Trueque', shortTitle: 'Equipamiento', description: 'Mercado interno seguro entre socios y familias para intercambio o venta de indumentaria y calzado.', keywords: ['equipamiento', 'trueque', 'botines', 'raquetas', 'bolsa'], allowedRoles: ALL_ROLES },
  { id: 'sala_prensa_partidos', areaId: 'area_comunidad', title: 'Gacetillas, Placas de Resultado & Redes', shortTitle: 'Prensa & Redes', description: 'Generador rápido de previas, placas post-partido y comunicados listos para WhatsApp e Instagram.', keywords: ['prensa', 'gacetillas', 'redes', 'whatsapp', 'resultado', 'previa'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },

  // 11) Analítica e Informes
  { id: 'estadisticas', areaId: 'area_analitica', title: 'Estadísticas Deportivas', shortTitle: 'Estadísticas', description: 'Métricas de rendimiento colectivo e individual.', keywords: ['estadisticas', 'metricas', 'rendimiento'], allowedRoles: ALL_ROLES },
  { id: 'analitica_avanzada', areaId: 'area_analitica', title: 'Analítica Avanzada', shortTitle: 'Analítica Pro', description: 'Cruces multidimensionales y tendencias predictivas.', keywords: ['analitica', 'predictiva', 'tendencias'], allowedRoles: STAFF_ROLES },
  { id: 'comparativa', areaId: 'area_analitica', title: 'Comparativa Histórica', shortTitle: 'Comparativa', description: 'Evolución entre temporadas, categorías o períodos.', keywords: ['comparativa', 'historica', 'temporadas'], allowedRoles: STAFF_ROLES },
  { id: 'reportes', areaId: 'area_analitica', title: 'Reportes', shortTitle: 'Reportes', description: 'Exportación de informes ejecutivos en PDF, Excel/CSV e impresión directa.', keywords: ['reportes', 'pdf', 'csv', 'exportar'], allowedRoles: STAFF_ROLES },
  { id: 'inteligencia_estrategica', areaId: 'area_analitica', title: 'Centro de Inteligencia y Planificación Estratégica', shortTitle: 'Estrategia IA', description: 'FODA, PESTEL, CAME, Porter, VRIO, BCG, Ansoff, BSC, SMART, Riesgos, Stakeholders, Canvas, KPIs, IA y Exportación.', keywords: ['estrategia', 'foda', 'pestel', 'came', 'porter', 'vrio', 'bcg', 'ansoff', 'bsc', 'smart', 'riesgos', 'stakeholders', 'canvas', 'planificacion', 'kpi', 'ia'], highlighted: true, allowedRoles: STAFF_ROLES },
  { id: 'radar_retencion', areaId: 'area_analitica', title: 'Radar de Asistencia & Retención', shortTitle: 'Retención', description: 'Detección temprana de socios y atletas con baja asistencia, alertas preventivas y seguimiento.', keywords: ['retencion', 'desercion', 'asistencia', 'radar', 'riesgo'], allowedRoles: STAFF_ROLES },

  // 12) Herramientas e Integraciones
  { id: 'qr_hub', areaId: 'area_herramientas', title: 'Hub QR Inteligente', shortTitle: 'Hub QR', description: 'Creación e impresión de códigos QR para carnets, máquinas, asistencias y fichas públicas.', keywords: ['qr', 'carnet', 'escaner', 'inteligente'], allowedRoles: ALL_ROLES },
  { id: 'automatizaciones', areaId: 'area_herramientas', title: 'Automatizaciones', shortTitle: 'Automatizar', description: 'Reglas automáticas por eventos: avisos de vencimiento, recordatorios y alertas.', keywords: ['automatizaciones', 'reglas', 'eventos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'mi_google_drive', areaId: 'area_herramientas', title: 'Mi Google Drive', shortTitle: 'Google Drive', description: 'Integración OAuth para navegar, subir y vincular archivos directamente con Google Drive.', keywords: ['google drive', 'drive', 'archivos', 'oauth'], allowedRoles: ALL_ROLES },
  { id: 'multimedia', areaId: 'area_herramientas', title: 'Galería Multimedia', shortTitle: 'Multimedia', description: 'Repositorio centralizado de imágenes, videos y material gráfico.', keywords: ['multimedia', 'galeria', 'videos'], allowedRoles: ALL_ROLES },
  { id: 'almacenamiento', areaId: 'area_herramientas', title: 'Almacenamiento', shortTitle: 'Almacenamiento', description: 'Control de espacio ocupado y archivos adjuntos de la institución.', keywords: ['almacenamiento', 'espacio', 'adjuntos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'android_hub', areaId: 'area_herramientas', title: 'Android Hub', shortTitle: 'Android Hub', description: 'Herramientas y configuración enfocadas en uso móvil/PWA en Android.', keywords: ['android', 'pwa', 'movil'], allowedRoles: ALL_ROLES },
  { id: 'generador_credenciales', areaId: 'area_herramientas', title: 'Generador de Credenciales & Diplomas', shortTitle: 'Credenciales', description: 'Diseño e impresión en 1 clic de carnets QR, pases de torneo y diplomas oficiales de la sede.', keywords: ['credenciales', 'carnets', 'diplomas', 'qr', 'imprimir'], allowedRoles: ALL_ROLES },

  // 13) Configuración y Sistema
  { id: 'configuracion', areaId: 'area_sistema', title: 'Ajustes Generales', shortTitle: 'Ajustes', description: 'Datos del club, moneda/región, horarios y parámetros operativos.', keywords: ['ajustes', 'configuracion', 'moneda'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'personalizacion', areaId: 'area_sistema', title: 'Personalización & Diseñador Universo', shortTitle: 'Diseñador', description: 'Colores personalizados de la app, diseño de tarjetas, bordes, sombras, tipografía y fondos para cada usuario o sede.', keywords: ['personalizacion', 'colores', 'tarjetas', 'diseñador', 'tema'], highlighted: true, allowedRoles: ALL_ROLES },
  { id: 'gobernanza_historial_config', areaId: 'area_sistema', title: 'Historial de Gobernanza', shortTitle: 'Gobernanza', description: 'Registro de cambios en configuraciones críticas y permisos.', keywords: ['gobernanza', 'historial', 'cambios'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'campos_personalizados', areaId: 'area_sistema', title: 'Campos Personalizados', shortTitle: 'Campos', description: 'Ampliación dinámica de formularios de personas, fichas o inventario.', keywords: ['campos', 'formularios', 'dinamicos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'auditoria', areaId: 'area_sistema', title: 'Auditoría', shortTitle: 'Auditoría', description: 'Historial detallado de quién creó, editó o eliminó cada registro y cuándo.', keywords: ['auditoria', 'registro', 'trazabilidad'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'papelera', areaId: 'area_sistema', title: 'Papelera', shortTitle: 'Papelera', description: 'Recuperación o borrado definitivo de elementos eliminados.', keywords: ['papelera', 'recuperar', 'eliminar'], allowedRoles: LEADERSHIP_ROLES },

  // 14) Academia, Escuelas y Formación
  { id: 'academia_escuelas_formativas', areaId: 'area_academia', title: 'Escuelas Formativas & Niveles', shortTitle: 'Escuelas', description: 'Gestión de grupos formativos por edad y nivel, docentes a cargo, horarios y cupos disponibles.', keywords: ['academia', 'escuela', 'formativas', 'niveles', 'cupos', 'infantil'], allowedRoles: ACADEMIC_ROLES },
  { id: 'academia_boletines_progreso', areaId: 'area_academia', title: 'Boletines de Progreso & Seguimiento Escolar', shortTitle: 'Boletines', description: 'Informes periódicos de valores, técnica, asistencia escolar y envío directo a familias por WhatsApp.', keywords: ['boletines', 'progreso', 'escolar', 'familias', 'evaluacion', 'valores'], allowedRoles: ACADEMIC_ROLES },
  { id: 'academia_niveles_educativos', areaId: 'area_academia', title: 'Educación Formal, Niveles Escolares & DUA', shortTitle: 'Educación Formal', description: 'Estructura de niveles jardín, primaria, secundaria, terciario/universitario, adecuaciones DUA y actas.', keywords: ['educacion', 'colegio', 'escuela', 'universidad', 'dua', 'niveles', 'academico'], allowedRoles: ACADEMIC_ROLES },
  { id: 'academia_certificaciones_docentes', areaId: 'area_academia', title: 'Certificaciones, Mesas Evaluadoras & Trayectos', shortTitle: 'Certificaciones', description: 'Trayectos de capacitación continua para entrenadores y árbitros, mesas de examen y diplomas QR.', keywords: ['certificaciones', 'mesas', 'trayectos', 'capacitacion', 'diplomas', 'docentes'], allowedRoles: STAFF_ROLES },

  // 15) Logística, Flota y Delegaciones
  { id: 'logistica_flota_traslados', areaId: 'area_logistica_viajes', title: 'Flota Vehicular, Choferes & Hojas de Ruta', shortTitle: 'Flota & Rutas', description: 'Control de unidades, VTV/seguros, choferes, horarios de salida/regreso y costos de traslado en ARS$.', keywords: ['flota', 'vehiculos', 'micros', 'choferes', 'rutas', 'vtv'], allowedRoles: STAFF_ROLES },
  { id: 'logistica_hospedajes_utileria', areaId: 'area_logistica_viajes', title: 'Hospedajes, Habitaciones & Utilería de Viaje', shortTitle: 'Hospedajes', description: 'Distribución de habitaciones por delegación, régimen alimentario y control de baúles de utilería.', keywords: ['hospedajes', 'hotel', 'habitaciones', 'utileria', 'delegacion', 'viaje'], allowedRoles: STAFF_ROLES },

  // 16) eSports, Simulación e Innovación
  { id: 'esports_rosters_scrims', areaId: 'area_esports_innovacion', title: 'Rosters eSports, Scrims & Rankings', shortTitle: 'eSports', description: 'Equipos competitivos de eSports, calendario de scrims, ligas virtuales, rol de jugadores y ELO.', keywords: ['esports', 'gaming', 'scrims', 'rosters', 'torneos', 'elo'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista', 'Alumno'] },
  { id: 'innovacion_sensores_iot', areaId: 'area_esports_innovacion', title: 'Wearables, Chalecos GPS & Sensores IoT', shortTitle: 'Sensores IoT', description: 'Asignación de chalecos GPS, bandas cardíacas y cámaras tácticas con batería y calibración.', keywords: ['iot', 'sensores', 'wearables', 'chalecos', 'gps', 'innovacion'], allowedRoles: STAFF_ROLES },

  // 17) Legales, Gobernanza y Club Sostenible
  { id: 'legales_cumplimiento_etica', areaId: 'area_legales_sostenibilidad', title: 'Cumplimiento Legal, Salvaguarda & Ética', shortTitle: 'Salvaguarda', description: 'Registro de antecedentes del staff, protocolos de protección al menor, consentimientos y vigencia.', keywords: ['legales', 'salvaguarda', 'etica', 'cumplimiento', 'antecedentes', 'menores'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'sostenibilidad_club_verde', areaId: 'area_legales_sostenibilidad', title: 'Club Verde, Reciclaje & Impacto Social', shortTitle: 'Club Verde', description: 'Iniciativas sustentables de ahorro de agua/energía, reciclaje en sede y acciones solidarias.', keywords: ['sostenibilidad', 'verde', 'reciclaje', 'ecologia', 'solidario', 'impacto'], allowedRoles: ALL_ROLES },

  // 18) Disciplinas Acuáticas y Natatorios
  { id: 'acuatico_escuela_carriles', areaId: 'area_acuaticos', title: 'Escuela de Natación, Niveles & Carriles', shortTitle: 'Natación & Carriles', description: 'Niveles de dominio acuático, asignación de andariveles por ritmo, SWOLF, send-off y pases de nivel.', keywords: ['natacion', 'acuatico', 'carriles', 'andariveles', 'pileta', 'swolf'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'acuatico_seguridad_agua', areaId: 'area_acuaticos', title: 'Seguridad Hídrica, Guardavidas & Calidad de Agua', shortTitle: 'Agua & Guardavidas', description: 'Control de pH, cloro libre/combinado, temperatura de pileta, turnos de guardavidas y habilitación.', keywords: ['guardavidas', 'cloro', 'ph', 'agua', 'seguridad', 'pileta', 'hidrica'], allowedRoles: STAFF_ROLES },
  { id: 'acuatico_torneos_aguas', areaId: 'area_acuaticos', title: 'Torneos Acuáticos, Series & Aguas Abiertas', shortTitle: 'Torneos Natación', description: 'Armado de series clasificatorias, marcas personales, relevos 4x50 y logística de aguas abiertas.', keywords: ['torneos', 'natacion', 'series', 'aguas abiertas', 'relevos', 'tiempos'], allowedRoles: COMPETITIVE_ROLES },

  // 19) Artes Marciales y Deportes de Combate
  { id: 'combate_grados_tatami', areaId: 'area_combate_marciales', title: 'Grados, Cinturones & Gestión de Tatami', shortTitle: 'Grados & Tatami', description: 'Progresión de cinturones/fajas, mesas de examen, requisitos de katas/formas y agenda de tatami.', keywords: ['artes marciales', 'cinturones', 'grados', 'tatami', 'dojo', 'examenes'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'combate_sparring_pesaje', areaId: 'area_combate_marciales', title: 'Sparring Seguro, Pesaje & Llaves de Torneo', shortTitle: 'Sparring & Pesaje', description: 'Matriz de contacto por nivel, emparejamiento por peso/experiencia, pesaje oficial y brackets.', keywords: ['sparring', 'combate', 'pesaje', 'boxeo', 'judo', 'taekwondo', 'mma'], allowedRoles: COMPETITIVE_ROLES },

  // 20) Arte, Danza, Música y Cultura
  { id: 'arte_talleres_ensayos', areaId: 'area_arte_cultura', title: 'Talleres Artísticos, Ensambles & Salas', shortTitle: 'Arte & Ensayos', description: 'Clases de danza, música, teatro y canto, reserva de salas con espejos/acústica y repertorio.', keywords: ['arte', 'danza', 'musica', 'teatro', 'ensayos', 'talleres', 'cultura'], allowedRoles: ACADEMIC_ROLES },
  { id: 'arte_muestras_jurados', areaId: 'area_arte_cultura', title: 'Muestras, Festivales, Vestuario & Jurados', shortTitle: 'Muestras & Jurados', description: 'Cronograma de funciones, inventario de vestuario/escenografía, rúbricas de jurados e imagen.', keywords: ['muestras', 'festivales', 'vestuario', 'jurados', 'escenario', 'rubricas'], allowedRoles: ACADEMIC_ROLES },

  // 21) Colonias, Campamentos y Aire Libre
  { id: 'colonias_grupos_turnos', areaId: 'area_colonias_aire_libre', title: 'Colonias de Vacaciones, Grupos & Ratios', shortTitle: 'Colonias & Ratios', description: 'Turnos de colonia, grupos etarios, control de ratio líder/niño, retiros autorizados y fogones.', keywords: ['colonias', 'vacaciones', 'grupos', 'ratios', 'retiros', 'menores'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'colonias_campamentos_rutas', areaId: 'area_colonias_aire_libre', title: 'Campamentos, Senderos, Carpas & Contingencias', shortTitle: 'Campamentos', description: 'Rutas de trekking, alertas climáticas, distribución de carpas/cabañas y bitácora ambiental.', keywords: ['campamentos', 'trekking', 'senderos', 'carpas', 'aire libre', 'clima'], allowedRoles: STAFF_ROLES },

  // 22) Comedores, Cocina y Seguridad Alimentaria
  { id: 'comedor_menus_alergias', areaId: 'area_comedores_gastronomia', title: 'Comedores, Menús Cíclicos & Control de Alergias', shortTitle: 'Menús & Alergias', description: 'Planificación semanal de menús, alertas de alergias e intolerancias (Sin TACC/APLV) con fuente.', keywords: ['comedor', 'menus', 'alergias', 'sintacc', 'aplv', 'alimentacion'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'comedor_cocina_viandas', areaId: 'area_comedores_gastronomia', title: 'Cocina, Producción, Raciones & Viandas de Gira', shortTitle: 'Cocina & Viandas', description: 'Planillas de raciones por turno, control térmico HACCP, stock de cocina y viandas de viaje.', keywords: ['cocina', 'raciones', 'haccp', 'viandas', 'produccion', 'comedor'], allowedRoles: STAFF_ROLES },

  // 23) Estudios Boutique, Pilates, Yoga y Fitness
  { id: 'boutique_clases_camas', areaId: 'area_boutique_fitness', title: 'Estudios Boutique, Reformers & Grilla Grupal', shortTitle: 'Boutique & Reformer', description: 'Reserva exacta por cama Reformer, bici indoor o mat, listas de espera y ocupación por sala.', keywords: ['boutique', 'pilates', 'reformer', 'yoga', 'spinning', 'indoor', 'clases'], allowedRoles: GYM_STUDIO_ROLES },
  { id: 'boutique_programas_especiales', areaId: 'area_boutique_fitness', title: 'Fitness Grupal, Coreografías & Poblaciones Especiales', shortTitle: 'Fitness Grupal', description: 'Programas por objetivo, adultos mayores, prenatal con apto médico y packs de créditos.', keywords: ['fitness', 'grupal', 'adultos mayores', 'prenatal', 'packs', 'programas'], allowedRoles: GYM_STUDIO_ROLES },

  // 24) Bienestar, Spa Deportivo y Recuperación
  { id: 'bienestar_cabinas_terapias', areaId: 'area_bienestar_spa', title: 'Cabinas, Masoterapia, Crioterapia & Hidroterapia', shortTitle: 'Spa & Cabinas', description: 'Agenda de cabinas y terapeutas, circuitos térmicos, presoterapia, insumos y contraindicaciones.', keywords: ['spa', 'bienestar', 'cabinas', 'masoterapia', 'crioterapia', 'hidroterapia'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'bienestar_corporativo_pausas', areaId: 'area_bienestar_spa', title: 'Bienestar Laboral, Pausas Activas & Ergonomía', shortTitle: 'Bienestar Laboral', description: 'Programas corporativos para empresas, pausas activas en planta, ergonomía y adherencia.', keywords: ['corporativo', 'empresas', 'pausas activas', 'ergonomia', 'laboral', 'bienestar'], allowedRoles: GYM_STUDIO_ROLES },

  // 25) Gestión Pública, Municipal y Programas Sociales
  { id: 'publico_polideportivos_programas', areaId: 'area_gestion_publica', title: 'Polideportivos Municipales & Programas Sociales', shortTitle: 'Polideportivos', description: 'Escuelas barriales gratuitas, cupos ciudadanos por distrito, sedes municipales y presentismo.', keywords: ['municipal', 'publico', 'polideportivo', 'barrial', 'social', 'gratuito'], allowedRoles: ALL_ROLES },
  { id: 'publico_subsidios_transparencia', areaId: 'area_gestion_publica', title: 'Subsidios, Becas Comunitarias & Rendición Pública', shortTitle: 'Rendición Pública', description: 'Padrón auditable de beneficiarios, asignación de subsidios en ARS$ y reportes de transparencia.', keywords: ['subsidios', 'becas', 'rendicion', 'transparencia', 'publico', 'ong'], allowedRoles: LEADERSHIP_ROLES },

  // 26) Deportes de Raqueta, Pistas y Rankings
  { id: 'raqueta_reservas_escaleras', areaId: 'area_raqueta_canchas', title: 'Tenis, Pádel & Squash — Canchas y Escaleras', shortTitle: 'Raqueta & Escalera', description: 'Reserva de pistas por superficie, iluminación nocturna, desafíos internos y ranking tipo escalera.', keywords: ['tenis', 'padel', 'squash', 'canchas', 'escalera', 'ranking', 'raqueta'], allowedRoles: ALL_ROLES },
  { id: 'raqueta_encordado_proshop', areaId: 'area_raqueta_canchas', title: 'Taller de Encordado, Grips & Pro-Shop', shortTitle: 'Encordado & Shop', description: 'Órdenes de encordado por tensión en lbs/kg, cambio de overgrips, alquiler de paletas y stock en ARS$.', keywords: ['encordado', 'cuerdas', 'grips', 'paletas', 'proshop', 'tension'], allowedRoles: ALL_ROLES },

  // 27) Deporte Adaptado, Inclusión y Paradesporto
  { id: 'adaptado_clasificacion_apoyos', areaId: 'area_deporte_adaptado', title: 'Clasificación Funcional & Apoyos Técnicos', shortTitle: 'Clasificación', description: 'Registro funcional paradesportivo, asignación de guías/intérpretes LSA y adaptaciones de práctica.', keywords: ['adaptado', 'paradesporto', 'inclusion', 'clasificacion', 'guias', 'accesible'], allowedRoles: STAFF_ROLES },
  { id: 'adaptado_equipamiento_accesibilidad', areaId: 'area_deporte_adaptado', title: 'Sillas Deportivas, Prótesis & Accesibilidad', shortTitle: 'Equip. Adaptado', description: 'Inventario y mantenimiento de sillas de juego, rampas móviles, señalética accesible y traslados.', keywords: ['sillas', 'protesis', 'rampas', 'accesibilidad', 'adaptado', 'mantenimiento'], allowedRoles: ALL_ROLES },

  // 28) Federaciones, Asociaciones y Ligas Regionales
  { id: 'federacion_afiliaciones_clubes', areaId: 'area_federaciones_ligas', title: 'Clubes Afiliados, Fichajes & Aranceles', shortTitle: 'Clubes Afiliados', description: 'Padrón de entidades afiliadas, pases interclubes, vigencia de personería y aranceles en ARS$.', keywords: ['federacion', 'asociacion', 'clubes', 'afiliaciones', 'pases', 'liga'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'federacion_calendario_selecciones', areaId: 'area_federaciones_ligas', title: 'Selecciones Regionales & Boletines Oficiales', shortTitle: 'Selecciones', description: 'Citaciones a seleccionados regionales, publicación de boletines oficiales y resoluciones reglamentarias.', keywords: ['selecciones', 'boletines', 'reglamentos', 'federacion', 'regional'], allowedRoles: ALL_ROLES },

  // 29) Residencias, Pretemporadas y Turismo Deportivo
  { id: 'residencia_pension_juvenil', areaId: 'area_turismo_residencias', title: 'Pensión Deportiva, Camas & Tutoría Juvenil', shortTitle: 'Pensión Juvenil', description: 'Control de habitaciones de residentes, asistencia nocturna, salidas autorizadas y seguimiento escolar.', keywords: ['pension', 'residencia', 'juveniles', 'camas', 'tutoria', 'alojamiento'], allowedRoles: STAFF_ROLES },
  { id: 'turismo_pretemporadas_stages', areaId: 'area_turismo_residencias', title: 'Pretemporadas, Stages & Delegaciones Visitantes', shortTitle: 'Stages & Turismo', description: 'Armado de paquetes de concentración (campos, gym, alojamiento y comedor) para equipos visitantes.', keywords: ['pretemporada', 'stage', 'turismo', 'delegaciones', 'concentracion'], allowedRoles: STAFF_ROLES },

  // 30) Marketing, Captación y Experiencia VIP
  { id: 'marketing_campanas_captacion', areaId: 'area_marketing_socios', title: 'Campañas de Captación, Leads & Referidos', shortTitle: 'Captación & Leads', description: 'Seguimiento de interesados, clases de prueba, códigos de referido para socios y tasas de conversión.', keywords: ['marketing', 'captacion', 'leads', 'referidos', 'promociones', 'socios'], allowedRoles: STAFF_ROLES },
  { id: 'marketing_hospitality_palcos', areaId: 'area_marketing_socios', title: 'Hospitality, Palcos VIP & Abonos Anuales', shortTitle: 'Palcos & Abonos', description: 'Asignación de plateas, palcos corporativos, credenciales VIP y renovaciones de temporada en ARS$.', keywords: ['hospitality', 'palcos', 'vip', 'abonos', 'plateas', 'experiencia'], allowedRoles: ALL_ROLES },

  // 31) Infraestructura, Energía y Seguridad Edilicia
  { id: 'infra_obras_proyectos', areaId: 'area_infraestructura_seguridad', title: 'Obras, Proyectos & Habilitaciones Técnicas', shortTitle: 'Obras & Planos', description: 'Control de obras por etapa, contratistas, certificados de bomberos/electromecánica y presupuesto ARS$.', keywords: ['obras', 'infraestructura', 'proyectos', 'habilitaciones', 'bomberos', 'planos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'infra_energia_climatizacion', areaId: 'area_infraestructura_seguridad', title: 'Energía, Riego Automático & Calderas', shortTitle: 'Energía & Riego', description: 'Lectura de medidores eléctricos/gas, programación de riego de canchas, calderas y ahorro LED.', keywords: ['energia', 'riego', 'calderas', 'electricidad', 'gas', 'medidores'], allowedRoles: STAFF_ROLES },
  { id: 'infra_control_accesos_cctv', areaId: 'area_infraestructura_seguridad', title: 'Vigilancia Perimetral, Portería & Rondas', shortTitle: 'Vigilancia', description: 'Libro de guardia en portón, ingreso de contratistas/visitas, rondas nocturnas y llaves maestras.', keywords: ['vigilancia', 'porteria', 'seguridad', 'rondas', 'llaves', 'cctv'], allowedRoles: STAFF_ROLES },

  // 32) Cuerpo Técnico, Charlas y Dirección de Equipo
  { id: 'dt_pizarra_convocatoria_titulares', areaId: 'area_cuerpo_tecnico_dt', title: 'Alineaciones, XI Titular & Rotaciones de Plantel', shortTitle: 'Titulares & XI', description: 'Armado de sistemas tácticos, titulares, banco de relevos, minutos acumulados y cobertura por puesto.', keywords: ['dt', 'titulares', 'alineacion', 'formacion', 'rotaciones', 'once', 'plantel'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'dt_charlas_vestuario_objetivos', areaId: 'area_cuerpo_tecnico_dt', title: 'Charlas Técnicas, Plan de Partido & Consignas', shortTitle: 'Plan de Partido', description: 'Guión de charla previa y entretiempo, claves por fase de juego, roles tácticos y checklist de vestuario.', keywords: ['charlas', 'vestuario', 'plan de partido', 'dt', 'consignas', 'tactica'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'dt_reuniones_staff_microciclos', areaId: 'area_cuerpo_tecnico_dt', title: 'Mesa de Cuerpo Técnico & Reparto de Estaciones', shortTitle: 'Mesa Staff DT', description: 'Coordinación entre DT, ayudante de campo, PF, entrenador de arqueros y videoanalista por estación.', keywords: ['cuerpo tecnico', 'staff', 'ayudante', 'estaciones', 'reunion', 'microciclo'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'dt_estrategia_cambios_rivales', areaId: 'area_cuerpo_tecnico_dt', title: 'Banco de Suplentes, Ventanas de Cambios & Scouter', shortTitle: 'Cambios & Banco', description: 'Escenarios de variantes por minuto/resultado, ventanas reglamentarias y ajustes frente al rival.', keywords: ['suplentes', 'cambios', 'ventanas', 'banco', 'dt', 'variantes'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },

  // 33) Pedagogía, Clases y Gestión de Profesores
  { id: 'prof_diario_clases_grupos', areaId: 'area_pedagogia_profesores', title: 'Diario de Clases, Comisiones & Seguimiento Grupal', shortTitle: 'Diario Docente', description: 'Bitácora diaria de clases por comisión del profesor, objetivos didácticos, presentismo y alertas.', keywords: ['profesor', 'docente', 'diario', 'clases', 'comisiones', 'grupos'], allowedRoles: STAFF_ROLES },
  { id: 'prof_rubricas_habilidades_tecnicas', areaId: 'area_pedagogia_profesores', title: 'Rúbricas Técnicas, Escala 1–5 & Pases de Nivel', shortTitle: 'Rúbricas & Nivel', description: 'Evaluación por fundamento técnico con escala 1–5, devolución cualitativa y actas de promoción.', keywords: ['rubricas', 'evaluacion', 'fundamentos', 'nivel', 'profesor', 'tecnica'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista', 'Alumno'] },
  { id: 'prof_disponibilidad_suplencias_horas', areaId: 'area_pedagogia_profesores', title: 'Agenda Docente, Suplencias & Horas Cátedra ARS$', shortTitle: 'Agenda & Horas', description: 'Disponibilidad semanal de profesores, pedido/toma de suplencias y liquidación de horas en ARS$.', keywords: ['suplencias', 'horas', 'catedra', 'agenda', 'profesor', 'honorarios', 'ars'], allowedRoles: STAFF_ROLES },

  // 34) Taller Metodológico, Drills y Desarrollo Individual
  { id: 'dt_banco_drills_tareas', areaId: 'area_taller_tecnico_dt', title: 'Constructor de Tareas, Rondas & Espacios Reducidos', shortTitle: 'Drills & Rondas', description: 'Fichero técnico de drills por objetivo táctico, dimensiones, reglas de provocación, pausas e intensidad.', keywords: ['drills', 'tareas', 'rondas', 'espacios reducidos', 'ejercicios', 'dt', 'profesor'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES] },
  { id: 'dt_seguimiento_individual_idp', areaId: 'area_taller_tecnico_dt', title: 'Plan de Desarrollo Individual (IDP) & Tutorías 1-a-1', shortTitle: 'Plan IDP', description: 'Metas técnicas y tácticas personalizadas a 8 semanas, clips asignados y entrevistas mano a mano.', keywords: ['idp', 'desarrollo individual', 'tutoria', 'metas', 'jugador', 'dt', 'profesor'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista', 'Alumno'] },
  { id: 'prof_guardia_material_campo', areaId: 'area_taller_tecnico_dt', title: 'Reserva de Zonas de Cancha & Kits de Entrenamiento', shortTitle: 'Canchas & Kits', description: 'Reserva de sectores de campo sin choques de horarios y control de conos, vallas, pecheras y pelotas.', keywords: ['canchas', 'zonas', 'kits', 'conos', 'pecheras', 'material', 'profesor'], allowedRoles: STAFF_ROLES },

  // 35) Entrenamiento Específico de Arqueros y Puestos
  { id: 'esp_arqueros_sesiones_reactivos', areaId: 'area_arqueros_especialistas', title: 'Escuela de Arqueros, Reflejos & Juego con los Pies', shortTitle: 'Arqueros PRO', description: 'Microciclos específicos de arco, caídas, salidas en centros, pelotas aéreas y primer pase con pies.', keywords: ['arqueros', 'porteros', 'reflejos', 'saque', 'entrenamiento', 'arco'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },
  { id: 'esp_puestos_clinicas_tecnicas', areaId: 'area_arqueros_especialistas', title: 'Clínicas por Puesto (Pívots, Lanzadores, Bases & Backs)', shortTitle: 'Clínicas Puesto', description: 'Tecnificación sectorial por puesto específico, perfiles corporales, gestos técnicos y cupos por grupo.', keywords: ['puestos', 'clinicas', 'tecnificacion', 'delanteros', 'defensores', 'bases'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },

  // 36) Running, Ciclismo, Trail y Triatlón
  { id: 'end_running_ritmos_series', areaId: 'area_running_ciclismo_triatlon', title: 'Grupos de Running, Series en Pista & Zonas Pace', shortTitle: 'Running & Pace', description: 'Grupos por ritmo min/km, planillas de pasadas en pista, preparación de 10k/21k/42k y salidas de trail.', keywords: ['running', 'maraton', 'trail', 'pace', 'pista', 'series', 'fondistas'], allowedRoles: ALL_ROLES },
  { id: 'end_ciclismo_peloton_mecanica', areaId: 'area_running_ciclismo_triatlon', title: 'Pelotón Ruta/MTB, Transiciones & Taller Mecánico', shortTitle: 'Ciclismo & Triatlón', description: 'Salidas grupales de ruta y MTB por potencia FTP, práctica de transiciones T1/T2 y service de bicicletas.', keywords: ['ciclismo', 'mtb', 'ruta', 'triatlon', 'bicicletas', 'ftp', 'taller'], allowedRoles: ALL_ROLES },

  // 37) Náutica, Remo, Canotaje y Deportes de Agua
  { id: 'nau_flota_botes_guarderia', areaId: 'area_nautica_remo_vela', title: 'Guardería de Botes, Kayaks, Tablas & Mantenimiento', shortTitle: 'Guardería Náutica', description: 'Ubicación de embarcaciones en rack, estado de cascos/remos, chalecos obligatorios y cuotas de amarra ARS$.', keywords: ['nautica', 'remo', 'kayak', 'botes', 'guarderia', 'tablas', 'sup'], allowedRoles: ALL_ROLES },
  { id: 'nau_mareas_viento_regatas', areaId: 'area_nautica_remo_vela', title: 'Partes de Viento, Mareas, Salidas a Río & Regatas', shortTitle: 'Río & Regatas', description: 'Registro obligatorio de salida y regreso al agua, alertas de viento/corriente y regatas internas.', keywords: ['viento', 'mareas', 'regatas', 'rio', 'vela', 'seguridad nautica'], allowedRoles: STAFF_ROLES },

  // 38) Golf, Hípica, Tiro con Arco y Precisión
  { id: 'prec_golf_tees_handicap', areaId: 'area_golf_hipica_precision', title: 'Tee Times de Golf, Canchas & Hándicap Oficial', shortTitle: 'Golf & Tee Times', description: 'Reserva de salidas cada 10 minutos, carritos/caddies, tarjetas score y actualización de hándicap.', keywords: ['golf', 'tee time', 'handicap', 'caddies', 'green', 'score'], allowedRoles: ALL_ROLES },
  { id: 'prec_hipica_arco_lineas', areaId: 'area_golf_hipica_precision', title: 'Establos, Pistas Hípicas & Líneas de Arquería', shortTitle: 'Hípica & Arco', description: 'Turnos de pista hípica y cuidado de equinos, asignación de líneas de tiro con arco a 18/30/70m y seguridad.', keywords: ['hipica', 'equitacion', 'arqueria', 'tiro con arco', 'caballos', 'precision'], allowedRoles: ALL_ROLES },

  // 39) Colegio de Árbitros, Mesas de Control y Planillas
  { id: 'arb_designaciones_aranceles', areaId: 'area_arbitraje_mesas_reglamentos', title: 'Designaciones Semanales, Viáticos & Liquidación ARS$', shortTitle: 'Designaciones ARS$', description: 'Publicación de ternas arbitrales por fecha, confirmación de disponibilidad y liquidación de honorarios ARS$.', keywords: ['arbitros', 'ternas', 'designaciones', 'viaticos', 'honorarios', 'colegio'], allowedRoles: STAFF_ROLES },
  { id: 'arb_mesas_planillas_var', areaId: 'area_arbitraje_mesas_reglamentos', title: 'Mesas de Control, Reloj 24s, Actas & Revisión Video', shortTitle: 'Mesas & Control', description: 'Guardias de planilleros, relojeros de 24 segundos, actas firmadas post-partido y clips de jugadas dudosas.', keywords: ['mesa de control', 'planilleros', 'reloj 24', 'actas', 'var', 'oficiales'], allowedRoles: STAFF_ROLES },

  // 40) TV del Club, Broadcast, Fotografía y Archivo
  { id: 'med_streaming_camaras_tacticas', areaId: 'area_audiovisual_broadcast_club', title: 'Producción de Streaming, Cámaras en Campo & Relato', shortTitle: 'Streaming & TV', description: 'Escaleta de transmisión en vivo, asignación de cámaras tácticas/drones, relatores y gráficos de partido.', keywords: ['streaming', 'broadcast', 'tv', 'camaras', 'relato', 'transmision'], allowedRoles: STAFF_ROLES },
  { id: 'med_fotografia_archivo_derechos', areaId: 'area_audiovisual_broadcast_club', title: 'Banco Fotográfico Matchday, Derechos & Placas', shortTitle: 'Archivo & Fotos', description: 'Cobertura fotográfica por división, verificación de cesión de imagen en menores y entrega a prensa/socios.', keywords: ['fotografia', 'fotos', 'archivo', 'imagen', 'derechos', 'matchday'], allowedRoles: ALL_ROLES },

  // 41) Salud Preventiva, Odontología y Podología Deportiva
  { id: 'prev_podologia_plantillas_pisada', areaId: 'area_odontologia_podologia_preventiva', title: 'Estudio de Pisada, Podología & Plantillas Personalizadas', shortTitle: 'Pisada & Podología', description: 'Baropodometría, control de apoyo plantar, entrega de plantillas deportivas y seguimiento de calzado.', keywords: ['podologia', 'pisada', 'plantillas', 'baropodometria', 'calzado', 'preventivo'], allowedRoles: [...LEADERSHIP_ROLES, ...HEALTH_ROLES, 'Atleta/Deportista'] },
  { id: 'prev_odontologia_cardio_screening', areaId: 'area_odontologia_podologia_preventiva', title: 'Protectores Bucales, Cardiología & Screening Pre-Temp', shortTitle: 'Cardio & Bucal', description: 'Jornadas de ergometrías, ecocardiogramas, moldes de protectores bucales a medida y aptos masivos.', keywords: ['odontologia', 'protector bucal', 'cardiologia', 'ergometria', 'screening', 'apto'], allowedRoles: [...LEADERSHIP_ROLES, ...HEALTH_ROLES, 'Atleta/Deportista'] },

  // 42) Fundación del Club, Padrinos y Acción Social
  { id: 'soc_padrinos_becas_solidarias', areaId: 'area_becas_patronato_social', title: 'Programa de Padrinos, Becas de Cuota & Donaciones ARS$', shortTitle: 'Padrinos & Becas', description: 'Vinculación de socios padrinos con jóvenes becados, aportes mensuales en ARS$ y rendición transparente.', keywords: ['padrinos', 'becas', 'fundacion', 'donaciones', 'solidario', 'patronato'], allowedRoles: ALL_ROLES },
  { id: 'soc_ropero_solidario_barrio', areaId: 'area_becas_patronato_social', title: 'Ropero Deportivo Solidario, Merendero & Jornadas Barrio', shortTitle: 'Acción Barrial', description: 'Colecta y entrega de botines/indumentaria sin uso, apoyo escolar y jornadas deportivas comunitarias.', keywords: ['ropero', 'solidario', 'merendero', 'barrio', 'comunitario', 'voluntariado'], allowedRoles: ALL_ROLES },

  // 43) Alquiler de Predio, Concesiones y Eventos Masivos
  { id: 'evt_alquiler_salones_quinchos', areaId: 'area_eventos_concesiones_ferias', title: 'Quinchos, Salones, Cumpleaños Deportivos & Señas ARS$', shortTitle: 'Quinchos & Salones', description: 'Reserva de salones, parrillas y cumpleaños infantiles con profesor animador, señas y saldos en ARS$.', keywords: ['quinchos', 'salones', 'cumpleanos', 'alquiler', 'parrillas', 'eventos'], allowedRoles: ALL_ROLES },
  { id: 'evt_concesiones_sponsors_stands', areaId: 'area_eventos_concesiones_ferias', title: 'Concesiones Gastronómicas, Foodtrucks & Stands Torneo', shortTitle: 'Stands & Concesión', description: 'Gestión de puestos en torneos, cánones de foodtrucks en ARS$, habilitación eléctrica y limpieza de predio.', keywords: ['concesiones', 'foodtrucks', 'stands', 'ferias', 'torneos', 'canon'], allowedRoles: STAFF_ROLES },

  // 44) Historia, Museo, Socios Vitalicios y Subcomisiones
  { id: 'pat_vitalicios_subcomisiones_penas', areaId: 'area_patrimonio_museo_socios_vitalicios', title: 'Padrón de Socios Vitalicios, Peñas & Subcomisiones', shortTitle: 'Vitalicios & Peñas', description: 'Reconocimiento a socios vitalicios, agenda de subcomisiones por disciplina y red de peñas oficiales.', keywords: ['vitalicios', 'penas', 'subcomisiones', 'historia', 'socios', 'aniversario'], allowedRoles: ALL_ROLES },
  { id: 'pat_museo_trofeos_archivo', areaId: 'area_patrimonio_museo_socios_vitalicios', title: 'Museo Histórico, Vitrina de Trofeos & Visitas Guiadas', shortTitle: 'Museo & Trofeos', description: 'Catálogo patrimonial de copas, camisetas históricas y agenda de recorridos guiados para escuelas.', keywords: ['museo', 'trofeos', 'copas', 'camisetas', 'patrimonio', 'visitas'], allowedRoles: ALL_ROLES },

  // 45) Automovilismo, Karting y Deportes de Motor
  { id: 'mot_boxes_telemetria_vueltas', areaId: 'area_deportes_motor_karting', title: 'Boxes, Cronometraje de Vueltas & Telemetría Karting', shortTitle: 'Boxes & Tiempos', description: 'Asignación de boxes, tandas cronometradas por transponder, mejores vueltas y desgaste de neumáticos.', keywords: ['karting', 'motor', 'boxes', 'telemetria', 'vueltas', 'cronometraje'], allowedRoles: COMPETITIVE_ROLES },
  { id: 'mot_seguridad_cascos_licencias', areaId: 'area_deportes_motor_karting', title: 'Licencias Médicas, Verificación Técnica & Seguridad Pista', shortTitle: 'Verificación & Pista', description: 'Control de cascos homologados, buzos ignífugos, revisión técnica previa y planilla de comisarios.', keywords: ['cascos', 'verificacion', 'licencia', 'karting', 'comisarios', 'seguridad'], allowedRoles: STAFF_ROLES },

  // 46) Escalada Deportiva, Boulder y Montañismo
  { id: 'esc_muros_rutas_boulder', areaId: 'area_escalada_montana_boulder', title: 'Sectores de Muro, Rutas por Grado & Rotación Presas', shortTitle: 'Muros & Boulder', description: 'Catálogo de vías y bloques (V0–V12 / 5a–8c), fechas de equipamiento, presas y proyectos por escalador.', keywords: ['escalada', 'boulder', 'muro', 'presas', 'rutas', 'grado'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'esc_arnes_cuerdas_salidas', areaId: 'area_escalada_montana_boulder', title: 'Revisión de Arneses/Cuerdas, Aseguradores & Roca', shortTitle: 'Arneses & Roca', description: 'Trazabilidad de caídas de cuerdas dinámicas, test de aseguradores y hojas de ruta de salidas a montaña.', keywords: ['arnes', 'cuerdas', 'asegurador', 'montana', 'roca', 'seguridad'], allowedRoles: STAFF_ROLES },

  // 47) Patinaje Artístico, Carrera y Hockey sobre Ruedas
  { id: 'patin_pista_coreografias_ruedas', areaId: 'area_patinaje_hockey_ruedas', title: 'Pista de Patín, Coreografías, Ruedas & Rulemanes', shortTitle: 'Pista & Ruedas', description: 'Turnos de pista por nivel, pistas musicales de coreografías y mantenimiento de dureza de ruedas/rulemanes.', keywords: ['patin', 'patinaje', 'ruedas', 'rulemanes', 'coreografia', 'hockey patines'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'patin_torneos_vestuario_jueces', areaId: 'area_patinaje_hockey_ruedas', title: 'Mallas Oficiales, Mesas de Examen & Puntuación Artística', shortTitle: 'Examen & Artístico', description: 'Control de mallas de competencia, simulacros de figuras obligatorias y puntajes técnicos/artísticos.', keywords: ['mallas', 'examen', 'jueces', 'patin artistico', 'puntaje'], allowedRoles: STAFF_ROLES },

  // 48) Gimnasia Artística, Rítmica y Acrobacia
  { id: 'gim_aparatos_progresiones', areaId: 'area_gimnasia_acrobatica_trampolin', title: 'Aparatos Olímpicos, Foso de Espuma & Progresiones', shortTitle: 'Aparatos & Foso', description: 'Rotación por viga, paralelas, suelo y salto; progresiones seguras en foso/colchonetas y cupos por turno.', keywords: ['gimnasia', 'aparatos', 'viga', 'suelo', 'foso', 'acrobacia', 'trampolin'], allowedRoles: [...STAFF_ROLES, 'Atleta/Deportista', 'Alumno'] },
  { id: 'gim_series_codigos_puntaje', areaId: 'area_gimnasia_acrobatica_trampolin', title: 'Armado de Series, Códigos de Puntaje & Música', shortTitle: 'Series & Puntajes', description: 'Nota de partida D + ejecución E, deducciones técnicas, edición de pistas musicales y control de aparatos.', keywords: ['series', 'codigo puntaje', 'gimnasia ritmica', 'musica', 'jueces'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },

  // 49) Halterofilia, Powerlifting y Cross-Training
  { id: 'hal_tarimas_calculo_rm', areaId: 'area_crossfit_halterofilia_strongman', title: 'Tarimas Olímpicas, Topes de Barra & Progresión 1RM', shortTitle: 'Tarimas & 1RM', description: 'Reserva de tarimas, tablas automáticas de porcentajes (65%–100% 1RM) en Snatch, Clean & Jerk y Sentadilla.', keywords: ['halterofilia', 'powerlifting', 'tarima', '1rm', 'snatch', 'squat'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES, 'Atleta/Deportista', 'Cliente'] },
  { id: 'hal_competencias_jueces_prs', areaId: 'area_crossfit_halterofilia_strongman', title: 'Torneos Internos, Jueces de Validez & Tablero PR', shortTitle: 'Jueces & PRs', description: 'Intentos 1/2/3 en tarima, luces blancas/rojas de validez técnica, marcas históricas y benchmarks WOD.', keywords: ['prs', 'benchmarks', 'powerlifting', 'jueces', 'competencia', 'wod'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES, 'Atleta/Deportista', 'Cliente'] },

  // 50) Esgrima, Tiro Deportivo y Pentatlón
  { id: 'esg_pedanas_armas_armeria', areaId: 'area_esgrima_tiro_olimpico', title: 'Pedanas Electrificadas, Armería & Test de Armas', shortTitle: 'Armería & Pedanas', description: 'Control de peso/muelle de florete, espada y sable, préstamos de caretas/chaquetillas y líneas de tiro.', keywords: ['esgrima', 'pedana', 'florete', 'espada', 'sable', 'armeria', 'tiro'], allowedRoles: STAFF_ROLES },
  { id: 'esg_poules_asaltos_eliminacion', areaId: 'area_esgrima_tiro_olimpico', title: 'Poules Clasificatorias, Asaltos a 15 Tocados & Cuadros', shortTitle: 'Poules & Asaltos', description: 'Planillas de poules a 5 tocados, índice V/M y cuadros de eliminación directa a 15 tocados.', keywords: ['poules', 'tocados', 'asaltos', 'esgrima', 'eliminacion', 'cuadros'], allowedRoles: COMPETITIVE_ROLES },

  // 51) Vóleibol Indoor, Beach Vóley y Arena
  { id: 'vol_rotaciones_recepcion_set', areaId: 'area_voleibol_beach_voley', title: 'Rotaciones K1/K2, Estadística de Recepción & Bloqueo', shortTitle: 'Rotaciones & Stats', description: 'Seguimiento de las 6 rotaciones, eficiencia de saque/recepción (++, +, !, -) y tanteador por set.', keywords: ['voley', 'voleibol', 'rotaciones', 'recepcion', 'bloqueo', 'set'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },
  { id: 'vol_arena_canchas_circuitos', areaId: 'area_voleibol_beach_voley', title: 'Canchas de Arena, Duplas Beach & Circuitos de Verano', shortTitle: 'Beach Vóley', description: 'Reserva de canchas de arena, inscripción de duplas, rastrillado/riego de arena y fechas de verano.', keywords: ['beach voley', 'arena', 'duplas', 'verano', 'canchas'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 52) Rugby, Scrum Seguro y Gestión de Tercer Tiempo
  { id: 'rug_scrum_tackle_concussion', areaId: 'area_rugby_scrum_contacto', title: 'Acreditación Primeras Líneas, Scrum Seguro & HIA', shortTitle: 'Scrum & HIA', description: 'Pasaporte de primera línea habilitada, talleres de técnica segura de tackle y protocolo de conmoción HIA.', keywords: ['rugby', 'scrum', 'primera linea', 'tackle', 'hia', 'conmocion'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES] },
  { id: 'rug_giras_tercer_tiempo_camadas', areaId: 'area_rugby_scrum_contacto', title: 'Camadas Juveniles, Tercer Tiempo & Alojamiento Clubes', shortTitle: 'Tercer Tiempo', description: 'Organización de menús y turnos de tercer tiempo por división y recepción de camadas visitantes.', keywords: ['tercer tiempo', 'camadas', 'rugby', 'juveniles', 'alojamiento'], allowedRoles: CLUB_FAMILY_ROLES },

  // 53) Hockey sobre Césped, Sintético y Riego de Cancha
  { id: 'hoc_riego_cancha_corners', areaId: 'area_hockey_cesped_sintetico', title: 'Turnos de Riego de Sintético, Córner Corto & Jugadas', shortTitle: 'Riego & Córner', description: 'Programación de cañones de riego previo al partido, jugadas de córner corto y eficacia de arrastradores.', keywords: ['hockey', 'sintetico', 'riego', 'corner corto', 'arrastrador'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },
  { id: 'hoc_arqueros_bolso_divisiones', areaId: 'area_hockey_cesped_sintetico', title: 'Equipamiento de Arqueras, Escuelita & Tiras A/B/C', shortTitle: 'Arqueras & Tiras', description: 'Préstamo y talle de kickers, legguards y cascos de arquera junto al orden de tiras competitivas.', keywords: ['arqueras', 'kickers', 'tiras', 'hockey cesped', 'bolso'], allowedRoles: STAFF_ROLES },

  // 54) Básquetbol, Shooting Lab y Ligas 3x3
  { id: 'bas_mapa_tiro_posesiones', areaId: 'area_basquet_formacion_shooting', title: 'Mapa de Lanzamientos, eFG% & Estadística por Cuarto', shortTitle: 'Shooting Lab', description: 'Registro de zonas de tiro (pintura, media distancia, triples), rebotes, pérdidas y rating ofensivo.', keywords: ['basquet', 'shooting', 'tiro', 'triples', 'estadistica', 'cuartos'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, 'Atleta/Deportista'] },
  { id: 'bas_torneos_3x3_playgrounds', areaId: 'area_basquet_formacion_shooting', title: 'Torneos 3x3 FIBA, Canchas Exteriores & Planilla Rápida', shortTitle: 'Ligas 3x3', description: 'Equipos de 3+1 jugadores, reloj de 12s, partidos a 21 puntos y tabla rápida de jornadas callejeras.', keywords: ['3x3', 'fiba', 'basquet', 'playground', 'torneo'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 55) Boxeo Olímpico, Amateur y Gestión de Ring
  { id: 'box_bolsas_sparring_libreta', areaId: 'area_boxeo_olimpico_ring', title: 'Rondas de Sparring, Libreta Sanitaria & Pesaje Semanal', shortTitle: 'Ring & Libreta', description: 'Control de libreta habilitante, pesaje semanal de categoría, rounds cronometrados y protección bucal.', keywords: ['boxeo', 'sparring', 'libreta', 'pesaje', 'ring', 'rounds'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES, 'Atleta/Deportista'] },
  { id: 'box_veladas_ring_vendajes', areaId: 'area_boxeo_olimpico_ring', title: 'Carteleras de Veladas, Ring Oficial, Jueces & Vendajes', shortTitle: 'Veladas & Ring', description: 'Armado de combates emparejados por peso y récord, fiscalización de vendajes y tarjetas de jueces.', keywords: ['veladas', 'boxeo', 'cartelera', 'vendajes', 'jueces'], allowedRoles: STAFF_ROLES },

  // 56) Tenis de Mesa, Bádminton y Pickleball
  { id: 'tme_mesas_ligas_handicap', areaId: 'area_tenis_mesa_badminton_pickleball', title: 'Reserva de Mesas/Redes, Ligas por Niveles & Ranking Elo', shortTitle: 'Mesas & Ranking', description: 'Grilla de mesas de ping-pong y canchas de bádminton/pickleball con tabla de ranking Elo actualizado.', keywords: ['tenis de mesa', 'ping pong', 'badminton', 'pickleball', 'elo', 'mesas'], allowedRoles: GYM_STUDIO_ROLES },
  { id: 'tme_paletas_plumas_clinicas', areaId: 'area_tenis_mesa_badminton_pickleball', title: 'Control de Pelotitas/Plumas, Clínicas Senior & Pickleball', shortTitle: 'Insumos & Clínicas', description: 'Inventario de gomas, paletas, plumas y redes portátiles con turnos sociales de pickleball.', keywords: ['paletas', 'plumas', 'pickleball', 'clinicas', 'senior'], allowedRoles: GYM_STUDIO_ROLES },

  // 57) Coaching Deportivo, Tutoría Académica y Liderazgo
  { id: 'coa_capitania_valores_plantel', areaId: 'area_psicopedagogia_coaching_mental', title: 'Capitanías, Liderazgo de Vestuario & Código de Grupo', shortTitle: 'Capitanías', description: 'Rúbrica de liderazgo positivo, acuerdos de vestuario de principio de año y votaciones de capitanes.', keywords: ['capitania', 'liderazgo', 'coaching', 'valores', 'vestuario'], allowedRoles: [...LEADERSHIP_ROLES, ...COACH_ROLES, ...HEALTH_ROLES, 'Atleta/Deportista'] },
  { id: 'coa_tutoria_escolar_becas', areaId: 'area_psicopedagogia_coaching_mental', title: 'Boletines Escolares, Mesa de Exámenes & Estudio Guiado', shortTitle: 'Tutoría Escolar', description: 'Seguimiento de rendimiento escolar en juveniles, permisos por exámenes y espacios de estudio en el club.', keywords: ['tutoria', 'escolar', 'examenes', 'estudio', 'juveniles', 'becas'], allowedRoles: ACADEMIC_ROLES },

  // 58) Comisión de Padres, Delegados y Peñas Barriales
  { id: 'del_delegados_categoria_actas', areaId: 'area_relaciones_familia_comisiones', title: 'Red de Delegados por Categoría, Guardias & Minutas', shortTitle: 'Delegados Cat.', description: 'Directorio de padres delegados por división, turnos rotativos de buffet y minutas de coordinación.', keywords: ['delegados', 'padres', 'comision', 'guardias', 'minutas'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'del_fondos_viaje_rifas_ars', areaId: 'area_relaciones_familia_comisiones', title: 'Fondos Comunes por Camada ARS$, Bonos & Rifas', shortTitle: 'Fondos Camada ARS$', description: 'Recaudación transparente de rifas y bonos contribución en ARS$ destinados a giras o indumentaria.', keywords: ['rifas', 'bonos', 'fondos', 'camada', 'viajes', 'ars'], allowedRoles: CLUB_FAMILY_ROLES },

  // 59) Agronomía Deportiva, Campos de Juego y Riego
  { id: 'agr_cesped_corte_fertilizacion', areaId: 'area_turf_cesped_agronomia', title: 'Bitácora de Corte, Aireación, Resiembra & Fertilización', shortTitle: 'Campos & Césped', description: 'Registro agronómico por cancha: altura de corte en mm, resiembra estacional, topdressing y descanso.', keywords: ['agronomia', 'cesped', 'corte', 'resiembra', 'fertilizacion', 'canchas'], allowedRoles: STAFF_ROLES },
  { id: 'agr_riego_maquinaria_aspersores', areaId: 'area_turf_cesped_agronomia', title: 'Circuitos de Riego Automático, Tractores & Combustible', shortTitle: 'Riego & Maquinaria', description: 'Control de sectores de aspersores, horas de tractor cortacésped, afilado de cuchillas y combustible.', keywords: ['riego', 'aspersores', 'tractor', 'maquinaria', 'combustible'], allowedRoles: STAFF_ROLES },

  // 60) Utilería Textil, Sublimación y Customización
  { id: 'tex_pedidos_camisetas_numeros', areaId: 'area_kiosco_indumentaria_merch_pro', title: 'Pedidos de Conjuntos por Talle/Número, Escudos & Logos', shortTitle: 'Pedidos Textil', description: 'Planilla exacta de talles, dorsales y apellidos para sublimación con validación de sponsors por categoría.', keywords: ['camisetas', 'sublimacion', 'talles', 'dorsales', 'textil', 'indumentaria'], allowedRoles: STAFF_ROLES },
  { id: 'tex_lavadero_stock_utileria', areaId: 'area_kiosco_indumentaria_merch_pro', title: 'Circuitos de Lavadero Post-Partido, Bolsos & Reposición', shortTitle: 'Lavadero & Bolsos', description: 'Trazabilidad de juegos de camisetas enviados a lavadero, prendas dañadas y reposición de números.', keywords: ['lavadero', 'utileria', 'bolsos', 'camisetas', 'reposicion'], allowedRoles: STAFF_ROLES },

  // 61) Egresados, Bolsa de Trabajo y Desarrollo Dual
  { id: 'dua_egresados_orientacion_empleo', areaId: 'area_empleabilidad_pasantias_egresados', title: 'Red de Ex-Deportistas, Bolsa Laboral & Mentorías', shortTitle: 'Red Egresados', description: 'Comunidad de egresados del club, ofertas laborales de empresas socias/sponsors y mentorías profesionales.', keywords: ['egresados', 'bolsa trabajo', 'empleo', 'mentorias', 'carrera dual'], allowedRoles: ALL_ROLES },
  { id: 'dua_pasantias_capacitacion_oficios', areaId: 'area_empleabilidad_pasantias_egresados', title: 'Pasantías en Club/Empresas & Transición Post-Retiro', shortTitle: 'Pasantías & Oficios', description: 'Convenios de prácticas laborales, becas de capacitación técnica y acompañamiento al retiro deportivo.', keywords: ['pasantias', 'capacitacion', 'retiro', 'oficios', 'dual'], allowedRoles: ALL_ROLES },

  // 62) Licitaciones, Obras Menores y Compras Corporativas
  { id: 'lic_compulsa_presupuestos_ars', areaId: 'area_compras_licitaciones_patrimonio', title: 'Compulsa de 3 Presupuestos ARS$ & Cuadro Comparativo', shortTitle: 'Compulsas ARS$', description: 'Comparación transparente de cotizaciones de proveedores, plazos de entrega y acta de adjudicación.', keywords: ['licitaciones', 'presupuestos', 'compulsa', 'compras', 'proveedores', 'ars'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'lic_bienes_uso_amortizacion', areaId: 'area_compras_licitaciones_patrimonio', title: 'Registro de Bienes de Uso, Series, Garantías & Seguros', shortTitle: 'Bienes de Uso', description: 'Alta patrimonial de equipamiento mayor (calderas, tableros, iluminación) con garantía y responsable.', keywords: ['bienes de uso', 'patrimonio', 'garantias', 'series', 'equipamiento'], allowedRoles: LEADERSHIP_ROLES },

  // 63) Ceremonial, Protocolo Oficial y Visitas Institucionales
  { id: 'cer_actos_aniversarios_banderas', areaId: 'area_protocolo_ceremonial_diplomacia', title: 'Cronograma de Actos, Aniversarios, Placas & Banderas', shortTitle: 'Actos & Aniversarios', description: 'Guión protocolar de actos institucionales, abanderados, entrega de distinciones y sonido oficial.', keywords: ['ceremonial', 'actos', 'aniversarios', 'banderas', 'placas', 'protocolo'], allowedRoles: STAFF_ROLES },
  { id: 'cer_recepcion_delegaciones_vip', areaId: 'area_protocolo_ceremonial_diplomacia', title: 'Protocolo de Delegaciones Visitantes, Palco & Obsequios', shortTitle: 'Recepción & Palco', description: 'Bienvenida formal a dirigentes y embajadas deportivas, acreditación de palco y stock de presentes.', keywords: ['delegaciones', 'palco', 'visitas', 'obsequios', 'protocolo'], allowedRoles: STAFF_ROLES },

  // 64) Calidad Institucional, Auditoría ISO y Mejora Continua
  { id: 'cal_auditorias_internas_no_conf', areaId: 'area_datos_abiertos_calidad_iso', title: 'Checklists de Calidad, No Conformidades & Planes Mejora', shortTitle: 'Auditoría & ISO', description: 'Inspecciones internas por área, hallazgos de mejora, causa raíz y fechas de verificación.', keywords: ['calidad', 'iso', 'auditoria', 'no conformidades', 'mejora'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'cal_encuestas_nps_tableros', areaId: 'area_datos_abiertos_calidad_iso', title: 'Índice NPS por Área, Tiempos SLA & Tablero Directivo', shortTitle: 'NPS & SLA', description: 'Medición periódica de satisfacción de socios/familias y cumplimiento de tiempos de respuesta por sector.', keywords: ['nps', 'sla', 'satisfaccion', 'calidad', 'tablero', 'indicadores'], allowedRoles: LEADERSHIP_ROLES },

  // 65) Mi Progreso, Marcas PR y Bitácora Personal
  { id: 'mem_diario_entrenamiento_cargas', areaId: 'area_mi_progreso_fuerza_marca', title: 'Diario Personal de Entrenamiento, Pesos & Series', shortTitle: 'Mi Diario Fitness', description: 'Anota tus ejercicios del día, series, repeticiones, peso levantado y sensaciones para ver tu evolución.', keywords: ['diario', 'entrenamiento', 'pesos', 'series', 'progreso', 'cliente', 'deportista'], allowedRoles: ALL_ROLES },
  { id: 'mem_calculadora_rm_ritmos_zonas', areaId: 'area_mi_progreso_fuerza_marca', title: 'Calculadoras Personales (1RM, Ritmos Pace & Zonas FC)', shortTitle: 'Calc. 1RM & Zonas', description: 'Herramienta interactiva para estimar tu 1RM máximo, ritmos por km en running y tus 5 zonas cardíacas.', keywords: ['1rm', 'calculadora', 'pace', 'ritmo', 'frecuencia cardiaca', 'zonas'], allowedRoles: ALL_ROLES },

  // 66) Mis Cuotas, Pases QR y Renovación Online
  { id: 'mem_mis_cuotas_comprobantes_ars', areaId: 'area_mi_membresia_cuotas_pases', title: 'Mis Cuotas ARS$, Vencimientos & Comprobantes', shortTitle: 'Mis Cuotas ARS$', description: 'Consulta tus próximas cuotas en ARS$, sube comprobantes de transferencia y descarga tus recibos.', keywords: ['cuotas', 'pagos', 'comprobantes', 'recibos', 'ars', 'membresia'], allowedRoles: ALL_ROLES },
  { id: 'mem_pases_invitados_congelamiento', areaId: 'area_mi_membresia_cuotas_pases', title: 'Pases de Invitado, Pausas por Viaje & Cambio de Plan', shortTitle: 'Pases & Pausas', description: 'Genera pases de cortesía para entrenar con amigos y solicita pausa temporal de tu abono por viaje o lesión.', keywords: ['invitado', 'pases', 'congelar', 'pausa', 'plan', 'amigo'], allowedRoles: ALL_ROLES },

  // 67) Mi Agenda, Turnos y Lista de Espera
  { id: 'mem_mis_clases_canchas_checkin', areaId: 'area_mis_reservas_agenda_personal', title: 'Mis Clases Reservadas, Cancelación & Check-in QR', shortTitle: 'Mis Reservas', description: 'Ve tus turnos confirmados de la semana, libera tu lugar si no podés ir y marca asistencia rápida con QR.', keywords: ['clases', 'turnos', 'reservas', 'cancelar', 'checkin', 'qr'], allowedRoles: ALL_ROLES },
  { id: 'mem_companeros_partido_sparring', areaId: 'area_mis_reservas_agenda_personal', title: 'Buscador de Rivales, Parejas de Juego & Sparring', shortTitle: 'Buscar Pareja/Rival', description: 'Arma partidos de pádel, tenis, running o sparring buscando socios de tu mismo nivel y horario.', keywords: ['pareja', 'rival', 'partido', 'sparring', 'amigos', 'nivel'], allowedRoles: ALL_ROLES },

  // 68) Portal del Estudiante, Apuntes y Certificados
  { id: 'est_horario_cursada_apuntes_aula', areaId: 'area_estudiante_estudio_examenes', title: 'Mi Cursada, Apuntes, Trabajos Prácticos & Entregas', shortTitle: 'Mi Cursada & TPs', description: 'Organizador para alumnos y estudiantes: materias, fechas de entrega de TPs, bibliografía y notas parciales.', keywords: ['estudiante', 'alumno', 'cursada', 'apuntes', 'trabajos practicos', 'examenes'], allowedRoles: ALL_ROLES },
  { id: 'est_certificados_alumno_constancias', areaId: 'area_estudiante_estudio_examenes', title: 'Constancias de Alumno Regular, Analíticos & Licencias', shortTitle: 'Mis Certificados', description: 'Solicita y descarga constancias de alumno regular, certificados para el colegio y diplomas de cursos.', keywords: ['constancia', 'alumno regular', 'certificado', 'diploma', 'estudiante'], allowedRoles: ALL_ROLES },

  // 69) Mi Salud, Chequeo Diario y Apto Médico
  { id: 'mem_check_bienestar_sueno_energia', areaId: 'area_mi_salud_descanso_chequeos', title: 'Chequeo Matinal de Energía, Sueño & Dolor Muscular', shortTitle: 'Mi Chequeo Diario', description: 'Autoevaluación en 30 segundos sobre horas de sueño, energía y agujetas antes de entrenar hoy.', keywords: ['sueno', 'energia', 'wellness', 'descanso', 'dolor', 'chequeo'], allowedRoles: ALL_ROLES },
  { id: 'mem_mi_apto_medico_vacunas_qr', areaId: 'area_mi_salud_descanso_chequeos', title: 'Mi Apto Médico Vigente, Alergias & Tarjeta SOS', shortTitle: 'Mi Apto & SOS', description: 'Controla cuándo vence tu certificado médico, registra grupo sanguíneo, alergias y contacto de emergencia.', keywords: ['apto medico', 'certificado', 'alergias', 'sos', 'grupo sanguineo'], allowedRoles: ALL_ROLES },

  // 70) Mi Hidratación, Comidas y Viandas del Día
  { id: 'mem_tracker_agua_comidas_diario', areaId: 'area_mi_nutricion_agua_viandas', title: 'Registro Diario de Agua (ml), Comidas & Suplementos', shortTitle: 'Agua & Comidas', description: 'Suma vasos/botellas de agua con un toque (+250/+500 ml), ordena tus colaciones y controla suplementos.', keywords: ['agua', 'hidratacion', 'comidas', 'suplementos', 'ml', 'nutricion'], allowedRoles: ALL_ROLES },
  { id: 'mem_reserva_viandas_menu_personal', areaId: 'area_mi_nutricion_agua_viandas', title: 'Reserva de Viandas Saludables & Menú Sin Alérgenos', shortTitle: 'Mis Viandas', description: 'Encarga tu vianda post-entreno en el buffet/comedor filtrando opciones sin TACC, vegetarianas o sin lactosa.', keywords: ['viandas', 'menu', 'alergias', 'tacc', 'buffet', 'comida'], allowedRoles: ALL_ROLES },

  // 71) Rutinas en Casa, Viaje y Temporizador WOD
  { id: 'mem_rutinas_sin_equipo_viaje', areaId: 'area_mi_rutina_casa_viaje', title: 'Planes Express Sin Equipo (15–30 min) Casa o Viaje', shortTitle: 'Rutinas en Casa', description: 'Rutinas cortas de movilidad, core, HIIT y fuerza con peso corporal para días que no podés ir a la sede.', keywords: ['casa', 'viaje', 'sin equipo', 'express', 'movilidad', 'hiit'], allowedRoles: ALL_ROLES },
  { id: 'mem_temporizador_tabata_emom_amrap', areaId: 'area_mi_rutina_casa_viaje', title: 'Cronómetro Personal Tabata, EMOM, AMRAP & Descansos', shortTitle: 'Timer Tabata/EMOM', description: 'Temporizador interactivo en vivo con rondas de trabajo/descanso, alertas visuales y presets de entrenamiento.', keywords: ['tabata', 'emom', 'amrap', 'cronometro', 'timer', 'descanso'], allowedRoles: ALL_ROLES },

  // 72) Retos Personales, Grupos y Rankings Amistosos
  { id: 'mem_desafios_mensuales_insignias', areaId: 'area_comunidad_desafios_amigos', title: 'Retos de Asistencia, Pasos/Km & Insignias de Logro', shortTitle: 'Mis Retos & Logros', description: 'Súmate a desafíos mensuales (12 clases al mes, 50 km running, racha semanal) y colecciona insignias.', keywords: ['retos', 'desafios', 'insignias', 'logros', 'racha', 'km'], allowedRoles: ALL_ROLES },
  { id: 'mem_grupos_entrenamiento_social', areaId: 'area_comunidad_desafios_amigos', title: 'Grupos de Running/Sala, Salidas y Quedadas de Socios', shortTitle: 'Grupos & Salidas', description: 'Únete a salidas recreativas de fin de semana, grupos por ritmo y entrenamientos abiertos entre socios.', keywords: ['grupos', 'salidas', 'amigos', 'running', 'comunidad', 'socios'], allowedRoles: ALL_ROLES },

  // 73) Club de Beneficios, Descuentos y Canjes
  { id: 'mem_cupones_comercios_adheridos', areaId: 'area_beneficios_descuentos_comercios', title: 'Cupones QR en Indumentaria, Nutrición & Comercios', shortTitle: 'Cupones QR', description: 'Descuentos exclusivos para socios y alumnos en casas de deportes, kinesiología, cafeterías y librerías.', keywords: ['cupones', 'descuentos', 'beneficios', 'comercios', 'qr', 'socios'], allowedRoles: ALL_ROLES },
  { id: 'mem_canje_puntos_pases_premio', areaId: 'area_beneficios_descuentos_comercios', title: 'Canje de Puntos por Clases Gratis, Toalla o Merch', shortTitle: 'Canje Premios', description: 'Usa tus puntos por asistencia y puntualidad para canjear pases libres, botellas térmicas o remeras.', keywords: ['puntos', 'canje', 'premios', 'rewards', 'merchandising', 'gratis'], allowedRoles: ALL_ROLES },

  // 74) Mi Equipamiento, Desgaste de Calzado y Raqueta
  { id: 'mem_control_km_zapatillas_botines', areaId: 'area_mi_equipamiento_calzado_raqueta', title: 'Contador de Km en Zapatillas/Botines & Alerta Cambio', shortTitle: 'Mis Zapatillas/Km', description: 'Registra el kilometraje de tu calzado deportivo para prevenir lesiones cuando supera su amortiguación útil.', keywords: ['zapatillas', 'botines', 'km', 'desgaste', 'calzado', 'running'], allowedRoles: ALL_ROLES },
  { id: 'mem_historial_encordado_bici_equipo', areaId: 'area_mi_equipamiento_calzado_raqueta', title: 'Historial de Encordados, Service de Bici & Medidas', shortTitle: 'Mi Equipo Técnico', description: 'Guarda la tensión en libras de tu raqueta, fecha del último service de bicicleta, talles y ajustes.', keywords: ['encordado', 'raqueta', 'bici', 'tension', 'medidas', 'equipamiento'], allowedRoles: ALL_ROLES },

  // 75) Guía de Bienvenida, Inducción y Mapa de Sede
  { id: 'mem_checklist_primer_dia_maquinas', areaId: 'area_primeros_pasos_induccion_socio', title: 'Checklist Primer Día, Uso de Máquinas QR & Lockers', shortTitle: 'Guía Primer Día', description: 'Paso a paso para nuevos socios y alumnos: cómo entrar con QR, guardar pertenencias y pedir tu rutina inicial.', keywords: ['primer dia', 'bienvenida', 'induccion', 'nuevo socio', 'lockers', 'maquinas'], allowedRoles: ALL_ROLES },
  { id: 'mem_preguntas_frecuentes_horarios', areaId: 'area_primeros_pasos_induccion_socio', title: 'Horarios de Sede, Reglamento Simple & Recepción', shortTitle: 'Horarios & Normas', description: 'Consulta horarios de apertura, natatorio, sala de musculación, normas de convivencia y teléfono de recepción.', keywords: ['horarios', 'sede', 'reglamento', 'recepcion', 'preguntas', 'normas'], allowedRoles: ALL_ROLES },

  // 76) Mis Trámites, Reclamos y Buzón de Ideas
  { id: 'mem_solicitudes_certificados_cambio', areaId: 'area_autoservicio_tramites_sugerencias', title: 'Pedidos de Cambio de Horario, Baja & Facturas ARS$', shortTitle: 'Mis Solicitudes', description: 'Envía gestiones rápidas sin hacer fila: cambio de turno, factura A/B/C, reintegros de obra social o baja.', keywords: ['tramites', 'cambio horario', 'factura', 'baja', 'solicitudes', 'autogestion'], allowedRoles: ALL_ROLES },
  { id: 'mem_buzon_ideas_voto_mejoras', areaId: 'area_autoservicio_tramites_sugerencias', title: 'Buzón de Sugerencias, Votación de Clases & Mejoras', shortTitle: 'Buzón de Ideas', description: 'Propón nuevos horarios de clases, mejoras en vestuarios o música del gimnasio y vota ideas de otros socios.', keywords: ['buzon', 'ideas', 'sugerencias', 'votacion', 'feedback', 'mejoras'], allowedRoles: ALL_ROLES },

  // 77) Mis Partidos, Minutos, Goles y Highlights
  { id: 'mem_mi_planilla_minutos_goles', areaId: 'area_mis_partidos_highlights_carnet', title: 'Mi Temporada: Convocatorias, Minutos, Goles & Puntos', shortTitle: 'Mi Temporada', description: 'Bitácora personal del deportista para llevar cuenta de tus partidos jugados, titularidades, goles o tantos.', keywords: ['temporada', 'minutos', 'goles', 'puntos', 'asistencias', 'partidos'], allowedRoles: ALL_ROLES },
  { id: 'mem_mi_galeria_clips_diplomas', areaId: 'area_mis_partidos_highlights_carnet', title: 'Mis Clips Guardados, Fotos Matchday & Diplomas', shortTitle: 'Mis Highlights', description: 'Colección personal de tus jugadas destacadas, enlaces de fotos de torneos y certificados obtenidos.', keywords: ['clips', 'highlights', 'fotos', 'diplomas', 'logros', 'galeria'], allowedRoles: ALL_ROLES },

  // 78) Mis Becas, Créditos de Clase y Ahorro Familiar
  { id: 'mem_saldo_creditos_packs_clases', areaId: 'area_educacion_financiera_becas_alumno', title: 'Saldo de Clases Restantes, Packs Activos & Vencimientos', shortTitle: 'Mis Packs & Clases', description: 'Revisa cuántas clases te quedan en tu pack mensual o pase libre y recibe avisos antes del vencimiento.', keywords: ['packs', 'clases restantes', 'creditos', 'saldo', 'vencimiento'], allowedRoles: ALL_ROLES },
  { id: 'mem_postulacion_beca_descuento', areaId: 'area_educacion_financiera_becas_alumno', title: 'Postulación a Beca Deportiva/Estudiantil & Hermanos', shortTitle: 'Pedir Beca/Desc.', description: 'Calcula y solicita descuentos por grupo familiar/hermanos, beca estudiantil o mérito deportivo en ARS$.', keywords: ['beca', 'descuento', 'hermanos', 'familiar', 'estudiantil', 'ars'], allowedRoles: ALL_ROLES },

  // 79) Ayuda Rápida, Retiros Seguros y Aviso de Llegada
  { id: 'mem_mis_autorizados_retiro_emergencia', areaId: 'area_seguridad_personal_retiro_seguro', title: 'Contactos SOS, Obra Social & Retiros Autorizados', shortTitle: 'Contactos SOS', description: 'Ten siempre actualizados tus teléfonos de emergencia, cobertura médica y adultos autorizados a retirar menores.', keywords: ['emergencia', 'sos', 'obra social', 'retiro', 'menores', 'autorizados'], allowedRoles: ALL_ROLES },
  { id: 'mem_aviso_llegada_tarde_inasistencia', areaId: 'area_seguridad_personal_retiro_seguro', title: 'Aviso Rápido de Llegada Tarde o Ausencia al Profe', shortTitle: 'Aviso al Profe', description: 'Informa en 2 toques si llegás 10 min tarde o no podés asistir hoy para cuidar tu presentismo y liberar cupo.', keywords: ['llegada tarde', 'ausencia', 'inasistencia', 'aviso', 'profesor', 'cupo'], allowedRoles: ALL_ROLES },

  // 80) Mi Experiencia, Preferencias Visuales y Avisos
  { id: 'mem_preferencias_notificaciones_canal', areaId: 'area_accesibilidad_idiomas_lectura', title: 'Canales de Aviso (WhatsApp, Email, Silencio & Clases)', shortTitle: 'Mis Avisos', description: 'Personaliza qué recordatorios querés recibir (cuotas, suspensión por lluvia, turnos) y tus horarios de silencio.', keywords: ['notificaciones', 'whatsapp', 'email', 'avisos', 'silencio', 'preferencias'], allowedRoles: ALL_ROLES },
  { id: 'mem_modo_lectura_contraste_tamanos', areaId: 'area_accesibilidad_idiomas_lectura', title: 'Ajustes de Lectura Simple, Contraste & Tamaño Texto', shortTitle: 'Accesibilidad', description: 'Activa textos más grandes, vista simplificada sin tecnicismos y recordatorios guiados adaptados a vos.', keywords: ['accesibilidad', 'lectura simple', 'contraste', 'texto', 'ayuda', 'usuario'], allowedRoles: ALL_ROLES },

  // 81) Handball, Futsal y Deportes de Cancha Cubierta
  { id: 'hbf_exclusiones_rotaciones_futsal', areaId: 'area_handball_futsal_tactico', title: 'Reloj de Exclusiones 2 min, Faltas & Cuartetos Futsal', shortTitle: 'Exclusiones & Futsal', description: 'Cronómetro de sanciones temporales de 2 minutos, faltas acumuladas (6ta doble penal) y rotación de cuartetos.', keywords: ['handball', 'futsal', 'exclusiones', 'faltas', 'cuartetos', 'rotaciones'], allowedRoles: COMPETITIVE_ROLES },
  { id: 'hbf_pizarra_ataque_posicional', areaId: 'area_handball_futsal_tactico', title: 'Sistemas Defensivos 6:0/5:1 & Ataque Posicional', shortTitle: 'Pizarra Cubierta', description: 'Matriz de zonas defensivas, juego con arquero-jugador 7v6 y efectividad de lanzamientos por carril.', keywords: ['handball', 'futsal', 'defensa', 'ataque posicional', 'arquero jugador'], allowedRoles: COMPETITIVE_ROLES },

  // 82) Béisbol, Sóftbol y Control de Diamante
  { id: 'bsb_bullpen_conteo_lanzamientos', areaId: 'area_beisbol_softbol_diamante', title: 'Bullpen, Conteo de Lanzamientos & Días de Descanso', shortTitle: 'Bullpen & Pitcheo', description: 'Contador en vivo de bolas/strikes/outs, límite Pitch Smart por edad y días obligatorios de reposo del brazo.', keywords: ['beisbol', 'softbol', 'bullpen', 'pitcheo', 'lanzamientos', 'descanso'], allowedRoles: COMPETITIVE_ROLES },
  { id: 'bsb_lineup_bateo_jaulas', areaId: 'area_beisbol_softbol_diamante', title: 'Orden de Bateo (Line-Up), AVG/OBP & Jaulas de Bateo', shortTitle: 'Line-Up & Jaulas', description: 'Comparativa ofensiva de bateadores (AVG, OBP, SLG), turnos en jaulas con máquina y defensiva por base.', keywords: ['beisbol', 'softbol', 'lineup', 'bateo', 'jaulas', 'obp'], allowedRoles: COMPETITIVE_ROLES },

  // 83) Atletismo de Pista, Postas y Campo
  { id: 'atl_series_crono_postas', areaId: 'area_atletismo_pista_campo', title: 'Series de Pista, Parciales & Postas 4x100 / 4x400', shortTitle: 'Pista & Postas', description: 'Cronograma de series por andarivel, calculadora de parciales de relevos 4x100/4x400 y pasajes de testigo.', keywords: ['atletismo', 'pista', 'postas', 'relevos', 'cronometro', 'andarivel'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'atl_saltos_lanzamientos_tablilla', areaId: 'area_atletismo_pista_campo', title: 'Saltos, Lanzamientos, Talonamiento & Fosos de Campo', shortTitle: 'Campo & Saltos', description: 'Matriz de marcas de salto en largo/alto/garrocha, lanzamientos de bala/jabalina y talonamiento por atleta.', keywords: ['atletismo', 'saltos', 'lanzamientos', 'jabalina', 'bala', 'talonamiento'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 84) Surf, Bodyboard y Deportes de Oleaje
  { id: 'srf_parte_oleaje_viento_tablas', areaId: 'area_surf_ola_viento', title: 'Parte de Swell, Viento Offshore & Quiver de Tablas', shortTitle: 'Swell & Tablas', description: 'Índice de surfeabilidad según altura/período/viento, recomendación de volumen en litros y reparación de quillas.', keywords: ['surf', 'swell', 'oleaje', 'viento', 'tablas', 'quiver'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'srf_baterias_heats_prioridad', areaId: 'area_surf_ola_viento', title: 'Baterías (Heats), Prioridad en Pico & Escala 1–10', shortTitle: 'Heats & Prioridad', description: 'Tablero de mangas eliminatorias, asignación de lycras por color, mejor par de olas y orden de prioridad.', keywords: ['surf', 'heats', 'baterias', 'prioridad', 'lycras', 'olas'], allowedRoles: COMPETITIVE_ROLES },

  // 85) Deportes de Nieve, Esquí y Snowboard
  { id: 'nv_pases_alquiler_fijaciones', areaId: 'area_nieve_esqui_snowboard', title: 'Forfaits QR, Rental & Cálculo Seguro DIN Fijaciones', shortTitle: 'Rental & DIN', description: 'Calculadora normativa ISO 11088 de DIN según peso/bota/nivel, pases QR de medios de elevación y stock ski.', keywords: ['esqui', 'snowboard', 'nieve', 'din', 'fijaciones', 'forfait'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'nv_parte_nieve_grupos_montana', areaId: 'area_nieve_esqui_snowboard', title: 'Parte de Pistas, Condición de Nieve & Seguridad ARVA', shortTitle: 'Pistas & Nieve', description: 'Checklist de apertura de pistas verdes/azules/negras, temperatura, equipo ARVA-pala-sonda y grupos escuela.', keywords: ['nieve', 'pistas', 'arva', 'esqui', 'montana', 'seguridad'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 86) Ajedrez, Deportes de Mente y Ranking Elo
  { id: 'ajz_suizo_pareos_reloj', areaId: 'area_ajedrez_mentes_elo', title: 'Sistema Suizo, Reloj Fischer Dual & Variación Elo', shortTitle: 'Suizo & Reloj Elo', description: 'Reloj digital blancas/negras con incremento por jugada, pareos por ronda y cálculo exacto de delta Elo FIDE.', keywords: ['ajedrez', 'suizo', 'reloj', 'fischer', 'elo', 'fide'], allowedRoles: ALL_ROLES },
  { id: 'ajz_problemas_aperturas_ranking', areaId: 'area_ajedrez_mentes_elo', title: 'Repertorio de Aperturas, Finales & Escalafón Interno', shortTitle: 'Aperturas & Ranking', description: 'Comparativa de efectividad con blancas/negras por variante ECO, resolución táctica y ranking del club.', keywords: ['ajedrez', 'aperturas', 'eco', 'tactica', 'ranking', 'finales'], allowedRoles: ALL_ROLES },

  // 87) Skateboarding, BMX Freestyle y Cultura Urbana
  { id: 'urb_rondas_trucos_puntaje', areaId: 'area_skate_bmx_urbano', title: 'Pasadas 45s, Best Trick & Jurado Olímpico 0–100', shortTitle: 'Pasadas & Jurado', description: 'Panel de votación de 3 jueces para pasadas y mejores trucos en Skate Park/Street y BMX Freestyle.', keywords: ['skate', 'bmx', 'best trick', 'jurado', 'pasadas', 'urbano'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'urb_rampas_cascos_protecciones', areaId: 'area_skate_bmx_urbano', title: 'Inspección de Rampas, Bowls & Protecciones Obligatorias', shortTitle: 'Skatepark & Cascos', description: 'Checklist diario de copings, madera/concreto, uso obligatorio de casco/rodilleras y préstamo de protecciones.', keywords: ['skatepark', 'rampas', 'bowl', 'cascos', 'protecciones', 'bmx'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 88) Frontón, Pelota Paleta, Padel-Wall y Squash
  { id: 'frt_torneos_fronton_tanteador', areaId: 'area_fronton_paleta_squash', title: 'Tanteador Frontón / Squash, Sets & Control Let/Stroke', shortTitle: 'Tanteador Frontón', description: 'Marcador en vivo a 11/15/30 tantos con registro de Let, Stroke y avance en cuadros de torneo.', keywords: ['fronton', 'pelota paleta', 'squash', 'tanteador', 'let', 'stroke'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'frt_canchas_fronton_pelotas', areaId: 'area_fronton_paleta_squash', title: 'Turnos de Trinquete / Cristal & Punto de Pelotas', shortTitle: 'Trinquete & Bolas', description: 'Ocupación de trinquete y canchas de vidrio por temperatura de bola (doble punto amarillo/azul) y paletas.', keywords: ['trinquete', 'fronton', 'squash', 'pelotas', 'paletas', 'canchas'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 89) Deportes sobre Hielo, Ice Hockey y Curling
  { id: 'hie_turnos_lineas_zamboni', areaId: 'area_hielo_hockey_curling', title: 'Reloj de Líneas (45s), Penalidades & Ciclo Zamboni', shortTitle: 'Líneas & Zamboni', description: 'Temporizador de cambios de línea en pista, penalidades de 2/5 min y cuenta regresiva para pulido Zamboni.', keywords: ['hielo', 'ice hockey', 'zamboni', 'lineas', 'penalidades', 'pista'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'hie_pista_patines_afilado_curling', areaId: 'area_hielo_hockey_curling', title: 'Afilado de Cuchillas, Cascos & Pistas de Curling', shortTitle: 'Cuchillas & Curling', description: 'Inspector de radio de afilado (hollow), estado del pebbling en pistas de curling y alquiler de patines.', keywords: ['patines', 'afilado', 'cuchillas', 'curling', 'pebbling', 'hielo'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 90) Cricket, Lacrosse y Deportes Alternativos
  { id: 'crl_overs_wickets_cuartos', areaId: 'area_cricket_lacrosse_alternativos', title: 'Calculadora Overs, Wickets, Run Rate & Cuartos Lacrosse', shortTitle: 'Overs & Run Rate', description: 'Cálculo en tiempo real de Current Run Rate (CRR), Required Run Rate (RRR) y proyección de innings/cuartos.', keywords: ['cricket', 'lacrosse', 'overs', 'wickets', 'run rate', 'crr'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'crl_cascos_sticks_campos', areaId: 'area_cricket_lacrosse_alternativos', title: 'Equipamiento Sticks, Pads, Bolas & Normas de Campo', shortTitle: 'Sticks & Reglas', description: 'Guía rápida reglamentaria, inspección de bolsillo de sticks, protectores bucales, pads y marcado de pitch.', keywords: ['cricket', 'lacrosse', 'sticks', 'pads', 'pitch', 'reglamento'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 91) Carreras de Orientación, Aventura y Navegación
  { id: 'ori_balizas_brujula_mapas', areaId: 'area_orientacion_aventura_gps', title: 'Matriz de Balizas, Rumbos con Brújula & Mapas IOF', shortTitle: 'Balizas & Brújula', description: 'Diseño de circuitos por orden de balizas, tiempos de paso SportIdent, rumbos magnéticos y escalas de mapa.', keywords: ['orientacion', 'balizas', 'brujula', 'mapa', 'iof', 'aventura'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'ori_kit_supervivencia_rastreo', areaId: 'area_orientacion_aventura_gps', title: 'Check de Mochila Obligatoria, Baliza SOS & Largadas', shortTitle: 'Kit Aventura & SOS', description: 'Control pre-largada de silbato, manta térmica, hidratación mínima, linterna frontal y rastreador satelital.', keywords: ['aventura', 'supervivencia', 'mochila', 'sos', 'largada', 'rastreo'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 92) Operación de Estadio, Molinetes y Ticketing
  { id: 'estd_molinetes_sectores_aforo', areaId: 'area_estadio_ticketing_tribunas', title: 'Aforo en Vivo por Tribuna, Molinetes & Flujo de Ingreso', shortTitle: 'Aforo & Molinetes', description: 'Control de ocupación por sector (Popular, Platea, Palcos), ritmo de lectura QR en puertas y alertas de tope.', keywords: ['estadio', 'molinetes', 'aforo', 'tribuna', 'ticketing', 'puertas'], allowedRoles: STAFF_ROLES },
  { id: 'estd_entradas_reventa_abonos', areaId: 'area_estadio_ticketing_tribunas', title: 'Abonos Matchday QR, Cesión de Butaca & Reventa Oficial', shortTitle: 'Abonos & Entradas', description: 'Emisión de entradas nominales con DNI, liberación de butaca por ausencia y cesión verificada entre socios.', keywords: ['entradas', 'abonos', 'qr', 'butaca', 'reventa', 'matchday'], allowedRoles: ALL_ROLES },

  // 93) Analítica Predictiva, Carga ACWR e Inteligencia Aplicada
  { id: 'ia_riesgo_fatiga_tendencias', areaId: 'area_ia_predictiva_rendimiento', title: 'Simulador ACWR (Carga Aguda/Crónica) & Riesgo de Fatiga', shortTitle: 'Simulador ACWR', description: 'Modelado de ratio carga 7d/28d, sueño y DOMS para prevenir sobrecargas musculares y lesiones sin contacto.', keywords: ['acwr', 'fatiga', 'prediccion', 'sobrecarga', 'ia', 'readiness'], allowedRoles: [...STAFF_ROLES, 'Atleta/Deportista'] },
  { id: 'ia_recomendaciones_microciclo', areaId: 'area_ia_predictiva_rendimiento', title: 'Sugerencias Inteligentes de Ajuste de Microciclo', shortTitle: 'Ajuste Microciclo', description: 'Recomendador de reducción o descarga de volumen según alertas individuales de bienestar y minutos jugados.', keywords: ['microciclo', 'descarga', 'ia', 'recomendaciones', 'carga', 'plantel'], allowedRoles: STAFF_ROLES },

  // 94) Laboratorio de Fuerza Isocinética y Plataformas CMJ
  { id: 'fiso_plataforma_cmj_asimetria', areaId: 'area_fuerza_isocinetica_cmj', title: 'Plataforma de Fuerza CMJ, Tiempo Vuelo & Asimetría LSI%', shortTitle: 'Plataforma CMJ', description: 'Cálculo de altura de salto CMJ en cm y simetría izquierda/derecha (LSI%) con umbral de alerta >10%.', keywords: ['cmj', 'plataforma fuerza', 'asimetria', 'lsi', 'salto', 'potencia'], allowedRoles: [...STAFF_ROLES, 'Atleta/Deportista'] },
  { id: 'fiso_dinamometria_isocinetica_hq', areaId: 'area_fuerza_isocinetica_cmj', title: 'Dinamometría Isocinética, Ratio H:Q & Alta Funcional', shortTitle: 'Dinamometría H:Q', description: 'Seguimiento de torque máximo cuádriceps/isquiosurales (60°/s y 180°/s) y criterios objetivos de Return to Play.', keywords: ['isocinetica', 'dinamometria', 'ratio hq', 'rtp', 'torque', 'fuerza'], allowedRoles: STAFF_ROLES },

  // 95) Autonomía Energética, Solar y Gestión Hídrica
  { id: 'enr_paneles_solares_baterias', areaId: 'area_energia_hidrica_solar', title: 'Generación Solar kWp, Bancos de Baterías & Ahorro ARS$', shortTitle: 'Solar & Baterías', description: 'Estimador de kWh generados por paneles fotovoltaicos en sede, autonomía de respaldo y ahorro mensual ARS$.', keywords: ['solar', 'paneles', 'kwp', 'baterias', 'energia', 'ahorro'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'enr_cosecha_lluvia_riego_eficiente', areaId: 'area_energia_hidrica_solar', title: 'Cisternas de Lluvia, Recirculación & Riego Eficiente', shortTitle: 'Gestión Hídrica', description: 'Cronograma de consumo hídrico por cancha/natatorio, volumen recuperado de lluvia y filtros de recirculación.', keywords: ['agua', 'lluvia', 'cisterna', 'riego', 'hidrica', 'sostenibilidad'], allowedRoles: STAFF_ROLES },

  // 96) Activaciones Comerciales, Licencias y Derechos de Marca
  { id: 'mrc_inventario_activos_matchday', areaId: 'area_licencias_activaciones_marcas', title: 'Matriz de Activos Comerciales, Estática LED & Mangas', shortTitle: 'Activos Comerciales', description: 'Mapa de espacios disponibles por soporte (cartelería, camiseta, LED, digitales) y valorización en ARS$.', keywords: ['marcas', 'activos', 'led', 'camiseta', 'sponsor', 'licencias'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'mrc_cumplimiento_entregables_contratos', areaId: 'area_licencias_activaciones_marcas', title: 'Cumplimiento de Activaciones, Entregables & Proof-of-Play', shortTitle: 'Activaciones Marca', description: 'Flujo kanban de entregas comprometidas por contrato con sponsors (menciones, clínica, presencia matchday).', keywords: ['activaciones', 'entregables', 'contratos', 'sponsor', 'derechos'], allowedRoles: LEADERSHIP_ROLES },

  // 97) Privacidad de Datos, Consentimientos y Compliance Legal
  { id: 'prv_consentimientos_imagen_datos', areaId: 'area_privacidad_gdpr_compliance', title: 'Credenciales de Consentimiento Imagen, Biometría & Menores', shortTitle: 'Consentimientos QR', description: 'Registro nominal de autorizaciones vigentes para uso de imagen, biometría QR y cesión médica por socio.', keywords: ['privacidad', 'consentimiento', 'imagen', 'biometria', 'datos', 'legal'], allowedRoles: ALL_ROLES },
  { id: 'prv_registro_accesos_sensibles', areaId: 'area_privacidad_gdpr_compliance', title: 'Protocolos de Retención, Portabilidad & Accesos Sensibles', shortTitle: 'Compliance Datos', description: 'Políticas de resguardo de datos médicos/menores, solicitudes ARCO de rectificación y trazabilidad legal.', keywords: ['compliance', 'arco', 'privacidad', 'retencion', 'auditoria', 'datos'], allowedRoles: [...LEADERSHIP_ROLES, ...HEALTH_ROLES] },

  // 98) Centro de Alto Rendimiento, Altura e Hipoxia
  { id: 'car_camaras_hipoxia_saturacion', areaId: 'area_car_altura_hipoxia', title: 'Simulador de Altitud, FiO2% & Monitor de Saturación SpO2', shortTitle: 'Hipoxia & SpO2', description: 'Control de cámaras/carpas hipóxicas (1500–4500m), conversión de FiO2%, tiempo de exposición y alerta SpO2.', keywords: ['hipoxia', 'altura', 'fio2', 'spo2', 'saturacion', 'car'], allowedRoles: [...STAFF_ROLES, 'Atleta/Deportista'] },
  { id: 'car_aclimatacion_concentraciones', areaId: 'area_car_altura_hipoxia', title: 'Concentraciones en Altura, Fases de Aclimatación & Hematocrito', shortTitle: 'Stages en Altura', description: 'Cronograma de micro-etapas en altura (Cachi/Molinos/Tafí), respuesta cardíaca basal y retorno al llano.', keywords: ['aclimatacion', 'altura', 'concentraciones', 'car', 'rendimiento'], allowedRoles: STAFF_ROLES },

  // 99) Operación de Copas Masivas, Sedes y Brigadas
  { id: 'grv_acreditaciones_zonas_copa', areaId: 'area_grandes_eventos_voluntariado', title: 'Pases de Acreditación por Anillos (Campo, Prensa, VIP)', shortTitle: 'Acreditaciones Copa', description: 'Generador y control de credenciales zonificadas para torneos masivos interclubes, prensa, delegados y VIP.', keywords: ['acreditaciones', 'copa', 'anillos', 'zonas', 'torneo masivo', 'pases'], allowedRoles: STAFF_ROLES },
  { id: 'grv_brigadas_idiomas_turnos', areaId: 'area_grandes_eventos_voluntariado', title: 'Brigadas Multilingües, Mesas de Sedes & Cobertura de Turnos', shortTitle: 'Brigadas & Turnos', description: 'Coordinación de equipos de apoyo por idioma, postas de hidratación, premiación y relevos de jornada.', keywords: ['brigadas', 'voluntarios', 'idiomas', 'copas', 'turnos', 'sedes'], allowedRoles: CLUB_FAMILY_ROLES },

  // 100) Planificación Estratégica, Presupuesto y Simulación
  { id: 'estg_simulador_presupuesto_plantel', areaId: 'area_estrategia_simulacion_temporada', title: 'Simulador de Punto de Equilibrio & Presupuesto Temporada ARS$', shortTitle: 'Simulador ARS$', description: 'Proyección interactiva de masa salarial, viajes e infraestructura vs cuotas, sponsors y ticketing en ARS$.', keywords: ['presupuesto', 'punto de equilibrio', 'temporada', 'simulacion', 'ars', 'estrategia'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'estg_escenarios_clasificacion_okrs', areaId: 'area_estrategia_simulacion_temporada', title: 'Tablero de Escenarios Deportivos & OKRs Anuales del Club', shortTitle: 'Escenarios & OKRs', description: 'Comparativa de metas deportivas e institucionales (ascenso, formativas, masa societaria y retención).', keywords: ['okrs', 'escenarios', 'estrategia', 'clasificacion', 'objetivos', 'temporada'], allowedRoles: LEADERSHIP_ROLES },

  // 101) Contabilidad General, Libros y Balances
  { id: 'contabilidad_plan_cuentas', areaId: 'area_contabilidad_balances', title: 'Plan de Cuentas & Rubros Contables', shortTitle: 'Plan de Cuentas', description: 'Estructura jerárquica de Activo, Pasivo, Patrimonio Neto, Ingresos y Egresos con cuentas imputables.', keywords: ['contabilidad', 'plan de cuentas', 'rubros', 'activo', 'pasivo', 'patrimonio'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'contabilidad_asientos_diario', areaId: 'area_contabilidad_balances', title: 'Libro Diario, Asientos & Pólizas', shortTitle: 'Libro Diario', description: 'Registro de asientos de partida doble (Debe/Haber), validación de cuadratura y respaldo documental.', keywords: ['libro diario', 'asientos', 'debe', 'haber', 'partida doble', 'contabilidad'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'contabilidad_balances_resultados', areaId: 'area_contabilidad_balances', title: 'Balances Generales & Estado de Resultados', shortTitle: 'Balances', description: 'Estado de situación patrimonial, cuadro de resultados comparativo mensual/anual y variaciones.', keywords: ['balance', 'estado de resultados', 'superavit', 'deficit', 'patrimonio'], allowedRoles: LEADERSHIP_ROLES },

  // 102) Tesorería, Bancos, Cheques y Pasarelas
  { id: 'bancos_conciliacion_extractos', areaId: 'area_tesoreria_bancos_inversiones', title: 'Conciliación Bancaria & Extractos', shortTitle: 'Conciliación', description: 'Cruce entre movimientos del sistema y extractos bancarios, partidas pendientes y ajustes de comisiones.', keywords: ['bancos', 'conciliacion', 'extractos', 'transferencias', 'saldos', 'tesoreria'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'bancos_cheques_valores', areaId: 'area_tesoreria_bancos_inversiones', title: 'Cartera de Cheques, eCheq & Valores', shortTitle: 'Cheques & eCheq', description: 'Seguimiento de cheques propios y de terceros, endosos, fechas de acreditación, rechazos y depósitos.', keywords: ['cheques', 'echeq', 'valores', 'deposito', 'endoso', 'rechazos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'bancos_pasarelas_cobro', areaId: 'area_tesoreria_bancos_inversiones', title: 'Pasarelas de Cobro, POS & Liquidaciones', shortTitle: 'Pasarelas POS', description: 'Control de comisiones, plazos de acreditación, contracargos y cierres de Mercado Pago, tarjetas y QR.', keywords: ['pasarelas', 'mercado pago', 'tarjetas', 'pos', 'comisiones', 'acreditacion'], allowedRoles: LEADERSHIP_ROLES },

  // 103) Impuestos, Facturación Electrónica y Compliance Fiscal
  { id: 'fiscal_facturacion_electronica', areaId: 'area_impuestos_facturacion_fiscal', title: 'Facturación Electrónica, Notas & CAE', shortTitle: 'Facturación CAE', description: 'Control de facturas A/B/C/E, notas de crédito y débito, puntos de venta, CAE y lotes emitidos.', keywords: ['facturacion', 'electronica', 'cae', 'afip', 'arca', 'nota credito', 'comprobantes'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'fiscal_libro_iva_retenciones', areaId: 'area_impuestos_facturacion_fiscal', title: 'Libro IVA, Retenciones & Percepciones', shortTitle: 'IVA & Retenciones', description: 'Registro de IVA compras/ventas, alícuotas, retenciones practicadas/sufridas e ingresos brutos.', keywords: ['iva', 'retenciones', 'percepciones', 'iibb', 'impuestos', 'fiscal'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'fiscal_calendario_ddjj', areaId: 'area_impuestos_facturacion_fiscal', title: 'Calendario Fiscal, DDJJ & Exenciones', shortTitle: 'Calendario Fiscal', description: 'Vencimientos impositivos, presentaciones de DDJJ, constancias de exención y certificados fiscales.', keywords: ['calendario fiscal', 'ddjj', 'exencion', 'vencimientos', 'impuestos', 'cumplimiento'], allowedRoles: LEADERSHIP_ROLES },

  // 104) Control de Costos, Rentabilidad y KPIs Financieros
  { id: 'costos_disciplina_margen', areaId: 'area_costos_rentabilidad_control', title: 'Rentabilidad por Disciplina, Sede & Actividad', shortTitle: 'Rentabilidad', description: 'Comparativa de ingresos vs costos directos e indirectos, margen neto y contribución por actividad.', keywords: ['rentabilidad', 'disciplina', 'margen', 'sede', 'contribucion', 'costos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'costos_punto_equilibrio', areaId: 'area_costos_rentabilidad_control', title: 'Punto de Equilibrio & Estructura de Costos', shortTitle: 'Punto Equilibrio', description: 'Cálculo de socios/cuotas mínimas para cubrir costos fijos y variables, sensibilidad tarifaria y metas.', keywords: ['punto de equilibrio', 'break even', 'costos fijos', 'variables', 'cuota', 'margen'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'costos_kpis_ebitda', areaId: 'area_costos_rentabilidad_control', title: 'Tablero de KPIs Financieros, EBITDA & Ratios', shortTitle: 'KPIs & Ratios', description: 'Seguimiento de EBITDA, liquidez corriente, morosidad %, ARPU por socio, endeudamiento y solvencia.', keywords: ['kpi', 'ebitda', 'ratios', 'liquidez', 'solvencia', 'arpu', 'finanzas'], allowedRoles: LEADERSHIP_ROLES },

  // 105) Nómina, Liquidación de Sueldos y Honorarios
  { id: 'nomina_liquidacion_sueldos', areaId: 'area_nomina_sueldos_honorarios', title: 'Liquidación de Sueldos, Cargas & Recibos', shortTitle: 'Sueldos & Cargas', description: 'Períodos de liquidación salarial, aportes/contribuciones, F.931, recibos y estado de pago bancario.', keywords: ['sueldos', 'nomina', 'liquidacion', 'cargas sociales', 'recibos', 'salarios'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'nomina_honorarios_staff', areaId: 'area_nomina_sueldos_honorarios', title: 'Honorarios de Profesores, DT & Arbitraje', shortTitle: 'Honorarios Staff', description: 'Liquidación por hora cátedra, partido dirigido o arbitraje, facturación recibida y aprobación de pago.', keywords: ['honorarios', 'profesores', 'dt', 'arbitraje', 'horas catedra', 'pagos'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'nomina_anticipos_cargas', areaId: 'area_nomina_sueldos_honorarios', title: 'Anticipos, Premios, Vacaciones & Aportes', shortTitle: 'Anticipos & Premios', description: 'Control de adelantos salariales, premios por objetivos, liquidaciones finales y provisión de aguinaldo.', keywords: ['anticipos', 'premios', 'vacaciones', 'aguinaldo', 'sac', 'aportes'], allowedRoles: LEADERSHIP_ROLES },

  // 106) Auditoría Contable, Obras y Financiamiento
  { id: 'auditoria_comprobantes_control', areaId: 'area_auditoria_financiera_obras', title: 'Auditoría de Comprobantes & Control Interno', shortTitle: 'Auditoría Control', description: 'Muestreo y verificación de facturas, firmas autorizantes, órdenes de compra y desvíos detectados.', keywords: ['auditoria', 'comprobantes', 'control interno', 'hallazgos', 'firmas'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'auditoria_comision_revisora', areaId: 'area_auditoria_financiera_obras', title: 'Dictámenes & Comisión Revisora de Cuentas', shortTitle: 'Comisión Revisora', description: 'Informes periódicos, observaciones de balance, actas de conformidad y seguimiento de recomendaciones.', keywords: ['comision revisora', 'dictamen', 'balance', 'control', 'gobernanza'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'obras_fondos_subsidios', areaId: 'area_auditoria_financiera_obras', title: 'Fondos de Obras, Subsidios & Amortizaciones', shortTitle: 'Obras & Subsidios', description: 'Fondos afectados a infraestructura, rendición de subsidios estatales/privados, rifas y bonos contribución.', keywords: ['obras', 'subsidios', 'fondos', 'infraestructura', 'bonos', 'amortizaciones'], allowedRoles: LEADERSHIP_ROLES },

  // 107) Sostenibilidad, Huella de Carbono y Economía Circular
  { id: 'eco_huella_carbono_club', areaId: 'area_sostenibilidad_huella_economia', title: 'Huella de Carbono, Emisiones & Metas Eco', shortTitle: 'Huella CO2', description: 'Cálculo de emisiones por consumo eléctrico, combustible y traslados con seguimiento de metas de reducción.', keywords: ['sostenibilidad', 'huella', 'carbono', 'co2', 'emisiones', 'energia'], allowedRoles: STAFF_ROLES },
  { id: 'eco_reciclaje_residuos_sede', areaId: 'area_sostenibilidad_huella_economia', title: 'Separación de Residuos, Puntos Verdes & Reciclaje', shortTitle: 'Reciclaje Sede', description: 'Control de estaciones de reciclaje, retiros de material recuperado, compostaje y economía circular.', keywords: ['reciclaje', 'residuos', 'puntos verdes', 'circular', 'ambiente'], allowedRoles: STAFF_ROLES },
  { id: 'eco_movilidad_sustentable', areaId: 'area_sostenibilidad_huella_economia', title: 'Movilidad Sustentable, Bicicleteros & Carpooling', shortTitle: 'Movilidad Eco', description: 'Capacidad de bicicleteros, rutas compartidas para entrenamientos y beneficios por transporte limpio.', keywords: ['movilidad', 'bicicleta', 'carpooling', 'sustentable', 'traslado'], allowedRoles: ALL_ROLES },

  // 108) Relaciones Institucionales, Convenios y Alianzas
  { id: 'rel_convenios_empresas_salud', areaId: 'area_relaciones_institucionales_alianzas', title: 'Convenios Corporativos, Obras Sociales & Beneficios', shortTitle: 'Convenios Corp.', description: 'Acuerdos con empresas, prepagas y comercios para descuentos a socios, pases grupales y contraprestaciones.', keywords: ['convenios', 'empresas', 'alianzas', 'beneficios', 'obras sociales'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'rel_camaras_municipios_ongs', areaId: 'area_relaciones_institucionales_alianzas', title: 'Articulación con Municipios, ONGs & Organismos', shortTitle: 'Municipios & ONGs', description: 'Agenda institucional con secretarías de deporte, escuelas, ONGs y programas comunitarios conjuntos.', keywords: ['municipios', 'ongs', 'organismos', 'estado', 'programas'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'rel_hermanamientos_interclubes', areaId: 'area_relaciones_institucionales_alianzas', title: 'Hermanamientos, Intercambios & Giras Recíprocas', shortTitle: 'Interclubes', description: 'Red de clubes aliados para reciprocidad de instalaciones, encuentros amistosos y estadías deportivas.', keywords: ['hermanamientos', 'interclubes', 'intercambio', 'reciprocidad', 'giras'], allowedRoles: LEADERSHIP_ROLES },

  // 109) Medicina Deportiva, Antidopaje y Rehabilitación Avanzada
  { id: 'med_control_antidopaje_tue', areaId: 'area_medicina_laboratorio_dopaje', title: 'Protocolo Antidopaje, Medicación & Exenciones TUE', shortTitle: 'Antidopaje TUE', description: 'Registro de medicación declarada, autorizaciones de uso terapéutico (TUE) y calendario de controles.', keywords: ['antidopaje', 'tue', 'medicacion', 'wada', 'control', 'medicina'], allowedRoles: [...LEADERSHIP_ROLES, ...HEALTH_ROLES] },
  { id: 'med_laboratorio_biomarcadores', areaId: 'area_medicina_laboratorio_dopaje', title: 'Laboratorio Clínico, Biomarcadores & Seguimiento', shortTitle: 'Biomarcadores', description: 'Control confidencial de análisis clínicos deportivos (ferritina, vitamina D, CK, hemograma) y tendencias.', keywords: ['laboratorio', 'biomarcadores', 'ferritina', 'analisis', 'ck', 'salud'], allowedRoles: [...LEADERSHIP_ROLES, ...HEALTH_ROLES] },
  { id: 'med_protocolo_conmocion_rtp', areaId: 'area_medicina_laboratorio_dopaje', title: 'Protocolo de Conmoción Cerebral & Retorno Seguro', shortTitle: 'Conmoción & RTP', description: 'Etapas graduadas de evaluación neurológica post-impacto y alta médica antes del retorno competitivo.', keywords: ['conmocion', 'scat', 'rtp', 'retorno', 'neurologia', 'seguridad'], allowedRoles: [...LEADERSHIP_ROLES, ...HEALTH_ROLES] },

  // 110) Recuperación, Sueño, Crioterapia y Biofeedback
  { id: 'rec_monitoreo_sueno_hrv', areaId: 'area_ciencias_sueno_recuperacion', title: 'Monitoreo de Sueño, HRV & Disposición Diaria', shortTitle: 'Sueño & HRV', description: 'Seguimiento de horas y calidad de sueño, variabilidad cardíaca (HRV) y readiness pre-entrenamiento.', keywords: ['sueno', 'hrv', 'biofeedback', 'readiness', 'recuperacion', 'fatiga'], allowedRoles: [...STAFF_ROLES, 'Atleta/Deportista'] },
  { id: 'rec_crioterapia_contraste_bano', areaId: 'area_ciencias_sueno_recuperacion', title: 'Crioterapia, Baños de Contraste & Sauna', shortTitle: 'Crio & Contraste', description: 'Control de turnos, temperatura del agua, duración de inmersión y protocolos térmico-recuperativos.', keywords: ['crioterapia', 'contraste', 'hielo', 'sauna', 'inmersion', 'recuperacion'], allowedRoles: STAFF_ROLES },
  { id: 'rec_botas_compresion_masaje', areaId: 'area_ciencias_sueno_recuperacion', title: 'Presoterapia, Descarga Muscular & Agenda Recovery', shortTitle: 'Presoterapia', description: 'Asignación de botas de compresión, pistolas de percusión y sesiones de descarga post-competencia.', keywords: ['presoterapia', 'botas', 'compresion', 'masaje', 'descarga', 'recovery'], allowedRoles: STAFF_ROLES },

  // 111) Tecnología Deportiva, Sensores IoT y Automatización
  { id: 'iot_sensores_cancha_gps', areaId: 'area_innovacion_tecnologia_iot', title: 'Sensores de Cancha, Chalecos GPS & Telemetría', shortTitle: 'Sensores & GPS', description: 'Inventario de chalecos GPS, acelerómetros, calibración, estado de baterías y asignaciones por plantel.', keywords: ['iot', 'sensores', 'gps', 'telemetria', 'chalecos', 'bateria'], allowedRoles: STAFF_ROLES },
  { id: 'iot_mantenimiento_electronico_led', areaId: 'area_innovacion_tecnologia_iot', title: 'Pantallas LED, Tableros, Cámaras & Red WiFi', shortTitle: 'Tableros & Red', description: 'Estado operativo de tableros electrónicos, iluminación inteligente, cámaras IP y conectividad de sedes.', keywords: ['led', 'tableros', 'camaras', 'wifi', 'red', 'electronica'], allowedRoles: STAFF_ROLES },
  { id: 'iot_integraciones_api_webhooks', areaId: 'area_innovacion_tecnologia_iot', title: 'Conectores Externos, Integraciones & Automatización', shortTitle: 'Integraciones', description: 'Registro de integraciones con pasarelas, molinetes, relojes deportivos y reglas automáticas de avisos.', keywords: ['api', 'webhooks', 'integraciones', 'automatizacion', 'conectores', 'tech'], allowedRoles: LEADERSHIP_ROLES },

  // 112) CRM de Socios, Retención y Experiencia VIP
  { id: 'crm_captacion_leads_visitas', areaId: 'area_fidelizacion_socios_crm', title: 'Embudo de Interesados, Visitas Guiadas & Altas', shortTitle: 'Embudo Leads', description: 'Seguimiento comercial desde consulta inicial y clase de prueba hasta inscripción efectiva como socio.', keywords: ['crm', 'leads', 'interesados', 'visitas', 'alta', 'captacion'], allowedRoles: STAFF_ROLES },
  { id: 'crm_retencion_riesgo_baja', areaId: 'area_fidelizacion_socios_crm', title: 'Prevención de Bajas, Encuestas & Recupero de Socios', shortTitle: 'Retención & Churn', description: 'Detección de inactividad prolongada, motivos de baja, cálculo de churn % y acciones de reactivación.', keywords: ['retencion', 'churn', 'bajas', 'reactivacion', 'encuestas', 'crm'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'crm_club_beneficios_niveles', areaId: 'area_fidelizacion_socios_crm', title: 'Programa de Lealtad, Niveles VIP & Recompensas', shortTitle: 'Lealtad VIP', description: 'Diseño de niveles por antigüedad/asistencia, beneficios exclusivos, accesos prioritarios y canjes.', keywords: ['lealtad', 'vip', 'recompensas', 'niveles', 'beneficios', 'fidelizacion'], allowedRoles: ALL_ROLES },

  // 113) Gobierno Corporativo, Riesgos y Continuidad Operativa
  { id: 'gov_matriz_riesgos_institucional', areaId: 'area_gobierno_riesgos_continuidad', title: 'Matriz de Riesgos Operativos, Legales & Financieros', shortTitle: 'Matriz Riesgos', description: 'Identificación de riesgos por probabilidad e impacto, responsables asignados y planes de mitigación.', keywords: ['riesgos', 'matriz', 'mitigacion', 'impacto', 'gobierno', 'control'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'gov_plan_continuidad_crisis', areaId: 'area_gobierno_riesgos_continuidad', title: 'Plan de Continuidad, Contingencias & Simulacros', shortTitle: 'Continuidad & Crisis', description: 'Protocolos ante cortes eléctricos, emergencias climáticas, caídas de sistemas y simulacros anuales.', keywords: ['continuidad', 'crisis', 'contingencia', 'simulacro', 'emergencia'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'gov_politicas_etica_denuncias', areaId: 'area_gobierno_riesgos_continuidad', title: 'Código de Ética, Canal Confidencial & Prevención', shortTitle: 'Ética & Compliance', description: 'Políticas de integridad, resguardo de menores, conflictos de interés y seguimiento de reportes éticos.', keywords: ['etica', 'compliance', 'denuncias', 'integridad', 'prevencion'], allowedRoles: LEADERSHIP_ROLES },

  // 114) Arquitectura, Masterplan y Expansión de Sedes
  { id: 'arq_masterplan_etapas_obra', areaId: 'area_arquitectura_proyectos_expansion', title: 'Masterplan de Infraestructura, Etapas & Cronograma', shortTitle: 'Masterplan', description: 'Planificación plurianual de ampliaciones, nuevas canchas, inversión por etapa y porcentaje de avance.', keywords: ['masterplan', 'arquitectura', 'expansion', 'obras', 'etapas', 'sede'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'arq_planos_permisos_habilitacion', areaId: 'area_arquitectura_proyectos_expansion', title: 'Planos Técnicos, Permisos Municipales & Final de Obra', shortTitle: 'Planos & Permisos', description: 'Control de legajos de obra, aprobaciones de bomberos, planos eléctricos/sanitarios y habilitaciones.', keywords: ['planos', 'permisos', 'habilitacion', 'municipal', 'bomberos', 'obra'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'arq_proveedores_obra_certificados', areaId: 'area_arquitectura_proyectos_expansion', title: 'Contratistas, Certificados de Avance & Acopio', shortTitle: 'Certificados Obra', description: 'Seguimiento de contratos de construcción, certificados mensuales de avance físico y acopio de materiales.', keywords: ['contratistas', 'certificados', 'avance', 'acopio', 'construccion', 'obra'], allowedRoles: LEADERSHIP_ROLES },

  // 115) Estacionamiento, Accesos Vehiculares y Movilidad
  { id: 'est_cocheras_abonos', areaId: 'area_estacionamiento_movilidad', title: 'Cocheras, Abonos & Estacionamiento Matchday', shortTitle: 'Cocheras & Abonos', description: 'Asignación de plazas, bicicleteros QR, sectores VIP matchday y abonos mensuales en ARS$.', keywords: ['estacionamiento', 'parking', 'cochera', 'abonos', 'patente', 'matchday'], allowedRoles: ALL_ROLES },
  { id: 'est_accesos_patentes_flujo', areaId: 'area_estacionamiento_movilidad', title: 'Control de Patentes, Proveedores & Cargas', shortTitle: 'Accesos & Cargas', description: 'Registro horario de ingresos/egresos vehiculares, proveedores, ambulancias y dársenas de descarga.', keywords: ['patentes', 'accesos', 'proveedores', 'cargas', 'porton', 'vehiculos'], allowedRoles: STAFF_ROLES },

  // 116) Calistenia, Parkour y Carreras de Obstáculos (OCR)
  { id: 'cal_barras_progresiones', areaId: 'area_calistenia_parkour_ocr', title: 'Parque de Calistenia, Skills & Progresiones', shortTitle: 'Calistenia Skills', description: 'Niveles de muscle-up, front lever, planche, lastre en kg y cálculo de fuerza relativa 1RM.', keywords: ['calistenia', 'street workout', 'barras', 'muscle up', 'front lever', 'lastre'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'cal_parkour_ocr_circuitos', areaId: 'area_calistenia_parkour_ocr', title: 'Circuitos Parkour, OCR & Pruebas de Obstáculos', shortTitle: 'Parkour & OCR', description: 'Tiempos parciales por obstáculo, inspección de muros/cuerdas y penalizaciones burpees.', keywords: ['parkour', 'ocr', 'obstaculos', 'circuitos', 'muros', 'burpees'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 117) Ludoteca Deportiva y Guardería para Familias
  { id: 'lud_turnos_sala_juegos', areaId: 'area_ludoteca_guarderia_infantil', title: 'Turnos de Ludoteca, Cupos por Edad & Check-In', shortTitle: 'Turnos Ludoteca', description: 'Reserva mientras los padres entrenan, control de ratio cuidador/niño y pulsera QR identificatoria.', keywords: ['ludoteca', 'guarderia', 'niños', 'familias', 'turnos', 'check-in'], allowedRoles: CLUB_FAMILY_ROLES },
  { id: 'lud_retiro_seguridad_talleres', areaId: 'area_ludoteca_guarderia_infantil', title: 'Retiro Autorizado, Alergias & Talleres Lúdicos', shortTitle: 'Retiro & Talleres', description: 'Personas autorizadas con DNI, alertas de alergias y agenda de actividades infantiles seguras.', keywords: ['retiro', 'dni', 'alergias', 'talleres', 'guarderia', 'seguridad'], allowedRoles: CLUB_FAMILY_ROLES },

  // 118) Radio del Club, Podcast y Biblioteca Deportiva
  { id: 'rad_radio_podcast_cabina', areaId: 'area_radio_podcast_editorial', title: 'Cabina de Radio, Podcasts & Grilla de Episodios', shortTitle: 'Radio & Podcast', description: 'Programas en vivo, episodios grabados, guiones, invitados, patrocinios y métricas de escucha.', keywords: ['radio', 'podcast', 'episodios', 'cabina', 'audio', 'entrevistas'], allowedRoles: ALL_ROLES },
  { id: 'rad_biblioteca_hemeroteca', areaId: 'area_radio_podcast_editorial', title: 'Biblioteca Deportiva, Revistas & Hemeroteca', shortTitle: 'Biblioteca Club', description: 'Catálogo de libros técnicos, revistas históricas del club, préstamos a socios y archivo digital.', keywords: ['biblioteca', 'hemeroteca', 'libros', 'revistas', 'prestamos', 'archivo'], allowedRoles: ALL_ROLES },

  // 119) Elecciones, Padrón Electoral y Asambleas
  { id: 'ele_padron_mesas_junta', areaId: 'area_elecciones_padron_societario', title: 'Junta Electoral, Padrón Habilitado & Mesas', shortTitle: 'Padrón & Mesas', description: 'Verificación de antigüedad y cuota al día, padrón provisorio/definitivo, impugnaciones y mesas.', keywords: ['elecciones', 'padron', 'junta electoral', 'mesas', 'quorum', 'socios'], allowedRoles: LEADERSHIP_ROLES },
  { id: 'ele_listas_escrutinio_actas', areaId: 'area_elecciones_padron_societario', title: 'Listas Oficializadas, Boletas & Escrutinio', shortTitle: 'Listas & Escrutinio', description: 'Avales, oficialización de listas, fiscales por mesa, escrutinio provisorio/definitivo y actas.', keywords: ['listas', 'avales', 'boletas', 'fiscales', 'escrutinio', 'actas'], allowedRoles: LEADERSHIP_ROLES },

  // 120) Buceo Deportivo, Apnea y Actividades Subacuáticas
  { id: 'buc_equipos_compresor_tanques', areaId: 'area_buceo_actividades_subacuaticas', title: 'Compresor, Cilindros & Bitácora de Equipos', shortTitle: 'Compresor & Tanques', description: 'Carga de aire/nitrox, pruebas hidráulicas, reguladores, chalecos BCD y vencimientos.', keywords: ['buceo', 'compresor', 'tanques', 'nitrox', 'cilindros', 'hidraulica'], allowedRoles: PRACTICE_MEMBER_ROLES },
  { id: 'buc_salidas_tablas_certificaciones', areaId: 'area_buceo_actividades_subacuaticas', title: 'Certificaciones, Bitácora de Inmersiones & Seguridad', shortTitle: 'Inmersiones & Apnea', description: 'Niveles Open Water/Rescue, profundidades, apnea, consumo SAC y plan de emergencia.', keywords: ['inmersiones', 'apnea', 'open water', 'sac', 'certificaciones', 'buceo'], allowedRoles: PRACTICE_MEMBER_ROLES },

  // 121) Gimnasio
  { id: 'gim_pro_panel', areaId: 'area_gimnasio_hub', title: 'Panel Principal de Gimnasio', shortTitle: 'Panel Gimnasio', description: 'Tablero visual con tarjetas de acceso a los 8 módulos del área de Gimnasio y flujo conectado.', keywords: ['gimnasio', 'panel', 'fitness', 'entrenamiento', 'musculacion'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_planificaciones', areaId: 'area_gimnasio_hub', title: 'Planificaciones de Entrenamiento', shortTitle: 'Planificaciones', description: 'Creación, edición, duplicación y asignación de planificaciones por objetivos, nivel y días.', keywords: ['gimnasio', 'planificaciones', 'objetivos', 'nivel', 'semanal'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_alumnos', areaId: 'area_gimnasio_hub', title: 'Gestión de Alumnos de Gimnasio', shortTitle: 'Alumnos', description: 'Registro de alumnos, datos personales y deportivos, asignaciones, historial y progreso.', keywords: ['gimnasio', 'alumnos', 'socios', 'deportistas', 'ficha'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_ejercicios', areaId: 'area_gimnasio_hub', title: 'Biblioteca de Ejercicios (Media & GIF)', shortTitle: 'Ejercicios', description: 'Catálogo por grupo muscular, músculos primarios/secundarios, equipamiento e importación de imágenes, videos y GIF.', keywords: ['gimnasio', 'ejercicios', 'gif', 'video', 'musculos', 'biblioteca'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_rutinas', areaId: 'area_gimnasio_hub', title: 'Rutinas Personalizadas & Plantillas', shortTitle: 'Rutinas', description: 'Organización por día con series, repeticiones, carga y descansos. Duplicación y plantillas reutilizables.', keywords: ['gimnasio', 'rutinas', 'plantillas', 'series', 'repeticiones'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_categorias', areaId: 'area_gimnasio_hub', title: 'Categorías y Subcategorías de Gimnasio', shortTitle: 'Categorías', description: 'Musculación, Hipertrofia, Fuerza, Resistencia, Funcional, Cardio, Pérdida de peso y Personalizado.', keywords: ['gimnasio', 'categorias', 'subcategorias', 'hipertrofia', 'fuerza'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_progreso', areaId: 'area_gimnasio_hub', title: 'Seguimiento y Progreso Corporal', shortTitle: 'Progreso', description: 'Peso corporal, medidas, cargas, marcas personales y gráficos de evolución por alumno.', keywords: ['gimnasio', 'progreso', 'medidas', 'peso', 'marcas', 'graficos'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_calendario', areaId: 'area_gimnasio_hub', title: 'Calendario de Sesiones de Gimnasio', shortTitle: 'Calendario', description: 'Agenda diaria, semanal y mensual de entrenamientos y rutinas asignadas.', keywords: ['gimnasio', 'calendario', 'sesiones', 'agenda', 'turnos'], allowedRoles: ALL_ROLES },
  { id: 'gim_pro_informes', areaId: 'area_gimnasio_hub', title: 'Informes y Estadísticas de Gimnasio', shortTitle: 'Informes', description: 'Reportes de alumnos activos, planificaciones, rutinas, evolución y exportación CSV/PDF.', keywords: ['gimnasio', 'informes', 'reportes', 'estadisticas', 'pdf', 'csv'], allowedRoles: ALL_ROLES },
];

export function getRoleQuickNodes(role: SportProRole): string[] {
  if (role === 'Superadmin') {
    return ['dashboard', 'administracion_institucional', 'personas', 'entrenamientos', 'generador_rutinas', 'tactica', 'evaluaciones', 'gimnasio', 'partidos', 'finanzas', 'personalizacion'];
  }
  if (LEADERSHIP_ROLES.includes(role)) {
    return ['dashboard', 'administracion_institucional', 'personas', 'entrenamientos', 'tactica', 'gimnasio', 'check_in_facial_rfid', 'partidos', 'finanzas', 'asistencia', 'personalizacion'];
  }
  if (COACH_ROLES.includes(role)) {
    return ['dashboard', 'personas', 'entrenamientos', 'generador_rutinas', 'tactica', 'videolab', 'evaluaciones', 'partidos', 'asistencia', 'personalizacion'];
  }
  if (HEALTH_ROLES.includes(role)) {
    return ['dashboard', 'personas', 'ficha_medica', 'kinesiologia_rtp', 'nutricion', 'recuperacion_wellness', 'objetivos_habitos', 'evaluaciones', 'calendario', 'personalizacion'];
  }
  if (role === 'Alumno') {
    return [
      'dashboard',
      'est_horario_cursada_apuntes_aula',
      'est_certificados_alumno_constancias',
      'mem_saldo_creditos_packs_clases',
      'mem_diario_entrenamiento_cargas',
      'mem_mis_clases_canchas_checkin',
      'mem_tracker_agua_comidas_diario',
      'mem_desafios_mensuales_insignias',
      'calendario',
      'portal_deportista',
    ];
  }
  if (role === 'Cliente') {
    return [
      'dashboard',
      'mem_mis_clases_canchas_checkin',
      'mem_mis_cuotas_comprobantes_ars',
      'mem_diario_entrenamiento_cargas',
      'mem_temporizador_tabata_emom_amrap',
      'mem_tracker_agua_comidas_diario',
      'mem_cupones_comercios_adheridos',
      'mem_saldo_creditos_packs_clases',
      'billetera_virtual',
      'turnos',
    ];
  }
  if (role === 'Atleta/Deportista') {
    return [
      'dashboard',
      'portal_deportista',
      'mem_diario_entrenamiento_cargas',
      'mem_calculadora_rm_ritmos_zonas',
      'mem_check_bienestar_sueno_energia',
      'mem_mi_planilla_minutos_goles',
      'mem_mis_clases_canchas_checkin',
      'mem_control_km_zapatillas_botines',
      'mem_aviso_llegada_tarde_inasistencia',
      'calendario',
    ];
  }
  return [
    'dashboard',
    'mem_checklist_primer_dia_maquinas',
    'mem_mis_clases_canchas_checkin',
    'mem_mis_cuotas_comprobantes_ars',
    'mem_rutinas_sin_equipo_viaje',
    'mem_temporizador_tabata_emom_amrap',
    'mem_cupones_comercios_adheridos',
    'mem_solicitudes_certificados_cambio',
    'turnos',
    'calendario',
  ];
}

export const DEFAULT_INSTITUTIONS: Institution[] = [];

export const EMERGENCY_PROTOCOLS: Record<
  EmergencyType,
  {
    severity: 'Crítica' | 'Alta' | 'Moderada';
    bpmMetronome?: number;
    steps: string[];
  }
> = {
  'Paro cardíaco / RCP': {
    severity: 'Crítica',
    bpmMetronome: 110,
    steps: [
      'Verificar seguridad de la escena y comprobar consciencia/respiración (máx. 10s).',
      'Activar llamado inmediato al 112 / 107 y solicitar el DEA (Desfibrilador) más cercano.',
      'Iniciar compresiones torácicas continuas al centro del pecho siguiendo el metrónomo a 110 LPM (5-6 cm de profundidad).',
      'Encender el DEA apenas llegue, colocar parches y seguir instrucciones de descarga sin demora.',
      'Relevar al reanimador cada 2 minutos para mantener calidad de compresión.',
    ],
  },
  'Traumatismo / Hemorragia': {
    severity: 'Crítica',
    steps: [
      'Colocarse guantes de bioseguridad y evitar mover cuello/columna si hubo impacto de alta energía.',
      'Aplicar presión directa firme y sostenida sobre la herida con gasa estéril.',
      'Si la hemorragia en extremidad no cede, aplicar torniquete proximal anotando la hora exacta.',
      'Mantener al deportista abrigado y monitorear consciencia hasta la llegada de la ambulancia.',
    ],
  },
  'Incendio / Humo': {
    severity: 'Crítica',
    steps: [
      'Activar pulsador de incendio y cortar suministro eléctrico/gas del sector afectado.',
      'Evacuar ordenadamente por salidas de emergencia hacia el Punto de Encuentro Norte.',
      'No utilizar ascensores; desplazarse agachado si hay humo denso.',
      'Realizar conteo de presentes por lista de asistencia del turno.',
    ],
  },
  'Tormenta eléctrica': {
    severity: 'Alta',
    steps: [
      'Suspender inmediatamente toda actividad en canchas abiertas, pistas y piletas.',
      'Refugiar a planteles y familias dentro de vestuarios o edificio principal lejos de aberturas.',
      'Desconectar equipamiento electrónico exterior y torres de iluminación portátiles.',
      'Esperar al menos 30 minutos tras el último trueno antes de reanudar.',
    ],
  },
  'Fuga de gas / Químicos': {
    severity: 'Crítica',
    steps: [
      'No accionar interruptores eléctricos ni generar chispas en la zona.',
      'Abrir puertas y ventanas para ventilación cruzada si es seguro hacerlo.',
      'Evacuar sala de máquinas / calderas / piscina y cerrar válvula maestra.',
      'Notificar a bomberos (080 / 100) y aislar un perímetro mínimo de 50 metros.',
    ],
  },
  'Ahogamiento / Piscina': {
    severity: 'Crítica',
    steps: [
      'Guardavidas ejecuta rescate acuático seguro y extracción con tabla espinal si aplica.',
      'Evaluar vía aérea y respiración; administrar 5 ventilaciones de rescate iniciales si no respira.',
      'Iniciar RCP 30:2 si no hay respuesta y activar DEA (secando previamente el tórax).',
      'Mantener control térmico y esperar traslado médico de urgencia.',
    ],
  },
  'Golpe de calor': {
    severity: 'Alta',
    steps: [
      'Retirar al atleta del sol/calor a zona sombreada o climatizada.',
      'Retirar indumentaria excesiva y aplicar enfriamiento activo (toallas frías en cuello, axilas e ingles).',
      'Hidratar con agua fresca o sales de rehidratación SOLO si está lúcido.',
      'Si presenta confusión o síncope, activar traslado médico inmediato.',
    ],
  },
  'Seguridad / Intrusión': {
    severity: 'Alta',
    steps: [
      'Asegurar accesos principales, molinetes y vestuarios juveniles.',
      'Guiar a menores y socios hacia zonas internas resguardadas sin confrontación directa.',
      'Contactar a policía / seguridad privada y registrar descripción en Bitácora.',
      'Esperar confirmación oficial de autoridades antes de liberar accesos.',
    ],
  },
  'Emergencia general (PAS)': {
    severity: 'Moderada',
    steps: [
      'PROTEGER: Señalizar el área y asegurar la integridad de deportistas y staff.',
      'AVISAR: Confirmar ubicación exacta, cantidad de afectados y estado al 112 / 107.',
      'SOCORRER: Asistir con primeros auxilios básicos sin movilizar innecesariamente.',
      'Documentar en el Informe Posterior (PIR) una vez cerrado el incidente.',
    ],
  },
};

// 340+ Configurable Rubros & Universal Operations Catalog
const RUBRO_SECTORS = [
  'Fútbol Profesional', 'Fútbol Formativo', 'Gimnasio CrossFit', 'Gimnasio Musculación',
  'Academia de Tenis', 'Complejo de Pádel', 'Natatorio & Aquagym', 'Básquetbol',
  'Rugby Club', 'Hockey sobre Césped', 'Voleibol', 'Artes Marciales & MMA',
  'Boxeo Olímpico', 'Atletismo & Running', 'Ciclismo Indoor & Ruta', 'Pilates & Yoga Studio',
  'Rehabilitación & Kinesiología', 'Centro de Alto Rendimiento', 'Escuelita Multideporte',
  'Handball', 'Golf & Driving Range', 'Gimnasia Artística', 'Patín Carrera & Artístico',
  'Remo & Deportes Náuticos',
];

const GESTION_CATEGORIES = [
  { cat: 'Admisión y Socios', prefix: 'Gestión de alta, legajo y credencial para', moduleId: 'inscripcion_integral' },
  { cat: 'Control Operativo', prefix: 'Verificación de presentismo y cupos en', moduleId: 'asistencia' },
  { cat: 'Planificación Técnica', prefix: 'Programación de microciclo y cargas de', moduleId: 'planificaciones' },
  { cat: 'Salud y Evaluación', prefix: 'Control de apto médico y batería física en', moduleId: 'ficha_medica' },
  { cat: 'Tesorería ARS$', prefix: 'Emisión de cuota, beca y comprobante para', moduleId: 'finanzas' },
  { cat: 'Infraestructura y Smart QR', prefix: 'Inspección, mantenimiento y QR de sala en', moduleId: 'smart_gym' },
  { cat: 'Competición y Reglamento', prefix: 'Habilitación de lista de buena fe y actas de', moduleId: 'competencias' },
  { cat: 'Logística y Equipamiento', prefix: 'Asignación de indumentaria, lockers y kit de', moduleId: 'equipaciones_kit' },
  { cat: 'Comunicación y Familias', prefix: 'Autorización digital y circular oficial para', moduleId: 'portal_familias' },
  { cat: 'Gobernanza y Auditoría', prefix: 'Acta certificada, seguro y resguardo documental de', moduleId: 'suite_institucional' },
  { cat: 'Analítica y GPS', prefix: 'Reporte comparativo de carga aguda/crónica en', moduleId: 'telemetria_gps' },
  { cat: 'Seguridad y Protocolos', prefix: 'Simulacro, brigada y punto de encuentro en', moduleId: 'emergencias' },
  { cat: 'Tienda y Cantina POS', prefix: 'Gestión de stock, entradas y turno de caja en', moduleId: 'bufet_cantina' },
  { cat: 'Capacitación y VideoLab', prefix: 'Etiquetado táctico y aula virtual para', moduleId: 'videolab' },
  { cat: 'Nutrición y Wellness', prefix: 'Seguimiento de hidratación, sueño y macros en', moduleId: 'nutricion' },
];

export interface UniversalGestionItem {
  code: string;
  title: string;
  category: string;
  sector: string;
  targetModuleId: string;
  sla: string;
}

export const UNIVERSAL_GESTIONES: UniversalGestionItem[] = (() => {
  const items: UniversalGestionItem[] = [];
  let seq = 1;
  for (const sector of RUBRO_SECTORS) {
    for (const tpl of GESTION_CATEGORIES) {
      items.push({
        code: `GES-${String(seq).padStart(3, '0')}`,
        title: `${tpl.prefix} ${sector}`,
        category: tpl.cat,
        sector,
        targetModuleId: tpl.moduleId,
        sla: seq % 3 === 0 ? 'Inmediato' : seq % 2 === 0 ? '24h' : '48h',
      });
      seq += 1;
    }
  }
  return items; // 24 * 15 = 360 configurable operational gestiones!
})();

export const INITIAL_MODULE_ITEMS: ModuleItem[] = [];
