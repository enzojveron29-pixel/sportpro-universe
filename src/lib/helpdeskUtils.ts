export type TicketPriority = 'Crítica' | 'Alta' | 'Media' | 'Baja';

export type TicketStatus =
  | 'Abierto'
  | 'En Progreso'
  | 'Esperando Respuesta'
  | 'Resuelto'
  | 'Cerrado';

export type TicketCategory =
  | 'Infraestructura & Mantenimiento'
  | 'Cuotas, Cobranzas & Facturación'
  | 'Accesos, Carnets & QR'
  | 'Indumentaria & Tienda'
  | 'Médico & Apto Físico'
  | 'Sistemas & Soporte App'
  | 'Atención al Socio & Sugerencias';

export type TicketChannel =
  | 'Portal Socio'
  | 'Presencial / Recepción'
  | 'WhatsApp / Chat'
  | 'QR Sede'
  | 'Email';

export interface TicketComment {
  id: string;
  author: string;
  role: string;
  body: string;
  createdAtISO: string;
  isInternalNote: boolean;
}

export interface TicketChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface HelpDeskTicket {
  id: string;
  code: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  channel: TicketChannel;
  requesterName: string;
  requesterRole: string;
  requesterContact: string;
  assigneeName: string;
  assigneeArea: string;
  location: string;
  linkedRef?: string;
  createdAtISO: string;
  updatedAtISO: string;
  dueAtISO: string;
  resolvedAtISO?: string;
  checklist: TicketChecklistItem[];
  comments: TicketComment[];
  satisfactionRating?: 1 | 2 | 3 | 4 | 5;
  satisfactionComment?: string;
}

export interface HelpDeskMacro {
  id: string;
  title: string;
  category: TicketCategory | 'General';
  body: string;
}

export interface HelpDeskFaqArticle {
  id: string;
  title: string;
  category: TicketCategory;
  summary: string;
  steps: string[];
  helpfulCount: number;
  updatedAtISO: string;
}

export interface HelpDeskStoreState {
  tickets: HelpDeskTicket[];
  macros: HelpDeskMacro[];
  faqs: HelpDeskFaqArticle[];
}

export const TICKET_CATEGORIES: TicketCategory[] = [
  'Infraestructura & Mantenimiento',
  'Cuotas, Cobranzas & Facturación',
  'Accesos, Carnets & QR',
  'Indumentaria & Tienda',
  'Médico & Apto Físico',
  'Sistemas & Soporte App',
  'Atención al Socio & Sugerencias',
];

export const TICKET_PRIORITIES: TicketPriority[] = ['Crítica', 'Alta', 'Media', 'Baja'];

export const TICKET_STATUSES: TicketStatus[] = [
  'Abierto',
  'En Progreso',
  'Esperando Respuesta',
  'Resuelto',
  'Cerrado',
];

export const TICKET_CHANNELS: TicketChannel[] = [
  'Portal Socio',
  'Presencial / Recepción',
  'WhatsApp / Chat',
  'QR Sede',
  'Email',
];

export const ASSIGNEE_AREAS: { area: string; defaultLead: string }[] = [
  { area: 'Mantenimiento & Predio', defaultLead: 'Mantenimiento & Predio' },
  { area: 'Administración & Cobranzas', defaultLead: 'Administración & Cobranzas' },
  { area: 'Recepción & Accesos', defaultLead: 'Recepción & Accesos' },
  { area: 'Coordinación Deportiva', defaultLead: 'Coordinación Deportiva' },
  { area: 'Ciencias Médicas & Kinesiología', defaultLead: 'Área Médica' },
  { area: 'Sistemas & Soporte Digital', defaultLead: 'Soporte Digital' },
];

export const SLA_HOURS_BY_PRIORITY: Record<TicketPriority, number> = {
  Crítica: 4,
  Alta: 24,
  Media: 48,
  Baja: 72,
};

export interface TicketTemplatePreset {
  id: string;
  label: string;
  category: TicketCategory;
  priority: TicketPriority;
  assigneeArea: string;
  assigneeName: string;
  titlePrefix: string;
  checklist: string[];
}

export const TICKET_TEMPLATES: TicketTemplatePreset[] = [
  {
    id: 'tpl_equip',
    label: 'Falla de equipamiento / cancha',
    category: 'Infraestructura & Mantenimiento',
    priority: 'Alta',
    assigneeArea: 'Mantenimiento & Predio',
    assigneeName: 'Mantenimiento & Predio',
    titlePrefix: 'Revisión técnica en ',
    checklist: [
      'Inspección visual y señalización preventiva en zona',
      'Diagnóstico de repuesto o reparación requerida',
      'Prueba operativa y habilitación segura',
    ],
  },
  {
    id: 'tpl_billing',
    label: 'Reclamo de cuota / facturación',
    category: 'Cuotas, Cobranzas & Facturación',
    priority: 'Media',
    assigneeArea: 'Administración & Cobranzas',
    assigneeName: 'Administración & Cobranzas',
    titlePrefix: 'Ajuste o verificación de cuota — ',
    checklist: [
      'Validar comprobante / movimiento en caja',
      'Regularizar estado de cuenta del socio',
      'Enviar recibo o nota de crédito al solicitante',
    ],
  },
  {
    id: 'tpl_access',
    label: 'Problema de acceso / carnet QR',
    category: 'Accesos, Carnets & QR',
    priority: 'Alta',
    assigneeArea: 'Recepción & Accesos',
    assigneeName: 'Recepción & Accesos',
    titlePrefix: 'Habilitación acceso QR — ',
    checklist: [
      'Verificar vigencia de cuota y apto médico',
      'Regenerar credencial SmartQR / molinete',
      'Confirmar ingreso exitoso con el socio',
    ],
  },
  {
    id: 'tpl_medical',
    label: 'Apto físico / cobertura médica',
    category: 'Médico & Apto Físico',
    priority: 'Media',
    assigneeArea: 'Ciencias Médicas & Kinesiología',
    assigneeName: 'Área Médica',
    titlePrefix: 'Validación apto médico — ',
    checklist: [
      'Revisar certificado y firma médica',
      'Cargar fecha de vencimiento en legajo',
      'Habilitar estado deportivo en padrón',
    ],
  },
];

