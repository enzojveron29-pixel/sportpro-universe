import ExcelJS from 'exceljs';
import { BULK_IMPORT_SCHEMAS } from './moduleSchemas';
import {
  BULK_IMPORT_MAX_ROWS,
  normalizeDateToISO,
  normalizeDniDigits,
  normalizeEmailValue,
  normalizeLookupToken,
  normalizePhoneValue,
  sanitizeImportedCellText,
} from './securitySanitizer';
import type {
  BulkImportFieldDef,
  BulkImportModuleId,
  BulkImportModuleSchema,
  ColumnMappingItem,
  ParsedWorkbook,
  RawParsedSheet,
} from './types';

const TEMPLATE_HELPER_SHEETS = new Set([
  'instrucciones',
  'catalogos institucionales',
  'ejemplos',
]);

function extractExcelCellText(cellValue: ExcelJS.CellValue): string {
  if (cellValue === null || cellValue === undefined) return '';
  if (cellValue instanceof Date) {
    return normalizeDateToISO(cellValue);
  }
  if (typeof cellValue === 'number') {
    return String(cellValue);
  }
  if (typeof cellValue === 'boolean') {
    return cellValue ? 'Sí' : 'No';
  }
  if (typeof cellValue === 'string') {
    return sanitizeImportedCellText(cellValue, 400);
  }
  if (typeof cellValue === 'object') {
    if ('text' in cellValue && typeof cellValue.text === 'string') {
      return sanitizeImportedCellText(cellValue.text, 400);
    }
    if ('result' in cellValue && cellValue.result !== undefined) {
      return extractExcelCellText(cellValue.result as ExcelJS.CellValue);
    }
    if ('richText' in cellValue && Array.isArray(cellValue.richText)) {
      return sanitizeImportedCellText(
        cellValue.richText.map((rt) => rt.text || '').join(''),
        400
      );
    }
    if ('hyperlink' in cellValue && typeof cellValue.hyperlink === 'string') {
      return sanitizeImportedCellText(
        (cellValue as { text?: string; hyperlink: string }).text || cellValue.hyperlink,
        400
      );
    }
  }
  return sanitizeImportedCellText(String(cellValue), 400);
}

export interface BuildParsedSheetOptions {
  allowHeaderlessInference?: boolean;
}

function countSchemaHeaderMatches(
  values: string[],
  schema: BulkImportModuleSchema
): number {
  const matched = new Set<string>();
  for (const cell of values) {
    const trimmed = cell.trim();
    if (!trimmed) continue;
    if (/^\d+$/.test(trimmed) || trimmed.includes('@')) continue;
    const match = scoreHeaderAgainstSchema(trimmed, schema);
    if (match.fieldKey && match.confidence >= 0.68) {
      matched.add(match.fieldKey);
    }
  }
  return matched.size;
}

function isDataLikeCellValue(raw: string): boolean {
  const v = raw.trim();
  if (!v) return false;
  if (v.includes('@') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return true; // email
  if (/^\d{6,11}$/.test(v) || /^\d{1,2}\.\d{3}\.\d{3}$/.test(v)) return true; // DNI / numeric ID
  if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(v) || /^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/.test(v)) return true; // date
  if (/^\+?[\d\s().\-]{8,}$/.test(v) && v.replace(/\D/g, '').length >= 7) return true; // phone
  return false;
}

