export type AttendanceMark = 'P' | 'A' | 'T' | 'J' | '';

export interface AttendancePlayer {
  id: string;
  code: string;
  dni: string;
  lastName: string;
  firstName: string;
  fullName: string;
  category: string;
  team: string;
  position: string;
  medicalStatus: 'Vigente' | 'Por vencer' | 'Observado';
  feeStatus: 'Al día' | 'Próxima' | 'Mora';
  activeOnSheet: boolean;
  source: 'club' | 'personas' | 'manual';
}

export interface ManualSessionInput {
  id: string;
  dateISO: string; // YYYY-MM-DD
  timeSlot?: string;
  activityType: string;
  notes?: string;
  isHoliday?: boolean;
  allowOutOfMonth?: boolean;
}

export interface ResolvedSession {
  id: string;
  dateISO: string;
  shortDay: string; // Lun, Mié, Vie...
  ddmm: string; // 02/11
  fullDateLabel: string; // Lunes 02/11/2026
  timeSlot: string;
  activityType: string;
  notes: string;
  isManual: boolean;
  isHoliday: boolean;
  closed: boolean;
  closedAt?: string;
  professor?: string;
}

export type AttendanceMethod =
  | 'Planilla'
  | 'QR Carnet'
  | 'Molinete'
  | 'Auto Kiosko'
  | 'Manual Staff'
  | 'Panel Principal'
  | 'QR Pantalla TV'
  | 'QR Móvil'
  | 'Kiosko';

