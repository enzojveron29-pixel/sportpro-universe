import React from 'react';
import { useSportPro } from '../../context/SportProContext';
import {
  AutorizacionesViajesView,
  PizarraCargasRpeView,
  PlanilleroVivoActasView,
  BancoPruebasFisicasView,
  ControlVestuariosBotiquinView,
  CuotasPlanesCobrosView,
} from './domains/DomainCoreExpansionModules';
import {
  ProtocoloLluviaCanchasView,
  BancoVideosAnalisisView,
  TorneoGoleadoresTablasView,
  ControlHidratacionPesoView,
  CajaChicaBuffetTurnosView,
  SalaPrensaPartidosView,
} from './domains/DomainMoreOpsModules';
import {
  AcademiaEscuelasView,
  AcademiaBoletinesView,
  LogisticaFlotaView,
  LogisticaHospedajesView,
  EsportsRostersView,
  InnovacionSensoresView,
  LegalesCumplimientoView,
  SostenibilidadClubVerdeView,
} from './SportProNewAreasModules';
import {
  AcademiaNivelesEducativosView,
  AcademiaCertificacionesDocentesView,
  AcuaticoEscuelaCarrilesView,
  AcuaticoSeguridadAguaView,
  AcuaticoTorneosAguasView,
  CombateGradosTatamiView,
  CombateSparringPesajeView,
  ArteTalleresEnsayosView,
  ArteMuestrasJuradosView,
  ColoniasGruposTurnosView,
  ColoniasCampamentosRutasView,
  ComedorMenusAlergiasView,
  ComedorCocinaViandasView,
  BoutiqueClasesCamasView,
  BoutiqueProgramasEspecialesView,
  BienestarCabinasTerapiasView,
  BienestarCorporativoPausasView,
  PublicoPolideportivosProgramasView,
  PublicoSubsidiosTransparenciaView,
  RaquetaReservasEscalerasView,
  RaquetaEncordadoProshopView,
  AdaptadoClasificacionApoyosView,
  AdaptadoEquipamientoAccesibilidadView,
  FederacionAfiliacionesClubesView,
  FederacionCalendarioSeleccionesView,
  ResidenciaPensionJuvenilView,
  TurismoPretemporadasStagesView,
  MarketingCampanasCaptacionView,
  MarketingHospitalityPalcosView,
  InfraObrasProyectosView,
  InfraEnergiaClimatizacionView,
  InfraControlAccesosCctvView,
  DtPizarraConvocatoriaTitularesView,
  DtCharlasVestuarioObjetivosView,
  DtReunionesStaffMicrociclosView,
  DtEstrategiaCambiosRivalesView,
  ProfDiarioClasesGruposView,
  ProfRubricasHabilidadesTecnicasView,
  ProfDisponibilidadSuplenciasHorasView,
  DtBancoDrillsTareasView,
  DtSeguimientoIndividualIdpView,
  ProfGuardiaMaterialCampoView,
  EspArquerosSesionesReactivosView,
  EspPuestosClinicasTecnicasView,
  EndRunningRitmosSeriesView,
  EndCiclismoPelotonMecanicaView,
  NauFlotaBotesGuarderiaView,
  NauMareasVientoRegatasView,
  PrecGolfTeesHandicapView,
  PrecHipicaArcoLineasView,
  ArbDesignacionesArancelesView,
  ArbMesasPlanillasVarView,
  MedStreamingCamarasTacticasView,
  MedFotografiaArchivoDerechosView,
  PrevPodologiaPlantillasPisadaView,
  PrevOdontologiaCardioScreeningView,
  SocPadrinosBecasSolidariasView,
  SocRoperoSolidarioBarrioView,
  EvtAlquilerSalonesQuinchosView,
  EvtConcesionesSponsorsStandsView,
  PatVitaliciosSubcomisionesPenasView,
  PatMuseoTrofeosArchivoView,
} from './SportProMoreAreasModules';
import {
  ECOSYSTEM_20_MODULE_IDS,
  SportsEcosystem20ModuleView,
} from './domains/DomainSportsEcosystem20Modules';
import {
  MEMBER_ECOSYSTEM_MODULE_IDS,
  MemberSelfServiceModuleView,
} from './domains/DomainMemberSelfServiceModules';
import {
  SPORTPRO_NEW_20_MODULE_IDS,
  SportPro20NewAreasModuleView,
} from './domains/DomainSportPro20NewAreasModules';

