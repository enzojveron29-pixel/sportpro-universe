import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Pencil, Plus, Trash2, TrendingUp } from 'lucide-react';
import {
  GymHubState,
  GymProgressEntry,
  todayISO,
  uid,
} from '../../../lib/gymHubStore';
import {
  GymConfirmDeleteModal,
  GymEmptyState,
  GymLevelBadge,
  GymModalShell,
  formatDateEs,
  gymInputCls,
  gymLabelCls,
} from './GymHubShared';

export const GymHubProgressView: React.FC<{
  state: GymHubState;
  canManage: boolean;
  isDark: boolean;
  selectedStudentId: string;
  onSelectStudentId: (id: string) => void;
  onUpdate: (fn: (prev: GymHubState) => GymHubState) => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
}> = ({
  state,
  canManage,
  isDark,
  selectedStudentId,
  onSelectStudentId,
  onUpdate,
  onToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GymProgressEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GymProgressEntry | null>(null);

  const [date, setDate] = useState(todayISO());
  const [bodyWeightKg, setBodyWeightKg] = useState(75);
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [armCm, setArmCm] = useState('');
  const [legCm, setLegCm] = useState('');
  const [topLoadKg, setTopLoadKg] = useState(60);
  const [performanceScore, setPerformanceScore] = useState(80);
  const [personalRecord, setPersonalRecord] = useState('');
  const [trainerNotes, setTrainerNotes] = useState('');

  const activeStudent = useMemo(() => {
    if (selectedStudentId) {
      return state.students.find((s) => s.id === selectedStudentId) ?? state.students[0] ?? null;
    }
    return state.students[0] ?? null;
  }, [state.students, selectedStudentId]);

  const entries = useMemo(() => {
    if (!activeStudent) return [];
    return state.progress
      .filter((p) => p.studentId === activeStudent.id)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [state.progress, activeStudent]);

  const chartData = useMemo(
    () =>
      entries.map((e) => ({
        dateLabel: formatDateEs(e.date).slice(0, 5),
        peso: e.bodyWeightKg,
        cargaMax: e.topLoadKg,
        rendimiento: e.performanceScore,
        cintura: e.waistCm ?? null,
      })),
    [entries]
  );

  const latest = entries[entries.length - 1];
  const first = entries[0];
  const weightDelta = latest && first ? Number((latest.bodyWeightKg - first.bodyWeightKg).toFixed(1)) : 0;
  const loadDelta = latest && first ? Number((latest.topLoadKg - first.topLoadKg).toFixed(1)) : 0;

  const openCreate = () => {
    if (!activeStudent) {
      onToast('Primero registra un alumno para cargar su progreso.', 'error');
      return;
    }
    setEditing(null);
    setDate(todayISO());
    setBodyWeightKg(latest?.bodyWeightKg ?? activeStudent.weightKg ?? 70);
    setBodyFatPct(latest?.bodyFatPct !== undefined ? String(latest.bodyFatPct) : '');
    setChestCm(latest?.chestCm !== undefined ? String(latest.chestCm) : '');
    setWaistCm(latest?.waistCm !== undefined ? String(latest.waistCm) : '');
    setArmCm(latest?.armCm !== undefined ? String(latest.armCm) : '');
    setLegCm(latest?.legCm !== undefined ? String(latest.legCm) : '');
    setTopLoadKg(latest?.topLoadKg ?? 40);
    setPerformanceScore(latest?.performanceScore ?? 75);
    setPersonalRecord('');
    setTrainerNotes('');
    setModalOpen(true);
  };

  const openEdit = (entry: GymProgressEntry) => {
    setEditing(entry);
    setDate(entry.date);
    setBodyWeightKg(entry.bodyWeightKg);
    setBodyFatPct(entry.bodyFatPct !== undefined ? String(entry.bodyFatPct) : '');
    setChestCm(entry.chestCm !== undefined ? String(entry.chestCm) : '');
    setWaistCm(entry.waistCm !== undefined ? String(entry.waistCm) : '');
    setArmCm(entry.armCm !== undefined ? String(entry.armCm) : '');
    setLegCm(entry.legCm !== undefined ? String(entry.legCm) : '');
    setTopLoadKg(entry.topLoadKg);
    setPerformanceScore(entry.performanceScore);
    setPersonalRecord(entry.personalRecord);
    setTrainerNotes(entry.trainerNotes);
    setModalOpen(true);
  };

  const parseOptNum = (raw: string): number | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    if (!date) {
      onToast('Selecciona la fecha del control.', 'error');
      return;
    }
    if (!Number.isFinite(bodyWeightKg) || bodyWeightKg <= 0 || bodyWeightKg > 350) {
      onToast('Ingresa un peso corporal válido (1 a 350 kg).', 'error');
      return;
    }
    if (!Number.isFinite(topLoadKg) || topLoadKg < 0) {
      onToast('La carga máxima no puede ser negativa.', 'error');
      return;
    }
    const clampedScore = Math.max(0, Math.min(100, Math.round(performanceScore)));

    const payload: GymProgressEntry = {
      id: editing ? editing.id : uid('prg'),
      studentId: activeStudent.id,
      date,
      bodyWeightKg: Number(bodyWeightKg),
      bodyFatPct: parseOptNum(bodyFatPct),
      chestCm: parseOptNum(chestCm),
      waistCm: parseOptNum(waistCm),
      armCm: parseOptNum(armCm),
      legCm: parseOptNum(legCm),
      topLoadKg: Number(topLoadKg),
      performanceScore: clampedScore,
      personalRecord: personalRecord.trim(),
      trainerNotes: trainerNotes.trim(),
    };

    onUpdate((prev) => {
      const nextProgress = editing
        ? prev.progress.map((p) => (p.id === editing.id ? payload : p))
        : [...prev.progress, payload];
      // Sync student's latest bodyWeightKg when this entry is the most recent
      const studentEntries = nextProgress
        .filter((p) => p.studentId === activeStudent.id)
        .sort((a, b) => a.date.localeCompare(b.date));
      const newest = studentEntries[studentEntries.length - 1];
      const nextStudents = newest
        ? prev.students.map((s) =>
            s.id === activeStudent.id ? { ...s, weightKg: newest.bodyWeightKg } : s
          )
        : prev.students;
      return { ...prev, progress: nextProgress, students: nextStudents };
    });

    onToast(editing ? 'Control actualizado.' : 'Registro de progreso guardado.');
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    onUpdate((prev) => ({
      ...prev,
      progress: prev.progress.filter((p) => p.id !== deleteTarget.id),
    }));
    onToast('Registro de progreso eliminado.');
    setDeleteTarget(null);
  };

  const gridStroke = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(100,116,139,0.18)';
  const tickColor = isDark ? '#94a3b8' : '#475569';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? 'rgba(148,163,184,0.25)' : 'rgba(148,163,184,0.4)',
    borderRadius: 12,
    fontSize: 12,
    color: isDark ? '#f8fafc' : '#0f172a',
  };

  if (state.students.length === 0) {
    return (
      <GymEmptyState
        icon={<TrendingUp className="w-6 h-6" />}
        title="Sin alumnos registrados"
        description="Registra al menos un alumno en el módulo Alumnos para llevar su seguimiento físico y evolución de marcas."
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="sp-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="min-w-[220px]">
            <label className={gymLabelCls}>Alumno seleccionado</label>
            <select
              value={activeStudent?.id ?? ''}
              onChange={(e) => onSelectStudentId(e.target.value)}
              className={gymInputCls}
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.status})
                </option>
              ))}
            </select>
          </div>
          {activeStudent && (
            <div className="pt-4 flex flex-wrap items-center gap-2 text-xs">
              <GymLevelBadge level={activeStudent.level} />
              <span className="text-[var(--sp-text-muted)]">
                Meta: <strong className="text-[var(--sp-text)]">{activeStudent.goal || 'Sin definir'}</strong>
              </span>
            </div>
          )}
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nuevo control
          </button>
        )}
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="sp-card p-4">
          <p className="text-[11px] font-semibold text-[var(--sp-text-muted)]">Último peso corporal</p>
          <p className="font-mono text-xl font-bold mt-1">
            {latest ? `${latest.bodyWeightKg} kg` : '—'}
          </p>
          <p className="text-[10px] text-[var(--sp-text-muted)] mt-0.5">
            {entries.length >= 2
              ? `Variación: ${weightDelta > 0 ? '+' : ''}${weightDelta} kg`
              : 'Sin comparativa aún'}
          </p>
        </div>
        <div className="sp-card p-4">
          <p className="text-[11px] font-semibold text-[var(--sp-text-muted)]">Carga máxima registrada</p>
          <p className="font-mono text-xl font-bold mt-1 text-amber-500">
            {latest ? `${latest.topLoadKg} kg` : '—'}
          </p>
          <p className="text-[10px] text-[var(--sp-text-muted)] mt-0.5">
            {entries.length >= 2
              ? `Progresión: ${loadDelta > 0 ? '+' : ''}${loadDelta} kg`
              : 'Primer registro'}
          </p>
        </div>
        <div className="sp-card p-4">
          <p className="text-[11px] font-semibold text-[var(--sp-text-muted)]">Rendimiento</p>
          <p className="font-mono text-xl font-bold mt-1 text-emerald-500">
            {latest ? `${latest.performanceScore} / 100` : '—'}
          </p>
          <p className="text-[10px] text-[var(--sp-text-muted)] mt-0.5">
            {entries.length} control{entries.length === 1 ? '' : 'es'} totales
          </p>
        </div>
        <div className="sp-card p-4">
          <p className="text-[11px] font-semibold text-[var(--sp-text-muted)]">Última marca personal</p>
          <p className="text-xs font-bold mt-1.5 flex items-center gap-1.5 leading-snug">
            <Award className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="line-clamp-2">{latest?.personalRecord || 'Sin PR registrada'}</span>
          </p>
        </div>
      </div>

      {/* Charts */}
      {entries.length === 0 ? (
        <GymEmptyState
          icon={<TrendingUp className="w-6 h-6" />}
          title="Sin controles para este alumno"
          description="Carga el primer control de peso, medidas, cargas y marcas personales para ver los gráficos de evolución."
          actionLabel={canManage ? 'Registrar primer control' : undefined}
          onAction={canManage ? openCreate : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="sp-card p-4 space-y-2">
              <h4 className="font-display text-sm font-bold">Evolución de Peso Corporal (kg)</h4>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gymWeightGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="dateLabel" tick={{ fill: tickColor, fontSize: 11 }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: tickColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="peso"
                      name="Peso (kg)"
                      stroke="#3B82F6"
                      strokeWidth={2.5}
                      fill="url(#gymWeightGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="sp-card p-4 space-y-2">
              <h4 className="font-display text-sm font-bold">Carga Máxima (kg) y Rendimiento</h4>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="dateLabel" tick={{ fill: tickColor, fontSize: 11 }} />
                    <YAxis tick={{ fill: tickColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="cargaMax"
                      name="Carga máx. (kg)"
                      stroke="#F59E0B"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="rendimiento"
                      name="Rendimiento (0-100)"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* History table */}
          <div className="sp-card overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--sp-border)] flex items-center justify-between">
              <h4 className="font-display text-sm font-bold">
                Historial de {activeStudent?.fullName}
              </h4>
              <span className="text-[11px] text-[var(--sp-text-muted)]">
                Ordenado del más reciente al más antiguo
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-500/5 text-[var(--sp-text-muted)] border-b border-[var(--sp-border)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Fecha</th>
                    <th className="px-3 py-2.5 font-semibold">Peso / %Grasa</th>
                    <th className="px-3 py-2.5 font-semibold">Medidas (cm)</th>
                    <th className="px-3 py-2.5 font-semibold">Carga máx.</th>
                    <th className="px-3 py-2.5 font-semibold">Rend.</th>
                    <th className="px-3 py-2.5 font-semibold">Marca / Notas</th>
                    {canManage && <th className="px-4 py-2.5 font-semibold text-right">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sp-border)]">
                  {[...entries].reverse().map((e) => (
                    <tr key={e.id} className="hover:bg-slate-500/5">
                      <td className="px-4 py-3 font-mono whitespace-nowrap">{formatDateEs(e.date)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <strong>{e.bodyWeightKg} kg</strong>
                        {e.bodyFatPct !== undefined && (
                          <span className="text-[var(--sp-text-muted)]"> · {e.bodyFatPct}%</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[var(--sp-text-muted)] whitespace-nowrap">
                        {[
                          e.chestCm !== undefined ? `P:${e.chestCm}` : null,
                          e.waistCm !== undefined ? `C:${e.waistCm}` : null,
                          e.armCm !== undefined ? `B:${e.armCm}` : null,
                          e.legCm !== undefined ? `M:${e.legCm}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                      <td className="px-3 py-3 font-mono font-semibold text-amber-500 whitespace-nowrap">
                        {e.topLoadKg} kg
                      </td>
                      <td className="px-3 py-3 font-mono font-semibold text-emerald-500 whitespace-nowrap">
                        {e.performanceScore}
                      </td>
                      <td className="px-3 py-3 max-w-xs">
                        {e.personalRecord && (
                          <div className="font-semibold text-rose-500 dark:text-rose-400">
                            {e.personalRecord}
                          </div>
                        )}
                        {e.trainerNotes && (
                          <div className="text-[var(--sp-text-muted)] line-clamp-2">{e.trainerNotes}</div>
                        )}
                      </td>
                      {canManage && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(e)}
                              className="p-1.5 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] cursor-pointer"
                              title="Editar control"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(e)}
                              className="p-1.5 rounded-lg border border-[var(--sp-border)] hover:border-rose-500 hover:text-rose-500 cursor-pointer"
                              title="Eliminar control"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal */}
      {modalOpen && activeStudent && (
        <GymModalShell
          title={editing ? 'Editar control de progreso' : 'Nuevo control de progreso'}
          subtitle={`Alumno: ${activeStudent.fullName}`}
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              <div>
                <label className={gymLabelCls}>Peso corporal (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={bodyWeightKg}
                  onChange={(e) => setBodyWeightKg(Number(e.target.value))}
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>% Grasa corporal</label>
                <input
                  type="number"
                  step="0.1"
                  value={bodyFatPct}
                  onChange={(e) => setBodyFatPct(e.target.value)}
                  placeholder="Opcional"
                  className={gymInputCls}
                />
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sp-text-muted)] mb-2">
                Medidas corporales (cm)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={gymLabelCls}>Pecho</label>
                  <input
                    type="number"
                    step="0.5"
                    value={chestCm}
                    onChange={(e) => setChestCm(e.target.value)}
                    placeholder="cm"
                    className={gymInputCls}
                  />
                </div>
                <div>
                  <label className={gymLabelCls}>Cintura</label>
                  <input
                    type="number"
                    step="0.5"
                    value={waistCm}
                    onChange={(e) => setWaistCm(e.target.value)}
                    placeholder="cm"
                    className={gymInputCls}
                  />
                </div>
                <div>
                  <label className={gymLabelCls}>Brazo</label>
                  <input
                    type="number"
                    step="0.5"
                    value={armCm}
                    onChange={(e) => setArmCm(e.target.value)}
                    placeholder="cm"
                    className={gymInputCls}
                  />
                </div>
                <div>
                  <label className={gymLabelCls}>Muslo / Pierna</label>
                  <input
                    type="number"
                    step="0.5"
                    value={legCm}
                    onChange={(e) => setLegCm(e.target.value)}
                    placeholder="cm"
                    className={gymInputCls}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={gymLabelCls}>Carga máxima de referencia (kg) *</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={topLoadKg}
                  onChange={(e) => setTopLoadKg(Number(e.target.value))}
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Rendimiento percibido (0–100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceScore}
                  onChange={(e) => setPerformanceScore(Number(e.target.value))}
                  className={gymInputCls}
                />
              </div>
            </div>

            <div>
              <label className={gymLabelCls}>Marca personal (PR)</label>
              <input
                type="text"
                value={personalRecord}
                onChange={(e) => setPersonalRecord(e.target.value)}
                placeholder="Ej: Sentadilla 4x6 con 85 kg"
                className={gymInputCls}
              />
            </div>

            <div>
              <label className={gymLabelCls}>Observaciones del entrenador</label>
              <textarea
                rows={3}
                value={trainerNotes}
                onChange={(e) => setTrainerNotes(e.target.value)}
                placeholder="Técnica, fatiga, adherencia, ajustes sugeridos..."
                className={gymInputCls}
              />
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
                {editing ? 'Guardar cambios' : 'Registrar control'}
              </button>
            </div>
          </form>
        </GymModalShell>
      )}

      {deleteTarget && (
        <GymConfirmDeleteModal
          title="Eliminar registro de progreso"
          description={`Se eliminará el control del ${formatDateEs(deleteTarget.date)} (${deleteTarget.bodyWeightKg} kg). Esta acción no se puede deshacer.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};
