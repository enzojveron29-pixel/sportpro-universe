import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  HeartPulse,
  History,
  Printer,
  QrCode,
  Share2,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { playResponderPing } from '../../lib/audio';
import {
  BillingCycle,
  ENROLLMENT_CATEGORIES,
  ENROLLMENT_DISCIPLINES,
  EnrollmentRecord,
  EnrollmentStatus,
  EnrollmentTypeOption,
  MEDICAL_CLEARANCE_OPTIONS,
  MedicalClearanceStatus,
  PaymentMethodOption,
  calculateAgeFromISO,
  calculateEnrollmentTotals,
  createDefaultDocsChecklist,
  loadEnrollmentStoreLocal,
  nextLegajoCode,
  saveEnrollmentStoreLocal,
} from '../../lib/enrollmentUtils';
import { loadTemplatesLocal } from '../../lib/enrollmentDocumentsStore';
import {
  DocumentModalAutoAction,
  DocumentModalDrawer,
  DocumentModalMode,
  EnrollmentDocumentModal,
} from './enrollment/EnrollmentDocumentModal';
import {
  findDuplicatePerson,
  isStaffRosterRole,
  pushSubmoduleRecordToFirestore,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';

interface QuickEnrollmentModalProps {
  open: boolean;
  onClose: () => void;
}

export const QuickEnrollmentModal: React.FC<QuickEnrollmentModalProps> = ({ open, onClose }) => {
  const {
    activeInstitution,
    activeOrgProfile,
    user,
    effectiveRole,
    theme,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    navigateTo,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const currency = activeInstitution.currency || 'ARS$';
  const taxonomy = useUnifiedCategoryRegistry(activeInstitution.id);
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const [store, setStore] = useState(() => loadEnrollmentStoreLocal(activeInstitution.id));
  const initialInstRef = useRef(activeInstitution.id);

  useEffect(() => {
    if (!open) return;
    if (initialInstRef.current === activeInstitution.id) {
      initialInstRef.current = '';
      return;
    }
    setStore(loadEnrollmentStoreLocal(activeInstitution.id));
  }, [open, activeInstitution.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const disciplineOptions = useMemo(() => {
    const names = [
      ...taxonomy.disciplines.map((d) => d.name),
      ...activeOrgProfile.defaultDisciplinesOrServices,
      ...ENROLLMENT_DISCIPLINES,
    ];
    return Array.from(new Set(names.filter(Boolean)));
  }, [taxonomy.disciplines, activeOrgProfile.defaultDisciplinesOrServices]);

  const categoryOptions = useMemo(() => {
    const names = [
      ...taxonomy.categories.map((c) => c.name),
      ...activeOrgProfile.defaultCategories,
      ...ENROLLMENT_CATEGORIES,
    ];
    return Array.from(new Set(names.filter(Boolean)));
  }, [taxonomy.categories, activeOrgProfile.defaultCategories]);

  const branchOptions = useMemo(() => {
    const list = activeInstitution.branches?.map((b) => b.name) || [];
    return list.length > 0 ? list : [`${activeOrgProfile.branchTerm} Principal`];
  }, [activeInstitution.branches, activeOrgProfile.branchTerm]);

  const [enrollmentType, setEnrollmentType] = useState<EnrollmentTypeOption>('Nueva inscripción');
  const [fullName, setFullName] = useState('');
  const [dni, setDni] = useState('');
  const [birthDateISO, setBirthDateISO] = useState('2008-05-15');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [discipline, setDiscipline] = useState(disciplineOptions[0] || 'Fútbol Formativo');
  const [category, setCategory] = useState(categoryOptions[0] || 'Juveniles (Sub-18 / Sub-20)');
  const [branchName, setBranchName] = useState(branchOptions[0] || 'Sede Principal');

  // Minor / Tutor
  const [tutorName, setTutorName] = useState('');
  const [tutorDni, setTutorDni] = useState('');
  const [tutorPhone, setTutorPhone] = useState('');

  // Medical & Plan
  const [medicalStatus, setMedicalStatus] = useState<MedicalClearanceStatus>('Vigente');
  const [selectedPlanId, setSelectedPlanId] = useState(() => store.plans[0]?.id || 'plan_comp');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('Mensual');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption>('Débito Automático');
  const [firstPaymentStatus, setFirstPaymentStatus] = useState<'Pagado' | 'Pendiente' | 'Exento / Beca'>('Pagado');
  const [syncToCentral, setSyncToCentral] = useState(true);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdRecord, setCreatedRecord] = useState<EnrollmentRecord | null>(null);
  const docTemplates = useMemo(() => loadTemplatesLocal(activeInstitution), [activeInstitution]);
  const [docModalState, setDocModalState] = useState<{
    open: boolean;
    mode: DocumentModalMode;
    drawer: DocumentModalDrawer;
    autoAction: DocumentModalAutoAction;
  }>({ open: false, mode: 'ficha', drawer: null, autoAction: null });

  useEffect(() => {
    if (!open) return;
    setDiscipline((curr) => (disciplineOptions.includes(curr) ? curr : disciplineOptions[0] || 'Fútbol Formativo'));
    setCategory((curr) => (categoryOptions.includes(curr) ? curr : categoryOptions[0] || 'General'));
    setBranchName((curr) => (branchOptions.includes(curr) ? curr : branchOptions[0] || 'Sede Principal'));
    if (!store.plans.some((p) => p.id === selectedPlanId) && store.plans[0]) {
      setSelectedPlanId(store.plans[0].id);
    }
  }, [open, disciplineOptions, categoryOptions, branchOptions, store.plans, selectedPlanId]);

  const age = useMemo(() => calculateAgeFromISO(birthDateISO), [birthDateISO]);
  const isMinor = age < 18 || activeOrgProfile.minorProtectionDefault === 'primary_minor_scope';

  const selectedPlan = useMemo(
    () => store.plans.find((p) => p.id === selectedPlanId) || store.plans[0],
    [store.plans, selectedPlanId]
  );

  const feeSummary = useMemo(
    () =>
      calculateEnrollmentTotals(
        selectedPlan?.monthlyFee || 0,
        selectedPlan?.enrollmentFee || 0,
        selectedPlan?.defaultDiscountPct || 0,
        billingCycle
      ),
    [selectedPlan, billingCycle]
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

  const resetForm = () => {
    setEnrollmentType('Nueva inscripción');
    setFullName('');
    setDni('');
    setPhone('');
    setEmail('');
    setTutorName('');
    setTutorDni('');
    setTutorPhone('');
    setNotes('');
    setErrorMsg('');
    setCreatedRecord(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!isStaff) {
      setErrorMsg('Solo Staff autorizado, Secretaría o Dirección puede emitir inscripciones integrales.');
      return;
    }
    if (!fullName.trim() || !dni.trim()) {
      setErrorMsg('Completá al menos el Nombre completo y DNI para generar el legajo.');
      return;
    }
    if (isMinor && (!tutorName.trim() || !tutorPhone.trim())) {
      setErrorMsg('Por tratarse de un menor de edad, informá nombre y teléfono del Tutor responsable.');
      return;
    }

    setErrorMsg('');
    setSaving(true);
    try {
      const latestStore = loadEnrollmentStoreLocal(activeInstitution.id);
      const planObj = latestStore.plans.find((p) => p.id === selectedPlanId) || latestStore.plans[0];
      const nowISO = new Date().toISOString();
      const legajoCode = nextLegajoCode(latestStore.enrollments);
      const qrCode = `QR-SOC-${activeInstitution.id.slice(0, 4).toUpperCase()}-${legajoCode.slice(-4)}`;
      const isBeca = planObj.defaultDiscountPct === 100 || firstPaymentStatus === 'Exento / Beca';

      let derivedStatus: EnrollmentStatus = 'Habilitado';
      if (isBeca) {
        derivedStatus = 'Becado / Bonificado';
      } else if (medicalStatus === 'Pendiente' || medicalStatus === 'Observado') {
        derivedStatus = 'Revisión Médica';
      } else if (firstPaymentStatus === 'Pendiente') {
        derivedStatus = 'Pendiente Documentación';
      }

      const docs = createDefaultDocsChecklist(isMinor).map((d) => ({
        ...d,
        verified:
          d.id === 'doc_med'
            ? medicalStatus === 'Vigente' || medicalStatus === 'Provisorio 15 días'
            : d.id === 'doc_pay'
            ? firstPaymentStatus !== 'Pendiente'
            : d.id === 'doc_dni'
            ? Boolean(dni.trim())
            : true,
      }));

      const defaultTpl = docTemplates.find((t) => t.isDefault) || docTemplates[0];
      const newRecord: EnrollmentRecord = {
        id: `enr_${Date.now()}`,
        legajoCode,
        enrollmentType,
        enrollmentDateISO: nowISO.slice(0, 10),
        emissionDateISO: nowISO.slice(0, 10),
        status: derivedStatus,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
        syncedToRoster: syncToCentral,
        smartQrCode: qrCode,
        fullName: fullName.trim(),
        dni: dni.trim(),
        nationality: 'Argentina',
        birthDateISO,
        isMinor,
        gender: 'Otro',
        email: email.trim() || 'Sin email informado',
        phone: phone.trim() || tutorPhone.trim() || 'Sin teléfono',
        address: 'Cargado desde Inscripción Rápida',
        discipline,
        activity: discipline,
        category,
        shirtSize: 'M',
        bloodType: 'O+',
        medicalInsurance: 'Declarada en recepción',
        allergiesOrNotes: 'Sin alergias declaradas.',
        medicalClearanceStatus: medicalStatus,
        medicalExpiryISO: '2027-12-31',
        emergencyContactName: tutorName.trim() || fullName.trim(),
        emergencyContactPhone: tutorPhone.trim() || phone.trim() || 'Sin teléfono',
        tutorName: isMinor ? tutorName.trim() : tutorName.trim() || '',
        tutorDni: tutorDni.trim(),
        tutorPhone: tutorPhone.trim(),
        tutorRelation: isMinor ? 'Padre / Madre / Tutor' : 'Titular',
        planId: planObj.id,
        planName: planObj.name,
        billingCycle,
        baseFee: planObj.monthlyFee,
        enrollmentFee: planObj.enrollmentFee,
        discountPercent: planObj.defaultDiscountPct,
        finalMonthlyFee: feeSummary.finalMonthlyFee,
        paymentMethod,
        firstPaymentStatus,
        lastPaymentDateISO: firstPaymentStatus === 'Pagado' ? nowISO.slice(0, 10) : undefined,
        amountPaid: firstPaymentStatus === 'Pagado' ? feeSummary.initialTotalDue : 0,
        docs,
        authorizations: {
          privacyPolicy: 'Aceptada',
          dataProcessing: 'Aceptada',
          institutionalRegulation: 'Aceptada',
          participation: 'Aceptada',
          photoVideo: 'Aceptada',
          acceptedAtISO: nowISO,
          legalDocVersion: defaultTpl?.legalDocVersion || 'v2026.1',
        },
        signatureAccepted: true,
        signedByName: isMinor ? tutorName.trim() || fullName.trim() : fullName.trim(),
        signerDni: isMinor ? tutorDni.trim() || dni.trim() : dni.trim(),
        sedeName: branchName,
        notes: notes.trim() || 'Alta generada desde Centro Rápido.',
        timeline: [
          {
            id: `tl_${Date.now()}`,
            atISO: nowISO,
            actor: user?.displayName || effectiveRole || 'Staff',
            note: `Inscripción rápida emitida (${derivedStatus}) · ${branchName} · ${planObj.name}`,
          },
        ],
      };

      const updatedStore = {
        ...latestStore,
        enrollments: [newRecord, ...latestStore.enrollments],
      };
      saveEnrollmentStoreLocal(activeInstitution.id, updatedStore);
      setStore(updatedStore);

      const memberRole =
        activeOrgProfile.adaptedRoles.find((r) =>
          ['Atleta/Deportista', 'Alumno', 'Usuario general'].includes(r.baseRole)
        )?.baseRole || 'Atleta/Deportista';

      let centralPersonId: string | undefined;
      if (syncToCentral) {
        const centralRes = await registry.upsertCentralPerson({
          fullName: newRecord.fullName,
          profileKind: activeInstitution.id.includes('gym') ? 'Socio Gym' : 'Deportista',
          roleTag: memberRole,
          sedeName: branchName,
          primaryDiscipline: newRecord.discipline,
          categoryName: newRecord.category,
          groupNames: [branchName],
          positionOrSpecialty: newRecord.discipline,
          status:
            derivedStatus === 'Habilitado' || derivedStatus === 'Becado / Bonificado'
              ? 'Habilitado'
              : 'Activo',
          medicalBadge: newRecord.medicalClearanceStatus === 'Vigente' ? 'Vigente' : 'Pendiente',
          feeStatus:
            firstPaymentStatus === 'Exento / Beca'
              ? 'Becado'
              : firstPaymentStatus === 'Pagado'
              ? 'Al día'
              : 'Pendiente',
          dni: newRecord.dni,
          birthDateISO: newRecord.birthDateISO,
          phone: newRecord.phone,
          email: email.trim(),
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
            title: `${newRecord.fullName} — ${newRecord.discipline}`.slice(0, 180),
            subtitle: `Legajo ${centralRes.person.legajoCode} · Apto ${newRecord.medicalClearanceStatus}`.slice(0, 240),
            category: newRecord.category.slice(0, 80),
            status:
              derivedStatus === 'Habilitado' || derivedStatus === 'Becado / Bonificado'
                ? 'Habilitado'
                : 'Activo',
            metricValue: `${currency} ${newRecord.finalMonthlyFee.toLocaleString('es-AR')}`.slice(0, 64),
          });
        }
      }

      await pushSubmoduleRecordToFirestore(activeInstitution.id, 'enrollment_records', {
        id: newRecord.id,
        personId: centralPersonId,
        recordType: 'legajo',
        title: `${newRecord.fullName} (${newRecord.legajoCode})`,
        status: newRecord.status,
        payload: {
          ...newRecord,
          centralPersonId,
        } as unknown as Record<string, unknown>,
      });

      logAudit(
        'Inscripción Integral Rápida',
        'inscripcion_integral',
        `${legajoCode} · ${newRecord.fullName} (${derivedStatus}) en ${discipline} / ${category}`
      );
      addNotification({
        title: `Alta Integral: ${newRecord.fullName}`,
        body: `${legajoCode} · ${discipline} · ${category} · ${derivedStatus}`,
        level: derivedStatus === 'Habilitado' ? 'info' : 'warning',
        moduleId: 'inscripcion_integral',
      });

      playResponderPing();
      setCreatedRecord(newRecord);
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const fieldCls = `w-full px-3 py-2 rounded-xl border text-xs outline-none transition-colors ${
    isDark
      ? 'bg-[#0B0E14] border-white/[0.1] text-white placeholder:text-slate-500 focus:border-emerald-500/50'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-emerald-500'
  }`;

  const modalContent = (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Inscripción Integral Rápida"
        className={`w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-[#0F131C] border-white/[0.1] text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
            isDark
              ? 'border-white/[0.08] bg-gradient-to-r from-[#161B28] via-[#121722] to-[#1A121C]'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-400 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-rose-400">
                <span>{activeInstitution.name}</span>
                <span>·</span>
                <span>Sincronizado con Padrón y Legajos</span>
              </div>
              <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate">
                Inscripción Integral Rápida
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigateTo('inscripcion_integral');
              }}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isDark
                  ? 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-slate-200'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              <span>Abrir Módulo Completo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana de inscripción"
              className={`p-2 rounded-xl border cursor-pointer transition-colors ${
                isDark
                  ? 'border-white/[0.1] bg-white/[0.04] hover:bg-rose-500/20 hover:border-rose-500/40 text-slate-300'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {createdRecord && (
            <div className="p-4 rounded-xl bg-emerald-500/12 border border-emerald-500/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-0.5">
                    <p className="font-bold text-emerald-300">
                      Inscripción registrada: {createdRecord.fullName} ({createdRecord.legajoCode})
                    </p>
                    <p className="font-mono text-[11px] text-emerald-200/85 flex items-center gap-2">
                      <QrCode className="w-3.5 h-3.5" />
                      <span>{createdRecord.smartQrCode} · {createdRecord.discipline} · {createdRecord.category} · {createdRecord.status}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Nueva Inscripción
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigateTo('inscripcion_integral');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Ver Legajo
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-emerald-500/25">
                <button
                  type="button"
                  onClick={() =>
                    setDocModalState({ open: true, mode: 'ficha', drawer: null, autoAction: null })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-white/5 hover:bg-white/10 text-emerald-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDocModalState({ open: true, mode: 'ficha', drawer: null, autoAction: 'print' })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-white/5 hover:bg-white/10 text-emerald-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Ficha</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDocModalState({ open: true, mode: 'ficha', drawer: null, autoAction: 'pdf' })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Descargar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDocModalState({ open: true, mode: 'ficha', drawer: 'versions', autoAction: null })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-white/5 hover:bg-white/10 text-emerald-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Descargar Copia</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDocModalState({ open: true, mode: 'ficha', drawer: 'share', autoAction: null })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-white/5 hover:bg-white/10 text-emerald-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Enviar Ficha</span>
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!isStaff && (
            <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/40 text-xs text-amber-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Tu rol actual no tiene permisos para crear altas administrativas en secretaría.</span>
            </div>
          )}

          {liveDuplicate && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Ya existe <strong>{liveDuplicate.person.fullName}</strong> ({liveDuplicate.person.legajoCode}) en el Padrón Central. Al guardar se actualizará sin duplicar.
              </span>
            </div>
          )}

          {/* Section 1: Personal & Sports */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-display font-bold uppercase tracking-wide text-rose-400 flex items-center gap-2">
                <Users className="w-3.5 h-3.5" />
                <span>1. Datos del Alumno / Deportista / Socio</span>
              </h3>
              <select
                value={enrollmentType}
                onChange={(e) => setEnrollmentType(e.target.value as EnrollmentTypeOption)}
                aria-label="Tipo de inscripción"
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                  isDark
                    ? 'bg-[#0B0E14] border-white/[0.12] text-slate-200'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <option value="Nueva inscripción">Nueva inscripción</option>
                <option value="Renovación">Renovación</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-400 mb-1">Nombre completo *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej: Sofía Álvarez"
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">DNI / Documento *</label>
                <input
                  type="text"
                  required
                  value={dni}
                  onChange={(e) => setDni(e.target.value)}
                  placeholder="Ej: 47890123"
                  className={`${fieldCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Fecha nacimiento ({age} años)
                </label>
                <input
                  type="date"
                  value={birthDateISO}
                  onChange={(e) => setBirthDateISO(e.target.value)}
                  className={`${fieldCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Teléfono / WhatsApp</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+54 9 11 ..."
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className={fieldCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Disciplina / Área</label>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className={fieldCls}
                >
                  {disciplineOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={fieldCls}
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">{activeOrgProfile.branchTerm}</label>
                <select
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className={fieldCls}
                >
                  {branchOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Guardian if minor */}
          {isMinor && (
            <div
              className={`p-3.5 rounded-xl border space-y-2.5 ${
                isDark ? 'bg-[#0B0E14] border-amber-500/30' : 'bg-amber-50/60 border-amber-200'
              }`}
            >
              <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>2. Responsable Legal (Menor de 18 años)</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={tutorName}
                  onChange={(e) => setTutorName(e.target.value)}
                  placeholder="Nombre del Padre/Madre/Tutor *"
                  className={fieldCls}
                />
                <input
                  type="text"
                  value={tutorDni}
                  onChange={(e) => setTutorDni(e.target.value)}
                  placeholder="DNI del Tutor"
                  className={`${fieldCls} font-mono`}
                />
                <input
                  type="text"
                  value={tutorPhone}
                  onChange={(e) => setTutorPhone(e.target.value)}
                  placeholder="Teléfono del Tutor *"
                  className={fieldCls}
                />
              </div>
            </div>
          )}

          {/* Section 3: Medical & Plan */}
          <div className="space-y-3">
            <h3 className="text-xs font-display font-bold uppercase tracking-wide text-emerald-400 flex items-center gap-2">
              <CreditCard className="w-3.5 h-3.5" />
              <span>{isMinor ? '3.' : '2.'} Apto Médico, Plan y Cobro Inicial</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <HeartPulse className="w-3 h-3 text-rose-400" />
                  <span>Apto Médico</span>
                </label>
                <select
                  value={medicalStatus}
                  onChange={(e) => setMedicalStatus(e.target.value as MedicalClearanceStatus)}
                  className={fieldCls}
                >
                  {MEDICAL_CLEARANCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-400 mb-1">Plan / Arancel</label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedPlanId(nextId);
                    const p = store.plans.find((pl) => pl.id === nextId);
                    if (p?.defaultDiscountPct === 100) {
                      setFirstPaymentStatus('Exento / Beca');
                    } else if (firstPaymentStatus === 'Exento / Beca') {
                      setFirstPaymentStatus('Pagado');
                    }
                  }}
                  className={fieldCls}
                >
                  {store.plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({currency} {p.monthlyFee.toLocaleString('es-AR')}/mes
                      {p.defaultDiscountPct > 0 ? ` · ${p.defaultDiscountPct}% off` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Periodicidad</label>
                <select
                  value={billingCycle}
                  onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                  className={fieldCls}
                >
                  <option value="Mensual">Mensual</option>
                  <option value="Trimestral">Trimestral (5% off)</option>
                  <option value="Anual">Anual (10% off)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Medio de Pago</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodOption)}
                  className={fieldCls}
                >
                  <option value="Débito Automático">Débito Automático</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Mercado Pago / QR">Mercado Pago / QR</option>
                  <option value="Efectivo / Caja">Efectivo / Caja</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Estado Pago Inicial</label>
                <select
                  value={firstPaymentStatus}
                  onChange={(e) =>
                    setFirstPaymentStatus(e.target.value as 'Pagado' | 'Pendiente' | 'Exento / Beca')
                  }
                  className={fieldCls}
                >
                  <option value="Pagado">Pagado</option>
                  <option value="Pendiente">Pendiente</option>
                  <option value="Exento / Beca">Exento / Beca</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToCentral}
                  onChange={(e) => setSyncToCentral(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Incorporar automáticamente al Padrón Central y lista de Asistencia</span>
              </label>
            </div>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observación opcional (ej: talle, beca, club anterior)..."
              className={fieldCls}
            />
          </div>

          {/* Summary & Actions */}
          <div
            className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="text-xs space-y-0.5">
              <p className="text-slate-400">
                Cuota neta: <strong className="text-slate-100 dark:text-white font-mono tabular-nums">{currency} {feeSummary.finalMonthlyFee.toLocaleString('es-AR')}</strong> · Matrícula: <strong className="font-mono tabular-nums">{currency} {(selectedPlan?.enrollmentFee || 0).toLocaleString('es-AR')}</strong>
              </p>
              <p className="text-[11px] text-emerald-400 font-mono tabular-nums">
                Total inicial ({billingCycle}): {currency} {feeSummary.initialTotalDue.toLocaleString('es-AR')}
              </p>
            </div>

            <button
              type="submit"
              disabled={saving || !isStaff}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{saving ? 'Guardando Legajo...' : 'Registrar Inscripción'}</span>
            </button>
          </div>
        </form>
      </div>

      <EnrollmentDocumentModal
        open={docModalState.open}
        initialMode={docModalState.mode}
        initialDrawer={docModalState.drawer}
        autoAction={docModalState.autoAction}
        record={createdRecord}
        allRecords={store.enrollments}
        institution={activeInstitution}
        templates={docTemplates}
        isStaff={isStaff}
        actorUid={user?.uid || 'local_staff'}
        actorName={user?.displayName || 'Staff Secretaría'}
        actorRole={effectiveRole}
        onClose={() =>
          setDocModalState({ open: false, mode: 'ficha', drawer: null, autoAction: null })
        }
        onAuditLog={logAudit}
        onNotify={addNotification}
      />
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
