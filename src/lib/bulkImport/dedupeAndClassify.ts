import { resolveCatalogValue } from './catalogMatcher';
import { normalizeValueByFieldDef } from './intelligentParser';
import { BULK_IMPORT_SCHEMAS } from './moduleSchemas';
import { normalizeDniDigits, normalizeEmailValue, normalizeLookupToken } from './securitySanitizer';
import type {
  AmbiguityPromptItem,
  BulkImportCatalogSnapshot,
  BulkImportModuleId,
  ClassificationSummary,
  ClassifiedBulkRow,
  ColumnMappingItem,
  DuplicateAction,
  EquivalenceRule,
  ParsedWorkbook,
  PreparedBulkImportAnalysis,
  ValidationIssue,
} from './types';

export function analyzeAndClassifyWorkbook(params: {
  moduleId: BulkImportModuleId;
  workbook: ParsedWorkbook;
  mappings: Record<string, ColumnMappingItem[]>;
  catalogs: BulkImportCatalogSnapshot;
  equivalences: EquivalenceRule[];
  manualEquivalenceOverrides?: Record<string, { targetId: string; targetLabel: string }>;
  existingRowsOverride?: ClassifiedBulkRow[];
}): PreparedBulkImportAnalysis {
  const { moduleId, workbook, mappings, catalogs, equivalences, manualEquivalenceOverrides } = params;
  const schema = BULK_IMPORT_SCHEMAS[moduleId];
  const fieldByKey = new Map(schema.fields.map((f) => [f.key, f]));

  const rows: ClassifiedBulkRow[] = [];
  const ambiguityMap = new Map<string, AmbiguityPromptItem>();

  // Track intra-batch keys for intra-sheet & cross-sheet deduplication
  const seenPrimaryKeys = new Map<
    string,
    { sheetName: string; rowIndex: number; label: string }
  >();

  let sequence = 0;

  for (const sheet of workbook.sheets) {
    const sheetMappings = mappings[sheet.sheetName] || [];
    const headerToField = new Map<string, string>();
    for (const m of sheetMappings) {
      if (m.targetFieldKey) {
        headerToField.set(m.sourceColumn, m.targetFieldKey);
      }
    }

    for (const rawRow of sheet.rows) {
      sequence += 1;
      const rowUid = `${sheet.sheetName}::${rawRow.rowIndex}::${sequence}`;

      // Allow preserved manual row edits if re-validating
      const previousRow = params.existingRowsOverride?.find((r) => r.rowUid === rowUid);

      const normalizedData: Record<string, string> = {};
      const issues: ValidationIssue[] = [];

      if (previousRow) {
        Object.assign(normalizedData, previousRow.normalizedData);
      } else {
        for (const [header, value] of Object.entries(rawRow.cells)) {
          const targetKey = headerToField.get(header);
          if (!targetKey) continue;
          const fieldDef = fieldByKey.get(targetKey);
          if (!fieldDef) continue;
          const normRes = normalizeValueByFieldDef(value, fieldDef);
          if (normRes.value) {
            normalizedData[targetKey] = normRes.value;
          }
          if (normRes.warning) {
            issues.push({
              severity: 'warning',
              fieldKey: targetKey,
              code: 'FORMAT_WARNING',
              message: normRes.warning,
            });
          }
        }
      }

      // Apply required field checks
      for (const field of schema.fields) {
        if (field.required && !normalizedData[field.key]?.trim()) {
          issues.push({
            severity: 'error',
            fieldKey: field.key,
            code: 'REQUIRED_MISSING',
            message: `Falta el campo obligatorio "${field.label}".`,
          });
        }
      }

      // Resolve discipline first so category resolution scopes to discipline
      const resolvedCatalogs: ClassifiedBulkRow['resolvedCatalogs'] = {};
      const discField = schema.fields.find((f) => f.catalogTarget === 'discipline');
      let resolvedDisciplineId: string | undefined;
      let resolvedDisciplineLabel = '';

      if (discField && normalizedData[discField.key]) {
        const overrideKey = `discipline::${normalizeLookupToken(normalizedData[discField.key])}`;
        const override = manualEquivalenceOverrides?.[overrideKey];
        if (override) {
          resolvedCatalogs[discField.key] = {
            fieldKey: discField.key,
            catalogType: 'discipline',
            rawValue: normalizedData[discField.key],
            status: 'equivalence',
            resolvedId: override.targetId,
            resolvedLabel: override.targetLabel,
          };
          resolvedDisciplineId = override.targetId;
          resolvedDisciplineLabel = override.targetLabel;
          normalizedData[discField.key] = override.targetLabel;
        } else {
          const match = resolveCatalogValue({
            rawValue: normalizedData[discField.key],
            field: discField,
            moduleId,
            catalogs,
            equivalences,
          });
          if (match) {
            resolvedCatalogs[discField.key] = match;
            if (match.resolvedId && match.resolvedLabel) {
              resolvedDisciplineId = match.resolvedId;
              resolvedDisciplineLabel = match.resolvedLabel;
              normalizedData[discField.key] = match.resolvedLabel;
            } else if (match.status === 'ambiguous' || match.status === 'unmatched') {
              registerAmbiguity(ambiguityMap, match, discField.key);
              issues.push({
                severity: 'warning',
                fieldKey: discField.key,
                code: 'CATALOG_UNMATCHED',
                message: `Disciplina "${match.rawValue}" requiere confirmación contra el catálogo real.`,
              });
            }
          }
        }
      }

      // Resolve remaining catalog fields (category, group, sede, role, plan, person)
      for (const field of schema.fields) {
        if (!field.catalogTarget || field.catalogTarget === 'discipline') continue;
        const val = normalizedData[field.key] || '';
        const personDniHint =
          field.catalogTarget === 'person'
            ? normalizedData.dni || normalizedData.personDni || normalizedData.dependentDni
            : undefined;
        if (!val && !personDniHint) continue;

        const overrideKey = `${field.catalogTarget}::${normalizeLookupToken(val)}`;
        const override = manualEquivalenceOverrides?.[overrideKey];
        if (override) {
          resolvedCatalogs[field.key] = {
            fieldKey: field.key,
            catalogType: field.catalogTarget,
            rawValue: val,
            status: 'equivalence',
            resolvedId: override.targetId,
            resolvedLabel: override.targetLabel,
          };
          normalizedData[field.key] = override.targetLabel;
          continue;
        }

        const match = resolveCatalogValue({
          rawValue: val,
          field,
          moduleId,
          catalogs,
          equivalences,
          disciplineHintId: resolvedDisciplineId,
          personDniHint,
        });
        if (!match) continue;
        resolvedCatalogs[field.key] = match;
        if (match.resolvedId && match.resolvedLabel) {
          normalizedData[field.key] = match.resolvedLabel;
        } else if (match.status === 'ambiguous' || match.status === 'unmatched') {
          // For person lookup inside familias / documents, unmatched might be an error or info depending on module
          if (
            (moduleId === 'documentacion_pasaporte' || moduleId === 'habilitaciones_pases') &&
            field.catalogTarget === 'person'
          ) {
            issues.push({
              severity: 'warning',
              fieldKey: field.key,
              code: 'PERSON_NOT_FOUND',
              message: `Persona "${match.rawValue}" no encontrada en Padrón Central; seleccionala o verificala.`,
            });
            registerAmbiguity(ambiguityMap, match, field.key);
          } else if (field.catalogTarget !== 'person') {
            issues.push({
              severity: 'warning',
              fieldKey: field.key,
              code: 'CATALOG_UNMATCHED',
              message: `${field.label} "${match.rawValue}" requiere equivalencia con un catálogo existente.`,
            });
            registerAmbiguity(ambiguityMap, match, field.key);
          }
        }
      }

      // Smart profileKind & role classification for Padrón / Deportistas / RRHH
      const detectedProfileKind = inferProfileKind(moduleId, normalizedData, resolvedCatalogs);
      if (
        (moduleId === 'padron_central' || moduleId === 'deportistas' || moduleId === 'cuerpo_tecnico_rrhh') &&
        !normalizedData.profileKind
      ) {
        normalizedData.profileKind = detectedProfileKind;
      }

      const detectedDisciplineLabel =
        resolvedDisciplineLabel ||
        normalizedData.primaryDiscipline ||
        normalizedData.discipline ||
        normalizedData.disciplineName ||
        normalizedData.dependentDiscipline ||
        '';
      const detectedCategoryLabel =
        normalizedData.categoryName ||
        normalizedData.category ||
        normalizedData.assignedCategories ||
        normalizedData.targetCategory ||
        normalizedData.dependentCategory ||
        '';
      const detectedGroupLabel = normalizedData.groupName || normalizedData.name || '';
      const detectedSedeLabel = normalizedData.sedeName || normalizedData.mainVenue || normalizedData.warehouse || '';

      // Plan relations to show in preview
      const plannedRelations = buildPlannedRelations(moduleId, normalizedData, resolvedCatalogs);

      // Deduplication check (intra-sheet, cross-sheet, and live DB)
      const duplicate = detectRowDuplicate({
        moduleId,
        normalizedData,
        sheetName: sheet.sheetName,
        rowIndex: rawRow.rowIndex,
        catalogs,
        seenPrimaryKeys,
        previousAction: previousRow?.duplicate?.selectedAction,
      });

      const hasError = issues.some((i) => i.severity === 'error');
      const hasWarning = issues.some((i) => i.severity === 'warning');
      const status: ClassifiedBulkRow['status'] = hasError
        ? 'error'
        : duplicate
        ? 'duplicate'
        : hasWarning
        ? 'needs_review'
        : 'ready';

      const selected =
        previousRow !== undefined
          ? previousRow.selected
          : !hasError && !(duplicate && duplicate.selectedAction === 'skip');

      rows.push({
        rowUid,
        sheetName: sheet.sheetName,
        rowIndex: rawRow.rowIndex,
        selected,
        rawCells: rawRow.cells,
        normalizedData,
        resolvedCatalogs,
        detectedProfileKind,
        detectedDisciplineLabel,
        detectedCategoryLabel,
        detectedGroupLabel,
        detectedSedeLabel,
        plannedRelations,
        issues,
        duplicate,
        status,
      });
    }
  }

  const summary = buildClassificationSummary(rows, ambiguityMap.size);

  return {
    moduleId,
    workbook,
    mappings,
    rows,
    ambiguities: Array.from(ambiguityMap.values()),
    summary,
  };
}

