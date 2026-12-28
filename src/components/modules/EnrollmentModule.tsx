import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CopyPlus,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  FilePlus,
  FileText,
  HeartPulse,
  History,
  KeyRound,
  Lock,
  PackageCheck,
  PenTool,
  Plus,
  Printer,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage8CapabilityWorkbench } from './shared/Stage8CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import {
  MediaAttachmentGallery,
  MediaAttachmentUploader,
} from '../MediaAttachmentUploader';
import {
  AuthorizationDecision,
  BLOOD_TYPES,
  BillingCycle,
  ENROLLMENT_CATEGORIES,
  ENROLLMENT_DISCIPLINES,
  ENROLLMENT_STATUSES,
  ENROLLMENT_UPDATED_EVENT,
  EnrollmentDocCheck,
  EnrollmentPlanConfig,
  EnrollmentRecord,
  EnrollmentStatus,
  EnrollmentStoreState,
  EnrollmentTypeOption,
  MEDICAL_CLEARANCE_OPTIONS,
  MedicalClearanceStatus,
  PaymentMethodOption,
  PreRegistrationLead,
  buildSeedEnrollmentsState,
  calculateAgeFromISO,
  calculateEnrollmentTotals,
  createDefaultDocsChecklist,
  exportEnrollmentsCSV,
  getLegajoCompleteness,
  nextLegajoCode,
} from '../../lib/enrollmentUtils';
import {
  EnrollmentDocumentTemplate,
  loadTemplatesLocal,
  saveTemplatesLocal,
  subscribeEnrollmentDocumentsModule,
} from '../../lib/enrollmentDocumentsStore';
import {
  DocumentModalAutoAction,
  DocumentModalDrawer,
  DocumentModalMode,
  EnrollmentDocumentModal,
} from './enrollment/EnrollmentDocumentModal';
import { EnrollmentTemplatesTab } from './enrollment/EnrollmentTemplatesTab';
import {
  deleteSubmoduleRecordFromFirestore,
  findDuplicatePerson,
  isStaffRosterRole,
  pushSubmoduleRecordToFirestore,
  subscribeSubmoduleRecords,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';

type EnrollmentViewTab =
  | 'asistente'
  | 'legajos'
  | 'preinscripciones'
  | 'documentacion'
  | 'planes'
  | 'plantillas';
type WizardStep = 1 | 2 | 3 | 4 | 5;

import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  getDietaryAllergySafetyNotice,
  validateAdaptiveOnboardingPure,
} from '../../lib/athlonixValidation';
import { isAx02ClinicalAuthorized } from '../../data/athlonixRoleCatalog';

