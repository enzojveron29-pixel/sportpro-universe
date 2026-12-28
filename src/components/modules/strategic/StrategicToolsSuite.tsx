import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  BookOpen,
  CheckCircle2,
  Database,
  Edit3,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  STRATEGIC_TOOLS_CATALOG,
  calculatePorterSummary,
  calculateRiskMetrics,
  classifyBcgQuadrant,
  classifyStakeholderQuadrant,
  classifyVrioItem,
  getToolMeta,
  validateSmartCompleteness,
} from '../../../lib/strategicIntelligencePure';
import type {
  EvidenceConfidence,
  StrategicObjective,
  StrategicSportProSnapshot,
  StrategicToolId,
  StrategicToolItem,
  StrategicWorkspace,
} from '../../../types/strategicIntelligence';

interface StrategicToolsSuiteProps {
  workspace: StrategicWorkspace;
  snapshot: StrategicSportProSnapshot;
  toolItems: StrategicToolItem[];
  objectives: StrategicObjective[];
  canEdit: boolean;
  canDelete: boolean;
  isLocked: boolean;
  isDark: boolean;
  actorName: string;
  onSaveItem: (item: StrategicToolItem) => Promise<void>;
  onDeleteItem: (item: StrategicToolItem) => Promise<void>;
  onSaveConclusion: (toolId: StrategicToolId, conclusion: string, mainEvidenceNote: string) => Promise<void>;
  onConvertToObjective: (item: StrategicToolItem) => Promise<void>;
}

const CONFIDENCE_OPTIONS: EvidenceConfidence[] = ['Comprobado', 'Estimación', 'Sugerencia'];