function inferHeaderlessColumnHeaders(
  nonEmptyRows: Array<{ originalRowIndex: number; values: string[] }>,
  maxCol: number,
  schema: BulkImportModuleSchema
): string[] {
  const usedLabels = new Set<string>();
  const usedFieldKeys = new Set<string>();
  const sampleRows = nonEmptyRows.slice(0, 25);

  const claimField = (
    preferredTypes: BulkImportFieldDef['type'][],
    preferredKeys: string[],
    fallbackLabel: string
  ): string => {
    for (const key of preferredKeys) {
      const f = schema.fields.find((item) => item.key === key && !usedFieldKeys.has(item.key));
      if (f) {
        usedFieldKeys.add(f.key);
        usedLabels.add(f.label.toLowerCase());
        return f.label;
      }
    }
    for (const f of schema.fields) {
      if (preferredTypes.includes(f.type) && !usedFieldKeys.has(f.key)) {
        usedFieldKeys.add(f.key);
        usedLabels.add(f.label.toLowerCase());
        return f.label;
      }
    }
    let candidate = fallbackLabel;
    let suffix = 2;
    while (usedLabels.has(candidate.toLowerCase())) {
      candidate = `${fallbackLabel} (${suffix++})`;
    }
    usedLabels.add(candidate.toLowerCase());
    return candidate;
  };

  const headers: string[] = [];
  for (let c = 0; c < maxCol; c++) {
    const colVals = sampleRows.map((r) => (r.values[c] || '').trim()).filter(Boolean);
    if (colVals.length === 0) {
      const fallback = `Columna_${c + 1}`;
      usedLabels.add(fallback.toLowerCase());
      headers.push(fallback);
      continue;
    }

    const emailHits = colVals.filter((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)).length;
    const dateHits = colVals.filter(
      (v) =>
        /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(v) ||
        /^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/.test(v)
    ).length;
    const dniHits = colVals.filter(
      (v) => /^\d{6,9}$/.test(v) || /^\d{1,2}\.\d{3}\.\d{3}$/.test(v)
    ).length;
    const phoneHits = colVals.filter(
      (v) =>
        !/^\d{6,9}$/.test(v) &&
        /^\+?[\d\s().\-]{8,}$/.test(v) &&
        v.replace(/\D/g, '').length >= 8
    ).length;

    const half = Math.max(1, Math.ceil(colVals.length * 0.5));
    let label = '';

    if (emailHits >= half) {
      label = claimField(['email'], ['email', 'guardianEmail'], 'Email');
    } else if (dateHits >= half) {
      label = claimField(['date'], ['birthDateISO', 'dateISO', 'enrollmentDateISO', 'issueDateISO'], 'Fecha');
    } else if (dniHits >= half) {
      label = claimField(['dni'], ['dni', 'personDni', 'guardianDni'], 'DNI');
    } else if (phoneHits >= half) {
      label = claimField(['phone'], ['phone', 'guardianPhone'], 'Teléfono');
    } else {
      // Check if values match a schema enum field strongly
      const matchedEnumField = schema.fields.find((f) => {
        if (f.type !== 'enum' || !f.enumValues?.length || usedFieldKeys.has(f.key)) return false;
        const enumTokens = new Set(f.enumValues.map((e) => normalizeLookupToken(e)));
        const hits = colVals.filter((v) => enumTokens.has(normalizeLookupToken(v))).length;
        return hits >= half;
      });
      if (matchedEnumField) {
        usedFieldKeys.add(matchedEnumField.key);
        usedLabels.add(matchedEnumField.label.toLowerCase());
        label = matchedEnumField.label;
      } else {
        // Assign primary name/title field to the first text column that contains letters
        const hasLetters = colVals.some((v) => /[a-zA-ZáéíóúñÁÉÍÓÚÑ]{2,}/.test(v));
        const primaryField = schema.fields.find(
          (f) =>
            !usedFieldKeys.has(f.key) &&
            ['fullName', 'personName', 'name', 'title', 'athleteName', 'familyTitle'].includes(f.key)
        );
        if (hasLetters && primaryField) {
          usedFieldKeys.add(primaryField.key);
          usedLabels.add(primaryField.label.toLowerCase());
          label = primaryField.label;
        } else {
          let base = `Columna_${c + 1}`;
          let suffix = 2;
          while (usedLabels.has(base.toLowerCase())) {
            base = `Columna_${c + 1}_${suffix++}`;
          }
          usedLabels.add(base.toLowerCase());
          label = base;
        }
      }
    }

    headers.push(label);
  }
  return headers;
}

/**
 * Parses a raw 2D grid of cell strings into a RawParsedSheet, auto-detecting the real header row.
 */
