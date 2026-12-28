import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { PlannedSession, TrainingPlan } from '../../../lib/planningUtils';
import { buildFreePlanningProposal } from '../../../lib/freeLocalAssistantEngine';

export interface AIProposedBlock {
  name: string;
  durationMin: number;
  notes?: string;
  exercises?: Array<{
    name: string;
    sets?: number;
    reps?: string;
    restSec?: number;
    intensityLabel?: string;
    technicalCues?: string;
  }>;
}

export interface AIPlanningProposal {
  headline: string;
  analysis: string;
  recommendations: string[];
  missingFields?: string[];
  suggestedSession?: {
    title?: string;
    objective?: string;
    durationMin?: number;
    targetRpe?: number;
    coachNotes?: string;
    blocks?: AIProposedBlock[];
  };
  suggestedObjectives?: string[];
  suggestedCues?: string[];
}

interface PlanningAIAssistantModalProps {
  isOpen: boolean;
  isDark: boolean;
  institutionName: string;
  userKey: string;
  activePlan: TrainingPlan | null;
  activeSession: PlannedSession | null;
  initialAction?: string;
  initialPrompt?: string;
  onClose: () => void;
  onConfirmApplySession: (proposal: NonNullable<AIPlanningProposal['suggestedSession']>) => void;
  onConfirmApplyObjectives: (objectives: string[]) => void;
}

const AI_ACTIONS: Array<{ id: string; label: string }> = [
  { id: 'draft_session', label: 'Redactar sesión completa' },
  { id: 'suggest_structure', label: 'Sugerir estructura de bloques' },
  { id: 'organize_exercises', label: 'Organizar secuencia de ejercicios' },
  { id: 'weekly_distribution', label: 'Proponer distribución semanal' },
  { id: 'set_objectives', label: 'Definir objetivos medibles' },
  { id: 'exercise_variants', label: 'Sugerir variantes técnicas' },
  { id: 'summarize_plan', label: 'Resumir planificación ejecutiva' },
  { id: 'detect_incomplete', label: 'Detectar campos incompletos' },
  { id: 'compare_execution', label: 'Comparar plan vs ejecución' },
  { id: 'technical_cues', label: 'Redactar indicaciones técnicas' },
];