function registerAmbiguity(
  map: Map<string, AmbiguityPromptItem>,
  match: NonNullable<ClassifiedBulkRow['resolvedCatalogs'][string]>,
  fieldKey: string
) {
  const norm = normalizeLookupToken(match.rawValue);
  if (!norm) return;
  const key = `${match.catalogType}::${norm}`;
  const existing = map.get(key);
  if (existing) {
    existing.rowCount += 1;
    return;
  }
  map.set(key, {
    key,
    catalogType: match.catalogType,
    fieldKey,
    sourceValue: match.rawValue,
    normalizedSource: norm,
    rowCount: 1,
    status: match.status === 'ambiguous' ? 'ambiguous' : 'unmatched',
    candidates: match.candidates || [],
    applyToAll: true,
    saveEquivalence: true,
  });
}

function inferProfileKind(
  moduleId: BulkImportModuleId,
  data: Record<string, string>,
  resolvedCatalogs: ClassifiedBulkRow['resolvedCatalogs']
): string {
  if (data.profileKind) return data.profileKind;
  if (moduleId === 'deportistas') return 'Deportista';
  if (moduleId === 'cuerpo_tecnico_rrhh') {
    const dept = normalizeLookupToken(data.department || '');
    if (dept.includes('salud')) return 'Staff Salud';
    if (dept.includes('admin')) return 'Directivo / Admin';
    return 'Cuerpo Técnico';
  }
  const roleHint = normalizeLookupToken(
    resolvedCatalogs.roleTag?.resolvedLabel || data.roleTag || data.positionOrSpecialty || ''
  );
  if (roleHint.includes('entrenador') || roleHint.includes('dt') || roleHint.includes('preparador') || roleHint.includes('profesor')) {
    return 'Cuerpo Técnico';
  }
  if (roleHint.includes('medic') || roleHint.includes('kinesio') || roleHint.includes('nutri') || roleHint.includes('psico')) {
    return 'Staff Salud';
  }
  if (roleHint.includes('admin') || roleHint.includes('director') || roleHint.includes('secretar') || roleHint.includes('coord')) {
    return 'Directivo / Admin';
  }
  if (roleHint.includes('tutor') || roleHint.includes('padre') || roleHint.includes('madre')) {
    return 'Padre/Tutor';
  }
  if (roleHint.includes('gym') || roleHint.includes('socio')) {
    return 'Socio Gym';
  }
  return 'Deportista';
}

