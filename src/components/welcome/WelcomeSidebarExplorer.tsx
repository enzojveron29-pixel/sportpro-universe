import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Building2,
  Bus,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Compass,
  Cpu,
  Crosshair,
  Dumbbell,
  Eye,
  EyeOff,
  Filter,
  Flag,
  Flower2,
  Gavel,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Landmark,
  Layers,
  Lock,
  Megaphone,
  MessageSquare,
  Music,
  NotebookPen,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Swords,
  Target,
  Tent,
  TrendingUp,
  Trophy,
  Tv,
  Unlock,
  Users,
  Utensils,
  Wallet,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react';
import type { SportProRole, SystemArea, SystemModule } from '../../types/sportpro';
import {
  ALL_PLATFORM_FUNCTIONS,
  ALL_ROLES,
  ATHLONIX_ORG_PROFILES,
  ATHLONIX_SECTORS,
  FUNCTIONS_BY_MODULE_ID,
  FUNCTIONS_COUNT_BY_AREA_ID,
  ROLE_GROUPS,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
  evaluateFunctionForSelection,
  evaluateModuleForSelection,
  type AthlonixOrgProfile,
  type AthlonixSectorId,
  type NormalizedModuleFunction,
} from './welcomeCatalogExplorer';
import { AREA_ENRICHMENTS } from './welcomeData';
import { getPrincipalAreaForAreaId, PRINCIPAL_AREAS } from '../../lib/platformHierarchy';
import {
  formatPrincipalAreaOptionLabel,
  PRINCIPAL_AREA_SORT_OPTIONS,
  type PrincipalAreaSortMode,
  sortPrincipalAreas,
  sortSubareasByPrincipalOrder,
  usePrincipalAreaSort,
} from '../../lib/principalAreaSort';

