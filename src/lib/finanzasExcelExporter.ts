import ExcelJS from 'exceljs';
import {
  FinanzasStoreState,
  PaymentMethodAR,
} from './finanzasUtils';
import { ModuleItem } from '../types/sportpro';

export type AccountNature = 'Deudora' | 'Acreedora';
export type AccountGroup = 'Activo' | 'Pasivo' | 'Patrimonio Neto' | 'Ingresos' | 'Egresos';

export interface ChartAccountDef {
  code: string;
  name: string;
  group: AccountGroup;
  subGroup: string;
  nature: AccountNature;
}

export interface AccountingJournalLine {
  entryNo: number;
  dateISO: string;
  receiptCode: string;
  origin: 'Apertura' | 'Tesorería' | 'POS Cantina' | 'POS Tienda' | 'Orden de Compra' | 'Devengamiento Mora';
  accountCode: string;
  accountName: string;
  concept: string;
  paymentMethod: string;
  status: string;
  debit: number;
  credit: number;
}

export interface FinanzasExcelExportParams {
  institutionName: string;
  currency?: string;
  moduleId: string;
  moduleTitle?: string;
  preparedBy?: string;
  store: FinanzasStoreState;
  syncedRecords?: ModuleItem[];
}

export const SPORTPRO_CHART_OF_ACCOUNTS: ChartAccountDef[] = [
  { code: '1.1.01', name: 'Caja General (Efectivo)', group: 'Activo', subGroup: 'Activo Corriente · Disponibilidades', nature: 'Deudora' },
  { code: '1.1.02', name: 'Bancos y Cuentas Corrientes', group: 'Activo', subGroup: 'Activo Corriente · Disponibilidades', nature: 'Deudora' },
  { code: '1.1.03', name: 'Billeteras Virtuales (MercadoPago QR)', group: 'Activo', subGroup: 'Activo Corriente · Disponibilidades', nature: 'Deudora' },
  { code: '1.1.04', name: 'Tarjetas y Valores a Depositar', group: 'Activo', subGroup: 'Activo Corriente · Disponibilidades', nature: 'Deudora' },
  { code: '1.1.05', name: 'Créditos por Cuotas Sociales y Deudores', group: 'Activo', subGroup: 'Activo Corriente · Créditos', nature: 'Deudora' },
  { code: '1.1.06', name: 'Bienes de Cambio (Stock Cantina y Tienda)', group: 'Activo', subGroup: 'Activo Corriente · Inventarios', nature: 'Deudora' },
  { code: '2.1.01', name: 'Proveedores y Cuentas por Pagar', group: 'Pasivo', subGroup: 'Pasivo Corriente · Deudas Comerciales', nature: 'Acreedora' },
  { code: '2.1.02', name: 'Provisiones y Compromisos Operativos', group: 'Pasivo', subGroup: 'Pasivo Corriente · Provisiones', nature: 'Acreedora' },
  { code: '3.1.01', name: 'Fondo Social / Patrimonio Neto Institucional', group: 'Patrimonio Neto', subGroup: 'Capital Social y Reservas', nature: 'Acreedora' },
  { code: '4.1.01', name: 'Ingresos por Cuotas Sociales y Aranceles', group: 'Ingresos', subGroup: 'Ingresos Ordinarios', nature: 'Acreedora' },
  { code: '4.1.02', name: 'Ingresos por Patrocinios y Sponsors', group: 'Ingresos', subGroup: 'Ingresos Comerciales', nature: 'Acreedora' },
  { code: '4.1.03', name: 'Ingresos por Bufet y Cantina POS', group: 'Ingresos', subGroup: 'Ingresos Comerciales', nature: 'Acreedora' },
  { code: '4.1.04', name: 'Ingresos por Tienda Oficial y Ticketing', group: 'Ingresos', subGroup: 'Ingresos Comerciales', nature: 'Acreedora' },
  { code: '4.1.05', name: 'Otros Ingresos, Aranceles y Convenios', group: 'Ingresos', subGroup: 'Otros Ingresos', nature: 'Acreedora' },
  { code: '5.1.01', name: 'Gastos de Mantenimiento e Infraestructura', group: 'Egresos', subGroup: 'Gastos Operativos de Sede', nature: 'Deudora' },
  { code: '5.1.02', name: 'Indumentaria y Equipamiento Deportivo', group: 'Egresos', subGroup: 'Gastos Deportivos', nature: 'Deudora' },
  { code: '5.1.03', name: 'Compras, Insumos y Proveedores', group: 'Egresos', subGroup: 'Costo de Insumos y Compras', nature: 'Deudora' },
  { code: '5.1.04', name: 'Honorarios, Staff y Cuerpo Técnico', group: 'Egresos', subGroup: 'Gastos de Personal y Servicios', nature: 'Deudora' },
  { code: '5.1.05', name: 'Becas, Bonificaciones y Subsidios', group: 'Egresos', subGroup: 'Beneficios Sociales', nature: 'Deudora' },
  { code: '5.1.06', name: 'Otros Egresos y Gastos Generales', group: 'Egresos', subGroup: 'Gastos de Administración', nature: 'Deudora' },
];

const ACCOUNT_MAP = new Map<string, ChartAccountDef>(
  SPORTPRO_CHART_OF_ACCOUNTS.map((a) => [a.code, a])
);

function getAccount(code: string): ChartAccountDef {
  return ACCOUNT_MAP.get(code) ?? SPORTPRO_CHART_OF_ACCOUNTS[0];
}

function mapPaymentMethodToAccountCode(method: PaymentMethodAR | string): string {
  if (method === 'Efectivo') return '1.1.01';
  if (method === 'Transferencia') return '1.1.02';
  if (method === 'MercadoPago QR') return '1.1.03';
  if (method === 'Tarjeta') return '1.1.04';
  return '1.1.02';
}

function mapCategoryToAccountCode(type: 'Ingreso' | 'Egreso', category: string): string {
  const c = category.toLowerCase();
  if (type === 'Ingreso') {
    if (c.includes('cuota') || c.includes('arancel') || c.includes('socio')) return '4.1.01';
    if (c.includes('sponsor') || c.includes('patrocin')) return '4.1.02';
    if (c.includes('bufet') || c.includes('cantina')) return '4.1.03';
    if (c.includes('tienda') || c.includes('ticket') || c.includes('entrada')) return '4.1.04';
    return '4.1.05';
  }
  if (c.includes('manten') || c.includes('obra') || c.includes('cancha') || c.includes('sede')) return '5.1.01';
  if (c.includes('indument') || c.includes('equip') || c.includes('material')) return '5.1.02';
  if (c.includes('compra') || c.includes('proveed') || c.includes('insumo')) return '5.1.03';
  if (c.includes('honor') || c.includes('sueldo') || c.includes('staff') || c.includes('arbitr')) return '5.1.04';
  if (c.includes('beca') || c.includes('subsid') || c.includes('bonif')) return '5.1.05';
  return '5.1.06';
}

/**
 * Generates strictly balanced Double-Entry Accounting Journal lines (Libro Diario)
 * from the Finance store (Opening balance, Treasury ledger, POS sales, Purchase orders, Debtors).
 */
