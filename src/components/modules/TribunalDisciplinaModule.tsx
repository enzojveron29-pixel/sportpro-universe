import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Gavel,
  Minus,
  Plus,
  Printer,
  QrCode,
  Scale,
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
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { toLocalDateISO } from '../../lib/calendarUtils';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  CASE_STATUSES,
  CardAccumulationRecord,
  CaseStatus,
  DisciplinaStoreState,
  DisciplineCase,
  INFRACTION_TYPES,
  InfractionType,
  REGULATION_ARTICLES,
  SANCTIONED_ROLES,
  SanctionedRole,
  buildSeedDisciplinaStore,
  exportDisciplinaCSV,
  getRemainingMatches,
  getSuggestedArticle,
} from '../../lib/disciplinaUtils';

type DisciplinaTab = 'cases' | 'cards' | 'appeals' | 'analytics';

function formatMoneyARS(amount: number, currency = 'ARS$'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${currency} ${safe.toLocaleString('es-AR')}`;
}

export const TribunalDisciplinaModule: React.FC = () => {
  const {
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
  const storageKey = `sportpro_disciplina_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());
  const { disciplines, categories } = useUnifiedCategoryRegistry(activeInstitution.id);

  const hydrateStore = (raw: string | null): DisciplinaStoreState => {
    const seed = buildSeedDisciplinaStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<DisciplinaStoreState>;
      if (parsed && Array.isArray(parsed.cases) && Array.isArray(parsed.cardLedger)) {
        return {
          cases: parsed.cases,
          cardLedger: parsed.cardLedger,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<DisciplinaStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedDisciplinaStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedDisciplinaStore(activeInstitution.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage quota
    }
  }, [storageKey, store]);

  const [activeTab, setActiveTab] = useState<DisciplinaTab>('cases');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(() => store.cases[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | CaseStatus>('Todos');
  const [infractionFilter, setInfractionFilter] = useState<'Todas' | InfractionType>('Todas');
  const [toastMsg, setToastMsg] = useState('');
  const [caseMedia, setCaseMedia] = useState<MediaAttachment[]>([]);

  // Card ledger add form
  const [showAddCardPlayer, setShowAddCardPlayer] = useState(false);
  const [cardPersonPick, setCardPersonPick] = useState('');
  const [cardPlayerName, setCardPlayerName] = useState('');
  const [cardCategory, setCardCategory] = useState('Primera');
  const [cardDiscipline, setCardDiscipline] = useState(disciplines[0]?.name || 'Fútbol');
  const [cardYellowInit, setCardYellowInit] = useState(1);
  const [cardThreshold, setCardThreshold] = useState(5);

  // Printable official resolution modal
  const [printCase, setPrintCase] = useState<DisciplineCase | null>(null);

  // Create / Edit case modal
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [caseForm, setCaseForm] = useState<{
    editingId: string | null;
    pickPersonId: string;
    personName: string;
    dni: string;
    role: SanctionedRole;
    category: string;
    discipline: string;
    infraction: InfractionType;
    articleRef: string;
    matchContext: string;
    incidentDateISO: string;
    resolutionDateISO: string;
    hearingDateISO: string;
    status: CaseStatus;
    totalMatches: number;
    servedMatches: number;
    fineAmount: number;
    finePaid: boolean;
    refereeReport: string;
    defenseStatement: string;
    tribunalResolution: string;
  }>({
    editingId: null,
    pickPersonId: '',
    personName: '',
    dni: '',
    role: 'Jugador / Deportista',
    category: 'Primera',
    discipline: disciplines[0]?.name || 'Fútbol',
    infraction: 'Roja Directa — Juego Brusco',
    articleRef: 'ART. 201',
    matchContext: '',
    incidentDateISO: todayISO,
    resolutionDateISO: todayISO,
    hearingDateISO: '',
    status: 'En Instrucción',
    totalMatches: 2,
    servedMatches: 0,
    fineAmount: 15000,
    finePaid: false,
    refereeReport: '',
    defenseStatement: '',
    tribunalResolution: '',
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

  const selectedCase = useMemo(() => {
    return store.cases.find((c) => c.id === selectedCaseId) || store.cases[0] || null;
  }, [store.cases, selectedCaseId]);

  useEffect(() => {
    if (!selectedCase) {
      setCaseMedia([]);
      return;
    }
    setCaseMedia(getEntityMedia(selectedCase.id));
  }, [selectedCase?.id]);

  useEffect(() => {
    if (!selectedCase && store.cases.length > 0) {
      setSelectedCaseId(store.cases[0].id);
    }
  }, [selectedCase, store.cases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.cases.filter((c) => {
      if (statusFilter !== 'Todos' && c.status !== statusFilter) return false;
      if (infractionFilter !== 'Todas' && c.infraction !== infractionFilter) return false;
      if (!q) return true;
      return (
        c.personName.toLowerCase().includes(q) ||
        c.expedienteCode.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.matchContext.toLowerCase().includes(q) ||
        c.articleRef.toLowerCase().includes(q)
      );
    });
  }, [store.cases, searchQuery, statusFilter, infractionFilter]);

  const appealQueue = useMemo(() => {
    return store.cases.filter(
      (c) => c.status === 'En Instrucción' || c.status === 'En Apelación'
    );
  }, [store.cases]);

  const kpis = useMemo(() => {
    const activeCases = store.cases.filter(
      (c) => c.status !== 'Cumplida / Habilitado' && c.status !== 'Anulada'
    ).length;
    const currentlySuspended = store.cases.filter(
      (c) =>
        (c.status === 'Cumpliendo Sanción' || c.status === 'Resolución Dictada') &&
        getRemainingMatches(c) > 0
    ).length;
    const atLimitPlayers = store.cardLedger.filter(
      (r) => r.autoSuspended || r.yellowCards >= r.thresholdLimit - 1
    ).length;
    const totalFines = store.cases.reduce((acc, c) => acc + (c.fineAmount || 0), 0);
    const paidFines = store.cases
      .filter((c) => c.finePaid)
      .reduce((acc, c) => acc + (c.fineAmount || 0), 0);
    const pendingFines = Math.max(0, totalFines - paidFines);
    return { activeCases, currentlySuspended, atLimitPlayers, totalFines, paidFines, pendingFines };
  }, [store.cases, store.cardLedger]);

  const analyticsByInfraction = useMemo(() => {
    const map = new Map<string, { name: string; expedientes: number; fechas: number; multasK: number }>();
    store.cases.forEach((c) => {
      const shortName = c.infraction.split('—')[0].trim();
      const prev = map.get(shortName) || {
        name: shortName,
        expedientes: 0,
        fechas: 0,
        multasK: 0,
      };
      prev.expedientes += 1;
      prev.fechas += c.totalMatches;
      prev.multasK += Math.round((c.fineAmount || 0) / 1000);
      map.set(shortName, prev);
    });
    return Array.from(map.values());
  }, [store.cases]);

  const analyticsByStatus = useMemo(() => {
    return CASE_STATUSES.map((st) => ({
      name: st.replace(' / Habilitado', ''),
      cantidad: store.cases.filter((c) => c.status === st).length,
    })).filter((r) => r.cantidad > 0);
  }, [store.cases]);

  const openNewCaseModal = (presetInfraction?: InfractionType) => {
    const inf = presetInfraction || 'Roja Directa — Juego Brusco';
    const art = getSuggestedArticle(inf);
    setCaseForm({
      editingId: null,
      pickPersonId: '',
      personName: '',
      dni: '',
      role: inf === 'Expulsión Cuerpo Técnico' ? 'Director Técnico' : 'Jugador / Deportista',
      category: categories[0]?.name || 'Primera',
      discipline: disciplines[0]?.name || 'Fútbol',
      infraction: inf,
      articleRef: art.code,
      matchContext: '',
      incidentDateISO: todayISO,
      resolutionDateISO: todayISO,
      hearingDateISO: '',
      status: 'En Instrucción',
      totalMatches: art.minMatches,
      servedMatches: 0,
      fineAmount: art.suggestedFine,
      finePaid: art.suggestedFine === 0,
      refereeReport: '',
      defenseStatement: '',
      tribunalResolution: '',
    });
    setShowCaseModal(true);
  };

  const openEditCaseModal = (c: DisciplineCase) => {
    setCaseForm({
      editingId: c.id,
      pickPersonId: '',
      personName: c.personName,
      dni: c.dni,
      role: c.role,
      category: c.category,
      discipline: c.discipline,
      infraction: c.infraction,
      articleRef: c.articleRef,
      matchContext: c.matchContext,
      incidentDateISO: c.incidentDateISO,
      resolutionDateISO: c.resolutionDateISO,
      hearingDateISO: c.hearingDateISO || '',
      status: c.status,
      totalMatches: c.totalMatches,
      servedMatches: c.servedMatches,
      fineAmount: c.fineAmount,
      finePaid: c.finePaid,
      refereeReport: c.refereeReport,
      defenseStatement: c.defenseStatement,
      tribunalResolution: c.tribunalResolution,
    });
    setShowCaseModal(true);
  };

  const handleSaveCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseForm.personName.trim()) return;

    const cleanServed = Math.max(0, Math.min(caseForm.totalMatches, caseForm.servedMatches));
    const autoDoneStatus: CaseStatus =
      cleanServed >= caseForm.totalMatches &&
      caseForm.totalMatches > 0 &&
      caseForm.status !== 'Anulada' &&
      caseForm.status !== 'En Apelación'
        ? 'Cumplida / Habilitado'
        : caseForm.status;

    if (caseForm.editingId) {
      setStore((prev) => ({
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === caseForm.editingId
            ? {
                ...c,
                personName: caseForm.personName.trim(),
                dni: caseForm.dni.trim() || 'S/D',
                role: caseForm.role,
                category: caseForm.category,
                discipline: caseForm.discipline,
                infraction: caseForm.infraction,
                articleRef: caseForm.articleRef.trim() || 'ART. S/N',
                matchContext: caseForm.matchContext.trim() || 'Jornada Oficial',
                incidentDateISO: caseForm.incidentDateISO,
                resolutionDateISO: caseForm.resolutionDateISO,
                hearingDateISO: caseForm.hearingDateISO || undefined,
                status: autoDoneStatus,
                totalMatches: Math.max(0, caseForm.totalMatches),
                servedMatches: cleanServed,
                fineAmount: Math.max(0, caseForm.fineAmount),
                finePaid: caseForm.finePaid,
                refereeReport: caseForm.refereeReport.trim(),
                defenseStatement: caseForm.defenseStatement.trim(),
                tribunalResolution: caseForm.tribunalResolution.trim(),
                updatedAtISO: todayISO,
              }
            : c
        ),
      }));
      void logAudit(
        'Actualización Expediente Disciplinario',
        `${caseForm.personName.trim()} (${autoDoneStatus})`,
        'warning'
      );
      showToast('Expediente actualizado.');
    } else {
      const nextCode = `EXP-${todayISO.slice(0, 4)}-${String(store.cases.length + 17).padStart(3, '0')}`;
      const newCase: DisciplineCase = {
        id: `disc_${Date.now()}`,
        expedienteCode: nextCode,
        personName: caseForm.personName.trim(),
        dni: caseForm.dni.trim() || 'S/D',
        role: caseForm.role,
        category: caseForm.category,
        discipline: caseForm.discipline,
        infraction: caseForm.infraction,
        articleRef: caseForm.articleRef.trim() || 'ART. S/N',
        matchContext: caseForm.matchContext.trim() || 'Jornada Oficial',
        incidentDateISO: caseForm.incidentDateISO,
        resolutionDateISO: caseForm.resolutionDateISO,
        hearingDateISO: caseForm.hearingDateISO || undefined,
        status: autoDoneStatus,
        totalMatches: Math.max(0, caseForm.totalMatches),
        servedMatches: cleanServed,
        fineAmount: Math.max(0, caseForm.fineAmount),
        finePaid: caseForm.finePaid,
        refereeReport: caseForm.refereeReport.trim() || 'Informe arbitral adjunto en mesa de entrada.',
        defenseStatement: caseForm.defenseStatement.trim() || 'Pendiente de descargo.',
        tribunalResolution:
          caseForm.tribunalResolution.trim() ||
          `Sanción de ${caseForm.totalMatches} fecha(s) conforme ${caseForm.articleRef}.`,
        updatedAtISO: todayISO,
      };
      setStore((prev) => ({
        ...prev,
        cases: [newCase, ...prev.cases],
      }));
      setSelectedCaseId(newCase.id);

      void createModuleItem({
        moduleId: 'tribunal_disciplina',
        areaId: 'area_competicion',
        title: `${newCase.expedienteCode} · ${newCase.personName}`,
        subtitle: `${newCase.infraction} (${newCase.articleRef}) · ${newCase.servedMatches}/${newCase.totalMatches} fechas`,
        category: newCase.category,
        status: newCase.status === 'Cumplida / Habilitado' ? 'Habilitado' : 'Suspendido',
        metricValue: `${newCase.servedMatches}/${newCase.totalMatches} fechas`,
      });
      void logAudit(
        'Nuevo Expediente Tribunal',
        `${newCase.expedienteCode} — ${newCase.personName} (${newCase.totalMatches} fechas)`,
        'warning'
      );
      addNotification({
        title: `Tribunal: ${newCase.expedienteCode}`,
        body: `Expediente abierto a ${newCase.personName} (${newCase.infraction}).`,
        level: 'warning',
        moduleId: 'tribunal_disciplina',
      });
      showToast(`Expediente ${newCase.expedienteCode} registrado.`);
    }
    setShowCaseModal(false);
  };

  const handleStepMatches = (c: DisciplineCase, delta: number) => {
    const nextServed = Math.max(0, Math.min(c.totalMatches, c.servedMatches + delta));
    const isNowCompleted = nextServed >= c.totalMatches && c.totalMatches > 0;
    const nextStatus: CaseStatus =
      c.status === 'Anulada'
        ? 'Anulada'
        : isNowCompleted
        ? 'Cumplida / Habilitado'
        : 'Cumpliendo Sanción';

    setStore((prev) => ({
      ...prev,
      cases: prev.cases.map((item) =>
        item.id === c.id
          ? {
              ...item,
              servedMatches: nextServed,
              status: nextStatus,
              updatedAtISO: todayISO,
            }
          : item
      ),
    }));

    if (isNowCompleted) {
      addNotification({
        title: `Habilitación Automática: ${c.personName}`,
        body: `${c.expedienteCode} cumplió las ${c.totalMatches} fechas de sanción.`,
        level: 'info',
        moduleId: 'tribunal_disciplina',
      });
      showToast(`${c.personName} cumplió la sanción y quedó habilitado.`);
    } else {
      showToast(`Cómputo actualizado: ${nextServed}/${c.totalMatches} fechas.`);
    }
  };

  const handleUpdateCaseField = <K extends keyof DisciplineCase>(
    caseId: string,
    field: K,
    value: DisciplineCase[K]
  ) => {
    setStore((prev) => ({
      ...prev,
      cases: prev.cases.map((item) =>
        item.id === caseId ? { ...item, [field]: value, updatedAtISO: todayISO } : item
      ),
    }));
  };

  const handleDeleteCase = (c: DisciplineCase) => {
    requestDoubleConfirm({
      title: 'Eliminar Expediente Disciplinario',
      description: `Se eliminará permanentemente el expediente ${c.expedienteCode} de ${c.personName}. Esta acción queda auditada.`,
      confirmLabel: 'Eliminar Expediente',
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          cases: prev.cases.filter((item) => item.id !== c.id),
        }));
        void logAudit('Eliminación Expediente', `${c.expedienteCode} · ${c.personName}`, 'critical');
        showToast(`Expediente ${c.expedienteCode} eliminado.`);
      },
    });
  };

  const handleCardDelta = (rec: CardAccumulationRecord, type: 'yellow' | 'red', delta: number) => {
    setStore((prev) => ({
      ...prev,
      cardLedger: prev.cardLedger.map((r) => {
        if (r.id !== rec.id) return r;
        const yellowCards =
          type === 'yellow' ? Math.max(0, r.yellowCards + delta) : r.yellowCards;
        const redCards = type === 'red' ? Math.max(0, r.redCards + delta) : r.redCards;
        const autoSuspended = yellowCards >= r.thresholdLimit || redCards > 0;
        return {
          ...r,
          yellowCards,
          redCards,
          autoSuspended,
          lastMatchISO: todayISO,
        };
      }),
    }));
    showToast(`Tarjetas de ${rec.playerName} actualizadas.`);
  };

  const handleResetCards = (rec: CardAccumulationRecord) => {
    setStore((prev) => ({
      ...prev,
      cardLedger: prev.cardLedger.map((r) =>
        r.id === rec.id
          ? { ...r, yellowCards: 0, redCards: 0, autoSuspended: false, lastMatchISO: todayISO }
          : r
      ),
    }));
    showToast(`Acumulador de ${rec.playerName} reiniciado.`);
  };

  const handleCreateCaseFromCard = (rec: CardAccumulationRecord) => {
    const inf: InfractionType =
      rec.redCards > 0 ? 'Roja Directa — Juego Brusco' : 'Acumulación 5 Amarillas';
    const art = getSuggestedArticle(inf);
    const nextCode = `EXP-${todayISO.slice(0, 4)}-${String(store.cases.length + 17).padStart(3, '0')}`;
    const newCase: DisciplineCase = {
      id: `disc_${Date.now()}`,
      expedienteCode: nextCode,
      personName: rec.playerName,
      dni: 'S/D',
      role: 'Jugador / Deportista',
      category: rec.category,
      discipline: rec.discipline,
      infraction: inf,
      articleRef: art.code,
      matchContext: `Cómputo automático de tarjetas (${rec.lastMatchISO})`,
      incidentDateISO: todayISO,
      resolutionDateISO: todayISO,
      status: 'Cumpliendo Sanción',
      totalMatches: art.minMatches,
      servedMatches: 0,
      fineAmount: art.suggestedFine,
      finePaid: art.suggestedFine === 0,
      refereeReport: `Acumulación registrada: ${rec.yellowCards} amarillas / ${rec.redCards} rojas.`,
      defenseStatement: 'Cómputo automático de planilla oficial.',
      tribunalResolution: `Suspensión automática de ${art.minMatches} fecha(s) conforme ${art.code}.`,
      updatedAtISO: todayISO,
    };
    setStore((prev) => ({
      ...prev,
      cases: [newCase, ...prev.cases],
    }));
    setSelectedCaseId(newCase.id);
    setActiveTab('cases');
    void createModuleItem({
      moduleId: 'tribunal_disciplina',
      areaId: 'area_competicion',
      title: `${newCase.expedienteCode} · ${newCase.personName}`,
      subtitle: `${newCase.infraction} (${newCase.articleRef})`,
      category: newCase.category,
      status: 'Suspendido',
      metricValue: `0/${newCase.totalMatches} fechas`,
    });
    showToast(`Expediente ${nextCode} generado desde planilla de tarjetas.`);
  };

  const handleAddCardPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardPlayerName.trim()) return;
    const nextRec: CardAccumulationRecord = {
      id: `crd_${Date.now()}`,
      playerName: cardPlayerName.trim(),
      category: cardCategory,
      discipline: cardDiscipline,
      yellowCards: Math.max(0, cardYellowInit),
      redCards: 0,
      thresholdLimit: Math.max(1, cardThreshold),
      lastMatchISO: todayISO,
      autoSuspended: cardYellowInit >= cardThreshold,
    };
    setStore((prev) => ({
      ...prev,
      cardLedger: [nextRec, ...prev.cardLedger],
    }));
    setCardPlayerName('');
    setCardPersonPick('');
    setShowAddCardPlayer(false);
    showToast(`${nextRec.playerName} incorporado al control de tarjetas.`);
  };

  const cardSurface = 'sp-neon-card';
  const inputClass = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none transition-colors'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none transition-colors';

  const statusBadge = (st: CaseStatus) => {
    switch (st) {
      case 'Cumplida / Habilitado':
        return 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30';
      case 'Cumpliendo Sanción':
      case 'Resolución Dictada':
        return 'bg-rose-500/15 text-rose-500 border-rose-500/30';
      case 'En Apelación':
        return 'bg-amber-500/15 text-amber-500 border-amber-500/30';
      case 'En Instrucción':
        return 'bg-sky-500/15 text-sky-500 border-sky-500/30';
      default:
        return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <CrimsonSectionBanner
        title="Tribunal de Disciplina & Habilitaciones"
        subtitle="Expedientes sancionatorios, cómputo automático de fechas, acumulación de tarjetas, apelaciones y fallos imprimibles."
        icon={<Gavel className="w-5 h-5" />}
        helpId="tribunal_disciplina"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportDisciplinaCSV(filteredCases, currency)}
                className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="tribunal_disciplina.btn_csv" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => openNewCaseModal()}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 transition-colors text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Expediente</span>
              </button>
              <HelpInfoButton helpId="tribunal_disciplina.btn_nuevo" size="xs" />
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
          label="Expedientes Activos"
          value={kpis.activeCases}
          subtitle={`De ${store.cases.length} expedientes registrados en temporada`}
          accentColor="#C83246"
          visualKey="disciplina tribunal"
          indexSeed={0}
          helpId="tribunal_disciplina.kpi_expedientes"
          icon={<Scale className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Sancionados Vigentes"
          value={kpis.currentlySuspended}
          subtitle="Inhabilitados para la próxima fecha oficial"
          subtitleAccent={kpis.currentlySuspended > 0}
          accentColor="#C96846"
          visualKey="sancion"
          indexSeed={1}
          helpId="tribunal_disciplina.kpi_sancionados"
          icon={<ShieldAlert className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Apercibidos / Al Límite"
          value={kpis.atLimitPlayers}
          subtitle="En capilla o suspendidos por acumulación"
          accentColor="#C68A32"
          visualKey="alerta tarjetas"
          indexSeed={2}
          helpId="tribunal_disciplina.kpi_apercibidos"
          icon={<AlertTriangle className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Multas & Resoluciones"
          value={formatMoneyARS(kpis.totalFines, currency)}
          subtitle={`Cobrado: ${formatMoneyARS(kpis.paidFines, currency)} · Pend: ${formatMoneyARS(kpis.pendingFines, currency)}`}
          accentColor="#2E8B6D"
          visualKey="caja"
          indexSeed={3}
          helpId="tribunal_disciplina.kpi_multas"
          icon={<FileSpreadsheet className="w-4 h-4" />}
        />
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-2">
        {[
          { id: 'cases' as const, label: 'Expedientes & Sanciones', icon: Gavel, count: store.cases.length },
          { id: 'cards' as const, label: 'Control de Tarjetas & Habilitaciones', icon: ShieldCheck, count: store.cardLedger.length },
          { id: 'appeals' as const, label: 'Audiencias & Apelaciones', icon: Scale, count: appealQueue.length },
          { id: 'analytics' as const, label: 'Reglamento & Estadísticas', icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <div key={t.id} className="inline-flex items-center gap-0.5">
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
              <HelpInfoButton helpId={`tribunal_disciplina.tab_${t.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: CASES & SANCTIONS */}
      {activeTab === 'cases' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left list */}
          <div className={`lg:col-span-5 p-4 rounded-2xl border ${cardSurface} space-y-3`}>
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por expediente, jugador, categoría o artículo..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputClass}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'Todos' | CaseStatus)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputClass}`}
                >
                  <option value="Todos">Todos los estados</option>
                  {CASE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={infractionFilter}
                  onChange={(e) =>
                    setInfractionFilter(e.target.value as 'Todas' | InfractionType)
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputClass}`}
                >
                  <option value="Todas">Todas las infracciones</option>
                  {INFRACTION_TYPES.map((inf) => (
                    <option key={inf} value={inf}>
                      {inf}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
              {filteredCases.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-white/10 rounded-xl">
                  No se encontraron expedientes con los filtros actuales.
                </div>
              )}

              {filteredCases.map((c) => {
                const isSelected = selectedCase?.id === c.id;
                const rem = getRemainingMatches(c);
                const pct =
                  c.totalMatches > 0
                    ? Math.min(100, Math.round((c.servedMatches / c.totalMatches) * 100))
                    : 100;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCaseId(c.id)}
                    style={{ '--neon-accent': isSelected ? '#C83246' : rem === 0 ? '#2E8B6D' : '#C96846' } as React.CSSProperties}
                    className={`w-full text-left p-3.5 sp-neon-card transition cursor-pointer ${
                      isSelected ? 'ring-2 ring-rose-500/70' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-rose-500">
                            {c.expedienteCode}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {c.articleRef}
                          </span>
                        </div>
                        <p className="text-sm font-bold mt-0.5">{c.personName}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {c.category} · {c.role} · {c.infraction}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${statusBadge(
                          c.status
                        )}`}
                      >
                        {c.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span>
                        Cumplidas: {c.servedMatches}/{c.totalMatches} fechas
                      </span>
                      <span className={rem > 0 ? 'text-rose-500 font-semibold' : 'text-emerald-500 font-semibold'}>
                        {rem > 0 ? `Restan ${rem}` : 'Habilitado'}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          rem === 0 ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Inspector 360 */}
          <div className={`lg:col-span-7 p-5 rounded-2xl border ${cardSurface}`}>
            {!selectedCase ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-xs">
                <Gavel className="w-8 h-8 mb-2 opacity-40" />
                <span>Selecciona o crea un expediente disciplinario para inspeccionar su resolución.</span>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 font-mono text-xs font-bold">
                        {selectedCase.expedienteCode}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[11px]">
                        {selectedCase.articleRef}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        Incidente: {selectedCase.incidentDateISO}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold mt-1.5">{selectedCase.personName}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      DNI {selectedCase.dni} · {selectedCase.role} · {selectedCase.discipline} ({selectedCase.category}) ·{' '}
                      {selectedCase.matchContext}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPrintCase(selectedCase)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Fallo Oficial</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: selectedCase.expedienteCode,
                          type: 'athlete',
                          institutionId: activeInstitution.id,
                          targetId: selectedCase.id,
                          title: `${selectedCase.expedienteCode} · ${selectedCase.personName}`,
                          subtitle: `${selectedCase.status} — ${selectedCase.servedMatches}/${selectedCase.totalMatches} fechas`,
                          metadata: {
                            Artículo: selectedCase.articleRef,
                            Infracción: selectedCase.infraction,
                            Categoría: selectedCase.category,
                            Habilitación:
                              getRemainingMatches(selectedCase) === 0
                                ? 'Habilitado'
                                : `Restan ${getRemainingMatches(selectedCase)} fechas`,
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
                      onClick={() => openEditCaseModal(selectedCase)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCase(selectedCase)}
                      className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Eliminar expediente"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Status + Interactive Match Counter + Fine */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Estado Procesal
                    </label>
                    <select
                      value={selectedCase.status}
                      onChange={(e) =>
                        handleUpdateCaseField(selectedCase.id, 'status', e.target.value as CaseStatus)
                      }
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${inputClass}`}
                    >
                      {CASE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <span>Cómputo de Fechas</span>
                      <span className="font-mono text-slate-900 dark:text-white">
                        {selectedCase.servedMatches}/{selectedCase.totalMatches}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStepMatches(selectedCase, -1)}
                        disabled={selectedCase.servedMatches <= 0}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-mono disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <Minus className="w-3 h-3" />
                        <span>1</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepMatches(selectedCase, 1)}
                        disabled={selectedCase.servedMatches >= selectedCase.totalMatches}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>1 Fecha Cumplida</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <span>Multa Administrativa</span>
                      <span
                        className={`font-mono ${
                          selectedCase.finePaid ? 'text-emerald-500' : 'text-amber-500'
                        }`}
                      >
                        {selectedCase.finePaid ? 'Saldada' : 'Pendiente'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold font-mono tabular-nums">
                        {formatMoneyARS(selectedCase.fineAmount, currency)}
                      </span>
                      {selectedCase.fineAmount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdateCaseField(
                              selectedCase.id,
                              'finePaid',
                              !selectedCase.finePaid
                            );
                            showToast(
                              selectedCase.finePaid
                                ? 'Multa marcada como pendiente.'
                                : 'Multa registrada como pagada.'
                            );
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            selectedCase.finePaid
                              ? 'border border-slate-200 dark:border-white/10 text-slate-500'
                              : 'bg-emerald-500 text-white'
                          }`}
                        >
                          {selectedCase.finePaid ? 'Revertir' : 'Marcar Pagada'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Reports & Resolution */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Informe Arbitral / Planilla
                    </label>
                    <textarea
                      rows={3}
                      value={selectedCase.refereeReport}
                      onChange={(e) =>
                        handleUpdateCaseField(selectedCase.id, 'refereeReport', e.target.value)
                      }
                      className={`w-full p-2.5 rounded-lg border text-xs ${inputClass}`}
                    />
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Descargo del Imputado / Club
                    </label>
                    <textarea
                      rows={3}
                      value={selectedCase.defenseStatement}
                      onChange={(e) =>
                        handleUpdateCaseField(selectedCase.id, 'defenseStatement', e.target.value)
                      }
                      className={`w-full p-2.5 rounded-lg border text-xs ${inputClass}`}
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5 text-xs">
                  <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Resolución del Tribunal de Disciplina
                  </label>
                  <textarea
                    rows={2}
                    value={selectedCase.tribunalResolution}
                    onChange={(e) =>
                      handleUpdateCaseField(selectedCase.id, 'tribunalResolution', e.target.value)
                    }
                    className={`w-full p-2.5 rounded-lg border text-xs ${inputClass}`}
                  />
                </div>

                {/* Media Attachments */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      Pruebas Audiovisuales, Planillas y Actas Adjuntas
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {caseMedia.length} archivos
                    </span>
                  </div>
                  <MediaAttachmentUploader
                    attachments={caseMedia}
                    isDark={isDark}
                    onChange={(list) => {
                      saveEntityMedia(selectedCase.id, list);
                      setCaseMedia(list);
                    }}
                  />
                  <MediaAttachmentGallery attachments={caseMedia} entityId={selectedCase.id} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CARD ACCUMULATION LEDGER */}
      {activeTab === 'cards' && (
        <div className={`p-5 rounded-2xl border ${cardSurface} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">
                Control de Tarjetas Acumuladas & Suspensiones Automáticas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monitoreo de amonestaciones en tiempo real. Al alcanzar el límite reglamentario se habilita apertura automática de expediente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddCardPlayer((v) => !v)}
              className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Incorporar Deportista</span>
            </button>
          </div>

          {showAddCardPlayer && (
            <form
              onSubmit={handleAddCardPlayer}
              className="p-4 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs"
            >
              <select
                value={cardPersonPick}
                onChange={(e) => {
                  const id = e.target.value;
                  setCardPersonPick(id);
                  const found = directoryPeople.find((p) => p.id === id);
                  if (found) {
                    setCardPlayerName(found.title);
                    if (found.category) setCardCategory(found.category);
                  }
                }}
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputClass}`}
              >
                <option value="">Elegir del padrón Personas...</option>
                {directoryPeople.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} {p.category ? `(${p.category})` : ''}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={cardPlayerName}
                onChange={(e) => setCardPlayerName(e.target.value)}
                placeholder="Nombre y Apellido"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputClass}`}
              />
              <input
                type="text"
                value={cardCategory}
                onChange={(e) => setCardCategory(e.target.value)}
                placeholder="Categoría"
                className={`px-3 py-2 rounded-lg border ${inputClass}`}
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={cardYellowInit}
                  onChange={(e) => setCardYellowInit(Number(e.target.value))}
                  title="Amarillas iniciales"
                  className={`w-16 px-2 py-2 rounded-lg border font-mono ${inputClass}`}
                />
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={cardThreshold}
                  onChange={(e) => setCardThreshold(Number(e.target.value))}
                  title="Tope amarillas"
                  className={`w-16 px-2 py-2 rounded-lg border font-mono ${inputClass}`}
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-emerald-500 text-white font-semibold cursor-pointer"
                >
                  Agregar
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Deportista</th>
                  <th className="py-2.5 px-3">Categoría / Disciplina</th>
                  <th className="py-2.5 px-3">Amarillas</th>
                  <th className="py-2.5 px-3">Rojas</th>
                  <th className="py-2.5 px-3">Estado Habilitación</th>
                  <th className="py-2.5 px-3 text-right">Acciones Rápidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {store.cardLedger.map((rec) => {
                  const atLimit = !rec.autoSuspended && rec.yellowCards >= rec.thresholdLimit - 1;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-3 font-semibold">{rec.playerName}</td>
                      <td className="py-3 px-3 text-slate-500">
                        {rec.category} · {rec.discipline}
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-2 font-mono tabular-nums">
                          <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-500 font-bold">
                            {rec.yellowCards}/{rec.thresholdLimit}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCardDelta(rec, 'yellow', 1)}
                            className="px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 hover:bg-amber-500/15 text-[11px] cursor-pointer"
                          >
                            +1 TA
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-2 font-mono tabular-nums">
                          <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 font-bold">
                            {rec.redCards}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCardDelta(rec, 'red', 1)}
                            className="px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 hover:bg-rose-500/15 text-[11px] cursor-pointer"
                          >
                            +1 TR
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {rec.autoSuspended ? (
                          <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 border border-rose-500/30 font-semibold text-[11px]">
                            Auto-Suspendido
                          </span>
                        ) : atLimit ? (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30 font-semibold text-[11px]">
                            Al Límite (En Capilla)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-semibold text-[11px]">
                            Habilitado
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {rec.autoSuspended && (
                            <button
                              type="button"
                              onClick={() => handleCreateCaseFromCard(rec)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Abrir Expediente
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleResetCards(rec)}
                            className="px-2 py-1 rounded-lg border border-slate-200 dark:border-white/10 text-[11px] hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                          >
                            Reiniciar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setStore((prev) => ({
                                ...prev,
                                cardLedger: prev.cardLedger.filter((item) => item.id !== rec.id),
                              }))
                            }
                            className="p-1 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: HEARINGS & APPEALS */}
      {activeTab === 'appeals' && (
        <div className="space-y-3">
          {appealQueue.length === 0 ? (
            <div className={`p-8 rounded-2xl border ${cardSurface} text-center text-xs text-slate-500`}>
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                Sin audiencias ni apelaciones pendientes
              </p>
              <p className="mt-1">
                Todos los expedientes en instrucción o revisión ya cuentan con resolución firme.
              </p>
            </div>
          ) : (
            appealQueue.map((c) => (
              <div
                key={c.id}
                className={`p-5 rounded-2xl border ${cardSurface} flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-rose-500">
                      {c.expedienteCode}
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadge(c.status)}`}>
                      {c.status}
                    </span>
                    <span className="text-xs font-mono text-slate-500">{c.articleRef}</span>
                  </div>
                  <h4 className="text-base font-bold">
                    {c.personName} · {c.category}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {c.infraction} · Descargo: {c.defenseStatement}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <label className="flex items-center gap-1.5 text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Fecha Audiencia:</span>
                      <input
                        type="date"
                        value={c.hearingDateISO || todayISO}
                        onChange={(e) =>
                          handleUpdateCaseField(c.id, 'hearingDateISO', e.target.value)
                        }
                        className={`px-2 py-1 rounded-lg border font-mono text-xs ${inputClass}`}
                      />
                    </label>
                    <span className="font-mono font-semibold">
                      Sanción actual: {c.totalMatches} fecha(s)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextTotal = Math.max(1, c.totalMatches - 1);
                      setStore((prev) => ({
                        ...prev,
                        cases: prev.cases.map((item) =>
                          item.id === c.id
                            ? {
                                ...item,
                                totalMatches: nextTotal,
                                status:
                                  item.servedMatches >= nextTotal
                                    ? 'Cumplida / Habilitado'
                                    : 'Resolución Dictada',
                                tribunalResolution: `Reducción de pena por apelación aceptada: ${nextTotal} fecha(s).`,
                                updatedAtISO: todayISO,
                              }
                            : item
                        ),
                      }));
                      showToast(`Sanción reducida a ${nextTotal} fecha(s).`);
                    }}
                    className="px-3 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs font-semibold cursor-pointer"
                  >
                    Reducir -1 Fecha
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleUpdateCaseField(c.id, 'status', 'Cumpliendo Sanción');
                      showToast(`Fallo ratificado para ${c.expedienteCode}.`);
                    }}
                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
                  >
                    Ratificar Fallo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleUpdateCaseField(c.id, 'status', 'Anulada');
                      showToast(`Sanción anulada y ${c.personName} habilitado.`);
                    }}
                    className="px-3 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs font-semibold cursor-pointer"
                  >
                    Habilitar / Anular
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: REGULATION & ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`p-5 rounded-2xl border ${cardSurface}`}>
              <h3 className="text-sm font-bold mb-3">
                Expedientes & Fechas por Tipo de Infracción
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsByInfraction}>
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
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="expedientes" name="Expedientes" fill="#C83246" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="fechas" name="Fechas Totales" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`p-5 rounded-2xl border ${cardSurface}`}>
              <h3 className="text-sm font-bold mb-3">Distribución por Estado Procesal</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsByStatus}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="cantidad" name="Casos" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border ${cardSurface} space-y-3`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-rose-500" />
                <h3 className="text-sm font-bold">Baremo Oficial & Artículos Reglamentarios</h3>
              </div>
              <span className="text-[11px] text-slate-500">
                Selecciona un artículo para abrir un expediente precargado
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2 px-3">Artículo</th>
                    <th className="py-2 px-3">Infracción</th>
                    <th className="py-2 px-3">Escala (Fechas)</th>
                    <th className="py-2 px-3">Multa Base</th>
                    <th className="py-2 px-3">Criterio</th>
                    <th className="py-2 px-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  {REGULATION_ARTICLES.map((art) => (
                    <tr key={art.code} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3 font-mono font-bold text-rose-500">{art.code}</td>
                      <td className="py-2.5 px-3 font-semibold">{art.infraction}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        {art.minMatches === art.maxMatches
                          ? `${art.minMatches} fecha`
                          : `${art.minMatches} a ${art.maxMatches} fechas`}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        {formatMoneyARS(art.suggestedFine, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-md">{art.summary}</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openNewCaseModal(art.infraction)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-semibold cursor-pointer"
                        >
                          Aplicar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {showCaseModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCase}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-2xl border ${cardSurface} space-y-4 text-xs`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-base font-bold">
                {caseForm.editingId ? 'Editar Expediente Disciplinario' : 'Nuevo Expediente del Tribunal'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCaseModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!caseForm.editingId && directoryPeople.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Vincular desde Padrón de Personas (opcional)
                </label>
                <select
                  value={caseForm.pickPersonId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const found = directoryPeople.find((p) => p.id === id);
                    setCaseForm((prev) => ({
                      ...prev,
                      pickPersonId: id,
                      personName: found ? found.title : prev.personName,
                      category: found?.category || prev.category,
                    }));
                  }}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                >
                  <option value="">Carga manual o seleccionar persona...</option>
                  {directoryPeople.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} {p.category ? `· ${p.category}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Nombre Completo del Sancionado *
                </label>
                <input
                  type="text"
                  required
                  value={caseForm.personName}
                  onChange={(e) => setCaseForm((p) => ({ ...p, personName: e.target.value }))}
                  placeholder="Ej. Nicolás Aguirre"
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">DNI</label>
                <input
                  type="text"
                  value={caseForm.dni}
                  onChange={(e) => setCaseForm((p) => ({ ...p, dni: e.target.value }))}
                  placeholder="44901233"
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Rol</label>
                <select
                  value={caseForm.role}
                  onChange={(e) =>
                    setCaseForm((p) => ({ ...p, role: e.target.value as SanctionedRole }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                >
                  {SANCTIONED_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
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
                  value={caseForm.discipline}
                  onChange={(e) => setCaseForm((p) => ({ ...p, discipline: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Categoría
                </label>
                <input
                  type="text"
                  value={caseForm.category}
                  onChange={(e) => setCaseForm((p) => ({ ...p, category: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Infracción Tipificada
                </label>
                <select
                  value={caseForm.infraction}
                  onChange={(e) => {
                    const inf = e.target.value as InfractionType;
                    const art = getSuggestedArticle(inf);
                    setCaseForm((p) => ({
                      ...p,
                      infraction: inf,
                      articleRef: p.editingId ? p.articleRef : art.code,
                      totalMatches: p.editingId ? p.totalMatches : art.minMatches,
                      fineAmount: p.editingId ? p.fineAmount : art.suggestedFine,
                    }));
                  }}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                >
                  {INFRACTION_TYPES.map((inf) => (
                    <option key={inf} value={inf}>
                      {inf}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Artículo
                </label>
                <input
                  type="text"
                  value={caseForm.articleRef}
                  onChange={(e) => setCaseForm((p) => ({ ...p, articleRef: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Partido / Jornada del Incidente
                </label>
                <input
                  type="text"
                  value={caseForm.matchContext}
                  onChange={(e) => setCaseForm((p) => ({ ...p, matchContext: e.target.value }))}
                  placeholder="Ej. Fecha 15 vs Atlético Norte"
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Fecha Incidente
                </label>
                <input
                  type="date"
                  value={caseForm.incidentDateISO}
                  onChange={(e) =>
                    setCaseForm((p) => ({ ...p, incidentDateISO: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Estado</label>
                <select
                  value={caseForm.status}
                  onChange={(e) =>
                    setCaseForm((p) => ({ ...p, status: e.target.value as CaseStatus }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                >
                  {CASE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Fechas Sanción
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={caseForm.totalMatches}
                  onChange={(e) =>
                    setCaseForm((p) => ({ ...p, totalMatches: Number(e.target.value) }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Fechas Cumplidas
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={caseForm.servedMatches}
                  onChange={(e) =>
                    setCaseForm((p) => ({ ...p, servedMatches: Number(e.target.value) }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Multa ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={caseForm.fineAmount}
                  onChange={(e) =>
                    setCaseForm((p) => ({ ...p, fineAmount: Number(e.target.value) }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Informe Arbitral
                </label>
                <textarea
                  rows={2}
                  value={caseForm.refereeReport}
                  onChange={(e) => setCaseForm((p) => ({ ...p, refereeReport: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Resolución / Fallo
                </label>
                <textarea
                  rows={2}
                  value={caseForm.tribunalResolution}
                  onChange={(e) =>
                    setCaseForm((p) => ({ ...p, tribunalResolution: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputClass}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setShowCaseModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {caseForm.editingId ? 'Guardar Cambios' : 'Registrar Expediente'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PRINTABLE OFFICIAL RESOLUTION MODAL */}
      {printCase && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white text-slate-900 rounded-2xl p-6 sm:p-8 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-slate-500">
                  {activeInstitution.name} · Tribunal de Disciplina Deportiva
                </p>
                <h3 className="text-xl font-bold mt-1">
                  Cédula Oficial de Resolución — {printCase.expedienteCode}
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
                  onClick={() => setPrintCase(null)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block">Sancionado:</span>
                <strong>{printCase.personName}</strong> (DNI {printCase.dni})
              </div>
              <div>
                <span className="text-slate-500 block">Rol / Categoría:</span>
                <strong>
                  {printCase.role} · {printCase.discipline} ({printCase.category})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Infracción & Artículo:</span>
                <strong>
                  {printCase.infraction} ({printCase.articleRef})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Encuentro / Fecha:</span>
                <strong>
                  {printCase.matchContext} ({printCase.incidentDateISO})
                </strong>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <p className="font-bold uppercase text-[11px] text-slate-500">
                  1. Visto el Informe Arbitral:
                </p>
                <p className="mt-0.5 text-slate-700">{printCase.refereeReport}</p>
              </div>
              <div>
                <p className="font-bold uppercase text-[11px] text-slate-500">
                  2. Descargo Presentado:
                </p>
                <p className="mt-0.5 text-slate-700">{printCase.defenseStatement}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200">
                <p className="font-bold uppercase text-[11px] text-slate-500">
                  3. Parte Resolutiva:
                </p>
                <p className="mt-1 font-semibold text-slate-900">{printCase.tribunalResolution}</p>
                <p className="mt-2 font-mono text-[11px]">
                  Estado: {printCase.status} · Cómputo: {printCase.servedMatches}/{printCase.totalMatches} fechas ·
                  Multa: {formatMoneyARS(printCase.fineAmount, currency)} ({printCase.finePaid ? 'Pagada' : 'Pendiente'})
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 font-mono">
              <span>Emitido: {todayISO}</span>
              <span>Firma Secretaría Tribunal de Disciplina</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
