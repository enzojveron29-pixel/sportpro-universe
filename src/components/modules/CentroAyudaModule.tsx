import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Edit3,
  ExternalLink,
  FileText,
  FolderTree,
  HelpCircle,
  History,
  Layers,
  LifeBuoy,
  Lightbulb,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useHelpCenter } from '../../context/HelpCenterContext';
import { useSportPro } from '../../context/SportProContext';
import { HELP_SUBFUNCTION_ENTITIES } from '../../data/helpCatalog';
import { ALL_PLATFORM_FUNCTIONS } from '../../lib/platformCatalogExplorer';
import type {
  HelpArticleEntity,
  HelpArticleStatus,
  HelpDetailPreference,
  HelpHubSectionId,
  HelpModalityLevel,
} from '../../types/helpCenter';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { CrimsonSectionBanner } from './shared/NeonArenaCard';

const HUB_SECTIONS: Array<{ id: HelpHubSectionId; label: string; icon: React.ReactNode }> = [
  { id: 'manual_general', label: 'Manual general', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'guia_inicio', label: 'Guía de inicio', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'buscador', label: 'Buscador inteligente', icon: <Search className="w-3.5 h-3.5" /> },
  { id: 'areas', label: 'Todas las áreas', icon: <FolderTree className="w-3.5 h-3.5" /> },
  { id: 'modulos', label: 'Todos los módulos', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'funciones', label: 'Catálogo de funciones', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'subfunciones', label: 'Subfunciones y campos', icon: <Settings className="w-3.5 h-3.5" /> },
  { id: 'tutoriales', label: 'Tutoriales guiados', icon: <Play className="w-3.5 h-3.5" /> },
  { id: 'ejemplos', label: 'Ejemplos prácticos', icon: <Lightbulb className="w-3.5 h-3.5" /> },
  { id: 'faqs', label: 'Preguntas frecuentes', icon: <HelpCircle className="w-3.5 h-3.5" /> },
  { id: 'problemas', label: 'Solución de problemas', icon: <Wrench className="w-3.5 h-3.5" /> },
  { id: 'glosario', label: 'Glosario del sistema', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'novedades', label: 'Novedades', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  { id: 'cambios', label: 'Historial de cambios', icon: <History className="w-3.5 h-3.5" /> },
  { id: 'soporte', label: 'Solicitud de asistencia', icon: <LifeBuoy className="w-3.5 h-3.5" /> },
];

export const CentroAyudaModule: React.FC = () => {
  const {
    activeHubTab,
    setActiveHubTab,
    activeHubSection,
    setActiveHubSection,
    openHelp,
    userPrefs,
    updateUserPrefs,
    resetUserPrefs,
    tutorials,
    startTutorial,
    searchArticles,
    logUnansweredSearch,
    resolveArticle,
    allModuleArticles,
    allFaqs,
    glossary,
    changelog,
    areas,
    modules,
    curatedArticles,
    customArticles,
    coverageReport,
    globalSettings,
    canAdministerHelp,
    updateGlobalSettings,
    saveAdminArticle,
    feedbackList,
    setFeedbackItemStatus,
    versionHistory,
    analyticsStats,
    unansweredQueries,
  } = useHelpCenter();

  const { user, activeInstitution, effectiveRole, isModuleAllowed, navigateTo } = useSportPro();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('all');
  const [functionSearch, setFunctionSearch] = useState('');
  const [faqSearch, setFaqSearch] = useState('');
  const [glossarySearch, setGlossarySearch] = useState('');

  // Admin CMS local editor states
  const [coverageFilter, setCoverageFilter] = useState<
    'all' | 'curated' | 'dynamic_synced' | 'pending_review' | 'draft' | 'undocumented'
  >('all');
  const [editingArticle, setEditingArticle] = useState<HelpArticleEntity | null>(null);
  const [editorSaveNote, setEditorSaveNote] = useState('');
  const [cmsSavedBanner, setCmsSavedBanner] = useState<string | null>(null);
  const [newEditorEmail, setNewEditorEmail] = useState('');

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchArticles(searchQuery);
  }, [searchQuery, searchArticles]);

  const visibleSections = useMemo(
    () =>
      HUB_SECTIONS.filter(
        (s) => canAdministerHelp || !globalSettings.disabledSections.includes(s.id)
      ),
    [canAdministerHelp, globalSettings.disabledSections]
  );

  const filteredModules = useMemo(() => {
    return allModuleArticles.filter(
      (art) => selectedAreaFilter === 'all' || art.areaId === selectedAreaFilter
    );
  }, [allModuleArticles, selectedAreaFilter]);

  const filteredFunctions = useMemo(() => {
    const q = functionSearch.trim().toLowerCase();
    const list = ALL_PLATFORM_FUNCTIONS.filter((fn) => {
      if (!q) return true;
      return (
        fn.title.toLowerCase().includes(q) ||
        fn.code.toLowerCase().includes(q) ||
        fn.description.toLowerCase().includes(q) ||
        fn.hostModuleId.toLowerCase().includes(q)
      );
    });
    return list.slice(0, 60);
  }, [functionSearch]);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    if (!q) return allFaqs;
    return allFaqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q)
    );
  }, [allFaqs, faqSearch]);

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return glossary;
    return glossary.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
    );
  }, [glossary, glossarySearch]);

  const filteredCoverage = useMemo(() => {
    if (coverageFilter === 'all') return coverageReport;
    return coverageReport.filter((c) => c.coverageStatus === coverageFilter);
  }, [coverageReport, coverageFilter]);

  const topStats = useMemo(() => {
    const statsList = Object.values(analyticsStats);
    const totalViews = statsList.reduce((sum, s) => sum + s.viewsCount, 0);
    const totalHelpful = statsList.reduce((sum, s) => sum + s.helpfulCount, 0);
    const totalNotHelpful = statsList.reduce((sum, s) => sum + s.notHelpfulCount, 0);
    const totalTutorials = statsList.reduce((sum, s) => sum + s.tutorialStarts, 0);
    const openFeedbackCount = feedbackList.filter((f) => f.status === 'open').length;
    const sortedByViews = [...statsList].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 8);
    return {
      totalViews,
      totalHelpful,
      totalNotHelpful,
      totalTutorials,
      openFeedbackCount,
      sortedByViews,
    };
  }, [analyticsStats, feedbackList]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim() && searchResults.length === 0) {
      logUnansweredSearch(searchQuery);
    }
    setActiveHubSection('buscador');
  };

  const handleOpenCmsEditor = (helpId: string) => {
    const art = resolveArticle(helpId);
    setEditingArticle({ ...art });
    setEditorSaveNote('');
    setCmsSavedBanner(null);
  };

  const handleSaveCmsArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle) return;
    await saveAdminArticle(
      editingArticle,
      editorSaveNote.trim() || `Edición de ficha ${editingArticle.id}`
    );
    setCmsSavedBanner(`Ficha "${editingArticle.functionName}" guardada y versionada.`);
    setEditingArticle(null);
  };

  return (
    <div className="space-y-6">
      <CrimsonSectionBanner
        title="Centro de Información y Ayuda Inteligente"
        subtitle={`${activeInstitution.name} · Rol activo: ${effectiveRole} · Documentación contextual, tutoriales y soporte`}
        icon={<BookOpen className="w-5 h-5" />}
        rightSlot={
          <div className="flex items-center gap-2">
            <HelpInfoButton helpId="centro_ayuda" alwaysShow label="Guía del Centro" showLabel />
          </div>
        }
      />

      {/* Main 3 Workspace Modes: Centro / Mis Preferencias / Admin & Analíticas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveHubTab('hub')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeHubTab === 'hub'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Centro de Documentación (15 secciones)
          </button>
          <button
            type="button"
            onClick={() => setActiveHubTab('preferencias')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeHubTab === 'preferencias'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Mis Preferencias de Ayuda
          </button>
          {canAdministerHelp && (
            <button
              type="button"
              onClick={() => setActiveHubTab('admin')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                activeHubTab === 'admin'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Administración, CMS y Analíticas
            </button>
          )}
        </div>

        {/* Universal natural-language help search bar */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto sm:min-w-[320px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeHubTab !== 'hub') setActiveHubTab('hub');
                if (activeHubSection !== 'buscador') setActiveHubSection('buscador');
              }}
              placeholder="Pregunta o error: ej. ¿cómo crear usuario?, ARS$, QR..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Buscar
          </button>
        </form>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: CENTRAL 15-SECTION HELP HUB */}
      {/* ===================================================================== */}
      {activeHubTab === 'hub' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Navigation of the 15 Sections */}
          <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2.5 space-y-1">
            <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Secciones del Manual
            </p>
            {visibleSections.map((sec) => {
              const active = activeHubSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveHubSection(sec.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer text-left ${
                    active
                      ? 'bg-sky-600 text-white font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {sec.icon}
                    <span className="truncate">{sec.label}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                </button>
              );
            })}
          </aside>

          {/* Main Section Content */}
          <div className="lg:col-span-9 space-y-5 min-w-0">
            {/* 1. MANUAL GENERAL */}
            {activeHubSection === 'manual_general' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Manual General de SPORTPRO UNIVERSE
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                      Este Centro reúne documentación viva de cada área, módulo, función y campo del sistema. Pulsa cualquier ícono azul (i) desde la pantalla donde estés trabajando para abrir su explicación exacta sin perder tus datos cargados.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startTutorial('tut_centro_ayuda', true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Tour de este Centro
                  </button>
                </div>

                {/* Real summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Áreas cubiertas</p>
                    <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {areas.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Módulos documentados</p>
                    <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {modules.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Funciones catalogadas</p>
                    <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {ALL_PLATFORM_FUNCTIONS.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Tutoriales interactivos</p>
                    <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {tutorials.length}
                    </p>
                  </div>
                </div>

                {/* 6 reading modalities overview */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    6 Modos de lectura en cada botón (i)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    {[
                      { title: '1. Rápida', desc: 'Resumen inmediato de qué es, para qué sirve y resultado esperado.' },
                      { title: '2. Completa (A–O)', desc: 'Manual integral de 15 apartados: funcionamiento interno, pasos, errores y buenas prácticas.' },
                      { title: '3. Tutorial paso a paso', desc: 'Instrucciones secuenciales con posibilidad de iniciar Tour Guiado en vivo.' },
                      { title: '4. Ejemplo práctico', desc: 'Caso realista completo con datos de entrada e interpretación.' },
                      { title: '5. Solución de problemas', desc: 'Causas frecuentes de error, bloqueos de validación y soluciones concretas.' },
                      { title: '6. Notas técnicas', desc: 'ID único, roles autorizados por RBAC, campos clave y trazabilidad.' },
                    ].map((item) => (
                      <div
                        key={item.title}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40"
                      >
                        <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick jump cards */}
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveHubSection('guia_inicio')}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-xs font-semibold cursor-pointer"
                  >
                    Ir a Guía de Inicio
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveHubSection('tutoriales')}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-xs font-semibold cursor-pointer"
                  >
                    Ver Tutoriales Guiados
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveHubTab('preferencias')}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-xs font-semibold cursor-pointer"
                  >
                    Personalizar mis Preferencias
                  </button>
                </div>
              </div>
            )}

            {/* 2. GUÍA DE INICIO */}
            {activeHubSection === 'guia_inicio' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Guía de Inicio para Nuevos Usuarios ({effectiveRole})
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Sigue este recorrido recomendado para comenzar a operar con seguridad en {activeInstitution.name}:
                </p>
                <ol className="space-y-3 text-xs">
                  {[
                    {
                      title: 'Verifica tu sede e institución activa',
                      desc: 'En la barra superior derecha confirma siempre el nombre de tu institución antes de registrar personas, asistencias o movimientos en ARS$.',
                      helpId: 'chrome.institution_switcher',
                    },
                    {
                      title: 'Explora el Tablero Principal (Inicio)',
                      desc: 'Visualiza los indicadores de asistencia, recaudación en ARS$, calendario del día y accesos rápidos autorizados para tu rol.',
                      helpId: 'dashboard',
                    },
                    {
                      title: 'Consulta Personas o Inscripción Integral',
                      desc: 'Busca por DNI antes de crear legajos nuevos para evitar duplicados y verifica tutorías si el deportista es menor de edad.',
                      helpId: 'inscripcion_integral',
                    },
                    {
                      title: 'Toma asistencia diaria con Planilla o QR',
                      desc: 'Registra ingresos en segundos desde Asistencia utilizando el lector de Pasaporte del Socio o marcado manual.',
                      helpId: 'asistencia',
                    },
                    {
                      title: 'Conoce dónde pulsar ante emergencias',
                      desc: 'Recuerda que Emergencias / SOS está siempre accesible sin importar tu nivel de preferencias de ayuda.',
                      helpId: 'emergencias',
                    },
                  ].map((step, i) => (
                    <li
                      key={step.title}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-lg bg-sky-600 text-white font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {i + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white text-sm">{step.title}</p>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">{step.desc}</p>
                        </div>
                      </div>
                      <HelpInfoButton helpId={step.helpId} alwaysShow />
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* 3. BUSCADOR INTELIGENTE */}
            {activeHubSection === 'buscador' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Buscador Inteligente de Ayuda
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Escribe preguntas naturales, errores o palabras clave. Los resultados respetan automáticamente tu perfil RBAC ({effectiveRole}).
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {[
                    '¿cómo crear usuario?',
                    '¿por qué no puedo guardar?',
                    '¿dónde cargar asistencia QR?',
                    'cuotas y caja en ARS$',
                    'asignar permisos RBAC',
                    'emergencias y apto médico',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setSearchQuery(sample)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                {!searchQuery.trim() ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                    Ingresa una consulta en el buscador superior o selecciona una pregunta frecuente de ejemplo.
                  </p>
                ) : searchResults.length === 0 ? (
                  <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20 space-y-2 text-xs">
                    <p className="font-semibold text-amber-900 dark:text-amber-100">
                      No encontramos coincidencias exactas para “{searchQuery}”.
                    </p>
                    <p className="text-amber-800 dark:text-amber-200">
                      Puedes registrar tu duda en Mesa de Ayuda o revisar el listado completo de Módulos y Funciones.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          logUnansweredSearch(searchQuery);
                          setActiveHubSection('soporte');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                      >
                        Solicitar asistencia humana
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {searchResults.map((res) => (
                      <div
                        key={res.article.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                            {res.article.areaName} · {res.article.moduleName} · {res.matchReason}
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {res.article.functionName}
                            {res.article.subfunctionName ? ` — ${res.article.subfunctionName}` : ''}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {res.article.quickSummary}
                          </p>
                          {!res.accessible && (
                            <p className="text-[11px] text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Solo lectura documental: este módulo requiere otro rol RBAC.
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openHelp(res.article.id)}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Abrir ficha
                          </button>
                          {res.accessible &&
                            res.article.moduleId !== 'centro_ayuda' &&
                            isModuleAllowed(res.article.moduleId) && (
                              <button
                                type="button"
                                onClick={() => navigateTo(res.article.moduleId)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                              >
                                Ir a la función
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. TODAS LAS ÁREAS */}
            {activeHubSection === 'areas' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Todas las Áreas del Sistema ({areas.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {areas.map((area) => {
                    const modCount = modules.filter((m) => m.areaId === area.id).length;
                    return (
                      <div
                        key={area.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            Área #{area.number} · {modCount} módulos
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                            {area.name}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                            {area.description}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAreaFilter(area.id);
                              setActiveHubSection('modulos');
                            }}
                            className="mt-2 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                          >
                            Ver módulos de esta área →
                          </button>
                        </div>
                        <HelpInfoButton helpId={`area:${area.id}`} alwaysShow />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. TODOS LOS MÓDULOS */}
            {activeHubSection === 'modulos' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Todos los Módulos ({filteredModules.length})
                  </h2>
                  <select
                    value={selectedAreaFilter}
                    onChange={(e) => setSelectedAreaFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="all">Todas las áreas ({areas.length})</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        #{a.number} {a.shortName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredModules.map((art) => {
                    const allowed =
                      art.moduleId === 'centro_ayuda' || isModuleAllowed(art.moduleId);
                    return (
                      <div
                        key={art.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                              {art.areaName}
                            </p>
                            <HelpInfoButton helpId={art.id} alwaysShow size="xs" />
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                            {art.moduleName}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                            {art.quickSummary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
                          <button
                            type="button"
                            onClick={() => openHelp(art.id, 'complete')}
                            className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                          >
                            Ficha completa A–O
                          </button>
                          {allowed ? (
                            <button
                              type="button"
                              onClick={() => navigateTo(art.moduleId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Abrir
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Restringido por rol
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 6. CATÁLOGO DE FUNCIONES */}
            {activeHubSection === 'funciones' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Catálogo de Funciones ({ALL_PLATFORM_FUNCTIONS.length})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Mostrando hasta 60 resultados filtrados con su categoría y módulo anfitrión.
                    </p>
                  </div>
                  <input
                    type="text"
                    value={functionSearch}
                    onChange={(e) => setFunctionSearch(e.target.value)}
                    placeholder="Filtrar por nombre, categoría o módulo..."
                    className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs min-w-[220px]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {filteredFunctions.map((fn) => (
                    <div
                      key={fn.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                          {fn.categoryTitle} · {fn.hostModuleId}
                        </p>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                          {fn.title}
                        </h3>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                          {fn.description}
                        </p>
                      </div>
                      <HelpInfoButton helpId={`fn:${fn.id}`} alwaysShow size="xs" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. SUBFUNCIONES Y CAMPOS */}
            {activeHubSection === 'subfunciones' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Catálogo de Subfunciones, Campos y Botones ({HELP_SUBFUNCTION_ENTITIES.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {HELP_SUBFUNCTION_ENTITIES.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {sub.kind} · {sub.id}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                          {sub.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                          {sub.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openHelp(sub.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        Abrir
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. TUTORIALES INTERACTIVOS */}
            {activeHubSection === 'tutoriales' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Tutoriales Interactivos Guiados ({tutorials.length})
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Ejecuta recorridos guiados sobre pantallas reales con Modo Simulación Segura, pausa y reinicio en cualquier paso.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {tutorials.map((tut) => {
                    const allowed =
                      tut.moduleId === 'centro_ayuda' || isModuleAllowed(tut.moduleId);
                    return (
                      <div
                        key={tut.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <p className="text-[11px] font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                            {tut.steps.length} pasos · ~{tut.estimatedMinutes} min · {tut.moduleId}
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                            {tut.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {tut.summary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => openHelp(tut.moduleId, 'tutorial')}
                            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                          >
                            Leer guía escrita
                          </button>
                          <button
                            type="button"
                            disabled={!allowed}
                            onClick={() => startTutorial(tut.id, true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Play className="w-3.5 h-3.5" />
                            {allowed ? 'Iniciar recorrido' : 'Requiere rol'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 9. EJEMPLOS PRÁCTICOS */}
            {activeHubSection === 'ejemplos' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Ejemplos Prácticos Paso a Paso
                </h2>
                <div className="space-y-3">
                  {curatedArticles.slice(0, 14).map((art) => (
                    <div
                      key={art.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                            {art.moduleName}
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {art.practicalExample.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => openHelp(art.id, 'example')}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer shrink-0"
                        >
                          Ver completo
                        </button>
                      </div>
                      <p><span className="font-semibold">Situación inicial:</span> {art.practicalExample.initialSituation}</p>
                      <p><span className="font-semibold">Resultado:</span> {art.practicalExample.expectedResult}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 10. PREGUNTAS FRECUENTES */}
            {activeHubSection === 'faqs' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Preguntas Frecuentes ({filteredFaqs.length})
                  </h2>
                  <input
                    type="text"
                    value={faqSearch}
                    onChange={(e) => setFaqSearch(e.target.value)}
                    placeholder="Filtrar dudas frecuentes..."
                    className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs min-w-[220px]"
                  />
                </div>
                <div className="space-y-2.5">
                  {filteredFaqs.map((faq) => (
                    <div
                      key={faq.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="font-bold text-slate-900 dark:text-white text-sm">{faq.question}</p>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{faq.answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openHelp(faq.helpId)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer shrink-0"
                      >
                        Ver ficha
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 11. SOLUCIÓN DE PROBLEMAS */}
            {activeHubSection === 'problemas' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Solución de Problemas y Errores Comunes
                </h2>
                <div className="space-y-3">
                  {curatedArticles
                    .filter((a) => a.commonErrors.length > 0)
                    .slice(0, 16)
                    .map((art) => (
                      <div
                        key={art.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white text-sm">
                            {art.moduleName} · {art.functionName}
                          </span>
                          <button
                            type="button"
                            onClick={() => openHelp(art.id, 'troubleshooting')}
                            className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer"
                          >
                            Ver diagnóstico
                          </button>
                        </div>
                        {art.commonErrors.map((err, i) => (
                          <div key={i} className="pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                            <p className="font-semibold text-rose-700 dark:text-rose-300">{err.problem}</p>
                            <p className="text-slate-600 dark:text-slate-300">Causa: {err.cause}</p>
                            <p className="text-emerald-700 dark:text-emerald-300">Solución: {err.solution}</p>
                          </div>
                        ))}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* 12. GLOSARIO */}
            {activeHubSection === 'glosario' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Glosario Técnico y Deportivo ({filteredGlossary.length})
                  </h2>
                  <input
                    type="text"
                    value={glossarySearch}
                    onChange={(e) => setGlossarySearch(e.target.value)}
                    placeholder="Buscar término (ACWR, ARS$, RBAC...)"
                    className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs min-w-[220px]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredGlossary.map((g) => (
                    <div
                      key={g.term}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">{g.term}</span>
                        <span className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                          {g.category}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{g.definition}</p>
                      {g.relatedModuleId && (
                        <button
                          type="button"
                          onClick={() => openHelp(g.relatedModuleId!)}
                          className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                        >
                          Ver módulo asociado →
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 13. NOVEDADES */}
            {activeHubSection === 'novedades' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Novedades de la Plataforma
                </h2>
                <div className="space-y-3">
                  {changelog.map((chg) => (
                    <div
                      key={chg.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{chg.title}</h3>
                        <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                          {chg.version} · {chg.dateISO}
                        </span>
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                        {chg.changes.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 14. HISTORIAL DE CAMBIOS */}
            {activeHubSection === 'cambios' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Historial de Cambios de Documentación
                </h2>
                {versionHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Las futuras actualizaciones editadas desde el CMS del Centro de Ayuda aparecerán registradas aquí con fecha, versión y autor.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {versionHistory.map((v) => (
                      <div
                        key={v.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {v.articleTitle} <span className="font-mono text-sky-600">v{v.version}</span>
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">{v.summary}</p>
                        </div>
                        <div className="text-right text-[11px] text-slate-500 shrink-0 font-mono tabular-nums">
                          <p>{v.editorName}</p>
                          <p>{v.createdAtISO.slice(0, 10)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 15. SOLICITUD DE ASISTENCIA */}
            {activeHubSection === 'soporte' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Solicitud de Asistencia y Mesa de Ayuda
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Si ninguna guía o tutorial resolvió tu caso, o necesitas habilitación de permisos RBAC o revisión técnica sobre {activeInstitution.name}, abre un ticket directamente en el módulo operativo de Mesa de Ayuda.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo('mesa_ayuda')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <LifeBuoy className="w-4 h-4" />
                    Abrir Mesa de Ayuda (Tickets)
                  </button>
                  <button
                    type="button"
                    onClick={() => openHelp('mesa_ayuda', 'complete')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Ver guía de cómo redactar un ticket
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: MIS PREFERENCIAS DE AYUDA (AISLAMIENTO ESTRICTO POR USUARIO) */}
      {/* ===================================================================== */}
      {activeHubTab === 'preferencias' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Configuración Personal del Centro de Información y Ayuda
                <HelpInfoButton helpId="config.preferencias_ayuda" alwaysShow />
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
                Todas estas opciones se guardan exclusivamente para tu usuario ({user?.displayName || 'Cuenta actual'}) en {activeInstitution.name}. No modifican permisos RBAC, validaciones ni la visibilidad de otros usuarios, y preservan siempre alertas obligatorias de seguridad.
              </p>
            </div>
            <button
              type="button"
              onClick={resetUserPrefs}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Restaurar configuración predeterminada
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(
              [
                {
                  key: 'showInfoButtons',
                  title: 'Mostrar botones de información (i) en pantallas y formularios',
                  desc: 'Si los ocultas, las advertencias de seguridad obligatorias seguirán visibles y podrás reactivarlos aquí o desde Herramientas.',
                },
                {
                  key: 'showTutorials',
                  title: 'Habilitar tutoriales guiados interactivos',
                  desc: 'Muestra botones para iniciar recorridos paso a paso desde las fichas y el Centro de Ayuda.',
                },
                {
                  key: 'autoSuggestions',
                  title: 'Mostrar sugerencias automáticas contextuales',
                  desc: 'Presenta una barra discreta con ayuda relevante cuando detecta un flujo crítico o bloqueo de validación.',
                },
                {
                  key: 'orientationMessages',
                  title: 'Mostrar mensajes de orientación al entrar a un módulo',
                  desc: 'Explica brevemente el propósito de pantallas que visitas por primera vez.',
                },
                {
                  key: 'hoverExplanations',
                  title: 'Explicaciones rápidas al pasar el cursor sobre íconos (i)',
                  desc: 'Muestra el resumen rápido en tooltip antes de hacer clic.',
                },
                {
                  key: 'guidedToursEnabled',
                  title: 'Permitir recorridos iniciales automáticos',
                  desc: 'Ofrece recorridos de bienvenida en módulos operativos clave.',
                },
                {
                  key: 'reShowViewed',
                  title: 'Volver a mostrar ayudas ya vistas',
                  desc: 'Si lo desactivas, las orientaciones de módulos que ya consultaste no volverán a sugerirse automáticamente.',
                },
              ] as const
            ).map((opt) => {
              const checked = userPrefs[opt.key];
              return (
                <label
                  key={opt.key}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{opt.title}</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {opt.desc}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateUserPrefs({ [opt.key]: e.target.checked })}
                    className="w-4 h-4 accent-sky-600 mt-0.5 shrink-0 cursor-pointer"
                  />
                </label>
              );
            })}
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Nivel de detalle predeterminado al abrir un botón (i)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                Igual podrás cambiar entre los 6 modos dentro de cada ventana de ayuda.
              </p>
            </div>
            <select
              value={userPrefs.defaultDetailLevel}
              onChange={(e) =>
                updateUserPrefs({ defaultDetailLevel: e.target.value as HelpDetailPreference })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
            >
              <option value="basica">Básica (Explicación rápida)</option>
              <option value="detallada">Detallada (Ficha completa A–O)</option>
              <option value="avanzada">Avanzada (Notas técnicas y RBAC)</option>
            </select>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: ADMINISTRACIÓN, CMS, AUDITORÍA DE COBERTURA Y ANALÍTICAS */}
      {/* ===================================================================== */}
      {activeHubTab === 'admin' && canAdministerHelp && (
        <div className="space-y-6">
          {cmsSavedBanner && (
            <div className="p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
              <span>{cmsSavedBanner}</span>
              <button
                type="button"
                onClick={() => setCmsSavedBanner(null)}
                className="underline cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {/* Analytics KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Consultas registradas</p>
              <p className="font-mono text-2xl font-bold tabular-nums mt-1">{topStats.totalViews}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Votos útiles</p>
              <p className="font-mono text-2xl font-bold text-emerald-600 tabular-nums mt-1">
                {topStats.totalHelpful}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Reportes abiertos</p>
              <p className="font-mono text-2xl font-bold text-amber-600 tabular-nums mt-1">
                {topStats.openFeedbackCount}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Tutoriales iniciados</p>
              <p className="font-mono text-2xl font-bold text-sky-600 tabular-nums mt-1">
                {topStats.totalTutorials}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Búsquedas sin respuesta</p>
              <p className="font-mono text-2xl font-bold text-rose-600 tabular-nums mt-1">
                {unansweredQueries.length}
              </p>
            </div>
          </div>

          {/* Global Governance Controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  Control Global del Sistema de Ayuda
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Activa/pausa ayudas no obligatorias globalmente, define niveles permitidos y autoriza editores de documentación.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={globalSettings.globalEnabled}
                  onChange={(e) => updateGlobalSettings({ globalEnabled: e.target.checked })}
                  className="w-4 h-4 accent-sky-600"
                />
                Sistema de ayuda habilitado globalmente
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="font-bold text-slate-900 dark:text-white">Niveles habilitados</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['quick', 'Rápida'],
                      ['complete', 'Completa A–O'],
                      ['tutorial', 'Tutorial'],
                      ['example', 'Ejemplo'],
                      ['troubleshooting', 'Problemas'],
                      ['advanced', 'Avanzada'],
                    ] as Array<[HelpModalityLevel, string]>
                  ).map(([lvl, label]) => {
                    const checked = globalSettings.allowedLevels.includes(lvl);
                    return (
                      <label key={lvl} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(new Set([...globalSettings.allowedLevels, lvl]))
                              : globalSettings.allowedLevels.filter((x) => x !== lvl);
                            if (next.length > 0) updateGlobalSettings({ allowedLevels: next });
                          }}
                          className="accent-sky-600"
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="font-bold text-slate-900 dark:text-white">
                  Editores autorizados adicionales (correos)
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    value={newEditorEmail}
                    onChange={(e) => setNewEditorEmail(e.target.value)}
                    placeholder="editor@club.com"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const mail = newEditorEmail.trim().toLowerCase();
                      if (!mail) return;
                      updateGlobalSettings({
                        authorizedEditorEmails: Array.from(
                          new Set([...globalSettings.authorizedEditorEmails, mail])
                        ),
                      });
                      setNewEditorEmail('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar
                  </button>
                </div>
                {globalSettings.authorizedEditorEmails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {globalSettings.authorizedEditorEmails.map((mail) => (
                      <button
                        key={mail}
                        type="button"
                        onClick={() =>
                          updateGlobalSettings({
                            authorizedEditorEmails: globalSettings.authorizedEditorEmails.filter(
                              (x) => x !== mail
                            ),
                          })
                        }
                        className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] hover:bg-rose-100 cursor-pointer"
                      >
                        {mail} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Inline CMS Editor if editing */}
          {editingArticle && (
            <form
              onSubmit={handleSaveCmsArticle}
              className="bg-white dark:bg-slate-900 border-2 border-sky-500/60 rounded-2xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Editando Ficha CMS: {editingArticle.id} (actual v{editingArticle.version})
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingArticle(null)}
                  className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold">Nombre de función</span>
                  <input
                    type="text"
                    value={editingArticle.functionName}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, functionName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Estado documental</span>
                  <select
                    value={editingArticle.status}
                    onChange={(e) =>
                      setEditingArticle({
                        ...editingArticle,
                        status: e.target.value as HelpArticleStatus,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="published">Publicada</option>
                    <option value="draft">Borrador</option>
                    <option value="pending_review">Pendiente de revisión</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Motivo del cambio (historial)</span>
                  <input
                    type="text"
                    value={editorSaveNote}
                    onChange={(e) => setEditorSaveNote(e.target.value)}
                    placeholder="Ej: Aclaración de requisito DNI..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold">Resumen rápido (tooltip y vista rápida)</span>
                  <textarea
                    rows={2}
                    value={editingArticle.quickSummary}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, quickSummary: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">B. ¿Qué es esta funcionalidad?</span>
                  <textarea
                    rows={2}
                    value={editingArticle.whatIsIt}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, whatIsIt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">C. ¿Para qué sirve?</span>
                  <textarea
                    rows={2}
                    value={editingArticle.whatIsItFor}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, whatIsItFor: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">M. Resultado esperado</span>
                  <textarea
                    rows={2}
                    value={editingArticle.expectedResult}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, expectedResult: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingArticle.isMandatoryWarning)}
                    onChange={(e) =>
                      setEditingArticle({
                        ...editingArticle,
                        isMandatoryWarning: e.target.checked,
                      })
                    }
                    className="accent-amber-600"
                  />
                  Alerta de seguridad obligatoria (siempre visible)
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                >
                  Guardar y publicar versión
                </button>
              </div>
            </form>
          )}

          {/* Coverage Auditor */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Auditoría de Cobertura Documental ({coverageReport.length} módulos)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Identifica módulos con curación manual, sincronización dinámica, borradores o cambios pendientes de revisión.
                </p>
              </div>
              <select
                value={coverageFilter}
                onChange={(e) =>
                  setCoverageFilter(e.target.value as typeof coverageFilter)
                }
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="all">Todos ({coverageReport.length})</option>
                <option value="curated">Curados manualmente</option>
                <option value="dynamic_synced">Sincronizados dinámicamente</option>
                <option value="pending_review">Pendientes de revisión</option>
                <option value="draft">En borrador</option>
                <option value="undocumented">Sin documentación suficiente</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Módulo</th>
                    <th className="py-2 pr-3 font-semibold">Área</th>
                    <th className="py-2 pr-3 font-semibold">Estado</th>
                    <th className="py-2 pr-3 font-semibold">Nota</th>
                    <th className="py-2 text-right font-semibold">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filteredCoverage.slice(0, 35).map((item) => (
                    <tr key={item.helpId}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                        {item.label}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        {item.areaName}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px]">
                        {item.coverageStatus === 'curated'
                          ? 'Curada'
                          : item.coverageStatus === 'dynamic_synced'
                            ? 'Dinámica'
                            : item.coverageStatus === 'pending_review'
                              ? 'Revisión'
                              : item.coverageStatus === 'draft'
                                ? 'Borrador'
                                : 'Sin doc.'}
                        {customArticles[item.helpId] ? ' · CMS' : ''}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                        {item.reason || 'Documentación vigente'}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenCmsEditor(item.helpId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Feedback & Analytics details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Most consulted + Unanswered */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Temas Más Consultados y Consultas sin Resultado
              </h3>
              {topStats.sortedByViews.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">
                  Aún no hay suficientes consultas registradas en esta sesión.
                </p>
              ) : (
                <div className="space-y-2">
                  {topStats.sortedByViews.map((s) => (
                    <div
                      key={s.helpId}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/50"
                    >
                      <span className="font-medium truncate">{s.title}</span>
                      <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300 shrink-0">
                        {s.viewsCount} vistas · {s.helpfulCount} útiles
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {unansweredQueries.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <p className="font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Últimas búsquedas sin coincidencia
                  </p>
                  {unansweredQueries.slice(0, 6).map((uq) => (
                    <p key={uq.id} className="text-slate-600 dark:text-slate-300">
                      “{uq.query}” · <span className="font-mono">{uq.role}</span> · {uq.createdAtISO.slice(0, 10)}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Feedback triage */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Reportes y Calificaciones de Usuarios ({feedbackList.length})
              </h3>
              {feedbackList.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">
                  Los comentarios enviados desde el pie de cada ficha “(i)” aparecerán aquí para su revisión.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {feedbackList.slice(0, 20).map((fb) => (
                    <div
                      key={fb.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white truncate">
                          {fb.articleTitle}
                        </span>
                        <span className="font-mono text-[11px] shrink-0">
                          Claridad {fb.clarityRating}/5
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{fb.comment}</p>
                      {fb.extraInfoWanted && (
                        <p className="text-sky-700 dark:text-sky-300">
                          Pidió agregar: {fb.extraInfoWanted}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {fb.userName} ({fb.userRole})
                        </span>
                        <select
                          value={fb.status}
                          onChange={(e) =>
                            void setFeedbackItemStatus(
                              fb.id,
                              e.target.value as 'open' | 'reviewed' | 'resolved'
                            )
                          }
                          className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="open">Abierto</option>
                          <option value="reviewed">Revisado</option>
                          <option value="resolved">Resuelto</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
