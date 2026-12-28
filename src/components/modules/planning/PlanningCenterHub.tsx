import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  History,
  Plus,
  Search,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import {
  PLAN_LEVELS,
  PLAN_STATUSES,
  PLAN_TYPES,
  PlanStatus,
  PlanTemplate,
  PlanVersionEntry,
  SPORTS_DISCIPLINES_CATALOG,
  TrainingPlan,
  addDaysISO,
  diffDaysISO,
  getMondayISO,
} from '../../../lib/planningUtils';
import {
  IntegratedPersonRecord,
  IntegratedStaffMember,
} from '../../../lib/planningIntegration';
import { PlanningAuditEntry } from '../../../lib/planningV3Store';

interface PlanningCenterHubProps {
  isDark: boolean;
  plans: TrainingPlan[];
  activePlan: TrainingPlan | null;
  disciplines: DisciplineRecord[];
  allCategories: CategoryDivisionRecord[];
  roster: IntegratedPersonRecord[];
  staff: IntegratedStaffMember[];
  versions: PlanVersionEntry[];
  auditLogs: PlanningAuditEntry[];
  canCreateEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
  onSelectPlan: (planId: string) => void;
  onOpenWizard: () => void;
  onUpdatePlan: (planId: string, patch: Partial<TrainingPlan>) => void;
  onDuplicatePlan: (planId: string) => void;
  onDeletePlan: (planId: string) => void;
  onCreateSnapshot: (planId: string, label: string) => void;
  onRestoreVersion: (ver: PlanVersionEntry) => void;
  onOpenExportModal: () => void;
  onShareWithStaff: (planId: string, coachNames: string[]) => void;
}

