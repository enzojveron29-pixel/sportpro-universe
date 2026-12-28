import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Calculator,
  Clock,
  Compass,
  Gauge,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Timer,
  Users,
  Waves,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  DomainTemplateShell,
  UnifiedDomainRecord,
  UnifiedModuleSpec,
} from '../shared/DomainTemplateViews';
import { formatARS, useScopedState } from './domainUtils';

export const SPORTPRO_NEW_20_SPECS: Record<string, UnifiedModuleSpec> = {
  // Área 81: Handball, Futsal y Deportes de Cancha Cubierta
  hbf_exclusiones_rotaciones_futsal: {
    layout: 'live_timer_console',
    accent: 'rose',
    areaLabel: 'Área 81 · Handball & Futsal',
    title: 'Reloj de Exclusiones 2 min, Faltas & Cuartetos Futsal',
    subtitle: 'Control de sanciones temporales de 2 minutos, acumulación de 5 faltas y rotaciones por cuarteto',
    primaryLabel: 'Jugador / Cuarteto',
    primaryPlaceholder: 'Ej: Cuarteto A · Dorsal #8 (Exclusión 2m)',
    secondaryLabel: 'Infracción / Cambio',
    secondaryPlaceholder: 'Ej: 4ta falta acumulada · Entra pívot',
    metricLabel: 'Faltas / Segundos',
    metricUnit: 'seg',
    defaultMetric: 120,
    statuses: ['Exclusión Activa', 'Cuarteto en Cancha', 'Finalizado'],
    presets: ['Exclusión 2 min', '5ta Falta Bonus', 'Tiempo Muerto', 'Cambio Cuarteto'],
    checklist: ['Planilla de faltas sincronizada', 'Aviso al jugador excluido', 'Arquero-jugador listo con pechera'],
    ctaLabel: 'Registrar Acción',
  },
  hbf_pizarra_ataque_posicional: {
    layout: 'matrix_grid',
    accent: 'sky',
    areaLabel: 'Área 81 · Handball & Futsal',
    title: 'Sistemas Defensivos 6:0/5:1 & Ataque Posicional',
    subtitle: 'Distribución táctica por carriles de lanzamiento, superioridad 7v6 y coberturas de pívot',
    primaryLabel: 'Sistema / Jugada',
    primaryPlaceholder: 'Ej: Defensa 5:1 Presión · Carril Central',
    secondaryLabel: 'Zona / Eficacia',
    secondaryPlaceholder: 'Ej: Lateral Izquierdo · Cruce con extremo',
    metricLabel: 'Efectividad (%)',
    metricUnit: '%',
    defaultMetric: 68,
    statuses: ['Titular Ensayada', 'Variante Rival', 'Ajuste Video'],
    presets: ['Defensa 6:0 Cerrada', 'Ataque 7v6 Sin Arquero', 'Cruce Lateral-Pívot', 'Salida 4-0 Futsal'],
    checklist: ['Roles asignados por puesto', 'Señal de llamada acordada', 'Balance defensivo en pérdida'],
    matrixSlots: ['Extremo Izq', 'Lateral Izq', 'Central 9m', 'Pívot 6m', 'Lateral Der', 'Extremo Der'],
    ctaLabel: 'Guardar Variante',
  },

  // Área 82: Béisbol, Sóftbol y Control de Diamante
  bsb_bullpen_conteo_lanzamientos: {
    layout: 'meter_bars',
    accent: 'amber',
    areaLabel: 'Área 82 · Béisbol & Sóftbol',
    title: 'Bullpen, Conteo de Lanzamientos & Días de Descanso',
    subtitle: 'Seguimiento oficial de pitcheo Pitch Smart, bolas/strikes/outs y reposo obligatorio por edad',
    primaryLabel: 'Lanzador (Pitcher)',
    primaryPlaceholder: 'Ej: T. Morales · Relevista U18',
    secondaryLabel: 'Tipo de Salida / Descanso',
    secondaryPlaceholder: 'Ej: Recta 84 mph · Reposo 2 días',
    metricLabel: 'Lanzamientos (Pitches)',
    metricUnit: 'envíos',
    defaultMetric: 45,
    statuses: ['En Loma', 'Bullpen Listo', 'En Reposo'],
    presets: ['Abridor 65 envíos', 'Relevo Corto', 'Calentamiento Bullpen', 'Descanso Obligatorio'],
    checklist: ['Límite de edad verificado', 'Hielo y movilidad post-loma', 'Fecha próxima apertura fijada'],
    ctaLabel: 'Registrar Pitcheo',
  },
  bsb_lineup_bateo_jaulas: {
    layout: 'comparison_table',
    accent: 'emerald',
    areaLabel: 'Área 82 · Béisbol & Sóftbol',
    title: 'Orden de Bateo (Line-Up), AVG/OBP & Jaulas de Bateo',
    subtitle: 'Comparativa ofensiva del line-up 1–9, métricas OBP/OPS y asignación de turnos en jaulas',
    primaryLabel: 'Bateador / Turno',
    primaryPlaceholder: 'Ej: #3 L. Benítez · Jardín Central',
    secondaryLabel: 'Estadística / Jaula',
    secondaryPlaceholder: 'Ej: AVG .342 · OBP .418 · Jaula 2',
    metricLabel: 'OPS (x1000)',
    metricUnit: 'pts',
    defaultMetric: 840,
    statuses: ['Line-Up Titular', 'Práctica Jaula', 'Emergente'],
    presets: ['Turno Lead-Off', 'Cuarto Bate Power', 'Bateo Zurdo Jaula', 'Toque de Sacrificio'],
    checklist: ['Casco con doble orejera', 'Máquina calibrada en velocidad', 'Malla de protección cerrada'],
    ctaLabel: 'Agregar al Line-Up',
  },

  // Área 83: Atletismo de Pista, Postas y Campo
  atl_series_crono_postas: {
    layout: 'timeline_schedule',
    accent: 'cyan',
    areaLabel: 'Área 83 · Atletismo & Campo',
    title: 'Series de Pista, Parciales & Postas 4x100 / 4x400',
    subtitle: 'Orden de series por andarivel, cálculo acumulado de relevos y verificación de zona de pasaje',
    primaryLabel: 'Serie / Cuarteta',
    primaryPlaceholder: 'Ej: Posta 4x100m Mayores · Serie 2',
    secondaryLabel: 'Andarivel / Testigo',
    secondaryPlaceholder: 'Ej: Andarivel 4 · Zona 20m limpia',
    metricLabel: 'Tiempo Total (seg)',
    metricUnit: 's',
    defaultMetric: 43,
    statuses: ['En Cámara Llamada', 'Marca Oficial', 'Revisión Zona'],
    presets: ['Serie 100m Llanos', 'Posta 4x100m', 'Posta 4x400m Mixta', 'Control 1500m'],
    checklist: ['Tacos de partida calibrados', 'Marcas de pasaje en cinta', 'Planilla de viento < +2.0 m/s'],
    ctaLabel: 'Registrar Serie',
  },
  atl_saltos_lanzamientos_tablilla: {
    layout: 'matrix_grid',
    accent: 'violet',
    areaLabel: 'Área 83 · Atletismo & Campo',
    title: 'Saltos, Lanzamientos, Talonamiento & Fosos de Campo',
    subtitle: 'Control de marcas en saltos y lanzamientos, pies de talonamiento y verificación reglamentaria',
    primaryLabel: 'Atleta / Prueba',
    primaryPlaceholder: 'Ej: C. Paz · Salto en Largo',
    secondaryLabel: 'Talonamiento / Implemento',
    secondaryPlaceholder: 'Ej: 18 pasos · 34.20m · Tabla 20cm',
    metricLabel: 'Mejor Marca (cm)',
    metricUnit: 'cm',
    defaultMetric: 645,
    statuses: ['Marca Válida', 'Nulo Tabla', 'Final Top 8'],
    presets: ['Salto en Largo', 'Salto en Alto', 'Lanzamiento Bala', 'Jabalina 700g'],
    checklist: ['Rastrillado de foso parejo', 'Cinta métrica en cero verificada', 'Peso de implemento homologado'],
    matrixSlots: ['Salto Largo', 'Salto Triple', 'Salto Alto', 'Garrocha', 'Bala / Disco', 'Jabalina'],
    ctaLabel: 'Cargar Intento',
  },

  // Área 84: Surf, Bodyboard y Deportes de Oleaje
  srf_parte_oleaje_viento_tablas: {
    layout: 'split_inspector',
    accent: 'sky',
    areaLabel: 'Área 84 · Surf & Deportes Ola',
    title: 'Parte de Swell, Viento Offshore & Quiver de Tablas',
    subtitle: 'Diagnóstico de condiciones marinas, recomendación de litraje y mantenimiento de quillas/neoprene',
    primaryLabel: 'Playa / Sesión',
    primaryPlaceholder: 'Ej: Biología · Swell SE 1.4m / 11s',
    secondaryLabel: 'Viento / Tabla',
    secondaryPlaceholder: 'Ej: Offshore NW 12 km/h · Shortboard 31L',
    metricLabel: 'Índice Ola (/10)',
    metricUnit: 'pts',
    defaultMetric: 8,
    statuses: ['Condición Óptima', 'Viento Cruzado', 'Alerta Tormenta'],
    presets: ['Swell Limpio Offshore', 'Clase Espuma Principiante', 'Reparación Quilla', 'Check Neoprene 4/3mm'],
    checklist: ['Leash revisado sin cortes', 'Parafina aplicada según agua °C', 'Canal de entrada identificado'],
    ctaLabel: 'Publicar Parte Mar',
  },
  srf_baterias_heats_prioridad: {
    layout: 'kanban_lanes',
    accent: 'amber',
    areaLabel: 'Área 84 · Surf & Deportes Ola',
    title: 'Baterías (Heats), Prioridad en Pico & Escala 1–10',
    subtitle: 'Gestión de mangas eliminatorias por colores de lycra, prioridad de remada y sumatoria de 2 olas',
    primaryLabel: 'Competidor / Heat',
    primaryPlaceholder: 'Ej: Lycra Roja · Heat 3 Semifinal',
    secondaryLabel: 'Mejores 2 Olas',
    secondaryPlaceholder: 'Ej: Ola 1 (7.40) + Ola 4 (6.85) = 14.25',
    metricLabel: 'Puntaje Heat (x10)',
    metricUnit: 'pts',
    defaultMetric: 142,
    statuses: ['En el Agua', 'Clasificado', 'Eliminado'],
    presets: ['Heat 20 min 4 Surfers', 'Prioridad 1 Roja', 'Interferencia Detectada', 'Cambio Marea'],
    checklist: ['Lycras entregadas en carpa', 'Bocina y banderas operativas', 'Guardavidas en moto de agua'],
    ctaLabel: 'Cerrar Batería',
  },

  // Área 85: Deportes de Nieve, Esquí y Snowboard
  nv_pases_alquiler_fijaciones: {
    layout: 'pass_qr_cards',
    accent: 'cyan',
    areaLabel: 'Área 85 · Nieve & Montaña',
    title: 'Forfaits QR, Rental & Cálculo Seguro DIN Fijaciones',
    subtitle: 'Emisión de pases de montaña, control de botas/tablas y ajuste normativo DIN según peso y nivel',
    primaryLabel: 'Esquiador / Forfait',
    primaryPlaceholder: 'Ej: M. Ledesma · Pase 5 Días #NV-904',
    secondaryLabel: 'Equipo / Ajuste DIN',
    secondaryPlaceholder: 'Ej: Esquí 170cm · Bota 305mm · DIN 6.5',
    metricLabel: 'DIN x10',
    metricUnit: 'din',
    defaultMetric: 65,
    statuses: ['Forfait Activo', 'Ajustado Rental', 'Devuelto'],
    presets: ['Rental Principiante DIN', 'Pase Temporada QR', 'Service Encerado', 'Cambio Bota'],
    checklist: ['Largo de suela medido en mm', 'Torque de puntera y talonera probado', 'Frenos de esquí operativos'],
    ctaLabel: 'Emitir Rental / Pase',
  },
  nv_parte_nieve_grupos_montana: {
    layout: 'checklist_onboarding',
    accent: 'indigo',
    areaLabel: 'Área 85 · Nieve & Montaña',
    title: 'Parte de Pistas, Condición de Nieve & Seguridad ARVA',
    subtitle: 'Estado de apertura por dificultad de pista, visibilidad, riesgo de avalancha y chequeo ARVA-pala-sonda',
    primaryLabel: 'Sector / Grupo',
    primaryPlaceholder: 'Ej: Pista Azul Filo · Nivel 2',
    secondaryLabel: 'Nieve / Temperatura',
    secondaryPlaceholder: 'Ej: Pisa 65cm · -4°C · Viento 18 km/h',
    metricLabel: 'Base Nieve (cm)',
    metricUnit: 'cm',
    defaultMetric: 85,
    statuses: ['Pista Abierta', 'Precaución Niebla', 'Cerrada Viento'],
    presets: ['Check ARVA 457 kHz', 'Pista Verde Escuela', 'Fuera de Pista Guía', 'Simulacro Rescate'],
    checklist: ['ARVA en emisión con batería >70%', 'Pala y sonda en mochila guía', 'Casco y antiparras obligatorios'],
    ctaLabel: 'Confirmar Parte',
  },

  // Área 86: Ajedrez, Deportes de Mente y Ranking Elo
  ajz_suizo_pareos_reloj: {
    layout: 'live_timer_console',
    accent: 'indigo',
    areaLabel: 'Área 86 · Ajedrez & Mentes',
    title: 'Sistema Suizo, Reloj Fischer Dual & Variación Elo',
    subtitle: 'Control de partidas rápidas/clásicas con incremento por jugada, pareos por mesa y delta Elo FIDE',
    primaryLabel: 'Mesa / Partida',
    primaryPlaceholder: 'Ej: Mesa 01 · A. Gómez (1840) vs L. Paz (1790)',
    secondaryLabel: 'Ritmo / Resultado',
    secondaryPlaceholder: 'Ej: 15+10 Fischer · 1–0 (+8.4 Elo)',
    metricLabel: 'Elo Ganador',
    metricUnit: 'elo',
    defaultMetric: 1848,
    statuses: ['En Juego', 'Planilla Firmada', 'Tablas Acordadas'],
    presets: ['Ritmo 90+30 Clásico', 'Rápidas 15+10', 'Blitz 3+2', 'Desempate Buchholz'],
    checklist: ['Reloj configurado con incremento', 'Planilla anotada por ambos', 'Firma de resultado en mesa arbitral'],
    ctaLabel: 'Registrar Partida',
  },
  ajz_problemas_aperturas_ranking: {
    layout: 'comparison_table',
    accent: 'emerald',
    areaLabel: 'Área 86 · Ajedrez & Mentes',
    title: 'Repertorio de Aperturas, Finales & Escalafón Interno',
    subtitle: 'Comparativa de winrate por código ECO, precisión táctica en problemas y ranking mensual del club',
    primaryLabel: 'Jugador / Variante',
    primaryPlaceholder: 'Ej: Defensa Siciliana Najdorf (B90)',
    secondaryLabel: 'Color / Score',
    secondaryPlaceholder: 'Ej: Negras · 14/20 pts (70% winrate)',
    metricLabel: 'Efectividad (%)',
    metricUnit: '%',
    defaultMetric: 70,
    statuses: ['Preparación OK', 'En Estudio', 'Repasar Final'],
    presets: ['Gambito de Dama D30', 'Siciliana B90', 'Finales de Torres', 'Táctica Mate en 3'],
    checklist: ['Líneas críticas anotadas', 'Errores frecuentes revisados', 'Serie de 20 puzzles completada'],
    ctaLabel: 'Guardar Repertorio',
  },

  // Área 87: Skateboarding, BMX Freestyle y Cultura Urbana
  urb_rondas_trucos_puntaje: {
    layout: 'voting_poll_board',
    accent: 'rose',
    areaLabel: 'Área 87 · Skate, BMX & Urbano',
    title: 'Pasadas 45s, Best Trick & Jurado Olímpico 0–100',
    subtitle: 'Evaluación multipanel de 3 jueces para Street/Park y Best Trick con promedio oficial automático',
    primaryLabel: 'Rider / Categoría',
    primaryPlaceholder: 'Ej: F. Acuña · Skate Street Open',
    secondaryLabel: 'Truco / Línea',
    secondaryPlaceholder: 'Ej: Kickflip Backside Lipslide · Promedio 84.5',
    metricLabel: 'Puntaje Final (/100)',
    metricUnit: 'pts',
    defaultMetric: 85,
    statuses: ['Pasada Validada', 'Best Trick Top', 'En Revisión'],
    presets: ['Pasada 45 Segundos', 'Best Trick Baranda', 'BMX Park Bowl', 'Desempate Final'],
    checklist: ['Pista despejada de otros riders', '3 tarjetas de jueces cargadas', 'Tiempo de pasada respetado'],
    ctaLabel: 'Publicar Puntaje',
  },
  urb_rampas_cascos_protecciones: {
    layout: 'checklist_onboarding',
    accent: 'amber',
    areaLabel: 'Área 87 · Skate, BMX & Urbano',
    title: 'Inspección de Rampas, Bowls & Protecciones Obligatorias',
    subtitle: 'Control técnico de transiciones, tornillería, copings, uso de casco y préstamos de protecciones',
    primaryLabel: 'Módulo / Rider',
    primaryPlaceholder: 'Ej: Bowl Principal · Copa Metálica',
    secondaryLabel: 'Estado / Protecciones',
    secondaryPlaceholder: 'Ej: Superficie seca · Casco y rodilleras OK',
    metricLabel: 'Riders en Pista',
    metricUnit: 'riders',
    defaultMetric: 14,
    statuses: ['Pista Habilitada', 'Mantenimiento Menor', 'Cerrada Lluvia'],
    presets: ['Check Copings & Tornillos', 'Kit Casco + Muñequeras', 'Secado de Bowl', 'Control Pegs BMX'],
    checklist: ['Sin tornillos salientes ni astillas', 'Casco abrochado en menores', 'Botiquín junto a mesa de pista'],
    ctaLabel: 'Validar Skatepark',
  },

  // Área 88: Frontón, Pelota Paleta, Padel-Wall y Squash
  frt_torneos_fronton_tanteador: {
    layout: 'kanban_lanes',
    accent: 'emerald',
    areaLabel: 'Área 88 · Frontón & Squash',
    title: 'Tanteador Frontón / Squash, Sets & Control Let/Stroke',
    subtitle: 'Marcador en vivo a 11, 15 o 30 tantos con registro de decisiones arbitrales Let y Stroke',
    primaryLabel: 'Partido / Pareja',
    primaryPlaceholder: 'Ej: Cuartos Trinquete · Gómez/Díaz vs Ruiz/Paz',
    secondaryLabel: 'Marcador / Incidencia',
    secondaryPlaceholder: 'Ej: Set 1: 15-12 · 2 Let · Sin Stroke',
    metricLabel: 'Tantos Ganador',
    metricUnit: 'pts',
    defaultMetric: 15,
    statuses: ['En Cancha', 'Set Cerrado', 'Finalizado'],
    presets: ['Set Squash a 11', 'Paleta a 15 Tantos', 'Frontón a 30', 'Registro Let/Stroke'],
    checklist: ['Gafas protectoras en menores/dobles', 'Chapa metálica verificada', 'Marcador visible al público'],
    ctaLabel: 'Guardar Partido',
  },
  frt_canchas_fronton_pelotas: {
    layout: 'meter_bars',
    accent: 'sky',
    areaLabel: 'Área 88 · Frontón & Squash',
    title: 'Turnos de Trinquete / Cristal & Punto de Pelotas',
    subtitle: 'Control de ocupación de trinquetes, desgaste de pelotas por temperatura y mantenimiento de paredes',
    primaryLabel: 'Cancha / Implemento',
    primaryPlaceholder: 'Ej: Trinquete Central · Bola Doble Punto',
    secondaryLabel: 'Estado / Temperatura',
    secondaryPlaceholder: 'Ej: Pared seca · Presión 19°C óptima',
    metricLabel: 'Ocupación (%)',
    metricUnit: '%',
    defaultMetric: 78,
    statuses: ['Disponible', 'Reservada Torneo', 'Pintura/Reparación'],
    presets: ['Trinquete Norte', 'Cancha Cristal #2', 'Bola Punto Amarillo', 'Préstamo Paleta'],
    checklist: ['Piso antideslizante limpio', 'Iluminación sin reflejos', 'Stock de bolas nuevas en recepción'],
    ctaLabel: 'Actualizar Cancha',
  },

  // Área 89: Deportes sobre Hielo, Ice Hockey y Curling
  hie_turnos_lineas_zamboni: {
    layout: 'timeline_schedule',
    accent: 'amber',
    areaLabel: 'Área 89 · Deportes de Hielo',
    title: 'Reloj de Líneas (45s), Penalidades & Ciclo Zamboni',
    subtitle: 'Temporizador táctico de cambios de línea de 45s, banco de penalidades y ventana de pulido de hielo',
    primaryLabel: 'Línea / Bloque Hielo',
    primaryPlaceholder: 'Ej: Línea 1 Ataque · Turno 45s',
    secondaryLabel: 'Estado Hielo / Penalidad',
    secondaryPlaceholder: 'Ej: Hielo -4.5°C · Zamboni en 12 min',
    metricLabel: 'Duración (seg)',
    metricUnit: 'seg',
    defaultMetric: 45,
    statuses: ['En Hielo', 'Cambio de Línea', 'Ciclo Zamboni'],
    presets: ['Shift 45s Línea 1', 'Power Play 2 min', 'Pulido Zamboni', 'Despeje Arco'],
    checklist: ['Puertas de banco trancadas', 'Zamboni con tanque agua caliente listo', 'Protectores cervicales verificados'],
    ctaLabel: 'Registrar Bloque',
  },
  hie_pista_patines_afilado_curling: {
    layout: 'split_inspector',
    accent: 'teal',
    areaLabel: 'Área 89 · Deportes de Hielo',
    title: 'Afilado de Cuchillas, Cascos & Pistas de Curling',
    subtitle: 'Taller de afilado por radio hollow (1/2" / 5/8"), pebbling de pistas de curling y alquiler de patines',
    primaryLabel: 'Patín / Pista Curling',
    primaryPlaceholder: 'Ej: Par #42 Bauer · Afilado Hollow 1/2"',
    secondaryLabel: 'Técnico / Pebbling',
    secondaryPlaceholder: 'Ej: Filo uniforme · Piedras calibradas',
    metricLabel: 'Horas Uso Post-Filo',
    metricUnit: 'hs',
    defaultMetric: 6,
    statuses: ['Filo Óptimo', 'Requiere Afilado', 'En Taller'],
    presets: ['Afilado 1/2" Estándar', 'Afilado 5/8" Velocidad', 'Pebbling Curling', 'Desinfección Botas'],
    checklist: ['Rebaba eliminada con piedra manual', 'Punteras y cordones sin desgaste', 'Escobas de curling limpias'],
    ctaLabel: 'Registrar Taller',
  },

  // Área 90: Cricket, Lacrosse y Deportes Alternativos
  crl_overs_wickets_cuartos: {
    layout: 'interactive_calculator',
    accent: 'violet',
    areaLabel: 'Área 90 · Cricket & Lacrosse',
    title: 'Calculadora Overs, Wickets, Run Rate & Cuartos Lacrosse',
    subtitle: 'Cálculo en tiempo real de Current Run Rate (CRR), Required Run Rate (RRR) y proyección de innings',
    primaryLabel: 'Encuentro / Inning',
    primaryPlaceholder: 'Ej: T20 Liga · Inning 2 · Over 14.2',
    secondaryLabel: 'Marcador / Proyección',
    secondaryPlaceholder: 'Ej: 118/4 · CRR 8.23 · RRR 9.18',
    metricLabel: 'Carreras (Runs)',
    metricUnit: 'runs',
    defaultMetric: 118,
    statuses: ['En Curso', 'Inning Cerrado', 'Victoria Lograda'],
    presets: ['T20 20 Overs', 'One-Day 50 Overs', 'Cuarto Lacrosse 15m', 'Powerplay 6 Overs'],
    checklist: ['Bates y cascos con grilla revisados', 'Stumps y bails alineados', 'Bolas de reserva en mesa'],
    ctaLabel: 'Guardar Planilla',
  },
  crl_cascos_sticks_campos: {
    layout: 'compact_accordion_faq',
    accent: 'cyan',
    areaLabel: 'Área 90 · Cricket & Lacrosse',
    title: 'Equipamiento Sticks, Pads, Bolas & Normas de Campo',
    subtitle: 'Inspección de mallas de sticks de lacrosse, pads de piernas de cricket, cascos y marcado de pitch',
    primaryLabel: 'Kit / Regla Verificada',
    primaryPlaceholder: 'Ej: Stick Ataque · Profundidad malla OK',
    secondaryLabel: 'Detalle Inspección',
    secondaryPlaceholder: 'Ej: Bola pasa por debajo del marco · Pads OK',
    metricLabel: 'Equipos Aptos',
    metricUnit: 'kits',
    defaultMetric: 18,
    statuses: ['Homologado', 'Ajuste Malla', 'Reemplazo'],
    presets: ['Check Profundidad Stick', 'Casco Lacrosse NOCSAE', 'Pads Bateador Cricket', 'Marcado Crease & Pitch'],
    checklist: ['Protector bucal obligatorio en bolsillo', 'Cabezal de stick sin fisuras', 'Wicket demarcado sin pozos'],
    ctaLabel: 'Registrar Chequeo',
  },

  // Área 91: Carreras de Orientación, Aventura y Navegación
  ori_balizas_brujula_mapas: {
    layout: 'matrix_grid',
    accent: 'emerald',
    areaLabel: 'Área 91 · Orientación & Aventura',
    title: 'Matriz de Balizas, Rumbos con Brújula & Mapas IOF',
    subtitle: 'Control de orden de balizas electrónicas, trazado de rumbos magnéticos y escalas topográficas 1:10.000',
    primaryLabel: 'Circuito / Baliza',
    primaryPlaceholder: 'Ej: Circuito Élite 6.8 km · Baliza #34',
    secondaryLabel: 'Rumbo / Referencia',
    secondaryPlaceholder: 'Ej: 138° SE · Collado Norte · 420m',
    metricLabel: 'Desnivel (+m)',
    metricUnit: 'm+',
    defaultMetric: 240,
    statuses: ['Baliza Colocada', 'Chip Verificado', 'Retirada'],
    presets: ['Baliza #31 Salida', 'Tramo Largo 1.2 km', 'Control Electrónico SI', 'Mapa Escala 1:10.000'],
    checklist: ['Pinza mecánica de respaldo instalada', 'Código numérico visible en prisma', 'Coordenadas GPS verificadas'],
    matrixSlots: ['Largada', 'Baliza #31', 'Baliza #32', 'Baliza #33', 'Baliza #34', 'Llegada Meta'],
    ctaLabel: 'Guardar Baliza',
  },
  ori_kit_supervivencia_rastreo: {
    layout: 'checklist_onboarding',
    accent: 'rose',
    areaLabel: 'Área 91 · Orientación & Aventura',
    title: 'Check de Mochila Obligatoria, Baliza SOS & Largadas',
    subtitle: 'Verificación de elementos de seguridad en montaña y aventura antes de autorizar la largada',
    primaryLabel: 'Corredor / Binomio',
    primaryPlaceholder: 'Ej: Dorsal #208 · Binomio Mixto 42K',
    secondaryLabel: 'Tracker / Elementos',
    secondaryPlaceholder: 'Ej: Tracker GPS-14 · Manta, silbato y 1.5L OK',
    metricLabel: 'Batería Tracker (%)',
    metricUnit: '%',
    defaultMetric: 98,
    statuses: ['Apto Largada', 'Falta Elemento', 'Finalizado Meta'],
    presets: ['Manta Térmica + Silbato', 'Tracker Satelital OK', 'Agua 1.5L + Campera', 'Linterna Frontal Carga'],
    checklist: ['Teléfono con batería >85% y bolsa estanca', 'Manta aluminizada y silbato accesibles', 'Tracker emitiendo en consola central'],
    ctaLabel: 'Autorizar Largada',
  },

  // Área 92: Operación de Estadio, Molinetes y Ticketing
  estd_molinetes_sectores_aforo: {
    layout: 'meter_bars',
    accent: 'rose',
    areaLabel: 'Área 92 · Estadio & Ticketing',
    title: 'Aforo en Vivo por Tribuna, Molinetes & Flujo de Ingreso',
    subtitle: 'Monitoreo en tiempo real de ocupación por sector, velocidad de validación QR y topes de seguridad',
    primaryLabel: 'Tribuna / Puerta',
    primaryPlaceholder: 'Ej: Platea Norte · Molinetes 4 a 8',
    secondaryLabel: 'Flujo / Alerta',
    secondaryPlaceholder: 'Ej: 42 ingresos/min · 82% ocupación',
    metricLabel: 'Espectadores Dentro',
    metricUnit: 'pers',
    defaultMetric: 1450,
    statuses: ['Ingreso Fluido', 'Congestión Puerta', 'Aforo Completo'],
    presets: ['Popular Local', 'Platea Preferencial', 'Palcos & Prensa', 'Puerta Visitante'],
    checklist: ['Lectores QR y respaldo offline activos', 'Vallas de pre-filtro ordenadas', 'Salidas de emergencia despejadas'],
    ctaLabel: 'Registrar Conteo',
  },
  estd_entradas_reventa_abonos: {
    layout: 'pass_qr_cards',
    accent: 'indigo',
    areaLabel: 'Área 92 · Estadio & Ticketing',
    title: 'Abonos Matchday QR, Cesión de Butaca & Reventa Oficial',
    subtitle: 'Gestión nominal con DNI, transferencia segura entre socios y liberación de ubicaciones no utilizadas',
    primaryLabel: 'Abonado / Entrada',
    primaryPlaceholder: 'Ej: Socio #8812 · Sector B Fila 6 Butaca 14',
    secondaryLabel: 'Modalidad / Valor ARS$',
    secondaryPlaceholder: 'Ej: Cesión a Socio Invitado · QR Rotativo',
    metricLabel: 'Valor Nominal (ARS$)',
    metricUnit: 'ARS$',
    defaultMetric: 18500,
    statuses: ['QR Activo', 'Butaca Cedida', 'Validada Puerta'],
    presets: ['Abono Temporada QR', 'Liberar Butaca Hoy', 'Cesión Entre Socios', 'Entrada Invitado DNI'],
    checklist: ['DNI vinculado al código QR', 'Cuota social al día', 'Transferencia confirmada antes de 2h'],
    ctaLabel: 'Emitir / Ceder Pase',
  },

  // Área 93: Analítica Predictiva, Carga ACWR e Inteligencia Aplicada
  ia_riesgo_fatiga_tendencias: {
    layout: 'interactive_calculator',
    accent: 'violet',
    areaLabel: 'Área 93 · IA & Predicción',
    title: 'Simulador ACWR (Carga Aguda/Crónica) & Riesgo de Fatiga',
    subtitle: 'Cálculo de índice ACWR 7d/28d, descanso y DOMS para detectar picos de sobrecarga muscular',
    primaryLabel: 'Jugador / Microciclo',
    primaryPlaceholder: 'Ej: Plantel Superior · Semana 14 · Extremos',
    secondaryLabel: 'Ratio ACWR / Lectura',
    secondaryPlaceholder: 'Ej: ACWR 1.18 (Zona Óptima) · Sueño 7.8h',
    metricLabel: 'Índice ACWR (x100)',
    metricUnit: 'pts',
    defaultMetric: 118,
    statuses: ['Zona Óptima', 'Precaución Pico', 'Sobrecarga Alta'],
    presets: ['Carga Aguda 7d', 'Media Crónica 28d', 'Alerta ACWR > 1.50', 'Readiness Óptimo'],
    checklist: ['Datos sRPE completos últimos 7 días', 'Cuestionario wellness matinal cargado', 'Validado con Preparador Físico'],
    ctaLabel: 'Guardar Análisis',
  },
  ia_recomendaciones_microciclo: {
    layout: 'split_inspector',
    accent: 'sky',
    areaLabel: 'Área 93 · IA & Predicción',
    title: 'Sugerencias Inteligentes de Ajuste de Microciclo',
    subtitle: 'Recomendaciones prácticas de descarga de volumen o regenerativo según minutos acumulados y alertas',
    primaryLabel: 'Recomendación / Grupo',
    primaryPlaceholder: 'Ej: Titulares +75 min · Bajar 30% volumen MD+2',
    secondaryLabel: 'Acción Sugerida',
    secondaryPlaceholder: 'Ej: Reemplazar sprints >85% por técnica y movilidad',
    metricLabel: 'Ajuste Carga (%)',
    metricUnit: '%',
    defaultMetric: -30,
    statuses: ['Pendiente Staff', 'Aplicada en Sesión', 'Descartada DT'],
    presets: ['Descarga Titulares MD+2', 'Compensatorio Suplentes', 'Preventivo Isquios', 'Recuperación Viaje'],
    checklist: ['Revisado en mesa de staff DT/PF', 'Comunicado a grupo asignado', 'Impacto medido al finalizar semana'],
    ctaLabel: 'Aplicar Ajuste',
  },

  // Área 94: Laboratorio de Fuerza Isocinética y Plataformas CMJ
  fiso_plataforma_cmj_asimetria: {
    layout: 'comparison_table',
    accent: 'teal',
    areaLabel: 'Área 94 · Lab Fuerza & CMJ',
    title: 'Plataforma de Fuerza CMJ, Tiempo Vuelo & Asimetría LSI%',
    subtitle: 'Cálculo biomecánico de altura de salto CMJ y simetría bilateral izquierda/derecha con umbral del 10%',
    primaryLabel: 'Deportista / Test',
    primaryPlaceholder: 'Ej: M. Albarracín · CMJ Bilateral',
    secondaryLabel: 'Altura / Simetría LSI%',
    secondaryPlaceholder: 'Ej: 41.2 cm · Izq 1380N vs Der 1420N (LSI 97.2%)',
    metricLabel: 'Altura CMJ (mm)',
    metricUnit: 'mm',
    defaultMetric: 412,
    statuses: ['Simétrico <10%', 'Asimetría Leve', 'Alerta >10% RTP'],
    presets: ['CMJ Sin Contramovimiento', 'Drop Jump 30cm', 'Test Post-Lesión LCA', 'Control Semanal'],
    checklist: ['Calibración en cero de celdas', '3 intentos válidos con manos en cintura', 'Comparado contra baseline pretemporada'],
    ctaLabel: 'Guardar Test CMJ',
  },
  fiso_dinamometria_isocinetica_hq: {
    layout: 'kanban_lanes',
    accent: 'amber',
    areaLabel: 'Área 94 · Lab Fuerza & CMJ',
    title: 'Dinamometría Isocinética, Ratio H:Q & Alta Funcional',
    subtitle: 'Control de torque pico cuádriceps/isquiosurales (60°/s y 180°/s) y criterios objetivos de Return to Play',
    primaryLabel: 'Evaluado / Articulación',
    primaryPlaceholder: 'Ej: J. Pereyra · Rodilla Der 60°/s',
    secondaryLabel: 'Torque / Ratio H:Q',
    secondaryPlaceholder: 'Ej: Cuád 240 Nm · Isquio 156 Nm (H:Q 0.65)',
    metricLabel: 'Ratio H:Q (%)',
    metricUnit: '%',
    defaultMetric: 65,
    statuses: ['Programado', 'En Evaluación', 'Alta Biomecánica'],
    presets: ['Test 60°/s Fuerza', 'Test 180°/s Potencia', 'Ratio H:Q >= 60%', 'Criterio Alta RTP'],
    checklist: ['Alineación de eje articular', 'Entrada en calor bici 8 min previa', 'Autorizado por Kinesiólogo/Médico'],
    ctaLabel: 'Registrar Dinamometría',
  },

  // Área 95: Autonomía Energética, Solar y Gestión Hídrica
  enr_paneles_solares_baterias: {
    layout: 'meter_bars',
    accent: 'emerald',
    areaLabel: 'Área 95 · Energía & Agua Pro',
    title: 'Generación Solar kWp, Bancos de Baterías & Ahorro ARS$',
    subtitle: 'Simulación y monitoreo de generación fotovoltaica en techos de sede y reducción de factura eléctrica ARS$',
    primaryLabel: 'Planta / Techo Sede',
    primaryPlaceholder: 'Ej: Techo Gimnasio Norte · 45 kWp',
    secondaryLabel: 'Generación / Ahorro ARS$',
    secondaryPlaceholder: 'Ej: 5.400 kWh/mes · Ahorro ARS$ 972.000',
    metricLabel: 'Generación Mensual (kWh)',
    metricUnit: 'kWh',
    defaultMetric: 5400,
    statuses: ['Inyectando Red', 'Batería Respaldo', 'Limpieza Paneles'],
    presets: ['Inversor On-Grid 45kWp', 'Respaldo Iluminación LED', 'Lectura Medidor Bidireccional', 'Balance Mensual ARS$'],
    checklist: ['Inversores sin códigos de falla', 'Limpieza trimestral de polvo', 'Lectura comparada con factura eléctrica'],
    ctaLabel: 'Guardar Lectura Solar',
  },
  enr_cosecha_lluvia_riego_eficiente: {
    layout: 'timeline_schedule',
    accent: 'cyan',
    areaLabel: 'Área 95 · Energía & Agua Pro',
    title: 'Cisternas de Lluvia, Recirculación & Riego Eficiente',
    subtitle: 'Programación de recuperación pluvial, filtración de natatorios y riego nocturno de campos',
    primaryLabel: 'Cisterna / Circuito',
    primaryPlaceholder: 'Ej: Cisterna Tribuna Sur · 25.000 L',
    secondaryLabel: 'Uso / Ahorro Hídrico',
    secondaryPlaceholder: 'Ej: Riego Cancha 1 Nocturno · -38% agua red',
    metricLabel: 'Reserva Disponible (L)',
    metricUnit: 'L',
    defaultMetric: 18500,
    statuses: ['Nivel Alto', 'Riego Programado', 'Limpieza Filtros'],
    presets: ['Llenado por Lluvia', 'Riego Nocturno 04:00', 'Retrolavado Natatorio', 'Control Caudalímetro'],
    checklist: ['Filtros de hojas despejados', 'Sensor de nivel mínimo operativo', 'Presión de aspersores verificada'],
    ctaLabel: 'Agendar Ciclo Agua',
  },

  // Área 96: Activaciones Comerciales, Licencias y Derechos de Marca
  mrc_inventario_activos_matchday: {
    layout: 'matrix_grid',
    accent: 'amber',
    areaLabel: 'Área 96 · Marcas & Derechos',
    title: 'Matriz de Activos Comerciales, Estática LED & Mangas',
    subtitle: 'Catálogo estructurado de espacios patrocinables en estadio, indumentaria y transmisiones en ARS$',
    primaryLabel: 'Activo / Sponsor',
    primaryPlaceholder: 'Ej: Manga Izquierda Titular · Banco Regional',
    secondaryLabel: 'Vigencia / Canon ARS$',
    secondaryPlaceholder: 'Ej: Temporada 2026 · ARS$ 1.800.000/mes',
    metricLabel: 'Canon Mensual (ARS$)',
    metricUnit: 'ARS$',
    defaultMetric: 1800000,
    statuses: ['Contratado', 'Disponible Venta', 'Renovación'],
    presets: ['Pecho Camiseta', 'Cartelería LED Cancha', 'Naming Tribuna', 'Zócalo Streaming'],
    checklist: ['Manual de marca aprobado', 'Arte vectorial 300dpi entregado', 'Cláusula de exclusividad revisada'],
    matrixSlots: ['Pecho / Dorso', 'Mangas / Short', 'Estática LED', 'Arcos & Bancos', 'Back de Prensa', 'Streaming Vivo'],
    ctaLabel: 'Publicar Activo',
  },
  mrc_cumplimiento_entregables_contratos: {
    layout: 'kanban_lanes',
    accent: 'rose',
    areaLabel: 'Área 96 · Marcas & Derechos',
    title: 'Cumplimiento de Activaciones, Entregables & Proof-of-Play',
    subtitle: 'Seguimiento paso a paso de contraprestaciones pactadas con marcas (clínicas, menciones, entradas VIP)',
    primaryLabel: 'Entregable / Marca',
    primaryPlaceholder: 'Ej: Clínica Juvenil · Sponsor Bebidas',
    secondaryLabel: 'Evidencia / Fecha Límite',
    secondaryPlaceholder: 'Ej: 12 fotos + clip reel · Vence 28/12',
    metricLabel: 'Cumplimiento (%)',
    metricUnit: '%',
    defaultMetric: 85,
    statuses: ['Comprometido', 'En Producción', 'Proof-of-Play Enviado'],
    presets: ['Posteos Redes Mes', 'Presencia Jugadores', 'Hospitality Sponsor', 'Reporte Fin Temporada'],
    checklist: ['Logo visible sin obstrucciones', 'Capturas de transmisión guardadas', 'Informe PDF remitido al contacto'],
    ctaLabel: 'Registrar Entregable',
  },

  // Área 97: Privacidad de Datos, Consentimientos y Compliance Legal
  prv_consentimientos_imagen_datos: {
    layout: 'pass_qr_cards',
    accent: 'indigo',
    areaLabel: 'Área 97 · Privacidad & Legal',
    title: 'Credenciales de Consentimiento Imagen, Biometría & Menores',
    subtitle: 'Control nominal de autorizaciones vigentes para difusión de fotos/videos, acceso biométrico y menores',
    primaryLabel: 'Titular / Tutor Legal',
    primaryPlaceholder: 'Ej: V. Cáceres (Tutor de L. Cáceres Sub-14)',
    secondaryLabel: 'Alcance / Firma',
    secondaryPlaceholder: 'Ej: Imagen web sí · Biometría molinete sí · Vigente',
    metricLabel: 'Vigencia (meses)',
    metricUnit: 'meses',
    defaultMetric: 12,
    statuses: ['Consentimiento Vigente', 'Pendiente Firma', 'Revocado'],
    presets: ['Derechos Imagen Menores', 'Consentimiento QR/RFID', 'Cesión Ficha Médica', 'Renovación Anual'],
    checklist: ['Identidad de tutor verificada', 'Alcance explícito por canal', 'Copia firmada archivada'],
    ctaLabel: 'Registrar Consentimiento',
  },
  prv_registro_accesos_sensibles: {
    layout: 'compact_accordion_faq',
    accent: 'teal',
    areaLabel: 'Área 97 · Privacidad & Legal',
    title: 'Protocolos de Retención, Portabilidad & Accesos Sensibles',
    subtitle: 'Gestión de solicitudes ARCO (acceso, rectificación, cancelación) y políticas de resguardo de datos',
    primaryLabel: 'Solicitud / Política',
    primaryPlaceholder: 'Ej: Pedido ARCO #44 · Rectificación Domicilio',
    secondaryLabel: 'Responsable / Plazo',
    secondaryPlaceholder: 'Ej: Oficial Cumplimiento · Resuelto en 48h',
    metricLabel: 'Plazo Respuesta (hs)',
    metricUnit: 'hs',
    defaultMetric: 48,
    statuses: ['Atendida', 'En Verificación', 'Política Vigente'],
    presets: ['Solicitud Acceso Datos', 'Exportación Portabilidad', 'Baja Imagen Web', 'Revisión Semestral Logs'],
    checklist: ['Solicitante autenticado', 'Alcance auditado sin exponer terceros', 'Comprobante de cierre emitido'],
    ctaLabel: 'Registrar Gestión Legal',
  },

  // Área 98: Centro de Alto Rendimiento, Altura e Hipoxia
  car_camaras_hipoxia_saturacion: {
    layout: 'live_timer_console',
    accent: 'sky',
    areaLabel: 'Área 98 · CAR & Hipoxia',
    title: 'Simulador de Altitud, FiO2% & Monitor de Saturación SpO2',
    subtitle: 'Control de exposición en carpas/cámaras normobáricas (1500–4500m), FiO2% efectivo y seguridad SpO2',
    primaryLabel: 'Atleta / Cámara',
    primaryPlaceholder: 'Ej: N. Ríos · Cámara #2 (2800m)',
    secondaryLabel: 'FiO2% / SpO2 Basal',
    secondaryPlaceholder: 'Ej: FiO2 14.8% · SpO2 91% · FC 64 lpm',
    metricLabel: 'Altitud Simulada (m)',
    metricUnit: 'm',
    defaultMetric: 2800,
    statuses: ['Exposición Segura', 'Alerta SpO2 <85%', 'Sesión Completada'],
    presets: ['Simulación 2200m (16.0%)', 'Simulación 3000m (14.4%)', 'Control Oxímetro 15m', 'Protocolo IHT Intervalos'],
    checklist: ['Oxímetro de pulso calibrado', 'Supervisor presencial en sala', 'Suspender si SpO2 cae bajo 85%'],
    ctaLabel: 'Registrar Sesión Hipoxia',
  },
  car_aclimatacion_concentraciones: {
    layout: 'timeline_schedule',
    accent: 'violet',
    areaLabel: 'Área 98 · CAR & Hipoxia',
    title: 'Concentraciones en Altura, Fases de Aclimatación & Hematocrito',
    subtitle: 'Planificación cronológica de concentraciones en altura (Cachi/Tafí/Nevado), hidratación y retorno al llano',
    primaryLabel: 'Delegación / Stage',
    primaryPlaceholder: 'Ej: Fondo Atletismo · Cachi 2400m (21 días)',
    secondaryLabel: 'Fase / Adaptación',
    secondaryPlaceholder: 'Ej: Día 10 · Subida gradual carga aeróbica',
    metricLabel: 'Días en Altura',
    metricUnit: 'días',
    defaultMetric: 21,
    statuses: ['Fase Adaptación', 'Carga Específica', 'Retorno al Llano'],
    presets: ['Días 1–4 Adaptación', 'Días 5–16 Carga Principal', 'Ventana Post-Altura', 'Control Ferritina Previa'],
    checklist: ['Ferritina y hierro evaluados antes de viajar', 'Hidratación +20% por sequedad', 'Seguimiento diario de FC reposo'],
    ctaLabel: 'Programar Stage',
  },

  // Área 99: Operación de Copas Masivas, Sedes y Brigadas
  grv_acreditaciones_zonas_copa: {
    layout: 'pass_qr_cards',
    accent: 'rose',
    areaLabel: 'Área 99 · Copas & Voluntarios',
    title: 'Pases de Acreditación por Anillos (Campo, Prensa, VIP)',
    subtitle: 'Emisión de credenciales zonificadas con control de acceso por anillo para grandes eventos y copas',
    primaryLabel: 'Acreditado / Medio',
    primaryPlaceholder: 'Ej: E. Ferreyra · Prensa Gráfica Anillo 2',
    secondaryLabel: 'Zonas Permitidas',
    secondaryPlaceholder: 'Ej: Zona Mixta + Tribuna Prensa (Sin Vestuario)',
    metricLabel: 'Nivel Anillo (1–4)',
    metricUnit: 'anillo',
    defaultMetric: 2,
    statuses: ['Credencial Emitida', 'Activa en Sede', 'Anulada'],
    presets: ['Anillo 1 Campo Juego', 'Anillo 2 Zona Mixta', 'Anillo 3 Prensa/TV', 'Delegación Visitante'],
    checklist: ['Foto y DNI validados', 'Seguro de cobertura cargado', 'Código color de anillo impreso'],
    ctaLabel: 'Emitir Acreditación',
  },
  grv_brigadas_idiomas_turnos: {
    layout: 'voting_poll_board',
    accent: 'emerald',
    areaLabel: 'Área 99 · Copas & Voluntarios',
    title: 'Brigadas Multilingües, Mesas de Sedes & Cobertura de Turnos',
    subtitle: 'Asignación y votación de horarios por brigada (Recepción, Idiomas, Premiación, Hidratación)',
    primaryLabel: 'Brigada / Responsable',
    primaryPlaceholder: 'Ej: Brigada Idiomas EN/PT · Sede Central',
    secondaryLabel: 'Turno / Puesto',
    secondaryPlaceholder: 'Ej: Turno Mañana 08:00–14:00 · 12 voluntarios',
    metricLabel: 'Voluntarios Cubiertos',
    metricUnit: 'pers',
    defaultMetric: 12,
    statuses: ['Cobertura Completa', 'Falta Relevo', 'Turno Cerrado'],
    presets: ['Recepción Delegaciones', 'Punto Hidratación', 'Protocolo Premiación', 'Asistencia Bilingüe'],
    checklist: ['Pechera e identificación entregada', 'Radio VHF en canal de sede', 'Vianda y descanso programados'],
    ctaLabel: 'Confirmar Brigada',
  },

  // Área 100: Planificación Estratégica, Presupuesto y Simulación
  estg_simulador_presupuesto_plantel: {
    layout: 'interactive_calculator',
    accent: 'amber',
    areaLabel: 'Área 100 · Estrategia & Temporada',
    title: 'Simulador de Punto de Equilibrio & Presupuesto Temporada ARS$',
    subtitle: 'Modelado financiero mensual y anual en ARS$ comparando costos fijos/plantel contra ingresos reales',
    primaryLabel: 'Escenario / Temporada',
    primaryPlaceholder: 'Ej: Presupuesto Base 2026 · Primera + Formativas',
    secondaryLabel: 'Balance Proyectado ARS$',
    secondaryPlaceholder: 'Ej: Superávit ARS$ 1.250.000/mes · Margen +11%',
    metricLabel: 'Resultado Mensual (ARS$)',
    metricUnit: 'ARS$',
    defaultMetric: 1250000,
    statuses: ['Equilibrio Positivo', 'Ajuste Requerido', 'Aprobado CD'],
    presets: ['Escenario Conservador', 'Escenario Ascenso', 'Ajuste Inflación Trimestral', 'Reserva Contingencia 10%'],
    checklist: ['Contratos y viáticos incluidos', 'Morosidad estimada descontada', 'Validado por Tesorería y Presidencia'],
    ctaLabel: 'Guardar Escenario ARS$',
  },
  estg_escenarios_clasificacion_okrs: {
    layout: 'comparison_table',
    accent: 'indigo',
    areaLabel: 'Área 100 · Estrategia & Temporada',
    title: 'Tablero de Escenarios Deportivos & OKRs Anuales del Club',
    subtitle: 'Comparativa de objetivos clave (OKRs) por área: masa societaria, juveniles promovidos y retención',
    primaryLabel: 'Objetivo Estratégico (OKR)',
    primaryPlaceholder: 'Ej: Alcanzar 2.400 socios activos con retención 88%',
    secondaryLabel: 'Responsable / Avance',
    secondaryPlaceholder: 'Ej: Dirección General · 2.180 socios (91%)',
    metricLabel: 'Avance OKR (%)',
    metricUnit: '%',
    defaultMetric: 91,
    statuses: ['En Meta', 'Riesgo Desvío', 'Cumplido'],
    presets: ['OKR Socios Activos', 'OKR Promoción Cantera', 'OKR Superávit Operativo', 'OKR NPS > 60'],
    checklist: ['Métrica base inicial documentada', 'Hitos trimestrales revisados', 'Plan de acción si avance < 70%'],
    ctaLabel: 'Registrar OKR',
  },
};

