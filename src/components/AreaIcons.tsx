import React from 'react';
import {
  Activity,
  Apple,
  ArchiveRestore,
  Award,
  BadgeCheck,
  Banknote,
  BarChart2,
  BarChart3,
  BatteryCharging,
  BellRing,
  Binoculars,
  BookOpen,
  Box,
  Boxes,
  Brain,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  CalendarDays,
  CalendarRange,
  CircleDot,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coffee,
  Compass,
  Cpu,
  CreditCard,
  Crosshair,
  Database,
  Droplets,
  Dumbbell,
  FileCheck2,
  FileSearch,
  FileSignature,
  FileSpreadsheet,
  FileText,
  Film,
  Flag,
  Flame,
  FlaskConical,
  Flower2,
  FolderArchive,
  FolderKanban,
  Gauge,
  Gavel,
  GitCompareArrows,
  GitMerge,
  Globe,
  GraduationCap,
  Grid3x3,
  Handshake,
  HardDrive,
  Heart,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  History,
  Home,
  IdCard,
  Image,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LineChart,
  ListChecks,
  ListPlus,
  Lock,
  Mail,
  Megaphone,
  MessageSquare,
  Mic,
  MoonStar,
  Mountain,
  Move3d,
  Music,
  Newspaper,
  NotebookPen,
  Orbit,
  Package,
  Palette,
  PanelLeft,
  Percent,
  PieChart,
  Pin,
  Presentation,
  QrCode,
  Radar,
  Radio,
  Repeat,
  Ruler,
  Satellite,
  Scale,
  ScanLine,
  ScrollText,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldPlus,
  Shirt,
  ShoppingBag,
  Siren,
  Sliders,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  Stethoscope,
  Sun,
  Swords,
  Tags,
  Target,
  Tent,
  TestTube2,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Truck,
  Tv,
  UserCheck,
  UserCog,
  UserPlus,
  UserSquare2,
  Users,
  Utensils,
  Video,
  Wallet,
  Waves,
  Wifi,
  Wind,
  Workflow,
  Wrench,
  Zap,
} from 'lucide-react';
import { Institution } from '../types/sportpro';

