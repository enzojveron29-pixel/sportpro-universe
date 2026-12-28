import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  Download,
  Edit3,
  FileSpreadsheet,
  Layers,
  Plus,
  Printer,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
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
import { CrimsonSectionBanner, NeonArenaCard, NeonKpiCard, resolveSportCardVisual } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { addDaysToISO, formatReadableDateES, toLocalDateISO } from '../../lib/calendarUtils';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';
import {
  CAMPUS_BLUEPRINTS,
  CAMPUS_EXPENSE_CATEGORIES,
  CAMPUS_FEE_TIERS,
  CAMPUS_KINDS,
  CAMPUS_KIT_SIZES,
  CAMPUS_MODALITIES,
  CAMPUS_PAYMENT_METHODS,
  CAMPUS_SESSION_AREAS,
  CAMPUS_STAFF_ROLES,
  CAMPUS_STATUSES,
  CampusBlueprint,
  CampusEdition,
  CampusExpense,
  CampusExpenseCategory,
  CampusFeeTier,
  CampusKind,
  CampusModality,
  CampusPaymentMethod,
  CampusPaymentStatus,
  CampusPromoRule,
  CampusRegistration,
  CampusSessionArea,
  CampusSessionSlot,
  CampusStaffMember,
  CampusStaffRole,
  CampusStatus,
  CampusStoreState,
  KitSize,
  buildSeedCampusStore,
  calculateFeeQuote,
  createCampusCode,
  createCampusRegCode,
  exportAllCampusesCSV,
  exportCampusDossierCSV,
  formatCampusWhatsAppSummary,
  formatCurrencyAmount,
  getAvailableSeats,
  getCampusDays,
  getCollectedRevenue,
  getConfirmedCount,
  getKitSizeTally,
  getOccupancyPct,
  getPendingReceivable,
  getProjectedRevenue,
  getTotalExpenses,
  getWaitlistCount,
} from '../../lib/campusUtils';

type CampusMainTab = 'editions' | 'quotas' | 'fees' | 'staff' | 'templates';
type InspectorTab = 'resumen' | 'inscriptos' | 'cronograma' | 'evaluacion';

interface CampusFormState {
  editingId: string | null;
  code: string;
  title: string;
  subtitle: string;
  kind: CampusKind;
  status: CampusStatus;
  modality: CampusModality;
  discipline: string;
  targetCategoriesText: string;
  startDateISO: string;
  endDateISO: string;
  scheduleSummary: string;
  venue: string;
  coordinator: string;
  headCoach: string;
  capacity: number;
  waitlistLimit: number;
  feeBase: number;
  feeEarlyBird: number;
  earlyBirdDeadlineISO: string;
  feeMemberDiscountPct: number;
  feeSiblingDiscountPct: number;
  allowInstallments: boolean;
  maxInstallments: number;
  includesKit: boolean;
  includesLunch: boolean;
  includesVideoReport: boolean;
  includesMedicalInsurance: boolean;
  budgetCap: number;
  description: string;
}

function getStatusBadgeClasses(status: CampusStatus, isDark: boolean): string {
  if (status === 'Inscripciones Abiertas' || status === 'En Curso') {
    return isDark
      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
      : 'text-emerald-700 border-emerald-200 bg-emerald-50';
  }
  if (status === 'Últimos Cupos') {
    return isDark
      ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
      : 'text-amber-700 border-amber-200 bg-amber-50';
  }
  if (status === 'Cupo Completo' || status === 'Cancelado') {
    return isDark
      ? 'text-rose-400 border-rose-500/30 bg-rose-500/10'
      : 'text-rose-700 border-rose-200 bg-rose-50';
  }
  return isDark
    ? 'text-slate-300 border-white/10 bg-white/5'
    : 'text-slate-700 border-slate-200 bg-slate-100';
}

