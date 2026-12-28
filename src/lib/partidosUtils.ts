import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ModuleItem } from '../types/sportpro';

export type MatchPhase = 'Previa' | '1T' | 'ET' | '2T' | 'Alargue' | 'Penales' | 'Final';
export type MatchVenue = 'Local' | 'Visitante' | 'Neutral';
export type MatchFormation = '4-3-3' | '4-4-2' | '3-5-2' | '4-2-3-1' | '5-3-2';
export type MatchEventType = 'gol' | 'gol_rival' | 'asistencia' | 'amarilla' | 'roja' | 'cambio' | 'lesion' | 'nota';
export type WeatherType = 'Despejado' | 'Nublado' | 'Lluvia' | 'Calor Intenso' | 'Viento';

export interface MatchEvent {
  id: string;
  minute: number;
  phase: MatchPhase;
  type: MatchEventType;
  playerName: string;
  secondaryPlayerName?: string;
  note?: string;
  createdAt: string;
}

export interface MatchPlayerSlot {
  id: string;
  name: string;
  shirtNumber: number;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  role: 'titular' | 'suplente' | 'no_convocado';
  pitchSlotIndex?: number;
  minutesPlayed: number;
  rating: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  medicalOk: boolean;
  note?: string;
}

export interface MatchTeamStats {
  possessionHome: number;
  shotsHome: number;
  shotsAway: number;
  shotsOnTargetHome: number;
  shotsOnTargetAway: number;
  cornersHome: number;
  cornersAway: number;
  foulsHome: number;
  foulsAway: number;
  passAccuracyHome: number;
  highRecoveriesHome: number;
  xgHome: number;
  xgAway: number;
}

export interface MatchChecklistState {
  planilla: boolean;
  indumentaria: boolean;
  arbitros: boolean;
  hidratacion: boolean;
  balones: boolean;
  seguridad: boolean;
}

export interface ShotRecord {
  id: string;
  team: 'home' | 'away';
  x: number;
  y: number;
  outcome: 'gol' | 'al_arco' | 'desviado' | 'bloqueado';
  playerName: string;
  minute: number;
  xg: number;
}

export interface PenaltyKick {
  round: number;
  team: 'home' | 'away';
  taker: string;
  result: 'pending' | 'scored' | 'missed';
}

export interface LeagueStandingRow {
  pos: number;
  team: string;
  pj: number;
  g: number;
  e: number;
  p: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
  isClub?: boolean;
  isRival?: boolean;
}

export interface SeasonPlayerLeader {
  name: string;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  matches: number;
  minutes: number;
  goals: number;
  assists: number;
  yellows: number;
  reds: number;
  avgRating: number;
}

export interface MatchSheet {
  id: string;
  institutionId: string;
  linkedModuleItemId?: string;
  competition: string;
  matchdayLabel: string;
  category: string;
  dateStr: string;
  kickoffTime: string;
  stadium: string;
  venue: MatchVenue;
  rivalName: string;
  rivalFormation: MatchFormation;
  rivalForm: string;
  rivalKeyThreats: string;
  tacticalPlan: string;
  formation: MatchFormation;
  phase: MatchPhase;
  clockSeconds: number;
  homeScore: number;
  awayScore: number;
  subsUsed?: number;
  subWindowsUsed?: number;
  shotsMap?: ShotRecord[];
  penalties?: PenaltyKick[];
  refereeMain: string;
  refereeAssist1: string;
  refereeAssist2: string;
  refereeFourth: string;
  refereeRating: number;
  weather: WeatherType;
  temperatureC: number;
  arrivalTime: string;
  attendanceCount: number;
  checklist: MatchChecklistState;
  stats: MatchTeamStats;
  events: MatchEvent[];
  squad: MatchPlayerSlot[];
  postMatchSummary: string;
  updatedAt: string;
}

export const FORMATION_LAYOUTS: Record<
  MatchFormation,
  Array<{ label: string; pos: 'ARQ' | 'DEF' | 'MED' | 'DEL'; x: number; y: number }>
