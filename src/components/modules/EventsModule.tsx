import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  Calendar as CalendarIcon,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Edit3,
  FileText,
  Layers,
  ListChecks,
  MapPin,
  Plus,
  Printer,
  QrCode,
  Search,
  Send,
  Ticket,
  Trash2,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { addDaysToISO, formatReadableDateES, parseTimeToMinutes, toLocalDateISO } from '../../lib/calendarUtils';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  CrimsonSectionBanner,
  NeonArenaCard,
  NeonKpiCard,
  resolveSportCardVisual,
} from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage11CapabilityWorkbench } from './shared/Stage11CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';
import {
  AttendeeKind,
  EVENT_BLUEPRINTS,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  EventBlueprint,
  EventCategory,
  EventOperationalStatus,
  EventRegistration,
  EventTaskItem,
  InstitutionalEvent,
  buildSeedEvents,
  createTicketCode,
  exportEventDossierCSV,
  exportSingleEventICS,
  getEventCheckInCount,
  getEventTaskProgress,
  getEventTicketRevenue,
  getEventTotalExpenses,
} from '../../lib/eventsUtils';

type EventsViewMode = 'cartelera' | 'acreditaciones' | 'finanzas' | 'plantillas';
type InspectorTab = 'resumen' | 'entradas' | 'staff' | 'presupuesto';

interface EventFormState {
  editingId: string | null;
  title: string;
  category: EventCategory;
  status: EventOperationalStatus;
  dateISO: string;
  startTime: string;
  endTime: string;
  venue: string;
  coordinator: string;
  capacity: number;
  ticketPrice: number;
  budgetCap: number;
  description: string;
  blueprintId: string;
}

