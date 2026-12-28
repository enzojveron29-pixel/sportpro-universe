import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  Building2,
  Bus,
  CalendarCheck,
  ChevronDown,
  ClipboardList,
  Compass,
  Cpu,
  Crosshair,
  Dumbbell,
  Flag,
  Flower2,
  Gavel,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Landmark,
  Lock,
  Megaphone,
  Menu,
  MessageSquare,
  Music,
  NotebookPen,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Swords,
  Target,
  Tent,
  TrendingUp,
  Trophy,
  Tv,
  Users,
  Utensils,
  Wallet,
  Waves,
  Wrench,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import type { SystemArea, SystemModule } from '../../types/sportpro';
import './welcome.css';
import {
  ALL_PLATFORM_FUNCTIONS,
  ALL_ROLES,
  AREA_ENRICHMENTS,
  PLATFORM_BENEFITS,
  PLATFORM_FAQS,
  ROLE_GROUPS,
  SPOTLIGHT_MODULES,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
  VERIFIED_PLATFORM_METRICS,
  WELCOME_GALLERY,
  WELCOME_IMAGES,
  WORKFLOW_STEPS,
  getWelcomeAreaGroups,
  type AreaEnrichment,
  type SpotlightModuleCard,
} from './welcomeData';
import {
  AnimatedMetricCounter,
  AreaModulesDrawerModal,
  GalleryLightbox,
  ResilientImage,
  RevealBlock,
  SpotlightCarousel,
  SportProCrimsonShield,
} from './WelcomePrimitives';
import { WelcomeSidebarExplorer } from './WelcomeSidebarExplorer';

export interface SportProWelcomeLandingProps {
  onOpenLogin: () => void;
}

