import { CentralPersonRecord } from './personasFirestore';
import { MatchPlayerSlot, MatchSheet } from './partidosUtils';
import { EvaluationTestRecord, KineInjuryCase, WellnessCheckIn } from './saludUtils';
import { StoredAttendanceSystem } from './attendanceQuickSync';

export type ConvocatoriaEventType = 'Partido' | 'Torneo' | 'Entrenamiento especial';

/**
 * 🟢 Convocado | 🟡 Suplente | 🔴 No convocado | ⚪ Pendiente de confirmación
 */
export type ConvocatoriaSelectionStatus =
  | 'convocado'
  | 'suplente'
  | 'no_convocado'
  | 'pendiente';

/**
 * 📱 Confirmación del jugador:
 * ⏳ Pendiente | ✅ Confirmado | ❌ No asistirá
 */
export type ConvocatoriaRsvpStatus = 'pendiente' | 'confirmado' | 'no_asiste';

export type ConvocatoriaTacticalRole = 'titular' | 'suplente';

export type ConvocatoriaAttendanceOutcome = 'pendiente' | 'asistio' | 'no_asistio';

export type SquadSuggestionObjective =
  | 'equilibrado'
  | 'rendimiento'
  | 'asistencia'
  | 'desarrollo';

export interface ConvocatoriaPlayerEntry {
  personId: string;
  linkedUserId?: string;
  name: string;
  dorsal: number;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  positionLabel?: string;
  selectionStatus: ConvocatoriaSelectionStatus;
  rsvpStatus: ConvocatoriaRsvpStatus;
  rsvpUpdatedAtISO?: string;
  declineReason?: string;
  tacticalRole: ConvocatoriaTacticalRole;
  minutesPlayed: number;
  attendanceOutcome: ConvocatoriaAttendanceOutcome;
  dtObservation: string;
  replacedFromPersonId?: string;
  replacedFromName?: string;
  selectionReason?: string;
}

export interface ConvocatoriaMemberRsvp {
  uid: string;
  personId?: string;
  playerName: string;
  status: ConvocatoriaRsvpStatus;
  reason?: string;
  updatedAtISO: string;
}

export interface ConvocatoriaRecord {
  id: string;
  institutionId: string;
  ownerUid: string;
  ownerName: string;
  linkedMatchId?: string;
  eventType: ConvocatoriaEventType;
  title: string;
  category: string;
  discipline: string;
  localTeam: string;
  visitorTeam: string;
  dateISO: string;
  dateLabel: string;
  matchTime: string;
  presentationTime: string;
  venue: string;
  attire: string;
  targetSquadSize: number;
  status: 'Abierta' | 'Cerrada' | 'Finalizada';
  matchResult: string;
  dtSummaryObservation: string;
  whatsappGreeting: string;
  whatsappImportantNote: string;
  whatsappChecklist: string[];
  players: ConvocatoriaPlayerEntry[];
  memberRsvps: Record<string, ConvocatoriaMemberRsvp>;
  createdAtISO: string;
  updatedAtISO: string;
}

export const DEFAULT_WHATSAPP_GREETING =
  '¡Buenas Tardes, familia paso lista de citados para mañana Domingo!';

export const DEFAULT_WHATSAPP_IMPORTANT =
  'Ser Puntuales y llevar una botellita de agua';

export const DEFAULT_WHATSAPP_CHECKLIST: string[] = [
  '🛡️ Canilleras',
  '🧦 Medias Negras',
  '🪪 DNI',
  '💧 Botellita de agua',
];

export const SELECTION_STATUS_META: Record<
  ConvocatoriaSelectionStatus,
  { label: string; dot: string; short: string; toneClass: string }
> = {
  convocado: {
    label: 'Convocado',
    dot: '🟢',
    short: 'Convocado',
    toneClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500',
  },
  suplente: {
    label: 'Suplente',
    dot: '🟡',
    short: 'Suplente',
    toneClass: 'bg-amber-500/15 border-amber-500/40 text-amber-500',
  },
  no_convocado: {
    label: 'No convocado',
    dot: '🔴',
    short: 'No conv.',
    toneClass: 'bg-rose-500/15 border-rose-500/40 text-rose-500',
  },
  pendiente: {
    label: 'Pendiente de confirmación',
    dot: '⚪',
    short: 'Pendiente',
    toneClass: 'bg-slate-500/15 border-slate-500/40 text-slate-400',
  },
};

