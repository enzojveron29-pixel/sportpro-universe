import { setCloudLocalItem } from '../lib/cloudLocalWrite';
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrainCircuit,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FastForward,
  Flag,
  Layers,
  Lock,
  Maximize2,
  Megaphone,
  Minimize2,
  Palette,
  Pause,
  PenTool,
  Play,
  QrCode,
  RefreshCw,
  Rewind,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Timer,
  Trash2,
  Trophy,
  Tv,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { SportProAICentralView } from './ai/SportProAICentralView';
import { ALL_ROLES, SYSTEM_AREAS, SYSTEM_MODULES } from '../data/catalog';
import {
  ATHLONIX_ROLE_CATEGORIES,
  ATHLONIX_ROLE_PROFILES,
  getAx02RoleProfile,
} from '../data/athlonixRoleCatalog';
import { getActivityCapabilityProfile } from '../lib/roleCapabilityMatrix';
import { useSportPro } from '../context/SportProContext';
import { useUltraEditor } from '../context/UltraEditorContext';
import { ScreenTransitionMode } from '../types/sportpro';
import { MediaAttachment } from '../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from './MediaAttachmentUploader';
import { buildFreeCopilotReply } from '../lib/freeLocalAssistantEngine';
import {
  ALL_PLATFORM_FUNCTIONS,
  evaluateFunctionForSelection,
  evaluateModuleForSelection,
  FUNCTIONS_BY_MODULE_ID,
} from '../lib/platformCatalogExplorer';
import {
  getPrincipalAreaForAreaId,
  getPrincipalAreaForModule,
  PRINCIPAL_AREAS,
} from '../lib/platformHierarchy';
import {
  PRINCIPAL_AREA_SORT_OPTIONS,
  type PrincipalAreaSortMode,
  recordPrincipalAreaUsage,
  sortPrincipalAreas,
  usePrincipalAreaSort,
} from '../lib/principalAreaSort';
import { getFunctionCategoryIcon, getModuleIcon } from './AreaIcons';
import {
  CrimsonSectionBanner,
  resolveModuleCardVisual,
} from './modules/shared/NeonArenaCard';
import { QuickAttendanceModal } from './modules/QuickAttendanceModal';
import { QuickEnrollmentModal } from './modules/QuickEnrollmentModal';
import { QuickUserApprovalsModal } from './modules/QuickUserApprovalsModal';
import { isStaffRosterRole, useCentralPersonasRegistry } from '../lib/personasFirestore';
import {
  GymTvQrAttendanceCard,
  GymTvSchedulePanel,
  GymTvTimersPanel,
} from './GymTvWidgets';
import { NotificationsSlideDrawer } from './NotificationsSlideDrawer';
import { openLiveMechanicsModal } from './LiveMechanicsStudioModal';
import arenaBgImg from '../assets/images/sportpro_arena_bg_1796738276731.jpg';

export const GlobalQuickActionModals: React.FC = () => {
  const {
    quickAttendanceOpen,
    setQuickAttendanceOpen,
    quickEnrollmentOpen,
    setQuickEnrollmentOpen,
    quickApprovalsOpen,
    setQuickApprovalsOpen,
  } = useSportPro();

  return (
    <>
      {quickAttendanceOpen && (
        <QuickAttendanceModal
          open={quickAttendanceOpen}
          onClose={() => setQuickAttendanceOpen(false)}
        />
      )}
      {quickEnrollmentOpen && (
        <QuickEnrollmentModal
          open={quickEnrollmentOpen}
          onClose={() => setQuickEnrollmentOpen(false)}
        />
      )}
      {quickApprovalsOpen && (
        <QuickUserApprovalsModal
          open={quickApprovalsOpen}
          onClose={() => setQuickApprovalsOpen(false)}
        />
      )}
    </>
  );
};

export const ModuleHubModal: React.FC = () => {
  const { moduleHubOpen } = useSportPro();
  if (!moduleHubOpen) return null;
  return <ModuleHubModalInner />;
};

