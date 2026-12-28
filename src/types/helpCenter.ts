import type { SportProRole } from './sportpro';

export type HelpModalityLevel =
  | 'quick'
  | 'complete'
  | 'tutorial'
  | 'example'
  | 'troubleshooting'
  | 'advanced';

export type HelpDetailPreference = 'basica' | 'detallada' | 'avanzada';

export type HelpTargetKind =
  | 'area'
  | 'module'
  | 'screen'
  | 'function'
  | 'subfunction'
  | 'field'
  | 'button'
  | 'report'
  | 'config'
  | 'tool';

export type HelpArticleStatus = 'published' | 'draft' | 'pending_review';

export interface HelpAreaEntity {
  id: string;
  name: string;
  shortName: string;
  description: string;
  moduleCount: number;
}

export interface HelpModuleEntity {
  id: string;
  areaId: string;
  title: string;
  shortTitle: string;
  description: string;
  allowedRoles: SportProRole[];
}

export interface HelpScreenEntity {
  id: string;
  moduleId: string;
  areaId: string;
  name: string;
  purpose: string;
  elementHelpIds: string[];
}

export interface HelpFunctionEntity {
  id: string;
  moduleId: string;
  areaId: string;
  code: string;
  title: string;
  description: string;
  categoryTitle: string;
  allowedRoles: SportProRole[];
}

export interface HelpSubfunctionEntity {
  id: string;
  parentHelpId: string;
  moduleId: string;
  title: string;
  summary: string;
  kind: 'subfunction' | 'field' | 'button' | 'report' | 'config';
}

export interface HelpFieldGuidance {
  helpId: string;
  fieldName: string;
  purpose: string;
  expectedFormat: string;
  required: boolean;
  allowedValues: string;
  wrongDataConsequence: string;
  correctExample: string;
}

export interface HelpPracticalExample {
  id: string;
  helpId: string;
  title: string;
  initialSituation: string;
  problemOrNeed: string;
  dataToEnter: string[];
  procedure: string[];
  expectedResult: string;
  interpretation: string;
}

export interface HelpErrorQA {
  problem: string;
  cause: string;
  solution: string;
}

export interface HelpFaqItem {
  id: string;
  helpId: string;
  question: string;
  answer: string;
  category?: string;
}

export interface HelpRelationItem {
  targetHelpId: string;
  targetModuleId?: string;
  label: string;
  relationship: string;
  whenToUseTogether: string;
}

export interface HelpMediaResource {
  id: string;
  type: 'image' | 'video' | 'diagram';
  title: string;
  url: string;
  caption?: string;
}

export interface HelpArticleEntity {
  // Identificador único
  id: string;
  kind: HelpTargetKind;

  // A. Nombre e identificación
  moduleId: string;
  moduleName: string;
  areaId: string;
  areaName: string;
  screenName: string;
  functionName: string;
  subfunctionName?: string;
  category: string;
  systemLocation: string;

  // B. ¿Qué es esta funcionalidad?
  whatIsIt: string;
  // C. ¿Para qué sirve?
  whatIsItFor: string;
  // D. ¿Qué permite hacer?
  capabilities: string[];
  // E. ¿Cómo funciona?
  howItWorks: {
    inputs: string;
    validations: string;
    processes: string;
    outputs: string;
    modifications: string;
    conditions: string;
    completion: string;
  };
  // F. ¿Cómo se utiliza en la práctica?
  practicalSteps: string[];
  // G. Ejemplo práctico
  practicalExample: HelpPracticalExample;
  // H. ¿Qué se necesita antes de utilizarla?
  prerequisites: string[];
  // I. Recomendaciones y buenas prácticas
  bestPractices: string[];
  // J. Advertencias y precauciones
  warnings: string[];
  // K. Errores frecuentes y soluciones
  commonErrors: HelpErrorQA[];
  // L. Funciones relacionadas
  relatedFunctions: HelpRelationItem[];
  // M. Resultado esperado
  expectedResult: string;
  verificationSteps: string[];
  // N. Preguntas frecuentes
  faqs: HelpFaqItem[];
  // O. Consejos adicionales
  additionalTips: string[];

  // Detalle de campos / controles si corresponde
  fieldsGuidance?: HelpFieldGuidance[];
  // Recursos multimedia opcionales
  media?: HelpMediaResource[];

  // Seguridad, visibilidad, estado y trazabilidad
  allowedRoles: SportProRole[];
  isMandatoryWarning?: boolean;
  quickSummary: string;
  advancedNotes: string;
  keywords: string[];
  status: HelpArticleStatus;
  availableLevels?: HelpModalityLevel[];
  version: number;
  sourceSignature?: string;
  updatedAtISO: string;
  updatedByName?: string;
  isSystemGenerated?: boolean;
}