export function getAreaIcon(areaId: string, className = 'w-4 h-4') {
  switch (areaId) {
    case 'area_superadmin':
      return <ShieldCheck className={className} />;
    case 'area_inicio':
      return <Home className={className} />;
    case 'area_operacion':
      return <Calendar className={className} />;
    case 'area_personas':
      return <Users className={className} />;
    case 'area_entrenamiento':
      return <Flame className={className} />;
    case 'area_competicion':
      return <Trophy className={className} />;
    case 'area_salud':
      return <HeartPulse className={className} />;
    case 'area_instalaciones':
      return <Building2 className={className} />;
    case 'area_finanzas':
      return <Wallet className={className} />;
    case 'area_comunidad':
      return <MessageSquare className={className} />;
    case 'area_analitica':
      return <BarChart3 className={className} />;
    case 'area_herramientas':
      return <Cpu className={className} />;
    case 'area_sistema':
      return <Settings className={className} />;
    case 'area_academia':
      return <GraduationCap className={className} />;
    case 'area_logistica_viajes':
      return <Bus className={className} />;
    case 'area_esports_innovacion':
      return <Zap className={className} />;
    case 'area_legales_sostenibilidad':
      return <Sprout className={className} />;
    case 'area_acuaticos':
      return <Waves className={className} />;
    case 'area_combate_marciales':
      return <Swords className={className} />;
    case 'area_arte_cultura':
      return <Music className={className} />;
    case 'area_colonias_aire_libre':
      return <Tent className={className} />;
    case 'area_comedores_gastronomia':
      return <Utensils className={className} />;
    case 'area_boutique_fitness':
      return <Dumbbell className={className} />;
    case 'area_bienestar_spa':
      return <Flower2 className={className} />;
    case 'area_gestion_publica':
      return <Landmark className={className} />;
    case 'area_raqueta_canchas':
      return <Target className={className} />;
    case 'area_deporte_adaptado':
      return <HeartHandshake className={className} />;
    case 'area_federaciones_ligas':
      return <Flag className={className} />;
    case 'area_turismo_residencias':
      return <Compass className={className} />;
    case 'area_marketing_socios':
      return <Megaphone className={className} />;
    case 'area_infraestructura_seguridad':
      return <Wrench className={className} />;
    case 'area_cuerpo_tecnico_dt':
      return <ClipboardList className={className} />;
    case 'area_pedagogia_profesores':
      return <GraduationCap className={className} />;
    case 'area_taller_tecnico_dt':
      return <NotebookPen className={className} />;
    case 'area_arqueros_especialistas':
      return <Shield className={className} />;
    case 'area_running_ciclismo_triatlon':
      return <TrendingUp className={className} />;
    case 'area_nautica_remo_vela':
      return <Waves className={className} />;
    case 'area_golf_hipica_precision':
      return <Crosshair className={className} />;
    case 'area_arbitraje_mesas_reglamentos':
      return <Gavel className={className} />;
    case 'area_audiovisual_broadcast_club':
      return <Tv className={className} />;
    case 'area_odontologia_podologia_preventiva':
      return <Stethoscope className={className} />;
    case 'area_becas_patronato_social':
      return <HeartHandshake className={className} />;
    case 'area_eventos_concesiones_ferias':
      return <Tent className={className} />;
    case 'area_patrimonio_museo_socios_vitalicios':
      return <Trophy className={className} />;
    case 'area_deportes_motor_karting':
      return <Gauge className={className} />;
    case 'area_escalada_montana_boulder':
      return <Compass className={className} />;
    case 'area_patinaje_hockey_ruedas':
      return <Zap className={className} />;
    case 'area_gimnasia_acrobatica_trampolin':
      return <Sparkles className={className} />;
    case 'area_crossfit_halterofilia_strongman':
      return <Dumbbell className={className} />;
    case 'area_esgrima_tiro_olimpico':
      return <Swords className={className} />;
    case 'area_voleibol_beach_voley':
      return <CircleDot className={className} />;
    case 'area_rugby_scrum_contacto':
      return <ShieldCheck className={className} />;
    case 'area_hockey_cesped_sintetico':
      return <Droplets className={className} />;
    case 'area_basquet_formacion_shooting':
      return <Target className={className} />;
    case 'area_boxeo_olimpico_ring':
      return <Award className={className} />;
    case 'area_tenis_mesa_badminton_pickleball':
      return <Crosshair className={className} />;
    case 'area_psicopedagogia_coaching_mental':
      return <Brain className={className} />;
    case 'area_relaciones_familia_comisiones':
      return <Users className={className} />;
    case 'area_turf_cesped_agronomia':
      return <Sprout className={className} />;
    case 'area_kiosco_indumentaria_merch_pro':
      return <Shirt className={className} />;
    case 'area_empleabilidad_pasantias_egresados':
      return <Briefcase className={className} />;
    case 'area_compras_licitaciones_patrimonio':
      return <Gavel className={className} />;
    case 'area_protocolo_ceremonial_diplomacia':
      return <Flag className={className} />;
    case 'area_datos_abiertos_calidad_iso':
      return <ClipboardCheck className={className} />;
    case 'area_mi_progreso_fuerza_marca':
      return <TrendingUp className={className} />;
    case 'area_mi_membresia_cuotas_pases':
      return <Wallet className={className} />;
    case 'area_mis_reservas_agenda_personal':
      return <CalendarDays className={className} />;
    case 'area_estudiante_estudio_examenes':
      return <GraduationCap className={className} />;
    case 'area_mi_salud_descanso_chequeos':
      return <HeartPulse className={className} />;
    case 'area_mi_nutricion_agua_viandas':
      return <Droplets className={className} />;
    case 'area_mi_rutina_casa_viaje':
      return <Timer className={className} />;
    case 'area_comunidad_desafios_amigos':
      return <Trophy className={className} />;
    case 'area_beneficios_descuentos_comercios':
      return <Tags className={className} />;
    case 'area_mi_equipamiento_calzado_raqueta':
      return <Wrench className={className} />;
    case 'area_primeros_pasos_induccion_socio':
      return <Compass className={className} />;
    case 'area_autoservicio_tramites_sugerencias':
      return <MessageSquare className={className} />;
    case 'area_mis_partidos_highlights_carnet':
      return <Award className={className} />;
    case 'area_educacion_financiera_becas_alumno':
      return <Percent className={className} />;
    case 'area_seguridad_personal_retiro_seguro':
      return <ShieldCheck className={className} />;
    case 'area_accesibilidad_idiomas_lectura':
      return <Sliders className={className} />;
    case 'area_handball_futsal_tactico':
      return <Timer className={className} />;
    case 'area_beisbol_softbol_diamante':
      return <Target className={className} />;
    case 'area_atletismo_pista_campo':
      return <TrendingUp className={className} />;
    case 'area_surf_ola_viento':
      return <Waves className={className} />;
    case 'area_nieve_esqui_snowboard':
      return <Mountain className={className} />;
    case 'area_ajedrez_mentes_elo':
      return <Brain className={className} />;
    case 'area_skate_bmx_urbano':
      return <Zap className={className} />;
    case 'area_fronton_paleta_squash':
      return <CircleDot className={className} />;
    case 'area_hielo_hockey_curling':
      return <Wind className={className} />;
    case 'area_cricket_lacrosse_alternativos':
      return <Award className={className} />;
    case 'area_orientacion_aventura_gps':
      return <Compass className={className} />;
    case 'area_estadio_ticketing_tribunas':
      return <Building2 className={className} />;
    case 'area_ia_predictiva_rendimiento':
      return <Cpu className={className} />;
    case 'area_fuerza_isocinetica_cmj':
      return <Gauge className={className} />;
    case 'area_energia_hidrica_solar':
      return <Sun className={className} />;
    case 'area_licencias_activaciones_marcas':
      return <Handshake className={className} />;
    case 'area_privacidad_gdpr_compliance':
      return <Lock className={className} />;
    case 'area_car_altura_hipoxia':
      return <Activity className={className} />;
    case 'area_grandes_eventos_voluntariado':
      return <Flag className={className} />;
    case 'area_estrategia_simulacion_temporada':
      return <BarChart3 className={className} />;
    case 'area_contabilidad_balances':
      return <BookOpen className={className} />;
    case 'area_tesoreria_bancos_inversiones':
      return <Landmark className={className} />;
    case 'area_impuestos_facturacion_fiscal':
      return <FileSpreadsheet className={className} />;
    case 'area_costos_rentabilidad_control':
      return <PieChart className={className} />;
    case 'area_nomina_sueldos_honorarios':
      return <Banknote className={className} />;
    case 'area_auditoria_financiera_obras':
      return <ShieldCheck className={className} />;
    case 'area_sostenibilidad_huella_economia':
      return <Sprout className={className} />;
    case 'area_relaciones_institucionales_alianzas':
      return <Handshake className={className} />;
    case 'area_medicina_laboratorio_dopaje':
      return <Stethoscope className={className} />;
    case 'area_ciencias_sueno_recuperacion':
      return <MoonStar className={className} />;
    case 'area_innovacion_tecnologia_iot':
      return <Cpu className={className} />;
    case 'area_fidelizacion_socios_crm':
      return <HeartHandshake className={className} />;
    case 'area_gobierno_riesgos_continuidad':
      return <ShieldAlert className={className} />;
    case 'area_arquitectura_proyectos_expansion':
      return <Building2 className={className} />;
    case 'area_estacionamiento_movilidad':
      return <Bus className={className} />;
    case 'area_calistenia_parkour_ocr':
      return <Dumbbell className={className} />;
    case 'area_ludoteca_guarderia_infantil':
      return <Heart className={className} />;
    case 'area_radio_podcast_editorial':
      return <Radio className={className} />;
    case 'area_elecciones_padron_societario':
      return <Scale className={className} />;
    case 'area_buceo_actividades_subacuaticas':
      return <Waves className={className} />;
    case 'area_gimnasio_hub':
      return <Dumbbell className={className} />;
    default:
      return <Sliders className={className} />;
  }
}