export const SPORTPRO_EXPANSION_MODULE_IDS = [
  'autorizaciones_viajes',
  'pizarra_cargas_rpe',
  'planillero_vivo_actas',
  'banco_pruebas_fisicas',
  'control_vestuarios_botiquin',
  'cuotas_planes_cobros',
  'protocolo_lluvia_canchas',
  'banco_videos_analisis',
  'torneo_goleadores_tablas',
  'control_hidratacion_peso',
  'caja_chica_buffet_turnos',
  'sala_prensa_partidos',
  'academia_escuelas_formativas',
  'academia_boletines_progreso',
  'academia_niveles_educativos',
  'academia_certificaciones_docentes',
  'logistica_flota_traslados',
  'logistica_hospedajes_utileria',
  'esports_rosters_scrims',
  'innovacion_sensores_iot',
  'legales_cumplimiento_etica',
  'sostenibilidad_club_verde',
  'acuatico_escuela_carriles',
  'acuatico_seguridad_agua',
  'acuatico_torneos_aguas',
  'combate_grados_tatami',
  'combate_sparring_pesaje',
  'arte_talleres_ensayos',
  'arte_muestras_jurados',
  'colonias_grupos_turnos',
  'colonias_campamentos_rutas',
  'comedor_menus_alergias',
  'comedor_cocina_viandas',
  'boutique_clases_camas',
  'boutique_programas_especiales',
  'bienestar_cabinas_terapias',
  'bienestar_corporativo_pausas',
  'publico_polideportivos_programas',
  'publico_subsidios_transparencia',
  'raqueta_reservas_escaleras',
  'raqueta_encordado_proshop',
  'adaptado_clasificacion_apoyos',
  'adaptado_equipamiento_accesibilidad',
  'federacion_afiliaciones_clubes',
  'federacion_calendario_selecciones',
  'residencia_pension_juvenil',
  'turismo_pretemporadas_stages',
  'marketing_campanas_captacion',
  'marketing_hospitality_palcos',
  'infra_obras_proyectos',
  'infra_energia_climatizacion',
  'infra_control_accesos_cctv',
  'dt_pizarra_convocatoria_titulares',
  'dt_charlas_vestuario_objetivos',
  'dt_reuniones_staff_microciclos',
  'dt_estrategia_cambios_rivales',
  'prof_diario_clases_grupos',
  'prof_rubricas_habilidades_tecnicas',
  'prof_disponibilidad_suplencias_horas',
  'dt_banco_drills_tareas',
  'dt_seguimiento_individual_idp',
  'prof_guardia_material_campo',
  'esp_arqueros_sesiones_reactivos',
  'esp_puestos_clinicas_tecnicas',
  'end_running_ritmos_series',
  'end_ciclismo_peloton_mecanica',
  'nau_flota_botes_guarderia',
  'nau_mareas_viento_regatas',
  'prec_golf_tees_handicap',
  'prec_hipica_arco_lineas',
  'arb_designaciones_aranceles',
  'arb_mesas_planillas_var',
  'med_streaming_camaras_tacticas',
  'med_fotografia_archivo_derechos',
  'prev_podologia_plantillas_pisada',
  'prev_odontologia_cardio_screening',
  'soc_padrinos_becas_solidarias',
  'soc_ropero_solidario_barrio',
  'evt_alquiler_salones_quinchos',
  'evt_concesiones_sponsors_stands',
  'pat_vitalicios_subcomisiones_penas',
  'pat_museo_trofeos_archivo',
  ...ECOSYSTEM_20_MODULE_IDS,
  ...MEMBER_ECOSYSTEM_MODULE_IDS,
  ...SPORTPRO_NEW_20_MODULE_IDS,
] as const;

