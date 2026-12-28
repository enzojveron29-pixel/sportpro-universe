import { setCloudLocalItem } from '../lib/cloudLocalWrite';
import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns3,
  Eye,
  Grid,
  HelpCircle,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Lock,
  LogOut,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Tv,
  Unlock,
  X,
} from 'lucide-react';
import {
  ALL_PLATFORM_FUNCTIONS,
  ALL_ROLES,
  ATHLONIX_SECTORS,
  type AthlonixOrgProfile,
  type AthlonixSectorId,
  evaluateFunctionForSelection,
  type ModulePermissionEvaluation,
  type NormalizedModuleFunction,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
} from '../lib/platformCatalogExplorer';
import {
  getPrincipalAreaForAreaId,
  PRINCIPAL_AREAS,
  resolveHierarchyBreadcrumb,
} from '../lib/platformHierarchy';
import {
  formatPrincipalAreaOptionLabel,
  PRINCIPAL_AREA_SORT_OPTIONS,
  type PrincipalAreaSortMode,
  recordPrincipalAreaUsage,
  sortPrincipalAreas,
  sortSubareasByPrincipalOrder,
  usePrincipalAreaSort,
} from '../lib/principalAreaSort';
import type {
  Institution,
  RecentFunctionEntry,
  SportProRole,
  SystemArea,
  SystemModule,
  UserProfile,
} from '../types/sportpro';
import {
  getAreaIcon,
  getFunctionCategoryIcon,
  getModuleIcon,
  InstitutionCrestOrb,
} from './AreaIcons';
import { resolveModuleCardVisual } from './modules/shared/NeonArenaCard';
import { useOptionalHelpCenter } from '../context/HelpCenterContext';
import { HelpInfoButton } from './help/HelpInfoButton';

export type HubVisibilityMode =
  | 'all_with_hidden'
  | 'allowed_only'
  | 'hidden_only'
  | 'recommended_only';

export interface HubModuleEntry {
  mod: SystemModule;
  ev: ModulePermissionEvaluation;
  allFns: NormalizedModuleFunction[];
  matchingFns: NormalizedModuleFunction[];
  include: boolean;
}

interface CommandHubOverlayProps {
  wingOpen: boolean;
  setWingOpen: (v: boolean) => void;
  wingTab: 'areas' | 'tools';
  setWingTab: (tab: 'areas' | 'tools') => void;
  isDark: boolean;
  user: UserProfile | null;
  institutions: Institution[];
  activeInstitution: Institution;
  activeOrgProfile: AthlonixOrgProfile;
  switchInstitution: (id: string) => void;
  effectiveRole: SportProRole;
  simulatedRole: SportProRole | null;
  setSimulatedRole: (role: SportProRole | null) => void;
  activeModuleId: string;
  navigateTo: (id: string) => void;
  favoriteModuleIds: string[];
  toggleFavorite: (id: string) => void;
  recentModuleIds: string[];
  recentFunctions: RecentFunctionEntry[];
  favoriteFunctionIds: string[];
  toggleFavoriteFunction: (functionId: string) => void;
  unreadAlerts: number;
  allMergedModules: SystemModule[];
  moduleEvalMap: Map<string, ModulePermissionEvaluation>;
  displayedAreas: SystemArea[];
  activeWindowArea: SystemArea | undefined;
  windowModuleEntries: HubModuleEntry[];
  totalHiddenModulesCount: number;
  totalPlatformFunctionsCount: number;
  wingSearch: string;
  setWingSearch: (q: string) => void;
  showAllModulesInWindow: boolean;
  setShowAllModulesInWindow: React.Dispatch<React.SetStateAction<boolean>>;
  expandedGridMode: boolean;
  setExpandedGridMode: React.Dispatch<React.SetStateAction<boolean>>;
  visibilityMode: HubVisibilityMode;
  setVisibilityMode: (m: HubVisibilityMode) => void;
  previewRole: SportProRole | 'ACTIVE' | 'ALL_AUDIT';
  setPreviewRole: (r: SportProRole | 'ACTIVE' | 'ALL_AUDIT') => void;
  previewSector: AthlonixSectorId | 'ACTIVE_ORG';
  setPreviewSector: (s: AthlonixSectorId | 'ACTIVE_ORG') => void;
  effectiveRoleForHub: SportProRole | 'ALL_AUDIT';
  effectiveSectorForHub: AthlonixSectorId | 'ALL_SECTORS';
  effectiveOrgProfileForHub: AthlonixOrgProfile | null;
  activityContext?: { ax02RoleCode?: string; roleLabel?: string };
  functionsCountByAreaId: Record<string, number>;
  lockedNotice: { moduleId: string; reason: string } | null;
  setLockedNotice: (n: { moduleId: string; reason: string } | null) => void;
  areaPulse: number;
  handleAreaSelect: (areaId: string) => void;
  handleModuleOrFunctionLaunch: (
    moduleId: string,
    isLiveAllowed: boolean,
    reasonLabel: string,
    fn?: NormalizedModuleFunction
  ) => void;
  getModuleDisplayTitle: (id: string) => string;
  isModuleAllowed: (id: string) => boolean;
  setCommandPaletteOpen: (v: boolean) => void;
  setNotificationsDrawerOpen: (v: boolean) => void;
  setUserPermissionsModalOpen: (v: boolean) => void;
  setGymTvModalOpen: (v: boolean) => void;
  setAiDrawerOpen: (v: boolean) => void;
  setModuleHubOpen: (v: boolean) => void;
  setJornada360Open: (v: boolean) => void;
  setQuickDrawerOpen: (v: boolean) => void;
  setCalculatorsOpen: (v: boolean) => void;
  setSignaturePadOpen: (v: boolean) => void;
  setQrScannerOpen: (v: boolean) => void;
  setLightEditorOpen: (v: boolean) => void;
  setBackupOfflineModalOpen: (v: boolean) => void;
  handleOpenManual: () => void;
  handleOpenSupport: () => void;
  logout: () => Promise<void>;
}

