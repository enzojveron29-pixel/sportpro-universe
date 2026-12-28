import React, { useState } from 'react';
import { Building2, Leaf, TrendingDown } from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  DomainTemplateShell,
  UnifiedDomainRecord,
  UnifiedModuleSpec,
} from '../shared/DomainTemplateViews';
import { formatARS, useScopedState } from './domainUtils';

export const STRATEGIC_AREAS_EXPANSION_SPECS: Record<string, UnifiedModuleSpec> = {
  // === Área 107: Sostenibilidad, Huella de Carbono y Economía Circular ===
  eco_huella_carbono_club: {
    layout: 'interactive_calculator',
    accent: 'emerald',
    areaLabel: 'Área 107 · Sostenibilidad Eco',
    title: 'Huella de Carbono, Emisiones & Metas Eco',
    subtitle: 'Estimación de emisiones CO₂e por energía, combustibles y traslados de delegaciones con metas de reducción',
    primaryLabel: 'Fuente / Período',
    primaryPlaceholder: 'Ej: Consumo eléctrico Sede Central · Q1',
    secondaryLabel: 'Alcance / Medida de Mitigación',
    secondaryPlaceholder: 'Ej: Alcance 2 · Recambio a iluminación LED',
    metricLabel: 'Emisiones Estimadas (kg CO₂e)',
    metricUnit: 'kg CO2',
    defaultMetric: 0,
    statuses: ['En Medición', 'Plan Reducción', 'Meta Cumplida'],
    presets: ['Energía Eléctrica', 'Gas / Climatización', 'Traslados Giras', 'Compensación'],
    checklist: ['Facturas de consumo recopiladas', 'Factor de emisión aplicado', 'Meta anual definida'],
    ctaLabel: 'Registrar Emisión',
  },
  eco_reciclaje_residuos_sede: {
    layout: 'meter_bars',
    accent: 'teal',
    areaLabel: 'Área 107 · Sostenibilidad Eco',
    title: 'Separación de Residuos, Puntos Verdes & Reciclaje',
    subtitle: 'Seguimiento de estaciones de separación, kilos recuperados, retiros de recicladores y compostaje',
    primaryLabel: 'Estación / Material',
    primaryPlaceholder: 'Ej: Punto Verde Tribuna Norte · Plástico PET',
    secondaryLabel: 'Destino / Frecuencia Retiro',
    secondaryPlaceholder: 'Ej: Cooperativa local · Retiro semanal',
    metricLabel: 'Material Recuperado (kg)',
    metricUnit: 'kg',
    defaultMetric: 0,
    statuses: ['Activo', 'Retiro Pendiente', 'Entregado'],
    presets: ['Plásticos y Latas', 'Papel y Cartón', 'Orgánicos Compost', 'RAEE Electrónicos'],
    checklist: ['Señalética visible instalada', 'Pesaje registrado al retiro', 'Certificado de entrega archivado'],
    ctaLabel: 'Registrar Retiro',
  },
  eco_movilidad_sustentable: {
    layout: 'comparison_table',
    accent: 'sky',
    areaLabel: 'Área 107 · Sostenibilidad Eco',
    title: 'Movilidad Sustentable, Bicicleteros & Carpooling',
    subtitle: 'Gestión de capacidad de bicicleteros, puntos de carga eléctrica y rutas compartidas entre familias',
    primaryLabel: 'Iniciativa / Zona',
    primaryPlaceholder: 'Ej: Bicicletero Techado Acceso B',
    secondaryLabel: 'Capacidad / Horario / Beneficio',
    secondaryPlaceholder: 'Ej: 40 plazas con cámara · Acceso preferencial',
    metricLabel: 'Usuarios Estimados',
    metricUnit: 'socios',
    defaultMetric: 0,
    statuses: ['Operativo', 'En Ampliación', 'Propuesto'],
    presets: ['Bicicletero Seguro', 'Carpooling Categoría', 'Estación Monopatín', 'Transporte Público'],
    checklist: ['Seguridad e iluminación verificada', 'Reglamento de uso publicado', 'Encuesta de uso realizada'],
    ctaLabel: 'Guardar Iniciativa',
  },

  // === Área 108: Relaciones Institucionales, Convenios y Alianzas ===
  rel_convenios_empresas_salud: {
    layout: 'split_inspector',
    accent: 'indigo',
    areaLabel: 'Área 108 · Alianzas & Convenios',
    title: 'Convenios Corporativos, Obras Sociales & Beneficios',
    subtitle: 'Seguimiento de acuerdos con empresas, prepagas y comercios: beneficios, cupos y vigencias contractuales',
    primaryLabel: 'Empresa / Entidad Aliada',
    primaryPlaceholder: 'Ej: Prepaga Salud Total · Convenio Socios',
    secondaryLabel: 'Beneficio / Vigencia / Contacto',
    secondaryPlaceholder: 'Ej: 15% bonificación cuota · Renueva en diciembre',
    metricLabel: 'Socios Adheridos',
    metricUnit: 'socios',
    defaultMetric: 0,
    statuses: ['En Negociación', 'Vigente', 'Por Renovar'],
    presets: ['Convenio Empresa', 'Obra Social', 'Comercio Local', 'Universidad / Instituto'],
    checklist: ['Convenio firmado digitalizado', 'Piezas de difusión publicadas', 'Referente de contacto activo'],
    ctaLabel: 'Registrar Convenio',
  },
  rel_camaras_municipios_ongs: {
    layout: 'kanban_lanes',
    accent: 'violet',
    areaLabel: 'Área 108 · Alianzas & Convenios',
    title: 'Articulación con Municipios, ONGs & Organismos',
    subtitle: 'Agenda de proyectos conjuntos, programas de inclusión social, becas municipales y mesas de trabajo',
    primaryLabel: 'Organismo / Proyecto Conjunto',
    primaryPlaceholder: 'Ej: Secretaría de Deportes · Programa Escuelas Abiertas',
    secondaryLabel: 'Alcance / Compromisos / Fecha',
    secondaryPlaceholder: 'Ej: Cesión de pista 2 días/semana · Firma acta',
    metricLabel: 'Participantes Alcanzados',
    metricUnit: 'personas',
    defaultMetric: 0,
    statuses: ['Contacto Inicial', 'Proyecto Activo', 'Cerrado / Informe'],
    presets: ['Municipio Local', 'Programa Escolar', 'ONG Social', 'Cámara Empresaria'],
    checklist: ['Acta de entendimiento firmada', 'Responsable institucional asignado', 'Informe de impacto emitido'],
    ctaLabel: 'Registrar Alianza',
  },
  rel_hermanamientos_interclubes: {
    layout: 'timeline_schedule',
    accent: 'cyan',
    areaLabel: 'Área 108 · Alianzas & Convenios',
    title: 'Hermanamientos, Intercambios & Giras Recíprocas',
    subtitle: 'Red de instituciones hermanas para uso recíproco de sedes, clínicas compartidas y torneos de intercambio',
    primaryLabel: 'Club / Institución Hermana',
    primaryPlaceholder: 'Ej: Club Deportivo del Sur · Intercambio Juvenil',
    secondaryLabel: 'Ciudad / Condición Reciprocidad',
    secondaryPlaceholder: 'Ej: Acceso sede sin cargo · Alojamiento compartido',
    metricLabel: 'Días de Intercambio',
    metricUnit: 'días',
    defaultMetric: 0,
    statuses: ['Propuesto', 'Confirmado', 'Realizado'],
    presets: ['Acuerdo Reciprocidad', 'Gira Amistosa', 'Clínica Conjunta', 'Visita Dirigencial'],
    checklist: ['Invitación formal cursada', 'Seguros y traslados coordinados', 'Balance post-intercambio'],
    ctaLabel: 'Agendar Hermanamiento',
  },

  // === Área 109: Medicina Deportiva, Antidopaje y Rehabilitación Avanzada ===
  med_control_antidopaje_tue: {
    layout: 'checklist_onboarding',
    accent: 'rose',
    areaLabel: 'Área 109 · Medicina & Antidopaje',
    title: 'Protocolo Antidopaje, Medicación & Exenciones TUE',
    subtitle: 'Control confidencial de medicación declarada, vigencias de exenciones terapéuticas (TUE) y charlas preventivas',
    primaryLabel: 'Deportista / Caso / Control',
    primaryPlaceholder: 'Ej: Plantel Superior · Declaración de Suplementos',
    secondaryLabel: 'Sustancia / Vigencia TUE / Médico',
    secondaryPlaceholder: 'Ej: Revisión contra lista prohibida vigente',
    metricLabel: 'Días de Vigencia TUE',
    metricUnit: 'días',
    defaultMetric: 0,
    statuses: ['En Revisión Médica', 'TUE Vigente', 'Requiere Renovación'],
    presets: ['Solicitud TUE', 'Control Suplementos', 'Charla Preventiva', 'Notificación Control'],
    checklist: [
      'Receta y diagnóstico médico adjuntos',
      'Verificado contra lista prohibida vigente',
      'Fecha de vencimiento de exención registrada',
    ],
    ctaLabel: 'Registrar Caso',
  },
  med_laboratorio_biomarcadores: {
    layout: 'comparison_table',
    accent: 'emerald',
    areaLabel: 'Área 109 · Medicina & Antidopaje',
    title: 'Laboratorio Clínico, Biomarcadores & Seguimiento',
    subtitle: 'Registro confidencial de valores de ferritina, vitamina D, CPK/CK, hierro y hemograma por etapa de temporada',
    primaryLabel: 'Deportista / Panel Clínico',
    primaryPlaceholder: 'Ej: Evaluación Pretemporada · Panel Hematológico',
    secondaryLabel: 'Parámetro / Rango / Indicación',
    secondaryPlaceholder: 'Ej: Ferritina en seguimiento · Control en 6 semanas',
    metricLabel: 'Índice / Valor Medido',
    metricUnit: 'pts',
    defaultMetric: 0,
    statuses: ['En Rango', 'Observación', 'Seguimiento Activo'],
    presets: ['Hemograma Completo', 'Ferritina y Hierro', 'Vitamina D', 'CPK Fatiga Muscular'],
    checklist: ['Informe de laboratorio archivado', 'Revisado por médico/nutricionista', 'Próxima fecha de control'],
    ctaLabel: 'Registrar Resultado',
  },
  med_protocolo_conmocion_rtp: {
    layout: 'checklist_onboarding',
    accent: 'amber',
    areaLabel: 'Área 109 · Medicina & Antidopaje',
    title: 'Protocolo de Conmoción Cerebral & Retorno Seguro',
    subtitle: 'Seguimiento escalonado de evaluación post-impacto y progresión médica supervisada antes del alta deportiva',
    primaryLabel: 'Deportista / Evento',
    primaryPlaceholder: 'Ej: Evaluación Post-Impacto · Partido Fecha 4',
    secondaryLabel: 'Etapa RTP / Profesional Responsable',
    secondaryPlaceholder: 'Ej: Fase 2 Actividad aeróbica leve · Sin síntomas',
    metricLabel: 'Etapa Actual (1–6)',
    metricUnit: 'fase',
    defaultMetric: 1,
    statuses: ['Reposo Inicial', 'Progresión Supervisada', 'Alta Médica'],
    presets: ['Fase 1 Reposo', 'Fase 2 Aeróbico', 'Fase 3 Sin Contacto', 'Fase 6 Alta Competitiva'],
    checklist: [
      'Evaluación inicial completada',
      '24h asintomático antes de avanzar de fase',
      'Autorización médica escrita para contacto pleno',
    ],
    ctaLabel: 'Registrar Etapa',
  },

  // === Área 110: Recuperación, Sueño, Crioterapia y Biofeedback ===
  rec_monitoreo_sueno_hrv: {
    layout: 'meter_bars',
    accent: 'indigo',
    areaLabel: 'Área 110 · Recuperación & Sueño',
    title: 'Monitoreo de Sueño, HRV & Disposición Diaria',
    subtitle: 'Registro diario de horas de descanso, percepción de recuperación, variabilidad cardíaca (HRV) y alertas de carga',
    primaryLabel: 'Deportista / Grupo',
    primaryPlaceholder: 'Ej: Seguimiento Matutino · Plantel Primera',
    secondaryLabel: 'Horas Sueño / HRV / Nota',
    secondaryPlaceholder: 'Ej: 7.5 h sueño · Recuperación buena · Sin fatiga',
    metricLabel: 'Score Disposición (%)',
    metricUnit: '%',
    defaultMetric: 0,
    statuses: ['Óptimo', 'Carga Moderada', 'Alerta Fatiga'],
    presets: ['Control Matutino', 'Post-Viaje', 'Semana Competitiva', 'Recuperación Activa'],
    checklist: ['Registro previo a sesión', 'Aviso a PF si score < 60%', 'Pauta de higiene de sueño'],
    ctaLabel: 'Registrar Readiness',
  },
  rec_crioterapia_contraste_bano: {
    layout: 'timeline_schedule',
    accent: 'cyan',
    areaLabel: 'Área 110 · Recuperación & Sueño',
    title: 'Crioterapia, Baños de Contraste & Sauna',
    subtitle: 'Programación de turnos, temperatura del agua, tiempos de inmersión y protocolos térmico-recuperativos',
    primaryLabel: 'Turno / Equipo / Plantel',
    primaryPlaceholder: 'Ej: Post-Partido · Tina Fría 10°C / Contraste',
    secondaryLabel: 'Protocolo / Supervisión',
    secondaryPlaceholder: 'Ej: 3 ciclos 2 min frío + 2 min templado',
    metricLabel: 'Duración (min)',
    metricUnit: 'min',
    defaultMetric: 12,
    statuses: ['Programado', 'En Uso', 'Finalizado'],
    presets: ['Inmersión Fría 10°C', 'Baño de Contraste', 'Sauna Seco', 'Descarga Post-Match'],
    checklist: ['Temperatura verificada', 'Agua tratada e higienizada', 'Supervisión de kinesiología'],
    ctaLabel: 'Agendar Sesión',
  },
  rec_botas_compresion_masaje: {
    layout: 'kanban_lanes',
    accent: 'teal',
    areaLabel: 'Área 110 · Recuperación & Sueño',
    title: 'Presoterapia, Descarga Muscular & Agenda Recovery',
    subtitle: 'Turnos de botas de compresión, pistolas de percusión y sesiones de descarga muscular por deportista',
    primaryLabel: 'Deportista / Equipamiento',
    primaryPlaceholder: 'Ej: Sesión Presoterapia · Botas Equipo #2',
    secondaryLabel: 'Zona Muscular / Presión / Turno',
    secondaryPlaceholder: 'Ej: Tren inferior · Intensidad media · 20 min',
    metricLabel: 'Duración (min)',
    metricUnit: 'min',
    defaultMetric: 20,
    statuses: ['En Espera', 'En Sesión', 'Completado'],
    presets: ['Botas Presoterapia', 'Masaje Descarga', 'Pistola Percusión', 'Estiramiento Guiado'],
    checklist: ['Fundas higienizadas', 'Contraindicaciones descartadas', 'Feedback post-sesión anotado'],
    ctaLabel: 'Registrar Turno',
  },

  // === Área 111: Tecnología Deportiva, Sensores IoT y Automatización ===
  iot_sensores_cancha_gps: {
    layout: 'comparison_table',
    accent: 'sky',
    areaLabel: 'Área 111 · Tech & Sensores IoT',
    title: 'Sensores de Cancha, Chalecos GPS & Telemetría',
    subtitle: 'Inventario y mantenimiento de chalecos GPS, acelerómetros, bandas cardíacas, carga de batería y asignaciones',
    primaryLabel: 'Dispositivo / Unidad GPS',
    primaryPlaceholder: 'Ej: Unidad GPS #14 · Kit Entrenamiento',
    secondaryLabel: 'Estado Batería / Firmware / Asignado',
    secondaryPlaceholder: 'Ej: Batería 100% · Firmware v4.2 · Calibrado',
    metricLabel: 'Nivel Batería (%)',
    metricUnit: '%',
    defaultMetric: 100,
    statuses: ['Operativo', 'En Carga / Calibración', 'Servicio Técnico'],
    presets: ['Chaleco GPS', 'Banda Cardíaca', 'Acelerómetro Salto', 'Gateway Cancha'],
    checklist: ['Número de serie etiquetado', 'Sincronización probada', 'Correa y funda revisadas'],
    ctaLabel: 'Registrar Dispositivo',
  },
  iot_mantenimiento_electronico_led: {
    layout: 'kanban_lanes',
    accent: 'amber',
    areaLabel: 'Área 111 · Tech & Sensores IoT',
    title: 'Pantallas LED, Tableros, Cámaras & Red WiFi',
    subtitle: 'Supervisión de tableros electrónicos, marcadores LED, cámaras IP de análisis, relojes y conectividad de sedes',
    primaryLabel: 'Equipo Electrónico / Ubicación',
    primaryPlaceholder: 'Ej: Tablero LED Estadio Principal · Acceso Red',
    secondaryLabel: 'Incidencia / IP / Técnico',
    secondaryPlaceholder: 'Ej: Módulo fila 3 revisado · Sin microcortes',
    metricLabel: 'Disponibilidad (%)',
    metricUnit: '%',
    defaultMetric: 100,
    statuses: ['Operativo', 'Revisión Pendiente', 'Reparado'],
    presets: ['Tablero Marcador', 'Cámara VideoLab', 'Router WiFi Sede', 'Audio Estadio'],
    checklist: ['Energía protegida con UPS', 'Prueba previa a evento', 'Respaldo de configuración'],
    ctaLabel: 'Registrar Equipo',
  },
  iot_integraciones_api_webhooks: {
    layout: 'split_inspector',
    accent: 'violet',
    areaLabel: 'Área 111 · Tech & Sensores IoT',
    title: 'Conectores Externos, Integraciones & Automatización',
    subtitle: 'Documentación de conexiones con pasarelas de pago, molinetes de acceso, relojes y flujos de notificaciones',
    primaryLabel: 'Integración / Flujo Automático',
    primaryPlaceholder: 'Ej: Sincronización Molinetes QR · Control Cuota',
    secondaryLabel: 'Servicio / Frecuencia / Responsable',
    secondaryPlaceholder: 'Ej: Validación en tiempo real · Reintento automático',
    metricLabel: 'Ejecuciones Correctas (%)',
    metricUnit: '%',
    defaultMetric: 100,
    statuses: ['Activa', 'En Pruebas', 'Pausada'],
    presets: ['Pasarela Cobros', 'Molinetes Acceso', 'WhatsApp / Email', 'Wearables Deportivos'],
    checklist: ['Credenciales seguras configuradas', 'Prueba de error realizada', 'Responsable técnico definido'],
    ctaLabel: 'Registrar Integración',
  },

  // === Área 112: CRM de Socios, Retención y Experiencia VIP ===
  crm_captacion_leads_visitas: {
    layout: 'kanban_lanes',
    accent: 'sky',
    areaLabel: 'Área 112 · CRM & Fidelización',
    title: 'Embudo de Interesados, Visitas Guiadas & Altas',
    subtitle: 'Gestión comercial de consultas, clases de prueba, recorridos guiados por la sede y conversión a socio activo',
    primaryLabel: 'Interesado / Canal de Origen',
    primaryPlaceholder: 'Ej: Consulta Instagram · Escuela de Tenis',
    secondaryLabel: 'Próximo Paso / Fecha Contacto',
    secondaryPlaceholder: 'Ej: Visita guiada viernes 18:00 hs · Enviar planes',
    metricLabel: 'Valor Mensual Estimado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Nuevo Lead', 'Visita / Prueba', 'Inscripto'],
    presets: ['Consulta Web', 'Recomendado Socio', 'Clase de Prueba', 'Alta Familiar'],
    checklist: ['Datos de contacto validados', 'Recorrido realizado', 'Bienvenida enviada'],
    ctaLabel: 'Agregar Oportunidad',
  },
  crm_retencion_riesgo_baja: {
    layout: 'interactive_calculator',
    accent: 'rose',
    areaLabel: 'Área 112 · CRM & Fidelización',
    title: 'Prevención de Bajas, Encuestas & Recupero de Socios',
    subtitle: 'Seguimiento de socios con baja asistencia, motivos de salida, acciones de reactivación y calculadora de retención',
    primaryLabel: 'Caso / Segmento en Riesgo',
    primaryPlaceholder: 'Ej: Socios sin ingreso últimos 21 días · Gimnasio',
    secondaryLabel: 'Motivo / Propuesta de Retención',
    secondaryPlaceholder: 'Ej: Cambio de horario · Ofrecer plan flexible',
    metricLabel: 'Tasa Retención (%)',
    metricUnit: '%',
    defaultMetric: 0,
    statuses: ['Riesgo Alto', 'Contactado', 'Retenido'],
    presets: ['Inactividad 21d', 'Encuesta Salida', 'Oferta Reactivación', 'Seguimiento Post-Alta'],
    checklist: ['Motivo principal clasificado', 'Propuesta alternativa ofrecida', 'Seguimiento en 14 días'],
    ctaLabel: 'Registrar Acción',
  },
  crm_club_beneficios_niveles: {
    layout: 'comparison_table',
    accent: 'amber',
    areaLabel: 'Área 112 · CRM & Fidelización',
    title: 'Programa de Lealtad, Niveles VIP & Recompensas',
    subtitle: 'Diseño de categorías de fidelidad por antigüedad y asistencia, accesos prioritarios y beneficios en sede',
    primaryLabel: 'Nivel / Recompensa',
    primaryPlaceholder: 'Ej: Categoría Socio Vitalicio / Oro',
    secondaryLabel: 'Requisitos / Beneficios Incluidos',
    secondaryPlaceholder: 'Ej: Prioridad en abonos y 10% en tienda oficial',
    metricLabel: 'Puntos / Antigüedad',
    metricUnit: 'pts',
    defaultMetric: 0,
    statuses: ['Activo', 'Edición Especial', 'En Diseño'],
    presets: ['Nivel Inicial', 'Nivel Plata', 'Nivel Oro VIP', 'Canje Tienda'],
    checklist: ['Reglas de acumulación claras', 'Stock de beneficios verificado', 'Comunicado a socios'],
    ctaLabel: 'Guardar Beneficio',
  },

  // === Área 113: Gobierno Corporativo, Riesgos y Continuidad Operativa ===
  gov_matriz_riesgos_institucional: {
    layout: 'comparison_table',
    accent: 'rose',
    areaLabel: 'Área 113 · Riesgos & Gobierno',
    title: 'Matriz de Riesgos Operativos, Legales & Financieros',
    subtitle: 'Evaluación por probabilidad e impacto, propietario del riesgo, controles existentes y plan de mitigación',
    primaryLabel: 'Riesgo Identificado / Área',
    primaryPlaceholder: 'Ej: Corte prolongado de energía en jornada oficial',
    secondaryLabel: 'Control Actual / Plan Mitigación',
    secondaryPlaceholder: 'Ej: Generador revisado · Protocolo evacuación',
    metricLabel: 'Nivel Riesgo (1–25)',
    metricUnit: 'pts',
    defaultMetric: 6,
    statuses: ['Riesgo Bajo', 'En Mitigación', 'Atención Prioritaria'],
    presets: ['Riesgo Operativo', 'Riesgo Legal', 'Riesgo Financiero', 'Riesgo Seguridad'],
    checklist: ['Probabilidad e impacto calificados', 'Responsable asignado', 'Fecha de próxima revisión'],
    ctaLabel: 'Registrar Riesgo',
  },
  gov_plan_continuidad_crisis: {
    layout: 'checklist_onboarding',
    accent: 'amber',
    areaLabel: 'Área 113 · Riesgos & Gobierno',
    title: 'Plan de Continuidad, Contingencias & Simulacros',
    subtitle: 'Guías operativas ante contingencias climáticas, fallas de energía/sistemas, evacuación y cronograma de simulacros',
    primaryLabel: 'Escenario / Simulacro',
    primaryPlaceholder: 'Ej: Contingencia Tormenta Eléctrica · Sede Principal',
    secondaryLabel: 'Coordinador / Canal Emergencia',
    secondaryPlaceholder: 'Ej: Jefe de Seguridad · Aviso WhatsApp familias',
    metricLabel: 'Cumplimiento Protocolo (%)',
    metricUnit: '%',
    defaultMetric: 0,
    statuses: ['Planificado', 'Probado OK', 'Actualizar'],
    presets: ['Emergencia Climática', 'Corte Eléctrico', 'Evacuación Sede', 'Respaldo Sistemas'],
    checklist: [
      'Roles de emergencia asignados',
      'Contactos críticos actualizados',
      'Evaluación post-simulacro documentada',
    ],
    ctaLabel: 'Guardar Protocolo',
  },
  gov_politicas_etica_denuncias: {
    layout: 'split_inspector',
    accent: 'indigo',
    areaLabel: 'Área 113 · Riesgos & Gobierno',
    title: 'Código de Ética, Canal Confidencial & Prevención',
    subtitle: 'Administración de normas de conducta, protección de menores, declaraciones de conflicto y seguimiento confidencial',
    primaryLabel: 'Política / Expediente Confidencial',
    primaryPlaceholder: 'Ej: Revisión Anual Código de Conducta Staff',
    secondaryLabel: 'Estado / Instancia / Fecha',
    secondaryPlaceholder: 'Ej: Tratado en comisión · Sin conflictos pendientes',
    metricLabel: 'Días de Resolución',
    metricUnit: 'días',
    defaultMetric: 0,
    statuses: ['Abierto Confidencial', 'En Análisis', 'Cerrado'],
    presets: ['Código Conducta', 'Protección Menores', 'Conflicto Interés', 'Consulta Ética'],
    checklist: ['Confidencialidad resguardada', 'Acta de tratamiento archivada', 'Medida preventiva comunicada'],
    ctaLabel: 'Registrar Gestión',
  },

  // === Área 114: Arquitectura, Masterplan y Expansión de Sedes ===
  arq_masterplan_etapas_obra: {
    layout: 'interactive_calculator',
    accent: 'teal',
    areaLabel: 'Área 114 · Masterplan & Obras',
    title: 'Masterplan de Infraestructura, Etapas & Cronograma',
    subtitle: 'Plan director plurianual de ampliaciones, nuevas canchas, inversión por etapa y porcentaje de avance global',
    primaryLabel: 'Etapa / Sector del Masterplan',
    primaryPlaceholder: 'Ej: Etapa 2 · Techado Canchas Auxiliares',
    secondaryLabel: 'Plazo / Objetivo / Impacto',
    secondaryPlaceholder: 'Ej: 6 meses de obra · Suma 30% capacidad horaria',
    metricLabel: 'Inversión Estimada (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Anteproyecto', 'En Ejecución', 'Inaugurada'],
    presets: ['Nueva Cancha', 'Vestuarios / Gym', 'Iluminación LED', 'Ampliación Tribuna'],
    checklist: ['Viabilidad técnica aprobada', 'Presupuesto y financiamiento definidos', 'Cronograma de hitos firmado'],
    ctaLabel: 'Registrar Etapa',
  },
  arq_planos_permisos_habilitacion: {
    layout: 'checklist_onboarding',
    accent: 'sky',
    areaLabel: 'Área 114 · Masterplan & Obras',
    title: 'Planos Técnicos, Permisos Municipales & Final de Obra',
    subtitle: 'Control documental de planos aprobados, factibilidades, inspecciones de bomberos y certificados finales',
    primaryLabel: 'Legajo / Permiso Técnico',
    primaryPlaceholder: 'Ej: Plano Eléctrico e Incendio · Nave Gimnasio',
    secondaryLabel: 'Profesional / Organismo / Expediente',
    secondaryPlaceholder: 'Ej: Obras Particulares · Expediente #4021',
    metricLabel: 'Avance Trámite (%)',
    metricUnit: '%',
    defaultMetric: 0,
    statuses: ['En Preparación', 'En Trámite', 'Aprobado'],
    presets: ['Plano Arquitectura', 'Habilitación Bomberos', 'Plano Eléctrico', 'Final de Obra'],
    checklist: [
      'Firma de profesional matriculado',
      'Comprobante de ingreso municipal',
      'Inspección técnica aprobada',
    ],
    ctaLabel: 'Registrar Permiso',
  },
  arq_proveedores_obra_certificados: {
    layout: 'comparison_table',
    accent: 'amber',
    areaLabel: 'Área 114 · Masterplan & Obras',
    title: 'Contratistas, Certificados de Avance & Acopio',
    subtitle: 'Seguimiento de contratos de ejecución, certificados mensuales medidos en obra y control de acopio de materiales',
    primaryLabel: 'Contratista / Certificado',
    primaryPlaceholder: 'Ej: Certificado #03 · Movimiento de Suelo',
    secondaryLabel: 'Rubro / Avance / Garantía',
    secondaryPlaceholder: 'Ej: Avance acumulado 45% · Retención fondo reparo',
    metricLabel: 'Monto Certificado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Presentado', 'Auditado Técnico', 'Abonado'],
    presets: ['Certificado Avance', 'Acopio Materiales', 'Adicional de Obra', 'Fondo de Reparo'],
    checklist: ['Medición validada por dirección de obra', 'ART y seguros del personal al día', 'Factura conforme recibida'],
    ctaLabel: 'Registrar Certificado',
  },
};

