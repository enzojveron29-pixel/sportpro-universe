import React, { useState } from 'react';
import {
  Check,
  FileCode2,
  FileDown,
  FileSpreadsheet,
  FileText,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DEFAULT_WORKOUT_EXPORT_OPTIONS,
  WorkoutExportOptions,
  exportWorkoutLabDOCX,
  exportWorkoutLabPDF,
  exportWorkoutLabXLSX,
} from '../../../lib/trainingLabExporters';
import {
  UniversalExportDocument,
  UniversalExportFormat,
  executeUniversalExport,
  printUniversalDocument,
} from '../../../lib/universalExporters';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import { DailyWorkoutLab } from '../../../lib/trainingLabUtils';
import { buildFreeTrainingLabProposal } from '../../../lib/freeLocalAssistantEngine';

/* =================== AI TRAINING LAB ASSISTANT MODAL =================== */

export interface AiTrainingLabProposal {
  headline: string;
  analysis: string;
  proposedTitle?: string;
  proposedSport?: string;
  proposedDurationMin?: number;
  proposedIntensity?: string;
  proposedMainObjective?: string;
  proposedSecondaryObjectives?: string[];
  proposedObservations?: string;
  proposedBlocks?: Array<{
    name: string;
    blockCategory?: string;
    durationMin?: number;
    objective?: string;
    colorHex?: string;
    exercises?: Array<{
      libraryId?: string;
      code?: string;
      name: string;
      exerciseType?: string;
      sets?: number;
      reps?: string;
      loadKg?: string;
      durationSec?: number;
      distanceMeters?: string;
      restSec?: number;
      rpeTarget?: number;
      intensityLabel?: string;
      technicalCues?: string;
      notes?: string;
    }>;
  }>;
  proposedCircuit?: {
    title: string;
    rounds?: number;
    workSec?: number;
    restSec?: number;
    roundRestSec?: number;
    stations?: Array<{
      stationNumber: number;
      exerciseName: string;
      equipment?: string;
      cues?: string;
    }>;
  };
  proposedMaterials?: Array<{
    name: string;
    quantity?: number;
    unit?: string;
    notes?: string;
  }>;
  detectedGaps?: string[];
  coachCues?: string[];
  recommendations: string[];
}

interface TrainingLabAIModalProps {
  isOpen: boolean;
  isDark: boolean;
  institutionName: string;
  userKey: string;
  workout: DailyWorkoutLab;
  exerciseCatalog: ExerciseCatalogItem[];
  onClose: () => void;
  onConfirmApplyProposal: (proposal: AiTrainingLabProposal) => void;
}

const AI_ACTIONS = [
  { id: 'draft_workout', label: 'Diseñar Borrador Completo de Sesión' },
  { id: 'propose_blocks', label: 'Proponer Estructura de Bloques' },
  { id: 'recommend_exercises', label: 'Recomendar Ejercicios (Prioridad Biblioteca)' },
  { id: 'recommend_variants', label: 'Sugerir Variantes & Adaptaciones' },
  { id: 'distribute_times', label: 'Distribuir Tiempos entre Bloques' },
  { id: 'organize_circuit', label: 'Organizar Circuito & Estaciones' },
  { id: 'propose_materials', label: 'Calcular Materiales Necesarios' },
  { id: 'detect_gaps', label: 'Detectar Faltantes Metodológicos' },
  { id: 'generate_objectives', label: 'Redactar Objetivos de Sesión' },
  { id: 'generate_cues', label: 'Generar Consignas Técnicas de Campo' },
  { id: 'summarize_session', label: 'Resumir Entrenamiento' },
];

