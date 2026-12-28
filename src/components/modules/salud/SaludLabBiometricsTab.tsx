import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Apple,
  Brain,
  Droplets,
  Flame,
  Gauge,
  Plus,
  Ruler,
  Scale,
  Thermometer,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toLocalDateISO } from '../../../lib/calendarUtils';
import {
  IsakRecord,
  NutritionPlanRecord,
  SaludAthleteProfile,
  SaludStoreState,
  computeIsakComposition,
  computeNutritionMacros,
  computeWbgtRisk,
} from '../../../lib/saludUtils';

interface Props {
  moduleId:
    | 'nutricion'
    | 'cantera_biobanding'
    | 'biomecanica'
    | 'neuro_deporte'
    | 'termoregulacion_hidratacion'
    | 'fisiologia_vo2_lactato'
    | 'antropometria_isak'
    | 'perfil_fuerza_velocidad';
  store: SaludStoreState;
  selectedAthlete: SaludAthleteProfile;
  isDark: boolean;
  onSaveNutrition: (rec: NutritionPlanRecord) => void;
  onSaveIsak: (rec: IsakRecord) => void;
  onSaveLabRecord: (title: string, subtitle: string, status: string, metricValue: string) => void;
}

const DEFAULT_STAGES = [
  { kmh: '10', lactato: 1.3, fc: 130 },
  { kmh: '12', lactato: 1.8, fc: 146 },
  { kmh: '14', lactato: 2.7, fc: 163 },
  { kmh: '16', lactato: 4.2, fc: 178 },
  { kmh: '18', lactato: 7.5, fc: 190 },
];

const STROOP_COLORS = [
  { name: 'ROJO', hex: '#C83246' },
  { name: 'VERDE', hex: '#2E8B6D' },
  { name: 'AZUL', hex: '#3B7DDD' },
  { name: 'AMARILLO', hex: '#C68A32' },
];

