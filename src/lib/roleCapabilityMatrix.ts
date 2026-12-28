import { SYSTEM_MODULES } from '../data/catalog.ts';
import {
  ATHLONIX_ROLE_PROFILES,
  type Ax02ClinicalTier,
  type Ax02RoleProfile,
  getAx02RoleProfile,
  isAx02ClinicalAuthorized,
} from '../data/athlonixRoleCatalog.ts';
import type { SportProRole, SystemModule } from '../types/sportpro.ts';

export interface ActivityPermissionContext {
  baseRole: SportProRole;
  ax02RoleCode?: string | null;
  roleLabel?: string | null;
}

export interface EvaluableModuleFunction {
  id: string;
  hostModuleId: string;
  allowedRoles: SportProRole[];
  requiresClinicalRestriction?: boolean;
  requiresLeadershipApproval?: boolean;
  requiresMinorConsent?: boolean;
}

export interface ActivityCapabilityProfile {
  baseRole: SportProRole;
  ax02Profile: Ax02RoleProfile | null;
  displayRoleTitle: string;
  scopeLabel: string;
  clinicalAccessTier: Ax02ClinicalTier;
  canAccessClinicalModules: boolean;
  isDerivedClinicalReadOnly: boolean;
  canApproveOnboarding: boolean;
  canApproveMinors: boolean;
  isReadOnlyObserver: boolean;
  isAssignableCoach: boolean;
  allowedModuleIds: Set<string>;
  quickNodeIds: string[];
  capabilityTags: string[];
  restrictedSummary: string[];
}

const BASE_ESSENTIAL_MODULES = [
  'dashboard',
  'alertas',
  'favoritos',
  'centro_ayuda',
  'calendario',
  'emergencias',
  'chat',
  'noticias_internas',
  'contenidos',
  'tareas_comunicados_tablon',
  'personalizacion',
  'mem_preferencias_notificaciones_canal',
  'mem_modo_lectura_contraste_tamanos',
];

const COMMON_SELF_PORTAL_MODULES = [
  'pasaporte_socio',
  'turnos',
  'eventos',
  'mesa_ayuda',
  'objetos_perdidos',
  'encuestas',
  'documentos',
  'android_hub',
  'mi_google_drive',
  'multimedia',
  'sostenibilidad_club_verde',
  'gestion_universal',
  'qr_hub',
  'mem_mis_clases_canchas_checkin',
  'mem_solicitudes_certificados_cambio',
  'mem_buzon_ideas_voto_mejoras',
  'mem_mis_autorizados_retiro_emergencia',
  'mem_aviso_llegada_tarde_inasistencia',
  'mem_checklist_primer_dia_maquinas',
  'mem_preguntas_frecuentes_horarios',
  'prv_consentimientos_imagen_datos',
  'estd_entradas_reventa_abonos',
];

const SELF_WELLNESS_DAY_MODULES = [
  'mem_check_bienestar_sueno_energia',
  'mem_mi_apto_medico_vacunas_qr',
  'mem_tracker_agua_comidas_diario',
  'mem_reserva_viandas_menu_personal',
];

const MEMBER_COMMERCE_COMMUNITY_MODULES = [
  'tienda_oficial',
  'billetera_virtual',
  'fan_engagement',
  'mem_mis_cuotas_comprobantes_ars',
  'mem_pases_invitados_congelamiento',
  'mem_cupones_comercios_adheridos',
  'mem_canje_puntos_pases_premio',
  'mem_saldo_creditos_packs_clases',
  'mem_postulacion_beca_descuento',
  'soc_padrinos_becas_solidarias',
  'soc_ropero_solidario_barrio',
  'bolsa_equipamiento',
  'pat_vitalicios_subcomisiones_penas',
  'pat_museo_trofeos_archivo',
  'evt_alquiler_salones_quinchos',
  'marketing_hospitality_palcos',
  'dua_egresados_orientacion_empleo',
  'dua_pasantias_capacitacion_oficios',
];

const SELF_FITNESS_MODULES = [
  'portal_deportista',
  'rewards',
  'musica',
  'entrenamientos',
  'ejercicios',
  'experiencia_interactiva',
  'generador_rutinas',
  'marcas_personales',
  'progreso_360',
  'evaluaciones',
  'recuperacion_wellness',
  'objetivos_habitos',
  'instalaciones',
  'gimnasio',
  'smart_gym',
  'lockers_accesos',
  'protocolo_lluvia_canchas',
  'ficha_medica',
  'nutricion',
  'mem_diario_entrenamiento_cargas',
  'mem_calculadora_rm_ritmos_zonas',
  'mem_rutinas_sin_equipo_viaje',
  'mem_temporizador_tabata_emom_amrap',
  'mem_desafios_mensuales_insignias',
  'mem_grupos_entrenamiento_social',
  'mem_control_km_zapatillas_botines',
  'mem_historial_encordado_bici_equipo',
  'mem_companeros_partido_sparring',
];

const ATHLETE_SPORT_MODULES = [
  'tactica',
  'videolab',
  'pizarra_cargas_rpe',
  'banco_videos_analisis',
  'partidos',
  'competencias',
  'torneos_fixture',
  'campus_clinicas',
  'convocatorias_citaciones',
  'planillero_vivo_actas',
  'torneo_goleadores_tablas',
  'cronobiologia_sueno',
  'salud_femenina',
  'neuro_deporte',
  'antidopaje',
  'control_hidratacion_peso',
  'banco_pruebas_fisicas',
  'sala_prensa_partidos',
  'esports_rosters_scrims',
  'acuatico_escuela_carriles',
  'acuatico_torneos_aguas',
  'combate_grados_tatami',
  'combate_sparring_pesaje',
  'prof_rubricas_habilidades_tecnicas',
  'dt_seguimiento_individual_idp',
  'esp_arqueros_sesiones_reactivos',
  'esp_puestos_clinicas_tecnicas',
  'end_running_ritmos_series',
  'end_ciclismo_peloton_mecanica',
  'nau_flota_botes_guarderia',
  'prec_golf_tees_handicap',
  'prec_hipica_arco_lineas',
  'med_fotografia_archivo_derechos',
  'prev_podologia_plantillas_pisada',
  'prev_odontologia_cardio_screening',
  'mot_boxes_telemetria_vueltas',
  'esc_muros_rutas_boulder',
  'patin_pista_coreografias_ruedas',
  'gim_aparatos_progresiones',
  'gim_series_codigos_puntaje',
  'hal_tarimas_calculo_rm',
  'hal_competencias_jueces_prs',
  'esg_poules_asaltos_eliminacion',
  'vol_rotaciones_recepcion_set',
  'vol_arena_canchas_circuitos',
  'hoc_riego_cancha_corners',
  'bas_mapa_tiro_posesiones',
  'bas_torneos_3x3_playgrounds',
  'box_bolsas_sparring_libreta',
  'tme_mesas_ligas_handicap',
  'tme_paletas_plumas_clinicas',
  'coa_capitania_valores_plantel',
  'mem_mi_planilla_minutos_goles',
  'mem_mi_galeria_clips_diplomas',
  'streaming_vivo',
  'federacion_calendario_selecciones',
  'publico_polideportivos_programas',
  'raqueta_reservas_escaleras',
  'raqueta_encordado_proshop',
  'adaptado_equipamiento_accesibilidad',
  'reservas_transporte',
  'estadisticas',
  'generador_credenciales',
  'portal_familias',
  'autorizaciones_viajes',
  'hbf_exclusiones_rotaciones_futsal',
  'hbf_pizarra_ataque_posicional',
  'bsb_bullpen_conteo_lanzamientos',
  'bsb_lineup_bateo_jaulas',
  'atl_series_crono_postas',
  'atl_saltos_lanzamientos_tablilla',
  'srf_parte_oleaje_viento_tablas',
  'srf_baterias_heats_prioridad',
  'nv_pases_alquiler_fijaciones',
  'nv_parte_nieve_grupos_montana',
  'ajz_suizo_pareos_reloj',
  'ajz_problemas_aperturas_ranking',
  'urb_rondas_trucos_puntaje',
  'urb_rampas_cascos_protecciones',
  'frt_torneos_fronton_tanteador',
  'frt_canchas_fronton_pelotas',
  'hie_turnos_lineas_zamboni',
  'hie_pista_patines_afilado_curling',
  'crl_overs_wickets_cuartos',
  'crl_cascos_sticks_campos',
  'ori_balizas_brujula_mapas',
  'ori_kit_supervivencia_rastreo',
  'ia_riesgo_fatiga_tendencias',
  'fiso_plataforma_cmj_asimetria',
  'car_camaras_hipoxia_saturacion',
];

const STUDENT_MODULES = [
  'cursos',
  'academia_escuelas_formativas',
  'academia_boletines_progreso',
  'academia_niveles_educativos',
  'arte_talleres_ensayos',
  'arte_muestras_jurados',
  'coa_tutoria_escolar_becas',
  'est_horario_cursada_apuntes_aula',
  'est_certificados_alumno_constancias',
  'colonias_grupos_turnos',
  'comedor_menus_alergias',
  'portal_familias',
  'autorizaciones_viajes',
  'rug_giras_tercer_tiempo_camadas',
  'del_delegados_categoria_actas',
  'del_fondos_viaje_rifas_ars',
  'acuatico_escuela_carriles',
  'combate_grados_tatami',
  'gim_aparatos_progresiones',
  'campus_clinicas',
  'torneos_fixture',
  'reservas_transporte',
  'estadisticas',
  'generador_credenciales',
  'esports_rosters_scrims',
  'prof_rubricas_habilidades_tecnicas',
  'dt_seguimiento_individual_idp',
  'publico_polideportivos_programas',
  'adaptado_equipamiento_accesibilidad',
  'protocolo_lluvia_canchas',
];

const EXECUTIVE_FINANCE_GOVERNANCE_MODULES = [
  'administracion_institucional',
  'suite_institucional',
  'becas_beneficios',
  'asambleas_actas',
  'seguros_cumplimiento',
  'bufet_cantina',
  'gestion_administrativa',
  'finanzas',
  'arqueo_caja',
  'presupuesto_actividades',
  'compras_proveedores',
  'patrocinios_sponsors',
  'tienda_oficial',
  'billetera_virtual',
  'viaticos_rendiciones',
  'cuotas_planes_cobros',
  'caja_chica_buffet_turnos',
  'lic_compulsa_presupuestos_ars',
  'lic_bienes_uso_amortizacion',
  'publico_subsidios_transparencia',
  'federacion_afiliaciones_clubes',
  'evt_alquiler_salones_quinchos',
  'evt_concesiones_sponsors_stands',
  'estd_molinetes_sectores_aforo',
  'enr_paneles_solares_baterias',
  'mrc_inventario_activos_matchday',
  'mrc_cumplimiento_entregables_contratos',
  'grv_acreditaciones_zonas_copa',
  'estg_simulador_presupuesto_plantel',
  'estg_escenarios_clasificacion_okrs',
  'flujo_caja_proyectado',
  'cobranzas_mora_recupero',
  'centros_costo_rentabilidad',
  'inversiones_plazos_fijos',
  'deuda_prestamos_financiamiento',
  'cierres_mensuales_contables',
  'contabilidad_plan_cuentas',
  'contabilidad_asientos_diario',
  'contabilidad_balances_resultados',
  'bancos_conciliacion_extractos',
  'bancos_cheques_valores',
  'bancos_pasarelas_cobro',
  'fiscal_facturacion_electronica',
  'fiscal_libro_iva_retenciones',
  'fiscal_calendario_ddjj',
  'costos_disciplina_margen',
  'costos_punto_equilibrio',
  'costos_kpis_ebitda',
  'nomina_liquidacion_sueldos',
  'nomina_honorarios_staff',
  'nomina_anticipos_cargas',
  'auditoria_comprobantes_control',
  'auditoria_comision_revisora',
  'obras_fondos_subsidios',
  'rel_convenios_empresas_salud',
  'rel_camaras_municipios_ongs',
  'rel_hermanamientos_interclubes',
  'crm_retencion_riesgo_baja',
  'gov_matriz_riesgos_institucional',
  'gov_plan_continuidad_crisis',
  'gov_politicas_etica_denuncias',
  'arq_masterplan_etapas_obra',
  'arq_planos_permisos_habilitacion',
  'arq_proveedores_obra_certificados',
  'iot_integraciones_api_webhooks',
];

const EXECUTIVE_PEOPLE_SYSTEM_MODULES = [
  'inscripcion_integral',
  'aprobacion_usuarios',
  'personas',
  'categorias',
  'portal_familias',
  'recursos_humanos',
  'scouting',
  'contratos_fichajes',
  'habilitaciones_pases',
  'voluntarios_staff',
  'autorizaciones_viajes',
  'configuracion',
  'gobernanza_historial_config',
  'campos_personalizados',
  'auditoria',
  'papelera',
  'automatizaciones',
  'almacenamiento',
  'legales_cumplimiento_etica',
  'cal_auditorias_internas_no_conf',
  'cal_encuestas_nps_tableros',
  'email_oficial',
  'prensa_medios',
  'sala_prensa_partidos',
  'generador_credenciales',
  'reportes',
  'analitica_avanzada',
  'comparativa',
  'estadisticas',
  'inteligencia_estrategica',
  'radar_retencion',
  'prv_registro_accesos_sensibles',
  'grv_brigadas_idiomas_turnos',
  'ia_recomendaciones_microciclo',
];