> = {
  '4-3-3': [
    { label: 'ARQ', pos: 'ARQ', x: 8, y: 50 },
    { label: 'LD', pos: 'DEF', x: 25, y: 17 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 39 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 61 },
    { label: 'LI', pos: 'DEF', x: 25, y: 83 },
    { label: 'MCD', pos: 'MED', x: 44, y: 50 },
    { label: 'MC', pos: 'MED', x: 52, y: 27 },
    { label: 'MC', pos: 'MED', x: 52, y: 73 },
    { label: 'ED', pos: 'DEL', x: 76, y: 20 },
    { label: 'DC', pos: 'DEL', x: 82, y: 50 },
    { label: 'EI', pos: 'DEL', x: 76, y: 80 },
  ],
  '4-4-2': [
    { label: 'ARQ', pos: 'ARQ', x: 8, y: 50 },
    { label: 'LD', pos: 'DEF', x: 25, y: 16 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 38 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 62 },
    { label: 'LI', pos: 'DEF', x: 25, y: 84 },
    { label: 'MD', pos: 'MED', x: 52, y: 17 },
    { label: 'MC', pos: 'MED', x: 47, y: 39 },
    { label: 'MC', pos: 'MED', x: 47, y: 61 },
    { label: 'MI', pos: 'MED', x: 52, y: 83 },
    { label: 'DC', pos: 'DEL', x: 79, y: 37 },
    { label: 'DC', pos: 'DEL', x: 79, y: 63 },
  ],
  '3-5-2': [
    { label: 'ARQ', pos: 'ARQ', x: 8, y: 50 },
    { label: 'DFC', pos: 'DEF', x: 23, y: 24 },
    { label: 'LIB', pos: 'DEF', x: 20, y: 50 },
    { label: 'DFC', pos: 'DEF', x: 23, y: 76 },
    { label: 'CAR', pos: 'MED', x: 49, y: 13 },
    { label: 'MC', pos: 'MED', x: 46, y: 36 },
    { label: 'MCO', pos: 'MED', x: 57, y: 50 },
    { label: 'MC', pos: 'MED', x: 46, y: 64 },
    { label: 'CAR', pos: 'MED', x: 49, y: 87 },
    { label: 'DC', pos: 'DEL', x: 80, y: 38 },
    { label: 'DC', pos: 'DEL', x: 80, y: 62 },
  ],
  '4-2-3-1': [
    { label: 'ARQ', pos: 'ARQ', x: 8, y: 50 },
    { label: 'LD', pos: 'DEF', x: 25, y: 16 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 38 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 62 },
    { label: 'LI', pos: 'DEF', x: 25, y: 84 },
    { label: 'MCD', pos: 'MED', x: 43, y: 37 },
    { label: 'MCD', pos: 'MED', x: 43, y: 63 },
    { label: 'MP', pos: 'MED', x: 63, y: 50 },
    { label: 'ED', pos: 'DEL', x: 66, y: 20 },
    { label: 'EI', pos: 'DEL', x: 66, y: 80 },
    { label: 'DC', pos: 'DEL', x: 83, y: 50 },
  ],
  '5-3-2': [
    { label: 'ARQ', pos: 'ARQ', x: 8, y: 50 },
    { label: 'CAR', pos: 'DEF', x: 28, y: 13 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 32 },
    { label: 'LIB', pos: 'DEF', x: 20, y: 50 },
    { label: 'DFC', pos: 'DEF', x: 22, y: 68 },
    { label: 'CAR', pos: 'DEF', x: 28, y: 87 },
    { label: 'MC', pos: 'MED', x: 51, y: 28 },
    { label: 'MCD', pos: 'MED', x: 46, y: 50 },
    { label: 'MC', pos: 'MED', x: 51, y: 72 },
    { label: 'DC', pos: 'DEL', x: 78, y: 38 },
    { label: 'DC', pos: 'DEL', x: 78, y: 62 },
  ],
};

function inferPos(text: string, idx: number): 'ARQ' | 'DEF' | 'MED' | 'DEL' {
  const low = text.toLowerCase();
  if (low.includes('arq') || low.includes('gk') || low.includes('porter')) return 'ARQ';
  if (low.includes('def') || low.includes('lat') || low.includes('cent')) return 'DEF';
  if (low.includes('med') || low.includes('vol') || low.includes('piv')) return 'MED';
  if (low.includes('del') || low.includes('ext') || low.includes('ata')) return 'DEL';
  if (idx === 0 || idx === 11) return 'ARQ';
  if (idx <= 4 || idx === 12 || idx === 13) return 'DEF';
  if (idx <= 7 || (idx >= 14 && idx <= 16)) return 'MED';
  return 'DEL';
}

