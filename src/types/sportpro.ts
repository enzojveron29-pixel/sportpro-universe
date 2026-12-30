export type RoleGroup =
  | 'Jefes & Alta Dirección'
  | 'Profesores & Cuerpo Técnico'
  | 'Salud & Ciencias del Deporte'
  | 'Deportistas, Clientes & Usuarios';

export type SportProRole =
  | 'Superadmin'
  | 'Presidente'
  | 'Administrador'
  | 'Dueño de Gimnasio'
  | 'Profesor'
  | 'Entrenador'
  | 'Director Técnico (DT)'
  | 'Preparador Físico'
  | 'Nutricionista'
  | 'Fisioterapeuta'
  | 'Atleta/Deportista'
  | 'Cliente'
  | 'Alumno'
  | 'Usuario general';

export type FeeStatus =
  | 'Vigente'
  | 'Proxima a vencer'
  | 'Vence hoy'
  | 'Vitalicia'
  | 'Pendiente';

export type ScreenTransitionMode = 'none' | 'cube3d' | 'flip3d' | 'depth' | 'slide';

export type EmergencyType =
  | 'Paro cardíaco / RCP'
  | 'Traumatismo / Hemorragia'
  | 'Incendio / Humo'
  | 'Tormenta eléctrica'
  | 'Fuga de gas / Químicos'
  | 'Ahogamiento / Piscina'
  | 'Golpe de calor'
  | 'Seguridad / Intrusión'
  | 'Emergencia general (PAS)';

export interface InstitutionBranch {
  id: string;
  name: string;
  code: string;
  address?: string;
  city?: string;
  modality?: 'Presencial' | 'Híbrida' | 'Virtual' | 'Domicilio';
  isPrimary?: boolean;
  active: boolean;
}

export interface InstitutionMembershipRecord {
  institutionId: string;
  userId: string;
  role: SportProRole;
  roleLabel?: string;
  ax02RoleCode?: string;
  ax02RoleTitle?: string;
  scopeLevel?: 'institution' | 'branch' | 'discipline' | 'group' | 'external' | 'self_family';
  professionalLicense?: string;
  expiresAtISO?: string;
  orgProfileId?: string;
  minorSafeguardingCleared?: boolean;
  sedeId?: string;
  sedeName?: string;
  disciplines?: string[];
  assignedProfessorId?: string;
  assignedProfessorName?: string;
  status: 'active' | 'pending' | 'suspended';
  joinedAt?: string;
  updatedAt?: string;
}

export interface Institution {
  id: string;
  name: string;
  commercialName?: string;
  code: string;
  rubro: string;
  primaryColor: string;
  secondaryColor: string;
  crestInitials: string;
  plan: 'Pro Club' | 'Universe Enterprise' | 'Smart Gym' | 'Academia Elite';
  feeStatus: 'Vigente' | 'Proxima a vencer' | 'Vence hoy' | 'Vitalicia' | 'Suspendida';
  currency: string;
  ownerId: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  taxId?: string;
  website?: string;
  additionalContactInfo?: string;
  logoUrl?: string;
  orgProfileId?: string;
  sectorCode?: string;
  orgProfileTitle?: string;
  branches?: InstitutionBranch[];
  enabledServices?: string[];
  minorGuardianRequired?: boolean;
  clinicalPrivacyEnabled?: boolean;
  onboardingConfig?: Record<string, unknown>;
}

export interface UserProfile {
  uid: string;
  officialId: string;
  displayName: string;
  username?: string;
  email: string;
  phone?: string;
  dni?: string;
  role: SportProRole;
  activeInstitutionId: string;
  institutionIds: string[];
  memberships?: Record<string, InstitutionMembershipRecord>;
  feeStatus: FeeStatus;
  avatarUrl?: string;
  authMode: 'firebase' | 'google' | 'official_id' | 'phone';
  assignedDiscipline?: string;
  assignedProfessorId?: string;
  assignedProfessorName?: string;
  membershipPlanId?: string;
  membershipPlanName?: string;
  membershipDurationUnit?: 'days' | 'months';
  membershipDurationValue?: number;
  membershipDurationLabel?: string;
  membershipApprovedAtISO?: string;
  membershipExpiresAtISO?: string;
  membershipStatus?: 'Pendiente' | 'En revisión' | 'Requiere corrección' | 'Aprobado' | 'Rechazado' | 'Vencida';
  receiptUrl?: string;
  receiptName?: string;
}

