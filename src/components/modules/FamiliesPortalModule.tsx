import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertCircle,
  Bell,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  FileSignature,
  HeartPulse,
  Home,
  Lock,
  MessageSquare,
  PenTool,
  Phone,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Send,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  AUTHORIZATION_CATEGORIES,
  AuthorizationCategory,
  FamiliesPortalStoreState,
  FamilyAuthorization,
  FamilyDependent,
  FamilyFeeInvoice,
  buildSeedFamiliesStore,
  exportFamiliesCSV,
} from '../../lib/familiesUtils';
import {
  isStaffRosterRole,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';
import { Stage4CapabilityWorkbench } from './shared/Stage4CapabilityWorkbench';
import { Stage5CapabilityWorkbench } from './shared/Stage5CapabilityWorkbench';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage11CapabilityWorkbench } from './shared/Stage11CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

type FamiliesTab =
  | 'resumen'
  | 'autorizaciones'
  | 'asistencia_retiro'
  | 'cuotas'
  | 'mensajes'
  | 'informes_ax03'
  | 'pf_ax04'
  | 'kine_ax05'
  | 'nutri_ax06'
  | 'cocina_ax07'
  | 'educacion_ax11'
  | 'arte_ax13'
  | 'natacion_ax14'
  | 'artes_marciales_ax15'
  | 'wellness_ax17'
  | 'colonia_ax20';