const AREA_ICONS: Record<string, React.ReactNode> = {
  area_superadmin: <ShieldAlert className="w-5 h-5" />,
  area_inicio: <Cpu className="w-5 h-5" />,
  area_operacion: <CalendarCheck className="w-5 h-5" />,
  area_personas: <Users className="w-5 h-5" />,
  area_entrenamiento: <Activity className="w-5 h-5" />,
  area_competicion: <Trophy className="w-5 h-5" />,
  area_salud: <HeartPulse className="w-5 h-5" />,
  area_instalaciones: <Dumbbell className="w-5 h-5" />,
  area_finanzas: <Wallet className="w-5 h-5" />,
  area_comunidad: <MessageSquare className="w-5 h-5" />,
  area_analitica: <BarChart3 className="w-5 h-5" />,
  area_herramientas: <Wrench className="w-5 h-5" />,
  area_sistema: <Settings className="w-5 h-5" />,
  area_academia: <GraduationCap className="w-5 h-5" />,
  area_logistica_viajes: <Bus className="w-5 h-5" />,
  area_esports_innovacion: <Zap className="w-5 h-5" />,
  area_legales_sostenibilidad: <Sprout className="w-5 h-5" />,
  area_acuaticos: <Waves className="w-5 h-5" />,
  area_combate_marciales: <Swords className="w-5 h-5" />,
  area_arte_cultura: <Music className="w-5 h-5" />,
  area_colonias_aire_libre: <Tent className="w-5 h-5" />,
  area_comedores_gastronomia: <Utensils className="w-5 h-5" />,
  area_boutique_fitness: <Flower2 className="w-5 h-5" />,
  area_bienestar_spa: <HeartPulse className="w-5 h-5" />,
  area_gestion_publica: <Landmark className="w-5 h-5" />,
  area_raqueta_canchas: <Target className="w-5 h-5" />,
  area_deporte_adaptado: <HeartHandshake className="w-5 h-5" />,
  area_federaciones_ligas: <Flag className="w-5 h-5" />,
  area_turismo_residencias: <Compass className="w-5 h-5" />,
  area_marketing_socios: <Megaphone className="w-5 h-5" />,
  area_infraestructura_seguridad: <Wrench className="w-5 h-5" />,
  area_cuerpo_tecnico_dt: <ClipboardList className="w-5 h-5" />,
  area_pedagogia_profesores: <BookOpen className="w-5 h-5" />,
  area_taller_tecnico_dt: <NotebookPen className="w-5 h-5" />,
  area_arqueros_especialistas: <Shield className="w-5 h-5" />,
  area_running_ciclismo_triatlon: <TrendingUp className="w-5 h-5" />,
  area_nautica_remo_vela: <Waves className="w-5 h-5" />,
  area_golf_hipica_precision: <Crosshair className="w-5 h-5" />,
  area_arbitraje_mesas_reglamentos: <Gavel className="w-5 h-5" />,
  area_audiovisual_broadcast_club: <Tv className="w-5 h-5" />,
  area_odontologia_podologia_preventiva: <Stethoscope className="w-5 h-5" />,
  area_becas_patronato_social: <HeartHandshake className="w-5 h-5" />,
  area_eventos_concesiones_ferias: <Building2 className="w-5 h-5" />,
  area_patrimonio_museo_socios_vitalicios: <Trophy className="w-5 h-5" />,
  area_deportes_motor_karting: <Zap className="w-5 h-5" />,
  area_escalada_montana_boulder: <Compass className="w-5 h-5" />,
  area_patinaje_hockey_ruedas: <TrendingUp className="w-5 h-5" />,
  area_gimnasia_acrobatica_trampolin: <Activity className="w-5 h-5" />,
  area_crossfit_halterofilia_strongman: <Dumbbell className="w-5 h-5" />,
  area_esgrima_tiro_olimpico: <Swords className="w-5 h-5" />,
  area_voleibol_beach_voley: <Target className="w-5 h-5" />,
  area_rugby_scrum_contacto: <ShieldCheck className="w-5 h-5" />,
  area_hockey_cesped_sintetico: <Waves className="w-5 h-5" />,
  area_basquet_formacion_shooting: <Trophy className="w-5 h-5" />,
  area_boxeo_olimpico_ring: <Shield className="w-5 h-5" />,
  area_tenis_mesa_badminton_pickleball: <Crosshair className="w-5 h-5" />,
  area_psicopedagogia_coaching_mental: <BookOpen className="w-5 h-5" />,
  area_relaciones_familia_comisiones: <Users className="w-5 h-5" />,
  area_turf_cesped_agronomia: <Sprout className="w-5 h-5" />,
  area_kiosco_indumentaria_merch_pro: <Building2 className="w-5 h-5" />,
  area_empleabilidad_pasantias_egresados: <GraduationCap className="w-5 h-5" />,
  area_compras_licitaciones_patrimonio: <Gavel className="w-5 h-5" />,
  area_protocolo_ceremonial_diplomacia: <Flag className="w-5 h-5" />,
  area_datos_abiertos_calidad_iso: <BarChart3 className="w-5 h-5" />,
  area_mi_progreso_fuerza_marca: <TrendingUp className="w-5 h-5" />,
  area_mi_membresia_cuotas_pases: <Wallet className="w-5 h-5" />,
  area_mis_reservas_agenda_personal: <CalendarCheck className="w-5 h-5" />,
  area_estudiante_estudio_examenes: <GraduationCap className="w-5 h-5" />,
  area_mi_salud_descanso_chequeos: <HeartPulse className="w-5 h-5" />,
  area_mi_nutricion_agua_viandas: <Utensils className="w-5 h-5" />,
  area_mi_rutina_casa_viaje: <Activity className="w-5 h-5" />,
  area_comunidad_desafios_amigos: <Trophy className="w-5 h-5" />,
  area_beneficios_descuentos_comercios: <Zap className="w-5 h-5" />,
  area_mi_equipamiento_calzado_raqueta: <Wrench className="w-5 h-5" />,
  area_primeros_pasos_induccion_socio: <Compass className="w-5 h-5" />,
  area_autoservicio_tramites_sugerencias: <MessageSquare className="w-5 h-5" />,
  area_mis_partidos_highlights_carnet: <Target className="w-5 h-5" />,
  area_educacion_financiera_becas_alumno: <BookOpen className="w-5 h-5" />,
  area_seguridad_personal_retiro_seguro: <ShieldCheck className="w-5 h-5" />,
  area_accesibilidad_idiomas_lectura: <Settings className="w-5 h-5" />,
};

const NAV_ITEMS = [
  { id: 'spw-inicio', label: 'INICIO' },
  { id: 'spw-funcionalidades', label: 'FUNCIONALIDADES' },
  { id: 'spw-beneficios', label: 'BENEFICIOS' },
  { id: 'spw-faq', label: 'PREGUNTAS FRECUENTES' },
] as const;

