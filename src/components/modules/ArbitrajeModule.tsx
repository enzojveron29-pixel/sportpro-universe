import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Star,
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
import { CrimsonSectionBanner, NeonArenaCard, NeonKpiCard, resolveSportCardVisual } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { addDaysToISO, toLocalDateISO } from '../../lib/calendarUtils';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  ArbitrajeStoreState,
  DESIGNATION_STATUSES,
  DesignationMember,
  DesignationStatus,
  FeeTariffRule,
  OFFICIAL_LICENSES,
  OFFICIAL_ROLES,
  OfficialLicense,
  OfficialRole,
  RefereeDesignation,
  RefereeOfficial,
  buildSeedArbitrajeStore,
  exportArbitrajeCSV,
  formatMoneyARB,
  getDesignationAvgRating,
  getDesignationPaidFee,
  getDesignationTotalFee,
} from '../../lib/arbitrajeUtils';

type ArbitrajeTab = 'designations' | 'roster' | 'fees' | 'analytics';

export const ArbitrajeModule: React.FC = () => {
  const {
    theme,
    activeInstitution,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currency = activeInstitution.currency || 'ARS$';
  const storageKey = `sportpro_arbitraje_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());
  const { disciplines, categories } = useUnifiedCategoryRegistry(activeInstitution.id);

  const hydrateStore = (raw: string | null): ArbitrajeStoreState => {
    const seed = buildSeedArbitrajeStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<ArbitrajeStoreState>;
      if (parsed && Array.isArray(parsed.designations) && Array.isArray(parsed.officials)) {
        return {
          officials: parsed.officials,
          designations: parsed.designations,
          tariffs:
            Array.isArray(parsed.tariffs) && parsed.tariffs.length > 0
              ? parsed.tariffs
              : seed.tariffs,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<ArbitrajeStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedArbitrajeStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedArbitrajeStore(activeInstitution.id));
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

  const [activeTab, setActiveTab] = useState<ArbitrajeTab>('designations');
  const [selectedDesId, setSelectedDesId] = useState<string>(
    () => store.designations[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | DesignationStatus>('Todos');
  const [toastMsg, setToastMsg] = useState('');
  const [desMedia, setDesMedia] = useState<MediaAttachment[]>([]);

  // Add crew member inline form
  const [pickOfficialId, setPickOfficialId] = useState('');
  const [crewName, setCrewName] = useState('');
  const [crewRole, setCrewRole] = useState<OfficialRole>('Árbitro Asistente 2');
  const [crewFee, setCrewFee] = useState(26000);
  const [crewTravel, setCrewTravel] = useState(4000);

  // Add Official form (Tab 2)
  const [showOfficialForm, setShowOfficialForm] = useState(false);
  const [offName, setOffName] = useState('');
  const [offDni, setOffDni] = useState('');
  const [offPhone, setOffPhone] = useState('');
  const [offRole, setOffRole] = useState<OfficialRole>('Árbitro Principal');
  const [offLicense, setOffLicense] = useState<OfficialLicense>('Federación Regional');
  const [offAlias, setOffAlias] = useState('');
  const [offBaseFee, setOffBaseFee] = useState(40000);

  // Add Tariff form (Tab 3)
  const [tarCategory, setTarCategory] = useState('Primera División');
  const [tarRole, setTarRole] = useState<OfficialRole>('Árbitro Principal');
  const [tarFee, setTarFee] = useState(42000);
  const [tarTravel, setTarTravel] = useState(6500);
  const [feeFilter, setFeeFilter] = useState<'pendientes' | 'todos'>('pendientes');

  // New / Edit Designation Modal
  const [showDesModal, setShowDesModal] = useState(false);
  const [desForm, setDesForm] = useState<{
    editingId: string | null;
    matchTitle: string;
    competition: string;
    category: string;
    discipline: string;
    dateISO: string;
    timeStr: string;
    venue: string;
    status: DesignationStatus;
    mainOfficialId: string;
  }>({
    editingId: null,
    matchTitle: '',
    competition: 'Torneo Oficial Apertura',
    category: categories[0]?.name || 'Primera',
    discipline: disciplines[0]?.name || 'Fútbol',
    dateISO: addDaysToISO(todayISO, 3),
    timeStr: '16:00',
    venue: 'Estadio Central',
    status: 'Programado',
    mainOfficialId: store.officials[0]?.id || '',
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  const filteredDesignations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.designations
      .filter((d) => {
        if (statusFilter !== 'Todos' && d.status !== statusFilter) return false;
        if (q) {
          const hit =
            d.matchTitle.toLowerCase().includes(q) ||
            d.code.toLowerCase().includes(q) ||
            d.venue.toLowerCase().includes(q) ||
            d.competition.toLowerCase().includes(q) ||
            d.crew.some((m) => m.name.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [store.designations, statusFilter, searchQuery]);

  const selectedDes = useMemo(
    () =>
      store.designations.find((d) => d.id === selectedDesId) ||
      filteredDesignations[0] ||
      store.designations[0] ||
      null,
    [store.designations, selectedDesId, filteredDesignations]
  );

  useEffect(() => {
    if (selectedDes) {
      setDesMedia(getEntityMedia(`arbitraje_${selectedDes.id}`));
    }
  }, [selectedDes?.id]);

  const kpis = useMemo(() => {
    const activeOfficials = store.officials.filter((o) => o.active).length;
    const confirmedCount = store.designations.filter(
      (d) => d.status === 'Confirmado' || d.status === 'En Cancha' || d.status === 'Liquidado'
    ).length;
    const totalFees = store.designations.reduce((acc, d) => acc + getDesignationTotalFee(d), 0);
    const paidFees = store.designations.reduce((acc, d) => acc + getDesignationPaidFee(d), 0);
    const pendingFees = Math.max(0, totalFees - paidFees);
    const avgScore =
      store.designations.length > 0
        ? (
            store.designations.reduce((acc, d) => acc + getDesignationAvgRating(d), 0) /
            store.designations.length
          ).toFixed(1)
        : '5.0';

    return {
      activeOfficials,
      totalOfficials: store.officials.length,
      totalDesignations: store.designations.length,
      confirmedCount,
      totalFees,
      paidFees,
      pendingFees,
      avgScore,
    };
  }, [store.officials, store.designations]);

  const updateDesignation = (id: string, updater: (d: RefereeDesignation) => RefereeDesignation) => {
    setStore((prev) => ({
      ...prev,
      designations: prev.designations.map((d) =>
        d.id === id ? { ...updater(d), updatedAtISO: todayISO } : d
      ),
    }));
  };

  const handleSaveDesignationModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desForm.matchTitle.trim()) return;

    if (desForm.editingId) {
      updateDesignation(desForm.editingId, (prev) => ({
        ...prev,
        matchTitle: desForm.matchTitle.trim(),
        competition: desForm.competition.trim(),
        category: desForm.category,
        discipline: desForm.discipline,
        dateISO: desForm.dateISO,
        timeStr: desForm.timeStr,
        venue: desForm.venue.trim(),
        status: desForm.status,
      }));
      logAudit('Edición Designación Arbitral', 'arbitraje_oficiales', desForm.matchTitle.trim());
      showToast('Designación arbitral actualizada.');
      setShowDesModal(false);
      return;
    }

    const picked = store.officials.find((o) => o.id === desForm.mainOfficialId);
    const initialCrew: DesignationMember[] = picked
      ? [
          {
            id: `cm_${Date.now()}`,
            officialId: picked.id,
            name: picked.fullName,
            role: picked.primaryRole,
            confirmed: false,
            feeAmount: picked.baseFee,
            travelAllowance: 5000,
            paid: false,
          },
        ]
      : [];

    const newDes: RefereeDesignation = {
      id: `des_${Date.now()}`,
      code: `DES-${new Date().getFullYear()}-${String(store.designations.length + 1).padStart(2, '0')}`,
      matchTitle: desForm.matchTitle.trim(),
      competition: desForm.competition.trim() || 'Torneo Institucional',
      category: desForm.category,
      discipline: desForm.discipline,
      dateISO: desForm.dateISO,
      timeStr: desForm.timeStr,
      venue: desForm.venue.trim() || 'Estadio Central',
      status: desForm.status,
      crew: initialCrew,
      ratingTechnical: 4.5,
      ratingDiscipline: 4.5,
      ratingPunctuality: 5.0,
      evaluationNotes: '',
      incidentReport: '',
      updatedAtISO: todayISO,
    };

    setStore((prev) => ({
      ...prev,
      designations: [newDes, ...prev.designations],
    }));
    setSelectedDesId(newDes.id);
    setShowDesModal(false);

    await createModuleItem({
      moduleId: 'arbitraje_oficiales',
      areaId: 'area_competicion',
      title: `${picked ? picked.fullName : 'Terna'} — ${newDes.matchTitle}`,
      subtitle: `${newDes.dateISO} ${newDes.timeStr} · ${newDes.venue}`,
      category: newDes.discipline,
      status: newDes.status,
      metricValue: formatMoneyARB(getDesignationTotalFee(newDes), currency),
      dateStr: newDes.dateISO,
    });
    addNotification({
      title: 'Designación arbitral creada',
      body: `${newDes.matchTitle} (${newDes.dateISO})`,
      level: 'info',
      moduleId: 'arbitraje_oficiales',
    });
    showToast('Designación registrada y sincronizada.');
  };

  const handleAddCrewMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDes || !crewName.trim()) return;
    const member: DesignationMember = {
      id: `cm_${Date.now()}`,
      officialId: pickOfficialId || undefined,
      name: crewName.trim(),
      role: crewRole,
      confirmed: false,
      feeAmount: Math.max(0, Number(crewFee) || 0),
      travelAllowance: Math.max(0, Number(crewTravel) || 0),
      paid: false,
    };
    updateDesignation(selectedDes.id, (prev) => ({
      ...prev,
      crew: [...prev.crew, member],
    }));
    setCrewName('');
    setPickOfficialId('');
    showToast(`${member.name} incorporado a la terna.`);
  };

  const handleTogglePaidMember = (desId: string, memberId: string) => {
    updateDesignation(desId, (prev) => {
      const nextCrew = prev.crew.map((m) =>
        m.id === memberId ? { ...m, paid: !m.paid } : m
      );
      const allPaid = nextCrew.length > 0 && nextCrew.every((m) => m.paid);
      return {
        ...prev,
        status: allPaid ? 'Liquidado' : prev.status === 'Liquidado' ? 'Evaluado' : prev.status,
        crew: nextCrew,
      };
    });
    logAudit('Liquidación Honorario Arbitral', 'arbitraje_oficiales', `Actualización pago en ${desId}`);
  };

  const handleAddOfficial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offName.trim()) return;
    const newOff: RefereeOfficial = {
      id: `off_${Date.now()}`,
      code: `ARB-${100 + store.officials.length + 1}`,
      fullName: offName.trim(),
      dni: offDni.trim() || 'Sin DNI',
      phone: offPhone.trim() || '-',
      primaryRole: offRole,
      license: offLicense,
      discipline: disciplines[0]?.name || 'Fútbol',
      bankAlias: offAlias.trim() || '-',
      medicalValid: true,
      active: true,
      baseFee: Math.max(0, Number(offBaseFee) || 0),
      matchesOfficiated: 0,
      avgRating: 5.0,
      notes: '',
    };
    setStore((prev) => ({
      ...prev,
      officials: [newOff, ...prev.officials],
    }));
    setOffName('');
    setOffDni('');
    setOffPhone('');
    setOffAlias('');
    setShowOfficialForm(false);
    showToast(`${newOff.fullName} agregado al padrón arbitral.`);
  };

  const feeLedgerRows = useMemo(() => {
    const out: Array<{ des: RefereeDesignation; member: DesignationMember; total: number }> = [];
    for (const des of store.designations) {
      for (const member of des.crew) {
        if (feeFilter === 'pendientes' && member.paid) continue;
        out.push({
          des,
          member,
          total: (member.feeAmount || 0) + (member.travelAllowance || 0),
        });
      }
    }
    return out;
  }, [store.designations, feeFilter]);

  const financeChartData = useMemo(
    () =>
      store.designations.map((d) => ({
        name: d.code,
        Pagado: getDesignationPaidFee(d),
        Pendiente: Math.max(0, getDesignationTotalFee(d) - getDesignationPaidFee(d)),
      })),
    [store.designations]
  );

  const ratingChartData = useMemo(
    () =>
      store.officials.map((o) => ({
        name: o.fullName.split(' ')[0],
        Nota: o.avgRating,
        Partidos: o.matchesOfficiated,
      })),
    [store.officials]
  );

  const cardSurface = 'sp-neon-card';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50 border-slate-200/80 text-slate-800';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none transition-colors'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none transition-colors';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shadow-xl border border-white/10 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <CrimsonSectionBanner
        title="Arbitraje y Oficiales"
        subtitle={`${activeInstitution.name} · Designación de ternas, confirmación QR/WhatsApp, honorarios, viáticos y evaluación técnica`}
        icon={<ShieldCheck className="w-5 h-5" />}
        helpId="arbitraje_oficiales"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  exportArbitrajeCSV(store.designations, currency);
                  showToast('Planilla CSV de arbitraje exportada.');
                }}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="arbitraje_oficiales.btn_csv" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setDesForm({
                    editingId: null,
                    matchTitle: '',
                    competition: 'Torneo Oficial Apertura',
                    category: categories[0]?.name || 'Primera',
                    discipline: disciplines[0]?.name || 'Fútbol',
                    dateISO: addDaysToISO(todayISO, 3),
                    timeStr: '16:00',
                    venue: 'Estadio Central',
                    status: 'Programado',
                    mainOfficialId: store.officials[0]?.id || '',
                  });
                  setShowDesModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-white hover:bg-rose-50 transition-colors text-rose-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nueva Designación</span>
              </button>
              <HelpInfoButton helpId="arbitraje_oficiales.btn_nueva" size="xs" />
            </div>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <NeonKpiCard
          label="Oficiales Activos"
          value={kpis.activeOfficials}
          secondaryValue={`/ ${kpis.totalOfficials} en padrón`}
          subtitle="Árbitros, asistentes y planilleros"
          accentColor="#C83246"
          visualKey="arbitros"
          indexSeed={0}
          helpId="arbitraje_oficiales.kpi_oficiales"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Designaciones Confirmadas"
          value={kpis.confirmedCount}
          secondaryValue={`/ ${kpis.totalDesignations} jornadas`}
          subtitle="Ternas asignadas y verificadas"
          accentColor="#3B7DDD"
          visualKey="arbitraje partido"
          indexSeed={1}
          helpId="arbitraje_oficiales.kpi_confirmadas"
          icon={<ClipboardCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Honorarios & Viáticos"
          value={formatMoneyARB(kpis.paidFees, currency)}
          subtitle={`Pendiente: ${formatMoneyARB(kpis.pendingFees, currency)}`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="caja"
          indexSeed={2}
          helpId="arbitraje_oficiales.kpi_honorarios"
          icon={<Wallet className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Calificación Promedio"
          value={`${kpis.avgScore} / 5.0`}
          subtitle="Evaluación técnica, disciplina y puntualidad"
          accentColor="#C68A32"
          visualKey="torneo"
          indexSeed={3}
          helpId="arbitraje_oficiales.kpi_calificacion"
          icon={<Star className="w-4 h-4" />}
        />
      </div>

      {/* Tabs */}
      <div
        className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border w-fit max-w-full overflow-x-auto ${
          isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
        }`}
      >
        {(
          [
            { id: 'designations', label: 'Designaciones & Ternas' },
            { id: 'roster', label: `Padrón Oficiales (${store.officials.length})` },
            { id: 'fees', label: 'Honorarios, Viáticos & Caja' },
            { id: 'analytics', label: 'Evaluación & Analítica' },
          ] as Array<{ id: ArbitrajeTab; label: string }>
        ).map((tab) => (
          <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === tab.id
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
            <HelpInfoButton helpId={`arbitraje_oficiales.tab_${tab.id}`} size="xs" />
          </div>
        ))}
      </div>

      {/* TAB 1: DESIGNACIONES & TERNAS */}
      {activeTab === 'designations' && (
        <div className="space-y-4">
          <div className={`p-3.5 rounded-xl border grid grid-cols-1 md:grid-cols-12 gap-3 ${cardSurface}`}>
            <div className="md:col-span-8 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar partido, código, sede o árbitro asignado..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${inputCls}`}
              />
            </div>
            <div className="md:col-span-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Todos' | DesignationStatus)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
              >
                <option value="Todos">Estado: Todos</option>
                {DESIGNATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 space-y-3">
              {filteredDesignations.map((des) => {
                const active = selectedDes?.id === des.id;
                const total = getDesignationTotalFee(des);
                const confirmedCrew = des.crew.filter((m) => m.confirmed).length;
                return (
                  <button
                    key={des.id}
                    type="button"
                    onClick={() => setSelectedDesId(des.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                      active
                        ? isDark
                          ? 'bg-[#182032] border-rose-500 ring-1 ring-rose-500/40'
                          : 'bg-white border-rose-500 ring-1 ring-rose-500/30 shadow-sm'
                        : `${cardSurface} hover:border-slate-300 dark:hover:border-white/25`
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-mono tabular-nums ${mutedCls}`}>
                        {des.code} · {des.category}
                      </span>
                      <span className="font-medium text-emerald-500">{des.status}</span>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug">{des.matchTitle}</h3>
                    <p className={`text-xs ${mutedCls}`}>
                      {des.dateISO} · {des.timeStr} hs · {des.venue}
                    </p>
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums pt-1">
                      <span className={mutedCls}>
                        Terna: {confirmedCrew}/{des.crew.length} conf.
                      </span>
                      <span className="font-semibold text-emerald-500">
                        {formatMoneyARB(total, currency)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedDes && (
              <div className={`lg:col-span-8 rounded-xl border p-5 space-y-5 text-xs ${cardSurface}`}>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                  <div className="space-y-1">
                    <div className={`flex items-center gap-2 ${mutedCls}`}>
                      <span className="font-mono">{selectedDes.code}</span>
                      <span>·</span>
                      <span>{selectedDes.competition}</span>
                      <span>·</span>
                      <span>{selectedDes.category}</span>
                    </div>
                    <h2 className="text-xl font-display font-bold">{selectedDes.matchTitle}</h2>
                    <p className={mutedCls}>
                      {selectedDes.dateISO} {selectedDes.timeStr} hs · Sede: {selectedDes.venue}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedDes.status}
                      onChange={(e) =>
                        updateDesignation(selectedDes.id, (prev) => ({
                          ...prev,
                          status: e.target.value as DesignationStatus,
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg border font-medium ${inputCls}`}
                    >
                      {DESIGNATION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setDesForm({
                          editingId: selectedDes.id,
                          matchTitle: selectedDes.matchTitle,
                          competition: selectedDes.competition,
                          category: selectedDes.category,
                          discipline: selectedDes.discipline,
                          dateISO: selectedDes.dateISO,
                          timeStr: selectedDes.timeStr,
                          venue: selectedDes.venue,
                          status: selectedDes.status,
                          mainOfficialId: '',
                        });
                        setShowDesModal(true);
                      }}
                      className="p-2 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
                      title="Editar Designación"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const text = [
                          `*Citación Arbitral ${selectedDes.code}*`,
                          `${selectedDes.matchTitle} (${selectedDes.competition})`,
                          `Fecha: ${selectedDes.dateISO} ${selectedDes.timeStr} hs · ${selectedDes.venue}`,
                          `Terna: ${selectedDes.crew.map((m) => `${m.role}: ${m.name}`).join(' / ')}`,
                        ].join('\n');
                        void navigator.clipboard?.writeText(text);
                        showToast('Citación copiada para WhatsApp.');
                      }}
                      className="p-2 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
                      title="Copiar Citación WhatsApp"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: selectedDes.code,
                          type: 'athlete',
                          institutionId: activeInstitution.id,
                          targetId: selectedDes.id,
                          title: `Acreditación Arbitral · ${selectedDes.matchTitle}`,
                          subtitle: `${selectedDes.dateISO} ${selectedDes.timeStr} · ${selectedDes.venue}`,
                          metadata: {
                            Código: selectedDes.code,
                            Terna: selectedDes.crew.map((c) => c.name).join(', '),
                            Total: formatMoneyARB(getDesignationTotalFee(selectedDes), currency),
                          },
                        })
                      }
                      className="p-2 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
                      title="QR Terna Arbitral"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        requestDoubleConfirm({
                          title: 'Eliminar Designación',
                          description: `¿Confirmás eliminar la designación "${selectedDes.matchTitle}"?`,
                          confirmLabel: 'Eliminar',
                          onConfirm: () => {
                            setStore((prev) => ({
                              ...prev,
                              designations: prev.designations.filter((x) => x.id !== selectedDes.id),
                            }));
                            showToast('Designación eliminada.');
                          },
                        })
                      }
                      className="p-2 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Crew Table + Add Form */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Terna Arbitral & Oficiales de Mesa</h3>
                    <span className="font-mono tabular-nums font-semibold text-emerald-500">
                      Total Terna: {formatMoneyARB(getDesignationTotalFee(selectedDes), currency)}
                    </span>
                  </div>

                  <form
                    onSubmit={handleAddCrewMember}
                    className={`p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-6 gap-2 ${subSurface}`}
                  >
                    <select
                      value={pickOfficialId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setPickOfficialId(id);
                        const found = store.officials.find((o) => o.id === id);
                        if (found) {
                          setCrewName(found.fullName);
                          setCrewRole(found.primaryRole);
                          setCrewFee(found.baseFee);
                        }
                      }}
                      className={`sm:col-span-2 px-2.5 py-2 rounded-lg border ${inputCls}`}
                    >
                      <option value="">Seleccionar del padrón...</option>
                      {store.officials.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.fullName} ({o.primaryRole})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={crewName}
                      onChange={(e) => setCrewName(e.target.value)}
                      placeholder="Nombre oficial *"
                      className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                    />
                    <select
                      value={crewRole}
                      onChange={(e) => setCrewRole(e.target.value as OfficialRole)}
                      className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                    >
                      {OFFICIAL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={crewFee}
                      onChange={(e) => setCrewFee(Number(e.target.value))}
                      placeholder="Honorario"
                      className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                    >
                      + Asignar
                    </button>
                  </form>

                  <div className="space-y-2">
                    {selectedDes.crew.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${subSurface}`}
                      >
                        <div>
                          <p className="font-semibold text-sm">{m.name}</p>
                          <p className={mutedCls}>
                            {m.role} · Honorario: <span className="font-mono tabular-nums">{formatMoneyARB(m.feeAmount, currency)}</span> + Viático:{' '}
                            <span className="font-mono tabular-nums">{formatMoneyARB(m.travelAllowance, currency)}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateDesignation(selectedDes.id, (prev) => ({
                                ...prev,
                                crew: prev.crew.map((x) =>
                                  x.id === m.id ? { ...x, confirmed: !x.confirmed } : x
                                ),
                              }))
                            }
                            className={`px-2.5 py-1 rounded border cursor-pointer ${
                              m.confirmed
                                ? 'border-emerald-500/40 text-emerald-500'
                                : 'border-amber-500/40 text-amber-500'
                            }`}
                          >
                            {m.confirmed ? 'Confirmado' : 'Pend. Confirmar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePaidMember(selectedDes.id, m.id)}
                            className={`px-2.5 py-1 rounded border cursor-pointer font-semibold ${
                              m.paid
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                                : 'border-rose-500/40 text-rose-500'
                            }`}
                          >
                            {m.paid ? 'Liquidado' : 'Liquidar'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateDesignation(selectedDes.id, (prev) => ({
                                ...prev,
                                crew: prev.crew.filter((x) => x.id !== m.id),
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

                {/* Evaluation & Incident Report */}
                <div className={`p-4 rounded-xl border space-y-3 ${subSurface}`}>
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm">Evaluación Técnica Post-Partido & Informe</h4>
                    <span className="font-mono font-bold text-amber-500">
                      Promedio: {getDesignationAvgRating(selectedDes)} / 5.0
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="space-y-1">
                      <span className={mutedCls}>Criterio Técnico ({selectedDes.ratingTechnical}/5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={0.1}
                        value={selectedDes.ratingTechnical}
                        onChange={(e) =>
                          updateDesignation(selectedDes.id, (prev) => ({
                            ...prev,
                            ratingTechnical: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-rose-500"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedCls}>Control Disciplinario ({selectedDes.ratingDiscipline}/5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={0.1}
                        value={selectedDes.ratingDiscipline}
                        onChange={(e) =>
                          updateDesignation(selectedDes.id, (prev) => ({
                            ...prev,
                            ratingDiscipline: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-rose-500"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedCls}>Puntualidad & Protocolo ({selectedDes.ratingPunctuality}/5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={0.1}
                        value={selectedDes.ratingPunctuality}
                        onChange={(e) =>
                          updateDesignation(selectedDes.id, (prev) => ({
                            ...prev,
                            ratingPunctuality: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-rose-500"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={selectedDes.evaluationNotes}
                    onChange={(e) =>
                      updateDesignation(selectedDes.id, (prev) => ({
                        ...prev,
                        evaluationNotes: e.target.value,
                      }))
                    }
                    placeholder="Observaciones de desempeño arbitral..."
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={selectedDes.incidentReport}
                    onChange={(e) =>
                      updateDesignation(selectedDes.id, (prev) => ({
                        ...prev,
                        incidentReport: e.target.value,
                      }))
                    }
                    placeholder="Síntesis de acta / incidencias reportadas al Tribunal..."
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>

                <div className="space-y-2">
                  <MediaAttachmentUploader
                    attachments={desMedia}
                    isDark={isDark}
                    label="Planilla Escaneada / Video Arbitral"
                    onChange={(next) => {
                      setDesMedia(next);
                      saveEntityMedia(`arbitraje_${selectedDes.id}`, next);
                    }}
                  />
                  {desMedia.length > 0 && <MediaAttachmentGallery attachments={desMedia} />}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PADRÓN DE ÁRBITROS & OFICIALES */}
      {activeTab === 'roster' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-display font-bold">Padrón Oficial de Árbitros, Asistentes & Planilleros</h2>
            <button
              type="button"
              onClick={() => setShowOfficialForm((v) => !v)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{showOfficialForm ? 'Cerrar Alta' : 'Registrar Oficial'}</span>
            </button>
          </div>

          {showOfficialForm && (
            <form
              onSubmit={handleAddOfficial}
              className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-4 gap-2.5 ${cardSurface}`}
            >
              <input
                type="text"
                required
                value={offName}
                onChange={(e) => setOffName(e.target.value)}
                placeholder="Nombre completo *"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={offDni}
                onChange={(e) => setOffDni(e.target.value)}
                placeholder="DNI"
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="text"
                value={offPhone}
                onChange={(e) => setOffPhone(e.target.value)}
                placeholder="Teléfono"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <select
                value={offRole}
                onChange={(e) => setOffRole(e.target.value as OfficialRole)}
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {OFFICIAL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <select
                value={offLicense}
                onChange={(e) => setOffLicense(e.target.value as OfficialLicense)}
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {OFFICIAL_LICENSES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={offAlias}
                onChange={(e) => setOffAlias(e.target.value)}
                placeholder="Alias / CBU para pagos"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="number"
                min={0}
                value={offBaseFee}
                onChange={(e) => setOffBaseFee(Number(e.target.value))}
                placeholder={`Honorario base ${currency}`}
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Guardar en Padrón
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {store.officials.map((off, idx) => {
              const visual = resolveSportCardVisual(off.discipline || off.primaryRole, off.active ? '#2E8B6D' : '#C83246', idx);
              return (
                <NeonArenaCard
                  key={off.id}
                  compact
                  title={off.fullName}
                  subtitle={`${off.primaryRole} · DNI ${off.dni}`}
                  eyebrow={`${off.code} · ${off.license}`}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  showArrowButton={false}
                  topRightSlot={
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setStore((prev) => ({
                          ...prev,
                          officials: prev.officials.map((x) =>
                            x.id === off.id ? { ...x, active: !x.active } : x
                          ),
                        }));
                      }}
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold backdrop-blur-sm cursor-pointer ${
                        off.active
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                      }`}
                    >
                      {off.active ? 'Disponible' : 'Inactivo'}
                    </button>
                  }
                  metrics={[
                    { label: 'Nota', value: `${off.avgRating}/5` },
                    { label: 'Partidos', value: off.matchesOfficiated },
                    { label: 'Arancel', value: formatMoneyARB(off.baseFee, currency), highlight: true },
                  ]}
                  footerSlot={
                    <div className="px-3.5 py-2 border-t border-[var(--sp-border)] text-[11px] font-mono text-[var(--sp-text-soft)] truncate">
                      Alias: {off.bankAlias} · Tel: {off.phone}
                    </div>
                  }
                />
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: HONORARIOS, VIÁTICOS & CAJA */}
      {activeTab === 'fees' && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Tariff Table */}
            <div className={`lg:col-span-5 p-5 rounded-xl border space-y-4 ${cardSurface}`}>
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-rose-500" />
                <span>Tabulador de Aranceles & Viáticos</span>
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!tarCategory.trim()) return;
                  const rule: FeeTariffRule = {
                    id: `tar_${Date.now()}`,
                    categoryLabel: tarCategory.trim(),
                    role: tarRole,
                    baseFee: Math.max(0, Number(tarFee) || 0),
                    travelAllowance: Math.max(0, Number(tarTravel) || 0),
                  };
                  setStore((prev) => ({ ...prev, tariffs: [rule, ...prev.tariffs] }));
                  showToast('Arancel agregado al tabulador.');
                }}
                className={`p-3 rounded-xl border grid grid-cols-2 gap-2 ${subSurface}`}
              >
                <input
                  type="text"
                  value={tarCategory}
                  onChange={(e) => setTarCategory(e.target.value)}
                  placeholder="Categoría"
                  className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                />
                <select
                  value={tarRole}
                  onChange={(e) => setTarRole(e.target.value as OfficialRole)}
                  className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
                >
                  {OFFICIAL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={tarFee}
                  onChange={(e) => setTarFee(Number(e.target.value))}
                  placeholder="Base"
                  className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    value={tarTravel}
                    onChange={(e) => setTarTravel(Number(e.target.value))}
                    placeholder="Viático"
                    className={`w-full px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {store.tariffs.map((t) => (
                  <div key={t.id} className={`p-3 rounded-xl border flex items-center justify-between ${subSurface}`}>
                    <div>
                      <p className="font-semibold">{t.categoryLabel}</p>
                      <p className={mutedCls}>{t.role}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="font-semibold">{formatMoneyARB(t.baseFee, currency)}</p>
                      <p className={`text-[11px] ${mutedCls}`}>+ {formatMoneyARB(t.travelAllowance, currency)} viático</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fee Settlement Ledger */}
            <div className={`lg:col-span-7 p-5 rounded-xl border space-y-4 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-display font-bold">Libro de Liquidación de Honorarios</h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFeeFilter('pendientes')}
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                      feeFilter === 'pendientes'
                        ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                        : 'border-slate-300 dark:border-white/15'
                    }`}
                  >
                    Pendientes
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeeFilter('todos')}
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                      feeFilter === 'todos'
                        ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                        : 'border-slate-300 dark:border-white/15'
                    }`}
                  >
                    Todos
                  </button>
                </div>
              </div>

              {feeLedgerRows.length === 0 ? (
                <div className={`p-6 rounded-xl border text-center ${subSurface}`}>
                  <p>No hay honorarios pendientes de liquidación.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b border-slate-200 dark:border-white/10 text-[11px] font-semibold ${isDark ? 'bg-[#0B0E14] text-slate-400' : 'bg-slate-50 text-slate-600'}`}>
                        <th className="py-2 px-3">Oficial / Partido</th>
                        <th className="py-2 px-3">Rol</th>
                        <th className="py-2 px-3 text-right">Total</th>
                        <th className="py-2 px-3 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                      {feeLedgerRows.map(({ des, member, total }) => (
                        <tr key={member.id}>
                          <td className="py-2 px-3">
                            <p className="font-semibold">{member.name}</p>
                            <p className={`text-[11px] ${mutedCls}`}>{des.code} · {des.matchTitle}</p>
                          </td>
                          <td className="py-2 px-3">{member.role}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                            {formatMoneyARB(total, currency)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleTogglePaidMember(des.id, member.id)}
                              className={`px-2.5 py-1 rounded border cursor-pointer font-semibold ${
                                member.paid
                                  ? 'border-emerald-500/40 text-emerald-500'
                                  : 'bg-rose-600 border-rose-500 text-white'
                              }`}
                            >
                              {member.paid ? 'Liquidado' : 'Pagar Ahora'}
                            </button>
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

      {/* TAB 4: EVALUACIÓN & ANALÍTICA */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className={`p-5 rounded-xl border space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-display font-bold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-rose-500" />
              <span>Liquidaciones Pagadas vs Pendientes</span>
            </h3>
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
                  <Bar dataKey="Pagado" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pendiente" fill="#C68A32" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`p-5 rounded-xl border space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-display font-bold">Carga de Partidos por Oficial</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingChartData}>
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
                  <Bar dataKey="Partidos" fill="#5A9BE2" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVA / EDITAR DESIGNACIÓN */}
      {showDesModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-xl rounded-2xl border p-6 space-y-4 text-xs ${cardSurface}`}>
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h3 className="text-base font-display font-bold">
                {desForm.editingId ? 'Editar Designación Arbitral' : 'Nueva Designación Arbitral'}
              </h3>
              <button
                type="button"
                onClick={() => setShowDesModal(false)}
                className="p-1.5 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveDesignationModal(e)} className="space-y-3">
              <div>
                <label className={`block mb-1 ${mutedCls}`}>Partido / Evento *</label>
                <input
                  type="text"
                  required
                  value={desForm.matchTitle}
                  onChange={(e) => setDesForm({ ...desForm, matchTitle: e.target.value })}
                  placeholder="Ej. Fecha 16 · Primera vs Club Rivadavia"
                  className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Competencia</label>
                  <input
                    type="text"
                    value={desForm.competition}
                    onChange={(e) => setDesForm({ ...desForm, competition: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Categoría</label>
                  <input
                    type="text"
                    value={desForm.category}
                    onChange={(e) => setDesForm({ ...desForm, category: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Fecha</label>
                  <input
                    type="date"
                    value={desForm.dateISO}
                    onChange={(e) => setDesForm({ ...desForm, dateISO: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Hora</label>
                  <input
                    type="text"
                    value={desForm.timeStr}
                    onChange={(e) => setDesForm({ ...desForm, timeStr: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Sede / Cancha</label>
                  <input
                    type="text"
                    value={desForm.venue}
                    onChange={(e) => setDesForm({ ...desForm, venue: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>
              {!desForm.editingId && (
                <div>
                  <label className={`block mb-1 ${mutedCls}`}>Árbitro Principal Inicial</label>
                  <select
                    value={desForm.mainOfficialId}
                    onChange={(e) => setDesForm({ ...desForm, mainOfficialId: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                  >
                    <option value="">Asignar luego...</option>
                    {store.officials.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.fullName} · {o.primaryRole} ({formatMoneyARB(o.baseFee, currency)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setShowDesModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  {desForm.editingId ? 'Guardar Cambios' : 'Crear Designación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Stage15CapabilityWorkbench
        lockedCapabilityCodes={['AX-15-049']}
        showAuditMatrix={false}
        compactMode={true}
        title="Acta Oficial de Combate Marcial con Sanciones Reglamentarias"
        subtitle="Planilla de tatami/ring con marcador oficial, advertencias (chuoku/keikoku/shido/faltas) y cierre verificable."
      />
    </div>
  );
};