export const RSVP_STATUS_META: Record<
  ConvocatoriaRsvpStatus,
  { label: string; icon: string; toneClass: string }
> = {
  confirmado: {
    label: 'Confirmado',
    icon: '✅',
    toneClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500',
  },
  pendiente: {
    label: 'Pendiente',
    icon: '⏳',
    toneClass: 'bg-amber-500/15 border-amber-500/40 text-amber-500',
  },
  no_asiste: {
    label: 'No asistirá',
    icon: '❌',
    toneClass: 'bg-rose-500/15 border-rose-500/40 text-rose-500',
  },
};

export function inferPlayerPosition(rawText?: string, index = 0): 'ARQ' | 'DEF' | 'MED' | 'DEL' {
  const low = (rawText || '').toLowerCase();
  if (low.includes('arq') || low.includes('porter') || low.includes('gk') || low.includes('golero')) {
    return 'ARQ';
  }
  if (
    low.includes('def') ||
    low.includes('lat') ||
    low.includes('cent') ||
    low.includes('zagu') ||
    low.includes('carri')
  ) {
    return 'DEF';
  }
  if (
    low.includes('del') ||
    low.includes('ata') ||
    low.includes('extr') ||
    low.includes('punt') ||
    low.includes('9') ||
    low.includes('defin')
  ) {
    return 'DEL';
  }
  if (
    low.includes('med') ||
    low.includes('vol') ||
    low.includes('engan') ||
    low.includes('armad') ||
    low.includes('piv')
  ) {
    return 'MED';
  }
  const cycle: Array<'ARQ' | 'DEF' | 'MED' | 'DEL'> = ['ARQ', 'DEF', 'MED', 'DEL'];
  return cycle[index % cycle.length];
}