export function getModuleIcon(moduleId: string, className = 'w-4 h-4') {
  switch (moduleId) {
    // 1) Administración de Plataforma
    case 'superadmin':
      return <LayoutDashboard className={className} />;
    case 'superadmin_insts':
      return <Building2 className={className} />;
    case 'superadmin_inst_types':
      return <Layers className={className} />;
    case 'superadmin_admins':
      return <UserCog className={className} />;
    case 'superadmin_users':
      return <Users className={className} />;
    case 'superadmin_rbac':
      return <Lock className={className} />;
    case 'superadmin_sidebar_role':
      return <PanelLeft className={className} />;
    case 'superadmin_sys_mods':
      return <Boxes className={className} />;
    case 'superadmin_plans':
      return <CreditCard className={className} />;
    case 'superadmin_reports':
      return <BarChart3 className={className} />;
    case 'superadmin_audit':
      return <History className={className} />;
    case 'superadmin_params':
      return <Sliders className={className} />;
    case 'superadmin_splash':
      return <Sparkles className={className} />;
    case 'superadmin_manual':
      return <BookOpen className={className} />;
    case 'superadmin_ultra':
      return <Layers className={className} />;

    // 2) Inicio
    case 'dashboard':
      return <Home className={className} />;
    case 'alertas':
      return <BellRing className={className} />;
    case 'favoritos':
      return <Star className={className} />;
    case 'portal_deportista':
      return <UserSquare2 className={className} />;
    case 'pulso_vivo':
      return <Activity className={className} />;
    case 'comando_vivo':
      return <Radar className={className} />;
    case 'gestion_universal':
      return <Grid3x3 className={className} />;
    case 'centro_ayuda':
      return <HelpCircle className={className} />;
    case 'rewards':
      return <Award className={className} />;
    case 'musica':
      return <Music className={className} />;

    // 3) Operación Diaria
    case 'asistencia':
      return <UserCheck className={className} />;
    case 'calendario':
      return <CalendarDays className={className} />;
    case 'turnos':
      return <Clock className={className} />;
    case 'eventos':
      return <Sparkles className={className} />;
    case 'plantillas_recurrencia':
      return <Repeat className={className} />;
    case 'emergencias':
      return <Siren className={className} />;
    case 'mesa_ayuda':
      return <LifeBuoy className={className} />;
    case 'reservas_transporte':
      return <Bus className={className} />;
    case 'checklists_operativos':
      return <ClipboardCheck className={className} />;
    case 'protocolo_lluvia_canchas':
      return <ShieldAlert className={className} />;

    // 4) Personas y Plantel
    case 'inscripcion_integral':
      return <UserPlus className={className} />;
    case 'aprobacion_usuarios':
      return <ShieldCheck className={className} />;
    case 'personas':
      return <Users className={className} />;
    case 'pasaporte_socio':
      return <IdCard className={className} />;
    case 'categorias':
      return <Tags className={className} />;
    case 'portal_familias':
      return <HeartHandshake className={className} />;
    case 'recursos_humanos':
      return <Briefcase className={className} />;
    case 'scouting':
      return <Binoculars className={className} />;
    case 'contratos_fichajes':
      return <FileSignature className={className} />;
    case 'habilitaciones_pases':
      return <BadgeCheck className={className} />;
    case 'fan_engagement':
      return <Megaphone className={className} />;
    case 'voluntarios_staff':
      return <HeartHandshake className={className} />;
    case 'autorizaciones_viajes':
      return <FileCheck2 className={className} />;

    // 5) Entrenamiento y Táctica
    case 'planificaciones':
      return <CalendarRange className={className} />;
    case 'entrenamientos':
      return <Dumbbell className={className} />;
    case 'ejercicios':
      return <ListChecks className={className} />;
    case 'cuaderno_dt':
      return <NotebookPen className={className} />;
    case 'centro_dt':
      return <Compass className={className} />;
    case 'tactica':
      return <Presentation className={className} />;
    case 'videolab':
      return <Video className={className} />;
    case 'experiencia_interactiva':
      return <Orbit className={className} />;
    case 'gemelo_digital_simulador':
      return <Cpu className={className} />;
    case 'generador_rutinas':
      return <Dumbbell className={className} />;
    case 'marcas_personales':
      return <Award className={className} />;
    case 'pizarra_cargas_rpe':
      return <Activity className={className} />;
    case 'banco_videos_analisis':
      return <Video className={className} />;

    // 6) Competición y Torneos
    case 'partidos':
      return <Flag className={className} />;
    case 'scouting_rivales':
      return <Crosshair className={className} />;
    case 'abp_balon_parado':
      return <CircleDot className={className} />;
    case 'competencias':
      return <Trophy className={className} />;
    case 'torneos_fixture':
      return <GitMerge className={className} />;
    case 'campus_clinicas':
      return <Tent className={className} />;
    case 'arbitraje_oficiales':
      return <Scale className={className} />;
    case 'tribunal_disciplina':
      return <Gavel className={className} />;
    case 'giras_logistica':
      return <Bus className={className} />;
    case 'convocatorias_citaciones':
      return <ListChecks className={className} />;
    case 'planillero_vivo_actas':
      return <Timer className={className} />;
    case 'torneo_goleadores_tablas':
      return <Trophy className={className} />;

    // 7) Rendimiento y Salud
    case 'progreso_360':
      return <TrendingUp className={className} />;
    case 'evaluaciones':
      return <ClipboardList className={className} />;
    case 'laboratorio_progresion':
      return <FlaskConical className={className} />;
    case 'ficha_medica':
      return <Stethoscope className={className} />;
    case 'kinesiologia_rtp':
      return <HeartPulse className={className} />;
    case 'telemetria_gps':
      return <Satellite className={className} />;
    case 'nutricion':
      return <Apple className={className} />;
    case 'recuperacion_wellness':
      return <BatteryCharging className={className} />;
    case 'psicologia_deportiva':
      return <Brain className={className} />;
    case 'cronobiologia_sueno':
      return <MoonStar className={className} />;
    case 'salud_femenina':
      return <Heart className={className} />;
    case 'cantera_biobanding':
      return <Sprout className={className} />;
    case 'biomecanica':
      return <Move3d className={className} />;
    case 'neuro_deporte':
      return <Zap className={className} />;
    case 'termoregulacion_hidratacion':
      return <Droplets className={className} />;
    case 'fisiologia_vo2_lactato':
      return <Wind className={className} />;
    case 'antropometria_isak':
      return <Ruler className={className} />;
    case 'perfil_fuerza_velocidad':
      return <Gauge className={className} />;
    case 'antidopaje':
      return <TestTube2 className={className} />;
    case 'objetivos_habitos':
      return <Target className={className} />;
    case 'banco_pruebas_fisicas':
      return <Gauge className={className} />;
    case 'control_hidratacion_peso':
      return <Droplets className={className} />;

    // 8) Instalaciones y Gimnasio
    case 'instalaciones':
      return <Building2 className={className} />;
    case 'gimnasio':
      return <Dumbbell className={className} />;
    case 'smart_gym':
      return <Wifi className={className} />;
    case 'lockers_accesos':
      return <KeyRound className={className} />;
    case 'inventario':
      return <Package className={className} />;
    case 'equipaciones_kit':
      return <Shirt className={className} />;
    case 'objetos_perdidos':
      return <ArchiveRestore className={className} />;
    case 'check_in_facial_rfid':
      return <ScanLine className={className} />;
    case 'mantenimiento_preventivo':
      return <Wrench className={className} />;
    case 'control_vestuarios_botiquin':
      return <ShieldCheck className={className} />;

    // 9) Administración y Finanzas
    case 'administracion_institucional':
    case 'suite_institucional':
      return <Landmark className={className} />;
    case 'becas_beneficios':
      return <Percent className={className} />;
    case 'asambleas_actas':
      return <ScrollText className={className} />;
    case 'seguros_cumplimiento':
      return <FileCheck2 className={className} />;
    case 'bufet_cantina':
      return <Coffee className={className} />;
    case 'gestion_administrativa':
      return <FolderArchive className={className} />;
    case 'finanzas':
      return <Wallet className={className} />;
    case 'arqueo_caja':
      return <Banknote className={className} />;
    case 'presupuesto_actividades':
      return <PieChart className={className} />;
    case 'compras_proveedores':
      return <Truck className={className} />;
    case 'patrocinios_sponsors':
      return <Handshake className={className} />;
    case 'tienda_oficial':
      return <ShoppingBag className={className} />;
    case 'billetera_virtual':
      return <Wallet className={className} />;
    case 'viaticos_rendiciones':
      return <Banknote className={className} />;
    case 'cuotas_planes_cobros':
      return <CreditCard className={className} />;
    case 'caja_chica_buffet_turnos':
      return <Banknote className={className} />;
    case 'flujo_caja_proyectado':
      return <TrendingUp className={className} />;
    case 'cobranzas_mora_recupero':
      return <Repeat className={className} />;
    case 'centros_costo_rentabilidad':
      return <PieChart className={className} />;
    case 'inversiones_plazos_fijos':
      return <LineChart className={className} />;
    case 'deuda_prestamos_financiamiento':
      return <Landmark className={className} />;
    case 'cierres_mensuales_contables':
      return <ClipboardCheck className={className} />;
    case 'contabilidad_plan_cuentas':
      return <ListChecks className={className} />;
    case 'contabilidad_asientos_diario':
      return <BookOpen className={className} />;
    case 'contabilidad_balances_resultados':
      return <Scale className={className} />;
    case 'bancos_conciliacion_extractos':
      return <GitCompareArrows className={className} />;
    case 'bancos_cheques_valores':
      return <FileSignature className={className} />;
    case 'bancos_pasarelas_cobro':
      return <CreditCard className={className} />;
    case 'fiscal_facturacion_electronica':
      return <FileText className={className} />;
    case 'fiscal_libro_iva_retenciones':
      return <FileSpreadsheet className={className} />;
    case 'fiscal_calendario_ddjj':
      return <CalendarRange className={className} />;
    case 'costos_disciplina_margen':
      return <BarChart3 className={className} />;
    case 'costos_punto_equilibrio':
      return <Gauge className={className} />;
    case 'costos_kpis_ebitda':
      return <TrendingUp className={className} />;
    case 'nomina_liquidacion_sueldos':
      return <Banknote className={className} />;
    case 'nomina_honorarios_staff':
      return <Briefcase className={className} />;
    case 'nomina_anticipos_cargas':
      return <Clock className={className} />;
    case 'auditoria_comprobantes_control':
      return <FileSearch className={className} />;
    case 'auditoria_comision_revisora':
      return <ShieldCheck className={className} />;
    case 'obras_fondos_subsidios':
      return <Building2 className={className} />;
    case 'eco_huella_carbono_club':
      return <Sprout className={className} />;
    case 'eco_reciclaje_residuos_sede':
      return <ArchiveRestore className={className} />;
    case 'eco_movilidad_sustentable':
      return <Compass className={className} />;
    case 'rel_convenios_empresas_salud':
      return <Handshake className={className} />;
    case 'rel_camaras_municipios_ongs':
      return <Globe className={className} />;
    case 'rel_hermanamientos_interclubes':
      return <Flag className={className} />;
    case 'med_control_antidopaje_tue':
      return <ShieldCheck className={className} />;
    case 'med_laboratorio_biomarcadores':
      return <FlaskConical className={className} />;
    case 'med_protocolo_conmocion_rtp':
      return <Brain className={className} />;
    case 'rec_monitoreo_sueno_hrv':
      return <MoonStar className={className} />;
    case 'rec_crioterapia_contraste_bano':
      return <Droplets className={className} />;
    case 'rec_botas_compresion_masaje':
      return <HeartPulse className={className} />;
    case 'iot_sensores_cancha_gps':
      return <Radar className={className} />;
    case 'iot_mantenimiento_electronico_led':
      return <Wifi className={className} />;
    case 'iot_integraciones_api_webhooks':
      return <Workflow className={className} />;
    case 'crm_captacion_leads_visitas':
      return <UserPlus className={className} />;
    case 'crm_retencion_riesgo_baja':
      return <UserCheck className={className} />;
    case 'crm_club_beneficios_niveles':
      return <Star className={className} />;
    case 'gov_matriz_riesgos_institucional':
      return <ShieldAlert className={className} />;
    case 'gov_plan_continuidad_crisis':
      return <Siren className={className} />;
    case 'gov_politicas_etica_denuncias':
      return <Scale className={className} />;
    case 'arq_masterplan_etapas_obra':
      return <Layers className={className} />;
    case 'arq_planos_permisos_habilitacion':
      return <FileCheck2 className={className} />;
    case 'arq_proveedores_obra_certificados':
      return <Ruler className={className} />;
    case 'est_cocheras_abonos':
      return <QrCode className={className} />;
    case 'est_accesos_patentes_flujo':
      return <Truck className={className} />;
    case 'cal_barras_progresiones':
      return <Dumbbell className={className} />;
    case 'cal_parkour_ocr_circuitos':
      return <Flame className={className} />;
    case 'lud_turnos_sala_juegos':
      return <Heart className={className} />;
    case 'lud_retiro_seguridad_talleres':
      return <IdCard className={className} />;
    case 'rad_radio_podcast_cabina':
      return <Mic className={className} />;
    case 'rad_biblioteca_hemeroteca':
      return <BookOpen className={className} />;
    case 'ele_padron_mesas_junta':
      return <ListChecks className={className} />;
    case 'ele_listas_escrutinio_actas':
      return <ClipboardCheck className={className} />;
    case 'buc_equipos_compresor_tanques':
      return <Gauge className={className} />;
    case 'buc_salidas_tablas_certificaciones':
      return <Waves className={className} />;
    case 'gim_pro_panel':
      return <Dumbbell className={className} />;
    case 'gim_pro_planificaciones':
      return <ClipboardList className={className} />;
    case 'gim_pro_alumnos':
      return <Users className={className} />;
    case 'gim_pro_ejercicios':
      return <Dumbbell className={className} />;
    case 'gim_pro_rutinas':
      return <Layers className={className} />;
    case 'gim_pro_categorias':
      return <FolderKanban className={className} />;
    case 'gim_pro_progreso':
      return <TrendingUp className={className} />;
    case 'gim_pro_calendario':
      return <CalendarDays className={className} />;
    case 'gim_pro_informes':
      return <BarChart3 className={className} />;

    // 10) Comunidad y Comunicación
    case 'chat':
      return <MessageSquare className={className} />;
    case 'noticias_internas':
      return <Newspaper className={className} />;
    case 'contenidos':
      return <Image className={className} />;
    case 'tareas_comunicados_tablon':
      return <Pin className={className} />;
    case 'email_oficial':
      return <Mail className={className} />;
    case 'prensa_medios':
      return <Mic className={className} />;
    case 'encuestas':
      return <BarChart2 className={className} />;
    case 'cursos':
      return <GraduationCap className={className} />;
    case 'documentos':
      return <FileText className={className} />;
    case 'streaming_vivo':
      return <Tv className={className} />;
    case 'bolsa_equipamiento':
      return <ShoppingBag className={className} />;
    case 'sala_prensa_partidos':
      return <Newspaper className={className} />;

    // 11) Analítica e Informes
    case 'estadisticas':
      return <BarChart3 className={className} />;
    case 'analitica_avanzada':
      return <LineChart className={className} />;
    case 'comparativa':
      return <GitCompareArrows className={className} />;
    case 'reportes':
      return <FileSpreadsheet className={className} />;
    case 'inteligencia_estrategica':
      return <Compass className={className} />;
    case 'radar_retencion':
      return <Radar className={className} />;

    // 12) Herramientas e Integraciones
    case 'qr_hub':
      return <QrCode className={className} />;
    case 'automatizaciones':
      return <Workflow className={className} />;
    case 'mi_google_drive':
      return <HardDrive className={className} />;
    case 'multimedia':
      return <Film className={className} />;
    case 'almacenamiento':
      return <Database className={className} />;
    case 'android_hub':
      return <Smartphone className={className} />;
    case 'generador_credenciales':
      return <IdCard className={className} />;

    // 13) Configuración y Sistema
    case 'configuracion':
      return <Settings className={className} />;
    case 'personalizacion':
      return <Palette className={className} />;
    case 'gobernanza_historial_config':
      return <Shield className={className} />;
    case 'campos_personalizados':
      return <ListPlus className={className} />;
    case 'auditoria':
      return <FileSearch className={className} />;
    case 'papelera':
      return <Trash2 className={className} />;

    // 14) Academia, Escuelas y Formación
    case 'academia_escuelas_formativas':
      return <GraduationCap className={className} />;
    case 'academia_boletines_progreso':
      return <BookOpen className={className} />;
    case 'academia_niveles_educativos':
      return <Building2 className={className} />;
    case 'academia_certificaciones_docentes':
      return <Award className={className} />;

    // 15) Logística, Flota y Delegaciones
    case 'logistica_flota_traslados':
      return <Bus className={className} />;
    case 'logistica_hospedajes_utileria':
      return <Building2 className={className} />;

    // 16) eSports, Simulación e Innovación
    case 'esports_rosters_scrims':
      return <Trophy className={className} />;
    case 'innovacion_sensores_iot':
      return <Satellite className={className} />;

    // 17) Legales, Gobernanza y Club Sostenible
    case 'legales_cumplimiento_etica':
      return <Scale className={className} />;
    case 'sostenibilidad_club_verde':
      return <Sprout className={className} />;

    // 18) Disciplinas Acuáticas y Natatorios
    case 'acuatico_escuela_carriles':
      return <Waves className={className} />;
    case 'acuatico_seguridad_agua':
      return <LifeBuoy className={className} />;
    case 'acuatico_torneos_aguas':
      return <Trophy className={className} />;

    // 19) Artes Marciales y Deportes de Combate
    case 'combate_grados_tatami':
      return <Award className={className} />;
    case 'combate_sparring_pesaje':
      return <Swords className={className} />;

    // 20) Arte, Danza, Música y Cultura
    case 'arte_talleres_ensayos':
      return <Music className={className} />;
    case 'arte_muestras_jurados':
      return <Sparkles className={className} />;

    // 21) Colonias, Campamentos y Aire Libre
    case 'colonias_grupos_turnos':
      return <Users className={className} />;
    case 'colonias_campamentos_rutas':
      return <Tent className={className} />;

    // 22) Comedores, Cocina y Seguridad Alimentaria
    case 'comedor_menus_alergias':
      return <Utensils className={className} />;
    case 'comedor_cocina_viandas':
      return <Apple className={className} />;

    // 23) Estudios Boutique, Pilates, Yoga y Fitness
    case 'boutique_clases_camas':
      return <Dumbbell className={className} />;
    case 'boutique_programas_especiales':
      return <Heart className={className} />;

    // 24) Bienestar, Spa Deportivo y Recuperación
    case 'bienestar_cabinas_terapias':
      return <Flower2 className={className} />;
    case 'bienestar_corporativo_pausas':
      return <Briefcase className={className} />;

    // 25) Gestión Pública, Municipal y Programas Sociales
    case 'publico_polideportivos_programas':
      return <Landmark className={className} />;
    case 'publico_subsidios_transparencia':
      return <FileCheck2 className={className} />;

    // 26) Deportes de Raqueta, Pistas y Rankings
    case 'raqueta_reservas_escaleras':
      return <Target className={className} />;
    case 'raqueta_encordado_proshop':
      return <ShoppingBag className={className} />;

    // 27) Deporte Adaptado, Inclusión y Paradesporto
    case 'adaptado_clasificacion_apoyos':
      return <HeartHandshake className={className} />;
    case 'adaptado_equipamiento_accesibilidad':
      return <ShieldCheck className={className} />;

    // 28) Federaciones, Asociaciones y Ligas Regionales
    case 'federacion_afiliaciones_clubes':
      return <Building2 className={className} />;
    case 'federacion_calendario_selecciones':
      return <Flag className={className} />;

    // 29) Residencias, Pretemporadas y Turismo Deportivo
    case 'residencia_pension_juvenil':
      return <Home className={className} />;
    case 'turismo_pretemporadas_stages':
      return <Compass className={className} />;

    // 30) Marketing, Captación y Experiencia VIP
    case 'marketing_campanas_captacion':
      return <Megaphone className={className} />;
    case 'marketing_hospitality_palcos':
      return <Star className={className} />;

    // 31) Infraestructura, Energía y Seguridad Edilicia
    case 'infra_obras_proyectos':
      return <Wrench className={className} />;
    case 'infra_energia_climatizacion':
      return <Flame className={className} />;
    case 'infra_control_accesos_cctv':
      return <Lock className={className} />;

    // 32) Cuerpo Técnico, Charlas y Dirección de Equipo
    case 'dt_pizarra_convocatoria_titulares':
      return <Users className={className} />;
    case 'dt_charlas_vestuario_objetivos':
      return <Mic className={className} />;
    case 'dt_reuniones_staff_microciclos':
      return <Workflow className={className} />;
    case 'dt_estrategia_cambios_rivales':
      return <Repeat className={className} />;

    // 33) Pedagogía, Clases y Gestión de Profesores
    case 'prof_diario_clases_grupos':
      return <BookOpen className={className} />;
    case 'prof_rubricas_habilidades_tecnicas':
      return <ListChecks className={className} />;
    case 'prof_disponibilidad_suplencias_horas':
      return <Clock className={className} />;

    // 34) Taller Metodológico, Drills y Desarrollo Individual
    case 'dt_banco_drills_tareas':
      return <Crosshair className={className} />;
    case 'dt_seguimiento_individual_idp':
      return <UserCheck className={className} />;
    case 'prof_guardia_material_campo':
      return <Boxes className={className} />;

    // 35) Entrenamiento Específico de Arqueros y Puestos
    case 'esp_arqueros_sesiones_reactivos':
      return <Shield className={className} />;
    case 'esp_puestos_clinicas_tecnicas':
      return <Target className={className} />;

    // 36) Running, Ciclismo, Trail y Triatlón
    case 'end_running_ritmos_series':
      return <TrendingUp className={className} />;
    case 'end_ciclismo_peloton_mecanica':
      return <Gauge className={className} />;

    // 37) Náutica, Remo, Canotaje y Deportes de Agua
    case 'nau_flota_botes_guarderia':
      return <LifeBuoy className={className} />;
    case 'nau_mareas_viento_regatas':
      return <Wind className={className} />;

    // 38) Golf, Hípica, Tiro con Arco y Precisión
    case 'prec_golf_tees_handicap':
      return <Flag className={className} />;
    case 'prec_hipica_arco_lineas':
      return <Crosshair className={className} />;

    // 39) Colegio de Árbitros, Mesas de Control y Planillas
    case 'arb_designaciones_aranceles':
      return <Gavel className={className} />;
    case 'arb_mesas_planillas_var':
      return <ClipboardCheck className={className} />;

    // 40) TV del Club, Broadcast, Fotografía y Archivo
    case 'med_streaming_camaras_tacticas':
      return <Tv className={className} />;
    case 'med_fotografia_archivo_derechos':
      return <Image className={className} />;

    // 41) Salud Preventiva, Odontología y Podología Deportiva
    case 'prev_podologia_plantillas_pisada':
      return <Activity className={className} />;
    case 'prev_odontologia_cardio_screening':
      return <Stethoscope className={className} />;

    // 42) Fundación del Club, Padrinos y Acción Social
    case 'soc_padrinos_becas_solidarias':
      return <HeartHandshake className={className} />;
    case 'soc_ropero_solidario_barrio':
      return <Handshake className={className} />;

    // 43) Alquiler de Predio, Concesiones y Eventos Masivos
    case 'evt_alquiler_salones_quinchos':
      return <Building2 className={className} />;
    case 'evt_concesiones_sponsors_stands':
      return <Tent className={className} />;

    // 44) Historia, Museo, Socios Vitalicios y Subcomisiones
    case 'pat_vitalicios_subcomisiones_penas':
      return <Users className={className} />;
    case 'pat_museo_trofeos_archivo':
      return <Trophy className={className} />;

    // 45) Motor & Karting
    case 'mot_boxes_telemetria_vueltas':
      return <Gauge className={className} />;
    case 'mot_seguridad_cascos_licencias':
      return <ShieldCheck className={className} />;

    // 46) Escalada & Boulder
    case 'esc_muros_rutas_boulder':
      return <Compass className={className} />;
    case 'esc_arnes_cuerdas_salidas':
      return <Shield className={className} />;

    // 47) Patín & Ruedas
    case 'patin_pista_coreografias_ruedas':
      return <Music className={className} />;
    case 'patin_torneos_vestuario_jueces':
      return <Award className={className} />;

    // 48) Gimnasia & Acrobacia
    case 'gim_aparatos_progresiones':
      return <Sparkles className={className} />;
    case 'gim_series_codigos_puntaje':
      return <ClipboardList className={className} />;

    // 49) Halterofilia & Fuerza
    case 'hal_tarimas_calculo_rm':
      return <Dumbbell className={className} />;
    case 'hal_competencias_jueces_prs':
      return <Trophy className={className} />;

    // 50) Esgrima & Tiro
    case 'esg_pedanas_armas_armeria':
      return <Swords className={className} />;
    case 'esg_poules_asaltos_eliminacion':
      return <Crosshair className={className} />;

    // 51) Vóleibol & Beach
    case 'vol_rotaciones_recepcion_set':
      return <Grid3x3 className={className} />;
    case 'vol_arena_canchas_circuitos':
      return <CircleDot className={className} />;

    // 52) Rugby & Scrum
    case 'rug_scrum_tackle_concussion':
      return <ShieldAlert className={className} />;
    case 'rug_giras_tercer_tiempo_camadas':
      return <Users className={className} />;

    // 53) Hockey & Sintético
    case 'hoc_riego_cancha_corners':
      return <Droplets className={className} />;
    case 'hoc_arqueros_bolso_divisiones':
      return <Shield className={className} />;

    // 54) Básquet & 3x3
    case 'bas_mapa_tiro_posesiones':
      return <Target className={className} />;
    case 'bas_torneos_3x3_playgrounds':
      return <Timer className={className} />;

    // 55) Boxeo & Ring
    case 'box_bolsas_sparring_libreta':
      return <FileCheck2 className={className} />;
    case 'box_veladas_ring_vendajes':
      return <Award className={className} />;

    // 56) Tenis de Mesa, Bádminton & Pickleball
    case 'tme_mesas_ligas_handicap':
      return <TrendingUp className={className} />;
    case 'tme_paletas_plumas_clinicas':
      return <Package className={className} />;

    // 57) Coaching & Liderazgo
    case 'coa_capitania_valores_plantel':
      return <Brain className={className} />;
    case 'coa_tutoria_escolar_becas':
      return <BookOpen className={className} />;

    // 58) Padres, Delegados & Peñas
    case 'del_delegados_categoria_actas':
      return <Users className={className} />;
    case 'del_fondos_viaje_rifas_ars':
      return <Wallet className={className} />;

    // 59) Agronomía & Campos
    case 'agr_cesped_corte_fertilizacion':
      return <Sprout className={className} />;
    case 'agr_riego_maquinaria_aspersores':
      return <Droplets className={className} />;

    // 60) Textil & Utilería
    case 'tex_pedidos_camisetas_numeros':
      return <Shirt className={className} />;
    case 'tex_lavadero_stock_utileria':
      return <Boxes className={className} />;

    // 61) Carrera Dual & Egresados
    case 'dua_egresados_orientacion_empleo':
      return <Briefcase className={className} />;
    case 'dua_pasantias_capacitacion_oficios':
      return <GraduationCap className={className} />;

    // 62) Licitaciones & Compras
    case 'lic_compulsa_presupuestos_ars':
      return <Gavel className={className} />;
    case 'lic_bienes_uso_amortizacion':
      return <Package className={className} />;

    // 63) Ceremonial & Protocolo
    case 'cer_actos_aniversarios_banderas':
      return <Flag className={className} />;
    case 'cer_recepcion_delegaciones_vip':
      return <Handshake className={className} />;

    // 64) Calidad & ISO
    case 'cal_auditorias_internas_no_conf':
      return <ClipboardCheck className={className} />;
    case 'cal_encuestas_nps_tableros':
      return <BarChart3 className={className} />;

    // 65) Mi Progreso & PR
    case 'mem_diario_entrenamiento_cargas':
      return <Dumbbell className={className} />;
    case 'mem_calculadora_rm_ritmos_zonas':
      return <Gauge className={className} />;

    // 66) Mis Cuotas & Pases
    case 'mem_mis_cuotas_comprobantes_ars':
      return <Wallet className={className} />;
    case 'mem_pases_invitados_congelamiento':
      return <QrCode className={className} />;

    // 67) Mi Agenda & Turnos
    case 'mem_mis_clases_canchas_checkin':
      return <CalendarDays className={className} />;
    case 'mem_companeros_partido_sparring':
      return <Users className={className} />;

    // 68) Portal del Estudiante
    case 'est_horario_cursada_apuntes_aula':
      return <BookOpen className={className} />;
    case 'est_certificados_alumno_constancias':
      return <FileCheck2 className={className} />;

    // 69) Mi Salud & Apto
    case 'mem_check_bienestar_sueno_energia':
      return <BatteryCharging className={className} />;
    case 'mem_mi_apto_medico_vacunas_qr':
      return <Stethoscope className={className} />;

    // 70) Mi Nutrición
    case 'mem_tracker_agua_comidas_diario':
      return <Droplets className={className} />;
    case 'mem_reserva_viandas_menu_personal':
      return <Utensils className={className} />;

    // 71) Entreno en Casa & Timer
    case 'mem_rutinas_sin_equipo_viaje':
      return <Home className={className} />;
    case 'mem_temporizador_tabata_emom_amrap':
      return <Timer className={className} />;

    // 72) Retos & Amigos
    case 'mem_desafios_mensuales_insignias':
      return <Award className={className} />;
    case 'mem_grupos_entrenamiento_social':
      return <Users className={className} />;

    // 73) Beneficios & Canjes
    case 'mem_cupones_comercios_adheridos':
      return <Tags className={className} />;
    case 'mem_canje_puntos_pases_premio':
      return <Star className={className} />;

    // 74) Mi Equipamiento
    case 'mem_control_km_zapatillas_botines':
      return <Activity className={className} />;
    case 'mem_historial_encordado_bici_equipo':
      return <Wrench className={className} />;

    // 75) Bienvenida Socio
    case 'mem_checklist_primer_dia_maquinas':
      return <ClipboardCheck className={className} />;
    case 'mem_preguntas_frecuentes_horarios':
      return <HelpCircle className={className} />;

    // 76) Mis Trámites
    case 'mem_solicitudes_certificados_cambio':
      return <FileText className={className} />;
    case 'mem_buzon_ideas_voto_mejoras':
      return <MessageSquare className={className} />;

    // 77) Mis Partidos & Highlights
    case 'mem_mi_planilla_minutos_goles':
      return <TrendingUp className={className} />;
    case 'mem_mi_galeria_clips_diplomas':
      return <Film className={className} />;

    // 78) Mis Becas & Créditos
    case 'mem_saldo_creditos_packs_clases':
      return <CreditCard className={className} />;
    case 'mem_postulacion_beca_descuento':
      return <Percent className={className} />;

    // 79) Mi Seguridad
    case 'mem_mis_autorizados_retiro_emergencia':
      return <ShieldCheck className={className} />;
    case 'mem_aviso_llegada_tarde_inasistencia':
      return <Clock className={className} />;

    // 80) Mi Experiencia
    case 'mem_preferencias_notificaciones_canal':
      return <BellRing className={className} />;
    case 'mem_modo_lectura_contraste_tamanos':
      return <Sliders className={className} />;

    // 81) Handball & Futsal
    case 'hbf_exclusiones_rotaciones_futsal':
      return <Timer className={className} />;
    case 'hbf_pizarra_ataque_posicional':
      return <Grid3x3 className={className} />;

    // 82) Béisbol & Sóftbol
    case 'bsb_bullpen_conteo_lanzamientos':
      return <Gauge className={className} />;
    case 'bsb_lineup_bateo_jaulas':
      return <Target className={className} />;

    // 83) Atletismo & Campo
    case 'atl_series_crono_postas':
      return <Clock className={className} />;
    case 'atl_saltos_lanzamientos_tablilla':
      return <Ruler className={className} />;

    // 84) Surf & Deportes Ola
    case 'srf_parte_oleaje_viento_tablas':
      return <Waves className={className} />;
    case 'srf_baterias_heats_prioridad':
      return <Trophy className={className} />;

    // 85) Nieve & Montaña
    case 'nv_pases_alquiler_fijaciones':
      return <QrCode className={className} />;
    case 'nv_parte_nieve_grupos_montana':
      return <Mountain className={className} />;

    // 86) Ajedrez & Mentes
    case 'ajz_suizo_pareos_reloj':
      return <Timer className={className} />;
    case 'ajz_problemas_aperturas_ranking':
      return <Brain className={className} />;

    // 87) Skate, BMX & Urbano
    case 'urb_rondas_trucos_puntaje':
      return <Award className={className} />;
    case 'urb_rampas_cascos_protecciones':
      return <ShieldCheck className={className} />;

    // 88) Frontón & Squash
    case 'frt_torneos_fronton_tanteador':
      return <CircleDot className={className} />;
    case 'frt_canchas_fronton_pelotas':
      return <Building2 className={className} />;

    // 89) Deportes de Hielo
    case 'hie_turnos_lineas_zamboni':
      return <Clock className={className} />;
    case 'hie_pista_patines_afilado_curling':
      return <Wrench className={className} />;

    // 90) Cricket & Lacrosse
    case 'crl_overs_wickets_cuartos':
      return <BarChart3 className={className} />;
    case 'crl_cascos_sticks_campos':
      return <ClipboardCheck className={className} />;

    // 91) Orientación & Aventura
    case 'ori_balizas_brujula_mapas':
      return <Compass className={className} />;
    case 'ori_kit_supervivencia_rastreo':
      return <ShieldCheck className={className} />;

    // 92) Estadio & Ticketing
    case 'estd_molinetes_sectores_aforo':
      return <Users className={className} />;
    case 'estd_entradas_reventa_abonos':
      return <QrCode className={className} />;

    // 93) IA & Predicción
    case 'ia_riesgo_fatiga_tendencias':
      return <Cpu className={className} />;
    case 'ia_recomendaciones_microciclo':
      return <TrendingUp className={className} />;

    // 94) Lab Fuerza & CMJ
    case 'fiso_plataforma_cmj_asimetria':
      return <Activity className={className} />;
    case 'fiso_dinamometria_isocinetica_hq':
      return <Dumbbell className={className} />;

    // 95) Energía & Agua Pro
    case 'enr_paneles_solares_baterias':
      return <Sun className={className} />;
    case 'enr_cosecha_lluvia_riego_eficiente':
      return <Droplets className={className} />;

    // 96) Marcas & Derechos
    case 'mrc_inventario_activos_matchday':
      return <Layers className={className} />;
    case 'mrc_cumplimiento_entregables_contratos':
      return <Handshake className={className} />;

    // 97) Privacidad & Legal
    case 'prv_consentimientos_imagen_datos':
      return <FileCheck2 className={className} />;
    case 'prv_registro_accesos_sensibles':
      return <Lock className={className} />;

    // 98) CAR & Hipoxia
    case 'car_camaras_hipoxia_saturacion':
      return <Wind className={className} />;
    case 'car_aclimatacion_concentraciones':
      return <CalendarRange className={className} />;

    // 99) Copas & Voluntarios
    case 'grv_acreditaciones_zonas_copa':
      return <IdCard className={className} />;
    case 'grv_brigadas_idiomas_turnos':
      return <Flag className={className} />;

    // 100) Estrategia & Temporada
    case 'estg_simulador_presupuesto_plantel':
      return <Wallet className={className} />;
    case 'estg_escenarios_clasificacion_okrs':
      return <LineChart className={className} />;

    default:
      return <Box className={className} />;
  }
}

