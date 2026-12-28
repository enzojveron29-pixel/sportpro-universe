import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertCircle,
  BarChart3,
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  ListFilter,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  QrCode,
  Repeat,
  Search,
  Send,
  Settings,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage5CapabilityWorkbench } from './shared/Stage5CapabilityWorkbench';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage8CapabilityWorkbench } from './shared/Stage8CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';
import { BookingVisualWizardView } from './bookings/BookingVisualWizardView';
import { useSportPro } from '../../context/SportProContext';
import { addDaysToISO, formatReadableDateES, parseTimeToMinutes, toLocalDateISO } from '../../lib/calendarUtils';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  BOOKING_WEEKDAYS,
  BOOKING_ZONES,
  BookingAttendeeStatus,
  BookingBillingPeriod,
  BookingPaymentStatus,
  BookingRecurrenceMode,
  BookingRulesConfig,
  BookingSlot,
  BookingsStoreState,
  DEFAULT_BOOKING_RULES,
  FacilityResource,
  FacilityZone,
  SlotBookingAttendee,
  buildSeedBookingsState,
  computeEffectiveSlotStatus,
  createBookingCode,
  exportBookingsCSV,
  formatBillingPeriodLabel,
  formatMoney,
  generateRecurringSlotDates,
  getBookedCount,
  getCheckInCount,
  getWaitlistCount,
  getWeekdayFromISO,
  loadBookingsStoreFromFirestore,
  splitTimeRangeIntoSlots,
  syncBookingsStoreToFirestore,
} from '../../lib/bookingsUtils';

type BookingsViewMode = 'agenda' | 'grilla' | 'reservas' | 'espacios' | 'analitica';

interface SlotFormState {
  editingId: string | null;
  facilityId: string;
  customFacilityName: string;
  activityTitle: string;
  dateISO: string;
  startTime: string;
  endTime: string;
  slotIntervalMin: number;
  coachName: string;
  capacity: number;
  price: number;
  billingPeriod: BookingBillingPeriod;
  recurrenceMode: BookingRecurrenceMode;
  recurrenceDays: number[];
  repeatCount: number;
  monthlyRule: 'weekdays' | 'day_of_month';
  notes: string;
}

