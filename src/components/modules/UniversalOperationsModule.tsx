import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Filter,
  Layers,
  Play,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { SYSTEM_MODULES, UNIVERSAL_GESTIONES, UniversalGestionItem } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { UniversalExportButton } from '../shared/UniversalExportButton';

type HubTab = 'catalogo' | 'en_curso' | 'fijadas';

const PAGE_SIZE = 24;

const STAFF_OPTIONS = [
  'Administración',
  'Coordinación Deportiva',
  'Dirección Técnica',
  'Área Salud / Kinesiología',
  'Preparación Física',
];

function getChecklistForCategory(category: string): string[] {
  if (category.includes('Salud') || category.includes('Nutrición')) {
    return [
      'Verificar legajo médico y vigencia de certificado.',
      'Validar consentimiento o autorización de familia si es menor.',
      'Registrar observación clínica y fecha de próximo control.',
    ];
  }
  if (category.includes('Tesorería') || category.includes('Tienda')) {
    return [
      'Confirmar estado de cuenta y medio de pago habilitado en ARS$.',
      'Emitir comprobante oficial y asociar al legajo del socio.',
      'Sincronizar movimiento con el arqueo de caja del turno.',
    ];
  }
  if (category.includes('Seguridad')) {
    return [
      'Confirmar disponibilidad de brigada y elementos de emergencia.',
      'Verificar salidas de emergencia y puntos de encuentro señalizados.',
      'Registrar informe de cumplimiento en bitácora institucional.',
    ];
  }
  return [
    'Validar identidad y rol habilitado en la sede activa.',
    'Confirmar disponibilidad de cupo, espacio o recurso asignado.',
    'Notificar al responsable del sector al finalizar la gestión.',
  ];
}

