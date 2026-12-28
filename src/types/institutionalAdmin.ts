import type { SportProRole } from './sportpro';

export type AdminGroupKey =
  | 'gobierno'
  | 'personas'
  | 'economica'
  | 'operaciones'
  | 'relaciones'
  | 'control';

export type AdminModuleKey =
  | 'm01_identidad'
  | 'm02_autoridades'
  | 'm03_reglamentos'
  | 'm04_temporadas'
  | 'm05_miembros'
  | 'm06_roles_permisos'
  | 'm07_rrhh'
  | 'm08_disciplinas_categorias'
  | 'm09_finanzas'
  | 'm10_compras_proveedores'
  | 'm11_instalaciones_patrimonio'
  | 'm12_documentacion'
  | 'm13_inscripciones_admisiones'
  | 'm14_asistencia_institucional'
  | 'm15_comunicacion'
  | 'm16_convenios_relaciones'
  | 'm17_atencion_miembro'
  | 'm18_seguridad_auditoria'
  | 'm19_indicadores_supervision'
  | 'm20_configuracion_automatizaciones';

export type AdvancedToolKey =
  | 'gemelo_digital'
  | 'organigrama'
  | 'centro_decisiones'
  | 'expediente_360'
  | 'semaforo'
  | 'plan_estrategico'
  | 'riesgos'
  | 'responsabilidades'
  | 'asistente_ia';

export type AdminRecordKind =
  | 'identity_profile'
  | 'authority'
  | 'governance_vote'
  | 'regulation'
  | 'regulation_acceptance'
  | 'season'
  | 'custom_role'
  | 'role_delegation'
  | 'permission_audit'
  | 'staff_evaluation'
  | 'finance_account'
  | 'payment_plan'
  | 'invoice_receipt'
  | 'quote_comparison'
  | 'supplier_eval'
  | 'institutional_doc'
  | 'damage_report'
  | 'agreement'
  | 'member_service'
  | 'security_incident'
  | 'risk_item'
  | 'responsibility_task'
  | 'automation_rule'
  | 'dashboard_prefs';

export interface InstitutionalIdentityConfig {
  id: string;
  institutionId: string;
  legalName: string;
  commercialName: string;
  taxId: string;
  legalStatus: string;
  foundationYear: string;
  history: string;
  mission: string;
  vision: string;
  legalAddress: string;
  officialEmail: string;
  officialPhone: string;
  whatsappOfficial: string;
  websiteUrl: string;
  instagramHandle: string;
  facebookUrl: string;
  youtubeUrl: string;
  generalSchedule: string;
  adminOfficeHours: string;
  logoDataUrl?: string;
  retentionDays: number;
  updatedAtISO: string;
}

export interface AuthorityRecord {
  id: string;
  institutionId: string;
  personId?: string;
  fullName: string;
  positionTitle: string;
  governingBody:
    | 'Comisión Directiva'
    | 'Consejo Administrativo'
    | 'Dirección Deportiva'
    | 'Coordinación General';
  reportsToId?: string;
  sedeName: string;
  termStartISO: string;
  termEndISO: string;
  appointmentActRef: string;
  email: string;
  phone: string;
  status: 'Vigente' | 'Licencia' | 'Mandato Cumplido';
  notes?: string;
  updatedAtISO: string;
}

export interface GovernanceVoteRecord {
  id: string;
  institutionId: string;
  code: string;
  dateISO: string;
  governingBody: string;
  title: string;
  resolutionText: string;
  quorumLabel: string;
  votesFor: number;
  votesAgainst: number;
  abstentions: number;
  status: 'Abierta' | 'Aprobada' | 'Rechazada' | 'Archivada';
  linkedMinuteCode?: string;
  updatedAtISO: string;
}

export type RegulationCategory =
  | 'Reglamento Institucional'
  | 'Reglamento Deportivo'
  | 'Código de Convivencia'
  | 'Reglamento Financiero'
  | 'Protocolo de Seguridad'
  | 'Protocolo de Emergencia'
  | 'Política de Privacidad';

export interface RegulationVersionEntry {
  version: string;
  updatedAtISO: string;
  author: string;
  changeNote: string;
}

export interface RegulationDocRecord {
  id: string;
  institutionId: string;
  category: RegulationCategory;
  title: string;
  version: string;
  effectiveDateISO: string;
  summary: string;
  fullText: string;
  requiresAcceptance: boolean;
  status: 'Vigente' | 'Borrador' | 'Derogado';
  versionHistory: RegulationVersionEntry[];
  updatedAtISO: string;
}

