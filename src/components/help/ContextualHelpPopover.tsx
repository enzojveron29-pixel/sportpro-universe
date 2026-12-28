import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  MessageSquarePlus,
  Play,
  Settings,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Wrench,
  X,
} from 'lucide-react';
import { useHelpCenter } from '../../context/HelpCenterContext';
import { useSportPro } from '../../context/SportProContext';
import type { HelpFeedbackItem, HelpModalityLevel } from '../../types/helpCenter';
import { HelpBubbleSvgIcon, HELP_ICON_ASSET_SRC } from './HelpInfoButton';

const MODALITY_LABELS: Array<{ id: HelpModalityLevel; label: string; shortLabel: string }> = [
  { id: 'quick', label: 'Explicación rápida', shortLabel: 'Rápida' },
  { id: 'complete', label: 'Ficha completa (A–O)', shortLabel: 'Completa' },
  { id: 'tutorial', label: 'Tutorial paso a paso', shortLabel: 'Tutorial' },
  { id: 'example', label: 'Ejemplo práctico', shortLabel: 'Ejemplo' },
  { id: 'troubleshooting', label: 'Solución de problemas', shortLabel: 'Problemas' },
  { id: 'advanced', label: 'Notas técnicas', shortLabel: 'Avanzada' },
];

export const ContextualHelpPopover: React.FC = () => {
  const {
    activeArticle,
    activeLevel,
    setActiveLevel,
    closeHelp,
    openHelp,
    openHelpHub,
    getScreenElements,
    tutorials,
    startTutorial,
    globalSettings,
    userPrefs,
    submitArticleFeedback,
    canAdministerHelp,
  } = useHelpCenter();
  const { effectiveRole, isModuleAllowed, navigateTo } = useSportPro();

  const [imgFailed, setImgFailed] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<'helpful' | 'not_helpful' | 'issue' | null>(null);
  const [clarityRating, setClarityRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [issueType, setIssueType] = useState<HelpFeedbackItem['issueType']>('incomplete');
  const [comment, setComment] = useState('');
  const [extraInfoWanted, setExtraInfoWanted] = useState('');

  useEffect(() => {
    setFeedbackOpen(false);
    setFeedbackSent(null);
    setComment('');
    setExtraInfoWanted('');
    setClarityRating(5);
  }, [activeArticle?.id]);

  const siblingElements = useMemo(() => {
    if (!activeArticle) return [];
    return getScreenElements(activeArticle.moduleId)
      .filter((el) => el.id !== activeArticle.id)
      .slice(0, 8);
  }, [activeArticle, getScreenElements]);

  const matchingTutorials = useMemo(() => {
    if (!activeArticle) return [];
    return tutorials.filter(
      (t) =>
        t.status === 'published' &&
        (t.moduleId === activeArticle.moduleId ||
          t.steps.some((s) => s.targetHelpId === activeArticle.id))
    );
  }, [activeArticle, tutorials]);

  const visibleLevels = useMemo(() => {
    if (!activeArticle) return MODALITY_LABELS;
    const allowedByGlobal = new Set(globalSettings.allowedLevels);
    const allowedByArticle = activeArticle.availableLevels
      ? new Set(activeArticle.availableLevels)
      : null;
    return MODALITY_LABELS.filter(
      (m) => allowedByGlobal.has(m.id) && (!allowedByArticle || allowedByArticle.has(m.id))
    );
  }, [activeArticle, globalSettings.allowedLevels]);

  if (!activeArticle) return null;

  const currentRoleAllowed =
    activeArticle.allowedRoles.includes(effectiveRole) &&
    (activeArticle.moduleId === 'centro_ayuda' || isModuleAllowed(activeArticle.moduleId));

  const handleQuickVote = async (helpful: boolean) => {
    if (helpful) {
      await submitArticleFeedback({
        article: activeArticle,
        helpful: true,
        resolvedDoubt: true,
        clarityRating: 5,
        issueType: 'rating',
        comment: 'Marcado como útil desde ficha contextual.',
      });
      setFeedbackSent('helpful');
    } else {
      setFeedbackOpen(true);
      setIssueType('incomplete');
    }
  };

  const handleDetailedFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitArticleFeedback({
      article: activeArticle,
      helpful: issueType === 'rating',
      resolvedDoubt: issueType === 'rating',
      clarityRating,
      issueType,
      comment: comment || 'Observación enviada desde lector de ficha.',
      extraInfoWanted,
    });
    setFeedbackSent('issue');
    setFeedbackOpen(false);
  };

  const handleNavigateModule = (modId?: string) => {
    if (!modId) return;
    if (modId !== 'centro_ayuda' && !isModuleAllowed(modId)) return;
    closeHelp();
    navigateTo(modId);
  };

  return (
    <div
      className="fixed inset-0 z-[1150] pointer-events-none flex justify-end"
      role="dialog"
      aria-modal="false"
      aria-label={`Ayuda contextual: ${activeArticle.functionName}`}
    >
      {/* Subtle click-away backdrop that keeps main workspace visible */}
      <div
        onClick={closeHelp}
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] pointer-events-auto"
        aria-hidden="true"
      />

      {/* Non-fullscreen floating drawer */}
      <aside className="relative z-10 pointer-events-auto w-full max-w-xl h-full bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              {!imgFailed ? (
                <img
                  src={HELP_ICON_ASSET_SRC}
                  alt=""
                  onError={() => setImgFailed(true)}
                  className="w-6 h-6 object-contain"
                />
              ) : (
                <HelpBubbleSvgIcon className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-sky-700 dark:text-sky-400 truncate">
                {activeArticle.areaName} · {activeArticle.moduleName}
              </p>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                {activeArticle.functionName}
              </h2>
              {activeArticle.subfunctionName && (
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                  {activeArticle.subfunctionName}
                </p>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {activeArticle.category} · v{activeArticle.version}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => openHelpHub('preferencias')}
              title="Preferencias personales de ayuda"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Abrir Preferencias de Ayuda"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openHelpHub('hub', 'buscador')}
              title="Ir al Centro de Información y Ayuda"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Abrir Centro de Ayuda completo"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={closeHelp}
              title="Cerrar (Esc)"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Cerrar panel de ayuda"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Modality selector tabs */}
        <nav
          aria-label="Niveles de explicación"
          className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center gap-1.5 overflow-x-auto shrink-0"
        >
          {visibleLevels.map((lvl) => {
            const selected = activeLevel === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setActiveLevel(lvl.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {lvl.shortLabel}
              </button>
            );
          })}
        </nav>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-sm text-slate-700 dark:text-slate-200">
          {!currentRoleAllowed && (
            <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Restricción de rol activa ({effectiveRole})</p>
                <p className="mt-0.5 opacity-90">
                  Puedes leer esta documentación informativa, pero tu rol actual no tiene habilitada la operación directa sobre este módulo.
                </p>
              </div>
            </div>
          )}

          {/* MODE 1: QUICK */}
          {activeLevel === 'quick' && (
            <div className="space-y-4">
              <section className="p-4 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/20 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                  Resumen rápido
                </h3>
                <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {activeArticle.quickSummary}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  B. ¿Qué es esta funcionalidad?
                </h3>
                <p className="leading-relaxed">{activeArticle.whatIsIt}</p>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  C. ¿Para qué sirve?
                </h3>
                <p className="leading-relaxed">{activeArticle.whatIsItFor}</p>
              </section>

              <section className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  M. Resultado esperado
                </h3>
                <p className="text-xs leading-relaxed">{activeArticle.expectedResult}</p>
              </section>

              {activeArticle.warnings.length > 0 && (
                <section className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Precaución clave
                  </h3>
                  <p className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                    {activeArticle.warnings[0]}
                  </p>
                </section>
              )}

              <FieldGuidanceBlock fields={activeArticle.fieldsGuidance} />
            </div>
          )}

          {/* MODE 2: COMPLETE A–O */}
          {activeLevel === 'complete' && (
            <div className="space-y-5">
              {/* A. Identificación */}
              <section className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  A. Nombre e identificación
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Área</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{activeArticle.areaName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Módulo</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{activeArticle.moduleName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Pantalla</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{activeArticle.screenName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Categoría</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{activeArticle.category}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500 dark:text-slate-400">Ubicación dentro del sistema</dt>
                    <dd className="font-medium text-sky-700 dark:text-sky-300">{activeArticle.systemLocation}</dd>
                  </div>
                </dl>
              </section>

              {/* B & C */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  B. ¿Qué es esta funcionalidad?
                </h3>
                <p className="leading-relaxed">{activeArticle.whatIsIt}</p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  C. ¿Para qué sirve?
                </h3>
                <p className="leading-relaxed">{activeArticle.whatIsItFor}</p>
              </section>

              {/* D */}
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  D. ¿Qué permite hacer?
                </h3>
                <ul className="space-y-1.5 list-disc pl-5 text-sm">
                  {activeArticle.capabilities.map((cap, idx) => (
                    <li key={idx} className="leading-relaxed">{cap}</li>
                  ))}
                </ul>
              </section>

              {/* E */}
              <section className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  E. ¿Cómo funciona internamente?
                </h3>
                <div className="space-y-2 text-xs">
                  <p><span className="font-semibold text-slate-900 dark:text-white">Información que recibe:</span> {activeArticle.howItWorks.inputs}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Validaciones que realiza:</span> {activeArticle.howItWorks.validations}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Procesos que ejecuta:</span> {activeArticle.howItWorks.processes}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Información que genera:</span> {activeArticle.howItWorks.outputs}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Modificaciones que produce:</span> {activeArticle.howItWorks.modifications}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Condiciones previas:</span> {activeArticle.howItWorks.conditions}</p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Al finalizar la operación:</span> {activeArticle.howItWorks.completion}</p>
                </div>
              </section>

              {/* F */}
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  F. ¿Cómo se utiliza en la práctica?
                </h3>
                <ol className="space-y-2">
                  {activeArticle.practicalSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm">
                      <span className="w-5 h-5 rounded-md bg-sky-600/15 text-sky-700 dark:text-sky-300 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {/* G */}
              <ExampleCard article={activeArticle} />

              {/* H & I & J */}
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  H. ¿Qué se necesita antes de utilizarla?
                </h3>
                <ul className="space-y-1 list-disc pl-5 text-xs">
                  {activeArticle.prerequisites.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              </section>

              <section className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/20 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" />
                  I. Recomendaciones y buenas prácticas
                </h3>
                <ul className="space-y-1 list-disc pl-4 text-xs">
                  {activeArticle.bestPractices.map((bp, idx) => (
                    <li key={idx}>{bp}</li>
                  ))}
                </ul>
              </section>

              <section className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  J. Advertencias y precauciones
                </h3>
                <ul className="space-y-1 list-disc pl-4 text-xs text-amber-950 dark:text-amber-100">
                  {activeArticle.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </section>

              {/* K */}
              <ErrorsList errors={activeArticle.commonErrors} />

              {/* L */}
              <RelatedList
                items={activeArticle.relatedFunctions}
                isModuleAllowed={isModuleAllowed}
                onOpenHelp={(id) => openHelp(id)}
                onGoModule={handleNavigateModule}
              />

              {/* M */}
              <section className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  M. Resultado esperado y verificación
                </h3>
                <p className="text-xs leading-relaxed">{activeArticle.expectedResult}</p>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {activeArticle.verificationSteps.map((v, idx) => (
                    <li key={idx}>{v}</li>
                  ))}
                </ul>
              </section>

              {/* N */}
              <FaqsBlock faqs={activeArticle.faqs} />

              {/* O */}
              {activeArticle.additionalTips.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                    O. Consejos adicionales y atajos
                  </h3>
                  <ul className="space-y-1 list-disc pl-5 text-xs">
                    {activeArticle.additionalTips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </section>
              )}

              <FieldGuidanceBlock fields={activeArticle.fieldsGuidance} />
            </div>
          )}

          {/* MODE 3: TUTORIAL */}
          {activeLevel === 'tutorial' && (
            <div className="space-y-4">
              {matchingTutorials.length > 0 && (
                <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/25 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                        Tour interactivo disponible
                      </p>
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                        {matchingTutorials[0].title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {matchingTutorials[0].summary} · {matchingTutorials[0].steps.length} pasos · ~{matchingTutorials[0].estimatedMinutes} min
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startTutorial(matchingTutorials[0].id, true)}
                      disabled={!userPrefs.showTutorials}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Iniciar tutorial interactivo (Modo Seguro)
                    </button>
                  </div>
                </div>
              )}

              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Paso a paso práctico ({activeArticle.functionName})
                </h3>
                <ol className="space-y-2.5">
                  {activeArticle.practicalSteps.map((step, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-start gap-3"
                    >
                      <span className="w-6 h-6 rounded-lg bg-sky-600 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 pt-0.5">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Verificación final
                </h4>
                <p className="text-xs">{activeArticle.expectedResult}</p>
              </section>
            </div>
          )}

          {/* MODE 4: PRACTICAL EXAMPLE */}
          {activeLevel === 'example' && <ExampleCard article={activeArticle} expanded />}

          {/* MODE 5: TROUBLESHOOTING */}
          {activeLevel === 'troubleshooting' && (
            <div className="space-y-4">
              <ErrorsList errors={activeArticle.commonErrors} />
              <section className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Advertencias y causas habituales de bloqueo
                </h3>
                <ul className="space-y-1 list-disc pl-4 text-xs text-amber-950 dark:text-amber-100">
                  {activeArticle.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Requisitos previos a revisar
                </h3>
                <ul className="space-y-1 list-disc pl-5 text-xs">
                  {activeArticle.prerequisites.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </section>
              <FaqsBlock faqs={activeArticle.faqs} />
            </div>
          )}

          {/* MODE 6: ADVANCED TECHNICAL */}
          {activeLevel === 'advanced' && (
            <div className="space-y-4">
              <section className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2.5 text-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" />
                  Metadatos y comportamiento técnico
                </h3>
                <p>
                  <span className="font-semibold">Ubicación técnica:</span>{' '}
                  {activeArticle.id.startsWith('fn:')
                    ? `${activeArticle.moduleName} → ${activeArticle.functionName}`
                    : activeArticle.id}
                </p>
                <p><span className="font-semibold">Tipo de elemento:</span> {activeArticle.kind}</p>
                <p><span className="font-semibold">Versión documental:</span> v{activeArticle.version} ({activeArticle.updatedAtISO.slice(0, 10)})</p>
                <p><span className="font-semibold">Notas técnicas:</span> {activeArticle.advancedNotes}</p>
                <div>
                  <p className="font-semibold mb-1">Roles autorizados por defecto:</p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeArticle.allowedRoles.join(' · ')}
                  </p>
                </div>
              </section>

              <FieldGuidanceBlock fields={activeArticle.fieldsGuidance} />
              <RelatedList
                items={activeArticle.relatedFunctions}
                isModuleAllowed={isModuleAllowed}
                onOpenHelp={(id) => openHelp(id)}
                onGoModule={handleNavigateModule}
              />
            </div>
          )}

          {/* Subfunctions & controls on the same screen */}
          {siblingElements.length > 0 && (
            <section className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Otras ayudas dentro de {activeArticle.moduleName}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {siblingElements.map((sib) => (
                  <button
                    key={sib.id}
                    type="button"
                    onClick={() => openHelp(sib.id)}
                    className="text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 bg-slate-50/60 dark:bg-slate-900/50 transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-medium truncate">
                      {sib.subfunctionName || sib.functionName}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Footer: Action navigation + Feedback */}
        <footer className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 space-y-2.5 shrink-0">
          {feedbackSent ? (
            <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                {feedbackSent === 'helpful'
                  ? '¡Gracias! Registramos que esta guía resolvió tu consulta.'
                  : 'Gracias por tu reporte. El equipo administrador lo revisará.'}
              </span>
            </div>
          ) : feedbackOpen ? (
            <form onSubmit={handleDetailedFeedback} className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  Reportar duda o mejora sobre esta ficha
                </span>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value as HelpFeedbackItem['issueType'])}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="incomplete">Falta información</option>
                  <option value="incorrect">Dato incorrecto</option>
                  <option value="outdated">Desactualizado</option>
                  <option value="rating">Sugerencia general</option>
                </select>
                <select
                  value={clarityRating}
                  onChange={(e) => setClarityRating(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value={5}>Claridad: 5 / 5</option>
                  <option value={4}>Claridad: 4 / 5</option>
                  <option value={3}>Claridad: 3 / 5</option>
                  <option value={2}>Claridad: 2 / 5</option>
                  <option value={1}>Claridad: 1 / 5</option>
                </select>
              </div>
              <input
                type="text"
                value={extraInfoWanted}
                onChange={(e) => setExtraInfoWanted(e.target.value)}
                placeholder="¿Qué información adicional te habría servido?"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Describe brevemente qué mejorar..."
                  required
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer whitespace-nowrap"
                >
                  Enviar
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400">¿Te resultó útil?</span>
                <button
                  type="button"
                  onClick={() => void handleQuickVote(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:border-emerald-300 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickVote(false)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-300 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ThumbsDown className="w-3.5 h-3.5 text-rose-500" />
                  No
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  Reportar
                </button>
              </div>

              <div className="flex items-center gap-2">
                {canAdministerHelp && (
                  <button
                    type="button"
                    onClick={() => openHelpHub('admin')}
                    className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600 cursor-pointer whitespace-nowrap"
                  >
                    Editar en CMS
                  </button>
                )}
                {activeArticle.moduleId !== 'centro_ayuda' && isModuleAllowed(activeArticle.moduleId) && (
                  <button
                    type="button"
                    onClick={() => handleNavigateModule(activeArticle.moduleId)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-600 text-white text-[11px] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
                  >
                    Ir al módulo
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}
        </footer>
      </aside>
    </div>
  );
};

const FieldGuidanceBlock: React.FC<{ fields?: import('../../types/helpCenter').HelpFieldGuidance[] }> = ({
  fields,
}) => {
  if (!fields || fields.length === 0) return null;
  return (
    <section className="space-y-2.5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Detalle de campo / control
      </h3>
      <div className="space-y-2.5">
        {fields.map((f) => (
          <div
            key={f.helpId}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-1.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-white">{f.fieldName}</span>
              <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                {f.required ? 'Obligatorio' : 'Opcional'}
              </span>
            </div>
            <p><span className="font-semibold">Qué se ingresa:</span> {f.purpose}</p>
            <p><span className="font-semibold">Formato esperado:</span> {f.expectedFormat}</p>
            <p><span className="font-semibold">Valores válidos:</span> {f.allowedValues}</p>
            <p className="text-amber-800 dark:text-amber-300">
              <span className="font-semibold">Si se carga mal:</span> {f.wrongDataConsequence}
            </p>
            <p className="text-emerald-700 dark:text-emerald-300">
              <span className="font-semibold">Ejemplo válido:</span> {f.correctExample}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

const ExampleCard: React.FC<{
  article: import('../../types/helpCenter').HelpArticleEntity;
  expanded?: boolean;
}> = ({ article }) => {
  const ex = article.practicalExample;
  return (
    <section className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-2.5 text-xs">
      <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
        G. Ejemplo práctico: {ex.title}
      </h3>
      <p><span className="font-semibold">Situación inicial:</span> {ex.initialSituation}</p>
      <p><span className="font-semibold">Necesidad / problema:</span> {ex.problemOrNeed}</p>
      <div>
        <p className="font-semibold mb-1">Datos ingresados:</p>
        <ul className="list-disc pl-4 space-y-0.5">
          {ex.dataToEnter.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="font-semibold mb-1">Procedimiento:</p>
        <ol className="list-decimal pl-4 space-y-0.5">
          {ex.procedure.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ol>
      </div>
      <p><span className="font-semibold">Resultado obtenido:</span> {ex.expectedResult}</p>
      <p className="text-indigo-900 dark:text-indigo-200">
        <span className="font-semibold">Interpretación:</span> {ex.interpretation}
      </p>
    </section>
  );
};

const ErrorsList: React.FC<{ errors: import('../../types/helpCenter').HelpErrorQA[] }> = ({
  errors,
}) => {
  if (!errors || errors.length === 0) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        K. Errores frecuentes y soluciones
      </h3>
      <div className="space-y-2">
        {errors.map((err, i) => (
          <div
            key={i}
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-1 text-xs"
          >
            <p className="font-semibold text-rose-700 dark:text-rose-300">{err.problem}</p>
            <p><span className="font-semibold">Causa:</span> {err.cause}</p>
            <p className="text-emerald-700 dark:text-emerald-300">
              <span className="font-semibold">Solución:</span> {err.solution}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

const RelatedList: React.FC<{
  items: import('../../types/helpCenter').HelpRelationItem[];
  isModuleAllowed: (moduleId: string) => boolean;
  onOpenHelp: (helpId: string) => void;
  onGoModule: (moduleId?: string) => void;
}> = ({ items, isModuleAllowed, onOpenHelp, onGoModule }) => {
  if (!items || items.length === 0) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        L. Funciones y módulos relacionados
      </h3>
      <div className="space-y-2">
        {items.map((rel, i) => {
          const canGo = rel.targetModuleId && isModuleAllowed(rel.targetModuleId);
          return (
            <div
              key={i}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 flex flex-col gap-1.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-white">{rel.label}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenHelp(rel.targetHelpId)}
                    className="px-2 py-1 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold hover:bg-sky-100 cursor-pointer"
                  >
                    Ver ficha
                  </button>
                  {canGo && rel.targetModuleId && (
                    <button
                      type="button"
                      onClick={() => onGoModule(rel.targetModuleId)}
                      className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-200 cursor-pointer"
                    >
                      Abrir
                    </button>
                  )}
                </div>
              </div>
              <p className="text-slate-600 dark:text-slate-300">{rel.relationship}</p>
              <p className="text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Cuándo usarlas juntas:</span> {rel.whenToUseTogether}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const FaqsBlock: React.FC<{ faqs: import('../../types/helpCenter').HelpFaqItem[] }> = ({
  faqs,
}) => {
  if (!faqs || faqs.length === 0) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <HelpCircle className="w-3.5 h-3.5 text-sky-500" />
        N. Preguntas frecuentes
      </h3>
      <div className="space-y-2">
        {faqs.map((faq) => (
          <div
            key={faq.id}
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-1 text-xs"
          >
            <p className="font-semibold text-slate-900 dark:text-white">{faq.question}</p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{faq.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