export const PlanningCenterHub: React.FC<PlanningCenterHubProps> = ({
  isDark,
  plans,
  activePlan,
  disciplines,
  allCategories,
  roster,
  staff,
  versions,
  auditLogs,
  canCreateEdit,
  canDelete,
  canExport,
  onSelectPlan,
  onOpenWizard,
  onUpdatePlan,
  onDuplicatePlan,
  onDeletePlan,
  onCreateSnapshot,
  onRestoreVersion,
  onOpenExportModal,
  onShareWithStaff,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sportFilter, setSportFilter] = useState<string>('all');
  const [subPanel, setSubPanel] = useState<'ficha' | 'deportistas' | 'versiones' | 'auditoria'>('ficha');
  const [newSpecObj, setNewSpecObj] = useState('');
  const [athleteSearch, setAthleteSearch] = useState('');
  const [snapshotNote, setSnapshotNote] = useState('');
  const [shareOpen, setShareOpen] = useState(false);

  const surfaceCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const sportOptions = useMemo(() => {
    const names = new Set<string>(SPORTS_DISCIPLINES_CATALOG);
    disciplines.forEach((d) => names.add(d.name));
    plans.forEach((p) => p.sport && names.add(p.sport));
    return Array.from(names).sort();
  }, [disciplines, plans]);

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (sportFilter !== 'all' && p.sport !== sportFilter) return false;
      if (!q) return true;
      const catName = resolveCanonicalCategoryName(p.categoryId, p.categoryName, allCategories).name;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.sport.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q) ||
        (p.headCoach || '').toLowerCase().includes(q)
      );
    });
  }, [plans, search, statusFilter, sportFilter, allCategories]);

  const planVersions = useMemo(
    () => (activePlan ? versions.filter((v) => v.planId === activePlan.id) : []),
    [versions, activePlan]
  );

  const planAuditLogs = useMemo(
    () =>
      activePlan
        ? auditLogs.filter((l) => l.entityId === activePlan.id || l.entityName === activePlan.name)
        : auditLogs.slice(0, 20),
    [auditLogs, activePlan]
  );

  const selectedCategoryObj = activePlan
    ? allCategories.find((c) => c.id === activePlan.categoryId)
    : undefined;

  const filteredRoster = useMemo(() => {
    const q = athleteSearch.trim().toLowerCase();
    return roster.filter((r) => {
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.dni.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [roster, athleteSearch]);

  const handleToggleAthlete = (athleteId: string) => {
    if (!activePlan || !canCreateEdit) return;
    const prev = activePlan.assignedAthleteIds || [];
    const next = prev.includes(athleteId)
      ? prev.filter((id) => id !== athleteId)
      : [...prev, athleteId];
    onUpdatePlan(activePlan.id, { assignedAthleteIds: next });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left Directory Column */}
      <div className={`rounded-2xl border p-4 lg:col-span-4 ${surfaceCls}`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold">Centro de Planificaciones</h2>
            <p className={`text-[11px] tabular-nums ${mutedCls}`}>
              {filteredPlans.length} de {plans.length} registros
            </p>
          </div>
          {canCreateEdit && (
            <button
              type="button"
              onClick={onOpenWizard}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Crear
            </button>
          )}
        </div>

        <div className="mt-3 space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, código, categoría o DT..."
              className={`${inputCls} pl-8`}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={inputCls}
            >
              <option value="all">Todos los estados</option>
              {PLAN_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              className={inputCls}
            >
              <option value="all">Todas las disciplinas</option>
              {sportOptions.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 max-h-[560px] space-y-2 overflow-y-auto pr-1">
          {filteredPlans.length === 0 ? (
            <div className={`rounded-xl border border-dashed p-5 text-center text-xs ${mutedCls}`}>
              No se encontraron planificaciones con los filtros actuales.
            </div>
          ) : (
            filteredPlans.map((p) => {
              const selected = p.id === activePlan?.id;
              const catName = resolveCanonicalCategoryName(p.categoryId, p.categoryName, allCategories).name;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPlan(p.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    selected
                      ? isDark
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-[#1D4ED8] bg-blue-50/70'
                      : isDark
                      ? 'border-white/[0.06] bg-[#0B0E14] hover:border-white/[0.14]'
                      : 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {p.code}
                    </span>
                    <span
                      className={`font-semibold ${
                        p.status === 'Activa'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : p.status === 'Archivada'
                          ? mutedCls
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-bold">{p.name}</p>
                  <p className={`mt-0.5 truncate text-[11px] ${mutedCls}`}>
                    {p.sport} · {catName} · {p.season || p.year || p.startDateISO.slice(0, 4)}
                  </p>
                  <p className={`mt-0.5 truncate text-[11px] tabular-nums ${mutedCls}`}>
                    {p.startDateISO} → {p.endDateISO} ({p.weeksCount} sem.)
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Full Editor & Inspector */}
      <div className={`rounded-2xl border p-5 lg:col-span-8 ${surfaceCls}`}>
        {!activePlan ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <FileText className="h-10 w-10 text-blue-600" />
            <h3 className="mt-3 font-display text-base font-bold">Creá o seleccioná una planificación</h3>
            <p className={`mt-1 max-w-md text-xs ${mutedCls}`}>
              Cada planificación se vincula directamente a las disciplinas, categorías, grupos, cuerpo técnico y deportistas existentes del club.
            </p>
            {canCreateEdit && (
              <button
                type="button"
                onClick={onOpenWizard}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600"
              >
                <Plus className="h-4 w-4" />
                Abrir Asistente de Planificación
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Action Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-white/[0.08]">
              <div className="min-w-0">
                <p className={`text-xs font-medium ${mutedCls}`}>
                  {activePlan.code} · Última edición {activePlan.updatedAtISO.slice(0, 10)} por {activePlan.updatedBy}
                </p>
                <h2 className="mt-0.5 truncate font-display text-lg font-extrabold">{activePlan.name}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {canCreateEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => onDuplicatePlan(activePlan.id)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePlan(activePlan.id, {
                          status: activePlan.status === 'Archivada' ? 'Activa' : 'Archivada',
                          archivedAtISO: activePlan.status === 'Archivada' ? undefined : new Date().toISOString(),
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Archive className="h-3.5 w-3.5" />
                      {activePlan.status === 'Archivada' ? 'Reactivar' : 'Archivar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareOpen((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Compartir CT
                    </button>
                  </>
                )}
                {canExport && (
                  <button
                    type="button"
                    onClick={onOpenExportModal}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar / Imprimir
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => onDeletePlan(activePlan.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-600 hover:text-white whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                )}
              </div>
            </div>

            {shareOpen && (
              <div
                className={`rounded-xl border p-3 ${
                  isDark ? 'border-blue-500/30 bg-blue-500/10' : 'border-blue-200 bg-blue-50/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Compartir con Cuerpo Técnico del Club</p>
                  <button type="button" onClick={() => setShareOpen(false)}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {staff.length === 0 ? (
                    <p className={`text-xs ${mutedCls}`}>
                      No hay integrantes cargados en Cuerpo Técnico / RRHH.
                    </p>
                  ) : (
                    staff.map((st) => {
                      const shared = (activePlan.sharedWithCoaches || []).includes(st.fullName);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            const prev = activePlan.sharedWithCoaches || [];
                            const next = shared
                              ? prev.filter((x) => x !== st.fullName)
                              : [...prev, st.fullName];
                            onShareWithStaff(activePlan.id, next);
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                            shared
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : isDark
                              ? 'border-white/10 bg-[#0B0E14] text-slate-300'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {shared ? '✓ ' : '+ '}
                          {st.fullName} ({st.roleTitle})
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Sub-navigation inside Plan */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ficha', label: 'Ficha General y Objetivos' },
                  { id: 'deportistas', label: `Deportistas Asociados (${activePlan.assignedAthleteIds?.length || 0})` },
                  { id: 'versiones', label: `Versiones Anteriores (${planVersions.length})` },
                  { id: 'auditoria', label: `Historial de Cambios (${planAuditLogs.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubPanel(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    subPanel === tab.id
                      ? 'bg-[#1D4ED8] text-white'
                      : isDark
                      ? 'bg-[#0B0E14] text-slate-300 hover:bg-white/[0.06]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {subPanel === 'ficha' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Nombre de la Planificación</label>
                  <input
                    disabled={!canCreateEdit}
                    value={activePlan.name}
                    onChange={(e) => onUpdatePlan(activePlan.id, { name: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Estado</label>
                  <select
                    disabled={!canCreateEdit}
                    value={activePlan.status}
                    onChange={(e) => onUpdatePlan(activePlan.id, { status: e.target.value as PlanStatus })}
                    className={inputCls}
                  >
                    {PLAN_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Disciplina</label>
                  <select
                    disabled={!canCreateEdit}
                    value={activePlan.sport}
                    onChange={(e) => {
                      const disc = disciplines.find((d) => d.name === e.target.value);
                      onUpdatePlan(activePlan.id, { sport: e.target.value, sportId: disc?.id });
                    }}
                    className={inputCls}
                  >
                    {sportOptions.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Categoría (Registro Real)</label>
                  <select
                    disabled={!canCreateEdit}
                    value={activePlan.categoryId}
                    onChange={(e) => {
                      const cat = allCategories.find((c) => c.id === e.target.value);
                      onUpdatePlan(activePlan.id, {
                        categoryId: e.target.value,
                        categoryName: cat?.name || activePlan.categoryName,
                        sportId: cat?.disciplineId || activePlan.sportId,
                      });
                    }}
                    className={inputCls}
                  >
                    {allCategories.length === 0 && (
                      <option value={activePlan.categoryId}>{activePlan.categoryName}</option>
                    )}
                    {allCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Equipo / Grupo</label>
                  {selectedCategoryObj && (selectedCategoryObj.groups?.length || 0) > 0 ? (
                    <select
                      disabled={!canCreateEdit}
                      value={activePlan.groupName}
                      onChange={(e) => onUpdatePlan(activePlan.id, { groupName: e.target.value })}
                      className={inputCls}
                    >
                      {selectedCategoryObj.groups!.map((g) => (
                        <option key={g.id} value={g.name}>
                          {g.name}
                        </option>
                      ))}
                      <option value="Plantel Completo">Plantel Completo</option>
                    </select>
                  ) : (
                    <input
                      disabled={!canCreateEdit}
                      value={activePlan.groupName}
                      onChange={(e) => onUpdatePlan(activePlan.id, { groupName: e.target.value })}
                      className={inputCls}
                    />
                  )}
                </div>

                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Temporada</label>
                  <input
                    disabled={!canCreateEdit}
                    value={activePlan.season || `Temporada ${activePlan.year || new Date().getFullYear()}`}
                    onChange={(e) => onUpdatePlan(activePlan.id, { season: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Año</label>
                  <input
                    disabled={!canCreateEdit}
                    type="number"
                    value={activePlan.year || Number(activePlan.startDateISO.slice(0, 4)) || new Date().getFullYear()}
                    onChange={(e) => onUpdatePlan(activePlan.id, { year: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Tipo / Nivel</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      disabled={!canCreateEdit}
                      value={activePlan.planType}
                      onChange={(e) => onUpdatePlan(activePlan.id, { planType: e.target.value as TrainingPlan['planType'] })}
                      className={inputCls}
                    >
                      {PLAN_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <select
                      disabled={!canCreateEdit}
                      value={activePlan.level}
                      onChange={(e) => onUpdatePlan(activePlan.id, { level: e.target.value as TrainingPlan['level'] })}
                      className={inputCls}
                    >
                      {PLAN_LEVELS.map((lv) => (
                        <option key={lv} value={lv}>{lv}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Entrenador Responsable</label>
                  <input
                    disabled={!canCreateEdit}
                    list="sp-staff-datalist"
                    value={activePlan.headCoach}
                    onChange={(e) => onUpdatePlan(activePlan.id, { headCoach: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Preparador Físico</label>
                  <input
                    disabled={!canCreateEdit}
                    list="sp-staff-datalist"
                    value={activePlan.fitnessCoach}
                    onChange={(e) => onUpdatePlan(activePlan.id, { fitnessCoach: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <datalist id="sp-staff-datalist">
                  {staff.map((st) => (
                    <option key={st.id} value={st.fullName}>
                      {st.roleTitle}
                    </option>
                  ))}
                </datalist>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Inicio</label>
                    <input
                      disabled={!canCreateEdit}
                      type="date"
                      value={activePlan.startDateISO}
                      onChange={(e) => onUpdatePlan(activePlan.id, { startDateISO: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Finalización</label>
                    <input
                      disabled={!canCreateEdit}
                      type="date"
                      value={activePlan.endDateISO}
                      onChange={(e) => onUpdatePlan(activePlan.id, { endDateISO: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Objetivos Generales</label>
                  <textarea
                    disabled={!canCreateEdit}
                    rows={2}
                    value={activePlan.generalObjective}
                    onChange={(e) => onUpdatePlan(activePlan.id, { generalObjective: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Objetivos Específicos</label>
                  <div className="flex flex-wrap gap-1.5">
                    {activePlan.specificObjectives.map((obj, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                          isDark ? 'border-white/10 bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        {obj}
                        {canCreateEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePlan(activePlan.id, {
                                specificObjectives: activePlan.specificObjectives.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  {canCreateEdit && (
                    <div className="mt-2 flex gap-2">
                      <input
                        value={newSpecObj}
                        onChange={(e) => setNewSpecObj(e.target.value)}
                        placeholder="Agregar objetivo específico..."
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newSpecObj.trim()) return;
                          onUpdatePlan(activePlan.id, {
                            specificObjectives: [...activePlan.specificObjectives, newSpecObj.trim()],
                          });
                          setNewSpecObj('');
                        }}
                        className="rounded-xl bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap shrink-0"
                      >
                        + Agregar
                      </button>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Observaciones</label>
                  <textarea
                    disabled={!canCreateEdit}
                    rows={2}
                    value={activePlan.observations}
                    onChange={(e) => onUpdatePlan(activePlan.id, { observations: e.target.value })}
                    className={inputCls}
                    placeholder="Notas metodológicas, consideraciones de infraestructura o acuerdos del cuerpo técnico..."
                  />
                </div>
              </div>
            )}

            {subPanel === 'deportistas' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`text-xs ${mutedCls}`}>
                    Vinculación directa al Padrón Central sin duplicar registros ({roster.length} personas disponibles).
                  </p>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      value={athleteSearch}
                      onChange={(e) => setAthleteSearch(e.target.value)}
                      placeholder="Buscar deportista o DNI..."
                      className={`${inputCls} pl-8`}
                    />
                  </div>
                </div>
                {filteredRoster.length === 0 ? (
                  <div className={`rounded-xl border p-6 text-center text-xs ${mutedCls}`}>
                    No hay deportistas cargados en el Padrón Central que coincidan con la búsqueda.
                  </div>
                ) : (
                  <div className="grid max-h-[380px] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                    {filteredRoster.map((r) => {
                      const assigned = (activePlan.assignedAthleteIds || []).includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          disabled={!canCreateEdit}
                          onClick={() => handleToggleAthlete(r.id)}
                          className={`flex items-center justify-between rounded-xl border p-2.5 text-left text-xs transition ${
                            assigned
                              ? isDark
                                ? 'border-emerald-500/50 bg-emerald-500/10'
                                : 'border-emerald-500 bg-emerald-50'
                              : isDark
                              ? 'border-white/[0.08] bg-[#0B0E14]'
                              : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold">{r.fullName}</p>
                            <p className={`truncate text-[11px] ${mutedCls}`}>
                              {r.category} · DNI {r.dni || '—'} · {r.legajoCode}
                            </p>
                          </div>
                          <span className={`ml-2 shrink-0 font-bold ${assigned ? 'text-emerald-600' : mutedCls}`}>
                            {assigned ? 'Asociado' : 'Asociar'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {subPanel === 'versiones' && (
              <div className="space-y-3">
                {canCreateEdit && (
                  <div className="flex gap-2">
                    <input
                      value={snapshotNote}
                      onChange={(e) => setSnapshotNote(e.target.value)}
                      placeholder="Etiqueta de versión (ej: Ajuste Pretemporada Abril)..."
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onCreateSnapshot(activePlan.id, snapshotNote.trim() || 'Instantánea manual');
                        setSnapshotNote('');
                      }}
                      className="rounded-xl bg-[#1D4ED8] px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0"
                    >
                      Guardar Versión
                    </button>
                  </div>
                )}
                {planVersions.length === 0 ? (
                  <p className={`rounded-xl border p-4 text-center text-xs ${mutedCls}`}>
                    Aún no se guardaron versiones anteriores para esta planificación.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {planVersions.map((ver) => (
                      <div
                        key={ver.id}
                        className={`flex items-center justify-between rounded-xl border p-3 text-xs ${
                          isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div>
                          <p className="font-bold">
                            v{ver.versionNumber} · {ver.label}
                          </p>
                          <p className={`text-[11px] ${mutedCls}`}>
                            {ver.createdAtISO.slice(0, 16).replace('T', ' ')} · {ver.actorName} ({ver.actorRole})
                          </p>
                        </div>
                        {canCreateEdit && (
                          <button
                            type="button"
                            onClick={() => onRestoreVersion(ver)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-600 hover:text-white"
                          >
                            <History className="h-3.5 w-3.5" />
                            Restaurar
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {subPanel === 'auditoria' && (
              <div className="max-h-[360px] space-y-2 overflow-y-auto">
                {planAuditLogs.length === 0 ? (
                  <p className={`rounded-xl border p-4 text-center text-xs ${mutedCls}`}>
                    Sin modificaciones registradas todavía.
                  </p>
                ) : (
                  planAuditLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`rounded-xl border p-2.5 text-xs ${
                        isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{log.action}</span>
                        <span className={`font-mono text-[10px] tabular-nums ${mutedCls}`}>
                          {log.timestampISO.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <p className={`mt-0.5 text-[11px] ${mutedCls}`}>
                        {log.actorName} ({log.actorRole}) · {log.detail}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface PlanCreationWizardModalProps {
  isOpen: boolean;
  isDark: boolean;
  disciplines: DisciplineRecord[];
  categories: CategoryDivisionRecord[];
  staff: IntegratedStaffMember[];
  templates: PlanTemplate[];
  onClose: () => void;
  onConfirmCreate: (input: {
    name: string;
    sport: string;
    sportId?: string;
    categoryId: string;
    categoryName: string;
    groupName: string;
    season: string;
    year: number;
    headCoach: string;
    fitnessCoach: string;
    startDateISO: string;
    endDateISO: string;
    generalObjective: string;
    template?: PlanTemplate | null;
  }) => void;
}

export const PlanCreationWizardModal: React.FC<PlanCreationWizardModalProps> = ({
  isOpen,
  isDark,
  disciplines,
  categories,
  staff,
  templates,
  onClose,
  onConfirmCreate,
}) => {
  const monday = getMondayISO();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sourceMode, setSourceMode] = useState<'scratch' | 'template'>('scratch');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || '');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [sport, setSport] = useState(disciplines[0]?.name || 'Fútbol');
  const [groupName, setGroupName] = useState('Plantel Principal');
  const [season, setSeason] = useState(`Temporada ${new Date().getFullYear()}`);
  const [year, setYear] = useState(new Date().getFullYear());
  const [headCoach, setHeadCoach] = useState(staff[0]?.fullName || '');
  const [fitnessCoach, setFitnessCoach] = useState(staff[1]?.fullName || '');
  const [startDateISO, setStartDateISO] = useState(monday);
  const [endDateISO, setEndDateISO] = useState(addDaysISO(monday, 83));
  const [generalObjective, setGeneralObjective] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const selectedTpl =
    sourceMode === 'template' ? templates.find((t) => t.id === selectedTemplateId) || null : null;
  const selectedCat = categories.find((c) => c.id === categoryId);

  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const handleConfirm = () => {
    const cleanName = name.trim() || `Planificación ${selectedCat?.name || sport}`;
    if (!startDateISO || !endDateISO || endDateISO < startDateISO) {
      setErrorMsg('La fecha de finalización debe ser igual o posterior a la fecha de inicio.');
      return;
    }
    setErrorMsg('');
    onConfirmCreate({
      name: cleanName,
      sport,
      sportId: selectedCat?.disciplineId || disciplines.find((d) => d.name === sport)?.id,
      categoryId: selectedCat?.id || categoryId || 'cat_1',
      categoryName: selectedCat?.name || 'Sin categoría',
      groupName,
      season,
      year,
      headCoach: headCoach.trim() || selectedCat?.headCoach || 'Sin asignar',
      fitnessCoach: fitnessCoach.trim() || selectedCat?.fitnessCoach || 'Sin asignar',
      startDateISO,
      endDateISO,
      generalObjective: generalObjective.trim() || 'Desarrollo integral físico y técnico-táctico de la temporada.',
      template: selectedTpl,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        className={`w-full max-w-2xl rounded-2xl border p-5 shadow-2xl ${
          isDark ? 'border-white/[0.12] bg-[#121722] text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-white/[0.08]">
          <div>
            <h3 className="font-display text-base font-extrabold">Asistente de Nueva Planificación</h3>
            <p className={`text-xs ${mutedCls}`}>
              Paso {step} de 3 · Estructura adaptada a registros reales del club
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {step === 1 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSourceMode('scratch')}
                  className={`rounded-xl border p-3.5 text-left ${
                    sourceMode === 'scratch'
                      ? 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-500/10'
                      : isDark
                      ? 'border-white/10 bg-[#0B0E14]'
                      : 'border-slate-200'
                  }`}
                >
                  <p className="text-xs font-bold">Desde Cero (Estructura Propia)</p>
                  <p className={`mt-1 text-[11px] ${mutedCls}`}>
                    Define fechas, etapas de periodización y parámetros desde cero sin datos previos.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('template')}
                  className={`rounded-xl border p-3.5 text-left ${
                    sourceMode === 'template'
                      ? 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-500/10'
                      : isDark
                      ? 'border-white/10 bg-[#0B0E14]'
                      : 'border-slate-200'
                  }`}
                >
                  <p className="text-xs font-bold">Desde Plantilla Reutilizable ({templates.length})</p>
                  <p className={`mt-1 text-[11px] ${mutedCls}`}>
                    Acelera la carga partiendo de una plantilla institucional validada antes de confirmar.
                  </p>
                </button>
              </div>

              {sourceMode === 'template' && (
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Seleccionar Plantilla</label>
                  {templates.length === 0 ? (
                    <p className={`rounded-xl border p-3 text-xs ${mutedCls}`}>
                      No hay plantillas guardadas todavía. Se utilizará la estructura base de 4 etapas al confirmar.
                    </p>
                  ) : (
                    <select
                      value={selectedTemplateId}
                      onChange={(e) => {
                        setSelectedTemplateId(e.target.value);
                        const tpl = templates.find((t) => t.id === e.target.value);
                        if (tpl) {
                          setSport(tpl.sport);
                          setGeneralObjective(tpl.description);
                        }
                      }}
                      className={inputCls}
                    >
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.sport} · {t.snapshot.sessions.length} sesiones)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Nombre de la Planificación</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Planificación Anual 2026 · Primera División"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Disciplina</label>
                <select value={sport} onChange={(e) => setSport(e.target.value)} className={inputCls}>
                  {Array.from(new Set([...SPORTS_DISCIPLINES_CATALOG, ...disciplines.map((d) => d.name)])).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Categoría del Club</label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    const c = categories.find((x) => x.id === e.target.value);
                    if (c) {
                      if (c.headCoach) setHeadCoach(c.headCoach);
                      if (c.fitnessCoach) setFitnessCoach(c.fitnessCoach);
                    }
                  }}
                  className={inputCls}
                >
                  {categories.length === 0 && <option value="cat_1">Categoría General</option>}
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Equipo / Grupo</label>
                <input value={groupName} onChange={(e) => setGroupName(e.target.value)} className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Temporada</label>
                  <input value={season} onChange={(e) => setSeason(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Año</label>
                  <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Entrenador Responsable</label>
                <input
                  list="wizard-staff-list"
                  value={headCoach}
                  onChange={(e) => setHeadCoach(e.target.value)}
                  placeholder="Seleccionar o escribir DT"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Preparador Físico</label>
                <input
                  list="wizard-staff-list"
                  value={fitnessCoach}
                  onChange={(e) => setFitnessCoach(e.target.value)}
                  placeholder="Seleccionar o escribir PF"
                  className={inputCls}
                />
              </div>
              <datalist id="wizard-staff-list">
                {staff.map((s) => (
                  <option key={s.id} value={s.fullName}>{s.roleTitle}</option>
                ))}
              </datalist>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Fecha de Inicio</label>
                  <input type="date" value={startDateISO} onChange={(e) => setStartDateISO(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Fecha de Finalización</label>
                  <input type="date" value={endDateISO} onChange={(e) => setEndDateISO(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Objetivo General</label>
                <textarea
                  rows={2}
                  value={generalObjective}
                  onChange={(e) => setGeneralObjective(e.target.value)}
                  placeholder="Objetivo rector de la temporada o período..."
                  className={inputCls}
                />
              </div>
              <div
                className={`rounded-xl border p-3 text-xs ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <p className="font-bold">Resumen a confirmar</p>
                <p className={`mt-1 ${mutedCls}`}>
                  {name.trim() || `Planificación ${selectedCat?.name || sport}`} · {sport} · {selectedCat?.name || 'Categoría'} · {diffDaysISO(startDateISO, endDateISO)} días ({Math.max(1, Math.ceil(diffDaysISO(startDateISO, endDateISO) / 7))} semanas)
                </p>
                <p className={`mt-1 ${mutedCls}`}>
                  Se creará la estructura de Macrociclo y 4 etapas proporcionales (Preparación General, Específica, Competitiva y Transición) editable en todo momento.
                </p>
              </div>
              {errorMsg && <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>}
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-200/80 pt-3 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((s) => (s - 1) as 1 | 2 | 3) : onClose())}
            className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
              isDark ? 'border-white/10 hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
            }`}
          >
            {step > 1 ? 'Anterior' : 'Cancelar'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
              className="rounded-xl bg-[#1D4ED8] px-5 py-2 text-xs font-bold text-white hover:bg-blue-600"
            >
              Siguiente
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirmar y Crear Planificación
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
