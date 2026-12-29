import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Compass,
  Landmark,
  LayoutDashboard,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import {
  ATTENDANCE_UPDATED_EVENT,
  loadOrInitAttendanceSystem,
} from '../../lib/attendanceQuickSync';
import {
  loadFinanzasStoreLocal,
  loadHRStoreLocal,
  loadInstalacionesStoreLocal,
  saveFinanzasStoreLocal,
  saveHRStoreLocal,
  saveInstalacionesStoreLocal,
} from '../../lib/institutionalAdminBridge';
import type { FinanzasStoreState } from '../../lib/finanzasUtils';
import type { HRStoreState } from '../../lib/hrUtils';
import type { InstalacionesStoreState } from '../../lib/instalacionesUtils';
import {
  ADMIN_GROUPS,
  ADMIN_MODULES,
  ADVANCED_ADMIN_TOOLS,
  buildDigitalTwinNodes,
  buildOrgTreeNodes,
  computeDecisionCenterItems,
  computeSemaforoDimensions,
} from '../../lib/institutionalAdminPure';
import { useInstitutionalAdminStore } from '../../lib/institutionalAdminStore';
import type {
  AdminGroupKey,
  AdminModuleKey,
  AdvancedToolKey,
} from '../../types/institutionalAdmin';
import type { AdminSharedProps } from './admin/adminViewProps';
import { AdminDashboardView } from './admin/AdminDashboardView';
import { GroupGobiernoViews } from './admin/GroupGobiernoViews';
import { GroupPersonasViews } from './admin/GroupPersonasViews';
import { GroupEconomicaViews } from './admin/GroupEconomicaViews';
import { GroupOperacionesViews } from './admin/GroupOperacionesViews';
import { GroupRelacionesYControlViews } from './admin/GroupRelacionesYControlViews';
import { AdminAdvancedSuiteViews } from './admin/AdminAdvancedSuiteViews';
import { InstitutionAccessPanel } from './InstitutionAccessPanel';

type ShellSectionMode = 'dashboard' | 'modules' | 'tools' | 'access';

