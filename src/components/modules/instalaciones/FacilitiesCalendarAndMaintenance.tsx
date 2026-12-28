import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Plus,
  Settings2,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  FacilityMaintenanceIssueType,
  FacilityMaintenanceProStatus,
  FacilityMaintenanceRecord,
  FacilityRecord,
  FacilityReservationRecord,
} from '../../../types/facilitiesPro';
import {
  computeEndTime,
  validateFacilityReservation,
} from '../../../lib/facilitiesProStore';
import { toLocalDateISO } from '../../../lib/calendarUtils';

interface FacilitiesCalendarAndMaintenanceProps {
  initialTab: 'calendar' | 'maintenance' | 'rules';
  facilities: FacilityRecord[];
  reservations: FacilityReservationRecord[];
  maintenance: FacilityMaintenanceRecord[];
  selectedFacilityId: string | null;
  currentUserId: string;
  currentUserName: string;
  canEditRules: boolean;
  canManageMaint: boolean;
  onClose: () => void;
  onCreateReservation: (res: FacilityReservationRecord) => void;
  onUpdateReservationStatus: (
    id: string,
    status: FacilityReservationRecord['status']
  ) => void;
  onCreateMaintenance: (mnt: FacilityMaintenanceRecord) => void;
  onUpdateMaintenanceStatus: (
    id: string,
    status: FacilityMaintenanceProStatus
  ) => void;
  onUpdateFacilityRules: (
    facilityId: string,
    patch: Partial<FacilityRecord['configuration']>
  ) => void;
}

const ISSUE_TYPES: FacilityMaintenanceIssueType[] = [
  'Equipamiento',
  'Iluminación',
  'Agua / Hidráulico',
  'Eléctrico',
  'Daños',
  'Roturas',
  'Limpieza',
];

const MAINT_STATUSES: FacilityMaintenanceProStatus[] = [
  'En condiciones',
  'Requiere revisión',
  'En mantenimiento',
  'Fuera de servicio',
];

