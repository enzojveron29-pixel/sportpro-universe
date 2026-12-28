import type { SportProRole } from './sportpro.ts';

export type UltraScopeLevel = 'global' | 'institution' | 'module' | 'role' | 'user';

export interface UltraScopeTarget {
  level: UltraScopeLevel;
  institutionId?: string;
  moduleId?: string;
  role?: SportProRole;
  userId?: string;
}

export type UltraShadowLevel = 'none' | 'sm' | 'md' | 'glow';
export type UltraButtonSize = 'xs' | 'sm' | 'md' | 'lg';
export type UltraSpacingDensity = 'compact' | 'normal' | 'relaxed';
export type UltraTextAlign = 'left' | 'center' | 'right';
export type UltraCardStyle = 'neon' | 'glass' | 'solid' | 'editorial' | 'gradient' | 'bordered';
export type UltraCardHoverEffect = 'lift' | 'glow' | 'scale' | 'none';

export interface UltraVisualConfig {
  sansFont: string;
  displayFont: string;
  monoFont: string;
  fontSizeScale: number; // 0.85 to 1.25
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceBg: string;
  cardBg: string;
  navBarBg?: string;
  textColor?: string;
  borderColor?: string;
  cardBorderRadiusPx: number;
  cardShadow: UltraShadowLevel;
  cardStyle?: UltraCardStyle;
  cardBorderWidthPx?: number;
  cardShowImages?: boolean;
  cardHoverEffect?: UltraCardHoverEffect;
  bannerStartColor?: string;
  bannerEndColor?: string;
  bgImageOpacity?: number;
  buttonSize: UltraButtonSize;
  buttonRadiusPx: number;
  spacingDensity: UltraSpacingDensity;
  headerAlign: UltraTextAlign;
  headerTitle: string;
  headerSubtitle: string;
  footerText: string;
  logoUrl: string;
  bannerImageUrl: string;
  themeDefault: 'dark' | 'light' | 'system';
  customTexts: Record<string, string>; // key -> replacement text
  iconOverrides: Record<string, string>; // moduleId/buttonId -> lucide icon name
}

export interface UltraAccessibilityConfig {
  fontSizeMultiplier: number; // 1.0 to 1.4
  highContrast: boolean;
  spacingMultiplier: number; // 1.0 to 1.4
  focusRingStrong: boolean;
  reducedMotion: boolean;
  minTouchTarget44: boolean;
  keyboardNavHints: boolean;
}

export interface UltraLayoutElement {
  id: string;
  kind: 'module' | 'widget' | 'button' | 'custom_card';
  refId: string;
  label: string;
  subtitle?: string;
  visible: boolean;
  deleted: boolean;
  colSpan: 1 | 2 | 3 | 4;
}

export interface UltraLayoutSection {
  id: string;
  title: string;
  columns: 1 | 2 | 3 | 4;
  visible: boolean;
  deleted: boolean;
  items: UltraLayoutElement[];
}

export type UltraButtonActionType =
  | 'navigate'
  | 'open_module'
  | 'external_url'
  | 'whatsapp'
  | 'phone_call'
  | 'google_maps'
  | 'open_document'
  | 'download_file'
  | 'show_form'
  | 'internal_action';

export interface UltraButtonConfig {
  id: string;
  name: string;
  label: string;
  iconName: string;
  imageUrl?: string;
  color: string;
  size: UltraButtonSize;
  position: 'navbar' | 'toolbar' | 'quick_bar' | 'card' | 'floating' | 'custom_module';
  visible: boolean;
  actionType: UltraButtonActionType;
  targetValue: string;
  allowedRoles: SportProRole[];
  institutionIds: string[]; // ['*'] for all or explicit institution IDs
  order: number;
}

export type UltraFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'select'
  | 'textarea'
  | 'boolean'
  | 'email'
  | 'phone'
  | 'url';

export interface UltraCustomModuleField {
  id: string;
  key: string;
  label: string;
  type: UltraFieldType;
  required: boolean;
  options?: string[];
  showInTable: boolean;
  placeholder?: string;
}

