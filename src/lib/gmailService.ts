import { setCloudLocalItem } from './cloudLocalWrite';
import { AudienceSegment, ComunidadStoreState, OfficialEmailRecord } from './comunidadUtils';
import { EffectiveNotification } from '../types/notifications';
import { ModuleItem } from '../types/sportpro';
import { MediaAttachment } from './mediaUtils';

export type GmailFolder =
  | 'recibidos'
  | 'destacados'
  | 'importantes'
  | 'enviados'
  | 'borradores'
  | 'spam'
  | 'compras'
  | 'todos'
  | 'papelera';

export type GmailCategoryTab = 'principal' | 'notificaciones' | 'foros';
export type GmailBackdropMode = 'paisaje' | 'claro' | 'oscuro';
export type GmailDensity = 'comoda' | 'compacta';
export type GmailPresenceStatus = 'activo' | 'ausente' | 'no_molestar';

export type GmailSourceKind =
  | 'mail'
  | 'official_campaign'
  | 'notification'
  | 'bulletin'
  | 'task'
  | 'press'
  | 'poll'
  | 'ledger';

export interface GmailLabel {
  id: string;
  name: string;
  color: string;
}

export interface GmailReply {
  id: string;
  fromName: string;
  fromEmail: string;
  to: string;
  body: string;
  sentAtISO: string;
  attachments?: MediaAttachment[];
}

export interface GmailMessage {
  id: string;
  threadId: string;
  fromName: string;
  fromEmail: string;
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  body: string;
  snippet: string;
  dateISO: string;
  folder: 'recibidos' | 'enviados' | 'borradores' | 'spam' | 'papelera';
  category: GmailCategoryTab;
  read: boolean;
  starred: boolean;
  important: boolean;
  archived?: boolean;
  isPurchase?: boolean;
  labelIds: string[];
  hasAttachments?: boolean;
  attachments?: MediaAttachment[];
  sourceKind: GmailSourceKind;
  sourceModuleId?: string;
  sourceEntityId?: string;
  segment?: AudienceSegment;
  recipientCount?: number;
  templateName?: string;
  openRate?: number;
  scheduledFor?: string;
  replies: GmailReply[];
}

export interface GmailMetaOverride {
  read?: boolean;
  starred?: boolean;
  important?: boolean;
  archived?: boolean;
  folder?: 'recibidos' | 'enviados' | 'borradores' | 'spam' | 'papelera';
  labelIds?: string[];
  deletedForever?: boolean;
  replies?: GmailReply[];
}

export interface GmailMailboxState {
  messages: GmailMessage[];
  overrides: Record<string, GmailMetaOverride>;
  labels: GmailLabel[];
  backdropMode: GmailBackdropMode;
  density: GmailDensity;
  presence: GmailPresenceStatus;
  signature: string;
  autoAppendSignature: boolean;
}

export interface GmailRecipientSuggestion {
  label: string;
  email: string;
  meta: string;
  kind: 'person' | 'segment' | 'self';
  segment?: AudienceSegment;
}

export const GMAIL_AUDIENCE_COUNTS: Record<AudienceSegment, number> = {
  Todos: 268,
  Familias: 185,
  'Staff Técnico': 32,
  'Plantel Superior': 28,
  Juveniles: 78,
  Socios: 214,
};

export const DEFAULT_GMAIL_LABELS: GmailLabel[] = [
  { id: 'lbl_convocatorias', name: 'Convocatorias', color: '#2563EB' },
  { id: 'lbl_tesoreria', name: 'Tesorería', color: '#059669' },
  { id: 'lbl_medico', name: 'Médico', color: '#DC2626' },
  { id: 'lbl_familias', name: 'Familias', color: '#D97706' },
  { id: 'lbl_prensa', name: 'Prensa', color: '#7C3AED' },
];

export const LABEL_COLOR_PALETTE = [
  '#2563EB',
  '#059669',
  '#DC2626',
  '#D97706',
  '#7C3AED',
  '#0891B2',
  '#DB2777',
  '#475569',
];

