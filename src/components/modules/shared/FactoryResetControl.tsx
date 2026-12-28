import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { useOptionalUltraEditor } from '../../../context/UltraEditorContext';
import { executeFullFactoryReset, FactoryResetReport } from '../../../lib/factoryReset';

interface FactoryResetControlProps {
  compact?: boolean;
}

export const FactoryResetControl: React.FC<FactoryResetControlProps> = ({ compact = false }) => {
  const {
    activeInstitution,
    user,
    effectiveRole,
    purgeInMemoryContextData,
    theme,
  } = useSportPro();
  const ultra = useOptionalUltraEditor();
  const isDark = theme === 'dark';

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [includeServerAndCloud, setIncludeServerAndCloud] = useState(true);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<FactoryResetReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canConfirm = confirmText.trim().toUpperCase() === 'RESTABLECER' && !running;
  const isSuperadmin = effectiveRole === 'Superadmin' || user?.role === 'Superadmin';

  const handleOpen = () => {
    setConfirmText('');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleExecuteReset = async () => {
    if (!canConfirm) return;
    setRunning(true);
    setErrorMsg(null);
    try {
      const result = await executeFullFactoryReset({
        institutionId: activeInstitution.id || user?.activeInstitutionId || '',
        isSuperadmin,
        includeServerAndCloud,
        onResetContexts: () => {
          purgeInMemoryContextData();
          ultra?.purgeUltraInMemoryData();
        },
      });
      setReport(result);
      setModalOpen(false);
      setConfirmText('');
      ultra?.sendQuickToast('Aplicación restablecida de fábrica. Todos los datos fueron eliminados.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el restablecimiento total.'
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
          isDark
            ? 'bg-rose-950/20 border-rose-500/30 text-slate-100'
            : 'bg-rose-50/70 border-rose-200 text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <h4 className="font-display text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Zona de Peligro · Restablecimiento de Fábrica</span>
            </h4>
            <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {compact
                ? 'Elimina de forma irreversible todos los datos locales, memorias temporales, respaldos y registros activos sin restaurar datos de ejemplo.'
                : 'Elimina de forma permanente todos los datos almacenados en todas las funciones (personas, cuotas, planificaciones, entrenamientos, partidos, instalaciones, multimedia, respaldos y configuraciones) dejando la plataforma vacía de fábrica.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpen}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer de Fábrica (Eliminar Todos los Datos)</span>
          </button>
        </div>

        {report && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              isDark
                ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Restablecimiento completado: todos los módulos, memorias y almacenes quedaron vacíos sin datos simulados.
            </span>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="factory-reset-title"
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${
              isDark
                ? 'bg-[#0E131D] border-white/[0.12] text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-rose-500">
                <Trash2 className="w-5 h-5 shrink-0" />
                <h3 id="factory-reset-title" className="font-display text-base font-bold">
                  Confirmar Restablecimiento de Fábrica
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !running && setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Esta acción borrará todos los registros creados en todos los módulos, la caché del navegador, bases locales y no volverá a cargar ningún dato simulado.
            </p>

            <label
              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer ${
                isDark ? 'bg-white/[0.03] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <input
                type="checkbox"
                checked={includeServerAndCloud}
                onChange={(e) => setIncludeServerAndCloud(e.target.checked)}
                className="mt-0.5 rounded accent-rose-600"
              />
              <span>
                Eliminar también datos sincronizados en servidor y nube (Firestore / sesiones activas de institución).
              </span>
            </label>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Escribe <span className="font-mono font-bold text-rose-500">RESTABLECER</span> para confirmar
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="RESTABLECER"
                autoFocus
                className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                  isDark
                    ? 'bg-[#090C12] border-white/[0.12] text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-500 font-medium">{errorMsg}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={running}
                onClick={() => setModalOpen(false)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-white/[0.06] hover:bg-white/[0.1] text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!canConfirm}
                onClick={() => void handleExecuteReset()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                {running ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Eliminando todo...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar Todo Definitivamente</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