export function formatSpanishDateLabel(dateISO: string): string {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO || 'A confirmar';
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const dayName = days[dt.getDay()] || 'Día';
  return `${dayName} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function subtractMinutesFromHHMM(hhmm: string, minutesToSubtract: number): string {
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return hhmm || '14:30';
  const h = Number(match[1]);
  const m = Number(match[2]);
  const total = ((h * 60 + m - minutesToSubtract) % 1440 + 1440) % 1440;
  const outH = Math.floor(total / 60);
  const outM = total % 60;
  return `${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`;
}

/**
 * Merges `memberRsvps` (UID-keyed member self-responses in Firestore) with DT's `players` list
 * so any athlete confirmation/rejection immediately reflects in the effective squad state.
 */
export function resolveEffectivePlayers(conv: ConvocatoriaRecord): ConvocatoriaPlayerEntry[] {
  const rsvpEntries = Object.values(conv.memberRsvps || {});
  if (rsvpEntries.length === 0) return conv.players;

  return conv.players.map((p) => {
    const matchedRsvp =
      (p.linkedUserId && conv.memberRsvps?.[p.linkedUserId]) ||
      rsvpEntries.find(
        (r) =>
          (r.personId && r.personId === p.personId) ||
          r.playerName.trim().toLowerCase() === p.name.trim().toLowerCase()
      );
    if (!matchedRsvp) return p;

    // Respect whichever update is more recent if timestamps exist; otherwise prefer member RSVP
    const memberTs = Date.parse(matchedRsvp.updatedAtISO || '') || 0;
    const entryTs = Date.parse(p.rsvpUpdatedAtISO || '') || 0;
    if (entryTs > memberTs) return p;

    return {
      ...p,
      rsvpStatus: matchedRsvp.status,
      rsvpUpdatedAtISO: matchedRsvp.updatedAtISO,
      declineReason: matchedRsvp.reason || p.declineReason,
      attendanceOutcome:
        matchedRsvp.status === 'no_asiste' && p.attendanceOutcome === 'pendiente'
          ? 'no_asistio'
          : p.attendanceOutcome,
    };
  });
}

export interface ConvocatoriaControlMetrics {
  calledCount: number;
  targetCount: number;
  titularesCount: number;
  suplentesCount: number;
  pendientesSeleccionCount: number;
  noConvocadosCount: number;
  confirmadosCount: number;
  pendientesRsvpCount: number;
  noAsistiranCount: number;
  replacementNeeded: ConvocatoriaPlayerEntry[];
}

function escapeRegExpLiteral(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatCategoryFirstCallupTitle(
  title: string,
  category?: string,
  eventType?: string
): string {
  const cleanTitle = (title || '').trim();
  const cleanCat = (category || '').trim();
  const cleanType = (eventType || 'Partido').trim();
  if (!cleanCat) return cleanTitle || cleanType;
  if (!cleanTitle) return `${cleanCat} — ${cleanType}`;
  if (cleanTitle.toLowerCase().startsWith(cleanCat.toLowerCase())) {
    return cleanTitle;
  }
  const trailingCatPattern = new RegExp(`\\s*[—\\-·|]\\s*${escapeRegExpLiteral(cleanCat)}$`, 'i');
  const stripped = cleanTitle.replace(trailingCatPattern, '').trim();
  return `${cleanCat} — ${stripped || cleanType}`;
}

export function computeConvocatoriaControl(conv: ConvocatoriaRecord): ConvocatoriaControlMetrics {
  const players = resolveEffectivePlayers(conv);
  const cited = players.filter((p) => p.selectionStatus !== 'no_convocado');
  const titulares = players.filter((p) => p.selectionStatus === 'convocado');
  const suplentes = players.filter((p) => p.selectionStatus === 'suplente');
  const pendientesSel = players.filter((p) => p.selectionStatus === 'pendiente');
  const noConv = players.filter((p) => p.selectionStatus === 'no_convocado');

  const confirmados = cited.filter((p) => p.rsvpStatus === 'confirmado');
  const pendientesRsvp = cited.filter((p) => p.rsvpStatus === 'pendiente');
  const noAsisten = cited.filter((p) => p.rsvpStatus === 'no_asiste');

  return {
    calledCount: cited.length,
    targetCount: Math.max(1, conv.targetSquadSize || 18),
    titularesCount: titulares.length,
    suplentesCount: suplentes.length,
    pendientesSeleccionCount: pendientesSel.length,
    noConvocadosCount: noConv.length,
    confirmadosCount: confirmados.length,
    pendientesRsvpCount: pendientesRsvp.length,
    noAsistiranCount: noAsisten.length,
    replacementNeeded: noAsisten,
  };
}

/**
 * Generates the exact requested WhatsApp message format:
 *
 * ¡Buenas Tardes, familia paso lista de citados para mañana Domingo!
 *
 * ⚽Local🆚 Visitante
 * 🏟️  Lugar: Es donde se juega
 * ⏰ Estar a las 15:10 hs.
 *
 * 💧 IMPORTANTE: Ser Puntuales y llevar una botellita de agua
 *
 * 📋 CONVOCADOS:
 * - ...
 * ⚠️ NO OLVIDAR:
 *
 * 🛡️ Canilleras
 * 🧦 Medias Negras
 * 🪪 DNI
 * 💧 Botellita de agua
 */
export function formatConvocatoriaWhatsApp(
  conv: ConvocatoriaRecord,
  options?: {
    includeSuplentesTag?: boolean;
    includeDorsal?: boolean;
    excludeDeclined?: boolean;
  }
): string {
  const effectivePlayers = resolveEffectivePlayers(conv);
  const excludeDeclined = options?.excludeDeclined ?? true;
  const cited = effectivePlayers
    .filter((p) => {
      if (p.selectionStatus === 'no_convocado') return false;
      if (excludeDeclined && p.rsvpStatus === 'no_asiste') return false;
      return true;
    })
    .slice()
    .sort((a, b) => {
      const rank = (s: ConvocatoriaSelectionStatus) =>
        s === 'convocado' ? 0 : s === 'suplente' ? 1 : 2;
      const rDiff = rank(a.selectionStatus) - rank(b.selectionStatus);
      if (rDiff !== 0) return rDiff;
      return a.dorsal - b.dorsal;
    });

  const greeting = (conv.whatsappGreeting || DEFAULT_WHATSAPP_GREETING).trim();
  const local = (conv.localTeam || 'Local').trim();
  const visitor = (conv.visitorTeam || 'Visitante').trim();
  const venue = (conv.venue || 'Estadio principal').trim();
  const presentation = (conv.presentationTime || '15:10')
    .trim()
    .replace(/\s*hs\.?$/i, '');
  const important = (conv.whatsappImportantNote || DEFAULT_WHATSAPP_IMPORTANT).trim();
  const checklist =
    conv.whatsappChecklist && conv.whatsappChecklist.length > 0
      ? conv.whatsappChecklist.filter((item) => item.trim().length > 0)
      : DEFAULT_WHATSAPP_CHECKLIST;

  const playerLines =
    cited.length > 0
      ? cited.map((p) => {
          const dorsalPrefix = options?.includeDorsal ? `#${p.dorsal} ` : '';
          const supSuffix =
            options?.includeSuplentesTag && p.selectionStatus === 'suplente'
              ? ' (Suplente)'
              : '';
          return `- ${dorsalPrefix}${p.name}${supSuffix}`;
        })
      : ['- Lista en confirmación'];

  const lines = [
    greeting,
    '',
    `⚽${local}🆚 ${visitor}`,
    `🏟️  Lugar: ${venue}`,
    `⏰ Estar a las ${presentation} hs.`,
    '',
    `💧 IMPORTANTE: ${important}`,
    '',
    '📋 CONVOCADOS:',
    ...playerLines,
    '⚠️ NO OLVIDAR:',
    '',
    ...checklist,
  ];

  return lines.join('\n');
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/* ============================================================================
   Differential Feature: 🤖 "Sugerir plantel" (Deterministic Multi-Factor Engine)
   ============================================================================ */

