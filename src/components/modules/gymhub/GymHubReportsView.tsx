import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  GymHubState,
  exportGymCsvReport,
  exportGymPdfReport,
  todayISO,
} from '../../../lib/gymHubStore';
import { NeonKpiCard } from '../shared/NeonArenaCard';
import { formatDateEs } from './GymHubShared';

export const GymHubReportsView: React.FC<{
  state: GymHubState;
  institutionName: string;
  isDark: boolean;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
}> = ({ state, institutionName, isDark, onToast }) => {
  const activeStudents = state.students.filter((s) => s.status === 'Activo').length;
  const activePlans = state.plans.filter((p) => p.status === 'Activa').length;
  const completedSessions = state.sessions.filter((s) => s.status === 'Completada').length;
  const assignedStudentsCount = state.students.filter(
    (s) => s.assignedPlanIds.length > 0 || s.assignedRoutineIds.length > 0
  ).length;

  const levelData = useMemo(() => {
    const counts = { Principiante: 0, Intermedio: 0, Avanzado: 0 };
    for (const s of state.students) counts[s.level] = (counts[s.level] ?? 0) + 1;
    return [
      { name: 'Principiante', cantidad: counts.Principiante, color: '#10B981' },
      { name: 'Intermedio', cantidad: counts.Intermedio, color: '#F59E0B' },
      { name: 'Avanzado', cantidad: counts.Avanzado, color: '#C83246' },
    ];
  }, [state.students]);

  const categoryData = useMemo(
    () =>
      state.categories.map((c) => ({
        name: c.name.length > 14 ? `${c.name.slice(0, 14)}…` : c.name,
        fullName: c.name,
        color: c.color,
        ejercicios: state.exercises.filter((e) => e.categoryId === c.id).length,
        rutinas: state.routines.filter((r) => r.categoryId === c.id).length,
        planes: state.plans.filter((p) => p.categoryId === c.id).length,
      })),
    [state.categories, state.exercises, state.routines, state.plans]
  );

  const planStatusData = useMemo(
    () => [
      {
        name: 'Activa',
        value: state.plans.filter((p) => p.status === 'Activa').length,
        color: '#10B981',
      },
      {
        name: 'Anterior',
        value: state.plans.filter((p) => p.status === 'Anterior').length,
        color: '#64748B',
      },
      {
        name: 'Borrador',
        value: state.plans.filter((p) => p.status === 'Borrador').length,
        color: '#F59E0B',
      },
    ],
    [state.plans]
  );

  const studentEvolution = useMemo(
    () =>
      state.students.map((stu) => {
        const entries = state.progress
          .filter((p) => p.studentId === stu.id)
          .sort((a, b) => a.date.localeCompare(b.date));
        const first = entries[0];
        const last = entries[entries.length - 1];
        const weightDiff =
          first && last ? Number((last.bodyWeightKg - first.bodyWeightKg).toFixed(1)) : null;
        const loadDiff =
          first && last ? Number((last.topLoadKg - first.topLoadKg).toFixed(1)) : null;
        const sessionsDone = state.sessions.filter(
          (s) => s.studentId === stu.id && s.status === 'Completada'
        ).length;
        return {
          student: stu,
          entriesCount: entries.length,
          lastDate: last?.date,
          lastScore: last?.performanceScore ?? null,
          weightDiff,
          loadDiff,
          sessionsDone,
        };
      }),
    [state.students, state.progress, state.sessions]
  );

  const handleExportPdf = () => {
    try {
      exportGymPdfReport(institutionName, state);
      onToast('Informe PDF descargado.');
    } catch {
      onToast('No se pudo generar el PDF.', 'error');
    }
  };

  const handleExportStudentsCsv = () => {
    exportGymCsvReport(
      `gimnasio_alumnos_${todayISO()}.csv`,
      [
        'Alumno',
        'DNI',
        'Estado',
        'Nivel',
        'Objetivo',
        'Peso actual (kg)',
        'Planes asignados',
        'Rutinas asignadas',
        'Controles',
        'Sesiones completadas',
      ],
      studentEvolution.map((row) => [
        row.student.fullName,
        row.student.dni,
        row.student.status,
        row.student.level,
        row.student.goal,
        row.student.weightKg,
        row.student.assignedPlanIds.length,
        row.student.assignedRoutineIds.length,
        row.entriesCount,
        row.sessionsDone,
      ])
    );
    onToast('CSV de alumnos exportado.');
  };

  const handleExportProgressCsv = () => {
    exportGymCsvReport(
      `gimnasio_progreso_${todayISO()}.csv`,
      [
        'Fecha',
        'Alumno',
        'Peso (kg)',
        '% Grasa',
        'Pecho (cm)',
        'Cintura (cm)',
        'Brazo (cm)',
        'Pierna (cm)',
        'Carga max (kg)',
        'Rendimiento',
        'Marca personal',
        'Observaciones',
      ],
      state.progress.map((p) => {
        const stuName = state.students.find((s) => s.id === p.studentId)?.fullName ?? '';
        return [
          p.date,
          stuName,
          p.bodyWeightKg,
          p.bodyFatPct ?? '',
          p.chestCm ?? '',
          p.waistCm ?? '',
          p.armCm ?? '',
          p.legCm ?? '',
          p.topLoadKg,
          p.performanceScore,
          p.personalRecord,
          p.trainerNotes,
        ];
      })
    );
    onToast('CSV de progreso exportado.');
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

  return (
    <div className="space-y-5">
      {/* Export Actions */}
      <div className="sp-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-display text-sm font-bold">Exportación de Informes</h4>
          <p className="text-xs text-[var(--sp-text-muted)]">
            Descarga resúmenes ejecutivos y planillas con los datos actualizados del gimnasio.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportStudentsCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--sp-border)] text-xs font-semibold hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Alumnos CSV
          </button>
          <button
            type="button"
            onClick={handleExportProgressCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--sp-border)] text-xs font-semibold hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Progreso CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <NeonKpiCard
          label="Alumnos Activos"
          value={String(activeStudents)}
          secondaryValue={`/ ${state.students.length}`}
          subtitle={`${assignedStudentsCount} con asignación`}
          accentColor="#3B82F6"
        />
        <NeonKpiCard
          label="Planificaciones"
          value={String(state.plans.length)}
          secondaryValue={`${activePlans} act.`}
          subtitle="Historial y vigentes"
          accentColor="#C83246"
        />
        <NeonKpiCard
          label="Rutinas Asignadas"
          value={String(state.routines.filter((r) => r.assignedStudentIds.length > 0).length)}
          secondaryValue={`/ ${state.routines.length}`}
          subtitle={`${state.routines.filter((r) => r.isTemplate).length} plantillas`}
          accentColor="#8B5CF6"
        />
        <NeonKpiCard
          label="Sesiones Completadas"
          value={String(completedSessions)}
          secondaryValue={`/ ${state.sessions.length}`}
          subtitle={`${state.progress.length} controles`}
          accentColor="#10B981"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="sp-card p-4 space-y-2">
          <h4 className="font-display text-sm font-bold">Alumnos por Nivel</h4>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="cantidad" name="Alumnos" radius={[8, 8, 0, 0]}>
                  {levelData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sp-card p-4 space-y-2">
          <h4 className="font-display text-sm font-bold">Planificaciones por Estado</h4>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={planStatusData.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {planStatusData
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-[11px]">
            {planStatusData.map((d) => (
              <span key={d.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name}: <strong>{d.value}</strong>
              </span>
            ))}
          </div>
        </div>

        <div className="sp-card p-4 space-y-2">
          <h4 className="font-display text-sm font-bold">Distribución por Categoría</h4>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 8, right: 8, left: -18, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: tickColor, fontSize: 9 }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="ejercicios" name="Ejercicios" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rutinas" name="Rutinas" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Evolution Table */}
      <div className="sp-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--sp-border)]">
          <h4 className="font-display text-sm font-bold">Evolución por Alumno</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-500/5 text-[var(--sp-text-muted)] border-b border-[var(--sp-border)]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Alumno</th>
                <th className="px-3 py-2.5 font-semibold">Nivel / Estado</th>
                <th className="px-3 py-2.5 font-semibold">Planes / Rutinas</th>
                <th className="px-3 py-2.5 font-semibold">Controles</th>
                <th className="px-3 py-2.5 font-semibold">Δ Peso</th>
                <th className="px-3 py-2.5 font-semibold">Δ Carga</th>
                <th className="px-3 py-2.5 font-semibold">Sesiones compl.</th>
                <th className="px-4 py-2.5 font-semibold">Último control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sp-border)]">
              {studentEvolution.map((row) => (
                <tr key={row.student.id} className="hover:bg-slate-500/5">
                  <td className="px-4 py-3 font-semibold">{row.student.fullName}</td>
                  <td className="px-3 py-3 text-[var(--sp-text-muted)]">
                    {row.student.level} · {row.student.status}
                  </td>
                  <td className="px-3 py-3 font-mono">
                    {row.student.assignedPlanIds.length} / {row.student.assignedRoutineIds.length}
                  </td>
                  <td className="px-3 py-3 font-mono">{row.entriesCount}</td>
                  <td className="px-3 py-3 font-mono">
                    {row.weightDiff !== null
                      ? `${row.weightDiff > 0 ? '+' : ''}${row.weightDiff} kg`
                      : '—'}
                  </td>
                  <td className="px-3 py-3 font-mono text-amber-500 font-semibold">
                    {row.loadDiff !== null
                      ? `${row.loadDiff > 0 ? '+' : ''}${row.loadDiff} kg`
                      : '—'}
                  </td>
                  <td className="px-3 py-3 font-mono text-emerald-500 font-semibold">
                    {row.sessionsDone}
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--sp-text-muted)]">
                    {row.lastDate ? formatDateEs(row.lastDate) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