const OPERATIONS_FACILITIES_MODULES = [
  'pulso_vivo',
  'comando_vivo',
  'asistencia',
  'plantillas_recurrencia',
  'checklists_operativos',
  'protocolo_lluvia_canchas',
  'reservas_transporte',
  'instalaciones',
  'gimnasio',
  'smart_gym',
  'lockers_accesos',
  'inventario',
  'equipaciones_kit',
  'check_in_facial_rfid',
  'mantenimiento_preventivo',
  'control_vestuarios_botiquin',
  'logistica_flota_traslados',
  'logistica_hospedajes_utileria',
  'infra_obras_proyectos',
  'infra_energia_climatizacion',
  'infra_control_accesos_cctv',
  'agr_cesped_corte_fertilizacion',
  'agr_riego_maquinaria_aspersores',
  'tex_pedidos_camisetas_numeros',
  'tex_lavadero_stock_utileria',
  'acuatico_seguridad_agua',
  'cer_actos_aniversarios_banderas',
  'cer_recepcion_delegaciones_vip',
  'estd_molinetes_sectores_aforo',
  'enr_cosecha_lluvia_riego_eficiente',
  'grv_acreditaciones_zonas_copa',
];

const COACH_CORE_MODULES = [
  'pulso_vivo',
  'comando_vivo',
  'asistencia',
  'plantillas_recurrencia',
  'checklists_operativos',
  'protocolo_lluvia_canchas',
  'personas',
  'categorias',
  'habilitaciones_pases',
  'scouting',
  'planificaciones',
  'entrenamientos',
  'ejercicios',
  'cuaderno_dt',
  'centro_dt',
  'tactica',
  'videolab',
  'experiencia_interactiva',
  'gemelo_digital_simulador',
  'generador_rutinas',
  'marcas_personales',
  'pizarra_cargas_rpe',
  'banco_videos_analisis',
  'dt_pizarra_convocatoria_titulares',
  'dt_charlas_vestuario_objetivos',
  'dt_reuniones_staff_microciclos',
  'dt_estrategia_cambios_rivales',
  'dt_banco_drills_tareas',
  'dt_seguimiento_individual_idp',
  'prof_diario_clases_grupos',
  'prof_rubricas_habilidades_tecnicas',
  'prof_disponibilidad_suplencias_horas',
  'prof_guardia_material_campo',
  'partidos',
  'scouting_rivales',
  'abp_balon_parado',
  'competencias',
  'torneos_fixture',
  'campus_clinicas',
  'arbitraje_oficiales',
  'tribunal_disciplina',
  'giras_logistica',
  'convocatorias_citaciones',
  'planillero_vivo_actas',
  'torneo_goleadores_tablas',
  'progreso_360',
  'evaluaciones',
  'laboratorio_progresion',
  'recuperacion_wellness',
  'objetivos_habitos',
  'banco_pruebas_fisicas',
  'estadisticas',
  'analitica_avanzada',
  'comparativa',
  'reportes',
  'radar_retencion',
  'generador_credenciales',
  'musica',
  'ia_riesgo_fatiga_tendencias',
  'ia_recomendaciones_microciclo',
  'fiso_plataforma_cmj_asimetria',
  'fiso_dinamometria_isocinetica_hq',
  'car_camaras_hipoxia_saturacion',
  'car_aclimatacion_concentraciones',
];

const SPORT_DISCIPLINE_MODULES = [
  'esports_rosters_scrims',
  'innovacion_sensores_iot',
  'acuatico_escuela_carriles',
  'acuatico_torneos_aguas',
  'combate_grados_tatami',
  'combate_sparring_pesaje',
  'boutique_clases_camas',
  'boutique_programas_especiales',
  'raqueta_reservas_escaleras',
  'raqueta_encordado_proshop',
  'adaptado_clasificacion_apoyos',
  'adaptado_equipamiento_accesibilidad',
  'esp_arqueros_sesiones_reactivos',
  'esp_puestos_clinicas_tecnicas',
  'end_running_ritmos_series',
  'end_ciclismo_peloton_mecanica',
  'nau_flota_botes_guarderia',
  'nau_mareas_viento_regatas',
  'prec_golf_tees_handicap',
  'prec_hipica_arco_lineas',
  'mot_boxes_telemetria_vueltas',
  'esc_muros_rutas_boulder',
  'patin_pista_coreografias_ruedas',
  'patin_torneos_vestuario_jueces',
  'gim_aparatos_progresiones',
  'gim_series_codigos_puntaje',
  'hal_tarimas_calculo_rm',
  'hal_competencias_jueces_prs',
  'esg_pedanas_armas_armeria',
  'esg_poules_asaltos_eliminacion',
  'vol_rotaciones_recepcion_set',
  'vol_arena_canchas_circuitos',
  'rug_scrum_tackle_concussion',
  'hoc_riego_cancha_corners',
  'hoc_arqueros_bolso_divisiones',
  'bas_mapa_tiro_posesiones',
  'bas_torneos_3x3_playgrounds',
  'box_bolsas_sparring_libreta',
  'box_veladas_ring_vendajes',
  'tme_mesas_ligas_handicap',
  'tme_paletas_plumas_clinicas',
  'coa_capitania_valores_plantel',
  'hbf_exclusiones_rotaciones_futsal',
  'hbf_pizarra_ataque_posicional',
  'bsb_bullpen_conteo_lanzamientos',
  'bsb_lineup_bateo_jaulas',
  'atl_series_crono_postas',
  'atl_saltos_lanzamientos_tablilla',
  'srf_parte_oleaje_viento_tablas',
  'srf_baterias_heats_prioridad',
  'nv_pases_alquiler_fijaciones',
  'nv_parte_nieve_grupos_montana',
  'ajz_suizo_pareos_reloj',
  'ajz_problemas_aperturas_ranking',
  'urb_rondas_trucos_puntaje',
  'urb_rampas_cascos_protecciones',
  'frt_torneos_fronton_tanteador',
  'frt_canchas_fronton_pelotas',
  'hie_turnos_lineas_zamboni',
  'hie_pista_patines_afilado_curling',
  'crl_overs_wickets_cuartos',
  'crl_cascos_sticks_campos',
  'ori_balizas_brujula_mapas',
  'ori_kit_supervivencia_rastreo',
];

const STRICT_CLINICAL_MODULES = new Set([
  'ficha_medica',
  'kinesiologia_rtp',
  'psicologia_deportiva',
  'fisiologia_vo2_lactato',
  'antropometria_isak',
  'salud_femenina',
  'antidopaje',
]);

const NON_COACH_AX02_CODES = new Set([
  'AX-02-029', // Analista de rendimiento (no conduce plantel ni toma alumnos)
  'AX-02-030', // Responsable de scouting
  'AX-02-053', // Técnico en alimentación
  'AX-02-054', // Responsable de comedor deportivo
  'AX-02-055', // Chef de cocina saludable
  'AX-02-056', // Asesor de hidratación
  'AX-02-058', // Especialista en sueño
  'AX-02-059', // Coach de bienestar
  'AX-02-060', // Coordinador de hábitos saludables
  'AX-02-067', // Preceptor o inspector
  'AX-02-069', // Diseñador instruccional
  'AX-02-070', // Evaluador de competencias
  'AX-02-087', // Operador audiovisual
]);

const CLINICAL_HEALTH_MODULES = [
  'pulso_vivo',
  'asistencia',
  'checklists_operativos',
  'personas',
  'habilitaciones_pases',
  'ficha_medica',
  'kinesiologia_rtp',
  'progreso_360',
  'evaluaciones',
  'laboratorio_progresion',
  'recuperacion_wellness',
  'biomecanica',
  'termoregulacion_hidratacion',
  'control_hidratacion_peso',
  'prev_podologia_plantillas_pisada',
  'prev_odontologia_cardio_screening',
  'rug_scrum_tackle_concussion',
  'salud_femenina',
  'adaptado_clasificacion_apoyos',
  'adaptado_equipamiento_accesibilidad',
  'control_vestuarios_botiquin',
  'acuatico_seguridad_agua',
  'mot_seguridad_cascos_licencias',
  'box_bolsas_sparring_libreta',
  'reportes',
  'estadisticas',
  'analitica_avanzada',
  'comparativa',
  'radar_retencion',
  'fiso_plataforma_cmj_asimetria',
  'fiso_dinamometria_isocinetica_hq',
  'car_camaras_hipoxia_saturacion',
  'prv_registro_accesos_sensibles',
];

function makeSet(...groups: Array<string[] | Set<string>>): Set<string> {
  const out = new Set<string>();
  for (const g of groups) {
    for (const id of g) out.add(id);
  }
  return out;
}

function getAllNonSuperadminModuleIds(): string[] {
  return SYSTEM_MODULES.filter((m) => m.areaId !== 'area_superadmin').map((m) => m.id);
}

const NON_SUPERADMIN_MODULES = getAllNonSuperadminModuleIds();