export const FamiliesPortalModule: React.FC = () => {
  const {
    user,
    effectiveRole,
    theme,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    setSignaturePadOpen,
    lastSignatureDataUrl,
    setLastSignatureDataUrl,
    navigateTo,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const currency = activeInstitution.currency || 'ARS$';
  const currentUserName = user?.displayName || 'Jorge Valenzuela';
  const storageKey = `sportpro_families_v2_${activeInstitution.id}`;
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const hydrateStore = (raw: string | null): FamiliesPortalStoreState => {
    const seed = buildSeedFamiliesStore(activeInstitution.id, activeInstitution.name);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<FamiliesPortalStoreState>;
      if (parsed && Array.isArray(parsed.families) && parsed.families.length > 0) {
        return {
          families: parsed.families,
          authorizations: Array.isArray(parsed.authorizations)
            ? parsed.authorizations
            : seed.authorizations,
          justifications: Array.isArray(parsed.justifications)
            ? parsed.justifications
            : seed.justifications,
          invoices: Array.isArray(parsed.invoices) ? parsed.invoices : seed.invoices,
          circulars: Array.isArray(parsed.circulars) ? parsed.circulars : seed.circulars,
          messages: Array.isArray(parsed.messages) ? parsed.messages : seed.messages,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<FamiliesPortalStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedFamiliesStore(activeInstitution.id, activeInstitution.name);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedFamiliesStore(activeInstitution.id, activeInstitution.name));
    }
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, store]);

  const [activeTab, setActiveTab] = useState<FamiliesTab>('resumen');
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>(
    () => store.families[0]?.id || ''
  );
  const [toastMsg, setToastMsg] = useState('');

  // Guardian-scoped families isolation: non-staff users only view their own linked family
  const visibleFamilies = useMemo(() => {
    if (isStaff) return store.families;
    const myEmail = user?.email?.toLowerCase();
    const matched = store.families.filter(
      (f) =>
        (myEmail && f.tutorEmail.toLowerCase() === myEmail) ||
        registry.familyLinks.some((fl) => fl.id === f.id)
    );
    if (matched.length > 0) return matched;
    return store.families.slice(0, 1);
  }, [isStaff, store.families, user?.email, registry.familyLinks]);

  useEffect(() => {
    if (
      visibleFamilies.length > 0 &&
      !visibleFamilies.some((f) => f.id === selectedFamilyId)
    ) {
      setSelectedFamilyId(visibleFamilies[0].id);
    }
  }, [visibleFamilies, selectedFamilyId]);

  const activeFamily = useMemo(
    () => visibleFamilies.find((f) => f.id === selectedFamilyId) || visibleFamilies[0] || null,
    [visibleFamilies, selectedFamilyId]
  );

  // Digital signature tracking for authorizations (persists to Firestore metadata without raw base64)
  const [signingAuthId, setSigningAuthId] = useState<string | null>(null);
  useEffect(() => {
    if (signingAuthId && lastSignatureDataUrl) {
      const targetAuth = store.authorizations.find((a) => a.id === signingAuthId);
      const signerName = activeFamily?.tutorName || currentUserName;
      const signedAtISO = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        authorizations: prev.authorizations.map((a) =>
          a.id === signingAuthId
            ? {
                ...a,
                status: 'Autorizado',
                signedBy: signerName,
                signedAtISO,
                signatureDataUrl: lastSignatureDataUrl,
              }
            : a
        ),
      }));
      if (targetAuth && activeFamily) {
        void registry.upsertFamilyAuthorization({
          id: targetAuth.id,
          familyId: activeFamily.id,
          guardianUid: user?.uid || 'demo_fam_1',
          minorPersonId: targetAuth.dependentId,
          minorName: targetAuth.dependentName,
          category: targetAuth.category,
          title: targetAuth.title,
          eventDateISO: targetAuth.eventDateISO,
          location: targetAuth.location,
          description: targetAuth.description,
          status: 'Autorizado',
          signedByUid: user?.uid || 'demo_fam_1',
          signedByName: signerName,
          signedAtISO,
          signatureRef: `sig-verified://${activeFamily.id}/${targetAuth.id}`,
        });
      }
      logAudit(
        'Firma Autorización Familiar',
        'portal_familias',
        `Autorización ${signingAuthId} firmada digitalmente.`
      );
      showToast('Autorización firmada digitalmente y respaldada en Firestore.');
      setSigningAuthId(null);
      setLastSignatureDataUrl('');
    }
  }, [
    signingAuthId,
    lastSignatureDataUrl,
    activeFamily,
    currentUserName,
    logAudit,
    setLastSignatureDataUrl,
    store.authorizations,
    user?.uid,
    registry,
  ]);

  // Modal: Register Guardian / Responsable
  const [respModalOpen, setRespModalOpen] = useState(false);
  const [respName, setRespName] = useState('');
  const [respDni, setRespDni] = useState('');
  const [respPhone, setRespPhone] = useState('');
  const [respEmail, setRespEmail] = useState('');
  const [respRelation, setRespRelation] = useState('Madre / Padre');

  // Modal: Link/Add Dependent
  const [depModalOpen, setDepModalOpen] = useState(false);
  const [depName, setDepName] = useState('');
  const [depDni, setDepDni] = useState('');
  const [depAge, setDepAge] = useState(14);
  const [depDiscipline, setDepDiscipline] = useState('Fútbol Formativo');
  const [depCategory, setDepCategory] = useState('Fútbol Juvenil Sub-18');
  const [depFee, setDepFee] = useState(28000);
  const [depMedia, setDepMedia] = useState<MediaAttachment[]>([]);

  // Modal: New Circular
  const [circModalOpen, setCircModalOpen] = useState(false);
  const [circTitle, setCircTitle] = useState('');
  const [circAudience, setCircAudience] = useState('Todas las Familias y Tutores');
  const [circPriority, setCircPriority] = useState<'Informativa' | 'Importante' | 'Urgente'>('Importante');
  const [circBody, setCircBody] = useState('');
  const [circMedia, setCircMedia] = useState<MediaAttachment[]>([]);

  // Authorization Composer
  const [authTitle, setAuthTitle] = useState('');
  const [authCategory, setAuthCategory] = useState<AuthorizationCategory>('Gira / Viaje Deportivo');
  const [authDepId, setAuthDepId] = useState('');
  const [authDate, setAuthDate] = useState(new Date().toISOString().slice(0, 10));
  const [authLocation, setAuthLocation] = useState('');
  const [authDesc, setAuthDesc] = useState('');
  const [authMedia, setAuthMedia] = useState<MediaAttachment[]>([]);

  // Absence Justification Composer
  const [justDepId, setJustDepId] = useState('');
  const [justDate, setJustDate] = useState(new Date().toISOString().slice(0, 10));
  const [justReason, setJustReason] = useState<
    'Certificado Médico' | 'Compromiso Escolar' | 'Viaje Familiar' | 'Otro'
  >('Certificado Médico');
  const [justDetail, setJustDetail] = useState('');
  const [justMedia, setJustMedia] = useState<MediaAttachment[]>([]);

  // Pickup Contact Composer
  const [pkName, setPkName] = useState('');
  const [pkDni, setPkDni] = useState('');
  const [pkRelation, setPkRelation] = useState('Familiar Autorizado');
  const [pkPhone, setPkPhone] = useState('');
  const [pkMedia, setPkMedia] = useState<MediaAttachment[]>([]);

  // Fee Payment / Receipt Upload Composer
  const [payingInvoice, setPayingInvoice] = useState<FamilyFeeInvoice | null>(null);
  const [payMethod, setPayMethod] = useState('Transferencia Bancaria');
  const [payMedia, setPayMedia] = useState<MediaAttachment[]>([]);

  // Messaging Composer
  const [msgTargetArea, setMsgTargetArea] = useState<
    'Cuerpo Técnico' | 'Administración' | 'Área Médica'
  >('Cuerpo Técnico');
  const [msgDepName, setMsgDepName] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgMedia, setMsgMedia] = useState<MediaAttachment[]>([]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  // Sync default dependent IDs when switching family
  useEffect(() => {
    const firstDep = activeFamily?.dependents[0];
    if (firstDep) {
      setAuthDepId((prev) =>
        activeFamily.dependents.some((d) => d.id === prev) ? prev : firstDep.id
      );
      setJustDepId((prev) =>
        activeFamily.dependents.some((d) => d.id === prev) ? prev : firstDep.id
      );
      setMsgDepName((prev) =>
        activeFamily.dependents.some((d) => d.fullName === prev) ? prev : firstDep.fullName
      );
    }
  }, [activeFamily]);

  const familyDependentIds = useMemo(
    () => new Set((activeFamily?.dependents || []).map((d) => d.id)),
    [activeFamily]
  );

  const familyAuthorizations = useMemo(
    () => store.authorizations.filter((a) => familyDependentIds.has(a.dependentId)),
    [store.authorizations, familyDependentIds]
  );

  const familyJustifications = useMemo(
    () => store.justifications.filter((j) => familyDependentIds.has(j.dependentId)),
    [store.justifications, familyDependentIds]
  );

  const familyInvoices = useMemo(
    () => store.invoices.filter((inv) => familyDependentIds.has(inv.dependentId)),
    [store.invoices, familyDependentIds]
  );

  const familyMessages = useMemo(() => {
    const names = new Set((activeFamily?.dependents || []).map((d) => d.fullName));
    return store.messages.filter((m) => names.has(m.dependentName));
  }, [store.messages, activeFamily]);

  // KPIs
  const kpis = useMemo(() => {
    const deps = activeFamily?.dependents || [];
    const pendingAuth = familyAuthorizations.filter((a) => a.status === 'Pendiente de Firma').length;
    const pendingBalance = familyInvoices
      .filter((inv) => inv.status !== 'Pagada')
      .reduce((acc, inv) => acc + inv.finalAmountARS, 0);
    const avgAttendance =
      deps.length > 0
        ? Math.round(deps.reduce((acc, d) => acc + d.attendancePct, 0) / deps.length)
        : 0;

    return {
      dependentsCount: deps.length,
      pendingAuth,
      pendingBalance,
      avgAttendance,
    };
  }, [activeFamily, familyAuthorizations, familyInvoices]);

  // Roster items available to link
  const linkableRoster = useMemo(
    () =>
      moduleItems.filter(
        (i) =>
          i.institutionId === activeInstitution.id &&
          !i.deleted &&
          (i.moduleId === 'personas' || i.areaId === 'area_personas')
      ),
    [moduleItems, activeInstitution.id]
  );

  // Add Dependent to Family
  const handleAddDependent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamily || !depName.trim()) return;

    const siblingIdx = activeFamily.dependents.length;
    const discountPct = siblingIdx === 0 ? 0 : siblingIdx === 1 ? 15 : 25;
    const finalAmount = Math.round((Number(depFee) || 28000) * (1 - discountPct / 100));
    const depId = `dep_${Date.now()}`;

    const newDep: FamilyDependent = {
      id: depId,
      fullName: depName.trim(),
      dni: depDni.trim() || 'S/D',
      age: Number(depAge) || 14,
      category: depCategory.trim() || 'General',
      discipline: depDiscipline.trim() || 'Deporte',
      coachName: 'Cuerpo Técnico Institucional',
      attendancePct: 100,
      medicalStatus: 'Vigente',
      medicalExpiryISO: '2027-08-31',
      nextActivity: 'Próximo entrenamiento confirmado',
      monthlyFeeARS: Number(depFee) || 28000,
      siblingDiscountPct: discountPct,
    };

    const newInvoice: FamilyFeeInvoice = {
      id: `inv_${Date.now()}`,
      periodLabel: 'Diciembre 2026',
      dependentId: depId,
      dependentName: newDep.fullName,
      concept:
        discountPct > 0
          ? `Cuota Mensual ${newDep.discipline} (Bonificación ${discountPct}% Hermanos)`
          : `Cuota Mensual ${newDep.discipline}`,
      baseAmountARS: newDep.monthlyFeeARS,
      discountPct,
      finalAmountARS: finalAmount,
      dueDateISO: '2026-12-20',
      status: 'Pendiente',
    };

    setStore((prev) => ({
      ...prev,
      families: prev.families.map((f) =>
        f.id === activeFamily.id
          ? { ...f, dependents: [...f.dependents, newDep] }
          : f
      ),
      invoices: [newInvoice, ...prev.invoices],
    }));

    if (depMedia.length > 0) {
      saveEntityMedia(depId, depMedia);
    }

    const birthYear = Math.max(1980, new Date().getFullYear() - newDep.age);
    const centralRes = await registry.upsertCentralPerson({
      fullName: newDep.fullName,
      profileKind: 'Deportista',
      roleTag: 'Alumno',
      primaryDiscipline: newDep.discipline,
      categoryName: newDep.category,
      positionOrSpecialty: newDep.discipline,
      status: 'Habilitado',
      guardianUids: [user?.uid || 'demo_fam_1'],
      dni: newDep.dni,
      birthDateISO: `${birthYear}-05-15`,
      phone: activeFamily.tutorPhone,
      email: activeFamily.tutorEmail,
      guardianName: activeFamily.tutorName,
      guardianDni: activeFamily.tutorDni,
      guardianPhone: activeFamily.tutorPhone,
      guardianEmail: activeFamily.tutorEmail,
      guardianRelation: 'Madre / Padre / Tutor',
      allowUpdateExisting: true,
    });

    const updatedFamilyDeps = [...activeFamily.dependents, newDep];
    await registry.upsertFamilyLink({
      id: activeFamily.id,
      guardianUid: user?.uid || 'demo_fam_1',
      familyTitle: activeFamily.familyTitle,
      guardianName: activeFamily.tutorName,
      guardianDni: activeFamily.tutorDni,
      guardianPhone: activeFamily.tutorPhone,
      guardianEmail: activeFamily.tutorEmail,
      relation: 'Madre / Padre / Tutor',
      dependentPersonIds: updatedFamilyDeps.map((d) =>
        d.id === depId ? centralRes.person.id : d.id
      ),
      dependentsSummary: updatedFamilyDeps.map((d) => ({
        personId: d.id === depId ? centralRes.person.id : d.id,
        name: d.fullName,
        birthDateISO: `${Math.max(1980, new Date().getFullYear() - d.age)}-05-15`,
        category: d.category,
        discipline: d.discipline,
        medicalBadge: d.medicalStatus === 'Vigente' ? 'Vigente' : 'Pendiente',
        feeStatus: 'Al día',
        attendancePct: d.attendancePct,
        minorProtected: d.age < 18,
      })),
      pickupContacts: activeFamily.pickupContacts.map((pk) => ({
        id: pk.id,
        name: pk.fullName,
        dni: pk.dni,
        phone: pk.phone,
        relation: pk.relation,
        active: pk.active,
      })),
      status: 'Activo',
    });

    if (centralRes.status === 'created') {
      await createModuleItem({
        moduleId: 'personas',
        areaId: 'area_personas',
        title: `${newDep.fullName} — ${newDep.category}`,
        subtitle: `Legajo ${centralRes.person.legajoCode} · Tutor: ${activeFamily.tutorName} · Portal de Familias`,
        category: newDep.category,
        status: 'Habilitado',
        metricValue: `${currency} ${finalAmount.toLocaleString('es-AR')}`,
        mediaAttachments: depMedia,
      });
    }

    setDepName('');
    setDepDni('');
    setDepMedia([]);
    setDepModalOpen(false);
    showToast(
      `${newDep.fullName} vinculado a ${activeFamily.familyTitle} y Padrón Central (${centralRes.person.legajoCode})${
        discountPct > 0 ? ` con ${discountPct}% bonificación por hermanos` : ''
      }.`
    );
  };

  const handleRegisterGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respName.trim() || !respDni.trim()) return;
    const famId = `fam_${Date.now()}`;
    const familyTitle = `Familia ${respName.trim().split(' ').slice(-1)[0] || respName.trim()}`;
    const newFam = {
      id: famId,
      familyTitle,
      tutorName: respName.trim(),
      tutorDni: respDni.trim(),
      tutorPhone: respPhone.trim() || 'S/D',
      tutorEmail: respEmail.trim() || user?.email || '',
      dependents: [],
      pickupContacts: [],
    };
    setStore((prev) => ({
      ...prev,
      families: [newFam, ...prev.families],
    }));
    setSelectedFamilyId(famId);

    await registry.upsertFamilyLink({
      id: famId,
      guardianUid: user?.uid || `fam_uid_${Date.now()}`,
      familyTitle,
      guardianName: newFam.tutorName,
      guardianDni: newFam.tutorDni,
      guardianPhone: newFam.tutorPhone,
      guardianEmail: newFam.tutorEmail,
      relation: respRelation,
      dependentPersonIds: [],
      dependentsSummary: [],
      pickupContacts: [],
      status: 'Activo',
    });

    await registry.upsertCentralPerson({
      fullName: newFam.tutorName,
      profileKind: 'Padre/Tutor',
      roleTag: 'Usuario general',
      primaryDiscipline: 'Familias & Tutores',
      categoryName: 'Responsable Familiar',
      positionOrSpecialty: respRelation,
      status: 'Activo',
      dni: newFam.tutorDni,
      birthDateISO: '1982-05-15',
      phone: newFam.tutorPhone,
      email: newFam.tutorEmail,
      guardianName: newFam.tutorName,
      guardianDni: newFam.tutorDni,
      guardianPhone: newFam.tutorPhone,
      guardianEmail: newFam.tutorEmail,
      guardianRelation: respRelation,
      allowUpdateExisting: true,
    });

    setRespName('');
    setRespDni('');
    setRespPhone('');
    setRespEmail('');
    setRespModalOpen(false);
    showToast(`Responsable ${newFam.tutorName} registrado y conectado en Firestore.`);
  };

  // Publish Circular
  const handleCreateCircular = (e: React.FormEvent) => {
    e.preventDefault();
    if (!circTitle.trim() || !circBody.trim()) return;
    const circId = `circ_${Date.now()}`;
    setStore((prev) => ({
      ...prev,
      circulars: [
        {
          id: circId,
          title: circTitle.trim(),
          audience: circAudience,
          author: currentUserName,
          priority: circPriority,
          body: circBody.trim(),
          acknowledgedBy: [],
          createdAtISO: new Date().toISOString(),
        },
        ...prev.circulars,
      ],
    }));
    if (circMedia.length > 0) {
      saveEntityMedia(circId, circMedia);
    }
    addNotification({
      title: `Circular Familias: ${circTitle.trim()}`,
      body: circBody.trim(),
      level: circPriority === 'Urgente' ? 'warning' : 'info',
      category: 'Sistema',
      moduleId: 'portal_familias',
      source: 'Portal de Familias',
    });
    setCircTitle('');
    setCircBody('');
    setCircMedia([]);
    setCircModalOpen(false);
    showToast('Circular oficial publicada para las familias.');
  };

  const handleAcknowledgeCircular = (circId: string) => {
    const actor = activeFamily?.tutorName || currentUserName;
    setStore((prev) => ({
      ...prev,
      circulars: prev.circulars.map((c) =>
        c.id === circId && !c.acknowledgedBy.includes(actor)
          ? { ...c, acknowledgedBy: [...c.acknowledgedBy, actor] }
          : c
      ),
    }));
    showToast('Lectura confirmada.');
  };

  // Create Authorization
  const handleCreateAuthorization = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authTitle.trim() || !authDepId) return;
    const dep = activeFamily?.dependents.find((d) => d.id === authDepId);
    if (!dep) return;

    const authId = `auth_${Date.now()}`;
    const newAuth: FamilyAuthorization = {
      id: authId,
      title: authTitle.trim(),
      category: authCategory,
      dependentId: dep.id,
      dependentName: dep.fullName,
      eventDateISO: authDate,
      location: authLocation.trim() || activeInstitution.name,
      description: authDesc.trim() || 'Autorización institucional requerida para participación.',
      status: 'Pendiente de Firma',
      createdAtISO: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      authorizations: [newAuth, ...prev.authorizations],
    }));
    if (authMedia.length > 0) {
      saveEntityMedia(authId, authMedia);
    }
    if (activeFamily) {
      void registry.upsertFamilyAuthorization({
        id: authId,
        familyId: activeFamily.id,
        guardianUid: user?.uid || 'demo_fam_1',
        minorPersonId: dep.id,
        minorName: dep.fullName,
        category: newAuth.category,
        title: newAuth.title,
        eventDateISO: newAuth.eventDateISO,
        location: newAuth.location,
        description: newAuth.description,
        status: 'Pendiente',
      });
    }
    setAuthTitle('');
    setAuthLocation('');
    setAuthDesc('');
    setAuthMedia([]);
    showToast(`Solicitud de autorización enviada y persistida para ${dep.fullName}.`);
  };

  // Submit Absence Justification
  const handleSubmitJustification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!justDepId || !justDetail.trim()) return;
    const dep = activeFamily?.dependents.find((d) => d.id === justDepId);
    if (!dep) return;

    const justId = `just_${Date.now()}`;
    setStore((prev) => ({
      ...prev,
      justifications: [
        {
          id: justId,
          dependentId: dep.id,
          dependentName: dep.fullName,
          dateISO: justDate,
          reasonType: justReason,
          detail: justDetail.trim(),
          status: 'Recibido',
          submittedBy: activeFamily?.tutorName || currentUserName,
          createdAtISO: new Date().toISOString(),
        },
        ...prev.justifications,
      ],
    }));
    if (justMedia.length > 0) {
      saveEntityMedia(justId, justMedia);
    }
    addNotification({
      title: `Aviso de Inasistencia: ${dep.fullName}`,
      body: `${justDate} · ${justReason}: ${justDetail.trim()}`,
      level: 'info',
      category: justReason === 'Certificado Médico' ? 'Salud & Médica' : 'Sistema',
      moduleId: 'asistencia',
      source: 'Portal de Familias',
    });
    setJustDetail('');
    setJustMedia([]);
    showToast('Aviso de inasistencia enviado a Asistencia y Cuerpo Técnico.');
  };

  // Add Pickup Contact
  const handleAddPickupContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamily || !pkName.trim() || !pkDni.trim()) return;
    const pkId = `pk_${Date.now()}`;
    const newContact = {
      id: pkId,
      fullName: pkName.trim(),
      dni: pkDni.trim(),
      relation: pkRelation.trim() || 'Autorizado',
      phone: pkPhone.trim() || 'S/D',
      active: true,
      createdAtISO: new Date().toISOString(),
    };
    const nextContacts = [...activeFamily.pickupContacts, newContact];
    setStore((prev) => ({
      ...prev,
      families: prev.families.map((f) =>
        f.id === activeFamily.id ? { ...f, pickupContacts: nextContacts } : f
      ),
    }));
    void registry.upsertFamilyLink({
      id: activeFamily.id,
      guardianUid: user?.uid || 'demo_fam_1',
      familyTitle: activeFamily.familyTitle,
      guardianName: activeFamily.tutorName,
      guardianDni: activeFamily.tutorDni,
      guardianPhone: activeFamily.tutorPhone,
      guardianEmail: activeFamily.tutorEmail,
      relation: 'Madre / Padre / Tutor',
      dependentPersonIds: activeFamily.dependents.map((d) => d.id),
      dependentsSummary: activeFamily.dependents.map((d) => ({
        personId: d.id,
        name: d.fullName,
        birthDateISO: `${Math.max(1980, new Date().getFullYear() - d.age)}-05-15`,
        category: d.category,
        discipline: d.discipline,
        medicalBadge: d.medicalStatus === 'Vigente' ? 'Vigente' : 'Pendiente',
        feeStatus: 'Al día',
        attendancePct: d.attendancePct,
        minorProtected: d.age < 18,
      })),
      pickupContacts: nextContacts.map((pk) => ({
        id: pk.id,
        name: pk.fullName,
        dni: pk.dni,
        phone: pk.phone,
        relation: pk.relation,
        active: pk.active,
      })),
      status: 'Activo',
    });
    if (pkMedia.length > 0) {
      saveEntityMedia(pkId, pkMedia);
    }
    setPkName('');
    setPkDni('');
    setPkPhone('');
    setPkMedia([]);
    showToast('Persona autorizada guardada en el control de retiro seguro.');
  };

  // Inform / Register Fee Payment
  const handleConfirmFeePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    setStore((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === payingInvoice.id
          ? {
              ...inv,
              status: 'Pagada',
              paymentMethod: payMethod,
              paidAtISO: new Date().toISOString(),
            }
          : inv
      ),
    }));
    if (payMedia.length > 0) {
      saveEntityMedia(payingInvoice.id, payMedia);
    }
    logAudit(
      'Pago Cuota Familiar',
      'portal_familias',
      `Comprobante registrado para ${payingInvoice.dependentName} (${currency} ${payingInvoice.finalAmountARS}).`
    );
    setPayingInvoice(null);
    setPayMedia([]);
    showToast('Pago y comprobante registrados en el estado de cuenta familiar.');
  };

  // Send Family Message
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim()) return;
    const msgId = `fmsg_${Date.now()}`;
    setStore((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: msgId,
          senderName: activeFamily?.tutorName || currentUserName,
          senderRole: 'Familia / Tutor',
          dependentName: msgDepName || activeFamily?.dependents[0]?.fullName || 'General',
          targetArea: msgTargetArea,
          body: msgBody.trim(),
          createdAtISO: new Date().toISOString(),
        },
      ],
    }));
    if (msgMedia.length > 0) {
      saveEntityMedia(msgId, msgMedia);
    }
    setMsgBody('');
    setMsgMedia([]);
    showToast(`Mensaje enviado a ${msgTargetArea}.`);
  };

  // Surface tokens
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const modalCard = isDark
    ? 'bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'bg-white border border-slate-200 text-slate-900 shadow-2xl';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none transition-colors'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none transition-colors';

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title="Portal de Familias & Tutores"
        subtitle={`04. Personas y Plantel · ${activeInstitution.crestInitials} · Autorizaciones digitales, retiro seguro, justificativos y cuotas por hermanos`}
        icon={<Home className="w-5 h-5 text-rose-200" />}
        helpId="portal_familias"
        rightSlot={
          <>
            {visibleFamilies.length > 1 ? (
              <select
                value={selectedFamilyId}
                onChange={(e) => setSelectedFamilyId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-white/25 bg-black/35 text-white text-xs font-semibold outline-none cursor-pointer"
              >
                {visibleFamilies.map((fam) => (
                  <option key={fam.id} value={fam.id} className="bg-slate-900 text-white">
                    {fam.familyTitle} ({fam.dependents.length})
                  </option>
                ))}
              </select>
            ) : (
              <span className="px-3 py-2 rounded-lg border border-white/25 bg-black/35 text-white text-xs font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>{activeFamily?.familyTitle || 'Grupo Familiar Protegido'}</span>
              </span>
            )}

            {activeFamily && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    exportFamiliesCSV(
                      activeFamily,
                      familyInvoices,
                      familyAuthorizations,
                      activeInstitution.name
                    )
                  }
                  className="px-3 py-2 rounded-lg border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <HelpInfoButton helpId="portal_familias.btn_csv" label="Exportar CSV familiar" size="xs" />
              </div>
            )}

            {isStaff && (
              <>
                <BulkImportButton
                  moduleId="familias"
                  alternateModuleIds={['familias', 'padron_central']}
                  variant="banner"
                />
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCircModalOpen(true)}
                    className="px-3.5 py-2 rounded-lg border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5 text-amber-400" />
                    <span>Nueva Circular</span>
                  </button>
                  <HelpInfoButton helpId="portal_familias.btn_circular" label="Nueva Circular" size="xs" />
                </div>
              </>
            )}

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRespModalOpen(true)}
                className="px-3.5 py-2 rounded-lg border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>Registrar Responsable</span>
              </button>
              <HelpInfoButton helpId="portal_familias.btn_responsable" label="Registrar Responsable" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDepModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-white text-rose-700 hover:bg-rose-50 transition-colors text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Vincular Hijo / Familiar</span>
              </button>
              <HelpInfoButton helpId="portal_familias.btn_vincular" label="Vincular Hijo o Familiar" size="xs" />
            </div>
          </>
        }
      />

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <NeonKpiCard
          label="Grupo Familiar"
          value={kpis.dependentsCount}
          secondaryValue={activeFamily?.tutorName}
          subtitle="Deportistas vinculados al tutor"
          accentColor="#3B7DDD"
          visualKey="familia"
          indexSeed={0}
          icon={<Users className="w-4 h-4" />}
          helpId="portal_familias.kpi_grupo"
        />

        <NeonKpiCard
          label="Firmas Pendientes"
          value={kpis.pendingAuth}
          secondaryValue="Autorizaciones"
          subtitle="Permisos de giras, traslados y ficha"
          accentColor="#C68A32"
          visualKey="autorizacion"
          indexSeed={1}
          icon={<FileSignature className="w-4 h-4" />}
          helpId="portal_familias.kpi_firmas"
        />

        <NeonKpiCard
          label="Presentismo Promedio"
          value={`${kpis.avgAttendance}%`}
          secondaryValue="Asistencia mes"
          subtitle="Seguimiento de entrenamientos"
          accentColor="#2E8B6D"
          visualKey="asistencia"
          indexSeed={2}
          icon={<CalendarCheck className="w-4 h-4" />}
          helpId="portal_familias.kpi_presentismo"
        />

        <NeonKpiCard
          label="Saldo Pendiente"
          value={`${currency} ${kpis.pendingBalance.toLocaleString('es-AR')}`}
          subtitle="Estado de cuotas y aranceles"
          subtitleAccent={kpis.pendingBalance > 0}
          accentColor="#C83246"
          visualKey="cuota"
          indexSeed={3}
          icon={<Receipt className="w-4 h-4" />}
          helpId="portal_familias.kpi_saldo"
        />
      </div>

      {/* Workspace Tabs */}
      <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-1.5 flex flex-wrap items-center gap-1 ${cardSurface}`}>
        {[
          { id: 'resumen', label: 'Grupo Familiar & Circulares', icon: Users },
          { id: 'autorizaciones', label: 'Autorizaciones & Firmas', icon: FileSignature },
          { id: 'asistencia_retiro', label: 'Inasistencias & Retiro Seguro', icon: ShieldCheck },
          { id: 'cuotas', label: 'Cuotas & Bonificación Hermanos', icon: CreditCard },
          { id: 'mensajes', label: 'Mensajería con Staff', icon: MessageSquare },
          { id: 'informes_ax03', label: 'Informes de Sesión', icon: FileCheck2 },
          { id: 'pf_ax04', label: 'Evaluaciones & Hábitos', icon: ShieldCheck },
          { id: 'kine_ax05', label: 'Kinesiología & Consentimientos', icon: HeartPulse },
          { id: 'nutri_ax06', label: 'Nutrición & Menores', icon: ShieldCheck },
          { id: 'cocina_ax07', label: 'Cocina, Viandas & Cursos', icon: Users },
          { id: 'educacion_ax11', label: 'Familias, Trayectoria & Inclusión', icon: ShieldCheck },
          { id: 'arte_ax13', label: 'Arte, Muestras & Consentimiento Imagen', icon: ShieldCheck },
          { id: 'natacion_ax14', label: 'Natatorio, Vestuarios & Progreso', icon: ShieldCheck },
          { id: 'artes_marciales_ax15', label: 'Dojo, Contacto & Salvaguarda', icon: ShieldCheck },
          { id: 'wellness_ax17', label: 'Recuperación & Cabinas Menores', icon: ShieldCheck },
          { id: 'colonia_ax20', label: 'Colonias, Salidas & Campamento', icon: ShieldCheck },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <div key={t.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(t.id as FamiliesTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white font-semibold'
                    : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
              <HelpInfoButton helpId={`portal_familias.tab_${t.id}`} label={t.label} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: RESUMEN FAMILIAR & CIRCULARES */}
      {activeTab === 'resumen' && activeFamily && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 text-xs">
          {/* Dependents Grid */}
          <div className="xl:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Deportistas / Alumnos en {activeFamily.familyTitle}
              </h2>
              <span className={`text-[11px] font-mono ${mutedText}`}>
                Tutor: {activeFamily.tutorName} · {activeFamily.tutorPhone}
              </span>
            </div>

            {activeFamily.dependents.map((dep, idx) => (
              <div
                key={dep.id}
                style={{ '--neon-accent': ['#2E8B6D', '#3B7DDD', '#735EC2', '#C96846'][idx % 4] } as React.CSSProperties}
                className={`p-4 space-y-3 ${cardSurface}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>
                      <span>{dep.discipline}</span>
                      <span> · </span>
                      <span>{dep.category}</span>
                      <span> · </span>
                      <span className="font-mono">DNI {dep.dni}</span>
                    </div>
                    <h3 className="text-base font-display font-bold mt-0.5">
                      {dep.fullName}{' '}
                      <span className={`text-xs font-normal ${mutedText}`}>({dep.age} años)</span>
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openSmartQR({
                        code: `FAM-${dep.dni}`,
                        type: 'athlete',
                        institutionId: activeInstitution.id,
                        targetId: dep.id,
                        title: dep.fullName,
                        subtitle: `${activeInstitution.name} · ${dep.category}`,
                        metadata: {
                          Tutor: activeFamily.tutorName,
                          DNI: dep.dni,
                          Disciplina: dep.discipline,
                          'Apto Médico': `${dep.medicalStatus} (${dep.medicalExpiryISO})`,
                          Asistencia: `${dep.attendancePct}%`,
                        },
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Carnet QR</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className={`p-2.5 rounded-lg border ${subSurface}`}>
                    <p className={`text-[10px] ${mutedText}`}>Asistencia</p>
                    <p className="font-mono font-bold text-emerald-500 tabular-nums">
                      {dep.attendancePct}%
                    </p>
                  </div>
                  <div className={`p-2.5 rounded-lg border ${subSurface}`}>
                    <p className={`text-[10px] ${mutedText}`}>Apto Médico</p>
                    <p
                      className={`font-semibold ${
                        dep.medicalStatus === 'Vigente' ? 'text-emerald-500' : 'text-amber-500'
                      }`}
                    >
                      {dep.medicalStatus}
                    </p>
                  </div>
                  <div className={`p-2.5 rounded-lg border ${subSurface}`}>
                    <p className={`text-[10px] ${mutedText}`}>DT / Profesor</p>
                    <p className="font-medium truncate">{dep.coachName}</p>
                  </div>
                  <div className={`p-2.5 rounded-lg border ${subSurface}`}>
                    <p className={`text-[10px] ${mutedText}`}>Cuota Base</p>
                    <p className="font-mono font-semibold tabular-nums">
                      {currency} {dep.monthlyFeeARS.toLocaleString('es-AR')}
                      {dep.siblingDiscountPct > 0 && (
                        <span className="text-emerald-500 ml-1">(-{dep.siblingDiscountPct}%)</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/5">
                  <span className={`text-[11px] flex items-center gap-1.5 ${mutedText}`}>
                    <CalendarCheck className="w-3.5 h-3.5 text-sky-500" />
                    <span>{dep.nextActivity}</span>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('calendario')}
                      className="text-[11px] font-semibold text-sky-500 cursor-pointer"
                    >
                      Ver Agenda
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('asistencia_retiro')}
                      className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                    >
                      Avisar Falta
                    </button>
                  </div>
                </div>

                <MediaAttachmentGallery entityId={dep.id} compact />
              </div>
            ))}
          </div>

          {/* Right: Circulars Board */}
          <div className="xl:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Circulares &amp; Comunicados Oficiales</h2>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => setCircModalOpen(true)}
                  className="text-xs font-semibold text-rose-500 cursor-pointer"
                >
                  + Publicar Circular
                </button>
              )}
            </div>

            <div className="space-y-3">
              {store.circulars.map((circ) => {
                const isRead = circ.acknowledgedBy.includes(activeFamily.tutorName);
                return (
                  <div
                    key={circ.id}
                    style={{
                      '--neon-accent':
                        circ.priority === 'Urgente'
                          ? '#C83246'
                          : circ.priority === 'Importante'
                          ? '#C68A32'
                          : '#3B7DDD',
                    } as React.CSSProperties}
                    className={`p-4 space-y-2.5 ${cardSurface}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-[11px] ${mutedText}`}>
                          <span className="font-mono text-rose-500 font-semibold">
                            {circ.priority}
                          </span>
                          <span> · </span>
                          <span>{circ.author}</span>
                          <span> · </span>
                          <span className="font-mono">{circ.createdAtISO.slice(0, 10)}</span>
                        </p>
                        <h3 className="font-display font-bold text-sm mt-0.5">{circ.title}</h3>
                      </div>
                    </div>

                    <p className={mutedText}>{circ.body}</p>
                    <MediaAttachmentGallery entityId={circ.id} compact />

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/5">
                      <span className={`text-[11px] font-mono ${mutedText}`}>
                        Confirmados: {circ.acknowledgedBy.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAcknowledgeCircular(circ.id)}
                        className={`px-3 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                          isRead
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-600 hover:bg-rose-500 text-white'
                        }`}
                      >
                        {isRead ? 'Leído y Enterado ✓' : 'Confirmar Lectura'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUTORIZACIONES & FIRMA DIGITAL */}
      {activeTab === 'autorizaciones' && activeFamily && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-3">
            {familyAuthorizations.map((auth) => (
              <div
                key={auth.id}
                style={{
                  '--neon-accent':
                    auth.status === 'Autorizado'
                      ? '#2E8B6D'
                      : auth.status === 'Pendiente de Firma'
                      ? '#C68A32'
                      : '#C83246',
                } as React.CSSProperties}
                className={`p-4 space-y-3 ${cardSurface}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={`text-[11px] ${mutedText}`}>
                      <span className="font-mono text-rose-500 font-semibold">
                        {auth.category}
                      </span>
                      <span> · </span>
                      <span>{auth.dependentName}</span>
                      <span> · </span>
                      <span className="font-mono">{auth.eventDateISO}</span>
                    </p>
                    <h3 className="font-display font-bold text-base mt-0.5">{auth.title}</h3>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded border text-[11px] font-semibold ${
                      auth.status === 'Autorizado'
                        ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10'
                        : auth.status === 'Pendiente de Firma'
                        ? 'text-amber-500 border-amber-500/30 bg-amber-500/10'
                        : 'text-rose-500 border-rose-500/30 bg-rose-500/10'
                    }`}
                  >
                    {auth.status}
                  </span>
                </div>

                <p className={mutedText}>{auth.description}</p>
                <p className={`text-[11px] ${mutedText}`}>Lugar / Traslado: {auth.location}</p>
                <MediaAttachmentGallery entityId={auth.id} compact />

                {auth.signatureDataUrl && (
                  <div className={`p-2.5 rounded-lg border flex items-center justify-between gap-3 ${subSurface}`}>
                    <div>
                      <p className="font-semibold text-emerald-500 flex items-center gap-1.5">
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>Firmado digitalmente por {auth.signedBy}</span>
                      </p>
                      <p className={`text-[10px] font-mono ${mutedText}`}>
                        {auth.signedAtISO?.slice(0, 16).replace('T', ' ')}
                      </p>
                    </div>
                    <img
                      src={auth.signatureDataUrl}
                      alt="Firma tutor"
                      className="h-12 bg-white rounded border border-slate-200 p-1 object-contain"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSigningAuthId(auth.id);
                      setSignaturePadOpen(true);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>
                      {auth.status === 'Autorizado'
                        ? 'Volver a Firmar'
                        : 'Firmar Autorización Digital'}
                    </span>
                  </button>

                  {auth.status === 'Pendiente de Firma' && (
                    <button
                      type="button"
                      onClick={() => {
                        setStore((prev) => ({
                          ...prev,
                          authorizations: prev.authorizations.map((a) =>
                            a.id === auth.id ? { ...a, status: 'Observado' } : a
                          ),
                        }));
                        showToast('Autorización marcada con observación para revisión.');
                      }}
                      className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${subSurface}`}
                    >
                      Observar / Consultar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Create Authorization Request */}
          <form
            onSubmit={handleCreateAuthorization}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            className={`lg:col-span-5 p-5 space-y-3 h-fit ${cardSurface}`}
          >
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <FileSignature className="w-4 h-4 text-rose-500" />
              <span>Emitir Nueva Autorización para Firma</span>
            </h3>

            <input
              type="text"
              required
              value={authTitle}
              onChange={(e) => setAuthTitle(e.target.value)}
              placeholder="Título (ej: Viaje Torneo Regional)"
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={authCategory}
                onChange={(e) => setAuthCategory(e.target.value as AuthorizationCategory)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                {AUTHORIZATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={authDepId}
                onChange={(e) => setAuthDepId(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                {activeFamily.dependents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={authDate}
                onChange={(e) => setAuthDate(e.target.value)}
                className={`px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
              />
              <input
                type="text"
                value={authLocation}
                onChange={(e) => setAuthLocation(e.target.value)}
                placeholder="Sede / Destino"
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
            </div>

            <textarea
              rows={2}
              value={authDesc}
              onChange={(e) => setAuthDesc(e.target.value)}
              placeholder="Condiciones, horarios de salida/regreso y detalle..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Importar Foto, Video o GIF adjunto a la autorización"
              attachments={authMedia}
              onChange={setAuthMedia}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Enviar Solicitud de Firma
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: ASISTENCIA, JUSTIFICATIVOS & RETIRO SEGURO */}
      {activeTab === 'asistencia_retiro' && activeFamily && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          {/* Left: Absence Justifications */}
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleSubmitJustification}
              style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
              className={`p-5 space-y-3 ${cardSurface}`}
            >
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-rose-500" />
                <span>Avisar Inasistencia / Subir Certificado Médico</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={justDepId}
                  onChange={(e) => setJustDepId(e.target.value)}
                  className={`px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {activeFamily.dependents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={justDate}
                  onChange={(e) => setJustDate(e.target.value)}
                  className={`px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
                <select
                  value={justReason}
                  onChange={(e) => setJustReason(e.target.value as typeof justReason)}
                  className={`px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="Certificado Médico">Certificado Médico</option>
                  <option value="Compromiso Escolar">Compromiso Escolar</option>
                  <option value="Viaje Familiar">Viaje Familiar</option>
                  <option value="Otro">Otro motivo</option>
                </select>
              </div>

              <textarea
                rows={2}
                required
                value={justDetail}
                onChange={(e) => setJustDetail(e.target.value)}
                placeholder="Detalle para el profesor / cuerpo médico..."
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              />

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Importar Foto, Video o GIF del certificado o justificativo"
                attachments={justMedia}
                onChange={setJustMedia}
              />

              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Enviar Aviso al Cuerpo Técnico
              </button>
            </form>

            <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-4 space-y-2.5 ${cardSurface}`}>
              <h4 className="font-semibold">Historial de Justificativos</h4>
              {familyJustifications.map((j) => (
                <div key={j.id} className={`p-3 rounded-lg border space-y-1.5 ${subSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {j.dependentName} · {j.reasonType}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStore((prev) => ({
                          ...prev,
                          justifications: prev.justifications.map((x) =>
                            x.id === j.id
                              ? { ...x, status: x.status === 'Recibido' ? 'Justificada' : 'Recibido' }
                              : x
                          ),
                        }))
                      }
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold cursor-pointer ${
                        j.status === 'Justificada'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {j.status}
                    </button>
                  </div>
                  <p className={mutedText}>
                    {j.dateISO} — {j.detail}
                  </p>
                  <MediaAttachmentGallery entityId={j.id} compact />
                </div>
              ))}
            </div>
          </div>

          {/* Right: Authorized Pick-up Contacts */}
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleAddPickupContact}
              style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
              className={`p-5 space-y-3 ${cardSurface}`}
            >
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Personas Autorizadas para Retiro Seguro</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={pkName}
                  onChange={(e) => setPkName(e.target.value)}
                  placeholder="Nombre y Apellido"
                  className={`px-3 py-2 rounded-lg border ${inputSurface}`}
                />
                <input
                  type="text"
                  required
                  value={pkDni}
                  onChange={(e) => setPkDni(e.target.value)}
                  placeholder="DNI"
                  className={`px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
                <input
                  type="text"
                  value={pkRelation}
                  onChange={(e) => setPkRelation(e.target.value)}
                  placeholder="Vínculo (ej: Abuela / Tío)"
                  className={`px-3 py-2 rounded-lg border ${inputSurface}`}
                />
                <input
                  type="text"
                  value={pkPhone}
                  onChange={(e) => setPkPhone(e.target.value)}
                  placeholder="Teléfono"
                  className={`px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Importar Foto o DNI del adulto autorizado (Video/GIF opcional)"
                attachments={pkMedia}
                onChange={setPkMedia}
              />

              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
              >
                Autorizar Adulto para Retiro
              </button>
            </form>

            <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-4 space-y-2.5 ${cardSurface}`}>
              <h4 className="font-semibold">Nómina Habilitada en Portería</h4>
              {activeFamily.pickupContacts.map((pk) => (
                <div
                  key={pk.id}
                  className={`p-3 rounded-lg border space-y-2 ${subSurface}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{pk.fullName}</p>
                      <p className={`text-[11px] font-mono ${mutedText}`}>
                        DNI {pk.dni} · {pk.relation} · {pk.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          openSmartQR({
                            code: `RETIRO-${pk.dni}`,
                            type: 'public_card',
                            institutionId: activeInstitution.id,
                            targetId: pk.id,
                            title: `Retiro Seguro: ${pk.fullName}`,
                            subtitle: `${activeFamily.familyTitle} · ${pk.relation}`,
                            metadata: {
                              DNI: pk.dni,
                              Teléfono: pk.phone,
                              Menores: activeFamily.dependents.map((d) => d.fullName).join(', '),
                              Estado: pk.active ? 'Habilitado' : 'Revocado',
                            },
                          })
                        }
                        className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-500 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <QrCode className="w-3 h-3" />
                        <span>QR Portería</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setStore((prev) => ({
                            ...prev,
                            families: prev.families.map((f) =>
                              f.id === activeFamily.id
                                ? {
                                    ...f,
                                    pickupContacts: f.pickupContacts.map((x) =>
                                      x.id === pk.id ? { ...x, active: !x.active } : x
                                    ),
                                  }
                                : f
                            ),
                          }))
                        }
                        className={`px-2.5 py-1 rounded font-mono text-[10px] font-semibold cursor-pointer ${
                          pk.active
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {pk.active ? 'HABILITADO' : 'PAUSADO'}
                      </button>
                    </div>
                  </div>
                  <MediaAttachmentGallery entityId={pk.id} compact />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CUOTAS, BONIFICACIÓN HERMANOS & COMPROBANTES */}
      {activeTab === 'cuotas' && activeFamily && (
        <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`overflow-hidden text-xs ${cardSurface}`}>
          <div className="p-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Receipt className="w-4 h-4 text-rose-500" />
                <span>Estado de Cuenta Familiar &amp; Descuentos por Hermanos</span>
              </h3>
              <p className={mutedText}>
                Bonificación automática aplicada al 2° hijo (-15%) y 3° hijo o más (-25%).
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subSurface}`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Estado de Cuenta</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/5">
            {familyInvoices.map((inv) => (
              <div
                key={inv.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-semibold">
                    {inv.dependentName} · <span className="text-rose-500">{inv.periodLabel}</span>
                  </p>
                  <p className={mutedText}>
                    {inv.concept} · Vence <span className="font-mono">{inv.dueDateISO}</span>
                  </p>
                  <MediaAttachmentGallery entityId={inv.id} compact />
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    {inv.discountPct > 0 && (
                      <p className={`text-[10px] line-through ${mutedText}`}>
                        {currency} {inv.baseAmountARS.toLocaleString('es-AR')}
                      </p>
                    )}
                    <p className="text-sm font-bold">
                      {currency} {inv.finalAmountARS.toLocaleString('es-AR')}
                    </p>
                  </div>

                  {inv.status === 'Pagada' ? (
                    <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold">
                      Pagada ({inv.paymentMethod || 'OK'})
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPayingInvoice(inv);
                        setPayMedia([]);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                    >
                      Informar Pago / Comprobante
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: MENSAJERÍA DIRECTA CON STAFF */}
      {activeTab === 'mensajes' && activeFamily && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-7 p-4 space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-semibold">Hilo de Consultas Familiares</h3>
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {familyMessages.map((m) => (
                <div key={m.id} className={`p-3 rounded-xl border space-y-1.5 ${subSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-rose-500">
                      {m.senderName} ({m.senderRole})
                    </span>
                    <span className={`font-mono ${mutedText}`}>
                      {m.targetArea} · {m.dependentName} · {m.createdAtISO.slice(0, 10)}
                    </span>
                  </div>
                  <p>{m.body}</p>
                  <MediaAttachmentGallery entityId={m.id} compact />
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSendMessage}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            className={`lg:col-span-5 p-5 space-y-3 h-fit ${cardSurface}`}
          >
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Send className="w-4 h-4 text-rose-500" />
              <span>Enviar Consulta al Club</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={msgTargetArea}
                onChange={(e) => setMsgTargetArea(e.target.value as typeof msgTargetArea)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                <option value="Cuerpo Técnico">Cuerpo Técnico</option>
                <option value="Administración">Administración / Cuotas</option>
                <option value="Área Médica">Área Médica / Kinesiología</option>
              </select>

              <select
                value={msgDepName}
                onChange={(e) => setMsgDepName(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                {activeFamily.dependents.map((d) => (
                  <option key={d.id} value={d.fullName}>
                    Por: {d.fullName}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              required
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Escribí tu consulta sobre entrenamientos, viajes, horarios o aranceles..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Importar Foto, Video o GIF adjunto al mensaje"
              attachments={msgMedia}
              onChange={setMsgMedia}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Enviar Mensaje al Área
            </button>
          </form>
        </div>
      )}

      {activeTab === 'informes_ax03' && activeFamily && (
        <Stage3CapabilityWorkbench
          defaultCategoryIds={['3.6']}
          lockedCapabilityCodes={['AX-03-052']}
          showAuditMatrix={false}
          compactMode={true}
          title="Informes de Sesión Autorizados para Familias"
          subtitle="Las familias únicamente visualizan reportes autorizados por Coordinación y con consentimiento digital vigente cuando involucran menores."
        />
      )}

      {activeTab === 'pf_ax04' && activeFamily && (
        <Stage4CapabilityWorkbench
          defaultCategoryIds={['4.10']}
          lockedCapabilityCodes={['AX-04-092', 'AX-04-098']}
          showAuditMatrix={false}
          compactMode={true}
          title="Evaluaciones Físicas y Comunicación a Familias"
          subtitle="Consentimientos verificados para baterías de evaluación física en menores y comunicaciones aprobadas sobre hábitos saludables y descanso."
        />
      )}

      {activeTab === 'kine_ax05' && activeFamily && (
        <Stage5CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-05-008',
            'AX-05-024',
            'AX-05-030',
            'AX-05-066',
            'AX-05-076',
            'AX-05-098',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Kinesiología, Pautas Domiciliarias y Consentimientos de Menores"
          subtitle="Visualizá pautas domiciliarias autorizadas, resumen de cuidado y gestioná consentimientos de menores con privacidad clínica."
        />
      )}

      {activeTab === 'nutri_ax06' && activeFamily && (
        <Stage6CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-06-004',
            'AX-06-010',
            'AX-06-027',
            'AX-06-030',
            'AX-06-061',
            'AX-06-063',
            'AX-06-076',
            'AX-06-087',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Nutrición Infanto-Juvenil, Alergias y Consentimientos de Menores"
          subtitle="Verificá consentimientos nutricionales de menores, lista de compras semanal, colaciones escolares y charlas familiares con fuente validada."
        />
      )}

      {activeTab === 'cocina_ax07' && activeFamily && (
        <Stage7CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-07-008',
            'AX-07-026',
            'AX-07-065',
            'AX-07-082',
            'AX-07-083',
            'AX-07-084',
            'AX-07-089',
            'AX-07-090',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Cocina Familiar, Menús por Edad, Viandas y Educación Culinaria"
          subtitle="Accedé a versiones familiares de recetas, cursos culinarios, higiene segura y menús infantiles protegidos con consentimiento legal."
        />
      )}

      {activeTab === 'educacion_ax11' && activeFamily && (
        <Stage11CapabilityWorkbench
          defaultCategoryIds={['11.5', '11.4', '11.9']}
          showAuditMatrix={false}
          compactMode={true}
          title="Gestión Escolar de Familias, Autorizaciones, Boletines e Inclusión con Consentimiento"
          subtitle="Custodia verificada, retiros por adultos autorizados, salidas didácticas, actas escuela-familia, acompañamiento e inclusión DUA."
        />
      )}

      {activeTab === 'arte_ax13' && activeFamily && (
        <Stage13CapabilityWorkbench
          lockedCapabilityCodes={['AX-13-059', 'AX-13-060', 'AX-13-087', 'AX-13-089']}
          showAuditMatrix={false}
          compactMode={true}
          title="Consentimiento de Imagen Escénica en Menores, Resultados de Audición y Galería Autorizada"
          subtitle="Autorización expresa de responsable legal para difusión artística de menores, citación previa a muestras y archivo audiovisual."
        />
      )}

      {activeTab === 'natacion_ax14' && activeFamily && (
        <Stage14CapabilityWorkbench
          defaultCategoryIds={['14.9']}
          lockedCapabilityCodes={[
            'AX-14-037', 'AX-14-038', 'AX-14-066', 'AX-14-081', 'AX-14-082',
            'AX-14-083', 'AX-14-084', 'AX-14-085', 'AX-14-089', 'AX-14-090',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Autorizaciones de Vestuario, Retiros Seguros, Primera Clase y Progreso Acuático"
          subtitle="Salvaguarda verificada de menores en pileta y vestuarios húmedos, avisos de pase de nivel, autonomía y reglamento higiénico."
        />
      )}

      {activeTab === 'artes_marciales_ax15' && activeFamily && (
        <Stage15CapabilityWorkbench
          defaultCategoryIds={['15.8']}
          lockedCapabilityCodes={[
            'AX-15-071', 'AX-15-072', 'AX-15-073', 'AX-15-074', 'AX-15-075',
            'AX-15-076', 'AX-15-078', 'AX-15-079', 'AX-15-080',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Autorización de Contacto Marcial, Acompañantes, Retiros y Consentimiento de Torneos"
          subtitle="Control legal de práctica con contacto en menores, protocolo de ingreso/retiro, comunicación con tutores, vestuarios y lectura de reglamento."
        />
      )}

      {activeTab === 'wellness_ax17' && activeFamily && (
        <Stage17CapabilityWorkbench
          lockedCapabilityCodes={['AX-17-012', 'AX-17-013', 'AX-17-054', 'AX-17-076']}
          showAuditMatrix={false}
          compactMode={true}
          title="Consentimiento de Menores en Cabina, Alergias Cosméticas y Contraindicaciones"
          subtitle="Autorización obligatoria de responsable legal antes de masoterapia/movilidad en atletas menores, con fuente declarada de alergias."
        />
      )}

      {activeTab === 'colonia_ax20' && activeFamily && (
        <Stage20CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-20-003', 'AX-20-004', 'AX-20-006', 'AX-20-025', 'AX-20-026',
            'AX-20-062', 'AX-20-067', 'AX-20-068', 'AX-20-069',
            'AX-20-083', 'AX-20-084', 'AX-20-085', 'AX-20-087', 'AX-20-088', 'AX-20-090',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Autorizaciones de Colonia, Salidas al Aire Libre, Retiros Seguros y Comunicación Familiar"
          subtitle="Responsable legal verificado, salidas exteriores, alergias declaradas, personas autorizadas de retiro, convivencia nocturna, imagen y reportes de viaje."
        />
      )}

      {/* MODAL: VINCULAR / AGREGAR HIJO O FAMILIAR */}
      {depModalOpen && activeFamily && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDepModalOpen(false)}
        >
          <form
            onSubmit={handleAddDependent}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">{activeFamily.familyTitle}</p>
                <h2 className="text-lg font-display font-bold">Vincular Hijo / Deportista al Grupo</h2>
              </div>
              <button
                type="button"
                onClick={() => setDepModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {linkableRoster.length > 0 && (
              <div>
                <label className={`block mb-1 ${mutedText}`}>Precargar desde Padrón Personas (Opcional)</label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const found = linkableRoster.find((r) => r.id === e.target.value);
                    if (!found) return;
                    setDepName(found.title.split('—')[0].trim());
                    setDepCategory(found.category || 'Plantel');
                    const dniMatch = found.subtitle?.match(/DNI\s*([0-9]{6,10})/i);
                    if (dniMatch) setDepDni(dniMatch[1]);
                  }}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="">Seleccionar persona existente...</option>
                  {linkableRoster.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block mb-1 ${mutedText}`}>Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={depName}
                  onChange={(e) => setDepName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>DNI</label>
                <input
                  type="text"
                  value={depDni}
                  onChange={(e) => setDepDni(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Edad</label>
                <input
                  type="number"
                  min={4}
                  max={60}
                  value={depAge}
                  onChange={(e) => setDepAge(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Disciplina</label>
                <input
                  type="text"
                  value={depDiscipline}
                  onChange={(e) => setDepDiscipline(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría</label>
                <input
                  type="text"
                  value={depCategory}
                  onChange={(e) => setDepCategory(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Cuota Mensual ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={depFee}
                  onChange={(e) => setDepFee(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto Carnet, Video o GIF del familiar"
              attachments={depMedia}
              onChange={setDepMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setDepModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Vincular al Grupo Familiar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NUEVA CIRCULAR FAMILIAR */}
      {circModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCircModalOpen(false)}
        >
          <form
            onSubmit={handleCreateCircular}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h2 className="text-lg font-display font-bold">Publicar Circular Oficial a Familias</h2>
              <button
                type="button"
                onClick={() => setCircModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              required
              value={circTitle}
              onChange={(e) => setCircTitle(e.target.value)}
              placeholder="Título de la circular..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={circAudience}
                onChange={(e) => setCircAudience(e.target.value)}
                placeholder="Destinatarios"
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
              <select
                value={circPriority}
                onChange={(e) => setCircPriority(e.target.value as typeof circPriority)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                <option value="Informativa">Informativa</option>
                <option value="Importante">Importante</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>

            <textarea
              rows={3}
              required
              value={circBody}
              onChange={(e) => setCircBody(e.target.value)}
              placeholder="Comunicado completo para padres y tutores..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video o GIF para la circular"
              attachments={circMedia}
              onChange={setCircMedia}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCircModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Publicar Circular
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: INFORMAR PAGO DE CUOTA CON COMPROBANTE */}
      {payingInvoice && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPayingInvoice(null)}
        >
          <form
            onSubmit={handleConfirmFeePayment}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">{payingInvoice.periodLabel}</p>
                <h2 className="text-lg font-display font-bold">
                  Informar Pago · {payingInvoice.dependentName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-3 rounded-xl border flex items-center justify-between ${subSurface}`}>
              <span>Total a abonar</span>
              <span className="text-lg font-mono font-bold text-rose-500 tabular-nums">
                {currency} {payingInvoice.finalAmountARS.toLocaleString('es-AR')}
              </span>
            </div>

            <div>
              <label className={`block mb-1 ${mutedText}`}>Medio de Pago</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                <option value="Transferencia Bancaria">Transferencia Bancaria / Alias</option>
                <option value="Tarjeta / Mercado Pago">Tarjeta / QR Mercado Pago</option>
                <option value="Débito Automático">Débito Automático</option>
                <option value="Efectivo en Secretaría">Efectivo en Secretaría</option>
              </select>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video o GIF del comprobante de pago"
              attachments={payMedia}
              onChange={setPayMedia}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
              >
                Confirmar Pago y Adjuntar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REGISTRAR RESPONSABLE / TUTOR LEGAL */}
      {respModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRespModalOpen(false)}
        >
          <form
            onSubmit={handleRegisterGuardian}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-sky-400">ALTA DE RESPONSABLE</p>
                <h2 className="text-lg font-display font-bold">
                  Registrar Padre, Madre o Tutor Legal
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRespModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={respName}
                  onChange={(e) => setRespName(e.target.value)}
                  placeholder="Ej: Laura Méndez"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>DNI *</label>
                <input
                  type="text"
                  required
                  value={respDni}
                  onChange={(e) => setRespDni(e.target.value)}
                  placeholder="28441920"
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Vínculo</label>
                <select
                  value={respRelation}
                  onChange={(e) => setRespRelation(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="Madre / Padre">Madre / Padre</option>
                  <option value="Tutor Legal">Tutor Legal</option>
                  <option value="Familiar Autorizado">Familiar Autorizado</option>
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Teléfono / WhatsApp</label>
                <input
                  type="text"
                  value={respPhone}
                  onChange={(e) => setRespPhone(e.target.value)}
                  placeholder="+54 9 11 ..."
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Email</label>
                <input
                  type="email"
                  value={respEmail}
                  onChange={(e) => setRespEmail(e.target.value)}
                  placeholder="tutor@correo.com"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRespModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Guardar Responsable
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
