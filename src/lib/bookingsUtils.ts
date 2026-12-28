import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { toLocalDateISO, addDaysToISO, parseTimeToMinutes } from './calendarUtils';

export type FacilityZone =
  | 'Canchas & Campos'
  | 'Salas & Smart Gym'
  | 'Clases Grupales'
  | 'Consultorios & Salud';

export type SlotOperationalStatus = 'Abierto' | 'Completo' | 'Pausado';

export type BookingAttendeeStatus =
  | 'Confirmado'
  | 'Check-in OK'
  | 'Lista de Espera'
  | 'No Show'
  | 'Cancelado';

export type BookingPaymentStatus = 'Incluido en cuota' | 'Pagado' | 'Pendiente';

export type BookingBillingPeriod = 'dia' | 'semana' | 'mes';

export type BookingRecurrenceMode = 'dia' | 'semanal' | 'mensual';

export const BOOKING_WEEKDAYS: Array<{ dayIndex: number; short: string; label: string }> = [
  { dayIndex: 1, short: 'Lun', label: 'Lunes' },
  { dayIndex: 2, short: 'Mar', label: 'Martes' },
  { dayIndex: 3, short: 'Mié', label: 'Miércoles' },
  { dayIndex: 4, short: 'Jue', label: 'Jueves' },
  { dayIndex: 5, short: 'Vie', label: 'Viernes' },
  { dayIndex: 6, short: 'Sáb', label: 'Sábado' },
  { dayIndex: 0, short: 'Dom', label: 'Domingo' },
];

export interface FacilityResource {
  id: string;
  name: string;
  zone: FacilityZone;
  defaultCapacity: number;
  hourlyRate: number;
  surfaceOrEquipment: string;
  active: boolean;
}

export interface SlotBookingAttendee {
  id: string;
  bookingCode: string;
  memberName: string;
  memberDocOrPhone: string;
  categoryOrPlan: string;
  status: BookingAttendeeStatus;
  paymentStatus: BookingPaymentStatus;
  amount: number;
  createdAt: string;
  checkedInAt?: string;
  source?: 'local' | 'moduleItems';
}

export interface BookingSlot {
  id: string;
  facilityId: string;
  facilityName: string;
  zone: FacilityZone;
  activityTitle: string;
  dateISO: string;
  startTime: string;
  endTime: string;
  coachName: string;
  capacity: number;
  price: number;
  billingPeriod?: BookingBillingPeriod;
  recurrenceMode?: BookingRecurrenceMode;
  recurrenceDays?: number[];
  recurrenceSeriesId?: string;
  status: SlotOperationalStatus;
  notes: string;
  attendees: SlotBookingAttendee[];
}

export interface BookingRulesConfig {
  autoPromoteWaitlist: boolean;
  cancelCutoffHours: number;
  allowExternalGuests: boolean;
  requirePaymentToConfirm: boolean;
}

export interface BookingsStoreState {
  facilities: FacilityResource[];
  slots: BookingSlot[];
  rules: BookingRulesConfig;
}

export const BOOKING_ZONES: FacilityZone[] = [
  'Canchas & Campos',
  'Salas & Smart Gym',
  'Clases Grupales',
  'Consultorios & Salud',
];

export const DEFAULT_BOOKING_RULES: BookingRulesConfig = {
  autoPromoteWaitlist: true,
  cancelCutoffHours: 4,
  allowExternalGuests: true,
  requirePaymentToConfirm: false,
};

export function createBookingCode(seed?: number): string {
  const num = seed ?? Math.floor(1000 + Math.random() * 9000);
  return `TRN-${num}`;
}

export function formatBillingPeriodShort(period?: BookingBillingPeriod): string {
  if (period === 'mes') return '/ mes';
  if (period === 'semana') return '/ sem';
  if (period === 'dia') return '/ día';
  return '';
}

export function formatBillingPeriodLabel(period?: BookingBillingPeriod): string {
  if (period === 'mes') return 'Mensual';
  if (period === 'semana') return 'Semanal';
  return 'Por Día';
}

export function formatMoney(
  amount: number,
  currency: string,
  billingPeriod?: BookingBillingPeriod
): string {
  if (!amount || amount <= 0) return 'Incluido';
  const suffix = formatBillingPeriodShort(billingPeriod);
  return `${currency} ${amount.toLocaleString('es-AR')}${suffix ? ` ${suffix}` : ''}`;
}

