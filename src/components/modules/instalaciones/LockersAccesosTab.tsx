import React, { useMemo, useState } from 'react';
import {
  DoorOpen,
  KeyRound,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  AccessGateLog,
  LockerRecord,
  LockerStatus,
} from '../../../lib/instalacionesUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface LockersAccesosTabProps {
  lockers: LockerRecord[];
  accessLogs: AccessGateLog[];
  onChangeLockers: (next: LockerRecord[]) => void;
  onChangeAccessLogs: (next: AccessGateLog[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

export const LockersAccesosTab: React.FC<LockersAccesosTabProps> = ({
  lockers,
  accessLogs,
  onChangeLockers,
  onChangeAccessLogs,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution, openSmartQR } = useSportPro();

  const [sectorFilter, setSectorFilter] = useState('Todos');
  const [statusFilter, setStatusFilter] = useState<'Todos' | LockerStatus>('Todos');
  const [holderInputs, setHolderInputs] = useState<Record<string, string>>({});
  const [dniInputs, setDniInputs] = useState<Record<string, string>>({});

  // Gate turnstile simulator
  const [gateName, setGateName] = useState('Acceso Smart Gym');
  const [gatePerson, setGatePerson] = useState('');
  const [gateCred, setGateCred] = useState('');
  const [gateDirection, setGateDirection] = useState<'Ingreso' | 'Egreso'>('Ingreso');
  const [gateAllowed, setGateAllowed] = useState(true);

  const sectors = useMemo(
    () => ['Todos', ...Array.from(new Set(lockers.map((l) => l.sector)))],
    [lockers]
  );

  const filteredLockers = useMemo(() => {
    return lockers.filter((l) => {
      if (sectorFilter !== 'Todos' && l.sector !== sectorFilter) return false;
      if (statusFilter !== 'Todos' && l.status !== statusFilter) return false;
      return true;
    });
  }, [lockers, sectorFilter, statusFilter]);

  const kpis = useMemo(() => {
    const libres = lockers.filter((l) => l.status === 'Libre').length;
    const ocupados = lockers.filter((l) => l.status === 'Ocupado').length;
    const mant = lockers.filter((l) => l.status === 'Mantenimiento').length;
    return { total: lockers.length, libres, ocupados, mant, logsCount: accessLogs.length };
  }, [lockers, accessLogs]);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const handleAddLocker = () => {
    const nextNum = String(lockers.length + 1).padStart(2, '0');
    const created: LockerRecord = {
      id: `LK-${nextNum}`,
      sector: sectorFilter === 'Todos' ? 'Smart Gym' : sectorFilter,
      holder: 'Disponible',
      holderDni: '',
      keyTag: `NFC-${200 + lockers.length + 1}`,
      status: 'Libre',
      assignedUntil: '',
    };
    onChangeLockers([...lockers, created]);
    onAudit('Alta Locker', `${created.id} creado en ${created.sector}`);
    onToast(`Casillero ${created.id} agregado.`);
  };

  const handleAssignOrRelease = (lk: LockerRecord) => {
    if (lk.status === 'Libre') {
      const holder = (holderInputs[lk.id] || '').trim() || 'Socio Turno Actual';
      const dni = (dniInputs[lk.id] || '').trim() || '-';
      const valid = new Date();
      valid.setDate(valid.getDate() + 30);
      const validISO = valid.toISOString().slice(0, 10);
      onChangeLockers(
        lockers.map((x) =>
          x.id === lk.id
            ? { ...x, status: 'Ocupado', holder, holderDni: dni, assignedUntil: validISO }
            : x
        )
      );
      onSyncItem(`Locker ${lk.id} · ${holder}`, `${lk.sector} · Tag ${lk.keyTag}`, 'Ocupado', lk.id);
      onAudit('Asignación Locker', `${lk.id} asignado a ${holder}`);
      onToast(`Casillero ${lk.id} asignado a ${holder}.`);
    } else {
      onChangeLockers(
        lockers.map((x) =>
          x.id === lk.id ? { ...x, status: 'Libre', holder: 'Disponible', holderDni: '', assignedUntil: '' } : x
        )
      );
      onAudit('Liberación Locker', `${lk.id} liberado`);
      onToast(`Casillero ${lk.id} disponible nuevamente.`);
    }
  };

  const handleToggleMaintenance = (lk: LockerRecord) => {
    const nextStatus: LockerStatus = lk.status === 'Mantenimiento' ? 'Libre' : 'Mantenimiento';
    onChangeLockers(
      lockers.map((x) =>
        x.id === lk.id
          ? {
              ...x,
              status: nextStatus,
              holder: nextStatus === 'Mantenimiento' ? 'Bloqueo por mantenimiento' : 'Disponible',
              holderDni: '',
            }
          : x
      )
    );
    onAudit('Mantenimiento Locker', `${lk.id} → ${nextStatus}`);
  };

  const handleRegisterGatePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gatePerson.trim()) return;
    const nowTime = new Date().toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const entry: AccessGateLog = {
      id: `acc_${Date.now()}`,
      timestamp: nowTime,
      personName: gatePerson.trim(),
      credentialCode: gateCred.trim() || 'QR-SOCIO',
      gate: gateName,
      direction: gateDirection,
      result: gateAllowed ? 'Permitido' : 'Denegado',
      reason: gateAllowed ? 'Pase habilitado en molinete' : 'Cuota o apto pendiente',
    };
    onChangeAccessLogs([entry, ...accessLogs]);
    onSyncItem(
      `${entry.direction}: ${entry.personName}`,
      `${entry.gate} · ${entry.credentialCode}`,
      entry.result,
      entry.timestamp
    );
    onAudit('Control Molinete', `${entry.gate} · ${entry.personName} (${entry.result})`);
    setGatePerson('');
    setGateCred('');
    onToast(`Movimiento en ${entry.gate}: ${entry.result}`);
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Casilleros Totales"
          value={kpis.total}
          subtitle={`${kpis.libres} libres ahora`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="sede vestuario locker"
          indexSeed={0}
          helpId="lockers_accesos.kpi_totales"
          icon={<KeyRound className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Ocupados"
          value={kpis.ocupados}
          subtitle="Con llave / NFC asignada"
          subtitleAccent
          accentColor="#C96846"
          visualKey="gym fuerza"
          indexSeed={1}
          helpId="lockers_accesos.kpi_ocupados"
          icon={<ShieldCheck className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="En Mantenimiento"
          value={kpis.mant}
          subtitle="Cerradura / bisagra"
          subtitleAccent
          accentColor="#C83246"
          visualKey="alerta taller"
          indexSeed={2}
          helpId="lockers_accesos.kpi_mantenimiento"
          icon={<Wrench className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Pases en Molinete"
          value={kpis.logsCount}
          subtitle="Trazabilidad horaria"
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="acceso qr molinete"
          indexSeed={3}
          helpId="lockers_accesos.kpi_molinete"
          icon={<DoorOpen className="w-3.5 h-3.5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Plano de Lockers */}
        <div className={`lg:col-span-2 p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {sectors.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectorFilter(sec)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    sectorFilter === sec
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Todos' | LockerStatus)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
              >
                <option value="Todos">Todos los estados</option>
                <option value="Libre">Libre</option>
                <option value="Ocupado">Ocupado</option>
                <option value="Mantenimiento">Mantenimiento</option>
              </select>
              <button
                type="button"
                onClick={handleAddLocker}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Locker</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {filteredLockers.map((lk) => {
              const lkNeon =
                lk.status === 'Libre'
                  ? '#2E8B6D'
                  : lk.status === 'Ocupado'
                  ? '#C96846'
                  : '#C83246';
              return (
              <div
                key={lk.id}
                className="p-3.5 sp-neon-card space-y-2"
                style={{ '--neon-accent': lkNeon } as React.CSSProperties}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono">
                    <KeyRound className="w-3.5 h-3.5 text-rose-500" />
                    <span className="font-bold">{lk.id}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-[11px] text-slate-500">{lk.keyTag}</span>
                  </div>
                  <span
                    className={`font-semibold text-[11px] ${
                      lk.status === 'Libre'
                        ? 'text-emerald-500'
                        : lk.status === 'Ocupado'
                        ? 'text-amber-400'
                        : 'text-rose-500'
                    }`}
                  >
                    {lk.status}
                  </span>
                </div>

                <div>
                  <p className="font-semibold truncate">{lk.holder}</p>
                  <p className="text-[11px] text-slate-500">
                    {lk.sector}
                    {lk.assignedUntil ? ` · Vence ${lk.assignedUntil}` : ''}
                  </p>
                </div>

                {lk.status === 'Libre' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={holderInputs[lk.id] || ''}
                      onChange={(e) => setHolderInputs((p) => ({ ...p, [lk.id]: e.target.value }))}
                      placeholder="Nombre socio / atleta"
                      className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={dniInputs[lk.id] || ''}
                      onChange={(e) => setDniInputs((p) => ({ ...p, [lk.id]: e.target.value }))}
                      placeholder="DNI (opcional)"
                      className={`px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
                    />
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={lk.status === 'Mantenimiento'}
                    onClick={() => handleAssignOrRelease(lk)}
                    className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {lk.status === 'Libre' ? 'Asignar Llave' : 'Liberar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleMaintenance(lk)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-400 hover:text-amber-400 cursor-pointer"
                    title="Alternar mantenimiento"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openSmartQR({
                        code: lk.id,
                        type: 'facility',
                        institutionId: activeInstitution.id,
                        targetId: lk.id,
                        title: `Casillero ${lk.id} (${lk.sector})`,
                        subtitle: `${activeInstitution.name} · Tag ${lk.keyTag}`,
                        metadata: {
                          Estado: lk.status,
                          Titular: lk.holder,
                          Sector: lk.sector,
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 cursor-pointer"
                    title="QR Locker"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-500" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {/* Control de Molinetes */}
        <div className={`p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <DoorOpen className="w-4 h-4 text-rose-500" />
            <span>Control de Molinetes & Ingresos</span>
          </h3>

          <form onSubmit={handleRegisterGatePass} className="space-y-2.5 text-xs">
            <select
              value={gateName}
              onChange={(e) => setGateName(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
            >
              <option>Acceso Smart Gym</option>
              <option>Molinete Principal</option>
              <option>Sector Campo</option>
              <option>Vestuario Local</option>
            </select>
            <input
              type="text"
              required
              value={gatePerson}
              onChange={(e) => setGatePerson(e.target.value)}
              placeholder="Socio / Deportista / Visita *"
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={gateCred}
                onChange={(e) => setGateCred(e.target.value)}
                placeholder="Credencial / QR"
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <select
                value={gateDirection}
                onChange={(e) => setGateDirection(e.target.value as 'Ingreso' | 'Egreso')}
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              >
                <option value="Ingreso">Ingreso</option>
                <option value="Egreso">Egreso</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={gateAllowed}
                onChange={(e) => setGateAllowed(e.target.checked)}
              />
              <span>Credencial habilitada (Permitir paso)</span>
            </label>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer"
            >
              Registrar Movimiento
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10 max-h-72 overflow-y-auto pr-1 text-xs">
            {accessLogs.map((log) => (
              <div key={log.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1.5">
                    {log.result === 'Permitido' ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                    )}
                    {log.personName}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">{log.timestamp}</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {log.gate} · {log.direction} · {log.credentialCode} ·{' '}
                  <span className={log.result === 'Permitido' ? 'text-emerald-500' : 'text-rose-500'}>
                    {log.result}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