const ULTRA_ICON_COMPONENTS: Record<string, React.ComponentType<{ className?: string }>> = {
  Activity,
  Award,
  BarChart3,
  BellRing,
  Building2,
  Calendar,
  CalendarDays,
  Clock,
  Compass,
  CreditCard,
  Dumbbell,
  FileText,
  Flame,
  Globe,
  HardDrive,
  HeartPulse,
  Home,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Megaphone,
  MessageSquare,
  Music,
  Palette,
  QrCode,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sliders,
  Sparkles,
  Star,
  Stethoscope,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Video,
  Wallet,
  Workflow,
  Zap,
};

export const ULTRA_ICON_NAMES = Object.keys(ULTRA_ICON_COMPONENTS);

export function renderUltraIcon(iconName: string, className = 'w-4 h-4') {
  const IconComp = ULTRA_ICON_COMPONENTS[iconName];
  return IconComp ? <IconComp className={className} /> : <Box className={className} />;
}

export function getFunctionCategoryIcon(stageCode: string, className = 'w-3.5 h-3.5') {
  if (stageCode === 'GESTIÓN 360') return <Workflow className={className} />;
  switch (stageCode) {
    case 'AX-03':
      return <Users className={className} />;
    case 'AX-04':
      return <Dumbbell className={className} />;
    case 'AX-05':
      return <HeartPulse className={className} />;
    case 'AX-06':
      return <Apple className={className} />;
    case 'AX-07':
      return <Coffee className={className} />;
    case 'AX-08':
    case 'AX-09':
      return <Building2 className={className} />;
    case 'AX-10':
      return <Target className={className} />;
    case 'AX-11':
    case 'AX-12':
      return <GraduationCap className={className} />;
    case 'AX-13':
      return <Sparkles className={className} />;
    case 'AX-14':
      return <Droplets className={className} />;
    case 'AX-15':
      return <ShieldAlert className={className} />;
    case 'AX-17':
      return <BatteryCharging className={className} />;
    case 'AX-20':
      return <Tent className={className} />;
    default:
      return <Globe className={className} />;
  }
}

