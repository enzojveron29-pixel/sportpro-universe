import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Bus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Edit3,
  MapPin,
  Plane,
  Plus,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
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
import { useSportPro } from '../../context/SportProContext';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { addDaysToISO, toLocalDateISO } from '../../lib/calendarUtils';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';
import {
  CHECKLIST_LABELS,
  GirasStoreState,
  PASSENGER_ROLES,
  PassengerRole,
  SportsTrip,
  TRIP_EXPENSE_CATEGORIES,
  TRIP_STATUSES,
  TRIP_TYPES,
  TripCategoryType,
  TripChecklist,
  TripExpense,
  TripExpenseCategory,
  TripItineraryItem,
  TripPassenger,
  TripStatus,
  buildSeedGirasStore,
  exportTripManifestCSV,
  formatMoneyTrip,
  formatTripWhatsAppBrief,
  getTripChecklistProgress,
  getTripCollectedContributions,
  getTripTotalExpenses,
} from '../../lib/girasUtils';

type GirasTab = 'trips' | 'manifest' | 'fleet' | 'analytics';
type InspectorSubTab = 'overview' | 'passengers' | 'itinerary' | 'expenses';

export const GirasLogisticaModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currency = activeInstitution.currency || 'ARS$';
  const storageKey = `sportpro_giras_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());
  const { disciplines, categories } = useUnifiedCategoryRegistry(activeInstitution.id);

  const hydrateStore = (raw: string | null): GirasStoreState => {
    const seed = buildSeedGirasStore(activeInstitution.id, user?.displayName || 'Coordinación Viajes');
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<GirasStoreState>;
      if (parsed && Array.isArray(parsed.trips)) {
        return { trips: parsed.trips };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<GirasStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedGirasStore(activeInstitution.id, user?.displayName || 'Coordinación Viajes');
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedGirasStore(activeInstitution.id, user?.displayName || 'Coordinación Viajes'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore
    }
  }, [storageKey, store]);

  const [activeTab, setActiveTab] = useState<GirasTab>('trips');
  const [inspectorTab, setInspectorTab] = useState<InspectorSubTab>('overview');
  const [selectedTripId, setSelectedTripId] = useState<string>(() => store.trips[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todas' | TripStatus>('Todas');
  const [manifestFilter, setManifestFilter] = useState<'pendientes' | 'todos'>('pendientes');
  const [toastMsg, setToastMsg] = useState('');
  const [tripMedia, setTripMedia] = useState<MediaAttachment[]>([]);
  const [printTrip, setPrintTrip] = useState<SportsTrip | null>(null);

  // Add passenger inline
  const [paxPickId, setPaxPickId] = useState('');
  const [paxName, setPaxName] = useState('');
  const [paxDni, setPaxDni] = useState('');
  const [paxRole, setPaxRole] = useState<PassengerRole>('Deportista');
  const [paxCategory, setPaxCategory] = useState('Sub-16');
  const [paxRoom, setPaxRoom] = useState('Hab. 201');
  const [paxSeat, setPaxSeat] = useState('');
  const [paxPhone, setPaxPhone] = useState('');

  // Add itinerary inline
  const [itDay, setItDay] = useState(todayISO);
  const [itTime, setItTime] = useState('09:00');
  const [itTitle, setItTitle] = useState('');
  const [itLocation, setItLocation] = useState('');
  const [itResp, setItResp] = useState('Coordinación');

  // Add expense inline
  const [expConcept, setExpConcept] = useState('');
  const [expCategory, setExpCategory] = useState<TripExpenseCategory>('Alimentación & Viandas');
  const [expAmount, setExpAmount] = useState(45000);
  const [expPaid, setExpPaid] = useState(false);

  // Create / Edit Trip modal
  const [showTripModal, setShowTripModal] = useState(false);
  const [tripForm, setTripForm] = useState<{
    editingId: string | null;
    title: string;
    destination: string;
    tripType: TripCategoryType;
    status: TripStatus;
    discipline: string;
    categoriesLabel: string;
    departureDateISO: string;
    returnDateISO: string;
    departurePoint: string;
    departureTime: string;
    transportCompany: string;
    vehicleInfo: string;
    driverName: string;
    hotelName: string;
    hotelAddress: string;
    mealPlan: string;
    coordinator: string;
    budgetCap: number;
    feePerAthlete: number;
    notes: string;
  }>({
    editingId: null,
    title: '',
    destination: '',
    tripType: 'Torneo Nacional / Federal',
    status: 'Planificación',
    discipline: disciplines[0]?.name || 'Fútbol',
    categoriesLabel: categories[0]?.name || 'Sub-16 & Sub-18',
    departureDateISO: addDaysToISO(todayISO, 10),
    returnDateISO: addDaysToISO(todayISO, 12),
    departurePoint: 'Sede Central',
    departureTime: '07:30',
    transportCompany: '',
    vehicleInfo: '',
    driverName: '',
    hotelName: '',
    hotelAddress: '',
    mealPlan: 'Pensión Completa',
    coordinator: user?.displayName || 'Coordinación Viajes',
    budgetCap: 950000,
    feePerAthlete: 45000,
    notes: '',
  });

  const directoryPeople = useMemo(() => {
    return moduleItems.filter(
      (item) =>
        item.institutionId === activeInstitution.id &&
        !item.deleted &&
        (item.moduleId === 'personas' || item.moduleId === 'gimnasio')
    );
  }, [moduleItems, activeInstitution.id]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const selectedTrip = useMemo(() => {
    return store.trips.find((t) => t.id === selectedTripId) || store.trips[0] || null;
  }, [store.trips, selectedTripId]);

  useEffect(() => {
    if (!selectedTrip) {
      setTripMedia([]);
      return;
    }
    setTripMedia(getEntityMedia(selectedTrip.id));
    setItDay(selectedTrip.departureDateISO);
  }, [selectedTrip?.id]);

  useEffect(() => {
    if (!selectedTrip && store.trips.length > 0) {
      setSelectedTripId(store.trips[0].id);
    }
  }, [selectedTrip, store.trips]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.trips.filter((t) => {
      if (statusFilter !== 'Todas' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.categoriesLabel.toLowerCase().includes(q)
      );
    });
  }, [store.trips, searchQuery, statusFilter]);

  const kpis = useMemo(() => {
    const activeTrips = store.trips.filter(
      (t) => t.status !== 'Finalizada' && t.status !== 'Cancelada'
    );
    const totalPax = activeTrips.reduce((acc, t) => acc + t.passengers.length, 0);
    const avgChecklist =
      activeTrips.length > 0
        ? Math.round(
            activeTrips.reduce((acc, t) => acc + getTripChecklistProgress(t.checklist).pct, 0) /
              activeTrips.length
          )
        : 0;
    const totalBudget = store.trips.reduce((acc, t) => acc + (t.budgetCap || 0), 0);
    const totalSpent = store.trips.reduce((acc, t) => acc + getTripTotalExpenses(t), 0);
    return {
      activeCount: activeTrips.length,
      totalCount: store.trips.length,
      totalPax,
      avgChecklist,
      totalBudget,
      totalSpent,
    };
  }, [store.trips]);

  const crossTripManifest = useMemo(() => {
    const rows: Array<{ trip: SportsTrip; pax: TripPassenger; hasPending: boolean }> = [];
    store.trips.forEach((trip) => {
      if (trip.status === 'Cancelada') return;
      trip.passengers.forEach((pax) => {
        const feePending = pax.contributionAmount > 0 && !pax.contributionPaid;
        const hasPending =
          !pax.medicalCleared || !pax.minorAuthSigned || !pax.kitPacked || feePending;
        if (manifestFilter === 'pendientes' && !hasPending) return;
        rows.push({ trip, pax, hasPending });
      });
    });
    return rows;
  }, [store.trips, manifestFilter]);

  const roomGroups = useMemo(() => {
    if (!selectedTrip) return [];
    const map = new Map<string, TripPassenger[]>();
    selectedTrip.passengers.forEach((p) => {
      const rm = p.roomNumber.trim() || 'Sin Asignar';
      const arr = map.get(rm) || [];
      arr.push(p);
      map.set(rm, arr);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [selectedTrip]);

  const budgetChartData = useMemo(() => {
    return store.trips.map((t) => ({
      name: t.code,
      presupuesto: t.budgetCap,
      ejecutado: getTripTotalExpenses(t),
      aportes: getTripCollectedContributions(t),
    }));
  }, [store.trips]);

  const expenseCategoryTotals = useMemo(() => {
    return TRIP_EXPENSE_CATEGORIES.map((cat) => {
      const total = store.trips.reduce(
        (acc, t) =>
          acc +
          t.expenses
            .filter((e) => e.category === cat)
            .reduce((s, e) => s + (e.amount || 0), 0),
        0
      );
      return { name: cat.split('&')[0].trim(), total };
    }).filter((r) => r.total > 0);
  }, [store.trips]);

  const updateTrip = (tripId: string, updater: (t: SportsTrip) => SportsTrip) => {
    setStore((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId ? { ...updater(t), updatedAtISO: todayISO } : t
      ),
    }));
  };

  const openNewTripModal = () => {
    setTripForm({
      editingId: null,
      title: '',
      destination: '',
      tripType: 'Torneo Nacional / Federal',
      status: 'Planificación',
      discipline: disciplines[0]?.name || 'Fútbol',
      categoriesLabel: categories[0]?.name || 'Sub-16 & Sub-18',
      departureDateISO: addDaysToISO(todayISO, 10),
      returnDateISO: addDaysToISO(todayISO, 12),
      departurePoint: 'Sede Central · Portón Principal',
      departureTime: '07:30',
      transportCompany: 'Transporte Oficial Contratado',
      vehicleInfo: 'Micro Semicama 44 pax',
      driverName: 'A designar',
      hotelName: 'Hotel Delegaciones',
      hotelAddress: '',
      mealPlan: 'Pensión Completa',
      coordinator: user?.displayName || 'Coordinación Viajes',
      budgetCap: 950000,
      feePerAthlete: 45000,
      notes: '',
    });
    setShowTripModal(true);
  };

  const openEditTripModal = (t: SportsTrip) => {
    setTripForm({
      editingId: t.id,
      title: t.title,
      destination: t.destination,
      tripType: t.tripType,
      status: t.status,
      discipline: t.discipline,
      categoriesLabel: t.categoriesLabel,
      departureDateISO: t.departureDateISO,
      returnDateISO: t.returnDateISO,
      departurePoint: t.departurePoint,
      departureTime: t.departureTime,
      transportCompany: t.transportCompany,
      vehicleInfo: t.vehicleInfo,
      driverName: t.driverName,
      hotelName: t.hotelName,
      hotelAddress: t.hotelAddress,
      mealPlan: t.mealPlan,
      coordinator: t.coordinator,
      budgetCap: t.budgetCap,
      feePerAthlete: t.feePerAthlete,
      notes: t.notes,
    });
    setShowTripModal(true);
  };

  const handleSaveTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripForm.title.trim() || !tripForm.destination.trim()) return;

    if (tripForm.editingId) {
      updateTrip(tripForm.editingId, (t) => ({
        ...t,
        title: tripForm.title.trim(),
        destination: tripForm.destination.trim(),
        tripType: tripForm.tripType,
        status: tripForm.status,
        discipline: tripForm.discipline,
        categoriesLabel: tripForm.categoriesLabel,
        departureDateISO: tripForm.departureDateISO,
        returnDateISO: tripForm.returnDateISO,
        departurePoint: tripForm.departurePoint,
        departureTime: tripForm.departureTime,
        transportCompany: tripForm.transportCompany,
        vehicleInfo: tripForm.vehicleInfo,
        driverName: tripForm.driverName,
        hotelName: tripForm.hotelName,
        hotelAddress: tripForm.hotelAddress,
        mealPlan: tripForm.mealPlan,
        coordinator: tripForm.coordinator,
        budgetCap: Math.max(0, tripForm.budgetCap),
        feePerAthlete: Math.max(0, tripForm.feePerAthlete),
        notes: tripForm.notes,
      }));
      void logAudit('Actualización Gira', tripForm.title.trim(), 'info');
      showToast('Gira actualizada.');
    } else {
      const code = `GIR-${todayISO.slice(0, 4)}-${String(store.trips.length + 1).padStart(2, '0')}`;
      const newTrip: SportsTrip = {
        id: `trip_${Date.now()}`,
        code,
        title: tripForm.title.trim(),
        destination: tripForm.destination.trim(),
        tripType: tripForm.tripType,
        status: tripForm.status,
        discipline: tripForm.discipline,
        categoriesLabel: tripForm.categoriesLabel,
        departureDateISO: tripForm.departureDateISO,
        returnDateISO: tripForm.returnDateISO,
        departurePoint: tripForm.departurePoint,
        departureTime: tripForm.departureTime,
        transportCompany: tripForm.transportCompany,
        vehicleInfo: tripForm.vehicleInfo,
        driverName: tripForm.driverName,
        hotelName: tripForm.hotelName,
        hotelAddress: tripForm.hotelAddress,
        mealPlan: tripForm.mealPlan,
        coordinator: tripForm.coordinator,
        budgetCap: Math.max(0, tripForm.budgetCap),
        feePerAthlete: Math.max(0, tripForm.feePerAthlete),
        checklist: {
          autorizaciones: false,
          seguros: false,
          aptosMedicos: false,
          botiquin: false,
          indumentaria: false,
          vouchers: false,
          listaBuenaFe: false,
          viaticos: false,
        },
        passengers: [],
        itinerary: [
          {
            id: `it_${Date.now()}`,
            dayISO: tripForm.departureDateISO,
            timeStr: tripForm.departureTime || '07:30',
            title: `Salida delegación hacia ${tripForm.destination.trim()}`,
            location: tripForm.departurePoint || 'Sede Central',
            responsible: tripForm.coordinator || 'Coordinación',
            done: false,
          },
        ],
        expenses: [],
        notes: tripForm.notes,
        updatedAtISO: todayISO,
      };
      setStore((prev) => ({ ...prev, trips: [newTrip, ...prev.trips] }));
      setSelectedTripId(newTrip.id);
      void createModuleItem({
        moduleId: 'giras_logistica',
        areaId: 'area_competicion',
        title: `${newTrip.code} · ${newTrip.title}`,
        subtitle: `${newTrip.destination} · ${newTrip.departureDateISO}`,
        category: newTrip.categoriesLabel,
        status: newTrip.status,
        metricValue: `${newTrip.passengers.length} pax`,
      });
      void logAudit('Nueva Gira Planificada', `${newTrip.code} — ${newTrip.title}`, 'info');
      addNotification({
        title: `Gira Programada: ${newTrip.code}`,
        body: `${newTrip.title} hacia ${newTrip.destination} (${newTrip.departureDateISO}).`,
        level: 'info',
        moduleId: 'giras_logistica',
      });
      showToast(`Gira ${newTrip.code} creada.`);
    }
    setShowTripModal(false);
  };

  const handleToggleChecklist = (trip: SportsTrip, key: keyof TripChecklist) => {
    updateTrip(trip.id, (t) => {
      const nextChk = { ...t.checklist, [key]: !t.checklist[key] };
      const prog = getTripChecklistProgress(nextChk);
      const nextStatus: TripStatus =
        t.status === 'En Tránsito / En Gira' ||
        t.status === 'Finalizada' ||
        t.status === 'Cancelada'
          ? t.status
          : prog.pct === 100
          ? 'Lista para Partir'
          : 'Documentación Pendiente';
      return { ...t, checklist: nextChk, status: nextStatus };
    });
  };

  const handleAddPassenger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !paxName.trim()) return;
    const newPax: TripPassenger = {
      id: `pax_${Date.now()}`,
      fullName: paxName.trim(),
      dni: paxDni.trim() || 'S/D',
      role: paxRole,
      category: paxCategory.trim() || selectedTrip.categoriesLabel,
      roomNumber: paxRoom.trim() || 'Sin Asignar',
      seatNumber: paxSeat.trim() || String(selectedTrip.passengers.length + 1).padStart(2, '0'),
      emergencyPhone: paxPhone.trim() || 'Sin contacto',
      medicalCleared: paxRole !== 'Deportista',
      minorAuthSigned: paxRole !== 'Deportista',
      kitPacked: false,
      contributionAmount: paxRole === 'Deportista' ? selectedTrip.feePerAthlete : 0,
      contributionPaid: paxRole !== 'Deportista' || selectedTrip.feePerAthlete === 0,
    };
    updateTrip(selectedTrip.id, (t) => ({
      ...t,
      passengers: [...t.passengers, newPax],
    }));
    setPaxPickId('');
    setPaxName('');
    setPaxDni('');
    setPaxSeat('');
    setPaxPhone('');
    showToast(`${newPax.fullName} agregado a la delegación.`);
  };

  const handleTogglePaxFlag = (
    tripId: string,
    paxId: string,
    field: 'medicalCleared' | 'minorAuthSigned' | 'kitPacked' | 'contributionPaid'
  ) => {
    updateTrip(tripId, (t) => ({
      ...t,
      passengers: t.passengers.map((p) =>
        p.id === paxId ? { ...p, [field]: !p[field] } : p
      ),
    }));
  };

  const handleAddItineraryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !itTitle.trim()) return;
    const item: TripItineraryItem = {
      id: `it_${Date.now()}`,
      dayISO: itDay,
      timeStr: itTime,
      title: itTitle.trim(),
      location: itLocation.trim() || selectedTrip.destination,
      responsible: itResp.trim() || 'Coordinación',
      done: false,
    };
    updateTrip(selectedTrip.id, (t) => ({
      ...t,
      itinerary: [...t.itinerary, item].sort((a, b) =>
        `${a.dayISO} ${a.timeStr}`.localeCompare(`${b.dayISO} ${b.timeStr}`)
      ),
    }));
    setItTitle('');
    setItLocation('');
    showToast('Hito añadido al itinerario.');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !expConcept.trim()) return;
    const item: TripExpense = {
      id: `texp_${Date.now()}`,
      concept: expConcept.trim(),
      category: expCategory,
      amount: Math.max(0, expAmount),
      paid: expPaid,
      dateISO: todayISO,
    };
    updateTrip(selectedTrip.id, (t) => ({
      ...t,
      expenses: [item, ...t.expenses],
    }));
    setExpConcept('');
    showToast('Gasto logístico registrado.');
  };

  const handleDeleteTrip = (trip: SportsTrip) => {
    requestDoubleConfirm({
      title: 'Eliminar Gira & Logística',
      description: `Se eliminará la gira ${trip.code} (${trip.title}) junto con su manifiesto, rooming y gastos.`,
      confirmLabel: 'Eliminar Gira',
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          trips: prev.trips.filter((t) => t.id !== trip.id),
        }));
        void logAudit('Eliminación Gira', `${trip.code} · ${trip.title}`, 'critical');
        showToast(`Gira ${trip.code} eliminada.`);
      },
    });
  };

  const handleCopyWhatsApp = async (trip: SportsTrip) => {
    const text = formatTripWhatsAppBrief(trip, currency);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Parte operativo copiado para WhatsApp.');
    } catch {
      showToast('Parte generado (permite acceso al portapapeles para copiar).');
    }
  };

  const cardSurface = 'sp-neon-card';
  const inputClass = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none transition-colors'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none transition-colors';

  const statusBadge = (st: TripStatus) => {
    switch (st) {
      case 'Lista para Partir':
      case 'Finalizada':
        return 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30';
      case 'En Tránsito / En Gira':
        return 'bg-sky-500/15 text-sky-500 border-sky-500/30';
      case 'Documentación Pendiente':
        return 'bg-amber-500/15 text-amber-500 border-amber-500/30';
      case 'Cancelada':
        return 'bg-rose-500/15 text-rose-500 border-rose-500/30';
      default:
        return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <CrimsonSectionBanner
        title="Giras, Viajes & Logística de Delegaciones"
        subtitle="Manifiestos de pasajeros, rooming hotelero, flota y micros, checklist sanitario/legal, itinerarios y caja chica."
        icon={<Plane className="w-5 h-5" />}
        helpId="giras_logistica"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {selectedTrip && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => exportTripManifestCSV(selectedTrip, currency)}
                  className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Manifiesto CSV</span>
                </button>
                <HelpInfoButton helpId="giras_logistica.btn_csv" size="xs" />
              </div>
            )}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openNewTripModal}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 transition-colors text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nueva Gira</span>
              </button>
              <HelpInfoButton helpId="giras_logistica.btn_nueva" size="xs" />
            </div>
          </div>
        }
      />

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-medium flex items-center justify-between">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Giras Programadas"
          value={kpis.activeCount}
          subtitle={`De ${kpis.totalCount} giras en calendario institucional`}
          accentColor="#C83246"
          visualKey="gira viaje"
          indexSeed={0}
          helpId="giras_logistica.kpi_giras"
          icon={<Plane className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Delegación Movilizada"
          value={kpis.totalPax}
          subtitle="Deportistas, CT y sanidad en viajes activos"
          accentColor="#3B7DDD"
          visualKey="delegacion"
          indexSeed={1}
          helpId="giras_logistica.kpi_delegacion"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Checklist Pre-Viaje"
          value={`${kpis.avgChecklist}%`}
          subtitle="Promedio de alistamiento legal y sanitario"
          accentColor="#2E8B6D"
          visualKey="checklist habilitado"
          indexSeed={2}
          helpId="giras_logistica.kpi_checklist"
          icon={<ClipboardCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Presupuesto vs Ejecutado"
          value={formatMoneyTrip(kpis.totalSpent, currency)}
          subtitle={`Tope asignado: ${formatMoneyTrip(kpis.totalBudget, currency)}`}
          subtitleAccent
          accentColor="#C68A32"
          visualKey="presupuesto caja"
          indexSeed={3}
          helpId="giras_logistica.kpi_presupuesto"
          icon={<Wallet className="w-4 h-4" />}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-2">
        {[
          { id: 'trips' as const, label: 'Planificador de Giras', icon: Plane, count: store.trips.length },
          { id: 'manifest' as const, label: 'Manifiesto & Documentación', icon: ShieldCheck },
          { id: 'fleet' as const, label: 'Transporte & Hotelería', icon: Bus },
          { id: 'analytics' as const, label: 'Costos & Analítica', icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <div key={t.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {typeof t.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-white/10'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
              <HelpInfoButton helpId={`giras_logistica.tab_${t.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: PLANNER + INSPECTOR 360 */}
      {activeTab === 'trips' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Trip List */}
          <div className={`lg:col-span-4 p-4 rounded-2xl border ${cardSurface} space-y-3`}>
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar destino, código o categoría..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputClass}`}
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Todas' | TripStatus)}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputClass}`}
              >
                <option value="Todas">Todos los estados</option>
                {TRIP_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 max-h-[660px] overflow-y-auto pr-1">
              {filteredTrips.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-white/10 rounded-xl">
                  Sin giras registradas con este filtro.
                </div>
              )}

              {filteredTrips.map((trip) => {
                const isSelected = selectedTrip?.id === trip.id;
                const chk = getTripChecklistProgress(trip.checklist);
                return (
                  <button
                    key={trip.id}
                    type="button"
                    onClick={() => setSelectedTripId(trip.id)}
                    style={{ '--neon-accent': isSelected ? '#C83246' : chk.pct === 100 ? '#2E8B6D' : '#3B7DDD' } as React.CSSProperties}
                    className={`w-full text-left p-3.5 sp-neon-card transition cursor-pointer ${
                      isSelected ? 'ring-2 ring-rose-500/70' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-rose-500">
                          {trip.code}
                        </span>
                        <p className="text-sm font-bold mt-0.5 leading-snug">{trip.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span>
                            {trip.destination} · {trip.departureDateISO}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${statusBadge(
                          trip.status
                        )}`}
                      >
                        {trip.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span>{trip.passengers.length} pasajeros</span>
                      <span className={chk.pct === 100 ? 'text-emerald-500 font-semibold' : 'text-amber-500'}>
                        Checklist {chk.done}/{chk.total} ({chk.pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          chk.pct === 100 ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${chk.pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Inspector */}
          <div className={`lg:col-span-8 p-5 rounded-2xl border ${cardSurface}`}>
            {!selectedTrip ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-xs">
                <Plane className="w-8 h-8 mb-2 opacity-40" />
                <span>Selecciona o crea una gira para gestionar su logística completa.</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Inspector Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 font-mono text-xs font-bold">
                        {selectedTrip.code}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        {selectedTrip.departureDateISO} → {selectedTrip.returnDateISO}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-[11px]">
                        {selectedTrip.categoriesLabel}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold mt-1">{selectedTrip.title}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedTrip.destination} · Salida {selectedTrip.departureTime} hs ({selectedTrip.departurePoint}) · Coord: {selectedTrip.coordinator}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyWhatsApp(selectedTrip)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintTrip(selectedTrip)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Hoja de Ruta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: selectedTrip.code,
                          type: 'machine',
                          institutionId: activeInstitution.id,
                          targetId: selectedTrip.id,
                          title: `${selectedTrip.code} · ${selectedTrip.title}`,
                          subtitle: `${selectedTrip.destination} · ${selectedTrip.passengers.length} pax`,
                          metadata: {
                            Salida: `${selectedTrip.departureDateISO} ${selectedTrip.departureTime}`,
                            Transporte: selectedTrip.transportCompany,
                            Hotel: selectedTrip.hotelName,
                            Estado: selectedTrip.status,
                          },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditTripModal(selectedTrip)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTrip(selectedTrip)}
                      className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Eliminar gira"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Sub-tabs */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'overview' as const, label: 'Resumen & Checklist (8)' },
                    {
                      id: 'passengers' as const,
                      label: `Delegación & Habitaciones (${selectedTrip.passengers.length})`,
                    },
                    {
                      id: 'itinerary' as const,
                      label: `Itinerario (${selectedTrip.itinerary.length})`,
                    },
                    {
                      id: 'expenses' as const,
                      label: `Gastos & Caja (${selectedTrip.expenses.length})`,
                    },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setInspectorTab(st.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        inspectorTab === st.id
                          ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                          : 'border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {/* SUB-TAB 1: OVERVIEW & CHECKLIST */}
                {inspectorTab === 'overview' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                        <label className="text-[11px] font-semibold text-slate-500 uppercase">
                          Estado de Gira
                        </label>
                        <select
                          value={selectedTrip.status}
                          onChange={(e) =>
                            updateTrip(selectedTrip.id, (t) => ({
                              ...t,
                              status: e.target.value as TripStatus,
                            }))
                          }
                          className={`w-full px-2.5 py-1.5 rounded-lg border font-semibold ${inputClass}`}
                        >
                          {TRIP_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                          Transporte Asignado
                        </span>
                        <p className="font-semibold">{selectedTrip.transportCompany}</p>
                        <p className="text-[11px] text-slate-500">{selectedTrip.vehicleInfo}</p>
                      </div>

                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1">
                        <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                          Hotelería & Régimen
                        </span>
                        <p className="font-semibold">{selectedTrip.hotelName}</p>
                        <p className="text-[11px] text-slate-500">{selectedTrip.mealPlan}</p>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold">Checklist Obligatorio Pre-Viaje</span>
                        <span className="font-mono font-semibold text-rose-500">
                          {getTripChecklistProgress(selectedTrip.checklist).done}/
                          {getTripChecklistProgress(selectedTrip.checklist).total} completados
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                        {CHECKLIST_LABELS.map((item) => {
                          const checked = selectedTrip.checklist[item.key];
                          return (
                            <label
                              key={item.key}
                              className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                                checked
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                  : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleChecklist(selectedTrip, item.key)}
                                className="accent-emerald-500"
                              />
                              <span className="font-medium">{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5 text-xs">
                      <label className="text-[11px] font-semibold text-slate-500 uppercase">
                        Observaciones Operativas & Logísticas
                      </label>
                      <textarea
                        rows={2}
                        value={selectedTrip.notes}
                        onChange={(e) =>
                          updateTrip(selectedTrip.id, (t) => ({ ...t, notes: e.target.value }))
                        }
                        className={`w-full p-2.5 rounded-lg border ${inputClass}`}
                      />
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">
                          Pólizas, Vouchers, Listas de Buena Fe & Adjuntos
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {tripMedia.length} archivos
                        </span>
                      </div>
                      <MediaAttachmentUploader
                        attachments={tripMedia}
                        isDark={isDark}
                        onChange={(list) => {
                          saveEntityMedia(selectedTrip.id, list);
                          setTripMedia(list);
                        }}
                      />
                      <MediaAttachmentGallery attachments={tripMedia} entityId={selectedTrip.id} />
                    </div>

                    <Stage6CapabilityWorkbench
                      lockedCapabilityCodes={[
                        'AX-06-035',
                        'AX-06-036',
                        'AX-06-037',
                        'AX-06-038',
                        'AX-06-039',
                        'AX-06-040',
                        'AX-06-069',
                        'AX-06-089',
                      ]}
                      showAuditMatrix={false}
                      compactMode={true}
                      title="Logística Alimentaria, Viandas, Cadena de Frío y Alergias de Delegación"
                      subtitle="Menús de hotel/concentración, control de cadena de frío y alertas operativas de alergias sin acceso a historia clínica privada."
                    />

                    <Stage7CapabilityWorkbench
                      defaultCategoryIds={['7.8']}
                      showAuditMatrix={false}
                      compactMode={true}
                      title="Preparación Alimentaria para Viajes, Viandas por Tramo, Conservadoras y Dossier"
                      subtitle="Listados por duración, kits de colaciones, compras en ruta, coordinación de hoteles, control de conservadoras y plan ante demoras."
                    />

                    <Stage20CapabilityWorkbench
                      defaultCategoryIds={['20.4', '20.7']}
                      lockedCapabilityCodes={[
                        'AX-20-031', 'AX-20-032', 'AX-20-033', 'AX-20-034', 'AX-20-035',
                        'AX-20-036', 'AX-20-037', 'AX-20-038', 'AX-20-039', 'AX-20-040',
                        'AX-20-061', 'AX-20-066',
                      ]}
                      showAuditMatrix={false}
                      compactMode={true}
                      title="Rutas, Puntos de Control, Permisos Externos, Croquis, Carpas y Comedor"
                      subtitle="Fichas técnicas de sendero, guía titular/respaldo, desvíos, check-points, distribución de carpas/cabañas y menú de comedor."
                    />
                  </div>
                )}

                {/* SUB-TAB 2: PASSENGERS */}
                {inspectorTab === 'passengers' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={handleAddPassenger}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs"
                    >
                      <select
                        value={paxPickId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setPaxPickId(id);
                          const found = directoryPeople.find((p) => p.id === id);
                          if (found) {
                            setPaxName(found.title);
                            if (found.category) setPaxCategory(found.category);
                          }
                        }}
                        className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputClass}`}
                      >
                        <option value="">Elegir de Personas (opcional)...</option>
                        {directoryPeople.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title} {p.category ? `(${p.category})` : ''}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={paxName}
                        onChange={(e) => setPaxName(e.target.value)}
                        placeholder="Nombre pasajero *"
                        className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputClass}`}
                      />
                      <input
                        type="text"
                        value={paxDni}
                        onChange={(e) => setPaxDni(e.target.value)}
                        placeholder="DNI"
                        className={`px-2.5 py-2 rounded-lg border font-mono ${inputClass}`}
                      />
                      <select
                        value={paxRole}
                        onChange={(e) => setPaxRole(e.target.value as PassengerRole)}
                        className={`px-2.5 py-2 rounded-lg border ${inputClass}`}
                      >
                        {PASSENGER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={paxCategory}
                        onChange={(e) => setPaxCategory(e.target.value)}
                        placeholder="Categoría"
                        className={`px-2.5 py-2 rounded-lg border ${inputClass}`}
                      />
                      <input
                        type="text"
                        value={paxRoom}
                        onChange={(e) => setPaxRoom(e.target.value)}
                        placeholder="Habitación (ej. Hab. 201)"
                        className={`px-2.5 py-2 rounded-lg border ${inputClass}`}
                      />
                      <input
                        type="text"
                        value={paxSeat}
                        onChange={(e) => setPaxSeat(e.target.value)}
                        placeholder="Butaca"
                        className={`px-2.5 py-2 rounded-lg border font-mono ${inputClass}`}
                      />
                      <input
                        type="text"
                        value={paxPhone}
                        onChange={(e) => setPaxPhone(e.target.value)}
                        placeholder="Tel. emergencia"
                        className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputClass}`}
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Sumar</span>
                      </button>
                    </form>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase text-slate-500">
                            <th className="py-2 px-2.5">Pasajero / Rol</th>
                            <th className="py-2 px-2.5">Hab / Butaca</th>
                            <th className="py-2 px-2.5 text-center">Apto</th>
                            <th className="py-2 px-2.5 text-center">Autoriz.</th>
                            <th className="py-2 px-2.5 text-center">Kit</th>
                            <th className="py-2 px-2.5 text-center">Aporte</th>
                            <th className="py-2 px-2.5 text-right">Quitar</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                          {selectedTrip.passengers.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                              <td className="py-2.5 px-2.5">
                                <p className="font-semibold">{p.fullName}</p>
                                <p className="text-[11px] text-slate-500 font-mono">
                                  DNI {p.dni} · {p.role} ({p.category})
                                </p>
                              </td>
                              <td className="py-2.5 px-2.5 font-mono text-[11px]">
                                {p.roomNumber} · #{p.seatNumber}
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={p.medicalCleared}
                                  onChange={() =>
                                    handleTogglePaxFlag(selectedTrip.id, p.id, 'medicalCleared')
                                  }
                                  className="accent-emerald-500 cursor-pointer"
                                />
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={p.minorAuthSigned}
                                  onChange={() =>
                                    handleTogglePaxFlag(selectedTrip.id, p.id, 'minorAuthSigned')
                                  }
                                  className="accent-emerald-500 cursor-pointer"
                                />
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={p.kitPacked}
                                  onChange={() =>
                                    handleTogglePaxFlag(selectedTrip.id, p.id, 'kitPacked')
                                  }
                                  className="accent-emerald-500 cursor-pointer"
                                />
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleTogglePaxFlag(selectedTrip.id, p.id, 'contributionPaid')
                                  }
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold cursor-pointer ${
                                    p.contributionPaid
                                      ? 'bg-emerald-500/15 text-emerald-500'
                                      : 'bg-amber-500/15 text-amber-500'
                                  }`}
                                >
                                  {p.contributionAmount === 0
                                    ? 'Exento'
                                    : p.contributionPaid
                                    ? 'Pagado'
                                    : formatMoneyTrip(p.contributionAmount, currency)}
                                </button>
                              </td>
                              <td className="py-2.5 px-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateTrip(selectedTrip.id, (t) => ({
                                      ...t,
                                      passengers: t.passengers.filter((x) => x.id !== p.id),
                                    }))
                                  }
                                  className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 3: ITINERARY */}
                {inspectorTab === 'itinerary' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={handleAddItineraryItem}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs"
                    >
                      <input
                        type="date"
                        value={itDay}
                        onChange={(e) => setItDay(e.target.value)}
                        className={`px-2.5 py-2 rounded-lg border font-mono ${inputClass}`}
                      />
                      <input
                        type="time"
                        value={itTime}
                        onChange={(e) => setItTime(e.target.value)}
                        className={`px-2.5 py-2 rounded-lg border font-mono ${inputClass}`}
                      />
                      <input
                        type="text"
                        required
                        value={itTitle}
                        onChange={(e) => setItTitle(e.target.value)}
                        placeholder="Actividad / Partido / Traslado *"
                        className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputClass}`}
                      />
                      <input
                        type="text"
                        value={itLocation}
                        onChange={(e) => setItLocation(e.target.value)}
                        placeholder="Lugar"
                        className={`px-2.5 py-2 rounded-lg border ${inputClass}`}
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                      >
                        Agregar Hito
                      </button>
                    </form>

                    <div className="space-y-2">
                      {selectedTrip.itinerary.map((it) => (
                        <div
                          key={it.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 text-xs"
                        >
                          <label className="flex items-start gap-3 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={it.done}
                              onChange={() =>
                                updateTrip(selectedTrip.id, (t) => ({
                                  ...t,
                                  itinerary: t.itinerary.map((x) =>
                                    x.id === it.id ? { ...x, done: !x.done } : x
                                  ),
                                }))
                              }
                              className="mt-0.5 accent-emerald-500"
                            />
                            <div>
                              <div className="flex items-center gap-2 font-mono text-[11px] text-rose-500">
                                <Clock className="w-3 h-3" />
                                <span>
                                  {it.dayISO} · {it.timeStr} hs
                                </span>
                                <span className="text-slate-400">({it.responsible})</span>
                              </div>
                              <p className={`font-semibold mt-0.5 ${it.done ? 'line-through opacity-60' : ''}`}>
                                {it.title}
                              </p>
                              <p className="text-[11px] text-slate-500">{it.location}</p>
                            </div>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateTrip(selectedTrip.id, (t) => ({
                                ...t,
                                itinerary: t.itinerary.filter((x) => x.id !== it.id),
                              }))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SUB-TAB 4: EXPENSES */}
                {inspectorTab === 'expenses' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10">
                        <span className="text-[11px] text-slate-500 block">Presupuesto Tope</span>
                        <strong className="text-sm font-mono tabular-nums">
                          {formatMoneyTrip(selectedTrip.budgetCap, currency)}
                        </strong>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10">
                        <span className="text-[11px] text-slate-500 block">Gastos Cargados</span>
                        <strong className="text-sm font-mono tabular-nums text-rose-500">
                          {formatMoneyTrip(getTripTotalExpenses(selectedTrip), currency)}
                        </strong>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10">
                        <span className="text-[11px] text-slate-500 block">Aportes Cobrados</span>
                        <strong className="text-sm font-mono tabular-nums text-emerald-500">
                          {formatMoneyTrip(getTripCollectedContributions(selectedTrip), currency)}
                        </strong>
                      </div>
                    </div>

                    <form
                      onSubmit={handleAddExpense}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs"
                    >
                      <input
                        type="text"
                        required
                        value={expConcept}
                        onChange={(e) => setExpConcept(e.target.value)}
                        placeholder="Concepto del gasto *"
                        className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputClass}`}
                      />
                      <select
                        value={expCategory}
                        onChange={(e) => setExpCategory(e.target.value as TripExpenseCategory)}
                        className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputClass}`}
                      >
                        {TRIP_EXPENSE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={expAmount}
                        onChange={(e) => setExpAmount(Number(e.target.value))}
                        className={`px-2.5 py-2 rounded-lg border font-mono ${inputClass}`}
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                      >
                        Registrar
                      </button>
                    </form>

                    <div className="space-y-2">
                      {selectedTrip.expenses.map((exp) => (
                        <div
                          key={exp.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold">{exp.concept}</p>
                            <p className="text-[11px] text-slate-500 font-mono">
                              {exp.category} · {exp.dateISO}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold tabular-nums">
                              {formatMoneyTrip(exp.amount, currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateTrip(selectedTrip.id, (t) => ({
                                  ...t,
                                  expenses: t.expenses.map((x) =>
                                    x.id === exp.id ? { ...x, paid: !x.paid } : x
                                  ),
                                }))
                              }
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                exp.paid
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : 'bg-amber-500/15 text-amber-500'
                              }`}
                            >
                              {exp.paid ? 'Pagado' : 'Pendiente'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateTrip(selectedTrip.id, (t) => ({
                                  ...t,
                                  expenses: t.expenses.filter((x) => x.id !== exp.id),
                                }))
                              }
                              className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CROSS-TRIP COMPLIANCE MANIFEST */}
      {activeTab === 'manifest' && (
        <div className={`p-5 rounded-2xl border ${cardSurface} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">
                Control Transversal de Documentación, Aptos & Autorizaciones
              </h3>
              <p className="text-xs text-slate-500">
                Audita qué integrantes de cada delegación tienen pendientes médicos, autorizaciones de menores o equipaje.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setManifestFilter('pendientes')}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  manifestFilter === 'pendientes'
                    ? 'bg-rose-600 text-white'
                    : 'border border-slate-200 dark:border-white/10'
                }`}
              >
                Solo Pendientes
              </button>
              <button
                type="button"
                onClick={() => setManifestFilter('todos')}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  manifestFilter === 'todos'
                    ? 'bg-rose-600 text-white'
                    : 'border border-slate-200 dark:border-white/10'
                }`}
              >
                Todos los Pasajeros
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase text-slate-500">
                  <th className="py-2.5 px-3">Gira / Destino</th>
                  <th className="py-2.5 px-3">Integrante</th>
                  <th className="py-2.5 px-3">Tel. Emergencia</th>
                  <th className="py-2.5 px-3 text-center">Apto Médico</th>
                  <th className="py-2.5 px-3 text-center">Autoriz. Menor</th>
                  <th className="py-2.5 px-3 text-center">Bolso / Kit</th>
                  <th className="py-2.5 px-3 text-center">Aporte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {crossTripManifest.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
                      Toda la delegación cumple con los requisitos documentales.
                    </td>
                  </tr>
                )}
                {crossTripManifest.map(({ trip, pax }) => (
                  <tr key={`${trip.id}_${pax.id}`} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3">
                      <span className="font-mono text-[11px] text-rose-500 font-bold">
                        {trip.code}
                      </span>
                      <p className="text-[11px] text-slate-500">{trip.destination}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold">{pax.fullName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        DNI {pax.dni} · {pax.category}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">{pax.emergencyPhone}</td>
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={pax.medicalCleared}
                        onChange={() =>
                          handleTogglePaxFlag(trip.id, pax.id, 'medicalCleared')
                        }
                        className="accent-emerald-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={pax.minorAuthSigned}
                        onChange={() =>
                          handleTogglePaxFlag(trip.id, pax.id, 'minorAuthSigned')
                        }
                        className="accent-emerald-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={pax.kitPacked}
                        onChange={() => handleTogglePaxFlag(trip.id, pax.id, 'kitPacked')}
                        className="accent-emerald-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={pax.contributionPaid}
                        onChange={() =>
                          handleTogglePaxFlag(trip.id, pax.id, 'contributionPaid')
                        }
                        className="accent-emerald-500 cursor-pointer"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: FLEET & ROOMING LIST */}
      {activeTab === 'fleet' && (
        <div className="space-y-4">
          {!selectedTrip ? (
            <div className={`p-6 rounded-2xl border ${cardSurface} text-xs text-slate-500`}>
              Selecciona una gira para ver su logística de transporte y habitaciones.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-5 rounded-2xl border ${cardSurface} space-y-2 text-xs`}>
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Bus className="w-4 h-4 text-rose-500" />
                    <span>Transporte & Despacho ({selectedTrip.code})</span>
                  </div>
                  <p>
                    <strong>Empresa:</strong> {selectedTrip.transportCompany}
                  </p>
                  <p>
                    <strong>Unidad:</strong> {selectedTrip.vehicleInfo}
                  </p>
                  <p>
                    <strong>Chofer(es):</strong> {selectedTrip.driverName}
                  </p>
                  <p>
                    <strong>Salida:</strong> {selectedTrip.departureDateISO} {selectedTrip.departureTime} hs desde {selectedTrip.departurePoint}
                  </p>
                </div>

                <div className={`p-5 rounded-2xl border ${cardSurface} space-y-2 text-xs`}>
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <BedDouble className="w-4 h-4 text-sky-500" />
                    <span>Alojamiento & Gastronomía</span>
                  </div>
                  <p>
                    <strong>Hotel:</strong> {selectedTrip.hotelName}
                  </p>
                  <p>
                    <strong>Dirección:</strong> {selectedTrip.hotelAddress || 'A confirmar'}
                  </p>
                  <p>
                    <strong>Régimen:</strong> {selectedTrip.mealPlan}
                  </p>
                  <p>
                    <strong>Habitaciones asignadas:</strong> {roomGroups.length} habitaciones ·{' '}
                    {selectedTrip.passengers.length} plazas
                  </p>
                </div>
              </div>

              <div className={`p-5 rounded-2xl border ${cardSurface} space-y-3`}>
                <h3 className="text-sm font-bold">Distribución de Habitaciones (Rooming List)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {roomGroups.map(([room, occupants]) => (
                    <div
                      key={room}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-1.5">
                        <span className="font-mono font-bold text-rose-500">{room}</span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {occupants.length} pax
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {occupants.map((o) => (
                          <div key={o.id} className="flex items-center justify-between">
                            <div>
                              <p className="font-semibold">{o.fullName}</p>
                              <p className="text-[10px] text-slate-500">
                                {o.role} · Butaca #{o.seatNumber}
                              </p>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400">
                              {o.dni}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: COSTS & ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`p-5 rounded-2xl border ${cardSurface}`}>
            <h3 className="text-sm font-bold mb-3">
              Presupuesto vs Gastos Ejecutados vs Aportes ({currency})
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="presupuesto" name="Presupuesto" fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ejecutado" name="Gastos" fill="#C83246" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="aportes" name="Aportes" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border ${cardSurface}`}>
            <h3 className="text-sm font-bold mb-3">Gastos Acumulados por Rubro Logístico</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseCategoryTotals}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" name={`Total (${currency})`} fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT TRIP MODAL */}
      {showTripModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTrip}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-2xl border ${cardSurface} space-y-4 text-xs`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-base font-bold">
                {tripForm.editingId ? 'Editar Gira & Logística' : 'Planificar Nueva Gira'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTripModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Nombre de la Gira / Torneo *
                </label>
                <input
                  type="text"
                  required
                  value={tripForm.title}
                  onChange={(e) => setTripForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ej. Copa Nacional Juvenil Córdoba"
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Destino *
                </label>
                <input
                  type="text"
                  required
                  value={tripForm.destination}
                  onChange={(e) => setTripForm((p) => ({ ...p, destination: e.target.value }))}
                  placeholder="Ej. Córdoba Capital"
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tipo</label>
                <select
                  value={tripForm.tripType}
                  onChange={(e) =>
                    setTripForm((p) => ({ ...p, tripType: e.target.value as TripCategoryType }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                >
                  {TRIP_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Disciplina
                </label>
                <input
                  type="text"
                  value={tripForm.discipline}
                  onChange={(e) => setTripForm((p) => ({ ...p, discipline: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Categorías
                </label>
                <input
                  type="text"
                  value={tripForm.categoriesLabel}
                  onChange={(e) =>
                    setTripForm((p) => ({ ...p, categoriesLabel: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Fecha Salida
                </label>
                <input
                  type="date"
                  value={tripForm.departureDateISO}
                  onChange={(e) =>
                    setTripForm((p) => ({ ...p, departureDateISO: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Fecha Regreso
                </label>
                <input
                  type="date"
                  value={tripForm.returnDateISO}
                  onChange={(e) =>
                    setTripForm((p) => ({ ...p, returnDateISO: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Hora Salida
                </label>
                <input
                  type="time"
                  value={tripForm.departureTime}
                  onChange={(e) => setTripForm((p) => ({ ...p, departureTime: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Punto Salida
                </label>
                <input
                  type="text"
                  value={tripForm.departurePoint}
                  onChange={(e) => setTripForm((p) => ({ ...p, departurePoint: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Empresa / Flota Transporte
                </label>
                <input
                  type="text"
                  value={tripForm.transportCompany}
                  onChange={(e) =>
                    setTripForm((p) => ({ ...p, transportCompany: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Vehículo / Patente
                </label>
                <input
                  type="text"
                  value={tripForm.vehicleInfo}
                  onChange={(e) => setTripForm((p) => ({ ...p, vehicleInfo: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Hotel / Alojamiento
                </label>
                <input
                  type="text"
                  value={tripForm.hotelName}
                  onChange={(e) => setTripForm((p) => ({ ...p, hotelName: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Régimen Comidas
                </label>
                <input
                  type="text"
                  value={tripForm.mealPlan}
                  onChange={(e) => setTripForm((p) => ({ ...p, mealPlan: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Coordinador Responsable
                </label>
                <input
                  type="text"
                  value={tripForm.coordinator}
                  onChange={(e) => setTripForm((p) => ({ ...p, coordinator: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Presupuesto Tope ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={tripForm.budgetCap}
                  onChange={(e) => setTripForm((p) => ({ ...p, budgetCap: Number(e.target.value) }))}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Aporte por Deportista ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={tripForm.feePerAthlete}
                  onChange={(e) =>
                    setTripForm((p) => ({ ...p, feePerAthlete: Number(e.target.value) }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setShowTripModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {tripForm.editingId ? 'Guardar Cambios' : 'Crear Gira'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PRINTABLE ROUTE SHEET MODAL */}
      {printTrip && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white text-slate-900 rounded-2xl p-6 sm:p-8 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-slate-500">
                  {activeInstitution.name} · Hoja de Ruta Oficial
                </p>
                <h3 className="text-xl font-bold mt-1">
                  {printTrip.code} — {printTrip.title}
                </h3>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintTrip(null)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block">Destino & Fechas:</span>
                <strong>
                  {printTrip.destination} ({printTrip.departureDateISO} al {printTrip.returnDateISO})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Salida & Punto de Encuentro:</span>
                <strong>
                  {printTrip.departureTime} hs · {printTrip.departurePoint}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Transporte & Chofer:</span>
                <strong>
                  {printTrip.transportCompany} · {printTrip.vehicleInfo} ({printTrip.driverName})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Alojamiento & Coordinador:</span>
                <strong>
                  {printTrip.hotelName} · Coord: {printTrip.coordinator}
                </strong>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="font-bold uppercase text-[11px] text-slate-500">
                Manifiesto de Delegación ({printTrip.passengers.length} pasajeros)
              </h4>
              <table className="w-full text-left border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-[10px] uppercase">
                    <th className="p-2 border border-slate-200">Nombre</th>
                    <th className="p-2 border border-slate-200">DNI</th>
                    <th className="p-2 border border-slate-200">Rol / Cat.</th>
                    <th className="p-2 border border-slate-200">Hab. / Butaca</th>
                    <th className="p-2 border border-slate-200">Tel. Emergencia</th>
                  </tr>
                </thead>
                <tbody>
                  {printTrip.passengers.map((p) => (
                    <tr key={p.id}>
                      <td className="p-2 border border-slate-200 font-semibold">{p.fullName}</td>
                      <td className="p-2 border border-slate-200 font-mono">{p.dni}</td>
                      <td className="p-2 border border-slate-200">
                        {p.role} ({p.category})
                      </td>
                      <td className="p-2 border border-slate-200 font-mono">
                        {p.roomNumber} · #{p.seatNumber}
                      </td>
                      <td className="p-2 border border-slate-200 font-mono">{p.emergencyPhone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 text-xs">
              <h4 className="font-bold uppercase text-[11px] text-slate-500">Itinerario Previsto</h4>
              {printTrip.itinerary.map((it) => (
                <div key={it.id} className="flex items-center justify-between border-b border-slate-100 py-1">
                  <span>
                    <strong className="font-mono">
                      {it.dayISO} {it.timeStr}
                    </strong>{' '}
                    — {it.title}
                  </span>
                  <span className="text-slate-500">{it.location}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
