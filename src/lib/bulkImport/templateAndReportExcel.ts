import ExcelJS from 'exceljs';
import { BULK_IMPORT_SCHEMAS } from './moduleSchemas';
import { sanitizeExcelExportCell } from './securitySanitizer';
import type {
  BulkImportCatalogSnapshot,
  BulkImportExecutionResult,
  BulkImportModuleId,
} from './types';

function styleHeaderRow(row: ExcelJS.Row, fillHex = '881337') {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: fillHex },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });
  row.height = 24;
}

function autoFitColumns(ws: ExcelJS.Worksheet, minWidth = 16, maxWidth = 42) {
  ws.columns.forEach((col) => {
    let maxLen = minWidth;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = String(cell.value ?? '').length + 3;
      if (len > maxLen) maxLen = len;
    });
    col.width = Math.min(maxLen, maxWidth);
  });
}

/**
 * Dynamically generates a multi-sheet .xlsx template tailored to the active module
 * and live institution catalogs (disciplines, categories, groups, branches, roles).
 */
export async function generateModuleTemplateBuffer(
  moduleId: BulkImportModuleId,
  catalogs: BulkImportCatalogSnapshot
): Promise<ArrayBuffer> {
  const schema = BULK_IMPORT_SCHEMAS[moduleId];
  const wb = new ExcelJS.Workbook();
  wb.creator = catalogs.institutionName || 'Athletic Club';
  wb.created = new Date();

  // 1. Sheet: Datos a Importar
  const dataSheet = wb.addWorksheet('Datos a Importar', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const headers = schema.fields.map((f) =>
    f.required ? `${f.label} *` : f.label
  );
  const headerRow = dataSheet.addRow(headers.map(sanitizeExcelExportCell));
  styleHeaderRow(headerRow);
  autoFitColumns(dataSheet, 18, 34);

  // 2. Sheet: Ejemplos
  const exampleSheet = wb.addWorksheet('Ejemplos', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const exHeaderRow = exampleSheet.addRow(headers.map(sanitizeExcelExportCell));
  styleHeaderRow(exHeaderRow, '1E293B');

  const firstDisc = catalogs.disciplines[0]?.name || 'Fútbol';
  const secondDisc = catalogs.disciplines[1]?.name || firstDisc;
  const firstCat = catalogs.categories[0]?.name || 'Sub-17';
  const secondCat = catalogs.categories[1]?.name || firstCat;
  const firstSede = catalogs.branches[0]?.name || 'Sede Central';

  const row1 = schema.fields.map((f) => {
    if (f.catalogTarget === 'discipline') return sanitizeExcelExportCell(firstDisc);
    if (f.catalogTarget === 'category') return sanitizeExcelExportCell(firstCat);
    if (f.catalogTarget === 'sede') return sanitizeExcelExportCell(firstSede);
    return sanitizeExcelExportCell(f.exampleValue || '');
  });
  const row2 = schema.fields.map((f) => {
    if (f.catalogTarget === 'discipline') return sanitizeExcelExportCell(secondDisc);
    if (f.catalogTarget === 'category') return sanitizeExcelExportCell(secondCat);
    if (f.catalogTarget === 'sede') return sanitizeExcelExportCell(firstSede);
    if (f.key === 'dni' || f.key === 'guardianDni') return '47998877';
    if (f.key === 'fullName' || f.key === 'personName' || f.key === 'name') {
      return `${f.exampleValue || 'Registro'} II`;
    }
    return sanitizeExcelExportCell(f.exampleValue || '');
  });
  exampleSheet.addRow(row1);
  exampleSheet.addRow(row2);
  autoFitColumns(exampleSheet, 18, 34);

  // 3. Sheet: Catálogos Institucionales
  const catSheet = wb.addWorksheet('Catálogos Institucionales', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const catHeader = catSheet.addRow([
    'Disciplinas Activas',
    'Categorías Existentes',
    'Grupos / Equipos',
    'Sedes / Sucursales',
    'Roles Institucionales',
  ]);
  styleHeaderRow(catHeader, '0F172A');

  const maxRows = Math.max(
    catalogs.disciplines.length,
    catalogs.categories.length,
    catalogs.groups.length,
    catalogs.branches.length,
    catalogs.roleOptions.length,
    1
  );
  for (let i = 0; i < maxRows; i++) {
    const disc = catalogs.disciplines[i];
    const cat = catalogs.categories[i];
    const grp = catalogs.groups[i];
    const branch = catalogs.branches[i];
    const role = catalogs.roleOptions[i];
    catSheet.addRow([
      sanitizeExcelExportCell(disc ? disc.name : ''),
      sanitizeExcelExportCell(cat ? cat.name : ''),
      sanitizeExcelExportCell(grp ? `${grp.name} (${grp.categoryName})` : ''),
      sanitizeExcelExportCell(branch ? branch.name : ''),
      sanitizeExcelExportCell(role ? role.label : ''),
    ]);
  }
  autoFitColumns(catSheet, 22, 38);

  // 4. Sheet: Instrucciones
  const infoSheet = wb.addWorksheet('Instrucciones');
  const infoHeader = infoSheet.addRow(['Guía de Importación Masiva Inteligente', schema.title]);
  styleHeaderRow(infoHeader, '881337');
  const instructions = [
    ['Módulo Destino', `${schema.title} (${schema.domainGroup})`],
    ['Descripción', schema.description],
    ['Campos Obligatorios (*)', schema.fields.filter((f) => f.required).map((f) => f.label).join(', ') || 'Según fila'],
    ['Formatos Admitidos', 'Excel (.xlsx / .xls compatible), CSV (, ; tab), o Copiar y Pegar directo desde planillas.'],
    ['Múltiples Hojas', 'Podés cargar un archivo con múltiples hojas (por disciplina, sede o categoría); el sistema identifica hoja y fila de origen.'],
    ['Fechas', 'Acepta DD/MM/AAAA, AAAA-MM-DD y fechas nativas de Excel.'],
    ['Catálogos y Equivalencias', 'Si un nombre no coincide exactamente con el catálogo de la hoja "Catálogos Institucionales", el asistente te pedirá confirmarlo antes de guardar.'],
    ['Duplicados', 'Se detectan automáticamente dentro de la hoja, entre hojas y contra la base actual para evitar sobrescrituras silenciosas.'],
  ];
  instructions.forEach(([k, v]) => {
    infoSheet.addRow([sanitizeExcelExportCell(k), sanitizeExcelExportCell(v)]);
  });
  autoFitColumns(infoSheet, 28, 84);

  const out = await wb.xlsx.writeBuffer();
  return out instanceof ArrayBuffer
    ? out
    : new Uint8Array(out as Uint8Array).slice().buffer;
}

/**
 * Generates an auditable multi-sheet .xlsx result report after executing a bulk import job.
 */
export async function generateImportResultReportBuffer(
  result: BulkImportExecutionResult
): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Sistema de Importación Masiva Inteligente';
  wb.created = new Date();

  const summarySheet = wb.addWorksheet('Resumen');
  const sHeader = summarySheet.addRow(['Métrica de Ejecución', 'Valor']);
  styleHeaderRow(sHeader, '881337');
  const summaryRows: Array<[string, string | number]> = [
    ['ID de Lote', result.jobId],
    ['Módulo', result.moduleTitle],
    ['Archivo / Origen', result.fileName],
    ['Estado Final', result.status],
    ['Inicio', result.startedAtISO],
    ['Finalización', result.finishedAtISO],
    ['Total Filas Evaluadas', result.totalRows],
    ['Creados', result.createdCount],
    ['Actualizados', result.updatedCount],
    ['Relaciones Vinculadas', result.relationsAddedCount],
    ['Omitidos', result.skippedCount],
    ['Rechazados / Errores', result.rejectedCount],
  ];
  summaryRows.forEach(([k, v]) => {
    summarySheet.addRow([sanitizeExcelExportCell(k), sanitizeExcelExportCell(v)]);
  });
  autoFitColumns(summarySheet, 24, 52);

  const detailSheet = wb.addWorksheet('Resultados por Fila', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const dHeader = detailSheet.addRow([
    'Hoja Origen',
    'Fila',
    'Registro',
    'Resultado',
    'Relaciones Creadas',
    'Observación / Detalle',
  ]);
  styleHeaderRow(dHeader, '0F172A');

  for (const row of result.outcomes) {
    detailSheet.addRow([
      sanitizeExcelExportCell(row.sheetName),
      row.rowIndex,
      sanitizeExcelExportCell(row.displayLabel),
      sanitizeExcelExportCell(translateOutcome(row.outcome)),
      sanitizeExcelExportCell(row.relationsCreated.join(' | ')),
      sanitizeExcelExportCell(row.message),
    ]);
  }
  autoFitColumns(detailSheet, 16, 48);

  const errSheet = wb.addWorksheet('Observaciones y Errores', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const eHeader = errSheet.addRow(['Hoja Origen', 'Fila', 'Registro', 'Estado', 'Detalle']);
  styleHeaderRow(eHeader, '991B1B');
  const issueRows = result.outcomes.filter(
    (o) => o.outcome === 'rejected' || o.outcome === 'skipped'
  );
  if (issueRows.length === 0) {
    errSheet.addRow(['—', 0, 'Sin incidencias', 'OK', 'Todas las filas seleccionadas se procesaron correctamente.']);
  } else {
    issueRows.forEach((o) => {
      errSheet.addRow([
        sanitizeExcelExportCell(o.sheetName),
        o.rowIndex,
        sanitizeExcelExportCell(o.displayLabel),
        sanitizeExcelExportCell(translateOutcome(o.outcome)),
        sanitizeExcelExportCell(o.message),
      ]);
    });
  }
  autoFitColumns(errSheet, 18, 56);

  const out = await wb.xlsx.writeBuffer();
  return out instanceof ArrayBuffer
    ? out
    : new Uint8Array(out as Uint8Array).slice().buffer;
}

function translateOutcome(outcome: BulkImportExecutionResult['outcomes'][number]['outcome']): string {
  switch (outcome) {
    case 'created':
      return 'Creado';
    case 'updated':
      return 'Actualizado';
    case 'relation_added':
      return 'Relación Agregada';
    case 'skipped':
      return 'Omitido';
    case 'rejected':
      return 'Rechazado';
  }
}

export function triggerArrayBufferDownload(buffer: ArrayBuffer, fileName: string): void {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