export const UniversalOperationsModule: React.FC = () => {
  const {
    activeInstitution,
    user,
    navigateTo,
    moduleItems,
    createModuleItem,
    updateModuleItemStatus,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<HubTab>('catalogo');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [sectorFilter, setSectorFilter] = useState('Todos');
  const [slaFilter, setSlaFilter] = useState<'Todos' | 'Inmediato' | '24h' | '48h'>('Todos');
  const [page, setPage] = useState(1);

  const [selectedCode, setSelectedCode] = useState<string>(UNIVERSAL_GESTIONES[0].code);
  const [pinnedCodes, setPinnedCodes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_pinned_gestiones');
      return saved ? (JSON.parse(saved) as string[]) : ['GES-001', 'GES-005', 'GES-012', 'GES-019'];
    } catch {
      return ['GES-001', 'GES-005', 'GES-012'];
    }
  });

  // Quick Launch / Ticket creation state inside Inspector
  const [assignee, setAssignee] = useState(user?.displayName || 'Administración');
  const [notesDraft, setNotesDraft] = useState('');
  const [launchMedia, setLaunchMedia] = useState<MediaAttachment[]>([]);
  const [launchFeedback, setLaunchFeedback] = useState<string | null>(null);

  // Custom request modal
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState('Control Operativo');
  const [customSector, setCustomSector] = useState('Fútbol Profesional');
  const [customNote, setCustomNote] = useState('');
  const [customMedia, setCustomMedia] = useState<MediaAttachment[]>([]);

  const categories = useMemo(
    () => ['Todas', ...Array.from(new Set(UNIVERSAL_GESTIONES.map((g) => g.category)))],
    []
  );
  const sectors = useMemo(
    () => ['Todos', ...Array.from(new Set(UNIVERSAL_GESTIONES.map((g) => g.sector)))],
    []
  );

  const immediateCount = useMemo(
    () => UNIVERSAL_GESTIONES.filter((g) => g.sla === 'Inmediato').length,
    []
  );

  const activeRequests = useMemo(
    () =>
      moduleItems.filter(
        (i) =>
          !i.deleted &&
          i.institutionId === activeInstitution.id &&
          i.moduleId === 'gestion_universal'
      ),
    [moduleItems, activeInstitution.id]
  );

  const filteredGestiones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return UNIVERSAL_GESTIONES.filter((g) => {
      if (activeTab === 'fijadas' && !pinnedCodes.includes(g.code)) return false;
      if (categoryFilter !== 'Todas' && g.category !== categoryFilter) return false;
      if (sectorFilter !== 'Todos' && g.sector !== sectorFilter) return false;
      if (slaFilter !== 'Todos' && g.sla !== slaFilter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.sector.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.code.toLowerCase().includes(q)
      );
    });
  }, [activeTab, pinnedCodes, categoryFilter, sectorFilter, slaFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredGestiones.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedGestiones = useMemo(
    () => filteredGestiones.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredGestiones, safePage]
  );

  const selectedGestion: UniversalGestionItem | null = useMemo(() => {
    const found = UNIVERSAL_GESTIONES.find((g) => g.code === selectedCode);
    return found ?? filteredGestiones[0] ?? null;
  }, [selectedCode, filteredGestiones]);

  const targetModule = useMemo(
    () =>
      selectedGestion
        ? SYSTEM_MODULES.find((m) => m.id === selectedGestion.targetModuleId)
        : undefined,
    [selectedGestion]
  );

  const togglePin = (code: string) => {
    setPinnedCodes((prev) => {
      const next = prev.includes(code) ? prev.filter((c) => c !== code) : [code, ...prev];
      try {
        setCloudLocalItem('sportpro_pinned_gestiones', JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
  };

  const handleLaunchGestion = async (g: UniversalGestionItem) => {
    await createModuleItem({
      moduleId: 'gestion_universal',
      areaId: 'area_operacion',
      title: `${g.code} · ${g.title}`,
      subtitle: `${g.category} · ${g.sector} · Responsable: ${assignee}${
        notesDraft.trim() ? ` · ${notesDraft.trim()}` : ''
      }`,
      category: g.category,
      status: 'En proceso',
      metricValue: `SLA ${g.sla}`,
      mediaAttachments: launchMedia,
    });
    setNotesDraft('');
    setLaunchMedia([]);
    setLaunchFeedback(`Trámite ${g.code} iniciado en ${activeInstitution.code}.`);
    window.setTimeout(() => setLaunchFeedback(null), 4000);
  };

  const handleCreateCustomRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    await createModuleItem({
      moduleId: 'gestion_universal',
      areaId: 'area_operacion',
      title: customTitle.trim(),
      subtitle: `${customCategory} · ${customSector}${
        customNote.trim() ? ` · ${customNote.trim()}` : ''
      }`,
      category: customCategory,
      status: 'En proceso',
      metricValue: 'Personalizada',
      mediaAttachments: customMedia,
    });
    setCustomTitle('');
    setCustomNote('');
    setCustomMedia([]);
    setCustomModalOpen(false);
    setActiveTab('en_curso');
  };

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('Todas');
    setSectorFilter('Todos');
    setSlaFilter('Todos');
    setPage(1);
  };

  const surfaceCard = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const modalCard = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/10'
    : 'bg-slate-50 border-slate-200';

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Top Header */}
      <CrimsonSectionBanner
        title="Centro Universal de Gestiones"
        subtitle={`${activeInstitution.name} · ${activeInstitution.code} · Catálogo Maestro Configurable`}
        icon={<Layers className="w-5 h-5" />}
        helpId="gestion_universal"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('en_curso')}
                className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>En Curso ({activeRequests.length})</span>
              </button>
              <HelpInfoButton helpId="gestiones.btn_en_curso" label="Trámites en curso" size="xs" />
            </div>
            <BulkImportButton
              moduleId="registros_operacionales"
              operationalSubmoduleId="gestion_universal"
              variant="banner"
            />
            <UniversalExportButton
              variant="banner"
              label="Exportar / Imprimir"
              buildDocument={() => {
                const exportRequests = activeTab === 'en_curso' && activeRequests.length > 0;
                if (exportRequests) {
                  return {
                    fileBaseName: `gestiones_en_curso_${activeInstitution.code}`,
                    title: 'Trámites y Gestiones en Curso',
                    subtitle: `${activeInstitution.name} · Centro Universal de Gestiones`,
                    metadata: [
                      { label: 'Sede', value: activeInstitution.name },
                      { label: 'Código', value: activeInstitution.code },
                      { label: 'Trámites activos', value: String(activeRequests.length) },
                    ],
                    kpis: [
                      { label: 'En curso', value: String(activeRequests.length) },
                      { label: 'Catálogo total', value: String(UNIVERSAL_GESTIONES.length) },
                      { label: 'SLA inmediato', value: String(immediateCount) },
                    ],
                    columns: [
                      { key: 'title', label: 'Trámite', width: 32 },
                      { key: 'subtitle', label: 'Detalle / Responsable', width: 38 },
                      { key: 'category', label: 'Categoría', width: 18 },
                      { key: 'metricValue', label: 'SLA / Prioridad', width: 16 },
                      { key: 'status', label: 'Estado', width: 16 },
                      { key: 'createdAt', label: 'Fecha', width: 16 },
                    ],
                    rows: activeRequests.map((r) => ({
                      title: r.title,
                      subtitle: r.subtitle || '-',
                      category: r.category || '-',
                      metricValue: r.metricValue || '-',
                      status: r.status,
                      createdAt: r.createdAt ? r.createdAt.slice(0, 10) : '-',
                    })),
                    checklist: selectedGestion ? getChecklistForCategory(selectedGestion.category) : undefined,
                    blankRowCount: 16,
                  };
                }
                return {
                  fileBaseName: `catalogo_gestiones_${activeInstitution.code}`,
                  title: 'Catálogo Universal de Gestiones',
                  subtitle: `${activeInstitution.name} · ${filteredGestiones.length} operaciones filtradas`,
                  metadata: [
                    { label: 'Sede', value: activeInstitution.name },
                    { label: 'Categoría', value: categoryFilter },
                    { label: 'Rubro', value: sectorFilter },
                    { label: 'SLA', value: slaFilter },
                  ],
                  kpis: [
                    { label: 'Operaciones visibles', value: String(filteredGestiones.length) },
                    { label: 'Total catálogo', value: String(UNIVERSAL_GESTIONES.length) },
                    { label: 'En curso', value: String(activeRequests.length) },
                  ],
                  columns: [
                    { key: 'code', label: 'Código', width: 12 },
                    { key: 'title', label: 'Gestión', width: 36 },
                    { key: 'category', label: 'Categoría', width: 22 },
                    { key: 'sector', label: 'Rubro', width: 22 },
                    { key: 'sla', label: 'SLA', width: 14 },
                  ],
                  rows: filteredGestiones.map((g) => ({
                    code: g.code,
                    title: g.title,
                    category: g.category,
                    sector: g.sector,
                    sla: g.sla,
                  })),
                  checklist: selectedGestion ? getChecklistForCategory(selectedGestion.category) : undefined,
                  blankRowCount: 16,
                };
              }}
            />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCustomModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white text-rose-800 hover:bg-rose-50 transition-colors text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Solicitud</span>
              </button>
              <HelpInfoButton helpId="gestiones.btn_nueva" label="Nueva Solicitud" size="xs" />
            </div>
          </div>
        }
      />

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Operaciones del Catálogo"
          value={UNIVERSAL_GESTIONES.length}
          subtitle={`${sectors.length - 1} rubros · ${categories.length - 1} áreas`}
          subtitleAccent
          accentColor="#C83246"
          visualKey="gestión catálogo módulo"
          indexSeed={0}
          icon={<Layers className="w-3.5 h-3.5" />}
          helpId="gestiones.kpi_catalogo"
        />
        <NeonKpiCard
          label="Resolución Inmediata"
          value={immediateCount}
          subtitle="Gestiones con SLA Inmediato"
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="cumplimiento vivo"
          indexSeed={1}
          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
          helpId="gestiones.kpi_inmediata"
        />
        <NeonKpiCard
          label="Trámites Activos en Sede"
          value={activeRequests.filter((r) => r.status !== 'Completada').length}
          subtitle={`${activeRequests.filter((r) => r.status === 'Completada').length} completados`}
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="campus sede administración"
          indexSeed={2}
          icon={<ClipboardCheck className="w-3.5 h-3.5" />}
          helpId="gestiones.kpi_activos"
        />
        <NeonKpiCard
          label="Accesos Fijados"
          value={pinnedCodes.length}
          subtitle="Atajos frecuentes de gestión"
          subtitleAccent
          accentColor="#735EC2"
          visualKey="trofeo favoritos"
          indexSeed={3}
          icon={<Star className="w-3.5 h-3.5" />}
          helpId="gestiones.kpi_fijadas"
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex flex-wrap items-center gap-0.5 p-1 rounded-lg border text-xs ${
            isDark ? 'bg-[#0B0E14] border-white/10' : 'bg-slate-100 border-slate-200'
          }`}
        >
          {([
            { id: 'catalogo', label: 'Catálogo Maestro', count: UNIVERSAL_GESTIONES.length, helpId: 'gestiones.tab_catalogo' },
            { id: 'fijadas', label: 'Fijadas', count: pinnedCodes.length, helpId: 'gestiones.tab_fijadas' },
            { id: 'en_curso', label: 'Trámites en Curso', count: activeRequests.length, helpId: 'gestiones.tab_en_curso' },
          ] as const).map((tab) => (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  activeTab === tab.id
                    ? isDark
                      ? 'bg-[#182032] text-white'
                      : 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] tabular-nums opacity-75">{tab.count}</span>
              </button>
              <HelpInfoButton helpId={tab.helpId} label={tab.label} size="xs" />
            </div>
          ))}
        </div>

        {launchFeedback && (
          <p className="text-xs font-medium text-emerald-500">{launchFeedback}</p>
        )}
      </div>

      {/* CATALOGO & FIJADAS WORKBENCH */}
      {(activeTab === 'catalogo' || activeTab === 'fijadas') && (
        <div className="space-y-4">
          {/* Multi-Facet Filter Bar */}
          <div
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`p-3 flex flex-wrap items-center gap-2.5 ${surfaceCard}`}
          >
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por operación, rubro o área..."
                className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs outline-none focus:border-rose-500 transition-colors ${subtleSurface}`}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Filtrar por categoría"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${subtleSurface}`}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'Todas' ? 'Todas las categorías' : c}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Filtrar por rubro o disciplina"
              value={sectorFilter}
              onChange={(e) => {
                setSectorFilter(e.target.value);
                setPage(1);
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${subtleSurface}`}
            >
              {sectors.map((s) => (
                <option key={s} value={s}>
                  {s === 'Todos' ? 'Todos los rubros' : s}
                </option>
              ))}
            </select>

            <div
              className={`flex items-center p-0.5 rounded-lg border text-xs ${
                isDark ? 'bg-[#0B0E14] border-white/10' : 'bg-slate-50 border-slate-200'
              }`}
            >
              {(['Todos', 'Inmediato', '24h', '48h'] as const).map((sla) => (
                <button
                  key={sla}
                  type="button"
                  onClick={() => {
                    setSlaFilter(sla);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    slaFilter === sla
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {sla === 'Todos' ? 'Todo SLA' : sla}
                </button>
              ))}
            </div>
          </div>

          {/* Master-Detail Split View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Paginated Operations List */}
            <div
              style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
              className={`lg:col-span-7 overflow-hidden ${surfaceCard}`}
            >
              <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums">
                  {filteredGestiones.length} operaciones coincidentes
                </span>
                <span className="font-mono tabular-nums">
                  Página {safePage} de {totalPages}
                </span>
              </div>

              {paginatedGestiones.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <Layers className="w-8 h-8 text-slate-400 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">Sin operaciones coincidentes</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Prueba ajustando los filtros de categoría, rubro o búsqueda.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className={`px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                      isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Restablecer filtros
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-white/10">
                  {paginatedGestiones.map((g) => {
                    const isSelected = selectedGestion?.code === g.code;
                    const isPinned = pinnedCodes.includes(g.code);
                    return (
                      <div
                        key={g.code}
                        className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                          isSelected
                            ? isDark
                              ? 'bg-[#182032]'
                              : 'bg-slate-100/80'
                            : isDark
                            ? 'hover:bg-white/[0.03]'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedCode(g.code)}
                          className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                        >
                          <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{g.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{g.sector}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-mono tabular-nums ${
                                g.sla === 'Inmediato' ? 'text-emerald-500 font-medium' : ''
                              }`}
                            >
                              SLA {g.sla}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm font-medium truncate">{g.title}</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => togglePin(g.code)}
                          title={isPinned ? 'Quitar de fijadas' : 'Fijar operación'}
                          className={`p-2 rounded-lg cursor-pointer shrink-0 ${
                            isPinned ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${isPinned ? 'fill-amber-400' : ''}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination Footer */}
              {totalPages > 1 && (
                <div className="px-4 py-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 disabled:opacity-40 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Anterior</span>
                  </button>

                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredGestiones.length)} de{' '}
                    {filteredGestiones.length}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 disabled:opacity-40 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Right: Operation Inspector & Launcher */}
            <div className="lg:col-span-5">
              {selectedGestion ? (
                <div
                  style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
                  className={`p-5 space-y-5 ${surfaceCard}`}
                >
                  <div className="space-y-2 pb-4 border-b border-slate-200 dark:border-white/10">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-rose-500">
                        SLA {selectedGestion.sla}
                      </span>
                      <span>{selectedGestion.sector}</span>
                    </div>
                    <h2 className="text-lg font-display font-bold leading-snug">
                      {selectedGestion.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Categoría: {selectedGestion.category} · Módulo destino:{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {targetModule?.title ?? selectedGestion.targetModuleId}
                      </span>
                    </p>
                  </div>

                  {/* Checklist */}
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-rose-500" />
                      <span>Protocolo Operativo Sugerido</span>
                    </p>
                    <ol className="space-y-1.5 text-slate-600 dark:text-slate-300 list-decimal list-inside">
                      {getChecklistForCategory(selectedGestion.category).map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  {/* Quick Launch Form */}
                  <div className={`p-4 rounded-xl border space-y-3 text-xs ${subtleSurface}`}>
                    <p className="font-semibold">Iniciar Trámite en {activeInstitution.code}</p>
                    <div>
                      <label className="block text-slate-500 dark:text-slate-400 mb-1">
                        Responsable asignado
                      </label>
                      <select
                        value={assignee}
                        onChange={(e) => setAssignee(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg border text-xs ${surfaceCard}`}
                      >
                        {STAFF_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-slate-400 mb-1">
                        Referencia o persona involucrada (opcional)
                      </label>
                      <input
                        type="text"
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        placeholder="Ej. Sub-20 · Mateo Valenzuela"
                        className={`w-full px-3 py-2 rounded-lg border text-xs outline-none focus:border-rose-500 transition-colors ${surfaceCard}`}
                      />
                    </div>
                    <MediaAttachmentUploader
                      compact
                      isDark={isDark}
                      label="Adjuntar Foto, Video o GIF al trámite"
                      attachments={launchMedia}
                      onChange={setLaunchMedia}
                    />
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleLaunchGestion(selectedGestion)}
                        className="flex-1 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Iniciar Trámite</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo(selectedGestion.targetModuleId)}
                        className={`py-2 px-3 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${
                          isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-white'
                        }`}
                      >
                        <span>Ir al módulo</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
                  className={`p-6 text-center text-xs text-slate-500 ${surfaceCard}`}
                >
                  Selecciona una operación del catálogo para ver su protocolo e iniciarla.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EN CURSO TRACKER */}
      {activeTab === 'en_curso' && (
        <div
          style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
          className={`overflow-hidden ${surfaceCard}`}
        >
          <div className="p-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-display font-bold">Trámites y Solicitudes en Curso</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seguimiento operativo de gestiones iniciadas en {activeInstitution.name}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
            >
              + Nueva Solicitud
            </button>
          </div>

          {activeRequests.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <ClipboardCheck className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold">No hay trámites iniciados aún</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Selecciona cualquier operación del Catálogo Maestro e inicia un trámite, o crea una solicitud personalizada.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('catalogo')}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
              >
                Explorar Catálogo
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {activeRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span
                        className={`font-semibold ${
                          req.status === 'Completada'
                            ? 'text-emerald-500'
                            : req.status === 'Aprobada'
                            ? 'text-sky-500'
                            : 'text-amber-500'
                        }`}
                      >
                        {req.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{req.category || 'Gestión Universal'}</span>
                      {req.metricValue && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{req.metricValue}</span>
                        </>
                      )}
                      {req.dateStr && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{req.dateStr}</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold truncate">{req.title}</p>
                    {req.subtitle && (
                      <p className="text-slate-500 dark:text-slate-400 truncate">{req.subtitle}</p>
                    )}
                    <MediaAttachmentGallery entityId={req.id} compact />
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(['En proceso', 'Aprobada', 'Completada'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateModuleItemStatus(req.id, st)}
                        className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                          req.status === st
                            ? st === 'Completada'
                              ? 'border-emerald-500 bg-emerald-600 text-white'
                              : 'border-rose-500 bg-rose-600 text-white'
                            : isDark
                            ? 'border-white/10 text-slate-400 hover:border-white/25'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {st === 'Completada' ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> {st}
                          </span>
                        ) : (
                          st
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CUSTOM REQUEST MODAL */}
      {customModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCustomRequest}
            className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl ${modalCard}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-display font-bold">Nueva Solicitud Operativa</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Registra una gestión personalizada para {activeInstitution.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">
                  Título de la gestión
                </label>
                <input
                  type="text"
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Ej. Habilitación extraordinaria viaje Sub-17"
                  className={`w-full px-3 py-2 rounded-lg border outline-none focus:border-rose-500 transition-colors ${subtleSurface}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Categoría</label>
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {categories
                      .filter((c) => c !== 'Todas')
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">
                    Rubro / Disciplina
                  </label>
                  <select
                    value={customSector}
                    onChange={(e) => setCustomSector(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {sectors
                      .filter((s) => s !== 'Todos')
                      .map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">
                  Detalle / Observaciones
                </label>
                <textarea
                  rows={3}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Contexto, documentación requerida o fecha límite..."
                  className={`w-full px-3 py-2 rounded-lg border resize-none outline-none focus:border-rose-500 transition-colors ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                isDark={isDark}
                label="Adjuntar Foto, Video o GIF"
                attachments={customMedia}
                onChange={setCustomMedia}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className={`px-4 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
              >
                Registrar Solicitud
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