function resolveAx02AllowedModules(prof: Ax02RoleProfile): {
  modules: Set<string>;
  quickNodes: string[];
  capabilityTags: string[];
  restrictedSummary: string[];
} {
  const code = prof.code;
  const selfCore = makeSet(BASE_ESSENTIAL_MODULES, COMMON_SELF_PORTAL_MODULES);

  // 2.1 Dirección y propiedad (001–010)
  if (['AX-02-001', 'AX-02-002', 'AX-02-003', 'AX-02-007'].includes(code)) {
    const modules = new Set(NON_SUPERADMIN_MODULES);
    // Strict clinical confidentiality: directors/owners do not inspect confidential therapy notes
    modules.delete('psicologia_deportiva');
    const isGym = code === 'AX-02-002';
    return {
      modules,
      quickNodes: isGym
        ? ['dashboard', 'administracion_institucional', 'gimnasio', 'check_in_facial_rfid', 'arqueo_caja', 'cuotas_planes_cobros', 'personas', 'aprobacion_usuarios', 'reportes', 'finanzas']
        : ['dashboard', 'administracion_institucional', 'personas', 'aprobacion_usuarios', 'suite_institucional', 'finanzas', 'cuotas_planes_cobros', 'recursos_humanos', 'reportes', 'auditoria'],
      capabilityTags: ['Dirección total', 'Aprobación de ingresos', 'Tesorería ARS$', 'Gobernanza y RRHH'],
      restrictedSummary: ['Notas clínicas confidenciales reservadas al Staff de Salud matriculado'],
    };
  }

  if (code === 'AX-02-004') {
    // Director deportivo
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      COACH_CORE_MODULES,
      SPORT_DISCIPLINE_MODULES,
      [
        'inscripcion_integral',
        'aprobacion_usuarios',
        'portal_familias',
        'autorizaciones_viajes',
        'telemetria_gps',
        'cantera_biobanding',
        'biomecanica',
        'neuro_deporte',
        'perfil_fuerza_velocidad',
        'instalaciones',
        'gimnasio',
        'smart_gym',
        'equipaciones_kit',
        'inteligencia_estrategica',
        'sala_prensa_partidos',
        'prensa_medios',
        'email_oficial',
        'federacion_calendario_selecciones',
        'academia_escuelas_formativas',
        'academia_boletines_progreso',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'personas', 'planificaciones', 'entrenamientos', 'tactica', 'videolab', 'scouting', 'partidos', 'telemetria_gps', 'aprobacion_usuarios'],
      capabilityTags: ['Dirección deportiva global', 'Metodología y planteles', 'Scouting y análisis', 'Aprobación deportiva'],
      restrictedSummary: ['Sin acceso a tesorería contable completa ni historias clínicas confidenciales'],
    };
  }

  if (code === 'AX-02-005') {
    // Director académico
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'pulso_vivo',
        'asistencia',
        'plantillas_recurrencia',
        'checklists_operativos',
        'inscripcion_integral',
        'aprobacion_usuarios',
        'personas',
        'categorias',
        'portal_familias',
        'autorizaciones_viajes',
        'habilitaciones_pases',
        'planificaciones',
        'evaluaciones',
        'cursos',
        'email_oficial',
        'academia_escuelas_formativas',
        'academia_boletines_progreso',
        'academia_niveles_educativos',
        'academia_certificaciones_docentes',
        'prof_diario_clases_grupos',
        'prof_rubricas_habilidades_tecnicas',
        'prof_disponibilidad_suplencias_horas',
        'coa_tutoria_escolar_becas',
        'est_horario_cursada_apuntes_aula',
        'est_certificados_alumno_constancias',
        'arte_talleres_ensayos',
        'arte_muestras_jurados',
        'comedor_menus_alergias',
        'becas_beneficios',
        'reportes',
        'estadisticas',
        'analitica_avanzada',
        'radar_retencion',
        'generador_credenciales',
        'legales_cumplimiento_etica',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'academia_niveles_educativos', 'academia_boletines_progreso', 'cursos', 'personas', 'aprobacion_usuarios', 'portal_familias', 'asistencia', 'prof_rubricas_habilidades_tecnicas', 'reportes'],
      capabilityTags: ['Gobierno curricular y DUA', 'Actas y certificados', 'Aprobación académica y menores', 'Gestión docente'],
      restrictedSummary: ['Sin pizarras tácticas deportivas ni caja POS comercial', 'Sin historia clínica confidencial'],
    };
  }

  if (code === 'AX-02-006' || code === 'AX-02-009') {
    // Director de sede / Gerente de sucursal
    const modules = new Set(NON_SUPERADMIN_MODULES);
    modules.delete('psicologia_deportiva');
    modules.delete('asambleas_actas');
    modules.delete('federacion_afiliaciones_clubes');
    return {
      modules,
      quickNodes:
        code === 'AX-02-009'
          ? ['dashboard', 'gimnasio', 'check_in_facial_rfid', 'arqueo_caja', 'cuotas_planes_cobros', 'personas', 'aprobacion_usuarios', 'asistencia', 'turnos', 'reportes']
          : ['dashboard', 'personas', 'aprobacion_usuarios', 'asistencia', 'instalaciones', 'finanzas', 'cuotas_planes_cobros', 'mantenimiento_preventivo', 'turnos', 'reportes'],
      capabilityTags: ['Gestión de sede asignada', 'Aprobaciones y comprobantes', 'Caja y cobranzas de sucursal', 'Turnos y operación'],
      restrictedSummary: ['Alcance acotado a sede/sucursal', 'Sin acceso a historia clínica confidencial ni actas societarias centrales'],
    };
  }

  if (code === 'AX-02-008') {
    // Gerente de operaciones
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      OPERATIONS_FACILITIES_MODULES,
      [
        'inscripcion_integral',
        'aprobacion_usuarios',
        'personas',
        'categorias',
        'portal_familias',
        'autorizaciones_viajes',
        'voluntarios_staff',
        'giras_logistica',
        'eventos',
        'evt_alquiler_salones_quinchos',
        'evt_concesiones_sponsors_stands',
        'comedor_menus_alergias',
        'comedor_cocina_viandas',
        'seguros_cumplimiento',
        'compras_proveedores',
        'presupuesto_actividades',
        'viaticos_rendiciones',
        'cal_auditorias_internas_no_conf',
        'cal_encuestas_nps_tableros',
        'reportes',
        'analitica_avanzada',
        'radar_retencion',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'instalaciones', 'mantenimiento_preventivo', 'checklists_operativos', 'turnos', 'asistencia', 'inventario', 'logistica_flota_traslados', 'aprobacion_usuarios', 'reportes'],
      capabilityTags: ['Logística y sedes', 'Mantenimiento e inventario', 'Turnos y checklists', 'Proveedores y flotas'],
      restrictedSummary: ['Sin historias clínicas ni prescripción deportiva técnica'],
    };
  }

  if (code === 'AX-02-010') {
    // Responsable de franquicia
    const modules = makeSet(
      selfCore,
      EXECUTIVE_FINANCE_GOVERNANCE_MODULES,
      [
        'instalaciones',
        'gimnasio',
        'smart_gym',
        'personas',
        'aprobacion_usuarios',
        'cal_auditorias_internas_no_conf',
        'cal_encuestas_nps_tableros',
        'auditoria',
        'gobernanza_historial_config',
        'reportes',
        'analitica_avanzada',
        'comparativa',
        'estadisticas',
        'inteligencia_estrategica',
        'radar_retencion',
        'marketing_campanas_captacion',
        'marketing_hospitality_palcos',
        'legales_cumplimiento_etica',
        'configuracion',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'instalaciones', 'gimnasio', 'cal_auditorias_internas_no_conf', 'reportes', 'analitica_avanzada', 'comparativa', 'auditoria', 'marketing_campanas_captacion', 'personalizacion'],
      capabilityTags: ['Estándares de red', 'Auditoría entre sucursales', 'Analítica comparativa', 'Marca e identidad'],
      restrictedSummary: ['Sin intervención clínica directa ni operación de vestuario'],
    };
  }

  // 2.2 Administración y atención (011–020)
  if (code === 'AX-02-011' || code === 'AX-02-012') {
    const modules = new Set(NON_SUPERADMIN_MODULES);
    modules.delete('psicologia_deportiva');
    if (code === 'AX-02-012') {
      modules.delete('asambleas_actas');
    }
    return {
      modules,
      quickNodes: ['dashboard', 'administracion_institucional', 'personas', 'inscripcion_integral', 'aprobacion_usuarios', 'cuotas_planes_cobros', 'finanzas', 'asistencia', 'turnos', 'reportes'],
      capabilityTags: ['Administración integral', 'Padrón y legajos', 'Cuotas y comprobantes', 'Aprobación de solicitudes'],
      restrictedSummary: ['Sin notas psicológicas ni diagnósticos médicos confidenciales'],
    };
  }

  if (code === 'AX-02-013') {
    // Coordinador administrativo
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      EXECUTIVE_FINANCE_GOVERNANCE_MODULES,
      [
        'inscripcion_integral',
        'aprobacion_usuarios',
        'personas',
        'categorias',
        'portal_familias',
        'autorizaciones_viajes',
        'habilitaciones_pases',
        'asistencia',
        'recursos_humanos',
        'contratos_fichajes',
        'seguros_cumplimiento',
        'legales_cumplimiento_etica',
        'email_oficial',
        'reportes',
        'radar_retencion',
        'auditoria',
        'generador_credenciales',
        'academia_escuelas_formativas',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'administracion_institucional', 'inscripcion_integral', 'aprobacion_usuarios', 'personas', 'cuotas_planes_cobros', 'finanzas', 'becas_beneficios', 'documentos', 'reportes'],
      capabilityTags: ['Legajos y habilitaciones', 'Facturación y morosidad', 'Becas y vencimientos', 'Aprobación de altas'],
      restrictedSummary: ['Sin acceso clínico ni conducción táctica de entrenamientos'],
    };
  }

  if (code === 'AX-02-014') {
    // Recepcionista de gimnasio (acotado)
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'asistencia',
        'check_in_facial_rfid',
        'gimnasio',
        'smart_gym',
        'instalaciones',
        'lockers_accesos',
        'inscripcion_integral',
        'personas',
        'cuotas_planes_cobros',
        'billetera_virtual',
        'bufet_cantina',
        'tienda_oficial',
        'checklists_operativos',
        'protocolo_lluvia_canchas',
        'boutique_clases_camas',
        'raqueta_reservas_escaleras',
        'objetos_perdidos',
        'generador_credenciales',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'check_in_facial_rfid', 'asistencia', 'gimnasio', 'turnos', 'boutique_clases_camas', 'cuotas_planes_cobros', 'personas', 'lockers_accesos', 'emergencias'],
      capabilityTags: ['Ingreso SmartQR y molinetes', 'Turnos y clases', 'Consulta de socios y cobros', 'Atención en mostrador'],
      restrictedSummary: ['Sin aprobación definitiva de pagos/usuarios', 'Sin RRHH, contratos, auditoría ni datos clínicos'],
    };
  }

  if (code === 'AX-02-015') {
    // Asesor de inscripciones
    const modules = makeSet(
      selfCore,
      [
        'inscripcion_integral',
        'marketing_campanas_captacion',
        'marketing_hospitality_palcos',
        'personas',
        'gimnasio',
        'boutique_clases_camas',
        'boutique_programas_especiales',
        'academia_escuelas_formativas',
        'cuotas_planes_cobros',
        'becas_beneficios',
        'fan_engagement',
        'radar_retencion',
        'cal_encuestas_nps_tableros',
        'instalaciones',
        'email_oficial',
        'generador_credenciales',
        'mem_checklist_primer_dia_maquinas',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'inscripcion_integral', 'marketing_campanas_captacion', 'gimnasio', 'cuotas_planes_cobros', 'personas', 'calendario', 'turnos', 'radar_retencion', 'chat'],
      capabilityTags: ['Preinscripciones y leads', 'Presupuesto de planes ARS$', 'Clases de prueba y recorridos', 'Seguimiento comercial'],
      restrictedSummary: ['Sin aprobación de solicitudes pagas ni manejo de caja/RRHH', 'Sin datos clínicos'],
    };
  }

  if (code === 'AX-02-016') {
    // Responsable de admisión
    const modules = makeSet(
      selfCore,
      [
        'aprobacion_usuarios',
        'inscripcion_integral',
        'personas',
        'categorias',
        'habilitaciones_pases',
        'portal_familias',
        'autorizaciones_viajes',
        'legales_cumplimiento_etica',
        'seguros_cumplimiento',
        'becas_beneficios',
        'cuotas_planes_cobros',
        'academia_escuelas_formativas',
        'publico_subsidios_transparencia',
        'asistencia',
        'generador_credenciales',
        'email_oficial',
        'reportes',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'aprobacion_usuarios', 'inscripcion_integral', 'personas', 'habilitaciones_pases', 'portal_familias', 'autorizaciones_viajes', 'legales_cumplimiento_etica', 'cuotas_planes_cobros', 'documentos'],
      capabilityTags: ['Aprobación de altas y recibos', 'Verificación de DNI y aptos', 'Validación de tutores de menores', 'Emisión de credenciales'],
      restrictedSummary: ['Sin modificación de historia clínica ni arqueo financiero general'],
    };
  }

  if (code === 'AX-02-017') {
    // Responsable de atención a familias
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'portal_familias',
        'autorizaciones_viajes',
        'personas',
        'aprobacion_usuarios',
        'inscripcion_integral',
        'academia_boletines_progreso',
        'coa_tutoria_escolar_becas',
        'del_delegados_categoria_actas',
        'del_fondos_viaje_rifas_ars',
        'colonias_grupos_turnos',
        'comedor_menus_alergias',
        'reservas_transporte',
        'becas_beneficios',
        'cuotas_planes_cobros',
        'protocolo_lluvia_canchas',
        'med_fotografia_archivo_derechos',
        'email_oficial',
        'cal_encuestas_nps_tableros',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'portal_familias', 'autorizaciones_viajes', 'personas', 'aprobacion_usuarios', 'comedor_menus_alergias', 'academia_boletines_progreso', 'del_delegados_categoria_actas', 'reservas_transporte', 'chat'],
      capabilityTags: ['Atención integral a familias', 'Retiros autorizados y viajes', 'Menores y consentimientos', 'Consultas de becas y comedor'],
      restrictedSummary: ['Sin notas clínicas médicas privadas ni operación de caja/compras'],
    };
  }

  if (code === 'AX-02-018') {
    // Gestor de membresías
    const modules = makeSet(
      selfCore,
      MEMBER_COMMERCE_COMMUNITY_MODULES,
      [
        'gimnasio',
        'boutique_programas_especiales',
        'boutique_clases_camas',
        'cuotas_planes_cobros',
        'becas_beneficios',
        'finanzas',
        'marketing_campanas_captacion',
        'radar_retencion',
        'personas',
        'aprobacion_usuarios',
        'inscripcion_integral',
        'check_in_facial_rfid',
        'asistencia',
        'reportes',
        'analitica_avanzada',
        'email_oficial',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'cuotas_planes_cobros', 'gimnasio', 'aprobacion_usuarios', 'personas', 'radar_retencion', 'becas_beneficios', 'billetera_virtual', 'marketing_campanas_captacion', 'reportes'],
      capabilityTags: ['Planes y aranceles ARS$', 'Renovaciones y becas', 'Retención de socios', 'Aprobación de membresías'],
      restrictedSummary: ['Sin RRHH, contratos laborales ni datos clínicos'],
    };
  }

  if (code === 'AX-02-019') {
    // Responsable de experiencia del socio
    const modules = makeSet(
      selfCore,
      MEMBER_COMMERCE_COMMUNITY_MODULES,
      [
        'radar_retencion',
        'cal_encuestas_nps_tableros',
        'marketing_campanas_captacion',
        'prensa_medios',
        'sala_prensa_partidos',
        'email_oficial',
        'rewards',
        'asistencia',
        'personas',
        'gimnasio',
        'reportes',
        'estadisticas',
        'mem_desafios_mensuales_insignias',
        'mem_grupos_entrenamiento_social',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'radar_retencion', 'cal_encuestas_nps_tableros', 'fan_engagement', 'encuestas', 'noticias_internas', 'contenidos', 'rewards', 'eventos', 'reportes'],
      capabilityTags: ['Encuestas NPS y onboarding', 'Comunidad y desafíos', 'Prevención de bajas', 'Comunicación y beneficios'],
      restrictedSummary: ['Sin aprobación de pagos/alta ni acceso a datos médicos o tesorería'],
    };
  }

  if (code === 'AX-02-020') {
    // Operador de caja y mostrador (acotado POS)
    const modules = makeSet(
      selfCore,
      [
        'arqueo_caja',
        'bufet_cantina',
        'caja_chica_buffet_turnos',
        'cuotas_planes_cobros',
        'billetera_virtual',
        'tienda_oficial',
        'check_in_facial_rfid',
        'asistencia',
        'gimnasio',
        'raqueta_encordado_proshop',
        'evt_alquiler_salones_quinchos',
        'personas',
        'generador_credenciales',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'arqueo_caja', 'bufet_cantina', 'caja_chica_buffet_turnos', 'cuotas_planes_cobros', 'billetera_virtual', 'tienda_oficial', 'check_in_facial_rfid', 'asistencia', 'turnos'],
      capabilityTags: ['Cobros POS y recibos ARS$', 'Arqueo y cierre de turno', 'Cantina y tienda oficial', 'Validación rápida en mostrador'],
      restrictedSummary: ['Sin aprobación de usuarios pendientes ni acceso a RRHH, contratos o datos clínicos'],
    };
  }

  // 2.3 Conducción deportiva (021–030)
  if (['AX-02-021', 'AX-02-022', 'AX-02-023', 'AX-02-024'].includes(code)) {
    const isCoordDeportes = code === 'AX-02-021';
    const isJefeFormativas = code === 'AX-02-023';
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      COACH_CORE_MODULES,
      SPORT_DISCIPLINE_MODULES,
      [
        'instalaciones',
        'gimnasio',
        'equipaciones_kit',
        'telemetria_gps',
        'cantera_biobanding',
        'biomecanica',
        'neuro_deporte',
        'perfil_fuerza_velocidad',
        'termoregulacion_hidratacion',
        'control_hidratacion_peso',
        'cronobiologia_sueno',
        'salud_femenina',
        'antidopaje',
        'portal_familias',
        'autorizaciones_viajes',
        'academia_escuelas_formativas',
        'academia_boletines_progreso',
        'coa_tutoria_escolar_becas',
        'sala_prensa_partidos',
        'viaticos_rendiciones',
        'reservas_transporte',
        ...(isCoordDeportes || isJefeFormativas ? ['aprobacion_usuarios', 'inscripcion_integral'] : []),
        ...(isJefeFormativas ? ['legales_cumplimiento_etica', 'del_delegados_categoria_actas', 'colonias_grupos_turnos'] : []),
      ]
    );
    return {
      modules,
      quickNodes: isJefeFormativas
        ? ['dashboard', 'categorias', 'personas', 'portal_familias', 'cantera_biobanding', 'planificaciones', 'entrenamientos', 'scouting', 'aprobacion_usuarios', 'asistencia']
        : ['dashboard', 'personas', 'planificaciones', 'entrenamientos', 'tactica', 'videolab', 'partidos', 'convocatorias_citaciones', 'evaluaciones', 'asistencia'],
      capabilityTags: [
        isCoordDeportes ? 'Coordinación multi-deporte' : isJefeFormativas ? 'Formativas y salvaguarda' : 'Conducción de plantel',
        'Pizarra táctica y VideoLab',
        'Convocatorias y torneos',
        ...(isCoordDeportes || isJefeFormativas ? ['Aprobación técnica de altas'] : ['Evaluaciones y cargas']),
      ],
      restrictedSummary: ['Sin notas clínicas médicas/psicológicas confidenciales ni tesorería institucional'],
    };
  }

  if (code === 'AX-02-025') {
    // Entrenador asistente
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      SPORT_DISCIPLINE_MODULES,
      [
        'asistencia',
        'personas',
        'categorias',
        'entrenamientos',
        'ejercicios',
        'tactica',
        'videolab',
        'generador_rutinas',
        'dt_reuniones_staff_microciclos',
        'dt_banco_drills_tareas',
        'prof_diario_clases_grupos',
        'prof_guardia_material_campo',
        'partidos',
        'convocatorias_citaciones',
        'planillero_vivo_actas',
        'evaluaciones',
        'banco_pruebas_fisicas',
        'protocolo_lluvia_canchas',
        'musica',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'entrenamientos', 'ejercicios', 'asistencia', 'dt_banco_drills_tareas', 'tactica', 'partidos', 'convocatorias_citaciones', 'prof_guardia_material_campo', 'calendario'],
      capabilityTags: ['Asistencia de campo', 'Estaciones y ejercicios', 'Soporte en partidos y actas', 'Control de asistencia'],
      restrictedSummary: ['Sin aprobación de solicitudes, contratos, tesorería ni historias clínicas'],
    };
  }

  if (code === 'AX-02-026') {
    // Entrenador de arqueros
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'esp_arqueros_sesiones_reactivos',
        'esp_puestos_clinicas_tecnicas',
        'hoc_arqueros_bolso_divisiones',
        'entrenamientos',
        'ejercicios',
        'planificaciones',
        'videolab',
        'banco_videos_analisis',
        'tactica',
        'abp_balon_parado',
        'evaluaciones',
        'banco_pruebas_fisicas',
        'dt_seguimiento_individual_idp',
        'dt_reuniones_staff_microciclos',
        'dt_banco_drills_tareas',
        'asistencia',
        'personas',
        'partidos',
        'convocatorias_citaciones',
        'prof_rubricas_habilidades_tecnicas',
        'prof_guardia_material_campo',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'esp_arqueros_sesiones_reactivos', 'entrenamientos', 'ejercicios', 'videolab', 'banco_videos_analisis', 'evaluaciones', 'dt_seguimiento_individual_idp', 'asistencia', 'partidos'],
      capabilityTags: ['Escuela específica de arqueros', 'Videoanálisis técnico', 'Evaluación por puesto', 'Asistencia y microciclos'],
      restrictedSummary: ['Sin finanzas, aprobaciones de altas ni historias clínicas confidenciales'],
    };
  }

  if (code === 'AX-02-027' || code === 'AX-02-028') {
    // Coordinador PF / Preparador físico de plantel
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'pulso_vivo',
        'asistencia',
        'plantillas_recurrencia',
        'personas',
        'categorias',
        'planificaciones',
        'entrenamientos',
        'ejercicios',
        'experiencia_interactiva',
        'gemelo_digital_simulador',
        'generador_rutinas',
        'marcas_personales',
        'pizarra_cargas_rpe',
        'dt_reuniones_staff_microciclos',
        'prof_guardia_material_campo',
        'progreso_360',
        'evaluaciones',
        'laboratorio_progresion',
        'telemetria_gps',
        'recuperacion_wellness',
        'cronobiologia_sueno',
        'cantera_biobanding',
        'biomecanica',
        'neuro_deporte',
        'termoregulacion_hidratacion',
        'perfil_fuerza_velocidad',
        'objetivos_habitos',
        'banco_pruebas_fisicas',
        'control_hidratacion_peso',
        'gimnasio',
        'smart_gym',
        'innovacion_sensores_iot',
        'hal_tarimas_calculo_rm',
        'hal_competencias_jueces_prs',
        'end_running_ritmos_series',
        'end_ciclismo_peloton_mecanica',
        'estadisticas',
        'analitica_avanzada',
        'comparativa',
        'reportes',
        'musica',
        'ia_riesgo_fatiga_tendencias',
        'ia_recomendaciones_microciclo',
        'fiso_plataforma_cmj_asimetria',
        'fiso_dinamometria_isocinetica_hq',
        'car_camaras_hipoxia_saturacion',
        'car_aclimatacion_concentraciones',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'entrenamientos', 'generador_rutinas', 'pizarra_cargas_rpe', 'telemetria_gps', 'evaluaciones', 'banco_pruebas_fisicas', 'ejercicios', 'progreso_360', 'asistencia'],
      capabilityTags: ['Fuerza y cargas ACWR/sRPE', 'Telemetría GPS y tests', 'Rutinas 1RM y campo', 'Readaptación física conjunta'],
      restrictedSummary: ['Sin prescripción clínica ni acceso a historia clínica confidencial'],
    };
  }

  if (code === 'AX-02-029') {
    // Analista de rendimiento
    const modules = makeSet(
      selfCore,
      [
        'videolab',
        'banco_videos_analisis',
        'tactica',
        'abp_balon_parado',
        'scouting_rivales',
        'telemetria_gps',
        'pizarra_cargas_rpe',
        'gemelo_digital_simulador',
        'dt_reuniones_staff_microciclos',
        'partidos',
        'competencias',
        'torneos_fixture',
        'planillero_vivo_actas',
        'torneo_goleadores_tablas',
        'evaluaciones',
        'laboratorio_progresion',
        'progreso_360',
        'estadisticas',
        'analitica_avanzada',
        'comparativa',
        'reportes',
        'med_streaming_camaras_tacticas',
        'innovacion_sensores_iot',
        'bas_mapa_tiro_posesiones',
        'vol_rotaciones_recepcion_set',
        'personas',
        'ia_riesgo_fatiga_tendencias',
        'ia_recomendaciones_microciclo',
        'fiso_plataforma_cmj_asimetria',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'videolab', 'banco_videos_analisis', 'telemetria_gps', 'analitica_avanzada', 'scouting_rivales', 'tactica', 'partidos', 'estadisticas', 'reportes'],
      capabilityTags: ['Videoanálisis y clips', 'Telemetría y KPIs de partido', 'Scouting de rivales', 'Tableros estadísticos'],
      restrictedSummary: ['Sin datos clínicos ni tesorería', 'No figura como entrenador asignable de alumnos'],
    };
  }

  if (code === 'AX-02-030') {
    // Responsable de scouting
    const modules = makeSet(
      selfCore,
      [
        'scouting',
        'scouting_rivales',
        'personas',
        'categorias',
        'habilitaciones_pases',
        'videolab',
        'banco_videos_analisis',
        'evaluaciones',
        'banco_pruebas_fisicas',
        'cantera_biobanding',
        'progreso_360',
        'partidos',
        'competencias',
        'torneos_fixture',
        'torneo_goleadores_tablas',
        'estadisticas',
        'analitica_avanzada',
        'comparativa',
        'reportes',
        'dt_seguimiento_individual_idp',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'scouting', 'scouting_rivales', 'personas', 'videolab', 'evaluaciones', 'cantera_biobanding', 'partidos', 'estadisticas', 'reportes'],
      capabilityTags: ['Captación y visorías', 'Informes de prospectos', 'Promoción al padrón', 'Video y pruebas'],
      restrictedSummary: ['Sin datos clínicos médicos ni finanzas', 'No figura como profesor asignable en registro'],
    };
  }

  // 2.4 Gimnasio y fitness (031–040)
  if (prof.categoryId === '2.4') {
    const isEvalSpecialist = code === 'AX-02-040';
    const isRoomSup = code === 'AX-02-039';
    const isBoutique = ['AX-02-033', 'AX-02-035', 'AX-02-036', 'AX-02-037'].includes(code);
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'pulso_vivo',
        'asistencia',
        'check_in_facial_rfid',
        'plantillas_recurrencia',
        'gimnasio',
        'smart_gym',
        'instalaciones',
        'lockers_accesos',
        'entrenamientos',
        'ejercicios',
        'generador_rutinas',
        'marcas_personales',
        'recuperacion_wellness',
        'objetivos_habitos',
        'personas',
        'prof_diario_clases_grupos',
        'prof_disponibilidad_suplencias_horas',
        'musica',
        'protocolo_lluvia_canchas',
        ...(isBoutique || code === 'AX-02-032'
          ? ['boutique_clases_camas', 'boutique_programas_especiales', 'bienestar_corporativo_pausas']
          : []),
        ...(code === 'AX-02-037' ? ['end_ciclismo_peloton_mecanica'] : []),
        ...(code === 'AX-02-031' || code === 'AX-02-032' || code === 'AX-02-034' || code === 'AX-02-038'
          ? [
              'evaluaciones',
              'progreso_360',
              'hal_tarimas_calculo_rm',
              'hal_competencias_jueces_prs',
              'end_running_ritmos_series',
              'end_ciclismo_peloton_mecanica',
              'radar_retencion',
              'banco_pruebas_fisicas',
              'planificaciones',
              'mem_diario_entrenamiento_cargas',
              'mem_calculadora_rm_ritmos_zonas',
              'mem_temporizador_tabata_emom_amrap',
            ]
          : []),
        ...(isRoomSup ? ['mantenimiento_preventivo', 'checklists_operativos', 'control_vestuarios_botiquin', 'inventario'] : []),
        ...(isEvalSpecialist
          ? [
              'evaluaciones',
              'progreso_360',
              'laboratorio_progresion',
              'banco_pruebas_fisicas',
              'perfil_fuerza_velocidad',
              'biomecanica',
              'analitica_avanzada',
              'comparativa',
              'reportes',
              'estadisticas',
            ]
          : []),
      ]
    );
    return {
      modules,
      quickNodes: isEvalSpecialist
        ? ['dashboard', 'evaluaciones', 'banco_pruebas_fisicas', 'laboratorio_progresion', 'progreso_360', 'biomecanica', 'perfil_fuerza_velocidad', 'gimnasio', 'reportes', 'asistencia']
        : isBoutique
        ? ['dashboard', 'boutique_clases_camas', 'boutique_programas_especiales', 'gimnasio', 'turnos', 'asistencia', 'musica', 'ejercicios', 'prof_diario_clases_grupos', 'calendario']
        : ['dashboard', 'gimnasio', 'entrenamientos', 'generador_rutinas', 'ejercicios', 'smart_gym', 'asistencia', 'evaluaciones', 'personas', 'musica'],
      capabilityTags: [
        isEvalSpecialist ? 'Evaluaciones físicas de campo' : isBoutique ? 'Clases grupales y cupos' : 'Sala, rutinas y socios',
        'Control de asistencia',
        'Agenda y suplementación de horarios',
        ...(isRoomSup ? ['Reporte técnico de máquinas'] : ['Biblioteca de ejercicios']),
      ],
      restrictedSummary: ['Sin diagnósticos médicos ni historia clínica confidencial', 'Sin tesorería general'],
    };
  }

  // 2.5 Salud y rehabilitación (041–050)
  if (prof.categoryId === '2.5') {
    if (code === 'AX-02-047') {
      // Masoterapeuta (wellness_non_clinical)
      const modules = makeSet(
        selfCore,
        SELF_WELLNESS_DAY_MODULES,
        [
          'bienestar_cabinas_terapias',
          'bienestar_corporativo_pausas',
          'recuperacion_wellness',
          'objetivos_habitos',
          'asistencia',
          'checklists_operativos',
          'gimnasio',
          'instalaciones',
          'musica',
          'cronobiologia_sueno',
          'control_vestuarios_botiquin',
        ]
      );
      return {
        modules,
        quickNodes: ['dashboard', 'bienestar_cabinas_terapias', 'turnos', 'calendario', 'recuperacion_wellness', 'asistencia', 'bienestar_corporativo_pausas', 'emergencias', 'chat', 'personalizacion'],
        capabilityTags: ['Cabinas y masoterapia', 'Agenda de recuperación', 'Descarga muscular no-clínica'],
        restrictedSummary: ['Rol wellness no-clínico: bloqueado acceso a historia clínica médica, psicología y diagnósticos'],
      };
    }

    const isDoctorOrCoord = ['AX-02-044', 'AX-02-045', 'AX-02-050'].includes(code);
    const isRehabLead = code === 'AX-02-041' || code === 'AX-02-049';
    const isCoordSalud = code === 'AX-02-050';
    const modules = makeSet(
      selfCore,
      CLINICAL_HEALTH_MODULES,
      [
        ...(isDoctorOrCoord ? ['fisiologia_vo2_lactato', 'cantera_biobanding', 'antidopaje', 'autorizaciones_viajes'] : []),
        ...(isCoordSalud ? ['nutricion', 'psicologia_deportiva', 'antropometria_isak', 'auditoria'] : []),
        ...(isRehabLead ? ['entrenamientos', 'ejercicios', 'generador_rutinas', 'telemetria_gps', 'pizarra_cargas_rpe', 'gemelo_digital_simulador'] : []),
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'ficha_medica', 'kinesiologia_rtp', 'personas', 'evaluaciones', 'progreso_360', 'recuperacion_wellness', 'prev_podologia_plantillas_pisada', 'turnos', 'emergencias'],
      capabilityTags: [
        'Historia clínica restringida',
        isDoctorOrCoord ? 'Aptos médicos y alta competitiva' : 'Kinesiología y protocolo RTP',
        'Evaluación y readaptación',
        'Resguardo legal de matrícula',
      ],
      restrictedSummary: ['Confidencialidad clínica obligatoria', 'Sin tesorería comercial ni arqueo de caja'],
    };
  }

  // 2.6 Nutrición y bienestar (051–060)
  if (prof.categoryId === '2.6') {
    if (code === 'AX-02-051' || code === 'AX-02-052') {
      // Nutricionista deportivo / clínico (clinical_restricted)
      const modules = makeSet(
        selfCore,
        SELF_WELLNESS_DAY_MODULES,
        [
          'pulso_vivo',
          'asistencia',
          'personas',
          'nutricion',
          'ficha_medica',
          'antropometria_isak',
          'termoregulacion_hidratacion',
          'control_hidratacion_peso',
          'comedor_menus_alergias',
          'comedor_cocina_viandas',
          'recuperacion_wellness',
          'salud_femenina',
          'cronobiologia_sueno',
          'objetivos_habitos',
          'evaluaciones',
          'progreso_360',
          'laboratorio_progresion',
          'antidopaje',
          'reportes',
          'estadisticas',
          'autorizaciones_viajes',
        ]
      );
      return {
        modules,
        quickNodes: ['dashboard', 'nutricion', 'ficha_medica', 'antropometria_isak', 'comedor_menus_alergias', 'control_hidratacion_peso', 'personas', 'evaluaciones', 'turnos', 'reportes'],
        capabilityTags: ['Nutrición clínica matriculada', 'Validación de alergias', 'Antropometría ISAK', 'Hidratación y viandas'],
        restrictedSummary: ['Acceso clínico nutricional aislado', 'Sin tesorería ni configuración del sistema'],
      };
    }

    if (code === 'AX-02-053' || code === 'AX-02-054' || code === 'AX-02-055') {
      // Técnico alimentación / Resp. comedor / Chef cocina saludable (wellness_non_clinical)
      const isComedorAdmin = code === 'AX-02-054';
      const modules = makeSet(
        selfCore,
        SELF_WELLNESS_DAY_MODULES,
        [
          'comedor_menus_alergias',
          'comedor_cocina_viandas',
          'nutricion',
          'inventario',
          'asistencia',
          'checklists_operativos',
          'logistica_hospedajes_utileria',
          'bufet_cantina',
          ...(isComedorAdmin
            ? ['personas', 'caja_chica_buffet_turnos', 'compras_proveedores', 'portal_familias', 'reportes']
            : []),
        ]
      );
      return {
        modules,
        quickNodes: ['dashboard', 'comedor_menus_alergias', 'comedor_cocina_viandas', 'inventario', 'bufet_cantina', 'nutricion', 'checklists_operativos', 'asistencia', 'calendario', 'emergencias'],
        capabilityTags: ['Menús cíclicos y cocina HACCP', 'Lectura de alergias declaradas', 'Viandas y stock de insumos', 'Estimación referencial'],
        restrictedSummary: ['Bloqueado acceso a historia clínica médica, psicología y diagnósticos nutricionales'],
      };
    }

    if (code === 'AX-02-056') {
      // Asesor de hidratación (wellness_non_clinical)
      const modules = makeSet(
        selfCore,
        SELF_WELLNESS_DAY_MODULES,
        [
          'termoregulacion_hidratacion',
          'control_hidratacion_peso',
          'nutricion',
          'entrenamientos',
          'evaluaciones',
          'recuperacion_wellness',
          'objetivos_habitos',
          'asistencia',
          'colonias_campamentos_rutas',
          'end_running_ritmos_series',
        ]
      );
      return {
        modules,
        quickNodes: ['dashboard', 'control_hidratacion_peso', 'termoregulacion_hidratacion', 'nutricion', 'entrenamientos', 'evaluaciones', 'recuperacion_wellness', 'objetivos_habitos', 'asistencia', 'emergencias'],
        capabilityTags: ['Pautas generales de hidratación', 'Control pre/post pesaje no-clínico', 'Prevención de golpe de calor'],
        restrictedSummary: ['Sin historia clínica ni prescripción terapéutica'],
      };
    }

    if (code === 'AX-02-057') {
      // Psicólogo deportivo (clinical_restricted)
      const modules = makeSet(
        selfCore,
        [
          'psicologia_deportiva',
          'ficha_medica',
          'neuro_deporte',
          'cronobiologia_sueno',
          'recuperacion_wellness',
          'coa_capitania_valores_plantel',
          'coa_tutoria_escolar_becas',
          'personas',
          'evaluaciones',
          'progreso_360',
          'asistencia',
          'reportes',
          'radar_retencion',
          'objetivos_habitos',
        ]
      );
      return {
        modules,
        quickNodes: ['dashboard', 'psicologia_deportiva', 'ficha_medica', 'neuro_deporte', 'recuperacion_wellness', 'coa_capitania_valores_plantel', 'personas', 'turnos', 'evaluaciones', 'calendario'],
        capabilityTags: ['Notas psicológicas confidenciales', 'Neuro-deporte y descanso', 'Liderazgo y bienestar emocional'],
        restrictedSummary: ['Aislamiento estricto de confidencialidad psicológica', 'Sin tesorería ni administración comercial'],
      };
    }

    if (code === 'AX-02-058') {
      // Especialista en sueño (wellness_non_clinical - NO psicologia_deportiva!)
      const modules = makeSet(
        selfCore,
        SELF_WELLNESS_DAY_MODULES,
        [
          'cronobiologia_sueno',
          'recuperacion_wellness',
          'telemetria_gps',
          'pizarra_cargas_rpe',
          'evaluaciones',
          'objetivos_habitos',
          'progreso_360',
          'giras_logistica',
          'asistencia',
          'reportes',
        ]
      );
      return {
        modules,
        quickNodes: ['dashboard', 'cronobiologia_sueno', 'recuperacion_wellness', 'pizarra_cargas_rpe', 'telemetria_gps', 'evaluaciones', 'objetivos_habitos', 'progreso_360', 'giras_logistica', 'calendario'],
        capabilityTags: ['Higiene del sueño y jet-lag', 'Monitor de fatiga y descanso', 'Integración con cargas de viaje'],
        restrictedSummary: ['Sin acceso a psicología clínica ni historia médica confidencial'],
      };
    }

    // 059 Coach bienestar / 060 Coord. hábitos saludables (wellness_non_clinical)
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'bienestar_corporativo_pausas',
        'bienestar_cabinas_terapias',
        'recuperacion_wellness',
        'objetivos_habitos',
        'gimnasio',
        'boutique_programas_especiales',
        'cursos',
        'asistencia',
        'rewards',
        'mem_desafios_mensuales_insignias',
        'mem_grupos_entrenamiento_social',
        'mem_rutinas_sin_equipo_viaje',
        'sostenibilidad_club_verde',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'bienestar_corporativo_pausas', 'objetivos_habitos', 'recuperacion_wellness', 'gimnasio', 'mem_desafios_mensuales_insignias', 'noticias_internas', 'cursos', 'asistencia', 'calendario'],
      capabilityTags: ['Pausas activas y hábitos', 'Desafíos de bienestar', 'Campañas comunitarias'],
      restrictedSummary: ['Rol bienestar no-clínico: sin historia médica ni psicología clínica'],
    };
  }

  // 2.7 Educación y capacitación (061–070)
  if (prof.categoryId === '2.7') {
    const isAcademicLeadership = code === 'AX-02-061' || code === 'AX-02-062';
    const isPreceptor = code === 'AX-02-067';
    const isTutor = code === 'AX-02-066';
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'asistencia',
        'cursos',
        'academia_escuelas_formativas',
        'academia_boletines_progreso',
        'academia_niveles_educativos',
        'academia_certificaciones_docentes',
        'coa_tutoria_escolar_becas',
        'est_horario_cursada_apuntes_aula',
        'est_certificados_alumno_constancias',
        'personas',
        'generador_credenciales',
        ...(isAcademicLeadership
          ? [
              'inscripcion_integral',
              'aprobacion_usuarios',
              'portal_familias',
              'autorizaciones_viajes',
              'habilitaciones_pases',
              'becas_beneficios',
              'legales_cumplimiento_etica',
              'auditoria',
              'reportes',
              'estadisticas',
              'analitica_avanzada',
              'radar_retencion',
              'email_oficial',
              'planificaciones',
              'evaluaciones',
              'prof_diario_clases_grupos',
              'prof_rubricas_habilidades_tecnicas',
              'prof_disponibilidad_suplencias_horas',
            ]
          : isPreceptor
          ? [
              'check_in_facial_rfid',
              'portal_familias',
              'autorizaciones_viajes',
              'checklists_operativos',
              'control_vestuarios_botiquin',
              'reservas_transporte',
              'protocolo_lluvia_canchas',
              'comedor_menus_alergias',
            ]
          : [
              'planificaciones',
              'evaluaciones',
              'plantillas_recurrencia',
              'ejercicios',
              'entrenamientos',
              'prof_diario_clases_grupos',
              'prof_rubricas_habilidades_tecnicas',
              'prof_disponibilidad_suplencias_horas',
              'prof_guardia_material_campo',
              'reportes',
              ...(isTutor || code === 'AX-02-063' ? ['portal_familias', 'autorizaciones_viajes'] : []),
            ]),
      ]
    );
    return {
      modules,
      quickNodes: isAcademicLeadership
        ? ['dashboard', 'academia_niveles_educativos', 'inscripcion_integral', 'aprobacion_usuarios', 'academia_boletines_progreso', 'cursos', 'personas', 'portal_familias', 'asistencia', 'reportes']
        : isPreceptor
        ? ['dashboard', 'asistencia', 'check_in_facial_rfid', 'portal_familias', 'autorizaciones_viajes', 'personas', 'coa_tutoria_escolar_becas', 'reservas_transporte', 'emergencias', 'calendario']
        : ['dashboard', 'cursos', 'academia_niveles_educativos', 'academia_boletines_progreso', 'prof_diario_clases_grupos', 'prof_rubricas_habilidades_tecnicas', 'evaluaciones', 'asistencia', 'planificaciones', 'calendario'],
      capabilityTags: [
        isAcademicLeadership ? 'Rectoría y actas académicas' : isPreceptor ? 'Preceptoría y retiros seguros' : 'Docencia y evaluaciones',
        'Cursadas, DUA y certificaciones',
        ...(isAcademicLeadership ? ['Aprobación de matrículas y menores'] : ['Asistencia y rúbricas']),
      ],
      restrictedSummary: ['Sin acceso a historias clínicas médicas ni tesorería comercial POS'],
    };
  }

  // 2.8 Arte, cultura y recreación (071–080)
  if (prof.categoryId === '2.8') {
    const isDirectorArtistico = code === 'AX-02-071';
    const isCampOrOutdoor = ['AX-02-078', 'AX-02-079', 'AX-02-080'].includes(code);
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      [
        'asistencia',
        'plantillas_recurrencia',
        'personas',
        'instalaciones',
        'musica',
        'protocolo_lluvia_canchas',
        ...(isCampOrOutdoor
          ? [
              'colonias_grupos_turnos',
              'colonias_campamentos_rutas',
              'portal_familias',
              'autorizaciones_viajes',
              'reservas_transporte',
              'logistica_flota_traslados',
              'logistica_hospedajes_utileria',
              'comedor_menus_alergias',
              'checklists_operativos',
              'control_vestuarios_botiquin',
              'esc_muros_rutas_boulder',
              'esc_arnes_cuerdas_salidas',
              'end_running_ritmos_series',
              'nau_flota_botes_guarderia',
              'nau_mareas_viento_regatas',
              'soc_ropero_solidario_barrio',
              'prof_diario_clases_grupos',
            ]
          : [
              'arte_talleres_ensayos',
              'arte_muestras_jurados',
              'patin_pista_coreografias_ruedas',
              'patin_torneos_vestuario_jueces',
              'planificaciones',
              'evaluaciones',
              'prof_diario_clases_grupos',
              'prof_rubricas_habilidades_tecnicas',
              'prof_disponibilidad_suplencias_horas',
              'equipaciones_kit',
              'med_fotografia_archivo_derechos',
              'entrenamientos',
              'ejercicios',
              ...(isDirectorArtistico ? ['aprobacion_usuarios', 'inscripcion_integral', 'portal_familias', 'reportes'] : []),
            ]),
      ]
    );
    return {
      modules,
      quickNodes: isCampOrOutdoor
        ? ['dashboard', 'colonias_grupos_turnos', 'colonias_campamentos_rutas', 'portal_familias', 'autorizaciones_viajes', 'asistencia', 'emergencias', 'comedor_menus_alergias', 'reservas_transporte', 'calendario']
        : ['dashboard', 'arte_talleres_ensayos', 'arte_muestras_jurados', 'musica', 'asistencia', 'turnos', 'evaluaciones', 'prof_diario_clases_grupos', 'eventos', 'calendario'],
      capabilityTags: isCampOrOutdoor
        ? ['Colonias y salidas seguras', 'Control de retiros y ratios', 'Contingencias climáticas y SOS']
        : ['Talleres artísticos y ensayos', 'Muestras, vestuario y jurados', 'Asistencia y progresos'],
      restrictedSummary: ['Sin historia clínica confidencial ni finanzas contables completas'],
    };
  }

  // 2.9 Soporte operativo y técnico (081–090)
  if (prof.categoryId === '2.9') {
    if (code === 'AX-02-081' || code === 'AX-02-082' || code === 'AX-02-083') {
      const modules = makeSet(selfCore, [
        'mantenimiento_preventivo',
        'inventario',
        'instalaciones',
        'gimnasio',
        'smart_gym',
        'lockers_accesos',
        'checklists_operativos',
        'protocolo_lluvia_canchas',
        'infra_obras_proyectos',
        'infra_energia_climatizacion',
        'infra_control_accesos_cctv',
        'agr_cesped_corte_fertilizacion',
        'agr_riego_maquinaria_aspersores',
        'asistencia',
        'check_in_facial_rfid',
        'control_vestuarios_botiquin',
        'acuatico_seguridad_agua',
        'innovacion_sensores_iot',
        'adaptado_equipamiento_accesibilidad',
        'esc_arnes_cuerdas_salidas',
        'end_ciclismo_peloton_mecanica',
        'evt_alquiler_salones_quinchos',
        'enr_paneles_solares_baterias',
        'enr_cosecha_lluvia_riego_eficiente',
        'estd_molinetes_sectores_aforo',
        ...(code === 'AX-02-081' ? ['compras_proveedores'] : []),
      ]);
      return {
        modules,
        quickNodes: ['dashboard', 'mantenimiento_preventivo', 'instalaciones', 'inventario', 'infra_energia_climatizacion', 'checklists_operativos', 'smart_gym', 'protocolo_lluvia_canchas', 'mesa_ayuda', 'calendario'],
        capabilityTags: ['Mantenimiento y obras', 'Maquinaria, riego y salas', 'Control de accesos y turnos de predio'],
        restrictedSummary: ['Sin RRHH, aprobaciones de socios, tesorería ni historia clínica'],
      };
    }

    if (code === 'AX-02-084') {
      // Higiene y seguridad
      const modules = makeSet(selfCore, [
        'emergencias',
        'checklists_operativos',
        'control_vestuarios_botiquin',
        'acuatico_seguridad_agua',
        'mantenimiento_preventivo',
        'seguros_cumplimiento',
        'legales_cumplimiento_etica',
        'infra_obras_proyectos',
        'infra_energia_climatizacion',
        'infra_control_accesos_cctv',
        'auditoria',
        'cal_auditorias_internas_no_conf',
        'mot_seguridad_cascos_licencias',
        'esc_arnes_cuerdas_salidas',
        'comedor_cocina_viandas',
        'protocolo_lluvia_canchas',
      ]);
      return {
        modules,
        quickNodes: ['dashboard', 'emergencias', 'checklists_operativos', 'control_vestuarios_botiquin', 'acuatico_seguridad_agua', 'seguros_cumplimiento', 'cal_auditorias_internas_no_conf', 'mantenimiento_preventivo', 'auditoria', 'documentos'],
        capabilityTags: ['Protocolos SOS/DEA y evacuación', 'Bioseguridad y habilitaciones', 'Inspecciones de riesgo y agua'],
        restrictedSummary: ['Sin historias clínicas individuales ni gestión comercial/cobros'],
      };
    }

    if (code === 'AX-02-085') {
      // Coordinador de transporte
      const modules = makeSet(selfCore, [
        'logistica_flota_traslados',
        'logistica_hospedajes_utileria',
        'giras_logistica',
        'reservas_transporte',
        'autorizaciones_viajes',
        'portal_familias',
        'viaticos_rendiciones',
        'adaptado_equipamiento_accesibilidad',
        'personas',
        'partidos',
      ]);
      return {
        modules,
        quickNodes: ['dashboard', 'logistica_flota_traslados', 'reservas_transporte', 'giras_logistica', 'logistica_hospedajes_utileria', 'autorizaciones_viajes', 'portal_familias', 'viaticos_rendiciones', 'eventos', 'calendario'],
        capabilityTags: ['Flota vehicular y hojas de ruta', 'Viajes de delegación', 'Permisos de traslado de menores'],
        restrictedSummary: ['Sin historia clínica ni aprobación de membresías'],
      };
    }

    if (code === 'AX-02-086') {
      // Responsable de inventario técnico
      const modules = makeSet(selfCore, [
        'inventario',
        'equipaciones_kit',
        'tex_pedidos_camisetas_numeros',
        'tex_lavadero_stock_utileria',
        'prof_guardia_material_campo',
        'tienda_oficial',
        'compras_proveedores',
        'logistica_hospedajes_utileria',
        'adaptado_equipamiento_accesibilidad',
        'bolsa_equipamiento',
        'personas',
      ]);
      return {
        modules,
        quickNodes: ['dashboard', 'inventario', 'equipaciones_kit', 'tex_pedidos_camisetas_numeros', 'tex_lavadero_stock_utileria', 'prof_guardia_material_campo', 'compras_proveedores', 'tienda_oficial', 'objetos_perdidos', 'calendario'],
        capabilityTags: ['Stock de indumentaria y material', 'Préstamos y lavadero', 'Tallaje y reposición'],
        restrictedSummary: ['Sin datos clínicos, RRHH ni aprobaciones de usuarios'],
      };
    }

    if (code === 'AX-02-087') {
      // Operador audiovisual
      const modules = makeSet(selfCore, [
        'videolab',
        'banco_videos_analisis',
        'streaming_vivo',
        'med_streaming_camaras_tacticas',
        'med_fotografia_archivo_derechos',
        'sala_prensa_partidos',
        'prensa_medios',
        'partidos',
        'competencias',
        'generador_credenciales',
      ]);
      return {
        modules,
        quickNodes: ['dashboard', 'med_streaming_camaras_tacticas', 'med_fotografia_archivo_derechos', 'videolab', 'streaming_vivo', 'sala_prensa_partidos', 'multimedia', 'contenidos', 'noticias_internas', 'calendario'],
        capabilityTags: ['Streaming y cámaras tácticas', 'Archivo matchday y derechos', 'Placas y clips de video'],
        restrictedSummary: ['Sin datos clínicos, finanzas ni conducción de grupos'],
      };
    }

    if (code === 'AX-02-088') {
      // Soporte tecnológico
      const modules = makeSet(selfCore, [
        'smart_gym',
        'check_in_facial_rfid',
        'asistencia',
        'gimnasio',
        'innovacion_sensores_iot',
        'almacenamiento',
        'automatizaciones',
        'configuracion',
        'infra_control_accesos_cctv',
      ]);
      return {
        modules,
        quickNodes: ['dashboard', 'mesa_ayuda', 'qr_hub', 'check_in_facial_rfid', 'smart_gym', 'innovacion_sensores_iot', 'automatizaciones', 'almacenamiento', 'android_hub', 'configuracion'],
        capabilityTags: ['Molinetes QR/RFID y sensores IoT', 'Mesas de ayuda y automatizaciones', 'Soporte de dispositivos'],
        restrictedSummary: ['Sin acceso a historias clínicas, psicología ni tesorería'],
      };
    }

    if (code === 'AX-02-089') {
      // Auditor interno
      const modules = makeSet(selfCore, [
        'auditoria',
        'gobernanza_historial_config',
        'reportes',
        'analitica_avanzada',
        'comparativa',
        'estadisticas',
        'finanzas',
        'arqueo_caja',
        'cuotas_planes_cobros',
        'presupuesto_actividades',
        'suite_institucional',
        'publico_subsidios_transparencia',
        'cal_auditorias_internas_no_conf',
        'cal_encuestas_nps_tableros',
        'seguros_cumplimiento',
        'legales_cumplimiento_etica',
        'asambleas_actas',
        'lic_compulsa_presupuestos_ars',
        'personas',
        'prv_registro_accesos_sensibles',
      ]);
      return {
        modules,
        quickNodes: ['dashboard', 'auditoria', 'gobernanza_historial_config', 'cal_auditorias_internas_no_conf', 'finanzas', 'arqueo_caja', 'cuotas_planes_cobros', 'reportes', 'analitica_avanzada', 'legales_cumplimiento_etica'],
        capabilityTags: ['Auditoría de trazabilidad', 'Control financiero solo lectura', 'Cumplimiento ISO y transparencia'],
        restrictedSummary: ['Sin acceso a historia clínica médica ni alteración operativa diaria'],
      };
    }

    // AX-02-090 Responsable de protección de menores
    const modules = makeSet(selfCore, [
      'legales_cumplimiento_etica',
      'portal_familias',
      'autorizaciones_viajes',
      'aprobacion_usuarios',
      'personas',
      'auditoria',
      'colonias_grupos_turnos',
      'residencia_pension_juvenil',
      'checklists_operativos',
      'med_fotografia_archivo_derechos',
      'reservas_transporte',
      'academia_escuelas_formativas',
      'reportes',
      'prv_registro_accesos_sensibles',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'legales_cumplimiento_etica', 'portal_familias', 'autorizaciones_viajes', 'aprobacion_usuarios', 'personas', 'mem_mis_autorizados_retiro_emergencia', 'med_fotografia_archivo_derechos', 'auditoria', 'emergencias'],
      capabilityTags: ['Salvaguarda de menores', 'Aprobación de tutores y retiros', 'Auditoría de antecedentes y consentimientos'],
      restrictedSummary: ['Sin notas psicológicas clínicas ni arqueo de tesorería'],
    };
  }

  // 2.10 Familias, comunidad y externos (091–100)
  if (code === 'AX-02-091') {
    // Tutor legal
    const modules = makeSet(BASE_ESSENTIAL_MODULES, [
      'portal_familias',
      'autorizaciones_viajes',
      'pasaporte_socio',
      'turnos',
      'eventos',
      'mesa_ayuda',
      'objetos_perdidos',
      'encuestas',
      'documentos',
      'protocolo_lluvia_canchas',
      'reservas_transporte',
      'comedor_menus_alergias',
      'academia_boletines_progreso',
      'coa_tutoria_escolar_becas',
      'del_delegados_categoria_actas',
      'del_fondos_viaje_rifas_ars',
      'colonias_grupos_turnos',
      'rug_giras_tercer_tiempo_camadas',
      'partidos',
      'convocatorias_citaciones',
      'torneo_goleadores_tablas',
      'billetera_virtual',
      'tienda_oficial',
      'soc_padrinos_becas_solidarias',
      'soc_ropero_solidario_barrio',
      'bolsa_equipamiento',
      'ficha_medica',
      'mem_mis_cuotas_comprobantes_ars',
      'mem_mis_clases_canchas_checkin',
      'mem_mis_autorizados_retiro_emergencia',
      'mem_aviso_llegada_tarde_inasistencia',
      'mem_saldo_creditos_packs_clases',
      'mem_postulacion_beca_descuento',
      'mem_reserva_viandas_menu_personal',
      'mem_mi_apto_medico_vacunas_qr',
      'mem_solicitudes_certificados_cambio',
      'mem_buzon_ideas_voto_mejoras',
      'mem_preguntas_frecuentes_horarios',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'portal_familias', 'autorizaciones_viajes', 'mem_mis_cuotas_comprobantes_ars', 'mem_mis_autorizados_retiro_emergencia', 'mem_aviso_llegada_tarde_inasistencia', 'comedor_menus_alergias', 'academia_boletines_progreso', 'reservas_transporte', 'calendario'],
      capabilityTags: ['Portal de familias y menores', 'Consentimientos y retiros seguros', 'Cuotas, becas y viandas del representado'],
      restrictedSummary: ['Sin rutinas de gimnasio adulto, sparring ni herramientas de gestión del staff'],
    };
  }

  if (code === 'AX-02-092') {
    // Adulto responsable autorizado (estrictamente retiro seguro)
    const modules = makeSet(BASE_ESSENTIAL_MODULES, [
      'portal_familias',
      'pasaporte_socio',
      'mem_mis_autorizados_retiro_emergencia',
      'mem_aviso_llegada_tarde_inasistencia',
      'mem_preguntas_frecuentes_horarios',
      'reservas_transporte',
      'protocolo_lluvia_canchas',
      'eventos',
      'objetos_perdidos',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'portal_familias', 'pasaporte_socio', 'mem_mis_autorizados_retiro_emergencia', 'mem_aviso_llegada_tarde_inasistencia', 'reservas_transporte', 'calendario', 'chat', 'emergencias', 'mem_preguntas_frecuentes_horarios'],
      capabilityTags: ['Pase QR de retiro autorizado', 'Aviso de llegada y traslados', 'Canal directo de emergencia'],
      restrictedSummary: ['Acceso acotado a retiros seguros: sin pagos, becas, notas clínicas ni entrenamientos'],
    };
  }

  if (code === 'AX-02-093') {
    // Delegado de equipo
    const modules = makeSet(selfCore, SELF_WELLNESS_DAY_MODULES, [
      'competencias',
      'partidos',
      'convocatorias_citaciones',
      'torneos_fixture',
      'torneo_goleadores_tablas',
      'planillero_vivo_actas',
      'giras_logistica',
      'reservas_transporte',
      'del_delegados_categoria_actas',
      'del_fondos_viaje_rifas_ars',
      'rug_giras_tercer_tiempo_camadas',
      'equipaciones_kit',
      'comedor_menus_alergias',
      'protocolo_lluvia_canchas',
      'estadisticas',
      'sala_prensa_partidos',
      'portal_familias',
      'autorizaciones_viajes',
      'mem_mi_planilla_minutos_goles',
      'mem_mis_cuotas_comprobantes_ars',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'convocatorias_citaciones', 'partidos', 'torneos_fixture', 'giras_logistica', 'del_delegados_categoria_actas', 'reservas_transporte', 'equipaciones_kit', 'torneo_goleadores_tablas', 'chat'],
      capabilityTags: ['Planillas y convocatorias de plantel', 'Logística de giras y traslados', 'Indumentaria y comisión del equipo'],
      restrictedSummary: ['Sin notas clínicas, contratos de club ni aprobaciones administrativas'],
    };
  }

  if (code === 'AX-02-094') {
    // Capitán o referente de grupo (Atleta + liderazgo grupal)
    const modules = makeSet(
      selfCore,
      SELF_WELLNESS_DAY_MODULES,
      MEMBER_COMMERCE_COMMUNITY_MODULES,
      SELF_FITNESS_MODULES,
      ATHLETE_SPORT_MODULES,
      ['coa_capitania_valores_plantel', 'del_delegados_categoria_actas', 'giras_logistica']
    );
    return {
      modules,
      quickNodes: ['dashboard', 'portal_deportista', 'coa_capitania_valores_plantel', 'convocatorias_citaciones', 'partidos', 'entrenamientos', 'mem_diario_entrenamiento_cargas', 'mem_check_bienestar_sueno_energia', 'pizarra_cargas_rpe', 'calendario'],
      capabilityTags: ['Portal completo del deportista', 'Liderazgo y códigos de vestuario', 'Convocatorias, cargas sRPE y estadísticas'],
      restrictedSummary: ['Sin acceso a fichas médicas de terceros ni tesorería institucional'],
    };
  }

  if (code === 'AX-02-095') {
    // Voluntario
    const modules = makeSet(BASE_ESSENTIAL_MODULES, [
      'voluntarios_staff',
      'asistencia',
      'check_in_facial_rfid',
      'checklists_operativos',
      'eventos',
      'turnos',
      'pasaporte_socio',
      'sostenibilidad_club_verde',
      'soc_ropero_solidario_barrio',
      'protocolo_lluvia_canchas',
      'objetos_perdidos',
      'mesa_ayuda',
      'torneos_fixture',
      'mem_preguntas_frecuentes_horarios',
      'mem_aviso_llegada_tarde_inasistencia',
      'grv_brigadas_idiomas_turnos',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'voluntarios_staff', 'asistencia', 'checklists_operativos', 'eventos', 'torneos_fixture', 'sostenibilidad_club_verde', 'soc_ropero_solidario_barrio', 'calendario', 'chat'],
      capabilityTags: ['Turnos y checklists de jornada', 'Asistencia en eventos y torneos', 'Acciones comunitarias y sostenibilidad'],
      restrictedSummary: ['Sin acceso a cobranzas, padrones sensibles ni datos clínicos'],
    };
  }

  if (code === 'AX-02-096') {
    // Socio colaborador (comunidad/beneficios/eventos, no entrenamiento ni competencias)
    const modules = makeSet(
      BASE_ESSENTIAL_MODULES,
      MEMBER_COMMERCE_COMMUNITY_MODULES,
      [
        'pasaporte_socio',
        'eventos',
        'turnos',
        'encuestas',
        'documentos',
        'instalaciones',
        'sostenibilidad_club_verde',
        'torneos_fixture',
        'torneo_goleadores_tablas',
        'partidos',
        'competencias',
        'streaming_vivo',
        'med_fotografia_archivo_derechos',
        'mem_mis_clases_canchas_checkin',
        'mem_solicitudes_certificados_cambio',
        'mem_buzon_ideas_voto_mejoras',
        'mem_preguntas_frecuentes_horarios',
        'mem_grupos_entrenamiento_social',
        'mem_mis_autorizados_retiro_emergencia',
        'mem_aviso_llegada_tarde_inasistencia',
        'estd_entradas_reventa_abonos',
        'prv_consentimientos_imagen_datos',
      ]
    );
    return {
      modules,
      quickNodes: ['dashboard', 'noticias_internas', 'mem_mis_cuotas_comprobantes_ars', 'mem_cupones_comercios_adheridos', 'eventos', 'tienda_oficial', 'billetera_virtual', 'pat_vitalicios_subcomisiones_penas', 'soc_padrinos_becas_solidarias', 'calendario'],
      capabilityTags: ['Comunidad, peñas y vitalicios', 'Cupones, eventos y tienda', 'Cuotas y aportes solidarios'],
      restrictedSummary: ['Sin rutinas competitivas de plantel, WODs ni gestión operativa'],
    };
  }

  if (code === 'AX-02-097') {
    // Proveedor externo (portal delimitado por órdenes)
    const modules = makeSet(BASE_ESSENTIAL_MODULES, [
      'mantenimiento_preventivo',
      'inventario',
      'logistica_flota_traslados',
      'compras_proveedores',
      'evt_concesiones_sponsors_stands',
      'infra_obras_proyectos',
      'infra_control_accesos_cctv',
      'mesa_ayuda',
      'documentos',
      'pasaporte_socio',
      'turnos',
      'eventos',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'mantenimiento_preventivo', 'compras_proveedores', 'inventario', 'logistica_flota_traslados', 'infra_obras_proyectos', 'mesa_ayuda', 'documentos', 'calendario', 'chat'],
      capabilityTags: ['Órdenes de trabajo y entregas', 'Logística, obras y concesiones', 'Documentación de proveedor'],
      restrictedSummary: ['Portal externo delimitado: sin padrón de socios, cuotas, entrenamientos ni datos clínicos'],
    };
  }

  if (code === 'AX-02-098') {
    // Profesional derivante (derived_readonly)
    const modules = makeSet(BASE_ESSENTIAL_MODULES, [
      'kinesiologia_rtp',
      'ficha_medica',
      'progreso_360',
      'evaluaciones',
      'personas',
      'documentos',
      'prev_podologia_plantillas_pisada',
      'prev_odontologia_cardio_screening',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'kinesiologia_rtp', 'ficha_medica', 'progreso_360', 'evaluaciones', 'personas', 'documentos', 'chat', 'calendario', 'emergencias'],
      capabilityTags: ['Consulta clínica derivada solo lectura', 'Evolución RTP autorizada', 'Interconsulta por mensajería'],
      restrictedSummary: ['Solo lectura de pacientes derivados: no edita historia clínica ni accede a finanzas/RRHH'],
    };
  }

  if (code === 'AX-02-099') {
    // Observador autorizado (solo lectura acotado)
    const modules = makeSet(BASE_ESSENTIAL_MODULES, [
      'competencias',
      'torneos_fixture',
      'torneo_goleadores_tablas',
      'partidos',
      'estadisticas',
      'federacion_calendario_selecciones',
      'eventos',
      'instalaciones',
      'pat_museo_trofeos_archivo',
      'streaming_vivo',
      'pasaporte_socio',
      'mem_preguntas_frecuentes_horarios',
    ]);
    return {
      modules,
      quickNodes: ['dashboard', 'competencias', 'torneos_fixture', 'partidos', 'torneo_goleadores_tablas', 'estadisticas', 'federacion_calendario_selecciones', 'streaming_vivo', 'eventos', 'calendario'],
      capabilityTags: ['Modo observador solo lectura', 'Fixture, resultados y tablas', 'Agenda pública y transmisión'],
      restrictedSummary: ['Sin edición de registros, datos clínicos, cobranzas ni padrón interno'],
    };
  }

  // AX-02-100 Usuario invitado temporal
  const modules = makeSet(BASE_ESSENTIAL_MODULES, [
    'pasaporte_socio',
    'instalaciones',
    'gimnasio',
    'smart_gym',
    'turnos',
    'eventos',
    'protocolo_lluvia_canchas',
    'mem_checklist_primer_dia_maquinas',
    'mem_preguntas_frecuentes_horarios',
    'mem_mis_clases_canchas_checkin',
    'mem_mi_apto_medico_vacunas_qr',
    'mem_temporizador_tabata_emom_amrap',
    'mem_rutinas_sin_equipo_viaje',
    'mem_aviso_llegada_tarde_inasistencia',
  ]);
  return {
    modules,
    quickNodes: ['dashboard', 'pasaporte_socio', 'mem_checklist_primer_dia_maquinas', 'mem_mis_clases_canchas_checkin', 'gimnasio', 'smart_gym', 'turnos', 'mem_temporizador_tabata_emom_amrap', 'calendario', 'emergencias'],
    capabilityTags: ['Pase temporal con vencimiento automático', 'Guía de primer día y reservas de prueba', 'QR de acceso vigente'],
    restrictedSummary: ['Acceso temporal caducable: sin cuotas anuales, becas, competencias ni administración'],
  };
}

