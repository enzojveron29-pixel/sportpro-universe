import React, { useState } from 'react';
import {
  BookmarkPlus,
  History,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  PlanTemplate,
  PlanVersionEntry,
  PlannedSession,
  PlanningPermissionRule,
  SPORTS_DISCIPLINES_CATALOG,
  TrainingPlan,
} from '../../../lib/planningUtils';
import { CrimsonSectionBanner, NeonArenaCard, resolveSportCardVisual } from '../shared/NeonArenaCard';

interface TemplatesHistoryTabProps {
  isDark: boolean;
  canManagePermissions: boolean;
  activePlan: TrainingPlan | null;
  sessions: PlannedSession[];
  templates: PlanTemplate[];
  versions: PlanVersionEntry[];
  permissions: PlanningPermissionRule[];
  onSaveAsTemplate: (params: {
    name: string;
    scope: PlanTemplate['scope'];
    sport: string;
    description: string;
  }) => void;
  onApplyTemplate: (template: PlanTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onCreateSnapshot: (label: string) => void;
  onRestoreVersion: (version: PlanVersionEntry) => void;
  onUpdatePermission: (
    role: string,
    field: keyof Omit<PlanningPermissionRule, 'role'>,
    value: boolean
  ) => void;
}

export const TemplatesHistoryTab: React.FC<TemplatesHistoryTabProps> = ({
  isDark,
  canManagePermissions,
  activePlan,
  templates,
  versions,
  permissions,
  onSaveAsTemplate,
  onApplyTemplate,
  onDeleteTemplate,
  onCreateSnapshot,
  onRestoreVersion,
  onUpdatePermission,
}) => {
  const [tplName, setTplName] = useState('');
  const [tplScope, setTplScope] = useState<PlanTemplate['scope']>('Institucional');
  const [tplSport, setTplSport] = useState(activePlan?.sport || 'Fútbol');
  const [tplDesc, setTplDesc] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | PlanTemplate['scope']>('all');
  const [snapshotLabel, setSnapshotLabel] = useState('');

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const filteredTemplates = templates.filter(
    (t) => scopeFilter === 'all' || t.scope === scopeFilter
  );

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim()) return;
    onSaveAsTemplate({
      name: tplName.trim(),
      scope: tplScope,
      sport: tplSport,
      description: tplDesc.trim() || 'Plantilla generada desde SportPro Planificaciones.',
    });
    setTplName('');
    setTplDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Templates Section */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSaveTemplate}
          className={`space-y-3 rounded-2xl border p-5 lg:col-span-4 ${cardCls}`}
        >
          <div className="flex items-center gap-2">
            <BookmarkPlus className="h-4 w-4 text-rose-500" />
            <h3 className="font-display text-sm font-bold">Guardar Plan Actual como Plantilla</h3>
          </div>
          <input
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
            placeholder="Nombre de la plantilla..."
            className={inputCls}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={tplScope}
              onChange={(e) => setTplScope(e.target.value as PlanTemplate['scope'])}
              className={inputCls}
            >
              <option value="Personal">Personal</option>
              <option value="Institucional">Institucional</option>
              <option value="Compartida">Compartida</option>
            </select>
            <select
              value={tplSport}
              onChange={(e) => setTplSport(e.target.value)}
              className={inputCls}
            >
              {SPORTS_DISCIPLINES_CATALOG.map((sp) => (
                <option key={sp} value={sp}>{sp}</option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={tplDesc}
            onChange={(e) => setTplDesc(e.target.value)}
            placeholder="Descripción y contexto de reutilización..."
            className={inputCls}
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-500"
          >
            Guardar Plantilla Reutilizable
          </button>
        </form>

        <div className={`rounded-2xl border p-5 lg:col-span-8 space-y-4 ${cardCls}`}>
          <CrimsonSectionBanner
            title={`Biblioteca de Plantillas (${filteredTemplates.length})`}
            subtitle="Aplica cualquier estructura base al instante para acelerar tu planificación"
            icon={<BookmarkPlus className="h-4 w-4 text-white" />}
            helpId="planificaciones.plantillas"
            rightSlot={
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'Personal', 'Institucional', 'Compartida'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setScopeFilter(sc)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                      scopeFilter === sc
                        ? 'bg-white text-[#820718]'
                        : 'bg-black/30 text-white/85 hover:bg-black/50 border border-white/20'
                    }`}
                  >
                    {sc === 'all' ? 'Todas' : sc}
                  </button>
                ))}
              </div>
            }
          />

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {filteredTemplates.map((tpl, idx) => {
              const visual = resolveSportCardVisual(`${tpl.sport} ${tpl.name}`, undefined, idx);
              return (
                <NeonArenaCard
                  key={tpl.id}
                  compact
                  title={tpl.name}
                  eyebrow={`${tpl.scope} · ${tpl.sport} · ${tpl.level}`}
                  subtitle={tpl.description}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={() => onApplyTemplate(tpl)}
                  topRightSlot={
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTemplate(tpl.id);
                      }}
                      className="rounded-lg bg-black/55 border border-white/15 p-1.5 text-rose-300 hover:bg-rose-600 hover:text-white cursor-pointer"
                      title="Eliminar plantilla"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  }
                  metrics={[
                    { label: 'Sesiones base', value: tpl.snapshot.sessions.length, highlight: true },
                    { label: 'Autor', value: tpl.createdBy.split(' ')[0] },
                  ]}
                  footerSlot={
                    <div className="border-t border-[var(--sp-border)] px-3 py-2 bg-[var(--sp-surface-2)] dark:bg-[#0B0F18] flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onApplyTemplate(tpl);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                      >
                        <Play className="h-3 w-3" />
                        Aplicar Plantilla
                      </button>
                      <span className="font-mono text-[10px] text-[var(--sp-text-soft)]">
                        {tpl.sport}
                      </span>
                    </div>
                  }
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Version History & Restore */}
      <div className={`rounded-2xl border p-5 ${cardCls}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-rose-500" />
            <h3 className="font-display text-sm font-bold">Historial de Versiones & Restauración ({versions.length})</h3>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={snapshotLabel}
              onChange={(e) => setSnapshotLabel(e.target.value)}
              placeholder="Etiqueta de versión (ej. Ajuste pre-clásico)"
              className={`${inputCls} w-64`}
            />
            <button
              type="button"
              onClick={() => {
                onCreateSnapshot(snapshotLabel.trim() || `Instantánea ${new Date().toLocaleTimeString()}`);
                setSnapshotLabel('');
              }}
              className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
            >
              Crear Instantánea
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {versions.map((ver) => (
            <div
              key={ver.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{ver.label}</span>
                  <span className={`tabular-nums ${mutedCls}`}>· {ver.createdAtISO.replace('T', ' ').slice(0, 16)}</span>
                </div>
                <p className={mutedCls}>
                  {ver.actorName} ({ver.actorRole}) — {ver.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRestoreVersion(ver)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar Versión
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Section 17: Integrated Role Permissions Matrix */}
      <div className={`rounded-2xl border p-5 ${cardCls}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-rose-500" />
            <h3 className="font-display text-sm font-bold">
              Matriz de Permisos por Rol Institucional (Integrada con SportPro)
            </h3>
          </div>
          {!canManagePermissions && (
            <span className={`inline-flex items-center gap-1 text-xs ${mutedCls}`}>
              <Lock className="h-3.5 w-3.5" />
              Solo lectura (editable por Superadmin / Presidencia / Administración)
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={mutedCls}>
              <tr className={`border-b ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                <th className="py-2 pr-3">Rol SportPro</th>
                <th className="py-2 px-2 text-center">Ver Planes</th>
                <th className="py-2 px-2 text-center">Crear/Editar</th>
                <th className="py-2 px-2 text-center">Asignar</th>
                <th className="py-2 px-2 text-center">Subir Media</th>
                <th className="py-2 px-2 text-center">Eliminar</th>
                <th className="py-2 px-2 text-center">Exportar</th>
                <th className="py-2 px-2 text-center">IA Asistente</th>
                <th className="py-2 px-2 text-center">Registrar Carga</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map((perm) => {
                const fields: Array<keyof Omit<PlanningPermissionRule, 'role'>> = [
                  'canView',
                  'canCreateEdit',
                  'canAssign',
                  'canUploadMedia',
                  'canDelete',
                  'canExport',
                  'canUseAI',
                  'canLogExecution',
                ];
                return (
                  <tr key={perm.role} className={`border-b ${isDark ? 'border-white/[0.06]' : 'border-slate-200/70'}`}>
                    <td className="py-2.5 pr-3 font-semibold">{perm.role}</td>
                    {fields.map((f) => (
                      <td key={f} className="py-2 px-2 text-center">
                        <input
                          type="checkbox"
                          disabled={!canManagePermissions || perm.role === 'Superadmin'}
                          checked={perm[f]}
                          onChange={(e) => onUpdatePermission(perm.role, f, e.target.checked)}
                          className="h-4 w-4 accent-rose-600 disabled:opacity-50"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