const ModuleHubModalInner: React.FC = () => {
  const {
    setModuleHubOpen,
    isModuleAllowed,
    effectiveRole,
    activeOrgProfile,
    activeInstitution,
    disabledModuleIds,
    navigateTo,
    favoriteModuleIds,
    toggleFavorite,
    setUserPermissionsModalOpen,
    simulatedRole,
  } = useSportPro();
  const { liveBundle, effectiveMenus } = useUltraEditor();
  const [queryText, setQueryText] = useState('');
  const deferredQueryText = useDeferredValue(queryText);
  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const [showHiddenByPerm, setShowHiddenByPerm] = useState(false);
  const effectiveShowHidden = canAuditHidden && showHiddenByPerm;
  const isModuleVisible = (id: string) =>
    isModuleAllowed(id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(id));
  const [selectedPrincipalAreaId, setSelectedPrincipalAreaId] = useState<string>('ALL');

  const customModulesAsSystem = liveBundle.customModules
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
      keywords: [...cm.categories, ...cm.subcategories, 'dinamico'],
      allowedRoles: cm.allowedRoles,
    }));
  const mergedHubModules = [...SYSTEM_MODULES, ...customModulesAsSystem];

  const q = deferredQueryText.trim().toLowerCase();

  const {
    sortMode: principalSortMode,
    setSortMode: setPrincipalSortMode,
    usage: principalUsage,
  } = usePrincipalAreaSort();

  const sortedPrincipalAreasForHub = useMemo(
    () =>
      sortPrincipalAreas(
        PRINCIPAL_AREAS.filter((pa) => !pa.superadminOnly || effectiveRole === 'Superadmin'),
        principalSortMode,
        principalUsage
      ),
    [effectiveRole, principalSortMode, principalUsage]
  );

  const orderedAreasForHub = useMemo(() => {
    const activePa =
      selectedPrincipalAreaId === 'ALL'
        ? null
        : sortedPrincipalAreasForHub.find((p) => p.id === selectedPrincipalAreaId) ?? null;
    const areaMap = new Map(SYSTEM_AREAS.map((a) => [a.id, a]));
    const ordered: typeof SYSTEM_AREAS = [];
    const targetPas = activePa ? [activePa] : sortedPrincipalAreasForHub;
    for (const pa of targetPas) {
      const subs = pa.subareaIds
        .map((subId) => areaMap.get(subId))
        .filter((sub): sub is (typeof SYSTEM_AREAS)[number] => Boolean(sub));
      if (principalSortMode === 'alpha_asc') {
        subs.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
      } else if (principalSortMode === 'alpha_desc') {
        subs.sort((a, b) => b.name.localeCompare(a.name, 'es', { sensitivity: 'base' }));
      }
      ordered.push(...subs);
    }
    return ordered;
  }, [selectedPrincipalAreaId, sortedPrincipalAreasForHub, principalSortMode]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/86 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl max-h-[88vh] rounded-2xl bg-white dark:bg-[#0B0F18] border border-slate-200/80 dark:border-rose-500/35 flex flex-col overflow-hidden shadow-2xl">
        <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.07] space-y-3">
          <CrimsonSectionBanner
            icon={<Layers className="w-5 h-5" />}
            title={`Mapa Jerárquico — ${PRINCIPAL_AREAS.length} Áreas · ${SYSTEM_AREAS.length} Subáreas`}
            subtitle={`${SYSTEM_MODULES.length} módulos y ${ALL_PLATFORM_FUNCTIONS.length} funciones internas organizadas en 4 niveles.`}
            helpId="hub_modulos"
            rightSlot={
              <div className="flex flex-wrap items-center gap-2">
                {canAuditHidden && (
                  <button
                    type="button"
                    onClick={() => setShowHiddenByPerm((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      effectiveShowHidden
                        ? 'bg-amber-500/20 border-amber-300/60 text-amber-100'
                        : 'bg-black/40 border-white/20 text-white'
                    }`}
                  >
                    {effectiveShowHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{effectiveShowHidden ? 'Incl. ocultas' : 'Solo rol'}</span>
                  </button>
                )}
                <div className="relative">
                  <Search className="w-4 h-4 text-rose-200 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    placeholder="Filtrar área, módulo o función..."
                    className="pl-9 pr-3 py-1.5 rounded-xl bg-black/45 border border-white/20 text-xs text-white placeholder:text-rose-100/70 focus:outline-none focus:border-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setModuleHubOpen(false)}
                  className="p-2 rounded-xl bg-black/40 border border-white/20 text-white hover:bg-black/60 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            }
          />

          {/* Nivel 1: Filtro y orden por Área Principal */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <select
              aria-label="Ordenar Áreas Principales"
              value={principalSortMode}
              onChange={(e) => setPrincipalSortMode(e.target.value as PrincipalAreaSortMode)}
              className="px-2 py-1 rounded-lg border border-slate-300 dark:border-white/[0.12] bg-white dark:bg-[#121826] text-[11px] font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer shrink-0"
            >
              {PRINCIPAL_AREA_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Orden: {opt.shortLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSelectedPrincipalAreaId('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedPrincipalAreaId === 'ALL'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-rose-500/15'
              }`}
            >
              Todas ({sortedPrincipalAreasForHub.length})
            </button>
            {sortedPrincipalAreasForHub.map((pa) => (
              <button
                key={pa.id}
                type="button"
                onClick={() => {
                  setSelectedPrincipalAreaId(pa.id);
                  recordPrincipalAreaUsage(pa.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedPrincipalAreaId === pa.id
                    ? 'bg-rose-600 text-white font-semibold'
                    : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-rose-500/15'
                }`}
              >
                {principalSortMode === 'default' ? `${pa.order}. ${pa.shortTitle}` : pa.shortTitle}
                {principalSortMode === 'most_used' && (principalUsage[pa.id]?.count ?? 0) > 0
                  ? ` (${principalUsage[pa.id].count})`
                  : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sp-scroll-contain p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orderedAreasForHub.map((area, areaIdx) => {
            const principalArea = getPrincipalAreaForAreaId(area.id);
            const mods = mergedHubModules.filter((m) => {
              if (m.areaId !== area.id) return false;
              if (!effectiveShowHidden && !isModuleVisible(m.id)) return false;
              if (!q) return true;
              const rawFns = FUNCTIONS_BY_MODULE_ID[m.id] ?? [];
              const visibleFns = effectiveShowHidden
                ? rawFns
                : rawFns.filter(
                    (fn) =>
                      !evaluateFunctionForSelection(
                        fn,
                        effectiveRole,
                        activeOrgProfile.sectorId,
                        activeOrgProfile
                      ).isHiddenByPermissions
                  );
              return (
                area.name.toLowerCase().includes(q) ||
                principalArea.title.toLowerCase().includes(q) ||
                m.title.toLowerCase().includes(q) ||
                m.keywords.some((k) => k.includes(q)) ||
                visibleFns.some((fn) => fn.title.toLowerCase().includes(q))
              );
            });
            if (mods.length === 0) return null;
            const visual = resolveModuleCardVisual(mods[0].id, area.id, areaIdx);
            const totalAreaFns = mods.reduce((sum, m) => {
              const rawFns = FUNCTIONS_BY_MODULE_ID[m.id] ?? [];
              if (effectiveShowHidden) return sum + rawFns.length;
              return (
                sum +
                rawFns.filter(
                  (fn) =>
                    !evaluateFunctionForSelection(
                      fn,
                      effectiveRole,
                      activeOrgProfile.sectorId,
                      activeOrgProfile
                    ).isHiddenByPermissions
                ).length
              );
            }, 0);
            return (
              <div
                key={area.id}
                style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                className="group sp-perf-card sp-neon-card overflow-hidden flex flex-col"
              >
                <div className="relative h-24 w-full overflow-hidden bg-[#090D16] px-4 py-3 flex flex-col justify-end">
                  <img
                    src={visual.imageUrl}
                    alt={area.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 sp-card-visual-scrim" />
                  <div className="relative z-10">
                    <p
                      className="font-mono text-[10px] font-bold uppercase tracking-wider truncate"
                      style={{ color: visual.accentHex === '#D9142F' || visual.accentHex === '#C83246' ? '#EAA3AE' : visual.accentHex }}
                    >
                      {principalArea.shortTitle} · {mods.length} mód · {totalAreaFns} func
                    </p>
                    <h4 className="font-display text-sm font-extrabold text-white line-clamp-1">
                      {area.name}
                    </h4>
                  </div>
                </div>
                <div className="p-3 space-y-1 flex-1">
                  {mods.map((m) => {
                    const evalInfo = evaluateModuleForSelection(
                      m,
                      area,
                      effectiveRole,
                      activeOrgProfile.sectorId,
                      activeOrgProfile,
                      {
                        disabledModuleIds,
                        isAllowedOverride: (id) => isModuleVisible(id),
                      }
                    );
                    const rawModFns = FUNCTIONS_BY_MODULE_ID[m.id] ?? [];
                    const modFnsCount = effectiveShowHidden
                      ? rawModFns.length
                      : rawModFns.filter(
                          (fn) =>
                            !evaluateFunctionForSelection(
                              fn,
                              effectiveRole,
                              activeOrgProfile.sectorId,
                              activeOrgProfile
                            ).isHiddenByPermissions
                        ).length;
                    return (
                      <div key={m.id} className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (evalInfo.visibleInLiveSidebar) {
                              navigateTo(m.id);
                              setModuleHubOpen(false);
                            } else {
                              setModuleHubOpen(false);
                              setUserPermissionsModalOpen(true);
                            }
                          }}
                          title={evalInfo.reasonLabel}
                          className={`flex-1 flex items-center justify-between gap-2 text-left text-xs py-1.5 px-2.5 rounded-lg cursor-pointer transition-colors font-medium ${
                            evalInfo.visibleInLiveSidebar
                              ? 'hover:bg-rose-500/12 hover:text-rose-500 dark:hover:text-rose-400 text-slate-700 dark:text-slate-200'
                              : 'text-amber-600 dark:text-amber-400/90 hover:bg-amber-500/10'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="text-rose-500 shrink-0">{getModuleIcon(m.id, 'w-3.5 h-3.5')}</span>
                            <span className="truncate">{m.title}</span>
                          </span>
                          <span className="flex items-center gap-1 shrink-0 font-mono text-[10px] text-slate-400">
                            {!evalInfo.visibleInLiveSidebar && <Lock className="w-3 h-3 text-amber-500" />}
                            <span>{modFnsCount}f</span>
                          </span>
                        </button>
                        <button type="button" onClick={() => toggleFavorite(m.id)} className="text-slate-400 hover:text-amber-400 cursor-pointer p-1">
                          <Star className={`w-3.5 h-3.5 ${favoriteModuleIds.includes(m.id) ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const CommandPaletteModal: React.FC = () => {
  const { commandPaletteOpen } = useSportPro();
  if (!commandPaletteOpen) return null;
  return <CommandPaletteModalInner />;
};

const CommandPaletteModalInner: React.FC = () => {
  const {
    setCommandPaletteOpen,
    isModuleAllowed,
    effectiveRole,
    simulatedRole,
    activeOrgProfile,
    activeMembership,
    navigateTo,
    navigateWithContext,
    setUserPermissionsModalOpen,
    moduleItems,
    activeInstitution,
    favoriteModuleIds,
    recentModuleIds,
    favoriteFunctionIds,
    toggleFavoriteFunction,
    recentFunctions,
  } = useSportPro();
  const { liveBundle, effectiveMenus } = useUltraEditor();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  const areaById = useMemo(
    () => new Map(SYSTEM_AREAS.map((a) => [a.id, a])),
    []
  );

  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;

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

  const results = useMemo(() => {
    const isModVisible = (id: string) =>
      isModuleAllowed(id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(id));

    const isFnVisible = (fn: (typeof ALL_PLATFORM_FUNCTIONS)[number]) =>
      isModVisible(fn.hostModuleId) &&
      !evaluateFunctionForSelection(
        fn,
        effectiveRole,
        activeOrgProfile.sectorId,
        activeOrgProfile,
        activityContext
      ).isHiddenByPermissions;

    const q = deferredSearch.trim().toLowerCase();
    const customAsSys = liveBundle.customModules
      .filter(
        (cm) =>
          (cm.published || canAuditHidden) &&
          (cm.institutionIds.includes('*') || cm.institutionIds.includes(activeInstitution.id))
      )
      .map((cm) => ({
        id: cm.id,
        areaId: cm.areaId,
        title: cm.name,
        shortTitle: cm.shortName || cm.name.slice(0, 16),
        description: cm.description,
        keywords: [...cm.categories, ...cm.subcategories],
        allowedRoles: cm.allowedRoles,
      }));
    const allMods = [...SYSTEM_MODULES, ...customAsSys].filter((m) => isModVisible(m.id));

    const principalAreas = q
      ? PRINCIPAL_AREAS.filter(
          (pa) =>
            (!pa.superadminOnly || canAuditHidden) &&
            allMods.some((m) => pa.subareaIds.includes(m.areaId)) &&
            (pa.title.toLowerCase().includes(q) || pa.description.toLowerCase().includes(q))
        ).slice(0, 4)
      : [];

    const mods = allMods
      .filter(
        (m) =>
          !q ||
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.keywords.some((k) => k.toLowerCase().includes(q)) ||
          (areaById.get(m.areaId)?.name.toLowerCase().includes(q) ?? false) ||
          getPrincipalAreaForAreaId(m.areaId).title.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aFav = favoriteModuleIds.includes(a.id) ? 1 : 0;
        const bFav = favoriteModuleIds.includes(b.id) ? 1 : 0;
        return bFav - aFav;
      })
      .slice(0, 12);

    const functions = q
      ? ALL_PLATFORM_FUNCTIONS.filter(
          (fn) =>
            isFnVisible(fn) &&
            (fn.title.toLowerCase().includes(q) ||
              fn.categoryTitle.toLowerCase().includes(q) ||
              fn.stageCode.toLowerCase().includes(q) ||
              fn.description.toLowerCase().includes(q))
        ).slice(0, 14)
      : [];

    const items = moduleItems
      .filter(
        (it) =>
          !it.deleted &&
          it.institutionId === activeInstitution.id &&
          isModVisible(it.moduleId) &&
          (!q || it.title.toLowerCase().includes(q))
      )
      .slice(0, 6);

    const favMods = favoriteModuleIds
      .map((id) => allMods.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .slice(0, 4);

    const recMods = recentModuleIds
      .filter((id) => !favoriteModuleIds.includes(id))
      .map((id) => allMods.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .slice(0, 4);

    const favFns = favoriteFunctionIds
      .map((id) => ALL_PLATFORM_FUNCTIONS.find((f) => f.id === id))
      .filter((fn): fn is NonNullable<typeof fn> => Boolean(fn) && isFnVisible(fn!))
      .slice(0, 4);

    const recFns = recentFunctions
      .filter((rf) => !favoriteFunctionIds.includes(rf.functionId))
      .map((rf) => ALL_PLATFORM_FUNCTIONS.find((f) => f.id === rf.functionId || f.code === rf.code))
      .filter((fn): fn is NonNullable<typeof fn> => Boolean(fn) && isFnVisible(fn!))
      .slice(0, 4);

    return {
      q,
      principalAreas,
      mods,
      functions,
      items,
      favMods,
      recMods,
      favFns,
      recFns,
    };
  }, [
    deferredSearch,
    moduleItems,
    activeInstitution.id,
    liveBundle.customModules,
    effectiveMenus.hiddenModuleIds,
    canAuditHidden,
    effectiveRole,
    activeOrgProfile,
    activityContext,
    areaById,
    favoriteModuleIds,
    recentModuleIds,
    favoriteFunctionIds,
    recentFunctions,
    isModuleAllowed,
  ]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/84 flex items-start justify-center pt-16 p-4" onClick={() => setCommandPaletteOpen(false)}>
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.1] overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="p-3.5 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center gap-2.5">
          <Search className="w-4 h-4 text-rose-500" />
          <input
            autoFocus
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar área, módulo, función interna, deportista o documento..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
          />
          <button type="button" onClick={() => setCommandPaletteOpen(false)} className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-white/[0.08] text-[11px] font-mono text-slate-400 cursor-pointer">ESC</button>
        </div>

        <div className="max-h-[30rem] overflow-y-auto p-3 space-y-4">
          {/* Quick Favorites & Recents when search is empty */}
          {!results.q && (results.favMods.length > 0 || results.recMods.length > 0 || results.favFns.length > 0 || results.recFns.length > 0) && (
            <div className="space-y-2 pb-2 border-b border-slate-200/80 dark:border-white/[0.07]">
              <p className="text-[11px] font-semibold text-slate-400 px-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-500" />
                <span>Favoritos y Recientes (Módulos y Funciones)</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {[...results.favMods, ...results.recMods].slice(0, 4).map((m) => {
                  const isFav = favoriteModuleIds.includes(m.id);
                  const pa = getPrincipalAreaForAreaId(m.areaId);
                  return (
                    <button
                      key={`qmod-${m.id}`}
                      type="button"
                      onClick={() => {
                        if (isModuleAllowed(m.id)) {
                          navigateTo(m.id);
                          setCommandPaletteOpen(false);
                        } else {
                          setCommandPaletteOpen(false);
                          setUserPermissionsModalOpen(true);
                        }
                      }}
                      className="text-left px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-[#182032] flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {isFav ? (
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                        ) : (
                          <span className="text-rose-500 shrink-0">{getModuleIcon(m.id, 'w-3.5 h-3.5')}</span>
                        )}
                        <span className="font-medium text-slate-900 dark:text-white truncate">{m.title}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">{pa.shortTitle}</span>
                    </button>
                  );
                })}
                {[...results.favFns, ...results.recFns].slice(0, 4).map((fn) => {
                  const isFavFn = favoriteFunctionIds.includes(fn.id);
                  const pa = getPrincipalAreaForModule(fn.hostModuleId);
                  return (
                    <button
                      key={`qfn-${fn.id}`}
                      type="button"
                      onClick={() => {
                        if (isModuleAllowed(fn.hostModuleId)) {
                          navigateWithContext({
                            targetModuleId: fn.hostModuleId,
                            subareaId: fn.code,
                          });
                          setCommandPaletteOpen(false);
                        } else {
                          setCommandPaletteOpen(false);
                          setUserPermissionsModalOpen(true);
                        }
                      }}
                      className="text-left px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-[#182032] flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {isFavFn ? (
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                        ) : (
                          <span className="text-emerald-500 shrink-0">
                            {getFunctionCategoryIcon(fn.stageCode, 'w-3.5 h-3.5')}
                          </span>
                        )}
                        <span className="truncate text-slate-800 dark:text-slate-200">{fn.title}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">{pa.shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Principal Areas matches */}
          {results.principalAreas.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-slate-400 px-2 mb-1">Áreas Principales ({results.principalAreas.length})</p>
              {results.principalAreas.map((pa) => {
                const firstMod = SYSTEM_MODULES.find(
                  (m) =>
                    pa.subareaIds.includes(m.areaId) &&
                    isModuleAllowed(m.id) &&
                    (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(m.id))
                );
                if (!firstMod) return null;
                return (
                  <button
                    key={pa.id}
                    type="button"
                    onClick={() => {
                      navigateTo(firstMod.id);
                      setCommandPaletteOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#182032] flex items-center justify-between text-xs cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Layers className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="font-semibold text-slate-900 dark:text-white truncate">{pa.title}</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {pa.subareaIds.length} subáreas · Abre {firstMod.shortTitle}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold text-slate-400 px-2 mb-1">Módulos ({results.mods.length})</p>
            {results.mods.map((m) => {
              const allowed = isModuleAllowed(m.id);
              const pa = getPrincipalAreaForAreaId(m.areaId);
              const sub = areaById.get(m.areaId);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (allowed) {
                      navigateTo(m.id);
                      setCommandPaletteOpen(false);
                    } else {
                      setCommandPaletteOpen(false);
                      setUserPermissionsModalOpen(true);
                    }
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#182032] flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-rose-500 shrink-0">{getModuleIcon(m.id, 'w-3.5 h-3.5')}</span>
                    <span className="font-medium text-slate-900 dark:text-white truncate">{m.title}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[10.5px] font-mono text-slate-400 shrink-0">
                    {!allowed && <Lock className="w-3 h-3 text-amber-500" />}
                    <span className="truncate max-w-[200px]">
                      {pa.shortTitle}{sub ? ` › ${sub.shortName}` : ''}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {results.functions.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-slate-400 px-2 mb-1">
                Funciones Internas del Sistema ({ALL_PLATFORM_FUNCTIONS.length} totales)
              </p>
              {results.functions.map((fn) => {
                const fnEval = evaluateFunctionForSelection(
                  fn,
                  effectiveRole,
                  activeOrgProfile.sectorId,
                  activeOrgProfile
                );
                const hostAllowed = isModuleAllowed(fn.hostModuleId);
                const pa = getPrincipalAreaForModule(fn.hostModuleId);
                const hostMod = SYSTEM_MODULES.find((m) => m.id === fn.hostModuleId);
                const isFavFn = favoriteFunctionIds.includes(fn.id);
                return (
                  <div key={fn.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (hostAllowed && fnEval.visibleForRole) {
                          navigateWithContext({
                            targetModuleId: fn.hostModuleId,
                            subareaId: fn.code,
                          });
                          setCommandPaletteOpen(false);
                        } else {
                          setCommandPaletteOpen(false);
                          setUserPermissionsModalOpen(true);
                        }
                      }}
                      className="flex-1 min-w-0 text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#182032] flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="text-rose-500 shrink-0">
                          {getFunctionCategoryIcon(fn.stageCode, 'w-3.5 h-3.5')}
                        </span>
                        <span className="truncate text-slate-800 dark:text-slate-200">{fn.title}</span>
                      </span>
                      <span
                        className={`font-mono text-[10px] shrink-0 ${
                          !hostAllowed || fnEval.isHiddenByPermissions
                            ? 'text-amber-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {pa.shortTitle} › {hostMod?.shortTitle ?? fn.hostModuleId}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteFunction(fn.id)}
                      title={isFavFn ? 'Quitar de favoritos' : 'Fijar en favoritos'}
                      className="p-1.5 text-slate-400 hover:text-amber-400 cursor-pointer shrink-0"
                    >
                      <Star className={`w-3.5 h-3.5 ${isFavFn ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {results.items.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-slate-400 px-2 mb-1">Registros de Sede ({activeInstitution.crestInitials})</p>
              {results.items.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    navigateTo(it.moduleId);
                    setCommandPaletteOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#182032] flex items-center justify-between text-xs cursor-pointer transition-colors"
                >
                  <span className="text-slate-800 dark:text-slate-200">{it.title}</span>
                  <span className="font-mono text-[11px] text-emerald-500">{it.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Jornada360Modal: React.FC = () => {
  const { jornada360Open } = useSportPro();
  if (!jornada360Open) return null;
  return <Jornada360ModalInner />;
};

const Jornada360ModalInner: React.FC = () => {
  const { setJornada360Open, activeInstitution, navigateTo, moduleItems } = useSportPro();
  const storageKey = `sportpro_jornada_tasks_${activeInstitution.id}`;
  const defaultTasks = [
    { id: 't1', label: 'Confirmar asistencia turno mañana (Sala Fuerza & Campo)', done: true },
    { id: 't2', label: 'Validar 3 aptos médicos próximos a vencer', done: false },
    { id: 't3', label: 'Revisar carga aguda GPS previo a Fecha 14', done: false },
    { id: 't4', label: 'Cierre de Arqueo de Caja Turno Tarde (ARS$)', done: false },
  ];

  const [tasks, setTasks] = useState<Array<{ id: string; label: string; done: boolean }>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return defaultTasks;
  });
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTasks(parsed);
          return;
        }
      }
    } catch {
      // Ignore storage error
    }
    setTasks(defaultTasks);
  }, [storageKey]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(tasks));
    } catch {
      // Ignore storage error
    }
  }, [storageKey, tasks]);

  const liveAgenda = moduleItems
    .filter(
      (it) =>
        !it.deleted &&
        it.institutionId === activeInstitution.id &&
        (it.moduleId === 'calendario' || it.moduleId === 'partidos' || it.moduleId === 'turnos')
    )
    .slice(0, 4)
    .map((it) => ({
      id: it.id,
      time: it.metricValue || it.dateStr || 'Hoy',
      title: it.title,
      mod: it.moduleId,
    }));

  const fallbackAgenda = [
    { id: 'ag_1', time: '09:00', title: 'Activación Física Sub-20', mod: 'entrenamientos' },
    { id: 'ag_2', time: '11:30', title: 'Control Kinesiología RTP', mod: 'kinesiologia_rtp' },
    { id: 'ag_3', time: '16:30', title: 'Bloque Táctico Pizarra + GPS', mod: 'tactica' },
    { id: 'ag_4', time: '19:00', title: 'Cierre Turnos Smart Gym', mod: 'gimnasio' },
  ];
  const agendaEvents = liveAgenda.length > 0 ? [...liveAgenda, ...fallbackAgenda].slice(0, 6) : fallbackAgenda;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.07] pb-3">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-emerald-500" />
            <div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">Jornada 360° — {activeInstitution.name}</h3>
              <p className="text-xs text-slate-400">Agenda operativa, foco del día y pendientes críticos</p>
            </div>
          </div>
          <button type="button" onClick={() => setJornada360Open(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400">Agenda del Día</p>
            {agendaEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  navigateTo(ev.mod);
                  setJornada360Open(false);
                }}
                className="w-full text-left p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#0B0E14]/70 hover:border-emerald-500/40 flex items-center gap-3 text-xs cursor-pointer transition-colors"
              >
                <span className="font-mono text-emerald-500 font-semibold shrink-0 tabular-nums">{ev.time}</span>
                <span className="text-slate-800 dark:text-slate-200 truncate">{ev.title}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-400">Foco Operativo ({tasks.filter((t) => t.done).length}/{tasks.length})</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTaskText.trim()) return;
                setTasks((prev) => [{ id: `t_${Date.now()}`, label: newTaskText.trim(), done: false }, ...prev]);
                setNewTaskText('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Agregar tarea del día..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] text-xs focus:outline-none focus:border-emerald-500/60"
              />
              <button type="submit" className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs cursor-pointer">
                +
              </button>
            </form>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {tasks.map((t) => (
                <div key={t.id} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
                    className={`flex-1 text-left p-2.5 rounded-xl border text-xs flex items-start gap-2 cursor-pointer ${
                      t.done ? 'border-emerald-500/30 bg-emerald-500/10 line-through text-slate-400' : 'border-slate-200/80 dark:border-white/[0.07] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${t.done ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <span>{t.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                    className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Eliminar tarea"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const QuickCommandDrawer: React.FC = () => {
  const { quickDrawerOpen } = useSportPro();
  if (!quickDrawerOpen) return null;
  return <QuickCommandDrawerInner />;
};

const QuickCommandDrawerInner: React.FC = () => {
  const {
    setQuickDrawerOpen,
    setQuickAttendanceOpen,
    setQuickEnrollmentOpen,
    setQuickApprovalsOpen,
    setQrScannerOpen,
    navigateTo,
    isModuleAllowed,
    effectiveRole,
    user,
    activeInstitution,
    stopwatchRunning,
    stopwatchMs,
    stopwatchLaps,
    toggleStopwatch,
    resetStopwatch,
    addStopwatchLap,
    hiitRunning,
    hiitPhase,
    hiitSecondsLeft,
    hiitRound,
    hiitTotalRounds,
    hiitWorkSec,
    hiitRestSec,
    setHiitConfig,
    toggleHiit,
    resetHiit,
    quickNotes,
    addQuickNote,
    deleteQuickNote,
    theme,
  } = useSportPro();

  const [noteInput, setNoteInput] = useState('');
  const [noteMedia, setNoteMedia] = useState<MediaAttachment[]>([]);
  const [workIn, setWorkIn] = useState(hiitWorkSec);
  const [restIn, setRestIn] = useState(hiitRestSec);
  const [roundsIn, setRoundsIn] = useState(hiitTotalRounds);

  const isStaff = isStaffRosterRole(effectiveRole);
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole
  );
  const pendingApprovalsCount = registry.joinRequests.filter(
    (r) => r.status === 'Pendiente'
  ).length;

  const totalSec = Math.floor(stopwatchMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  const tenths = String(Math.floor((stopwatchMs % 1000) / 10)).padStart(2, '0');

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-[420px] max-w-full bg-white dark:bg-[#121722] border-l border-slate-200/80 dark:border-white/[0.08] shadow-2xl flex flex-col">
      <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Timer className="w-5 h-5 text-emerald-500" />
          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
            Centro Rápido, Cronómetro & Bitácora
          </h3>
        </div>
        <button type="button" onClick={() => setQuickDrawerOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Acciones Operativas Rápidas */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Acciones Rápidas Operativas
          </p>
          <div className="grid grid-cols-2 gap-2">
            {isModuleAllowed('asistencia') && (
              <button
                type="button"
                onClick={() => setQuickAttendanceOpen(true)}
                className="p-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-left flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300 cursor-pointer transition-colors"
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                <span className="truncate">Registrar Asistencia</span>
              </button>
            )}
            {isStaff && isModuleAllowed('inscripcion_integral') && (
              <button
                type="button"
                onClick={() => setQuickEnrollmentOpen(true)}
                className="p-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-left flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-300 cursor-pointer transition-colors"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span className="truncate">Inscripción Integral</span>
              </button>
            )}
            {isStaff && isModuleAllowed('aprobacion_usuarios') && (
              <button
                type="button"
                onClick={() => setQuickApprovalsOpen(true)}
                className="p-2.5 rounded-xl border border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20 text-left flex items-center justify-between gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300 cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">Aprobaciones</span>
                </span>
                {pendingApprovalsCount > 0 && (
                  <span className="font-mono text-[11px] text-amber-400 tabular-nums shrink-0">
                    {pendingApprovalsCount}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setQrScannerOpen(true)}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121722] hover:border-violet-400 text-left flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
            >
              <QrCode className="w-4 h-4 text-violet-400 shrink-0" />
              <span className="truncate">Escáner QR</span>
            </button>
            {isModuleAllowed('finanzas') && (
              <button
                type="button"
                onClick={() => {
                  setQuickDrawerOpen(false);
                  navigateTo('finanzas');
                }}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121722] hover:border-emerald-400 text-left flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
              >
                <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">Tesorería</span>
              </button>
            )}
            {isModuleAllowed('partidos') && (
              <button
                type="button"
                onClick={() => {
                  setQuickDrawerOpen(false);
                  navigateTo('partidos');
                }}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121722] hover:border-amber-400 text-left flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
              >
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">Partidos</span>
              </button>
            )}
            {isModuleAllowed('inteligencia_estrategica') && (
              <button
                type="button"
                onClick={() => {
                  setQuickDrawerOpen(false);
                  navigateTo('inteligencia_estrategica');
                }}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#121722] hover:border-rose-400 text-left flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
              >
                <BrainCircuit className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">Estrategia</span>
              </button>
            )}
            {isModuleAllowed('emergencias') && (
              <button
                type="button"
                onClick={() => {
                  setQuickDrawerOpen(false);
                  navigateTo('emergencias');
                }}
                className="p-2.5 rounded-xl border border-rose-500/35 bg-rose-600/15 hover:bg-rose-600/25 text-left flex items-center gap-2 text-xs font-semibold text-rose-500 dark:text-rose-300 cursor-pointer transition-colors"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span className="truncate">SOS Emergencia</span>
              </button>
            )}
            <div className="col-span-2 pt-2 mt-1 border-t border-slate-200/80 dark:border-white/[0.08] space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Mecánicas de Campo (Acceso Directo)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { tab: 'equipos', label: 'Equipos' },
                    { tab: 'marcador', label: 'Marcador' },
                    { tab: 'circuitos', label: 'Circuitos' },
                    { tab: 'reaccion', label: 'Reflejos' },
                    { tab: 'metronomo', label: 'Metrónomo' },
                    { tab: 'respiracion', label: 'Respiración' },
                    { tab: 'ritmos', label: 'Ritmos' },
                    { tab: 'sorteo', label: 'Sorteos' },
                    { tab: 'carga', label: 'ACWR' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => {
                      setQuickDrawerOpen(false);
                      openLiveMechanicsModal(item.tab);
                    }}
                    className="px-2 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-[11px] font-semibold text-rose-600 dark:text-rose-300 cursor-pointer transition-colors whitespace-nowrap truncate"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Cronómetro Pro */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cronómetro Pro (Persistente entre módulos)</p>
          <p className="text-3xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
            {mins}:{secs}.{tenths}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={toggleStopwatch} className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer">
              {stopwatchRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{stopwatchRunning ? 'Pausar' : 'Iniciar'}</span>
            </button>
            <button type="button" onClick={addStopwatchLap} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/[0.1] text-xs flex items-center gap-1 cursor-pointer">
              <Flag className="w-3.5 h-3.5" />
              <span>Vuelta</span>
            </button>
            <button type="button" onClick={resetStopwatch} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/[0.1] text-xs cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
          {stopwatchLaps.length > 0 && (
            <div className="max-h-24 overflow-y-auto text-xs font-mono space-y-1 pt-2 border-t border-slate-200/80 dark:border-white/[0.07]">
              {stopwatchLaps.map((lap, idx) => (
                <div key={idx} className="flex justify-between text-slate-500 tabular-nums">
                  <span>Vuelta {stopwatchLaps.length - idx}</span>
                  <span>{(lap / 1000).toFixed(2)}s</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Timer HIIT */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Timer HIIT Intervalos</p>
            <span className={`text-xs font-mono font-bold tabular-nums ${hiitPhase === 'work' ? 'text-emerald-500' : 'text-sky-400'}`}>
              {hiitPhase === 'work' ? 'TRABAJO' : 'PAUSA'} · Ronda {hiitRound}/{hiitTotalRounds}
            </span>
          </div>
          <p className="text-3xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
            {hiitSecondsLeft}s
          </p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="text-[10px] text-slate-400">Trabajo (s)</label>
              <input type="number" value={workIn} onChange={(e) => setWorkIn(Number(e.target.value))} className="w-full px-2 py-1 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">Pausa (s)</label>
              <input type="number" value={restIn} onChange={(e) => setRestIn(Number(e.target.value))} className="w-full px-2 py-1 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">Rondas</label>
              <input type="number" value={roundsIn} onChange={(e) => setRoundsIn(Number(e.target.value))} className="w-full px-2 py-1 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={toggleHiit} className="flex-1 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold text-xs cursor-pointer">
              {hiitRunning ? 'Pausar HIIT' : 'Arrancar HIIT'}
            </button>
            <button type="button" onClick={() => setHiitConfig(workIn, restIn, roundsIn)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/[0.1] text-xs cursor-pointer">
              Aplicar
            </button>
            <button type="button" onClick={resetHiit} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/[0.1] text-xs cursor-pointer">
              Reset
            </button>
          </div>
        </div>

        {/* Bitácora Rápida */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Bitácora Rápida del Día</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Anotar observación rápida..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] text-xs"
            />
            <button
              type="button"
              onClick={() => {
                addQuickNote(noteInput, noteMedia);
                setNoteInput('');
                setNoteMedia([]);
              }}
              className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Guardar
            </button>
          </div>
          <MediaAttachmentUploader
            compact
            isDark={theme === 'dark'}
            label="Foto, Video o GIF en nota"
            attachments={noteMedia}
            onChange={setNoteMedia}
          />
          <div className="space-y-1.5">
            {quickNotes.map((n) => (
              <div key={n.id} className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#0B0E14]/60 text-xs space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] text-emerald-500 mr-1.5">{n.createdAt}</span>
                    <span className="text-slate-700 dark:text-slate-200">{n.text}</span>
                  </div>
                  <button type="button" onClick={() => deleteQuickNote(n.id)} className="text-slate-400 hover:text-rose-500 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <MediaAttachmentGallery entityId={n.id} compact />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AICopilotDrawer: React.FC = () => {
  const { aiDrawerOpen } = useSportPro();
  if (!aiDrawerOpen) return null;
  return <AICopilotDrawerInner />;
};

const AICopilotDrawerInner: React.FC = () => {
  const { setAiDrawerOpen, navigateTo } = useSportPro();

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-[520px] max-w-full bg-white dark:bg-[#0B0E14] border-l border-slate-200/80 dark:border-white/[0.08] shadow-2xl flex flex-col">
      <SportProAICentralView
        mode="drawer"
        onClose={() => setAiDrawerOpen(false)}
        onExpandFull={() => {
          navigateTo('sportpro_ai_central');
          setAiDrawerOpen(false);
        }}
      />
    </div>
  );
};

export const SportScienceCalculatorsModal: React.FC = () => {
  const { calculatorsOpen, setCalculatorsOpen } = useSportPro();
  const [vamDist, setVamDist] = useState(1500);
  const [vamTimeMin, setVamTimeMin] = useState(5);
  const [fcMax, setFcMax] = useState(194);
  const [fcRest, setFcRest] = useState(52);
  const [loadKg, setLoadKg] = useState(100);
  const [reps, setReps] = useState(5);
  const [preWeight, setPreWeight] = useState(76.4);
  const [postWeight, setPostWeight] = useState(75.1);

  if (!calculatorsOpen) return null;

  const vamKmh = ((vamDist / 1000) / (vamTimeMin / 60)).toFixed(2);
  const oneRm = (loadKg * (1 + reps / 30)).toFixed(1);
  const sweatLossL = Math.max(0, preWeight - postWeight).toFixed(2);
  const rehydrationMl = Math.round(Number(sweatLossL) * 1500);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.07] pb-3">
          <h3 className="text-base font-display font-bold flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-500" />
            <span>Calculadoras de Ciencias del Deporte</span>
          </h3>
          <button type="button" onClick={() => setCalculatorsOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0B0E14]/70 space-y-2">
            <p className="font-semibold text-emerald-500">VAM (Velocidad Aeróbica Máxima)</p>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={vamDist} onChange={(e) => setVamDist(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
              <input type="number" value={vamTimeMin} onChange={(e) => setVamTimeMin(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
            </div>
            <p className="font-mono text-base font-bold tabular-nums">VAM: {vamKmh} km/h</p>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0B0E14]/70 space-y-2">
            <p className="font-semibold text-sky-500">Zonas FC (Karvonen)</p>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={fcMax} onChange={(e) => setFcMax(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
              <input type="number" value={fcRest} onChange={(e) => setFcRest(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
            </div>
            <p className="font-mono tabular-nums">
              Z2 (65%): {Math.round(fcRest + (fcMax - fcRest) * 0.65)} lpm · Z4 (85%): {Math.round(fcRest + (fcMax - fcRest) * 0.85)} lpm
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0B0E14]/70 space-y-2">
            <p className="font-semibold text-amber-500">Estimador 1RM (Epley)</p>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={loadKg} onChange={(e) => setLoadKg(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
              <input type="number" value={reps} onChange={(e) => setReps(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
            </div>
            <p className="font-mono text-base font-bold tabular-nums">1RM Estimado: {oneRm} kg</p>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0B0E14]/70 space-y-2">
            <p className="font-semibold text-indigo-400">Hidratación & Tasa de Sudoración</p>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="0.1" value={preWeight} onChange={(e) => setPreWeight(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
              <input type="number" step="0.1" value={postWeight} onChange={(e) => setPostWeight(Number(e.target.value))} className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09] font-mono" />
            </div>
            <p className="font-mono tabular-nums">Pérdida: {sweatLossL} L · Reponer: {rehydrationMl} ml (150%)</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SignaturePadModal: React.FC = () => {
  const { signaturePadOpen, setSignaturePadOpen, setLastSignatureDataUrl, logAudit } = useSportPro();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);

  if (!signaturePadOpen) return null;

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.strokeStyle = '#2E8B6D';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const onPointerUp = () => setDrawing(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const saveSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setLastSignatureDataUrl(canvas.toDataURL('image/png'));
    logAudit('Firma Digital', 'documentos', 'Firma manuscrita capturada para deslinde/autorización.');
    setSignaturePadOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/82 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-display font-bold flex items-center gap-2">
            <PenTool className="w-4 h-4 text-emerald-500" />
            <span>Pad de Firma Digital Oficial</span>
          </h3>
          <button type="button" onClick={() => setSignaturePadOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        <canvas
          ref={canvasRef}
          width={460}
          height={180}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="w-full h-44 rounded-xl bg-[#0B0E14] border border-white/[0.1] touch-none cursor-crosshair"
        />
        <div className="flex justify-between gap-2">
          <button type="button" onClick={clearCanvas} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-white/[0.1] text-xs cursor-pointer">Limpiar</button>
          <button type="button" onClick={saveSignature} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs cursor-pointer">Guardar Firma</button>
        </div>
      </div>
    </div>
  );
};

export const QRScannerModal: React.FC = () => {
  const { qrScannerOpen } = useSportPro();
  if (!qrScannerOpen) return null;
  return <QRScannerModalInner />;
};

const QRScannerModalInner: React.FC = () => {
  const { setQrScannerOpen, openSmartQR, activeInstitution } = useSportPro();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('QR-CAV-1042');

  useEffect(() => {
    let stream: MediaStream | null = null;
    setCamError(null);
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(() => {
          setCamError('Cámara no disponible en este entorno; utiliza la lectura directa por código.');
        });
    }
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const triggerScan = (code: string) => {
    setQrScannerOpen(false);
    openSmartQR({
      code,
      type: code.includes('MAC') ? 'machine' : 'athlete',
      institutionId: activeInstitution.id,
      targetId: code,
      title: code.includes('MAC') ? `Máquina Smart Gym (${code})` : `Credencial Deportista (${code})`,
      subtitle: `${activeInstitution.name} · Lectura verificada por Escáner QR`,
      metadata: {
        Sede: activeInstitution.name,
        Fecha: new Date().toLocaleDateString('es-AR'),
        Estado: 'Válido',
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/82 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-display font-bold flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-500" />
            <span>Escáner QR Integrado</span>
          </h3>
          <button type="button" onClick={() => setQrScannerOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        <div className="aspect-video rounded-xl bg-[#0B0E14] border border-white/[0.08] overflow-hidden flex items-center justify-center">
          {camError ? (
            <p className="text-xs text-slate-400 px-4 text-center">{camError}</p>
          ) : (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          )}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value.toUpperCase())}
            className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] text-xs font-mono"
          />
          <button type="button" onClick={() => triggerScan(manualCode)} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs cursor-pointer">
            Procesar QR
          </button>
        </div>
      </div>
    </div>
  );
};

export const GymScreenTVModal: React.FC = () => {
  const {
    gymTvModalOpen,
    setGymTvModalOpen,
    activeInstitution,
    currentTrack,
    playlist,
    musicPlaying,
    musicVolume,
    musicMuted,
    musicProgressSec,
    musicDurationSec,
    musicDucking,
    toggleMusicPlay,
    toggleMusicDucking,
    nextTrack,
    prevTrack,
    seekMusicBy,
    seekMusicTo,
    adjustMusicVolume,
    toggleMusicMute,
    navigateTo,
  } = useSportPro();

  const [isFs, setIsFs] = useState(false);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    if (!gymTvModalOpen) return;
    const t = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1000);
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, [gymTvModalOpen]);

  if (!gymTvModalOpen) return null;

  let tvCfg = {
    layout: 'split_hiit',
    tickerText: 'Hidratación obligatoria cada 15 min · Recordar toalla en sala · SportPro Sync activo',
    wodTitle: 'Circuito Metabólico Sala Principal',
    wodLines: '40" Kettlebell Swing · 40" Box Jump · 40" Battle Rope · 40" Remo · 20" Transición',
    showClock: true,
    showNextTrack: true,
  };
  try {
    const saved = localStorage.getItem(`sportpro_tv_config_${activeInstitution.id}`);
    if (saved) tvCfg = { ...tvCfg, ...JSON.parse(saved) };
  } catch {
    // Ignore storage error
  }

  const idx = playlist.findIndex((t) => t.id === currentTrack.id);
  const nextUp = playlist.length > 1 ? playlist[(idx + 1) % playlist.length] : null;
  const effectiveDuration = musicDurationSec > 0 ? musicDurationSec : currentTrack.durationSec || 215;

  const fmtSec = (s: number) => {
    const m = Math.floor(Math.max(0, s) / 60);
    const sec = Math.floor(Math.max(0, s) % 60);
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const handleToggleFs = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Ignore fullscreen denial
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0E14] text-white flex flex-col justify-between p-5 sm:p-8 overflow-y-auto">
      <img
        src={arenaBgImg}
        alt="Fondo TV Gimnasio"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
      />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold shrink-0"
            style={{ backgroundColor: activeInstitution.primaryColor }}
          >
            {activeInstitution.crestInitials}
          </div>
          <div>
            <p className="text-xs font-mono text-emerald-400">MODO PANTALLA TV GIMNASIO</p>
            <h2 className="text-xl sm:text-2xl font-display font-bold">{activeInstitution.name}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tvCfg.showClock && (
            <span className="px-3 py-1.5 rounded-xl bg-[#121722] border border-white/[0.08] font-mono text-sm tabular-nums">
              {clockText}
            </span>
          )}
          <button
            type="button"
            onClick={toggleMusicDucking}
            className={`px-3 py-2 rounded-xl text-xs cursor-pointer flex items-center gap-1.5 ${
              musicDucking ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-[#121722] border border-white/[0.08] hover:bg-[#182032]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>{musicDucking ? 'Restaurar Vol' : 'Aviso (20%)'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleToggleFs()}
            className="px-3.5 py-2 rounded-xl bg-[#121722] border border-white/[0.08] hover:bg-[#182032] text-xs cursor-pointer flex items-center gap-1.5"
          >
            {isFs ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span>{isFs ? 'Salir Fullscreen' : 'Pantalla Completa'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setGymTvModalOpen(false);
              navigateTo('musica');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#121722] border border-white/[0.08] hover:bg-[#182032] text-xs cursor-pointer"
          >
            Ir al Estudio
          </button>
          <button
            type="button"
            onClick={() => setGymTvModalOpen(false)}
            className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 shadow-sm shadow-rose-500/20"
          >
            <Tv className="w-4 h-4" />
            <span>Salir Modo TV</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch my-4">
        {/* Left/Main TV Display (Seamless shared slot #sp-tv-video-slot) */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-4 p-5 rounded-2xl bg-[#121722]/90 border border-white/[0.08]">
          {currentTrack.youtubeId && tvCfg.layout !== 'wod_board' ? (
            <div className="aspect-video rounded-xl overflow-hidden bg-black border border-white/[0.08]">
              <div id="sp-tv-video-slot" className="w-full h-full" />
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center p-6 rounded-xl bg-[#0B0E14]/80 border border-white/[0.08] space-y-3">
              <p className="text-xs font-mono text-rose-500">PIZARRA WOD EN SALA</p>
              <h3 className="text-2xl sm:text-3xl font-display font-bold">{tvCfg.wodTitle}</h3>
              <p className="text-base text-slate-300 leading-relaxed">{tvCfg.wodLines}</p>
            </div>
          )}

          {/* Seekbar */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={currentTrack.isLive ? 100 : Math.max(1, Math.floor(effectiveDuration))}
              value={currentTrack.isLive ? 100 : Math.min(Math.floor(effectiveDuration), Math.floor(musicProgressSec))}
              disabled={Boolean(currentTrack.isLive)}
              onChange={(e) => seekMusicTo(Number(e.target.value))}
              aria-label="Posición de reproducción en Modo TV"
              className="w-full accent-rose-500 cursor-pointer h-1.5"
            />
            <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>{currentTrack.isLive ? 'EN VIVO' : fmtSec(musicProgressSec)}</span>
              <span>{currentTrack.isLive ? 'LIVE' : fmtSec(effectiveDuration)}</span>
            </div>
          </div>

          {/* Full Music Controls inside TV */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
            <div className="min-w-0">
              <h3 className="text-base font-display font-bold truncate">{currentTrack.title}</h3>
              <p className="text-xs text-slate-400 truncate">
                {currentTrack.artist} · {currentTrack.youtubeId ? 'YouTube TV' : `${currentTrack.bpm} BPM`}
                {tvCfg.showNextTrack && nextUp ? ` · Siguiente: ${nextUp.title}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={prevTrack} className="p-2 rounded-xl bg-[#182032] hover:bg-slate-700 cursor-pointer" title="Anterior">
                <SkipBack className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => seekMusicBy(-10)} className="px-2 py-2 rounded-xl bg-[#182032] hover:bg-slate-700 text-xs font-mono cursor-pointer" title="-10s">
                <Rewind className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleMusicPlay}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                {musicPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{musicPlaying ? 'Pausar' : 'Reproducir'}</span>
              </button>
              <button type="button" onClick={() => seekMusicBy(10)} className="px-2 py-2 rounded-xl bg-[#182032] hover:bg-slate-700 text-xs font-mono cursor-pointer" title="+10s">
                <FastForward className="w-4 h-4" />
              </button>
              <button type="button" onClick={nextTrack} className="p-2 rounded-xl bg-[#182032] hover:bg-slate-700 cursor-pointer" title="Siguiente">
                <SkipForward className="w-4 h-4" />
              </button>
              <button type="button" onClick={toggleMusicMute} className="p-2 rounded-xl bg-[#182032] hover:bg-slate-700 cursor-pointer" title="Silenciar">
                {musicMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button type="button" onClick={() => adjustMusicVolume(-10)} className="px-2 py-1.5 rounded-xl bg-[#182032] hover:bg-slate-700 text-xs font-mono cursor-pointer">
                -
              </button>
              <span className="text-xs font-mono tabular-nums w-9 text-center">{musicMuted ? '0%' : `${musicVolume}%`}</span>
              <button type="button" onClick={() => adjustMusicVolume(10)} className="px-2 py-1.5 rounded-xl bg-[#182032] hover:bg-slate-700 text-xs font-mono cursor-pointer">
                +
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0B0E14]/70 border border-white/[0.06] space-y-1">
            <p className="text-[11px] font-mono text-sky-400">{tvCfg.wodTitle}</p>
            <p className="text-xs text-slate-200 leading-relaxed">{tvCfg.wodLines}</p>
          </div>
        </div>

        {/* Right TV Column: Multi-Timers + Scannable Attendance QR */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <GymTvTimersPanel />
          <GymTvQrAttendanceCard
            institutionId={activeInstitution.id}
            institutionCode={activeInstitution.code}
            onOpenPortal={() => {
              setGymTvModalOpen(false);
              window.dispatchEvent(
                new CustomEvent('sportpro-open-qr-attendance', {
                  detail: {
                    institutionId: activeInstitution.id,
                    code: activeInstitution.code,
                  },
                })
              );
            }}
          />
        </div>
      </div>

      {/* Training & Shift Schedules Row */}
      <div className="relative z-10 mb-3">
        <GymTvSchedulePanel institutionId={activeInstitution.id} />
      </div>

      <div className="relative z-10 text-xs text-slate-300 font-mono flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
        <span className="truncate">{tvCfg.tickerText}</span>
        <span className="shrink-0">SPORTPRO TV SYNC</span>
      </div>
    </div>
  );
};

export const ConfigAndSystemModals: React.FC = () => {
  const {
    transitionsModalOpen,
    setTransitionsModalOpen,
    transitionMode,
    setTransitionMode,
    lightEditorOpen,
    setLightEditorOpen,
    lightAppearance,
    setLightAppearance,
    dashboardCustomizerOpen,
    setDashboardCustomizerOpen,
    dashboardWidgets,
    setDashboardWidgets,
    userPermissionsModalOpen,
    setUserPermissionsModalOpen,
    roleCustomModules,
    toggleRoleModuleAccess,
    toggleAx02ModuleAccess,
    resetRoleModulesOverride,
    userModuleOverrides,
    setUserModuleOverrides,
    user,
    backupOfflineModalOpen,
    setBackupOfflineModalOpen,
    offlineSimulated,
    setOfflineSimulated,
    offlineQueue,
    syncOfflineQueue,
    wsConnected,
    moduleItems,
    purgeRetentionData,
    requestDoubleConfirm,
    auditLogs,
    activeInstitution,
  } = useSportPro();

  const [selectedRbacRole, setSelectedRbacRole] = useState(ALL_ROLES[4]);
  const [selectedRbacAx02Code, setSelectedRbacAx02Code] = useState<string>('');
  const [rbacMode, setRbacMode] = useState<'role' | 'user'>('role');
  const [rbacTargetUserId, setRbacTargetUserId] = useState(user?.officialId ?? 'USR-1042');
  const [rbacSearch, setRbacSearch] = useState('');
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [retentionNotice, setRetentionNotice] = useState<string | null>(null);

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), moduleItems }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sportpro_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* 3D Transitions Modal */}
      {transitionsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-500" />
                <span>Transiciones 3D & Atajos</span>
              </h3>
              <button type="button" onClick={() => setTransitionsModalOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {([
                { id: 'depth', label: 'Profundidad 3D' },
                { id: 'cube3d', label: 'Cubo Orbital' },
                { id: 'flip3d', label: 'Giro Perspectiva' },
                { id: 'slide', label: 'Deslizamiento' },
                { id: 'none', label: 'Instantánea' },
              ] as Array<{ id: ScreenTransitionMode; label: string }>).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTransitionMode(opt.id)}
                  className={`py-2.5 px-3 rounded-xl border cursor-pointer ${
                    transitionMode === opt.id ? 'border-emerald-500 bg-emerald-500/15 font-semibold text-emerald-500' : 'border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.07] text-xs space-y-1 text-slate-500">
              <p><kbd className="font-mono">⌘K</kbd> Buscador Rápido Global</p>
              <p><kbd className="font-mono">⌘J</kbd> Jornada 360°</p>
              <p><kbd className="font-mono">⌘⇧F</kbd> Modo Foco Sin Distracciones</p>
            </div>
          </div>
        </div>
      )}

      {/* AppearanceLightEditorModal */}
      {lightEditorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-500" />
                <span>Editor de Apariencia Claro</span>
              </h3>
              <button type="button" onClick={() => setLightEditorOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-slate-500 mb-1.5">Tono de Superficie Claro</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['crisp', 'cool', 'alabaster'] as const).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setLightAppearance({ ...lightAppearance, surfaceTone: tone })}
                      className={`py-2 rounded-xl border capitalize cursor-pointer ${
                        lightAppearance.surfaceTone === tone ? 'border-emerald-500 bg-emerald-500/10 font-semibold' : 'border-slate-200 dark:border-white/[0.08]'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-slate-500 mb-1.5">Contraste de Bordes</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['subtle', 'defined'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setLightAppearance({ ...lightAppearance, cardBorderContrast: c })}
                      className={`py-2 rounded-xl border capitalize cursor-pointer ${
                        lightAppearance.cardBorderContrast === c ? 'border-emerald-500 bg-emerald-500/10 font-semibold' : 'border-slate-200 dark:border-white/[0.08]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DashboardCustomizerModal */}
      {dashboardCustomizerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold">Personalizar Tablero Principal</h3>
              <button type="button" onClick={() => setDashboardCustomizerOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { id: 'kpis', label: 'KPIs Ejecutivos del Día' },
                { id: 'pulso_hoy', label: 'Pulso Vivo Institucional' },
                { id: 'rendimiento_chart', label: 'Curva de Carga, Asistencia & Categorías' },
                { id: 'salas_estado', label: 'Ocupación de Salas & Zonas en Vivo' },
                { id: 'finanzas_resumen', label: 'Resumen Financiero & Cuotas (ARS$)' },
                { id: 'plantel_disponibilidad', label: 'Monitor de Plantel & Apto Médico' },
                { id: 'partidos_radar', label: 'Radar de Competición & Próximo Partido' },
                { id: 'comunicacion_rapida', label: 'Chat en Vivo & Llamadas WebRTC' },
                { id: 'musica_control', label: 'Consola Audio Sede, Roles & Sincronización' },
                { id: 'agenda_turnos', label: 'Agenda Operativa & Creador Rápido' },
                { id: 'accesos_rapidos', label: 'Accesos Fijados & Herramientas PRO' },
              ].map((w) => {
                const enabled = dashboardWidgets.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      setDashboardWidgets(enabled ? dashboardWidgets.filter((x) => x !== w.id) : [...dashboardWidgets, w.id])
                    }
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-[#182032] cursor-pointer transition-colors"
                  >
                    <span>{w.label}</span>
                    <span className={enabled ? 'text-emerald-500 font-semibold' : 'text-slate-400'}>
                      {enabled ? 'Visible' : 'Oculto'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* InstitutionUserPermissionsModal */}
      {userPermissionsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between">
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Matriz de Permisos por Rol y Usuario ({SYSTEM_MODULES.length} Módulos)</span>
              </h3>
              <button type="button" onClick={() => setUserPermissionsModalOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.07] space-y-2.5 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRbacMode('role')}
                  className={`flex-1 py-1.5 rounded-xl border font-medium cursor-pointer ${
                    rbacMode === 'role' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500' : 'border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  Por Perfil de Rol (14)
                </button>
                <button
                  type="button"
                  onClick={() => setRbacMode('user')}
                  className={`flex-1 py-1.5 rounded-xl border font-medium cursor-pointer ${
                    rbacMode === 'user' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500' : 'border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  Por Usuario Específico (USR)
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {rbacMode === 'role' ? (
                  <div className="grid grid-cols-1 gap-1.5">
                    <select
                      value={selectedRbacRole}
                      onChange={(e) => {
                        setSelectedRbacRole(e.target.value as (typeof ALL_ROLES)[number]);
                        setSelectedRbacAx02Code('');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] text-xs"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                    <select
                      value={selectedRbacAx02Code}
                      onChange={(e) => {
                        const code = e.target.value;
                        setSelectedRbacAx02Code(code);
                        if (code) {
                          const ax = getAx02RoleProfile(code);
                          if (ax) setSelectedRbacRole(ax.baseRole);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] text-xs"
                    >
                      <option value="">Base general (sin rol específico AX-02)</option>
                      {ATHLONIX_ROLE_CATEGORIES.map((cat) => (
                        <optgroup key={cat.id} label={`${cat.id} · ${cat.name}`}>
                          {ATHLONIX_ROLE_PROFILES.filter((p) => p.active && p.categoryId === cat.id).map((p) => (
                            <option key={p.code} value={p.code}>
                              {p.title} · {p.baseRole}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={rbacTargetUserId}
                    onChange={(e) => setRbacTargetUserId(e.target.value.toUpperCase())}
                    placeholder="USR-1042"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] font-mono text-xs"
                  />
                )}
                <input
                  type="text"
                  value={rbacSearch}
                  onChange={(e) => setRbacSearch(e.target.value)}
                  placeholder="Filtrar módulo..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] text-xs"
                />
              </div>
              {rbacMode === 'role' && (() => {
                const cap = getActivityCapabilityProfile({
                  baseRole: selectedRbacRole,
                  ax02RoleCode: selectedRbacAx02Code || undefined,
                });
                return (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span>
                      <strong className="text-emerald-500">{cap.displayRoleTitle}</strong> · {cap.allowedModuleIds.size} módulos ·{' '}
                      {cap.clinicalAccessTier === 'clinical_restricted'
                        ? 'Clínico autorizado'
                        : cap.clinicalAccessTier === 'derived_readonly'
                        ? 'Derivante solo lectura'
                        : 'No clínico / Operativo'}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {cap.canApproveOnboarding ? 'Aprobador de altas' : 'Sin aprobación de altas'}
                      {selectedRbacAx02Code ? ' · Vista efectiva por actividad' : ''}
                    </span>
                  </div>
                );
              })()}
            </div>
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {SYSTEM_MODULES.filter((m) => {
                const q = rbacSearch.trim().toLowerCase();
                return !q || m.title.toLowerCase().includes(q) || m.id.includes(q);
              }).map((m) => {
                const activityProfile =
                  rbacMode === 'role' && selectedRbacAx02Code
                    ? getActivityCapabilityProfile({
                        baseRole: selectedRbacRole,
                        ax02RoleCode: selectedRbacAx02Code,
                      })
                    : null;
                const baseRoleList =
                  roleCustomModules[selectedRbacRole] ??
                  SYSTEM_MODULES.filter((x) => x.allowedRoles.includes(selectedRbacRole)).map((x) => x.id);
                const list =
                  rbacMode === 'user'
                    ? userModuleOverrides[rbacTargetUserId] ?? baseRoleList
                    : selectedRbacAx02Code
                    ? roleCustomModules[selectedRbacAx02Code] ??
                      (activityProfile ? Array.from(activityProfile.allowedModuleIds) : baseRoleList)
                    : baseRoleList;
                const allowed = list.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (rbacMode === 'role') {
                        if (selectedRbacAx02Code) {
                          toggleAx02ModuleAccess(selectedRbacAx02Code, m.id);
                        } else {
                          toggleRoleModuleAccess(selectedRbacRole, m.id);
                        }
                      } else {
                        setUserModuleOverrides((prev) => {
                          const curr = prev[rbacTargetUserId] ?? baseRoleList;
                          const exists = curr.includes(m.id);
                          return {
                            ...prev,
                            [rbacTargetUserId]: exists ? curr.filter((id) => id !== m.id) : [...curr, m.id],
                          };
                        });
                      }
                    }}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer ${
                      allowed ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-slate-200 dark:border-white/[0.07] opacity-60'
                    }`}
                  >
                    <span className="truncate">{m.title}</span>
                    <span className="font-mono text-[10px]">{allowed ? 'ON' : 'OFF'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Backup, Retention Cleanup & Offline Queue Modal */}
      {backupOfflineModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold">Respaldo, Limpieza de Retención & Cola Offline</h3>
              <button type="button" onClick={() => setBackupOfflineModalOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                {offlineSimulated || !wsConnected ? <WifiOff className="w-4 h-4 text-amber-500" /> : <Wifi className="w-4 h-4 text-emerald-500" />}
                <span>RealtimeSyncBadge: {offlineSimulated ? 'Modo Offline Activo' : wsConnected ? 'En línea y sincronizado' : 'Reconectando'}</span>
              </div>
              <button
                type="button"
                onClick={() => setOfflineSimulated(!offlineSimulated)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-white/[0.1] cursor-pointer"
              >
                {offlineSimulated ? 'Volver Online' : 'Simular Offline'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Cola de Acciones Pendientes ({offlineQueue.length})</p>
                {offlineQueue.length > 0 && (
                  <button type="button" onClick={syncOfflineQueue} className="text-emerald-500 flex items-center gap-1 cursor-pointer">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sincronizar ahora</span>
                  </button>
                )}
              </div>
              {offlineQueue.length === 0 ? (
                <p className="text-slate-400">No hay operaciones pendientes en cola local.</p>
              ) : (
                offlineQueue.map((q) => (
                  <div key={q.id} className="p-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
                    {q.label}
                  </div>
                ))
              )}
            </div>

            {/* Limpieza de Retención */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-semibold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  <span>Política de Limpieza de Retención</span>
                </p>
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                  Papelera: {moduleItems.filter((i) => i.institutionId === activeInstitution.id && i.deleted).length} · Logs: {auditLogs.length}
                </span>
              </div>
              <div className="flex gap-2">
                <select
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(Number(e.target.value))}
                  className="flex-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.09]"
                >
                  <option value={30}>Depurar registros vencidos &gt; 30 días</option>
                  <option value={60}>Depurar registros vencidos &gt; 60 días</option>
                  <option value={90}>Depurar registros vencidos &gt; 90 días</option>
                  <option value={0}>Vaciar Papelera de Sede ahora</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    requestDoubleConfirm({
                      title: 'Ejecutar Limpieza de Retención',
                      description:
                        retentionDays === 0
                          ? `Se eliminarán definitivamente todos los registros en Papelera de ${activeInstitution.name}.`
                          : `Se depurarán elementos en Papelera y eventos de auditoría anteriores a ${retentionDays} días.`,
                      confirmLabel: 'Ejecutar Limpieza',
                      onConfirm: () => {
                        const res = purgeRetentionData(retentionDays);
                        setRetentionNotice(
                          `Limpieza completada: ${res.deletedItemsRemoved} elementos de papelera y ${res.auditLogsRemoved} logs depurados.`
                        );
                      },
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Ejecutar
                </button>
              </div>
              {retentionNotice && <p className="text-emerald-500 font-medium">{retentionNotice}</p>}
            </div>

            <button
              type="button"
              onClick={exportBackup}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Respaldo Completo (.json)</span>
            </button>
          </div>
        </div>
      )}

      {/* Per-User Modern Notifications Slide Drawer */}
      <NotificationsSlideDrawer />
    </>
  );
};