export const EnrollmentModule: React.FC = () => {
  const {
    user,
    effectiveRole,
    theme,
    activeInstitution,
    updateActiveInstitution,
    activeOrgProfile,
    activeMembership,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    setSignaturePadOpen,
    lastSignatureDataUrl,
    setLastSignatureDataUrl,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const canEditClinical = activeMembership?.ax02RoleCode
    ? isAx02ClinicalAuthorized(activeMembership.ax02RoleCode, effectiveRole) ||
      ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(effectiveRole)
    : ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Nutricionista', 'Fisioterapeuta'].includes(effectiveRole);
  const currency = activeInstitution.currency || 'ARS$';
  const storageKey = `sportpro_enrollment_v2_${activeInstitution.id}`;
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const hydrateStore = (raw: string | null): EnrollmentStoreState => {
    const seed = buildSeedEnrollmentsState(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<EnrollmentStoreState>;
      if (parsed && Array.isArray(parsed.enrollments) && Array.isArray(parsed.plans)) {
        return {
          enrollments: parsed.enrollments,
          plans: parsed.plans.length > 0 ? parsed.plans : seed.plans,
          preRegistrations: Array.isArray(parsed.preRegistrations)
            ? parsed.preRegistrations
            : seed.preRegistrations,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<EnrollmentStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedEnrollmentsState(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedEnrollmentsState(activeInstitution.id));
    }
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, store]);

  useEffect(() => {
    const onExternalEnrollmentUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ institutionId?: string }>).detail;
      if (detail?.institutionId && detail.institutionId !== activeInstitution.id) return;
      try {
        setStore(hydrateStore(localStorage.getItem(storageKey)));
      } catch {
        // ignore
      }
    };
    window.addEventListener(ENROLLMENT_UPDATED_EVENT, onExternalEnrollmentUpdate);
    return () => window.removeEventListener(ENROLLMENT_UPDATED_EVENT, onExternalEnrollmentUpdate);
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    return subscribeSubmoduleRecords(
      activeInstitution.id,
      'enrollment_records',
      effectiveRole,
      (docs) => {
        setStore((prev) => {
          const legajos = [...prev.enrollments];
          const plans = [...prev.plans];
          const leads = [...(prev.preRegistrations || [])];

          for (const d of docs) {
            if (d.recordType === 'legajo') {
              const p = d.payload as unknown as EnrollmentRecord;
              if (!p?.id || !p?.fullName) continue;
              const idx = legajos.findIndex((x) => x.id === p.id);
              if (idx >= 0) legajos[idx] = { ...legajos[idx], ...p };
              else legajos.unshift(p);
            } else if (d.recordType === 'plan') {
              const pl = d.payload as unknown as EnrollmentPlanConfig;
              if (!pl?.id || !pl?.name) continue;
              const idx = plans.findIndex((x) => x.id === pl.id);
              if (idx >= 0) plans[idx] = { ...plans[idx], ...pl };
              else plans.push(pl);
            } else if (d.recordType === 'pre_lead') {
              const ld = d.payload as unknown as PreRegistrationLead;
              if (!ld?.id || !ld?.fullName) continue;
              const idx = leads.findIndex((x) => x.id === ld.id);
              if (idx >= 0) leads[idx] = { ...leads[idx], ...ld };
              else leads.unshift(ld);
            }
          }
          return { enrollments: legajos, plans, preRegistrations: leads };
        });
      }
    );
  }, [activeInstitution.id, effectiveRole]);

  const [activeTab, setActiveTab] = useState<EnrollmentViewTab>('asistente');
  const [toastMsg, setToastMsg] = useState('');
  const [wizardStep, setWizardStep] = useState<WizardStep>(1);

  // Step 1: Personal, Sports, Avatar & Kit
  const fallbackEmptyPlan: EnrollmentPlanConfig = {
    id: 'custom_plan',
    name: 'Plan Manual / Sin definir',
    description: 'Plan de arancel definido manualmente.',
    monthlyFee: 0,
    enrollmentFee: 0,
    defaultDiscountPct: 0,
    includesMedicalInsurance: false,
  };
  const defaultPlan = store.plans[0] || fallbackEmptyPlan;
  const [fullName, setFullName] = useState('');
  const [dni, setDni] = useState('');
  const [birthDateISO, setBirthDateISO] = useState('2009-04-15');
  const [gender, setGender] = useState<'Masculino' | 'Femenino' | 'Otro'>('Masculino');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const categoryRegistry = useUnifiedCategoryRegistry(activeInstitution.id);
  const adaptedDisciplines = useMemo(
    () => Array.from(new Set([...categoryRegistry.disciplines.map((d: { name: string }) => d.name), ...activeOrgProfile.defaultDisciplinesOrServices, ...ENROLLMENT_DISCIPLINES])),
    [categoryRegistry.disciplines, activeOrgProfile]
  );
  const adaptedCategories = useMemo(
    () => Array.from(new Set([...categoryRegistry.categories.map((c: { name: string }) => c.name), ...activeOrgProfile.defaultCategories, ...ENROLLMENT_CATEGORIES])),
    [categoryRegistry.categories, activeOrgProfile]
  );

  const handleCategorySelect = (catName: string) => {
    setCategory(catName);
    const foundCat = categoryRegistry.categories.find((c) => c.name === catName);
    if (foundCat) {
      const foundDisc = categoryRegistry.disciplines.find((d) => d.id === foundCat.disciplineId);
      if (foundDisc) {
        setDiscipline(foundDisc.name);
      }
      if (typeof foundCat.monthlyFeeARS === 'number' && foundCat.monthlyFeeARS > 0) {
        setBaseFee(foundCat.monthlyFeeARS);
      }
    }
  };
  const availableBranches = activeInstitution.branches || [];
  const [selectedBranchName, setSelectedBranchName] = useState(
    () => availableBranches[0]?.name || `${activeOrgProfile.branchTerm} Principal`
  );
  const [allergySource, setAllergySource] = useState('Declaración titular / responsable');
  const [dietaryValidatedBy, setDietaryValidatedBy] = useState('');
  const [extraFields, setExtraFields] = useState<Record<string, string | boolean>>({});
  const customAdaptiveFields = useMemo(
    () =>
      activeOrgProfile.adaptiveFields.filter(
        (f) =>
          ![
            'branchPreference',
            'minorConsentAccepted',
            'clinicalPrivacyAck',
            'healthLicenseNumber',
            'nutritionLicense',
            'independentLicense',
          ].includes(f.key) && f.type !== 'boolean'
      ),
    [activeOrgProfile]
  );

  const [discipline, setDiscipline] = useState(adaptedDisciplines[0] || ENROLLMENT_DISCIPLINES[0]);
  const [category, setCategory] = useState(adaptedCategories[0] || ENROLLMENT_CATEGORIES[2]);
  const [shirtSize, setShirtSize] = useState<EnrollmentRecord['shirtSize']>('M');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [lockerCode, setLockerCode] = useState('');
  const [kitDelivered, setKitDelivered] = useState(false);
  const [previousClub, setPreviousClub] = useState('');
  const [profileMediaList, setProfileMediaList] = useState<MediaAttachment[]>([]);

  // Step 2: Medical
  const [bloodType, setBloodType] = useState('O+');
  const [medicalInsurance, setMedicalInsurance] = useState('');
  const [allergiesOrNotes, setAllergiesOrNotes] = useState('');
  const [medicalClearanceStatus, setMedicalClearanceStatus] =
    useState<MedicalClearanceStatus>('Vigente');
  const [medicalExpiryISO, setMedicalExpiryISO] = useState('2027-12-31');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Step 3: Family / Tutor
  const [tutorName, setTutorName] = useState('');
  const [tutorDni, setTutorDni] = useState('');
  const [tutorPhone, setTutorPhone] = useState('');
  const [tutorRelation, setTutorRelation] = useState('Madre / Padre');

  // Step 4: Plan & Billing
  const [selectedPlanId, setSelectedPlanId] = useState(defaultPlan.id);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('Mensual');
  const [baseFee, setBaseFee] = useState<number>(defaultPlan.monthlyFee);
  const [enrollmentFee, setEnrollmentFee] = useState<number>(defaultPlan.enrollmentFee);
  const [discountPercent, setDiscountPercent] = useState<number>(defaultPlan.defaultDiscountPct);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption>('Débito Automático');
  const [firstPaymentStatus, setFirstPaymentStatus] = useState<
    'Pagado' | 'Pendiente' | 'Exento / Beca'
  >('Pagado');

  // Step 5: Docs, Media & Signature
  const computedAge = useMemo(() => calculateAgeFromISO(birthDateISO), [birthDateISO]);
  const isMinor =
    computedAge < 18 || activeOrgProfile.minorProtectionDefault === 'primary_minor_scope';
  const [wizardDocs, setWizardDocs] = useState<EnrollmentDocCheck[]>(() =>
    createDefaultDocsChecklist(true)
  );
  const [wizardAttachments, setWizardAttachments] = useState<MediaAttachment[]>([]);
  const [signatureAccepted, setSignatureAccepted] = useState(true);
  const [wizardNotes, setWizardNotes] = useState('');
  const [syncRosterOnSave, setSyncRosterOnSave] = useState(true);
  const [lastCreatedLegajo, setLastCreatedLegajo] = useState<EnrollmentRecord | null>(null);
  const [convertingPreId, setConvertingPreId] = useState<string | null>(null);

  useEffect(() => {
    setDiscipline(adaptedDisciplines[0] || ENROLLMENT_DISCIPLINES[0]);
    setCategory(adaptedCategories[0] || ENROLLMENT_CATEGORIES[2]);
    setSelectedBranchName(availableBranches[0]?.name || `${activeOrgProfile.branchTerm} Principal`);
    const defaults: Record<string, string | boolean> = {};
    for (const f of activeOrgProfile.adaptiveFields) {
      if (f.type === 'select' && f.options?.length) {
        defaults[f.key] = f.options[0];
      }
    }
    setExtraFields(defaults);
  }, [activeInstitution.id, activeOrgProfile.id]);

  useEffect(() => {
    setWizardDocs((prev) =>
      prev.map((d) =>
        d.requiredForMinorOnly ? { ...d, verified: !isMinor ? true : d.verified } : d
      )
    );
  }, [isMinor]);

  // Institutional Document Templates & Document Modal
  const [docTemplates, setDocTemplates] = useState<EnrollmentDocumentTemplate[]>(() =>
    loadTemplatesLocal(activeInstitution)
  );
  useEffect(() => {
    setDocTemplates(loadTemplatesLocal(activeInstitution));
    return subscribeEnrollmentDocumentsModule(
      activeInstitution.id,
      (remoteTpls) => {
        setDocTemplates((prev) => {
          const map = new Map<string, EnrollmentDocumentTemplate>();
          prev.forEach((t) => map.set(t.id, t));
          remoteTpls.forEach((t) => map.set(t.id, t));
          const merged = Array.from(map.values());
          saveTemplatesLocal(activeInstitution.id, merged);
          return merged;
        });
      },
      () => undefined
    );
  }, [activeInstitution.id]);

  const activeDefaultTemplate = useMemo(
    () => docTemplates.find((t) => t.isDefault) || docTemplates[0],
    [docTemplates]
  );

  // Extended Enrollment Fields (Personal, Sports, Family, Payments, Legal Authorizations)
  const [enrollmentType, setEnrollmentType] = useState<EnrollmentTypeOption>('Nueva inscripción');
  const [enrollmentDateISO, setEnrollmentDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [nationality, setNationality] = useState('Argentina');
  const [locality, setLocality] = useState('');
  const [team, setTeam] = useState('');
  const [groupName, setGroupName] = useState('');
  const [coachName, setCoachName] = useState('');
  const [shift, setShift] = useState('');
  const [schedule, setSchedule] = useState('');
  const [activity, setActivity] = useState('');
  const [startDateISO, setStartDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [tutorEmail, setTutorEmail] = useState('');
  const [tutorAddress, setTutorAddress] = useState('');
  const [tutorAddressNumber, setTutorAddressNumber] = useState('');
  const [tutorExtraContact, setTutorExtraContact] = useState('');
  const [lastPaymentDateISO, setLastPaymentDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [nextDueDateISO, setNextDueDateISO] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [adminNotes, setAdminNotes] = useState('');
  const [authPrivacy, setAuthPrivacy] = useState<AuthorizationDecision>('Aceptada');
  const [authDataProc, setAuthDataProc] = useState<AuthorizationDecision>('Aceptada');
  const [authRegulation, setAuthRegulation] = useState<AuthorizationDecision>('Aceptada');
  const [authParticipation, setAuthParticipation] = useState<AuthorizationDecision>('Aceptada');
  const [authPhotoVideo, setAuthPhotoVideo] = useState<AuthorizationDecision>('Aceptada');
  const [customAuthDecisions, setCustomAuthDecisions] = useState<Record<string, AuthorizationDecision>>({});

  // Legajos view filters & selection & Document Print/PDF Modal
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | EnrollmentStatus>('Todos');
  const [selectedLegajoId, setSelectedLegajoId] = useState<string>(
    () => store.enrollments[0]?.id || ''
  );
  const [onlyMissingDocs, setOnlyMissingDocs] = useState(false);
  const [docModalState, setDocModalState] = useState<{
    open: boolean;
    mode: DocumentModalMode;
    record: EnrollmentRecord | null;
    drawer: DocumentModalDrawer;
    autoAction: DocumentModalAutoAction;
  }>({ open: false, mode: 'ficha', record: null, drawer: null, autoAction: null });
  const openDocumentModal = (
    mode: DocumentModalMode,
    rec: EnrollmentRecord | null,
    drawer: DocumentModalDrawer = null,
    autoAction: DocumentModalAutoAction = null
  ) => setDocModalState({ open: true, mode, record: rec, drawer, autoAction });

  // Pre-registration quick lead form
  const [preName, setPreName] = useState('');
  const [preDni, setPreDni] = useState('');
  const [prePhone, setPrePhone] = useState('');
  const [preBirthISO, setPreBirthISO] = useState('2011-05-10');
  const [preDiscipline, setPreDiscipline] = useState(adaptedDisciplines[0] || ENROLLMENT_DISCIPLINES[0]);
  const [preTutor, setPreTutor] = useState('');
  const [preNotes, setPreNotes] = useState('');

  // Plan editor state
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanFee, setNewPlanFee] = useState(32000);
  const [newPlanEnrollFee, setNewPlanEnrollFee] = useState(10000);
  const [newPlanDiscount, setNewPlanDiscount] = useState(0);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3800);
  };

  const feeTotals = useMemo(
    () => calculateEnrollmentTotals(baseFee, enrollmentFee, discountPercent, billingCycle),
    [baseFee, enrollmentFee, discountPercent, billingCycle]
  );

  const liveDuplicate = useMemo(() => {
    if (!fullName.trim() && !dni.trim() && !email.trim()) return null;
    return findDuplicatePerson(registry.persons, registry.dossiers, {
      dni,
      email,
      fullName,
      categoryName: category,
    });
  }, [fullName, dni, email, category, registry.persons, registry.dossiers]);

  const preRegs = store.preRegistrations || [];
  const pendingPreRegsCount = preRegs.filter((p) => p.status === 'Pendiente').length;

  const kpis = useMemo(() => {
    const total = store.enrollments.length;
    const enabled = store.enrollments.filter(
      (e) => e.status === 'Habilitado' || e.status === 'Becado / Bonificado'
    ).length;
    const pendingReview = store.enrollments.filter(
      (e) =>
        e.status === 'Pendiente Documentación' ||
        e.status === 'Revisión Médica' ||
        e.status === 'Borrador'
    ).length;
    const medicalOk = store.enrollments.filter(
      (e) =>
        e.medicalClearanceStatus === 'Vigente' ||
        e.medicalClearanceStatus === 'Provisorio 15 días'
    ).length;
    const medicalPct = total > 0 ? Math.round((medicalOk / total) * 100) : 100;
    const monthlyRevenue = store.enrollments.reduce((acc, e) => acc + (e.finalMonthlyFee || 0), 0);

    return {
      total,
      enabled,
      pendingReview,
      medicalOk,
      medicalPct,
      monthlyRevenue,
    };
  }, [store.enrollments]);

  const filteredEnrollments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.enrollments
      .filter((r) => {
        if (statusFilter !== 'Todos' && r.status !== statusFilter) return false;
        if (onlyMissingDocs && getLegajoCompleteness(r).percent === 100) return false;
        if (!q) return true;
        return (
          r.fullName.toLowerCase().includes(q) ||
          r.dni.toLowerCase().includes(q) ||
          r.legajoCode.toLowerCase().includes(q) ||
          r.discipline.toLowerCase().includes(q) ||
          r.tutorName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAtISO).getTime() - new Date(a.updatedAtISO).getTime());
  }, [store.enrollments, searchQuery, statusFilter, onlyMissingDocs]);

  const selectedLegajo = useMemo(() => {
    return (
      store.enrollments.find((e) => e.id === selectedLegajoId) ||
      filteredEnrollments[0] ||
      store.enrollments[0] ||
      null
    );
  }, [store.enrollments, selectedLegajoId, filteredEnrollments]);

  const chartByDiscipline = useMemo(() => {
    const map = new Map<string, { name: string; habilitados: number; pendientes: number }>();
    store.enrollments.forEach((e) => {
      const shortName = e.discipline.split('/')[0].trim();
      const row = map.get(shortName) || { name: shortName, habilitados: 0, pendientes: 0 };
      if (e.status === 'Habilitado' || e.status === 'Becado / Bonificado') {
        row.habilitados++;
      } else {
        row.pendientes++;
      }
      map.set(shortName, row);
    });
    return Array.from(map.values());
  }, [store.enrollments]);

  const handleSelectPlan = (planId: string) => {
    setSelectedPlanId(planId);
    const plan = store.plans.find((p) => p.id === planId);
    if (!plan) return;
    setBaseFee(plan.monthlyFee);
    setEnrollmentFee(plan.enrollmentFee);
    setDiscountPercent(plan.defaultDiscountPct);
    if (plan.defaultDiscountPct === 100) {
      setFirstPaymentStatus('Exento / Beca');
    } else if (firstPaymentStatus === 'Exento / Beca') {
      setFirstPaymentStatus('Pagado');
    }
  };

  const resetWizardForNew = () => {
    const todayISO = new Date().toISOString().slice(0, 10);
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    setWizardStep(1);
    setEnrollmentType('Nueva inscripción');
    setEnrollmentDateISO(todayISO);
    setFullName('');
    setDni('');
    setNationality('Argentina');
    setBirthDateISO('2009-04-15');
    setLocality('');
    setEmail('');
    setPhone('');
    setAddress('');
    setTeam('');
    setGroupName('');
    setCoachName('');
    setShift('');
    setSchedule('');
    setActivity('');
    setStartDateISO(todayISO);
    setAdditionalInfo('');
    setJerseyNumber('');
    setLockerCode('');
    setKitDelivered(false);
    setPreviousClub('');
    setProfileMediaList([]);
    setMedicalInsurance('');
    setAllergiesOrNotes('');
    setEmergencyContactName('');
    setEmergencyContactPhone('');
    setTutorName('');
    setTutorDni('');
    setTutorPhone('');
    setTutorEmail('');
    setTutorAddress('');
    setTutorAddressNumber('');
    setTutorExtraContact('');
    setLastPaymentDateISO(todayISO);
    setAmountPaid('');
    setNextDueDateISO(nextMonth.toISOString().slice(0, 10));
    setAdminNotes('');
    setAuthPrivacy('Aceptada');
    setAuthDataProc('Aceptada');
    setAuthRegulation('Aceptada');
    setAuthParticipation('Aceptada');
    setAuthPhotoVideo('Aceptada');
    setCustomAuthDecisions({});
    setWizardDocs(createDefaultDocsChecklist(true));
    setWizardAttachments([]);
    setWizardNotes('');
    setLastSignatureDataUrl(null);
    setLastCreatedLegajo(null);
    setConvertingPreId(null);
    setActiveTab('asistente');
  };

  const handleDuplicateSibling = (source: EnrollmentRecord) => {
    setWizardStep(1);
    setFullName('');
    setDni('');
    setAddress(source.address);
    setPhone(source.phone);
    setEmail(source.email);
    setDiscipline(source.discipline);
    setMedicalInsurance(source.medicalInsurance);
    setEmergencyContactName(source.emergencyContactName);
    setEmergencyContactPhone(source.emergencyContactPhone);
    setTutorName(source.tutorName || source.fullName);
    setTutorDni(source.tutorDni);
    setTutorPhone(source.tutorPhone || source.phone);
    setTutorRelation('Familiar / Hermano');
    const famPlan = store.plans.find((p) => p.defaultDiscountPct === 20) || store.plans[0];
    if (famPlan) handleSelectPlan(famPlan.id);
    setProfileMediaList([]);
    setWizardAttachments([]);
    setLastCreatedLegajo(null);
    setActiveTab('asistente');
    showToast(`Datos familiares de ${source.fullName} precargados con bonificación familiar.`);
  };

  const handleConvertPreReg = (lead: PreRegistrationLead) => {
    setWizardStep(1);
    setFullName(lead.fullName);
    setDni(lead.dni);
    setPhone(lead.phone);
    setBirthDateISO(lead.birthDateISO);
    setDiscipline(lead.discipline);
    setTutorName(lead.tutorName || '');
    setTutorPhone(lead.tutorName ? lead.phone : '');
    setEmergencyContactName(lead.tutorName || '');
    setEmergencyContactPhone(lead.phone);
    setWizardNotes(lead.notes || '');
    setConvertingPreId(lead.id);
    setActiveTab('asistente');
    showToast(`Pre-inscripción de ${lead.fullName} cargada en el Asistente.`);
  };

  const handleCreatePreRegLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preName.trim() || !preDni.trim()) return;
    const lead: PreRegistrationLead = {
      id: `pre_${Date.now()}`,
      fullName: preName.trim(),
      dni: preDni.trim(),
      phone: prePhone.trim() || 'Sin teléfono',
      birthDateISO: preBirthISO,
      discipline: preDiscipline,
      tutorName: preTutor.trim() || undefined,
      notes: preNotes.trim() || 'Pre-inscripción registrada por secretaría.',
      createdAtISO: new Date().toISOString(),
      status: 'Pendiente',
    };
    setStore((prev) => ({
      ...prev,
      preRegistrations: [lead, ...(prev.preRegistrations || [])],
    }));
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'enrollment_records', {
      id: lead.id,
      recordType: 'pre_lead',
      title: lead.fullName,
      status: lead.status,
      payload: lead as unknown as Record<string, unknown>,
    });
    setPreName('');
    setPreDni('');
    setPrePhone('');
    setPreTutor('');
    setPreNotes('');
    showToast(`Pre-inscripción de ${lead.fullName} ingresada a la cola.`);
  };

  const handleCompleteEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff) {
      showToast('Acceso denegado: solo el Staff de Secretaría, Dirección o Salud autorizado puede emitir altas.');
      return;
    }
    const effectiveExtraFields: Record<string, string | boolean> = {
      ...extraFields,
      ...(activeOrgProfile.number === 100 && !extraFields.professionalSpecialty
        ? { professionalSpecialty: discipline }
        : {}),
    };
    const memberRole =
      activeOrgProfile.adaptedRoles.find((r) =>
        ['Atleta/Deportista', 'Alumno', 'Usuario general'].includes(r.baseRole)
      )?.baseRole || 'Atleta/Deportista';

    const adaptiveValidation = validateAdaptiveOnboardingPure(
      {
        fullName: fullName.trim(),
        dni: dni.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        birthDateISO,
        isMinorOverride: isMinor,
        role: memberRole,
        sedeName: selectedBranchName,
        discipline,
        categoryName: category,
        guardianName: tutorName.trim(),
        guardianDni: tutorDni.trim(),
        guardianPhone: tutorPhone.trim(),
        minorConsentAccepted: signatureAccepted,
        clinicalPrivacyAck: true,
        allergies: allergiesOrNotes.trim() || undefined,
        allergySource: allergiesOrNotes.trim() ? allergySource : undefined,
        dietaryValidatedBy: dietaryValidatedBy.trim() || undefined,
        extraFields: effectiveExtraFields,
      },
      activeOrgProfile
    );
    if (!adaptiveValidation.valid) {
      if (!fullName.trim() || !dni.trim() || adaptiveValidation.errors.some((err) => err.includes('Campo requerido'))) {
        setWizardStep(1);
      } else if (isMinor && (!tutorName.trim() || !tutorDni.trim() || !tutorPhone.trim())) {
        setWizardStep(3);
      } else if (!signatureAccepted) {
        setWizardStep(5);
      }
      showToast(adaptiveValidation.errors[0] || 'Revisá los campos requeridos por el perfil institucional.');
      return;
    }

    const nowISO = new Date().toISOString();
    const legajoCode = nextLegajoCode(store.enrollments);
    const planObj = store.plans.find((p) => p.id === selectedPlanId) || store.plans[0] || fallbackEmptyPlan;

    const relevantDocs = wizardDocs.filter((d) => !d.requiredForMinorOnly || isMinor);
    const allDocsOk = relevantDocs.every((d) => d.verified);

    let derivedStatus: EnrollmentStatus = 'Habilitado';
    if (discountPercent === 100 || firstPaymentStatus === 'Exento / Beca') {
      derivedStatus = 'Becado / Bonificado';
    } else if (
      medicalClearanceStatus === 'Pendiente' ||
      medicalClearanceStatus === 'Observado'
    ) {
      derivedStatus = 'Revisión Médica';
    } else if (!allDocsOk || firstPaymentStatus === 'Pendiente' || !signatureAccepted) {
      derivedStatus = 'Pendiente Documentación';
    }

    const qrCode = `QR-SOC-${activeInstitution.id.slice(0, 4).toUpperCase()}-${legajoCode.slice(-4)}`;

    const newRecord: EnrollmentRecord = {
      id: `enr_${Date.now()}`,
      legajoCode,
      status: derivedStatus,
      enrollmentType,
      enrollmentDateISO,
      emissionDateISO: nowISO.slice(0, 10),
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      syncedToRoster: syncRosterOnSave,
      smartQrCode: qrCode,
      fullName: fullName.trim(),
      dni: dni.trim(),
      nationality: nationality.trim() || 'Argentina',
      birthDateISO,
      locality: locality.trim() || undefined,
      isMinor,
      gender,
      email: email.trim() || 'Sin email informado',
      phone: phone.trim() || 'Sin teléfono',
      address: address.trim() || 'Domicilio en legajo físico',
      discipline,
      category,
      team: team.trim() || undefined,
      groupName: groupName.trim() || undefined,
      coachName: coachName.trim() || undefined,
      shift: shift.trim() || undefined,
      schedule: schedule.trim() || undefined,
      activity: activity.trim() || discipline,
      startDateISO: startDateISO || enrollmentDateISO,
      additionalInfo: additionalInfo.trim() || undefined,
      shirtSize,
      jerseyNumber: jerseyNumber.trim() || undefined,
      lockerCode: lockerCode.trim() || undefined,
      kitDelivered,
      previousClub: previousClub.trim() || undefined,
      bloodType,
      medicalInsurance: medicalInsurance.trim() || 'Sin obra social declarada',
      allergiesOrNotes: allergiesOrNotes.trim()
        ? `${allergiesOrNotes.trim()} (Fuente: ${allergySource || 'Titular'}${dietaryValidatedBy ? ` · Validado por: ${dietaryValidatedBy}` : ' · Pendiente validación profesional'})`
        : 'Sin alergias declaradas.',
      medicalClearanceStatus,
      medicalExpiryISO,
      emergencyContactName: emergencyContactName.trim() || tutorName.trim() || 'Contacto en padrón',
      emergencyContactPhone: emergencyContactPhone.trim() || tutorPhone.trim() || phone.trim(),
      tutorName: isMinor ? tutorName.trim() || 'Tutor pendiente' : tutorName.trim(),
      tutorDni: tutorDni.trim(),
      tutorPhone: tutorPhone.trim(),
      tutorEmail: tutorEmail.trim() || undefined,
      tutorAddress: tutorAddress.trim() || undefined,
      tutorAddressNumber: tutorAddressNumber.trim() || undefined,
      tutorExtraContact: tutorExtraContact.trim() || undefined,
      tutorRelation: isMinor ? tutorRelation : 'Titular',
      planId: planObj.id,
      planName: planObj.name,
      billingCycle,
      baseFee,
      enrollmentFee,
      discountPercent,
      finalMonthlyFee: feeTotals.finalMonthlyFee,
      paymentMethod,
      firstPaymentStatus,
      lastPaymentDateISO: firstPaymentStatus === 'Pagado' ? lastPaymentDateISO : undefined,
      amountPaid:
        amountPaid.trim() !== ''
          ? Math.max(0, Number(amountPaid) || 0)
          : firstPaymentStatus === 'Pagado'
          ? feeTotals.initialTotalDue
          : 0,
      nextDueDateISO: nextDueDateISO || undefined,
      adminNotes: adminNotes.trim() || undefined,
      docs: wizardDocs,
      authorizations: {
        privacyPolicy: authPrivacy,
        dataProcessing: authDataProc,
        institutionalRegulation: authRegulation,
        participation: authParticipation,
        photoVideo: authPhotoVideo,
        customAuthorizations: (activeDefaultTemplate?.customAuthorizations || []).map((ca) => ({
          id: ca.id,
          label: ca.label,
          decision: customAuthDecisions[ca.id] || 'Pendiente',
          textSnapshot: ca.text,
        })),
        acceptedAtISO: signatureAccepted ? nowISO : undefined,
        legalDocVersion: activeDefaultTemplate?.legalDocVersion || 'v2026.1',
      },
      profileMedia: profileMediaList[0],
      mediaAttachments: wizardAttachments,
      signatureAccepted,
      signatureDataUrl: lastSignatureDataUrl || undefined,
      signedByName: isMinor ? tutorName.trim() || fullName.trim() : fullName.trim(),
      signerDni: isMinor ? tutorDni.trim() || dni.trim() : dni.trim(),
      sedeName: selectedBranchName,
      extraFields: Object.keys(effectiveExtraFields).length > 0 ? effectiveExtraFields : undefined,
      notes: wizardNotes.trim() || undefined,
      timeline: [
        {
          id: `tl_${Date.now()}`,
          atISO: nowISO,
          actor: user?.displayName || 'Staff Admisión',
          note: `Alta integral generada (${derivedStatus}) · ${selectedBranchName} · Plan ${planObj.name}${
            wizardAttachments.length > 0 ? ` · ${wizardAttachments.length} adjuntos multimedia` : ''
          }`,
        },
      ],
    };

    setStore((prev) => ({
      ...prev,
      enrollments: [newRecord, ...prev.enrollments],
      preRegistrations: convertingPreId
        ? (prev.preRegistrations || []).map((p) =>
            p.id === convertingPreId ? { ...p, status: 'Convertido' } : p
          )
        : prev.preRegistrations,
    }));
    setConvertingPreId(null);
    setSelectedLegajoId(newRecord.id);
    setLastCreatedLegajo(newRecord);

    let centralPersonId: string | undefined;
    if (syncRosterOnSave) {
      const centralRes = await registry.upsertCentralPerson({
        fullName: newRecord.fullName,
        profileKind: 'Deportista',
        roleTag: memberRole,
        primaryDiscipline: newRecord.discipline,
        categoryName: newRecord.category,
        groupNames: [selectedBranchName],
        jerseyNumber: newRecord.jerseyNumber || '—',
        positionOrSpecialty: newRecord.discipline,
        status:
          derivedStatus === 'Habilitado' || derivedStatus === 'Becado / Bonificado'
            ? 'Habilitado'
            : 'Activo',
        medicalBadge:
          newRecord.medicalClearanceStatus === 'Vigente' ? 'Vigente' : 'Pendiente',
        feeStatus:
          firstPaymentStatus === 'Exento / Beca'
            ? 'Becado'
            : firstPaymentStatus === 'Pagado'
            ? 'Al día'
            : 'Pendiente',
        dni: newRecord.dni,
        birthDateISO: newRecord.birthDateISO,
        phone: newRecord.phone,
        email: newRecord.email === 'Sin email informado' ? '' : newRecord.email,
        address: newRecord.address,
        bloodType: newRecord.bloodType,
        medicalInsurance: newRecord.medicalInsurance,
        allergies: newRecord.allergiesOrNotes,
        medicalExpiryISO: newRecord.medicalExpiryISO,
        guardianName: newRecord.tutorName,
        guardianDni: newRecord.tutorDni,
        guardianPhone: newRecord.tutorPhone,
        guardianRelation: newRecord.tutorRelation,
        emergencyPhone: newRecord.emergencyContactPhone,
        allowUpdateExisting: true,
      });
      centralPersonId = centralRes.person.id;

      if (centralRes.status === 'created') {
        await createModuleItem({
          moduleId: 'personas',
          areaId: 'area_personas',
          title: `${newRecord.fullName} — ${newRecord.discipline}`,
          subtitle: `Legajo ${centralRes.person.legajoCode} · Apto ${newRecord.medicalClearanceStatus}`,
          category: newRecord.category,
          status:
            derivedStatus === 'Habilitado' || derivedStatus === 'Becado / Bonificado'
              ? 'Habilitado'
              : 'Activo',
          metricValue: `${currency} ${newRecord.finalMonthlyFee.toLocaleString('es-AR')}`,
        });
      }
    }

    const {
      signatureDataUrl: _omitSig,
      profileMedia: _omitProfileMedia,
      mediaAttachments: _omitAttachments,
      ...firestorePayload
    } = newRecord;
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'enrollment_records', {
      id: newRecord.id,
      personId: centralPersonId,
      recordType: 'legajo',
      title: `${newRecord.fullName} (${newRecord.legajoCode})`,
      status: newRecord.status,
      payload: {
        ...firestorePayload,
        centralPersonId,
      } as unknown as Record<string, unknown>,
    });

    logAudit(
      'Inscripción Integral Completada',
      'inscripcion_integral',
      `${legajoCode} · ${newRecord.fullName} (${derivedStatus})`
    );
    addNotification({
      title: `Nueva Inscripción: ${newRecord.fullName}`,
      body: `${legajoCode} · ${newRecord.discipline} · Estado: ${derivedStatus}`,
      level: derivedStatus === 'Habilitado' ? 'info' : 'warning',
      moduleId: 'inscripcion_integral',
    });

    showToast(
      `Alta ${legajoCode} guardada (${derivedStatus})${
        syncRosterOnSave
          ? ' y vinculada al Padrón Central sin duplicados.'
          : '.'
      }`
    );
  };

  const updateLegajo = (
    id: string,
    updater: (r: EnrollmentRecord) => EnrollmentRecord,
    timelineNote?: string
  ) => {
    if (!isStaff) {
      showToast('Permiso insuficiente: solo Staff autorizado puede modificar legajos.');
      return;
    }
    const nowISO = new Date().toISOString();
    let updatedToSync: EnrollmentRecord | null = null;
    setStore((prev) => ({
      ...prev,
      enrollments: prev.enrollments.map((r) => {
        if (r.id !== id) return r;
        const updated = updater(r);
        const withTimeline = !timelineNote
          ? updated
          : {
              ...updated,
              timeline: [
                {
                  id: `tl_${Date.now()}`,
                  atISO: nowISO,
                  actor: user?.displayName || 'Staff Admisión',
                  note: timelineNote,
                },
                ...(updated.timeline || []),
              ],
            };
        updatedToSync = withTimeline;
        return withTimeline;
      }),
    }));
    if (updatedToSync) {
      const rec = updatedToSync as EnrollmentRecord;
      const {
        signatureDataUrl: _omitSig,
        profileMedia: _omitProfileMedia,
        mediaAttachments: _omitAttachments,
        ...firestorePayload
      } = rec;
      void pushSubmoduleRecordToFirestore(activeInstitution.id, 'enrollment_records', {
        id: rec.id,
        recordType: 'legajo',
        title: `${rec.fullName} (${rec.legajoCode})`,
        status: rec.status,
        payload: firestorePayload as unknown as Record<string, unknown>,
      });
    }
  };

  const handleToggleLegajoDoc = (recordId: string, docId: string) => {
    updateLegajo(
      recordId,
      (r) => ({
        ...r,
        updatedAtISO: new Date().toISOString(),
        docs: r.docs.map((d) => (d.id === docId ? { ...d, verified: !d.verified } : d)),
      }),
      'Actualización de checklist documental'
    );
  };

  const handleSyncRecordToRoster = async (record: EnrollmentRecord) => {
    const centralRes = await registry.upsertCentralPerson({
      fullName: record.fullName,
      profileKind: 'Deportista',
      roleTag: 'Atleta/Deportista',
      primaryDiscipline: record.discipline,
      categoryName: record.category,
      jerseyNumber: record.jerseyNumber || '—',
      positionOrSpecialty: record.discipline,
      status:
        record.status === 'Habilitado' || record.status === 'Becado / Bonificado'
          ? 'Habilitado'
          : 'Activo',
      medicalBadge: record.medicalClearanceStatus === 'Vigente' ? 'Vigente' : 'Pendiente',
      dni: record.dni,
      birthDateISO: record.birthDateISO,
      phone: record.phone,
      email: record.email === 'Sin email informado' ? '' : record.email,
      address: record.address,
      bloodType: record.bloodType,
      medicalInsurance: record.medicalInsurance,
      allergies: record.allergiesOrNotes,
      medicalExpiryISO: record.medicalExpiryISO,
      guardianName: record.tutorName,
      guardianDni: record.tutorDni,
      guardianPhone: record.tutorPhone,
      guardianRelation: record.tutorRelation,
      emergencyPhone: record.emergencyContactPhone,
      allowUpdateExisting: true,
    });
    if (centralRes.status === 'created') {
      await createModuleItem({
        moduleId: 'personas',
        areaId: 'area_personas',
        title: `${record.fullName} — ${record.discipline}`,
        subtitle: `Legajo ${centralRes.person.legajoCode} · Apto ${record.medicalClearanceStatus}`,
        category: record.category,
        status:
          record.status === 'Habilitado' || record.status === 'Becado / Bonificado'
            ? 'Habilitado'
            : 'Activo',
        metricValue: `${currency} ${record.finalMonthlyFee.toLocaleString('es-AR')}`,
      });
    }
    updateLegajo(
      record.id,
      (r) => ({
        ...r,
        syncedToRoster: true,
        updatedAtISO: new Date().toISOString(),
      }),
      `Sincronizado al Padrón Central (${centralRes.person.legajoCode})`
    );
    showToast(`${record.fullName} vinculado al Padrón Central (${centralRes.person.legajoCode}).`);
  };

  const handleOpenCredentialQR = (record: EnrollmentRecord) => {
    openSmartQR({
      code: record.smartQrCode,
      type: 'athlete',
      institutionId: activeInstitution.id,
      targetId: record.legajoCode,
      title: record.fullName,
      subtitle: `${activeInstitution.name} · ${record.discipline} (${record.category})`,
      metadata: {
        Legajo: record.legajoCode,
        Estado: record.status,
        Apto_Medico: `${record.medicalClearanceStatus} (vto ${record.medicalExpiryISO})`,
        Plan: record.planName,
        ...(record.isMinor ? { Privacidad: 'Datos del menor protegidos' } : {}),
      },
    });
  };

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanName.trim()) return;
    const plan: EnrollmentPlanConfig = {
      id: `plan_${Date.now()}`,
      name: newPlanName.trim(),
      description: 'Plan de admisión personalizado.',
      monthlyFee: Math.max(0, Number(newPlanFee) || 0),
      enrollmentFee: Math.max(0, Number(newPlanEnrollFee) || 0),
      defaultDiscountPct: Math.min(100, Math.max(0, Number(newPlanDiscount) || 0)),
      includesMedicalInsurance: true,
    };
    setStore((prev) => ({ ...prev, plans: [...prev.plans, plan] }));
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'enrollment_records', {
      id: plan.id,
      recordType: 'plan',
      title: plan.name,
      status: 'Activo',
      payload: plan as unknown as Record<string, unknown>,
    });
    setNewPlanName('');
    showToast(`Plan "${plan.name}" agregado y sincronizado en Firestore.`);
  };

  const handleDeleteLegajo = (record: EnrollmentRecord) => {
    requestDoubleConfirm({
      title: `Eliminar legajo ${record.legajoCode}`,
      description: `Se eliminará el registro de inscripción de ${record.fullName}.`,
      confirmLabel: 'Eliminar Legajo',
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          enrollments: prev.enrollments.filter((e) => e.id !== record.id),
        }));
        void deleteSubmoduleRecordFromFirestore(
          activeInstitution.id,
          'enrollment_records',
          record.id
        );
        logAudit('Legajo eliminado', 'inscripcion_integral', `${record.legajoCode} · ${record.fullName}`);
        showToast(`Legajo ${record.legajoCode} eliminado.`);
      },
    });
  };

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  const statusTextColor = (s: EnrollmentStatus) => {
    if (s === 'Habilitado' || s === 'Becado / Bonificado') {
      return 'text-emerald-600 dark:text-emerald-400 font-semibold';
    }
    if (s === 'Revisión Médica') return 'text-amber-600 dark:text-amber-400 font-semibold';
    if (s === 'Pendiente Documentación') return 'text-red-600 dark:text-red-400 font-semibold';
    return mutedText;
  };

  const selfRegCode = `QR-PRE-${activeInstitution.code || activeInstitution.id.slice(0, 6).toUpperCase()}`;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title="Inscripción Integral"
        subtitle={`${activeInstitution.name} · Personas y Plantel · Admisión Unificada 360° & Multimedia`}
        icon={<UserPlus className="w-5 h-5" />}
        helpId="inscripcion_integral"
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={resetWizardForNew}
                className="px-4 py-1.5 rounded-xl bg-white text-[#820718] hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Nueva Inscripción</span>
              </button>
              <HelpInfoButton helpId="inscripcion_integral.btn_nueva" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => openDocumentModal('blanco', null)}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <FilePlus className="w-3.5 h-3.5" />
                <span>Ficha en Blanco</span>
              </button>
              <HelpInfoButton helpId="inscripcion_integral.btn_blanco" size="xs" />
            </div>
            {isStaff && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openDocumentModal('registro', selectedLegajo || store.enrollments[0] || null)}
                  className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Registro Admin.</span>
                </button>
                <HelpInfoButton helpId="inscripcion_integral.btn_registro" size="xs" />
              </div>
            )}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  exportEnrollmentsCSV(store.enrollments, activeInstitution.name, currency)
                }
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="inscripcion_integral.btn_csv" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  openDocumentModal(selectedLegajo ? 'ficha' : 'blanco', selectedLegajo || store.enrollments[0] || null)
                }
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Ficha</span>
              </button>
              <HelpInfoButton helpId="inscripcion_integral.btn_imprimir" size="xs" />
            </div>
            <BulkImportButton
              moduleId="inscripciones"
              alternateModuleIds={['inscripciones', 'deportistas', 'padron_central']}
              variant="banner"
            />
          </>
        }
      />

      {/* Navigation Segmented Tabs */}
      <div className={`p-3.5 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
        <div className={`inline-flex flex-wrap items-center gap-1.5 p-1 rounded-lg border ${subtleSurface}`}>
          {(
            [
              { id: 'asistente', label: 'Asistente 360°', icon: UserPlus },
              { id: 'legajos', label: 'Legajos & Seguimiento', icon: Users },
              {
                id: 'preinscripciones',
                label: `Pre-inscripciones QR (${pendingPreRegsCount})`,
                icon: Sparkles,
              },
              { id: 'documentacion', label: 'Control Documental', icon: ClipboardCheck },
              { id: 'planes', label: 'Planes & Métricas', icon: BarChart3 },
              { id: 'plantillas', label: 'Plantillas de Documentos', icon: Sliders },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <div key={tab.id} className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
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
                <HelpInfoButton helpId={`inscripcion_integral.tab_${tab.id}`} size="xs" />
              </div>
            );
          })}
        </div>

        <span className={`text-xs font-mono tabular-nums ${mutedText}`}>
          Operador: {user?.displayName || 'Staff Admisión'}
        </span>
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
          label="Legajos Registrados"
          value={kpis.total}
          secondaryValue={`${kpis.enabled} habilitados`}
          subtitle="Padrón institucional de deportistas"
          accentColor="#C83246"
          visualKey="inscripcion sede"
          indexSeed={0}
          helpId="inscripcion_integral.kpi_legajos"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Pendientes & Pre-altas"
          value={kpis.pendingReview + pendingPreRegsCount}
          secondaryValue={`${pendingPreRegsCount} QR por convertir`}
          subtitle="Revisión de documentación y firmas"
          subtitleAccent={kpis.pendingReview > 0}
          accentColor="#C96846"
          visualKey="alerta"
          indexSeed={1}
          helpId="inscripcion_integral.kpi_pendientes"
          icon={<ClipboardCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Aptos Médicos Vigentes"
          value={`${kpis.medicalPct}%`}
          secondaryValue={`${kpis.medicalOk}/${kpis.total} legajos`}
          subtitle="Certificados médicos aprobados"
          accentColor="#2E8B6D"
          visualKey="apto medico"
          indexSeed={2}
          helpId="inscripcion_integral.kpi_aptos"
          icon={<HeartPulse className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Cuotas Mensuales Altas"
          value={`${currency} ${kpis.monthlyRevenue.toLocaleString('es-AR')}`}
          subtitle="Base recurrente"
          accentColor="#3B7DDD"
          visualKey="cuota finanzas"
          indexSeed={3}
          helpId="inscripcion_integral.kpi_cuotas"
          icon={<CreditCard className="w-4 h-4" />}
        />
      </div>

      {/* VIEW 1: 5-STEP GUIDED WIZARD */}
      {activeTab === 'asistente' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols: Multi-Step Wizard Form */}
          <div className={`lg:col-span-8 p-5 space-y-5 ${cardSurface}`}>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { step: 1 as WizardStep, title: '1. Personales' },
                  { step: 2 as WizardStep, title: '2. Ficha Médica' },
                  { step: 3 as WizardStep, title: '3. Tutor / Familia' },
                  { step: 4 as WizardStep, title: '4. Plan & Cuota' },
                  { step: 5 as WizardStep, title: '5. Docs & Media' },
                ] as const
              ).map((item) => {
                const active = wizardStep === item.step;
                const passed = wizardStep > item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setWizardStep(item.step)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold text-left cursor-pointer transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : passed
                        ? isDark
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : subtleSurface
                    }`}
                  >
                    {item.title}
                  </button>
                );
              })}
            </div>

            <form onSubmit={(e) => void handleCompleteEnrollment(e)} className="space-y-4 text-xs">
              {/* STEP 1 */}
              {wizardStep === 1 && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold">Datos Personales, Foto Carnet & Encuadre</h2>
                    <span
                      className={`font-mono tabular-nums text-xs ${
                        isMinor ? 'text-amber-600 dark:text-amber-400 font-semibold' : mutedText
                      }`}
                    >
                      Edad calculada: {computedAge} años {isMinor ? '(Menor — Requiere Tutor)' : '(Mayor)'}
                    </span>
                  </div>

                  {!isStaff && (
                    <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-300 flex items-center gap-2 text-xs">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        La carga de legajos de admisión está habilitada para Staff de Secretaría y Dirección. Puedes consultar los aranceles en &quot;Planes & Métricas&quot;.
                      </span>
                    </div>
                  )}

                  {liveDuplicate && (
                    <div className="p-3 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-300 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 shrink-0 text-sky-400" />
                        <span>
                          Coincidencia en Padrón Central ({liveDuplicate.person.legajoCode} · {liveDuplicate.person.fullName} por {liveDuplicate.reason}). Al guardar se unificará sin duplicar la persona.
                        </span>
                      </div>
                    </div>
                  )}

                  <MediaAttachmentUploader
                    attachments={profileMediaList}
                    onChange={setProfileMediaList}
                    label="Foto de Perfil / Carnet (Foto, GIF o Video de presentación)"
                    maxItems={1}
                    compact
                    isDark={isDark}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Tipo de Inscripción</label>
                      <select
                        value={enrollmentType}
                        onChange={(e) => setEnrollmentType(e.target.value as EnrollmentTypeOption)}
                        className={`w-full px-3 py-2 rounded-lg border font-medium ${subtleSurface}`}
                      >
                        <option value="Nueva inscripción">Nueva inscripción</option>
                        <option value="Renovación">Renovación</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Fecha de Inscripción</label>
                      <input
                        type="date"
                        value={enrollmentDateISO}
                        onChange={(e) => setEnrollmentDateISO(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Nacionalidad</label>
                      <input
                        type="text"
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        placeholder="Ej. Argentina"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className={`block mb-1 font-medium ${mutedText}`}>Nombre y Apellido *</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ej. Julián Álvarez"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 font-medium inline-flex items-center gap-1.5 ${mutedText}`}>
                        <span>DNI / Pasaporte *</span>
                        <HelpInfoButton helpId="inscripcion.campo_dni" label="DNI / Pasaporte" size="xs" />
                      </label>
                      <input
                        type="text"
                        required
                        value={dni}
                        onChange={(e) => setDni(e.target.value)}
                        placeholder="45120984"
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={`mb-1 font-medium inline-flex items-center gap-1.5 ${mutedText}`}>
                        <span>Fecha de Nacimiento</span>
                        <HelpInfoButton helpId="inscripcion.campo_nacimiento" label="Fecha de Nacimiento" size="xs" />
                      </label>
                      <input
                        type="date"
                        value={birthDateISO}
                        onChange={(e) => setBirthDateISO(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Género</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as typeof gender)}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        <option value="Masculino">Masculino</option>
                        <option value="Femenino">Femenino</option>
                        <option value="Otro">Otro</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Teléfono / WhatsApp</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+54 9 11 ..."
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="socio@correo.com"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Domicilio</label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Calle y número"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Localidad</label>
                      <input
                        type="text"
                        value={locality}
                        onChange={(e) => setLocality(e.target.value)}
                        placeholder="Ciudad / Localidad"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl border border-rose-500/25 bg-rose-500/5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span>
                      Perfil activo: <strong className="text-rose-500">{activeOrgProfile.title}</strong> ({activeOrgProfile.memberLabel})
                    </span>
                    <span className="font-mono text-slate-400">
                      {activeOrgProfile.branchTerm}: {selectedBranchName}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div className="sm:col-span-2">
                      <label className={`block mb-1 font-medium ${mutedText}`}>
                        {activeOrgProfile.disciplineLabel} Principal
                      </label>
                      <select
                        value={discipline}
                        onChange={(e) => setDiscipline(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        {adaptedDisciplines.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>
                        {activeOrgProfile.groupLabel} (Categoría Creada)
                      </label>
                      <select
                        value={category}
                        onChange={(e) => handleCategorySelect(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        {adaptedCategories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-[10px] text-rose-500 font-semibold">
                        Disciplina: {discipline} · Arancel base: {currency} {baseFee.toLocaleString('es-AR')}
                      </p>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>
                        {availableBranches.length > 0 ? activeOrgProfile.branchTerm : 'Talle Indumentaria'}
                      </label>
                      {availableBranches.length > 0 ? (
                        <select
                          value={selectedBranchName}
                          onChange={(e) => setSelectedBranchName(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                        >
                          {availableBranches.map((b) => (
                            <option key={b.id} value={b.name}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={shirtSize}
                          onChange={(e) => setShirtSize(e.target.value as EnrollmentRecord['shirtSize'])}
                          className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                        >
                          {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const).map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {customAdaptiveFields.length > 0 && (
                    <div className="p-3 rounded-xl border border-rose-500/25 bg-rose-500/5 space-y-2.5">
                      <p className="text-[11px] font-semibold text-rose-500">
                        Campos específicos para {activeOrgProfile.title}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {customAdaptiveFields.map((field) => (
                          <div key={field.key}>
                            <label className={`block mb-1 font-medium ${mutedText}`}>
                              {field.label} {field.required ? '*' : ''}
                            </label>
                            {field.type === 'select' && field.options?.length ? (
                              <select
                                value={String(extraFields[field.key] ?? field.options[0])}
                                onChange={(e) =>
                                  setExtraFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                              >
                                {field.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                required={Boolean(field.required)}
                                value={String(extraFields[field.key] ?? '')}
                                onChange={(e) =>
                                  setExtraFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                placeholder={field.placeholder || field.label}
                                className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Equipo / Plantel</label>
                      <input
                        type="text"
                        value={team}
                        onChange={(e) => setTeam(e.target.value)}
                        placeholder="Ej. Primera / Blanco"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Grupo / Comisión</label>
                      <input
                        type="text"
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        placeholder="Ej. Grupo A"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Entrenador / Profesor</label>
                      <input
                        type="text"
                        value={coachName}
                        onChange={(e) => setCoachName(e.target.value)}
                        placeholder="Nombre del DT / Prof."
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Actividad Asignada</label>
                      <input
                        type="text"
                        value={activity}
                        onChange={(e) => setActivity(e.target.value)}
                        placeholder={discipline}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Turno</label>
                      <input
                        type="text"
                        value={shift}
                        onChange={(e) => setShift(e.target.value)}
                        placeholder="Ej. Mañana / Tarde / Noche"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Días y Horarios</label>
                      <input
                        type="text"
                        value={schedule}
                        onChange={(e) => setSchedule(e.target.value)}
                        placeholder="Ej. Lun, Mié y Vie 18:00 hs"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Fecha de Inicio</label>
                      <input
                        type="date"
                        value={startDateISO}
                        onChange={(e) => setStartDateISO(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`block mb-1 font-medium ${mutedText}`}>Información Adicional Deportiva / Gimnasio</label>
                    <input
                      type="text"
                      value={additionalInfo}
                      onChange={(e) => setAdditionalInfo(e.target.value)}
                      placeholder="Posición, lateralidad, objetivos o notas operativas"
                      className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                    />
                  </div>

                  {(activeDefaultTemplate?.customFields || []).filter((cf) => cf.section !== 'family').length > 0 && (
                    <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/5 space-y-2">
                      <p className="text-[11px] font-semibold text-indigo-400">
                        Campos personalizados de la plantilla ({activeDefaultTemplate?.name})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(activeDefaultTemplate?.customFields || [])
                          .filter((cf) => cf.section !== 'family')
                          .map((cf) => (
                            <div key={cf.id}>
                              <label className={`block mb-1 font-medium ${mutedText}`}>
                                {cf.label}
                              </label>
                              {cf.type === 'select' && cf.options?.length ? (
                                <select
                                  value={String(extraFields[cf.id] ?? cf.options[0])}
                                  onChange={(e) =>
                                    setExtraFields((prev) => ({ ...prev, [cf.id]: e.target.value }))
                                  }
                                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                                >
                                  {cf.options.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : cf.type === 'checkbox' ? (
                                <label className="flex items-center gap-2 py-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(extraFields[cf.id])}
                                    onChange={(e) =>
                                      setExtraFields((prev) => ({ ...prev, [cf.id]: e.target.checked }))
                                    }
                                    className="rounded accent-emerald-600"
                                  />
                                  <span>Sí / Confirmado</span>
                                </label>
                              ) : (
                                <input
                                  type="text"
                                  value={String(extraFields[cf.id] ?? '')}
                                  onChange={(e) =>
                                    setExtraFields((prev) => ({ ...prev, [cf.id]: e.target.value }))
                                  }
                                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                                />
                              )}
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Dorsal / N°</label>
                      <input
                        type="text"
                        value={jerseyNumber}
                        onChange={(e) => setJerseyNumber(e.target.value)}
                        placeholder="Ej. #10"
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Locker Asignado</label>
                      <input
                        type="text"
                        value={lockerCode}
                        onChange={(e) => setLockerCode(e.target.value)}
                        placeholder="Ej. LK-04"
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Club Anterior</label>
                      <input
                        type="text"
                        value={previousClub}
                        onChange={(e) => setPreviousClub(e.target.value)}
                        placeholder="Opcional"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <label className="flex items-center gap-2 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={kitDelivered}
                        onChange={(e) => setKitDelivered(e.target.checked)}
                        className="rounded accent-emerald-600 cursor-pointer"
                      />
                      <span>Kit bienvenida entregado</span>
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {wizardStep === 2 && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-rose-500" />
                    <h2 className="text-base font-bold">Ficha Médica, Apto Físico & Emergencias</h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={`mb-1 font-medium inline-flex items-center gap-1.5 ${mutedText}`}>
                        <span>Estado del Apto Médico</span>
                        <HelpInfoButton helpId="inscripcion.campo_apto" label="Apto Médico" size="xs" />
                      </label>
                      <select
                        value={medicalClearanceStatus}
                        onChange={(e) =>
                          setMedicalClearanceStatus(e.target.value as MedicalClearanceStatus)
                        }
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        {MEDICAL_CLEARANCE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Vencimiento Apto</label>
                      <input
                        type="date"
                        value={medicalExpiryISO}
                        onChange={(e) => setMedicalExpiryISO(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Grupo y Factor Sanguíneo</label>
                      <select
                        value={bloodType}
                        onChange={(e) => setBloodType(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      >
                        {BLOOD_TYPES.map((bt) => (
                          <option key={bt} value={bt}>
                            {bt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-[11px] space-y-1">
                    <p className="font-semibold text-emerald-500">{CLINICAL_NON_DIAGNOSTIC_DISCLAIMER}</p>
                    <p className={mutedText}>
                      {getDietaryAllergySafetyNotice().sourceLabel} · {getDietaryAllergySafetyNotice().estimationDisclaimer} · {getDietaryAllergySafetyNotice().professionalValidationLabel}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Obra Social / Prepaga</label>
                      <input
                        type="text"
                        value={medicalInsurance}
                        onChange={(e) => setMedicalInsurance(e.target.value)}
                        placeholder="Ej. OSDE 210 / Swiss Medical / ART"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>
                        Alergias / Pautas declaradas {canEditClinical ? '(Acceso clínico autorizado)' : '(Solo declaración básica)'}
                      </label>
                      <input
                        type="text"
                        value={allergiesOrNotes}
                        onChange={(e) => setAllergiesOrNotes(e.target.value)}
                        placeholder="Ej. Sin alergias / Celíaco / Asma declarada"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Fuente de la declaración alimentaria/alergia</label>
                      <input
                        type="text"
                        value={allergySource}
                        onChange={(e) => setAllergySource(e.target.value)}
                        placeholder="Titular / Responsable legal / Certificado médico"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Validado por profesional (Matrícula / Nombre)</label>
                      <input
                        type="text"
                        disabled={!canEditClinical}
                        value={dietaryValidatedBy}
                        onChange={(e) => setDietaryValidatedBy(e.target.value)}
                        placeholder={canEditClinical ? 'Ej. Lic. Nutrición MP 2410' : 'Solo Nutricionista / Kinesiólogo / Dirección'}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface} ${!canEditClinical ? 'opacity-60' : ''}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Contacto de Emergencia</label>
                      <input
                        type="text"
                        value={emergencyContactName}
                        onChange={(e) => setEmergencyContactName(e.target.value)}
                        placeholder="Nombre y vínculo"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Teléfono Emergencia 24h</label>
                      <input
                        type="text"
                        value={emergencyContactPhone}
                        onChange={(e) => setEmergencyContactPhone(e.target.value)}
                        placeholder="+54 9 11 ..."
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {wizardStep === 3 && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold">Responsable Legal, Tutor & Grupo Familiar</h2>
                    <span className={`text-xs ${isMinor ? 'text-amber-500 font-semibold' : mutedText}`}>
                      {isMinor ? 'Obligatorio para menores de 18 años' : 'Opcional para mayores de edad'}
                    </span>
                  </div>

                  {isMinor && (
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        El inscripto tiene {computedAge} años. Completá los datos del padre, madre o tutor legal para habilitar el Portal de Familias y autorizaciones.
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`mb-1 font-medium inline-flex items-center gap-1.5 ${mutedText}`}>
                        <span>Nombre del Tutor / Familiar</span>
                        <HelpInfoButton helpId="inscripcion.campo_tutor" label="Responsable Legal / Tutor" size="xs" />
                      </label>
                      <input
                        type="text"
                        value={tutorName}
                        onChange={(e) => setTutorName(e.target.value)}
                        placeholder="Nombre y Apellido"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Vínculo</label>
                      <select
                        value={tutorRelation}
                        onChange={(e) => setTutorRelation(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        <option value="Madre / Padre">Madre / Padre</option>
                        <option value="Tutor Legal">Tutor Legal</option>
                        <option value="Familiar / Hermano">Familiar / Hermano</option>
                        <option value="Titular">Titular</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>DNI del Tutor</label>
                      <input
                        type="text"
                        value={tutorDni}
                        onChange={(e) => setTutorDni(e.target.value)}
                        placeholder="Documento del responsable"
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Teléfono del Tutor</label>
                      <input
                        type="text"
                        value={tutorPhone}
                        onChange={(e) => setTutorPhone(e.target.value)}
                        placeholder="+54 9 11 ..."
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Correo Electrónico del Responsable</label>
                      <input
                        type="email"
                        value={tutorEmail}
                        onChange={(e) => setTutorEmail(e.target.value)}
                        placeholder="responsable@correo.com"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Domicilio del Responsable</label>
                      <input
                        type="text"
                        value={tutorAddress}
                        onChange={(e) => setTutorAddress(e.target.value)}
                        placeholder="Calle del responsable"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Número / Piso / Depto</label>
                      <input
                        type="text"
                        value={tutorAddressNumber}
                        onChange={(e) => setTutorAddressNumber(e.target.value)}
                        placeholder="Ej. 1450 · 3°B"
                        className={`w-full px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Contacto Adicional</label>
                      <input
                        type="text"
                        value={tutorExtraContact}
                        onChange={(e) => setTutorExtraContact(e.target.value)}
                        placeholder="Teléfono alternativo o segundo responsable"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4 */}
              {wizardStep === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-rose-500" />
                      <h2 className="text-base font-bold">Plan Deportivo, Bonificaciones & Cobro Inicial</h2>
                    </div>
                    <HelpInfoButton helpId="inscripcion.campo_plan" label="Plan y Cuota" size="xs" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {store.plans.map((p) => {
                      const active = selectedPlanId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectPlan(p.id)}
                          className={`p-3.5 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${
                            active
                              ? 'border-rose-500 bg-rose-500/10'
                              : subtleSurface
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs">{p.name}</span>
                            <span className="font-mono tabular-nums font-bold text-rose-500">
                              {currency} {p.monthlyFee.toLocaleString('es-AR')}
                            </span>
                          </div>
                          <p className={`text-[11px] ${mutedText}`}>{p.description}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Ciclo de Facturación</label>
                      <select
                        value={billingCycle}
                        onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        <option value="Mensual">Mensual</option>
                        <option value="Trimestral">Trimestral (-5%)</option>
                        <option value="Anual">Anual (-10%)</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Cuota Base ({currency})</label>
                      <input
                        type="number"
                        min={0}
                        value={baseFee}
                        onChange={(e) => setBaseFee(Number(e.target.value))}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Matrícula ({currency})</label>
                      <input
                        type="number"
                        min={0}
                        value={enrollmentFee}
                        onChange={(e) => setEnrollmentFee(Number(e.target.value))}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Beca / Descuento (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={discountPercent}
                        onChange={(e) => setDiscountPercent(Number(e.target.value))}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Medio de Pago</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodOption)}
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        <option value="Débito Automático">Débito Automático</option>
                        <option value="Transferencia">Transferencia</option>
                        <option value="Mercado Pago / QR">Mercado Pago / QR</option>
                        <option value="Efectivo / Caja">Efectivo / Caja</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Estado del Primer Pago</label>
                      <select
                        value={firstPaymentStatus}
                        onChange={(e) =>
                          setFirstPaymentStatus(e.target.value as typeof firstPaymentStatus)
                        }
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      >
                        <option value="Pagado">Pagado en el acto</option>
                        <option value="Pendiente">Pendiente de acreditación</option>
                        <option value="Exento / Beca">Exento / Beca 100%</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Fecha de Pago</label>
                      <input
                        type="date"
                        value={lastPaymentDateISO}
                        onChange={(e) => setLastPaymentDateISO(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Monto Abonado ({currency})</label>
                      <input
                        type="number"
                        min={0}
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        placeholder={String(feeTotals.initialTotalDue)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Próximo Vencimiento</label>
                      <input
                        type="date"
                        value={nextDueDateISO}
                        onChange={(e) => setNextDueDateISO(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`block mb-1 font-medium ${mutedText}`}>Observaciones Administrativas / Tesorería</label>
                    <input
                      type="text"
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Comprobante, condición de beca o detalle de cobranza"
                      className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                    />
                  </div>
                </div>
              )}

              {/* STEP 5 */}
              {wizardStep === 5 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-rose-500" />
                    <h2 className="text-base font-bold">
                      Documentación, Adjuntos Multimedia (Foto, Video, GIF) & Firma
                    </h2>
                  </div>

                  <div className="space-y-1.5">
                    {wizardDocs
                      .filter((d) => !d.requiredForMinorOnly || isMinor)
                      .map((docItem) => (
                        <label
                          key={docItem.id}
                          className={`flex items-center justify-between gap-3 p-2.5 rounded-lg border cursor-pointer ${subtleSurface}`}
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={docItem.verified}
                              onChange={() =>
                                setWizardDocs((prev) =>
                                  prev.map((x) =>
                                    x.id === docItem.id ? { ...x, verified: !x.verified } : x
                                  )
                                )
                              }
                              className="rounded accent-emerald-600 cursor-pointer"
                            />
                            <span className={docItem.verified ? 'font-medium' : mutedText}>
                              {docItem.label}
                            </span>
                          </span>
                          <span
                            className={`text-[11px] font-mono ${
                              docItem.verified
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-amber-500'
                            }`}
                          >
                            {docItem.verified ? 'Verificado' : 'Pendiente'}
                          </span>
                        </label>
                      ))}
                  </div>

                  <MediaAttachmentUploader
                    attachments={wizardAttachments}
                    onChange={setWizardAttachments}
                    label="Adjuntar Fotos de DNI/Apto, Videos de Evaluación o GIFs Técnicos"
                    maxItems={8}
                    isDark={isDark}
                  />

                  {/* Autorizaciones Institucionales (3 estados explícitos) */}
                  <div className={`p-3.5 rounded-xl border space-y-3 ${subtleSurface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">Autorizaciones y Consentimientos Institucionales</p>
                        <p className={mutedText}>
                          Versión legal vigente: <span className="font-mono">{activeDefaultTemplate?.legalDocVersion || 'v2026.1'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {(
                        [
                          {
                            key: 'privacy',
                            label: 'Política de privacidad y resguardo de datos',
                            text: activeDefaultTemplate?.privacyText,
                            val: authPrivacy,
                            setVal: setAuthPrivacy,
                          },
                          {
                            key: 'data',
                            label: 'Tratamiento administrativo y médico de datos',
                            text: activeDefaultTemplate?.dataProcessingText,
                            val: authDataProc,
                            setVal: setAuthDataProc,
                          },
                          {
                            key: 'reg',
                            label: 'Reglamento interno y normas de convivencia',
                            text: activeDefaultTemplate?.regulationText,
                            val: authRegulation,
                            setVal: setAuthRegulation,
                          },
                          {
                            key: 'part',
                            label: 'Autorización de participación deportiva / física',
                            text: activeDefaultTemplate?.participationText,
                            val: authParticipation,
                            setVal: setAuthParticipation,
                          },
                          {
                            key: 'photo',
                            label: 'Uso institucional de fotografías y videos',
                            text: activeDefaultTemplate?.photoVideoText,
                            val: authPhotoVideo,
                            setVal: setAuthPhotoVideo,
                          },
                        ] as const
                      ).map((clause) => (
                        <div
                          key={clause.key}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-white/10 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold">{clause.label}</span>
                            <div className="inline-flex items-center gap-1">
                              {(['Aceptada', 'Rechazada', 'Pendiente'] as const).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => clause.setVal(opt)}
                                  className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                                    clause.val === opt
                                      ? opt === 'Aceptada'
                                        ? 'bg-emerald-600 border-emerald-500 text-white'
                                        : opt === 'Rechazada'
                                        ? 'bg-rose-600 border-rose-500 text-white'
                                        : 'bg-amber-600 border-amber-500 text-white'
                                      : subtleSurface
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                          {clause.text && (
                            <p className={`text-[11px] leading-snug ${mutedText}`}>{clause.text}</p>
                          )}
                        </div>
                      ))}

                      {(activeDefaultTemplate?.customAuthorizations || []).map((ca) => {
                        const decision = customAuthDecisions[ca.id] || 'Pendiente';
                        return (
                          <div
                            key={ca.id}
                            className="p-2.5 rounded-lg border border-slate-200 dark:border-white/10 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold">{ca.label}</span>
                              <div className="inline-flex items-center gap-1">
                                {(['Aceptada', 'Rechazada', 'Pendiente'] as const).map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      setCustomAuthDecisions((prev) => ({ ...prev, [ca.id]: opt }))
                                    }
                                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                                      decision === opt
                                        ? opt === 'Aceptada'
                                          ? 'bg-emerald-600 border-emerald-500 text-white'
                                          : opt === 'Rechazada'
                                          ? 'bg-rose-600 border-rose-500 text-white'
                                          : 'bg-amber-600 border-amber-500 text-white'
                                        : subtleSurface
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <p className={`text-[11px] leading-snug ${mutedText}`}>{ca.text}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`p-3.5 rounded-xl border space-y-2.5 ${subtleSurface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">Firma Digital de Consentimiento y Deslinde</p>
                        <p className={mutedText}>
                          Podés capturar la firma manuscrita en pantalla o validar firma presencial.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSignaturePadOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-500 font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>{lastSignatureDataUrl ? 'Reemplazar Firma' : 'Abrir Pad de Firma'}</span>
                      </button>
                    </div>

                    {lastSignatureDataUrl && (
                      <div className="p-2 rounded-lg bg-white border border-slate-200 inline-block">
                        <img
                          src={lastSignatureDataUrl}
                          alt="Firma digital del inscripto o tutor"
                          className="h-14 w-auto object-contain"
                        />
                      </div>
                    )}

                    <label className="flex items-center gap-2 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={signatureAccepted}
                        onChange={(e) => setSignatureAccepted(e.target.checked)}
                        className="rounded accent-emerald-600 cursor-pointer"
                      />
                      <span>
                        Confirmo aceptación del reglamento interno y declaración jurada de aptitud física.
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className={`block mb-1 font-medium ${mutedText}`}>Observaciones del Alta</label>
                      <input
                        type="text"
                        value={wizardNotes}
                        onChange={(e) => setWizardNotes(e.target.value)}
                        placeholder="Notas internas para secretaría o cuerpo técnico"
                        className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                      />
                    </div>
                    <label className="flex items-center gap-2 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={syncRosterOnSave}
                        onChange={(e) => setSyncRosterOnSave(e.target.checked)}
                        className="rounded accent-rose-500 cursor-pointer"
                      />
                      <span>Incorporar automáticamente al Padrón General de Personas</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Step Navigation Footer */}
              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={wizardStep === 1}
                  onClick={() => setWizardStep((s) => Math.max(1, s - 1) as WizardStep)}
                  className={`px-4 py-2 rounded-lg border font-medium disabled:opacity-40 cursor-pointer ${subtleSurface}`}
                >
                  Paso Anterior
                </button>

                <div className="flex items-center gap-2">
                  {wizardStep < 5 ? (
                    <button
                      type="button"
                      onClick={() => setWizardStep((s) => Math.min(5, s + 1) as WizardStep)}
                      className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                    >
                      Continuar al Paso {wizardStep + 1}
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="submit"
                        data-help-id="inscripcion.boton_confirmar"
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Completar Alta Integral</span>
                      </button>
                      <HelpInfoButton helpId="inscripcion.boton_confirmar" label="Confirmar Inscripción" size="xs" />
                    </div>
                  )}
                </div>
              </div>
            </form>

            {lastCreatedLegajo && (
              <div className={`p-4 rounded-xl border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3 text-xs ${subtleSurface}`}>
                <div>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400">
                    Legajo {lastCreatedLegajo.legajoCode} emitido — {lastCreatedLegajo.fullName}
                  </p>
                  <p className={mutedText}>
                    Carnet SmartQR {lastCreatedLegajo.smartQrCode} listo para validación en molinetes.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenCredentialQR(lastCreatedLegajo)}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Carnet QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDocumentModal('ficha', lastCreatedLegajo)}
                    className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Vista Previa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDocumentModal('ficha', lastCreatedLegajo, null, 'print')}
                    className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir Ficha</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDocumentModal('ficha', lastCreatedLegajo, null, 'pdf')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Descargar PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDocumentModal('ficha', lastCreatedLegajo, 'versions')}
                    className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Descargar Copia</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDocumentModal('ficha', lastCreatedLegajo, 'share')}
                    className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Enviar Ficha</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right 4 Cols: Live Summary Card */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-4 p-5 space-y-4 text-xs ${cardSurface}`}>
            <div className="flex items-center gap-3">
              {profileMediaList[0]?.dataUrl ? (
                profileMediaList[0].kind === 'video' ? (
                  <video
                    src={profileMediaList[0].dataUrl}
                    muted
                    autoPlay
                    loop
                    className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <img
                    src={profileMediaList[0].dataUrl}
                    alt="Foto de perfil"
                    className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                )
              ) : (
                <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-500 font-bold flex items-center justify-center shrink-0">
                  {(fullName.trim() || 'NA')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className={`text-[11px] font-mono ${mutedText}`}>RESUMEN EN VIVO DEL ALTA</p>
                <h3 className="text-base font-bold truncate">
                  {fullName.trim() || 'Nuevo Aspirante / Socio'}
                </h3>
                <p className={`truncate ${mutedText}`}>
                  {dni.trim() ? `DNI ${dni.trim()}` : 'DNI pendiente'} · {discipline}
                </p>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border space-y-2 ${subtleSurface}`}>
              <div className="flex justify-between">
                <span className={mutedText}>Perfil etario</span>
                <span className="font-semibold">
                  {computedAge} años ({isMinor ? 'Menor c/ Tutor' : 'Mayor'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Apto Médico</span>
                <span className="font-semibold">{medicalClearanceStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Documentación</span>
                <span className="font-mono tabular-nums font-semibold">
                  {wizardDocs.filter((d) => (!d.requiredForMinorOnly || isMinor) && d.verified).length}/
                  {wizardDocs.filter((d) => !d.requiredForMinorOnly || isMinor).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Adjuntos multimedia</span>
                <span className="font-mono tabular-nums font-semibold">
                  {wizardAttachments.length + profileMediaList.length} archivo(s)
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Kit / Locker / Dorsal</span>
                <span className="font-mono">
                  {kitDelivered ? 'Kit OK' : 'Pend.'} · {lockerCode || 'S/L'} · {jerseyNumber || 'S/N'}
                </span>
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border space-y-2 ${subtleSurface}`}>
              <p className="font-semibold">Liquidación Económica ({billingCycle})</p>
              <div className="flex justify-between">
                <span className={mutedText}>Cuota base</span>
                <span className="font-mono tabular-nums">
                  {currency} {baseFee.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Bonificación ({discountPercent}%)</span>
                <span className="font-mono tabular-nums text-emerald-500">
                  - {currency} {feeTotals.discountAmount.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Cuota mensual neta</span>
                <span className="font-mono tabular-nums font-semibold">
                  {currency} {feeTotals.finalMonthlyFee.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Matrícula ingreso</span>
                <span className="font-mono tabular-nums">
                  {currency} {enrollmentFee.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex justify-between items-baseline">
                <span className="font-bold">Total inicial ({firstPaymentStatus})</span>
                <span className="text-base font-bold font-mono tabular-nums text-rose-500">
                  {currency} {feeTotals.initialTotalDue.toLocaleString('es-AR')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: LEGAJOS & SEGUIMIENTO (MASTER-DETAIL) */}
      {activeTab === 'legajos' && (
        <div className="space-y-4">
          <div className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${cardSurface}`}>
            <div className="relative flex-1 max-w-md">
              <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, DNI, legajo o disciplina..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border ${subtleSurface}`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className={`px-3 py-2 rounded-lg border ${subtleSurface}`}
              >
                <option value="Todos">Todos los Estados</option>
                {ENROLLMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => openDocumentModal('registro', selectedLegajo || filteredEnrollments[0] || null)}
                  className={`px-3 py-2 rounded-lg border font-semibold flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
                >
                  <ClipboardList className="w-3.5 h-3.5 text-rose-500" />
                  <span>Registro Administrativo</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openDocumentModal('blanco', null)}
                className={`px-3 py-2 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
              >
                <FilePlus className="w-3.5 h-3.5" />
                <span>Ficha en Blanco</span>
              </button>
              <span className={`font-mono tabular-nums ${mutedText}`}>
                {filteredEnrollments.length} legajos
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 5 Cols */}
            <div className={`lg:col-span-5 overflow-hidden ${cardSurface}`}>
              {filteredEnrollments.length === 0 ? (
                <div className="p-8 text-center text-xs space-y-3">
                  <p className={mutedText}>No hay legajos que coincidan con la búsqueda.</p>
                  <button
                    type="button"
                    onClick={resetWizardForNew}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                  >
                    Crear Nueva Inscripción
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-white/10 max-h-[680px] overflow-y-auto">
                  {filteredEnrollments.map((rec) => {
                    const active = selectedLegajo?.id === rec.id;
                    const comp = getLegajoCompleteness(rec);
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => setSelectedLegajoId(rec.id)}
                        className={`w-full text-left p-4 space-y-1.5 cursor-pointer transition-colors ${
                          active
                            ? isDark
                              ? 'bg-white/[0.06]'
                              : 'bg-slate-100/90'
                            : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono tabular-nums font-bold text-rose-500">
                            {rec.legajoCode} · DNI {rec.dni}
                          </span>
                          <span className={`font-mono tabular-nums ${mutedText}`}>
                            {comp.percent}% completo
                          </span>
                        </div>
                        <p className="text-sm font-bold">{rec.fullName}</p>
                        <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] ${mutedText}`}>
                          <span>
                            {rec.discipline} · {rec.category.split('(')[0].trim()}
                          </span>
                          <span className={statusTextColor(rec.status)}>{rec.status}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right 7 Cols */}
            <div className="lg:col-span-7">
              {selectedLegajo && (
                (() => {
                  const comp = getLegajoCompleteness(selectedLegajo);
                  return (
                    <div className={`p-5 space-y-5 text-xs ${cardSurface}`}>
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                        <div className="flex items-center gap-3">
                          {selectedLegajo.profileMedia?.dataUrl ? (
                            selectedLegajo.profileMedia.kind === 'video' ? (
                              <video
                                src={selectedLegajo.profileMedia.dataUrl}
                                muted
                                autoPlay
                                loop
                                className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                              />
                            ) : (
                              <img
                                src={selectedLegajo.profileMedia.dataUrl}
                                alt={selectedLegajo.fullName}
                                className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                              />
                            )
                          ) : (
                            <div className="w-14 h-14 rounded-xl bg-rose-500/15 text-rose-500 font-bold text-base flex items-center justify-center shrink-0">
                              {selectedLegajo.fullName
                                .split(' ')
                                .map((w) => w[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className={`flex flex-wrap items-center gap-2 ${mutedText}`}>
                              <span className="font-mono tabular-nums font-bold text-rose-500">
                                {selectedLegajo.legajoCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>DNI {selectedLegajo.dni}</span>
                              <span aria-hidden="true">·</span>
                              <span>{selectedLegajo.isMinor ? 'Menor c/ Tutor' : 'Mayor'}</span>
                            </div>
                            <h2 className="text-lg font-display font-bold mt-0.5">{selectedLegajo.fullName}</h2>
                            <p className={mutedText}>
                              {selectedLegajo.discipline} · {selectedLegajo.category} · Talle {selectedLegajo.shirtSize}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenCredentialQR(selectedLegajo)}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Carnet QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocumentModal('ficha', selectedLegajo)}
                            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer ${subtleSurface}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Vista Previa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocumentModal('ficha', selectedLegajo, null, 'print')}
                            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer ${subtleSurface}`}
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Imprimir Ficha</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocumentModal('ficha', selectedLegajo, null, 'pdf')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Descargar PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocumentModal('ficha', selectedLegajo, 'versions')}
                            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer ${subtleSurface}`}
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>Copias</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocumentModal('ficha', selectedLegajo, 'share')}
                            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer ${subtleSurface}`}
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Enviar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateSibling(selectedLegajo)}
                            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer ${subtleSurface}`}
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                            <span>Familiar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLegajo(selectedLegajo)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 cursor-pointer"
                            title="Eliminar legajo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Inline Status, Medical & Payment Controls */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={`block mb-1 font-medium ${mutedText}`}>Estado del Legajo</label>
                          <select
                            value={selectedLegajo.status}
                            onChange={(e) => {
                              const next = e.target.value as EnrollmentStatus;
                              updateLegajo(
                                selectedLegajo.id,
                                (r) => ({
                                  ...r,
                                  status: next,
                                  updatedAtISO: new Date().toISOString(),
                                }),
                                `Estado cambiado a "${next}"`
                              );
                              showToast(`${selectedLegajo.legajoCode} actualizado a "${next}".`);
                            }}
                            className={`w-full px-3 py-2 rounded-lg border font-medium ${subtleSurface}`}
                          >
                            {ENROLLMENT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className={`block mb-1 font-medium ${mutedText}`}>Apto Médico</label>
                          <select
                            value={selectedLegajo.medicalClearanceStatus}
                            onChange={(e) => {
                              const nextMed = e.target.value as MedicalClearanceStatus;
                              updateLegajo(
                                selectedLegajo.id,
                                (r) => ({
                                  ...r,
                                  medicalClearanceStatus: nextMed,
                                  updatedAtISO: new Date().toISOString(),
                                }),
                                `Apto médico actualizado a "${nextMed}"`
                              );
                              showToast(`Apto médico de ${selectedLegajo.fullName}: ${nextMed}.`);
                            }}
                            className={`w-full px-3 py-2 rounded-lg border font-medium ${subtleSurface}`}
                          >
                            {MEDICAL_CLEARANCE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className={`block mb-1 font-medium ${mutedText}`}>Primer Pago / Matrícula</label>
                          <select
                            value={selectedLegajo.firstPaymentStatus}
                            onChange={(e) => {
                              const nextPay = e.target.value as EnrollmentRecord['firstPaymentStatus'];
                              updateLegajo(
                                selectedLegajo.id,
                                (r) => ({
                                  ...r,
                                  firstPaymentStatus: nextPay,
                                  updatedAtISO: new Date().toISOString(),
                                }),
                                `Estado de pago inicial: "${nextPay}"`
                              );
                            }}
                            className={`w-full px-3 py-2 rounded-lg border font-medium ${subtleSurface}`}
                          >
                            <option value="Pagado">Pagado</option>
                            <option value="Pendiente">Pendiente</option>
                            <option value="Exento / Beca">Exento / Beca</option>
                          </select>
                        </div>
                      </div>

                      {/* Kit, Locker & Completeness */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className={`p-3.5 rounded-xl border space-y-2 ${subtleSurface}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">
                              Completitud: <span className="font-mono tabular-nums">{comp.percent}%</span>
                            </span>
                            {selectedLegajo.syncedToRoster ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>En Padrón</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleSyncRecordToRoster(selectedLegajo)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                              >
                                Enviar a Padrón
                              </button>
                            )}
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${comp.percent}%` }} />
                          </div>
                          {comp.missingItems.length > 0 && (
                            <p className="text-amber-600 dark:text-amber-400 text-[11px]">
                              Faltantes: {comp.missingItems.join(' · ')}
                            </p>
                          )}
                        </div>

                        <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${subtleSurface}`}>
                          <div className="space-y-1">
                            <p className="font-semibold flex items-center gap-1.5">
                              <KeyRound className="w-3.5 h-3.5 text-sky-500" />
                              <span>Kit, Dorsal & Locker</span>
                            </p>
                            <p className={mutedText}>
                              Dorsal: {selectedLegajo.jerseyNumber || 'Sin asignar'} · Locker:{' '}
                              {selectedLegajo.lockerCode || 'Sin asignar'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateLegajo(
                                selectedLegajo.id,
                                (r) => ({ ...r, kitDelivered: !r.kitDelivered }),
                                selectedLegajo.kitDelivered
                                  ? 'Kit marcado como pendiente'
                                  : 'Kit de bienvenida entregado'
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
                              selectedLegajo.kitDelivered
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'border border-slate-300 dark:border-white/15'
                            }`}
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>{selectedLegajo.kitDelivered ? 'Kit Entregado' : 'Entregar Kit'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className={`p-3.5 rounded-xl border space-y-1 ${subtleSurface}`}>
                          <p className="font-semibold">Contacto & Tutoría</p>
                          <p className={mutedText}>Tel: {selectedLegajo.phone}</p>
                          <p className={mutedText}>Email: {selectedLegajo.email}</p>
                          <p className={mutedText}>
                            Emergencia: {selectedLegajo.emergencyContactName} ({selectedLegajo.emergencyContactPhone})
                          </p>
                          {selectedLegajo.isMinor && (
                            <p className="font-medium pt-1">
                              Tutor ({selectedLegajo.tutorRelation}): {selectedLegajo.tutorName} · {selectedLegajo.tutorPhone}
                            </p>
                          )}
                        </div>

                        <div className={`p-3.5 rounded-xl border space-y-1 ${subtleSurface}`}>
                          <p className="font-semibold">Plan & Cobertura Médica</p>
                          <p>
                            {selectedLegajo.planName} ({selectedLegajo.billingCycle})
                          </p>
                          <p className="font-mono tabular-nums font-bold text-rose-500">
                            Cuota neta: {currency} {selectedLegajo.finalMonthlyFee.toLocaleString('es-AR')}
                            {selectedLegajo.discountPercent > 0 ? ` (${selectedLegajo.discountPercent}% dto)` : ''}
                          </p>
                          <p className={mutedText}>
                            Obra Social: {selectedLegajo.medicalInsurance} · Grupo {selectedLegajo.bloodType}
                          </p>
                          <p className={mutedText}>{selectedLegajo.allergiesOrNotes}</p>
                        </div>
                      </div>

                      {/* Multimedia Attachments on Legajo */}
                      <div className="space-y-2">
                        <p className="font-semibold">Archivos Multimedia del Legajo (Fotos, Videos, GIFs)</p>
                        <MediaAttachmentUploader
                          attachments={selectedLegajo.mediaAttachments || []}
                          onChange={(nextMedia) =>
                            updateLegajo(
                              selectedLegajo.id,
                              (r) => ({
                                ...r,
                                mediaAttachments: nextMedia,
                                updatedAtISO: new Date().toISOString(),
                              }),
                              'Archivos multimedia del legajo actualizados'
                            )
                          }
                          label="Agregar o previsualizar fotos, videos y GIFs del socio"
                          compact
                          isDark={isDark}
                        />
                      </div>

                      {/* Interactive Document Checklist */}
                      <div className="space-y-2">
                        <p className="font-semibold">Checklist Documental</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {selectedLegajo.docs
                            .filter((d) => !d.requiredForMinorOnly || selectedLegajo.isMinor)
                            .map((docItem) => (
                              <label
                                key={docItem.id}
                                className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer ${subtleSurface}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={docItem.verified}
                                  onChange={() => handleToggleLegajoDoc(selectedLegajo.id, docItem.id)}
                                  className="rounded accent-emerald-600 cursor-pointer"
                                />
                                <span className={docItem.verified ? 'line-through opacity-75' : ''}>
                                  {docItem.label}
                                </span>
                              </label>
                            ))}
                        </div>
                      </div>

                      {/* Timeline */}
                      {selectedLegajo.timeline && selectedLegajo.timeline.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                          <p className="font-semibold">Historial de Movimientos</p>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {selectedLegajo.timeline.map((ev) => (
                              <p key={ev.id} className={`text-[11px] ${mutedText}`}>
                                <span className="font-mono tabular-nums mr-1.5">
                                  {ev.atISO.slice(0, 16).replace('T', ' ')}
                                </span>
                                · <strong>{ev.actor}</strong>: {ev.note}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: PRE-INSCRIPCIONES & QR AUTOGESTIÓN */}
      {activeTab === 'preinscripciones' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`lg:col-span-5 p-5 space-y-4 text-xs ${cardSurface}`}>
            <div>
              <h2 className="text-base font-bold">QR de Autogestión & Pre-inscripción</h2>
              <p className={mutedText}>
                Mostrá o imprimí este QR en recepción y flyers para que nuevos socios carguen su solicitud inicial.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-white text-slate-900 border border-slate-200 flex flex-col items-center gap-3">
              <QRCodeSVG value={`https://sportpro.app/pre/${selfRegCode}`} size={160} />
              <div className="text-center">
                <p className="font-bold text-sm">{activeInstitution.name}</p>
                <p className="font-mono text-xs text-slate-500">{selfRegCode}</p>
              </div>
            </div>

            <form onSubmit={handleCreatePreRegLead} className={`p-4 rounded-xl border space-y-2.5 ${subtleSurface}`}>
              <p className="font-semibold">Registrar Pre-inscripción Rápida (Mostrador / WhatsApp)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={preName}
                  onChange={(e) => setPreName(e.target.value)}
                  placeholder="Nombre completo *"
                  className={`px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
                <input
                  type="text"
                  required
                  value={preDni}
                  onChange={(e) => setPreDni(e.target.value)}
                  placeholder="DNI *"
                  className={`px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                />
                <input
                  type="text"
                  value={prePhone}
                  onChange={(e) => setPrePhone(e.target.value)}
                  placeholder="Teléfono"
                  className={`px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                />
                <input
                  type="date"
                  value={preBirthISO}
                  onChange={(e) => setPreBirthISO(e.target.value)}
                  className={`px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                />
                <select
                  value={preDiscipline}
                  onChange={(e) => setPreDiscipline(e.target.value)}
                  className={`px-3 py-2 rounded-lg border ${subtleSurface}`}
                >
                  {adaptedDisciplines.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={preTutor}
                  onChange={(e) => setPreTutor(e.target.value)}
                  placeholder="Tutor (si es menor)"
                  className={`px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>
              <input
                type="text"
                value={preNotes}
                onChange={(e) => setPreNotes(e.target.value)}
                placeholder="Observaciones / Horario consultado"
                className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Agregar a Cola de Pre-inscripciones
              </button>
            </form>
          </div>

          <div className={`lg:col-span-7 p-5 space-y-4 text-xs ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Cola de Aspirantes y Pre-inscripciones</h2>
                <p className={mutedText}>
                  Convertí cualquier solicitud recibida al Asistente 360° en 1 clic sin volver a tipear datos.
                </p>
              </div>
              <span className="font-mono tabular-nums font-bold">{preRegs.length} solicitudes</span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-xl">
              {preRegs.map((lead) => (
                <div key={lead.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{lead.fullName}</span>
                      <span className="font-mono text-[11px] text-rose-500">DNI {lead.dni}</span>
                    </div>
                    <p className={mutedText}>
                      {lead.discipline} · Tel: {lead.phone}
                      {lead.tutorName ? ` · Tutor: ${lead.tutorName}` : ''}
                    </p>
                    {lead.notes && <p className={mutedText}>{lead.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {lead.status === 'Convertido' ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Convertido a Legajo
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConvertPreReg(lead)}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                      >
                        Completar Alta 360°
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-12 space-y-4">
            <Stage8CapabilityWorkbench
              lockedCapabilityCodes={[
                'AX-08-041',
                'AX-08-042',
                'AX-08-043',
                'AX-08-045',
                'AX-08-046',
                'AX-08-049',
                'AX-08-050',
                'AX-08-060',
              ]}
              showAuditMatrix={false}
              compactMode={true}
              title="Embudo Comercial de Prospectos, No Convertidos, Canales y Términos de Membresía"
              subtitle="Seguimiento de pases de prueba, motivos de no inscripción, rendimiento por asesor, canal de captación y consentimiento/términos del socio."
            />
            <Stage12CapabilityWorkbench
              defaultCategoryIds={['12.2']}
              showAuditMatrix={false}
              compactMode={true}
              title="Admisión, Evaluación Diagnóstica, Requisitos Previos, Becas y Lista de Espera de Cursos"
              subtitle="Postulación por curso, asignación de comisión por nivel, entrevistas, vacante condicionada y cierre por cupo."
            />
          </div>
        </div>
      )}

      {/* VIEW 4: CONTROL DOCUMENTAL & APTOS */}
      {activeTab === 'documentacion' && (
        <div className={`overflow-hidden ${cardSurface}`}>
          <div className={`p-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs ${subtleSurface}`}>
            <div>
              <h2 className="text-sm font-bold">Matriz de Cumplimiento Documental y Aptos Físicos</h2>
              <p className={mutedText}>
                Marcá directamente los documentos recibidos para habilitar legajos pendientes.
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={onlyMissingDocs}
                onChange={(e) => setOnlyMissingDocs(e.target.checked)}
                className="rounded accent-rose-500 cursor-pointer"
              />
              <span>Mostrar solo legajos incompletos</span>
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b border-slate-200 dark:border-white/10 ${subtleSurface}`}>
                  <th className="py-3 px-4 font-semibold">Inscripto / Legajo</th>
                  <th className="py-3 px-4 font-semibold">DNI</th>
                  <th className="py-3 px-4 font-semibold">Apto Médico</th>
                  <th className="py-3 px-4 font-semibold">Reglamento</th>
                  <th className="py-3 px-4 font-semibold">Pago Inicial</th>
                  <th className="py-3 px-4 font-semibold text-right">Completitud</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {filteredEnrollments.map((rec) => {
                  const comp = getLegajoCompleteness(rec);
                  const hasDoc = (docId: string) => rec.docs.find((d) => d.id === docId)?.verified ?? false;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <p className="font-semibold">{rec.fullName}</p>
                        <p className={`text-[11px] font-mono ${mutedText}`}>
                          {rec.legajoCode} · {rec.discipline}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleLegajoDoc(rec.id, 'doc_dni')}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            hasDoc('doc_dni')
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {hasDoc('doc_dni') ? 'Verificado' : 'Pendiente'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleLegajoDoc(rec.id, 'doc_med')}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            hasDoc('doc_med')
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-red-500/15 text-red-500'
                          }`}
                        >
                          {hasDoc('doc_med') ? 'Cargado' : rec.medicalClearanceStatus}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleLegajoDoc(rec.id, 'doc_reg')}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            hasDoc('doc_reg')
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {hasDoc('doc_reg') ? 'Firmado' : 'Sin firma'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleLegajoDoc(rec.id, 'doc_pay')}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            hasDoc('doc_pay') || rec.firstPaymentStatus !== 'Pendiente'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {rec.firstPaymentStatus}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                        {comp.percent}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 5: PLANES, ARANCELES & MÉTRICAS */}
      {activeTab === 'planes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-6 p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h2 className="text-base font-bold">Planes y Aranceles de Inscripción</h2>
              <p className={`text-xs ${mutedText}`}>
                Configurá cuotas base, matrículas y becas disponibles en el asistente.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-xl text-xs">
              {store.plans.map((p) => (
                <div key={p.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{p.name}</p>
                    <p className={mutedText}>{p.description}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="font-bold text-rose-500">
                      {currency} {p.monthlyFee.toLocaleString('es-AR')}/mes
                    </p>
                    <p className={`text-[11px] ${mutedText}`}>
                      Mat. {currency} {p.enrollmentFee.toLocaleString('es-AR')}
                      {p.defaultDiscountPct > 0 ? ` · ${p.defaultDiscountPct}% dto` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddPlan} className={`p-3.5 rounded-xl border space-y-2 text-xs ${subtleSurface}`}>
              <p className="font-semibold">Agregar Nuevo Plan de Admisión</p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                  placeholder="Nombre del plan"
                  className={`sm:col-span-2 px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
                <input
                  type="number"
                  min={0}
                  value={newPlanFee}
                  onChange={(e) => setNewPlanFee(Number(e.target.value))}
                  placeholder="Cuota"
                  className={`px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                />
                <input
                  type="number"
                  min={0}
                  value={newPlanEnrollFee}
                  onChange={(e) => setNewPlanEnrollFee(Number(e.target.value))}
                  placeholder="Matrícula"
                  className={`px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={mutedText}>Descuento (%):</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newPlanDiscount}
                    onChange={(e) => setNewPlanDiscount(Number(e.target.value))}
                    className={`w-20 px-2.5 py-1.5 rounded-lg border font-mono ${subtleSurface}`}
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Guardar Plan</span>
                </button>
              </div>
            </form>
          </div>

          <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`lg:col-span-6 p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h2 className="text-base font-bold">Altas por Disciplina y Estado</h2>
              <p className={`text-xs ${mutedText}`}>
                Distribución actual de inscriptos habilitados vs. pendientes de cierre.
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartByDiscipline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="habilitados" name="Habilitados" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pendientes" name="Pendientes" fill="#C68A32" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 6: PLANTILLAS DE DOCUMENTOS INSTITUCIONALES */}
      {activeTab === 'plantillas' && (
        <EnrollmentTemplatesTab
          institution={activeInstitution}
          templates={docTemplates}
          onChangeTemplates={setDocTemplates}
          onUpdateInstitutionLogo={(logoUrl) => updateActiveInstitution({ logoUrl })}
          sampleRecord={selectedLegajo || store.enrollments[0] || null}
          actorRole={effectiveRole}
          isStaff={isStaff}
          isDark={isDark}
          onToast={showToast}
          onAuditLog={logAudit}
        />
      )}

      {/* MODAL: A4 DOCUMENT PREVIEW, PRINT, PDF, VERSIONS, BLANK TEMPLATE & ADMIN REGISTRY */}
      <EnrollmentDocumentModal
        open={docModalState.open}
        initialMode={docModalState.mode}
        initialDrawer={docModalState.drawer}
        autoAction={docModalState.autoAction}
        record={docModalState.record}
        allRecords={store.enrollments}
        institution={activeInstitution}
        templates={docTemplates}
        isStaff={isStaff}
        actorUid={user?.uid || 'local_staff'}
        actorName={user?.displayName || 'Staff Secretaría'}
        actorRole={effectiveRole}
        onClose={() =>
          setDocModalState({
            open: false,
            mode: 'ficha',
            record: null,
            drawer: null,
            autoAction: null,
          })
        }
        onAuditLog={logAudit}
        onNotify={addNotification}
        onOpenTemplatesTab={() => setActiveTab('plantillas')}
      />
    </div>
  );
};
