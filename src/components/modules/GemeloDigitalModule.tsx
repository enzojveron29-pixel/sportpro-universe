import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  CloudRain,
  Compass,
  Cpu,
  Dices,
  Download,
  Flame,
  Gauge,
  History,
  Maximize2,
  Minimize2,
  RotateCcw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import {
  DEFAULT_SIMULATION_CONFIG,
  PitchCondition,
  SIMULATION_PRESETS,
  SimulationConfig,
  SquadPlanRole,
  TacticalFormation,
  exportGemeloPdfReport,
  loadScenarioSnapshot,
  runMonteCarloMatch,
  runSimulation,
  saveScenarioSnapshot,
} from '../../lib/gemeloDigitalUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';

type StudioTab = 'carga_partido' | 'plantel' | 'montecarlo' | 'historial';
type ParamGroup = 'carga' | 'tactica' | 'entorno';

const FORMATION_ZONES: Record<
  TacticalFormation,
  Array<{ pos: 'ARQ' | 'DEF' | 'MED' | 'DEL'; label: string; x: number; y: number }>
> = {
  '4-3-3': [
    { pos: 'ARQ', label: 'ARQ', x: 10, y: 50 },
    { pos: 'DEF', label: 'LD', x: 28, y: 18 },
    { pos: 'DEF', label: 'DFC', x: 25, y: 39 },
    { pos: 'DEF', label: 'DFC', x: 25, y: 61 },
    { pos: 'DEF', label: 'LI', x: 28, y: 82 },
    { pos: 'MED', label: 'MCD', x: 46, y: 50 },
    { pos: 'MED', label: 'MC', x: 54, y: 27 },
    { pos: 'MED', label: 'MC', x: 54, y: 73 },
    { pos: 'DEL', label: 'ED', x: 77, y: 20 },
    { pos: 'DEL', label: 'DC', x: 82, y: 50 },
    { pos: 'DEL', label: 'EI', x: 77, y: 80 },
  ],
  '4-4-2': [
    { pos: 'ARQ', label: 'ARQ', x: 10, y: 50 },
    { pos: 'DEF', label: 'LD', x: 28, y: 16 },
    { pos: 'DEF', label: 'DFC', x: 25, y: 38 },
    { pos: 'DEF', label: 'DFC', x: 25, y: 62 },
    { pos: 'DEF', label: 'LI', x: 28, y: 84 },
    { pos: 'MED', label: 'MD', x: 53, y: 18 },
    { pos: 'MED', label: 'MC', x: 48, y: 40 },
    { pos: 'MED', label: 'MC', x: 48, y: 60 },
    { pos: 'MED', label: 'MI', x: 53, y: 82 },
    { pos: 'DEL', label: 'DC', x: 79, y: 37 },
    { pos: 'DEL', label: 'DC', x: 79, y: 63 },
  ],
  '3-5-2': [
    { pos: 'ARQ', label: 'ARQ', x: 10, y: 50 },
    { pos: 'DEF', label: 'DFC', x: 26, y: 24 },
    { pos: 'DEF', label: 'LIB', x: 23, y: 50 },
    { pos: 'DEF', label: 'DFC', x: 26, y: 76 },
    { pos: 'MED', label: 'CAR', x: 50, y: 13 },
    { pos: 'MED', label: 'MC', x: 47, y: 36 },
    { pos: 'MED', label: 'MCO', x: 58, y: 50 },
    { pos: 'MED', label: 'MC', x: 47, y: 64 },
    { pos: 'MED', label: 'CAR', x: 50, y: 87 },
    { pos: 'DEL', label: 'DC', x: 80, y: 38 },
    { pos: 'DEL', label: 'DC', x: 80, y: 62 },
  ],
  '4-2-3-1': [
    { pos: 'ARQ', label: 'ARQ', x: 10, y: 50 },
    { pos: 'DEF', label: 'LD', x: 27, y: 17 },
    { pos: 'DEF', label: 'DFC', x: 24, y: 39 },
    { pos: 'DEF', label: 'DFC', x: 24, y: 61 },
    { pos: 'DEF', label: 'LI', x: 27, y: 83 },
    { pos: 'MED', label: 'MCD', x: 44, y: 37 },
    { pos: 'MED', label: 'MCD', x: 44, y: 63 },
    { pos: 'MED', label: 'MP', x: 64, y: 50 },
    { pos: 'DEL', label: 'ED', x: 66, y: 20 },
    { pos: 'DEL', label: 'EI', x: 66, y: 80 },
    { pos: 'DEL', label: 'DC', x: 83, y: 50 },
  ],
};

