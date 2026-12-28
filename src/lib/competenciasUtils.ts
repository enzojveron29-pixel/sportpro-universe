import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MatchSheet } from './partidosUtils';

export type CompetitionFormat =
  | 'Liga Todos contra Todos'
  | 'Ida y Vuelta'
  | 'Zonas + Playoffs'
  | 'Copa Eliminatoria'
  | 'Torneo Relámpago'
  | 'Ranking / Circuito por Puntos';

export type CompetitionStatus = 'Inscripción' | 'En Curso' | 'Playoffs' | 'Finalizada';

export interface DisciplineCompPreset {
  name: string;
  scoreLabel: string;
  gfLabel: string;
  gcLabel: string;
  scorersTitle: string;
  goalEventLabel: string;
  assistEventLabel: string;
  yellowLabel: string;
  redLabel: string;
  defaultPointsWin: number;
  defaultPointsDraw: number;
  defaultPointsLoss: number;
  defaultYellowLimit: number;
  suggestedCategories: string[];
}

export const DISCIPLINE_COMP_PRESETS: Record<string, DisciplineCompPreset> = {
  Fútbol: {
    name: 'Fútbol',
    scoreLabel: 'Goles',
    gfLabel: 'GF',
    gcLabel: 'GC',
    scorersTitle: 'Tabla de Goleadores y Asistencias',
    goalEventLabel: 'Gol',
    assistEventLabel: 'Asistencia',
    yellowLabel: 'Tarjeta Amarilla',
    redLabel: 'Tarjeta Roja Directa',
    defaultPointsWin: 3,
    defaultPointsDraw: 1,
    defaultPointsLoss: 0,
    defaultYellowLimit: 5,
    suggestedCategories: ['Primera División', 'Reserva', 'Sub-20', 'Sub-17', 'Sub-15', 'Femenino', 'Veteranos'],
  },
  Futsal: {
    name: 'Futsal',
    scoreLabel: 'Goles',
    gfLabel: 'GF',
    gcLabel: 'GC',
    scorersTitle: 'Tabla de Goleadores y Asistencias',
    goalEventLabel: 'Gol',
    assistEventLabel: 'Asistencia',
    yellowLabel: 'Tarjeta Amarilla',
    redLabel: 'Tarjeta Roja',
    defaultPointsWin: 3,
    defaultPointsDraw: 1,
    defaultPointsLoss: 0,
    defaultYellowLimit: 4,
    suggestedCategories: ['Primera A', 'Reserva', 'Juveniles', 'Femenino', 'Promocional'],
  },
  Básquetbol: {
    name: 'Básquetbol',
    scoreLabel: 'Puntos',
    gfLabel: 'PF',
    gcLabel: 'PC',
    scorersTitle: 'Máximos Anotadores y Asistencias',
    goalEventLabel: 'Conversión / Puntos',
    assistEventLabel: 'Asistencia',
    yellowLabel: 'Falta Técnica / Antideportiva',
    redLabel: 'Descalificación (Falta)',
    defaultPointsWin: 2,
    defaultPointsDraw: 0,
    defaultPointsLoss: 1,
    defaultYellowLimit: 3,
    suggestedCategories: ['Primera División', 'U21 / Desarrollo', 'U19', 'U17', 'U15', 'Femenino'],
  },
  Vóleibol: {
    name: 'Vóleibol',
    scoreLabel: 'Sets',
    gfLabel: 'SF',
    gcLabel: 'SC',
    scorersTitle: 'Líderes de Puntos y Saques',
    goalEventLabel: 'Set Ganado / Punto Clave',
    assistEventLabel: 'Armado / Asistencia',
    yellowLabel: 'Tarjeta Amarilla (Warning)',
    redLabel: 'Tarjeta Roja / Expulsión',
    defaultPointsWin: 3,
    defaultPointsDraw: 0,
    defaultPointsLoss: 0,
    defaultYellowLimit: 3,
    suggestedCategories: ['División de Honor', 'Primera', 'Sub-18', 'Sub-16', 'Sub-14', 'Maxivóley'],
  },
  Hockey: {
    name: 'Hockey',
    scoreLabel: 'Goles',
    gfLabel: 'GF',
    gcLabel: 'GC',
    scorersTitle: 'Goleadoras/es y Asistencias',
    goalEventLabel: 'Gol',
    assistEventLabel: 'Asistencia',
    yellowLabel: 'Tarjeta Verde / Amarilla',
    redLabel: 'Tarjeta Roja',
    defaultPointsWin: 3,
    defaultPointsDraw: 1,
    defaultPointsLoss: 0,
    defaultYellowLimit: 4,
    suggestedCategories: ['Plantel Superior', 'Intermedia', '5ta División', '6ta División', '7ma División', 'Caballeros'],
  },
  Rugby: {
    name: 'Rugby',
    scoreLabel: 'Puntos',
    gfLabel: 'PF',
    gcLabel: 'PC',
    scorersTitle: 'Trimen / Goleadores y Asistencias',
    goalEventLabel: 'Try / Conversión / Penal',
    assistEventLabel: 'Asistencia de Try',
    yellowLabel: 'Amarilla (Sin Bin 10m)',
    redLabel: 'Tarjeta Roja',
    defaultPointsWin: 4,
    defaultPointsDraw: 2,
    defaultPointsLoss: 0,
    defaultYellowLimit: 3,
    suggestedCategories: ['Plantel Superior', 'Intermedia', 'Pre-Intermedia', 'M19', 'M17', 'M15'],
  },
  Handball: {
    name: 'Handball',
    scoreLabel: 'Goles',
    gfLabel: 'GF',
    gcLabel: 'GC',
    scorersTitle: 'Tabla de Goleadores',
    goalEventLabel: 'Gol',
    assistEventLabel: 'Asistencia',
    yellowLabel: 'Amonestación / 2 min',
    redLabel: 'Descalificación (Roja)',
    defaultPointsWin: 2,
    defaultPointsDraw: 1,
    defaultPointsLoss: 0,
    defaultYellowLimit: 4,
    suggestedCategories: ['Liga de Honor', 'Primera', 'Juniors', 'Juveniles', 'Cadetes'],
  },
  Tenis: {
    name: 'Tenis',
    scoreLabel: 'Sets',
    gfLabel: 'SF',
    gcLabel: 'SC',
    scorersTitle: 'Rendimiento de Jugadores / Parejas',
    goalEventLabel: 'Set Ganado',
    assistEventLabel: 'Ace / Winner Clave',
    yellowLabel: 'Warning / Code Violation',
    redLabel: 'Default / Descalificación',
    defaultPointsWin: 2,
    defaultPointsDraw: 0,
    defaultPointsLoss: 0,
    defaultYellowLimit: 3,
    suggestedCategories: ['Primera Libre', 'Intermedia A', '2da Categoría', '3ra Categoría', 'Sub-16', 'Dobles Mixto'],
  },
  Pádel: {
    name: 'Pádel',
    scoreLabel: 'Sets',
    gfLabel: 'SF',
    gcLabel: 'SC',
    scorersTitle: 'Ranking de Parejas y Jugadores',
    goalEventLabel: 'Set Ganado',
    assistEventLabel: 'Punto Decisivo',
    yellowLabel: 'Warning Conducta',
    redLabel: 'Descalificación',
    defaultPointsWin: 2,
    defaultPointsDraw: 0,
    defaultPointsLoss: 0,
    defaultYellowLimit: 3,
    suggestedCategories: ['1ra / Open', '3ra Categoría', '4ta Categoría', '5ta Categoría', '6ta Categoría', 'Suma 10', 'Mixto'],
  },
  Natación: {
    name: 'Natación',
    scoreLabel: 'Puntos',
    gfLabel: 'PF',
    gcLabel: 'PC',
    scorersTitle: 'Ranking de Nadadores y Podios',
    goalEventLabel: 'Podio / Marca Oficial',
    assistEventLabel: 'Relevo / Posta',
    yellowLabel: 'Advertencia Reglamentaria',
    redLabel: 'Descalificación de Prueba',
    defaultPointsWin: 9,
    defaultPointsDraw: 0,
    defaultPointsLoss: 0,
    defaultYellowLimit: 2,
    suggestedCategories: ['Federados Mayores', 'Juveniles', 'Cadetes', 'Infantiles', 'Promocional', 'Máster'],
  },
  Atletismo: {
    name: 'Atletismo',
    scoreLabel: 'Puntos',
    gfLabel: 'PF',
    gcLabel: 'PC',
    scorersTitle: 'Ranking de Atletas y Podios',
    goalEventLabel: 'Podio / Marca',
    assistEventLabel: 'Posta / Relevo',
    yellowLabel: 'Tarjeta Amarilla (Salida Falsa)',
    redLabel: 'Tarjeta Roja (Descalificación)',
    defaultPointsWin: 10,
    defaultPointsDraw: 0,
    defaultPointsLoss: 0,
    defaultYellowLimit: 2,
    suggestedCategories: ['Mayores', 'U23', 'U20', 'U18', 'U16', 'Máster'],
  },
};