export interface SquadSuggestionInputs {
  persons: CentralPersonRecord[];
  category?: string;
  discipline?: string;
  targetCount: number;
  objective?: SquadSuggestionObjective;
  evaluations?: EvaluationTestRecord[];
  injuries?: KineInjuryCase[];
  wellnessLogs?: WellnessCheckIn[];
  matchSheets?: MatchSheet[];
  attendanceSystem?: StoredAttendanceSystem | null;
  previousConvocatorias?: ConvocatoriaRecord[];
}

export interface SquadSuggestionCandidate {
  person: CentralPersonRecord;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  dorsal: number;
  eligible: boolean;
  ineligibleReason?: string;
  totalScore: number;
  breakdown: {
    attendanceScore: number;
    evaluationScore: number;
    performanceScore: number;
    availabilityScore: number;
    objectiveScore: number;
  };
  recommendedSelection: ConvocatoriaSelectionStatus;
  recommendedRole: ConvocatoriaTacticalRole;
  reasons: string[];
}

export interface SquadSuggestionResult {
  candidates: SquadSuggestionCandidate[];
  proposedEntries: ConvocatoriaPlayerEntry[];
  summaryText: string;
}

function normalizeNameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function computeSquadSuggestion(inputs: SquadSuggestionInputs): SquadSuggestionResult {
  const {
    persons,
    category,
    discipline,
    targetCount = 18,
    objective = 'equilibrado',
    evaluations = [],
    injuries = [],
    wellnessLogs = [],
    matchSheets = [],
    attendanceSystem,
    previousConvocatorias = [],
  } = inputs;

  // Filter athletes (Deportista / Socio Gym if no Deportista)
  const athletePool = persons.filter((p) => p.profileKind === 'Deportista');
  const basePool = athletePool.length > 0 ? athletePool : persons;

  const categoryPool =
    category && category !== 'Todas'
      ? basePool.filter(
          (p) =>
            normalizeNameKey(p.categoryName) === normalizeNameKey(category) ||
            (discipline && normalizeNameKey(p.primaryDiscipline) === normalizeNameKey(discipline))
        )
      : basePool;

  const workingPool = categoryPool.length >= Math.min(8, targetCount) ? categoryPool : basePool;

  // Index real match performance by normalized player name
  const matchPerfByPlayer = new Map<
    string,
    { ratings: number[]; minutes: number; goals: number; assists: number; matches: number }
  >();
  matchSheets.forEach((sheet) => {
    sheet.squad.forEach((slot: MatchPlayerSlot) => {
      if (slot.role === 'no_convocado' && slot.minutesPlayed === 0) return;
      const key = normalizeNameKey(slot.name);
      const cur = matchPerfByPlayer.get(key) || {
        ratings: [],
        minutes: 0,
        goals: 0,
        assists: 0,
        matches: 0,
      };
      if (slot.rating > 0) cur.ratings.push(slot.rating);
      cur.minutes += slot.minutesPlayed || 0;
      cur.goals += slot.goals || 0;
      cur.assists += slot.assists || 0;
      cur.matches += 1;
      matchPerfByPlayer.set(key, cur);
    });
  });

  // Index evaluations by normalized name
  const evalsByPlayer = new Map<string, EvaluationTestRecord[]>();
  evaluations.forEach((ev) => {
    const key = normalizeNameKey(ev.athleteName);
    const list = evalsByPlayer.get(key) || [];
    list.push(ev);
    evalsByPlayer.set(key, list);
  });

  // Index active injuries
  const activeInjuryByPlayer = new Map<string, KineInjuryCase>();
  injuries.forEach((inj) => {
    if (inj.status !== 'Alta Deportiva') {
      activeInjuryByPlayer.set(normalizeNameKey(inj.athleteName), inj);
    }
  });

  // Index latest wellness check-in
  const wellnessByPlayer = new Map<string, WellnessCheckIn>();
  wellnessLogs.forEach((w) => {
    const key = normalizeNameKey(w.athleteName);
    const prev = wellnessByPlayer.get(key);
    if (!prev || w.dateISO >= prev.dateISO) {
      wellnessByPlayer.set(key, w);
    }
  });

  // Index attendance sheet if present
  const attendancePctByPlayer = new Map<string, number>();
  if (attendanceSystem?.players && attendanceSystem.attendanceMatrix) {
    attendanceSystem.players.forEach((ap) => {
      let present = 0;
      let total = 0;
      Object.values(attendanceSystem.attendanceMatrix).forEach((monthMap) => {
        const pCells = monthMap[ap.id];
        if (!pCells) return;
        Object.values(pCells).forEach((cell) => {
          if (!cell.mark) return;
          total += 1;
          if (cell.mark === 'P' || cell.mark === 'T') present += 1;
        });
      });
      if (total > 0) {
        attendancePctByPlayer.set(normalizeNameKey(ap.fullName), Math.round((present / total) * 100));
      }
    });
  }

  // Weights by tactical objective
  const weights =
    objective === 'rendimiento'
      ? { att: 0.18, eval: 0.25, perf: 0.32, avail: 0.17, obj: 0.08 }
      : objective === 'asistencia'
      ? { att: 0.38, eval: 0.14, perf: 0.18, avail: 0.22, obj: 0.08 }
      : objective === 'desarrollo'
      ? { att: 0.25, eval: 0.22, perf: 0.15, avail: 0.2, obj: 0.18 }
      : { att: 0.25, eval: 0.2, perf: 0.22, avail: 0.23, obj: 0.1 };

  const scored: SquadSuggestionCandidate[] = workingPool.map((person, idx) => {
    const key = normalizeNameKey(person.fullName);
    const pos = inferPlayerPosition(person.positionOrSpecialty || person.squadRole, idx);
    const dorsal = Number.parseInt(person.jerseyNumber, 10) || idx + 1;
    const reasons: string[] = [];

    // 1. Availability & Medical Clearance
    const injury = activeInjuryByPlayer.get(key);
    const wellness = wellnessByPlayer.get(key);
    let eligible = true;
    let ineligibleReason: string | undefined;

    if (
      person.status === 'Lesionado' ||
      person.status === 'Suspendido' ||
      person.status === 'Inactivo'
    ) {
      eligible = false;
      ineligibleReason = `Estado actual: ${person.status}`;
    } else if (person.status === 'Rehabilitación' || (injury && injury.status === 'En Rehabilitación')) {
      eligible = false;
      ineligibleReason = injury
        ? `Rehabilitación (${injury.injuryTitle} · Fase ${injury.rtpPhase}/5)`
        : 'En Rehabilitación kinésica';
    } else if (person.medicalBadge === 'Vencido') {
      eligible = false;
      ineligibleReason = 'Apto médico vencido';
    }

    let availabilityScore = Math.max(0, Math.min(100, person.availabilityPct || 85));
    if (person.status === 'Diferenciado') {
      availabilityScore = Math.min(availabilityScore, 55);
      reasons.push('Carga diferenciada (disponibilidad parcial)');
    } else if (person.medicalBadge === 'Vigente' && eligible) {
      availabilityScore = Math.min(100, Math.round(availabilityScore * 0.65 + 35));
      reasons.push('Apto médico vigente');
    }
    if (wellness) {
      availabilityScore = Math.round(availabilityScore * 0.65 + wellness.scorePct * 0.35);
      if (wellness.scorePct >= 80) reasons.push(`Wellness óptimo (${wellness.scorePct}%)`);
    }

    // 2. Attendance (Registry + AttendanceModule + Previous Call-ups)
    const sheetAtt = attendancePctByPlayer.get(key);
    const prevStats = computePlayerConvocatoriaStats(previousConvocatorias, person);
    const prevRate =
      prevStats.asistenciasCount + prevStats.noAsistioCount > 0
        ? Math.round(
            (prevStats.asistenciasCount /
              (prevStats.asistenciasCount + prevStats.noAsistioCount)) *
              100
          )
        : null;

    let attendanceScore = person.attendancePct || 85;
    if (sheetAtt !== undefined) {
      attendanceScore = Math.round(attendanceScore * 0.5 + sheetAtt * 0.5);
    }
    if (prevRate !== null) {
      attendanceScore = Math.round(attendanceScore * 0.7 + prevRate * 0.3);
    }
    if (attendanceScore >= 90) {
      reasons.push(`Asistencia destacada (${attendanceScore}%)`);
    }

    // 3. Evaluations
    const playerEvals = evalsByPlayer.get(key) || [];
    let evaluationScore = person.passportScore || 80;
    if (playerEvals.length > 0) {
      const avgPercentile =
        playerEvals.reduce((acc, ev) => acc + (ev.percentile || 75), 0) / playerEvals.length;
      evaluationScore = Math.round(avgPercentile);
      reasons.push(`Evaluaciones físico-técnicas P${evaluationScore}`);
    }

    // 4. Match Performance
    const mPerf = matchPerfByPlayer.get(key);
    let performanceScore = person.passportScore || 78;
    if (mPerf && mPerf.ratings.length > 0) {
      const avgRating = mPerf.ratings.reduce((a, b) => a + b, 0) / mPerf.ratings.length;
      const contribBonus = Math.min(15, mPerf.goals * 4 + mPerf.assists * 3);
      performanceScore = Math.min(100, Math.round(avgRating * 9 + contribBonus));
      reasons.push(
        `Rendimiento en cancha ${avgRating.toFixed(1)}/10 (${mPerf.minutes}')`
      );
    }

    // 5. Objective & Category Match
    let objectiveScore = 75;
    if (category && normalizeNameKey(person.categoryName) === normalizeNameKey(category)) {
      objectiveScore += 15;
    }
    if (objective === 'desarrollo') {
      const lowMinBonus = !mPerf || mPerf.minutes < 180 ? 15 : 0;
      objectiveScore = Math.min(100, objectiveScore + lowMinBonus);
      if (lowMinBonus > 0) reasons.push('Prioridad rotación / desarrollo');
    } else if (person.squadRole.toLowerCase().includes('titular')) {
      objectiveScore = Math.min(100, objectiveScore + 10);
    }

    const rawTotal =
      attendanceScore * weights.att +
      evaluationScore * weights.eval +
      performanceScore * weights.perf +
      availabilityScore * weights.avail +
      objectiveScore * weights.obj;

    const totalScore = eligible ? Math.round(rawTotal) : Math.min(35, Math.round(rawTotal * 0.4));

    if (ineligibleReason) {
      reasons.unshift(ineligibleReason);
    }

    return {
      person,
      position: pos,
      dorsal,
      eligible,
      ineligibleReason,
      totalScore,
      breakdown: {
        attendanceScore,
        evaluationScore,
        performanceScore,
        availabilityScore,
        objectiveScore,
      },
      recommendedSelection: 'no_convocado',
      recommendedRole: 'suplente',
      reasons,
    };
  });

  // Sort eligible first by score desc, then ineligible
  const sorted = scored.slice().sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    return b.totalScore - a.totalScore;
  });

  // Pick positional balance for 11 starters + remaining bench up to targetCount
  const maxStarters = Math.min(11, targetCount);
  const quotas: Record<'ARQ' | 'DEF' | 'MED' | 'DEL', number> = {
    ARQ: 1,
    DEF: 4,
    MED: 3,
    DEL: 3,
  };
  const chosenStarterIds = new Set<string>();
  const eligiblePool = sorted.filter((c) => c.eligible);

  // Fill positional minimums for starting XI
  (['ARQ', 'DEF', 'MED', 'DEL'] as const).forEach((pos) => {
    let taken = 0;
    for (const cand of eligiblePool) {
      if (taken >= quotas[pos] || chosenStarterIds.size >= maxStarters) break;
      if (cand.position === pos && !chosenStarterIds.has(cand.person.id)) {
        chosenStarterIds.add(cand.person.id);
        taken += 1;
      }
    }
  });
  // Fill remaining starter spots with highest overall score
  for (const cand of eligiblePool) {
    if (chosenStarterIds.size >= maxStarters) break;
    if (!chosenStarterIds.has(cand.person.id)) {
      chosenStarterIds.add(cand.person.id);
    }
  }

  // Pick bench (prioritize 1 backup ARQ + highest scores up to targetCount)
  const chosenBenchIds = new Set<string>();
  const backupGk = eligiblePool.find(
    (c) => c.position === 'ARQ' && !chosenStarterIds.has(c.person.id)
  );
  if (backupGk && chosenStarterIds.size + chosenBenchIds.size < targetCount) {
    chosenBenchIds.add(backupGk.person.id);
  }
  for (const cand of eligiblePool) {
    if (chosenStarterIds.size + chosenBenchIds.size >= targetCount) break;
    if (!chosenStarterIds.has(cand.person.id) && !chosenBenchIds.has(cand.person.id)) {
      chosenBenchIds.add(cand.person.id);
    }
  }

  const finalizedCandidates: SquadSuggestionCandidate[] = sorted.map((cand) => {
    if (chosenStarterIds.has(cand.person.id)) {
      return {
        ...cand,
        recommendedSelection: 'convocado',
        recommendedRole: 'titular',
      };
    }
    if (chosenBenchIds.has(cand.person.id)) {
      return {
        ...cand,
        recommendedSelection: 'suplente',
        recommendedRole: 'suplente',
      };
    }
    return {
      ...cand,
      recommendedSelection: 'no_convocado',
      recommendedRole: 'suplente',
    };
  });

  const proposedEntries: ConvocatoriaPlayerEntry[] = finalizedCandidates.map((cand) => ({
    personId: cand.person.id,
    linkedUserId: cand.person.linkedUserId,
    name: cand.person.fullName,
    dorsal: cand.dorsal,
    position: cand.position,
    positionLabel: cand.person.positionOrSpecialty || cand.position,
    selectionStatus: cand.recommendedSelection,
    rsvpStatus: 'pendiente',
    tacticalRole: cand.recommendedRole,
    minutesPlayed: 0,
    attendanceOutcome: 'pendiente',
    dtObservation: '',
    selectionReason: cand.reasons.slice(0, 2).join(' · '),
  }));

  const startersCount = chosenStarterIds.size;
  const benchCount = chosenBenchIds.size;
  const blockedCount = finalizedCandidates.filter((c) => !c.eligible).length;
  const objectiveLabel =
    objective === 'rendimiento'
      ? 'Rendimiento competitivo'
      : objective === 'asistencia'
      ? 'Compromiso & asistencia'
      : objective === 'desarrollo'
      ? 'Rotación & desarrollo'
      : 'Balance integral';

  return {
    candidates: finalizedCandidates,
    proposedEntries,
    summaryText: `Propuesta "${objectiveLabel}": ${startersCount} titulares + ${benchCount} suplentes (${startersCount + benchCount} citados). ${blockedCount} jugadores filtrados por estado médico/lesión/suspensión.`,
  };
}

