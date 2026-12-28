import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, RotateCw } from 'lucide-react';
import { InitSnapshot } from '../../types/startup';
import { LoadingProgress } from './LoadingProgress';
import { LogoAnimation } from './LogoAnimation';

interface SplashScreenProps {
  snapshot: InitSnapshot;
  onEnter: () => void;
  onRetry: () => void;
  embedded?: boolean;
  sequenceKey?: number;
}

const EMBER_PARTICLES = [
  { id: 'e1', left: '8%', top: '82%', size: 3, dur: '6.4s', delay: '0s' },
  { id: 'e2', left: '16%', top: '88%', size: 2, dur: '7.1s', delay: '1.2s' },
  { id: 'e3', left: '24%', top: '74%', size: 4, dur: '5.8s', delay: '0.5s' },
  { id: 'e4', left: '34%', top: '90%', size: 2, dur: '6.9s', delay: '2.1s' },
  { id: 'e5', left: '43%', top: '78%', size: 3, dur: '5.4s', delay: '1.5s' },
  { id: 'e6', left: '54%', top: '86%', size: 3, dur: '7.5s', delay: '0.8s' },
  { id: 'e7', left: '63%', top: '72%', size: 4, dur: '6.2s', delay: '2.6s' },
  { id: 'e8', left: '72%', top: '84%', size: 2, dur: '6.6s', delay: '0.3s' },
  { id: 'e9', left: '81%', top: '76%', size: 3, dur: '5.9s', delay: '1.9s' },
  { id: 'e10', left: '90%', top: '88%', size: 3, dur: '7.2s', delay: '1.1s' },
  { id: 'e11', left: '12%', top: '42%', size: 2, dur: '6.0s', delay: '2.4s' },
  { id: 'e12', left: '86%', top: '38%', size: 2, dur: '6.5s', delay: '0.7s' },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  snapshot,
  onEnter,
  onRetry,
  embedded = false,
  sequenceKey = 0,
}) => {
  const { config, status, progress, currentMessage, errorSummary, health } = snapshot;
  const { colors, effects, ui, behavior } = config;

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [cinematicDone, setCinematicDone] = useState(false);
  const [exiting, setExiting] = useState(false);
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const reducedMotion = prefersReducedMotion || !config.animationsEnabled;

  // Ensure cinematic presentation completes before auto-entering or unlocking enter button
  useEffect(() => {
    autoTriggeredRef.current = false;
    setExiting(false);

    if (reducedMotion) {
      setCinematicDone(true);
      return;
    }

    setCinematicDone(false);
    const minVisualMs = Math.max(950, Math.round(config.durationMs * 0.72));
    const timer = window.setTimeout(() => {
      setCinematicDone(true);
    }, minVisualMs);
    return () => window.clearTimeout(timer);
  }, [config.durationMs, reducedMotion, sequenceKey]);

  const isSystemReady = status === 'READY' || status === 'PARTIALLY_READY';
  const isError = status === 'ERROR';
  const canProceed = isSystemReady && cinematicDone && !exiting;

  const triggerExit = () => {
    if (!canProceed) return;
    setExiting(true);
    window.setTimeout(() => {
      onEnter();
    }, reducedMotion ? 120 : 380);
  };

  // Automatic transition modes configured by Superadmin (or fallback if enter button is hidden)
  useEffect(() => {
    if (embedded || !canProceed || autoTriggeredRef.current) return;
    const shouldAuto =
      !ui.showEnterButton ||
      behavior.startupMode === 'auto_continue' ||
      (behavior.startupMode === 'auto_if_authenticated' && health.authenticated);

    if (shouldAuto) {
      autoTriggeredRef.current = true;
      const pauseTimer = window.setTimeout(() => {
        setExiting(true);
        window.setTimeout(() => {
          onEnter();
        }, reducedMotion ? 120 : 380);
      }, 280);
      return () => window.clearTimeout(pauseTimer);
    }
  }, [
    behavior.startupMode,
    canProceed,
    embedded,
    health.authenticated,
    onEnter,
    reducedMotion,
    ui.showEnterButton,
  ]);

  const rootStyle = useMemo(
    () =>
      ({
        backgroundColor: colors.bgDeep,
        color: colors.textWhite,
        '--sp-bg-deep': colors.bgDeep,
        '--sp-bg-charcoal': colors.bgCharcoal,
        '--sp-bg-secondary': colors.bgSecondary,
        '--sp-red-dark': colors.redDark,
        '--sp-red-intense': colors.redIntense,
        '--sp-red-luminous': colors.redLuminous,
        '--sp-white': colors.textWhite,
        '--sp-splash-duration': `${config.durationMs}ms`,
      }) as React.CSSProperties,
    [colors, config.durationMs]
  );

  return (
    <section
      aria-label="Pantalla de inicio de la plataforma"
      style={rootStyle}
      className={`sp-splash-root ${reducedMotion ? 'sp-splash-reduced' : ''} ${
        embedded
          ? 'relative w-full min-h-[540px] rounded-2xl overflow-hidden border'
          : 'fixed inset-0 z-[100] min-h-[100dvh] w-full overflow-hidden'
      } flex flex-col items-center justify-between px-5 sm:px-8 pt-[max(1.75rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] transition-[opacity,transform] duration-300 ease-out ${
        exiting ? 'opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
      }`}
    >
      {/* Ambient Atmospheric Depth Layers (Strictly Black & Red) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 60% at 50% 42%, ${colors.redDark}33 0%, ${colors.bgCharcoal}ee 52%, ${colors.bgDeep} 100%)`,
        }}
      />

      {effects.smokeDepth && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-16 sp-splash-smoke"
          style={{
            background: `radial-gradient(circle at 32% 38%, ${colors.redDark}36 0%, transparent 48%), radial-gradient(circle at 70% 64%, ${colors.redIntense}26 0%, transparent 52%)`,
            filter: 'blur(36px)',
          }}
        />
      )}

      {effects.lightRays && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 sp-splash-wave"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${colors.redDark}22 45%, ${colors.redIntense}18 55%, transparent 100%)`,
          }}
        />
      )}

      {effects.particles && !reducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {EMBER_PARTICLES.map((p) => (
            <span
              key={p.id}
              className="absolute rounded-full sp-splash-ember"
              style={
                {
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: colors.redLuminous,
                  boxShadow: `0 0 10px ${colors.redLuminous}`,
                  '--ember-dur': p.dur,
                  '--ember-delay': p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Subtle Vignette Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: `inset 0 0 120px 24px ${colors.bgDeep}`,
        }}
      />

      {/* Top Subtle Institutional Horizon Line */}
      <div className="relative z-10 w-full max-w-3xl flex items-center justify-center pt-1">
        <div
          className="h-[1px] w-24 sm:w-40"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${colors.redDark} 50%, transparent 100%)`,
          }}
        />
      </div>

      {/* Center Stage: Cinematic Logo Reveal + Platform Name + Welcome Copy */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto py-4 max-w-2xl w-full">
        <LogoAnimation
          config={config}
          reducedMotion={reducedMotion}
          compact={embedded}
          sequenceKey={sequenceKey}
        />

        {/* Platform Name & Red Decorative Accents */}
        <div
          key={`brand_${sequenceKey}`}
          className={`mt-5 sm:mt-6 space-y-2.5 ${reducedMotion ? '' : 'sp-splash-brand-in'}`}
        >
          <div className="flex items-center justify-center gap-3">
            <span
              aria-hidden="true"
              className="h-[1px] w-8 sm:w-14"
              style={{
                background: `linear-gradient(90deg, transparent, ${colors.redIntense})`,
              }}
            />
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rotate-45"
              style={{
                backgroundColor: colors.redLuminous,
                boxShadow: `0 0 10px ${colors.redLuminous}`,
              }}
            />
            <span
              aria-hidden="true"
              className="h-[1px] w-8 sm:w-14"
              style={{
                background: `linear-gradient(270deg, transparent, ${colors.redIntense})`,
              }}
            />
          </div>

          <h1
            className={`font-display font-extrabold tracking-[0.14em] uppercase ${
              embedded ? 'text-2xl sm:text-3xl' : 'text-2xl sm:text-4xl md:text-[2.65rem]'
            }`}
            style={{
              color: colors.textWhite,
              textShadow: `0 0 28px ${colors.redDark}cc, 0 2px 12px ${colors.bgDeep}`,
            }}
          >
            {config.platformName}
          </h1>

          {config.slogan && (
            <p
              className="font-mono text-[10px] sm:text-xs tracking-[0.24em] uppercase"
              style={{ color: colors.redLuminous }}
            >
              {config.slogan}
            </p>
          )}
        </div>

        {/* Welcome Message (fades gracefully on exit) */}
        {config.welcomeMessage && (
          <div
            key={`welcome_${sequenceKey}`}
            className={`mt-4 sm:mt-5 transition-opacity duration-300 ${
              exiting ? 'opacity-0' : 'opacity-100'
            } ${reducedMotion ? '' : 'sp-splash-welcome-in'}`}
          >
            <p
              className="text-xs sm:text-sm font-medium tracking-[0.16em] uppercase"
              style={{ color: colors.textWhite, opacity: 0.86 }}
            >
              {config.welcomeMessage}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Stage: Real Loading Progress + Error Recovery / Interactive INGRESAR */}
      <div className="relative z-10 w-full max-w-md mx-auto space-y-4 pb-1">
        <LoadingProgress
          progress={progress}
          message={currentMessage}
          config={config}
          isError={isError}
          isReady={isSystemReady}
          compact={embedded}
        />

        {isError && errorSummary && (
          <div
            role="alert"
            className="rounded-xl border px-4 py-3 text-left space-y-2.5"
            style={{
              backgroundColor: colors.bgCharcoal,
              borderColor: colors.redIntense,
              boxShadow: `0 0 24px -6px ${colors.redDark}`,
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: colors.redLuminous }}
              />
              <p className="text-xs leading-relaxed" style={{ color: colors.textWhite }}>
                {errorSummary}
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onRetry}
                className="px-4 py-2 rounded-lg border text-xs font-bold tracking-[0.14em] uppercase inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: colors.bgDeep,
                  borderColor: colors.redLuminous,
                  color: colors.textWhite,
                  boxShadow: `0 0 16px -4px ${colors.redIntense}`,
                }}
              >
                <RotateCw className="w-3.5 h-3.5" style={{ color: colors.redLuminous }} />
                <span>Reintentar</span>
              </button>
            </div>
          </div>
        )}

        {!isError && ui.showEnterButton && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              disabled={!canProceed}
              onClick={triggerExit}
              className="group relative px-8 py-3 rounded-xl border text-xs sm:text-sm font-bold tracking-[0.22em] uppercase inline-flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: colors.bgCharcoal,
                borderColor: canProceed ? colors.redIntense : colors.redDark,
                color: colors.textWhite,
                boxShadow: canProceed
                  ? `0 0 26px -6px ${colors.redIntense}, inset 0 1px 0 ${colors.redDark}`
                  : 'none',
              }}
              onMouseEnter={(e) => {
                if (!canProceed) return;
                e.currentTarget.style.borderColor = colors.redLuminous;
                e.currentTarget.style.backgroundColor = colors.bgSecondary;
                e.currentTarget.style.boxShadow = `0 0 32px -4px ${colors.redLuminous}, inset 0 0 18px -6px ${colors.redIntense}`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = canProceed ? colors.redIntense : colors.redDark;
                e.currentTarget.style.backgroundColor = colors.bgCharcoal;
                e.currentTarget.style.boxShadow = canProceed
                  ? `0 0 26px -6px ${colors.redIntense}, inset 0 1px 0 ${colors.redDark}`
                  : 'none';
              }}
            >
              <span>{ui.enterButtonLabel || 'INGRESAR'}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                style={{ color: colors.redLuminous }}
              />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