export const COMPETITION_TYPE_PRESETS: Record<
  CompetitionFormat,
  {
    description: string;
    defaultQualifySpots: number;
    defaultRelegationSpots: number;
  }
> = {
  'Liga Todos contra Todos': {
    description: 'Una rueda completa todos contra todos por tabla general acumulada.',
    defaultQualifySpots: 4,
    defaultRelegationSpots: 2,
  },
  'Ida y Vuelta': {
    description: 'Doble rueda completa con partidos de local y visitante.',
    defaultQualifySpots: 4,
    defaultRelegationSpots: 2,
  },
  'Zonas + Playoffs': {
    description: 'Fase inicial en Zona A y Zona B con clasificación a semifinales.',
    defaultQualifySpots: 2,
    defaultRelegationSpots: 0,
  },
  'Copa Eliminatoria': {
    description: 'Eliminación directa por llaves hasta la gran final.',
    defaultQualifySpots: 2,
    defaultRelegationSpots: 0,
  },
  'Torneo Relámpago': {
    description: 'Formato compacto en jornada única o fin de semana con cruces continuos.',
    defaultQualifySpots: 2,
    defaultRelegationSpots: 0,
  },
  'Ranking / Circuito por Puntos': {
    description: 'Suma de puntos por etapas, fechas o podios para tabla anual acumulativa.',
    defaultQualifySpots: 3,
    defaultRelegationSpots: 0,
  },
};