/* ============================================================================
   Season Player History & Profile Stats Aggregator (📊 Historial)
   ============================================================================ */

export interface PlayerConvocatoriaHistoryItem {
  convocatoriaId: string;
  title: string;
  eventType: ConvocatoriaEventType;
  dateISO: string;
  dateLabel: string;
  opponentLabel: string;
  tacticalRole: ConvocatoriaTacticalRole;
  selectionStatus: ConvocatoriaSelectionStatus;
  rsvpStatus: ConvocatoriaRsvpStatus;
  attendanceOutcome: ConvocatoriaAttendanceOutcome;
  minutesPlayed: number;
  matchResult: string;
  dtObservation: string;
}

export interface PlayerConvocatoriaSeasonStats {
  totalConvocatorias: number;
  titularCount: number;
  suplenteCount: number;
  asistenciasCount: number;
  noAsistioCount: number;
  pendienteCount: number;
  confirmadoCount: number;
  totalMinutesPlayed: number;
  historyEntries: PlayerConvocatoriaHistoryItem[];
}

export function matchesPersonEntry(
  entry: Pick<ConvocatoriaPlayerEntry, 'personId' | 'linkedUserId' | 'name'>,
  target: { id?: string; linkedUserId?: string; fullName: string }
): boolean {
  if (target.id && entry.personId === target.id) return true;
  if (target.linkedUserId && entry.linkedUserId && entry.linkedUserId === target.linkedUserId) {
    return true;
  }
  return normalizeNameKey(entry.name) === normalizeNameKey(target.fullName);
}

