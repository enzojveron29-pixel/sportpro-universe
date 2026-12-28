import React, { useState } from 'react';
import {
  Activity,
  Brain,
  Clock,
  Flame,
  Heart,
  Moon,
  Plus,
  Radio,
  Sun,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toLocalDateISO } from '../../../lib/calendarUtils';
import {
  FemaleCycleEntry,
  GpsSessionRecord,
  PsychologyEntry,
  SaludAthleteProfile,
  SaludStoreState,
  SleepCircadianEntry,
  WellnessCheckIn,
  computeAcwrZone,
  computeWellnessScorePct,
} from '../../../lib/saludUtils';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface Props {
  moduleId:
    | 'telemetria_gps'
    | 'recuperacion_wellness'
    | 'psicologia_deportiva'
    | 'cronobiologia_sueno'
    | 'salud_femenina';
  store: SaludStoreState;
  selectedAthlete: SaludAthleteProfile;
  isDark: boolean;
  onAddGps: (rec: GpsSessionRecord) => void;
  onAddWellness: (rec: WellnessCheckIn) => void;
  onAddPsych: (rec: PsychologyEntry) => void;
  onAddSleep: (rec: SleepCircadianEntry) => void;
  onAddCycle: (rec: FemaleCycleEntry) => void;
}

const CYCLE_GUIDANCE: Record<
  FemaleCycleEntry['phase'],
  { summary: string; load: string; nutrition: string }
> = {
  Menstrual: {
    summary: 'Días 1–5 · Niveles bajos de estrógeno y progesterona.',
    load: 'Priorizar movilidad, técnica, regenerativo y ajuste de volumen si hay dismenorrea.',
    nutrition: 'Reforzar hierro hemo + vitamina C, omega-3 y buena hidratación.',
  },
  Folicular: {
    summary: 'Días 6–13 · Ascenso progresivo de estrógenos.',
    load: 'Ventana anabólica óptima: alta tolerancia a fuerza máxima, HIIT y velocidad.',
    nutrition: 'Carbohidratos complejos peri-entrenamiento y proteína post-carga.',
  },
  Ovulatoria: {
    summary: 'Días 14–16 · Pico estrogénico y de fuerza explosiva.',
    load: 'Máxima potencia neuromuscular; reforzar control de valgo y estabilidad de rodilla (LCA).',
    nutrition: 'Mantener hidratación y antioxidantes naturales.',
  },
  Lútea: {
    summary: 'Días 17–28 · Predominio de progesterona y mayor temperatura basal.',
    load: 'Mayor percepción del esfuerzo; dosificar picos térmicos y priorizar calidad de sueño.',
    nutrition: 'Elevar ligeramente ingesta de carbohidratos, magnesio y electrolitos.',
  },
};