export function getDisciplinePreset(disciplineName?: string): DisciplineCompPreset {
  if (!disciplineName) return DISCIPLINE_COMP_PRESETS['Fútbol'];
  const norm = disciplineName.trim().toLowerCase();
  const exact = Object.entries(DISCIPLINE_COMP_PRESETS).find(
    ([key]) => key.toLowerCase() === norm
  );
  if (exact) return exact[1];
  if (norm.includes('futsal') || norm.includes('sala')) return DISCIPLINE_COMP_PRESETS['Futsal'];
  if (norm.includes('basquet') || norm.includes('básquet')) return DISCIPLINE_COMP_PRESETS['Básquetbol'];
  if (norm.includes('voley') || norm.includes('vóley')) return DISCIPLINE_COMP_PRESETS['Vóleibol'];
  if (norm.includes('hockey')) return DISCIPLINE_COMP_PRESETS['Hockey'];
  if (norm.includes('rugby')) return DISCIPLINE_COMP_PRESETS['Rugby'];
  if (norm.includes('handball') || norm.includes('balonmano')) return DISCIPLINE_COMP_PRESETS['Handball'];
  if (norm.includes('tenis')) return DISCIPLINE_COMP_PRESETS['Tenis'];
  if (norm.includes('padel') || norm.includes('pádel')) return DISCIPLINE_COMP_PRESETS['Pádel'];
  if (norm.includes('nata')) return DISCIPLINE_COMP_PRESETS['Natación'];
  if (norm.includes('atle')) return DISCIPLINE_COMP_PRESETS['Atletismo'];
  return {
    ...DISCIPLINE_COMP_PRESETS['Fútbol'],
    name: disciplineName,
  };
}

export type MatchStatus = 'Programado' | 'En Vivo' | 'Finalizado';

export type CompEventType = 'gol' | 'asistencia' | 'amarilla' | 'roja' | 'doble_amarilla';

export interface CompPlayer {
  id: string;
  name: string;
  shirtNumber: number;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
}

export interface CompTeam {
  id: string;
  name: string;
  shortCode: string;
  color: string;
  discipline?: string;
  category: string;
  stadium: string;
  coach: string;
  competitionIds: string[];
  zoneByComp?: Record<string, 'A' | 'B'>;
  pointAdjustmentByComp?: Record<string, number>;
  players: CompPlayer[];
  isOwnClub?: boolean;
}

export interface CompMatchEvent {
  id: string;
  teamId: string;
  playerId?: string;
  playerName: string;
  type: CompEventType;
  minute: number;
  isPenalty?: boolean;
  isOwnGoal?: boolean;
  assistPlayerName?: string;
  note?: string;
}

export interface CompMatch {
  id: string;
  competitionId: string;
  round: number;
  roundLabel?: string;
  zone?: 'A' | 'B' | 'Playoffs';
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  dateStr: string;
  timeStr: string;
  stadium: string;
  referee: string;
  events: CompMatchEvent[];
  linkedMatchSheetId?: string;
}

export interface CompKnockoutTie {
  id: string;
  stage: 'Cuartos' | 'Semifinal' | 'Final';
  slotIndex: number;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore: number | null;
  awayScore: number | null;
  winnerTeamId?: string | null;
}

export interface CompetitionRules {
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  yellowSuspensionLimit: number;
  directRedMatches: number;
  qualifySpots: number;
  relegationSpots: number;
}

export interface CompetitionRecord {
  id: string;
  institutionId: string;
  name: string;
  discipline: string;
  sportId?: string;
  season: string;
  category: string;
  categories?: string[];
  organizer: string;
  format: CompetitionFormat;
  status: CompetitionStatus;
  rules: CompetitionRules;
  knockoutTies: CompKnockoutTie[];
  linkedModuleItemId?: string;
  updatedAt: string;
}