function buildPlannedRelations(
  moduleId: BulkImportModuleId,
  data: Record<string, string>,
  resolved: ClassifiedBulkRow['resolvedCatalogs']
): string[] {
  const rels: string[] = [];
  if (resolved.primaryDiscipline?.resolvedId || resolved.discipline?.resolvedId || resolved.disciplineName?.resolvedId) {
    rels.push(`Disciplina: ${resolved.primaryDiscipline?.resolvedLabel || resolved.discipline?.resolvedLabel || resolved.disciplineName?.resolvedLabel}`);
  }
  if (resolved.categoryName?.resolvedId || resolved.category?.resolvedId || resolved.targetCategory?.resolvedId) {
    rels.push(`Categoría: ${resolved.categoryName?.resolvedLabel || resolved.category?.resolvedLabel || resolved.targetCategory?.resolvedLabel}`);
  }
  if (resolved.groupName?.resolvedId) {
    rels.push(`Grupo: ${resolved.groupName.resolvedLabel}`);
  }
  if (resolved.sedeName?.resolvedId || resolved.venue?.resolvedId) {
    rels.push(`Sede: ${resolved.sedeName?.resolvedLabel || resolved.venue?.resolvedLabel}`);
  }
  if ((moduleId === 'padron_central' || moduleId === 'deportistas') && data.guardianName) {
    rels.push(`Tutor vinculado: ${data.guardianName}`);
  }
  if (moduleId === 'familias' && data.dependentName) {
    rels.push(
      resolved.dependentName?.resolvedId
        ? `Vincula Padrón: ${resolved.dependentName.resolvedLabel}`
        : `Integrante: ${data.dependentName}`
    );
  }
  if (moduleId === 'documentacion_pasaporte' && resolved.personName?.resolvedId) {
    rels.push(`Pasaporte: ${resolved.personName.resolvedLabel}`);
  }
  if (moduleId === 'inscripciones') {
    rels.push('Sincroniza Padrón + Inscripción');
  }
  return rels;
}

