import React, { useMemo, useState } from 'react';
import {
  Activity,
  CalendarRange,
  Layers,
  Plus,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CategoryDivisionRecord,
  DisciplineRecord,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';
import {
  MESOCYCLE_PHASES,
  MICROCYCLE_TYPES,
  MacrocyclePlan,
  MesocycleBlock,
  MesocyclePhase,
  MicrocycleType,
  MicrocycleWeek,
  PERIODIZATION_MODELS,
  PeriodizationModel,
  PlannedSession,
  addDaysISO,
  computeMicrocycleLoadStats,
  getMondayISO,
} from '../../../lib/planningUtils';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';

interface PeriodizationTabProps {
  isDark: boolean;
  macrocycles: MacrocyclePlan[];
  mesocycles: MesocycleBlock[];
  microcycles: MicrocycleWeek[];
  sessions: PlannedSession[];
  categories: CategoryDivisionRecord[];
  allCategories?: CategoryDivisionRecord[];
  disciplines?: DisciplineRecord[];
  onCreateMacro: (macro: MacrocyclePlan) => void;
  onUpdateMacro: (id: string, patch: Partial<MacrocyclePlan>) => void;
  onDeleteMacro: (id: string) => void;
  onCreateMeso: (meso: MesocycleBlock) => void;
  onDeleteMeso: (id: string) => void;
  onCreateMicro: (micro: MicrocycleWeek) => void;
  onDeleteMicro: (id: string) => void;
  onAutoGenerateMicroSessions: (micro: MicrocycleWeek) => void;
}

export const PeriodizationTab: React.FC<PeriodizationTabProps> = ({
  isDark,
  macrocycles,
  mesocycles,
  microcycles,
  sessions,
  categories,
  allCategories,
  disciplines = [],
  onCreateMacro,
  onDeleteMacro,
  onCreateMeso,
  onDeleteMeso,
  onCreateMicro,
  onDeleteMicro,
  onAutoGenerateMicroSessions,
}) => {
  const [selectedMacroId, setSelectedMacroId] = useState<string>(macrocycles[0]?.id || '');
  const [showMacroForm, setShowMacroForm] = useState(false);
  const [showMesoForm, setShowMesoForm] = useState(false);
  const [showMicroForm, setShowMicroForm] = useState(false);

  // Quick creation forms
  const [newMacroTitle, setNewMacroTitle] = useState('');
  const [newMacroModel, setNewMacroModel] = useState<PeriodizationModel>('Periodización Táctica');
  const [newMacroCatId, setNewMacroCatId] = useState<string>(categories[0]?.id || '');
  const lookupCategories = allCategories && allCategories.length > 0 ? allCategories : categories;

  const [newMesoName, setNewMesoName] = useState('');
  const [newMesoPhase, setNewMesoPhase] = useState<MesocyclePhase>('Preparatorio Específico');
  const [newMesoWeeks, setNewMesoWeeks] = useState(4);
  const [newMesoVol, setNewMesoVol] = useState(75);
  const [newMesoInt, setNewMesoInt] = useState(80);

  const [newMicroName, setNewMicroName] = useState('');
  const [newMicroType, setNewMicroType] = useState<MicrocycleType>('Competitivo Estándar');
  const [newMicroMesoId, setNewMicroMesoId] = useState<string>(mesocycles[0]?.id || '');
  const [newMicroStartISO, setNewMicroStartISO] = useState<string>(getMondayISO());

  const activeMacro =
    macrocycles.find((m) => m.id === selectedMacroId) || macrocycles[0] || null;
  const macroMesos = mesocycles.filter((m) => m.macrocycleId === activeMacro?.id);
  const macroMicros = microcycles.filter((m) => m.macrocycleId === activeMacro?.id);

  const chartData = useMemo(() => {
    if (macroMicros.length > 0) {
      return macroMicros
        .slice()
        .sort((a, b) => a.weekNumber - b.weekNumber)
        .map((mic) => {
          const micSessions = sessions.filter((s) => s.microcycleId === mic.id && !s.isRestDay);
          const stats = computeMicrocycleLoadStats(micSessions);
          return {
            name: mic.code,
            cargaPlan: mic.targetLoadAu,
            cargaReal: stats.totalLoadAu || Math.round(mic.targetLoadAu * 0.9),
            acwr: stats.acwrEstimate,
            monotonia: stats.monotony,
          };
        });
    }
    return macroMesos.map((meso, idx) => ({
      name: `M${idx + 1}`,
      cargaPlan: meso.focusVolumePct * 30,
      cargaReal: meso.focusIntensityPct * 28,
      acwr: Number(((meso.targetAcwrMin + meso.targetAcwrMax) / 2).toFixed(2)),
      monotonia: 1.4,
    }));
  }, [macroMicros, macroMesos, sessions]);

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const handleAddMacro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMacroTitle.trim()) return;
    const cat = categories.find((c) => c.id === newMacroCatId) || categories[0];
    const disc = disciplines.find((d) => d.id === cat?.disciplineId);
    const startISO = getMondayISO();
    const created: MacrocyclePlan = {
      id: `macro_${Date.now()}`,
      code: `MAC-${new Date().getFullYear()}-${String(macrocycles.length + 1).padStart(2, '0')}`,
      title: newMacroTitle.trim(),
      seasonYear: new Date().getFullYear(),
      sportId: disc?.id || cat?.disciplineId,
      categoryId: cat?.id || 'cat_1',
      categoryName: cat?.name || 'Sin categoría',
      disciplineName: disc?.name || 'Multi-deporte',
      headCoach: cat?.headCoach || 'DT Principal',
      fitnessCoach: cat?.fitnessCoach || 'PF Coordinador',
      modelType: newMacroModel,
      startDateISO: startISO,
      endDateISO: addDaysISO(startISO, 168),
      primaryObjective: 'Progresión anual estructurada de rendimiento y control de carga.',
      competitions: 'Torneo Oficial de Temporada',
      status: 'En Curso',
      categoryBindings: cat
        ? [{ sportId: disc?.id || cat.disciplineId || '', categoryId: cat.id }]
        : undefined,
    };
    onCreateMacro(created);
    setSelectedMacroId(created.id);
    setNewMacroTitle('');
  };

  const handleAddMeso = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMacro || !newMesoName.trim()) return;
    const lastWeek = macroMesos.reduce((max, m) => Math.max(max, m.startWeek + m.weeksCount - 1), 0);
    onCreateMeso({
      id: `meso_${Date.now()}`,
      macrocycleId: activeMacro.id,
      name: newMesoName.trim(),
      phase: newMesoPhase,
      startWeek: lastWeek + 1,
      weeksCount: Math.min(52, Math.max(1, Number(newMesoWeeks) || 1)),
      focusVolumePct: Math.min(100, Math.max(10, Number(newMesoVol) || 70)),
      focusIntensityPct: Math.min(100, Math.max(10, Number(newMesoInt) || 70)),
      targetAcwrMin: 0.85,
      targetAcwrMax: 1.25,
      objective: `Bloque ${newMesoPhase} enfocado en adaptación progresiva.`,
    });
    setNewMesoName('');
  };

  const handleAddMicro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMacro || !newMicroName.trim()) return;
    const nextNum = macroMicros.length + 1;
    const created: MicrocycleWeek = {
      id: `micro_${Date.now()}`,
      macrocycleId: activeMacro.id,
      mesocycleId: newMicroMesoId || macroMesos[0]?.id || '',
      code: `MIC-S${String(nextNum).padStart(2, '0')}`,
      name: newMicroName.trim(),
      weekNumber: nextNum,
      startDateISO: newMicroStartISO,
      endDateISO: addDaysISO(newMicroStartISO, 6),
      microType: newMicroType,
      matchDayLabel: 'Competencia de fin de semana',
      targetLoadAu: newMicroType === 'Descarga / Tapering' ? 1650 : 2450,
      status: 'Borrador',
    };
    onCreateMicro(created);
    setNewMicroName('');
    setNewMicroStartISO(addDaysISO(newMicroStartISO, 7));
  };

  const phaseColor = (phase: MesocyclePhase) => {
    switch (phase) {
      case 'Preparatorio General':
        return '#3B7DDD';
      case 'Preparatorio Específico':
        return '#735EC2';
      case 'Competitivo':
        return '#C83246';
      case 'Transición / Descarga':
        return '#2E8B6D';
    }
  };

  return (
    <div className="space-y-5">
      {/* Step 1: Macrocycle Selector & Collapsible Creator */}
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${cardCls}`}>
        <CrimsonSectionBanner
          title="1. Macrociclo y Modelo de Periodización"
          subtitle="Seleccioná la temporada activa o creá un nuevo ciclo anual para organizar mesociclos."
          icon={<Activity className="h-4 w-4" />}
          helpId="planificaciones.macrociclo"
          rightSlot={
            <button
              type="button"
              onClick={() => setShowMacroForm((v) => !v)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-white/25 bg-black/30 px-3.5 py-2 text-xs font-bold text-white hover:bg-black/50 transition cursor-pointer"
            >
              {showMacroForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {showMacroForm ? 'Cerrar' : 'Nuevo Macrociclo'}
            </button>
          }
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {macrocycles.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMacroId(m.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeMacro?.id === m.id
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : isDark
                  ? 'border-white/[0.08] bg-[#0B0E14] text-slate-300 hover:border-white/[0.15]'
                  : 'border-slate-200/90 bg-slate-50 text-slate-700 hover:border-slate-400'
              }`}
            >
              {m.code} · {m.title}
            </button>
          ))}
        </div>

        {showMacroForm && (
          <form
            onSubmit={(e) => {
              handleAddMacro(e);
              setShowMacroForm(false);
            }}
            className={`mt-4 grid grid-cols-1 gap-2 border-t pt-4 sm:grid-cols-4 ${
              isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
            }`}
          >
            <input
              value={newMacroTitle}
              onChange={(e) => setNewMacroTitle(e.target.value)}
              placeholder="Título nuevo macrociclo (ej. Temporada Clausura 2026)"
              className={inputCls}
            />
            <select
              value={newMacroModel}
              onChange={(e) => setNewMacroModel(e.target.value as PeriodizationModel)}
              className={inputCls}
            >
              {PERIODIZATION_MODELS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <select
              value={categories.some((c) => c.id === newMacroCatId) ? newMacroCatId : categories[0]?.id || ''}
              onChange={(e) => setNewMacroCatId(e.target.value)}
              className={inputCls}
            >
              {categories.map((c) => {
                const disc = disciplines.find((d) => d.id === c.disciplineId);
                return (
                  <option key={c.id} value={c.id}>
                    {c.name}{disc ? ` · ${disc.name}` : ''}
                  </option>
                );
              })}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Guardar Macrociclo
            </button>
          </form>
        )}
      </div>

      {activeMacro && (() => {
        const activeMacroCat = resolveCanonicalCategoryName(
          activeMacro.categoryId,
          activeMacro.categoryName,
          lookupCategories
        );
        return (
        <>
          {/* Timeline Gantt / Periodization Stage Bar */}
          <div className={`rounded-2xl border p-5 ${cardCls}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold">
                  Línea de Tiempo & Etapas de Periodización · {activeMacro.title}
                </h3>
                <p className={`text-xs ${mutedCls}`}>
                  {activeMacro.disciplineName} · {activeMacroCat.name}
                  {activeMacroCat.isArchived ? ' (Archivada)' : ''} · Modelo: {activeMacro.modelType} · {activeMacro.startDateISO} → {activeMacro.endDateISO}
                </p>
              </div>
              {macrocycles.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteMacro(activeMacro.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar Macro
                </button>
              )}
            </div>

            {macroMesos.length > 0 && (
              <div className={`mb-4 flex w-full overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                {macroMesos.map((meso) => (
                  <div
                    key={meso.id}
                    style={{
                      flexGrow: meso.weeksCount,
                      backgroundColor: `${phaseColor(meso.phase)}22`,
                      borderRight: '1px solid rgba(148,163,184,0.2)',
                    }}
                    className="min-w-[110px] p-3"
                  >
                    <span
                      className="font-mono text-[10px] font-bold uppercase"
                      style={{ color: phaseColor(meso.phase) }}
                    >
                      {meso.phase}
                    </span>
                    <p className="mt-0.5 truncate text-xs font-bold">{meso.name}</p>
                    <p className={`mt-0.5 font-mono text-[10px] tabular-nums ${mutedCls}`}>
                      Sem {meso.startWeek}-{meso.startWeek + meso.weeksCount - 1} · Vol {meso.focusVolumePct}% · Int {meso.focusIntensityPct}%
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Load Distribution Chart */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#C68A32' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: isDark ? '#f1f5f9' : '#0f172a',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="cargaPlan"
                    name="Carga Objetivo (AU)"
                    fill="#C8324633"
                    stroke="#C83246"
                  />
                  <Bar yAxisId="left" dataKey="cargaReal" name="Carga Sesiones (AU)" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="acwr" name="ACWR Estimado" stroke="#C68A32" strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Step 3: Mesocycles & Microcycles Split */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Mesocycles */}
            <div className={`rounded-2xl border p-5 space-y-3 ${cardCls}`}>
              <CrimsonSectionBanner
                title={`2. Mesociclos y Fases (${macroMesos.length})`}
                icon={<Layers className="h-4 w-4" />}
                helpId="planificaciones.mesociclos"
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowMesoForm((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/50 transition cursor-pointer"
                  >
                    {showMesoForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {showMesoForm ? 'Cerrar' : 'Agregar Mesociclo'}
                  </button>
                }
              />

              {showMesoForm && (
                <form
                  onSubmit={(e) => {
                    handleAddMeso(e);
                    setShowMesoForm(false);
                  }}
                  className={`mb-4 grid grid-cols-2 gap-2 rounded-xl border p-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}
                >
                  <input
                    value={newMesoName}
                    onChange={(e) => setNewMesoName(e.target.value)}
                    placeholder="Nombre mesociclo..."
                    className={`${inputCls} col-span-2`}
                  />
                  <select
                    value={newMesoPhase}
                    onChange={(e) => setNewMesoPhase(e.target.value as MesocyclePhase)}
                    className={inputCls}
                  >
                    {MESOCYCLE_PHASES.map((ph) => (
                      <option key={ph} value={ph}>{ph}</option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-1">
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={newMesoWeeks}
                      onChange={(e) => setNewMesoWeeks(Number(e.target.value) || 4)}
                      className={`${inputCls} font-mono`}
                      title="Semanas"
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={newMesoVol}
                      onChange={(e) => setNewMesoVol(Number(e.target.value) || 70)}
                      className={`${inputCls} font-mono`}
                      title="Volumen %"
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={newMesoInt}
                      onChange={(e) => setNewMesoInt(Number(e.target.value) || 75)}
                      className={`${inputCls} font-mono`}
                      title="Intensidad %"
                    />
                  </div>
                  <button
                    type="submit"
                    className="col-span-2 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    Guardar Mesociclo
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {macroMesos.map((meso) => {
                  const accent = phaseColor(meso.phase);
                  return (
                  <div
                    key={meso.id}
                    style={{ '--neon-accent': accent } as React.CSSProperties}
                    className="sp-neon-card flex items-center justify-between gap-2 p-3.5 text-xs"
                  >
                    <div>
                      <span
                        className="font-mono text-[10px] font-bold uppercase"
                        style={{ color: accent }}
                      >
                        {meso.phase} · Sem {meso.startWeek}-{meso.startWeek + meso.weeksCount - 1}
                      </span>
                      <p className="font-display font-bold text-sm">{meso.name}</p>
                      <p className={`tabular-nums ${mutedCls}`}>
                        Vol {meso.focusVolumePct}% · Int {meso.focusIntensityPct}% · ACWR {meso.targetAcwrMin}-{meso.targetAcwrMax}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteMeso(meso.id)}
                      className="rounded p-1 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  );
                })}
              </div>
            </div>

            {/* Microcycles */}
            <div className={`rounded-2xl border p-5 space-y-3 ${cardCls}`}>
              <CrimsonSectionBanner
                title={`3. Microciclos Semanales (${macroMicros.length})`}
                icon={<CalendarRange className="h-4 w-4" />}
                helpId="planificaciones.microciclos"
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowMicroForm((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/50 transition cursor-pointer"
                  >
                    {showMicroForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {showMicroForm ? 'Cerrar' : 'Crear Microciclo'}
                  </button>
                }
              />

              {showMicroForm && (
                <form
                  onSubmit={(e) => {
                    handleAddMicro(e);
                    setShowMicroForm(false);
                  }}
                  className={`mb-4 grid grid-cols-2 gap-2 rounded-xl border p-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}
                >
                  <input
                    value={newMicroName}
                    onChange={(e) => setNewMicroName(e.target.value)}
                    placeholder="Nombre microciclo (ej. Semana 10 · Tapering)"
                    className={`${inputCls} col-span-2`}
                  />
                  <select
                    value={newMicroType}
                    onChange={(e) => setNewMicroType(e.target.value as MicrocycleType)}
                    className={inputCls}
                  >
                    {MICROCYCLE_TYPES.map((mt) => (
                      <option key={mt} value={mt}>{mt}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={newMicroStartISO}
                    onChange={(e) => setNewMicroStartISO(e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                  <select
                    value={newMicroMesoId}
                    onChange={(e) => setNewMicroMesoId(e.target.value)}
                    className={`${inputCls} col-span-2`}
                  >
                    <option value="">Sin mesociclo específico</option>
                    {macroMesos.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="col-span-2 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    Guardar Microciclo
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {macroMicros.map((mic, mIdx) => {
                  const micCount = sessions.filter((s) => s.microcycleId === mic.id).length;
                  const micColors = ['#C83246', '#3B7DDD', '#2E8B6D', '#735EC2', '#C96846'];
                  const micAccent = micColors[mIdx % micColors.length];
                  return (
                    <div
                      key={mic.id}
                      style={{ '--neon-accent': micAccent } as React.CSSProperties}
                      className="sp-neon-card flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] font-bold" style={{ color: micAccent }}>
                          {mic.code} · {mic.microType}
                        </span>
                        <p className="truncate font-display font-bold text-sm">{mic.name}</p>
                        <p className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                          {mic.startDateISO} → {mic.endDateISO} · {micCount} sesiones
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAutoGenerateMicroSessions(mic)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-600 hover:text-white cursor-pointer"
                          title="Autogenerar sesiones base del microciclo"
                        >
                          <Wand2 className="h-3 w-3" />
                          Autogenerar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMicro(mic.id)}
                          className="rounded p-1 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
        );
      })()}
    </div>
  );
};