export interface CompStandingRow {
  pos: number;
  teamId: string;
  teamName: string;
  shortCode: string;
  color: string;
  isOwnClub?: boolean;
  zone?: 'A' | 'B';
  pj: number;
  g: number;
  e: number;
  p: number;
  gf: number;
  gc: number;
  dg: number;
  yellowCards: number;
  redCards: number;
  fairPlayScore: number;
  adjustmentPts: number;
  pts: number;
  form: Array<'W' | 'D' | 'L'>;
}

export interface CompPlayerStatRow {
  key: string;
  playerName: string;
  teamId: string;
  teamName: string;
  teamColor: string;
  shortCode: string;
  matchesPlayed: number;
  goals: number;
  penalties: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  fairPlayPoints: number;
  suspensionStatus: 'Habilitado' | 'Al Límite' | 'Suspendido';
  suspensionDetail: string;
}

export interface CompetenciasStore {
  competitions: CompetitionRecord[];
  teams: CompTeam[];
  matches: CompMatch[];
}

const STORAGE_PREFIX = 'sp_competencias_store_v1_';

export const TEAM_COLOR_PALETTE = [
  '#C83246',
  '#3B7DDD',
  '#2E8B6D',
  '#C68A32',
  '#735EC2',
  '#2B8499',
  '#B63A4E',
  '#6E5DC6',
];

export function makeShortCode(name: string): string {
  const clean = name
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (clean.length === 0) return 'EQP';
  if (clean.length === 1) return clean[0].slice(0, 3).toUpperCase();
  return clean
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .padEnd(3, clean[0][1]?.toUpperCase() || 'X')
    .slice(0, 3);
}

function buildEmptyCompetenciasStore(): CompetenciasStore {
  return { competitions: [], teams: [], matches: [] };
}

export function loadCompetenciasStore(
  institutionId: string,
  _clubName: string,
  registryDisciplines?: Array<{ id: string; name: string }>,
  _registryCategories?: Array<{ id: string; disciplineId: string; name: string }>
): CompetenciasStore {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as CompetenciasStore;
      if (parsed && Array.isArray(parsed.competitions)) {
        const fallbackDisc = registryDisciplines?.[0]?.name || 'General';
        return {
          competitions: parsed.competitions.map((c) => ({
            ...c,
            discipline: c.discipline || fallbackDisc,
            categories: c.categories && c.categories.length > 0 ? c.categories : [c.category || 'General'],
          })),
          teams: (parsed.teams || []).map((t) => ({
            ...t,
            discipline: t.discipline || fallbackDisc,
          })),
          matches: Array.isArray(parsed.matches) ? parsed.matches : [],
        };
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return buildEmptyCompetenciasStore();
}

export function saveCompetenciasStore(institutionId: string, store: CompetenciasStore): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(store));
  } catch {
    // ignore storage quota failure
  }
}

export function generateAutoFixtureForCompetition(
  competition: CompetitionRecord,
  enrolledTeams: CompTeam[],
  startRound = 1
): CompMatch[] {
  if (enrolledTeams.length < 2) return [];
  const teams = [...enrolledTeams];

  if (competition.format === 'Copa Eliminatoria') {
    const pairs: CompMatch[] = [];
    for (let i = 0; i < teams.length - 1; i += 2) {
      const home = teams[i];
      const away = teams[i + 1];
      const d = new Date(Date.now() + (i + 2) * 86400000).toISOString().slice(0, 10);
      pairs.push({
        id: `m_auto_${Date.now()}_${i}`,
        competitionId: competition.id,
        round: startRound,
        roundLabel: `Llave ${Math.floor(i / 2) + 1}`,
        homeTeamId: home.id,
        awayTeamId: away.id,
        homeScore: null,
        awayScore: null,
        status: 'Programado',
        dateStr: d,
        timeStr: '18:00',
        stadium: home.stadium || 'Sede Oficial',
        referee: 'Por designar',
        events: [],
      });
    }
    return pairs;
  }

  // Round-Robin (Circle method)
  const list: Array<CompTeam | null> = [...teams];
  if (list.length % 2 === 1) list.push(null); // Bye slot
  const n = list.length;
  const rounds = n - 1;
  const half = n / 2;
  const generated: CompMatch[] = [];

  const rotating = list.slice(1);
  for (let r = 0; r < rounds; r++) {
    const roundArr = [list[0], ...rotating];
    const d = new Date(Date.now() + (r + 1) * 7 * 86400000).toISOString().slice(0, 10);
    for (let i = 0; i < half; i++) {
      const tA = roundArr[i];
      const tB = roundArr[n - 1 - i];
      if (!tA || !tB) continue;
      const home = r % 2 === 0 ? tA : tB;
      const away = r % 2 === 0 ? tB : tA;
      const isLightning = competition.format === 'Torneo Relámpago';
      const isCircuit = competition.format === 'Ranking / Circuito por Puntos';
      const matchDate = isLightning
        ? new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
        : d;
      const matchTime = isLightning
        ? `${String(9 + Math.floor((r * half + i) / 2)).padStart(2, '0')}:${(r * half + i) % 2 === 0 ? '00' : '30'}`
        : i % 2 === 0
        ? '16:30'
        : '19:00';
      generated.push({
        id: `m_rr_${competition.id}_${startRound + r}_${i}_${Date.now()}`,
        competitionId: competition.id,
        round: startRound + r,
        roundLabel: isCircuit ? `Etapa ${startRound + r}` : isLightning ? `Ronda ${startRound + r}` : `Fecha ${startRound + r}`,
        zone: competition.format === 'Zonas + Playoffs' ? (home.zoneByComp?.[competition.id] || 'A') : undefined,
        homeTeamId: home.id,
        awayTeamId: away.id,
        homeScore: null,
        awayScore: null,
        status: 'Programado',
        dateStr: matchDate,
        timeStr: matchTime,
        stadium: home.stadium || 'Estadio Oficial',
        referee: 'Por designar',
        events: [],
      });
    }
    const last = rotating.pop();
    if (last !== undefined) rotating.unshift(last);
  }

  if (competition.format === 'Ida y Vuelta') {
    const returnLegs: CompMatch[] = generated.map((m, idx) => {
      const d = new Date(Date.now() + (rounds + m.round) * 7 * 86400000).toISOString().slice(0, 10);
      const newHome = enrolledTeams.find((t) => t.id === m.awayTeamId);
      return {
        ...m,
        id: `m_rr2_${competition.id}_${m.round + rounds}_${idx}_${Date.now()}`,
        round: m.round + rounds,
        roundLabel: `Fecha ${m.round + rounds} (Vuelta)`,
        homeTeamId: m.awayTeamId,
        awayTeamId: m.homeTeamId,
        dateStr: d,
        stadium: newHome?.stadium || 'Estadio Oficial',
      };
    });
    return [...generated, ...returnLegs];
  }

  return generated;
}