export const StrategicToolsSuite: React.FC<StrategicToolsSuiteProps> = ({
  workspace,
  snapshot,
  toolItems,
  objectives,
  canEdit,
  canDelete,
  isLocked,
  isDark,
  actorName,
  onSaveItem,
  onDeleteItem,
  onSaveConclusion,
  onConvertToObjective,
}) => {
  const [activeToolId, setActiveToolId] = useState<StrategicToolId>('foda');
  const [showGuide, setShowGuide] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const meta = useMemo(() => getToolMeta(activeToolId), [activeToolId]);
  const activeItems = useMemo(
    () => toolItems.filter((i) => i.toolId === activeToolId),
    [toolItems, activeToolId]
  );

  // Form states
  const [dimension, setDimension] = useState<string>(meta.dimensions[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceSource, setEvidenceSource] = useState('');
  const [confidence, setConfidence] = useState<EvidenceConfidence>('Comprobado');
  const [priority, setPriority] = useState<'Alta' | 'Media' | 'Baja'>('Alta');
  const [impactScore, setImpactScore] = useState<number>(4);
  const [urgencyOrProbScore, setUrgencyOrProbScore] = useState<number>(3);
  const [powerOrShareScore, setPowerOrShareScore] = useState<number>(1.2);
  const [growthRatePct, setGrowthRatePct] = useState<number>(12);
  const [revenueOrWeight, setRevenueOrWeight] = useState<number>(100);
  const [trend, setTrend] = useState<'Positiva' | 'Neutra' | 'Negativa'>('Neutra');
  const [horizonTerm, setHorizonTerm] = useState<'Corto' | 'Mediano' | 'Largo'>('Corto');
  const [linkedFodaRef, setLinkedFodaRef] = useState('');
  const [vrioValuable, setVrioValuable] = useState(true);
  const [vrioRare, setVrioRare] = useState(false);
  const [vrioInimitable, setVrioInimitable] = useState(false);
  const [vrioOrganized, setVrioOrganized] = useState(true);
  const [smartSpecific, setSmartSpecific] = useState('');
  const [smartMeasurable, setSmartMeasurable] = useState('');
  const [smartAchievable, setSmartAchievable] = useState('');
  const [smartRelevant, setSmartRelevant] = useState('');
  const [smartTimeBound, setSmartTimeBound] = useState('');
  const [smartBaseline, setSmartBaseline] = useState<number>(0);
  const [smartTarget, setSmartTarget] = useState<number>(100);
  const [smartUnit, setSmartUnit] = useState('%');
  const [mitigationPlan, setMitigationPlan] = useState('');
  const [stakeholderStance, setStakeholderStance] = useState<'Aliado' | 'Neutral' | 'Crítico'>('Neutral');
  const [kpiName, setKpiName] = useState('');
  const [targetValue, setTargetValue] = useState('');

  // Tool Conclusion state
  const existingSummary = workspace.toolSummaries[activeToolId];
  const [conclusionDraft, setConclusionDraft] = useState(existingSummary?.conclusion || '');
  const [evidenceNoteDraft, setEvidenceNoteDraft] = useState(existingSummary?.mainEvidenceNote || '');

  const handleSelectTool = (nextId: StrategicToolId) => {
    setActiveToolId(nextId);
    const nextMeta = getToolMeta(nextId);
    setDimension(nextMeta.dimensions[0]);
    setEditingId(null);
    setTitle('');
    setDescription('');
    setEvidenceSource('');
    setPowerOrShareScore(nextId === 'bcg' ? 1.2 : 4);
    setConclusionDraft(workspace.toolSummaries[nextId]?.conclusion || '');
    setEvidenceNoteDraft(workspace.toolSummaries[nextId]?.mainEvidenceNote || '');
  };

  const handleStartEdit = (item: StrategicToolItem) => {
    setEditingId(item.id);
    setDimension(item.dimension);
    setTitle(item.title);
    setDescription(item.description);
    setEvidenceSource(item.evidenceSource);
    setConfidence(item.confidence);
    setPriority(item.priority);
    setImpactScore(item.impactScore ?? 4);
    setUrgencyOrProbScore(item.urgencyOrProbScore ?? 3);
    setPowerOrShareScore(item.powerOrShareScore ?? (activeToolId === 'bcg' ? 1.0 : 3));
    setGrowthRatePct(item.growthRatePct ?? 10);
    setRevenueOrWeight(item.revenueOrWeight ?? 100);
    setTrend(item.trend ?? 'Neutra');
    setHorizonTerm(item.horizonTerm ?? 'Corto');
    setLinkedFodaRef(item.linkedFodaRef ?? '');
    setVrioValuable(Boolean(item.vrioValuable));
    setVrioRare(Boolean(item.vrioRare));
    setVrioInimitable(Boolean(item.vrioInimitable));
    setVrioOrganized(Boolean(item.vrioOrganized));
    setSmartSpecific(item.smartSpecific ?? '');
    setSmartMeasurable(item.smartMeasurable ?? '');
    setSmartAchievable(item.smartAchievable ?? '');
    setSmartRelevant(item.smartRelevant ?? '');
    setSmartTimeBound(item.smartTimeBound ?? '');
    setSmartBaseline(item.smartBaseline ?? 0);
    setSmartTarget(item.smartTarget ?? 100);
    setSmartUnit(item.smartUnit ?? '%');
    setMitigationPlan(item.mitigationPlan ?? '');
    setStakeholderStance(item.stakeholderStance ?? 'Neutral');
    setKpiName(item.kpiName ?? '');
    setTargetValue(item.targetValue ?? '');
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setEvidenceSource('');
    setMitigationPlan('');
    setSmartSpecific('');
    setSmartMeasurable('');
    setSmartAchievable('');
    setSmartRelevant('');
    setSmartTimeBound('');
    setKpiName('');
    setTargetValue('');
  };

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isLocked || !title.trim()) return;
    const now = new Date().toISOString();
    const existing = editingId ? toolItems.find((i) => i.id === editingId) : undefined;
    const item: StrategicToolItem = {
      id: existing?.id || `sti_${activeToolId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: workspace.institutionId,
      workspaceId: workspace.id,
      toolId: activeToolId,
      dimension: dimension || meta.dimensions[0],
      title: title.trim(),
      description: description.trim(),
      evidenceSource: evidenceSource.trim() || 'Registro interno del usuario',
      confidence,
      status: existing?.status || 'Activo',
      priority,
      responsibleName: actorName,
      impactScore,
      urgencyOrProbScore,
      powerOrShareScore,
      growthRatePct,
      revenueOrWeight,
      trend,
      horizonTerm,
      linkedFodaRef: linkedFodaRef.trim() || undefined,
      vrioValuable,
      vrioRare,
      vrioInimitable,
      vrioOrganized,
      smartSpecific: smartSpecific.trim() || undefined,
      smartMeasurable: smartMeasurable.trim() || undefined,
      smartAchievable: smartAchievable.trim() || undefined,
      smartRelevant: smartRelevant.trim() || undefined,
      smartTimeBound: smartTimeBound.trim() || undefined,
      smartBaseline,
      smartTarget,
      smartUnit: smartUnit.trim() || '%',
      mitigationPlan: mitigationPlan.trim() || undefined,
      stakeholderStance,
      kpiName: kpiName.trim() || undefined,
      targetValue: targetValue.trim() || undefined,
      convertedToPlanId: existing?.convertedToPlanId,
      createdBy: existing?.createdBy || actorName,
      createdAtISO: existing?.createdAtISO || now,
      updatedAtISO: now,
    };
    await onSaveItem(item);
    resetForm();
  };

  const smartPreview = useMemo(
    () =>
      validateSmartCompleteness({
        title,
        smartSpecific,
        smartMeasurable,
        smartAchievable,
        smartRelevant,
        smartTimeBound,
        smartBaseline,
        smartTarget,
      }),
    [title, smartSpecific, smartMeasurable, smartAchievable, smartRelevant, smartTimeBound, smartBaseline, smartTarget]
  );

  const fodaOptions = useMemo(
    () => toolItems.filter((i) => i.toolId === 'foda'),
    [toolItems]
  );

  const porterSummary = useMemo(() => calculatePorterSummary(toolItems), [toolItems]);

  const bcgScatterData = useMemo(
    () =>
      activeItems.map((it) => ({
        name: it.title,
        x: it.powerOrShareScore ?? 1.0,
        y: it.growthRatePct ?? 10,
        z: it.revenueOrWeight ?? 100,
        quadrant: classifyBcgQuadrant(it.powerOrShareScore, it.growthRatePct),
      })),
    [activeItems]
  );

  const barSummaryData = useMemo(() => {
    return meta.dimensions.map((dim) => {
      const dimItems = activeItems.filter((i) => i.dimension === dim);
      const avgImpact =
        dimItems.length > 0
          ? Math.round(
              (dimItems.reduce((a, b) => a + (b.impactScore ?? 3), 0) / dimItems.length) * 10
            ) / 10
          : 0;
      return {
        dimension: dim.length > 18 ? `${dim.slice(0, 16)}…` : dim,
        cantidad: dimItems.length,
        impactoMedio: avgImpact,
      };
    });
  }, [meta.dimensions, activeItems]);

  const cardSurface = isDark
    ? 'bg-[#0F141F]/95 border-white/10 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subSurface = isDark
    ? 'bg-[#090D16] border-white/10 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputCls = isDark
    ? 'bg-[#090D16] border-white/15 text-slate-100 placeholder-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400';

  return (
    <div className="space-y-5">
      {/* 12-Framework Interactive Selector Grid */}
      <div className={`rounded-2xl border p-3.5 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-display text-sm font-bold">
              Suite de 12 Herramientas Estratégicas
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Selecciona un marco para documentar factores con evidencia real, gráficos y conclusiones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className="px-3 py-1.5 rounded-xl border border-rose-500/35 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{showGuide ? 'Ocultar Guía Metodológica' : 'Ver Guía Metodológica'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {STRATEGIC_TOOLS_CATALOG.map((tool) => {
            const count = toolItems.filter((i) => i.toolId === tool.id).length;
            const active = tool.id === activeToolId;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool.id)}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-600/15 border-rose-500 text-slate-900 dark:text-white shadow-sm'
                    : isDark
                    ? 'bg-[#090D16] border-white/10 text-slate-300 hover:border-white/25'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-xs font-extrabold truncate">{tool.shortName}</span>
                  <span className="font-mono text-[11px] font-bold tabular-nums text-rose-500">
                    {count}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {tool.categoryLabel}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Methodological Explanation Banner */}
      {showGuide && (
        <div className={`rounded-2xl border p-4 ${cardSurface}`}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-1">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-500">
                {meta.categoryLabel}
              </p>
              <h4 className="font-display text-base font-extrabold">{meta.title}</h4>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {meta.explanation}
              </p>
            </div>
            <div className={`rounded-xl border p-3 ${subSurface}`}>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-500 mb-1">
                Cuándo utilizarla
              </p>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {meta.whenToUse}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Specific Visual Matrix & Interactive Recharts Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left/Top: Tailored Form & Evidence Picker */}
        <div className={`xl:col-span-5 rounded-2xl border p-4 space-y-3.5 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold">
              {editingId ? `Editar Factor · ${meta.shortName}` : `Agregar a ${meta.shortName}`}
            </h4>
            {isLocked && (
              <span className="text-[11px] font-mono text-amber-500">Plan bloqueado</span>
            )}
          </div>

          <form onSubmit={handleSubmitItem} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Dimensión / Bloque</label>
                <select
                  value={dimension}
                  onChange={(e) => setDimension(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  {meta.dimensions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Prioridad</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'Alta' | 'Media' | 'Baja')}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="Alta">Alta</option>
                  <option value="Media">Media</option>
                  <option value="Baja">Baja</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">
                {activeToolId === 'smart'
                  ? 'Título de Meta SMART'
                  : activeToolId === 'stakeholders'
                  ? 'Grupo de Interés / Actor'
                  : activeToolId === 'bcg'
                  ? 'Programa / Disciplina / Línea'
                  : 'Título del Factor / Elemento'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={!canEdit || isLocked}
                placeholder={`Ej. factor clave para ${meta.shortName}...`}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1">Análisis / Descripción</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!canEdit || isLocked}
                placeholder="Detalle verificable, contexto e implicancia estratégica..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            {/* Tool-specific structured fields */}
            {(activeToolId === 'foda' || activeToolId === 'pestel' || activeToolId === 'porter') && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    {activeToolId === 'porter' ? 'Intensidad Fuerza (1–5)' : 'Impacto (1–5)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={impactScore}
                    onChange={(e) => setImpactScore(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                {activeToolId === 'pestel' ? (
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Tendencia / Plazo</label>
                    <div className="flex gap-1.5">
                      <select
                        value={trend}
                        onChange={(e) => setTrend(e.target.value as 'Positiva' | 'Neutra' | 'Negativa')}
                        disabled={!canEdit || isLocked}
                        className={`w-1/2 px-2 py-2 rounded-xl border text-xs ${inputCls}`}
                      >
                        <option value="Positiva">Positiva</option>
                        <option value="Neutra">Neutra</option>
                        <option value="Negativa">Negativa</option>
                      </select>
                      <select
                        value={horizonTerm}
                        onChange={(e) => setHorizonTerm(e.target.value as 'Corto' | 'Mediano' | 'Largo')}
                        disabled={!canEdit || isLocked}
                        className={`w-1/2 px-2 py-2 rounded-xl border text-xs ${inputCls}`}
                      >
                        <option value="Corto">Corto</option>
                        <option value="Mediano">Mediano</option>
                        <option value="Largo">Largo</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Urgencia (1–5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={urgencyOrProbScore}
                      onChange={(e) => setUrgencyOrProbScore(Number(e.target.value))}
                      disabled={!canEdit || isLocked}
                      className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                    />
                  </div>
                )}
              </div>
            )}

            {activeToolId === 'came' && (
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Factor FODA Vinculado (opcional)
                </label>
                <select
                  value={linkedFodaRef}
                  onChange={(e) => setLinkedFodaRef(e.target.value)}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="">Sin vínculo directo</option>
                  {fodaOptions.map((f) => (
                    <option key={f.id} value={`${f.dimension}: ${f.title}`}>
                      [{f.dimension}] {f.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeToolId === 'vrio' && (
              <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
                <p className="text-[11px] font-bold">Criterios VRIO (V · R · I · O)</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={vrioValuable} onChange={(e) => setVrioValuable(e.target.checked)} disabled={!canEdit || isLocked} />
                    <span>Valioso (V)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={vrioRare} onChange={(e) => setVrioRare(e.target.checked)} disabled={!canEdit || isLocked} />
                    <span>Raro (R)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={vrioInimitable} onChange={(e) => setVrioInimitable(e.target.checked)} disabled={!canEdit || isLocked} />
                    <span>Inimitable (I)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={vrioOrganized} onChange={(e) => setVrioOrganized(e.target.checked)} disabled={!canEdit || isLocked} />
                    <span>Organizado (O)</span>
                  </label>
                </div>
                <p className="text-[11px] font-semibold text-emerald-500">
                  Resultado:{' '}
                  {classifyVrioItem({ vrioValuable, vrioRare, vrioInimitable, vrioOrganized }).tier}
                </p>
              </div>
            )}

            {activeToolId === 'bcg' && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Cuota Relativa (0.1–3)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    max={5}
                    value={powerOrShareScore}
                    onChange={(e) => setPowerOrShareScore(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    className={`w-full px-2.5 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Crecimiento %</label>
                  <input
                    type="number"
                    min={-30}
                    max={80}
                    value={growthRatePct}
                    onChange={(e) => setGrowthRatePct(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    className={`w-full px-2.5 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Peso / Ingreso</label>
                  <input
                    type="number"
                    min={1}
                    value={revenueOrWeight}
                    onChange={(e) => setRevenueOrWeight(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    className={`w-full px-2.5 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                  />
                </div>
              </div>
            )}

            {activeToolId === 'bsc' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Indicador KPI Asociado</label>
                  <input
                    type="text"
                    value={kpiName}
                    onChange={(e) => setKpiName(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="Ej. Margen EBITDA / Retención"
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Meta Esperada</label>
                  <input
                    type="text"
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="Ej. >= 85%"
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                  />
                </div>
              </div>
            )}

            {activeToolId === 'smart' && (
              <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold">Validador SMART</span>
                  <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
                    {smartPreview.completenessPct}% completo
                  </span>
                </div>
                <input
                  type="text"
                  value={smartSpecific}
                  onChange={(e) => setSmartSpecific(e.target.value)}
                  disabled={!canEdit || isLocked}
                  placeholder="S · Específico (qué se logrará exactamente)"
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
                <div className="grid grid-cols-4 gap-1.5">
                  <input
                    type="text"
                    value={smartMeasurable}
                    onChange={(e) => setSmartMeasurable(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="M · Métrica"
                    className={`col-span-2 px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={smartBaseline}
                    onChange={(e) => setSmartBaseline(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    placeholder="Base"
                    className={`px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={smartTarget}
                    onChange={(e) => setSmartTarget(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    placeholder="Meta"
                    className={`px-2 py-1.5 rounded-lg border text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={smartAchievable}
                    onChange={(e) => setSmartAchievable(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="A · Cómo es alcanzable"
                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={smartRelevant}
                    onChange={(e) => setSmartRelevant(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="R · Relevancia estratégica"
                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={smartTimeBound}
                    onChange={(e) => setSmartTimeBound(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="T · Fecha / Plazo (ej. 2026-12-31)"
                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={smartUnit}
                    onChange={(e) => setSmartUnit(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="Unidad (%, ARS$, socios)"
                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  />
                </div>
              </div>
            )}

            {activeToolId === 'riesgos' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Probabilidad (1–5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={urgencyOrProbScore}
                      onChange={(e) => setUrgencyOrProbScore(Number(e.target.value))}
                      disabled={!canEdit || isLocked}
                      className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Impacto (1–5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={impactScore}
                      onChange={(e) => setImpactScore(Number(e.target.value))}
                      disabled={!canEdit || isLocked}
                      className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Plan de Mitigación</label>
                  <input
                    type="text"
                    value={mitigationPlan}
                    onChange={(e) => setMitigationPlan(e.target.value)}
                    disabled={!canEdit || isLocked}
                    placeholder="Acción de control, responsable y contingencia..."
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                  />
                </div>
              </div>
            )}

            {activeToolId === 'stakeholders' && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Poder (1–5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={powerOrShareScore}
                    onChange={(e) => setPowerOrShareScore(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    className={`w-full px-2.5 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Interés (1–5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={urgencyOrProbScore}
                    onChange={(e) => setUrgencyOrProbScore(Number(e.target.value))}
                    disabled={!canEdit || isLocked}
                    className={`w-full px-2.5 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Postura</label>
                  <select
                    value={stakeholderStance}
                    onChange={(e) => setStakeholderStance(e.target.value as 'Aliado' | 'Neutral' | 'Crítico')}
                    disabled={!canEdit || isLocked}
                    className={`w-full px-2 py-2 rounded-xl border text-xs ${inputCls}`}
                  >
                    <option value="Aliado">Aliado</option>
                    <option value="Neutral">Neutral</option>
                    <option value="Crítico">Crítico</option>
                  </select>
                </div>
              </div>
            )}

            {/* Evidence & Confidence */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold mb-1">Evidencia y Fuente</label>
                <input
                  type="text"
                  value={evidenceSource}
                  onChange={(e) => setEvidenceSource(e.target.value)}
                  disabled={!canEdit || isLocked}
                  placeholder="Ej. Tesorería Diciembre, Acta Directiva #14..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Nivel de Dato</label>
                <select
                  value={confidence}
                  onChange={(e) => setConfidence(e.target.value as EvidenceConfidence)}
                  disabled={!canEdit || isLocked}
                  className={`w-full px-2.5 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  {CONFIDENCE_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {snapshot.sampleEvidenceItems.length > 0 && canEdit && !isLocked && (
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Vincular evidencia real existente de SportPro:
                </label>
                <select
                  value=""
                  onChange={(e) => {
                    const picked = snapshot.sampleEvidenceItems.find((s) => s.id === e.target.value);
                    if (picked) {
                      setEvidenceSource(
                        `SportPro [${picked.moduleId}]: ${picked.title}${picked.metricValue ? ` (${picked.metricValue})` : ''}`
                      );
                      setConfidence('Comprobado');
                    }
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputCls}`}
                >
                  <option value="">Seleccionar registro verificado de SportPro...</option>
                  {snapshot.sampleEvidenceItems.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.moduleId}] {s.title} {s.metricValue ? `(${s.metricValue})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={!canEdit || isLocked || !title.trim()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{editingId ? 'Guardar Cambios' : `Agregar a ${meta.shortName}`}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="py-2.5 px-3 rounded-xl border border-slate-500/30 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Visual Matrix + Chart + Records */}
        <div className="xl:col-span-7 space-y-5">
          {/* Interactive Chart Visualization */}
          <div className={`rounded-2xl border p-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h4 className="font-display text-sm font-bold">
                  Visualización Analítica · {meta.shortName}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeToolId === 'porter'
                    ? `Intensidad promedio: ${porterSummary.overallIntensity}/5 · Atractivo del sector: ${porterSummary.attractivenessLabel}`
                    : `${activeItems.length} elemento(s) documentado(s) en el espacio actual`}
                </p>
              </div>
            </div>

            {activeToolId === 'porter' && (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={porterSummary.byForce}>
                    <PolarGrid stroke={isDark ? '#334155' : '#cbd5e1'} />
                    <PolarAngleAxis
                      dataKey="force"
                      tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 10 }}
                    />
                    <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="Intensidad (1-5)"
                      dataKey="avgScore"
                      stroke="#C83246"
                      fill="#C83246"
                      fillOpacity={0.38}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}

            {activeToolId === 'bcg' && (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 12, right: 16, bottom: 12, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                    <XAxis
                      type="number"
                      dataKey="x"
                      name="Participación Relativa"
                      domain={[0, 3]}
                      tick={{ fontSize: 10, fill: '#94a3b8' }}
                    />
                    <YAxis
                      type="number"
                      dataKey="y"
                      name="Crecimiento %"
                      domain={[-15, 45]}
                      tick={{ fontSize: 10, fill: '#94a3b8' }}
                    />
                    <ZAxis type="number" dataKey="z" range={[60, 360]} name="Peso" />
                    <ReferenceLine x={1.0} stroke="#C83246" strokeDasharray="4 4" />
                    <ReferenceLine y={10} stroke="#3B7DDD" strokeDasharray="4 4" />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter name="Portafolio BCG" data={bcgScatterData} fill="#C68A32" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            )}

            {activeToolId === 'riesgos' && (
              <div className="space-y-2">
                <div className="grid grid-cols-5 gap-1.5 text-center">
                  {[5, 4, 3, 2, 1].map((prob) =>
                    [1, 2, 3, 4, 5].map((imp) => {
                      const score = prob * imp;
                      const cellRisks = activeItems.filter((r) => {
                        const calc = calculateRiskMetrics(r.urgencyOrProbScore, r.impactScore);
                        return calc.probability === prob && calc.impact === imp;
                      });
                      const tone =
                        score >= 15
                          ? 'bg-rose-600/35 border-rose-500/60 text-rose-200'
                          : score >= 9
                          ? 'bg-orange-500/30 border-orange-500/50 text-orange-200'
                          : score >= 4
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                          : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200';
                      return (
                        <div
                          key={`${prob}_${imp}`}
                          className={`p-2 rounded-lg border text-[11px] font-mono tabular-nums ${tone}`}
                          title={`Probabilidad ${prob} × Impacto ${imp} = ${score}`}
                        >
                          <div className="font-bold">
                            P{prob}×I{imp}={score}
                          </div>
                          <div className="text-[10px]">
                            {cellRisks.length > 0 ? `${cellRisks.length} riesgo(s)` : '—'}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeToolId !== 'porter' && activeToolId !== 'bcg' && activeToolId !== 'riesgos' && (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barSummaryData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                    <XAxis dataKey="dimension" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Tooltip />
                    <Bar dataKey="cantidad" name="Factores" fill={meta.accentHex} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="impactoMedio" name="Impacto Medio" fill="#5A9BE2" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Visual Matrix Grid (Canvas 9-block / 2x2 / Dimension Cards) */}
          <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold">
                Matriz Visual y Registros de {meta.shortName}
              </h4>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                {activeItems.length} factores · {objectives.length} objetivos vinculados
              </span>
            </div>

            <div
              className={`grid gap-3 ${
                activeToolId === 'canvas'
                  ? 'grid-cols-1 md:grid-cols-3'
                  : activeToolId === 'pestel'
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {meta.dimensions.map((dim) => {
                const dimItems = activeItems.filter((i) => i.dimension === dim);
                return (
                  <div key={dim} className={`rounded-xl border p-3 space-y-2 ${subSurface}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="font-display text-xs font-extrabold">{dim}</h5>
                      <span className="font-mono text-[11px] font-bold text-rose-500 tabular-nums">
                        {dimItems.length}
                      </span>
                    </div>

                    {dimItems.length === 0 ? (
                      <p className="text-[11px] text-slate-500 italic">
                        Sin factores registrados en este cuadrante.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {dimItems.map((it) => {
                          const vrioRes = activeToolId === 'vrio' ? classifyVrioItem(it) : null;
                          const bcgQuad =
                            activeToolId === 'bcg'
                              ? classifyBcgQuadrant(it.powerOrShareScore, it.growthRatePct)
                              : null;
                          const riskCalc =
                            activeToolId === 'riesgos'
                              ? calculateRiskMetrics(it.urgencyOrProbScore, it.impactScore)
                              : null;
                          const stkQuad =
                            activeToolId === 'stakeholders'
                              ? classifyStakeholderQuadrant(it.powerOrShareScore, it.urgencyOrProbScore)
                              : null;
                          const smartCheck =
                            activeToolId === 'smart' ? validateSmartCompleteness(it) : null;

                          return (
                            <div
                              key={it.id}
                              className={`p-2.5 rounded-lg border space-y-1.5 ${
                                isDark ? 'bg-[#101520] border-white/10' : 'bg-white border-slate-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-bold leading-snug">{it.title}</p>
                                <div className="flex items-center gap-1 shrink-0">
                                  {(activeToolId === 'came' || activeToolId === 'smart' || activeToolId === 'bsc') &&
                                    canEdit &&
                                    !isLocked && (
                                      <button
                                        type="button"
                                        onClick={() => void onConvertToObjective(it)}
                                        title="Convertir en Objetivo Estratégico del Plan"
                                        className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded cursor-pointer"
                                      >
                                        <ArrowRightCircle className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  {canEdit && !isLocked && (
                                    <button
                                      type="button"
                                      onClick={() => handleStartEdit(it)}
                                      title="Editar"
                                      className="p-1 text-sky-400 hover:bg-sky-500/10 rounded cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {canDelete && !isLocked && (
                                    <button
                                      type="button"
                                      onClick={() => void onDeleteItem(it)}
                                      title="Eliminar"
                                      className="p-1 text-rose-400 hover:bg-rose-500/10 rounded cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {it.description && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                  {it.description}
                                </p>
                              )}

                              <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono">
                                <span className="text-rose-400 font-semibold">{it.confidence}</span>
                                <span>·</span>
                                <span>Fuente: {it.evidenceSource}</span>
                                {vrioRes && (
                                  <>
                                    <span>·</span>
                                    <span className="text-emerald-400 font-semibold">{vrioRes.tier}</span>
                                  </>
                                )}
                                {bcgQuad && (
                                  <>
                                    <span>·</span>
                                    <span className="text-amber-400 font-semibold">
                                      {bcgQuad} (C:{it.growthRatePct}% / P:{it.powerOrShareScore}x)
                                    </span>
                                  </>
                                )}
                                {riskCalc && (
                                  <>
                                    <span>·</span>
                                    <span className="text-orange-400 font-semibold">
                                      {riskCalc.severity} ({riskCalc.score}/25)
                                    </span>
                                  </>
                                )}
                                {stkQuad && (
                                  <>
                                    <span>·</span>
                                    <span className="text-violet-400 font-semibold">
                                      {stkQuad.quadrant} ({it.stakeholderStance})
                                    </span>
                                  </>
                                )}
                                {smartCheck && (
                                  <>
                                    <span>·</span>
                                    <span className="text-emerald-400 font-semibold">
                                      SMART {smartCheck.completenessPct}% ({it.smartBaseline ?? 0}→{it.smartTarget ?? 0} {it.smartUnit || '%'})
                                    </span>
                                  </>
                                )}
                              </div>

                              {activeToolId === 'riesgos' && !it.mitigationPlan?.trim() && (
                                <p className="text-[10px] text-rose-400 flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  <span>Sin plan de mitigación asignado</span>
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Editable Conclusion & Evidence Synthesis for this Tool */}
            <div className={`rounded-xl border p-3.5 space-y-2.5 ${subSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-rose-500" />
                  <span>Conclusión y Síntesis de Evidencia · {meta.shortName}</span>
                </span>
                {existingSummary?.updatedAtISO && (
                  <span className="text-[10px] font-mono text-slate-500">
                    Actualizado por {existingSummary.updatedBy}
                  </span>
                )}
              </div>
              <textarea
                rows={2}
                value={conclusionDraft}
                onChange={(e) => setConclusionDraft(e.target.value)}
                disabled={!canEdit || isLocked}
                placeholder={`Redacta la conclusión ejecutiva de ${meta.shortName} para incluirla en los informes PDF, Word y Excel...`}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={evidenceNoteDraft}
                  onChange={(e) => setEvidenceNoteDraft(e.target.value)}
                  disabled={!canEdit || isLocked}
                  placeholder="Documentos, actas o módulos de SportPro que respaldan esta conclusión..."
                  className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                {canEdit && !isLocked && (
                  <button
                    type="button"
                    onClick={() => void onSaveConclusion(activeToolId, conclusionDraft, evidenceNoteDraft)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar Conclusión</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