export function getWeekdayFromISO(dateISO: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y || 2025, (m || 1) - 1, d || 1, 12, 0, 0).getDay();
}

export function formatShortDateDDMMYYYY(dateISO: string): string {
  const [y, m, d] = dateISO.split('-');
  if (!y || !m || !d) return dateISO;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

export function getWeekdayNameES(dateISO: string): string {
  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  return dayNames[getWeekdayFromISO(dateISO)] || '';
}

export function generateRecurringSlotDates(params: {
  startDateISO: string;
  recurrenceMode: BookingRecurrenceMode;
  selectedDays: number[];
  repeatCount: number;
  monthlyRule?: 'weekdays' | 'day_of_month';
}): string[] {
  const { startDateISO, recurrenceMode, selectedDays, repeatCount, monthlyRule = 'weekdays' } = params;
  const [sy, sm, sd] = startDateISO.split('-').map(Number);
  const startDate = new Date(sy || 2025, (sm || 1) - 1, sd || 1, 12, 0, 0);
  const anchorWeekday = startDate.getDay();
  const activeDays = selectedDays.length > 0 ? Array.from(new Set(selectedDays)) : [anchorWeekday];

  if (recurrenceMode === 'dia') {
    if (activeDays.length === 1 && activeDays[0] === anchorWeekday) {
      return [startDateISO];
    }
    const dates: string[] = [];
    for (let offset = 0; offset < 7; offset++) {
      const candidateISO = addDaysToISO(startDateISO, offset);
      if (activeDays.includes(getWeekdayFromISO(candidateISO))) {
        dates.push(candidateISO);
      }
    }
    return dates.length > 0 ? dates : [startDateISO];
  }

  if (recurrenceMode === 'semanal') {
    const weeks = Math.max(1, Math.min(24, Math.round(repeatCount || 1)));
    const totalDays = weeks * 7;
    const dates: string[] = [];
    for (let offset = 0; offset < totalDays; offset++) {
      const candidateISO = addDaysToISO(startDateISO, offset);
      if (activeDays.includes(getWeekdayFromISO(candidateISO))) {
        dates.push(candidateISO);
      }
    }
    return dates.length > 0 ? dates : [startDateISO];
  }

  // Mensual
  const months = Math.max(1, Math.min(12, Math.round(repeatCount || 1)));
  if (monthlyRule === 'day_of_month') {
    const dates: string[] = [];
    const targetDay = startDate.getDate();
    for (let mOffset = 0; mOffset < months; mOffset++) {
      const targetYear = startDate.getFullYear() + Math.floor((startDate.getMonth() + mOffset) / 12);
      const targetMonth = (startDate.getMonth() + mOffset) % 12;
      const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0, 12, 0, 0).getDate();
      const clampedDay = Math.min(targetDay, lastDayOfMonth);
      dates.push(toLocalDateISO(new Date(targetYear, targetMonth, clampedDay, 12, 0, 0)));
    }
    return dates;
  }

  // Mensual por días de la semana elegidos dentro del rango de N meses
  const endBoundary = new Date(startDate.getFullYear(), startDate.getMonth() + months, startDate.getDate(), 12, 0, 0);
  const dates: string[] = [];
  const cursor = new Date(startDate);
  let guard = 0;
  while (cursor < endBoundary && guard < 370) {
    if (activeDays.includes(cursor.getDay())) {
      dates.push(toLocalDateISO(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }
  return dates.length > 0 ? dates : [startDateISO];
}

export function splitTimeRangeIntoSlots(
  startTime: string,
  endTime: string,
  intervalMinutes: number
): Array<{ startTime: string; endTime: string }> {
  const startMins = parseTimeToMinutes(startTime);
  const endMins = parseTimeToMinutes(endTime);
  if (endMins <= startMins) return [{ startTime, endTime }];
  if (!intervalMinutes || intervalMinutes <= 0 || intervalMinutes >= endMins - startMins) {
    return [{ startTime, endTime }];
  }
  const formatHHMM = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
  const blocks: Array<{ startTime: string; endTime: string }> = [];
  for (let cur = startMins; cur + intervalMinutes <= endMins && blocks.length < 48; cur += intervalMinutes) {
    blocks.push({
      startTime: formatHHMM(cur),
      endTime: formatHHMM(cur + intervalMinutes),
    });
  }
  return blocks.length > 0 ? blocks : [{ startTime, endTime }];
}

export function getBookedCount(slot: BookingSlot): number {
  return slot.attendees.filter(
    (a) => a.status === 'Confirmado' || a.status === 'Check-in OK' || a.status === 'No Show'
  ).length;
}

export function getWaitlistCount(slot: BookingSlot): number {
  return slot.attendees.filter((a) => a.status === 'Lista de Espera').length;
}

export function getCheckInCount(slot: BookingSlot): number {
  return slot.attendees.filter((a) => a.status === 'Check-in OK').length;
}

export function computeEffectiveSlotStatus(slot: BookingSlot): SlotOperationalStatus {
  if (slot.status === 'Pausado') return 'Pausado';
  return getBookedCount(slot) >= slot.capacity ? 'Completo' : 'Abierto';
}

export function buildSeedBookingsState(_institutionId: string, _defaultCoach: string): BookingsStoreState {
  return {
    facilities: [],
    slots: [],
    rules: { ...DEFAULT_BOOKING_RULES },
  };
}

export async function loadBookingsStoreFromFirestore(
  institutionId: string
): Promise<BookingsStoreState | null> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !institutionId) return null;
  const docId = `bookings_store_${institutionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)}`;
  const docPath = `institutions/${institutionId}/dynamic_module_records/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'institutions', institutionId, 'dynamic_module_records', docId));
    if (!snap.exists()) return null;
    const raw = snap.data() as { data?: { storeJson?: string } };
    if (!raw?.data?.storeJson) return null;
    const parsed = JSON.parse(raw.data.storeJson) as BookingsStoreState;
    if (parsed && Array.isArray(parsed.facilities) && Array.isArray(parsed.slots)) {
      return {
        facilities: parsed.facilities,
        slots: parsed.slots,
        rules: { ...DEFAULT_BOOKING_RULES, ...(parsed.rules || {}) },
      };
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, docPath);
  }
}

export async function syncBookingsStoreToFirestore(
  institutionId: string,
  store: BookingsStoreState
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !institutionId) return;
  const docId = `bookings_store_${institutionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80)}`;
  const docPath = `institutions/${institutionId}/dynamic_module_records/${docId}`;
  const ref = doc(db, 'institutions', institutionId, 'dynamic_module_records', docId);
  try {
    const storeJson = JSON.stringify(store).slice(0, 880_000);
    const dataMap = {
      institutionId,
      slotsCount: store.slots.length,
      facilitiesCount: store.facilities.length,
      updatedAtISO: new Date().toISOString(),
      storeJson,
    };
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ownerName: fbUser.displayName || fbUser.email || 'Staff',
        data: dataMap,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        institutionId,
        moduleId: 'bookings_store',
        category: 'turnos',
        subcategory: 'agenda',
        ownerUid: fbUser.uid,
        ownerName: fbUser.displayName || fbUser.email || 'Staff',
        data: dataMap,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export function exportBookingsCSV(slots: BookingSlot[], institutionName: string, currency: string): void {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows: string[] = [
    [
      'Código Reserva',
      'Fecha',
      'Horario',
      'Instalación',
      'Zona',
      'Actividad',
      'Profesor',
      'Socio / Atleta',
      'Documento / Tel',
      'Estado Reserva',
      'Estado Pago',
      `Importe (${currency})`,
      'Modalidad Arancel',
    ]
      .map(esc)
      .join(','),
  ];

  slots.forEach((slot) => {
    const periodLabel = formatBillingPeriodLabel(slot.billingPeriod);
    if (slot.attendees.length === 0) {
      rows.push(
        [
          'SIN-RESERVAS',
          slot.dateISO,
          `${slot.startTime} - ${slot.endTime}`,
          slot.facilityName,
          slot.zone,
          slot.activityTitle,
          slot.coachName,
          'Cupo disponible',
          '-',
          computeEffectiveSlotStatus(slot),
          '-',
          slot.price,
          periodLabel,
        ]
          .map(esc)
          .join(',')
      );
      return;
    }

    slot.attendees.forEach((att) => {
      rows.push(
        [
          att.bookingCode,
          slot.dateISO,
          `${slot.startTime} - ${slot.endTime}`,
          slot.facilityName,
          slot.zone,
          slot.activityTitle,
          slot.coachName,
          att.memberName,
          att.memberDocOrPhone,
          att.status,
          att.paymentStatus,
          att.amount,
          periodLabel,
        ]
          .map(esc)
          .join(',')
      );
    });
  });

  const blob = new Blob([`\ufeff${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SportPro_Turnos_${institutionName.replace(/\s+/g, '_')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
