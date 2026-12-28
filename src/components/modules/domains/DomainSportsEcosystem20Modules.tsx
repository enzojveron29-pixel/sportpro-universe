import React, { useEffect, useState } from 'react';
import {
  Calculator,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Target,
  Timer,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  DomainTemplateShell,
  UnifiedDomainRecord,
  UnifiedModuleSpec,
} from '../shared/DomainTemplateViews';
import { formatARS, useScopedState } from './domainUtils';

export type EcosystemModuleSpec = UnifiedModuleSpec;

export const ECOSYSTEM_20_SPECS: Record<string, EcosystemModuleSpec> = {
  // Área 45: Motor & Karting
  mot_boxes_telemetria_vueltas: {
    layout: 'kanban_lanes',
    accent: 'rose',
    areaLabel: 'Área 45 · Automovilismo & Karting',
    title: 'Boxes, Cronometraje de Vueltas & Telemetría',
    subtitle: 'Control de boxes por tanda, tiempos de transponder y setup de chasis/neumáticos',
    primaryLabel: 'Piloto / Kart',
    primaryPlaceholder: 'Ej: L. Pereyra · Kart 125cc #14',
    secondaryLabel: 'Box / Setup',
    secondaryPlaceholder: 'Ej: Box 04 · Relación 11/78 · 10 PSI',
    metricLabel: 'Mejor Vuelta (seg)',
    metricUnit: 's',
    defaultMetric: 48,
    statuses: ['En Tanda', 'Best Lap OK', 'En Boxes'],
    presets: ['Tanda Clasificación', 'Parque Cerrado', 'Cambio Neumáticos', 'Control Transponder'],
    checklist: ['Transponder cargado y asignado', 'Presión de neumáticos verificada', 'Pista habilitada por Comisario'],
    ctaLabel: 'Registrar Tanda',
  },
  mot_seguridad_cascos_licencias: {
    layout: 'checklist_onboarding',
    accent: 'amber',
    areaLabel: 'Área 45 · Automovilismo & Karting',
    title: 'Licencias Médicas, Cascos & Verificación Técnica',
    subtitle: 'Homologación de cascos, buzos ignífugos, revisión previa de frenos y peso mínimo',
    primaryLabel: 'Piloto / Licencia',
    primaryPlaceholder: 'Ej: M. Quiroga · Lic. CDA #4412',
    secondaryLabel: 'Casco / Inspección',
    secondaryPlaceholder: 'Ej: Snell SA2020 · Peso 162 kg OK',
    metricLabel: 'Peso Verificado (kg)',
    metricUnit: 'kg',
    defaultMetric: 162,
    statuses: ['Habilitado', 'Revisión Técnica', 'Observado'],
    presets: ['Apto Médico Vigente', 'Buzo Ignífugo OK', 'Cortacorriente OK', 'Precinto Motor'],
    checklist: ['Casco homologado sin golpes', 'Licencia médica deportiva al día', 'Frenos y cortacorriente aprobados'],
    ctaLabel: 'Validar Verificación',
  },

  // Área 46: Escalada & Montañismo
  esc_muros_rutas_boulder: {
    layout: 'matrix_grid',
    accent: 'emerald',
    areaLabel: 'Área 46 · Escalada & Montañismo',
    title: 'Sectores de Muro, Rutas por Grado & Presas',
    subtitle: 'Mapa de vías y bloques V0–V12, route setting y proyectos activos por sector',
    primaryLabel: 'Sector / Ruta',
    primaryPlaceholder: 'Ej: Desplome Norte · Bloque Azul',
    secondaryLabel: 'Grado / Route Setter',
    secondaryPlaceholder: 'Ej: V5 / 6c+ · Setter: J. Sosa',
    metricLabel: 'Encadenes Logrados',
    metricUnit: 'pegues',
    defaultMetric: 12,
    statuses: ['Activa', 'Mantenimiento', 'Rotación'],
    presets: ['Boulder V3–V6', 'Vía Top-Rope 6a', 'Lavado de Presas', 'Desequipe Mensual'],
    checklist: ['Presas firmes sin giro', 'Colchonetas sin huecos', 'Cartel de grado visible'],
    matrixSlots: ['Placa V0–V2', 'Muro V3–V4', 'Desplome V5–V6', 'Techo V7–V8', 'Top-Rope', 'Autoasegurador'],
    ctaLabel: 'Agregar Vía/Bloque',
  },
  esc_arnes_cuerdas_salidas: {
    layout: 'split_inspector',
    accent: 'teal',
    areaLabel: 'Área 46 · Escalada & Montañismo',
    title: 'Arneses, Cuerdas Dinámicas & Salidas a Roca',
    subtitle: 'Trazabilidad EPI de cuerdas y mosquetones, aseguradores y hojas de ruta en montaña',
    primaryLabel: 'Equipo / Salida',
    primaryPlaceholder: 'Ej: Cuerda 60m #03 · Salida Sierra',
    secondaryLabel: 'Responsable / Estado EPI',
    secondaryPlaceholder: 'Ej: Guía A. Luna · 18 caídas factor 1',
    metricLabel: 'Participantes / Piezas',
    metricUnit: 'items',
    defaultMetric: 8,
    statuses: ['Apto Seguro', 'Cuarentena EPI', 'Retirado'],
    presets: ['Check Arnés & Grigri', 'Control Cuerda 60m', 'Permiso Menores Roca', 'Parte Clima OK'],
    checklist: ['Costuras de arnés sin desgaste', 'Freno asistido verificado', 'Botiquín y radio cargados'],
    ctaLabel: 'Registrar EPI / Salida',
  },

  // Área 47: Patinaje & Hockey sobre Ruedas
  patin_pista_coreografias_ruedas: {
    layout: 'timeline_schedule',
    accent: 'violet',
    areaLabel: 'Área 47 · Patinaje & Hockey Ruedas',
    title: 'Pista de Patín, Coreografías, Ruedas & Rulemanes',
    subtitle: 'Turnos cronológicos de pista por nivel, pistas musicales y dureza de ruedas',
    primaryLabel: 'Patinador / Grupo',
    primaryPlaceholder: 'Ej: S. Benítez · Libre Nivel B',
    secondaryLabel: 'Coreografía / Ruedas',
    secondaryPlaceholder: 'Ej: Tango 02:45 · Ruedas 92A / ABEC-7',
    metricLabel: 'Duración Pista (seg)',
    metricUnit: 's',
    defaultMetric: 165,
    statuses: ['En Pista', 'Música Lista', 'Ajuste Mecánico'],
    presets: ['Pasada con Música', 'Limpieza Rulemanes', 'Control Frenos', 'Turno Parqué'],
    checklist: ['Pista limpia y seca', 'Archivo MP3 validado en consola', 'Tuercas de ejes ajustadas'],
    ctaLabel: 'Agendar Turno Pista',
  },
  patin_torneos_vestuario_jueces: {
    layout: 'comparison_table',
    accent: 'indigo',
    areaLabel: 'Área 47 · Patinaje & Hockey Ruedas',
    title: 'Mallas Oficiales, Mesas de Examen & Puntuación',
    subtitle: 'Planilla comparativa de puntajes técnicos/artísticos y control de mallas',
    primaryLabel: 'Patinador / Categoría',
    primaryPlaceholder: 'Ej: V. Castro · Infantil Nacional',
    secondaryLabel: 'Prueba / Malla',
    secondaryPlaceholder: 'Ej: Axel + Combinado · Malla Azul #12',
    metricLabel: 'Puntaje Simulacro',
    metricUnit: 'pts',
    defaultMetric: 28,
    statuses: ['Aprobado Mesa', 'En Revisión', 'Ensayo'],
    presets: ['Simulacro Examen', 'Revisión Malla', 'Deducción Técnica', 'Acta Jueces'],
    checklist: ['Música dentro del límite reglamentario', 'Vestuario acorde a reglamento', 'Devolución de jueces cargada'],
    ctaLabel: 'Cargar Puntaje',
  },

  // Área 48: Gimnasia Artística, Rítmica y Acrobacia
  gim_aparatos_progresiones: {
    layout: 'matrix_grid',
    accent: 'cyan',
    areaLabel: 'Área 48 · Gimnasia & Acrobacia',
    title: 'Aparatos Olímpicos, Foso de Espuma & Progresiones',
    subtitle: 'Rotación por viga, paralelas, suelo y salto con progresiones seguras en foso',
    primaryLabel: 'Aparato / Grupo',
    primaryPlaceholder: 'Ej: Viga + Foso · Nivel 4',
    secondaryLabel: 'Progresión / Colchoneta',
    secondaryPlaceholder: 'Ej: Mortal atrás c/ spot + colchón 30cm',
    metricLabel: 'Cupo Activo',
    metricUnit: 'gimn.',
    defaultMetric: 12,
    statuses: ['Rotación OK', 'Con Asistencia', 'Mantenimiento'],
    presets: ['Circuito Viga/Suelo', 'Salto al Foso', 'Trampolín Tumbling', 'Check Colchonetas'],
    checklist: ['Tensión de cables y tensores OK', 'Magnesio y colchonetas ubicadas', 'Profe supervisor en estación'],
    matrixSlots: ['Suelo Tapiz', 'Salto / Potro', 'Viga Equilibrio', 'Barras Paralelas', 'Anillas', 'Foso Espuma'],
    ctaLabel: 'Asignar Aparato',
  },
  gim_series_codigos_puntaje: {
    layout: 'split_inspector',
    accent: 'rose',
    areaLabel: 'Área 48 · Gimnasia & Acrobacia',
    title: 'Armado de Series, Códigos de Puntaje & Música',
    subtitle: 'Nota de partida D + ejecución E, deducciones técnicas y edición de pistas',
    primaryLabel: 'Gimnasta / Serie',
    primaryPlaceholder: 'Ej: M. Ibáñez · Suelo Juvenil',
    secondaryLabel: 'Nota D + Ejecución E',
    secondaryPlaceholder: 'Ej: D 4.60 + E 8.45 · Música 01:28',
    metricLabel: 'Nota Final (décimas)',
    metricUnit: 'pts',
    defaultMetric: 13,
    statuses: ['Serie Validada', 'Ajuste Dificultad', 'Borrador'],
    presets: ['Nota D + E', 'Pista Musical 90s', 'Bono Conexión', 'Deducción Salida'],
    checklist: ['Elementos obligatorios cubiertos', 'Duración musical exacta', 'Sin elementos repetidos'],
    ctaLabel: 'Guardar Serie',
  },

  // Área 49: Halterofilia, Powerlifting y Cross-Training
  hal_tarimas_calculo_rm: {
    layout: 'interactive_calculator',
    accent: 'rose',
    areaLabel: 'Área 49 · Halterofilia & Fuerza',
    title: 'Tarimas Olímpicas, Topes de Barra & Progresión 1RM',
    subtitle: 'Calculadora de discos y porcentajes 1RM junto a reserva de tarimas olímpicas',
    primaryLabel: 'Levantador / Tarima',
    primaryPlaceholder: 'Ej: Tarima 02 · Snatch 80% 1RM',
    secondaryLabel: 'Bloque de Porcentajes',
    secondaryPlaceholder: 'Ej: 1RM 100kg · 5x3 @ 80kg',
    metricLabel: 'Carga 1RM (kg)',
    metricUnit: 'kg',
    defaultMetric: 100,
    statuses: ['En Tarima', 'PR Confirmado', 'Descarga'],
    presets: ['Snatch 80%', 'Clean & Jerk 85%', 'Sentadilla 5x5', 'Peso Muerto 90%'],
    checklist: ['Collares de seguridad colocados', 'Plataforma seca y despejada', 'Discos calibrados por lado'],
    ctaLabel: 'Guardar Bloque 1RM',
  },
  hal_competencias_jueces_prs: {
    layout: 'comparison_table',
    accent: 'amber',
    areaLabel: 'Área 49 · Halterofilia & Fuerza',
    title: 'Torneos Internos, Jueces de Validez & Tablero PR',
    subtitle: 'Intentos 1/2/3 en tarima, luces blancas/rojas y marcas totales por categoría',
    primaryLabel: 'Atleta / Categoría Peso',
    primaryPlaceholder: 'Ej: T. Morales · Cat. -81kg',
    secondaryLabel: 'Intentos / Luces Jueces',
    secondaryPlaceholder: 'Ej: 105 / 110 / 114 kg · 3 Blancas OK',
    metricLabel: 'Total Olímpico (kg)',
    metricUnit: 'kg',
    defaultMetric: 215,
    statuses: ['Válido 3 Blancas', 'Nulo Técnico', 'Nuevo Récord PR'],
    presets: ['Intento 1 Apertura', 'Intento 3 Récord', 'Benchmark Fran', 'Pesaje Oficial'],
    checklist: ['Pesaje oficial verificado', 'Jueces de cabecera listos', 'Orden de barra actualizado'],
    ctaLabel: 'Registrar Levantamiento',
  },

  // Área 50: Esgrima, Tiro Deportivo y Pentatlón
  esg_pedanas_armas_armeria: {
    layout: 'kanban_lanes',
    accent: 'sky',
    areaLabel: 'Área 50 · Esgrima & Tiro',
    title: 'Pedanas Electrificadas, Armería & Test de Armas',
    subtitle: 'Control de peso/muelle en florete, espada y sable y flujo de mantenimiento en armería',
    primaryLabel: 'Arma / Pedana',
    primaryPlaceholder: 'Ej: Espada Eléctrica #07 · Pedana 1',
    secondaryLabel: 'Test Muelle / Pasa-cable',
    secondaryPlaceholder: 'Ej: Test 750g OK · Pasacable revisado',
    metricLabel: 'Equipos Aptos',
    metricUnit: 'armas',
    defaultMetric: 6,
    statuses: ['Apta Pedana', 'En Armería', 'Baja/Repuesto'],
    presets: ['Test Peso 750g', 'Revisión Careta 1600N', 'Préstamo Pasacable', 'Calibrar Pista'],
    checklist: ['Resorte punta supera peso mínimo', 'Aislación punta verificada', 'Careta y peto reglamentario OK'],
    ctaLabel: 'Registrar Arma',
  },
  esg_poules_asaltos_eliminacion: {
    layout: 'matrix_grid',
    accent: 'indigo',
    areaLabel: 'Área 50 · Esgrima & Tiro',
    title: 'Poules Clasificatorias, Asaltos a 15 Tocados & Cuadros',
    subtitle: 'Tanteador en vivo de asaltos, poules clasificatorias y cruces de eliminación',
    primaryLabel: 'Asalto / Poule',
    primaryPlaceholder: 'Ej: Poule A · Florete Cadetes',
    secondaryLabel: 'Marcador V/D / Tocados',
    secondaryPlaceholder: 'Ej: 5-3 · Índice +4 · Pasa a Tabla 16',
    metricLabel: 'Tocados Dados',
    metricUnit: 'toc.',
    defaultMetric: 15,
    statuses: ['Clasificado', 'En Asalto', 'Eliminado'],
    presets: ['Poule a 5 Tocados', 'Tabla 16 a 15 Toc.', 'Semifinal Directa', 'Acta Árbitro'],
    checklist: ['Pista conectada y sin falsos toques', 'Tarjetas amarilla/roja registradas', 'Firmas de tiradores al pie'],
    matrixSlots: ['Pedana 1', 'Pedana 2', 'Pedana 3', 'Poule A', 'Poule B', 'Tabla Final'],
    ctaLabel: 'Cargar Asalto',
  },

  // Área 51: Vóleibol Indoor, Beach Vóley y Arena
  vol_rotaciones_recepcion_set: {
    layout: 'matrix_grid',
    accent: 'emerald',
    areaLabel: 'Área 51 · Vóleibol & Beach',
    title: 'Rotaciones K1/K2, Estadística de Recepción & Bloqueo',
    subtitle: 'Selector interactivo de las 6 zonas de cancha, rotaciones K1/K2 y tanteador por set',
    primaryLabel: 'Set / Rotación',
    primaryPlaceholder: 'Ej: Set 2 · Rotación P1 (Armador atrás)',
    secondaryLabel: 'Recepción ++ / Bloqueos',
    secondaryPlaceholder: 'Ej: 62% Positiva · 4 Bloqueos punto',
    metricLabel: 'Puntos del Set',
    metricUnit: 'pts',
    defaultMetric: 25,
    statuses: ['Set Ganado', 'En Juego', 'Tiempo Técnico'],
    presets: ['Rotación K1', 'Contraataque K2', 'Recepción ++', 'Cambio Líbero'],
    checklist: ['Orden de rotación coincide con planilla', 'Señas de bloqueo comunicadas', 'Saque dirigido confirmado'],
    matrixSlots: ['Zona IV (Punta Izq)', 'Zona III (Central)', 'Zona II (Opuesto)', 'Zona V (Def. Izq)', 'Zona VI (Líbero)', 'Zona I (Saque)'],
    ctaLabel: 'Registrar Rotación',
  },
  vol_arena_canchas_circuitos: {
    layout: 'timeline_schedule',
    accent: 'amber',
    areaLabel: 'Área 51 · Vóleibol & Beach',
    title: 'Canchas de Arena, Duplas Beach & Circuitos de Verano',
    subtitle: 'Agenda horaria de canchas de arena, partidos de duplas y mantenimiento de red/riego',
    primaryLabel: 'Dupla / Cancha Arena',
    primaryPlaceholder: 'Ej: Dupla Ruiz/Paz · Cancha Arena 1',
    secondaryLabel: 'Etapa / Mantenimiento Arena',
    secondaryPlaceholder: 'Ej: 18:00hs · Rastrillado y riego previo',
    metricLabel: 'Cupos Duplas',
    metricUnit: 'duplas',
    defaultMetric: 8,
    statuses: ['Confirmada', 'En Cancha', 'Rastrillado'],
    presets: ['Fecha Verano 2v2', 'Riego & Rastrillado', 'Tensión Red 2.43m', 'Cuadro Doble Elim.'],
    checklist: ['Cintas delimitadoras clavadas', 'Arena húmeda y nivelada', 'Altura de red regulada'],
    ctaLabel: 'Agendar Arena',
  },

  // Área 52: Rugby, Scrum Seguro y Gestión de Tercer Tiempo
  rug_scrum_tackle_concussion: {
    layout: 'checklist_onboarding',
    accent: 'rose',
    areaLabel: 'Área 52 · Rugby & Scrum Seguro',
    title: 'Acreditación Primeras Líneas, Scrum Seguro & HIA',
    subtitle: 'Pasaporte de primera línea habilitada, técnica de tackle y protocolo de conmoción HIA',
    primaryLabel: 'Jugador / División',
    primaryPlaceholder: 'Ej: F. Méndez · M19 Pilar Izquierdo',
    secondaryLabel: 'Evaluación / Protocolo',
    secondaryPlaceholder: 'Ej: Certificado World Rugby OK · Sin síntomas',
    metricLabel: 'Días Gradual Return',
    metricUnit: 'días',
    defaultMetric: 14,
    statuses: ['Apto Contacto', 'Protocolo HIA', 'Solo Sin Contacto'],
    presets: ['Acreditación 1ra Línea', 'Taller Tackle Bajo', 'Protocolo HIA Rojo', 'Alta Retorno Gradual'],
    checklist: ['Curso World Rugby Scrum vigente', 'Evaluación cervical y estabilidad OK', 'Autorización médica firmada si hubo HIA'],
    ctaLabel: 'Registrar Control',
  },
  rug_giras_tercer_tiempo_camadas: {
    layout: 'timeline_schedule',
    accent: 'teal',
    areaLabel: 'Área 52 · Rugby & Scrum Seguro',
    title: 'Camadas Juveniles, Tercer Tiempo & Alojamiento Clubes',
    subtitle: 'Organización de turnos de tercer tiempo por división y recepción de delegaciones',
    primaryLabel: 'División / Rival Visitante',
    primaryPlaceholder: 'Ej: M17 vs Club Universitario',
    secondaryLabel: 'Menú / Turno Quincho',
    secondaryPlaceholder: 'Ej: 15:30hs · Hamburguesas + hidratación (65 pax)',
    metricLabel: 'Comensales Totales',
    metricUnit: 'pax',
    defaultMetric: 65,
    statuses: ['Confirmado', 'Sirviendo', 'Cerrado'],
    presets: ['Tercer Tiempo M15–M19', 'Alojamiento Familias', 'Recepción Micro', 'Mesa Capitanes'],
    checklist: ['Cantidad de visitantes confirmada', 'Opciones sin TACC apartadas', 'Padres delegados asignados'],
    ctaLabel: 'Programar Tercer Tiempo',
  },

  // Área 53: Hockey sobre Césped, Sintético y Riego de Cancha
  hoc_riego_cancha_corners: {
    layout: 'live_timer_console',
    accent: 'cyan',
    areaLabel: 'Área 53 · Hockey & Sintético',
    title: 'Turnos de Riego de Sintético, Córner Corto & Jugadas',
    subtitle: 'Programación cronometrada de riego de cancha de agua y variantes de córner corto',
    primaryLabel: 'Turno Riego / Jugada Corto',
    primaryPlaceholder: 'Ej: Riego Pre-Partido 1ra Damas · Corto #3',
    secondaryLabel: 'Cañones / Variante Arrastradora',
    secondaryPlaceholder: 'Ej: 8 min presión agua · Amague + Desvío 2do palo',
    metricLabel: 'Duración Riego (min)',
    metricUnit: 'min',
    defaultMetric: 12,
    statuses: ['Regado OK', 'Programado', 'Revisar Bomba'],
    presets: ['Riego Pre-Partido', 'Riego Entretiempo', 'Variante Arrastrada', 'Defensa Salida Corto'],
    checklist: ['Cancha libre de personas antes de regar', 'Máscaras de corto detrás del arco', 'Presión de bombas verificada'],
    ctaLabel: 'Programar Riego / Corto',
  },
  hoc_arqueros_bolso_divisiones: {
    layout: 'kanban_lanes',
    accent: 'violet',
    areaLabel: 'Área 53 · Hockey & Sintético',
    title: 'Equipamiento de Arqueras, Escuelita & Tiras A/B/C',
    subtitle: 'Seguimiento de bolsos de arquera (kickers, legguards, cascos) y orden de tiras',
    primaryLabel: 'Arquera / Tira',
    primaryPlaceholder: 'Ej: Bolso Arquera #04 · Tira B Sub-16',
    secondaryLabel: 'Talle Kickers / Estado',
    secondaryPlaceholder: 'Ej: Kickers M + Casco homologado · Correas OK',
    metricLabel: 'Equipos Asignados',
    metricUnit: 'sets',
    defaultMetric: 4,
    statuses: ['En Uso Tira', 'En Taller/Limpieza', 'Disponible'],
    presets: ['Préstamo Bolso Completo', 'Cambio Correas Kickers', 'Lista Tira A/B/C', 'Casco Homologado'],
    checklist: ['Correas sin cortes ni desgaste', 'Desinfección interior post-uso', 'Protección pélvica y pechera completa'],
    ctaLabel: 'Asignar Equipo Arquera',
  },

  // Área 54: Básquetbol, Shooting Lab y Ligas 3x3
  bas_mapa_tiro_posesiones: {
    layout: 'interactive_calculator',
    accent: 'amber',
    areaLabel: 'Área 54 · Básquet & 3x3',
    title: 'Mapa de Lanzamientos, eFG% & Estadística por Cuarto',
    subtitle: 'Calculadora en vivo de 2P, 3P, TL, porcentaje efectivo eFG% y planilla por cuarto',
    primaryLabel: 'Jugador / Cuarto',
    primaryPlaceholder: 'Ej: J. Ferreyra · Q1–Q4',
    secondaryLabel: 'Tiro / Rebotes / Pérdidas',
    secondaryPlaceholder: 'Ej: 5/8 2P · 3/6 3P · 6 Reb · 2 Pérd',
    metricLabel: 'Puntos Totales',
    metricUnit: 'pts',
    defaultMetric: 19,
    statuses: ['Planilla Cerrada', 'En Vivo', 'Scouting'],
    presets: ['Sesión 200 Triples', 'Boxscore Partido', 'Ratio Asist/Pérdida', 'Zona Esquinas'],
    checklist: ['Tiros de campo diferenciados 2P vs 3P', 'Tiros libres anotados', 'Balance rebotes ofensivos/defensivos'],
    ctaLabel: 'Guardar Estadística',
  },
  bas_torneos_3x3_playgrounds: {
    layout: 'live_timer_console',
    accent: 'rose',
    areaLabel: 'Área 54 · Básquet & 3x3',
    title: 'Torneos 3x3 FIBA, Canchas Exteriores & Planilla Rápida',
    subtitle: 'Reloj de posesión de 12s y tanteador rápido a 21 puntos estilo FIBA 3x3',
    primaryLabel: 'Cruce 3x3 / Cancha',
    primaryPlaceholder: 'Ej: Parque Sur vs Zona Norte · Play 1',
    secondaryLabel: 'Marcador / Faltas Equipo',
    secondaryPlaceholder: 'Ej: 21 - 17 · Finalizado por límite 21 pts',
    metricLabel: 'Puntos Ganador',
    metricUnit: 'pts',
    defaultMetric: 21,
    statuses: ['Final 21 pts', 'En Juego 12s', 'Próximo Turno'],
    presets: ['Partido 10 min / 21 pts', 'Reloj Posesión 12s', 'Bonus Faltas 7', 'Cuadro Playgrounds'],
    checklist: ['Equipos de 3+1 jugadores validados', 'Balón talla 6 oficial 3x3', 'Reloj de 12s visible'],
    ctaLabel: 'Registrar Cruce 3x3',
  },

  // Área 55: Boxeo Olímpico, Amateur y Gestión de Ring
  box_bolsas_sparring_libreta: {
    layout: 'live_timer_console',
    accent: 'rose',
    areaLabel: 'Área 55 · Boxeo & Ring',
    title: 'Rondas de Sparring, Libreta Sanitaria & Pesaje Semanal',
    subtitle: 'Temporizador profesional de rounds 3x1 min junto a control de pesaje y libreta',
    primaryLabel: 'Boxeador / Categoría',
    primaryPlaceholder: 'Ej: R. Giménez · Welter 69kg',
    secondaryLabel: 'Balanza / Rounds Sparring',
    secondaryPlaceholder: 'Ej: 68.4 kg · 4 rounds de 3x1 min c/ careta',
    metricLabel: 'Peso Balanza (kg)',
    metricUnit: 'kg',
    defaultMetric: 68,
    statuses: ['Habilitado Ring', 'Solo Bolsa', 'Bajar/Ajustar Peso'],
    presets: ['Pesaje Semanal', 'Sparring 4x3 min', 'Control Libreta FAB', 'Check Protector Bucal'],
    checklist: ['Libreta médica y electro vigentes', 'Protector bucal y cabezal colocados', 'Guantes 14/16 oz de sparring'],
    ctaLabel: 'Registrar Pesaje / Sparring',
  },
  box_veladas_ring_vendajes: {
    layout: 'split_inspector',
    accent: 'indigo',
    areaLabel: 'Área 55 · Boxeo & Ring',
    title: 'Carteleras de Veladas, Ring Oficial, Jueces & Vendajes',
    subtitle: 'Inspector de combates emparejados por peso/récord, fiscalización y tarjetas de jueces',
    primaryLabel: 'Pelea / Categoría',
    primaryPlaceholder: 'Ej: Fondo Amateur · 64kg 3x3 min',
    secondaryLabel: 'Rincón Rojo vs Azul / Fiscal',
    secondaryPlaceholder: 'Ej: López (5-1) vs Vera (4-1) · Vendaje firmado',
    metricLabel: 'Rounds Pactados',
    metricUnit: 'rds',
    defaultMetric: 3,
    statuses: ['Vendaje OK', 'Confirmada', 'Resultado Oficial'],
    presets: ['Emparejamiento Oficial', 'Fiscalización Vendaje', 'Tarjeta Jueces', 'Médico de Ring'],
    checklist: ['Diferencia de peso dentro de límite', 'Vendaje revisado y firmado', 'Ambulancia y médico presentes'],
    ctaLabel: 'Cargar Combate',
  },

  // Área 56: Tenis de Mesa, Bádminton y Pickleball
  tme_mesas_ligas_handicap: {
    layout: 'matrix_grid',
    accent: 'emerald',
    areaLabel: 'Área 56 · Mesa & Pickleball',
    title: 'Reserva de Mesas/Redes, Ligas por Niveles & Ranking Elo',
    subtitle: 'Grilla en vivo de mesas de ping-pong, bádminton y canchas de pickleball con Elo',
    primaryLabel: 'Jugador / Mesa o Pista',
    primaryPlaceholder: 'Ej: Mesa 03 · Liga División B',
    secondaryLabel: 'Partido / Variación Elo',
    secondaryPlaceholder: 'Ej: 3-1 vs D. Paz · +14 pts Elo (1420)',
    metricLabel: 'Rating Elo Actual',
    metricUnit: 'elo',
    defaultMetric: 1420,
    statuses: ['Ranking Actualizado', 'Mesa Ocupada', 'Desafío Pendiente'],
    presets: ['Reserva Mesa 45m', 'Cancha Pickleball', 'Pista Bádminton', 'Cargar Resultado Elo'],
    checklist: ['Red tensada a altura oficial', 'Pelotitas 3 estrellas disponibles', 'Resultado firmado por ambos'],
    matrixSlots: ['Mesa 1 Ping-Pong', 'Mesa 2 Ping-Pong', 'Mesa 3 Ping-Pong', 'Pickleball A', 'Pickleball B', 'Bádminton 1'],
    ctaLabel: 'Confirmar Mesa / Elo',
  },
  tme_paletas_plumas_clinicas: {
    layout: 'meter_bars',
    accent: 'teal',
    areaLabel: 'Área 56 · Mesa & Pickleball',
    title: 'Control de Pelotitas/Plumas, Clínicas Senior & Pickleball',
    subtitle: 'Medidores de stock de insumos consumibles (plumas, pelotitas, gomas) y clínicas',
    primaryLabel: 'Insumo / Clínica Social',
    primaryPlaceholder: 'Ej: Tubos Plumas Bádminton + Paletas Pickleball',
    secondaryLabel: 'Estado Stock / Turno Senior',
    secondaryPlaceholder: 'Ej: 18 tubos activos · Clínica Martes 10hs',
    metricLabel: 'Unidades Disponibles',
    metricUnit: 'uds',
    defaultMetric: 24,
    metricTarget: 40,
    statuses: ['Stock Óptimo', 'Reponer Pronto', 'Clínica Abierta'],
    presets: ['Tubo Pelotitas 3*', 'Plumas Ganso', 'Paletas Pickleball', 'Clínica +55 años'],
    checklist: ['Estado de gomas revisado', 'Redes portátiles guardadas en funda', 'Asistencia clínica marcada'],
    ctaLabel: 'Actualizar Insumo',
  },

  // Área 57: Coaching Deportivo, Tutoría Académica y Liderazgo
  coa_capitania_valores_plantel: {
    layout: 'voting_poll_board',
    accent: 'indigo',
    areaLabel: 'Área 57 · Coaching & Liderazgo',
    title: 'Capitanías, Liderazgo de Vestuario & Código de Grupo',
    subtitle: 'Votación participativa de capitanes, acuerdos de convivencia y valores del plantel',
    primaryLabel: 'Acuerdo / Candidato Capitanía',
    primaryPlaceholder: 'Ej: Acuerdo Puntualidad + Respeto Árbitros',
    secondaryLabel: 'División / Referentes',
    secondaryPlaceholder: 'Ej: Primera & Sub-20 · Consenso grupal',
    metricLabel: 'Adhesiones / Puntaje',
    metricUnit: 'pts',
    defaultMetric: 18,
    statuses: ['Vigente en Vestuario', 'En Votación', 'Revisión Trimestral'],
    presets: ['Elección Capitán', 'Código Vestuario', 'Pacto Fair Play', 'Dinámica Cohesión'],
    checklist: ['Voz de titulares y suplentes escuchada', 'Código firmado por plantel', 'Seguimiento mensual con CT'],
    ctaLabel: 'Publicar Acuerdo / Voto',
  },
  coa_tutoria_escolar_becas: {
    layout: 'split_inspector',
    accent: 'cyan',
    areaLabel: 'Área 57 · Coaching & Liderazgo',
    title: 'Boletines Escolares, Mesa de Exámenes & Estudio Guiado',
    subtitle: 'Seguimiento académico de juveniles, licencias por exámenes y cupos de estudio en sede',
    primaryLabel: 'Deportista / Colegio',
    primaryPlaceholder: 'Ej: N. Aguirre · 4to Año Secundaria',
    secondaryLabel: 'Promedio / Materias en Riesgo',
    secondaryPlaceholder: 'Ej: Prom. 8.2 · Permiso examen Matemática Jueves',
    metricLabel: 'Promedio Escolar',
    metricUnit: 'pts',
    defaultMetric: 8,
    statuses: ['Al Día', 'Apoyo Estudio', 'Permiso Examen'],
    presets: ['Entrega Boletín', 'Licencia Examen', 'Sala Estudio 16hs', 'Tutoría Matemática'],
    checklist: ['Boletín cargado por familia', 'Horario de entrenamiento adaptado si rinde', 'Contacto con tutor escolar'],
    ctaLabel: 'Registrar Seguimiento',
  },

  // Área 58: Comisión de Padres, Delegados y Peñas Barriales
  del_delegados_categoria_actas: {
    layout: 'kanban_lanes',
    accent: 'emerald',
    areaLabel: 'Área 58 · Padres & Delegados',
    title: 'Red de Delegados por Categoría, Guardias & Minutas',
    subtitle: 'Turnos rotativos de buffet/traslados por categoría y seguimiento de tareas familiares',
    primaryLabel: 'Delegado / Guardia',
    primaryPlaceholder: 'Ej: S. Torres (Cat. 2013) · Guardia Buffet',
    secondaryLabel: 'Fecha / Tareas Acordadas',
    secondaryPlaceholder: 'Ej: Sábado 10–13hs · Hidratación y fruta divisiones',
    metricLabel: 'Familias Participando',
    metricUnit: 'fam.',
    defaultMetric: 16,
    statuses: ['Confirmado', 'Convocando', 'Realizado'],
    presets: ['Guardia Buffet', 'Acta Reunión Padres', 'Lista Combis Visitante', 'Delegado Titular'],
    checklist: ['Horario de posta cubierto', 'Minuta compartida en grupo', 'Sin superposición con partido hijo'],
    ctaLabel: 'Asignar Guardia / Acta',
  },
  del_fondos_viaje_rifas_ars: {
    layout: 'comparison_table',
    accent: 'amber',
    areaLabel: 'Área 58 · Padres & Delegados',
    title: 'Fondos Comunes por Camada ARS$, Bonos & Rifas',
    subtitle: 'Libro transparente de recaudación en ARS$, bonos contribución y destino para giras',
    primaryLabel: 'Camada / Concepto Fondo',
    primaryPlaceholder: 'Ej: Camada 2012 · Rifa Torneo Regional',
    secondaryLabel: 'Talonarios / Responsable Tesorería',
    secondaryPlaceholder: 'Ej: 120 números vendidos · Cta Subcomisión OK',
    metricLabel: 'Recaudado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 450000,
    statuses: ['Rendido en Caja', 'En Venta', 'Aplicado a Viaje'],
    presets: ['Rifa Gira Anual', 'Bono Contribución', 'Venta Buffets', 'Rendición Comprobantes'],
    checklist: ['Talonarios numerados auditados', 'Comprobante bancario adjunto', 'Balance publicado a familias'],
    ctaLabel: 'Registrar Movimiento ARS$',
  },

  // Área 59: Agronomía Deportiva, Campos de Juego y Riego
  agr_cesped_corte_fertilizacion: {
    layout: 'timeline_schedule',
    accent: 'emerald',
    areaLabel: 'Área 59 · Agronomía & Campos',
    title: 'Bitácora de Corte, Aireación, Resiembra & Fertilización',
    subtitle: 'Historial cronológico por cancha: altura de corte en mm, topdressing y vedas',
    primaryLabel: 'Cancha / Labor Agronómica',
    primaryPlaceholder: 'Ej: Cancha Principal #1 · Corte Helicoidal',
    secondaryLabel: 'Altura mm / Producto / Veda',
    secondaryPlaceholder: 'Ej: Corte 24mm · Urea granulada · Veda 24hs',
    metricLabel: 'Altura Corte (mm)',
    metricUnit: 'mm',
    defaultMetric: 24,
    statuses: ['Ejecutada', 'Programada', 'En Veda'],
    presets: ['Corte 24mm', 'Aireación Púas Huecas', 'Resiembra Invierno', 'Veda por Lluvia'],
    checklist: ['Cuchillas afiladas y calibradas', 'Humedad del suelo verificada', 'Cartel de veda colocado en cancha'],
    ctaLabel: 'Registrar Labor Agronómica',
  },
  agr_riego_maquinaria_aspersores: {
    layout: 'meter_bars',
    accent: 'cyan',
    areaLabel: 'Área 59 · Agronomía & Campos',
    title: 'Circuitos de Riego Automático, Tractores & Combustible',
    subtitle: 'Medidores de horas de uso de maquinaria, presión de aspersores y stock de combustible',
    primaryLabel: 'Equipo / Circuito Aspersor',
    primaryPlaceholder: 'Ej: Tractor John Deere X350 + Circuito Norte',
    secondaryLabel: 'Service / Limpieza Boquillas',
    secondaryPlaceholder: 'Ej: Cambio aceite cada 100hs · Boquillas OK',
    metricLabel: 'Horas Motor / Uso',
    metricUnit: 'hs',
    defaultMetric: 68,
    metricTarget: 100,
    statuses: ['Operativo', 'Service Próximo', 'En Taller'],
    presets: ['Riego Nocturno 20m', 'Service Tractor 100h', 'Carga Gasoil', 'Purga Aspersores'],
    checklist: ['Nivel de aceite e hidráulico OK', 'Sin fugas en acoples rápidos', 'Registro de litros cargados'],
    ctaLabel: 'Cargar Medición Equipo',
  },

  // Área 60: Utilería Textil, Sublimación y Customización
  tex_pedidos_camisetas_numeros: {
    layout: 'comparison_table',
    accent: 'violet',
    areaLabel: 'Área 60 · Textil & Utilería',
    title: 'Pedidos de Conjuntos por Talle/Número, Escudos & Logos',
    subtitle: 'Planilla de talles, dorsales únicos, sponsors y control de producción textil',
    primaryLabel: 'Categoría / Modelo Camiseta',
    primaryPlaceholder: 'Ej: Juego Titular Sub-18 · 22 Conjuntos',
    secondaryLabel: 'Talles / Dorsales / Sponsor',
    secondaryPlaceholder: 'Ej: 10 M, 8 L, 4 XL · Nros 1–22 · Escudo bordado',
    metricLabel: 'Prendas Pedidas',
    metricUnit: 'prendas',
    defaultMetric: 22,
    statuses: ['Aprobado Taller', 'En Confección', 'Entregado Utilería'],
    presets: ['Juego Titular x22', 'Conjunto Arquero', 'Buzos Entrenamiento', 'Validación Dorsales'],
    checklist: ['Sin números dorsales duplicados', 'Vector de sponsors actualizado', 'Prueba de talle realizada'],
    ctaLabel: 'Agregar Pedido Textil',
  },
  tex_lavadero_stock_utileria: {
    layout: 'kanban_lanes',
    accent: 'sky',
    areaLabel: 'Área 60 · Textil & Utilería',
    title: 'Circuitos de Lavadero Post-Partido, Bolsos & Reposición',
    subtitle: 'Flujo en vivo desde retorno de partido hasta lavado, control de faltantes y bolso listo',
    primaryLabel: 'Bolso / Juego de Ropa',
    primaryPlaceholder: 'Ej: Bolso N°3 Reserva · Juego Alternativo',
    secondaryLabel: 'Prendas Recibidas / Faltantes',
    secondaryPlaceholder: 'Ej: 18/18 camisetas · Falta 1 par medias #11',
    metricLabel: 'Piezas Completas',
    metricUnit: 'pzas',
    defaultMetric: 18,
    statuses: ['Bolso Completo', 'En Lavadero', 'Falta Prenda'],
    presets: ['Recepción Post-Partido', 'Envío Lavadero', 'Reposición Dorsal', 'Armado Bolso Viaje'],
    checklist: ['Conteo exacto al recibir del vestuario', 'Manchas pretratadas antes de lavar', 'Pecheras y medias incluidas'],
    ctaLabel: 'Mover Bolso en Circuito',
  },

  // Área 61: Egresados, Bolsa de Trabajo y Desarrollo Dual
  dua_egresados_orientacion_empleo: {
    layout: 'voting_poll_board',
    accent: 'teal',
    areaLabel: 'Área 61 · Carrera Dual & Egresados',
    title: 'Red de Ex-Deportistas, Bolsa Laboral & Mentorías',
    subtitle: 'Ofertas laborales de sponsors, búsquedas compatibles con entrenamiento y mentores',
    primaryLabel: 'Vacante / Mentor Alumni',
    primaryPlaceholder: 'Ej: Analista Junior Comercial · Sponsor Oficial',
    secondaryLabel: 'Modalidad / Horario Compatible',
    secondaryPlaceholder: 'Ej: Part-time mañana · Compatible entreno tarde',
    metricLabel: 'Postulaciones / Cupos',
    metricUnit: 'cupos',
    defaultMetric: 3,
    statuses: ['Abierta', 'Entrevistas', 'Cubierta'],
    presets: ['Empleo Part-Time', 'Mentoría Ex-Capitán', 'CV Deportivo', 'Contacto Sponsor'],
    checklist: ['Horario compatible con competencias', 'Tutor asignado al postulante', 'Seguimiento al mes 1'],
    ctaLabel: 'Publicar Oportunidad',
  },
  dua_pasantias_capacitacion_oficios: {
    layout: 'compact_accordion_faq',
    accent: 'indigo',
    areaLabel: 'Área 61 · Carrera Dual & Egresados',
    title: 'Pasantías en Club/Empresas & Transición Post-Retiro',
    subtitle: 'Catálogo desplegable de becas de oficios, convenios educativos y prácticas laborales',
    primaryLabel: 'Programa / Convenio Pasantía',
    primaryPlaceholder: 'Ej: Pasantía Gestión Deportiva & Marketing Club',
    secondaryLabel: 'Carga Horaria / Beca / Requisitos',
    secondaryPlaceholder: 'Ej: 12 hs/sem · Asignación estímulo + certificado',
    metricLabel: 'Becados Activos',
    metricUnit: 'alumnos',
    defaultMetric: 6,
    statuses: ['Inscripción Abierta', 'En Curso', 'Finalizada'],
    presets: ['Curso Coaching Nivel 1', 'Pasantía Prensa', 'Oficio Mantenimiento', 'Taller Finanzas Personales'],
    checklist: ['Seguro de pasantía activo', 'Evaluación tutor al cierre', 'Certificado oficial emitido'],
    ctaLabel: 'Sumar Convenio / Beca',
  },

  // Área 62: Licitaciones, Obras Menores y Compras Corporativas
  lic_compulsa_presupuestos_ars: {
    layout: 'comparison_table',
    accent: 'amber',
    areaLabel: 'Área 62 · Licitaciones & Compras',
    title: 'Compulsa de 3 Presupuestos ARS$ & Cuadro Comparativo',
    subtitle: 'Evaluación tabular de cotizaciones de proveedores en pesos y adjudicación transparente',
    primaryLabel: 'Objeto / Proveedor Ganador',
    primaryPlaceholder: 'Ej: Iluminación LED Cancha Auxiliar · Proveedor B',
    secondaryLabel: '3 Cotizaciones ARS$ / Plazo',
    secondaryPlaceholder: 'Ej: A $2.9M · B $2.45M (ganador) · C $2.7M · 15 días',
    metricLabel: 'Adjudicado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 2450000,
    statuses: ['Adjudicado', 'En Compulsa', 'Recibido Conforme'],
    presets: ['Compulsa LED', 'Compra Equipamiento Gym', 'Obra Vestuarios', 'Acta Adjudicación'],
    checklist: ['Mínimo 3 presupuestos comparables', 'Condición fiscal CUIT validada', 'Acta firmada por Tesorería'],
    ctaLabel: 'Cargar Compulsa ARS$',
  },
  lic_bienes_uso_amortizacion: {
    layout: 'split_inspector',
    accent: 'sky',
    areaLabel: 'Área 62 · Licitaciones & Compras',
    title: 'Registro de Bienes de Uso, Series, Garantías & Seguros',
    subtitle: 'Inventario patrimonial detallado con números de serie, pólizas y vencimiento de garantía',
    primaryLabel: 'Bien de Uso / Serie',
    primaryPlaceholder: 'Ej: Caldera Natatorio 120.000 kcal · S/N #88412',
    secondaryLabel: 'Garantía / Seguro / Ubicación',
    secondaryPlaceholder: 'Ej: Garantía 24 meses · Póliza Todo Riesgo · Sala Máquinas',
    metricLabel: 'Valor Patrimonial (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 3800000,
    statuses: ['Asegurado OK', 'En Garantía', 'Amortizado'],
    presets: ['Alta Bien Mayor', 'Nro Serie & Factura', 'Póliza Vigente', 'Baja Inventario'],
    checklist: ['Etiqueta patrimonial pegada', 'Factura y manual archivados', 'Incluido en póliza de seguro'],
    ctaLabel: 'Registrar Bien de Uso',
  },

  // Área 63: Ceremonial, Protocolo Oficial y Visitas Institucionales
  cer_actos_aniversarios_banderas: {
    layout: 'compact_accordion_faq',
    accent: 'rose',
    areaLabel: 'Área 63 · Ceremonial & Actos',
    title: 'Cronograma de Actos, Aniversarios, Placas & Banderas',
    subtitle: 'Guión protocolar minuto a minuto, abanderados, placas conmemorativas y audio oficial',
    primaryLabel: 'Acto / Efeméride Institucional',
    primaryPlaceholder: 'Ej: Acto Aniversario 75 Años del Club',
    secondaryLabel: 'Escaleta / Abanderados / Oradores',
    secondaryPlaceholder: 'Ej: 18:00hs Himno · Entrega Medallas Vitalicios · Placa',
    metricLabel: 'Invitados Estimados',
    metricUnit: 'inv.',
    defaultMetric: 180,
    statuses: ['Escaleta Lista', 'En Preparación', 'Realizado'],
    presets: ['Aniversario Club', 'Entrega Medallas', 'Inauguración Cancha', 'Guión Locución'],
    checklist: ['Banderas de ceremonia planchadas', 'Sonido e himnos probados', 'Placas grabadas sin errores'],
    ctaLabel: 'Agregar Acto Protocolar',
  },
  cer_recepcion_delegaciones_vip: {
    layout: 'pass_qr_cards',
    accent: 'violet',
    areaLabel: 'Área 63 · Ceremonial & Actos',
    title: 'Protocolo de Delegaciones Visitantes, Palco & Obsequios',
    subtitle: 'Acreditaciones QR de palco oficial, bienvenida de directivos y control de banderines',
    primaryLabel: 'Delegación / Autoridad',
    primaryPlaceholder: 'Ej: Comitiva Federación Provincial (6 pax)',
    secondaryLabel: 'Palco Asignado / Obsequio',
    secondaryPlaceholder: 'Ej: Palco Oficial Sector A · Banderín + Camiseta',
    metricLabel: 'Acreditados VIP',
    metricUnit: 'cred.',
    defaultMetric: 6,
    statuses: ['Acreditado QR', 'Confirmado', 'Recibido'],
    presets: ['Acreditación Palco', 'Intercambio Banderines', 'Lista Comitiva Visitante', 'Recepción Embajada'],
    checklist: ['Credenciales QR emitidas', 'Lugar en palco señalizado', 'Banderín institucional en caja'],
    ctaLabel: 'Emitir Credencial Palco',
  },

  // Área 64: Calidad Institucional, Auditoría ISO y Mejora Continua
  cal_auditorias_internas_no_conf: {
    layout: 'kanban_lanes',
    accent: 'emerald',
    areaLabel: 'Área 64 · Calidad & ISO',
    title: 'Checklists de Calidad, No Conformidades & Planes Mejora',
    subtitle: 'Flujo Kanban desde hallazgo detectado hasta análisis de causa raíz y cierre auditado',
    primaryLabel: 'Sector Auditado / Hallazgo',
    primaryPlaceholder: 'Ej: Vestuario Norte · Ventilación y Señalética',
    secondaryLabel: 'Acción Correctiva / Responsable',
    secondaryPlaceholder: 'Ej: Cambio extractor + cartelería · Resp: Mantenimiento',
    metricLabel: 'Puntaje Calidad (%)',
    metricUnit: '%',
    defaultMetric: 88,
    statuses: ['Cierre Verificado', 'Acción en Curso', 'No Conformidad'],
    presets: ['Auditoría Vestuarios', 'Auditoría Recepción', 'Causa Raíz ISO', 'Cierre Verificado'],
    checklist: ['Evidencia fotográfica previa', 'Causa raíz documentada', 'Fecha de re-auditoría fijada'],
    ctaLabel: 'Registrar Hallazgo ISO',
  },
  cal_encuestas_nps_tableros: {
    layout: 'interactive_calculator',
    accent: 'cyan',
    areaLabel: 'Área 64 · Calidad & ISO',
    title: 'Índice NPS por Área, Tiempos SLA & Tablero Directivo',
    subtitle: 'Calculadora exacta de Net Promoter Score (-100 a +100) y cumplimiento SLA mensual',
    primaryLabel: 'Área / Encuesta Evaluada',
    primaryPlaceholder: 'Ej: Musculación & Clases Grupales · Q4',
    secondaryLabel: 'Promotores vs Detractores / SLA',
    secondaryPlaceholder: 'Ej: 68% Prom · 10% Detract · SLA Respuesta 94%',
    metricLabel: 'Índice NPS',
    metricUnit: 'pts',
    defaultMetric: 58,
    statuses: ['Meta Superada', 'En Seguimiento', 'Alerta SLA'],
    presets: ['NPS Socios Activos', 'NPS Familias', 'SLA Mesa de Ayuda', 'Informe Directiva'],
    checklist: ['Muestra representativa de respuestas', 'Comparado contra trimestre previo', 'Plan de acción para detractores'],
    ctaLabel: 'Guardar Medición NPS',
  },
};

