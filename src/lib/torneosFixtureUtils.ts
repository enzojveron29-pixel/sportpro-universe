import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CompKnockoutTie,
  CompMatch,
  CompTeam,
  CompetitionFormat,
  CompetitionRecord,
  TEAM_COLOR_PALETTE,
  loadCompetenciasStore,
  saveCompetenciasStore,
} from './competenciasUtils';

export type TorneoProFormat =
  | 'Liga Todos contra Todos'
  | 'Liga Ida y Vuelta'
  | 'Zonas + Playoffs'
  | 'Copa Eliminatoria'
  | 'Torneo Relámpago'
  | 'Sistema Suizo';

export type TorneoProStatus = 'Borrador' | 'Sorteo' | 'En Curso' | 'Playoffs' | 'Finalizado';
export type TorneoTiebreaker = 'dg_gf' | 'head_to_head' | 'gf_dg';
export type TorneoMatchStatus = 'Programado' | 'En Vivo' | 'Finalizado' | 'Postergado';

export interface TorneoProTeam {
  id: string;
  name: string;
  shortCode: string;
  color: string;
  zone: 'A' | 'B' | 'C' | 'D';
  isSeeded: boolean;
  seedRank?: number;
  stadium?: string;
  coach?: string;
  isOwnClub?: boolean;
}

export interface TorneoProMatch {
  id: string;
  round: number;
  roundLabel: string;
  phase: 'Liga' | 'Grupos' | 'Playoffs' | 'Suizo';
  zone?: 'A' | 'B' | 'C' | 'D';
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore: string;
  awayScore: string;
  homePen?: string;
  awayPen?: string;
  dateStr: string;
  timeStr: string;
  venue: string;
  referee: string;
  status: TorneoMatchStatus;
}

export interface TorneoBracketNode {
  id: string;
  stage: 'Octavos' | 'Cuartos' | 'Semifinal' | 'Tercer Puesto' | 'Final';
  slotIndex: number;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore: string;
  awayScore: string;
  homeAgg2?: string;
  awayAgg2?: string;
  homePen?: string;
  awayPen?: string;
  dateStr: string;
  timeStr: string;
  venue: string;
  winnerTeamId: string | null;
  loserTeamId: string | null;
  nextNodeId?: string;
  nextSlot?: 'home' | 'away';
  thirdPlaceNodeId?: string;
  thirdPlaceSlot?: 'home' | 'away';
}

export interface TorneoScheduleConflict {
  id: string;
  type: 'venue_overlap' | 'team_overlap';
  severity: 'error' | 'warning';
  message: string;
  matchIds: string[];
}

export interface TorneoProStandingRow {
  pos: number;
  teamId: string;
  name: string;
  shortCode: string;
  color: string;
  zone: 'A' | 'B' | 'C' | 'D';
  isSeeded: boolean;
  isOwnClub?: boolean;
  pj: number;
  g: number;
  e: number;
  p: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
  pct: number;
  form: Array<'W' | 'D' | 'L'>;
}

export interface TorneoProRecord {
  id: string;
  institutionId: string;
  name: string;
  discipline: string;
  sportId?: string;
  category: string;
  season: string;
  format: TorneoProFormat;
  status: TorneoProStatus;
  zoneCount: 2 | 4;
  qualifyPerZone: number;
  bracketTwoLegged: boolean;
  includeThirdPlace: boolean;
  tiebreaker: TorneoTiebreaker;
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  startDate: string;
  daysBetweenRounds: number;
  timeSlots: string[];
  venues: string[];
  teams: TorneoProTeam[];
  matches: TorneoProMatch[];
  bracket: TorneoBracketNode[];
  lastDrawSummary?: string;
  linkedCompetitionId?: string;
  linkedModuleItemId?: string;
  updatedAt: string;
}

export interface TorneoProStore {
  tournaments: TorneoProRecord[];
}

const STORAGE_PREFIX = 'sp_torneos_pro_v2_';

export const TORNEO_FORMATS: TorneoProFormat[] = [
  'Liga Todos contra Todos',
  'Liga Ida y Vuelta',
  'Zonas + Playoffs',
  'Copa Eliminatoria',
  'Torneo Relámpago',
  'Sistema Suizo',
];

export const TORNEO_STATUSES: TorneoProStatus[] = [
  'Borrador',
  'Sorteo',
  'En Curso',
  'Playoffs',
  'Finalizado',
];

export const TORNEO_FORMAT_DESCRIPTIONS: Record<TorneoProFormat, string> = {
  'Liga Todos contra Todos': 'Una rueda balanceada algoritmo Berger con localías alternadas.',
  'Liga Ida y Vuelta': 'Doble rueda completa invirtiendo localía en la segunda mitad.',
  'Zonas + Playoffs': 'Grupos con sorteo protegido por cabezas de serie y llave final.',
  'Copa Eliminatoria': 'Eliminación directa por llaves con propagación automática y penales.',
  'Torneo Relámpago': 'Fixture compacto en franjas horarias continuas en múltiples canchas.',
  'Sistema Suizo': 'Rondas dinámicas emparejando rivales de puntaje equivalente sin repetir.',
};

