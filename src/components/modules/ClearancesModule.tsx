import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  FileCheck2,
  Kanban,
  Lock,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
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
  CLEARANCE_STATUSES,
  ClearanceRecord,
  ClearanceRequirements,
  ClearanceStatus,
  ClearancesStoreState,
  InterClubPassRecord,
  PASS_STAGES,
  PASS_TYPES,
  PassStage,
  PassType,
  addOneYearISO,
  buildSeedClearancesStore,
  countRequirementsMet,
  daysUntilClearanceDate,
  exportClearancesCSV,
  getMissingRequirements,
} from '../../lib/clearancesUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import {
  deleteSubmoduleRecordFromFirestore,
  isStaffRosterRole,
  pushSubmoduleRecordToFirestore,
  subscribeSubmoduleRecords,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';

type ClearancesTab =
  | 'padron'
  | 'pases'
  | 'lista_fe'
  | 'vencimientos'
  | 'analitica';

export const ClearancesModule: React.FC = () => {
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
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const currentUserName = user?.displayName || 'Secretaría de Liga';
  const storageKey = `sportpro_clearances_v2_${activeInstitution.id}`;
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const hydrateStore = (raw: string | null): ClearancesStoreState => {
    const seed = buildSeedClearancesStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<ClearancesStoreState>;
      if (parsed && Array.isArray(parsed.clearances)) {
        return {
          clearances: parsed.clearances,
          passes: Array.isArray(parsed.passes) ? parsed.passes : seed.passes,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<ClearancesStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedClearancesStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedClearancesStore(activeInstitution.id));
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
      'clearance_records',
      effectiveRole,
      (docs) => {
        setStore((prev) => {
          const clearances = [...prev.clearances];
          const passes = [...prev.passes];

          for (const d of docs) {
            if (d.recordType === 'clearance') {
              const c = d.payload as unknown as ClearanceRecord;
              if (!c?.id || !c?.personName) continue;
              const idx = clearances.findIndex((x) => x.id === c.id);
              if (idx >= 0) clearances[idx] = { ...clearances[idx], ...c };
              else clearances.unshift(c);
            } else if (d.recordType === 'pass') {
              const p = d.payload as unknown as InterClubPassRecord;
              if (!p?.id || !p?.playerName) continue;
              const idx = passes.findIndex((x) => x.id === p.id);
              if (idx >= 0) passes[idx] = { ...passes[idx], ...p };
              else passes.unshift(p);
            }
          }
          return { clearances, passes };
        });
      }
    );
  }, [activeInstitution.id, effectiveRole]);

  const syncClearanceToFirestore = (
    c: ClearanceRecord,
    personId?: string,
    linkedUserId?: string
  ) => {
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'clearance_records', {
      id: c.id,
      personId,
      linkedUserId,
      recordType: 'clearance',
      title: `${c.personName} · ${c.licenseNumber}`,
      status: c.status,
      payload: c as unknown as Record<string, unknown>,
    });
  };

  const syncPassToFirestore = (p: InterClubPassRecord) => {
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'clearance_records', {
      id: p.id,
      recordType: 'pass',
      title: `${p.playerName} · ${p.code}`,
      status: p.stage,
      payload: p as unknown as Record<string, unknown>,
    });
  };

  const [mediaRevision, setMediaRevision] = useState(0);
  useEffect(() => {
    const handler = () => setMediaRevision((r) => r + 1);
    window.addEventListener('sportpro-media-updated', handler);
    return () => window.removeEventListener('sportpro-media-updated', handler);
  }, []);

  const [activeTab, setActiveTab] = useState<ClearancesTab>('padron');
  const [toastMsg, setToastMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ClearanceStatus>('Todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [selectedId, setSelectedId] = useState<string>(() => store.clearances[0]?.id || '');

  const scopedClearances = useMemo(() => {
    if (isStaff) return store.clearances;
    const uid = user?.uid;
    const ownNames = new Set(
      registry.persons
        .filter(
          (p) =>
            (uid && (p.linkedUserId === uid || p.guardianUids.includes(uid))) ||
            (user?.displayName && p.fullName.toLowerCase() === user.displayName.toLowerCase())
        )
        .map((p) => p.fullName.toLowerCase())
    );
    return store.clearances.filter((c) => ownNames.has(c.personName.toLowerCase()));
  }, [isStaff, store.clearances, registry.persons, user?.uid, user?.displayName]);

  useEffect(() => {
    if (scopedClearances.length === 0) {
      if (selectedId) setSelectedId('');
      return;
    }
    if (!scopedClearances.some((c) => c.id === selectedId)) {
      setSelectedId(scopedClearances[0].id);
    }
  }, [scopedClearances, selectedId]);

  const selectedClearance = useMemo(
    () => scopedClearances.find((c) => c.id === selectedId) || null,
    [scopedClearances, selectedId]
  );

  const selectedMedia = useMemo(() => {
    void mediaRevision;
    return selectedClearance ? getEntityMedia(selectedClearance.id) : [];
  }, [selectedClearance, mediaRevision]);

  // Log Composer inside Dossier
  const [logSummary, setLogSummary] = useState('');
  const [logMedia, setLogMedia] = useState<MediaAttachment[]>([]);

  // Lista de Buena Fe Filter
  const [rosterCategory, setRosterCategory] = useState<string>('Todas');

  // Clearance Modal (Create / Edit)
  const [clearanceModalOpen, setClearanceModalOpen] = useState(false);
  const [editingClearanceId, setEditingClearanceId] = useState<string | null>(null);
  const [clName, setClName] = useState('');
  const [clDni, setClDni] = useState('');
  const [clDiscipline, setClDiscipline] = useState('Fútbol Masculino');
  const [clCategory, setClCategory] = useState('Primera División');
  const [clLicense, setClLicense] = useState('');
  const [clShirt, setClShirt] = useState(10);
  const [clStatus, setClStatus] = useState<ClearanceStatus>('Habilitado');
  const [clLicExpiry, setClLicExpiry] = useState(addOneYearISO(new Date().toISOString().slice(0, 10)));
  const [clMedExpiry, setClMedExpiry] = useState(addOneYearISO(new Date().toISOString().slice(0, 10)));
  const [clInsExpiry, setClInsExpiry] = useState(addOneYearISO(new Date().toISOString().slice(0, 10)));
  const [clReqs, setClReqs] = useState<ClearanceRequirements>({
    medicalOk: true,
    insuranceOk: true,
    idDocOk: true,
    federationCardOk: true,
    debtFreeOk: true,
  });
  const [clNotes, setClNotes] = useState('');
  const [clMedia, setClMedia] = useState<MediaAttachment[]>([]);

  // Pass Modal (Create / Edit)
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [editingPassId, setEditingPassId] = useState<string | null>(null);
  const [psName, setPsName] = useState('');
  const [psYear, setPsYear] = useState(2005);
  const [psDiscipline, setPsDiscipline] = useState('Fútbol Masculino');
  const [psCategory, setPsCategory] = useState('Primera División');
  const [psType, setPsType] = useState<PassType>('Pase Definitivo Entrante');
  const [psStage, setPsStage] = useState<PassStage>('Solicitud Iniciada');
  const [psOrigin, setPsOrigin] = useState('');
  const [psDest, setPsDest] = useState(activeInstitution.name);
  const [psRef, setPsRef] = useState('');
  const [psFee, setPsFee] = useState(350);
  const [psDeadline, setPsDeadline] = useState(new Date().toISOString().slice(0, 10));
  const [psDebtFree, setPsDebtFree] = useState(false);
  const [psMedical, setPsMedical] = useState(true);
  const [psConsent, setPsConsent] = useState(true);
  const [psNotes, setPsNotes] = useState('');
  const [psMedia, setPsMedia] = useState<MediaAttachment[]>([]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    scopedClearances.forEach((c) => set.add(c.category));
    return ['Todas', ...Array.from(set)];
  }, [scopedClearances]);

  const filteredClearances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedClearances.filter((c) => {
      if (statusFilter !== 'Todos' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'Todas' && c.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${c.personName} ${c.code} ${c.dni} ${c.licenseNumber} ${c.category} ${c.discipline}`.toLowerCase();
      return hay.includes(q);
    });
  }, [scopedClearances, searchQuery, statusFilter, categoryFilter]);

  const kpis = useMemo(() => {
    const total = scopedClearances.length;
    const enabled = scopedClearances.filter((c) => c.status === 'Habilitado').length;
    const observedOrPending = scopedClearances.filter(
      (c) =>
        c.status === 'Condicional / Observado' ||
        c.status === 'Pendiente Documental' ||
        c.status === 'Vencido'
    ).length;
    const passesInProgress = isStaff
      ? store.passes.filter((p) => p.stage !== 'Habilitado en Lista').length
      : 0;
    const expiringSoon = scopedClearances.filter(
      (c) => daysUntilClearanceDate(c.licenseExpiryISO) <= 60
    ).length;

    return { total, enabled, observedOrPending, passesInProgress, expiringSoon };
  }, [scopedClearances, store.passes, isStaff]);

  const rosterData = useMemo(() => {
    const base =
      rosterCategory === 'Todas'
        ? scopedClearances
        : scopedClearances.filter((c) => c.category === rosterCategory);
    const ready = base.filter(
      (c) => c.status === 'Habilitado' && countRequirementsMet(c.requirements) === 5
    );
    const blocked = base.filter(
      (c) => c.status !== 'Habilitado' || countRequirementsMet(c.requirements) < 5
    );
    return { base, ready, blocked };
  }, [scopedClearances, rosterCategory]);

  const expiringBuckets = useMemo(() => {
    const sorted = scopedClearances
      .slice()
      .sort(
        (a, b) =>
          Math.min(
            daysUntilClearanceDate(a.licenseExpiryISO),
            daysUntilClearanceDate(a.medicalExpiryISO)
          ) -
          Math.min(
            daysUntilClearanceDate(b.licenseExpiryISO),
            daysUntilClearanceDate(b.medicalExpiryISO)
          )
      );

    return {
      urgent: sorted.filter(
        (c) =>
          Math.min(
            daysUntilClearanceDate(c.licenseExpiryISO),
            daysUntilClearanceDate(c.medicalExpiryISO)
          ) <= 20
      ),
      upcoming: sorted.filter((c) => {
        const minDays = Math.min(
          daysUntilClearanceDate(c.licenseExpiryISO),
          daysUntilClearanceDate(c.medicalExpiryISO)
        );
        return minDays > 20 && minDays <= 60;
      }),
      valid: sorted.filter(
        (c) =>
          Math.min(
            daysUntilClearanceDate(c.licenseExpiryISO),
            daysUntilClearanceDate(c.medicalExpiryISO)
          ) > 60
      ),
    };
  }, [scopedClearances]);

  const statusChartData = useMemo(() => {
    return CLEARANCE_STATUSES.map((st) => ({
      name: st.split(' ')[0],
      cantidad: scopedClearances.filter((c) => c.status === st).length,
    }));
  }, [scopedClearances]);

  const complianceChartData = useMemo(() => {
    const total = Math.max(1, scopedClearances.length);
    const pct = (fn: (r: ClearanceRequirements) => boolean) =>
      Math.round((scopedClearances.filter((c) => fn(c.requirements)).length / total) * 100);
    return [
      { req: 'Médico', porcentaje: pct((r) => r.medicalOk) },
      { req: 'Seguro', porcentaje: pct((r) => r.insuranceOk) },
      { req: 'DNI/Tutor', porcentaje: pct((r) => r.idDocOk) },
      { req: 'Carnet Liga', porcentaje: pct((r) => r.federationCardOk) },
      { req: 'Libre Deuda', porcentaje: pct((r) => r.debtFreeOk) },
    ];
  }, [scopedClearances]);

  // Create / Edit Clearance Modal
  const openCreateClearance = () => {
    setEditingClearanceId(null);
    setClName('');
    setClDni('');
    setClDiscipline('Fútbol Masculino');
    setClCategory('Primera División');
    setClLicense(`COMET-ARG-${Math.floor(10000 + Math.random() * 89999)}`);
    setClShirt(10);
    setClStatus('Habilitado');
    const oneYr = addOneYearISO(new Date().toISOString().slice(0, 10));
    setClLicExpiry(oneYr);
    setClMedExpiry(oneYr);
    setClInsExpiry(oneYr);
    setClReqs({
      medicalOk: true,
      insuranceOk: true,
      idDocOk: true,
      federationCardOk: true,
      debtFreeOk: true,
    });
    setClNotes('');
    setClMedia([]);
    setClearanceModalOpen(true);
  };

  const openEditClearance = (c: ClearanceRecord) => {
    setEditingClearanceId(c.id);
    setClName(c.personName);
    setClDni(c.dni);
    setClDiscipline(c.discipline);
    setClCategory(c.category);
    setClLicense(c.licenseNumber);
    setClShirt(c.shirtNumber || 10);
    setClStatus(c.status);
    setClLicExpiry(c.licenseExpiryISO);
    setClMedExpiry(c.medicalExpiryISO);
    setClInsExpiry(c.insuranceExpiryISO);
    setClReqs({ ...c.requirements });
    setClNotes(c.notes);
    setClMedia(getEntityMedia(c.id));
    setClearanceModalOpen(true);
  };

  const handleSaveClearance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff || !clName.trim()) return;

    const centralRes = await registry.upsertCentralPerson({
      fullName: clName.trim(),
      profileKind: 'Deportista',
      roleTag: 'Atleta/Deportista',
      primaryDiscipline: clDiscipline.trim() || 'Fútbol Masculino',
      categoryName: clCategory.trim() || 'Primera División',
      jerseyNumber: clShirt ? String(clShirt) : '—',
      status: clStatus === 'Habilitado' ? 'Habilitado' : 'Inactivo',
      medicalBadge: clReqs.medicalOk ? 'Vigente' : 'Pendiente',
      feeStatus: clReqs.debtFreeOk ? 'Al día' : 'Pendiente',
      dni: clDni.trim() || 'Pendiente',
      birthDateISO: '2004-05-01',
      phone: '',
      email: '',
      medicalExpiryISO: clMedExpiry,
      medicalNotes: `Carnet ${clLicense.trim()} · Seguro vence ${clInsExpiry}`,
      allowUpdateExisting: true,
    });

    if (editingClearanceId) {
      const existing = store.clearances.find((c) => c.id === editingClearanceId);
      const updatedClearance: ClearanceRecord | null = existing
        ? {
            ...existing,
            personName: clName.trim(),
            dni: clDni.trim() || existing.dni,
            discipline: clDiscipline.trim() || existing.discipline,
            category: clCategory.trim() || existing.category,
            licenseNumber: clLicense.trim() || existing.licenseNumber,
            shirtNumber: clShirt,
            status: clStatus,
            licenseExpiryISO: clLicExpiry,
            medicalExpiryISO: clMedExpiry,
            insuranceExpiryISO: clInsExpiry,
            requirements: { ...clReqs },
            notes: clNotes.trim(),
          }
        : null;
      setStore((prev) => ({
        ...prev,
        clearances: prev.clearances.map((c) =>
          c.id === editingClearanceId && updatedClearance ? updatedClearance : c
        ),
      }));
      if (updatedClearance) {
        syncClearanceToFirestore(
          updatedClearance,
          centralRes.person.id,
          centralRes.person.linkedUserId
        );
      }
      if (clMedia.length > 0) {
        saveEntityMedia(editingClearanceId, clMedia);
      }
      logAudit('Habilitación Actualizada', `Se actualizó el carnet de ${clName.trim()}`, 'habilitaciones_pases');
      showToast(`Habilitación de ${clName.trim()} actualizada y sincronizada.`);
    } else {
      const id = `${activeInstitution.id}_hab_${Date.now()}`;
      const code = `${activeInstitution.crestInitials || 'SP'}-HAB-${String(
        store.clearances.length + 1
      ).padStart(3, '0')}`;
      const newRec: ClearanceRecord = {
        id,
        code,
        personName: clName.trim(),
        dni: clDni.trim() || 'Pendiente',
        discipline: clDiscipline.trim() || 'Fútbol Masculino',
        category: clCategory.trim() || 'Primera División',
        licenseNumber: clLicense.trim() || `COMET-${Date.now().toString().slice(-5)}`,
        shirtNumber: clShirt,
        status: clStatus,
        licenseExpiryISO: clLicExpiry,
        medicalExpiryISO: clMedExpiry,
        insuranceExpiryISO: clInsExpiry,
        notes: clNotes.trim(),
        requirements: { ...clReqs },
        logs: [
          {
            id: `hl_${Date.now()}`,
            dateISO: new Date().toISOString().slice(0, 10),
            authorName: currentUserName,
            summary: `Alta de carnet habilitante (${clStatus}) para ${clCategory}.`,
          },
        ],
      };

      setStore((prev) => ({
        ...prev,
        clearances: [newRec, ...prev.clearances],
      }));
      setSelectedId(id);
      syncClearanceToFirestore(newRec, centralRes.person.id, centralRes.person.linkedUserId);
      if (clMedia.length > 0) {
        saveEntityMedia(id, clMedia);
      }
      addNotification({
        title: 'Nueva Habilitación Emitida',
        body: `${newRec.personName} (${newRec.licenseNumber}) registrado en ${newRec.category}.`,
        level: 'info',
        moduleId: 'habilitaciones_pases',
      });
      logAudit('Habilitación Creada', `Alta ${code} para ${newRec.personName}`, 'habilitaciones_pases');
      showToast(`Carnet ${code} emitido y vinculado al legajo ${centralRes.person.legajoCode}.`);
    }

    setClearanceModalOpen(false);
  };

  const handleDeleteClearance = (c: ClearanceRecord) => {
    if (!isStaff) return;
    requestDoubleConfirm({
      title: `Eliminar habilitación ${c.code}`,
      description: `Se borrará el registro de carnet y control documental de ${c.personName}.`,
      confirmLabel: 'Eliminar Habilitación',
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          clearances: prev.clearances.filter((item) => item.id !== c.id),
        }));
        void deleteSubmoduleRecordFromFirestore(
          activeInstitution.id,
          'clearance_records',
          c.id
        );
        logAudit('Habilitación Eliminada', `Se eliminó ${c.code} (${c.personName})`, 'habilitaciones_pases');
        showToast(`Habilitación ${c.code} eliminada.`);
      },
    });
  };

  const handleToggleRequirement = (
    clearanceId: string,
    key: keyof ClearanceRequirements
  ) => {
    if (!isStaff) return;
    const existing = store.clearances.find((c) => c.id === clearanceId);
    let updated: ClearanceRecord | null = null;
    if (existing) {
      const nextReqs = { ...existing.requirements, [key]: !existing.requirements[key] };
      const metCount = countRequirementsMet(nextReqs);
      const nextStatus: ClearanceStatus =
        existing.status === 'Suspendido'
          ? 'Suspendido'
          : metCount === 5
          ? 'Habilitado'
          : 'Pendiente Documental';
      updated = { ...existing, requirements: nextReqs, status: nextStatus };
    }
    setStore((prev) => ({
      ...prev,
      clearances: prev.clearances.map((c) =>
        c.id === clearanceId && updated ? updated : c
      ),
    }));
    if (updated) syncClearanceToFirestore(updated);
  };

  const handleStatusChange = (clearanceId: string, nextStatus: ClearanceStatus) => {
    if (!isStaff) return;
    const existing = store.clearances.find((c) => c.id === clearanceId);
    const updated: ClearanceRecord | null = existing
      ? {
          ...existing,
          status: nextStatus,
          logs: [
            {
              id: `hl_${Date.now()}`,
              dateISO: new Date().toISOString().slice(0, 10),
              authorName: currentUserName,
              summary: `Estado actualizado manualmente a "${nextStatus}".`,
            },
            ...existing.logs,
          ],
        }
      : null;
    setStore((prev) => ({
      ...prev,
      clearances: prev.clearances.map((c) =>
        c.id === clearanceId && updated ? updated : c
      ),
    }));
    if (updated) syncClearanceToFirestore(updated);
    showToast(`Estado actualizado a ${nextStatus}.`);
  };

  const handleRenewClearance = (c: ClearanceRecord) => {
    if (!isStaff) return;
    const nextLic = addOneYearISO(c.licenseExpiryISO);
    const nextMed = addOneYearISO(c.medicalExpiryISO);
    const updated: ClearanceRecord = {
      ...c,
      licenseExpiryISO: nextLic,
      medicalExpiryISO: nextMed,
      status: 'Habilitado',
      requirements: {
        ...c.requirements,
        medicalOk: true,
        federationCardOk: true,
      },
      logs: [
        {
          id: `hl_${Date.now()}`,
          dateISO: new Date().toISOString().slice(0, 10),
          authorName: currentUserName,
          summary: `Renovación anual de carnet y apto médico hasta ${nextLic}.`,
        },
        ...c.logs,
      ],
    };
    setStore((prev) => ({
      ...prev,
      clearances: prev.clearances.map((item) => (item.id === c.id ? updated : item)),
    }));
    syncClearanceToFirestore(updated);
    addNotification({
      title: 'Carnet Habilitante Renovado',
      body: `${c.personName} renovó vigencia anual hasta ${nextLic}.`,
      level: 'info',
      moduleId: 'habilitaciones_pases',
    });
    showToast(`Carnet de ${c.personName} renovado hasta ${nextLic}.`);
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff || !selectedClearance || (!logSummary.trim() && logMedia.length === 0)) return;
    const entry = {
      id: `hl_${Date.now()}`,
      dateISO: new Date().toISOString().slice(0, 10),
      authorName: currentUserName,
      summary:
        logSummary.trim() || 'Documentación verificada y adjuntada al legajo.',
    };
    const updated: ClearanceRecord = {
      ...selectedClearance,
      logs: [entry, ...selectedClearance.logs],
    };
    setStore((prev) => ({
      ...prev,
      clearances: prev.clearances.map((c) => (c.id === selectedClearance.id ? updated : c)),
    }));
    syncClearanceToFirestore(updated);
    if (logMedia.length > 0) {
      saveEntityMedia(selectedClearance.id, [
        ...getEntityMedia(selectedClearance.id),
        ...logMedia,
      ]);
    }
    setLogSummary('');
    setLogMedia([]);
    showToast('Registro documental agregado.');
  };

  const handleSyncToPersonas = async (c: ClearanceRecord) => {
    if (!isStaff) return;
    const centralRes = await registry.upsertCentralPerson({
      fullName: c.personName,
      profileKind: 'Deportista',
      roleTag: 'Atleta/Deportista',
      primaryDiscipline: c.discipline,
      categoryName: c.category,
      jerseyNumber: c.shirtNumber ? String(c.shirtNumber) : '—',
      status: c.status === 'Habilitado' ? 'Habilitado' : 'Inactivo',
      medicalBadge: c.requirements.medicalOk ? 'Vigente' : 'Pendiente',
      feeStatus: c.requirements.debtFreeOk ? 'Al día' : 'Pendiente',
      dni: c.dni,
      birthDateISO: '2004-05-01',
      phone: '',
      email: '',
      medicalExpiryISO: c.medicalExpiryISO,
      medicalNotes: `Carnet ${c.licenseNumber} (${countRequirementsMet(c.requirements)}/5 requisitos)`,
      allowUpdateExisting: true,
    });

    if (centralRes.status === 'created') {
      await createModuleItem({
        moduleId: 'personas',
        areaId: 'area_personas',
        title: c.personName,
        subtitle: `${c.discipline} · ${c.category} · Carnet ${c.licenseNumber}`,
        category: 'Habilitación Oficial',
        status: c.status === 'Habilitado' ? 'Activo' : 'Observado',
        metricValue: `${countRequirementsMet(c.requirements)}/5 req.`,
        dateStr: c.licenseExpiryISO,
        mediaAttachments: getEntityMedia(c.id),
      });
    }
    syncClearanceToFirestore(c, centralRes.person.id, centralRes.person.linkedUserId);

    addNotification({
      title: 'Sincronizado con Padrón Central',
      body: `${c.personName} vinculado al legajo ${centralRes.person.legajoCode} en Personas / Plantel.`,
      level: 'info',
      moduleId: 'personas',
    });
    showToast(`${c.personName} sincronizado sin duplicados (${centralRes.person.legajoCode}).`);
  };

  // Inter-club Passes Modal & Actions
  const openCreatePass = () => {
    setEditingPassId(null);
    setPsName('');
    setPsYear(2005);
    setPsDiscipline('Fútbol Masculino');
    setPsCategory('Primera División');
    setPsType('Pase Definitivo Entrante');
    setPsStage('Solicitud Iniciada');
    setPsOrigin('');
    setPsDest(activeInstitution.name);
    setPsRef(`COMET-TR-${Math.floor(10000 + Math.random() * 89999)}`);
    setPsFee(350);
    setPsDeadline(new Date().toISOString().slice(0, 10));
    setPsDebtFree(false);
    setPsMedical(true);
    setPsConsent(true);
    setPsNotes('');
    setPsMedia([]);
    setPassModalOpen(true);
  };

  const openEditPass = (p: InterClubPassRecord) => {
    setEditingPassId(p.id);
    setPsName(p.playerName);
    setPsYear(p.birthYear);
    setPsDiscipline(p.discipline);
    setPsCategory(p.category);
    setPsType(p.passType);
    setPsStage(p.stage);
    setPsOrigin(p.originClub);
    setPsDest(p.destinationClub);
    setPsRef(p.federationRef);
    setPsFee(p.feeAmountUsd);
    setPsDeadline(p.deadlineISO);
    setPsDebtFree(p.debtFreeCleared);
    setPsMedical(p.medicalAttached);
    setPsConsent(p.consentSigned);
    setPsNotes(p.notes);
    setPsMedia(getEntityMedia(p.id));
    setPassModalOpen(true);
  };

  const handleSavePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff || !psName.trim()) return;
    const today = new Date().toISOString().slice(0, 10);

    if (editingPassId) {
      const existing = store.passes.find((p) => p.id === editingPassId);
      const updatedPass: InterClubPassRecord | null = existing
        ? {
            ...existing,
            playerName: psName.trim(),
            birthYear: psYear,
            discipline: psDiscipline.trim() || existing.discipline,
            category: psCategory.trim() || existing.category,
            passType: psType,
            stage: psStage,
            originClub: psOrigin.trim() || existing.originClub,
            destinationClub: psDest.trim() || existing.destinationClub,
            federationRef: psRef.trim() || existing.federationRef,
            feeAmountUsd: Math.max(0, psFee),
            deadlineISO: psDeadline,
            debtFreeCleared: psDebtFree,
            medicalAttached: psMedical,
            consentSigned: psConsent,
            notes: psNotes.trim(),
            updatedAtISO: today,
          }
        : null;
      setStore((prev) => ({
        ...prev,
        passes: prev.passes.map((p) =>
          p.id === editingPassId && updatedPass ? updatedPass : p
        ),
      }));
      if (updatedPass) syncPassToFirestore(updatedPass);
      if (psMedia.length > 0) {
        saveEntityMedia(editingPassId, psMedia);
      }
      showToast(`Trámite de pase de ${psName.trim()} actualizado.`);
    } else {
      const id = `${activeInstitution.id}_pas_${Date.now()}`;
      const code = `${activeInstitution.crestInitials || 'SP'}-PAS-${201 + store.passes.length}`;
      const newPass: InterClubPassRecord = {
        id,
        code,
        playerName: psName.trim(),
        birthYear: psYear,
        discipline: psDiscipline.trim() || 'Fútbol Masculino',
        category: psCategory.trim() || 'Primera División',
        passType: psType,
        stage: psStage,
        originClub: psOrigin.trim() || 'Club de Origen',
        destinationClub: psDest.trim() || activeInstitution.name,
        federationRef: psRef.trim() || `COMET-TR-${Date.now().toString().slice(-5)}`,
        feeAmountUsd: Math.max(0, psFee),
        deadlineISO: psDeadline,
        debtFreeCleared: psDebtFree,
        medicalAttached: psMedical,
        consentSigned: psConsent,
        notes: psNotes.trim(),
        updatedAtISO: today,
      };
      setStore((prev) => ({
        ...prev,
        passes: [newPass, ...prev.passes],
      }));
      syncPassToFirestore(newPass);
      if (psMedia.length > 0) {
        saveEntityMedia(id, psMedia);
      }
      addNotification({
        title: 'Nuevo Pase Interclubes Iniciado',
        body: `${newPass.playerName} (${newPass.passType}) · ${newPass.originClub} → ${newPass.destinationClub}.`,
        level: 'info',
        moduleId: 'habilitaciones_pases',
      });
      logAudit('Pase Creado', `Trámite ${code} para ${newPass.playerName}`, 'habilitaciones_pases');
      showToast(`Pase ${code} creado en el circuito federativo.`);
    }

    setPassModalOpen(false);
  };

  const handleMovePassStage = (passId: string, dir: -1 | 1) => {
    if (!isStaff) return;
    const existing = store.passes.find((p) => p.id === passId);
    let updatedPass: InterClubPassRecord | null = null;
    if (existing) {
      const idx = PASS_STAGES.indexOf(existing.stage);
      const nextIdx = Math.min(PASS_STAGES.length - 1, Math.max(0, idx + dir));
      updatedPass = {
        ...existing,
        stage: PASS_STAGES[nextIdx],
        updatedAtISO: new Date().toISOString().slice(0, 10),
      };
    }
    setStore((prev) => ({
      ...prev,
      passes: prev.passes.map((p) => (p.id === passId && updatedPass ? updatedPass : p)),
    }));
    if (updatedPass) syncPassToFirestore(updatedPass);
  };

  const handleTogglePassCheck = (
    passId: string,
    field: 'debtFreeCleared' | 'medicalAttached' | 'consentSigned'
  ) => {
    if (!isStaff) return;
    const existing = store.passes.find((p) => p.id === passId);
    const updatedPass = existing ? { ...existing, [field]: !existing[field] } : null;
    setStore((prev) => ({
      ...prev,
      passes: prev.passes.map((p) => (p.id === passId && updatedPass ? updatedPass : p)),
    }));
    if (updatedPass) syncPassToFirestore(updatedPass);
  };

  const handleEmitClearanceFromPass = async (p: InterClubPassRecord) => {
    if (!isStaff) return;
    const existing = store.clearances.find(
      (c) => c.personName.toLowerCase() === p.playerName.toLowerCase()
    );
    if (existing) {
      setSelectedId(existing.id);
      setActiveTab('padron');
      showToast(`${p.playerName} ya posee habilitación ${existing.code}.`);
      return;
    }

    const id = `${activeInstitution.id}_hab_${Date.now()}`;
    const code = `${activeInstitution.crestInitials || 'SP'}-HAB-${String(
      store.clearances.length + 1
    ).padStart(3, '0')}`;
    const oneYr = addOneYearISO(new Date().toISOString().slice(0, 10));

    const newClearance: ClearanceRecord = {
      id,
      code,
      personName: p.playerName,
      dni: 'Pendiente DNI',
      discipline: p.discipline,
      category: p.category,
      licenseNumber: p.federationRef,
      status: p.debtFreeCleared && p.medicalAttached && p.consentSigned ? 'Habilitado' : 'Condicional / Observado',
      licenseExpiryISO: oneYr,
      medicalExpiryISO: oneYr,
      insuranceExpiryISO: oneYr,
      notes: `Emitido desde pase ${p.code} (${p.originClub} → ${p.destinationClub}). ${p.notes}`,
      requirements: {
        medicalOk: p.medicalAttached,
        insuranceOk: true,
        idDocOk: p.consentSigned,
        federationCardOk: true,
        debtFreeOk: p.debtFreeCleared,
      },
      logs: [
        {
          id: `hl_${Date.now()}`,
          dateISO: new Date().toISOString().slice(0, 10),
          authorName: currentUserName,
          summary: `Habilitación generada automáticamente tras aprobación de pase ${p.code}.`,
        },
      ],
    };

    const existingMedia = getEntityMedia(p.id);
    if (existingMedia.length > 0) {
      saveEntityMedia(id, existingMedia);
    }

    const centralRes = await registry.upsertCentralPerson({
      fullName: p.playerName,
      profileKind: 'Deportista',
      roleTag: 'Atleta/Deportista',
      primaryDiscipline: p.discipline,
      categoryName: p.category,
      status: newClearance.status === 'Habilitado' ? 'Habilitado' : 'Inactivo',
      medicalBadge: p.medicalAttached ? 'Vigente' : 'Pendiente',
      feeStatus: p.debtFreeCleared ? 'Al día' : 'Pendiente',
      dni: 'Pendiente DNI',
      birthDateISO: `${p.birthYear}-05-01`,
      phone: '',
      email: '',
      medicalExpiryISO: oneYr,
      medicalNotes: `Habilitación emitida desde pase ${p.code}`,
      allowUpdateExisting: true,
    });

    setStore((prev) => ({
      ...prev,
      clearances: [newClearance, ...prev.clearances],
    }));
    syncClearanceToFirestore(
      newClearance,
      centralRes.person.id,
      centralRes.person.linkedUserId
    );
    setSelectedId(id);
    setActiveTab('padron');
    addNotification({
      title: 'Carnet Habilitante Emitido desde Pase',
      body: `${p.playerName} quedó habilitado con licencia ${p.federationRef}.`,
      level: 'info',
      moduleId: 'habilitaciones_pases',
    });
    showToast(`Habilitación ${code} generada y vinculada al Padrón Central.`);
  };

  const handleNotifyBlockedRoster = () => {
    if (rosterData.blocked.length === 0) {
      showToast('Toda la lista seleccionada está apta para firmar planilla.');
      return;
    }
    const names = rosterData.blocked.map((b) => b.personName).join(', ');
    addNotification({
      title: `Alerta Lista de Buena Fe (${rosterCategory})`,
      body: `${rosterData.blocked.length} deportistas bloqueados por requisitos pendientes: ${names}.`,
      level: 'warning',
      moduleId: 'habilitaciones_pases',
    });
    showToast(`Notificación enviada por ${rosterData.blocked.length} registros bloqueados.`);
  };

  // Surface Styles
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'bg-white border border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const modalCard = isDark
    ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-2xl'
    : 'bg-white border-slate-200 text-slate-900 shadow-2xl';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-white placeholder:text-slate-500 focus:border-rose-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-rose-500';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  const statusTone = (status: ClearanceStatus) => {
    if (status === 'Habilitado') return 'text-emerald-500';
    if (status === 'Condicional / Observado') return 'text-amber-500';
    if (status === 'Pendiente Documental') return 'text-sky-500';
    return 'text-red-500';
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <CrimsonSectionBanner
        title="Habilitaciones, Carnets y Pases"
        subtitle={`Área Personas y Plantel · ${activeInstitution.name} · COMET / TMS / Liga`}
        icon={<BadgeCheck className="w-5 h-5" />}
        helpId="habilitaciones_pases"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportClearancesCSV(store.clearances)}
                className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:border-rose-500/50 ${subSurface}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="habilitaciones_pases.btn_csv" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:border-rose-500/50 ${subSurface}`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <HelpInfoButton helpId="habilitaciones_pases.btn_imprimir" size="xs" />
            </div>

            {isStaff && (
              <>
                <BulkImportButton
                  moduleId="habilitaciones_pases"
                  alternateModuleIds={['habilitaciones_pases', 'documentacion_pasaporte']}
                  variant="banner"
                />
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={openCreatePass}
                    className="px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border-sky-500/40 text-sky-400 hover:bg-sky-500/10"
                  >
                    <Kanban className="w-3.5 h-3.5" />
                    <span>Nuevo Pase</span>
                  </button>
                  <HelpInfoButton helpId="habilitaciones_pases.btn_nuevo_pase" size="xs" />
                </div>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={openCreateClearance}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nueva Habilitación</span>
                  </button>
                  <HelpInfoButton helpId="habilitaciones_pases.btn_nueva_habilitacion" size="xs" />
                </div>
              </>
            )}
          </div>
        }
      />

      {!isStaff && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs ${subSurface}`}
        >
          <Lock className="w-4 h-4 text-sky-500 shrink-0" />
          <span>
            <strong>Consulta Protegida:</strong> Estás visualizando únicamente tus habilitaciones personales o las de tus menores a cargo. La edición reglamentaria está reservada al Staff.
          </span>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toastMsg}
          </span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            className="p-1 rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <NeonKpiCard
          label="Habilitados Oficiales"
          value={kpis.enabled}
          secondaryValue={`/ ${kpis.total} fichas`}
          subtitle="Aptos para competir sin observaciones"
          accentColor="#2E8B6D"
          visualKey="apto habilitados"
          indexSeed={0}
          helpId="habilitaciones_pases.kpi_habilitados"
          icon={<ShieldCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Pendientes / Observados"
          value={kpis.observedOrPending}
          subtitle="Con documentación o apto por regularizar"
          accentColor="#C68A32"
          visualKey="alerta"
          indexSeed={1}
          helpId="habilitaciones_pases.kpi_pendientes"
          icon={<ShieldAlert className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Pases en Trámite"
          value={kpis.passesInProgress}
          subtitle="Circuito interclubes / COMET / TMS"
          accentColor="#3B7DDD"
          visualKey="pases"
          indexSeed={2}
          helpId="habilitaciones_pases.kpi_pases"
          icon={<Kanban className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Carnets por Vencer (≤60d)"
          value={kpis.expiringSoon}
          subtitle="Licencias próximas a expirar"
          accentColor="#C83246"
          visualKey="calendario vencimientos"
          indexSeed={3}
          helpId="habilitaciones_pases.kpi_vencimientos"
          icon={<CalendarClock className="w-4 h-4" />}
        />
      </div>

      {/* Navigation Tabs */}
      <div
        className={`flex flex-wrap items-center gap-1.5 p-1.5 ${cardSurface}`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        {(
          isStaff
            ? ([
                ['padron', 'Padrón & Carnets', FileCheck2],
                ['pases', 'Pases Interclubes', Kanban],
                ['lista_fe', 'Lista de Buena Fe', ClipboardList],
                ['vencimientos', 'Vencimientos', CalendarClock],
                ['analitica', 'Analítica Reglamentaria', BarChart3],
              ] as const)
            : ([
                ['padron', 'Mis Habilitaciones', FileCheck2],
                ['vencimientos', 'Vencimientos', CalendarClock],
              ] as const)
        ).map(([tabId, label, Icon]) => {
          const active = activeTab === tabId;
          return (
            <div key={tabId} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/5'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
              <HelpInfoButton helpId={`habilitaciones_pases.tab_${tabId}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: PADRÓN & CARNETS */}
      {activeTab === 'padron' && (
        <div className="space-y-4">
          <div
            className={`p-3.5 flex flex-col md:flex-row gap-3 ${cardSurface}`}
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por deportista, DNI, código HAB, carnet COMET/TMS..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Todas' ? 'Todas las categorías' : cat}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Todos' | ClearanceStatus)}
              className={`px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
            >
              <option value="Todos">Todos los estados</option>
              {CLEARANCE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left List */}
            <div className="lg:col-span-5 space-y-2.5">
              {filteredClearances.length === 0 ? (
                <div
                  className={`p-8 text-center space-y-3 ${cardSurface}`}
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                >
                  <p className={`text-xs ${mutedText}`}>
                    No hay carnets habilitantes para el filtro seleccionado.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateClearance}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
                  >
                    Emitir Primera Habilitación
                  </button>
                </div>
              ) : (
                filteredClearances.map((c) => {
                  const selected = c.id === selectedId;
                  const met = countRequirementsMet(c.requirements);
                  const licDays = daysUntilClearanceDate(c.licenseExpiryISO);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer space-y-2 ${cardSurface} ${
                        selected ? 'ring-1 ring-rose-500' : ''
                      }`}
                      style={{ '--neon-accent': selected ? '#C83246' : '#2E8B6D' } as React.CSSProperties}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className={`text-[11px] flex items-center gap-1.5 truncate ${mutedText}`}>
                            <span className="font-mono">{c.code}</span>
                            <span aria-hidden="true">·</span>
                            <span>{c.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{c.licenseNumber}</span>
                          </div>
                          <h3 className="text-sm font-semibold truncate mt-0.5">
                            {c.personName}
                          </h3>
                          <p className={`text-xs ${mutedText}`}>
                            {c.discipline} · DNI {c.dni}
                          </p>
                        </div>
                        <span className={`text-[11px] font-semibold shrink-0 ${statusTone(c.status)}`}>
                          {c.status}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-white/5 flex items-center justify-between text-[11px] tabular-nums">
                        <span className={met === 5 ? 'text-emerald-500 font-semibold' : 'text-amber-500 font-semibold'}>
                          Requisitos: {met}/5 completos
                        </span>
                        <span className={licDays <= 30 ? 'text-red-500' : mutedText}>
                          {licDays < 0
                            ? `Carnet vencido (${Math.abs(licDays)}d)`
                            : `Vence ${c.licenseExpiryISO}`}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Inspector */}
            <div className="lg:col-span-7">
              {selectedClearance ? (
                <div
                  className={`p-5 space-y-5 ${cardSurface}`}
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                    <div className="space-y-1 min-w-0">
                      <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                        <span className="font-mono font-semibold text-rose-500">
                          {selectedClearance.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Licencia {selectedClearance.licenseNumber}</span>
                        {selectedClearance.shirtNumber ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">Dorsal #{selectedClearance.shirtNumber}</span>
                          </>
                        ) : null}
                      </div>
                      <h2 className="text-xl font-display font-bold truncate">
                        {selectedClearance.personName}
                      </h2>
                      <p className={`text-xs ${mutedText}`}>
                        {selectedClearance.discipline} · {selectedClearance.category} · DNI{' '}
                        {selectedClearance.dni}
                      </p>
                    </div>

                    {isStaff && (
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditClearance(selectedClearance)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${subSurface}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteClearance(selectedClearance)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium text-red-500 hover:bg-red-500/10 flex items-center gap-1 cursor-pointer ${subSurface}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Expiry Dates & Quick Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Vencimiento Carnet</p>
                      <p className="font-mono font-bold text-sm mt-0.5">
                        {selectedClearance.licenseExpiryISO}
                      </p>
                    </div>
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Vencimiento Apto Médico</p>
                      <p className="font-mono font-bold text-sm mt-0.5">
                        {selectedClearance.medicalExpiryISO}
                      </p>
                    </div>
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Vencimiento Seguro / ART</p>
                      <p className="font-mono font-bold text-sm mt-0.5">
                        {selectedClearance.insuranceExpiryISO}
                      </p>
                    </div>
                  </div>

                  {/* Checklist Reglamentario */}
                  <div className={`rounded-xl border p-4 space-y-3 text-xs ${subSurface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm">
                        Checklist Reglamentario ({countRequirementsMet(selectedClearance.requirements)}/5)
                      </span>
                      <select
                        disabled={!isStaff}
                        value={selectedClearance.status}
                        onChange={(e) =>
                          handleStatusChange(
                            selectedClearance.id,
                            e.target.value as ClearanceStatus
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium disabled:opacity-70 ${inputSurface}`}
                      >
                        {CLEARANCE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          ['medicalOk', 'Apto Médico / EMMAC Vigente'],
                          ['insuranceOk', 'Seguro Deportivo / ART al Día'],
                          ['idDocOk', 'DNI / Partida & Autorización Menores'],
                          ['federationCardOk', 'Carnet Federativo / COMET Emitido'],
                          ['debtFreeOk', 'Libre Deuda / Cuota Social al Día'],
                        ] as const
                      ).map(([key, label]) => {
                        const ok = selectedClearance.requirements[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={!isStaff}
                            onClick={() => handleToggleRequirement(selectedClearance.id, key)}
                            className={`px-3 py-2 rounded-lg border text-left font-medium flex items-center justify-between gap-2 ${
                              isStaff ? 'cursor-pointer' : 'cursor-default'
                            } ${
                              ok
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                                : `${subSurface} text-amber-400 border-amber-500/30`
                            }`}
                          >
                            <span>{label}</span>
                            <span className="font-mono text-[11px] shrink-0">
                              {ok ? '✓ OK' : 'Pendiente'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {isStaff && (
                        <button
                          type="button"
                          onClick={() => handleRenewClearance(selectedClearance)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Renovar Vigencia +1 Año</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          openSmartQR({
                            code: `SPORTPRO-HAB:${selectedClearance.code}:${selectedClearance.licenseNumber}`,
                            type: 'athlete',
                            institutionId: activeInstitution.id,
                            targetId: selectedClearance.id,
                            title: `Carnet Habilitante · ${selectedClearance.personName}`,
                            subtitle: `${selectedClearance.licenseNumber} · ${selectedClearance.category}`,
                            metadata: {
                              Estado: selectedClearance.status,
                              Requisitos: `${countRequirementsMet(selectedClearance.requirements)}/5`,
                              Vence: selectedClearance.licenseExpiryISO,
                            },
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subSurface}`}
                      >
                        <QrCode className="w-3.5 h-3.5 text-sky-400" />
                        <span>Carnet QR</span>
                      </button>

                      {isStaff && (
                        <button
                          type="button"
                          onClick={() => void handleSyncToPersonas(selectedClearance)}
                          className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subSurface}`}
                        >
                          <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Sincronizar Plantel</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Notes */}
                  {selectedClearance.notes && (
                    <div className={`rounded-xl border p-3.5 text-xs ${subSurface}`}>
                      <p className={`text-[11px] mb-1 ${mutedText}`}>Notas Reglamentarias</p>
                      <p>{selectedClearance.notes}</p>
                    </div>
                  )}

                  {/* Multimedia & Logs */}
                  <div className={`rounded-xl border p-4 space-y-3 text-xs ${subSurface}`}>
                    <h3 className="text-sm font-semibold">
                      Legajo Documental, Fotos Carnet y Verificaciones
                    </h3>

                    {selectedMedia.length > 0 && (
                      <div className={`rounded-lg border p-3 space-y-1.5 ${subSurface}`}>
                        <p className={`text-[11px] font-medium ${mutedText}`}>
                          Documentación multimedia adjunta ({selectedMedia.length})
                        </p>
                        <MediaAttachmentGallery attachments={selectedMedia} />
                      </div>
                    )}

                    {isStaff && (
                      <form onSubmit={handleAddLog} className="space-y-2.5">
                        <input
                          type="text"
                          value={logSummary}
                          onChange={(e) => setLogSummary(e.target.value)}
                          placeholder="Registrar verificación médica, entrega de DNI, firma o nota..."
                          className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                        />

                        <MediaAttachmentUploader
                          isDark={isDark}
                          compact
                          label="Importar Foto Carnet, Certificado Médico, Video o GIF"
                          attachments={logMedia}
                          onChange={setLogMedia}
                        />

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                          >
                            Agregar al Legajo
                          </button>
                        </div>
                      </form>
                    )}

                    {selectedClearance.logs.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                        {selectedClearance.logs.map((l) => (
                          <div key={l.id} className={`rounded-lg border p-2.5 ${subSurface}`}>
                            <div className={`flex justify-between text-[11px] mb-0.5 ${mutedText}`}>
                              <span className="font-semibold">{l.authorName}</span>
                              <span className="font-mono tabular-nums">{l.dateISO}</span>
                            </div>
                            <p>{l.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  className={`p-10 text-center text-xs ${cardSurface}`}
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                >
                  Seleccioná una ficha para inspeccionar su estado reglamentario.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PASES INTERCLUBES */}
      {activeTab === 'pases' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={`text-xs ${mutedText}`}>
              Circuito de pases entre clubes, libre deuda de origen, validación de liga y emisión directa de habilitación.
            </p>
            <button
              type="button"
              onClick={openCreatePass}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Iniciar Nuevo Pase</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {PASS_STAGES.map((stage) => {
              const items = store.passes.filter((p) => p.stage === stage);
              const idx = PASS_STAGES.indexOf(stage);
              return (
                <div
                  key={stage}
                  className={`p-3.5 space-y-3 flex flex-col ${cardSurface}`}
                  style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
                >
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2.5">
                    <h3 className="text-xs font-semibold">{stage}</h3>
                    <span className="font-mono text-xs font-bold tabular-nums text-rose-500">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className={`text-xs py-6 text-center ${mutedText}`}>
                      Sin trámites en esta etapa
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {items.map((p) => {
                        const pMedia = getEntityMedia(p.id);
                        return (
                          <div
                            key={p.id}
                            className={`rounded-xl border p-3 space-y-2 text-xs ${subSurface}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className={`text-[10px] font-mono ${mutedText}`}>
                                  {p.code} · {p.passType}
                                </p>
                                <p className="font-semibold text-sm truncate">{p.playerName}</p>
                                <p className={`text-[11px] ${mutedText}`}>
                                  {p.originClub} → {p.destinationClub}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => openEditPass(p)}
                                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                                title="Editar pase"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                              <span>Ref: {p.federationRef}</span>
                              <span>Arancel: USD {p.feeAmountUsd}</span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleTogglePassCheck(p.id, 'debtFreeCleared')}
                                className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer ${
                                  p.debtFreeCleared
                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                                    : `${subSurface} ${mutedText}`
                                }`}
                              >
                                {p.debtFreeCleared ? '✓ Libre Deuda' : 'Pend. Libre Deuda'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePassCheck(p.id, 'medicalAttached')}
                                className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer ${
                                  p.medicalAttached
                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                                    : `${subSurface} ${mutedText}`
                                }`}
                              >
                                {p.medicalAttached ? '✓ Médico' : 'Pend. Médico'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePassCheck(p.id, 'consentSigned')}
                                className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer ${
                                  p.consentSigned
                                    ? 'border-sky-500/40 bg-sky-500/10 text-sky-400'
                                    : `${subSurface} ${mutedText}`
                                }`}
                              >
                                {p.consentSigned ? '✓ Firmado' : 'Sin Firma'}
                              </button>
                            </div>

                            {p.notes && <p className={`text-[11px] ${mutedText}`}>{p.notes}</p>}

                            {pMedia.length > 0 && (
                              <MediaAttachmentGallery attachments={pMedia} compact />
                            )}

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/5">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMovePassStage(p.id, -1)}
                                  className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-30 ${subSurface}`}
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === PASS_STAGES.length - 1}
                                  onClick={() => handleMovePassStage(p.id, 1)}
                                  className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-30 ${subSurface}`}
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {(p.stage === 'CTI / TMS Aprobado' ||
                                p.stage === 'Habilitado en Lista') && (
                                <button
                                  type="button"
                                  onClick={() => handleEmitClearanceFromPass(p)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Emitir Carnet
                                </button>
                              )}
                            </div>
                          </div>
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

      {/* TAB 3: LISTA DE BUENA FE */}
      {activeTab === 'lista_fe' && (
        <div className="space-y-4 text-xs">
          <div
            className={`p-4 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <h3 className="text-sm font-semibold">Verificador de Lista de Buena Fe</h3>
                <p className={mutedText}>
                  Validá al instante qué deportistas pueden firmar planilla oficial el fin de semana.
                </p>
              </div>
              <select
                value={rosterCategory}
                onChange={(e) => setRosterCategory(e.target.value)}
                className={`px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'Todas' ? 'Todas las categorías' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleNotifyBlockedRoster}
                className="px-3.5 py-2 rounded-xl border border-amber-500/40 text-amber-400 font-semibold cursor-pointer whitespace-nowrap"
              >
                Notificar Bloqueados ({rosterData.blocked.length})
              </button>
              <button
                type="button"
                onClick={() => exportClearancesCSV(rosterData.ready)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer whitespace-nowrap"
              >
                Exportar Aptos ({rosterData.ready.length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div
              className={`p-4 space-y-3 ${cardSurface}`}
              style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
            >
              <h4 className="text-sm font-semibold text-emerald-500">
                Aptos para Firmar Planilla ({rosterData.ready.length})
              </h4>
              {rosterData.ready.length === 0 ? (
                <p className={mutedText}>Ningún deportista 100% habilitado en esta categoría.</p>
              ) : (
                <div className="space-y-2">
                  {rosterData.ready.map((c) => (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${subSurface}`}
                    >
                      <div>
                        <p className="font-semibold">
                          {c.shirtNumber ? `#${c.shirtNumber} · ` : ''}
                          {c.personName}
                        </p>
                        <p className={`text-[11px] font-mono ${mutedText}`}>
                          {c.licenseNumber} · {c.category}
                        </p>
                      </div>
                      <span className="text-emerald-500 font-semibold">5/5 OK</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className={`p-4 space-y-3 ${cardSurface}`}
              style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            >
              <h4 className="text-sm font-semibold text-red-500">
                Bloqueados / Observados ({rosterData.blocked.length})
              </h4>
              {rosterData.blocked.length === 0 ? (
                <p className={mutedText}>Sin bloqueos reglamentarios en esta categoría.</p>
              ) : (
                <div className="space-y-2">
                  {rosterData.blocked.map((c) => {
                    const missing = getMissingRequirements(c.requirements);
                    return (
                      <div
                        key={c.id}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${subSurface}`}
                      >
                        <div>
                          <p className="font-semibold">{c.personName}</p>
                          <p className="text-[11px] text-amber-400">
                            {missing.length > 0
                              ? `Falta: ${missing.join(', ')}`
                              : `Estado: ${c.status}`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(c.id);
                            setActiveTab('padron');
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer whitespace-nowrap ${subSurface}`}
                        >
                          Regularizar
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: VENCIMIENTOS */}
      {activeTab === 'vencimientos' && (
        <div className="space-y-4 text-xs">
          {(
            [
              {
                title: 'Críticos (Vencidos o ≤ 20 días)',
                items: expiringBuckets.urgent,
                tone: 'text-red-500',
              },
              {
                title: 'Próximos a Vencer (21 a 60 días)',
                items: expiringBuckets.upcoming,
                tone: 'text-amber-500',
              },
              {
                title: 'Vigentes (> 60 días)',
                items: expiringBuckets.valid,
                tone: 'text-emerald-500',
              },
            ] as const
          ).map((group) => (
            <div
              key={group.title}
              className={`p-4 space-y-3 ${cardSurface}`}
              style={{
                '--neon-accent':
                  group.tone === 'text-red-500'
                    ? '#C83246'
                    : group.tone === 'text-amber-500'
                    ? '#C68A32'
                    : '#2E8B6D',
              } as React.CSSProperties}
            >
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-semibold flex items-center gap-2 ${group.tone}`}>
                  <AlertTriangle className="w-4 h-4" />
                  <span>{group.title}</span>
                </h3>
                <span className="font-mono font-bold tabular-nums">{group.items.length}</span>
              </div>

              {group.items.length === 0 ? (
                <p className={mutedText}>Sin registros en esta franja.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b border-slate-200 dark:border-white/10 ${subSurface}`}>
                        <th className="py-2 px-3">Deportista</th>
                        <th className="py-2 px-3">Licencia</th>
                        <th className="py-2 px-3">Vence Carnet</th>
                        <th className="py-2 px-3">Vence Médico</th>
                        <th className="py-2 px-3 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/5 tabular-nums">
                      {group.items.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold">{c.personName}</p>
                            <p className={`text-[11px] ${mutedText}`}>{c.category}</p>
                          </td>
                          <td className="py-2.5 px-3 font-mono">{c.licenseNumber}</td>
                          <td className="py-2.5 px-3 font-mono">{c.licenseExpiryISO}</td>
                          <td className="py-2.5 px-3 font-mono">{c.medicalExpiryISO}</td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRenewClearance(c)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Renovar +1 Año
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: ANALÍTICA REGLAMENTARIA */}
      {activeTab === 'analitica' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div
            className={`p-5 space-y-3 ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold">Distribución de Habilitaciones por Estado</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData}>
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
                  <Bar dataKey="cantidad" name="Fichas" fill="#C83246" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div
            className={`p-5 space-y-3 ${cardSurface}`}
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold">Tasa de Cumplimiento por Requisito (%)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={complianceChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="req" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="porcentaje"
                    name="% Cumplido"
                    fill="#2E8B6D"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVA / EDITAR HABILITACIÓN */}
      {clearanceModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setClearanceModalOpen(false)}
        >
          <form
            onSubmit={handleSaveClearance}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 text-xs shadow-2xl ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">CARNET &amp; REQUISITOS</p>
                <h2 className="text-lg font-display font-bold">
                  {editingClearanceId ? 'Editar Habilitación' : 'Registrar Nueva Habilitación'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setClearanceModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={clName}
                  onChange={(e) => setClName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>DNI</label>
                <input
                  type="text"
                  value={clDni}
                  onChange={(e) => setClDni(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Disciplina</label>
                <input
                  type="text"
                  value={clDiscipline}
                  onChange={(e) => setClDiscipline(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría</label>
                <input
                  type="text"
                  value={clCategory}
                  onChange={(e) => setClCategory(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Dorsal / Camiseta</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={clShirt}
                  onChange={(e) => setClShirt(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>N° Carnet / COMET / Liga</label>
                <input
                  type="text"
                  value={clLicense}
                  onChange={(e) => setClLicense(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Estado</label>
                <select
                  value={clStatus}
                  onChange={(e) => setClStatus(e.target.value as ClearanceStatus)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {CLEARANCE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Vencimiento Carnet</label>
                <input
                  type="date"
                  value={clLicExpiry}
                  onChange={(e) => setClLicExpiry(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Vencimiento Apto Médico</label>
                <input
                  type="date"
                  value={clMedExpiry}
                  onChange={(e) => setClMedExpiry(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Vencimiento Seguro</label>
                <input
                  type="date"
                  value={clInsExpiry}
                  onChange={(e) => setClInsExpiry(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div className="flex items-end pb-1">
                <span className={`text-[11px] font-mono ${mutedText}`}>
                  Requisitos: {countRequirementsMet(clReqs)}/5
                </span>
              </div>

              <div className={`sm:col-span-3 rounded-xl border p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 ${subSurface}`}>
                {(
                  [
                    ['medicalOk', 'Apto Médico Vigente'],
                    ['insuranceOk', 'Seguro Deportivo'],
                    ['idDocOk', 'DNI / Autorización'],
                    ['federationCardOk', 'Carnet Liga / COMET'],
                    ['debtFreeOk', 'Libre Deuda Social'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clReqs[key]}
                      onChange={(e) =>
                        setClReqs((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="accent-emerald-500"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="sm:col-span-3">
                <label className={`block mb-1 ${mutedText}`}>Observaciones Reglamentarias</label>
                <textarea
                  rows={2}
                  value={clNotes}
                  onChange={(e) => setClNotes(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto Carnet, Apto Médico, Video o GIF"
              attachments={clMedia}
              onChange={setClMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setClearanceModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {editingClearanceId ? 'Guardar Cambios' : 'Emitir Habilitación'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NUEVO / EDITAR PASE INTERCLUBES */}
      {passModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPassModalOpen(false)}
        >
          <form
            onSubmit={handleSavePass}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 text-xs shadow-2xl ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-sky-400">TRÁMITE FEDERATIVO</p>
                <h2 className="text-lg font-display font-bold">
                  {editingPassId ? 'Editar Pase Interclubes' : 'Nuevo Pase Interclubes'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPassModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Deportista *</label>
                <input
                  type="text"
                  required
                  value={psName}
                  onChange={(e) => setPsName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Año Nacimiento</label>
                <input
                  type="number"
                  min={1985}
                  max={2018}
                  value={psYear}
                  onChange={(e) => setPsYear(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Tipo de Pase</label>
                <select
                  value={psType}
                  onChange={(e) => setPsType(e.target.value as PassType)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {PASS_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Etapa</label>
                <select
                  value={psStage}
                  onChange={(e) => setPsStage(e.target.value as PassStage)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {PASS_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Ref. COMET / TMS</label>
                <input
                  type="text"
                  value={psRef}
                  onChange={(e) => setPsRef(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Club Origen</label>
                <input
                  type="text"
                  value={psOrigin}
                  onChange={(e) => setPsOrigin(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Club Destino</label>
                <input
                  type="text"
                  value={psDest}
                  onChange={(e) => setPsDest(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría</label>
                <input
                  type="text"
                  value={psCategory}
                  onChange={(e) => setPsCategory(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Disciplina</label>
                <input
                  type="text"
                  value={psDiscipline}
                  onChange={(e) => setPsDiscipline(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Arancel Federativo (USD)</label>
                <input
                  type="number"
                  min={0}
                  value={psFee}
                  onChange={(e) => setPsFee(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Fecha Límite</label>
                <input
                  type="date"
                  value={psDeadline}
                  onChange={(e) => setPsDeadline(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div className={`sm:col-span-3 rounded-xl border p-3 flex flex-wrap gap-4 ${subSurface}`}>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={psDebtFree}
                    onChange={(e) => setPsDebtFree(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Libre deuda emitido</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={psMedical}
                    onChange={(e) => setPsMedical(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Apto médico adjunto</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={psConsent}
                    onChange={(e) => setPsConsent(e.target.checked)}
                    className="accent-sky-500"
                  />
                  <span>Conformidad firmada</span>
                </label>
              </div>

              <div className="sm:col-span-3">
                <label className={`block mb-1 ${mutedText}`}>Notas del Trámite</label>
                <textarea
                  rows={2}
                  value={psNotes}
                  onChange={(e) => setPsNotes(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Pase Escaneado, Libre Deuda, Foto, Video o GIF"
              attachments={psMedia}
              onChange={setPsMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setPassModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {editingPassId ? 'Guardar Trámite' : 'Iniciar Pase'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
