import { setCloudLocalItem } from './cloudLocalWrite';
import {
  AttendanceCellRecord,
  AttendanceMark,
  AttendanceMethod,
  AttendancePlayer,
  ManualSessionInput,
  MonthSheetConfig,
  ResolvedSession,
  formatMonthKey,
  getTodayLocalISO,
  resolveMonthSessions,
} from './attendanceCalendar';

export interface AttendanceAuditEntry {
  id: string;
  timestamp: string;
  monthKey: string;
  sessionLabel: string;
  playerName: string;
  playerCode: string;
  detail: string;
  method: string;
  actor: string;
}

export interface StoredAttendanceSystem {
  selectedYear: number;
  selectedMonth: number;
  selectedCategory: string;
  selectedTeam: string;
  selectedProfessor: string;
  defaultTrainingWeekdays: number[];
  defaultTimeSlot: string;
  printOrientation: 'landscape' | 'portrait';
  includeStatsColumns: boolean;
  playerSort: 'az' | 'za' | 'category';
  autoAbsentOnClose: boolean;
  professors: string[];
  categories: string[];
  teams: string[];
  players: AttendancePlayer[];
  monthConfigs: Record<string, MonthSheetConfig>;
  attendanceMatrix: Record<string, Record<string, Record<string, AttendanceCellRecord>>>;
  auditEntries: AttendanceAuditEntry[];
}

export const ATTENDANCE_UPDATED_EVENT = 'sportpro-attendance-updated';

export function getAttendanceStorageKey(institutionId: string): string {
  return `sportpro_attendance_sys_v3_${institutionId}`;
}

export function nowTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function createDefaultPlayers(_institutionId: string): AttendancePlayer[] {
  return [];
}

export function createInitialAttendanceSystem(
  _institutionId: string,
  userDisplayName?: string
): StoredAttendanceSystem {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentKey = formatMonthKey(currentYear, currentMonth);

  const defaultWeekdays = [1, 3, 5];

  const currConfig: MonthSheetConfig = {
    monthKey: currentKey,
    trainingWeekdays: [...defaultWeekdays],
    manualSessions: [],
    excludedSessionKeys: [],
    sessionOverrides: {},
  };

  const profDefault = userDisplayName?.trim() || '';

  return {
    selectedYear: currentYear,
    selectedMonth: currentMonth,
    selectedCategory: 'Todas las Categorías',
    selectedTeam: 'Todos los Equipos',
    selectedProfessor: profDefault,
    defaultTrainingWeekdays: defaultWeekdays,
    defaultTimeSlot: '18:00 - 19:30',
    printOrientation: 'landscape',
    includeStatsColumns: false,
    playerSort: 'az',
    autoAbsentOnClose: false,
    professors: profDefault ? [profDefault] : [],
    categories: ['Todas las Categorías'],
    teams: ['Todos los Equipos'],
    players: [],
    monthConfigs: {
      [currentKey]: currConfig,
    },
    attendanceMatrix: {},
    auditEntries: [],
  };
}

export function loadOrInitAttendanceSystem(
  institutionId: string,
  userDisplayName?: string
): StoredAttendanceSystem {
  const storageKey = getAttendanceStorageKey(institutionId);
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredAttendanceSystem;
      if (parsed.players && parsed.monthConfigs) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  return createInitialAttendanceSystem(institutionId, userDisplayName);
}

export function getTodayAttendanceStatusIndex(
  institutionId: string,
  userDisplayName?: string
): {
  todayISO: string;
  monthKey: string;
  session: ResolvedSession | null;
  byCode: Record<string, AttendanceCellRecord>;
  byName: Record<string, AttendanceCellRecord>;
  players: AttendancePlayer[];
} {
  const system = loadOrInitAttendanceSystem(institutionId, userDisplayName);
  const todayISO = getTodayLocalISO();
  const [yStr, mStr] = todayISO.split('-');
  const year = Number(yStr) || system.selectedYear;
  const month = Number(mStr) || system.selectedMonth;
  const monthKey = formatMonthKey(year, month);

  const cfg: MonthSheetConfig = system.monthConfigs[monthKey] ?? {
    monthKey,
    trainingWeekdays: system.defaultTrainingWeekdays,
    manualSessions: [],
    excludedSessionKeys: [],
    sessionOverrides: {},
  };

  const sessions = resolveMonthSessions(year, month, cfg, system.defaultTimeSlot);
  const todaySession = sessions.find((s) => s.dateISO === todayISO) || null;
  const byCode: Record<string, AttendanceCellRecord> = {};
  const byName: Record<string, AttendanceCellRecord> = {};

  if (todaySession) {
    const sesMap = system.attendanceMatrix[monthKey]?.[todaySession.id] ?? {};
    for (const pl of system.players) {
      const cell = sesMap[pl.id];
      if (cell && cell.mark) {
        if (pl.code) byCode[pl.code.toLowerCase()] = cell;
        byName[pl.fullName.trim().toLowerCase()] = cell;
      }
    }
  }

  return {
    todayISO,
    monthKey,
    session: todaySession,
    byCode,
    byName,
    players: system.players,
  };
}

