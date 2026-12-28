import React, { useState } from 'react';
import { Film, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import {
  GYM_WEEKDAYS,
  GymDayBlock,
  GymExercise,
  GymPrescriptionItem,
  uid,
} from '../../../lib/gymHubStore';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { gymInputCls, gymLabelCls } from './GymHubShared';

export const GymHubDayBuilder: React.FC<{
  days: GymDayBlock[];
  exercises: GymExercise[];
  isDark?: boolean;
  onChange: (next: GymDayBlock[]) => void;
}> = ({ days, exercises, isDark = true, onChange }) => {
  const [openMediaItemId, setOpenMediaItemId] = useState<string | null>(null);

  const addDay = () => {
    const used = new Set(days.map((d) => d.dayName));
    const nextWeekday = GYM_WEEKDAYS.find((d) => !used.has(d)) ?? GYM_WEEKDAYS[0];
    onChange([
      ...days,
      { id: uid('day'), dayName: nextWeekday, focus: '', items: [] },
    ]);
  };

  const updateDay = (dayId: string, patch: Partial<GymDayBlock>) => {
    onChange(days.map((d) => (d.id === dayId ? { ...d, ...patch } : d)));
  };

  const removeDay = (dayId: string) => {
    onChange(days.filter((d) => d.id !== dayId));
  };

  const addExerciseItem = (dayId: string) => {
    const defaultEx = exercises[0]?.id ?? '';
    const item: GymPrescriptionItem = {
      id: uid('it'),
      exerciseId: defaultEx,
      sets: 3,
      reps: '10',
      weightKg: 0,
      restSec: 90,
      durationLabel: '',
      tempo: '',
      notes: '',
      media: [],
    };
    onChange(
      days.map((d) => (d.id === dayId ? { ...d, items: [...d.items, item] } : d))
    );
  };

  const updateItem = (dayId: string, itemId: string, patch: Partial<GymPrescriptionItem>) => {
    onChange(
      days.map((d) =>
        d.id === dayId
          ? {
              ...d,
              items: d.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
            }
          : d
      )
    );
  };

  const removeItem = (dayId: string, itemId: string) => {
    if (openMediaItemId === itemId) setOpenMediaItemId(null);
    onChange(
      days.map((d) =>
        d.id === dayId ? { ...d, items: d.items.filter((it) => it.id !== itemId) } : d
      )
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[var(--sp-text)]">
          Distribución por días de la semana
        </span>
        <button
          type="button"
          onClick={addDay}
          className="px-3 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Agregar Día</span>
        </button>
      </div>

      {days.length === 0 ? (
        <p className="text-xs text-[var(--sp-text-muted)] px-4 py-5 rounded-xl border border-dashed border-[var(--sp-border-strong)] bg-[var(--sp-surface)] text-center leading-relaxed">
          Agrega al menos un día para asociar ejercicios, series, repeticiones, peso, tiempo, descansos y archivos multimedia.
        </p>
      ) : (
        <div className="space-y-3">
          {days.map((day) => (
            <div key={day.id} className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={day.dayName}
                  onChange={(e) => updateDay(day.id, { dayName: e.target.value })}
                  className={`${gymInputCls} w-36 font-semibold`}
                >
                  {GYM_WEEKDAYS.map((wd) => (
                    <option key={wd} value={wd}>
                      {wd}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={day.focus}
                  onChange={(e) => updateDay(day.id, { focus: e.target.value })}
                  placeholder="Enfoque del día (ej: Tren superior / Fuerza)"
                  className={`${gymInputCls} flex-1 min-w-[160px]`}
                />
                <button
                  type="button"
                  onClick={() => addExerciseItem(day.id)}
                  disabled={exercises.length === 0}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--sp-accent)] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3 h-3" />
                  <span>Ejercicio</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeDay(day.id)}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  title="Quitar día"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {day.items.length === 0 ? (
                <p className="text-[11px] text-[var(--sp-text-muted)]">
                  Sin ejercicios todavía. Pulsa <strong>+ Ejercicio</strong> para agregar desde la biblioteca.
                </p>
              ) : (
                <div className="space-y-2">
                  {day.items.map((it) => {
                    const ex = exercises.find((e) => e.id === it.exerciseId);
                    const itemMediaCount = it.media?.length ?? 0;
                    const libMediaCount = ex?.media?.length ?? 0;
                    const mediaOpen = openMediaItemId === it.id;

                    return (
                      <div
                        key={it.id}
                        className="rounded-xl border border-[var(--sp-border)] p-2.5 space-y-2"
                      >
                        <div className="grid grid-cols-12 gap-2 items-end">
                          <div className="col-span-12 sm:col-span-4">
                            <label className={gymLabelCls}>Ejercicio</label>
                            <select
                              value={it.exerciseId}
                              onChange={(e) =>
                                updateItem(day.id, it.id, { exerciseId: e.target.value })
                              }
                              className={gymInputCls}
                            >
                              {exercises.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="col-span-3 sm:col-span-2">
                            <label className={gymLabelCls}>Series</label>
                            <input
                              type="number"
                              min={1}
                              value={it.sets}
                              onChange={(e) =>
                                updateItem(day.id, it.id, {
                                  sets: Math.max(1, Number(e.target.value)),
                                })
                              }
                              className={gymInputCls}
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-2">
                            <label className={gymLabelCls}>Reps</label>
                            <input
                              type="text"
                              value={it.reps}
                              onChange={(e) => updateItem(day.id, it.id, { reps: e.target.value })}
                              placeholder="8-12"
                              className={gymInputCls}
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-2">
                            <label className={gymLabelCls}>Peso (kg)</label>
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              value={it.weightKg}
                              onChange={(e) =>
                                updateItem(day.id, it.id, {
                                  weightKg: Math.max(0, Number(e.target.value)),
                                })
                              }
                              className={gymInputCls}
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-2 flex items-end gap-1">
                            <div className="flex-1 min-w-0">
                              <label className={gymLabelCls}>Desc.(s)</label>
                              <input
                                type="number"
                                min={0}
                                step={15}
                                value={it.restSec}
                                onChange={(e) =>
                                  updateItem(day.id, it.id, {
                                    restSec: Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className={gymInputCls}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(day.id, it.id)}
                              className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                              title="Quitar ejercicio"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-12 gap-2 items-end">
                          <div className="col-span-6 sm:col-span-3">
                            <label className={gymLabelCls}>Tiempo / Duración</label>
                            <input
                              type="text"
                              value={it.durationLabel ?? ''}
                              onChange={(e) =>
                                updateItem(day.id, it.id, { durationLabel: e.target.value })
                              }
                              placeholder="Ej: 45 seg / 10 min"
                              className={gymInputCls}
                            />
                          </div>
                          <div className="col-span-6 sm:col-span-3">
                            <label className={gymLabelCls}>Cadencia / Tempo</label>
                            <input
                              type="text"
                              value={it.tempo ?? ''}
                              onChange={(e) => updateItem(day.id, it.id, { tempo: e.target.value })}
                              placeholder="Ej: 3-1-1-0"
                              className={gymInputCls}
                            />
                          </div>
                          <div className="col-span-12 sm:col-span-6 flex items-end gap-2">
                            <div className="flex-1 min-w-0">
                              <label className={gymLabelCls}>Observaciones técnicas</label>
                              <input
                                type="text"
                                value={it.notes}
                                onChange={(e) =>
                                  updateItem(day.id, it.id, { notes: e.target.value })
                                }
                                placeholder="RIR, postura, ejecución..."
                                className={gymInputCls}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMediaItemId(mediaOpen ? null : it.id)
                              }
                              className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap transition ${
                                mediaOpen || itemMediaCount > 0
                                  ? 'border-[var(--sp-accent)] bg-[var(--sp-accent-soft)] text-[var(--sp-accent)]'
                                  : 'border-[var(--sp-border)] hover:border-[var(--sp-accent)]'
                              }`}
                              title="Importar imagen, video o GIF para este ejercicio"
                            >
                              {itemMediaCount > 0 ? (
                                <Film className="w-3.5 h-3.5" />
                              ) : (
                                <ImageIcon className="w-3.5 h-3.5" />
                              )}
                              <span>
                                Media{itemMediaCount > 0 ? ` (${itemMediaCount})` : ''}
                              </span>
                            </button>
                          </div>
                        </div>

                        {libMediaCount > 0 && !mediaOpen && (
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
                            Este ejercicio ya tiene {libMediaCount} archivo(s) en la Biblioteca (se mostrarán automáticamente en el plan).
                          </p>
                        )}

                        {mediaOpen && (
                          <MediaAttachmentUploader
                            attachments={it.media ?? []}
                            onChange={(nextMedia) =>
                              updateItem(day.id, it.id, { media: nextMedia })
                            }
                            label="Imágenes, videos o GIF de este ejercicio en el plan"
                            compact
                            maxItems={6}
                            isDark={isDark}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