const AREA_ICONS: Record<string, React.ReactNode> = {
  area_superadmin: <ShieldAlert className="w-4 h-4" />,
  area_inicio: <Cpu className="w-4 h-4" />,
  area_operacion: <CalendarCheck className="w-4 h-4" />,
  area_personas: <Users className="w-4 h-4" />,
  area_entrenamiento: <Activity className="w-4 h-4" />,
  area_competicion: <Trophy className="w-4 h-4" />,
  area_salud: <HeartPulse className="w-4 h-4" />,
  area_instalaciones: <Dumbbell className="w-4 h-4" />,
  area_finanzas: <Wallet className="w-4 h-4" />,
  area_comunidad: <MessageSquare className="w-4 h-4" />,
  area_analitica: <BarChart3 className="w-4 h-4" />,
  area_herramientas: <Wrench className="w-4 h-4" />,
  area_sistema: <Settings className="w-4 h-4" />,
  area_academia: <GraduationCap className="w-4 h-4" />,
  area_logistica_viajes: <Bus className="w-4 h-4" />,
  area_esports_innovacion: <Zap className="w-4 h-4" />,
  area_legales_sostenibilidad: <Sprout className="w-4 h-4" />,
  area_acuaticos: <Waves className="w-4 h-4" />,
  area_combate_marciales: <Swords className="w-4 h-4" />,
  area_arte_cultura: <Music className="w-4 h-4" />,
  area_colonias_aire_libre: <Tent className="w-4 h-4" />,
  area_comedores_gastronomia: <Utensils className="w-4 h-4" />,
  area_boutique_fitness: <Flower2 className="w-4 h-4" />,
  area_bienestar_spa: <HeartPulse className="w-4 h-4" />,
  area_gestion_publica: <Landmark className="w-4 h-4" />,
  area_raqueta_canchas: <Target className="w-4 h-4" />,
  area_deporte_adaptado: <HeartHandshake className="w-4 h-4" />,
  area_federaciones_ligas: <Flag className="w-4 h-4" />,
  area_turismo_residencias: <Compass className="w-4 h-4" />,
  area_marketing_socios: <Megaphone className="w-4 h-4" />,
  area_infraestructura_seguridad: <Wrench className="w-4 h-4" />,
  area_cuerpo_tecnico_dt: <ClipboardList className="w-4 h-4" />,
  area_pedagogia_profesores: <BookOpen className="w-4 h-4" />,
  area_taller_tecnico_dt: <NotebookPen className="w-4 h-4" />,
  area_arqueros_especialistas: <Shield className="w-4 h-4" />,
  area_running_ciclismo_triatlon: <TrendingUp className="w-4 h-4" />,
  area_nautica_remo_vela: <Waves className="w-4 h-4" />,
  area_golf_hipica_precision: <Crosshair className="w-4 h-4" />,
  area_arbitraje_mesas_reglamentos: <Gavel className="w-4 h-4" />,
  area_audiovisual_broadcast_club: <Tv className="w-4 h-4" />,
  area_odontologia_podologia_preventiva: <Stethoscope className="w-4 h-4" />,
  area_becas_patronato_social: <HeartHandshake className="w-4 h-4" />,
  area_eventos_concesiones_ferias: <Building2 className="w-4 h-4" />,
  area_patrimonio_museo_socios_vitalicios: <Trophy className="w-4 h-4" />,
  area_deportes_motor_karting: <Zap className="w-4 h-4" />,
  area_escalada_montana_boulder: <Compass className="w-4 h-4" />,
  area_patinaje_hockey_ruedas: <TrendingUp className="w-4 h-4" />,
  area_gimnasia_acrobatica_trampolin: <Activity className="w-4 h-4" />,
  area_crossfit_halterofilia_strongman: <Dumbbell className="w-4 h-4" />,
  area_esgrima_tiro_olimpico: <Swords className="w-4 h-4" />,
  area_voleibol_beach_voley: <Target className="w-4 h-4" />,
  area_rugby_scrum_contacto: <ShieldCheck className="w-4 h-4" />,
  area_hockey_cesped_sintetico: <Waves className="w-4 h-4" />,
  area_basquet_formacion_shooting: <Trophy className="w-4 h-4" />,
  area_boxeo_olimpico_ring: <Shield className="w-4 h-4" />,
  area_tenis_mesa_badminton_pickleball: <Crosshair className="w-4 h-4" />,
  area_psicopedagogia_coaching_mental: <BookOpen className="w-4 h-4" />,
  area_relaciones_familia_comisiones: <Users className="w-4 h-4" />,
  area_turf_cesped_agronomia: <Sprout className="w-4 h-4" />,
  area_kiosco_indumentaria_merch_pro: <Building2 className="w-4 h-4" />,
  area_empleabilidad_pasantias_egresados: <GraduationCap className="w-4 h-4" />,
  area_compras_licitaciones_patrimonio: <Gavel className="w-4 h-4" />,
  area_protocolo_ceremonial_diplomacia: <Flag className="w-4 h-4" />,
  area_datos_abiertos_calidad_iso: <BarChart3 className="w-4 h-4" />,
  area_mi_progreso_fuerza_marca: <TrendingUp className="w-4 h-4" />,
  area_mi_membresia_cuotas_pases: <Wallet className="w-4 h-4" />,
  area_mis_reservas_agenda_personal: <CalendarCheck className="w-4 h-4" />,
  area_estudiante_estudio_examenes: <GraduationCap className="w-4 h-4" />,
  area_mi_salud_descanso_chequeos: <HeartPulse className="w-4 h-4" />,
  area_mi_nutricion_agua_viandas: <Utensils className="w-4 h-4" />,
  area_mi_rutina_casa_viaje: <Activity className="w-4 h-4" />,
  area_comunidad_desafios_amigos: <Trophy className="w-4 h-4" />,
  area_beneficios_descuentos_comercios: <Zap className="w-4 h-4" />,
  area_mi_equipamiento_calzado_raqueta: <Wrench className="w-4 h-4" />,
  area_primeros_pasos_induccion_socio: <Compass className="w-4 h-4" />,
  area_autoservicio_tramites_sugerencias: <MessageSquare className="w-4 h-4" />,
  area_mis_partidos_highlights_carnet: <Target className="w-4 h-4" />,
  area_educacion_financiera_becas_alumno: <BookOpen className="w-4 h-4" />,
  area_seguridad_personal_retiro_seguro: <ShieldCheck className="w-4 h-4" />,
  area_accesibilidad_idiomas_lectura: <Settings className="w-4 h-4" />,
};

export interface WelcomeSidebarExplorerProps {
  onOpenLogin: () => void;
  onInspectArea?: (area: SystemArea) => void;
}

const INITIAL_VISIBLE_FN_LIMIT = 18;