export interface QuickAttendanceInput {
  institutionId: string;
  fullName: string;
  code: string;
  dni?: string;
  sportName: string;
  categoryName: string;
  positionOrRole?: string;
  medicalBadge?: string;
  feeStatus?: string;
  mark?: AttendanceMark;
  note?: string;
  actorName: string;
  method?: AttendanceMethod | string;
  professorName?: string;
  turnSlot?: string;
  dateISO?: string;
  checkInTime?: string;
  source?: AttendancePlayer['source'];
}

export function normalizeAttendanceMethod(raw?: string): AttendanceMethod {
  const clean = (raw || '').trim();
  switch (clean) {
    case 'Planilla':
    case 'QR Carnet':
    case 'Molinete':
    case 'Auto Kiosko':
    case 'Manual Staff':
    case 'Panel Principal':
    case 'QR Pantalla TV':
    case 'QR Móvil':
    case 'Kiosko':
      return clean;
    default:
      return 'Panel Principal';
  }
}

export interface QuickAttendanceResult {
  todayISO: string;
  checkInTime: string;
  sessionLabel: string;
  player: AttendancePlayer;
  cell: AttendanceCellRecord;
}

function syncBookingCheckInLocal(
  institutionId: string,
  dateISO: string,
  checkInTime: string,
  fullName: string,
  code: string,
  turnSlot?: string
): void {
  try {
    const key = `sportpro_bookings_v2_${institutionId}`;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      facilities?: unknown[];
      slots?: Array<{
        id: string;
        activityTitle?: string;
        dateISO?: string;
        startTime?: string;
        endTime?: string;
        attendees?: Array<{
          id: string;
          bookingCode?: string;
          memberName?: string;
          status?: string;
          checkedInAt?: string;
        }>;
      }>;
      rules?: Record<string, unknown>;
    };
    if (!Array.isArray(parsed.slots) || parsed.slots.length === 0) return;

    const normName = fullName.trim().toLowerCase();
    const normCode = code.trim().toLowerCase();
    const normTurn = (turnSlot || '').trim().toLowerCase();
    let changed = false;

    const nextSlots = parsed.slots.map((slot) => {
      if (slot.dateISO !== dateISO || !Array.isArray(slot.attendees)) return slot;
      const slotSignature = `${slot.startTime || ''} - ${slot.endTime || ''} ${slot.activityTitle || ''}`.toLowerCase();
      const turnMatches = !normTurn || slotSignature.includes(normTurn) || normTurn.includes((slot.startTime || '').toLowerCase());
      if (!turnMatches) return slot;

      const nextAttendees = slot.attendees.map((att) => {
        const nameMatch = (att.memberName || '').trim().toLowerCase() === normName;
        const codeMatch = normCode && (att.bookingCode || '').trim().toLowerCase() === normCode;
        if ((nameMatch || codeMatch) && att.status === 'Confirmado') {
          changed = true;
          return {
            ...att,
            status: 'Check-in OK',
            checkedInAt: checkInTime,
          };
        }
        return att;
      });
      return { ...slot, attendees: nextAttendees };
    });

    if (changed) {
      setCloudLocalItem(key, JSON.stringify({ ...parsed, slots: nextSlots }));
    }
  } catch {
    // Non-blocking bookings sync
  }
}

