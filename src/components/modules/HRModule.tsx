import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  Award,
  BadgeCheck,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Edit3,
  FileCheck2,
  FileText,
  Lock,
  Mail,
  PenTool,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import {
  MediaAttachment,
  getEntityMedia,
  saveEntityMedia,
} from '../../lib/mediaUtils';
import {
  MediaAttachmentGallery,
  MediaAttachmentUploader,
} from '../MediaAttachmentUploader';
import {
  HRStoreState,
  LeaveRequestRecord,
  PayrollLiquidationRecord,
  STAFF_CONTRACT_TYPES,
  STAFF_DEPARTMENTS,
  STAFF_STATUSES,
  ShiftGuardRecord,
  StaffContractType,
  StaffDepartment,
  StaffMemberRecord,
  StaffStatus,
  buildSeedHRStore,
  evaluateCertExpiry,
  exportHrPayrollCSV,
} from '../../lib/hrUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import {
  deleteSubmoduleRecordFromFirestore,
  isLeadershipRole,
  pushSubmoduleRecordToFirestore,
  subscribeSubmoduleRecords,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';
import {
  fetchInstitutionMembers,
  registerServerProfessor,
  type InstitutionMemberItem,
} from '../../lib/registrationClient';
import type { SportProRole } from '../../types/sportpro';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';
import { Stage8CapabilityWorkbench } from './shared/Stage8CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

type HRTab = 'legajos' | 'honorarios' | 'guardias' | 'licencias' | 'analitica' | 'desarrollo_dt';

