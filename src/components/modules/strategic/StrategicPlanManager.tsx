import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellPlus,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  FolderKanban,
  Gauge,
  Layers,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateKpiAttainmentPct,
  calculateObjectiveProgressPct,
  computeScenarioProjection,
  evaluateStrategicAlerts,
} from '../../../lib/strategicIntelligencePure';
import type {
  PlanningHorizon,
  StrategicAlertItem,
  StrategicImpactEval,
  StrategicKPI,
  StrategicObjective,
  StrategicProject,
  StrategicScenario,
  StrategicTask,
  StrategicToolItem,
  StrategicWorkspace,
} from '../../../types/strategicIntelligence';

interface StrategicPlanManagerProps {
  workspace: StrategicWorkspace;
  toolItems: StrategicToolItem[];
  objectives: StrategicObjective[];
  projects: StrategicProject[];
  tasks: StrategicTask[];
  kpis: StrategicKPI[];
  impacts: StrategicImpactEval[];
  scenarios: StrategicScenario[];
  canEdit: boolean;
  canApprove: boolean;
  canDelete: boolean;
  isLocked: boolean;
  isDark: boolean;
  actorName: string;
  onChangeHorizon: (horizon: PlanningHorizon) => Promise<void>;
  onSaveObjective: (obj: StrategicObjective, isBudgetChange: boolean) => Promise<void>;
  onDeleteObjective: (obj: StrategicObjective) => Promise<void>;
  onSaveProject: (proj: StrategicProject, isBudgetChange: boolean) => Promise<void>;
  onDeleteProject: (proj: StrategicProject) => Promise<void>;
  onSaveTask: (task: StrategicTask) => Promise<void>;
  onDeleteTask: (task: StrategicTask) => Promise<void>;
  onSaveKpi: (kpi: StrategicKPI) => Promise<void>;
  onDeleteKpi: (kpi: StrategicKPI) => Promise<void>;
  onSaveImpact: (impact: StrategicImpactEval) => Promise<void>;
  onSaveScenario: (scenario: StrategicScenario) => Promise<void>;
  onDeleteScenario: (scenario: StrategicScenario) => Promise<void>;
  onEmitSportProAlert: (alert: StrategicAlertItem) => void;
}

type PlanSubTab = 'objetivos' | 'proyectos' | 'kpis' | 'impacto' | 'escenarios' | 'alertas';