export function computeStandings(
  competition: CompetitionRecord,
  enrolledTeams: CompTeam[],
  matches: CompMatch[],
  venueFilter: 'all' | 'home' | 'away' = 'all',
  zoneFilter: 'all' | 'A' | 'B' = 'all'
): CompStandingRow[] {
  const map = new Map<string, CompStandingRow>();

  enrolledTeams.forEach((team) => {
    const teamZone = team.zoneByComp?.[competition.id];
    if (zoneFilter !== 'all' && teamZone !== zoneFilter) return;
    const adj = team.pointAdjustmentByComp?.[competition.id] ?? 0;
    map.set(team.id, {
      pos: 0,
      teamId: team.id,
      teamName: team.name,
      shortCode: team.shortCode,
      color: team.color,
      isOwnClub: team.isOwnClub,
      zone: teamZone,
      pj: 0,
      g: 0,
      e: 0,
      p: 0,
      gf: 0,
      gc: 0,
      dg: 0,
      yellowCards: 0,
      redCards: 0,
      fairPlayScore: 0,
      adjustmentPts: adj,
      pts: adj,
      form: [],
    });
  });

  const sortedMatches = [...matches]
    .filter((m) => m.competitionId === competition.id)
    .sort((a, b) => a.round - b.round || a.dateStr.localeCompare(b.dateStr));

  sortedMatches.forEach((m) => {
    const hRow = map.get(m.homeTeamId);
    const aRow = map.get(m.awayTeamId);

    // Count disciplinary cards from ALL matches (even En Vivo!)
    m.events.forEach((ev) => {
      const targetRow = map.get(ev.teamId);
      if (!targetRow) return;
      if (ev.type === 'amarilla') {
        targetRow.yellowCards += 1;
        targetRow.fairPlayScore += 1;
      } else if (ev.type === 'roja') {
        targetRow.redCards += 1;
        targetRow.fairPlayScore += 3;
      } else if (ev.type === 'doble_amarilla') {
        targetRow.yellowCards += 2;
        targetRow.redCards += 1;
        targetRow.fairPlayScore += 4;
      }
    });

    const hasResult =
      (m.status === 'Finalizado' || m.status === 'En Vivo') &&
      m.homeScore !== null &&
      m.awayScore !== null;
    if (!hasResult) return;

    const hs = Number(m.homeScore);
    const as = Number(m.awayScore);
    if (Number.isNaN(hs) || Number.isNaN(as)) return;

    if (hRow && (venueFilter === 'all' || venueFilter === 'home')) {
      hRow.pj += 1;
      hRow.gf += hs;
      hRow.gc += as;
      if (hs > as) {
        hRow.g += 1;
        hRow.pts += competition.rules.pointsWin;
        hRow.form.push('W');
      } else if (hs < as) {
        hRow.p += 1;
        hRow.pts += competition.rules.pointsLoss;
        hRow.form.push('L');
      } else {
        hRow.e += 1;
        hRow.pts += competition.rules.pointsDraw;
        hRow.form.push('D');
      }
    }

    if (aRow && (venueFilter === 'all' || venueFilter === 'away')) {
      aRow.pj += 1;
      aRow.gf += as;
      aRow.gc += hs;
      if (as > hs) {
        aRow.g += 1;
        aRow.pts += competition.rules.pointsWin;
        aRow.form.push('W');
      } else if (as < hs) {
        aRow.p += 1;
        aRow.pts += competition.rules.pointsLoss;
        aRow.form.push('L');
      } else {
        aRow.e += 1;
        aRow.pts += competition.rules.pointsDraw;
        aRow.form.push('D');
      }
    }
  });

  return Array.from(map.values())
    .map((r) => ({
      ...r,
      dg: r.gf - r.gc,
      form: r.form.slice(-5),
    }))
    .sort(
      (a, b) =>
        b.pts - a.pts ||
        b.dg - a.dg ||
        b.gf - a.gf ||
        a.fairPlayScore - b.fairPlayScore ||
        a.teamName.localeCompare(b.teamName)
    )
    .map((r, idx) => ({ ...r, pos: idx + 1 }));
}