export function buildMatchSquadFromPersonas(personas: ModuleItem[]): MatchPlayerSlot[] {
  const active = personas.filter((p) => !p.deleted);
  if (active.length === 0) return [];
  const baseList = active.slice(0, 18).map((p, idx) => ({
    name: p.title.split('—')[0].split('·')[0].trim().slice(0, 24),
    shirtNumber: idx + 1,
    position: inferPos(`${p.category ?? ''} ${p.subtitle ?? ''} ${p.title}`, idx),
    medicalOk: !`${p.status ?? ''}`.toLowerCase().includes('lesion'),
  }));

  return baseList.map((p, idx) => ({
    id: `pl_${idx + 1}`,
    name: p.name,
    shirtNumber: p.shirtNumber,
    position: p.position,
    role: idx < 11 ? 'titular' : 'suplente',
    pitchSlotIndex: idx < 11 ? idx : undefined,
    minutesPlayed: 0,
    rating: 0,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    medicalOk: p.medicalOk,
  }));
}

export function buildDefaultMatchSheets(_institutionId: string, _personas: ModuleItem[]): MatchSheet[] {
  return [];
}

const STORAGE_KEY_PREFIX = 'sportpro_partidos_sheets_v1_';

export function loadMatchSheets(institutionId: string, _personas: ModuleItem[]): MatchSheet[] {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as MatchSheet[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback limpio
  }
  return [];
}

export function saveMatchSheets(institutionId: string, sheets: MatchSheet[]): void {
  try {
    setCloudLocalItem(`${STORAGE_KEY_PREFIX}${institutionId}`, JSON.stringify(sheets));
  } catch {
    // ignore quota error
  }
}