export function buildParsedSheetFromMatrix(
  sheetName: string,
  matrix: string[][],
  schema: BulkImportModuleSchema,
  options?: BuildParsedSheetOptions
): RawParsedSheet | null {
  const nonEmptyRows: Array<{ originalRowIndex: number; values: string[] }> = [];
  for (let r = 0; r < matrix.length; r++) {
    const row = (matrix[r] || []).map((c) => sanitizeImportedCellText(c, 500));
    if (row.some((cell) => cell.length > 0)) {
      nonEmptyRows.push({ originalRowIndex: r + 1, values: row });
    }
  }
  if (nonEmptyRows.length === 0) return null;

  // Determine active column indices across all rows (ignore completely trailing empty columns)
  let maxCol = 0;
  for (let i = 0; i < nonEmptyRows.length; i++) {
    const vals = nonEmptyRows[i].values;
    for (let c = vals.length - 1; c >= 0; c--) {
      if (vals[c].length > 0) {
        if (c + 1 > maxCol) maxCol = c + 1;
        break;
      }
    }
  }
  if (maxCol === 0) return null;

  const headerPos = detectHeaderRowPosition(nonEmptyRows, schema);
  const headerEntry = nonEmptyRows[headerPos];
  const rawHeaders = headerEntry.values;

  // Check if the pasted grid has no header row (e.g. direct data rows or a plain list)
  let treatAsHeaderless = false;
  if (options?.allowHeaderlessInference) {
    const headerMatches = countSchemaHeaderMatches(rawHeaders, schema);
    const dataSignalsInFirstRow = rawHeaders.filter(isDataLikeCellValue).length;

    if (nonEmptyRows.length === 1) {
      // Only treat single row as headerless data if it doesn't look exclusively like a pure header row
      if (headerMatches < 2 || dataSignalsInFirstRow >= 1) {
        treatAsHeaderless = true;
      }
    } else if (headerMatches === 0) {
      if (dataSignalsInFirstRow >= 1) {
        treatAsHeaderless = true;
      } else if (maxCol === 1 && nonEmptyRows.length >= 2) {
        // Single-column plain list (e.g. list of names without a header keyword)
        treatAsHeaderless = true;
      }
    }
  }

  let headers: string[] = [];
  let dataStartPos = headerPos + 1;

  if (treatAsHeaderless) {
    headers = inferHeaderlessColumnHeaders(nonEmptyRows, maxCol, schema);
    dataStartPos = 0;
  } else {
    const usedHeaders = new Set<string>();
    for (let c = 0; c < maxCol; c++) {
      const base = sanitizeImportedCellText(rawHeaders[c] || '', 80) || `Columna_${c + 1}`;
      let candidate = base;
      let suffix = 2;
      while (usedHeaders.has(candidate.toLowerCase())) {
        candidate = `${base} (${suffix++})`;
      }
      usedHeaders.add(candidate.toLowerCase());
      headers.push(candidate);
    }
  }

  const rows: RawParsedSheet['rows'] = [];
  for (let i = dataStartPos; i < nonEmptyRows.length; i++) {
    const entry = nonEmptyRows[i];
    const cells: Record<string, string> = {};
    let hasValue = false;
    for (let c = 0; c < headers.length; c++) {
      const val = sanitizeImportedCellText(entry.values[c] ?? '', 500);
      cells[headers[c]] = val;
      if (val) hasValue = true;
    }
    if (hasValue) {
      rows.push({
        rowIndex: entry.originalRowIndex,
        cells,
      });
    }
  }

  if (rows.length === 0) return null;

  return {
    sheetName: sheetName.slice(0, 80) || 'Hoja 1',
    headerRowIndex: treatAsHeaderless ? 0 : headerEntry.originalRowIndex,
    headers,
    rows,
    inferredModuleHint: inferModuleHintFromHeaders(headers, sheetName),
  };
}

