import React from 'react';
import { BarChart3, Download, LineChart as LineChartIcon, Printer } from 'lucide-react';
import { SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';
import { HelpInfoButton } from '../../help/HelpInfoButton';

interface AnaliticaHeaderBarProps {
  moduleId: string;
  onExportCsv?: () => void;
  isDark: boolean;
}

export const AnaliticaHeaderBar: React.FC<AnaliticaHeaderBarProps> = ({
  moduleId,
  onExportCsv,
  isDark,
}) => {
  const { activeInstitution, navigateTo, isModuleAllowed } = useSportPro();

  const areaModules = SYSTEM_MODULES.filter(
    (m) => m.areaId === 'area_analitica' && isModuleAllowed(m.id)
  );
  const currentMod = SYSTEM_MODULES.find((m) => m.id === moduleId);

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';

  return (
    <div className="space-y-3">
      <CrimsonSectionBanner
        title={currentMod?.title ?? 'Analítica e Informes'}
        subtitle={`Analítica e Informes · ${activeInstitution.name}${currentMod?.description ? ` · ${currentMod.description}` : ''}`}
        icon={<BarChart3 className="w-5 h-5" />}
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
              <HelpInfoButton helpId="reportes" label="Imprimir / PDF" size="xs" />
            </div>

            {onExportCsv && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <HelpInfoButton helpId="reportes" label="Exportar CSV" size="xs" />
              </div>
            )}
          </div>
        }
      />

      {/* Quick Switcher across all 4 Analítica e Informes modules */}
      <div
        style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
        className={`p-2 ${surface} flex items-center gap-1.5 overflow-x-auto print:hidden`}
      >
        <span className="px-2 text-[11px] font-mono text-slate-500 flex items-center gap-1 shrink-0">
          <LineChartIcon className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
          <span>Vistas:</span>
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
