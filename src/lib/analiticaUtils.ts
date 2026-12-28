export interface SquadPerformanceMetric {
  id: string;
  category: string;
  athletesCount: number;
  attendancePct: number;
  readinessAvg: number;
  rpeAvg: number;
  acwrAvg: number;
  offensiveEff: number;
  defensiveEff: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
}

export interface AthleteLeaderboardRow {
  id: string;
  name: string;
  category: string;
  position: string;
  minutesPlayed: number;
  attendancePct: number;
  wellnessScore: number;
  acwr: number;
  matchRating: number;
  riskFlag: 'Óptimo' | 'Vigilar' | 'Riesgo Carga';
}

export interface HistoricalComparisonPeriod {
  id: string;
  label: string;
  season: string;
  attendancePct: number;
  winRatePct: number;
  readinessAvg: number;
  activeMembers: number;
  injuryRatePct: number;
  revenueRetentionPct: number;
  trainingHours: number;
}

export interface PredictiveRiskScenario {
  id: string;
  area: string;
  indicator: string;
  currentVal: number;
  projectedVal: number;
  confidencePct: number;
  severity: 'Estable' | 'Atención' | 'Alerta';
  recommendation: string;
}

export interface ExecutiveReportSnapshot {
  id: string;
  code: string;
  title: string;
  scope: string;
  generatedAt: string;
  author: string;
  sectionsCount: number;
  kpisSummary: string;
}

export interface AnaliticaStoreState {
  squadMetrics: SquadPerformanceMetric[];
  leaderboard: AthleteLeaderboardRow[];
  historicalPeriods: HistoricalComparisonPeriod[];
  predictiveScenarios: PredictiveRiskScenario[];
  savedReports: ExecutiveReportSnapshot[];
}

export function buildSeedAnaliticaStore(_institutionId: string): AnaliticaStoreState {
  return {
    squadMetrics: [],
    leaderboard: [],
    historicalPeriods: [],
    predictiveScenarios: [],
    savedReports: [],
  };
}

export function exportAnaliticaCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean)[][]
) {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const content = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