function detectHeaderRowPosition(
  nonEmptyRows: Array<{ originalRowIndex: number; values: string[] }>,
  schema: BulkImportModuleSchema
): number {
  if (nonEmptyRows.length <= 1) return 0;
  // Never consume the very last row as header when >= 2 rows exist
  const limit = Math.min(nonEmptyRows.length - 1, 12);
  let bestIdx = 0;
  let bestScore = -Infinity;

  for (let i = 0; i < limit; i++) {
    const row = nonEmptyRows[i].values;
    const filled = row.filter((v) => v.length > 0);
    if (filled.length === 0) continue;

    let score = 0;
    // Penalize rows that only have 1 text cell when later rows have more columns (title banner)
    const maxColsAhead = nonEmptyRows
      .slice(i + 1, Math.min(nonEmptyRows.length, i + 6))
      .reduce((mx, r) => Math.max(mx, r.values.filter(Boolean).length), 0);
    if (filled.length === 1 && maxColsAhead >= 3) {
      score -= 10;
    }

    const matchedFields = new Set<string>();
    for (const cell of filled) {
      const norm = normalizeLookupToken(cell);
      if (!norm) continue;
      // Numeric-only, date-like, or email values are rarely headers
      if (/^\d+$/.test(norm) || /^\d{4}-\d{2}-\d{2}$/.test(cell) || /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(cell)) {
        score -= 2;
        continue;
      }
      if (cell.includes('@')) {
        score -= 3;
        continue;
      }
      const match = scoreHeaderAgainstSchema(cell, schema);
      if (match.fieldKey && match.confidence >= 0.65 && !matchedFields.has(match.fieldKey)) {
        matchedFields.add(match.fieldKey);
        score += 5 * match.confidence;
      } else if (cell.length <= 40 && !/\d{6,}/.test(cell)) {
        score += 0.5;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestIdx;
}

function inferModuleHintFromHeaders(
  headers: string[],
  sheetName: string
): BulkImportModuleId | undefined {
  const tokens = [sheetName, ...headers].map(normalizeLookupToken).join(' ');
  if (tokens.includes('grupo familiar') || tokens.includes('autorizado retiro')) return 'familias';
  if (tokens.includes('tipo de documento') || tokens.includes('nro identificacion documental')) return 'documentacion_pasaporte';
  if (tokens.includes('asistencia') && tokens.includes('horario')) return 'asistencias';
  if (tokens.includes('inscripcion') && tokens.includes('temporada')) return 'inscripciones';
  return undefined;
}

export function detectCsvDelimiter(text: string): string {
  const sampleLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 10);
  const candidates = [';', ',', '\t', '|'];
  let bestDelim = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleLines.map((line) => {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') inQuotes = !inQuotes;
        else if (!inQuotes && ch === delim) count++;
      }
      return count;
    });
    const nonZero = counts.filter((c) => c > 0);
    if (nonZero.length === 0) continue;
    const avg = nonZero.reduce((a, b) => a + b, 0) / counts.length;
    const min = Math.min(...nonZero);
    const max = Math.max(...nonZero);
    const consistencyBonus = min === max ? 3 : 1;
    const score = avg * consistencyBonus;
    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }
  return bestDelim;
}

export function parseDelimitedTextToMatrix(text: string, delimiter?: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, '');
  const delim = delimiter || detectCsvDelimiter(cleanText);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows;
}

function decodeTextBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  // Check UTF-8 BOM
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes);
  }
  // Check UTF-16LE BOM
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes);
  }
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  // If replacement char  appears, fallback to Windows-1252 / Latin-1
  if (utf8.includes('\uFFFD')) {
    try {
      return new TextDecoder('windows-1252').decode(bytes);
    } catch {
      return new TextDecoder('iso-8859-1').decode(bytes);
    }
  }
  return utf8;
}

function parseSpreadsheetMLXmlToSheets(
  xmlText: string,
  schema: BulkImportModuleSchema
): RawParsedSheet[] {
  const sheets: RawParsedSheet[] = [];
  if (typeof DOMParser === 'undefined') {
    // Minimal regex fallback for Node tests if needed
    const wsMatches = xmlText.match(/<Worksheet[\s\S]*?<\/Worksheet>/gi) || [xmlText];
    wsMatches.forEach((ws, idx) => {
      const nameMatch = ws.match(/ss:Name=["']([^"']+)["']/i);
      const sheetName = nameMatch?.[1] || `Hoja ${idx + 1}`;
      const rowMatches = ws.match(/<Row[\s\S]*?<\/Row>/gi) || [];
      const matrix = rowMatches.map((rowXml) => {
        const cellMatches = rowXml.match(/<Data[^>]*>([\s\S]*?)<\/Data>/gi) || [];
        return cellMatches.map((d) => d.replace(/<[^>]+>/g, '').trim());
      });
      const parsed = buildParsedSheetFromMatrix(sheetName, matrix, schema);
      if (parsed) sheets.push(parsed);
    });
    return sheets;
  }

  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const worksheets = Array.from(doc.getElementsByTagName('Worksheet'));
  const targets = worksheets.length > 0 ? worksheets : [doc.documentElement];
  targets.forEach((ws, idx) => {
    const sheetName =
      ws.getAttribute('ss:Name') || ws.getAttribute('Name') || `Hoja ${idx + 1}`;
    const rowNodes = Array.from(ws.getElementsByTagName('Row'));
    const matrix: string[][] = [];
    rowNodes.forEach((rowNode) => {
      const cells = Array.from(rowNode.getElementsByTagName('Cell'));
      const rowValues: string[] = [];
      let colIdx = 0;
      cells.forEach((cell) => {
        const explicitIdx = cell.getAttribute('ss:Index');
        if (explicitIdx) {
          const parsedIdx = Number(explicitIdx) - 1;
          while (colIdx < parsedIdx) {
            rowValues.push('');
            colIdx++;
          }
        }
        const dataNode = cell.getElementsByTagName('Data')[0];
        rowValues.push((dataNode?.textContent || cell.textContent || '').trim());
        colIdx++;
      });
      matrix.push(rowValues);
    });
    const parsed = buildParsedSheetFromMatrix(sheetName, matrix, schema);
    if (parsed) sheets.push(parsed);
  });
  return sheets;
}

