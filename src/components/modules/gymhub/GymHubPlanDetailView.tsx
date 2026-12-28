import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Copy,
  Dumbbell,
  Layers,
  Maximize2,
  Pencil,
  Play,
  Timer,
  Users,
  Weight,
} from 'lucide-react';
import type { MediaAttachment } from '../../../lib/mediaUtils';
import type { GymHubState, GymPlan, GymRoutine } from '../../../lib/gymHubStore';
import { MediaLightboxModal } from '../../MediaAttachmentUploader';
import { GymLevelBadge, GymStatusBadge, formatDateEs } from './GymHubShared';
import {
  GymFullscreenExerciseEntry,
  GymHubExerciseFullscreenModal,
  GymRoutineFullscreenModal,
} from './GymHubExerciseFullscreenModal';

function dedupeMedia(lists: Array<MediaAttachment[] | undefined>): MediaAttachment[] {
  const seen = new Set<string>();
  const out: MediaAttachment[] = [];
  for (const list of lists) {
    if (!list) continue;
    for (const m of list) {
      const key = m.dataUrl || m.id;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(m);
    }
  }
  return out;
}

const MediaThumbnailBox: React.FC<{
  media: MediaAttachment[];
  alt: string;
  heightClass?: string;
  onClick?: () => void;
}> = ({ media, alt, heightClass = 'h-40', onClick }) => {
  const primary = media[0];
  return (
    <div
      onClick={onClick}
      className={`relative w-full ${heightClass} rounded-xl overflow-hidden bg-slate-900/90 border border-[var(--sp-border)] group ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {primary ? (
        primary.kind === 'video' ? (
          <div className="w-full h-full flex items-center justify-center relative bg-black">
            {primary.dataUrl ? (
              <video
                src={primary.dataUrl}
                muted
                loop
                playsInline
                className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
              />
            ) : null}
            <div className="w-10 h-10 rounded-full bg-black/70 border border-white/25 text-white flex items-center justify-center absolute">
              <Play className="w-4 h-4 ml-0.5" />
            </div>
          </div>
        ) : (
          <img
            src={primary.dataUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        )
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-400 bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950/60">
          <Dumbbell className="w-8 h-8 text-rose-400/70" />
          <span className="text-[10px] font-medium opacity-75">Sin multimedia</span>
        </div>
      )}

      {primary && (
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 border border-white/15 text-[9px] font-mono font-bold text-white uppercase">
          {primary.kind === 'gif' ? 'GIF' : primary.kind === 'video' ? 'VIDEO' : 'FOTO'}
          {media.length > 1 ? ` · +${media.length - 1}` : ''}
        </span>
      )}

      {onClick && (
        <span className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-slate-950/80 border border-white/20 text-[10px] font-semibold text-white inline-flex items-center gap-1 opacity-90 group-hover:opacity-100 group-hover:bg-rose-600 transition">
          <Maximize2 className="w-3 h-3" />
          <span>Pantalla completa</span>
        </span>
      )}
    </div>
  );
};

export const GymHubPlanDetailView: React.FC<{
  plan: GymPlan;
  state: GymHubState;
  canManage: boolean;
  onBack: () => void;
  onEdit: (plan: GymPlan) => void;
  onDuplicate: (plan: GymPlan) => void;
  onStartWorkout: (dayName?: string) => void;
  onStartRoutineWorkout: (routine: GymRoutine, dayName?: string) => void;
}> = ({
  plan,
  state,
  canManage,
  onBack,
  onEdit,
  onDuplicate,
  onStartWorkout,
  onStartRoutineWorkout,
}) => {
  const [sectionTab, setSectionTab] = useState<'all' | 'routines' | 'exercises'>('all');
  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [fullscreenIdx, setFullscreenIdx] = useState<number | null>(null);
  const [fullscreenRoutine, setFullscreenRoutine] = useState<{
    routine: GymRoutine;
    media: MediaAttachment[];
  } | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<MediaAttachment | null>(null);

  const category = state.categories.find((c) => c.id === plan.categoryId);
  const statusTone =
    plan.status === 'Activa' ? 'green' : plan.status === 'Borrador' ? 'amber' : 'slate';

  const linkedRoutines = useMemo(
    () =>
      plan.routineIds
        .map((id) => state.routines.find((r) => r.id === id))
        .filter((r): r is GymRoutine => Boolean(r)),
    [plan.routineIds, state.routines]
  );

  const assignedStudents = useMemo(
    () =>
      plan.assignedStudentIds
        .map((id) => state.students.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [plan.assignedStudentIds, state.students]
  );

  const allEntries = useMemo<GymFullscreenExerciseEntry[]>(() => {
    const list: GymFullscreenExerciseEntry[] = [];
    for (const day of plan.days) {
      for (const it of day.items) {
        const ex = state.exercises.find((e) => e.id === it.exerciseId);
        const cat = ex ? state.categories.find((c) => c.id === ex.categoryId) : category;
        list.push({
          key: `${day.id}_${it.id}`,
          dayName: day.dayName,
          dayFocus: day.focus,
          item: it,
          exercise: ex,
          category: cat,
          media: dedupeMedia([it.media, ex?.media]),
        });
      }
    }
    return list;
  }, [plan.days, state.exercises, state.categories, category]);

  const dayNames = useMemo(() => {
    const set = new Set<string>();
    for (const d of plan.days) set.add(d.dayName);
    return Array.from(set);
  }, [plan.days]);

  const visibleDays = useMemo(
    () =>
      selectedDay === 'all'
        ? plan.days
        : plan.days.filter((d) => d.dayName === selectedDay),
    [plan.days, selectedDay]
  );

  const openEntryFullscreen = (key: string) => {
    const idx = allEntries.findIndex((e) => e.key === key);
    if (idx >= 0) setFullscreenIdx(idx);
  };

  const getRoutineMedia = (rut: GymRoutine): MediaAttachment[] => {
    const exerciseMedias = rut.days.flatMap((d) =>
      d.items.flatMap((it) => {
        const ex = state.exercises.find((e) => e.id === it.exerciseId);
        return [it.media, ex?.media];
      })
    );
    return dedupeMedia([rut.media, ...exerciseMedias]);
  };

  const planMedia = plan.media ?? [];

  return (
    <div className="space-y-4">
      {/* Header & Actions */}
      <div className="sp-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a Planificaciones</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <button
                type="button"
                onClick={() => onStartWorkout(selectedDay === 'all' ? undefined : selectedDay)}
                disabled={allEntries.length === 0}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>INICIAR ENTRENAMIENTO</span>
              </button>
            )}

            {canManage && (
              <>
                <button
                  type="button"
                  onClick={() => onDuplicate(plan)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(plan)}
                  className="px-3.5 py-1.5 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Editar Plan / Importar Media</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg sm:text-xl font-bold">{plan.name}</h2>
              <GymStatusBadge label={plan.status} tone={statusTone} />
              <GymLevelBadge level={plan.level} />
            </div>
            <p className="text-xs text-[var(--sp-text-muted)]">
              {category?.name ?? 'Sin categoría'} · {plan.durationWeeks} semanas · Inicio{' '}
              {formatDateEs(plan.startDate)}
            </p>
            {plan.objective && (
              <p className="text-xs sm:text-sm">
                <strong className="text-[var(--sp-text-muted)] font-semibold">Objetivo: </strong>
                {plan.objective}
              </p>
            )}
            {plan.description && (
              <p className="text-xs text-[var(--sp-text-muted)] leading-relaxed">
                {plan.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 shrink-0 min-w-[240px]">
            <div className="sp-card-sub p-2.5 text-center">
              <div className="font-mono text-lg font-bold">{linkedRoutines.length}</div>
              <div className="text-[10px] text-[var(--sp-text-muted)]">Rutinas</div>
            </div>
            <div className="sp-card-sub p-2.5 text-center">
              <div className="font-mono text-lg font-bold">{allEntries.length}</div>
              <div className="text-[10px] text-[var(--sp-text-muted)]">Ejercicios</div>
            </div>
            <div className="sp-card-sub p-2.5 text-center">
              <div className="font-mono text-lg font-bold">{assignedStudents.length}</div>
              <div className="text-[10px] text-[var(--sp-text-muted)]">Alumnos</div>
            </div>
          </div>
        </div>

        {/* Assigned students chips */}
        {assignedStudents.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 text-[var(--sp-text-muted)] font-semibold mr-1">
              <Users className="w-3.5 h-3.5" />
              Asignado a:
            </span>
            {assignedStudents.map((s) => (
              <span
                key={s.id}
                className="px-2 py-0.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] font-medium"
              >
                {s.fullName}
              </span>
            ))}
          </div>
        )}

        {/* Plan cover / imported media gallery */}
        {planMedia.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[var(--sp-border)]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sp-text-muted)]">
              Multimedia de la planificación ({planMedia.length})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {planMedia.map((item) => (
                <MediaThumbnailBox
                  key={item.id}
                  media={[item]}
                  alt={item.name || plan.name}
                  heightClass="h-28"
                  onClick={() => setLightboxMedia(item)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Section / Day Filter Bar */}
      <div className="sp-card p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['all', 'Todo el plan'],
            ['routines', `Rutinas (${linkedRoutines.length})`],
            ['exercises', `Ejercicios (${allEntries.length})`],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSectionTab(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
                sectionTab === key
                  ? 'bg-[var(--sp-accent)] text-white'
                  : 'border border-[var(--sp-border)] hover:border-[var(--sp-accent)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {sectionTab !== 'routines' && dayNames.length > 1 && (
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedDay('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                selectedDay === 'all'
                  ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900'
                  : 'border border-[var(--sp-border)] text-[var(--sp-text-muted)]'
              }`}
            >
              Todos los días
            </button>
            {dayNames.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  selectedDay === d
                    ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900'
                    : 'border border-[var(--sp-border)] text-[var(--sp-text-muted)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Linked Routines Cards */}
      {(sectionTab === 'all' || sectionTab === 'routines') && linkedRoutines.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet-500" />
            Rutinas vinculadas ({linkedRoutines.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {linkedRoutines.map((rut) => {
              const rMedia = getRoutineMedia(rut);
              const totalEx = rut.days.reduce((acc, d) => acc + d.items.length, 0);
              return (
                <div
                  key={rut.id}
                  className="sp-card p-3.5 flex flex-col gap-3 hover:border-[var(--sp-accent)] transition"
                >
                  <MediaThumbnailBox
                    media={rMedia}
                    alt={rut.name}
                    heightClass="h-36"
                    onClick={() => setFullscreenRoutine({ routine: rut, media: rMedia })}
                  />
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-sm font-bold leading-snug">{rut.name}</h4>
                      <GymLevelBadge level={rut.level} />
                    </div>
                    <p className="text-xs text-[var(--sp-text-muted)] line-clamp-2">
                      {rut.description || 'Rutina vinculada a esta planificación.'}
                    </p>
                    <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[var(--sp-text-muted)]">
                      <span>{rut.days.length} día(s)</span>
                      <span>· {totalEx} ejercicio(s)</span>
                      {rut.isTemplate && <span>· Plantilla</span>}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartRoutineWorkout(rut)}
                      disabled={totalEx === 0}
                      className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Iniciar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullscreenRoutine({ routine: rut, media: rMedia })}
                      className="py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Ver completa</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Exercises Cards grouped by Day */}
      {(sectionTab === 'all' || sectionTab === 'exercises') && (
        <div className="space-y-5">
          {visibleDays.length === 0 ? (
            <div className="sp-card p-8 text-center space-y-2">
              <Dumbbell className="w-8 h-8 mx-auto text-[var(--sp-text-muted)] opacity-60" />
              <p className="text-sm font-semibold">Esta planificación aún no tiene ejercicios</p>
              <p className="text-xs text-[var(--sp-text-muted)]">
                Edita el plan para agregar días, ejercicios o importar una rutina con sus imágenes, videos y GIF.
              </p>
            </div>
          ) : (
            visibleDays.map((day) => (
              <div key={day.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--sp-accent)] text-white text-xs font-bold">
                      {day.dayName}
                    </span>
                    <h3 className="font-display text-sm font-bold">
                      {day.focus || 'Sesión de entrenamiento'}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[var(--sp-text-muted)]">
                      {day.items.length} ejercicio{day.items.length === 1 ? '' : 's'}
                    </span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => onStartWorkout(day.dayName)}
                        disabled={day.items.length === 0}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Iniciar {day.dayName}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {day.items.map((it) => {
                    const key = `${day.id}_${it.id}`;
                    const ex = state.exercises.find((e) => e.id === it.exerciseId);
                    const mergedMedia = dedupeMedia([it.media, ex?.media]);
                    return (
                      <div
                        key={it.id}
                        className="sp-card p-3.5 flex flex-col gap-3 hover:border-[var(--sp-accent)] transition"
                      >
                        <MediaThumbnailBox
                          media={mergedMedia}
                          alt={ex?.name ?? 'Ejercicio'}
                          heightClass="h-44"
                          onClick={() => openEntryFullscreen(key)}
                        />

                        <div className="space-y-2 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-display text-sm font-bold leading-snug">
                                {ex?.name ?? 'Ejercicio eliminado'}
                              </h4>
                              <p className="text-[11px] text-[var(--sp-text-muted)]">
                                {ex?.muscleGroup ?? 'General'}
                                {ex?.exerciseType ? ` · ${ex.exerciseType}` : ''}
                              </p>
                            </div>
                            {ex && <GymLevelBadge level={ex.difficulty} />}
                          </div>

                          {/* Prescription stats */}
                          <div className="grid grid-cols-4 gap-1.5 text-center">
                            <div className="sp-card-sub px-1.5 py-1.5">
                              <div className="text-[9px] text-[var(--sp-text-muted)]">Series</div>
                              <div className="font-mono text-xs font-bold">{it.sets}</div>
                            </div>
                            <div className="sp-card-sub px-1.5 py-1.5">
                              <div className="text-[9px] text-[var(--sp-text-muted)]">Reps</div>
                              <div className="font-mono text-xs font-bold truncate">{it.reps || '—'}</div>
                            </div>
                            <div className="sp-card-sub px-1.5 py-1.5">
                              <div className="text-[9px] text-[var(--sp-text-muted)] inline-flex items-center gap-0.5">
                                <Weight className="w-2.5 h-2.5" />kg
                              </div>
                              <div className="font-mono text-xs font-bold">
                                {it.weightKg > 0 ? it.weightKg : 'BW'}
                              </div>
                            </div>
                            <div className="sp-card-sub px-1.5 py-1.5">
                              <div className="text-[9px] text-[var(--sp-text-muted)] inline-flex items-center gap-0.5">
                                <Timer className="w-2.5 h-2.5" />Desc
                              </div>
                              <div className="font-mono text-xs font-bold">{it.restSec}s</div>
                            </div>
                          </div>

                          {(it.durationLabel || it.tempo) && (
                            <div className="flex flex-wrap gap-2 text-[10px] font-mono text-[var(--sp-text-muted)]">
                              {it.durationLabel && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {it.durationLabel}
                                </span>
                              )}
                              {it.tempo && <span>Tempo: {it.tempo}</span>}
                            </div>
                          )}

                          <p className="text-xs text-[var(--sp-text-muted)] line-clamp-2">
                            {it.notes || ex?.description || 'Sin observaciones técnicas.'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openEntryFullscreen(key)}
                          className="w-full py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110 transition"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Ver en pantalla completa</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Fullscreen Exercise Modal */}
      {fullscreenIdx !== null && (
        <GymHubExerciseFullscreenModal
          entries={allEntries}
          activeIndex={fullscreenIdx}
          onChangeIndex={setFullscreenIdx}
          onClose={() => setFullscreenIdx(null)}
        />
      )}

      {/* Fullscreen Routine Modal */}
      {fullscreenRoutine && (
        <GymRoutineFullscreenModal
          routine={fullscreenRoutine.routine}
          media={fullscreenRoutine.media}
          exercises={state.exercises}
          onClose={() => setFullscreenRoutine(null)}
          onOpenExercise={(exerciseId) => {
            const idx = allEntries.findIndex((e) => e.item.exerciseId === exerciseId);
            if (idx >= 0) {
              setFullscreenRoutine(null);
              setFullscreenIdx(idx);
            }
          }}
        />
      )}

      {/* Lightbox for Plan Cover Media */}
      {lightboxMedia && (
        <MediaLightboxModal item={lightboxMedia} onClose={() => setLightboxMedia(null)} />
      )}
    </div>
  );
};