export const ECOSYSTEM_20_MODULE_IDS = Object.keys(ECOSYSTEM_20_SPECS);

export const SportsEcosystem20ModuleView: React.FC<{ moduleId: string; scopeKey: string }> = ({
  moduleId,
  scopeKey,
}) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const spec = ECOSYSTEM_20_SPECS[moduleId];

  const [items, setItems] = useScopedState<UnifiedDomainRecord[]>(
    `eco20_${moduleId}_${scopeKey}`,
    []
  );

  // Interactive State for Specialized Sports Widgets:
  // 1) Halterofilia 1RM Barbell Loader (hal_tarimas_calculo_rm)
  const [liftName, setLiftName] = useState('Snatch / Arranque');
  const [oneRmKg, setOneRmKg] = useState(100);

  // 2) Basketball Shooting Lab (bas_mapa_tiro_posesiones)
  const [fg2Made, setFg2Made] = useState(5);
  const [fg2Att, setFg2Att] = useState(8);
  const [fg3Made, setFg3Made] = useState(3);
  const [fg3Att, setFg3Att] = useState(6);
  const [ftMade, setFtMade] = useState(2);
  const [ftAtt, setFtAtt] = useState(2);

  // 3) Live Match/Round Timer (box_bolsas_sparring_libreta / bas_torneos_3x3_playgrounds / hoc_riego_cancha_corners)
  const defaultSec =
    moduleId === 'bas_torneos_3x3_playgrounds'
      ? 12
      : moduleId === 'hoc_riego_cancha_corners'
      ? 480
      : 180;
  const [clockSec, setClockSec] = useState<number>(defaultSec);
  const [clockRunning, setClockRunning] = useState<boolean>(false);
  const [roundNum, setRoundNum] = useState<number>(1);
  const [scoreA, setScoreA] = useState<number>(0);
  const [scoreB, setScoreB] = useState<number>(0);

  // 4) NPS Calculator (cal_encuestas_nps_tableros)
  const [promoters, setPromoters] = useState(65);
  const [passives, setPassives] = useState(25);
  const [detractors, setDetractors] = useState(10);

  // 5) Compulsa 3 quotes evaluator (lic_compulsa_presupuestos_ars)
  const [quoteA, setQuoteA] = useState(2900000);
  const [quoteB, setQuoteB] = useState(2450000);
  const [quoteC, setQuoteC] = useState(2700000);

  useEffect(() => {
    if (!clockRunning) return;
    const t = window.setInterval(() => {
      setClockSec((s) => {
        if (s > 1) return s - 1;
        setClockRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [clockRunning]);

  useEffect(() => {
    setClockRunning(false);
    setClockSec(defaultSec);
  }, [defaultSec]);

  if (!spec) return null;

  const surfaceCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls =
    'bg-[var(--sp-surface-3)] border-[var(--sp-border)] text-[var(--sp-text)]';
  const inputCls = 'sp-input text-[var(--sp-text)]';

  const quickSaveFromWidget = (p: string, s: string, m: number, st: string) => {
    setItems((prev) => [
      {
        id: `${moduleId}_${Date.now()}`,
        primary: p,
        secondary: s,
        metric: m,
        status: st,
        checkedSteps: spec.checklist.slice(0, 2),
        createdAt: new Date().toLocaleDateString('es-AR'),
      },
      ...prev,
    ]);
  };

  const renderSpecializedConsole = () => {
    if (moduleId === 'hal_tarimas_calculo_rm') {
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-rose-500" />
              <h3 className="text-xs font-bold">Tabla Automática de Cargas sobre Barra Olímpica</h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `${liftName} · 1RM ${oneRmKg} kg`,
                  `80% = ${Math.round(oneRmKg * 0.8)} kg · 90% = ${Math.round(oneRmKg * 0.9)} kg`,
                  oneRmKg,
                  'PR Confirmado'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Guardar 1RM en Tarima
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Movimiento Olímpico</label>
              <select
                value={liftName}
                onChange={(e) => setLiftName(e.target.value)}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
              >
                <option>Snatch / Arranque</option>
                <option>Clean &amp; Jerk / Envión</option>
                <option>Sentadilla Trasera</option>
                <option>Peso Muerto</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">1RM Actual (kg)</label>
              <input
                type="number"
                min={20}
                value={oneRmKg}
                onChange={(e) => setOneRmKg(Math.max(20, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center font-mono text-[11px]">
              {[65, 75, 80, 90, 95].map((pct) => (
                <div key={pct} className={`rounded-lg border p-1.5 ${subCls}`}>
                  <div className="text-slate-400">{pct}%</div>
                  <div className="font-bold tabular-nums">{Math.round((oneRmKg * pct) / 100)}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'bas_mapa_tiro_posesiones') {
      const fga = Math.max(1, fg2Att + fg3Att);
      const fgm = fg2Made + fg3Made;
      const efgPct = Math.round(((fgm + 0.5 * fg3Made) / fga) * 100);
      const totalPts = fg2Made * 2 + fg3Made * 3 + ftMade;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-500" />
              <h3 className="text-xs font-bold">
                Calculadora Shooting Lab en Vivo · {totalPts} pts · eFG% {efgPct}%
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Planilla Tiro · ${totalPts} pts (${efgPct}% eFG)`,
                  `2P ${fg2Made}/${fg2Att} · 3P ${fg3Made}/${fg3Att} · TL ${ftMade}/${ftAtt}`,
                  totalPts,
                  'Planilla Cerrada'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              Guardar Boxscore
            </button>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-xs">
            {[
              { label: '2P Conv.', val: fg2Made, set: setFg2Made },
              { label: '2P Int.', val: fg2Att, set: setFg2Att },
              { label: '3P Conv.', val: fg3Made, set: setFg3Made },
              { label: '3P Int.', val: fg3Att, set: setFg3Att },
              { label: 'TL Conv.', val: ftMade, set: setFtMade },
              { label: 'TL Int.', val: ftAtt, set: setFtAtt },
            ].map((cell) => (
              <div key={cell.label}>
                <label className="text-[11px] text-slate-500 block mb-1">{cell.label}</label>
                <input
                  type="number"
                  min={0}
                  value={cell.val}
                  onChange={(e) => cell.set(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs font-mono tabular-nums ${inputCls}`}
                />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (
      moduleId === 'box_bolsas_sparring_libreta' ||
      moduleId === 'bas_torneos_3x3_playgrounds' ||
      moduleId === 'hoc_riego_cancha_corners'
    ) {
      return (
        <section className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${surfaceCls}`}>
          <div className="flex items-center gap-4">
            <Timer className="w-6 h-6 text-rose-500" />
            <div>
              <div className="text-[11px] text-slate-500">
                {moduleId === 'bas_torneos_3x3_playgrounds'
                  ? 'Reloj de Posesión 3x3 (12s) & Tanteador'
                  : moduleId === 'hoc_riego_cancha_corners'
                  ? 'Temporizador de Riego en Cancha Sintética'
                  : `Cronómetro de Round #${roundNum} (3:00 min)`}
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums">
                {String(Math.floor(clockSec / 60)).padStart(2, '0')}:
                {String(clockSec % 60).padStart(2, '0')}
              </div>
            </div>
          </div>

          {moduleId === 'bas_torneos_3x3_playgrounds' && (
            <div className="flex items-center gap-3 font-mono text-sm font-bold">
              <button
                type="button"
                onClick={() => setScoreA((v) => Math.min(21, v + 1))}
                className={`px-3 py-1.5 rounded-lg border cursor-pointer ${subCls}`}
              >
                Local: {scoreA} (+1)
              </button>
              <span>vs</span>
              <button
                type="button"
                onClick={() => setScoreB((v) => Math.min(21, v + 1))}
                className={`px-3 py-1.5 rounded-lg border cursor-pointer ${subCls}`}
              >
                Visita: {scoreB} (+1)
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setClockRunning((r) => !r)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {clockRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {clockRunning ? 'Pausar' : 'Iniciar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setClockRunning(false);
                setClockSec(defaultSec);
                if (moduleId === 'box_bolsas_sparring_libreta') setRoundNum((r) => r + 1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar
            </button>
          </div>
        </section>
      );
    }

    if (moduleId === 'cal_encuestas_nps_tableros') {
      const totalResp = Math.max(1, promoters + passives + detractors);
      const npsScore = Math.round(((promoters - detractors) / totalResp) * 100);
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-cyan-500" />
              <h3 className="text-xs font-bold">
                Calculadora NPS (-100 a +100) · Puntaje Actual:{' '}
                <span className={npsScore >= 30 ? 'text-emerald-500' : 'text-amber-500'}>
                  {npsScore > 0 ? `+${npsScore}` : npsScore}
                </span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Encuesta NPS Sede · Puntaje ${npsScore}`,
                  `Promotores ${promoters} · Neutros ${passives} · Detractores ${detractors}`,
                  npsScore,
                  npsScore >= 30 ? 'Meta Superada' : 'En Seguimiento'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer"
            >
              Guardar Índice NPS
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Promotores (9–10)</label>
              <input
                type="number"
                min={0}
                value={promoters}
                onChange={(e) => setPromoters(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Neutros (7–8)</label>
              <input
                type="number"
                min={0}
                value={passives}
                onChange={(e) => setPassives(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Detractores (0–6)</label>
              <input
                type="number"
                min={0}
                value={detractors}
                onChange={(e) => setDetractors(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'lic_compulsa_presupuestos_ars') {
      const minOffer = Math.min(quoteA, quoteB, quoteC);
      const maxOffer = Math.max(quoteA, quoteB, quoteC);
      const saving = maxOffer - minOffer;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold">
              Comparador de 3 Ofertas ARS$ · Menor Cotización: {formatARS(minOffer)} (Ahorro {formatARS(saving)})
            </h3>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Compulsa Adjudicada · ${formatARS(minOffer)}`,
                  `Ofertas: ${formatARS(quoteA)} / ${formatARS(quoteB)} / ${formatARS(quoteC)}`,
                  minOffer,
                  'Adjudicado'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              Adjudicar Menor Oferta
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { label: 'Presupuesto A (ARS$)', val: quoteA, set: setQuoteA },
              { label: 'Presupuesto B (ARS$)', val: quoteB, set: setQuoteB },
              { label: 'Presupuesto C (ARS$)', val: quoteC, set: setQuoteC },
            ].map((q) => (
              <div key={q.label}>
                <label className="text-[11px] text-slate-500 block mb-1">{q.label}</label>
                <input
                  type="number"
                  min={0}
                  value={q.val}
                  onChange={(e) => q.set(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
            ))}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <DomainTemplateShell
      moduleId={moduleId}
      spec={spec}
      items={items}
      setItems={setItems}
      isDark={isDark}
      customInteractivePanel={renderSpecializedConsole()}
    />
  );
};
