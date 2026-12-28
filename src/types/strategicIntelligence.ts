export type OrgEntityType =
  | 'Club Deportivo'
  | 'Gimnasio / Box'
  | 'Academia / Escuela'
  | 'Federación / Liga'
  | 'Empresa / Corporación'
  | 'Proyecto Especial';

export type StrategicScopeType = 'institucion' | 'sede' | 'departamento' | 'proyecto';

export type PlanningHorizon = 'Anual' | 'Trienal' | 'Quinquenal';

export type StrategicWorkspaceStatus = 'Borrador' | 'En Revisión' | 'Aprobado' | 'Cerrado';

export type StrategicToolId =
  | 'foda'
  | 'pestel'
  | 'came'
  | 'porter'
  | 'vrio'
  | 'bcg'
  | 'ansoff'
  | 'bsc'
  | 'smart'
  | 'riesgos'
  | 'stakeholders'
  | 'canvas';

export type EvidenceConfidence = 'Comprobado' | 'Estimación' | 'Sugerencia';

export interface StrategicToolMeta {
  id: StrategicToolId;
  shortName: string;
  title: string;
  categoryLabel: string;
  explanation: string;
  whenToUse: string;
  dimensions: string[];
  accentHex: string;
}

export interface StrategicToolSummary {
  conclusion: string;
  mainEvidenceNote: string;
  updatedAtISO: string;
  updatedBy: string;
}

