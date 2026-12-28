import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Copy,
  Download,
  Eye,
  Film,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { MediaAttachment } from '../../../lib/mediaUtils';
import {
  GymDayBlock,
  GymHubState,
  GymLevel,
  GymPlan,
  GymPlanStatus,
  GymRoutine,
  todayISO,
  uid,
} from '../../../lib/gymHubStore';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { GymHubDayBuilder } from './GymHubDayBuilder';
import { GymHubPlanDetailView } from './GymHubPlanDetailView';
import {
  GymConfirmDeleteModal,
  GymEmptyState,
  GymLevelBadge,
  GymModalShell,
  GymStatusBadge,
  formatDateEs,
  gymInputCls,
  gymLabelCls,
} from './GymHubShared';

function getPlanPreviewMedia(plan: GymPlan, state: GymHubState): {
  primary?: MediaAttachment;
  total: number;
} {
  const list: MediaAttachment[] = [...(plan.media ?? [])];
  for (const day of plan.days) {
    for (const it of day.items) {
      if (it.media?.length) list.push(...it.media);
      const ex = state.exercises.find((e) => e.id === it.exerciseId);
      if (ex?.media?.length) list.push(...ex.media);
    }
  }
  const seen = new Set<string>();
  const unique = list.filter((m) => {
    const key = m.dataUrl || m.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { primary: unique[0], total: unique.length };
}

export const GymHubPlansView: React.FC<{
  state: GymHubState;
  canManage: boolean;
  isDark: boolean;
  onUpdate: (fn: (prev: GymHubState) => GymHubState) => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
  onStartWorkout: (plan: GymPlan, dayName?: string) => void;
  onStartRoutineWorkout: (routine: GymRoutine, dayName?: string) => void;
}> = ({ state, canManage, isDark, onUpdate, onToast, onStartWorkout, onStartRoutineWorkout }) => {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | GymPlanStatus>('all');
  const [filterLevel, setFilterLevel] = useState<'all' | GymLevel>('all');
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GymPlan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GymPlan | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [objective, setObjective] = useState('');
  const [categoryId, setCategoryId] = useState(state.categories[0]?.id ?? '');
  const [level, setLevel] = useState<GymLevel>('Intermedio');
  const [status, setStatus] = useState<GymPlanStatus>('Activa');
  const [durationWeeks, setDurationWeeks] = useState(6);
  const [startDate, setStartDate] = useState(todayISO());
  const [days, setDays] = useState<GymDayBlock[]>([]);
  const [routineIds, setRoutineIds] = useState<string[]>([]);
  const [assignedStudentIds, setAssignedStudentIds] = useState<string[]>([]);
  const [media, setMedia] = useState<MediaAttachment[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.plans.filter((p) => {
      if (filterStatus !== 'all' && p.status !== filterStatus) return false;
      if (filterLevel !== 'all' && p.level !== filterLevel) return false;
      if (q && !`${p.name} ${p.description} ${p.objective}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.plans, search, filterStatus, filterLevel]);

  const activePlan = useMemo(
    () => (activePlanId ? state.plans.find((p) => p.id === activePlanId) ?? null : null),
    [activePlanId, state.plans]
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setObjective('');
    setCategoryId(state.categories[0]?.id ?? '');
    setLevel('Intermedio');
    setStatus('Activa');
    setDurationWeeks(6);
    setStartDate(todayISO());
    setDays([]);
    setRoutineIds([]);
    setAssignedStudentIds([]);
    setMedia([]);
    setModalOpen(true);
  };

  const openEdit = (p: GymPlan) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description);
    setObjective(p.objective);
    setCategoryId(p.categoryId);
    setLevel(p.level);
    setStatus(p.status);
    setDurationWeeks(p.durationWeeks);
    setStartDate(p.startDate);
    setDays(
      p.days.map((d) => ({
        ...d,
        items: d.items.map((it) => ({
          ...it,
          media: it.media ? [...it.media] : [],
        })),
      }))
    );
    setRoutineIds([...p.routineIds]);
    setAssignedStudentIds([...p.assignedStudentIds]);
    setMedia(p.media ? [...p.media] : []);
    setModalOpen(true);
  };

  const handleDuplicate = (p: GymPlan) => {
    const copy: GymPlan = {
      ...p,
      id: uid('plan'),
      name: `${p.name} (Copia)`,
      status: 'Borrador',
      days: p.days.map((d) => ({
        ...d,
        id: uid('day'),
        items: d.items.map((it) => ({
          ...it,
          id: uid('it'),
          media: it.media ? [...it.media] : [],
        })),
      })),
      media: p.media ? [...p.media] : [],
      assignedStudentIds: [],
      createdAtISO: todayISO(),
    };
    onUpdate((prev) => ({ ...prev, plans: [copy, ...prev.plans] }));
    onToast(`Planificación "${p.name}" duplicada.`);
  };

  const importFromRoutine = (routineId: string) => {
    const rut = state.routines.find((r) => r.id === routineId);
    if (!rut) return;
    const clonedDays = rut.days.map((d) => ({
      ...d,
      id: uid('day'),
      items: d.items.map((it) => ({
        ...it,
        id: uid('it'),
        media: it.media ? [...it.media] : [],
      })),
    }));
    setDays((prev) => [...prev, ...clonedDays]);
    if (!routineIds.includes(routineId)) {
      setRoutineIds((prev) => [...prev, routineId]);
    }
    onToast(`Días importados desde "${rut.name}".`);
  };

  const toggleStudent = (stuId: string) => {
    setAssignedStudentIds((prev) =>
      prev.includes(stuId) ? prev.filter((id) => id !== stuId) : [...prev, stuId]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      onToast('El nombre de la planificación es obligatorio.', 'error');
      return;
    }
    const id = editing?.id ?? uid('plan');
    const record: GymPlan = {
      id,
      name: cleanName,
      description: description.trim(),
      objective: objective.trim(),
      categoryId,
      level,
      status,
      durationWeeks: Math.max(1, durationWeeks),
      startDate,
      days,
      routineIds,
      assignedStudentIds,
      media,
      createdAtISO: editing?.createdAtISO ?? todayISO(),
    };

    onUpdate((prev) => {
      const nextPlans = editing
        ? prev.plans.map((p) => (p.id === id ? record : p))
        : [record, ...prev.plans];
      const nextStudents = prev.students.map((stu) => {
        const shouldHave = assignedStudentIds.includes(stu.id);
        const currentlyHas = stu.assignedPlanIds.includes(id);
        if (shouldHave && !currentlyHas) {
          return { ...stu, assignedPlanIds: [...stu.assignedPlanIds, id] };
        }
        if (!shouldHave && currentlyHas) {
          return { ...stu, assignedPlanIds: stu.assignedPlanIds.filter((x) => x !== id) };
        }
        return stu;
      });
      return { ...prev, plans: nextPlans, students: nextStudents };
    });

    onToast(editing ? 'Planificación actualizada.' : 'Planificación creada.');
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    onUpdate((prev) => ({
      ...prev,
      plans: prev.plans.filter((p) => p.id !== targetId),
      students: prev.students.map((stu) => ({
        ...stu,
        assignedPlanIds: stu.assignedPlanIds.filter((x) => x !== targetId),
      })),
    }));
    if (activePlanId === targetId) setActivePlanId(null);
    onToast(`Planificación "${deleteTarget.name}" eliminada.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      {activePlan ? (
        <GymHubPlanDetailView
          plan={activePlan}
          state={state}
          canManage={canManage}
          onBack={() => setActivePlanId(null)}
          onEdit={openEdit}
          onDuplicate={handleDuplicate}
          onStartWorkout={(dayName) => onStartWorkout(activePlan, dayName)}
          onStartRoutineWorkout={onStartRoutineWorkout}
        />
      ) : (
        <>
          <div className="sp-card p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar planificaciones u objetivos..."
                className={`${gymInputCls} pl-9`}
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | GymPlanStatus)}
              className={`${gymInputCls} w-auto`}
            >
              <option value="all">Todos los estados</option>
              <option value="Activa">Activas</option>
              <option value="Anterior">Anteriores / Historial</option>
              <option value="Borrador">Borradores</option>
            </select>
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value as 'all' | GymLevel)}
              className={`${gymInputCls} w-auto`}
            >
              <option value="all">Todos los niveles</option>
              <option value="Principiante">Principiante</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
            </select>
            {canManage && (
              <button
                type="button"
                onClick={openCreate}
                className="px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Planificación</span>
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <GymEmptyState
              icon={<ClipboardList className="w-6 h-6" />}
              title="No hay planificaciones registradas"
              description="Crea tu primera planificación por nivel, objetivos y días de la semana, importa imágenes, videos o GIF y organiza los ejercicios en tarjetas."
              actionLabel={canManage ? 'Crear Planificación' : undefined}
              onAction={canManage ? openCreate : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filtered.map((p) => {
                const cat = state.categories.find((c) => c.id === p.categoryId);
                const tone =
                  p.status === 'Activa' ? 'green' : p.status === 'Borrador' ? 'amber' : 'slate';
                const totalItems = p.days.reduce((s, d) => s + d.items.length, 0);
                const preview = getPlanPreviewMedia(p, state);
                return (
                  <div
                    key={p.id}
                    className="sp-card overflow-hidden flex flex-col justify-between hover:border-[var(--sp-accent)] transition"
                  >
                    <button
                      type="button"
                      onClick={() => setActivePlanId(p.id)}
                      className="text-left cursor-pointer flex flex-col flex-1 group"
                    >
                      {preview.primary && (
                        <div className="relative h-36 w-full bg-slate-950 overflow-hidden border-b border-[var(--sp-border)]">
                          {preview.primary.kind === 'video' ? (
                            <div className="w-full h-full flex items-center justify-center relative">
                              <video
                                src={preview.primary.dataUrl}
                                muted
                                loop
                                playsInline
                                className="w-full h-full object-cover opacity-80"
                              />
                              <Play className="w-6 h-6 text-white absolute" />
                            </div>
                          ) : (
                            <img
                              src={preview.primary.dataUrl}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          )}
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/80 border border-white/15 text-[10px] font-mono text-white inline-flex items-center gap-1">
                            <Film className="w-3 h-3" />
                            {preview.total}
                          </span>
                        </div>
                      )}

                      <div className="p-4 space-y-2.5 flex-1 w-full">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-display text-sm font-bold group-hover:text-[var(--sp-accent)] transition-colors">
                                {p.name}
                              </h4>
                              <GymStatusBadge label={p.status} tone={tone} />
                            </div>
                            <p className="text-[11px] text-[var(--sp-text-muted)]">
                              {cat?.name ?? 'Sin categoría'} · {p.durationWeeks} semanas · Inicio{' '}
                              {formatDateEs(p.startDate)}
                            </p>
                          </div>
                          <GymLevelBadge level={p.level} />
                        </div>
                        {p.objective && (
                          <p className="text-xs font-medium">
                            <span className="text-[var(--sp-text-muted)] font-normal">Objetivo: </span>
                            {p.objective}
                          </p>
                        )}
                        <p className="text-xs text-[var(--sp-text-muted)] line-clamp-2">
                          {p.description || 'Sin descripción adicional.'}
                        </p>
                        <div className="flex flex-wrap gap-3 text-[11px] font-mono text-[var(--sp-text-muted)]">
                          <span>{p.routineIds.length} rutina(s)</span>
                          <span>{p.days.length} días</span>
                          <span>{totalItems} ejercicios</span>
                          <span>{p.assignedStudentIds.length} alumno(s)</span>
                        </div>
                      </div>
                    </button>

                    <div className="px-4 py-2.5 border-t border-[var(--sp-border)] flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => onStartWorkout(p)}
                            disabled={totalItems === 0}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                            <span>INICIAR ENTRENAMIENTO</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActivePlanId(p.id)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--sp-accent)] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:brightness-110"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver plan</span>
                        </button>
                      </div>

                      {canManage && (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Duplicar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <GymModalShell
          title={editing ? 'Editar Planificación' : 'Nueva Planificación'}
          subtitle="Define objetivos, nivel, multimedia (imágenes, videos, GIF), días, rutinas y alumnos."
          icon={<ClipboardList className="w-4 h-4" />}
          onClose={() => setModalOpen(false)}
          wide
          footer={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[var(--sp-text-muted)] tabular-nums flex flex-wrap items-center gap-2">
                <span>
                  {days.length} {days.length === 1 ? 'día' : 'días'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {days.reduce((sum, d) => sum + d.items.length, 0)} ejercicios
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {assignedStudentIds.length}{' '}
                  {assignedStudentIds.length === 1 ? 'alumno' : 'alumnos'}
                </span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] hover:bg-[var(--sp-surface-3)] text-[var(--sp-text)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  form="gym-plan-form"
                  className="px-5 py-2 rounded-xl bg-[var(--sp-accent)] hover:brightness-110 text-white text-xs font-semibold shadow-sm transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  {editing ? 'Guardar Cambios' : 'Crear Planificación'}
                </button>
              </div>
            </div>
          }
        >
          <form id="gym-plan-form" onSubmit={handleSave} className="space-y-6">
            <section className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-8">
                  <label className={gymLabelCls}>
                    Nombre <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej: Plan Hipertrofia 8 Semanas"
                    className={gymInputCls}
                    autoFocus
                  />
                </div>
                <div className="md:col-span-4">
                  <label className={gymLabelCls}>Nivel</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as GymLevel)}
                    className={gymInputCls}
                  >
                    <option value="Principiante">Principiante</option>
                    <option value="Intermedio">Intermedio</option>
                    <option value="Avanzado">Avanzado</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-12 gap-4">
                <div className="col-span-2 md:col-span-4">
                  <label className={gymLabelCls}>Categoría</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className={gymInputCls}
                  >
                    {state.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2 md:col-span-3">
                  <label className={gymLabelCls}>Estado</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as GymPlanStatus)}
                    className={gymInputCls}
                  >
                    <option value="Activa">Activa</option>
                    <option value="Borrador">Borrador</option>
                    <option value="Anterior">Anterior (Historial)</option>
                  </select>
                </div>
                <div className="col-span-1 md:col-span-2">
                  <label className={gymLabelCls}>Semanas</label>
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={durationWeeks}
                    onChange={(e) => setDurationWeeks(Math.max(1, Number(e.target.value)))}
                    className={`${gymInputCls} tabular-nums`}
                  />
                </div>
                <div className="col-span-1 md:col-span-3">
                  <label className={gymLabelCls}>Inicio</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={`${gymInputCls} tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className={gymLabelCls}>Objetivos</label>
                  <input
                    type="text"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    placeholder="Ej: Aumentar fuerza en básicos y mejorar composición corporal..."
                    className={gymInputCls}
                  />
                </div>
                <div>
                  <label className={gymLabelCls}>Descripción</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detalles de progresión, cargas y consideraciones..."
                    className={`${gymInputCls} resize-y min-h-[76px]`}
                  />
                </div>
              </div>
            </section>

            <section className="pt-5 border-t border-[var(--sp-border)] space-y-4">
              <MediaAttachmentUploader
                attachments={media}
                onChange={setMedia}
                label="Imágenes, videos o GIF de la planificación"
                maxItems={8}
                isDark={isDark}
              />

              {state.routines.length > 0 && (
                <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--sp-text)]">
                    <Download className="w-3.5 h-3.5 text-[var(--sp-accent)] shrink-0" />
                    <span>Incorporar días desde una rutina existente</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {state.routines.map((rut) => (
                      <button
                        key={rut.id}
                        type="button"
                        onClick={() => importFromRoutine(rut.id)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        + {rut.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="pt-5 border-t border-[var(--sp-border)]">
              <GymHubDayBuilder
                days={days}
                exercises={state.exercises}
                isDark={isDark}
                onChange={setDays}
              />
            </section>

            {state.students.length > 0 && (
              <section className="pt-5 border-t border-[var(--sp-border)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[var(--sp-text)]">
                    Asignar a alumnos
                  </label>
                  <span className="text-xs text-[var(--sp-text-muted)] tabular-nums">
                    {assignedStudentIds.length} seleccionado(s)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {state.students.map((stu) => {
                    const active = assignedStudentIds.includes(stu.id);
                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => toggleStudent(stu.id)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--sp-accent)] text-white border-transparent'
                            : 'bg-[var(--sp-surface)] text-[var(--sp-text)] border-[var(--sp-border-strong)] hover:border-[var(--sp-accent)]'
                        }`}
                      >
                        {stu.fullName}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </form>
        </GymModalShell>
      )}

      {deleteTarget && (
        <GymConfirmDeleteModal
          title="Eliminar planificación"
          description={`¿Seguro que deseas eliminar "${deleteTarget.name}"? Se desvinculará de los alumnos asignados.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};