export function isStrategicAreasExpansionModule(moduleId: string): boolean {
  return moduleId in STRATEGIC_AREAS_EXPANSION_SPECS;
}

export const StrategicAreasExpansionModuleRenderer: React.FC<{
  moduleId: string;
  isDark?: boolean;
}> = ({ moduleId, isDark = false }) => {
  const { activeInstitution } = useSportPro();
  const spec = STRATEGIC_AREAS_EXPANSION_SPECS[moduleId];
  const storageKey = `sp_area_ext_${activeInstitution.id}_${moduleId}`;
  const [items, setItems] = useScopedState<UnifiedDomainRecord[]>(storageKey, []);

  // Calculadoras interactivas (sin datos simulados precargados)
  const [kwh, setKwh] = useState(0);
  const [fuelLiters, setFuelLiters] = useState(0);
  const [tripKm, setTripKm] = useState(0);

  const [activeStart, setActiveStart] = useState(0);
  const [churned, setChurned] = useState(0);

  const [stageBudget, setStageBudget] = useState(0);
  const [stageExecuted, setStageExecuted] = useState(0);

  if (!spec) return null;

  const quickSave = (primary: string, secondary: string, metric: number, status: string) => {
    const rec: UnifiedDomainRecord = {
      id: `exta_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      primary,
      secondary,
      metric: Number.isFinite(metric) ? Math.round(metric * 100) / 100 : 0,
      status,
      checkedSteps: [],
      createdAt: new Date().toLocaleDateString('es-AR'),
    };
    setItems((prev) => [rec, ...prev]);
  };

  const panelCls = isDark
    ? 'bg-slate-900/75 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-slate-100'
    : 'bg-slate-50 border-slate-300 text-slate-900';

  const renderCalculator = () => {
    if (moduleId === 'eco_huella_carbono_club') {
      const totalCo2 = kwh * 0.42 + fuelLiters * 2.31 + tripKm * 0.18;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Leaf className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-semibold">
                Estimador Huella CO₂e · Total: {totalCo2.toFixed(1)} kg CO₂e ({(totalCo2 / 1000).toFixed(2)} t)
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSave(
                  `Medición CO₂e · ${totalCo2.toFixed(1)} kg`,
                  `Electricidad ${kwh} kWh · Combustible ${fuelLiters} L · Traslados ${tripKm} km`,
                  totalCo2,
                  spec.statuses[0]
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Medición
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { label: 'Consumo Eléctrico (kWh)', val: kwh, set: setKwh },
              { label: 'Combustible (litros)', val: fuelLiters, set: setFuelLiters },
              { label: 'Traslados Equipo (km)', val: tripKm, set: setTripKm },
            ].map((f) => (
              <div key={f.label}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">{f.label}</label>
                <input
                  type="number"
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

    if (moduleId === 'crm_retencion_riesgo_baja') {
      const retention = activeStart > 0 ? Math.max(0, ((activeStart - churned) / activeStart) * 100) : 0;
      const churnRate = activeStart > 0 ? Math.min(100, (churned / activeStart) * 100) : 0;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-semibold">
                Retención: {retention.toFixed(1)}% · Tasa de Baja (Churn): {churnRate.toFixed(1)}%
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSave(
                  `Indicador Retención · ${retention.toFixed(1)}%`,
                  `Base ${activeStart} socios · Bajas ${churned} · Churn ${churnRate.toFixed(1)}%`,
                  retention,
                  retention >= 90 ? spec.statuses[2] : spec.statuses[0]
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Métrica
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Socios Activos Inicio Mes</label>
              <input
                type="number"
                min={0}
                value={activeStart}
                onChange={(e) => setActiveStart(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Bajas del Período</label>
              <input
                type="number"
                min={0}
                value={churned}
                onChange={(e) => setChurned(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'arq_masterplan_etapas_obra') {
      const pct = stageBudget > 0 ? (stageExecuted / stageBudget) * 100 : 0;
      const remaining = Math.max(0, stageBudget - stageExecuted);
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-500" />
              <h3 className="text-sm font-semibold">
                Ejecución Masterplan: {pct.toFixed(1)}% · Saldo Pendiente: {formatARS(remaining)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSave(
                  `Etapa Masterplan · ${pct.toFixed(1)}% ejecutado`,
                  `Presupuesto ${formatARS(stageBudget)} · Ejecutado ${formatARS(stageExecuted)} · Restante ${formatARS(remaining)}`,
                  stageBudget,
                  pct >= 100 ? spec.statuses[2] : spec.statuses[1]
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Avance
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Presupuesto Etapa ARS$</label>
              <input
                type="number"
                min={0}
                step={100000}
                value={stageBudget}
                onChange={(e) => setStageBudget(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Monto Ejecutado ARS$</label>
              <input
                type="number"
                min={0}
                step={100000}
                value={stageExecuted}
                onChange={(e) => setStageExecuted(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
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
      customInteractivePanel={renderCalculator()}
    />
  );
};