export function computePlayerConvocatoriaStats(
  convocatorias: ConvocatoriaRecord[],
  target: { id?: string; linkedUserId?: string; fullName: string }
): PlayerConvocatoriaSeasonStats {
  const historyEntries: PlayerConvocatoriaHistoryItem[] = [];
  let totalConvocatorias = 0;
  let titularCount = 0;
  let suplenteCount = 0;
  let asistenciasCount = 0;
  let noAsistioCount = 0;
  let pendienteCount = 0;
  let confirmadoCount = 0;
  let totalMinutesPlayed = 0;

  const sorted = convocatorias
    .slice()
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  for (const conv of sorted) {
    const effective = resolveEffectivePlayers(conv);
    const found = effective.find((p) => matchesPersonEntry(p, target));
    if (!found || found.selectionStatus === 'no_convocado') continue;

    totalConvocatorias += 1;
    if (found.tacticalRole === 'titular' || found.selectionStatus === 'convocado') {
      titularCount += 1;
    } else {
      suplenteCount += 1;
    }

    if (found.rsvpStatus === 'confirmado') confirmadoCount += 1;

    if (found.attendanceOutcome === 'asistio') {
      asistenciasCount += 1;
    } else if (found.attendanceOutcome === 'no_asistio' || found.rsvpStatus === 'no_asiste') {
      noAsistioCount += 1;
    } else {
      pendienteCount += 1;
    }

    totalMinutesPlayed += found.minutesPlayed || 0;

    historyEntries.push({
      convocatoriaId: conv.id,
      title: conv.title,
      eventType: conv.eventType,
      dateISO: conv.dateISO,
      dateLabel: conv.dateLabel,
      opponentLabel: `${conv.localTeam} vs. ${conv.visitorTeam}`,
      tacticalRole:
        found.tacticalRole || (found.selectionStatus === 'suplente' ? 'suplente' : 'titular'),
      selectionStatus: found.selectionStatus,
      rsvpStatus: found.rsvpStatus,
      attendanceOutcome: found.attendanceOutcome,
      minutesPlayed: found.minutesPlayed || 0,
      matchResult: conv.matchResult || 'Pendiente',
      dtObservation: found.dtObservation || '',
    });
  }

  return {
    totalConvocatorias,
    titularCount,
    suplenteCount,
    asistenciasCount,
    noAsistioCount,
    pendienteCount,
    confirmadoCount,
    totalMinutesPlayed,
    historyEntries,
  };
}