export function formatMatchClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function exportMatchActaPDF(sheet: MatchSheet, institutionName: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 36, 'F');
  doc.setTextColor(16, 185, 129);
  doc.setFontSize(9.5);
  doc.text(`ACTA OFICIAL DE PARTIDO · ${sheet.competition.toUpperCase()} (${sheet.matchdayLabel.toUpperCase()})`, 14, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  const scoreHeadline =
    sheet.venue === 'Visitante'
      ? `${sheet.rivalName} ${sheet.awayScore} - ${sheet.homeScore} ${institutionName}`
      : `${institutionName} ${sheet.homeScore} - ${sheet.awayScore} ${sheet.rivalName}`;
  doc.text(scoreHeadline, 14, 21);

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${sheet.category} · ${sheet.dateStr} ${sheet.kickoffTime}hs · ${sheet.stadium} (${sheet.venue}) · Estado: ${sheet.phase}`,
    14,
    29
  );

  autoTable(doc, {
    startY: 42,
    head: [['Estadística', institutionName, sheet.rivalName]],
    body: [
      ['Posesión de balón', `${sheet.stats.possessionHome}%`, `${100 - sheet.stats.possessionHome}%`],
      ['Remates totales (al arco)', `${sheet.stats.shotsHome} (${sheet.stats.shotsOnTargetHome})`, `${sheet.stats.shotsAway} (${sheet.stats.shotsOnTargetAway})`],
      ['Goles Esperados (xG)', `${sheet.stats.xgHome.toFixed(2)}`, `${sheet.stats.xgAway.toFixed(2)}`],
      ['Córners / Faltas', `${sheet.stats.cornersHome} / ${sheet.stats.foulsHome}`, `${sheet.stats.cornersAway} / ${sheet.stats.foulsAway}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129], textColor: [15, 23, 42] },
    styles: { fontSize: 8.5 },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 90;

  autoTable(doc, {
    startY: y1 + 6,
    head: [['Min', 'Fase', 'Incidencia', 'Protagonista', 'Detalle']],
    body:
      sheet.events.length > 0
        ? sheet.events.map((ev) => [
            `${ev.minute}'`,
            ev.phase,
            ev.type.toUpperCase(),
            ev.secondaryPlayerName ? `${ev.playerName} ↔ ${ev.secondaryPlayerName}` : ev.playerName,
            ev.note ?? '—',
          ])
        : [['—', sheet.phase, 'Sin incidencias registradas', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
    styles: { fontSize: 8 },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 140;

  autoTable(doc, {
    startY: y2 + 6,
    head: [['#', 'Futbolista', 'Pos', 'Rol', 'Min', 'G/A', 'Tarjetas', 'Puntaje']],
    body: sheet.squad
      .filter((p) => p.role !== 'no_convocado')
      .map((p) => [
        `#${p.shirtNumber}`,
        p.name,
        p.position,
        p.role === 'titular' ? 'Titular' : 'Suplente',
        `${p.minutesPlayed}'`,
        `${p.goals}/${p.assists}`,
        `A:${p.yellowCards} R:${p.redCards}`,
        p.minutesPlayed > 0 ? p.rating.toFixed(1) : '—',
      ]),
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
    styles: { fontSize: 8 },
  });

  doc.save(`acta_partido_${sheet.rivalName.replace(/\s+/g, '_').toLowerCase()}_${sheet.dateStr}.pdf`);
}

export function exportSeasonMatchesCSV(sheets: MatchSheet[], institutionName: string): void {
  const header = ['Fecha', 'Competicion', 'Instancia', 'Categoria', 'Condicion', 'Rival', 'GolesFavor', 'GolesContra', 'Estado', 'Estadio', 'xG_Favor', 'xG_Contra'];
  const rows = sheets.map((s) => [
    s.dateStr,
    s.competition,
    s.matchdayLabel,
    s.category,
    s.venue,
    s.rivalName,
    String(s.homeScore),
    String(s.awayScore),
    s.phase,
    s.stadium,
    s.stats.xgHome.toFixed(2),
    s.stats.xgAway.toFixed(2),
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `partidos_${institutionName.replace(/\s+/g, '_').toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Compute geometric xG on attacking half-pitch (goal centered at x=50, y=4)
export function computeShotXG(xPct: number, yPct: number): number {
  const dx = Math.abs(xPct - 50) * 0.68; // meters laterally
  const dy = Math.max(1.5, (yPct - 4) * 0.52); // meters from goal line
  const dist = Math.hypot(dx, dy);
  const angleFactor = Math.max(0.22, 1 - Math.abs(xPct - 50) / 55);
  const raw = Math.exp(-dist / 12.5) * angleFactor * 0.85;
  return Number(Math.max(0.02, Math.min(0.88, raw)).toFixed(2));
}

export function createDefaultPenaltyShootout(squad: MatchPlayerSlot[]): PenaltyKick[] {
  const takers = squad.filter((p) => p.role === 'titular').slice(-5);
  const kicks: PenaltyKick[] = [];
  for (let round = 1; round <= 5; round += 1) {
    kicks.push({
      round,
      team: 'home',
      taker: takers[round - 1]?.name ?? `Ejecutante #${round}`,
      result: 'pending',
    });
    kicks.push({
      round,
      team: 'away',
      taker: `Rival #${round}`,
      result: 'pending',
    });
  }
  return kicks;
}

export function buildLiveLeagueStandings(
  institutionName: string,
  sheets: MatchSheet[],
  activeMatch: MatchSheet | null
): LeagueStandingRow[] {
  const playedOrLive = sheets.filter((s) => s.phase !== 'Previa');
  if (playedOrLive.length === 0) {
    return [];
  }

  const activeRival = activeMatch?.rivalName ?? '';
  let clubG = 0;
  let clubE = 0;
  let clubP = 0;
  let clubGF = 0;
  let clubGC = 0;

  const rivalStatsMap = new Map<
    string,
    { pj: number; g: number; e: number; p: number; gf: number; gc: number }
  >();

  playedOrLive.forEach((m) => {
    clubGF += m.homeScore;
    clubGC += m.awayScore;
    if (m.homeScore > m.awayScore) clubG += 1;
    else if (m.homeScore === m.awayScore) clubE += 1;
    else clubP += 1;

    const rName = (m.rivalName || '').trim();
    if (!rName) return;
    const prev = rivalStatsMap.get(rName) ?? { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0 };
    prev.pj += 1;
    prev.gf += m.awayScore;
    prev.gc += m.homeScore;
    if (m.awayScore > m.homeScore) prev.g += 1;
    else if (m.awayScore === m.homeScore) prev.e += 1;
    else prev.p += 1;
    rivalStatsMap.set(rName, prev);
  });

  const clubRow: LeagueStandingRow = {
    pos: 1,
    team: institutionName,
    pj: playedOrLive.length,
    g: clubG,
    e: clubE,
    p: clubP,
    gf: clubGF,
    gc: clubGC,
    dg: clubGF - clubGC,
    pts: clubG * 3 + clubE,
    isClub: true,
  };

  const rivalRows: LeagueStandingRow[] = Array.from(rivalStatsMap.entries()).map(([team, s]) => ({
    pos: 1,
    team,
    pj: s.pj,
    g: s.g,
    e: s.e,
    p: s.p,
    gf: s.gf,
    gc: s.gc,
    dg: s.gf - s.gc,
    pts: s.g * 3 + s.e,
    isRival: Boolean(activeRival && team.toLowerCase() === activeRival.toLowerCase()),
  }));

  const rows: LeagueStandingRow[] = [clubRow, ...rivalRows];
  rows.sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf);
  return rows.map((r, idx) => ({ ...r, pos: idx + 1 }));
}

export function buildSeasonPlayerLeaders(sheets: MatchSheet[]): SeasonPlayerLeader[] {
  const map: Record<
    string,
    {
      name: string;
      position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
      matches: number;
      minutes: number;
      goals: number;
      assists: number;
      yellows: number;
      reds: number;
      ratingSum: number;
      ratingCount: number;
    }
  > = {};

  sheets
    .filter((s) => s.phase !== 'Previa')
    .forEach((s) => {
      s.squad.forEach((p) => {
        if (p.role === 'no_convocado' && p.minutesPlayed === 0) return;
        if (!map[p.name]) {
          map[p.name] = {
            name: p.name,
            position: p.position,
            matches: 0,
            minutes: 0,
            goals: 0,
            assists: 0,
            yellows: 0,
            reds: 0,
            ratingSum: 0,
            ratingCount: 0,
          };
        }
        const entry = map[p.name];
        if (p.minutesPlayed > 0) {
          entry.matches += 1;
          entry.minutes += p.minutesPlayed;
          entry.ratingSum += p.rating;
          entry.ratingCount += 1;
        }
        entry.goals += p.goals;
        entry.assists += p.assists;
        entry.yellows += p.yellowCards;
        entry.reds += p.redCards;
      });
    });

  return Object.values(map)
    .map((m) => ({
      name: m.name,
      position: m.position,
      matches: m.matches,
      minutes: m.minutes,
      goals: m.goals,
      assists: m.assists,
      yellows: m.yellows,
      reds: m.reds,
      avgRating: m.ratingCount > 0 ? Number((m.ratingSum / m.ratingCount).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists || b.avgRating - a.avgRating);
}

export function formatWhatsAppMatchBrief(sheet: MatchSheet, institutionName: string): string {
  const starters = sheet.squad
    .filter((p) => p.role === 'titular')
    .map((p) => `#${p.shirtNumber} ${p.name}`)
    .join(', ');
  const goals = sheet.events
    .filter((e) => e.type === 'gol')
    .map((e) => `${e.playerName} (${e.minute}')`)
    .join(', ');

  return [
    `⚽ *${sheet.competition} — ${sheet.matchdayLabel}*`,
    `🏟 ${institutionName} ${sheet.homeScore} - ${sheet.awayScore} ${sheet.rivalName} (${sheet.phase})`,
    `📅 ${sheet.dateStr} · ${sheet.kickoffTime}hs · ${sheet.stadium}`,
    goals ? `🥅 Goles: ${goals}` : '',
    `📋 XI Titular (${sheet.formation}): ${starters}`,
    `📊 xG: ${sheet.stats.xgHome.toFixed(2)} - ${sheet.stats.xgAway.toFixed(2)} · Posesión: ${sheet.stats.possessionHome}%`,
  ]
    .filter(Boolean)
    .join('\n');
}