export const SPORTPRO_NEW_20_MODULE_IDS = Object.keys(SPORTPRO_NEW_20_SPECS);

export const SportPro20NewAreasModuleView: React.FC<{
  moduleId: string;
  scopeKey: string;
}> = ({ moduleId, scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const spec = SPORTPRO_NEW_20_SPECS[moduleId];

  const [items, setItems] = useScopedState<UnifiedDomainRecord[]>(
    `sp20new_${moduleId}_${scopeKey}`,
    []
  );

  // 81) Exclusion 2m timer & 5-foul bonus
  const [exclSec, setExclSec] = useState(120);
  const [exclRunning, setExclRunning] = useState(false);
  const [localFouls, setLocalFouls] = useState(2);
  const [awayFouls, setAwayFouls] = useState(3);

  // 82) Bullpen Pitch Count & Rest Days
  const [pitches, setPitches] = useState(42);
  const [balls, setBalls] = useState(1);
  const [strikes, setStrikes] = useState(2);
  const [outs, setOuts] = useState(1);
  const [inning, setInning] = useState(4);

  // 83) Relay 4x100 / 4x400 Splits
  const [relayMode, setRelayMode] = useState<'4x100' | '4x400'>('4x100');
  const [leg1, setLeg1] = useState(10.95);
  const [leg2, setLeg2] = useState(10.42);
  const [leg3, setLeg3] = useState(10.68);
  const [leg4, setLeg4] = useState(10.55);

  // 84) Surf Swell & Quiver Volume
  const [swellM, setSwellM] = useState(1.4);
  const [periodSec, setPeriodSec] = useState(11);
  const [windType, setWindType] = useState<'offshore' | 'cross' | 'onshore'>('offshore');
  const [surferKg, setSurferKg] = useState(74);

  // 85) Ski DIN ISO 11088
  const [skierKg, setSkierKg] = useState(72);
  const [bootMm, setBootMm] = useState(305);
  const [skierLevel, setSkierLevel] = useState<1 | 2 | 3>(2);

  // 86) Chess Fischer Clock & ELO Delta
  const [whiteSec, setWhiteSec] = useState(900);
  const [blackSec, setBlackSec] = useState(900);
  const [chessInc, setChessInc] = useState(10);
  const [activeTurn, setActiveTurn] = useState<'white' | 'black' | null>(null);
  const [eloWhite, setEloWhite] = useState(1840);
  const [eloBlack, setEloBlack] = useState(1790);
  const [chessResult, setChessResult] = useState<1 | 0.5 | 0>(1);

  // 87) Skate / BMX 3-Judge Scorecard
  const [judge1, setJudge1] = useState(84.5);
  const [judge2, setJudge2] = useState(86.0);
  const [judge3, setJudge3] = useState(83.5);

  // 88) Fronton / Squash Scorer
  const [frtTarget, setFrtTarget] = useState<11 | 15 | 30>(15);
  const [frtScoreA, setFrtScoreA] = useState(11);
  const [frtScoreB, setFrtScoreB] = useState(9);
  const [frtLets, setFrtLets] = useState(2);

  // 89) Ice Hockey 45s Shift + Zamboni 15m
  const [shiftSec, setShiftSec] = useState(45);
  const [shiftRunning, setShiftRunning] = useState(false);
  const [activeLine, setActiveLine] = useState('Línea 1');

  // 90) Cricket Run Rate
  const [runsScored, setRunsScored] = useState(118);
  const [wicketsLost, setWicketsLost] = useState(4);
  const [oversBowled, setOversBowled] = useState(14.2);
  const [maxOvers, setMaxOvers] = useState(20);
  const [targetRuns, setTargetRuns] = useState(172);

  // 92) Stadium Tribune Sector Occupancy
  const [popCap] = useState(6000);
  const [popIn, setPopIn] = useState(4850);
  const [platCap] = useState(3200);
  const [platIn, setPlatIn] = useState(2410);
  const [vipCap] = useState(450);
  const [vipIn, setVipIn] = useState(380);

  // 93) ACWR Predictive Fatigue
  const [acuteLoad, setAcuteLoad] = useState(2480);
  const [chronicLoad, setChronicLoad] = useState(2100);
  const [sleepHours, setSleepHours] = useState(7.5);
  const [domsScore, setDomsScore] = useState(3);

  // 94) CMJ Force Plate & LSI%
  const [flightMs, setFlightMs] = useState(580);
  const [leftPeakN, setLeftPeakN] = useState(1380);
  const [rightPeakN, setRightPeakN] = useState(1420);

  // 95) Solar Array kWp & ARS$ Savings
  const [solarKwp, setSolarKwp] = useState(45);
  const [sunHours, setSunHours] = useState(4.8);
  const [kwhTariff, setKwhTariff] = useState(180);

  // 98) Hypoxia Altitude & SpO2
  const [altitudeM, setAltitudeM] = useState(2800);
  const [spo2Pct, setSpo2Pct] = useState(91);
  const [hypoxiaSec, setHypoxiaSec] = useState(2700);
  const [hypoxiaRunning, setHypoxiaRunning] = useState(false);

  // 100) Season Break-Even ARS$ Simulator
  const [payrollArs, setPayrollArs] = useState(6800000);
  const [opsArs, setOpsArs] = useState(2900000);
  const [duesArs, setDuesArs] = useState(6400000);
  const [sponsorsArs, setSponsorsArs] = useState(4550000);

  useEffect(() => {
    if (!exclRunning) return;
    const t = window.setInterval(() => {
      setExclSec((s) => {
        if (s > 1) return s - 1;
        setExclRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [exclRunning]);

  useEffect(() => {
    if (!activeTurn) return;
    const t = window.setInterval(() => {
      if (activeTurn === 'white') {
        setWhiteSec((s) => {
          if (s > 1) return s - 1;
          setActiveTurn(null);
          return 0;
        });
      } else {
        setBlackSec((s) => {
          if (s > 1) return s - 1;
          setActiveTurn(null);
          return 0;
        });
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeTurn]);

  useEffect(() => {
    if (!shiftRunning) return;
    const t = window.setInterval(() => {
      setShiftSec((s) => {
        if (s > 1) return s - 1;
        setShiftRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [shiftRunning]);

  useEffect(() => {
    if (!hypoxiaRunning) return;
    const t = window.setInterval(() => {
      setHypoxiaSec((s) => {
        if (s > 1) return s - 1;
        setHypoxiaRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [hypoxiaRunning]);

  if (!spec) return null;

  const surfaceCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls = 'bg-[var(--sp-surface-3)] border-[var(--sp-border)] text-[var(--sp-text)]';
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

  const fmtClock = (total: number) =>
    `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

  const renderSpecializedConsole = () => {
    if (moduleId === 'hbf_exclusiones_rotaciones_futsal') {
      return (
        <section className={`rounded-2xl border p-4 space-y-4 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Timer className="w-5 h-5 text-rose-500" />
              <div>
                <h3 className="text-sm font-semibold">Consola de Exclusión 2:00 &amp; Faltas Acumuladas</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sexta falta habilita doble penal sin barrera
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Registro Cancha · Exclusión ${fmtClock(exclSec)}`,
                  `Faltas Local ${localFouls} · Visita ${awayFouls}`,
                  exclSec,
                  localFouls >= 5 || awayFouls >= 5 ? 'Exclusión Activa' : 'Cuarteto en Cancha'
                )
              }
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Guardar en Planilla
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Reloj Exclusión</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{fmtClock(exclSec)}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setExclRunning((r) => !r)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {exclRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {exclRunning ? 'Pausar' : 'Iniciar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExclRunning(false);
                    setExclSec(120);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                  title="Reiniciar a 02:00"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Faltas Local {localFouls >= 5 ? '· En Bonus' : ''}
                </div>
                <div className="font-mono text-xl font-bold tabular-nums">{localFouls} / 5</div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setLocalFouls((f) => f + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => setLocalFouls(0)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                >
                  0
                </button>
              </div>
            </div>
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Faltas Visita {awayFouls >= 5 ? '· En Bonus' : ''}
                </div>
                <div className="font-mono text-xl font-bold tabular-nums">{awayFouls} / 5</div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setAwayFouls((f) => f + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => setAwayFouls(0)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                >
                  0
                </button>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'bsb_bullpen_conteo_lanzamientos') {
      const restDays =
        pitches <= 20 ? 0 : pitches <= 35 ? 1 : pitches <= 50 ? 2 : pitches <= 65 ? 3 : 4;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">
                Contador Pitch Smart en Vivo · Inning {inning} · Descanso sugerido: {restDays} días
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Regla Pitch Smart U16/U18: control automático de fatiga del brazo
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Salida Bullpen · ${pitches} envíos (Inning ${inning})`,
                  `Bolas ${balls} · Strikes ${strikes} · Outs ${outs} · Reposo ${restDays} días`,
                  pitches,
                  restDays >= 3 ? 'En Reposo' : 'En Loma'
                )
              }
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Conteo
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className={`rounded-xl border p-3 ${subCls}`}>
              <div className="text-slate-500 dark:text-slate-400">Lanzamientos</div>
              <div className="font-mono text-2xl font-bold tabular-nums my-1">{pitches}</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPitches((p) => p + 1)}
                  className="px-2.5 py-1 rounded bg-amber-600 text-white font-semibold cursor-pointer"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => setPitches(0)}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cero
                </button>
              </div>
            </div>
            {[
              { label: 'Bolas (0–3)', val: balls, max: 3, set: setBalls },
              { label: 'Strikes (0–2)', val: strikes, max: 2, set: setStrikes },
              { label: 'Outs (0–2)', val: outs, max: 2, set: setOuts },
              { label: 'Inning (1–9)', val: inning, max: 9, set: setInning },
            ].map((cell) => (
              <div key={cell.label} className={`rounded-xl border p-3 ${subCls}`}>
                <div className="text-slate-500 dark:text-slate-400">{cell.label}</div>
                <div className="font-mono text-2xl font-bold tabular-nums my-1">{cell.val}</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => cell.set((v) => (v >= cell.max ? 0 : v + 1))}
                    className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => cell.set(cell.label.startsWith('Inning') ? 1 : 0)}
                    className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    Reiniciar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (moduleId === 'atl_series_crono_postas') {
      const totalSec = leg1 + leg2 + leg3 + leg4;
      const avgSplit = totalSec / 4;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-500" />
              <h3 className="text-sm font-semibold">
                Calculadora Posta {relayMode} · Total: {totalSec.toFixed(2)}s · Promedio tramo: {avgSplit.toFixed(2)}s
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (relayMode === '4x100') {
                    setRelayMode('4x400');
                    setLeg1(47.2);
                    setLeg2(46.8);
                    setLeg3(47.5);
                    setLeg4(46.1);
                  } else {
                    setRelayMode('4x100');
                    setLeg1(10.95);
                    setLeg2(10.42);
                    setLeg3(10.68);
                    setLeg4(10.55);
                  }
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cambiar a {relayMode === '4x100' ? '4x400' : '4x100'}
              </button>
              <button
                type="button"
                onClick={() =>
                  quickSaveFromWidget(
                    `Posta ${relayMode} · ${totalSec.toFixed(2)}s`,
                    `Tramos: ${leg1.toFixed(2)} + ${leg2.toFixed(2)} + ${leg3.toFixed(2)} + ${leg4.toFixed(2)}`,
                    Math.round(totalSec),
                    'Marca Oficial'
                  )
                }
                className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold cursor-pointer"
              >
                Guardar Posta
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { label: 'Posta 1 (seg)', val: leg1, set: setLeg1 },
              { label: 'Posta 2 (seg)', val: leg2, set: setLeg2 },
              { label: 'Posta 3 (seg)', val: leg3, set: setLeg3 },
              { label: 'Posta 4 (seg)', val: leg4, set: setLeg4 },
            ].map((p) => (
              <div key={p.label}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">{p.label}</label>
                <input
                  type="number"
                  step="0.05"
                  min={5}
                  value={p.val}
                  onChange={(e) => p.set(Math.max(5, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (moduleId === 'srf_parte_oleaje_viento_tablas') {
      const windBonus = windType === 'offshore' ? 3 : windType === 'cross' ? 1 : -2;
      const surfScore = Math.min(10, Math.max(1, Math.round(swellM * 2.2 + periodSec * 0.35 + windBonus)));
      const recLiters = Math.round(surferKg * 0.42);
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Waves className="w-4 h-4 text-sky-500" />
              <h3 className="text-sm font-semibold">
                Índice de Surfeabilidad: {surfScore}/10 · Volumen Sugerido: {recLiters} L
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Parte Swell ${swellM}m / ${periodSec}s (${windType})`,
                  `Puntaje ${surfScore}/10 · Quiver sugerido ${recLiters}L para ${surferKg} kg`,
                  surfScore,
                  surfScore >= 7 ? 'Condición Óptima' : 'Viento Cruzado'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
            >
              Publicar Parte
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Altura Swell (m)</label>
              <input
                type="number"
                step="0.1"
                min={0.3}
                value={swellM}
                onChange={(e) => setSwellM(Math.max(0.3, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Período (seg)</label>
              <input
                type="number"
                min={4}
                value={periodSec}
                onChange={(e) => setPeriodSec(Math.max(4, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Dirección Viento</label>
              <select
                value={windType}
                onChange={(e) => setWindType(e.target.value as 'offshore' | 'cross' | 'onshore')}
                className={`w-full rounded-lg border px-2.5 py-1.5 ${inputCls}`}
              >
                <option value="offshore">Offshore (Tierra al Mar)</option>
                <option value="cross">Cruzado (Side-shore)</option>
                <option value="onshore">Onshore (Mar a Tierra)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Peso Surfista (kg)</label>
              <input
                type="number"
                min={30}
                value={surferKg}
                onChange={(e) => setSurferKg(Math.max(30, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'nv_pases_alquiler_fijaciones') {
      const baseCode = Math.max(1, Math.min(12, Math.round((skierKg / 12) + (skierLevel - 1) * 1.4 - (bootMm - 290) / 45)));
      const dinVal = Math.max(1.5, Math.min(12, Number((baseCode * 0.85).toFixed(1))));
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mountain className="w-4 h-4 text-cyan-500" />
              <h3 className="text-sm font-semibold">
                Calculadora ISO 11088 Fijación Ski · Ajuste DIN Recomendado: {dinVal.toFixed(1)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Calibración Rental · DIN ${dinVal.toFixed(1)}`,
                  `Peso ${skierKg} kg · Bota ${bootMm} mm · Nivel ${skierLevel}`,
                  Math.round(dinVal * 10),
                  'Ajustado Rental'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Ajuste DIN
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Peso Esquiador (kg)</label>
              <input
                type="number"
                min={20}
                value={skierKg}
                onChange={(e) => setSkierKg(Math.max(20, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Largo Suela Bota (mm)</label>
              <input
                type="number"
                min={210}
                max={360}
                value={bootMm}
                onChange={(e) => setBootMm(Math.max(210, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Perfil Técnico</label>
              <select
                value={skierLevel}
                onChange={(e) => setSkierLevel(Number(e.target.value) as 1 | 2 | 3)}
                className={`w-full rounded-lg border px-2.5 py-1.5 ${inputCls}`}
              >
                <option value={1}>Tipo I · Principiante / Cauteloso</option>
                <option value={2}>Tipo II · Intermedio / Todo Terreno</option>
                <option value={3}>Tipo III · Experto / Alta Velocidad</option>
              </select>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'ajz_suizo_pareos_reloj') {
      const expectedW = 1 / (1 + Math.pow(10, (eloBlack - eloWhite) / 400));
      const deltaW = Math.round(20 * (chessResult - expectedW));
      return (
        <section className={`rounded-2xl border p-4 space-y-4 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">
                Reloj Fischer Dual (+{chessInc}s) &amp; Variación Elo FIDE (K=20)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Blancas delta: {deltaW >= 0 ? `+${deltaW}` : deltaW} pts · Negras delta: {-deltaW >= 0 ? `+${-deltaW}` : -deltaW} pts
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Partida Suiza · ${eloWhite} vs ${eloBlack}`,
                  `Resultado ${chessResult === 1 ? '1-0' : chessResult === 0.5 ? '½-½' : '0-1'} · Delta ${deltaW >= 0 ? `+${deltaW}` : deltaW} Elo`,
                  eloWhite + deltaW,
                  chessResult === 0.5 ? 'Tablas Acordadas' : 'Planilla Firmada'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Cerrar Partida &amp; Elo
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center text-xs">
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Blancas ({eloWhite})</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{fmtClock(whiteSec)}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (activeTurn === 'white') setWhiteSec((s) => s + chessInc);
                  setActiveTurn('black');
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
              >
                {activeTurn === 'white' ? 'Pulsar Reloj' : 'Turno Blancas'}
              </button>
            </div>
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Negras ({eloBlack})</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{fmtClock(blackSec)}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (activeTurn === 'black') setBlackSec((s) => s + chessInc);
                  setActiveTurn('white');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-semibold cursor-pointer"
              >
                {activeTurn === 'black' ? 'Pulsar Reloj' : 'Turno Negras'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Incremento (s)</label>
                <input
                  type="number"
                  min={0}
                  value={chessInc}
                  onChange={(e) => setChessInc(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Resultado</label>
                <select
                  value={chessResult}
                  onChange={(e) => setChessResult(Number(e.target.value) as 1 | 0.5 | 0)}
                  className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`}
                >
                  <option value={1}>1 - 0 (Blancas)</option>
                  <option value={0.5}>½ - ½ (Tablas)</option>
                  <option value={0}>0 - 1 (Negras)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Elo Blancas</label>
                <input
                  type="number"
                  value={eloWhite}
                  onChange={(e) => setEloWhite(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Elo Negras</label>
                <input
                  type="number"
                  value={eloBlack}
                  onChange={(e) => setEloBlack(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'urb_rondas_trucos_puntaje') {
      const avg = Number(((judge1 + judge2 + judge3) / 3).toFixed(2));
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-semibold">
                Mesa de 3 Jueces (0–100) · Promedio Oficial: <span className="font-mono tabular-nums">{avg.toFixed(2)}</span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Pasada Calificada · ${avg.toFixed(2)} pts`,
                  `J1: ${judge1.toFixed(1)} · J2: ${judge2.toFixed(1)} · J3: ${judge3.toFixed(1)}`,
                  Math.round(avg),
                  'Pasada Validada'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Publicar Nota Oficial
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            {[
              { label: 'Juez 1 (Fluidez)', val: judge1, set: setJudge1 },
              { label: 'Juez 2 (Dificultad)', val: judge2, set: setJudge2 },
              { label: 'Juez 3 (Ejecución)', val: judge3, set: setJudge3 },
            ].map((j) => (
              <div key={j.label}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">{j.label}</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  value={j.val}
                  onChange={(e) => j.set(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (moduleId === 'frt_torneos_fronton_tanteador') {
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">
                Tanteador Set a {frtTarget} Tantos · Lets Registrados: {frtLets}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={frtTarget}
                onChange={(e) => setFrtTarget(Number(e.target.value) as 11 | 15 | 30)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
              >
                <option value={11}>Squash a 11</option>
                <option value={15}>Paleta a 15</option>
                <option value={30}>Frontón a 30</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  quickSaveFromWidget(
                    `Set Frontón/Squash · ${frtScoreA} - ${frtScoreB}`,
                    `Modalidad a ${frtTarget} · ${frtLets} Lets registrados`,
                    Math.max(frtScoreA, frtScoreB),
                    frtScoreA >= frtTarget || frtScoreB >= frtTarget ? 'Set Cerrado' : 'En Cancha'
                  )
                }
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Cerrar Set
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Pareja / Jugador A</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{frtScoreA}</div>
              </div>
              <button
                type="button"
                onClick={() => setFrtScoreA((s) => s + 1)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
              >
                +1
              </button>
            </div>
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Pareja / Jugador B</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{frtScoreB}</div>
              </div>
              <button
                type="button"
                onClick={() => setFrtScoreB((s) => s + 1)}
                className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
              >
                +1
              </button>
            </div>
            <div className={`rounded-xl border p-3 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Let / Vuelve</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{frtLets}</div>
              </div>
              <button
                type="button"
                onClick={() => setFrtLets((l) => l + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
              >
                +Let
              </button>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'hie_turnos_lineas_zamboni') {
      return (
        <section className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${surfaceCls}`}>
          <div className="flex items-center gap-3">
            <Timer className="w-5 h-5 text-amber-500" />
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Reloj de Cambio de Línea (45s) · Activa: {activeLine}
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums">{fmtClock(shiftSec)}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(['Línea 1', 'Línea 2', 'Línea 3', 'Línea 4'] as const).map((ln) => (
              <button
                key={ln}
                type="button"
                onClick={() => {
                  setActiveLine(ln);
                  setShiftSec(45);
                }}
                className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                  activeLine === ln
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                {ln}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShiftRunning((r) => !r)}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
            >
              {shiftRunning ? 'Pausar' : 'Iniciar Shift'}
            </button>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Turno ${activeLine} · ${shiftSec}s`,
                  'Cambio de línea registrado en pista de hielo',
                  45 - shiftSec,
                  'En Hielo'
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
            >
              Registrar Shift
            </button>
          </div>
        </section>
      );
    }

    if (moduleId === 'crl_overs_wickets_cuartos') {
      const wholeOvers = Math.floor(oversBowled);
      const ballsFrac = Math.round((oversBowled - wholeOvers) * 10);
      const decimalOvers = Math.max(0.16, wholeOvers + ballsFrac / 6);
      const crr = runsScored / decimalOvers;
      const remOvers = Math.max(0.16, maxOvers - decimalOvers);
      const rrr = Math.max(0, (targetRuns - runsScored) / remOvers);
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-violet-500" />
              <h3 className="text-sm font-semibold">
                Run Rate Calculator · {runsScored}/{wicketsLost} · CRR: {crr.toFixed(2)} · RRR: {rrr.toFixed(2)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Inning ${runsScored}/${wicketsLost} (Over ${oversBowled})`,
                  `CRR ${crr.toFixed(2)} · Objetivo ${targetRuns} (RRR ${rrr.toFixed(2)})`,
                  runsScored,
                  'En Curso'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Inning
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            {[
              { label: 'Carreras (Runs)', val: runsScored, set: setRunsScored },
              { label: 'Wickets (0–10)', val: wicketsLost, set: setWicketsLost },
              { label: 'Overs Jugados', val: oversBowled, set: setOversBowled },
              { label: 'Max Overs (T20/50)', val: maxOvers, set: setMaxOvers },
              { label: 'Objetivo (Target)', val: targetRuns, set: setTargetRuns },
            ].map((cell) => (
              <div key={cell.label}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">{cell.label}</label>
                <input
                  type="number"
                  step={cell.label.includes('Overs Jugados') ? '0.1' : '1'}
                  min={0}
                  value={cell.val}
                  onChange={(e) => cell.set(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (moduleId === 'estd_molinetes_sectores_aforo') {
      const totalCap = popCap + platCap + vipCap;
      const totalIn = popIn + platIn + vipIn;
      const occPct = Math.round((totalIn / totalCap) * 100);
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-semibold">
                Aforo Total Estadio: {totalIn.toLocaleString('es-AR')} / {totalCap.toLocaleString('es-AR')} ({occPct}%)
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Corte Molinetes · ${totalIn.toLocaleString('es-AR')} personas (${occPct}%)`,
                  `Popular ${popIn} · Platea ${platIn} · Palcos ${vipIn}`,
                  totalIn,
                  occPct >= 95 ? 'Aforo Completo' : 'Ingreso Fluido'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Registrar Corte Aforo
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {[
              { name: 'Popular Local', val: popIn, cap: popCap, set: setPopIn },
              { name: 'Platea Preferencial', val: platIn, cap: platCap, set: setPlatIn },
              { name: 'Palcos & Prensa', val: vipIn, cap: vipCap, set: setVipIn },
            ].map((s) => {
              const p = Math.min(100, Math.round((s.val / s.cap) * 100));
              return (
                <div key={s.name} className={`rounded-xl border p-3 space-y-2 ${subCls}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{s.name}</span>
                    <span className="font-mono tabular-nums">{s.val}/{s.cap} ({p}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${p >= 90 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${p}%` }}
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => s.set((v) => Math.min(s.cap, v + 50))}
                      className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                    >
                      +50 Ingresos
                    </button>
                    <button
                      type="button"
                      onClick={() => s.set((v) => Math.max(0, v - 50))}
                      className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                    >
                      -50
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    if (moduleId === 'ia_riesgo_fatiga_tendencias') {
      const acwr = Number((acuteLoad / Math.max(1, chronicLoad)).toFixed(2));
      const readiness = Math.max(25, Math.min(99, Math.round(92 - Math.abs(acwr - 1.05) * 32 + (sleepHours - 7) * 6 - domsScore * 3)));
      const zoneLabel = acwr > 1.5 ? 'Sobrecarga Alta' : acwr > 1.3 ? 'Precaución Pico' : 'Zona Óptima';
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-500" />
              <h3 className="text-sm font-semibold">
                Simulador ACWR: {acwr.toFixed(2)} ({zoneLabel}) · Readiness Estimado: {readiness}%
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Evaluación ACWR ${acwr.toFixed(2)} · Readiness ${readiness}%`,
                  `Aguda ${acuteLoad} / Crónica ${chronicLoad} · Sueño ${sleepHours}h · DOMS ${domsScore}/10`,
                  Math.round(acwr * 100),
                  zoneLabel
                )
              }
              className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Predicción
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { label: 'Carga Aguda 7d (UA)', val: acuteLoad, set: setAcuteLoad, step: 50 },
              { label: 'Carga Crónica 28d (UA)', val: chronicLoad, set: setChronicLoad, step: 50 },
              { label: 'Sueño Promedio (hs)', val: sleepHours, set: setSleepHours, step: 0.5 },
              { label: 'Dolor Muscular DOMS (1–10)', val: domsScore, set: setDomsScore, step: 1 },
            ].map((f) => (
              <div key={f.label}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">{f.label}</label>
                <input
                  type="number"
                  step={f.step}
                  min={0}
                  value={f.val}
                  onChange={(e) => f.set(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (moduleId === 'fiso_plataforma_cmj_asimetria') {
      const tSec = flightMs / 1000;
      const cmjCm = Number((((9.81 * tSec * tSec) / 8) * 100).toFixed(1));
      const maxPeak = Math.max(1, leftPeakN, rightPeakN);
      const minPeak = Math.min(leftPeakN, rightPeakN);
      const asymPct = Number((((maxPeak - minPeak) / maxPeak) * 100).toFixed(1));
      const lsiPct = Number((100 - asymPct).toFixed(1));
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-teal-500" />
              <h3 className="text-sm font-semibold">
                CMJ Calculado: {cmjCm} cm · LSI Bilateral: {lsiPct}% (Asimetría {asymPct}%)
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Test CMJ ${cmjCm} cm · LSI ${lsiPct}%`,
                  `Vuelo ${flightMs} ms · Izq ${leftPeakN}N vs Der ${rightPeakN}N (Asimetría ${asymPct}%)`,
                  Math.round(cmjCm * 10),
                  asymPct > 10 ? 'Alerta >10% RTP' : 'Simétrico <10%'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              Registrar Salto CMJ
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Tiempo de Vuelo (ms)</label>
              <input
                type="number"
                min={150}
                value={flightMs}
                onChange={(e) => setFlightMs(Math.max(150, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Pico Fuerza Izq (N)</label>
              <input
                type="number"
                min={200}
                value={leftPeakN}
                onChange={(e) => setLeftPeakN(Math.max(200, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Pico Fuerza Der (N)</label>
              <input
                type="number"
                min={200}
                value={rightPeakN}
                onChange={(e) => setRightPeakN(Math.max(200, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'enr_paneles_solares_baterias') {
      const monthlyKwh = Math.round(solarKwp * sunHours * 30 * 0.84);
      const monthlySavings = monthlyKwh * kwhTariff;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-semibold">
                Estimación Solar: {monthlyKwh.toLocaleString('es-AR')} kWh/mes · Ahorro {formatARS(monthlySavings)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Planta ${solarKwp} kWp · ${monthlyKwh.toLocaleString('es-AR')} kWh`,
                  `Horas sol ${sunHours}/día · Ahorro ${formatARS(monthlySavings)}/mes`,
                  monthlyKwh,
                  'Inyectando Red'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Balance Solar
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Potencia Instalada (kWp)</label>
              <input
                type="number"
                min={1}
                value={solarKwp}
                onChange={(e) => setSolarKwp(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Horas Sol Pico / Día</label>
              <input
                type="number"
                step="0.2"
                min={1}
                value={sunHours}
                onChange={(e) => setSunHours(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Tarifa Eléctrica (ARS$/kWh)</label>
              <input
                type="number"
                min={10}
                value={kwhTariff}
                onChange={(e) => setKwhTariff(Math.max(10, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'car_camaras_hipoxia_saturacion') {
      const fio2 = Number((20.9 * Math.exp(-0.00012 * altitudeM)).toFixed(1));
      const alertLow = spo2Pct < 86;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-sky-500" />
              <h3 className="text-sm font-semibold">
                Cámara Hipoxia {altitudeM}m · FiO2 Efectivo: {fio2}% · SpO2: {spo2Pct}%
                {alertLow ? ' (Detener Exposición)' : ''}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Sesión Hipoxia ${altitudeM}m · FiO2 ${fio2}%`,
                  `SpO2 registrado ${spo2Pct}% · Restante ${fmtClock(hypoxiaSec)}`,
                  altitudeM,
                  alertLow ? 'Alerta SpO2 <85%' : 'Exposición Segura'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Sesión CAR
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Altitud Simulada (m)</label>
              <input
                type="number"
                step={100}
                min={1000}
                max={4800}
                value={altitudeM}
                onChange={(e) => setAltitudeM(Math.min(4800, Math.max(1000, Number(e.target.value))))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Saturación SpO2 (%)</label>
              <input
                type="number"
                min={70}
                max={100}
                value={spo2Pct}
                onChange={(e) => setSpo2Pct(Math.min(100, Math.max(70, Number(e.target.value))))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div className={`rounded-xl border p-2.5 flex items-center justify-between ${subCls}`}>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Cronómetro Sesión</div>
                <div className="font-mono text-base font-bold tabular-nums">{fmtClock(hypoxiaSec)}</div>
              </div>
              <button
                type="button"
                onClick={() => setHypoxiaRunning((r) => !r)}
                className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
              >
                {hypoxiaRunning ? 'Pausar' : 'Iniciar'}
              </button>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'estg_simulador_presupuesto_plantel') {
      const totalCost = payrollArs + opsArs;
      const totalRev = duesArs + sponsorsArs;
      const netMonth = totalRev - totalCost;
      const netAnnual = netMonth * 12;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-semibold">
                Resultado Mensual: {formatARS(netMonth)} · Proyección Anual: {formatARS(netAnnual)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromWidget(
                  `Escenario Presupuesto · Balance ${formatARS(netMonth)}/mes`,
                  `Ingresos ${formatARS(totalRev)} vs Egresos ${formatARS(totalCost)} · Anual ${formatARS(netAnnual)}`,
                  netMonth,
                  netMonth >= 0 ? 'Equilibrio Positivo' : 'Ajuste Requerido'
                )
              }
              className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Escenario ARS$
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { label: 'Masa Salarial & Viajes ARS$', val: payrollArs, set: setPayrollArs },
              { label: 'Operación Sede ARS$', val: opsArs, set: setOpsArs },
              { label: 'Cuotas & Abonos ARS$', val: duesArs, set: setDuesArs },
              { label: 'Sponsors & Ticketing ARS$', val: sponsorsArs, set: setSponsorsArs },
            ].map((item) => (
              <div key={item.label}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">{item.label}</label>
                <input
                  type="number"
                  step={100000}
                  min={0}
                  value={item.val}
                  onChange={(e) => item.set(Math.max(0, Number(e.target.value)))}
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