export const PlanningAIAssistantModal: React.FC<PlanningAIAssistantModalProps> = ({
  isOpen,
  isDark,
  institutionName,
  userKey,
  activePlan,
  activeSession,
  initialAction = 'draft_session',
  initialPrompt = '',
  onClose,
  onConfirmApplySession,
  onConfirmApplyObjectives,
}) => {
  const [action, setAction] = useState(initialAction);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<AIPlanningProposal | null>(null);
  const [remainingQuota, setRemainingQuota] = useState<number | null>(null);

  if (!isOpen) return null;

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const handleRunAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const effectivePrompt =
      prompt.trim() ||
      `Analiza el contexto de ${activePlan?.name || 'la planificación'} y genera una propuesta concreta.`;
    const planContext = JSON.stringify({
      plan: activePlan
        ? {
            name: activePlan.name,
            sport: activePlan.sport,
            level: activePlan.level,
            category: activePlan.categoryName,
            weeksCount: activePlan.weeksCount,
            generalObjective: activePlan.generalObjective,
            objectiveTags: activePlan.objectiveTags,
          }
        : null,
      session: activeSession
        ? {
            title: activeSession.title,
            mdTag: activeSession.mdTag,
            durationMin: activeSession.durationMin,
            targetRpe: activeSession.targetRpe,
            objective: activeSession.objective,
            exercises: activeSession.exercises.map((ex) => ({
              name: ex.exerciseName,
              setsReps: ex.setsReps,
              rpe: ex.intensityRpe,
            })),
          }
        : null,
    });

    try {
      const resp = await fetch('/api/ai/planning-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          sport: activePlan?.sport || 'Multi-deporte',
          level: activePlan?.level || 'Intermedio',
          institutionName,
          prompt: effectivePrompt,
          planContext,
          userKey,
        }),
      });

      const data = (await resp.json()) as {
        proposal?: AIPlanningProposal;
        error?: string;
        remainingQuota?: number;
      };
      if (typeof data.remainingQuota === 'number') {
        setRemainingQuota(data.remainingQuota);
      }
      if (!resp.ok || !data.proposal) {
        setProposal(
          buildFreePlanningProposal({
            action,
            sport: activePlan?.sport || 'Multi-deporte',
            level: activePlan?.level || 'Intermedio',
            institutionName,
            prompt: effectivePrompt,
            planContext,
          })
        );
      } else {
        setProposal(data.proposal);
      }
    } catch {
      setProposal(
        buildFreePlanningProposal({
          action,
          sport: activePlan?.sport || 'Multi-deporte',
          level: activePlan?.level || 'Intermedio',
          institutionName,
          prompt: effectivePrompt,
          planContext,
        })
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        className={`flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">Asistente Metodológico de Planificación (Gratuito)</h3>
              <p className={`text-xs ${mutedCls}`}>
                Motor local sin costo — propuestas revisables que nunca modifican tu planificación sin confirmación.
                {remainingQuota !== null ? ' · Motor Local Activo' : ''}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className={`rounded-lg p-1.5 ${isDark ? 'hover:bg-[#182032]' : 'hover:bg-slate-100'}`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleRunAI} className={`space-y-3 border-b p-5 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>Acción Metodológica</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className={inputCls}
              >
                {AI_ACTIONS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={`mb-1 block text-xs font-semibold ${mutedCls}`}>
                Instrucciones / Contexto para la IA
              </label>
              <div className="flex gap-2">
                <input
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ej. Diseñar sesión MD-3 de 80 min enfocada en potencia y resistencia intermitente..."
                  className={inputCls}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {loading ? 'Analizando...' : 'Generar Propuesta'}
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!proposal && !loading && !error && (
            <div className={`py-10 text-center ${mutedCls}`}>
              Selecciona una acción metodológica y presiona <strong>Generar Propuesta</strong> para obtener un borrador revisable.
            </div>
          )}

          {proposal && (
            <div className="space-y-4">
              <div className={`rounded-xl border p-4 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'}`}>
                <h4 className="font-display text-sm font-bold text-rose-500">{proposal.headline}</h4>
                <p className="mt-1.5 leading-relaxed">{proposal.analysis}</p>
              </div>

              {proposal.recommendations && proposal.recommendations.length > 0 && (
                <div>
                  <p className="mb-1.5 font-bold uppercase tracking-wider text-rose-500">
                    Recomendaciones Metodológicas
                  </p>
                  <ul className="list-disc space-y-1 pl-4">
                    {proposal.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {proposal.missingFields && proposal.missingFields.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <p className="font-bold text-amber-400">Campos o Aspectos Incompletos Detectados:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {proposal.missingFields.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {proposal.suggestedObjectives && proposal.suggestedObjectives.length > 0 && (
                <div className={`rounded-xl border p-4 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'}`}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-bold">Objetivos Sugeridos ({proposal.suggestedObjectives.length})</span>
                    <button
                      type="button"
                      onClick={() => onConfirmApplyObjectives(proposal.suggestedObjectives!)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Confirmar e Incorporar Objetivos al Plan
                    </button>
                  </div>
                  <ul className="list-disc space-y-1 pl-4">
                    {proposal.suggestedObjectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                </div>
              )}

              {proposal.suggestedSession && proposal.suggestedSession.title && (
                <div className={`rounded-xl border p-4 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'}`}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">{proposal.suggestedSession.title}</p>
                      <p className={mutedCls}>
                        {proposal.suggestedSession.objective} · {proposal.suggestedSession.durationMin || 75} min · RPE{' '}
                        {proposal.suggestedSession.targetRpe || 7}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onConfirmApplySession(proposal.suggestedSession!)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <Check className="h-4 w-4" />
                      Confirmar y Crear Sesión desde Propuesta
                    </button>
                  </div>
                  {proposal.suggestedSession.blocks && proposal.suggestedSession.blocks.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {proposal.suggestedSession.blocks.map((blk, i) => (
                        <div key={i} className={`rounded-lg border p-2.5 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                          <p className="font-bold text-rose-500">
                            {blk.name} ({blk.durationMin} min)
                          </p>
                          {blk.exercises?.map((ex, j) => (
                            <p key={j} className="mt-0.5">
                              • <strong>{ex.name}</strong> — {ex.sets || 3}x{ex.reps || '10'} ({ex.restSec || 60}s) ·{' '}
                              <span className={mutedCls}>{ex.technicalCues}</span>
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {proposal.suggestedCues && proposal.suggestedCues.length > 0 && (
                <div>
                  <p className="mb-1 font-bold uppercase tracking-wider text-sky-400">
                    Indicaciones Técnicas Sugeridas
                  </p>
                  <ul className="list-disc space-y-1 pl-4">
                    {proposal.suggestedCues.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
