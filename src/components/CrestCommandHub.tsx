import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  LayoutGrid,
  LogOut,
  Moon,
  Pencil,
  Search,
  Settings,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import {
  getRoleQuickNodes,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
} from '../data/catalog';
import { useSportPro } from '../context/SportProContext';
import { useUltraEditor } from '../context/UltraEditorContext';
import { SportProRole } from '../types/sportpro';
import {
  ALL_PLATFORM_FUNCTIONS,
  type AthlonixSectorId,
  evaluateFunctionForSelection,
  evaluateModuleForSelection,
  FUNCTIONS_BY_MODULE_ID,
  FUNCTIONS_COUNT_BY_AREA_ID,
  type NormalizedModuleFunction,
} from '../lib/platformCatalogExplorer';
import { PRINCIPAL_AREAS } from '../lib/platformHierarchy';
import { getActivityQuickNodes } from '../lib/roleCapabilityMatrix';
import {
  getModuleIcon,
  InstitutionCrestOrb,
  renderUltraIcon,
} from './AreaIcons';
import { CommandHubOverlay, type HubVisibilityMode } from './CommandHubOverlay';
import { SportBallsBarBackdrop } from './shared/SportBallsBarBackdrop';

export const CrestCommandHub: React.FC = React.memo(() => {
  const {
    user,
    institutions,
    activeInstitution,
    activeOrgProfile,
    activeMembership,
    switchInstitution,
    effectiveRole,
    simulatedRole,
    setSimulatedRole,
    activeModuleId,
    navigateTo,
    navigateWithContext,
    isModuleAllowed,
    disabledModuleIds,
    leftSidebarCollapsed,
    setLeftSidebarCollapsed,
    wingOpen,
    setWingOpen,
    wingTab,
    setWingTab,
    favoriteModuleIds,
    toggleFavorite,
    recentModuleIds,
    recentFunctions,
    favoriteFunctionIds,
    toggleFavoriteFunction,
    setModuleHubOpen,
    setCommandPaletteOpen,
    setNotificationsDrawerOpen,
    unreadNotificationsCount,
    activeEmergencyAlert,
    theme,
    toggleTheme,
    logout,
    setJornada360Open,
    setQuickDrawerOpen,
    setCalculatorsOpen,
    setSignaturePadOpen,
    setQrScannerOpen,
    setLightEditorOpen,
    setBackupOfflineModalOpen,
    setUserPermissionsModalOpen,
    setGymTvModalOpen,
    setAiDrawerOpen,
    getModuleDisplayTitle,
    focusMode,
  } = useSportPro();
  const {
    liveBundle,
    effectiveMenus,
    effectiveVisual,
    effectiveSidebarConfig,
    getUltraModuleTitle,
    liveInspectMode,
    toggleLiveInspectMode,
  } = useUltraEditor();

  const allMergedModules = useMemo(() => {
    const customAsSystem = liveBundle.customModules
      .filter(
        (cm) =>
          (cm.published || effectiveRole === 'Superadmin') &&
          (cm.institutionIds.includes('*') || cm.institutionIds.includes(activeInstitution.id))
      )
      .map((cm) => ({
        id: cm.id,
        areaId: cm.areaId,
        title: cm.name,
        shortTitle: cm.shortName || cm.name.slice(0, 16),
        description: cm.description,
        keywords: [...cm.categories, ...cm.subcategories, 'dinamico', 'ultra'],
        allowedRoles: cm.allowedRoles,
      }));
    return [...SYSTEM_MODULES, ...customAsSystem];
  }, [liveBundle.customModules, activeInstitution.id, effectiveRole]);

  const currentModule = useMemo(
    () => allMergedModules.find((m) => m.id === activeModuleId) ?? SYSTEM_MODULES[0],
    [allMergedModules, activeModuleId]
  );

  const [wingSearch, setWingSearch] = useState('');
  const deferredWingSearch = useDeferredValue(wingSearch);
  const [selectedAreaId, setSelectedAreaId] = useState<string>(currentModule.areaId);
  const [showAllModulesInWindow, setShowAllModulesInWindow] = useState<boolean>(false);
  const [expandedGridMode, setExpandedGridMode] = useState<boolean>(false);
  const [crestPulse, setCrestPulse] = useState(0);
  const [areaPulse, setAreaPulse] = useState(0);

  // Permission & Institution Visibility Explorer Controls
  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const [visibilityMode, setVisibilityMode] = useState<HubVisibilityMode>('allowed_only');
  const effectiveVisibilityMode: HubVisibilityMode = canAuditHidden ? visibilityMode : 'allowed_only';
  const [previewRole, setPreviewRole] = useState<SportProRole | 'ACTIVE' | 'ALL_AUDIT'>('ACTIVE');
  const [previewSector, setPreviewSector] = useState<AthlonixSectorId | 'ACTIVE_ORG'>('ACTIVE_ORG');
  const [lockedNotice, setLockedNotice] = useState<{ moduleId: string; reason: string } | null>(null);

  const effectiveRoleForHub: SportProRole | 'ALL_AUDIT' =
    canAuditHidden && previewRole !== 'ACTIVE' ? previewRole : effectiveRole;
  const effectiveSectorForHub: AthlonixSectorId | 'ALL_SECTORS' =
    previewSector === 'ACTIVE_ORG' ? activeOrgProfile.sectorId : previewSector;
  const effectiveOrgProfileForHub =
    previewSector === 'ACTIVE_ORG' ? activeOrgProfile : null;

  const liveOverridesForHub = useMemo(
    () =>
      previewRole === 'ACTIVE'
        ? {
            disabledModuleIds,
            isAllowedOverride: isModuleAllowed,
          }
        : undefined,
    [previewRole, disabledModuleIds, isModuleAllowed]
  );

  useEffect(() => {
    setSelectedAreaId(currentModule.areaId);
  }, [currentModule.areaId]);

  useEffect(() => {
    if (!wingOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWingOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wingOpen, setWingOpen]);

  const activityContext = useMemo(
    () =>
      previewRole === 'ACTIVE' && !simulatedRole && activeMembership
        ? {
            ax02RoleCode: activeMembership.ax02RoleCode,
            roleLabel: activeMembership.roleLabel,
          }
        : undefined,
    [previewRole, simulatedRole, activeMembership]
  );

  const quickNodeIds = useMemo(() => {
    const base = getActivityQuickNodes(
      effectiveRole,
      simulatedRole ? undefined : activeMembership?.ax02RoleCode
    );
    const orderIdx = new Map((effectiveMenus.sidebarOrderIds ?? []).map((id, i) => [id, i]));
    const customShortcuts = (effectiveMenus.quickShortcutIds ?? []).filter(
      (id) => !base.includes(id) && allMergedModules.some((m) => m.id === id)
    );
    const merged = [...base, ...customShortcuts];
    return merged
      .filter((id) => canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(id))
      .sort((a, b) => (orderIdx.get(a) ?? 9999) - (orderIdx.get(b) ?? 9999));
  }, [
    effectiveRole,
    simulatedRole,
    canAuditHidden,
    activeMembership?.ax02RoleCode,
    effectiveMenus.sidebarOrderIds,
    effectiveMenus.quickShortcutIds,
    effectiveMenus.hiddenModuleIds,
    allMergedModules,
  ]);
  const unreadAlerts = unreadNotificationsCount + (activeEmergencyAlert ? 1 : 0);

  // Evaluate every module against role & institution profile
  const moduleEvalMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateModuleForSelection>>();
    const areaMap = new Map(SYSTEM_AREAS.map((a) => [a.id, a]));
    for (const mod of allMergedModules) {
      const ev = evaluateModuleForSelection(
        mod,
        areaMap.get(mod.areaId),
        effectiveRoleForHub,
        effectiveSectorForHub,
        effectiveOrgProfileForHub,
        liveOverridesForHub,
        activityContext
      );
      if (!canAuditHidden && effectiveMenus.hiddenModuleIds.includes(mod.id)) {
        map.set(mod.id, {
          ...ev,
          visibleInLiveSidebar: false,
          shortStatusLabel: 'Oculto Ultra',
          reasonLabel: 'Ocultado desde Centro de Control Ultra',
        });
      } else {
        map.set(mod.id, ev);
      }
    }
    return map;
  }, [
    allMergedModules,
    effectiveRoleForHub,
    effectiveSectorForHub,
    effectiveOrgProfileForHub,
    liveOverridesForHub,
    activityContext,
    effectiveRole,
    effectiveMenus.hiddenModuleIds,
  ]);

  // Areas list (only enabled areas for non-auditing users)
  const displayedAreas = useMemo(() => {
    return SYSTEM_AREAS.filter((area) => {
      const areaMods = allMergedModules.filter((m) => m.areaId === area.id);
      if (effectiveVisibilityMode === 'allowed_only') {
        return areaMods.some((m) => moduleEvalMap.get(m.id)?.visibleInLiveSidebar);
      }
      if (effectiveVisibilityMode === 'hidden_only') {
        return areaMods.some((m) => {
          const ev = moduleEvalMap.get(m.id);
          return !ev?.visibleInLiveSidebar || ev?.visibilityStatus === 'institution_contextual';
        });
      }
      if (effectiveVisibilityMode === 'recommended_only') {
        return areaMods.some((m) => moduleEvalMap.get(m.id)?.recommendedForInstitution);
      }
      return areaMods.length > 0;
    });
  }, [allMergedModules, effectiveVisibilityMode, moduleEvalMap]);

  // Filter modules & matching functions
  const filteredModuleEntries = useMemo(() => {
    const q = deferredWingSearch.trim().toLowerCase();
    return allMergedModules.map((mod) => {
      const ev = moduleEvalMap.get(mod.id)!;
      const rawFns = FUNCTIONS_BY_MODULE_ID[mod.id] ?? [];
      const allFns =
        effectiveVisibilityMode === 'allowed_only'
          ? rawFns.filter(
              (fn) =>
                !evaluateFunctionForSelection(
                  fn,
                  effectiveRoleForHub,
                  effectiveSectorForHub,
                  effectiveOrgProfileForHub,
                  activityContext
                ).isHiddenByPermissions
            )
          : rawFns;
      const matchingFns = q
        ? allFns.filter(
            (fn) =>
              fn.title.toLowerCase().includes(q) ||
              fn.categoryTitle.toLowerCase().includes(q) ||
              fn.stageCode.toLowerCase().includes(q) ||
              fn.description.toLowerCase().includes(q)
          )
        : allFns;

      const matchesVisibility =
        effectiveVisibilityMode === 'all_with_hidden'
          ? true
          : effectiveVisibilityMode === 'allowed_only'
          ? ev.visibleInLiveSidebar
          : effectiveVisibilityMode === 'hidden_only'
          ? !ev.visibleInLiveSidebar ||
            ev.visibilityStatus === 'institution_contextual' ||
            rawFns.some(
              (fn) =>
                evaluateFunctionForSelection(
                  fn,
                  effectiveRoleForHub,
                  effectiveSectorForHub,
                  effectiveOrgProfileForHub,
                  activityContext
                ).isHiddenByPermissions
            )
          : ev.recommendedForInstitution;

      const matchesQuery =
        !q ||
        mod.title.toLowerCase().includes(q) ||
        mod.shortTitle.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q) ||
        mod.keywords.some((k) => k.toLowerCase().includes(q)) ||
        matchingFns.length > 0;

      return {
        mod,
        ev,
        allFns,
        matchingFns,
        include: matchesVisibility && matchesQuery,
      };
    }).filter((entry) => entry.include);
  }, [
    allMergedModules,
    deferredWingSearch,
    effectiveVisibilityMode,
    moduleEvalMap,
    effectiveRoleForHub,
    effectiveSectorForHub,
    effectiveOrgProfileForHub,
    activityContext,
  ]);

  const activeWindowArea = useMemo(
    () => displayedAreas.find((a) => a.id === selectedAreaId) ?? displayedAreas[0],
    [displayedAreas, selectedAreaId]
  );

  const windowModuleEntries = useMemo(() => {
    if (deferredWingSearch.trim() || showAllModulesInWindow) {
      return filteredModuleEntries;
    }
    return filteredModuleEntries.filter((entry) => entry.mod.areaId === activeWindowArea?.id);
  }, [filteredModuleEntries, deferredWingSearch, showAllModulesInWindow, activeWindowArea]);

  const totalHiddenModulesCount = useMemo(
    () =>
      SYSTEM_MODULES.filter((m) => {
        const ev = moduleEvalMap.get(m.id);
        return !ev?.visibleInLiveSidebar || ev?.visibilityStatus === 'institution_contextual';
      }).length,
    [moduleEvalMap]
  );

  const visibleCountsForHub = useMemo(() => {
    const byArea: Record<string, number> = {};
    let totalFns = 0;
    for (const entry of filteredModuleEntries) {
      const n = entry.allFns.length;
      byArea[entry.mod.areaId] = (byArea[entry.mod.areaId] ?? 0) + n;
      totalFns += n;
    }
    const visiblePaCount = PRINCIPAL_AREAS.filter((pa) =>
      displayedAreas.some((area) => pa.subareaIds.includes(area.id))
    ).length;
    return {
      byArea: effectiveVisibilityMode === 'allowed_only' ? byArea : FUNCTIONS_COUNT_BY_AREA_ID,
      totalFns: effectiveVisibilityMode === 'allowed_only' ? totalFns : ALL_PLATFORM_FUNCTIONS.length,
      visiblePaCount: effectiveVisibilityMode === 'allowed_only' ? visiblePaCount : PRINCIPAL_AREAS.length,
      visibleAreasCount: effectiveVisibilityMode === 'allowed_only' ? displayedAreas.length : SYSTEM_AREAS.length,
    };
  }, [filteredModuleEntries, displayedAreas, effectiveVisibilityMode]);

  const isDark = theme === 'dark';

  const handleCrestClick = useCallback(() => {
    setCrestPulse((p) => p + 1);
    setWingTab('areas');
    if (!wingOpen) {
      setSelectedAreaId(currentModule.areaId);
      setShowAllModulesInWindow(false);
      setWingOpen(true);
    } else {
      setWingOpen(false);
    }
  }, [wingOpen, currentModule.areaId, setWingTab, setWingOpen]);

  const handleAreaSelect = useCallback((areaId: string) => {
    setSelectedAreaId(areaId);
    setShowAllModulesInWindow(false);
    setWingSearch('');
    setLockedNotice(null);
    setAreaPulse((p) => p + 1);
  }, []);

  const handleOpenManual = useCallback(() => {
    setWingOpen(false);
    navigateTo(effectiveRole === 'Superadmin' ? 'superadmin_manual' : 'centro_ayuda');
  }, [effectiveRole, navigateTo, setWingOpen]);

  const handleOpenSupport = useCallback(() => {
    setWingOpen(false);
    navigateTo('mesa_ayuda');
  }, [navigateTo, setWingOpen]);

  const handleModuleOrFunctionLaunch = useCallback(
    (
      moduleId: string,
      isLiveAllowed: boolean,
      reasonLabel: string,
      fn?: NormalizedModuleFunction
    ) => {
      const canActuallyOpen =
        isLiveAllowed || (user?.role === 'Superadmin' && previewRole !== 'ACTIVE');
      if (!canActuallyOpen && !isModuleAllowed(moduleId)) {
        setLockedNotice({ moduleId, reason: reasonLabel });
        return;
      }
      setLockedNotice(null);
      if (fn) {
        navigateWithContext({
          targetModuleId: moduleId,
          subareaId: fn.code,
        });
      } else {
        navigateTo(moduleId);
      }
    },
    [user?.role, previewRole, isModuleAllowed, navigateWithContext, navigateTo]
  );

  if (focusMode) return null;

  return (
    <>
      <div className="hidden lg:flex relative z-20 shrink-0 no-print">
        {/* Fixed Left Command Rail */}
        <aside
          id="ultra-left-sidebar"
          data-ultra-id="left-sidebar"
          style={{
            width: `${leftSidebarCollapsed ? effectiveSidebarConfig.leftCollapsedWidthPx : effectiveSidebarConfig.leftWidthPx}px`,
            ...(effectiveSidebarConfig.leftBgColor ? { backgroundColor: effectiveSidebarConfig.leftBgColor } : {}),
            ...(effectiveSidebarConfig.borderColor ? { borderColor: effectiveSidebarConfig.borderColor } : {}),
          }}
          className="h-[calc(100vh-3.5rem)] sticky top-14 flex flex-col justify-between transition-[width] duration-150 ease-out select-none relative overflow-hidden z-20 sp-glass sp-shell-bar border-r"
        >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 inset-x-0 h-36 sp-bar-aurora"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 inset-y-0 w-[2px] sp-bar-beam-y opacity-90"
        />
        <SportBallsBarBackdrop variant="left" isDark={isDark} />

        {/* Protagonist Institutional Crest Shield */}
        {effectiveSidebarConfig.showCrest && (
          <div
            data-ultra-id="left-sidebar-crest"
            className={`relative z-10 p-2.5 border-b ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}
          >
            <AnimatePresence>
              {crestPulse > 0 && (
                <motion.span
                  key={`crest-wave-${crestPulse}`}
                  initial={{ scale: 0.7, opacity: 0.85 }}
                  animate={{ scale: 2.1, opacity: 0 }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  className="pointer-events-none absolute left-1/2 top-8 -translate-x-1/2 w-14 h-14 rounded-full border-2 border-rose-500"
                />
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={handleCrestClick}
              title={`Activar Centro de Navegación Institucional (${PRINCIPAL_AREAS.length} Áreas · ${SYSTEM_AREAS.length} Subáreas)`}
              className="group w-full flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-2xl transition-transform duration-150 cursor-pointer focus:outline-none"
            >
              <InstitutionCrestOrb
                institution={activeInstitution}
                size={leftSidebarCollapsed ? 'md' : 'lg'}
                unreadAlerts={unreadAlerts}
                active={wingOpen}
              />
              {!leftSidebarCollapsed && (
                <div className="text-center min-w-0 w-full">
                  <p
                    className={`font-display text-[11px] font-bold tracking-wider truncate ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {activeInstitution.crestInitials}
                  </p>
                  <p className="text-[9px] font-mono tracking-wider text-rose-500 uppercase leading-tight mt-0.5">
                    {wingOpen ? effectiveSidebarConfig.hubLabelActive : effectiveSidebarConfig.hubLabelIdle}
                  </p>
                </div>
              )}
            </button>
          </div>
        )}

        {/* Quick Nodes + Áreas Launcher */}
        <nav className="relative z-10 flex-1 overflow-y-auto px-2 py-2.5 space-y-1.5">
          {effectiveSidebarConfig.showQuickNodes &&
            quickNodeIds.slice(0, 10).map((modId) => {
              const mod = allMergedModules.find((m) => m.id === modId);
              if (!mod || mod.areaId === 'area_superadmin' || !isModuleAllowed(mod.id)) return null;
              const isHiddenByUltra = effectiveMenus.hiddenModuleIds.includes(mod.id);
              if (isHiddenByUltra && !canAuditHidden) return null;
              const active = activeModuleId === mod.id;
              const customIcon = effectiveVisual.iconOverrides[mod.id];
              const displayLabel = getUltraModuleTitle(mod.id, mod.shortTitle);
              return (
                <button
                  key={mod.id}
                  type="button"
                  data-ultra-id={`left-sidebar-mod-${mod.id}`}
                  data-ultra-module-id={mod.id}
                  onClick={() => navigateTo(mod.id)}
                  title={mod.title}
                  style={
                    active && effectiveSidebarConfig.activeBgColor
                      ? {
                          backgroundColor: effectiveSidebarConfig.activeBgColor,
                          color: effectiveSidebarConfig.activeTextColor || '#ffffff',
                          backgroundImage: 'none',
                        }
                      : undefined
                  }
                  className={`group relative w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border text-center sp-nav-btn sp-sheen-btn cursor-pointer ${
                    isHiddenByUltra ? 'opacity-45' : ''
                  } ${
                    active
                      ? 'bg-gradient-to-br from-rose-600 to-rose-800 border-rose-400/60 text-white shadow-sm'
                      : isDark
                      ? 'bg-[#121722]/88 border-white/[0.07] text-slate-300 hover:border-rose-500/40 hover:bg-[#182032] hover:text-white'
                      : 'bg-white/88 border-slate-200/90 text-slate-700 hover:border-rose-400/70 hover:bg-rose-50/85 hover:text-rose-700 shadow-xs'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sp-left-active-rail"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-white"
                    />
                  )}
                  <span className={active ? 'text-white' : 'text-rose-500 group-hover:scale-110 transition-transform'}>
                    {customIcon ? renderUltraIcon(customIcon, 'w-4 h-4') : getModuleIcon(mod.id, 'w-4 h-4')}
                  </span>
                  {!leftSidebarCollapsed && (
                    <span className="text-[10px] font-medium leading-tight truncate w-full">
                      {displayLabel}
                    </span>
                  )}
                </button>
              );
            })}

          {effectiveRole === 'Superadmin' && (
            <button
              type="button"
              data-ultra-id="left-sidebar-control-ultra"
              onClick={() => navigateTo('superadmin_ultra')}
              title="Centro de Control Ultra 3.0"
              className={`group w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border sp-nav-btn sp-sheen-btn cursor-pointer ${
                activeModuleId === 'superadmin_ultra'
                  ? 'bg-gradient-to-r from-amber-500 to-rose-600 border-amber-300/80 text-white shadow-md shadow-rose-500/30'
                  : isDark
                  ? 'bg-amber-500/12 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
                  : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              {!leftSidebarCollapsed && (
                <span className="text-[10px] font-bold leading-tight truncate w-full">Control Ultra</span>
              )}
            </button>
          )}

          <button
            type="button"
            data-ultra-id="left-sidebar-gimnasio-hub"
            onClick={() => {
              setCrestPulse((p) => p + 1);
              navigateTo('gim_pro_panel');
            }}
            title="Área de Gimnasio"
            className={`group relative w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border text-center sp-nav-btn sp-sheen-btn cursor-pointer ${
              currentModule.areaId === 'area_gimnasio_hub'
                ? 'bg-gradient-to-br from-rose-600 to-rose-800 border-rose-400/60 text-white shadow-sm'
                : isDark
                ? 'bg-[#121722]/88 border-white/[0.07] text-slate-300 hover:border-rose-500/40 hover:bg-[#182032] hover:text-white'
                : 'bg-white/88 border-slate-200/90 text-slate-700 hover:border-rose-400/70 hover:bg-rose-50/85 hover:text-rose-700 shadow-xs'
            }`}
          >
            <Dumbbell
              className={`w-4 h-4 shrink-0 group-hover:scale-110 transition-transform duration-200 ${
                currentModule.areaId === 'area_gimnasio_hub' ? 'text-white' : 'text-rose-500'
              }`}
            />
            {!leftSidebarCollapsed && (
              <span className="text-[10px] font-medium leading-tight truncate w-full">
                Gimnasio
              </span>
            )}
          </button>

          <button
            type="button"
            data-ultra-id="left-sidebar-config-sistema"
            onClick={() => {
              const isOpenOnSistema =
                wingOpen && wingTab === 'areas' && selectedAreaId === 'area_sistema';
              if (isOpenOnSistema) {
                setWingOpen(false);
              } else {
                setCrestPulse((p) => p + 1);
                handleAreaSelect('area_sistema');
                setWingTab('areas');
                setWingOpen(true);
              }
            }}
            title="Configuración y Sistema"
            className={`group relative w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border text-center sp-nav-btn sp-sheen-btn cursor-pointer ${
              currentModule.areaId === 'area_sistema' ||
              (wingOpen && wingTab === 'areas' && selectedAreaId === 'area_sistema')
                ? 'bg-gradient-to-br from-rose-600 to-rose-800 border-rose-400/60 text-white shadow-sm'
                : isDark
                ? 'bg-[#121722]/88 border-white/[0.07] text-slate-300 hover:border-rose-500/40 hover:bg-[#182032] hover:text-white'
                : 'bg-white/88 border-slate-200/90 text-slate-700 hover:border-rose-400/70 hover:bg-rose-50/85 hover:text-rose-700 shadow-xs'
            }`}
          >
            <Settings
              className={`w-4 h-4 shrink-0 group-hover:rotate-45 transition-transform duration-300 ${
                currentModule.areaId === 'area_sistema' ||
                (wingOpen && wingTab === 'areas' && selectedAreaId === 'area_sistema')
                  ? 'text-white'
                  : 'text-rose-500'
              }`}
            />
            {!leftSidebarCollapsed && (
              <span className="text-[10px] font-medium leading-tight truncate w-full">
                Sistema
              </span>
            )}
          </button>

          {effectiveSidebarConfig.showAreasButton && (
            <button
              type="button"
              data-ultra-id="left-sidebar-areas-btn"
              onClick={() => {
                setCrestPulse((p) => p + 1);
                setWingTab('areas');
                setWingOpen(!wingOpen);
              }}
              title={`Explorar ${visibleCountsForHub.visiblePaCount} Áreas Principales, ${visibleCountsForHub.visibleAreasCount} Subáreas y ${visibleCountsForHub.totalFns} funciones`}
              className={`group w-full flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border sp-nav-btn sp-sheen-btn cursor-pointer ${
                wingOpen && wingTab === 'areas'
                  ? 'bg-gradient-to-r from-rose-600 to-rose-700 border-rose-400/60 text-white shadow-sm'
                  : isDark
                  ? 'bg-[#141A27]/90 border-rose-500/30 text-white hover:border-rose-500/55 hover:bg-[#182032]'
                  : 'bg-rose-50/95 border-rose-300/80 text-rose-700 hover:border-rose-500 hover:bg-rose-100/80'
              }`}
            >
              <LayoutGrid className={`w-4 h-4 group-hover:rotate-90 transition-transform duration-300 ${wingOpen && wingTab === 'areas' ? 'text-white' : 'text-rose-500'}`} />
              {!leftSidebarCollapsed && (
                <>
                  <span className="text-[10px] font-semibold">
                    {effectiveSidebarConfig.areasButtonLabel} ({visibleCountsForHub.visiblePaCount}·{visibleCountsForHub.visibleAreasCount})
                  </span>
                  <span className={`text-[9px] font-mono tabular-nums ${wingOpen && wingTab === 'areas' ? 'text-rose-100' : 'text-slate-400'}`}>
                    {visibleCountsForHub.totalFns} func
                  </span>
                </>
              )}
            </button>
          )}
        </nav>

        {/* Bottom Command Utilities */}
        {effectiveSidebarConfig.showBottomUtilities && (
          <div
            data-ultra-id="left-sidebar-bottom-utils"
            className={`relative z-10 p-2 border-t space-y-1.5 ${isDark ? 'border-white/[0.07] bg-[#0B0E14]/78' : 'border-slate-200/80 bg-white/70'}`}
          >
            <div className={`grid ${leftSidebarCollapsed ? 'grid-cols-1' : 'grid-cols-2'} gap-1.5`}>
              <button
                type="button"
                onClick={() => setNotificationsDrawerOpen(true)}
                title="Notificaciones"
                className={`group relative p-2 rounded-xl border flex items-center justify-center cursor-pointer sp-nav-btn ${
                  isDark
                    ? 'bg-[#121722] border-white/[0.06] hover:border-rose-500/40 text-slate-300 hover:text-white'
                    : 'bg-slate-50 border-slate-200/80 hover:bg-white hover:border-rose-400/50 text-slate-700'
                }`}
              >
                <Bell className="w-4 h-4 group-hover:-rotate-12 transition-transform" />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? 'Modo Claro' : 'Modo Oscuro'}
                className={`group p-2 rounded-xl border flex items-center justify-center cursor-pointer sp-nav-btn ${
                  isDark
                    ? 'bg-[#121722] border-white/[0.06] hover:border-amber-400/50 text-amber-400'
                    : 'bg-slate-50 border-slate-200/80 hover:bg-white hover:border-rose-400/50 text-slate-700'
                }`}
              >
                {isDark ? (
                  <Sun className="w-4 h-4 group-hover:rotate-45 transition-transform duration-300" />
                ) : (
                  <Moon className="w-4 h-4 group-hover:-rotate-12 transition-transform duration-300" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                title="Buscar ⌘K"
                className={`group p-2 rounded-xl border flex items-center justify-center cursor-pointer sp-nav-btn ${
                  isDark
                    ? 'bg-[#121722] border-white/[0.06] hover:border-rose-500/40 text-slate-300 hover:text-white'
                    : 'bg-slate-50 border-slate-200/80 hover:bg-white hover:border-rose-400/50 text-slate-700'
                }`}
              >
                <Search className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setWingTab('tools');
                  setWingOpen(true);
                }}
                title="Herramientas y Cuenta"
                className={`group p-2 rounded-xl border flex items-center justify-center cursor-pointer sp-nav-btn ${
                  isDark
                    ? 'bg-[#121722] border-white/[0.06] hover:border-rose-500/40 text-slate-300 hover:text-white'
                    : 'bg-slate-50 border-slate-200/80 hover:bg-white hover:border-rose-400/50 text-slate-700'
                }`}
              >
                <Wrench className="w-4 h-4 group-hover:rotate-12 transition-transform" />
              </button>

              {effectiveRole === 'Superadmin' && (
                <>
                  <button
                    type="button"
                    data-ultra-inspector-ui="true"
                    onClick={toggleLiveInspectMode}
                    title={liveInspectMode ? 'Desactivar Modo Edición en Vivo' : 'Activar Modo Edición en Vivo'}
                    className={`group p-2 rounded-xl border flex items-center justify-center cursor-pointer sp-nav-btn ${
                      liveInspectMode
                        ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-md shadow-amber-500/30'
                        : isDark
                        ? 'bg-amber-500/12 border-amber-500/35 hover:border-amber-400 text-amber-400'
                        : 'bg-amber-50 border-amber-300 hover:bg-amber-100 text-amber-700'
                    }`}
                  >
                    <Pencil className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('superadmin_ultra')}
                    title="Centro de Control Ultra 3.0"
                    className={`group p-2 rounded-xl border flex items-center justify-center cursor-pointer sp-nav-btn ${
                      activeModuleId === 'superadmin_ultra'
                        ? 'bg-rose-600 border-rose-400 text-white shadow-md shadow-rose-500/30'
                        : isDark
                        ? 'bg-[#121722] border-white/[0.06] hover:border-rose-500/45 text-rose-400'
                        : 'bg-slate-50 border-slate-200/80 hover:bg-white hover:border-rose-400 text-rose-600'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => navigateTo('sportpro_ai_central')}
                title="SPORTPRO AI CENTRAL"
                aria-label="Abrir SPORTPRO AI CENTRAL"
                className={`group p-2 rounded-xl border flex items-center justify-center cursor-pointer sp-nav-btn ${
                  leftSidebarCollapsed ? '' : 'col-span-2'
                } ${
                  activeModuleId === 'sportpro_ai_central'
                    ? 'bg-[#C83246] border-[#C83246] text-white shadow-md shadow-rose-500/30'
                    : isDark
                    ? 'bg-[#121722] border-white/[0.06] hover:border-[#C83246]/55 text-rose-400 hover:text-white'
                    : 'bg-slate-50 border-slate-200/80 hover:bg-white hover:border-[#C83246]/55 text-[#C83246]'
                }`}
              >
                <Bot className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLeftSidebarCollapsed(!leftSidebarCollapsed)}
                title={leftSidebarCollapsed ? 'Expandir barra' : 'Compactar barra'}
                className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] cursor-pointer sp-nav-btn ${
                  isDark ? 'text-slate-400 hover:text-white hover:bg-[#182032]' : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {leftSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                title="Cerrar Sesión"
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 cursor-pointer sp-nav-btn"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
      </div>

      {/* Reconstructed High-Clarity Command Hub Overlay */}
      <CommandHubOverlay
        wingOpen={wingOpen}
        setWingOpen={setWingOpen}
        wingTab={wingTab}
        setWingTab={setWingTab}
        isDark={isDark}
        user={user}
        institutions={institutions}
        activeInstitution={activeInstitution}
        activeOrgProfile={activeOrgProfile}
        switchInstitution={switchInstitution}
        effectiveRole={effectiveRole}
        simulatedRole={simulatedRole}
        setSimulatedRole={setSimulatedRole}
        activeModuleId={activeModuleId}
        navigateTo={navigateTo}
        favoriteModuleIds={favoriteModuleIds}
        toggleFavorite={toggleFavorite}
        recentModuleIds={recentModuleIds}
        recentFunctions={recentFunctions}
        favoriteFunctionIds={favoriteFunctionIds}
        toggleFavoriteFunction={toggleFavoriteFunction}
        unreadAlerts={unreadAlerts}
        allMergedModules={allMergedModules}
        moduleEvalMap={moduleEvalMap}
        displayedAreas={displayedAreas}
        activeWindowArea={activeWindowArea}
        windowModuleEntries={windowModuleEntries}
        totalHiddenModulesCount={totalHiddenModulesCount}
        totalPlatformFunctionsCount={visibleCountsForHub.totalFns}
        wingSearch={wingSearch}
        setWingSearch={setWingSearch}
        showAllModulesInWindow={showAllModulesInWindow}
        setShowAllModulesInWindow={setShowAllModulesInWindow}
        expandedGridMode={expandedGridMode}
        setExpandedGridMode={setExpandedGridMode}
        visibilityMode={effectiveVisibilityMode}
        setVisibilityMode={setVisibilityMode}
        previewRole={previewRole}
        setPreviewRole={setPreviewRole}
        previewSector={previewSector}
        setPreviewSector={setPreviewSector}
        effectiveRoleForHub={effectiveRoleForHub}
        effectiveSectorForHub={effectiveSectorForHub}
        effectiveOrgProfileForHub={effectiveOrgProfileForHub}
        activityContext={activityContext}
        functionsCountByAreaId={visibleCountsForHub.byArea}
        lockedNotice={lockedNotice}
        setLockedNotice={setLockedNotice}
        areaPulse={areaPulse}
        handleAreaSelect={handleAreaSelect}
        handleModuleOrFunctionLaunch={handleModuleOrFunctionLaunch}
        getModuleDisplayTitle={getModuleDisplayTitle}
        isModuleAllowed={isModuleAllowed}
        setCommandPaletteOpen={setCommandPaletteOpen}
        setNotificationsDrawerOpen={setNotificationsDrawerOpen}
        setUserPermissionsModalOpen={setUserPermissionsModalOpen}
        setGymTvModalOpen={setGymTvModalOpen}
        setAiDrawerOpen={setAiDrawerOpen}
        setModuleHubOpen={setModuleHubOpen}
        setJornada360Open={setJornada360Open}
        setQuickDrawerOpen={setQuickDrawerOpen}
        setCalculatorsOpen={setCalculatorsOpen}
        setSignaturePadOpen={setSignaturePadOpen}
        setQrScannerOpen={setQrScannerOpen}
        setLightEditorOpen={setLightEditorOpen}
        setBackupOfflineModalOpen={setBackupOfflineModalOpen}
        handleOpenManual={handleOpenManual}
        handleOpenSupport={handleOpenSupport}
        logout={logout}
      />
    </>
  );
});