export interface RegulationAcceptanceRecord {
  id: string;
  institutionId: string;
  regulationId: string;
  regulationTitle: string;
  version: string;
  memberName: string;
  dni?: string;
  role: string;
  method: 'Portal' | 'Firma Digital' | 'Presencial';
  acceptedAtISO: string;
}

export interface SeasonMigrationEntry {
  id: string;
  dateISO: string;
  summary: string;
  affectedCount: number;
  actor: string;
}

export interface InstitutionalSeasonRecord {
  id: string;
  institutionId: string;
  code: string;
  name: string;
  startDateISO: string;
  endDateISO: string;
  status: 'Planificada' | 'Activa' | 'En Cierre' | 'Cerrada';
  annualPlanSummary: string;
  targetMembers: number;
  actualMembers: number;
  projectedIncomeARS: number;
  actualIncomeARS: number;
  checklistCompleted: string[];
  closureReport: string;
  migrations: SeasonMigrationEntry[];
  updatedAtISO: string;
}

export interface CustomRolePermissionMatrix {
  read: boolean;
  edit: boolean;
  approve: boolean;
  delete: boolean;
  areas: string[];
  modules: string[];
  branches: string[];
  disciplines: string[];
}

export interface CustomAdminRoleRecord {
  id: string;
  institutionId: string;
  name: string;
  description: string;
  equivalentBaseRole: SportProRole;
  ax02RoleCode?: string;
  isSecondaryAdmin: boolean;
  assignedUsers: string[];
  matrix: CustomRolePermissionMatrix;
  active: boolean;
  updatedAtISO: string;
}

export interface RoleDelegationRecord {
  id: string;
  institutionId: string;
  delegatorName: string;
  delegateName: string;
  delegateEmail: string;
  delegatedRole: string;
  ax02RoleCode?: string;
  scopeArea: string;
  scopeBranch: string;
  startDateISO: string;
  endDateISO: string;
  reason: string;
  status: 'Activa' | 'Finalizada' | 'Revocada';
  updatedAtISO: string;
}

export interface PermissionAuditEntry {
  id: string;
  institutionId: string;
  actor: string;
  target: string;
  action: string;
  scope: string;
  detail: string;
  createdAtISO: string;
}

export interface StaffEvaluationRecord {
  id: string;
  institutionId: string;
  staffName: string;
  department: string;
  evaluatorName: string;
  periodLabel: string;
  overallScore: number;
  attendanceScore: number;
  objectivesScore: number;
  strengths: string;
  improvementPlan: string;
  status: 'Borrador' | 'Completada' | 'Firmada';
  updatedAtISO: string;
}

export interface FinanceAccountRecord {
  id: string;
  institutionId: string;
  kind: 'Caja Física' | 'Cuenta Bancaria' | 'Billetera Institucional';
  name: string;
  bankOrProvider: string;
  cbuOrAlias: string;
  currency: string;
  currentBalance: number;
  custodian: string;
  sedeName: string;
  status: 'Activa' | 'Arqueo Pendiente' | 'Inactiva';
  updatedAtISO: string;
}

export interface PaymentPlanRuleRecord {
  id: string;
  institutionId: string;
  name: string;
  discipline: string;
  frequency: 'Mensual' | 'Trimestral' | 'Anual' | 'Pase Libre' | 'Cuota Social';
  amountARS: number;
  lateFeePct: number;
  dueDayOfMonth: number;
  exemptionPolicy: string;
  status: 'Vigente' | 'Pausado';
  updatedAtISO: string;
}

export interface InvoiceReceiptRecord {
  id: string;
  institutionId: string;
  docType: 'Factura' | 'Recibo Oficial' | 'Nota de Crédito' | 'Comprobante';
  numberCode: string;
  dateISO: string;
  counterparty: string;
  taxOrDni: string;
  concept: string;
  amount: number;
  status: 'Emitido' | 'Cobrado' | 'Pendiente' | 'Anulado';
  updatedAtISO: string;
}

export interface QuoteOptionItem {
  supplierName: string;
  amount: number;
  deliveryDays: number;
  warrantyTerms: string;
  score: number;
}

export interface QuoteComparisonRecord {
  id: string;
  institutionId: string;
  title: string;
  dateISO: string;
  costCenter: string;
  quotes: QuoteOptionItem[];
  selectedSupplier?: string;
  status: 'En Compulsa' | 'Adjudicada' | 'Cancelada';
  notes?: string;
  updatedAtISO: string;
}

