import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Download,
  Edit3,
  FileSignature,
  FileText,
  Kanban,
  Lock,
  PenTool,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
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
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  ContractAddendum,
  ContractCurrency,
  ContractMilestone,
  ContractRecord,
  ContractStatus,
  ContractType,
  ContractsStoreState,
  TRANSFER_DIRECTIONS,
  TRANSFER_PRIORITIES,
  TRANSFER_STAGES,
  TransferDirection,
  TransferOperation,
  TransferPriority,
  TransferStage,
  addMonthsToISO,
  buildSeedContractsStore,
  computeExpiringRisk,
  daysUntilDate,
  exportContractsCSV,
  formatMoney,
  toUsdEquivalent,
} from '../../lib/contractsUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import {
  deleteSubmoduleRecordFromFirestore,
  isLeadershipRole,
  pushSubmoduleRecordToFirestore,
  subscribeSubmoduleRecords,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';

type ContractsTab =
  | 'contratos'
  | 'fichajes'
  | 'vencimientos'
  | 'simulador'
  | 'analitica';

export const ContractsModule: React.FC = () => {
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
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isLeader = isLeadershipRole(effectiveRole);
  const currentUserName = user?.displayName || 'Gerencia Deportiva';
  const storageKey = `sportpro_contracts_v2_${activeInstitution.id}`;
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const hydrateStore = (raw: string | null): ContractsStoreState => {
    const seed = buildSeedContractsStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<ContractsStoreState>;
      if (parsed && Array.isArray(parsed.contracts)) {
        return {
          contracts: parsed.contracts,
          transfers: Array.isArray(parsed.transfers) ? parsed.transfers : seed.transfers,
          monthlyBudgetCapUsd:
            typeof parsed.monthlyBudgetCapUsd === 'number'
              ? parsed.monthlyBudgetCapUsd
              : seed.monthlyBudgetCapUsd,
        };
      }
    } catch {
      // fallback to seed
    }
    return seed;
  };

  const [store, setStore] = useState<ContractsStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedContractsStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedContractsStore(activeInstitution.id));
    }
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage write failures
    }
  }, [storageKey, store]);

  useEffect(() => {
    return subscribeSubmoduleRecords(
      activeInstitution.id,
      'contract_records',
      effectiveRole,
      (docs) => {
        setStore((prev) => {
          const contracts = [...prev.contracts];
          const transfers = [...prev.transfers];

          for (const d of docs) {
            if (d.recordType === 'contract') {
              const c = d.payload as unknown as ContractRecord;
              if (!c?.id || !c?.personName) continue;
              const idx = contracts.findIndex((x) => x.id === c.id);
              if (idx >= 0) contracts[idx] = { ...contracts[idx], ...c };
              else contracts.unshift(c);
            } else if (d.recordType === 'transfer') {
              const t = d.payload as unknown as TransferOperation;
              if (!t?.id || !t?.playerName) continue;
              const idx = transfers.findIndex((x) => x.id === t.id);
              if (idx >= 0) transfers[idx] = { ...transfers[idx], ...t };
              else transfers.unshift(t);
            }
          }
          return { ...prev, contracts, transfers };
        });
      }
    );
  }, [activeInstitution.id, effectiveRole]);

  const syncContractToFirestore = (c: ContractRecord, personId?: string) => {
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'contract_records', {
      id: c.id,
      personId,
      recordType: 'contract',
      title: `${c.personName} · ${c.code}`,
      status: c.status,
      payload: c as unknown as Record<string, unknown>,
    });
  };

  const syncTransferToFirestore = (t: TransferOperation) => {
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'contract_records', {
      id: t.id,
      recordType: 'transfer',
      title: `${t.playerName} · ${t.code}`,
      status: t.stage,
      payload: t as unknown as Record<string, unknown>,
    });
  };

  const [mediaRevision, setMediaRevision] = useState(0);
  useEffect(() => {
    const handler = () => setMediaRevision((r) => r + 1);
    window.addEventListener('sportpro-media-updated', handler);
    return () => window.removeEventListener('sportpro-media-updated', handler);
  }, []);

  const [activeTab, setActiveTab] = useState<ContractsTab>('contratos');
  const [toastMsg, setToastMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Todos' | ContractType>('Todos');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ContractStatus>('Todos');
  const [selectedContractId, setSelectedContractId] = useState<string>(
    () => store.contracts[0]?.id || ''
  );

  useEffect(() => {
    if (
      store.contracts.length > 0 &&
      !store.contracts.some((c) => c.id === selectedContractId)
    ) {
      setSelectedContractId(store.contracts[0].id);
    }
  }, [store.contracts, selectedContractId]);

  const selectedContract = useMemo(
    () => store.contracts.find((c) => c.id === selectedContractId) || null,
    [store.contracts, selectedContractId]
  );

  const selectedContractMedia = useMemo(() => {
    void mediaRevision;
    return selectedContract ? getEntityMedia(selectedContract.id) : [];
  }, [selectedContract, mediaRevision]);

  // Milestone Composer inside Contract Dossier
  const [msTitle, setMsTitle] = useState('');
  const [msCondition, setMsCondition] = useState('');
  const [msBonus, setMsBonus] = useState(2500);
  const [msDueDate, setMsDueDate] = useState(addMonthsToISO(new Date().toISOString().slice(0, 10), 6));

  // Addendum Composer inside Contract Dossier
  const [addType, setAddType] = useState<ContractAddendum['type']>('Adenda');
  const [addSummary, setAddSummary] = useState('');
  const [addMedia, setAddMedia] = useState<MediaAttachment[]>([]);

  // Budget Simulator State
  const [simMonthlySalary, setSimMonthlySalary] = useState(3200);
  const [simSigningBonus, setSimSigningBonus] = useState(10000);
  const [simMonths, setSimMonths] = useState(24);
  const [simAgentPct, setSimAgentPct] = useState(8);
  const [simReleaseClause, setSimReleaseClause] = useState(450000);

  // Contract Modal (Create / Edit)
  const [contractModalOpen, setContractModalOpen] = useState(false);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [ctName, setCtName] = useState('');
  const [ctDni, setCtDni] = useState('');
  const [ctRole, setCtRole] = useState('');
  const [ctDiscipline, setCtDiscipline] = useState('Fútbol Masculino');
  const [ctCategory, setCtCategory] = useState('Primera División');
  const [ctType, setCtType] = useState<ContractType>('Profesional');
  const [ctStatus, setCtStatus] = useState<ContractStatus>('Vigente');
  const [ctStart, setCtStart] = useState(new Date().toISOString().slice(0, 10));
  const [ctEnd, setCtEnd] = useState(addMonthsToISO(new Date().toISOString().slice(0, 10), 12));
  const [ctCurrency, setCtCurrency] = useState<ContractCurrency>('USD');
  const [ctSalary, setCtSalary] = useState(2500);
  const [ctSigningBonus, setCtSigningBonus] = useState(5000);
  const [ctReleaseClause, setCtReleaseClause] = useState(250000);
  const [ctPassCode, setCtPassCode] = useState('');
  const [ctAgentName, setCtAgentName] = useState('');
  const [ctAgentPhone, setCtAgentPhone] = useState('');
  const [ctAutoRenew, setCtAutoRenew] = useState(false);
  const [ctMedicalOk, setCtMedicalOk] = useState(true);
  const [ctLegalSigned, setCtLegalSigned] = useState(true);
  const [ctNotes, setCtNotes] = useState('');
  const [ctMedia, setCtMedia] = useState<MediaAttachment[]>([]);

  // Transfer Modal (Create / Edit)
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [editingTransferId, setEditingTransferId] = useState<string | null>(null);
  const [trName, setTrName] = useState('');
  const [trPosition, setTrPosition] = useState('');
  const [trBirthYear, setTrBirthYear] = useState(2005);
  const [trOriginClub, setTrOriginClub] = useState('');
  const [trTargetCat, setTrTargetCat] = useState('Primera División');
  const [trDirection, setTrDirection] = useState<TransferDirection>('Incorporación');
  const [trStage, setTrStage] = useState<TransferStage>('Sondeo');
  const [trPriority, setTrPriority] = useState<TransferPriority>('Prioritaria');
  const [trCurrency, setTrCurrency] = useState<ContractCurrency>('USD');
  const [trFee, setTrFee] = useState(40000);
  const [trSalaryOffer, setTrSalaryOffer] = useState(2400);
  const [trYears, setTrYears] = useState(3);
  const [trWindow, setTrWindow] = useState('Mercado Invierno 2026');
  const [trDeadline, setTrDeadline] = useState(addMonthsToISO(new Date().toISOString().slice(0, 10), 1));
  const [trAgent, setTrAgent] = useState('');
  const [trMedical, setTrMedical] = useState(false);
  const [trTms, setTrTms] = useState(false);
  const [trNotes, setTrNotes] = useState('');
  const [trMedia, setTrMedia] = useState<MediaAttachment[]>([]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  // Filtered contracts
  const filteredContracts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.contracts.filter((c) => {
      if (typeFilter !== 'Todos' && c.contractType !== typeFilter) return false;
      if (statusFilter !== 'Todos' && c.status !== statusFilter) return false;
      if (!q) return true;
      const hay = `${c.personName} ${c.code} ${c.roleOrPosition} ${c.category} ${c.discipline} ${c.federationPassCode} ${c.agentName}`.toLowerCase();
      return hay.includes(q);
    });
  }, [store.contracts, searchQuery, typeFilter, statusFilter]);

  // KPI metrics
  const kpis = useMemo(() => {
    const activeContracts = store.contracts.filter((c) => c.status !== 'Finalizado');
    const monthlyPayrollUsd = activeContracts.reduce(
      (sum, c) => sum + toUsdEquivalent(c.monthlyCompensation, c.currency),
      0
    );
    const criticalExpiring = activeContracts.filter(
      (c) => daysUntilDate(c.endDateISO) <= 90
    ).length;
    const activeTransfers = store.transfers.filter(
      (t) => t.stage !== 'Descartado'
    ).length;
    const budgetUsagePct =
      store.monthlyBudgetCapUsd > 0
        ? Math.round((monthlyPayrollUsd / store.monthlyBudgetCapUsd) * 100)
        : 0;

    return {
      activeCount: activeContracts.length,
      totalCount: store.contracts.length,
      monthlyPayrollUsd,
      budgetUsagePct,
      criticalExpiring,
      activeTransfers,
    };
  }, [store]);

  // Expiring buckets
  const expiringBuckets = useMemo(() => {
    const active = store.contracts
      .filter((c) => c.status !== 'Finalizado')
      .slice()
      .sort((a, b) => daysUntilDate(a.endDateISO) - daysUntilDate(b.endDateISO));

    return {
      urgent: active.filter((c) => daysUntilDate(c.endDateISO) <= 30),
      soon: active.filter((c) => {
        const d = daysUntilDate(c.endDateISO);
        return d > 30 && d <= 90;
      }),
      safe: active.filter((c) => daysUntilDate(c.endDateISO) > 90),
    };
  }, [store.contracts]);

  // Analytics Chart Data
  const payrollByTypeChart = useMemo(() => {
    return CONTRACT_TYPES.map((t) => {
      const matches = store.contracts.filter(
        (c) => c.contractType === t && c.status !== 'Finalizado'
      );
      const usdTotal = matches.reduce(
        (sum, c) => sum + toUsdEquivalent(c.monthlyCompensation, c.currency),
        0
      );
      return {
        name: t.split(' ')[0],
        mensualUsd: usdTotal,
        cantidad: matches.length,
      };
    });
  }, [store.contracts]);

  const transferStageChart = useMemo(() => {
    return TRANSFER_STAGES.map((st) => ({
      name: st.split(' ')[0],
      operaciones: store.transfers.filter((t) => t.stage === st).length,
    }));
  }, [store.transfers]);

  // Simulator calculations
  const simulationStats = useMemo(() => {
    const pendingTransfersMonthlyUsd = store.transfers
      .filter(
        (t) =>
          t.direction === 'Incorporación' &&
          t.stage !== 'Descartado' &&
          t.stage !== 'Sondeo'
      )
      .reduce((acc, t) => acc + toUsdEquivalent(t.salaryOfferMonthly, t.currency), 0);

    const basePayroll = kpis.monthlyPayrollUsd;
    const totalProposedMonthsCost =
      simMonthlySalary * simMonths + simSigningBonus;
    const agentCommission = Math.round((totalProposedMonthsCost * simAgentPct) / 100);
    const amortizedMonthlyCost = Math.round(
      simMonthlySalary + (simSigningBonus + agentCommission) / Math.max(1, simMonths)
    );
    const projectedMonthlyTotal = basePayroll + simMonthlySalary;
    const projectedWithTransfers =
      basePayroll + pendingTransfersMonthlyUsd + simMonthlySalary;
    const fitsBudget = projectedMonthlyTotal <= store.monthlyBudgetCapUsd;
    const headroomUsd = store.monthlyBudgetCapUsd - projectedMonthlyTotal;

    return {
      pendingTransfersMonthlyUsd,
      totalProposedMonthsCost,
      agentCommission,
      amortizedMonthlyCost,
      projectedMonthlyTotal,
      projectedWithTransfers,
      fitsBudget,
      headroomUsd,
    };
  }, [
    kpis.monthlyPayrollUsd,
    store.transfers,
    store.monthlyBudgetCapUsd,
    simMonthlySalary,
    simSigningBonus,
    simMonths,
    simAgentPct,
  ]);

  // Open Contract Modal
  const openCreateContract = () => {
    setEditingContractId(null);
    setCtName('');
    setCtDni('');
    setCtRole('');
    setCtDiscipline('Fútbol Masculino');
    setCtCategory('Primera División');
    setCtType('Profesional');
    setCtStatus('Vigente');
    const today = new Date().toISOString().slice(0, 10);
    setCtStart(today);
    setCtEnd(addMonthsToISO(today, 24));
    setCtCurrency('USD');
    setCtSalary(2800);
    setCtSigningBonus(5000);
    setCtReleaseClause(300000);
    setCtPassCode(`COMET-${Math.floor(10000 + Math.random() * 89999)}`);
    setCtAgentName('');
    setCtAgentPhone('');
    setCtAutoRenew(false);
    setCtMedicalOk(true);
    setCtLegalSigned(true);
    setCtNotes('');
    setCtMedia([]);
    setContractModalOpen(true);
  };

  const openEditContract = (c: ContractRecord) => {
    setEditingContractId(c.id);
    setCtName(c.personName);
    setCtDni(c.dni);
    setCtRole(c.roleOrPosition);
    setCtDiscipline(c.discipline);
    setCtCategory(c.category);
    setCtType(c.contractType);
    setCtStatus(c.status);
    setCtStart(c.startDateISO);
    setCtEnd(c.endDateISO);
    setCtCurrency(c.currency);
    setCtSalary(c.monthlyCompensation);
    setCtSigningBonus(c.signingBonus);
    setCtReleaseClause(c.releaseClause);
    setCtPassCode(c.federationPassCode);
    setCtAgentName(c.agentName);
    setCtAgentPhone(c.agentPhone);
    setCtAutoRenew(c.autoRenewClause);
    setCtMedicalOk(c.medicalClearanceOk);
    setCtLegalSigned(c.legalSigned);
    setCtNotes(c.notes);
    setCtMedia(getEntityMedia(c.id));
    setContractModalOpen(true);
  };

  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctName.trim()) return;

    const centralRes = await registry.upsertCentralPerson({
      fullName: ctName.trim(),
      profileKind: ctType === 'Cuerpo Técnico' ? 'Cuerpo Técnico' : 'Deportista',
      roleTag: ctType === 'Cuerpo Técnico' ? 'Director Técnico (DT)' : 'Atleta/Deportista',
      primaryDiscipline: ctDiscipline.trim() || 'Fútbol Masculino',
      categoryName: ctCategory.trim() || 'Primera División',
      positionOrSpecialty: ctRole.trim() || 'Deportista',
      status: ctStatus === 'Vigente' ? 'Habilitado' : 'Inactivo',
      medicalBadge: ctMedicalOk ? 'Vigente' : 'Pendiente',
      dni: ctDni.trim() || 'A completar',
      birthDateISO: '2004-05-01',
      phone: ctAgentPhone.trim(),
      email: '',
      medicalNotes: `Contrato ${ctType} · Pase ${ctPassCode.trim() || 'Pendiente'}`,
      allowUpdateExisting: true,
    });

    if (editingContractId) {
      const existing = store.contracts.find((c) => c.id === editingContractId);
      const updatedContract: ContractRecord | null = existing
        ? {
            ...existing,
            personName: ctName.trim(),
            dni: ctDni.trim() || existing.dni,
            roleOrPosition: ctRole.trim() || existing.roleOrPosition,
            discipline: ctDiscipline.trim() || existing.discipline,
            category: ctCategory.trim() || existing.category,
            contractType: ctType,
            status: ctStatus,
            startDateISO: ctStart,
            endDateISO: ctEnd,
            currency: ctCurrency,
            monthlyCompensation: Math.max(0, ctSalary),
            signingBonus: Math.max(0, ctSigningBonus),
            releaseClause: Math.max(0, ctReleaseClause),
            federationPassCode: ctPassCode.trim() || existing.federationPassCode,
            agentName: ctAgentName.trim() || 'Representación Directa',
            agentPhone: ctAgentPhone.trim(),
            autoRenewClause: ctAutoRenew,
            medicalClearanceOk: ctMedicalOk,
            legalSigned: ctLegalSigned,
            notes: ctNotes.trim(),
          }
        : null;

      setStore((prev) => ({
        ...prev,
        contracts: prev.contracts.map((c) =>
          c.id === editingContractId && updatedContract ? updatedContract : c
        ),
      }));
      if (updatedContract) {
        syncContractToFirestore(updatedContract, centralRes.person.id);
      }
      if (ctMedia.length > 0) {
        saveEntityMedia(editingContractId, ctMedia);
      }
      logAudit('Contrato Actualizado', `Se actualizó el expediente contractual de ${ctName.trim()}`, 'contratos_fichajes');
      showToast(`Contrato de ${ctName.trim()} actualizado y sincronizado.`);
    } else {
      const id = `${activeInstitution.id}_ctr_${Date.now()}`;
      const code = `${activeInstitution.crestInitials || 'SP'}-CTR-${String(
        store.contracts.length + 1
      ).padStart(3, '0')}`;
      const newContract: ContractRecord = {
        id,
        code,
        personName: ctName.trim(),
        dni: ctDni.trim() || 'A completar',
        roleOrPosition: ctRole.trim() || 'Deportista',
        discipline: ctDiscipline.trim() || 'Fútbol Masculino',
        category: ctCategory.trim() || 'Primera División',
        contractType: ctType,
        status: ctStatus,
        startDateISO: ctStart,
        endDateISO: ctEnd,
        currency: ctCurrency,
        monthlyCompensation: Math.max(0, ctSalary),
        signingBonus: Math.max(0, ctSigningBonus),
        releaseClause: Math.max(0, ctReleaseClause),
        federationPassCode: ctPassCode.trim() || 'COMET-PENDIENTE',
        agentName: ctAgentName.trim() || 'Representación Directa',
        agentPhone: ctAgentPhone.trim(),
        autoRenewClause: ctAutoRenew,
        medicalClearanceOk: ctMedicalOk,
        legalSigned: ctLegalSigned,
        notes: ctNotes.trim(),
        milestones: [],
        history: [
          {
            id: `hist_${Date.now()}`,
            dateISO: new Date().toISOString().slice(0, 10),
            authorName: currentUserName,
            summary: `Alta de contrato (${ctType}) con vigencia hasta ${ctEnd}.`,
            type: 'Habilitación',
          },
        ],
      };

      setStore((prev) => ({
        ...prev,
        contracts: [newContract, ...prev.contracts],
      }));
      setSelectedContractId(id);
      syncContractToFirestore(newContract, centralRes.person.id);
      if (ctMedia.length > 0) {
        saveEntityMedia(id, ctMedia);
      }
      addNotification({
        title: 'Nuevo Contrato Registrado',
        body: `${newContract.personName} (${newContract.code}) firmado en ${newContract.category}.`,
        level: 'info',
        moduleId: 'contratos_fichajes',
      });
      logAudit('Contrato Creado', `Alta contractual ${code} para ${newContract.personName}`, 'contratos_fichajes');
      showToast(`Contrato ${code} registrado y vinculado al legajo ${centralRes.person.legajoCode}.`);
    }

    setContractModalOpen(false);
  };

  const handleDeleteContract = (c: ContractRecord) => {
    requestDoubleConfirm({
      title: `Eliminar contrato ${c.code}`,
      description: `Esta acción eliminará el expediente contractual de ${c.personName} y su historial de adendas.`,
      confirmLabel: 'Eliminar Contrato',
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          contracts: prev.contracts.filter((item) => item.id !== c.id),
        }));
        void deleteSubmoduleRecordFromFirestore(
          activeInstitution.id,
          'contract_records',
          c.id
        );
        logAudit('Contrato Eliminado', `Se eliminó el contrato ${c.code} (${c.personName})`, 'contratos_fichajes');
        showToast(`Contrato ${c.code} eliminado.`);
      },
    });
  };

  const handleQuickUpdateStatus = (contractId: string, nextStatus: ContractStatus) => {
    const existing = store.contracts.find((c) => c.id === contractId);
    const updated: ContractRecord | null = existing
      ? {
          ...existing,
          status: nextStatus,
          history: [
            {
              id: `hist_${Date.now()}`,
              dateISO: new Date().toISOString().slice(0, 10),
              authorName: currentUserName,
              summary: `Estado contractual actualizado a "${nextStatus}".`,
              type: 'Observación Legal',
            },
            ...existing.history,
          ],
        }
      : null;
    setStore((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => (c.id === contractId && updated ? updated : c)),
    }));
    if (updated) syncContractToFirestore(updated);
    showToast(`Estado cambiado a ${nextStatus}.`);
  };

  const handleToggleFlag = (
    contractId: string,
    field: 'autoRenewClause' | 'medicalClearanceOk' | 'legalSigned'
  ) => {
    const existing = store.contracts.find((c) => c.id === contractId);
    const updated = existing ? { ...existing, [field]: !existing[field] } : null;
    setStore((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => (c.id === contractId && updated ? updated : c)),
    }));
    if (updated) syncContractToFirestore(updated);
  };

  const handleQuickRenew = (c: ContractRecord, months = 12) => {
    const newEnd = addMonthsToISO(c.endDateISO, months);
    const updated: ContractRecord = {
      ...c,
      endDateISO: newEnd,
      status: 'Vigente',
      history: [
        {
          id: `hist_${Date.now()}`,
          dateISO: new Date().toISOString().slice(0, 10),
          authorName: currentUserName,
          summary: `Renovación automática aplicada (+${months} meses). Nuevo vencimiento: ${newEnd}.`,
          type: 'Renovación',
        },
        ...c.history,
      ],
    };
    setStore((prev) => ({
      ...prev,
      contracts: prev.contracts.map((item) => (item.id === c.id ? updated : item)),
    }));
    syncContractToFirestore(updated);
    addNotification({
      title: 'Renovación Contractual Confirmada',
      body: `${c.personName} extendió su vínculo hasta ${newEnd}.`,
      level: 'info',
      moduleId: 'contratos_fichajes',
    });
    logAudit('Contrato Renovado', `${c.code} renovado +${months}m hasta ${newEnd}`, 'contratos_fichajes');
    showToast(`Contrato de ${c.personName} renovado hasta ${newEnd}.`);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContract || !msTitle.trim()) return;
    const entry: ContractMilestone = {
      id: `ms_${Date.now()}`,
      title: msTitle.trim(),
      condition: msCondition.trim() || 'Objetivo deportivo acordado por anexo',
      bonusAmount: Math.max(0, msBonus),
      currency: selectedContract.currency,
      achieved: false,
      dueDateISO: msDueDate,
    };
    const updated: ContractRecord = {
      ...selectedContract,
      milestones: [entry, ...selectedContract.milestones],
    };
    setStore((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => (c.id === selectedContract.id ? updated : c)),
    }));
    syncContractToFirestore(updated);
    setMsTitle('');
    setMsCondition('');
    showToast('Cláusula / bono por objetivo agregado.');
  };

  const handleToggleMilestone = (contractId: string, milestoneId: string) => {
    const existing = store.contracts.find((c) => c.id === contractId);
    const updated = existing
      ? {
          ...existing,
          milestones: existing.milestones.map((m) =>
            m.id === milestoneId ? { ...m, achieved: !m.achieved } : m
          ),
        }
      : null;
    setStore((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => (c.id === contractId && updated ? updated : c)),
    }));
    if (updated) syncContractToFirestore(updated);
  };

  const handleAddAddendum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContract || (!addSummary.trim() && addMedia.length === 0)) return;
    const newEntry: ContractAddendum = {
      id: `hist_${Date.now()}`,
      dateISO: new Date().toISOString().slice(0, 10),
      authorName: currentUserName,
      summary:
        addSummary.trim() ||
        'Documentación multimedia / anexo adjuntado al expediente contractual.',
      type: addType,
    };
    const updated: ContractRecord = {
      ...selectedContract,
      history: [newEntry, ...selectedContract.history],
    };
    setStore((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => (c.id === selectedContract.id ? updated : c)),
    }));
    syncContractToFirestore(updated);
    if (addMedia.length > 0) {
      const merged = [...getEntityMedia(selectedContract.id), ...addMedia];
      saveEntityMedia(selectedContract.id, merged);
    }
    setAddSummary('');
    setAddMedia([]);
    showToast('Adenda registrada en el expediente.');
  };

  const handleSyncToPersonas = async (c: ContractRecord) => {
    const centralRes = await registry.upsertCentralPerson({
      fullName: c.personName,
      profileKind: c.contractType === 'Cuerpo Técnico' ? 'Cuerpo Técnico' : 'Deportista',
      roleTag: c.contractType === 'Cuerpo Técnico' ? 'Director Técnico (DT)' : 'Atleta/Deportista',
      primaryDiscipline: c.discipline,
      categoryName: c.category,
      positionOrSpecialty: c.roleOrPosition,
      status: c.status === 'Vigente' ? 'Habilitado' : 'Inactivo',
      medicalBadge: c.medicalClearanceOk ? 'Vigente' : 'Pendiente',
      dni: c.dni,
      birthDateISO: '2004-05-01',
      phone: c.agentPhone,
      email: '',
      medicalNotes: `Contrato ${c.code} (${c.contractType}) · Vigencia hasta ${c.endDateISO}`,
      allowUpdateExisting: true,
    });

    if (centralRes.status === 'created') {
      await createModuleItem({
        moduleId: 'personas',
        areaId: 'area_personas',
        title: c.personName,
        subtitle: `${c.roleOrPosition} · ${c.category} · Contrato ${c.code}`,
        category: c.contractType,
        status: c.status === 'Vigente' ? 'Activo' : 'En Seguimiento',
        metricValue: `${formatMoney(c.monthlyCompensation, c.currency)}/mes`,
        dateStr: c.endDateISO,
        mediaAttachments: getEntityMedia(c.id),
      });
    }
    syncContractToFirestore(c, centralRes.person.id);

    addNotification({
      title: 'Sincronizado con Padrón Central',
      body: `${c.personName} vinculado al legajo ${centralRes.person.legajoCode} con su estado contractual.`,
      level: 'info',
      moduleId: 'personas',
    });
    showToast(`${c.personName} sincronizado sin duplicados (${centralRes.person.legajoCode}).`);
  };

  // Transfer Modals & Actions
  const openCreateTransfer = () => {
    setEditingTransferId(null);
    setTrName('');
    setTrPosition('');
    setTrBirthYear(2005);
    setTrOriginClub('');
    setTrTargetCat('Primera División');
    setTrDirection('Incorporación');
    setTrStage('Sondeo');
    setTrPriority('Prioritaria');
    setTrCurrency('USD');
    setTrFee(45000);
    setTrSalaryOffer(2400);
    setTrYears(3);
    setTrWindow('Mercado Invierno 2026');
    setTrDeadline(addMonthsToISO(new Date().toISOString().slice(0, 10), 1));
    setTrAgent('');
    setTrMedical(false);
    setTrTms(false);
    setTrNotes('');
    setTrMedia([]);
    setTransferModalOpen(true);
  };

  const openEditTransfer = (t: TransferOperation) => {
    setEditingTransferId(t.id);
    setTrName(t.playerName);
    setTrPosition(t.position);
    setTrBirthYear(t.birthYear);
    setTrOriginClub(t.originClub);
    setTrTargetCat(t.targetCategory);
    setTrDirection(t.direction);
    setTrStage(t.stage);
    setTrPriority(t.priority);
    setTrCurrency(t.currency);
    setTrFee(t.operationFee);
    setTrSalaryOffer(t.salaryOfferMonthly);
    setTrYears(t.contractYears);
    setTrWindow(t.windowName);
    setTrDeadline(t.deadlineISO);
    setTrAgent(t.agentOrIntermediary);
    setTrMedical(t.medicalPassed);
    setTrTms(t.tmsCleared);
    setTrNotes(t.notes);
    setTrMedia(getEntityMedia(t.id));
    setTransferModalOpen(true);
  };

  const handleSaveTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trName.trim()) return;
    const nowDate = new Date().toISOString().slice(0, 10);

    if (editingTransferId) {
      const existing = store.transfers.find((t) => t.id === editingTransferId);
      const updatedTransfer: TransferOperation | null = existing
        ? {
            ...existing,
            playerName: trName.trim(),
            position: trPosition.trim() || existing.position,
            birthYear: trBirthYear,
            originClub: trOriginClub.trim() || existing.originClub,
            targetCategory: trTargetCat.trim() || existing.targetCategory,
            direction: trDirection,
            stage: trStage,
            priority: trPriority,
            currency: trCurrency,
            operationFee: Math.max(0, trFee),
            salaryOfferMonthly: Math.max(0, trSalaryOffer),
            contractYears: Math.max(1, trYears),
            windowName: trWindow.trim() || existing.windowName,
            deadlineISO: trDeadline,
            agentOrIntermediary: trAgent.trim() || 'Secretaría Técnica',
            medicalPassed: trMedical,
            tmsCleared: trTms,
            notes: trNotes.trim(),
            updatedAtISO: nowDate,
          }
        : null;
      setStore((prev) => ({
        ...prev,
        transfers: prev.transfers.map((t) =>
          t.id === editingTransferId && updatedTransfer ? updatedTransfer : t
        ),
      }));
      if (updatedTransfer) syncTransferToFirestore(updatedTransfer);
      if (trMedia.length > 0) {
        saveEntityMedia(editingTransferId, trMedia);
      }
      showToast(`Operación de fichaje de ${trName.trim()} actualizada.`);
    } else {
      const id = `${activeInstitution.id}_trf_${Date.now()}`;
      const code = `${activeInstitution.crestInitials || 'SP'}-FIC-${
        101 + store.transfers.length
      }`;
      const newTransfer: TransferOperation = {
        id,
        code,
        playerName: trName.trim(),
        position: trPosition.trim() || 'Jugador/a Polifuncional',
        birthYear: trBirthYear,
        originClub: trOriginClub.trim() || 'Jugador Libre',
        targetCategory: trTargetCat.trim() || 'Primera División',
        direction: trDirection,
        stage: trStage,
        priority: trPriority,
        currency: trCurrency,
        operationFee: Math.max(0, trFee),
        salaryOfferMonthly: Math.max(0, trSalaryOffer),
        contractYears: Math.max(1, trYears),
        windowName: trWindow.trim() || 'Mercado 2026',
        deadlineISO: trDeadline,
        agentOrIntermediary: trAgent.trim() || 'Secretaría Técnica',
        medicalPassed: trMedical,
        tmsCleared: trTms,
        notes: trNotes.trim(),
        updatedAtISO: nowDate,
      };
      setStore((prev) => ({
        ...prev,
        transfers: [newTransfer, ...prev.transfers],
      }));
      syncTransferToFirestore(newTransfer);
      if (trMedia.length > 0) {
        saveEntityMedia(id, trMedia);
      }
      addNotification({
        title: 'Nueva Operación de Mercado',
        body: `${newTransfer.playerName} (${newTransfer.direction}) ingresado en etapa ${newTransfer.stage}.`,
        level: 'info',
        moduleId: 'contratos_fichajes',
      });
      logAudit('Fichaje Creado', `Operación ${code} para ${newTransfer.playerName}`, 'contratos_fichajes');
      showToast(`Fichaje ${code} agregado al pipeline.`);
    }

    setTransferModalOpen(false);
  };

  const handleMoveTransferStage = (transferId: string, dir: -1 | 1) => {
    const existing = store.transfers.find((t) => t.id === transferId);
    let updatedTransfer: TransferOperation | null = null;
    if (existing) {
      const idx = TRANSFER_STAGES.indexOf(existing.stage);
      const nextIdx = Math.min(
        TRANSFER_STAGES.length - 1,
        Math.max(0, idx + dir)
      );
      updatedTransfer = {
        ...existing,
        stage: TRANSFER_STAGES[nextIdx],
        updatedAtISO: new Date().toISOString().slice(0, 10),
      };
    }
    setStore((prev) => ({
      ...prev,
      transfers: prev.transfers.map((t) =>
        t.id === transferId && updatedTransfer ? updatedTransfer : t
      ),
    }));
    if (updatedTransfer) syncTransferToFirestore(updatedTransfer);
  };

  const handleToggleTransferCheck = (
    transferId: string,
    field: 'medicalPassed' | 'tmsCleared'
  ) => {
    const existing = store.transfers.find((t) => t.id === transferId);
    const updated = existing ? { ...existing, [field]: !existing[field] } : null;
    setStore((prev) => ({
      ...prev,
      transfers: prev.transfers.map((t) => (t.id === transferId && updated ? updated : t)),
    }));
    if (updated) syncTransferToFirestore(updated);
  };

  const handleConvertTransferToContract = async (t: TransferOperation) => {
    const existing = store.contracts.find(
      (c) => c.personName.toLowerCase() === t.playerName.toLowerCase()
    );
    if (existing) {
      setSelectedContractId(existing.id);
      setActiveTab('contratos');
      showToast(`${t.playerName} ya posee el contrato ${existing.code}.`);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const id = `${activeInstitution.id}_ctr_${Date.now()}`;
    const code = `${activeInstitution.crestInitials || 'SP'}-CTR-${String(
      store.contracts.length + 1
    ).padStart(3, '0')}`;
    const newContract: ContractRecord = {
      id,
      code,
      personName: t.playerName,
      dni: 'Pendiente Padrón',
      roleOrPosition: t.position,
      discipline: 'Fútbol Masculino',
      category: t.targetCategory,
      contractType:
        t.direction === 'Préstamo Saliente' ? 'Préstamo / Cesión' : 'Profesional',
      status: 'Vigente',
      startDateISO: today,
      endDateISO: addMonthsToISO(today, t.contractYears * 12),
      currency: t.currency,
      monthlyCompensation: t.salaryOfferMonthly,
      signingBonus: t.operationFee,
      releaseClause: Math.max(150000, t.operationFee * 4),
      federationPassCode: t.tmsCleared ? `TMS-OK-${t.code}` : `TMS-PEND-${t.code}`,
      agentName: t.agentOrIntermediary,
      agentPhone: '',
      autoRenewClause: false,
      medicalClearanceOk: t.medicalPassed,
      legalSigned: true,
      notes: `Convertido desde operación de mercado ${t.code} (${t.originClub}). ${t.notes}`,
      milestones: [],
      history: [
        {
          id: `hist_${Date.now()}`,
          dateISO: today,
          authorName: currentUserName,
          summary: `Cierre de fichaje ${t.code} y activación de contrato oficial.`,
          type: 'Habilitación',
        },
      ],
    };

    const existingMedia = getEntityMedia(t.id);
    if (existingMedia.length > 0) {
      saveEntityMedia(id, existingMedia);
    }

    const centralRes = await registry.upsertCentralPerson({
      fullName: t.playerName,
      profileKind: 'Deportista',
      roleTag: 'Atleta/Deportista',
      primaryDiscipline: 'Fútbol Masculino',
      categoryName: t.targetCategory,
      positionOrSpecialty: t.position,
      status: 'Habilitado',
      medicalBadge: t.medicalPassed ? 'Vigente' : 'Pendiente',
      dni: 'Pendiente Padrón',
      birthDateISO: `${t.birthYear}-05-01`,
      phone: '',
      email: '',
      medicalNotes: `Fichaje ${t.code} (${t.originClub}) · Contrato ${code}`,
      allowUpdateExisting: true,
    });

    setStore((prev) => ({
      ...prev,
      contracts: [newContract, ...prev.contracts],
    }));
    syncContractToFirestore(newContract, centralRes.person.id);
    setSelectedContractId(id);
    setActiveTab('contratos');
    addNotification({
      title: 'Fichaje Convertido a Contrato',
      body: `${t.playerName} pasó de ${t.code} a contrato vigente ${code}.`,
      level: 'info',
      moduleId: 'contratos_fichajes',
    });
    logAudit('Fichaje Cerrado', `Conversión de ${t.code} a contrato ${code}`, 'contratos_fichajes');
    showToast(`Fichaje cerrado: contrato ${code} activado y vinculado al Padrón Central.`);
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

  const statusTone = (status: ContractStatus) => {
    if (status === 'Vigente') return 'text-emerald-500';
    if (status === 'Por Vencer') return 'text-red-500';
    if (status === 'En Renovación') return 'text-amber-500';
    if (status === 'Suspendido') return 'text-orange-500';
    return 'text-slate-400';
  };

  const riskTone = (risk: ReturnType<typeof computeExpiringRisk>) => {
    if (risk === 'Vencido' || risk === 'Crítico (≤30d)') return 'text-red-500';
    if (risk === 'Alerta (≤90d)') return 'text-amber-500';
    if (risk === 'Finalizado') return 'text-slate-400';
    return 'text-emerald-500';
  };

  if (!isLeader) {
    return (
      <div className="space-y-5 pb-10">
        <CrimsonSectionBanner
          title="Contratos, Cláusulas y Fichajes"
          subtitle={`Área Personas y Plantel · ${activeInstitution.name} · Acceso protegido`}
          icon={<Briefcase className="w-5 h-5" />}
          helpId="contratos_fichajes"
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
            Los contratos, remuneraciones, cláusulas de salida y operaciones de mercado de{' '}
            {activeInstitution.name} están restringidos a roles de Dirección y Administración.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <CrimsonSectionBanner
        title="Contratos, Cláusulas y Fichajes"
        subtitle={`Área Personas y Plantel · ${activeInstitution.name} · Mercado 2026`}
        icon={<Briefcase className="w-5 h-5" />}
        helpId="contratos_fichajes"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportContractsCSV(store.contracts)}
                className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:border-rose-500/50 ${subSurface}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="contratos_fichajes.btn_csv" size="xs" />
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
              <HelpInfoButton helpId="contratos_fichajes.btn_imprimir" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateTransfer}
                className="px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border-sky-500/40 text-sky-400 hover:bg-sky-500/10"
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Nuevo Fichaje</span>
              </button>
              <HelpInfoButton helpId="contratos_fichajes.btn_nuevo_fichaje" size="xs" />
            </div>

            <BulkImportButton moduleId="contratos" variant="banner" />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateContract}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Contrato</span>
              </button>
              <HelpInfoButton helpId="contratos_fichajes.btn_nuevo_contrato" size="xs" />
            </div>
          </div>
        }
      />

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
          label="Contratos Activos"
          value={kpis.activeCount}
          secondaryValue={`/ ${kpis.totalCount} totales`}
          subtitle="Vínculos vigentes y en renovación"
          accentColor="#2E8B6D"
          visualKey="contrato"
          indexSeed={0}
          helpId="contratos_fichajes.kpi_activos"
          icon={<FileSignature className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Masa Salarial Mensual"
          value={`USD ${kpis.monthlyPayrollUsd.toLocaleString('es-AR')}`}
          subtitle={`${kpis.budgetUsagePct}% del tope (USD ${store.monthlyBudgetCapUsd.toLocaleString('es-AR')})`}
          subtitleAccent={kpis.budgetUsagePct > 95}
          accentColor="#3B7DDD"
          visualKey="presupuesto caja"
          indexSeed={1}
          helpId="contratos_fichajes.kpi_masa"
          icon={<Calculator className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Vencimientos Críticos"
          value={kpis.criticalExpiring}
          subtitle="Con vencimiento dentro de los próximos 90 días"
          accentColor="#C68A32"
          visualKey="calendario vencimientos"
          indexSeed={2}
          helpId="contratos_fichajes.kpi_vencimientos"
          icon={<CalendarClock className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Operaciones de Fichajes"
          value={kpis.activeTransfers}
          subtitle="Altas, cesiones y traspasos en curso"
          accentColor="#C83246"
          visualKey="fichajes partido"
          indexSeed={3}
          helpId="contratos_fichajes.kpi_fichajes"
          icon={<Kanban className="w-4 h-4" />}
        />
      </div>

      {/* Navigation Tabs */}
      <div
        className={`flex flex-wrap items-center gap-1.5 p-1.5 ${cardSurface}`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        {(
          [
            ['contratos', 'Expedientes Contractuales', FileText],
            ['fichajes', 'Pipeline de Fichajes', Kanban],
            ['vencimientos', 'Vencimientos & Renovaciones', CalendarClock],
            ['simulador', 'Simulador Salarial & Tope', Calculator],
            ['analitica', 'Analítica Contractual', BarChart3],
          ] as const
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
              <HelpInfoButton helpId={`contratos_fichajes.tab_${tabId}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: EXPEDIENTES CONTRACTUALES */}
      {activeTab === 'contratos' && (
        <div className="space-y-4">
          {/* Search & Filters */}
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
                placeholder="Buscar por nombre, código CTR, puesto, representante o pase COMET/TMS..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'Todos' | ContractType)}
              className={`px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
            >
              <option value="Todos">Todos los tipos</option>
              {CONTRACT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Todos' | ContractStatus)}
              className={`px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
            >
              <option value="Todos">Todos los estados</option>
              {CONTRACT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left List */}
            <div className="lg:col-span-5 space-y-2.5">
              {filteredContracts.length === 0 ? (
                <div
                  className={`p-8 text-center space-y-3 ${cardSurface}`}
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                >
                  <p className={`text-xs ${mutedText}`}>
                    No hay contratos que coincidan con el filtro aplicado.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateContract}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
                  >
                    Registrar Primer Contrato
                  </button>
                </div>
              ) : (
                filteredContracts.map((c) => {
                  const selected = c.id === selectedContractId;
                  const days = daysUntilDate(c.endDateISO);
                  const risk = computeExpiringRisk(c);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedContractId(c.id)}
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
                            <span>{c.contractType}</span>
                            <span aria-hidden="true">·</span>
                            <span>{c.category}</span>
                          </div>
                          <h3 className="text-sm font-semibold truncate mt-0.5">
                            {c.personName}
                          </h3>
                          <p className={`text-xs ${mutedText}`}>
                            {c.roleOrPosition} · {c.discipline}
                          </p>
                        </div>

                        <span className={`text-[11px] font-semibold shrink-0 ${statusTone(c.status)}`}>
                          {c.status}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-white/5 flex items-center justify-between text-[11px] tabular-nums">
                        <span className="font-mono font-semibold">
                          {formatMoney(c.monthlyCompensation, c.currency)}/mes
                        </span>
                        <span className={riskTone(risk)}>
                          {c.status === 'Finalizado'
                            ? `Finalizó ${c.endDateISO}`
                            : days < 0
                            ? `Vencido hace ${Math.abs(days)}d`
                            : `Vence en ${days}d (${c.endDateISO})`}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Inspector */}
            <div className="lg:col-span-7">
              {selectedContract ? (
                <div
                  className={`p-5 space-y-5 ${cardSurface}`}
                  style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                >
                  {/* Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                    <div className="space-y-1 min-w-0">
                      <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                        <span className="font-mono font-semibold text-rose-500">
                          {selectedContract.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedContract.contractType}</span>
                        <span aria-hidden="true">·</span>
                        <span>Pase {selectedContract.federationPassCode}</span>
                      </div>
                      <h2 className="text-xl font-display font-bold truncate">
                        {selectedContract.personName}
                      </h2>
                      <p className={`text-xs ${mutedText}`}>
                        {selectedContract.roleOrPosition} · {selectedContract.discipline} ·{' '}
                        {selectedContract.category} · DNI {selectedContract.dni}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditContract(selectedContract)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${subSurface}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteContract(selectedContract)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium text-red-500 hover:bg-red-500/10 flex items-center gap-1 cursor-pointer ${subSurface}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </div>

                  {/* Key Financial Terms Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Compensación Mensual</p>
                      <p className="font-mono font-bold text-sm mt-0.5">
                        {formatMoney(selectedContract.monthlyCompensation, selectedContract.currency)}
                      </p>
                    </div>

                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Cláusula de Rescisión</p>
                      <p className="font-mono font-bold text-sm mt-0.5">
                        {formatMoney(selectedContract.releaseClause, selectedContract.currency)}
                      </p>
                    </div>

                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Prima de Firma</p>
                      <p className="font-mono font-bold text-sm mt-0.5">
                        {formatMoney(selectedContract.signingBonus, selectedContract.currency)}
                      </p>
                    </div>

                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Vigencia Contractual</p>
                      <p className="font-mono font-semibold text-xs mt-1">
                        {selectedContract.startDateISO} → {selectedContract.endDateISO}
                      </p>
                    </div>
                  </div>

                  {/* Legal / Compliance & Actions Row */}
                  <div className={`rounded-xl border p-3.5 space-y-3 text-xs ${subSurface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">Estado &amp; Cumplimiento Jurídico</span>
                      <select
                        value={selectedContract.status}
                        onChange={(e) =>
                          handleQuickUpdateStatus(
                            selectedContract.id,
                            e.target.value as ContractStatus
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${inputSurface}`}
                      >
                        {CONTRACT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleFlag(selectedContract.id, 'medicalClearanceOk')}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                          selectedContract.medicalClearanceOk
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                            : `${subSurface} ${mutedText}`
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          Apto Médico: {selectedContract.medicalClearanceOk ? 'Verificado' : 'Pendiente'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFlag(selectedContract.id, 'legalSigned')}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                          selectedContract.legalSigned
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                            : `${subSurface} ${mutedText}`
                        }`}
                      >
                        <FileSignature className="w-3.5 h-3.5" />
                        <span>
                          Firma Escribanía: {selectedContract.legalSigned ? 'Firmado' : 'Sin Firmar'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFlag(selectedContract.id, 'autoRenewClause')}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                          selectedContract.autoRenewClause
                            ? 'border-sky-500/40 bg-sky-500/10 text-sky-400'
                            : `${subSurface} ${mutedText}`
                        }`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>
                          Renovación Automática: {selectedContract.autoRenewClause ? 'Activa' : 'No'}
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleQuickRenew(selectedContract, 12)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Renovar +12 Meses</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSignaturePadOpen(true)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subSurface}`}
                      >
                        <PenTool className="w-3.5 h-3.5 text-rose-500" />
                        <span>Firma Digital</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openSmartQR({
                            code: `SPORTPRO-CTR:${selectedContract.code}:${selectedContract.federationPassCode}`,
                            type: 'public_card',
                            institutionId: activeInstitution.id,
                            targetId: selectedContract.id,
                            title: `Credencial Contractual · ${selectedContract.personName}`,
                            subtitle: `${selectedContract.code} · ${selectedContract.contractType} · ${selectedContract.federationPassCode}`,
                            metadata: {
                              Categoría: selectedContract.category,
                              Estado: selectedContract.status,
                              Vencimiento: selectedContract.endDateISO,
                            },
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subSurface}`}
                      >
                        <QrCode className="w-3.5 h-3.5 text-sky-400" />
                        <span>Pase QR</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSyncToPersonas(selectedContract)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${subSurface}`}
                      >
                        <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Enviar a Plantel</span>
                      </button>
                    </div>
                  </div>

                  {/* Agent & Notes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className={`rounded-xl border p-3.5 space-y-1 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Representación / Agente</p>
                      <p className="font-semibold">{selectedContract.agentName}</p>
                      <p className={mutedText}>
                        {selectedContract.agentPhone || 'Sin teléfono de contacto registrado'}
                      </p>
                    </div>
                    <div className={`rounded-xl border p-3.5 space-y-1 ${subSurface}`}>
                      <p className={`text-[11px] ${mutedText}`}>Observaciones Particulares</p>
                      <p>{selectedContract.notes || 'Sin cláusulas especiales registradas.'}</p>
                    </div>
                  </div>

                  {/* Performance Bonuses / Milestones */}
                  <div className={`rounded-xl border p-4 space-y-3 text-xs ${subSurface}`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-500" />
                        <span>Bonos por Objetivos y Cláusulas Variables</span>
                      </h3>
                      <span className={`font-mono tabular-nums ${mutedText}`}>
                        {selectedContract.milestones.filter((m) => m.achieved).length}/
                        {selectedContract.milestones.length} cumplidos
                      </span>
                    </div>

                    {selectedContract.milestones.length > 0 && (
                      <div className="space-y-2">
                        {selectedContract.milestones.map((m) => (
                          <div
                            key={m.id}
                            className={`rounded-lg border p-2.5 flex items-center justify-between gap-3 ${subSurface}`}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleMilestone(selectedContract.id, m.id)}
                              className="flex items-start gap-2.5 text-left cursor-pointer flex-1 min-w-0"
                            >
                              <CheckCircle2
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  m.achieved ? 'text-emerald-500' : 'text-slate-500'
                                }`}
                              />
                              <div className="min-w-0">
                                <p className={`font-semibold truncate ${m.achieved ? 'line-through opacity-75' : ''}`}>
                                  {m.title}
                                </p>
                                <p className={`text-[11px] ${mutedText}`}>
                                  {m.condition} · Límite {m.dueDateISO}
                                </p>
                              </div>
                            </button>

                            <span className="font-mono font-bold tabular-nums shrink-0 text-emerald-500">
                              +{formatMoney(m.bonusAmount, m.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleAddMilestone} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                      <input
                        type="text"
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.target.value)}
                        placeholder="Objetivo (ej: 10 asistencias)"
                        className={`sm:col-span-4 px-2.5 py-1.5 rounded-lg border ${inputSurface}`}
                      />
                      <input
                        type="text"
                        value={msCondition}
                        onChange={(e) => setMsCondition(e.target.value)}
                        placeholder="Condición / criterio"
                        className={`sm:col-span-4 px-2.5 py-1.5 rounded-lg border ${inputSurface}`}
                      />
                      <input
                        type="number"
                        min={0}
                        value={msBonus}
                        onChange={(e) => setMsBonus(Number(e.target.value))}
                        className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg border font-mono ${inputSurface}`}
                      />
                      <button
                        type="submit"
                        className="sm:col-span-2 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer whitespace-nowrap"
                      >
                        + Bono
                      </button>
                    </form>
                  </div>

                  {/* Multimedia & Addendum History */}
                  <div className={`rounded-xl border p-4 space-y-3 text-xs ${subSurface}`}>
                    <h3 className="text-sm font-semibold">
                      Adendas, Documentos Escaneados y Multimedia
                    </h3>

                    {selectedContractMedia.length > 0 && (
                      <div className={`rounded-lg border p-3 space-y-1.5 ${subSurface}`}>
                        <p className={`text-[11px] font-medium ${mutedText}`}>
                          Archivos adjuntos al expediente ({selectedContractMedia.length})
                        </p>
                        <MediaAttachmentGallery attachments={selectedContractMedia} />
                      </div>
                    )}

                    <form onSubmit={handleAddAddendum} className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                          value={addType}
                          onChange={(e) =>
                            setAddType(e.target.value as ContractAddendum['type'])
                          }
                          className={`px-2.5 py-2 rounded-lg border ${inputSurface}`}
                        >
                          <option value="Adenda">Adenda</option>
                          <option value="Renovación">Renovación</option>
                          <option value="Habilitación">Habilitación</option>
                          <option value="Observación Legal">Observación Legal</option>
                        </select>
                        <input
                          type="text"
                          value={addSummary}
                          onChange={(e) => setAddSummary(e.target.value)}
                          placeholder="Detalle de adenda, actualización salarial o habilitación..."
                          className={`sm:col-span-3 px-3 py-2 rounded-lg border ${inputSurface}`}
                        />
                      </div>

                      <MediaAttachmentUploader
                        isDark={isDark}
                        compact
                        label="Adjuntar Foto de Firma, Contrato Escaneado, Video o GIF"
                        attachments={addMedia}
                        onChange={setAddMedia}
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                        >
                          Registrar Adenda en Expediente
                        </button>
                      </div>
                    </form>

                    {selectedContract.history.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                        {selectedContract.history.map((h) => (
                          <div
                            key={h.id}
                            className={`rounded-lg border p-2.5 flex flex-col gap-1 ${subSurface}`}
                          >
                            <div className={`flex items-center justify-between text-[11px] ${mutedText}`}>
                              <span className="font-semibold text-rose-500">{h.type}</span>
                              <span className="font-mono tabular-nums">
                                {h.dateISO} · {h.authorName}
                              </span>
                            </div>
                            <p>{h.summary}</p>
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
                  Seleccioná un contrato de la lista para ver su expediente completo.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PIPELINE DE FICHAJES */}
      {activeTab === 'fichajes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={`text-xs ${mutedText}`}>
              Seguimiento completo de negociaciones, revisiones médicas, CTI/TMS y conversión directa a contrato activo.
            </p>
            <button
              type="button"
              onClick={openCreateTransfer}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Operación de Mercado</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {TRANSFER_STAGES.map((stage) => {
              const items = store.transfers.filter((t) => t.stage === stage);
              const stageIdx = TRANSFER_STAGES.indexOf(stage);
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
                      Sin operaciones en esta etapa
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {items.map((t) => {
                        const tMedia = getEntityMedia(t.id);
                        return (
                          <div
                            key={t.id}
                            className={`rounded-xl border p-3 space-y-2 text-xs ${subSurface}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className={`text-[10px] font-mono ${mutedText}`}>
                                  {t.code} · {t.direction} · {t.priority}
                                </p>
                                <p className="font-semibold text-sm truncate">
                                  {t.playerName}
                                </p>
                                <p className={`text-[11px] ${mutedText}`}>
                                  {t.position} ({t.birthYear}) · {t.originClub}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => openEditTransfer(t)}
                                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                                title="Editar fichaje"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                              <span>
                                Pase: {formatMoney(t.operationFee, t.currency)}
                              </span>
                              <span>
                                Oferta: {formatMoney(t.salaryOfferMonthly, t.currency)}/m
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleTransferCheck(t.id, 'medicalPassed')
                                }
                                className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer ${
                                  t.medicalPassed
                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                                    : `${subSurface} ${mutedText}`
                                }`}
                              >
                                {t.medicalPassed ? '✓ Revisión Médica' : 'Pend. Médico'}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleTransferCheck(t.id, 'tmsCleared')
                                }
                                className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer ${
                                  t.tmsCleared
                                    ? 'border-sky-500/40 bg-sky-500/10 text-sky-400'
                                    : `${subSurface} ${mutedText}`
                                }`}
                              >
                                {t.tmsCleared ? '✓ TMS / Pase OK' : 'Pend. TMS'}
                              </button>
                            </div>

                            {t.notes && (
                              <p className={`text-[11px] ${mutedText}`}>{t.notes}</p>
                            )}

                            {tMedia.length > 0 && (
                              <MediaAttachmentGallery attachments={tMedia} compact />
                            )}

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/5">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={stageIdx === 0}
                                  onClick={() => handleMoveTransferStage(t.id, -1)}
                                  className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-30 ${subSurface}`}
                                  title="Etapa anterior"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={stageIdx === TRANSFER_STAGES.length - 1}
                                  onClick={() => handleMoveTransferStage(t.id, 1)}
                                  className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-30 ${subSurface}`}
                                  title="Avanzar etapa"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {(t.stage === 'Firma & Habilitación' ||
                                t.stage === 'Revisión Médica') && (
                                <button
                                  type="button"
                                  onClick={() => handleConvertTransferToContract(t)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Activar Contrato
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

      {/* TAB 3: VENCIMIENTOS & RENOVACIONES */}
      {activeTab === 'vencimientos' && (
        <div className="space-y-4 text-xs">
          {(
            [
              {
                title: 'Atención Inmediata (Vencidos o ≤ 30 días)',
                items: expiringBuckets.urgent,
                accent: 'text-red-500',
              },
              {
                title: 'Ventana de Negociación (31 a 90 días)',
                items: expiringBuckets.soon,
                accent: 'text-amber-500',
              },
              {
                title: 'Contratos Estables (> 90 días)',
                items: expiringBuckets.safe,
                accent: 'text-emerald-500',
              },
            ] as const
          ).map((bucket) => (
            <div
              key={bucket.title}
              className={`p-4 space-y-3 ${cardSurface}`}
              style={{
                '--neon-accent':
                  bucket.accent === 'text-red-500'
                    ? '#C83246'
                    : bucket.accent === 'text-amber-500'
                    ? '#C68A32'
                    : '#2E8B6D',
              } as React.CSSProperties}
            >
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-semibold flex items-center gap-2 ${bucket.accent}`}>
                  <AlertTriangle className="w-4 h-4" />
                  <span>{bucket.title}</span>
                </h3>
                <span className="font-mono font-bold tabular-nums">
                  {bucket.items.length} contratos
                </span>
              </div>

              {bucket.items.length === 0 ? (
                <p className={mutedText}>Sin contratos en esta franja de vencimiento.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b border-slate-200 dark:border-white/10 ${subSurface}`}>
                        <th className="py-2 px-3">Código / Persona</th>
                        <th className="py-2 px-3">Tipo / Categoría</th>
                        <th className="py-2 px-3 text-right">Mensual</th>
                        <th className="py-2 px-3 text-right">Vencimiento</th>
                        <th className="py-2 px-3 text-right">Acciones Rápidas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/5 tabular-nums">
                      {bucket.items.map((c) => {
                        const d = daysUntilDate(c.endDateISO);
                        return (
                          <tr key={c.id}>
                            <td className="py-2.5 px-3">
                              <p className="font-semibold">{c.personName}</p>
                              <p className={`text-[11px] font-mono ${mutedText}`}>{c.code}</p>
                            </td>
                            <td className="py-2.5 px-3">
                              <p>{c.contractType}</p>
                              <p className={`text-[11px] ${mutedText}`}>{c.category}</p>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatMoney(c.monthlyCompensation, c.currency)}
                            </td>
                            <td className={`py-2.5 px-3 text-right font-mono ${bucket.accent}`}>
                              {c.endDateISO} ({d < 0 ? `${Math.abs(d)}d atrás` : `${d}d`})
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleQuickUpdateStatus(c.id, 'En Renovación')}
                                  className={`px-2.5 py-1 rounded-lg border cursor-pointer whitespace-nowrap ${subSurface}`}
                                >
                                  Mesa Renovación
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickRenew(c, 12)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  +12 Meses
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
          ))}
        </div>
      )}

      {/* TAB 4: SIMULADOR SALARIAL & TOPE */}
      {activeTab === 'simulador' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div
            className={`lg:col-span-6 p-5 space-y-4 ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <div>
              <h3 className="text-base font-display font-bold">
                Simulador de Impacto Económico y Tope Salarial
              </h3>
              <p className={mutedText}>
                Evaluá si un nuevo contrato o fichaje respeta el presupuesto mensual de la institución.
              </p>
            </div>

            <div className={`rounded-xl border p-3.5 space-y-2 ${subSurface}`}>
              <div className="flex items-center justify-between">
                <label className="font-semibold">Tope Mensual Institucional (USD)</label>
                <span className="font-mono font-bold text-rose-500 tabular-nums">
                  USD {store.monthlyBudgetCapUsd.toLocaleString('es-AR')}
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={120000}
                step={1000}
                value={store.monthlyBudgetCapUsd}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    monthlyBudgetCapUsd: Number(e.target.value),
                  }))
                }
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block mb-1 ${mutedText}`}>Salario Mensual Propuesto (USD)</label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={simMonthlySalary}
                  onChange={(e) => setSimMonthlySalary(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Prima / Cargo Pase (USD)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={simSigningBonus}
                  onChange={(e) => setSimSigningBonus(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Duración (Meses)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={simMonths}
                  onChange={(e) => setSimMonths(Math.max(1, Number(e.target.value)))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Comisión Representante (%)</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={simAgentPct}
                  onChange={(e) => setSimAgentPct(Math.max(0, Number(e.target.value)))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Cláusula de Salida Sugerida (USD)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={simReleaseClause}
                  onChange={(e) => setSimReleaseClause(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
            </div>
          </div>

          <div
            className={`lg:col-span-6 p-5 space-y-4 ${cardSurface}`}
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold">Resultado Proyectado</h3>
              <span
                className={`font-semibold ${
                  simulationStats.fitsBudget ? 'text-emerald-500' : 'text-red-500'
                }`}
              >
                {simulationStats.fitsBudget
                  ? 'Aprobado dentro del Tope'
                  : 'Excede Tope Salarial'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className={`rounded-xl border p-3.5 ${subSurface}`}>
                <p className={mutedText}>Masa Salarial Actual</p>
                <p className="text-lg font-mono font-bold mt-0.5">
                  USD {kpis.monthlyPayrollUsd.toLocaleString('es-AR')}
                </p>
              </div>
              <div className={`rounded-xl border p-3.5 ${subSurface}`}>
                <p className={mutedText}>Nueva Masa Proyectada</p>
                <p className="text-lg font-mono font-bold mt-0.5 text-rose-500">
                  USD {simulationStats.projectedMonthlyTotal.toLocaleString('es-AR')}
                </p>
              </div>
              <div className={`rounded-xl border p-3.5 ${subSurface}`}>
                <p className={mutedText}>Compromiso Total Contrato</p>
                <p className="text-lg font-mono font-bold mt-0.5">
                  USD{' '}
                  {(
                    simulationStats.totalProposedMonthsCost +
                    simulationStats.agentCommission
                  ).toLocaleString('es-AR')}
                </p>
                <p className={`text-[10px] ${mutedText}`}>
                  Incluye comisión USD {simulationStats.agentCommission.toLocaleString('es-AR')}
                </p>
              </div>
              <div className={`rounded-xl border p-3.5 ${subSurface}`}>
                <p className={mutedText}>Margen Disponible</p>
                <p
                  className={`text-lg font-mono font-bold mt-0.5 ${
                    simulationStats.headroomUsd >= 0 ? 'text-emerald-500' : 'text-red-500'
                  }`}
                >
                  USD {simulationStats.headroomUsd.toLocaleString('es-AR')}
                </p>
                <p className={`text-[10px] ${mutedText}`}>
                  Costo mensual amortizado: USD{' '}
                  {simulationStats.amortizedMonthlyCost.toLocaleString('es-AR')}
                </p>
              </div>
            </div>

            <div className={`rounded-xl border p-3.5 space-y-2 ${subSurface}`}>
              <div className="flex justify-between text-[11px] tabular-nums">
                <span>Uso del Presupuesto (sin fichajes en curso)</span>
                <span className="font-mono font-semibold">
                  {Math.round(
                    (simulationStats.projectedMonthlyTotal /
                      Math.max(1, store.monthlyBudgetCapUsd)) *
                      100
                  )}
                  %
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    simulationStats.fitsBudget ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (simulationStats.projectedMonthlyTotal /
                          Math.max(1, store.monthlyBudgetCapUsd)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
              <p className={`text-[11px] ${mutedText}`}>
                Fichajes en negociación o médica suman USD{' '}
                {simulationStats.pendingTransfersMonthlyUsd.toLocaleString('es-AR')}/mes adicionales
                (Proyección combinada: USD{' '}
                {simulationStats.projectedWithTransfers.toLocaleString('es-AR')}/mes). Cláusula sugerida:
                USD {simReleaseClause.toLocaleString('es-AR')}.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ANALÍTICA CONTRACTUAL */}
      {activeTab === 'analitica' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div
            className={`p-5 space-y-3 ${cardSurface}`}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold">
              Masa Salarial Mensual por Tipo de Vínculo (USD)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={payrollByTypeChart}>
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
                    dataKey="mensualUsd"
                    name="USD / mes"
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
            <h3 className="text-sm font-semibold">
              Embudo de Operaciones de Mercado por Etapa
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={transferStageChart}>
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
                  <Bar
                    dataKey="operaciones"
                    name="Operaciones"
                    fill="#3B7DDD"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVO / EDITAR CONTRATO */}
      {contractModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setContractModalOpen(false)}
        >
          <form
            onSubmit={handleSaveContract}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 text-xs shadow-2xl ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">EXPEDIENTE CONTRACTUAL</p>
                <h2 className="text-lg font-display font-bold">
                  {editingContractId ? 'Editar Contrato' : 'Registrar Nuevo Contrato'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setContractModalOpen(false)}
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
                  value={ctName}
                  onChange={(e) => setCtName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>DNI / Pasaporte</label>
                <input
                  type="text"
                  value={ctDni}
                  onChange={(e) => setCtDni(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Posición o Cargo</label>
                <input
                  type="text"
                  value={ctRole}
                  onChange={(e) => setCtRole(e.target.value)}
                  placeholder="Ej: Delantero / DT"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Disciplina</label>
                <input
                  type="text"
                  value={ctDiscipline}
                  onChange={(e) => setCtDiscipline(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría / Plantel</label>
                <input
                  type="text"
                  value={ctCategory}
                  onChange={(e) => setCtCategory(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Tipo de Contrato</label>
                <select
                  value={ctType}
                  onChange={(e) => setCtType(e.target.value as ContractType)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {CONTRACT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Estado</label>
                <select
                  value={ctStatus}
                  onChange={(e) => setCtStatus(e.target.value as ContractStatus)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {CONTRACT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Código Pase / COMET / TMS</label>
                <input
                  type="text"
                  value={ctPassCode}
                  onChange={(e) => setCtPassCode(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Inicio Vigencia</label>
                <input
                  type="date"
                  value={ctStart}
                  onChange={(e) => setCtStart(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Vencimiento</label>
                <input
                  type="date"
                  value={ctEnd}
                  onChange={(e) => setCtEnd(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Moneda</label>
                <select
                  value={ctCurrency}
                  onChange={(e) => setCtCurrency(e.target.value as ContractCurrency)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                >
                  <option value="USD">USD</option>
                  <option value="ARS">ARS</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Compensación Mensual</label>
                <input
                  type="number"
                  min={0}
                  value={ctSalary}
                  onChange={(e) => setCtSalary(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Prima de Firma</label>
                <input
                  type="number"
                  min={0}
                  value={ctSigningBonus}
                  onChange={(e) => setCtSigningBonus(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Cláusula de Rescisión</label>
                <input
                  type="number"
                  min={0}
                  value={ctReleaseClause}
                  onChange={(e) => setCtReleaseClause(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Representante / Tutor</label>
                <input
                  type="text"
                  value={ctAgentName}
                  onChange={(e) => setCtAgentName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Teléfono Representante</label>
                <input
                  type="text"
                  value={ctAgentPhone}
                  onChange={(e) => setCtAgentPhone(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ctAutoRenew}
                    onChange={(e) => setCtAutoRenew(e.target.checked)}
                    className="accent-rose-500"
                  />
                  <span>Cláusula renovación automática</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ctMedicalOk}
                    onChange={(e) => setCtMedicalOk(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Apto médico verificado</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ctLegalSigned}
                    onChange={(e) => setCtLegalSigned(e.target.checked)}
                    className="accent-sky-500"
                  />
                  <span>Firma legal / escribanía</span>
                </label>
              </div>

              <div className="sm:col-span-3">
                <label className={`block mb-1 ${mutedText}`}>Cláusulas Especiales / Notas</label>
                <textarea
                  rows={2}
                  value={ctNotes}
                  onChange={(e) => setCtNotes(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto de Firma, Documento Escaneado, Video de Presentación o GIF"
              attachments={ctMedia}
              onChange={setCtMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setContractModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {editingContractId ? 'Guardar Cambios' : 'Registrar Contrato'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NUEVO / EDITAR FICHAJE */}
      {transferModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTransferModalOpen(false)}
        >
          <form
            onSubmit={handleSaveTransfer}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 text-xs shadow-2xl ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-sky-400">MERCADO &amp; FICHAJES</p>
                <h2 className="text-lg font-display font-bold">
                  {editingTransferId ? 'Editar Operación de Fichaje' : 'Nueva Operación de Fichaje'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Nombre del Jugador/a *</label>
                <input
                  type="text"
                  required
                  value={trName}
                  onChange={(e) => setTrName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Año Nacimiento</label>
                <input
                  type="number"
                  min={1985}
                  max={2015}
                  value={trBirthYear}
                  onChange={(e) => setTrBirthYear(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Posición</label>
                <input
                  type="text"
                  value={trPosition}
                  onChange={(e) => setTrPosition(e.target.value)}
                  placeholder="Ej: Marcador Central"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Club Origen / Destino</label>
                <input
                  type="text"
                  value={trOriginClub}
                  onChange={(e) => setTrOriginClub(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría Destino</label>
                <input
                  type="text"
                  value={trTargetCat}
                  onChange={(e) => setTrTargetCat(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Tipo Operación</label>
                <select
                  value={trDirection}
                  onChange={(e) => setTrDirection(e.target.value as TransferDirection)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {TRANSFER_DIRECTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Etapa</label>
                <select
                  value={trStage}
                  onChange={(e) => setTrStage(e.target.value as TransferStage)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {TRANSFER_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Prioridad</label>
                <select
                  value={trPriority}
                  onChange={(e) => setTrPriority(e.target.value as TransferPriority)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {TRANSFER_PRIORITIES.map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Moneda</label>
                <select
                  value={trCurrency}
                  onChange={(e) => setTrCurrency(e.target.value as ContractCurrency)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                >
                  <option value="USD">USD</option>
                  <option value="ARS">ARS</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Monto Pase / Cargo</label>
                <input
                  type="number"
                  min={0}
                  value={trFee}
                  onChange={(e) => setTrFee(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Oferta Salarial Mensual</label>
                <input
                  type="number"
                  min={0}
                  value={trSalaryOffer}
                  onChange={(e) => setTrSalaryOffer(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Años de Vínculo</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={trYears}
                  onChange={(e) => setTrYears(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Ventana / Mercado</label>
                <input
                  type="text"
                  value={trWindow}
                  onChange={(e) => setTrWindow(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Fecha Límite Cierre</label>
                <input
                  type="date"
                  value={trDeadline}
                  onChange={(e) => setTrDeadline(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Intermediario / Agente</label>
                <input
                  type="text"
                  value={trAgent}
                  onChange={(e) => setTrAgent(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trMedical}
                    onChange={(e) => setTrMedical(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Revisión médica aprobada</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trTms}
                    onChange={(e) => setTrTms(e.target.checked)}
                    className="accent-sky-500"
                  />
                  <span>TMS / Libre deuda habilitado</span>
                </label>
              </div>

              <div className="sm:col-span-3">
                <label className={`block mb-1 ${mutedText}`}>Condiciones y Notas de Negociación</label>
                <textarea
                  rows={2}
                  value={trNotes}
                  onChange={(e) => setTrNotes(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video Highlights o GIF de Presentación / Fichaje"
              attachments={trMedia}
              onChange={setTrMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {editingTransferId ? 'Guardar Operación' : 'Crear Operación'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
