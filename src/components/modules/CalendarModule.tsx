import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  Filter,
  ListChecks,
  MapPin,
  Plus,
  Printer,
  Repeat,
  Search,
  Send,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';
import {
  CALENDAR_MONTH_NAMES,
  CALENDAR_WEEKDAYS_MON_FIRST,
  CalendarEvent,
  CalendarEventStatus,
  CalendarEventType,
  addDaysToISO,
  buildMonthGridDays,
  buildWeekDays,
  exportCalendarEventsCSV,
  exportCalendarEventsICS,
  findEventConflicts,
  formatReadableDateES,
  toLocalDateISO,
} from '../../lib/calendarUtils';

type CalendarViewMode = 'mes' | 'semana' | 'agenda' | 'instalaciones';

const EVENT_TYPES: CalendarEventType[] = [
  'Entrenamiento',
  'Partido',
  'Turno Gimnasio',
  'Evaluación Médica',
  'Evento Club',
  'Viaje / Gira',
];

const EVENT_STATUSES: CalendarEventStatus[] = [
  'Programado',
  'Confirmado',
  'Completado',
  'Reprogramado',
  'Cancelado',
];

const DEFAULT_FACILITIES = [
  'Cancha Principal Césped',
  'Campo Auxiliar 2',
  'Estadio Central',
  'Sala Smart Gym',
  'Consultorio Ciencias del Deporte',
  'Salón Sum & VideoLab',
];

const DEFAULT_CATEGORIES = [
  'Primera',
  'Sub-20',
  'Sub-18',
  'Femenino',
  'Básquetbol',
  'Smart Gym',
  'Institucional',
];

function createSeedEvents(_institutionId: string, _professorDefault: string): CalendarEvent[] {
  return [];
}

function getTypeAccentClasses(type: CalendarEventType, isDark: boolean): {
  chip: string;
  text: string;
  border: string;
} {
  switch (type) {
    case 'Partido':
      return {
        chip: isDark
          ? 'bg-rose-500/[0.16] border-rose-500/45 text-rose-200'
          : 'bg-rose-50 border-rose-200 text-rose-800',
        text: 'text-rose-500',
        border: 'border-rose-500/40',
      };
    case 'Entrenamiento':
      return {
        chip: isDark
          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
          : 'bg-emerald-50 border-emerald-200 text-emerald-800',
        text: 'text-emerald-500',
        border: 'border-emerald-500/40',
      };
    case 'Turno Gimnasio':
      return {
        chip: isDark
          ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
          : 'bg-sky-50 border-sky-200 text-sky-800',
        text: 'text-sky-500',
        border: 'border-sky-500/40',
      };
    case 'Evaluación Médica':
      return {
        chip: isDark
          ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
          : 'bg-amber-50 border-amber-200 text-amber-800',
        text: 'text-amber-500',
        border: 'border-amber-500/40',
      };
    case 'Viaje / Gira':
      return {
        chip: isDark
          ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-200'
          : 'bg-indigo-50 border-indigo-200 text-indigo-800',
        text: 'text-indigo-500',
        border: 'border-indigo-500/40',
      };
    default:
      return {
        chip: isDark
          ? 'bg-slate-800 border-white/15 text-slate-200'
          : 'bg-slate-100 border-slate-300 text-slate-800',
        text: 'text-slate-400',
        border: 'border-slate-300 dark:border-white/15',
      };
  }
}

