import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {
  buildAutoColumnMappings,
  parseCsvBufferToWorkbook,
  parseExcelBufferToWorkbook,
  parsePastedTextToWorkbook,
} from '../intelligentParser';
import { analyzeAndClassifyWorkbook } from '../dedupeAndClassify';
import { resolveCatalogValue } from '../catalogMatcher';
import { BULK_IMPORT_SCHEMAS } from '../moduleSchemas';
import {
  canUserRunBulkImport,
  normalizeDateToISO,
  sanitizeExcelExportCell,
  sanitizeImportedCellText,
} from '../securitySanitizer';
import {
  generateImportResultReportBuffer,
  generateModuleTemplateBuffer,
} from '../templateAndReportExcel';
import type { BulkImportCatalogSnapshot, EquivalenceRule } from '../types';

function toArrayBuffer(raw: unknown): ArrayBuffer {
  if (raw instanceof ArrayBuffer) return raw;
  return new Uint8Array(raw as Uint8Array).slice().buffer;
}

function createMockCatalogSnapshot(): BulkImportCatalogSnapshot {
  const institutionId = 'inst_test_1';
  return {
    institutionId,
    institutionName: 'Athletic Club Test',
    branches: [
      { id: 'br_central', name: 'Sede Central', code: 'CEN', address: 'Av. Principal 100', isPrimary: true, active: true },
      { id: 'br_norte', name: 'Sede Norte', code: 'NOR', address: 'Calle Norte 220', isPrimary: false, active: true },
    ],
    disciplines: [
      {
        id: 'disc_futbol',
        institutionId,
        name: 'Fútbol',
        code: 'FUT',
        accentHex: '#10b981',
        active: true,
        updatedAtISO: '2026-01-01T00:00:00Z',
      } as unknown as BulkImportCatalogSnapshot['disciplines'][number],
      {
        id: 'disc_basquet',
        institutionId,
        name: 'Básquet',
        code: 'BAS',
        accentHex: '#f59e0b',
        active: true,
        updatedAtISO: '2026-01-01T00:00:00Z',
      } as unknown as BulkImportCatalogSnapshot['disciplines'][number],
    ],
    categories: [
      {
        id: 'cat_sub17',
        institutionId,
        disciplineId: 'disc_futbol',
        name: 'Sub-17',
        code: 'S17',
        order: 1,
        active: true,
      } as unknown as BulkImportCatalogSnapshot['categories'][number],
      {
        id: 'cat_u15',
        institutionId,
        disciplineId: 'disc_basquet',
        name: 'U15 Formativa',
        code: 'U15',
        order: 2,
        active: true,
      } as unknown as BulkImportCatalogSnapshot['categories'][number],
    ],
    groups: [
      {
        id: 'grp_a',
        name: 'Plantel A',
        categoryId: 'cat_sub17',
        categoryName: 'Sub-17',
        disciplineId: 'disc_futbol',
        disciplineName: 'Fútbol',
      },
    ],
    persons: [
      {
        id: 'per_existing_1',
        institutionId,
        ownerUid: 'usr_1',
        legajoCode: 'LEG-001',
        fullName: 'Lucas Existing',
        profileKind: 'Deportista',
        roleTag: 'Atleta/Deportista',
        primaryDiscipline: 'Fútbol',
        disciplineName: 'Fútbol',
        categoryName: 'Sub-17',
        groupName: 'Plantel A',
        sedeName: 'Sede Central',
        status: 'Activo',
        feeBadge: 'Al día',
        medicalBadge: 'Vigente',
        createdAtISO: '2026-01-01T00:00:00Z',
        updatedAtISO: '2026-01-01T00:00:00Z',
      } as unknown as BulkImportCatalogSnapshot['persons'][number],
    ],
    dossiers: {
      per_existing_1: {
        id: 'dos_1',
        personId: 'per_existing_1',
        institutionId,
        ownerUid: 'usr_1',
        isMinor: false,
        dni: '40111222',
        email: 'lucas.existing@club.org',
        phone: '+5491122334455',
        documents: [],
        updatedAtISO: '2026-01-01T00:00:00Z',
      } as unknown as BulkImportCatalogSnapshot['dossiers'][string],
    },
    familyLinks: [],
    enrollments: [],
    plans: [
      {
        id: 'plan_std',
        institutionId,
        name: 'Cuota Juvenil',
        description: 'Plan juvenil estándar',
        monthlyFee: 25000,
        enrollmentFee: 10000,
        defaultDiscountPct: 0,
        includesMedicalInsurance: true,
        active: true,
      } as unknown as BulkImportCatalogSnapshot['plans'][number],
    ],
    moduleItems: [],
    roleOptions: [
      { code: 'AX-02-001', label: 'Atleta/Deportista', baseRole: 'Atleta/Deportista' },
      { code: 'AX-02-010', label: 'Entrenador', baseRole: 'Entrenador' },
    ],
    existingAttendanceKeys: new Set<string>(),
  };
}