export function recordQuickAttendanceLocal(input: QuickAttendanceInput): QuickAttendanceResult {
  const system = loadOrInitAttendanceSystem(input.institutionId, input.actorName);
  const todayISO =
    input.dateISO && /^\d{4}-\d{2}-\d{2}$/.test(input.dateISO) ? input.dateISO : getTodayLocalISO();
  const [yStr, mStr] = todayISO.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || new Date().getMonth() + 1;
  const monthKey = formatMonthKey(year, month);
  const checkInTime =
    input.checkInTime && /^\d{2}:\d{2}$/.test(input.checkInTime) ? input.checkInTime : nowTimeHHMM();
  const mark: AttendanceMark = input.mark || 'P';
  const methodLabel = normalizeAttendanceMethod(input.method);

  const existingCfg: MonthSheetConfig = system.monthConfigs[monthKey] ?? {
    monthKey,
    trainingWeekdays: system.defaultTrainingWeekdays,
    manualSessions: [],
    excludedSessionKeys: [],
    sessionOverrides: {},
  };

  let nextCfg: MonthSheetConfig = {
    ...existingCfg,
    manualSessions: [...existingCfg.manualSessions],
    excludedSessionKeys: [...existingCfg.excludedSessionKeys],
    sessionOverrides: { ...existingCfg.sessionOverrides },
  };

  let sessions = resolveMonthSessions(year, month, nextCfg, system.defaultTimeSlot);
  let todaySession = sessions.find((s) => s.dateISO === todayISO);

  if (!todaySession) {
    if (nextCfg.excludedSessionKeys.includes(todayISO)) {
      nextCfg = {
        ...nextCfg,
        excludedSessionKeys: nextCfg.excludedSessionKeys.filter((k) => k !== todayISO),
      };
      sessions = resolveMonthSessions(year, month, nextCfg, system.defaultTimeSlot);
      todaySession = sessions.find((s) => s.dateISO === todayISO);
    }

    if (!todaySession) {
      const manual: ManualSessionInput = {
        id: `man_quick_${todayISO}`,
        dateISO: todayISO,
        timeSlot: input.turnSlot || system.defaultTimeSlot || '18:00 - 19:30',
        activityType: `Asistencia · ${input.sportName}`,
        notes: `Registrada desde ${methodLabel}`,
      };
      nextCfg = {
        ...nextCfg,
        manualSessions: [...nextCfg.manualSessions, manual],
      };
      sessions = resolveMonthSessions(year, month, nextCfg, system.defaultTimeSlot);
      todaySession = sessions.find((s) => s.dateISO === todayISO) || sessions[sessions.length - 1];
    }
  }

  if (todaySession && todaySession.isHoliday) {
    nextCfg = {
      ...nextCfg,
      sessionOverrides: {
        ...nextCfg.sessionOverrides,
        [todaySession.id]: {
          ...(nextCfg.sessionOverrides[todaySession.id] ?? {}),
          isHoliday: false,
        },
      },
    };
    sessions = resolveMonthSessions(year, month, nextCfg, system.defaultTimeSlot);
    todaySession = sessions.find((s) => s.dateISO === todayISO) || todaySession;
  }

  const normalizedName = input.fullName.trim().toLowerCase();
  const normalizedCode = input.code.trim().toLowerCase();

  let targetPlayer = system.players.find(
    (p) =>
      (normalizedCode && p.code.toLowerCase() === normalizedCode) ||
      p.fullName.trim().toLowerCase() === normalizedName
  );

  const nextPlayers = [...system.players];
  if (targetPlayer) {
    targetPlayer = {
      ...targetPlayer,
      activeOnSheet: true,
      category: input.categoryName || targetPlayer.category,
      team: input.sportName || targetPlayer.team,
    };
    const idx = nextPlayers.findIndex((p) => p.id === targetPlayer!.id);
    if (idx >= 0) nextPlayers[idx] = targetPlayer;
  } else {
    const parts = input.fullName.trim().split(/\s+/);
    const lastName = (parts.length > 1 ? parts[parts.length - 1] : parts[0] || 'SOCIO').toUpperCase();
    const firstName = (parts.length > 1 ? parts.slice(0, -1).join(' ') : '').toUpperCase();
    targetPlayer = {
      id: `pl_dash_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      code: input.code || `USR-${Math.floor(1000 + Math.random() * 8999)}`,
      dni: input.dni || 'Registrado',
      lastName,
      firstName,
      fullName: input.fullName.trim().toUpperCase(),
      category: input.categoryName || 'General',
      team: input.sportName || 'Plantel General',
      position: input.positionOrRole || 'Deportista',
      medicalStatus:
        input.medicalBadge === 'Vigente'
          ? 'Vigente'
          : input.medicalBadge === 'Próximo a vencer'
          ? 'Por vencer'
          : 'Observado',
      feeStatus:
        input.feeStatus === 'Al día' || input.feeStatus === 'Becado'
          ? 'Al día'
          : input.feeStatus === 'Próxima a vencer'
          ? 'Próxima'
          : 'Mora',
      activeOnSheet: true,
      source: input.source || 'personas',
    };
    nextPlayers.unshift(targetPlayer);
  }

  const extraMeta = [
    input.professorName ? `Prof. ${input.professorName}` : '',
    input.turnSlot ? `Turno ${input.turnSlot}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const nextCell: AttendanceCellRecord = {
    mark,
    checkInTime: mark === 'P' || mark === 'T' ? checkInTime : undefined,
    method: methodLabel,
    note: input.note?.trim() || [input.sportName, extraMeta].filter(Boolean).join(' · '),
    updatedBy: input.professorName || input.actorName,
    updatedAt: `${todayISO} ${checkInTime}`,
  };

  const prevMonthMatrix = system.attendanceMatrix[monthKey] ?? {};
  const sessionId = todaySession?.id || `ses_${todayISO}`;
  const prevSesMatrix = prevMonthMatrix[sessionId] ?? {};

  const markLabel =
    mark === 'P'
      ? 'Presente (P)'
      : mark === 'T'
      ? 'Tardanza (T)'
      : mark === 'J'
      ? 'Justificado (J)'
      : 'Ausente (A)';

  const auditDetail = `${methodLabel} (${markLabel}) · ${input.sportName}${
    extraMeta ? ` · ${extraMeta}` : ''
  }`;
  const isDuplicateAudit = system.auditEntries.some(
    (e) =>
      e.playerCode === targetPlayer!.code &&
      e.timestamp === `${todayISO} ${checkInTime}` &&
      e.detail === auditDetail
  );

  const auditEntry: AttendanceAuditEntry = {
    id: `aud_quick_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    timestamp: `${todayISO} ${checkInTime}`,
    monthKey,
    sessionLabel: todaySession ? `${todaySession.shortDay} ${todaySession.ddmm}` : todayISO,
    playerName: targetPlayer.fullName,
    playerCode: targetPlayer.code,
    detail: auditDetail,
    method: methodLabel,
    actor: input.professorName || input.actorName,
  };

  const nextCategories = Array.from(
    new Set([...system.categories, ...(input.categoryName ? [input.categoryName] : [])])
  );
  const nextTeams = Array.from(
    new Set([...system.teams, ...(input.sportName ? [input.sportName] : [])])
  );
  const nextProfessors = input.professorName
    ? Array.from(new Set([...system.professors, input.professorName]))
    : system.professors;

  const nextSystem: StoredAttendanceSystem = {
    ...system,
    selectedYear: year,
    selectedMonth: month,
    professors: nextProfessors,
    categories: nextCategories,
    teams: nextTeams,
    players: nextPlayers,
    monthConfigs: {
      ...system.monthConfigs,
      [monthKey]: nextCfg,
    },
    attendanceMatrix: {
      ...system.attendanceMatrix,
      [monthKey]: {
        ...prevMonthMatrix,
        [sessionId]: {
          ...prevSesMatrix,
          [targetPlayer.id]: nextCell,
        },
      },
    },
    auditEntries: isDuplicateAudit
      ? system.auditEntries
      : [auditEntry, ...system.auditEntries].slice(0, 150),
  };

  try {
    setCloudLocalItem(getAttendanceStorageKey(input.institutionId), JSON.stringify(nextSystem));
    syncBookingCheckInLocal(
      input.institutionId,
      todayISO,
      checkInTime,
      input.fullName,
      input.code,
      input.turnSlot
    );
    window.dispatchEvent(
      new CustomEvent(ATTENDANCE_UPDATED_EVENT, {
        detail: { institutionId: input.institutionId },
      })
    );
  } catch {
    // Ignore quota errors
  }

  return {
    todayISO,
    checkInTime,
    sessionLabel: todaySession ? todaySession.fullDateLabel : todayISO,
    player: targetPlayer,
    cell: nextCell,
  };
}

export function reconcileServerAttendanceRecordsLocal(
  institutionId: string,
  records: Array<{
    officialId: string;
    fullName: string;
    dni?: string;
    role: string;
    discipline: string;
    categoryName?: string;
    professorName?: string;
    turnSlot?: string;
    mark: 'P' | 'T';
    method: string;
    notes?: string;
    dateISO: string;
    checkInTime: string;
  }>
): number {
  if (!institutionId || !Array.isArray(records) || records.length === 0) return 0;
  let applied = 0;
  const system = loadOrInitAttendanceSystem(institutionId);
  for (const rec of records) {
    const [yStr, mStr] = rec.dateISO.split('-');
    const year = Number(yStr) || system.selectedYear;
    const month = Number(mStr) || system.selectedMonth;
    const monthKey = formatMonthKey(year, month);
    const existingCfg = system.monthConfigs[monthKey] ?? {
      monthKey,
      trainingWeekdays: system.defaultTrainingWeekdays,
      manualSessions: [],
      excludedSessionKeys: [],
      sessionOverrides: {},
    };
    const sessions = resolveMonthSessions(year, month, existingCfg, system.defaultTimeSlot);
    const ses = sessions.find((s) => s.dateISO === rec.dateISO);
    const normCode = rec.officialId.trim().toLowerCase();
    const normName = rec.fullName.trim().toLowerCase();
    const matchedPlayer = system.players.find(
      (p) =>
        (normCode && p.code.toLowerCase() === normCode) ||
        p.fullName.trim().toLowerCase() === normName
    );
    const existingCell =
      ses && matchedPlayer ? system.attendanceMatrix[monthKey]?.[ses.id]?.[matchedPlayer.id] : undefined;
    if (
      existingCell &&
      existingCell.mark === rec.mark &&
      existingCell.checkInTime === rec.checkInTime &&
      existingCell.method === rec.method
    ) {
      continue;
    }
    recordQuickAttendanceLocal({
      institutionId,
      fullName: rec.fullName,
      code: rec.officialId,
      dni: rec.dni,
      sportName: rec.discipline,
      categoryName: rec.categoryName || rec.discipline,
      positionOrRole: rec.role,
      feeStatus: 'Al día',
      mark: rec.mark,
      note: rec.notes,
      actorName: rec.professorName || 'QR TV Sala',
      method: rec.method,
      professorName: rec.professorName,
      turnSlot: rec.turnSlot,
      dateISO: rec.dateISO,
      checkInTime: rec.checkInTime,
      source: 'personas',
    });
    applied += 1;
  }
  return applied;
}

export interface GymTvScheduleSlot {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  discipline: string;
  coachName: string;
  room?: string;
  weekdays: number[]; // 0=Dom..6=Sab; empty = todos los días
  notes?: string;
}

export interface CombinedTodayScheduleItem {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  discipline: string;
  coachName: string;
  room?: string;
  status: 'EN CURSO' | 'PRÓXIMO' | 'FINALIZADO';
  source: 'bookings' | 'attendance' | 'tv_schedule';
  capacityLabel?: string;
}

export const TV_SCHEDULE_UPDATED_EVENT = 'sportpro-tv-schedule-updated';

export function getTvScheduleStorageKey(institutionId: string): string {
  return `sportpro_tv_schedule_${institutionId}`;
}

export function loadGymTvSchedule(institutionId: string): GymTvScheduleSlot[] {
  if (!institutionId) return [];
  try {
    const raw = localStorage.getItem(getTvScheduleStorageKey(institutionId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as GymTvScheduleSlot[]) : [];
  } catch {
    return [];
  }
}

export function saveGymTvSchedule(institutionId: string, slots: GymTvScheduleSlot[]): void {
  if (!institutionId) return;
  try {
    setCloudLocalItem(getTvScheduleStorageKey(institutionId), JSON.stringify(slots));
    window.dispatchEvent(
      new CustomEvent(TV_SCHEDULE_UPDATED_EVENT, { detail: { institutionId } })
    );
  } catch {
    // Ignore storage errors
  }
}

function parseMinutesHHMM(hhmm: string): number {
  const [h, m] = hhmm.trim().split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function computeShiftStatus(
  startTime: string,
  endTime: string,
  nowDate = new Date()
): 'EN CURSO' | 'PRÓXIMO' | 'FINALIZADO' {
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  const sMin = parseMinutesHHMM(startTime);
  const eMin = parseMinutesHHMM(endTime);
  if (sMin < 0) return 'PRÓXIMO';
  const effectiveEnd = eMin > sMin ? eMin : sMin + 60;
  if (nowMin >= sMin && nowMin < effectiveEnd) return 'EN CURSO';
  if (nowMin < sMin) return 'PRÓXIMO';
  return 'FINALIZADO';
}

export function getCombinedTodayScheduleSlots(institutionId: string): CombinedTodayScheduleItem[] {
  if (!institutionId) return [];
  const todayISO = getTodayLocalISO();
  const todayWeekday = new Date().getDay();
  const items: CombinedTodayScheduleItem[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (item: CombinedTodayScheduleItem) => {
    const sig = `${item.startTime}|${item.title.trim().toLowerCase()}`;
    if (seenKeys.has(sig)) return;
    seenKeys.add(sig);
    items.push(item);
  };

  // 1) Custom TV Gym Schedules
  const customSlots = loadGymTvSchedule(institutionId);
  for (const s of customSlots) {
    const activeToday = !Array.isArray(s.weekdays) || s.weekdays.length === 0 || s.weekdays.includes(todayWeekday);
    if (!activeToday) continue;
    pushUnique({
      id: s.id,
      startTime: s.startTime,
      endTime: s.endTime,
      title: s.title,
      discipline: s.discipline,
      coachName: s.coachName || 'Staff Sala',
      room: s.room,
      status: computeShiftStatus(s.startTime, s.endTime),
      source: 'tv_schedule',
    });
  }

  // 2) Live BookingsModule slots for today
  try {
    const rawBookings = localStorage.getItem(`sportpro_bookings_v2_${institutionId}`);
    if (rawBookings) {
      const parsed = JSON.parse(rawBookings) as {
        slots?: Array<{
          id: string;
          dateISO: string;
          startTime: string;
          endTime: string;
          activityTitle: string;
          zone: string;
          facilityName: string;
          coachName: string;
          capacity: number;
          attendees?: Array<{ status?: string }>;
        }>;
      };
      if (Array.isArray(parsed.slots)) {
        for (const sl of parsed.slots) {
          if (sl.dateISO !== todayISO) continue;
          const booked = Array.isArray(sl.attendees)
            ? sl.attendees.filter((a) => a.status === 'Confirmado' || a.status === 'Check-in OK').length
            : 0;
          pushUnique({
            id: `bk_${sl.id}`,
            startTime: sl.startTime,
            endTime: sl.endTime,
            title: sl.activityTitle,
            discipline: sl.zone || sl.activityTitle,
            coachName: sl.coachName || 'Staff Turno',
            room: sl.facilityName,
            status: computeShiftStatus(sl.startTime, sl.endTime),
            source: 'bookings',
            capacityLabel: `${booked}/${sl.capacity}`,
          });
        }
      }
    }
  } catch {
    // Ignore malformed bookings store
  }

  // 3) Today's AttendanceModule session time slot
  try {
    const att = getTodayAttendanceStatusIndex(institutionId);
    if (att.session && !att.session.isHoliday && att.session.timeSlot) {
      const parts = att.session.timeSlot.split('-').map((p) => p.trim());
      const startTime = parts[0] || '18:00';
      const endTime = parts[1] || '19:30';
      const sys = loadOrInitAttendanceSystem(institutionId);
      pushUnique({
        id: `att_${att.session.id}`,
        startTime,
        endTime,
        title: att.session.activityType || 'Entrenamiento del Día',
        discipline: sys.selectedCategory !== 'Todas las Categorías' ? sys.selectedCategory : 'General',
        coachName: sys.selectedProfessor || 'Profesor de Turno',
        status: computeShiftStatus(startTime, endTime),
        source: 'attendance',
      });
    }
  } catch {
    // Ignore attendance store errors
  }

  return items.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

