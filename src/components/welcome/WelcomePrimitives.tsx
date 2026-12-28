import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Pause,
  Play,
  Shield,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { SystemArea, SystemModule } from '../../types/sportpro';
import { FUNCTIONS_BY_MODULE_ID } from './welcomeCatalogExplorer';
import type { AreaEnrichment, GalleryItem, SpotlightModuleCard } from './welcomeData';

export const SportProCrimsonShield: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg viewBox="0 0 120 132" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="spwRedRim" x1="12" y1="14" x2="108" y2="122" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#DB6D7F" />
        <stop offset="52%" stopColor="#C83246" />
        <stop offset="100%" stopColor="#8A1B2B" />
      </linearGradient>
      <linearGradient id="spwMetal" x1="36" y1="38" x2="90" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>
    </defs>
    <path
      d="M60 2L63.1 9.1L70.8 9.8L65 14.9L66.8 22.4L60 18.4L53.2 22.4L55 14.9L49.2 9.8L56.9 9.1L60 2Z"
      fill="#C83246"
    />
    <path
      d="M60 24L104 38V72C104 97 84 115 60 126C36 115 16 97 16 72V38L60 24Z"
      fill="#0B0E14"
      stroke="url(#spwRedRim)"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M60 32L95 43.5V71C95 91.5 79 106.5 60 116.5C41 106.5 25 91.5 25 71V43.5L60 32Z"
      fill="#121722"
      stroke="rgba(200,50,70,0.35)"
      strokeWidth="1.5"
    />
    <path
      d="M84 44H42L35 58H72L67 66H38L34 75L58 92L42 92L38 100H78L86 84L53 68L57 62H81L84 44Z"
      fill="url(#spwRedRim)"
    />
    <path
      d="M58 62H82L85 52H53L58 62ZM48 80L69 91L63 99H41L48 80Z"
      fill="url(#spwMetal)"
    />
  </svg>
);

export const ResilientImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  fallbackTitle?: string;
}> = ({ src, alt, className = '', loading = 'lazy', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#181F2E] via-[#121722] to-[#0B0E14] border border-white/10 p-6 text-center ${className}`}
      >
        <Shield className="w-8 h-8 text-rose-400 mb-2 opacity-80" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-400 max-w-xs">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const AnimatedMetricCounter: React.FC<{
  target: number;
  suffix?: string;
  durationMs?: number;
}> = ({ target, suffix = '', durationMs = 1100 }) => {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(prefersReduced ? target : 0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(target);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setDisplay(target);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || startedRef.current) return;
        startedRef.current = true;
        const startTime = performance.now();
        const step = (now: number) => {
          const progress = Math.min(1, (now - startTime) / durationMs);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(target * eased));
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            setDisplay(target);
          }
        };
        requestAnimationFrame(step);
        observer.disconnect();
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, durationMs, prefersReduced]);

  return (
    <span ref={ref} className="spw-mono tabular-nums">
      {display}
      {suffix}
    </span>
  );
};