export const EventsModule: React.FC = () => {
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
  const storageKey = `sportpro_events_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());

  const [events, setEvents] = useState<InstitutionalEvent[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as InstitutionalEvent[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return buildSeedEvents(activeInstitution.id, user?.displayName || 'Staff');
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as InstitutionalEvent[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setEvents(parsed);
          return;
        }
      }
    } catch {
      // ignore
    }
    setEvents(buildSeedEvents(activeInstitution.id, user?.displayName || 'Staff'));
  }, [storageKey, activeInstitution.id, user?.displayName]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(events));
    } catch {
      // ignore
    }
  }, [storageKey, events]);

  // Views & Filters
  const [viewMode, setViewMode] = useState<EventsViewMode>('cartelera');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('resumen');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | EventCategory>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | EventOperationalStatus>('Todos');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  // Quick Registration form in Inspector
  const [regName, setRegName] = useState<string>('');
  const [regDoc, setRegDoc] = useState<string>('');
  const [regKind, setRegKind] = useState<AttendeeKind>('Deportista');
  const [regPaid, setRegPaid] = useState<'Pagado' | 'Pendiente' | 'Sin cargo'>('Pagado');
  const [regSector, setRegSector] = useState<string>('General');

  // Quick Agenda / Task / Staff / Expense inputs in Inspector
  const [newAgendaTime, setNewAgendaTime] = useState<string>('10:00');
  const [newAgendaTitle, setNewAgendaTitle] = useState<string>('');
  const [newAgendaResp, setNewAgendaResp] = useState<string>('Coordinación');
  const [newTaskLabel, setNewTaskLabel] = useState<string>('');
  const [newTaskArea, setNewTaskArea] = useState<EventTaskItem['area']>('Logística');
  const [newStaffName, setNewStaffName] = useState<string>('');
  const [newStaffRole, setNewStaffRole] = useState<string>('Voluntario / Puerta');
  const [newStaffShift, setNewStaffShift] = useState<string>('09:00 - 15:00');
  const [newExpConcept, setNewExpConcept] = useState<string>('');
  const [newExpCategory, setNewExpCategory] = useState<string>('Logística');
  const [newExpAmount, setNewExpAmount] = useState<number>(15000);

  // Create / Edit Event modal
  const [showEventModal, setShowEventModal] = useState<boolean>(false);
  const [eventMedia, setEventMedia] = useState<MediaAttachment[]>([]);
  const [eventForm, setEventForm] = useState<EventFormState>({
    editingId: null,
    title: '',
    category: 'Torneo Interno',
    status: 'Planificación',
    dateISO: addDaysToISO(todayISO, 5),
    startTime: '09:00',
    endTime: '14:00',
    venue: 'Estadio Central',
    coordinator: user?.displayName || 'Staff Institucional',
    capacity: 100,
    ticketPrice: 5000,
    budgetCap: 150000,
    description: '',
    blueprintId: 'none',
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  // Directory people for fast accreditation
  const knownPeople = useMemo(() => {
    return moduleItems
      .filter((i) => !i.deleted && (i.moduleId === 'personas' || i.moduleId === 'gimnasio'))
      .map((i) => ({
        id: i.id,
        name: i.title.split('—')[0].trim(),
        doc: (i.subtitle || '').split('·')[0].trim() || 'Socio',
        sector: i.category || 'Plantel',
      }));
  }, [moduleItems]);

  // Filter events
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (categoryFilter !== 'Todas' && ev.category !== categoryFilter) return false;
        if (statusFilter !== 'Todos' && ev.status !== statusFilter) return false;
        if (q) {
          const hit =
            ev.title.toLowerCase().includes(q) ||
            ev.venue.toLowerCase().includes(q) ||
            ev.coordinator.toLowerCase().includes(q) ||
            ev.registrations.some(
              (r) =>
                r.fullName.toLowerCase().includes(q) ||
                r.ticketCode.toLowerCase().includes(q)
            );
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  }, [events, categoryFilter, statusFilter, searchQuery]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || filteredEvents[0] || null,
    [events, selectedEventId, filteredEvents]
  );

  useEffect(() => {
    if (selectedEvent) {
      setRegPaid(selectedEvent.ticketPrice > 0 ? 'Pagado' : 'Sin cargo');
    }
  }, [selectedEvent?.id, selectedEvent?.ticketPrice]);

  // Global KPI summary
  const kpiSummary = useMemo(() => {
    const activeCount = events.filter((e) => e.status !== 'Finalizado' && e.status !== 'Suspendido').length;
    const totalRegs = events.reduce((acc, e) => acc + e.registrations.length, 0);
    const totalCheckedIn = events.reduce((acc, e) => acc + getEventCheckInCount(e), 0);
    const totalRevenue = events.reduce((acc, e) => acc + getEventTicketRevenue(e), 0);
    const totalExpenses = events.reduce((acc, e) => acc + getEventTotalExpenses(e), 0);
    const totalTasks = events.reduce((acc, e) => acc + e.tasks.length, 0);
    const doneTasks = events.reduce((acc, e) => acc + e.tasks.filter((t) => t.done).length, 0);
    const tasksPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    return {
      totalEvents: events.length,
      activeCount,
      totalRegs,
      totalCheckedIn,
      netBalance: totalRevenue - totalExpenses,
      totalRevenue,
      totalExpenses,
      doneTasks,
      totalTasks,
      tasksPct,
    };
  }, [events]);

  // Global registrations ledger across all events
  const allRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events
      .flatMap((ev) => ev.registrations.map((reg) => ({ ev, reg })))
      .filter(({ ev, reg }) => {
        if (categoryFilter !== 'Todas' && ev.category !== categoryFilter) return false;
        if (q) {
          return (
            reg.fullName.toLowerCase().includes(q) ||
            reg.ticketCode.toLowerCase().includes(q) ||
            ev.title.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [events, categoryFilter, searchQuery]);

  // Mutations
  const handleStatusChange = (ev: InstitutionalEvent, status: EventOperationalStatus) => {
    setEvents((prev) => prev.map((e) => (e.id === ev.id ? { ...e, status } : e)));
    if (status === 'Inscripciones Abiertas' || status === 'Suspendido') {
      addNotification({
        title: `Evento "${ev.title}": ${status}`,
        body: `Actualización de estado operativo para el ${formatReadableDateES(ev.dateISO)} en ${ev.venue}.`,
        level: status === 'Suspendido' ? 'warning' : 'info',
        moduleId: 'eventos',
      });
    }
    showToast(`Estado del evento cambiado a "${status}".`);
  };

  const handleRegisterAttendee = async (ev: InstitutionalEvent) => {
    const cleanName = regName.trim();
    if (!cleanName) {
      showToast('Ingresá nombre y apellido para emitir la entrada/acreditación.');
      return;
    }
    if (ev.registrations.length >= ev.capacity) {
      showToast('El evento alcanzó la capacidad máxima configurada.');
      return;
    }

    const ticketCode = createTicketCode();
    const newReg: EventRegistration = {
      id: `reg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ticketCode,
      fullName: cleanName,
      docOrPhone: regDoc.trim() || 'Acreditación s/doc',
      kind: regKind,
      paymentStatus: ev.ticketPrice > 0 ? regPaid : 'Sin cargo',
      ticketPrice: regPaid === 'Sin cargo' ? 0 : ev.ticketPrice,
      checkedIn: false,
      sectorNote: regSector.trim() || 'General',
    };

    setEvents((prev) =>
      prev.map((e) =>
        e.id === ev.id ? { ...e, registrations: [newReg, ...e.registrations] } : e
      )
    );

    setRegName('');
    setRegDoc('');

    logAudit(
      'Acreditación emitida en evento',
      'eventos',
      `${cleanName} (${ticketCode}) · ${ev.title}`
    );

    showToast(`Acreditación ${ticketCode} emitida para ${cleanName}.`);
  };

  const handleToggleCheckIn = (eventId: string, regId: string) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              registrations: e.registrations.map((r) =>
                r.id === regId
                  ? {
                      ...r,
                      checkedIn: !r.checkedIn,
                      checkedInAt: !r.checkedIn ? nowTime : undefined,
                    }
                  : r
              ),
            }
          : e
      )
    );
  };

  const handleMarkRegPaid = (eventId: string, regId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              registrations: e.registrations.map((r) =>
                r.id === regId ? { ...r, paymentStatus: 'Pagado' } : r
              ),
            }
          : e
      )
    );
    showToast('Pago de entrada acreditado.');
  };

  const handleDeleteReg = (eventId: string, regId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? { ...e, registrations: e.registrations.filter((r) => r.id !== regId) }
          : e
      )
    );
    showToast('Acreditación eliminada.');
  };

  const handleAddAgendaBlock = (ev: InstitutionalEvent) => {
    if (!newAgendaTitle.trim()) return;
    setEvents((prev) =>
      prev.map((e) =>
        e.id === ev.id
          ? {
              ...e,
              agenda: [
                ...e.agenda,
                {
                  id: `ea_${Date.now()}`,
                  time: newAgendaTime,
                  title: newAgendaTitle.trim(),
                  responsible: newAgendaResp.trim() || 'Staff',
                  done: false,
                },
              ].sort((a, b) => a.time.localeCompare(b.time)),
            }
          : e
      )
    );
    setNewAgendaTitle('');
  };

  const handleToggleAgendaDone = (eventId: string, blockId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              agenda: e.agenda.map((b) => (b.id === blockId ? { ...b, done: !b.done } : b)),
            }
          : e
      )
    );
  };

  const handleToggleTask = (eventId: string, taskId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              tasks: e.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
            }
          : e
      )
    );
  };

  const handleAddTask = (ev: InstitutionalEvent) => {
    if (!newTaskLabel.trim()) return;
    setEvents((prev) =>
      prev.map((e) =>
        e.id === ev.id
          ? {
              ...e,
              tasks: [
                ...e.tasks,
                {
                  id: `et_${Date.now()}`,
                  label: newTaskLabel.trim(),
                  area: newTaskArea,
                  done: false,
                },
              ],
            }
          : e
      )
    );
    setNewTaskLabel('');
  };

  const handleAddStaff = (ev: InstitutionalEvent) => {
    if (!newStaffName.trim()) return;
    setEvents((prev) =>
      prev.map((e) =>
        e.id === ev.id
          ? {
              ...e,
              staff: [
                ...e.staff,
                {
                  id: `es_${Date.now()}`,
                  staffName: newStaffName.trim(),
                  role: newStaffRole.trim() || 'Staff',
                  shiftTime: newStaffShift.trim() || `${ev.startTime} - ${ev.endTime}`,
                  confirmed: true,
                },
              ],
            }
          : e
      )
    );
    setNewStaffName('');
  };

  const handleToggleStaffConfirm = (eventId: string, staffId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              staff: e.staff.map((s) =>
                s.id === staffId ? { ...s, confirmed: !s.confirmed } : s
              ),
            }
          : e
      )
    );
  };

  const handleAddExpense = (ev: InstitutionalEvent) => {
    if (!newExpConcept.trim() || newExpAmount <= 0) return;
    setEvents((prev) =>
      prev.map((e) =>
        e.id === ev.id
          ? {
              ...e,
              expenses: [
                ...e.expenses,
                {
                  id: `ex_${Date.now()}`,
                  concept: newExpConcept.trim(),
                  category: newExpCategory,
                  amount: Number(newExpAmount),
                },
              ],
            }
          : e
      )
    );
    setNewExpConcept('');
  };

  const handleDeleteExpense = (eventId: string, expId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? { ...e, expenses: e.expenses.filter((x) => x.id !== expId) }
          : e
      )
    );
  };

  const handleDuplicateEvent = (ev: InstitutionalEvent) => {
    const nextDate = addDaysToISO(ev.dateISO, 7);
    const dup: InstitutionalEvent = {
      ...ev,
      id: `evt_${Date.now()}`,
      title: `${ev.title} (Edición +7d)`,
      status: 'Planificación',
      dateISO: nextDate,
      registrations: [],
      tasks: ev.tasks.map((t) => ({ ...t, id: `${t.id}_dup_${Date.now()}`, done: false })),
      agenda: ev.agenda.map((a) => ({ ...a, id: `${a.id}_dup_${Date.now()}`, done: false })),
    };
    setEvents((prev) => [dup, ...prev]);
    setSelectedEventId(dup.id);
    showToast(`Evento duplicado para el ${formatReadableDateES(nextDate)}.`);
  };

  const handleDeleteEvent = (ev: InstitutionalEvent) => {
    setEvents((prev) => prev.filter((e) => e.id !== ev.id));
    if (selectedEventId === ev.id) setSelectedEventId(null);
    showToast(`Evento "${ev.title}" eliminado.`);
  };

  const handleSyncToCalendar = async (ev: InstitutionalEvent) => {
    await createModuleItem({
      moduleId: 'eventos',
      areaId: 'area_operacion',
      title: ev.title,
      subtitle: `${ev.venue} · ${ev.startTime}-${ev.endTime} · Coord: ${ev.coordinator}`,
      category: ev.category,
      status: ev.status,
      metricValue: `${ev.registrations.length}/${ev.capacity}`,
      dateStr: ev.dateISO,
    });
    addNotification({
      title: `Evento publicado en Calendario y Portal: ${ev.title}`,
      body: `${formatReadableDateES(ev.dateISO)} (${ev.startTime} hs) · ${ev.venue}.`,
      level: 'info',
      moduleId: 'eventos',
    });
    showToast('Evento sincronizado con Calendario, Portal Deportivo y Notificaciones.');
  };

  const openCreateModal = (blueprint?: EventBlueprint) => {
    setEventForm({
      editingId: null,
      title: blueprint ? blueprint.title : '',
      category: blueprint ? blueprint.category : 'Torneo Interno',
      status: 'Planificación',
      dateISO: addDaysToISO(todayISO, 5),
      startTime: '09:00',
      endTime: blueprint ? `${String(9 + blueprint.defaultDurationHours).padStart(2, '0')}:00` : '14:00',
      venue: 'Estadio Central & SUM',
      coordinator: user?.displayName || 'Staff Institucional',
      capacity: blueprint ? blueprint.defaultCapacity : 100,
      ticketPrice: blueprint ? blueprint.defaultTicketPrice : 5000,
      budgetCap: blueprint ? blueprint.defaultBudgetCap : 150000,
      description: blueprint ? blueprint.summary : '',
      blueprintId: blueprint ? blueprint.id : 'none',
    });
    setEventMedia([]);
    setViewMode('cartelera');
    setShowEventModal(true);
  };

  const openEditModal = (ev: InstitutionalEvent) => {
    setEventForm({
      editingId: ev.id,
      title: ev.title,
      category: ev.category,
      status: ev.status,
      dateISO: ev.dateISO,
      startTime: ev.startTime,
      endTime: ev.endTime,
      venue: ev.venue,
      coordinator: ev.coordinator,
      capacity: ev.capacity,
      ticketPrice: ev.ticketPrice,
      budgetCap: ev.budgetCap,
      description: ev.description,
      blueprintId: 'none',
    });
    setEventMedia(getEntityMedia(ev.id));
    setShowEventModal(true);
  };

  const handleSaveEventForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventForm.title.trim()) return;
    if (parseTimeToMinutes(eventForm.endTime) <= parseTimeToMinutes(eventForm.startTime)) {
      showToast('La hora de cierre debe ser posterior a la hora de inicio.');
      return;
    }

    if (eventForm.editingId) {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventForm.editingId
            ? {
                ...ev,
                title: eventForm.title.trim(),
                category: eventForm.category,
                status: eventForm.status,
                dateISO: eventForm.dateISO,
                startTime: eventForm.startTime,
                endTime: eventForm.endTime,
                venue: eventForm.venue.trim() || 'Sede Central',
                coordinator: eventForm.coordinator.trim() || 'Staff',
                capacity: Math.max(1, Number(eventForm.capacity) || 1),
                ticketPrice: Math.max(0, Number(eventForm.ticketPrice) || 0),
                budgetCap: Math.max(0, Number(eventForm.budgetCap) || 0),
                description: eventForm.description.trim(),
              }
            : ev
        )
      );
      if (eventMedia.length > 0) {
        saveEntityMedia(eventForm.editingId, eventMedia);
      }
      setEventMedia([]);
      setShowEventModal(false);
      showToast('Evento actualizado correctamente.');
      return;
    }

    const bp = EVENT_BLUEPRINTS.find((b) => b.id === eventForm.blueprintId);
    const created: InstitutionalEvent = {
      id: `evt_${Date.now()}`,
      title: eventForm.title.trim(),
      category: eventForm.category,
      status: eventForm.status,
      dateISO: eventForm.dateISO,
      startTime: eventForm.startTime,
      endTime: eventForm.endTime,
      venue: eventForm.venue.trim() || 'Sede Central',
      coordinator: eventForm.coordinator.trim() || 'Staff',
      capacity: Math.max(1, Number(eventForm.capacity) || 1),
      ticketPrice: Math.max(0, Number(eventForm.ticketPrice) || 0),
      budgetCap: Math.max(0, Number(eventForm.budgetCap) || 0),
      description: eventForm.description.trim(),
      registrations: [],
      tasks: bp
        ? bp.tasks.map((t, idx) => ({
            id: `et_${Date.now()}_${idx}`,
            label: t.label,
            area: t.area,
            done: false,
          }))
        : [
            { id: `et_${Date.now()}_0`, label: 'Confirmar sede y permisos operativos', area: 'Logística', done: false },
            { id: `et_${Date.now()}_1`, label: 'Revisar cobertura médica y botiquín', area: 'Seguridad', done: false },
          ],
      staff: bp
        ? bp.staffRoles.map((role, idx) => ({
            id: `es_${Date.now()}_${idx}`,
            staffName: idx === 0 ? eventForm.coordinator.trim() || 'A designar' : 'A designar',
            role,
            shiftTime: `${eventForm.startTime} - ${eventForm.endTime}`,
            confirmed: idx === 0,
          }))
        : [],
      agenda: bp
        ? bp.agenda.map((a, idx) => ({
            id: `ea_${Date.now()}_${idx}`,
            time: a.time,
            title: a.title,
            responsible: a.responsible,
            done: false,
          }))
        : [],
      expenses: [],
    };

    if (eventMedia.length > 0) {
      saveEntityMedia(created.id, eventMedia);
    }
    setEvents((prev) => [created, ...prev]);
    setSelectedEventId(created.id);
    setShowEventModal(false);

    await createModuleItem({
      moduleId: 'eventos',
      areaId: 'area_operacion',
      title: created.title,
      subtitle: `${created.venue} · ${created.startTime}-${created.endTime}`,
      category: created.category,
      status: created.status,
      metricValue: `0/${created.capacity}`,
      dateStr: created.dateISO,
      mediaAttachments: eventMedia,
    });
    setEventMedia([]);

    logAudit('Nuevo evento creado', 'eventos', `${created.title} (${created.dateISO})`);
    showToast(`Evento "${created.title}" creado y sincronizado.`);
  };

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-800';

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="space-y-3">
        <CrimsonSectionBanner
          title="Centro Integral de Eventos y Jornadas"
          subtitle={`${activeInstitution.name} · Producción, Acreditaciones y Balance · ${kpiSummary.totalEvents} eventos registrados`}
          icon={<Layers className="w-5 h-5" />}
          helpId="eventos"
          rightSlot={
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setQrScannerOpen(true)}
                  className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Acreditar QR</span>
                </button>
                <HelpInfoButton helpId="eventos.btn_qr" size="xs" />
              </div>
              {selectedEvent && (
                <>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => exportSingleEventICS(selectedEvent, activeInstitution.name)}
                      className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CalendarIcon className="w-3.5 h-3.5" />
                      <span>Exportar .ICS</span>
                    </button>
                    <HelpInfoButton helpId="eventos.btn_ics" size="xs" />
                  </div>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => exportEventDossierCSV(selectedEvent, activeInstitution.name, currency)}
                      className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Dossier CSV</span>
                    </button>
                    <HelpInfoButton helpId="eventos.btn_csv" size="xs" />
                  </div>
                </>
              )}
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <HelpInfoButton helpId="eventos.btn_imprimir" size="xs" />
              </div>
              <BulkImportButton moduleId="eventos" variant="banner" />
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-rose-700 hover:bg-rose-50 transition-colors text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nuevo Evento</span>
                </button>
                <HelpInfoButton helpId="eventos.btn_nuevo" size="xs" />
              </div>
            </div>
          }
        />

        {/* View Tabs */}
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className={`p-3 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}
        >
          <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border ${subtleSurface}`}>
            {(
              [
                { id: 'cartelera', label: 'Cartelera & Producción', icon: Layers },
                { id: 'acreditaciones', label: 'Acreditaciones & Entradas', icon: Ticket },
                { id: 'finanzas', label: 'Presupuesto & Balance', icon: Wallet },
                { id: 'plantillas', label: 'Plantillas de Jornada', icon: FileText },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'bg-[#182032] text-white border border-white/[0.08]'
                          : 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                        : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                  <HelpInfoButton helpId={`eventos.tab_${tab.id}`} size="xs" />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigateTo('calendario')}
                className={`px-3 py-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 cursor-pointer ${subtleSurface}`}
              >
                Ver en Calendario
              </button>
              <HelpInfoButton helpId="calendario" size="xs" />
            </div>
          </div>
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
          label="Eventos en Agenda"
          value={kpiSummary.activeCount}
          secondaryValue={`${kpiSummary.totalEvents} totales`}
          subtitle="Actividades institucionales programadas"
          accentColor="#C83246"
          visualKey="evento social"
          indexSeed={0}
          helpId="eventos.kpi_agenda"
          icon={<CalendarIcon className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Entradas & Acreditaciones"
          value={kpiSummary.totalRegs}
          secondaryValue={`${kpiSummary.totalCheckedIn} acreditados QR`}
          subtitle="Control de ingresos e invitados"
          accentColor="#3B7DDD"
          visualKey="ticket"
          indexSeed={1}
          helpId="eventos.kpi_entradas"
          icon={<Ticket className="w-4 h-4" />}
        />

        <NeonKpiCard
          label={`Balance Neto (${currency})`}
          value={kpiSummary.netBalance.toLocaleString('es-AR')}
          secondaryValue={`Ing. ${kpiSummary.totalRevenue.toLocaleString('es-AR')}`}
          subtitle="Recaudación neta sobre eventos"
          subtitleAccent={kpiSummary.netBalance >= 0}
          accentColor={kpiSummary.netBalance >= 0 ? '#2E8B6D' : '#C83246'}
          visualKey="caja"
          indexSeed={2}
          helpId="eventos.kpi_balance"
          icon={<Wallet className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Avance de Producción"
          value={`${kpiSummary.tasksPct}%`}
          secondaryValue={`${kpiSummary.doneTasks}/${kpiSummary.totalTasks} tareas`}
          subtitle="Logística, sonido y montaje"
          accentColor="#C96846"
          visualKey="campana"
          indexSeed={3}
          helpId="eventos.kpi_produccion"
          icon={<ClipboardCheck className="w-4 h-4" />}
        />
      </div>

      {/* Filters (Cartelera & Acreditaciones) */}
      {(viewMode === 'cartelera' || viewMode === 'acreditaciones') && (
        <div
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${cardSurface}`}
        >
          <div className="relative flex-1 max-w-md">
            <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar evento, sede, coordinador, código EVT o invitado..."
              className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${subtleSurface}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'Todas' | EventCategory)}
              className={`px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
            >
              <option value="Todas">Todas las categorías</option>
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {viewMode === 'cartelera' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Todos' | EventOperationalStatus)}
                className={`px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
              >
                <option value="Todos">Todos los estados</option>
                {EVENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* VIEW 1: CARTELERA & INSPECTOR 360° */}
      {viewMode === 'cartelera' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Events List */}
          <div className="xl:col-span-5 space-y-3">
            {filteredEvents.length === 0 ? (
              <div className={`p-8 rounded-xl border text-center space-y-3 ${cardSurface}`}>
                <CalendarPlus className={`w-8 h-8 mx-auto ${mutedText}`} />
                <div>
                  <p className="text-sm font-semibold">No hay eventos con estos filtros</p>
                  <p className={`text-xs mt-1 ${mutedText}`}>
                    Creá una jornada nueva o usá una plantilla prediseñada para comenzar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear Evento</span>
                </button>
              </div>
            ) : (
              filteredEvents.map((ev, idx) => {
                const isSel = selectedEvent?.id === ev.id;
                const occPct = Math.min(
                  100,
                  Math.round((ev.registrations.length / Math.max(1, ev.capacity)) * 100)
                );
                const taskStats = getEventTaskProgress(ev);
                const net = getEventTicketRevenue(ev) - getEventTotalExpenses(ev);
                const evVisual = resolveSportCardVisual(`${ev.category} ${ev.title}`, undefined, idx);

                return (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEventId(ev.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedEventId(ev.id);
                      }
                    }}
                    style={{ '--neon-accent': isSel ? '#C83246' : evVisual.accentHex } as React.CSSProperties}
                    className={`p-4 cursor-pointer space-y-2.5 ${cardSurface} ${
                      isSel ? 'ring-2 ring-rose-500/75' : ''
                    }`}
                  >
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatReadableDateES(ev.dateISO)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {ev.startTime} - {ev.endTime}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          ev.status === 'Inscripciones Abiertas' || ev.status === 'Confirmado'
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : ev.status === 'Suspendido'
                            ? 'text-rose-600 dark:text-rose-400 font-medium'
                            : 'font-medium'
                        }
                      >
                        {ev.status}
                      </span>
                    </div>

                    <h3 className="text-base font-bold leading-snug">{ev.title}</h3>

                    <div className={`flex flex-wrap items-center gap-3 text-xs ${mutedText}`}>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{ev.venue}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Entrada: {ev.ticketPrice > 0 ? `${currency} ${ev.ticketPrice.toLocaleString('es-AR')}` : 'Gratuita'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span>
                          Aforo {ev.registrations.length}/{ev.capacity} ({occPct}%)
                        </span>
                        <span>
                          Prod. {taskStats.done}/{taskStats.total} · Bal. {net.toLocaleString('es-AR')}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div className="h-full bg-rose-500" style={{ width: `${occPct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Inspector 360° */}
          <div className="xl:col-span-7">
            {selectedEvent ? (
              <div className={`p-5 rounded-xl border space-y-4 ${cardSurface}`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                      <span>{selectedEvent.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{selectedEvent.dateISO}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {selectedEvent.startTime} - {selectedEvent.endTime}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold mt-1">{selectedEvent.title}</h3>
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      Sede: {selectedEvent.venue} · Coordina: {selectedEvent.coordinator}
                    </p>
                    <MediaAttachmentGallery entityId={selectedEvent.id} />
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={selectedEvent.status}
                      onChange={(e) =>
                        handleStatusChange(selectedEvent, e.target.value as EventOperationalStatus)
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${subtleSurface}`}
                    >
                      {EVENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedEvent)}
                      title="Editar evento"
                      className={`p-2 rounded-lg border cursor-pointer ${subtleSurface}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(selectedEvent)}
                      title="Eliminar evento"
                      className={`p-2 rounded-lg border cursor-pointer hover:text-rose-500 ${subtleSurface}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inspector Sub-Tabs */}
                <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border ${subtleSurface}`}>
                  {(
                    [
                      { id: 'resumen', label: 'Cronograma & Resumen', icon: Clock },
                      {
                        id: 'entradas',
                        label: `Entradas (${selectedEvent.registrations.length})`,
                        icon: Ticket,
                      },
                      {
                        id: 'staff',
                        label: `Tareas & Staff (${getEventTaskProgress(selectedEvent).done}/${selectedEvent.tasks.length})`,
                        icon: ListChecks,
                      },
                      { id: 'presupuesto', label: 'Presupuesto & Caja', icon: Wallet },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    const active = inspectorTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setInspectorTab(t.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? isDark
                              ? 'bg-[#182032] text-white border border-white/[0.08]'
                              : 'bg-white text-slate-900 border border-slate-200 shadow-xs'
                            : mutedText
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* INSPECTOR TAB 1: RESUMEN & CRONOGRAMA */}
                {inspectorTab === 'resumen' && (
                  <div className="space-y-4">
                    {selectedEvent.description && (
                      <p className={`text-xs p-3.5 rounded-lg border ${subtleSurface}`}>
                        {selectedEvent.description}
                      </p>
                    )}

                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold">Cronograma Minuto a Minuto (Run of Show)</h4>
                      <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg">
                        {selectedEvent.agenda.length === 0 ? (
                          <p className={`p-3 text-xs ${mutedText}`}>
                            Sin bloques horarios cargados todavía.
                          </p>
                        ) : (
                          selectedEvent.agenda.map((b) => (
                            <label
                              key={b.id}
                              className="p-3 flex items-center justify-between gap-3 text-xs cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={b.done}
                                  onChange={() => handleToggleAgendaDone(selectedEvent.id, b.id)}
                                  className="accent-rose-500"
                                />
                                <span className="font-mono tabular-nums font-semibold shrink-0">
                                  {b.time}
                                </span>
                                <span className={b.done ? 'line-through opacity-60' : 'font-medium'}>
                                  {b.title}
                                </span>
                              </div>
                              <span className={`shrink-0 ${mutedText}`}>{b.responsible}</span>
                            </label>
                          ))
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                        <input
                          type="time"
                          value={newAgendaTime}
                          onChange={(e) => setNewAgendaTime(e.target.value)}
                          className={`sm:col-span-3 px-2.5 py-1.5 rounded-lg border text-xs font-mono tabular-nums ${subtleSurface}`}
                        />
                        <input
                          type="text"
                          value={newAgendaTitle}
                          onChange={(e) => setNewAgendaTitle(e.target.value)}
                          placeholder="Hito o actividad del cronograma..."
                          className={`sm:col-span-5 px-3 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
                        />
                        <input
                          type="text"
                          value={newAgendaResp}
                          onChange={(e) => setNewAgendaResp(e.target.value)}
                          placeholder="Responsable"
                          className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg border text-xs ${subtleSurface}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddAgendaBlock(selectedEvent)}
                          className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          + Hito
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* INSPECTOR TAB 2: ENTRADAS & ACREDITACIONES */}
                {inspectorTab === 'entradas' && (
                  <div className="space-y-4">
                    <div className={`p-3.5 rounded-lg border space-y-2.5 ${subtleSurface}`}>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="flex items-center gap-1.5">
                          <UserPlus className="w-3.5 h-3.5 text-rose-500" />
                          <span>Emitir Entrada / Acreditar Invitado</span>
                        </span>
                        <span className="font-mono tabular-nums font-normal">
                          {selectedEvent.registrations.length}/{selectedEvent.capacity} cupos
                        </span>
                      </div>

                      {knownPeople.length > 0 && (
                        <select
                          value=""
                          onChange={(e) => {
                            const chosen = knownPeople.find((p) => p.id === e.target.value);
                            if (chosen) {
                              setRegName(chosen.name);
                              setRegDoc(chosen.doc);
                              setRegSector(chosen.sector);
                            }
                          }}
                          className={`w-full px-3 py-1.5 rounded-lg border text-xs ${cardSurface}`}
                        >
                          <option value="">Precargar desde Padrón de Socios / Plantel...</option>
                          {knownPeople.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — {p.sector}
                            </option>
                          ))}
                        </select>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Nombre y Apellido"
                          className={`px-3 py-1.5 rounded-lg border text-xs ${cardSurface}`}
                        />
                        <input
                          type="text"
                          value={regDoc}
                          onChange={(e) => setRegDoc(e.target.value)}
                          placeholder="DNI o Teléfono"
                          className={`px-3 py-1.5 rounded-lg border text-xs ${cardSurface}`}
                        />
                        <input
                          type="text"
                          value={regSector}
                          onChange={(e) => setRegSector(e.target.value)}
                          placeholder="Sector / Categoría"
                          className={`px-3 py-1.5 rounded-lg border text-xs ${cardSurface}`}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={regKind}
                            onChange={(e) => setRegKind(e.target.value as AttendeeKind)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${cardSurface}`}
                          >
                            <option value="Deportista">Deportista</option>
                            <option value="Socio">Socio</option>
                            <option value="Familia / Tutor">Familia / Tutor</option>
                            <option value="Invitado">Invitado</option>
                            <option value="Prensa">Prensa</option>
                          </select>

                          <select
                            value={regPaid}
                            onChange={(e) =>
                              setRegPaid(e.target.value as 'Pagado' | 'Pendiente' | 'Sin cargo')
                            }
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${cardSurface}`}
                          >
                            <option value="Pagado">
                              Pagado ({currency} {selectedEvent.ticketPrice.toLocaleString('es-AR')})
                            </option>
                            <option value="Pendiente">Pendiente en puerta</option>
                            <option value="Sin cargo">Cortesía / Sin cargo</option>
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleRegisterAttendee(selectedEvent)}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Emitir Ticket EVT
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg max-h-72 overflow-y-auto">
                      {selectedEvent.registrations.length === 0 ? (
                        <p className={`p-4 text-center text-xs ${mutedText}`}>
                          Todavía no hay entradas ni acreditaciones emitidas.
                        </p>
                      ) : (
                        selectedEvent.registrations.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium truncate">{r.fullName}</p>
                              <div className={`flex flex-wrap items-center gap-1.5 text-[11px] ${mutedText}`}>
                                <span className="font-mono tabular-nums">{r.ticketCode}</span>
                                <span aria-hidden="true">·</span>
                                <span>{r.kind}</span>
                                <span aria-hidden="true">·</span>
                                <span>{r.sectorNote}</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    r.paymentStatus === 'Pagado'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : r.paymentStatus === 'Pendiente'
                                      ? 'text-amber-600 dark:text-amber-400 font-medium'
                                      : ''
                                  }
                                >
                                  {r.paymentStatus}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {r.paymentStatus === 'Pendiente' && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRegPaid(selectedEvent.id, r.id)}
                                  className="px-2 py-1 rounded border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-medium cursor-pointer"
                                >
                                  Cobrar
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleCheckIn(selectedEvent.id, r.id)}
                                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                                  r.checkedIn
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : subtleSurface
                                }`}
                              >
                                {r.checkedIn ? `Acreditado ${r.checkedInAt || ''}` : 'Acreditar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteReg(selectedEvent.id, r.id)}
                                className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* INSPECTOR TAB 3: TAREAS & STAFF */}
                {inspectorTab === 'staff' && (
                  <div className="space-y-4 text-xs">
                    <div className="space-y-2">
                      <h4 className="font-semibold">Checklist Operativo de Producción</h4>
                      <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg">
                        {selectedEvent.tasks.map((t) => (
                          <label
                            key={t.id}
                            className="p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={t.done}
                                onChange={() => handleToggleTask(selectedEvent.id, t.id)}
                                className="accent-rose-500"
                              />
                              <span className={t.done ? 'line-through opacity-60' : ''}>
                                {t.label}
                              </span>
                            </div>
                            <span className={`shrink-0 ${mutedText}`}>{t.area}</span>
                          </label>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <input
                          type="text"
                          value={newTaskLabel}
                          onChange={(e) => setNewTaskLabel(e.target.value)}
                          placeholder="Nueva tarea operativa..."
                          className={`flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                        />
                        <select
                          value={newTaskArea}
                          onChange={(e) => setNewTaskArea(e.target.value as EventTaskItem['area'])}
                          className={`px-2.5 py-1.5 rounded-lg border ${subtleSurface}`}
                        >
                          <option value="Logística">Logística</option>
                          <option value="Seguridad">Seguridad</option>
                          <option value="Finanzas">Finanzas</option>
                          <option value="Difusión">Difusión</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleAddTask(selectedEvent)}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                        >
                          + Tarea
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
                      <h4 className="font-semibold">Guardias, Staff y Voluntarios Asignados</h4>
                      <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg">
                        {selectedEvent.staff.length === 0 ? (
                          <p className={`p-3 ${mutedText}`}>Sin personal asignado aún.</p>
                        ) : (
                          selectedEvent.staff.map((st) => (
                            <div
                              key={st.id}
                              className="p-2.5 flex items-center justify-between gap-2"
                            >
                              <div>
                                <p className="font-medium">{st.staffName}</p>
                                <p className={`text-[11px] ${mutedText}`}>
                                  {st.role} · <span className="font-mono tabular-nums">{st.shiftTime}</span>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleToggleStaffConfirm(selectedEvent.id, st.id)}
                                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                                  st.confirmed
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : subtleSurface
                                }`}
                              >
                                {st.confirmed ? 'Confirmado' : 'Pendiente'}
                              </button>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                        <input
                          type="text"
                          value={newStaffName}
                          onChange={(e) => setNewStaffName(e.target.value)}
                          placeholder="Nombre responsable"
                          className={`sm:col-span-4 px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                        />
                        <input
                          type="text"
                          value={newStaffRole}
                          onChange={(e) => setNewStaffRole(e.target.value)}
                          placeholder="Rol / Puesto"
                          className={`sm:col-span-4 px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                        />
                        <input
                          type="text"
                          value={newStaffShift}
                          onChange={(e) => setNewStaffShift(e.target.value)}
                          placeholder="Horario"
                          className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg border font-mono ${subtleSurface}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddStaff(selectedEvent)}
                          className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                        >
                          + Staff
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* INSPECTOR TAB 4: PRESUPUESTO & CAJA */}
                {inspectorTab === 'presupuesto' && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className={`p-3 rounded-lg border ${subtleSurface}`}>
                        <p className={mutedText}>Ingresos Entradas</p>
                        <p className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {currency} {getEventTicketRevenue(selectedEvent).toLocaleString('es-AR')}
                        </p>
                      </div>
                      <div className={`p-3 rounded-lg border ${subtleSurface}`}>
                        <p className={mutedText}>Egresos Cargados</p>
                        <p className="text-base font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
                          {currency} {getEventTotalExpenses(selectedEvent).toLocaleString('es-AR')}
                        </p>
                      </div>
                      <div className={`p-3 rounded-lg border ${subtleSurface}`}>
                        <p className={mutedText}>Resultado Neto</p>
                        <p className="text-base font-bold font-mono tabular-nums mt-0.5">
                          {currency}{' '}
                          {(
                            getEventTicketRevenue(selectedEvent) -
                            getEventTotalExpenses(selectedEvent)
                          ).toLocaleString('es-AR')}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">Detalle de Gastos y Presupuesto Tope</h4>
                        <span className={`font-mono tabular-nums ${mutedText}`}>
                          Tope: {currency} {selectedEvent.budgetCap.toLocaleString('es-AR')}
                        </span>
                      </div>

                      <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg">
                        {selectedEvent.expenses.length === 0 ? (
                          <p className={`p-3 ${mutedText}`}>Sin gastos registrados aún.</p>
                        ) : (
                          selectedEvent.expenses.map((ex) => (
                            <div
                              key={ex.id}
                              className="p-2.5 flex items-center justify-between gap-2"
                            >
                              <div>
                                <p className="font-medium">{ex.concept}</p>
                                <p className={`text-[11px] ${mutedText}`}>{ex.category}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono tabular-nums font-semibold">
                                  {currency} {ex.amount.toLocaleString('es-AR')}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExpense(selectedEvent.id, ex.id)}
                                  className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                        <input
                          type="text"
                          value={newExpConcept}
                          onChange={(e) => setNewExpConcept(e.target.value)}
                          placeholder="Concepto del gasto..."
                          className={`sm:col-span-5 px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                        />
                        <input
                          type="text"
                          value={newExpCategory}
                          onChange={(e) => setNewExpCategory(e.target.value)}
                          placeholder="Rubro"
                          className={`sm:col-span-3 px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                        />
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={newExpAmount}
                          onChange={(e) => setNewExpAmount(Number(e.target.value))}
                          className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddExpense(selectedEvent)}
                          className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                        >
                          + Gasto
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Inspector Footer Actions */}
                <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSyncToCalendar(selectedEvent)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subtleSurface}`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Publicar en Calendario y Portal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateEvent(selectedEvent)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subtleSurface}`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar +7 días</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('finanzas')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subtleSurface}`}
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Ir a Finanzas</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-4">
                  <Stage7CapabilityWorkbench
                    lockedCapabilityCodes={['AX-07-027', 'AX-07-025', 'AX-07-030', 'AX-07-062']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Menús Multi-Disciplina y Asignación de Raciones del Evento"
                    subtitle="Coordinación alimentaria para delegaciones y torneos multideporte por franja y aprobación nutricional."
                  />
                  <Stage10CapabilityWorkbench
                    defaultCategoryIds={['10.9']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Masterclasses, Talleres Especiales, Muestras de Danza y Retiros del Estudio"
                    subtitle="Gestión de talleres con cupo arancelado, clases abiertas, eventos de comunidad, certificados PDF y encuestas post-taller."
                  />
                  <Stage11CapabilityWorkbench
                    defaultCategoryIds={['11.6', '11.7']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Convivencia Escolar, Ferias de Ciencias, Salidas Didácticas, Actos y Campamentos"
                    subtitle="Acuerdos de convivencia, registros reservados EOE, ferias, salidas con autorización de responsable, olimpiadas y campamentos."
                  />
                  <Stage13CapabilityWorkbench
                    defaultCategoryIds={['13.6', '13.9']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Audiciones, Jurado Privado, Muestras Anuales, Entradas QR y Programa de Gala"
                    subtitle="Convocatorias de audición, rúbricas confidenciales de jurado, orden de escenario, programa digital PDF y cierre de funciones."
                  />
                  <Stage14CapabilityWorkbench
                    lockedCapabilityCodes={['AX-14-057', 'AX-14-058', 'AX-14-059', 'AX-14-069', 'AX-14-093']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Festivales Acuáticos, Cámara de Llamada, Heat Sheets, Colonia en Pileta y Armado de Torneos"
                    subtitle="Calentamiento previo, pruebas participativas de escuela sin podio, colonia segura por nivel y checklist de partidores/banderines."
                  />
                  <Stage15CapabilityWorkbench
                    lockedCapabilityCodes={['AX-15-069', 'AX-15-093', 'AX-15-094', 'AX-15-095']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Seminarios con Maestros Invitados, Ceremonias e Intercambios entre Dojos"
                    subtitle="Organización de seminarios abiertos, calendario de ceremonias de grado, academias visitantes e intercambios técnicos."
                  />
                  <Stage17CapabilityWorkbench
                    lockedCapabilityCodes={['AX-17-048', 'AX-17-077', 'AX-17-079']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Recuperación para Delegaciones, Servicios Consumidos y Guardias en Torneos"
                    subtitle="Coordinación logística de cabinas para delegaciones visitantes, conteo de sesiones y cobertura en jornadas de competencia."
                  />
                  <Stage20CapabilityWorkbench
                    lockedCapabilityCodes={['AX-20-016', 'AX-20-075']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Jornadas de Aventura, Fogones e Interpretación del Paisaje"
                    subtitle="Guion paso a paso de jornadas especiales al aire libre y actividades ambientales recreativas en reserva o predio."
                  />
                </div>
              </div>
            ) : (
              <div className={`p-6 rounded-xl border text-center text-xs ${cardSurface} ${mutedText}`}>
                Seleccioná un evento para gestionar su cronograma, entradas, staff y presupuesto.
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: ACREDITACIONES GLOBALES */}
      {viewMode === 'acreditaciones' && (
        <div className={`rounded-xl border overflow-hidden ${cardSurface}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b border-slate-200 dark:border-white/10 ${subtleSurface}`}>
                  <th className="py-3 px-4 font-semibold">Ticket</th>
                  <th className="py-3 px-4 font-semibold">Asistente</th>
                  <th className="py-3 px-4 font-semibold">Evento</th>
                  <th className="py-3 px-4 font-semibold">Pago</th>
                  <th className="py-3 px-4 font-semibold">Acreditación QR</th>
                  <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {allRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={`py-8 text-center ${mutedText}`}>
                      No hay entradas ni acreditaciones que coincidan con la búsqueda.
                    </td>
                  </tr>
                ) : (
                  allRegistrations.map(({ ev, reg }) => (
                    <tr key={reg.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold">
                        {reg.ticketCode}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium">{reg.fullName}</p>
                        <p className={`text-[11px] ${mutedText}`}>
                          {reg.kind} · {reg.docOrPhone} · {reg.sectorNote}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium">{ev.title}</p>
                        <p className={`text-[11px] font-mono tabular-nums ${mutedText}`}>
                          {ev.dateISO} · {ev.venue}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {reg.paymentStatus === 'Pagado'
                          ? `Pagado (${currency} ${reg.ticketPrice.toLocaleString('es-AR')})`
                          : reg.paymentStatus}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            reg.checkedIn
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : mutedText
                          }
                        >
                          {reg.checkedIn ? `Ingresó (${reg.checkedInAt || 'OK'})` : 'Pendiente ingreso'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {reg.paymentStatus === 'Pendiente' && (
                            <button
                              type="button"
                              onClick={() => handleMarkRegPaid(ev.id, reg.id)}
                              className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium cursor-pointer"
                            >
                              Cobrar
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleCheckIn(ev.id, reg.id)}
                            className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                              reg.checkedIn
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-rose-600 hover:bg-rose-500 text-white'
                            }`}
                          >
                            {reg.checkedIn ? 'Revertir' : 'Acreditar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: PRESUPUESTO & BALANCE COMPARATIVO */}
      {viewMode === 'finanzas' && (
        <div className={`rounded-xl border overflow-hidden ${cardSurface}`}>
          <div className="p-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold">Balance Financiero Consolidado por Evento</h3>
              <p className={`text-xs ${mutedText}`}>
                Comparativo entre ingresos de entradas, gastos reales y presupuesto máximo asignado.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('finanzas')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${subtleSurface}`}
            >
              Abrir Tesorería ARS$
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b border-slate-200 dark:border-white/10 ${subtleSurface}`}>
                  <th className="py-3 px-4 font-semibold">Evento</th>
                  <th className="py-3 px-4 font-semibold">Fecha</th>
                  <th className="py-3 px-4 font-semibold text-right">Entradas</th>
                  <th className="py-3 px-4 font-semibold text-right">Ingresos ({currency})</th>
                  <th className="py-3 px-4 font-semibold text-right">Egresos ({currency})</th>
                  <th className="py-3 px-4 font-semibold text-right">Tope Presup.</th>
                  <th className="py-3 px-4 font-semibold text-right">Resultado Neto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {events.map((ev) => {
                  const rev = getEventTicketRevenue(ev);
                  const exp = getEventTotalExpenses(ev);
                  const net = rev - exp;
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-medium">{ev.title}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{ev.dateISO}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {ev.registrations.length}/{ev.capacity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {rev.toLocaleString('es-AR')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400">
                        {exp.toLocaleString('es-AR')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {ev.budgetCap.toLocaleString('es-AR')}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-bold ${
                          net >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {net.toLocaleString('es-AR')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 4: PLANTILLAS PROFESIONALES */}
      {viewMode === 'plantillas' && (
        <div className="space-y-4">
          <CrimsonSectionBanner
            title="Plantillas Profesionales de Jornada"
            subtitle="Seleccioná un formato operativo para precargar tareas, roles de staff y cronograma"
            icon={<ClipboardCheck className="w-5 h-5" />}
            helpId="eventos.tab_plantillas"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {EVENT_BLUEPRINTS.map((bp, idx) => {
              const visual = resolveSportCardVisual(`${bp.category} ${bp.title}`, undefined, idx);
              return (
                <NeonArenaCard
                  key={bp.id}
                  title={bp.title}
                  subtitle={bp.summary}
                  eyebrow={bp.category}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={() => openCreateModal(bp)}
                  topRightSlot={
                    <span className="px-2 py-0.5 rounded-md bg-black/55 border border-white/15 text-[10px] font-mono text-white tabular-nums">
                      {bp.defaultDurationHours}h · Aforo {bp.defaultCapacity}
                    </span>
                  }
                  metrics={[
                    { label: 'Tareas', value: bp.tasks.length },
                    { label: 'Roles Staff', value: bp.staffRoles.length },
                    { label: 'Bloques', value: bp.agenda.length },
                    {
                      label: 'Entrada Ref.',
                      value:
                        bp.defaultTicketPrice > 0
                          ? `${currency} ${bp.defaultTicketPrice.toLocaleString('es-AR')}`
                          : 'Gratuita',
                      highlight: true,
                    },
                  ]}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL CREATE / EDIT EVENT */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xl rounded-xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {eventForm.editingId ? 'Editar Evento Institucional' : 'Crear Nuevo Evento o Jornada'}
              </h3>
              <button type="button" onClick={() => setShowEventModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEventForm(e)} className="space-y-3 text-xs">
              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Nombre del Evento</label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ej. Torneo Apertura Juveniles 2026"
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Categoría</label>
                  <select
                    value={eventForm.category}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, category: e.target.value as EventCategory }))
                    }
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Estado Inicial</label>
                  <select
                    value={eventForm.status}
                    onChange={(e) =>
                      setEventForm((p) => ({
                        ...p,
                        status: e.target.value as EventOperationalStatus,
                      }))
                    }
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {EVENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Fecha</label>
                  <input
                    type="date"
                    required
                    value={eventForm.dateISO}
                    onChange={(e) => setEventForm((p) => ({ ...p, dateISO: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Inicio</label>
                  <input
                    type="time"
                    required
                    value={eventForm.startTime}
                    onChange={(e) => setEventForm((p) => ({ ...p, startTime: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Cierre</label>
                  <input
                    type="time"
                    required
                    value={eventForm.endTime}
                    onChange={(e) => setEventForm((p) => ({ ...p, endTime: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Sede / Predio</label>
                  <input
                    type="text"
                    value={eventForm.venue}
                    onChange={(e) => setEventForm((p) => ({ ...p, venue: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Coordinador General</label>
                  <input
                    type="text"
                    value={eventForm.coordinator}
                    onChange={(e) => setEventForm((p) => ({ ...p, coordinator: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Aforo Máximo</label>
                  <input
                    type="number"
                    min={1}
                    value={eventForm.capacity}
                    onChange={(e) => setEventForm((p) => ({ ...p, capacity: Number(e.target.value) }))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>
                    Entrada ({currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={eventForm.ticketPrice}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, ticketPrice: Number(e.target.value) }))
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>
                    Tope Gastos ({currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={eventForm.budgetCap}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, budgetCap: Number(e.target.value) }))
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
              </div>

              {!eventForm.editingId && (
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>
                    Plantilla de Producción (Opcional)
                  </label>
                  <select
                    value={eventForm.blueprintId}
                    onChange={(e) => setEventForm((p) => ({ ...p, blueprintId: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    <option value="none">Evento personalizado desde cero</option>
                    {EVENT_BLUEPRINTS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Descripción y Pautas</label>
                <textarea
                  rows={2}
                  value={eventForm.description}
                  onChange={(e) => setEventForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Detalle de premios, servicios médicos, accesos o requisitos..."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Material Multimedia del Evento (Foto, Video o GIF)"
                attachments={eventMedia}
                onChange={setEventMedia}
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  {eventForm.editingId ? 'Guardar Cambios' : 'Crear Evento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