export function buildAccountingJournalEntries(store: FinanzasStoreState): AccountingJournalLine[] {
  const lines: AccountingJournalLine[] = [];
  let entryNo = 1;
  const todayISO = new Date().toISOString().slice(0, 10);

  const pushBalancedPair = (opts: {
    dateISO: string;
    receiptCode: string;
    origin: AccountingJournalLine['origin'];
    debitCode: string;
    creditCode: string;
    concept: string;
    paymentMethod: string;
    status: string;
    amount: number;
  }) => {
    if (opts.amount <= 0) return;
    const dAcc = getAccount(opts.debitCode);
    const cAcc = getAccount(opts.creditCode);
    lines.push({
      entryNo,
      dateISO: opts.dateISO,
      receiptCode: opts.receiptCode,
      origin: opts.origin,
      accountCode: dAcc.code,
      accountName: dAcc.name,
      concept: opts.concept,
      paymentMethod: opts.paymentMethod,
      status: opts.status,
      debit: opts.amount,
      credit: 0,
    });
    lines.push({
      entryNo,
      dateISO: opts.dateISO,
      receiptCode: opts.receiptCode,
      origin: opts.origin,
      accountCode: cAcc.code,
      accountName: cAcc.name,
      concept: opts.concept,
      paymentMethod: opts.paymentMethod,
      status: opts.status,
      debit: 0,
      credit: opts.amount,
    });
    entryNo += 1;
  };

  // 1. Asiento de Apertura de Caja y Patrimonio Neto
  if (store.cashOpening > 0) {
    pushBalancedPair({
      dateISO: store.ledger[store.ledger.length - 1]?.dateISO || todayISO,
      receiptCode: 'AP-0001',
      origin: 'Apertura',
      debitCode: '1.1.01',
      creditCode: '3.1.01',
      concept: 'Asiento de apertura — Fondo de Caja Inicial Institucional',
      paymentMethod: 'Efectivo',
      status: 'Contabilizado',
      amount: store.cashOpening,
    });
  }

  // 2. Valorización inicial de Inventario POS (Bienes de Cambio vs Patrimonio)
  const inventoryVal = store.posProducts.reduce((acc, p) => acc + Math.max(0, p.stock) * Math.max(0, p.price), 0);
  if (inventoryVal > 0) {
    pushBalancedPair({
      dateISO: store.ledger[store.ledger.length - 1]?.dateISO || todayISO,
      receiptCode: 'INV-0001',
      origin: 'Apertura',
      debitCode: '1.1.06',
      creditCode: '3.1.01',
      concept: 'Inventario valorizado inicial Cantina POS y Tienda Oficial',
      paymentMethod: 'Inventario',
      status: 'Contabilizado',
      amount: inventoryVal,
    });
  }

  // 3. Movimientos del Libro de Tesorería (Ingresos & Egresos)
  const sortedLedger = [...store.ledger].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  for (const tx of sortedLedger) {
    const payAcc = mapPaymentMethodToAccountCode(tx.paymentMethod);
    const catAcc = mapCategoryToAccountCode(tx.type, tx.category);
    if (tx.type === 'Ingreso') {
      const debitCode = tx.status === 'Pendiente' ? '1.1.05' : payAcc;
      pushBalancedPair({
        dateISO: tx.dateISO,
        receiptCode: tx.receiptCode,
        origin: 'Tesorería',
        debitCode,
        creditCode: catAcc,
        concept: `${tx.category}: ${tx.concept}`,
        paymentMethod: tx.paymentMethod,
        status: tx.status,
        amount: tx.amount,
      });
    } else {
      const creditCode = tx.status === 'Pendiente' ? '2.1.01' : payAcc;
      pushBalancedPair({
        dateISO: tx.dateISO,
        receiptCode: tx.receiptCode,
        origin: 'Tesorería',
        debitCode: catAcc,
        creditCode,
        concept: `${tx.category}: ${tx.concept}`,
        paymentMethod: tx.paymentMethod,
        status: tx.status,
        amount: tx.amount,
      });
    }
  }

  // 4. Ventas POS (Cantina & Tienda)
  for (const sale of store.posSales) {
    const payAcc = mapPaymentMethodToAccountCode(sale.paymentMethod);
    const revAcc = sale.scope === 'tienda' ? '4.1.04' : '4.1.03';
    pushBalancedPair({
      dateISO: todayISO,
      receiptCode: sale.ticketCode,
      origin: sale.scope === 'tienda' ? 'POS Tienda' : 'POS Cantina',
      debitCode: payAcc,
      creditCode: revAcc,
      concept: `${sale.summary}${sale.eventLabel ? ` (${sale.eventLabel})` : ''}`,
      paymentMethod: sale.paymentMethod,
      status: 'Cobrado',
      amount: sale.total,
    });
  }

  // 5. Órdenes de Compra y Proveedores
  for (const po of store.purchaseOrders) {
    const creditCode = po.status === 'Pagada' ? '1.1.02' : '2.1.01';
    pushBalancedPair({
      dateISO: po.dateISO,
      receiptCode: po.code,
      origin: 'Orden de Compra',
      debitCode: '5.1.03',
      creditCode,
      concept: `${po.supplierName} — ${po.concept} (${po.costCenter})`,
      paymentMethod: po.status === 'Pagada' ? 'Transferencia' : 'Cuenta Corriente',
      status: po.status,
      amount: po.amount,
    });
  }

  // 6. Devengamiento de Cuotas en Mora (Créditos por Cobrar)
  for (const deb of store.debtors) {
    if (deb.status === 'Mora' && deb.amount > 0) {
      pushBalancedPair({
        dateISO: todayISO,
        receiptCode: `MORA-${deb.dni.slice(-4)}`,
        origin: 'Devengamiento Mora',
        debitCode: '1.1.05',
        creditCode: '4.1.01',
        concept: `Crédito devengado socio ${deb.member} (${deb.plan}, ${deb.daysLate}d atraso)`,
        paymentMethod: 'A Cobrar',
        status: 'Mora',
        amount: deb.amount,
      });
    }
  }

  return lines;
}

// ---------------------------------------------------------------------------
// ExcelJS Styling & Layout Helpers
// ---------------------------------------------------------------------------
const PALETTE = {
  obsidian: 'FF0F172A',
  slateDark: 'FF1E293B',
  crimson: 'FFC83246',
  crimsonSoft: 'FFFEE2E2',
  emeraldDark: 'FF065F46',
  emeraldSoft: 'FFD1FAE5',
  amberDark: 'FF92400E',
  amberSoft: 'FFFEF3C7',
  blueDark: 'FF1E40AF',
  blueSoft: 'FFDBEAFE',
  zebra: 'FFF8FAFC',
  border: 'FFCBD5E1',
  borderDark: 'FF334155',
  mutedText: 'FF64748B',
  white: 'FFFFFFFF',
};

function makeCurrencyFmt(currency: string): string {
  const clean = (currency || 'ARS$').replace(/"/g, '').trim();
  return `"${clean} "#,##0.00;[Red]"-${clean} "#,##0.00;"-"`;
}

function thinBorder(color = PALETTE.border): Partial<ExcelJS.Borders> {
  return {
    top: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } },
  };
}

function totalBorder(): Partial<ExcelJS.Borders> {
  return {
    top: { style: 'medium', color: { argb: PALETTE.obsidian } },
    bottom: { style: 'double', color: { argb: PALETTE.obsidian } },
    left: { style: 'thin', color: { argb: PALETTE.border } },
    right: { style: 'thin', color: { argb: PALETTE.border } },
  };
}

function applyBannerHeader(
  ws: ExcelJS.Worksheet,
  totalCols: number,
  title: string,
  subtitle: string
): void {
  const lastCol = ws.getColumn(totalCols).letter;
  ws.mergeCells(`A1:${lastCol}1`);
  const c1 = ws.getCell('A1');
  c1.value = title;
  c1.font = { name: 'Calibri', size: 14, bold: true, color: { argb: PALETTE.white } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.obsidian } };
  c1.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 28;

  ws.mergeCells(`A2:${lastCol}2`);
  const c2 = ws.getCell('A2');
  c2.value = subtitle;
  c2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: PALETTE.white } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.crimson } };
  c2.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  ws.getRow(2).height = 20;

  ws.getRow(3).height = 8;
}

function styleTableHeaderRow(row: ExcelJS.Row, colCount: number, bgHex = PALETTE.slateDark): void {
  row.height = 26;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.white } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder(PALETTE.borderDark);
  }
}

function setColWidths(ws: ExcelJS.Worksheet, widths: number[]): void {
  widths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });
}