export interface UltraCustomModule {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
  primaryColor: string;
  coverImageUrl?: string;
  areaId: string;
  categories: string[];
  subcategories: string[];
  filters: string[];
  fields: UltraCustomModuleField[];
  actionButtons: UltraButtonConfig[];
  allowedRoles: SportProRole[];
  institutionIds: string[]; // ['*'] or explicit institution IDs
  published: boolean;
  deleted?: boolean;
  duplicatedFromId?: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface UltraCustomModuleRecord {
  id: string;
  moduleId: string;
  institutionId: string;
  category: string;
  subcategory?: string;
  data: Record<string, string | number | boolean>;
  createdByUid: string;
  createdByName: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export type UltraContactCategory =
  | 'Emergencias'
  | 'Policía'
  | 'Bomberos'
  | 'Ambulancias'
  | 'Hospitales'
  | 'Centros Médicos'
  | 'Institucional'
  | 'Administradores'
  | 'Coordinadores'
  | 'Otro';

export interface UltraContactItem {
  id: string;
  category: UltraContactCategory;
  label: string;
  roleOrDept?: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  coordinates?: string;
  mapsUrl?: string;
  description: string;
  iconName: string;
  imageUrl?: string;
  institutionIds: string[]; // ['*'] or specific IDs
  visible: boolean;
  priorityOrder: number;
  updatedAtISO: string;
}

export interface UltraMenuCustomGroup {
  id: string;
  title: string;
  moduleIds: string[];
  order: number;
}

export interface UltraMenuConfig {
  defaultLandingModuleId: string;
  hiddenModuleIds: string[];
  sidebarOrderIds: string[];
  mobileBottomTabIds: string[];
  quickShortcutIds: string[];
  customGroups: UltraMenuCustomGroup[];
}

export interface UltraCustomRoleDef {
  id: string;
  name: string;
  baseRole: SportProRole;
  description: string;
  moduleIds: string[];
  operations: Array<'read' | 'create' | 'edit' | 'delete' | 'admin'>;
  institutionIds: string[];
  active: boolean;
}

export interface UltraTemporaryPermission {
  id: string;
  userId: string;
  userLabel: string;
  institutionId: string;
  moduleIds: string[];
  operations: Array<'read' | 'create' | 'edit' | 'delete' | 'admin'>;
  expiresAtISO: string;
  grantedBy: string;
  reason: string;
  active: boolean;
}

export interface UltraUserSecurityState {
  uid: string;
  suspended: boolean;
  reason?: string;
  sessionRevokedAfterISO?: string;
  twoFactorRequired?: boolean;
}

export type UltraAutomationTrigger =
  | 'member_registered'
  | 'fee_expiring'
  | 'payment_received'
  | 'institution_created'
  | 'event_upcoming'
  | 'runtime_error'
  | 'critical_config_changed'
  | 'scheduled_daily';

export type UltraAutomationAction =
  | 'in_app_notification'
  | 'web_push'
  | 'audit_log'
  | 'webhook_post'
  | 'emergency_alert'
  | 'auto_tag';

export interface UltraAutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  institutionIds: string[];
  triggerEvent: UltraAutomationTrigger;
  conditionField: string;
  conditionOperator: 'equals' | 'contains' | 'gt' | 'lt' | 'always';
  conditionValue: string;
  actionType: UltraAutomationAction;
  actionTarget: string;
  actionMessage: string;
  frequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
  lastRunAtISO?: string;
  runCount: number;
  lastError?: string;
}

export interface UltraAutomationExecutionLog {
  id: string;
  ruleId: string;
  ruleName: string;
  triggerEvent: UltraAutomationTrigger;
  institutionId: string;
  status: 'ok' | 'error';
  summary: string;
  timestampISO: string;
}

export interface UltraNotificationCampaign {
  id: string;
  title: string;
  body: string;
  iconName: string;
  color: string;
  linkModuleId?: string;
  linkUrl?: string;
  targetType: 'all_institutions' | 'institution' | 'roles' | 'users';
  targetInstitutionIds: string[];
  targetRoles: SportProRole[];
  targetUserIds: string[];
  urgent: boolean;
  scheduledForISO?: string;
  status: 'draft' | 'scheduled' | 'sent';
  sentAtISO?: string;
  deliveredCount: number;
  readByUserIds: string[];
  createdBy: string;
}

export interface UltraFeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  scope: 'global' | 'institution' | 'beta_users';
  targetInstitutionIds: string[];
  betaUserIds: string[];
  rolloutPct: number;
  scheduledAtISO?: string;
  killSwitchTriggered: boolean;
  errorCount: number;
}

