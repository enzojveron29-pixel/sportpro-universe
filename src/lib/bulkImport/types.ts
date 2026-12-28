import type {
  CentralPersonRecord,
  FamilyLinkRecord,
  PersonPrivateDossier,
} from '../personasFirestore';
import type {
  CategoryDivisionRecord,
  DisciplineRecord,
} from '../categoriesUtils';
import type { EnrollmentPlanConfig, EnrollmentRecord } from '../enrollmentUtils';
import type { InstitutionBranch, ModuleItem, SportProRole } from '../../types/sportpro';

export type BulkImportModuleId =
  | 'padron_central'
  | 'deportistas'
  | 'familias'
  | 'documentacion_pasaporte'
  | 'inscripciones'
  | 'asistencias'
  | 'cuerpo_tecnico_rrhh'
  | 'disciplinas'
  | 'categorias'
  | 'grupos'
  | 'sedes_sucursales'
  | 'equipos_convocatorias'
  | 'contratos'
  | 'scouting'
  | 'habilitaciones_pases'
  | 'turnos_reservas'
  | 'eventos'
  | 'calendario'
  | 'partidos'
  | 'instalaciones_inventario'
  | 'finanzas_cuotas'
  | 'ejercicios_planificaciones'
  | 'registros_operacionales';

export type BulkInputMode = 'excel' | 'csv' | 'paste';

export type BulkFieldType =
  | 'text'
  | 'dni'
  | 'date'
  | 'email'
  | 'phone'
  | 'number'
  | 'enum'
  | 'catalog_discipline'
  | 'catalog_category'
  | 'catalog_group'
  | 'catalog_sede'
  | 'catalog_role'
  | 'catalog_person'
  | 'catalog_plan'
  | 'boolean';

export interface BulkImportFieldDef {
  key: string;
  label: string;
  required?: boolean;
  type: BulkFieldType;
  synonyms: string[];
  enumValues?: string[];
  exampleValue?: string;
  hint?: string;
  catalogTarget?:
    | 'discipline'
    | 'category'
    | 'group'
    | 'sede'
    | 'role'
    | 'person'
    | 'plan';
}

export interface BulkImportModuleSchema {
  id: BulkImportModuleId;
  title: string;
  shortLabel: string;
  description: string;
  domainGroup:
    | 'Personas & Familias'
    | 'Estructura Deportiva'
    | 'Operación Diaria'
    | 'Gestión & Finanzas'
    | 'Rendimiento & General';
  supportsMixedDisciplines: boolean;
  dedupeKeys: string[];
  relationTargets: string[];
  fields: BulkImportFieldDef[];
}

export interface RawParsedSheet {
  sheetName: string;
  headerRowIndex: number; // 1-indexed row where headers were found
  headers: string[];
  rows: Array<{
    rowIndex: number; // 1-indexed original row in sheet
    cells: Record<string, string>;
  }>;
  inferredModuleHint?: BulkImportModuleId;
}

export interface ParsedWorkbook {
  fileName: string;
  inputMode: BulkInputMode;
  sheets: RawParsedSheet[];
  warnings: string[];
  totalDataRows: number;
}