function resolveBaseRoleFallback(baseRole: SportProRole): {
  modules: Set<string>;
  quickNodes: string[];
  capabilityTags: string[];
  restrictedSummary: string[];
} {
  if (baseRole === 'Superadmin') {
    return {
      modules: new Set(SYSTEM_MODULES.map((m) => m.id)),
      quickNodes: ['dashboard', 'superadmin', 'personas', 'entrenamientos', 'tactica', 'evaluaciones', 'gimnasio', 'partidos', 'finanzas', 'personalizacion'],
      capabilityTags: ['Control total de plataforma', 'Consola multi-sede y RBAC', 'Configuración global'],
      restrictedSummary: ['Sin restricciones de plataforma'],
    };
  }

  const baseAllowed = new Set(
    SYSTEM_MODULES.filter((m) => m.areaId !== 'area_superadmin' && m.allowedRoles.includes(baseRole)).map(
      (m) => m.id
    )
  );

  if (baseRole === 'Presidente' || baseRole === 'Dueño de Gimnasio') {
    return {
      modules: baseAllowed,
      quickNodes:
        baseRole === 'Dueño de Gimnasio'
          ? ['dashboard', 'gimnasio', 'check_in_facial_rfid', 'arqueo_caja', 'cuotas_planes_cobros', 'personas', 'aprobacion_usuarios', 'finanzas', 'asistencia', 'personalizacion']
          : ['dashboard', 'personas', 'aprobacion_usuarios', 'suite_institucional', 'finanzas', 'cuotas_planes_cobros', 'entrenamientos', 'partidos', 'asistencia', 'personalizacion'],
      capabilityTags: ['Dirección ejecutiva', 'Aprobaciones y tesorería ARS$', 'Gobernanza multi-sede'],
      restrictedSummary: ['Aislamiento de notas psicológicas privadas sin matrícula clínica'],
    };
  }

  if (baseRole === 'Administrador') {
    return {
      modules: baseAllowed,
      quickNodes: ['dashboard', 'personas', 'inscripcion_integral', 'aprobacion_usuarios', 'cuotas_planes_cobros', 'finanzas', 'portal_familias', 'asistencia', 'turnos', 'reportes'],
      capabilityTags: ['Administración institucional', 'Padrón, cuotas y comprobantes', 'Aprobación de ingresos'],
      restrictedSummary: ['Según sub-rol operativo puede acotarse a recepción, caja, admisión o soporte'],
    };
  }

  if (
    baseRole === 'Profesor' ||
    baseRole === 'Entrenador' ||
    baseRole === 'Director Técnico (DT)' ||
    baseRole === 'Preparador Físico'
  ) {
    return {
      modules: baseAllowed,
      quickNodes: ['dashboard', 'personas', 'entrenamientos', 'generador_rutinas', 'tactica', 'videolab', 'evaluaciones', 'partidos', 'asistencia', 'personalizacion'],
      capabilityTags: ['Planificación y entrenamientos', 'Evaluaciones y asistencia', 'Pizarra táctica y competencias'],
      restrictedSummary: ['Sin tesorería institucional ni configuración general del sistema'],
    };
  }

  if (baseRole === 'Nutricionista' || baseRole === 'Fisioterapeuta') {
    return {
      modules: baseAllowed,
      quickNodes: ['dashboard', 'personas', 'ficha_medica', 'kinesiologia_rtp', 'nutricion', 'recuperacion_wellness', 'objetivos_habitos', 'evaluaciones', 'calendario', 'personalizacion'],
      capabilityTags: ['Ciencias del deporte y clínica', 'Kinesiología / Nutrición / Salud', 'Seguimiento confidencial'],
      restrictedSummary: ['Acceso clínico sujeto a matrícula profesional; sin caja ni RRHH'],
    };
  }

  if (baseRole === 'Atleta/Deportista') {
    return {
      modules: baseAllowed,
      quickNodes: ['dashboard', 'portal_deportista', 'mem_diario_entrenamiento_cargas', 'mem_calculadora_rm_ritmos_zonas', 'mem_check_bienestar_sueno_energia', 'mem_mi_planilla_minutos_goles', 'mem_mis_clases_canchas_checkin', 'mem_control_km_zapatillas_botines', 'mem_aviso_llegada_tarde_inasistencia', 'calendario'],
      capabilityTags: ['Portal del deportista', 'Rutinas, PRs y sRPE', 'Convocatorias, partidos y cuotas'],
      restrictedSummary: ['Solo datos propios; sin acceso al padrón ni administración de terceros'],
    };
  }

  if (baseRole === 'Cliente') {
    return {
      modules: baseAllowed,
      quickNodes: ['dashboard', 'mem_mis_clases_canchas_checkin', 'mem_mis_cuotas_comprobantes_ars', 'mem_diario_entrenamiento_cargas', 'mem_temporizador_tabata_emom_amrap', 'mem_tracker_agua_comidas_diario', 'mem_cupones_comercios_adheridos', 'mem_saldo_creditos_packs_clases', 'billetera_virtual', 'turnos'],
      capabilityTags: ['Reservas de clases y canchas', 'Cuotas, packs y billetera', 'Diario fitness y beneficios'],
      restrictedSummary: ['Solo gestión personal de socio/cliente'],
    };
  }

  if (baseRole === 'Alumno') {
    return {
      modules: baseAllowed,
      quickNodes: ['dashboard', 'est_horario_cursada_apuntes_aula', 'est_certificados_alumno_constancias', 'mem_saldo_creditos_packs_clases', 'mem_diario_entrenamiento_cargas', 'mem_mis_clases_canchas_checkin', 'mem_tracker_agua_comidas_diario', 'mem_desafios_mensuales_insignias', 'calendario', 'portal_deportista'],
      capabilityTags: ['Portal del estudiante y cursadas', 'Certificados y boletines', 'Práctica deportiva y becas'],
      restrictedSummary: ['Protección de menores y vista acotada al estudiante'],
    };
  }

  // Generic Usuario general (without AX-02 specialization): curated community, bookings, family & self-service
  const generalModules = makeSet(
    BASE_ESSENTIAL_MODULES,
    COMMON_SELF_PORTAL_MODULES,
    SELF_WELLNESS_DAY_MODULES,
    MEMBER_COMMERCE_COMMUNITY_MODULES,
    ['instalaciones', 'ficha_medica', 'nutricion', 'portal_familias', 'autorizaciones_viajes', 'mem_temporizador_tabata_emom_amrap', 'mem_rutinas_sin_equipo_viaje', 'mem_desafios_mensuales_insignias', 'mem_grupos_entrenamiento_social']
  );
  return {
    modules: generalModules,
    quickNodes: ['dashboard', 'mem_checklist_primer_dia_maquinas', 'mem_mis_clases_canchas_checkin', 'mem_mis_cuotas_comprobantes_ars', 'portal_familias', 'mem_rutinas_sin_equipo_viaje', 'mem_cupones_comercios_adheridos', 'mem_solicitudes_certificados_cambio', 'turnos', 'calendario'],
    capabilityTags: ['Autogestión comunitaria', 'Turnos, cuotas y beneficios', 'Portal familiar y avisos'],
    restrictedSummary: ['Seleccioná una actividad específica (tutor, delegado, voluntario, proveedor, invitado) para ampliar o acotar permisos exactos'],
  };
}