interface InstitutionCrestOrbProps {
  institution: Institution;
  size?: 'sm' | 'md' | 'lg';
  unreadAlerts?: number;
  active?: boolean;
}

export const InstitutionCrestOrb: React.FC<InstitutionCrestOrbProps> = ({
  institution,
  size = 'lg',
  unreadAlerts = 0,
  active = false,
}) => {
  const dims =
    size === 'lg'
      ? 'w-14 h-14'
      : size === 'md'
      ? 'w-11 h-11'
      : 'w-9 h-9';

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${dims}`}>
      {/* Refined Ambient Halo */}
      <div
        className={`absolute -inset-1 rounded-full blur-md transition-opacity duration-300 ${
          active ? 'opacity-70' : 'opacity-40 group-hover:opacity-65'
        }`}
        style={{
          background: `radial-gradient(circle, color-mix(in srgb, var(--sp-accent, #C83246) 38%, transparent) 0%, color-mix(in srgb, var(--inst-primary, ${institution.primaryColor}) 28%, transparent) 55%, transparent 75%)`,
        }}
      />

      {/* Animated Circular Contour Ring */}
      <svg
        viewBox="0 0 80 80"
        className={`absolute inset-0 w-full h-full ${active ? 'sp-core-spin-fast' : 'sp-core-spin-slow'}`}
        aria-hidden="true"
      >
        <circle
          cx="40"
          cy="40"
          r="37"
          fill="none"
          stroke="var(--sp-accent, #C83246)"
          strokeWidth="1.75"
          strokeDasharray="24 12 8 10"
          strokeLinecap="round"
        />
        <circle
          cx="40"
          cy="40"
          r="33"
          fill="none"
          stroke={`var(--inst-secondary, ${institution.secondaryColor})`}
          strokeOpacity="0.6"
          strokeWidth="1"
          strokeDasharray="6 6"
        />
      </svg>

      {/* Shield Crest Interior */}
      <div
        className="relative w-[78%] h-[78%] rounded-full flex items-center justify-center border border-white/15 shadow-inner overflow-hidden"
        style={{
          background: `radial-gradient(circle at 30% 25%, var(--inst-primary, ${institution.primaryColor}), var(--ultra-surface-bg, #0B0E14) 84%)`,
        }}
      >
        {institution.logoUrl ? (
          <img
            src={institution.logoUrl}
            alt={institution.name}
            referrerPolicy="no-referrer"
            className="relative z-10 w-full h-full object-cover"
          />
        ) : (
          <>
            <svg viewBox="0 0 64 68" className="absolute inset-0 w-full h-full opacity-30" aria-hidden="true">
              <path
                d="M32 6L54 14V34C54 47 44 56 32 62C20 56 10 47 10 34V14L32 6Z"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
              />
            </svg>
            <span className="relative z-10 font-display font-bold text-xs tracking-wider text-white drop-shadow">
              {institution.crestInitials}
            </span>
          </>
        )}
      </div>

      {/* Unread Alert Indicator */}
      {unreadAlerts > 0 && (
        <span
          title={`${unreadAlerts} notificaciones o alertas activas`}
          className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold flex items-center justify-center border-2 border-[#0B0E14] shadow-sm shadow-rose-500/40"
        >
          {unreadAlerts}
        </span>
      )}
    </div>
  );
};