export const FacilitiesCalendarAndMaintenance: React.FC<FacilitiesCalendarAndMaintenanceProps> = ({
  initialTab,
  facilities,
  reservations,
  maintenance,
  selectedFacilityId,
  currentUserId,
  currentUserName,
  canEditRules,
  canManageMaint,
  onClose,
  onCreateReservation,
  onUpdateReservationStatus,
  onCreateMaintenance,
  onUpdateMaintenanceStatus,
  onUpdateFacilityRules,
}) => {
  const [tab, setTab] = useState<'calendar' | 'maintenance' | 'rules'>(initialTab);
  const todayISO = toLocalDateISO(new Date());
  const [dateFilter, setDateFilter] = useState(todayISO);
  const [facFilter, setFacFilter] = useState<string>(
    selectedFacilityId || facilities[0]?.id || ''
  );

  // New reservation form
  const [resFacilityId, setResFacilityId] = useState<string>(
    selectedFacilityId || facilities[0]?.id || ''
  );
  const [resDate, setResDate] = useState(todayISO);
  const [resStart, setResStart] = useState('18:00');
  const [resDuration, setResDuration] = useState(60);
  const [resTitle, setResTitle] = useState('');
  const [resUser, setResUser] = useState(currentUserName || 'Socio SportPro');
  const [resObs, setResObs] = useState('');
  const [resError, setResError] = useState<string | null>(null);

  // New maintenance form
  const [mntFacId, setMntFacId] = useState<string>(
    selectedFacilityId || facilities[0]?.id || ''
  );
  const [mntIssue, setMntIssue] = useState<FacilityMaintenanceIssueType>('Equipamiento');
  const [mntStatus, setMntStatus] = useState<FacilityMaintenanceProStatus>('Requiere revisión');
  const [mntDesc, setMntDesc] = useState('');
  const [mntEquip, setMntEquip] = useState('');
  const [mntDate, setMntDate] = useState(todayISO);

  const selectedFacForRes = facilities.find((f) => f.id === resFacilityId);
  const selectedFacForRules = facilities.find((f) => f.id === facFilter) || facilities[0];

  const dayReservations = useMemo(() => {
    return reservations
      .filter((r) => (!dateFilter || r.date === dateFilter) && (!facFilter || r.facilityId === facFilter))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [reservations, dateFilter, facFilter]);

  const handleSubmitReservation = (e: React.FormEvent) => {
    e.preventDefault();
    const fac = facilities.find((f) => f.id === resFacilityId);
    const endTime = computeEndTime(resStart, resDuration);
    const validation = validateFacilityReservation({
      facility: fac,
      existingReservations: reservations,
      date: resDate,
      startTime: resStart,
      endTime,
    });
    if (!validation.ok) {
      setResError(validation.reason || 'No se pudo validar la reserva.');
      return;
    }

    setResError(null);
    const newRes: FacilityReservationRecord = {
      id: `fres_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      facilityId: fac!.id,
      facilityName: fac!.name,
      institutionId: fac!.institutionId,
      userId: currentUserId,
      userName: resUser.trim() || currentUserName,
      activityId: `act_${Date.now()}`,
      activityTitle: resTitle.trim() || `Reserva ${fac!.name}`,
      date: resDate,
      startTime: resStart,
      endTime,
      durationMin: resDuration,
      status: 'Confirmada',
      responsible: fac!.responsible,
      cost: fac!.configuration.feeAmount || fac!.hourlyRate || 0,
      observations: resObs.trim(),
      createdAt: new Date().toISOString(),
    };
    onCreateReservation(newRes);
    setResTitle('');
    setResObs('');
    setFacFilter(fac!.id);
    setDateFilter(resDate);
  };

  const handleSubmitMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    const fac = facilities.find((f) => f.id === mntFacId);
    if (!fac || !mntDesc.trim()) return;
    const rec: FacilityMaintenanceRecord = {
      id: `fmnt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      facilityId: fac.id,
      facilityName: fac.name,
      institutionId: fac.institutionId,
      responsibleId: currentUserId,
      responsibleName: currentUserName,
      issueType: mntIssue,
      description: mntDesc.trim(),
      status: mntStatus,
      lastInspectionDate: todayISO,
      scheduledDate: mntDate,
      createdAt: new Date().toISOString(),
      observations: '',
      associatedEquipment: mntEquip.trim() || fac.equipment[0] || 'Instalación general',
    };
    onCreateMaintenance(rec);
    setMntDesc('');
    setMntEquip('');
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-white/[0.12] bg-[#0B0E14] text-slate-100 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-[#121620] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-5 h-5 text-rose-500" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wide text-white">
                Agenda, Reservas & Mantenimiento Técnico
              </h3>
              <p className="text-[11px] text-slate-400">
                Sincronización en tiempo real con disponibilidad de espacios y módulo Turnos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-black/50 border border-white/[0.1] text-xs">
              <button
                type="button"
                onClick={() => setTab('calendar')}
                className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                  tab === 'calendar' ? 'bg-rose-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Reservas ({reservations.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('maintenance')}
                className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                  tab === 'maintenance' ? 'bg-rose-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Mantenimiento ({maintenance.length})
              </button>
              {canEditRules && (
                <button
                  type="button"
                  onClick={() => setTab('rules')}
                  className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                    tab === 'rules' ? 'bg-rose-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Reglas & Tarifas
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {tab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: New Booking Form */}
              <form
                onSubmit={handleSubmitReservation}
                className="lg:col-span-5 p-4 rounded-xl bg-[#111622] border border-white/[0.08] space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white">Nueva Reserva de Espacio</h4>
                  {selectedFacForRes && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        selectedFacForRes.status === 'Disponible'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : selectedFacForRes.status === 'Mantenimiento' ||
                            selectedFacForRes.status === 'Fuera de servicio'
                          ? 'bg-red-500/20 text-red-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {selectedFacForRes.status}
                    </span>
                  )}
                </div>

                {(selectedFacForRes?.status === 'Mantenimiento' ||
                  selectedFacForRes?.status === 'Fuera de servicio') && (
                  <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                    <span>
                      Espacio bloqueado por estado <strong>{selectedFacForRes.status}</strong>. Las reservas están suspendidas hasta finalizar el parte técnico.
                    </span>
                  </div>
                )}

                {resError && (
                  <div className="p-2.5 rounded-lg bg-rose-600/20 border border-rose-500/40 text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                    <span>{resError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-slate-400 mb-1">Instalación</label>
                  <select
                    value={resFacilityId}
                    onChange={(e) => {
                      setResFacilityId(e.target.value);
                      setResError(null);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">Fecha</label>
                    <input
                      type="date"
                      value={resDate}
                      onChange={(e) => setResDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Inicio / Duración</label>
                    <div className="flex gap-1.5">
                      <input
                        type="time"
                        value={resStart}
                        onChange={(e) => setResStart(e.target.value)}
                        className="w-full px-2 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                      />
                      <select
                        value={resDuration}
                        onChange={(e) => setResDuration(Number(e.target.value))}
                        className="px-2 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                      >
                        <option value={30}>30m</option>
                        <option value={60}>60m</option>
                        <option value={90}>90m</option>
                        <option value={120}>120m</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Actividad / Motivo</label>
                  <input
                    type="text"
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="Ej: Entrenamiento Sub-17 / Partido Socios"
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Solicitante / Equipo</label>
                  <input
                    type="text"
                    value={resUser}
                    onChange={(e) => setResUser(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Observaciones</label>
                  <input
                    type="text"
                    value={resObs}
                    onChange={(e) => setResObs(e.target.value)}
                    placeholder="Iluminación, material deportivo, árbitro..."
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Confirmar Reserva & Sincronizar Turnos</span>
                </button>
              </form>

              {/* Right: Timeline & Filters */}
              <div className="lg:col-span-7 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#111622] border border-white/[0.08]">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={facFilter}
                      onChange={(e) => setFacFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                    >
                      <option value="">Todas las instalaciones</option>
                      {facilities.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setDateFilter('')}
                      className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 cursor-pointer"
                    >
                      Ver todas las fechas
                    </button>
                  </div>

                  {/* Color code legend */}
                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" /> Disponible
                    </span>
                    <span className="flex items-center gap-1 text-rose-400">
                      <span className="w-2 h-2 rounded-full bg-rose-500" /> En curso
                    </span>
                    <span className="flex items-center gap-1 text-amber-300">
                      <span className="w-2 h-2 rounded-full bg-amber-400" /> Reservado
                    </span>
                  </div>
                </div>

                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {dayReservations.length === 0 ? (
                    <div className="p-8 rounded-xl border border-dashed border-white/[0.12] text-center text-slate-400">
                      No hay reservas registradas para el filtro actual. Todos los bloques horarios están disponibles.
                    </div>
                  ) : (
                    dayReservations.map((r) => (
                      <div
                        key={r.id}
                        className="p-3 rounded-xl bg-[#111622] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-white/[0.08] font-mono font-bold text-white">
                              {r.date} · {r.startTime}–{r.endTime}
                            </span>
                            <span className="font-bold text-white truncate">{r.activityTitle}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                r.status === 'En curso'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : r.status === 'Confirmada'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : r.status === 'Cancelada'
                                  ? 'bg-slate-600/30 text-slate-400 line-through'
                                  : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {r.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {r.facilityName} · Solicitante: {r.userName} · Resp: {r.responsible}
                            {r.cost > 0 ? ` · ARS$ ${r.cost.toLocaleString('es-AR')}` : ''}
                          </div>
                        </div>

                        {r.status !== 'Cancelada' && r.status !== 'Finalizada' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateReservationStatus(r.id, 'Finalizada')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Finalizar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateReservationStatus(r.id, 'Cancelada')}
                              className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Cancelar</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'maintenance' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              {canManageMaint && (
                <form
                  onSubmit={handleSubmitMaintenance}
                  className="lg:col-span-5 p-4 rounded-xl bg-[#111622] border border-white/[0.08] space-y-3"
                >
                  <h4 className="font-bold text-sm text-white flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-orange-400" />
                    <span>Reportar Incidencia / Orden Técnica</span>
                  </h4>

                  <div>
                    <label className="block text-slate-400 mb-1">Instalación</label>
                    <select
                      value={mntFacId}
                      onChange={(e) => setMntFacId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                    >
                      {facilities.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 mb-1">Tipo de problema</label>
                      <select
                        value={mntIssue}
                        onChange={(e) =>
                          setMntIssue(e.target.value as FacilityMaintenanceIssueType)
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                      >
                        {ISSUE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Impacto operativo</label>
                      <select
                        value={mntStatus}
                        onChange={(e) =>
                          setMntStatus(e.target.value as FacilityMaintenanceProStatus)
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                      >
                        {MAINT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Descripción técnica</label>
                    <input
                      type="text"
                      value={mntDesc}
                      onChange={(e) => setMntDesc(e.target.value)}
                      placeholder="Ej: Falla en reflector LED torre norte o pérdida hidráulica"
                      required
                      className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 mb-1">Equipamiento asociado</label>
                      <input
                        type="text"
                        value={mntEquip}
                        onChange={(e) => setMntEquip(e.target.value)}
                        placeholder="Tablero / Red / Bomba"
                        className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Fecha programada</label>
                      <input
                        type="date"
                        value={mntDate}
                        onChange={(e) => setMntDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold cursor-pointer"
                  >
                    Registrar & Actualizar Estado de Instalación
                  </button>
                </form>
              )}

              <div className={`${canManageMaint ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-2.5`}>
                {maintenance.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-[#111622] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white">{m.facilityName}</span>
                        <span className="px-2 py-0.5 rounded bg-white/[0.06] text-slate-300 font-mono text-[10px]">
                          {m.issueType}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            m.status === 'En condiciones'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : m.status === 'Fuera de servicio'
                              ? 'bg-red-500/20 text-red-300'
                              : m.status === 'En mantenimiento'
                              ? 'bg-orange-500/20 text-orange-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {m.status}
                        </span>
                      </div>
                      <p className="text-slate-300">{m.description}</p>
                      <div className="text-[11px] text-slate-400">
                        Equipamiento: {m.associatedEquipment} · Prog: {m.scheduledDate} · Resp: {m.responsibleName}
                      </div>
                    </div>

                    {canManageMaint && (
                      <select
                        value={m.status}
                        onChange={(e) =>
                          onUpdateMaintenanceStatus(
                            m.id,
                            e.target.value as FacilityMaintenanceProStatus
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.12] text-white font-semibold"
                      >
                        {MAINT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'rules' && canEditRules && selectedFacForRules && (
            <div className="p-4 rounded-xl bg-[#111622] border border-white/[0.08] space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-rose-500" />
                  <span>Reglas de Uso, Tarifas y Políticas de Reserva</span>
                </h4>
                <select
                  value={selectedFacForRules.id}
                  onChange={(e) => setFacFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                >
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Anticipación mínima (hs)</label>
                  <input
                    type="number"
                    min={0}
                    value={selectedFacForRules.configuration.minAdvanceHours}
                    onChange={(e) =>
                      onUpdateFacilityRules(selectedFacForRules.id, {
                        minAdvanceHours: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Duración turno estándar (min)</label>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    value={selectedFacForRules.configuration.slotDurationMin}
                    onChange={(e) =>
                      onUpdateFacilityRules(selectedFacForRules.id, {
                        slotDurationMin: Number(e.target.value) || 60,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Arancel / Tarifa (ARS$)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={selectedFacForRules.configuration.feeAmount}
                    onChange={(e) =>
                      onUpdateFacilityRules(selectedFacForRules.id, {
                        feeAmount: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Cancelación sin cargo (hs)</label>
                  <input
                    type="number"
                    min={0}
                    value={selectedFacForRules.configuration.cancellationHours}
                    onChange={(e) =>
                      onUpdateFacilityRules(selectedFacForRules.id, {
                        cancellationHours: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Prioridad de reserva</label>
                  <input
                    type="text"
                    value={selectedFacForRules.configuration.priorityRole}
                    onChange={(e) =>
                      onUpdateFacilityRules(selectedFacForRules.id, {
                        priorityRole: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#090C11] border border-white/[0.1] w-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedFacForRules.configuration.allowReservations}
                      onChange={(e) =>
                        onUpdateFacilityRules(selectedFacForRules.id, {
                          allowReservations: e.target.checked,
                        })
                      }
                    />
                    <span className="font-semibold text-white">Permitir reservas públicas</span>
                  </label>
                </div>
              </div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Los cambios se guardan automáticamente en la institución actual.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
