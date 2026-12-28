import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  FileText,
  Lightbulb,
  Link2,
  PlusCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  StrategicAIReport,
  StrategicAISuggestion,
  StrategicAITaskType,
  StrategicImpactEval,
  StrategicKPI,
  StrategicObjective,
  StrategicProject,
  StrategicScenario,
  StrategicSportProSnapshot,
  StrategicTask,
  StrategicToolItem,
  StrategicWorkspace,
} from '../../../types/strategicIntelligence';

interface StrategicAIAssistantPanelProps {
  workspace: StrategicWorkspace;
  snapshot: StrategicSportProSnapshot;
  toolItems: StrategicToolItem[];
  objectives: StrategicObjective[];
  projects: StrategicProject[];
  tasks: StrategicTask[];
  kpis: StrategicKPI[];
  impacts: StrategicImpactEval[];
  scenarios: StrategicScenario[];
  aiReports: StrategicAIReport[];
  canEdit: boolean;
  isLocked: boolean;
  isDark: boolean;
  onSaveReport: (report: StrategicAIReport) => Promise<void>;
  onAdoptSuggestion: (suggestion: StrategicAISuggestion) => Promise<void>;
  onApplyExecutiveDraft: (draftText: string, mode: 'summary' | 'conclusions') => Promise<void>;
}

const AI_TASKS: Array<{
  id: StrategicAITaskType;
  label: string;
  description: string;
}> = [
  {
    id: 'audit_sportpro',
    label: 'Auditar Datos SportPro',
    description: 'Cruza registros operativos, alertas abiertas y el plan actual.',
  },
  {
    id: 'propose_foda_pestel',
    label: 'Proponer FODA / PESTEL',
    description: 'Sugiere factores trazables para FODA y PESTEL listos para adoptar.',
  },
  {
    id: 'detect_weaknesses_risks',
    label: 'Detectar Debilidades y Riesgos',
    description: 'Identifica desvíos de presupuesto, KPIs bajo umbral y alertas.',
  },
  {
    id: 'suggest_came',
    label: 'Sugerir Estrategias CAME',
    description: 'Convierte hallazgos del FODA y operación en líneas CAME accionables.',
  },
  {
    id: 'compare_scenarios',
    label: 'Comparar Escenarios',
    description: 'Evalúa sensibilidad financiera, riesgo y factibilidad sin inventar datos.',
  },
  {
    id: 'recommend_kpis',
    label: 'Recomendar KPIs',
    description: 'Propone indicadores medibles con fórmula y fuente en SportPro.',
  },
  {
    id: 'executive_report',
    label: 'Elaborar Informe Ejecutivo',
    description: 'Redacta síntesis ejecutiva para comisión directiva o gerencia.',
  },
];

