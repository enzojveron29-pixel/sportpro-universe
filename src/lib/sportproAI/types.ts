import type { SportProRole } from '../../types/sportpro';
import type {
  AIAdminActionResultBlock,
  AIAdminConfirmationBlock,
  AIAdminExercisesCreatedBlock,
  AIAdminHealthAuditBlock,
  AIAdminMissingFieldsBlock,
  AIAdminMode,
  AIAdminUsersListBlock,
} from './adminActionTypes.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Tipos Compartidos de Arquitectura Unificada
 * ============================================================================ */

export type DataClassification =
  | 'public'
  | 'institutional'
  | 'personal'
  | 'confidential'
  | 'sensitive';

export type AIProviderId = 'local_deterministic' | 'ollama_local' | 'gemini_api';

export type AIResponseStatus =
  | 'ok'
  | 'zero_records'
  | 'not_found'
  | 'permission_denied'
  | 'incomplete_data'
  | 'connection_error'
  | 'rate_limited'
  | 'policy_blocked';

export type AIMessageRole = 'user' | 'assistant' | 'system' | 'error';

export type AIQueryMode = 'global_superadmin' | 'institution';

export interface AICallerContext {
  uid: string;
  officialId?: string;
  displayName: string;
  role: SportProRole | string;
  isSuperadmin: boolean;
  isStaff: boolean;
  /** Verified institution ID from session or Superadmin-selected scope. */
  institutionId: string;
  institutionName: string;
  /** All institution IDs the caller is strictly authorized to inspect. */
  authorizedInstitutionIds: string[];
  /** 'global_superadmin' is only granted when isSuperadmin === true. */
  mode: AIQueryMode;
  /** Modules allowed for the caller's role inside the active institution. */
  allowedModuleIds?: string[];
  /** Whether the user is a minor or has strict minor-protection rules. */
  minorProtectionActive?: boolean;
}

export interface VerifiableSourceMeta {
  status: AIResponseStatus;
  recordCount: number;
  institutionScope: string;
  originModules: string[];
  originSources: string[];
  periodLabel: string;
  queriedAtISO: string;
  filtersApplied: string[];
  dataGaps?: string[];
  privacyNotice?: string;
}

export interface AIKpiItem {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'default' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';
}

export interface AITableBlock {
  type: 'table';
  title: string;
  columns: Array<{ key: string; label: string; align?: 'left' | 'right' | 'center' }>;
  rows: Array<Record<string, string | number>>;
  footnote?: string;
}

export interface AIChartDatum {
  name: string;
  [seriesKey: string]: string | number;
}

export interface AIChartBlock {
  type: 'chart';
  title: string;
  chartType: 'bar' | 'pie' | 'line' | 'comparison';
  data: AIChartDatum[];
  series: Array<{ key: string; label: string; color?: string }>;
  xLabel?: string;
  yLabel?: string;
  unit?: string;
}

export interface AIKpiGridBlock {
  type: 'kpi_grid';
  title?: string;
  items: AIKpiItem[];
}

export interface AIVerifiableSourceBlock {
  type: 'verifiable_source';
  meta: VerifiableSourceMeta;
}

export interface AIGuidanceBlock {
  type: 'guidance';
  moduleId: string;
  moduleTitle: string;
  areaName: string;
  steps: string[];
  indicators?: Array<{ name: string; meaning: string }>;
  implemented: boolean;
  canNavigate: boolean;
}

export interface AIActionPreviewBlock {
  type: 'action_preview';
  actionId: string;
  actionType: 'create' | 'update' | 'delete' | 'report' | 'planning';
  targetModule: string;
  summary: string;
  changesPreview: string[];
  requiresHumanConfirmation: boolean;
  requiresDoubleConfirmation: boolean;
  readOnlyEnforced: boolean;
  status: 'read_only_mode' | 'awaiting_confirmation' | 'cancelled';
}

export interface AIErrorNoticeBlock {
  type: 'error_notice';
  code: AIResponseStatus;
  title: string;
  detail: string;
  nextStep?: string;
}

export type AIStructuredBlock =
  | AIKpiGridBlock
  | AITableBlock
  | AIChartBlock
  | AIVerifiableSourceBlock
  | AIGuidanceBlock
  | AIActionPreviewBlock
  | AIErrorNoticeBlock
  | AIAdminUsersListBlock
  | AIAdminConfirmationBlock
  | AIAdminMissingFieldsBlock
  | AIAdminExercisesCreatedBlock
  | AIAdminActionResultBlock
  | AIAdminHealthAuditBlock;

export interface AIToolInvocationSummary {
  toolName: string;
  ok: boolean;
  status: AIResponseStatus;
  recordCount: number;
  durationMs: number;
  source: string;
  filters?: string[];
}

