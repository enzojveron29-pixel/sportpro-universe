export type CalendarEventType =
  | 'Entrenamiento'
  | 'Partido'
  | 'Turno Gimnasio'
  | 'Evaluación Médica'
  | 'Evento Club'
  | 'Viaje / Gira';

export type CalendarEventStatus =
  | 'Programado'
  | 'Confirmado'
  | 'Completado'
  | 'Reprogramado'
  | 'Cancelado';

export interface CalendarChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  type: CalendarEventType;
  dateISO: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  facility: string;
  category: string;
  professor: string;
  status: CalendarEventStatus;
  confirmedCount: number;
  capacityCount: number;
  notes?: string;
  checklist: CalendarChecklistItem[];
  source: 'local' | 'module_sync';
}

export const CALENDAR_MONTH_NAMES = [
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

export const CALENDAR_WEEKDAYS_MON_FIRST = [
  'Lun',
  'Mar',
  'Mié',
  'Jue',
  'Vie',
  'Sáb',
  'Dom',
] as const;

export function toLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days, 12, 0, 0);
  return toLocalDateISO(dt);
}

export function formatReadableDateES(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const monthName = CALENDAR_MONTH_NAMES[(m || 1) - 1] || '';
  return `${dayNames[dt.getDay()]} ${d} de ${monthName} ${y}`;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Generates a 42-cell (6 weeks x 7 days, Monday-first) matrix for a given month and year.
 */
export function buildMonthGridDays(
  year: number,
  month1to12: number
): Array<{ dateISO: string; dayNumber: number; inCurrentMonth: boolean }> {
  const firstOfMonth = new Date(year, month1to12 - 1, 1, 12, 0, 0);
  const jsDay = firstOfMonth.getDay(); // 0=Sun .. 6=Sat
  const mondayOffset = jsDay === 0 ? 6 : jsDay - 1;
  const cursor = new Date(year, month1to12 - 1, 1 - mondayOffset, 12, 0, 0);

  const cells: Array<{ dateISO: string; dayNumber: number; inCurrentMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    cells.push({
      dateISO: toLocalDateISO(cursor),
      dayNumber: cursor.getDate(),
      inCurrentMonth: cursor.getMonth() === month1to12 - 1 && cursor.getFullYear() === year,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return cells;
}

/**
 * Generates the 7 Monday..Sunday ISO dates for the week containing anchorDateISO.
 */
export function buildWeekDays(anchorDateISO: string): string[] {
  const [y, m, d] = anchorDateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  const jsDay = dt.getDay();
  const mondayOffset = jsDay === 0 ? 6 : jsDay - 1;
  const cursor = new Date(y, (m || 1) - 1, (d || 1) - mondayOffset, 12, 0, 0);
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    out.push(toLocalDateISO(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

/**
 * Detects time overlap conflicts on the same date and facility (excluding cancelled events).
 */
export function findEventConflicts(
  candidate: Pick<CalendarEvent, 'id' | 'dateISO' | 'startTime' | 'endTime' | 'facility' | 'status'>,
  allEvents: CalendarEvent[]
): CalendarEvent[] {
  if (candidate.status === 'Cancelado') return [];
  const startA = parseTimeToMinutes(candidate.startTime);
  const endA = parseTimeToMinutes(candidate.endTime);
  return allEvents.filter((ev) => {
    if (ev.id === candidate.id) return false;
    if (ev.status === 'Cancelado') return false;
    if (ev.dateISO !== candidate.dateISO) return false;
    if (ev.facility.toLowerCase() !== candidate.facility.toLowerCase()) return false;
    const startB = parseTimeToMinutes(ev.startTime);
    const endB = parseTimeToMinutes(ev.endTime);
    return startA < endB && startB < endA;
  });
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function formatICSDateTime(dateISO: string, hhmm: string): string {
  const d = dateISO.replace(/-/g, '');
  const t = hhmm.replace(/:/g, '').padEnd(4, '0') + '00';
  return `${d}T${t}`;
}

export function exportCalendarEventsICS(
  events: CalendarEvent[],
  institutionName: string,
  filename: string
): void {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SportPro//Calendario Institucional//ES',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeICS(institutionName)}`,
  ];

  for (const ev of events) {
    if (ev.status === 'Cancelado') continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@sportpro.app`);
    lines.push(`DTSTART:${formatICSDateTime(ev.dateISO, ev.startTime)}`);
    lines.push(`DTEND:${formatICSDateTime(ev.dateISO, ev.endTime)}`);
    lines.push(`SUMMARY:${escapeICS(`[${ev.type}] ${ev.title}`)}`);
    lines.push(`LOCATION:${escapeICS(`${ev.facility} - ${institutionName}`)}`);
    lines.push(
      `DESCRIPTION:${escapeICS(
        `Categoría: ${ev.category} | Responsable: ${ev.professor} | Estado: ${ev.status}${
          ev.notes ? ` | Notas: ${ev.notes}` : ''
        }`
      )}`
    );
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function exportCalendarEventsCSV(events: CalendarEvent[], filename: string): void {
  const header = ['Fecha', 'Inicio', 'Fin', 'Tipo', 'Titulo', 'Categoria', 'Instalacion', 'Profesor', 'Estado', 'Confirmados', 'Notas'];
  const rows = events.map((ev) => [
    ev.dateISO,
    ev.startTime,
    ev.endTime,
    ev.type,
    ev.title.replace(/,/g, ' '),
    ev.category.replace(/,/g, ' '),
    ev.facility.replace(/,/g, ' '),
    ev.professor.replace(/,/g, ' '),
    ev.status,
    `${ev.confirmedCount}/${ev.capacityCount}`,
    (ev.notes || '').replace(/,/g, ' '),
  ]);
  const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}