export const StrategicAIAssistantPanel: React.FC<StrategicAIAssistantPanelProps> = ({
  workspace,
  snapshot,
  toolItems,
  objectives,
  projects,
  tasks,
  kpis,
  impacts,
  scenarios,
  aiReports,
  canEdit,
  isLocked,
  isDark,
  onSaveReport,
  onAdoptSuggestion,
  onApplyExecutiveDraft,
}) => {
  const [engineMode, setEngineMode] = useState<'local' | 'gemini'>('local');
  const [focusPrompt, setFocusPrompt] = useState('');
  const [loadingTask, setLoadingTask] = useState<StrategicAITaskType | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [adoptedIds, setAdoptedIds] = useState<Record<string, boolean>>({});
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const activeReport = useMemo(() => {
    if (aiReports.length === 0) return null;
    if (selectedReportId) {
      return aiReports.find((r) => r.id === selectedReportId) ?? aiReports[0];
    }
    return aiReports[0];
  }, [aiReports, selectedReportId]);

  const cardSurface = isDark
    ? 'bg-[#0F141F]/95 border-white/10 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subSurface = isDark
    ? 'bg-[#090D16] border-white/10 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputCls = isDark
    ? 'bg-[#090D16] border-white/15 text-slate-100 placeholder-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400';

  const runAnalysis = async (taskType: StrategicAITaskType) => {
    setErrorMsg(null);
    setAppliedBanner(null);
    setLoadingTask(taskType);
    const endpoint =
      engineMode === 'gemini' ? '/api/strategic/ai-analyze' : '/api/strategic/analyze-local';

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType,
          workspace,
          snapshot,
          toolItems,
          objectives,
          projects,
          tasks,
          kpis,
          impacts,
          scenarios,
          userFocusPrompt: focusPrompt.trim() || undefined,
        }),
      });
      const data = (await resp.json()) as { report?: StrategicAIReport; error?: string };
      if (!resp.ok || !data.report) {
        throw new Error(
          data.error || `Error del servidor (${resp.status}) al ejecutar análisis estratégico.`
        );
      }
      await onSaveReport(data.report);
      setSelectedReportId(data.report.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo completar la consulta estratégica.'
      );
    } finally {
      setLoadingTask(null);
    }
  };

  const handleAdopt = async (sug: StrategicAISuggestion) => {
    if (!canEdit || isLocked) return;
    await onAdoptSuggestion(sug);
    setAdoptedIds((prev) => ({ ...prev, [sug.id]: true }));
  };

  const handleApplyDraft = async (mode: 'summary' | 'conclusions') => {
    if (!activeReport?.executiveReportDraft || !canEdit || isLocked) return;
    await onApplyExecutiveDraft(activeReport.executiveReportDraft, mode);
    setAppliedBanner(
      mode === 'summary'
        ? 'Informe aplicado al Diagnóstico / Resumen Ejecutivo del plan.'
        : 'Informe aplicado a las Conclusiones Generales del plan.'
    );
  };

  return (
    <div className="space-y-5">
      {/* Engine Selector & Anti-Hallucination Contract */}
      <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-rose-500" />
              <h3 className="font-display text-base font-extrabold">
                Asistente Estratégico Basado en Evidencia Real
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Analiza exclusivamente los datos reales de SportPro ({snapshot.totalOperationalItems} registros
              operativos, {snapshot.openNotificationsCount} alertas abiertas) y este espacio estratégico.
              Separa estrictamente hechos <strong>Comprobados</strong>, <strong>Estimaciones</strong> y{' '}
              <strong>Sugerencias</strong>, declarando brechas sin inventar métricas ni fuentes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEngineMode('local')}
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                engineMode === 'local'
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : isDark
                  ? 'bg-[#090D16] border-white/10 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Auditoría Determinista SportPro</span>
            </button>
            <button
              type="button"
              onClick={() => setEngineMode('gemini')}
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                engineMode === 'gemini'
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : isDark
                  ? 'bg-[#090D16] border-white/10 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>IA Gemini 4 Hydrogen</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold mb-1">
            Foco o pregunta directiva opcional (ej. &quot;Priorizar retención en sede norte y control de mora&quot;)
          </label>
          <input
            type="text"
            value={focusPrompt}
            onChange={(e) => setFocusPrompt(e.target.value)}
            placeholder="Especifica alcance, sede, disciplina o hipótesis que deseas contrastar con tus datos..."
            className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
          />
        </div>

        {/* 7 Strategic AI Tasks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {AI_TASKS.map((t) => {
            const busy = loadingTask === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={loadingTask !== null}
                onClick={() => void runAnalysis(t.id)}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer disabled:opacity-55 ${
                  isDark
                    ? 'bg-[#090D16] border-white/10 hover:border-rose-500/60'
                    : 'bg-slate-50 border-slate-200 hover:border-rose-500/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-extrabold">{t.label}</span>
                  <span className="text-[10px] font-mono text-rose-500 shrink-0">
                    {busy ? 'Procesando…' : 'Ejecutar'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {t.description}
                </p>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-3 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertOctagon className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-rose-400">Error al ejecutar el análisis estratégico</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        {appliedBanner && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 flex items-center gap-2 text-xs text-emerald-400 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{appliedBanner}</span>
          </div>
        )}
      </div>

      {/* Report Viewer + History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Saved Briefs History */}
        <div className={`xl:col-span-4 rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
          <h4 className="font-display text-sm font-bold">
            Informes y Auditorías Guardadas ({aiReports.length})
          </h4>
          {aiReports.length === 0 ? (
            <p className="text-xs text-slate-500">
              Ejecuta cualquiera de las 7 acciones estratégicas para generar el primer diagnóstico trazable.
            </p>
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {aiReports.map((rep) => {
                const isSel = activeReport?.id === rep.id;
                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setSelectedReportId(rep.id)}
                    className={`w-full text-left p-3 rounded-xl border cursor-pointer transition ${
                      isSel
                        ? 'bg-rose-600/15 border-rose-500'
                        : isDark
                        ? 'bg-[#090D16] border-white/10 hover:border-white/25'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500">
                      <span>{rep.engineUsed === 'gemini-4-hydrogen' ? 'Gemini 4' : 'Determinista'}</span>
                      <span>{rep.generatedAtISO.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                    <p className="text-xs font-bold mt-1">{rep.title}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{rep.summary}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Structured Zero-Hallucination Report Breakdown */}
        <div className="xl:col-span-8 space-y-4">
          {!activeReport ? (
            <div className={`rounded-2xl border p-8 text-center text-xs text-slate-500 ${cardSurface}`}>
              Selecciona una tarea arriba para auditar los datos reales de SportPro o generar propuestas FODA, PESTEL, CAME o KPIs.
            </div>
          ) : (
            <>
              <div className={`rounded-2xl border p-4 space-y-2 ${cardSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-rose-500 font-bold">
                      {activeReport.engineUsed === 'gemini-4-hydrogen'
                        ? 'Motor: Gemini 4 Hydrogen (Verificado sobre contexto SportPro)'
                        : 'Motor: Auditoría Determinista SportPro'}
                    </span>
                    <h4 className="font-display text-base font-extrabold">{activeReport.title}</h4>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {activeReport.generatedAtISO.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeReport.summary}
                </p>
              </div>

              {/* 1. COMPROBADO */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                <h5 className="font-display text-sm font-bold flex items-center gap-2 text-emerald-500">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Información Comprobada ({activeReport.verifiedFacts.length})</span>
                </h5>
                {activeReport.verifiedFacts.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin hechos comprobados listados.</p>
                ) : (
                  <div className="space-y-2">
                    {activeReport.verifiedFacts.map((f, idx) => (
                      <div key={idx} className={`rounded-xl border p-2.5 text-xs space-y-1 ${subSurface}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold">{f.statement}</span>
                          {f.metric && (
                            <span className="font-mono text-[11px] font-bold text-emerald-500 whitespace-nowrap shrink-0 tabular-nums">
                              {f.metric}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-slate-500">Fuente exacta: {f.source}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. ESTIMACIONES */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                <h5 className="font-display text-sm font-bold flex items-center gap-2 text-amber-500">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Estimaciones Explícitas ({activeReport.estimates.length})</span>
                </h5>
                {activeReport.estimates.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No se emitieron estimaciones porque no había series o escenarios suficientes para proyectar con rigor.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeReport.estimates.map((est, idx) => (
                      <div key={idx} className={`rounded-xl border p-2.5 text-xs space-y-1 ${subSurface}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold">{est.statement}</span>
                          <span className="font-mono text-[11px] font-bold text-amber-400 whitespace-nowrap shrink-0 tabular-nums">
                            {est.rangeOrValue}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">Base de cálculo: {est.basis}</p>
                        <p className="text-[10px] font-mono text-slate-400">Supuesto: {est.assumption}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. DEBILIDADES Y RIESGOS DETECTADOS */}
              {activeReport.weaknessesAndRisks.length > 0 && (
                <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                  <h5 className="font-display text-sm font-bold flex items-center gap-2 text-rose-500">
                    <AlertOctagon className="w-4 h-4" />
                    <span>Debilidades y Riesgos Detectados ({activeReport.weaknessesAndRisks.length})</span>
                  </h5>
                  <div className="space-y-2">
                    {activeReport.weaknessesAndRisks.map((wr, idx) => (
                      <div key={idx} className={`rounded-xl border p-2.5 text-xs space-y-1 ${subSurface}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{wr.title}</span>
                          <span className="font-mono text-[11px] font-bold text-rose-400">
                            {wr.severity}
                          </span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-300">{wr.evidence}</p>
                        <p className="text-[11px] text-emerald-500">Mitigación sugerida: {wr.mitigationSuggestion}</p>
                        <p className="text-[10px] font-mono text-slate-400">Fuente: {wr.source}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. SUGERENCIAS ACCIONABLES (CON ADOPCIÓN EN 1 CLIC) */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                <h5 className="font-display text-sm font-bold flex items-center gap-2 text-sky-400">
                  <Lightbulb className="w-4 h-4" />
                  <span>Sugerencias Estratégicas Trazables ({activeReport.suggestions.length})</span>
                </h5>
                {activeReport.suggestions.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin sugerencias adicionales generadas en este corte.</p>
                ) : (
                  <div className="space-y-2.5">
                    {activeReport.suggestions.map((sug) => {
                      const adopted = Boolean(adoptedIds[sug.id]);
                      return (
                        <div key={sug.id} className={`rounded-xl border p-3 text-xs space-y-1.5 ${subSurface}`}>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-[10px] text-sky-400 uppercase">
                                {sug.targetKind === 'tool_item'
                                  ? `Matriz ${sug.toolId?.toUpperCase() || ''} · ${sug.dimension || ''}`
                                  : sug.targetKind === 'kpi'
                                  ? 'Indicador KPI'
                                  : 'Objetivo Estratégico'}
                              </span>
                              <p className="font-bold text-xs">{sug.title}</p>
                            </div>
                            <button
                              type="button"
                              disabled={!canEdit || isLocked || adopted}
                              onClick={() => void handleAdopt(sug)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                                adopted
                                  ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/40'
                                  : 'bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white'
                              }`}
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>{adopted ? 'Adoptado en Plan' : 'Adoptar en Plan'}</span>
                            </button>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">{sug.description}</p>
                          <p className="text-[11px] text-slate-500">Por qué se recomienda: {sug.rationale}</p>
                          {sug.suggestedFormula && (
                            <p className="text-[11px] font-mono text-violet-400">
                              Fórmula sugerida: {sug.suggestedFormula} ({sug.suggestedUnit || '%'})
                            </p>
                          )}
                          <p className="text-[10px] font-mono text-slate-400">
                            Fuentes: {sug.sources.join(' · ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 5. INFORME EJECUTIVO & BRECHAS + FUENTES */}
              <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h5 className="font-display text-sm font-bold flex items-center gap-2">
                    <FileText className="w-4 h-4 text-rose-500" />
                    <span>Borrador de Informe Ejecutivo</span>
                  </h5>
                  {canEdit && !isLocked && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleApplyDraft('summary')}
                        className="px-2.5 py-1 rounded-lg border border-sky-500/40 text-sky-400 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Aplicar a Diagnóstico
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleApplyDraft('conclusions')}
                        className="px-2.5 py-1 rounded-lg border border-emerald-500/40 text-emerald-400 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Aplicar a Conclusiones
                      </button>
                    </div>
                  )}
                </div>
                <pre className={`rounded-xl border p-3 text-xs whitespace-pre-wrap font-sans leading-relaxed ${subSurface}`}>
                  {activeReport.executiveReportDraft}
                </pre>

                {activeReport.limitationsAndGaps.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-amber-500">
                      Brechas de Datos y Limitaciones Declaradas:
                    </p>
                    <ul className="list-disc pl-5 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                      {activeReport.limitationsAndGaps.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeReport.sourcesIndex.length > 0 && (
                  <div className="pt-1 border-t border-slate-200 dark:border-white/10">
                    <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5 mb-1">
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Índice de Fuentes Auditadas:</span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">
                      {activeReport.sourcesIndex.join(' | ')}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
