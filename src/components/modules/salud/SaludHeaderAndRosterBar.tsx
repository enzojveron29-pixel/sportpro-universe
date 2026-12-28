import React from 'react';
import {
  Activity,
  Calculator,
  Download,
  HeartPulse,
  PenTool,
  QrCode,
  Users,
} from 'lucide-react';
import { SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { SaludAthleteProfile } from '../../../lib/saludUtils';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';
import { HelpInfoButton } from '../../help/HelpInfoButton';

interface SaludHeaderAndRosterBarProps {
  moduleId: string;
  athletes: SaludAthleteProfile[];
  selectedAthleteId: string;
  onSelectAthlete: (id: string) => void;
  onExportCsv?: () => void;
  isDark: boolean;
}

export const SaludHeaderAndRosterBar: React.FC<SaludHeaderAndRosterBarProps> = ({
  moduleId,
  athletes,
  selectedAthleteId,
  onSelectAthlete,
  onExportCsv,
  isDark,
}) => {
  const {
    activeInstitution,
    navigateTo,
    isModuleAllowed,
    setCalculatorsOpen,
    setSignaturePadOpen,
    openSmartQR,
  } = useSportPro();

  const saludModules = SYSTEM_MODULES.filter(
    (m) => m.areaId === 'area_salud' && isModuleAllowed(m.id)
  );
  const currentMod = SYSTEM_MODULES.find((m) => m.id === moduleId);
  const selectedAthlete = athletes.find((a) => a.id === selectedAthleteId) || athletes[0];

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.1] text-slate-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';

  return (
    <div className="space-y-3">
      {/* Main Header */}
      <CrimsonSectionBanner
        title={currentMod?.title ?? 'Rendimiento y Salud'}
        subtitle={`${activeInstitution.name} · Ciencias del Deporte & Salud${currentMod?.description ? ` — ${currentMod.description}` : ''}`}
        icon={<HeartPulse className="w-5 h-5" />}
        helpId={moduleId}
        rightSlot={
          <>
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-rose-100/80" />
              <select
                value={selectedAthlete?.id || ''}
                onChange={(e) => onSelectAthlete(e.target.value)}
                aria-label="Seleccionar deportista"
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${inputCls}`}
              >
                {athletes.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.category}
                  </option>
                ))}
              </select>
              <HelpInfoButton helpId="salud.selector_deportista" label="Selector de Deportista" isMandatoryWarning size="xs" />
            </div>

            {selectedAthlete && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    openSmartQR({
                      code: `SALUD-${selectedAthlete.dni}`,
                      type: 'athlete',
                      institutionId: activeInstitution.id,
                      targetId: selectedAthlete.id,
                      title: `${selectedAthlete.name} · Legajo Salud`,
                      subtitle: `${selectedAthlete.discipline} · ${selectedAthlete.category}`,
                      metadata: {
                        DNI: selectedAthlete.dni,
                        'Apto Médico': `${selectedAthlete.medicalStatus} (${selectedAthlete.medicalValidUntil})`,
                        Grupo: selectedAthlete.bloodType,
                        Alergias: selectedAthlete.allergies,
                      },
                    })
                  }
                  className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                  <span>QR Salud</span>
                </button>
                <HelpInfoButton helpId="salud.btn_qr" label="QR Salud" size="xs" />
              </div>
            )}

            {onExportCsv && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <HelpInfoButton helpId="reportes" label="Exportar CSV Salud" size="xs" />
              </div>
            )}

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCalculatorsOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Calculator className="w-3.5 h-3.5 text-sky-300" />
                <span>Calculadoras</span>
              </button>
              <HelpInfoButton helpId="salud.btn_calculadoras" label="Calculadoras Deportivas" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSignaturePadOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm shadow-emerald-500/20 transition-colors"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Firma Médica</span>
              </button>
              <HelpInfoButton helpId="salud.btn_firma" label="Firma Médica" isMandatoryWarning size="xs" />
            </div>
          </>
        }
      />

      {/* Quick Sub-Module Switcher across all 19 Rendimiento & Salud Labs */}
      <div
        className={`p-2 ${surface} flex items-center gap-1.5 overflow-x-auto`}
        style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
      >
        <span className="px-2 text-[11px] font-mono text-slate-500 flex items-center gap-1 shrink-0">
          <Activity className="w-3.5 h-3.5 text-emerald-500" />
          <span>Labs:</span>
        </span>
        {saludModules.map((m) => {
          const active = m.id === moduleId;
          return (
            <div key={m.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo(m.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/25'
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