export interface SystemArea {
  id: string;
  number: number;
  name: string;
  shortName: string;
  description: string;
  superadminOnly?: boolean;
}

export interface SystemModule {
  id: string;
  areaId: string;
  title: string;
  shortTitle: string;
  description: string;
  keywords: string[];
  studioCapable?: boolean;
  highlighted?: boolean;
  allowedRoles: SportProRole[];
}

export interface RecentFunctionEntry {
  functionId: string;
  code: string;
  title: string;
  hostModuleId: string;
  usedAtISO: string;
}

export interface EmergencyAlert {
  id: string;
  institutionId: string;
  type: EmergencyType;
  title: string;
  location: string;
  status: 'active' | 'en_route' | 'acknowledged' | 'escalated' | 'resolved';
  emitterUid: string;
  emitterName: string;
  lastResponderName?: string;
  etaMinutes?: number;
  responderNote?: string;
  createdAt: string;
  updatedAt: string;
  responses: Array<{
    responderName: string;
    action: string;
    etaMinutes?: number;
    note?: string;
    at: string;
  }>;
}

export type ChatAvailability = 'Disponible' | 'En entrenamiento' | 'Ocupado' | 'Solo urgencias';

export type ChatMessageType = 'text' | 'image' | 'video' | 'audio' | 'document';

export interface ChatAttachmentMeta {
  id: string;
  name: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'video' | 'audio' | 'document';
  durationSec?: number;
}

export interface ChatMessage {
  id: string;
  institutionId: string;
  channelId: string;
  senderUid: string;
  senderName: string;
  senderRole: string;
  body: string;
  messageType?: ChatMessageType;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentMime?: string;
  attachmentSize?: number;
  audioDurationSec?: number;
  isVoiceNote?: boolean;
  replyToId?: string;
  replyToSender?: string;
  replyToPreview?: string;
  forwardedFrom?: string;
  mentions?: string[];
  reactions?: Record<string, string[]>;
  deliveredTo?: string[];
  readBy?: string[];
  editedAt?: string;
  deletedForAll?: boolean;
  hiddenForUids?: string[];
  allowedRoles?: string[];
  participantUids?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface ChatConversation {
  id: string;
  institutionId: string;
  type: 'direct' | 'group' | 'channel';
  title: string;
  description: string;
  avatarUrl?: string;
  sectorTag?: string;
  createdBy: string;
  adminUids: string[];
  memberUids: string[];
  allowedRoles: string[];
  onlyAdminsCanPost: boolean;
  lastMessageText: string;
  lastMessageAt: string;
  lastMessageSenderName?: string;
  lastMessageType?: ChatMessageType;
  createdAt: string;
  updatedAt: string;
}

export interface ChatPresenceUser {
  uid: string;
  institutionId: string;
  displayName: string;
  role: string;
  avatarUrl?: string;
  online: boolean;
  availability: ChatAvailability;
  lastSeenAt: string;
  typingInConvId?: string;
  typingUpdatedAt?: number;
}

export interface ChatUserPrefs {
  pinnedConvIds: string[];
  archivedConvIds: string[];
  mutedConvIds: string[];
  favoriteConvIds: string[];
  lastReadByConv: Record<string, string>;
  availability: ChatAvailability;
  notifSound: boolean;
  notifDesktop: boolean;
  notifDirectOnly: boolean;
  notifMentionsOnly: boolean;
}

export interface ModuleItem {
  id: string;
  institutionId: string;
  moduleId: string;
  areaId: string;
  title: string;
  subtitle?: string;
  category?: string;
  status: string;
  metricValue?: string;
  dateStr?: string;
  createdBy: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  action: string;
  moduleId: string;
  details: string;
  createdAt: string;
}

export interface OfflineAction {
  id: string;
  label: string;
  moduleId: string;
  createdAt: string;
  payload: Record<string, unknown>;
}

export type AlertCategory =
  | 'Salud & Médica'
  | 'Tesorería & Cuotas'
  | 'Rendimiento & GPS'
  | 'Seguridad & SOS'
  | 'Infraestructura'
  | 'Asistencia'
  | 'Sistema';

export type AlertStatus = 'open' | 'acknowledged' | 'snoozed' | 'resolved';

export interface AlertRule {
  id: string;
  title: string;
  description: string;
  category: AlertCategory;
  level: 'info' | 'warning' | 'critical';
  thresholdLabel: string;
  enabled: boolean;
  moduleId: string;
}

export interface AppNotification {
  id: string;
  institutionId?: string;
  title: string;
  body: string;
  level: 'info' | 'warning' | 'critical';
  category?: AlertCategory;
  status?: AlertStatus;
  read: boolean;
  moduleId?: string;
  assignee?: string;
  source?: string;
  dueDate?: string;
  snoozedUntil?: string;
  snoozedUntilISO?: string;
  resolutionNote?: string;
  createdAt: string;
  targetUserId?: string;
  targetRole?: string;
  pinned?: boolean;
  archived?: boolean;
  dismissed?: boolean;
  personalNote?: string;
  tags?: string[];
  isPersonalReminder?: boolean;
  dueAtISO?: string;
}

export interface QuickNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface LightAppearanceSettings {
  surfaceTone: 'crisp' | 'cool' | 'alabaster';
  cardBorderContrast: 'subtle' | 'defined';
  sidebarContrast: 'light' | 'slate';
}

export interface SmartQRPayload {
  code: string;
  type: 'athlete' | 'machine' | 'attendance' | 'facility' | 'public_card';
  institutionId: string;
  targetId: string;
  title: string;
  subtitle: string;
  metadata: Record<string, string>;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  durationSec: number;
  youtubeId?: string;
  thumbnailUrl?: string;
  category?: string;
  isLive?: boolean;
}

export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  channelTitle: string;
  durationText: string;
  durationSec: number;
  viewCountText: string;
  publishedTimeText: string;
  thumbnailUrl: string;
  isLive: boolean;
}