export interface ColumnMappingItem {
  sheetName: string;
  sourceColumn: string;
  targetFieldKey: string | '';
  confidence: number; // 0..1
  sampleValues: string[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  fieldKey?: string;
  code: string;
  message: string;
}

export type DuplicateAction = 'skip' | 'update' | 'add_relation' | 'review';

export interface DuplicateMatchInfo {
  scope: 'intra_sheet' | 'cross_sheet' | 'database';
  reason: string;
  matchedEntityId?: string;
  matchedEntityLabel?: string;
  matchedSheetName?: string;
  matchedRowIndex?: number;
  selectedAction: DuplicateAction;
}

export interface ResolvedCatalogMatch {
  fieldKey: string;
  catalogType: NonNullable<BulkImportFieldDef['catalogTarget']>;
  rawValue: string;
  status: 'exact' | 'normalized' | 'equivalence' | 'ambiguous' | 'unmatched';
  resolvedId?: string;
  resolvedLabel?: string;
  candidates?: Array<{ id: string; label: string; extra?: string }>;
}

export interface ClassifiedBulkRow {
  rowUid: string;
  sheetName: string;
  rowIndex: number;
  selected: boolean;
  rawCells: Record<string, string>;
  normalizedData: Record<string, string>;
  resolvedCatalogs: Record<string, ResolvedCatalogMatch>;
  detectedProfileKind?: string;
  detectedDisciplineLabel?: string;
  detectedCategoryLabel?: string;
  detectedGroupLabel?: string;
  detectedSedeLabel?: string;
  plannedRelations: string[];
  issues: ValidationIssue[];
  duplicate?: DuplicateMatchInfo;
  status: 'ready' | 'needs_review' | 'duplicate' | 'error';
}

export interface AmbiguityPromptItem {
  key: string; // `${catalogType}::${normalizedSourceValue}`
  catalogType: NonNullable<BulkImportFieldDef['catalogTarget']>;
  fieldKey: string;
  sourceValue: string;
  normalizedSource: string;
  rowCount: number;
  status: 'ambiguous' | 'unmatched';
  candidates: Array<{ id: string; label: string; extra?: string }>;
  selectedTargetId?: string;
  selectedTargetLabel?: string;
  applyToAll: boolean;
  saveEquivalence: boolean;
}

export interface ClassificationSummary {
  totalRows: number;
  readyCount: number;
  warningCount: number;
  errorCount: number;
  duplicateCount: number;
  ambiguityCount: number;
  byDiscipline: Array<{ label: string; count: number }>;
  byCategory: Array<{ label: string; count: number }>;
  byGroup: Array<{ label: string; count: number }>;
  byProfileOrType: Array<{ label: string; count: number }>;
  bySheet: Array<{ sheetName: string; count: number }>;
  plannedRelationCount: number;
}

export interface PreparedBulkImportAnalysis {
  moduleId: BulkImportModuleId;
  workbook: ParsedWorkbook;
  mappings: Record<string, ColumnMappingItem[]>; // keyed by sheetName
  rows: ClassifiedBulkRow[];
  ambiguities: AmbiguityPromptItem[];
  summary: ClassificationSummary;
}

export interface EquivalenceRule {
  id: string;
  institutionId: string;
  ownerUid: string;
  moduleId: BulkImportModuleId | '*';
  targetField: string;
  sourceValueNormalized: string;
  sourceValueDisplay: string;
  targetEntityId: string;
  targetEntityLabel: string;
  createdAt: string;
  updatedAt: string;
}

export interface RowExecutionOutcome {
  rowUid: string;
  sheetName: string;
  rowIndex: number;
  displayLabel: string;
  outcome: 'created' | 'updated' | 'relation_added' | 'skipped' | 'rejected';
  relationsCreated: string[];
  message: string;
  createdEntityId?: string;
}

export interface BulkImportExecutionResult {
  jobId: string;
  moduleId: BulkImportModuleId;
  moduleTitle: string;
  institutionId: string;
  fileName: string;
  startedAtISO: string;
  finishedAtISO: string;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  relationsAddedCount: number;
  skippedCount: number;
  rejectedCount: number;
  status: 'completed' | 'completed_with_errors' | 'failed';
  outcomes: RowExecutionOutcome[];
}

export interface BulkImportHistoryRecord {
  id: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  moduleId: BulkImportModuleId;
  fileName: string;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  rejectedCount: number;
  relationsCreated: number;
  status: 'completed' | 'completed_with_errors' | 'failed';
  createdAt: string;
}

export interface BulkImportCatalogSnapshot {
  institutionId: string;
  institutionName: string;
  branches: InstitutionBranch[];
  disciplines: DisciplineRecord[];
  categories: CategoryDivisionRecord[];
  groups: Array<{
    id: string;
    name: string;
    categoryId: string;
    categoryName: string;
    disciplineId: string;
    disciplineName: string;
  }>;
  persons: CentralPersonRecord[];
  dossiers: Record<string, PersonPrivateDossier>;
  familyLinks: FamilyLinkRecord[];
  enrollments: EnrollmentRecord[];
  plans: EnrollmentPlanConfig[];
  moduleItems: ModuleItem[];
  roleOptions: Array<{ code: string; label: string; baseRole: SportProRole }>;
  existingAttendanceKeys: Set<string>;
  operationalSubmoduleId?: string;
}
