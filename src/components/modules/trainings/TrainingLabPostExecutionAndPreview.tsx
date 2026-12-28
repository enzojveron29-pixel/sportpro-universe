import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Printer,
  ShieldCheck,
  SkipForward,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import {
  DailyWorkoutLab,
  computePlannedVsActualSummary,
} from '../../../lib/trainingLabUtils';
import { printUniversalDocument } from '../../../lib/universalExporters';

interface PostExecutionPanelProps {
  isDark: boolean;
  canEdit: boolean;
  isAthleteRole: boolean;
  athleteUid: string;
  workout: DailyWorkoutLab;
  onChangeWorkout: (updater: (prev: DailyWorkoutLab) => DailyWorkoutLab) => void;
  onFinalizeSession: () => void;
}

export const TrainingLabPostExecutionPanel: React.FC<PostExecutionPanelProps> = ({
  isDark,
  canEdit,
  isAthleteRole,
  athleteUid,
  workout,
  onChangeWorkout,
  onFinalizeSession,
}) => {
  const [myAthleteRpe, setMyAthleteRpe] = useState(workout.execution.perceivedTeamRpe || 7);
  const [myAthleteNote, setMyAthleteNote] = useState('');

  const summary = useMemo(() => computePlannedVsActualSummary(workout), [workout]);

  const cardBg = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const subCardBg = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 focus:border-rose-500 focus:outline-none disabled:opacity-60'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-rose-500 focus:outline-none disabled:opacity-60';

  const toggleExerciseExecutionState = (
    slotId: string,
    target: 'completed' | 'skipped'
  ) => {
    if (!canEdit) return;
    onChangeWorkout((prev) => {
      let completed = [...prev.execution.completedExerciseIds];
      let skipped = [...prev.execution.skippedExerciseIds];
      if (target === 'completed') {
        completed = completed.includes(slotId)
          ? completed.filter((id) => id !== slotId)
          : [...completed, slotId];
        skipped = skipped.filter((id) => id !== slotId);
      } else {
        skipped = skipped.includes(slotId)
          ? skipped.filter((id) => id !== slotId)
          : [...skipped, slotId];
        completed = completed.filter((id) => id !== slotId);
      }
      return {
        ...prev,
        execution: {
          ...prev.execution,
          completedExerciseIds: completed,
          skippedExerciseIds: skipped,
        },
      };
    });
  };

  return (
    <div className="space-y-5">
      {/* Athlete Self-Log Bar (when role is athlete) */}
      {isAthleteRole && (
        <div
          className={`p-5 ${cardBg}`}
          style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
        >
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-400">
            <UserCheck className="h-4 w-4" />
            Mi Registro Individual de Ejecución & RPE
          </h3>
          <p className={`mt-1 text-xs ${mutedCls}`}>
            Reporta tu esfuerzo percibido (sRPE) y sensaciones de la sesión para el cuerpo técnico sin alterar la planificación.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold">Mi RPE Percibido (1-10)</label>
              <input
                type="number"
                min={1}
                max={10}
                value={myAthleteRpe}
                onChange={(e) => setMyAthleteRpe(Math.min(10, Math.max(1, Number(e.target.value) || 5)))}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-semibold">Sensaciones físicas / feedback</label>
              <input
                type="text"
                value={myAthleteNote}
                onChange={(e) => setMyAthleteNote(e.target.value)}
                placeholder="Ej. Buena recuperación, leve sobrecarga gemelo..."
                className={inputCls}
              />
            </div>
            <div className="flex items-end sm:col-span-3">
              <button
                type="button"
                onClick={() => {
                  onChangeWorkout((prev) => {
                    const nextParts = prev.participants.map((p) =>
                      p.athleteId === athleteUid || p.athleteName.toLowerCase().includes(athleteUid.toLowerCase())
                        ? { ...p, rpe: myAthleteRpe, note: myAthleteNote || p.note }
                        : p
                    );
                    return {
                      ...prev,
                      participants: nextParts,
                      execution: {
                        ...prev.execution,
                        generalObservations: myAthleteNote
                          ? `${prev.execution.generalObservations}\n[Deportista]: RPE ${myAthleteRpe}/10 · ${myAthleteNote}`.trim()
                          : prev.execution.generalObservations,
                      },
                    };
                  });
                }}
                className="w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                Enviar Mi Registro
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Planned vs Actual Summary Cards */}
      <div
        className={`p-5 ${cardBg}`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose-500">
              <ClipboardCheck className="h-4 w-4" />
              Seguimiento Post-Entreno: Planificado vs Ejecutado Real
            </h3>
            <p className={`text-xs ${mutedCls}`}>
              Control de cumplimiento, cargas reales, incidentes y cierre oficial en historial del plantel
            </p>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={onFinalizeSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-emerald-500"
            >
              <ShieldCheck className="h-4 w-4" />
              Finalizar Sesión y Guardar en Historial
            </button>
          )}
        </div>

        {/* Delta Comparison Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className={`rounded-xl border p-3.5 ${subCardBg}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedCls}`}>Duración Real vs Plan</p>
            <p className="mt-1 font-mono text-xl font-black tabular-nums">
              {summary.actualDuration}m{' '}
              <span className={`text-xs font-semibold ${summary.durationDelta === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                ({summary.durationDelta >= 0 ? `+${summary.durationDelta}` : summary.durationDelta}m vs {summary.plannedDuration}m)
              </span>
            </p>
          </div>
          <div className={`rounded-xl border p-3.5 ${subCardBg}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedCls}`}>Cumplimiento Ejercicios</p>
            <p className="mt-1 font-mono text-xl font-black tabular-nums text-emerald-400">
              {summary.compliancePct}%{' '}
              <span className={`text-xs font-normal ${mutedCls}`}>
                ({summary.completedExercises}/{summary.plannedExercises})
              </span>
            </p>
          </div>
          <div className={`rounded-xl border p-3.5 ${subCardBg}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedCls}`}>RPE Real vs Planificado</p>
            <p className="mt-1 font-mono text-xl font-black tabular-nums text-rose-500">
              {summary.actualRpe}/10{' '}
              <span className={`text-xs font-normal ${mutedCls}`}>(Plan: {summary.plannedRpe}/10)</span>
            </p>
          </div>
          <div className={`rounded-xl border p-3.5 ${subCardBg}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedCls}`}>Carga Interna Real (AU)</p>
            <p className="mt-1 font-mono text-xl font-black tabular-nums text-sky-400">
              {summary.actualLoadAu}{' '}
              <span className={`text-xs font-normal ${mutedCls}`}>(Plan: {summary.plannedLoadAu})</span>
            </p>
          </div>
        </div>

        {/* Time & Perceived Load Form */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Hora inicio real</label>
            <input
              type="time"
              disabled={!canEdit}
              value={workout.execution.actualStartTime}
              onChange={(e) =>
                onChangeWorkout((p) => ({
                  ...p,
                  execution: { ...p.execution, actualStartTime: e.target.value },
                }))
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Hora fin real</label>
            <input
              type="time"
              disabled={!canEdit}
              value={workout.execution.actualEndTime}
              onChange={(e) =>
                onChangeWorkout((p) => ({
                  ...p,
                  execution: { ...p.execution, actualEndTime: e.target.value },
                }))
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Duración real (min)</label>
            <input
              type="number"
              min={1}
              disabled={!canEdit}
              value={workout.execution.actualDurationMin}
              onChange={(e) =>
                onChangeWorkout((p) => ({
                  ...p,
                  execution: {
                    ...p.execution,
                    actualDurationMin: Math.max(1, Number(e.target.value) || 1),
                  },
                }))
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">RPE promedio plantel (1-10)</label>
            <input
              type="number"
              min={1}
              max={10}
              disabled={!canEdit}
              value={workout.execution.perceivedTeamRpe}
              onChange={(e) =>
                onChangeWorkout((p) => ({
                  ...p,
                  execution: {
                    ...p.execution,
                    perceivedTeamRpe: Math.min(10, Math.max(1, Number(e.target.value) || 5)),
                  },
                }))
              }
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Incidencias médicas u organizativas</label>
            <input
              type="text"
              disabled={!canEdit}
              value={workout.execution.organizationalIncidents}
              onChange={(e) =>
                onChangeWorkout((p) => ({
                  ...p,
                  execution: { ...p.execution, organizationalIncidents: e.target.value },
                }))
              }
              placeholder="Ej. Lluvia en último bloque, 2 jugadores diferenciados por fatiga..."
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Observaciones post-entrenamiento</label>
            <input
              type="text"
              disabled={!canEdit}
              value={workout.execution.generalObservations}
              onChange={(e) =>
                onChangeWorkout((p) => ({
                  ...p,
                  execution: { ...p.execution, generalObservations: e.target.value },
                }))
              }
              placeholder="Conclusiones metodológicas y próximos ajustes..."
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Exercise-by-Exercise Real Comparison Table */}
      <div
        className={`p-5 ${cardBg}`}
        style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
      >
        <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
          <Activity className="h-4 w-4 text-sky-400" />
          Comparativa Detallada Ejercicio por Ejercicio
        </h4>
        <div className="space-y-2.5">
          {workout.exercises.length === 0 ? (
            <p className={`py-4 text-center text-xs ${mutedCls}`}>
              No hay ejercicios en la sesión para auditar.
            </p>
          ) : (
            workout.exercises.map((slot) => {
              const isCompleted = workout.execution.completedExerciseIds.includes(slot.id);
              const isSkipped = workout.execution.skippedExerciseIds.includes(slot.id);
              const mod = workout.execution.modifiedExerciseNotes[slot.id] || {};
              return (
                <div
                  key={slot.id}
                  className={`grid grid-cols-1 items-center gap-3 rounded-xl border p-3 sm:grid-cols-12 ${subCardBg}`}
                >
                  <div className="sm:col-span-4">
                    <p className="text-xs font-bold">{slot.exerciseName}</p>
                    <p className={`font-mono text-[11px] ${mutedCls}`}>
                      Plan: {slot.sets ?? 3}×{slot.reps || slot.setsReps} {slot.loadKg ? `· ${slot.loadKg}kg` : ''}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:col-span-5">
                    <input
                      type="number"
                      min={0}
                      disabled={!canEdit}
                      value={mod.actualSets ?? ''}
                      placeholder={`Series (${slot.sets ?? 3})`}
                      onChange={(e) =>
                        onChangeWorkout((p) => ({
                          ...p,
                          execution: {
                            ...p.execution,
                            modifiedExerciseNotes: {
                              ...p.execution.modifiedExerciseNotes,
                              [slot.id]: {
                                ...p.execution.modifiedExerciseNotes[slot.id],
                                actualSets: e.target.value === '' ? undefined : Number(e.target.value),
                              },
                            },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={mod.actualReps ?? ''}
                      placeholder={`Reps (${slot.reps || '-'})`}
                      onChange={(e) =>
                        onChangeWorkout((p) => ({
                          ...p,
                          execution: {
                            ...p.execution,
                            modifiedExerciseNotes: {
                              ...p.execution.modifiedExerciseNotes,
                              [slot.id]: {
                                ...p.execution.modifiedExerciseNotes[slot.id],
                                actualReps: e.target.value,
                              },
                            },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                    <input
                      type="number"
                      min={0}
                      disabled={!canEdit}
                      value={mod.actualLoadKg ?? ''}
                      placeholder={`Kg (${slot.loadKg ?? 0})`}
                      onChange={(e) =>
                        onChangeWorkout((p) => ({
                          ...p,
                          execution: {
                            ...p.execution,
                            modifiedExerciseNotes: {
                              ...p.execution.modifiedExerciseNotes,
                              [slot.id]: {
                                ...p.execution.modifiedExerciseNotes[slot.id],
                                actualLoadKg: e.target.value === '' ? undefined : Number(e.target.value),
                              },
                            },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-1.5 sm:col-span-3">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleExerciseExecutionState(slot.id, 'completed')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isDark
                          ? 'border border-white/[0.10] bg-[#121722] text-slate-300 hover:bg-[#182032]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" /> Realizado
                    </button>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleExerciseExecutionState(slot.id, 'skipped')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                        isSkipped
                          ? 'bg-amber-500 text-black'
                          : isDark
                          ? 'border border-white/[0.10] bg-[#121722] text-slate-300 hover:bg-[#182032]'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <SkipForward className="h-3 w-3" /> Omitido
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* =================== MULTI-ROLE & MULTI-LAYOUT PREVIEW MODAL =================== */

interface PreviewModalProps {
  isOpen: boolean;
  isDark: boolean;
  workout: DailyWorkoutLab;
  mediaAssets: PlanningMediaAsset[];
  crestUrl?: string;
  onClose: () => void;
}

export const TrainingLabPreviewModal: React.FC<PreviewModalProps> = ({
  isOpen,
  isDark,
  workout,
  mediaAssets,
  crestUrl,
  onClose,
}) => {
  const [roleView, setRoleView] = useState<'entrenador' | 'pf' | 'deportista'>('entrenador');
  const [layoutMode, setLayoutMode] = useState<
    'completa' | 'resumida' | 'bloques' | 'ejercicios' | 'multimedia'
  >('completa');

  if (!isOpen) return null;

  const attachedMedia = mediaAssets.filter((m) => workout.mediaAssetIds.includes(m.id));
  const attachedDiagrams = workout.diagrams.filter((d) => d.attachedToWorkout && d.previewDataUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div
        className={`flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${
          isDark ? 'border-white/[0.12] bg-[#121722] text-slate-100' : 'border-slate-200/90 bg-white text-slate-900'
        }`}
      >
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 print:hidden ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex items-center gap-2.5">
            <Eye className="h-5 w-5 text-rose-500" />
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                Vista Previa Inteligente de Entrenamiento
              </h3>
              <p className="text-xs text-slate-400">
                Simula la ficha según destinatario y nivel de detalle antes de publicar o imprimir
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={roleView}
              onChange={(e) => setRoleView(e.target.value as typeof roleView)}
              className={`rounded-xl border px-3 py-1.5 text-xs ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200 bg-white'
              }`}
            >
              <option value="entrenador">Vista Entrenador (Completa)</option>
              <option value="pf">Vista Preparador Físico (Cargas/VBT)</option>
              <option value="deportista">Vista Deportista (Clara y Ejecutable)</option>
            </select>
            <select
              value={layoutMode}
              onChange={(e) => setLayoutMode(e.target.value as typeof layoutMode)}
              className={`rounded-xl border px-3 py-1.5 text-xs ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-200 bg-white'
              }`}
            >
              <option value="completa">Vista Completa</option>
              <option value="resumida">Vista Resumida</option>
              <option value="bloques">Vista por Bloques</option>
              <option value="ejercicios">Vista Lista Ejercicios</option>
              <option value="multimedia">Vista Multimedia & Pizarra</option>
            </select>
            <button
              type="button"
              onClick={() => {
                const blockById = new Map(workout.blocks.map((b) => [b.id, b]));
                printUniversalDocument(
                  {
                    fileBaseName: `entrenamiento_${workout.code || workout.id}`,
                    title: `${workout.code ? `${workout.code} · ` : ''}${workout.title || 'Entrenamiento'}`,
                    subtitle: `${workout.sport || 'Deporte'} · ${workout.categoryName || workout.division || ''} · Vista ${roleView}`,
                    institutionName: workout.institutionName,
                    institutionPrimaryColor: '#C83246',
                    institutionLogoUrl: crestUrl,
                    metadata: [
                      { label: 'Fecha / Horario', value: `${workout.dateISO || '-'} (${workout.startTime || ''}-${workout.endTime || ''})` },
                      { label: 'Espacio / Sede', value: workout.venue || '-' },
                      { label: 'Entrenador', value: workout.headCoach || '-' },
                      { label: 'PF / Staff', value: workout.fitnessCoach || '-' },
                      { label: 'Participantes', value: String(workout.participantCount || 0) },
                    ],
                    kpis: [
                      { label: 'Duración', value: `${workout.estimatedDurationMin || 0} min` },
                      { label: 'Intensidad / RPE', value: `${workout.expectedIntensity || '-'} (RPE ${workout.targetRpe || '-'})` },
                      { label: 'Carga AU', value: String(workout.loadAu || 0) },
                    ],
                    columns: [
                      { key: 'block', label: 'Bloque', width: 18 },
                      { key: 'exercise', label: 'Ejercicio', width: 28 },
                      { key: 'sets', label: 'Series', width: 8 },
                      { key: 'reps', label: 'Reps / Tiempo', width: 14 },
                      ...(roleView !== 'deportista'
                        ? [
                            { key: 'loadKg', label: 'Carga (kg)', width: 11 },
                            { key: 'restSec', label: 'Pausa (s)', width: 9 },
                          ]
                        : []),
                      { key: 'rpe', label: 'RPE', width: 7 },
                      { key: 'cues', label: 'Indicaciones', width: 28 },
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
                      workout.mainObjective
                        ? `Objetivo principal: ${workout.mainObjective}`
                        : 'Confirmar objetivo principal.',
                      ...(workout.materials.length > 0
                        ? [
                            `Materiales: ${workout.materials
                              .map((m) => `${m.name} (${m.quantity} ${m.unit})`)
                              .join(', ')}`,
                          ]
                        : []),
                    ],
                    notes: workout.generalObservations || '',
                    signatureLabels: ['Director Técnico', 'Preparador Físico', 'Fecha y Sello'],
                  },
                  { orientation: 'landscape', includeChecklist: true, includeSignatures: true }
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-500 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimir
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl p-2 transition ${isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'}`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Rendered Preview Sheet */}
        <div className="overflow-y-auto p-6 space-y-5">
          <div className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
            <div className="flex items-center gap-4">
              {crestUrl && (
                <img
                  src={crestUrl}
                  alt={workout.institutionName}
                  className={`h-14 w-14 rounded-xl border object-cover ${isDark ? 'border-white/[0.10]' : 'border-slate-200'}`}
                />
              )}
              <div>
                <p className="font-mono text-xs font-bold text-rose-500">
                  {workout.institutionName} · {workout.code} · {workout.mdTag}
                </p>
                <h2 className="font-display text-xl font-extrabold">{workout.title || 'Sesión de Entrenamiento'}</h2>
                <p className="text-xs text-slate-400">
                  {workout.sport} · {workout.teamName} ({workout.division}) · {workout.dateISO} ({workout.startTime} - {workout.endTime}) · {workout.venue}
                </p>
              </div>
            </div>
            <div className="text-right font-mono text-xs tabular-nums">
              <p>Duración: <strong>{workout.estimatedDurationMin} min</strong></p>
              <p>Intensidad: <strong>{workout.expectedIntensity} (RPE {workout.targetRpe}/10)</strong></p>
              {roleView !== 'deportista' && <p>Carga estimada: <strong>{workout.loadAu} AU</strong></p>}
            </div>
          </div>

          {layoutMode !== 'multimedia' && (
            <div className={`rounded-xl border p-4 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-500">Objetivo Principal</p>
              <p className="mt-1 text-sm font-medium">{workout.mainObjective}</p>
              {workout.secondaryObjectives.length > 0 && layoutMode === 'completa' && (
                <p className="mt-1 text-xs text-slate-400">
                  Secundarios: {workout.secondaryObjectives.join(' · ')}
                </p>
              )}
            </div>
          )}

          {(layoutMode === 'completa' || layoutMode === 'bloques' || layoutMode === 'resumida') && (
            <div className="space-y-3">
              {workout.blocks.map((blk) => {
                const exs = workout.exercises.filter((e) => e.blockId === blk.id);
                return (
                  <div
                    key={blk.id}
                    className={`rounded-xl border p-4 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: blk.color }} />
                        <h4 className="font-display font-bold">{blk.name}</h4>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-rose-500">{blk.durationMin} min</span>
                    </div>
                    {layoutMode !== 'resumida' && (
                      <p className="mt-1 text-xs text-slate-400">{blk.objective || blk.description}</p>
                    )}
                    <div className="mt-2 space-y-1.5">
                      {exs.map((ex, i) => (
                        <div
                          key={ex.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                            isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200/90 bg-white'
                          }`}
                        >
                          <div>
                            <span className="font-bold">{i + 1}. {ex.exerciseName}</span>
                            {roleView === 'entrenador' && ex.technicalCues && (
                              <span className="ml-2 text-slate-400">— {ex.technicalCues}</span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] tabular-nums">
                            {ex.sets ?? 3}×{ex.reps || ex.setsReps}
                            {roleView === 'pf' && ex.loadKg ? ` · ${ex.loadKg}kg (${ex.loadPct || '-'}%)` : ''}
                            {roleView === 'pf' && ex.rir !== undefined ? ` · RIR ${ex.rir}` : ''}
                            {` · Desc ${ex.restBetweenSetsSec ?? 60}s`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {layoutMode === 'ejercicios' && (
            <div className="space-y-2">
              {workout.exercises.map((ex, idx) => (
                <div
                  key={ex.id}
                  className={`flex items-center justify-between rounded-xl border p-3 text-xs ${
                    isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="font-bold">{idx + 1}. {ex.exerciseName}</p>
                    <p className="text-slate-400">{ex.technicalCues || ex.notes}</p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-rose-500">
                    {ex.sets ?? 3}×{ex.reps || '-'} · RPE {ex.intensityRpe}
                  </span>
                </div>
              ))}
            </div>
          )}

          {(layoutMode === 'completa' || layoutMode === 'multimedia') &&
            (attachedDiagrams.length > 0 || attachedMedia.length > 0) && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-500">
                  Pizarra Táctica & Multimedia Vinculada
                </h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {attachedDiagrams.map((d) => (
                    <div key={d.id} className={`overflow-hidden rounded-xl border p-2 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/90'}`}>
                      <img src={d.previewDataUrl} alt={d.title} className="w-full rounded-lg" />
                      <p className="mt-1 text-xs font-bold">{d.title} ({d.surface})</p>
                    </div>
                  ))}
                  {attachedMedia.map((m) => (
                    <div key={m.id} className={`rounded-xl border p-3 text-xs ${isDark ? 'border-white/[0.08]' : 'border-slate-200/90'}`}>
                      <p className="font-mono text-[10px] text-rose-500">{m.mediaType.toUpperCase()}</p>
                      <p className="font-bold">{m.title}</p>
                      <p className="text-slate-400">{m.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {layoutMode === 'completa' && workout.materials.length > 0 && (
            <div className="text-xs">
              <p className="font-bold uppercase tracking-wider text-slate-400">Materiales Requeridos</p>
              <p className="mt-1">
                {workout.materials.map((m) => `${m.quantity} ${m.unit} de ${m.name}`).join(' · ')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