test('1. Dynamic multi-sheet .xlsx template generation and round-trip parsing', async () => {
  const catalogs = createMockCatalogSnapshot();
  const buffer = await generateModuleTemplateBuffer('padron_central', catalogs);
  assert.ok(buffer.byteLength > 1000, 'Generated template buffer should not be empty');

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const dataSheet = wb.getWorksheet('Datos a Importar');
  assert.ok(dataSheet, 'Datos a Importar sheet must exist');
  dataSheet.addRow([
    'Mateo Rodríguez',
    '45123456',
    '14/05/2009',
    '+5491155667788',
    'mateo@club.org',
    'Deportista',
    'Atleta/Deportista',
    'LEG-900',
    'Sede Central',
    'Habilitado',
    '31/12/2026',
    'Fútbol',
    'Sub-17',
    'Plantel A',
    'Delantero',
    '9',
    'Ana Rodríguez',
    '',
  ]);

  const populated = await wb.xlsx.writeBuffer();
  const ab = toArrayBuffer(populated);

  const parsed = await parseExcelBufferToWorkbook(ab, 'plantilla_padron.xlsx', 'padron_central');
  assert.equal(parsed.sheets.length, 1);
  assert.equal(parsed.sheets[0].sheetName, 'Datos a Importar');
  assert.equal(parsed.totalDataRows, 1);
  assert.equal(parsed.sheets[0].rows[0].cells['Nombre y Apellido *'], 'Mateo Rodríguez');
});

test('2. CSV auto-delimiter detection (semicolon) and UTF-8 BOM handling', () => {
  const csvWithBom =
    '\uFEFFNombre y Apellido;DNI;Fecha de Nacimiento;Disciplina;Categoría;Email\n' +
    'Sofía Gómez;46111222;2010-08-22;Básquet;U15 Formativa;SOFIA@CLUB.ORG\n';
  const encoded = new TextEncoder().encode(csvWithBom);
  const ab = toArrayBuffer(encoded);

  const parsed = parseCsvBufferToWorkbook(ab, 'socios.csv', 'padron_central');
  assert.equal(parsed.sheets.length, 1);
  assert.equal(parsed.totalDataRows, 1);
  assert.equal(parsed.sheets[0].rows[0].cells['Nombre y Apellido'], 'Sofía Gómez');
  assert.equal(parsed.sheets[0].rows[0].cells['Disciplina'], 'Básquet');
});

test('3. Copy & Paste TSV and HTML <table> parsing with title-row header scanning', () => {
  const tsvWithTitleRow = [
    'LISTADO OFICIAL DE JUGADORES TEMPORADA 2026\t\t\t',
    'Nombre Completo\tDocumento\tDisciplina\tCategoría',
    'Valentín Pérez\t44555666\tFútbol\tSub-17',
    'Camila Díaz\t46777888\tBásquet\tU15 Formativa',
  ].join('\n');

  const parsedTsv = parsePastedTextToWorkbook(tsvWithTitleRow, 'deportistas');
  assert.equal(parsedTsv.totalDataRows, 2);
  assert.equal(parsedTsv.sheets[0].headerRowIndex, 2);
  assert.equal(parsedTsv.sheets[0].rows[0].cells['Nombre Completo'], 'Valentín Pérez');

  const htmlTable = `
    <table>
      <tr><th>Nombre Completo</th><th>DNI</th><th>Disciplina</th></tr>
      <tr><td>Martín López</td><td>41222333</td><td>Fútbol</td></tr>
    </table>
  `;
  const parsedHtml = parsePastedTextToWorkbook('fallback', 'deportistas', htmlTable);
  assert.equal(parsedHtml.totalDataRows, 1);
  assert.equal(parsedHtml.sheets[0].rows[0].cells['DNI'], '41222333');
});