function addDaysISO(baseISO: string, days: number): string {
  const parsed = new Date(`${baseISO}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  }
  parsed.setDate(parsed.getDate() + days);
  return parsed.toISOString().slice(0, 10);
}

/**
 * Generates balanced Berger round-robin pairings with optional double-leg and multi-zone support.
 */
export function generateSmartFixture(
  tournament: TorneoProRecord,
  availableReferees: string[] = []
): TorneoProMatch[] {
  const {
    teams,
    format,
    startDate,
    daysBetweenRounds,
    timeSlots,
    venues,
    zoneCount,
  } = tournament;

  if (teams.length < 2) return [];

  const safeSlots = timeSlots.length > 0 ? timeSlots : ['15:00', '16:30', '18:00', '19:30'];
  const safeVenues = venues.length > 0 ? venues : ['Estadio Central', 'Cancha Auxiliar 1'];
  const safeRefs =
    availableReferees.length > 0
      ? availableReferees
      : ['F. Beligoy', 'N. Lamolina', 'D. Herrera', 'Y. Falcón'];

  if (format === 'Copa Eliminatoria') {
    return [];
  }

  const buildBergerRounds = (
    groupTeams: TorneoProTeam[],
    doubleLeg: boolean,
    zone?: 'A' | 'B' | 'C' | 'D'
  ): TorneoProMatch[] => {
    if (groupTeams.length < 2) return [];
    const padded: Array<TorneoProTeam | null> =
      groupTeams.length % 2 === 1 ? [...groupTeams, null] : [...groupTeams];
    const n = padded.length;
    const numRounds = n - 1;
    const rot = [...padded];
    const out: TorneoProMatch[] = [];
    let seq = 1;

    for (let r = 1; r <= numRounds; r++) {
      const roundDate =
        format === 'Torneo Relámpago'
          ? startDate
          : addDaysISO(startDate, (r - 1) * Math.max(1, daysBetweenRounds));

      let slotCursor = 0;
      for (let i = 0; i < n / 2; i++) {
        const a = rot[i];
        const b = rot[n - 1 - i];
        if (!a || !b) continue;
        // Alternate home/away cleanly per round
        const swap = (r + i) % 2 === 0;
        const home = swap ? b : a;
        const away = swap ? a : b;

        const matchIdx =
          format === 'Torneo Relámpago' ? (r - 1) * Math.floor(n / 2) + slotCursor : slotCursor;
        const venue = safeVenues[matchIdx % safeVenues.length];
        const slotIdx = Math.floor(matchIdx / safeVenues.length) % safeSlots.length;
        const timeStr = safeSlots[slotIdx];
        const ref = safeRefs[matchIdx % safeRefs.length];

        out.push({
          id: `tfx_${Date.now()}_${zone || 'G'}_${seq++}_${Math.random().toString(36).slice(2, 5)}`,
          round: r,
          roundLabel: zone ? `Fecha ${r} · Zona ${zone}` : `Fecha ${r}`,
          phase: format === 'Zonas + Playoffs' ? 'Grupos' : format === 'Sistema Suizo' ? 'Suizo' : 'Liga',
          zone,
          homeTeamId: home.id,
          awayTeamId: away.id,
          homeScore: '',
          awayScore: '',
          dateStr: roundDate,
          timeStr,
          venue: home.stadium || venue,
          referee: ref,
          status: 'Programado',
        });
        slotCursor++;
      }
      const last = rot.pop()!;
      rot.splice(1, 0, last);
    }

    if (doubleLeg) {
      const secondLeg: TorneoProMatch[] = out.map((m, idx) => {
        const nextRound = m.round + numRounds;
        const homeTeam = groupTeams.find((t) => t.id === m.awayTeamId);
        return {
          ...m,
          id: `tfx_${Date.now()}_${zone || 'G'}_2L_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          round: nextRound,
          roundLabel: zone ? `Fecha ${nextRound} · Zona ${zone}` : `Fecha ${nextRound}`,
          homeTeamId: m.awayTeamId,
          awayTeamId: m.homeTeamId,
          dateStr: addDaysISO(startDate, (nextRound - 1) * Math.max(1, daysBetweenRounds)),
          venue: homeTeam?.stadium || m.venue,
        };
      });
      return [...out, ...secondLeg];
    }

    return out;
  };

  if (format === 'Zonas + Playoffs') {
    const activeZones: Array<'A' | 'B' | 'C' | 'D'> =
      zoneCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B'];
    const allZoneMatches: TorneoProMatch[] = [];
    activeZones.forEach((z) => {
      const zTeams = teams.filter((t) => t.zone === z);
      allZoneMatches.push(...buildBergerRounds(zTeams, false, z));
    });
    return allZoneMatches.sort((a, b) => a.round - b.round || a.dateStr.localeCompare(b.dateStr));
  }

  if (format === 'Sistema Suizo') {
    // Round 1 pairing: seeded top half vs bottom half (or sequential), subsequent rounds via generateNextSwissRound
    const ordered = [...teams].sort((a, b) => Number(b.isSeeded) - Number(a.isSeeded));
    const half = Math.ceil(ordered.length / 2);
    const matches: TorneoProMatch[] = [];
    for (let i = 0; i < half; i++) {
      const home = ordered[i];
      const away = ordered[i + half];
      if (!away) continue;
      matches.push({
        id: `tfx_sw_1_${i}_${Date.now()}`,
        round: 1,
        roundLabel: 'Ronda Suiza 1',
        phase: 'Suizo',
        homeTeamId: home.id,
        awayTeamId: away.id,
        homeScore: '',
        awayScore: '',
        dateStr: startDate,
        timeStr: safeSlots[i % safeSlots.length],
        venue: home.stadium || safeVenues[i % safeVenues.length],
        referee: safeRefs[i % safeRefs.length],
        status: 'Programado',
      });
    }
    return matches;
  }

  return buildBergerRounds(teams, format === 'Liga Ida y Vuelta');
}

