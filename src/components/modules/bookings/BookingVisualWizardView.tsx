import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Plus,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { addDaysToISO, buildWeekDays, toLocalDateISO } from '../../../lib/calendarUtils';
import {
  BookingPaymentStatus,
  BookingSlot,
  FacilityResource,
  computeEffectiveSlotStatus,
  formatBillingPeriodLabel,
  formatMoney,
  formatShortDateDDMMYYYY,
  getBookedCount,
  getWeekdayNameES,
} from '../../../lib/bookingsUtils';

interface KnownPersonOption {
  id: string;
  name: string;
  doc: string;
  category: string;
}

interface ActivityOption {
  key: string;
  title: string;
  description: string;
  facilityId?: string;
  facilityName?: string;
  coachName?: string;
  priceLabel?: string;
}

interface BookingVisualWizardViewProps {
  isDark: boolean;
  currency: string;
  slots: BookingSlot[];
  facilities: FacilityResource[];
  selectedDateISO: string;
  onChangeDateISO: (dateISO: string) => void;
  selectedSlotId: string | null;
  onSelectSlotId: (slotId: string | null) => void;
  knownPeople: KnownPersonOption[];
  onConfirmReservation: (params: {
    slot: BookingSlot;
    memberName: string;
    memberDoc: string;
    category: string;
    paymentStatus: BookingPaymentStatus;
  }) => Promise<string | null>;
  onOpenCreateSlot: (presetFacility?: FacilityResource, presetDateISO?: string) => void;
  onOpenGridManagement: () => void;
}