export interface UltraInstitutionMaintenance {
  enabled: boolean;
  message: string;
  disabledModuleIds: string[];
  scheduledStartISO?: string;
  scheduledEndISO?: string;
}

export interface UltraMaintenanceConfig {
  globalEnabled: boolean;
  globalMessage: string;
  scheduledStartISO?: string;
  scheduledEndISO?: string;
  allowSuperadminBypass: boolean;
  byInstitution: Record<string, UltraInstitutionMaintenance>;
}

export type UltraLangCode = 'es' | 'en' | 'pt';

export interface UltraLocalizationConfig {
  globalDefaultLang: UltraLangCode;
  byInstitutionLang: Record<string, UltraLangCode>;
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  timeFormat: '24h' | '12h';
  currencyFormat: 'ARS$' | 'USD$' | 'EUR€' | 'BRL$';
  dictionaries: Record<UltraLangCode, Record<string, string>>;
}

export type UltraIntegrationKey =
  | 'whatsapp'
  | 'google_maps'
  | 'google_calendar'
  | 'email_gateway'
  | 'payment_links'
  | 'google_drive'
  | 'web_push'
  | 'webhooks_rest'
  | 'firebase_auth';

export interface UltraIntegrationConfig {
  id: string;
  key: UltraIntegrationKey;
  name: string;
  enabled: boolean;
  endpointOrValue: string;
  institutionIds: string[];
  lastTestedAtISO?: string;
  lastStatus: 'ok' | 'warning' | 'error' | 'untested';
  lastMessage?: string;
}

export interface UltraMediaAsset {
  id: string;
  folder: string;
  name: string;
  url: string;
  mimeType: string;
  width?: number;
  height?: number;
  sizeBytes: number;
  usedIn: string[];
  institutionId: string; // '*' or instId
  createdAtISO: string;
}

export interface UltraInstitutionalDocument {
  id: string;
  title: string;
  category: 'Reglamento' | 'Comunicado' | 'Formulario' | 'Política' | 'Manual' | 'Aviso' | 'Descargable';
  summary: string;
  content: string;
  downloadUrl?: string;
  institutionIds: string[];
  allowedRoles: SportProRole[];
  visible: boolean;
  publishDateISO: string;
  updatedAtISO: string;
  updatedBy: string;
}

export interface UltraConfigVersion {
  id: string;
  versionNumber: number;
  label: string;
  scope: string;
  institutionId?: string;
  moduleId?: string;
  elementPath: string;
  actorUid: string;
  actorName: string;
  beforeSummary: string;
  afterSummary: string;
  publishStatus: 'draft' | 'published' | 'rolled_back' | 'scheduled';
  timestampISO: string;
  snapshotPayload?: UltraPublishedBundle;
}

export interface UltraBackupSnapshot {
  id: string;
  name: string;
  kind: 'manual' | 'auto_pre_publish' | 'scheduled';
  scope: 'global' | 'institution' | 'module';
  institutionId?: string;
  createdBy: string;
  createdAtISO: string;
  sizeBytes: number;
  payload: UltraPublishedBundle;
}

export interface UltraEditLock {
  id: string;
  editorUid: string;
  editorName: string;
  sectionKey: string;
  scopeKey: string;
  lockedAtISO: string;
  expiresAtISO: string;
}

export interface UltraRuntimeError {
  id: string;
  kind: 'runtime' | 'broken_link' | 'button_no_action' | 'navigation' | 'sync' | 'load';
  message: string;
  source?: string;
  institutionId: string;
  moduleId?: string;
  timestampISO: string;
  resolved: boolean;
}

export interface UltraDiagnosticCheck {
  id: string;
  area: string;
  status: 'ok' | 'warning' | 'error';
  summary: string;
  recommendation?: string;
}

