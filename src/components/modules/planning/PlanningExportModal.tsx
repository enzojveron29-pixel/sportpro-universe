import React, { useState } from 'react';
import {
  FileCode2,
  FileSpreadsheet,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import {
  UniversalExportDocument,
  UniversalExportFormat,
  executeUniversalExport,
} from '../../../lib/universalExporters';
import {
  PlanningExportOptions,
  exportPlanningDOCX,
  exportPlanningPDF,
  exportPlanningXLSX,
} from '../../../lib/planningExporters';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import {
  MacrocyclePlan,
  MicrocycleWeek,
  PlannedSession,
  TrainingPlan,
  exportPlanningCSV,
} from '../../../lib/planningUtils';

interface PlanningExportModalProps {
  isOpen: boolean;
  isDark: boolean;
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  activePlan: TrainingPlan | null;
  activeMacro: MacrocyclePlan | null;
  activeMicro: MicrocycleWeek | null;
  activeSession: PlannedSession | null;
  allSessions: PlannedSession[];
  mediaAssets: PlanningMediaAsset[];
  onClose: () => void;
  onPrintDirect: (options: PlanningExportOptions, sessions: PlannedSession[]) => void;
}

export const PlanningExportModal: React.FC<PlanningExportModalProps> = ({
  isOpen,
  isDark,
  institutionName,
  institutionInitials,
  institutionPrimaryColor,
  institutionLogoUrl,
  activePlan,
  activeMacro,
  activeMicro,
  activeSession,
  allSessions,
  mediaAssets,
  onClose,
  onPrintDirect,
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [options, setOptions] = useState<PlanningExportOptions>({
    scope: 'full_plan',
    orientation: 'portrait',
    includeCrestAndInstitution: true,
    includePlanMetadata: true,
    includeObjectives: true,
    includeWeeklyCalendar: true,
    includeSessionExercises: true,
    includeLoadsAndRest: true,
    includeTechnicalCues: true,
    includeMediaReferences: true,
    includeObservations: true,
    includeSignatureBlock: true,
  });

  if (!isOpen) return null;

  const targetSessions =
    options.scope === 'session' && activeSession
      ? [activeSession]
      : options.scope === 'microcycle' && activeMicro
      ? allSessions.filter((s) => s.microcycleId === activeMicro.id)
      : allSessions;

  const buildPlanningUniversalDoc = (): UniversalExportDocument => {
    const flattenedRows: Array<Record<string, string | number>> = targetSessions.flatMap(
      (s): Array<Record<string, string | number>> =>
        s.exercises.length > 0
          ? s.exercises.map((ex) => ({
              session: s.title,
              block: String(ex.blockType || '-'),
              exercise: ex.exerciseName || '-',
              sets: ex.sets ?? '',
              reps: ex.reps || ex.setsReps || '-',
              loadKg: ex.loadKg ?? '',
              restSec: ex.restBetweenSetsSec ?? '',
              rpe: ex.intensityRpe ?? '',
              cues: ex.technicalCues || ex.notes || '',
            }))
          : [
              {
                session: s.title,
                block: '-',
                exercise: 'Sin ejercicios cargados',
                sets: '',
                reps: '',
                loadKg: '',
                restSec: '',
                rpe: '',
                cues: s.objective || '',
              },
            ]
    );
    return {
      fileBaseName: activePlan?.name || activeMacro?.title || 'planificacion_sportpro',
      title: activePlan?.name || activeMacro?.title || 'Planificación Deportiva',
      subtitle: activeMicro?.name
        ? `${activeMicro.name} · ${targetSessions.length} sesiones`
        : `${targetSessions.length} sesiones planificadas`,
      institutionName,
      institutionInitials,
      institutionPrimaryColor,
      institutionLogoUrl,
      metadata: [
        { label: 'Institución', value: institutionName },
        { label: 'Deporte / Área', value: activePlan?.sport || activeMacro?.disciplineName || '-' },
        { label: 'Categoría', value: activePlan?.categoryName || activeMacro?.categoryName || '-' },
        { label: 'Temporada', value: activePlan?.season || (activeMacro?.seasonYear ? String(activeMacro.seasonYear) : '-') },
        { label: 'Microciclo', value: activeMicro?.name || 'Completo' },
        { label: 'Sesiones', value: String(targetSessions.length) },
      ],
      kpis: [
        { label: 'Sesiones', value: String(targetSessions.length) },
        {
          label: 'Ejercicios',
          value: String(targetSessions.reduce((acc, s) => acc + s.exercises.length, 0)),
        },
        {
          label: 'Duración total',
          value: `${targetSessions.reduce((acc, s) => acc + (s.durationMin || 0), 0)} min`,
        },
      ],
      columns: [
        { key: 'session', label: 'Sesión', width: 22 },
        { key: 'block', label: 'Bloque', width: 16 },
        { key: 'exercise', label: 'Ejercicio / Estación', width: 28 },
        { key: 'sets', label: 'Series', width: 9 },
        { key: 'reps', label: 'Reps / Tiempo', width: 14 },
        { key: 'loadKg', label: 'Carga (kg)', width: 12 },
        { key: 'restSec', label: 'Pausa (s)', width: 10 },
        { key: 'rpe', label: 'RPE', width: 8 },
        { key: 'cues', label: 'Indicaciones Técnicas', width: 28 },
      ],
      rows: flattenedRows,
      checklist: [
        'Verificar entrada en calor y movilidad articular específica.',
        'Confirmar cargas, pausas y volumen según objetivo del microciclo.',
        'Registrar asistencia, RPE real y observaciones post-sesión.',
      ],
      notes: activePlan?.generalObjective || activeMacro?.primaryObjective || '',
      blankRowCount: 16,
      signatureLabels: ['Director Técnico / Head Coach', 'Preparador Físico', 'Fecha y Sello'],
    };
  };

  const handleRunExport = async (kind: 'pdf' | 'docx' | 'xlsx') => {
    setBusy(kind);
    try {
      const payload = {
        institutionName,
        institutionInitials,
        institutionPrimaryColor,
        institutionLogoUrl,
        plan: activePlan,
        macro: activeMacro,
        micro: activeMicro,
        sessions: targetSessions,
        mediaAssets,
        options,
      };
      if (kind === 'pdf') await exportPlanningPDF(payload);
      if (kind === 'docx') await exportPlanningDOCX(payload);
      if (kind === 'xlsx') await exportPlanningXLSX(payload);
    } finally {
      setBusy(null);
    }
  };

  const handleUniversal = async (format: UniversalExportFormat, blankTemplate: boolean) => {
    const key = `${blankTemplate ? 'tpl' : 'data'}_${format}`;
    setBusy(key);
    try {
      await executeUniversalExport(format, buildPlanningUniversalDoc(), {
        blankTemplate,
        orientation: options.orientation,
        includeChecklist: options.includeObjectives,
        includeSignatures: options.includeSignatureBlock,
      });
    } finally {
      setBusy(null);
    }
  };

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const toggles: Array<{ key: keyof PlanningExportOptions; label: string }> = [
    { key: 'includeCrestAndInstitution', label: 'Escudo e Institución' },
    { key: 'includePlanMetadata', label: 'Datos Generales y Cuerpo Técnico' },
    { key: 'includeObjectives', label: 'Objetivos Generales y Específicos' },
    { key: 'includeWeeklyCalendar', label: 'Calendario / Resumen de Sesiones' },
    { key: 'includeSessionExercises', label: 'Bloques y Lista de Ejercicios' },
    { key: 'includeLoadsAndRest', label: 'Series, Repeticiones, Cargas y Pausas' },
    { key: 'includeTechnicalCues', label: 'Indicaciones Técnicas' },
    { key: 'includeMediaReferences', label: 'Referencias Multimedia Vinculadas' },
    { key: 'includeObservations', label: 'Observaciones Generales' },
    { key: 'includeSignatureBlock', label: 'Espacio para Firmas' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className={`w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}>
        <div className={`flex items-center justify-between border-b px-5 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div>
            <h3 className="font-display text-base font-bold">Exportación & Impresión Profesional</h3>
            <p className={`text-xs ${mutedCls}`}>
              Selecciona alcance, formato e información a incluir ({targetSessions.length} sesiones).
            </p>
          </div>
          <button type="button" onClick={onClose} className={`rounded-lg p-1.5 ${isDark ? 'hover:bg-[#182032]' : 'hover:bg-slate-100'}`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={`mb-1 block font-semibold ${mutedCls}`}>Alcance del documento</label>
              <select
                value={options.scope}
                onChange={(e) =>
                  setOptions((o) => ({
                    ...o,
                    scope: e.target.value as PlanningExportOptions['scope'],
                  }))
                }
                className={`w-full rounded-xl border px-3 py-2 focus:border-rose-500 focus:outline-none ${
                  isDark ? 'border-white/[0.10] bg-[#0B0E14] text-white' : 'border-slate-200/90 bg-white'
                }`}
              >
                <option value="full_plan">Planificación completa ({allSessions.length} sesiones)</option>
                <option value="microcycle">Microciclo activo</option>
                <option value="session">Sesión activa únicamente</option>
              </select>
            </div>
            <div>
              <label className={`mb-1 block font-semibold ${mutedCls}`}>Orientación</label>
              <select
                value={options.orientation}
                onChange={(e) =>
                  setOptions((o) => ({
                    ...o,
                    orientation: e.target.value as PlanningExportOptions['orientation'],
                  }))
                }
                className={`w-full rounded-xl border px-3 py-2 focus:border-rose-500 focus:outline-none ${
                  isDark ? 'border-white/[0.10] bg-[#0B0E14] text-white' : 'border-slate-200/90 bg-white'
                }`}
              >
                <option value="portrait">Vertical (A4)</option>
                <option value="landscape">Apaisado / Horizontal (A4)</option>
              </select>
            </div>
          </div>

          <div>
            <p className="mb-2 font-bold uppercase tracking-wider text-rose-500">
              Secciones Configurables
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {toggles.map((t) => (
                <label
                  key={t.key}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 ${
                    isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(options[t.key])}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, [t.key]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-rose-600"
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className={`space-y-3 border-t pt-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleRunExport('pdf')}
                className="flex flex-col items-center justify-center gap-1 rounded-xl bg-rose-600 py-3 font-bold text-white hover:bg-rose-500 cursor-pointer disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                {busy === 'pdf' ? 'Generando...' : 'PDF'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleRunExport('docx')}
                className="flex flex-col items-center justify-center gap-1 rounded-xl bg-sky-600 py-3 font-bold text-white hover:bg-sky-500 cursor-pointer disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                {busy === 'docx' ? 'Generando...' : 'Word (.docx)'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleRunExport('xlsx')}
                className="flex flex-col items-center justify-center gap-1 rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {busy === 'xlsx' ? 'Generando...' : 'Excel (.xlsx)'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => exportPlanningCSV(activeMacro, targetSessions)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 font-bold cursor-pointer disabled:opacity-50 ${
                  isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4 text-teal-500" />
                CSV
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleUniversal('json', false)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 font-bold cursor-pointer disabled:opacity-50 ${
                  isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
                }`}
              >
                <FileCode2 className="h-4 w-4 text-amber-500" />
                {busy === 'data_json' ? '...' : 'JSON'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => onPrintDirect(options, targetSessions)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 font-bold cursor-pointer disabled:opacity-50 ${
                  isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
                }`}
              >
                <Printer className="h-4 w-4" />
                Imprimir
              </button>
            </div>

            <div className={`rounded-xl border p-3 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'}`}>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-500">
                Plantillas en blanco para imprimir y completar
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleUniversal('pdf', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 text-rose-500" />
                  <span>{busy === 'tpl_pdf' ? '...' : 'PDF'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleUniversal('docx', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 text-sky-500" />
                  <span>{busy === 'tpl_docx' ? '...' : 'Word'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleUniversal('xlsx', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{busy === 'tpl_xlsx' ? '...' : 'Excel'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleUniversal('csv', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-teal-500" />
                  <span>{busy === 'tpl_csv' ? '...' : 'CSV'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleUniversal('print', true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-semibold cursor-pointer disabled:opacity-50 ${
                    isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 bg-white hover:bg-slate-100'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