/**
 * Generates the next Swiss-system round avoiding rematches and pairing teams by current points.
 */
export function generateNextSwissRound(
  tournament: TorneoProRecord,
  availableReferees: string[] = []
): TorneoProMatch[] {
  const standings = computeProStandings(tournament);
  const currentMaxRound = tournament.matches.reduce((mx, m) => Math.max(mx, m.round), 0);
  const nextRound = currentMaxRound + 1;
  const playedPairs = new Set<string>();
  tournament.matches.forEach((m) => {
    if (m.homeTeamId && m.awayTeamId) {
      playedPairs.add([m.homeTeamId, m.awayTeamId].sort().join('::'));
    }
  });

  const pool = standings.map((s) => s.teamId);
  const used = new Set<string>();
  const pairs: Array<[string, string]> = [];

  for (let i = 0; i < pool.length; i++) {
    const a = pool[i];
    if (used.has(a)) continue;
    let partnerIdx = -1;
    for (let j = i + 1; j < pool.length; j++) {
      const b = pool[j];
      if (used.has(b)) continue;
      if (!playedPairs.has([a, b].sort().join('::'))) {
        partnerIdx = j;
        break;
      }
    }
    if (partnerIdx === -1) {
      for (let j = i + 1; j < pool.length; j++) {
        if (!used.has(pool[j])) {
          partnerIdx = j;
          break;
        }
      }
    }
    if (partnerIdx !== -1) {
      const b = pool[partnerIdx];
      used.add(a);
      used.add(b);
      pairs.push([a, b]);
    }
  }

  const safeSlots = tournament.timeSlots.length > 0 ? tournament.timeSlots : ['16:00', '18:00'];
  const safeVenues = tournament.venues.length > 0 ? tournament.venues : ['Estadio Central'];
  const safeRefs = availableReferees.length > 0 ? availableReferees : ['F. Beligoy', 'N. Lamolina'];
  const teamMap = new Map(tournament.teams.map((t) => [t.id, t]));
  const dateStr = addDaysISO(
    tournament.startDate,
    (nextRound - 1) * Math.max(1, tournament.daysBetweenRounds)
  );

  return pairs.map(([homeId, awayId], idx) => ({
    id: `tfx_sw_${nextRound}_${idx}_${Date.now()}`,
    round: nextRound,
    roundLabel: `Ronda Suiza ${nextRound}`,
    phase: 'Suizo',
    homeTeamId: homeId,
    awayTeamId: awayId,
    homeScore: '',
    awayScore: '',
    dateStr,
    timeStr: safeSlots[idx % safeSlots.length],
    venue: teamMap.get(homeId)?.stadium || safeVenues[idx % safeVenues.length],
    referee: safeRefs[idx % safeRefs.length],
    status: 'Programado',
  }));
}

/**
 * Generates an automatic knockout bracket (4, 8, or 16 slots) with BYE handling and third-place playoff.
 */
