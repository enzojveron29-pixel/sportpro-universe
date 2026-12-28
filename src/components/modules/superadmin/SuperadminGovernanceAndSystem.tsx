import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  Lock,
  Save,
  Search,
  Shield,
  Sliders,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ROLE_GROUPS, SYSTEM_AREAS, SYSTEM_MODULES, UNIVERSAL_GESTIONES } from '../../../data/catalog';
import {
  ATHLONIX_ROLE_CATEGORIES,
  Ax02ClinicalTier,
  Ax02RoleCategoryId,
  getAx02RoleProfile,
} from '../../../data/athlonixRoleCatalog';
import { ATHLONIX_SECTORS, AthlonixSectorId } from '../../../data/athlonixOrgCatalog';
import { useSportPro } from '../../../context/SportProContext';
import { formatArsPriceLabel } from '../../../lib/membershipUtils';
import { getActivityCapabilityProfile } from '../../../lib/roleCapabilityMatrix';
import { SportProRole } from '../../../types/sportpro';
import { PlanConfigItem, PlatformRulesState } from './types';
import { FactoryResetControl } from '../shared/FactoryResetControl';

interface GovernanceAndSystemProps {
  section: string;
  selectedRole: SportProRole;
  setSelectedRole: React.Dispatch<React.SetStateAction<SportProRole>>;
  planConfigs: PlanConfigItem[];
  setPlanConfigs: React.Dispatch<React.SetStateAction<PlanConfigItem[]>>;
  platformRules: PlatformRulesState;
  setPlatformRules: React.Dispatch<React.SetStateAction<PlatformRulesState>>;
  onExportDocx: () => void;
  exportingDocx: boolean;
  onExportCsv: () => void;
}

const ACCENT_PRESETS = ['#C83246', '#2E8B6D', '#3B7DDD', '#6E5DC6', '#C68A32', '#735EC2'];