function triggerDownloadBlob(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a comprehensive 13-sheet Modern Accounting & Financial Excel Workbook (.xlsx).
 */
export async function exportFinanzasExcelWorkbook(
  params: FinanzasExcelExportParams
): Promise<{ filename: string; sheetsCount: number; journalLinesCount: number; buffer: ExcelJS.Buffer }> {
  const {
    institutionName,
    currency = 'ARS$',
    moduleId,
    moduleTitle = 'Administración y Finanzas',
    preparedBy = 'Tesorería SportPro',
    store,
    syncedRecords = [],
  } = params;

  const curFmt = makeCurrencyFmt(currency);
  const pctFmt = '0.0%';
  const dateTag = new Date().toISOString().slice(0, 10);
  const emittedAt = new Date().toLocaleString('es-AR');

  const wb = new ExcelJS.Workbook();
  wb.creator = `SportPro ERP · ${preparedBy}`;
  wb.lastModifiedBy = preparedBy;
  wb.created = new Date();
  wb.modified = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const journal = buildAccountingJournalEntries(store);

  // Precompute deterministic aggregates for cached formula results
  const totalIngresosTesoreria = store.ledger
    .filter((t) => t.type === 'Ingreso')
    .reduce((a, b) => a + b.amount, 0);
  const totalEgresosTesoreria = store.ledger
    .filter((t) => t.type === 'Egreso')
    .reduce((a, b) => a + b.amount, 0);
  const totalPosVentas = store.posSales.reduce((a, b) => a + b.total, 0);
  const totalDebtMora = store.debtors.filter((d) => d.status === 'Mora').reduce((a, b) => a + b.amount, 0);
  const inventoryVal = store.posProducts.reduce((acc, p) => acc + Math.max(0, p.stock) * Math.max(0, p.price), 0);
  const totalJournalDebit = journal.reduce((a, b) => a + b.debit, 0);
  const totalJournalCredit = journal.reduce((a, b) => a + b.credit, 0);

  // Create sheets in logical executive -> accounting -> operational order
  const wsSummary = wb.addWorksheet('Resumen_Ejecutivo', {
    properties: { tabColor: { argb: PALETTE.crimson } },
    views: [{ showGridLines: true }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
  });
  const wsCoA = wb.addWorksheet('Plan_de_Cuentas', {
    properties: { tabColor: { argb: PALETTE.slateDark } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsJournal = wb.addWorksheet('Libro_Diario', {
    properties: { tabColor: { argb: PALETTE.emeraldDark } },
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const wsLedger = wb.addWorksheet('Libro_Mayor', {
    properties: { tabColor: { argb: PALETTE.blueDark } },
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const wsTrial = wb.addWorksheet('Sumas_y_Saldos', {
    properties: { tabColor: { argb: 'FF6D28D9' } },
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const wsPnl = wb.addWorksheet('Estado_Resultados', {
    properties: { tabColor: { argb: 'FF059669' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsCashFlow = wb.addWorksheet('Flujo_de_Caja', {
    properties: { tabColor: { argb: 'FF0284C7' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsTreasury = wb.addWorksheet('Tesoreria_Movs', {
    properties: { tabColor: { argb: 'FF0EA5E9' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsBudgets = wb.addWorksheet('Presupuestos', {
    properties: { tabColor: { argb: 'FFD97706' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsCashShifts = wb.addWorksheet('Arqueo_Caja', {
    properties: { tabColor: { argb: 'FF0D9488' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsDebtors = wb.addWorksheet('Morosidad_y_Becas', {
    properties: { tabColor: { argb: 'FFDC2626' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsCommerce = wb.addWorksheet('Compras_POS_Sponsors', {
    properties: { tabColor: { argb: 'FF4F46E5' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  const wsGovernance = wb.addWorksheet('Gobernanza_Actas', {
    properties: { tabColor: { argb: 'FF475569' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  // =========================================================================
  // SHEET 3: LIBRO_DIARIO (Built early so row bounds are known for formulas!)
  // =========================================================================
  const jCols = 12;
  applyBannerHeader(
    wsJournal,
    jCols,
    `${institutionName.toUpperCase()} — LIBRO DIARIO GENERAL DE CONTABILIDAD`,
    `Sistema de Partida Doble · Moneda: ${currency} · Emitido: ${emittedAt}`
  );
  const jHead = wsJournal.getRow(4);
  jHead.values = [
    'N° Asiento',
    'Fecha',
    'Comprobante',
    'Origen',
    'Cód. Cuenta',
    'Cuenta Contable',
    'Detalle / Glosa Contable',
    'Medio / Canal',
    'Estado',
    `DEBE (${currency})`,
    `HABER (${currency})`,
    'Control Asiento',
  ];
  styleTableHeaderRow(jHead, jCols, PALETTE.obsidian);
  setColWidths(wsJournal, [11, 13, 15, 18, 13, 34, 44, 17, 15, 18, 18, 16]);

  const jFirstRow = 5;
  if (journal.length === 0) {
    const r = wsJournal.getRow(jFirstRow);
    r.values = [1, dateTag, 'S/N', 'Apertura', '1.1.01', 'Caja General', 'Sin movimientos registrados', 'Efectivo', 'Contabilizado', 0, 0, 0];
  } else {
    journal.forEach((line, idx) => {
      const rIdx = jFirstRow + idx;
      const r = wsJournal.getRow(rIdx);
      r.height = 20;
      const isEvenEntry = line.entryNo % 2 === 0;
      r.values = [
        line.entryNo,
        line.dateISO,
        line.receiptCode,
        line.origin,
        line.accountCode,
        line.accountName,
        line.concept,
        line.paymentMethod,
        line.status,
        line.debit,
        line.credit,
        { formula: `J${rIdx}-K${rIdx}`, result: line.debit - line.credit },
      ];
      for (let c = 1; c <= jCols; c++) {
        const cell = r.getCell(c);
        cell.border = thinBorder();
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEvenEntry ? PALETTE.zebra : PALETTE.white },
        };
        cell.font = { name: 'Calibri', size: 10, color: { argb: PALETTE.obsidian } };
        if (c === 1 || c === 2 || c === 3 || c === 5 || c === 9) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else if (c >= 10) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = curFmt;
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
      }
      if (line.debit > 0) {
        r.getCell(10).font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.emeraldDark } };
      }
      if (line.credit > 0) {
        r.getCell(11).font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.blueDark } };
        r.getCell(6).alignment = { horizontal: 'left', vertical: 'middle', indent: 2 };
      }
    });
  }
  const jLastRow = jFirstRow + Math.max(1, journal.length) - 1;
  const jTotalRowIdx = jLastRow + 1;
  const jTotRow = wsJournal.getRow(jTotalRowIdx);
  jTotRow.height = 24;
  jTotRow.getCell(1).value = '';
  jTotRow.getCell(6).value = 'TOTALES DEL LIBRO DIARIO (PARTIDA DOBLE)';
  jTotRow.getCell(10).value = { formula: `SUM(J${jFirstRow}:J${jLastRow})`, result: totalJournalDebit };
  jTotRow.getCell(11).value = { formula: `SUM(K${jFirstRow}:K${jLastRow})`, result: totalJournalCredit };
  jTotRow.getCell(12).value = {
    formula: `IF(ROUND(J${jTotalRowIdx}-K${jTotalRowIdx},2)=0,"BALANCEADO","DESCUADRE")`,
    result: Math.abs(totalJournalDebit - totalJournalCredit) < 0.01 ? 'BALANCEADO' : 'DESCUADRE',
  };
  for (let c = 1; c <= jCols; c++) {
    const cell = jTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = totalBorder();
    if (c === 10 || c === 11) {
      cell.numFmt = curFmt;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (c === 12) {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.emeraldSoft } };
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.emeraldDark } };
    }
  }
  wsJournal.autoFilter = { from: { row: 4, column: 1 }, to: { row: jLastRow, column: jCols } };

  // =========================================================================
  // SHEET 2: PLAN_DE_CUENTAS (Live SUMIF against Libro_Diario)
  // =========================================================================
  const coaCols = 8;
  applyBannerHeader(
    wsCoA,
    coaCols,
    `${institutionName.toUpperCase()} — PLAN DE CUENTAS CONTABLE`,
    `Estructura Rubros Patrimoniales y de Resultados (NIIF / FACPCE) · Saldos dinámicos`
  );
  const coaHead = wsCoA.getRow(4);
  coaHead.values = [
    'Código',
    'Nombre de Cuenta',
    'Rubro Principal',
    'Sub-Rubro',
    'Naturaleza',
    `Sumas DEBE (${currency})`,
    `Sumas HABER (${currency})`,
    `Saldo Neto (${currency})`,
  ];
  styleTableHeaderRow(coaHead, coaCols);
  setColWidths(wsCoA, [12, 40, 18, 34, 14, 19, 19, 20]);

  const coaFirst = 5;
  SPORTPRO_CHART_OF_ACCOUNTS.forEach((acc, idx) => {
    const rIdx = coaFirst + idx;
    const r = wsCoA.getRow(rIdx);
    r.height = 20;
    const accDebit = journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + b.debit, 0);
    const accCredit = journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + b.credit, 0);
    const accNet = acc.nature === 'Deudora' ? accDebit - accCredit : accCredit - accDebit;

    r.values = [
      acc.code,
      acc.name,
      acc.group,
      acc.subGroup,
      acc.nature,
      { formula: `SUMIF('Libro_Diario'!$E$${jFirstRow}:$E$${jLastRow},A${rIdx},'Libro_Diario'!$J$${jFirstRow}:$J$${jLastRow})`, result: accDebit },
      { formula: `SUMIF('Libro_Diario'!$E$${jFirstRow}:$E$${jLastRow},A${rIdx},'Libro_Diario'!$K$${jFirstRow}:$K$${jLastRow})`, result: accCredit },
      { formula: `IF(E${rIdx}="Deudora",F${rIdx}-G${rIdx},G${rIdx}-F${rIdx})`, result: accNet },
    ];
    for (let c = 1; c <= coaCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      cell.font = { name: 'Calibri', size: 10, bold: c === 1 || c === 8, color: { argb: PALETTE.obsidian } };
      if (c === 1 || c === 5) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      else if (c >= 6) {
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.numFmt = curFmt;
      } else cell.alignment = { horizontal: 'left', vertical: 'middle' };
    }
  });
  const coaLast = coaFirst + SPORTPRO_CHART_OF_ACCOUNTS.length - 1;
  wsCoA.autoFilter = { from: { row: 4, column: 1 }, to: { row: coaLast, column: coaCols } };

  // =========================================================================
  // SHEET 4: LIBRO_MAYOR (Analytical T-Accounts by Account with Running Balance)
  // =========================================================================
  const mCols = 9;
  applyBannerHeader(
    wsLedger,
    mCols,
    `${institutionName.toUpperCase()} — LIBRO MAYOR ANALÍTICO POR CUENTA`,
    `Mayores auxiliares con saldo acumulado progresivo por cuenta contable`
  );
  const mHead = wsLedger.getRow(4);
  mHead.values = [
    'Cód. Cuenta',
    'Cuenta Contable',
    'Fecha',
    'Asiento',
    'Comprobante',
    'Concepto / Referencia',
    `DEBE (${currency})`,
    `HABER (${currency})`,
    `Saldo Acumulado (${currency})`,
  ];
  styleTableHeaderRow(mHead, mCols, PALETTE.blueDark);
  setColWidths(wsLedger, [13, 34, 13, 10, 15, 44, 18, 18, 20]);

  let mRow = 5;
  for (const acc of SPORTPRO_CHART_OF_ACCOUNTS) {
    const postings = journal.filter((l) => l.accountCode === acc.code);
    if (postings.length === 0) continue;

    // Account Banner Row
    const bannerRow = wsLedger.getRow(mRow);
    bannerRow.height = 22;
    wsLedger.mergeCells(`A${mRow}:I${mRow}`);
    bannerRow.getCell(1).value = `CUENTA ${acc.code} — ${acc.name.toUpperCase()}  |  Rubro: ${acc.group}  |  Naturaleza: ${acc.nature}`;
    bannerRow.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.blueDark } };
    bannerRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.blueSoft } };
    bannerRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    bannerRow.getCell(1).border = thinBorder(PALETTE.blueDark);
    mRow += 1;

    const accFirstRow = mRow;
    let running = 0;
    postings.forEach((p, idx) => {
      const r = wsLedger.getRow(mRow);
      r.height = 19;
      running += acc.nature === 'Deudora' ? p.debit - p.credit : p.credit - p.debit;
      const balanceFormula =
        idx === 0
          ? acc.nature === 'Deudora'
            ? `G${mRow}-H${mRow}`
            : `H${mRow}-G${mRow}`
          : acc.nature === 'Deudora'
          ? `I${mRow - 1}+G${mRow}-H${mRow}`
          : `I${mRow - 1}+H${mRow}-G${mRow}`;

      r.values = [
        acc.code,
        acc.name,
        p.dateISO,
        p.entryNo,
        p.receiptCode,
        p.concept,
        p.debit,
        p.credit,
        { formula: balanceFormula, result: running },
      ];
      for (let c = 1; c <= mCols; c++) {
        const cell = r.getCell(c);
        cell.border = thinBorder();
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
        cell.font = { name: 'Calibri', size: 10, bold: c === 9, color: { argb: PALETTE.obsidian } };
        if (c === 1 || c === 3 || c === 4 || c === 5) cell.alignment = { horizontal: 'center', vertical: 'middle' };
        else if (c >= 7) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = curFmt;
        } else cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }
      mRow += 1;
    });
    const accLastRow = mRow - 1;
    const sumD = postings.reduce((a, b) => a + b.debit, 0);
    const sumH = postings.reduce((a, b) => a + b.credit, 0);

    // Subtotal row for this T-Account
    const subRow = wsLedger.getRow(mRow);
    subRow.height = 21;
    subRow.getCell(2).value = `Subtotal Cuenta ${acc.code}`;
    subRow.getCell(7).value = { formula: `SUM(G${accFirstRow}:G${accLastRow})`, result: sumD };
    subRow.getCell(8).value = { formula: `SUM(H${accFirstRow}:H${accLastRow})`, result: sumH };
    subRow.getCell(9).value = { formula: `I${accLastRow}`, result: running };
    for (let c = 1; c <= mCols; c++) {
      const cell = subRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
      cell.border = totalBorder();
      if (c >= 7) {
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.numFmt = curFmt;
      }
    }
    mRow += 2; // Blank separator row before next account
  }

  // =========================================================================
  // SHEET 5: SUMAS_Y_SALDOS (Trial Balance)
  // =========================================================================
  const tbCols = 7;
  applyBannerHeader(
    wsTrial,
    tbCols,
    `${institutionName.toUpperCase()} — BALANCE DE COMPROBACIÓN DE SUMAS Y SALDOS`,
    `Verificación aritmética de Partida Doble · Saldos Deudores vs Saldos Acreedores`
  );
  const tbHead = wsTrial.getRow(4);
  tbHead.values = [
    'Cód. Cuenta',
    'Cuenta Contable',
    'Rubro',
    `Suma DEBE (${currency})`,
    `Suma HABER (${currency})`,
    `Saldo DEUDOR (${currency})`,
    `Saldo ACREEDOR (${currency})`,
  ];
  styleTableHeaderRow(tbHead, tbCols, 'FF5B21B6');
  setColWidths(wsTrial, [13, 40, 18, 19, 19, 19, 19]);

  const tbFirst = 5;
  let sumDeudorTot = 0;
  let sumAcreedorTot = 0;
  SPORTPRO_CHART_OF_ACCOUNTS.forEach((acc, idx) => {
    const rIdx = tbFirst + idx;
    const r = wsTrial.getRow(rIdx);
    r.height = 20;
    const d = journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + b.debit, 0);
    const h = journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + b.credit, 0);
    const sd = d > h ? d - h : 0;
    const sa = h > d ? h - d : 0;
    sumDeudorTot += sd;
    sumAcreedorTot += sa;

    r.values = [
      acc.code,
      acc.name,
      acc.group,
      { formula: `'Plan_de_Cuentas'!F${coaFirst + idx}`, result: d },
      { formula: `'Plan_de_Cuentas'!G${coaFirst + idx}`, result: h },
      { formula: `IF(D${rIdx}>E${rIdx},D${rIdx}-E${rIdx},0)`, result: sd },
      { formula: `IF(E${rIdx}>D${rIdx},E${rIdx}-D${rIdx},0)`, result: sa },
    ];
    for (let c = 1; c <= tbCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      cell.font = { name: 'Calibri', size: 10, color: { argb: PALETTE.obsidian } };
      if (c === 1 || c === 3) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      else if (c >= 4) {
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.numFmt = curFmt;
      } else cell.alignment = { horizontal: 'left', vertical: 'middle' };
    }
  });
  const tbLast = tbFirst + SPORTPRO_CHART_OF_ACCOUNTS.length - 1;
  const tbTotIdx = tbLast + 1;
  const tbTotRow = wsTrial.getRow(tbTotIdx);
  tbTotRow.height = 24;
  tbTotRow.getCell(2).value = 'TOTALES DE COMPROBACIÓN';
  tbTotRow.getCell(4).value = { formula: `SUM(D${tbFirst}:D${tbLast})`, result: totalJournalDebit };
  tbTotRow.getCell(5).value = { formula: `SUM(E${tbFirst}:E${tbLast})`, result: totalJournalCredit };
  tbTotRow.getCell(6).value = { formula: `SUM(F${tbFirst}:F${tbLast})`, result: sumDeudorTot };
  tbTotRow.getCell(7).value = { formula: `SUM(G${tbFirst}:G${tbLast})`, result: sumAcreedorTot };
  for (let c = 1; c <= tbCols; c++) {
    const cell = tbTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = totalBorder();
    if (c >= 4) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
      cell.numFmt = curFmt;
    }
  }
  wsTrial.autoFilter = { from: { row: 4, column: 1 }, to: { row: tbLast, column: tbCols } };

  // =========================================================================
  // SHEET 6: ESTADO_RESULTADOS (P&L Statement linked to Plan_de_Cuentas)
  // =========================================================================
  const pnlCols = 5;
  applyBannerHeader(
    wsPnl,
    pnlCols,
    `${institutionName.toUpperCase()} — ESTADO DE RESULTADOS (P&L)`,
    `Ingresos devengados, egresos operativos, becas otorgadas y resultado neto`
  );
  const pnlHead = wsPnl.getRow(4);
  pnlHead.values = ['Código', 'Concepto / Cuenta de Resultado', 'Clasificación', `Importe (${currency})`, '% s/ Ingresos'];
  styleTableHeaderRow(pnlHead, pnlCols, PALETTE.emeraldDark);
  setColWidths(wsPnl, [12, 44, 22, 22, 16]);

  const incomeAccounts = SPORTPRO_CHART_OF_ACCOUNTS.filter((a) => a.group === 'Ingresos');
  const expenseAccounts = SPORTPRO_CHART_OF_ACCOUNTS.filter((a) => a.group === 'Egresos');

  let pRow = 5;
  const pnlIncFirst = pRow;
  const totalJournalIngresos = incomeAccounts.reduce(
    (sum, acc) => sum + journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + (b.credit - b.debit), 0),
    0
  );
  const totalJournalEgresos = expenseAccounts.reduce(
    (sum, acc) => sum + journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + (b.debit - b.credit), 0),
    0
  );
  const pnlIncTotIdx = pnlIncFirst + incomeAccounts.length;

  incomeAccounts.forEach((acc, idx) => {
    const coaRow = coaFirst + SPORTPRO_CHART_OF_ACCOUNTS.findIndex((a) => a.code === acc.code);
    const val = journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + (b.credit - b.debit), 0);
    const r = wsPnl.getRow(pRow);
    r.height = 20;
    r.values = [
      acc.code,
      acc.name,
      'Ingreso',
      { formula: `'Plan_de_Cuentas'!H${coaRow}`, result: val },
      { formula: `IF($D$${pnlIncTotIdx}>0,D${pRow}/$D$${pnlIncTotIdx},0)`, result: totalJournalIngresos > 0 ? val / totalJournalIngresos : 0 },
    ];
    for (let c = 1; c <= pnlCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      if (c === 4) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 5) { cell.numFmt = pctFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 1 || c === 3) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
    pRow += 1;
  });

  // Subtotal Ingresos
  const pnlIncTotRow = wsPnl.getRow(pRow);
  pnlIncTotRow.height = 23;
  pnlIncTotRow.values = [
    '',
    'TOTAL INGRESOS OPERATIVOS Y COMERCIALES',
    'Subtotal (+)',
    { formula: `SUM(D${pnlIncFirst}:D${pRow - 1})`, result: totalJournalIngresos },
    1,
  ];
  for (let c = 1; c <= pnlCols; c++) {
    const cell = pnlIncTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.emeraldSoft } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.emeraldDark } };
    cell.border = totalBorder();
    if (c === 4) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    if (c === 5) { cell.numFmt = pctFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }
  pRow += 2;

  const pnlExpFirst = pRow;
  expenseAccounts.forEach((acc, idx) => {
    const coaRow = coaFirst + SPORTPRO_CHART_OF_ACCOUNTS.findIndex((a) => a.code === acc.code);
    const val = journal.filter((l) => l.accountCode === acc.code).reduce((a, b) => a + (b.debit - b.credit), 0);
    const r = wsPnl.getRow(pRow);
    r.height = 20;
    r.values = [
      acc.code,
      acc.name,
      'Egreso',
      { formula: `'Plan_de_Cuentas'!H${coaRow}`, result: val },
      { formula: `IF($D$${pnlIncTotIdx}>0,D${pRow}/$D$${pnlIncTotIdx},0)`, result: totalJournalIngresos > 0 ? val / totalJournalIngresos : 0 },
    ];
    for (let c = 1; c <= pnlCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      if (c === 4) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 5) { cell.numFmt = pctFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 1 || c === 3) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
    pRow += 1;
  });

  const pnlExpTotIdx = pRow;
  const pnlExpTotRow = wsPnl.getRow(pRow);
  pnlExpTotRow.height = 23;
  pnlExpTotRow.values = [
    '',
    'TOTAL EGRESOS Y GASTOS OPERATIVOS',
    'Subtotal (-)',
    { formula: `SUM(D${pnlExpFirst}:D${pRow - 1})`, result: totalJournalEgresos },
    { formula: `IF(D${pnlIncTotIdx}>0,D${pnlExpTotIdx}/D${pnlIncTotIdx},0)`, result: totalJournalIngresos > 0 ? totalJournalEgresos / totalJournalIngresos : 0 },
  ];
  for (let c = 1; c <= pnlCols; c++) {
    const cell = pnlExpTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.crimsonSoft } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.crimson } };
    cell.border = totalBorder();
    if (c === 4) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    if (c === 5) { cell.numFmt = pctFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }
  pRow += 2;

  const netResultIdx = pRow;
  const netResultVal = totalJournalIngresos - totalJournalEgresos;
  const netRow = wsPnl.getRow(netResultIdx);
  netRow.height = 26;
  netRow.values = [
    'RES',
    'RESULTADO NETO DEL EJERCICIO (SUPERÁVIT / DÉFICIT)',
    netResultVal >= 0 ? 'SUPERÁVIT' : 'DÉFICIT',
    { formula: `D${pnlIncTotIdx}-D${pnlExpTotIdx}`, result: netResultVal },
    { formula: `IF(D${pnlIncTotIdx}>0,D${netResultIdx}/D${pnlIncTotIdx},0)`, result: totalJournalIngresos > 0 ? netResultVal / totalJournalIngresos : 0 },
  ];
  for (let c = 1; c <= pnlCols; c++) {
    const cell = netRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.obsidian } };
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: PALETTE.white } };
    cell.border = totalBorder();
    if (c === 4) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    if (c === 5) { cell.numFmt = pctFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    if (c === 1 || c === 3) cell.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  // =========================================================================
  // SHEET 7: FLUJO_DE_CAJA (Daily Chronological Cash Flow + Liquidity)
  // =========================================================================
  const cfCols = 7;
  applyBannerHeader(
    wsCashFlow,
    cfCols,
    `${institutionName.toUpperCase()} — FLUJO DE CAJA Y LIQUIDEZ DIARIA`,
    `Evolución cronológica de ingresos, egresos y saldo acumulado desde apertura (${currency} ${store.cashOpening.toLocaleString('es-AR')})`
  );
  const cfHead = wsCashFlow.getRow(4);
  cfHead.values = ['Fecha', 'Comprobante', 'Concepto', 'Medio de Pago', `Ingresos (${currency})`, `Egresos (${currency})`, `Saldo Acumulado (${currency})`];
  styleTableHeaderRow(cfHead, cfCols, 'FF0369A1');
  setColWidths(wsCashFlow, [13, 15, 42, 18, 19, 19, 22]);

  // Row 5 = Opening Balance
  const cfOpenRow = wsCashFlow.getRow(5);
  cfOpenRow.height = 20;
  cfOpenRow.values = [dateTag, 'AP-CAJA', 'Saldo Inicial / Apertura de Caja', 'Efectivo', store.cashOpening, 0, { formula: 'E5-F5', result: store.cashOpening }];
  for (let c = 1; c <= cfCols; c++) {
    const cell = cfOpenRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.blueSoft } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = thinBorder();
    if (c >= 5) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }

  const cfItems = [
    ...store.ledger.map((t) => ({
      dateISO: t.dateISO,
      code: t.receiptCode,
      concept: `${t.category}: ${t.concept}`,
      method: t.paymentMethod,
      inflow: t.type === 'Ingreso' ? t.amount : 0,
      outflow: t.type === 'Egreso' ? t.amount : 0,
    })),
    ...store.posSales.map((s) => ({
      dateISO: dateTag,
      code: s.ticketCode,
      concept: `POS ${s.scope}: ${s.summary}`,
      method: s.paymentMethod,
      inflow: s.total,
      outflow: 0,
    })),
  ].sort((a, b) => a.dateISO.localeCompare(b.dateISO));

  let cfRunning = store.cashOpening;
  cfItems.forEach((item, idx) => {
    const rIdx = 6 + idx;
    cfRunning += item.inflow - item.outflow;
    const r = wsCashFlow.getRow(rIdx);
    r.height = 20;
    r.values = [
      item.dateISO,
      item.code,
      item.concept,
      item.method,
      item.inflow,
      item.outflow,
      { formula: `G${rIdx - 1}+E${rIdx}-F${rIdx}`, result: cfRunning },
    ];
    for (let c = 1; c <= cfCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      if (c >= 5) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 1 || c === 2) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  });
  const cfLast = 5 + cfItems.length;
  const cfTotIdx = cfLast + 1;
  const cfTotRow = wsCashFlow.getRow(cfTotIdx);
  cfTotRow.height = 23;
  cfTotRow.getCell(3).value = 'FLUJO NETO Y LIQUIDEZ FINAL';
  cfTotRow.getCell(5).value = { formula: `SUM(E5:E${cfLast})`, result: store.cashOpening + totalIngresosTesoreria + totalPosVentas };
  cfTotRow.getCell(6).value = { formula: `SUM(F5:F${cfLast})`, result: totalEgresosTesoreria };
  cfTotRow.getCell(7).value = { formula: `G${cfLast}`, result: cfRunning };
  for (let c = 1; c <= cfCols; c++) {
    const cell = cfTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = totalBorder();
    if (c >= 5) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }

  // =========================================================================
  // SHEET 8: TESORERIA_MOVS (Raw Treasury Ledger with AutoFilter)
  // =========================================================================
  const tCols = 9;
  applyBannerHeader(wsTreasury, tCols, `${institutionName.toUpperCase()} — MOVIMIENTOS DE TESORERÍA`, `Registro detallado de comprobantes de ingresos y egresos`);
  const tHead = wsTreasury.getRow(4);
  tHead.values = ['Comprobante', 'Fecha', 'Tipo', 'Rubro', 'Concepto', 'Medio de Pago', 'Estado', `Monto (${currency})`, `Impacto Neto (${currency})`];
  styleTableHeaderRow(tHead, tCols);
  setColWidths(wsTreasury, [15, 13, 12, 22, 42, 18, 14, 18, 19]);

  const tFirst = 5;
  store.ledger.forEach((tx, idx) => {
    const rIdx = tFirst + idx;
    const r = wsTreasury.getRow(rIdx);
    r.height = 20;
    const netVal = tx.type === 'Ingreso' ? tx.amount : -tx.amount;
    r.values = [
      tx.receiptCode,
      tx.dateISO,
      tx.type,
      tx.category,
      tx.concept,
      tx.paymentMethod,
      tx.status,
      tx.amount,
      { formula: `IF(C${rIdx}="Ingreso",H${rIdx},-H${rIdx})`, result: netVal },
    ];
    for (let c = 1; c <= tCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      if (c >= 8) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c <= 3 || c === 7) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  });
  const tLast = tFirst + Math.max(1, store.ledger.length) - 1;
  wsTreasury.autoFilter = { from: { row: 4, column: 1 }, to: { row: tLast, column: tCols } };

  // =========================================================================
  // SHEET 9: PRESUPUESTOS (Budget vs Actual Variance & Traffic Light)
  // =========================================================================
  const bCols = 8;
  applyBannerHeader(wsBudgets, bCols, `${institutionName.toUpperCase()} — PRESUPUESTOS Y CONTROL DE DESVÍOS`, `Seguimiento de partidas asignadas vs ejecución real por área`);
  const bHead = wsBudgets.getRow(4);
  bHead.values = ['Área / Disciplina', 'Período', 'Responsable', `Asignado (${currency})`, `Ejecutado (${currency})`, `Disponible / Desvío`, '% Ejecución', 'Semáforo Control'];
  styleTableHeaderRow(bHead, bCols, 'FFB45309');
  setColWidths(wsBudgets, [34, 13, 22, 19, 19, 20, 14, 16]);

  const bFirst = 5;
  store.budgets.forEach((b, idx) => {
    const rIdx = bFirst + idx;
    const r = wsBudgets.getRow(rIdx);
    r.height = 20;
    const diff = b.assigned - b.spent;
    const pct = b.assigned > 0 ? b.spent / b.assigned : 0;
    const statusLbl = b.spent > b.assigned ? 'EXCEDIDO' : pct >= 0.85 ? 'ALERTA' : 'EN RANGO';
    r.values = [
      b.area,
      b.period,
      b.owner,
      b.assigned,
      b.spent,
      { formula: `D${rIdx}-E${rIdx}`, result: diff },
      { formula: `IF(D${rIdx}>0,E${rIdx}/D${rIdx},0)`, result: pct },
      { formula: `IF(E${rIdx}>D${rIdx},"EXCEDIDO",IF(G${rIdx}>=0.85,"ALERTA","EN RANGO"))`, result: statusLbl },
    ];
    for (let c = 1; c <= bCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      if (c >= 4 && c <= 6) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 7) { cell.numFmt = pctFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 8) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: statusLbl === 'EXCEDIDO' ? PALETTE.crimson : statusLbl === 'ALERTA' ? PALETTE.amberDark : PALETTE.emeraldDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusLbl === 'EXCEDIDO' ? PALETTE.crimsonSoft : statusLbl === 'ALERTA' ? PALETTE.amberSoft : PALETTE.emeraldSoft } };
      }
    }
  });
  const bLast = bFirst + Math.max(1, store.budgets.length) - 1;
  const bTotRow = wsBudgets.getRow(bLast + 1);
  bTotRow.height = 23;
  bTotRow.getCell(1).value = 'TOTAL PRESUPUESTO INSTITUCIONAL';
  bTotRow.getCell(4).value = { formula: `SUM(D${bFirst}:D${bLast})`, result: store.budgets.reduce((a, b) => a + b.assigned, 0) };
  bTotRow.getCell(5).value = { formula: `SUM(E${bFirst}:E${bLast})`, result: store.budgets.reduce((a, b) => a + b.spent, 0) };
  bTotRow.getCell(6).value = { formula: `D${bLast + 1}-E${bLast + 1}`, result: store.budgets.reduce((a, b) => a + (b.assigned - b.spent), 0) };
  bTotRow.getCell(7).value = { formula: `IF(D${bLast + 1}>0,E${bLast + 1}/D${bLast + 1},0)`, result: 0 };
  for (let c = 1; c <= bCols; c++) {
    const cell = bTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.amberSoft } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = totalBorder();
    if (c >= 4 && c <= 6) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    if (c === 7) { cell.numFmt = pctFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }

  // =========================================================================
  // SHEET 10: ARQUEO_CAJA (Shift Cash Reconciliation)
  // =========================================================================
  const aqCols = 9;
  applyBannerHeader(wsCashShifts, aqCols, `${institutionName.toUpperCase()} — ARQUEOS Y CIERRES DE CAJA`, `Control de apertura, efectivo contado, ventas digitales y diferencias por turno`);
  const aqHead = wsCashShifts.getRow(4);
  aqHead.values = ['Fecha', 'Turno', 'Responsable', `Apertura`, `Ventas Efectivo`, `Efectivo Esperado`, `Efectivo Contado`, `Diferencia`, `Ventas Digitales`];
  styleTableHeaderRow(aqHead, aqCols, 'FF0F766E');
  setColWidths(wsCashShifts, [13, 28, 22, 16, 17, 18, 18, 15, 18]);

  store.cashShiftCloses.forEach((c, idx) => {
    const rIdx = 5 + idx;
    const r = wsCashShifts.getRow(rIdx);
    r.height = 20;
    const expected = c.openingAmount + c.cashSales;
    r.values = [
      c.dateISO,
      c.shiftName,
      c.closedBy,
      c.openingAmount,
      c.cashSales,
      { formula: `D${rIdx}+E${rIdx}`, result: expected },
      c.countedCash,
      { formula: `G${rIdx}-F${rIdx}`, result: c.countedCash - expected },
      c.digitalSales,
    ];
    for (let col = 1; col <= aqCols; col++) {
      const cell = r.getCell(col);
      cell.border = thinBorder();
      if (col >= 4) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    }
  });

  // =========================================================================
  // SHEET 11: MOROSIDAD_Y_BECAS (Debtors Aging + Scholarships Impact)
  // =========================================================================
  const mbCols = 7;
  applyBannerHeader(wsDebtors, mbCols, `${institutionName.toUpperCase()} — MOROSIDAD DE SOCIOS Y BECAS`, `Cartera morosa por antigüedad y costo mensual de bonificaciones`);
  const dHead = wsDebtors.getRow(4);
  dHead.values = ['Socio / Deudor', 'DNI', 'Plan / Cuota', 'Días Atraso', 'Tramo Antigüedad', `Importe (${currency})`, 'Estado'];
  styleTableHeaderRow(dHead, mbCols, 'FFB91C1C');
  setColWidths(wsDebtors, [30, 14, 28, 13, 18, 18, 15]);

  let mbRow = 5;
  const dFirst = mbRow;
  store.debtors.forEach((d, idx) => {
    const r = wsDebtors.getRow(mbRow);
    r.height = 20;
    const tramo = d.daysLate <= 7 ? '0-7 días' : d.daysLate <= 15 ? '8-15 días' : '+15 días';
    r.values = [
      d.member,
      d.dni,
      d.plan,
      d.daysLate,
      { formula: `IF(D${mbRow}<=7,"0-7 días",IF(D${mbRow}<=15,"8-15 días","+15 días"))`, result: tramo },
      d.amount,
      d.status,
    ];
    for (let c = 1; c <= mbCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      if (c === 6) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
      else if (c === 2 || c === 4 || c === 5 || c === 7) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
    mbRow += 1;
  });
  const dLast = Math.max(dFirst, mbRow - 1);
  const dTotRow = wsDebtors.getRow(mbRow);
  dTotRow.height = 22;
  dTotRow.getCell(1).value = 'TOTAL CARTERA EN MORA ACTIVA';
  dTotRow.getCell(6).value = { formula: `SUMIF(G${dFirst}:G${dLast},"Mora",F${dFirst}:F${dLast})`, result: totalDebtMora };
  for (let c = 1; c <= mbCols; c++) {
    const cell = dTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.crimsonSoft } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = totalBorder();
    if (c === 6) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }

  mbRow += 2;
  const sHead = wsDebtors.getRow(mbRow);
  sHead.values = ['Beneficiario Beca', 'Motivo', 'Tipo Beneficio', 'Valor', 'Cuota Base', 'Subsidio Mensual', 'Cuota Neta'];
  styleTableHeaderRow(sHead, mbCols, PALETTE.slateDark);
  mbRow += 1;
  const sFirst = mbRow;
  store.scholarships.forEach((sc, idx) => {
    const r = wsDebtors.getRow(mbRow);
    r.height = 20;
    const subsidy = sc.discountType === 'Porcentaje %' ? (sc.baseFee * sc.value) / 100 : sc.value;
    const netFee = Math.max(0, sc.baseFee - subsidy);
    r.values = [
      sc.beneficiary,
      sc.reason,
      sc.discountType,
      sc.value,
      sc.baseFee,
      { formula: `IF(C${mbRow}="Porcentaje %",E${mbRow}*D${mbRow}/100,D${mbRow})`, result: subsidy },
      { formula: `MAX(0,E${mbRow}-F${mbRow})`, result: netFee },
    ];
    for (let c = 1; c <= mbCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
      if (c >= 5) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    }
    mbRow += 1;
  });
  const sLast = Math.max(sFirst, mbRow - 1);
  const sTotRow = wsDebtors.getRow(mbRow);
  sTotRow.height = 22;
  sTotRow.getCell(1).value = 'COSTO MENSUAL TOTAL EN BECAS';
  sTotRow.getCell(6).value = { formula: `SUM(F${sFirst}:F${sLast})`, result: 0 };
  sTotRow.getCell(7).value = { formula: `SUM(G${sFirst}:G${sLast})`, result: 0 };
  for (let c = 1; c <= mbCols; c++) {
    const cell = sTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = totalBorder();
    if (c >= 6) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }

  // =========================================================================
  // SHEET 12: COMPRAS_POS_SPONSORS (Purchase Orders + Sponsors + POS Stock)
  // =========================================================================
  const cpCols = 7;
  applyBannerHeader(wsCommerce, cpCols, `${institutionName.toUpperCase()} — COMPRAS, SPONSORS Y VALORIZACIÓN POS`, `Órdenes de compra, contratos comerciales e inventario cantina/tienda`);
  const poHead = wsCommerce.getRow(4);
  poHead.values = ['Código OC', 'Fecha', 'Proveedor', 'Concepto', 'Centro Costo', `Importe (${currency})`, 'Estado'];
  styleTableHeaderRow(poHead, cpCols, 'FF3730A3');
  setColWidths(wsCommerce, [16, 14, 26, 36, 20, 18, 16]);

  let cpRow = 5;
  store.purchaseOrders.forEach((po) => {
    const r = wsCommerce.getRow(cpRow);
    r.values = [po.code, po.dateISO, po.supplierName, po.concept, po.costCenter, po.amount, po.status];
    for (let c = 1; c <= cpCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      if (c === 6) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    }
    cpRow += 1;
  });

  cpRow += 1;
  const spHead = wsCommerce.getRow(cpRow);
  spHead.values = ['Sponsor / Marca', 'Categoría', 'Vigencia', `Canon Mensual`, `Valor Contrato`, 'Entregables OK', 'Estado'];
  styleTableHeaderRow(spHead, cpCols, PALETTE.slateDark);
  cpRow += 1;
  store.sponsors.forEach((sp) => {
    const done = sp.deliverables.filter((d) => d.done).length;
    const r = wsCommerce.getRow(cpRow);
    r.values = [sp.brand, sp.tier, sp.validUntilISO, sp.monthlyValue, sp.totalContractValue, `${done}/${sp.deliverables.length}`, sp.status];
    for (let c = 1; c <= cpCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      if (c === 4 || c === 5) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    }
    cpRow += 1;
  });

  cpRow += 1;
  const invHead = wsCommerce.getRow(cpRow);
  invHead.values = ['SKU', 'Producto Cantina / Tienda', 'Ámbito', 'Rubro', 'Stock Actual', `Precio Unit.`, `Valorización Stock`];
  styleTableHeaderRow(invHead, cpCols, 'FF0F766E');
  cpRow += 1;
  const invFirst = cpRow;
  store.posProducts.forEach((pr) => {
    const r = wsCommerce.getRow(cpRow);
    r.values = [
      pr.code,
      pr.name,
      pr.scope === 'cantina' ? 'Cantina POS' : 'Tienda Oficial',
      pr.category,
      pr.stock,
      pr.price,
      { formula: `E${cpRow}*F${cpRow}`, result: pr.stock * pr.price },
    ];
    for (let c = 1; c <= cpCols; c++) {
      const cell = r.getCell(c);
      cell.border = thinBorder();
      if (c >= 6) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    }
    cpRow += 1;
  });
  const invLast = Math.max(invFirst, cpRow - 1);
  const invTotRow = wsCommerce.getRow(cpRow);
  invTotRow.getCell(2).value = 'VALORIZACIÓN TOTAL DE INVENTARIO';
  invTotRow.getCell(7).value = { formula: `SUM(G${invFirst}:G${invLast})`, result: inventoryVal };
  for (let c = 1; c <= cpCols; c++) {
    const cell = invTotRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.emeraldSoft } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    cell.border = totalBorder();
    if (c === 7) { cell.numFmt = curFmt; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
  }

  // =========================================================================
  // SHEET 13: GOBERNANZA_ACTAS (Policies, Assemblies, Expedientes, Synced Docs)
  // =========================================================================
  const gCols = 6;
  applyBannerHeader(wsGovernance, gCols, `${institutionName.toUpperCase()} — GOBERNANZA, PÓLIZAS Y DOCUMENTACIÓN`, `Actas de Comisión Directiva, seguros ART/RC, expedientes y respaldos`);
  const gHead = wsGovernance.getRow(4);
  gHead.values = ['Sección', 'Código / Ref.', 'Título / Asunto', 'Entidad / Área', 'Fecha / Vencimiento', 'Estado'];
  styleTableHeaderRow(gHead, gCols);
  setColWidths(wsGovernance, [22, 16, 44, 26, 18, 16]);

  let gRow = 5;
  const pushGovRow = (vals: [string, string, string, string, string, string]) => {
    const r = wsGovernance.getRow(gRow);
    r.values = vals;
    for (let c = 1; c <= gCols; c++) {
      r.getCell(c).border = thinBorder();
    }
    gRow += 1;
  };
  store.policies.forEach((p) => pushGovRow(['Seguros y Pólizas', p.policyNumber, p.title, p.provider, p.expiryISO, p.status]));
  store.assemblies.forEach((a) => pushGovRow(['Actas Asamblea', a.code, a.topic, a.quorum, a.dateISO, a.status]));
  store.expedientes.forEach((e) => pushGovRow(['Expediente Mesa', e.code, e.subject, e.assignedArea, e.dateISO, e.status]));
  store.suiteExtras.forEach((x) => pushGovRow([x.pillar, x.metric, x.title, x.detail, dateTag, x.status]));
  syncedRecords.slice(0, 40).forEach((rec) =>
    pushGovRow(['Comprobante Sync', rec.metricValue || '-', rec.title, rec.subtitle || moduleTitle, rec.dateStr || dateTag, rec.status])
  );

  // =========================================================================
  // SHEET 1: RESUMEN_EJECUTIVO (Built last with exact cross-sheet KPI formulas)
  // =========================================================================
  const sCols = 6;
  applyBannerHeader(
    wsSummary,
    sCols,
    `${institutionName.toUpperCase()} — SUITE FINANCIERA & CONTABLE SPORTPRO`,
    `Reporte Ejecutivo Integral (${moduleTitle}) · Moneda: ${currency} · Emitido: ${emittedAt}`
  );
  setColWidths(wsSummary, [28, 22, 24, 22, 22, 28]);

  const kpiHeader = wsSummary.getRow(4);
  kpiHeader.values = ['INDICADOR FINANCIERO CLAVE', 'VALOR ACTUAL', 'BASE / REFERENCIA', 'MEDIO DE PAGO', `TOTAL (${currency})`, '% PART.'];
  styleTableHeaderRow(kpiHeader, sCols, PALETTE.slateDark);

  const paymentMethods: PaymentMethodAR[] = ['Efectivo', 'Transferencia', 'MercadoPago QR', 'Tarjeta'];
  const kpiRows: Array<{ label: string; formula: string; result: number | string; fmt: string; note: string }> = [
    {
      label: 'Ingresos Totales Contabilizados',
      formula: `'Estado_Resultados'!D${pnlIncTotIdx}`,
      result: totalJournalIngresos,
      fmt: curFmt,
      note: 'Libro Diario + POS + Mora devengada',
    },
    {
      label: 'Egresos Totales Contabilizados',
      formula: `'Estado_Resultados'!D${pnlExpTotIdx}`,
      result: totalJournalEgresos,
      fmt: curFmt,
      note: 'Gastos operativos + Órdenes de Compra',
    },
    {
      label: 'Resultado Neto del Ejercicio',
      formula: `'Estado_Resultados'!D${netResultIdx}`,
      result: netResultVal,
      fmt: curFmt,
      note: 'Superávit / Déficit operativo',
    },
    {
      label: 'Margen Neto (%)',
      formula: `'Estado_Resultados'!E${netResultIdx}`,
      result: totalJournalIngresos > 0 ? netResultVal / totalJournalIngresos : 0,
      fmt: pctFmt,
      note: 'Resultado Neto / Ingresos Totales',
    },
    {
      label: 'Liquidez Final en Flujo de Caja',
      formula: `'Flujo_de_Caja'!G${cfTotIdx}`,
      result: cfRunning,
      fmt: curFmt,
      note: 'Apertura + Flujos netos acumulados',
    },
    {
      label: 'Cartera en Mora Pendiente',
      formula: `'Morosidad_y_Becas'!F${dLast + 1}`,
      result: totalDebtMora,
      fmt: curFmt,
      note: 'Cuotas vencidas por recuperar',
    },
    {
      label: 'Control Partida Doble (Libro Diario)',
      formula: `'Libro_Diario'!L${jTotalRowIdx}`,
      result: Math.abs(totalJournalDebit - totalJournalCredit) < 0.01 ? 'BALANCEADO' : 'DESCUADRE',
      fmt: '@',
      note: `${journal.length} líneas contables verificadas`,
    },
  ];

  const tIngTot = store.ledger.filter((t) => t.type === 'Ingreso').reduce((a, b) => a + b.amount, 0);
  kpiRows.forEach((k, idx) => {
    const rIdx = 5 + idx;
    const r = wsSummary.getRow(rIdx);
    r.height = 22;
    r.getCell(1).value = k.label;
    r.getCell(2).value = { formula: k.formula, result: k.result };
    r.getCell(3).value = k.note;

    r.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.obsidian } };
    r.getCell(2).font = { name: 'Calibri', size: 11, bold: true, color: { argb: PALETTE.crimson } };
    r.getCell(2).numFmt = k.fmt;
    r.getCell(2).alignment = { horizontal: k.fmt === '@' ? 'center' : 'right', vertical: 'middle' };
    r.getCell(3).font = { name: 'Calibri', size: 9, italic: true, color: { argb: PALETTE.mutedText } };

    for (let c = 1; c <= 3; c++) {
      r.getCell(c).border = thinBorder();
      r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
    }

    // Right side table: Breakdown by Payment Method (rows 5..8)
    if (idx < paymentMethods.length) {
      const pm = paymentMethods[idx];
      const pmVal = store.ledger.filter((t) => t.type === 'Ingreso' && t.paymentMethod === pm).reduce((a, b) => a + b.amount, 0);
      r.getCell(4).value = pm;
      r.getCell(5).value = {
        formula: `SUMIFS('Tesoreria_Movs'!$H$${tFirst}:$H$${tLast},'Tesoreria_Movs'!$C$${tFirst}:$C$${tLast},"Ingreso",'Tesoreria_Movs'!$F$${tFirst}:$F$${tLast},D${rIdx})`,
        result: pmVal,
      };
      r.getCell(6).value = {
        formula: `IF(SUM($E$5:$E$8)>0,E${rIdx}/SUM($E$5:$E$8),0)`,
        result: tIngTot > 0 ? pmVal / tIngTot : 0,
      };
      r.getCell(4).border = thinBorder();
      r.getCell(5).border = thinBorder();
      r.getCell(6).border = thinBorder();
      r.getCell(5).numFmt = curFmt;
      r.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
      r.getCell(6).numFmt = pctFmt;
      r.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  // Index of Sheets at bottom of Summary
  let idxRow = 14;
  const idxHead = wsSummary.getRow(idxRow);
  idxHead.values = ['HOJA CONTABLE / MÓDULO', 'CONTENIDO PRINCIPAL DEL LIBRO', '', 'NORMA / CRITERIO', 'CONTEXTO', 'ESTADO'];
  styleTableHeaderRow(idxHead, sCols, PALETTE.obsidian);
  idxRow += 1;

  const sheetIndexRows: Array<[string, string, string]> = [
    ['Plan_de_Cuentas', 'Plan de cuentas codificado (Activo, Pasivo, PN, Ingresos, Egresos) con saldos vivos', 'Partida Doble'],
    ['Libro_Diario', 'Asientos contables cronológicos balanceados Debe = Haber con control automático', 'Contabilidad General'],
    ['Libro_Mayor', 'Mayores auxiliares T por cada cuenta con saldo acumulado progresivo', 'Análisis de Cuentas'],
    ['Sumas_y_Saldos', 'Balance de comprobación de sumas Debe/Haber y saldos Deudores/Acreedores', 'Auditoría Contable'],
    ['Estado_Resultados', 'Estado de Resultados (P&L) desglosado con márgenes sobre ingresos', 'Gestión Económica'],
    ['Flujo_de_Caja', 'Cash flow cronológico desde apertura hasta liquidez final', 'Tesorería'],
    ['Tesoreria_Movs', 'Detalle operativo de comprobantes, medios de pago y filtros', 'Tesorería'],
    ['Presupuestos', 'Presupuesto asignado vs ejecutado real con semáforo de desvíos', 'Control Presupuestario'],
    ['Arqueo_Caja', 'Cierres de caja por turno, ventas efectivo/digital y diferencias', 'Control de Caja'],
    ['Morosidad_y_Becas', 'Antigüedad de deuda de socios y cálculo mensual de becas', 'Cobranzas'],
    ['Compras_POS_Sponsors', 'Órdenes de compra, contratos de sponsors y valorización de stock POS', 'Comercial y Compras'],
    ['Gobernanza_Actas', 'Seguros ART/RC, actas de comisión directiva, expedientes y respaldos', 'Gobierno Institucional'],
  ];
  sheetIndexRows.forEach(([sh, desc, norm], i) => {
    const r = wsSummary.getRow(idxRow);
    r.height = 19;
    wsSummary.mergeCells(`B${idxRow}:C${idxRow}`);
    r.getCell(1).value = sh;
    r.getCell(2).value = desc;
    r.getCell(4).value = norm;
    r.getCell(5).value = moduleId;
    r.getCell(6).value = 'Sincronizado';
    r.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.blueDark } };
    r.getCell(6).font = { name: 'Calibri', size: 10, bold: true, color: { argb: PALETTE.emeraldDark } };
    for (let c = 1; c <= sCols; c++) {
      r.getCell(c).border = thinBorder();
      r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i % 2 === 0 ? PALETTE.white : PALETTE.zebra } };
    }
    idxRow += 1;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const safeInst = institutionName.toLowerCase().replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'club';
  const filename = `sportpro_contabilidad_${safeInst}_${dateTag}.xlsx`;
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownloadBlob(blob, filename);

  return {
    filename,
    sheetsCount: wb.worksheets.length,
    journalLinesCount: journal.length,
    buffer,
  };
}
