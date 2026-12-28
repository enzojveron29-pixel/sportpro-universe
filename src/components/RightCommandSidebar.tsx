import React, { useDeferredValue, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HardDrive,
  HelpCircle,
  Lock,
  Maximize2,
  Minimize2,
  Search,
  Star,
  Timer,
  Workflow,
} from 'lucide-react';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../data/catalog';
import { useSportPro } from '../context/SportProContext';
import { useUltraEditor } from '../context/UltraEditorContext';
import { useOptionalHelpCenter } from '../context/HelpCenterContext';
import {
  evaluateFunctionForSelection,
  evaluateModuleForSelection,
  FUNCTIONS_BY_MODULE_ID,
} from '../lib/platformCatalogExplorer';
import { resolveHierarchyBreadcrumb } from '../lib/platformHierarchy';
import { getAreaIcon, getFunctionCategoryIcon, getModuleIcon } from './AreaIcons';
import { SportBallsBarBackdrop } from './shared/SportBallsBarBackdrop';
import { HelpInfoButton } from './help/HelpInfoButton';

function formatStopwatchShort(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const RightCommandSidebar: React.FC = React.memo(() => {
  const {
    activeModuleId,
    activeOrgProfile,
    activeMembership,
    simulatedRole,
    effectiveRole,
    disabledModuleIds,
    moduleHandoff,
    navigateTo,
    navigateWithContext,
    isModuleAllowed,
    favoriteFunctionIds,
    toggleFavoriteFunction,
    rightSidebarExpanded,
    setRightSidebarExpanded,
    setQuickDrawerOpen,
    setCommandPaletteOpen,
    setUserPermissionsModalOpen,
    focusMode,
    setFocusMode,
    driveConnected,
    stopwatchRunning,
    stopwatchMs,
    hiitRunning,
    hiitSecondsLeft,
    hiitPhase,
    theme,
    getModuleDisplayTitle,
  } = useSportPro();
  const { effectiveSidebarConfig, effectiveMenus, getUltraModuleTitle } = useUltraEditor();
  const helpCenter = useOptionalHelpCenter();

  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const [showHiddenInRightBar, setShowHiddenInRightBar] = useState(false);
  const effectiveShowHidden = canAuditHidden && showHiddenInRightBar;
  const [fnFilter, setFnFilter] = useState('');
  const deferredFnFilter = useDeferredValue(fnFilter);
  const [fnFilterMode, setFnFilterMode] = useState<'all' | 'hidden'>('all');

  const isModuleVisible = (moduleId: string) =>
    isModuleAllowed(moduleId) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(moduleId));

  const currentModule = useMemo(
    () => SYSTEM_MODULES.find((m) => m.id === activeModuleId) ?? SYSTEM_MODULES[0],
    [activeModuleId]
  );

  const currentArea = useMemo(
    () => SYSTEM_AREAS.find((a) => a.id === currentModule.areaId) ?? SYSTEM_AREAS[1],
    [currentModule.areaId]
  );

  const hierarchy = useMemo(
    () => resolveHierarchyBreadcrumb(currentModule.id, moduleHandoff?.subareaId),
    [currentModule.id, moduleHandoff?.subareaId]
  );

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

  const siblingModules = useMemo(() => {
    const allInArea = SYSTEM_MODULES.filter((m) => m.areaId === currentArea.id);
    return allInArea
      .map((m) => ({
        mod: m,
        allowed: isModuleAllowed(m.id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(m.id)),
        evalInfo: evaluateModuleForSelection(
          m,
          currentArea,
          effectiveRole,
          activeOrgProfile.sectorId,
          activeOrgProfile,
          {
            disabledModuleIds,
            isAllowedOverride: (id) =>
              isModuleAllowed(id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(id)),
          },
          activityContext
        ),
      }))
      .filter((entry) => effectiveShowHidden || entry.allowed);
  }, [
    currentArea,
    isModuleAllowed,
    canAuditHidden,
    effectiveMenus.hiddenModuleIds,
    effectiveShowHidden,
    effectiveRole,
    activeOrgProfile,
    disabledModuleIds,
    activityContext,
  ]);

  const evaluatedCurrentModuleFunctions = useMemo(() => {
    const raw = FUNCTIONS_BY_MODULE_ID[currentModule.id] ?? [];
    return raw.map((fn) => ({
      fn,
      evalInfo: evaluateFunctionForSelection(
        fn,
        effectiveRole,
        activeOrgProfile.sectorId,
        activeOrgProfile,
        activityContext
      ),
    }));
  }, [currentModule.id, effectiveRole, activeOrgProfile, activityContext]);

  const visibleFnsCountForCurrentModule = useMemo(
    () =>
      effectiveShowHidden
        ? evaluatedCurrentModuleFunctions.length
        : evaluatedCurrentModuleFunctions.filter((e) => !e.evalInfo.isHiddenByPermissions).length,
    [evaluatedCurrentModuleFunctions, effectiveShowHidden]
  );

  const activeModuleFunctions = useMemo(() => {
    const q = deferredFnFilter.trim().toLowerCase();
    return evaluatedCurrentModuleFunctions.filter((entry) => {
      if (canAuditHidden && fnFilterMode === 'hidden' && !entry.evalInfo.isHiddenByPermissions) return false;
      if (!effectiveShowHidden && entry.evalInfo.isHiddenByPermissions) return false;
      if (!q) return true;
      return (
        entry.fn.title.toLowerCase().includes(q) ||
        entry.fn.stageCode.toLowerCase().includes(q) ||
        entry.fn.categoryTitle.toLowerCase().includes(q)
      );
    });
  }, [
    evaluatedCurrentModuleFunctions,
    deferredFnFilter,
    canAuditHidden,
    fnFilterMode,
    effectiveShowHidden,
  ]);

  const totalFnsForCurrentModule = visibleFnsCountForCurrentModule;

  if (focusMode) {
    return (
      <button
        type="button"
        onClick={() => setFocusMode(false)}
        title="Salir de Modo Foco (⌘⇧F)"
        className="fixed top-16 right-4 z-40 px-3 py-1.5 rounded-xl bg-[#121722]/95 sp-glass text-white border border-rose-500/40 text-xs font-medium flex items-center gap-1.5 shadow-xl cursor-pointer no-print"
      >
        <Minimize2 className="w-3.5 h-3.5 text-rose-500" />
        <span>Salir Modo Foco</span>
      </button>
    );
  }

  if (!effectiveSidebarConfig.showRightSidebar) {
    return null;
  }

  const isDark = theme === 'dark';

  const timerLiveLabel = stopwatchRunning
    ? formatStopwatchShort(stopwatchMs)
    : hiitRunning
    ? `${hiitPhase === 'work' ? 'W' : 'R'} ${hiitSecondsLeft}s`
    : null;

  return (
    <aside
      id="ultra-right-sidebar"
      data-ultra-id="right-sidebar"
      style={{
        width: `${rightSidebarExpanded ? effectiveSidebarConfig.rightWidthPx : 64}px`,
        ...(effectiveSidebarConfig.rightBgColor ? { backgroundColor: effectiveSidebarConfig.rightBgColor } : {}),
        ...(effectiveSidebarConfig.borderColor ? { borderColor: effectiveSidebarConfig.borderColor } : {}),
      }}
      className={`relative hidden xl:flex flex-col justify-between shrink-0 h-[calc(100vh-3.5rem)] sticky top-14 border-l sp-glass sp-shell-bar overflow-hidden transition-[width] duration-150 ease-out no-print ${
        isDark ? '' : 'shadow-sm'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 inset-y-0 w-[2px] sp-bar-beam-y-reverse opacity-90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 inset-x-0 h-32 sp-bar-aurora"
      />
      <SportBallsBarBackdrop variant="right" isDark={isDark} />

      {/* Top Contextual Area, Sibling Modules & Internal Functions */}
      <div className="relative z-10 flex-1 overflow-y-auto p-2 space-y-2.5">
        <div
          className={`flex items-center justify-between px-1.5 py-2 border-b ${
            isDark ? 'border-white/[0.07]' : 'border-slate-200/80'
          }`}
        >
          {rightSidebarExpanded ? (
            <div className="min-w-0 flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-500 shrink-0 shadow-xs">
                {getAreaIcon(currentArea.id, 'w-3.5 h-3.5')}
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-mono text-rose-500 truncate">
                  {hierarchy?.principalArea.shortTitle || 'ÁREA'} · {hierarchy?.subarea.shortName}
                </p>
                <p className="text-xs font-display font-semibold truncate">
                  {hierarchy?.classification.domainGroup || currentArea.name}
                </p>
              </div>
            </div>
          ) : (
            <span className="w-full flex justify-center text-rose-500" title={`${hierarchy?.principalArea.title} › ${currentArea.name}`}>
              {getAreaIcon(currentArea.id, 'w-4 h-4')}
            </span>
          )}
          <div className="flex items-center gap-1 shrink-0">
            {rightSidebarExpanded && (
              <>
                <HelpInfoButton helpId={`area:${currentArea.id}`} size="xs" />
                {canAuditHidden && (
                  <button
                    type="button"
                    onClick={() => setShowHiddenInRightBar((v) => !v)}
                    title={
                      effectiveShowHidden
                        ? 'Mostrando módulos/funciones ocultos por permiso'
                        : 'Solo habilitados para el rol actual'
                    }
                    className={`p-1 rounded-lg cursor-pointer transition-colors ${
                      effectiveShowHidden
                        ? 'text-amber-500 bg-amber-500/10'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {effectiveShowHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => setRightSidebarExpanded(!rightSidebarExpanded)}
              title={rightSidebarExpanded ? 'Compactar barra derecha' : 'Expandir barra derecha'}
              className="p-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/[0.07] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0 sp-nav-btn"
            >
              {rightSidebarExpanded ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Sibling Modules List */}
        <div className="space-y-1">
          {siblingModules.map(({ mod, allowed, evalInfo }) => {
            const active = mod.id === activeModuleId;
            const modTitle = getUltraModuleTitle(mod.id, getModuleDisplayTitle(mod.id));
            const rawModFns = FUNCTIONS_BY_MODULE_ID[mod.id] ?? [];
            const modFnCount = effectiveShowHidden
              ? rawModFns.length
              : rawModFns.filter(
                  (fn) =>
                    !evaluateFunctionForSelection(
                      fn,
                      effectiveRole,
                      activeOrgProfile.sectorId,
                      activeOrgProfile,
                      activityContext
                    ).isHiddenByPermissions
                ).length;
            return (
              <div key={mod.id} className="flex items-center gap-1">
                <button
                  type="button"
                  data-ultra-module-id={mod.id}
                  onClick={() => {
                    if (allowed) {
                      navigateTo(mod.id);
                    } else {
                      setUserPermissionsModalOpen(true);
                    }
                  }}
                  title={allowed ? `${modTitle} (${modFnCount} func)` : `${modTitle} · ${evalInfo.reasonLabel}`}
                  className={`group relative flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs sp-nav-btn sp-sheen-btn cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-rose-600 to-rose-700 border-rose-400/50 text-white font-semibold shadow-sm'
                      : !allowed
                      ? isDark
                        ? 'bg-[#121622]/60 border-amber-500/20 text-slate-400 hover:border-amber-500/45'
                        : 'bg-amber-50/40 border-amber-200/80 text-slate-600 hover:border-amber-400'
                      : isDark
                      ? 'bg-[#141A27]/88 border-white/[0.05] text-slate-300 hover:border-rose-500/40 hover:bg-[#192132] hover:text-white'
                      : 'bg-white/88 border-slate-200/90 text-slate-700 hover:bg-rose-50/85 hover:border-rose-300 hover:text-rose-700 shadow-xs'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sp-right-active-rail"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-l-full bg-white"
                    />
                  )}
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`shrink-0 ${
                        active
                          ? 'text-white'
                          : !allowed
                          ? 'text-amber-500'
                          : 'text-rose-500 group-hover:scale-110 transition-transform'
                      }`}
                    >
                      {getModuleIcon(mod.id, 'w-3.5 h-3.5')}
                    </span>
                    {rightSidebarExpanded && <span className="truncate">{modTitle}</span>}
                  </div>

                  {rightSidebarExpanded && (
                    <span className="shrink-0 flex items-center gap-1 font-mono text-[10px] tabular-nums opacity-75">
                      {!allowed && <Lock className="w-3 h-3 text-amber-500" />}
                      {modFnCount > 0 && <span>{modFnCount}</span>}
                    </span>
                  )}
                </button>
                {rightSidebarExpanded && (
                  <HelpInfoButton helpId={mod.id} size="xs" />
                )}
              </div>
            );
          })}
        </div>

        {/* Active Module Internal Functions Explorer */}
        {!rightSidebarExpanded ? (
          <button
            type="button"
            onClick={() => setRightSidebarExpanded(true)}
            title={`Ver ${totalFnsForCurrentModule} funciones de ${getModuleDisplayTitle(currentModule.id)}`}
            className={`w-full flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl border text-[10px] font-mono cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#141A27]/80 border-white/[0.06] text-rose-400 hover:border-rose-500/45'
                : 'bg-slate-50 border-slate-200 text-rose-600 hover:border-rose-300'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            <span>{totalFnsForCurrentModule}</span>
          </button>
        ) : (
          <div className={`pt-2 border-t space-y-2 ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}>
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Funciones ({activeModuleFunctions.length}/{totalFnsForCurrentModule})
              </span>
              {canAuditHidden && (
                <button
                  type="button"
                  onClick={() => setFnFilterMode((m) => (m === 'all' ? 'hidden' : 'all'))}
                  className={`text-[10px] font-mono cursor-pointer ${
                    fnFilterMode === 'hidden' ? 'text-amber-500 font-semibold' : 'text-slate-400 hover:text-rose-500'
                  }`}
                >
                  {fnFilterMode === 'hidden' ? 'Solo ocultas' : 'Ver ocultas'}
                </button>
              )}
            </div>

            {totalFnsForCurrentModule > 6 && (
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={fnFilter}
                  onChange={(e) => setFnFilter(e.target.value)}
                  placeholder="Filtrar funciones..."
                  className={`w-full pl-7 pr-2.5 py-1.5 rounded-lg border text-[11px] focus:outline-none focus:border-rose-500/50 ${
                    isDark
                      ? 'bg-[#0B0E14] border-white/[0.08] text-white placeholder:text-slate-500'
                      : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400'
                  }`}
                />
              </div>
            )}

            <div className="space-y-1 max-h-64 overflow-y-auto pr-0.5 sp-scroll-contain">
              {activeModuleFunctions.length === 0 ? (
                <p className="text-[11px] text-slate-400 px-1.5 py-2">
                  Sin funciones coincidentes en este filtro.
                </p>
              ) : (
                activeModuleFunctions.slice(0, 30).map(({ fn, evalInfo }) => {
                  const isFocusedFn =
                    moduleHandoff?.targetModuleId === fn.hostModuleId &&
                    moduleHandoff?.subareaId === fn.code;
                  const isFavFn = favoriteFunctionIds.includes(fn.id);
                  return (
                  <div key={fn.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isModuleAllowed(fn.hostModuleId) && evalInfo.visibleForRole) {
                          navigateWithContext({
                            targetModuleId: fn.hostModuleId,
                            subareaId: fn.code,
                          });
                        } else {
                          setUserPermissionsModalOpen(true);
                        }
                      }}
                      title={`${fn.title} — ${evalInfo.reasonLabel}`}
                      className={`flex-1 min-w-0 text-left px-2 py-1.5 rounded-lg border flex items-start gap-2 text-[11px] cursor-pointer transition-colors ${
                        isFocusedFn
                          ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                          : evalInfo.isHiddenByPermissions
                          ? isDark
                            ? 'bg-[#121622]/70 border-amber-500/20 text-slate-400 hover:border-amber-500/45'
                            : 'bg-amber-50/50 border-amber-200 text-slate-600'
                          : isDark
                          ? 'bg-[#121722] border-white/[0.05] text-slate-200 hover:border-rose-500/40'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-rose-300'
                      }`}
                    >
                      <span
                        className={`mt-0.5 shrink-0 ${
                          isFocusedFn
                            ? 'text-white'
                            : evalInfo.isHiddenByPermissions
                            ? 'text-amber-500'
                            : 'text-rose-500'
                        }`}
                      >
                        {getFunctionCategoryIcon(fn.stageCode, 'w-3 h-3')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium leading-tight line-clamp-1">{fn.title}</p>
                        <p
                          className={`text-[9px] font-mono truncate ${
                            isFocusedFn ? 'text-white/80' : 'text-slate-400'
                          }`}
                        >
                          {fn.stageLabel} · {evalInfo.shortStatusLabel}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteFunction(fn.id)}
                      title={isFavFn ? 'Quitar función de favoritos' : 'Marcar función favorita'}
                      className={`p-1 rounded-md cursor-pointer shrink-0 transition-colors ${
                        isFavFn ? 'text-amber-400' : 'text-slate-500 hover:text-amber-400'
                      }`}
                    >
                      <Star className={`w-3 h-3 ${isFavFn ? 'fill-amber-400' : ''}`} />
                    </button>
                    <HelpInfoButton helpId={`fn:${fn.id}`} size="xs" />
                  </div>
                  );
                })
              )}
              {activeModuleFunctions.length > 30 && (
                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  className="w-full py-1 text-[10px] font-mono text-rose-500 hover:underline cursor-pointer"
                >
                  +{activeModuleFunctions.length - 30} más en Buscador ⌘K
                </button>
              )}
            </div>
          </div>
        )}

        {/* Contextual Secondary Shortcuts across Areas (without duplicating data/modules) */}
        {rightSidebarExpanded &&
          hierarchy &&
          hierarchy.secondaryModules.some((sec) => effectiveShowHidden || isModuleVisible(sec.module.id)) && (
            <div className={`pt-2 border-t space-y-1.5 ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}>
              <span className="px-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                Accesos Relacionados
              </span>
              <div className="space-y-1">
                {hierarchy.secondaryModules
                  .filter((sec) => effectiveShowHidden || isModuleVisible(sec.module.id))
                  .map((sec) => {
                    const secAllowed = isModuleVisible(sec.module.id);
                    return (
                      <button
                        key={sec.module.id}
                        type="button"
                        onClick={() => {
                          if (secAllowed) {
                            navigateTo(sec.module.id);
                          } else {
                            setUserPermissionsModalOpen(true);
                          }
                        }}
                        title={`${sec.relationship} · Ubicación principal: ${sec.principalArea.title}`}
                        className={`w-full text-left px-2 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px] cursor-pointer transition-colors ${
                          isDark
                            ? 'bg-[#121722]/70 border-white/[0.05] text-slate-300 hover:border-rose-500/40'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-rose-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{sec.label}</p>
                          <p className="text-[9px] font-mono text-slate-400 truncate">
                            {sec.principalArea.shortTitle}
                          </p>
                        </div>
                        {secAllowed ? (
                          <ArrowUpRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        ) : (
                          <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
      </div>

      {/* Fixed Bottom Local Workspace Tools */}
      <div className={`relative z-10 p-2 border-t space-y-1 ${isDark ? 'border-white/[0.07]' : 'border-slate-200/80'}`}>
        <button
          type="button"
          onClick={() => setQuickDrawerOpen(true)}
          title="Cronómetro Pro / Timer HIIT"
          className={`group w-full flex items-center justify-center xl:justify-start gap-2 px-2 py-2 rounded-xl text-xs cursor-pointer sp-nav-btn ${
            isDark ? 'hover:bg-white/[0.07] text-slate-200' : 'hover:bg-slate-200/70 text-slate-700'
          }`}
        >
          <Timer className="w-4 h-4 shrink-0 text-rose-500 group-hover:scale-110 transition-transform" />
          {rightSidebarExpanded ? (
            <span className="flex-1 text-left truncate">
              {timerLiveLabel ? `Timer (${timerLiveLabel})` : 'Cronómetro / HIIT'}
            </span>
          ) : (
            timerLiveLabel && (
              <span className="text-[9px] font-mono tabular-nums text-rose-500">{timerLiveLabel}</span>
            )
          )}
        </button>

        {isModuleVisible('mi_google_drive') && (
          <button
            type="button"
            onClick={() => navigateTo('mi_google_drive')}
            title={driveConnected ? 'Google Drive Conectado' : 'Conectar Google Drive'}
            className={`group w-full flex items-center justify-center xl:justify-start gap-2 px-2 py-2 rounded-xl text-xs cursor-pointer sp-nav-btn ${
              isDark ? 'hover:bg-white/[0.07] text-slate-200' : 'hover:bg-slate-200/70 text-slate-700'
            }`}
          >
            <div className="relative shrink-0">
              <HardDrive className="w-4 h-4 group-hover:scale-110 transition-transform" />
              {driveConnected && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400" />
              )}
            </div>
            {rightSidebarExpanded && <span>Google Drive</span>}
          </button>
        )}

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Buscar (⌘K)"
          className={`group w-full flex items-center justify-center xl:justify-start gap-2 px-2 py-2 rounded-xl text-xs cursor-pointer sp-nav-btn ${
            isDark ? 'hover:bg-white/[0.07] text-slate-200' : 'hover:bg-slate-200/70 text-slate-700'
          }`}
        >
          <Search className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" />
          {rightSidebarExpanded && <span>Buscar (⌘K)</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            if (helpCenter) {
              helpCenter.openHelpHub('hub');
            } else {
              navigateTo('centro_ayuda');
            }
          }}
          title="Centro de Información, Ayuda y Preferencias"
          className={`group w-full flex items-center justify-center xl:justify-start gap-2 px-2 py-2 rounded-xl text-xs cursor-pointer sp-nav-btn ${
            activeModuleId === 'centro_ayuda'
              ? 'bg-sky-500/15 text-sky-500 font-semibold'
              : isDark
              ? 'hover:bg-white/[0.07] text-sky-300'
              : 'hover:bg-sky-50 text-sky-700'
          }`}
        >
          <HelpCircle className="w-4 h-4 shrink-0 text-sky-500 group-hover:scale-110 transition-transform" />
          {rightSidebarExpanded && <span>Centro de Ayuda (i)</span>}
        </button>

        <button
          type="button"
          onClick={() => setFocusMode(true)}
          title="Modo Foco (⌘⇧F)"
          className={`group w-full flex items-center justify-center xl:justify-start gap-2 px-2 py-2 rounded-xl text-xs cursor-pointer sp-nav-btn ${
            isDark ? 'hover:bg-white/[0.07] text-slate-200' : 'hover:bg-slate-200/70 text-slate-700'
          }`}
        >
          <Maximize2 className="w-4 h-4 shrink-0 text-rose-500 group-hover:scale-110 transition-transform" />
          {rightSidebarExpanded && <span>Modo Foco (⌘⇧F)</span>}
        </button>
      </div>
    </aside>
  );
});