function parseHtmlTableToMatrix(html: string): string[][] {
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table'));
    let bestRows: string[][] = [];
    const targetTables = tables.length > 0 ? tables : [doc.body];
    for (const tbl of targetTables) {
      const rows = Array.from(tbl.querySelectorAll('tr')).map((tr) => {
        const out: string[] = [];
        Array.from(tr.querySelectorAll('th,td')).forEach((cell) => {
          const text = (cell.textContent || '')
            .replace(/\u00a0/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          out.push(text);
          const span = Number(cell.getAttribute('colspan') || '1');
          for (let s = 1; s < Math.min(span, 12); s++) {
            out.push('');
          }
        });
        return out;
      });
      if (rows.length > bestRows.length) {
        bestRows = rows;
      }
    }
    return bestRows;
  }
  const rowMatches = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  return rowMatches.map((tr) => {
    const cells = tr.match(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi) || [];
    return cells.map((c) => c.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim());
  });
}

export async function parseExcelBufferToWorkbook(
  buffer: ArrayBuffer,
  fileName: string,
  moduleId: BulkImportModuleId
): Promise<ParsedWorkbook> {
  const schema = BULK_IMPORT_SCHEMAS[moduleId];
  const warnings: string[] = [];
  const lower = fileName.toLowerCase();
  const bytes = new Uint8Array(buffer);

  // Detect legacy binary BIFF8 .xls (OLE2 Compound Document magic D0 CF 11 E0)
  const isOleBinary =
    bytes.length >= 4 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0;

  if (lower.endsWith('.xls')) {
    if (isOleBinary) {
      throw new Error(
        'El archivo .xls está en formato binario heredado (Excel 97-2003). Guardalo como .xlsx o .csv desde Excel/Google Sheets, o copiá las celdas y usá la opción "Copiar y Pegar".'
      );
    }
    const text = decodeTextBuffer(buffer);
    const trimmed = text.trim();
    if (trimmed.startsWith('<?xml') || trimmed.includes('<Workbook')) {
      const sheets = parseSpreadsheetMLXmlToSheets(text, schema);
      return finalizeWorkbook(fileName, 'excel', sheets, warnings);
    }
    if (trimmed.toLowerCase().includes('<table')) {
      const matrix = parseHtmlTableToMatrix(text);
      const parsed = buildParsedSheetFromMatrix('Hoja 1', matrix, schema);
      return finalizeWorkbook(fileName, 'excel', parsed ? [parsed] : [], warnings);
    }
    const matrix = parseDelimitedTextToMatrix(text);
    const parsed = buildParsedSheetFromMatrix('Hoja 1', matrix, schema);
    return finalizeWorkbook(fileName, 'excel', parsed ? [parsed] : [], warnings);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const sheets: RawParsedSheet[] = [];
  const allSheets = workbook.worksheets;
  const hasRealDataSheet = allSheets.some(
    (ws) => normalizeLookupToken(ws.name) === 'datos a importar'
  );

  for (const ws of allSheets) {
    const normName = normalizeLookupToken(ws.name);
    if (hasRealDataSheet && TEMPLATE_HELPER_SHEETS.has(normName)) {
      continue;
    }
    if (normName === 'instrucciones' || normName === 'catalogos institucionales') {
      continue;
    }
    const matrix: string[][] = [];
    ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      while (matrix.length < rowNumber - 1) {
        matrix.push([]);
      }
      const values: string[] = [];
      const colCount = Math.max(row.cellCount, ws.columnCount || 0);
      for (let c = 1; c <= colCount; c++) {
        values.push(extractExcelCellText(row.getCell(c).value));
      }
      matrix.push(values);
    });
    const parsed = buildParsedSheetFromMatrix(ws.name, matrix, schema);
    if (parsed) {
      sheets.push(parsed);
    }
  }

  if (sheets.length === 0) {
    throw new Error(
      'No se encontraron filas con datos válidos en las hojas del archivo Excel.'
    );
  }

  return finalizeWorkbook(fileName, 'excel', sheets, warnings);
}