function detectRowDuplicate(params: {
  moduleId: BulkImportModuleId;
  normalizedData: Record<string, string>;
  sheetName: string;
  rowIndex: number;
  catalogs: BulkImportCatalogSnapshot;
  seenPrimaryKeys: Map<string, { sheetName: string; rowIndex: number; label: string }>;
  previousAction?: DuplicateAction;
}): ClassifiedBulkRow['duplicate'] {
  const { moduleId, normalizedData, sheetName, rowIndex, catalogs, seenPrimaryKeys, previousAction } = params;
  const dni = normalizeDniDigits(
    normalizedData.dni || normalizedData.personDni || normalizedData.dependentDni || ''
  );
  const email = normalizeEmailValue(normalizedData.email || normalizedData.guardianEmail || '');
  const fullName = normalizedData.fullName || normalizedData.personName || normalizedData.name || normalizedData.title || '';

  let keyToken = '';
  let label = fullName || dni || 'Registro';

  if (moduleId === 'padron_central' || moduleId === 'deportistas' || moduleId === 'cuerpo_tecnico_rrhh') {
    keyToken = dni ? `dni:${dni}` : email ? `email:${email}` : fullName ? `name:${normalizeLookupToken(fullName)}` : '';
  } else if (moduleId === 'asistencias') {
    keyToken = `att:${dni || normalizeLookupToken(normalizedData.personName || '')}:${normalizedData.dateISO || ''}:${normalizeLookupToken(normalizedData.discipline || '')}`;
  } else if (moduleId === 'documentacion_pasaporte') {
    keyToken = `doc:${dni || normalizeLookupToken(normalizedData.personName || '')}:${normalizeLookupToken(normalizedData.docType || '')}:${normalizeLookupToken(normalizedData.title || '')}`;
  } else if (moduleId === 'familias') {
    const gDni = normalizeDniDigits(normalizedData.guardianDni || '');
    const dDni = normalizeDniDigits(normalizedData.dependentDni || '');
    keyToken = `fam:${gDni || normalizeLookupToken(normalizedData.guardianName || '')}:${dDni || normalizeLookupToken(normalizedData.dependentName || '')}`;
  } else if (moduleId === 'categorias') {
    keyToken = `cat:${normalizeLookupToken(normalizedData.disciplineName || '')}:${normalizeLookupToken(normalizedData.name || '')}`;
  } else if (moduleId === 'disciplinas') {
    keyToken = `disc:${normalizeLookupToken(normalizedData.name || '')}`;
  } else if (moduleId === 'grupos') {
    keyToken = `grp:${normalizeLookupToken(normalizedData.categoryName || '')}:${normalizeLookupToken(normalizedData.name || '')}`;
  } else if (moduleId === 'sedes_sucursales') {
    keyToken = `sede:${normalizeLookupToken(normalizedData.name || '')}`;
  } else {
    keyToken = `${moduleId}:${normalizeLookupToken(fullName)}:${normalizedData.dateISO || ''}`;
  }

  // 1. Check DB duplicates first
  if (moduleId === 'padron_central' || moduleId === 'deportistas' || moduleId === 'cuerpo_tecnico_rrhh') {
    const matched = catalogs.persons.find((p) => {
      const dos = catalogs.dossiers[p.id];
      if (dni && normalizeDniDigits(dos?.dni || '') === dni) return true;
      if (email && normalizeEmailValue(dos?.email || '') === email) return true;
      return false;
    });
    if (matched) {
      return {
        scope: 'database',
        reason: `Ya existe en Padrón Central (${matched.fullName} · ${matched.legajoCode})`,
        matchedEntityId: matched.id,
        matchedEntityLabel: matched.fullName,
        selectedAction: previousAction || 'update',
      };
    }
  } else if (moduleId === 'disciplinas') {
    const matched = catalogs.disciplines.find(
      (d) => normalizeLookupToken(d.name) === normalizeLookupToken(normalizedData.name || '')
    );
    if (matched) {
      return {
        scope: 'database',
        reason: `La disciplina "${matched.name}" ya existe en el catálogo.`,
        matchedEntityId: matched.id,
        matchedEntityLabel: matched.name,
        selectedAction: previousAction || 'update',
      };
    }
  } else if (moduleId === 'categorias') {
    const matched = catalogs.categories.find(
      (c) => normalizeLookupToken(c.name) === normalizeLookupToken(normalizedData.name || '')
    );
    if (matched) {
      return {
        scope: 'database',
        reason: `La categoría "${matched.name}" ya existe.`,
        matchedEntityId: matched.id,
        matchedEntityLabel: matched.name,
        selectedAction: previousAction || 'update',
      };
    }
  } else if (moduleId === 'sedes_sucursales') {
    const matched = catalogs.branches.find(
      (b) => normalizeLookupToken(b.name) === normalizeLookupToken(normalizedData.name || '')
    );
    if (matched) {
      return {
        scope: 'database',
        reason: `La sede "${matched.name}" ya se encuentra registrada.`,
        matchedEntityId: matched.id,
        matchedEntityLabel: matched.name,
        selectedAction: previousAction || 'skip',
      };
    }
  } else if (moduleId === 'asistencias') {
    if (catalogs.existingAttendanceKeys.has(keyToken)) {
      return {
        scope: 'database',
        reason: 'Ya existe una marca de asistencia para esa persona, disciplina y fecha.',
        selectedAction: previousAction || 'update',
      };
    }
  }

  // 2. Check intra-sheet or cross-sheet duplicates inside same import batch
  if (keyToken) {
    const prior = seenPrimaryKeys.get(keyToken);
    if (prior) {
      const sameSheet = prior.sheetName === sheetName;
      return {
        scope: sameSheet ? 'intra_sheet' : 'cross_sheet',
        reason: sameSheet
          ? `Registro repetido en esta misma hoja (fila ${prior.rowIndex}).`
          : `Registro ya presente en la hoja "${prior.sheetName}" (fila ${prior.rowIndex}).`,
        matchedSheetName: prior.sheetName,
        matchedRowIndex: prior.rowIndex,
        matchedEntityLabel: prior.label,
        selectedAction: previousAction || 'skip',
      };
    }
    seenPrimaryKeys.set(keyToken, { sheetName, rowIndex, label });
  }

  return undefined;
}

