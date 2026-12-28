import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useOptionalUltraEditor } from '../../../context/UltraEditorContext';
import { hexToRgba, isValidHexColor } from '../../../lib/userPersonalization';
import { HelpInfoButton } from '../../help/HelpInfoButton';
import footballArenaImg from '../../../assets/images/card_football_arena_1796865131409.jpg';
import basketballArenaImg from '../../../assets/images/card_basketball_arena_1796865130562.jpg';
import tennisArenaImg from '../../../assets/images/card_tennis_arena_1796865132110.jpg';
import hockeySwimArenaImg from '../../../assets/images/card_hockey_swim_arena_1796865132488.jpg';
import handballRugbyArenaImg from '../../../assets/images/card_handball_rugby_arena_1796865131901.jpg';
import multisportTrophyImg from '../../../assets/images/card_multisport_trophy_1796865131999.jpg';
import gymHeroImg from '../../../assets/images/sportpro_gym_hero_1796765380599.jpg';
import tacticalPitchImg from '../../../assets/images/sportpro_tactical_pitch_1796738276125.jpg';
import trainingFieldImg from '../../../assets/images/sportpro_training_field_1796765379589.jpg';
import arenaBgImg from '../../../assets/images/sportpro_arena_bg_1796738276731.jpg';
import sunsetTrainingImg from '../../../assets/images/muro_training_sunset_1796851686436.jpg';
import matchdayCelebrationImg from '../../../assets/images/muro_matchday_celebration_1796851686906.jpg';
import academyCampusImg from '../../../assets/images/tablon_academy_campus_1796851687011.jpg';
import pressBriefingImg from '../../../assets/images/tablon_press_briefing_1796851685888.jpg';
import aboutCommandTelemetryImg from '../../../assets/images/about_command_telemetry_1797184779346.jpg';
import galleryTorneosNightImg from '../../../assets/images/gallery_torneos_night_1797184780930.jpg';
import heroAthleticArenaImg from '../../../assets/images/hero_athletic_arena_1797184780137.jpg';
import outdoorExpeditionImg from '../../../assets/images/module_outdoor_expedition_1797184780925.jpg';
import smartGymImg from '../../../assets/images/module_smart_gym_1797184782636.jpg';
import tacticalStudioImg from '../../../assets/images/module_tactical_studio_1797184782117.jpg';
import athleteAvatarImg from '../../../assets/images/sportpro_athlete_avatar_1796738276176.jpg';
import crestEmblemImg from '../../../assets/images/sportpro_crest_emblem_1796738274937.jpg';
import alertsCommandImg from '../../../assets/images/card_alerts_command_1797186112611.jpg';
import medicalDiagnosticsImg from '../../../assets/images/card_medical_diagnostics_1797186113818.jpg';
import financeTreasuryImg from '../../../assets/images/card_finance_treasury_1797186113270.jpg';
import nutritionHydrationImg from '../../../assets/images/card_nutrition_hydration_1797186113426.jpg';
import audioTvStudioImg from '../../../assets/images/card_audio_tv_studio_1797186113879.jpg';
import digitalQrAccessImg from '../../../assets/images/card_digital_qr_access_1797186112370.jpg';

export interface SportCardVisual {
  imageUrl: string;
  accentHex: string;
}

const NEON_SWATCHES = ['#2E8B6D', '#C96846', '#3B7DDD', '#735EC2', '#C83246', '#C68A32'];

const LEGACY_FLUOR_COLOR_MAP: Record<string, string> = {
  '#22c55e': '#2E8B6D',
  '#10b981': '#2E8B6D',
  '#14b8a6': '#2B8499',
  '#06b6d4': '#2B8499',
  '#0ea5e9': '#3B7DDD',
  '#3b82f6': '#3B7DDD',
  '#6366f1': '#6E5DC6',
  '#8b5cf6': '#735EC2',
  '#a855f7': '#735EC2',
  '#f97316': '#C96846',
  '#f59e0b': '#C68A32',
  '#eab308': '#C68A32',
  '#ec4899': '#B54B74',
  '#f43f5e': '#C83246',
  '#fb7185': '#C83246',
  '#e11d48': '#C83246',
  '#d9142f': '#C83246',
  '#f22943': '#C83246',
  '#ff1738': '#C83246',
  '#c9002b': '#C83246',
  '#c8102e': '#C83246',
  '#ef4444': '#C94040',
  '#dc2626': '#C94040',
};

function normalizeAccentColor(rawColor?: string, fallbackHex = '#C83246'): string {
  if (!rawColor) return fallbackHex;
  const low = rawColor.trim().toLowerCase();
  if (LEGACY_FLUOR_COLOR_MAP[low]) {
    return LEGACY_FLUOR_COLOR_MAP[low];
  }
  return rawColor;
}

export function getNeonReadableText(accentHex: string): string {
  const low = normalizeAccentColor(accentHex).trim().toLowerCase();
  if (low === '#c83246' || low === '#c94040') return '#EAA3AE';
  if (low === '#2e8b6d' || low === '#338a5e') return '#86C9B2';
  if (low === '#3b7ddd') return '#93BCF0';
  if (low === '#2b8499') return '#84C2D1';
  if (low === '#c96846') return '#E5AC96';
  if (low === '#c68a32' || low === '#bf912e') return '#E5C185';
  if (low === '#735ec2' || low === '#6e5dc6') return '#B9A9E5';
  if (low === '#b54b74') return '#E2A5BE';
  return '#CBD5E1';
}