export function parseCsvBufferToWorkbook(
  buffer: ArrayBuffer,
  fileName: string,
  moduleId: BulkImportModuleId
): ParsedWorkbook {
  const schema = BULK_IMPORT_SCHEMAS[moduleId];
  const text = decodeTextBuffer(buffer);
  const matrix = parseDelimitedTextToMatrix(text);
  const sheet = buildParsedSheetFromMatrix('CSV', matrix, schema);
  if (!sheet) {
    throw new Error('El archivo CSV no contiene encabezados ni filas válidas.');
  }
  return finalizeWorkbook(fileName, 'csv', [sheet], []);
}

function parseFlexiblePlainTextToMatrix(cleanText: string): string[][] {
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  // 1. Check standard CSV/TSV delimiters first (, ; \t |)
  const hasStandardDelimiter = lines.some((l) => /[\t;|,]/.test(l));
  if (hasStandardDelimiter) {
    const delim = cleanText.includes('\t') ? '\t' : detectCsvDelimiter(cleanText);
    const matrix = parseDelimitedTextToMatrix(cleanText, delim);
    if (matrix.some((r) => r.length > 1 || r.some(Boolean))) {
      return matrix;
    }
  }

  // 2. Check Key-Value block lists (e.g. "Nombre: Juan\nDNI: 40111222\n\nNombre: Ana\nDNI: 41222333")
  const kvBlocks = cleanText
    .split(/\r?\n\s*\r?\n/)
    .map((b) =>
      b
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
    )
    .filter((b) => b.length > 0);
  const kvLinesCount = lines.filter((l) => /^[^:\n]{2,38}:\s+\S/.test(l)).length;
  if (kvLinesCount >= 2 && kvLinesCount >= Math.ceil(lines.length * 0.6)) {
    const headers: string[] = [];
    const headerSet = new Set<string>();
    const records: Array<Record<string, string>> = [];
    let current: Record<string, string> = {};

    const pushCurrent = () => {
      if (Object.keys(current).length > 0) {
        records.push(current);
        current = {};
      }
    };

    if (kvBlocks.length > 1) {
      for (const block of kvBlocks) {
        const rec: Record<string, string> = {};
        for (const line of block) {
          const m = line.match(/^([^:\n]{2,38}):\s*(.+)$/);
          if (!m) continue;
          const k = m[1].trim();
          const v = m[2].trim();
          if (!headerSet.has(k)) {
            headerSet.add(k);
            headers.push(k);
          }
          rec[k] = v;
        }
        if (Object.keys(rec).length > 0) records.push(rec);
      }
    } else {
      for (const line of lines) {
        const m = line.match(/^([^:\n]{2,38}):\s*(.+)$/);
        if (!m) continue;
        const k = m[1].trim();
        const v = m[2].trim();
        if (k in current) {
          pushCurrent();
        }
        if (!headerSet.has(k)) {
          headerSet.add(k);
          headers.push(k);
        }
        current[k] = v;
      }
      pushCurrent();
    }

    if (records.length > 0 && headers.length > 0) {
      return [
        headers,
        ...records.map((r) => headers.map((h) => r[h] || '')),
      ];
    }
  }

  // 3. Check 2+ spaces aligned columns (copied from PDFs or terminal tables)
  const multiSpaceCounts = lines.map((l) => l.split(/\s{2,}/).filter(Boolean).length);
  if (multiSpaceCounts.some((c) => c >= 2)) {
    return lines.map((l) => l.split(/\s{2,}/).map((c) => c.trim()));
  }

  // 4. Check dash-delimited columns ("Juan Perez - 45123456 - Futbol")
  const dashCounts = lines.map((l) => l.split(/\s+[-–—]\s+/).filter(Boolean).length);
  if (dashCounts.filter((c) => c >= 2).length >= Math.ceil(lines.length * 0.5)) {
    return lines.map((l) => l.split(/\s+[-–—]\s+/).map((c) => c.trim()));
  }

  // 5. Fallback: plain list of lines (strip bullet/numbering prefixes like "1. " or "- ")
  return lines.map((line) => [
    line.replace(/^\s*(?:\d{1,4}[.)]\s+|[-•*▪◦]\s+)/, '').trim(),
  ]);
}