export interface HelpTutorialStep {
  stepNumber: number;
  title: string;
  screenName: string;
  targetModuleId: string;
  targetHelpId?: string;
  targetSelector?: string;
  elementToSelect: string;
  dataToEnter?: string;
  actionButton: string;
  expectedResult: string;
  safetyNote?: string;
}

export interface HelpTutorialEntity {
  id: string;
  title: string;
  summary: string;
  moduleId: string;
  areaId: string;
  roleScope: SportProRole[];
  estimatedMinutes: number;
  supportsSafeDemo: boolean;
  steps: HelpTutorialStep[];
  status: HelpArticleStatus;
  updatedAtISO: string;
}

export interface UserHelpPreferences {
  showInfoButtons: boolean;
  showTutorials: boolean;
  autoSuggestions: boolean;
  orientationMessages: boolean;
  hoverExplanations: boolean;
  guidedToursEnabled: boolean;
  defaultDetailLevel: HelpDetailPreference;
  reShowViewed: boolean;
  viewedIds: string[];
  dismissedHintIds: string[];
  updatedAtISO: string;
}

export const DEFAULT_USER_HELP_PREFERENCES: UserHelpPreferences = {
  showInfoButtons: true,
  showTutorials: true,
  autoSuggestions: true,
  orientationMessages: true,
  hoverExplanations: true,
  guidedToursEnabled: true,
  defaultDetailLevel: 'detallada',
  reShowViewed: true,
  viewedIds: [],
  dismissedHintIds: [],
  updatedAtISO: '2026-01-01T00:00:00.000Z',
};

export interface HelpFeedbackItem {
  id: string;
  helpId: string;
  articleTitle: string;
  moduleId: string;
  userId: string;
  userName: string;
  userRole: string;
  helpful: boolean;
  resolvedDoubt: boolean;
  clarityRating: 1 | 2 | 3 | 4 | 5;
  extraInfoWanted?: string;
  issueType: 'rating' | 'incorrect' | 'incomplete' | 'outdated';
  comment: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAtISO: string;
}

export interface HelpVersionEntry {
  id: string;
  helpId: string;
  articleTitle: string;
  action: 'create' | 'update' | 'publish' | 'unpublish' | 'mark_review' | 'settings';
  summary: string;
  version: number;
  editorUid: string;
  editorName: string;
  createdAtISO: string;
}

export type HelpHubSectionId =
  | 'manual_general'
  | 'guia_inicio'
  | 'modulos'
  | 'areas'
  | 'funciones'
  | 'subfunciones'
  | 'tutoriales'
  | 'ejemplos'
  | 'faqs'
  | 'problemas'
  | 'glosario'
  | 'novedades'
  | 'cambios'
  | 'buscador'
  | 'soporte';

export interface HelpGlobalSettings {
  globalEnabled: boolean;
  disabledSections: HelpHubSectionId[];
  authorizedEditorEmails: string[];
  allowedLevels: HelpModalityLevel[];
  requireReviewOnModuleChange: boolean;
  updatedAtISO: string;
  updatedByName?: string;
}

export const DEFAULT_HELP_GLOBAL_SETTINGS: HelpGlobalSettings = {
  globalEnabled: true,
  disabledSections: [],
  authorizedEditorEmails: [],
  allowedLevels: ['quick', 'complete', 'tutorial', 'example', 'troubleshooting', 'advanced'],
  requireReviewOnModuleChange: true,
  updatedAtISO: '2026-01-01T00:00:00.000Z',
};

export interface HelpAnalyticsStat {
  helpId: string;
  title: string;
  moduleId: string;
  viewsCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  resolvedCount: number;
  tutorialStarts: number;
  lastViewedISO: string;
}

export interface HelpUnansweredQueryLog {
  id: string;
  query: string;
  role: string;
  moduleId: string;
  createdAtISO: string;
}

export interface HelpCoverageAuditItem {
  helpId: string;
  label: string;
  moduleId: string;
  areaName: string;
  coverageStatus: 'curated' | 'dynamic_synced' | 'pending_review' | 'undocumented' | 'draft';
  lastUpdatedISO?: string;
  reason?: string;
}

export interface HelpGlossaryTerm {
  term: string;
  category: string;
  definition: string;
  relatedModuleId?: string;
}

export interface HelpChangelogEntry {
  id: string;
  version: string;
  dateISO: string;
  title: string;
  changes: string[];
  affectedHelpIds: string[];
}