test('4. Mixed-discipline 500-row dataset classification and sheet/row provenance tracking', async () => {
  const catalogs = createMockCatalogSnapshot();
  const wb = new ExcelJS.Workbook();
  const futSheet = wb.addWorksheet('Fútbol');
  futSheet.addRow(['Nombre y Apellido', 'DNI', 'Disciplina', 'Categoría', 'Sede']);
  for (let i = 1; i <= 250; i++) {
    futSheet.addRow([
      `Jugador Fútbol ${i}`,
      String(42000000 + i),
      'Fútbol',
      'Sub-17',
      'Sede Central',
    ]);
  }
  const basSheet = wb.addWorksheet('Básquet');
  basSheet.addRow(['Nombre y Apellido', 'DNI', 'Disciplina', 'Categoría', 'Sede']);
  for (let i = 1; i <= 250; i++) {
    basSheet.addRow([
      `Jugador Básquet ${i}`,
      String(43000000 + i),
      'Básquet',
      'U15 Formativa',
      'Sede Norte',
    ]);
  }

  const buf = await wb.xlsx.writeBuffer();
  const ab = toArrayBuffer(buf);

  const parsed = await parseExcelBufferToWorkbook(ab, 'mixed_500.xlsx', 'padron_central');
  assert.equal(parsed.totalDataRows, 500);
  assert.equal(parsed.sheets.length, 2);

  const mappings = buildAutoColumnMappings(parsed, 'padron_central');
  const analysis = analyzeAndClassifyWorkbook({
    moduleId: 'padron_central',
    workbook: parsed,
    mappings,
    catalogs,
    equivalences: [],
  });

  assert.equal(analysis.rows.length, 500);
  assert.equal(analysis.summary.readyCount, 500);
  assert.equal(analysis.summary.bySheet.length, 2);
  assert.equal(analysis.rows[0].sheetName, 'Fútbol');
  assert.equal(analysis.rows[0].rowIndex, 2);
  assert.equal(analysis.rows[250].sheetName, 'Básquet');
  assert.equal(analysis.rows[250].rowIndex, 2);
});

