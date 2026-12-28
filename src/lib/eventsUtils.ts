
export type EventCategory =
  | 'Torneo Interno'
  | 'Jornada & Clínica'
  | 'Peña & Recaudación'
  | 'Acto Institucional'
  | 'Campus Intensivo'
  | 'Encuentro Social';

export type EventOperationalStatus =
  | 'Planificación'
  | 'Inscripciones Abiertas'
  | 'Confirmado'
  | 'En Curso'
  | 'Finalizado'
  | 'Suspendido';

export type AttendeeKind = 'Deportista' | 'Socio' | 'Familia / Tutor' | 'Invitado' | 'Prensa';

export interface EventRegistration {
  id: string;
  ticketCode: string;
  fullName: string;
  docOrPhone: string;
  kind: AttendeeKind;
  paymentStatus: 'Pagado' | 'Pendiente' | 'Sin cargo';
  ticketPrice: number;
  checkedIn: boolean;
  checkedInAt?: string;
  sectorNote: string;
}

export interface EventTaskItem {
  id: string;
  label: string;
  area: 'Logística' | 'Seguridad' | 'Finanzas' | 'Difusión';
  done: boolean;
}

export interface EventStaffAssignment {
  id: string;
  staffName: string;
  role: string;
  shiftTime: string;
  confirmed: boolean;
}

export interface EventAgendaBlock {
  id: string;
  time: string;
  title: string;
  responsible: string;
  done: boolean;
}

export interface EventExpenseItem {
  id: string;
  concept: string;
  category: string;
  amount: number;
}

export interface InstitutionalEvent {
  id: string;
  title: string;
  category: EventCategory;
  status: EventOperationalStatus;
  dateISO: string;
  startTime: string;
  endTime: string;
  venue: string;
  coordinator: string;
  capacity: number;
  ticketPrice: number;
  budgetCap: number;
  description: string;
  registrations: EventRegistration[];
  tasks: EventTaskItem[];
  staff: EventStaffAssignment[];
  agenda: EventAgendaBlock[];
  expenses: EventExpenseItem[];
}

export interface EventBlueprint {
  id: string;
  title: string;
  category: EventCategory;
  summary: string;
  defaultDurationHours: number;
  defaultCapacity: number;
  defaultTicketPrice: number;
  defaultBudgetCap: number;
  tasks: Array<{ label: string; area: EventTaskItem['area'] }>;
  staffRoles: string[];
  agenda: Array<{ time: string; title: string; responsible: string }>;
}

export const EVENT_CATEGORIES: EventCategory[] = [
  'Torneo Interno',
  'Jornada & Clínica',
  'Peña & Recaudación',
  'Acto Institucional',
  'Campus Intensivo',
  'Encuentro Social',
];

export const EVENT_STATUSES: EventOperationalStatus[] = [
  'Planificación',
  'Inscripciones Abiertas',
  'Confirmado',
  'En Curso',
  'Finalizado',
  'Suspendido',
];

export const EVENT_BLUEPRINTS: EventBlueprint[] = [
  {
    id: 'bp_torneo',
    title: 'Torneo Relámpago / Copa Interna',
    category: 'Torneo Interno',
    summary: 'Fixture de 1 jornada con planilleros, hidratación, premiación y cantina POS.',
    defaultDurationHours: 6,
    defaultCapacity: 120,
    defaultTicketPrice: 4500,
    defaultBudgetCap: 180000,
    tasks: [
      { label: 'Confirmar llaves, planillas de partido y árbitros', area: 'Logística' },
      { label: 'Revisar botiquín, DEA y cobertura médica en campo', area: 'Seguridad' },
      { label: 'Habilitar caja de entradas y stock de cantina POS', area: 'Finanzas' },
      { label: 'Publicar cronograma oficial en Portal de Familias', area: 'Difusión' },
    ],
    staffRoles: ['Director de Torneo', 'Planillero Central', 'Guardia Médica', 'Caja / Cantina'],
    agenda: [
      { time: '08:30', title: 'Acreditación de delegaciones y control QR', responsible: 'Recepción' },
      { time: '09:30', title: 'Inicio fase clasificatoria', responsible: 'Coordinación' },
      { time: '13:30', title: 'Semifinales, final y entrega de copas', responsible: 'Comisión' },
    ],
  },
  {
    id: 'bp_pena',
    title: 'Peña Familiar & Recaudación de Subcomisión',
    category: 'Peña & Recaudación',
    summary: 'Evento social nocturno con entradas anticipadas, buffet y sorteos de sponsors.',
    defaultDurationHours: 4,
    defaultCapacity: 180,
    defaultTicketPrice: 6000,
    defaultBudgetCap: 240000,
    tasks: [
      { label: 'Armado de mesas, sonido e iluminación en SUM', area: 'Logística' },
      { label: 'Control de accesos y salida de emergencia despejada', area: 'Seguridad' },
      { label: 'Imprimir talonario / QR de cobro para buffet', area: 'Finanzas' },
      { label: 'Difundir flyer y menú en Muro Social y grupos', area: 'Difusión' },
    ],
    staffRoles: ['Coordinador General', 'Puerta & QR', 'Parrilla / Buffet', 'Animación'],
    agenda: [
      { time: '20:30', title: 'Apertura de puertas y acreditación', responsible: 'Puerta' },
      { time: '21:30', title: 'Cena show y reconocimiento a categorías', responsible: 'Comisión' },
      { time: '23:15', title: 'Sorteo oficial de indumentaria y cierre', responsible: 'Sponsors' },
    ],
  },
  {
    id: 'bp_clinica',
    title: 'Clínica Técnica / Campus de Perfeccionamiento',
    category: 'Jornada & Clínica',
    summary: 'Jornada intensiva con estaciones prácticas, análisis en VideoLab y certificados.',
    defaultDurationHours: 4,
    defaultCapacity: 45,
    defaultTicketPrice: 12000,
    defaultBudgetCap: 95000,
    tasks: [
      { label: 'Preparar estaciones de campo y proyector VideoLab', area: 'Logística' },
      { label: 'Verificar aptos médicos y deslindes firmados', area: 'Seguridad' },
      { label: 'Emitir diplomas digitales en Generador de Documentos', area: 'Difusión' },
    ],
    staffRoles: ['Disertante Principal', 'Asistente de Campo', 'VideoLab & Prensa'],
    agenda: [
      { time: '09:00', title: 'Bloque teórico y análisis de video', responsible: 'Staff Técnico' },
      { time: '10:30', title: 'Módulo práctico en campo por estaciones', responsible: 'Profesores' },
      { time: '12:30', title: 'Feedback individual y entrega de diplomas', responsible: 'Dirección' },
    ],
  },
  {
    id: 'bp_acto',
    title: 'Acto Institucional & Premiación Anual',
    category: 'Acto Institucional',
    summary: 'Ceremonia oficial de temporada con menciones, autoridades y prensa.',
    defaultDurationHours: 3,
    defaultCapacity: 250,
    defaultTicketPrice: 0,
    defaultBudgetCap: 150000,
    tasks: [
      { label: 'Listado de distinciones, medallas y plaquetas', area: 'Logística' },
      { label: 'Prueba de audio, himno y proyección institucional', area: 'Difusión' },
      { label: 'Protocolo de ubicación para familias y autoridades', area: 'Seguridad' },
    ],
    staffRoles: ['Maestro de Ceremonias', 'Protocolo', 'Fotografía & Prensa'],
    agenda: [
      { time: '19:00', title: 'Recepción de familias y autoridades', responsible: 'Protocolo' },
      { time: '19:30', title: 'Palabras de apertura y balance de temporada', responsible: 'Presidencia' },
      { time: '20:15', title: 'Entrega de premios y foto grupal', responsible: 'Cuerpo Técnico' },
    ],
  },
];