export const DEFAULT_SIGNATURE_TEMPLATE = (instName: string, userName: string, role?: string) =>
  `--\n${userName}${role ? ` · ${role}` : ''}\n${instName}\nEnviado desde SportPro Correo Institucional`;

export function buildGmailStorageKey(institutionId: string, userId?: string): string {
  return `sportpro_gmail_mailbox_v1_${institutionId}_${userId || 'local'}`;
}

export function createEmptyMailboxState(
  instName: string,
  userName: string,
  role?: string,
  isDarkTheme?: boolean
): GmailMailboxState {
  return {
    messages: [],
    overrides: {},
    labels: DEFAULT_GMAIL_LABELS,
    backdropMode: isDarkTheme ? 'oscuro' : 'paisaje',
    density: 'comoda',
    presence: 'activo',
    signature: DEFAULT_SIGNATURE_TEMPLATE(instName, userName, role),
    autoAppendSignature: true,
  };
}

export function loadGmailMailbox(
  storageKey: string,
  instName: string,
  userName: string,
  role?: string,
  isDarkTheme?: boolean
): GmailMailboxState {
  const fallback = createEmptyMailboxState(instName, userName, role, isDarkTheme);
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GmailMailboxState>;
    return {
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      overrides:
        parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      labels:
        Array.isArray(parsed.labels) && parsed.labels.length > 0
          ? parsed.labels
          : DEFAULT_GMAIL_LABELS,
      backdropMode:
        parsed.backdropMode === 'paisaje' ||
        parsed.backdropMode === 'claro' ||
        parsed.backdropMode === 'oscuro'
          ? parsed.backdropMode
          : fallback.backdropMode,
      density: parsed.density === 'compacta' ? 'compacta' : 'comoda',
      presence:
        parsed.presence === 'ausente' || parsed.presence === 'no_molestar'
          ? parsed.presence
          : 'activo',
      signature: typeof parsed.signature === 'string' ? parsed.signature : fallback.signature,
      autoAppendSignature:
        typeof parsed.autoAppendSignature === 'boolean' ? parsed.autoAppendSignature : true,
    };
  } catch {
    return fallback;
  }
}