export function buildKnockoutBracket(
  tournament: TorneoProRecord,
  orderedTeamIds?: string[]
): TorneoBracketNode[] {
  const teamIds =
    orderedTeamIds && orderedTeamIds.length > 0
      ? orderedTeamIds
      : tournament.teams.map((t) => t.id);

  const count = teamIds.length;
  const bracketSize = count <= 4 ? 4 : count <= 8 ? 8 : 16;
  const slots: Array<string | null> = Array.from({ length: bracketSize }, (_, i) => teamIds[i] ?? null);

  // Classic standard seeding order so #1 and #2 meet only in the Final
  const seedOrder = (size: number): number[] => {
    if (size === 4) return [0, 3, 1, 2];
    if (size === 8) return [0, 7, 3, 4, 1, 6, 2, 5];
    return [0, 15, 7, 8, 3, 12, 4, 11, 1, 14, 6, 9, 2, 13, 5, 10];
  };

  const order = seedOrder(bracketSize);
  const arranged = order.map((idx) => slots[idx] ?? null);

  const nodes: TorneoBracketNode[] = [];
  const baseDate = addDaysISO(tournament.startDate, Math.max(7, tournament.daysBetweenRounds * 3));
  const safeVenues = tournament.venues.length > 0 ? tournament.venues : ['Estadio Central'];
  const safeSlots = tournament.timeSlots.length > 0 ? tournament.timeSlots : ['17:00', '19:30'];

  const createEmptyNode = (
    id: string,
    stage: TorneoBracketNode['stage'],
    slotIndex: number,
    dayOffset: number,
    nextNodeId?: string,
    nextSlot?: 'home' | 'away',
    thirdPlaceNodeId?: string,
    thirdPlaceSlot?: 'home' | 'away'
  ): TorneoBracketNode => ({
    id,
    stage,
    slotIndex,
    homeTeamId: null,
    awayTeamId: null,
    homeScore: '',
    awayScore: '',
    homeAgg2: '',
    awayAgg2: '',
    homePen: '',
    awayPen: '',
    dateStr: addDaysISO(baseDate, dayOffset),
    timeStr: safeSlots[slotIndex % safeSlots.length],
    venue: safeVenues[slotIndex % safeVenues.length],
    winnerTeamId: null,
    loserTeamId: null,
    nextNodeId,
    nextSlot,
    thirdPlaceNodeId,
    thirdPlaceSlot,
  });

  const finalId = 'br_fin_0';
  const thirdId = tournament.includeThirdPlace ? 'br_3p_0' : undefined;

  const sfIds = ['br_sf_0', 'br_sf_1'];
  const qfIds = ['br_qf_0', 'br_qf_1', 'br_qf_2', 'br_qf_3'];
  const r16Ids = Array.from({ length: 8 }, (_, i) => `br_r16_${i}`);

  if (bracketSize === 16) {
    for (let i = 0; i < 8; i++) {
      const node = createEmptyNode(
        r16Ids[i],
        'Octavos',
        i,
        0,
        qfIds[Math.floor(i / 2)],
        i % 2 === 0 ? 'home' : 'away'
      );
      node.homeTeamId = arranged[i * 2];
      node.awayTeamId = arranged[i * 2 + 1];
      nodes.push(node);
    }
  }

  if (bracketSize >= 8) {
    for (let i = 0; i < 4; i++) {
      const node = createEmptyNode(
        qfIds[i],
        'Cuartos',
        i,
        bracketSize === 16 ? 7 : 0,
        sfIds[Math.floor(i / 2)],
        i % 2 === 0 ? 'home' : 'away'
      );
      if (bracketSize === 8) {
        node.homeTeamId = arranged[i * 2];
        node.awayTeamId = arranged[i * 2 + 1];
      }
      nodes.push(node);
    }
  }

  for (let i = 0; i < 2; i++) {
    const node = createEmptyNode(
      sfIds[i],
      'Semifinal',
      i,
      bracketSize === 4 ? 0 : bracketSize === 8 ? 7 : 14,
      finalId,
      i === 0 ? 'home' : 'away',
      thirdId,
      i === 0 ? 'home' : 'away'
    );
    if (bracketSize === 4) {
      node.homeTeamId = arranged[i * 2];
      node.awayTeamId = arranged[i * 2 + 1];
    }
    nodes.push(node);
  }

  if (thirdId) {
    nodes.push(
      createEmptyNode(
        thirdId,
        'Tercer Puesto',
        0,
        bracketSize === 4 ? 7 : bracketSize === 8 ? 14 : 21
      )
    );
  }

  nodes.push(
    createEmptyNode(
      finalId,
      'Final',
      0,
      bracketSize === 4 ? 7 : bracketSize === 8 ? 14 : 21
    )
  );

  return recalculateBracket(nodes, tournament.bracketTwoLegged);
}

/**
 * Resolves winners, BYEs, aggregate scores, penalties, and propagates down the bracket.
 */