export const TrainingLabAIModal: React.FC<TrainingLabAIModalProps> = ({
  isOpen,
  isDark,
  institutionName,
  userKey,
  workout,
  exerciseCatalog,
  onClose,
  onConfirmApplyProposal,
}) => {
  const [action, setAction] = useState('draft_workout');
  const [prompt, setPrompt] = useState(
    `Diseña un entrenamiento de ${workout.sport} para ${workout.categoryName} (${workout.estimatedDurationMin} min, nivel ${workout.level}) enfocado en ${workout.mainObjective}.`
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [proposal, setProposal] = useState<AiTrainingLabProposal | null>(null);
  const [coachConfirmed, setCoachConfirmed] = useState(false);

  if (!isOpen) return null;

  const handleRequestAi = async () => {
    setLoading(true);
    setErrorMsg(null);
    setProposal(null);
    setCoachConfirmed(false);
    const compactCatalog = exerciseCatalog.slice(0, 45).map((e) => ({
      libraryId: e.id,
      code: e.code,
      name: e.name,
      sport: e.discipline,
      type: e.exerciseType,
      muscle: e.muscleGroup,
      equipment: e.equipment,
    }));
    const compactSession = {
      title: workout.title,
      sport: workout.sport,
      category: workout.categoryName,
      durationMin: workout.estimatedDurationMin,
      intensity: workout.expectedIntensity,
      objective: workout.mainObjective,
      blocks: workout.blocks.map((b) => ({
        name: b.name,
        durationMin: b.durationMin,
        exercises: workout.exercises
          .filter((x) => x.blockId === b.id)
          .map((x) => x.exerciseName),
      })),
    };
    const sessionContext = JSON.stringify(compactSession);
    const libraryCatalog = JSON.stringify(compactCatalog);

    try {
      const resp = await fetch('/api/ai/training-lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          sport: workout.sport,
          institutionName,
          prompt,
          sessionContext,
          libraryCatalog,
          userKey,
        }),
      });
      const json = (await resp.json()) as {
        proposal?: AiTrainingLabProposal;
        error?: string;
      };
      if (!resp.ok || !json.proposal) {
        setProposal(
          buildFreeTrainingLabProposal({
            action,
            sport: workout.sport,
            institutionName,
            prompt,
            sessionContext,
            libraryCatalog,
          })
        );
      } else {
        setProposal(json.proposal);
      }
    } catch {
      setProposal(
        buildFreeTrainingLabProposal({
          action,
          sport: workout.sport,
          institutionName,
          prompt,
          sessionContext,
          libraryCatalog,
        })
      );
    } finally {
      setLoading(false);
    }
  };

  const modalBg = isDark
    ? 'border-white/[0.12] bg-[#121722] text-slate-100'
    : 'border-slate-200/90 bg-white text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div className={`flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}>
        <div className={`flex items-center justify-between border-b px-5 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-rose-500" />
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                Asistente Metodológico Local — Training Lab (Gratuito)
              </h3>
              <p className="text-xs text-slate-400">
                Propone borradores editables priorizando tu Biblioteca Oficial (sin APIs pagas). Nunca modifica la sesión sin confirmación.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className={`rounded-lg p-1.5 transition ${isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'}`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Acción solicitada</label>
              <select value={action} onChange={(e) => setAction(e.target.value)} className={inputCls}>
                {AI_ACTIONS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Indicación al Asistente IA</label>
              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setPrompt(
                  'Sesión de Fútbol Primera División 90 min enfocada en velocidad y resistencia específica, 4 bloques (activación, circuito velocidad, juego reducido RSA y vuelta a la calma).'
                )
              }
              className="text-xs font-semibold text-sky-400 hover:underline"
            >
              Usar ejemplo: Fútbol Primera Div. 90m Velocidad + Resistencia
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleRequestAi}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? 'Generando propuesta...' : 'Generar Propuesta Revisable'}
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-400">
              {errorMsg}
            </div>
          )}

          {proposal && (
            <div className={`space-y-4 rounded-2xl border p-4 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase text-rose-500">Propuesta Generada (Requiere Revisión)</p>
                <h4 className="font-display mt-1 text-base font-bold">{proposal.headline}</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{proposal.analysis}</p>
              </div>

              {proposal.proposedBlocks && proposal.proposedBlocks.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
                    Bloques Propuestos ({proposal.proposedBlocks.length})
                  </p>
                  {proposal.proposedBlocks.map((b, i) => (
                    <div key={i} className={`rounded-xl border p-3 text-xs ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200/90 bg-white'}`}>
                      <div className="flex justify-between font-bold">
                        <span>{b.name}</span>
                        <span className="font-mono tabular-nums text-rose-500">{b.durationMin || 15} min</span>
                      </div>
                      {b.objective && <p className="mt-0.5 text-slate-400">{b.objective}</p>}
                      {b.exercises && b.exercises.length > 0 && (
                        <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px]">
                          {b.exercises.map((ex, j) => (
                            <li key={j}>
                              <strong>{ex.name}</strong> {ex.code ? `[${ex.code}]` : ''} — {ex.sets ?? 3}×{ex.reps || '-'} (RPE {ex.rpeTarget ?? 7})
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {proposal.detectedGaps && proposal.detectedGaps.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                  <p className="font-bold">Faltantes / Alertas detectadas:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {proposal.detectedGaps.map((g, idx) => (
                      <li key={idx}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}

              {proposal.recommendations?.length > 0 && (
                <div className="text-xs">
                  <p className="font-bold">Recomendaciones clave:</p>
                  <ul className="mt-1 list-disc pl-4 text-slate-400">
                    {proposal.recommendations.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className={`flex flex-wrap items-center justify-between gap-3 border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={coachConfirmed}
                    onChange={(e) => setCoachConfirmed(e.target.checked)}
                  />
                  Confirmo que revisé la propuesta para incorporarla como borrador editable
                </label>
                <button
                  type="button"
                  disabled={!coachConfirmed}
                  onClick={() => {
                    onConfirmApplyProposal(proposal);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Check className="h-4 w-4" /> Confirmar y Aplicar al Entrenamiento
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* =================== EXPORT TRAINING MODAL (PDF / DOCX / XLSX / PRINT) =================== */

interface ExportModalProps {
  isOpen: boolean;
  isDark: boolean;
  workout: DailyWorkoutLab;
  mediaAssets: PlanningMediaAsset[];
  crestUrl?: string;
  onClose: () => void;
  onExportComplete: (format: 'PDF' | 'WORD' | 'EXCEL') => void;
}

export const TrainingLabExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  isDark,
  workout,
  mediaAssets,
  crestUrl,
  onClose,
  onExportComplete,
}) => {
  const [opts, setOpts] = useState<WorkoutExportOptions>(DEFAULT_WORKOUT_EXPORT_OPTIONS);
  const [exporting, setExporting] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggle = (key: keyof Omit<WorkoutExportOptions, 'orientation'>) => {
    setOpts((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const buildWorkoutUniversalDoc = (): UniversalExportDocument => {
    const initials = (workout.institutionName || 'SP')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
    const blockById = new Map(workout.blocks.map((b) => [b.id, b]));
    return {
      fileBaseName: `entrenamiento_${workout.code || workout.id}`,
      title: `${workout.code ? `${workout.code} · ` : ''}${workout.title || 'Sesión de Entrenamiento'}`,
      subtitle: `${workout.sport || 'Deporte'} · ${workout.categoryName || workout.division || 'Categoría'} · ${workout.dateISO || ''}`,
      institutionName: workout.institutionName,
      institutionInitials: initials || 'SP',
      institutionPrimaryColor: '#C83246',
      institutionLogoUrl: crestUrl,
      metadata: [
        { label: 'Institución', value: workout.institutionName || '-' },
        { label: 'Fecha / Horario', value: `${workout.dateISO || '-'} (${workout.startTime || ''}-${workout.endTime || ''})` },
        { label: 'Sede / Espacio', value: workout.venue || '-' },
        { label: 'Entrenador', value: workout.headCoach || '-' },
        { label: 'PF / Staff', value: workout.fitnessCoach || '-' },
        { label: 'Participantes', value: String(workout.participantCount || 0) },
      ],
      kpis: [
        { label: 'Duración estimada', value: `${workout.estimatedDurationMin || 0} min` },
        { label: 'Intensidad / RPE', value: `${workout.expectedIntensity || '-'} (RPE ${workout.targetRpe || '-'})` },
        { label: 'Carga AU', value: String(workout.loadAu || 0) },
      ],
      columns: [
        { key: 'block', label: 'Bloque', width: 18 },
        { key: 'exercise', label: 'Ejercicio', width: 28 },
        { key: 'sets', label: 'Series', width: 9 },
        { key: 'reps', label: 'Reps / Tiempo', width: 15 },
        { key: 'loadKg', label: 'Carga (kg)', width: 12 },
        { key: 'restSec', label: 'Pausa (s)', width: 10 },
        { key: 'rpe', label: 'RPE', width: 8 },
        { key: 'cues', label: 'Indicaciones Técnicas', width: 30 },
      ],
      rows: workout.exercises.map((ex) => ({
        block: blockById.get(ex.blockId)?.name || ex.blockType || '-',
        exercise: ex.exerciseName || '-',
        sets: ex.sets ?? '',
        reps: ex.reps || ex.setsReps || '-',
        loadKg: ex.loadKg ?? '',
        restSec: ex.restBetweenSetsSec ?? '',
        rpe: ex.intensityRpe ?? '',
        cues: ex.technicalCues || ex.notes || '',
      })),
      checklist: [
        workout.mainObjective ? `Objetivo principal: ${workout.mainObjective}` : 'Confirmar objetivo principal de la sesión.',
        ...(workout.materials.length > 0
          ? [`Materiales: ${workout.materials.map((m) => `${m.name} (${m.quantity} ${m.unit})`).join(', ')}`]
          : ['Verificar materiales requeridos antes del inicio.']),
        'Registrar asistencia, RPE real y novedades al cierre.',
      ],
      notes: workout.generalObservations || '',
      blankRowCount: 16,
      signatureLabels: ['Director Técnico', 'Preparador Físico', 'Fecha y Sello'],
    };
  };

  const runExport = async (type: 'pdf' | 'docx' | 'xlsx') => {
    setExporting(type);
    const initials = (workout.institutionName || 'SP')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
    try {
      if (type === 'pdf') {
        await exportWorkoutLabPDF({
          workout,
          institutionName: workout.institutionName,
          institutionInitials: initials || 'SP',
          institutionPrimaryColor: '#C83246',
          institutionLogoUrl: crestUrl,
          mediaAssets,
          options: opts,
        });
        onExportComplete('PDF');
      } else if (type === 'docx') {
        await exportWorkoutLabDOCX({
          workout,
          institutionName: workout.institutionName,
          institutionInitials: initials || 'SP',
          institutionPrimaryColor: '#C83246',
          institutionLogoUrl: crestUrl,
          options: opts,
        });
        onExportComplete('WORD');
      } else {
        await exportWorkoutLabXLSX({
          workout,
          institutionName: workout.institutionName,
        });
        onExportComplete('EXCEL');
      }
    } finally {
      setExporting(null);
    }
  };

  const runUniversal = async (format: UniversalExportFormat, blankTemplate: boolean) => {
    const key = `${blankTemplate ? 'tpl' : 'data'}_${format}`;
    setExporting(key);
    try {
      const docData = buildWorkoutUniversalDoc();
      if (format === 'print') {
        printUniversalDocument(docData, {
          blankTemplate,
          orientation: opts.orientation,
          includeChecklist: opts.includeMaterials || opts.includeObjectives,
          includeSignatures: true,
        });
      } else {
        await executeUniversalExport(format, docData, {
          blankTemplate,
          orientation: opts.orientation,
          includeChecklist: opts.includeMaterials || opts.includeObjectives,
          includeSignatures: true,
        });
      }
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div
        className={`w-full max-w-xl rounded-2xl border p-5 shadow-2xl ${
          isDark ? 'border-white/[0.12] bg-[#121722] text-slate-100' : 'border-slate-200/90 bg-white text-slate-900'
        }`}
      >
        <div className={`mb-4 flex items-center justify-between border-b pb-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex items-center gap-2">
            <FileDown className="h-5 w-5 text-rose-500" />
            <h3 className="font-display text-sm font-bold uppercase tracking-wider">
              Exportar Entrenamiento ({workout.code})
            </h3>
          </div>
          <button type="button" onClick={onClose} className={`rounded-lg p-1 transition ${isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'}`}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <p className="mb-2 font-bold uppercase tracking-wider text-slate-400">
              Secciones incluidas en PDF & Word
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['includeCrestAndInstitution', 'Escudo e Institución'],
                  ['includeMetadata', 'Datos generales y horario'],
                  ['includeObjectives', 'Objetivo principal y secundarios'],
                  ['includeBlocksAndExercises', 'Bloques y ejercicios'],
                  ['includeLoadsAndCues', 'Cargas e indicaciones técnicas'],
                  ['includeMaterials', 'Materiales calculados'],
                  ['includeDiagrams', 'Diagramas Pizarra Táctica'],
                  ['includeMediaRefs', 'Referencias multimedia'],
                  ['includeExecutionSummary', 'Planificado vs Ejecutado'],
                  ['includeObservations', 'Observaciones finales'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={opts[key]}
                    onChange={() => toggle(key)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-bold">Orientación PDF/Word:</span>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={opts.orientation === 'portrait'}
                onChange={() => setOpts((p) => ({ ...p, orientation: 'portrait' }))}
              />
              Vertical
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={opts.orientation === 'landscape'}
                onChange={() => setOpts((p) => ({ ...p, orientation: 'landscape' }))}
              />
              Horizontal
            </label>
          </div>

          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => void runExport('pdf')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2.5 font-bold text-white transition hover:bg-rose-500 cursor-pointer disabled:opacity-50"
              >
                <FileDown className="h-4 w-4" />
                {exporting === 'pdf' ? '...' : 'PDF'}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => void runExport('docx')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 font-bold text-white hover:bg-sky-500 cursor-pointer disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                {exporting === 'docx' ? '...' : 'Word (.docx)'}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => void runExport('xlsx')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 font-bold text-white hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {exporting === 'xlsx' ? '...' : 'Excel (.xlsx)'}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => void runUniversal('csv', false)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-bold transition cursor-pointer disabled:opacity-50 ${
                  isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4 text-teal-500" />
                {exporting === 'data_csv' ? '...' : 'CSV'}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => void runUniversal('json', false)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-bold transition cursor-pointer disabled:opacity-50 ${
                  isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                }`}
              >
                <FileCode2 className="h-4 w-4 text-amber-500" />
                {exporting === 'data_json' ? '...' : 'JSON'}
              </button>
              <button
                type="button"
                disabled={Boolean(exporting)}
                onClick={() => void runUniversal('print', false)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-bold transition cursor-pointer disabled:opacity-50 ${
                  isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Printer className="h-4 w-4" /> Imprimir
              </button>
            </div>

            <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'}`}>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-500">
                Plantillas en blanco para imprimir y completar
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => void runUniversal('pdf', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 text-rose-500" />
                  <span>{exporting === 'tpl_pdf' ? '...' : 'PDF'}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => void runUniversal('docx', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 text-sky-500" />
                  <span>{exporting === 'tpl_docx' ? '...' : 'Word'}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => void runUniversal('xlsx', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{exporting === 'tpl_xlsx' ? '...' : 'Excel'}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => void runUniversal('csv', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-teal-500" />
                  <span>{exporting === 'tpl_csv' ? '...' : 'CSV'}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(exporting)}
                  onClick={() => void runUniversal('print', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