export const BookingVisualWizardView: React.FC<BookingVisualWizardViewProps> = ({
  isDark,
  currency,
  slots,
  facilities,
  selectedDateISO,
  onChangeDateISO,
  selectedSlotId,
  onSelectSlotId,
  knownPeople,
  onConfirmReservation,
  onOpenCreateSlot,
  onOpenGridManagement,
}) => {
  const todayISO = toLocalDateISO(new Date());

  // Build unique activity list combining scheduled slots + active facilities
  const activityOptions = useMemo<ActivityOption[]>(() => {
    const map = new Map<string, ActivityOption>();

    for (const s of slots) {
      const k = s.activityTitle.trim();
      if (!k || map.has(k)) continue;
      const fac = facilities.find((f) => f.id === s.facilityId);
      const descParts = [
        s.notes?.trim() || fac?.surfaceOrEquipment || '',
        s.facilityName ? `Espacio: ${s.facilityName}` : '',
        s.coachName ? `Prof. ${s.coachName}` : '',
        s.price > 0
          ? `Arancel: ${formatMoney(s.price, currency, s.billingPeriod)} (${formatBillingPeriodLabel(s.billingPeriod)})`
          : 'Incluido en cuota',
      ].filter(Boolean);
      map.set(k, {
        key: k,
        title: k,
        description: descParts.join(' · '),
        facilityId: s.facilityId,
        facilityName: s.facilityName,
        coachName: s.coachName,
        priceLabel: formatMoney(s.price, currency, s.billingPeriod),
      });
    }

    for (const f of facilities) {
      if (!f.active) continue;
      const existingByFac = Array.from(map.values()).some((a) => a.facilityId === f.id);
      if (!existingByFac) {
        const k = `fac::${f.id}`;
        map.set(k, {
          key: k,
          title: f.name,
          description: `${f.zone} · ${f.surfaceOrEquipment} · Cupo base ${f.defaultCapacity}`,
          facilityId: f.id,
          facilityName: f.name,
          priceLabel: formatMoney(f.hourlyRate, currency),
        });
      }
    }

    return Array.from(map.values());
  }, [slots, facilities, currency]);

  const [selectedActivityKey, setSelectedActivityKey] = useState<string>('__ALL__');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [memberName, setMemberName] = useState('');
  const [memberDoc, setMemberDoc] = useState('');
  const [memberCategory, setMemberCategory] = useState('Socio Activo');
  const [paymentStatus, setPaymentStatus] = useState<BookingPaymentStatus>('Incluido en cuota');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedReceipt, setConfirmedReceipt] = useState<{
    code: string;
    memberName: string;
    slot: BookingSlot;
  } | null>(null);

  // Default to first activity once loaded if __ALL__ and activities exist
  useEffect(() => {
    if (selectedActivityKey === '__ALL__' && activityOptions.length > 0) {
      setSelectedActivityKey(activityOptions[0].key);
    } else if (
      selectedActivityKey !== '__ALL__' &&
      activityOptions.length > 0 &&
      !activityOptions.some((a) => a.key === selectedActivityKey)
    ) {
      setSelectedActivityKey(activityOptions[0].key);
    }
  }, [activityOptions, selectedActivityKey]);

  const currentActivity = useMemo(
    () => activityOptions.find((a) => a.key === selectedActivityKey) || null,
    [activityOptions, selectedActivityKey]
  );

  // Filter slots matching chosen activity
  const activityMatchingSlots = useMemo(() => {
    if (selectedActivityKey === '__ALL__' || !currentActivity) return slots;
    if (selectedActivityKey.startsWith('fac::')) {
      return slots.filter((s) => s.facilityId === currentActivity.facilityId);
    }
    return slots.filter((s) => s.activityTitle.trim() === currentActivity.title);
  }, [slots, selectedActivityKey, currentActivity]);

  // 7 days of active week (Monday to Sunday)
  const weekDays = useMemo(() => buildWeekDays(selectedDateISO), [selectedDateISO]);

  // Slots for the chosen day & activity
  const daySlots = useMemo(() => {
    return activityMatchingSlots
      .filter((s) => s.dateISO === selectedDateISO)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [activityMatchingSlots, selectedDateISO]);

  // Selected slot inside daySlots
  const chosenSlot = useMemo(() => {
    return daySlots.find((s) => s.id === selectedSlotId) || null;
  }, [daySlots, selectedSlotId]);

  // Auto-select first available slot when changing day/activity if current isn't in daySlots
  useEffect(() => {
    if (daySlots.length === 0) {
      if (selectedSlotId) onSelectSlotId(null);
      return;
    }
    if (!daySlots.some((s) => s.id === selectedSlotId)) {
      const firstOpen = daySlots.find((s) => computeEffectiveSlotStatus(s) === 'Abierto');
      onSelectSlotId(firstOpen ? firstOpen.id : null);
    }
  }, [daySlots, selectedSlotId, onSelectSlotId]);

  // Sync default payment status when chosenSlot changes
  useEffect(() => {
    if (chosenSlot) {
      setPaymentStatus(chosenSlot.price > 0 ? 'Pagado' : 'Incluido en cuota');
    }
  }, [chosenSlot?.id, chosenSlot?.price]);

  const effectiveStep: 1 | 2 | 3 =
    wizardStep === 3 ? 3 : chosenSlot ? 2 : 1;

  const availableCount = daySlots.filter((s) => computeEffectiveSlotStatus(s) === 'Abierto').length;
  const occupiedCount = daySlots.length - availableCount;

  // Color system matching attached reference (light) + crisp dark-mode counterpart
  const outerCard = isDark
    ? 'rounded-2xl border border-white/[0.10] bg-[#121722] text-slate-100 shadow-xl'
    : 'rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm';

  const sectionHeaderBar = isDark
    ? 'flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#16233A] px-3.5 py-2 text-xs font-semibold text-slate-100'
    : 'flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#E6EFFA] px-3.5 py-2 text-xs font-semibold text-[#13294B]';

  const inputCls = isDark
    ? 'w-full rounded-lg border border-white/[0.12] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0A58CA] focus:outline-none';

  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const handleConfirmStep3Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenSlot || !memberName.trim()) return;
    setSubmitting(true);
    try {
      const code = await onConfirmReservation({
        slot: chosenSlot,
        memberName: memberName.trim(),
        memberDoc: memberDoc.trim(),
        category: memberCategory,
        paymentStatus,
      });
      if (code) {
        setConfirmedReceipt({
          code,
          memberName: memberName.trim(),
          slot: chosenSlot,
        });
        setMemberName('');
        setMemberDoc('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`${outerCard} p-5 sm:p-6 space-y-5`}>
      {/* TOP 3-STEP STEPPER (Matching attached reference) */}
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 pt-1 pb-2">
        {[
          { num: 1 as const, label: 'Seleccionar Actividad' },
          { num: 2 as const, label: 'Elegir Fecha y Horario' },
          { num: 3 as const, label: 'Confirmar Turno' },
        ].map((step, idx) => {
          const isCurrent = effectiveStep === step.num;
          const isDone = effectiveStep > step.num || Boolean(confirmedReceipt);
          return (
            <React.Fragment key={step.num}>
              <button
                type="button"
                onClick={() => {
                  if (step.num < 3) {
                    setConfirmedReceipt(null);
                    setWizardStep(step.num);
                  } else if (chosenSlot) {
                    setWizardStep(3);
                  }
                }}
                className="flex flex-col items-center gap-1.5 text-center cursor-pointer group shrink-0"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-colors ${
                    isCurrent || isDone
                      ? 'bg-[#0A58CA] text-white shadow-sm'
                      : isDark
                      ? 'border border-white/20 bg-[#0B0E14] text-slate-400'
                      : 'border border-slate-300 bg-white text-slate-500'
                  }`}
                >
                  {isDone && step.num < effectiveStep ? <Check className="h-3.5 w-3.5" /> : step.num}
                </span>
                <span
                  className={`text-[11px] sm:text-xs font-medium whitespace-nowrap ${
                    isCurrent || isDone
                      ? isDark
                        ? 'text-white font-semibold'
                        : 'text-slate-900 font-semibold'
                      : mutedCls
                  }`}
                >
                  {step.label}
                </span>
              </button>
              {idx < 2 && (
                <div
                  className={`h-px flex-1 -mt-5 transition-colors ${
                    effectiveStep > step.num
                      ? 'bg-[#0A58CA]'
                      : isDark
                      ? 'bg-white/10'
                      : 'bg-slate-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* STEP 3: CONFIRMATION SCREEN OR RECEIPT */}
      {wizardStep === 3 && chosenSlot ? (
        confirmedReceipt ? (
          <div className="mx-auto max-w-xl py-6 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-500">
                Turno Confirmado · {confirmedReceipt.code}
              </p>
              <h3 className="mt-1 text-lg font-bold">
                Reserva registrada para {confirmedReceipt.memberName}
              </h3>
              <p className={`mt-1 text-xs ${mutedCls}`}>
                {confirmedReceipt.slot.activityTitle} · {confirmedReceipt.slot.facilityName} ·{' '}
                {getWeekdayNameES(confirmedReceipt.slot.dateISO)}{' '}
                {formatShortDateDDMMYYYY(confirmedReceipt.slot.dateISO)} a las{' '}
                {confirmedReceipt.slot.startTime} hs
              </p>
            </div>

            <div
              className={`rounded-xl border p-4 text-left text-xs space-y-1.5 ${
                isDark ? 'border-white/10 bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex justify-between">
                <span className={mutedCls}>Código de Reserva</span>
                <span className="font-mono font-bold tabular-nums">{confirmedReceipt.code}</span>
              </div>
              <div className="flex justify-between">
                <span className={mutedCls}>Horario</span>
                <span className="font-mono font-semibold tabular-nums">
                  {confirmedReceipt.slot.startTime} - {confirmedReceipt.slot.endTime} hs
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedCls}>Arancel</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatMoney(
                    confirmedReceipt.slot.price,
                    currency,
                    confirmedReceipt.slot.billingPeriod
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmedReceipt(null);
                  setWizardStep(1);
                }}
                className="rounded-lg bg-[#0A58CA] hover:bg-[#0847A6] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Reservar Otro Turno
              </button>
              <button
                type="button"
                onClick={onOpenGridManagement}
                className={`rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer ${
                  isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                Ver en Grilla de Turnos
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleConfirmStep3Submit(e)} className="space-y-4">
            <div className={sectionHeaderBar}>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#0A58CA]" />
                <span>3. Confirmar Datos del Socio / Atleta y Reserva</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {getBookedCount(chosenSlot)}/{chosenSlot.capacity} cupos ocupados
              </span>
            </div>

            {/* Summary Banner */}
            <div
              className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs ${
                isDark
                  ? 'border-blue-500/30 bg-[#142038] text-slate-100'
                  : 'border-[#D6E4F7] bg-[#EEF4FC] text-[#13294B]'
              }`}
            >
              <Info className="h-4 w-4 shrink-0 text-[#0A58CA] mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Resumen del turno seleccionado:</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5 opacity-75" />
                    Actividad: <strong>{chosenSlot.activityTitle}</strong> ({chosenSlot.facilityName})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5 opacity-75" />
                    Fecha:{' '}
                    <strong>
                      {getWeekdayNameES(chosenSlot.dateISO)} {formatShortDateDDMMYYYY(chosenSlot.dateISO)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="h-3.5 w-3.5 opacity-75" />
                    Horario:{' '}
                    <strong>
                      {chosenSlot.startTime} - {chosenSlot.endTime} hs
                    </strong>
                  </span>
                  <span className="font-mono tabular-nums">
                    Arancel:{' '}
                    <strong>
                      {formatMoney(chosenSlot.price, currency, chosenSlot.billingPeriod)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Member / Athlete Picker */}
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                isDark ? 'border-white/10 bg-[#0B0E14]' : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <UserPlus className="h-4 w-4 text-[#0A58CA]" />
                <span>Asignar Turno a Socio o Deportista</span>
              </div>

              {knownPeople.length > 0 && (
                <div>
                  <label className={`mb-1 block text-[11px] font-medium ${mutedCls}`}>
                    Buscar del Padrón Central (opcional)
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      const found = knownPeople.find((p) => p.id === e.target.value);
                      if (found) {
                        setMemberName(found.name);
                        setMemberDoc(found.doc);
                        setMemberCategory(found.category);
                      }
                    }}
                    className={inputCls}
                  >
                    <option value="">Seleccionar socio / jugador registrado...</option>
                    {knownPeople.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.category} ({p.doc})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={`mb-1 block text-[11px] font-medium ${mutedCls}`}>
                    Nombre y Apellido *
                  </label>
                  <input
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Ej. Lucas Martínez"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-medium ${mutedCls}`}>
                    DNI o Teléfono
                  </label>
                  <input
                    value={memberDoc}
                    onChange={(e) => setMemberDoc(e.target.value)}
                    placeholder="Ej. 38.450.120"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] font-medium ${mutedCls}`}>
                    Modalidad de Pago
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as BookingPaymentStatus)}
                    className={inputCls}
                  >
                    <option value="Incluido en cuota">Incluido en cuota</option>
                    <option value="Pagado">
                      Pagado ({formatMoney(chosenSlot.price, currency, chosenSlot.billingPeriod)})
                    </option>
                    <option value="Pendiente">Pendiente de cobro</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer ${
                  isDark
                    ? 'border-white/15 bg-[#0B0E14] text-slate-200 hover:bg-white/5'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver
              </button>

              <button
                type="submit"
                disabled={submitting || !memberName.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A58CA] hover:bg-[#0847A6] disabled:opacity-50 px-5 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer"
              >
                <Check className="h-4 w-4" />
                {submitting ? 'Registrando...' : 'Confirmar Reserva'}
              </button>
            </div>
          </form>
        )
      ) : (
        /* STEPS 1 & 2 SCREEN (Exact match to attached layout) */
        <div className="space-y-4">
          {/* 1. Seleccioná la actividad */}
          <div className="space-y-3">
            <div className={sectionHeaderBar}>
              <span className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-[#0A58CA]" />
                <span>1. Seleccioná la actividad</span>
              </span>
              <button
                type="button"
                onClick={() => onOpenCreateSlot(undefined, selectedDateISO)}
                className="inline-flex items-center gap-1 rounded-md bg-[#0A58CA] hover:bg-[#0847A6] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Crear Nuevo Turno
              </button>
            </div>

            {activityOptions.length === 0 ? (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed p-4 text-xs ${
                  isDark ? 'border-white/15 bg-[#0B0E14]' : 'border-slate-300 bg-slate-50'
                }`}
              >
                <p className={mutedCls}>
                  Aún no hay actividades o espacios con turnos cargados. Creá el primer turno o bloque horario para habilitar la agenda.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenCreateSlot(undefined, selectedDateISO)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A58CA] hover:bg-[#0847A6] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Crear Nuevo Turno / Bloque Horario
                </button>
              </div>
            ) : (
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="relative w-full md:w-80 shrink-0">
                  <Activity className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#0A58CA]" />
                  <select
                    value={selectedActivityKey}
                    onChange={(e) => {
                      setSelectedActivityKey(e.target.value);
                      onSelectSlotId(null);
                    }}
                    className={`${inputCls} pl-9 font-medium`}
                  >
                    <option value="__ALL__">Todas las actividades y espacios</option>
                    {activityOptions.map((act) => (
                      <option key={act.key} value={act.key}>
                        {act.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  className={`hidden md:block h-7 w-px shrink-0 ${
                    isDark ? 'bg-white/10' : 'bg-slate-200'
                  }`}
                />

                <p className={`text-xs leading-relaxed ${mutedCls}`}>
                  {selectedActivityKey === '__ALL__'
                    ? `Mostrando todas las actividades y turnos programados en ${facilities.length} espacio(s) habilitado(s).`
                    : currentActivity?.description || 'Actividad disponible para reserva de turno.'}
                </p>
              </div>
            )}
          </div>

          {/* 2. Elegí un día */}
          <div className="space-y-3">
            <div className={sectionHeaderBar}>
              <span className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-[#0A58CA]" />
                <span>2. Elegí un día</span>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeDateISO(addDaysToISO(selectedDateISO, -7))}
                  className={`rounded-md border p-1 cursor-pointer ${
                    isDark
                      ? 'border-white/15 bg-[#0B0E14] text-slate-200 hover:bg-white/10'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  title="Semana anterior"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDateISO(todayISO)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                    selectedDateISO === todayISO
                      ? 'border-[#0A58CA] bg-[#0A58CA] text-white'
                      : isDark
                      ? 'border-white/15 bg-[#0B0E14] text-slate-200'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDateISO(addDaysToISO(selectedDateISO, 7))}
                  className={`rounded-md border p-1 cursor-pointer ${
                    isDark
                      ? 'border-white/15 bg-[#0B0E14] text-slate-200 hover:bg-white/10'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  title="Semana siguiente"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {weekDays.map((dayISO) => {
                const isSelected = dayISO === selectedDateISO;
                const dayCount = activityMatchingSlots.filter((s) => s.dateISO === dayISO).length;
                const dayOpenCount = activityMatchingSlots.filter(
                  (s) => s.dateISO === dayISO && computeEffectiveSlotStatus(s) === 'Abierto'
                ).length;

                return (
                  <button
                    key={dayISO}
                    type="button"
                    onClick={() => onChangeDateISO(dayISO)}
                    className={`flex flex-col items-center justify-between rounded-xl border px-3 py-2.5 text-center transition cursor-pointer ${
                      isSelected
                        ? 'border-[#0A58CA] bg-[#0A58CA] text-white shadow-md'
                        : isDark
                        ? 'border-white/10 bg-[#0B0E14] text-slate-200 hover:border-blue-500/60'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-[#0A58CA]/60'
                    }`}
                  >
                    <span className="text-xs font-semibold leading-tight">
                      {getWeekdayNameES(dayISO)}
                    </span>
                    <span
                      className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                        isSelected ? 'text-blue-100' : mutedCls
                      }`}
                    >
                      {formatShortDateDDMMYYYY(dayISO)}
                    </span>
                    <div className="mt-2 flex h-4 items-center justify-center">
                      {isSelected ? (
                        <CheckCircle2 className="h-4 w-4 text-white" />
                      ) : (
                        <span
                          className={`h-0.5 w-6 rounded-full ${
                            dayOpenCount > 0
                              ? 'bg-[#0A58CA]'
                              : dayCount > 0
                              ? 'bg-rose-400'
                              : isDark
                              ? 'bg-white/15'
                              : 'bg-slate-200'
                          }`}
                          title={
                            dayCount > 0
                              ? `${dayOpenCount} disponibles / ${dayCount} turnos`
                              : 'Sin turnos cargados'
                          }
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Seleccioná un horario */}
          <div className="space-y-3">
            <div className={sectionHeaderBar}>
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0A58CA]" />
                <span>3. Seleccioná un horario</span>
              </span>

              {daySlots.length > 0 && (
                <span className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                  {availableCount} disponible(s) · {occupiedCount} ocupado(s)
                </span>
              )}
            </div>

            {daySlots.length === 0 ? (
              <div
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-8 px-4 text-center ${
                  isDark ? 'border-white/10 bg-[#0B0E14]' : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <Clock className={`h-6 w-6 ${mutedCls}`} />
                <p className="text-xs font-semibold">
                  No hay horarios publicados para {getWeekdayNameES(selectedDateISO)}{' '}
                  {formatShortDateDDMMYYYY(selectedDateISO)}
                </p>
                <p className={`text-[11px] max-w-md ${mutedCls}`}>
                  Creá un nuevo turno o bloque horario recurrente para habilitar horarios disponibles en este día.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const matchedFac = currentActivity?.facilityId
                      ? facilities.find((f) => f.id === currentActivity.facilityId)
                      : undefined;
                    onOpenCreateSlot(matchedFac, selectedDateISO);
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#0A58CA] hover:bg-[#0847A6] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Crear Bloque Horario para este Día
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {daySlots.map((slot) => {
                  const eff = computeEffectiveSlotStatus(slot);
                  const isOccupied = eff !== 'Abierto';
                  const isSelected = chosenSlot?.id === slot.id;
                  const booked = getBookedCount(slot);

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={isOccupied}
                      onClick={() => onSelectSlotId(slot.id)}
                      title={
                        isOccupied
                          ? `${slot.activityTitle} (${slot.facilityName}) — Ocupado / Pausado (${booked}/${slot.capacity})`
                          : `${slot.activityTitle} · ${slot.facilityName} · ${booked}/${slot.capacity} cupos · ${formatMoney(slot.price, currency, slot.billingPeriod)}`
                      }
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                        isOccupied
                          ? isDark
                            ? 'border-rose-500/35 bg-rose-500/15 text-rose-300 cursor-not-allowed'
                            : 'border-[#F7C7C7] bg-[#FDECEC] text-[#D93025] cursor-not-allowed'
                          : isSelected
                          ? 'border-[#0A58CA] bg-[#0A58CA] text-white shadow-sm cursor-pointer'
                          : isDark
                          ? 'border-white/10 bg-[#0B0E14] text-slate-100 hover:border-blue-500/60 cursor-pointer'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-[#0A58CA]/70 cursor-pointer'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-mono font-semibold tabular-nums whitespace-nowrap">
                        {isOccupied ? (
                          <XCircle className="h-4 w-4 shrink-0" />
                        ) : isSelected ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
                        ) : (
                          <Clock className="h-4 w-4 shrink-0 text-[#0A58CA] dark:text-blue-400" />
                        )}
                        <span>{slot.startTime} hs</span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
                          isOccupied
                            ? isDark
                              ? 'text-rose-300'
                              : 'text-[#D93025]'
                            : isSelected
                            ? 'text-white'
                            : isDark
                            ? 'text-blue-400'
                            : 'text-[#0A58CA]'
                        }`}
                      >
                        {isOccupied ? (
                          <>
                            <XCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>Ocupado</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>Disponible</span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Summary Strip (Resumen del turno seleccionado) */}
          <div
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs ${
              isDark
                ? 'border-blue-500/30 bg-[#142038] text-slate-100'
                : 'border-[#D6E4F7] bg-[#EEF4FC] text-[#13294B]'
            }`}
          >
            <Info className="h-4 w-4 shrink-0 text-[#0A58CA] mt-0.5" />
            <div className="space-y-1 flex-1">
              <p className="font-semibold">Resumen del turno seleccionado:</p>
              {chosenSlot ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5 opacity-75" />
                    Actividad: <strong>{chosenSlot.activityTitle}</strong>
                  </span>
                  <span className="opacity-40">|</span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5 opacity-75" />
                    Fecha:{' '}
                    <strong>
                      {getWeekdayNameES(chosenSlot.dateISO)} {formatShortDateDDMMYYYY(chosenSlot.dateISO)}
                    </strong>
                  </span>
                  <span className="opacity-40">|</span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="h-3.5 w-3.5 opacity-75" />
                    Horario: <strong>{chosenSlot.startTime} hs</strong>
                  </span>
                  <span className="opacity-40">|</span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Users className="h-3.5 w-3.5 opacity-75" />
                    Cupos:{' '}
                    <strong>
                      {getBookedCount(chosenSlot)}/{chosenSlot.capacity}
                    </strong>
                  </span>
                  <span className="opacity-40">|</span>
                  <span className="font-mono tabular-nums">
                    Arancel:{' '}
                    <strong>
                      {formatMoney(chosenSlot.price, currency, chosenSlot.billingPeriod)}
                    </strong>
                  </span>
                </div>
              ) : (
                <p className={mutedCls}>
                  Seleccioná una actividad, un día de la semana y un horario disponible para confirmar el turno.
                </p>
              )}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenGridManagement}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer ${
                isDark
                  ? 'border-white/15 bg-[#0B0E14] text-slate-200 hover:bg-white/5'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </button>

            <button
              type="button"
              disabled={!chosenSlot}
              onClick={() => setWizardStep(3)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A58CA] hover:bg-[#0847A6] disabled:opacity-45 px-5 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer disabled:cursor-not-allowed"
            >
              <Check className="h-4 w-4" />
              Confirmar Turno
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