export interface UltraDiagnosticReport {
  id: string;
  ranAtISO: string;
  ranBy: string;
  overallStatus: 'healthy' | 'attention' | 'critical';
  checks: UltraDiagnosticCheck[];
  metrics: {
    wsConnected: boolean;
    firebaseReady: boolean;
    errorCount24h: number;
    brokenLinksCount: number;
    duplicateContactsCount: number;
    orphanButtonsCount: number;
  };
}

export interface UltraConfigTemplate {
  id: string;
  name: string;
  sector: 'Club Polideportivo' | 'Gimnasio' | 'Escuela / Academia' | 'Centro de Salud' | 'Asociación / Liga';
  description: string;
  visualPreset: Partial<UltraVisualConfig>;
  recommendedModuleIds: string[];
  starterButtons: UltraButtonConfig[];
  starterCustomModules: UltraCustomModule[];
}

export interface UltraAIProposal {
  id: string;
  prompt: string;
  summary: string;
  riskLevel: 'low' | 'medium' | 'high';
  beforeSummary: string;
  afterSummary: string;
  operations: Array<{
    target: 'visual' | 'contacts' | 'menus' | 'buttons' | 'maintenance' | 'custom_modules' | 'diagnostics';
    description: string;
    patch: Record<string, unknown>;
  }>;
  warnings: string[];
  createdAtISO: string;
}

export interface UltraElementOverride {
  id: string;
  moduleId: string; // '*' for global chrome (sidebar, navbar, footer) or specific moduleId
  institutionId: string; // '*' or specific institutionId
  selector: string;
  label: string;
  originalText?: string;
  text?: string;
  textColor?: string;
  bgColor?: string;
  borderColor?: string;
  fontSizePx?: number;
  fontWeight?: string;
  textAlign?: UltraTextAlign;
  borderRadiusPx?: number;
  paddingPx?: number;
  imageUrl?: string;
  hidden?: boolean;
  updatedAtISO: string;
}

export interface UltraSidebarConfig {
  leftWidthPx: number;
  leftCollapsedWidthPx: number;
  rightWidthPx: number;
  leftBgColor: string;
  rightBgColor: string;
  borderColor: string;
  activeBgColor: string;
  activeTextColor: string;
  hubLabelIdle: string;
  hubLabelActive: string;
  areasButtonLabel: string;
  showCrest: boolean;
  showQuickNodes: boolean;
  showAreasButton: boolean;
  showBottomUtilities: boolean;
  showRightSidebar: boolean;
}

export interface UltraPublishedBundle {
  version: number;
  publishedAtISO: string;
  publishedBy: string;
  scheduledPublishAtISO?: string;
  globalVisual: UltraVisualConfig;
  institutionVisualOverrides: Record<string, Partial<UltraVisualConfig>>;
  moduleVisualOverrides: Record<string, Partial<UltraVisualConfig>>;
  roleVisualOverrides: Record<string, Partial<UltraVisualConfig>>;
  accessibility: UltraAccessibilityConfig;
  layoutSections: UltraLayoutSection[];
  institutionLayoutOverrides: Record<string, UltraLayoutSection[]>;
  customModules: UltraCustomModule[];
  buttons: UltraButtonConfig[];
  contacts: UltraContactItem[];
  globalMenus: UltraMenuConfig;
  institutionMenus: Record<string, Partial<UltraMenuConfig>>;
  roleMenus: Record<string, Partial<UltraMenuConfig>>;
  customRoles: UltraCustomRoleDef[];
  temporaryPermissions: UltraTemporaryPermission[];
  userSecurityStates: Record<string, UltraUserSecurityState>;
  automations: UltraAutomationRule[];
  featureFlags: UltraFeatureFlag[];
  maintenance: UltraMaintenanceConfig;
  localization: UltraLocalizationConfig;
  integrations: UltraIntegrationConfig[];
  documents: UltraInstitutionalDocument[];
  sidebarConfig?: UltraSidebarConfig;
  institutionSidebarOverrides?: Record<string, Partial<UltraSidebarConfig>>;
  moduleTitleOverrides?: Record<string, string>;
  elementOverrides?: Record<string, UltraElementOverride>;
}
