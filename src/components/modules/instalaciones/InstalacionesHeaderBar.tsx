import React from 'react';
import { BulkImportButton } from '../../bulkImport/BulkImportButton';
import { Building2, Download, MonitorPlay, QrCode, ScanLine } from 'lucide-react';
import { SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';
import { HelpInfoButton } from '../../help/HelpInfoButton';

interface InstalacionesHeaderBarProps {
  moduleId: string;
  onExportCsv?: () => void;
  isDark: boolean;
}

export const InstalacionesHeaderBar: React.FC<InstalacionesHeaderBarProps> = ({
  moduleId,
  onExportCsv,
  isDark,
}) => {
  const { activeInstitution, navigateTo, isModuleAllowed, setQrScannerOpen, setGymTvModalOpen } =
    useSportPro();

  const areaModules = SYSTEM_MODULES.filter(
    (m) => m.areaId === 'area_instalaciones' && isModuleAllowed(m.id)
  );
  const currentMod = SYSTEM_MODULES.find((m) => m.id === moduleId);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  return (
    <div className="space-y-3">
      <CrimsonSectionBanner
        title={currentMod?.title ?? 'Instalaciones y Gimnasio'}
        subtitle={`${activeInstitution.name} · Instalaciones y Gimnasio${currentMod?.description ? ` — ${currentMod.description}` : ''}`}
        icon={<Building2 className="w-5 h-5" />}
        helpId={moduleId}
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setQrScannerOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <ScanLine className="w-3.5 h-3.5 text-emerald-400" />
                <span>Escáner QR</span>
              </button>
              <HelpInfoButton helpId="asistencia.escaner_qr" label="Escáner QR" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setGymTvModalOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <MonitorPlay className="w-3.5 h-3.5 text-sky-300" />
                <span>Modo TV Sala</span>
              </button>
              <HelpInfoButton helpId="instalaciones.btn_tv" label="Modo TV Sala" size="xs" />
            </div>

            {onExportCsv && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="px-3.5 py-1.5 rounded-xl bg-white text-rose-800 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <HelpInfoButton helpId="reportes" label="Exportar CSV" size="xs" />
              </div>
            )}
            <BulkImportButton
              moduleId="instalaciones_inventario"
              operationalSubmoduleId={moduleId}
              variant="banner"
            />
          </>
        }
      />

      {/* Switcher de los 7 módulos de Instalaciones y Gimnasio */}
      <div
        className={`p-2 ${surface} flex items-center gap-1.5 overflow-x-auto`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        <span className="px-2 text-[11px] font-mono text-slate-500 flex items-center gap-1 shrink-0">
          <QrCode className="w-3.5 h-3.5 text-rose-500" />
          <span>Módulos:</span>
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
                    ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/25'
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
