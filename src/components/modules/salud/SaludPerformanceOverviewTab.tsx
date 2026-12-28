import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  ClipboardList,
  Plus,
  Printer,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  LineChart,
} from 'recharts';
import { toLocalDateISO } from '../../../lib/calendarUtils';
import {
  EvaluationTestRecord,
  ProgressionPRRecord,
  SaludAthleteProfile,
  SaludStoreState,
  computeAcwrZone,
} from '../../../lib/saludUtils';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface Props {
  moduleId: 'progreso_360' | 'evaluaciones' | 'laboratorio_progresion';
  store: SaludStoreState;
  selectedAthlete: SaludAthleteProfile;
  isDark: boolean;
  institutionName: string;
  onAddEvaluation: (rec: EvaluationTestRecord) => void;
  onAddProgressionPoint: (prId: string, value: number) => void;
  onCreateProgressionTrack: (rec: ProgressionPRRecord) => void;
}

const TEST_PRESETS: Record<
  EvaluationTestRecord['battery'],
  Array<{ name: string; unit: string; benchmark: number; higherIsBetter: boolean }>
> = {
  'Fuerza & Potencia': [
    { name: 'Salto CMJ', unit: 'cm', benchmark: 41, higherIsBetter: true },
    { name: 'Sentadilla 1RM', unit: 'kg', benchmark: 125, higherIsBetter: true },
    { name: 'Prensa Isométrica Mid-Thigh Pull', unit: 'N/kg', benchmark: 36, higherIsBetter: true },
  ],
  'Velocidad & Agilidad': [
    { name: 'Sprint 30m Fotocélula', unit: 's', benchmark: 4.1, higherIsBetter: false },
    { name: 'Sprint 10m Arranque', unit: 's', benchmark: 1.75, higherIsBetter: false },
    { name: 'Test Agilidad T-Test', unit: 's', benchmark: 9.6, higherIsBetter: false },
  ],
  'Resistencia Aeróbica': [
    { name: 'Yo-Yo IR1', unit: 'm', benchmark: 1720, higherIsBetter: true },
    { name: 'Test 30-15 IFT (VIFT)', unit: 'km/h', benchmark: 19.5, higherIsBetter: true },
    { name: 'Test Cooper 12 min', unit: 'm', benchmark: 2950, higherIsBetter: true },
  ],
  'Movilidad & FMS': [
    { name: 'Y-Balance Tobillo (Simetría)', unit: '%', benchmark: 90, higherIsBetter: true },
    { name: 'Sit & Reach Flexibilidad', unit: 'cm', benchmark: 28, higherIsBetter: true },
    { name: 'FMS Score Total', unit: 'pts', benchmark: 16, higherIsBetter: true },
  ],
};