export function buildClassificationSummary(
  rows: ClassifiedBulkRow[],
  ambiguityCount: number
): ClassificationSummary {
  const discCounts = new Map<string, number>();
  const catCounts = new Map<string, number>();
  const grpCounts = new Map<string, number>();
  const profCounts = new Map<string, number>();
  const sheetCounts = new Map<string, number>();

  let readyCount = 0;
  let warningCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;
  let plannedRelationCount = 0;

  for (const r of rows) {
    if (r.status === 'ready') readyCount += 1;
    else if (r.status === 'needs_review') warningCount += 1;
    else if (r.status === 'error') errorCount += 1;
    else if (r.status === 'duplicate') duplicateCount += 1;

    plannedRelationCount += r.plannedRelations.length;

    const disc = r.detectedDisciplineLabel || 'Sin disciplina';
    discCounts.set(disc, (discCounts.get(disc) || 0) + 1);

    const cat = r.detectedCategoryLabel || 'Sin categoría';
    catCounts.set(cat, (catCounts.get(cat) || 0) + 1);

    if (r.detectedGroupLabel) {
      grpCounts.set(r.detectedGroupLabel, (grpCounts.get(r.detectedGroupLabel) || 0) + 1);
    }

    const prof = r.detectedProfileKind || 'General';
    profCounts.set(prof, (profCounts.get(prof) || 0) + 1);

    sheetCounts.set(r.sheetName, (sheetCounts.get(r.sheetName) || 0) + 1);
  }

  const toSorted = (m: Map<string, number>) =>
    Array.from(m.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

  return {
    totalRows: rows.length,
    readyCount,
    warningCount,
    errorCount,
    duplicateCount,
    ambiguityCount,
    byDiscipline: toSorted(discCounts),
    byCategory: toSorted(catCounts),
    byGroup: toSorted(grpCounts),
    byProfileOrType: toSorted(profCounts),
    bySheet: Array.from(sheetCounts.entries()).map(([sheetName, count]) => ({
      sheetName,
      count,
    })),
    plannedRelationCount,
  };
}