export function getActivityCapabilityProfile(
  ctx: ActivityPermissionContext
): ActivityCapabilityProfile {
  const effectiveBaseRole = ctx.baseRole;
  if (effectiveBaseRole === 'Superadmin') {
    const fb = resolveBaseRoleFallback('Superadmin');
    return {
      baseRole: 'Superadmin',
      ax02Profile: null,
      displayRoleTitle: 'Superadmin Global',
      scopeLabel: 'Plataforma completa',
      clinicalAccessTier: 'clinical_restricted',
      canAccessClinicalModules: true,
      isDerivedClinicalReadOnly: false,
      canApproveOnboarding: true,
      canApproveMinors: true,
      isReadOnlyObserver: false,
      isAssignableCoach: false,
      allowedModuleIds: fb.modules,
      quickNodeIds: fb.quickNodes,
      capabilityTags: fb.capabilityTags,
      restrictedSummary: fb.restrictedSummary,
    };
  }

  const ax02Profile =
    (ctx.ax02RoleCode ? getAx02RoleProfile(ctx.ax02RoleCode) : null) ||
    (ctx.roleLabel ? getAx02RoleProfile(ctx.roleLabel) : null);

  if (ax02Profile) {
    const resolved = resolveAx02AllowedModules(ax02Profile);
    const clinicalTier = ax02Profile.clinicalAccessTier;
    const isClinical = clinicalTier === 'clinical_restricted';
    const isDerived = clinicalTier === 'derived_readonly';
    const isReadOnlyObserver = ax02Profile.code === 'AX-02-099';
    const isAssignableCoach =
      ['Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico'].includes(
        ax02Profile.baseRole
      ) && !NON_COACH_AX02_CODES.has(ax02Profile.code);

    const scopeMap: Record<Ax02RoleProfile['scopeLevel'], string> = {
      institution: 'Toda la institución',
      branch: 'Sede / Sucursal asignada',
      discipline: 'Disciplina / Área asignada',
      group: 'Grupo / Plantel / Comisiones',
      external: 'Acceso externo delimitado',
      self_family: 'Cuenta personal / Grupo familiar',
    };

    return {
      baseRole: ax02Profile.baseRole,
      ax02Profile,
      displayRoleTitle: ax02Profile.title,
      scopeLabel: scopeMap[ax02Profile.scopeLevel],
      clinicalAccessTier: clinicalTier,
      canAccessClinicalModules: isClinical || isDerived,
      isDerivedClinicalReadOnly: isDerived,
      canApproveOnboarding: ax02Profile.canApproveOnboarding,
      canApproveMinors: ax02Profile.canApproveMinors,
      isReadOnlyObserver,
      isAssignableCoach,
      allowedModuleIds: resolved.modules,
      quickNodeIds: resolved.quickNodes,
      capabilityTags: resolved.capabilityTags,
      restrictedSummary: resolved.restrictedSummary,
    };
  }

  const fallback = resolveBaseRoleFallback(effectiveBaseRole);
  const isClinicalBase =
    effectiveBaseRole === 'Nutricionista' || effectiveBaseRole === 'Fisioterapeuta';
  const isLeadershipBase =
    effectiveBaseRole === 'Presidente' ||
    effectiveBaseRole === 'Administrador' ||
    effectiveBaseRole === 'Dueño de Gimnasio';
  const isCoachBase =
    effectiveBaseRole === 'Profesor' ||
    effectiveBaseRole === 'Entrenador' ||
    effectiveBaseRole === 'Director Técnico (DT)' ||
    effectiveBaseRole === 'Preparador Físico';

  return {
    baseRole: effectiveBaseRole,
    ax02Profile: null,
    displayRoleTitle: ctx.roleLabel?.trim() || effectiveBaseRole,
    scopeLabel: isLeadershipBase
      ? 'Institución completa'
      : isCoachBase || isClinicalBase
      ? 'Área operativa asignada'
      : 'Cuenta personal',
    clinicalAccessTier: isClinicalBase ? 'clinical_restricted' : 'none',
    canAccessClinicalModules: isClinicalBase,
    isDerivedClinicalReadOnly: false,
    canApproveOnboarding: isLeadershipBase || isCoachBase,
    canApproveMinors: isLeadershipBase,
    isReadOnlyObserver: false,
    isAssignableCoach: isCoachBase,
    allowedModuleIds: fallback.modules,
    quickNodeIds: fallback.quickNodes,
    capabilityTags: fallback.capabilityTags,
    restrictedSummary: fallback.restrictedSummary,
  };
}