export const MODULE_CARD_VISUALS: Record<string, SportCardVisual> = {
  // 1) Administración de Plataforma (13 módulos · 13 imágenes únicas)
  superadmin: { imageUrl: aboutCommandTelemetryImg, accentHex: '#C83246' },
  superadmin_insts: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  superadmin_inst_types: { imageUrl: smartGymImg, accentHex: '#C96846' },
  superadmin_admins: { imageUrl: financeTreasuryImg, accentHex: '#3B7DDD' },
  superadmin_users: { imageUrl: athleteAvatarImg, accentHex: '#735EC2' },
  superadmin_rbac: { imageUrl: alertsCommandImg, accentHex: '#C83246' },
  superadmin_sidebar_role: { imageUrl: tacticalStudioImg, accentHex: '#2B8499' },
  superadmin_sys_mods: { imageUrl: crestEmblemImg, accentHex: '#2E8B6D' },
  superadmin_plans: { imageUrl: multisportTrophyImg, accentHex: '#C68A32' },
  superadmin_reports: { imageUrl: pressBriefingImg, accentHex: '#3B7DDD' },
  superadmin_audit: { imageUrl: digitalQrAccessImg, accentHex: '#C96846' },
  superadmin_params: { imageUrl: arenaBgImg, accentHex: '#735EC2' },
  superadmin_splash: { imageUrl: heroAthleticArenaImg, accentHex: '#C83246' },
  superadmin_manual: { imageUrl: tacticalPitchImg, accentHex: '#2B8499' },
  superadmin_ultra: { imageUrl: aboutCommandTelemetryImg, accentHex: '#C83246' },

  // 2) Inicio (9 módulos · 9 imágenes únicas)
  dashboard: { imageUrl: heroAthleticArenaImg, accentHex: '#C83246' },
  alertas: { imageUrl: alertsCommandImg, accentHex: '#C94040' },
  favoritos: { imageUrl: multisportTrophyImg, accentHex: '#C68A32' },
  portal_deportista: { imageUrl: athleteAvatarImg, accentHex: '#3B7DDD' },
  pulso_vivo: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  comando_vivo: { imageUrl: tacticalStudioImg, accentHex: '#2B8499' },
  gestion_universal: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  centro_ayuda: { imageUrl: aboutCommandTelemetryImg, accentHex: '#3B7DDD' },
  rewards: { imageUrl: matchdayCelebrationImg, accentHex: '#C68A32' },
  musica: { imageUrl: audioTvStudioImg, accentHex: '#735EC2' },

  // 3) Operación Diaria (7 módulos · 7 imágenes únicas)
  asistencia: { imageUrl: digitalQrAccessImg, accentHex: '#2E8B6D' },
  calendario: { imageUrl: tacticalPitchImg, accentHex: '#3B7DDD' },
  turnos: { imageUrl: tennisArenaImg, accentHex: '#2B8499' },
  eventos: { imageUrl: galleryTorneosNightImg, accentHex: '#735EC2' },
  plantillas_recurrencia: { imageUrl: smartGymImg, accentHex: '#C96846' },
  emergencias: { imageUrl: alertsCommandImg, accentHex: '#C83246' },
  mesa_ayuda: { imageUrl: pressBriefingImg, accentHex: '#C68A32' },

  // 4) Personas y Plantel (11 módulos · 11 imágenes únicas)
  inscripcion_integral: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  aprobacion_usuarios: { imageUrl: digitalQrAccessImg, accentHex: '#3B7DDD' },
  personas: { imageUrl: athleteAvatarImg, accentHex: '#C83246' },
  pasaporte_socio: { imageUrl: crestEmblemImg, accentHex: '#2B8499' },
  categorias: { imageUrl: trainingFieldImg, accentHex: '#C96846' },
  portal_familias: { imageUrl: matchdayCelebrationImg, accentHex: '#735EC2' },
  recursos_humanos: { imageUrl: financeTreasuryImg, accentHex: '#C68A32' },
  scouting: { imageUrl: sunsetTrainingImg, accentHex: '#2E8B6D' },
  contratos_fichajes: { imageUrl: pressBriefingImg, accentHex: '#C83246' },
  habilitaciones_pases: { imageUrl: footballArenaImg, accentHex: '#3B7DDD' },
  fan_engagement: { imageUrl: heroAthleticArenaImg, accentHex: '#C68A32' },

  // 5) Entrenamiento y Táctica (9 módulos · 9 imágenes únicas)
  planificaciones: { imageUrl: tacticalPitchImg, accentHex: '#C83246' },
  entrenamientos: { imageUrl: trainingFieldImg, accentHex: '#2E8B6D' },
  ejercicios: { imageUrl: gymHeroImg, accentHex: '#C96846' },
  cuaderno_dt: { imageUrl: sunsetTrainingImg, accentHex: '#C68A32' },
  centro_dt: { imageUrl: academyCampusImg, accentHex: '#3B7DDD' },
  tactica: { imageUrl: tacticalStudioImg, accentHex: '#C83246' },
  videolab: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  experiencia_interactiva: { imageUrl: arenaBgImg, accentHex: '#2B8499' },
  gemelo_digital_simulador: { imageUrl: medicalDiagnosticsImg, accentHex: '#2E8B6D' },

  // 6) Competición y Torneos (9 módulos · 9 imágenes únicas)
  partidos: { imageUrl: footballArenaImg, accentHex: '#2E8B6D' },
  scouting_rivales: { imageUrl: tacticalStudioImg, accentHex: '#C83246' },
  abp_balon_parado: { imageUrl: tacticalPitchImg, accentHex: '#3B7DDD' },
  competencias: { imageUrl: basketballArenaImg, accentHex: '#C96846' },
  torneos_fixture: { imageUrl: multisportTrophyImg, accentHex: '#735EC2' },
  campus_clinicas: { imageUrl: outdoorExpeditionImg, accentHex: '#2E8B6D' },
  arbitraje_oficiales: { imageUrl: galleryTorneosNightImg, accentHex: '#C68A32' },
  tribunal_disciplina: { imageUrl: handballRugbyArenaImg, accentHex: '#C83246' },
  giras_logistica: { imageUrl: matchdayCelebrationImg, accentHex: '#2B8499' },

  // 7) Rendimiento y Salud (19 módulos · 19 imágenes únicas)
  progreso_360: { imageUrl: heroAthleticArenaImg, accentHex: '#2E8B6D' },
  evaluaciones: { imageUrl: medicalDiagnosticsImg, accentHex: '#3B7DDD' },
  laboratorio_progresion: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  ficha_medica: { imageUrl: crestEmblemImg, accentHex: '#C83246' },
  kinesiologia_rtp: { imageUrl: smartGymImg, accentHex: '#2B8499' },
  telemetria_gps: { imageUrl: sunsetTrainingImg, accentHex: '#2E8B6D' },
  nutricion: { imageUrl: nutritionHydrationImg, accentHex: '#2E8B6D' },
  recuperacion_wellness: { imageUrl: hockeySwimArenaImg, accentHex: '#3B7DDD' },
  psicologia_deportiva: { imageUrl: athleteAvatarImg, accentHex: '#735EC2' },
  cronobiologia_sueno: { imageUrl: galleryTorneosNightImg, accentHex: '#6E5DC6' },
  salud_femenina: { imageUrl: tennisArenaImg, accentHex: '#B54B74' },
  cantera_biobanding: { imageUrl: trainingFieldImg, accentHex: '#2E8B6D' },
  biomecanica: { imageUrl: tacticalStudioImg, accentHex: '#2B8499' },
  neuro_deporte: { imageUrl: audioTvStudioImg, accentHex: '#735EC2' },
  termoregulacion_hidratacion: { imageUrl: outdoorExpeditionImg, accentHex: '#C96846' },
  fisiologia_vo2_lactato: { imageUrl: footballArenaImg, accentHex: '#C83246' },
  antropometria_isak: { imageUrl: gymHeroImg, accentHex: '#C68A32' },
  perfil_fuerza_velocidad: { imageUrl: handballRugbyArenaImg, accentHex: '#C96846' },
  antidopaje: { imageUrl: alertsCommandImg, accentHex: '#3B7DDD' },

  // 8) Instalaciones y Gimnasio (7 módulos · 7 imágenes únicas)
  instalaciones: { imageUrl: heroAthleticArenaImg, accentHex: '#3B7DDD' },
  gimnasio: { imageUrl: gymHeroImg, accentHex: '#C96846' },
  smart_gym: { imageUrl: smartGymImg, accentHex: '#2B8499' },
  lockers_accesos: { imageUrl: digitalQrAccessImg, accentHex: '#2E8B6D' },
  inventario: { imageUrl: arenaBgImg, accentHex: '#C68A32' },
  equipaciones_kit: { imageUrl: crestEmblemImg, accentHex: '#C83246' },
  objetos_perdidos: { imageUrl: academyCampusImg, accentHex: '#735EC2' },

  // 9) Administración y Finanzas (12 módulos · 12 imágenes únicas)
  suite_institucional: { imageUrl: financeTreasuryImg, accentHex: '#C68A32' },
  becas_beneficios: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  asambleas_actas: { imageUrl: pressBriefingImg, accentHex: '#3B7DDD' },
  seguros_cumplimiento: { imageUrl: alertsCommandImg, accentHex: '#C83246' },
  bufet_cantina: { imageUrl: nutritionHydrationImg, accentHex: '#C96846' },
  gestion_administrativa: { imageUrl: digitalQrAccessImg, accentHex: '#2B8499' },
  finanzas: { imageUrl: crestEmblemImg, accentHex: '#2E8B6D' },
  arqueo_caja: { imageUrl: arenaBgImg, accentHex: '#C68A32' },
  presupuesto_actividades: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  compras_proveedores: { imageUrl: smartGymImg, accentHex: '#C96846' },
  patrocinios_sponsors: { imageUrl: galleryTorneosNightImg, accentHex: '#3B7DDD' },
  tienda_oficial: { imageUrl: matchdayCelebrationImg, accentHex: '#C83246' },

  // 10) Comunidad y Comunicación (9 módulos · 9 imágenes únicas)
  chat: { imageUrl: audioTvStudioImg, accentHex: '#3B7DDD' },
  noticias_internas: { imageUrl: pressBriefingImg, accentHex: '#C83246' },
  contenidos: { imageUrl: matchdayCelebrationImg, accentHex: '#2E8B6D' },
  tareas_comunicados_tablon: { imageUrl: academyCampusImg, accentHex: '#C68A32' },
  email_oficial: { imageUrl: financeTreasuryImg, accentHex: '#2B8499' },
  prensa_medios: { imageUrl: galleryTorneosNightImg, accentHex: '#735EC2' },
  encuestas: { imageUrl: aboutCommandTelemetryImg, accentHex: '#C96846' },
  cursos: { imageUrl: tacticalStudioImg, accentHex: '#2E8B6D' },
  documentos: { imageUrl: crestEmblemImg, accentHex: '#3B7DDD' },

  // 11) Analítica e Informes (5 módulos · imágenes únicas)
  estadisticas: { imageUrl: aboutCommandTelemetryImg, accentHex: '#3B7DDD' },
  analitica_avanzada: { imageUrl: medicalDiagnosticsImg, accentHex: '#735EC2' },
  comparativa: { imageUrl: galleryTorneosNightImg, accentHex: '#2E8B6D' },
  reportes: { imageUrl: pressBriefingImg, accentHex: '#C68A32' },
  inteligencia_estrategica: { imageUrl: tacticalStudioImg, accentHex: '#C83246' },

  // 12) Herramientas e Integraciones (6 módulos · 6 imágenes únicas)
  qr_hub: { imageUrl: digitalQrAccessImg, accentHex: '#2B8499' },
  automatizaciones: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  mi_google_drive: { imageUrl: financeTreasuryImg, accentHex: '#2E8B6D' },
  multimedia: { imageUrl: audioTvStudioImg, accentHex: '#C96846' },
  almacenamiento: { imageUrl: smartGymImg, accentHex: '#3B7DDD' },
  android_hub: { imageUrl: tacticalStudioImg, accentHex: '#C83246' },

  // 13) Configuración y Sistema (6 módulos · 6 imágenes únicas)
  configuracion: { imageUrl: aboutCommandTelemetryImg, accentHex: '#3B7DDD' },
  personalizacion: { imageUrl: audioTvStudioImg, accentHex: '#735EC2' },
  gobernanza_historial_config: { imageUrl: financeTreasuryImg, accentHex: '#C83246' },
  campos_personalizados: { imageUrl: tacticalStudioImg, accentHex: '#2E8B6D' },
  auditoria: { imageUrl: alertsCommandImg, accentHex: '#C68A32' },
  papelera: { imageUrl: arenaBgImg, accentHex: '#C96846' },

  // Nuevos módulos funcionales expandidos
  generador_rutinas: { imageUrl: gymHeroImg, accentHex: '#C96846' },
  reservas_transporte: { imageUrl: outdoorExpeditionImg, accentHex: '#2B8499' },
  check_in_facial_rfid: { imageUrl: digitalQrAccessImg, accentHex: '#2E8B6D' },
  billetera_virtual: { imageUrl: financeTreasuryImg, accentHex: '#C68A32' },
  streaming_vivo: { imageUrl: audioTvStudioImg, accentHex: '#C83246' },
  objetivos_habitos: { imageUrl: sunsetTrainingImg, accentHex: '#735EC2' },

  // Nuevos módulos funcionales distribuidos por áreas
  checklists_operativos: { imageUrl: smartGymImg, accentHex: '#2E8B6D' },
  voluntarios_staff: { imageUrl: matchdayCelebrationImg, accentHex: '#3B7DDD' },
  marcas_personales: { imageUrl: gymHeroImg, accentHex: '#C96846' },
  convocatorias_citaciones: { imageUrl: footballArenaImg, accentHex: '#C83246' },
  mantenimiento_preventivo: { imageUrl: heroAthleticArenaImg, accentHex: '#C68A32' },
  viaticos_rendiciones: { imageUrl: financeTreasuryImg, accentHex: '#2E8B6D' },
  bolsa_equipamiento: { imageUrl: tennisArenaImg, accentHex: '#2B8499' },
  radar_retencion: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  generador_credenciales: { imageUrl: digitalQrAccessImg, accentHex: '#C83246' },
  autorizaciones_viajes: { imageUrl: outdoorExpeditionImg, accentHex: '#2B8499' },
  pizarra_cargas_rpe: { imageUrl: sunsetTrainingImg, accentHex: '#C96846' },
  planillero_vivo_actas: { imageUrl: footballArenaImg, accentHex: '#C83246' },
  banco_pruebas_fisicas: { imageUrl: gymHeroImg, accentHex: '#3B7DDD' },
  control_vestuarios_botiquin: { imageUrl: smartGymImg, accentHex: '#2E8B6D' },
  cuotas_planes_cobros: { imageUrl: financeTreasuryImg, accentHex: '#C68A32' },
  protocolo_lluvia_canchas: { imageUrl: outdoorExpeditionImg, accentHex: '#2B8499' },
  banco_videos_analisis: { imageUrl: tacticalStudioImg, accentHex: '#735EC2' },
  torneo_goleadores_tablas: { imageUrl: matchdayCelebrationImg, accentHex: '#C83246' },
  control_hidratacion_peso: { imageUrl: nutritionHydrationImg, accentHex: '#2E8B6D' },
  caja_chica_buffet_turnos: { imageUrl: financeTreasuryImg, accentHex: '#C68A32' },
  sala_prensa_partidos: { imageUrl: audioTvStudioImg, accentHex: '#3B7DDD' },
  academia_escuelas_formativas: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  academia_boletines_progreso: { imageUrl: pressBriefingImg, accentHex: '#3B7DDD' },
  academia_niveles_educativos: { imageUrl: academyCampusImg, accentHex: '#C68A32' },
  academia_certificaciones_docentes: { imageUrl: multisportTrophyImg, accentHex: '#735EC2' },
  logistica_flota_traslados: { imageUrl: outdoorExpeditionImg, accentHex: '#C68A32' },
  logistica_hospedajes_utileria: { imageUrl: matchdayCelebrationImg, accentHex: '#2B8499' },
  esports_rosters_scrims: { imageUrl: audioTvStudioImg, accentHex: '#735EC2' },
  innovacion_sensores_iot: { imageUrl: medicalDiagnosticsImg, accentHex: '#C83246' },
  legales_cumplimiento_etica: { imageUrl: alertsCommandImg, accentHex: '#C96846' },
  sostenibilidad_club_verde: { imageUrl: nutritionHydrationImg, accentHex: '#2E8B6D' },
  acuatico_escuela_carriles: { imageUrl: academyCampusImg, accentHex: '#2B8499' },
  acuatico_seguridad_agua: { imageUrl: alertsCommandImg, accentHex: '#3B7DDD' },
  acuatico_torneos_aguas: { imageUrl: multisportTrophyImg, accentHex: '#2B8499' },
  combate_grados_tatami: { imageUrl: gymHeroImg, accentHex: '#C83246' },
  combate_sparring_pesaje: { imageUrl: sunsetTrainingImg, accentHex: '#C96846' },
  arte_talleres_ensayos: { imageUrl: audioTvStudioImg, accentHex: '#B54B74' },
  arte_muestras_jurados: { imageUrl: matchdayCelebrationImg, accentHex: '#735EC2' },
  colonias_grupos_turnos: { imageUrl: outdoorExpeditionImg, accentHex: '#2E8B6D' },
  colonias_campamentos_rutas: { imageUrl: outdoorExpeditionImg, accentHex: '#C68A32' },
  comedor_menus_alergias: { imageUrl: nutritionHydrationImg, accentHex: '#2E8B6D' },
  comedor_cocina_viandas: { imageUrl: nutritionHydrationImg, accentHex: '#C96846' },
  boutique_clases_camas: { imageUrl: smartGymImg, accentHex: '#3B7DDD' },
  boutique_programas_especiales: { imageUrl: gymHeroImg, accentHex: '#B54B74' },
  bienestar_cabinas_terapias: { imageUrl: medicalDiagnosticsImg, accentHex: '#2E8B6D' },
  bienestar_corporativo_pausas: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  publico_polideportivos_programas: { imageUrl: heroAthleticArenaImg, accentHex: '#3B7DDD' },
  publico_subsidios_transparencia: { imageUrl: financeTreasuryImg, accentHex: '#C68A32' },
  raqueta_reservas_escaleras: { imageUrl: tennisArenaImg, accentHex: '#2E8B6D' },
  raqueta_encordado_proshop: { imageUrl: tennisArenaImg, accentHex: '#C68A32' },
  adaptado_clasificacion_apoyos: { imageUrl: medicalDiagnosticsImg, accentHex: '#3B7DDD' },
  adaptado_equipamiento_accesibilidad: { imageUrl: smartGymImg, accentHex: '#2B8499' },
  federacion_afiliaciones_clubes: { imageUrl: multisportTrophyImg, accentHex: '#C83246' },
  federacion_calendario_selecciones: { imageUrl: matchdayCelebrationImg, accentHex: '#3B7DDD' },
  residencia_pension_juvenil: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  turismo_pretemporadas_stages: { imageUrl: outdoorExpeditionImg, accentHex: '#C96846' },
  marketing_campanas_captacion: { imageUrl: pressBriefingImg, accentHex: '#735EC2' },
  marketing_hospitality_palcos: { imageUrl: heroAthleticArenaImg, accentHex: '#C68A32' },
  infra_obras_proyectos: { imageUrl: arenaBgImg, accentHex: '#C96846' },
  infra_energia_climatizacion: { imageUrl: smartGymImg, accentHex: '#2E8B6D' },
  infra_control_accesos_cctv: { imageUrl: digitalQrAccessImg, accentHex: '#C83246' },
  dt_pizarra_convocatoria_titulares: { imageUrl: tacticalPitchImg, accentHex: '#2E8B6D' },
  dt_charlas_vestuario_objetivos: { imageUrl: pressBriefingImg, accentHex: '#C83246' },
  dt_reuniones_staff_microciclos: { imageUrl: tacticalStudioImg, accentHex: '#3B7DDD' },
  dt_estrategia_cambios_rivales: { imageUrl: matchdayCelebrationImg, accentHex: '#C96846' },
  prof_diario_clases_grupos: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  prof_rubricas_habilidades_tecnicas: { imageUrl: aboutCommandTelemetryImg, accentHex: '#735EC2' },
  prof_disponibilidad_suplencias_horas: { imageUrl: financeTreasuryImg, accentHex: '#C68A32' },
  dt_banco_drills_tareas: { imageUrl: trainingFieldImg, accentHex: '#3B7DDD' },
  dt_seguimiento_individual_idp: { imageUrl: athleteAvatarImg, accentHex: '#2B8499' },
  prof_guardia_material_campo: { imageUrl: sunsetTrainingImg, accentHex: '#C96846' },
  esp_arqueros_sesiones_reactivos: { imageUrl: footballArenaImg, accentHex: '#2E8B6D' },
  esp_puestos_clinicas_tecnicas: { imageUrl: tacticalPitchImg, accentHex: '#3B7DDD' },
  end_running_ritmos_series: { imageUrl: outdoorExpeditionImg, accentHex: '#C96846' },
  end_ciclismo_peloton_mecanica: { imageUrl: sunsetTrainingImg, accentHex: '#C68A32' },
  nau_flota_botes_guarderia: { imageUrl: hockeySwimArenaImg, accentHex: '#2B8499' },
  nau_mareas_viento_regatas: { imageUrl: outdoorExpeditionImg, accentHex: '#3B7DDD' },
  prec_golf_tees_handicap: { imageUrl: tennisArenaImg, accentHex: '#2E8B6D' },
  prec_hipica_arco_lineas: { imageUrl: multisportTrophyImg, accentHex: '#C68A32' },
  arb_designaciones_aranceles: { imageUrl: alertsCommandImg, accentHex: '#C83246' },
  arb_mesas_planillas_var: { imageUrl: aboutCommandTelemetryImg, accentHex: '#3B7DDD' },
  med_streaming_camaras_tacticas: { imageUrl: audioTvStudioImg, accentHex: '#735EC2' },
  med_fotografia_archivo_derechos: { imageUrl: pressBriefingImg, accentHex: '#B54B74' },
  prev_podologia_plantillas_pisada: { imageUrl: medicalDiagnosticsImg, accentHex: '#2E8B6D' },
  prev_odontologia_cardio_screening: { imageUrl: smartGymImg, accentHex: '#C83246' },
  soc_padrinos_becas_solidarias: { imageUrl: academyCampusImg, accentHex: '#2E8B6D' },
  soc_ropero_solidario_barrio: { imageUrl: matchdayCelebrationImg, accentHex: '#C96846' },
  evt_alquiler_salones_quinchos: { imageUrl: arenaBgImg, accentHex: '#C68A32' },
  evt_concesiones_sponsors_stands: { imageUrl: financeTreasuryImg, accentHex: '#735EC2' },
  pat_vitalicios_subcomisiones_penas: { imageUrl: heroAthleticArenaImg, accentHex: '#C68A32' },
  pat_museo_trofeos_archivo: { imageUrl: multisportTrophyImg, accentHex: '#C83246' },
};

