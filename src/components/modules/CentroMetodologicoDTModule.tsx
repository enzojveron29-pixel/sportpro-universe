import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Edit3,
  FileText,
  GitBranch,
  History,
  Layers,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Target,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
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
  DTCurriculumStage,
  DTGameModelPhase,
  DTMethodDocStatus,
  DTMethodDocument,
  DTMethodologyStoreState,
  DTMicrocycleDayPattern,
  DT_TACTICAL_SYSTEMS,
  buildSeedCentroMetodologicoStore,
  exportMetodologiaPDF,
} from '../../lib/dtWorkspaceUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';

type CentroTab = 'modelo' | 'curricula' | 'microciclo' | 'reglas' | 'historial' | 'ax03_workbench';

const DOC_STATUSES: DTMethodDocStatus[] = ['Oficial Vigente', 'En Revisión', 'Borrador'];

export const CentroMetodologicoDTModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    moduleItems,
    createModuleItem,
    logAudit,
    navigateTo,
    navigateWithContext,
    openSmartQR,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currentUserName = user?.displayName || 'Staff';
  const storageKey = `sportpro_centro_dt_v2_${activeInstitution.id}`;

  const { categories: activeCategories, disciplines: activeDisciplines } = useUnifiedCategoryRegistry(activeInstitution.id);

  const hydrateStore = (raw: string | null): DTMethodologyStoreState => {
    const seed = buildSeedCentroMetodologicoStore(
      activeInstitution.id,
      activeInstitution.name,
      activeCategories
    );
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<DTMethodologyStoreState>;
      if (parsed && Array.isArray(parsed.phases) && parsed.phases.length > 0) {
        return {
          currentVersion: parsed.currentVersion || seed.currentVersion,
          dna: parsed.dna ? { ...seed.dna, ...parsed.dna } : seed.dna,
          phases: parsed.phases,
          curriculum:
            Array.isArray(parsed.curriculum) && parsed.curriculum.length > 0
              ? parsed.curriculum
              : seed.curriculum,
          microcycleTemplate:
            Array.isArray(parsed.microcycleTemplate) && parsed.microcycleTemplate.length > 0
              ? parsed.microcycleTemplate
              : seed.microcycleTemplate,
          documents:
            Array.isArray(parsed.documents) && parsed.documents.length > 0
              ? parsed.documents
              : seed.documents,
          versionHistory: Array.isArray(parsed.versionHistory)
            ? parsed.versionHistory
            : seed.versionHistory,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<DTMethodologyStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedCentroMetodologicoStore(
        activeInstitution.id,
        activeInstitution.name,
        activeCategories
      );
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(
        buildSeedCentroMetodologicoStore(
          activeInstitution.id,
          activeInstitution.name,
          activeCategories
        )
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
      // Keep legacy key in sync so cross-references never drift
      setCloudLocalItem(
        `sp_gamemodel_${activeInstitution.id}`,
        JSON.stringify(
          store.phases.map((p) => ({
            id: p.id,
            phase: p.phase,
            objective: p.objective,
            principles: p.principles,
            kpi: p.kpi,
          }))
        )
      );
    } catch {
      // ignore storage errors
    }
  }, [storageKey, activeInstitution.id, store]);

  const [activeTab, setActiveTab] = useState<CentroTab>('modelo');
  const [toastMsg, setToastMsg] = useState('');
  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  // ============================================================================
  // MODELO DE JUEGO EDITING STATE
  // ============================================================================
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [editingDNA, setEditingDNA] = useState(false);
  const [newCueInputs, setNewCueInputs] = useState<Record<string, string>>({});
  const [phaseMediaModalId, setPhaseMediaModalId] = useState<string | null>(null);
  const [phaseMediaDraft, setPhaseMediaDraft] = useState<MediaAttachment[]>([]);

  const radarData = useMemo(
    () => [
      { axis: 'Altura Bloque', value: store.dna.blockHeight },
      { axis: 'Ritmo Posesión', value: store.dna.possessionTempo },
      { axis: 'Contra-Presión', value: store.dna.counterPressing },
      { axis: 'Amplitud', value: store.dna.widthVsInterior },
      { axis: 'Foco ABP', value: store.dna.setPieceFocus },
    ],
    [store.dna]
  );

  const updatePhase = (phaseId: string, patch: Partial<DTGameModelPhase>) => {
    setStore((prev) => ({
      ...prev,
      phases: prev.phases.map((p) => (p.id === phaseId ? { ...p, ...patch } : p)),
    }));
  };

  const handleAddPhase = () => {
    const newPhase: DTGameModelPhase = {
      id: `gm_${Date.now()}`,
      phase: 'Nueva Sub-Fase Táctica',
      code: 'ESP',
      objective: 'Definir objetivo táctico rector de esta situación de juego',
      principles: 'Principios estructurales y relaciones entre líneas.',
      subPrinciples: 'Comportamientos individuales y colectivos por sector.',
      zones: {
        startZone: 'Referencia en zona de inicio.',
        creationZone: 'Referencia en zona de creación.',
        finishingZone: 'Referencia en zona de finalización.',
      },
      coachingCues: ['Consigna clave 1', 'Consigna clave 2'],
      kpi: 'KPI cuantitativo de partido / entrenamiento',
      baseStructure: '4-3-3 / Adaptable',
      linkedExerciseKeywords: 'Táctica, Principios',
    };
    setStore((prev) => ({ ...prev, phases: [...prev.phases, newPhase] }));
    setEditingPhaseId(newPhase.id);
    notify('Sub-fase agregada al Modelo de Juego.');
  };

  // ============================================================================
  // CURRÍCULA POR CATEGORÍA
  // ============================================================================
  const [selectedStageId, setSelectedStageId] = useState<string>(
    () => store.curriculum[0]?.id || ''
  );
  const [editingStageId, setEditingStageId] = useState<string | null>(null);

  useEffect(() => {
    if (
      store.curriculum.length > 0 &&
      !store.curriculum.some((s) => s.id === selectedStageId)
    ) {
      setSelectedStageId(store.curriculum[0].id);
    }
  }, [store.curriculum, selectedStageId]);

  const selectedStage = useMemo(
    () => store.curriculum.find((s) => s.id === selectedStageId) || null,
    [store.curriculum, selectedStageId]
  );

  const syncClubCategoriesToCurriculum = () => {
    if (activeCategories.length === 0) {
      notify('No se encontraron categorías activas para sincronizar.');
      return;
    }
    let added = 0;
    setStore((prev) => {
      const existingByCatId = new Set(prev.curriculum.map((c) => c.categoryId).filter(Boolean));
      const existingNames = new Set(prev.curriculum.map((c) => c.stageName.toLowerCase()));
      const additions: DTCurriculumStage[] = [];
      activeCategories.forEach((cat) => {
        if (existingByCatId.has(cat.id) || existingNames.has(cat.name.toLowerCase())) return;
        added += 1;
        additions.push({
          id: `curr_${cat.id}_${Date.now()}`,
          categoryId: cat.id,
          stageName: cat.name,
          ageRange: cat.ageRangeLabel || 'Categoría Institucional',
          weeklyHours: 6,
          monthlyFocus: 'Alineación con Principios del Modelo de Juego y técnica específica',
          alignmentPct: 82,
          technicalPillar: 'Control orientado, pase tenso y ejecución en velocidad.',
          tacticalPillar: 'Ocupación de espacios, coberturas y presión coordinada.',
          physicalPillar: 'Coordinación, fuerza adaptada y prevención de lesiones.',
          psychoSocialPillar: 'Compromiso de entrenamiento, escucha y liderazgo.',
          evaluationCriteria: 'Observación mensual en campo + evaluación técnico-táctica.',
        });
      });
      return additions.length > 0
        ? { ...prev, curriculum: [...prev.curriculum, ...additions] }
        : prev;
    });
    notify(
      added > 0
        ? `Sincronizadas ${added} categoría(s) nuevas desde Categorías & Divisiones.`
        : 'Todas las categorías del club ya están integradas en la currícula.'
    );
  };

  const updateStage = (stageId: string, patch: Partial<DTCurriculumStage>) => {
    setStore((prev) => ({
      ...prev,
      curriculum: prev.curriculum.map((s) => (s.id === stageId ? { ...s, ...patch } : s)),
    }));
  };

  // ============================================================================
  // MICROCICLO TIPO (MD-5 A MD+1)
  // ============================================================================
  const [editingMdId, setEditingMdId] = useState<string | null>(null);

  const microChartData = useMemo(
    () =>
      store.microcycleTemplate.map((m) => ({
        day: m.mdTag,
        rpe: m.targetRpe,
        duracion: m.durationMin,
      })),
    [store.microcycleTemplate]
  );

  const updateMicroDay = (dayId: string, patch: Partial<DTMicrocycleDayPattern>) => {
    setStore((prev) => ({
      ...prev,
      microcycleTemplate: prev.microcycleTemplate.map((m) =>
        m.id === dayId ? { ...m, ...patch } : m
      ),
    }));
  };

  // ============================================================================
  // MANUAL & REGLAS DE ENTRENAMIENTO
  // ============================================================================
  const [docSearch, setDocSearch] = useState('');
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocArea, setNewDocArea] = useState('Fase Ofensiva & Técnica');
  const [newDocTargets, setNewDocTargets] = useState('Todas las categorías');
  const [newDocSummary, setNewDocSummary] = useState('');
  const [newDocRulesText, setNewDocRulesText] = useState('');

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return store.documents.filter((d) => {
      if (!q) return true;
      return `${d.title} ${d.area} ${d.summary} ${d.rules.join(' ')}`.toLowerCase().includes(q);
    });
  }, [store.documents, docSearch]);

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim()) return;
    const rules = newDocRulesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const nextDoc: DTMethodDocument = {
      id: `doc_${Date.now()}`,
      title: newDocTitle.trim(),
      area: newDocArea,
      targetCategories: newDocTargets.trim() || 'Todo el Club',
      status: 'En Revisión',
      owner: currentUserName,
      summary: newDocSummary.trim() || 'Lineamiento operativo del cuerpo técnico.',
      rules: rules.length > 0 ? rules : ['Aplicar estándares metodológicos institucionales.'],
      updatedAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, documents: [nextDoc, ...prev.documents] }));
    setNewDocTitle('');
    setNewDocSummary('');
    setNewDocRulesText('');
    setDocFormOpen(false);
    notify('Lineamiento metodológico creado.');
  };

  // ============================================================================
  // PUBLICACIÓN OFICIAL DE VERSIÓN
  // ============================================================================
  const [publishNote, setPublishNote] = useState('');

  const handlePublishOfficialVersion = async () => {
    const match = store.currentVersion.match(/v(\d+)\.(\d+)/i);
    const nextVersion = match ? `v${match[1]}.${Number(match[2]) + 1}` : 'v2.5';
    const nowISO = new Date().toISOString();
    const summaryText =
      publishNote.trim() ||
      `Actualización Modelo de Juego (${store.phases.length} fases, ${store.curriculum.length} etapas curriculares)`;

    await createModuleItem({
      moduleId: 'centro_dt',
      areaId: 'area_entrenamiento',
      title: `Manual Metodológico ${nextVersion} (${activeInstitution.crestInitials})`.slice(0, 180),
      subtitle: `${summaryText} · ${store.phases.map((p) => p.code).join('/')}`.slice(0, 240),
      category: 'Modelo de Juego',
      status: 'Oficial Vigente',
      metricValue: `${store.phases.length} Fases · ${nextVersion}`.slice(0, 64),
      dateStr: nowISO.slice(0, 10),
    });

    setStore((prev) => ({
      ...prev,
      currentVersion: nextVersion,
      versionHistory: [
        {
          id: `ver_${Date.now()}`,
          version: nextVersion,
          publishedBy: currentUserName,
          publishedAtISO: nowISO,
          summary: summaryText,
          phasesCount: prev.phases.length,
          stagesCount: prev.curriculum.length,
        },
        ...prev.versionHistory,
      ],
    }));

    setPublishNote('');
    logAudit('METODOLOGIA_VERSION_OFICIAL', 'centro_dt', `${nextVersion}: ${summaryText}`);
    notify(`Versión oficial ${nextVersion} registrada y sincronizada con el club.`);
  };

  const publishedModuleItems = useMemo(
    () =>
      moduleItems.filter(
        (m) => m.institutionId === activeInstitution.id && m.moduleId === 'centro_dt' && !m.deleted
      ),
    [moduleItems, activeInstitution.id]
  );

  // Styling tokens
  const cardCls = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const subPanelCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14]'
    : 'rounded-xl border border-slate-200/90 bg-slate-50/90';
  const inputCls = isDark
    ? 'px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-slate-100 placeholder:text-slate-500 text-xs focus:outline-none focus:border-rose-500'
    : 'px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:border-rose-500';
  const btnSecondaryCls = isDark
    ? 'px-3 py-2 rounded-xl border border-white/[0.10] bg-[#182032] text-slate-200 hover:border-white/25 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors'
    : 'px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-slate-400 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors';

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Centro Metodológico DT"
        subtitle={`Área 5 · Dirección Metodológica · ${activeInstitution.name} · ${store.currentVersion} Oficial Vigente`}
        icon={<Compass className="w-5 h-5" />}
        helpId="centro_dt"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={handlePublishOfficialVersion}
                className="px-3.5 py-2 rounded-xl bg-black/40 border border-white/25 hover:bg-black/60 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Publicar Versión Oficial</span>
              </button>
              <HelpInfoButton helpId="centro_dt.btn_publicar" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportMetodologiaPDF(activeInstitution.name, store)}
                className="px-3 py-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-rose-200" />
                <span>Manual PDF</span>
              </button>
              <HelpInfoButton helpId="centro_dt.btn_pdf" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  openSmartQR({
                    code: `METODOLOGIA_${activeInstitution.code}_${store.currentVersion}`,
                    type: 'public_card',
                    institutionId: activeInstitution.id,
                    targetId: 'centro_dt',
                    title: `Manual Metodológico ${store.currentVersion} · ${activeInstitution.name}`,
                    subtitle: `${store.phases.length} fases · Sistemas: ${store.dna.preferredSystems.join(', ')}`,
                    metadata: {
                      version: store.currentVersion,
                      fases: String(store.phases.length),
                      etapas: String(store.curriculum.length),
                    },
                  })
                }
                className="px-3 py-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-sky-300" />
                <span>QR Manual</span>
              </button>
              <HelpInfoButton helpId="centro_dt.btn_qr" size="xs" />
            </div>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {[
          { helpId: 'centro_dt.kpi_fases', label: 'Fases del Modelo', value: store.phases.length, sub: 'Con zonas y consignas', accent: '#C83246', vkey: 'modelo tactica', icon: <Target className="w-4 h-4" /> },
          { helpId: 'centro_dt.kpi_curricula', label: 'Etapas Curriculares', value: store.curriculum.length, sub: 'Sincronizadas al club', accent: '#3B7DDD', vkey: 'planificacion', icon: <Users className="w-4 h-4" /> },
          { helpId: 'centro_dt.kpi_microciclo', label: 'Días Microciclo', value: store.microcycleTemplate.length, sub: 'MD+1 a Partido', accent: '#2E8B6D', vkey: 'microciclo calendario', icon: <Calendar className="w-4 h-4" /> },
          {
            helpId: 'centro_dt.kpi_reglas',
            label: 'Reglas Vigentes',
            value: store.documents.filter((d) => d.status === 'Oficial Vigente').length,
            sub: `${store.documents.length} documentos`,
            accent: '#735EC2',
            vkey: 'manual reglas',
            icon: <Layers className="w-4 h-4" />,
          },
          { helpId: 'centro_dt.kpi_version', label: 'Versión Oficial', value: store.currentVersion, sub: `${store.versionHistory.length} hitos`, accent: '#C96846', vkey: 'version metodologia', icon: <History className="w-4 h-4" /> },
        ].map((kpi, idx) => (
          <NeonKpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            subtitle={kpi.sub}
            accentColor={kpi.accent}
            visualKey={kpi.vkey}
            indexSeed={idx}
            helpId={kpi.helpId}
            icon={kpi.icon}
          />
        ))}
      </div>

      {/* Navigation Tabs Bar */}
      <div
        className={`${cardCls} p-3 flex flex-wrap items-center gap-1.5`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        {(
          [
            { id: 'modelo', label: 'Modelo de Juego & ADN', icon: Target },
            { id: 'curricula', label: 'Currícula por Categoría', icon: Users },
            { id: 'microciclo', label: 'Microciclo MD-5 a MD+1', icon: Calendar },
            { id: 'reglas', label: 'Manual & Reglas', icon: Layers },
            { id: 'historial', label: 'Historial & Versiones', icon: History },
            { id: 'ax03_workbench', label: 'Táctica & Edades', icon: Compass },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/5'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
              <HelpInfoButton helpId={`centro_dt.tab_${tab.id}`} size="xs" />
            </div>
          );
        })}

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigateTo('cuaderno_dt')}
            className={btnSecondaryCls}
          >
            <BookOpen className="w-3.5 h-3.5 text-rose-500" />
            <span>Ir a Cuaderno DT</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: MODELO DE JUEGO & ADN TÁCTICO                                  */}
      {/* ===================================================================== */}
      {activeTab === 'modelo' && (
        <div className="space-y-4">
          {/* DNA & Radar Profile */}
          <div className={`${cardCls} p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center`}>
            <div className="lg:col-span-7 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-rose-500">
                    Identidad & Manifiesto Institucional
                  </span>
                  <h2 className="font-display text-base font-bold mt-0.5">
                    ADN Futbolístico de {activeInstitution.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDNA((v) => !v)}
                  className={btnSecondaryCls}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>{editingDNA ? 'Cerrar Ajuste ADN' : 'Calibrar ADN'}</span>
                </button>
              </div>

              {editingDNA ? (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={store.dna.clubManifesto}
                    onChange={(e) =>
                      setStore((prev) => ({
                        ...prev,
                        dna: { ...prev.dna, clubManifesto: e.target.value },
                      }))
                    }
                    className={`${inputCls} w-full`}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {DT_TACTICAL_SYSTEMS.slice(0, 6).map((sys) => {
                      const active = store.dna.preferredSystems.includes(sys);
                      return (
                        <button
                          key={sys}
                          type="button"
                          onClick={() =>
                            setStore((prev) => ({
                              ...prev,
                              dna: {
                                ...prev.dna,
                                preferredSystems: active
                                  ? prev.dna.preferredSystems.filter((s) => s !== sys)
                                  : [...prev.dna.preferredSystems, sys],
                              },
                            }))
                          }
                          className={`px-2.5 py-1 rounded border font-mono text-[11px] cursor-pointer ${
                            active
                              ? 'bg-rose-600 border-rose-500 text-white'
                              : 'border-slate-500/25 text-slate-400'
                          }`}
                        >
                          {sys}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {[
                      { key: 'blockHeight' as const, label: 'Altura del Bloque Defensivo' },
                      { key: 'possessionTempo' as const, label: 'Posesión & Juego Asociado' },
                      { key: 'counterPressing' as const, label: 'Agresividad Tras Pérdida' },
                      { key: 'widthVsInterior' as const, label: 'Amplitud & Carriles Exteriores' },
                      { key: 'setPieceFocus' as const, label: 'Protagonismo Balón Parado (ABP)' },
                    ].map((slider) => (
                      <div key={slider.key} className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-400">{slider.label}</span>
                          <span className="font-mono font-bold tabular-nums">
                            {store.dna[slider.key]}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={100}
                          value={store.dna[slider.key]}
                          onChange={(e) =>
                            setStore((prev) => ({
                              ...prev,
                              dna: { ...prev.dna, [slider.key]: Number(e.target.value) },
                            }))
                          }
                          className="w-full accent-rose-500"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {store.dna.clubManifesto}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-slate-400">
                    <span className="uppercase">Sistemas base:</span>
                    {store.dna.preferredSystems.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 font-semibold"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-5 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke={isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1'} />
                  <PolarAngleAxis
                    dataKey="axis"
                    tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 10 }}
                  />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="ADN Club"
                    dataKey="value"
                    stroke="#C83246"
                    fill="#C83246"
                    fillOpacity={0.28}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#FFFFFF',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Fases Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold">
                Arquitectura por Fases del Juego ({store.phases.length})
              </h2>
              <p className="text-xs text-slate-400">
                Principios, sub-principios, comportamiento por zonas del campo, consignas del DT y conexión directa con Entrenamientos.
              </p>
            </div>
            <button type="button" onClick={handleAddPhase} className={btnSecondaryCls}>
              <Plus className="w-3.5 h-3.5 text-rose-500" />
              <span>Agregar Sub-Fase</span>
            </button>
          </div>

          {/* Phase Cards */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {store.phases.map((gm) => {
              const isEditing = editingPhaseId === gm.id;
              const cueInput = newCueInputs[gm.id] || '';
              return (
                <div key={gm.id} className={`${cardCls} p-5 space-y-3.5 text-xs flex flex-col justify-between`}>
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] uppercase text-rose-500 font-semibold">
                          {gm.code} · {gm.baseStructure}
                        </span>
                        <h3 className="font-display text-base font-bold mt-0.5">{gm.phase}</h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPhaseMediaModalId(gm.id);
                            setPhaseMediaDraft(getEntityMedia(`centro_phase_${gm.id}`));
                          }}
                          className={btnSecondaryCls}
                        >
                          <span>Adjuntos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPhaseId(isEditing ? null : gm.id)}
                          className={btnSecondaryCls}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{isEditing ? 'Listo' : 'Editar'}</span>
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={gm.phase}
                            onChange={(e) => updatePhase(gm.id, { phase: e.target.value })}
                            placeholder="Nombre de la fase"
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={gm.baseStructure}
                            onChange={(e) => updatePhase(gm.id, { baseStructure: e.target.value })}
                            placeholder="Estructura base"
                            className={inputCls}
                          />
                        </div>
                        <input
                          type="text"
                          value={gm.objective}
                          onChange={(e) => updatePhase(gm.id, { objective: e.target.value })}
                          placeholder="Objetivo rector"
                          className={`${inputCls} w-full`}
                        />
                        <textarea
                          rows={2}
                          value={gm.principles}
                          onChange={(e) => updatePhase(gm.id, { principles: e.target.value })}
                          placeholder="Macro-principios"
                          className={`${inputCls} w-full`}
                        />
                        <textarea
                          rows={2}
                          value={gm.subPrinciples}
                          onChange={(e) => updatePhase(gm.id, { subPrinciples: e.target.value })}
                          placeholder="Sub-principios operativos"
                          className={`${inputCls} w-full`}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={gm.zones.startZone}
                            onChange={(e) =>
                              updatePhase(gm.id, {
                                zones: { ...gm.zones, startZone: e.target.value },
                              })
                            }
                            placeholder="Zona Inicio"
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={gm.zones.creationZone}
                            onChange={(e) =>
                              updatePhase(gm.id, {
                                zones: { ...gm.zones, creationZone: e.target.value },
                              })
                            }
                            placeholder="Zona Creación"
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={gm.zones.finishingZone}
                            onChange={(e) =>
                              updatePhase(gm.id, {
                                zones: { ...gm.zones, finishingZone: e.target.value },
                              })
                            }
                            placeholder="Zona Finalización"
                            className={inputCls}
                          />
                        </div>
                        <input
                          type="text"
                          value={gm.kpi}
                          onChange={(e) => updatePhase(gm.id, { kpi: e.target.value })}
                          placeholder="KPI objetivo"
                          className={`${inputCls} w-full font-mono`}
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={cueInput}
                            onChange={(e) =>
                              setNewCueInputs((prev) => ({ ...prev, [gm.id]: e.target.value }))
                            }
                            placeholder="Agregar consigna corta de campo..."
                            className={`${inputCls} flex-1`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!cueInput.trim()) return;
                              updatePhase(gm.id, {
                                coachingCues: [...gm.coachingCues, cueInput.trim()],
                              });
                              setNewCueInputs((prev) => ({ ...prev, [gm.id]: '' }));
                            }}
                            className={btnSecondaryCls}
                          >
                            + Consigna
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className={`${subPanelCls} p-3 space-y-1`}>
                          <p className="text-[10px] font-mono uppercase text-slate-400">
                            Objetivo Rector
                          </p>
                          <p className="font-semibold text-sm">{gm.objective}</p>
                          <p className="text-slate-400 leading-relaxed pt-0.5">{gm.principles}</p>
                        </div>

                        {gm.subPrinciples && (
                          <p className="text-slate-400 leading-relaxed">
                            <span className="font-semibold text-slate-200">Sub-principios: </span>
                            {gm.subPrinciples}
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {[
                            { title: 'Zona Inicio', text: gm.zones.startZone },
                            { title: 'Zona Creación', text: gm.zones.creationZone },
                            { title: 'Zona Finalización', text: gm.zones.finishingZone },
                          ].map((z) => (
                            <div key={z.title} className={`${subPanelCls} p-2.5 space-y-1`}>
                              <p className="font-mono text-[10px] uppercase text-slate-400">
                                {z.title}
                              </p>
                              <p className="leading-snug text-[11px]">{z.text}</p>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-1">
                          <p className="text-[10px] font-mono uppercase text-slate-400">
                            Consignas Verbo-Técnicas del Entrenador
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {gm.coachingCues.map((cue, idx) => (
                              <span
                                key={`${cue}_${idx}`}
                                className="px-2 py-0.5 rounded bg-slate-500/10 border border-slate-500/20 text-[11px]"
                              >
                                {cue}
                              </span>
                            ))}
                          </div>
                        </div>

                        <p className="font-mono text-[11px] text-emerald-400">KPI: {gm.kpi}</p>
                      </>
                    )}

                    <MediaAttachmentGallery entityId={`centro_phase_${gm.id}`} compact />
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          navigateWithContext({
                            targetModuleId: 'entrenamientos',
                            sportId: activeDisciplines[0]?.id,
                            categoryId: activeCategories[0]?.id,
                            action: 'create_workout_from_session',
                            workoutPrefillFromSession: {
                              sessionId: gm.id,
                              title: `Sesión ${gm.phase}`,
                              dateISO: new Date().toISOString().slice(0, 10),
                              timeRange: '17:30 - 19:00',
                              venue: 'Campo Principal',
                              objective: `${gm.objective} · ${gm.coachingCues.slice(0, 2).join(' / ')}`,
                              categoryId: activeCategories[0]?.id || '',
                            },
                          })
                        }
                        className={btnSecondaryCls}
                      >
                        <Send className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Crear Sesión</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('ejercicios')}
                        className={btnSecondaryCls}
                      >
                        <span>Biblioteca Ejercicios</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('tactica')}
                        className={btnSecondaryCls}
                      >
                        <span>Pizarra 2D</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: CURRÍCULA POR CATEGORÍA (FORMATIVAS -> PRIMERA)                */}
      {/* ===================================================================== */}
      {activeTab === 'curricula' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <h2 className="text-sm font-bold font-display">
                Matriz Curricular Evolutiva por Categoría
              </h2>
              <p className="text-xs text-slate-400">
                Contenidos técnicos, tácticos, físicos y socio-afectivos progresivos sincronizados con tus divisiones activas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={syncClubCategoriesToCurriculum}
                className={btnSecondaryCls}
              >
                <RefreshCw className="w-3.5 h-3.5 text-emerald-500" />
                <span>Sincronizar Categorías del Club</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const st: DTCurriculumStage = {
                    id: `curr_${Date.now()}`,
                    stageName: 'Nueva Etapa Formativa',
                    ageRange: 'Sub-15 / Sub-17',
                    weeklyHours: 7,
                    monthlyFocus: 'Definir foco mensual prioritario',
                    alignmentPct: 80,
                    technicalPillar: 'Controles orientados, pase y conducción bajo presión.',
                    tacticalPillar: 'Superioridad numérica y coberturas defensivas.',
                    physicalPillar: 'Coordinación, fuerza base y velocidad.',
                    psychoSocialPillar: 'Comunicación en cancha y hábitos deportivos.',
                    evaluationCriteria: 'Observación mensual en juego real.',
                  };
                  setStore((prev) => ({ ...prev, curriculum: [...prev.curriculum, st] }));
                  setSelectedStageId(st.id);
                  setEditingStageId(st.id);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Etapa</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4 space-y-2.5">
              {store.curriculum.map((st, stIdx) => {
                const active = st.id === selectedStage?.id;
                const stageAccents = ['#C83246', '#3B7DDD', '#2E8B6D', '#735EC2', '#C96846'];
                const accent = stageAccents[stIdx % stageAccents.length];
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStageId(st.id)}
                    style={{ '--neon-accent': accent } as React.CSSProperties}
                    className={`w-full text-left p-4 sp-neon-card cursor-pointer space-y-2 ${
                      active ? 'ring-2 ring-rose-500/80' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>{st.ageRange}</span>
                      <span className="tabular-nums text-emerald-400 font-semibold">
                        {st.alignmentPct}% alineación
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-sm">{st.stageName}</h3>
                    <p className="text-xs text-slate-400 leading-snug">{st.monthlyFocus}</p>
                    <div className="w-full h-1.5 rounded-full bg-slate-500/20 overflow-hidden">
                      <div
                        className="h-full bg-rose-500"
                        style={{ width: `${st.alignmentPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8">
              {selectedStage && (
                <div className={`${cardCls} p-5 space-y-4 text-xs`}>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-3.5">
                    <div>
                      <span className="text-[11px] font-mono text-rose-500 uppercase">
                        {selectedStage.ageRange} · {selectedStage.weeklyHours} horas/semana
                      </span>
                      <h3 className="font-display text-lg font-bold mt-0.5">
                        {selectedStage.stageName}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingStageId(
                            editingStageId === selectedStage.id ? null : selectedStage.id
                          )
                        }
                        className={btnSecondaryCls}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>
                          {editingStageId === selectedStage.id ? 'Finalizar Edición' : 'Editar Etapa'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestDoubleConfirm({
                            title: 'Quitar etapa curricular',
                            description: `Se eliminará "${selectedStage.stageName}" de la currícula metodológica.`,
                            confirmLabel: 'Eliminar',
                            onConfirm: () =>
                              setStore((prev) => ({
                                ...prev,
                                curriculum: prev.curriculum.filter((s) => s.id !== selectedStage.id),
                              })),
                          })
                        }
                        className="p-2 rounded-lg border border-red-500/25 text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {editingStageId === selectedStage.id ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={selectedStage.stageName}
                          onChange={(e) =>
                            updateStage(selectedStage.id, { stageName: e.target.value })
                          }
                          placeholder="Nombre categoría / etapa"
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={selectedStage.ageRange}
                          onChange={(e) =>
                            updateStage(selectedStage.id, { ageRange: e.target.value })
                          }
                          placeholder="Rango etario"
                          className={inputCls}
                        />
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={selectedStage.weeklyHours}
                            onChange={(e) =>
                              updateStage(selectedStage.id, {
                                weeklyHours: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="Hs/sem"
                            className={`${inputCls} w-1/2`}
                          />
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={selectedStage.alignmentPct}
                            onChange={(e) =>
                              updateStage(selectedStage.id, {
                                alignmentPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                              })
                            }
                            placeholder="% Alineación"
                            className={`${inputCls} w-1/2`}
                          />
                        </div>
                      </div>
                      <input
                        type="text"
                        value={selectedStage.monthlyFocus}
                        onChange={(e) =>
                          updateStage(selectedStage.id, { monthlyFocus: e.target.value })
                        }
                        placeholder="Foco mensual prioritario"
                        className={`${inputCls} w-full`}
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <textarea
                          rows={3}
                          value={selectedStage.technicalPillar}
                          onChange={(e) =>
                            updateStage(selectedStage.id, { technicalPillar: e.target.value })
                          }
                          placeholder="Pilar Técnico"
                          className={inputCls}
                        />
                        <textarea
                          rows={3}
                          value={selectedStage.tacticalPillar}
                          onChange={(e) =>
                            updateStage(selectedStage.id, { tacticalPillar: e.target.value })
                          }
                          placeholder="Pilar Táctico"
                          className={inputCls}
                        />
                        <textarea
                          rows={3}
                          value={selectedStage.physicalPillar}
                          onChange={(e) =>
                            updateStage(selectedStage.id, { physicalPillar: e.target.value })
                          }
                          placeholder="Pilar Físico-Motor"
                          className={inputCls}
                        />
                        <textarea
                          rows={3}
                          value={selectedStage.psychoSocialPillar}
                          onChange={(e) =>
                            updateStage(selectedStage.id, { psychoSocialPillar: e.target.value })
                          }
                          placeholder="Pilar Socio-Afectivo"
                          className={inputCls}
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className={`${subPanelCls} p-3.5`}>
                        <p className="font-mono text-[10px] uppercase text-slate-400">
                          Foco Mensual Prioritario
                        </p>
                        <p className="text-sm font-semibold mt-0.5">{selectedStage.monthlyFocus}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          { title: '1. Pilar Técnico', body: selectedStage.technicalPillar },
                          { title: '2. Pilar Táctico-Cognitivo', body: selectedStage.tacticalPillar },
                          { title: '3. Pilar Físico-Motor', body: selectedStage.physicalPillar },
                          { title: '4. Pilar Socio-Afectivo & Hábitos', body: selectedStage.psychoSocialPillar },
                        ].map((p) => (
                          <div key={p.title} className={`${subPanelCls} p-3.5 space-y-1.5`}>
                            <p className="font-semibold text-rose-500">{p.title}</p>
                            <p className="leading-relaxed text-slate-300">{p.body}</p>
                          </div>
                        ))}
                      </div>

                      <div className={`${subPanelCls} p-3 flex flex-wrap items-center justify-between gap-2`}>
                        <span>
                          <strong className="text-slate-300">Criterio de evaluación:</strong>{' '}
                          <span className="text-slate-400">{selectedStage.evaluationCriteria}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            navigateWithContext({
                              targetModuleId: 'planificaciones',
                              categoryId: selectedStage.categoryId || activeCategories[0]?.id,
                              action: 'create_plan',
                            })
                          }
                          className={btnSecondaryCls}
                        >
                          <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Abrir Planificación de Categoría</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: ARQUITECTURA DE MICROCICLO (MD-5 A MD+1)                       */}
      {/* ===================================================================== */}
      {activeTab === 'microciclo' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold font-display">
                  Curva de Carga & Estructura Metodológica del Microciclo Tipo
                </h2>
                <p className="text-xs text-slate-400">
                  Distribución estándar de intensidad (RPE) y volumen (minutos) según distancia al partido.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigateWithContext({
                    targetModuleId: 'planificaciones',
                    categoryId: activeCategories[0]?.id,
                    action: 'create_plan',
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Aplicar en Planificaciones</span>
              </button>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={microChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'} />
                  <XAxis dataKey="day" tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }} />
                  <YAxis tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#FFFFFF',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="duracion" name="Duración (min)" fill="#5A9BE2" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="rpe" name="RPE Objetivo (1-10)" fill="#C83246" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {store.microcycleTemplate.map((day) => {
              const isEditing = editingMdId === day.id;
              return (
                <div key={day.id} className={`${cardCls} p-4 space-y-3 text-xs flex flex-col justify-between`}>
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-rose-500">
                          {day.mdTag} · {day.durationMin} min · RPE {day.targetRpe}
                        </span>
                        <h3 className="font-display font-bold text-sm mt-0.5">{day.dayLabel}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingMdId(isEditing ? null : day.id)}
                        className={btnSecondaryCls}
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{isEditing ? 'OK' : 'Editar'}</span>
                      </button>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={day.dayLabel}
                          onChange={(e) => updateMicroDay(day.id, { dayLabel: e.target.value })}
                          className={`${inputCls} w-full`}
                        />
                        <textarea
                          rows={2}
                          value={day.dominantObjective}
                          onChange={(e) =>
                            updateMicroDay(day.id, { dominantObjective: e.target.value })
                          }
                          className={`${inputCls} w-full`}
                        />
                        <input
                          type="text"
                          value={day.physicalLoadZone}
                          onChange={(e) =>
                            updateMicroDay(day.id, { physicalLoadZone: e.target.value })
                          }
                          className={`${inputCls} w-full`}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            value={day.durationMin}
                            onChange={(e) =>
                              updateMicroDay(day.id, { durationMin: Number(e.target.value) || 0 })
                            }
                            className={inputCls}
                          />
                          <input
                            type="number"
                            step="0.5"
                            min={1}
                            max={10}
                            value={day.targetRpe}
                            onChange={(e) =>
                              updateMicroDay(day.id, { targetRpe: Number(e.target.value) || 5 })
                            }
                            className={inputCls}
                          />
                        </div>
                        <input
                          type="text"
                          value={day.keyTaskFormats}
                          onChange={(e) =>
                            updateMicroDay(day.id, { keyTaskFormats: e.target.value })
                          }
                          className={`${inputCls} w-full`}
                        />
                        <input
                          type="text"
                          value={day.coachingRule}
                          onChange={(e) =>
                            updateMicroDay(day.id, { coachingRule: e.target.value })
                          }
                          className={`${inputCls} w-full`}
                        />
                      </div>
                    ) : (
                      <>
                        <p className="font-medium leading-relaxed">{day.dominantObjective}</p>
                        <div className={`${subPanelCls} p-2.5 space-y-1`}>
                          <p className="text-[11px]">
                            <strong className="text-sky-400">Zona Física:</strong> {day.physicalLoadZone}
                          </p>
                          <p className="text-[11px]">
                            <strong className="text-emerald-400">Foco Táctico:</strong> {day.tacticalFocus}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            <strong>Formato Tareas:</strong> {day.keyTaskFormats}
                          </p>
                        </div>
                        <p className="text-[11px] text-amber-400">
                          Regla DT: {day.coachingRule}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() =>
                        navigateWithContext({
                          targetModuleId: 'entrenamientos',
                          categoryId: activeCategories[0]?.id,
                          action: 'create_workout_from_session',
                          workoutPrefillFromSession: {
                            sessionId: day.id,
                            title: `${day.mdTag} · ${day.dayLabel}`,
                            dateISO: new Date().toISOString().slice(0, 10),
                            timeRange: '17:00 - 18:30',
                            venue: 'Cancha Principal',
                            objective: day.dominantObjective,
                            categoryId: activeCategories[0]?.id || '',
                            targetRpe: day.targetRpe,
                            durationMin: day.durationMin,
                          },
                        })
                      }
                      className={`${btnSecondaryCls} w-full justify-center`}
                    >
                      <Send className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Lanzar Sesión {day.mdTag} en Entrenamientos</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MANUAL & REGLAS DE ENTRENAMIENTO                               */}
      {/* ===================================================================== */}
      {activeTab === 'reglas' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Buscar protocolo, regla de rondo, activación o guía..."
                className={`${inputCls} w-full pl-8`}
              />
            </div>
            <button
              type="button"
              onClick={() => setDocFormOpen((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Lineamiento</span>
            </button>
          </div>

          {docFormOpen && (
            <form onSubmit={handleAddDocument} className={`${cardCls} p-4 space-y-3 text-xs`}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="Título del estándar o protocolo..."
                  className={inputCls}
                />
                <input
                  type="text"
                  value={newDocArea}
                  onChange={(e) => setNewDocArea(e.target.value)}
                  placeholder="Área (ej. Fase Defensiva / Físico)"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={newDocTargets}
                  onChange={(e) => setNewDocTargets(e.target.value)}
                  placeholder="Categorías alcanzadas"
                  className={inputCls}
                />
              </div>
              <input
                type="text"
                value={newDocSummary}
                onChange={(e) => setNewDocSummary(e.target.value)}
                placeholder="Resumen ejecutivo del lineamiento..."
                className={`${inputCls} w-full`}
              />
              <textarea
                rows={3}
                value={newDocRulesText}
                onChange={(e) => setNewDocRulesText(e.target.value)}
                placeholder="Escribí una regla operativa por línea..."
                className={`${inputCls} w-full`}
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDocFormOpen(false)} className={btnSecondaryCls}>
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer">
                  Guardar Lineamiento
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => (
              <div key={doc.id} className={`${cardCls} p-5 space-y-3 text-xs`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono text-slate-400">
                      {doc.area} · {doc.targetCategories}
                    </p>
                    <h3 className="font-display text-base font-bold mt-0.5">{doc.title}</h3>
                  </div>
                  <select
                    value={doc.status}
                    onChange={(e) => {
                      const nextSt = e.target.value as DTMethodDocStatus;
                      setStore((prev) => ({
                        ...prev,
                        documents: prev.documents.map((d) =>
                          d.id === doc.id ? { ...d, status: nextSt } : d
                        ),
                      }));
                    }}
                    className={`${inputCls} py-1 px-2 text-[11px] font-semibold`}
                  >
                    {DOC_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-slate-400 leading-relaxed">{doc.summary}</p>

                <div className={`${subPanelCls} p-3.5 space-y-1.5`}>
                  <p className="font-mono text-[10px] uppercase text-slate-400">
                    Reglas Operativas Obligatorias
                  </p>
                  <ul className="space-y-1.5">
                    {doc.rules.map((r, i) => (
                      <li key={i} className="leading-snug flex items-start gap-2">
                        <span className="font-mono text-rose-500 font-bold">{i + 1}.</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span>Responsable: {doc.owner}</span>
                  <button
                    type="button"
                    onClick={() =>
                      requestDoubleConfirm({
                        title: 'Eliminar lineamiento metodológico',
                        description: `Se eliminará "${doc.title}" del manual institucional.`,
                        confirmLabel: 'Eliminar',
                        onConfirm: () =>
                          setStore((prev) => ({
                            ...prev,
                            documents: prev.documents.filter((d) => d.id !== doc.id),
                          })),
                      })
                    }
                    className="text-slate-400 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: HISTORIAL & VERSIONADO OFICIAL                                 */}
      {/* ===================================================================== */}
      {activeTab === 'historial' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`${cardCls} lg:col-span-5 p-5 space-y-3 text-xs`}>
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-rose-500" />
              <span>Publicar Nueva Versión del Manual</span>
            </h3>
            <p className="text-slate-400">
              Registra una nueva versión oficial del Modelo de Juego y sincronizala con todo el cuerpo técnico en la nube.
            </p>
            <textarea
              rows={3}
              value={publishNote}
              onChange={(e) => setPublishNote(e.target.value)}
              placeholder="Notas de la versión (ej. Ajuste en reglas de presión alta y nueva etapa Sub-16)..."
              className={`${inputCls} w-full`}
            />
            <button
              type="button"
              onClick={handlePublishOfficialVersion}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Publicar Versión Oficial Ahora
            </button>
          </div>

          <div className={`${cardCls} lg:col-span-7 p-5 space-y-3 text-xs`}>
            <h3 className="font-display text-sm font-bold">Línea de Tiempo Metodológica</h3>
            <div className="space-y-2.5">
              {store.versionHistory.map((ver) => (
                <div key={ver.id} className={`${subPanelCls} p-3.5 space-y-1`}>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-rose-500 font-bold">{ver.version}</span>
                    <span className="text-slate-400 tabular-nums">
                      {ver.publishedAtISO.slice(0, 10)} · {ver.publishedBy}
                    </span>
                  </div>
                  <p className="font-medium leading-relaxed">{ver.summary}</p>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {ver.phasesCount} fases · {ver.stagesCount} etapas curriculares
                  </p>
                </div>
              ))}

              {publishedModuleItems.map((item) => (
                <div key={item.id} className={`${subPanelCls} p-3.5 space-y-1`}>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-emerald-400 font-semibold">{item.status}</span>
                    <span className="text-slate-400 tabular-nums">
                      {item.dateStr || item.createdAt.slice(0, 10)} · {item.createdBy}
                    </span>
                  </div>
                  <p className="font-semibold">{item.title}</p>
                  {item.subtitle && <p className="text-slate-400">{item.subtitle}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: GESTIÓN TÁCTICA PRÁCTICA & DESARROLLO POR EDADES (3.3 / 3.5) */}
      {activeTab === 'ax03_workbench' && (
        <div className="space-y-4">
          <Stage3CapabilityWorkbench
            defaultCategoryIds={['3.3', '3.5', '3.1']}
            showAuditMatrix={true}
            title="Gestión Táctica Práctica & Desarrollo Formativo"
            subtitle="Sistemas, principios de juego, planes de partido, variantes por rival, balón parado y progresiones adaptadas por edad madurativa y nivel técnico."
          />
          <Stage12CapabilityWorkbench
            defaultCategoryIds={['12.9']}
            showAuditMatrix={false}
            compactMode={true}
            title="Formación Continua para Entrenadores, Preparadores Físicos y Staff Técnico"
            subtitle="Actualización metodológica, control seguro de cargas, pedagogía infanto-juvenil y talleres de análisis para entrenadores."
          />
        </div>
      )}

      {/* Modal Adjuntos de Fase */}
      {phaseMediaModalId && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPhaseMediaModalId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`${cardCls} w-full max-w-xl p-5 space-y-4 text-xs`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2.5">
              <h3 className="font-display font-bold text-sm">
                Material Gráfico / Clips de Fase
              </h3>
              <button
                type="button"
                onClick={() => setPhaseMediaModalId(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <MediaAttachmentUploader
              attachments={phaseMediaDraft}
              onChange={setPhaseMediaDraft}
              isDark={isDark}
              label="Diagramas tácticos o clips de referencia"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPhaseMediaModalId(null)}
                className={btnSecondaryCls}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  saveEntityMedia(`centro_phase_${phaseMediaModalId}`, phaseMediaDraft);
                  setPhaseMediaModalId(null);
                  notify('Adjuntos guardados en la fase del Modelo de Juego.');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Guardar Adjuntos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
