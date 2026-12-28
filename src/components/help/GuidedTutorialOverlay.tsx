import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useHelpCenter } from '../../context/HelpCenterContext';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const GuidedTutorialOverlay: React.FC = () => {
  const {
    activeTutorial,
    tutorialStepIndex,
    tutorialPaused,
    tutorialDemoMode,
    nextTutorialStep,
    prevTutorialStep,
    togglePauseTutorial,
    restartTutorial,
    exitTutorial,
    openHelp,
  } = useHelpCenter();

  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);

  const currentStep = activeTutorial?.steps[tutorialStepIndex] ?? null;

  useEffect(() => {
    if (!activeTutorial || !currentStep || tutorialPaused) {
      setSpotlightRect(null);
      return;
    }

    const locateTarget = () => {
      const selector =
        currentStep.targetSelector ||
        (currentStep.targetHelpId ? `[data-help-id="${currentStep.targetHelpId}"]` : null);
      if (!selector) {
        setSpotlightRect(null);
        return;
      }
      const el = document.querySelector(selector);
      if (!el) {
        setSpotlightRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setSpotlightRect(null);
        return;
      }
      setSpotlightRect({
        top: Math.max(4, rect.top - 6),
        left: Math.max(4, rect.left - 6),
        width: rect.width + 12,
        height: rect.height + 12,
      });
    };

    const timer = window.setTimeout(locateTarget, 180);
    window.addEventListener('resize', locateTarget);
    window.addEventListener('scroll', locateTarget, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', locateTarget);
      window.removeEventListener('scroll', locateTarget, true);
    };
  }, [activeTutorial, currentStep, tutorialStepIndex, tutorialPaused]);

  useEffect(() => {
    if (!activeTutorial) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exitTutorial();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTutorial, exitTutorial]);

  if (!activeTutorial || !currentStep) return null;

  const totalSteps = activeTutorial.steps.length;
  const isLast = tutorialStepIndex + 1 >= totalSteps;

  return (
    <>
      {/* Non-blocking visual spotlight ring on target UI control */}
      {spotlightRect && !tutorialPaused && (
        <div
          aria-hidden="true"
          className="fixed z-[1140] pointer-events-none rounded-xl border-2 border-sky-500 ring-4 ring-sky-500/25 transition-all duration-200"
          style={{
            top: spotlightRect.top,
            left: spotlightRect.left,
            width: spotlightRect.width,
            height: spotlightRect.height,
          }}
        />
      )}

      {/* Compact floating walkthrough control card */}
      <section
        role="region"
        aria-label={`Tutorial guiado: ${activeTutorial.title}`}
        className="fixed bottom-4 right-4 z-[1160] w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-sky-300 dark:border-sky-700/80 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden"
      >
        <header className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-sky-50/90 dark:bg-slate-900 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
              <span className="font-mono tabular-nums">
                Paso {tutorialStepIndex + 1} / {totalSteps}
              </span>
              {tutorialDemoMode && (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                  · <ShieldCheck className="w-3 h-3" /> Modo simulación segura
                </span>
              )}
            </div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">
              {activeTutorial.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={exitTutorial}
            title="Salir del tutorial (Esc)"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Salir del tutorial"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-4 space-y-3 text-xs text-slate-700 dark:text-slate-200">
          {tutorialPaused ? (
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 text-center space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">Tutorial en pausa</p>
              <p className="text-slate-500 dark:text-slate-400">
                Puedes explorar libremente la pantalla y retomar cuando quieras.
              </p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {currentStep.screenName}
                </p>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {currentStep.title}
                </h4>
              </div>

              <div className="space-y-1.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                <p>
                  <span className="font-semibold">Elemento:</span> {currentStep.elementToSelect}
                </p>
                {currentStep.dataToEnter && (
                  <p>
                    <span className="font-semibold">Qué ingresar:</span> {currentStep.dataToEnter}
                  </p>
                )}
                <p>
                  <span className="font-semibold">Acción recomendada:</span> {currentStep.actionButton}
                </p>
                <p className="text-emerald-700 dark:text-emerald-300">
                  <span className="font-semibold">Resultado esperado:</span> {currentStep.expectedResult}
                </p>
              </div>

              {currentStep.safetyNote && (
                <div className="p-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{currentStep.safetyNote}</span>
                </div>
              )}
            </>
          )}
        </div>

        <footer className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={prevTutorialStep}
              disabled={tutorialStepIndex === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </button>
            <button
              type="button"
              onClick={togglePauseTutorial}
              title={tutorialPaused ? 'Reanudar tutorial' : 'Pausar tutorial'}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              aria-label={tutorialPaused ? 'Reanudar' : 'Pausar'}
            >
              {tutorialPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={restartTutorial}
              title="Reiniciar tutorial"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              aria-label="Reiniciar"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {currentStep.targetHelpId && (
              <button
                type="button"
                onClick={() => openHelp(currentStep.targetHelpId!, 'complete')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 cursor-pointer whitespace-nowrap"
              >
                Ver ficha
              </button>
            )}
            <button
              type="button"
              onClick={nextTutorialStep}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {isLast ? 'Finalizar' : 'Siguiente'}
              {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </footer>
      </section>
    </>
  );
};
