import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Droplets,
  Eye,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  DomainTemplateShell,
  UnifiedDomainRecord,
  UnifiedModuleSpec,
} from '../shared/DomainTemplateViews';
import { formatARS, useScopedState } from './domainUtils';
import { playBoxingBellFinish, playBoxingBellStart } from '../../../lib/audio';

export type MemberSelfServiceSpec = UnifiedModuleSpec;

export const MEMBER_ECOSYSTEM_SPECS: Record<string, MemberSelfServiceSpec> = {
  // Área 65: Mi Progreso, Marcas PR y Bitácora Personal
  mem_diario_entrenamiento_cargas: {
    layout: 'timeline_schedule',
    accent: 'rose',
    areaLabel: 'Área 65 · Mi Progreso & PR',
    title: 'Diario Personal de Entrenamiento, Pesos & Series',
    subtitle: 'Registra tus ejercicios del día, kilos levantados, series y repeticiones para ver tu avance',
    primaryLabel: 'Ejercicio / Sesión',
    primaryPlaceholder: 'Ej: Sentadilla trasera · 4x8 reps',
    secondaryLabel: 'Sensación / RPE / Notas',
    secondaryPlaceholder: 'Ej: RPE 8 · Técnica firme y buena profundidad',
    metricLabel: 'Carga / Marca',
    metricUnit: 'kg',
    defaultMetric: 60,
    statuses: ['Superado PR', 'Completado', 'En Progreso'],
    presets: ['Sentadilla 4x8', 'Press Banca 3x10', 'Dominadas 4x6', 'Cardio 30 min'],
    checklist: ['Entrada en calor realizada', 'Peso anotado con buena técnica', 'Estiramiento final 5 min'],
    ctaLabel: 'Registrar Serie',
  },
  mem_calculadora_rm_ritmos_zonas: {
    layout: 'interactive_calculator',
    accent: 'emerald',
    areaLabel: 'Área 65 · Mi Progreso & PR',
    title: 'Calculadoras Personales (1RM, Ritmos Pace & Zonas FC)',
    subtitle: 'Calcula tu 1RM estimado, tu ritmo por km y tus 5 zonas cardíacas y guarda tus marcas',
    primaryLabel: 'Test / Referencia',
    primaryPlaceholder: 'Ej: 1RM Press Banca o Ritmo 5K',
    secondaryLabel: 'Detalle calculado',
    secondaryPlaceholder: 'Ej: 75% = 60kg · Zona 3: 145-160 bpm',
    metricLabel: 'Valor Base',
    metricUnit: 'pts',
    defaultMetric: 80,
    statuses: ['Vigente', 'Referencia', 'Actualizar'],
    presets: ['1RM Sentadilla', 'Pace 5K / 10K', 'Zonas FC Aeróbica', 'Meta Próximo Mes'],
    checklist: ['Datos reales ingresados', 'Zonas guardadas para entrenar', 'Comparado con mes anterior'],
    ctaLabel: 'Guardar Cálculo',
  },

  // Área 66: Mis Cuotas, Pases QR y Renovación Online
  mem_mis_cuotas_comprobantes_ars: {
    layout: 'comparison_table',
    accent: 'sky',
    areaLabel: 'Área 66 · Mis Cuotas & Pases',
    title: 'Mis Cuotas ARS$, Vencimientos & Comprobantes',
    subtitle: 'Controla el estado de tu cuota en ARS$, fechas límite y sube tus comprobantes de pago',
    primaryLabel: 'Concepto / Mes',
    primaryPlaceholder: 'Ej: Cuota Mensual Diciembre · Plan Full',
    secondaryLabel: 'Medio de Pago / Referencia',
    secondaryPlaceholder: 'Ej: Transferencia Alias CLUB.DEPORTE #8841',
    metricLabel: 'Importe (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 32000,
    statuses: ['Al Día', 'Comprobante Enviado', 'Por Vencer'],
    presets: ['Cuota Mensual', 'Comprobante Transferencia', 'Recibo Descargado', 'Débito Automático'],
    checklist: ['Comprobante legible adjuntado', 'Referencia de socio incluida', 'Recibo guardado'],
    ctaLabel: 'Registrar Pago ARS$',
  },
  mem_pases_invitados_congelamiento: {
    layout: 'pass_qr_cards',
    accent: 'violet',
    areaLabel: 'Área 66 · Mis Cuotas & Pases',
    title: 'Pases de Invitado, Pausas por Viaje & Cambio de Plan',
    subtitle: 'Invita a un amigo con pase diario QR o solicita congelar tu cuota por viaje o descanso',
    primaryLabel: 'Invitado / Motivo Pausa',
    primaryPlaceholder: 'Ej: Invitado L. Gómez o Viaje 15 días',
    secondaryLabel: 'Fecha / Disciplina / Detalle',
    secondaryPlaceholder: 'Ej: Sábado 18hs · Sala Musculación',
    metricLabel: 'Días / Pases',
    metricUnit: 'días',
    defaultMetric: 1,
    statuses: ['Activo QR', 'Solicitado', 'Utilizado'],
    presets: ['Pase Invitado QR', 'Pausa por Viaje', 'Pausa por Lesión', 'Cambio de Plan'],
    checklist: ['Fecha confirmada', 'Invitado lleva DNI y apto/declaración', 'Aviso enviado a recepción'],
    ctaLabel: 'Emitir Pase QR',
  },

  // Área 67: Mi Agenda, Turnos y Lista de Espera
  mem_mis_clases_canchas_checkin: {
    layout: 'kanban_lanes',
    accent: 'teal',
    areaLabel: 'Área 67 · Mi Agenda & Turnos',
    title: 'Mis Clases Reservadas, Cancelación & Check-in QR',
    subtitle: 'Organiza tus turnos de la semana, confirma asistencia rápida y libera cupo si no asistís',
    primaryLabel: 'Clase / Cancha Reservada',
    primaryPlaceholder: 'Ej: Funcional 19:00hs · Cancha 2',
    secondaryLabel: 'Sede / Profe / Estado Cupo',
    secondaryPlaceholder: 'Ej: Sede Central · Profe M. Ríos · Confirmado',
    metricLabel: 'Duración (min)',
    metricUnit: 'min',
    defaultMetric: 60,
    statuses: ['Confirmada', 'Check-in OK', 'Cancelada a Tiempo'],
    presets: ['Reserva Funcional', 'Turno Sala Gym', 'Cancha Pádel/Tenis', 'Lista de Espera'],
    checklist: ['Llegar 10 min antes', 'Botella de agua y toalla', 'Liberar cupo si no puedo ir'],
    ctaLabel: 'Reservar Turno',
  },
  mem_companeros_partido_sparring: {
    layout: 'voting_poll_board',
    accent: 'amber',
    areaLabel: 'Área 67 · Mi Agenda & Turnos',
    title: 'Buscador de Rivales, Parejas de Juego & Sparring',
    subtitle: 'Encuentra socios de tu mismo nivel para completar partidos de pádel, tenis o salidas',
    primaryLabel: 'Deporte / Busco',
    primaryPlaceholder: 'Ej: Falta 1 para Pádel · Nivel Intermedio',
    secondaryLabel: 'Día / Franja Horaria',
    secondaryPlaceholder: 'Ej: Jueves 20:00hs · Cancha Cubierta',
    metricLabel: 'Jugadores Faltantes',
    metricUnit: 'lugares',
    defaultMetric: 1,
    statuses: ['Buscando', 'Partido Armado', 'Jugado'],
    presets: ['Cuarto de Pádel', 'Single Tenis', 'Grupo Trote 5K', 'Sparring Amistoso'],
    checklist: ['Nivel aclarado', 'Horario confirmado', 'Cancha reservada'],
    ctaLabel: 'Publicar Partido',
  },

  // Área 68: Portal del Estudiante, Apuntes y Certificados
  est_horario_cursada_apuntes_aula: {
    layout: 'split_inspector',
    accent: 'indigo',
    areaLabel: 'Área 68 · Portal Estudiante',
    title: 'Mi Cursada, Apuntes, Trabajos Prácticos & Entregas',
    subtitle: 'Organiza tus materias, horarios de clase, entregas de trabajos prácticos y parciales',
    primaryLabel: 'Materia / Taller',
    primaryPlaceholder: 'Ej: Anatomía Aplicada · TP N°3',
    secondaryLabel: 'Aula / Fecha Entrega / Nota',
    secondaryPlaceholder: 'Ej: Aula 2 · Entrega Viernes · Nota 9',
    metricLabel: 'Avance / Nota (%)',
    metricUnit: '%',
    defaultMetric: 85,
    statuses: ['Entregado', 'En Curso', 'Próximo Vencimiento'],
    presets: ['Entrega TP', 'Parcial / Examen', 'Apuntes Subidos', 'Asistencia OK'],
    checklist: ['Bibliografía descargada', 'Fecha de examen agendada', 'TP revisado antes de subir'],
    ctaLabel: 'Guardar Materia/TP',
  },
  est_certificados_alumno_constancias: {
    layout: 'pass_qr_cards',
    accent: 'cyan',
    areaLabel: 'Área 68 · Portal Estudiante',
    title: 'Constancias de Alumno Regular, Analíticos & Licencias',
    subtitle: 'Solicita tus constancias escolares o certificados de cursos aprobados sin hacer filas',
    primaryLabel: 'Tipo de Constancia / Diploma',
    primaryPlaceholder: 'Ej: Constancia de Alumno Regular 2026',
    secondaryLabel: 'Presentar ante / Destino',
    secondaryPlaceholder: 'Ej: Universidad / Transporte / Obra Social',
    metricLabel: 'Horas Acreditadas',
    metricUnit: 'hs',
    defaultMetric: 40,
    statuses: ['Lista p/ Descarga', 'En Proceso', 'Entregada'],
    presets: ['Alumno Regular', 'Certificado Examen', 'Diploma Curso', 'Analítico Parcial'],
    checklist: ['Datos personales verificados', 'Motivo de solicitud completo', 'PDF descargado'],
    ctaLabel: 'Solicitar Constancia',
  },

  // Área 69: Mi Salud, Chequeo Diario y Apto Médico
  mem_check_bienestar_sueno_energia: {
    layout: 'meter_bars',
    accent: 'emerald',
    areaLabel: 'Área 69 · Mi Salud & Apto',
    title: 'Chequeo Matinal de Energía, Sueño & Dolor Muscular',
    subtitle: 'Registra cómo amaneciste hoy en 30 segundos para ajustar la intensidad de tu entrenamiento',
    primaryLabel: 'Fecha / Momento',
    primaryPlaceholder: 'Ej: Chequeo Matinal · Pre-Entreno',
    secondaryLabel: 'Sueño / Molestia / Nota',
    secondaryPlaceholder: 'Ej: Dormí 7.5hs · Gemelos un poco cargados',
    metricLabel: 'Nivel de Energía (1–10)',
    metricUnit: '/10',
    metricTarget: 10,
    defaultMetric: 8,
    statuses: ['Óptimo p/ Entrenar', 'Bajar Intensidad', 'Día de Descanso'],
    presets: ['Energía Alta', 'Dormí Poco', 'Agujetas Leves', 'Recuperado'],
    checklist: ['Horas de sueño registradas', 'Nivel de energía evaluado', 'Aviso al profe si hay molestia'],
    ctaLabel: 'Registrar Chequeo',
  },
  mem_mi_apto_medico_vacunas_qr: {
    layout: 'checklist_onboarding',
    accent: 'rose',
    areaLabel: 'Área 69 · Mi Salud & Apto',
    title: 'Mi Apto Médico Vigente, Alergias & Tarjeta SOS',
    subtitle: 'Lleva el control de vencimiento de tu certificado médico, grupo sanguíneo y alergias',
    primaryLabel: 'Estudio / Dato Médico',
    primaryPlaceholder: 'Ej: Apto Físico Anual + Electro',
    secondaryLabel: 'Vencimiento / Grupo / Alergia',
    secondaryPlaceholder: 'Ej: Vence 15/11/2026 · Grupo 0+ · Sin alergias',
    metricLabel: 'Días de Vigencia',
    metricUnit: 'días',
    defaultMetric: 180,
    statuses: ['Vigente OK', 'Renovar Pronto', 'Vencido'],
    presets: ['Apto Físico Anual', 'Ergometría', 'Grupo Sanguíneo', 'Alergias & Medicación'],
    checklist: ['Certificado firmado por médico', 'Fecha de vencimiento visible', 'Contacto SOS actualizado'],
    ctaLabel: 'Guardar Apto / Dato',
  },

  // Área 70: Mi Hidratación, Comidas y Viandas del Día
  mem_tracker_agua_comidas_diario: {
    layout: 'meter_bars',
    accent: 'sky',
    areaLabel: 'Área 70 · Mi Nutrición',
    title: 'Registro Diario de Agua (ml), Comidas & Suplementos',
    subtitle: 'Suma tus vasos de agua del día con un toque y ordena tus colaciones pre y post entreno',
    primaryLabel: 'Toma / Comida del Día',
    primaryPlaceholder: 'Ej: Colación Pre-Entreno + 500 ml agua',
    secondaryLabel: 'Horario / Detalle',
    secondaryPlaceholder: 'Ej: 17:30hs · Banana + yogur natural',
    metricLabel: 'Volumen / Porción (ml)',
    metricUnit: 'ml',
    metricTarget: 2500,
    defaultMetric: 500,
    statuses: ['Cumplido', 'En Curso', 'Pendiente'],
    presets: ['+500ml Entreno', 'Desayuno Completo', 'Post-Entreno Proteína', 'Colación Estudio'],
    checklist: ['Botella llena al llegar', 'Comida liviana 60 min antes', 'Hidratación post-clase'],
    ctaLabel: 'Sumar Toma/Comida',
  },
  mem_reserva_viandas_menu_personal: {
    layout: 'matrix_grid',
    accent: 'teal',
    areaLabel: 'Área 70 · Mi Nutrición',
    title: 'Reserva de Viandas Saludables & Menú Sin Alérgenos',
    subtitle: 'Encarga tu vianda en el buffet o comedor filtrando opciones sin TACC, veggie o proteicas',
    primaryLabel: 'Vianda / Menú Elegido',
    primaryPlaceholder: 'Ej: Bowl Pollo Grillado + Quinoa (Sin TACC)',
    secondaryLabel: 'Horario Retiro / Preferencia',
    secondaryPlaceholder: 'Ej: Retirar 13:15hs · Sin sal agregada',
    metricLabel: 'Valor (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 7500,
    statuses: ['Reservada', 'Lista p/ Retirar', 'Retirada'],
    presets: ['Menú Sin TACC', 'Opción Vegetariana', 'Alto en Proteína', 'Licuado Post-Entreno'],
    checklist: ['Preferencia sin alérgenos marcada', 'Horario de retiro elegido', 'Confirmado antes de clase'],
    matrixSlots: ['Sin TACC', 'Veggie / Plant', 'Alto Proteína', 'Bajo Sodio', 'Sin Lactosa', 'Post-Entreno'],
    ctaLabel: 'Reservar Vianda',
  },

  // Área 71: Rutinas en Casa, Viaje y Temporizador WOD
  mem_rutinas_sin_equipo_viaje: {
    layout: 'compact_accordion_faq',
    accent: 'violet',
    areaLabel: 'Área 71 · Entreno en Casa',
    title: 'Planes Express Sin Equipo (15–30 min) Casa o Viaje',
    subtitle: 'Entrena desde casa o de viaje con bloques cortos de movilidad, core y fuerza corporal',
    primaryLabel: 'Rutina Express',
    primaryPlaceholder: 'Ej: Movilidad Espalda + Core 20 min',
    secondaryLabel: 'Ejercicios / Rondas',
    secondaryPlaceholder: 'Ej: Plancha, Sentadilla aérea, Puente glúteo x4',
    metricLabel: 'Duración (min)',
    metricUnit: 'min',
    defaultMetric: 20,
    statuses: ['Completada', 'En Progreso', 'Guardada'],
    presets: ['Movilidad 15 min', 'Core & Postura 20 min', 'HIIT Sin Impacto', 'Estiramiento Noche'],
    checklist: ['Espacio despejado 2x2m', 'Calzado cómodo o colchoneta', 'Hidratación a mano'],
    ctaLabel: 'Guardar Rutina',
  },
  mem_temporizador_tabata_emom_amrap: {
    layout: 'live_timer_console',
    accent: 'rose',
    areaLabel: 'Área 71 · Entreno en Casa',
    title: 'Cronómetro Personal Tabata, EMOM, AMRAP & Descansos',
    subtitle: 'Usa el cronómetro integrado en vivo para tus series Tabata, EMOM o pausas entre series',
    primaryLabel: 'Bloque Cronometrado',
    primaryPlaceholder: 'Ej: Tabata 20s/10s · 8 Rondas',
    secondaryLabel: 'Ejercicios / Rondas Logradas',
    secondaryPlaceholder: 'Ej: Burpees + Kettlebell · 8/8 rondas completas',
    metricLabel: 'Tiempo Total (seg)',
    metricUnit: 's',
    defaultMetric: 240,
    statuses: ['Finalizado', 'En Vivo', 'Planificado'],
    presets: ['Tabata 20/10 x8', 'EMOM 10 min', 'Descanso 90s', 'AMRAP 12 min'],
    checklist: ['Rondas configuradas', 'Calentamiento previo hecho', 'Resultado guardado en bitácora'],
    ctaLabel: 'Guardar Bloque',
  },

  // Área 72: Retos Personales, Grupos y Rankings Amistosos
  mem_desafios_mensuales_insignias: {
    layout: 'meter_bars',
    accent: 'amber',
    areaLabel: 'Área 72 · Retos & Amigos',
    title: 'Retos de Asistencia, Pasos/Km & Insignias de Logro',
    subtitle: 'Súmate a desafíos mensuales alcanzables, mantén tu racha y desbloquea insignias',
    primaryLabel: 'Reto / Insignia',
    primaryPlaceholder: 'Ej: Desafío 12 Clases en el Mes',
    secondaryLabel: 'Avance Actual / Recompensa',
    secondaryPlaceholder: 'Ej: 9 de 12 clases · Insignia Constancia',
    metricLabel: 'Progreso (%)',
    metricUnit: '%',
    metricTarget: 100,
    defaultMetric: 75,
    statuses: ['Desbloqueado', 'En Racha', 'Inscripto'],
    presets: ['12 Clases al Mes', '50 Km Running', 'Racha 4 Semanas', 'Madrugador 7AM'],
    checklist: ['Inscripción activa', 'Asistencia semanal registrada', 'Insignia celebrada'],
    ctaLabel: 'Sumarme al Reto',
  },
  mem_grupos_entrenamiento_social: {
    layout: 'voting_poll_board',
    accent: 'emerald',
    areaLabel: 'Área 72 · Retos & Amigos',
    title: 'Grupos de Running/Sala, Salidas y Quedadas de Socios',
    subtitle: 'Conecta con grupos recreativos de tu nivel para entrenar acompañado y disfrutar más',
    primaryLabel: 'Grupo / Salida Social',
    primaryPlaceholder: 'Ej: Grupo Trote Suave Sábados 9:00hs',
    secondaryLabel: 'Punto de Encuentro / Ritmo',
    secondaryPlaceholder: 'Ej: Puerta Principal · Ritmo 6:15 min/km',
    metricLabel: 'Distancia / Cupo',
    metricUnit: 'km',
    defaultMetric: 5,
    statuses: ['Anotado', 'Abierto', 'Realizado'],
    presets: ['Running Principiantes', 'Salida Bici Domingos', 'Sala Juntos 19hs', 'Picadito Amistoso'],
    checklist: ['Confirmé asistencia al grupo', 'Chequeé punto de encuentro', 'Llevo agua e identificación'],
    ctaLabel: 'Proponer Salida',
  },

  // Área 73: Club de Beneficios, Descuentos y Canjes
  mem_cupones_comercios_adheridos: {
    layout: 'pass_qr_cards',
    accent: 'rose',
    areaLabel: 'Área 73 · Beneficios & Canjes',
    title: 'Cupones QR en Indumentaria, Nutrición & Comercios',
    subtitle: 'Aprovecha descuentos exclusivos para socios y estudiantes en comercios adheridos',
    primaryLabel: 'Comercio / Beneficio',
    primaryPlaceholder: 'Ej: 20% OFF Zapatillas · Casa Deportes Norte',
    secondaryLabel: 'Código QR / Condición',
    secondaryPlaceholder: 'Ej: SOCIO-SPORT20 · Lunes a Viernes',
    metricLabel: 'Descuento (%)',
    metricUnit: '%',
    defaultMetric: 20,
    statuses: ['Cupón Activo', 'Usado', 'Favorito'],
    presets: ['20% Indumentaria', '15% Dietética', '2x1 Cafetería Sede', '15% Librería Estudiantil'],
    checklist: ['Membresía o carnet activo', 'Código QR visible', 'Beneficio aplicado en caja'],
    ctaLabel: 'Activar Cupón QR',
  },
  mem_canje_puntos_pases_premio: {
    layout: 'comparison_table',
    accent: 'indigo',
    areaLabel: 'Área 73 · Beneficios & Canjes',
    title: 'Canje de Puntos por Clases Gratis, Toalla o Merch',
    subtitle: 'Convierte tus puntos de asistencia y puntualidad en premios reales y pases extras',
    primaryLabel: 'Premio Solicitado',
    primaryPlaceholder: 'Ej: Botella Térmica Oficial + Pase Invitado',
    secondaryLabel: 'Voucher / Punto de Retiro',
    secondaryPlaceholder: 'Ej: Voucher #CNJ-402 · Retiro Recepción',
    metricLabel: 'Puntos Canjeados',
    metricUnit: 'pts',
    defaultMetric: 350,
    statuses: ['Voucher Listo', 'Retirado', 'En Reserva'],
    presets: ['Pase Invitado Gratis', 'Botella Térmica', 'Toalla Gimnasio', 'Clase Especial Gratis'],
    checklist: ['Saldo de puntos suficiente', 'Voucher generado', 'Retirado en mostrador'],
    ctaLabel: 'Canjear Puntos',
  },

  // Área 74: Mi Equipamiento, Desgaste de Calzado y Raqueta
  mem_control_km_zapatillas_botines: {
    layout: 'meter_bars',
    accent: 'cyan',
    areaLabel: 'Área 74 · Mi Equipamiento',
    title: 'Contador de Km en Zapatillas/Botines & Alerta Cambio',
    subtitle: 'Controla los kilómetros reales de tu calzado deportivo para evitar sobrecargas y lesiones',
    primaryLabel: 'Modelo de Calzado',
    primaryPlaceholder: 'Ej: Zapatillas Running Asfalto #1',
    secondaryLabel: 'Uso Principal / Estado Suela',
    secondaryPlaceholder: 'Ej: Entrenamientos Pista · Amortiguación 70%',
    metricLabel: 'Km Acumulados',
    metricUnit: 'km',
    metricTarget: 700,
    defaultMetric: 320,
    statuses: ['Óptimo', 'Rotar Par', 'Cambiar Pronto'],
    presets: ['Zapatillas Running', 'Botines Sintético', 'Calzado Sala Gym', 'Sumar +10 km'],
    checklist: ['Km sumados esta semana', 'Revisión de suela y talón', 'Plantilla ventilada'],
    ctaLabel: 'Registrar Calzado/Km',
  },
  mem_historial_encordado_bici_equipo: {
    layout: 'split_inspector',
    accent: 'amber',
    areaLabel: 'Área 74 · Mi Equipamiento',
    title: 'Historial de Encordados, Service de Bici & Medidas',
    subtitle: 'Guarda la tensión de tu raqueta, ajustes de bici, talles y fecha de próximo mantenimiento',
    primaryLabel: 'Equipo Técnico',
    primaryPlaceholder: 'Ej: Raqueta Pádel / Tenis Principal',
    secondaryLabel: 'Especificación / Tensión / Service',
    secondaryPlaceholder: 'Ej: Multifilamento 24 kg · Grip nuevo',
    metricLabel: 'Días desde Service',
    metricUnit: 'días',
    defaultMetric: 45,
    statuses: ['Puesta a Punto OK', 'Revisar Grip/Cuerda', 'En Taller'],
    presets: ['Encordado Raqueta', 'Service Bicicleta', 'Cambio Overgrip', 'Ajuste Patines'],
    checklist: ['Medidas/tensión anotadas', 'Desgaste inspeccionado', 'Próximo service agendado'],
    ctaLabel: 'Guardar Ficha Técnica',
  },

  // Área 75: Guía de Bienvenida, Inducción y Mapa de Sede
  mem_checklist_primer_dia_maquinas: {
    layout: 'checklist_onboarding',
    accent: 'emerald',
    areaLabel: 'Área 75 · Bienvenida Socio',
    title: 'Checklist Primer Día, Uso de Máquinas QR & Lockers',
    subtitle: 'Paso a paso sencillo para orientarte en tu primera semana como socio, cliente o alumno',
    primaryLabel: 'Paso de Bienvenida',
    primaryPlaceholder: 'Ej: Activar QR de ingreso y recorrido por sala',
    secondaryLabel: 'Sector / Tips Útiles',
    secondaryPlaceholder: 'Ej: Recepción + Lockers PB · Traer candado o pedir QR',
    metricLabel: 'Avance Inducción (%)',
    metricUnit: '%',
    defaultMetric: 100,
    statuses: ['Completado', 'En Proceso', 'Pendiente'],
    presets: ['Ingreso QR Molinete', 'Uso de Lockers', 'Clase Inducción Gym', 'Pedir Rutina Inicial'],
    checklist: ['Carnet QR en el teléfono', 'Recorrido por vestuarios', 'Primera charla con el profe'],
    ctaLabel: 'Completar Paso',
  },
  mem_preguntas_frecuentes_horarios: {
    layout: 'compact_accordion_faq',
    accent: 'sky',
    areaLabel: 'Área 75 · Bienvenida Socio',
    title: 'Horarios de Sede, Reglamento Simple & Recepción',
    subtitle: 'Consulta rápido horarios de apertura, natatorio, feriados y normas básicas de convivencia',
    primaryLabel: 'Sector / Consulta Frecuente',
    primaryPlaceholder: 'Ej: Sala de Musculación y Natatorio Climatizado',
    secondaryLabel: 'Horario / Respuesta Clara',
    secondaryPlaceholder: 'Ej: Lun a Vie 07:00–22:00hs · Sáb 08:00–20:00hs',
    metricLabel: 'Horas Abierto/Día',
    metricUnit: 'hs',
    defaultMetric: 15,
    statuses: ['Vigente Hoy', 'Feriado Especial', 'Actualizado'],
    presets: ['Horario Sala Gym', 'Horario Pileta', 'Norma Toalla & Orden', 'Contacto Recepción'],
    checklist: ['Horario de hoy verificado', 'Norma de vestuario leída', 'Canal de recepción guardado'],
    ctaLabel: 'Guardar Consulta',
  },

  // Área 76: Mis Trámites, Reclamos y Buzón de Ideas
  mem_solicitudes_certificados_cambio: {
    layout: 'kanban_lanes',
    accent: 'indigo',
    areaLabel: 'Área 76 · Mis Trámites',
    title: 'Pedidos de Cambio de Horario, Baja & Facturas ARS$',
    subtitle: 'Envía gestiones administrativas en línea sin hacer filas y sigue el estado de tu pedido',
    primaryLabel: 'Trámite Solicitado',
    primaryPlaceholder: 'Ej: Cambio de turno Mar/Jue 18hs a 20hs',
    secondaryLabel: 'Ticket / Detalle / Factura',
    secondaryPlaceholder: 'Ej: Ticket #TRM-112 · A partir del próximo lunes',
    metricLabel: 'Plazo Respuesta (hs)',
    metricUnit: 'hs',
    defaultMetric: 24,
    statuses: ['Resuelto', 'En Gestión', 'Enviado'],
    presets: ['Cambio de Horario', 'Pedido Factura ARS$', 'Reintegro Obra Social', 'Baja Programada'],
    checklist: ['Motivo explicado claramente', 'Datos de contacto correctos', 'Número de ticket guardado'],
    ctaLabel: 'Enviar Solicitud',
  },
  mem_buzon_ideas_voto_mejoras: {
    layout: 'voting_poll_board',
    accent: 'teal',
    areaLabel: 'Área 76 · Mis Trámites',
    title: 'Buzón de Sugerencias, Votación de Clases & Mejoras',
    subtitle: 'Propón nuevos horarios, música o equipamiento y vota ideas de otros usuarios de la sede',
    primaryLabel: 'Idea / Mejora Propuesta',
    primaryPlaceholder: 'Ej: Sumar clase de Stretching Viernes 19:30hs',
    secondaryLabel: 'Sector / Beneficio para Socios',
    secondaryPlaceholder: 'Ej: Salón 2 · Ideal para recuperación post-semana',
    metricLabel: 'Votos Apoyo',
    metricUnit: 'votos',
    defaultMetric: 18,
    statuses: ['En Votación', 'Aprobada p/ Prueba', 'Implementada'],
    presets: ['Nuevo Horario Clase', 'Mejora Vestuarios', 'Sugerencia Música', 'Nuevo Elemento Gym'],
    checklist: ['Propuesta constructiva', 'Sector especificado', 'Compartida con compañeros'],
    ctaLabel: 'Publicar Idea',
  },

  // Área 77: Mis Partidos, Minutos, Goles y Highlights
  mem_mi_planilla_minutos_goles: {
    layout: 'comparison_table',
    accent: 'rose',
    areaLabel: 'Área 77 · Mis Estadísticas',
    title: 'Mi Temporada: Convocatorias, Minutos, Goles & Puntos',
    subtitle: 'Lleva tu propia planilla personal de partidos jugados, minutos en cancha y aportes',
    primaryLabel: 'Partido / Fecha',
    primaryPlaceholder: 'Ej: Fecha 8 vs Club Norte · Titular',
    secondaryLabel: 'Minutos / Goles / Asistencias',
    secondaryPlaceholder: 'Ej: 72 min · 1 gol · 2 asistencias · Sin tarjetas',
    metricLabel: 'Minutos Jugados',
    metricUnit: 'min',
    defaultMetric: 72,
    statuses: ['Titular', 'Ingresó', 'Convocado'],
    presets: ['Partido Titular', 'Gol / Tanto', 'Asistencia Clave', 'Meta Temporada'],
    checklist: ['Minutos anotados', 'Sensación física post-partido', 'Objetivo para próxima fecha'],
    ctaLabel: 'Sumar Partido',
  },
  mem_mi_galeria_clips_diplomas: {
    layout: 'compact_accordion_faq',
    accent: 'violet',
    areaLabel: 'Área 77 · Mis Estadísticas',
    title: 'Mis Clips Guardados, Fotos Matchday & Diplomas',
    subtitle: 'Guarda tus mejores jugadas, fotos de torneos y menciones deportivas en tu álbum personal',
    primaryLabel: 'Recuerdo / Highlight / Diploma',
    primaryPlaceholder: 'Ej: Video Gol Torneo Apertura + Diploma Fair Play',
    secondaryLabel: 'Torneo / Fecha / Enlace',
    secondaryPlaceholder: 'Ej: Copa Primavera 2026 · Álbum Matchday #4',
    metricLabel: 'Ítems Guardados',
    metricUnit: 'archivos',
    defaultMetric: 4,
    statuses: ['Guardado', 'Destacado', 'Compartido'],
    presets: ['Clip Jugada', 'Foto Equipo', 'Diploma Torneo', 'Mención Fair Play'],
    checklist: ['Fecha y rival etiquetados', 'Archivo respaldado', 'Apto para compartir'],
    ctaLabel: 'Archivar Clip/Diploma',
  },

  // Área 78: Mis Becas, Créditos de Clase y Ahorro Familiar
  mem_saldo_creditos_packs_clases: {
    layout: 'meter_bars',
    accent: 'teal',
    areaLabel: 'Área 78 · Mis Becas & Créditos',
    title: 'Saldo de Clases Restantes, Packs Activos & Vencimientos',
    subtitle: 'Consulta cuántas clases te quedan disponibles en tu pack del mes y créditos recuperables',
    primaryLabel: 'Pack / Pase Activo',
    primaryPlaceholder: 'Ej: Pack 12 Clases Mensuales + 1 Recupero',
    secondaryLabel: 'Vencimiento / Clases Usadas',
    secondaryPlaceholder: 'Ej: Usadas 7 de 12 · Vence 31/12/2026',
    metricLabel: 'Clases Disponibles',
    metricUnit: 'clases',
    metricTarget: 12,
    defaultMetric: 5,
    statuses: ['Disponible', 'Por Vencer', 'Agotado'],
    presets: ['Pack 8 Clases', 'Pack 12 Clases', 'Crédito Recuperable', 'Renovar Pack'],
    checklist: ['Saldo restante revisado', 'Recuperos usados antes del cierre', 'Turnos agendados'],
    ctaLabel: 'Actualizar Saldo',
  },
  mem_postulacion_beca_descuento: {
    layout: 'interactive_calculator',
    accent: 'emerald',
    areaLabel: 'Área 78 · Mis Becas & Créditos',
    title: 'Postulación a Beca Deportiva/Estudiantil & Hermanos',
    subtitle: 'Solicita descuentos por grupo familiar/hermanos, beca estudiantil o mérito deportivo en ARS$',
    primaryLabel: 'Tipo de Beca / Descuento',
    primaryPlaceholder: 'Ej: Descuento Grupo Familiar (2 Hermanos)',
    secondaryLabel: 'Documentación / Fundamentación',
    secondaryPlaceholder: 'Ej: Certificados de estudio + DNI grupo familiar',
    metricLabel: 'Ahorro Estimado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 9600,
    statuses: ['Aprobado', 'En Evaluación', 'Borrador'],
    presets: ['Descuento Hermanos', 'Beca Estudiantil', 'Beca Deportiva', 'Tarifa Social'],
    checklist: ['Constancia de alumno adjunta', 'Grupo familiar declarado', 'Solicitud enviada'],
    ctaLabel: 'Guardar Simulación',
  },

  // Área 79: Ayuda Rápida, Retiros Seguros y Aviso de Llegada
  mem_mis_autorizados_retiro_emergencia: {
    layout: 'checklist_onboarding',
    accent: 'amber',
    areaLabel: 'Área 79 · Mi Seguridad',
    title: 'Contactos SOS, Obra Social & Retiros Autorizados',
    subtitle: 'Mantén actualizados tus teléfonos de emergencia, cobertura médica y autorizados a retirar menores',
    primaryLabel: 'Contacto / Autorizado',
    primaryPlaceholder: 'Ej: Laura Pérez (Madre) · Obra Social OSDE',
    secondaryLabel: 'Teléfono / DNI / Parentesco',
    secondaryPlaceholder: 'Ej: +54 9 11 5555-2211 · DNI 31.xxx.xxx · Retiro OK',
    metricLabel: 'Prioridad (1=Principal)',
    metricUnit: 'prio',
    defaultMetric: 1,
    statuses: ['Verificado', 'Pendiente DNI', 'Emergencia 24h'],
    presets: ['Contacto SOS #1', 'Adulto Retiro Menores', 'Credencial Obra Social', 'Médico Cabecera'],
    checklist: ['Teléfono verificado', 'DNI cargado para retiros', 'Obra social vigente'],
    ctaLabel: 'Agregar Autorizado',
  },
  mem_aviso_llegada_tarde_inasistencia: {
    layout: 'timeline_schedule',
    accent: 'sky',
    areaLabel: 'Área 79 · Mi Seguridad',
    title: 'Aviso Rápido de Llegada Tarde o Ausencia al Profe',
    subtitle: 'Avisa en 2 toques si llegás unos minutos tarde o no podés asistir hoy por estudio o viaje',
    primaryLabel: 'Clase / Entrenamiento de Hoy',
    primaryPlaceholder: 'Ej: Entrenamiento 18:30hs · Llego 10 min tarde',
    secondaryLabel: 'Motivo / Mensaje al Profe',
    secondaryPlaceholder: 'Ej: Salgo de examen universitario, llego para bloque principal',
    metricLabel: 'Demora Estimada (min)',
    metricUnit: 'min',
    defaultMetric: 10,
    statuses: ['Profe Notificado', 'Cupo Liberado', 'Justificado'],
    presets: ['Llego 10 min tarde', 'Falta Justificada', 'Aviso por Examen', 'Reposo Médico'],
    checklist: ['Clase correcta seleccionada', 'Aviso enviado con anticipación', 'Cupo liberado si faltás'],
    ctaLabel: 'Enviar Aviso',
  },

  // Área 80: Mi Experiencia, Preferencias Visuales y Avisos
  mem_preferencias_notificaciones_canal: {
    layout: 'matrix_grid',
    accent: 'cyan',
    areaLabel: 'Área 80 · Mi Experiencia',
    title: 'Canales de Aviso (WhatsApp, Email, Silencio & Clases)',
    subtitle: 'Elige por qué medio recibir alertas útiles y configura tus horarios de descanso sin avisos',
    primaryLabel: 'Preferencia de Notificación',
    primaryPlaceholder: 'Ej: Avisos de Lluvia y Suspensión por WhatsApp',
    secondaryLabel: 'Franja Permitida / Frecuencia',
    secondaryPlaceholder: 'Ej: 08:00 a 21:00hs · Silencio nocturno activo',
    metricLabel: 'Anticipación Aviso (hs)',
    metricUnit: 'hs',
    defaultMetric: 2,
    statuses: ['Activo', 'Solo Urgencias', 'Silenciado'],
    presets: ['Alerta Lluvia/Canchas', 'Recordatorio Turno 2h', 'Vencimiento Cuota', 'Horario Silencio 22h-8h'],
    checklist: ['Canal favorito elegido', 'Horario de silencio configurado', 'Sin notificaciones duplicadas'],
    matrixSlots: ['WhatsApp', 'Email Diario', 'Push App', 'Solo Urgencias', 'Silencio Noche', 'Aviso Lluvia'],
    ctaLabel: 'Guardar Preferencia',
  },
  mem_modo_lectura_contraste_tamanos: {
    layout: 'split_inspector',
    accent: 'indigo',
    areaLabel: 'Área 80 · Mi Experiencia',
    title: 'Ajustes de Lectura Simple, Contraste & Tamaño Texto',
    subtitle: 'Personaliza legibilidad, textos claros sin tecnicismos y ayudas visuales paso a paso',
    primaryLabel: 'Ajuste de Accesibilidad',
    primaryPlaceholder: 'Ej: Texto Ampliado + Etiquetas Descriptivas',
    secondaryLabel: 'Detalle de Preferencia',
    secondaryPlaceholder: 'Ej: Alto contraste en botones + Confirmación antes de cancelar',
    metricLabel: 'Escala Lectura (%)',
    metricUnit: '%',
    defaultMetric: 115,
    statuses: ['Aplicado', 'Modo Lectura Simple', 'Estándar'],
    presets: ['Texto Grande 120%', 'Alto Contraste', 'Modo Lectura Simple', 'Ayuda Paso a Paso'],
    checklist: ['Tamaño de lectura cómodo', 'Etiquetas claras activadas', 'Preferencia guardada'],
    ctaLabel: 'Guardar Ajuste Visual',
  },
};

