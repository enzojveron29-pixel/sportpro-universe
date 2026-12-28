import React, { useMemo, useState } from 'react';
import { History, Pencil, Plus, Power, Search, Trash2, TrendingUp, Users } from 'lucide-react';
import {
  GymHubState,
  GymLevel,
  GymStudent,
  GymStudentStatus,
  todayISO,
  uid,
} from '../../../lib/gymHubStore';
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

export const GymHubStudentsView: React.FC<{
  state: GymHubState;
  canManage: boolean;
  onUpdate: (fn: (prev: GymHubState) => GymHubState) => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
  onOpenStudentProgress: (studentId: string) => void;
}> = ({ state, canManage, onUpdate, onToast, onOpenStudentProgress }) => {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | GymStudentStatus>('all');
  const [filterLevel, setFilterLevel] = useState<'all' | GymLevel>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GymStudent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GymStudent | null>(null);
  const [historyStudent, setHistoryStudent] = useState<GymStudent | null>(null);

  const [fullName, setFullName] = useState('');
  const [dni, setDni] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [goal, setGoal] = useState('');
  const [level, setLevel] = useState<GymLevel>('Principiante');
  const [weightKg, setWeightKg] = useState(70);
  const [heightCm, setHeightCm] = useState(170);
  const [medicalNotes, setMedicalNotes] = useState('');
  const [status, setStatus] = useState<GymStudentStatus>('Activo');
  const [assignedPlanIds, setAssignedPlanIds] = useState<string[]>([]);
  const [assignedRoutineIds, setAssignedRoutineIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.students.filter((s) => {
      if (filterStatus !== 'all' && s.status !== filterStatus) return false;
      if (filterLevel !== 'all' && s.level !== filterLevel) return false;
      if (
        q &&
        !`${s.fullName} ${s.dni} ${s.email} ${s.goal}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.students, search, filterStatus, filterLevel]);

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setDni('');
    setEmail('');
    setPhone('');
    setBirthDate('');
    setGoal('');
    setLevel('Principiante');
    setWeightKg(70);
    setHeightCm(170);
    setMedicalNotes('');
    setStatus('Activo');
    setAssignedPlanIds([]);
    setAssignedRoutineIds([]);
    setModalOpen(true);
  };

  const openEdit = (stu: GymStudent) => {
    setEditing(stu);
    setFullName(stu.fullName);
    setDni(stu.dni);
    setEmail(stu.email);
    setPhone(stu.phone);
    setBirthDate(stu.birthDate);
    setGoal(stu.goal);
    setLevel(stu.level);
    setWeightKg(stu.weightKg);
    setHeightCm(stu.heightCm);
    setMedicalNotes(stu.medicalNotes);
    setStatus(stu.status);
    setAssignedPlanIds([...stu.assignedPlanIds]);
    setAssignedRoutineIds([...stu.assignedRoutineIds]);
    setModalOpen(true);
  };

  const toggleId = (list: string[], id: string, setter: (v: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleToggleActive = (stu: GymStudent) => {
    const nextStatus: GymStudentStatus = stu.status === 'Activo' ? 'Inactivo' : 'Activo';
    onUpdate((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === stu.id ? { ...s, status: nextStatus } : s)),
    }));
    onToast(`${stu.fullName} ahora está ${nextStatus}.`);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanDni = dni.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      onToast('El nombre y apellido del alumno son obligatorios.', 'error');
      return;
    }
    if (
      cleanDni &&
      state.students.some((s) => s.dni === cleanDni && s.id !== editing?.id)
    ) {
      onToast('Ya existe otro alumno registrado con ese DNI.', 'error');
      return;
    }
    if (
      cleanEmail &&
      state.students.some(
        (s) => s.email.toLowerCase() === cleanEmail && s.id !== editing?.id
      )
    ) {
      onToast('Ya existe otro alumno registrado con ese correo electrónico.', 'error');
      return;
    }

    const id = editing?.id ?? uid('stu');
    const record: GymStudent = {
      id,
      fullName: cleanName,
      dni: cleanDni,
      email: cleanEmail,
      phone: phone.trim(),
      birthDate,
      goal: goal.trim(),
      level,
      weightKg: Math.max(0, weightKg),
      heightCm: Math.max(0, heightCm),
      medicalNotes: medicalNotes.trim(),
      status,
      joinedAtISO: editing?.joinedAtISO ?? todayISO(),
      assignedPlanIds,
      assignedRoutineIds,
    };

    onUpdate((prev) => ({
      ...prev,
      students: editing
        ? prev.students.map((s) => (s.id === id ? record : s))
        : [record, ...prev.students],
      plans: prev.plans.map((p) => {
        const shouldHave = assignedPlanIds.includes(p.id);
        const has = p.assignedStudentIds.includes(id);
        if (shouldHave && !has) return { ...p, assignedStudentIds: [...p.assignedStudentIds, id] };
        if (!shouldHave && has) {
          return { ...p, assignedStudentIds: p.assignedStudentIds.filter((x) => x !== id) };
        }
        return p;
      }),
      routines: prev.routines.map((r) => {
        const shouldHave = assignedRoutineIds.includes(r.id);
        const has = r.assignedStudentIds.includes(id);
        if (shouldHave && !has) return { ...r, assignedStudentIds: [...r.assignedStudentIds, id] };
        if (!shouldHave && has) {
          return { ...r, assignedStudentIds: r.assignedStudentIds.filter((x) => x !== id) };
        }
        return r;
      }),
    }));

    onToast(editing ? 'Datos del alumno actualizados.' : 'Alumno registrado correctamente.');
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    onUpdate((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== targetId),
      plans: prev.plans.map((p) => ({
        ...p,
        assignedStudentIds: p.assignedStudentIds.filter((x) => x !== targetId),
      })),
      routines: prev.routines.map((r) => ({
        ...r,
        assignedStudentIds: r.assignedStudentIds.filter((x) => x !== targetId),
      })),
    }));
    onToast(`Alumno "${deleteTarget.fullName}" eliminado.`);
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
            placeholder="Buscar alumno por nombre, DNI o meta..."
            className={`${gymInputCls} pl-9`}
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'all' | GymStudentStatus)}
          className={`${gymInputCls} w-auto`}
        >
          <option value="all">Todos</option>
          <option value="Activo">Activos</option>
          <option value="Inactivo">Inactivos</option>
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
            <span>Registrar Alumno</span>
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <GymEmptyState
          icon={<Users className="w-6 h-6" />}
          title="No hay alumnos registrados"
          description="Agrega alumnos para asignarles rutinas, planificaciones y seguir su evolución."
          actionLabel={canManage ? 'Registrar Alumno' : undefined}
          onAction={canManage ? openCreate : undefined}
        />
      ) : (
        <div className="sp-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--sp-border)] text-left text-[11px] uppercase tracking-wide text-[var(--sp-text-muted)]">
                <th className="px-4 py-3">Alumno</th>
                <th className="px-4 py-3">Nivel</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Objetivo</th>
                <th className="px-4 py-3">Asignaciones</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sp-border)]">
              {filtered.map((stu) => {
                const prgCount = state.progress.filter((p) => p.studentId === stu.id).length;
                const wlogCount = (state.workoutLogs ?? []).filter(
                  (w) => w.studentId === stu.id
                ).length;
                return (
                  <tr key={stu.id} className="hover:bg-slate-500/5">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{stu.fullName}</p>
                      <p className="text-[11px] text-[var(--sp-text-muted)]">
                        {stu.dni ? `DNI ${stu.dni}` : ''}
                        {stu.dni && stu.email ? ' · ' : ''}
                        {stu.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <GymLevelBadge level={stu.level} />
                    </td>
                    <td className="px-4 py-3">
                      <GymStatusBadge
                        label={stu.status}
                        tone={stu.status === 'Activo' ? 'green' : 'slate'}
                      />
                    </td>
                    <td className="px-4 py-3 max-w-[200px] truncate text-[var(--sp-text-muted)]">
                      {stu.goal || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--sp-text-muted)] whitespace-nowrap">
                      {stu.assignedPlanIds.length} plan(es) · {stu.assignedRoutineIds.length} rut. ·{' '}
                      {prgCount} prog. · {wlogCount} entr.
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setHistoryStudent(stu)}
                          title="Ver historial de entrenamientos en vivo"
                          className="p-1.5 rounded-lg text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenStudentProgress(stu.id)}
                          title="Ver progreso del alumno"
                          className="p-1.5 rounded-lg text-cyan-500 hover:bg-cyan-500/10 cursor-pointer"
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                        </button>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(stu)}
                              title={stu.status === 'Activo' ? 'Desactivar' : 'Activar'}
                              className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-500/10 cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(stu)}
                              title="Editar"
                              className="p-1.5 rounded-lg hover:bg-slate-500/15 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(stu)}
                              title="Eliminar"
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <GymModalShell
          title={editing ? 'Editar Alumno' : 'Registrar Alumno'}
          subtitle="Ficha personal, deportiva y asignación de planes/rutinas."
          onClose={() => setModalOpen(false)}
          wide
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={gymLabelCls}>Nombre y apellido *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej: Sofía Pereyra"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>DNI</label>
                <input
                  type="text"
                  value={dni}
                  onChange={(e) => setDni(e.target.value)}
                  placeholder="Sin puntos"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Correo electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alumno@correo.com"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Teléfono</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="11-..."
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Fecha de nacimiento</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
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
                <label className={gymLabelCls}>Estado</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as GymStudentStatus)}
                  className={gymInputCls}
                >
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={gymLabelCls}>Peso (kg)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className={gymInputCls}
                  />
                </div>
                <div>
                  <label className={gymLabelCls}>Altura (cm)</label>
                  <input
                    type="number"
                    min={0}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className={gymInputCls}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className={gymLabelCls}>Objetivo deportivo</label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Ej: Ganancia muscular, pérdida de grasa, fuerza..."
                className={gymInputCls}
              />
            </div>

            <div>
              <label className={gymLabelCls}>Observaciones médicas / apto físico</label>
              <textarea
                rows={2}
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                placeholder="Apto vigente, lesiones previas, restricciones..."
                className={gymInputCls}
              />
            </div>

            {state.plans.length > 0 && (
              <div className="space-y-1.5">
                <label className={gymLabelCls}>Planificaciones asignadas</label>
                <div className="flex flex-wrap gap-1.5">
                  {state.plans.map((p) => {
                    const active = assignedPlanIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleId(assignedPlanIds, p.id, setAssignedPlanIds)}
                        className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                          active
                            ? 'bg-[var(--sp-accent)] text-white border-transparent font-semibold'
                            : 'border-[var(--sp-border)] hover:border-[var(--sp-accent)]'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {state.routines.length > 0 && (
              <div className="space-y-1.5">
                <label className={gymLabelCls}>Rutinas asignadas</label>
                <div className="flex flex-wrap gap-1.5">
                  {state.routines.map((r) => {
                    const active = assignedRoutineIds.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleId(assignedRoutineIds, r.id, setAssignedRoutineIds)}
                        className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                          active
                            ? 'bg-[var(--sp-accent)] text-white border-transparent font-semibold'
                            : 'border-[var(--sp-border)] hover:border-[var(--sp-accent)]'
                        }`}
                      >
                        {r.name}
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
                {editing ? 'Guardar Cambios' : 'Registrar Alumno'}
              </button>
            </div>
          </form>
        </GymModalShell>
      )}

      {deleteTarget && (
        <GymConfirmDeleteModal
          title="Eliminar alumno"
          description={`¿Seguro que deseas eliminar a "${deleteTarget.fullName}"?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
      {historyStudent && (
        <GymModalShell
          title={`Historial de entrenamientos · ${historyStudent.fullName}`}
          subtitle="Sesiones completadas mediante el Modo Entrenamiento en Vivo"
          onClose={() => setHistoryStudent(null)}
          wide
        >
          {(() => {
            const logs = (state.workoutLogs ?? []).filter(
              (w) => w.studentId === historyStudent.id
            );
            if (logs.length === 0) {
              return (
                <p className="text-xs text-[var(--sp-text-muted)] py-8 text-center">
                  Este alumno aún no tiene entrenamientos guardados en vivo. Inicia una rutina o planificación y selecciona a este alumno.
                </p>
              );
            }
            return (
              <div className="space-y-3">
                {logs.map((w) => (
                  <div key={w.id} className="sp-card-sub p-3.5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-sm">
                          {w.routineName || w.planName || 'Entrenamiento'}
                        </p>
                        <p className="text-[11px] text-[var(--sp-text-muted)]">
                          {formatDateEs(w.finishedAtISO.slice(0, 10))} ·{' '}
                          {Math.max(1, Math.round(w.durationSec / 60))} min
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
                          {w.setsCompleted}/{w.setsTotal} series
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500">
                          {w.totalRepsPerformed} reps
                        </span>
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-500">
                          Máx {w.maxWeightKg > 0 ? `${w.maxWeightKg} kg` : 'BW'}
                        </span>
                      </div>
                    </div>
                    {w.notes && (
                      <p className="text-[11px] text-[var(--sp-text-muted)] italic">{w.notes}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {w.exercises.map((ex) => (
                        <span
                          key={ex.key}
                          className="px-2 py-0.5 rounded border border-[var(--sp-border)] text-[10px]"
                        >
                          {ex.exerciseName}:{' '}
                          {ex.skipped
                            ? 'Omitido'
                            : `${ex.sets.filter((s) => s.completed).length}/${ex.sets.length}s`}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </GymModalShell>
      )}
    </div>
  );
};