export function parsePastedTextToWorkbook(
  rawText: string,
  moduleId: BulkImportModuleId,
  htmlText?: string
): ParsedWorkbook {
  const schema = BULK_IMPORT_SCHEMAS[moduleId];
  const cleanText = (rawText || '').replace(/^\uFEFF/, '').trim();
  const hasHtmlTable = Boolean(htmlText && htmlText.toLowerCase().includes('<table'));

  if (!cleanText && !hasHtmlTable) {
    throw new Error('Pegá una tabla o lista de datos para analizar.');
  }

  let htmlSheet: RawParsedSheet | null = null;
  if (hasHtmlTable && htmlText) {
    const htmlMatrix = parseHtmlTableToMatrix(htmlText);
    if (htmlMatrix.length > 0) {
      htmlSheet = buildParsedSheetFromMatrix('Datos Pegados', htmlMatrix, schema, {
        allowHeaderlessInference: true,
      });
    }
  }

  let textSheet: RawParsedSheet | null = null;
  if (cleanText) {
    const textMatrix = parseFlexiblePlainTextToMatrix(cleanText);
    if (textMatrix.length > 0) {
      textSheet = buildParsedSheetFromMatrix('Datos Pegados', textMatrix, schema, {
        allowHeaderlessInference: true,
      });
    }
  }

  let chosenSheet: RawParsedSheet | null = null;
  if (htmlSheet && textSheet) {
    const htmlCells = htmlSheet.rows.length * htmlSheet.headers.length;
    const textCells = textSheet.rows.length * textSheet.headers.length;
    chosenSheet = textCells > htmlCells ? textSheet : htmlSheet;
  } else {
    chosenSheet = htmlSheet || textSheet;
  }

  if (!chosenSheet) {
    throw new Error(
      'No pudimos detectar datos válidos en el texto pegado. Verificá que contenga al menos una fila con información.'
    );
  }
  return finalizeWorkbook('Pegado directo', 'paste', [chosenSheet], []);
}

function finalizeWorkbook(
  fileName: string,
  inputMode: ParsedWorkbook['inputMode'],
  sheets: RawParsedSheet[],
  warnings: string[]
): ParsedWorkbook {
  let totalDataRows = 0;
  const trimmedSheets: RawParsedSheet[] = [];

  for (const s of sheets) {
    if (totalDataRows >= BULK_IMPORT_MAX_ROWS) {
      warnings.push(
        `Se alcanzó el límite de ${BULK_IMPORT_MAX_ROWS} filas por lote. Las hojas adicionales fueron omitidas.`
      );
      break;
    }
    const remaining = BULK_IMPORT_MAX_ROWS - totalDataRows;
    if (s.rows.length > remaining) {
      warnings.push(
        `La hoja "${s.sheetName}" fue recortada a ${remaining} filas para respetar el límite de ${BULK_IMPORT_MAX_ROWS} registros por importación.`
      );
      trimmedSheets.push({
        ...s,
        rows: s.rows.slice(0, remaining),
      });
      totalDataRows += remaining;
    } else {
      trimmedSheets.push(s);
      totalDataRows += s.rows.length;
    }
  }

  if (totalDataRows === 0) {
    throw new Error('No se detectaron filas de datos para importar.');
  }

  return {
    fileName,
    inputMode,
    sheets: trimmedSheets,
    warnings,
    totalDataRows,
  };
}