export function computeDueDateISO(createdISO: string, priority: TicketPriority): string {
  const createdMs = new Date(createdISO).getTime();
  const hours = SLA_HOURS_BY_PRIORITY[priority] ?? 48;
  return new Date(createdMs + hours * 3600 * 1000).toISOString();
}

export interface TicketSlaStatus {
  label: string;
  state: 'ok' | 'warning' | 'breached' | 'closed';
  hoursDelta: number;
}

export function getTicketSlaInfo(ticket: HelpDeskTicket, nowMs: number = Date.now()): TicketSlaStatus {
  if (ticket.status === 'Resuelto' || ticket.status === 'Cerrado') {
    const resolvedMs = ticket.resolvedAtISO ? new Date(ticket.resolvedAtISO).getTime() : nowMs;
    const dueMs = new Date(ticket.dueAtISO).getTime();
    const met = resolvedMs <= dueMs;
    return {
      label: met ? 'SLA cumplido' : 'Cerrado fuera de SLA',
      state: 'closed',
      hoursDelta: Math.round((dueMs - resolvedMs) / 3600000),
    };
  }

  const dueMs = new Date(ticket.dueAtISO).getTime();
  const diffMs = dueMs - nowMs;
  const diffHours = diffMs / 3600000;

  if (diffMs <= 0) {
    const overdueHours = Math.max(1, Math.round(Math.abs(diffHours)));
    return {
      label: `SLA vencido (-${overdueHours}h)`,
      state: 'breached',
      hoursDelta: -overdueHours,
    };
  }

  const totalHours = SLA_HOURS_BY_PRIORITY[ticket.priority];
  if (diffHours <= Math.max(1, totalHours * 0.25)) {
    const remMins = Math.max(1, Math.round(diffMs / 60000));
    return {
      label: remMins < 90 ? `Vence en ${remMins}m` : `Vence en ${Math.round(diffHours)}h`,
      state: 'warning',
      hoursDelta: Math.round(diffHours),
    };
  }

  if (diffHours < 24) {
    return {
      label: `${Math.max(1, Math.round(diffHours))}h restantes`,
      state: 'ok',
      hoursDelta: Math.round(diffHours),
    };
  }

  const days = Math.floor(diffHours / 24);
  const remH = Math.round(diffHours % 24);
  return {
    label: remH > 0 ? `${days}d ${remH}h restantes` : `${days}d restantes`,
    state: 'ok',
    hoursDelta: Math.round(diffHours),
  };
}

export function formatRelativeTimeES(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Recién';
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Hace ${days} d`;
}

export function formatDateTimeShortES(iso: string): string {
  try {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${mi}`;
  } catch {
    return iso.slice(0, 16);
  }
}

export function nextTicketCode(existing: HelpDeskTicket[]): string {
  let maxNum = 1040;
  existing.forEach((t) => {
    const match = t.code.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return `TCK-${maxNum + 1}`;
}

export function exportHelpDeskCSV(tickets: HelpDeskTicket[], institutionName: string): void {
  const esc = (v: string | number | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows: string[] = [
    ['Institución', institutionName, 'Exportado', new Date().toISOString().slice(0, 16).replace('T', ' ')].map(esc).join(','),
    '',
    ['Código', 'Título', 'Categoría', 'Prioridad', 'Estado', 'Canal', 'Solicitante', 'Área / Responsable', 'Ubicación', 'Creado', 'Vencimiento SLA', 'CSAT'].map(esc).join(','),
  ];

  tickets.forEach((t) => {
    rows.push(
      [
        t.code,
        t.title,
        t.category,
        t.priority,
        t.status,
        t.channel,
        `${t.requesterName} (${t.requesterRole})`,
        `${t.assigneeName} · ${t.assigneeArea}`,
        t.location,
        formatDateTimeShortES(t.createdAtISO),
        formatDateTimeShortES(t.dueAtISO),
        t.satisfactionRating ? `${t.satisfactionRating}/5` : 'Sin calificar',
      ]
        .map(esc)
        .join(',')
    );
  });

  const blob = new Blob([`\ufeff${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SportPro_MesaDeAyuda_${institutionName.replace(/\s+/g, '_')}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildSeedHelpDeskState(_institutionId: string, _currentUserName: string): HelpDeskStoreState {
  return { tickets: [], macros: [], faqs: [] };
}
