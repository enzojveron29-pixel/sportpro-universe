import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  GymCalendarSession,
  GymHubState,
  GymSessionStatus,
  todayISO,
  uid,
} from '../../../lib/gymHubStore';
import {
  GymConfirmDeleteModal,
  GymModalShell,
  GymStatusBadge,
  formatDateEs,
  gymInputCls,
  gymLabelCls,
} from './GymHubShared';

type CalendarViewMode = 'day' | 'week' | 'month';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function startOfWeekMonday(d: Date): Date {
  const res = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = res.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  res.setDate(res.getDate() + diff);
  return res;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const SHORT_DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const GymHubCalendarView: React.FC<{
  state: GymHubState;
  canManage: boolean;
  onUpdate: (fn: (prev: GymHubState) => GymHubState) => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
}> = ({ state, canManage, onUpdate, onToast }) => {
  const [mode, setMode] = useState<CalendarViewMode>('week');
  const [cursorISO, setCursorISO] = useState(todayISO());
  const [filterStatus, setFilterStatus] = useState<'all' | GymSessionStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GymCalendarSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GymCalendarSession | null>(null);

  const [title, setTitle] = useState('');
  const [studentId, setStudentId] = useState(state.students[0]?.id ?? '');
  const [routineId, setRoutineId] = useState('');
  const [planId, setPlanId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('09:00');
  const [durationMin, setDurationMin] = useState(60);
  const [status, setStatus] = useState<GymSessionStatus>('Programada');
  const [notes, setNotes] = useState('');

  const cursorDate = useMemo(() => parseIsoDate(cursorISO), [cursorISO]);

  const filteredSessions = useMemo(
    () =>
      state.sessions.filter((s) => filterStatus === 'all' || s.status === filterStatus),
    [state.sessions, filterStatus]
  );

  const sessionsByDate = useMemo(() => {
    const map: Record<string, GymCalendarSession[]> = {};
    for (const s of filteredSessions) {
      if (!map[s.date]) map[s.date] = [];
      map[s.date].push(s);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.time.localeCompare(b.time));
    }
    return map;
  }, [filteredSessions]);

  const shiftCursor = (dir: -1 | 1) => {
    const d = new Date(cursorDate);
    if (mode === 'day') d.setDate(d.getDate() + dir);
    else if (mode === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir);
    setCursorISO(toIsoDate(d));
  };

  const openCreate = (presetDate?: string) => {
    setEditing(null);
    setTitle('');
    setStudentId(state.students[0]?.id ?? '');
    setRoutineId('');
    setPlanId('');
    setDate(presetDate || cursorISO);
    setTime('09:00');
    setDurationMin(60);
    setStatus('Programada');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (session: GymCalendarSession) => {
    setEditing(session);
    setTitle(session.title);
    setStudentId(session.studentId);
    setRoutineId(session.routineId ?? '');
    setPlanId(session.planId ?? '');
    setDate(session.date);
    setTime(session.time);
    setDurationMin(session.durationMin);
    setStatus(session.status);
    setNotes(session.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onToast('Ingresa un título para la sesión.', 'error');
      return;
    }
    if (!studentId) {
      onToast('Selecciona un alumno.', 'error');
      return;
    }
    const payload: GymCalendarSession = {
      id: editing ? editing.id : uid('ses'),
      title: title.trim(),
      studentId,
      routineId: routineId || undefined,
      planId: planId || undefined,
      date,
      time,
      durationMin: Math.max(10, Math.min(240, Number(durationMin) || 60)),
      status,
      notes: notes.trim(),
    };
    onUpdate((prev) => ({
      ...prev,
      sessions: editing
        ? prev.sessions.map((s) => (s.id === editing.id ? payload : s))
        : [...prev.sessions, payload],
    }));
    onToast(editing ? 'Sesión actualizada.' : 'Sesión programada en el calendario.');
    setModalOpen(false);
  };

  const quickStatus = (session: GymCalendarSession, nextStatus: GymSessionStatus) => {
    onUpdate((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === session.id ? { ...s, status: nextStatus } : s
      ),
    }));
    onToast(`Sesión marcada como ${nextStatus}.`);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    onUpdate((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== deleteTarget.id),
    }));
    onToast('Sesión eliminada.');
    setDeleteTarget(null);
  };

  const studentName = (id: string) =>
    state.students.find((s) => s.id === id)?.fullName ?? 'Alumno';
  const routineName = (id?: string) =>
    id ? state.routines.find((r) => r.id === id)?.name : undefined;
  const planName = (id?: string) =>
    id ? state.plans.find((p) => p.id === id)?.name : undefined;

  const toneForStatus = (s: GymSessionStatus): 'blue' | 'green' | 'rose' =>
    s === 'Completada' ? 'green' : s === 'Cancelada' ? 'rose' : 'blue';

  const weekDays = useMemo(() => {
    const start = startOfWeekMonday(cursorDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { iso: toIsoDate(d), label: SHORT_DAYS[i], dayNum: d.getDate(), dateObj: d };
    });
  }, [cursorDate]);

  const monthCells = useMemo(() => {
    const first = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
    const start = startOfWeekMonday(first);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        iso: toIsoDate(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === cursorDate.getMonth(),
      };
    });
  }, [cursorDate]);

  const headerTitle = useMemo(() => {
    if (mode === 'day') return formatDateEs(cursorISO);
    if (mode === 'week') {
      return `${formatDateEs(weekDays[0].iso)} – ${formatDateEs(weekDays[6].iso)}`;
    }
    return `${MONTH_NAMES[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;
  }, [mode, cursorISO, weekDays, cursorDate]);

  const renderSessionCard = (ses: GymCalendarSession, compact = false) => (
    <div
      key={ses.id}
      className={`rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] ${
        compact ? 'p-2' : 'p-3'
      } space-y-1.5`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-mono text-[10px] font-bold text-[var(--sp-accent)] inline-flex items-center gap-0.5">
              <Clock className="w-3 h-3" />
              {ses.time}
            </span>
            <GymStatusBadge label={ses.status} tone={toneForStatus(ses.status)} />
          </div>
          <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-bold mt-1 leading-snug`}>
            {ses.title}
          </p>
          <p className="text-[10px] text-[var(--sp-text-muted)]">
            {studentName(ses.studentId)} · {ses.durationMin} min
          </p>
        </div>
      </div>
      {!compact && (ses.routineId || ses.planId || ses.notes) && (
        <div className="text-[11px] text-[var(--sp-text-muted)] space-y-0.5">
          {routineName(ses.routineId) && <p>Rutina: {routineName(ses.routineId)}</p>}
          {planName(ses.planId) && <p>Plan: {planName(ses.planId)}</p>}
          {ses.notes && <p className="italic">{ses.notes}</p>}
        </div>
      )}
      {canManage && (
        <div className="flex flex-wrap items-center gap-1 pt-1">
          {ses.status !== 'Completada' && (
            <button
              type="button"
              onClick={() => quickStatus(ses, 'Completada')}
              className="p-1 rounded-lg border border-[var(--sp-border)] hover:border-emerald-500 hover:text-emerald-500 cursor-pointer"
              title="Marcar completada"
            >
              <CheckCircle2 className="w-3 h-3" />
            </button>
          )}
          {ses.status !== 'Cancelada' && (
            <button
              type="button"
              onClick={() => quickStatus(ses, 'Cancelada')}
              className="p-1 rounded-lg border border-[var(--sp-border)] hover:border-amber-500 hover:text-amber-500 cursor-pointer"
              title="Marcar cancelada"
            >
              <XCircle className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openEdit(ses)}
            className="p-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] cursor-pointer"
            title="Editar"
          >
            <Pencil className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(ses)}
            className="p-1 rounded-lg border border-[var(--sp-border)] hover:border-rose-500 hover:text-rose-500 cursor-pointer"
            title="Eliminar"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );

  const today = todayISO();

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="sp-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--sp-border)] overflow-hidden">
            {([
              ['day', 'Día'],
              ['week', 'Semana'],
              ['month', 'Mes'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  mode === key
                    ? 'bg-[var(--sp-accent)] text-white'
                    : 'hover:bg-slate-500/10 text-[var(--sp-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftCursor(-1)}
              className="p-1.5 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] cursor-pointer"
              aria-label="Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorISO(today)}
              className="px-2.5 py-1.5 rounded-xl border border-[var(--sp-border)] text-xs font-semibold hover:border-[var(--sp-accent)] cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => shiftCursor(1)}
              className="p-1.5 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] cursor-pointer"
              aria-label="Siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="font-display text-sm font-bold ml-1">{headerTitle}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | GymSessionStatus)}
            className="px-3 py-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] text-xs outline-none"
          >
            <option value="all">Todos los estados</option>
            <option value="Programada">Programada</option>
            <option value="Completada">Completada</option>
            <option value="Cancelada">Cancelada</option>
          </select>
          {canManage && (
            <button
              type="button"
              onClick={() => openCreate()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Programar sesión
            </button>
          )}
        </div>
      </div>

      {/* Day View */}
      {mode === 'day' && (
        <div className="sp-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[var(--sp-accent)]" />
              Sesiones del {formatDateEs(cursorISO)}
            </h4>
            <span className="text-xs text-[var(--sp-text-muted)]">
              {(sessionsByDate[cursorISO] ?? []).length} sesión(es)
            </span>
          </div>
          {(sessionsByDate[cursorISO] ?? []).length === 0 ? (
            <p className="text-xs text-[var(--sp-text-muted)] py-6 text-center">
              No hay entrenamientos programados para este día.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(sessionsByDate[cursorISO] ?? []).map((ses) => renderSessionCard(ses))}
            </div>
          )}
        </div>
      )}

      {/* Week View */}
      {mode === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
          {weekDays.map((day) => {
            const list = sessionsByDate[day.iso] ?? [];
            const isToday = day.iso === today;
            return (
              <div
                key={day.iso}
                className={`sp-card p-3 flex flex-col gap-2 min-h-[210px] ${
                  isToday ? 'ring-2 ring-[var(--sp-accent)]/60' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-1.5">
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-[var(--sp-text-muted)]">
                      {day.label}
                    </span>
                    <div
                      className={`font-mono text-sm font-bold ${
                        isToday ? 'text-[var(--sp-accent)]' : ''
                      }`}
                    >
                      {day.dayNum}
                    </div>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => openCreate(day.iso)}
                      className="p-1 rounded-lg text-[var(--sp-text-muted)] hover:bg-slate-500/15 hover:text-[var(--sp-accent)] cursor-pointer"
                      title={`Agregar sesión el ${formatDateEs(day.iso)}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="space-y-2 flex-1">
                  {list.length === 0 ? (
                    <p className="text-[10px] text-[var(--sp-text-muted)] pt-3 text-center">Libre</p>
                  ) : (
                    list.map((ses) => renderSessionCard(ses, true))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Month View */}
      {mode === 'month' && (
        <div className="sp-card p-3 overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-7 gap-1 mb-1">
              {SHORT_DAYS.map((d) => (
                <div
                  key={d}
                  className="text-center text-[10px] font-bold uppercase text-[var(--sp-text-muted)] py-1"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell) => {
                const list = sessionsByDate[cell.iso] ?? [];
                const isToday = cell.iso === today;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      setCursorISO(cell.iso);
                      setMode('day');
                    }}
                    className={`min-h-[82px] rounded-xl border p-1.5 text-left flex flex-col gap-1 transition cursor-pointer ${
                      isToday
                        ? 'border-[var(--sp-accent)] bg-[var(--sp-accent-soft)]'
                        : 'border-[var(--sp-border)] hover:border-[var(--sp-accent)]/60'
                    } ${cell.inMonth ? '' : 'opacity-45'}`}
                  >
                    <span className="font-mono text-[11px] font-bold">{cell.dayNum}</span>
                    <div className="space-y-0.5 w-full">
                      {list.slice(0, 2).map((s) => (
                        <div
                          key={s.id}
                          className={`truncate rounded px-1 py-0.5 text-[9px] font-semibold ${
                            s.status === 'Completada'
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                              : s.status === 'Cancelada'
                              ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                              : 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                          }`}
                        >
                          {s.time} {s.title}
                        </div>
                      ))}
                      {list.length > 2 && (
                        <div className="text-[9px] font-semibold text-[var(--sp-text-muted)] px-1">
                          +{list.length - 2} más
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <GymModalShell
          title={editing ? 'Editar sesión' : 'Programar sesión'}
          subtitle="Asocia la sesión a un alumno, rutina o planificación"
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={gymLabelCls}>Título de la sesión *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Pierna & Core · Martín"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Alumno *</label>
                <select
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className={gymInputCls}
                >
                  <option value="">Seleccionar alumno...</option>
                  {state.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={gymLabelCls}>Estado</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as GymSessionStatus)}
                  className={gymInputCls}
                >
                  <option value="Programada">Programada</option>
                  <option value="Completada">Completada</option>
                  <option value="Cancelada">Cancelada</option>
                </select>
              </div>
              <div>
                <label className={gymLabelCls}>Fecha *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={gymInputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={gymLabelCls}>Hora</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={gymInputCls}
                  />
                </div>
                <div>
                  <label className={gymLabelCls}>Minutos</label>
                  <input
                    type="number"
                    min={10}
                    max={240}
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className={gymInputCls}
                  />
                </div>
              </div>
              <div>
                <label className={gymLabelCls}>Rutina vinculada</label>
                <select
                  value={routineId}
                  onChange={(e) => setRoutineId(e.target.value)}
                  className={gymInputCls}
                >
                  <option value="">Ninguna</option>
                  {state.routines.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={gymLabelCls}>Planificación vinculada</label>
                <select
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  className={gymInputCls}
                >
                  <option value="">Ninguna</option>
                  {state.plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={gymLabelCls}>Observaciones</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Indicaciones previas, foco técnico o materiales..."
                  className={gymInputCls}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--sp-border)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--sp-border)] text-xs font-semibold cursor-pointer hover:bg-slate-500/10"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold cursor-pointer hover:brightness-110"
              >
                {editing ? 'Guardar cambios' : 'Programar sesión'}
              </button>
            </div>
          </form>
        </GymModalShell>
      )}

      {deleteTarget && (
        <GymConfirmDeleteModal
          title="Eliminar sesión del calendario"
          description={`¿Deseas eliminar "${deleteTarget.title}" programada para el ${formatDateEs(deleteTarget.date)} a las ${deleteTarget.time}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};