export function recalculateBracket(
  nodes: TorneoBracketNode[],
  twoLegged = false
): TorneoBracketNode[] {
  const cloned = nodes.map((n) => ({ ...n }));
  const map = new Map(cloned.map((n) => [n.id, n]));

  // Clear downstream auto-populated slots first (for rounds fed by earlier rounds)
  const fedTargets = new Set<string>();
  cloned.forEach((n) => {
    if (n.nextNodeId && n.nextSlot) fedTargets.add(`${n.nextNodeId}:${n.nextSlot}`);
    if (n.thirdPlaceNodeId && n.thirdPlaceSlot) {
      fedTargets.add(`${n.thirdPlaceNodeId}:${n.thirdPlaceSlot}`);
    }
  });
  cloned.forEach((n) => {
    if (fedTargets.has(`${n.id}:home`)) n.homeTeamId = null;
    if (fedTargets.has(`${n.id}:away`)) n.awayTeamId = null;
  });

  const stageOrder: Record<TorneoBracketNode['stage'], number> = {
    Octavos: 1,
    Cuartos: 2,
    Semifinal: 3,
    'Tercer Puesto': 4,
    Final: 5,
  };

  cloned
    .slice()
    .sort((a, b) => stageOrder[a.stage] - stageOrder[b.stage] || a.slotIndex - b.slotIndex)
    .forEach((node) => {
      const ref = map.get(node.id)!;
      let winner: string | null = null;
      let loser: string | null = null;

      // Auto-advance if BYE (one side null in opening round)
      const isOpeningStage =
        (ref.stage === 'Octavos' && cloned.some((x) => x.stage === 'Octavos')) ||
        (ref.stage === 'Cuartos' && !cloned.some((x) => x.stage === 'Octavos')) ||
        (ref.stage === 'Semifinal' && !cloned.some((x) => x.stage === 'Cuartos'));

      if (isOpeningStage && ref.homeTeamId && !ref.awayTeamId) {
        winner = ref.homeTeamId;
      } else if (isOpeningStage && !ref.homeTeamId && ref.awayTeamId) {
        winner = ref.awayTeamId;
      } else if (
        ref.homeTeamId &&
        ref.awayTeamId &&
        ref.homeScore !== '' &&
        ref.awayScore !== ''
      ) {
        const h1 = Number(ref.homeScore);
        const a1 = Number(ref.awayScore);
        const h2 = twoLegged && ref.homeAgg2 !== '' && ref.homeAgg2 !== undefined ? Number(ref.homeAgg2) : 0;
        const a2 = twoLegged && ref.awayAgg2 !== '' && ref.awayAgg2 !== undefined ? Number(ref.awayAgg2) : 0;
        const totH = h1 + h2;
        const totA = a1 + a2;

        if (totH > totA) {
          winner = ref.homeTeamId;
          loser = ref.awayTeamId;
        } else if (totA > totH) {
          winner = ref.awayTeamId;
          loser = ref.homeTeamId;
        } else if (
          ref.homePen !== '' &&
          ref.homePen !== undefined &&
          ref.awayPen !== '' &&
          ref.awayPen !== undefined
        ) {
          const hp = Number(ref.homePen);
          const ap = Number(ref.awayPen);
          if (hp > ap) {
            winner = ref.homeTeamId;
            loser = ref.awayTeamId;
          } else if (ap > hp) {
            winner = ref.awayTeamId;
            loser = ref.homeTeamId;
          }
        }
      }

      ref.winnerTeamId = winner;
      ref.loserTeamId = loser;

      if (ref.nextNodeId && ref.nextSlot && winner) {
        const nextNode = map.get(ref.nextNodeId);
        if (nextNode) {
          if (ref.nextSlot === 'home') nextNode.homeTeamId = winner;
          else nextNode.awayTeamId = winner;
        }
      }
      if (ref.thirdPlaceNodeId && ref.thirdPlaceSlot && loser) {
        const thirdNode = map.get(ref.thirdPlaceNodeId);
        if (thirdNode) {
          if (ref.thirdPlaceSlot === 'home') thirdNode.homeTeamId = loser;
          else thirdNode.awayTeamId = loser;
        }
      }
    });

  return cloned;
}

/**
 * Computes standings with optional What-If simulation overrides & zone filtering.
 */
export function computeProStandings(
  tournament: TorneoProRecord,
  zoneFilter?: 'all' | 'A' | 'B' | 'C' | 'D',
  simOverrides?: Record<string, { homeScore: string; awayScore: string }>
): TorneoProStandingRow[] {
  const rowsMap = new Map<string, TorneoProStandingRow>();
  const filteredTeams =
    zoneFilter && zoneFilter !== 'all'
      ? tournament.teams.filter((t) => t.zone === zoneFilter)
      : tournament.teams;

  filteredTeams.forEach((t) => {
    rowsMap.set(t.id, {
      pos: 0,
      teamId: t.id,
      name: t.name,
      shortCode: t.shortCode,
      color: t.color,
      zone: t.zone,
      isSeeded: t.isSeeded,
      isOwnClub: t.isOwnClub,
      pj: 0,
      g: 0,
      e: 0,
      p: 0,
      gf: 0,
      gc: 0,
      dg: 0,
      pts: 0,
      pct: 0,
      form: [],
    });
  });

  const sortedMatches = [...tournament.matches].sort(
    (a, b) => a.round - b.round || a.dateStr.localeCompare(b.dateStr)
  );

  sortedMatches.forEach((m) => {
    if (!m.homeTeamId || !m.awayTeamId) return;
    const hRow = rowsMap.get(m.homeTeamId);
    const aRow = rowsMap.get(m.awayTeamId);
    if (!hRow && !aRow) return;

    const sim = simOverrides?.[m.id];
    const hRaw = sim && sim.homeScore !== '' ? sim.homeScore : m.homeScore;
    const aRaw = sim && sim.awayScore !== '' ? sim.awayScore : m.awayScore;
    if (hRaw === '' || aRaw === '') return;

    const hs = Number(hRaw);
    const as = Number(aRaw);
    if (Number.isNaN(hs) || Number.isNaN(as)) return;

    if (hRow) {
      hRow.pj += 1;
      hRow.gf += hs;
      hRow.gc += as;
      if (hs > as) {
        hRow.g += 1;
        hRow.pts += tournament.pointsWin;
        hRow.form.push('W');
      } else if (hs === as) {
        hRow.e += 1;
        hRow.pts += tournament.pointsDraw;
        hRow.form.push('D');
      } else {
        hRow.p += 1;
        hRow.pts += tournament.pointsLoss;
        hRow.form.push('L');
      }
    }
    if (aRow) {
      aRow.pj += 1;
      aRow.gf += as;
      aRow.gc += hs;
      if (as > hs) {
        aRow.g += 1;
        aRow.pts += tournament.pointsWin;
        aRow.form.push('W');
      } else if (as === hs) {
        aRow.e += 1;
        aRow.pts += tournament.pointsDraw;
        aRow.form.push('D');
      } else {
        aRow.p += 1;
        aRow.pts += tournament.pointsLoss;
        aRow.form.push('L');
      }
    }
  });

  const rows = Array.from(rowsMap.values()).map((r) => ({
    ...r,
    dg: r.gf - r.gc,
    pct: r.pj > 0 ? Math.round((r.pts / (r.pj * Math.max(1, tournament.pointsWin))) * 100) : 0,
    form: r.form.slice(-5),
  }));

  rows.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (tournament.tiebreaker === 'gf_dg') {
      if (b.gf !== a.gf) return b.gf - a.gf;
      if (b.dg !== a.dg) return b.dg - a.dg;
    } else {
      if (b.dg !== a.dg) return b.dg - a.dg;
      if (b.gf !== a.gf) return b.gf - a.gf;
    }
    return a.name.localeCompare(b.name);
  });

  return rows.map((r, idx) => ({ ...r, pos: idx + 1 }));
}

