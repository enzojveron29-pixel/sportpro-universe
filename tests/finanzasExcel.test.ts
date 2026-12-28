import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { buildSeedFinanzasStore } from '../src/lib/finanzasUtils';
import {
  SPORTPRO_CHART_OF_ACCOUNTS,
  buildAccountingJournalEntries,
  exportFinanzasExcelWorkbook,
} from '../src/lib/finanzasExcelExporter';

async function runTests() {
  const store = buildSeedFinanzasStore('club_test');

  // 1. Double-entry journal generation & balance checks
  const journal = buildAccountingJournalEntries(store);
  assert.ok(journal.length >= 16, 'Expected at least 16 double-entry journal lines');

  const totalDebit = journal.reduce((a, b) => a + b.debit, 0);
  const totalCredit = journal.reduce((a, b) => a + b.credit, 0);
  assert.equal(totalDebit, totalCredit, 'Total Debe must equal Total Haber');

  // Verify every single asiento balances individually
  const byEntry = new Map<number, { d: number; c: number }>();
  for (const line of journal) {
    const curr = byEntry.get(line.entryNo) ?? { d: 0, c: 0 };
    curr.d += line.debit;
    curr.c += line.credit;
    byEntry.set(line.entryNo, curr);
    assert.ok(
      SPORTPRO_CHART_OF_ACCOUNTS.some((a) => a.code === line.accountCode),
      `Account code ${line.accountCode} must exist in Chart of Accounts`
    );
  }
  byEntry.forEach((totals, entryNo) => {
    assert.equal(totals.d, totals.c, `Asiento ${entryNo} must be balanced`);
  });

  // 2. Full ExcelJS workbook generation & round-trip parsing verification
  const res = await exportFinanzasExcelWorkbook({
    institutionName: 'Club Atlético SportPro',
    currency: 'ARS$',
    moduleId: 'finanzas',
    moduleTitle: 'Finanzas',
    preparedBy: 'Tesorería Test',
    store,
  });

  assert.equal(res.sheetsCount, 13, 'Workbook must contain all 13 accounting & management sheets');
  assert.ok(res.filename.endsWith('.xlsx'), 'Filename must end with .xlsx');

  const parsedWb = new ExcelJS.Workbook();
  await parsedWb.xlsx.load(res.buffer);

  const expectedSheets = [
    'Resumen_Ejecutivo',
    'Plan_de_Cuentas',
    'Libro_Diario',
    'Libro_Mayor',
    'Sumas_y_Saldos',
    'Estado_Resultados',
    'Flujo_de_Caja',
    'Tesoreria_Movs',
    'Presupuestos',
    'Arqueo_Caja',
    'Morosidad_y_Becas',
    'Compras_POS_Sponsors',
    'Gobernanza_Actas',
  ];
  for (const name of expectedSheets) {
    assert.ok(parsedWb.getWorksheet(name), `Missing worksheet: ${name}`);
  }

  // Verify formulas exist in Libro_Diario & Sumas_y_Saldos
  const journalSheet = parsedWb.getWorksheet('Libro_Diario')!;
  const jTotCell = journalSheet.getRow(5 + journal.length).getCell(10).value as { formula?: string };
  assert.ok(jTotCell && typeof jTotCell.formula === 'string' && jTotCell.formula.startsWith('SUM('));

  const trialSheet = parsedWb.getWorksheet('Sumas_y_Saldos')!;
  const tbTotRow = trialSheet.getRow(5 + SPORTPRO_CHART_OF_ACCOUNTS.length);
  const tbDebitFormula = tbTotRow.getCell(4).value as { formula?: string };
  assert.ok(tbDebitFormula && tbDebitFormula.formula?.startsWith('SUM('));

  console.log('ALL FINANZAS EXCEL ACCOUNTING WORKBOOK ASSERTIONS PASSED');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