export const CommandHubOverlay: React.FC<CommandHubOverlayProps> = React.memo(({
  wingOpen,
  setWingOpen,
  wingTab,
  setWingTab,
  isDark,
  user,
  institutions,
  activeInstitution,
  activeOrgProfile,
  switchInstitution,
  effectiveRole,
  simulatedRole,
  setSimulatedRole,
  activeModuleId,
  navigateTo,
  favoriteModuleIds,
  toggleFavorite,
  recentModuleIds,
  recentFunctions,
  favoriteFunctionIds,
  toggleFavoriteFunction,
  unreadAlerts,
  allMergedModules,
  moduleEvalMap,
  displayedAreas,
  activeWindowArea,
  windowModuleEntries,
  totalHiddenModulesCount,
  totalPlatformFunctionsCount,
  wingSearch,
  setWingSearch,
  showAllModulesInWindow,
  setShowAllModulesInWindow,
  expandedGridMode,
  setExpandedGridMode,
  visibilityMode,
  setVisibilityMode,
  previewRole,
  setPreviewRole,
  previewSector,
  setPreviewSector,
  effectiveRoleForHub,
  effectiveSectorForHub,
  effectiveOrgProfileForHub,
  activityContext,
  functionsCountByAreaId,
  lockedNotice,
  setLockedNotice,
  areaPulse: _areaPulse,
  handleAreaSelect,
  handleModuleOrFunctionLaunch,
  getModuleDisplayTitle,
  isModuleAllowed,
  setCommandPaletteOpen,
  setNotificationsDrawerOpen,
  setUserPermissionsModalOpen,
  setGymTvModalOpen,
  setAiDrawerOpen,
  setModuleHubOpen,
  setJornada360Open,
  setQuickDrawerOpen,
  setCalculatorsOpen,
  setSignaturePadOpen,
  setQrScannerOpen,
  setLightEditorOpen,
  setBackupOfflineModalOpen,
  handleOpenManual,
  handleOpenSupport,
  logout,
}) => {
  const [instSelectorOpen, setInstSelectorOpen] = useState(false);
  const helpCenter = useOptionalHelpCenter();
  const [inspectedModuleId, setInspectedModuleId] = useState<string>('');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sportpro_hub_inspector_open_v1') !== 'false';
    } catch {
      return true;
    }
  });
  const [inspectorSearch, setInspectorSearch] = useState<string>('');
  const deferredInspectorSearch = useDeferredValue(inspectorSearch);
  const [inlineExpandedId, setInlineExpandedId] = useState<string | null>(null);
  const [selectedPrincipalAreaId, setSelectedPrincipalAreaId] = useState<string>('ALL');
  const {
    sortMode: principalSortMode,
    setSortMode: setPrincipalSortMode,
    usage: principalUsage,
  } = usePrincipalAreaSort();

  const visiblePrincipalAreas = useMemo(
    () =>
      sortPrincipalAreas(
        PRINCIPAL_AREAS.filter((pa) =>
          displayedAreas.some((area) => pa.subareaIds.includes(area.id))
        ),
        principalSortMode,
        principalUsage
      ),
    [displayedAreas, principalSortMode, principalUsage]
  );

  const railDisplayedAreas = useMemo(() => {
    if (selectedPrincipalAreaId === 'ALL') {
      return sortSubareasByPrincipalOrder(displayedAreas, visiblePrincipalAreas, principalSortMode);
    }
    const pa = PRINCIPAL_AREAS.find((p) => p.id === selectedPrincipalAreaId);
    if (!pa) return displayedAreas;
    const setIds = new Set(pa.subareaIds);
    return sortSubareasByPrincipalOrder(
      displayedAreas.filter((area) => setIds.has(area.id)),
      visiblePrincipalAreas,
      principalSortMode
    );
  }, [displayedAreas, selectedPrincipalAreaId, visiblePrincipalAreas, principalSortMode]);

  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const isModuleVisibleInHub = (id: string) =>
    isModuleAllowed(id) &&
    (canAuditHidden || (windowModuleEntries.some((e) => e.mod.id === id) || moduleEvalMap.get(id)?.visibleInLiveSidebar !== false));

  const favoriteFunctionsList = useMemo(
    () =>
      favoriteFunctionIds
        .map((id) => ALL_PLATFORM_FUNCTIONS.find((fn) => fn.id === id))
        .filter((fn): fn is NormalizedModuleFunction => {
          if (!fn) return false;
          if (visibilityMode === 'allowed_only' || !canAuditHidden) {
            if (!isModuleAllowed(fn.hostModuleId)) return false;
            if (moduleEvalMap.get(fn.hostModuleId)?.visibleInLiveSidebar === false) return false;
            return !evaluateFunctionForSelection(
              fn,
              effectiveRoleForHub,
              effectiveSectorForHub,
              effectiveOrgProfileForHub,
              activityContext
            ).isHiddenByPermissions;
          }
          return true;
        }),
    [
      favoriteFunctionIds,
      visibilityMode,
      canAuditHidden,
      isModuleAllowed,
      moduleEvalMap,
      effectiveRoleForHub,
      effectiveSectorForHub,
      effectiveOrgProfileForHub,
      activityContext,
    ]
  );

  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_hub_inspector_open_v1', String(inspectorOpen));
    } catch {
      // ignore storage errors
    }
  }, [inspectorOpen]);

  // Sync default inspected module whenever the visible module list changes
  useEffect(() => {
    if (windowModuleEntries.length === 0) return;
    const stillVisible = windowModuleEntries.some((e) => e.mod.id === inspectedModuleId);
    if (!stillVisible) {
      const activeInList = windowModuleEntries.find((e) => e.mod.id === activeModuleId);
      const withFunctions = windowModuleEntries.find((e) => e.matchingFns.length > 0);
      setInspectedModuleId((activeInList ?? withFunctions ?? windowModuleEntries[0]).mod.id);
      setInspectorSearch('');
    }
  }, [windowModuleEntries, inspectedModuleId, activeModuleId]);

  const inspectedEntry = useMemo(
    () =>
      windowModuleEntries.find((e) => e.mod.id === inspectedModuleId) ??
      windowModuleEntries[0] ??
      null,
    [windowModuleEntries, inspectedModuleId]
  );

  const inspectedHierarchy = useMemo(
    () => (inspectedEntry ? resolveHierarchyBreadcrumb(inspectedEntry.mod.id) : null),
    [inspectedEntry]
  );

  const fnEvalById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateFunctionForSelection>>();
    for (const entry of windowModuleEntries) {
      const list = wingSearch.trim() ? entry.matchingFns : entry.allFns;
      for (const fn of list) {
        if (!map.has(fn.id)) {
          map.set(
            fn.id,
            evaluateFunctionForSelection(
              fn,
              effectiveRoleForHub,
              effectiveSectorForHub,
              effectiveOrgProfileForHub,
              activityContext
            )
          );
        }
      }
    }
    return map;
  }, [
    windowModuleEntries,
    wingSearch,
    effectiveRoleForHub,
    effectiveSectorForHub,
    effectiveOrgProfileForHub,
    activityContext,
  ]);

  // Group inspected module's functions by category for crystal-clear browsing
  const groupedInspectorFunctions = useMemo(() => {
    if (!inspectedEntry) return [];
    const baseFns = wingSearch.trim() ? inspectedEntry.matchingFns : inspectedEntry.allFns;
    const localQ = deferredInspectorSearch.trim().toLowerCase();
    const filtered = localQ
      ? baseFns.filter(
          (fn) =>
            fn.title.toLowerCase().includes(localQ) ||
            fn.categoryTitle.toLowerCase().includes(localQ) ||
            fn.description.toLowerCase().includes(localQ) ||
            fn.stageCode.toLowerCase().includes(localQ)
        )
      : baseFns;

    const groups = new Map<string, NormalizedModuleFunction[]>();
    for (const fn of filtered) {
      const key = fn.categoryTitle || fn.stageLabel;
      const bucket = groups.get(key);
      if (bucket) bucket.push(fn);
      else groups.set(key, [fn]);
    }
    return Array.from(groups.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  }, [inspectedEntry, wingSearch, deferredInspectorSearch]);

  const inspectedActiveFnsCount = useMemo(() => {
    if (!inspectedEntry) return 0;
    const list = wingSearch.trim() ? inspectedEntry.matchingFns : inspectedEntry.allFns;
    let activeCount = 0;
    for (const fn of list) {
      const ev = fnEvalById.get(fn.id);
      if (ev && !ev.isHiddenByPermissions) activeCount += 1;
    }
    return activeCount;
  }, [inspectedEntry, wingSearch, fnEvalById]);

  const totalMatchingFunctionsInView = useMemo(
    () =>
      windowModuleEntries.reduce(
        (sum, entry) => sum + (wingSearch.trim() ? entry.matchingFns.length : entry.allFns.length),
        0
      ),
    [windowModuleEntries, wingSearch]
  );

  const inspectModule = useCallback(
    (moduleId: string) => {
      setInspectedModuleId(moduleId);
      setInspectorSearch('');
      if (!inspectorOpen) {
        setInlineExpandedId((prev) => (prev === moduleId ? null : moduleId));
      }
    },
    [inspectorOpen]
  );

  return (
    <AnimatePresence>
      {wingOpen && (
        <motion.div
          key="unified-command-hub-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={() => setWingOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 lg:p-4 bg-slate-950/86"
        >
          <motion.div
            key="unified-command-hub"
            initial={{ opacity: 0, scale: 0.985, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 4 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-[min(97vw,1560px)] h-[min(94vh,960px)] rounded-2xl border flex flex-col overflow-hidden ${
              isDark
                ? 'bg-[#090D15] border-white/[0.11] text-slate-100 shadow-[0_28px_90px_-12px_rgba(0,0,0,0.92)]'
                : 'bg-[#F4F7FB] border-slate-200 text-slate-900 shadow-[0_28px_80px_-12px_rgba(15,23,42,0.3)]'
            }`}
          >
            {/* CLEAN 2-ROW COMMAND HEADER */}
            <header
              className={`relative z-20 border-b ${
                isDark ? 'bg-[#0C111C] border-white/[0.08]' : 'bg-white border-slate-200'
              }`}
            >
              {/* Row 1: Brand / Institution + Wide Search + Primary Mode & Close */}
              <div className="px-4 lg:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                {/* Brand & Institution Switcher */}
                <div className="relative flex items-center gap-3 min-w-0">
                  <InstitutionCrestOrb
                    institution={activeInstitution}
                    size="sm"
                    unreadAlerts={unreadAlerts}
                    active
                  />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setInstSelectorOpen((v) => !v)}
                      className="flex items-center gap-2 text-left group cursor-pointer"
                    >
                      <span className="font-display font-bold text-sm lg:text-base tracking-tight truncate group-hover:text-rose-500 transition-colors">
                        {activeInstitution.name}
                      </span>
                      <span className="text-slate-400 font-mono text-[11px] shrink-0">
                        / {activeInstitution.crestInitials}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-500 transition-colors shrink-0" />
                    </button>
                    <p className="text-[11px] text-slate-400 truncate tabular-nums">
                      {activeOrgProfile.sectorName} · {SYSTEM_AREAS.length} áreas · {SYSTEM_MODULES.length} módulos · {totalPlatformFunctionsCount.toLocaleString('es-AR')} funciones
                    </p>
                  </div>

                  {/* Institution Dropdown */}
                  <AnimatePresence>
                    {instSelectorOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className={`absolute left-0 top-12 w-80 p-2 rounded-xl border shadow-2xl z-50 space-y-1 ${
                          isDark
                            ? 'bg-[#121826] border-white/[0.12] text-slate-100'
                            : 'bg-white border-slate-200 text-slate-900'
                        }`}
                      >
                        <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-2 py-1">
                          Cambiar Sede Activa
                        </p>
                        {institutions.map((inst) => (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() => {
                              switchInstitution(inst.id);
                              setInstSelectorOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                              inst.id === activeInstitution.id
                                ? 'bg-rose-600 text-white font-semibold'
                                : isDark
                                ? 'hover:bg-white/[0.06] text-slate-300'
                                : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <span className="truncate">{inst.name}</span>
                            <span className="font-mono text-[10px] opacity-80">{inst.code}</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Search Input */}
                <div className="relative flex-1 min-w-[260px] max-w-xl">
                  <Search className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={wingSearch}
                    onChange={(e) => {
                      setWingSearch(e.target.value);
                      if (wingTab !== 'areas') setWingTab('areas');
                    }}
                    placeholder={`Buscar área, módulo o cualquiera de las ${totalPlatformFunctionsCount.toLocaleString('es-AR')} funciones...`}
                    className={`w-full pl-10 pr-20 py-2 rounded-xl border text-xs transition-colors focus:outline-none focus:border-rose-500 ${
                      isDark
                        ? 'bg-[#121826] border-white/[0.1] text-white placeholder:text-slate-400'
                        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-500'
                    }`}
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {wingSearch && (
                      <button
                        type="button"
                        onClick={() => setWingSearch('')}
                        title="Limpiar búsqueda"
                        className="p-1 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setWingOpen(false);
                        setCommandPaletteOpen(true);
                      }}
                      title="Abrir Buscador Global (⌘K)"
                      className={`px-2 py-0.5 rounded-md border font-mono text-[10px] cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-[#192234] border-white/[0.09] text-slate-300 hover:border-rose-500/50 hover:text-white'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      ⌘K
                    </button>
                  </div>
                </div>

                {/* Mode Tabs + Inspector Toggle + Close */}
                <div className="flex items-center gap-2 shrink-0">
                  <div
                    className={`inline-flex items-center p-0.5 rounded-xl border ${
                      isDark ? 'bg-[#111723] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setWingTab('areas')}
                      className={`px-3 py-1.5 rounded-lg font-display text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        wingTab === 'areas'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Áreas y Funciones
                    </button>
                    <button
                      type="button"
                      onClick={() => setWingTab('tools')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-display text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        wingTab === 'tools'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Herramientas y Cuenta</span>
                    </button>
                  </div>

                  {wingTab === 'areas' && (
                    <button
                      type="button"
                      onClick={() => setInspectorOpen((v) => !v)}
                      title={
                        inspectorOpen
                          ? 'Ocultar panel lateral de funciones'
                          : 'Mostrar panel lateral de funciones'
                      }
                      className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        inspectorOpen
                          ? isDark
                            ? 'bg-[#172032] border-rose-500/45 text-white'
                            : 'bg-rose-50 border-rose-300 text-rose-700'
                          : isDark
                          ? 'bg-[#121826] border-white/[0.08] text-slate-300 hover:border-rose-500/40'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {inspectorOpen ? (
                        <PanelRightClose className="w-3.5 h-3.5 text-rose-500" />
                      ) : (
                        <PanelRightOpen className="w-3.5 h-3.5 text-rose-500" />
                      )}
                      <span>{inspectorOpen ? 'Ocultar funciones' : 'Mostrar funciones'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setWingOpen(false)}
                    title="Cerrar navegación (ESC)"
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-mono cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      isDark
                        ? 'bg-[#121826] border-white/[0.09] text-slate-300 hover:border-rose-500/50 hover:text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>ESC</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Unified Filters, Role/Sector Context & Quiet Recents */}
              {wingTab === 'areas' && (
                <div
                  className={`px-4 lg:px-5 py-2 border-t flex flex-wrap items-center justify-between gap-2 ${
                    isDark ? 'border-white/[0.06] bg-[#0A0E17]' : 'border-slate-100 bg-slate-50/70'
                  }`}
                >
                  {/* Segmented Visibility Filters + Role/Sector */}
                  <div className="flex flex-wrap items-center gap-2">
                    {canAuditHidden && (
                      <>
                        <div
                          className={`inline-flex items-center p-0.5 rounded-lg border ${
                            isDark ? 'bg-[#111723] border-white/[0.08]' : 'bg-slate-200/70 border-slate-200'
                          }`}
                        >
                          {[
                            {
                              id: 'allowed_only',
                              label: 'Habilitadas',
                              icon: <ShieldCheck className="w-3 h-3" />,
                            },
                            { id: 'all_with_hidden', label: 'Todas', icon: <Eye className="w-3 h-3" /> },
                            {
                              id: 'hidden_only',
                              label: `Ocultas (${totalHiddenModulesCount})`,
                              icon: <Lock className="w-3 h-3" />,
                            },
                            {
                              id: 'recommended_only',
                              label: 'Prioritarias',
                              icon: <Sparkles className="w-3 h-3" />,
                            },
                          ].map((mode) => (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => setVisibilityMode(mode.id as HubVisibilityMode)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                                visibilityMode === mode.id
                                  ? isDark
                                    ? 'bg-[#1D2638] text-white font-semibold shadow-xs'
                                    : 'bg-white text-slate-900 font-semibold shadow-xs'
                                  : isDark
                                  ? 'text-slate-400 hover:text-slate-200'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {mode.icon}
                              <span>{mode.label}</span>
                            </button>
                          ))}
                        </div>

                        <select
                          value={previewRole}
                          onChange={(e) =>
                            setPreviewRole(e.target.value as SportProRole | 'ACTIVE' | 'ALL_AUDIT')
                          }
                          title="Simular permisos por Rol"
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer focus:outline-none focus:border-rose-500 ${
                            isDark
                              ? 'bg-[#111723] border-white/[0.08] text-slate-200'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <option value="ACTIVE">Rol: {effectiveRole}</option>
                          <option value="ALL_AUDIT">Auditoría 14 roles</option>
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r}>
                              Vista rol: {r}
                            </option>
                          ))}
                        </select>

                        <select
                          value={previewSector}
                          onChange={(e) =>
                            setPreviewSector(e.target.value as AthlonixSectorId | 'ACTIVE_ORG')
                          }
                          title="Evaluar funciones y permisos por tipo de institución"
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer max-w-[190px] focus:outline-none focus:border-rose-500 ${
                            isDark
                              ? 'bg-[#111723] border-white/[0.08] text-slate-200'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <option value="ACTIVE_ORG">Sede: {activeOrgProfile.sectorName}</option>
                          {ATHLONIX_SECTORS.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                              {sec.name}
                            </option>
                          ))}
                        </select>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowAllModulesInWindow((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        showAllModulesInWindow
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : isDark
                          ? 'bg-[#111723] border-white/[0.08] text-slate-300 hover:border-rose-500/40'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Layers className="w-3 h-3" />
                      <span>{showAllModulesInWindow ? `Viendo ${SYSTEM_AREAS.length} áreas` : 'Ver todas'}</span>
                    </button>
                  </div>

                  {/* Quiet Inline Recents & Favorites (Modules & Functions) */}
                  {(recentModuleIds.length > 0 ||
                    favoriteModuleIds.length > 0 ||
                    recentFunctions.length > 0 ||
                    favoriteFunctionsList.length > 0) && (
                    <div className="flex items-center gap-3 overflow-x-auto text-[11px] max-w-full">
                      <span className="inline-flex items-center gap-1 text-slate-400 shrink-0">
                        <Clock className="w-3 h-3" />
                        <span>Recientes y Favoritos:</span>
                      </span>
                      <div className="flex items-center gap-2.5">
                        {recentModuleIds
                          .filter((id) => isModuleVisibleInHub(id))
                          .slice(0, 3)
                          .map((id) => {
                            const mod = SYSTEM_MODULES.find((m) => m.id === id);
                            if (!mod) return null;
                            const isCurrent = mod.id === activeModuleId;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => navigateTo(id)}
                                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline ${
                                  isCurrent
                                    ? 'text-rose-500 font-semibold'
                                    : isDark
                                    ? 'text-slate-300 hover:text-white'
                                    : 'text-slate-600 hover:text-slate-950'
                                }`}
                              >
                                {getModuleIcon(mod.id, 'w-3 h-3 opacity-80')}
                                <span>{getModuleDisplayTitle(mod.id)}</span>
                              </button>
                            );
                          })}
                        {favoriteModuleIds
                          .filter((id) => isModuleVisibleInHub(id))
                          .slice(0, 2)
                          .map((id) => {
                            const mod = SYSTEM_MODULES.find((m) => m.id === id);
                            if (!mod || recentModuleIds.slice(0, 3).includes(id)) return null;
                            return (
                              <button
                                key={`fav-${id}`}
                                type="button"
                                onClick={() => navigateTo(id)}
                                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline ${
                                  isDark ? 'text-amber-300 hover:text-amber-200' : 'text-amber-700'
                                }`}
                              >
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                <span>{getModuleDisplayTitle(mod.id)}</span>
                              </button>
                            );
                          })}
                        {favoriteFunctionsList.slice(0, 2).map((fn) => (
                          <button
                            key={`fav-fn-${fn.id}`}
                            type="button"
                            onClick={() =>
                              handleModuleOrFunctionLaunch(
                                fn.hostModuleId,
                                isModuleVisibleInHub(fn.hostModuleId),
                                fn.stageLabel,
                                fn
                              )
                            }
                            title={`Función favorita (${getModuleDisplayTitle(fn.hostModuleId)})`}
                            className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline ${
                              isDark ? 'text-amber-200 hover:text-white' : 'text-amber-800'
                            }`}
                          >
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>{fn.title}</span>
                          </button>
                        ))}
                        {recentFunctions
                          .filter((rf) => !favoriteFunctionIds.includes(rf.functionId))
                          .filter((rf) => {
                            if (!isModuleVisibleInHub(rf.hostModuleId)) return false;
                            if (canAuditHidden && visibilityMode !== 'allowed_only') return true;
                            const fn = ALL_PLATFORM_FUNCTIONS.find(
                              (f) => f.id === rf.functionId || f.code === rf.code
                            );
                            if (!fn) return false;
                            return !evaluateFunctionForSelection(
                              fn,
                              effectiveRoleForHub,
                              effectiveSectorForHub,
                              effectiveOrgProfileForHub,
                              activityContext
                            ).isHiddenByPermissions;
                          })
                          .slice(0, 2)
                          .map((rf) => {
                            const fn = ALL_PLATFORM_FUNCTIONS.find(
                              (f) => f.id === rf.functionId || f.code === rf.code
                            );
                            if (!fn) return null;
                            return (
                              <button
                                key={`rec-fn-${rf.functionId}`}
                                type="button"
                                onClick={() =>
                                  handleModuleOrFunctionLaunch(
                                    fn.hostModuleId,
                                    isModuleVisibleInHub(fn.hostModuleId),
                                    fn.stageLabel,
                                    fn
                                  )
                                }
                                title={`Función reciente en ${getModuleDisplayTitle(fn.hostModuleId)}`}
                                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline ${
                                  isDark ? 'text-emerald-300/90 hover:text-white' : 'text-emerald-700'
                                }`}
                              >
                                <span className="font-mono text-[9.5px] opacity-80">fx</span>
                                <span>{fn.title}</span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </header>

            {/* MAIN WORKSPACE BODY */}
            {wingTab === 'areas' ? (
              <div className="relative z-10 flex-1 flex min-h-0 overflow-hidden">
                {/* PANE 1: 2-LEVEL HIERARCHICAL AREAS RAIL (12 PRINCIPAL AREAS -> SUBAREAS) */}
                <aside
                  className={`w-[258px] xl:w-[276px] shrink-0 border-r flex flex-col min-h-0 ${
                    isDark ? 'border-white/[0.08] bg-[#0B0F19]' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div
                    className={`px-4 py-2.5 flex items-center justify-between border-b ${
                      isDark ? 'border-white/[0.07]' : 'border-slate-200'
                    }`}
                  >
                    <span className="text-[11px] font-semibold tracking-wide text-slate-400">
                      Áreas ({visiblePrincipalAreas.length}) · Subáreas
                    </span>
                    <span className="font-mono text-[11px] font-bold text-rose-500 tabular-nums">
                      {railDisplayedAreas.length} / {SYSTEM_AREAS.length}
                    </span>
                  </div>

                  {/* Nivel 1: Filtro por Área Principal (12 Áreas) */}
                  <div
                    className={`px-2.5 py-2 border-b ${
                      isDark ? 'border-white/[0.07] bg-[#090D16]' : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Nivel 1 · Área Principal
                        </span>
                        <select
                          aria-label="Ordenar Áreas Principales"
                          title="Ordenar Áreas Principales"
                          value={principalSortMode}
                          onChange={(e) =>
                            setPrincipalSortMode(e.target.value as PrincipalAreaSortMode)
                          }
                          className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold focus:outline-none focus:border-rose-500 cursor-pointer ${
                            isDark
                              ? 'bg-[#121826] border-white/[0.1] text-slate-200'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {PRINCIPAL_AREA_SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              Orden: {opt.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                      <select
                        aria-label="Filtrar por Área Principal"
                        value={selectedPrincipalAreaId}
                        onChange={(e) => {
                          const nextPa = e.target.value;
                          setSelectedPrincipalAreaId(nextPa);
                          if (nextPa !== 'ALL') {
                            recordPrincipalAreaUsage(nextPa);
                            const paDef = PRINCIPAL_AREAS.find((p) => p.id === nextPa);
                            if (paDef && !paDef.subareaIds.includes(activeWindowArea?.id ?? '')) {
                              const firstSub = displayedAreas.find((a) =>
                                paDef.subareaIds.includes(a.id)
                              );
                              if (firstSub) handleAreaSelect(firstSub.id);
                            }
                          }
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold focus:outline-none focus:border-rose-500 cursor-pointer ${
                          isDark
                            ? 'bg-[#121826] border-white/[0.1] text-white'
                            : 'bg-white border-slate-200 text-slate-900'
                        }`}
                      >
                        <option value="ALL">
                          Todas las Áreas Principales ({visiblePrincipalAreas.length})
                        </option>
                        {visiblePrincipalAreas.map((pa) => (
                          <option key={pa.id} value={pa.id}>
                            {formatPrincipalAreaOptionLabel(pa, principalSortMode, principalUsage)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto sp-scroll-crimson p-2 space-y-1">
                    {railDisplayedAreas.map((area) => {
                      const areaMods = allMergedModules.filter((m) => m.areaId === area.id);
                      const allowedCount = areaMods.filter(
                        (m) => moduleEvalMap.get(m.id)?.visibleInLiveSidebar
                      ).length;
                      const areaFnCount = functionsCountByAreaId[area.id] ?? 0;
                      const isAreaBlocked = allowedCount === 0;
                      const principalArea = getPrincipalAreaForAreaId(area.id);
                      const isSelected =
                        !showAllModulesInWindow && !wingSearch.trim() && activeWindowArea?.id === area.id;

                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => handleAreaSelect(area.id)}
                          className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-rose-600 text-white shadow-sm'
                              : isDark
                              ? `text-slate-300 hover:bg-white/[0.05] hover:text-white ${
                                  isAreaBlocked ? 'opacity-70' : ''
                                }`
                              : `text-slate-700 hover:bg-slate-100 hover:text-slate-950 ${
                                  isAreaBlocked ? 'opacity-75' : ''
                                }`
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'bg-white/15 text-white'
                                  : isDark
                                  ? 'bg-[#141B29] text-rose-400'
                                  : 'bg-rose-50 text-rose-600'
                              }`}
                            >
                              {getAreaIcon(area.id, 'w-3.5 h-3.5')}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <span className="text-[12.5px] font-display font-semibold leading-tight truncate">
                                  {area.name}
                                </span>
                                {isAreaBlocked && (
                                  <Lock
                                    className={`w-3 h-3 shrink-0 ${
                                      isSelected ? 'text-rose-100' : 'text-amber-500'
                                    }`}
                                  />
                                )}
                              </div>
                              <p
                                className={`text-[10.5px] font-mono tabular-nums truncate ${
                                  isSelected ? 'text-rose-100/90' : 'text-slate-400'
                                }`}
                              >
                                {selectedPrincipalAreaId === 'ALL'
                                  ? `${principalArea.shortTitle} · `
                                  : ''}
                                {areaMods.length} mód
                                {areaFnCount > 0 ? ` · ${areaFnCount} func` : ''}
                              </p>
                            </div>
                          </div>

                          <ChevronRight
                            className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                              isSelected ? 'text-white translate-x-0.5' : 'text-slate-500 opacity-60'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </aside>

                {/* PANE 2: CENTER MODULE CARDS CANVAS (CRISP, LEGIBLE & DIRECT FUNCTIONS) */}
                <div className="flex-1 min-w-0 overflow-y-auto sp-scroll-contain p-4 lg:p-6">
                  <div className="space-y-4">
                    {/* Compact Editorial Area Heading (Clean Hairline Surface, No Banner Bloat) */}
                    <div
                      className={`pb-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
                        isDark ? 'border-white/[0.08]' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                          {activeWindowArea ? (
                            getAreaIcon(activeWindowArea.id, 'w-5 h-5')
                          ) : (
                            <LayoutGrid className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h2 className="font-display text-lg font-extrabold tracking-tight truncate">
                              {wingSearch.trim()
                                ? `Resultados para "${wingSearch}"`
                                : showAllModulesInWindow
                                ? 'Catálogo Completo de Módulos'
                                : activeWindowArea?.name || 'Módulos SportPro'}
                            </h2>
                            {activeWindowArea && !wingSearch.trim() && (
                              <HelpInfoButton helpId={`area:${activeWindowArea.id}`} size="sm" />
                            )}
                          </div>
                          <p
                            className={`text-xs truncate ${
                              isDark ? 'text-slate-400' : 'text-slate-600'
                            }`}
                          >
                            {wingSearch.trim()
                              ? `Coincidencias en áreas, módulos y ${totalPlatformFunctionsCount.toLocaleString('es-AR')} funciones internas`
                              : activeWindowArea?.description ||
                                'Seleccioná un módulo para abrirlo o explorá sus funciones internas.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            isDark ? 'text-slate-300' : 'text-slate-700'
                          }`}
                        >
                          {windowModuleEntries.length} módulos · {totalMatchingFunctionsInView} funciones
                        </span>
                        {!inspectorOpen && inspectedEntry && (
                          <button
                            type="button"
                            onClick={() => setInspectorOpen(true)}
                            title="Mostrar panel lateral de funciones"
                            className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-[#121826] border-white/[0.08] text-slate-300 hover:border-rose-500/40 hover:text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <PanelRightOpen className="w-3.5 h-3.5 text-rose-500" />
                            <span>Funciones</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedGridMode((v) => !v)}
                          title="Alternar columnas de tarjetas"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                            expandedGridMode
                              ? 'bg-rose-600 border-rose-500 text-white'
                              : isDark
                              ? 'bg-[#121826] border-white/[0.08] text-slate-300 hover:border-rose-500/40'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Columns3 className="w-3.5 h-3.5" />
                          <span>{expandedGridMode ? '2 Cols' : '3 Cols'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Locked Permission Notice */}
                    {lockedNotice && (
                      <div
                        className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                          isDark
                            ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                          <p className="truncate">
                            <span className="font-semibold">
                              {getModuleDisplayTitle(lockedNotice.moduleId)}:
                            </span>{' '}
                            {lockedNotice.reason}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {user?.role === 'Superadmin' && simulatedRole && (
                            <button
                              type="button"
                              onClick={() => {
                                setSimulatedRole(null);
                                setPreviewRole('ACTIVE');
                                navigateTo(lockedNotice.moduleId);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                            >
                              <Unlock className="w-3 h-3" />
                              <span>Restaurar Superadmin y abrir</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setWingOpen(false);
                              setUserPermissionsModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 font-semibold cursor-pointer"
                          >
                            Ver Matriz RBAC
                          </button>
                          <button
                            type="button"
                            onClick={() => setLockedNotice(null)}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* High-Clarity Module Cards Grid */}
                    {windowModuleEntries.length === 0 ? (
                      <div className="py-16 flex flex-col items-center justify-center text-center space-y-2.5">
                        <Search className="w-8 h-8 text-rose-500/60" />
                        <p className="text-sm font-semibold">
                          No se encontraron módulos ni funciones para este filtro.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setWingSearch('');
                            setVisibilityMode('allowed_only');
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Restablecer filtros
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`grid gap-4 items-stretch ${
                          expandedGridMode
                            ? inspectorOpen
                              ? 'grid-cols-1 md:grid-cols-2 2xl:grid-cols-3'
                              : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                            : inspectorOpen
                            ? 'grid-cols-1 xl:grid-cols-2'
                            : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                        }`}
                      >
                        {windowModuleEntries.map(({ mod, ev, allFns, matchingFns }, idx) => {
                          const active = activeModuleId === mod.id;
                          const isInspected = inspectorOpen && inspectedEntry?.mod.id === mod.id;
                          const isFav = favoriteModuleIds.includes(mod.id);
                          const modArea = SYSTEM_AREAS.find((a) => a.id === mod.areaId);
                          const visual = resolveModuleCardVisual(mod.id, mod.areaId, idx);
                          const fnsToShow = wingSearch.trim() ? matchingFns : allFns;
                          const previewFns = fnsToShow.slice(0, 3);
                          const isInlineExpanded = !inspectorOpen && inlineExpandedId === mod.id;

                          const hiddenFnsCount = fnsToShow.reduce(
                            (count, fn) => count + (fnEvalById.get(fn.id)?.isHiddenByPermissions ? 1 : 0),
                            0
                          );

                          return (
                            <article
                              key={mod.id}
                              className={`group sp-perf-card rounded-2xl border overflow-hidden flex flex-col transition-[border-color,box-shadow] duration-150 ${
                                active
                                  ? isDark
                                    ? 'bg-[#101624] border-rose-500/80 ring-1 ring-rose-500/40'
                                    : 'bg-white border-rose-500 ring-1 ring-rose-500/30 shadow-md'
                                  : isInspected
                                  ? isDark
                                    ? 'bg-[#101624] border-white/25'
                                    : 'bg-white border-slate-400 shadow-sm'
                                  : isDark
                                  ? 'bg-[#0E131F] border-white/[0.08] hover:border-white/[0.18]'
                                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                              }`}
                            >
                              {/* Clean Top Visual Strip (Strictly Media + Minimal Controls, Never Drowning Text) */}
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() =>
                                  handleModuleOrFunctionLaunch(
                                    mod.id,
                                    ev.visibleInLiveSidebar,
                                    ev.reasonLabel
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleModuleOrFunctionLaunch(
                                      mod.id,
                                      ev.visibleInLiveSidebar,
                                      ev.reasonLabel
                                    );
                                  }
                                }}
                                className="relative h-24 w-full overflow-hidden bg-[#090D15] cursor-pointer"
                              >
                                <img
                                  src={visual.imageUrl}
                                  alt={getModuleDisplayTitle(mod.id)}
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                                />
                                <div
                                  className={`pointer-events-none absolute inset-0 ${
                                    isDark
                                      ? 'bg-gradient-to-t from-[#0E131F] via-[#0E131F]/35 to-black/25'
                                      : 'bg-gradient-to-t from-black/55 via-black/15 to-black/20'
                                  }`}
                                />
                                {/* Subtle top accent line */}
                                <div
                                  aria-hidden="true"
                                  className="absolute top-0 inset-x-0 h-[2.5px]"
                                  style={{ backgroundColor: active ? '#C83246' : visual.accentHex }}
                                />

                                <div className="relative z-10 h-full p-3 flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="w-8 h-8 rounded-lg bg-black/65 border border-white/20 text-white flex items-center justify-center shrink-0">
                                      {getModuleIcon(mod.id, 'w-4 h-4')}
                                    </span>
                                    {active && (
                                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white font-mono text-[10px] font-bold tracking-wide">
                                        ACTIVO
                                      </span>
                                    )}
                                    {!ev.visibleInLiveSidebar && (
                                      <span
                                        title={ev.reasonLabel}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-mono text-[10px] font-bold"
                                      >
                                        <Lock className="w-2.5 h-2.5" />
                                        <span>{ev.shortStatusLabel}</span>
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleFavorite(mod.id);
                                    }}
                                    title={isFav ? 'Quitar de Favoritos' : 'Fijar en Favoritos'}
                                    className={`p-1.5 rounded-lg bg-black/55 border border-white/15 cursor-pointer transition-colors ${
                                      isFav
                                        ? 'text-amber-400'
                                        : 'text-slate-200 hover:text-amber-400'
                                    }`}
                                  >
                                    <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                                  </button>
                                </div>
                              </div>

                              {/* High-Contrast Solid Card Body */}
                              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                <div className="space-y-1.5">
                                  {(showAllModulesInWindow || wingSearch.trim()) && modArea && (
                                    <p className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-rose-500 truncate">
                                      {getPrincipalAreaForAreaId(modArea.id).shortTitle} › {modArea.name}
                                    </p>
                                  )}

                                  <div className="flex items-start justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleModuleOrFunctionLaunch(
                                          mod.id,
                                          ev.visibleInLiveSidebar,
                                          ev.reasonLabel
                                        )
                                      }
                                      className="text-left font-display text-[15px] font-extrabold leading-snug hover:text-rose-500 transition-colors cursor-pointer"
                                    >
                                      {getModuleDisplayTitle(mod.id)}
                                    </button>
                                    <HelpInfoButton helpId={mod.id} size="xs" />
                                  </div>

                                  <p
                                    className={`text-xs leading-relaxed line-clamp-2 ${
                                      isDark ? 'text-slate-300' : 'text-slate-600'
                                    }`}
                                  >
                                    {mod.description}
                                  </p>

                                  {/* Unboxed Explicit Status Text + Icon */}
                                  <div className="pt-0.5 flex items-center gap-1.5 text-[11px]">
                                    {!ev.visibleInLiveSidebar ? (
                                      <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                    ) : (
                                      <CheckCircle2
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          ev.recommendedForInstitution
                                            ? 'text-emerald-500'
                                            : 'text-slate-400'
                                        }`}
                                      />
                                    )}
                                    <span
                                      className={`truncate ${
                                        !ev.visibleInLiveSidebar
                                          ? 'text-amber-500 font-medium'
                                          : ev.recommendedForInstitution
                                          ? 'text-emerald-500 font-medium'
                                          : isDark
                                          ? 'text-slate-400'
                                          : 'text-slate-500'
                                      }`}
                                      title={ev.reasonLabel}
                                    >
                                      {ev.shortStatusLabel} · {ev.reasonLabel}
                                    </span>
                                  </div>
                                </div>

                                {/* Direct Clickable Internal Functions Preview */}
                                <div
                                  className={`pt-3 border-t space-y-1.5 ${
                                    isDark ? 'border-white/[0.07]' : 'border-slate-100'
                                  }`}
                                >
                                  {previewFns.length > 0 ? (
                                    <>
                                      <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400 pb-0.5">
                                        <span>
                                          Funciones clave ({fnsToShow.length}
                                          {hiddenFnsCount > 0 ? ` · ${hiddenFnsCount} oc.` : ''})
                                        </span>
                                      </div>
                                      <div className="space-y-1">
                                        {previewFns.map((fn) => {
                                          const fnEval =
                                            fnEvalById.get(fn.id) ??
                                            evaluateFunctionForSelection(
                                              fn,
                                              effectiveRoleForHub,
                                              effectiveSectorForHub,
                                              effectiveOrgProfileForHub
                                            );
                                          return (
                                            <div key={fn.id} className="flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleModuleOrFunctionLaunch(
                                                    mod.id,
                                                    ev.visibleInLiveSidebar && fnEval.visibleForRole,
                                                    fnEval.reasonLabel,
                                                    fn
                                                  )
                                                }
                                                className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left text-[11.5px] transition-colors cursor-pointer ${
                                                  isDark
                                                    ? 'bg-white/[0.03] hover:bg-white/[0.08] text-slate-200'
                                                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                                                }`}
                                              >
                                                <span className="flex items-center gap-2 min-w-0">
                                                  <span
                                                    className={`shrink-0 ${
                                                      fnEval.isHiddenByPermissions
                                                        ? 'text-amber-500'
                                                        : 'text-rose-500'
                                                    }`}
                                                  >
                                                    {getFunctionCategoryIcon(fn.stageCode, 'w-3.5 h-3.5')}
                                                  </span>
                                                  <span className="truncate font-medium">
                                                    {fn.title}
                                                  </span>
                                                </span>
                                                <span
                                                  className={`font-mono text-[10px] shrink-0 ${
                                                    fnEval.isHiddenByPermissions
                                                      ? 'text-amber-500'
                                                      : 'text-emerald-500'
                                                  }`}
                                                >
                                                  {fnEval.shortStatusLabel}
                                                </span>
                                              </button>
                                              <HelpInfoButton helpId={`fn:${fn.id}`} size="xs" />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </>
                                  ) : (
                                    <p
                                      className={`text-[11px] py-1 ${
                                        isDark ? 'text-slate-400' : 'text-slate-500'
                                      }`}
                                    >
                                      Módulo operativo directo · {mod.allowedRoles.length} roles con acceso
                                    </p>
                                  )}

                                  {/* Inline Fallback Expansion if Side Inspector is Hidden */}
                                  {isInlineExpanded && fnsToShow.length > 3 && (
                                    <div
                                      className={`mt-2 pt-2 border-t space-y-1 max-h-60 overflow-y-auto ${
                                        isDark ? 'border-white/[0.06]' : 'border-slate-100'
                                      }`}
                                    >
                                      {fnsToShow.slice(3).map((fn) => {
                                        const fnEval =
                                          fnEvalById.get(fn.id) ??
                                          evaluateFunctionForSelection(
                                            fn,
                                            effectiveRoleForHub,
                                            effectiveSectorForHub,
                                            effectiveOrgProfileForHub
                                          );
                                        return (
                                          <button
                                            key={fn.id}
                                            type="button"
                                            onClick={() =>
                                              handleModuleOrFunctionLaunch(
                                                mod.id,
                                                ev.visibleInLiveSidebar && fnEval.visibleForRole,
                                                fnEval.reasonLabel,
                                                fn
                                              )
                                            }
                                            className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left text-[11px] transition-colors cursor-pointer ${
                                              isDark
                                                ? 'hover:bg-white/[0.06] text-slate-300'
                                                : 'hover:bg-slate-100 text-slate-700'
                                            }`}
                                          >
                                            <span className="truncate">{fn.title}</span>
                                            <span className="font-mono text-[10px] text-slate-400 shrink-0">
                                              {fnEval.shortStatusLabel}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>

                                {/* Clear Dual Card Footer Actions */}
                                <div
                                  className={`pt-3 border-t flex items-center justify-between gap-2 ${
                                    isDark ? 'border-white/[0.07]' : 'border-slate-100'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => inspectModule(mod.id)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                                      isInspected || isInlineExpanded
                                        ? isDark
                                          ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                                          : 'bg-rose-50 border-rose-300 text-rose-700'
                                        : isDark
                                        ? 'bg-white/[0.03] border-white/[0.09] text-slate-300 hover:border-white/25 hover:text-white'
                                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    <span>
                                      {fnsToShow.length > 0
                                        ? `Ver ${fnsToShow.length} funciones`
                                        : 'Ver ficha'}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleModuleOrFunctionLaunch(
                                        mod.id,
                                        ev.visibleInLiveSidebar,
                                        ev.reasonLabel
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                                  >
                                    <span>Abrir módulo</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* PANE 3: DEDICATED LIVE FUNCTIONS INSPECTOR PANEL */}
                {inspectorOpen && inspectedEntry && (
                  <aside
                    className={`hidden lg:flex w-[360px] xl:w-[410px] shrink-0 border-l flex-col min-h-0 ${
                      isDark ? 'border-white/[0.08] bg-[#0B0F19]' : 'border-slate-200 bg-white'
                    }`}
                  >
                    {/* Inspector Header */}
                    <div
                      className={`p-4 border-b space-y-3 ${
                        isDark ? 'border-white/[0.08]' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                            {getModuleIcon(inspectedEntry.mod.id, 'w-4 h-4')}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-rose-500 truncate">
                              {inspectedHierarchy
                                ? `${inspectedHierarchy.principalArea.shortTitle} › ${inspectedHierarchy.subarea.shortName}`
                                : 'Funciones del módulo'}
                            </p>
                            <h3 className="font-display text-sm font-bold truncate">
                              {getModuleDisplayTitle(inspectedEntry.mod.id)}
                            </h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(inspectedEntry.mod.id)}
                            title={
                              favoriteModuleIds.includes(inspectedEntry.mod.id)
                                ? 'Quitar módulo de Favoritos'
                                : 'Guardar módulo en Favoritos'
                            }
                            className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                              favoriteModuleIds.includes(inspectedEntry.mod.id)
                                ? 'border-amber-400/40 bg-amber-500/10 text-amber-400'
                                : isDark
                                ? 'border-white/[0.08] bg-[#121826] text-slate-400 hover:text-amber-400'
                                : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-amber-500'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                favoriteModuleIds.includes(inspectedEntry.mod.id)
                                  ? 'fill-amber-400 text-amber-400'
                                  : ''
                              }`}
                            />
                          </button>
                          <HelpInfoButton helpId={inspectedEntry.mod.id} size="sm" />
                          <button
                            type="button"
                            onClick={() =>
                              handleModuleOrFunctionLaunch(
                                inspectedEntry.mod.id,
                                inspectedEntry.ev.visibleInLiveSidebar,
                                inspectedEntry.ev.reasonLabel
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            Abrir
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectorOpen(false)}
                            title="Ocultar panel de funciones del módulo"
                            aria-label="Ocultar panel de funciones del módulo"
                            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-[#121826] border-white/[0.09] text-slate-300 hover:border-rose-500/50 hover:text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <PanelRightClose className="w-3.5 h-3.5 text-rose-500" />
                            <span>Ocultar</span>
                          </button>
                        </div>
                      </div>

                      <p
                        className={`text-xs leading-relaxed ${
                          isDark ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {inspectedHierarchy?.classification.purpose || inspectedEntry.mod.description}
                      </p>

                      {inspectedHierarchy &&
                        inspectedHierarchy.secondaryModules.some(
                          (sec) => (canAuditHidden && visibilityMode !== 'allowed_only') || isModuleVisibleInHub(sec.module.id)
                        ) && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                              Accesos relacionados sin duplicar
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {inspectedHierarchy.secondaryModules
                                .filter(
                                  (sec) =>
                                    (canAuditHidden && visibilityMode !== 'allowed_only') ||
                                    isModuleVisibleInHub(sec.module.id)
                                )
                                .map((sec) => {
                                  const secAllowed = isModuleVisibleInHub(sec.module.id);
                                  return (
                                    <button
                                      key={sec.module.id}
                                      type="button"
                                      onClick={() =>
                                        handleModuleOrFunctionLaunch(
                                          sec.module.id,
                                          secAllowed,
                                          `${sec.principalArea.shortTitle} · ${sec.relationship}`
                                        )
                                      }
                                      title={sec.relationship}
                                      className={`px-2 py-1 rounded-md border text-[10.5px] font-medium cursor-pointer transition-colors ${
                                        isDark
                                          ? 'bg-[#121826] border-white/[0.08] text-slate-200 hover:border-rose-500/50'
                                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-rose-300'
                                      }`}
                                    >
                                      ↗ {sec.label}
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}

                      {inspectedEntry.allFns.length > 0 && (
                        <>
                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                            <span>
                              {(wingSearch.trim()
                                ? inspectedEntry.matchingFns.length
                                : inspectedEntry.allFns.length)}{' '}
                              funciones totales
                            </span>
                            <span className="text-emerald-500">
                              {inspectedActiveFnsCount} activas para tu vista
                            </span>
                          </div>

                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={inspectorSearch}
                              onChange={(e) => setInspectorSearch(e.target.value)}
                              placeholder="Filtrar funciones de este módulo..."
                              className={`w-full pl-8 pr-7 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-rose-500 ${
                                isDark
                                  ? 'bg-[#121826] border-white/[0.08] text-white placeholder:text-slate-500'
                                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                              }`}
                            />
                            {inspectorSearch && (
                              <button
                                type="button"
                                onClick={() => setInspectorSearch('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Inspector Body: Clean Grouped Functions List */}
                    <div className="flex-1 overflow-y-auto sp-scroll-crimson sp-scroll-contain p-3 space-y-4">
                      {groupedInspectorFunctions.length === 0 ? (
                        <div className="p-3 space-y-4">
                          <div
                            className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                              isDark
                                ? 'bg-[#111723] border-white/[0.07] text-slate-300'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <p className="font-semibold">
                              {inspectedEntry.allFns.length === 0
                                ? 'Módulo operativo unificado'
                                : 'Sin coincidencias en este módulo'}
                            </p>
                            <p className="text-slate-400 leading-relaxed">
                              {inspectedEntry.allFns.length === 0
                                ? 'Este módulo centraliza su flujo en una sola vista operativa sin subpantallas separadas. Podés abrirlo directamente o revisar sus roles habilitados.'
                                : 'Probá borrando el filtro de búsqueda para ver todas las funciones de este módulo.'}
                            </p>
                          </div>

                          <div className="space-y-1.5">
                            <p className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
                              Roles con acceso ({inspectedEntry.mod.allowedRoles.length})
                            </p>
                            <p
                              className={`text-xs leading-relaxed ${
                                isDark ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {inspectedEntry.mod.allowedRoles.join(' · ')}
                            </p>
                          </div>

                          {windowModuleEntries.some(
                            (e) => e.mod.id !== inspectedEntry.mod.id && e.matchingFns.length > 0
                          ) && (
                            <div
                              className={`space-y-2 pt-2 border-t ${
                                isDark ? 'border-white/[0.07]' : 'border-slate-200'
                              }`}
                            >
                              <p className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
                                Otros módulos con funciones en esta área
                              </p>
                              <div className="space-y-1">
                                {windowModuleEntries
                                  .filter(
                                    (e) =>
                                      e.mod.id !== inspectedEntry.mod.id && e.matchingFns.length > 0
                                  )
                                  .slice(0, 5)
                                  .map((entry) => (
                                    <button
                                      key={entry.mod.id}
                                      type="button"
                                      onClick={() => inspectModule(entry.mod.id)}
                                      className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-xs cursor-pointer transition-colors ${
                                        isDark
                                          ? 'bg-[#111723] hover:bg-white/[0.07] text-slate-200'
                                          : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                                      }`}
                                    >
                                      <span className="truncate font-medium">
                                        {getModuleDisplayTitle(entry.mod.id)}
                                      </span>
                                      <span className="font-mono text-[10.5px] text-rose-500 shrink-0">
                                        {entry.matchingFns.length} func →
                                      </span>
                                    </button>
                                  ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        groupedInspectorFunctions.map((group) => (
                          <div key={group.category} className="space-y-1.5">
                            <div className="px-1 flex items-center justify-between">
                              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                                {group.category}
                              </h4>
                              <span className="font-mono text-[10.5px] text-slate-500 tabular-nums shrink-0">
                                {group.items.length}
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {group.items.map((fn) => {
                                const fnEval =
                                  fnEvalById.get(fn.id) ??
                                  evaluateFunctionForSelection(
                                    fn,
                                    effectiveRoleForHub,
                                    effectiveSectorForHub,
                                    effectiveOrgProfileForHub
                                  );
                                return (
                                  <div key={fn.id} className="flex items-start gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleModuleOrFunctionLaunch(
                                          inspectedEntry.mod.id,
                                          inspectedEntry.ev.visibleInLiveSidebar && fnEval.visibleForRole,
                                          fnEval.reasonLabel,
                                          fn
                                        )
                                      }
                                      className={`group/fn flex-1 min-w-0 text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                                        fnEval.isHiddenByPermissions
                                          ? isDark
                                            ? 'bg-[#121622] border-amber-500/20 hover:border-amber-500/50'
                                            : 'bg-amber-50/40 border-amber-200 hover:border-amber-400'
                                          : isDark
                                          ? 'bg-[#111724] border-white/[0.06] hover:border-rose-500/50 hover:bg-[#161E2E]'
                                          : 'bg-slate-50/80 border-slate-200 hover:border-rose-300 hover:bg-white'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2 min-w-0">
                                          <span
                                            className={`mt-0.5 shrink-0 ${
                                              fnEval.isHiddenByPermissions
                                                ? 'text-amber-500'
                                                : 'text-rose-500'
                                            }`}
                                          >
                                            {getFunctionCategoryIcon(fn.stageCode, 'w-3.5 h-3.5')}
                                          </span>
                                          <div className="min-w-0 space-y-1">
                                            <p className="text-xs font-semibold leading-snug group-hover/fn:text-rose-500 transition-colors">
                                              {fn.title}
                                            </p>
                                            <p
                                              className={`text-[11px] leading-relaxed line-clamp-2 ${
                                                isDark ? 'text-slate-400' : 'text-slate-600'
                                              }`}
                                            >
                                              {fn.description}
                                            </p>
                                            <p className="font-mono text-[10px] text-slate-400 truncate">
                                              <span
                                                className={
                                                  fnEval.isHiddenByPermissions
                                                    ? 'text-amber-500 font-semibold'
                                                    : 'text-emerald-500 font-semibold'
                                                }
                                              >
                                                {fnEval.shortStatusLabel}
                                              </span>{' '}
                                              · {fnEval.reasonLabel}
                                            </p>
                                          </div>
                                        </div>
                                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover/fn:text-rose-500 group-hover/fn:translate-x-0.5 transition-[transform,color] duration-150 shrink-0 mt-0.5" />
                                      </div>
                                    </button>
                                    <div className="flex flex-col items-center gap-1 mt-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => toggleFavoriteFunction(fn.id)}
                                        title={
                                          favoriteFunctionIds.includes(fn.id)
                                            ? 'Quitar función de Favoritos'
                                            : 'Fijar función en Favoritos'
                                        }
                                        className={`p-1 rounded-md cursor-pointer transition-colors ${
                                          favoriteFunctionIds.includes(fn.id)
                                            ? 'text-amber-400'
                                            : 'text-slate-400 hover:text-amber-400'
                                        }`}
                                      >
                                        <Star
                                          className={`w-3.5 h-3.5 ${
                                            favoriteFunctionIds.includes(fn.id)
                                              ? 'fill-amber-400'
                                              : ''
                                          }`}
                                        />
                                      </button>
                                      <HelpInfoButton helpId={`fn:${fn.id}`} size="xs" />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </aside>
                )}
              </div>
            ) : (
              /* TOOLS & ACCOUNT TAB */
              <div className="relative z-10 flex-1 overflow-y-auto p-6">
                <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div
                      className={`p-5 rounded-2xl border space-y-3 ${
                        isDark ? 'bg-[#101624] border-white/[0.08]' : 'bg-white border-slate-200'
                      }`}
                    >
                      <p className="text-sm font-display font-bold flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-rose-500" />
                        <span>Instituciones Vinculadas</span>
                      </p>
                      <div className="space-y-2">
                        {institutions.map((inst) => (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() => switchInstitution(inst.id)}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                              inst.id === activeInstitution.id
                                ? 'border-rose-500 bg-rose-600 text-white font-semibold'
                                : isDark
                                ? 'border-white/[0.07] bg-[#0B0F19] text-slate-300 hover:border-rose-500/40'
                                : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span className="truncate">{inst.name}</span>
                            <span className="font-mono text-[10px] opacity-85">{inst.code}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div
                      className={`p-5 rounded-2xl border space-y-1.5 text-xs ${
                        isDark ? 'bg-[#101624] border-white/[0.08]' : 'bg-white border-slate-200'
                      }`}
                    >
                      <p className="font-display font-bold text-sm">{user?.displayName}</p>
                      <p className="font-mono text-[11px] text-rose-500">
                        {user?.officialId} · {effectiveRole}
                      </p>
                      <p className="text-slate-400">
                        Perfil: {activeOrgProfile.title} · Estado de Cuota: {user?.feeStatus}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Herramientas Transversales
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        ...(isModuleVisibleInHub('centro_ayuda')
                          ? [
                              {
                                label: 'Centro de Información y Ayuda',
                                onClick: () =>
                                  helpCenter ? helpCenter.openHelpHub('hub') : navigateTo('centro_ayuda'),
                              },
                              {
                                label: 'Preferencias de Ayuda (i)',
                                onClick: () =>
                                  helpCenter
                                    ? helpCenter.openHelpHub('preferencias')
                                    : navigateTo('centro_ayuda'),
                              },
                            ]
                          : []),
                        ...(isModuleVisibleInHub('personalizacion')
                          ? [{ label: 'Diseñador Universo & Colores', onClick: () => navigateTo('personalizacion') }]
                          : []),
                        { label: 'Jornada 360° (⌘J)', onClick: () => setJornada360Open(true) },
                        { label: 'Cronómetro & HIIT', onClick: () => setQuickDrawerOpen(true) },
                        { label: 'Calculadoras Deportivas', onClick: () => setCalculatorsOpen(true) },
                        { label: 'Pad de Firma Digital', onClick: () => setSignaturePadOpen(true) },
                        { label: 'Escáner QR Integrado', onClick: () => setQrScannerOpen(true) },
                        { label: 'Editor Apariencia Claro', onClick: () => setLightEditorOpen(true) },
                        { label: 'Permisos RBAC', onClick: () => setUserPermissionsModalOpen(true) },
                        {
                          label: 'Respaldo y Cola Offline',
                          onClick: () => setBackupOfflineModalOpen(true),
                        },
                      ].map((tool) => (
                        <button
                          key={tool.label}
                          type="button"
                          onClick={() => {
                            setWingOpen(false);
                            tool.onClick();
                          }}
                          className={`text-left px-3.5 py-3 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition-colors ${
                            isDark
                              ? 'bg-[#101624] border-white/[0.08] text-slate-200 hover:border-rose-500/45 hover:bg-[#161F31]'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="font-medium">{tool.label}</span>
                          <Settings className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setWingOpen(false);
                        setModuleHubOpen(true);
                      }}
                      className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-display font-bold text-xs tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Grid className="w-4 h-4" />
                      <span>Explorar Mapa Completo de Funciones</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SLIM CLEAN COMMAND FOOTER */}
            <footer
              className={`relative z-20 border-t px-4 lg:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
                isDark ? 'bg-[#0C111C] border-white/[0.08]' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                    style={{ backgroundColor: activeInstitution.primaryColor }}
                  >
                    {user?.displayName.slice(0, 2).toUpperCase() || 'SP'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-display font-bold text-xs truncate">{user?.displayName}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {effectiveRole} · {activeOrgProfile.sectorName}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setWingOpen(false);
                    setNotificationsDrawerOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isDark
                      ? 'bg-[#121826] border-white/[0.08] text-slate-200 hover:border-rose-500/45'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5 text-rose-500" />
                  <span>Avisos</span>
                  {unreadAlerts > 0 && (
                    <span className="font-mono text-[11px] font-bold text-rose-500 tabular-nums">
                      ({unreadAlerts})
                    </span>
                  )}
                </button>

                {isModuleAllowed('configuracion') && (
                  <button
                    type="button"
                    onClick={() => navigateTo('configuracion')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      isDark
                        ? 'bg-[#121826] border-white/[0.08] text-slate-200 hover:border-rose-500/45'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-400" />
                    <span>Configuración</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setWingOpen(false);
                    setUserPermissionsModalOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isDark
                      ? 'bg-[#121826] border-white/[0.08] text-slate-200 hover:border-rose-500/45'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 text-rose-500" />
                  <span>Permisos</span>
                </button>

                {effectiveRole === 'Superadmin' && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigateTo('superadmin_ultra')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Centro Ultra 3.0</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('superadmin')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Consola Admin</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setWingOpen(false);
                    setGymTvModalOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isDark
                      ? 'bg-[#121826] border-white/[0.08] text-slate-200 hover:border-rose-500/45'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Tv className="w-3.5 h-3.5 text-slate-400" />
                  <span>Modo TV</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWingOpen(false);
                    setAiDrawerOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isDark
                      ? 'bg-[#121826] border-white/[0.08] text-slate-200 hover:border-rose-500/45'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                  <span>Asistente</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWingOpen(false);
                    if (helpCenter) helpCenter.openHelpHub('hub');
                    else handleOpenManual();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-sky-500 hover:text-sky-400 font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Centro de Ayuda</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenSupport}
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-slate-400 hover:text-rose-500 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  <span>Soporte</span>
                </button>

                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/35 text-rose-400 hover:bg-rose-600 hover:text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Salir</span>
                </button>
              </div>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