export const InstitutionalAdminModule: React.FC<{
  initialModuleKey?: AdminModuleKey;
  initialToolKey?: AdvancedToolKey;
}> = ({ initialModuleKey, initialToolKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme } = useSportPro();
  const isDark = theme === 'dark';
  const instId = activeInstitution.id;

  const {
    bundle,
    effectiveIdentity,
    saveRecord,
    removeRecord,
    replaceEntireBundle,
  } = useInstitutionalAdminStore(activeInstitution, effectiveRole);

  const registry = useCentralPersonasRegistry(
    instId,
    user,
    effectiveRole,
    moduleItems
  );
  const categoryRegistry = useUnifiedCategoryRegistry(instId);

  const [finanzas, setFinanzas] = useState<FinanzasStoreState>(() =>
    loadFinanzasStoreLocal(instId)
  );
  const [hr, setHR] = useState<HRStoreState>(() => loadHRStoreLocal(instId));
  const [instalaciones, setInstalaciones] = useState<InstalacionesStoreState>(() =>
    loadInstalacionesStoreLocal(instId)
  );
  const [attendanceTick, setAttendanceTick] = useState(0);

  // Sync cross-module local stores when switching institution or receiving updates
  useEffect(() => {
    setFinanzas(loadFinanzasStoreLocal(instId));
    setHR(loadHRStoreLocal(instId));
    setInstalaciones(loadInstalacionesStoreLocal(instId));
  }, [instId]);

  useEffect(() => {
    const onFin = () => setFinanzas(loadFinanzasStoreLocal(instId));
    const onHr = () => setHR(loadHRStoreLocal(instId));
    const onInst = () => setInstalaciones(loadInstalacionesStoreLocal(instId));
    const onAtt = () => setAttendanceTick((t) => t + 1);
    window.addEventListener('sportpro-finanzas-updated', onFin);
    window.addEventListener('sportpro-hr-updated', onHr);
    window.addEventListener('sportpro-instalaciones-updated', onInst);
    window.addEventListener(ATTENDANCE_UPDATED_EVENT, onAtt);
    return () => {
      window.removeEventListener('sportpro-finanzas-updated', onFin);
      window.removeEventListener('sportpro-hr-updated', onHr);
      window.removeEventListener('sportpro-instalaciones-updated', onInst);
      window.removeEventListener(ATTENDANCE_UPDATED_EVENT, onAtt);
    };
  }, [instId]);

  const updateFinanzas = useCallback(
    (updater: (prev: FinanzasStoreState) => FinanzasStoreState) => {
      setFinanzas((prev) => {
        const next = updater(prev);
        saveFinanzasStoreLocal(instId, next);
        return next;
      });
    },
    [instId]
  );

  const updateHR = useCallback(
    (updater: (prev: HRStoreState) => HRStoreState) => {
      setHR((prev) => {
        const next = updater(prev);
        saveHRStoreLocal(instId, next);
        return next;
      });
    },
    [instId]
  );

  const updateInstalaciones = useCallback(
    (updater: (prev: InstalacionesStoreState) => InstalacionesStoreState) => {
      setInstalaciones((prev) => {
        const next = updater(prev);
        saveInstalacionesStoreLocal(instId, next);
        return next;
      });
    },
    [instId]
  );

  const [sectionMode, setSectionMode] = useState<ShellSectionMode>(() =>
    initialToolKey ? 'tools' : initialModuleKey ? 'modules' : 'dashboard'
  );
  const [activeModuleKey, setActiveModuleKey] = useState<AdminModuleKey>(
    initialModuleKey || 'm01_identidad'
  );
  const [activeGroupKey, setActiveGroupKey] = useState<AdminGroupKey>(() => {
    const found = ADMIN_MODULES.find((m) => m.key === initialModuleKey);
    return found?.groupKey || 'gobierno';
  });
  const [activeToolKey, setActiveToolKey] = useState<AdvancedToolKey>(
    initialToolKey || 'centro_decisiones'
  );
  const [selectedSede, setSelectedSede] = useState<string>('Todas las Sedes');
  const [globalSearch, setGlobalSearch] = useState<string>('');

  const availableSedes = useMemo(() => {
    const names = (activeInstitution.branches || []).map((b) => b.name).filter(Boolean);
    return ['Todas las Sedes', ...Array.from(new Set(names.length ? names : ['Sede Central']))];
  }, [activeInstitution.branches]);

  const averageAttendancePct = useMemo(() => {
    void attendanceTick;
    if (registry.persons.length > 0) {
      const avg =
        registry.persons.reduce((acc, p) => acc + (p.attendancePct || 0), 0) /
        registry.persons.length;
      return Math.round(avg);
    }
    const sys = loadOrInitAttendanceSystem(instId);
    return sys.players.length > 0 ? 85 : 100;
  }, [registry.persons, instId, attendanceTick]);

  const semaforo = useMemo(
    () =>
      computeSemaforoDimensions({
        bundle,
        finanzas,
        hr,
        instalaciones,
        persons: registry.persons,
        dossiers: registry.dossiers,
        averageAttendancePct,
      }),
    [bundle, finanzas, hr, instalaciones, registry.persons, registry.dossiers, averageAttendancePct]
  );

  const decisions = useMemo(
    () =>
      computeDecisionCenterItems({
        bundle,
        finanzas,
        hr,
        joinRequests: registry.joinRequests,
      }),
    [bundle, finanzas, hr, registry.joinRequests]
  );

  const digitalTwin = useMemo(
    () =>
      buildDigitalTwinNodes({
        institution: activeInstitution,
        branches: activeInstitution.branches || [],
        instalaciones,
        persons: registry.persons,
        hr,
        disciplines: categoryRegistry.disciplines,
        bundle,
      }),
    [
      activeInstitution,
      instalaciones,
      registry.persons,
      hr,
      categoryRegistry.disciplines,
      bundle,
    ]
  );

  const orgTree = useMemo(
    () =>
      buildOrgTreeNodes({
        institutionName: effectiveIdentity.commercialName || activeInstitution.name,
        bundle,
        hr,
        disciplines: categoryRegistry.disciplines,
      }),
    [effectiveIdentity.commercialName, activeInstitution.name, bundle, hr, categoryRegistry.disciplines]
  );

  const onSelectModule = useCallback((key: AdminModuleKey) => {
    const modMeta = ADMIN_MODULES.find((m) => m.key === key);
    if (modMeta) setActiveGroupKey(modMeta.groupKey);
    setActiveModuleKey(key);
    setSectionMode('modules');
    setGlobalSearch('');
  }, []);

  const onSelectTool = useCallback((key: AdvancedToolKey) => {
    setActiveToolKey(key);
    setSectionMode('tools');
    setGlobalSearch('');
  }, []);

  const onSelectDashboard = useCallback(() => {
    setSectionMode('dashboard');
    setGlobalSearch('');
  }, []);

  // Global quick search across the 20 modules, 9 tools, and key institutional records
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      badge: string;
      title: string;
      subtitle: string;
      onClick: () => void;
    }> = [];

    for (const m of ADMIN_MODULES) {
      if (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.shortTitle.toLowerCase().includes(q)
      ) {
        results.push({
          id: `sr_m_${m.key}`,
          badge: `Módulo ${m.number}`,
          title: m.title,
          subtitle: m.description,
          onClick: () => onSelectModule(m.key),
        });
      }
    }

    for (const t of ADVANCED_ADMIN_TOOLS) {
      if (t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)) {
        results.push({
          id: `sr_t_${t.key}`,
          badge: `Pro ${t.code}`,
          title: t.title,
          subtitle: t.description,
          onClick: () => onSelectTool(t.key),
        });
      }
    }

    for (const p of registry.persons) {
      if (
        p.fullName.toLowerCase().includes(q) ||
        p.legajoCode.toLowerCase().includes(q)
      ) {
        results.push({
          id: `sr_p_${p.id}`,
          badge: 'Socio / Persona',
          title: p.fullName,
          subtitle: `${p.legajoCode} · ${p.profileKind} · ${p.primaryDiscipline}`,
          onClick: () => onSelectTool('expediente_360'),
        });
      }
    }

    for (const d of bundle.documents) {
      if (d.title.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)) {
        results.push({
          id: `sr_d_${d.id}`,
          badge: d.docType,
          title: d.title,
          subtitle: `${d.code} · Estado: ${d.status}`,
          onClick: () => onSelectModule('m12_documentacion'),
        });
      }
    }

    return results.slice(0, 12);
  }, [globalSearch, registry.persons, bundle.documents, onSelectModule, onSelectTool]);

  const cardCls = isDark
    ? 'bg-[#12161F] border border-white/[0.08] rounded-2xl'
    : 'bg-white border border-slate-200 rounded-2xl shadow-sm';
  const subCardCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08]'
    : 'bg-slate-50 border-slate-200';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400';
  const btnPrimaryCls =
    'px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#C83246] hover:bg-[#b0283a] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0';
  const btnSecondaryCls = isDark
    ? 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0'
    : 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0';
  const textPrimary = isDark ? 'text-slate-100' : 'text-slate-900';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  const sharedProps: AdminSharedProps = {
    isDark,
    selectedSede,
    setSelectedSede,
    bundle,
    identity: effectiveIdentity,
    saveRecord,
    removeRecord,
    replaceEntireBundle,
    finanzas,
    updateFinanzas,
    hr,
    updateHR,
    instalaciones,
    updateInstalaciones,
    registry,
    categoryRegistry,
    semaforo,
    decisions,
    digitalTwin,
    orgTree,
    averageAttendancePct,
    onSelectModule,
    onSelectTool,
    onSelectDashboard,
    cardCls,
    subCardCls,
    inputCls,
    btnPrimaryCls,
    btnSecondaryCls,
    textPrimary,
    textMuted,
  };

  const groupModules = useMemo(
    () => ADMIN_MODULES.filter((m) => m.groupKey === activeGroupKey),
    [activeGroupKey]
  );

  const renderActiveModule = () => {
    switch (activeModuleKey) {
      case 'm01_identidad':
      case 'm02_autoridades':
      case 'm03_reglamentos':
      case 'm04_temporadas':
        return <GroupGobiernoViews {...sharedProps} moduleKey={activeModuleKey} />;
      case 'm05_miembros':
      case 'm06_roles_permisos':
      case 'm07_rrhh':
      case 'm08_disciplinas_categorias':
        return <GroupPersonasViews {...sharedProps} moduleKey={activeModuleKey} />;
      case 'm09_finanzas':
      case 'm10_compras_proveedores':
        return <GroupEconomicaViews {...sharedProps} moduleKey={activeModuleKey} />;
      case 'm11_instalaciones_patrimonio':
      case 'm12_documentacion':
      case 'm13_inscripciones_admisiones':
      case 'm14_asistencia_institucional':
        return <GroupOperacionesViews {...sharedProps} moduleKey={activeModuleKey} />;
      case 'm15_comunicacion':
      case 'm16_convenios_relaciones':
      case 'm17_atencion_miembro':
      case 'm18_seguridad_auditoria':
      case 'm19_indicadores_supervision':
      case 'm20_configuracion_automatizaciones':
        return <GroupRelacionesYControlViews {...sharedProps} moduleKey={activeModuleKey} />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Unified Institutional Command Header */}
      <div className={`p-4 lg:p-5 ${cardCls} space-y-4 print:hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {effectiveIdentity.logoDataUrl ? (
              <img
                src={effectiveIdentity.logoDataUrl}
                alt={effectiveIdentity.commercialName}
                className="w-11 h-11 rounded-xl object-cover border border-white/10 shrink-0"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm text-white shrink-0"
                style={{ backgroundColor: activeInstitution.primaryColor || '#C83246' }}
              >
                {activeInstitution.crestInitials || 'SP'}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C83246] flex items-center gap-1">
                  <Landmark className="w-3.5 h-3.5" />
                  <span>Administración Institucional</span>
                </span>
                <span className={`text-[11px] ${textMuted}`}>·</span>
                <span className={`text-[11px] font-medium ${textMuted}`}>
                  {activeInstitution.plan}
                </span>
              </div>
              <h1 className={`text-lg font-extrabold truncate ${textPrimary}`}>
                {effectiveIdentity.commercialName || activeInstitution.name}
              </h1>
            </div>
          </div>

          {/* Search + Sede Selector */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Buscar módulo, herramienta, socio o documento..."
                className={`w-full pl-9 pr-8 py-2 rounded-xl border text-xs ${inputCls}`}
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Building2 className={`w-4 h-4 ${textMuted}`} />
              <select
                value={selectedSede}
                onChange={(e) => setSelectedSede(e.target.value)}
                className={`px-3 py-2 rounded-xl border text-xs font-medium ${inputCls}`}
                aria-label="Filtrar por sede"
              >
                {availableSedes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Global Search Results Dropdown */}
        {searchResults.length > 0 && (
          <div className={`p-3 rounded-xl border ${subCardCls} space-y-1.5`}>
            <div className={`text-[11px] font-bold uppercase ${textMuted}`}>
              Resultados Instantáneos ({searchResults.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {searchResults.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={res.onClick}
                  className={`text-left p-2.5 rounded-lg border ${cardCls} hover:border-[#C83246] transition-colors cursor-pointer`}
                >
                  <div className="text-[10px] font-bold text-[#C83246] uppercase">{res.badge}</div>
                  <div className={`text-xs font-bold truncate ${textPrimary}`}>{res.title}</div>
                  <div className={`text-[11px] truncate ${textMuted}`}>{res.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Primary Shell Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSelectDashboard}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sectionMode === 'dashboard' ? btnPrimaryCls : btnSecondaryCls
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Resumen Ejecutivo</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('modules')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sectionMode === 'modules' ? btnPrimaryCls : btnSecondaryCls
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>6 Grupos / 20 Módulos</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionMode('tools')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sectionMode === 'tools' ? btnPrimaryCls : btnSecondaryCls
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>9 Herramientas Pro ({decisions.length} pend.)</span>
            </button>
            <button type="button" onClick={()=>setSectionMode('access')} className={sectionMode==='access'?btnPrimaryCls:btnSecondaryCls}>
              Institución y permisos
            </button>
          </div>

          {sectionMode !== 'dashboard' && (
            <button
              type="button"
              onClick={onSelectDashboard}
              className={`${btnSecondaryCls} flex items-center gap-1`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al Resumen</span>
            </button>
          )}
        </div>

        {/* Group + Module Navigation Strip */}
        {sectionMode === 'modules' && (
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
            <div className="flex flex-wrap gap-1.5">
              {ADMIN_GROUPS.map((grp) => {
                const active = activeGroupKey === grp.key;
                return (
                  <button
                    key={grp.key}
                    type="button"
                    onClick={() => {
                      setActiveGroupKey(grp.key);
                      const firstMod = ADMIN_MODULES.find((m) => m.groupKey === grp.key);
                      if (firstMod) setActiveModuleKey(firstMod.key);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                      active
                        ? 'text-white border-transparent'
                        : isDark
                        ? 'bg-[#0B0E14] border-white/[0.08] text-slate-300 hover:border-white/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                    style={active ? { backgroundColor: grp.accentHex } : undefined}
                  >
                    <span className="font-mono opacity-80">{grp.code}.</span>
                    <span>{grp.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {groupModules.map((mod) => {
                const active = activeModuleKey === mod.key;
                return (
                  <button
                    key={mod.key}
                    type="button"
                    onClick={() => setActiveModuleKey(mod.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#C83246]/15 text-[#C83246] border border-[#C83246]/40'
                        : isDark
                        ? 'bg-white/[0.03] text-slate-300 border border-white/[0.06] hover:bg-white/[0.07]'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-mono mr-1">{mod.number}.</span>
                    {mod.shortTitle}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 9 Pro Tools Navigation Strip */}
        {sectionMode === 'tools' && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
            {ADVANCED_ADMIN_TOOLS.map((tool) => {
              const active = activeToolKey === tool.key;
              return (
                <button
                  key={tool.key}
                  type="button"
                  onClick={() => setActiveToolKey(tool.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#C83246] text-white'
                      : isDark
                      ? 'bg-white/[0.04] text-slate-300 border border-white/[0.08] hover:bg-white/[0.08]'
                      : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Compass className="w-3 h-3 opacity-80" />
                  <span>
                    {tool.code}. {tool.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Body */}
      {sectionMode === 'dashboard' && <AdminDashboardView {...sharedProps} />}
      {sectionMode === 'modules' && renderActiveModule()}
      {sectionMode === 'tools' && <AdminAdvancedSuiteViews {...sharedProps} toolKey={activeToolKey} />}
      {sectionMode === 'access' && <InstitutionAccessPanel key={instId} />}
    </div>
  );
};