export const WelcomeSidebarExplorer: React.FC<WelcomeSidebarExplorerProps> = ({
  onOpenLogin,
  onInspectArea,
}) => {
  // Default: 'all_unfiltered' so EVERYTHING (even role/institution hidden modules & functions) appears immediately
  const [visibilityMode, setVisibilityMode] = useState<'all_unfiltered' | 'simulate_live'>(
    'all_unfiltered'
  );
  const [selectedSector, setSelectedSector] = useState<AthlonixSectorId | 'ALL_SECTORS'>(
    'ALL_SECTORS'
  );
  const [selectedOrgCode, setSelectedOrgCode] = useState<string>('ALL_PROFILES');
  const [selectedRole, setSelectedRole] = useState<SportProRole | 'ALL_AUDIT'>('ALL_AUDIT');
  const [selectedPrincipalAreaId, setSelectedPrincipalAreaId] = useState<string>('ALL');
  const [selectedAreaId, setSelectedAreaId] = useState<string>(SYSTEM_AREAS[1]?.id || 'area_inicio');
  const [searchAllAreas, setSearchAllAreas] = useState<boolean>(false);
  const [onlyRestricted, setOnlyRestricted] = useState<boolean>(false);
  const [onlyRecommendedSector, setOnlyRecommendedSector] = useState<boolean>(false);
  const [query, setQuery] = useState<string>('');
  const [expandedModuleIds, setExpandedModuleIds] = useState<Record<string, boolean>>({});
  const [showAllFnsByModule, setShowAllFnsByModule] = useState<Record<string, boolean>>({});

  const sectorOrgProfiles = useMemo(() => {
    if (selectedSector === 'ALL_SECTORS') return ATHLONIX_ORG_PROFILES;
    return ATHLONIX_ORG_PROFILES.filter((o) => o.sectorId === selectedSector);
  }, [selectedSector]);

  const activeOrgProfile: AthlonixOrgProfile | null = useMemo(() => {
    if (selectedOrgCode === 'ALL_PROFILES') return null;
    return ATHLONIX_ORG_PROFILES.find((o) => o.code === selectedOrgCode) ?? null;
  }, [selectedOrgCode]);

  const effectiveSector: AthlonixSectorId | 'ALL_SECTORS' =
    activeOrgProfile?.sectorId ?? selectedSector;

  const activeSectorMeta = useMemo(
    () => ATHLONIX_SECTORS.find((s) => s.id === effectiveSector) ?? null,
    [effectiveSector]
  );

  const qNormalized = query.trim().toLowerCase();

  // Evaluate every module across all 13 areas with full permission + institution metadata
  const evaluatedModules = useMemo(() => {
    const areaById = new Map<string, SystemArea>(SYSTEM_AREAS.map((a) => [a.id, a]));
    return SYSTEM_MODULES.map((mod) => {
      const area = areaById.get(mod.areaId);
      const perm = evaluateModuleForSelection(
        mod,
        area,
        selectedRole,
        effectiveSector,
        activeOrgProfile
      );
      const rawFns = FUNCTIONS_BY_MODULE_ID[mod.id] ?? [];
      const matchingFns = rawFns.filter((fn) => {
        const fnPerm = evaluateFunctionForSelection(
          fn,
          selectedRole,
          effectiveSector,
          activeOrgProfile
        );

        if (visibilityMode === 'simulate_live' && !fnPerm.visibleForRole) {
          return false;
        }
        if (onlyRestricted && fnPerm.visibleForRole && fnPerm.matchesInstitutionSector) {
          return false;
        }
        if (onlyRecommendedSector && !fnPerm.matchesInstitutionSector) {
          return false;
        }
        if (!qNormalized) return true;
        return (
          fn.code.toLowerCase().includes(qNormalized) ||
          fn.stageCode.toLowerCase().includes(qNormalized) ||
          fn.title.toLowerCase().includes(qNormalized) ||
          fn.description.toLowerCase().includes(qNormalized) ||
          fn.categoryTitle.toLowerCase().includes(qNormalized) ||
          (fn.hostSubSection && fn.hostSubSection.toLowerCase().includes(qNormalized))
        );
      });

      const moduleTextMatches =
        !qNormalized ||
        mod.title.toLowerCase().includes(qNormalized) ||
        mod.shortTitle.toLowerCase().includes(qNormalized) ||
        mod.description.toLowerCase().includes(qNormalized) ||
        mod.keywords.some((k) => k.toLowerCase().includes(qNormalized)) ||
        Boolean(area && area.name.toLowerCase().includes(qNormalized));

      // Include module if:
      // - In simulate_live, module itself is allowed in sidebar
      // - In onlyRestricted, module itself is restricted OR has restricted internal functions
      // - In onlyRecommendedSector, module is recommended OR has sector functions
      // - Query matches module OR matches internal functions
      const passesVisibility =
        visibilityMode === 'all_unfiltered' || perm.visibleInLiveSidebar;
      const passesRestrictedFilter =
        !onlyRestricted ||
        !perm.visibleInLiveSidebar ||
        perm.visibilityStatus !== 'enabled' ||
        matchingFns.length > 0;
      const passesSectorFilter =
        !onlyRecommendedSector ||
        perm.recommendedForInstitution ||
        (rawFns.length > 0 && matchingFns.length > 0);
      const passesQuery = !qNormalized || moduleTextMatches || matchingFns.length > 0;

      const visible =
        passesVisibility && passesRestrictedFilter && passesSectorFilter && passesQuery;

      const displayFns =
        qNormalized && !moduleTextMatches ? matchingFns : onlyRestricted ? matchingFns : rawFns.filter((fn) => {
          const fnPerm = evaluateFunctionForSelection(
            fn,
            selectedRole,
            effectiveSector,
            activeOrgProfile
          );
          if (visibilityMode === 'simulate_live' && !fnPerm.visibleForRole) return false;
          if (onlyRecommendedSector && !fnPerm.matchesInstitutionSector) return false;
          return true;
        });

      return {
        mod,
        area,
        perm,
        totalRawFns: rawFns.length,
        displayFns,
        matchedFnByQueryCount: qNormalized ? matchingFns.length : 0,
        visible,
      };
    });
  }, [
    selectedRole,
    effectiveSector,
    activeOrgProfile,
    visibilityMode,
    onlyRestricted,
    onlyRecommendedSector,
    qNormalized,
  ]);

  const {
    sortMode: principalSortMode,
    setSortMode: setPrincipalSortMode,
    usage: principalUsage,
  } = usePrincipalAreaSort();

  const sortedPrincipalAreas = useMemo(
    () => sortPrincipalAreas(PRINCIPAL_AREAS, principalSortMode, principalUsage),
    [principalSortMode, principalUsage]
  );

  const areaSidebarRows = useMemo(() => {
    const activePa =
      selectedPrincipalAreaId === 'ALL'
        ? null
        : sortedPrincipalAreas.find((p) => p.id === selectedPrincipalAreaId) ?? null;
    const subFilterSet = activePa ? new Set(activePa.subareaIds) : null;
    const orderedAreas = sortSubareasByPrincipalOrder(
      SYSTEM_AREAS.filter((area) => !subFilterSet || subFilterSet.has(area.id)),
      sortedPrincipalAreas,
      principalSortMode
    );

    return orderedAreas.map((area) => {
      const areaModsAll = evaluatedModules.filter((em) => em.mod.areaId === area.id);
      const areaModsVisible = areaModsAll.filter((em) => em.visible);
      const allowedCount = areaModsAll.filter((em) => em.perm.visibleInLiveSidebar).length;
      const hiddenCount = areaModsAll.length - allowedCount;
      const totalFns = FUNCTIONS_COUNT_BY_AREA_ID[area.id] ?? 0;
      const recommendedCount = areaModsAll.filter(
        (em) => em.perm.recommendedForInstitution
      ).length;

      return {
        area,
        totalMods: areaModsAll.length,
        visibleModsCount: areaModsVisible.length,
        allowedCount,
        hiddenCount,
        totalFns,
        recommendedCount,
      };
    });
  }, [evaluatedModules, selectedPrincipalAreaId, sortedPrincipalAreas, principalSortMode]);

  const activeArea = useMemo(
    () => SYSTEM_AREAS.find((a) => a.id === selectedAreaId) ?? SYSTEM_AREAS[0],
    [selectedAreaId]
  );

  const displayedModules = useMemo(() => {
    if (searchAllAreas || qNormalized) {
      return evaluatedModules.filter((em) => em.visible);
    }
    return evaluatedModules.filter(
      (em) => em.visible && em.mod.areaId === activeArea.id
    );
  }, [evaluatedModules, searchAllAreas, qNormalized, activeArea.id]);

  const totalStats = useMemo(() => {
    const visibleModCount = evaluatedModules.filter((em) => em.visible).length;
    const liveAllowedMods = evaluatedModules.filter(
      (em) => em.perm.visibleInLiveSidebar
    ).length;
    const hiddenByPermissionMods = SYSTEM_MODULES.length - liveAllowedMods;
    const displayedFnsCount = displayedModules.reduce(
      (sum, em) => sum + em.displayFns.length,
      0
    );
    return {
      visibleModCount,
      liveAllowedMods,
      hiddenByPermissionMods,
      displayedFnsCount,
    };
  }, [evaluatedModules, displayedModules]);

  const toggleModuleExpand = (modId: string) => {
    setExpandedModuleIds((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const handleSectorChange = (nextSector: AthlonixSectorId | 'ALL_SECTORS') => {
    setSelectedSector(nextSector);
    setSelectedOrgCode('ALL_PROFILES');
  };

  const handleOrgProfileChange = (nextCode: string) => {
    setSelectedOrgCode(nextCode);
    if (nextCode !== 'ALL_PROFILES') {
      const found = ATHLONIX_ORG_PROFILES.find((o) => o.code === nextCode);
      if (found) setSelectedSector(found.sectorId);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0E121B] shadow-2xl overflow-hidden">
      {/* ================================================================
          CONSOLA SUPERIOR DE PERMISOS, INSTITUCIÓN Y BÚSQUEDA
         ================================================================ */}
      <div className="p-5 sm:p-6 bg-[#121722] border-b border-white/10 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-rose-400">
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>MAPA COMPLETO: SIDEBAR → ÁREAS → MÓDULOS → FUNCIONES INTERNAS</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-3xl">
              Explorá las <strong className="text-white">{SYSTEM_AREAS.length} áreas del Sidebar</strong>, los{' '}
              <strong className="text-white">{SYSTEM_MODULES.length} módulos</strong> y las{' '}
              <strong className="text-white">{ALL_PLATFORM_FUNCTIONS.length.toLocaleString('es-AR')} funciones reales</strong>{' '}
              (capacidades por rubro + 360 gestiones universales), incluidas las que habitualmente permanecen ocultas según rol o tipo de institución.
            </p>
          </div>

          {/* Toggle principal: Ver TODO sin restricciones vs Simular Sidebar Real */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setVisibilityMode('all_unfiltered')}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                visibilityMode === 'all_unfiltered'
                  ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white border border-rose-400/50 shadow-sm'
                  : 'bg-[#0B0E14] text-slate-400 border border-white/10 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ver TODAS (incluye ocultas)</span>
            </button>
            <button
              type="button"
              onClick={() => setVisibilityMode('simulate_live')}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                visibilityMode === 'simulate_live'
                  ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white border border-rose-400/50 shadow-sm'
                  : 'bg-[#0B0E14] text-slate-400 border border-white/10 hover:text-white'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Simular Sidebar por permiso</span>
            </button>
          </div>
        </div>

        {/* Selectores reales de Institución, Perfil AX-01, Rol y Búsqueda */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Sector Institucional */}
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              <span>Sector de Institución ({ATHLONIX_SECTORS.length})</span>
            </span>
            <select
              value={selectedSector}
              onChange={(e) =>
                handleSectorChange(e.target.value as AthlonixSectorId | 'ALL_SECTORS')
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 focus:border-rose-500 text-xs text-white"
            >
              <option value="ALL_SECTORS">Todos los sectores (Vista integral)</option>
              {ATHLONIX_SECTORS.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
          </label>

          {/* Perfil específico */}
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              <span>Tipo de Institución ({sectorOrgProfiles.length})</span>
            </span>
            <select
              value={selectedOrgCode}
              onChange={(e) => handleOrgProfileChange(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 focus:border-rose-500 text-xs text-white"
            >
              <option value="ALL_PROFILES">
                {selectedSector === 'ALL_SECTORS'
                  ? 'Sin restricción por tipo (todos los 100)'
                  : `Todos los tipos del sector (${sectorOrgProfiles.length})`}
              </option>
              {sectorOrgProfiles.map((org) => (
                <option key={org.code} value={org.code}>
                  {org.title}
                </option>
              ))}
            </select>
          </label>

          {/* Rol Base */}
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              <span>Simular Permiso de Rol ({ALL_ROLES.length})</span>
            </span>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as SportProRole | 'ALL_AUDIT')}
              className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 focus:border-rose-500 text-xs text-white"
            >
              <option value="ALL_AUDIT">Auditoría Completa (Mostrar todos los roles)</option>
              {ROLE_GROUPS.map((grp) => (
                <optgroup key={grp.group} label={grp.group}>
                  {grp.roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          {/* Buscador por función o módulo */}
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              <span>Buscar función o módulo</span>
            </span>
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ej: alergias, RTP, caja, QR..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 focus:border-rose-500 text-xs text-white placeholder:text-slate-500"
              />
            </div>
          </label>
        </div>

        {/* Barra de resumen contextual de permisos + filtros rápidos */}
        <div className="pt-3 border-t border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400">
            <span className="text-white font-semibold">
              {selectedRole === 'ALL_AUDIT' ? 'Vista Auditoría Total' : `Rol: ${selectedRole}`}
            </span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>
              <strong className="text-white spw-mono">{totalStats.liveAllowedMods}</strong>/{SYSTEM_MODULES.length} módulos visibles en sidebar real
            </span>
            {totalStats.hiddenByPermissionMods > 0 && (
              <>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-rose-400 font-medium">
                  {totalStats.hiddenByPermissionMods} módulos ocultos por permiso{' '}
                  {visibilityMode === 'all_unfiltered' ? '(expuestos aquí)' : '(filtrados)'}
                </span>
              </>
            )}
            {activeSectorMeta && (
              <>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span>
                  Rubro: <strong className="text-white">{activeOrgProfile?.title ?? activeSectorMeta.name}</strong>{' '}
                  ({activeOrgProfile?.branchTerm ?? activeSectorMeta.branchTerm} · {activeOrgProfile?.memberPlural ?? activeSectorMeta.memberPlural})
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyRestricted((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                onlyRestricted
                  ? 'bg-rose-950/60 text-white border border-rose-500/60'
                  : 'bg-[#0B0E14] text-slate-400 border border-white/10 hover:text-white'
              }`}
            >
              <Lock className="w-3 h-3 text-rose-400" aria-hidden="true" />
              <span>Solo ocultas / restringidas</span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyRecommendedSector((v) => !v)}
              disabled={effectiveSector === 'ALL_SECTORS'}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                effectiveSector === 'ALL_SECTORS'
                  ? 'bg-[#0B0E14]/50 text-slate-500 border border-white/5 cursor-not-allowed'
                  : onlyRecommendedSector
                  ? 'bg-rose-950/60 text-white border border-rose-500/60 cursor-pointer'
                  : 'bg-[#0B0E14] text-slate-400 border border-white/10 hover:text-white cursor-pointer'
              }`}
            >
              <Filter className="w-3 h-3 text-rose-400" aria-hidden="true" />
              <span>Prioritarias de esta institución</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchAllAreas((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                searchAllAreas
                  ? 'bg-rose-950/60 text-white border border-rose-500/60'
                  : 'bg-[#0B0E14] text-slate-400 border border-white/10 hover:text-white'
              }`}
            >
              {searchAllAreas
                ? 'Viendo todas las áreas juntas'
                : `Ver las ${SYSTEM_AREAS.length} áreas juntas`}
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================
          CUERPO PRINCIPAL 2 COLUMNAS: SIDEBAR DE 13 ÁREAS + MÓDULOS Y FUNCIONES
         ================================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[620px]">
        {/* COLUMNA IZQUIERDA: SIDEBAR REAL DE LAS 13 ÁREAS */}
        <aside
          aria-label="Áreas del Sidebar de SPORTPRO"
          className="lg:col-span-4 xl:col-span-3 bg-[#0B0E14] border-b lg:border-b-0 lg:border-r border-white/10 p-4 flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <div className="px-2 pb-2 border-b border-white/10 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-semibold tracking-wider text-white">
                {PRINCIPAL_AREAS.length} ÁREAS · {SYSTEM_AREAS.length} SUBÁREAS
              </span>
              <span className="spw-mono text-rose-400">{SYSTEM_MODULES.length} mód.</span>
            </div>

            <div className="space-y-1.5">
              <select
                aria-label="Filtrar subáreas por Área Principal"
                value={selectedPrincipalAreaId}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedPrincipalAreaId(next);
                  if (next !== 'ALL') {
                    const pa = sortedPrincipalAreas.find((p) => p.id === next);
                    if (pa && pa.subareaIds.length > 0 && !pa.subareaIds.includes(selectedAreaId)) {
                      setSelectedAreaId(pa.subareaIds[0]);
                    }
                  }
                }}
                className="w-full px-2.5 py-2 rounded-lg bg-[#121722] border border-white/10 text-[11px] font-semibold text-white focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                <option value="ALL">Todas las Áreas Principales ({sortedPrincipalAreas.length})</option>
                {sortedPrincipalAreas.map((pa) => (
                  <option key={pa.id} value={pa.id}>
                    {formatPrincipalAreaOptionLabel(pa, principalSortMode, principalUsage)}
                  </option>
                ))}
              </select>
              <select
                aria-label="Ordenar Áreas Principales"
                value={principalSortMode}
                onChange={(e) => setPrincipalSortMode(e.target.value as PrincipalAreaSortMode)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0d121d] border border-white/10 text-[10.5px] font-medium text-slate-300 focus:outline-none focus:border-rose-500 cursor-pointer"
              >
                {PRINCIPAL_AREA_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Ordenar: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
              {areaSidebarRows.map((row) => {
                const isSelected = !searchAllAreas && !qNormalized && row.area.id === activeArea.id;
                const areaBlockedForRole =
                  row.allowedCount === 0 || (row.area.superadminOnly && selectedRole !== 'ALL_AUDIT' && selectedRole !== 'Superadmin');

                if (visibilityMode === 'simulate_live' && row.visibleModsCount === 0) {
                  return null;
                }

                return (
                  <button
                    key={row.area.id}
                    type="button"
                    onClick={() => {
                      setSearchAllAreas(false);
                      setSelectedAreaId(row.area.id);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer border ${
                      isSelected
                        ? 'bg-gradient-to-r from-rose-500 to-rose-600 border-rose-400/50 text-white shadow-sm'
                        : 'bg-[#121722] border-white/[0.08] text-slate-400 hover:border-rose-500/45 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-black/25 text-white'
                            : 'bg-[#181F2E] border border-white/10 text-rose-400'
                        }`}
                      >
                        {AREA_ICONS[row.area.id] || <Cpu className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold truncate ${
                            isSelected ? 'text-white' : 'text-white/90'
                          }`}
                        >
                          {row.area.name}
                        </p>
                        <p
                          className={`text-[10px] truncate mt-0.5 ${
                            isSelected ? 'text-white/85' : 'text-slate-400'
                          }`}
                        >
                          {row.totalFns > 0
                            ? `${row.totalFns} funciones internas`
                            : `${row.totalMods} herramientas de área`}
                          {areaBlockedForRole ? ' · Oculta en rol actual' : ''}
                          {row.recommendedCount > 0 ? ` · ${row.recommendedCount} clave rubro` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {areaBlockedForRole && (
                        <Lock
                          className={`w-3 h-3 ${isSelected ? 'text-white' : 'text-rose-400'}`}
                          aria-label="Restringida según permisos"
                        />
                      )}
                      <span
                        className={`spw-mono text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                          isSelected
                            ? 'bg-black/30 text-white'
                            : 'bg-[#0B0E14] border border-white/10 text-slate-400'
                        }`}
                      >
                        {row.visibleModsCount}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2.5 text-[11px] text-slate-400">
            <p className="leading-relaxed">
              Los módulos con ícono de candado normalmente <strong className="text-white">no aparecen en la barra lateral</strong> del usuario si su rol o tipo de institución no los incluye.
            </p>
            <button
              type="button"
              onClick={onOpenLogin}
              className="spw-btn-primary w-full py-2.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Ingresar con mi rol real
            </button>
          </div>
        </aside>

        {/* COLUMNA DERECHA: MÓDULOS Y EXPANSOR DE FUNCIONES INTERNAS REALES */}
        <div className="lg:col-span-8 xl:col-span-9 p-5 sm:p-6 space-y-5 bg-[#0E121B] max-h-[820px] overflow-y-auto">
          {/* Cabecera del Área activa o Resultado Global */}
          <div className="rounded-xl p-4 sm:p-5 bg-gradient-to-r from-[#181F2E] via-[#121722] to-[#26141B] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-semibold text-rose-400">
                {searchAllAreas || qNormalized
                  ? `Resultados globales en las ${PRINCIPAL_AREAS.length} áreas y ${SYSTEM_AREAS.length} subáreas`
                  : `${getPrincipalAreaForAreaId(activeArea.id).title}${activeArea.superadminOnly ? ' · Exclusiva Superadmin' : ''}`}
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-white">
                {searchAllAreas || qNormalized
                  ? qNormalized
                    ? `Coincidencias para «${query}»`
                    : 'Catálogo completo de áreas, módulos y funciones'
                  : activeArea.name}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {searchAllAreas || qNormalized
                  ? `${displayedModules.length} módulos encontrados con ${totalStats.displayedFnsCount.toLocaleString('es-AR')} funciones internas vinculadas.`
                  : AREA_ENRICHMENTS[activeArea.id]?.purpose || activeArea.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!searchAllAreas && !qNormalized && onInspectArea && (
                <button
                  type="button"
                  onClick={() => onInspectArea(activeArea)}
                  className="spw-btn-secondary px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Resumen del área
                </button>
              )}
            </div>
          </div>

          {/* Lista de Módulos + Expansor de Funciones Internas */}
          {displayedModules.length === 0 ? (
            <div className="p-10 rounded-xl bg-[#121722] border border-white/10 text-center space-y-3">
              <p className="text-sm font-semibold text-white">
                No hay módulos o funciones que coincidan con los filtros activos.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setOnlyRestricted(false);
                  setOnlyRecommendedSector(false);
                  setVisibilityMode('all_unfiltered');
                }}
                className="spw-btn-secondary px-4 py-2 rounded-lg text-xs cursor-pointer"
              >
                Restablecer vista completa
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {displayedModules.map((entry) => {
                const { mod, area, perm, displayFns, matchedFnByQueryCount } = entry;
                const autoExpand =
                  Boolean(qNormalized && matchedFnByQueryCount > 0) ||
                  Boolean(expandedModuleIds[mod.id]);
                const showAllFns = Boolean(showAllFnsByModule[mod.id]);
                const fnsToRender: NormalizedModuleFunction[] = showAllFns
                  ? displayFns
                  : displayFns.slice(0, INITIAL_VISIBLE_FN_LIMIT);

                return (
                  <article
                    key={mod.id}
                    className={`rounded-xl border transition-colors ${
                      !perm.visibleInLiveSidebar
                        ? 'bg-[#121722]/90 border-rose-500/35'
                        : 'bg-[#121722] border-white/10 hover:border-rose-500/45'
                    }`}
                  >
                    <div className="p-4 sm:p-5 flex flex-col gap-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          {/* Metadata en texto plano con separadores · (cero píldoras apiladas) */}
                          <p className="text-[11px] font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-rose-400">
                              {area ? area.shortName : mod.areaId}
                            </span>
                            <span aria-hidden="true" className="text-white/25">·</span>
                            <span className="spw-mono text-white/75">{mod.id}</span>
                            {mod.studioCapable && (
                              <>
                                <span aria-hidden="true" className="text-white/25">·</span>
                                <span className="text-white">Modo Estudio</span>
                              </>
                            )}
                            {perm.recommendedForInstitution && (
                              <>
                                <span aria-hidden="true" className="text-white/25">·</span>
                                <span className="text-rose-400 font-semibold">
                                  Prioritario en esta institución
                                </span>
                              </>
                            )}
                          </p>

                          <h4 className="text-base font-bold text-white flex items-center gap-2">
                            {!perm.visibleInLiveSidebar ? (
                              <Lock className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                            ) : (
                              <Unlock className="w-4 h-4 text-white/75 shrink-0" aria-hidden="true" />
                            )}
                            <span>{mod.title}</span>
                          </h4>

                          <p className="text-xs text-slate-400 leading-relaxed">
                            {mod.description}
                          </p>
                        </div>

                        {displayFns.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleModuleExpand(mod.id)}
                            aria-expanded={autoExpand}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                              autoExpand
                                ? 'bg-rose-950/60 text-white border border-rose-500/60'
                                : 'bg-[#181F2E] text-white border border-white/10 hover:border-rose-500/50'
                            }`}
                          >
                            <span>
                              {autoExpand
                                ? `Ocultar funciones (${displayFns.length})`
                                : `Ver funciones internas (${displayFns.length})`}
                            </span>
                            {autoExpand ? (
                              <ChevronDown className="w-3.5 h-3.5 text-rose-400" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-rose-400" />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Pie de permisos y keywords del módulo */}
                      <div className="pt-2.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                        <span
                          className={
                            !perm.visibleInLiveSidebar
                              ? 'text-rose-400 font-medium'
                              : 'text-white/80'
                          }
                        >
                          {perm.reasonLabel}
                        </span>
                        <span className="text-slate-400 truncate">
                          Roles permitidos:{' '}
                          {mod.allowedRoles.length >= ALL_ROLES.length
                            ? 'Todos los 14 roles'
                            : mod.allowedRoles.join(', ')}
                        </span>
                      </div>
                    </div>

                    {/* Panel expandible: Funciones Reales AX-03..AX-20 y Gestiones Universales dentro del módulo */}
                    {autoExpand && displayFns.length > 0 && (
                      <div className="border-t border-white/10 bg-[#0B0E14] p-4 sm:p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <p className="font-semibold text-white">
                            Funciones internas dentro de «{mod.title}» ({displayFns.length})
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Se habilitan dentro del módulo según permisos de rol, edad y rubro institucional.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {fnsToRender.map((fn) => {
                            const fnPerm = evaluateFunctionForSelection(
                              fn,
                              selectedRole,
                              effectiveSector,
                              activeOrgProfile
                            );
                            return (
                              <div
                                key={fn.id}
                                className={`p-3.5 rounded-xl border space-y-1.5 ${
                                  !fnPerm.visibleForRole || !fnPerm.matchesInstitutionSector
                                    ? 'bg-[#121722]/75 border-rose-500/35'
                                    : 'bg-[#121722] border-white/[0.08]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-[11px] text-rose-400 font-semibold">
                                    <span>{fn.stageLabel}</span>
                                  </p>
                                  {!fnPerm.visibleForRole && (
                                    <Lock
                                      className="w-3.5 h-3.5 text-rose-400 shrink-0"
                                      aria-label="Restringida por rol"
                                    />
                                  )}
                                </div>

                                <h5 className="text-xs sm:text-sm font-bold text-white leading-snug">
                                  {fn.title}
                                </h5>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                  {fn.description}
                                </p>

                                <p className="text-[10px] text-white/70 pt-1.5 border-t border-white/[0.06] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                  <span>{fn.categoryTitle}</span>
                                  {fn.hostSubSection && (
                                    <>
                                      <span aria-hidden="true" className="text-white/25">·</span>
                                      <span className="text-white/90">{fn.hostSubSection}</span>
                                    </>
                                  )}
                                  <span aria-hidden="true" className="text-white/25">·</span>
                                  <span
                                    className={
                                      !fnPerm.visibleForRole || !fnPerm.matchesInstitutionSector
                                        ? 'text-rose-400 font-medium'
                                        : 'text-slate-400'
                                    }
                                  >
                                    {fnPerm.reasonLabel}
                                  </span>
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        {displayFns.length > INITIAL_VISIBLE_FN_LIMIT && (
                          <div className="pt-2 flex justify-center">
                            <button
                              type="button"
                              onClick={() =>
                                setShowAllFnsByModule((prev) => ({
                                  ...prev,
                                  [mod.id]: !showAllFns,
                                }))
                              }
                              className="spw-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                            >
                              {showAllFns
                                ? `Mostrar menos (${INITIAL_VISIBLE_FN_LIMIT})`
                                : `Ver todas las ${displayFns.length} funciones de este módulo`}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