export function computePlayerStats(
  competition: CompetitionRecord,
  enrolledTeams: CompTeam[],
  matches: CompMatch[]
): CompPlayerStatRow[] {
  const teamMap = new Map(enrolledTeams.map((t) => [t.id, t]));
  const statMap = new Map<string, CompPlayerStatRow>();
  const teamMatchesPlayed = new Map<string, number>();

  const compMatches = matches.filter((m) => m.competitionId === competition.id);
  compMatches.forEach((m) => {
    if (m.status !== 'Finalizado' && m.status !== 'En Vivo') return;
    if (m.homeScore === null || m.awayScore === null) return;
    teamMatchesPlayed.set(m.homeTeamId, (teamMatchesPlayed.get(m.homeTeamId) || 0) + 1);
    teamMatchesPlayed.set(m.awayTeamId, (teamMatchesPlayed.get(m.awayTeamId) || 0) + 1);
  });

  const ensurePlayer = (teamId: string, rawName: string): CompPlayerStatRow | null => {
    const clean = rawName.trim();
    if (!clean) return null;
    const team = teamMap.get(teamId);
    if (!team) return null;
    const key = `${teamId}::${clean.toLowerCase()}`;
    if (!statMap.has(key)) {
      statMap.set(key, {
        key,
        playerName: clean,
        teamId,
        teamName: team.name,
        teamColor: team.color,
        shortCode: team.shortCode,
        matchesPlayed: teamMatchesPlayed.get(teamId) || 0,
        goals: 0,
        penalties: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        fairPlayPoints: 0,
        suspensionStatus: 'Habilitado',
        suspensionDetail: 'Sin sanciones pendientes',
      });
    }
    return statMap.get(key)!;
  };

  // Seed roster players so they appear if searched/inspected, or keep active stat rows
  compMatches.forEach((m) => {
    m.events.forEach((ev) => {
      if (ev.type === 'gol') {
        if (!ev.isOwnGoal) {
          const scorer = ensurePlayer(ev.teamId, ev.playerName);
          if (scorer) {
            scorer.goals += 1;
            if (ev.isPenalty) scorer.penalties += 1;
          }
        }
        if (ev.assistPlayerName) {
          const assister = ensurePlayer(ev.teamId, ev.assistPlayerName);
          if (assister) assister.assists += 1;
        }
      } else if (ev.type === 'asistencia') {
        const assister = ensurePlayer(ev.teamId, ev.playerName);
        if (assister) assister.assists += 1;
      } else if (ev.type === 'amarilla') {
        const booked = ensurePlayer(ev.teamId, ev.playerName);
        if (booked) {
          booked.yellowCards += 1;
          booked.fairPlayPoints += 1;
        }
      } else if (ev.type === 'roja') {
        const sentOff = ensurePlayer(ev.teamId, ev.playerName);
        if (sentOff) {
          sentOff.redCards += 1;
          sentOff.fairPlayPoints += 3;
        }
      } else if (ev.type === 'doble_amarilla') {
        const booked = ensurePlayer(ev.teamId, ev.playerName);
        if (booked) {
          booked.yellowCards += 2;
          booked.redCards += 1;
          booked.fairPlayPoints += 4;
        }
      }
    });
  });

  const limit = Math.max(1, competition.rules.yellowSuspensionLimit);
  return Array.from(statMap.values()).map((row) => {
    const modYellows = row.yellowCards % limit;
    const hitYellowSuspension = row.yellowCards > 0 && modYellows === 0;
    const oneAway = row.yellowCards > 0 && modYellows === limit - 1;
    let suspensionStatus: CompPlayerStatRow['suspensionStatus'] = 'Habilitado';
    let suspensionDetail = 'Habilitado para la próxima fecha';

    if (row.redCards > 0) {
      suspensionStatus = 'Suspendido';
      suspensionDetail = `${row.redCards} roja(s) · Cumple ${competition.rules.directRedMatches} fecha(s)`;
    } else if (hitYellowSuspension) {
      suspensionStatus = 'Suspendido';
      suspensionDetail = `Alcanzó ${row.yellowCards}/${limit} amarillas acumuladas`;
    } else if (oneAway) {
      suspensionStatus = 'Al Límite';
      suspensionDetail = `${row.yellowCards} amarillas (a 1 de suspensión)`;
    }

    return {
      ...row,
      suspensionStatus,
      suspensionDetail,
    };
  });
}