export const RevealBlock: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}> = ({ children, delay = 0, className = '', y = 22 }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const SpotlightCarousel: React.FC<{
  items: SpotlightModuleCard[];
  onInspect?: (item: SpotlightModuleCard) => void;
}> = ({ items, onInspect }) => {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(!prefersReduced);
  const [speedMs, setSpeedMs] = useState<4500 | 7500>(4500);
  const [isHovered, setIsHovered] = useState(false);

  const count = items.length;
  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  useEffect(() => {
    if (!autoplay || isHovered || prefersReduced || count <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [autoplay, isHovered, prefersReduced, speedMs, count]);

  const current = items[activeIndex];

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') goPrev();
        if (e.key === 'ArrowRight') goNext();
      }}
    >
      {/* Barra de control superior del carrusel */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="spw-mono text-white font-semibold">
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span>Deslizá o usá las flechas para recorrer los suites principales</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoplay((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#121722] border border-white/10 hover:border-rose-500/50 text-xs text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={autoplay ? 'Pausar reproducción automática' : 'Reanudar reproducción automática'}
          >
            {autoplay ? <Pause className="w-3.5 h-3.5 text-rose-400" /> : <Play className="w-3.5 h-3.5 text-rose-400" />}
            <span>{autoplay ? 'Pausar' : 'Auto'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeedMs((s) => (s === 4500 ? 7500 : 4500))}
            className="px-3 py-1.5 rounded-lg bg-[#121722] border border-white/10 hover:border-rose-500/45 text-xs text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ritmo: {speedMs === 4500 ? 'Dinámico' : 'Pausado'}
          </button>

          <div className="flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Módulo anterior"
              className="w-10 h-10 rounded-lg bg-[#181F2E] border border-white/10 hover:border-rose-500/50 hover:bg-rose-950/40 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Módulo siguiente"
              className="w-10 h-10 rounded-lg bg-[#181F2E] border border-white/10 hover:border-rose-500/50 hover:bg-rose-950/40 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Escenario principal arrastrable */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#121722] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -32 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            drag={prefersReduced ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) goNext();
              else if (info.offset.x > 60) goPrev();
            }}
            className="grid grid-cols-1 lg:grid-cols-12 items-stretch cursor-grab active:cursor-grabbing"
          >
            {/* Imagen visual con scrim */}
            <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] overflow-hidden bg-[#0B0E14]">
              <ResilientImage
                src={current.image}
                alt={current.imageAlt}
                loading="eager"
                fallbackTitle={current.title}
                className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/35 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-[#0B0E14]/25 lg:to-[#121722]"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-400">
                <span className="text-white/90 font-medium">{current.categoryLabel}</span>
              </div>
            </div>

            {/* Detalle editorial y beneficios */}
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-medium text-rose-400 tracking-wide">
                  {current.categoryLabel} · {current.rolesNote}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  {current.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                  {current.summary}
                </p>

                <ul className="space-y-2.5 pt-2">
                  {current.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-sm text-white/90">
                      <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                  <strong className="text-white font-semibold">Beneficio operativo:</strong> {current.benefit}
                </p>
                {onInspect && (
                  <button
                    type="button"
                    onClick={() => onInspect(current)}
                    className="spw-btn-secondary px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Ver módulo en catálogo
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Indicadores inferiores interactivos */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {items.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Ir a ${item.title}`}
              aria-current={active ? 'true' : undefined}
              className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                active
                  ? 'w-10 bg-rose-500'
                  : 'w-2.5 bg-white/20 hover:bg-rose-500/60'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};

export const GalleryLightbox: React.FC<{
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onSelect: (index: number) => void;
}> = ({ items, activeIndex, onClose, onSelect }) => {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onSelect((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onSelect((activeIndex - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, items.length, onClose, onSelect]);

  if (activeIndex === null) return null;
  const current = items[activeIndex];
  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      className="fixed inset-0 z-50 bg-[#0B0E14]/92 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl rounded-2xl bg-[#121722] border border-white/12 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera Lightbox */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-rose-400 font-medium truncate">
              {current.category} · {activeIndex + 1} de {items.length}
            </p>
            <h4 className="text-base sm:text-lg font-bold text-white truncate">
              {current.title}
            </h4>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="w-10 h-10 rounded-lg bg-[#181F2E] border border-white/10 hover:border-rose-500/60 flex items-center justify-center text-white cursor-pointer"
              aria-label={zoomed ? 'Reducir zoom' : 'Ampliar imagen'}
            >
              {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-lg bg-[#181F2E] border border-white/10 hover:border-rose-500/60 flex items-center justify-center text-white cursor-pointer"
              aria-label="Cerrar galería"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Visor de imagen */}
        <div className="relative bg-[#0B0E14] aspect-[16/9] overflow-hidden flex items-center justify-center">
          <ResilientImage
            src={current.image}
            alt={current.title}
            loading="eager"
            className={`w-full h-full object-cover transition-transform duration-300 ${
              zoomed ? 'scale-125 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
            }`}
          />
          <button
            type="button"
            onClick={() => onSelect((activeIndex - 1 + items.length) % items.length)}
            aria-label="Imagen anterior"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#0B0E14]/85 border border-white/15 hover:border-rose-500/60 flex items-center justify-center text-white cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onSelect((activeIndex + 1) % items.length)}
            aria-label="Imagen siguiente"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#0B0E14]/85 border border-white/15 hover:border-rose-500/60 flex items-center justify-center text-white cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Pie Lightbox */}
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
          <p>{current.caption}</p>
          <span className="spw-mono text-white/70 shrink-0">ESC para cerrar · ← / → para navegar</span>
        </div>
      </div>
    </div>
  );
};

export const AreaModulesDrawerModal: React.FC<{
  group: {
    area: SystemArea;
    modules: SystemModule[];
    enrichment: AreaEnrichment;
  } | null;
  onClose: () => void;
  onOpenLogin: () => void;
}> = ({ group, onClose, onOpenLogin }) => {
  const [expandedModId, setExpandedModId] = useState<string | null>(null);

  useEffect(() => {
    setExpandedModId(null);
  }, [group?.area.id]);

  useEffect(() => {
    if (!group) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [group, onClose]);

  if (!group) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de ${group.area.name}`}
      className="fixed inset-0 z-50 bg-[#0B0E14]/88 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-[#121722] border border-white/12 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 bg-[#181F2E]">
          <div>
            <p className="text-xs text-rose-400 font-medium">
              {group.modules.length} módulos integrados
            </p>
            <h3 className="text-xl font-bold text-white mt-0.5">{group.area.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de área"
            className="w-10 h-10 rounded-lg bg-[#0B0E14] border border-white/10 hover:border-rose-500/60 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#0E121B] border border-white/10">
              <p className="text-xs text-rose-400 font-semibold mb-1">Para qué sirve</p>
              <p className="text-xs text-slate-400 leading-relaxed">{group.enrichment.purpose}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#0E121B] border border-white/10">
              <p className="text-xs text-rose-400 font-semibold mb-1">Qué permite hacer</p>
              <p className="text-xs text-slate-400 leading-relaxed">{group.enrichment.userCanDo}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#0E121B] border border-white/10">
              <p className="text-xs text-rose-400 font-semibold mb-1">Control de acceso</p>
              <p className="text-xs text-slate-400 leading-relaxed">{group.enrichment.permissionSummary}</p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-rose-400" aria-hidden="true" />
              <span>Módulos reales y sus funciones internas</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {group.modules.map((mod) => {
                const modFns = FUNCTIONS_BY_MODULE_ID[mod.id] ?? [];
                const isExpanded = expandedModId === mod.id;
                return (
                  <div
                    key={mod.id}
                    className={`p-4 rounded-xl bg-[#0B0E14] border transition-colors ${
                      isExpanded
                        ? 'sm:col-span-2 border-rose-500/50'
                        : 'border-white/10 hover:border-rose-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-white">{mod.title}</p>
                      {mod.studioCapable && (
                        <span className="text-[11px] text-rose-400 font-medium shrink-0">
                          Modo Estudio
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{mod.description}</p>
                    <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-white/70 flex items-center gap-1.5 min-w-0">
                        <Lock className="w-3 h-3 text-rose-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          Roles: {mod.allowedRoles.length >= 14 ? 'Todos los roles institucionales' : mod.allowedRoles.slice(0, 4).join(', ')}
                          {mod.allowedRoles.length > 4 && mod.allowedRoles.length < 14 ? ` (+${mod.allowedRoles.length - 4})` : ''}
                        </span>
                      </p>
                      {modFns.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedModId(isExpanded ? null : mod.id)}
                          className="text-[11px] font-semibold text-rose-400 hover:text-white cursor-pointer whitespace-nowrap"
                        >
                          {isExpanded ? 'Ocultar funciones' : `Ver ${modFns.length} funciones`}
                        </button>
                      )}
                    </div>

                    {isExpanded && modFns.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                        {modFns.map((fn) => (
                          <div
                            key={fn.id}
                            className="p-2.5 rounded-lg bg-[#121722] border border-white/10 text-[11px] space-y-1"
                          >
                            <p className="spw-mono text-rose-400 font-semibold">
                              {fn.stageLabel}
                            </p>
                            <p className="text-white font-semibold">{fn.title}</p>
                            <p className="text-slate-400 leading-relaxed">{fn.description}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-[#0E121B] flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            Iniciá sesión en tu cuenta institucional para operar los módulos habilitados para tu rol.
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLogin();
            }}
            className="spw-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            INICIAR SESIÓN
          </button>
        </div>
      </div>
    </div>
  );
};