export function resolveSportCardVisual(
  label: string,
  preferredColor?: string,
  indexSeed = 0
): SportCardVisual {
  const key = (label || '').toLowerCase();

  if (key.includes('fútbol') || key.includes('futbol') || key.includes('soccer') || key.includes('futsal')) {
    return {
      imageUrl: footballArenaImg,
      accentHex: normalizeAccentColor(preferredColor, '#2E8B6D'),
    };
  }
  if (key.includes('básquet') || key.includes('basquet') || key.includes('basket')) {
    return {
      imageUrl: basketballArenaImg,
      accentHex: normalizeAccentColor(preferredColor, '#C96846'),
    };
  }
  if (key.includes('tenis') || key.includes('pádel') || key.includes('padel') || key.includes('raqueta') || key.includes('turno') || key.includes('reserva')) {
    return {
      imageUrl: tennisArenaImg,
      accentHex: normalizeAccentColor(preferredColor, '#3B7DDD'),
    };
  }
  if (key.includes('alerta') || key.includes('emergen') || key.includes('sos') || key.includes('seguridad')) {
    return {
      imageUrl: alertsCommandImg,
      accentHex: normalizeAccentColor(preferredColor, '#C83246'),
    };
  }
  if (key.includes('nutri') || key.includes('hidrat') || key.includes('bufet') || key.includes('cantina')) {
    return {
      imageUrl: nutritionHydrationImg,
      accentHex: normalizeAccentColor(preferredColor, '#2E8B6D'),
    };
  }
  if (key.includes('apto') || key.includes('médic') || key.includes('medic') || key.includes('lesi') || key.includes('kine') || key.includes('salud') || key.includes('fisiolog') || key.includes('biomec')) {
    return {
      imageUrl: medicalDiagnosticsImg,
      accentHex: normalizeAccentColor(preferredColor, '#2B8499'),
    };
  }
  if (key.includes('hockey') || key.includes('natación') || key.includes('natacion') || key.includes('acuát') || key.includes('patín')) {
    return {
      imageUrl: hockeySwimArenaImg,
      accentHex: normalizeAccentColor(preferredColor, '#2B8499'),
    };
  }
  if (key.includes('handball') || key.includes('balonmano') || key.includes('rugby') || key.includes('disciplin') || key.includes('sanci') || key.includes('tribunal') || key.includes('arbitr')) {
    return {
      imageUrl: handballRugbyArenaImg,
      accentHex: normalizeAccentColor(preferredColor, '#C83246'),
    };
  }
  if (key.includes('música') || key.includes('musica') || key.includes('audio') || key.includes('tv') || key.includes('pantalla')) {
    return {
      imageUrl: audioTvStudioImg,
      accentHex: normalizeAccentColor(preferredColor, '#735EC2'),
    };
  }
  if (key.includes('qr') || key.includes('acceso') || key.includes('molinete') || key.includes('locker')) {
    return {
      imageUrl: digitalQrAccessImg,
      accentHex: normalizeAccentColor(preferredColor, '#2B8499'),
    };
  }
  if (key.includes('vóley') || key.includes('voley') || key.includes('volley') || key.includes('pulso') || key.includes('vivo') || key.includes('telemetr')) {
    return {
      imageUrl: aboutCommandTelemetryImg,
      accentHex: normalizeAccentColor(preferredColor, '#735EC2'),
    };
  }
  if (key.includes('fuerza') || key.includes('gym') || key.includes('potencia') || key.includes('musculación') || key.includes('ejerc') || key.includes('stock') || key.includes('máquina') || key.includes('maquina')) {
    return {
      imageUrl: gymHeroImg,
      accentHex: normalizeAccentColor(preferredColor, '#C96846'),
    };
  }
  if (key.includes('táctic') || key.includes('tactic') || key.includes('abp') || key.includes('pizarra') || key.includes('modelo') || key.includes('planif') || key.includes('period') || key.includes('ciclo') || key.includes('calend')) {
    return {
      imageUrl: tacticalPitchImg,
      accentHex: normalizeAccentColor(preferredColor, '#C83246'),
    };
  }
  if (key.includes('técnic') || key.includes('tecnic') || key.includes('campo') || key.includes('formativ') || key.includes('juvenil') || key.includes('sesi') || key.includes('asist') || key.includes('presentismo') || key.includes('entren')) {
    return {
      imageUrl: trainingFieldImg,
      accentHex: normalizeAccentColor(preferredColor, '#2E8B6D'),
    };
  }
  if (key.includes('veloc') || key.includes('atlet') || key.includes('metab') || key.includes('resist') || key.includes('físic') || key.includes('volumen') || key.includes('carga') || key.includes('acwr') || key.includes('gps')) {
    return {
      imageUrl: sunsetTrainingImg,
      accentHex: normalizeAccentColor(preferredColor, '#C68A32'),
    };
  }
  if (key.includes('activac') || key.includes('movil') || key.includes('recup') || key.includes('preven') || key.includes('sede') || key.includes('instituc') || key.includes('campus') || key.includes('espacio') || key.includes('inscrip') || key.includes('familia')) {
    return {
      imageUrl: academyCampusImg,
      accentHex: normalizeAccentColor(preferredColor, '#3B7DDD'),
    };
  }
  if (key.includes('torneo') || key.includes('liga') || key.includes('copa') || key.includes('campeon') || key.includes('compet') || key.includes('líder') || key.includes('lider') || key.includes('puntero') || key.includes('bota') || key.includes('llave')) {
    return {
      imageUrl: multisportTrophyImg,
      accentHex: normalizeAccentColor(preferredColor, '#735EC2'),
    };
  }
  if (key.includes('partido') || key.includes('match') || key.includes('fecha') || key.includes('evento') || key.includes('social') || key.includes('cumplim') || key.includes('efectiv') || key.includes('readiness') || key.includes('rendim') || key.includes('gol') || key.includes('balance')) {
    return {
      imageUrl: matchdayCelebrationImg,
      accentHex: normalizeAccentColor(preferredColor, '#2E8B6D'),
    };
  }
  if (key.includes('finanz') || key.includes('caja') || key.includes('cuota') || key.includes('ingreso') || key.includes('presup') || key.includes('compra') || key.includes('sponsor') || key.includes('tesor')) {
    return {
      imageUrl: financeTreasuryImg,
      accentHex: normalizeAccentColor(preferredColor, '#C68A32'),
    };
  }
  if (key.includes('prensa') || key.includes('admin') || key.includes('dirig') || key.includes('gesti') || key.includes('report') || key.includes('contrato') || key.includes('plan')) {
    return {
      imageUrl: pressBriefingImg,
      accentHex: normalizeAccentColor(preferredColor, '#C68A32'),
    };
  }

  const fallbackPool = [
    heroAthleticArenaImg,
    alertsCommandImg,
    multisportTrophyImg,
    athleteAvatarImg,
    aboutCommandTelemetryImg,
    tacticalStudioImg,
    academyCampusImg,
    matchdayCelebrationImg,
    audioTvStudioImg,
    digitalQrAccessImg,
    medicalDiagnosticsImg,
    nutritionHydrationImg,
    financeTreasuryImg,
    smartGymImg,
    galleryTorneosNightImg,
    outdoorExpeditionImg,
    footballArenaImg,
    basketballArenaImg,
    tennisArenaImg,
    trainingFieldImg,
    gymHeroImg,
    tacticalPitchImg,
    hockeySwimArenaImg,
    handballRugbyArenaImg,
    sunsetTrainingImg,
    pressBriefingImg,
    crestEmblemImg,
    arenaBgImg,
  ];
  const idx = Math.abs(indexSeed) % fallbackPool.length;
  return {
    imageUrl: fallbackPool[idx],
    accentHex: normalizeAccentColor(preferredColor, NEON_SWATCHES[idx % NEON_SWATCHES.length]),
  };
}