export const CalendarModule: React.FC = () => {
  const {
    activeInstitution,
    user,
    theme,
    navigateTo,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    offlineSimulated,
  } = useSportPro();

  const isDark = theme === 'dark';
  const storageKey = `sportpro_calendar_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());

  const [localEvents, setLocalEvents] = useState<CalendarEvent[]>(() => {
    try {
      const raw = localStorage.getItem(`sportpro_calendar_v2_${activeInstitution.id}`);
      if (raw) {
        const parsed = JSON.parse(raw) as CalendarEvent[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as CalendarEvent[];
        if (Array.isArray(parsed)) {
          setLocalEvents(parsed);
          return;
        }
      }
    } catch {
      // Ignore
    }
    setLocalEvents([]);
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(localEvents));
    } catch {
      // Ignore quota
    }
  }, [storageKey, localEvents]);

  // Merge live moduleItems (partidos, entrenamientos, eventos, turnos) seamlessly without duplicating local events
  const allEvents = useMemo(() => {
    const localIds = new Set(localEvents.map((e) => e.id));
    const synced: CalendarEvent[] = [];

    for (const item of moduleItems) {
      if (item.deleted || item.institutionId !== activeInstitution.id) continue;
      if (!['calendario', 'entrenamientos', 'partidos', 'eventos'].includes(item.moduleId)) continue;
      const syncId = `mod_${item.id}`;
      if (localIds.has(syncId) || localEvents.some((l) => l.title === item.title && l.dateISO === (item.dateStr?.slice(0, 10) || todayISO))) {
        continue;
      }
      const type: CalendarEventType =
        item.moduleId === 'partidos'
          ? 'Partido'
          : item.moduleId === 'entrenamientos'
          ? 'Entrenamiento'
          : item.moduleId === 'eventos'
          ? 'Evento Club'
          : 'Turno Gimnasio';

      synced.push({
        id: syncId,
        title: item.title,
        type,
        dateISO: item.dateStr?.slice(0, 10) || todayISO,
        startTime: '18:00',
        endTime: '19:30',
        facility: DEFAULT_FACILITIES[0],
        category: item.category || 'Institucional',
        professor: user?.displayName || 'Staff SportPro',
        status: item.status === 'Completado' ? 'Completado' : 'Confirmado',
        confirmedCount: 16,
        capacityCount: 22,
        notes: item.subtitle || '',
        checklist: [],
        source: 'module_sync',
      });
    }

    return [...localEvents, ...synced].sort((a, b) => {
      const d = a.dateISO.localeCompare(b.dateISO);
      return d !== 0 ? d : a.startTime.localeCompare(b.startTime);
    });
  }, [localEvents, moduleItems, activeInstitution.id, todayISO, user?.displayName]);

  const now = new Date();
  const [viewMode, setViewMode] = useState<CalendarViewMode>('mes');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [focusedDateISO, setFocusedDateISO] = useState(todayISO);
  const [selectedEventId, setSelectedEventId] = useState<string>('cev_1');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Todos' | CalendarEventType>('Todos');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [facilityFilter, setFacilityFilter] = useState('Todas');
  const [onlyConflicts, setOnlyConflicts] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3400);
  };

  // Event Creator / Editor Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<CalendarEventType>('Entrenamiento');
  const [formDateISO, setFormDateISO] = useState(todayISO);
  const [formStartTime, setFormStartTime] = useState('18:00');
  const [formEndTime, setFormEndTime] = useState('19:30');
  const [formFacility, setFormFacility] = useState(DEFAULT_FACILITIES[0]);
  const [formCategory, setFormCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [formProfessor, setFormProfessor] = useState(user?.displayName || 'Enzo Veron');
  const [formCapacity, setFormCapacity] = useState(22);
  const [formRecurrence, setFormRecurrence] = useState<'none' | 'weekly4' | 'biweekly4'>('none');
  const [formNotes, setFormNotes] = useState('');
  const [formMedia, setFormMedia] = useState<MediaAttachment[]>([]);
  const [newCheckItem, setNewCheckItem] = useState('');

  const facilitiesList = useMemo(
    () => Array.from(new Set([...DEFAULT_FACILITIES, ...allEvents.map((e) => e.facility)])),
    [allEvents]
  );

  const categoriesList = useMemo(
    () => Array.from(new Set([...DEFAULT_CATEGORIES, ...allEvents.map((e) => e.category)])),
    [allEvents]
  );

  // Conflict map across all active events
  const conflictIdsSet = useMemo(() => {
    const ids = new Set<string>();
    for (const ev of allEvents) {
      if (findEventConflicts(ev, allEvents).length > 0) ids.add(ev.id);
    }
    return ids;
  }, [allEvents]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEvents.filter((ev) => {
      if (typeFilter !== 'Todos' && ev.type !== typeFilter) return false;
      if (categoryFilter !== 'Todas' && ev.category !== categoryFilter) return false;
      if (facilityFilter !== 'Todas' && ev.facility !== facilityFilter) return false;
      if (onlyConflicts && !conflictIdsSet.has(ev.id)) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.professor.toLowerCase().includes(q) ||
        ev.facility.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
      );
    });
  }, [allEvents, typeFilter, categoryFilter, facilityFilter, onlyConflicts, conflictIdsSet, searchQuery]);

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthEvents = useMemo(
    () => filteredEvents.filter((e) => e.dateISO.startsWith(monthPrefix)),
    [filteredEvents, monthPrefix]
  );

  const selectedEvent = useMemo(
    () =>
      filteredEvents.find((e) => e.id === selectedEventId) ??
      monthEvents[0] ??
      filteredEvents[0] ??
      null,
    [filteredEvents, monthEvents, selectedEventId]
  );

  const selectedEventConflicts = useMemo(
    () => (selectedEvent ? findEventConflicts(selectedEvent, allEvents) : []),
    [selectedEvent, allEvents]
  );

  // KPI metrics
  const kpis = useMemo(() => {
    const confirmed = monthEvents.filter((e) => e.status === 'Confirmado' || e.status === 'Completado').length;
    const matches = monthEvents.filter((e) => e.type === 'Partido');
    const nextMatch = matches.find((mEv) => mEv.dateISO >= todayISO) ?? matches[0] ?? null;
    const activeFacilities = new Set(monthEvents.map((e) => e.facility)).size;
    return {
      monthTotal: monthEvents.length,
      confirmed,
      matchesCount: matches.length,
      nextMatchLabel: nextMatch ? `${nextMatch.dateISO.slice(5)} · ${nextMatch.startTime}` : 'Sin partidos',
      activeFacilities,
      conflictCount: conflictIdsSet.size,
    };
  }, [monthEvents, todayISO, conflictIdsSet]);

  const monthGrid = useMemo(() => buildMonthGridDays(year, month), [year, month]);
  const weekDays = useMemo(() => buildWeekDays(focusedDateISO), [focusedDateISO]);

  // Modal live conflict warning
  const modalPreviewConflicts = useMemo(() => {
    if (!modalOpen) return [];
    return findEventConflicts(
      {
        id: editingEventId || 'draft_new',
        dateISO: formDateISO,
        startTime: formStartTime,
        endTime: formEndTime,
        facility: formFacility,
        status: 'Programado',
      },
      allEvents
    );
  }, [modalOpen, editingEventId, formDateISO, formStartTime, formEndTime, formFacility, allEvents]);

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
    setFocusedDateISO(`${y}-${String(m).padStart(2, '0')}-01`);
  };

  const openCreateModal = (dateOverride?: string, facilityOverride?: string) => {
    setEditingEventId(null);
    setFormTitle('');
    setFormType('Entrenamiento');
    setFormDateISO(dateOverride || focusedDateISO || todayISO);
    setFormStartTime('18:00');
    setFormEndTime('19:30');
    setFormFacility(facilityOverride || DEFAULT_FACILITIES[0]);
    setFormCategory(categoryFilter !== 'Todas' ? categoryFilter : DEFAULT_CATEGORIES[0]);
    setFormProfessor(user?.displayName || 'Enzo Veron');
    setFormCapacity(22);
    setFormRecurrence('none');
    setFormNotes('');
    setFormMedia([]);
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    setEditingEventId(ev.id);
    setFormTitle(ev.title);
    setFormType(ev.type);
    setFormDateISO(ev.dateISO);
    setFormStartTime(ev.startTime);
    setFormEndTime(ev.endTime);
    setFormFacility(ev.facility);
    setFormCategory(ev.category);
    setFormProfessor(ev.professor);
    setFormCapacity(ev.capacityCount);
    setFormRecurrence('none');
    setFormNotes(ev.notes || '');
    setFormMedia(getEntityMedia(ev.id));
    setModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingEventId && !editingEventId.startsWith('mod_')) {
      setLocalEvents((prev) =>
        prev.map((ev) =>
          ev.id === editingEventId
            ? {
                ...ev,
                title: formTitle.trim(),
                type: formType,
                dateISO: formDateISO,
                startTime: formStartTime,
                endTime: formEndTime,
                facility: formFacility.trim(),
                category: formCategory.trim(),
                professor: formProfessor.trim(),
                capacityCount: formCapacity,
                notes: formNotes.trim(),
              }
            : ev
        )
      );
      if (formMedia.length > 0) {
        saveEntityMedia(editingEventId, formMedia);
      }
      setSelectedEventId(editingEventId);
      setFormMedia([]);
      setModalOpen(false);
      showToast(`Evento "${formTitle.trim()}" actualizado.`);
      return;
    }

    const stepDays = formRecurrence === 'weekly4' ? 7 : formRecurrence === 'biweekly4' ? 14 : 0;
    const count = formRecurrence === 'none' ? 1 : 4;
    const createdList: CalendarEvent[] = [];

    for (let i = 0; i < count; i++) {
      const targetDate = i === 0 ? formDateISO : addDaysToISO(formDateISO, i * stepDays);
      createdList.push({
        id: `cev_${Date.now()}_${i}`,
        title: count > 1 ? `${formTitle.trim()} (${i + 1}/${count})` : formTitle.trim(),
        type: formType,
        dateISO: targetDate,
        startTime: formStartTime,
        endTime: formEndTime,
        facility: formFacility.trim(),
        category: formCategory.trim(),
        professor: formProfessor.trim(),
        status: 'Programado',
        confirmedCount: 0,
        capacityCount: formCapacity,
        notes: formNotes.trim(),
        checklist: [
          { id: `chk_${Date.now()}_1`, label: 'Confirmar asistencia del grupo', done: false },
          { id: `chk_${Date.now()}_2`, label: 'Verificar disponibilidad de espacio y material', done: false },
        ],
        source: 'local',
      });
    }

    if (formMedia.length > 0) {
      createdList.forEach((ev) => saveEntityMedia(ev.id, formMedia));
    }
    setLocalEvents((prev) => [...createdList, ...prev]);
    setSelectedEventId(createdList[0].id);
    setFocusedDateISO(formDateISO);
    const [yy, mm] = formDateISO.split('-').map(Number);
    if (yy && mm) {
      setYear(yy);
      setMonth(mm);
    }

    await createModuleItem({
      moduleId: 'calendario',
      areaId: 'area_operacion',
      title: createdList[0].title,
      subtitle: `${formFacility} · Prof. ${formProfessor} · ${formStartTime}-${formEndTime}`,
      category: formCategory,
      status: 'Confirmado',
      metricValue: `${formStartTime} hs`,
      dateStr: formDateISO,
      mediaAttachments: formMedia,
    });

    logAudit(
      'Evento Programado en Calendario',
      'calendario',
      `${createdList.length} evento(s) creado(s): "${formTitle.trim()}" en ${formFacility}.`
    );
    setFormMedia([]);
    setModalOpen(false);
    showToast(
      `${createdList.length > 1 ? `${createdList.length} sesiones recurrentes creadas` : 'Evento agendado'}${
        offlineSimulated ? ' (cola offline)' : ''
      }.`
    );
  };

  const handleDuplicatePlus7 = (ev: CalendarEvent) => {
    const nextDate = addDaysToISO(ev.dateISO, 7);
    const clone: CalendarEvent = {
      ...ev,
      id: `cev_dup_${Date.now()}`,
      dateISO: nextDate,
      status: 'Programado',
      confirmedCount: 0,
      source: 'local',
    };
    setLocalEvents((prev) => [clone, ...prev]);
    setSelectedEventId(clone.id);
    showToast(`Evento duplicado para el ${nextDate}.`);
  };

  const handleUpdateStatus = (evId: string, status: CalendarEventStatus) => {
    setLocalEvents((prev) => prev.map((ev) => (ev.id === evId ? { ...ev, status } : ev)));
    showToast(`Estado actualizado a "${status}".`);
  };

  const handleToggleChecklist = (evId: string, itemId: string) => {
    setLocalEvents((prev) =>
      prev.map((ev) =>
        ev.id === evId
          ? {
              ...ev,
              checklist: ev.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
            }
          : ev
      )
    );
  };

  const handleAddChecklistItem = () => {
    if (!selectedEvent || !newCheckItem.trim()) return;
    setLocalEvents((prev) =>
      prev.map((ev) =>
        ev.id === selectedEvent.id
          ? {
              ...ev,
              checklist: [
                ...ev.checklist,
                { id: `ck_${Date.now()}`, label: newCheckItem.trim(), done: false },
              ],
            }
          : ev
      )
    );
    setNewCheckItem('');
  };

  const handleDeleteLocalEvent = (ev: CalendarEvent) => {
    if (ev.source === 'module_sync') {
      showToast('Este evento proviene de otro módulo; edítalo o elimínalo desde su sección origen.');
      return;
    }
    setLocalEvents((prev) => prev.filter((x) => x.id !== ev.id));
    showToast(`Evento "${ev.title}" eliminado del calendario.`);
  };

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 outline-none'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 outline-none';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title="Calendario Institucional & Agenda de Instalaciones"
        subtitle={`03. Operación Diaria · ${activeInstitution.name} · ${CALENDAR_MONTH_NAMES[month - 1]} ${year}`}
        icon={<CalendarDays className="w-5 h-5" />}
        helpId="calendario"
        rightSlot={
          <>
            <BulkImportButton
              moduleId="calendario"
              alternateModuleIds={['calendario', 'eventos', 'partidos']}
              variant="banner"
            />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="px-4 py-1.5 rounded-xl bg-white text-[#820718] hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Evento / Sesión</span>
              </button>
              <HelpInfoButton helpId="calendario.btn_nuevo" label="Nuevo Evento" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  exportCalendarEventsICS(
                    monthEvents,
                    activeInstitution.name,
                    `Calendario_${activeInstitution.code}_${CALENDAR_MONTH_NAMES[month - 1]}_${year}.ics`
                  );
                  showToast('Archivo .ICS generado (compatible con Google Calendar, Outlook y Apple).');
                }}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-sky-300" />
                <span>Exportar .ICS</span>
              </button>
              <HelpInfoButton helpId="calendario.btn_ics" label="Exportar .ICS" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  exportCalendarEventsCSV(
                    monthEvents,
                    `Agenda_${activeInstitution.code}_${CALENDAR_MONTH_NAMES[month - 1]}_${year}.csv`
                  );
                  showToast('Agenda exportada en CSV.');
                }}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <HelpInfoButton helpId="calendario.btn_csv" label="Exportar CSV" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <HelpInfoButton helpId="calendario.btn_imprimir" label="Imprimir agenda" size="xs" />
            </div>
          </>
        }
      />

      {/* Inline Toast */}
      {toastMsg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <NeonKpiCard
          label={`Agenda del Mes (${CALENDAR_MONTH_NAMES[month - 1]})`}
          value={kpis.monthTotal}
          secondaryValue={`${kpis.confirmed} confirmados`}
          subtitle="Sincronizado con Partidos, Entrenamientos y Turnos"
          accentColor="#2E8B6D"
          visualKey="calendario"
          indexSeed={0}
          icon={<CalendarDays className="w-4 h-4" />}
          helpId="calendario.kpi_mes"
        />

        <NeonKpiCard
          label="Partidos & Competencias"
          value={kpis.matchesCount}
          secondaryValue={kpis.nextMatchLabel}
          subtitle="Próximo encuentro oficial programado"
          accentColor="#C83246"
          visualKey="partido"
          indexSeed={1}
          icon={<CalendarIcon className="w-4 h-4" />}
          helpId="calendario.kpi_partidos"
        />

        <NeonKpiCard
          label="Espacios & Canchas Activas"
          value={kpis.activeFacilities}
          secondaryValue={`de ${facilitiesList.length} totales`}
          subtitle="Uso distribuido por franjas horarias"
          accentColor="#3B7DDD"
          visualKey="espacios sede"
          indexSeed={2}
          icon={<MapPin className="w-4 h-4" />}
          helpId="calendario.kpi_espacios"
        />

        <NeonKpiCard
          label="Detector de Conflictos Horarios"
          value={kpis.conflictCount}
          secondaryValue={onlyConflicts ? 'Mostrar todos' : kpis.conflictCount > 0 ? 'Filtrar choques' : 'Sin choques'}
          subtitle="Control automático de superposición en canchas"
          subtitleAccent={onlyConflicts || kpis.conflictCount > 0}
          accentColor={kpis.conflictCount > 0 ? '#C96846' : '#735EC2'}
          visualKey="alerta"
          indexSeed={3}
          icon={<AlertTriangle className="w-4 h-4" />}
          onClick={() => setOnlyConflicts((v) => !v)}
          className={onlyConflicts ? 'ring-2 ring-rose-500/80' : ''}
          helpId="calendario.kpi_conflictos"
        />
      </div>

      {/* View Switcher & Filters Toolbar */}
      <div className={`p-4 space-y-3 text-xs ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented View Modes */}
          <div
            className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border ${
              isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200/80'
            }`}
          >
            {(
              [
                { id: 'mes', label: 'Vista Mensual', icon: CalendarDays, helpId: 'calendario.tab_mes' },
                { id: 'semana', label: 'Semana Horaria', icon: Clock, helpId: 'calendario.tab_semana' },
                { id: 'agenda', label: 'Lista & Agenda', icon: ListChecks, helpId: 'calendario.tab_agenda' },
                { id: 'instalaciones', label: 'Canchas & Salas', icon: MapPin, helpId: 'calendario.tab_instalaciones' },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <div key={v.id} className="inline-flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode(v.id)}
                    className={`px-3.5 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'bg-[#182032] text-white border border-white/[0.08]'
                          : 'bg-white text-slate-900 shadow-xs'
                        : mutedText
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-rose-500' : ''}`} />
                    <span>{v.label}</span>
                  </button>
                  <HelpInfoButton helpId={v.helpId} label={v.label} size="xs" />
                </div>
              );
            })}
          </div>

          {/* Date Navigation */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className={`px-2.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-white/[0.05]' : 'border-slate-200/90 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              aria-label="Mes calendario"
              className={`px-3 py-2 rounded-xl border font-semibold ${inputSurface}`}
            >
              {CALENDAR_MONTH_NAMES.map((mName, idx) => (
                <option key={mName} value={idx + 1}>
                  {mName}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={2020}
              max={2040}
              value={year}
              onChange={(e) => setYear(Number(e.target.value) || now.getFullYear())}
              aria-label="Año calendario"
              className={`w-20 px-2.5 py-2 rounded-xl border font-mono font-semibold text-center ${inputSurface}`}
            />

            <button
              type="button"
              onClick={() => {
                setYear(now.getFullYear());
                setMonth(now.getMonth() + 1);
                setFocusedDateISO(todayISO);
              }}
              className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 font-semibold cursor-pointer hover:bg-rose-500/20 transition-colors"
            >
              Hoy
            </button>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              className={`px-2.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-white/[0.05]' : 'border-slate-200/90 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar título, profesor, sede..."
              className={`w-full pl-8 pr-3 py-2 rounded-xl border ${inputSurface}`}
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
              className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
            >
              <option value="Todos">Tipo: Todos</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
          >
            <option value="Todas">Categoría: Todas</option>
            {categoriesList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={facilityFilter}
            onChange={(e) => setFacilityFilter(e.target.value)}
            className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
          >
            <option value="Todas">Instalación: Todas</option>
            {facilitiesList.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main 2-Column Workspace: Calendar Content (8 cols) + Event Inspector 360° (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 flex flex-col">
          {/* VIEW 1: MONTHLY GRID */}
          {viewMode === 'mes' && (
            <div className={`overflow-hidden flex-1 flex flex-col ${cardSurface}`}>
              <div className="grid grid-cols-7 border-b border-slate-200/80 dark:border-white/[0.08]">
                {CALENDAR_WEEKDAYS_MON_FIRST.map((wd) => (
                  <div
                    key={wd}
                    className={`py-2.5 text-center text-xs font-semibold border-r last:border-r-0 border-slate-200/80 dark:border-white/[0.06] ${
                      isDark ? 'bg-[#0B0E14] text-slate-300' : 'bg-slate-50/90 text-slate-700'
                    }`}
                  >
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 flex-1">
                {monthGrid.map((cell) => {
                  const dayEvents = filteredEvents.filter((ev) => ev.dateISO === cell.dateISO);
                  const isToday = cell.dateISO === todayISO;
                  const isFocused = cell.dateISO === focusedDateISO;

                  return (
                    <div
                      key={cell.dateISO}
                      onClick={() => setFocusedDateISO(cell.dateISO)}
                      className={`min-h-[110px] p-1.5 border-r border-b border-slate-200/80 dark:border-white/[0.06] flex flex-col gap-1 transition-colors cursor-pointer ${
                        !cell.inCurrentMonth
                          ? isDark
                            ? 'bg-[#0B0E14]/55 opacity-45'
                            : 'bg-slate-50/70 opacity-50'
                          : isFocused
                          ? isDark
                            ? 'bg-white/[0.04]'
                            : 'bg-rose-50/50'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between px-1">
                        <span
                          className={`text-xs font-mono tabular-nums font-semibold ${
                            isToday
                              ? 'px-1.5 py-0.5 rounded-md bg-rose-600 text-white'
                              : isFocused
                              ? 'text-rose-500'
                              : ''
                          }`}
                        >
                          {cell.dayNumber}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCreateModal(cell.dateISO);
                          }}
                          title={`Agendar evento el ${cell.dateISO}`}
                          className="opacity-40 hover:opacity-100 p-0.5 rounded-md cursor-pointer transition-opacity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="space-y-1 overflow-y-auto max-h-24">
                        {dayEvents.map((ev) => {
                          const acc = getTypeAccentClasses(ev.type, isDark);
                          const hasConflict = conflictIdsSet.has(ev.id);
                          const activeEv = selectedEvent?.id === ev.id;
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEventId(ev.id);
                                setFocusedDateISO(ev.dateISO);
                              }}
                              className={`w-full text-left px-1.5 py-1 rounded-lg border text-[11px] leading-tight cursor-pointer transition-colors ${
                                acc.chip
                              } ${activeEv ? 'ring-1 ring-rose-500' : ''}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono tabular-nums font-semibold">{ev.startTime}</span>
                                {hasConflict && (
                                  <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                                )}
                              </div>
                              <p className="truncate font-medium">{ev.title}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 2: WEEKLY PLANNER */}
          {viewMode === 'semana' && (
            <div className={`p-4 space-y-4 flex-1 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
                <div>
                  <h3 className="text-sm font-display font-bold">
                    Semana del {weekDays[0]} al {weekDays[6]}
                  </h3>
                  <p className={`text-xs ${mutedText}`}>Planificación cronológica de cargas, turnos y partidos</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setFocusedDateISO(addDaysToISO(focusedDateISO, -7))}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.10] cursor-pointer hover:border-rose-500/40 transition-colors"
                  >
                    Semana anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusedDateISO(addDaysToISO(focusedDateISO, 7))}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.10] cursor-pointer hover:border-rose-500/40 transition-colors"
                  >
                    Semana siguiente
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
                {weekDays.map((dISO, i) => {
                  const list = filteredEvents.filter((ev) => ev.dateISO === dISO);
                  const isToday = dISO === todayISO;
                  return (
                    <div
                      key={dISO}
                      className={`p-2.5 rounded-2xl border space-y-2 min-h-[260px] flex flex-col ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-1.5">
                        <div>
                          <p className={`text-[11px] font-semibold ${isToday ? 'text-rose-500' : ''}`}>
                            {CALENDAR_WEEKDAYS_MON_FIRST[i]}
                          </p>
                          <p className="text-xs font-mono tabular-nums">{dISO.slice(5)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openCreateModal(dISO)}
                          className="p-1 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                          title="Agendar en este día"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1.5 flex-1">
                        {list.length === 0 ? (
                          <p className={`text-[11px] pt-2 ${mutedText}`}>Libre</p>
                        ) : (
                          list.map((ev) => {
                            const acc = getTypeAccentClasses(ev.type, isDark);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => setSelectedEventId(ev.id)}
                                className={`w-full text-left p-2 rounded-xl border text-[11px] space-y-0.5 cursor-pointer transition-colors ${
                                  acc.chip
                                } ${selectedEvent?.id === ev.id ? 'ring-1 ring-rose-500' : ''}`}
                              >
                                <p className="font-mono font-bold tabular-nums">
                                  {ev.startTime}-{ev.endTime}
                                </p>
                                <p className="font-semibold leading-snug">{ev.title}</p>
                                <p className="opacity-80 truncate">{ev.facility}</p>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 3: AGENDA LIST */}
          {viewMode === 'agenda' && (
            <div className={`overflow-hidden flex-1 flex flex-col ${cardSurface}`}>
              <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between text-xs">
                <span className="font-display font-bold text-sm">
                  Agenda Cronológica ({monthEvents.length} eventos en {CALENDAR_MONTH_NAMES[month - 1]})
                </span>
                <span className={mutedText}>Ordenado por fecha y hora de inicio</span>
              </div>

              {monthEvents.length === 0 ? (
                <div className="p-10 text-center text-xs space-y-3 my-auto">
                  <p className={mutedText}>No hay eventos que coincidan con tus filtros en este mes.</p>
                  <button
                    type="button"
                    onClick={() => openCreateModal()}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                  >
                    Agendar Primer Evento del Mes
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] flex-1">
                  {monthEvents.map((ev) => {
                    const acc = getTypeAccentClasses(ev.type, isDark);
                    const hasConflict = conflictIdsSet.has(ev.id);
                    const isSel = selectedEvent?.id === ev.id;
                    return (
                      <div
                        key={ev.id}
                        onClick={() => setSelectedEventId(ev.id)}
                        className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs cursor-pointer transition-colors ${
                          isSel
                            ? isDark
                              ? 'bg-white/[0.04]'
                              : 'bg-slate-50'
                            : isDark
                            ? 'hover:bg-white/[0.02]'
                            : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold tabular-nums text-rose-500">
                              {ev.dateISO} · {ev.startTime}-{ev.endTime}
                            </span>
                            <span aria-hidden="true" className={mutedText}>·</span>
                            <span className={`font-semibold ${acc.text}`}>{ev.type}</span>
                            <span aria-hidden="true" className={mutedText}>·</span>
                            <span className={mutedText}>{ev.category}</span>
                            {hasConflict && (
                              <>
                                <span aria-hidden="true" className={mutedText}>·</span>
                                <span className="text-rose-500 font-semibold">Conflicto horario</span>
                              </>
                            )}
                          </div>
                          <p className="font-semibold text-sm truncate">{ev.title}</p>
                          <p className={mutedText}>
                            {ev.facility} · Prof. {ev.professor} · Confirmados: {ev.confirmedCount}/{ev.capacityCount}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-medium">{ev.status}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(ev);
                            }}
                            className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                              isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
                            }`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* VIEW 4: FACILITIES MATRIX */}
          {viewMode === 'instalaciones' && (
            <div className={`p-5 space-y-4 flex-1 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
                <div>
                  <h3 className="text-sm font-display font-bold">
                    Ocupación por Instalación — {formatReadableDateES(focusedDateISO)}
                  </h3>
                  <p className={`text-xs ${mutedText}`}>
                    Cambia el día con un clic o reserva un espacio libre directamente en el bloque seleccionado.
                  </p>
                </div>
                <input
                  type="date"
                  value={focusedDateISO}
                  onChange={(e) => setFocusedDateISO(e.target.value)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-mono ${inputSurface}`}
                />
              </div>

              <div className="space-y-3">
                {facilitiesList.map((fac) => {
                  const facEvents = filteredEvents.filter(
                    (ev) => ev.facility === fac && ev.dateISO === focusedDateISO
                  );
                  return (
                    <div
                      key={fac}
                      className={`p-3.5 rounded-2xl border space-y-2.5 text-xs ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-rose-500" />
                          <span>{fac}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`font-mono ${mutedText}`}>{facEvents.length} reserva(s)</span>
                          <button
                            type="button"
                            onClick={() => openCreateModal(focusedDateISO, fac)}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 hover:bg-rose-500/20 font-semibold cursor-pointer transition-colors"
                          >
                            + Reservar
                          </button>
                        </div>
                      </div>

                      {facEvents.length === 0 ? (
                        <p className={mutedText}>Disponible todo el día</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {facEvents.map((ev) => {
                            const acc = getTypeAccentClasses(ev.type, isDark);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => setSelectedEventId(ev.id)}
                                className={`p-2.5 rounded-xl border text-left space-y-0.5 cursor-pointer transition-colors ${acc.chip}`}
                              >
                                <p className="font-mono font-bold tabular-nums">
                                  {ev.startTime} - {ev.endTime} · {ev.category}
                                </p>
                                <p className="font-semibold truncate">{ev.title}</p>
                                <p className="opacity-80">Resp.: {ev.professor}</p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Side Inspector 360° */}
        <div className={`lg:col-span-4 p-5 flex flex-col justify-between gap-5 ${cardSurface}`}>
          {selectedEvent ? (
            <>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 dark:border-white/[0.08] pb-3.5">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-rose-500">
                      {selectedEvent.type} · {selectedEvent.dateISO}
                    </p>
                    <h3 className="text-lg font-display font-bold leading-snug mt-0.5">
                      {selectedEvent.title}
                    </h3>
                    <p className={`text-xs mt-1 ${mutedText}`}>
                      {selectedEvent.startTime}–{selectedEvent.endTime} · {selectedEvent.facility}
                    </p>
                    <MediaAttachmentGallery entityId={selectedEvent.id} />
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedEvent)}
                    title="Editar evento"
                    className={`p-2 rounded-xl border shrink-0 cursor-pointer transition-colors ${
                      isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                {selectedEventConflicts.length > 0 && (
                  <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 space-y-1">
                    <p className="font-semibold flex items-center gap-1.5 text-rose-500">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Conflicto detectado en {selectedEvent.facility}</span>
                    </p>
                    <p>
                      Superposición horaria con: {selectedEventConflicts.map((c) => `${c.title} (${c.startTime}-${c.endTime})`).join(', ')}
                    </p>
                  </div>
                )}

                {/* Event Info Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                    <p className={mutedText}>Categoría</p>
                    <p className="font-semibold mt-0.5 truncate">{selectedEvent.category}</p>
                  </div>
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                    <p className={mutedText}>Responsable</p>
                    <p className="font-semibold mt-0.5 truncate">{selectedEvent.professor}</p>
                  </div>
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                    <p className={mutedText}>Confirmados</p>
                    <p className="font-mono font-bold tabular-nums mt-0.5 text-emerald-500">
                      {selectedEvent.confirmedCount}/{selectedEvent.capacityCount}
                    </p>
                  </div>
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                    <label className={`block ${mutedText}`}>Estado</label>
                    <select
                      value={selectedEvent.status}
                      disabled={selectedEvent.source === 'module_sync'}
                      onChange={(e) =>
                        handleUpdateStatus(selectedEvent.id, e.target.value as CalendarEventStatus)
                      }
                      className="w-full bg-transparent font-semibold mt-0.5 focus:outline-none cursor-pointer"
                    >
                      {EVENT_STATUSES.map((st) => (
                        <option key={st} value={st} className="bg-slate-900 text-white">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedEvent.notes && (
                  <div className={`p-3 rounded-xl border text-xs ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                    <p className={`font-semibold mb-1 ${mutedText}`}>Notas operativas</p>
                    <p className="leading-relaxed">{selectedEvent.notes}</p>
                  </div>
                )}

                {/* Logistics Checklist */}
                <div className="space-y-2 text-xs pt-1 border-t border-slate-200/80 dark:border-white/[0.08]">
                  <p className="font-semibold flex items-center gap-1.5">
                    <ListChecks className="w-3.5 h-3.5 text-rose-500" />
                    <span>Checklist de Preparación</span>
                  </p>
                  <div className="space-y-1.5">
                    {selectedEvent.checklist.map((item) => (
                      <label
                        key={item.id}
                        className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                          isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => handleToggleChecklist(selectedEvent.id, item.id)}
                          className="accent-rose-500"
                        />
                        <span className={item.done ? 'line-through opacity-60' : ''}>{item.label}</span>
                      </label>
                    ))}
                  </div>
                  {selectedEvent.source === 'local' && (
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={newCheckItem}
                        onChange={(e) => setNewCheckItem(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddChecklistItem())}
                        placeholder="Agregar tarea logística..."
                        className={`flex-1 px-2.5 py-1.5 rounded-xl border ${inputSurface}`}
                      />
                      <button
                        type="button"
                        onClick={handleAddChecklistItem}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-500 hover:bg-rose-500/20 font-semibold cursor-pointer transition-colors"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Inspector Footer Actions */}
              <div className="space-y-2 pt-3 border-t border-slate-200/80 dark:border-white/[0.08] text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('asistencia')}
                    className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Ir a Asistencia</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDuplicatePlus7(selectedEvent)}
                    className={`py-2 px-3 rounded-xl border font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar +7d</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      exportCalendarEventsICS(
                        [selectedEvent],
                        activeInstitution.name,
                        `${selectedEvent.title.slice(0, 24).replace(/\s+/g, '_')}.ics`
                      )
                    }
                    className={`py-2 px-3 rounded-xl border font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5 text-sky-500" />
                    <span>Guardar .ICS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      addNotification({
                        title: `Citación: ${selectedEvent.title}`,
                        body: `${selectedEvent.dateISO} (${selectedEvent.startTime}-${selectedEvent.endTime}) en ${selectedEvent.facility} · Categoría ${selectedEvent.category}.`,
                        level: 'info',
                        category: 'Sistema',
                        moduleId: 'calendario',
                        assignee: selectedEvent.professor,
                        source: 'Calendario Institucional',
                      });
                      showToast('Recordatorio enviado al Centro de Alertas y notificaciones.');
                    }}
                    className={`py-2 px-3 rounded-xl border font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5 text-amber-500" />
                    <span>Notificar</span>
                  </button>
                </div>

                {selectedEvent.source === 'local' && (
                  <button
                    type="button"
                    onClick={() => handleDeleteLocalEvent(selectedEvent)}
                    className="w-full py-2 px-3 rounded-xl border border-rose-500/30 text-rose-500 font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar Evento del Calendario</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className={`text-xs text-center my-auto py-10 space-y-3 ${mutedText}`}>
              <CalendarIcon className="w-8 h-8 mx-auto opacity-40" />
              <p>Selecciona un evento en el calendario para ver sus detalles, logística y conflictos.</p>
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
              >
                Agendar Evento
              </button>
            </div>
          )}
        </div>
      </div>

      <Stage20CapabilityWorkbench
        lockedCapabilityCodes={['AX-20-011', 'AX-20-017', 'AX-20-019', 'AX-20-033']}
        showAuditMatrix={false}
        compactMode={true}
        title="Calendario de Colonia, Alternativas por Clima Adverso, Descansos y Horarios de Salida"
        subtitle="Programación de bloques de jornada, Plan B bajo techo, tiempos libres supervisados y ventanas salida/regreso de excursiones."
      />

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-xl rounded-2xl border p-5 space-y-4 shadow-[var(--sp-card-shadow)] ${
              isDark ? 'bg-[#121722] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200/80 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-rose-500" />
                <span>{editingEventId ? 'Editar Evento / Sesión' : 'Programar Nuevo Evento o Sesión'}</span>
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEvent(e)} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Título del evento / entrenamiento</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ej: Bloque Táctico Sub-20 o Fecha Oficial vs Rival"
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-slate-400 mb-1">Tipo</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as CalendarEventType)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Fecha</label>
                  <input
                    type="date"
                    required
                    value={formDateISO}
                    onChange={(e) => setFormDateISO(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${inputSurface}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-slate-400 mb-1">Inicio</label>
                    <input
                      type="time"
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      className={`w-full px-2 py-2 rounded-xl border font-mono ${inputSurface}`}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Fin</label>
                    <input
                      type="time"
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      className={`w-full px-2 py-2 rounded-xl border font-mono ${inputSurface}`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 mb-1">Instalación / Cancha / Sala</label>
                  <input
                    type="text"
                    list="sp-cal-facilities"
                    value={formFacility}
                    onChange={(e) => setFormFacility(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                  <datalist id="sp-cal-facilities">
                    {facilitiesList.map((f) => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Categoría / Plantel</label>
                  <input
                    type="text"
                    list="sp-cal-categories"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                  <datalist id="sp-cal-categories">
                    {categoriesList.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-slate-400 mb-1">Profesor / Responsable</label>
                  <input
                    type="text"
                    value={formProfessor}
                    onChange={(e) => setFormProfessor(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Cupo máximo</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${inputSurface}`}
                  />
                </div>
                {!editingEventId && (
                  <div>
                    <label className="block text-slate-400 mb-1 flex items-center gap-1">
                      <Repeat className="w-3 h-3" />
                      <span>Recurrencia</span>
                    </label>
                    <select
                      value={formRecurrence}
                      onChange={(e) => setFormRecurrence(e.target.value as typeof formRecurrence)}
                      className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                    >
                      <option value="none">Evento único</option>
                      <option value="weekly4">Semanal (4 semanas)</option>
                      <option value="biweekly4">Quincenal (4 veces)</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Observaciones</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Indicaciones de indumentaria, traslado, materiales..."
                  className={`w-full px-3 py-2 rounded-xl border resize-none ${inputSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Adjuntar Foto, Video o GIF al evento"
                attachments={formMedia}
                onChange={setFormMedia}
              />

              {modalPreviewConflicts.length > 0 && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Aviso: La instalación "{formFacility}" ya tiene ocupado ese rango horario por "{modalPreviewConflicts[0].title}" ({modalPreviewConflicts[0].startTime}-{modalPreviewConflicts[0].endTime}). Puedes guardarlo igual si comparten cancha/sala.
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={`px-4 py-2 rounded-xl border font-medium cursor-pointer transition-colors ${
                    isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  {editingEventId ? 'Guardar Cambios' : 'Guardar en Calendario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
