import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  Sliders,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnaliticaStoreState } from '../../../lib/analiticaUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface Props {
  moduleId: 'estadisticas' | 'analitica_avanzada' | 'comparativa';
  store: AnaliticaStoreState;
  isDark: boolean;
}

export const AnaliticaInsightsTab: React.FC<Props> = ({ moduleId, store, isDark }) => {
  const { moduleItems, activeInstitution } = useSportPro();
  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400';

  // --- ESTADISTICAS STATE ---
  const [selectedCat, setSelectedCat] = useState<string>('Todas');
  const [searchTerm, setSearchTerm] = useState('');

  // --- ANALITICA AVANZADA STATE ---
  const [loadDeltaPct, setLoadDeltaPct] = useState<number>(0);

  // --- COMPARATIVA STATE ---
  const [periodAId, setPeriodAId] = useState<string>(store.historicalPeriods[0]?.id || '');
  const [periodBId, setPeriodBId] = useState<string>(
    store.historicalPeriods[store.historicalPeriods.length - 1]?.id || ''
  );

  const visibleSquads = useMemo(
    () =>
      selectedCat === 'Todas'
        ? store.squadMetrics
        : store.squadMetrics.filter((s) => s.category === selectedCat),
    [store.squadMetrics, selectedCat]
  );

  const visibleAthletes = useMemo(() => {
    return store.leaderboard.filter((a) => {
      const catOk = selectedCat === 'Todas' || a.category === selectedCat;
      const q = searchTerm.trim().toLowerCase();
      const qOk =
        !q || a.name.toLowerCase().includes(q) || a.position.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [store.leaderboard, selectedCat, searchTerm]);

  const liveAreaTotals = useMemo(() => {
    const instItems = moduleItems.filter(
      (i) => !i.deleted && i.institutionId === activeInstitution.id
    );
    const map: Record<string, number> = {};
    instItems.forEach((item) => {
      map[item.areaId] = (map[item.areaId] || 0) + 1;
    });
    return Object.entries(map).map(([area, registros]) => ({
      area: area.replace('area_', '').toUpperCase(),
      registros,
    }));
  }, [moduleItems, activeInstitution.id]);

  // ========== VIEW: ESTADÍSTICAS DEPORTIVAS ==========
  if (moduleId === 'estadisticas') {
    const avgAttendance = Math.round(
      visibleSquads.reduce((s, q) => s + q.attendancePct, 0) / Math.max(1, visibleSquads.length)
    );
    const avgReadiness = Math.round(
      visibleSquads.reduce((s, q) => s + q.readinessAvg, 0) / Math.max(1, visibleSquads.length)
    );
    const totalWins = visibleSquads.reduce((s, q) => s + q.wins, 0);
    const totalMatches = visibleSquads.reduce((s, q) => s + q.wins + q.draws + q.losses, 0);
    const winPct = totalMatches > 0 ? Math.round((totalWins / totalMatches) * 100) : 0;
    const totalGoalsFor = visibleSquads.reduce((s, q) => s + q.goalsFor, 0);
    const totalGoalsAgainst = visibleSquads.reduce((s, q) => s + q.goalsAgainst, 0);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex flex-wrap gap-1.5">
            {['Todas', ...store.squadMetrics.map((s) => s.category)].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedCat === cat
                    ? 'bg-violet-500 text-white'
                    : isDark
                    ? 'bg-white/5 text-slate-300'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar deportista o puesto..."
              className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Asistencia Colectiva"
            value={`${avgAttendance}%`}
            subtitle="Presentismo promedio del plantel"
            subtitleAccent
            accentColor="#2E8B6D"
            visualKey="asistencia campo"
            indexSeed={0}
            helpId="analitica_avanzada.kpi_asistencia"
            icon={<Activity className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Readiness Medio"
            value={`${avgReadiness}/100`}
            subtitle="Disponibilidad física global"
            subtitleAccent
            accentColor="#735EC2"
            visualKey="readiness gym fuerza"
            indexSeed={1}
            helpId="analitica_avanzada.kpi_readiness"
            icon={<TrendingUp className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Efectividad en Juego"
            value={`${winPct}%`}
            subtitle="Tasa de resultados positivos"
            subtitleAccent
            accentColor="#3B7DDD"
            visualKey="efectividad partido matchday"
            indexSeed={2}
            helpId="analitica_avanzada.kpi_efectividad"
            icon={<ArrowUpRight className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Balance Goles / Tantos"
            value={`+${totalGoalsFor} / -${totalGoalsAgainst}`}
            subtitle="Diferencia acumulada"
            subtitleAccent
            accentColor="#C83246"
            visualKey="balance gol fútbol"
            indexSeed={3}
            helpId="analitica_avanzada.kpi_balance"
            icon={<Sliders className="w-3.5 h-3.5" />}
          />
        </div>

        <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 ${surface} space-y-3`}>
          <h2 className="font-display text-sm font-bold">Rendimiento Colectivo por Categoría</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={visibleSquads}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#121722' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="attendancePct" name="Asistencia %" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="readinessAvg" name="Readiness" fill="#735EC2" radius={[4, 4, 0, 0]} />
                <Bar dataKey="offensiveEff" name="Efic. Ofensiva" fill="#5A9BE2" radius={[4, 4, 0, 0]} />
                <Bar dataKey="defensiveEff" name="Efic. Defensiva" fill="#C68A32" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 ${surface} space-y-3 overflow-x-auto`}>
          <h2 className="text-sm font-bold">Ranking Individual & Control de Carga</h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-500">
                <th className="py-2 pr-3">Deportista</th>
                <th className="py-2 pr-3">Categoría</th>
                <th className="py-2 pr-3">Puesto</th>
                <th className="py-2 pr-3 text-right">Minutos</th>
                <th className="py-2 pr-3 text-right">Asist.</th>
                <th className="py-2 pr-3 text-right">Wellness</th>
                <th className="py-2 pr-3 text-right">ACWR</th>
                <th className="py-2 pr-3 text-right">Rating</th>
                <th className="py-2 text-right">Semáforo</th>
              </tr>
            </thead>
            <tbody>
              {visibleAthletes.map((a) => (
                <tr key={a.id} className="border-b border-slate-100 dark:border-white/5">
                  <td className="py-2.5 pr-3 font-semibold">{a.name}</td>
                  <td className="py-2.5 pr-3 text-slate-400">{a.category}</td>
                  <td className="py-2.5 pr-3 text-slate-400">{a.position}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{a.minutesPlayed}'</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{a.attendancePct}%</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{a.wellnessScore}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{a.acwr.toFixed(2)}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-bold text-violet-400">
                    {a.matchRating.toFixed(1)}
                  </td>
                  <td className="py-2.5 text-right font-mono text-[11px]">
                    <span
                      className={
                        a.riskFlag === 'Óptimo'
                          ? 'text-emerald-400 font-semibold'
                          : a.riskFlag === 'Vigilar'
                          ? 'text-amber-400 font-semibold'
                          : 'text-rose-400 font-semibold'
                      }
                    >
                      {a.riskFlag}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ========== VIEW: ANALÍTICA AVANZADA ==========
  if (moduleId === 'analitica_avanzada') {
    const radarData = [
      { axis: 'Asistencia', primera: 92, juveniles: 94 },
      { axis: 'Readiness', primera: 84, juveniles: 87 },
      { axis: 'Ofensiva', primera: 79, juveniles: 82 },
      { axis: 'Defensiva', primera: 83, juveniles: 80 },
      { axis: 'Disponibilidad', primera: 91, juveniles: 95 },
    ];

    const simulatedSquads = store.squadMetrics.map((sq) => {
      const factor = 1 + loadDeltaPct / 100;
      const projAcwr = Number((sq.acwrAvg * factor).toFixed(2));
      const projReadiness = Math.max(
        45,
        Math.min(99, Math.round(sq.readinessAvg - loadDeltaPct * 0.45))
      );
      return {
        category: sq.category,
        rpe: Number((sq.rpeAvg * factor).toFixed(1)),
        acwrX50: Math.round(projAcwr * 50),
        readiness: projReadiness,
      };
    });

    return (
      <div className="space-y-5">
        <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 ${surface} space-y-3 print:hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-400" />
              <span>Simulador Predictivo de Carga Semanal (What-If)</span>
            </h2>
            <span className="text-xs font-mono font-bold text-violet-400 tabular-nums">
              Variación de volumen: {loadDeltaPct >= 0 ? `+${loadDeltaPct}%` : `${loadDeltaPct}%`}
            </span>
          </div>
          <input
            type="range"
            min={-25}
            max={25}
            step={5}
            value={loadDeltaPct}
            onChange={(e) => setLoadDeltaPct(Number(e.target.value))}
            className="w-full accent-violet-500 cursor-pointer"
          />
          <p className="text-[11px] text-slate-400">
            Ajusta el volumen proyectado de microciclo para observar el impacto estimado sobre el índice ACWR (escalado x50) y el Readiness promedio.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`lg:col-span-5 p-5 ${surface} space-y-2`}>
            <h3 className="text-sm font-bold">Radar Multidimensional (Primera vs Juveniles)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke={isDark ? '#334155' : '#cbd5e1'} />
                  <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <PolarRadiusAxis domain={[50, 100]} tick={false} />
                  <Radar name="Primera" dataKey="primera" stroke="#735EC2" fill="#735EC2" fillOpacity={0.35} />
                  <Radar name="Juveniles" dataKey="juveniles" stroke="#2E8B6D" fill="#2E8B6D" fillOpacity={0.25} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ '--neon-accent': '#C96846' } as React.CSSProperties} className={`lg:col-span-7 p-5 ${surface} space-y-2`}>
            <h3 className="text-sm font-bold">Cruce Carga Interna (ACWR x50) vs Readiness</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={simulatedSquads}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="readiness" name="Readiness Proyectado" fill="#735EC2" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="acwrX50" name="ACWR (x50)" stroke="#C68A32" strokeWidth={2.5} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {store.predictiveScenarios.map((sc) => {
            const scAccent =
              sc.severity === 'Alerta' ? '#C83246' : sc.severity === 'Atención' ? '#C96846' : '#2E8B6D';
            return (
            <div key={sc.id} style={{ '--neon-accent': scAccent } as React.CSSProperties} className={`p-4 ${surface} space-y-2`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-violet-400 font-semibold">{sc.area}</span>
                <span
                  className={`font-mono font-bold flex items-center gap-1 ${
                    sc.severity === 'Alerta'
                      ? 'text-rose-400'
                      : sc.severity === 'Atención'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {sc.severity === 'Estable' ? (
                    <Activity className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>{sc.severity} · {sc.confidencePct}% conf.</span>
                </span>
              </div>
              <p className="text-sm font-bold">{sc.indicator}</p>
              <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                <span>Actual: <strong>{sc.currentVal}</strong></span>
                <span>→</span>
                <span className="text-violet-400">Proyectado: <strong>{sc.projectedVal}</strong></span>
              </div>
              <p className="text-xs text-slate-400">{sc.recommendation}</p>
            </div>
          );
          })}
        </div>

        {liveAreaTotals.length > 0 && (
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 ${surface} space-y-2`}>
            <h3 className="text-sm font-bold">Pulso Vivo de Registros por Área ({activeInstitution.name})</h3>
            <div className="flex flex-wrap gap-3 text-xs font-mono">
              {liveAreaTotals.map((item) => (
                <div
                  key={item.area}
                  className={`px-3 py-2 rounded-xl border ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <span className="text-slate-400">{item.area}: </span>
                  <span className="font-bold text-violet-400 tabular-nums">{item.registros}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========== VIEW: COMPARATIVA HISTÓRICA ==========
  const periodA =
    store.historicalPeriods.find((p) => p.id === periodAId) || store.historicalPeriods[0];
  const periodB =
    store.historicalPeriods.find((p) => p.id === periodBId) ||
    store.historicalPeriods[store.historicalPeriods.length - 1];

  const comparisonRows =
    periodA && periodB
      ? [
          { label: 'Asistencia Promedio (%)', a: periodA.attendancePct, b: periodB.attendancePct, unit: '%', higherBetter: true },
          { label: 'Efectividad Competitiva (%)', a: periodA.winRatePct, b: periodB.winRatePct, unit: '%', higherBetter: true },
          { label: 'Readiness Promedio', a: periodA.readinessAvg, b: periodB.readinessAvg, unit: 'pts', higherBetter: true },
          { label: 'Socios / Deportistas Activos', a: periodA.activeMembers, b: periodB.activeMembers, unit: '', higherBetter: true },
          { label: 'Tasa de Lesiones (%)', a: periodA.injuryRatePct, b: periodB.injuryRatePct, unit: '%', higherBetter: false },
          { label: 'Retención de Cuotas (%)', a: periodA.revenueRetentionPct, b: periodB.revenueRetentionPct, unit: '%', higherBetter: true },
          { label: 'Horas de Entrenamiento', a: periodA.trainingHours, b: periodB.trainingHours, unit: 'hs', higherBetter: true },
        ]
      : [];

  return (
    <div className="space-y-5">
      <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-4 ${surface} grid grid-cols-1 md:grid-cols-2 gap-3 print:hidden`}>
        <div>
          <label className="text-[11px] font-mono text-slate-500 block mb-1">PERÍODO BASE (A)</label>
          <select
            value={periodA?.id || ''}
            onChange={(e) => setPeriodAId(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          >
            {store.historicalPeriods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.season})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-mono text-slate-500 block mb-1">PERÍODO COMPARADO (B)</label>
          <select
            value={periodB?.id || ''}
            onChange={(e) => setPeriodBId(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          >
            {store.historicalPeriods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.season})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 ${surface} space-y-3`}>
        <h2 className="text-sm font-bold flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-violet-400" />
          <span>Evolución Multitemporada (2024 → 2026)</span>
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={store.historicalPeriods}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#121722' : '#ffffff',
                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area type="monotone" dataKey="attendancePct" name="Asistencia %" stroke="#2E8B6D" fill="#2E8B6D" fillOpacity={0.18} />
              <Area type="monotone" dataKey="readinessAvg" name="Readiness" stroke="#735EC2" fill="#735EC2" fillOpacity={0.22} />
              <Area type="monotone" dataKey="winRatePct" name="Efectividad %" stroke="#5A9BE2" fill="#5A9BE2" fillOpacity={0.15} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 ${surface} overflow-x-auto`}>
        <h3 className="text-sm font-bold mb-3">
          Matriz Comparativa: {periodA?.label} vs {periodB?.label}
        </h3>
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-500">
              <th className="py-2 pr-3">Indicador</th>
              <th className="py-2 pr-3 text-right">{periodA?.label}</th>
              <th className="py-2 pr-3 text-right">{periodB?.label}</th>
              <th className="py-2 text-right">Variación</th>
            </tr>
          </thead>
          <tbody>
            {comparisonRows.map((row) => {
              const delta = Number((row.b - row.a).toFixed(1));
              const favorable = row.higherBetter ? delta >= 0 : delta <= 0;
              return (
                <tr key={row.label} className="border-b border-slate-100 dark:border-white/5">
                  <td className="py-2.5 pr-3 font-medium">{row.label}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-400">
                    {row.a}{row.unit}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-bold">
                    {row.b}{row.unit}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-bold">
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        favorable ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {delta >= 0 ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {delta >= 0 ? `+${delta}` : delta}
                        {row.unit}
                      </span>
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
};