export const MEMBER_ECOSYSTEM_MODULE_IDS = Object.keys(MEMBER_ECOSYSTEM_SPECS);

export const MemberSelfServiceModuleView: React.FC<{ moduleId: string; scopeKey: string }> = ({
  moduleId,
  scopeKey,
}) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const spec = MEMBER_ECOSYSTEM_SPECS[moduleId];

  const [items, setItems] = useScopedState<UnifiedDomainRecord[]>(`member_eco_${moduleId}_${scopeKey}`, []);

  // Tool 1: 1RM / Pace / FC Calculator
  const [rmWeight, setRmWeight] = useState<number>(60);
  const [rmReps, setRmReps] = useState<number>(8);
  const [runDistKm, setRunDistKm] = useState<number>(5);
  const [runMinutes, setRunMinutes] = useState<number>(27);
  const [userAge, setUserAge] = useState<number>(26);

  // Tool 2: Live Interval Timer (Tabata / EMOM / AMRAP)
  const [timerWorkSec, setTimerWorkSec] = useState<number>(20);
  const [timerRestSec, setTimerRestSec] = useState<number>(10);
  const [timerRounds, setTimerRounds] = useState<number>(8);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerPhase, setTimerPhase] = useState<'work' | 'rest' | 'done'>('work');
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [secondsLeft, setSecondsLeft] = useState<number>(20);

  // Tool 3: Daily Hydration Tracker
  const [hydrationMl, setHydrationMl] = useScopedState<number>(
    `member_daily_hydration_ml_${scopeKey}`,
    1000
  );
  const hydrationGoalMl = 2500;

  // Tool 4: Family / Scholarship ARS$ Simulator
  const [baseCuotaArs, setBaseCuotaArs] = useState<number>(32000);
  const [familyCount, setFamilyCount] = useState<number>(2);
  const [scholarshipPct, setScholarshipPct] = useState<number>(25);

  // Tool 5: Reading Scale & Contrast Preview
  const [readingScalePct, setReadingScalePct] = useState<number>(115);
  const [highContrastDemo, setHighContrastDemo] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning || timerPhase === 'done') return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        if (timerPhase === 'work') {
          if (timerRestSec > 0) {
            setTimerPhase('rest');
            return timerRestSec;
          }
          if (currentRound < timerRounds) {
            playBoxingBellStart();
            setCurrentRound((r) => r + 1);
            return timerWorkSec;
          }
          playBoxingBellFinish();
          setTimerPhase('done');
          setTimerRunning(false);
          return 0;
        }
        if (currentRound < timerRounds) {
          playBoxingBellStart();
          setCurrentRound((r) => r + 1);
          setTimerPhase('work');
          return timerWorkSec;
        }
        playBoxingBellFinish();
        setTimerPhase('done');
        setTimerRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, timerPhase, timerWorkSec, timerRestSec, timerRounds, currentRound]);

  const estimated1RM = useMemo(() => {
    if (rmReps <= 1) return Math.round(rmWeight);
    return Math.round(rmWeight * (1 + rmReps / 30));
  }, [rmWeight, rmReps]);

  const paceMinPerKm = useMemo(() => {
    if (runDistKm <= 0 || runMinutes <= 0) return '0:00';
    const paceDec = runMinutes / runDistKm;
    const mins = Math.floor(paceDec);
    const secs = Math.round((paceDec - mins) * 60);
    return `${mins}:${String(secs === 60 ? 59 : secs).padStart(2, '0')}`;
  }, [runDistKm, runMinutes]);

  const maxFc = Math.max(120, 220 - Math.max(10, Math.min(90, userAge)));

  if (!spec) {
    return null;
  }

  const quickAddRecord = (
    p: string,
    s: string,
    m: number,
    st: string = spec.statuses[0]
  ) => {
    const record: UnifiedDomainRecord = {
      id: `${moduleId}_${Date.now()}`,
      primary: p,
      secondary: s,
      metric: m,
      status: st,
      checkedSteps: spec.checklist.slice(0, 2),
      createdAt: new Date().toLocaleDateString('es-AR'),
      votes: 1,
      zoneTag: spec.matrixSlots?.[0],
    };
    setItems([record, ...items]);
  };

  const applyTimerPreset = (work: number, rest: number, rounds: number) => {
    setTimerRunning(false);
    setTimerWorkSec(work);
    setTimerRestSec(rest);
    setTimerRounds(rounds);
    setCurrentRound(1);
    setTimerPhase('work');
    setSecondsLeft(work);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setCurrentRound(1);
    setTimerPhase('work');
    setSecondsLeft(timerWorkSec);
  };

  const surfaceCls = 'sp-modern-shell text-[var(--sp-text)]';
  const inputCls =
    'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';

  const renderSpecializedTool = () => {
    if (moduleId === 'mem_calculadora_rm_ritmos_zonas') {
      return (
        <section className={`rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold">
                Calculadoras Interactivas en Vivo (1RM, Ritmo Running y Zonas FC)
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickAddRecord(
                  `1RM Estimado ${estimated1RM} kg · Pace ${paceMinPerKm} min/km`,
                  `FC Máx ${maxFc} bpm · Z3 Aeróbica ${Math.round(maxFc * 0.7)}-${Math.round(maxFc * 0.8)} bpm`,
                  estimated1RM,
                  'Vigente'
                )
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Guardar Resultado en Mi Bitácora
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`rounded-xl border p-4 space-y-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-500 uppercase">Calculadora 1RM (Epley)</span>
                <span className="font-mono text-base font-bold tabular-nums">{estimated1RM} kg</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Peso (kg)</label>
                  <input
                    type="number"
                    min={1}
                    value={rmWeight}
                    onChange={(e) => setRmWeight(Math.max(1, Number(e.target.value)))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Reps (1–20)</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={rmReps}
                    onChange={(e) => setRmReps(Math.max(1, Math.min(20, Number(e.target.value))))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono tabular-nums">
                {[70, 80, 90].map((pct) => (
                  <div key={pct} className={`rounded-lg p-1.5 text-center border ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                    <div className="text-slate-400">{pct}%</div>
                    <div className="font-bold">{Math.round((estimated1RM * pct) / 100)} kg</div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-xl border p-4 space-y-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-500 uppercase">Ritmo Pace Running</span>
                <span className="font-mono text-base font-bold tabular-nums">{paceMinPerKm} /km</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Distancia (km)</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={runDistKm}
                    onChange={(e) => setRunDistKm(Math.max(0.5, Number(e.target.value)))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Tiempo (min)</label>
                  <input
                    type="number"
                    min={1}
                    value={runMinutes}
                    onChange={(e) => setRunMinutes(Math.max(1, Number(e.target.value)))}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                  />
                </div>
              </div>
              <div className="text-xs text-slate-400 flex items-center justify-between pt-1">
                <span>Proyección 10K:</span>
                <span className="font-mono font-bold text-emerald-500 tabular-nums">
                  {Math.round((runMinutes / Math.max(0.5, runDistKm)) * 10)} min
                </span>
              </div>
            </div>

            <div className={`rounded-xl border p-4 space-y-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-400 uppercase flex items-center gap-1">
                  <HeartPulse className="w-3.5 h-3.5" /> Zonas Cardíacas
                </span>
                <span className="font-mono text-sm font-bold tabular-nums">FC Máx {maxFc} bpm</span>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Tu Edad (años)</label>
                <input
                  type="number"
                  min={10}
                  max={90}
                  value={userAge}
                  onChange={(e) => setUserAge(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div className="space-y-1 text-[11px] font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">Z2 Base (60–70%)</span>
                  <span>{Math.round(maxFc * 0.6)}–{Math.round(maxFc * 0.7)} bpm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Z3 Aeróbica (70–80%)</span>
                  <span>{Math.round(maxFc * 0.7)}–{Math.round(maxFc * 0.8)} bpm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Z4 Umbral (80–90%)</span>
                  <span>{Math.round(maxFc * 0.8)}–{Math.round(maxFc * 0.9)} bpm</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'mem_temporizador_tabata_emom_amrap') {
      return (
        <section className={`rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-bold">Cronómetro Interactivo en Vivo (Tabata / EMOM / AMRAP)</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyTimerPreset(20, 10, 8)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/10 text-rose-500 cursor-pointer"
              >
                Tabata 20/10 x8
              </button>
              <button
                type="button"
                onClick={() => applyTimerPreset(60, 0, 10)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/10 text-emerald-500 cursor-pointer"
              >
                EMOM 60s x10
              </button>
              <button
                type="button"
                onClick={() => applyTimerPreset(90, 0, 4)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sky-500/10 text-sky-400 cursor-pointer"
              >
                Descanso 90s x4
              </button>
              <button
                type="button"
                onClick={() => applyTimerPreset(720, 0, 1)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/10 text-amber-500 cursor-pointer"
              >
                AMRAP 12 min
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className={`rounded-2xl border p-5 text-center ${isDark ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'}`}>
              <span
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  timerPhase === 'work'
                    ? 'text-emerald-500'
                    : timerPhase === 'rest'
                    ? 'text-amber-500'
                    : 'text-sky-400'
                }`}
              >
                {timerPhase === 'work' ? 'TRABAJO ACTIVO' : timerPhase === 'rest' ? 'DESCANSO' : 'COMPLETADO'}
              </span>
              <div className="text-4xl font-mono font-bold mt-1 tabular-nums">
                {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                {String(secondsLeft % 60).padStart(2, '0')}
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                Ronda {currentRound} de {timerRounds}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Trabajo (s)</label>
                <input
                  type="number"
                  min={5}
                  value={timerWorkSec}
                  onChange={(e) => {
                    const val = Math.max(5, Number(e.target.value));
                    setTimerWorkSec(val);
                    if (!timerRunning) setSecondsLeft(val);
                  }}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Pausa (s)</label>
                <input
                  type="number"
                  min={0}
                  value={timerRestSec}
                  onChange={(e) => setTimerRestSec(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Rondas</label>
                <input
                  type="number"
                  min={1}
                  value={timerRounds}
                  onChange={(e) => setTimerRounds(Math.max(1, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputCls}`}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  if (timerPhase === 'done') resetTimer();
                  if (!timerRunning) playBoxingBellStart();
                  setTimerRunning((r) => !r);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerRunning ? 'Pausar' : 'Iniciar'}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                className="px-3 py-2 rounded-xl border border-slate-700/40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </button>
              <button
                type="button"
                onClick={() =>
                  quickAddRecord(
                    `Bloque ${timerWorkSec}s/${timerRestSec}s x${timerRounds} rondas`,
                    `Completadas ${currentRound}/${timerRounds} rondas`,
                    (timerWorkSec + timerRestSec) * timerRounds,
                    'Finalizado'
                  )
                }
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Sesión
              </button>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'mem_tracker_agua_comidas_diario') {
      const pct = Math.min(100, Math.round((hydrationMl / hydrationGoalMl) * 100));
      return (
        <section className={`rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm font-bold">Contador Rápido de Agua de Hoy</h3>
            </div>
            <span className="font-mono text-sm font-bold text-sky-500 tabular-nums">
              {hydrationMl} / {hydrationGoalMl} ml ({pct}%)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800/70 overflow-hidden">
            <div className="h-full bg-sky-500 transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[250, 500, 750].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => {
                  setHydrationMl((prev) => prev + ml);
                  quickAddRecord(
                    `Hidratación +${ml} ml`,
                    `Acumulado del día: ${hydrationMl + ml} ml`,
                    ml,
                    'Cumplido'
                  );
                }}
                className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 text-xs font-bold cursor-pointer"
              >
                + {ml} ml
              </button>
            ))}
            <button
              type="button"
              onClick={() => setHydrationMl(0)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700/40 text-xs text-slate-500 hover:text-rose-500 cursor-pointer"
            >
              Reiniciar Día
            </button>
          </div>
        </section>
      );
    }

    if (moduleId === 'mem_postulacion_beca_descuento') {
      const gross = baseCuotaArs * Math.max(1, familyCount);
      const saving = Math.round((gross * scholarshipPct) / 100);
      const finalNet = Math.max(0, gross - saving);
      return (
        <section className={`rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold">
                Simulador de Ahorro Familiar / Beca ARS$ · Cuota Final: {formatARS(finalNet)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickAddRecord(
                  `Postulación Beca ${scholarshipPct}% · ${familyCount} integrantes`,
                  `Bruto ${formatARS(gross)} → Ahorro ${formatARS(saving)} · Neto ${formatARS(finalNet)}`,
                  saving,
                  'En Evaluación'
                )
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              Guardar Solicitud con Ahorro
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Cuota Individual (ARS$)</label>
              <input
                type="number"
                min={1000}
                step={500}
                value={baseCuotaArs}
                onChange={(e) => setBaseCuotaArs(Math.max(1000, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Integrantes / Hermanos</label>
              <input
                type="number"
                min={1}
                max={6}
                value={familyCount}
                onChange={(e) => setFamilyCount(Math.max(1, Math.min(6, Number(e.target.value))))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Bonificación Solicitada (%)</label>
              <input
                type="number"
                min={5}
                max={100}
                step={5}
                value={scholarshipPct}
                onChange={(e) => setScholarshipPct(Math.max(5, Math.min(100, Number(e.target.value))))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div className={`rounded-lg border p-2.5 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
              <span className="text-[11px] text-slate-500 block">Ahorro Mensual</span>
              <span className="font-mono font-bold text-emerald-500 text-sm tabular-nums">
                {formatARS(saving)}
              </span>
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'mem_modo_lectura_contraste_tamanos') {
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-indigo-500" />
              <h3 className="text-xs font-bold">
                Previsualizador en Vivo de Legibilidad ({readingScalePct}%)
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[100, 115, 130].map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setReadingScalePct(sc)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono cursor-pointer ${
                    readingScalePct === sc
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {sc}%
                </button>
              ))}
              <button
                type="button"
                onClick={() => setHighContrastDemo((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  highContrastDemo
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'border border-slate-300 dark:border-slate-700'
                }`}
              >
                {highContrastDemo ? 'Contraste Alto ON' : 'Probar Alto Contraste'}
              </button>
              <button
                type="button"
                onClick={() =>
                  quickAddRecord(
                    `Preferencia Visual ${readingScalePct}%`,
                    highContrastDemo ? 'Modo alto contraste activado' : 'Lectura estándar clara',
                    readingScalePct,
                    'Aplicado'
                  )
                }
                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                Aplicar Perfil
              </button>
            </div>
          </div>
          <div
            style={{ fontSize: `${Math.round(13 * (readingScalePct / 100))}px` }}
            className={`rounded-xl border p-3.5 transition-all ${
              highContrastDemo
                ? 'bg-black text-amber-300 border-amber-400 font-semibold'
                : isDark
                ? 'bg-slate-950/60 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            Ejemplo de lectura clara: Tu próximo turno de entrenamiento es hoy a las 19:00 hs en Cancha 2.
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
      customInteractivePanel={renderSpecializedTool()}
    />
  );
};
