import { setCloudLocalItem } from '../lib/cloudLocalWrite';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  BrainCircuit,
  Calendar,
  FileText,
  GripVertical,
  HelpCircle,
  Mail,
  Maximize,
  Minimize,
  Pause,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sliders,
  Timer,
  Trophy,
  Tv,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../data/catalog';
import { useSportPro } from '../context/SportProContext';
import { useUltraEditor } from '../context/UltraEditorContext';
import { useOptionalHelpCenter } from '../context/HelpCenterContext';
import { isStaffRosterRole, useCentralPersonasRegistry } from '../lib/personasFirestore';
import { resolveHierarchyBreadcrumb } from '../lib/platformHierarchy';
import {
  ALL_PLATFORM_FUNCTIONS,
  evaluateFunctionForSelection,
} from '../lib/platformCatalogExplorer';
import { HelpInfoButton } from './help/HelpInfoButton';
import { openLiveMechanicsModal } from './LiveMechanicsStudioModal';

export const ScreenBreadcrumbHeader: React.FC = React.memo(() => {
  const {
    activeModuleId,
    moduleHandoff,
    clearModuleHandoff,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
    recentModuleIds,
    recentFunctions,
    favoriteModuleIds,
    toggleFavorite,
    navigateTo,
    navigateWithContext,
    setModuleHubOpen,
    studioMode,
    setStudioMode,
    isModuleAllowed,
    effectiveRole,
    simulatedRole,
    activeOrgProfile,
    activeMembership,
  } = useSportPro();

  const { effectiveMenus } = useUltraEditor();
  const [guideOpen, setGuideOpen] = useState(false);
  const helpCenter = useOptionalHelpCenter();

  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const isModuleVisible = (id: string) =>
    isModuleAllowed(id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(id));

  const activityCtx = simulatedRole
    ? undefined
    : {
        ax02RoleCode: activeMembership?.ax02RoleCode,
        roleLabel: activeMembership?.roleLabel,
      };

  const currentModule = SYSTEM_MODULES.find((m) => m.id === activeModuleId) ?? SYSTEM_MODULES[0];
  const currentArea = SYSTEM_AREAS.find((a) => a.id === currentModule.areaId);
  const hierarchy = resolveHierarchyBreadcrumb(currentModule.id, moduleHandoff?.subareaId);
  const isFavMod = favoriteModuleIds.includes(currentModule.id);

  const visibleRecentFunctions = recentFunctions
    .filter((rf) => {
      if (!isModuleVisible(rf.hostModuleId)) return false;
      const fn = ALL_PLATFORM_FUNCTIONS.find(
        (f) => f.id === rf.functionId || f.code === rf.code
      );
      if (!fn) return false;
      return !evaluateFunctionForSelection(
        fn,
        effectiveRole,
        activeOrgProfile.sectorId,
        activeOrgProfile,
        activityCtx
      ).isHiddenByPermissions;
    })
    .slice(0, 2);

  const visibleRecentModuleIds = recentModuleIds
    .filter((id) => id !== activeModuleId && isModuleVisible(id))
    .slice(0, 3);

  const visibleSecondaryModules = (hierarchy?.secondaryModules ?? []).filter((sec) =>
    isModuleVisible(sec.module.id)
  );

  return (
    <div className="relative border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 no-print">
      <div className="relative flex flex-wrap items-center gap-2 min-w-0 flex-1">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={goBack}
            title="Atrás"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-default transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={goForward}
            title="Adelante"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-default transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Nivel 1 -> Nivel 2 -> Nivel 3 -> Nivel 4 Breadcrumb Trail */}
        {hierarchy && (
          <nav
            aria-label="Ruta jerárquica actual"
            className="flex items-center gap-1 text-xs min-w-0 overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setModuleHubOpen(true)}
              title={`Área Principal: ${hierarchy.principalArea.title} (clic para explorar mapa)`}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: hierarchy.principalArea.accentColor }}
              />
              <span>{hierarchy.principalArea.shortTitle}</span>
            </button>

            <span className="text-slate-400 dark:text-slate-600 shrink-0">/</span>

            <button
              type="button"
              onClick={() => setModuleHubOpen(true)}
              title={`Subárea: ${hierarchy.subarea.name}`}
              className="hidden sm:inline-block px-1.5 py-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {hierarchy.subarea.shortName}
            </button>

            <span className="hidden sm:inline text-slate-400 dark:text-slate-600 shrink-0">/</span>

            <button
              type="button"
              onClick={() => {
                if (hierarchy.activeFunction) {
                  clearModuleHandoff();
                } else {
                  setGuideOpen((v) => !v);
                }
              }}
              className={`px-2 py-1 rounded-lg font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                hierarchy.activeFunction
                  ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'bg-[#0F172A] dark:bg-slate-800 text-white'
              }`}
            >
              {hierarchy.module.shortTitle}
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(currentModule.id)}
              title={isFavMod ? 'Quitar módulo de Favoritos' : 'Guardar módulo en Favoritos'}
              className={`p-1 rounded-lg cursor-pointer shrink-0 transition-colors ${
                isFavMod
                  ? 'text-amber-500 hover:bg-amber-500/10'
                  : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill={isFavMod ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="2"
                className="w-3.5 h-3.5"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>

            {hierarchy.activeFunction && (
              <>
                <span className="text-slate-400 dark:text-slate-600 shrink-0">/</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-600 text-white font-semibold whitespace-nowrap shrink-0">
                  <span className="truncate max-w-[200px]">{hierarchy.activeFunction.title}</span>
                  <button
                    type="button"
                    onClick={clearModuleHandoff}
                    title="Volver a vista general del módulo"
                    className="hover:text-rose-200 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              </>
            )}
          </nav>
        )}

        {/* Recent Modules & Functions Compact Switcher */}
        {(visibleRecentFunctions.length > 0 || visibleRecentModuleIds.length > 0) && (
          <div className="hidden 2xl:flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-800 overflow-x-auto max-w-[360px]">
            <span className="text-[10px] font-mono uppercase text-slate-400 mr-1 shrink-0">
              Recientes:
            </span>
            {visibleRecentFunctions.map((rf) => (
              <button
                key={rf.functionId}
                type="button"
                onClick={() =>
                  navigateWithContext({ targetModuleId: rf.hostModuleId, subareaId: rf.code })
                }
                title={`Función reciente: ${rf.title}`}
                className="px-2 py-0.5 rounded-md text-[11px] whitespace-nowrap shrink-0 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer transition-colors"
              >
                {rf.title.slice(0, 22)}
              </button>
            ))}
            {visibleRecentModuleIds.map((id) => {
              const mod = SYSTEM_MODULES.find((m) => m.id === id);
              if (!mod) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateTo(id)}
                  className="px-2 py-0.5 rounded-md text-[11px] whitespace-nowrap shrink-0 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer transition-colors"
                >
                  {mod.shortTitle}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative flex items-center gap-2 shrink-0">
        {currentModule.studioCapable && (
          <button
            type="button"
            onClick={() => setStudioMode(!studioMode)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-600/35 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {studioMode ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            <span>{studioMode ? 'Salir Modo Estudio' : 'Modo Estudio'}</span>
          </button>
        )}

        {isModuleVisible('emergencias') && (
          <button
            type="button"
            onClick={() => navigateTo('emergencias')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">SOS Emergencia</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setGuideOpen(!guideOpen)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-slate-500" />
          <span>Guía</span>
        </button>

        <HelpInfoButton helpId={currentModule.id} label={currentModule.shortTitle} size="sm" />
      </div>

      <AnimatePresence>
        {guideOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14 }}
            className="w-full mt-2 p-3.5 rounded-xl bg-white dark:bg-[#162032] border border-slate-200 dark:border-slate-700 shadow-lg text-xs flex flex-wrap items-start justify-between gap-4"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="font-display font-semibold text-slate-900 dark:text-white">
                  {hierarchy?.principalArea.title} · {currentArea?.name} · {currentModule.title}
                </p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">{currentModule.description}</p>
              </div>
              {visibleSecondaryModules.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-mono text-slate-400">Accesos relacionados:</span>
                  {visibleSecondaryModules.map((sec) => (
                    <button
                      key={sec.module.id}
                      type="button"
                      onClick={() => {
                        setGuideOpen(false);
                        navigateTo(sec.module.id);
                      }}
                      className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 hover:border-rose-500/50 cursor-pointer"
                    >
                      ↗ {sec.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGuideOpen(false);
                    helpCenter?.openHelp(currentModule.id, 'complete');
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Abrir ficha completa (A–O)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuideOpen(false);
                    helpCenter?.openHelpHub('hub');
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-sky-500" />
                  <span>Centro de Ayuda</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuideOpen(false);
                    helpCenter?.openHelpHub('preferencias');
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-400" />
                  <span>Preferencias (i)</span>
                </button>
              </div>
            </div>
            <button type="button" onClick={() => setGuideOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const QUICK_HUB_POS_KEY = 'sportpro_quick_hub_pos_v1';

const CentroRapidoMenuContent: React.FC<{
  pos: { right: number; bottom: number } | null;
  onResetPosition: () => void;
  onCloseDial: () => void;
}> = ({ pos, onResetPosition, onCloseDial }) => {
  const {
    setJornada360Open,
    navigateTo,
    setQuickDrawerOpen,
    setQuickAttendanceOpen,
    setQuickEnrollmentOpen,
    setQuickApprovalsOpen,
    setQrScannerOpen,
    isModuleAllowed,
    effectiveRole,
    user,
    activeInstitution,
  } = useSportPro();

  const isStaff = isStaffRosterRole(effectiveRole);
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole
  );
  const pendingApprovalsCount = registry.joinRequests.filter(
    (r) => r.status === 'Pendiente'
  ).length;

  const modalQuickActions = [
    ...(isModuleAllowed('asistencia')
      ? [
          {
            label: 'Registrar Asistencia',
            sub: 'Por categoría al instante',
            icon: <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />,
            action: () => setQuickAttendanceOpen(true),
          },
        ]
      : []),
    ...(isStaff && isModuleAllowed('inscripcion_integral')
      ? [
          {
            label: 'Inscripción Integral',
            sub: 'Alta rápida y carnet QR',
            icon: <UserPlus className="w-4 h-4 text-rose-400 shrink-0" />,
            action: () => setQuickEnrollmentOpen(true),
          },
        ]
      : []),
    ...(isStaff && isModuleAllowed('aprobacion_usuarios')
      ? [
          {
            label: 'Aprobación de Usuarios',
            sub:
              pendingApprovalsCount > 0
                ? `${pendingApprovalsCount} solicitudes pendientes`
                : 'Revisar altas e invitaciones',
            count: pendingApprovalsCount,
            icon: <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />,
            action: () => setQuickApprovalsOpen(true),
          },
        ]
      : []),
    {
      label: 'Escáner Smart QR',
      sub: 'Ingreso y validación',
      icon: <QrCode className="w-4 h-4 text-violet-400 shrink-0" />,
      action: () => setQrScannerOpen(true),
    },
    {
      label: 'Cronómetro, HIIT & Bitácora',
      sub: 'Reloj deportivo y notas',
      icon: <Timer className="w-4 h-4 text-amber-400 shrink-0" />,
      action: () => setQuickDrawerOpen(true),
    },
    {
      label: 'Jornada 360° (⌘J)',
      sub: 'Agenda operativa del día',
      icon: <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />,
      action: () => setJornada360Open(true),
    },
    {
      label: 'Mecánicas de Campo',
      sub: 'Equipos, reflejos, metrónomo y ACWR',
      icon: <Zap className="w-4 h-4 text-rose-400 shrink-0" />,
      action: () => openLiveMechanicsModal('equipos'),
    },
  ];

  const keyAppShortcuts = [
    { id: 'email_oficial', label: 'Correos', icon: <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" /> },
    { id: 'centro_ayuda', label: 'Centro de Ayuda', icon: <HelpCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" /> },
    { id: 'finanzas', label: 'Tesorería', icon: <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> },
    { id: 'calendario', label: 'Calendario', icon: <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" /> },
    { id: 'partidos', label: 'Partidos', icon: <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" /> },
    { id: 'personas', label: 'Personas', icon: <Users className="w-3.5 h-3.5 text-indigo-400 shrink-0" /> },
    { id: 'emergencias', label: 'SOS Médico', icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" /> },
  ].filter((item) => isModuleAllowed(item.id));

  return (
    <div className="w-72 sm:w-80 p-2.5 rounded-2xl bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.1] shadow-2xl space-y-2 max-h-[75vh] overflow-y-auto">
      <div className="px-2 py-1 flex items-center justify-between gap-2 border-b border-slate-200/70 dark:border-white/[0.07]">
        <p className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Centro Rápido
        </p>
        {pos && (
          <button
            type="button"
            onClick={onResetPosition}
            title="Restablecer posición original"
            className="text-[10px] text-slate-400 hover:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Fijar</span>
          </button>
        )}
      </div>

      <div className="space-y-1">
        {modalQuickActions.map((act) => (
          <button
            key={act.label}
            type="button"
            onClick={() => {
              onCloseDial();
              act.action();
            }}
            className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {act.icon}
              <div className="min-w-0">
                <p className="font-semibold truncate">{act.label}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {act.sub}
                </p>
              </div>
            </div>
            {'count' in act && typeof act.count === 'number' && act.count > 0 && (
              <span className="font-mono text-[11px] font-bold text-amber-400 tabular-nums shrink-0">
                {act.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {keyAppShortcuts.length > 0 && (
        <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.07] space-y-1.5">
          <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Accesos Clave
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {keyAppShortcuts.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  onCloseDial();
                  navigateTo(sc.id);
                }}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#0B0E14]/70 hover:border-rose-500/40 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition-colors whitespace-nowrap truncate"
              >
                {sc.icon}
                <span className="truncate">{sc.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const FloatingSpeedDialAndScroll: React.FC = React.memo(() => {
  const { activeInstitution } = useSportPro();

  const [dialOpen, setDialOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pos, setPos] = useState<{ right: number; bottom: number } | null>(() => {
    try {
      const raw = localStorage.getItem(QUICK_HUB_POS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { right?: number; bottom?: number };
        if (typeof parsed.right === 'number' && typeof parsed.bottom === 'number') {
          return { right: parsed.right, bottom: parsed.bottom };
        }
      }
    } catch {
      // Ignore invalid storage
    }
    return null;
  });

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const justDraggedRef = useRef(false);

  const clampPos = useCallback((right: number, bottom: number) => {
    const w = wrapperRef.current?.offsetWidth ?? 168;
    const h = wrapperRef.current?.offsetHeight ?? 44;
    const maxRight = Math.max(8, window.innerWidth - w - 8);
    const maxBottom = Math.max(8, window.innerHeight - h - 8);
    return {
      right: Math.min(maxRight, Math.max(8, Math.round(right))),
      bottom: Math.min(maxBottom, Math.max(8, Math.round(bottom))),
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 280);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => {
      setPos((prev) => (prev ? clampPos(prev.right, prev.bottom) : null));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampPos]);

  useEffect(() => {
    try {
      if (pos) {
        setCloudLocalItem(QUICK_HUB_POS_KEY, JSON.stringify(pos));
      } else {
        localStorage.removeItem(QUICK_HUB_POS_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [pos]);

  const handleButtonPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    justDraggedRef.current = false;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const rect = wrapper.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const originRight = window.innerWidth - rect.right;
    const originBottom = window.innerHeight - rect.bottom;
    let moved = false;

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      if (!moved) {
        moved = true;
        justDraggedRef.current = true;
        setIsDragging(true);
      }
      setPos(clampPos(originRight - dx, originBottom - dy));
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      setIsDragging(false);
    };

    const onPointerUp = () => {
      cleanup();
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const resetPosition = useCallback(() => {
    setPos(null);
    setDialOpen(false);
  }, []);

  const closeDial = useCallback(() => {
    setDialOpen(false);
  }, []);

  // Smart direction for popover so it never clips off top/left edges when dragged
  const openBelow = pos ? window.innerHeight - pos.bottom < 300 : false;
  const alignLeft = pos ? pos.right > window.innerWidth / 2 : false;

  return (
    <>
      {/* Draggable Speed Dial + Scroll To Top */}
      <div
        ref={wrapperRef}
        className={`fixed z-30 no-print ${pos ? '' : 'bottom-20 lg:bottom-16 right-4 lg:right-20'}`}
        style={pos ? { right: `${pos.right}px`, bottom: `${pos.bottom}px` } : undefined}
      >
        {(showScrollTop || dialOpen) && (
          <div
            className={`absolute flex flex-col gap-2 ${
              openBelow ? 'top-full mt-2' : 'bottom-full mb-2'
            } ${alignLeft ? 'left-0 items-start' : 'right-0 items-end'}`}
          >
            {showScrollTop && (
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                title="Subir"
                className="w-10 h-10 rounded-full bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 shadow-lg flex items-center justify-center cursor-pointer hover:border-rose-500/40 transition-colors"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}

            {dialOpen && (
              <CentroRapidoMenuContent
                pos={pos}
                onResetPosition={resetPosition}
                onCloseDial={closeDial}
              />
            )}
          </div>
        )}

        <button
          type="button"
          onPointerDown={handleButtonPointerDown}
          onClick={() => {
            if (justDraggedRef.current) {
              justDraggedRef.current = false;
              return;
            }
            setDialOpen((prev) => !prev);
          }}
          title="Arrastra para mover o haz clic para abrir Centro Rápido"
          className={`h-11 px-4 rounded-full text-white font-semibold text-xs flex items-center gap-2 shadow-xl touch-none select-none transition-transform ${
            isDragging ? 'cursor-grabbing scale-105 opacity-95' : 'cursor-grab active:scale-95'
          }`}
          style={{ backgroundColor: 'var(--inst-primary)' }}
        >
          <GripVertical className="w-3.5 h-3.5 opacity-75 -ml-1" />
          {dialOpen ? <X className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
          <span>Centro Rápido</span>
          {!dialOpen && <Plus className="w-3.5 h-3.5 opacity-80" />}
        </button>
      </div>
    </>
  );
});

export const PersistentMusicBar: React.FC = React.memo(() => {
  const {
    activeModuleId,
    currentTrack,
    musicPlaying,
    musicVolume,
    musicMuted,
    musicPipMinimized,
    setMusicPipMinimized,
    toggleMusicPlay,
    nextTrack,
    prevTrack,
    adjustMusicVolume,
    toggleMusicMute,
    setGymTvModalOpen,
    navigateTo,
  } = useSportPro();

  if (!musicPlaying) return null;

  return (
    <div className="fixed bottom-14 lg:bottom-0 inset-x-0 z-30 h-11 sp-shell-bar sp-glass border-t px-3 sm:px-4 flex items-center justify-between gap-2 text-xs no-print shadow-lg">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px] sp-bar-beam-x opacity-80"
      />
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
          <span className="w-[2.5px] h-full rounded-full bg-rose-500 sp-eq-bar" style={{ animationDelay: '0ms' }} />
          <span className="w-[2.5px] h-full rounded-full bg-rose-400 sp-eq-bar" style={{ animationDelay: '240ms' }} />
          <span
            className="w-[2.5px] h-full rounded-full sp-eq-bar"
            style={{ animationDelay: '480ms', backgroundColor: 'var(--inst-secondary)' }}
          />
        </div>
        <Volume2 className="w-4 h-4 text-rose-500 shrink-0" />
        <span className="font-semibold truncate">{currentTrack.title}</span>
        <span className="hidden md:inline text-slate-500 dark:text-slate-400 truncate">
          · {currentTrack.artist} ({currentTrack.youtubeId ? 'YouTube' : `${currentTrack.bpm} BPM`})
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={prevTrack}
          title="Anterior"
          className="p-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] cursor-pointer"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleMusicPlay}
          className="px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] flex items-center gap-1 cursor-pointer"
        >
          {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{musicPlaying ? 'Pausar' : 'Play'}</span>
        </button>
        <button
          type="button"
          onClick={nextTrack}
          title="Siguiente"
          className="p-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] cursor-pointer"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleMusicMute}
          title={musicMuted ? 'Activar sonido' : 'Silenciar'}
          className="hidden sm:inline-flex p-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] cursor-pointer"
        >
          {musicMuted ? <VolumeX className="w-3.5 h-3.5 text-amber-400" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => adjustMusicVolume(-10)}
          title="Bajar volumen"
          className="hidden md:inline-flex px-1.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] font-mono cursor-pointer"
        >
          -
        </button>
        <span className="hidden md:inline font-mono tabular-nums w-8 text-center text-[11px]">
          {musicMuted ? '0%' : `${musicVolume}%`}
        </span>
        <button
          type="button"
          onClick={() => adjustMusicVolume(10)}
          title="Subir volumen"
          className="hidden md:inline-flex px-1.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] font-mono cursor-pointer"
        >
          +
        </button>
        {activeModuleId !== 'musica' && currentTrack.youtubeId && (
          <button
            type="button"
            onClick={() => setMusicPipMinimized(!musicPipMinimized)}
            title={musicPipMinimized ? 'Mostrar mini-video' : 'Ocultar mini-video'}
            className="hidden sm:inline-flex p-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] cursor-pointer"
          >
            {musicPipMinimized ? <Maximize className="w-3.5 h-3.5" /> : <Minimize className="w-3.5 h-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => setGymTvModalOpen(true)}
          className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Tv className="w-3.5 h-3.5" />
          <span>Modo TV</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo('musica')}
          className="px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
        >
          Abrir
        </button>
      </div>
    </div>
  );
});