/**
 * Detects court/time overlaps and simultaneous team double-bookings.
 */
export function detectScheduleConflicts(
  matches: TorneoProMatch[],
  teams: TorneoProTeam[]
): TorneoScheduleConflict[] {
  const conflicts: TorneoScheduleConflict[] = [];
  const teamMap = new Map(teams.map((t) => [t.id, t]));

  const venueSlotMap = new Map<string, TorneoProMatch[]>();
  const teamSlotMap = new Map<string, TorneoProMatch[]>();

  matches.forEach((m) => {
    if (m.status === 'Postergado') return;
    if (m.venue && m.dateStr && m.timeStr) {
      const vKey = `${m.venue.trim().toLowerCase()}::${m.dateStr}::${m.timeStr}`;
      venueSlotMap.set(vKey, [...(venueSlotMap.get(vKey) || []), m]);
    }
    if (m.dateStr && m.timeStr) {
      if (m.homeTeamId) {
        const tk = `${m.homeTeamId}::${m.dateStr}::${m.timeStr}`;
        teamSlotMap.set(tk, [...(teamSlotMap.get(tk) || []), m]);
      }
      if (m.awayTeamId) {
        const tk = `${m.awayTeamId}::${m.dateStr}::${m.timeStr}`;
        teamSlotMap.set(tk, [...(teamSlotMap.get(tk) || []), m]);
      }
    }
  });

  venueSlotMap.forEach((list) => {
    if (list.length > 1) {
      conflicts.push({
        id: `conf_v_${list.map((m) => m.id).join('_')}`,
        type: 'venue_overlap',
        severity: 'error',
        message: `Superposición de cancha: ${list[0].venue} (${list[0].dateStr} ${list[0].timeStr}) tiene ${list.length} partidos asignados.`,
        matchIds: list.map((m) => m.id),
      });
    }
  });

  teamSlotMap.forEach((list, key) => {
    if (list.length > 1) {
      const teamId = key.split('::')[0];
      const tName = teamMap.get(teamId)?.name || 'Equipo';
      conflicts.push({
        id: `conf_t_${key}`,
        type: 'team_overlap',
        severity: 'warning',
        message: `Cruce simultáneo: ${tName} figura en ${list.length} partidos el ${list[0].dateStr} a las ${list[0].timeStr}.`,
        matchIds: list.map((m) => m.id),
      });
    }
  });

  return conflicts;
}

/**
 * Executes a seeded snake/random draw distributing seeded teams cleanly across zones.
 */
export function executeSeededDraw(
  teams: TorneoProTeam[],
  zoneCount: 2 | 4
): { teams: TorneoProTeam[]; summary: string } {
  const zones: Array<'A' | 'B' | 'C' | 'D'> = zoneCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B'];
  const seeded = teams.filter((t) => t.isSeeded);
  const regular = teams.filter((t) => !t.isSeeded);

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const orderedPool = [...shuffle(seeded), ...shuffle(regular)];
  const assigned = orderedPool.map((t, idx) => ({
    ...t,
    seedRank: t.isSeeded ? idx + 1 : undefined,
    zone: zones[idx % zones.length],
  }));

  const stamp = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  return {
    teams: assigned,
    summary: `Sorteo ejecutado (${stamp}) · ${seeded.length} cabeza(s) de serie protegidos en ${zones.length} zonas`,
  };
}

export function loadTorneosProStore(
  institutionId: string,
  _clubName: string,
  _registryDisciplines?: Array<{ id: string; name: string }>,
  _registryCategories?: Array<{ id: string; disciplineId: string; name: string }>
): TorneoProStore {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as TorneoProStore;
      if (parsed && Array.isArray(parsed.tournaments)) {
        return parsed;
      }
    }
  } catch {
    // ignore parse failure
  }
  return { tournaments: [] };
}

export function saveTorneosProStore(institutionId: string, store: TorneoProStore): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

