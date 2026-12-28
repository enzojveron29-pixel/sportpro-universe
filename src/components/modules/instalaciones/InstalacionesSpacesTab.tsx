import React, { useMemo, useState } from 'react';
import {
  Calendar,
  MapPin,
  Minus,
  Plus,
  QrCode,
  Search,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FacilityMaintenanceTicket,
  FacilitySpaceRecord,
  FacilityStatus,
  FacilityType,
  MaintenancePriority,
  MaintenanceStatus,
} from '../../../lib/instalacionesUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface InstalacionesSpacesTabProps {
  spaces: FacilitySpaceRecord[];
  tickets: FacilityMaintenanceTicket[];
  onChangeSpaces: (next: FacilitySpaceRecord[]) => void;
  onChangeTickets: (next: FacilityMaintenanceTicket[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const FACILITY_TYPES: FacilityType[] = [
  'Campo / Cancha',
  'Sala Indoor',
  'Acuático',
  'Recuperación / Médico',
];

const FACILITY_STATUSES: FacilityStatus[] = [
  'Operativa',
  'Reservada',
  'Mantenimiento',
  'Clausurada',
];

export const InstalacionesSpacesTab: React.FC<InstalacionesSpacesTabProps> = ({
  spaces,
  tickets,
  onChangeSpaces,
  onChangeTickets,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution, openSmartQR, navigateTo } = useSportPro();

  const [typeFilter, setTypeFilter] = useState<'Todos' | FacilityType>('Todos');
  const [search, setSearch] = useState('');
  const [showNewSpace, setShowNewSpace] = useState(false);

  const [spName, setSpName] = useState('');
  const [spVenue, setSpVenue] = useState('Sede Central');
  const [spType, setSpType] = useState<FacilityType>('Campo / Cancha');
  const [spCap, setSpCap] = useState(25);
  const [spSurface, setSpSurface] = useState('');
  const [spManager, setSpManager] = useState('');

  // Maintenance ticket form
  const [tkSpaceId, setTkSpaceId] = useState(spaces[0]?.id || '');
  const [tkTitle, setTkTitle] = useState('');
  const [tkPriority, setTkPriority] = useState<MaintenancePriority>('Media');
  const [tkAssignee, setTkAssignee] = useState('Equipo Mantenimiento');

  const filteredSpaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    return spaces.filter((s) => {
      if (typeFilter !== 'Todos' && s.type !== typeFilter) return false;
      if (q && !`${s.name} ${s.venue} ${s.code} ${s.manager}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [spaces, typeFilter, search]);

  const kpis = useMemo(() => {
    const totalCap = spaces.reduce((acc, s) => acc + s.capacity, 0);
    const totalOcc = spaces.reduce((acc, s) => acc + s.occupied, 0);
    const pct = totalCap > 0 ? Math.round((totalOcc / totalCap) * 100) : 0;
    const ops = spaces.filter((s) => s.status === 'Operativa').length;
    const openTickets = tickets.filter((t) => t.status !== 'Resuelto').length;
    return { totalCap, totalOcc, pct, ops, openTickets };
  }, [spaces, tickets]);

  const chartData = useMemo(
    () =>
      spaces.map((s) => ({
        name: s.code,
        Ocupado: s.occupied,
        Disponible: Math.max(0, s.capacity - s.occupied),
      })),
    [spaces]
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

  const handleCreateSpace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spName.trim()) return;
    const nextCode = `ESP-${String(spaces.length + 1).padStart(2, '0')}`;
    const newSp: FacilitySpaceRecord = {
      id: `sp_${Date.now()}`,
      code: nextCode,
      name: spName.trim(),
      venue: spVenue.trim() || 'Sede Central',
      type: spType,
      capacity: Math.max(1, Number(spCap) || 20),
      occupied: 0,
      status: 'Operativa',
      surface: spSurface.trim() || 'Estándar Institucional',
      manager: spManager.trim() || 'Coordinación Sede',
      hourlyRate: 0,
      nextSlot: 'Disponible hoy',
    };
    onChangeSpaces([newSp, ...spaces]);
    onSyncItem(newSp.name, `${newSp.venue} · ${newSp.type}`, newSp.status, `0/${newSp.capacity}`);
    onAudit('Alta Espacio', `${newSp.code} · ${newSp.name}`);
    setSpName('');
    setSpSurface('');
    setShowNewSpace(false);
    onToast(`Espacio ${newSp.name} agregado al mapa.`);
  };

  const handleAdjustOccupancy = (spaceId: string, delta: number) => {
    onChangeSpaces(
      spaces.map((s) =>
        s.id === spaceId
          ? { ...s, occupied: Math.max(0, Math.min(s.capacity, s.occupied + delta)) }
          : s
      )
    );
  };

  const handleCycleStatus = (spaceId: string) => {
    const nextMap: Record<FacilityStatus, FacilityStatus> = {
      Operativa: 'Reservada',
      Reservada: 'Mantenimiento',
      Mantenimiento: 'Clausurada',
      Clausurada: 'Operativa',
    };
    const target = spaces.find((s) => s.id === spaceId);
    if (!target) return;
    const nextStatus = nextMap[target.status];
    onChangeSpaces(
      spaces.map((s) =>
        s.id === spaceId
          ? { ...s, status: nextStatus, occupied: nextStatus === 'Mantenimiento' || nextStatus === 'Clausurada' ? 0 : s.occupied }
          : s
      )
    );
    onAudit('Estado Instalación', `${target.name} pasó a ${nextStatus}`);
    onToast(`${target.name}: ${nextStatus}`);
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tkTitle.trim()) return;
    const sp = spaces.find((s) => s.id === tkSpaceId) || spaces[0];
    const today = new Date().toISOString().slice(0, 10);
    const ticket: FacilityMaintenanceTicket = {
      id: `mnt_${Date.now()}`,
      spaceId: sp?.id || 'sp_1',
      spaceName: sp?.name || 'Sede Central',
      title: tkTitle.trim(),
      priority: tkPriority,
      status: 'Pendiente',
      assignedTo: tkAssignee.trim() || 'Mantenimiento',
      createdAtISO: today,
      dueDateISO: today,
    };
    onChangeTickets([ticket, ...tickets]);
    onSyncItem(ticket.title, `${ticket.spaceName} · Prioridad ${ticket.priority}`, 'Pendiente', ticket.priority);
    onAudit('Orden Mantenimiento', `${ticket.spaceName}: ${ticket.title}`);
    setTkTitle('');
    onToast('Orden de mantenimiento registrada.');
  };

  const handleRotateTicket = (ticketId: string) => {
    const nextStatus: Record<MaintenanceStatus, MaintenanceStatus> = {
      Pendiente: 'En Proceso',
      'En Proceso': 'Resuelto',
      Resuelto: 'Pendiente',
    };
    onChangeTickets(
      tickets.map((t) => (t.id === ticketId ? { ...t, status: nextStatus[t.status] } : t))
    );
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Espacios & Sedes"
          value={spaces.length}
          subtitle={`${kpis.ops} operativos ahora`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="espacio sede campus"
          indexSeed={0}
          helpId="instalaciones.kpi_espacios"
          icon={<MapPin className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Aforo en Vivo"
          value={`${kpis.totalOcc} / ${kpis.totalCap}`}
          subtitle={`${kpis.pct}% ocupación total`}
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="estadio cancha"
          indexSeed={1}
          helpId="instalaciones.kpi_aforo"
          icon={<QrCode className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Órdenes Técnicas"
          value={kpis.openTickets}
          subtitle="Abiertas / En curso"
          subtitleAccent
          accentColor="#C96846"
          visualKey="mantenimiento stock"
          indexSeed={2}
          helpId="instalaciones.kpi_ordenes"
          icon={<Wrench className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Agenda de Turnos"
          value="Ver Turnos"
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle="Reservas & cronograma por cancha"
          subtitleAccent
          accentColor="#C83246"
          visualKey="turno reserva tenis"
          indexSeed={3}
          helpId="instalaciones.kpi_turnos"
          icon={<Calendar className="w-3.5 h-3.5" />}
          onClick={() => navigateTo('turnos')}
          arrowDirection="right"
          showArrowButton
        />
      </div>

      {/* Toolbar & Filtros */}
      <div className={`p-4 ${surface} space-y-3`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['Todos', ...FACILITY_TYPES] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setTypeFilter(tp)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  typeFilter === tp
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tp}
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
                placeholder="Buscar cancha o sede..."
                className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowNewSpace((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Espacio</span>
            </button>
          </div>
        </div>

        {showNewSpace && (
          <form onSubmit={handleCreateSpace} className="pt-3 border-t border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs">
            <input
              type="text"
              required
              value={spName}
              onChange={(e) => setSpName(e.target.value)}
              placeholder="Nombre del espacio (ej. Cancha Auxiliar 2) *"
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={spVenue}
              onChange={(e) => setSpVenue(e.target.value)}
              placeholder="Sede"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <select
              value={spType}
              onChange={(e) => setSpType(e.target.value as FacilityType)}
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            >
              {FACILITY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={spCap}
              onChange={(e) => setSpCap(Number(e.target.value))}
              placeholder="Aforo máx"
              className={`px-3 py-2 rounded-lg border font-mono tabular-nums ${inputCls}`}
            />
            <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
              Crear Espacio
            </button>
            <input
              type="text"
              value={spSurface}
              onChange={(e) => setSpSurface(e.target.value)}
              placeholder="Superficie / características"
              className={`sm:col-span-3 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={spManager}
              onChange={(e) => setSpManager(e.target.value)}
              placeholder="Responsable operativo"
              className={`sm:col-span-3 px-3 py-2 rounded-lg border ${inputCls}`}
            />
          </form>
        )}

        {/* Mapa de Espacios */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {filteredSpaces.map((sp) => {
            const pct = sp.capacity > 0 ? Math.round((sp.occupied / sp.capacity) * 100) : 0;
            const statusColor =
              sp.status === 'Operativa'
                ? 'text-emerald-500'
                : sp.status === 'Reservada'
                ? 'text-amber-400'
                : 'text-rose-500';

            const spaceNeon =
              sp.status === 'Operativa'
                ? '#2E8B6D'
                : sp.status === 'Reservada'
                ? '#C96846'
                : '#C83246';

            return (
              <div
                key={sp.id}
                className="p-4 sp-neon-card space-y-3"
                style={{ '--neon-accent': spaceNeon } as React.CSSProperties}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-mono font-semibold">{sp.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{sp.venue}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{sp.type}</span>
                    </div>
                    <h3 className="text-sm font-bold truncate mt-0.5">{sp.name}</h3>
                  </div>
                  <span className={`text-[11px] font-semibold shrink-0 ${statusColor}`}>{sp.status}</span>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                  <p>{sp.surface}</p>
                  <p>Responsable: {sp.manager} · Próximo: {sp.nextSlot}</p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-500">Aforo en tiempo real</span>
                    <span className="font-bold">
                      {sp.occupied} / {sp.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handleAdjustOccupancy(sp.id, -1)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    aria-label="Restar 1 ingreso"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustOccupancy(sp.id, 1)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/5 font-semibold cursor-pointer"
                  >
                    +1 Ingreso
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(sp.id)}
                    className="flex-1 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Rotar Estado
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openSmartQR({
                        code: sp.code,
                        type: 'facility',
                        institutionId: activeInstitution.id,
                        targetId: sp.id,
                        title: sp.name,
                        subtitle: `${activeInstitution.name} · ${sp.venue}`,
                        metadata: {
                          Tipo: sp.type,
                          Estado: sp.status,
                          Aforo: `${sp.occupied}/${sp.capacity}`,
                          Superficie: sp.surface,
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    title="QR Check-in Espacio"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-500" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredSpaces.length === 0 && (
          <div className="py-10 text-center text-xs text-slate-500">
            No se encontraron espacios para los filtros aplicados.
          </div>
        )}
      </div>

      {/* Gráfico de Ocupación + Órdenes de Mantenimiento */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-rose-500" />
            <span>Capacidad Instalada vs Ocupación Actual</span>
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Ocupado" stackId="a" fill="#C83246" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Disponible" stackId="a" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#C96846' } as React.CSSProperties}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-400" />
            <span>Mantenimiento Preventivo & Correctivo</span>
          </h3>

          <form onSubmit={handleCreateTicket} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
            <select
              value={tkSpaceId}
              onChange={(e) => setTkSpaceId(e.target.value)}
              className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
            >
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>{s.code} · {s.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={tkTitle}
              onChange={(e) => setTkTitle(e.target.value)}
              placeholder="Tarea técnica o falla..."
              className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputCls}`}
            />
            <div className="flex gap-1.5">
              <select
                value={tkPriority}
                onChange={(e) => setTkPriority(e.target.value as MaintenancePriority)}
                className={`flex-1 px-2 py-2 rounded-lg border ${inputCls}`}
              >
                <option value="Baja">Baja</option>
                <option value="Media">Media</option>
                <option value="Alta">Alta</option>
                <option value="Crítica">Crítica</option>
              </select>
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Crear
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{t.spaceName}</span>
                    <span aria-hidden="true">·</span>
                    <span className={t.priority === 'Alta' || t.priority === 'Crítica' ? 'text-rose-500 font-semibold' : ''}>
                      Prioridad {t.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.assignedTo}</span>
                  </div>
                  <p className="font-semibold truncate mt-0.5">{t.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRotateTicket(t.id)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold cursor-pointer ${
                    t.status === 'Resuelto'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : t.status === 'En Proceso'
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick status summary reference */}
      <div className="text-[11px] text-slate-500 flex flex-wrap gap-2">
        <span>Estados disponibles:</span>
        {FACILITY_STATUSES.map((st, idx) => (
          <React.Fragment key={st}>
            {idx > 0 && <span aria-hidden="true">·</span>}
            <span>{st}</span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