export function computePointsProgression(
  competition: CompetitionRecord,
  standings: CompStandingRow[],
  matches: CompMatch[]
): Array<Record<string, string | number>> {
  const topTeams = standings.slice(0, 5);
  const compMatches = matches.filter(
    (m) =>
      m.competitionId === competition.id &&
      (m.status === 'Finalizado' || m.status === 'En Vivo') &&
      m.homeScore !== null &&
      m.awayScore !== null
  );
  if (compMatches.length === 0 || topTeams.length === 0) return [];

  const maxRound = Math.max(...compMatches.map((m) => m.round));
  const cumPts = new Map<string, number>();
  topTeams.forEach((t) => cumPts.set(t.teamId, t.adjustmentPts));

  const series: Array<Record<string, string | number>> = [];
  for (let r = 1; r <= maxRound; r++) {
    const roundMatches = compMatches.filter((m) => m.round === r);
    roundMatches.forEach((m) => {
      const hs = Number(m.homeScore);
      const as = Number(m.awayScore);
      if (cumPts.has(m.homeTeamId)) {
        const cur = cumPts.get(m.homeTeamId) || 0;
        cumPts.set(
          m.homeTeamId,
          cur + (hs > as ? competition.rules.pointsWin : hs === as ? competition.rules.pointsDraw : competition.rules.pointsLoss)
        );
      }
      if (cumPts.has(m.awayTeamId)) {
        const cur = cumPts.get(m.awayTeamId) || 0;
        cumPts.set(
          m.awayTeamId,
          cur + (as > hs ? competition.rules.pointsWin : as === hs ? competition.rules.pointsDraw : competition.rules.pointsLoss)
        );
      }
    });
    const entry: Record<string, string | number> = { ronda: `F${r}` };
    topTeams.forEach((t) => {
      entry[t.shortCode] = cumPts.get(t.teamId) || 0;
    });
    series.push(entry);
  }
  return series;
}

export function mapMatchSheetToCompEvents(
  sheet: MatchSheet,
  homeTeamId: string,
  awayTeamId: string
): CompMatchEvent[] {
  const isClubHome = sheet.venue === 'Local';
  const clubId = isClubHome ? homeTeamId : awayTeamId;
  const rivalId = isClubHome ? awayTeamId : homeTeamId;

  return sheet.events
    .filter((ev) => ['gol', 'gol_rival', 'asistencia', 'amarilla', 'roja'].includes(ev.type))
    .map((ev, idx) => {
      const type: CompEventType =
        ev.type === 'gol_rival' ? 'gol' : (ev.type as CompEventType);
      return {
        id: `sync_${sheet.id}_${ev.id}_${idx}`,
        teamId: ev.type === 'gol_rival' ? rivalId : clubId,
        playerName: ev.playerName || (ev.type === 'gol_rival' ? 'Jugador Rival' : 'Jugador Club'),
        type,
        minute: ev.minute,
        assistPlayerName: ev.secondaryPlayerName,
        note: ev.note,
      };
    });
}

export function formatCompetitionWhatsAppBrief(
  competition: CompetitionRecord,
  standings: CompStandingRow[],
  scorers: CompPlayerStatRow[],
  suspended: CompPlayerStatRow[],
  teams: CompTeam[],
  matches: CompMatch[]
): string {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const compMatches = matches.filter((m) => m.competitionId === competition.id);
  const recentPlayed = compMatches
    .filter((m) => m.status === 'Finalizado' && m.homeScore !== null && m.awayScore !== null)
    .slice(-4);

  const lines = [
    `*BOLETÍN OFICIAL — ${competition.name.toUpperCase()}*`,
    `Categoría: ${competition.category} · Formato: ${competition.format} · Estado: ${competition.status}`,
    ``,
    `*TABLA DE POSICIONES (TOP 6):*`,
    ...standings.slice(0, 6).map(
      (r) =>
        `${r.pos}. ${r.teamName} — *${r.pts} pts* (${r.pj} PJ | DG ${r.dg >= 0 ? `+${r.dg}` : r.dg} | TA:${r.yellowCards} TR:${r.redCards})`
    ),
  ];

  if (recentPlayed.length > 0) {
    lines.push(``, `*ÚLTIMOS RESULTADOS:*`);
    recentPlayed.forEach((m) => {
      const h = teamMap.get(m.homeTeamId)?.shortCode || 'LOC';
      const a = teamMap.get(m.awayTeamId)?.shortCode || 'VIS';
      lines.push(`• ${m.roundLabel || `F${m.round}`}: ${h} ${m.homeScore} - ${m.awayScore} ${a}`);
    });
  }

  if (scorers.length > 0) {
    lines.push(``, `*GOLEADORES:*`);
    scorers.slice(0, 5).forEach((s, i) => {
      lines.push(`${i + 1}. ${s.playerName} (${s.shortCode}) — ${s.goals} goles`);
    });
  }

  if (suspended.length > 0) {
    lines.push(``, `*ALERTA DISCIPLINARIA / SUSPENDIDOS:*`);
    suspended.slice(0, 5).forEach((s) => {
      lines.push(`• ${s.playerName} (${s.shortCode}): ${s.suspensionStatus} (${s.suspensionDetail})`);
    });
  }

  return lines.join('\n');
}

