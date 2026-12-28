import React from 'react';
import { AlertTriangle, BookOpen, Play, Settings2, X } from 'lucide-react';
import { useOptionalHelpCenter } from '../../context/HelpCenterContext';
import { HelpInfoButton } from './HelpInfoButton';

export const ContextualAutoHintBar: React.FC = () => {
  const help = useOptionalHelpCenter();
  if (!help || !help.contextualHint) return null;

  const hint = help.contextualHint;
  const isWarning = hint.severity === 'warning';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mx-4 mt-3 px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 text-xs transition-colors ${
        isWarning
          ? 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700/70 text-amber-950 dark:text-amber-100'
          : 'bg-sky-50/85 dark:bg-slate-900/90 border-sky-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
      }`}
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
        {isWarning ? (
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
        ) : (
          <HelpInfoButton helpId={hint.helpId} size="sm" alwaysShow />
        )}
        <div className="min-w-0">
          <p className="font-semibold text-xs leading-snug">
            {hint.title}
          </p>
          <p className="text-[11px] opacity-85 leading-snug line-clamp-2">
            {hint.message}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => help.openHelp(hint.helpId, isWarning ? 'troubleshooting' : 'quick')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-slate-700/70 transition-colors cursor-pointer whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Ver guía
        </button>

        {hint.suggestedTutorialId && (
          <button
            type="button"
            onClick={() => help.startTutorial(hint.suggestedTutorialId!, true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Recorrido
          </button>
        )}

        <button
          type="button"
          onClick={() => help.openHelpHub('preferencias')}
          title="Configurar mensajes de orientación"
          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
          aria-label="Preferencias de ayuda"
        >
          <Settings2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => help.dismissContextualHint(hint.id)}
          title="Ocultar esta sugerencia"
          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
          aria-label="Cerrar orientación contextual"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