export function createTicketCode(seed?: number): string {
  const num = seed ?? Math.floor(1000 + Math.random() * 9000);
  return `EVT-${num}`;
}

export function getEventTicketRevenue(ev: InstitutionalEvent): number {
  return ev.registrations
    .filter((r) => r.paymentStatus === 'Pagado')
    .reduce((acc, r) => acc + (r.ticketPrice || 0), 0);
}

export function getEventTotalExpenses(ev: InstitutionalEvent): number {
  return ev.expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
}

export function getEventCheckInCount(ev: InstitutionalEvent): number {
  return ev.registrations.filter((r) => r.checkedIn).length;
}

export function getEventTaskProgress(ev: InstitutionalEvent): { done: number; total: number; pct: number } {
  const total = ev.tasks.length;
  const done = ev.tasks.filter((t) => t.done).length;
  return {
    done,
    total,
    pct: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

export function buildSeedEvents(_institutionId: string, _coordinatorDefault: string): InstitutionalEvent[] {
  return [];
}

export function exportEventDossierCSV(
  ev: InstitutionalEvent,
  institutionName: string,
  currency: string
): void {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rev = getEventTicketRevenue(ev);
  const exp = getEventTotalExpenses(ev);

  const lines: string[] = [
    [esc('Institución'), esc(institutionName)].join(','),
    [esc('Evento'), esc(ev.title)].join(','),
    [esc('Categoría'), esc(ev.category)].join(','),
    [esc('Fecha y Horario'), esc(`${ev.dateISO} ${ev.startTime}-${ev.endTime}`)].join(','),
    [esc('Sede'), esc(ev.venue)].join(','),
    [esc('Estado'), esc(ev.status)].join(','),
    [esc(`Ingresos Entradas (${currency})`), esc(rev)].join(','),
    [esc(`Egresos (${currency})`), esc(exp)].join(','),
    [esc(`Balance Neto (${currency})`), esc(rev - exp)].join(','),
    '',
    ['Código Ticket', 'Nombre Completo', 'Documento / Tel', 'Tipo', 'Pago', `Importe (${currency})`, 'Acreditado QR', 'Sector']
      .map(esc)
      .join(','),
  ];

  ev.registrations.forEach((r) => {
    lines.push(
      [
        r.ticketCode,
        r.fullName,
        r.docOrPhone,
        r.kind,
        r.paymentStatus,
        r.ticketPrice,
        r.checkedIn ? `Sí (${r.checkedInAt || 'OK'})` : 'Pendiente',
        r.sectorNote,
      ]
        .map(esc)
        .join(',')
    );
  });

  const blob = new Blob([`\ufeff${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SportPro_Evento_${ev.dateISO}_${ev.title.slice(0, 24).replace(/\s+/g, '_')}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSingleEventICS(ev: InstitutionalEvent, institutionName: string): void {
  const fmtDT = (dateISO: string, timeHHMM: string) =>
    `${dateISO.replace(/-/g, '')}T${timeHHMM.replace(':', '')}00`;
  const escICS = (t: string) =>
    (t || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SportPro Universe//Eventos 2.0//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${ev.id}@sportpro`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART:${fmtDT(ev.dateISO, ev.startTime)}`,
    `DTEND:${fmtDT(ev.dateISO, ev.endTime)}`,
    `SUMMARY:${escICS(ev.title)}`,
    `LOCATION:${escICS(`${ev.venue} — ${institutionName}`)}`,
    `DESCRIPTION:${escICS(`${ev.category} · Coordina: ${ev.coordinator}. ${ev.description}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SportPro_Evento_${ev.dateISO}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