export function buildConvocatoriaEntriesFromPersonas(
  persons: CentralPersonRecord[],
  category?: string
): ConvocatoriaPlayerEntry[] {
  const athletes = persons.filter((p) => p.profileKind === 'Deportista');
  const pool = athletes.length > 0 ? athletes : persons;
  const catFiltered =
    category && category !== 'Todas'
      ? pool.filter((p) => normalizeNameKey(p.categoryName) === normalizeNameKey(category))
      : pool;
  const finalPool = catFiltered.length > 0 ? catFiltered : pool;

  return finalPool.map((p, idx) => ({
    personId: p.id,
    linkedUserId: p.linkedUserId,
    name: p.fullName,
    dorsal: Number.parseInt(p.jerseyNumber, 10) || idx + 1,
    position: inferPlayerPosition(p.positionOrSpecialty || p.squadRole, idx),
    positionLabel: p.positionOrSpecialty || p.squadRole,
    selectionStatus:
      idx < 11 ? 'convocado' : idx < 18 ? 'suplente' : 'no_convocado',
    rsvpStatus: idx < 10 ? 'confirmado' : 'pendiente',
    tacticalRole: idx < 11 ? 'titular' : 'suplente',
    minutesPlayed: 0,
    attendanceOutcome: 'pendiente',
    dtObservation: '',
  }));
}

export function buildSeedConvocatorias(
  _institutionId: string,
  _institutionName: string,
  _persons: CentralPersonRecord[]
): ConvocatoriaRecord[] {
  return [];
}