export const SaludPerformanceOverviewTab: React.FC<Props> = ({
  moduleId,
  store,
  selectedAthlete,
  isDark,
  institutionName,
  onAddEvaluation,
  onAddProgressionPoint,
  onCreateProgressionTrack,
}) => {
  const todayISO = toLocalDateISO(new Date());
  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder:text-slate-400';
  const chartTooltipStyle = {
    backgroundColor: isDark ? '#121722' : '#ffffff',
    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '12px',
  };

  const [showPrint360, setShowPrint360] = useState(false);

  // Evaluaciones state
  const [batteryFilter, setBatteryFilter] = useState<'Todas' | EvaluationTestRecord['battery']>('Todas');
  const [evBattery, setEvBattery] = useState<EvaluationTestRecord['battery']>('Fuerza & Potencia');
  const [evTestName, setEvTestName] = useState('Salto CMJ');
  const [evValue, setEvValue] = useState(43.5);
  const [evUnit, setEvUnit] = useState('cm');
  const [evBenchmark, setEvBenchmark] = useState(41);
  const [evEvaluator, setEvEvaluator] = useState('PF Lic. Romero');
  const [evNotes, setEvNotes] = useState('');

  // Laboratorio de Progresión state
  const [selectedPrId, setSelectedPrId] = useState<string>(store.progressions[0]?.id || '');
  const [newPrValue, setNewPrValue] = useState<number>(138);
  const [newTrackName, setNewTrackName] = useState('');
  const [newTrackBase, setNewTrackBase] = useState(50);
  const [newTrackTarget, setNewTrackTarget] = useState(65);
  const [newTrackUnit, setNewTrackUnit] = useState('kg');

  // Athlete aggregates for 360
  const athleteWellness = useMemo(
    () => store.wellnessLogs.find((w) => w.athleteId === selectedAthlete.id),
    [store.wellnessLogs, selectedAthlete.id]
  );
  const athleteGps = useMemo(
    () => store.gpsSessions.filter((g) => g.athleteId === selectedAthlete.id),
    [store.gpsSessions, selectedAthlete.id]
  );
  const athleteInjury = useMemo(
    () =>
      store.injuries.find(
        (k) => k.athleteId === selectedAthlete.id && k.status !== 'Alta Deportiva'
      ),
    [store.injuries, selectedAthlete.id]
  );
  const athleteNutrition = useMemo(
    () => store.nutritionPlans.find((n) => n.athleteId === selectedAthlete.id),
    [store.nutritionPlans, selectedAthlete.id]
  );
  const athleteIsak = useMemo(
    () => store.isakLogs.find((i) => i.athleteId === selectedAthlete.id),
    [store.isakLogs, selectedAthlete.id]
  );
  const athletePsych = useMemo(
    () => store.psychLogs.find((p) => p.athleteId === selectedAthlete.id),
    [store.psychLogs, selectedAthlete.id]
  );
  const athleteEvals = useMemo(
    () => store.evaluations.filter((e) => e.athleteId === selectedAthlete.id),
    [store.evaluations, selectedAthlete.id]
  );

  const latestAcwr = athleteGps[0]?.acwr ?? 1.05;
  const acwrZone = computeAcwrZone(latestAcwr);
  const readinessScore = useMemo(() => {
    const w = athleteWellness?.scorePct ?? 78;
    const p = athletePsych?.readinessPct ?? 80;
    const medPenalty = selectedAthlete.medicalStatus === 'Vencido' ? 18 : 0;
    const injPenalty = athleteInjury ? 14 : 0;
    return Math.max(25, Math.min(99, Math.round((w + p) / 2 - medPenalty - injPenalty)));
  }, [athleteWellness, athletePsych, selectedAthlete.medicalStatus, athleteInjury]);

  const radarData = useMemo(() => {
    const evalAvg =
      athleteEvals.length > 0
        ? Math.round(athleteEvals.reduce((s, e) => s + e.percentile, 0) / athleteEvals.length)
        : 82;
    const gpsScore = latestAcwr >= 0.8 && latestAcwr <= 1.3 ? 90 : 66;
    const isakScore = athleteIsak ? Math.max(60, Math.min(96, Math.round(100 - athleteIsak.bodyFatPct))) : 84;
    const medScore =
      selectedAthlete.medicalStatus === 'Vigente' && !athleteInjury
        ? 95
        : selectedAthlete.medicalStatus === 'Por Vencer'
        ? 75
        : 52;
    return [
      { pillar: 'Físico / Test', score: evalAvg },
      { pillar: 'Wellness', score: athleteWellness?.scorePct ?? 78 },
      { pillar: 'Carga GPS', score: gpsScore },
      { pillar: 'Composición ISAK', score: isakScore },
      { pillar: 'Mental', score: athletePsych?.readinessPct ?? 80 },
      { pillar: 'Médico / RTP', score: medScore },
    ];
  }, [athleteEvals, latestAcwr, athleteIsak, selectedAthlete.medicalStatus, athleteInjury, athleteWellness, athletePsych]);

  const filteredEvaluations = useMemo(() => {
    return store.evaluations.filter((ev) => {
      if (batteryFilter !== 'Todas' && ev.battery !== batteryFilter) return false;
      return true;
    });
  }, [store.evaluations, batteryFilter]);

  const activePr = useMemo(() => {
    const byAthlete = store.progressions.filter((p) => p.athleteId === selectedAthlete.id);
    const pool = byAthlete.length > 0 ? byAthlete : store.progressions;
    return pool.find((p) => p.id === selectedPrId) || pool[0] || null;
  }, [store.progressions, selectedAthlete.id, selectedPrId]);

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = TEST_PRESETS[evBattery].find((p) => p.name === evTestName);
    const higher = preset ? preset.higherIsBetter : true;
    const ratio = higher
      ? evValue / Math.max(0.01, evBenchmark)
      : evBenchmark / Math.max(0.01, evValue);
    const percentile = Math.max(15, Math.min(99, Math.round(ratio * 80)));

    onAddEvaluation({
      id: `ev_${Date.now()}`,
      athleteId: selectedAthlete.id,
      athleteName: selectedAthlete.name,
      dateISO: todayISO,
      battery: evBattery,
      testName: evTestName.trim() || 'Test Evaluativo',
      value: evValue,
      unit: evUnit.trim() || 'pts',
      benchmark: evBenchmark,
      percentile,
      evaluator: evEvaluator.trim() || 'Staff Técnico',
      notes: evNotes.trim() || 'Evaluación registrada en batería oficial.',
    });
    setEvNotes('');
  };

  if (moduleId === 'progreso_360') {
    return (
      <div className="space-y-4">
        {/* 4 KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label={`Readiness 360° (${selectedAthlete.name})`}
            value={`${readinessScore}%`}
            subtitle={readinessScore >= 80 ? 'Apto para carga máxima' : 'Revisar alertas médicas o fatiga'}
            subtitleAccent
            accentColor="#2E8B6D"
            visualKey="readiness rendimiento"
            indexSeed={0}
            helpId="progreso_360.kpi_readiness"
            icon={<Activity className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="ACWR Externo GPS"
            value={latestAcwr.toFixed(2)}
            subtitle={acwrZone.label}
            subtitleAccent
            accentColor="#3B7DDD"
            visualKey="gps acwr carga"
            indexSeed={1}
            helpId="progreso_360.kpi_acwr"
            icon={<TrendingUp className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Estado Médico & RTP"
            value={athleteInjury ? `RTP Fase ${athleteInjury.rtpPhase}/5` : selectedAthlete.medicalStatus}
            valueClassName="text-lg sm:text-xl leading-tight"
            subtitle={`Vto apto: ${selectedAthlete.medicalValidUntil}`}
            subtitleAccent
            accentColor="#C96846"
            visualKey="médico apto salud"
            indexSeed={2}
            helpId="progreso_360.kpi_medico"
            icon={<ShieldAlert className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Composición & Meta Calórica"
            value={athleteIsak ? `${athleteIsak.bodyFatPct}% Grasa` : `${selectedAthlete.weightKg} kg`}
            valueClassName="text-lg sm:text-xl leading-tight"
            subtitle={athleteNutrition ? `${athleteNutrition.targetKcal} kcal/día` : 'Sin plan nutricional'}
            subtitleAccent
            accentColor="#735EC2"
            visualKey="gym fuerza músculo"
            indexSeed={3}
            helpId="progreso_360.kpi_composicion"
            icon={<Award className="w-3.5 h-3.5" />}
          />
        </div>

        {/* Radar + Executive Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-6 p-5 ${surface}`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>Perfil Multidimensional 360° — {selectedAthlete.name}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowPrint360(true)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Informe 360°</span>
              </button>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke={isDark ? '#262d3d' : '#cbd5e1'} />
                  <PolarAngleAxis dataKey="pillar" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name={selectedAthlete.name}
                    dataKey="score"
                    stroke="#2E8B6D"
                    fill="#2E8B6D"
                    fillOpacity={0.28}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`lg:col-span-6 p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <h3 className="text-sm font-bold">Semaforización Integral del Plantel</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase text-slate-500">
                    <th className="py-2 px-2">Deportista</th>
                    <th className="py-2 px-2">Apto Médico</th>
                    <th className="py-2 px-2">Wellness</th>
                    <th className="py-2 px-2">Kinesiología</th>
                    <th className="py-2 px-2 text-right">Peso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  {store.athletes.map((ath) => {
                    const wel = store.wellnessLogs.find((w) => w.athleteId === ath.id);
                    const inj = store.injuries.find(
                      (k) => k.athleteId === ath.id && k.status !== 'Alta Deportiva'
                    );
                    return (
                      <tr key={ath.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                        <td className="py-2.5 px-2">
                          <p className="font-semibold">{ath.name}</p>
                          <p className="text-[11px] text-slate-500">{ath.category}</p>
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`font-semibold ${
                              ath.medicalStatus === 'Vigente'
                                ? 'text-emerald-500'
                                : ath.medicalStatus === 'Por Vencer'
                                ? 'text-amber-500'
                                : 'text-rose-500'
                            }`}
                          >
                            {ath.medicalStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 font-mono tabular-nums">
                          {wel ? `${wel.scorePct}%` : 'Sin check-in'}
                        </td>
                        <td className="py-2.5 px-2">
                          {inj ? (
                            <span className="text-amber-500 font-semibold">
                              RTP Fase {inj.rtpPhase}/5
                            </span>
                          ) : (
                            <span className="text-emerald-500">Sin lesiones</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {ath.weightKg} kg
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {athleteInjury && (
              <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-500">
                    Alerta RTP Activa: {athleteInjury.injuryTitle}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                    {athleteInjury.treatmentNotes} · Alta estimada: {athleteInjury.estimatedReturnISO}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Printable 360 Modal */}
        {showPrint360 && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-white text-slate-900 rounded-2xl p-6 sm:p-8 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="text-[11px] font-mono uppercase text-slate-500">
                    {institutionName} · Informe Integral Ciencias del Deporte
                  </p>
                  <h3 className="text-xl font-bold mt-1">
                    Perfil Progreso 360° — {selectedAthlete.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrint360(false)}
                    className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>DNI: <strong>{selectedAthlete.dni}</strong> · Cat: <strong>{selectedAthlete.category}</strong></div>
                <div>Readiness Global: <strong className="font-mono">{readinessScore}%</strong></div>
                <div>Apto Médico: <strong>{selectedAthlete.medicalStatus}</strong> (vto {selectedAthlete.medicalValidUntil})</div>
                <div>ACWR GPS: <strong className="font-mono">{latestAcwr.toFixed(2)}</strong> ({acwrZone.label})</div>
              </div>
              <div className="space-y-1.5 text-xs">
                <h4 className="font-bold uppercase text-[11px] text-slate-500">Evaluaciones Recientes</h4>
                {athleteEvals.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between border-b border-slate-100 py-1.5">
                    <span>{ev.battery} — <strong>{ev.testName}</strong></span>
                    <span className="font-mono">{ev.value} {ev.unit} (Ref: {ev.benchmark} · P{ev.percentile})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (moduleId === 'evaluaciones') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form onSubmit={handleSaveEvaluation} className={`lg:col-span-5 p-5 ${surface} space-y-3 text-xs`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-emerald-500" />
              <span>Registrar Batería Evaluativa — {selectedAthlete.name}</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Batería</label>
                <select
                  value={evBattery}
                  onChange={(e) => {
                    const bat = e.target.value as EvaluationTestRecord['battery'];
                    setEvBattery(bat);
                    const first = TEST_PRESETS[bat][0];
                    setEvTestName(first.name);
                    setEvUnit(first.unit);
                    setEvBenchmark(first.benchmark);
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
                >
                  {(Object.keys(TEST_PRESETS) as EvaluationTestRecord['battery'][]).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Test Estándar</label>
                <select
                  value={evTestName}
                  onChange={(e) => {
                    const name = e.target.value;
                    setEvTestName(name);
                    const found = TEST_PRESETS[evBattery].find((p) => p.name === name);
                    if (found) {
                      setEvUnit(found.unit);
                      setEvBenchmark(found.benchmark);
                    }
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
                >
                  {TEST_PRESETS[evBattery].map((p) => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Marca</label>
                <input
                  type="number"
                  step="0.01"
                  value={evValue}
                  onChange={(e) => setEvValue(Number(e.target.value))}
                  className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Unidad</label>
                <input
                  type="text"
                  value={evUnit}
                  onChange={(e) => setEvUnit(e.target.value)}
                  className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Benchmark</label>
                <input
                  type="number"
                  step="0.01"
                  value={evBenchmark}
                  onChange={(e) => setEvBenchmark(Number(e.target.value))}
                  className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={evEvaluator}
                onChange={(e) => setEvEvaluator(e.target.value)}
                placeholder="Evaluador"
                className={`px-2.5 py-2 rounded-xl border ${inputCls}`}
              />
              <input
                type="text"
                value={evNotes}
                onChange={(e) => setEvNotes(e.target.value)}
                placeholder="Observaciones técnicas"
                className={`px-2.5 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Guardar Evaluación & Calcular Percentil</span>
            </button>
          </form>

          <div className={`lg:col-span-7 p-5 ${surface}`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <h3 className="text-sm font-bold mb-3">Comparativa de Percentiles vs Benchmark</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredEvaluations.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                  <XAxis dataKey="testName" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="percentile" name="Percentil (%)" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className={`p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">Historial de Tests & Normativas</h3>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['Todas', ...(Object.keys(TEST_PRESETS) as EvaluationTestRecord['battery'][])] as const).map(
                (b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBatteryFilter(b)}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      batteryFilter === b
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-200 dark:border-white/10 text-slate-500'
                    }`}
                  >
                    {b}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase text-slate-500">
                  <th className="py-2 px-3">Fecha</th>
                  <th className="py-2 px-3">Deportista</th>
                  <th className="py-2 px-3">Batería / Test</th>
                  <th className="py-2 px-3">Marca</th>
                  <th className="py-2 px-3">Benchmark</th>
                  <th className="py-2 px-3">Percentil</th>
                  <th className="py-2 px-3">Evaluador</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {filteredEvaluations.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 font-mono text-slate-500">{ev.dateISO}</td>
                    <td className="py-2.5 px-3 font-semibold">{ev.athleteName}</td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold">{ev.testName}</p>
                      <p className="text-[11px] text-slate-500">{ev.battery}</p>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-500 tabular-nums">
                      {ev.value} {ev.unit}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                      {ev.benchmark} {ev.unit}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold">P{ev.percentile}</td>
                    <td className="py-2.5 px-3 text-slate-500">{ev.evaluator}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // laboratorio_progresion
  const deltaPct = activePr
    ? Number(
        (
          ((activePr.currentValue - activePr.baselineValue) /
            Math.max(0.01, activePr.baselineValue)) *
          100
        ).toFixed(1)
      )
    : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-5 p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-500" />
            <span>Récords Personales (PRs) & Metas</span>
          </h3>
          <div className="space-y-2">
            {store.progressions.map((pr) => {
              const selected = activePr?.id === pr.id;
              const pctGoal = Math.min(
                100,
                Math.round(
                  ((pr.currentValue - pr.baselineValue) /
                    Math.max(0.01, pr.targetValue - pr.baselineValue)) *
                    100
                )
              );
              return (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    setSelectedPrId(pr.id);
                    setNewPrValue(pr.currentValue);
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    selected
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">{pr.exerciseOrTest}</span>
                    <span className="font-mono font-bold text-emerald-500 tabular-nums">
                      {pr.currentValue} {pr.unit}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {pr.athleteName} · Base {pr.baselineValue} {pr.unit} · Meta {pr.targetValue} {pr.unit}
                  </p>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.max(8, pctGoal)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTrackName.trim()) return;
              const created: ProgressionPRRecord = {
                id: `pr_${Date.now()}`,
                athleteId: selectedAthlete.id,
                athleteName: selectedAthlete.name,
                exerciseOrTest: newTrackName.trim(),
                baselineValue: newTrackBase,
                currentValue: newTrackBase,
                targetValue: newTrackTarget,
                unit: newTrackUnit,
                higherIsBetter: true,
                dateISO: todayISO,
                history: [{ dateISO: todayISO, value: newTrackBase }],
              };
              onCreateProgressionTrack(created);
              setSelectedPrId(created.id);
              setNewTrackName('');
            }}
            className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2 text-xs"
          >
            <p className="font-semibold text-slate-500">Nueva Línea de Progresión ({selectedAthlete.name})</p>
            <input
              type="text"
              value={newTrackName}
              onChange={(e) => setNewTrackName(e.target.value)}
              placeholder="Ej. Press Banca 1RM / Potencia Pico"
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.1"
                value={newTrackBase}
                onChange={(e) => setNewTrackBase(Number(e.target.value))}
                placeholder="Base"
                className={`px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="number"
                step="0.1"
                value={newTrackTarget}
                onChange={(e) => setNewTrackTarget(Number(e.target.value))}
                placeholder="Meta"
                className={`px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="text"
                value={newTrackUnit}
                onChange={(e) => setNewTrackUnit(e.target.value)}
                placeholder="Unidad"
                className={`px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl border border-emerald-500/40 text-emerald-500 font-semibold cursor-pointer hover:bg-emerald-500/10"
            >
              Crear Curva de Progresión
            </button>
          </form>
        </div>

        <div className={`lg:col-span-7 p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
          {activePr ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <span>{activePr.exerciseOrTest}</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {activePr.athleteName} · Variación vs base:{' '}
                    <strong className="text-emerald-500">
                      {deltaPct >= 0 ? '+' : ''}
                      {deltaPct}%
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="number"
                    step="0.1"
                    value={newPrValue}
                    onChange={(e) => setNewPrValue(Number(e.target.value))}
                    className={`w-24 px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                  <button
                    type="button"
                    onClick={() => onAddProgressionPoint(activePr.id, newPrValue)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Registrar Marca</span>
                  </button>
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={activePr.history}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                    <XAxis dataKey="dateISO" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="value"
                      name={`${activePr.exerciseOrTest}`}
                      stroke="#2E8B6D"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">No hay curvas registradas.</p>
          )}
        </div>
      </div>
    </div>
  );
};