export interface AttendanceCellRecord {
  mark: AttendanceMark;
  checkInTime?: string;
  checkOutTime?: string;
  method?: AttendanceMethod;
  justificationReason?: string;
  note?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface MonthSheetConfig {
  monthKey: string; // YYYY-MM
  trainingWeekdays: number[]; // 0=Dom .. 6=Sáb
  manualSessions: ManualSessionInput[];
  excludedSessionKeys: string[]; // dateISO or sessionId
  sessionOverrides: Record<
    string,
    {
      timeSlot?: string;
      activityType?: string;
      notes?: string;
      isHoliday?: boolean;
      closed?: boolean;
      closedAt?: string;
      professor?: string;
    }
  >;
}

export const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export const WEEKDAYS_UI = [
  { day: 1, short: 'Lun', full: 'Lunes' },
  { day: 2, short: 'Mar', full: 'Martes' },
  { day: 3, short: 'Mié', full: 'Miércoles' },
  { day: 4, short: 'Jue', full: 'Jueves' },
  { day: 5, short: 'Vie', full: 'Viernes' },
  { day: 6, short: 'Sáb', full: 'Sábado' },
  { day: 0, short: 'Dom', full: 'Domingo' },
] as const;

const SHORT_DAYS_BY_INDEX = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const FULL_DAYS_BY_INDEX = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function formatMonthKey(year: number, month1to12: number): string {
  return `${year}-${String(month1to12).padStart(2, '0')}`;
}

export function getTodayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateISO(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function getDateLabels(dateISO: string): {
  shortDay: string;
  fullDay: string;
  ddmm: string;
  fullDateLabel: string;
} {
  const dt = parseDateISO(dateISO);
  const dow = dt.getDay();
  const shortDay = SHORT_DAYS_BY_INDEX[dow] || 'Día';
  const fullDay = FULL_DAYS_BY_INDEX[dow] || 'Día';
  const [, mm, dd] = dateISO.split('-');
  const yyyy = dateISO.slice(0, 4);
  return {
    shortDay,
    fullDay,
    ddmm: `${dd}/${mm}`,
    fullDateLabel: `${fullDay} ${dd}/${mm}/${yyyy}`,
  };
}

/**
 * Generates every real calendar date inside (year, month1to12) matching any selected weekday (0..6).
 * Uses real Date objects so leap years, month lengths (28/29/30/31), and weekday alignment are exact.
 */
export function getMonthDatesForWeekdays(
  year: number,
  month1to12: number,
  weekdays: number[]
): string[] {
  if (!weekdays.length) return [];
  const weekdaySet = new Set(weekdays);
  const dates: string[] = [];
  const monthIdx = month1to12 - 1;
  const cursor = new Date(year, monthIdx, 1, 12, 0, 0, 0);

  while (cursor.getMonth() === monthIdx && cursor.getFullYear() === year) {
    if (weekdaySet.has(cursor.getDay())) {
      const dd = String(cursor.getDate()).padStart(2, '0');
      const mm = String(month1to12).padStart(2, '0');
      dates.push(`${year}-${mm}-${dd}`);
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

/**
 * Combines automatic weekday dates + manual dates + exclusions + overrides into chronologically ordered sessions.
 * Avoids duplicating auto-generated dates while allowing separate manual activities on the same day if differentiated.
 */
export function resolveMonthSessions(
  year: number,
  month1to12: number,
  config: MonthSheetConfig,
  defaultTimeSlot = '18:00 - 19:30'
): ResolvedSession[] {
  const monthPrefix = formatMonthKey(year, month1to12);
  const excludedSet = new Set(config.excludedSessionKeys);
  const autoDates = getMonthDatesForWeekdays(year, month1to12, config.trainingWeekdays);

  const sessionsMap = new Map<string, ResolvedSession>();

  for (const dateISO of autoDates) {
    const autoId = `auto_${dateISO}`;
    if (excludedSet.has(dateISO) || excludedSet.has(autoId)) continue;
    const labels = getDateLabels(dateISO);
    const ov = config.sessionOverrides[autoId] ?? config.sessionOverrides[dateISO] ?? {};
    sessionsMap.set(autoId, {
      id: autoId,
      dateISO,
      shortDay: labels.shortDay,
      ddmm: labels.ddmm,
      fullDateLabel: labels.fullDateLabel,
      timeSlot: ov.timeSlot || defaultTimeSlot,
      activityType: ov.activityType || 'Entrenamiento Habitual',
      notes: ov.notes || '',
      isManual: false,
      isHoliday: Boolean(ov.isHoliday),
      closed: Boolean(ov.closed),
      closedAt: ov.closedAt,
      professor: ov.professor,
    });
  }

  for (const man of config.manualSessions) {
    if (!man.dateISO) continue;
    if (!man.allowOutOfMonth && !man.dateISO.startsWith(monthPrefix)) continue;
    if (excludedSet.has(man.id)) continue;

    // Avoid duplicating an identical auto session unless activity/time differs
    const existingAuto = sessionsMap.get(`auto_${man.dateISO}`);
    if (
      existingAuto &&
      existingAuto.activityType === man.activityType &&
      (!man.timeSlot || existingAuto.timeSlot === man.timeSlot)
    ) {
      continue;
    }

    const labels = getDateLabels(man.dateISO);
    const ov = config.sessionOverrides[man.id] ?? {};
    sessionsMap.set(man.id, {
      id: man.id,
      dateISO: man.dateISO,
      shortDay: labels.shortDay,
      ddmm: labels.ddmm,
      fullDateLabel: labels.fullDateLabel,
      timeSlot: ov.timeSlot ?? man.timeSlot ?? defaultTimeSlot,
      activityType: ov.activityType ?? man.activityType,
      notes: ov.notes ?? man.notes ?? '',
      isManual: true,
      isHoliday: Boolean(ov.isHoliday ?? man.isHoliday),
      closed: Boolean(ov.closed),
      closedAt: ov.closedAt,
      professor: ov.professor,
    });
  }

  return Array.from(sessionsMap.values()).sort((a, b) => {
    const cmp = a.dateISO.localeCompare(b.dateISO);
    if (cmp !== 0) return cmp;
    return a.timeSlot.localeCompare(b.timeSlot);
  });
}

export interface PlayerAttendanceStats {
  scheduledSessions: number;
  eligibleSessions: number; // non-holiday and <= referenceDate
  present: number;
  absent: number;
  late: number;
  justified: number;
  unmarked: number;
  ratePct: number;
}

export function computePlayerMonthlyStats(
  playerId: string,
  sessions: ResolvedSession[],
  monthMatrix: Record<string, Record<string, AttendanceCellRecord>>,
  referenceTodayISO = getTodayLocalISO()
): PlayerAttendanceStats {
  let scheduledSessions = 0;
  let eligibleSessions = 0;
  let present = 0;
  let absent = 0;
  let late = 0;
  let justified = 0;
  let unmarked = 0;

  for (const ses of sessions) {
    if (ses.isHoliday) continue;
    scheduledSessions += 1;

    const cell = monthMatrix[ses.id]?.[playerId];
    const mark = cell?.mark ?? '';
    const isFuture = ses.dateISO > referenceTodayISO;

    if (mark === 'P') {
      present += 1;
      eligibleSessions += 1;
    } else if (mark === 'T') {
      late += 1;
      eligibleSessions += 1;
    } else if (mark === 'A') {
      absent += 1;
      eligibleSessions += 1;
    } else if (mark === 'J') {
      justified += 1;
      eligibleSessions += 1;
    } else if (!isFuture) {
      unmarked += 1;
    }
  }

  const denominator = present + late + absent;
  const ratePct =
    denominator > 0
      ? Math.round(((present + late) / denominator) * 100)
      : justified > 0
      ? 100
      : 100;

  return {
    scheduledSessions,
    eligibleSessions,
    present,
    absent,
    late,
    justified,
    unmarked,
    ratePct,
  };
}