export interface SportProAIMessage {
  id: string;
  role: AIMessageRole;
  content: string;
  createdAtISO: string;
  providerId?: AIProviderId;
  modelName?: string;
  blocks?: AIStructuredBlock[];
  toolsUsed?: AIToolInvocationSummary[];
  classification?: DataClassification;
  truncated?: boolean;
  regeneratedFromId?: string;
  latencyMs?: number;
  tokensUsed?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
  followUpSuggestions?: string[];
}

export interface ConversationContextMemory {
  lastIntent?: string;
  lastInstitutionScopeId?: string;
  lastCategoryFilter?: string;
  lastDisciplineFilter?: string;
  lastEntityFocus?:
    | 'institutions'
    | 'users'
    | 'athletes'
    | 'coaches'
    | 'categories'
    | 'teams'
    | 'trainings'
    | 'evaluations'
    | 'attendance'
    | 'facilities'
    | 'bookings'
    | 'finance'
    | 'modules'
    | 'activity'
    | 'guidance';
  comparedCategories?: string[];
  lastPeriodFilter?: string;
  lastToolResultsSummary?: Array<{
    key: string;
    label: string;
    count: number;
    institutionId: string;
  }>;
  lastAdminTargetUserId?: string;
  pendingAdminFollowUp?: {
    kind: 'await_field_value' | 'await_user_selection' | 'await_create_user_field';
    userId?: string;
    field?: string;
    fieldLabel?: string;
  } | null;
  aiMode?: AIAdminMode;
  updatedAtISO: string;
}

export interface SportProAIConversation {
  id: string;
  ownerUid: string;
  institutionId: string;
  institutionName: string;
  mode: AIQueryMode;
  title: string;
  messages: SportProAIMessage[];
  contextMemory: ConversationContextMemory;
  createdAtISO: string;
  updatedAtISO: string;
}

/* Snapshot estructural no-PII, no-clínico que el cliente recolecta desde
 * los módulos reales autorizados (Firestore + caches locales por institución)
 * y que el servidor valida estrictamente contra el alcance del usuario. */
export interface InstitutionalContextSnapshot {
  institutionId: string;
  institutionName?: string;
  capturedAtISO: string;
  sourceFlags: {
    firestorePersons?: boolean;
    firestoreDisciplines?: boolean;
    firestoreCategories?: boolean;
    firestoreWorkouts?: boolean;
    firestorePlanning?: boolean;
    firestoreExercises?: boolean;
    firestoreModuleItems?: boolean;
    firestoreAlerts?: boolean;
    localCategories?: boolean;
    localEvaluations?: boolean;
    localTrainings?: boolean;
    localTactical?: boolean;
  };
  disciplines: Array<{
    id: string;
    name: string;
    status: string;
    categoryCount: number;
  }>;
  categories: Array<{
    id: string;
    name: string;
    disciplineId?: string;
    disciplineName: string;
    archiveStatus: string;
    groupsCount: number;
    athleteCount?: number;
    coachCount?: number;
  }>;
  teams: Array<{
    id: string;
    name: string;
    categoryName: string;
    disciplineName: string;
    membersCount: number;
    trainingsCount?: number;
  }>;
  personsSummary: {
    total: number;
    athletes: number;
    gymMembers: number;
    coaches: number;
    healthStaff: number;
    admins: number;
    parents: number;
    active: number;
    pending: number;
    minorsCount: number;
    byCategory: Record<string, number>;
    byDiscipline: Record<string, number>;
    byStatus: Record<string, number>;
    byProfileKind: Record<string, number>;
    monthlyCreated?: Record<string, number>;
  };
  trainingsSummary: {
    totalWorkouts: number;
    totalPlans: number;
    totalExercises: number;
    totalTacticalBoards: number;
    byCategory: Record<string, number>;
    byTeam: Record<string, number>;
    byStatus: Record<string, number>;
    thisMonthCount: number;
  };
  evaluationsSummary: {
    totalEvaluations: number;
    evaluatedThisMonth: number;
    evaluatedAthletesCount: number;
    byType: Record<string, number>;
    byCategory: Record<string, number>;
    byMonth: Record<string, number>;
  };
  facilitiesSummary: {
    totalSpaces: number;
    totalBookings: number;
    activeBookings: number;
    spacesByType: Record<string, number>;
    bookingsByStatus: Record<string, number>;
  };
  financeSummary: {
    totalEntries: number;
    pendingFeesCount: number;
    paidFeesCount: number;
    incomeTotalArs: number;
    expenseTotalArs: number;
    currency: string;
    hasRealFinancialData: boolean;
  };
  moduleItemsByModule: Record<string, number>;
  moduleItemsByArea: Record<string, number>;
  alertsSummary: {
    total: number;
    open: number;
    critical: number;
  };
  enabledModulesOverride?: string[];
  recentAuditCount: number;
}

export interface AIProviderRequest {
  prompt: string;
  conversation: SportProAIConversation;
  caller: AICallerContext;
  toolResults: AIToolExecutionResult[];
  systemInstruction: string;
  continueFromMessageId?: string;
}