export const SuperadminGovernanceAndSystem: React.FC<GovernanceAndSystemProps> = ({
  section,
  selectedRole,
  setSelectedRole,
  planConfigs,
  setPlanConfigs,
  platformRules,
  setPlatformRules,
  onExportDocx,
  exportingDocx,
  onExportCsv,
}) => {
  const {
    institutions,
    activeInstitution,
    updateActiveInstitution,
    moduleItems,
    auditLogs,
    roleCustomModules,
    toggleRoleModuleAccess,
    toggleAx02ModuleAccess,
    setRoleModulesList,
    resetRoleModulesOverride,
    setSimulatedRole,
    setSimulatedAx02Code,
    disabledModuleIds,
    toggleGlobalModule,
    moduleLabelOverrides,
    setModuleLabelOverride,
    getModuleDisplayTitle,
    platformRoleProfiles,
    updatePlatformRoleProfile,
    membershipPlans,
    updateMembershipPlans,
    logAudit,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';

  const [rbacSearch, setRbacSearch] = useState('');
  const [rbacAreaFilter, setRbacAreaFilter] = useState<string>('all');
  const [selectedRbacAx02Code, setSelectedRbacAx02Code] = useState<string>(
    () => platformRoleProfiles[0]?.code || 'AX-02-001'
  );
  const [rbacQuickRoleSearch, setRbacQuickRoleSearch] = useState('');
  const [roleCatFilter, setRoleCatFilter] = useState<'all' | Ax02RoleCategoryId>('all');
  const [roleSectorFilter, setRoleSectorFilter] = useState<'all' | AthlonixSectorId>('all');
  const [roleClinicalFilter, setRoleClinicalFilter] = useState<'all' | Ax02ClinicalTier>('all');
  const [roleCatalogSearch, setRoleCatalogSearch] = useState('');
  const [editingAx02Code, setEditingAx02Code] = useState<string | null>(null);
  const [editAx02Title, setEditAx02Title] = useState('');
  const [editAx02Notes, setEditAx02Notes] = useState('');
  const [modSearch, setModSearch] = useState('');
  const [modAreaFilter, setModAreaFilter] = useState<string>('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [globalEditorAccent, setGlobalEditorAccent] = useState(activeInstitution.primaryColor);
  const [globalEditorSecondary, setGlobalEditorSecondary] = useState(activeInstitution.secondaryColor);
  const [paramsSavedNote, setParamsSavedNote] = useState<string | null>(null);
  const [planDraftPrices, setPlanDraftPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(membershipPlans.map((p) => [p.id, String(p.priceArs)]))
  );
  const [savingMembershipPlans, setSavingMembershipPlans] = useState(false);
  const [membershipPlansFeedback, setMembershipPlansFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    setPlanDraftPrices(Object.fromEntries(membershipPlans.map((p) => [p.id, String(p.priceArs)])));
  }, [membershipPlans]);

  const handleSaveMembershipPrices = async () => {
    setSavingMembershipPlans(true);
    setMembershipPlansFeedback(null);
    try {
      const payload = membershipPlans.map((p) => {
        const parsed = Number(planDraftPrices[p.id] ?? p.priceArs);
        return {
          id: p.id,
          priceArs: Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : p.priceArs,
        };
      });
      await updateMembershipPlans(payload);
      logAudit(
        'Precios de Membresía Actualizados',
        'superadmin',
        payload.map((item) => `${item.id}: ${formatArsPriceLabel(item.priceArs)}`).join(' | ')
      );
      setMembershipPlansFeedback({
        type: 'ok',
        text: 'Precios guardados y actualizados en el formulario de registro.',
      });
      window.setTimeout(() => setMembershipPlansFeedback(null), 4000);
    } catch (err) {
      setMembershipPlansFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudieron guardar los precios.',
      });
    } finally {
      setSavingMembershipPlans(false);
    }
  };

  const filteredAx02Roles = useMemo(() => {
    const q = roleCatalogSearch.trim().toLowerCase();
    return platformRoleProfiles.filter((r) => {
      if (roleCatFilter !== 'all' && r.categoryId !== roleCatFilter) return false;
      if (roleSectorFilter !== 'all' && !r.compatibleSectors.includes(roleSectorFilter)) return false;
      if (roleClinicalFilter !== 'all' && r.clinicalAccessTier !== roleClinicalFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q) ||
        r.baseRole.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
  }, [
    platformRoleProfiles,
    roleCatFilter,
    roleSectorFilter,
    roleClinicalFilter,
    roleCatalogSearch,
  ]);

  const reportData = useMemo(
    () =>
      institutions.map((i) => {
        const instItems = moduleItems.filter((item) => !item.deleted && item.institutionId === i.id);
        const socios = instItems.filter((item) => item.moduleId === 'personas' || item.moduleId === 'inscripciones').length;
        const financeCount = instItems.filter((item) => item.moduleId === 'finanzas').length;
        return {
          name: i.crestInitials || i.name,
          socios,
          ingresosK: financeCount,
        };
      }),
    [institutions, moduleItems]
  );

  const surfacePanel = isDark
    ? 'bg-[#0E131D] border border-white/[0.08] text-slate-100'
    : 'bg-white border border-slate-200/90 text-slate-900 shadow-xs';

  const inputClass = isDark
    ? 'px-3 py-2 rounded-lg bg-[#090C12] border border-white/[0.1] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500'
    : 'px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500';

  const renderRegistrationMembershipPricingCard = () => (
    <div
      className={`p-4 rounded-xl border space-y-4 ${
        isDark ? 'bg-[#090C12] border-rose-500/25' : 'bg-rose-50/40 border-rose-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-display text-sm font-bold flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-rose-500" />
            <span>Precios de Membresías de Registro (ARS$)</span>
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Modificá el valor que ven los nuevos usuarios al registrarse y elegir su plan de duración.
          </p>
        </div>
        <button
          type="button"
          disabled={savingMembershipPlans}
          onClick={() => void handleSaveMembershipPrices()}
          className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{savingMembershipPlans ? 'Guardando...' : 'Guardar Precios'}</span>
        </button>
      </div>

      {membershipPlansFeedback && (
        <div
          className={`px-3 py-2 rounded-lg text-xs font-medium ${
            membershipPlansFeedback.type === 'ok'
              ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
              : 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
          }`}
        >
          {membershipPlansFeedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {membershipPlans.map((plan) => {
          const draftNum = Number(planDraftPrices[plan.id] ?? plan.priceArs);
          return (
            <div
              key={plan.id}
              className={`p-3 rounded-xl border space-y-2 ${
                isDark ? 'bg-[#0E131D] border-white/[0.08]' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold">{plan.name}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-semibold">
                  {plan.durationLabel}
                </span>
              </div>
              <label className="block space-y-1 text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">Precio (ARS$)</span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={planDraftPrices[plan.id] ?? String(plan.priceArs)}
                  onChange={(e) =>
                    setPlanDraftPrices((prev) => ({
                      ...prev,
                      [plan.id]: e.target.value,
                    }))
                  }
                  className={`${inputClass} w-full font-mono tabular-nums`}
                />
              </label>
              <p className="font-mono text-[10px] text-rose-500 font-semibold tabular-nums">
                Visible en registro: {formatArsPriceLabel(Number.isFinite(draftNum) ? draftNum : plan.priceArs)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (section === 'rbac' || section === 'sidebar_role') {
    const selectedAx02Profile = selectedRbacAx02Code
      ? platformRoleProfiles.find((p) => p.code === selectedRbacAx02Code) ||
        getAx02RoleProfile(selectedRbacAx02Code)
      : null;

    const activityCapability = selectedRbacAx02Code
      ? getActivityCapabilityProfile({
          baseRole: selectedAx02Profile?.baseRole ?? selectedRole,
          ax02RoleCode: selectedRbacAx02Code,
        })
      : getActivityCapabilityProfile({ baseRole: selectedRole });

    const activeTargetKey = selectedRbacAx02Code || selectedRole;
    const isCustomizedTarget = Boolean(roleCustomModules[activeTargetKey]);

    const allowedList = selectedRbacAx02Code
      ? roleCustomModules[selectedRbacAx02Code] ?? Array.from(activityCapability.allowedModuleIds)
      : roleCustomModules[selectedRole] ??
        SYSTEM_MODULES.filter((x) => x.allowedRoles.includes(selectedRole)).map((x) => x.id);

    const quickRoleMatches = platformRoleProfiles.filter((r) => {
      const rq = rbacQuickRoleSearch.trim().toLowerCase();
      if (!rq) return false;
      return (
        r.title.toLowerCase().includes(rq) ||
        r.categoryName.toLowerCase().includes(rq) ||
        r.baseRole.toLowerCase().includes(rq) ||
        r.code.toLowerCase().includes(rq)
      );
    });

    const toggleAreaModules = (areaModuleIds: string[], enableAll: boolean) => {
      const next = enableAll
        ? Array.from(new Set([...allowedList, ...areaModuleIds]))
        : allowedList.filter((id) => !areaModuleIds.includes(id));
      setRoleModulesList(activeTargetKey, next);
      logAudit(
        'Permisos RBAC Actualizados',
        'superadmin_rbac',
        `${enableAll ? 'Habilitó' : 'Ocultó'} área completa para ${
          selectedAx02Profile ? `${selectedAx02Profile.title} (${selectedAx02Profile.code})` : selectedRole
        }.`
      );
    };

    const q = rbacSearch.trim().toLowerCase();
    const areasToRender = SYSTEM_AREAS.filter((area) => {
      if (rbacAreaFilter !== 'all' && area.id !== rbacAreaFilter) return false;
      return SYSTEM_MODULES.some(
        (m) =>
          m.areaId === area.id &&
          (!q || m.title.toLowerCase().includes(q) || m.shortTitle.toLowerCase().includes(q))
      );
    });

    return (
      <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display text-base font-bold">
              {section === 'sidebar_role'
                ? 'Visibilidad de Barra Lateral por Rol'
                : 'Roles, Permisos & Matriz RBAC'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {allowedList.length} de {SYSTEM_MODULES.length} módulos habilitados para{' '}
              <span className="font-semibold text-rose-500">
                {selectedAx02Profile ? selectedAx02Profile.title : selectedRole}
              </span>
              {selectedAx02Profile ? ` (${selectedAx02Profile.code} · Base: ${selectedAx02Profile.baseRole})` : ''}
              {' · '}
              <span>
                {activityCapability.clinicalAccessTier === 'clinical_restricted'
                  ? 'Clínico autorizado'
                  : activityCapability.clinicalAccessTier === 'derived_readonly'
                  ? 'Derivante solo lectura'
                  : 'No clínico'}
              </span>
              {activityCapability.canApproveOnboarding ? ' · Aprobador de altas' : ''}
              {isCustomizedTarget ? ' · Permisos personalizados' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedRbacAx02Code}
              onChange={(e) => {
                const code = e.target.value;
                setSelectedRbacAx02Code(code);
                if (code) {
                  const ax = getAx02RoleProfile(code);
                  if (ax) setSelectedRole(ax.baseRole);
                }
              }}
              aria-label="Seleccionar rol específico (100 perfiles)"
              className={`${inputClass} max-w-[300px]`}
            >
              <option value="">— Editar solo Rol Base ({selectedRole}) —</option>
              {ATHLONIX_ROLE_CATEGORIES.map((cat) => (
                <optgroup key={cat.id} label={`${cat.id} · ${cat.name}`}>
                  {platformRoleProfiles
                    .filter((p) => p.categoryId === cat.id)
                    .map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.title} ({p.baseRole}){!p.active ? ' [Inactivo]' : ''}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>

            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value as SportProRole);
                setSelectedRbacAx02Code('');
              }}
              aria-label="Rol base del sistema"
              className={inputClass}
            >
              {ROLE_GROUPS.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                if (selectedRbacAx02Code) {
                  setSimulatedAx02Code(selectedRbacAx02Code);
                } else {
                  setSimulatedRole(selectedRole);
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Previsualizar Rol</span>
            </button>
          </div>
        </div>

        {/* Buscador rápido de los 100 roles específicos + acciones de matriz */}
        <div className={`p-3 rounded-xl border space-y-2.5 ${isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={rbacQuickRoleSearch}
                onChange={(e) => setRbacQuickRoleSearch(e.target.value)}
                placeholder="Buscar entre los 100 roles específicos (ej: Pilates, Kinesiólogo, Propietario, Capacitación)..."
                className={`${inputClass} pl-8 w-full`}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {selectedAx02Profile && (
                <button
                  type="button"
                  onClick={() =>
                    void updatePlatformRoleProfile(selectedAx02Profile.code, {
                      active: !selectedAx02Profile.active,
                    })
                  }
                  className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    selectedAx02Profile.active
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-500/20 text-slate-400 border border-white/10'
                  }`}
                >
                  {selectedAx02Profile.active ? 'Rol Activo' : 'Rol Inactivo'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setRoleModulesList(
                    activeTargetKey,
                    SYSTEM_MODULES.map((m) => m.id)
                  );
                  logAudit('Permisos RBAC', 'superadmin_rbac', `Habilitó todos los módulos para ${activeTargetKey}`);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500/10 font-semibold cursor-pointer"
              >
                Habilitar Todos
              </button>
              {isCustomizedTarget && (
                <button
                  type="button"
                  onClick={() => {
                    resetRoleModulesOverride(activeTargetKey);
                    logAudit('Permisos RBAC', 'superadmin_rbac', `Restauró matriz por defecto de ${activeTargetKey}`);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-amber-500/35 text-amber-400 hover:bg-amber-500/10 font-semibold cursor-pointer"
                >
                  Restaurar Default
                </button>
              )}
            </div>
          </div>

          {quickRoleMatches.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-1">
              {quickRoleMatches.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => {
                    setSelectedRbacAx02Code(r.code);
                    setSelectedRole(r.baseRole);
                    setRbacQuickRoleSearch('');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer transition ${
                    selectedRbacAx02Code === r.code
                      ? 'bg-rose-600 text-white border-rose-500 font-semibold'
                      : isDark
                      ? 'border-white/10 text-slate-300 hover:bg-white/[0.06]'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {r.title} <span className="opacity-65">({r.categoryName})</span>
                </button>
              ))}
            </div>
          )}

          {selectedAx02Profile && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-slate-200/60 dark:border-white/[0.06]">
              <span className="text-slate-400">
                <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                  {selectedAx02Profile.title}:
                </strong>{' '}
                {selectedAx02Profile.description}
              </span>
              <span className="font-mono text-[10px] text-rose-400">
                Alcance: {selectedAx02Profile.scopeLevel} · Base: {selectedAx02Profile.baseRole}
              </span>
            </div>
          )}
        </div>

        {selectedRbacAx02Code && activityCapability.restrictedSummary.length > 0 && (
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
            <strong>Reglas activas para {activityCapability.displayRoleTitle}:</strong>{' '}
            {activityCapability.restrictedSummary.join(' · ')}
          </div>
        )}

        {/* Filters bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={rbacSearch}
              onChange={(e) => setRbacSearch(e.target.value)}
              placeholder="Filtrar módulo por nombre..."
              className={`${inputClass} pl-8 w-64`}
            />
          </div>
          <select
            value={rbacAreaFilter}
            onChange={(e) => setRbacAreaFilter(e.target.value)}
            className={inputClass}
          >
            <option value="all">Todas las áreas ({SYSTEM_AREAS.length})</option>
            {SYSTEM_AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        {/* Grouped Module Matrix */}
        <div className="space-y-5 max-h-[540px] overflow-y-auto pr-1">
          {areasToRender.map((area) => {
            const mods = SYSTEM_MODULES.filter(
              (m) =>
                m.areaId === area.id &&
                (!q || m.title.toLowerCase().includes(q) || m.shortTitle.toLowerCase().includes(q))
            );
            const modIdsInArea = mods.map((m) => m.id);
            const activeInArea = mods.filter((m) => allowedList.includes(m.id)).length;
            return (
              <div key={area.id} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-white/[0.06] pb-1.5">
                  <h4 className="font-display text-xs font-bold">
                    {area.name}
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleAreaModules(modIdsInArea, true)}
                      className="text-[10px] font-semibold text-emerald-400 hover:underline cursor-pointer"
                    >
                      Habilitar área
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAreaModules(modIdsInArea, false)}
                      className="text-[10px] font-semibold text-slate-400 hover:text-rose-400 hover:underline cursor-pointer"
                    >
                      Ocultar área
                    </button>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {activeInArea}/{mods.length} visibles
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {mods.map((m) => {
                    const enabled = allowedList.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          if (selectedRbacAx02Code) {
                            toggleAx02ModuleAccess(selectedRbacAx02Code, m.id);
                            logAudit(
                              'Permiso RBAC por Rol',
                              'superadmin_rbac',
                              `${enabled ? 'Ocultó' : 'Habilitó'} ${m.id} para ${selectedRbacAx02Code}`
                            );
                          } else {
                            toggleRoleModuleAccess(selectedRole, m.id);
                          }
                        }}
                        className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs text-left cursor-pointer transition-colors ${
                          enabled
                            ? isDark
                              ? 'border-rose-500/45 bg-rose-500/10 text-slate-100'
                              : 'border-rose-300 bg-rose-50/70 text-slate-900'
                            : isDark
                            ? 'border-white/[0.07] bg-[#090C12] text-slate-500 hover:text-slate-300'
                            : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <span className="truncate font-medium">{getModuleDisplayTitle(m.id)}</span>
                        <span
                          className={`font-mono text-[10px] font-bold shrink-0 ${
                            enabled ? 'text-rose-500' : 'text-slate-400'
                          }`}
                        >
                          {enabled ? 'Visible' : 'Oculto'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {areasToRender.length === 0 && (
            <p className="py-10 text-center text-xs text-slate-500">
              No se encontraron módulos para ese criterio.
            </p>
          )}
        </div>

        {section === 'rbac' && (
          <div className="pt-5 border-t border-slate-200/70 dark:border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-sm font-bold flex items-center gap-2">
                  <Shield className="w-4 h-4 text-rose-500" />
                  <span>
                    Catálogo Maestro de {platformRoleProfiles.length} Roles Institucionales
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-emerald-400">
                    {platformRoleProfiles.length} perfiles especializados configurables con alcance, matrícula, expiración y protección clínica.
                  </span>
                </p>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                Mostrando {filteredAx02Roles.length} de {platformRoleProfiles.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={roleCatalogSearch}
                  onChange={(e) => setRoleCatalogSearch(e.target.value)}
                  placeholder="Buscar rol o título..."
                  className={`${inputClass} pl-8 w-full`}
                />
              </div>
              <select
                value={roleCatFilter}
                onChange={(e) => setRoleCatFilter(e.target.value as 'all' | Ax02RoleCategoryId)}
                className={inputClass}
              >
                <option value="all">Todas las categorías</option>
                {ATHLONIX_ROLE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={roleSectorFilter}
                onChange={(e) => setRoleSectorFilter(e.target.value as 'all' | AthlonixSectorId)}
                className={inputClass}
              >
                <option value="all">Todos los sectores</option>
                {ATHLONIX_SECTORS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={roleClinicalFilter}
                onChange={(e) => setRoleClinicalFilter(e.target.value as 'all' | Ax02ClinicalTier)}
                className={inputClass}
              >
                <option value="all">Todos los niveles clínicos</option>
                <option value="clinical_restricted">Clínico autorizado</option>
                <option value="derived_readonly">Derivante solo lectura</option>
                <option value="wellness_non_clinical">Bienestar no clínico</option>
                <option value="none">Sin acceso clínico</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredAx02Roles.map((r) => {
                const isEditing = editingAx02Code === r.code;
                return (
                  <div
                    key={r.code}
                    className={`p-3 rounded-xl border text-xs space-y-2 ${
                      isDark ? 'bg-[#090C12] border-white/[0.07]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="text-rose-400 font-semibold">{r.categoryName}</span>
                          {r.requiresLicense && <span className="text-emerald-400">· Matrícula</span>}
                          {r.requiresExpiration && <span className="text-sky-400">· Temporal</span>}
                          {r.clinicalAccessTier === 'clinical_restricted' && (
                            <span className="text-emerald-400">· Clínico</span>
                          )}
                          {r.clinicalAccessTier === 'derived_readonly' && (
                            <span className="text-sky-400">· Solo Lectura</span>
                          )}
                        </div>
                        <p className="font-semibold text-sm mt-0.5 truncate">{r.title}</p>
                        <p className="text-[11px] text-slate-400 line-clamp-2">{r.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void updatePlatformRoleProfile(r.code, { active: !r.active })}
                        className={`px-2 py-1 rounded-md text-[10px] font-mono font-semibold cursor-pointer shrink-0 ${
                          r.active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-500/20 text-slate-400'
                        }`}
                      >
                        {r.active ? 'Activo' : 'Inactivo'}
                      </button>
                    </div>

                    {isEditing ? (
                      <div className="space-y-1.5 pt-1">
                        <input
                          type="text"
                          value={editAx02Title}
                          onChange={(e) => setEditAx02Title(e.target.value)}
                          placeholder="Título visible"
                          className={`${inputClass} w-full`}
                        />
                        <input
                          type="text"
                          value={editAx02Notes}
                          onChange={(e) => setEditAx02Notes(e.target.value)}
                          placeholder="Notas institucionales de gobernanza"
                          className={`${inputClass} w-full`}
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingAx02Code(null)}
                            className="px-2.5 py-1 rounded-md border border-white/[0.1] text-[11px] cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void updatePlatformRoleProfile(r.code, {
                                title: editAx02Title.trim() || r.title,
                                notes: editAx02Notes.trim(),
                              });
                              logAudit(
                                'Catálogo de Roles Actualizado',
                                'superadmin_rbac',
                                `${editAx02Title.trim() || r.title} actualizado.`
                              );
                              setEditingAx02Code(null);
                            }}
                            className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Guardar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/50 dark:border-white/[0.05] text-[10px]">
                        <span className="text-slate-400 font-mono">
                          Base: {r.baseRole} ·{' '}
                          {(roleCustomModules[r.code] ??
                            Array.from(
                              getActivityCapabilityProfile({
                                baseRole: r.baseRole,
                                ax02RoleCode: r.code,
                              }).allowedModuleIds
                            )).length}{' '}
                          mód.{roleCustomModules[r.code] ? ' (Editado)' : ''}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRole(r.baseRole);
                              setSelectedRbacAx02Code(r.code);
                            }}
                            className="px-2 py-1 rounded border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                          >
                            Configurar Matriz
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAx02Code(r.code);
                              setEditAx02Title(r.title);
                              setEditAx02Notes(r.notes || '');
                            }}
                            className="px-2 py-1 rounded border border-white/[0.1] hover:bg-white/[0.06] cursor-pointer"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setSimulatedAx02Code(r.code)}
                            className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Simular</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (section === 'sys_mods') {
    const q = modSearch.trim().toLowerCase();
    const filteredMods = SYSTEM_MODULES.filter((m) => {
      if (modAreaFilter !== 'all' && m.areaId !== modAreaFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        (moduleLabelOverrides[m.id] ?? '').toLowerCase().includes(q)
      );
    });

    return (
      <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display text-base font-bold">
              Módulos del Sistema ({SYSTEM_MODULES.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {SYSTEM_MODULES.length - disabledModuleIds.length} activos · {disabledModuleIds.length}{' '}
              desactivados · Edita nombres visibles globalmente
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={modSearch}
                onChange={(e) => setModSearch(e.target.value)}
                placeholder="Buscar módulo o ID..."
                className={`${inputClass} pl-8 w-52`}
              />
            </div>
            <select
              value={modAreaFilter}
              onChange={(e) => setModAreaFilter(e.target.value)}
              className={inputClass}
            >
              <option value="all">Todas las áreas</option>
              {SYSTEM_AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.shortName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 z-10 bg-white dark:bg-[#0E131D]">
              <tr className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Área & ID</th>
                <th className="py-2.5 pr-4 font-semibold">Etiqueta Visible (editable)</th>
                <th className="py-2.5 text-right font-semibold">Estado Global</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {filteredMods.map((m) => {
                const disabled = disabledModuleIds.includes(m.id);
                const area = SYSTEM_AREAS.find((a) => a.id === m.areaId);
                const isProtected = m.areaId === 'area_superadmin';
                return (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4">
                      <p className="font-medium">{area?.shortName ?? 'Sistema'}</p>
                      <p className="font-mono text-[11px] text-slate-400">{m.id}</p>
                    </td>
                    <td className="py-2.5 pr-4">
                      <input
                        type="text"
                        value={moduleLabelOverrides[m.id] ?? m.title}
                        onChange={(e) => setModuleLabelOverride(m.id, e.target.value)}
                        className={`${inputClass} w-full max-w-md`}
                      />
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isProtected}
                        onClick={() => toggleGlobalModule(m.id)}
                        title={
                          isProtected
                            ? 'Los módulos de Superadmin no pueden desactivarse'
                            : 'Alternar disponibilidad global'
                        }
                        className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors ${
                          isProtected
                            ? 'bg-slate-100 dark:bg-white/[0.05] text-slate-400 cursor-not-allowed inline-flex items-center gap-1'
                            : disabled
                            ? 'bg-slate-200 dark:bg-white/[0.08] text-slate-500 dark:text-slate-300 cursor-pointer'
                            : 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 cursor-pointer'
                        }`}
                      >
                        {isProtected && <Lock className="w-3 h-3" />}
                        <span>{disabled ? 'Desactivado' : 'Activo'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'plans') {
    return (
      <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
        <div className="pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <h3 className="font-display text-base font-bold">Planes & Suscripciones (ARS$)</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configura tarifas mensuales, cupos máximos de socios y renovación automática por nivel
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {planConfigs.map((cfg) => {
            const seatsUsingPlan = institutions.filter((i) => i.plan === cfg.plan).length;
            return (
              <div
                key={cfg.plan}
                className={`p-5 rounded-xl border space-y-4 ${
                  isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-display font-bold text-base">{cfg.plan}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{cfg.audience}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-rose-500 tabular-nums">
                      ARS$ {cfg.priceArs.toLocaleString('es-AR')}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {seatsUsingPlan} {seatsUsingPlan === 1 ? 'sede activa' : 'sedes activas'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="block space-y-1">
                    <span className="text-slate-500 dark:text-slate-400">Tarifa mensual (ARS$)</span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={cfg.priceArs}
                      onChange={(e) =>
                        setPlanConfigs((prev) =>
                          prev.map((p) =>
                            p.plan === cfg.plan ? { ...p, priceArs: Number(e.target.value) } : p
                          )
                        )
                      }
                      className={`${inputClass} w-full font-mono tabular-nums`}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-slate-500 dark:text-slate-400">Cupo de socios</span>
                    <input
                      type="number"
                      min={10}
                      step={50}
                      value={cfg.maxSeats}
                      onChange={(e) =>
                        setPlanConfigs((prev) =>
                          prev.map((p) =>
                            p.plan === cfg.plan ? { ...p, maxSeats: Number(e.target.value) } : p
                          )
                        )
                      }
                      className={`${inputClass} w-full font-mono tabular-nums`}
                    />
                  </label>
                </div>

                <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Renovación automática</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPlanConfigs((prev) =>
                        prev.map((p) =>
                          p.plan === cfg.plan ? { ...p, autoRenew: !p.autoRenew } : p
                        )
                      )
                    }
                    className={`px-3 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                      cfg.autoRenew
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-slate-200 dark:bg-white/[0.08] text-slate-400'
                    }`}
                  >
                    {cfg.autoRenew ? 'Habilitada' : 'Manual'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {renderRegistrationMembershipPricingCard()}
      </div>
    );
  }

  if (section === 'reports') {
    const totalSocios = reportData.reduce((acc, r) => acc + r.socios, 0);
    const totalIngresosK = reportData.reduce((acc, r) => acc + r.ingresosK, 0);

    return (
      <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display text-base font-bold">
              Reportes & Analítica Consolidada Inter-Institucional
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Totales de red: {totalSocios.toLocaleString('es-AR')} socios · ARS${' '}
              {(totalIngresosK * 1000).toLocaleString('es-AR')} proyectados
            </p>
          </div>
          <button
            type="button"
            onClick={onExportCsv}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/[0.12] hover:border-rose-500/50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-rose-500" />
            <span>Exportar Consolidado CSV</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-200/70 dark:border-white/[0.07] pb-5">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Volumen de Socios Red</p>
            <p className="font-display text-2xl font-extrabold tabular-nums mt-0.5">
              {totalSocios.toLocaleString('es-AR')}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Ingresos Consolidados</p>
            <p className="font-display text-2xl font-extrabold text-sky-500 tabular-nums mt-0.5">
              ARS$ {(totalIngresosK * 1000).toLocaleString('es-AR')}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Sedes Activas Evaluadas</p>
            <p className="font-display text-2xl font-extrabold text-rose-500 tabular-nums mt-0.5">
              {institutions.length}
            </p>
          </div>
        </div>

        <div className="h-72 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData} barGap={8}>
              <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.2} vertical={false} />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0B0E14' : '#ffffff',
                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: isDark ? '#f1f5f9' : '#0f172a',
                }}
              />
              <Bar dataKey="socios" fill="#C83246" radius={[6, 6, 0, 0]} name="Socios Activos" />
              <Bar dataKey="ingresosK" fill="#3B7DDD" radius={[6, 6, 0, 0]} name="Ingresos (k ARS$)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (section === 'params') {
    return (
      <div className={`rounded-2xl p-5 space-y-6 ${surfacePanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display text-base font-bold">
              Parámetros Globales & Identidad de Sede
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ajustes en tiempo real para {activeInstitution.name} y reglas globales de plataforma
            </p>
          </div>
          {paramsSavedNote && (
            <span className="text-xs font-medium text-emerald-500 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{paramsSavedNote}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Live Visual Editor */}
          <div className="space-y-4">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <Sliders className="w-4 h-4 text-rose-500" />
              <span>SuperadminGlobalEditor — Identidad en Vivo</span>
            </h4>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Color Primario</span>
                <div className="flex items-center gap-2">
                  {ACCENT_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setGlobalEditorAccent(hex)}
                      aria-label={`Color ${hex}`}
                      className={`w-6 h-6 rounded-md cursor-pointer border transition-transform ${
                        globalEditorAccent === hex
                          ? 'scale-110 border-white ring-2 ring-rose-500'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={globalEditorAccent}
                    onChange={(e) => setGlobalEditorAccent(e.target.value)}
                    className="w-8 h-7 rounded cursor-pointer bg-transparent"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Color Secundario</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-400">{globalEditorSecondary}</span>
                  <input
                    type="color"
                    value={globalEditorSecondary}
                    onChange={(e) => setGlobalEditorSecondary(e.target.value)}
                    className="w-8 h-7 rounded cursor-pointer bg-transparent"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    updateActiveInstitution({
                      primaryColor: globalEditorAccent,
                      secondaryColor: globalEditorSecondary,
                    });
                    logAudit(
                      'SuperadminGlobalEditor',
                      'superadmin',
                      `Paleta de ${activeInstitution.name} actualizada (${globalEditorAccent} / ${globalEditorSecondary})`
                    );
                    setParamsSavedNote(`Colores aplicados a ${activeInstitution.name}`);
                    window.setTimeout(() => setParamsSavedNote(null), 3000);
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  Aplicar en Vivo
                </button>
              </div>
            </div>
          </div>

          {/* Platform Rules */}
          <div className="space-y-4">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-sky-500" />
              <span>Reglas Operativas Globales</span>
            </h4>

            <div className="space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setPlatformRules((p) => ({ ...p, requireDniOnJoin: !p.requireDniOnJoin }));
                  logAudit('Parámetro Global', 'superadmin', 'Regla de exigencia de DNI actualizada.');
                }}
                className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-left">
                  <p className="font-semibold">Exigir DNI / Documento en Registro</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Validación obligatoria al dar de alta nuevos socios o atletas
                  </p>
                </div>
                <span
                  className={`font-mono font-bold ${
                    platformRules.requireDniOnJoin ? 'text-emerald-500' : 'text-slate-400'
                  }`}
                >
                  {platformRules.requireDniOnJoin ? 'Activo' : 'Opcional'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlatformRules((p) => ({ ...p, maintenanceMode: !p.maintenanceMode }));
                  logAudit('Modo Mantenimiento', 'superadmin', 'Estado de mantenimiento alternado.');
                }}
                className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-left">
                  <p className="font-semibold">Modo Mantenimiento Global</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Restringe sesiones no administrativas durante ventanas técnicas
                  </p>
                </div>
                <span
                  className={`font-mono font-bold ${
                    platformRules.maintenanceMode ? 'text-rose-500' : 'text-emerald-500'
                  }`}
                >
                  {platformRules.maintenanceMode ? 'Activado' : 'Operativo'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="block space-y-1">
                  <span className="text-slate-500 dark:text-slate-400">Cuota IA diaria base</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={platformRules.defaultAiQuota}
                    onChange={(e) =>
                      setPlatformRules((p) => ({ ...p, defaultAiQuota: Number(e.target.value) }))
                    }
                    className={`${inputClass} w-full font-mono tabular-nums`}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-500 dark:text-slate-400">Retención auditoría (días)</span>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={platformRules.retentionDays}
                    onChange={(e) =>
                      setPlatformRules((p) => ({ ...p, retentionDays: Number(e.target.value) }))
                    }
                    className={`${inputClass} w-full font-mono tabular-nums`}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {renderRegistrationMembershipPricingCard()}

        <FactoryResetControl />
      </div>
    );
  }

  if (section === 'manual') {
    return (
      <div className={`rounded-2xl p-5 space-y-6 ${surfacePanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display text-base font-bold">
              Manual Interactivo (ⓘ) & Fórmulas Oficiales
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Documentación técnica de las {SYSTEM_AREAS.length} áreas, {SYSTEM_MODULES.length}{' '}
              módulos y {UNIVERSAL_GESTIONES.length} gestiones configurables
            </p>
          </div>
          <button
            type="button"
            onClick={onExportDocx}
            disabled={exportingDocx}
            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingDocx ? 'Generando .docx...' : 'Exportar Manual (.docx)'}</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <h4 className="font-display text-sm font-bold">Fórmulas de Ciencias del Deporte</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {[
              {
                name: 'ACWR — Carga Aguda / Crónica',
                formula: 'ACWR = Carga_7d / Media_28d',
                note: 'Zona óptima: 0.80 – 1.30',
                accent: 'text-rose-500',
              },
              {
                name: 'VAM & Zonas de Karvonen',
                formula: 'FC_Obj = FC_Rep + % · (FC_Max − FC_Rep)',
                note: 'Calibración fisiológica por zonas',
                accent: 'text-sky-500',
              },
              {
                name: '1RM Estimado (Fórmula de Epley)',
                formula: '1RM = Carga_kg · (1 + Repeticiones / 30)',
                note: 'Control de fuerza máxima',
                accent: 'text-emerald-500',
              },
              {
                name: 'Reposición Hídrica Post-Sesión',
                formula: 'Vol_ml = (Peso_pre − Peso_post) · 1500',
                note: 'Control de termorregulación',
                accent: 'text-amber-500',
              },
            ].map((item) => (
              <div
                key={item.name}
                className={`p-3.5 rounded-xl border space-y-1 ${
                  isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className={`font-semibold ${item.accent}`}>{item.name}</p>
                <p className="font-mono text-[11px]">{item.formula}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.note}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="font-display text-sm font-bold">Índice de Áreas del Sistema</h4>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05] text-xs">
            {SYSTEM_AREAS.map((area) => {
              const count = SYSTEM_MODULES.filter((m) => m.areaId === area.id).length;
              return (
                <div key={area.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {area.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {area.description}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                    {count} módulos
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // audit
  const qAudit = auditSearch.trim().toLowerCase();
  const filteredLogs = auditLogs.filter(
    (log) =>
      !qAudit ||
      log.action.toLowerCase().includes(qAudit) ||
      log.actorName.toLowerCase().includes(qAudit) ||
      log.details.toLowerCase().includes(qAudit)
  );

  return (
    <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
        <div>
          <h3 className="font-display text-base font-bold">Auditoría & Registro de Actividad</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filteredLogs.length} eventos trazados en consola multi-sede
          </p>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={auditSearch}
            onChange={(e) => setAuditSearch(e.target.value)}
            placeholder="Filtrar acción, actor o detalle..."
            className={`${inputClass} pl-8 w-64`}
          />
        </div>
      </div>

      <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
        <table className="w-full text-xs text-left">
          <thead className="sticky top-0 z-10 bg-white dark:bg-[#0E131D]">
            <tr className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
              <th className="py-2.5 pr-4 font-semibold">Fecha / Hora</th>
              <th className="py-2.5 pr-4 font-semibold">Acción</th>
              <th className="py-2.5 pr-4 font-semibold">Responsable</th>
              <th className="py-2.5 font-semibold">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {filteredLogs.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                  {log.createdAt.slice(0, 16).replace('T', ' ')}
                </td>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">{log.action}</td>
                <td className="py-2.5 pr-4 text-rose-500 font-medium whitespace-nowrap">
                  {log.actorName}
                </td>
                <td className="py-2.5 text-slate-600 dark:text-slate-300">{log.details}</td>
              </tr>
            ))}
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-slate-500">
                  No hay registros que coincidan con el filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