export const CampusClinicasModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    moduleItems,
    createModuleItem,
    updateModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    navigateTo,
    navigateWithContext,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currency = activeInstitution.currency || 'ARS$';
  const storageKey = `sportpro_campus_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());
  const { disciplines, categories } = useUnifiedCategoryRegistry(activeInstitution.id);

  const hydrateStore = (raw: string | null): CampusStoreState => {
    const seed = buildSeedCampusStore(
      activeInstitution.id,
      user?.displayName || 'Coordinación Deportiva'
    );
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<CampusStoreState>;
      if (parsed && Array.isArray(parsed.editions)) {
        return {
          editions: parsed.editions,
          promoRules:
            Array.isArray(parsed.promoRules) && parsed.promoRules.length > 0
              ? parsed.promoRules
              : seed.promoRules,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<CampusStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedCampusStore(
        activeInstitution.id,
        user?.displayName || 'Coordinación Deportiva'
      );
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(
        buildSeedCampusStore(
          activeInstitution.id,
          user?.displayName || 'Coordinación Deportiva'
        )
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore quota error
    }
  }, [storageKey, store]);

  const [mainTab, setMainTab] = useState<CampusMainTab>('editions');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('resumen');
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    () => store.editions[0]?.id || ''
  );
  const [toastMsg, setToastMsg] = useState('');

  // Filters for editions list
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | CampusStatus>('Todos');
  const [kindFilter, setKindFilter] = useState<'Todos' | CampusKind>('Todos');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('Todas');

  // Inspector sub-filters
  const [seatFilter, setSeatFilter] = useState<'Todos' | 'Confirmado' | 'Lista de Espera' | 'Baja'>('Todos');
  const [participantSearch, setParticipantSearch] = useState('');
  const [scheduleDayFilter, setScheduleDayFilter] = useState<number | 'all'>('all');

  // Media attachments per campus
  const [campusMedia, setCampusMedia] = useState<MediaAttachment[]>([]);

  // Quick enrollment form state
  const [showEnrollPanel, setShowEnrollPanel] = useState(false);
  const [enrollName, setEnrollName] = useState('');
  const [enrollDni, setEnrollDni] = useState('');
  const [enrollCategory, setEnrollCategory] = useState('Sub-14');
  const [enrollGuardian, setEnrollGuardian] = useState('');
  const [enrollPhone, setEnrollPhone] = useState('');
  const [enrollTier, setEnrollTier] = useState<CampusFeeTier>('General');
  const [enrollPromoCode, setEnrollPromoCode] = useState('');
  const [enrollInstallments, setEnrollInstallments] = useState(1);
  const [enrollMethod, setEnrollMethod] = useState<CampusPaymentMethod>('Transferencia');
  const [enrollPaymentStatus, setEnrollPaymentStatus] = useState<CampusPaymentStatus>('Pagado');
  const [enrollKitSize, setEnrollKitSize] = useState<KitSize>('M');
  const [enrollMedical, setEnrollMedical] = useState(true);
  const [enrollWaiver, setEnrollWaiver] = useState(true);
  const [selectedPersonPick, setSelectedPersonPick] = useState('');

  // Quick schedule block form
  const [slotDay, setSlotDay] = useState(1);
  const [slotTime, setSlotTime] = useState('09:00 - 11:00');
  const [slotTitle, setSlotTitle] = useState('');
  const [slotArea, setSlotArea] = useState<CampusSessionArea>('Técnico-Táctico');
  const [slotZone, setSlotZone] = useState('Campo Principal');
  const [slotCoach, setSlotCoach] = useState('Staff Técnico');
  const [slotGroup, setSlotGroup] = useState('Todos');

  // Fee simulator state (Tab 3)
  const [simCampusId, setSimCampusId] = useState('');
  const [simTier, setSimTier] = useState<CampusFeeTier>('Socio Club');
  const [simPromoCode, setSimPromoCode] = useState('');
  const [simInstallments, setSimInstallments] = useState(2);
  const [debtFilter, setDebtFilter] = useState<'todos' | 'pendientes'>('pendientes');

  // Promo rule form (Tab 3)
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoName, setNewPromoName] = useState('');
  const [newPromoPct, setNewPromoPct] = useState(10);
  const [newPromoFixed, setNewPromoFixed] = useState(0);
  const [newPromoCond, setNewPromoCond] = useState('');

  // Staff & Expense forms (Tab 4)
  const [staffCampusId, setStaffCampusId] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<CampusStaffRole>('Entrenador Principal');
  const [newStaffGroup, setNewStaffGroup] = useState('Grupo A');
  const [newStaffFee, setNewStaffFee] = useState(85000);
  const [newStaffPhone, setNewStaffPhone] = useState('');

  const [newExpConcept, setNewExpConcept] = useState('');
  const [newExpCategory, setNewExpCategory] = useState<CampusExpenseCategory>('Hidratación & Catering');
  const [newExpAmount, setNewExpAmount] = useState(25000);

  // Diploma Preview Modal
  const [diplomaContext, setDiplomaContext] = useState<{
    edition: CampusEdition;
    registration: CampusRegistration;
  } | null>(null);

  // Create / Edit Campus Modal
  const [showCampusModal, setShowCampusModal] = useState(false);
  const [campusForm, setCampusForm] = useState<CampusFormState>({
    editingId: null,
    code: createCampusCode(store.editions.length + 1),
    title: '',
    subtitle: '',
    kind: 'Campus Intensivo',
    status: 'Inscripciones Abiertas',
    modality: 'Doble Turno (Jornada Completa)',
    discipline: disciplines[0]?.name || 'Fútbol',
    targetCategoriesText: 'Sub-14, Sub-16',
    startDateISO: addDaysToISO(todayISO, 14),
    endDateISO: addDaysToISO(todayISO, 18),
    scheduleSummary: '09:00 a 17:00 hs',
    venue: 'Predio Principal',
    coordinator: user?.displayName || 'Coordinación Deportiva',
    headCoach: 'Staff Técnico',
    capacity: 40,
    waitlistLimit: 12,
    feeBase: 55000,
    feeEarlyBird: 46000,
    earlyBirdDeadlineISO: addDaysToISO(todayISO, 7),
    feeMemberDiscountPct: 15,
    feeSiblingDiscountPct: 25,
    allowInstallments: true,
    maxInstallments: 3,
    includesKit: true,
    includesLunch: false,
    includesVideoReport: true,
    includesMedicalInsurance: true,
    budgetCap: 600000,
    description: '',
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  // Directory people from moduleItems (Personas / Gimnasio)
  const knownPeople = useMemo(() => {
    return moduleItems
      .filter(
        (i) =>
          !i.deleted &&
          i.institutionId === activeInstitution.id &&
          (i.moduleId === 'personas' || i.moduleId === 'gimnasio')
      )
      .map((i) => ({
        id: i.id,
        name: i.title.split('—')[0].trim(),
        subtitle: i.subtitle || '',
        category: i.category || 'General',
      }));
  }, [moduleItems, activeInstitution.id]);

  const disciplineOptions = useMemo(() => {
    const names = Array.from(
      new Set([
        ...disciplines.map((d) => d.name),
        ...store.editions.map((e) => e.discipline),
      ].filter(Boolean))
    );
    return names;
  }, [disciplines, store.editions]);

  const categoryOptions = useMemo(() => {
    const names = Array.from(
      new Set([
        ...categories.map((c) => c.name),
        'Sub-12',
        'Sub-14',
        'Sub-16',
        'Sub-18',
        'Primera',
        'Libre',
      ].filter(Boolean))
    );
    return names;
  }, [categories]);

  const filteredEditions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.editions
      .filter((ed) => {
        if (statusFilter !== 'Todos' && ed.status !== statusFilter) return false;
        if (kindFilter !== 'Todos' && ed.kind !== kindFilter) return false;
        if (disciplineFilter !== 'Todas' && ed.discipline !== disciplineFilter) return false;
        if (q) {
          const hit =
            ed.title.toLowerCase().includes(q) ||
            ed.code.toLowerCase().includes(q) ||
            ed.venue.toLowerCase().includes(q) ||
            ed.discipline.toLowerCase().includes(q) ||
            ed.registrations.some(
              (r) =>
                r.participantName.toLowerCase().includes(q) ||
                r.dni.toLowerCase().includes(q) ||
                r.enrollmentCode.toLowerCase().includes(q)
            );
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => b.startDateISO.localeCompare(a.startDateISO));
  }, [store.editions, statusFilter, kindFilter, disciplineFilter, searchQuery]);

  const selectedCampus = useMemo(
    () =>
      store.editions.find((e) => e.id === selectedCampusId) ||
      filteredEditions[0] ||
      store.editions[0] ||
      null,
    [store.editions, selectedCampusId, filteredEditions]
  );

  useEffect(() => {
    if (selectedCampus) {
      setCampusMedia(getEntityMedia(`campus_${selectedCampus.id}`));
      if (!simCampusId) setSimCampusId(selectedCampus.id);
      if (!staffCampusId) setStaffCampusId(selectedCampus.id);
    }
  }, [selectedCampus?.id, simCampusId, staffCampusId]);

  // Global KPIs
  const globalKpis = useMemo(() => {
    const activeEditions = store.editions.filter(
      (e) => e.status !== 'Finalizado' && e.status !== 'Cancelado'
    );
    const totalCapacity = store.editions.reduce((acc, e) => acc + e.capacity, 0);
    const totalConfirmed = store.editions.reduce((acc, e) => acc + getConfirmedCount(e), 0);
    const totalWaitlist = store.editions.reduce((acc, e) => acc + getWaitlistCount(e), 0);
    const totalCollected = store.editions.reduce((acc, e) => acc + getCollectedRevenue(e), 0);
    const totalProjected = store.editions.reduce((acc, e) => acc + getProjectedRevenue(e), 0);
    const totalPending = store.editions.reduce((acc, e) => acc + getPendingReceivable(e), 0);
    const totalExpenses = store.editions.reduce((acc, e) => acc + getTotalExpenses(e), 0);
    const netBalance = totalCollected - totalExpenses;
    const occupancyPct =
      totalCapacity > 0 ? Math.min(100, Math.round((totalConfirmed / totalCapacity) * 100)) : 0;
    const collectionPct =
      totalProjected > 0 ? Math.min(100, Math.round((totalCollected / totalProjected) * 100)) : 0;

    return {
      totalCount: store.editions.length,
      activeCount: activeEditions.length,
      totalCapacity,
      totalConfirmed,
      totalWaitlist,
      occupancyPct,
      totalCollected,
      totalProjected,
      totalPending,
      totalExpenses,
      netBalance,
      collectionPct,
    };
  }, [store.editions]);

  // Helper to update a single CampusEdition
  const updateCampus = (campusId: string, updater: (prev: CampusEdition) => CampusEdition) => {
    setStore((prev) => ({
      ...prev,
      editions: prev.editions.map((ed) =>
        ed.id === campusId ? { ...updater(ed), updatedAtISO: todayISO } : ed
      ),
    }));
  };

  // Sync summary item to SportPro module_items / Firestore
  const syncCampusToModuleItems = async (ed: CampusEdition, existingItemId?: string) => {
    const confirmed = getConfirmedCount(ed);
    const title = ed.title;
    const subtitle = `${ed.startDateISO} al ${ed.endDateISO} · ${ed.venue} · Cupos: ${confirmed}/${ed.capacity}`;
    const metricValue = formatCurrencyAmount(ed.feeBase, currency);

    if (existingItemId) {
      await updateModuleItem(existingItemId, {
        title,
        subtitle,
        status: ed.status,
        metricValue,
        category: ed.discipline,
      });
      return;
    }

    await createModuleItem({
      moduleId: 'campus_clinicas',
      areaId: 'area_competicion',
      title,
      subtitle,
      category: ed.discipline,
      status: ed.status,
      metricValue,
      dateStr: ed.startDateISO,
    });
  };

  // Open Create / Edit modal
  const openCreateModal = () => {
    setCampusForm({
      editingId: null,
      code: createCampusCode(store.editions.length + 1),
      title: '',
      subtitle: '',
      kind: 'Campus Intensivo',
      status: 'Inscripciones Abiertas',
      modality: 'Doble Turno (Jornada Completa)',
      discipline: disciplineOptions[0] || 'Fútbol',
      targetCategoriesText: 'Sub-14, Sub-16',
      startDateISO: addDaysToISO(todayISO, 14),
      endDateISO: addDaysToISO(todayISO, 18),
      scheduleSummary: '09:00 a 17:00 hs',
      venue: 'Predio Principal',
      coordinator: user?.displayName || 'Coordinación Deportiva',
      headCoach: 'Staff Técnico',
      capacity: 40,
      waitlistLimit: 12,
      feeBase: 55000,
      feeEarlyBird: 46000,
      earlyBirdDeadlineISO: addDaysToISO(todayISO, 7),
      feeMemberDiscountPct: 15,
      feeSiblingDiscountPct: 25,
      allowInstallments: true,
      maxInstallments: 3,
      includesKit: true,
      includesLunch: false,
      includesVideoReport: true,
      includesMedicalInsurance: true,
      budgetCap: 600000,
      description: '',
    });
    setShowCampusModal(true);
  };

  const openEditModal = (ed: CampusEdition) => {
    setCampusForm({
      editingId: ed.id,
      code: ed.code,
      title: ed.title,
      subtitle: ed.subtitle,
      kind: ed.kind,
      status: ed.status,
      modality: ed.modality,
      discipline: ed.discipline,
      targetCategoriesText: ed.targetCategories.join(', '),
      startDateISO: ed.startDateISO,
      endDateISO: ed.endDateISO,
      scheduleSummary: ed.scheduleSummary,
      venue: ed.venue,
      coordinator: ed.coordinator,
      headCoach: ed.headCoach,
      capacity: ed.capacity,
      waitlistLimit: ed.waitlistLimit,
      feeBase: ed.feeBase,
      feeEarlyBird: ed.feeEarlyBird,
      earlyBirdDeadlineISO: ed.earlyBirdDeadlineISO,
      feeMemberDiscountPct: ed.feeMemberDiscountPct,
      feeSiblingDiscountPct: ed.feeSiblingDiscountPct,
      allowInstallments: ed.allowInstallments,
      maxInstallments: ed.maxInstallments,
      includesKit: ed.includesKit,
      includesLunch: ed.includesLunch,
      includesVideoReport: ed.includesVideoReport,
      includesMedicalInsurance: ed.includesMedicalInsurance,
      budgetCap: ed.budgetCap,
      description: ed.description,
    });
    setShowCampusModal(true);
  };

  const handleSaveCampusForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campusForm.title.trim()) return;
    const targetCats = campusForm.targetCategoriesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (campusForm.editingId) {
      let updatedEdition: CampusEdition | null = null;
      updateCampus(campusForm.editingId, (prev) => {
        updatedEdition = {
          ...prev,
          code: campusForm.code.trim() || prev.code,
          title: campusForm.title.trim(),
          subtitle: campusForm.subtitle.trim() || prev.subtitle,
          kind: campusForm.kind,
          status: campusForm.status,
          modality: campusForm.modality,
          discipline: campusForm.discipline,
          targetCategories: targetCats.length > 0 ? targetCats : ['General'],
          startDateISO: campusForm.startDateISO,
          endDateISO: campusForm.endDateISO < campusForm.startDateISO ? campusForm.startDateISO : campusForm.endDateISO,
          scheduleSummary: campusForm.scheduleSummary.trim() || '09:00 a 17:00 hs',
          venue: campusForm.venue.trim() || 'Sede Central',
          coordinator: campusForm.coordinator.trim() || 'Coordinación',
          headCoach: campusForm.headCoach.trim() || 'Staff Técnico',
          capacity: Math.max(1, Number(campusForm.capacity) || 1),
          waitlistLimit: Math.max(0, Number(campusForm.waitlistLimit) || 0),
          feeBase: Math.max(0, Number(campusForm.feeBase) || 0),
          feeEarlyBird: Math.max(0, Number(campusForm.feeEarlyBird) || 0),
          earlyBirdDeadlineISO: campusForm.earlyBirdDeadlineISO,
          feeMemberDiscountPct: Math.min(100, Math.max(0, Number(campusForm.feeMemberDiscountPct) || 0)),
          feeSiblingDiscountPct: Math.min(100, Math.max(0, Number(campusForm.feeSiblingDiscountPct) || 0)),
          allowInstallments: campusForm.allowInstallments,
          maxInstallments: Math.max(1, Math.min(12, Number(campusForm.maxInstallments) || 1)),
          includesKit: campusForm.includesKit,
          includesLunch: campusForm.includesLunch,
          includesVideoReport: campusForm.includesVideoReport,
          includesMedicalInsurance: campusForm.includesMedicalInsurance,
          budgetCap: Math.max(0, Number(campusForm.budgetCap) || 0),
          description: campusForm.description.trim(),
        };
        return updatedEdition;
      });
      if (updatedEdition) {
        logAudit('Edición Campus', 'campus_clinicas', `Campus actualizado: ${campusForm.title.trim()}`);
        showToast('Campus actualizado correctamente.');
      }
      setShowCampusModal(false);
      return;
    }

    const newEdition: CampusEdition = {
      id: `cmp_${Date.now()}`,
      code: campusForm.code.trim() || createCampusCode(store.editions.length + 1),
      title: campusForm.title.trim(),
      subtitle:
        campusForm.subtitle.trim() ||
        `${campusForm.kind} · ${campusForm.modality}`,
      kind: campusForm.kind,
      status: campusForm.status,
      modality: campusForm.modality,
      discipline: campusForm.discipline,
      targetCategories: targetCats.length > 0 ? targetCats : ['General'],
      startDateISO: campusForm.startDateISO,
      endDateISO:
        campusForm.endDateISO < campusForm.startDateISO
          ? campusForm.startDateISO
          : campusForm.endDateISO,
      scheduleSummary: campusForm.scheduleSummary.trim() || '09:00 a 17:00 hs',
      venue: campusForm.venue.trim() || 'Sede Central',
      coordinator: campusForm.coordinator.trim() || 'Coordinación',
      headCoach: campusForm.headCoach.trim() || 'Staff Técnico',
      capacity: Math.max(1, Number(campusForm.capacity) || 1),
      waitlistLimit: Math.max(0, Number(campusForm.waitlistLimit) || 0),
      feeBase: Math.max(0, Number(campusForm.feeBase) || 0),
      feeEarlyBird: Math.max(0, Number(campusForm.feeEarlyBird) || 0),
      earlyBirdDeadlineISO: campusForm.earlyBirdDeadlineISO,
      feeMemberDiscountPct: Math.min(100, Math.max(0, Number(campusForm.feeMemberDiscountPct) || 0)),
      feeSiblingDiscountPct: Math.min(100, Math.max(0, Number(campusForm.feeSiblingDiscountPct) || 0)),
      allowInstallments: campusForm.allowInstallments,
      maxInstallments: Math.max(1, Math.min(12, Number(campusForm.maxInstallments) || 1)),
      includesKit: campusForm.includesKit,
      includesLunch: campusForm.includesLunch,
      includesVideoReport: campusForm.includesVideoReport,
      includesMedicalInsurance: campusForm.includesMedicalInsurance,
      budgetCap: Math.max(0, Number(campusForm.budgetCap) || 0),
      description: campusForm.description.trim(),
      registrations: [],
      schedule: [
        {
          id: `cslot_${Date.now()}`,
          dayNumber: 1,
          dateISO: campusForm.startDateISO,
          timeRange: '09:00 - 11:30',
          title: 'Acreditación QR, bienvenida y bloque técnico inicial',
          area: 'Técnico-Táctico',
          zone: campusForm.venue.trim() || 'Sede Central',
          coachName: campusForm.headCoach.trim() || 'Staff Técnico',
          groupTag: 'Todos',
          completed: false,
        },
      ],
      staff: [],
      expenses: [],
      updatedAtISO: todayISO,
    };

    setStore((prev) => ({
      ...prev,
      editions: [newEdition, ...prev.editions],
    }));
    setSelectedCampusId(newEdition.id);
    setShowCampusModal(false);
    await syncCampusToModuleItems(newEdition);
    addNotification({
      title: 'Campus publicado',
      body: `${newEdition.title} (${newEdition.capacity} cupos · ${formatCurrencyAmount(newEdition.feeBase, currency)})`,
      level: 'info',
      moduleId: 'campus_clinicas',
    });
    showToast(`Campus "${newEdition.title}" creado y sincronizado.`);
  };

  // Launch Campus from Blueprint (Tab 5)
  const handleCreateFromBlueprint = async (bp: CampusBlueprint) => {
    const startISO = addDaysToISO(todayISO, 15);
    const endISO = addDaysToISO(startISO, Math.max(0, bp.durationDays - 1));
    const newId = `cmp_bp_${Date.now()}`;
    const newEdition: CampusEdition = {
      id: newId,
      code: createCampusCode(store.editions.length + 1),
      title: bp.title,
      subtitle: bp.summary,
      kind: bp.kind,
      status: 'Inscripciones Abiertas',
      modality: bp.modality,
      discipline: disciplineOptions[0] || 'Fútbol',
      targetCategories: ['Sub-14', 'Sub-16'],
      startDateISO: startISO,
      endDateISO: endISO,
      scheduleSummary: bp.modality.includes('Media') ? '09:00 a 13:00 hs' : '08:30 a 17:00 hs',
      venue: 'Predio Deportivo Principal',
      coordinator: user?.displayName || 'Coordinación Deportiva',
      headCoach: 'Staff Técnico Institucional',
      capacity: bp.defaultCapacity,
      waitlistLimit: 10,
      feeBase: bp.defaultFeeBase,
      feeEarlyBird: bp.defaultFeeEarlyBird,
      earlyBirdDeadlineISO: addDaysToISO(startISO, -5),
      feeMemberDiscountPct: 15,
      feeSiblingDiscountPct: 25,
      allowInstallments: true,
      maxInstallments: 3,
      includesKit: bp.includesKit,
      includesLunch: bp.includesLunch,
      includesVideoReport: bp.includesVideoReport,
      includesMedicalInsurance: bp.includesMedicalInsurance,
      budgetCap: bp.defaultBudgetCap,
      description: bp.summary,
      registrations: [],
      schedule: bp.sampleSlots.map((s, idx) => ({
        id: `cslot_${Date.now()}_${idx}`,
        dayNumber: s.dayOffset + 1,
        dateISO: addDaysToISO(startISO, s.dayOffset),
        timeRange: s.timeRange,
        title: s.title,
        area: s.area,
        zone: s.zone,
        coachName: 'Staff Asignado',
        groupTag: s.groupTag,
        completed: false,
      })),
      staff: bp.staffRoles.map((role, idx) => ({
        id: `cstf_${Date.now()}_${idx}`,
        name: `Por designar (${role})`,
        role,
        assignedGroup: 'General',
        feeAmount: 75000,
        feePaid: false,
        phone: '-',
      })),
      expenses: [],
      updatedAtISO: todayISO,
    };

    setStore((prev) => ({
      ...prev,
      editions: [newEdition, ...prev.editions],
    }));
    setSelectedCampusId(newEdition.id);
    setMainTab('editions');
    setInspectorTab('resumen');
    await syncCampusToModuleItems(newEdition);
    showToast(`Plantilla "${bp.title}" desplegada con cronograma y staff base.`);
  };

  // Enroll athlete into selectedCampus
  const matchedPromoForEnroll = useMemo(
    () =>
      store.promoRules.find(
        (p) => p.active && p.code.trim().toUpperCase() === enrollPromoCode.trim().toUpperCase()
      ) || null,
    [store.promoRules, enrollPromoCode]
  );

  const enrollQuote = useMemo(() => {
    if (!selectedCampus) return null;
    return calculateFeeQuote({
      edition: selectedCampus,
      tier: enrollTier,
      promoRule: matchedPromoForEnroll,
      installments: enrollInstallments,
    });
  }, [selectedCampus, enrollTier, matchedPromoForEnroll, enrollInstallments]);

  const handleEnrollParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampus || !enrollName.trim() || !enrollQuote) return;

    const confirmedNow = getConfirmedCount(selectedCampus);
    const isFull = confirmedNow >= selectedCampus.capacity;
    const seatStatus: CampusRegistration['seatStatus'] = isFull ? 'Lista de Espera' : 'Confirmado';

    let paidAmount = 0;
    let installmentsPaid = 0;
    let finalPayStatus: CampusPaymentStatus = enrollPaymentStatus;

    if (enrollTier === 'Becado' || enrollQuote.finalFee === 0) {
      finalPayStatus = 'Becado 100%';
      paidAmount = 0;
      installmentsPaid = 1;
    } else if (seatStatus === 'Lista de Espera') {
      finalPayStatus = 'Pendiente';
      paidAmount = 0;
      installmentsPaid = 0;
    } else if (enrollPaymentStatus === 'Pagado') {
      paidAmount = enrollQuote.finalFee;
      installmentsPaid = enrollQuote.installments;
    } else if (enrollPaymentStatus === 'Señado / Parcial') {
      paidAmount = enrollQuote.perInstallment;
      installmentsPaid = 1;
    }

    const newReg: CampusRegistration = {
      id: `creg_${Date.now()}`,
      enrollmentCode: createCampusRegCode(),
      participantName: enrollName.trim(),
      dni: enrollDni.trim() || 'Sin DNI',
      category: enrollCategory,
      guardianName: enrollGuardian.trim() || 'Titular / Adulto',
      guardianPhone: enrollPhone.trim() || '-',
      tier: enrollTier,
      promoCodeApplied: matchedPromoForEnroll?.code,
      appliedFee: enrollQuote.finalFee,
      discountPct: enrollQuote.discountPct,
      paidAmount,
      installmentsTotal: enrollQuote.installments,
      installmentsPaid,
      paymentMethod: enrollMethod,
      paymentStatus: finalPayStatus,
      seatStatus,
      medicalCleared: enrollMedical,
      waiverSigned: enrollWaiver,
      kitSize: enrollKitSize,
      kitDelivered: false,
      checkedInDays: [],
      technicalRating: 8.0,
      coachFeedback: '',
      certificateIssued: false,
      createdAtISO: todayISO,
    };

    updateCampus(selectedCampus.id, (prev) => {
      const nextRegs = [newReg, ...prev.registrations];
      const nextConfirmed = nextRegs.filter((r) => r.seatStatus === 'Confirmado').length;
      const nextStatus: CampusStatus =
        nextConfirmed >= prev.capacity
          ? 'Cupo Completo'
          : prev.capacity - nextConfirmed <= 3
          ? 'Últimos Cupos'
          : prev.status;
      return {
        ...prev,
        status: nextStatus,
        registrations: nextRegs,
      };
    });

    logAudit(
      'Inscripción Campus',
      'campus_clinicas',
      `${newReg.participantName} (${seatStatus}) en ${selectedCampus.title}`
    );
    showToast(
      seatStatus === 'Lista de Espera'
        ? `${newReg.participantName} agregado a Lista de Espera (cupo lleno).`
        : `${newReg.participantName} inscripto (${newReg.enrollmentCode}).`
    );

    setEnrollName('');
    setEnrollDni('');
    setEnrollGuardian('');
    setEnrollPhone('');
    setEnrollPromoCode('');
    setSelectedPersonPick('');
    setShowEnrollPanel(false);
  };

  // Register a payment or next installment on a registration
  const handleRegisterPayment = (campusId: string, regId: string, fullSettlement = false) => {
    updateCampus(campusId, (prev) => ({
      ...prev,
      registrations: prev.registrations.map((r) => {
        if (r.id !== regId) return r;
        if (r.paymentStatus === 'Becado 100%' || r.appliedFee <= 0) return r;
        const remaining = Math.max(0, r.appliedFee - r.paidAmount);
        if (remaining === 0) return r;
        const stepAmount = fullSettlement
          ? remaining
          : Math.min(remaining, Math.max(1, Math.round(r.appliedFee / Math.max(1, r.installmentsTotal))));
        const nextPaid = Math.min(r.appliedFee, r.paidAmount + stepAmount);
        const nextInstPaid = nextPaid >= r.appliedFee
          ? r.installmentsTotal
          : Math.min(r.installmentsTotal, r.installmentsPaid + 1);
        const nextPayStatus: CampusPaymentStatus =
          nextPaid >= r.appliedFee ? 'Pagado' : nextPaid > 0 ? 'Señado / Parcial' : 'Pendiente';
        return {
          ...r,
          paidAmount: nextPaid,
          installmentsPaid: nextInstPaid,
          paymentStatus: nextPayStatus,
        };
      }),
    }));
    logAudit('Cobro Arancel Campus', 'campus_clinicas', `Pago registrado en registro ${regId}`);
    showToast(fullSettlement ? 'Arancel saldado al 100%.' : 'Cuota registrada correctamente.');
  };

  // Promote from waitlist (optionally expand capacity if full)
  const handlePromoteWaitlist = (campusId: string, regId: string, autoExpandCapacity = false) => {
    const target = store.editions.find((e) => e.id === campusId);
    if (!target) return;
    const confirmed = getConfirmedCount(target);
    if (confirmed >= target.capacity && !autoExpandCapacity) {
      showToast('Cupo completo. Liberá un lugar o usá "+1 Cupo y Promover".');
      return;
    }

    updateCampus(campusId, (prev) => {
      const nextCap =
        getConfirmedCount(prev) >= prev.capacity && autoExpandCapacity
          ? prev.capacity + 1
          : prev.capacity;
      const nextRegs = prev.registrations.map((r) =>
        r.id === regId ? { ...r, seatStatus: 'Confirmado' as const } : r
      );
      const nextConfirmed = nextRegs.filter((r) => r.seatStatus === 'Confirmado').length;
      return {
        ...prev,
        capacity: nextCap,
        status: nextConfirmed >= nextCap ? 'Cupo Completo' : prev.status,
        registrations: nextRegs,
      };
    });
    logAudit('Promoción Lista Espera', 'campus_clinicas', `Participante promovido a cupo confirmado`);
    showToast('Participante promovido desde Lista de Espera a Cupo Confirmado.');
  };

  // Toggle participant flags
  const handleUpdateRegistration = (
    campusId: string,
    regId: string,
    patch: Partial<CampusRegistration>
  ) => {
    updateCampus(campusId, (prev) => ({
      ...prev,
      registrations: prev.registrations.map((r) => (r.id === regId ? { ...r, ...patch } : r)),
    }));
  };

  // Quick occupancy adjust (-1 / +1 seat or quick walk-in)
  const handleQuickSeatDelta = (edition: CampusEdition, delta: 1 | -1) => {
    if (delta === 1) {
      const confirmed = getConfirmedCount(edition);
      if (confirmed >= edition.capacity) {
        showToast('El campus alcanzó el 100% de su capacidad máxima.');
        return;
      }
      const quickReg: CampusRegistration = {
        id: `creg_q_${Date.now()}`,
        enrollmentCode: createCampusRegCode(),
        participantName: `Inscripto Rápido #${confirmed + 1}`,
        dni: 'A completar',
        category: edition.targetCategories[0] || 'General',
        guardianName: 'Alta Rápida Recepción',
        guardianPhone: '-',
        tier: 'General',
        appliedFee: edition.feeBase,
        discountPct: 0,
        paidAmount: edition.feeBase,
        installmentsTotal: 1,
        installmentsPaid: 1,
        paymentMethod: 'Efectivo',
        paymentStatus: 'Pagado',
        seatStatus: 'Confirmado',
        medicalCleared: false,
        waiverSigned: false,
        kitSize: 'M',
        kitDelivered: false,
        checkedInDays: [],
        technicalRating: 8.0,
        coachFeedback: 'Alta rápida desde control de cupos.',
        certificateIssued: false,
        createdAtISO: todayISO,
      };
      updateCampus(edition.id, (prev) => {
        const nextRegs = [quickReg, ...prev.registrations];
        const nextCount = nextRegs.filter((r) => r.seatStatus === 'Confirmado').length;
        return {
          ...prev,
          status:
            nextCount >= prev.capacity
              ? 'Cupo Completo'
              : prev.capacity - nextCount <= 3
              ? 'Últimos Cupos'
              : prev.status,
          registrations: nextRegs,
        };
      });
      showToast('+1 Inscripto rápido agregado al cupo.');
    } else {
      const firstConfirmed = edition.registrations.find((r) => r.seatStatus === 'Confirmado');
      if (!firstConfirmed) return;
      handleUpdateRegistration(edition.id, firstConfirmed.id, { seatStatus: 'Baja' });
      showToast(`Baja registrada para ${firstConfirmed.participantName}. Cupo liberado.`);
    }
  };

  // Add schedule block
  const handleAddScheduleSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampus || !slotTitle.trim()) return;
    const days = getCampusDays(selectedCampus);
    const dateISO = days[Math.max(0, Math.min(days.length - 1, slotDay - 1))] || selectedCampus.startDateISO;
    const newSlot: CampusSessionSlot = {
      id: `cslot_${Date.now()}`,
      dayNumber: slotDay,
      dateISO,
      timeRange: slotTime.trim() || '09:00 - 11:00',
      title: slotTitle.trim(),
      area: slotArea,
      zone: slotZone.trim() || selectedCampus.venue,
      coachName: slotCoach.trim() || selectedCampus.headCoach,
      groupTag: slotGroup.trim() || 'Todos',
      completed: false,
    };
    updateCampus(selectedCampus.id, (prev) => ({
      ...prev,
      schedule: [...prev.schedule, newSlot].sort((a, b) =>
        a.dayNumber !== b.dayNumber ? a.dayNumber - b.dayNumber : a.timeRange.localeCompare(b.timeRange)
      ),
    }));
    setSlotTitle('');
    showToast('Bloque agregado al cronograma del campus.');
  };

  // Add staff & expense (Tab 4)
  const activeStaffCampus = useMemo(
    () => store.editions.find((e) => e.id === staffCampusId) || selectedCampus,
    [store.editions, staffCampusId, selectedCampus]
  );

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStaffCampus || !newStaffName.trim()) return;
    const member: CampusStaffMember = {
      id: `cstf_${Date.now()}`,
      name: newStaffName.trim(),
      role: newStaffRole,
      assignedGroup: newStaffGroup.trim() || 'General',
      feeAmount: Math.max(0, Number(newStaffFee) || 0),
      feePaid: false,
      phone: newStaffPhone.trim() || '-',
    };
    updateCampus(activeStaffCampus.id, (prev) => ({
      ...prev,
      staff: [member, ...prev.staff],
    }));
    setNewStaffName('');
    setNewStaffPhone('');
    showToast(`${member.name} asignado al staff del campus.`);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStaffCampus || !newExpConcept.trim()) return;
    const exp: CampusExpense = {
      id: `cexp_${Date.now()}`,
      concept: newExpConcept.trim(),
      category: newExpCategory,
      amount: Math.max(0, Number(newExpAmount) || 0),
      paid: false,
      dateISO: todayISO,
    };
    updateCampus(activeStaffCampus.id, (prev) => ({
      ...prev,
      expenses: [exp, ...prev.expenses],
    }));
    setNewExpConcept('');
    showToast('Gasto operativo registrado en presupuesto del campus.');
  };

  // Tab 3 Simulator & Debt Ledger
  const simCampus = useMemo(
    () => store.editions.find((e) => e.id === simCampusId) || selectedCampus,
    [store.editions, simCampusId, selectedCampus]
  );

  const simMatchedPromo = useMemo(
    () =>
      store.promoRules.find(
        (p) => p.active && p.code.trim().toUpperCase() === simPromoCode.trim().toUpperCase()
      ) || null,
    [store.promoRules, simPromoCode]
  );

  const simQuote = useMemo(() => {
    if (!simCampus) return null;
    return calculateFeeQuote({
      edition: simCampus,
      tier: simTier,
      promoRule: simMatchedPromo,
      installments: simInstallments,
    });
  }, [simCampus, simTier, simMatchedPromo, simInstallments]);

  const allLedgerRows = useMemo(() => {
    const rows: Array<{ edition: CampusEdition; reg: CampusRegistration; remaining: number }> = [];
    for (const ed of store.editions) {
      for (const reg of ed.registrations) {
        if (reg.seatStatus === 'Baja') continue;
        const remaining = Math.max(0, (reg.appliedFee || 0) - (reg.paidAmount || 0));
        if (debtFilter === 'pendientes' && remaining === 0) continue;
        rows.push({ edition: ed, reg, remaining });
      }
    }
    return rows.sort((a, b) => b.remaining - a.remaining);
  }, [store.editions, debtFilter]);

  // Charts data
  const quotaChartData = useMemo(
    () =>
      store.editions.map((ed) => ({
        name: ed.code,
        Confirmados: getConfirmedCount(ed),
        Disponibles: getAvailableSeats(ed),
        Espera: getWaitlistCount(ed),
      })),
    [store.editions]
  );

  const financeChartData = useMemo(
    () =>
      store.editions.map((ed) => ({
        name: ed.code,
        Recaudado: getCollectedRevenue(ed),
        Pendiente: getPendingReceivable(ed),
        Egresos: getTotalExpenses(ed),
      })),
    [store.editions]
  );

  const waitlistQueue = useMemo(() => {
    const items: Array<{ edition: CampusEdition; reg: CampusRegistration; seatsFree: number }> = [];
    for (const ed of store.editions) {
      const seatsFree = getAvailableSeats(ed);
      for (const reg of ed.registrations) {
        if (reg.seatStatus === 'Lista de Espera') {
          items.push({ edition: ed, reg, seatsFree });
        }
      }
    }
    return items;
  }, [store.editions]);

  // Filtered participants for selected campus
  const filteredParticipants = useMemo(() => {
    if (!selectedCampus) return [];
    const q = participantSearch.trim().toLowerCase();
    return selectedCampus.registrations.filter((r) => {
      if (seatFilter !== 'Todos' && r.seatStatus !== seatFilter) return false;
      if (q) {
        return (
          r.participantName.toLowerCase().includes(q) ||
          r.dni.toLowerCase().includes(q) ||
          r.enrollmentCode.toLowerCase().includes(q) ||
          r.guardianName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedCampus, seatFilter, participantSearch]);

  const campusDays = useMemo(
    () => (selectedCampus ? getCampusDays(selectedCampus) : []),
    [selectedCampus]
  );

  const cardSurface = 'sp-neon-card';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-800';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shadow-xl border border-white/10 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <CrimsonSectionBanner
        title="Campus Intensivos, Cupos & Aranceles"
        subtitle={`${activeInstitution.name} · Administración de campus, clínicas, lista de espera, becas, cronogramas y certificaciones`}
        icon={<Award className="w-5 h-5" />}
        helpId="campus_clinicas"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  exportAllCampusesCSV(store.editions, currency);
                  showToast('Consolidado CSV de Campus exportado.');
                }}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Exportar Consolidado</span>
              </button>
              <HelpInfoButton helpId="campus_clinicas.btn_csv" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Campus / Clínica</span>
              </button>
              <HelpInfoButton helpId="campus_clinicas.btn_nuevo" size="xs" />
            </div>
          </div>
        }
      />

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <NeonKpiCard
          label="Ediciones Activas"
          value={globalKpis.activeCount}
          secondaryValue={`/ ${globalKpis.totalCount} totales`}
          subtitle={`${disciplineOptions.length} disciplinas · ${globalKpis.totalConfirmed} atletas inscriptos`}
          accentColor="#C83246"
          visualKey="campus"
          indexSeed={0}
          helpId="campus_clinicas.kpi_ediciones"
          icon={<Award className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Ocupación Global & Espera"
          value={`${globalKpis.occupancyPct}%`}
          secondaryValue={`${globalKpis.totalConfirmed}/${globalKpis.totalCapacity} cupos`}
          subtitle={`${globalKpis.totalWaitlist} en lista de espera`}
          accentColor="#3B7DDD"
          visualKey="entrenamiento"
          indexSeed={1}
          helpId="campus_clinicas.kpi_ocupacion"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Recaudación Aranceles"
          value={formatCurrencyAmount(globalKpis.totalCollected, currency)}
          subtitle={`${globalKpis.collectionPct}% cobrado · Saldo ${formatCurrencyAmount(globalKpis.totalPending, currency)}`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="cuota caja"
          indexSeed={2}
          helpId="campus_clinicas.kpi_recaudacion"
          icon={<Wallet className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Balance Neto Proyectado"
          value={formatCurrencyAmount(globalKpis.netBalance, currency)}
          subtitle={`Egresos & staff: ${formatCurrencyAmount(globalKpis.totalExpenses, currency)}`}
          accentColor={globalKpis.netBalance >= 0 ? '#C68A32' : '#C83246'}
          visualKey="finanzas balance"
          indexSeed={3}
          helpId="campus_clinicas.kpi_balance"
          icon={<TrendingUp className="w-4 h-4" />}
        />
      </div>

      {/* Main Segmented Tab Navigation */}
      <div
        className={`flex flex-wrap items-center gap-1 p-1 rounded-2xl border w-fit max-w-full overflow-x-auto ${
          isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
        }`}
      >
        {(
          [
            { id: 'editions', label: 'Cartelera & Gestión' },
            { id: 'quotas', label: `Cupos & Espera (${globalKpis.totalWaitlist})` },
            { id: 'fees', label: 'Aranceles, Becas & Caja' },
            { id: 'staff', label: 'Staff & Logística' },
            { id: 'templates', label: 'Plantillas de Campus' },
          ] as Array<{ id: CampusMainTab; label: string }>
        ).map((tab) => {
          const active = mainTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setMainTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? isDark
                      ? 'bg-[#182032] text-white shadow-sm'
                      : 'bg-white text-slate-900 shadow-sm'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
              <HelpInfoButton helpId={`campus_clinicas.tab_${tab.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: CARTELERA & GESTIÓN */}
      {mainTab === 'editions' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className={`p-3.5 rounded-xl border grid grid-cols-1 md:grid-cols-12 gap-3 ${cardSurface}`}>
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar campus, código, sede o atleta inscripto..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${inputCls}`}
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Todos' | CampusStatus)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
              >
                <option value="Todos">Estado: Todos</option>
                {CAMPUS_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                value={kindFilter}
                onChange={(e) => setKindFilter(e.target.value as 'Todos' | CampusKind)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
              >
                <option value="Todos">Tipo: Todos</option>
                {CAMPUS_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                value={disciplineFilter}
                onChange={(e) => setDisciplineFilter(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
              >
                <option value="Todas">Disciplina: Todas</option>
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredEditions.length === 0 ? (
            <div className={`p-10 rounded-xl border text-center space-y-3 ${cardSurface}`}>
              <Award className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold">No hay Campus o Clínicas con los filtros aplicados</p>
              <p className={`text-xs ${mutedCls}`}>
                Creá un nuevo campus personalizado o desplegá una plantilla lista en segundos.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('Todos');
                    setKindFilter('Todos');
                    setDisciplineFilter('Todas');
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium cursor-pointer"
                >
                  Limpiar filtros
                </button>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Crear Campus
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Campus Selector List */}
              <div className="lg:col-span-4 space-y-3">
                {filteredEditions.map((ed) => {
                  const active = selectedCampus?.id === ed.id;
                  const confirmed = getConfirmedCount(ed);
                  const occPct = getOccupancyPct(ed);
                  const waitCount = getWaitlistCount(ed);
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => setSelectedCampusId(ed.id)}
                      style={{ '--neon-accent': active ? '#C83246' : resolveSportCardVisual(ed.discipline, undefined, 0).accentHex } as React.CSSProperties}
                      className={`w-full text-left p-4 sp-neon-card transition-all cursor-pointer space-y-2.5 ${
                        active ? 'ring-2 ring-rose-500/70' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-mono tabular-nums ${mutedCls}`}>
                          {ed.code} · {ed.discipline}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-medium whitespace-nowrap ${getStatusBadgeClasses(
                            ed.status,
                            isDark
                          )}`}
                        >
                          {ed.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold leading-snug line-clamp-2">
                          {ed.title}
                        </h3>
                        <p className={`text-xs mt-1 truncate ${mutedCls}`}>
                          {formatReadableDateES(ed.startDateISO)} → {formatReadableDateES(ed.endDateISO)} · {ed.venue}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span>
                            Cupos: <strong>{confirmed}/{ed.capacity}</strong> ({occPct}%)
                          </span>
                          <span className="font-semibold text-emerald-500">
                            {formatCurrencyAmount(ed.feeBase, currency)}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              occPct >= 95
                                ? 'bg-rose-500'
                                : occPct >= 75
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${occPct}%` }}
                          />
                        </div>
                        {waitCount > 0 && (
                          <p className="text-[11px] text-amber-500 font-medium font-mono tabular-nums">
                            {waitCount} en lista de espera
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Inspector 360° */}
              {selectedCampus && (
                <div className={`lg:col-span-8 rounded-2xl border p-5 space-y-5 ${cardSurface}`}>
                  {/* Inspector Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                    <div className="space-y-1 min-w-0">
                      <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedCls}`}>
                        <span className="font-mono tabular-nums">{selectedCampus.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedCampus.kind}</span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedCampus.modality}</span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedCampus.discipline}</span>
                      </div>
                      <h2 className="text-xl font-display font-bold text-balance">
                        {selectedCampus.title}
                      </h2>
                      <p className={`text-xs ${mutedCls}`}>
                        {selectedCampus.startDateISO} al {selectedCampus.endDateISO} · {selectedCampus.scheduleSummary} · Sede: {selectedCampus.venue}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={selectedCampus.status}
                        onChange={(e) => {
                          const next = e.target.value as CampusStatus;
                          updateCampus(selectedCampus.id, (prev) => ({ ...prev, status: next }));
                          showToast(`Estado actualizado a "${next}".`);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${inputCls}`}
                      >
                        {CAMPUS_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => openEditModal(selectedCampus)}
                        className="p-2 rounded-lg border border-slate-300 dark:border-white/15 hover:border-rose-500 cursor-pointer"
                        title="Editar Campus"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const txt = formatCampusWhatsAppSummary(selectedCampus, currency);
                          void navigator.clipboard?.writeText(txt);
                          showToast('Ficha resumida copiada para WhatsApp.');
                        }}
                        className="p-2 rounded-lg border border-slate-300 dark:border-white/15 hover:border-rose-500 cursor-pointer"
                        title="Copiar resumen WhatsApp"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openSmartQR({
                            code: selectedCampus.code,
                            type: 'athlete',
                            institutionId: activeInstitution.id,
                            targetId: selectedCampus.id,
                            title: `Acreditación ${selectedCampus.title}`,
                            subtitle: `${selectedCampus.startDateISO} al ${selectedCampus.endDateISO} · ${selectedCampus.venue}`,
                            metadata: {
                              Código: selectedCampus.code,
                              Disciplina: selectedCampus.discipline,
                              Cupos: `${getConfirmedCount(selectedCampus)}/${selectedCampus.capacity}`,
                              Arancel: formatCurrencyAmount(selectedCampus.feeBase, currency),
                            },
                          })
                        }
                        className="p-2 rounded-lg border border-slate-300 dark:border-white/15 hover:border-rose-500 cursor-pointer"
                        title="QR de Acreditación del Campus"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          exportCampusDossierCSV(selectedCampus, currency);
                          showToast('Padrón CSV del campus exportado.');
                        }}
                        className="p-2 rounded-lg border border-slate-300 dark:border-white/15 hover:border-rose-500 cursor-pointer"
                        title="Exportar Padrón CSV"
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          requestDoubleConfirm({
                            title: 'Eliminar Campus / Clínica',
                            description: `¿Confirmás eliminar "${selectedCampus.title}" y sus ${selectedCampus.registrations.length} registros asociados?`,
                            confirmLabel: 'Eliminar Campus',
                            onConfirm: () => {
                              setStore((prev) => ({
                                ...prev,
                                editions: prev.editions.filter((x) => x.id !== selectedCampus.id),
                              }));
                              logAudit('Eliminación Campus', 'campus_clinicas', selectedCampus.title);
                              showToast('Campus eliminado.');
                            },
                          });
                        }}
                        className="p-2 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Eliminar Campus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Inspector Sub-tabs */}
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-white/10 pb-3">
                    {(
                      [
                        { id: 'resumen', label: 'Resumen & Cupos' },
                        {
                          id: 'inscriptos',
                          label: `Inscriptos & Cobros (${getConfirmedCount(selectedCampus)}/${selectedCampus.capacity})`,
                        },
                        {
                          id: 'cronograma',
                          label: `Cronograma (${selectedCampus.schedule.length})`,
                        },
                        { id: 'evaluacion', label: 'Asistencia, Evaluación & Diplomas' },
                      ] as Array<{ id: InspectorTab; label: string }>
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setInspectorTab(st.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          inspectorTab === st.id
                            ? 'bg-rose-600 text-white'
                            : isDark
                            ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {/* SUB-TAB 1: RESUMEN & CUPOS */}
                  {inspectorTab === 'resumen' && (
                    <div className="space-y-5 text-xs">
                      {/* Quick Quota & Occupancy Control */}
                      <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold text-sm">Control Rápido de Cupos & Capacidad</p>
                            <p className={mutedCls}>
                              Confirmados: <strong className="font-mono tabular-nums">{getConfirmedCount(selectedCampus)}</strong> · Disponibles:{' '}
                              <strong className="font-mono tabular-nums text-emerald-500">{getAvailableSeats(selectedCampus)}</strong> · Lista de espera:{' '}
                              <strong className="font-mono tabular-nums text-amber-500">{getWaitlistCount(selectedCampus)}</strong>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuickSeatDelta(selectedCampus, -1)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 hover:border-rose-500 cursor-pointer"
                            >
                              -1 Baja
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickSeatDelta(selectedCampus, 1)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold hover:bg-emerald-500/25 cursor-pointer"
                            >
                              +1 Inscripto Rápido
                            </button>
                            <label className="flex items-center gap-1.5">
                              <span className={mutedCls}>Cupo máx:</span>
                              <input
                                type="number"
                                min={1}
                                max={500}
                                value={selectedCampus.capacity}
                                onChange={(e) => {
                                  const cap = Math.max(1, Number(e.target.value) || 1);
                                  updateCampus(selectedCampus.id, (prev) => ({
                                    ...prev,
                                    capacity: cap,
                                  }));
                                }}
                                className={`w-16 px-2 py-1 rounded-lg border font-mono tabular-nums text-center ${inputCls}`}
                              />
                            </label>
                          </div>
                        </div>

                        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-rose-500 transition-all"
                            style={{ width: `${getOccupancyPct(selectedCampus)}%` }}
                          />
                        </div>
                      </div>

                      {/* Aranceles & Finanzas del Campus */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className={`p-4 rounded-xl border space-y-2.5 ${subSurface}`}>
                          <p className="font-semibold text-sm flex items-center gap-2">
                            <Tag className="w-4 h-4 text-rose-500" />
                            <span>Estructura de Aranceles & Descuentos</span>
                          </p>
                          <div className="space-y-1.5 font-mono tabular-nums">
                            <div className="flex justify-between">
                              <span className={mutedCls}>Arancel General:</span>
                              <span className="font-semibold">{formatCurrencyAmount(selectedCampus.feeBase, currency)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={mutedCls}>Anticipado (hasta {selectedCampus.earlyBirdDeadlineISO}):</span>
                              <span className="font-semibold text-emerald-500">
                                {formatCurrencyAmount(selectedCampus.feeEarlyBird, currency)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className={mutedCls}>Bonificación Socios:</span>
                              <span>-{selectedCampus.feeMemberDiscountPct}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={mutedCls}>Bonificación Hermanos:</span>
                              <span>-{selectedCampus.feeSiblingDiscountPct}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={mutedCls}>Financiación:</span>
                              <span>
                                {selectedCampus.allowInstallments
                                  ? `Hasta ${selectedCampus.maxInstallments} cuotas`
                                  : 'Pago único'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className={`p-4 rounded-xl border space-y-2.5 ${subSurface}`}>
                          <p className="font-semibold text-sm flex items-center gap-2">
                            <Wallet className="w-4 h-4 text-emerald-500" />
                            <span>Estado Económico del Campus</span>
                          </p>
                          <div className="space-y-1.5 font-mono tabular-nums">
                            <div className="flex justify-between">
                              <span className={mutedCls}>Recaudado efectivo:</span>
                              <span className="font-semibold text-emerald-500">
                                {formatCurrencyAmount(getCollectedRevenue(selectedCampus), currency)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className={mutedCls}>Saldo por cobrar:</span>
                              <span className="font-semibold text-amber-500">
                                {formatCurrencyAmount(getPendingReceivable(selectedCampus), currency)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className={mutedCls}>Proyección confirmados:</span>
                              <span>{formatCurrencyAmount(getProjectedRevenue(selectedCampus), currency)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={mutedCls}>Egresos + Staff:</span>
                              <span className="text-rose-500">
                                {formatCurrencyAmount(getTotalExpenses(selectedCampus), currency)}
                              </span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200 dark:border-white/10 pt-1.5">
                              <span className="font-semibold">Resultado Neto:</span>
                              <span
                                className={`font-bold ${
                                  getCollectedRevenue(selectedCampus) - getTotalExpenses(selectedCampus) >= 0
                                    ? 'text-emerald-500'
                                    : 'text-rose-500'
                                }`}
                              >
                                {formatCurrencyAmount(
                                  getCollectedRevenue(selectedCampus) - getTotalExpenses(selectedCampus),
                                  currency
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Includes & Technical Overview */}
                      <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-sm">Incluye & Cobertura Operativa</span>
                          <span className={mutedCls}>
                            Coord.: {selectedCampus.coordinator} · Head Coach: {selectedCampus.headCoach}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(
                            [
                              { key: 'includesKit', label: 'Kit / Remera Oficial' },
                              { key: 'includesLunch', label: 'Almuerzo / Vianda' },
                              { key: 'includesVideoReport', label: 'Informe VideoLab' },
                              { key: 'includesMedicalInsurance', label: 'Seguro & Guardia Médica' },
                            ] as const
                          ).map((item) => {
                            const checked = selectedCampus[item.key];
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() =>
                                  updateCampus(selectedCampus.id, (prev) => ({
                                    ...prev,
                                    [item.key]: !prev[item.key],
                                  }))
                                }
                                className={`px-3 py-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                                  checked
                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500 font-medium'
                                    : 'border-slate-300 dark:border-white/10 opacity-70'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                        {selectedCampus.description && (
                          <p className={`text-xs leading-relaxed ${mutedCls}`}>
                            {selectedCampus.description}
                          </p>
                        )}
                      </div>

                      {/* Media Flyers & Gallery */}
                      <div className="space-y-3">
                        <MediaAttachmentUploader
                          attachments={campusMedia}
                          isDark={isDark}
                          label="Flyers, Cronograma Visual o Fotos del Campus"
                          onChange={(next) => {
                            setCampusMedia(next);
                            saveEntityMedia(`campus_${selectedCampus.id}`, next);
                          }}
                        />
                        {campusMedia.length > 0 && (
                          <MediaAttachmentGallery attachments={campusMedia} />
                        )}
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 2: INSCRIPTOS & COBROS */}
                  {inspectorTab === 'inscriptos' && (
                    <div className="space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(['Todos', 'Confirmado', 'Lista de Espera', 'Baja'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setSeatFilter(st)}
                              className={`px-3 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                                seatFilter === st
                                  ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                                  : isDark
                                  ? 'border-white/10 text-slate-300'
                                  : 'border-slate-300 text-slate-700'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={participantSearch}
                              onChange={(e) => setParticipantSearch(e.target.value)}
                              placeholder="Filtrar atleta o DNI..."
                              className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowEnrollPanel((v) => !v)}
                            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>{showEnrollPanel ? 'Cerrar Formulario' : 'Inscribir Deportista'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Enroll Form */}
                      {showEnrollPanel && enrollQuote && (
                        <form
                          onSubmit={handleEnrollParticipant}
                          className={`p-4 rounded-xl border space-y-3 ${subSurface}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-sm">
                              Nueva Inscripción ·{' '}
                              {getConfirmedCount(selectedCampus) >= selectedCampus.capacity ? (
                                <span className="text-amber-500">Cupo lleno (ingresa a Lista de Espera)</span>
                              ) : (
                                <span className="text-emerald-500">
                                  {getAvailableSeats(selectedCampus)} cupos disponibles
                                </span>
                              )}
                            </p>
                            {knownPeople.length > 0 && (
                              <select
                                value={selectedPersonPick}
                                onChange={(e) => {
                                  const id = e.target.value;
                                  setSelectedPersonPick(id);
                                  const p = knownPeople.find((x) => x.id === id);
                                  if (p) {
                                    setEnrollName(p.name);
                                    setEnrollCategory(p.category || 'Sub-14');
                                    setEnrollTier('Socio Club');
                                  }
                                }}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                              >
                                <option value="">Autocompletar desde Padrón Club...</option>
                                {knownPeople.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} ({p.category})
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              required
                              value={enrollName}
                              onChange={(e) => setEnrollName(e.target.value)}
                              placeholder="Nombre y Apellido del Deportista *"
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            />
                            <input
                              type="text"
                              value={enrollDni}
                              onChange={(e) => setEnrollDni(e.target.value)}
                              placeholder="DNI / Documento"
                              className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                            />
                            <select
                              value={enrollCategory}
                              onChange={(e) => setEnrollCategory(e.target.value)}
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            >
                              {categoryOptions.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={enrollGuardian}
                              onChange={(e) => setEnrollGuardian(e.target.value)}
                              placeholder="Padre / Tutor / Responsable"
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            />
                            <input
                              type="text"
                              value={enrollPhone}
                              onChange={(e) => setEnrollPhone(e.target.value)}
                              placeholder="Teléfono de contacto"
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            />
                            <select
                              value={enrollKitSize}
                              onChange={(e) => setEnrollKitSize(e.target.value as KitSize)}
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            >
                              {CAMPUS_KIT_SIZES.map((sz) => (
                                <option key={sz} value={sz}>
                                  Talle Kit: {sz}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                            <select
                              value={enrollTier}
                              onChange={(e) => setEnrollTier(e.target.value as CampusFeeTier)}
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            >
                              {CAMPUS_FEE_TIERS.map((t) => (
                                <option key={t} value={t}>
                                  Tarifa: {t}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={enrollPromoCode}
                              onChange={(e) => setEnrollPromoCode(e.target.value)}
                              placeholder="Código Promo (ej. EARLY15)"
                              className={`px-3 py-2 rounded-lg border font-mono uppercase ${inputCls}`}
                            />
                            <select
                              value={enrollInstallments}
                              onChange={(e) => setEnrollInstallments(Number(e.target.value))}
                              disabled={!selectedCampus.allowInstallments}
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            >
                              {Array.from(
                                { length: selectedCampus.allowInstallments ? selectedCampus.maxInstallments : 1 },
                                (_, i) => i + 1
                              ).map((n) => (
                                <option key={n} value={n}>
                                  {n} {n === 1 ? 'Pago' : 'Cuotas'}
                                </option>
                              ))}
                            </select>
                            <select
                              value={enrollMethod}
                              onChange={(e) => setEnrollMethod(e.target.value as CampusPaymentMethod)}
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            >
                              {CAMPUS_PAYMENT_METHODS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                            <select
                              value={enrollPaymentStatus}
                              onChange={(e) => setEnrollPaymentStatus(e.target.value as CampusPaymentStatus)}
                              className={`px-3 py-2 rounded-lg border ${inputCls}`}
                            >
                              <option value="Pagado">Cobro Total</option>
                              <option value="Señado / Parcial">Seña / 1ª Cuota</option>
                              <option value="Pendiente">Dejar Pendiente</option>
                            </select>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="flex flex-wrap items-center gap-4">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={enrollMedical}
                                  onChange={(e) => setEnrollMedical(e.target.checked)}
                                  className="accent-rose-500"
                                />
                                <span>Apto Médico al día</span>
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={enrollWaiver}
                                  onChange={(e) => setEnrollWaiver(e.target.checked)}
                                  className="accent-rose-500"
                                />
                                <span>Deslinde firmado</span>
                              </label>
                              <span className="font-mono tabular-nums font-semibold text-emerald-500">
                                Arancel Final: {formatCurrencyAmount(enrollQuote.finalFee, currency)}{' '}
                                {enrollQuote.installments > 1 &&
                                  `(${enrollQuote.installments}x ${formatCurrencyAmount(enrollQuote.perInstallment, currency)})`}
                              </span>
                            </div>

                            <button
                              type="submit"
                              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                            >
                              Confirmar Inscripción
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Participants Table */}
                      {filteredParticipants.length === 0 ? (
                        <div className={`p-8 rounded-xl border text-center ${subSurface}`}>
                          <p className="font-medium">No hay participantes registrados con este filtro.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.08]">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr
                                className={`border-b border-slate-200 dark:border-white/[0.08] text-[11px] font-semibold ${
                                  isDark ? 'bg-[#0B0E14] text-slate-400' : 'bg-slate-50 text-slate-600'
                                }`}
                              >
                                <th className="py-2.5 px-3">Deportista / Código</th>
                                <th className="py-2.5 px-3">Cupo & Tarifa</th>
                                <th className="py-2.5 px-3 text-right">Arancel / Cobrado</th>
                                <th className="py-2.5 px-3">Documentación & Kit</th>
                                <th className="py-2.5 px-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                              {filteredParticipants.map((r) => {
                                const debt = Math.max(0, r.appliedFee - r.paidAmount);
                                return (
                                  <tr
                                    key={r.id}
                                    className={isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}
                                  >
                                    <td className="py-2.5 px-3">
                                      <p className="font-semibold">{r.participantName}</p>
                                      <p className={`text-[11px] font-mono tabular-nums ${mutedCls}`}>
                                        {r.enrollmentCode} · DNI {r.dni} · {r.category}
                                      </p>
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <p
                                        className={`font-semibold ${
                                          r.seatStatus === 'Confirmado'
                                            ? 'text-emerald-500'
                                            : r.seatStatus === 'Lista de Espera'
                                            ? 'text-amber-500'
                                            : 'text-rose-500'
                                        }`}
                                      >
                                        {r.seatStatus}
                                      </p>
                                      <p className={`text-[11px] ${mutedCls}`}>
                                        {r.tier} {r.discountPct > 0 ? `(-${r.discountPct}%)` : ''}
                                      </p>
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                      <p className="font-semibold">
                                        {formatCurrencyAmount(r.paidAmount, currency)} /{' '}
                                        {formatCurrencyAmount(r.appliedFee, currency)}
                                      </p>
                                      <p
                                        className={`text-[11px] ${
                                          r.paymentStatus === 'Pagado' || r.paymentStatus === 'Becado 100%'
                                            ? 'text-emerald-500'
                                            : r.paymentStatus === 'Señado / Parcial'
                                            ? 'text-amber-500'
                                            : 'text-rose-500'
                                        }`}
                                      >
                                        {r.paymentStatus} · Cuotas {r.installmentsPaid}/{r.installmentsTotal}
                                      </p>
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleUpdateRegistration(selectedCampus.id, r.id, {
                                              medicalCleared: !r.medicalCleared,
                                            })
                                          }
                                          className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                                            r.medicalCleared
                                              ? 'border-emerald-500/30 text-emerald-500'
                                              : 'border-rose-500/30 text-rose-500'
                                          }`}
                                        >
                                          Apto: {r.medicalCleared ? 'OK' : 'Falta'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleUpdateRegistration(selectedCampus.id, r.id, {
                                              waiverSigned: !r.waiverSigned,
                                            })
                                          }
                                          className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                                            r.waiverSigned
                                              ? 'border-emerald-500/30 text-emerald-500'
                                              : 'border-amber-500/30 text-amber-500'
                                          }`}
                                        >
                                          Deslinde: {r.waiverSigned ? 'OK' : 'Pend.'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleUpdateRegistration(selectedCampus.id, r.id, {
                                              kitDelivered: !r.kitDelivered,
                                            })
                                          }
                                          className={`px-2 py-0.5 rounded border text-[11px] font-mono cursor-pointer ${
                                            r.kitDelivered
                                              ? 'border-sky-500/30 text-sky-500'
                                              : 'border-slate-300 dark:border-white/15 opacity-75'
                                          }`}
                                        >
                                          Kit {r.kitSize}: {r.kitDelivered ? 'Entregado' : 'Pend.'}
                                        </button>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-right">
                                      <div className="flex items-center justify-end gap-1.5">
                                        {r.seatStatus === 'Lista de Espera' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handlePromoteWaitlist(
                                                selectedCampus.id,
                                                r.id,
                                                getAvailableSeats(selectedCampus) === 0
                                              )
                                            }
                                            className="px-2 py-1 rounded bg-amber-500/15 text-amber-500 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                                          >
                                            {getAvailableSeats(selectedCampus) > 0
                                              ? 'Promover'
                                              : '+1 Cupo y Promover'}
                                          </button>
                                        )}
                                        {debt > 0 && r.seatStatus === 'Confirmado' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRegisterPayment(selectedCampus.id, r.id, false)
                                            }
                                            className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                                          >
                                            + Cobrar
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openSmartQR({
                                              code: r.enrollmentCode,
                                              type: 'athlete',
                                              institutionId: activeInstitution.id,
                                              targetId: r.id,
                                              title: `${r.participantName} · ${selectedCampus.title}`,
                                              subtitle: `Inscripción ${r.enrollmentCode} · ${r.seatStatus}`,
                                              metadata: {
                                                Campus: selectedCampus.code,
                                                Categoría: r.category,
                                                Pago: `${r.paymentStatus} (${formatCurrencyAmount(r.paidAmount, currency)})`,
                                                Apto: r.medicalCleared ? 'Vigente' : 'Pendiente',
                                              },
                                            })
                                          }
                                          className="p-1.5 rounded border border-slate-300 dark:border-white/15 cursor-pointer"
                                          title="Credencial QR"
                                        >
                                          <QrCode className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleUpdateRegistration(selectedCampus.id, r.id, {
                                              seatStatus: r.seatStatus === 'Baja' ? 'Confirmado' : 'Baja',
                                            })
                                          }
                                          className="px-2 py-1 rounded border border-slate-300 dark:border-white/15 text-[11px] cursor-pointer"
                                        >
                                          {r.seatStatus === 'Baja' ? 'Reactivar' : 'Baja'}
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 3: CRONOGRAMA & ESTACIONES */}
                  {inspectorTab === 'cronograma' && (
                    <div className="space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setScheduleDayFilter('all')}
                            className={`px-3 py-1.5 rounded-xl border cursor-pointer transition-colors ${
                              scheduleDayFilter === 'all'
                                ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                                : 'border-slate-300 dark:border-white/15'
                            }`}
                          >
                            Todas las jornadas ({campusDays.length})
                          </button>
                          {campusDays.map((dayISO, idx) => (
                            <button
                              key={dayISO}
                              type="button"
                              onClick={() => setScheduleDayFilter(idx + 1)}
                              className={`px-3 py-1.5 rounded-xl border font-mono tabular-nums cursor-pointer transition-colors ${
                                scheduleDayFilter === idx + 1
                                  ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                                  : 'border-slate-300 dark:border-white/15'
                              }`}
                            >
                              Día {idx + 1} · {dayISO.slice(5)}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigateWithContext({
                                targetModuleId: 'entrenamientos',
                                action: 'create_workout',
                              })
                            }
                            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 hover:border-rose-500 cursor-pointer"
                          >
                            Abrir Entrenamientos
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo('videolab')}
                            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 hover:border-rose-500 cursor-pointer"
                          >
                            VideoLab
                          </button>
                        </div>
                      </div>

                      {/* Add Schedule Slot Form */}
                      <form
                        onSubmit={handleAddScheduleSlot}
                        className={`p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-6 gap-2.5 ${subSurface}`}
                      >
                        <select
                          value={slotDay}
                          onChange={(e) => setSlotDay(Number(e.target.value))}
                          className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                        >
                          {campusDays.map((d, idx) => (
                            <option key={d} value={idx + 1}>
                              Día {idx + 1} ({d.slice(5)})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={slotTime}
                          onChange={(e) => setSlotTime(e.target.value)}
                          placeholder="09:00 - 11:00"
                          className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                        />
                        <input
                          type="text"
                          required
                          value={slotTitle}
                          onChange={(e) => setSlotTitle(e.target.value)}
                          placeholder="Bloque técnico / actividad *"
                          className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputCls}`}
                        />
                        <select
                          value={slotArea}
                          onChange={(e) => setSlotArea(e.target.value as CampusSessionArea)}
                          className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                        >
                          {CAMPUS_SESSION_AREAS.map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                        >
                          + Bloque
                        </button>
                        <input
                          type="text"
                          value={slotZone}
                          onChange={(e) => setSlotZone(e.target.value)}
                          placeholder="Cancha / Zona"
                          className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputCls}`}
                        />
                        <input
                          type="text"
                          value={slotCoach}
                          onChange={(e) => setSlotCoach(e.target.value)}
                          placeholder="Entrenador responsable"
                          className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputCls}`}
                        />
                        <input
                          type="text"
                          value={slotGroup}
                          onChange={(e) => setSlotGroup(e.target.value)}
                          placeholder="Grupo / Categoría"
                          className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputCls}`}
                        />
                      </form>

                      {/* Schedule List */}
                      <div className="space-y-2">
                        {selectedCampus.schedule
                          .filter(
                            (s) => scheduleDayFilter === 'all' || s.dayNumber === scheduleDayFilter
                          )
                          .map((slot) => (
                            <div
                              key={slot.id}
                              className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${subSurface}`}
                            >
                              <div className="flex items-start gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCampus(selectedCampus.id, (prev) => ({
                                      ...prev,
                                      schedule: prev.schedule.map((x) =>
                                        x.id === slot.id ? { ...x, completed: !x.completed } : x
                                      ),
                                    }))
                                  }
                                  className={`mt-0.5 p-1 rounded border cursor-pointer ${
                                    slot.completed
                                      ? 'border-emerald-500 text-emerald-500 bg-emerald-500/10'
                                      : 'border-slate-300 dark:border-white/20 text-slate-400'
                                  }`}
                                  title="Marcar completado"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                                <div>
                                  <div className={`flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums ${mutedCls}`}>
                                    <span>Día {slot.dayNumber}</span>
                                    <span>·</span>
                                    <span>{slot.timeRange}</span>
                                    <span>·</span>
                                    <span>{slot.area}</span>
                                    <span>·</span>
                                    <span>{slot.zone}</span>
                                  </div>
                                  <p
                                    className={`font-semibold text-sm mt-0.5 ${
                                      slot.completed ? 'line-through opacity-60' : ''
                                    }`}
                                  >
                                    {slot.title}
                                  </p>
                                  <p className={`text-[11px] ${mutedCls}`}>
                                    Resp.: {slot.coachName} · Grupo: {slot.groupTag}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  updateCampus(selectedCampus.id, (prev) => ({
                                    ...prev,
                                    schedule: prev.schedule.filter((x) => x.id !== slot.id),
                                  }))
                                }
                                className="p-1.5 rounded border border-slate-300 dark:border-white/15 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 4: ASISTENCIA, EVALUACIÓN & DIPLOMAS */}
                  {inspectorTab === 'evaluacion' && (
                    <div className="space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={mutedCls}>
                          Registrá asistencia por jornada, calificación técnica (1–10), devolución del cuerpo técnico y emití diplomas institucionales.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            updateCampus(selectedCampus.id, (prev) => ({
                              ...prev,
                              registrations: prev.registrations.map((r) =>
                                r.seatStatus === 'Confirmado'
                                  ? { ...r, certificateIssued: true }
                                  : r
                              ),
                            }));
                            showToast('Certificados habilitados para todos los inscriptos confirmados.');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-500 font-semibold cursor-pointer"
                        >
                          Habilitar Diplomas a Confirmados
                        </button>
                      </div>

                      <div className="space-y-3">
                        {selectedCampus.registrations
                          .filter((r) => r.seatStatus === 'Confirmado')
                          .map((r) => (
                            <div
                              key={r.id}
                              className={`p-4 rounded-xl border space-y-3 ${subSurface}`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <p className="font-semibold text-sm">{r.participantName}</p>
                                  <p className={`text-[11px] font-mono tabular-nums ${mutedCls}`}>
                                    {r.enrollmentCode} · {r.category} · Asistencia: {r.checkedInDays.length}/
                                    {campusDays.length} días
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <label className="flex items-center gap-1.5">
                                    <span className={mutedCls}>Nota Técnica:</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={10}
                                      step={0.1}
                                      value={r.technicalRating}
                                      onChange={(e) =>
                                        handleUpdateRegistration(selectedCampus.id, r.id, {
                                          technicalRating: Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                                        })
                                      }
                                      className={`w-16 px-2 py-1 rounded-lg border font-mono tabular-nums text-center ${inputCls}`}
                                    />
                                  </label>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleUpdateRegistration(selectedCampus.id, r.id, {
                                        certificateIssued: true,
                                      });
                                      setDiplomaContext({
                                        edition: selectedCampus,
                                        registration: { ...r, certificateIssued: true },
                                      });
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                                  >
                                    <Award className="w-3.5 h-3.5" />
                                    <span>{r.certificateIssued ? 'Ver Diploma' : 'Emitir Diploma'}</span>
                                  </button>
                                </div>
                              </div>

                              {/* Daily Check-In Toggles */}
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`text-[11px] ${mutedCls}`}>Asistencia diaria:</span>
                                {campusDays.map((dayISO, idx) => {
                                  const present = r.checkedInDays.includes(dayISO);
                                  return (
                                    <button
                                      key={dayISO}
                                      type="button"
                                      onClick={() => {
                                        const nextDays = present
                                          ? r.checkedInDays.filter((d) => d !== dayISO)
                                          : [...r.checkedInDays, dayISO];
                                        handleUpdateRegistration(selectedCampus.id, r.id, {
                                          checkedInDays: nextDays,
                                        });
                                      }}
                                      className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] cursor-pointer ${
                                        present
                                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500 font-semibold'
                                          : 'border-slate-300 dark:border-white/15 opacity-75'
                                      }`}
                                    >
                                      Día {idx + 1} ({dayISO.slice(5)}) {present ? '✓' : ''}
                                    </button>
                                  );
                                })}
                              </div>

                              <input
                                type="text"
                                value={r.coachFeedback}
                                onChange={(e) =>
                                  handleUpdateRegistration(selectedCampus.id, r.id, {
                                    coachFeedback: e.target.value,
                                  })
                                }
                                placeholder="Observación técnica o recomendación para el deportista / familia..."
                                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
                              />
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CUPOS & LISTA DE ESPERA */}
      {mainTab === 'quotas' && (
        <div className="space-y-5 text-xs">
          {/* Chart */}
          <div className={`p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-rose-500" />
                  <span>Mapa de Capacidad, Disponibilidad & Lista de Espera</span>
                </h2>
                <p className={mutedCls}>
                  Comparativa en tiempo real de plazas confirmadas, cupos libres y demanda en espera por edición.
                </p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quotaChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="name" stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                  <YAxis stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Confirmados" stackId="a" fill="#2E8B6D" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Disponibles" stackId="a" fill="#5A9BE2" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Espera" fill="#C68A32" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Waitlist Promotion Queue */}
            <div className={`lg:col-span-7 p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-display font-bold flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-amber-500" />
                  <span>Cola de Promoción — Lista de Espera ({waitlistQueue.length})</span>
                </h3>
              </div>

              {waitlistQueue.length === 0 ? (
                <div className={`p-6 rounded-xl border text-center ${subSurface}`}>
                  <p className="font-medium">No hay deportistas en lista de espera actualmente.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {waitlistQueue.map(({ edition, reg, seatsFree }) => (
                    <div
                      key={reg.id}
                      className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${subSurface}`}
                    >
                      <div>
                        <p className="font-semibold text-sm">{reg.participantName}</p>
                        <p className={`text-[11px] font-mono tabular-nums ${mutedCls}`}>
                          {edition.code} · {edition.title} · Cat. {reg.category} · Tel: {reg.guardianPhone}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            seatsFree > 0 ? 'text-emerald-500' : 'text-amber-500'
                          }`}
                        >
                          {seatsFree > 0 ? `${seatsFree} cupo(s) libre(s)` : 'Cupo completo'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePromoteWaitlist(edition.id, reg.id, seatsFree === 0)}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          {seatsFree > 0 ? 'Promover al Cupo' : '+1 Cupo y Promover'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Kit Sizes Tally Matrix */}
            <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-500" />
                <span>Curva de Talles de Kits por Campus</span>
              </h3>
              <div className="space-y-3">
                {store.editions.map((ed) => {
                  const tally = getKitSizeTally(ed);
                  const totalConfirmed = getConfirmedCount(ed);
                  const delivered = ed.registrations.filter(
                    (r) => r.seatStatus === 'Confirmado' && r.kitDelivered
                  ).length;
                  return (
                    <div key={ed.id} className={`p-3.5 rounded-xl border space-y-2 ${subSurface}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold truncate">{ed.title}</span>
                        <span className={`font-mono tabular-nums text-[11px] ${mutedCls}`}>
                          {delivered}/{totalConfirmed} entregados
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5 text-center font-mono tabular-nums">
                        {CAMPUS_KIT_SIZES.map((sz) => (
                          <div
                            key={sz}
                            className={`p-1.5 rounded-lg border ${
                              isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className={`text-[10px] ${mutedCls}`}>{sz}</div>
                            <div className="font-bold text-xs">{tally[sz]}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ARANCELES, BECAS & CAJA */}
      {mainTab === 'fees' && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Fee & Installments Simulator */}
            <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
              <h2 className="text-base font-display font-bold flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-rose-500" />
                <span>Simulador de Aranceles, Cuotas & Becas</span>
              </h2>

              <div className="space-y-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Campus / Clínica</label>
                  <select
                    value={simCampus?.id || ''}
                    onChange={(e) => setSimCampusId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  >
                    {store.editions.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.code} · {ed.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={`block mb-1 ${mutedCls}`}>Categoría de Tarifa</label>
                    <select
                      value={simTier}
                      onChange={(e) => setSimTier(e.target.value as CampusFeeTier)}
                      className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                    >
                      {CAMPUS_FEE_TIERS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`block mb-1 ${mutedCls}`}>Plan de Cuotas</label>
                    <select
                      value={simInstallments}
                      onChange={(e) => setSimInstallments(Number(e.target.value))}
                      className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                    >
                      {[1, 2, 3, 4, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Pago Contado' : 'Cuotas'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Código Promocional / Beca (opcional)</label>
                  <input
                    type="text"
                    value={simPromoCode}
                    onChange={(e) => setSimPromoCode(e.target.value)}
                    placeholder="Ej. EARLY15, SOCIO15, HERMANOS25, BECA50"
                    className={`w-full px-3 py-2 rounded-lg border font-mono uppercase ${inputCls}`}
                  />
                </div>
              </div>

              {simCampus && simQuote && (
                <div className={`p-4 rounded-xl border space-y-2 font-mono tabular-nums ${subSurface}`}>
                  <div className="flex justify-between">
                    <span className={mutedCls}>Arancel base ({simTier}):</span>
                    <span>{formatCurrencyAmount(simQuote.baseFee, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedCls}>Descuento aplicado:</span>
                    <span className="text-emerald-500">-{simQuote.discountPct}%</span>
                  </div>
                  {simQuote.fixedDiscount > 0 && (
                    <div className="flex justify-between">
                      <span className={mutedCls}>Bonificación fija:</span>
                      <span className="text-emerald-500">
                        -{formatCurrencyAmount(simQuote.fixedDiscount, currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 dark:border-white/10 pt-2 text-sm font-bold">
                    <span>Total Final:</span>
                    <span className="text-rose-500">{formatCurrencyAmount(simQuote.finalFee, currency)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className={mutedCls}>Plan seleccionado ({simQuote.installments} cuotas):</span>
                    <span className="font-semibold">
                      {simQuote.installments}x {formatCurrencyAmount(simQuote.perInstallment, currency)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const txt = `Presupuesto ${simCampus.title}: Tarifa ${simTier} · Total ${formatCurrencyAmount(
                        simQuote.finalFee,
                        currency
                      )} (${simQuote.installments} cuotas de ${formatCurrencyAmount(
                        simQuote.perInstallment,
                        currency
                      )})`;
                      void navigator.clipboard?.writeText(txt);
                      showToast('Cotización de arancel copiada al portapapeles.');
                    }}
                    className="w-full mt-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 font-sans font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Cotización</span>
                  </button>
                </div>
              )}
            </div>

            {/* Promo Rules & Scholarships Manager */}
            <div className={`lg:col-span-7 p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Reglas de Descuento, Becas & Códigos Promocionales</span>
              </h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newPromoCode.trim() || !newPromoName.trim()) return;
                  const rule: CampusPromoRule = {
                    id: `prm_${Date.now()}`,
                    code: newPromoCode.trim().toUpperCase(),
                    name: newPromoName.trim(),
                    discountPct: Math.min(100, Math.max(0, Number(newPromoPct) || 0)),
                    fixedDiscount: Math.max(0, Number(newPromoFixed) || 0),
                    condition: newPromoCond.trim() || 'Aprobado por Administración',
                    active: true,
                    maxUses: 50,
                  };
                  setStore((prev) => ({
                    ...prev,
                    promoRules: [rule, ...prev.promoRules],
                  }));
                  setNewPromoCode('');
                  setNewPromoName('');
                  setNewPromoCond('');
                  showToast(`Regla ${rule.code} agregada al tarifario.`);
                }}
                className={`p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-6 gap-2 ${subSurface}`}
              >
                <input
                  type="text"
                  required
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value)}
                  placeholder="CÓDIGO *"
                  className={`px-2.5 py-2 rounded-lg border font-mono uppercase ${inputCls}`}
                />
                <input
                  type="text"
                  required
                  value={newPromoName}
                  onChange={(e) => setNewPromoName(e.target.value)}
                  placeholder="Nombre beneficio *"
                  className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputCls}`}
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newPromoPct}
                  onChange={(e) => setNewPromoPct(Number(e.target.value))}
                  placeholder="% Desc."
                  className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                />
                <input
                  type="number"
                  min={0}
                  value={newPromoFixed}
                  onChange={(e) => setNewPromoFixed(Number(e.target.value))}
                  placeholder={`Fijo ${currency}`}
                  className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  + Regla
                </button>
              </form>

              <div className="space-y-2">
                {store.promoRules.map((rule) => (
                  <div
                    key={rule.id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${subSurface}`}
                  >
                    <div>
                      <p className="font-semibold">
                        <span className="font-mono text-rose-500">{rule.code}</span> · {rule.name}
                      </p>
                      <p className={`text-[11px] ${mutedCls}`}>{rule.condition}</p>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-semibold text-emerald-500">
                        {rule.discountPct > 0 ? `-${rule.discountPct}%` : ''}{' '}
                        {rule.fixedDiscount > 0 ? `-${formatCurrencyAmount(rule.fixedDiscount, currency)}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setStore((prev) => ({
                            ...prev,
                            promoRules: prev.promoRules.map((p) =>
                              p.id === rule.id ? { ...p, active: !p.active } : p
                            ),
                          }))
                        }
                        className={`px-2.5 py-1 rounded border text-[11px] font-sans cursor-pointer ${
                          rule.active
                            ? 'border-emerald-500/40 text-emerald-500'
                            : 'border-slate-300 dark:border-white/15 opacity-60'
                        }`}
                      >
                        {rule.active ? 'Activa' : 'Pausada'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Financial Chart + Debt Collection Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-3 ${cardSurface}`}>
              <h3 className="text-sm font-display font-bold">Ingresos vs Saldos & Egresos por Campus</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={financeChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                    <XAxis dataKey="name" stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                    <YAxis stroke={isDark ? '#94a3b8' : '#64748b'} fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Recaudado" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Pendiente" fill="#C68A32" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Egresos" fill="#C83246" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`lg:col-span-7 p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-display font-bold">Libro de Cobranzas & Saldos Pendientes</h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDebtFilter('pendientes')}
                    className={`px-3 py-1.5 rounded-xl border cursor-pointer transition-colors ${
                      debtFilter === 'pendientes'
                        ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                        : 'border-slate-300 dark:border-white/15'
                    }`}
                  >
                    Solo con Saldo ({allLedgerRows.filter((x) => x.remaining > 0).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDebtFilter('todos')}
                    className={`px-3 py-1.5 rounded-xl border cursor-pointer transition-colors ${
                      debtFilter === 'todos'
                        ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                        : 'border-slate-300 dark:border-white/15'
                    }`}
                  >
                    Todos
                  </button>
                </div>
              </div>

              {allLedgerRows.length === 0 ? (
                <div className={`p-6 rounded-xl border text-center ${subSurface}`}>
                  <p className="font-medium">No hay saldos pendientes por cobrar.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.08] max-h-72">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr
                        className={`border-b border-slate-200 dark:border-white/[0.08] text-[11px] font-semibold ${
                          isDark ? 'bg-[#0B0E14] text-slate-400' : 'bg-slate-50 text-slate-600'
                        }`}
                      >
                        <th className="py-2 px-3">Deportista / Campus</th>
                        <th className="py-2 px-3 text-right">Cobrado / Total</th>
                        <th className="py-2 px-3 text-right">Saldo</th>
                        <th className="py-2 px-3 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                      {allLedgerRows.map(({ edition, reg, remaining }) => (
                        <tr key={reg.id}>
                          <td className="py-2 px-3">
                            <p className="font-semibold">{reg.participantName}</p>
                            <p className={`text-[11px] ${mutedCls}`}>
                              {edition.code} · {reg.paymentMethod} · Cuotas {reg.installmentsPaid}/{reg.installmentsTotal}
                            </p>
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatCurrencyAmount(reg.paidAmount, currency)} /{' '}
                            {formatCurrencyAmount(reg.appliedFee, currency)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-amber-500">
                            {formatCurrencyAmount(remaining, currency)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {remaining > 0 ? (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleRegisterPayment(edition.id, reg.id, false)}
                                  className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold text-[11px] cursor-pointer"
                                >
                                  Cuota
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRegisterPayment(edition.id, reg.id, true)}
                                  className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[11px] cursor-pointer transition-colors"
                                >
                                  Saldar
                                </button>
                              </div>
                            ) : (
                              <span className="text-emerald-500 font-semibold">Saldado</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STAFF & LOGÍSTICA */}
      {mainTab === 'staff' && activeStaffCampus && (
        <div className="space-y-5 text-xs">
          <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
            <div className="flex items-center gap-3">
              <span className="font-semibold">Campus seleccionado:</span>
              <select
                value={activeStaffCampus.id}
                onChange={(e) => setStaffCampusId(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {store.editions.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.code} · {ed.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="font-mono tabular-nums flex items-center gap-4">
              <span>
                Presupuesto Tope: <strong>{formatCurrencyAmount(activeStaffCampus.budgetCap, currency)}</strong>
              </span>
              <span>
                Ejecutado (Staff + Gastos):{' '}
                <strong
                  className={
                    getTotalExpenses(activeStaffCampus) > activeStaffCampus.budgetCap
                      ? 'text-rose-500'
                      : 'text-emerald-500'
                  }
                >
                  {formatCurrencyAmount(getTotalExpenses(activeStaffCampus), currency)}
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Staff Assignment */}
            <div className={`p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-rose-500" />
                <span>Cuerpo Técnico & Honorarios del Campus ({activeStaffCampus.staff.length})</span>
              </h3>

              <form onSubmit={handleAddStaff} className={`p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-2 gap-2 ${subSurface}`}>
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="Nombre del docente / staff *"
                  className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                />
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as CampusStaffRole)}
                  className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                >
                  {CAMPUS_STAFF_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newStaffGroup}
                  onChange={(e) => setNewStaffGroup(e.target.value)}
                  placeholder="Grupo / Estación asignada"
                  className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    value={newStaffFee}
                    onChange={(e) => setNewStaffFee(Number(e.target.value))}
                    placeholder={`Honorario ${currency}`}
                    className={`w-full px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold shrink-0 cursor-pointer transition-colors"
                  >
                    + Asignar
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {activeStaffCampus.staff.map((st) => (
                  <div
                    key={st.id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${subSurface}`}
                  >
                    <div>
                      <p className="font-semibold">{st.name}</p>
                      <p className={`text-[11px] ${mutedCls}`}>
                        {st.role} · Grupo: {st.assignedGroup}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-semibold">{formatCurrencyAmount(st.feeAmount, currency)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCampus(activeStaffCampus.id, (prev) => ({
                            ...prev,
                            staff: prev.staff.map((x) =>
                              x.id === st.id ? { ...x, feePaid: !x.feePaid } : x
                            ),
                          }))
                        }
                        className={`px-2.5 py-1 rounded border text-[11px] font-sans cursor-pointer ${
                          st.feePaid
                            ? 'border-emerald-500/40 text-emerald-500'
                            : 'border-amber-500/40 text-amber-500'
                        }`}
                      >
                        {st.feePaid ? 'Pagado' : 'Pendiente'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCampus(activeStaffCampus.id, (prev) => ({
                            ...prev,
                            staff: prev.staff.filter((x) => x.id !== st.id),
                          }))
                        }
                        className="p-1.5 rounded border border-slate-300 dark:border-white/15 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Operational Expenses */}
            <div className={`p-5 rounded-2xl border space-y-4 ${cardSurface}`}>
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <Wallet className="w-4 h-4 text-sky-500" />
                <span>Gastos Operativos & Logística ({activeStaffCampus.expenses.length})</span>
              </h3>

              <form onSubmit={handleAddExpense} className={`p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-2 ${subSurface}`}>
                <input
                  type="text"
                  required
                  value={newExpConcept}
                  onChange={(e) => setNewExpConcept(e.target.value)}
                  placeholder="Concepto del gasto *"
                  className={`sm:col-span-3 px-2.5 py-2 rounded-lg border ${inputCls}`}
                />
                <select
                  value={newExpCategory}
                  onChange={(e) => setNewExpCategory(e.target.value as CampusExpenseCategory)}
                  className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                >
                  {CAMPUS_EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={newExpAmount}
                  onChange={(e) => setNewExpAmount(Number(e.target.value))}
                  className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  + Registrar Gasto
                </button>
              </form>

              <div className="space-y-2">
                {activeStaffCampus.expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${subSurface}`}
                  >
                    <div>
                      <p className="font-semibold">{exp.concept}</p>
                      <p className={`text-[11px] ${mutedCls}`}>
                        {exp.category} · {exp.dateISO}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-semibold">{formatCurrencyAmount(exp.amount, currency)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCampus(activeStaffCampus.id, (prev) => ({
                            ...prev,
                            expenses: prev.expenses.map((x) =>
                              x.id === exp.id ? { ...x, paid: !x.paid } : x
                            ),
                          }))
                        }
                        className={`px-2.5 py-1 rounded border text-[11px] font-sans cursor-pointer ${
                          exp.paid
                            ? 'border-emerald-500/40 text-emerald-500'
                            : 'border-amber-500/40 text-amber-500'
                        }`}
                      >
                        {exp.paid ? 'Abonado' : 'Pendiente'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCampus(activeStaffCampus.id, (prev) => ({
                            ...prev,
                            expenses: prev.expenses.filter((x) => x.id !== exp.id),
                          }))
                        }
                        className="p-1.5 rounded border border-slate-300 dark:border-white/15 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Stage7CapabilityWorkbench
            lockedCapabilityCodes={[
              'AX-07-023',
              'AX-07-024',
              'AX-07-026',
              'AX-07-030',
              'AX-07-074',
              'AX-07-075',
              'AX-07-076',
            ]}
            showAuditMatrix={false}
            compactMode={true}
            title="Menú de Concentración, Campus Multi-Día y Logística Alimentaria por Edad"
            subtitle="Planificación alimentaria de campus de varios días, sedes/hoteles, consentimiento de menores y restricciones operativas."
          />
          <Stage12CapabilityWorkbench
            lockedCapabilityCodes={['AX-12-014', 'AX-12-016', 'AX-12-020', 'AX-12-091', 'AX-12-092', 'AX-12-094', 'AX-12-095']}
            showAuditMatrix={false}
            compactMode={true}
            title="Gestión de Cohortes, Becas, Cupos y Rentabilidad de Campus y Cursos"
            subtitle="Lista de espera, becas, cierre por cupo, aranceles, costos docentes y margen operativo por edición."
          />
          <Stage20CapabilityWorkbench
            defaultCategoryIds={['20.1']}
            lockedCapabilityCodes={['AX-20-001', 'AX-20-002', 'AX-20-005', 'AX-20-006', 'AX-20-008', 'AX-20-009', 'AX-20-010', 'AX-20-091']}
            showAuditMatrix={false}
            compactMode={true}
            title="Colonias, Turnos de Campamento, Vacantes e Historial de Temporadas"
            subtitle="Ficha por turno, conformación de grupos por autonomía, preferencias, alergias autorizadas, documentación previa, vacantes y evaluación de coordinadores."
          />
        </div>
      )}

      {/* TAB 5: PLANTILLAS DE CAMPUS */}
      {mainTab === 'templates' && (
        <div className="space-y-4">
          <CrimsonSectionBanner
            title="Plantillas Listas de Campus & Clínicas"
            subtitle="Despliega un campus completo con cupos, cronograma base y roles técnicos preconfigurados"
            icon={<Award className="w-5 h-5" />}
            helpId="campus_clinicas.tab_templates"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {CAMPUS_BLUEPRINTS.map((bp, idx) => {
              const visual = resolveSportCardVisual(`${bp.title} ${bp.kind}`, undefined, idx);
              return (
                <NeonArenaCard
                  key={bp.id}
                  title={bp.title}
                  subtitle={bp.summary}
                  eyebrow={`${bp.kind} · ${bp.durationDays} DÍAS`}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={() => void handleCreateFromBlueprint(bp)}
                  metrics={[
                    { label: 'Duración', value: `${bp.durationDays} días` },
                    { label: 'Cupo Sug.', value: bp.defaultCapacity },
                    { label: 'Arancel Base', value: formatCurrencyAmount(bp.defaultFeeBase, currency), highlight: true },
                  ]}
                  footerSlot={
                    <div className="px-3.5 py-2.5 border-t border-[var(--sp-border)] space-y-1 text-[11px] text-[var(--sp-text-soft)]">
                      <p className="truncate"><strong className="text-[var(--sp-text)]">Staff:</strong> {bp.staffRoles.join(' · ')}</p>
                      <p className="text-rose-500 font-semibold">{bp.sampleSlots.length} sesiones modelo · Clic para desplegar</p>
                    </div>
                  }
                />
              );
            })}
          </div>
        </div>
      )}

      {/* CREATE / EDIT CAMPUS MODAL */}
      {showCampusModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-5 text-xs ${cardSurface}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h3 className="text-lg font-display font-bold">
                {campusForm.editingId ? 'Editar Campus / Clínica' : 'Nuevo Campus Intensivo / Clínica'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCampusModal(false)}
                className="p-1.5 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveCampusForm(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className={`block mb-1 ${mutedCls}`}>Nombre del Campus o Clínica *</label>
                  <input
                    type="text"
                    required
                    value={campusForm.title}
                    onChange={(e) => setCampusForm({ ...campusForm, title: e.target.value })}
                    placeholder="Ej. Campus Verano Alto Rendimiento 2027"
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Código</label>
                  <input
                    type="text"
                    value={campusForm.code}
                    onChange={(e) => setCampusForm({ ...campusForm, code: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Tipo</label>
                  <select
                    value={campusForm.kind}
                    onChange={(e) => setCampusForm({ ...campusForm, kind: e.target.value as CampusKind })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  >
                    {CAMPUS_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Modalidad</label>
                  <select
                    value={campusForm.modality}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, modality: e.target.value as CampusModality })
                    }
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  >
                    {CAMPUS_MODALITIES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Disciplina</label>
                  <select
                    value={campusForm.discipline}
                    onChange={(e) => setCampusForm({ ...campusForm, discipline: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  >
                    {disciplineOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Fecha Inicio</label>
                  <input
                    type="date"
                    value={campusForm.startDateISO}
                    onChange={(e) => setCampusForm({ ...campusForm, startDateISO: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Fecha Cierre</label>
                  <input
                    type="date"
                    value={campusForm.endDateISO}
                    onChange={(e) => setCampusForm({ ...campusForm, endDateISO: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Horario</label>
                  <input
                    type="text"
                    value={campusForm.scheduleSummary}
                    onChange={(e) => setCampusForm({ ...campusForm, scheduleSummary: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Sede / Predio</label>
                  <input
                    type="text"
                    value={campusForm.venue}
                    onChange={(e) => setCampusForm({ ...campusForm, venue: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Cupo Máximo</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={campusForm.capacity}
                    onChange={(e) => setCampusForm({ ...campusForm, capacity: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Límite Espera</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={campusForm.waitlistLimit}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, waitlistLimit: Number(e.target.value) })
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Arancel General ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={campusForm.feeBase}
                    onChange={(e) => setCampusForm({ ...campusForm, feeBase: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Anticipado ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={campusForm.feeEarlyBird}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, feeEarlyBird: Number(e.target.value) })
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Dto. Socios (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={campusForm.feeMemberDiscountPct}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, feeMemberDiscountPct: Number(e.target.value) })
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Dto. Hermanos (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={campusForm.feeSiblingDiscountPct}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, feeSiblingDiscountPct: Number(e.target.value) })
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Máx. Cuotas</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={campusForm.maxInstallments}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, maxInstallments: Number(e.target.value) })
                    }
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Presupuesto Tope ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={campusForm.budgetCap}
                    onChange={(e) => setCampusForm({ ...campusForm, budgetCap: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Categorías objetivo</label>
                  <input
                    type="text"
                    value={campusForm.targetCategoriesText}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, targetCategoriesText: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Coordinador</label>
                  <input
                    type="text"
                    value={campusForm.coordinator}
                    onChange={(e) => setCampusForm({ ...campusForm, coordinator: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Director Técnico / Head Coach</label>
                  <input
                    type="text"
                    value={campusForm.headCoach}
                    onChange={(e) => setCampusForm({ ...campusForm, headCoach: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={campusForm.includesKit}
                    onChange={(e) => setCampusForm({ ...campusForm, includesKit: e.target.checked })}
                    className="accent-rose-500"
                  />
                  <span>Incluye Kit Oficial</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={campusForm.includesLunch}
                    onChange={(e) => setCampusForm({ ...campusForm, includesLunch: e.target.checked })}
                    className="accent-rose-500"
                  />
                  <span>Incluye Almuerzo / Vianda</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={campusForm.includesVideoReport}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, includesVideoReport: e.target.checked })
                    }
                    className="accent-rose-500"
                  />
                  <span>Informe VideoLab</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={campusForm.allowInstallments}
                    onChange={(e) =>
                      setCampusForm({ ...campusForm, allowInstallments: e.target.checked })
                    }
                    className="accent-rose-500"
                  />
                  <span>Habilitar Cuotas</span>
                </label>
              </div>

              <div>
                <label className={`block mb-1 ${mutedCls}`}>Descripción & Objetivos</label>
                <textarea
                  rows={2}
                  value={campusForm.description}
                  onChange={(e) => setCampusForm({ ...campusForm, description: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setShowCampusModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  {campusForm.editingId ? 'Guardar Cambios' : 'Publicar Campus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIPLOMA / CERTIFICATE PREVIEW MODAL */}
      {diplomaContext && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white text-slate-900 p-8 border-4 border-slate-900 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-mono tracking-wider text-rose-600 font-semibold">
                  {activeInstitution.name} · {diplomaContext.edition.code}
                </p>
                <h2 className="text-2xl font-display font-bold mt-1">
                  Certificado Oficial de Participación
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDiplomaContext(null)}
                className="no-print p-1.5 rounded-lg border border-slate-300 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 py-2">
              <p className="text-sm text-slate-600">Se deja constancia institucional de que</p>
              <p className="text-3xl font-display font-bold text-slate-900">
                {diplomaContext.registration.participantName}
              </p>
              <p className="text-xs font-mono text-slate-500">
                DNI {diplomaContext.registration.dni} · Categoría {diplomaContext.registration.category} · Código{' '}
                {diplomaContext.registration.enrollmentCode}
              </p>
              <p className="text-sm text-slate-700 leading-relaxed pt-2">
                completó satisfactoriamente el <strong>{diplomaContext.edition.title}</strong> ({diplomaContext.edition.kind} ·{' '}
                {diplomaContext.edition.discipline}), desarrollado del {diplomaContext.edition.startDateISO} al{' '}
                {diplomaContext.edition.endDateISO} en {diplomaContext.edition.venue}, obteniendo una evaluación técnica de{' '}
                <strong className="font-mono">{diplomaContext.registration.technicalRating}/10</strong>.
              </p>
              {diplomaContext.registration.coachFeedback && (
                <p className="text-xs text-slate-600 italic pt-1">
                  “{diplomaContext.registration.coachFeedback}”
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-200 text-xs">
              <div>
                <p className="font-semibold text-slate-900">{diplomaContext.edition.headCoach}</p>
                <p className="text-slate-500">Dirección Técnica de Campus</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-slate-900">{diplomaContext.edition.coordinator}</p>
                <p className="text-slate-500">Coordinación Institucional</p>
              </div>
            </div>

            <div className="no-print flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDiplomaContext(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir / Guardar PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
