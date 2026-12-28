import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Clock,
  MessageSquare,
  Pause,
  Phone,
  Play,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  ShieldAlert,
  Tv,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';

type ZoneState = 'En sesión' | 'Disponible' | 'Alta demanda' | 'Mantenimiento';

interface LiveZone {
  id: string;
  name: string;
  sector: string;
  currentCount: number;
  capacity: number;
  state: ZoneState;
  currentActivity: string;
  supervisor: string;
  moduleId: string;
  nextBlock: string;
}

const INITIAL_ZONES: LiveZone[] = [];

const HOURLY_FLOW_DATA: Array<{ hour: string; ingresos: number; ocupacion: number }> = [];

const DUTY_STAFF: Array<{ name: string; role: string; channel: string; status: string }> = [];

function formatRelative(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Reciente';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  return new Date(ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

function getZoneStateColor(state: ZoneState): string {
  switch (state) {
    case 'Alta demanda':
      return 'text-amber-600 dark:text-amber-400';
    case 'Mantenimiento':
      return 'text-red-600 dark:text-red-400';
    case 'Disponible':
      return 'text-emerald-600 dark:text-emerald-400';
    default:
      return 'text-sky-600 dark:text-sky-400';
  }
}

export const LivePulseModule: React.FC<{ mode?: 'pulso' | 'comando' }> = ({ mode = 'pulso' }) => {
  const {
    activeInstitution,
    onlinePeersCount,
    wsConnected,
    offlineSimulated,
    activeEmergencyAlert,
    unreadNotificationsCount,
    auditLogs,
    chatMessages,
    moduleItems,
    navigateTo,
    setGymTvModalOpen,
    setJornada360Open,
    setQrScannerOpen,
    addNotification,
    startCall,
    logAudit,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isRadar = mode === 'comando';

  const [zones, setZones] = useState<LiveZone[]>(INITIAL_ZONES);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [zoneFilter, setZoneFilter] = useState<'Todas' | ZoneState>('Todas');
  const [liveStreaming, setLiveStreaming] = useState(true);
  const [lastTickTime, setLastTickTime] = useState(() => new Date());
  const [chartView, setChartView] = useState<'ocupacion' | 'ingresos'>('ocupacion');
  const [todayCheckIns, setTodayCheckIns] = useState(0);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!liveStreaming || offlineSimulated) return;
    const timer = window.setInterval(() => {
      setLastTickTime(new Date());
    }, 15000);
    return () => window.clearInterval(timer);
  }, [liveStreaming, offlineSimulated]);

  const totalPeople = useMemo(
    () => zones.reduce((acc, z) => acc + z.currentCount, 0),
    [zones]
  );
  const totalCapacity = useMemo(
    () => zones.reduce((acc, z) => acc + z.capacity, 0),
    [zones]
  );
  const globalOccPct = totalCapacity ? Math.round((totalPeople / totalCapacity) * 100) : 0;
  const activeSessionsCount = useMemo(
    () => zones.filter((z) => z.state === 'En sesión' || z.state === 'Alta demanda').length,
    [zones]
  );

  const unreadAlertsCount = unreadNotificationsCount;

  const filteredZones = useMemo(
    () => (zoneFilter === 'Todas' ? zones : zones.filter((z) => z.state === zoneFilter)),
    [zones, zoneFilter]
  );

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? zones[0],
    [zones, selectedZoneId]
  );

  const liveStreamItems = useMemo(() => {
    const audits = auditLogs
      .filter((l) => l.institutionId === activeInstitution.id)
      .slice(0, 5)
      .map((l) => ({
        id: l.id,
        kind: l.action,
        detail: l.details,
        actor: l.actorName,
        at: l.createdAt,
        mod: l.moduleId,
      }));

    const chats = chatMessages
      .filter((m) => m.institutionId === activeInstitution.id)
      .slice(-3)
      .map((m) => ({
        id: m.id,
        kind: `Chat #${m.channelId}`,
        detail: m.body,
        actor: m.senderName,
        at: m.createdAt,
        mod: 'chat',
      }));

    const activeModItems = moduleItems
      .filter((i) => !i.deleted && i.institutionId === activeInstitution.id)
      .slice(0, 3)
      .map((i) => ({
        id: i.id,
        kind: i.category || i.moduleId,
        detail: `${i.title} (${i.status})`,
        actor: 'Operación',
        at: i.updatedAt,
        mod: i.moduleId,
      }));

    return [...audits, ...chats, ...activeModItems]
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, 8);
  }, [auditLogs, chatMessages, moduleItems, activeInstitution.id]);

  const adjustZoneCount = (zoneId: string, delta: number) => {
    setZones((prev) =>
      prev.map((z) => {
        if (z.id !== zoneId) return z;
        const nextCount = Math.max(0, Math.min(z.capacity, z.currentCount + delta));
        const pct = nextCount / z.capacity;
        const nextState: ZoneState =
          z.state === 'Mantenimiento'
            ? 'Mantenimiento'
            : pct >= 0.85
            ? 'Alta demanda'
            : nextCount > 0
            ? 'En sesión'
            : 'Disponible';
        return { ...z, currentCount: nextCount, state: nextState };
      })
    );
    if (delta > 0) setTodayCheckIns((c) => c + delta);
  };

  const setZoneState = (zoneId: string, state: ZoneState) => {
    setZones((prev) => prev.map((z) => (z.id === zoneId ? { ...z, state } : z)));
    const target = zones.find((z) => z.id === zoneId);
    if (target) {
      logAudit('Estado de Sector', 'pulso_vivo', `${target.name} pasó a estado "${state}".`);
    }
  };

  const handleDispatchZoneNotice = (zone: LiveZone) => {
    addNotification({
      title: `Aviso operativo — ${zone.name}`,
      body: `Estado actual: ${zone.state} (${zone.currentCount}/${zone.capacity} personas). Supervisa ${zone.supervisor}.`,
      level: zone.state === 'Mantenimiento' || zone.state === 'Alta demanda' ? 'warning' : 'info',
      category: 'Infraestructura',
      moduleId: zone.moduleId,
      assignee: zone.supervisor,
      source: 'Pulso Vivo Institucional',
    });
    setDispatchNotice(`Aviso enviado al Centro de Alertas para ${zone.name}.`);
    window.setTimeout(() => setDispatchNotice(null), 3500);
  };

  const handleManualRefresh = () => {
    setLastTickTime(new Date());
    setZones((prev) =>
      prev.map((z) => {
        if (z.state === 'Mantenimiento') return z;
        const delta = Math.random() > 0.5 ? 1 : -1;
        const nextCount = Math.max(0, Math.min(z.capacity, z.currentCount + delta));
        return { ...z, currentCount: nextCount };
      })
    );
  };

  const surfaceCard = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08]'
    : 'bg-slate-50/90 border-slate-200/90';

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title={isRadar ? 'Radar Comando Vivo' : 'Pulso Vivo Institucional'}
        subtitle={`${activeInstitution.name} · ${activeInstitution.code} · ${
          offlineSimulated ? 'Sin conexión' : `${onlinePeersCount} pantallas sincronizadas`
        } · Actualizado ${lastTickTime.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs`}
        icon={<Radio className="w-5 h-5 text-rose-200" />}
        helpId={isRadar ? 'comando_vivo' : 'pulso_vivo'}
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLiveStreaming((v) => !v)}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {liveStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{liveStreaming ? 'Pausar vivo' : 'Reanudar vivo'}</span>
              </button>
              <HelpInfoButton helpId="pulso_vivo.btn_pausar" label="Pausar o Reanudar vivo" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={handleManualRefresh}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refrescar</span>
              </button>
              <HelpInfoButton helpId="pulso_vivo.btn_refrescar" label="Refrescar telemetría" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setQrScannerOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <QrCode className="w-3.5 h-3.5 text-sky-400" />
                <span>Escáner Acceso</span>
              </button>
              <HelpInfoButton helpId="asistencia.escaner_qr" label="Escáner de Acceso QR" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setGymTvModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Modo TV Sala</span>
              </button>
              <HelpInfoButton helpId="instalaciones.btn_tv" label="Modo TV Sala" size="xs" />
            </div>
          </>
        }
      />

      {/* Live Network Telemetry Pill Strip */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
          {offlineSimulated ? (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-amber-500">Sin conexión</span>
            </>
          ) : (
            <>
              <Wifi className={`w-3.5 h-3.5 ${wsConnected ? 'text-emerald-500' : 'text-slate-400'}`} />
              <span>{onlinePeersCount} pantallas activas en tiempo real</span>
            </>
          )}
        </span>
      </div>

      {dispatchNotice && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between ${
            isDark
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{dispatchNotice}</span>
          <button
            type="button"
            onClick={() => navigateTo('alertas')}
            className="font-semibold underline cursor-pointer"
          >
            Ver en Centro de Alertas
          </button>
        </div>
      )}

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Aforo Actual en Sede"
          value={totalPeople}
          secondaryValue={`/ ${totalCapacity}`}
          subtitle={`${globalOccPct}% de capacidad ocupada`}
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="estadio cancha aforo"
          indexSeed={0}
          icon={<Users className="w-3.5 h-3.5" />}
          helpId="pulso_vivo.kpi_aforo"
        />

        <NeonKpiCard
          label="Sectores en Actividad"
          value={activeSessionsCount}
          secondaryValue={`/ ${zones.length}`}
          subtitle="Bloques activos simultáneos"
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="campo entrenamiento"
          indexSeed={1}
          icon={<Activity className="w-3.5 h-3.5" />}
          helpId="pulso_vivo.kpi_sectores"
        />

        <NeonKpiCard
          label="Ingresos Registrados Hoy"
          value={todayCheckIns}
          subtitle="Molinetes + Smart QR"
          subtitleAccent
          accentColor="#735EC2"
          visualKey="qr acceso pulso"
          indexSeed={2}
          icon={<QrCode className="w-3.5 h-3.5" />}
          helpId="pulso_vivo.kpi_ingresos"
        />

        <NeonKpiCard
          label="Seguridad & Alertas"
          value={activeEmergencyAlert ? 'SOS Activo' : 'Nominal'}
          subtitle={`${unreadAlertsCount} ${unreadAlertsCount === 1 ? 'alerta sin leer' : 'alertas sin leer'}`}
          subtitleAccent
          accentColor="#C83246"
          visualKey="alerta seguridad emergencia"
          indexSeed={3}
          icon={<ShieldAlert className="w-3.5 h-3.5" />}
          onClick={() => navigateTo(activeEmergencyAlert ? 'emergencias' : 'alertas')}
          showArrowButton
          helpId="pulso_vivo.kpi_seguridad"
        />
      </div>

      {/* Main Split Grid: Facility Matrix + Selected Zone Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Zones List / Grid */}
        <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-7 overflow-hidden ${surfaceCard}`}>
          <div className="p-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-bold">Mapa Operativo de Sectores</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Selecciona un espacio para ajustar aforo, cambiar estado o abrir su módulo.
              </p>
            </div>

            <div
              className={`flex items-center p-0.5 rounded-xl border text-xs overflow-x-auto ${
                isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
              }`}
            >
              {(['Todas', 'En sesión', 'Alta demanda', 'Disponible', 'Mantenimiento'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setZoneFilter(st)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      zoneFilter === st
                        ? 'bg-rose-600 text-white font-semibold'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/[0.08]">
            {filteredZones.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No hay sectores activos cargados para esta sede.
              </div>
            ) : (
              filteredZones.map((zone) => {
                const pct = Math.round((zone.currentCount / zone.capacity) * 100);
                const isSelected = selectedZone?.id === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setSelectedZoneId(zone.id)}
                    className={`w-full p-4 text-left cursor-pointer transition-colors space-y-2.5 ${
                      isSelected
                        ? isDark
                          ? 'bg-[#182032]'
                          : 'bg-slate-100/80'
                        : isDark
                        ? 'hover:bg-white/[0.03]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {zone.sector} ·{' '}
                          <span className={`font-semibold ${getZoneStateColor(zone.state)}`}>
                            {zone.state}
                          </span>
                          {' · '}
                          Supervisa {zone.supervisor}
                        </p>
                        <p className="text-sm font-semibold mt-0.5 truncate">{zone.name}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-mono font-bold tabular-nums text-sm">
                          {zone.currentCount}/{zone.capacity}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400 tabular-nums">{pct}%</p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {zone.currentActivity}
                    </p>

                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          zone.state === 'Mantenimiento'
                            ? 'bg-red-500'
                            : pct >= 85
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Sector Control Inspector & Quick Telemetry */}
        <div className="lg:col-span-5 space-y-5">
          {selectedZone && (
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 space-y-4 ${surfaceCard}`}>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/[0.08]">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Control de Sector · {selectedZone.sector}
                  </p>
                  <h3 className="text-lg font-display font-bold mt-0.5">{selectedZone.name}</h3>
                </div>
                <span className={`text-xs font-semibold ${getZoneStateColor(selectedZone.state)}`}>
                  {selectedZone.state}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="text-slate-500 dark:text-slate-400">Actividad en curso</p>
                <p className="font-medium">{selectedZone.currentActivity}</p>
                <p className="text-slate-500 dark:text-slate-400 pt-1">
                  Próximo bloque: <span className="font-mono tabular-nums">{selectedZone.nextBlock}</span>
                </p>
              </div>

              {/* Real Occupancy Stepper */}
              <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${subtleSurface}`}>
                <div className="text-xs">
                  <p className="text-slate-500 dark:text-slate-400">Aforo en tiempo real</p>
                  <p className="text-base font-mono font-bold tabular-nums mt-0.5">
                    {selectedZone.currentCount} / {selectedZone.capacity} personas
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustZoneCount(selectedZone.id, -1)}
                    className={`w-9 h-9 rounded-xl border font-mono text-sm font-bold cursor-pointer ${
                      isDark ? 'border-white/[0.10] hover:bg-white/10' : 'border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustZoneCount(selectedZone.id, 1)}
                    className="w-9 h-9 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono text-sm font-bold cursor-pointer"
                  >
                    +1
                  </button>
                </div>
              </div>

              {/* Operational State Selector */}
              <div className="space-y-1.5 text-xs">
                <p className="text-slate-500 dark:text-slate-400">Cambiar estado operativo</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['Disponible', 'En sesión', 'Alta demanda', 'Mantenimiento'] as ZoneState[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setZoneState(selectedZone.id, st)}
                        className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                          selectedZone.state === st
                            ? 'border-rose-500 bg-rose-500/10 text-rose-500 font-semibold'
                            : isDark
                            ? 'border-white/[0.08] hover:bg-white/5'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => navigateTo(selectedZone.moduleId)}
                  className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Abrir módulo</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDispatchZoneNotice(selectedZone)}
                  className={`py-2 px-3 rounded-xl border font-medium flex items-center gap-1.5 cursor-pointer ${
                    isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Emitir aviso</span>
                </button>
              </div>
            </div>
          )}

          {/* Hourly Flow Chart */}
          <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 space-y-3 ${surfaceCard}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-display font-bold">Curva Diaria de Sede</h3>
              <div
                className={`flex items-center p-0.5 rounded-xl border text-[11px] ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setChartView('ocupacion')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    chartView === 'ocupacion'
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Ocupación %
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('ingresos')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    chartView === 'ingresos'
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Ingresos/h
                </button>
              </div>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartView === 'ocupacion' ? (
                  <AreaChart data={HOURLY_FLOW_DATA}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'} />
                    <XAxis dataKey="hour" stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                    <YAxis stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="ocupacion"
                      name="Ocupación (%)"
                      stroke="#C83246"
                      fill="#C83246"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={HOURLY_FLOW_DATA}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'} />
                    <XAxis dataKey="hour" stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                    <YAxis stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="ingresos" name="Ingresos por hora" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Live Activity Stream + Staff on Duty */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Live Activity Stream */}
        <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`lg:col-span-7 overflow-hidden ${surfaceCard}`}>
          <div className="p-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Activity className="w-4 h-4 text-rose-500" />
              <span>Flujo de Actividad Reciente</span>
            </h2>
            <button
              type="button"
              onClick={() => setJornada360Open(true)}
              className="text-xs font-medium text-rose-500 hover:underline cursor-pointer flex items-center gap-1"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Jornada 360°</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/[0.08]">
            {liveStreamItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Sin actividad reciente registrada.
              </div>
            ) : (
              liveStreamItems.map((ev) => (
                <div
                  key={ev.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {ev.kind}
                      </span>
                      {' · '}
                      {ev.actor}
                      {' · '}
                      <span className="font-mono tabular-nums">{formatRelative(ev.at)}</span>
                    </p>
                    <p className="mt-0.5 truncate">{ev.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo(ev.mod)}
                    className="text-[11px] font-medium text-rose-500 hover:underline cursor-pointer shrink-0"
                  >
                    Ir
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Staff on Duty */}
        <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`lg:col-span-5 overflow-hidden ${surfaceCard}`}>
          <div className="p-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-500" />
              <span>Guardia y Staff en Turno</span>
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('chat')}
              className="text-xs font-medium text-rose-500 hover:underline cursor-pointer"
            >
              Abrir Chat
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/[0.08]">
            {DUTY_STAFF.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Sin personal de guardia asignado en este turno.
              </div>
            ) : (
              DUTY_STAFF.map((member) => (
                <div
                  key={member.name}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{member.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {member.role} · <span className="text-emerald-500">{member.status}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigateTo('chat')}
                      title={`Mensaje a ${member.name}`}
                      className={`p-2 rounded-xl border cursor-pointer ${
                        isDark ? 'border-white/[0.08] hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startCall('audio', member.name, member.channel)}
                      title={`Llamar a ${member.name}`}
                      className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