export function isModuleAllowedForActivity(
  mod: SystemModule,
  ctx: ActivityPermissionContext
): boolean {
  if (ctx.baseRole === 'Superadmin') return true;
  if (mod.areaId === 'area_superadmin') return false;
  const profile = getActivityCapabilityProfile(ctx);
  return profile.allowedModuleIds.has(mod.id);
}

const HOST_MODULE_MAP = new Map<string, SystemModule>(SYSTEM_MODULES.map((m) => [m.id, m]));

export function isFunctionAllowedForActivity(
  fn: EvaluableModuleFunction,
  ctx: ActivityPermissionContext
): boolean {
  if (ctx.baseRole === 'Superadmin') return true;

  const profile = getActivityCapabilityProfile(ctx);
  const hostMod = HOST_MODULE_MAP.get(fn.hostModuleId);
  if (hostMod && !profile.allowedModuleIds.has(hostMod.id)) {
    return false;
  }

  if (fn.requiresClinicalRestriction) {
    if (profile.ax02Profile) {
      const tier = profile.ax02Profile.clinicalAccessTier;
      if (tier !== 'clinical_restricted' && tier !== 'derived_readonly') {
        return false;
      }
    } else if (!isAx02ClinicalAuthorized(undefined, ctx.baseRole)) {
      return false;
    }
  }

  if (fn.requiresLeadershipApproval) {
    if (profile.ax02Profile) {
      const cat = profile.ax02Profile.categoryId;
      const canDir =
        cat === '2.1' ||
        profile.canApproveOnboarding ||
        profile.canApproveMinors ||
        profile.ax02Profile.code === 'AX-02-089' ||
        profile.ax02Profile.code === 'AX-02-090';
      if (!canDir) return false;
    } else if (!['Presidente', 'Administrador', 'Dueño de Gimnasio', 'Director Técnico (DT)'].includes(ctx.baseRole)) {
      return false;
    }
  }

  // If the module itself is permitted for the AX-02 activity, verify either base role matches OR
  // the activity specifically unlocked the host module beyond its baseRole defaults
  if (profile.ax02Profile) {
    if (STRICT_CLINICAL_MODULES.has(fn.hostModuleId) && !profile.canAccessClinicalModules) {
      // Exceptions: self medical clearance card or nutrition non-clinical recipes
      const selfOk =
        (fn.hostModuleId === 'ficha_medica' &&
          !fn.requiresClinicalRestriction &&
          !['AX-02-047', 'AX-02-053', 'AX-02-054', 'AX-02-055', 'AX-02-056', 'AX-02-058', 'AX-02-059', 'AX-02-060'].includes(
            profile.ax02Profile.code
          ));
      if (!selfOk) return false;
    }
    return true;
  }

  return fn.allowedRoles.includes(ctx.baseRole);
}

