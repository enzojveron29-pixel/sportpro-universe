import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Dumbbell,
  Eye,
  EyeOff,
  HardDrive,
  HelpCircle,
  Home,
  Lock,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  Pencil,
  QrCode,
  Search,
  Sliders,
  Star,
  Sun,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../data/catalog';
import { useSportPro } from '../context/SportProContext';
import { useUltraEditor } from '../context/UltraEditorContext';
import { useOptionalHelpCenter } from '../context/HelpCenterContext';
import {
  ALL_PLATFORM_FUNCTIONS,
  evaluateFunctionForSelection,
  evaluateModuleForSelection,
  FUNCTIONS_BY_MODULE_ID,
  FUNCTIONS_COUNT_BY_AREA_ID,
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
import { PWAInstallButton } from './PWAInstallBanner';
import {
  getAreaIcon,
  getFunctionCategoryIcon,
  getModuleIcon,
  InstitutionCrestOrb,
} from './AreaIcons';
import { HelpInfoButton } from './help/HelpInfoButton';

export const MobileNav: React.FC = () => {
  const {
    user,
    activeModuleId,
    navigateTo,
    navigateWithContext,
    studioMode,
    effectiveRole,
    simulatedRole,
    activeMembership,
    activeOrgProfile,
    disabledModuleIds,
    setQrScannerOpen,
    setMobileDrawerOpen,
    mobileDrawerOpen,
    activeInstitution,
    institutions,
    switchInstitution,
    isModuleAllowed,
    setJornada360Open,
    setQuickDrawerOpen,
    setLightEditorOpen,
    setUserPermissionsModalOpen,
    theme,
    toggleTheme,
    setCommandPaletteOpen,
    favoriteModuleIds,
    toggleFavorite,
    recentFunctions,
    favoriteFunctionIds,
    toggleFavoriteFunction,
    unreadNotificationsCount,
    activeEmergencyAlert,
    logout,
  } = useSportPro();

  const [drawerTab, setDrawerTab] = useState<'areas' | 'tools'>('areas');
  const [subWindowAreaId, setSubWindowAreaId] = useState<string | null>(null);
  const [selectedPrincipalAreaId, setSelectedPrincipalAreaId] = useState<string>('ALL');
  const [drawerSearch, setDrawerSearch] = useState('');
  const [includeHidden, setIncludeHidden] = useState(false);
  const [expandedModuleFns, setExpandedModuleFns] = useState<Record<string, boolean>>({});
  const { liveBundle, effectiveMenus, getUltraModuleTitle, liveInspectMode, toggleLiveInspectMode } =
    useUltraEditor();
  const helpCenter = useOptionalHelpCenter();

  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const effectiveIncludeHidden = canAuditHidden && includeHidden;
  const isModuleVisible = (id: string) =>
    isModuleAllowed(id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(id));

  const mergedModules = useMemo(() => {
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
        keywords: [...cm.categories, ...cm.subcategories, 'ultra'],
        allowedRoles: cm.allowedRoles,
      }));
    return [...SYSTEM_MODULES, ...customAsSystem];
  }, [liveBundle.customModules, effectiveRole, activeInstitution.id]);

  const hideBottomBar = activeModuleId === 'chat' || studioMode;

  const activityContext = useMemo(
    () =>
      simulatedRole
        ? undefined
        : {
            ax02RoleCode: activeMembership?.ax02RoleCode,
            roleLabel: activeMembership?.roleLabel,
          },
    [simulatedRole, activeMembership?.ax02RoleCode, activeMembership?.roleLabel]
  );

  const isMember = ['Atleta/Deportista', 'Cliente', 'Alumno', 'Usuario general'].includes(effectiveRole);
  const isGym = activeInstitution.plan === 'Smart Gym';
  const isDark = theme === 'dark';
  const unreadAlerts = unreadNotificationsCount + (activeEmergencyAlert ? 1 : 0);

  const leftItems = [
    { id: 'dashboard', label: 'Inicio', icon: <Home className="w-4 h-4" /> },
    {
      id: isMember ? 'portal_deportista' : isGym ? 'gimnasio' : 'personas',
      label: isMember ? 'Mi Ficha' : isGym ? 'Gimnasio' : 'Plantel',
      icon: isGym ? <Dumbbell className="w-4 h-4" /> : <Users className="w-4 h-4" />,
    },
  ].filter((item) => item.id === 'dashboard' || isModuleVisible(item.id));

  const rightItems = [
    {
      id: isMember ? 'experiencia_interactiva' : 'calendario',
      label: isMember ? 'Arena 3D' : 'Agenda',
      icon: isMember ? <Compass className="w-4 h-4" /> : <Calendar className="w-4 h-4" />,
    },
    { id: 'chat', label: 'Mensajes', icon: <MessageSquare className="w-4 h-4" /> },
  ].filter((item) => isModuleVisible(item.id));

  const visibleAreas = useMemo(
    () =>
      SYSTEM_AREAS.filter(
        (a) =>
          effectiveIncludeHidden ||
          ((!a.superadminOnly || canAuditHidden) &&
            mergedModules.some((m) => m.areaId === a.id && isModuleAllowed(m.id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(m.id))))
      ),
    [effectiveIncludeHidden, canAuditHidden, mergedModules, isModuleAllowed, effectiveMenus.hiddenModuleIds]
  );

  const {
    sortMode: principalSortMode,
    setSortMode: setPrincipalSortMode,
    usage: principalUsage,
  } = usePrincipalAreaSort();

  const visiblePrincipalAreas = useMemo(
    () =>
      sortPrincipalAreas(
        PRINCIPAL_AREAS.filter((pa) =>
          visibleAreas.some((area) => pa.subareaIds.includes(area.id))
        ),
        principalSortMode,
        principalUsage
      ),
    [visibleAreas, principalSortMode, principalUsage]
  );

  const filteredDrawerAreas = useMemo(() => {
    if (selectedPrincipalAreaId === 'ALL') {
      return sortSubareasByPrincipalOrder(visibleAreas, visiblePrincipalAreas, principalSortMode);
    }
    const pa = PRINCIPAL_AREAS.find((p) => p.id === selectedPrincipalAreaId);
    if (!pa) return visibleAreas;
    const setIds = new Set(pa.subareaIds);
    return sortSubareasByPrincipalOrder(
      visibleAreas.filter((area) => setIds.has(area.id)),
      visiblePrincipalAreas,
      principalSortMode
    );
  }, [visibleAreas, selectedPrincipalAreaId, visiblePrincipalAreas, principalSortMode]);

  const selectedArea = useMemo(
    () => visibleAreas.find((a) => a.id === subWindowAreaId) ?? null,
    [visibleAreas, subWindowAreaId]
  );

  const searchResults = useMemo(() => {
    const q = drawerSearch.trim().toLowerCase();
    if (!q) return { modules: [], functions: [] };
    const modules = mergedModules.filter(
      (m) =>
        (effectiveIncludeHidden || (isModuleAllowed(m.id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(m.id)))) &&
        (m.title.toLowerCase().includes(q) ||
          m.shortTitle.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q))
    );
    const functions = ALL_PLATFORM_FUNCTIONS.filter((fn) => {
      if (
        !(
          fn.title.toLowerCase().includes(q) ||
          fn.categoryTitle.toLowerCase().includes(q) ||
          fn.stageCode.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      if (effectiveIncludeHidden) return true;
      if (!isModuleAllowed(fn.hostModuleId)) return false;
      if (!canAuditHidden && effectiveMenus.hiddenModuleIds.includes(fn.hostModuleId)) return false;
      return !evaluateFunctionForSelection(
        fn,
        effectiveRole,
        activeOrgProfile.sectorId,
        activeOrgProfile,
        activityContext
      ).isHiddenByPermissions;
    }).slice(0, 20);
    return { modules, functions };
  }, [
    drawerSearch,
    effectiveIncludeHidden,
    canAuditHidden,
    isModuleAllowed,
    effectiveMenus.hiddenModuleIds,
    mergedModules,
    effectiveRole,
    activeOrgProfile,
    activityContext,
  ]);

  const closeAllDrawer = () => {
    setSubWindowAreaId(null);
    setMobileDrawerOpen(false);
  };

  return (
    <>
      {!hideBottomBar && (
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 sp-glass sp-shell-bar border-t px-2 flex items-center justify-around no-print"
        >
          <div aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-0 h-[2px] sp-bar-beam-x opacity-95" />

          {leftItems.map((item) => {
            const active = activeModuleId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative sp-nav-btn flex flex-col items-center justify-center gap-0.5 min-w-[52px] py-1 px-2 rounded-xl text-[10px] cursor-pointer ${
                  active ? 'text-rose-500 font-semibold' : ''
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sp-mobile-active-dot"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute -top-0.5 w-6 h-[2.5px] rounded-full bg-rose-500"
                  />
                )}
                <span className="transition-transform duration-200">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}

          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
            onClick={() => setQrScannerOpen(true)}
            aria-label="Escáner QR"
            className="sp-sheen-btn -mt-4 w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-600 to-rose-700 text-white flex items-center justify-center shadow-lg shadow-black/30 border border-white/20 cursor-pointer"
          >
            <QrCode className="w-5 h-5 text-white relative z-10" />
          </motion.button>

          {rightItems.map((item) => {
            const active = activeModuleId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative sp-nav-btn flex flex-col items-center justify-center gap-0.5 min-w-[52px] py-1 px-2 rounded-xl text-[10px] cursor-pointer ${
                  active ? 'text-rose-500 font-semibold' : ''
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sp-mobile-active-dot"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute -top-0.5 w-6 h-[2.5px] rounded-full bg-rose-500"
                  />
                )}
                <span className="transition-transform duration-200">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setSubWindowAreaId(null);
              setMobileDrawerOpen(true);
            }}
            className="sp-nav-btn flex flex-col items-center justify-center gap-0.5 min-w-[48px] py-1 px-2 rounded-xl text-[10px] cursor-pointer"
          >
            <Menu className="w-4 h-4 text-rose-500" />
            <span>Menú</span>
          </button>
        </nav>
      )}

      {/* Mobile Drawer + Separate Submodules & Functions Window */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex"
          >
            <motion.div
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[360px] max-w-[92vw] h-full border-r sp-shell-drawer flex flex-col overflow-hidden"
            >
              <div aria-hidden="true" className="pointer-events-none sp-bar-aurora opacity-75" />
              <div aria-hidden="true" className="pointer-events-none absolute top-0 bottom-0 right-0 w-[2px] sp-bar-beam-y opacity-90 z-20" />

              {/* Header */}
              <div className={`p-3.5 border-b flex items-center justify-between gap-2 ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <InstitutionCrestOrb
                    institution={activeInstitution}
                    size="md"
                    unreadAlerts={unreadAlerts}
                    active
                  />
                  <div className="min-w-0">
                    <p className="font-display text-xs font-bold truncate">{activeInstitution.name}</p>
                    <p className="text-[11px] text-rose-500 truncate">
                      {user?.displayName} · {effectiveRole}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeAllDrawer}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Action Row */}
              <div className={`p-2.5 border-b grid grid-cols-5 gap-1.5 ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}>
                <button
                  type="button"
                  onClick={() => {
                    closeAllDrawer();
                    setJornada360Open(true);
                  }}
                  className={`p-2 rounded-xl flex flex-col items-center gap-1 text-[10px] cursor-pointer ${
                    isDark ? 'bg-[#121722] border border-white/[0.06] text-slate-200' : 'bg-slate-100'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-rose-500" />
                  <span>Jornada</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeAllDrawer();
                    setQuickDrawerOpen(true);
                  }}
                  className={`p-2 rounded-xl flex flex-col items-center gap-1 text-[10px] cursor-pointer ${
                    isDark ? 'bg-[#121722] border border-white/[0.06] text-slate-200' : 'bg-slate-100'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5 text-rose-500" />
                  <span>Timer</span>
                </button>
                {isModuleVisible('mi_google_drive') && (
                  <button
                    type="button"
                    onClick={() => {
                      closeAllDrawer();
                      navigateTo('mi_google_drive');
                    }}
                    className={`p-2 rounded-xl flex flex-col items-center gap-1 text-[10px] cursor-pointer ${
                      isDark ? 'bg-[#121722] border border-white/[0.06] text-slate-200' : 'bg-slate-100'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Drive</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    closeAllDrawer();
                    setLightEditorOpen(true);
                  }}
                  className={`p-2 rounded-xl flex flex-col items-center gap-1 text-[10px] cursor-pointer ${
                    isDark ? 'bg-[#121722] border border-white/[0.06] text-slate-200' : 'bg-slate-100'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  <span>Colores</span>
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className={`p-2 rounded-xl flex flex-col items-center gap-1 text-[10px] cursor-pointer ${
                    isDark ? 'bg-[#121722] border border-white/[0.06] text-slate-200' : 'bg-slate-100'
                  }`}
                >
                  {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>Tema</span>
                </button>
              </div>

              {/* Drawer Mode Tabs */}
              <div className={`p-2.5 flex gap-1.5 border-b ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab('areas');
                    setSubWindowAreaId(null);
                  }}
                  className={`flex-1 py-1.5 rounded-xl font-display text-xs font-bold uppercase cursor-pointer ${
                    drawerTab === 'areas'
                      ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-500/20'
                      : isDark
                      ? 'bg-[#121722] text-slate-400 border border-white/[0.06]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  ÁREAS ({visibleAreas.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab('tools');
                    setSubWindowAreaId(null);
                  }}
                  className={`flex-1 py-1.5 rounded-xl font-display text-xs font-bold uppercase cursor-pointer ${
                    drawerTab === 'tools'
                      ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-500/20'
                      : isDark
                      ? 'bg-[#121722] text-slate-400 border border-white/[0.06]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  HERRAMIENTAS
                </button>
              </div>

              <div className="relative flex-1 overflow-y-auto p-3 space-y-3">
                {drawerTab === 'areas' ? (
                  <>
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={drawerSearch}
                          onChange={(e) => setDrawerSearch(e.target.value)}
                          placeholder="Buscar módulo o función..."
                          className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-rose-500/60 ${
                            isDark ? 'bg-[#121722] border-white/[0.08] text-white' : 'bg-slate-100 border-slate-200'
                          }`}
                        />
                      </div>
                      {canAuditHidden && (
                        <button
                          type="button"
                          onClick={() => setIncludeHidden((v) => !v)}
                          className={`w-full px-2.5 py-1.5 rounded-xl border flex items-center justify-between text-[11px] font-medium cursor-pointer ${
                            effectiveIncludeHidden
                              ? isDark
                                ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                                : 'bg-amber-50 border-amber-300 text-amber-800'
                              : isDark
                              ? 'bg-[#121722] border-white/[0.08] text-slate-400'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            {effectiveIncludeHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            <span>
                              {effectiveIncludeHidden ? 'Mostrando todas (incl. ocultas)' : 'Solo habilitadas para tu rol'}
                            </span>
                          </span>
                          <span className="font-mono text-[10px]">{ALL_PLATFORM_FUNCTIONS.length} func</span>
                        </button>
                      )}
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Filtrar por Área Principal"
                          value={selectedPrincipalAreaId}
                          onChange={(e) => {
                            const nextPa = e.target.value;
                            setSelectedPrincipalAreaId(nextPa);
                            if (nextPa !== 'ALL') recordPrincipalAreaUsage(nextPa);
                          }}
                          className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border text-xs font-semibold focus:outline-none focus:border-rose-500 ${
                            isDark
                              ? 'bg-[#121722] border-white/[0.08] text-white'
                              : 'bg-slate-100 border-slate-200 text-slate-900'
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
                        <select
                          aria-label="Ordenar Áreas Principales"
                          value={principalSortMode}
                          onChange={(e) =>
                            setPrincipalSortMode(e.target.value as PrincipalAreaSortMode)
                          }
                          className={`shrink-0 px-2 py-2 rounded-xl border text-[11px] font-semibold focus:outline-none focus:border-rose-500 ${
                            isDark
                              ? 'bg-[#121722] border-white/[0.08] text-slate-200'
                              : 'bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                        >
                          {PRINCIPAL_AREA_SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {!drawerSearch &&
                      (favoriteModuleIds.length > 0 ||
                        favoriteFunctionIds.length > 0 ||
                        recentFunctions.length > 0) && (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap gap-1.5">
                            {favoriteModuleIds.map((id) => {
                              const mod = SYSTEM_MODULES.find((m) => m.id === id);
                              if (!mod || (!effectiveIncludeHidden && !isModuleVisible(mod.id))) return null;
                              return (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => {
                                    navigateTo(id);
                                    closeAllDrawer();
                                  }}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                                    isDark ? 'bg-[#121722] border-white/[0.08] text-slate-200' : 'bg-slate-100 border-slate-200'
                                  }`}
                                >
                                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                  <span>{mod.shortTitle}</span>
                                </button>
                              );
                            })}
                            {favoriteFunctionIds.slice(0, 3).map((fnId) => {
                              const fn = ALL_PLATFORM_FUNCTIONS.find((f) => f.id === fnId);
                              if (!fn) return null;
                              if (!effectiveIncludeHidden) {
                                if (!isModuleVisible(fn.hostModuleId)) return null;
                                if (
                                  evaluateFunctionForSelection(
                                    fn,
                                    effectiveRole,
                                    activeOrgProfile.sectorId,
                                    activeOrgProfile,
                                    activityContext
                                  ).isHiddenByPermissions
                                ) {
                                  return null;
                                }
                              }
                              return (
                                <button
                                  key={`mfav-${fn.id}`}
                                  type="button"
                                  onClick={() => {
                                    if (isModuleVisible(fn.hostModuleId)) {
                                      navigateWithContext({
                                        targetModuleId: fn.hostModuleId,
                                        subareaId: fn.code,
                                      });
                                      closeAllDrawer();
                                    } else {
                                      setUserPermissionsModalOpen(true);
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                                    isDark ? 'bg-[#121722] border-amber-500/30 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'
                                  }`}
                                >
                                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                  <span className="truncate max-w-[140px]">{fn.title}</span>
                                </button>
                              );
                            })}
                          </div>
                          {recentFunctions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                              <span className="text-slate-400">Recientes:</span>
                              {recentFunctions.slice(0, 3).map((rf) => {
                                const fn = ALL_PLATFORM_FUNCTIONS.find(
                                  (f) => f.id === rf.functionId || f.code === rf.code
                                );
                                if (!fn) return null;
                                if (!effectiveIncludeHidden) {
                                  if (!isModuleVisible(fn.hostModuleId)) return null;
                                  if (
                                    evaluateFunctionForSelection(
                                      fn,
                                      effectiveRole,
                                      activeOrgProfile.sectorId,
                                      activeOrgProfile,
                                      activityContext
                                    ).isHiddenByPermissions
                                  ) {
                                    return null;
                                  }
                                }
                                return (
                                  <button
                                    key={`mrec-${rf.functionId}`}
                                    type="button"
                                    onClick={() => {
                                      if (isModuleVisible(fn.hostModuleId)) {
                                        navigateWithContext({
                                          targetModuleId: fn.hostModuleId,
                                          subareaId: fn.code,
                                        });
                                        closeAllDrawer();
                                      } else {
                                        setUserPermissionsModalOpen(true);
                                      }
                                    }}
                                    className="text-rose-400 hover:underline truncate max-w-[140px] cursor-pointer"
                                  >
                                    {fn.title}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                    {drawerSearch.trim() ? (
                      <div className="space-y-2">
                        {searchResults.modules.map((m) => {
                          const active = activeModuleId === m.id;
                          const allowed = isModuleAllowed(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                if (allowed) {
                                  navigateTo(m.id);
                                  closeAllDrawer();
                                } else {
                                  setUserPermissionsModalOpen(true);
                                }
                              }}
                              className={`w-full flex items-center justify-between gap-2 text-left px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                                active
                                  ? 'bg-rose-500 border-rose-400/50 text-white font-semibold'
                                  : isDark
                                  ? 'bg-[#121722] border-white/[0.08] text-slate-200'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={active ? 'text-white' : 'text-rose-500'}>
                                  {getModuleIcon(m.id, 'w-4 h-4')}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-semibold truncate">{m.title}</p>
                                  <p className="text-[10px] opacity-75 truncate">{m.description}</p>
                                </div>
                              </div>
                              {!allowed && <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                            </button>
                          );
                        })}

                        {searchResults.functions.length > 0 && (
                          <div className="pt-2 space-y-1.5">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
                              Funciones ({searchResults.functions.length})
                            </p>
                            {searchResults.functions.map((fn) => {
                              const fnEval = evaluateFunctionForSelection(
                                fn,
                                effectiveRole,
                                activeOrgProfile.sectorId,
                                activeOrgProfile,
                                activityContext
                              );
                              return (
                                <button
                                  key={fn.id}
                                  type="button"
                                  onClick={() => {
                                    if (isModuleAllowed(fn.hostModuleId) && fnEval.visibleForRole) {
                                      navigateWithContext({
                                        targetModuleId: fn.hostModuleId,
                                        subareaId: fn.code,
                                      });
                                      closeAllDrawer();
                                    } else {
                                      setUserPermissionsModalOpen(true);
                                    }
                                  }}
                                  className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-start gap-2 cursor-pointer ${
                                    isDark
                                      ? 'bg-[#121722] border-white/[0.07] text-slate-200'
                                      : 'bg-slate-50 border-slate-200 text-slate-800'
                                  }`}
                                >
                                  <span className="mt-0.5 text-rose-500 shrink-0">
                                    {getFunctionCategoryIcon(fn.stageCode, 'w-3.5 h-3.5')}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="font-medium text-[11px] truncate">{fn.title}</p>
                                    <p className="text-[10px] text-slate-400 truncate">
                                      {fn.stageLabel} · {fnEval.shortStatusLabel}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredDrawerAreas.map((area) => {
                          const areaMods = SYSTEM_MODULES.filter((m) => m.areaId === area.id);
                          const allowedCount = areaMods.filter((m) => isModuleAllowed(m.id)).length;
                          const fnCount = FUNCTIONS_COUNT_BY_AREA_ID[area.id] ?? 0;
                          const isSelected = subWindowAreaId === area.id;
                          const pa = getPrincipalAreaForAreaId(area.id);

                          return (
                            <button
                              key={area.id}
                              type="button"
                              onClick={() => setSubWindowAreaId(area.id)}
                              className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-gradient-to-r from-rose-500 to-rose-600 border-rose-400/50 text-white shadow-md shadow-rose-500/20'
                                  : isDark
                                  ? 'border-white/[0.07] bg-[#121722] hover:border-rose-500/40'
                                  : 'border-slate-200 bg-slate-50'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0 text-left">
                                <span className={isSelected ? 'text-white' : 'text-rose-500'}>
                                  {getAreaIcon(area.id, 'w-4 h-4')}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate">{area.name}</span>
                                  {selectedPrincipalAreaId === 'ALL' && (
                                    <span className={`block text-[10px] font-normal truncate ${isSelected ? 'text-rose-100' : 'text-slate-400'}`}>
                                      {pa.shortTitle}
                                    </span>
                                  )}
                                </span>
                                {allowedCount === 0 && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                              </span>
                              <span className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono text-[10px] opacity-80 tabular-nums">
                                  {areaMods.length} · {fnCount}f
                                </span>
                                <ChevronRight className="w-4 h-4" />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Cambiar Sede</span>
                    </p>
                    {institutions.map((inst) => (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => switchInstitution(inst.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs cursor-pointer flex items-center justify-between ${
                          inst.id === activeInstitution.id
                            ? 'border-rose-500/60 bg-rose-500/15 text-white font-semibold'
                            : isDark
                            ? 'border-white/[0.07] bg-[#121722]'
                            : 'border-slate-200'
                        }`}
                      >
                        <span className="truncate">{inst.name}</span>
                        <span className="font-mono text-[10px] text-rose-500">{inst.code}</span>
                      </button>
                    ))}
                    <div className="pt-1">
                      <PWAInstallButton />
                    </div>
                    {effectiveRole === 'Superadmin' && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            closeAllDrawer();
                            toggleLiveInspectMode();
                          }}
                          className="w-full py-2.5 px-3 rounded-xl bg-rose-600 text-white font-bold text-xs text-left flex items-center gap-2 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{liveInspectMode ? 'Salir Modo Edición en Vivo' : 'Activar Modo Edición en Vivo'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            closeAllDrawer();
                            navigateTo('superadmin_ultra');
                          }}
                          className="w-full py-2.5 px-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs text-left cursor-pointer"
                        >
                          Centro de Control Ultra 3.0
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          closeAllDrawer();
                          if (helpCenter) {
                            helpCenter.openHelpHub('hub');
                          } else {
                            navigateTo('centro_ayuda');
                          }
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-sky-600 text-white font-semibold text-xs text-left flex items-center gap-2 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Centro de Información y Ayuda</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeAllDrawer();
                          if (helpCenter) {
                            helpCenter.openHelpHub('preferencias');
                          } else {
                            navigateTo('centro_ayuda');
                          }
                        }}
                        className={`w-full py-2 px-3 rounded-xl text-xs text-left flex items-center gap-2 cursor-pointer ${
                          isDark ? 'bg-[#121722] border border-white/[0.06] text-slate-200' : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        <Sliders className="w-3.5 h-3.5 text-sky-500" />
                        <span>Preferencias de Ayuda (i)</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        closeAllDrawer();
                        setCommandPaletteOpen(true);
                      }}
                      className={`w-full py-2 px-3 rounded-xl text-xs text-left cursor-pointer ${
                        isDark ? 'bg-[#121722] border border-white/[0.06]' : 'bg-slate-100'
                      }`}
                    >
                      Buscador Global (⌘K)
                    </button>
                    <button
                      type="button"
                      onClick={() => void logout()}
                      className="w-full py-2 px-3 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-semibold cursor-pointer"
                    >
                      Cerrar Sesión
                    </button>
                  </div>
                )}

                {/* Mobile Separate Submodules & Functions Window Overlay */}
                <AnimatePresence>
                  {selectedArea && (
                    <motion.div
                      key={`mobile-subwindow-${selectedArea.id}`}
                      initial={{ opacity: 0, x: 40 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 40 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className={`absolute inset-0 z-20 flex flex-col ${
                        isDark ? 'bg-[#0E121B]' : 'bg-white'
                      }`}
                    >
                      <div className={`p-3 border-b flex items-center justify-between gap-2 ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}>
                        <button
                          type="button"
                          onClick={() => setSubWindowAreaId(null)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                            isDark ? 'bg-[#121722] border-white/[0.08] text-slate-200' : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          <ArrowLeft className="w-3.5 h-3.5 text-rose-500" />
                          <span>Áreas</span>
                        </button>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <div className="min-w-0 text-right">
                            <p className="font-mono text-[9.5px] uppercase tracking-wider text-rose-500 truncate">
                              {getPrincipalAreaForAreaId(selectedArea.id).shortTitle}
                            </p>
                            <p className="font-display text-xs font-bold truncate">{selectedArea.name}</p>
                          </div>
                          <HelpInfoButton helpId={`area:${selectedArea.id}`} size="xs" />
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {mergedModules.filter(
                          (m) => m.areaId === selectedArea.id && (effectiveIncludeHidden || isModuleVisible(m.id))
                        ).map((mod) => {
                          const active = activeModuleId === mod.id;
                          const isFav = favoriteModuleIds.includes(mod.id);
                          const modEval = evaluateModuleForSelection(
                            mod,
                            selectedArea,
                            effectiveRole,
                            activeOrgProfile.sectorId,
                            activeOrgProfile,
                            {
                              disabledModuleIds,
                              isAllowedOverride: (id) => isModuleVisible(id),
                            },
                            activityContext
                          );
                          const rawModFns = FUNCTIONS_BY_MODULE_ID[mod.id] ?? [];
                          const modFns = effectiveIncludeHidden
                            ? rawModFns
                            : rawModFns.filter(
                                (fn) =>
                                  !evaluateFunctionForSelection(
                                    fn,
                                    effectiveRole,
                                    activeOrgProfile.sectorId,
                                    activeOrgProfile,
                                    activityContext
                                  ).isHiddenByPermissions
                              );
                          const fnsOpen = Boolean(expandedModuleFns[mod.id]);

                          return (
                            <div
                              key={mod.id}
                              className={`rounded-2xl border p-3 space-y-2 ${
                                active
                                  ? 'bg-gradient-to-r from-rose-500 to-rose-600 border-rose-400/50 text-white shadow-md shadow-rose-500/20'
                                  : isDark
                                  ? 'bg-[#121722] border-white/[0.08] text-slate-100'
                                  : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (modEval.visibleInLiveSidebar) {
                                      navigateTo(mod.id);
                                      closeAllDrawer();
                                    } else {
                                      setUserPermissionsModalOpen(true);
                                    }
                                  }}
                                  className="flex-1 flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                                >
                                  <span
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                      active
                                        ? 'bg-white/20 text-white'
                                        : isDark
                                        ? 'bg-[#182032] text-rose-400'
                                        : 'bg-white border border-slate-200 text-rose-500'
                                    }`}
                                  >
                                    {getModuleIcon(mod.id, 'w-4 h-4')}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <p className="font-display font-bold text-xs truncate">
                                        {getUltraModuleTitle(mod.id, mod.title)}
                                      </p>
                                      {!modEval.visibleInLiveSidebar && (
                                        <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                                      )}
                                    </div>
                                    <p className={`text-[11px] line-clamp-2 mt-0.5 ${active ? 'text-rose-100' : 'text-slate-400'}`}>
                                      {modEval.visibleInLiveSidebar ? mod.description : modEval.reasonLabel}
                                    </p>
                                  </div>
                                </button>
                                <div className="flex flex-col items-center gap-1.5 shrink-0">
                                  <HelpInfoButton helpId={mod.id} size="xs" />
                                  <button
                                    type="button"
                                    onClick={() => toggleFavorite(mod.id)}
                                    className="p-1 cursor-pointer"
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 ${
                                        isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                                      }`}
                                    />
                                  </button>
                                  <ArrowRight className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-rose-500'}`} />
                                </div>
                              </div>

                              {modFns.length > 0 && (
                                <div className={`pt-2 border-t ${active ? 'border-white/20' : isDark ? 'border-white/[0.06]' : 'border-slate-200'}`}>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedModuleFns((prev) => ({
                                        ...prev,
                                        [mod.id]: !fnsOpen,
                                      }))
                                    }
                                    className="w-full flex items-center justify-between text-[11px] font-mono cursor-pointer"
                                  >
                                    <span>Funciones internas ({modFns.length})</span>
                                    {fnsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                  </button>

                                  {fnsOpen && (
                                    <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                                      {modFns.slice(0, 20).map((fn) => {
                                        const fnEval = evaluateFunctionForSelection(
                                          fn,
                                          effectiveRole,
                                          activeOrgProfile.sectorId,
                                          activeOrgProfile,
                                          activityContext
                                        );
                                        return (
                                          <div key={fn.id} className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (modEval.visibleInLiveSidebar && fnEval.visibleForRole) {
                                                  navigateWithContext({
                                                    targetModuleId: mod.id,
                                                    subareaId: fn.code,
                                                  });
                                                  closeAllDrawer();
                                                } else {
                                                  setUserPermissionsModalOpen(true);
                                                }
                                              }}
                                              className={`flex-1 min-w-0 text-left px-2 py-1.5 rounded-lg text-[11px] flex items-center justify-between gap-2 cursor-pointer ${
                                                isDark ? 'bg-[#0B0E14]/75 text-slate-200' : 'bg-white text-slate-800'
                                              }`}
                                            >
                                              <span className="truncate">{fn.title}</span>
                                              <span
                                                className={`font-mono text-[9px] shrink-0 ${
                                                  fnEval.isHiddenByPermissions ? 'text-amber-500' : 'text-emerald-500'
                                                }`}
                                              >
                                                {fnEval.shortStatusLabel}
                                              </span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => toggleFavoriteFunction(fn.id)}
                                              title="Fijar función en Favoritos"
                                              className="p-1 text-slate-400 hover:text-amber-400 cursor-pointer shrink-0"
                                            >
                                              <Star
                                                className={`w-3.5 h-3.5 ${
                                                  favoriteFunctionIds.includes(fn.id)
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : ''
                                                }`}
                                              />
                                            </button>
                                            <HelpInfoButton helpId={`fn:${fn.id}`} size="xs" />
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                              {(() => {
                                const h = resolveHierarchyBreadcrumb(mod.id);
                                const secs = (h?.secondaryModules ?? []).filter(
                                  (sec) => effectiveIncludeHidden || isModuleVisible(sec.module.id)
                                );
                                if (secs.length === 0) return null;
                                return (
                                  <div className="flex flex-wrap gap-1 pt-1">
                                    {secs.slice(0, 2).map((sec) => (
                                      <button
                                        key={sec.module.id}
                                        type="button"
                                        onClick={() => {
                                          if (isModuleVisible(sec.module.id)) {
                                            navigateTo(sec.module.id);
                                            closeAllDrawer();
                                          } else {
                                            setUserPermissionsModalOpen(true);
                                          }
                                        }}
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium cursor-pointer ${
                                          active
                                            ? 'bg-white/15 text-white'
                                            : isDark
                                            ? 'bg-[#0B0E14]/70 text-slate-300'
                                            : 'bg-white text-slate-700 border border-slate-200'
                                        }`}
                                      >
                                        ↗ {sec.label}
                                      </button>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
            <div className="flex-1" onClick={closeAllDrawer} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