export const BookingsModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    navigateTo,
    setQrScannerOpen,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currency = activeInstitution.currency || 'ARS$';
  const storageKey = `sportpro_bookings_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());

  const [store, setStore] = useState<BookingsStoreState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as BookingsStoreState;
        if (parsed && Array.isArray(parsed.slots) && Array.isArray(parsed.facilities)) {
          return {
            facilities: parsed.facilities,
            slots: parsed.slots,
            rules: { ...DEFAULT_BOOKING_RULES, ...(parsed.rules || {}) },
          };
        }
      }
    } catch {
      // Fallback to adaptive seed
    }
    return buildSeedBookingsState(activeInstitution.id, user?.displayName || '');
  });

  // Reload store on institution change (+ sync with Firestore when signed in)
  useEffect(() => {
    let cancelled = false;
    let initialState = buildSeedBookingsState(activeInstitution.id, user?.displayName || '');
    let hasLocalData = false;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as BookingsStoreState;
        if (parsed && Array.isArray(parsed.slots) && Array.isArray(parsed.facilities)) {
          initialState = {
            facilities: parsed.facilities,
            slots: parsed.slots,
            rules: { ...DEFAULT_BOOKING_RULES, ...(parsed.rules || {}) },
          };
          hasLocalData = parsed.slots.length > 0 || parsed.facilities.length > 0;
        }
      }
    } catch {
      // Ignore parse error
    }
    setStore(initialState);

    loadBookingsStoreFromFirestore(activeInstitution.id)
      .then((cloudStore) => {
        if (cancelled || !cloudStore) return;
        const cloudHasData = cloudStore.slots.length > 0 || cloudStore.facilities.length > 0;
        if (cloudHasData && (!hasLocalData || cloudStore.slots.length >= initialState.slots.length)) {
          setStore(cloudStore);
        }
      })
      .catch(() => {
        // Keep local store on offline/unverified
      });

    return () => {
      cancelled = true;
    };
  }, [storageKey, activeInstitution.id, user?.displayName]);

  // Persist locally on changes
  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // Ignore quota errors
    }
  }, [storageKey, store]);

  // UI state
  const [viewMode, setViewMode] = useState<BookingsViewMode>('agenda');
  const [selectedDateISO, setSelectedDateISO] = useState<string>(todayISO);
  const [showAllDates, setShowAllDates] = useState<boolean>(false);
  const [zoneFilter, setZoneFilter] = useState<'Todas' | FacilityZone>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Abierto' | 'Completo' | 'Pausado'>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  // Quick enroll form inside Inspector
  const [enrollName, setEnrollName] = useState<string>('');
  const [enrollDoc, setEnrollDoc] = useState<string>('');
  const [enrollCategory, setEnrollCategory] = useState<string>('Socio Activo');
  const [enrollPayment, setEnrollPayment] = useState<BookingPaymentStatus>('Incluido en cuota');

  // Slot modal
  const [showSlotModal, setShowSlotModal] = useState<boolean>(false);
  const [slotForm, setSlotForm] = useState<SlotFormState>(() => ({
    editingId: null,
    facilityId: store.facilities[0]?.id || '',
    customFacilityName: '',
    activityTitle: '',
    dateISO: todayISO,
    startTime: '18:00',
    endTime: '19:00',
    slotIntervalMin: 0,
    coachName: user?.displayName || 'Staff Técnico',
    capacity: store.facilities[0]?.defaultCapacity || 12,
    price: store.facilities[0]?.hourlyRate || 0,
    billingPeriod: 'dia',
    recurrenceMode: 'semanal',
    recurrenceDays: [getWeekdayFromISO(todayISO)],
    repeatCount: 1,
    monthlyRule: 'weekdays',
    notes: '',
  }));

  // New facility modal
  const [showFacilityModal, setShowFacilityModal] = useState<boolean>(false);
  const [slotMedia, setSlotMedia] = useState<MediaAttachment[]>([]);
  const [facMedia, setFacMedia] = useState<MediaAttachment[]>([]);
  const [newFacName, setNewFacName] = useState<string>('');
  const [newFacZone, setNewFacZone] = useState<FacilityZone>('Canchas & Campos');
  const [newFacCap, setNewFacCap] = useState<number>(12);
  const [newFacRate, setNewFacRate] = useState<number>(15000);
  const [newFacEquip, setNewFacEquip] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  // Real institution people from moduleItems for quick autocomplete
  const knownPeople = useMemo(() => {
    return moduleItems
      .filter((i) => !i.deleted && (i.moduleId === 'personas' || i.moduleId === 'gimnasio'))
      .map((i) => ({
        id: i.id,
        name: i.title.split('—')[0].trim(),
        doc: (i.subtitle || '').split('·')[0].trim() || 'Socio',
        category: i.category || 'Plantel',
      }));
  }, [moduleItems]);

  // External turno reservations logged into moduleItems (e.g. from Rewards / Dashboard)
  const externalTurnoRecords = useMemo(() => {
    return moduleItems
      .filter(
        (i) =>
          !i.deleted &&
          i.moduleId === 'turnos' &&
          !(i.subtitle || '').includes('TRN-')
      )
      .map((i) => ({
        id: `ext_${i.id}`,
        bookingCode: `EXT-${i.id.slice(-4).toUpperCase()}`,
        slotId: '',
        dateISO: i.dateStr || todayISO,
        timeRange: i.subtitle || 'Turno del día',
        facilityName: i.title.replace(/^Reserva\s+/i, ''),
        memberName: i.createdBy || user?.displayName || 'Socio Registrado',
        memberDoc: i.metricValue || 'Cupo',
        status: (i.status === 'Cancelado' ? 'Cancelado' : 'Confirmado') as BookingAttendeeStatus,
        paymentStatus: 'Incluido en cuota' as BookingPaymentStatus,
        amount: 0,
      }));
  }, [moduleItems, todayISO, user?.displayName]);

  // Enrich & filter slots
  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.slots
      .filter((slot) => {
        if (!showAllDates && slot.dateISO !== selectedDateISO) return false;
        if (zoneFilter !== 'Todas' && slot.zone !== zoneFilter) return false;
        const effStatus = computeEffectiveSlotStatus(slot);
        if (statusFilter !== 'Todos' && effStatus !== statusFilter) return false;
        if (q) {
          const inSlot =
            slot.activityTitle.toLowerCase().includes(q) ||
            slot.facilityName.toLowerCase().includes(q) ||
            slot.coachName.toLowerCase().includes(q) ||
            slot.attendees.some(
              (a) =>
                a.memberName.toLowerCase().includes(q) ||
                a.bookingCode.toLowerCase().includes(q)
            );
          if (!inSlot) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.dateISO !== b.dateISO) return a.dateISO.localeCompare(b.dateISO);
        return a.startTime.localeCompare(b.startTime);
      });
  }, [store.slots, showAllDates, selectedDateISO, zoneFilter, statusFilter, searchQuery]);

  const selectedSlot = useMemo(
    () => store.slots.find((s) => s.id === selectedSlotId) || filteredSlots[0] || null,
    [store.slots, selectedSlotId, filteredSlots]
  );

  // Sync default payment mode when changing selected slot
  useEffect(() => {
    if (selectedSlot) {
      setEnrollPayment(selectedSlot.price > 0 ? 'Pagado' : 'Incluido en cuota');
    }
  }, [selectedSlot?.id, selectedSlot?.price]);

  // KPI metrics (computed across selected date or all dates if toggled)
  const kpiStats = useMemo(() => {
    const scopeSlots = showAllDates
      ? store.slots
      : store.slots.filter((s) => s.dateISO === selectedDateISO);
    const activeSlots = scopeSlots.filter((s) => s.status !== 'Pausado');
    const totalCapacity = activeSlots.reduce((acc, s) => acc + s.capacity, 0);
    const totalBooked = activeSlots.reduce((acc, s) => acc + getBookedCount(s), 0);
    const totalCheckIns = activeSlots.reduce((acc, s) => acc + getCheckInCount(s), 0);
    const totalWaitlist = scopeSlots.reduce((acc, s) => acc + getWaitlistCount(s), 0);
    const occupancyPct = totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : 0;

    const revenuePaid = scopeSlots.reduce((acc, s) => {
      const slotSum = s.attendees
        .filter((a) => a.status !== 'Cancelado' && a.status !== 'Lista de Espera' && a.paymentStatus === 'Pagado')
        .reduce((inner, a) => inner + (a.amount || 0), 0);
      return acc + slotSum;
    }, 0);

    const revenuePending = scopeSlots.reduce((acc, s) => {
      const slotSum = s.attendees
        .filter((a) => a.status !== 'Cancelado' && a.status !== 'Lista de Espera' && a.paymentStatus === 'Pendiente')
        .reduce((inner, a) => inner + (a.amount || 0), 0);
      return acc + slotSum;
    }, 0);

    return {
      slotsCount: scopeSlots.length,
      openSlotsCount: activeSlots.filter((s) => computeEffectiveSlotStatus(s) === 'Abierto').length,
      totalBooked,
      totalCapacity,
      totalCheckIns,
      totalWaitlist,
      occupancyPct,
      revenuePaid,
      revenuePending,
    };
  }, [store.slots, selectedDateISO, showAllDates]);

  // Flat roster across all slots for "Padrón de Reservas" view
  const allReservationsRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows = store.slots.flatMap((slot) =>
      slot.attendees.map((att) => ({
        slot,
        att,
      }))
    );

    return rows
      .filter(({ slot, att }) => {
        if (!showAllDates && slot.dateISO !== selectedDateISO) return false;
        if (zoneFilter !== 'Todas' && slot.zone !== zoneFilter) return false;
        if (q) {
          return (
            att.memberName.toLowerCase().includes(q) ||
            att.bookingCode.toLowerCase().includes(q) ||
            slot.facilityName.toLowerCase().includes(q) ||
            slot.activityTitle.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.slot.dateISO !== b.slot.dateISO) return a.slot.dateISO.localeCompare(b.slot.dateISO);
        return a.slot.startTime.localeCompare(b.slot.startTime);
      });
  }, [store.slots, showAllDates, selectedDateISO, zoneFilter, searchQuery]);

  // Peak hour & facility analytics
  const analyticsData = useMemo(() => {
    const byFacility = store.facilities.map((fac) => {
      const facSlots = store.slots.filter((s) => s.facilityId === fac.id);
      const cap = facSlots.reduce((sum, s) => sum + s.capacity, 0);
      const booked = facSlots.reduce((sum, s) => sum + getBookedCount(s), 0);
      const revenue = facSlots.reduce(
        (sum, s) =>
          sum +
          s.attendees
            .filter((a) => a.paymentStatus === 'Pagado' && a.status !== 'Cancelado')
            .reduce((acc, a) => acc + a.amount, 0),
        0
      );
      return {
        facility: fac,
        slotsCount: facSlots.length,
        occupancyPct: cap > 0 ? Math.round((booked / cap) * 100) : 0,
        booked,
        cap,
        revenue,
      };
    });

    const hourBuckets: Record<string, { label: string; booked: number; cap: number }> = {
      morning: { label: 'Mañana (07:00 - 12:59)', booked: 0, cap: 0 },
      afternoon: { label: 'Tarde (13:00 - 17:59)', booked: 0, cap: 0 },
      evening: { label: 'Prime Noche (18:00 - 23:00)', booked: 0, cap: 0 },
    };

    store.slots.forEach((s) => {
      const mins = parseTimeToMinutes(s.startTime);
      const key = mins < 13 * 60 ? 'morning' : mins < 18 * 60 ? 'afternoon' : 'evening';
      hourBuckets[key].booked += getBookedCount(s);
      hourBuckets[key].cap += s.capacity;
    });

    const totalAttendees = store.slots.reduce((sum, s) => sum + s.attendees.length, 0);
    const noShows = store.slots.reduce(
      (sum, s) => sum + s.attendees.filter((a) => a.status === 'No Show').length,
      0
    );
    const checkIns = store.slots.reduce(
      (sum, s) => sum + s.attendees.filter((a) => a.status === 'Check-in OK').length,
      0
    );

    return {
      byFacility,
      bands: Object.values(hourBuckets),
      noShowRate: totalAttendees > 0 ? Math.round((noShows / totalAttendees) * 100) : 0,
      checkInRate: totalAttendees > 0 ? Math.round((checkIns / totalAttendees) * 100) : 0,
    };
  }, [store.facilities, store.slots]);

  const updateAndSyncStore = (updater: (prev: BookingsStoreState) => BookingsStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      void syncBookingsStoreToFirestore(activeInstitution.id, next).catch(() => undefined);
      return next;
    });
  };

  // Handlers
  const handleEnrollInSlot = async (
    slot: BookingSlot,
    memberNameRaw: string,
    memberDocRaw: string,
    categoryRaw: string,
    paymentStatus: BookingPaymentStatus
  ): Promise<string | null> => {
    const cleanName = memberNameRaw.trim();
    if (!cleanName) {
      showToast('Ingresá el nombre del socio o atleta para reservar.');
      return null;
    }
    if (slot.status === 'Pausado') {
      showToast('Este turno está pausado. Reabrilo antes de asignar cupos.');
      return null;
    }

    const alreadyActive = slot.attendees.some(
      (a) =>
        a.memberName.toLowerCase() === cleanName.toLowerCase() &&
        a.status !== 'Cancelado'
    );
    if (alreadyActive) {
      showToast(`${cleanName} ya figura inscripto o en espera en este turno.`);
      return null;
    }

    const booked = getBookedCount(slot);
    const isFull = booked >= slot.capacity;
    const assignedStatus: BookingAttendeeStatus = isFull ? 'Lista de Espera' : 'Confirmado';
    const bookingCode = createBookingCode();

    const newAttendee: SlotBookingAttendee = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      bookingCode,
      memberName: cleanName,
      memberDocOrPhone: memberDocRaw.trim() || 'Socio s/doc',
      categoryOrPlan: categoryRaw.trim() || 'Socio Activo',
      status: assignedStatus,
      paymentStatus: slot.price > 0 ? paymentStatus : 'Incluido en cuota',
      amount: slot.price,
      createdAt: new Date().toISOString(),
    };

    updateAndSyncStore((prev) => ({
      ...prev,
      slots: prev.slots.map((s) =>
        s.id === slot.id ? { ...s, attendees: [...s.attendees, newAttendee] } : s
      ),
    }));

    setEnrollName('');
    setEnrollDoc('');

    await createModuleItem({
      moduleId: 'turnos',
      areaId: 'area_operacion',
      title: `Reserva ${slot.facilityName} — ${cleanName}`,
      subtitle: `${bookingCode} · ${slot.dateISO} · ${slot.startTime}-${slot.endTime}`,
      category: slot.zone,
      status: assignedStatus,
      metricValue:
        slot.price > 0
          ? formatMoney(slot.price, currency, slot.billingPeriod)
          : `${booked + (isFull ? 0 : 1)}/${slot.capacity}`,
      dateStr: slot.dateISO,
    });

    logAudit(
      isFull ? 'Reserva en lista de espera' : 'Reserva de turno confirmada',
      'turnos',
      `${cleanName} (${bookingCode}) · ${slot.facilityName} ${slot.dateISO} ${slot.startTime}`
    );

    showToast(
      isFull
        ? `Cupo lleno: ${cleanName} quedó en Lista de Espera (${bookingCode}).`
        : `Turno confirmado para ${cleanName} · Código ${bookingCode}.`
    );
    return bookingCode;
  };

  const handleUpdateAttendeeStatus = async (
    slotId: string,
    attendeeId: string,
    nextStatus: BookingAttendeeStatus
  ) => {
    const targetSlot = store.slots.find((s) => s.id === slotId);
    if (!targetSlot) return;
    const targetAtt = targetSlot.attendees.find((a) => a.id === attendeeId);
    if (!targetAtt) return;

    let promotedMemberName = '';
    const nowTime = new Date().toTimeString().slice(0, 5);

    updateAndSyncStore((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => {
        if (s.id !== slotId) return s;

        let updatedList = s.attendees.map((a) => {
          if (a.id !== attendeeId) return a;
          return {
            ...a,
            status: nextStatus,
            checkedInAt: nextStatus === 'Check-in OK' ? nowTime : a.checkedInAt,
          };
        });

        // Auto-promote first person in Lista de Espera if freeing a confirmed spot
        const freedConfirmedSpot =
          nextStatus === 'Cancelado' &&
          (targetAtt.status === 'Confirmado' || targetAtt.status === 'Check-in OK');

        if (freedConfirmedSpot && prev.rules.autoPromoteWaitlist) {
          const activeCount = updatedList.filter(
            (a) => a.status === 'Confirmado' || a.status === 'Check-in OK' || a.status === 'No Show'
          ).length;

          if (activeCount < s.capacity) {
            const firstWait = updatedList.find((a) => a.status === 'Lista de Espera');
            if (firstWait) {
              promotedMemberName = firstWait.memberName;
              updatedList = updatedList.map((a) =>
                a.id === firstWait.id ? { ...a, status: 'Confirmado' } : a
              );
            }
          }
        }

        return { ...s, attendees: updatedList };
      }),
    }));

    if (promotedMemberName) {
      addNotification({
        title: `Cupo liberado y asignado: ${promotedMemberName}`,
        body: `Promoción automática desde Lista de Espera en ${targetSlot.facilityName} (${targetSlot.startTime} hs).`,
        level: 'info',
        moduleId: 'turnos',
      });
      showToast(`Cupo liberado. ${promotedMemberName} fue promovido automáticamente.`);
    } else {
      showToast(`${targetAtt.memberName} marcado como "${nextStatus}".`);
    }
  };

  const handleMarkAttendeePaid = (slotId: string, attendeeId: string) => {
    updateAndSyncStore((prev) => ({
      ...prev,
      slots: prev.slots.map((s) =>
        s.id === slotId
          ? {
              ...s,
              attendees: s.attendees.map((a) =>
                a.id === attendeeId ? { ...a, paymentStatus: 'Pagado' } : a
              ),
            }
          : s
      ),
    }));
    showToast('Pago acreditado en la reserva.');
  };

  const handleToggleSlotPaused = (slot: BookingSlot) => {
    const nextPaused = slot.status !== 'Pausado';
    updateAndSyncStore((prev) => ({
      ...prev,
      slots: prev.slots.map((s) =>
        s.id === slot.id ? { ...s, status: nextPaused ? 'Pausado' : 'Abierto' } : s
      ),
    }));
    showToast(nextPaused ? 'Turno pausado temporalmente.' : 'Turno reabierto para reservas.');
  };

  const handleDuplicateSlot = (slot: BookingSlot, daysOffset: number) => {
    const newDate = addDaysToISO(slot.dateISO, daysOffset);
    const dup: BookingSlot = {
      ...slot,
      id: `tur_${Date.now()}`,
      dateISO: newDate,
      status: 'Abierto',
      attendees: [],
    };
    updateAndSyncStore((prev) => ({ ...prev, slots: [...prev.slots, dup] }));
    setSelectedDateISO(newDate);
    setSelectedSlotId(dup.id);
    showToast(`Turno duplicado para el ${formatReadableDateES(newDate)} (cupos limpios).`);
  };

  const handleDeleteSlot = (slotId: string) => {
    updateAndSyncStore((prev) => ({
      ...prev,
      slots: prev.slots.filter((s) => s.id !== slotId),
    }));
    if (selectedSlotId === slotId) setSelectedSlotId(null);
    showToast('Bloque horario eliminado.');
  };

  const openCreateSlotModal = (presetFacility?: FacilityResource, presetDateISO?: string) => {
    const fac = presetFacility || store.facilities[0];
    const targetDate = presetDateISO || selectedDateISO;
    setSlotForm({
      editingId: null,
      facilityId: fac?.id || '',
      customFacilityName: fac ? '' : 'Espacio Principal',
      activityTitle: fac ? `Turno ${fac.name}` : 'Nuevo Bloque Horario',
      dateISO: targetDate,
      startTime: '08:00',
      endTime: '12:00',
      slotIntervalMin: 0,
      coachName: user?.displayName || 'Staff Técnico',
      capacity: fac?.defaultCapacity || 12,
      price: fac?.hourlyRate || 0,
      billingPeriod: 'dia',
      recurrenceMode: 'semanal',
      recurrenceDays: [getWeekdayFromISO(targetDate)],
      repeatCount: 1,
      monthlyRule: 'weekdays',
      notes: '',
    });
    setSlotMedia([]);
    setShowSlotModal(true);
  };

  const openEditSlotModal = (slot: BookingSlot) => {
    setSlotForm({
      editingId: slot.id,
      facilityId: slot.facilityId,
      customFacilityName: slot.facilityName,
      activityTitle: slot.activityTitle,
      dateISO: slot.dateISO,
      startTime: slot.startTime,
      endTime: slot.endTime,
      slotIntervalMin: 0,
      coachName: slot.coachName,
      capacity: slot.capacity,
      price: slot.price,
      billingPeriod: slot.billingPeriod || 'dia',
      recurrenceMode: slot.recurrenceMode || 'dia',
      recurrenceDays: slot.recurrenceDays || [getWeekdayFromISO(slot.dateISO)],
      repeatCount: 1,
      monthlyRule: 'weekdays',
      notes: slot.notes,
    });
    setSlotMedia(getEntityMedia(slot.id));
    setShowSlotModal(true);
  };

  const slotPreviewSummary = useMemo(() => {
    if (slotForm.editingId) return { datesCount: 1, blocksCount: 1, totalSlots: 1 };
    const dates = generateRecurringSlotDates({
      startDateISO: slotForm.dateISO,
      recurrenceMode: slotForm.recurrenceMode,
      selectedDays: slotForm.recurrenceDays,
      repeatCount: slotForm.repeatCount,
      monthlyRule: slotForm.monthlyRule,
    });
    const timeBlocks = splitTimeRangeIntoSlots(
      slotForm.startTime,
      slotForm.endTime,
      slotForm.slotIntervalMin
    );
    return {
      datesCount: dates.length,
      blocksCount: timeBlocks.length,
      totalSlots: dates.length * timeBlocks.length,
    };
  }, [
    slotForm.editingId,
    slotForm.dateISO,
    slotForm.recurrenceMode,
    slotForm.recurrenceDays,
    slotForm.repeatCount,
    slotForm.monthlyRule,
    slotForm.startTime,
    slotForm.endTime,
    slotForm.slotIntervalMin,
  ]);

  const handleSaveSlotForm = async (e: React.FormEvent) => {
    e.preventDefault();
    let fac = store.facilities.find((f) => f.id === slotForm.facilityId) || store.facilities[0];
    let autoCreatedFacility: FacilityResource | null = null;
    if (!fac) {
      const cleanFacName =
        slotForm.customFacilityName.trim() ||
        slotForm.activityTitle.trim() ||
        'Espacio Principal';
      autoCreatedFacility = {
        id: `fac_${Date.now()}`,
        name: cleanFacName,
        zone: 'Canchas & Campos',
        defaultCapacity: Math.max(1, Number(slotForm.capacity) || 12),
        hourlyRate: Math.max(0, Number(slotForm.price) || 0),
        surfaceOrEquipment: 'Espacio habilitado desde Turnos y Reservas',
        active: true,
      };
      fac = autoCreatedFacility;
    }

    if (parseTimeToMinutes(slotForm.endTime) <= parseTimeToMinutes(slotForm.startTime)) {
      showToast('La hora de fin debe ser posterior a la hora de inicio.');
      return;
    }

    if (slotForm.editingId) {
      updateAndSyncStore((prev) => ({
        ...prev,
        slots: prev.slots.map((s) =>
          s.id === slotForm.editingId
            ? {
                ...s,
                facilityId: fac.id,
                facilityName: fac.name,
                zone: fac.zone,
                activityTitle: slotForm.activityTitle.trim() || fac.name,
                dateISO: slotForm.dateISO,
                startTime: slotForm.startTime,
                endTime: slotForm.endTime,
                coachName: slotForm.coachName.trim() || 'Staff',
                capacity: Math.max(1, Number(slotForm.capacity) || 1),
                price: Math.max(0, Number(slotForm.price) || 0),
                billingPeriod: slotForm.billingPeriod,
                notes: slotForm.notes.trim(),
              }
            : s
        ),
      }));
      if (slotMedia.length > 0) {
        saveEntityMedia(slotForm.editingId, slotMedia);
      }
      setSlotMedia([]);
      setShowSlotModal(false);
      showToast('Turno actualizado.');
      return;
    }

    const dates = generateRecurringSlotDates({
      startDateISO: slotForm.dateISO,
      recurrenceMode: slotForm.recurrenceMode,
      selectedDays: slotForm.recurrenceDays,
      repeatCount: slotForm.repeatCount,
      monthlyRule: slotForm.monthlyRule,
    });
    const timeBlocks = splitTimeRangeIntoSlots(
      slotForm.startTime,
      slotForm.endTime,
      slotForm.slotIntervalMin
    );
    const seriesId = `ser_${Date.now()}`;
    const created: BookingSlot[] = [];
    let seq = 0;

    for (const targetDate of dates) {
      for (const blk of timeBlocks) {
        created.push({
          id: `tur_${Date.now()}_${seq++}`,
          facilityId: fac.id,
          facilityName: fac.name,
          zone: fac.zone,
          activityTitle: slotForm.activityTitle.trim() || `Turno ${fac.name}`,
          dateISO: targetDate,
          startTime: blk.startTime,
          endTime: blk.endTime,
          coachName: slotForm.coachName.trim() || 'Staff Técnico',
          capacity: Math.max(1, Number(slotForm.capacity) || 1),
          price: Math.max(0, Number(slotForm.price) || 0),
          billingPeriod: slotForm.billingPeriod,
          recurrenceMode: slotForm.recurrenceMode,
          recurrenceDays: slotForm.recurrenceDays,
          recurrenceSeriesId: created.length > 0 || dates.length > 1 ? seriesId : undefined,
          status: 'Abierto',
          notes: slotForm.notes.trim(),
          attendees: [],
        });
      }
    }

    if (slotMedia.length > 0) {
      created.forEach((s) => saveEntityMedia(s.id, slotMedia));
    }
    updateAndSyncStore((prev) => ({
      ...prev,
      facilities: autoCreatedFacility ? [...prev.facilities, autoCreatedFacility] : prev.facilities,
      slots: [...prev.slots, ...created],
    }));

    setSelectedDateISO(dates[0] || slotForm.dateISO);
    if (created[0]) setSelectedSlotId(created[0].id);
    setSlotMedia([]);
    setShowSlotModal(false);

    logAudit(
      `Creación de ${created.length} bloque(s) de turno (${slotForm.recurrenceMode})`,
      'turnos',
      `${fac.name} · ${dates[0] || slotForm.dateISO} ${slotForm.startTime}-${slotForm.endTime} · Arancel ${formatBillingPeriodLabel(slotForm.billingPeriod)}`
    );

    showToast(
      created.length > 1
        ? `Se crearon ${created.length} bloques horarios recurrentes (${formatBillingPeriodLabel(slotForm.billingPeriod)}).`
        : 'Bloque de turno creado y publicado.'
    );
  };

  const handleAddFacility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFacName.trim()) return;
    const fac: FacilityResource = {
      id: `fac_${Date.now()}`,
      name: newFacName.trim(),
      zone: newFacZone,
      defaultCapacity: Math.max(1, newFacCap),
      hourlyRate: Math.max(0, newFacRate),
      surfaceOrEquipment: newFacEquip.trim() || 'Equipamiento estándar habilitado',
      active: true,
    };
    if (facMedia.length > 0) {
      saveEntityMedia(fac.id, facMedia);
    }
    updateAndSyncStore((prev) => ({ ...prev, facilities: [...prev.facilities, fac] }));
    setNewFacName('');
    setNewFacEquip('');
    setFacMedia([]);
    setShowFacilityModal(false);
    showToast(`Espacio "${fac.name}" agregado al padrón.`);
  };

  const handleToggleFacilityActive = (facilityId: string) => {
    updateAndSyncStore((prev) => ({
      ...prev,
      facilities: prev.facilities.map((f) =>
        f.id === facilityId ? { ...f, active: !f.active } : f
      ),
    }));
  };

  const handleUpdateRules = (patch: Partial<BookingRulesConfig>) => {
    updateAndSyncStore((prev) => ({
      ...prev,
      rules: { ...prev.rules, ...patch },
    }));
    showToast('Regla operativa actualizada.');
  };

  const handleSendSlotReminder = async (slot: BookingSlot) => {
    const activeCount = getBookedCount(slot);
    addNotification({
      title: `Recordatorio enviado: ${slot.facilityName} (${slot.startTime} hs)`,
      body: `Se notificó a ${activeCount} inscripto(s) y ${getWaitlistCount(slot)} en espera para el ${formatReadableDateES(slot.dateISO)}.`,
      level: 'info',
      moduleId: 'turnos',
    });
    showToast(`Recordatorio despachado a ${activeCount} inscriptos.`);
  };

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const modalCard = isDark
    ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50 border-slate-200/80 text-slate-800';

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Turnos y Reservas de Espacios"
        subtitle={`${activeInstitution.name} · Operación Diaria · ${formatReadableDateES(selectedDateISO)}`}
        icon={<Clock className="w-5 h-5" />}
        helpId="turnos"
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setQrScannerOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Check-in QR</span>
              </button>
              <HelpInfoButton helpId="turnos.btn_qr" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportBookingsCSV(store.slots, activeInstitution.name, currency)}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="turnos.btn_csv" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <HelpInfoButton helpId="turnos.btn_imprimir" size="xs" />
            </div>
            <BulkImportButton moduleId="turnos_reservas" variant="banner" />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => openCreateSlotModal()}
                className="px-4 py-1.5 rounded-xl bg-white text-[#820718] hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Turno</span>
              </button>
              <HelpInfoButton helpId="turnos.btn_nuevo" size="xs" />
            </div>
          </>
        }
      />

      {/* View Switcher + Date Control Row */}
      <div className={`p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${cardSurface}`}>
        <div className={`inline-flex flex-wrap items-center gap-1.5 p-1 rounded-lg border ${subtleSurface}`}>
            {(
              [
                { id: 'agenda', label: 'Agenda & Reserva', icon: CalendarIcon },
                { id: 'grilla', label: 'Grilla de Turnos', icon: Clock },
                { id: 'reservas', label: 'Padrón Reservas', icon: Users },
                { id: 'espacios', label: 'Espacios & Tarifas', icon: Building2 },
                { id: 'analitica', label: 'Analítica & Reglas', icon: BarChart3 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <div key={tab.id} className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'bg-[#182032] text-white border border-white/15'
                          : 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                        : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                  <HelpInfoButton helpId={`turnos.tab_${tab.id}`} size="xs" />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAllDates(false);
                setSelectedDateISO((d) => addDaysToISO(d, -1));
              }}
              aria-label="Día anterior"
              className={`p-2 rounded-lg border cursor-pointer ${subtleSurface}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDateISO}
              onChange={(e) => {
                if (e.target.value) {
                  setSelectedDateISO(e.target.value);
                  setShowAllDates(false);
                }
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-mono tabular-nums ${subtleSurface}`}
            />
            <button
              type="button"
              onClick={() => {
                setShowAllDates(false);
                setSelectedDateISO((d) => addDaysToISO(d, 1));
              }}
              aria-label="Día siguiente"
              className={`p-2 rounded-lg border cursor-pointer ${subtleSurface}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedDateISO(todayISO);
                setShowAllDates(false);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                !showAllDates && selectedDateISO === todayISO
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                  : subtleSurface
              }`}
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setShowAllDates((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                showAllDates
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                  : subtleSurface
              }`}
            >
              {showAllDates ? 'Viendo todas las fechas' : 'Ver todas las fechas'}
            </button>
          </div>
        </div>

      {toastMsg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-3 ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <NeonKpiCard
          label="Turnos Programados"
          value={kpiStats.slotsCount}
          secondaryValue={`${kpiStats.openSlotsCount} con cupo`}
          subtitle="Agenda activa de instalaciones y canchas"
          accentColor="#2E8B6D"
          visualKey="turnos reserva"
          indexSeed={0}
          helpId="turnos.kpi_programados"
          icon={<CalendarIcon className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Ocupación & Check-in"
          value={`${kpiStats.occupancyPct}%`}
          subtitle={`${kpiStats.totalBooked}/${kpiStats.totalCapacity} cupos · ${kpiStats.totalCheckIns} en sala`}
          accentColor="#3B7DDD"
          visualKey="espacio sede"
          indexSeed={1}
          helpId="turnos.kpi_ocupacion"
          icon={<UserCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Lista de Espera Activa"
          value={kpiStats.totalWaitlist}
          subtitle={store.rules.autoPromoteWaitlist ? 'Auto-promoción activa' : 'Promoción manual'}
          subtitleAccent={store.rules.autoPromoteWaitlist}
          accentColor="#735EC2"
          visualKey="espera turnos"
          indexSeed={2}
          helpId="turnos.kpi_espera"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label={`Caja de Turnos (${currency})`}
          value={kpiStats.revenuePaid.toLocaleString('es-AR')}
          subtitle={`Pendiente ${kpiStats.revenuePending.toLocaleString('es-AR')}`}
          subtitleAccent
          accentColor="#C68A32"
          visualKey="caja cuotas"
          indexSeed={3}
          helpId="turnos.kpi_caja"
          icon={<Clock className="w-4 h-4" />}
        />
      </div>

      {/* Filter Bar (for Grilla & Reservas) */}
      {(viewMode === 'grilla' || viewMode === 'reservas') && (
        <div className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${cardSurface}`}>
          <div className="relative flex-1 max-w-md">
            <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar cancha, actividad, código TRN o socio..."
              className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${subtleSurface}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs flex items-center gap-1 ${mutedText}`}>
              <ListFilter className="w-3.5 h-3.5" />
              <span>Zona:</span>
            </span>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as 'Todas' | FacilityZone)}
              className={`px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
            >
              <option value="Todas">Todas las zonas</option>
              {BOOKING_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>

            {viewMode === 'grilla' && (
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'Todos' | 'Abierto' | 'Completo' | 'Pausado')
                }
                className={`px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
              >
                <option value="Todos">Todos los estados</option>
                <option value="Abierto">Con cupo disponible</option>
                <option value="Completo">Completos (Espera)</option>
                <option value="Pausado">Pausados</option>
              </select>
            )}
          </div>
        </div>
      )}

      {/* VIEW 0: AGENDA & RESERVA VISUAL (3-Step Activity -> Day -> Time Slots Screen) */}
      {viewMode === 'agenda' && (
        <BookingVisualWizardView
          isDark={isDark}
          currency={currency}
          slots={store.slots}
          facilities={store.facilities}
          selectedDateISO={selectedDateISO}
          onChangeDateISO={(dateISO) => {
            setShowAllDates(false);
            setSelectedDateISO(dateISO);
          }}
          selectedSlotId={selectedSlotId}
          onSelectSlotId={setSelectedSlotId}
          knownPeople={knownPeople}
          onConfirmReservation={async ({ slot, memberName, memberDoc, category, paymentStatus }) =>
            handleEnrollInSlot(slot, memberName, memberDoc, category, paymentStatus)
          }
          onOpenCreateSlot={(fac, dateISO) => openCreateSlotModal(fac, dateISO)}
          onOpenGridManagement={() => setViewMode('grilla')}
        />
      )}

      {/* VIEW 1: GRILLA DE TURNOS + RIGHT INSPECTOR 360 */}
      {viewMode === 'grilla' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Slots Grid */}
          <div className="xl:col-span-7 space-y-3">
            {filteredSlots.length === 0 ? (
              <div className={`p-8 text-center space-y-3 ${cardSurface}`}>
                <CalendarIcon className={`w-8 h-8 mx-auto ${mutedText}`} />
                <div>
                  <p className="text-sm font-semibold">No hay turnos registrados con estos filtros</p>
                  <p className={`text-xs mt-1 ${mutedText}`}>
                    Cambiá la fecha o creá un nuevo bloque horario para {formatReadableDateES(selectedDateISO)}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateSlotModal()}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear Primer Turno del Día</span>
                </button>
              </div>
            ) : (
              filteredSlots.map((slot) => {
                const effStatus = computeEffectiveSlotStatus(slot);
                const booked = getBookedCount(slot);
                const waitCount = getWaitlistCount(slot);
                const pct = Math.min(100, Math.round((booked / Math.max(1, slot.capacity)) * 100));
                const isSelected = selectedSlot?.id === slot.id;
                const slotAccent =
                  effStatus === 'Abierto' ? '#2E8B6D' : effStatus === 'Completo' ? '#C96846' : '#C83246';

                return (
                  <div
                    key={slot.id}
                    onClick={() => setSelectedSlotId(slot.id)}
                    role="button"
                    tabIndex={0}
                    style={{ '--neon-accent': slotAccent } as React.CSSProperties}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSlotId(slot.id);
                      }
                    }}
                    className={`p-4 transition-colors cursor-pointer ${cardSurface} ${
                      isSelected ? 'ring-2 ring-rose-500/80' : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                            {slot.startTime} - {slot.endTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{slot.zone}</span>
                          {showAllDates && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{slot.dateISO}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              effStatus === 'Abierto'
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : effStatus === 'Completo'
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : 'text-rose-600 dark:text-rose-400 font-medium'
                            }
                          >
                            {effStatus}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold mt-1 truncate">
                          {slot.facilityName}
                        </h3>
                        <p className={`text-xs mt-0.5 truncate ${mutedText}`}>
                          {slot.activityTitle} · {slot.coachName}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="text-xs font-mono tabular-nums font-semibold">
                          {formatMoney(slot.price, currency, slot.billingPeriod)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSlotId(slot.id);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                              effStatus === 'Pausado'
                              ? 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                              : effStatus === 'Completo'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                              : 'bg-rose-600 hover:bg-rose-500 transition-colors text-white'
                          }`}
                        >
                          {effStatus === 'Pausado'
                            ? 'Pausado'
                            : effStatus === 'Completo'
                            ? 'Anotar en Espera'
                            : 'Reservar Cupo'}
                        </button>
                      </div>
                    </div>

                    {/* Capacity bar */}
                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            effStatus === 'Completo'
                              ? 'bg-amber-500'
                              : effStatus === 'Pausado'
                              ? 'bg-slate-400'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums shrink-0">
                        {booked}/{slot.capacity} cupos
                        {waitCount > 0 ? ` · ${waitCount} en espera` : ''}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Inspector 360° */}
          <div className="xl:col-span-5">
            {selectedSlot ? (
              <div className={`p-5 space-y-4 ${cardSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                      <span className="font-mono tabular-nums">{selectedSlot.dateISO}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {selectedSlot.startTime} - {selectedSlot.endTime}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{computeEffectiveSlotStatus(selectedSlot)}</span>
                    </div>
                    <h3 className="text-lg font-bold mt-1">{selectedSlot.facilityName}</h3>
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      {selectedSlot.activityTitle} · {selectedSlot.coachName}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditSlotModal(selectedSlot)}
                      title="Editar bloque"
                      className={`p-2 rounded-lg border cursor-pointer ${subtleSurface}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSlotPaused(selectedSlot)}
                      title={selectedSlot.status === 'Pausado' ? 'Reabrir turno' : 'Pausar turno'}
                      className={`p-2 rounded-lg border cursor-pointer ${subtleSurface}`}
                    >
                      {selectedSlot.status === 'Pausado' ? (
                        <PlayCircle className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlot(selectedSlot.id)}
                      title="Eliminar bloque"
                      className={`p-2 rounded-lg border cursor-pointer hover:text-rose-500 ${subtleSurface}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {selectedSlot.notes && (
                  <p className={`text-xs p-3 rounded-lg border ${subtleSurface}`}>
                    {selectedSlot.notes}
                  </p>
                )}

                <MediaAttachmentGallery entityId={selectedSlot.id} />

                {/* Quick Enroll Form */}
                <div className={`p-3.5 rounded-lg border space-y-2.5 ${subtleSurface}`}>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5 text-rose-500" />
                      <span>
                        {computeEffectiveSlotStatus(selectedSlot) === 'Completo'
                          ? 'Agregar a Lista de Espera'
                          : 'Asignar Cupo Rápido'}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums font-normal">
                      {formatMoney(selectedSlot.price, currency, selectedSlot.billingPeriod)}
                    </span>
                  </div>

                  {knownPeople.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        const chosen = knownPeople.find((p) => p.id === e.target.value);
                        if (chosen) {
                          setEnrollName(chosen.name);
                          setEnrollDoc(chosen.doc);
                          setEnrollCategory(chosen.category);
                        }
                      }}
                      className={`w-full px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
                    >
                      <option value="">Seleccionar socio / jugador del padrón...</option>
                      {knownPeople.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.category}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={enrollName}
                      onChange={(e) => setEnrollName(e.target.value)}
                      placeholder="Nombre y Apellido"
                      className={`px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
                    />
                    <input
                      type="text"
                      value={enrollDoc}
                      onChange={(e) => setEnrollDoc(e.target.value)}
                      placeholder="DNI o Teléfono"
                      className={`px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={enrollPayment}
                      onChange={(e) => setEnrollPayment(e.target.value as BookingPaymentStatus)}
                      className={`px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
                    >
                      <option value="Incluido en cuota">Incluido en cuota</option>
                      <option value="Pagado">
                        Pagado ({formatMoney(selectedSlot.price, currency, selectedSlot.billingPeriod)})
                      </option>
                      <option value="Pendiente">Pendiente de cobro</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        void handleEnrollInSlot(
                          selectedSlot,
                          enrollName,
                          enrollDoc,
                          enrollCategory,
                          enrollPayment
                        )
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {computeEffectiveSlotStatus(selectedSlot) === 'Completo'
                        ? 'Sumar a Espera'
                        : 'Confirmar Reserva'}
                    </button>
                  </div>
                </div>

                {/* Enrolled Attendees List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>
                      Nómina del Turno ({getBookedCount(selectedSlot)}/{selectedSlot.capacity})
                    </span>
                    <span className={`font-mono tabular-nums font-normal ${mutedText}`}>
                      {getCheckInCount(selectedSlot)} check-in
                    </span>
                  </div>

                  {selectedSlot.attendees.length === 0 ? (
                    <p className={`text-xs py-4 text-center border rounded-lg ${subtleSurface} ${mutedText}`}>
                      Sin reservas todavía para este bloque horario.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg max-h-72 overflow-y-auto">
                      {selectedSlot.attendees.map((att) => (
                        <div
                          key={att.id}
                          className="p-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium truncate">{att.memberName}</p>
                            <div className={`flex flex-wrap items-center gap-1.5 text-[11px] ${mutedText}`}>
                              <span className="font-mono tabular-nums">{att.bookingCode}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  att.status === 'Check-in OK'
                                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                    : att.status === 'Lista de Espera'
                                    ? 'text-sky-600 dark:text-sky-400 font-medium'
                                    : att.status === 'Cancelado' || att.status === 'No Show'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : ''
                                }
                              >
                                {att.status}
                                {att.checkedInAt ? ` (${att.checkedInAt})` : ''}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  att.paymentStatus === 'Pendiente'
                                    ? 'text-amber-600 dark:text-amber-400 font-medium'
                                    : ''
                                }
                              >
                                {att.paymentStatus}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {att.paymentStatus === 'Pendiente' && att.status !== 'Cancelado' && (
                              <button
                                type="button"
                                onClick={() => handleMarkAttendeePaid(selectedSlot.id, att.id)}
                                title="Registrar pago"
                                className="px-2 py-1 rounded border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-medium cursor-pointer"
                              >
                                Cobrar
                              </button>
                            )}
                            {att.status === 'Confirmado' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleUpdateAttendeeStatus(selectedSlot.id, att.id, 'Check-in OK')
                                  }
                                  title="Marcar Check-in"
                                  className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-medium cursor-pointer"
                                >
                                  Check-in
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleUpdateAttendeeStatus(selectedSlot.id, att.id, 'No Show')
                                  }
                                  title="Marcar ausente (No Show)"
                                  className="p-1 rounded border border-slate-200 dark:border-white/10 text-slate-500 hover:text-amber-500 cursor-pointer"
                                >
                                  <UserMinus className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            {att.status === 'Lista de Espera' &&
                              getBookedCount(selectedSlot) < selectedSlot.capacity && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleUpdateAttendeeStatus(selectedSlot.id, att.id, 'Confirmado')
                                  }
                                  className="px-2 py-1 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[11px] font-medium cursor-pointer"
                                >
                                  Confirmar
                                </button>
                              )}
                            {att.status !== 'Cancelado' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleUpdateAttendeeStatus(selectedSlot.id, att.id, 'Cancelado')
                                }
                                title="Cancelar reserva"
                                className="p-1 rounded border border-slate-200 dark:border-white/10 text-slate-500 hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Slot Quick Actions Footer */}
                <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSendSlotReminder(selectedSlot)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${subtleSurface}`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Notificar Turno</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateSlot(selectedSlot, 1)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${subtleSurface}`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar +1d</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateSlot(selectedSlot, 7)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${subtleSurface}`}
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Duplicar +7d</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('asistencia')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${subtleSurface}`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Ir a Asistencia</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className={`p-6 text-center text-xs ${cardSurface} ${mutedText}`}>
                Seleccioná un turno de la izquierda para gestionar reservas, check-in y lista de espera.
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: PADRÓN COMPLETO DE RESERVAS */}
      {viewMode === 'reservas' && (
        <div className="space-y-4">
          <div className={`overflow-hidden ${cardSurface}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b border-slate-200 dark:border-white/10 ${subtleSurface}`}>
                    <th className="py-3 px-4 font-semibold">Código</th>
                    <th className="py-3 px-4 font-semibold">Socio / Atleta</th>
                    <th className="py-3 px-4 font-semibold">Espacio y Horario</th>
                    <th className="py-3 px-4 font-semibold">Estado</th>
                    <th className="py-3 px-4 font-semibold">Pago</th>
                    <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  {allReservationsRoster.length === 0 && externalTurnoRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={`py-8 text-center ${mutedText}`}>
                        No hay reservas registradas para el filtro actual.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {allReservationsRoster.map(({ slot, att }) => (
                        <tr key={att.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-mono tabular-nums font-medium">
                            {att.bookingCode}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium">{att.memberName}</p>
                            <p className={`text-[11px] ${mutedText}`}>
                              {att.memberDocOrPhone} · {att.categoryOrPlan}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium">{slot.facilityName}</p>
                            <p className={`text-[11px] font-mono tabular-nums ${mutedText}`}>
                              {slot.dateISO} · {slot.startTime} - {slot.endTime}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={
                                att.status === 'Check-in OK'
                                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                  : att.status === 'Lista de Espera'
                                  ? 'text-sky-600 dark:text-sky-400 font-medium'
                                  : att.status === 'Cancelado' || att.status === 'No Show'
                                  ? 'text-rose-600 dark:text-rose-400 font-medium'
                                  : ''
                              }
                            >
                              {att.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums">
                            {att.paymentStatus === 'Pagado'
                              ? `Pagado (${formatMoney(att.amount, currency)})`
                              : att.paymentStatus === 'Pendiente'
                              ? `Pendiente (${formatMoney(att.amount, currency)})`
                              : 'Incluido'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {att.status === 'Confirmado' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleUpdateAttendeeStatus(slot.id, att.id, 'Check-in OK')
                                  }
                                  className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium cursor-pointer whitespace-nowrap"
                                >
                                  Check-in
                                </button>
                              )}
                              {att.paymentStatus === 'Pendiente' && att.status !== 'Cancelado' && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkAttendeePaid(slot.id, att.id)}
                                  className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium cursor-pointer whitespace-nowrap"
                                >
                                  Cobrar
                                </button>
                              )}
                              {att.status !== 'Cancelado' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleUpdateAttendeeStatus(slot.id, att.id, 'Cancelado')
                                  }
                                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 text-slate-500 hover:text-rose-500 cursor-pointer whitespace-nowrap"
                                >
                                  Cancelar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}

                      {externalTurnoRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-mono tabular-nums font-medium">
                            {rec.bookingCode}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium">{rec.memberName}</p>
                            <p className={`text-[11px] ${mutedText}`}>Canje / Agenda Portal</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium">{rec.facilityName}</p>
                            <p className={`text-[11px] font-mono tabular-nums ${mutedText}`}>
                              {rec.dateISO} · {rec.timeRange}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-medium">
                            {rec.status}
                          </td>
                          <td className="py-3 px-4">{rec.paymentStatus}</td>
                          <td className={`py-3 px-4 text-right ${mutedText}`}>Sincronizado</td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: ESPACIOS & TARIFAS */}
      {viewMode === 'espacios' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold">Espacios, Canchas y Consultorios Habilitados</h3>
              <p className={`text-xs ${mutedText}`}>
                Configurá cupos máximos, tarifas por turno y disponibilidad operativa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFacilityModal(true)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar Espacio</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {store.facilities.map((fac, fIdx) => {
              const facSlotsToday = store.slots.filter(
                (s) => s.facilityId === fac.id && s.dateISO === selectedDateISO
              );
              const facAccentPool = ['#2E8B6D', '#3B7DDD', '#C96846', '#735EC2', '#C83246', '#2B8499'];
              return (
                <div
                  key={fac.id}
                  style={{ '--neon-accent': fac.active ? facAccentPool[fIdx % facAccentPool.length] : '#64748B' } as React.CSSProperties}
                  className={`p-5 space-y-3 ${cardSurface}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className={`text-xs ${mutedText}`}>
                        <span>{fac.zone}</span>
                        <span aria-hidden="true"> · </span>
                        <span className={fac.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                          {fac.active ? 'Habilitado' : 'En mantenimiento'}
                        </span>
                      </div>
                      <h4 className="text-base font-bold mt-1">{fac.name}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFacilityActive(fac.id)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer shrink-0 ${subtleSurface}`}
                    >
                      {fac.active ? 'Pausar' : 'Habilitar'}
                    </button>
                  </div>

                  <p className={`text-xs ${mutedText}`}>{fac.surfaceOrEquipment}</p>
                  <MediaAttachmentGallery entityId={fac.id} compact />

                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs font-mono tabular-nums">
                    <span>Cupo base: {fac.defaultCapacity}</span>
                    <span>Tarifa: {formatMoney(fac.hourlyRate, currency)}</span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className={`text-xs font-mono tabular-nums ${mutedText}`}>
                      {facSlotsToday.length} bloque(s) el {selectedDateISO}
                    </span>
                    <button
                      type="button"
                      disabled={!fac.active}
                      onClick={() => openCreateSlotModal(fac)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors disabled:bg-slate-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      + Crear Turno
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 4: ANALÍTICA & REGLAS */}
      {viewMode === 'analitica' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Analytics Column */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-7 p-5 space-y-5 ${cardSurface}`}>
            <div>
              <h3 className="text-base font-bold">Rendimiento y Demanda por Franja y Espacio</h3>
              <p className={`text-xs mt-0.5 ${mutedText}`}>
                Tasa real de check-in: <strong className="font-mono tabular-nums">{analyticsData.checkInRate}%</strong> ·
                Ausentismo (No Show): <strong className="font-mono tabular-nums">{analyticsData.noShowRate}%</strong>
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold">Demanda por Franja Horaria</h4>
              {analyticsData.bands.map((band) => {
                const pct = band.cap > 0 ? Math.round((band.booked / band.cap) * 100) : 0;
                return (
                  <div key={band.label} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>{band.label}</span>
                      <span className="font-mono tabular-nums">
                        {band.booked}/{band.cap} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div className="h-full bg-rose-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
              <h4 className="text-xs font-semibold">Utilización e Ingresos por Instalación</h4>
              <div className="divide-y divide-slate-200 dark:divide-white/10">
                {analyticsData.byFacility.map((row) => (
                  <div key={row.facility.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{row.facility.name}</p>
                      <p className={`text-[11px] ${mutedText}`}>
                        {row.slotsCount} turnos · {row.booked}/{row.cap} cupos
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="font-semibold">{row.occupancyPct}% ocup.</p>
                      <p className={`text-[11px] ${mutedText}`}>{formatMoney(row.revenue, currency)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Rules Column */}
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-5 p-5 space-y-4 ${cardSurface}`}>
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-rose-500" />
              <h3 className="text-base font-bold">Reglas Automáticas de Reserva</h3>
            </div>

            <div className="space-y-3 text-xs">
              <label className={`p-3.5 rounded-lg border flex items-start justify-between gap-3 cursor-pointer ${subtleSurface}`}>
                <div>
                  <p className="font-semibold">Promoción automática desde Lista de Espera</p>
                  <p className={`mt-0.5 ${mutedText}`}>
                    Al cancelar un socio, el primero en espera pasa a Confirmado y recibe alerta.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={store.rules.autoPromoteWaitlist}
                  onChange={(e) => handleUpdateRules({ autoPromoteWaitlist: e.target.checked })}
                  className="mt-0.5 accent-rose-500"
                />
              </label>

              <label className={`p-3.5 rounded-lg border flex items-start justify-between gap-3 cursor-pointer ${subtleSurface}`}>
                <div>
                  <p className="font-semibold">Permitir reservas de invitados externos</p>
                  <p className={`mt-0.5 ${mutedText}`}>
                    Habilita el alta rápida sin legajo previo para alquiler de canchas.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={store.rules.allowExternalGuests}
                  onChange={(e) => handleUpdateRules({ allowExternalGuests: e.target.checked })}
                  className="mt-0.5 accent-rose-500"
                />
              </label>

              <label className={`p-3.5 rounded-lg border flex items-start justify-between gap-3 cursor-pointer ${subtleSurface}`}>
                <div>
                  <p className="font-semibold">Exigir pago acreditado en turnos arancelados</p>
                  <p className={`mt-0.5 ${mutedText}`}>
                    Marca alerta en caja si el socio ingresa con pago pendiente.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={store.rules.requirePaymentToConfirm}
                  onChange={(e) => handleUpdateRules({ requirePaymentToConfirm: e.target.checked })}
                  className="mt-0.5 accent-rose-500"
                />
              </label>

              <div className={`p-3.5 rounded-lg border space-y-2 ${subtleSurface}`}>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Ventana mínima de cancelación sin cargo</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {store.rules.cancelCutoffHours} hs antes
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={24}
                  value={store.rules.cancelCutoffHours}
                  onChange={(e) => handleUpdateRules({ cancelCutoffHours: Number(e.target.value) })}
                  className="w-full accent-rose-500"
                />
              </div>
            </div>

            <div className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${subtleSurface}`}>
              <AlertCircle className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
              <p className={mutedText}>
                Todas las reservas creadas aquí se sincronizan con Auditoría, Calendario y Centro de Notificaciones de {activeInstitution.name}.
              </p>
            </div>
          </div>
        </div>
      )}

      <Stage5CapabilityWorkbench
        lockedCapabilityCodes={['AX-05-061', 'AX-05-062', 'AX-05-064']}
        showAuditMatrix={false}
        compactMode={true}
        title="Agenda Kinésica por Recurso, Lista de Espera y Reprogramación"
        subtitle="Turnos por kinesiólogo/box, lista de espera priorizada por fase y reprogramación ágil ante inasistencias."
      />

      <Stage6CapabilityWorkbench
        lockedCapabilityCodes={['AX-06-091', 'AX-06-092', 'AX-06-093', 'AX-06-094', 'AX-06-095']}
        showAuditMatrix={false}
        compactMode={true}
        title="Agenda del Consultorio Nutricional, Paquetes y Lista de Espera"
        subtitle="Turnos por sede y modalidad presencial/virtual, duración por tipo de consulta, reprogramaciones y continuidad de sesiones."
      />

      <Stage8CapabilityWorkbench
        lockedCapabilityCodes={[
          'AX-08-005',
          'AX-08-014',
          'AX-08-028',
          'AX-08-029',
          'AX-08-052',
          'AX-08-056',
        ]}
        showAuditMatrix={false}
        compactMode={true}
        title="Horarios Pico, Ocupación por Franja, Cupos por Superficie y Planes Off-Peak"
        subtitle="Configuración de franjas de alta demanda, comparador Lunes–Domingo, cálculo determinístico de cupo máximo por m² y packs de clases."
      />

      <Stage9CapabilityWorkbench
        defaultCategoryIds={['9.6']}
        showAuditMatrix={false}
        compactMode={true}
        title="Agenda de Entrenadores Personales, Lista de Espera y Packs de Sesiones"
        subtitle="Control de horarios disponibles por entrenador, reprogramaciones con motivo, consultas de sala abierta y saldo de paquetes PT."
      />

      <Stage10CapabilityWorkbench
        defaultCategoryIds={['10.6', '10.7']}
        showAuditMatrix={false}
        compactMode={true}
        title="Estudio & Clases Grupales: Instructores, Suplencias, Niveles y Cupos Alternativos"
        subtitle="Grilla por sala, reemplazos sin choque horario, inscripción por nivel técnico, clases de prueba y alternativas inmediatas ante lista de espera."
      />

      <Stage13CapabilityWorkbench
        lockedCapabilityCodes={['AX-13-009', 'AX-13-015', 'AX-13-026', 'AX-13-046', 'AX-13-064', 'AX-13-074']}
        showAuditMatrix={false}
        compactMode={true}
        title="Agenda de Ensayos, Salas Instrumentales, Uso de Hornos/Talleres y Pruebas de Vestuario"
        subtitle="Coordinación sin solapamientos para elencos de danza, conjunto vocal, estudio de instrumento, talleres visuales y pruebas de talla."
      />

      <Stage14CapabilityWorkbench
        lockedCapabilityCodes={['AX-14-011', 'AX-14-012', 'AX-14-014', 'AX-14-016', 'AX-14-017', 'AX-14-018', 'AX-14-063', 'AX-14-092']}
        showAuditMatrix={false}
        compactMode={true}
        title="Carriles por Nivel y Ritmo, Grilla Horaria, Cupos, Nado Libre y Alquiler Externo"
        subtitle="Asignación por velocidad base/100m, listas de espera por horario, reubicaciones y reserva externa de andariveles."
      />

      <Stage15CapabilityWorkbench
        lockedCapabilityCodes={['AX-15-062', 'AX-15-067']}
        showAuditMatrix={false}
        compactMode={true}
        title="Agenda de Instructores por Tatami y Reserva de Mesas Examinadoras"
        subtitle="Distribución horaria de instructores por grupo y reserva exclusiva de áreas de combate para exámenes de grado."
      />

      <Stage17CapabilityWorkbench
        lockedCapabilityCodes={[
          'AX-17-011', 'AX-17-012', 'AX-17-013', 'AX-17-014', 'AX-17-015',
          'AX-17-019', 'AX-17-043', 'AX-17-045', 'AX-17-049', 'AX-17-062',
          'AX-17-063', 'AX-17-094',
        ]}
        showAuditMatrix={false}
        compactMode={true}
        title="Turnos de Cabina, Preferencias Previas, Buffer de Higiene y Disponibilidad"
        subtitle="Reserva por cabina y terapeuta, revisión obligatoria de contraindicaciones declaradas, tiempos entre turnos, puntualidad y circuitos."
      />

      <Stage20CapabilityWorkbench
        lockedCapabilityCodes={['AX-20-015', 'AX-20-063']}
        showAuditMatrix={false}
        compactMode={true}
        title="Turnos de Guardias Nocturnas en Campamento y Acuáticas Supervisadas de Colonia"
        subtitle="Asignación horaria de responsables nocturnos en carpas/cabañas y bloques acuáticos con guardavidas verificado."
      />

      {/* MODAL: CREATE / EDIT SLOT */}
      {showSlotModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden rounded-xl border ${modalCard}`}>
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-5 py-4">
              <h3 className="text-base font-bold">
                {slotForm.editingId ? 'Editar Bloque de Turno' : 'Crear Nuevo Turno / Bloque Horario'}
              </h3>
              <button type="button" onClick={() => setShowSlotModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveSlotForm(e)}
              className="flex-1 overflow-y-auto p-5 space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Espacio / Instalación</label>
                  {store.facilities.length > 0 ? (
                    <select
                      value={slotForm.facilityId}
                      onChange={(e) => {
                        const fac = store.facilities.find((f) => f.id === e.target.value);
                        setSlotForm((prev) => ({
                          ...prev,
                          facilityId: e.target.value,
                          capacity: fac ? fac.defaultCapacity : prev.capacity,
                          price: fac ? fac.hourlyRate : prev.price,
                          activityTitle: prev.editingId
                            ? prev.activityTitle
                            : fac
                            ? `Turno ${fac.name}`
                            : prev.activityTitle,
                        }));
                      }}
                      className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                    >
                      {store.facilities.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.zone})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={slotForm.customFacilityName}
                      onChange={(e) =>
                        setSlotForm((prev) => ({ ...prev, customFacilityName: e.target.value }))
                      }
                      placeholder="Ej. Cancha 1 / Consultorio / Sala"
                      className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                    />
                  )}
                </div>

                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Título o Actividad del Turno</label>
                  <input
                    type="text"
                    required
                    value={slotForm.activityTitle}
                    onChange={(e) =>
                      setSlotForm((prev) => ({ ...prev, activityTitle: e.target.value }))
                    }
                    placeholder="Ej. Evaluación Deportiva / Entrenamiento"
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Fecha inicio</label>
                  <input
                    type="date"
                    required
                    value={slotForm.dateISO}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setSlotForm((prev) => ({
                        ...prev,
                        dateISO: nextDate,
                        recurrenceDays:
                          prev.recurrenceDays.length <= 1 && nextDate
                            ? [getWeekdayFromISO(nextDate)]
                            : prev.recurrenceDays,
                      }));
                    }}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Inicio</label>
                  <input
                    type="time"
                    required
                    value={slotForm.startTime}
                    onChange={(e) =>
                      setSlotForm((prev) => ({ ...prev, startTime: e.target.value }))
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Fin</label>
                  <input
                    type="time"
                    required
                    value={slotForm.endTime}
                    onChange={(e) =>
                      setSlotForm((prev) => ({ ...prev, endTime: e.target.value }))
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                {!slotForm.editingId && (
                  <div>
                    <label className={`block mb-1 font-medium ${mutedText}`}>Fraccionar turnos</label>
                    <select
                      value={slotForm.slotIntervalMin}
                      onChange={(e) =>
                        setSlotForm((prev) => ({
                          ...prev,
                          slotIntervalMin: Number(e.target.value),
                        }))
                      }
                      className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                    >
                      <option value={0}>Bloque único completo</option>
                      <option value={30}>Turnos cada 30 min</option>
                      <option value={45}>Turnos cada 45 min</option>
                      <option value={60}>Turnos cada 60 min</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={`block mb-1 font-medium ${mutedText}`}>Profesor / Responsable</label>
                    <input
                      type="text"
                      value={slotForm.coachName}
                      onChange={(e) =>
                        setSlotForm((prev) => ({ ...prev, coachName: e.target.value }))
                      }
                      className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                    />
                  </div>
                  <div>
                    <label className={`block mb-1 font-medium ${mutedText}`}>Cupo Máximo</label>
                    <input
                      type="number"
                      min={1}
                      max={150}
                      value={slotForm.capacity}
                      onChange={(e) =>
                        setSlotForm((prev) => ({ ...prev, capacity: Number(e.target.value) }))
                      }
                      className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                    />
                  </div>
                </div>

                {/* Arancel + Modalidad (Por Día / Semanal / Mensual) */}
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>
                    Arancel ({currency}) y Modalidad de Cobro
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={slotForm.price}
                      onChange={(e) =>
                        setSlotForm((prev) => ({ ...prev, price: Number(e.target.value) }))
                      }
                      className={`w-28 shrink-0 px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                    />
                    <div
                      className={`flex flex-1 items-center rounded-lg border p-0.5 ${subtleSurface}`}
                    >
                      {(
                        [
                          { id: 'dia', label: 'Por Día' },
                          { id: 'semana', label: 'Semanal' },
                          { id: 'mes', label: 'Mensual' },
                        ] as const
                      ).map((bp) => (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() =>
                            setSlotForm((prev) => ({ ...prev, billingPeriod: bp.id }))
                          }
                          className={`flex-1 rounded-md py-1.5 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                            slotForm.billingPeriod === bp.id
                              ? 'bg-rose-600 text-white shadow-xs'
                              : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                          }`}
                        >
                          {bp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className={`mt-1 text-[10px] font-mono tabular-nums ${mutedText}`}>
                    Tarifa aplicada: {formatMoney(slotForm.price, currency, slotForm.billingPeriod)}
                  </p>
                </div>
              </div>

              {/* Recurrencia: Por Día / Semanal / Mensual + Selección de Días (Lun-Dom) */}
              {!slotForm.editingId && (
                <div className={`rounded-xl border p-3.5 space-y-3 ${subtleSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-semibold">
                      Recurrencia y Días de la Semana
                    </label>
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 p-0.5 bg-white dark:bg-[#121722]">
                      {(
                        [
                          { id: 'dia', label: 'Por Día' },
                          { id: 'semanal', label: 'Semanal' },
                          { id: 'mensual', label: 'Mensual' },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            setSlotForm((prev) => ({
                              ...prev,
                              recurrenceMode: mode.id,
                              repeatCount:
                                mode.id === 'dia'
                                  ? 1
                                  : mode.id === 'semanal'
                                  ? Math.max(1, prev.repeatCount > 12 ? 4 : prev.repeatCount)
                                  : Math.min(6, Math.max(1, prev.repeatCount)),
                            }))
                          }
                          className={`rounded-md px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            slotForm.recurrenceMode === mode.id
                              ? 'bg-rose-600 text-white'
                              : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mensual sub-option */}
                  {slotForm.recurrenceMode === 'mensual' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={`block mb-1 text-[11px] font-medium ${mutedText}`}>
                          Tipo de repetición mensual
                        </label>
                        <select
                          value={slotForm.monthlyRule}
                          onChange={(e) =>
                            setSlotForm((prev) => ({
                              ...prev,
                              monthlyRule: e.target.value as 'weekdays' | 'day_of_month',
                            }))
                          }
                          className={`w-full px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                        >
                          <option value="weekdays">Días elegidos cada semana del mes</option>
                          <option value="day_of_month">
                            Mismo día del mes (cada día {Number(slotForm.dateISO.split('-')[2] || 1)})
                          </option>
                        </select>
                      </div>
                      <div>
                        <label className={`block mb-1 text-[11px] font-medium ${mutedText}`}>
                          Duración mensual
                        </label>
                        <select
                          value={slotForm.repeatCount}
                          onChange={(e) =>
                            setSlotForm((prev) => ({ ...prev, repeatCount: Number(e.target.value) }))
                          }
                          className={`w-full px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                        >
                          <option value={1}>1 mes</option>
                          <option value={2}>2 meses</option>
                          <option value={3}>3 meses</option>
                          <option value={6}>6 meses</option>
                          <option value={12}>12 meses (anual)</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {slotForm.recurrenceMode === 'semanal' && (
                    <div>
                      <label className={`block mb-1 text-[11px] font-medium ${mutedText}`}>
                        Cantidad de semanas
                      </label>
                      <select
                        value={slotForm.repeatCount}
                        onChange={(e) =>
                          setSlotForm((prev) => ({ ...prev, repeatCount: Number(e.target.value) }))
                        }
                        className={`w-full px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                      >
                        <option value={1}>1 semana</option>
                        <option value={2}>2 semanas seguidas</option>
                        <option value={3}>3 semanas seguidas</option>
                        <option value={4}>4 semanas seguidas (1 mes)</option>
                        <option value={8}>8 semanas seguidas (2 meses)</option>
                        <option value={12}>12 semanas seguidas (3 meses)</option>
                      </select>
                    </div>
                  )}

                  {(slotForm.recurrenceMode !== 'mensual' ||
                    slotForm.monthlyRule === 'weekdays') && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`text-[11px] font-medium ${mutedText}`}>
                          Seleccioná los días (Lunes a Domingo):
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {[
                            { label: 'Lun-Vie', days: [1, 2, 3, 4, 5] },
                            { label: 'Lun/Mié/Vie', days: [1, 3, 5] },
                            { label: 'Mar/Jue', days: [2, 4] },
                            { label: 'Todos', days: [1, 2, 3, 4, 5, 6, 0] },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                setSlotForm((prev) => ({ ...prev, recurrenceDays: preset.days }))
                              }
                              className="rounded border border-slate-300 dark:border-white/15 px-2 py-0.5 text-[10px] font-medium hover:border-rose-500 cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-7 gap-1.5">
                        {BOOKING_WEEKDAYS.map((wd) => {
                          const active = slotForm.recurrenceDays.includes(wd.dayIndex);
                          return (
                            <button
                              key={wd.dayIndex}
                              type="button"
                              onClick={() => {
                                setSlotForm((prev) => {
                                  const exists = prev.recurrenceDays.includes(wd.dayIndex);
                                  const next = exists
                                    ? prev.recurrenceDays.filter((d) => d !== wd.dayIndex)
                                    : [...prev.recurrenceDays, wd.dayIndex];
                                  return {
                                    ...prev,
                                    recurrenceDays:
                                      next.length > 0 ? next : [getWeekdayFromISO(prev.dateISO)],
                                  };
                                });
                              }}
                              className={`rounded-lg border py-2 text-center text-[11px] font-semibold transition cursor-pointer ${
                                active
                                  ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
                                  : isDark
                                  ? 'border-white/10 bg-[#121722] text-slate-300 hover:border-white/25'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                              }`}
                            >
                              {wd.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className={mutedText}>
                      Días activos:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {slotForm.recurrenceMode === 'mensual' && slotForm.monthlyRule === 'day_of_month'
                          ? `Día ${Number(slotForm.dateISO.split('-')[2] || 1)} de cada mes`
                          : BOOKING_WEEKDAYS.filter((w) =>
                              slotForm.recurrenceDays.includes(w.dayIndex)
                            )
                              .map((w) => w.label)
                              .join(', ')}
                      </strong>
                    </span>
                    <span className="font-mono font-semibold text-rose-500 tabular-nums">
                      Se crearán {slotPreviewSummary.totalSlots} turno(s) ({slotPreviewSummary.datesCount} fecha(s) × {slotPreviewSummary.blocksCount} horario(s))
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Notas o requisitos</label>
                <textarea
                  rows={2}
                  value={slotForm.notes}
                  onChange={(e) => setSlotForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Ej. Uso obligatorio de botines sin tapones de aluminio..."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Adjuntar Foto, Video o GIF al turno"
                attachments={slotMedia}
                onChange={setSlotMedia}
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSlotModal(false)}
                  className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  {slotForm.editingId
                    ? 'Guardar Cambios'
                    : `Publicar ${slotPreviewSummary.totalSlots > 1 ? `${slotPreviewSummary.totalSlots} Turnos` : 'Turno'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD FACILITY */}
      {showFacilityModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-xl border p-5 space-y-4 ${modalCard}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Agregar Espacio Reservable</h3>
              <button type="button" onClick={() => setShowFacilityModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddFacility} className="space-y-3 text-xs">
              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Nombre del espacio</label>
                <input
                  type="text"
                  required
                  value={newFacName}
                  onChange={(e) => setNewFacName(e.target.value)}
                  placeholder="Ej. Cancha Sintética Techada #3"
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Zona operativa</label>
                <select
                  value={newFacZone}
                  onChange={(e) => setNewFacZone(e.target.value as FacilityZone)}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                >
                  {BOOKING_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Cupo base</label>
                  <input
                    type="number"
                    min={1}
                    value={newFacCap}
                    onChange={(e) => setNewFacCap(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Tarifa ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={newFacRate}
                    onChange={(e) => setNewFacRate(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Superficie / Equipamiento</label>
                <input
                  type="text"
                  value={newFacEquip}
                  onChange={(e) => setNewFacEquip(e.target.value)}
                  placeholder="Ej. Iluminación LED, cronómetro mural..."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Fotos, Videos o GIF del espacio"
                attachments={facMedia}
                onChange={setFacMedia}
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFacilityModal(false)}
                  className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  Guardar Espacio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
