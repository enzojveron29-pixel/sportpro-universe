import React from 'react';
import { BulkImportButton } from '../../bulkImport/BulkImportButton';
import { Download, FileSpreadsheet, Landmark, Loader2, Printer, Wallet } from 'lucide-react';
import { SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';
import { HelpInfoButton } from '../../help/HelpInfoButton';

interface FinanzasHeaderBarProps {
  moduleId: string;
  onExportExcel?: () => void;
  exportingExcel?: boolean;
  onExportCsv?: () => void;
  isDark: boolean;
}

export const FinanzasHeaderBar: React.FC<FinanzasHeaderBarProps> = ({
  moduleId,
  onExportExcel,
  exportingExcel = false,
  onExportCsv,
  isDark,
}) => {
  const { activeInstitution, navigateTo, isModuleAllowed } = useSportPro();

  const areaModules = SYSTEM_MODULES.filter(
    (m) => m.areaId === 'area_finanzas' && isModuleAllowed(m.id)
  );
  const currentMod = SYSTEM_MODULES.find((m) => m.id === moduleId);
  const currency = activeInstitution.currency || 'ARS$';

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';

  return (
    <div className="space-y-3">
      <CrimsonSectionBanner
        title={currentMod?.title ?? 'Administración y Finanzas'}
        subtitle={`Administración y Finanzas (${currency}) · ${activeInstitution.name}${currentMod?.description ? ` · ${currentMod.description}` : ''}`}
        icon={<Wallet className="w-5 h-5" />}
        helpId={moduleId}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-sky-300" />
                <span>Imprimir / PDF</span>
              </button>
              <HelpInfoButton helpId="finanzas.btn_imprimir" label="Imprimir / PDF" size="xs" />
            </div>

            {onExportExcel && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={onExportExcel}
                  disabled={exportingExcel}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-emerald-700 hover:bg-emerald-50 disabled:opacity-70 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-md transition-colors"
                  title="Descargar libro contable completo (.xlsx): Libro Diario, Libro Mayor, Sumas y Saldos, Balance, Flujo de Caja y Presupuestos"
                >
                  {exportingExcel ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>{exportingExcel ? 'Generando...' : 'Exportar Excel Contable'}</span>
                </button>
                <HelpInfoButton helpId="finanzas.btn_excel" label="Exportar Excel Contable" size="xs" />
              </div>
            )}

            {onExportCsv && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="px-2.5 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  title="Exportar tabla actual en CSV simple"
                >
                  <Download className="w-3.5 h-3.5 text-rose-300" />
                  <span>CSV</span>
                </button>
                <HelpInfoButton helpId="finanzas.btn_csv" label="Exportar CSV" size="xs" />
              </div>
            )}
            <BulkImportButton
              moduleId="finanzas_cuotas"
              operationalSubmoduleId={moduleId}
              variant="banner"
            />
          </div>
        }
      />

      {/* Quick Switcher across all 12 Finanzas modules */}
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`p-2 ${surface} flex items-center gap-1.5 overflow-x-auto print:hidden`}
      >
        <span className="px-2 text-[11px] font-mono text-slate-500 flex items-center gap-1 shrink-0">
          <Landmark className="w-3.5 h-3.5 text-rose-500" />
          <span>Áreas:</span>
        </span>
        {areaModules.map((m) => {
          const active = m.id === moduleId;
          return (
            <div key={m.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/25'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                {m.shortTitle}
              </button>
              <HelpInfoButton helpId={m.id} label={m.title} size="xs" />
            </div>
          );
        })}
      </div>
    </div>
  );
};