export interface AIProviderResponse {
  text: string;
  blocks: AIStructuredBlock[];
  providerId: AIProviderId;
  modelName: string;
  classification: DataClassification;
  followUpSuggestions: string[];
  contextPatch: Partial<ConversationContextMemory>;
  tokensUsed?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  truncated?: boolean;
}

export interface AIStreamEvent {
  type: 'status' | 'tool_start' | 'tool_result' | 'delta' | 'blocks' | 'meta' | 'error' | 'done';
  data: unknown;
}

export interface AIProviderUsageSnapshot {
  providerId: AIProviderId;
  available: boolean;
  policyApproved: boolean;
  policyNote: string;
  configuredModel: string;
  totalCalls: number;
  totalErrors: number;
  lastError?: string;
  totalTokensReported: number;
}

export interface AIProvider {
  readonly id: AIProviderId;
  readonly displayName: string;
  sendMessage(req: AIProviderRequest): Promise<AIProviderResponse>;
  streamMessage(
    req: AIProviderRequest,
    onEvent: (event: AIStreamEvent) => void,
    signal?: AbortSignal
  ): Promise<AIProviderResponse>;
  generateResponse(req: AIProviderRequest): Promise<AIProviderResponse>;
  callTools(
    toolNames: string[],
    executor: (name: string, args: Record<string, unknown>) => Promise<AIToolExecutionResult>
  ): Promise<AIToolExecutionResult[]>;
  getUsage(): AIProviderUsageSnapshot;
  handleError(error: unknown): { code: AIResponseStatus; message: string; nextStep: string };
}

export interface AIToolDescriptor {
  name: string;
  label: string;
  description: string;
  category: 'instituciones' | 'usuarios' | 'deporte' | 'operacion' | 'finanzas' | 'analitica' | 'conocimiento' | 'cruce';
  superadminGlobalCapable: boolean;
  readOnly: boolean;
  dataClassification: DataClassification;
  parameters: Record<string, unknown>;
}

export interface AIToolExecutionResult {
  toolName: string;
  ok: boolean;
  status: AIResponseStatus;
  recordCount: number;
  institutionScope: string;
  originModules: string[];
  originSources: string[];
  filtersApplied: string[];
  periodLabel: string;
  data: Record<string, unknown>;
  summaryText: string;
  durationMs: number;
  dataGaps?: string[];
  privacyNotice?: string;
}

export interface AIRateLimitConfig {
  perUserPerMinute: number;
  perUserPerDay: number;
  perInstitutionPerHour: number;
  globalPerHour: number;
  dedupeWindowMs: number;
}

export interface AIUserQuotaSnapshot {
  userUsedToday: number;
  userLimitPerDay: number;
  userRemainingToday: number;
  userUsedLastMinute: number;
  userLimitPerMinute: number;
  institutionUsedLastHour: number;
  institutionLimitPerHour: number;
  globalUsedLastHour: number;
  globalLimitPerHour: number;
  activeProvider: AIProviderId;
  activeModel: string;
  resetsAtISO: string;
}

export interface AIAdminConfig {
  activeProvider: AIProviderId;
  geminiModelEnvName: string;
  geminiConfiguredModel: string;
  geminiApiKeyPresent: boolean;
  geminiMinorsPolicyApproved: boolean;
  ollamaConfigured: boolean;
  ollamaModel: string;
  readOnlyActionsMode: boolean;
  rateLimits: AIRateLimitConfig;
  enabledInstitutionIds: string[]; // ['*'] means all
  disabledUserIds: string[];
  lastDocSyncISO: string;
  updatedAtISO: string;
}

export interface AIAuditEntry {
  id: string;
  timestampISO: string;
  userId: string;
  userRole: string;
  institutionId: string;
  mode: AIQueryMode;
  providerId: AIProviderId;
  toolsCalled: string[];
  status: AIResponseStatus;
  latencyMs: number;
  tokensTotal: number;
  /** Never stores raw user message text when sensitive/personal data is detected. */
  queryCategory: string;
  hadPrivacyScrub: boolean;
}

export interface AIUsageSummary {
  totalRequests: number;
  totalErrors: number;
  totalRateLimited: number;
  totalTokensReported: number;
  byUser: Record<string, number>;
  byInstitution: Record<string, number>;
  byProvider: Record<string, number>;
  byTool: Record<string, number>;
  activeUsersCount: number;
  activeInstitutionsCount: number;
}

export interface AIAdminOverview {
  config: AIAdminConfig;
  usage: AIUsageSummary;
  providers: AIProviderUsageSnapshot[];
  tools: Array<AIToolDescriptor & { callCount: number; healthy: boolean }>;
  recentAudit: AIAuditEntry[];
  knowledgeStats: {
    totalAreas: number;
    totalModules: number;
    totalFunctions: number;
    totalOrgProfiles: number;
    totalRoleProfiles: number;
    totalHelpArticles: number;
    lastSyncISO: string;
  };
}