export const SaludLoadTelemetryTab: React.FC<Props> = ({
  moduleId,
  store,
  selectedAthlete,
  isDark,
  onAddGps,
  onAddWellness,
  onAddPsych,
  onAddSleep,
  onAddCycle,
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

  // GPS state
  const [gpsType, setGpsType] = useState<GpsSessionRecord['sessionType']>('Entrenamiento');
  const [gpsDuration, setGpsDuration] = useState(75);
  const [gpsDistance, setGpsDistance] = useState(6850);
  const [gpsHsr, setGpsHsr] = useState(620);
  const [gpsSprint, setGpsSprint] = useState(145);
  const [gpsMaxSpeed, setGpsMaxSpeed] = useState(31.4);
  const [gpsAccel, setGpsAccel] = useState(46);
  const [gpsRpe, setGpsRpe] = useState(7);
  const [gpsAcwr, setGpsAcwr] = useState(1.14);

  // Wellness state
  const [wFatigue, setWFatigue] = useState(4);
  const [wSoreness, setWSoreness] = useState(3);
  const [wStress, setWStress] = useState(4);
  const [wMood, setWMood] = useState(4);
  const [wSleep, setWSleep] = useState(4);

  // Psych state
  const [pConf, setPConf] = useState(8);
  const [pFocus, setPFocus] = useState(8);
  const [pControl, setPControl] = useState(8);
  const [pMotiv, setPMotiv] = useState(9);
  const [pAnxiety, setPAnxiety] = useState(3);
  const [pProtocol, setPProtocol] = useState('Visualización pre-competitiva + Respiración 4-7-8');
  const [pSummary, setPSummary] = useState('');

  // Sleep state
  const [sHours, setSHours] = useState(7.8);
  const [sEff, setSEff] = useState(89);
  const [sQual, setSQual] = useState(8);
  const [sChrono, setSChrono] = useState<SleepCircadianEntry['chronotype']>('Intermedio');
  const [sJetLag, setSJetLag] = useState(0);
  const [sBed, setSBed] = useState('23:15');
  const [sWake, setSWake] = useState('07:05');

  // Female cycle state
  const [cPhase, setCPhase] = useState<FemaleCycleEntry['phase']>('Folicular');
  const [cDay, setCDay] = useState(9);
  const [cLen, setCLen] = useState(28);
  const [cEnergy, setCEnergy] = useState(8);
  const [cSymptoms, setCSymptoms] = useState('Sin molestias relevantes');

  if (moduleId === 'telemetria_gps') {
    const avgDist =
      store.gpsSessions.length > 0
        ? Math.round(
            store.gpsSessions.reduce((s, g) => s + g.totalDistanceM, 0) / store.gpsSessions.length
          )
        : 0;
    const avgHsr =
      store.gpsSessions.length > 0
        ? Math.round(
            store.gpsSessions.reduce((s, g) => s + g.hsrMeters, 0) / store.gpsSessions.length
          )
        : 0;
    const peakSpeed =
      store.gpsSessions.length > 0
        ? Math.max(...store.gpsSessions.map((g) => g.maxSpeedKmh))
        : 0;
    const avgAcwr =
      store.gpsSessions.length > 0
        ? Number(
            (
              store.gpsSessions.reduce((s, g) => s + g.acwr, 0) / store.gpsSessions.length
            ).toFixed(2)
          )
        : 1.0;
    const previewZone = computeAcwrZone(gpsAcwr);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Distancia Media Sesión"
            value={`${avgDist.toLocaleString('es-AR')} m`}
            accentColor="#3B7DDD"
            visualKey="campo entrenamiento"
            indexSeed={0}
            helpId="telemetria_gps.kpi_distancia"
            icon={<Radio className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Alta Intensidad (>19.8 km/h)"
            value={`${avgHsr.toLocaleString('es-AR')} m`}
            accentColor="#2B8499"
            visualKey="velocidad atletismo"
            indexSeed={1}
            helpId="telemetria_gps.kpi_hsr"
            icon={<Flame className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Velocidad Máxima Registrada"
            value={`${peakSpeed.toFixed(1)} km/h`}
            accentColor="#2E8B6D"
            visualKey="fútbol matchday"
            indexSeed={2}
            helpId="telemetria_gps.kpi_vmax"
            icon={<Activity className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="ACWR Promedio Plantel"
            value={avgAcwr.toFixed(2)}
            accentColor="#C83246"
            visualKey="carga acwr gps"
            indexSeed={3}
            helpId="telemetria_gps.kpi_acwr"
            icon={<Heart className="w-3.5 h-3.5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onAddGps({
                id: `gps_${Date.now()}`,
                athleteId: selectedAthlete.id,
                athleteName: selectedAthlete.name,
                dateISO: todayISO,
                sessionType: gpsType,
                durationMin: gpsDuration,
                totalDistanceM: gpsDistance,
                hsrMeters: gpsHsr,
                sprintMeters: gpsSprint,
                maxSpeedKmh: gpsMaxSpeed,
                accelerations: gpsAccel,
                playerLoad: Math.round(gpsDuration * gpsRpe * 1.45),
                rpe: gpsRpe,
                acwr: gpsAcwr,
              });
            }}
            className={`lg:col-span-5 p-5 ${surface} space-y-3 text-xs`}
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-500" />
                <span>Ingestar Sesión GPS — {selectedAthlete.name}</span>
              </h3>
              <span
                className={`font-semibold text-[11px] ${
                  previewZone.tone === 'emerald'
                    ? 'text-emerald-500'
                    : previewZone.tone === 'amber'
                    ? 'text-amber-500'
                    : previewZone.tone === 'rose'
                    ? 'text-rose-500'
                    : 'text-sky-400'
                }`}
              >
                {previewZone.label}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={gpsType}
                onChange={(e) => setGpsType(e.target.value as GpsSessionRecord['sessionType'])}
                className={`px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="Entrenamiento">Entrenamiento</option>
                <option value="Partido Oficial">Partido Oficial</option>
                <option value="Readaptación">Readaptación</option>
              </select>
              <input
                type="number"
                value={gpsDuration}
                onChange={(e) => setGpsDuration(Number(e.target.value))}
                placeholder="Minutos"
                className={`px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Dist. Total (m)</span>
                <input
                  type="number"
                  value={gpsDistance}
                  onChange={(e) => setGpsDistance(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">HSR (m)</span>
                <input
                  type="number"
                  value={gpsHsr}
                  onChange={(e) => setGpsHsr(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Sprint (m)</span>
                <input
                  type="number"
                  value={gpsSprint}
                  onChange={(e) => setGpsSprint(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">V.Max km/h</span>
                <input
                  type="number"
                  step="0.1"
                  value={gpsMaxSpeed}
                  onChange={(e) => setGpsMaxSpeed(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Acel.</span>
                <input
                  type="number"
                  value={gpsAccel}
                  onChange={(e) => setGpsAccel(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">sRPE (1–10)</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={gpsRpe}
                  onChange={(e) => setGpsRpe(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">ACWR</span>
                <input
                  type="number"
                  step="0.01"
                  value={gpsAcwr}
                  onChange={(e) => setGpsAcwr(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Guardar Carga Externa GPS</span>
            </button>
          </form>

          <div className={`lg:col-span-7 p-5 ${surface}`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <h3 className="text-sm font-bold mb-3">Distancia Total vs Alta Intensidad (HSR)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={store.gpsSessions.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                  <XAxis dataKey="athleteName" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="totalDistanceM" name="Distancia (m)" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="hsrMeters" name="HSR >19.8 km/h (m)" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className={`p-5 ${surface} overflow-x-auto`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase text-slate-500">
                <th className="py-2 px-3">Fecha / Tipo</th>
                <th className="py-2 px-3">Deportista</th>
                <th className="py-2 px-3 text-right">Distancia</th>
                <th className="py-2 px-3 text-right">HSR</th>
                <th className="py-2 px-3 text-right">Sprint</th>
                <th className="py-2 px-3 text-right">V.Máx</th>
                <th className="py-2 px-3 text-right">PlayerLoad</th>
                <th className="py-2 px-3">ACWR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/10">
              {store.gpsSessions.map((g) => {
                const z = computeAcwrZone(g.acwr);
                return (
                  <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 font-mono text-slate-500">
                      {g.dateISO} · {g.sessionType}
                    </td>
                    <td className="py-2.5 px-3 font-semibold">{g.athleteName}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.totalDistanceM} m</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.hsrMeters} m</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.sprintMeters} m</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.maxSpeedKmh} km/h</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.playerLoad}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold">
                      <span
                        className={
                          z.tone === 'emerald'
                            ? 'text-emerald-500'
                            : z.tone === 'amber'
                            ? 'text-amber-500'
                            : z.tone === 'rose'
                            ? 'text-rose-500'
                            : 'text-sky-400'
                        }
                      >
                        {g.acwr.toFixed(2)} · {z.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (moduleId === 'recuperacion_wellness') {
    const scorePct = computeWellnessScorePct(wFatigue, wSoreness, wStress, wMood, wSleep);
    const rec: WellnessCheckIn['recommendation'] =
      scorePct >= 75
        ? 'Carga Completa'
        : scorePct >= 60
        ? 'Adaptar Volumen (-20%)'
        : 'Regenerativo / Evaluación';

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-6 p-5 ${surface} space-y-4 text-xs`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-500" />
                  <span>Check-in Wellness Hooper (1 = Peor · 5 = Óptimo)</span>
                </h3>
                <p className="text-slate-500 mt-0.5">Deportista: {selectedAthlete.name}</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold font-mono tabular-nums text-emerald-500">
                  {scorePct}%
                </span>
                <p className="text-[11px] font-semibold text-slate-500">{rec}</p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Energía / Baja Fatiga', val: wFatigue, set: setWFatigue },
                { label: 'Estado Muscular (Sin DOMS)', val: wSoreness, set: setWSoreness },
                { label: 'Control de Estrés', val: wStress, set: setWStress },
                { label: 'Estado de Ánimo / Humor', val: wMood, set: setWMood },
                { label: 'Calidad de Sueño', val: wSleep, set: setWSleep },
              ].map((item) => (
                <label key={item.label} className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="font-medium">{item.label}</span>
                    <span className="font-mono font-bold">{item.val}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={item.val}
                    onChange={(e) => item.set(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onAddWellness({
                  id: `wel_${Date.now()}`,
                  athleteId: selectedAthlete.id,
                  athleteName: selectedAthlete.name,
                  dateISO: todayISO,
                  fatigue: wFatigue,
                  soreness: wSoreness,
                  stress: wStress,
                  mood: wMood,
                  sleepQuality: wSleep,
                  scorePct,
                  recommendation: rec,
                })
              }
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
            >
              Registrar Check-in Wellness
            </button>
          </div>

          <div className={`lg:col-span-6 p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <h3 className="text-sm font-bold">Semáforo Diario del Plantel</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={store.wellnessLogs.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                  <XAxis dataKey="athleteName" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="scorePct" name="Wellness %" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 text-xs">
              {store.wellnessLogs.slice(0, 5).map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-white/10"
                >
                  <div>
                    <span className="font-semibold">{w.athleteName}</span>
                    <span className="text-[11px] text-slate-500 ml-2 font-mono">{w.dateISO}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <strong className={w.scorePct >= 75 ? 'text-emerald-500' : 'text-amber-500'}>
                      {w.scorePct}%
                    </strong>
                    <span className="text-[11px] text-slate-500 font-sans">{w.recommendation}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'psicologia_deportiva') {
    const mentalReadiness = Math.round(
      ((pConf + pFocus + pControl + pMotiv + (11 - pAnxiety)) / 50) * 100
    );
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAddPsych({
              id: `psy_${Date.now()}`,
              athleteId: selectedAthlete.id,
              athleteName: selectedAthlete.name,
              dateISO: todayISO,
              confidence: pConf,
              focus: pFocus,
              emotionalControl: pControl,
              somaticAnxiety: pAnxiety,
              motivation: pMotiv,
              readinessPct: mentalReadiness,
              protocol: pProtocol,
              summary: pSummary.trim() || 'Entrevista y registro psicodeportivo completado.',
            });
            setPSummary('');
          }}
          className={`lg:col-span-6 p-5 ${surface} space-y-3 text-xs`}
          style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Brain className="w-4 h-4 text-emerald-500" />
              <span>Perfil Psicodeportivo — {selectedAthlete.name}</span>
            </h3>
            <span className="font-mono text-lg font-bold text-emerald-500 tabular-nums">
              {mentalReadiness}% Readiness
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Autoconfianza', val: pConf, set: setPConf },
              { label: 'Foco Atencional', val: pFocus, set: setPFocus },
              { label: 'Control Emocional', val: pControl, set: setPControl },
              { label: 'Motivación Intrínseca', val: pMotiv, set: setPMotiv },
              { label: 'Ansiedad Somática', val: pAnxiety, set: setPAnxiety },
            ].map((s) => (
              <label key={s.label} className="block space-y-1">
                <div className="flex justify-between">
                  <span>{s.label}</span>
                  <span className="font-mono font-bold">{s.val}/10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </label>
            ))}
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Protocolo Aplicado</label>
            <select
              value={pProtocol}
              onChange={(e) => setPProtocol(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            >
              <option>Visualización pre-competitiva + Respiración 4-7-8</option>
              <option>Rutina de palabra clave atencional bajo presión</option>
              <option>Desensibilización post-lesión (RTP confianza)</option>
              <option>Biofeedback / Coherencia cardíaca HRV</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={pSummary}
            onChange={(e) => setPSummary(e.target.value)}
            placeholder="Notas de entrevista o feedback competitivo..."
            className={`w-full p-2.5 rounded-xl border ${inputCls}`}
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
          >
            Guardar Evaluación Psicológica
          </button>
        </form>

        <div className={`lg:col-span-6 p-5 ${surface} space-y-3 text-xs`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
          <h3 className="text-sm font-bold">Historial de Sesiones & Evolución Mental</h3>
          <div className="space-y-2.5">
            {store.psychLogs.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{p.athleteName}</span>
                  <span className="font-mono font-bold text-emerald-500">{p.readinessPct}%</span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono">
                  {p.dateISO} · Conf {p.confidence} · Foco {p.focus} · Ans {p.somaticAnxiety}
                </p>
                <p className="text-slate-600 dark:text-slate-300">{p.protocol}</p>
                <p className="text-[11px] text-slate-500">{p.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'cronobiologia_sueno') {
    const jetLagPlan =
      sJetLag === 0
        ? 'Sin desfase horario: mantener ventana fija de sueño y exposición solar matinal de 20 min.'
        : sJetLag > 0
        ? `Viaje al Este (+${sJetLag}h): adelantar despertar 45 min/día y buscar luz solar intensa a primera hora.`
        : `Viaje al Oeste (${sJetLag}h): retrasar exposición lumínica vespertina y evitar siestas >25 min.`;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAddSleep({
              id: `slp_${Date.now()}`,
              athleteId: selectedAthlete.id,
              athleteName: selectedAthlete.name,
              dateISO: todayISO,
              hoursSlept: sHours,
              sleepEfficiencyPct: sEff,
              qualityScore: sQual,
              chronotype: sChrono,
              jetLagShiftHours: sJetLag,
              bedTime: sBed,
              wakeTime: sWake,
            });
          }}
          className={`lg:col-span-6 p-5 ${surface} space-y-3 text-xs`}
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
        >
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Moon className="w-4 h-4 text-sky-400" />
            <span>Cronobiología, Sueño & Planificador Jet-Lag — {selectedAthlete.name}</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Horas Sueño</span>
              <input
                type="number"
                step="0.1"
                value={sHours}
                onChange={(e) => setSHours(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Eficiencia (%)</span>
              <input
                type="number"
                min={40}
                max={100}
                value={sEff}
                onChange={(e) => setSEff(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Calidad (1–10)</span>
              <input
                type="number"
                min={1}
                max={10}
                value={sQual}
                onChange={(e) => setSQual(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Cronotipo</span>
              <select
                value={sChrono}
                onChange={(e) => setSChrono(e.target.value as SleepCircadianEntry['chronotype'])}
                className={`w-full px-2 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="Matutino">Matutino</option>
                <option value="Intermedio">Intermedio</option>
                <option value="Vespertino">Vespertino</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Acostarse</span>
              <input
                type="time"
                value={sBed}
                onChange={(e) => setSBed(e.target.value)}
                className={`w-full px-2 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Despertar</span>
              <input
                type="time"
                value={sWake}
                onChange={(e) => setSWake(e.target.value)}
                className={`w-full px-2 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Husos (h)</span>
              <input
                type="number"
                value={sJetLag}
                onChange={(e) => setSJetLag(Number(e.target.value))}
                className={`w-full px-2 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
          </div>

          <div className="p-3 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400 flex items-start gap-2">
            <Sun className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{jetLagPlan}</span>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
          >
            Guardar Registro Circadiano
          </button>
        </form>

        <div className={`lg:col-span-6 p-5 ${surface} space-y-3 text-xs`} style={{ '--neon-accent': '#2B8499' } as React.CSSProperties}>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-400" />
            <span>Bitácora de Sueño & Deuda Nocturna</span>
          </h3>
          <div className="space-y-2.5">
            {store.sleepLogs.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between"
              >
                <div>
                  <p className="font-bold">{s.athleteName}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {s.dateISO} · {s.bedTime} → {s.wakeTime} · {s.chronotype}
                  </p>
                </div>
                <div className="text-right font-mono">
                  <p className={`text-sm font-bold ${s.hoursSlept >= 7.5 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {s.hoursSlept} h ({s.sleepEfficiencyPct}%)
                  </p>
                  <p className="text-[11px] text-slate-500">Calidad {s.qualityScore}/10</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // salud_femenina
  const activeGuidance = CYCLE_GUIDANCE[cPhase];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className={`lg:col-span-6 p-5 ${surface} space-y-4 text-xs`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-400" />
            <span>Monitoreo del Ciclo & Adaptación de Carga — {selectedAthlete.name}</span>
          </h3>
          <span className="font-mono text-slate-500">
            Día {cDay}/{cLen}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(['Menstrual', 'Folicular', 'Ovulatoria', 'Lútea'] as const).map((ph) => (
            <button
              key={ph}
              type="button"
              onClick={() => setCPhase(ph)}
              className={`py-2 px-2.5 rounded-xl border font-semibold cursor-pointer ${
                cPhase === ph
                  ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                  : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
            >
              {ph}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500">Día de Ciclo</span>
            <input
              type="number"
              min={1}
              max={40}
              value={cDay}
              onChange={(e) => setCDay(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500">Duración (días)</span>
            <input
              type="number"
              min={21}
              max={38}
              value={cLen}
              onChange={(e) => setCLen(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500">Energía (1–10)</span>
            <input
              type="number"
              min={1}
              max={10}
              value={cEnergy}
              onChange={(e) => setCEnergy(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
        </div>

        <input
          type="text"
          value={cSymptoms}
          onChange={(e) => setCSymptoms(e.target.value)}
          placeholder="Síntomas o sensaciones..."
          className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
        />

        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
          <p className="font-bold text-emerald-500">{activeGuidance.summary}</p>
          <p>
            <strong>Adaptación de Carga:</strong> {activeGuidance.load}
          </p>
          <p>
            <strong>Soporte Nutricional:</strong> {activeGuidance.nutrition}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onAddCycle({
              id: `cyc_${Date.now()}`,
              athleteId: selectedAthlete.id,
              athleteName: selectedAthlete.name,
              dateISO: todayISO,
              cycleDay: cDay,
              cycleLength: cLen,
              phase: cPhase,
              energyLevel: cEnergy,
              symptoms: cSymptoms,
              loadAdjustment: activeGuidance.load,
            })
          }
          className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
        >
          Guardar Registro de Fase
        </button>
      </div>

      <div className={`lg:col-span-6 p-5 ${surface} space-y-3 text-xs`} style={{ '--neon-accent': '#C96846' } as React.CSSProperties}>
        <h3 className="text-sm font-bold flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-500" />
          <span>Historial & Seguimiento Individual</span>
        </h3>
        <div className="space-y-2.5">
          {store.femaleCycleLogs.map((c) => (
            <div
              key={c.id}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold">{c.athleteName}</span>
                <span className="font-mono font-bold text-emerald-500">
                  {c.phase} · Día {c.cycleDay}/{c.cycleLength}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                {c.dateISO} · Energía {c.energyLevel}/10 · {c.symptoms}
              </p>
              <p className="text-slate-600 dark:text-slate-300">{c.loadAdjustment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
