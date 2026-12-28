import React from 'react';
import { Download, Megaphone, Printer, QrCode } from 'lucide-react';
import { SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';
import { HelpInfoButton } from '../../help/HelpInfoButton';

interface ComunidadHeaderBarProps {
  moduleId: string;
  onExportCsv?: () => void;
  isDark: boolean;
}

export const ComunidadHeaderBar: React.FC<ComunidadHeaderBarProps> = ({
  moduleId,
  onExportCsv,
  isDark,
}) => {
  const { activeInstitution, navigateTo, isModuleAllowed, openSmartQR } = useSportPro();

  const areaModules = SYSTEM_MODULES.filter(
    (m) => m.areaId === 'area_comunidad' && isModuleAllowed(m.id)
  );
  const currentMod = SYSTEM_MODULES.find((m) => m.id === moduleId);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]';

  return (
    <div className="space-y-3">
      <CrimsonSectionBanner
        title={currentMod?.title ?? 'Comunidad y Comunicación'}
        subtitle={`Comunidad y Comunicación · ${activeInstitution.name}${currentMod?.description ? ` · ${currentMod.description}` : ''}`}
        icon={<Megaphone className="w-5 h-5" />}
        helpId={moduleId}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  openSmartQR({
                    code: `COM-${activeInstitution.id.toUpperCase()}-HUB`,
                    type: 'public_card',
                    institutionId: activeInstitution.id,
                    targetId: moduleId,
                    title: `${activeInstitution.name} · Portal Comunidad`,
                    subtitle: currentMod?.title ?? 'Comunicación Oficial',
                    metadata: {
                      Institución: activeInstitution.name,
                      Módulo: currentMod?.title ?? moduleId,
                      Estado: 'Portal Activo',
                    },
                  })
                }
                className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-300" />
                <span>QR Portal</span>
              </button>
              <HelpInfoButton helpId="comunidad.btn_qr" label="QR Portal" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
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
                  className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition-colors"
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

      {/* Quick Switcher across Comunidad y Comunicación + contextual shortcuts */}
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`p-2 ${surface} flex items-center gap-1.5 overflow-x-auto print:hidden`}
      >
        <span className="px-2 text-[11px] font-mono text-slate-500 flex items-center gap-1 shrink-0">
          <Megaphone className="w-3.5 h-3.5 text-[#C83246]" />
          <span>Canales:</span>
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
                    ? 'bg-[#C83246] text-white shadow-sm shadow-rose-950/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                {m.shortTitle}
              </button>
              <HelpInfoButton helpId={m.id} label={m.title} size="xs" />
            </div>
          );
        })}
        {SYSTEM_MODULES.filter((m) =>
          ['fan_engagement', 'streaming_vivo', 'cursos', 'documentos'].includes(m.id) &&
          m.areaId !== 'area_comunidad' &&
          isModuleAllowed(m.id)
        ).map((m) => {
          const active = m.id === moduleId;
          return (
            <div key={m.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo(m.id)}
                title={`Acceso secundario (${m.title})`}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#C83246] border-[#C83246] text-white shadow-sm'
                    : isDark
                    ? 'border-white/[0.08] text-slate-300 hover:bg-white/[0.05]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                ↗ {m.shortTitle}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
