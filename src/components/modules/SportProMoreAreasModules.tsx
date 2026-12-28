// Re-exportación limpia de las 62 interfaces especializadas por dominio operativo.
// Cada módulo posee su propia UI interactiva única, herramientas específicas y persistencia local.

export {
  AcademiaNivelesEducativosView,
  AcademiaCertificacionesDocentesView,
  AcuaticoEscuelaCarrilesView,
  AcuaticoSeguridadAguaView,
  AcuaticoTorneosAguasView,
  CombateGradosTatamiView,
  CombateSparringPesajeView,
  ArteTalleresEnsayosView,
  ArteMuestrasJuradosView,
} from './domains/DomainAquaticCombatArtModules';

export {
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
} from './domains/DomainColonyFoodBoutiqueSpaModules';

export {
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
} from './domains/DomainRacketAdaptedFedTourismModules';

export {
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
} from './domains/DomainInfraDtCoachModules';

export {
  EspArquerosSesionesReactivosView,
  EspPuestosClinicasTecnicasView,
  EndRunningRitmosSeriesView,
  EndCiclismoPelotonMecanicaView,
  NauFlotaBotesGuarderiaView,
  NauMareasVientoRegatasView,
  PrecGolfTeesHandicapView,
  PrecHipicaArcoLineasView,
} from './domains/DomainSpecialistsEnduranceNauticaPrecisionModules';

export {
  ArbDesignacionesArancelesView,
  ArbMesasPlanillasVarView,
  MedStreamingCamarasTacticasView,
  MedFotografiaArchivoDerechosView,
  PrevPodologiaPlantillasPisadaView,
  PrevOdontologiaCardioScreeningView,
} from './domains/DomainRefereesBroadcastMedicalModules';

export {
  SocPadrinosBecasSolidariasView,
  SocRoperoSolidarioBarrioView,
  EvtAlquilerSalonesQuinchosView,
  EvtConcesionesSponsorsStandsView,
  PatVitaliciosSubcomisionesPenasView,
  PatMuseoTrofeosArchivoView,
} from './domains/DomainSocialEventsPatrimonyModules';