export const StrategicPlanManager: React.FC<StrategicPlanManagerProps> = ({
  workspace,
  toolItems,
  objectives,
  projects,
  tasks,
  kpis,
  impacts,
  scenarios,
  canEdit,
  canApprove,
  canDelete,
  isLocked,
  isDark,
  actorName,
  onChangeHorizon,
  onSaveObjective,
  onDeleteObjective,
  onSaveProject,
  onDeleteProject,
  onSaveTask,
  onDeleteTask,
  onSaveKpi,
  onDeleteKpi,
  onSaveImpact,
  onSaveScenario,
  onDeleteScenario,
  onEmitSportProAlert,
}) => {
  const [subTab, setSubTab] = useState<PlanSubTab>('objetivos');

  // Objective form
  const [objTitle, setObjTitle] = useState('');
  const [objPersp, setObjPersp] = useState<StrategicObjective['perspective']>('Deportiva / Misional');
  const [objSmartDesc, setObjSmartDesc] = useState('');
  const [objBase, setObjBase] = useState(0);
  const [objCurrent, setObjCurrent] = useState(0);
  const [objTarget, setObjTarget] = useState(100);
  const [objUnit, setObjUnit] = useState('%');
  const [objBudgetAlloc, setObjBudgetAlloc] = useState(0);
  const [objBudgetExec, setObjBudgetExec] = useState(0);
  const [objStartDate, setObjStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [objEndDate, setObjEndDate] = useState(`${new Date().getUTCFullYear()}-12-31`);
  const [objResp, setObjResp] = useState(actorName);

  // Project form
  const [projObjId, setProjObjId] = useState('');
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projResp, setProjResp] = useState(actorName);
  const [projBudget, setProjBudget] = useState(0);
  const [projStart, setProjStart] = useState(new Date().toISOString().slice(0, 10));
  const [projEnd, setProjEnd] = useState(`${new Date().getUTCFullYear()}-12-31`);

  // Task form
  const [taskProjId, setTaskProjId] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskResp, setTaskResp] = useState(actorName);
  const [taskDue, setTaskDue] = useState(`${new Date().getUTCFullYear()}-12-15`);
  const [taskPriority, setTaskPriority] = useState<'Alta' | 'Media' | 'Baja'>('Alta');

  // KPI form + logging
  const [kpiObjId, setKpiObjId] = useState('');
  const [kpiName, setKpiName] = useState('');
  const [kpiFormula, setKpiFormula] = useState('');
  const [kpiUnit, setKpiUnit] = useState('%');
  const [kpiBase, setKpiBase] = useState(0);
  const [kpiCurrent, setKpiCurrent] = useState(0);
  const [kpiTarget, setKpiTarget] = useState(100);
  const [kpiSource, setKpiSource] = useState('');
  const [kpiLogValues, setKpiLogValues] = useState<Record<string, string>>({});

  // Impact eval form
  const [impTargetId, setImpTargetId] = useState('');
  const [impExpected, setImpExpected] = useState('');
  const [impObserved, setImpObserved] = useState('');
  const [impScore, setImpScore] = useState(8);
  const [impRoiNote, setImpRoiNote] = useState('');
  const [impSource, setImpSource] = useState('');
  const [impLessons, setImpLessons] = useState('');
  const [impDecision, setImpDecision] = useState<StrategicImpactEval['decision']>('Mantener');

  // Scenario builder form
  const [scName, setScName] = useState('Escenario Base');
  const [scBaseRev, setScBaseRev] = useState(1000000);
  const [scBaseCost, setScBaseCost] = useState(820000);
  const [scGrowth, setScGrowth] = useState(8);
  const [scCostDelta, setScCostDelta] = useState(5);
  const [scRetentionDelta, setScRetentionDelta] = useState(2);
  const [scCapex, setScCapex] = useState(120000);
  const [scNotes, setScNotes] = useState('');

  // Inline quick-edit states (avoiding window.prompt inside iframe)
  const [editingProgressId, setEditingProgressId] = useState<string | null>(null);
  const [editingProgressVal, setEditingProgressVal] = useState<string>('');
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [editingExpenseVal, setEditingExpenseVal] = useState<string>('');

  const alerts = useMemo(
    () => evaluateStrategicAlerts({ objectives, projects, tasks, kpis, toolItems }),
    [objectives, projects, tasks, kpis, toolItems]
  );

  const budgetChartData = useMemo(
    () =>
      objectives.map((o) => ({
        name: o.title.length > 18 ? `${o.title.slice(0, 16)}…` : o.title,
        asignado: o.budgetAllocated,
        ejecutado: o.budgetExecuted,
        avancePct: calculateObjectiveProgressPct(o),
      })),
    [objectives]
  );

  const scenarioPreview = useMemo(
    () =>
      computeScenarioProjection({
        horizon: workspace.horizon,
        baseRevenue: scBaseRev,
        baseCost: scBaseCost,
        growthPct: scGrowth,
        costDeltaPct: scCostDelta,
        retentionDeltaPct: scRetentionDelta,
        capexInvestment: scCapex,
      }),
    [workspace.horizon, scBaseRev, scBaseCost, scGrowth, scCostDelta, scRetentionDelta, scCapex]
  );

  const cardSurface = isDark
    ? 'bg-[#0F141F]/95 border-white/10 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subSurface = isDark
    ? 'bg-[#090D16] border-white/10 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputCls = isDark
    ? 'bg-[#090D16] border-white/15 text-slate-100 placeholder-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400';

  const handleCreateObjective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isLocked || !objTitle.trim()) return;
    const obj: StrategicObjective = {
      id: `obj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: workspace.institutionId,
      workspaceId: workspace.id,
      horizon: workspace.horizon,
      perspective: objPersp,
      title: objTitle.trim(),
      smartDescription: objSmartDesc.trim() || objTitle.trim(),
      baseline: objBase,
      target: objTarget,
      currentValue: objCurrent,
      unit: objUnit.trim() || '%',
      budgetAllocated: Math.max(0, objBudgetAlloc),
      budgetExecuted: Math.max(0, objBudgetExec),
      startDateISO: objStartDate,
      endDateISO: objEndDate,
      responsibleName: objResp.trim() || actorName,
      status: 'En Curso',
      approvalStatus: objBudgetAlloc > 0 ? 'Pendiente Aprobación' : 'Borrador',
      linkedSourceNote: 'Plan Estratégico',
      isLocked: false,
      createdBy: actorName,
      updatedAtISO: new Date().toISOString(),
    };
    await onSaveObjective(obj, objBudgetAlloc > 0 || objBudgetExec > 0);
    setObjTitle('');
    setObjSmartDesc('');
    setObjBudgetAlloc(0);
    setObjBudgetExec(0);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isLocked || !projTitle.trim()) return;
    const proj: StrategicProject = {
      id: `prj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: workspace.institutionId,
      workspaceId: workspace.id,
      objectiveId: projObjId || objectives[0]?.id || '',
      title: projTitle.trim(),
      description: projDesc.trim(),
      scopeLabel: workspace.scopeName,
      responsibleName: projResp.trim() || actorName,
      budgetAllocated: Math.max(0, projBudget),
      budgetExecuted: 0,
      startDateISO: projStart,
      endDateISO: projEnd,
      progressPct: 0,
      status: 'En Ejecución',
      approvalStatus: 'Borrador',
      evidenceSource: 'Plan de Proyectos Estratégicos',
      isLocked: false,
      updatedAtISO: new Date().toISOString(),
    };
    await onSaveProject(proj, projBudget > 0);
    setProjTitle('');
    setProjDesc('');
    setProjBudget(0);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isLocked || !taskTitle.trim()) return;
    const proj = projects.find((p) => p.id === taskProjId) || projects[0];
    const t: StrategicTask = {
      id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: workspace.institutionId,
      workspaceId: workspace.id,
      projectId: proj?.id || '',
      objectiveId: proj?.objectiveId || objectives[0]?.id || '',
      title: taskTitle.trim(),
      responsibleName: taskResp.trim() || actorName,
      dueDateISO: taskDue,
      priority: taskPriority,
      status: 'Pendiente',
      progressPct: 0,
      notes: '',
      updatedAtISO: new Date().toISOString(),
    };
    await onSaveTask(t);
    setTaskTitle('');
  };

  const handleCreateKpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isLocked || !kpiName.trim()) return;
    const now = new Date().toISOString();
    const k: StrategicKPI = {
      id: `kpi_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: workspace.institutionId,
      workspaceId: workspace.id,
      objectiveId: kpiObjId || objectives[0]?.id || '',
      name: kpiName.trim(),
      formula: kpiFormula.trim() || 'Medición directa',
      unit: kpiUnit.trim() || '%',
      baseline: kpiBase,
      target: kpiTarget,
      currentValue: kpiCurrent,
      frequency: 'Mensual',
      thresholdWarningPct: 70,
      dataSource: kpiSource.trim() || 'SportPro / Administración',
      responsibleName: actorName,
      history: [
        {
          period: now.slice(0, 7),
          value: kpiCurrent,
          source: kpiSource.trim() || 'Carga inicial',
        },
      ],
      updatedAtISO: now,
    };
    await onSaveKpi(k);
    setKpiName('');
    setKpiFormula('');
    setKpiSource('');
  };

  const handleLogKpiMeasurement = async (kpi: StrategicKPI) => {
    const raw = kpiLogValues[kpi.id];
    const num = Number(raw);
    if (!Number.isFinite(num) || !canEdit || isLocked) return;
    const updated: StrategicKPI = {
      ...kpi,
      currentValue: num,
      history: [
        ...kpi.history,
        {
          period: new Date().toISOString().slice(0, 10),
          value: num,
          source: kpi.dataSource || 'Actualización manual',
        },
      ].slice(-24),
      updatedAtISO: new Date().toISOString(),
    };
    await onSaveKpi(updated);
    setKpiLogValues((prev) => ({ ...prev, [kpi.id]: '' }));
  };

  const handleCreateImpact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isLocked || !impObserved.trim()) return;
    const obj = objectives.find((o) => o.id === impTargetId);
    const prj = projects.find((p) => p.id === impTargetId);
    const ev: StrategicImpactEval = {
      id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: workspace.institutionId,
      workspaceId: workspace.id,
      targetType: prj ? 'project' : 'objective',
      targetId: impTargetId || workspace.id,
      targetTitle: obj?.title || prj?.title || workspace.title,
      evaluatedAtISO: new Date().toISOString().slice(0, 10),
      evaluatorName: actorName,
      expectedImpact: impExpected.trim() || 'Meta planificada del ciclo',
      observedOutcome: impObserved.trim(),
      impactScore: impScore,
      roiOrEfficiencyNote: impRoiNote.trim(),
      evidenceSource: impSource.trim() || 'Registro interno',
      lessonsLearned: impLessons.trim(),
      decision: impDecision,
    };
    await onSaveImpact(ev);
    setImpExpected('');
    setImpObserved('');
    setImpRoiNote('');
    setImpLessons('');
  };

  const handleCreateScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isLocked || !scName.trim()) return;
    const sc: StrategicScenario = {
      id: `scn_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: workspace.institutionId,
      workspaceId: workspace.id,
      name: scName.trim(),
      horizon: workspace.horizon,
      baseRevenue: scBaseRev,
      baseCost: scBaseCost,
      growthPct: scGrowth,
      costDeltaPct: scCostDelta,
      retentionDeltaPct: scRetentionDelta,
      capexInvestment: scCapex,
      projectedRevenue: scenarioPreview.projectedRevenue,
      projectedCost: scenarioPreview.projectedCost,
      projectedNet: scenarioPreview.projectedNet,
      riskScore: scenarioPreview.riskScore,
      feasibilityScore: scenarioPreview.feasibilityScore,
      assumptionsNote: scNotes.trim() || 'Simulación paramétrica sin datos inventados.',
      recommendation:
        scenarioPreview.projectedNet > 0
          ? 'Margen proyectado positivo sujeto a seguimiento trimestral.'
          : 'Déficit proyectado: revisar costos o inversión inicial.',
      updatedAtISO: new Date().toISOString(),
    };
    await onSaveScenario(sc);
    setScNotes('');
  };

  return (
    <div className="space-y-5">
      {/* Horizon Selector & Plan Sub-Navigation */}
      <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'objetivos', label: `Objetivos (${objectives.length})`, icon: Target },
              { id: 'proyectos', label: `Proyectos y Tareas (${projects.length}/${tasks.length})`, icon: FolderKanban },
              { id: 'kpis', label: `KPIs (${kpis.length})`, icon: Gauge },
              { id: 'impacto', label: `Impacto (${impacts.length})`, icon: TrendingUp },
              { id: 'escenarios', label: `Escenarios (${scenarios.length})`, icon: Layers },
              { id: 'alertas', label: `Alertas (${alerts.length})`, icon: AlertTriangle },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-rose-600 text-white'
                    : isDark
                    ? 'bg-[#090D16] text-slate-300 hover:bg-white/5'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-mono text-slate-500">Horizonte:</span>
          {(['Anual', 'Trienal', 'Quinquenal'] as PlanningHorizon[]).map((h) => (
            <button
              key={h}
              type="button"
              disabled={!canEdit || isLocked}
              onClick={() => void onChangeHorizon(h)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                workspace.horizon === h
                  ? 'bg-emerald-600 text-white'
                  : isDark
                  ? 'bg-[#090D16] text-slate-400 border border-white/10'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OBJETIVOS Y PRESUPUESTO */}
      {subTab === 'objetivos' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateObjective}
            className={`xl:col-span-5 rounded-2xl border p-4 space-y-3 ${cardSurface}`}
          >
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <Target className="w-4 h-4 text-rose-500" />
              <span>Nuevo Objetivo Estratégico ({workspace.horizon})</span>
            </h4>

            <input
              type="text"
              required
              value={objTitle}
              onChange={(e) => setObjTitle(e.target.value)}
              disabled={!canEdit || isLocked}
              placeholder="Título del objetivo estratégico..."
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={objPersp}
                onChange={(e) => setObjPersp(e.target.value as StrategicObjective['perspective'])}
                disabled={!canEdit || isLocked}
                className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
              >
                <option value="Deportiva / Misional">Deportiva / Misional</option>
                <option value="Financiera">Financiera</option>
                <option value="Socios y Comunidad">Socios y Comunidad</option>
                <option value="Procesos e Infraestructura">Procesos e Infraestructura</option>
                <option value="Aprendizaje y Talento">Aprendizaje y Talento</option>
              </select>
              <input
                type="text"
                value={objResp}
                onChange={(e) => setObjResp(e.target.value)}
                disabled={!canEdit || isLocked}
                placeholder="Responsable"
                className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            <textarea
              rows={2}
              value={objSmartDesc}
              onChange={(e) => setObjSmartDesc(e.target.value)}
              disabled={!canEdit || isLocked}
              placeholder="Definición SMART, entregables y criterio de cumplimiento..."
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            />

            <div className="grid grid-cols-4 gap-1.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Base</label>
                <input
                  type="number"
                  value={objBase}
                  onChange={(e) => setObjBase(Number(e.target.value))}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Actual</label>
                <input
                  type="number"
                  value={objCurrent}
                  onChange={(e) => setObjCurrent(Number(e.target.value))}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Meta</label>
                <input
                  type="number"
                  value={objTarget}
                  onChange={(e) => setObjTarget(Number(e.target.value))}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Unidad</label>
                <input
                  type="text"
                  value={objUnit}
                  onChange={(e) => setObjUnit(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">
                  Presupuesto Asignado ({workspace.currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={objBudgetAlloc}
                  onChange={(e) => setObjBudgetAlloc(Number(e.target.value))}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">
                  Ejecutado Inicial ({workspace.currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={objBudgetExec}
                  onChange={(e) => setObjBudgetExec(Number(e.target.value))}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Inicio Ejecución</label>
                <input
                  type="date"
                  value={objStartDate}
                  onChange={(e) => setObjStartDate(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Fin Ejecución</label>
                <input
                  type="date"
                  value={objEndDate}
                  onChange={(e) => setObjEndDate(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!canEdit || isLocked || !objTitle.trim()}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Objetivo Estratégico</span>
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            {objectives.length > 0 && (
              <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                <h4 className="font-display text-sm font-bold mb-2">
                  Presupuesto Asignado vs. Ejecutado ({workspace.currency})
                </h4>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={budgetChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="asignado" name="Asignado" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="ejecutado" name="Ejecutado" fill="#C83246" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
              <h4 className="font-display text-sm font-bold">
                Cartera de Objetivos ({objectives.length})
              </h4>
              {objectives.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aún no hay objetivos definidos. Crea uno desde el formulario o convierte factores CAME / SMART.
                </p>
              ) : (
                objectives.map((o) => {
                  const pct = calculateObjectiveProgressPct(o);
                  return (
                    <div key={o.id} className={`rounded-xl border p-3 space-y-2 ${subSurface}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold">{o.title}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {o.perspective} · Resp: {o.responsibleName} · {o.startDateISO} → {o.endDateISO}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
                            {pct}%
                          </span>
                          {canApprove && o.approvalStatus !== 'Aprobado' && !isLocked && (
                            <button
                              type="button"
                              onClick={() =>
                                void onSaveObjective(
                                  { ...o, approvalStatus: 'Aprobado', updatedAtISO: new Date().toISOString() },
                                  true
                                )
                              }
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              Aprobar
                            </button>
                          )}
                          {canDelete && !isLocked && (
                            <button
                              type="button"
                              onClick={() => void onDeleteObjective(o)}
                              className="p-1 text-rose-400 hover:bg-rose-500/10 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-700/40 overflow-hidden">
                        <div
                          className="h-full bg-rose-500 transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                        <span>
                          Meta: {o.baseline} → {o.currentValue} / {o.target} {o.unit}
                        </span>
                        <span>
                          Presup: {workspace.currency} {o.budgetExecuted.toLocaleString('es-AR')} /{' '}
                          {o.budgetAllocated.toLocaleString('es-AR')} ({o.approvalStatus})
                        </span>
                      </div>

                      {canEdit && !isLocked && (
                        <div className="space-y-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (editingProgressId === o.id) {
                                  setEditingProgressId(null);
                                } else {
                                  setEditingProgressId(o.id);
                                  setEditingProgressVal(String(o.currentValue));
                                  setEditingExpenseId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg border border-sky-500/40 text-sky-400 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Actualizar Avance
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingExpenseId === o.id) {
                                  setEditingExpenseId(null);
                                } else {
                                  setEditingExpenseId(o.id);
                                  setEditingExpenseVal(String(o.budgetExecuted));
                                  setEditingProgressId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg border border-amber-500/40 text-amber-400 text-[11px] font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap"
                            >
                              <DollarSign className="w-3 h-3" />
                              <span>Registrar Gasto</span>
                            </button>
                          </div>

                          {editingProgressId === o.id && (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="number"
                                value={editingProgressVal}
                                onChange={(e) => setEditingProgressVal(e.target.value)}
                                placeholder={`Valor actual (${o.unit})`}
                                className={`w-36 px-2.5 py-1 rounded-lg border text-xs tabular-nums ${inputCls}`}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const num = Number(editingProgressVal);
                                  if (editingProgressVal.trim() !== '' && Number.isFinite(num)) {
                                    void onSaveObjective(
                                      {
                                        ...o,
                                        currentValue: num,
                                        status: num >= o.target ? 'Cumplido' : 'En Curso',
                                        updatedAtISO: new Date().toISOString(),
                                      },
                                      false
                                    );
                                    setEditingProgressId(null);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Guardar Avance
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingProgressId(null)}
                                className="px-2 py-1 rounded-lg border border-slate-500/30 text-[11px] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          )}

                          {editingExpenseId === o.id && (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                value={editingExpenseVal}
                                onChange={(e) => setEditingExpenseVal(e.target.value)}
                                placeholder={`Ejecutado (${workspace.currency})`}
                                className={`w-40 px-2.5 py-1 rounded-lg border text-xs tabular-nums ${inputCls}`}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const num = Number(editingExpenseVal);
                                  if (editingExpenseVal.trim() !== '' && Number.isFinite(num)) {
                                    void onSaveObjective(
                                      {
                                        ...o,
                                        budgetExecuted: Math.max(0, num),
                                        updatedAtISO: new Date().toISOString(),
                                      },
                                      true
                                    );
                                    setEditingExpenseId(null);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Autorizar Gasto
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingExpenseId(null)}
                                className="px-2 py-1 rounded-lg border border-slate-500/30 text-[11px] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. PROYECTOS Y TAREAS */}
      {subTab === 'proyectos' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-sky-500" />
              <span>Proyectos Estratégicos</span>
            </h4>
            <form onSubmit={handleCreateProject} className="space-y-2.5">
              <select
                value={projObjId}
                onChange={(e) => setProjObjId(e.target.value)}
                disabled={!canEdit || isLocked}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              >
                <option value="">Vincular a objetivo (opcional)...</option>
                {objectives.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                disabled={!canEdit || isLocked}
                placeholder="Nombre del proyecto..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={projResp}
                  onChange={(e) => setProjResp(e.target.value)}
                  disabled={!canEdit || isLocked}
                  placeholder="Responsable"
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <input
                  type="number"
                  min={0}
                  value={projBudget}
                  onChange={(e) => setProjBudget(Number(e.target.value))}
                  disabled={!canEdit || isLocked}
                  placeholder={`Presupuesto (${workspace.currency})`}
                  className={`px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={projStart}
                  onChange={(e) => setProjStart(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <input
                  type="date"
                  value={projEnd}
                  onChange={(e) => setProjEnd(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
              <button
                type="submit"
                disabled={!canEdit || isLocked || !projTitle.trim()}
                className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
              >
                Crear Proyecto
              </button>
            </form>

            <div className="space-y-2">
              {projects.map((p) => (
                <div key={p.id} className={`rounded-xl border p-3 space-y-1.5 ${subSurface}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold">{p.title}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {p.responsibleName} · {p.startDateISO} → {p.endDateISO} · {workspace.currency}{' '}
                        {p.budgetAllocated.toLocaleString('es-AR')}
                      </p>
                    </div>
                    {canDelete && !isLocked && (
                      <button
                        type="button"
                        onClick={() => void onDeleteProject(p)}
                        className="p-1 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono">{p.status} · {p.progressPct}%</span>
                    {canEdit && !isLocked && (
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={p.progressPct}
                        onChange={(e) =>
                          void onSaveProject(
                            {
                              ...p,
                              progressPct: Number(e.target.value),
                              status: Number(e.target.value) === 100 ? 'Completado' : 'En Ejecución',
                              updatedAtISO: new Date().toISOString(),
                            },
                            false
                          )
                        }
                        className="w-32 accent-rose-600 cursor-pointer"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-emerald-500" />
              <span>Tareas y Responsables</span>
            </h4>
            <form onSubmit={handleCreateTask} className="space-y-2.5">
              <select
                value={taskProjId}
                onChange={(e) => setTaskProjId(e.target.value)}
                disabled={!canEdit || isLocked}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              >
                <option value="">Proyecto asociado (opcional)...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                disabled={!canEdit || isLocked}
                placeholder="Descripción de tarea ejecutable..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={taskResp}
                  onChange={(e) => setTaskResp(e.target.value)}
                  disabled={!canEdit || isLocked}
                  placeholder="Responsable"
                  className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <input
                  type="date"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as 'Alta' | 'Media' | 'Baja')}
                  disabled={!canEdit || isLocked}
                  className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="Alta">Alta</option>
                  <option value="Media">Media</option>
                  <option value="Baja">Baja</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={!canEdit || isLocked || !taskTitle.trim()}
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
              >
                Asignar Tarea
              </button>
            </form>

            <div className="space-y-2">
              {tasks.map((t) => (
                <div key={t.id} className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${subSurface}`}>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{t.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {t.responsibleName} · Vence {t.dueDateISO} · {t.priority}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={t.status}
                      disabled={!canEdit || isLocked}
                      onChange={(e) =>
                        void onSaveTask({
                          ...t,
                          status: e.target.value as StrategicTask['status'],
                          progressPct: e.target.value === 'Completada' ? 100 : t.progressPct,
                          updatedAtISO: new Date().toISOString(),
                        })
                      }
                      className={`px-2 py-1 rounded-lg border text-[11px] ${inputCls}`}
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="En Progreso">En Progreso</option>
                      <option value="Bloqueada">Bloqueada</option>
                      <option value="Completada">Completada</option>
                    </select>
                    {canDelete && !isLocked && (
                      <button
                        type="button"
                        onClick={() => void onDeleteTask(t)}
                        className="p-1 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. KPIS Y SEGUIMIENTO */}
      {subTab === 'kpis' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form onSubmit={handleCreateKpi} className={`xl:col-span-4 rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <Gauge className="w-4 h-4 text-violet-500" />
              <span>Nuevo Indicador KPI</span>
            </h4>
            <select
              value={kpiObjId}
              onChange={(e) => setKpiObjId(e.target.value)}
              disabled={!canEdit || isLocked}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            >
              <option value="">Objetivo asociado (opcional)...</option>
              {objectives.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={kpiName}
              onChange={(e) => setKpiName(e.target.value)}
              disabled={!canEdit || isLocked}
              placeholder="Nombre del KPI (ej. Tasa de Retención)"
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={kpiFormula}
              onChange={(e) => setKpiFormula(e.target.value)}
              disabled={!canEdit || isLocked}
              placeholder="Fórmula de cálculo..."
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            />
            <div className="grid grid-cols-4 gap-1.5">
              <input type="number" value={kpiBase} onChange={(e) => setKpiBase(Number(e.target.value))} disabled={!canEdit || isLocked} placeholder="Base" className={`px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              <input type="number" value={kpiCurrent} onChange={(e) => setKpiCurrent(Number(e.target.value))} disabled={!canEdit || isLocked} placeholder="Actual" className={`px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              <input type="number" value={kpiTarget} onChange={(e) => setKpiTarget(Number(e.target.value))} disabled={!canEdit || isLocked} placeholder="Meta" className={`px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              <input type="text" value={kpiUnit} onChange={(e) => setKpiUnit(e.target.value)} disabled={!canEdit || isLocked} placeholder="Unidad" className={`px-2 py-1.5 rounded-lg border text-xs ${inputCls}`} />
            </div>
            <input
              type="text"
              value={kpiSource}
              onChange={(e) => setKpiSource(e.target.value)}
              disabled={!canEdit || isLocked}
              placeholder="Fuente verificable de medición..."
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            />
            <button
              type="submit"
              disabled={!canEdit || isLocked || !kpiName.trim()}
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
            >
              Crear KPI
            </button>
          </form>

          <div className="xl:col-span-8 space-y-4">
            {kpis.map((k) => {
              const pct = calculateKpiAttainmentPct(k);
              return (
                <div key={k.id} className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h5 className="font-display text-sm font-bold">{k.name}</h5>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Fórmula: {k.formula} · Fuente: {k.dataSource}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-violet-400 tabular-nums">
                        {pct}% ({k.currentValue} / {k.target} {k.unit})
                      </span>
                      {canDelete && !isLocked && (
                        <button
                          type="button"
                          onClick={() => void onDeleteKpi(k)}
                          className="p-1 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {k.history.length > 0 && (
                    <div className="h-32 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={k.history}>
                          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                          <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                          <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                          <Tooltip />
                          <Area type="monotone" dataKey="value" stroke="#735EC2" fill="#735EC2" fillOpacity={0.25} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {canEdit && !isLocked && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={kpiLogValues[k.id] ?? ''}
                        onChange={(e) => setKpiLogValues((p) => ({ ...p, [k.id]: e.target.value }))}
                        placeholder={`Nueva lectura (${k.unit})`}
                        className={`w-44 px-3 py-1.5 rounded-xl border text-xs tabular-nums ${inputCls}`}
                      />
                      <button
                        type="button"
                        onClick={() => void handleLogKpiMeasurement(k)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Registrar Medición
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. EVALUACIÓN DE IMPACTO */}
      {subTab === 'impacto' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleCreateImpact} className={`lg:col-span-5 rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
            <h4 className="font-display text-sm font-bold">Evaluación de Impacto Post-Ejecución</h4>
            <select
              value={impTargetId}
              onChange={(e) => setImpTargetId(e.target.value)}
              disabled={!canEdit || isLocked}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            >
              <option value="">Seleccionar Objetivo o Proyecto...</option>
              {objectives.map((o) => (
                <option key={o.id} value={o.id}>[Obj] {o.title}</option>
              ))}
              {projects.map((p) => (
                <option key={p.id} value={p.id}>[Proy] {p.title}</option>
              ))}
            </select>
            <input type="text" value={impExpected} onChange={(e) => setImpExpected(e.target.value)} disabled={!canEdit || isLocked} placeholder="Impacto esperado al planificar..." className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
            <textarea rows={2} required value={impObserved} onChange={(e) => setImpObserved(e.target.value)} disabled={!canEdit || isLocked} placeholder="Resultado real observado y medido..." className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Score Impacto (1–10)</label>
                <input type="number" min={1} max={10} value={impScore} onChange={(e) => setImpScore(Number(e.target.value))} disabled={!canEdit || isLocked} className={`w-full px-2.5 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Decisión Directiva</label>
                <select value={impDecision} onChange={(e) => setImpDecision(e.target.value as StrategicImpactEval['decision'])} disabled={!canEdit || isLocked} className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}>
                  <option value="Escalar">Escalar</option>
                  <option value="Mantener">Mantener</option>
                  <option value="Ajustar">Ajustar</option>
                  <option value="Cerrar">Cerrar</option>
                </select>
              </div>
            </div>
            <input type="text" value={impRoiNote} onChange={(e) => setImpRoiNote(e.target.value)} disabled={!canEdit || isLocked} placeholder="Eficiencia / ROI observado (sin suposiciones)" className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
            <input type="text" value={impSource} onChange={(e) => setImpSource(e.target.value)} disabled={!canEdit || isLocked} placeholder="Fuente de verificación..." className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
            <input type="text" value={impLessons} onChange={(e) => setImpLessons(e.target.value)} disabled={!canEdit || isLocked} placeholder="Lecciones aprendidas..." className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
            <button type="submit" disabled={!canEdit || isLocked || !impObserved.trim()} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">
              Guardar Evaluación de Impacto
            </button>
          </form>

          <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <h4 className="font-display text-sm font-bold">Historial de Impacto ({impacts.length})</h4>
            {impacts.length === 0 ? (
              <p className="text-xs text-slate-500">Sin evaluaciones de impacto registradas todavía.</p>
            ) : (
              impacts.map((im) => (
                <div key={im.id} className={`rounded-xl border p-3 space-y-1 ${subSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{im.targetTitle}</span>
                    <span className="font-mono text-xs font-extrabold text-emerald-500 tabular-nums">
                      {im.impactScore}/10 · {im.decision}
                    </span>
                  </div>
                  <p className="text-xs">{im.observedOutcome}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Evaluó: {im.evaluatorName} ({im.evaluatedAtISO}) · Fuente: {im.evidenceSource}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. COMPARADOR DE ESCENARIOS */}
      {subTab === 'escenarios' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form onSubmit={handleCreateScenario} className={`xl:col-span-4 rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
            <h4 className="font-display text-sm font-bold">Simulador de Escenarios ({workspace.horizon})</h4>
            <input type="text" required value={scName} onChange={(e) => setScName(e.target.value)} disabled={!canEdit || isLocked} placeholder="Nombre (Base / Optimista / Estrés)" className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500">Ingreso Base Anual</label>
                <input type="number" value={scBaseRev} onChange={(e) => setScBaseRev(Number(e.target.value))} disabled={!canEdit || isLocked} className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Costo Base Anual</label>
                <input type="number" value={scBaseCost} onChange={(e) => setScBaseCost(Number(e.target.value))} disabled={!canEdit || isLocked} className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Crecimiento Anual %</label>
                <input type="number" value={scGrowth} onChange={(e) => setScGrowth(Number(e.target.value))} disabled={!canEdit || isLocked} className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Variación Costos %</label>
                <input type="number" value={scCostDelta} onChange={(e) => setScCostDelta(Number(e.target.value))} disabled={!canEdit || isLocked} className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Delta Retención %</label>
                <input type="number" value={scRetentionDelta} onChange={(e) => setScRetentionDelta(Number(e.target.value))} disabled={!canEdit || isLocked} className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">CAPEX / Inversión</label>
                <input type="number" value={scCapex} onChange={(e) => setScCapex(Number(e.target.value))} disabled={!canEdit || isLocked} className={`w-full px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`} />
              </div>
            </div>
            <div className={`rounded-xl border p-2.5 text-[11px] font-mono tabular-nums space-y-1 ${subSurface}`}>
              <div>Neto Proy.: {workspace.currency} {scenarioPreview.projectedNet.toLocaleString('es-AR')}</div>
              <div>Riesgo: {scenarioPreview.riskScore}/100 · Factibilidad: {scenarioPreview.feasibilityScore}/100</div>
            </div>
            <input type="text" value={scNotes} onChange={(e) => setScNotes(e.target.value)} disabled={!canEdit || isLocked} placeholder="Supuestos explícitos del escenario..." className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
            <button type="submit" disabled={!canEdit || isLocked || !scName.trim()} className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">
              Guardar Escenario
            </button>
          </form>

          <div className="xl:col-span-8 space-y-4">
            {scenarios.length > 0 && (
              <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                <h4 className="font-display text-sm font-bold mb-2">Comparativa Financiera de Escenarios</h4>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scenarios}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="projectedRevenue" name="Ingresos Proy." fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="projectedCost" name="Costos Proy." fill="#C96846" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="projectedNet" name="Resultado Neto" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
              <h4 className="font-display text-sm font-bold">Escenarios Guardados ({scenarios.length})</h4>
              {scenarios.map((s) => (
                <div key={s.id} className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${subSurface}`}>
                  <div>
                    <p className="text-xs font-bold">{s.name} ({s.horizon})</p>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      Ing: {workspace.currency} {s.projectedRevenue.toLocaleString('es-AR')} · Cost: {s.projectedCost.toLocaleString('es-AR')} · Neto: {s.projectedNet.toLocaleString('es-AR')}
                    </p>
                    <p className="text-[11px] text-slate-400">{s.assumptionsNote}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-sky-400 tabular-nums">
                      Factib {s.feasibilityScore}% / Riesgo {s.riskScore}%
                    </span>
                    {canDelete && !isLocked && (
                      <button type="button" onClick={() => void onDeleteScenario(s)} className="p-1 text-rose-400 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. ALERTAS Y NOTIFICACIONES ESTRATÉGICAS */}
      {subTab === 'alertas' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-sm font-bold">
                Monitor Automático de Desvíos, Plazos y Riesgos
              </h4>
              <p className="text-xs text-slate-500">
                Detecta sobreejecución presupuestaria, objetivos/tareas vencidas, KPIs bajo umbral y riesgos críticos sin mitigación.
              </p>
            </div>
          </div>

          {alerts.length === 0 ? (
            <div className={`rounded-xl border p-4 text-xs flex items-center gap-2 ${subSurface}`}>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Sin desvíos ni alertas estratégicas activas sobre los datos cargados.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {alerts.map((al) => (
                <div key={al.id} className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 ${subSurface}`}>
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className={al.level === 'critical' ? 'text-rose-500' : al.level === 'warning' ? 'text-amber-500' : 'text-sky-400'}>
                        [{al.category}]
                      </span>
                      <span>{al.title}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{al.detail}</p>
                    <p className="text-[10px] font-mono text-slate-400">Origen: {al.sourceRef}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEmitSportProAlert(al)}
                    className="px-3 py-1.5 rounded-xl bg-rose-600/15 border border-rose-500/40 text-rose-400 hover:bg-rose-600 hover:text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <BellPlus className="w-3.5 h-3.5" />
                    <span>Notificar en SportPro</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