export function saveGmailMailbox(storageKey: string, state: GmailMailboxState): void {
  try {
    setCloudLocalItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function makeSnippet(text: string, maxLen = 140): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trim()}…`;
}

function parseSafeIso(value?: string): string {
  if (!value) return new Date().toISOString();
  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  // Support es-AR short format "DD/MM/YYYY, HH:mm" or "YYYY-MM-DD HH:mm"
  const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*,?\s*(\d{1,2}):(\d{2}))?/);
  if (m) {
    const [, d, mo, y, hh = '09', mm = '00'] = m;
    const dt = new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm));
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }
  return new Date().toISOString();
}

function isPurchaseText(text: string): boolean {
  return /cuota|pago|factura|comprobante|cobro|mercadopago|arancel|tesorer[íi]a|compra|tienda|recibo|membres[íi]a|suscripci[óo]n|deuda|abono|factura/i.test(
    text
  );
}

function inferLabelIdsFromText(text: string, existingLabels: GmailLabel[]): string[] {
  const lower = text.toLowerCase();
  const ids: string[] = [];
  const hasLabel = (id: string) => existingLabels.some((l) => l.id === id);
  if (hasLabel('lbl_convocatorias') && /convocator|citaci[óo]n|partido|torneo|delegaci[óo]n|gira/.test(lower)) {
    ids.push('lbl_convocatorias');
  }
  if (hasLabel('lbl_tesoreria') && isPurchaseText(lower)) {
    ids.push('lbl_tesoreria');
  }
  if (hasLabel('lbl_medico') && /m[ée]dic|apto|lesi[óo]n|salud|kinesi|sos|emergencia/.test(lower)) {
    ids.push('lbl_medico');
  }
  if (hasLabel('lbl_familias') && /familia|tutor|menor|padre|madre|autorizaci[óo]n/.test(lower)) {
    ids.push('lbl_familias');
  }
  if (hasLabel('lbl_prensa') && /prensa|gacetilla|medio|periodista|nota oficial/.test(lower)) {
    ids.push('lbl_prensa');
  }
  return ids;
}

export function formatGmailDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const date = new Date(ts);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date
      .toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: true })
      .replace('a. m.', 'a.m.')
      .replace('p. m.', 'p.m.');
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date
      .toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
      .replace('.', '');
  }
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export interface ExternalMailSources {
  institutionId: string;
  institutionName: string;
  senderEmail: string;
  userEmail: string;
  userName: string;
  store: ComunidadStoreState;
  notifications: EffectiveNotification[];
  moduleItems: ModuleItem[];
}

export function applyOverride(msg: GmailMessage, override?: GmailMetaOverride): GmailMessage | null {
  if (!override) return msg;
  if (override.deletedForever) return null;
  return {
    ...msg,
    read: typeof override.read === 'boolean' ? override.read : msg.read,
    starred: typeof override.starred === 'boolean' ? override.starred : msg.starred,
    important: typeof override.important === 'boolean' ? override.important : msg.important,
    archived: typeof override.archived === 'boolean' ? override.archived : msg.archived,
    folder: override.folder ?? msg.folder,
    labelIds: Array.isArray(override.labelIds) ? override.labelIds : msg.labelIds,
    replies: Array.isArray(override.replies) ? override.replies : msg.replies,
  };
}

/**
 * Unifica todos los correos, campañas oficiales, notificaciones, comunicados,
 * tareas del tablón, gacetillas de prensa y encuestas existentes de la app en
 * una única bandeja estilo Gmail.
 */
export function buildUnifiedGmailMessages(
  mailbox: GmailMailboxState,
  sources: ExternalMailSources
): GmailMessage[] {
  const seenIds = new Set<string>();
  const combined: GmailMessage[] = [];

  const pushMsg = (raw: GmailMessage) => {
    if (seenIds.has(raw.id)) return;
    seenIds.add(raw.id);
    const merged = applyOverride(raw, mailbox.overrides[raw.id]);
    if (merged) combined.push(merged);
  };

  // 1. Native mailbox messages (created inside Gmail client or drafts)
  for (const m of mailbox.messages) {
    pushMsg(m);
  }

  // 2. Existing Official Emails from EmailOficialModule / store.emails
  for (const em of sources.store.emails) {
    const id = `ext_email_${em.id}`;
    const alreadyMirrored = mailbox.messages.some(
      (m) => m.sourceEntityId === em.id && m.sourceKind === 'official_campaign'
    );
    if (alreadyMirrored) continue;

    const folder: GmailMessage['folder'] =
      em.status === 'Borrador' ? 'borradores' : 'enviados';
    const text = `${em.subject} ${em.body} ${em.templateName}`;
    pushMsg({
      id,
      threadId: id,
      fromName: sources.institutionName,
      fromEmail: sources.senderEmail,
      to: `${em.segment} (${em.recipientCount} dest.)`,
      subject: em.subject,
      body: em.body,
      snippet: makeSnippet(em.body),
      dateISO: parseSafeIso(em.sentAt),
      folder,
      category: 'principal',
      read: true,
      starred: false,
      important: /convocatoria|urgente/i.test(em.subject),
      isPurchase: isPurchaseText(text),
      labelIds: inferLabelIdsFromText(text, mailbox.labels),
      sourceKind: 'official_campaign',
      sourceModuleId: 'email_oficial',
      sourceEntityId: em.id,
      segment: em.segment,
      recipientCount: em.recipientCount,
      templateName: em.templateName,
      openRate: em.openRate,
      replies: [],
    });
  }

  // 3. Live Notifications from SportProContext -> Notificaciones tab
  for (const n of sources.notifications) {
    if (n.dismissed) continue;
    const id = `ext_notif_${n.id}`;
    const text = `${n.title} ${n.body} ${n.category || ''}`;
    const isPurchase =
      n.category === 'Tesorería & Cuotas' || isPurchaseText(text);
    pushMsg({
      id,
      threadId: id,
      fromName: n.source || n.category || 'Sistema SportPro',
      fromEmail: `alertas@${sources.senderEmail.split('@')[1] || 'sportpro.oficial'}`,
      to: sources.userEmail,
      subject: n.title,
      body: n.body || 'Notificación operativa generada en la plataforma institucional.',
      snippet: makeSnippet(n.body || n.title),
      dateISO: parseSafeIso(n.createdAt),
      folder: n.archived ? 'recibidos' : 'recibidos',
      category: n.level === 'critical' ? 'principal' : 'notificaciones',
      read: n.read,
      starred: Boolean(n.pinned),
      important: n.level === 'critical' || n.level === 'warning',
      archived: Boolean(n.archived),
      isPurchase,
      labelIds: inferLabelIdsFromText(text, mailbox.labels),
      sourceKind: 'notification',
      sourceModuleId: n.moduleId || 'alertas',
      sourceEntityId: n.id,
      replies: [],
    });
  }

  // 4. Institutional Module Items synced from OperationalModuleRenderer (email_oficial)
  const scopedItems = sources.moduleItems.filter(
    (item) =>
      !item.deleted &&
      item.institutionId === sources.institutionId &&
      item.moduleId === 'email_oficial'
  );
  for (const item of scopedItems) {
    const id = `ext_item_${item.id}`;
    const alreadyExists = mailbox.messages.some(
      (m) => m.subject === item.title || m.sourceEntityId === item.id
    );
    if (alreadyExists) continue;
    const text = `${item.title} ${item.subtitle || ''}`;
    pushMsg({
      id,
      threadId: id,
      fromName: sources.institutionName,
      fromEmail: sources.senderEmail,
      to: item.metricValue || 'Comunidad Institucional',
      subject: item.title,
      body: item.subtitle || 'Registro de comunicación oficial sincronizado.',
      snippet: makeSnippet(item.subtitle || item.title),
      dateISO: parseSafeIso(item.dateStr),
      folder: 'enviados',
      category: 'principal',
      read: true,
      starred: false,
      important: false,
      isPurchase: isPurchaseText(text),
      labelIds: inferLabelIdsFromText(text, mailbox.labels),
      sourceKind: 'ledger',
      sourceModuleId: 'email_oficial',
      sourceEntityId: item.id,
      replies: [],
    });
  }

  // 5. News Bulletins -> Foros tab
  for (const b of sources.store.bulletins) {
    const id = `ext_bulletin_${b.id}`;
    const text = `${b.title} ${b.summary} ${b.body}`;
    pushMsg({
      id,
      threadId: id,
      fromName: b.author || 'Noticias Institucionales',
      fromEmail: `noticias@${sources.senderEmail.split('@')[1] || 'sportpro.oficial'}`,
      to: b.segment,
      subject: b.title,
      body: `${b.summary}\n\n${b.body}`,
      snippet: makeSnippet(b.summary || b.body),
      dateISO: parseSafeIso(b.dateISO),
      folder: 'recibidos',
      category: 'foros',
      read: b.acknowledgedByMe,
      starred: b.pinned,
      important: b.channel === 'Urgente',
      isPurchase: isPurchaseText(text),
      labelIds: inferLabelIdsFromText(text, mailbox.labels),
      sourceKind: 'bulletin',
      sourceModuleId: 'noticias_internas',
      sourceEntityId: b.id,
      segment: b.segment,
      recipientCount: b.totalTarget,
      replies: [],
    });
  }

  // 6. Board Tasks & Announcements -> Notificaciones tab
  for (const t of sources.store.tasks) {
    if (!t.isAnnouncement && t.status === 'Completada') continue;
    const id = `ext_task_${t.id}`;
    const text = `${t.title} ${t.description} ${t.areaTag}`;
    pushMsg({
      id,
      threadId: id,
      fromName: t.author || t.assignee || 'Tablón de Coordinación',
      fromEmail: `tablon@${sources.senderEmail.split('@')[1] || 'sportpro.oficial'}`,
      to: sources.userEmail,
      subject: t.isAnnouncement ? `Comunicado: ${t.title}` : `Tarea: ${t.title}`,
      body: `${t.description}\n\nResponsable: ${t.assignee}\nÁrea: ${t.areaTag}\nEstado: ${t.status}\nVencimiento: ${t.dueDateISO}`,
      snippet: makeSnippet(t.description),
      dateISO: parseSafeIso(t.dueDateISO),
      folder: 'recibidos',
      category: t.isAnnouncement ? 'foros' : 'notificaciones',
      read: Boolean(t.readConfirmedByMe),
      starred: t.pinned,
      important: t.priority === 'Alta',
      isPurchase: isPurchaseText(text),
      labelIds: inferLabelIdsFromText(text, mailbox.labels),
      sourceKind: 'task',
      sourceModuleId: 'tareas_comunicados_tablon',
      sourceEntityId: t.id,
      replies: [],
    });
  }

  // 7. Press Releases -> Foros tab
  for (const pr of sources.store.pressReleases) {
    const id = `ext_press_${pr.id}`;
    pushMsg({
      id,
      threadId: id,
      fromName: pr.author || 'Prensa y Medios',
      fromEmail: `prensa@${sources.senderEmail.split('@')[1] || 'sportpro.oficial'}`,
      to: 'Medios & Comunidad',
      subject: `${pr.code} · ${pr.headline}`,
      body: `${pr.subtitle}\n\n${pr.body}`,
      snippet: makeSnippet(pr.subtitle || pr.body),
      dateISO: parseSafeIso(pr.dateISO),
      folder: pr.status === 'Borrador' ? 'borradores' : 'recibidos',
      category: 'foros',
      read: pr.status === 'Publicada',
      starred: false,
      important: false,
      labelIds: mailbox.labels.some((l) => l.id === 'lbl_prensa') ? ['lbl_prensa'] : [],
      sourceKind: 'press',
      sourceModuleId: 'prensa_medios',
      sourceEntityId: pr.id,
      replies: [],
    });
  }

  // 8. Polls -> Foros tab
  for (const poll of sources.store.polls) {
    const id = `ext_poll_${poll.id}`;
    const optionsSummary = poll.options.map((o) => `• ${o.label}: ${o.votes} voto(s)`).join('\n');
    pushMsg({
      id,
      threadId: id,
      fromName: 'Encuestas Institucionales',
      fromEmail: `comunidad@${sources.senderEmail.split('@')[1] || 'sportpro.oficial'}`,
      to: poll.segment,
      subject: `Encuesta: ${poll.question}`,
      body: `Participá de esta consulta institucional (${poll.status}).\n\nOpciones actuales:\n${optionsSummary}\n\nCierre: ${poll.closesAtISO}`,
      snippet: makeSnippet(poll.options.map((o) => o.label).join(' · ')),
      dateISO: parseSafeIso(poll.closesAtISO),
      folder: 'recibidos',
      category: 'foros',
      read: Boolean(poll.votedOptionId) || poll.status === 'Cerrada',
      starred: false,
      important: false,
      labelIds: [],
      sourceKind: 'poll',
      sourceModuleId: 'encuestas',
      sourceEntityId: poll.id,
      segment: poll.segment,
      replies: [],
    });
  }

  return combined.sort((a, b) => Date.parse(b.dateISO) - Date.parse(a.dateISO));
}

export function buildOfficialEmailFromGmail(params: {
  id: string;
  subject: string;
  body: string;
  templateName: string;
  segment: AudienceSegment;
  recipientCount: number;
  status: OfficialEmailRecord['status'];
}): OfficialEmailRecord {
  return {
    id: params.id,
    subject: params.subject,
    templateName: params.templateName,
    segment: params.segment,
    recipientCount: params.recipientCount,
    body: params.body,
    sentAt: new Date().toLocaleString('es-AR', { hour12: false }).slice(0, 16),
    openRate: params.status === 'Borrador' ? 0 : 100,
    status: params.status,
  };
}

export const SOURCE_MODULE_LABELS: Record<string, string> = {
  email_oficial: 'Email Oficial',
  noticias_internas: 'Noticias',
  tareas_comunicados_tablon: 'Tablón',
  prensa_medios: 'Prensa y Medios',
  encuestas: 'Encuestas',
  alertas: 'Centro de Alertas',
  chat: 'Chat',
  contenidos: 'Muro',
  documentos: 'Documentos',
  cuotas: 'Cuotas y Pagos',
  finanzas: 'Tesorería',
};