export type FeedReactionType = 'like' | 'love' | 'celebrate' | 'wow' | 'fire';
export type FeedPostType = 'novedad' | 'comunicado' | 'evento' | 'encuesta' | 'logro';
export type FeedAudienceSegment =
  | 'Todos'
  | 'Familias'
  | 'Staff Técnico'
  | 'Plantel Superior'
  | 'Juveniles'
  | 'Socios';
export type FeedPostUrgency = 'Normal' | 'Destacado' | 'Urgente';
export type FeedPostBackground = 'none' | 'sky' | 'emerald' | 'amber' | 'rose' | 'slate';

export interface FeedMediaItem {
  id: string;
  kind: 'image' | 'video' | 'document';
  url: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
  caption?: string;
}

export interface FeedPollOption {
  id: string;
  label: string;
  voterUids: string[];
}

export interface FeedPoll {
  question: string;
  closesAtISO?: string;
  options: FeedPollOption[];
}

export interface FeedEventMeta {
  dateLabel: string;
  location: string;
  rsvpGoingUids: string[];
  rsvpInterestedUids: string[];
}

export interface FeedComment {
  id: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  authorAvatarUrl?: string;
  text: string;
  replyToCommentId?: string;
  replyToAuthorName?: string;
  likedBy: string[];
  createdAt: string;
  editedAt?: string;
}

export interface FeedPost {
  id: string;
  institutionId: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  authorArea?: string;
  authorAvatarUrl?: string;
  postType: FeedPostType;
  audienceSegment: FeedAudienceSegment;
  urgency: FeedPostUrgency;
  title?: string;
  body: string;
  backgroundStyle?: FeedPostBackground;
  media: FeedMediaItem[];
  poll?: FeedPoll;
  eventMeta?: FeedEventMeta;
  feelingOrTag?: string;
  pinned: boolean;
  requiresReadAck: boolean;
  readAckUids: string[];
  totalTarget: number;
  reactions: Record<FeedReactionType, string[]>;
  comments: FeedComment[];
  sharesCount: number;
  createdAt: string;
  updatedAt: string;
  editedAt?: string;
}

export interface FeedStory {
  id: string;
  institutionId: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  authorAvatarUrl?: string;
  title: string;
  caption?: string;
  mediaUrl?: string;
  mediaKind: 'image' | 'text';
  gradientClass: string;
  audienceSegment: FeedAudienceSegment;
  viewedByUids: string[];
  reactedByUids: string[];
  createdAt: string;
  expiresAt: string;
}

export interface FeedUserPrefs {
  savedPostIds: string[];
  hiddenPostIds: string[];
}