function formatDelta(current: number, base: number | null, suffix = '', invertGood = false): { text: string; tone: string } | null {
  if (base === null) return null;
  const diff = Number((current - base).toFixed(2));
  if (diff === 0) return { text: `0${suffix}`, tone: 'text-slate-400' };
  const sign = diff > 0 ? '+' : '';
  const positiveIsGood = !invertGood;
  const isGood = diff > 0 ? positiveIsGood : !positiveIsGood;
  return {
    text: `${sign}${diff}${suffix}`,
    tone: isGood ? 'text-emerald-500' : 'text-amber-500',
  };
}

export const GemeloDigitalModule: React.FC = () => {
  const {
    activeInstitution,
    moduleItems,
    createModuleItem,
    softDeleteModuleItem,
    theme,
    studioMode,
    setStudioMode,
  } = useSportPro();

  const isDark = theme === 'dark';

  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);
  const [baselineConfig, setBaselineConfig] = useState<SimulationConfig | null>(null);
  const [squadRoles, setSquadRoles] = useState<Record<string, SquadPlanRole>>({});
  const [baselineSquadRoles, setBaselineSquadRoles] = useState<Record<string, SquadPlanRole>>({});
  const [activeTab, setActiveTab] = useState<StudioTab>('carga_partido');
  const [paramGroup, setParamGroup] = useState<ParamGroup>('carga');
  const [mcSeedOffset, setMcSeedOffset] = useState(0);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const institutionPersonas = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === activeInstitution.id && i.moduleId === 'personas'
      ),
    [moduleItems, activeInstitution.id]
  );

  const savedScenarios = useMemo(
    () =>
      moduleItems.filter(
        (i) =>
          !i.deleted &&
          i.institutionId === activeInstitution.id &&
          i.moduleId === 'gemelo_digital_simulador'
      ),
    [moduleItems, activeInstitution.id]
  );

  const sim = useMemo(
    () => runSimulation(config, institutionPersonas, squadRoles),
    [config, institutionPersonas, squadRoles]
  );

  const baselineSim = useMemo(
    () => (baselineConfig ? runSimulation(baselineConfig, institutionPersonas, baselineSquadRoles) : null),
    [baselineConfig, institutionPersonas, baselineSquadRoles]
  );

  const monteCarlo = useMemo(
    () => runMonteCarloMatch(config, sim, 500, mcSeedOffset),
    [config, sim, mcSeedOffset]
  );

  const updateField = <K extends keyof SimulationConfig>(key: K, value: SimulationConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (presetId: string) => {
    const found = SIMULATION_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setConfig({ ...found.config });
  };

  const toggleBaselineLock = () => {
    if (baselineConfig) {
      setBaselineConfig(null);
      setBaselineSquadRoles({});
    } else {
      setBaselineConfig({ ...config });
      setBaselineSquadRoles({ ...squadRoles });
    }
  };

  const resetAll = () => {
    setConfig(DEFAULT_SIMULATION_CONFIG);
    setSquadRoles({});
    setMcSeedOffset(0);
  };

  const autoOptimizeRotations = () => {
    const next: Record<string, SquadPlanRole> = {};
    sim.squadTwin.forEach((p) => {
      if (p.injuryRiskPct >= 52) {
        next[p.id] = 'descanso';
      } else if (p.injuryRiskPct >= 34) {
        next[p.id] = 'rotar_60';
      } else {
        next[p.id] = 'titular';
      }
    });
    setSquadRoles(next);
  };

  const handleSaveScenario = async () => {
    const title = `${config.name} · ACWR ${sim.acwr}`;
    const subtitle = `${config.formation} · Presión ${config.pressing}% · ${config.temperatureC}°C · ${config.altitudeM}m · ${config.subsEnabled ? `Cambios ${config.subWindow1Min}'/${config.subWindow2Min}'` : 'Sin cambios'}`;
    saveScenarioSnapshot(title, config);
    await createModuleItem({
      moduleId: 'gemelo_digital_simulador',
      areaId: 'area_tactica',
      title,
      subtitle,
      category: sim.injuryRiskPct > 45 ? 'Riesgo Alto' : sim.acwr > 1.3 ? 'Precaución' : 'Óptimo',
      status: sim.injuryRiskPct > 45 ? 'Alerta' : 'Validado',
      metricValue: `Vic ${sim.winProbabilityPct}% · Rend ${sim.performanceIndex} · Lesión ${sim.injuryRiskPct}%`,
      dateStr: new Date().toISOString().slice(0, 10),
    });
    setSaveFeedback('Escenario guardado');
    window.setTimeout(() => setSaveFeedback(null), 2200);
  };

  const handleLoadScenario = (title: string, subtitle?: string) => {
    const snap = loadScenarioSnapshot(title);
    if (snap) {
      setConfig(snap);
      setActiveTab('carga_partido');
      return;
    }
    // Graceful parser for legacy items created before snapshot storage
    const acwrMatch = title.match(/ACWR\s+([\d.]+)/);
    const pressMatch = subtitle?.match(/Presión\s+(\d+)%/);
    const tempMatch = subtitle?.match(/(\d+)°C/);
    const nextAcwr = acwrMatch ? Number(acwrMatch[1]) : 1.09;
    setConfig({
      ...DEFAULT_SIMULATION_CONFIG,
      name: title.split('·')[0].trim(),
      acuteLoad: Math.round(nextAcwr * 560),
      pressing: pressMatch ? Number(pressMatch[1]) : 74,
      temperatureC: tempMatch ? Number(tempMatch[1]) : 21,
    });
    setActiveTab('carga_partido');
  };

  const handlePinAsBaseline = (title: string) => {
    const snap = loadScenarioSnapshot(title);
    if (snap) {
      setBaselineConfig(snap);
    } else {
      setBaselineConfig({ ...DEFAULT_SIMULATION_CONFIG, name: title.split('·')[0].trim() });
    }
    setActiveTab('carga_partido');
  };

  const chartGridColor = isDark ? '#1e293b' : '#e2e8f0';
  const chartTextColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#1e293b' : '#cbd5e1',
    borderRadius: '0.5rem',
    fontSize: '12px',
    color: isDark ? '#f8fafc' : '#0f172a',
  };

  const acwrDelta = formatDelta(sim.acwr, baselineSim ? baselineSim.acwr : null, '', true);
  const injuryDelta = formatDelta(sim.injuryRiskPct, baselineSim ? baselineSim.injuryRiskPct : null, '%', true);
  const perfDelta = formatDelta(sim.performanceIndex, baselineSim ? baselineSim.performanceIndex : null, '', false);
  const winDelta = formatDelta(sim.winProbabilityPct, baselineSim ? baselineSim.winProbabilityPct : null, '%', false);

  const pitchZones = FORMATION_ZONES[config.formation];

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Gemelo Digital 'What-If'"
        subtitle={`LABORATORIO PREDICTIVO · BANISTER EWMA & MONTE CARLO · ${activeInstitution.name}`}
        icon={<Cpu className="w-5 h-5" />}
        helpId="gemelo_digital_simulador"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={toggleBaselineLock}
                className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
                  baselineConfig
                    ? 'bg-sky-500/25 border-sky-400 text-white'
                    : 'bg-black/30 border-white/20 text-white hover:bg-black/50'
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>{baselineConfig ? 'Plan A Fijado (Comparando)' : 'Fijar como Plan A'}</span>
              </button>
              <HelpInfoButton helpId="gemelo_digital_simulador.btn_plan_a" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportGemeloPdfReport(config, sim, baselineSim, monteCarlo, activeInstitution.name)}
                className="px-3 py-2 rounded-xl text-xs font-medium border border-white/20 bg-black/30 text-white hover:bg-black/50 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar PDF</span>
              </button>
              <HelpInfoButton helpId="gemelo_digital_simulador.btn_pdf" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={resetAll}
                className="px-3 py-2 rounded-xl text-xs font-medium border border-white/20 bg-black/30 text-white hover:bg-black/50 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </button>
              <HelpInfoButton helpId="gemelo_digital_simulador.btn_reiniciar" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleSaveScenario()}
                className="px-3.5 py-2 rounded-xl bg-black/45 border border-white/25 hover:bg-black/65 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-emerald-400" />
                <span>{saveFeedback ?? 'Guardar Escenario'}</span>
              </button>
              <HelpInfoButton helpId="gemelo_digital_simulador.btn_guardar" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setStudioMode(!studioMode)}
                title={studioMode ? 'Salir de Modo Estudio' : 'Expandir a Modo Estudio'}
                className="p-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 cursor-pointer"
              >
                {studioMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <HelpInfoButton helpId="gemelo_digital_simulador.btn_estudio" size="xs" />
            </div>
          </div>
        }
      />

      {/* Quick Scenario Presets Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mr-1 inline-flex items-center gap-1">
          <span>Escenarios Rápidos:</span>
          <HelpInfoButton helpId="gemelo_digital_simulador.presets" size="xs" />
        </span>
        {SIMULATION_PRESETS.map((preset) => {
          const active = config.id === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`px-3 py-1.5 rounded-lg text-xs border text-left cursor-pointer transition-colors ${
                active
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* 4-Column KPI Summary Strip (Single Elevation, Tabular Nums, Explicit Labels) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <NeonKpiCard
          label="ACWR Proyectado (EWMA)"
          value={sim.acwr.toFixed(2)}
          secondaryValue={acwrDelta ? `${acwrDelta.text} vs A` : sim.acwrLabel}
          subtitle={`Aguda ${config.acuteLoad} u.a. · Crónica ${config.chronicLoad} u.a. · ${sim.acwrLabel}`}
          accentColor="#3B7DDD"
          visualKey="acwr gps carga"
          indexSeed={0}
          helpId="gemelo_digital_simulador.kpi_acwr"
          icon={<Gauge className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Riesgo Muscular"
          value={`${sim.injuryRiskPct}%`}
          secondaryValue={injuryDelta ? `${injuryDelta.text} vs A` : `Riesgo ${sim.injuryLabel}`}
          subtitle={`Caída sprints 75'+: -${sim.sprintDropoffPct}% · Cambio óptimo: ${sim.optimalSubMin}'`}
          subtitleAccent={sim.injuryRiskPct > 55}
          accentColor="#C83246"
          visualKey="lesion riesgo"
          indexSeed={1}
          helpId="gemelo_digital_simulador.kpi_riesgo"
          icon={<ShieldAlert className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Índice Rendimiento / TSB"
          value={`${sim.performanceIndex}/100`}
          secondaryValue={perfDelta ? `${perfDelta.text} vs A` : `TSB ${sim.tsbForm >= 0 ? `+${sim.tsbForm}` : sim.tsbForm}`}
          subtitle={`Wellness ${config.wellness}% · Sueño ${config.sleepHours.toFixed(1)}h · Estrés ${sim.envStressScore}/42`}
          accentColor="#2E8B6D"
          visualKey="readiness rendimiento"
          indexSeed={2}
          helpId="gemelo_digital_simulador.kpi_rendimiento"
          icon={<Activity className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Probabilidad Victoria · xG"
          value={`${sim.winProbabilityPct}%`}
          secondaryValue={winDelta ? `${winDelta.text} vs A` : `${sim.expectedXG.toFixed(2)} – ${sim.expectedXGA.toFixed(2)} xG`}
          subtitle={`Empate ${sim.drawProbabilityPct}% · Derrota ${sim.lossProbabilityPct}% · Rival ELO ${config.opponentStrength}`}
          accentColor="#735EC2"
          visualKey="partido xg"
          indexSeed={3}
          helpId="gemelo_digital_simulador.kpi_victoria"
          icon={<TrendingUp className="w-4 h-4" />}
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'carga_partido', label: 'Simulador Carga & Partido (0\'-90\')', icon: SlidersHorizontal },
          { id: 'plantel', label: 'Gemelo de Plantel & Cancha', icon: Users },
          { id: 'montecarlo', label: 'Monte Carlo (500) & Sensibilidad', icon: Dices },
          { id: 'historial', label: `Historial & Comparador (${savedScenarios.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id as StudioTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
              <HelpInfoButton helpId={`gemelo_digital_simulador.tab_${tab.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: SIMULADOR CARGA & PARTIDO */}
      {activeTab === 'carga_partido' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Controls Column (4 cols) */}
          <div className="xl:col-span-4 sp-neon-card p-5 space-y-4" style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <div className="space-y-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 block">
                Nombre del Escenario What-If
              </label>
              <input
                type="text"
                value={config.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium"
              />
            </div>

            {/* Sub-tabs inside Parameter Panel */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {[
                { id: 'carga', label: 'Carga & Rec.' },
                { id: 'tactica', label: 'Táctica & Sub' },
                { id: 'entorno', label: 'Entorno & Rival' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setParamGroup(g.id as ParamGroup)}
                  className={`py-1.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                    paramGroup === g.id
                      ? 'bg-white dark:bg-slate-800 text-emerald-500 shadow-xs'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {paramGroup === 'carga' && (
              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Carga Aguda Semanal (ATL)</span>
                    <span className="font-mono font-bold tabular-nums">{config.acuteLoad} u.a.</span>
                  </div>
                  <input
                    type="range"
                    min={250}
                    max={950}
                    step={10}
                    value={config.acuteLoad}
                    onChange={(e) => updateField('acuteLoad', Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Carga Crónica Base (CTL 28d)</span>
                    <span className="font-mono font-bold tabular-nums">{config.chronicLoad} u.a.</span>
                  </div>
                  <input
                    type="range"
                    min={350}
                    max={850}
                    step={10}
                    value={config.chronicLoad}
                    onChange={(e) => updateField('chronicLoad', Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Wellness / Readiness Plantel</span>
                    <span className="font-mono font-bold tabular-nums">{config.wellness}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={100}
                    value={config.wellness}
                    onChange={(e) => updateField('wellness', Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Horas de Sueño Promedio</span>
                    <span className="font-mono font-bold tabular-nums">{config.sleepHours.toFixed(1)} h</span>
                  </div>
                  <input
                    type="range"
                    min={4.5}
                    max={9.5}
                    step={0.1}
                    value={config.sleepHours}
                    onChange={(e) => updateField('sleepHours', Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Días de Recuperación Post-Partido</span>
                    <span className="font-mono font-bold tabular-nums">{config.recoveryDays} días</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={7}
                    value={config.recoveryDays}
                    onChange={(e) => updateField('recoveryDays', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>
            )}

            {paramGroup === 'tactica' && (
              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-slate-600 dark:text-slate-300 block mb-1.5">Esquema Táctico</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['4-3-3', '4-4-2', '3-5-2', '4-2-3-1'] as TacticalFormation[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => updateField('formation', f)}
                        className={`py-1.5 rounded-lg font-mono font-semibold border cursor-pointer ${
                          config.formation === f
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Altura e Intensidad de Presión (PPDA)</span>
                    <span className="font-mono font-bold tabular-nums">{config.pressing}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={100}
                    value={config.pressing}
                    onChange={(e) => updateField('pressing', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Ritmo / Velocidad de Transiciones</span>
                    <span className="font-mono font-bold tabular-nums">{config.tempo}%</span>
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={100}
                    value={config.tempo}
                    onChange={(e) => updateField('tempo', Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Minutos Objetivo Titulares</span>
                    <span className="font-mono font-bold tabular-nums">{config.targetMinutes} min</span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={95}
                    value={config.targetMinutes}
                    onChange={(e) => updateField('targetMinutes', Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Simular Ventanas de Sustitución
                    </span>
                    <input
                      type="checkbox"
                      checked={config.subsEnabled}
                      onChange={(e) => updateField('subsEnabled', e.target.checked)}
                      className="accent-emerald-500 w-4 h-4"
                    />
                  </label>

                  {config.subsEnabled && (
                    <>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-500">Ventana #1 (2 cambios frescos)</span>
                          <span className="font-mono font-bold tabular-nums text-emerald-500">
                            Min {config.subWindow1Min}&apos;
                          </span>
                        </div>
                        <input
                          type="range"
                          min={45}
                          max={78}
                          value={config.subWindow1Min}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setConfig((prev) => ({
                              ...prev,
                              subWindow1Min: val,
                              subWindow2Min: Math.max(prev.subWindow2Min, val + 5),
                            }));
                          }}
                          className="w-full accent-emerald-500"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-500">Ventana #2 (2 cambios cierre)</span>
                          <span className="font-mono font-bold tabular-nums text-sky-500">
                            Min {config.subWindow2Min}&apos;
                          </span>
                        </div>
                        <input
                          type="range"
                          min={55}
                          max={88}
                          value={config.subWindow2Min}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setConfig((prev) => ({
                              ...prev,
                              subWindow2Min: Math.max(val, prev.subWindow1Min + 4),
                            }));
                          }}
                          className="w-full accent-sky-500"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {paramGroup === 'entorno' && (
              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Temperatura Estadio</span>
                    <span className="font-mono font-bold tabular-nums">{config.temperatureC}°C</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={38}
                    value={config.temperatureC}
                    onChange={(e) => updateField('temperatureC', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Humedad Relativa</span>
                    <span className="font-mono font-bold tabular-nums">{config.humidityPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={95}
                    value={config.humidityPct}
                    onChange={(e) => updateField('humidityPct', Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Altitud (Hipoxia)</span>
                    <span className="font-mono font-bold tabular-nums">{config.altitudeM} m</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3600}
                    step={50}
                    value={config.altitudeM}
                    onChange={(e) => updateField('altitudeM', Number(e.target.value))}
                    className="w-full accent-violet-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Horas de Viaje Previo</span>
                    <span className="font-mono font-bold tabular-nums">{config.travelHours.toFixed(1)} h</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    step={0.5}
                    value={config.travelHours}
                    onChange={(e) => updateField('travelHours', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <span className="text-slate-600 dark:text-slate-300 block mb-1.5">Superficie del Campo</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'humedo', label: 'Rápido' },
                        { id: 'seco', label: 'Seco' },
                        { id: 'lluvia', label: 'Lluvia' },
                        { id: 'sintetico', label: 'Sintético' },
                      ] as Array<{ id: PitchCondition; label: string }>
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => updateField('pitchCondition', p.id)}
                        className={`py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                          config.pitchCondition === p.id
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-semibold'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">Rating / Nivel Rival (ELO)</span>
                    <span className="font-mono font-bold tabular-nums">{config.opponentStrength}</span>
                  </div>
                  <input
                    type="range"
                    min={55}
                    max={95}
                    value={config.opponentStrength}
                    onChange={(e) => updateField('opponentStrength', Number(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </div>
              </div>
            )}

            {/* Risk Drivers & Action Verdict */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  {sim.injuryRiskPct > 45 ? (
                    <AlertTriangle className="w-4 h-4 text-rose-500" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  )}
                  Dictamen del Modelo
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {config.formation} · {config.pitchCondition.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {sim.recommendation}
              </p>
              <div className="space-y-1 pt-1">
                <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  Principales Impulsores
                </p>
                {sim.riskDrivers.map((drv) => (
                  <p key={drv} className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Flame className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>{drv}</span>
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Right Charts Column (8 cols) */}
          <div className="xl:col-span-8 space-y-5">
            {/* Match Minute-by-Minute Curve */}
            <div className="sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Curva Fisiológica de Partido (0&apos; – 90&apos;) & Impacto de Cambios</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Fatiga acumulada vs Potencia de Presión · {config.subsEnabled ? `Ventanas de frescura activas en ${config.subWindow1Min}' y ${config.subWindow2Min}'` : 'Sin sustituciones planificadas'}
                  </p>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Glucógeno final: <span className="text-sky-500 font-semibold">{sim.matchCurve[sim.matchCurve.length - 1]?.glycogenPct}%</span>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={sim.matchCurve} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fatigueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C83246" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#C83246" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                    <XAxis dataKey="label" tick={{ fill: chartTextColor, fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: chartTextColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {config.subsEnabled && (
                      <ReferenceLine
                        x={`${Math.round(config.subWindow1Min / 5) * 5}'`}
                        stroke="#2E8B6D"
                        strokeDasharray="4 4"
                        label={{ value: `Sub #1 (${config.subWindow1Min}')`, position: 'top', fill: '#2E8B6D', fontSize: 10 }}
                      />
                    )}
                    {config.subsEnabled && (
                      <ReferenceLine
                        x={`${Math.round(config.subWindow2Min / 5) * 5}'`}
                        stroke="#3B7DDD"
                        strokeDasharray="4 4"
                        label={{ value: `Sub #2 (${config.subWindow2Min}')`, position: 'top', fill: '#3B7DDD', fontSize: 10 }}
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="fatiguePct"
                      name="Fatiga Muscular (%)"
                      stroke="#C83246"
                      strokeWidth={2}
                      fill="url(#fatigueGrad)"
                    />
                    <Line
                      type="monotone"
                      dataKey="pressingPower"
                      name="Potencia de Presión (%)"
                      stroke="#2E8B6D"
                      strokeWidth={2.5}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="winProb"
                      name="Prob. Victoria Live (%)"
                      stroke="#3B7DDD"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 14-Day Banister Fitness / Fatigue / Form Projection */}
            <div className="sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <span>Proyección Banister 14 Días · Fitness (CTL) vs Fatiga (ATL) & Forma (TSB)</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Evolución hacia el día de partido y ventana de supercompensación posterior
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Forma TSB hoy: <span className={sim.tsbForm >= 0 ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>{sim.tsbForm}</span>
                </span>
              </div>

              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={sim.timeline14d} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                    <XAxis dataKey="day" tick={{ fill: chartTextColor, fontSize: 11 }} />
                    <YAxis tick={{ fill: chartTextColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine x="Partido" stroke="#C68A32" strokeDasharray="3 3" />
                    <Bar dataKey="form" name="Forma (TSB)" fill="#2E8B6D" radius={[3, 3, 0, 0]} barSize={16} />
                    <Line type="monotone" dataKey="fitness" name="Fitness Crónico (CTL)" stroke="#3B7DDD" strokeWidth={2.2} dot={{ r: 2.5 }} />
                    <Line type="monotone" dataKey="fatigue" name="Fatiga Aguda (ATL)" stroke="#C83246" strokeWidth={2.2} dot={{ r: 2.5 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GEMELO DE PLANTEL & CANCHA */}
      {activeTab === 'plantel' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Pitch Heatmap by Line */}
          <div className="xl:col-span-5 sp-neon-card p-5 space-y-4" style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-500" />
                  <span>Mapa de Fatiga Táctica ({config.formation})</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Carga estimada por línea al minuto 75&apos; según presión y rotaciones
                </p>
              </div>
              <button
                type="button"
                onClick={autoOptimizeRotations}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto-Optimizar</span>
              </button>
            </div>

            {/* Clean SVG Tactical Pitch with Dynamic Zone Heat */}
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-emerald-500/30 bg-emerald-950">
              <svg viewBox="0 0 100 62.5" className="w-full h-full block">
                <rect x="0" y="0" width="100" height="62.5" fill="#064e3b" />
                {[0, 20, 40, 60, 80].map((stripe) => (
                  <rect key={stripe} x={stripe} y="0" width="10" height="62.5" fill="#065f46" opacity="0.45" />
                ))}
                <rect x="2" y="2" width="96" height="58.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <line x1="50" y1="2" x2="50" y2="60.5" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <circle cx="50" cy="31.25" r="8.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <rect x="2" y="15.5" width="13.5" height="31.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <rect x="84.5" y="15.5" width="13.5" height="31.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
              </svg>

              {pitchZones.map((node, idx) => {
                const fat = sim.lineFatigue[node.pos];
                const nodeTone =
                  fat >= 66
                    ? 'bg-rose-500 border-rose-200 text-white'
                    : fat >= 48
                    ? 'bg-amber-400 border-amber-100 text-slate-950'
                    : 'bg-emerald-400 border-emerald-100 text-slate-950';
                return (
                  <div
                    key={`${node.label}_${idx}`}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5"
                  >
                    <div
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-mono font-bold shadow-md tabular-nums ${nodeTone}`}
                    >
                      {fat}%
                    </div>
                    <span className="text-[9px] font-mono font-semibold text-white bg-slate-950/75 px-1 rounded">
                      {node.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {(['ARQ', 'DEF', 'MED', 'DEL'] as const).map((line) => (
                <div
                  key={line}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                >
                  <p className="text-[11px] font-mono text-slate-500">{line}</p>
                  <p
                    className={`text-base font-mono font-bold tabular-nums ${
                      sim.lineFatigue[line] >= 65
                        ? 'text-rose-500'
                        : sim.lineFatigue[line] >= 48
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                    }`}
                  >
                    {sim.lineFatigue[line]}%
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Squad Twin Interactive Table */}
          <div className="xl:col-span-7 sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Matriz Individual de Riesgo & Rotación</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cambiá el plan individual de cada futbolista para recalcular el riesgo global del equipo en tiempo real
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSquadRoles({})}
                className="text-xs text-slate-500 hover:text-emerald-500 cursor-pointer"
              >
                Restablecer 11 Titulares
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-3">Futbolista</th>
                    <th className="py-2 pr-3">Pos</th>
                    <th className="py-2 pr-3 text-right">ACWR</th>
                    <th className="py-2 pr-3 text-right">Fatiga 75&apos;</th>
                    <th className="py-2 pr-3 text-right">Riesgo</th>
                    <th className="py-2 text-right">Plan Partido</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {sim.squadTwin.map((player) => (
                    <tr key={player.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 pr-2 font-mono text-slate-400 tabular-nums">{player.shirtNumber}</td>
                      <td className="py-2 pr-3 font-medium">
                        <div>{player.name}</div>
                        <div className="text-[10px] text-slate-500">{player.recommendedAction}</div>
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-500">{player.position}</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums">{player.baseACWR.toFixed(2)}</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums">{player.projectedFatigue75}%</td>
                      <td
                        className={`py-2 pr-3 text-right font-mono font-semibold tabular-nums ${
                          player.injuryRiskPct >= 50
                            ? 'text-rose-500'
                            : player.injuryRiskPct >= 34
                            ? 'text-amber-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {player.injuryRiskPct}%
                      </td>
                      <td className="py-2 text-right">
                        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                          {(
                            [
                              { id: 'titular', label: '90\'' },
                              { id: 'rotar_60', label: '60\'' },
                              { id: 'descanso', label: 'Desc.' },
                            ] as Array<{ id: SquadPlanRole; label: string }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setSquadRoles((prev) => ({
                                  ...prev,
                                  [player.id]: opt.id,
                                }))
                              }
                              className={`px-2 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                                player.planRole === opt.id
                                  ? 'bg-emerald-500 text-slate-950 font-bold'
                                  : 'bg-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MONTE CARLO & SENSIBILIDAD */}
      {activeTab === 'montecarlo' && (
        <div className="space-y-5">
          <div className="sp-neon-card p-5 space-y-4" style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Dices className="w-4 h-4 text-emerald-500" />
                  <span>Motor Estocástico Monte Carlo ({monteCarlo.trials} Partidos Simulados)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Distribución Poisson ponderada por xG ({sim.expectedXG}), fatiga al cierre (-{sim.sprintDropoffPct}% sprints) y nivel rival ({config.opponentStrength})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMcSeedOffset((s) => s + 17)}
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Re-simular 500 Partidos</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500">Victorias</p>
                <p className="text-2xl font-mono font-bold tabular-nums text-emerald-500">{monteCarlo.winPct}%</p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500">Empates</p>
                <p className="text-2xl font-mono font-bold tabular-nums text-sky-500">{monteCarlo.drawPct}%</p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500">Derrotas</p>
                <p className="text-2xl font-mono font-bold tabular-nums text-rose-500">{monteCarlo.lossPct}%</p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500">Marcador Más Probable</p>
                <p className="text-2xl font-mono font-bold tabular-nums">{monteCarlo.mostLikelyScore}</p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <p className="text-[11px] text-slate-500">Valla Invicta / BTTS</p>
                <p className="text-lg font-mono font-bold tabular-nums">
                  {monteCarlo.cleanSheetPct}% <span className="text-xs font-normal text-slate-400">/ {monteCarlo.bttsPct}%</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
              <div>
                <p className="text-xs font-semibold mb-2">Top 8 Marcadores Exactos (% de Probabilidad)</p>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monteCarlo.scoreDistribution} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                      <XAxis dataKey="score" tick={{ fill: chartTextColor, fontSize: 11 }} />
                      <YAxis tick={{ fill: chartTextColor, fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="pct" name="Frecuencia (%)" radius={[4, 4, 0, 0]}>
                        {monteCarlo.scoreDistribution.map((entry) => (
                          <Cell
                            key={entry.score}
                            fill={entry.outcome === 'W' ? '#2E8B6D' : entry.outcome === 'D' ? '#3B7DDD' : '#C83246'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold mb-2">Análisis de Sensibilidad (Impacto en Riesgo vs Victoria)</p>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={sim.sensitivity}
                      margin={{ top: 6, right: 16, left: 28, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                      <XAxis type="number" tick={{ fill: chartTextColor, fontSize: 11 }} />
                      <YAxis type="category" dataKey="factor" width={132} tick={{ fill: chartTextColor, fontSize: 10 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <ReferenceLine x={0} stroke={chartTextColor} />
                      <Bar dataKey="injuryDelta" name="Δ Riesgo Lesión (%)" fill="#C83246" radius={[0, 3, 3, 0]} />
                      <Bar dataKey="winDelta" name="Δ Prob. Victoria (%)" fill="#2E8B6D" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Stress Environmental Summary */}
          <div className="sp-neon-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <div className="flex items-center gap-2.5">
              <CloudRain className="w-4 h-4 text-sky-500 shrink-0" />
              <span>
                Condición simulada: <strong>{config.temperatureC}°C</strong> · Humedad <strong>{config.humidityPct}%</strong> · Altitud <strong>{config.altitudeM} m</strong> · Viaje <strong>{config.travelHours}h</strong> · Campo <strong>{config.pitchCondition}</strong>
              </span>
            </div>
            <span className="font-mono font-semibold tabular-nums text-amber-500">
              Índice de Estrés Ambiental: {sim.envStressScore} / 42
            </span>
          </div>
        </div>
      )}

      {/* TAB 4: HISTORIAL & COMPARADOR */}
      {activeTab === 'historial' && (
        <div className="space-y-5">
          {baselineSim && baselineConfig && (
            <div className="sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-sky-500" />
                  <span>Comparativa Directa: Plan A ({baselineConfig.name}) vs Escenario B ({config.name})</span>
                </h3>
                <button
                  type="button"
                  onClick={toggleBaselineLock}
                  className="text-xs text-rose-500 hover:underline cursor-pointer"
                >
                  Quitar Plan A
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                      <th className="py-2">Métrica</th>
                      <th className="py-2 text-right">Plan A (Base)</th>
                      <th className="py-2 text-right">Escenario B (Actual)</th>
                      <th className="py-2 text-right">Diferencia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                    <tr>
                      <td className="py-2 font-sans font-medium">ACWR (EWMA)</td>
                      <td className="py-2 text-right">{baselineSim.acwr.toFixed(2)}</td>
                      <td className="py-2 text-right">{sim.acwr.toFixed(2)}</td>
                      <td className={`py-2 text-right font-semibold ${acwrDelta?.tone ?? ''}`}>{acwrDelta?.text ?? '0'}</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans font-medium">Riesgo de Lesión</td>
                      <td className="py-2 text-right">{baselineSim.injuryRiskPct}%</td>
                      <td className="py-2 text-right">{sim.injuryRiskPct}%</td>
                      <td className={`py-2 text-right font-semibold ${injuryDelta?.tone ?? ''}`}>{injuryDelta?.text ?? '0%'}</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans font-medium">Índice de Rendimiento</td>
                      <td className="py-2 text-right">{baselineSim.performanceIndex}/100</td>
                      <td className="py-2 text-right">{sim.performanceIndex}/100</td>
                      <td className={`py-2 text-right font-semibold ${perfDelta?.tone ?? ''}`}>{perfDelta?.text ?? '0'}</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-sans font-medium">Probabilidad de Victoria</td>
                      <td className="py-2 text-right">{baselineSim.winProbabilityPct}%</td>
                      <td className="py-2 text-right">{sim.winProbabilityPct}%</td>
                      <td className={`py-2 text-right font-semibold ${winDelta?.tone ?? ''}`}>{winDelta?.text ?? '0%'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Escenarios Guardados de {activeInstitution.name}</h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">{savedScenarios.length} registros</span>
            </div>

            {savedScenarios.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Aún no guardaste escenarios What-If. Ajustá las variables y presioná &ldquo;Guardar Escenario&rdquo;.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedScenarios.map((sc) => (
                  <div
                    key={sc.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{sc.title}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{sc.subtitle}</p>
                      </div>
                      <span
                        className={`text-[11px] font-mono font-semibold shrink-0 ${
                          sc.status === 'Alerta' ? 'text-rose-500' : 'text-emerald-500'
                        }`}
                      >
                        {sc.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">{sc.metricValue}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePinAsBaseline(sc.title)}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] hover:border-sky-500 hover:text-sky-500 cursor-pointer"
                        >
                          Fijar Plan A
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadScenario(sc.title, sc.subtitle)}
                          className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold hover:bg-emerald-500/25 cursor-pointer"
                        >
                          Cargar
                        </button>
                        <button
                          type="button"
                          onClick={() => void softDeleteModuleItem(sc.id)}
                          title="Eliminar escenario"
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