export function exportCompetitionPDF(
  clubName: string,
  competition: CompetitionRecord,
  standings: CompStandingRow[],
  scorers: CompPlayerStatRow[],
  discipline: CompPlayerStatRow[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(12, 16, 24);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(competition.name, 14, 12);
  doc.setFontSize(9);
  doc.setTextColor(180, 190, 210);
  doc.text(
    `${clubName} · ${competition.category} · ${competition.format} · Temporada ${competition.season}`,
    14,
    20
  );

  doc.setTextColor(20, 25, 35);
  doc.setFontSize(11);
  doc.text('Tabla de Posiciones y Fair Play', 14, 38);

  autoTable(doc, {
    startY: 42,
    head: [['#', 'Equipo', 'PJ', 'G', 'E', 'P', 'GF', 'GC', 'DG', 'TA', 'TR', 'PTS']],
    body: standings.map((r) => [
      r.pos,
      r.teamName,
      r.pj,
      r.g,
      r.e,
      r.p,
      r.gf,
      r.gc,
      r.dg >= 0 ? `+${r.dg}` : r.dg,
      r.yellowCards,
      r.redCards,
      r.pts,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [255, 41, 75] },
  });

  const yAfterTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120;

  if (scorers.length > 0) {
    doc.setFontSize(11);
    doc.text('Tabla de Goleadores y Asistencias', 14, yAfterTable + 10);
    autoTable(doc, {
      startY: yAfterTable + 14,
      head: [['Jugador', 'Equipo', 'Goles', 'Penales', 'Asist.', 'TA', 'TR']],
      body: scorers.slice(0, 12).map((s) => [
        s.playerName,
        s.teamName,
        s.goals,
        s.penalties,
        s.assists,
        s.yellowCards,
        s.redCards,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 41, 59] },
    });
  }

  const yAfterScorers = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 190;
  if (discipline.length > 0 && yAfterScorers < 250) {
    doc.setFontSize(11);
    doc.text('Control Disciplinario (Amarillas / Rojas / Sanciones)', 14, yAfterScorers + 10);
    autoTable(doc, {
      startY: yAfterScorers + 14,
      head: [['Jugador', 'Equipo', 'TA', 'TR', 'Estado', 'Detalle']],
      body: discipline.slice(0, 12).map((d) => [
        d.playerName,
        d.teamName,
        d.yellowCards,
        d.redCards,
        d.suspensionStatus,
        d.suspensionDetail,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [217, 119, 6] },
    });
  }

  doc.save(`${competition.name.replace(/\s+/g, '_')}_Boletin.pdf`);
}

export function exportCompetitionCSV(
  competition: CompetitionRecord,
  standings: CompStandingRow[],
  playerStats: CompPlayerStatRow[]
): void {
  const rows: string[] = [
    `COMPETICION,${competition.name},${competition.category},${competition.format}`,
    'POS,EQUIPO,PJ,G,E,P,GF,GC,DG,AMARILLAS,ROJAS,FAIR_PLAY,PTS',
    ...standings.map((r) =>
      [
        r.pos,
        `"${r.teamName.replace(/"/g, '""')}"`,
        r.pj,
        r.g,
        r.e,
        r.p,
        r.gf,
        r.gc,
        r.dg,
        r.yellowCards,
        r.redCards,
        r.fairPlayScore,
        r.pts,
      ].join(',')
    ),
    '',
    'JUGADOR,EQUIPO,GOLES,PENALES,ASISTENCIAS,AMARILLAS,ROJAS,ESTADO',
    ...playerStats.map((p) =>
      [
        `"${p.playerName.replace(/"/g, '""')}"`,
        `"${p.teamName.replace(/"/g, '""')}"`,
        p.goals,
        p.penalties,
        p.assists,
        p.yellowCards,
        p.redCards,
        p.suspensionStatus,
      ].join(',')
    ),
  ];

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${competition.name.replace(/\s+/g, '_')}_Estadisticas.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