test('5. Catalog matching, Equivalence Memory, and safe unmatched preservation', () => {
  const catalogs = createMockCatalogSnapshot();
  const schema = BULK_IMPORT_SCHEMAS.padron_central;
  const disciplineField = schema.fields.find((f) => f.key === 'primaryDiscipline')!;

  const eqRule: EquivalenceRule = {
    id: 'eq_1',
    institutionId: catalogs.institutionId,
    ownerUid: 'usr_1',
    moduleId: '*',
    targetField: 'discipline',
    sourceValueNormalized: 'baloncesto',
    sourceValueDisplay: 'Baloncesto',
    targetEntityId: 'disc_basquet',
    targetEntityLabel: 'Básquet',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  const eqMatch = resolveCatalogValue({
    rawValue: 'Baloncesto',
    field: disciplineField,
    moduleId: 'padron_central',
    catalogs,
    equivalences: [eqRule],
  });
  assert.equal(eqMatch?.status, 'equivalence');
  assert.equal(eqMatch?.resolvedId, 'disc_basquet');
  assert.equal(eqMatch?.resolvedLabel, 'Básquet');

  const unmatched = resolveCatalogValue({
    rawValue: 'Esgrima Olímpica Inexistente',
    field: disciplineField,
    moduleId: 'padron_central',
    catalogs,
    equivalences: [],
  });
  assert.equal(unmatched?.status, 'unmatched');
  assert.equal(unmatched?.resolvedId, undefined);
  assert.equal(catalogs.disciplines.length, 2, 'Catalog must NOT auto-create missing disciplines');
});

test('6. Intra-sheet, cross-sheet, and live database deduplication detection', () => {
  const catalogs = createMockCatalogSnapshot();
  const tsv = [
    'Nombre y Apellido\tDNI\tDisciplina\tCategoría',
    'Lucas Existing\t40111222\tFútbol\tSub-17',
    'Nuevo Socio\t48999000\tFútbol\tSub-17',
    'Nuevo Socio Duplicado\t48999000\tFútbol\tSub-17',
  ].join('\n');

  const parsed = parsePastedTextToWorkbook(tsv, 'padron_central');
  const mappings = buildAutoColumnMappings(parsed, 'padron_central');
  const analysis = analyzeAndClassifyWorkbook({
    moduleId: 'padron_central',
    workbook: parsed,
    mappings,
    catalogs,
    equivalences: [],
  });

  assert.equal(analysis.rows[0].duplicate?.scope, 'database');
  assert.equal(analysis.rows[0].duplicate?.matchedEntityId, 'per_existing_1');
  assert.equal(analysis.rows[1].duplicate, undefined);
  assert.equal(analysis.rows[2].duplicate?.scope, 'intra_sheet');
  assert.equal(analysis.summary.duplicateCount, 2);
});

test('7. Formula injection neutralization on import & .xlsx report export', async () => {
  const maliciousImport = sanitizeImportedCellText('=cmd|"/C calc"!A0');
  assert.ok(!maliciousImport.startsWith('='), 'Leading = trigger must be stripped on import');
  assert.equal(maliciousImport, 'cmd|"/C calc"!A0');

  const maliciousHtml = sanitizeImportedCellText('<script>alert(1)</script>Juan');
  assert.ok(!maliciousHtml.includes('<script>'), 'HTML/script tags must be stripped');

  const exportSanitized = sanitizeExcelExportCell('+SUM(A1:A2)');
  assert.equal(exportSanitized, "'+SUM(A1:A2)");

  assert.equal(normalizeDateToISO('14/05/2009'), '2009-05-14');

  const reportBuffer = await generateImportResultReportBuffer({
    jobId: 'job_test_1',
    moduleId: 'padron_central',
    moduleTitle: 'Padrón Central Unificado',
    institutionId: 'inst_test_1',
    fileName: 'test.xlsx',
    startedAtISO: '2026-12-16T10:00:00Z',
    finishedAtISO: '2026-12-16T10:00:02Z',
    totalRows: 1,
    createdCount: 0,
    updatedCount: 0,
    relationsAddedCount: 0,
    skippedCount: 0,
    rejectedCount: 1,
    status: 'completed_with_errors',
    outcomes: [
      {
        rowUid: 'r1',
        sheetName: 'Hoja 1',
        rowIndex: 2,
        displayLabel: '=MALICIOUS()',
        outcome: 'rejected',
        relationsCreated: [],
        message: '@BAD_FORMULA',
      },
    ],
  });

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(reportBuffer);
  const detalle = wb.getWorksheet('Resultados por Fila');
  assert.ok(detalle, 'Resultados por Fila sheet must exist');
  const row2 = detalle.getRow(2);
  assert.equal(String(row2.getCell(3).value), "'=MALICIOUS()");
  assert.equal(String(row2.getCell(6).value), "'@BAD_FORMULA");
});

test('8. RBAC permissions across roles for bulk import execution', () => {
  assert.equal(canUserRunBulkImport('Administrador', true, 'padron_central'), true);
  assert.equal(canUserRunBulkImport('Presidente', true, 'familias'), true);
  assert.equal(canUserRunBulkImport('Entrenador', true, 'deportistas'), true);
  assert.equal(canUserRunBulkImport('Entrenador', true, 'finanzas_cuotas'), false);
  assert.equal(canUserRunBulkImport('Fisioterapeuta', true, 'documentacion_pasaporte'), true);
  assert.equal(canUserRunBulkImport('Atleta/Deportista', false, 'padron_central'), false);
  assert.equal(canUserRunBulkImport('Usuario general', false, 'familias'), false);
});

test('9. Resilient paste parsing: headerless, single-row, lists, key-value, and HTML fallback', () => {
  // Single row without headers
  const singleRow = parsePastedTextToWorkbook(
    'Mateo Fernández\t46123456\t14/05/2009\tmateo@club.org',
    'padron_central'
  );
  assert.equal(singleRow.totalDataRows, 1);
  const singleMap = buildAutoColumnMappings(singleRow, 'padron_central');
  const fullNameCol = singleMap['Datos Pegados'].find((m) => m.targetFieldKey === 'fullName');
  const dniCol = singleMap['Datos Pegados'].find((m) => m.targetFieldKey === 'dni');
  const emailCol = singleMap['Datos Pegados'].find((m) => m.targetFieldKey === 'email');
  assert.ok(fullNameCol && dniCol && emailCol);

  // Two rows without headers (first row must NOT be swallowed as headers)
  const twoHeaderless = parsePastedTextToWorkbook(
    'Mateo Fernández,46123456,mateo@club.org\nSofía Gómez,47321987,sofia@club.org',
    'padron_central'
  );
  assert.equal(twoHeaderless.totalDataRows, 2);

  // Plain numbered/bulleted list of names
  const plainList = parsePastedTextToWorkbook(
    '1. Juan Pérez\n2. María López\n- Lucas Díaz',
    'deportistas'
  );
  assert.equal(plainList.totalDataRows, 3);
  assert.equal(plainList.sheets[0].rows[0].cells[plainList.sheets[0].headers[0]], 'Juan Pérez');

  // Key-value blocks
  const kvBlocks = parsePastedTextToWorkbook(
    'Nombre: Ana Torres\nDNI: 44111222\n\nNombre: Bruno Silva\nDNI: 45222333',
    'padron_central'
  );
  assert.equal(kvBlocks.totalDataRows, 2);
  assert.equal(kvBlocks.sheets[0].rows[1].cells['Nombre'], 'Bruno Silva');

  // Dash-separated rows + stale empty HTML fallback
  const dashWithBadHtml = parsePastedTextToWorkbook(
    'Martín Acuña - 41888999 - Fútbol\nLuciana Vega - 42777666 - Básquet',
    'deportistas',
    '<table><tr><td></td></tr></table>'
  );
  assert.equal(dashWithBadHtml.totalDataRows, 2);
  assert.equal(dashWithBadHtml.sheets[0].headers.length, 3);
});