/**
 * Publishes or updates the tournament inside the main Competencias store so both modules stay linked.
 */
export function syncTournamentToCompetencias(
  institutionId: string,
  clubName: string,
  tournament: TorneoProRecord
): { competitionId: string; teamCount: number; matchCount: number } {
  const store = loadCompetenciasStore(institutionId, clubName);
  const compId = tournament.linkedCompetitionId || `comp_tpro_${tournament.id}`;

  const mappedFormat: CompetitionFormat =
    tournament.format === 'Liga Ida y Vuelta'
      ? 'Ida y Vuelta'
      : tournament.format === 'Sistema Suizo'
      ? 'Ranking / Circuito por Puntos'
      : tournament.format;

  const compRecord: CompetitionRecord = {
    id: compId,
    institutionId,
    name: tournament.name,
    discipline: tournament.discipline,
    sportId: tournament.sportId,
    season: tournament.season,
    category: tournament.category,
    categories: [tournament.category],
    organizer: 'Torneos & Fixture PRO',
    format: mappedFormat,
    status:
      tournament.status === 'Borrador' || tournament.status === 'Sorteo'
        ? 'Inscripción'
        : tournament.status === 'Finalizado'
        ? 'Finalizada'
        : tournament.status,
    rules: {
      pointsWin: tournament.pointsWin,
      pointsDraw: tournament.pointsDraw,
      pointsLoss: tournament.pointsLoss,
      yellowSuspensionLimit: 5,
      directRedMatches: 1,
      qualifySpots: tournament.qualifyPerZone * tournament.zoneCount,
      relegationSpots: 0,
    },
    knockoutTies: tournament.bracket
      .filter((b): b is TorneoBracketNode & { stage: 'Cuartos' | 'Semifinal' | 'Final' } =>
        ['Cuartos', 'Semifinal', 'Final'].includes(b.stage)
      )
      .map(
        (b): CompKnockoutTie => ({
          id: b.id,
          stage: b.stage,
          slotIndex: b.slotIndex,
          homeTeamId: b.homeTeamId,
          awayTeamId: b.awayTeamId,
          homeScore: b.homeScore === '' ? null : Number(b.homeScore),
          awayScore: b.awayScore === '' ? null : Number(b.awayScore),
          winnerTeamId: b.winnerTeamId,
        })
      ),
    updatedAt: new Date().toISOString(),
  };

  const nextComps = store.competitions.some((c) => c.id === compId)
    ? store.competitions.map((c) => (c.id === compId ? compRecord : c))
    : [compRecord, ...store.competitions];

  const nextTeams = [...store.teams];
  tournament.teams.forEach((tt) => {
    const idx = nextTeams.findIndex(
      (st) => st.id === tt.id || st.name.toLowerCase() === tt.name.toLowerCase()
    );
    if (idx >= 0) {
      const cur = nextTeams[idx];
      nextTeams[idx] = {
        ...cur,
        discipline: tournament.discipline,
        category: tournament.category,
        competitionIds: Array.from(new Set([...cur.competitionIds, compId])),
        zoneByComp: { ...(cur.zoneByComp || {}), [compId]: tt.zone === 'B' ? 'B' : 'A' },
      };
    } else {
      const created: CompTeam = {
        id: tt.id,
        name: tt.name,
        shortCode: tt.shortCode,
        color: tt.color,
        discipline: tournament.discipline,
        category: tournament.category,
        stadium: tt.stadium || `Sede ${tt.name}`,
        coach: tt.coach || 'Cuerpo Técnico',
        competitionIds: [compId],
        zoneByComp: { [compId]: tt.zone === 'B' ? 'B' : 'A' },
        isOwnClub: tt.isOwnClub,
        players: [],
      };
      nextTeams.push(created);
    }
  });

  const existingMatchIds = new Set(tournament.matches.map((m) => m.id));
  const preservedOtherMatches = store.matches.filter(
    (m) => m.competitionId !== compId && !existingMatchIds.has(m.id)
  );
  const mappedMatches: CompMatch[] = tournament.matches
    .filter((m) => m.homeTeamId && m.awayTeamId)
    .map((m) => {
      const existing = store.matches.find((sm) => sm.id === m.id);
      return {
        id: m.id,
        competitionId: compId,
        round: m.round,
        roundLabel: m.roundLabel,
        zone: m.zone === 'B' ? 'B' : m.zone === 'A' ? 'A' : undefined,
        homeTeamId: m.homeTeamId!,
        awayTeamId: m.awayTeamId!,
        homeScore: m.homeScore === '' ? null : Number(m.homeScore),
        awayScore: m.awayScore === '' ? null : Number(m.awayScore),
        status:
          m.status === 'Postergado'
            ? 'Programado'
            : m.status,
        dateStr: m.dateStr,
        timeStr: m.timeStr,
        stadium: m.venue,
        referee: m.referee,
        events: existing?.events || [],
      };
    });

  saveCompetenciasStore(institutionId, {
    competitions: nextComps,
    teams: nextTeams,
    matches: [...preservedOtherMatches, ...mappedMatches],
  });

  return {
    competitionId: compId,
    teamCount: tournament.teams.length,
    matchCount: mappedMatches.length,
  };
}