export function resolveModuleCardVisual(moduleId: string, areaId?: string, indexSeed = 0): SportCardVisual {
  const m = (moduleId || '').toLowerCase();
  if (MODULE_CARD_VISUALS[m]) {
    return MODULE_CARD_VISUALS[m];
  }
  return resolveSportCardVisual(`${moduleId} ${areaId || ''}`, undefined, indexSeed);
}

export interface NeonArenaMetric {
  label: string;
  value: string | number;
  highlight?: boolean;
}

interface NeonArenaCardProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  imageUrl?: string;
  accentColor?: string;
  selected?: boolean;
  onClick?: () => void;
  topLeftSlot?: React.ReactNode;
  topRightSlot?: React.ReactNode;
  metrics?: NeonArenaMetric[];
  footerSlot?: React.ReactNode;
  compact?: boolean;
  showArrowButton?: boolean;
  className?: string;
}

export const NeonArenaCard: React.FC<NeonArenaCardProps> = ({
  title,
  subtitle,
  eyebrow,
  imageUrl,
  accentColor = '#C83246',
  selected = false,
  onClick,
  topLeftSlot,
  topRightSlot,
  metrics,
  footerSlot,
  compact = false,
  showArrowButton = true,
  className = '',
}) => {
  const ultra = useOptionalUltraEditor();
  const userEnabled = Boolean(ultra?.userVisualPrefs?.enabled);
  const userAccent =
    userEnabled && isValidHexColor(ultra?.userVisualPrefs?.accentColor)
      ? ultra?.userVisualPrefs?.accentColor
      : undefined;
  const cardStyle = ultra?.effectiveVisual?.cardStyle ?? 'neon';
  const showCardImages = ultra?.effectiveVisual?.cardShowImages ?? true;

  const accent = normalizeAccentColor(userAccent || accentColor, '#C83246');
  const resolvedVisual = imageUrl || resolveSportCardVisual(title, accent).imageUrl;
  const readableAccent = userAccent || getNeonReadableText(accent);

  const styleVars = {
    '--neon-accent': accent,
  } as React.CSSProperties;

  const noImageSurface =
    cardStyle === 'gradient'
      ? {
          background: `linear-gradient(135deg, ${hexToRgba(accent, 0.14)} 0%, #0F172A 65%, ${hexToRgba(
            ultra?.effectiveVisual?.secondaryColor || '#334155',
            0.2
          )} 100%)`,
        }
      : {
          background: 'linear-gradient(135deg, #0B1220 0%, #152238 100%)',
        };

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      style={styleVars}
      className={`group sp-neon-card flex flex-col justify-between overflow-hidden text-left ${
        onClick ? 'cursor-pointer' : ''
      } ${selected ? 'ring-2 ring-[var(--sp-accent)]' : ''} ${className}`}
    >
      {/* Visual Hero Surface with Clean Institutional Header */}
      <div
        style={!showCardImages ? noImageSurface : undefined}
        className={`relative w-full overflow-hidden bg-[#0F172A] ${
          compact ? 'min-h-[108px]' : showCardImages ? 'min-h-[138px]' : 'min-h-[110px]'
        }`}
      >
        {showCardImages && (
          <img
            src={resolvedVisual}
            alt={title}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105 opacity-70"
          />
        )}
        {/* Crisp dark readability gradient scrim */}
        {showCardImages && <div className="pointer-events-none absolute inset-0 sp-card-visual-scrim" />}

        {/* Top Bar Slots */}
        {(topLeftSlot || topRightSlot) && (
          <div className="relative z-10 flex items-start justify-between gap-2 px-4 pt-3">
            <div className="min-w-0 flex items-center gap-1.5">{topLeftSlot}</div>
            <div className="shrink-0 flex items-center gap-1">{topRightSlot}</div>
          </div>
        )}

        {/* Bottom Title + Subtitle + Circular Arrow Button */}
        <div
          className={`relative z-10 flex items-end justify-between gap-2.5 px-4 pb-3.5 ${
            topLeftSlot || topRightSlot ? 'pt-5' : compact || !showCardImages ? 'pt-7' : 'pt-14'
          }`}
        >
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <p className="text-[11px] font-medium text-slate-300 truncate mb-0.5">
                {eyebrow}
              </p>
            )}
            <h4 className="font-display text-[15px] font-bold leading-tight text-white line-clamp-2 break-words">
              {title}
            </h4>
            {subtitle && (
              <p className="mt-1 text-[11px] font-normal leading-snug text-slate-300/90 line-clamp-1">
                {subtitle}
              </p>
            )}
          </div>

          {showArrowButton && (
            <span
              aria-hidden="true"
              style={styleVars}
              className="h-7 w-7 rounded-full border border-white/20 bg-white/10 text-white group-hover:bg-rose-700 group-hover:border-rose-700 transition-colors flex items-center justify-center shrink-0"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>

      {/* Optional Hairline Telemetry Metrics Band */}
      {metrics && metrics.length > 0 && (
        <div
          className={`border-t border-[var(--sp-border)] bg-[var(--ultra-card-bg,var(--sp-surface-2))] grid divide-x divide-[var(--sp-border)] text-center ${
            metrics.length === 4
              ? 'grid-cols-4'
              : metrics.length === 3
              ? 'grid-cols-3'
              : metrics.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-1'
          }`}
        >
          {metrics.map((m) => (
            <div key={m.label} className="py-2 px-1.5">
              <p
                style={m.highlight ? { color: accent } : undefined}
                className={`font-mono text-xs font-bold tabular-nums ${
                  m.highlight ? '' : 'text-[var(--sp-text)]'
                }`}
              >
                {m.value}
              </p>
              <p className="text-[10px] text-[var(--sp-text-soft)] truncate">{m.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Optional Footer Slot */}
      {footerSlot}
    </div>
  );
};

interface CrimsonSectionBannerProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  helpId?: string;
  className?: string;
}

export const CrimsonSectionBanner: React.FC<CrimsonSectionBannerProps> = ({
  title,
  subtitle,
  icon,
  rightSlot,
  helpId,
  className = '',
}) => {
  return (
    <div
      className={`sp-crimson-ribbon px-5 py-4 flex flex-wrap items-center justify-between gap-3.5 ${className}`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {icon && (
          <div className="h-10 w-10 rounded-xl border border-white/15 bg-white/[0.08] flex items-center justify-center text-white shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-white truncate">
              {title}
            </h3>
            {helpId && <HelpInfoButton helpId={helpId} size="sm" />}
          </div>
          {subtitle && (
            <p className="text-xs font-normal text-slate-300/90 line-clamp-1 mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {rightSlot && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightSlot}</div>}
    </div>
  );
};

export interface NeonKpiCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  secondaryValue?: React.ReactNode;
  accentColor?: string;
  imageUrl?: string;
  visualKey?: string;
  indexSeed?: number;
  icon?: React.ReactNode;
  showArrowButton?: boolean;
  arrowDirection?: 'right' | 'up-right';
  sparkline?: number[];
  helpId?: string;
  onClick?: () => void;
  className?: string;
  valueClassName?: string;
  subtitleAccent?: boolean;
}

export const NeonKpiCard: React.FC<NeonKpiCardProps> = ({
  label,
  value,
  subtitle,
  secondaryValue,
  accentColor = '#0F172A',
  icon,
  showArrowButton,
  arrowDirection = 'up-right',
  sparkline,
  helpId,
  onClick,
  className = '',
  valueClassName,
  subtitleAccent = false,
}) => {
  const ultra = useOptionalUltraEditor();
  const userEnabled = Boolean(ultra?.userVisualPrefs?.enabled);
  const userAccent =
    userEnabled && isValidHexColor(ultra?.userVisualPrefs?.accentColor)
      ? ultra?.userVisualPrefs?.accentColor
      : undefined;

  const accent = normalizeAccentColor(userAccent || accentColor, '#0F172A');
  const shouldShowArrow = showArrowButton ?? Boolean(onClick);

  const isLongValue = typeof value === 'string' && value.length > 13;
  const resolvedValueClass =
    valueClassName ||
    (isLongValue
      ? 'text-lg sm:text-xl leading-tight'
      : 'text-2xl leading-tight');

  const styleVars = {
    '--neon-accent': accent,
    '--kpi-accent': accent,
  } as React.CSSProperties;

  const sparkPoints = React.useMemo(() => {
    if (!sparkline || sparkline.length < 2) return '';
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    const span = max - min || 1;
    return sparkline
      .map((v, i) => {
        const x = (i / (sparkline.length - 1)) * 68;
        const y = 24 - ((v - min) / span) * 18;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [sparkline]);

  const content = (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          {icon && (
            <span className="sp-kpi-icon h-9 w-9 rounded-xl border border-[var(--sp-border)] flex items-center justify-center shrink-0">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <div
              className={`font-display font-extrabold tracking-tight tabular-nums break-words text-[var(--sp-text)] ${resolvedValueClass}`}
            >
              {value}
            </div>
            <div className="flex items-center gap-1 mt-0.5 min-w-0">
              <p className="text-xs font-medium text-[var(--sp-text-muted)] leading-snug line-clamp-1">
                {label}
              </p>
              {helpId && (
                <HelpInfoButton
                  helpId={helpId}
                  label={typeof label === 'string' ? label : undefined}
                  size="xs"
                />
              )}
            </div>
          </div>
        </div>

        {shouldShowArrow && (
          <span
            aria-hidden="true"
            className="h-6 w-6 rounded-lg border border-[var(--sp-border)] text-[var(--sp-text-soft)] group-hover:text-[var(--sp-text)] group-hover:border-[var(--sp-border-strong)] transition-colors flex items-center justify-center shrink-0"
          >
            {arrowDirection === 'right' ? (
              <ArrowRight className="h-3 w-3" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" />
            )}
          </span>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-[var(--sp-border)] flex items-end justify-between gap-2">
        <div className="min-w-0 flex-1">
          {subtitle && (
            <p
              className={`text-[11px] font-medium leading-snug line-clamp-1 ${
                subtitleAccent ? 'sp-kpi-accent-fg' : 'text-[var(--sp-text-soft)]'
              }`}
            >
              {subtitle}
            </p>
          )}
          {secondaryValue && (
            <span className="sp-kpi-accent-fg text-[11px] font-semibold tabular-nums block mt-0.5">
              {secondaryValue}
            </span>
          )}
        </div>

        {sparkPoints && (
          <svg
            width="68"
            height="26"
            viewBox="0 0 68 26"
            aria-hidden="true"
            className="sp-kpi-accent-fg shrink-0 overflow-visible"
          >
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={sparkPoints}
            />
          </svg>
        )}
      </div>
    </>
  );

  const baseClass = `group sp-neon-card relative overflow-hidden bg-[var(--ultra-card-bg,var(--sp-surface-2))] p-4 text-left flex flex-col justify-between min-h-[112px] ${className}`;

  if (onClick) {
    if (helpId) {
      return (
        <div
          role="button"
          tabIndex={0}
          onClick={onClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onClick();
            }
          }}
          style={styleVars}
          className={`${baseClass} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500`}
        >
          {content}
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={onClick}
        style={styleVars}
        className={`${baseClass} cursor-pointer`}
      >
        {content}
      </button>
    );
  }

  return (
    <div style={styleVars} className={baseClass}>
      {content}
    </div>
  );
};