export function getActivityQuickNodes(
  baseRole: SportProRole,
  ax02RoleCode?: string | null
): string[] {
  return getActivityCapabilityProfile({ baseRole, ax02RoleCode }).quickNodeIds;
}

export function isActivityRegistrationApprover(
  baseRole?: SportProRole | string | null,
  ax02RoleCode?: string | null
): boolean {
  if (!baseRole) return false;
  if (baseRole === 'Superadmin') return true;
  if (ax02RoleCode) {
    const prof = getAx02RoleProfile(ax02RoleCode);
    if (prof) {
      return prof.canApproveOnboarding;
    }
  }
  return (
    baseRole === 'Presidente' ||
    baseRole === 'Administrador' ||
    baseRole === 'Dueño de Gimnasio' ||
    baseRole === 'Director Técnico (DT)'
  );
}

export function isActivityAssignableCoach(
  baseRole?: SportProRole | string | null,
  ax02RoleCode?: string | null
): boolean {
  if (!baseRole) return false;
  const isCoachBase =
    baseRole === 'Profesor' ||
    baseRole === 'Entrenador' ||
    baseRole === 'Director Técnico (DT)' ||
    baseRole === 'Preparador Físico';
  if (!isCoachBase) return false;
  if (ax02RoleCode) {
    const code = ax02RoleCode.trim().toUpperCase();
    if (NON_COACH_AX02_CODES.has(code)) return false;
  }
  return true;
}

