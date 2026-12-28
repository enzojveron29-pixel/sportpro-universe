/* ============================================================================
 * SPORTPRO AI CENTRAL — Tipos de Expansión Administrativa (Aditivo)
 * No reemplaza ni modifica los tipos existentes de consulta en solo lectura.
 * ============================================================================ */

export type AIAdminMode = 'assistant' | 'admin';

export type AIRiskLevel =
  | 'query'
  | 'create'
  | 'sensitive_update'
  | 'delete'
  | 'bulk';

export type AIConfirmationStatus =
  | 'not_required'
  | 'pending'
  | 'confirmed'
  | 'cancelled'
  | 'executed'
  | 'failed';

export type AIExerciseFormat =
  | 'practico'
  | 'multiple_choice'
  | 'verdadero_falso'
  | 'completar'
  | 'relacionar'
  | 'desarrollo';

export interface AIAdminUserCard {
  id: string;
  officialId: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  dni?: string;
  birthDateISO?: string;
  email?: string;
  phone?: string;
  address?: string;
  role: string;
  roleLabel?: string;
  category?: string;
  disciplines: string[];
  status: 'Pendiente' | 'Aprobado' | 'Rechazado' | 'Inactivo';
  institutionId: string;
  institutionName?: string;
  avatarUrl?: string;
  isMinor: boolean;
  missingFields: string[];
  createdAtISO?: string;
  updatedAtISO?: string;
}

export interface AIAdminDiffRow {
  field: string;
  label: string;
  beforeValue: string;
  afterValue: string;
  sensitive?: boolean;
}

export interface AIAdminMissingField {
  key: string;
  label: string;
  type: 'text' | 'email' | 'date' | 'tel' | 'select';
  required: boolean;
  placeholder?: string;
  value?: string;
  options?: string[];
}

export interface AIAdminQuizData {
  format: Exclude<AIExerciseFormat, 'practico'>;
  question: string;
  options?: string[];
  correctAnswer?: string;
  pairs?: Array<{ left: string; right: string }>;
  rubric?: string;
}

export interface AIAdminExerciseRecord {
  id: string;
  code: string;
  name: string;
  nameEn?: string;
  blockType: string;
  discipline: string;
  category?: string;
  categoryId?: string;
  muscleGroup: string;
  involvedMuscles?: string[];
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  primaryObjective?: string;
  secondaryObjectives?: string[];
  objectives?: string[];
  difficulty?: 'Básico' | 'Intermedio' | 'Avanzado';
  level?: string;
  exerciseType?: string;
  movementPattern?: string;
  laterality?: 'Bilateral' | 'Unilateral' | 'Alternado';
  isBodyweight?: boolean;
  tags?: string[];
  targetMetric: string;
  defaultDurationMin: number;
  defaultRpe: number;
  prRecord: string;
  progressionLabel: string;
  equipment: string;
  instructions: string;
  description?: string;
  initialPosition?: string;
  stepByStep?: string[];
  breathing?: string;
  commonErrors?: string[];
  variants?: string[];
  technicalRecommendations?: string;
  precautions?: string;
  recommendedParams?: {
    sets?: string;
    reps?: string;
    rest?: string;
    intensity?: string;
    duration?: string;
    tempo?: string;
  };
  scope: 'global' | 'institutional' | 'personal';
  status: 'publicado' | 'borrador' | 'archivado';
  ownerUid?: string;
  ownerName?: string;
  institutionId: string;
  isCustom: boolean;
  exerciseFormat?: AIExerciseFormat;
  quizData?: AIAdminQuizData;
  createdAtISO: string;
  updatedAtISO: string;
  progressionHistory: Array<{ sem: string; val: number }>;
}

