import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Cpu,
  Plus,
  Printer,
  QrCode,
  Search,
  Wrench,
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
import { MachineStatus, SmartMachineRecord } from '../../../lib/instalacionesUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface SmartGymMachinesTabProps {
  machines: SmartMachineRecord[];
  onChangeMachines: (next: SmartMachineRecord[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const MACHINE_STATUSES: MachineStatus[] = [
  'Operativa',
  'En Uso',
  'Calibración',
  'Fuera de Servicio',
];

export const SmartGymMachinesTab: React.FC<SmartGymMachinesTabProps> = ({
  machines,
  onChangeMachines,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution, openSmartQR } = useSportPro();

  const [zoneFilter, setZoneFilter] = useState('Todas');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [mName, setMName] = useState('');
  const [mZone, setMZone] = useState('Zona Fuerza');
  const [mSensor, setMSensor] = useState('Encoder Lineal / BLE');
  const [mGuide, setMGuide] = useState('');
  const [mTarget, setMTarget] = useState('3x8 @ RPE 8');

  const [selectedGuide, setSelectedGuide] = useState<SmartMachineRecord | null>(null);

  const zones = useMemo(
    () => ['Todas', ...Array.from(new Set(machines.map((m) => m.zone)))],
    [machines]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return machines.filter((m) => {
      if (zoneFilter !== 'Todas' && m.zone !== zoneFilter) return false;
      if (q && !`${m.name} ${m.code} ${m.zone} ${m.sensorType}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [machines, zoneFilter, search]);

  const kpis = useMemo(() => {
    const online = machines.filter((m) => m.status === 'Operativa' || m.status === 'En Uso').length;
    const calib = machines.filter((m) => m.status === 'Calibración' || m.status === 'Fuera de Servicio').length;
    const totalCycles = machines.reduce((acc, m) => acc + m.cyclesToday, 0);
    return { total: machines.length, online, calib, totalCycles };
  }, [machines]);

  const chartData = useMemo(
    () =>
      machines.map((m) => ({
        name: m.code.replace('QR-', ''),
        Series: m.cyclesToday,
      })),
    [machines]
  );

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

  const handleAddMachine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    const code = `QR-MAC-${String(machines.length + 1).padStart(2, '0')}`;
    const today = new Date().toISOString().slice(0, 10);
    const created: SmartMachineRecord = {
      id: `mac_${Date.now()}`,
      code,
      name: mName.trim(),
      zone: mZone.trim() || 'Zona Fuerza',
      sensorType: mSensor.trim() || 'Sensor Smart ANT+',
      status: 'Operativa',
      guide: mGuide.trim() || 'Calentamiento previo · Ejecución técnica controlada',
      cues: [
        'Ajustar altura de respaldo / pines de seguridad antes de cargar',
        'Controlar fase excéntrica de 2–3 segundos',
        'Limpiar tapizado y registrar serie por QR',
      ],
      muscles: 'Grupo Muscular Principal',
      targetLoad: mTarget.trim() || 'RPE 7-8',
      cyclesToday: 0,
      lastMaintenanceISO: today,
    };
    onChangeMachines([created, ...machines]);
    onSyncItem(created.name, `${created.zone} · ${created.sensorType}`, 'Operativa', created.code);
    onAudit('Alta Máquina Smart Gym', `${created.code} · ${created.name}`);
    setMName('');
    setMGuide('');
    setShowForm(false);
    onToast(`Equipo ${created.code} vinculado al Smart Gym.`);
  };

  const handleLogCycle = (machine: SmartMachineRecord) => {
    if (machine.status === 'Fuera de Servicio' || machine.status === 'Calibración') {
      onToast(`${machine.name} está en ${machine.status}.`);
      return;
    }
    onChangeMachines(
      machines.map((m) => (m.id === machine.id ? { ...m, cyclesToday: m.cyclesToday + 1 } : m))
    );
    onAudit('Telemetría Smart Gym', `Serie registrada en ${machine.code} (${machine.name})`);
    onToast(`Serie sumada en ${machine.code} · Total hoy: ${machine.cyclesToday + 1}`);
  };

  const handleCycleStatus = (machine: SmartMachineRecord) => {
    const idx = MACHINE_STATUSES.indexOf(machine.status);
    const nextStatus = MACHINE_STATUSES[(idx + 1) % MACHINE_STATUSES.length];
    onChangeMachines(
      machines.map((m) => (m.id === machine.id ? { ...m, status: nextStatus } : m))
    );
    onAudit('Estado Máquina Smart Gym', `${machine.code}: ${nextStatus}`);
    onToast(`${machine.code} → ${nextStatus}`);
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Equipamiento Conectado"
          value={kpis.total}
          subtitle={`${kpis.online} en línea`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="gym máquina fuerza"
          indexSeed={0}
          helpId="smart_gym.kpi_conectado"
          icon={<Cpu className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Series / Usos Hoy"
          value={kpis.totalCycles}
          subtitle="Telemetría acumulada"
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="telemetría pulso vivo"
          indexSeed={1}
          helpId="smart_gym.kpi_usos"
          icon={<Activity className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Calibración / Servicio"
          value={kpis.calib}
          subtitle="Requieren revisión técnica"
          subtitleAccent
          accentColor="#C96846"
          visualKey="mantenimiento alerta"
          indexSeed={2}
          helpId="smart_gym.kpi_calibracion"
          icon={<Wrench className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Protocolo QR Activo"
          value="Escaneo estación"
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle="Guías posturales y carga objetivo"
          subtitleAccent
          accentColor="#C83246"
          visualKey="qr ejercicio fuerza"
          indexSeed={3}
          helpId="smart_gym.kpi_qr"
          icon={<QrCode className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`lg:col-span-2 p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#C96846' } as React.CSSProperties}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {zones.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoneFilter(z)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    zoneFilter === z
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {z}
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
                  placeholder="Máquina o código QR..."
                  className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Máquina</span>
              </button>
            </div>
          </div>

          {showForm && (
            <form onSubmit={handleAddMachine} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                required
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                placeholder="Nombre del equipo *"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={mZone}
                onChange={(e) => setMZone(e.target.value)}
                placeholder="Zona (ej. Zona Fuerza)"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={mTarget}
                onChange={(e) => setMTarget(e.target.value)}
                placeholder="Carga objetivo"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={mSensor}
                onChange={(e) => setMSensor(e.target.value)}
                placeholder="Tipo de sensor / conectividad"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={mGuide}
                onChange={(e) => setMGuide(e.target.value)}
                placeholder="Guía rápida de ejecución"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
                Vincular Equipo
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((mac) => {
              const statusColor =
                mac.status === 'Operativa'
                  ? 'text-emerald-500'
                  : mac.status === 'En Uso'
                  ? 'text-sky-400'
                  : mac.status === 'Calibración'
                  ? 'text-amber-400'
                  : 'text-rose-500';

              const macNeon =
                mac.status === 'Operativa'
                  ? '#2E8B6D'
                  : mac.status === 'En Uso'
                  ? '#3B7DDD'
                  : mac.status === 'Calibración'
                  ? '#C96846'
                  : '#C83246';

              return (
                <div
                  key={mac.id}
                  className="p-4 sp-neon-card space-y-2.5 text-xs"
                  style={{ '--neon-accent': macNeon } as React.CSSProperties}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-mono font-bold text-rose-500">{mac.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{mac.zone}</span>
                      </div>
                      <h3 className="text-sm font-bold mt-0.5">{mac.name}</h3>
                    </div>
                    <span className={`font-semibold shrink-0 ${statusColor}`}>{mac.status}</span>
                  </div>

                  <p className="text-slate-500 dark:text-slate-400">{mac.guide}</p>

                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-1 border-t border-slate-200 dark:border-white/10">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5 text-sky-400" />
                      {mac.sensorType}
                    </span>
                    <span className="font-bold">{mac.cyclesToday} series hoy</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleLogCycle(mac)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>+1 Serie</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGuide(mac)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                      <span>Guía</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleStatus(mac)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1 cursor-pointer"
                      title="Cambiar estado"
                    >
                      <Wrench className="w-3.5 h-3.5 text-amber-400" />
                      <span>Estado</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: mac.code,
                          type: 'machine',
                          institutionId: activeInstitution.id,
                          targetId: mac.id,
                          title: mac.name,
                          subtitle: `${activeInstitution.name} · Guía Técnica Smart Gym`,
                          metadata: {
                            Zona: mac.zone,
                            Sensor: mac.sensorType,
                            Objetivo: mac.targetLoad,
                            Protocolo: mac.guide,
                            Estado: mac.status,
                          },
                        })
                      }
                      className="ml-auto px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart Uso */}
        <div className={`p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
          <h3 className="text-sm font-semibold">Uso Diario por Estación</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="Series" fill="#C83246" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Modal Guía Técnica */}
      {selectedGuide && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl ${isDark ? 'bg-[#121722] border-white/[0.12] text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex items-start justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
              <div>
                <p className="text-xs font-mono text-rose-500">{selectedGuide.code} · {selectedGuide.zone}</p>
                <h3 className="font-display text-lg font-bold mt-0.5">{selectedGuide.name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedGuide(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
                <div>
                  <p className="text-slate-500">Músculos principales</p>
                  <p className="font-semibold mt-0.5">{selectedGuide.muscles}</p>
                </div>
                <div>
                  <p className="text-slate-500">Carga / Parámetro objetivo</p>
                  <p className="font-mono font-bold text-emerald-500 mt-0.5">{selectedGuide.targetLoad}</p>
                </div>
              </div>

              <div>
                <p className="font-semibold mb-1.5">Checklist Técnico de Ejecución:</p>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  {selectedGuide.cues.map((cue, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-rose-500">0{idx + 1}.</span>
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Cartel QR</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                className="px-4 py-2 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