const ROLE_SWITCH_AX02_CODES = new Set<string>([
  'AX-02-001', // Propietario de institución
  'AX-02-002', // Socio propietario de gimnasio
  'AX-02-003', // Director ejecutivo
  'AX-02-009', // Gerente de sucursal (Dueño de Gimnasio)
  'AX-02-010', // Responsable de franquicia (Presidente)
  'AX-02-061', // Rector o director escolar (Presidente)
]);

export function canSwitchRoleProfile(params: {
  baseRole?: SportProRole | string | null;
  ax02RoleCode?: string | null;
  roleLabel?: string | null;
}): boolean {
  const { baseRole, ax02RoleCode, roleLabel } = params;
  if (!baseRole) return false;
  if (
    baseRole === 'Superadmin' ||
    baseRole === 'Presidente' ||
    baseRole === 'Dueño de Gimnasio'
  ) {
    return true;
  }
  const cleanCode = String(ax02RoleCode || '').trim().toUpperCase();
  if (cleanCode && ROLE_SWITCH_AX02_CODES.has(cleanCode)) {
    return true;
  }
  const cleanLabel = String(roleLabel || '').toLowerCase();
  if (
    cleanLabel.includes('superadmin') ||
    cleanLabel.includes('presidente') ||
    cleanLabel.includes('dueño') ||
    cleanLabel.includes('dueno') ||
    cleanLabel.includes('propietario')
  ) {
    return true;
  }
  return false;
}

const READ_ONLY_BASE_ROLES = new Set<SportProRole>([
  'Atleta/Deportista',
  'Cliente',
  'Alumno',
  'Usuario general',
]);

const READ_ONLY_AX02_CODES = new Set<string>([
  'AX-02-089', // Auditor interno (solo revisión)
  'AX-02-091', // Tutor legal / Padre
  'AX-02-092', // Adulto responsable autorizado
  'AX-02-093', // Delegado de equipo (comunidad)
  'AX-02-094', // Capitán o referente de grupo (Deportista)
  'AX-02-095', // Voluntario
  'AX-02-096', // Socio colaborador (Cliente)
  'AX-02-097', // Proveedor externo
  'AX-02-098', // Profesional derivante (derived_readonly)
  'AX-02-099', // Observador autorizado
  'AX-02-100', // Usuario invitado temporal
]);

export function canUserEditCapability(params: {
  baseRole?: SportProRole | string | null;
  ax02RoleCode?: string | null;
  roleLabel?: string | null;
}): boolean {
  const { baseRole, ax02RoleCode, roleLabel } = params;
  if (!baseRole) return false;
  if (baseRole === 'Superadmin') return true;

  const cleanCode = String(ax02RoleCode || '').trim().toUpperCase();
  const prof = cleanCode ? getAx02RoleProfile(cleanCode) : null;
  if (cleanCode) {
    if (READ_ONLY_AX02_CODES.has(cleanCode)) return false;
    if (prof) {
      if (prof.categoryId === '2.10' || prof.clinicalAccessTier === 'derived_readonly') {
        return false;
      }
      if (READ_ONLY_BASE_ROLES.has(prof.baseRole)) {
        return false;
      }
    }
  }

  if (READ_ONLY_BASE_ROLES.has(baseRole as SportProRole)) {
    return false;
  }

  if (!prof) {
    const cleanLabel = String(roleLabel || '').toLowerCase();
    if (
      /\b(usuario\s+com[uú]n|usuario\s+general|padre|madre|tutor|tutora|cliente|socio\s+colaborador|socio\s+gym|deportista|atleta|alumno|alumna|estudiante|invitado|observador|voluntario|auditor\s+interno)\b/i.test(
        cleanLabel
      )
    ) {
      return false;
    }
  }

  return true;
}

export function getRoleCapabilityMatrixAuditSummary() {
  const results = ATHLONIX_ROLE_PROFILES.map((p) => ({
    code: p.code,
    profile: getActivityCapabilityProfile({ baseRole: p.baseRole, ax02RoleCode: p.code }),
  }));
  return {
    totalAx02Profiles: results.length,
    emptyProfiles: results.filter((r) => r.profile.allowedModuleIds.size === 0).map((r) => r.code),
    approversCount: results.filter((r) => r.profile.canApproveOnboarding).length,
    clinicalReadersCount: results.filter((r) => r.profile.canAccessClinicalModules).length,
    assignableCoachesCount: results.filter((r) => r.profile.isAssignableCoach).length,
  };
}