export interface StrategicWorkspace {
  id: string;
  institutionId: string;
  title: string;
  scopeType: StrategicScopeType;
  scopeId: string;
  scopeName: string;
  orgType: OrgEntityType;
  horizon: PlanningHorizon;
  periodLabel: string;
  status: StrategicWorkspaceStatus;
  isLocked: boolean;
  executiveSummary: string;
  conclusions: string;
  scenarioNotes: string;
  budgetTotalApproved: number;
  currency: string;
  approvedByUid?: string;
  approvedByName?: string;
  approvedAtISO?: string;
  versionNumber: number;
  toolSummaries: Partial<Record<StrategicToolId, StrategicToolSummary>>;
  ownerUid: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface StrategicToolItem {
  id: string;
  institutionId: string;
  workspaceId: string;
  toolId: StrategicToolId;
  dimension: string;
  title: string;
  description: string;
  evidenceSource: string;
  confidence: EvidenceConfidence;
  status: string;
  priority: 'Alta' | 'Media' | 'Baja';
  responsibleName?: string;
  // Quantitative/matrix parameters depending on tool
  impactScore?: number; // 1..5 (FODA, PESTEL, Porter, Riesgos)
  urgencyOrProbScore?: number; // 1..5 (FODA urgency, Riesgos probability, Stakeholders interest)
  powerOrShareScore?: number; // Stakeholders power 1..5, BCG relative share (0.1..3.0)
  growthRatePct?: number; // BCG market growth % (-20..50)
  revenueOrWeight?: number; // BCG revenue / budget weight
  trend?: 'Positiva' | 'Neutra' | 'Negativa'; // PESTEL
  horizonTerm?: 'Corto' | 'Mediano' | 'Largo'; // PESTEL / CAME
  linkedFodaRef?: string; // CAME
  // VRIO flags
  vrioValuable?: boolean;
  vrioRare?: boolean;
  vrioInimitable?: boolean;
  vrioOrganized?: boolean;
  // SMART structured fields
  smartSpecific?: string;
  smartMeasurable?: string;
  smartAchievable?: string;
  smartRelevant?: string;
  smartTimeBound?: string;
  smartBaseline?: number;
  smartTarget?: number;
  smartUnit?: string;
  // BSC / Ansoff / Risks / Stakeholders extra fields
  kpiName?: string;
  targetValue?: string;
  currentValue?: string;
  mitigationPlan?: string;
  stakeholderStance?: 'Aliado' | 'Neutral' | 'Crítico';
  convertedToPlanId?: string;
  createdBy: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface StrategicObjective {
  id: string;
  institutionId: string;
  workspaceId: string;
  horizon: PlanningHorizon;
  perspective: 'Financiera' | 'Socios y Comunidad' | 'Procesos e Infraestructura' | 'Aprendizaje y Talento' | 'Deportiva / Misional';
  title: string;
  smartDescription: string;
  baseline: number;
  target: number;
  currentValue: number;
  unit: string;
  budgetAllocated: number;
  budgetExecuted: number;
  startDateISO: string;
  endDateISO: string;
  responsibleName: string;
  status: 'Planificado' | 'En Curso' | 'En Riesgo' | 'Cumplido' | 'Suspendido';
  approvalStatus: 'Borrador' | 'Pendiente Aprobación' | 'Aprobado';
  linkedSourceNote: string;
  isLocked: boolean;
  createdBy: string;
  updatedAtISO: string;
}

export interface StrategicProject {
  id: string;
  institutionId: string;
  workspaceId: string;
  objectiveId: string;
  title: string;
  description: string;
  scopeLabel: string;
  responsibleName: string;
  budgetAllocated: number;
  budgetExecuted: number;
  startDateISO: string;
  endDateISO: string;
  progressPct: number;
  status: 'Planificado' | 'En Ejecución' | 'Demorado' | 'Completado' | 'Pausado';
  approvalStatus: 'Borrador' | 'Aprobado';
  evidenceSource: string;
  isLocked: boolean;
  updatedAtISO: string;
}

export interface StrategicTask {
  id: string;
  institutionId: string;
  workspaceId: string;
  projectId: string;
  objectiveId: string;
  title: string;
  responsibleName: string;
  dueDateISO: string;
  priority: 'Alta' | 'Media' | 'Baja';
  status: 'Pendiente' | 'En Progreso' | 'Bloqueada' | 'Completada';
  progressPct: number;
  notes: string;
  updatedAtISO: string;
}

export interface StrategicKPIHistoryPoint {
  period: string;
  value: number;
  source: string;
  note?: string;
}

export interface StrategicKPI {
  id: string;
  institutionId: string;
  workspaceId: string;
  objectiveId: string;
  name: string;
  formula: string;
  unit: string;
  baseline: number;
  target: number;
  currentValue: number;
  frequency: 'Semanal' | 'Mensual' | 'Trimestral' | 'Anual';
  thresholdWarningPct: number;
  dataSource: string;
  responsibleName: string;
  history: StrategicKPIHistoryPoint[];
  updatedAtISO: string;
}

export interface StrategicImpactEval {
  id: string;
  institutionId: string;
  workspaceId: string;
  targetType: 'objective' | 'project';
  targetId: string;
  targetTitle: string;
  evaluatedAtISO: string;
  evaluatorName: string;
  expectedImpact: string;
  observedOutcome: string;
  impactScore: number; // 1..10
  roiOrEfficiencyNote: string;
  evidenceSource: string;
  lessonsLearned: string;
  decision: 'Escalar' | 'Mantener' | 'Ajustar' | 'Cerrar';
}

export interface StrategicScenario {
  id: string;
  institutionId: string;
  workspaceId: string;
  name: string;
  horizon: PlanningHorizon;
  baseRevenue: number;
  baseCost: number;
  growthPct: number;
  costDeltaPct: number;
  retentionDeltaPct: number;
  capexInvestment: number;
  projectedRevenue: number;
  projectedCost: number;
  projectedNet: number;
  riskScore: number; // 1..100
  feasibilityScore: number; // 1..100
  assumptionsNote: string;
  recommendation: string;
  updatedAtISO: string;
}

export interface StrategicPermissionEntry {
  id: string;
  institutionId: string;
  targetUid: string;
  targetName: string;
  targetRole: string;
  scopeType: StrategicScopeType;
  scopeId: string;
  canView: boolean;
  canEdit: boolean;
  canApprove: boolean;
  canDelete: boolean;
  grantedByName: string;
  updatedAtISO: string;
}

export interface StrategicAuditEntry {
  id: string;
  institutionId: string;
  workspaceId: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  authorizedBy: string;
  createdAtISO: string;
}

export interface StrategicAlertItem {
  id: string;
  level: 'critical' | 'warning' | 'info';
  category: 'Presupuesto' | 'Plazos' | 'KPIs' | 'Riesgos' | 'Aprobación';
  title: string;
  detail: string;
  sourceRef: string;
}

export interface StrategicSportProSnapshot {
  institutionId: string;
  institutionName: string;
  rubro: string;
  plan: string;
  currency: string;
  branchesCount: number;
  branchNames: string[];
  totalOperationalItems: number;
  itemsByArea: Record<string, number>;
  itemsByModule: Record<string, number>;
  openNotificationsCount: number;
  criticalNotificationsCount: number;
  notificationTitles: string[];
  emergencyAlertsCount: number;
  unresolvedEmergenciesCount: number;
  auditLogsCount: number;
  recentAuditActions: string[];
  sampleEvidenceItems: Array<{
    id: string;
    moduleId: string;
    areaId: string;
    title: string;
    status: string;
    metricValue?: string;
    updatedAt: string;
  }>;
}

export type StrategicAITaskType =
  | 'audit_sportpro'
  | 'propose_foda_pestel'
  | 'detect_weaknesses_risks'
  | 'suggest_came'
  | 'compare_scenarios'
  | 'recommend_kpis'
  | 'executive_report';

export interface StrategicAIVerifiedFact {
  statement: string;
  source: string;
  metric?: string;
}

export interface StrategicAIEstimate {
  statement: string;
  basis: string;
  rangeOrValue: string;
  assumption: string;
}

export interface StrategicAISuggestion {
  id: string;
  title: string;
  targetKind: 'tool_item' | 'objective' | 'kpi';
  toolId?: StrategicToolId;
  dimension?: string;
  description: string;
  rationale: string;
  sources: string[];
  priority: 'Alta' | 'Media' | 'Baja';
  suggestedUnit?: string;
  suggestedFormula?: string;
}

export interface StrategicAIWeaknessRisk {
  title: string;
  severity: 'Crítica' | 'Alta' | 'Media';
  evidence: string;
  source: string;
  mitigationSuggestion: string;
}

export interface StrategicAIReport {
  id: string;
  taskType: StrategicAITaskType;
  engineUsed: 'gemini-4-hydrogen' | 'sportpro-deterministic-audit';
  generatedAtISO: string;
  title: string;
  summary: string;
  verifiedFacts: StrategicAIVerifiedFact[];
  estimates: StrategicAIEstimate[];
  suggestions: StrategicAISuggestion[];
  weaknessesAndRisks: StrategicAIWeaknessRisk[];
  executiveReportDraft: string;
  limitationsAndGaps: string[];
  sourcesIndex: string[];
}