export const SportProWelcomeLanding: React.FC<SportProWelcomeLandingProps> = ({
  onOpenLogin,
}) => {
  const prefersReduced = useReducedMotion();
  const heroRef = useRef<HTMLElement | null>(null);

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>('spw-inicio');

  // Funcionalidades: vista principal de Sidebar+Áreas+Módulos+Funciones Internas o resumen visual de 13 áreas
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('all');
  const [moduleSearch, setModuleSearch] = useState('');
  const [showFullCatalogGrid, setShowFullCatalogGrid] = useState(false);
  const [featuresViewTab, setFeaturesViewTab] = useState<'sidebar_explorer' | 'area_cards'>(
    'sidebar_explorer'
  );

  // Modales interactivos
  const [drawerAreaGroup, setDrawerAreaGroup] = useState<{
    area: SystemArea;
    modules: SystemModule[];
    enrichment: AreaEnrichment;
  } | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(PLATFORM_FAQS[0].id);

  // Parallax suave para el Hero
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const heroOverlayOpacity = useTransform(scrollYProgress, [0, 1], [0.45, 0.85]);

  const areaGroups = useMemo(() => getWelcomeAreaGroups(), []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const sections = ['spw-inicio', 'spw-funcionalidades', 'spw-beneficios', 'spw-faq'];
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            setActiveNav(sections[i]);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    setActiveNav(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const filteredAreaGroups = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    return areaGroups
      .filter((g) => selectedAreaFilter === 'all' || g.area.id === selectedAreaFilter)
      .map((g) => {
        if (!q) return g;
        const areaMatches =
          g.area.name.toLowerCase().includes(q) ||
          g.area.description.toLowerCase().includes(q) ||
          g.enrichment.purpose.toLowerCase().includes(q);
        const matchingModules = g.modules.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q) ||
            m.keywords.some((k) => k.toLowerCase().includes(q))
        );
        if (areaMatches) return g;
        if (matchingModules.length > 0) return { ...g, modules: matchingModules };
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [areaGroups, selectedAreaFilter, moduleSearch]);

  const flatFilteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    return SYSTEM_MODULES.filter((m) => {
      if (selectedAreaFilter !== 'all' && m.areaId !== selectedAreaFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [selectedAreaFilter, moduleSearch]);

  const handleInspectSpotlight = (spot: SpotlightModuleCard) => {
    const mod = SYSTEM_MODULES.find((m) => m.id === spot.moduleId);
    const targetAreaId = mod?.areaId || 'area_inicio';
    const found = areaGroups.find((g) => g.area.id === targetAreaId);
    if (found) setDrawerAreaGroup(found);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="spw-root min-h-screen relative isolate selection:bg-rose-500/35 selection:text-white">
        {/* Fondo ambiental fijo negro + iluminación sutil */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 spw-ambient-backdrop">
          <div className="absolute inset-0 spw-tech-grid opacity-30" />
        </div>

        {/* ================================================================
            A. ENCABEZADO Y NAVEGACIÓN FIJA (Contrato 3 Zonas)
           ================================================================ */}
        <header
          className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
            scrolled
              ? 'bg-[#0B0E14]/92 backdrop-blur-xl border-b border-white/10 shadow-[0_12px_36px_-16px_rgba(0,0,0,0.85)]'
              : 'bg-[#0B0E14]/60 backdrop-blur-md border-b border-white/[0.06]'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-8">
            {/* Zona 1: Logotipo + Nombre en una línea */}
            <a
              href="#spw-inicio"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('spw-inicio');
              }}
              className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none"
            >
              <SportProCrimsonShield className="w-9 h-9" />
              <span className="spw-display font-extrabold italic text-lg sm:text-xl tracking-tight text-white">
                SPORT<span className="text-rose-400">PRO</span>{' '}
                <span className="font-semibold not-italic text-sm tracking-[0.18em] text-slate-400">
                  UNIVERSE
                </span>
              </span>
            </a>

            {/* Zona 2: Enlaces limpios en tipografía (Desktop) */}
            <nav
              aria-label="Navegación principal"
              className="hidden md:flex items-center gap-6 lg:gap-8 text-xs font-semibold tracking-wider"
            >
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  data-active={activeNav === item.id ? 'true' : 'false'}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className="spw-nav-link whitespace-nowrap shrink-0 py-1"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Zona 3: Acción primaria única (+ hamburguesa en móvil) */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenLogin}
                className="spw-btn-primary px-4 sm:px-5 py-2.5 rounded-xl text-xs font-bold tracking-wider whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>INICIAR SESIÓN</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú de navegación'}
                className="md:hidden w-10 h-10 rounded-xl bg-[#121722] border border-white/15 flex items-center justify-center text-white cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Menú móvil animado */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="md:hidden bg-[#0E121B]/98 backdrop-blur-xl border-t border-white/10 px-5 py-4 space-y-2"
              >
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wider transition-colors cursor-pointer ${
                      activeNav === item.id
                        ? 'bg-rose-950/60 text-white border border-rose-500/40'
                        : 'text-slate-400 hover:text-white hover:bg-[#181F2E]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLogin();
                  }}
                  className="spw-btn-primary w-full py-3 rounded-xl text-xs font-bold tracking-wider flex items-center justify-center gap-2 mt-2 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>INICIAR SESIÓN</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {/* ================================================================
            B. HERO PRINCIPAL DE ALTO IMPACTO (Con Parallax y Composición Superpuesta)
           ================================================================ */}
        <section
          id="spw-inicio"
          ref={heroRef}
          className="relative pt-24 sm:pt-32 pb-16 sm:pb-24 overflow-hidden min-h-[88vh] flex items-center"
        >
          {/* Fondo hero con parallax GPU */}
          <motion.div
            aria-hidden="true"
            style={prefersReduced ? undefined : { y: heroImageY }}
            className="pointer-events-none absolute inset-0 -z-10"
          >
            <ResilientImage
              src={WELCOME_IMAGES.heroArena}
              alt="Complejo deportivo nocturno iluminado con iluminación LED roja"
              loading="eager"
              className="w-full h-full object-cover object-center opacity-50 scale-105"
            />
          </motion.div>

          <motion.div
            aria-hidden="true"
            style={prefersReduced ? undefined : { opacity: heroOverlayOpacity }}
            className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#0B0E14] via-[#0B0E14]/65 to-[#0B0E14]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#0B0E14] via-[#0B0E14]/80 to-[#2A141C]/35"
          />

          {/* Halo ambiental sutil */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/4 right-1/4 w-[420px] h-[420px] rounded-full bg-rose-700/10 blur-[120px] spw-led-pulse -z-10"
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Columna izquierda: Identidad, propuesta de valor y CTAs */}
              <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3 text-xs font-medium text-rose-400"
                >
                  <SportProCrimsonShield className="w-7 h-7" />
                  <span>SPORTPRO UNIVERSE</span>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span className="text-slate-400">Plataforma Multi-Institución</span>
                </motion.div>

                <motion.h1
                  initial={prefersReduced ? false : { opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold text-white leading-[1.06]"
                >
                  Control total para clubes, gimnasios, academias y campamentos.
                </motion.h1>

                <motion.p
                  initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl"
                >
                  Unificá asistencia QR, planificación táctica, ciencias del deporte, administración financiera en ARS$, portal de familias, emergencias y salidas al aire libre en una sola arquitectura aislada por institución y gobernada por roles.
                </motion.p>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2"
                >
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="spw-btn-primary px-7 py-4 rounded-xl text-sm font-bold tracking-wider inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>INICIAR SESIÓN</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('spw-funcionalidades')}
                    className="spw-btn-secondary px-7 py-4 rounded-xl text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>EXPLORAR FUNCIONALIDADES</span>
                    <ArrowDown className="w-4 h-4 text-rose-400" aria-hidden="true" />
                  </button>
                </motion.div>

                <motion.p
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.32 }}
                  className="text-xs text-slate-400 pt-1"
                >
                  Acceso directo al núcleo de autenticación original · Compatibilidad web y Android PWA · Datos segmentados por sede
                </motion.p>
              </div>

              {/* Columna derecha: Composición visual superpuesta */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 relative flex flex-col justify-center"
              >
                <div className="relative rounded-2xl border border-white/12 bg-[#121722] p-2.5 shadow-[0_24px_56px_-20px_rgba(2,6,23,0.85)]">
                  <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-[#0B0E14]">
                    <ResilientImage
                      src={WELCOME_IMAGES.aboutCommand}
                      alt="Estación de operación táctica, rendimiento y control institucional"
                      loading="eager"
                      className="w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/25 to-transparent"
                    />
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-xs text-rose-400 font-semibold">
                        Arquitectura Modular Integrada
                      </p>
                      <p className="text-sm font-bold text-white mt-0.5">
                        {SYSTEM_AREAS.length} Áreas · {SYSTEM_MODULES.length} Módulos · {ALL_PLATFORM_FUNCTIONS.length.toLocaleString('es-AR')} Funciones
                      </p>
                    </div>
                  </div>

                  {/* Tarjeta flotante superpuesta sin datos ficticios */}
                  <div className="spw-float-slow mt-3 sm:mt-0 sm:absolute sm:-bottom-6 sm:-left-6 sm:max-w-[270px] rounded-xl bg-[#181F2E]/95 backdrop-blur-xl border border-rose-500/35 p-4 shadow-[0_20px_44px_-12px_rgba(2,6,23,0.9)]">
                    <div className="flex items-center gap-2.5 mb-2">
                      <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                      <p className="text-xs font-bold text-white">Control RBAC y Privacidad</p>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      14 roles base y 100 perfiles especializados con separación por <span className="spw-mono text-white">institutionId</span> y resguardo de menores.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <div className="spw-led-divider" aria-hidden="true" />

        {/* ================================================================
            C. INDICADORES VERIFICABLES CON CONTADORES ANIMADOS
           ================================================================ */}
        <section aria-label="Indicadores reales de la plataforma" className="py-12 sm:py-16 bg-[#0E121B]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {VERIFIED_PLATFORM_METRICS.map((metric, idx) => (
                <RevealBlock key={metric.id} delay={idx * 0.06}>
                  <div className="spw-card h-full rounded-2xl p-6 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-3xl sm:text-4xl font-extrabold text-white">
                        <AnimatedMetricCounter target={metric.value} suffix={metric.suffix || ''} />
                      </p>
                      <h2 className="text-sm font-bold text-rose-400 mt-1.5">
                        {metric.label}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {metric.detail}
                    </p>
                  </div>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            D. CONOCE NUESTRA APLICACIÓN
           ================================================================ */}
        <section className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Composición visual doble superpuesta */}
              <RevealBlock className="lg:col-span-6 relative">
                <div className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-8 rounded-2xl overflow-hidden border border-white/10 bg-[#121722] aspect-[4/3]">
                    <ResilientImage
                      src={WELCOME_IMAGES.tacticalStudio}
                      alt="Pizarra táctica y planificación deportiva sobre fondo oscuro"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="col-span-4 space-y-4">
                    <div className="rounded-2xl overflow-hidden border border-white/12 bg-[#121722] aspect-square">
                      <ResilientImage
                        src={WELCOME_IMAGES.smartGym}
                        alt="Entorno Smart Gym con iluminación LED moderna"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#121722] aspect-square">
                      <ResilientImage
                        src={WELCOME_IMAGES.outdoorExpedition}
                        alt="Campamento educativo y salidas al aire libre"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </RevealBlock>

              {/* Explicación clara para visitantes nuevos */}
              <RevealBlock delay={0.1} className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-rose-400 tracking-wider">
                    Conocé SPORTPRO UNIVERSE
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                    Un sistema operativo institucional diseñado para convivir con cada área real de tu sede.
                  </h2>
                  <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                    En lugar de usar planillas aisladas para asistencias, pagos, fichas médicas, pizarra o campamentos, SPORTPRO UNIVERSE conecta toda la organización bajo un mismo padrón anti-duplicados y permisos granulares.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#121722] border border-white/10">
                    <div className="flex items-center gap-2 text-white font-semibold text-sm mb-1.5">
                      <Building2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                      <span>100 tipos de institución</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Los formularios de alta y roles sugeridos se adaptan automáticamente al rubro de tu club, gimnasio o escuela.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#121722] border border-white/10">
                    <div className="flex items-center gap-2 text-white font-semibold text-sm mb-1.5">
                      <Users className="w-4 h-4 text-rose-400" aria-hidden="true" />
                      <span>Membresías múltiples</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Un usuario puede ser entrenador en un club y padre o socio en otra sede manteniendo aislamiento total.
                    </p>
                  </div>
                </div>
              </RevealBlock>
            </div>
          </div>
        </section>

        <div className="spw-led-divider" aria-hidden="true" />

        {/* ================================================================
            E. SECCIÓN PRINCIPAL DE FUNCIONALIDADES REALES (Sidebar · Áreas · Módulos · Funciones)
           ================================================================ */}
        <section id="spw-funcionalidades" className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <RevealBlock className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <p className="text-xs font-semibold text-rose-400 tracking-wider">
                  Inventario Completo Verificado
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                  Todas las funciones de la barra lateral, áreas y módulos según institución y permisos
                </h2>
                <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                  Consultá el mapa completo de {SYSTEM_AREAS.length} áreas, {SYSTEM_MODULES.length} módulos y {ALL_PLATFORM_FUNCTIONS.length.toLocaleString('es-AR')} funciones internas, incluso aquellas que normalmente se ocultan en la barra según el rol conectado o el rubro institucional.
                </p>
              </div>

              {/* Conmutador entre Explorador Completo Sidebar/Funciones y Tarjetas por Área */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setFeaturesViewTab('sidebar_explorer')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    featuresViewTab === 'sidebar_explorer'
                      ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border border-rose-500/60 shadow-sm'
                      : 'bg-[#121722] text-slate-400 border border-white/10 hover:text-white'
                  }`}
                >
                  Explorador Sidebar y Funciones
                </button>
                <button
                  type="button"
                  onClick={() => setFeaturesViewTab('area_cards')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    featuresViewTab === 'area_cards'
                      ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border border-rose-500/60 shadow-sm'
                      : 'bg-[#121722] text-slate-400 border border-white/10 hover:text-white'
                  }`}
                >
                  Tarjetas de {SYSTEM_AREAS.length} Áreas
                </button>
              </div>
            </RevealBlock>

            {featuresViewTab === 'sidebar_explorer' ? (
              <WelcomeSidebarExplorer
                onOpenLogin={onOpenLogin}
                onInspectArea={(area) => {
                  const found = areaGroups.find((g) => g.area.id === area.id);
                  if (found) setDrawerAreaGroup(found);
                }}
              />
            ) : (
              <>
                {/* Buscador + Conmutador Vista completa 121 módulos */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="relative flex-1 sm:max-w-sm">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={moduleSearch}
                      onChange={(e) => setModuleSearch(e.target.value)}
                      placeholder="Buscar módulo (ej. QR, GPS, ARS$, Pizarra)"
                      aria-label="Buscar funcionalidades y módulos"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#121722] border border-white/12 focus:border-rose-500 text-xs text-white placeholder:text-slate-400/70"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFullCatalogGrid((v) => !v)}
                    className="spw-btn-secondary px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showFullCatalogGrid ? `Ver resumen por áreas (${SYSTEM_AREAS.length})` : `Ver catálogo completo (${flatFilteredModules.length})`}
                  </button>
                </div>

                {/* Barra interactiva de filtros por área */}
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtrar por área funcional">
                  <button
                    type="button"
                    onClick={() => setSelectedAreaFilter('all')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedAreaFilter === 'all'
                        ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border border-rose-500/60 shadow-sm'
                        : 'bg-[#121722] text-slate-400 border border-white/10 hover:text-white hover:border-rose-500/40'
                    }`}
                  >
                    Todas las áreas ({SYSTEM_AREAS.length})
                  </button>
                  {areaGroups.map(({ area, modules }) => {
                    const active = selectedAreaFilter === area.id;
                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => setSelectedAreaFilter(area.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border border-rose-500/60 shadow-sm'
                            : 'bg-[#121722] text-slate-400 border border-white/10 hover:text-white hover:border-rose-500/40'
                        }`}
                      >
                        {area.shortName} ({modules.length})
                      </button>
                    );
                  })}
                </div>

                {/* Vista 1: Tarjetas enriquecidas de las 13 Áreas con cada atributo requerido */}
                {!showFullCatalogGrid ? (
              filteredAreaGroups.length === 0 ? (
                <div className="p-10 rounded-2xl bg-[#121722] border border-white/10 text-center space-y-3">
                  <p className="text-sm text-white font-semibold">
                    No se encontraron funcionalidades para «{moduleSearch}».
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setModuleSearch('');
                      setSelectedAreaFilter('all');
                    }}
                    className="spw-btn-secondary px-4 py-2 rounded-lg text-xs cursor-pointer"
                  >
                    Limpiar filtros
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredAreaGroups.map((group, idx) => (
                    <RevealBlock key={group.area.id} delay={(idx % 3) * 0.05}>
                      <article className="spw-card h-full rounded-2xl overflow-hidden flex flex-col justify-between">
                        {/* Cabecera visual */}
                        <div>
                          <div className="relative h-40 bg-[#0B0E14] overflow-hidden">
                            <ResilientImage
                              src={group.enrichment.image}
                              alt={group.enrichment.imageAlt}
                              fallbackTitle={group.area.name}
                              className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#121722] via-[#0B0E14]/55 to-transparent"
                            />
                            <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between gap-2">
                              <div className="w-10 h-10 rounded-xl bg-[#0B0E14]/90 border border-rose-500/45 flex items-center justify-center text-rose-400">
                                {AREA_ICONS[group.area.id] || <Cpu className="w-5 h-5" />}
                              </div>
                              <span className="spw-mono text-xs text-white/90">
                                {group.modules.length} módulos
                              </span>
                            </div>
                          </div>

                          <div className="p-6 space-y-3.5">
                            <h3 className="text-xl font-bold text-white leading-snug">
                              {group.area.name}
                            </h3>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {group.area.description}
                            </p>

                            <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
                              <p className="text-slate-400 leading-relaxed">
                                <strong className="text-white">Para qué sirve:</strong> {group.enrichment.purpose}
                              </p>
                              <p className="text-slate-400 leading-relaxed">
                                <strong className="text-white">Qué permite hacer:</strong> {group.enrichment.userCanDo}
                              </p>
                              <p className="text-slate-400 leading-relaxed">
                                <strong className="text-rose-400">Beneficio:</strong> {group.enrichment.benefit}
                              </p>
                            </div>

                            <div className="pt-2">
                              <p className="text-[11px] text-white/80 mb-1.5 font-semibold">
                                Módulos incluidos:
                              </p>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                {group.modules.slice(0, 6).map((m) => m.title).join(' · ')}
                                {group.modules.length > 6 ? ` · y ${group.modules.length - 6} más` : ''}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="px-6 py-4 bg-[#0E121B]/70 border-t border-white/10 flex items-center justify-between gap-3">
                          <span className="text-[11px] text-slate-400 truncate" title={group.enrichment.permissionSummary}>
                            {group.enrichment.permissionSummary}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDrawerAreaGroup(group)}
                            className="text-xs font-bold text-rose-400 hover:text-white transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Explorar ({group.modules.length})</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    </RevealBlock>
                  ))}
                </div>
              )
            ) : (
              /* Vista 2: Grilla completa buscable de los 121 módulos reales */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {flatFilteredModules.map((mod) => {
                  const areaObj = areaGroups.find((g) => g.area.id === mod.areaId);
                  return (
                    <div
                      key={mod.id}
                      className="spw-card rounded-xl p-5 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <p className="text-[11px] text-rose-400 font-medium">
                          {areaObj?.area.name || mod.areaId}
                          {mod.studioCapable ? ' · Modo Estudio' : ''}
                        </p>
                        <h3 className="text-base font-bold text-white">{mod.title}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {mod.description}
                        </p>
                      </div>
                      <p className="text-[11px] text-white/75 pt-3 border-t border-white/10 flex items-center gap-1.5">
                        <Lock className="w-3 h-3 text-rose-500 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {mod.allowedRoles.length >= 14
                            ? 'Habilitado para todos los roles institucionales'
                            : `Roles: ${mod.allowedRoles.slice(0, 3).join(', ')}${mod.allowedRoles.length > 3 ? ` (+${mod.allowedRoles.length - 3})` : ''}`}
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
              </>
            )}

            {/* Resumen de 14 Roles Base por Grupos */}
            <RevealBlock className="rounded-2xl bg-[#121722] border border-white/10 p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Perfiles y jerarquías de acceso reales ({ALL_ROLES.length} roles base · 100 perfiles especializados)
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Cada institución habilita automáticamente solo las funciones acordes a la responsabilidad del usuario conectado.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="spw-btn-secondary px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ingresar con mi rol
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {ROLE_GROUPS.map((rg) => (
                  <div key={rg.group} className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
                    <p className="text-xs font-bold text-rose-400">{rg.group}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {rg.roles.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </RevealBlock>
          </div>
        </section>

        <div className="spw-led-divider" aria-hidden="true" />

        {/* ================================================================
            F & G. MÓDULOS DESTACADOS Y CARRUSEL INTERACTIVO
           ================================================================ */}
        <section id="spw-modulos" className="py-16 sm:py-24 bg-[#0E121B]/65">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <RevealBlock className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-rose-400 tracking-wider">
                Recorrido Interactivo de Suites
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                Módulos principales en acción
              </h2>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                Cada suite resuelve un eslabón operativo concreto de la institución, manteniendo la consistencia visual y las reglas de permiso de principio a fin.
              </p>
            </RevealBlock>

            <SpotlightCarousel
              items={SPOTLIGHT_MODULES}
              onInspect={handleInspectSpotlight}
            />
          </div>
        </section>

        {/* ================================================================
            H. GALERÍA VISUAL MOSAICO + LIGHTBOX
           ================================================================ */}
        <section id="spw-galeria" className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-semibold text-rose-400 tracking-wider">
                  Entornos Representativos
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold text-white">
                  Galería visual de escenarios y operación
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                Hacé clic en cualquier pieza para abrirla con zoom y navegación por teclado
              </p>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {WELCOME_GALLERY.map((item, idx) => {
                const colSpan =
                  item.aspect === 'wide' ? 'md:col-span-6' : 'md:col-span-4';
                return (
                  <RevealBlock key={item.id} delay={idx * 0.05} className={colSpan}>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group relative w-full text-left rounded-2xl overflow-hidden border border-white/10 hover:border-rose-500/50 bg-[#121722] aspect-[16/10] shadow-[0_18px_40px_-20px_rgba(2,6,23,0.9)] transition-all duration-300 cursor-pointer block"
                    >
                      <ResilientImage
                        src={item.image}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/35 to-transparent"
                      />
                      <div className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0B0E14]/80 border border-white/15 group-hover:border-rose-400 flex items-center justify-center text-white opacity-85 group-hover:opacity-100 transition-all">
                        <ZoomIn className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="absolute bottom-4 left-5 right-5">
                        <p className="text-[11px] font-semibold text-rose-400">
                          {item.category}
                        </p>
                        <h3 className="text-base font-bold text-white mt-0.5">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                          {item.caption}
                        </p>
                      </div>
                    </button>
                  </RevealBlock>
                );
              })}
            </div>
          </div>
        </section>

        <div className="spw-led-divider" aria-hidden="true" />

        {/* ================================================================
            I. SECCIÓN DE BENEFICIOS REALES
           ================================================================ */}
        <section id="spw-beneficios" className="py-16 sm:py-24 bg-[#0E121B]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <RevealBlock className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-rose-400 tracking-wider">
                Ventajas Operativas Verificables
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white">
                Por qué centralizar la gestión en SPORTPRO UNIVERSE
              </h2>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {PLATFORM_BENEFITS.map((ben, idx) => (
                <RevealBlock key={ben.id} delay={idx * 0.05}>
                  <div className="spw-card h-full rounded-2xl p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <h3 className="text-xl font-bold text-white leading-snug">
                        {ben.title}
                      </h3>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        {ben.description}
                      </p>
                    </div>
                    <p className="text-xs text-white/75 pt-3 border-t border-white/10">
                      {ben.evidence}
                    </p>
                  </div>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            J. SECCIÓN: CÓMO FUNCIONA (Línea de Progreso en 5 Pasos)
           ================================================================ */}
        <section className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <RevealBlock className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-rose-400 tracking-wider">
                Recorrido Real del Usuario
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white">
                Del primer vistazo a la operación diaria en 5 pasos
              </h2>
            </RevealBlock>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {WORKFLOW_STEPS.map((st, idx) => (
                <RevealBlock key={st.step} delay={idx * 0.06}>
                  <div className="spw-card h-full rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="spw-mono text-lg font-extrabold text-rose-400">
                          {st.step}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-px flex-1 ml-3 bg-gradient-to-r from-rose-500/50 to-transparent"
                        />
                      </div>
                      <h3 className="text-base font-bold text-white">{st.title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {st.description}
                      </p>
                    </div>
                    <p className="text-[11px] text-white/70 pt-3 border-t border-white/10">
                      {st.detail}
                    </p>
                  </div>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        <div className="spw-led-divider" aria-hidden="true" />

        {/* ================================================================
            L. PREGUNTAS FRECUENTES (Acordeones Animados)
           ================================================================ */}
        <section id="spw-faq" className="py-16 sm:py-24 bg-[#0E121B]/60">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <RevealBlock className="text-center space-y-3">
              <p className="text-xs font-semibold text-rose-400 tracking-wider">
                Respuestas Claras
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white">
                Preguntas frecuentes sobre acceso y módulos
              </h2>
            </RevealBlock>

            <div className="space-y-3">
              {PLATFORM_FAQS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-2xl border transition-colors ${
                      isOpen
                        ? 'bg-[#181F2E] border-rose-500/45 shadow-lg shadow-black/30'
                        : 'bg-[#121722] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-bold text-white">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-rose-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="px-6 pb-5 text-sm text-slate-400 leading-relaxed border-t border-white/[0.06] pt-4">
                            {faq.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            M. LLAMADA A LA ACCIÓN FINAL
           ================================================================ */}
        <section className="py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealBlock>
              <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-gradient-to-br from-[#2B121B] via-[#161B28] to-[#0B0E14] p-8 sm:p-14 text-center shadow-[0_24px_60px_-20px_rgba(2,6,23,0.85)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 rounded-full bg-rose-700/12 blur-[90px]"
                />
                <div className="relative z-10 max-w-2xl mx-auto space-y-5">
                  <div className="flex justify-center">
                    <SportProCrimsonShield className="w-12 h-12" />
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
                    Listo para ingresar a tu institución
                  </h2>
                  <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                    Accedé al portal de inicio de sesión original para entrar con tu cuenta, vincularte por código institucional o consultar cuotas y Smart QR.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="spw-btn-primary w-full sm:w-auto px-8 py-4 rounded-xl text-sm font-bold tracking-wider inline-flex items-center justify-center gap-2.5 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>INICIAR SESIÓN</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('spw-inicio')}
                      className="spw-btn-secondary w-full sm:w-auto px-6 py-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4 text-rose-400" aria-hidden="true" />
                      <span>Volver al inicio</span>
                    </button>
                  </div>
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* ================================================================
            N. FOOTER PROFESIONAL
           ================================================================ */}
        <footer className="border-t border-white/10 bg-[#0B0E14] py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
              <div className="md:col-span-5 space-y-3">
                <div className="flex items-center gap-3">
                  <SportProCrimsonShield className="w-8 h-8" />
                  <span className="spw-display font-extrabold italic text-lg text-white">
                    SPORT<span className="text-rose-400">PRO</span> UNIVERSE
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                  Sistema operativo integral multi-institución para clubes deportivos, gimnasios inteligentes, academias formativas, colonias y campamentos educativos.
                </p>
              </div>

              <div className="md:col-span-4 space-y-2.5">
                <p className="text-xs font-bold text-white uppercase tracking-wider">
                  Navegación
                </p>
                <ul className="space-y-1.5 text-xs text-slate-400">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(item.id);
                        }}
                        className="hover:text-rose-400 transition-colors"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-3 space-y-3">
                <p className="text-xs font-bold text-white uppercase tracking-wider">
                  Acceso Seguro
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Resguardo de menores, aislamiento multi-sede y control por roles.
                </p>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="spw-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold tracking-wider inline-flex items-center gap-2 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>INICIAR SESIÓN</span>
                </button>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
              <p>© {new Date().getFullYear()} SPORTPRO UNIVERSE · Plataforma de Gestión Deportiva e Institucional.</p>
              <p>Acceso exclusivo mediante autenticación verificada.</p>
            </div>
          </div>
        </footer>

        {/* Modales de detalle y galería */}
        <GalleryLightbox
          items={WELCOME_GALLERY}
          activeIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onSelect={setLightboxIndex}
        />

        <AreaModulesDrawerModal
          group={drawerAreaGroup}
          onClose={() => setDrawerAreaGroup(null)}
          onOpenLogin={onOpenLogin}
        />
      </div>
    </MotionConfig>
  );
};