export const HRModule: React.FC = () => {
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
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isLeader = isLeadershipRole(effectiveRole);
  const currency = activeInstitution.currency || 'ARS$';
  const currentUserName = user?.displayName || 'Administrador';
  const storageKey = `sportpro_hr_v2_${activeInstitution.id}`;
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const hydrateStore = (raw: string | null): HRStoreState => {
    const seed = buildSeedHRStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<HRStoreState>;
      if (parsed && Array.isArray(parsed.staff)) {
        return {
          staff: parsed.staff,
          payrolls: Array.isArray(parsed.payrolls) ? parsed.payrolls : seed.payrolls,
          shifts: Array.isArray(parsed.shifts) ? parsed.shifts : seed.shifts,
          leaves: Array.isArray(parsed.leaves) ? parsed.leaves : seed.leaves,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<HRStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedHRStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedHRStore(activeInstitution.id));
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
    return subscribeSubmoduleRecords(
      activeInstitution.id,
      'hr_records',
      effectiveRole,
      (docs) => {
        setStore((prev) => {
          const staff = [...prev.staff];
          const payrolls = [...prev.payrolls];
          const shifts = [...prev.shifts];
          const leaves = [...prev.leaves];

          for (const d of docs) {
            if (d.recordType === 'staff') {
              const s = d.payload as unknown as StaffMemberRecord;
              if (!s?.id || !s?.fullName) continue;
              const idx = staff.findIndex((x) => x.id === s.id);
              if (idx >= 0) staff[idx] = { ...staff[idx], ...s };
              else staff.unshift(s);
            } else if (d.recordType === 'payroll') {
              const p = d.payload as unknown as PayrollLiquidationRecord;
              if (!p?.id || !p?.staffName) continue;
              const idx = payrolls.findIndex((x) => x.id === p.id);
              if (idx >= 0) payrolls[idx] = { ...payrolls[idx], ...p };
              else payrolls.unshift(p);
            } else if (d.recordType === 'shift') {
              const sh = d.payload as unknown as ShiftGuardRecord;
              if (!sh?.id || !sh?.staffName) continue;
              const idx = shifts.findIndex((x) => x.id === sh.id);
              if (idx >= 0) shifts[idx] = { ...shifts[idx], ...sh };
              else shifts.unshift(sh);
            } else if (d.recordType === 'leave') {
              const lv = d.payload as unknown as LeaveRequestRecord;
              if (!lv?.id || !lv?.staffName) continue;
              const idx = leaves.findIndex((x) => x.id === lv.id);
              if (idx >= 0) leaves[idx] = { ...leaves[idx], ...lv };
              else leaves.unshift(lv);
            }
          }
          return { staff, payrolls, shifts, leaves };
        });
      }
    );
  }, [activeInstitution.id, effectiveRole]);

  const syncStaffToFirestore = (rec: StaffMemberRecord, personId?: string) => {
    const { signatureDataUrl: _omitSig, ...safePayload } = rec;
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'hr_records', {
      id: rec.id,
      personId,
      recordType: 'staff',
      title: `${rec.fullName} · ${rec.roleTitle}`,
      status: rec.status,
      payload: safePayload as unknown as Record<string, unknown>,
    });
  };

  const syncPayrollToFirestore = (rec: PayrollLiquidationRecord) => {
    const { signatureDataUrl: _omitSig, ...safePayload } = rec;
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'hr_records', {
      id: rec.id,
      recordType: 'payroll',
      title: `${rec.staffName} · ${rec.periodLabel}`,
      status: rec.status,
      payload: safePayload as unknown as Record<string, unknown>,
    });
  };

  const [mediaRevision, setMediaRevision] = useState(0);
  useEffect(() => {
    const handler = () => setMediaRevision((r) => r + 1);
    window.addEventListener('sportpro-media-updated', handler);
    return () => window.removeEventListener('sportpro-media-updated', handler);
  }, []);

  const [activeTab, setActiveTab] = useState<HRTab>('legajos');
  const [toastMsg, setToastMsg] = useState('');

  // Filters for Legajos
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<'Todos' | StaffDepartment>('Todos');
  const [contractFilter, setContractFilter] = useState<'Todos' | StaffContractType>('Todos');
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    () => store.staff[0]?.id || ''
  );

  useEffect(() => {
    if (store.staff.length > 0 && !store.staff.some((s) => s.id === selectedStaffId)) {
      setSelectedStaffId(store.staff[0].id);
    }
  }, [store.staff, selectedStaffId]);

  const [instMembers, setInstMembers] = useState<InstitutionMemberItem[]>([]);
  useEffect(() => {
    let active = true;
    const loadMembers = () => {
      void fetchInstitutionMembers(activeInstitution.id)
        .then(({ members }) => {
          if (active) setInstMembers(members);
        })
        .catch(() => undefined);
    };
    loadMembers();
    window.addEventListener('sportpro-registrations-updated', loadMembers);
    return () => {
      active = false;
      window.removeEventListener('sportpro-registrations-updated', loadMembers);
    };
  }, [activeInstitution.id]);

  const selectedStaff = useMemo(
    () => store.staff.find((s) => s.id === selectedStaffId) || null,
    [store.staff, selectedStaffId]
  );

  // Digital Signature tracking (staff contract or payroll receipt)
  const [signingTarget, setSigningTarget] = useState<
    { kind: 'staff'; id: string } | { kind: 'payroll'; id: string } | null
  >(null);

  useEffect(() => {
    if (signingTarget && lastSignatureDataUrl) {
      if (signingTarget.kind === 'staff') {
        const current = store.staff.find((s) => s.id === signingTarget.id);
        setStore((prev) => ({
          ...prev,
          staff: prev.staff.map((s) =>
            s.id === signingTarget.id ? { ...s, signatureDataUrl: lastSignatureDataUrl } : s
          ),
        }));
        if (current) syncStaffToFirestore(current);
        showToast('Firma digital incorporada al legajo del colaborador.');
      } else {
        const current = store.payrolls.find((p) => p.id === signingTarget.id);
        setStore((prev) => ({
          ...prev,
          payrolls: prev.payrolls.map((p) =>
            p.id === signingTarget.id ? { ...p, signatureDataUrl: lastSignatureDataUrl } : p
          ),
        }));
        if (current) syncPayrollToFirestore(current);
        showToast('Recibo de honorarios firmado digitalmente.');
      }
      logAudit('Firma Digital RRHH', 'recursos_humanos', `Firma registrada en ${signingTarget.kind} (${signingTarget.id}).`);
      setSigningTarget(null);
      setLastSignatureDataUrl('');
    }
  }, [signingTarget, lastSignatureDataUrl, logAudit, setLastSignatureDataUrl]);

  // Inspector extra hours & certs & media
  const [addHoursIn, setAddHoursIn] = useState(4);
  const [newCertName, setNewCertName] = useState('');
  const [newCertCode, setNewCertCode] = useState('');
  const [newCertExpiry, setNewCertExpiry] = useState('2027-12-31');
  const [staffMediaDraft, setStaffMediaDraft] = useState<MediaAttachment[]>([]);

  // Staff Create / Edit Modal
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [stFullName, setStFullName] = useState('');
  const [stDni, setStDni] = useState('');
  const [stCuil, setStCuil] = useState('');
  const [stRoleTitle, setStRoleTitle] = useState('');
  const [stDept, setStDept] = useState<StaffDepartment>('Cuerpo Técnico');
  const [stContract, setStContract] = useState<StaffContractType>('Monotributo / Honorarios');
  const [stStatus, setStStatus] = useState<StaffStatus>('Activo');
  const [stHourlyRate, setStHourlyRate] = useState(14000);
  const [stFixedMonthly, setStFixedMonthly] = useState(450000);
  const [stWeeklyHours, setStWeeklyHours] = useState(25);
  const [stAlias, setStAlias] = useState('');
  const [stPhone, setStPhone] = useState('');
  const [stEmail, setStEmail] = useState('');
  const [stCategories, setStCategories] = useState('');
  const [stMedia, setStMedia] = useState<MediaAttachment[]>([]);

  // Payroll Composer
  const [payStaffId, setPayStaffId] = useState(() => store.staff[0]?.id || '');
  const [payPeriod, setPayPeriod] = useState('Diciembre 2026');
  const [payHours, setPayHours] = useState(96);
  const [payBonus, setPayBonus] = useState(0);
  const [payDeductions, setPayDeductions] = useState(0);
  const [payNotes, setPayNotes] = useState('');
  const [payMedia, setPayMedia] = useState<MediaAttachment[]>([]);
  const [receiptModalPayroll, setReceiptModalPayroll] =
    useState<PayrollLiquidationRecord | null>(null);

  // Shift / Guard Composer
  const [shStaffId, setShStaffId] = useState(() => store.staff[0]?.id || '');
  const [shBackupName, setShBackupName] = useState('');
  const [shSector, setShSector] = useState('Campo Principal');
  const [shDate, setShDate] = useState(new Date().toISOString().slice(0, 10));
  const [shTime, setShTime] = useState('17:00 - 20:30');
  const [shType, setShType] = useState<ShiftGuardRecord['shiftType']>('Entrenamiento / Campo');
  const [shNotes, setShNotes] = useState('');
  const [shMedia, setShMedia] = useState<MediaAttachment[]>([]);

  // Leave Request Composer
  const [lvStaffId, setLvStaffId] = useState(() => store.staff[0]?.id || '');
  const [lvType, setLvType] = useState<LeaveRequestRecord['leaveType']>('Vacaciones');
  const [lvStart, setLvStart] = useState(new Date().toISOString().slice(0, 10));
  const [lvEnd, setLvEnd] = useState(new Date().toISOString().slice(0, 10));
  const [lvReplacement, setLvReplacement] = useState('');
  const [lvReason, setLvReason] = useState('');
  const [lvMedia, setLvMedia] = useState<MediaAttachment[]>([]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.staff.filter((s) => {
      if (deptFilter !== 'Todos' && s.department !== deptFilter) return false;
      if (contractFilter !== 'Todos' && s.contractType !== contractFilter) return false;
      if (!q) return true;
      const hay = `${s.fullName} ${s.legajoCode} ${s.dni} ${s.roleTitle} ${s.assignedCategories}`.toLowerCase();
      return hay.includes(q);
    });
  }, [store.staff, searchQuery, deptFilter, contractFilter]);

  const selectedStaffMedia = useMemo(() => {
    void mediaRevision;
    return selectedStaff ? getEntityMedia(selectedStaff.id) : [];
  }, [selectedStaff, mediaRevision]);

  // Calculated Base for Payroll Composer
  const payTargetStaff = useMemo(
    () => store.staff.find((s) => s.id === payStaffId) || store.staff[0] || null,
    [store.staff, payStaffId]
  );

  const computedPayBase = useMemo(() => {
    if (!payTargetStaff) return 0;
    if (payTargetStaff.fixedMonthlyARS > 0) return payTargetStaff.fixedMonthlyARS;
    return Math.round(payHours * payTargetStaff.hourlyRateARS);
  }, [payTargetStaff, payHours]);

  const computedPayNet = Math.max(
    0,
    computedPayBase + (Number(payBonus) || 0) - (Number(payDeductions) || 0)
  );

  // KPIs
  const kpis = useMemo(() => {
    const activeCount = store.staff.filter((s) => s.status !== 'Inactivo').length;
    const totalHours = store.staff.reduce((acc, s) => acc + s.loggedHoursMonth, 0);
    const pendingPayrollTotal = store.payrolls
      .filter((p) => p.status !== 'Pagada')
      .reduce((acc, p) => acc + p.netAmountARS, 0);
    const certsExpiring = store.staff.reduce(
      (acc, s) =>
        acc +
        s.certifications.filter((c) => evaluateCertExpiry(c.expiryISO) !== 'Vigente').length,
      0
    );

    return {
      activeCount,
      totalStaff: store.staff.length,
      totalHours,
      pendingPayrollTotal,
      certsExpiring,
    };
  }, [store.staff, store.payrolls]);

  // Analytics Chart Data
  const deptPayrollChart = useMemo(() => {
    return STAFF_DEPARTMENTS.map((dept) => {
      const members = store.staff.filter((s) => s.department === dept);
      const totalMiles = Math.round(
        members.reduce(
          (acc, s) => acc + (s.fixedMonthlyARS || s.hourlyRateARS * s.loggedHoursMonth),
          0
        ) / 1000
      );
      return {
        name: dept.split(' ')[0],
        costoMiles: totalMiles,
        colaboradores: members.length,
      };
    }).filter((d) => d.colaboradores > 0);
  }, [store.staff]);

  const hoursChart = useMemo(() => {
    return store.staff.map((s) => ({
      name: s.fullName.split(' ').slice(0, 2).join(' '),
      registradas: s.loggedHoursMonth,
      objetivo: s.weeklyTargetHours * 4,
    }));
  }, [store.staff]);

  // Staff Modal Handlers
  const openCreateStaff = () => {
    setEditingStaffId(null);
    setStFullName('');
    setStDni('');
    setStCuil('');
    setStRoleTitle('');
    setStDept('Cuerpo Técnico');
    setStContract('Monotributo / Honorarios');
    setStStatus('Activo');
    setStHourlyRate(14000);
    setStFixedMonthly(450000);
    setStWeeklyHours(25);
    setStAlias('');
    setStPhone('');
    setStEmail('');
    setStCategories('Plantel General');
    setStMedia([]);
    setStaffModalOpen(true);
  };

  const openEditStaff = (s: StaffMemberRecord) => {
    setEditingStaffId(s.id);
    setStFullName(s.fullName);
    setStDni(s.dni);
    setStCuil(s.cuil);
    setStRoleTitle(s.roleTitle);
    setStDept(s.department);
    setStContract(s.contractType);
    setStStatus(s.status);
    setStHourlyRate(s.hourlyRateARS);
    setStFixedMonthly(s.fixedMonthlyARS);
    setStWeeklyHours(s.weeklyTargetHours);
    setStAlias(s.bankAlias);
    setStPhone(s.phone);
    setStEmail(s.email);
    setStCategories(s.assignedCategories);
    setStMedia(getEntityMedia(s.id));
    setStaffModalOpen(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stFullName.trim()) return;

    const centralProfileKind =
      stDept === 'Salud & Ciencias'
        ? 'Staff Salud'
        : stDept === 'Administración'
        ? 'Directivo / Admin'
        : 'Cuerpo Técnico';

    const centralRes = await registry.upsertCentralPerson({
      fullName: stFullName.trim(),
      profileKind: centralProfileKind,
      roleTag: stRoleTitle.trim() || 'Staff Deportivo',
      primaryDiscipline: stDept,
      categoryName: stCategories.trim() || 'Plantel General',
      positionOrSpecialty: stRoleTitle.trim() || 'Staff',
      status: stStatus === 'Activo' || stStatus === 'Guardia Activa' ? 'Habilitado' : 'Inactivo',
      dni: stDni.trim() || 'S/D',
      birthDateISO: '1988-01-01',
      phone: stPhone.trim(),
      email: stEmail.trim(),
      medicalNotes: `CUIL ${stCuil.trim() || 'S/D'} · Carga ${Number(stWeeklyHours) || 20}h/sem`,
      allowUpdateExisting: true,
    });

    if (editingStaffId) {
      const existing = store.staff.find((s) => s.id === editingStaffId);
      const updatedStaff: StaffMemberRecord | null = existing
        ? {
            ...existing,
            fullName: stFullName.trim(),
            dni: stDni.trim() || 'S/D',
            cuil: stCuil.trim() || 'S/D',
            roleTitle: stRoleTitle.trim() || 'Staff Deportivo',
            department: stDept,
            contractType: stContract,
            status: stStatus,
            hourlyRateARS: Number(stHourlyRate) || 0,
            fixedMonthlyARS: Number(stFixedMonthly) || 0,
            weeklyTargetHours: Number(stWeeklyHours) || 20,
            bankAlias: stAlias.trim(),
            phone: stPhone.trim(),
            email: stEmail.trim(),
            assignedCategories: stCategories.trim(),
            updatedAtISO: new Date().toISOString(),
          }
        : null;

      setStore((prev) => ({
        ...prev,
        staff: prev.staff.map((s) =>
          s.id === editingStaffId && updatedStaff ? updatedStaff : s
        ),
      }));
      if (updatedStaff) {
        syncStaffToFirestore(updatedStaff, centralRes.person.id);
        if (
          stDept === 'Cuerpo Técnico' ||
          /prof|entrenador|dt|director t[eé]cnico|preparador|coach/i.test(stRoleTitle)
        ) {
          const inferredProfRole: SportProRole = /director t[eé]cnico|\bdt\b/i.test(stRoleTitle)
            ? 'Director Técnico (DT)'
            : /preparador/i.test(stRoleTitle)
            ? 'Preparador Físico'
            : /entrenador|coach/i.test(stRoleTitle)
            ? 'Entrenador'
            : 'Profesor';
          const parsedDisciplines = stCategories
            .split(/[,·/]+/)
            .map((s) => s.trim())
            .filter(Boolean);
          void registerServerProfessor(activeInstitution.id, {
            id: centralRes.person.id || updatedStaff.id,
            officialId: centralRes.person.legajoCode || updatedStaff.legajoCode,
            fullName: stFullName.trim(),
            role: inferredProfRole,
            roleLabel: stRoleTitle.trim() || inferredProfRole,
            disciplines: parsedDisciplines.length > 0 ? parsedDisciplines : ['General'],
          }).catch(() => undefined);
        }
      }
      if (stMedia.length > 0) {
        saveEntityMedia(editingStaffId, stMedia);
        setMediaRevision((r) => r + 1);
      }
      logAudit('Edición Legajo RRHH', 'recursos_humanos', `Legajo actualizado: ${stFullName.trim()}`);
      showToast(`Legajo de ${stFullName.trim()} actualizado y sincronizado.`);
      setStaffModalOpen(false);
      return;
    }

    const newId = `stf_${Date.now()}`;
    const legajoCode = `RRHH-${String(store.staff.length + 1).padStart(3, '0')}`;
    const newStaff: StaffMemberRecord = {
      id: newId,
      legajoCode,
      fullName: stFullName.trim(),
      dni: stDni.trim() || 'S/D',
      cuil: stCuil.trim() || 'S/D',
      roleTitle: stRoleTitle.trim() || 'Profesor / Staff',
      department: stDept,
      contractType: stContract,
      status: stStatus,
      hourlyRateARS: Number(stHourlyRate) || 0,
      fixedMonthlyARS: Number(stFixedMonthly) || 0,
      weeklyTargetHours: Number(stWeeklyHours) || 20,
      loggedHoursMonth: 0,
      bankAlias: stAlias.trim(),
      phone: stPhone.trim(),
      email: stEmail.trim(),
      hireDateISO: new Date().toISOString().slice(0, 10),
      assignedCategories: stCategories.trim() || 'General',
      certifications: [],
      updatedAtISO: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      staff: [newStaff, ...prev.staff],
    }));
    setSelectedStaffId(newId);
    syncStaffToFirestore(newStaff, centralRes.person.id);

    if (
      stDept === 'Cuerpo Técnico' ||
      /prof|entrenador|dt|director t[eé]cnico|preparador|coach/i.test(stRoleTitle)
    ) {
      const inferredProfRole: SportProRole = /director t[eé]cnico|\bdt\b/i.test(stRoleTitle)
        ? 'Director Técnico (DT)'
        : /preparador/i.test(stRoleTitle)
        ? 'Preparador Físico'
        : /entrenador|coach/i.test(stRoleTitle)
        ? 'Entrenador'
        : 'Profesor';
      const parsedDisciplines = stCategories
        .split(/[,·/]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      void registerServerProfessor(activeInstitution.id, {
        id: centralRes.person.id || newId,
        officialId: centralRes.person.legajoCode || legajoCode,
        fullName: stFullName.trim(),
        role: inferredProfRole,
        roleLabel: stRoleTitle.trim() || inferredProfRole,
        disciplines: parsedDisciplines.length > 0 ? parsedDisciplines : ['General'],
      }).catch(() => undefined);
    }

    if (stMedia.length > 0) {
      saveEntityMedia(newId, stMedia);
      setMediaRevision((r) => r + 1);
    }

    if (centralRes.status === 'created') {
      await createModuleItem({
        moduleId: 'personas',
        areaId: 'area_personas',
        title: `${newStaff.fullName} — ${newStaff.roleTitle}`,
        subtitle: `DNI ${newStaff.dni} · ${legajoCode} · ${newStaff.department}`,
        category: 'Staff & Cuerpo Técnico',
        status: 'Habilitado',
        metricValue: `${newStaff.weeklyTargetHours}h/sem`,
        mediaAttachments: stMedia,
      });
    }

    showToast(
      centralRes.status === 'updated'
        ? `${newStaff.fullName} incorporado a RRHH y vinculado al legajo existente ${centralRes.person.legajoCode}.`
        : `${newStaff.fullName} incorporado a RRHH y sincronizado al Padrón Central.`
    );
    setStaffModalOpen(false);
  };

  // Add Certification & Hours & Media in Inspector
  const handleAddHours = () => {
    if (!selectedStaff || addHoursIn <= 0) return;
    const updated: StaffMemberRecord = {
      ...selectedStaff,
      loggedHoursMonth: selectedStaff.loggedHoursMonth + Number(addHoursIn),
    };
    setStore((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === selectedStaff.id ? updated : s)),
    }));
    syncStaffToFirestore(updated);
    showToast(`+${addHoursIn} hs registradas a ${selectedStaff.fullName}.`);
  };

  const handleAddCertification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff || !newCertName.trim()) return;
    const updated: StaffMemberRecord = {
      ...selectedStaff,
      certifications: [
        ...selectedStaff.certifications,
        {
          id: `cert_${Date.now()}`,
          name: newCertName.trim(),
          codeOrLicense: newCertCode.trim() || 'CERT-REG',
          expiryISO: newCertExpiry,
          status: evaluateCertExpiry(newCertExpiry),
        },
      ],
    };
    setStore((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === selectedStaff.id ? updated : s)),
    }));
    syncStaffToFirestore(updated);
    setNewCertName('');
    setNewCertCode('');
    showToast('Certificación / matrícula agregada al legajo.');
  };

  const handleRenewCertification = (staffId: string, certId: string) => {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const nextIso = nextYear.toISOString().slice(0, 10);
    const target = store.staff.find((s) => s.id === staffId);
    const updated = target
      ? {
          ...target,
          certifications: target.certifications.map((c) =>
            c.id === certId ? { ...c, expiryISO: nextIso, status: 'Vigente' as const } : c
          ),
        }
      : null;
    setStore((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === staffId && updated ? updated : s)),
    }));
    if (updated) syncStaffToFirestore(updated);
    showToast(`Certificación renovada hasta ${nextIso}.`);
  };

  const handleSaveStaffMedia = () => {
    if (!selectedStaff || staffMediaDraft.length === 0) return;
    const merged = [...selectedStaffMedia, ...staffMediaDraft];
    saveEntityMedia(selectedStaff.id, merged);
    setStaffMediaDraft([]);
    setMediaRevision((r) => r + 1);
    showToast('Archivos multimedia guardados en el legajo RRHH.');
  };

  // Create Payroll Liquidation
  const handleCreatePayroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTargetStaff) return;
    const payId = `pay_${Date.now()}`;
    const newPay: PayrollLiquidationRecord = {
      id: payId,
      staffId: payTargetStaff.id,
      staffName: payTargetStaff.fullName,
      department: payTargetStaff.department,
      periodLabel: payPeriod.trim() || 'Diciembre 2026',
      hoursWorked: Number(payHours) || 0,
      baseAmountARS: computedPayBase,
      bonusARS: Number(payBonus) || 0,
      deductionsARS: Number(payDeductions) || 0,
      netAmountARS: computedPayNet,
      status: 'Pendiente',
      notes: payNotes.trim(),
      createdAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      payrolls: [newPay, ...prev.payrolls],
    }));
    syncPayrollToFirestore(newPay);
    if (payMedia.length > 0) {
      saveEntityMedia(payId, payMedia);
      setMediaRevision((r) => r + 1);
    }
    logAudit(
      'Nueva Liquidación RRHH',
      'recursos_humanos',
      `Liquidación generada para ${payTargetStaff.fullName} (${currency} ${computedPayNet.toLocaleString('es-AR')}).`
    );
    setPayBonus(0);
    setPayDeductions(0);
    setPayNotes('');
    setPayMedia([]);
    showToast(`Liquidación generada para ${payTargetStaff.fullName}.`);
  };

  // Create Shift / Guard
  const handleCreateShift = (e: React.FormEvent) => {
    e.preventDefault();
    const st = store.staff.find((s) => s.id === shStaffId) || store.staff[0];
    if (!st) return;
    const shId = `shf_${Date.now()}`;
    const weekday = new Date(`${shDate}T12:00:00`).toLocaleDateString('es-AR', {
      weekday: 'short',
    });
    const newShift: ShiftGuardRecord = {
      id: shId,
      staffId: st.id,
      staffName: st.fullName,
      backupStaffName: shBackupName.trim() || 'Suplente de Turno',
      sector: shSector.trim() || 'Sede Principal',
      dayLabel: weekday,
      dateISO: shDate,
      timeRange: shTime.trim(),
      shiftType: shType,
      status: 'Programada',
      notes: shNotes.trim(),
    };
    setStore((prev) => ({
      ...prev,
      shifts: [newShift, ...prev.shifts],
    }));
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'hr_records', {
      id: shId,
      recordType: 'shift',
      title: `${st.fullName} · ${newShift.sector}`,
      status: newShift.status,
      payload: newShift as unknown as Record<string, unknown>,
    });
    if (shMedia.length > 0) {
      saveEntityMedia(shId, shMedia);
      setMediaRevision((r) => r + 1);
    }
    setShNotes('');
    setShMedia([]);
    showToast(`Guardia asignada a ${st.fullName} (${shDate}).`);
  };

  // Create Leave Request
  const handleCreateLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const st = store.staff.find((s) => s.id === lvStaffId) || store.staff[0];
    if (!st || !lvReason.trim()) return;
    const lvId = `lv_${Date.now()}`;
    const newLeave: LeaveRequestRecord = {
      id: lvId,
      staffId: st.id,
      staffName: st.fullName,
      leaveType: lvType,
      startDateISO: lvStart,
      endDateISO: lvEnd,
      replacementName: lvReplacement.trim() || 'A designar',
      reason: lvReason.trim(),
      status: 'Pendiente',
      createdAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      leaves: [newLeave, ...prev.leaves],
    }));
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'hr_records', {
      id: lvId,
      recordType: 'leave',
      title: `${st.fullName} · ${lvType}`,
      status: newLeave.status,
      payload: newLeave as unknown as Record<string, unknown>,
    });
    if (lvMedia.length > 0) {
      saveEntityMedia(lvId, lvMedia);
      setMediaRevision((r) => r + 1);
    }
    setLvReason('');
    setLvMedia([]);
    showToast(`Solicitud de ${lvType} registrada para ${st.fullName}.`);
  };

  const handleLeaveDecision = (lvId: string, decision: 'Aprobada' | 'Rechazada') => {
    const target = store.leaves.find((l) => l.id === lvId);
    const updatedLeave = target ? { ...target, status: decision } : null;
    setStore((prev) => ({
      ...prev,
      leaves: prev.leaves.map((l) => (l.id === lvId ? { ...l, status: decision } : l)),
      staff:
        decision === 'Aprobada' && target
          ? prev.staff.map((s) =>
              s.id === target.staffId ? { ...s, status: 'En Licencia' } : s
            )
          : prev.staff,
    }));
    if (updatedLeave) {
      void pushSubmoduleRecordToFirestore(activeInstitution.id, 'hr_records', {
        id: updatedLeave.id,
        recordType: 'leave',
        title: `${updatedLeave.staffName} · ${updatedLeave.leaveType}`,
        status: updatedLeave.status,
        payload: updatedLeave as unknown as Record<string, unknown>,
      });
    }
    if (target) {
      addNotification({
        title: `Licencia ${decision}: ${target.staffName}`,
        body: `${target.leaveType} (${target.startDateISO} al ${target.endDateISO}) · Reemplazo: ${target.replacementName}.`,
        level: decision === 'Aprobada' ? 'info' : 'warning',
        category: 'Sistema',
        moduleId: 'recursos_humanos',
        source: 'Recursos Humanos',
      });
    }
    showToast(`Solicitud marcada como ${decision}.`);
  };

  // Surface tokens
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'bg-white border border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const modalCard = isDark
    ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-2xl'
    : 'bg-white border-slate-200 text-slate-900 shadow-2xl';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-rose-500';

  if (!isLeader) {
    return (
      <div className="space-y-5">
        <CrimsonSectionBanner
          title="Recursos Humanos & Cuerpo Técnico"
          subtitle={`04. Personas y Plantel · ${activeInstitution.crestInitials} · Acceso protegido`}
          icon={<Briefcase className="w-5 h-5" />}
          helpId="recursos_humanos"
        />
        <div
          className={`p-8 rounded-2xl text-center space-y-3 ${cardSurface}`}
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        >
          <Lock className="w-8 h-8 text-rose-500 mx-auto" />
          <h3 className="text-base font-display font-bold">
            Acceso Restringido · Dirección y Administración
          </h3>
          <p className={`text-xs max-w-md mx-auto ${mutedText}`}>
            Los legajos de RRHH, CUIL, datos bancarios y liquidaciones de honorarios de{' '}
            {activeInstitution.name} están restringidos a roles de Dirección y Administración institucional.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <CrimsonSectionBanner
        title="Recursos Humanos & Cuerpo Técnico"
        subtitle={`04. Personas y Plantel · ${activeInstitution.crestInitials} · Legajos, matrículas y honorarios`}
        icon={<Briefcase className="w-5 h-5" />}
        helpId="recursos_humanos"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  exportHrPayrollCSV(store.staff, store.payrolls, activeInstitution.name)
                }
                className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${subSurface}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="recursos_humanos.btn_csv" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${subSurface}`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <HelpInfoButton helpId="recursos_humanos.btn_imprimir" size="xs" />
            </div>

            <BulkImportButton
              moduleId="cuerpo_tecnico_rrhh"
              alternateModuleIds={['cuerpo_tecnico_rrhh', 'padron_central']}
              variant="banner"
            />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateStaff}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Nuevo Colaborador</span>
              </button>
              <HelpInfoButton helpId="recursos_humanos.btn_nuevo" size="xs" />
            </div>
          </div>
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
          label="Staff Activo"
          value={kpis.activeCount}
          secondaryValue={`de ${kpis.totalStaff} legajos`}
          subtitle="Entrenadores, cuerpo médico y gestión"
          accentColor="#2E8B6D"
          visualKey="staff"
          indexSeed={0}
          helpId="recursos_humanos.kpi_staff"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Horas Registradas (Mes)"
          value={`${kpis.totalHours}h`}
          secondaryValue="Campo & Sala"
          subtitle="Carga operativa mensual del personal"
          accentColor="#3B7DDD"
          visualKey="entrenamiento campo"
          indexSeed={1}
          helpId="recursos_humanos.kpi_horas"
          icon={<Clock className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Honorarios por Abonar"
          value={`${currency} ${kpis.pendingPayrollTotal.toLocaleString('es-AR')}`}
          subtitle="Liquidaciones pendientes de pago"
          subtitleAccent={kpis.pendingPayrollTotal > 0}
          accentColor="#C83246"
          visualKey="honorarios caja"
          indexSeed={2}
          helpId="recursos_humanos.kpi_honorarios"
          icon={<CreditCard className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Licencias / Certificados"
          value={kpis.certsExpiring}
          secondaryValue="Por renovar"
          subtitle="Matrículas, seguros y habilitaciones"
          accentColor="#C68A32"
          visualKey="certificado alerta"
          indexSeed={3}
          helpId="recursos_humanos.kpi_licencias"
          icon={<BadgeCheck className="w-4 h-4" />}
        />
      </div>

      {/* Tabs Navigation */}
      <div
        className={`p-1.5 rounded-xl flex flex-wrap items-center gap-1 ${cardSurface}`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        {[
          { id: 'legajos', label: 'Legajos & Certificaciones', icon: Users },
          { id: 'honorarios', label: 'Honorarios & Liquidaciones', icon: CreditCard },
          { id: 'guardias', label: 'Guardias & Turnos', icon: Clock },
          { id: 'licencias', label: 'Licencias & Reemplazos', icon: CalendarClock },
          { id: 'analitica', label: 'Analítica RRHH', icon: BarChart3 },
          { id: 'desarrollo_dt', label: 'Desarrollo DT (3.10)', icon: Award },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <div key={t.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(t.id as HRTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white font-semibold'
                    : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
              <HelpInfoButton helpId={`recursos_humanos.tab_${t.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: LEGAJOS & CERTIFICACIONES */}
      {activeTab === 'legajos' && (
        <div className="space-y-4">
          {/* Filter Toolbar */}
          <div
            className={`p-3.5 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs ${cardSurface}`}
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          >
            <div className="md:col-span-5 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar profesor, DT, legajo, DNI o categoría..."
                className={`w-full pl-8 pr-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as typeof deptFilter)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              >
                <option value="Todos">Todos los departamentos</option>
                {STAFF_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={contractFilter}
                onChange={(e) => setContractFilter(e.target.value as typeof contractFilter)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              >
                <option value="Todos">Todas las contrataciones</option>
                {STAFF_CONTRACT_TYPES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start text-xs">
            {/* Staff Directory */}
            <div className="xl:col-span-6 space-y-2.5">
              {filteredStaff.map((s) => {
                const isSel = selectedStaffId === s.id;
                const expiringCount = s.certifications.filter(
                  (c) => evaluateCertExpiry(c.expiryISO) !== 'Vigente'
                ).length;

                return (
                  <div
                    key={s.id}
                    onClick={() => setSelectedStaffId(s.id)}
                    className={`p-4 cursor-pointer transition-colors space-y-2 ${cardSurface} ${
                      isSel ? 'ring-1 ring-rose-500' : ''
                    }`}
                    style={{ '--neon-accent': isSel ? '#C83246' : '#2E8B6D' } as React.CSSProperties}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className={`text-[11px] ${mutedText}`}>
                          <span className="font-mono text-rose-500 font-semibold">
                            {s.legajoCode}
                          </span>
                          <span> · </span>
                          <span>{s.department}</span>
                          <span> · </span>
                          <span>{s.contractType}</span>
                        </p>
                        <h3 className="font-display font-bold text-base mt-0.5 truncate">
                          {s.fullName}
                        </h3>
                        <p className={mutedText}>{s.roleTitle}</p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium whitespace-nowrap ${
                          s.status === 'Activo' || s.status === 'Guardia Activa'
                            ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10'
                            : s.status === 'En Licencia'
                            ? 'text-amber-500 border-amber-500/30 bg-amber-500/10'
                            : 'text-rose-500 border-rose-500/30 bg-rose-500/10'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/5 text-[11px]">
                      <span className={`font-mono tabular-nums ${mutedText}`}>
                        {s.loggedHoursMonth}h / {s.weeklyTargetHours * 4}h obj.
                      </span>
                      <div className="flex items-center gap-3">
                        {expiringCount > 0 && (
                          <span className="text-amber-500 font-semibold">
                            {expiringCount} cert. por revisar
                          </span>
                        )}
                        <span className="font-mono font-semibold text-emerald-500 tabular-nums">
                          {s.fixedMonthlyARS > 0
                            ? `${currency} ${s.fixedMonthlyARS.toLocaleString('es-AR')}/mes`
                            : `${currency} ${s.hourlyRateARS.toLocaleString('es-AR')}/h`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Staff Inspector */}
            <div className="xl:col-span-6">
              {selectedStaff ? (
                <div
                  className={`p-5 space-y-4 ${cardSurface}`}
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-rose-500 font-semibold">
                        {selectedStaff.legajoCode} · CUIL {selectedStaff.cuil}
                      </p>
                      <h2 className="text-lg font-display font-bold truncate">
                        {selectedStaff.fullName}
                      </h2>
                      <p className={mutedText}>
                        {selectedStaff.roleTitle} · {selectedStaff.assignedCategories}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditStaff(selectedStaff)}
                        title="Editar Legajo"
                        className="p-2 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestDoubleConfirm({
                            title: `Dar de baja legajo "${selectedStaff.fullName}"`,
                            description:
                              'El colaborador se quitará del listado activo de RRHH de esta sede.',
                            confirmLabel: 'Eliminar Legajo',
                            onConfirm: () => {
                              setStore((prev) => ({
                                ...prev,
                                staff: prev.staff.filter((x) => x.id !== selectedStaff.id),
                              }));
                              void deleteSubmoduleRecordFromFirestore(
                                activeInstitution.id,
                                'hr_records',
                                selectedStaff.id
                              );
                              showToast('Legajo eliminado.');
                            },
                          })
                        }
                        title="Eliminar Legajo"
                        className="p-2 rounded-lg border border-slate-300 dark:border-white/15 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Staff Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: selectedStaff.legajoCode,
                          type: 'athlete',
                          institutionId: activeInstitution.id,
                          targetId: selectedStaff.id,
                          title: selectedStaff.fullName,
                          subtitle: `${activeInstitution.name} · Credencial Staff RRHH`,
                          metadata: {
                            Legajo: selectedStaff.legajoCode,
                            Cargo: selectedStaff.roleTitle,
                            Departamento: selectedStaff.department,
                            CUIL: selectedStaff.cuil,
                            Estado: selectedStaff.status,
                          },
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Credencial QR</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSigningTarget({ kind: 'staff', id: selectedStaff.id });
                        setSignaturePadOpen(true);
                      }}
                      className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${subSurface}`}
                    >
                      <PenTool className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        {selectedStaff.signatureDataUrl ? 'Actualizar Firma' : 'Firmar Legajo'}
                      </span>
                    </button>
                  </div>

                  {/* Contact & Bank Alias */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className={`p-3 rounded-lg border space-y-1 ${subSurface}`}>
                      <p className={`text-[10px] ${mutedText}`}>Contacto</p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-emerald-500" />
                        <span>{selectedStaff.phone || 'Sin teléfono'}</span>
                      </p>
                      <p className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3 h-3 text-sky-500" />
                        <span className="truncate">{selectedStaff.email || 'Sin email'}</span>
                      </p>
                    </div>

                    <div className={`p-3 rounded-lg border space-y-1 ${subSurface}`}>
                      <p className={`text-[10px] ${mutedText}`}>Alias / Datos de Pago</p>
                      <p className="font-mono font-semibold truncate">
                        {selectedStaff.bankAlias || 'Alias no cargado'}
                      </p>
                      <p className={`text-[11px] font-mono ${mutedText}`}>
                        Ingreso: {selectedStaff.hireDateISO}
                      </p>
                    </div>
                  </div>

                  {/* Assigned Users / Students Under This Professor */}
                  {(() => {
                    const staffNameLower = selectedStaff.fullName.trim().toLowerCase();
                    const combinedMap = new Map<
                      string,
                      { id: string; fullName: string; role: string; discipline: string; code: string }
                    >();
                    instMembers.forEach((m) => {
                      const matches =
                        m.assignedProfessorId === selectedStaff.id ||
                        (m.assignedProfessorName || '').trim().toLowerCase() === staffNameLower;
                      if (matches) {
                        combinedMap.set(m.id, {
                          id: m.id,
                          fullName: m.fullName,
                          role: m.roleLabel || m.role,
                          discipline: m.disciplines?.[0] || 'General',
                          code: m.officialId,
                        });
                      }
                    });
                    registry.persons.forEach((p) => {
                      const matches =
                        p.assignedProfessorId === selectedStaff.id ||
                        (p.assignedProfessorName || '').trim().toLowerCase() === staffNameLower;
                      if (matches && !combinedMap.has(p.linkedUserId || p.id)) {
                        combinedMap.set(p.linkedUserId || p.id, {
                          id: p.id,
                          fullName: p.fullName,
                          role: p.ax02RoleTitle || p.roleTag,
                          discipline: p.primaryDiscipline,
                          code: p.legajoCode,
                        });
                      }
                    });
                    const assignedList = Array.from(combinedMap.values());
                    return (
                      <div className={`p-3 rounded-lg border space-y-2 ${subSurface}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Alumnos / Usuarios a Cargo ({assignedList.length})</span>
                          </span>
                        </div>
                        {assignedList.length === 0 ? (
                          <p className={`text-[11px] ${mutedText}`}>
                            Aún no hay atletas o socios asignados a {selectedStaff.fullName}.
                          </p>
                        ) : (
                          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                            {assignedList.map((al) => (
                              <div
                                key={al.id}
                                className="flex items-center justify-between gap-2 p-2 rounded-lg border border-white/[0.06] bg-slate-500/5 text-[11px]"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold truncate">{al.fullName}</p>
                                  <p className={`text-[10px] truncate ${mutedText}`}>
                                    {al.discipline} · {al.role}
                                  </p>
                                </div>
                                <span className="font-mono text-[10px] text-rose-400 shrink-0">
                                  {al.code}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Monthly Hours Log */}
                  <div className={`p-3 rounded-lg border space-y-2 ${subSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Registro de Horas Mensuales</span>
                      <span className="font-mono font-bold text-sky-500 tabular-nums">
                        {selectedStaff.loggedHoursMonth}h / {selectedStaff.weeklyTargetHours * 4}h
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={addHoursIn}
                        onChange={(e) => setAddHoursIn(Number(e.target.value))}
                        className={`w-24 px-2.5 py-1.5 rounded-lg border font-mono ${inputSurface}`}
                      />
                      <button
                        type="button"
                        onClick={handleAddHours}
                        className="px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-500 font-semibold cursor-pointer"
                      >
                        + Cargar Horas
                      </button>
                    </div>
                  </div>

                  {/* Certifications & Licenses */}
                  <div className={`p-3 rounded-lg border space-y-2.5 ${subSurface}`}>
                    <h4 className="font-semibold flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-rose-500" />
                      <span>Títulos, Matrículas &amp; RCP / ART</span>
                    </h4>

                    {selectedStaff.certifications.map((cert) => {
                      const status = evaluateCertExpiry(cert.expiryISO);
                      return (
                        <div
                          key={cert.id}
                          className={`p-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${subSurface}`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{cert.name}</p>
                            <p className={`text-[10px] font-mono ${mutedText}`}>
                              {cert.codeOrLicense} · Vence {cert.expiryISO}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-semibold ${
                                status === 'Vigente'
                                  ? 'text-emerald-500'
                                  : status === 'Por Vencer'
                                  ? 'text-amber-500'
                                  : 'text-rose-500'
                              }`}
                            >
                              {status}
                            </span>
                            {status !== 'Vigente' && (
                              <button
                                type="button"
                                onClick={() => handleRenewCertification(selectedStaff.id, cert.id)}
                                className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer"
                              >
                                Renovar +1A
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <form onSubmit={handleAddCertification} className="grid grid-cols-1 sm:grid-cols-4 gap-1.5">
                      <input
                        type="text"
                        value={newCertName}
                        onChange={(e) => setNewCertName(e.target.value)}
                        placeholder="Certificación / Matrícula"
                        className={`sm:col-span-2 px-2.5 py-1.5 rounded border text-xs ${inputSurface}`}
                      />
                      <input
                        type="date"
                        value={newCertExpiry}
                        onChange={(e) => setNewCertExpiry(e.target.value)}
                        className={`px-2 py-1.5 rounded border font-mono text-xs ${inputSurface}`}
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                      >
                        + Agregar
                      </button>
                    </form>
                  </div>

                  {selectedStaff.signatureDataUrl && (
                    <div className={`p-3 rounded-lg border space-y-1.5 ${subSurface}`}>
                      <p className="font-semibold text-emerald-500 flex items-center gap-1.5">
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>Firma Digital Verificada en Legajo</span>
                      </p>
                      <img
                        src={selectedStaff.signatureDataUrl}
                        alt="Firma colaborador"
                        className="h-14 bg-white rounded border border-slate-200 p-1 object-contain"
                      />
                    </div>
                  )}

                  {/* Multimedia Upload & Gallery */}
                  <div className="space-y-2">
                    <MediaAttachmentUploader
                      compact
                      isDark={isDark}
                      label="Importar Foto, Video o GIF al Legajo (Título, DNI, Contrato)"
                      attachments={staffMediaDraft}
                      onChange={setStaffMediaDraft}
                    />
                    {staffMediaDraft.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSaveStaffMedia}
                        className="w-full py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
                      >
                        Guardar Archivos en Legajo ({staffMediaDraft.length})
                      </button>
                    )}
                    {selectedStaffMedia.length > 0 && (
                      <MediaAttachmentGallery attachments={selectedStaffMedia} compact />
                    )}
                  </div>
                </div>
              ) : (
                <div
                  className={`p-8 text-center ${cardSurface} ${mutedText}`}
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                >
                  Seleccioná un colaborador para abrir su legajo completo.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HONORARIOS & LIQUIDACIONES */}
      {activeTab === 'honorarios' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-3">
            {store.payrolls.map((pay) => (
              <div
                key={pay.id}
                className={`p-4 space-y-2.5 ${cardSurface}`}
                style={{ '--neon-accent': pay.status === 'Pagada' ? '#2E8B6D' : '#3B7DDD' } as React.CSSProperties}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={`text-[11px] ${mutedText}`}>
                      <span className="font-mono text-rose-500 font-semibold">
                        {pay.periodLabel}
                      </span>
                      <span> · </span>
                      <span>{pay.department}</span>
                      <span> · </span>
                      <span className="font-mono tabular-nums">{pay.hoursWorked}h</span>
                    </p>
                    <h3 className="font-display font-bold text-base mt-0.5">{pay.staffName}</h3>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-mono font-bold tabular-nums text-rose-500">
                      {currency} {pay.netAmountARS.toLocaleString('es-AR')}
                    </p>
                    <span
                      className={`text-[11px] font-semibold ${
                        pay.status === 'Pagada'
                          ? 'text-emerald-500'
                          : pay.status === 'Aprobada'
                          ? 'text-sky-500'
                          : 'text-amber-500'
                      }`}
                    >
                      {pay.status}
                    </span>
                  </div>
                </div>

                <p className={mutedText}>
                  Base {currency} {pay.baseAmountARS.toLocaleString('es-AR')} · Plus {currency}{' '}
                  {pay.bonusARS.toLocaleString('es-AR')} · Desc. {currency}{' '}
                  {pay.deductionsARS.toLocaleString('es-AR')}
                  {pay.notes ? ` — ${pay.notes}` : ''}
                </p>

                <MediaAttachmentGallery entityId={pay.id} compact />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {pay.status === 'Pendiente' && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = { ...pay, status: 'Aprobada' as const };
                        setStore((prev) => ({
                          ...prev,
                          payrolls: prev.payrolls.map((x) => (x.id === pay.id ? updated : x)),
                        }));
                        syncPayrollToFirestore(updated);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-500 font-semibold cursor-pointer"
                    >
                      Aprobar Liquidación
                    </button>
                  )}

                  {pay.status !== 'Pagada' && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated: PayrollLiquidationRecord = {
                          ...pay,
                          status: 'Pagada',
                          paymentRef: `TRF-${Date.now().toString().slice(-6)}`,
                        };
                        setStore((prev) => ({
                          ...prev,
                          payrolls: prev.payrolls.map((x) => (x.id === pay.id ? updated : x)),
                        }));
                        syncPayrollToFirestore(updated);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
                    >
                      Marcar Pagada
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSigningTarget({ kind: 'payroll', id: pay.id });
                      setSignaturePadOpen(true);
                    }}
                    className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer ${subSurface}`}
                  >
                    <PenTool className="w-3 h-3" />
                    <span>{pay.signatureDataUrl ? 'Recibo Firmado ✓' : 'Firmar Recibo'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReceiptModalPayroll(pay)}
                    className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer ${subSurface}`}
                  >
                    <Printer className="w-3 h-3" />
                    <span>Ver Recibo</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Payroll Calculator Form */}
          <form
            onSubmit={handleCreatePayroll}
            className={`lg:col-span-5 p-5 space-y-3 h-fit ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-rose-500" />
              <span>Liquidador de Honorarios &amp; Haberes ARS$</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Colaborador</label>
                <select
                  value={payStaffId}
                  onChange={(e) => {
                    setPayStaffId(e.target.value);
                    const found = store.staff.find((s) => s.id === e.target.value);
                    if (found) setPayHours(found.loggedHoursMonth || found.weeklyTargetHours * 4);
                  }}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {store.staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.contractType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Periodo</label>
                <input
                  type="text"
                  value={payPeriod}
                  onChange={(e) => setPayPeriod(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Horas Trabajadas</label>
                <input
                  type="number"
                  min={0}
                  value={payHours}
                  onChange={(e) => setPayHours(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Plus / Adicional ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={payBonus}
                  onChange={(e) => setPayBonus(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Descuentos ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={payDeductions}
                  onChange={(e) => setPayDeductions(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
            </div>

            <div className={`p-3 rounded-lg border flex items-center justify-between ${subSurface}`}>
              <span>Neto Calculado a Liquidar</span>
              <span className="text-lg font-mono font-bold text-rose-500 tabular-nums">
                {currency} {computedPayNet.toLocaleString('es-AR')}
              </span>
            </div>

            <input
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="Concepto / número de factura o nota..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Importar Foto, Video o GIF de Factura o Comprobante"
              attachments={payMedia}
              onChange={setPayMedia}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Emitir Liquidación de Honorarios
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: GUARDIAS & TURNOS */}
      {activeTab === 'guardias' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-2.5">
            {store.shifts.map((sh) => (
              <div
                key={sh.id}
                className={`p-4 space-y-2 ${cardSurface}`}
                style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={`text-[11px] ${mutedText}`}>
                      <span className="font-mono text-rose-500 font-semibold">
                        {sh.dateISO} · {sh.timeRange}
                      </span>
                      <span> · </span>
                      <span>{sh.shiftType}</span>
                    </p>
                    <h3 className="font-display font-bold text-base mt-0.5">
                      {sh.staffName} — {sh.sector}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextStatus: ShiftGuardRecord['status'] =
                        sh.status === 'Programada'
                          ? 'En Curso'
                          : sh.status === 'En Curso'
                          ? 'Cubierta'
                          : 'Programada';
                      const updated = { ...sh, status: nextStatus };
                      setStore((prev) => ({
                        ...prev,
                        shifts: prev.shifts.map((x) => (x.id === sh.id ? updated : x)),
                      }));
                      void pushSubmoduleRecordToFirestore(activeInstitution.id, 'hr_records', {
                        id: updated.id,
                        recordType: 'shift',
                        title: `${updated.staffName} · ${updated.sector}`,
                        status: updated.status,
                        payload: updated as unknown as Record<string, unknown>,
                      });
                    }}
                    className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                      sh.status === 'Cubierta'
                        ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10'
                        : sh.status === 'En Curso'
                        ? 'text-sky-500 border-sky-500/30 bg-sky-500/10'
                        : 'text-amber-500 border-amber-500/30 bg-amber-500/10'
                    }`}
                  >
                    {sh.status}
                  </button>
                </div>

                <p className={mutedText}>
                  Suplente asignado: <strong>{sh.backupStaffName}</strong>
                  {sh.notes ? ` · ${sh.notes}` : ''}
                </p>
                <MediaAttachmentGallery entityId={sh.id} compact />
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateShift}
            className={`lg:col-span-5 p-5 space-y-3 h-fit ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-500" />
              <span>Asignar Guardia o Turno Operativo</span>
            </h3>

            <select
              value={shStaffId}
              onChange={(e) => setShStaffId(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            >
              {store.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.roleTitle})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={shSector}
                onChange={(e) => setShSector(e.target.value)}
                placeholder="Sector / Cancha / Sala"
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
              <input
                type="text"
                value={shBackupName}
                onChange={(e) => setShBackupName(e.target.value)}
                placeholder="Suplente de guardia"
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
              <input
                type="date"
                value={shDate}
                onChange={(e) => setShDate(e.target.value)}
                className={`px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
              />
              <input
                type="text"
                value={shTime}
                onChange={(e) => setShTime(e.target.value)}
                placeholder="17:00 - 21:00"
                className={`px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
              />
            </div>

            <select
              value={shType}
              onChange={(e) => setShType(e.target.value as ShiftGuardRecord['shiftType'])}
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            >
              <option value="Entrenamiento / Campo">Entrenamiento / Campo</option>
              <option value="Guardia Sala Gym">Guardia Sala Gym</option>
              <option value="Guardia Médica / DEA">Guardia Médica / DEA</option>
              <option value="Evento / Partido">Evento / Partido</option>
              <option value="Portería & Accesos">Portería &amp; Accesos</option>
            </select>

            <input
              type="text"
              value={shNotes}
              onChange={(e) => setShNotes(e.target.value)}
              placeholder="Instrucciones o llaves asignadas..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Importar Foto, Video o GIF de instructivo / sector"
              attachments={shMedia}
              onChange={setShMedia}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Programar Guardia
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: LICENCIAS & REEMPLAZOS */}
      {activeTab === 'licencias' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-2.5">
            {store.leaves.map((lv) => (
              <div
                key={lv.id}
                className={`p-4 space-y-2.5 ${cardSurface}`}
                style={{ '--neon-accent': lv.status === 'Aprobada' ? '#2E8B6D' : '#C68A32' } as React.CSSProperties}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={`text-[11px] ${mutedText}`}>
                      <span className="font-mono text-rose-500 font-semibold">
                        {lv.leaveType}
                      </span>
                      <span> · </span>
                      <span className="font-mono">
                        {lv.startDateISO} → {lv.endDateISO}
                      </span>
                    </p>
                    <h3 className="font-display font-bold text-base mt-0.5">{lv.staffName}</h3>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded border font-semibold ${
                      lv.status === 'Aprobada'
                        ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10'
                        : lv.status === 'Rechazada'
                        ? 'text-rose-500 border-rose-500/30 bg-rose-500/10'
                        : 'text-amber-500 border-amber-500/30 bg-amber-500/10'
                    }`}
                  >
                    {lv.status}
                  </span>
                </div>

                <p className={mutedText}>
                  {lv.reason} · Reemplazo cubierto por: <strong>{lv.replacementName}</strong>
                </p>
                <MediaAttachmentGallery entityId={lv.id} compact />

                {lv.status === 'Pendiente' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleLeaveDecision(lv.id, 'Aprobada')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer"
                    >
                      Aprobar Licencia
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLeaveDecision(lv.id, 'Rechazada')}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
                    >
                      Rechazar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateLeave}
            className={`lg:col-span-5 p-5 space-y-3 h-fit ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold">Registrar Solicitud de Licencia / Vacaciones</h3>

            <select
              value={lvStaffId}
              onChange={(e) => setLvStaffId(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            >
              {store.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={lvType}
                onChange={(e) => setLvType(e.target.value as LeaveRequestRecord['leaveType'])}
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                <option value="Vacaciones">Vacaciones</option>
                <option value="Licencia Médica">Licencia Médica</option>
                <option value="Capacitación / Congreso">Capacitación / Congreso</option>
                <option value="Franco Compensatorio">Franco Compensatorio</option>
                <option value="Permiso Particular">Permiso Particular</option>
              </select>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Desde</label>
                <input
                  type="date"
                  value={lvStart}
                  onChange={(e) => setLvStart(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Hasta</label>
                <input
                  type="date"
                  value={lvEnd}
                  onChange={(e) => setLvEnd(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
            </div>

            <input
              type="text"
              value={lvReplacement}
              onChange={(e) => setLvReplacement(e.target.value)}
              placeholder="Quién cubre / reemplaza el turno"
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <textarea
              rows={2}
              required
              value={lvReason}
              onChange={(e) => setLvReason(e.target.value)}
              placeholder="Motivo y detalle de cobertura..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Importar Foto, Video o GIF de certificado / constancia"
              attachments={lvMedia}
              onChange={setLvMedia}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Registrar Solicitud
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: ANALÍTICA RRHH */}
      {activeTab === 'analitica' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div
            className={`p-5 space-y-3 ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold">
              Masa Mensual Estimada por Departamento (Miles {currency})
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptPayrollChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="costoMiles"
                    name={`Miles ${currency}`}
                    fill="#C83246"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div
            className={`p-5 space-y-3 ${cardSurface}`}
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold">Horas Registradas vs. Objetivo Mensual</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hoursChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="registradas"
                    name="Registradas (h)"
                    fill="#2E8B6D"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="objetivo"
                    name="Objetivo (h)"
                    fill="#3B7DDD"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'desarrollo_dt' && (
        <div className="space-y-4">
          <Stage3CapabilityWorkbench
            defaultCategoryIds={['3.10']}
            showAuditMatrix={false}
            title="Desarrollo y Evaluación del Entrenador"
            subtitle="Autoevaluación post-sesión, devolución de coordinación, objetivos formativos del entrenador, capacitaciones, mentoría entre pares, retroalimentación anónima, plan de crecimiento e índice pedagógico."
          />
          <Stage9CapabilityWorkbench
            defaultCategoryIds={['9.10']}
            showAuditMatrix={false}
            compactMode={true}
            title="Desarrollo Profesional del Entrenador Personal, Certificaciones y Competencias"
            subtitle="Autoevaluación de sala, mentoría práctica, historial de cursos, vencimientos de matrícula/RCP, CSAT de cartera y matriz de 4 competencias PT."
          />
          <Stage10CapabilityWorkbench
            defaultCategoryIds={['10.6']}
            showAuditMatrix={false}
            compactMode={true}
            title="Programación, Suplencias, Topes Horarios y Observación de Instructores de Estudio"
            subtitle="Grilla de instructores por disciplina grupal, reemplazos sin conflicto, clases backup, feedback y límites semanales."
          />
          <Stage12CapabilityWorkbench
            defaultCategoryIds={['12.8']}
            showAuditMatrix={false}
            compactMode={true}
            title="Capacitación Interna Obligatoria, Inducción y Protocolos Institucionales"
            subtitle="Matriz obligatoria por rol, asignación por lotes, lectura firmada de protocolos, simulacros de emergencia y vencimientos."
          />
          <Stage14CapabilityWorkbench
            defaultCategoryIds={['14.8']}
            showAuditMatrix={false}
            compactMode={true}
            title="Staff Acuático: Reválidas de Guardavidas, Matriz de Guardia, RCP/DEA, Suplentes y Evaluaciones"
            subtitle="Control de libretas habilitantes, rotaciones en deck, asignaciones de profesores por carril y certificaciones de matronatación."
          />
          <Stage15CapabilityWorkbench
            defaultCategoryIds={['15.9']}
            lockedCapabilityCodes={[
              'AX-15-009', 'AX-15-081', 'AX-15-082', 'AX-15-083', 'AX-15-084',
              'AX-15-085', 'AX-15-086', 'AX-15-087', 'AX-15-088', 'AX-15-089', 'AX-15-090',
            ]}
            showAuditMatrix={false}
            compactMode={true}
            title="Formación de Instructores Marciales, Mesa Examinadora, Primeros Auxilios y Reválida Anual"
            subtitle="Trayecto de asistente a instructor, horas supervisadas, mentoría de maestro titular, didáctica infantil y validación anual del rol."
          />
          <Stage17CapabilityWorkbench
            defaultCategoryIds={['17.7']}
            lockedCapabilityCodes={[
              'AX-17-039', 'AX-17-061', 'AX-17-064', 'AX-17-065',
              'AX-17-067', 'AX-17-068', 'AX-17-069',
            ]}
            showAuditMatrix={false}
            compactMode={true}
            title="Masoterapeutas y Operadores de Cabina: Especialidades, Credenciales, Suplencias y Carga"
            subtitle="Habilitación por modalidad/aparatología (incl. crioterapia), vencimientos, supervisión de ingresos nuevos y balance ergonómico diario."
          />
          <Stage20CapabilityWorkbench
            lockedCapabilityCodes={['AX-20-021', 'AX-20-029', 'AX-20-035']}
            showAuditMatrix={false}
            compactMode={true}
            title="Coordinadores de Colonia, Guías Titulares/Respaldo y Relevos"
            subtitle="Asignación de coordinador por grupo de colonia, guías de ruta/respaldo habilitados y actas de relevo durante jornadas."
          />
        </div>
      )}

      {(activeTab === 'guardias' || activeTab === 'analitica') && (
        <Stage8CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-08-066',
            'AX-08-067',
            'AX-08-071',
            'AX-08-072',
            'AX-08-073',
            'AX-08-074',
            'AX-08-075',
            'AX-08-076',
            'AX-08-077',
            'AX-08-078',
            'AX-08-079',
            'AX-08-080',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Control Operativo del Equipo de Gimnasio y Cobertura Multi-Sede"
          subtitle="Distribución de personal por turno, evaluación de recepción e instructores, onboarding, capacitaciones obligatorias, reemplazos y clima interno."
        />
      )}

      {/* MODAL: CREAR / EDITAR COLABORADOR RRHH */}
      {staffModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setStaffModalOpen(false)}
        >
          <form
            onSubmit={handleSaveStaff}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 text-xs shadow-2xl ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">LEGAJO RRHH</p>
                <h2 className="text-lg font-display font-bold">
                  {editingStaffId ? 'Editar Legajo de Colaborador' : 'Alta de Colaborador / Staff'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Nombre y Apellido *</label>
                <input
                  type="text"
                  required
                  value={stFullName}
                  onChange={(e) => setStFullName(e.target.value)}
                  placeholder="Ej: Prof. Martina Quiroga"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Estado</label>
                <select
                  value={stStatus}
                  onChange={(e) => setStStatus(e.target.value as StaffStatus)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {STAFF_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Cargo / Especialidad</label>
                <input
                  type="text"
                  value={stRoleTitle}
                  onChange={(e) => setStRoleTitle(e.target.value)}
                  placeholder="Ej: Preparadora Física"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Departamento</label>
                <select
                  value={stDept}
                  onChange={(e) => setStDept(e.target.value as StaffDepartment)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {STAFF_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Contratación</label>
                <select
                  value={stContract}
                  onChange={(e) => setStContract(e.target.value as StaffContractType)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {STAFF_CONTRACT_TYPES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>DNI</label>
                <input
                  type="text"
                  value={stDni}
                  onChange={(e) => setStDni(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>CUIL</label>
                <input
                  type="text"
                  value={stCuil}
                  onChange={(e) => setStCuil(e.target.value)}
                  placeholder="20-35123456-9"
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Carga Horaria Semanal</label>
                <input
                  type="number"
                  min={1}
                  value={stWeeklyHours}
                  onChange={(e) => setStWeeklyHours(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Honorario Fijo ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={stFixedMonthly}
                  onChange={(e) => setStFixedMonthly(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Valor Hora Cátedra ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={stHourlyRate}
                  onChange={(e) => setStHourlyRate(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Alias / CBU</label>
                <input
                  type="text"
                  value={stAlias}
                  onChange={(e) => setStAlias(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Teléfono</label>
                <input
                  type="text"
                  value={stPhone}
                  onChange={(e) => setStPhone(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Email</label>
                <input
                  type="email"
                  value={stEmail}
                  onChange={(e) => setStEmail(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categorías a Cargo</label>
                <input
                  type="text"
                  value={stCategories}
                  onChange={(e) => setStCategories(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video o GIF del Legajo (CV, Foto, Matrícula)"
              attachments={stMedia}
              onChange={setStMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {editingStaffId ? 'Guardar Cambios' : 'Registrar en RRHH'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: RECIBO IMPRIMIBLE DE HONORARIOS */}
      {receiptModalPayroll && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReceiptModalPayroll(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 text-xs shadow-2xl ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">
                  {activeInstitution.name} · RECIBO OFICIAL
                </p>
                <h2 className="text-lg font-display font-bold">
                  Liquidación {receiptModalPayroll.periodLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModalPayroll(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-4 rounded-xl border space-y-2 ${subSurface}`}>
              <div className="flex justify-between">
                <span className={mutedText}>Colaborador</span>
                <span className="font-semibold">{receiptModalPayroll.staffName}</span>
              </div>
              <div className="flex justify-between">
                <span className={mutedText}>Departamento</span>
                <span>{receiptModalPayroll.department}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className={mutedText}>Horas Liquidadas</span>
                <span>{receiptModalPayroll.hoursWorked}h</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className={mutedText}>Importe Base</span>
                <span>
                  {currency} {receiptModalPayroll.baseAmountARS.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className={mutedText}>Adicionales</span>
                <span>
                  +{currency} {receiptModalPayroll.bonusARS.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className={mutedText}>Descuentos</span>
                <span>
                  -{currency} {receiptModalPayroll.deductionsARS.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="flex justify-between font-mono text-base font-bold text-rose-500 pt-2 border-t border-slate-200 dark:border-white/10 tabular-nums">
                <span>Neto Abonado</span>
                <span>
                  {currency} {receiptModalPayroll.netAmountARS.toLocaleString('es-AR')}
                </span>
              </div>
            </div>

            {receiptModalPayroll.signatureDataUrl && (
              <div className="space-y-1">
                <p className={`text-[10px] ${mutedText}`}>Firma de Conformidad</p>
                <img
                  src={receiptModalPayroll.signatureDataUrl}
                  alt="Firma recibo"
                  className="h-14 bg-white rounded border border-slate-200 p-1 object-contain"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Comprobante</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