export interface SupplierEvalRecord {
  id: string;
  institutionId: string;
  supplierName: string;
  cuit: string;
  category: string;
  qualityScore: number;
  timelinessScore: number;
  priceScore: number;
  onTimePct: number;
  completedOrders: number;
  notes: string;
  updatedAtISO: string;
}

export type InstitutionalDocType =
  | 'Estatuto'
  | 'Contrato'
  | 'Convenio'
  | 'Acta'
  | 'Certificado'
  | 'Seguro'
  | 'Habilitación'
  | 'Normativa';

export interface InstitutionalDocumentRecord {
  id: string;
  institutionId: string;
  docType: InstitutionalDocType;
  code: string;
  title: string;
  entityOrCounterparty: string;
  version: string;
  issuedAtISO: string;
  expiresAtISO?: string;
  sedeName: string;
  ownerName: string;
  bodyText: string;
  signatureDataUrl?: string;
  status: 'Vigente' | 'Por Vencer' | 'Vencido' | 'Archivado';
  versions: Array<{ version: string; dateISO: string; note: string }>;
  updatedAtISO: string;
}

export interface DamageReportRecord {
  id: string;
  institutionId: string;
  code: string;
  sedeName: string;
  spaceName: string;
  assetName: string;
  severity: 'Baja' | 'Media' | 'Alta' | 'Crítica';
  reportedBy: string;
  reportedAtISO: string;
  estimatedCostARS: number;
  description: string;
  status: 'Reportado' | 'En Reparación' | 'Resuelto';
  updatedAtISO: string;
}

export interface AgreementPartnerRecord {
  id: string;
  institutionId: string;
  partnerType:
    | 'Club Asociado'
    | 'Federación'
    | 'Municipio'
    | 'Escuela / Colegio'
    | 'Empresa / Sponsor'
    | 'Institución Médica';
  entityName: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  purpose: string;
  benefits: string;
  monthlyContributionARS: number;
  startDateISO: string;
  renewalDateISO: string;
  status: 'Vigente' | 'Por Renovar' | 'En Negociación' | 'Finalizado';
  updatedAtISO: string;
}

export interface MemberServiceRecord {
  id: string;
  institutionId: string;
  requestType:
    | 'Turno Administrativo'
    | 'Emisión de Constancia'
    | 'Solicitud de Baja'
    | 'Actualización de Datos'
    | 'Encuesta / Sugerencia';
  memberName: string;
  dni?: string;
  email?: string;
  subject: string;
  scheduledDateISO?: string;
  detail: string;
  npsScore?: number;
  churnReason?: string;
  retentionOffer?: string;
  status: 'Pendiente' | 'En Gestión' | 'Resuelto' | 'Retenido' | 'Baja Confirmada';
  updatedAtISO: string;
}

export interface SecurityIncidentRecord {
  id: string;
  institutionId: string;
  kind:
    | 'Sesión Activa'
    | 'Intento Fallido'
    | 'Alerta de Seguridad'
    | 'Incidente Operativo'
    | 'Backup Institucional';
  title: string;
  actorOrDevice: string;
  locationOrIp: string;
  severity: 'Info' | 'Advertencia' | 'Crítica';
  dateISO: string;
  detail: string;
  status: 'Activo' | 'Investigando' | 'Mitigado' | 'Cerrado' | 'Completado';
  updatedAtISO: string;
}

export interface InstitutionalRiskRecord {
  id: string;
  institutionId: string;
  code: string;
  title: string;
  category:
    | 'Administrativo'
    | 'Financiero'
    | 'Operativo'
    | 'Infraestructura'
    | 'Legal / Cumplimiento'
    | 'Reputacional';
  probability: 1 | 2 | 3 | 4 | 5;
  impact: 1 | 2 | 3 | 4 | 5;
  score: number;
  level: 'Bajo' | 'Medio' | 'Alto' | 'Crítico';
  ownerName: string;
  mitigationPlan: string;
  reviewDateISO: string;
  status: 'Identificado' | 'Mitigando' | 'Controlado' | 'Materializado';
  updatedAtISO: string;
}

export interface ResponsibilityTaskRecord {
  id: string;
  institutionId: string;
  title: string;
  description: string;
  areaLabel: string;
  assigneeName: string;
  assigneeRole: string;
  dueDateISO: string;
  priority: 'Baja' | 'Media' | 'Alta' | 'Urgente';
  progressPct: number;
  sourceModule: string;
  status: 'Pendiente' | 'En Curso' | 'En Revisión' | 'Completada';
  updatedAtISO: string;
}

