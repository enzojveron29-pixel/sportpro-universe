import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  History,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import type { InstitutionBranch, SportProRole } from '../../../types/sportpro';
import type {
  OrgEntityType,
  PlanningHorizon,
  StrategicAuditEntry,
  StrategicPermissionEntry,
  StrategicScopeType,
  StrategicWorkspace,
  StrategicWorkspaceStatus,
} from '../../../types/strategicIntelligence';

interface StrategicGovernanceTabProps {
  institutionId: string;
  institutionName: string;
  branches: InstitutionBranch[];
  workspaces: StrategicWorkspace[];
  activeWorkspace: StrategicWorkspace;
  permissions: StrategicPermissionEntry[];
  audits: StrategicAuditEntry[];
  canApprove: boolean;
  canManagePermissions: boolean;
  isDark: boolean;
  actorName: string;
  onSelectWorkspace: (wsId: string) => void;
  onCreateWorkspace: (input: {
    title: string;
    scopeType: StrategicScopeType;
    scopeId: string;
    scopeName: string;
    orgType: OrgEntityType;
    horizon: PlanningHorizon;
    periodLabel: string;
  }) => Promise<void>;
  onUpdateWorkspaceGovernance: (patch: {
    status?: StrategicWorkspaceStatus;
    isLocked?: boolean;
    budgetTotalApproved?: number;
    executiveSummary?: string;
    conclusions?: string;
  }) => Promise<void>;
  onSavePermission: (entry: StrategicPermissionEntry) => Promise<void>;
}

const ENTITY_TYPES: OrgEntityType[] = [
  'Club Deportivo',
  'Gimnasio / Box',
  'Academia / Escuela',
  'Federación / Liga',
  'Empresa / Corporación',
  'Proyecto Especial',
];

const ROLE_OPTIONS: SportProRole[] = [
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
  'Director Técnico (DT)',
  'Profesor',
  'Entrenador',
  'Preparador Físico',
  'Nutricionista',
  'Fisioterapeuta',
  'Usuario general',
];