export const SaludLabBiometricsTab: React.FC<Props> = ({
  moduleId,
  store,
  selectedAthlete,
  isDark,
  onSaveNutrition,
  onSaveIsak,
  onSaveLabRecord,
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

  // Nutrición
  const [nutGoal, setNutGoal] = useState<NutritionPlanRecord['goal']>('Rendimiento / Mantenimiento');
  const [nutWeight, setNutWeight] = useState(selectedAthlete.weightKg);
  const [nutHeight, setNutHeight] = useState(selectedAthlete.heightCm);
  const [nutAge, setNutAge] = useState(Math.max(12, new Date().getFullYear() - selectedAthlete.birthYear));
  const [nutAct, setNutAct] = useState(1.75);
  const [nutSupp, setNutSupp] = useState('Creatina 5g/día + Whey post-sesión + Electrolitos');
  const [nutAdh, setNutAdh] = useState(90);

  // Bio-banding
  const [bioSex, setBioSex] = useState<'M' | 'F'>(selectedAthlete.sex);
  const [bioAge, setBioAge] = useState(14.6);
  const [bioHeight, setBioHeight] = useState(168);
  const [bioSitting, setBioSitting] = useState(86);
  const [bioWeight, setBioWeight] = useState(58);

  // Biomecánica
  const [leftHopCm, setLeftHopCm] = useState(194);
  const [rightHopCm, setRightHopCm] = useState(181);
  const [valgusDeg, setValgusDeg] = useState(7);
  const [contactMs, setContactMs] = useState(185);
  const [djHeightCm, setDjHeightCm] = useState(37);

  // Neuro-Deporte (3 modes)
  const [neuroMode, setNeuroMode] = useState<'simple' | 'gonogo' | 'stroop'>('simple');
  const [neuroPhase, setNeuroPhase] = useState<'idle' | 'waiting' | 'ready' | 'nogo' | 'result'>('idle');
  const [neuroLastMs, setNeuroLastMs] = useState<number | null>(null);
  const [neuroTrials, setNeuroTrials] = useState<number[]>([]);
  const [neuroErrors, setNeuroErrors] = useState(0);
  const [stroopWord, setStroopWord] = useState(STROOP_COLORS[0]);
  const [stroopInk, setStroopInk] = useState(STROOP_COLORS[1]);
  const neuroStartRef = useRef<number>(0);
  const neuroTimerRef = useRef<number | null>(null);

  // Termorregulación
  const [hydPreKg, setHydPreKg] = useState(selectedAthlete.weightKg);
  const [hydPostKg, setHydPostKg] = useState(Number((selectedAthlete.weightKg - 1.3).toFixed(1)));
  const [hydIntakeL, setHydIntakeL] = useState(0.6);
  const [hydMin, setHydMin] = useState(90);
  const [hydTemp, setHydTemp] = useState(29);
  const [hydHum, setHydHum] = useState(65);

  // Fisiología VO2 & Lactato
  const [stages, setStages] = useState(DEFAULT_STAGES);
  const [hrMax, setHrMax] = useState(196);
  const [cooperM, setCooperM] = useState(3120);

  // ISAK
  const [isakTriceps, setIsakTriceps] = useState(6.4);
  const [isakSubscap, setIsakSubscap] = useState(7.5);
  const [isakSupra, setIsakSupra] = useState(6.2);
  const [isakAbdom, setIsakAbdom] = useState(8.8);
  const [isakThigh, setIsakThigh] = useState(9.4);
  const [isakCalf, setIsakCalf] = useState(5.6);

  // Perfil Fuerza-Velocidad
  const [fvMass, setFvMass] = useState(selectedAthlete.weightKg);
  const [fvCmj0, setFvCmj0] = useState(42);
  const [fvCmj20, setFvCmj20] = useState(34);
  const [fvCmj40, setFvCmj40] = useState(26);

  useEffect(() => {
    setNutWeight(selectedAthlete.weightKg);
    setNutHeight(selectedAthlete.heightCm);
    setNutAge(Math.max(12, new Date().getFullYear() - selectedAthlete.birthYear));
    setBioSex(selectedAthlete.sex);
    setHydPreKg(selectedAthlete.weightKg);
    setHydPostKg(Number((selectedAthlete.weightKg - 1.2).toFixed(1)));
    setFvMass(selectedAthlete.weightKg);
  }, [selectedAthlete]);

  useEffect(() => {
    return () => {
      if (neuroTimerRef.current) window.clearTimeout(neuroTimerRef.current);
    };
  }, []);

  if (moduleId === 'nutricion') {
    const calc = computeNutritionMacros(
      nutWeight,
      nutHeight,
      nutAge,
      selectedAthlete.sex,
      nutAct,
      nutGoal
    );
    const macroChart = [
      { name: 'Proteínas (g)', gramos: calc.proteinGr },
      { name: 'Carbohidratos (g)', gramos: calc.carbsGr },
      { name: 'Grasas (g)', gramos: calc.fatsGr },
    ];

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
            className={`lg:col-span-6 p-5 ${surface} space-y-3 text-xs`}
          >
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Apple className="w-4 h-4 text-emerald-500" />
              <span>Planificador Nutricional & Macros — {selectedAthlete.name}</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Objetivo</span>
                <select
                  value={nutGoal}
                  onChange={(e) => setNutGoal(e.target.value as NutritionPlanRecord['goal'])}
                  className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
                >
                  <option value="Rendimiento / Mantenimiento">Rendimiento / Mantenimiento</option>
                  <option value="Hipertrofia Magra">Hipertrofia Magra</option>
                  <option value="Pérdida de Grasa">Pérdida de Grasa</option>
                  <option value="Carga Glucógeno Pre-Partido">Carga Glucógeno Pre-Partido</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Factor Actividad</span>
                <select
                  value={nutAct}
                  onChange={(e) => setNutAct(Number(e.target.value))}
                  className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
                >
                  <option value={1.55}>1.55 · Moderado</option>
                  <option value={1.75}>1.75 · Alto Rendimiento</option>
                  <option value={1.95}>1.95 · Doble Turno / Competición</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Peso (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={nutWeight}
                  onChange={(e) => setNutWeight(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Talla (cm)</span>
                <input
                  type="number"
                  value={nutHeight}
                  onChange={(e) => setNutHeight(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Edad</span>
                <input
                  type="number"
                  value={nutAge}
                  onChange={(e) => setNutAge(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Adherencia %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={nutAdh}
                  onChange={(e) => setNutAdh(Number(e.target.value))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </label>
            </div>

            <input
              type="text"
              value={nutSupp}
              onChange={(e) => setNutSupp(e.target.value)}
              placeholder="Suplementos informados / evaluados (sin prescripción automática)..."
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />

            <p className="text-[11px] text-amber-500/90">
              Estimación orientativa de gasto y macros basada en ecuación Mifflin-St Jeor; requiere validación de Nutricionista (no constituye dieta clínica automática).
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl border border-slate-200 dark:border-white/10 font-mono">
              <div>
                <span className="text-[10px] text-slate-500 block font-sans">Energía</span>
                <strong className="text-base text-emerald-500">{calc.targetKcal} kcal</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block font-sans">Proteína</span>
                <strong className="text-base">{calc.proteinGr} g</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block font-sans">Carbohidratos</span>
                <strong className="text-base">{calc.carbsGr} g</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block font-sans">Agua Base</span>
                <strong className="text-base text-sky-400">{calc.hydrationLiters} L</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onSaveNutrition({
                  id: `nut_${Date.now()}`,
                  athleteId: selectedAthlete.id,
                  athleteName: selectedAthlete.name,
                  goal: nutGoal,
                  weightKg: nutWeight,
                  heightCm: nutHeight,
                  ageYears: nutAge,
                  activityFactor: nutAct,
                  ...calc,
                  supplements: nutSupp,
                  adherencePct: nutAdh,
                  updatedAtISO: todayISO,
                })
              }
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
            >
              Guardar Plan Nutricional
            </button>
          </div>

          <div
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`lg:col-span-6 p-5 ${surface} space-y-3`}
          >
            <h3 className="text-sm font-bold">Distribución Diaria de Macronutrientes</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={macroChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="gramos" name="Gramos / día" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 text-xs">
              {store.nutritionPlans.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold">{p.athleteName} · {p.goal}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      P {p.proteinGr}g · C {p.carbsGr}g · G {p.fatsGr}g · {p.hydrationLiters}L
                    </p>
                  </div>
                  <strong className="font-mono text-emerald-500">{p.targetKcal} kcal</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'cantera_biobanding') {
    const legLength = Math.max(40, bioHeight - bioSitting);
    const phvOffset = Number(
      (
        bioSex === 'M'
          ? -9.236 +
            0.0002708 * (legLength * bioSitting) -
            0.001663 * (bioAge * legLength) +
            0.007216 * (bioAge * bioSitting) +
            0.02292 * ((bioWeight / Math.max(100, bioHeight)) * 100)
          : -9.376 +
            0.0001882 * (legLength * bioSitting) +
            0.0022 * (bioAge * legLength) +
            0.005841 * (bioAge * bioSitting) -
            0.002658 * (bioAge * bioWeight) +
            0.07693 * ((bioWeight / Math.max(100, bioHeight)) * 100)
      ).toFixed(2)
    );
    const group =
      phvOffset < -0.5
        ? 'Pre-PHV (Desarrollo Técnico)'
        : phvOffset <= 0.5
        ? 'Circa-PHV (Pico Crecimiento — Control Tendinoso)'
        : 'Post-PHV (Consolidado Fuerza/Potencia)';
    const predictedAdultCm = Math.round(bioHeight + Math.max(0, 1.8 - phvOffset) * 5.6);

    return (
      <div
        style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
        className={`p-5 ${surface} space-y-4 text-xs`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Ruler className="w-4 h-4 text-emerald-500" />
              <span>Cantera & Bio-Banding (Ecuación Mirwald PHV) — {selectedAthlete.name}</span>
            </h3>
            <p className="text-slate-500 mt-0.5">
              Agrupación por maduración biológica para prevenir lesiones de crecimiento (Osgood-Schlatter / Sever).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onSaveLabRecord(
                `Bio-Banding ${selectedAthlete.name} (${group.split(' ')[0]})`,
                `PHV ${phvOffset >= 0 ? '+' : ''}${phvOffset} años · Estatura adulta est. ${predictedAdultCm} cm`,
                group,
                `PHV ${phvOffset >= 0 ? '+' : ''}${phvOffset} a`
              )
            }
            className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
          >
            Guardar en Ficha
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <label className="space-y-1">
            <span className="text-slate-500">Sexo</span>
            <select
              value={bioSex}
              onChange={(e) => setBioSex(e.target.value as 'M' | 'F')}
              className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
            >
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-500">Edad (años)</span>
            <input
              type="number"
              step="0.1"
              value={bioAge}
              onChange={(e) => setBioAge(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500">Estatura (cm)</span>
            <input
              type="number"
              value={bioHeight}
              onChange={(e) => setBioHeight(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500">Talla Sentado (cm)</span>
            <input
              type="number"
              value={bioSitting}
              onChange={(e) => setBioSitting(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500">Peso (kg)</span>
            <input
              type="number"
              step="0.1"
              value={bioWeight}
              onChange={(e) => setBioWeight(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl border border-slate-200 dark:border-white/10">
          <div>
            <span className="text-slate-500 block">Offset PHV (Años al Pico)</span>
            <strong className="text-2xl font-mono text-emerald-500 tabular-nums">
              {phvOffset >= 0 ? '+' : ''}
              {phvOffset} años
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Grupo Bio-Banding</span>
            <strong className="text-sm text-sky-400">{group}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Talla Adulta Estimada</span>
            <strong className="text-2xl font-mono tabular-nums">{predictedAdultCm} cm</strong>
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'biomecanica') {
    const maxHop = Math.max(leftHopCm, rightHopCm);
    const asymPct = Number(
      (((maxHop - Math.min(leftHopCm, rightHopCm)) / Math.max(1, maxHop)) * 100).toFixed(1)
    );
    const flightTimeSec = Math.sqrt((2 * (djHeightCm / 100)) / 9.81) * 2;
    const rsi = Number((flightTimeSec / Math.max(0.05, contactMs / 1000)).toFixed(2));
    const bioChart = [
      { name: 'Single Leg Hop Izq', cm: leftHopCm },
      { name: 'Single Leg Hop Der', cm: rightHopCm },
    ];

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          className={`lg:col-span-6 p-5 ${surface} space-y-4 text-xs`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Scale className="w-4 h-4 text-emerald-500" />
              <span>Biomecánica, Asimetrías & RSI — {selectedAthlete.name}</span>
            </h3>
            <button
              type="button"
              onClick={() =>
                onSaveLabRecord(
                  `Biomecánica ${selectedAthlete.name}`,
                  `Asimetría ${asymPct}% · Valgo ${valgusDeg}° · RSI ${rsi}`,
                  asymPct > 10 || valgusDeg > 10 ? 'Alerta Asimetría' : 'Simétrico',
                  `${asymPct}% · RSI ${rsi}`
                )
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
            >
              Guardar Análisis
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="text-slate-500">Hop Izq (cm)</span>
              <input
                type="number"
                value={leftHopCm}
                onChange={(e) => setLeftHopCm(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Hop Der (cm)</span>
              <input
                type="number"
                value={rightHopCm}
                onChange={(e) => setRightHopCm(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Valgo Rodilla (°)</span>
              <input
                type="number"
                value={valgusDeg}
                onChange={(e) => setValgusDeg(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Contacto DropJump (ms)</span>
              <input
                type="number"
                value={contactMs}
                onChange={(e) => setContactMs(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Altura DropJump (cm)</span>
              <input
                type="number"
                value={djHeightCm}
                onChange={(e) => setDjHeightCm(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 font-mono">
            <div>
              <span className="text-[10px] text-slate-500 block font-sans">Asimetría Bilateral</span>
              <strong className={`text-lg ${asymPct > 10 ? 'text-rose-500' : 'text-emerald-500'}`}>
                {asymPct}%
              </strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block font-sans">Riesgo Valgo LCA</span>
              <strong className={`text-lg ${valgusDeg > 10 ? 'text-amber-500' : 'text-emerald-500'}`}>
                {valgusDeg}°
              </strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block font-sans">Índice Reactivo (RSI)</span>
              <strong className="text-lg text-sky-400">{rsi}</strong>
            </div>
          </div>
        </div>

        <div
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className={`lg:col-span-6 p-5 ${surface}`}
        >
          <h3 className="text-sm font-bold mb-3">Comparativa Bilateral (Single Leg Hop)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bioChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="cm" name="Distancia (cm)" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'neuro_deporte') {
    const startNeuro = () => {
      if (neuroTimerRef.current) window.clearTimeout(neuroTimerRef.current);
      if (neuroMode === 'stroop') {
        const w = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
        const ink = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
        setStroopWord(w);
        setStroopInk(ink);
        neuroStartRef.current = performance.now();
        setNeuroPhase('ready');
        return;
      }
      setNeuroPhase('waiting');
      const delay = 950 + Math.floor(Math.random() * 1900);
      neuroTimerRef.current = window.setTimeout(() => {
        neuroStartRef.current = performance.now();
        if (neuroMode === 'gonogo' && Math.random() < 0.35) {
          setNeuroPhase('nogo');
          neuroTimerRef.current = window.setTimeout(() => {
            setNeuroPhase('result');
            setNeuroLastMs(null);
          }, 1300);
        } else {
          setNeuroPhase('ready');
        }
      }, delay);
    };

    const handlePadClick = () => {
      if (neuroPhase === 'idle' || neuroPhase === 'result') {
        startNeuro();
        return;
      }
      if (neuroPhase === 'waiting' || neuroPhase === 'nogo') {
        if (neuroTimerRef.current) window.clearTimeout(neuroTimerRef.current);
        setNeuroErrors((e) => e + 1);
        setNeuroPhase('idle');
        return;
      }
      if (neuroPhase === 'ready') {
        const ms = Math.round(performance.now() - neuroStartRef.current);
        setNeuroLastMs(ms);
        setNeuroTrials((prev) => [ms, ...prev].slice(0, 8));
        setNeuroPhase('result');
      }
    };

    const handleStroopAnswer = (colorName: string) => {
      if (neuroPhase !== 'ready') return;
      const ms = Math.round(performance.now() - neuroStartRef.current);
      if (colorName === stroopInk.name) {
        setNeuroLastMs(ms);
        setNeuroTrials((prev) => [ms, ...prev].slice(0, 8));
        startNeuro();
      } else {
        setNeuroErrors((e) => e + 1);
      }
    };

    const avgMs =
      neuroTrials.length > 0
        ? Math.round(neuroTrials.reduce((a, b) => a + b, 0) / neuroTrials.length)
        : 0;

    return (
      <div
        style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
        className={`p-5 ${surface} space-y-4 text-xs`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Brain className="w-4 h-4 text-emerald-500" />
              <span>Laboratorio Cognitivo Neuro-Deporte — {selectedAthlete.name}</span>
            </h3>
            <p className="text-slate-500 mt-0.5">
              Velocidad de reacción simple, control inhibitorio Go/No-Go y atención selectiva Stroop.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'simple' as const, label: 'Reacción Simple' },
              { id: 'gonogo' as const, label: 'Go / No-Go' },
              { id: 'stroop' as const, label: 'Stroop Táctico' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (neuroTimerRef.current) window.clearTimeout(neuroTimerRef.current);
                  setNeuroMode(m.id);
                  setNeuroPhase('idle');
                  setNeuroTrials([]);
                  setNeuroErrors(0);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  neuroMode === m.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-slate-200 dark:border-white/10 text-slate-500'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {neuroMode !== 'stroop' ? (
          <button
            type="button"
            onClick={handlePadClick}
            className={`w-full h-44 rounded-2xl border-2 font-bold text-base transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
              neuroPhase === 'ready'
                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                : neuroPhase === 'nogo'
                ? 'bg-rose-500 border-rose-400 text-white'
                : neuroPhase === 'waiting'
                ? 'bg-amber-500/20 border-amber-500/60 text-amber-400'
                : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/50'
            }`}
          >
            {neuroPhase === 'idle' && <span>Pulsa para iniciar estímulo ({neuroMode === 'gonogo' ? 'Solo pulsa en VERDE' : 'Reacción Simple'})</span>}
            {neuroPhase === 'waiting' && <span>Espera al estímulo... (No pulses aún)</span>}
            {neuroPhase === 'ready' && <span>¡PULSA AHORA!</span>}
            {neuroPhase === 'nogo' && <span>¡NO PULSES! (Estímulo Rojo Inhibitorio)</span>}
            {neuroPhase === 'result' && (
              <span>
                {neuroLastMs ? `${neuroLastMs} ms` : 'Inhibición correcta'} — Pulsa para siguiente estímulo
              </span>
            )}
          </button>
        ) : (
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-950 text-center space-y-5">
            {neuroPhase !== 'ready' ? (
              <button
                type="button"
                onClick={startNeuro}
                className="px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Iniciar Serie Stroop (Elige el COLOR de la tinta)
              </button>
            ) : (
              <>
                <p className="text-xs text-slate-400">Pulsa el botón correspondiente al COLOR de la tinta:</p>
                <p className="text-4xl font-extrabold tracking-widest" style={{ color: stroopInk.hex }}>
                  {stroopWord.name}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-lg mx-auto">
                  {STROOP_COLORS.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => handleStroopAnswer(c.name)}
                      className="py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white font-bold cursor-pointer"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10 font-mono">
          <div className="flex flex-wrap items-center gap-4">
            <span>Intentos: <strong>{neuroTrials.length}</strong></span>
            <span>Mejor: <strong className="text-emerald-500">{neuroTrials.length ? `${Math.min(...neuroTrials)} ms` : '--'}</strong></span>
            <span>Promedio: <strong className="text-sky-400">{avgMs ? `${avgMs} ms` : '--'}</strong></span>
            <span>Errores: <strong className="text-rose-500">{neuroErrors}</strong></span>
          </div>
          {neuroTrials.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onSaveLabRecord(
                  `Neuro-Deporte (${neuroMode}) — ${selectedAthlete.name}`,
                  `Mejor ${Math.min(...neuroTrials)} ms · Prom ${avgMs} ms · ${neuroErrors} errores`,
                  'Validado',
                  `${avgMs} ms`
                )
              }
              className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-sans font-semibold cursor-pointer"
            >
              Guardar Resultado Cognitivo
            </button>
          )}
        </div>
      </div>
    );
  }

  if (moduleId === 'termoregulacion_hidratacion') {
    const netFluidL = Math.max(0, hydPreKg - hydPostKg + hydIntakeL);
    const sweatRateLh = Number((netFluidL / Math.max(0.25, hydMin / 60)).toFixed(2));
    const dehydPct = Number((((hydPreKg - hydPostKg) / Math.max(30, hydPreKg)) * 100).toFixed(1));
    const rehydrationMl = Math.round(Math.max(0, hydPreKg - hydPostKg) * 1500);
    const wbgt = computeWbgtRisk(hydTemp, hydHum);

    return (
      <div className="space-y-4">
        <div
          style={{ '--neon-accent': '#C96846' } as React.CSSProperties}
          className={`p-5 ${surface} space-y-4 text-xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-amber-500" />
              <span>Termorregulación, Sudoración & Estrés Térmico WBGT — {selectedAthlete.name}</span>
            </h3>
            <button
              type="button"
              onClick={() =>
                onSaveLabRecord(
                  `Hidratación ${selectedAthlete.name} (${hydTemp}°C)`,
                  `Tasa ${sweatRateLh} L/h · Deshidr. ${dehydPct}% · Reponer ${rehydrationMl} ml · WBGT ${wbgt.level}`,
                  dehydPct > 2 || wbgt.level === 'Extremo' ? 'Alerta Hídrica' : 'Óptimo',
                  `${sweatRateLh} L/h`
                )
              }
              className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
            >
              Guardar Balance Hídrico
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            <label className="space-y-1">
              <span className="text-slate-500">Peso Pre (kg)</span>
              <input
                type="number"
                step="0.1"
                value={hydPreKg}
                onChange={(e) => setHydPreKg(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Peso Post (kg)</span>
              <input
                type="number"
                step="0.1"
                value={hydPostKg}
                onChange={(e) => setHydPostKg(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Ingesta (L)</span>
              <input
                type="number"
                step="0.1"
                value={hydIntakeL}
                onChange={(e) => setHydIntakeL(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Duración (min)</span>
              <input
                type="number"
                value={hydMin}
                onChange={(e) => setHydMin(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Temp. (°C)</span>
              <input
                type="number"
                value={hydTemp}
                onChange={(e) => setHydTemp(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500">Humedad (%)</span>
              <input
                type="number"
                value={hydHum}
                onChange={(e) => setHydHum(Number(e.target.value))}
                className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl border border-slate-200 dark:border-white/10 font-mono">
            <div>
              <span className="text-slate-500 block font-sans">Tasa Sudoración</span>
              <strong className="text-lg text-sky-400">{sweatRateLh} L/h</strong>
            </div>
            <div>
              <span className="text-slate-500 block font-sans">% Deshidratación</span>
              <strong className={`text-lg ${dehydPct > 2 ? 'text-rose-500' : 'text-emerald-500'}`}>
                {dehydPct}%
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block font-sans">Reposición 150%</span>
              <strong className="text-lg text-emerald-500">{rehydrationMl} ml</strong>
            </div>
            <div>
              <span className="text-slate-500 block font-sans">Riesgo Térmico WBGT</span>
              <strong
                className={`text-lg ${
                  wbgt.level === 'Extremo' || wbgt.level === 'Alto'
                    ? 'text-rose-500'
                    : wbgt.level === 'Moderado'
                    ? 'text-amber-500'
                    : 'text-emerald-500'
                }`}
              >
                {wbgt.heatIndexC}°C ({wbgt.level})
              </strong>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400 flex items-center gap-2">
            <Droplets className="w-4 h-4 shrink-0" />
            <span>{wbgt.breakProtocol}</span>
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'fisiologia_vo2_lactato') {
    const lt1 = stages.find((s) => s.lactato >= 2.0) ?? stages[1];
    const lt2 = stages.find((s) => s.lactato >= 4.0) ?? stages[stages.length - 1];
    const vo2Cooper = Number(((cooperM - 504.9) / 44.73).toFixed(1));
    const zones = [
      { z: 'Z1 Regenerativo', pct: '55–68% FCmáx', lpm: `${Math.round(hrMax * 0.55)}–${Math.round(hrMax * 0.68)} lpm` },
      { z: 'Z2 Aeróbico Base (LT1)', pct: '69–78% FCmáx', lpm: `${Math.round(hrMax * 0.69)}–${Math.round(hrMax * 0.78)} lpm` },
      { z: 'Z3 Tempo / Mixto', pct: '79–86% FCmáx', lpm: `${Math.round(hrMax * 0.79)}–${Math.round(hrMax * 0.86)} lpm` },
      { z: 'Z4 Umbral Anaeróbico (LT2)', pct: '87–93% FCmáx', lpm: `${Math.round(hrMax * 0.87)}–${Math.round(hrMax * 0.93)} lpm` },
      { z: 'Z5 VO2máx / Potencia', pct: '94–100% FCmáx', lpm: `${Math.round(hrMax * 0.94)}–${hrMax} lpm` },
    ];

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
            className={`lg:col-span-7 p-5 ${surface} space-y-3`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>Curva Lactato & Frecuencia Cardíaca — {selectedAthlete.name}</span>
              </h3>
              <span className="font-mono text-xs text-slate-500">
                LT1: {lt1.kmh} km/h ({lt1.fc} lpm) · LT2: {lt2.kmh} km/h ({lt2.fc} lpm)
              </span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stages}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                  <XAxis dataKey="kmh" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line yAxisId="left" type="monotone" dataKey="lactato" name="Lactato (mmol/L)" stroke="#2E8B6D" strokeWidth={2.5} />
                  <Line yAxisId="right" type="monotone" dataKey="fc" name="FC (lpm)" stroke="#3B7DDD" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-5 gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-xs">
              {stages.map((st, idx) => (
                <div key={st.kmh} className="p-2 rounded-xl border border-slate-200 dark:border-white/10 space-y-1">
                  <span className="font-mono text-[11px] text-slate-500 block">{st.kmh} km/h</span>
                  <input
                    type="number"
                    step="0.1"
                    value={st.lactato}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setStages((prev) => prev.map((x, i) => (i === idx ? { ...x, lactato: val } : x)));
                    }}
                    className={`w-full px-1.5 py-1 rounded border font-mono ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={st.fc}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setStages((prev) => prev.map((x, i) => (i === idx ? { ...x, fc: val } : x)));
                    }}
                    className={`w-full px-1.5 py-1 rounded border font-mono ${inputCls}`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`lg:col-span-5 p-5 ${surface} space-y-3 text-xs`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Zonas FC & Estimador VO2máx</h3>
              <button
                type="button"
                onClick={() =>
                  onSaveLabRecord(
                    `Fisiología VO2/Lactato — ${selectedAthlete.name}`,
                    `LT2 ${lt2.kmh} km/h (${lt2.fc} lpm) · VO2 est. ${vo2Cooper} ml/kg/min`,
                    'Validado',
                    `VO2 ${vo2Cooper}`
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
              >
                Guardar Lab
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-slate-500">FC Máx (lpm)</span>
                <input
                  type="number"
                  value={hrMax}
                  onChange={(e) => setHrMax(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-xl border font-mono ${inputCls}`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-500">Cooper 12 min (m)</span>
                <input
                  type="number"
                  value={cooperM}
                  onChange={(e) => setCooperM(Number(e.target.value))}
                  className={`w-full px-2.5 py-1.5 rounded-xl border font-mono ${inputCls}`}
                />
              </label>
            </div>
            <p className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 font-mono">
              VO2máx Estimado: <strong className="text-emerald-500">{vo2Cooper} ml/kg/min</strong>
            </p>
            <div className="space-y-1.5">
              {zones.map((z) => (
                <div
                  key={z.z}
                  className="flex items-center justify-between p-2 rounded-lg border border-slate-200 dark:border-white/10"
                >
                  <span className="font-semibold">{z.z}</span>
                  <span className="font-mono text-slate-500">{z.lpm}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'antropometria_isak') {
    const comp = computeIsakComposition(
      selectedAthlete.sex,
      isakTriceps,
      isakSubscap,
      isakSupra,
      isakAbdom,
      isakThigh,
      isakCalf
    );
    const skinfoldChart = [
      { pliegue: 'Tríceps', mm: isakTriceps },
      { pliegue: 'Subescap.', mm: isakSubscap },
      { pliegue: 'Supraesp.', mm: isakSupra },
      { pliegue: 'Abdom.', mm: isakAbdom },
      { pliegue: 'Muslo', mm: isakThigh },
      { pliegue: 'Pantorr.', mm: isakCalf },
    ];

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          className={`lg:col-span-6 p-5 ${surface} space-y-4 text-xs`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Flame className="w-4 h-4 text-emerald-500" />
              <span>Antropometría ISAK (6 Pliegues) — {selectedAthlete.name}</span>
            </h3>
            <button
              type="button"
              onClick={() =>
                onSaveIsak({
                  id: `isak_${Date.now()}`,
                  athleteId: selectedAthlete.id,
                  athleteName: selectedAthlete.name,
                  dateISO: todayISO,
                  weightKg: selectedAthlete.weightKg,
                  heightCm: selectedAthlete.heightCm,
                  tricepsMm: isakTriceps,
                  subscapularMm: isakSubscap,
                  supraspinalMm: isakSupra,
                  abdominalMm: isakAbdom,
                  thighMm: isakThigh,
                  calfMm: isakCalf,
                  ...comp,
                })
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Guardar ISAK</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              { label: 'Tríceps (mm)', val: isakTriceps, set: setIsakTriceps },
              { label: 'Subescapular (mm)', val: isakSubscap, set: setIsakSubscap },
              { label: 'Supraespinal (mm)', val: isakSupra, set: setIsakSupra },
              { label: 'Abdominal (mm)', val: isakAbdom, set: setIsakAbdom },
              { label: 'Muslo Anterior (mm)', val: isakThigh, set: setIsakThigh },
              { label: 'Pantorrilla (mm)', val: isakCalf, set: setIsakCalf },
            ].map((s) => (
              <label key={s.label} className="space-y-1">
                <span className="text-[11px] text-slate-500">{s.label}</span>
                <input
                  type="number"
                  step="0.1"
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 font-mono">
            <div>
              <span className="text-[10px] text-slate-500 block font-sans">Σ 6 Pliegues</span>
              <strong className="text-lg text-sky-400">{comp.sum6Mm} mm</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block font-sans">% Grasa</span>
              <strong className="text-lg text-emerald-500">{comp.bodyFatPct}%</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block font-sans">% Masa Muscular</span>
              <strong className="text-lg">{comp.muscleMassPct}%</strong>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 font-mono">Somatotipo: {comp.somatotype}</p>
        </div>

        <div
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className={`lg:col-span-6 p-5 ${surface} space-y-3`}
        >
          <h3 className="text-sm font-bold">Perfil de Pliegues Cutáneos (mm)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skinfoldChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
                <XAxis dataKey="pliegue" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="mm" name="Espesor (mm)" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 text-xs">
            {store.isakLogs.slice(0, 3).map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-white/10 font-mono"
              >
                <span className="font-sans font-semibold">{rec.athleteName} ({rec.dateISO})</span>
                <span className="text-emerald-500">
                  Σ6: {rec.sum6Mm}mm · {rec.bodyFatPct}% G · {rec.muscleMassPct}% M
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // perfil_fuerza_velocidad
  const dropPct = Math.round(((fvCmj0 - fvCmj40) / Math.max(1, fvCmj0)) * 100);
  const pMaxWkg = Number((fvCmj0 * 1.32 + 12).toFixed(1));
  const fvDiagnosis =
    dropPct > 42
      ? 'Déficit de Fuerza Máxima (priorizar cargas >80% 1RM)'
      : dropPct < 28
      ? 'Déficit de Velocidad Balística (priorizar saltos ligeros y pliometría)'
      : 'Perfil Fuerza-Velocidad Equilibrado';
  const fvChart = [
    { carga: '0% PC (0 kg)', cm: fvCmj0 },
    { carga: `+20% (${Math.round(fvMass * 0.2)} kg)`, cm: fvCmj20 },
    { carga: `+40% (${Math.round(fvMass * 0.4)} kg)`, cm: fvCmj40 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div
        style={{ '--neon-accent': '#C96846' } as React.CSSProperties}
        className={`lg:col-span-6 p-5 ${surface} space-y-4 text-xs`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Perfil Fuerza-Velocidad (CMJ Incremental) — {selectedAthlete.name}</span>
          </h3>
          <button
            type="button"
            onClick={() =>
              onSaveLabRecord(
                `Perfil F-V ${selectedAthlete.name}`,
                `${fvDiagnosis} · CMJ ${fvCmj0}/${fvCmj20}/${fvCmj40} cm · Pmax ${pMaxWkg} W/kg`,
                'Evaluado',
                `Caída ${dropPct}%`
              )
            }
            className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
          >
            Guardar Perfil F-V
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <label className="space-y-1">
            <span className="text-slate-500">Masa (kg)</span>
            <input
              type="number"
              step="0.1"
              value={fvMass}
              onChange={(e) => setFvMass(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500">CMJ 0% (cm)</span>
            <input
              type="number"
              value={fvCmj0}
              onChange={(e) => setFvCmj0(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500">CMJ +20% (cm)</span>
            <input
              type="number"
              value={fvCmj20}
              onChange={(e) => setFvCmj20(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500">CMJ +40% (cm)</span>
            <input
              type="number"
              value={fvCmj40}
              onChange={(e) => setFvCmj40(Number(e.target.value))}
              className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 font-mono">
          <div>
            <span className="text-[10px] text-slate-500 block font-sans">Caída Altura (0% vs +40%)</span>
            <strong className="text-xl text-amber-400">{dropPct}%</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block font-sans">Potencia Pico Estimada</span>
            <strong className="text-xl text-emerald-500">{pMaxWkg} W/kg</strong>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 flex items-center gap-2 font-medium">
          <Gauge className="w-4 h-4 shrink-0" />
          <span>{fvDiagnosis}</span>
        </div>
      </div>

      <div
        style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
        className={`lg:col-span-6 p-5 ${surface}`}
      >
        <h3 className="text-sm font-bold mb-3">Pendiente Carga-Altura de Salto</h3>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fvChart}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#232836' : '#e2e8f0'} />
              <XAxis dataKey="carga" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Bar dataKey="cm" name="Altura CMJ (cm)" fill="#C68A32" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