export interface AdminAutomationRule {
  id: string;
  institutionId: string;
  name: string;
  triggerEvent: string;
  conditionText: string;
  actionSummary: string;
  channel: 'Notificación App' | 'Email Oficial' | 'Alerta Crítica' | 'Tarea Automática';
  frequency: 'Tiempo Real' | 'Diario' | 'Semanal' | 'Mensual';
  lastRunISO?: string;
  runCount: number;
  active: boolean;
  updatedAtISO: string;
}

export interface AdminDashboardPrefs {
  id: string;
  institutionId: string;
  pinnedModuleKeys: AdminModuleKey[];
  selectedBranchName: string;
  updatedAtISO: string;
}

export interface InstitutionalAdminBundle {
  identity: InstitutionalIdentityConfig | null;
  authorities: AuthorityRecord[];
  votes: GovernanceVoteRecord[];
  regulations: RegulationDocRecord[];
  acceptances: RegulationAcceptanceRecord[];
  seasons: InstitutionalSeasonRecord[];
  customRoles: CustomAdminRoleRecord[];
  delegations: RoleDelegationRecord[];
  permissionAudits: PermissionAuditEntry[];
  staffEvaluations: StaffEvaluationRecord[];
  financeAccounts: FinanceAccountRecord[];
  paymentPlans: PaymentPlanRuleRecord[];
  invoices: InvoiceReceiptRecord[];
  quoteComparisons: QuoteComparisonRecord[];
  supplierEvals: SupplierEvalRecord[];
  documents: InstitutionalDocumentRecord[];
  damageReports: DamageReportRecord[];
  agreements: AgreementPartnerRecord[];
  memberServices: MemberServiceRecord[];
  securityIncidents: SecurityIncidentRecord[];
  risks: InstitutionalRiskRecord[];
  tasks: ResponsibilityTaskRecord[];
  automations: AdminAutomationRule[];
  prefs: AdminDashboardPrefs | null;
}

export interface InstitutionalDecisionItem {
  id: string;
  source: 'admisiones' | 'compras' | 'rrhh' | 'gobierno' | 'documentacion' | 'atencion';
  categoryLabel: string;
  title: string;
  subtitle: string;
  priority: 'Crítica' | 'Alta' | 'Media';
  dateISO: string;
  targetModuleKey: AdminModuleKey;
  rawId: string;
  canQuickApprove: boolean;
}

export interface SemaforoDimension {
  key: 'documentacion' | 'finanzas' | 'asistencia' | 'personal' | 'instalaciones' | 'cumplimiento';
  label: string;
  status: 'verde' | 'amarillo' | 'rojo';
  scorePct: number;
  summary: string;
  alerts: string[];
  targetModuleKey: AdminModuleKey;
}

export interface Expediente360Result {
  personId: string;
  legajoCode: string;
  fullName: string;
  profileKind: string;
  roleTag: string;
  status: string;
  sedeName: string;
  discipline: string;
  categoryName: string;
  medicalBadge: string;
  feeStatus: string;
  attendancePct: number;
  passportScore: number;
  smartQrCode: string;
  isMinor: boolean;
  dni?: string;
  email?: string;
  phone?: string;
  guardianName?: string;
  guardianPhone?: string;
  emergencyPhone?: string;
  documents: Array<{ title: string; docType: string; status: string; expiresAtISO?: string }>;
  financialDebtARS: number;
  scholarships: string[];
  contractsCount: number;
  enrollmentsCount: number;
  recentAuditLines: string[];
}

export interface DigitalTwinBranchNode {
  branchId: string;
  branchName: string;
  address: string;
  isMain: boolean;
  activeStatus: boolean;
  spacesCount: number;
  totalCapacity: number;
  currentOccupancy: number;
  staffCount: number;
  membersCount: number;
  disciplines: string[];
  openDamageReports: number;
  maintenanceTickets: number;
  healthStatus: 'verde' | 'amarillo' | 'rojo';
}

export interface OrgTreeNode {
  id: string;
  name: string;
  roleTitle: string;
  governingBody: string;
  sedeName: string;
  status: string;
  email?: string;
  children: OrgTreeNode[];
}

export interface InstitutionalAIResponse {
  answer: string;
  reportTitle?: string;
  reportMarkdown?: string;
  highlights: Array<{ label: string; value: string; source: string }>;
  recommendations: string[];
  engineUsed: 'gemini-4-hydrogen' | 'sportpro-local-grounded';
  generatedAtISO: string;
}