export const StrategicGovernanceTab: React.FC<StrategicGovernanceTabProps> = ({
  institutionId,
  institutionName,
  branches,
  workspaces,
  activeWorkspace,
  permissions,
  audits,
  canApprove,
  canManagePermissions,
  isDark,
  actorName,
  onSelectWorkspace,
  onCreateWorkspace,
  onUpdateWorkspaceGovernance,
  onSavePermission,
}) => {
  // Workspace creation state
  const [wsTitle, setWsTitle] = useState('');
  const [scopeType, setScopeType] = useState<StrategicScopeType>('institucion');
  const [scopeId, setScopeId] = useState(institutionId);
  const [scopeName, setScopeName] = useState(institutionName);
  const [orgType, setOrgType] = useState<OrgEntityType>(activeWorkspace.orgType);
  const [horizon, setHorizon] = useState<PlanningHorizon>('Anual');
  const [periodLabel, setPeriodLabel] = useState(String(new Date().getUTCFullYear()));

  // Workspace governance edit state
  const [budgetDraft, setBudgetDraft] = useState<number>(activeWorkspace.budgetTotalApproved);
  const [execSummaryDraft, setExecSummaryDraft] = useState(activeWorkspace.executiveSummary);
  const [conclusionsDraft, setConclusionsDraft] = useState(activeWorkspace.conclusions);

  useEffect(() => {
    setBudgetDraft(activeWorkspace.budgetTotalApproved);
    setExecSummaryDraft(activeWorkspace.executiveSummary);
    setConclusionsDraft(activeWorkspace.conclusions);
  }, [
    activeWorkspace.id,
    activeWorkspace.budgetTotalApproved,
    activeWorkspace.executiveSummary,
    activeWorkspace.conclusions,
  ]);

  // Permission form state
  const [permUid, setPermUid] = useState('');
  const [permName, setPermName] = useState('');
  const [permRole, setPermRole] = useState<string>('Director Técnico (DT)');
  const [permScopeType, setPermScopeType] = useState<StrategicScopeType>('institucion');
  const [permScopeId, setPermScopeId] = useState(institutionId);
  const [canView, setCanView] = useState(true);
  const [canEdit, setCanEdit] = useState(true);
  const [permCanApprove, setPermCanApprove] = useState(false);
  const [canDelete, setCanDelete] = useState(false);

  // Audit filter
  const [auditFilter, setAuditFilter] = useState('');

  const filteredAudits = useMemo(() => {
    const q = auditFilter.trim().toLowerCase();
    if (!q) return audits;
    return audits.filter(
      (a) =>
        a.actorName.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.details.toLowerCase().includes(q)
    );
  }, [audits, auditFilter]);

  const cardSurface = isDark
    ? 'bg-[#0F141F]/95 border-white/10 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subSurface = isDark
    ? 'bg-[#090D16] border-white/10 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputCls = isDark
    ? 'bg-[#090D16] border-white/15 text-slate-100 placeholder-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400';

  const handleCreateWs = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedScopeName = scopeName.trim() || institutionName;
    await onCreateWorkspace({
      title: wsTitle.trim() || `Plan ${horizon} · ${resolvedScopeName}`,
      scopeType,
      scopeId: scopeId.trim() || institutionId,
      scopeName: resolvedScopeName,
      orgType,
      horizon,
      periodLabel: periodLabel.trim() || String(new Date().getUTCFullYear()),
    });
    setWsTitle('');
  };

  const handleCreatePerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePermissions || !permUid.trim() || !permName.trim()) return;
    await onSavePermission({
      id: `perm_${permUid.trim()}`,
      institutionId,
      targetUid: permUid.trim(),
      targetName: permName.trim(),
      targetRole: permRole,
      scopeType: permScopeType,
      scopeId: permScopeId.trim() || institutionId,
      canView,
      canEdit,
      canApprove: permCanApprove,
      canDelete,
      grantedByName: actorName,
      updatedAtISO: new Date().toISOString(),
    });
    setPermUid('');
    setPermName('');
  };

  return (
    <div className="space-y-5">
      {/* 1. Espacios por Institución, Sede, Departamento o Proyecto */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form onSubmit={handleCreateWs} className={`xl:col-span-5 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
          <h4 className="font-display text-sm font-bold flex items-center gap-2">
            <Building2 className="w-4 h-4 text-rose-500" />
            <span>Crear Espacio por Institución / Sede / Depto / Proyecto</span>
          </h4>

          <input
            type="text"
            value={wsTitle}
            onChange={(e) => setWsTitle(e.target.value)}
            placeholder="Nombre del plan o análisis (opcional)"
            className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Nivel / Alcance</label>
              <select
                value={scopeType}
                onChange={(e) => {
                  const next = e.target.value as StrategicScopeType;
                  setScopeType(next);
                  if (next === 'institucion') {
                    setScopeId(institutionId);
                    setScopeName(institutionName);
                  } else if (next === 'sede' && branches.length > 0) {
                    setScopeId(branches[0].id);
                    setScopeName(branches[0].name);
                  } else {
                    setScopeId(`${next}_${Date.now().toString().slice(-4)}`);
                    setScopeName('');
                  }
                }}
                className={`w-full px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
              >
                <option value="institucion">Institución completa</option>
                <option value="sede">Sede / Sucursal</option>
                <option value="departamento">Departamento / Área</option>
                <option value="proyecto">Proyecto específico</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Tipo de Organización</label>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value as OrgEntityType)}
                className={`w-full px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
              >
                {ENTITY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {scopeType === 'sede' && branches.length > 0 ? (
            <select
              value={scopeId}
              onChange={(e) => {
                const br = branches.find((b) => b.id === e.target.value);
                setScopeId(e.target.value);
                if (br) setScopeName(br.name);
              }}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  Sede: {b.name} ({b.code})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={scopeName}
              onChange={(e) => setScopeName(e.target.value)}
              placeholder={`Nombre del ${scopeType}...`}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            />
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              value={horizon}
              onChange={(e) => setHorizon(e.target.value as PlanningHorizon)}
              className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
            >
              <option value="Anual">Anual</option>
              <option value="Trienal">Trienal</option>
              <option value="Quinquenal">Quinquenal</option>
            </select>
            <input
              type="text"
              value={periodLabel}
              onChange={(e) => setPeriodLabel(e.target.value)}
              placeholder="Período (ej. 2026–2028)"
              className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Crear Espacio Estratégico</span>
          </button>
        </form>

        {/* Active Workspace Governance & Approval Lock */}
        <div className={`xl:col-span-7 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-sm font-bold">
                Aprobación, Presupuesto Marco y Cierre · {activeWorkspace.title}
              </h4>
              <p className="text-[11px] font-mono text-slate-500">
                Estado actual: {activeWorkspace.status} · Versión v{activeWorkspace.versionNumber} ·{' '}
                {activeWorkspace.isLocked ? 'BLOQUEADO' : 'Editable'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => onSelectWorkspace(ws.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    ws.id === activeWorkspace.id
                      ? 'bg-rose-600 text-white'
                      : isDark
                      ? 'bg-[#090D16] text-slate-300 border border-white/10'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {ws.scopeName} ({ws.horizon})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold mb-1">
                Techo Presupuestario Autorizado ({activeWorkspace.currency})
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(Number(e.target.value))}
                  disabled={!canApprove || activeWorkspace.isLocked}
                  className={`flex-1 px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                />
                {canApprove && !activeWorkspace.isLocked && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateWorkspaceGovernance({ budgetTotalApproved: Math.max(0, budgetDraft) })
                    }
                    className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Autorizar Techo
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">
                Flujo de Aprobación y Bloqueo Directivo
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {canApprove ? (
                  <>
                    <button
                      type="button"
                      disabled={activeWorkspace.isLocked}
                      onClick={() =>
                        void onUpdateWorkspaceGovernance({ status: 'En Revisión' })
                      }
                      className="px-2.5 py-2 rounded-xl border border-sky-500/40 text-sky-400 text-xs font-bold cursor-pointer disabled:opacity-45"
                    >
                      Pasar a Revisión
                    </button>
                    <button
                      type="button"
                      disabled={activeWorkspace.isLocked}
                      onClick={() =>
                        void onUpdateWorkspaceGovernance({ status: 'Aprobado', isLocked: true })
                      }
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aprobar y Bloquear</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateWorkspaceGovernance({
                          isLocked: !activeWorkspace.isLocked,
                          status: activeWorkspace.isLocked ? 'En Revisión' : 'Cerrado',
                        })
                      }
                      className="px-2.5 py-2 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {activeWorkspace.isLocked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Desbloquear</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Cerrar Ciclo</span>
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    <span>Requiere rol o permiso de aprobación directiva.</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold mb-1">Diagnóstico / Resumen Ejecutivo del Plan</label>
              <textarea
                rows={3}
                value={execSummaryDraft}
                onChange={(e) => setExecSummaryDraft(e.target.value)}
                disabled={activeWorkspace.isLocked}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                placeholder="Síntesis ejecutiva que encabezará los informes PDF y Word..."
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Conclusiones Generales</label>
              <textarea
                rows={3}
                value={conclusionsDraft}
                onChange={(e) => setConclusionsDraft(e.target.value)}
                disabled={activeWorkspace.isLocked}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                placeholder="Conclusiones y compromisos estratégicos finales..."
              />
            </div>
          </div>
          {!activeWorkspace.isLocked && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  void onUpdateWorkspaceGovernance({
                    executiveSummary: execSummaryDraft,
                    conclusions: conclusionsDraft,
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Textos Ejecutivos
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Permisos Granulares + Historial Completo de Auditoría */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className={`xl:col-span-5 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
          <h4 className="font-display text-sm font-bold flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-500" />
            <span>Permisos Granulares del Centro Estratégico</span>
          </h4>
          <p className="text-[11px] text-slate-500">
            Define permisos explícitos de consulta, edición, aprobación y eliminación por usuario y ámbito (solo dirección/admin).
          </p>

          {canManagePermissions ? (
            <form onSubmit={handleCreatePerm} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={permUid}
                  onChange={(e) => setPermUid(e.target.value)}
                  placeholder="UID o Legajo Usuario"
                  className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <input
                  type="text"
                  required
                  value={permName}
                  onChange={(e) => setPermName(e.target.value)}
                  placeholder="Nombre completo"
                  className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={permRole}
                  onChange={(e) => setPermRole(e.target.value)}
                  className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  value={permScopeType}
                  onChange={(e) => setPermScopeType(e.target.value as StrategicScopeType)}
                  className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="institucion">Institución</option>
                  <option value="sede">Sede</option>
                  <option value="departamento">Departamento</option>
                  <option value="proyecto">Proyecto</option>
                </select>
                <input
                  type="text"
                  value={permScopeId}
                  onChange={(e) => setPermScopeId(e.target.value)}
                  placeholder="ID Ámbito"
                  className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={canView} onChange={(e) => setCanView(e.target.checked)} />
                  <span>Consultar</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={canEdit} onChange={(e) => setCanEdit(e.target.checked)} />
                  <span>Editar</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={permCanApprove} onChange={(e) => setPermCanApprove(e.target.checked)} />
                  <span>Aprobar</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={canDelete} onChange={(e) => setCanDelete(e.target.checked)} />
                  <span>Eliminar</span>
                </label>
              </div>
              <button
                type="submit"
                disabled={!permUid.trim() || !permName.trim()}
                className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
              >
                Asignar Permiso (Requiere Confirmación)
              </button>
            </form>
          ) : (
            <div className={`rounded-xl border p-3 text-xs text-slate-500 ${subSurface}`}>
              Solo Superadmin, Presidente, Administrador o Dueño de Gimnasio pueden otorgar o revocar permisos estratégicos.
            </div>
          )}

          <div className="space-y-2 pt-1">
            {permissions.length === 0 ? (
              <p className="text-xs text-slate-500">
                Sin delegaciones personalizadas; rige la matriz RBAC institucional base.
              </p>
            ) : (
              permissions.map((p) => (
                <div key={p.id} className={`rounded-xl border p-2.5 text-xs ${subSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{p.targetName} ({p.targetRole})</span>
                    <span className="font-mono text-[10px] text-slate-500">{p.scopeType}</span>
                  </div>
                  <p className="text-[11px] font-mono text-emerald-500 mt-0.5">
                    {[
                      p.canView && 'Consultar',
                      p.canEdit && 'Editar',
                      p.canApprove && 'Aprobar',
                      p.canDelete && 'Eliminar',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Sin accesos'}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Audit History */}
        <div className={`xl:col-span-7 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-sky-400" />
              <span>Historial Completo de Operaciones y Autorizaciones ({filteredAudits.length})</span>
            </h4>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Filtrar auditoría..."
                className={`pl-8 pr-3 py-1.5 rounded-xl border text-xs ${inputCls}`}
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-500">
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Usuario</th>
                  <th className="py-2 pr-3">Acción</th>
                  <th className="py-2 pr-3">Detalle</th>
                  <th className="py-2">Autorización</th>
                </tr>
              </thead>
              <tbody>
                {filteredAudits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500">
                      Sin registros de auditoría en este filtro.
                    </td>
                  </tr>
                ) : (
                  filteredAudits.map((a) => (
                    <tr key={a.id} className="border-b border-slate-200/60 dark:border-white/5">
                      <td className="py-2 pr-3 font-mono text-[11px] whitespace-nowrap">
                        {a.createdAtISO.slice(0, 16).replace('T', ' ')}
                      </td>
                      <td className="py-2 pr-3 font-semibold">{a.actorName}</td>
                      <td className="py-2 pr-3 text-rose-400 font-semibold">{a.action}</td>
                      <td className="py-2 pr-3 text-slate-500 dark:text-slate-300">{a.details}</td>
                      <td className="py-2 font-mono text-[11px] text-emerald-500 whitespace-nowrap">
                        {a.authorizedBy}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