export interface AIAdminCategoryRecord {
  id: string;
  institutionId: string;
  name: string;
  description: string;
  discipline: string;
  color: string;
  status: 'active' | 'archived';
  createdByUid: string;
  createdByName: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface AIActionAuditRecord {
  id: string;
  timestampISO: string;
  adminUid: string;
  adminName: string;
  adminRole: string;
  institutionId: string;
  institutionName: string;
  operation: string;
  targetType: 'user' | 'exercise' | 'category' | 'platform' | 'report';
  targetId: string;
  targetLabel: string;
  toolName: string;
  riskLevel: AIRiskLevel;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
  result: 'ok' | 'error' | 'cancelled' | 'denied';
  confirmationStatus: AIConfirmationStatus;
  errorMessage?: string;
  summary: string;
}

export interface AIAdminPendingAction {
  actionId: string;
  kind: 'confirm' | 'form';
  toolName: string;
  operation: string;
  targetType: 'user' | 'exercise' | 'category' | 'platform';
  targetId: string;
  targetLabel: string;
  riskLevel: AIRiskLevel;
  ownerUid: string;
  ownerName: string;
  ownerRole: string;
  institutionId: string;
  institutionName: string;
  isSuperadmin: boolean;
  title: string;
  summary: string;
  diff?: AIAdminDiffRow[];
  affectedItems?: string[];
  formFields?: AIAdminMissingField[];
  payload: Record<string, unknown>;
  status: 'pending' | 'executed' | 'cancelled' | 'expired' | 'failed';
  createdAtISO: string;
  expiresAtISO: string;
  resolvedAtISO?: string;
}

export interface AIAdminToolDescriptor {
  name: string;
  label: string;
  description: string;
  category: 'usuarios' | 'ejercicios' | 'categorias' | 'auditoria' | 'reportes';
  riskLevel: AIRiskLevel;
  requiresConfirmation: boolean;
  superadminOnly?: boolean;
  readOnly: boolean;
}

export interface AIAdminClientSyncPayload {
  kind: 'exercises_created' | 'exercise_updated' | 'exercise_deleted' | 'category_changed';
  institutionId: string;
  exercises?: AIAdminExerciseRecord[];
  deletedExerciseId?: string;
  category?: AIAdminCategoryRecord;
}

/* ---- New structured UI blocks (additive union in types.ts) ---- */

export interface AIAdminUsersListBlock {
  type: 'admin_users_list';
  title: string;
  users: AIAdminUserCard[];
  selectable?: boolean;
  hint?: string;
}

export interface AIAdminConfirmationBlock {
  type: 'admin_confirmation';
  actionId: string;
  title: string;
  summary: string;
  riskLevel: AIRiskLevel;
  targetLabel: string;
  diff?: AIAdminDiffRow[];
  affectedItems?: string[];
  status: 'pending' | 'executed' | 'cancelled' | 'failed';
  confirmLabel?: string;
  cancelLabel?: string;
  requiresDoubleConfirmation?: boolean;
}

export interface AIAdminMissingFieldsBlock {
  type: 'admin_missing_fields';
  actionId: string;
  title: string;
  description: string;
  fields: AIAdminMissingField[];
  status: 'pending' | 'submitted' | 'cancelled';
}

export interface AIAdminExercisesCreatedBlock {
  type: 'admin_exercises_created';
  title: string;
  institutionId: string;
  exercises: Array<{
    id: string;
    code: string;
    name: string;
    discipline: string;
    category?: string;
    difficulty?: string;
    exerciseFormat?: AIExerciseFormat;
    status: string;
    summary: string;
  }>;
  moduleLinkId?: string;
}

export interface AIAdminActionResultBlock {
  type: 'admin_action_result';
  ok: boolean;
  title: string;
  summary: string;
  auditId?: string;
  operation: string;
  targetLabel?: string;
  verifiedPersisted: boolean;
  diff?: AIAdminDiffRow[];
  clientSync?: AIAdminClientSyncPayload;
}

export interface AIAdminHealthAuditBlock {
  type: 'admin_health_audit';
  title: string;
  checkedAtISO: string;
  findings: Array<{
    severity: 'info' | 'warning' | 'critical';
    category: string;
    title: string;
    count: number;
    detail: string;
    suggestedPrompt?: string;
  }>;
}

export interface AIAdminAuditFilters {
  search?: string;
  operation?: string;
  toolName?: string;
  adminUid?: string;
  institutionId?: string;
  result?: 'ok' | 'error' | 'cancelled' | 'denied';
  confirmationStatus?: AIConfirmationStatus;
  limit?: number;
}
