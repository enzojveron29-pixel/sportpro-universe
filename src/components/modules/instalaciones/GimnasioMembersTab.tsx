import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Dumbbell,
  MonitorPlay,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  GymMemberRecord,
  GymMemberStatus,
  GymMembershipPlan,
} from '../../../lib/instalacionesUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface GimnasioMembersTabProps {
  members: GymMemberRecord[];
  onChangeMembers: (next: GymMemberRecord[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const GYM_PLANS: GymMembershipPlan[] = [
  'Full Smart Gym',
  'Musculación + Campo',
  'Pase Libre Mensual',
  'Pase 12 Sesiones',
  'Plan Atleta Club',
];

export const GimnasioMembersTab: React.FC<GimnasioMembersTabProps> = ({
  members,
  onChangeMembers,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution, openSmartQR, setGymTvModalOpen } = useSportPro();

  const [statusFilter, setStatusFilter] = useState<'Todos' | GymMemberStatus>('Todos');
  const [search, setSearch] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDni, setNewDni] = useState('');
  const [newPlan, setNewPlan] = useState<GymMembershipPlan>('Full Smart Gym');
  const [newGoal, setNewGoal] = useState('Fuerza & Hipertrofia');
  const [newCoach, setNewCoach] = useState('');

  const [routineMember, setRoutineMember] = useState<GymMemberRecord | null>(null);
  const [routineDraftTitle, setRoutineDraftTitle] = useState('');
  const [routineDraftLines, setRoutineDraftLines] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'Todos' && m.status !== statusFilter) return false;
      if (q && !`${m.name} ${m.dni} ${m.code} ${m.plan}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [members, statusFilter, search]);

  const kpis = useMemo(() => {
    const active = members.filter((m) => m.status === 'Al Día').length;
    const expiring = members.filter((m) => m.status === 'Por Vencer' || m.status === 'Vencido').length;
    const totalVisits = members.reduce((acc, m) => acc + m.monthlyVisits, 0);
    return { total: members.length, active, expiring, totalVisits };
  }, [members]);

  const planChart = useMemo(() => {
    const counts: Record<string, number> = {};
    members.forEach((m) => {
      counts[m.plan] = (counts[m.plan] || 0) + 1;
    });
    return Object.entries(counts).map(([plan, socios]) => ({
      plan: plan.replace('Musculación + ', 'Musc. '),
      Socios: socios,
    }));
  }, [members]);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';
  const chartTooltipStyle = {
    backgroundColor: isDark ? '#121722' : '#ffffff',
    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '12px',
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDni.trim()) return;
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + 30);
    const created: GymMemberRecord = {
      id: `gm_${Date.now()}`,
      code: `GYM-${1200 + members.length}`,
      name: newName.trim(),
      dni: newDni.trim(),
      plan: newPlan,
      status: 'Al Día',
      validUntilISO: validUntil.toISOString().slice(0, 10),
      goal: newGoal.trim() || 'Acondicionamiento general',
      routineTitle: 'Rutina Base de Adaptación',
      routineExercises: [
        'Sentadilla Goblet 3x10',
        'Press Pecho Mancuernas 3x10',
        'Remo en Polea 3x12',
        'Core Antirotación 3x10',
      ],
      monthlyVisits: 1,
      lastCheckIn: 'Recién ingresado',
      coach: newCoach.trim() || 'Staff Sala',
    };
    onChangeMembers([created, ...members]);
    onSyncItem(created.name, `${created.plan} · DNI ${created.dni}`, 'Al Día', created.code);
    onAudit('Alta Socio Gimnasio', `${created.code} · ${created.name} (${created.plan})`);
    setNewName('');
    setNewDni('');
    setShowNewForm(false);
    onToast(`Socio ${created.name} dado de alta.`);
  };

  const handleCheckIn = (member: GymMemberRecord) => {
    if (member.status === 'Vencido' || member.status === 'Congelado') {
      onToast(`Acceso observado para ${member.name}: pase ${member.status}. Renová antes de ingresar.`);
      return;
    }
    const nowTime = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    onChangeMembers(
      members.map((m) =>
        m.id === member.id
          ? { ...m, monthlyVisits: m.monthlyVisits + 1, lastCheckIn: `Hoy ${nowTime}` }
          : m
      )
    );
    onAudit('Check-in Gimnasio', `${member.name} (${member.code}) ingresó a sala`);
    onToast(`Check-in confirmado: ${member.name} · ${nowTime}`);
  };

  const handleRenew30Days = (member: GymMemberRecord) => {
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 30);
    const iso = nextDate.toISOString().slice(0, 10);
    onChangeMembers(
      members.map((m) =>
        m.id === member.id ? { ...m, status: 'Al Día', validUntilISO: iso } : m
      )
    );
    onSyncItem(`Renovación ${member.name}`, `${member.plan} · Vence ${iso}`, 'Al Día', member.code);
    onAudit('Renovación Membresía', `${member.name} renovado hasta ${iso}`);
    onToast(`Membresía renovada +30 días hasta ${iso}.`);
  };

  const openRoutineModal = (member: GymMemberRecord) => {
    setRoutineMember(member);
    setRoutineDraftTitle(member.routineTitle);
    setRoutineDraftLines(member.routineExercises.join('\n'));
  };

  const handleSaveRoutine = () => {
    if (!routineMember) return;
    const lines = routineDraftLines
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    onChangeMembers(
      members.map((m) =>
        m.id === routineMember.id
          ? {
              ...m,
              routineTitle: routineDraftTitle.trim() || m.routineTitle,
              routineExercises: lines.length ? lines : m.routineExercises,
            }
          : m
      )
    );
    onAudit('Edición Rutina Gimnasio', `${routineMember.name}: ${routineDraftTitle}`);
    onToast('Rutina de sala actualizada.');
    setRoutineMember(null);
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Socios Registrados"
          value={kpis.total}
          subtitle={`${kpis.active} con cuota al día`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="gym fuerza socios"
          indexSeed={0}
          helpId="gimnasio.kpi_socios"
          icon={<UserCheck className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Vencimientos / Alertas"
          value={kpis.expiring}
          subtitle="Requieren renovación"
          subtitleAccent
          accentColor="#C96846"
          visualKey="alerta cuota"
          indexSeed={1}
          helpId="gimnasio.kpi_vencimientos"
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Ingresos del Mes"
          value={kpis.totalVisits}
          subtitle="Validados por QR / Molinete"
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="asistencia qr"
          indexSeed={2}
          helpId="gimnasio.kpi_ingresos"
          icon={<QrCode className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Cartelera HIIT en Sala"
          value="Modo TV Live"
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle="Rutina en pantalla gigante"
          subtitleAccent
          accentColor="#735EC2"
          visualKey="pantalla vivo gym"
          indexSeed={3}
          helpId="gimnasio.kpi_cartelera_tv"
          icon={<MonitorPlay className="w-3.5 h-3.5" />}
          onClick={() => setGymTvModalOpen(true)}
          arrowDirection="right"
          showArrowButton
        />
      </div>

      {/* Panel Socios + Gráfico */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`lg:col-span-2 p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Todos', 'Al Día', 'Por Vencer', 'Vencido', 'Congelado'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    statusFilter === st
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nombre, DNI o código..."
                  className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowNewForm((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Socio</span>
              </button>
            </div>
          </div>

          {showNewForm && (
            <form onSubmit={handleAddMember} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nombre completo *"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                required
                value={newDni}
                onChange={(e) => setNewDni(e.target.value)}
                placeholder="DNI *"
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <select
                value={newPlan}
                onChange={(e) => setNewPlan(e.target.value as GymMembershipPlan)}
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {GYM_PLANS.map((pl) => (
                  <option key={pl} value={pl}>{pl}</option>
                ))}
              </select>
              <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
                Alta Socio
              </button>
              <input
                type="text"
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                placeholder="Objetivo físico"
                className={`sm:col-span-3 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={newCoach}
                onChange={(e) => setNewCoach(e.target.value)}
                placeholder="Profesor asignado"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
            </form>
          )}

          <div className="space-y-2.5">
            {filtered.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-rose-500">{m.code}</span>
                    <span className="font-bold text-sm">{m.name}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">DNI {m.dni}</span>
                    <span className="text-slate-400">·</span>
                    <span
                      className={`font-semibold ${
                        m.status === 'Al Día'
                          ? 'text-emerald-500'
                          : m.status === 'Por Vencer'
                          ? 'text-amber-400'
                          : 'text-rose-500'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {m.plan} · Vence {m.validUntilISO} · {m.monthlyVisits} visitas/mes · Último: {m.lastCheckIn} · Prof. {m.coach}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleCheckIn(m)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Check-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRenew30Days(m)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                    <span>+30d</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openRoutineModal(m)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5 text-amber-400" />
                    <span>Rutina</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openSmartQR({
                        code: m.code,
                        type: 'athlete',
                        institutionId: activeInstitution.id,
                        targetId: m.id,
                        title: `${m.name} · Pase Gimnasio`,
                        subtitle: `${activeInstitution.name} · ${m.plan}`,
                        metadata: {
                          Estado: m.status,
                          Vencimiento: m.validUntilISO,
                          Rutina: m.routineTitle,
                          Visitas: `${m.monthlyVisits} este mes`,
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 cursor-pointer"
                    title="QR Socio"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart Planes */}
        <div className={`p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-rose-500" />
            <span>Distribución por Membresía</span>
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planChart} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis dataKey="plan" type="category" width={110} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="Socios" fill="#2E8B6D" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Reglas de Acceso Automático</p>
            <p className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Molinete sincronizado con estado de cuota y apto médico.</span>
            </p>
          </div>
        </div>
      </div>

      {/* Modal Rutina de Sala */}
      {routineMember && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl ${isDark ? 'bg-[#121722] border-white/[0.12] text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
              <div>
                <p className="text-xs font-mono text-rose-500">{routineMember.code} · {routineMember.plan}</p>
                <h3 className="font-display text-lg font-bold">Rutina de Sala · {routineMember.name}</h3>
              </div>
              <button type="button" onClick={() => setRoutineMember(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Nombre del Bloque / Rutina</label>
                <input
                  type="text"
                  value={routineDraftTitle}
                  onChange={(e) => setRoutineDraftTitle(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Ejercicios y dosificación (uno por línea)</label>
                <textarea
                  rows={5}
                  value={routineDraftLines}
                  onChange={(e) => setRoutineDraftLines(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Rutina</span>
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRoutineMember(null)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveRoutine}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Guardar Rutina
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
