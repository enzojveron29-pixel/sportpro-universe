import React, { useMemo, useState } from 'react';
import { Copy, Layers, Pencil, Play, Plus, Search, Star, Trash2 } from 'lucide-react';
import type { MediaAttachment } from '../../../lib/mediaUtils';
import {
  GymDayBlock,
  GymHubState,
  GymLevel,
  GymRoutine,
  uid,
} from '../../../lib/gymHubStore';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { GymHubDayBuilder } from './GymHubDayBuilder';
import {
  GymConfirmDeleteModal,
  GymEmptyState,
  GymLevelBadge,
  GymModalShell,
  GymStatusBadge,
  gymInputCls,
  gymLabelCls,
} from './GymHubShared';

export const GymHubRoutinesView: React.FC<{
  state: GymHubState;
  canManage: boolean;
  isDark: boolean;
  onUpdate: (fn: (prev: GymHubState) => GymHubState) => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
  onStartWorkout: (routine: GymRoutine, dayName?: string) => void;
}> = ({ state, canManage, isDark, onUpdate, onToast, onStartWorkout }) => {
  const [search, setSearch] = useState('');
  const [filterTemplate, setFilterTemplate] = useState<'all' | 'templates' | 'assigned'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GymRoutine | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GymRoutine | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(state.categories[0]?.id ?? '');
  const [level, setLevel] = useState<GymLevel>('Intermedio');
  const [isTemplate, setIsTemplate] = useState(false);
  const [days, setDays] = useState<GymDayBlock[]>([]);
  const [assignedStudentIds, setAssignedStudentIds] = useState<string[]>([]);
  const [media, setMedia] = useState<MediaAttachment[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.routines.filter((r) => {
      if (filterTemplate === 'templates' && !r.isTemplate) return false;
      if (filterTemplate === 'assigned' && r.assignedStudentIds.length === 0) return false;
      if (q && !`${r.name} ${r.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.routines, search, filterTemplate]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setCategoryId(state.categories[0]?.id ?? '');
    setLevel('Intermedio');
    setIsTemplate(false);
    setDays([]);
    setAssignedStudentIds([]);
    setMedia([]);
    setModalOpen(true);
  };

  const openEdit = (r: GymRoutine) => {
    setEditing(r);
    setName(r.name);
    setDescription(r.description);
    setCategoryId(r.categoryId);
    setLevel(r.level);
    setIsTemplate(r.isTemplate);
    setDays(
      r.days.map((d) => ({
        ...d,
        items: d.items.map((it) => ({
          ...it,
          media: it.media ? [...it.media] : [],
        })),
      }))
    );
    setAssignedStudentIds([...r.assignedStudentIds]);
    setMedia(r.media ? [...r.media] : []);
    setModalOpen(true);
  };

  const handleDuplicate = (r: GymRoutine) => {
    const copy: GymRoutine = {
      ...r,
      id: uid('rut'),
      name: `${r.name} (Copia)`,
      days: r.days.map((d) => ({
        ...d,
        id: uid('day'),
        items: d.items.map((it) => ({
          ...it,
          id: uid('it'),
          media: it.media ? [...it.media] : [],
        })),
      })),
      media: r.media ? [...r.media] : [],
      assignedStudentIds: [],
      createdAtISO: new Date().toISOString().slice(0, 10),
    };
    onUpdate((prev) => ({ ...prev, routines: [copy, ...prev.routines] }));
    onToast(`Rutina "${r.name}" duplicada.`);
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
      onToast('El nombre de la rutina es obligatorio.', 'error');
      return;
    }
    const id = editing?.id ?? uid('rut');
    const record: GymRoutine = {
      id,
      name: cleanName,
      description: description.trim(),
      categoryId,
      level,
      isTemplate,
      days,
      assignedStudentIds,
      media,
      createdAtISO: editing?.createdAtISO ?? new Date().toISOString().slice(0, 10),
    };

    onUpdate((prev) => {
      const nextRoutines = editing
        ? prev.routines.map((r) => (r.id === id ? record : r))
        : [record, ...prev.routines];
      // Sync assignment on students bidirectionally
      const nextStudents = prev.students.map((stu) => {
        const shouldHave = assignedStudentIds.includes(stu.id);
        const currentlyHas = stu.assignedRoutineIds.includes(id);
        if (shouldHave && !currentlyHas) {
          return { ...stu, assignedRoutineIds: [...stu.assignedRoutineIds, id] };
        }
        if (!shouldHave && currentlyHas) {
          return { ...stu, assignedRoutineIds: stu.assignedRoutineIds.filter((x) => x !== id) };
        }
        return stu;
      });
      return { ...prev, routines: nextRoutines, students: nextStudents };
    });

    onToast(editing ? 'Rutina actualizada.' : 'Rutina creada y vinculada.');
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    onUpdate((prev) => ({
      ...prev,
      routines: prev.routines.filter((r) => r.id !== targetId),
      students: prev.students.map((stu) => ({
        ...stu,
        assignedRoutineIds: stu.assignedRoutineIds.filter((x) => x !== targetId),
      })),
    }));
    onToast(`Rutina "${deleteTarget.name}" eliminada.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="sp-card p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar rutinas..."
            className={`${gymInputCls} pl-9`}
          />
        </div>
        <select
          value={filterTemplate}
          onChange={(e) => setFilterTemplate(e.target.value as 'all' | 'templates' | 'assigned')}
          className={`${gymInputCls} w-auto`}
        >
          <option value="all">Todas</option>
          <option value="templates">Solo Plantillas</option>
          <option value="assigned">Asignadas a Alumnos</option>
        </select>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva Rutina</span>
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <GymEmptyState
          icon={<Layers className="w-6 h-6" />}
          title="Sin rutinas para mostrar"
          description="Crea rutinas organizadas por día usando ejercicios de la biblioteca y guárdalas como plantillas."
          actionLabel={canManage ? 'Crear Rutina' : undefined}
          onAction={canManage ? openCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((r) => {
            const cat = state.categories.find((c) => c.id === r.categoryId);
            const totalEx = r.days.reduce((sum, d) => sum + d.items.length, 0);
            return (
              <div key={r.id} className="sp-card p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-display text-sm font-bold">{r.name}</h4>
                        {r.isTemplate && (
                          <GymStatusBadge label="Plantilla" tone="amber" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--sp-text-muted)]">
                        {cat?.name ?? 'Sin categoría'} · {r.days.length} días · {totalEx} ejercicios ·{' '}
                        {r.assignedStudentIds.length} alumno(s)
                      </p>
                    </div>
                    <GymLevelBadge level={r.level} />
                  </div>
                  <p className="text-xs text-[var(--sp-text-muted)]">
                    {r.description || 'Sin descripción.'}
                  </p>
                  {r.days.length > 0 && (
                    <div className="space-y-1.5">
                      {r.days.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-lg border border-[var(--sp-border)] px-3 py-1.5 text-[11px] flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold truncate">
                            {d.dayName}
                            {d.focus ? ` · ${d.focus}` : ''}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--sp-text-muted)] shrink-0">
                            {d.items.length} ej.
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--sp-border)] flex flex-wrap items-center justify-between gap-1.5">
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => onStartWorkout(r)}
                      disabled={totalEx === 0}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>INICIAR ENTRENAMIENTO</span>
                    </button>
                  )}

                  {canManage && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(r)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Duplicar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(r)}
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

      {modalOpen && (
        <GymModalShell
          title={editing ? 'Editar Rutina' : 'Nueva Rutina'}
          subtitle="Organiza ejercicios por día, guarda como plantilla o asígnala a alumnos."
          onClose={() => setModalOpen(false)}
          wide
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={gymLabelCls}>Nombre de la rutina *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Push / Pull / Legs Hipertrofia"
                  className={gymInputCls}
                />
              </div>
              <div>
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
              <div>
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
              <div className="sm:col-span-2 flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTemplate}
                    onChange={(e) => setIsTemplate(e.target.checked)}
                    className="accent-rose-600"
                  />
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  <span>Guardar como plantilla reutilizable</span>
                </label>
              </div>
            </div>

            <div>
              <label className={gymLabelCls}>Descripción</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Objetivo y recomendaciones generales..."
                className={gymInputCls}
              />
            </div>

            <MediaAttachmentUploader
              attachments={media}
              onChange={setMedia}
              label="Imágenes, videos o GIF de la rutina"
              maxItems={6}
              isDark={isDark}
            />

            <GymHubDayBuilder
              days={days}
              exercises={state.exercises}
              isDark={isDark}
              onChange={setDays}
            />

            {state.students.length > 0 && (
              <div className="space-y-1.5">
                <label className={gymLabelCls}>Asignar a alumnos</label>
                <div className="flex flex-wrap gap-1.5">
                  {state.students.map((stu) => {
                    const active = assignedStudentIds.includes(stu.id);
                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => toggleStudent(stu.id)}
                        className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                          active
                            ? 'bg-[var(--sp-accent)] text-white border-transparent font-semibold'
                            : 'border-[var(--sp-border)] hover:border-[var(--sp-accent)]'
                        }`}
                      >
                        {stu.fullName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--sp-border)] text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold cursor-pointer"
              >
                {editing ? 'Guardar Cambios' : 'Crear Rutina'}
              </button>
            </div>
          </form>
        </GymModalShell>
      )}

      {deleteTarget && (
        <GymConfirmDeleteModal
          title="Eliminar rutina"
          description={`¿Seguro que deseas eliminar la rutina "${deleteTarget.name}"? También se desvinculará de los alumnos asignados.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};