export function formatTournamentProWhatsApp(
  tournament: TorneoProRecord,
  standings: TorneoProStandingRow[]
): string {
  const teamMap = new Map(tournament.teams.map((t) => [t.id, t]));
  const pending = tournament.matches
    .filter((m) => m.status === 'Programado' && m.homeTeamId && m.awayTeamId)
    .slice(0, 6);

  const lines = [
    `*${tournament.name.toUpperCase()}*`,
    `${tournament.discipline} · ${tournament.category} · ${tournament.format}`,
    ``,
    `*POSICIONES:*`,
    ...standings
      .slice(0, 8)
      .map(
        (r) =>
          `${r.pos}. ${r.name} — *${r.pts} pts* (${r.pj} PJ | DG ${r.dg >= 0 ? `+${r.dg}` : r.dg})`
      ),
  ];

  if (pending.length > 0) {
    lines.push(``, `*PRÓXIMA PROGRAMACIÓN:*`);
    pending.forEach((m) => {
      const h = teamMap.get(m.homeTeamId || '')?.shortCode || 'TBD';
      const a = teamMap.get(m.awayTeamId || '')?.shortCode || 'TBD';
      lines.push(`• ${m.roundLabel} (${m.dateStr} ${m.timeStr}): ${h} vs ${a} · ${m.venue}`);
    });
  }

  return lines.join('\n');
}

export function exportTournamentProPDF(
  clubName: string,
  tournament: TorneoProRecord,
  standings: TorneoProStandingRow[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const teamMap = new Map(tournament.teams.map((t) => [t.id, t]));

  doc.setFillColor(12, 16, 24);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(tournament.name, 14, 12);
  doc.setFontSize(9);
  doc.setTextColor(180, 190, 210);
  doc.text(
    `${clubName} · ${tournament.discipline} · ${tournament.category} · ${tournament.format}`,
    14,
    20
  );

  doc.setTextColor(20, 25, 35);
  doc.setFontSize(11);
  doc.text('Tabla de Posiciones', 14, 38);

  autoTable(doc, {
    startY: 42,
    head: [['#', 'Equipo', 'Zona', 'PJ', 'G', 'E', 'P', 'GF', 'GC', 'DG', 'PTS']],
    body: standings.map((r) => [
      r.pos,
      r.name,
      r.zone,
      r.pj,
      r.g,
      r.e,
      r.p,
      r.gf,
      r.gc,
      r.dg >= 0 ? `+${r.dg}` : r.dg,
      r.pts,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [200, 50, 70] },
  });

  const yAfterStandings =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120;

  if (tournament.matches.length > 0) {
    doc.setFontSize(11);
    doc.text('Fixture & Programación Oficial', 14, yAfterStandings + 10);
    autoTable(doc, {
      startY: yAfterStandings + 14,
      head: [['Fecha', 'Día / Hora', 'Local', 'Res.', 'Visitante', 'Sede', 'Árbitro']],
      body: tournament.matches.slice(0, 32).map((m) => [
        m.roundLabel,
        `${m.dateStr} ${m.timeStr}`,
        teamMap.get(m.homeTeamId || '')?.name || 'Por definir',
        m.homeScore !== '' && m.awayScore !== '' ? `${m.homeScore} - ${m.awayScore}` : 'vs',
        teamMap.get(m.awayTeamId || '')?.name || 'Por definir',
        m.venue,
        m.referee || '-',
      ]),
      styles: { fontSize: 7.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
  }

  doc.save(`${tournament.name.replace(/\s+/g, '_')}_FixturePRO.pdf`);
}

export function exportTournamentProCSV(
  tournament: TorneoProRecord,
  standings: TorneoProStandingRow[]
): void {
  const teamMap = new Map(tournament.teams.map((t) => [t.id, t]));
  const lines: string[] = [
    `TORNEO,${tournament.name},${tournament.discipline},${tournament.category},${tournament.format}`,
    'POS,EQUIPO,ZONA,PJ,G,E,P,GF,GC,DG,PTS',
    ...standings.map((r) =>
      [r.pos, `"${r.name}"`, r.zone, r.pj, r.g, r.e, r.p, r.gf, r.gc, r.dg, r.pts].join(',')
    ),
    '',
    'FECHA,DIA,HORA,LOCAL,GOLES_LOC,GOLES_VIS,VISITANTE,CANCHA,ARBITRO,ESTADO',
    ...tournament.matches.map((m) =>
      [
        `"${m.roundLabel}"`,
        m.dateStr,
        m.timeStr,
        `"${teamMap.get(m.homeTeamId || '')?.name || 'Por definir'}"`,
        m.homeScore,
        m.awayScore,
        `"${teamMap.get(m.awayTeamId || '')?.name || 'Por definir'}"`,
        `"${m.venue}"`,
        `"${m.referee}"`,
        m.status,
      ].join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${tournament.name.replace(/\s+/g, '_')}_FixturePRO.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function makeDefaultColorForIndex(idx: number): string {
  return TEAM_COLOR_PALETTE[idx % TEAM_COLOR_PALETTE.length];
}