export const SportProExpansionModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const { activeInstitution, user } = useSportPro();
  const scopeKey = `${activeInstitution.id}_${user?.uid || 'guest'}`;

  return (
    <div key={`${moduleId}_${scopeKey}`}>
      {moduleId === 'autorizaciones_viajes' && <AutorizacionesViajesView scopeKey={scopeKey} />}
      {moduleId === 'pizarra_cargas_rpe' && <PizarraCargasRpeView scopeKey={scopeKey} />}
      {moduleId === 'planillero_vivo_actas' && <PlanilleroVivoActasView scopeKey={scopeKey} />}
      {moduleId === 'banco_pruebas_fisicas' && <BancoPruebasFisicasView scopeKey={scopeKey} />}
      {moduleId === 'control_vestuarios_botiquin' && <ControlVestuariosBotiquinView scopeKey={scopeKey} />}
      {moduleId === 'cuotas_planes_cobros' && <CuotasPlanesCobrosView scopeKey={scopeKey} />}
      {moduleId === 'protocolo_lluvia_canchas' && <ProtocoloLluviaCanchasView scopeKey={scopeKey} />}
      {moduleId === 'banco_videos_analisis' && <BancoVideosAnalisisView scopeKey={scopeKey} />}
      {moduleId === 'torneo_goleadores_tablas' && <TorneoGoleadoresTablasView scopeKey={scopeKey} />}
      {moduleId === 'control_hidratacion_peso' && <ControlHidratacionPesoView scopeKey={scopeKey} />}
      {moduleId === 'caja_chica_buffet_turnos' && <CajaChicaBuffetTurnosView scopeKey={scopeKey} />}
      {moduleId === 'sala_prensa_partidos' && <SalaPrensaPartidosView scopeKey={scopeKey} />}
      {moduleId === 'academia_escuelas_formativas' && <AcademiaEscuelasView scopeKey={scopeKey} />}
      {moduleId === 'academia_boletines_progreso' && <AcademiaBoletinesView scopeKey={scopeKey} />}
      {moduleId === 'academia_niveles_educativos' && <AcademiaNivelesEducativosView scopeKey={scopeKey} />}
      {moduleId === 'academia_certificaciones_docentes' && <AcademiaCertificacionesDocentesView scopeKey={scopeKey} />}
      {moduleId === 'logistica_flota_traslados' && <LogisticaFlotaView scopeKey={scopeKey} />}
      {moduleId === 'logistica_hospedajes_utileria' && <LogisticaHospedajesView scopeKey={scopeKey} />}
      {moduleId === 'esports_rosters_scrims' && <EsportsRostersView scopeKey={scopeKey} />}
      {moduleId === 'innovacion_sensores_iot' && <InnovacionSensoresView scopeKey={scopeKey} />}
      {moduleId === 'legales_cumplimiento_etica' && <LegalesCumplimientoView scopeKey={scopeKey} />}
      {moduleId === 'sostenibilidad_club_verde' && <SostenibilidadClubVerdeView scopeKey={scopeKey} />}
      {moduleId === 'acuatico_escuela_carriles' && <AcuaticoEscuelaCarrilesView scopeKey={scopeKey} />}
      {moduleId === 'acuatico_seguridad_agua' && <AcuaticoSeguridadAguaView scopeKey={scopeKey} />}
      {moduleId === 'acuatico_torneos_aguas' && <AcuaticoTorneosAguasView scopeKey={scopeKey} />}
      {moduleId === 'combate_grados_tatami' && <CombateGradosTatamiView scopeKey={scopeKey} />}
      {moduleId === 'combate_sparring_pesaje' && <CombateSparringPesajeView scopeKey={scopeKey} />}
      {moduleId === 'arte_talleres_ensayos' && <ArteTalleresEnsayosView scopeKey={scopeKey} />}
      {moduleId === 'arte_muestras_jurados' && <ArteMuestrasJuradosView scopeKey={scopeKey} />}
      {moduleId === 'colonias_grupos_turnos' && <ColoniasGruposTurnosView scopeKey={scopeKey} />}
      {moduleId === 'colonias_campamentos_rutas' && <ColoniasCampamentosRutasView scopeKey={scopeKey} />}
      {moduleId === 'comedor_menus_alergias' && <ComedorMenusAlergiasView scopeKey={scopeKey} />}
      {moduleId === 'comedor_cocina_viandas' && <ComedorCocinaViandasView scopeKey={scopeKey} />}
      {moduleId === 'boutique_clases_camas' && <BoutiqueClasesCamasView scopeKey={scopeKey} />}
      {moduleId === 'boutique_programas_especiales' && <BoutiqueProgramasEspecialesView scopeKey={scopeKey} />}
      {moduleId === 'bienestar_cabinas_terapias' && <BienestarCabinasTerapiasView scopeKey={scopeKey} />}
      {moduleId === 'bienestar_corporativo_pausas' && <BienestarCorporativoPausasView scopeKey={scopeKey} />}
      {moduleId === 'publico_polideportivos_programas' && <PublicoPolideportivosProgramasView scopeKey={scopeKey} />}
      {moduleId === 'publico_subsidios_transparencia' && <PublicoSubsidiosTransparenciaView scopeKey={scopeKey} />}
      {moduleId === 'raqueta_reservas_escaleras' && <RaquetaReservasEscalerasView scopeKey={scopeKey} />}
      {moduleId === 'raqueta_encordado_proshop' && <RaquetaEncordadoProshopView scopeKey={scopeKey} />}
      {moduleId === 'adaptado_clasificacion_apoyos' && <AdaptadoClasificacionApoyosView scopeKey={scopeKey} />}
      {moduleId === 'adaptado_equipamiento_accesibilidad' && <AdaptadoEquipamientoAccesibilidadView scopeKey={scopeKey} />}
      {moduleId === 'federacion_afiliaciones_clubes' && <FederacionAfiliacionesClubesView scopeKey={scopeKey} />}
      {moduleId === 'federacion_calendario_selecciones' && <FederacionCalendarioSeleccionesView scopeKey={scopeKey} />}
      {moduleId === 'residencia_pension_juvenil' && <ResidenciaPensionJuvenilView scopeKey={scopeKey} />}
      {moduleId === 'turismo_pretemporadas_stages' && <TurismoPretemporadasStagesView scopeKey={scopeKey} />}
      {moduleId === 'marketing_campanas_captacion' && <MarketingCampanasCaptacionView scopeKey={scopeKey} />}
      {moduleId === 'marketing_hospitality_palcos' && <MarketingHospitalityPalcosView scopeKey={scopeKey} />}
      {moduleId === 'infra_obras_proyectos' && <InfraObrasProyectosView scopeKey={scopeKey} />}
      {moduleId === 'infra_energia_climatizacion' && <InfraEnergiaClimatizacionView scopeKey={scopeKey} />}
      {moduleId === 'infra_control_accesos_cctv' && <InfraControlAccesosCctvView scopeKey={scopeKey} />}
      {moduleId === 'dt_pizarra_convocatoria_titulares' && <DtPizarraConvocatoriaTitularesView scopeKey={scopeKey} />}
      {moduleId === 'dt_charlas_vestuario_objetivos' && <DtCharlasVestuarioObjetivosView scopeKey={scopeKey} />}
      {moduleId === 'dt_reuniones_staff_microciclos' && <DtReunionesStaffMicrociclosView scopeKey={scopeKey} />}
      {moduleId === 'dt_estrategia_cambios_rivales' && <DtEstrategiaCambiosRivalesView scopeKey={scopeKey} />}
      {moduleId === 'prof_diario_clases_grupos' && <ProfDiarioClasesGruposView scopeKey={scopeKey} />}
      {moduleId === 'prof_rubricas_habilidades_tecnicas' && <ProfRubricasHabilidadesTecnicasView scopeKey={scopeKey} />}
      {moduleId === 'prof_disponibilidad_suplencias_horas' && <ProfDisponibilidadSuplenciasHorasView scopeKey={scopeKey} />}
      {moduleId === 'dt_banco_drills_tareas' && <DtBancoDrillsTareasView scopeKey={scopeKey} />}
      {moduleId === 'dt_seguimiento_individual_idp' && <DtSeguimientoIndividualIdpView scopeKey={scopeKey} />}
      {moduleId === 'prof_guardia_material_campo' && <ProfGuardiaMaterialCampoView scopeKey={scopeKey} />}
      {moduleId === 'esp_arqueros_sesiones_reactivos' && <EspArquerosSesionesReactivosView scopeKey={scopeKey} />}
      {moduleId === 'esp_puestos_clinicas_tecnicas' && <EspPuestosClinicasTecnicasView scopeKey={scopeKey} />}
      {moduleId === 'end_running_ritmos_series' && <EndRunningRitmosSeriesView scopeKey={scopeKey} />}
      {moduleId === 'end_ciclismo_peloton_mecanica' && <EndCiclismoPelotonMecanicaView scopeKey={scopeKey} />}
      {moduleId === 'nau_flota_botes_guarderia' && <NauFlotaBotesGuarderiaView scopeKey={scopeKey} />}
      {moduleId === 'nau_mareas_viento_regatas' && <NauMareasVientoRegatasView scopeKey={scopeKey} />}
      {moduleId === 'prec_golf_tees_handicap' && <PrecGolfTeesHandicapView scopeKey={scopeKey} />}
      {moduleId === 'prec_hipica_arco_lineas' && <PrecHipicaArcoLineasView scopeKey={scopeKey} />}
      {moduleId === 'arb_designaciones_aranceles' && <ArbDesignacionesArancelesView scopeKey={scopeKey} />}
      {moduleId === 'arb_mesas_planillas_var' && <ArbMesasPlanillasVarView scopeKey={scopeKey} />}
      {moduleId === 'med_streaming_camaras_tacticas' && <MedStreamingCamarasTacticasView scopeKey={scopeKey} />}
      {moduleId === 'med_fotografia_archivo_derechos' && <MedFotografiaArchivoDerechosView scopeKey={scopeKey} />}
      {moduleId === 'prev_podologia_plantillas_pisada' && <PrevPodologiaPlantillasPisadaView scopeKey={scopeKey} />}
      {moduleId === 'prev_odontologia_cardio_screening' && <PrevOdontologiaCardioScreeningView scopeKey={scopeKey} />}
      {moduleId === 'soc_padrinos_becas_solidarias' && <SocPadrinosBecasSolidariasView scopeKey={scopeKey} />}
      {moduleId === 'soc_ropero_solidario_barrio' && <SocRoperoSolidarioBarrioView scopeKey={scopeKey} />}
      {moduleId === 'evt_alquiler_salones_quinchos' && <EvtAlquilerSalonesQuinchosView scopeKey={scopeKey} />}
      {moduleId === 'evt_concesiones_sponsors_stands' && <EvtConcesionesSponsorsStandsView scopeKey={scopeKey} />}
      {moduleId === 'pat_vitalicios_subcomisiones_penas' && <PatVitaliciosSubcomisionesPenasView scopeKey={scopeKey} />}
      {moduleId === 'pat_museo_trofeos_archivo' && <PatMuseoTrofeosArchivoView scopeKey={scopeKey} />}
      {ECOSYSTEM_20_MODULE_IDS.includes(moduleId) && (
        <SportsEcosystem20ModuleView moduleId={moduleId} scopeKey={scopeKey} />
      )}
      {MEMBER_ECOSYSTEM_MODULE_IDS.includes(moduleId) && (
        <MemberSelfServiceModuleView moduleId={moduleId} scopeKey={scopeKey} />
      )}
      {SPORTPRO_NEW_20_MODULE_IDS.includes(moduleId) && (
        <SportPro20NewAreasModuleView moduleId={moduleId} scopeKey={scopeKey} />
      )}
    </div>
  );
};