export function scoreHeaderAgainstSchema(
  header: string,
  schema: BulkImportModuleSchema
): { fieldKey: string; confidence: number } {
  const normHeader = normalizeLookupToken(header);
  if (!normHeader) return { fieldKey: '', confidence: 0 };

  let bestField = '';
  let bestScore = 0;

  for (const field of schema.fields) {
    const candidates = [field.key, field.label, ...field.synonyms];
    for (const syn of candidates) {
      const normSyn = normalizeLookupToken(syn);
      if (!normSyn) continue;

      let score = 0;
      if (normHeader === normSyn) {
        score = 1.0;
      } else if (
        normHeader.includes(normSyn) ||
        (normHeader.length >= 4 && normSyn.includes(normHeader))
      ) {
        const ratio = Math.min(normHeader.length, normSyn.length) / Math.max(normHeader.length, normSyn.length);
        score = 0.72 + ratio * 0.22;
      } else {
        const headerTokens = new Set(normHeader.split(' ').filter(Boolean));
        const synTokens = normSyn.split(' ').filter(Boolean);
        const overlap = synTokens.filter((t) => headerTokens.has(t)).length;
        if (overlap > 0) {
          score = (overlap / Math.max(headerTokens.size, synTokens.length)) * 0.82;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestField = field.key;
      }
    }
  }

  if (bestScore < 0.55) {
    return { fieldKey: '', confidence: 0 };
  }
  return { fieldKey: bestField, confidence: Number(bestScore.toFixed(2)) };
}

export function buildAutoColumnMappings(
  workbook: ParsedWorkbook,
  moduleId: BulkImportModuleId
): Record<string, ColumnMappingItem[]> {
  const schema = BULK_IMPORT_SCHEMAS[moduleId];
  const result: Record<string, ColumnMappingItem[]> = {};

  for (const sheet of workbook.sheets) {
    const assignedTargets = new Set<string>();
    const rawMatches = sheet.headers.map((header) => {
      const match = scoreHeaderAgainstSchema(header, schema);
      const sampleValues = sheet.rows
        .slice(0, 3)
        .map((r) => r.cells[header] || '')
        .filter(Boolean);
      return {
        sheetName: sheet.sheetName,
        sourceColumn: header,
        candidateKey: match.fieldKey,
        confidence: match.confidence,
        sampleValues,
      };
    });

    // Assign highest confidence matches first so duplicate columns don't steal better matches
    const ordered = [...rawMatches].sort((a, b) => b.confidence - a.confidence);
    const finalByHeader = new Map<string, ColumnMappingItem>();
    for (const item of ordered) {
      let targetKey = item.candidateKey;
      if (targetKey && assignedTargets.has(targetKey)) {
        targetKey = '';
      }
      if (targetKey) {
        assignedTargets.add(targetKey);
      }
      finalByHeader.set(item.sourceColumn, {
        sheetName: item.sheetName,
        sourceColumn: item.sourceColumn,
        targetFieldKey: targetKey,
        confidence: targetKey ? item.confidence : 0,
        sampleValues: item.sampleValues,
      });
    }

    result[sheet.sheetName] = sheet.headers.map(
      (h) => finalByHeader.get(h)!
    );
  }

  return result;
}

export function normalizeValueByFieldDef(
  rawValue: string,
  field: BulkImportFieldDef
): { value: string; warning?: string } {
  const clean = sanitizeImportedCellText(rawValue, 400);
  if (!clean) return { value: '' };

  switch (field.type) {
    case 'dni': {
      const digits = normalizeDniDigits(clean);
      if (!digits || digits.length < 6) {
        return {
          value: digits || clean,
          warning: `El DNI "${clean}" tiene un formato inusual o incompleto.`,
        };
      }
      return { value: digits };
    }
    case 'date': {
      const iso = normalizeDateToISO(clean);
      if (!iso) {
        return {
          value: clean,
          warning: `Fecha "${clean}" no reconocida. Usá DD/MM/AAAA o AAAA-MM-DD.`,
        };
      }
      return { value: iso };
    }
    case 'email': {
      const em = normalizeEmailValue(clean);
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        return { value: em, warning: `Email "${clean}" con formato inválido.` };
      }
      return { value: em };
    }
    case 'phone': {
      return { value: normalizePhoneValue(clean) };
    }
    case 'number': {
      const normalizedNum = clean.replace(/[^0-9,.-]/g, '').replace(',', '.');
      const parsed = Number(normalizedNum);
      if (!Number.isFinite(parsed)) {
        return { value: clean, warning: `Valor numérico "${clean}" inválido.` };
      }
      return { value: String(parsed) };
    }
    case 'boolean': {
      const norm = normalizeLookupToken(clean);
      if (['si', 'yes', 'true', '1', 'verdadero', 'activo'].includes(norm)) {
        return { value: 'Sí' };
      }
      if (['no', 'false', '0', 'falso', 'inactivo'].includes(norm)) {
        return { value: 'No' };
      }
      return { value: clean };
    }
    case 'enum': {
      return { value: normalizeEnumValue(clean, field.enumValues || []) };
    }
    default:
      return { value: clean };
  }
}

function normalizeEnumValue(raw: string, enumValues: string[]): string {
  if (enumValues.length === 0) return raw;
  const norm = normalizeLookupToken(raw);

  // Special attendance shorthand normalization
  if (enumValues.includes('P') && enumValues.includes('A')) {
    if (norm === 'p' || norm.startsWith('pres')) return 'P';
    if (norm === 'a' || norm.startsWith('aus') || norm === 'falta') return 'A';
    if (norm === 't' || norm.startsWith('tar') || norm.startsWith('dem')) return 'T';
    if (norm === 'j' || norm.startsWith('jus')) return 'J';
  }

  for (const opt of enumValues) {
    if (normalizeLookupToken(opt) === norm) return opt;
  }
  for (const opt of enumValues) {
    if (normalizeLookupToken(opt).includes(norm) || norm.includes(normalizeLookupToken(opt))) {
      return opt;
    }
  }
  return raw;
}
