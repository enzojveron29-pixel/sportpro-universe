import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Landmark,
  Plus,
  Receipt,
  Scale,
  Star,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import type {
  FinanceLedgerEntry,
  PaymentMethodAR,
  PurchaseOrderRecord,
  SupplierRecord,
} from '../../../lib/finanzasUtils';
import {
  exportInstitutionalExcel,
  exportInstitutionalTableCSV,
  exportInstitutionalTablePDF,
} from '../../../lib/institutionalAdminPure';
import type {
  AdminModuleKey,
  FinanceAccountRecord,
  InvoiceReceiptRecord,
  PaymentPlanRuleRecord,
  QuoteComparisonRecord,
  SupplierEvalRecord,
} from '../../../types/institutionalAdmin';
import type { AdminSharedProps } from './adminViewProps';

export const GroupEconomicaViews: React.FC<
  AdminSharedProps & { moduleKey: Extract<AdminModuleKey, 'm09_finanzas' | 'm10_compras_proveedores'> }
> = ({
  moduleKey,
  isDark,
  bundle,
  identity,
  saveRecord,
  removeRecord,
  finanzas,
  updateFinanzas,
  cardCls,
  subCardCls,
  inputCls,
  btnPrimaryCls,
  btnSecondaryCls,
  textPrimary,
  textMuted,
}) => {
  const { activeInstitution, logAudit, addNotification, navigateTo } = useSportPro();

  // M09 Finance state
  const [finTab, setFinTab] = useState<'resumen' | 'cajas' | 'planes' | 'comprobantes' | 'mora_becas'>('resumen');
  const [accForm, setAccForm] = useState({
    kind: 'Cuenta Bancaria' as FinanceAccountRecord['kind'],
    name: '',
    bankOrProvider: '',
    cbuOrAlias: '',
    currentBalance: 0,
    custodian: 'Tesorería',
  });
  const [txForm, setTxForm] = useState({
    type: 'Ingreso' as 'Ingreso' | 'Egreso',
    category: 'Cuotas Sociales',
    concept: '',
    paymentMethod: 'Transferencia' as PaymentMethodAR,
    amount: 0,
  });
  const [planForm, setPlanForm] = useState({
    name: '',
    discipline: 'General',
    frequency: 'Mensual' as PaymentPlanRuleRecord['frequency'],
    amountARS: 42000,
    lateFeePct: 10,
    dueDayOfMonth: 10,
    exemptionPolicy: 'Sin exención',
  });
  const [invForm, setInvForm] = useState({
    docType: 'Recibo Oficial' as InvoiceReceiptRecord['docType'],
    counterparty: '',
    taxOrDni: '',
    concept: '',
    amount: 0,
  });

  // M10 Procurement state
  const [procTab, setProcTab] = useState<'ordenes' | 'cotizaciones' | 'proveedores' | 'evaluacion'>('ordenes');
  const [supForm, setSupForm] = useState({ name: '', cuit: '', category: 'Indumentaria / Material', contact: '' });
  const [poForm, setPoForm] = useState({
    supplierName: finanzas.suppliers[0]?.name || '',
    concept: '',
    costCenter: 'Administración Central',
    amount: 0,
  });
  const [quoteForm, setQuoteForm] = useState({
    title: '',
    costCenter: 'Mantenimiento e Infraestructura',
    sup1: '',
    amt1: 0,
    days1: 5,
    sup2: '',
    amt2: 0,
    days2: 7,
    sup3: '',
    amt3: 0,
    days3: 10,
  });
  const [sevalForm, setSevalForm] = useState({
    supplierName: finanzas.suppliers[0]?.name || '',
    category: 'Equipamiento Deportivo',
    qualityScore: 9,
    timelinessScore: 9,
    priceScore: 8,
    onTimePct: 95,
    notes: '',
  });

  const totalIngresos = useMemo(
    () => finanzas.ledger.filter((t) => t.type === 'Ingreso').reduce((a, b) => a + b.amount, 0),
    [finanzas.ledger]
  );
  const totalEgresos = useMemo(
    () => finanzas.ledger.filter((t) => t.type === 'Egreso').reduce((a, b) => a + b.amount, 0),
    [finanzas.ledger]
  );
  const totalSaldoCuentas = useMemo(
    () => bundle.financeAccounts.reduce((a, b) => a + b.currentBalance, 0),
    [bundle.financeAccounts]
  );

  // ============================================================================
  // M09: ADMINISTRACIÓN FINANCIERA INTEGRAL
  // ============================================================================
  if (moduleKey === 'm09_finanzas') {
    const handleAddAccount = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!accForm.name.trim()) return;
      const item: FinanceAccountRecord = {
        id: `facc_${Date.now()}`,
        institutionId: activeInstitution.id,
        kind: accForm.kind,
        name: accForm.name.trim(),
        bankOrProvider: accForm.bankOrProvider.trim(),
        cbuOrAlias: accForm.cbuOrAlias.trim(),
        currency: activeInstitution.currency,
        currentBalance: Number(accForm.currentBalance) || 0,
        custodian: accForm.custodian.trim(),
        sedeName: activeInstitution.branches?.[0]?.name || 'Sede Central',
        status: 'Activa',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('finance_account', item.name, item.status, item, (prev) => ({
        ...prev,
        financeAccounts: [item, ...prev.financeAccounts],
      }));
      logAudit('Alta Cuenta Financiera', 'Finanzas', `Registró ${item.kind}: ${item.name}`);
      addNotification({ title: 'Cuenta Registrada', body: `Cuenta "${item.name}" registrada`, level: 'info', moduleId: 'administracion_institucional' });
      setAccForm((p) => ({ ...p, name: '', bankOrProvider: '', cbuOrAlias: '', currentBalance: 0 }));
    };

    const handleAddTx = (e: React.FormEvent) => {
      e.preventDefault();
      if (!txForm.concept.trim() || txForm.amount <= 0) return;
      const entry: FinanceLedgerEntry = {
        id: `tx_${Date.now()}`,
        dateISO: new Date().toISOString().slice(0, 10),
        type: txForm.type,
        category: txForm.category,
        concept: txForm.concept.trim(),
        paymentMethod: txForm.paymentMethod,
        amount: Number(txForm.amount),
        status: txForm.type === 'Ingreso' ? 'Cobrado' : 'Pagado',
        receiptCode: `COMP-${String(finanzas.ledger.length + 1).padStart(4, '0')}`,
      };
      updateFinanzas((prev) => ({ ...prev, ledger: [entry, ...prev.ledger] }));
      logAudit('Movimiento Tesorería', 'Finanzas', `${entry.type} ${activeInstitution.currency} ${entry.amount}: ${entry.concept}`);
      addNotification({ title: 'Movimiento Registrado', body: `${entry.type} registrado (${entry.receiptCode})`, level: 'info', moduleId: 'administracion_institucional' });
      setTxForm((p) => ({ ...p, concept: '', amount: 0 }));
    };

    const handleAddPlan = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!planForm.name.trim()) return;
      const item: PaymentPlanRuleRecord = {
        id: `pplan_${Date.now()}`,
        institutionId: activeInstitution.id,
        name: planForm.name.trim(),
        discipline: planForm.discipline,
        frequency: planForm.frequency,
        amountARS: Number(planForm.amountARS) || 0,
        lateFeePct: Number(planForm.lateFeePct) || 0,
        dueDayOfMonth: Number(planForm.dueDayOfMonth) || 10,
        exemptionPolicy: planForm.exemptionPolicy,
        status: 'Vigente',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('payment_plan', item.name, item.status, item, (prev) => ({
        ...prev,
        paymentPlans: [item, ...prev.paymentPlans],
      }));
      addNotification({ title: 'Plan Creado', body: `Plan / arancel "${item.name}" creado`, level: 'info', moduleId: 'administracion_institucional' });
      setPlanForm((p) => ({ ...p, name: '' }));
    };

    const handleIssueInvoice = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!invForm.counterparty.trim() || invForm.amount <= 0) return;
      const item: InvoiceReceiptRecord = {
        id: `inv_${Date.now()}`,
        institutionId: activeInstitution.id,
        docType: invForm.docType,
        numberCode: `0001-${String(bundle.invoices.length + 1).padStart(6, '0')}`,
        dateISO: new Date().toISOString().slice(0, 10),
        counterparty: invForm.counterparty.trim(),
        taxOrDni: invForm.taxOrDni.trim() || 'S/D',
        concept: invForm.concept.trim() || 'Arancel / Cuota Institucional',
        amount: Number(invForm.amount),
        status: 'Emitido',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('invoice_receipt', `${item.docType} ${item.numberCode}`, item.status, item, (prev) => ({
        ...prev,
        invoices: [item, ...prev.invoices],
      }));
      logAudit('Comprobante Emitido', 'Finanzas', `Emitió ${item.docType} ${item.numberCode} a ${item.counterparty}`);
      addNotification({ title: 'Comprobante Emitido', body: `Comprobante ${item.numberCode} emitido`, level: 'info', moduleId: 'administracion_institucional' });
      setInvForm((p) => ({ ...p, counterparty: '', taxOrDni: '', concept: '', amount: 0 }));
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                9. Administración Financiera, Tesorería, Aranceles y Comprobantes
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Cajas, bancos, movimientos, presupuestos, cuotas, morosidad, becas, planes de pago, facturación e informes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  exportInstitutionalTablePDF({
                    institutionName: identity.legalName || activeInstitution.name,
                    title: 'Estado Financiero e Informe de Tesorería',
                    headers: ['Fecha', 'Tipo', 'Comprobante', 'Concepto', 'Medio', 'Monto'],
                    rows: finanzas.ledger.slice(0, 50).map((t) => [t.dateISO, t.type, t.receiptCode, t.concept, t.paymentMethod, t.amount]),
                    filenamePrefix: 'informe_financiero',
                  })
                }
                className={btnSecondaryCls}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF Financiero</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void exportInstitutionalExcel({
                    institutionName: identity.legalName || activeInstitution.name,
                    sheetTitle: 'Libro Diario',
                    headers: ['Fecha', 'Tipo', 'Comprobante', 'Categoría', 'Concepto', 'Monto', 'Estado'],
                    rows: finanzas.ledger.map((t) => [t.dateISO, t.type, t.receiptCode, t.category, t.concept, t.amount, t.status]),
                    filenamePrefix: 'tesoreria_institucional',
                  })
                }
                className={btnSecondaryCls}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button type="button" onClick={() => navigateTo('finanzas')} className={btnSecondaryCls}>
                <span>Tesorería Completa</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Ingresos Totales</span>
              <p className="text-lg font-bold tabular-nums text-emerald-500">
                {activeInstitution.currency} {Math.round(totalIngresos).toLocaleString('es-AR')}
              </p>
            </div>
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Egresos Totales</span>
              <p className="text-lg font-bold tabular-nums text-red-400">
                {activeInstitution.currency} {Math.round(totalEgresos).toLocaleString('es-AR')}
              </p>
            </div>
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Saldo Cuentas y Cajas</span>
              <p className={`text-lg font-bold tabular-nums ${textPrimary}`}>
                {activeInstitution.currency} {Math.round(totalSaldoCuentas).toLocaleString('es-AR')}
              </p>
            </div>
            <div className={subCardCls}>
              <span className={`text-xs ${textMuted}`}>Morosidad / Becas Activas</span>
              <p className={`text-lg font-bold tabular-nums ${textPrimary}`}>
                {finanzas.debtors.filter((d) => d.status === 'Mora').length} / {finanzas.scholarships.filter((s) => s.status === 'Activa').length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {(
              [
                ['resumen', 'Ingresos y Egresos'],
                ['cajas', 'Cajas y Bancos'],
                ['planes', 'Aranceles y Planes de Pago'],
                ['comprobantes', 'Facturación y Comprobantes'],
                ['mora_becas', 'Deudores, Becas y Presupuestos'],
              ] as const
            ).map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setFinTab(k)} className={finTab === k ? btnPrimaryCls : btnSecondaryCls}>
                {lbl}
              </button>
            ))}
          </div>

          {finTab === 'resumen' && (
            <div className="space-y-4">
              <form onSubmit={handleAddTx} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Tipo</label>
                  <select className={inputCls} value={txForm.type} onChange={(e) => setTxForm((p) => ({ ...p, type: e.target.value as 'Ingreso' | 'Egreso' }))}>
                    <option value="Ingreso">Ingreso</option>
                    <option value="Egreso">Egreso</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Concepto</label>
                  <input className={inputCls} placeholder="Ej: Cuota Marzo / Pago Servicios" value={txForm.concept} onChange={(e) => setTxForm((p) => ({ ...p, concept: e.target.value }))} required />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Medio de Pago</label>
                  <select className={inputCls} value={txForm.paymentMethod} onChange={(e) => setTxForm((p) => ({ ...p, paymentMethod: e.target.value as PaymentMethodAR }))}>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="MercadoPago QR">MercadoPago QR</option>
                    <option value="Tarjeta">Tarjeta</option>
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Importe</label>
                  <input type="number" min={1} className={inputCls} value={txForm.amount || ''} onChange={(e) => setTxForm((p) => ({ ...p, amount: Number(e.target.value) }))} required />
                </div>
                <button type="submit" className={btnPrimaryCls}>
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Asentar</span>
                </button>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-2 pr-3 font-semibold">Fecha</th>
                      <th className="py-2 pr-3 font-semibold">Comprobante</th>
                      <th className="py-2 pr-3 font-semibold">Concepto</th>
                      <th className="py-2 pr-3 font-semibold">Medio</th>
                      <th className="py-2 pr-3 font-semibold text-right">Monto</th>
                      <th className="py-2 font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                    {finanzas.ledger.slice(0, 20).map((t) => (
                      <tr key={t.id}>
                        <td className={`py-2 pr-3 tabular-nums ${textMuted}`}>{t.dateISO}</td>
                        <td className={`py-2 pr-3 font-mono ${textMuted}`}>{t.receiptCode}</td>
                        <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{t.concept}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{t.paymentMethod}</td>
                        <td className={`py-2 pr-3 text-right font-bold tabular-nums ${t.type === 'Ingreso' ? 'text-emerald-500' : 'text-red-400'}`}>
                          {t.type === 'Ingreso' ? '+' : '-'}{activeInstitution.currency} {t.amount.toLocaleString('es-AR')}
                        </td>
                        <td className="py-2 text-emerald-500 font-semibold">{t.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {finTab === 'cajas' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddAccount(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Tipo</label>
                  <select className={inputCls} value={accForm.kind} onChange={(e) => setAccForm((p) => ({ ...p, kind: e.target.value as FinanceAccountRecord['kind'] }))}>
                    <option value="Cuenta Bancaria">Cuenta Bancaria</option>
                    <option value="Caja Física">Caja Física</option>
                    <option value="Billetera Institucional">Billetera Institucional</option>
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre / Caja</label>
                  <input className={inputCls} placeholder="Banco Galicia CC / Caja Sede" value={accForm.name} onChange={(e) => setAccForm((p) => ({ ...p, name: e.target.value }))} required />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Banco / Proveedor</label>
                  <input className={inputCls} value={accForm.bankOrProvider} onChange={(e) => setAccForm((p) => ({ ...p, bankOrProvider: e.target.value }))} />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>CBU / Alias</label>
                  <input className={inputCls} value={accForm.cbuOrAlias} onChange={(e) => setAccForm((p) => ({ ...p, cbuOrAlias: e.target.value }))} />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Saldo Actual</label>
                  <input type="number" className={inputCls} value={accForm.currentBalance} onChange={(e) => setAccForm((p) => ({ ...p, currentBalance: Number(e.target.value) }))} />
                </div>
                <button type="submit" className={btnPrimaryCls}>
                  <Landmark className="w-3.5 h-3.5" />
                  <span>Agregar Cuenta</span>
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {bundle.financeAccounts.map((acc) => (
                  <div key={acc.id} className={subCardCls}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#3B7DDD]">{acc.kind}</span>
                      <button type="button" onClick={() => void removeRecord(acc.id, (p) => ({ ...p, financeAccounts: p.financeAccounts.filter((x) => x.id !== acc.id) }))} className="text-red-400">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <h4 className={`text-sm font-bold mt-1 ${textPrimary}`}>{acc.name}</h4>
                    <p className={`text-xs ${textMuted}`}>{acc.bankOrProvider} · {acc.cbuOrAlias || 'Sin alias'}</p>
                    <p className="text-base font-bold tabular-nums text-emerald-500 mt-2">
                      {acc.currency} {acc.currentBalance.toLocaleString('es-AR')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {finTab === 'planes' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddPlan(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
                <div className="md:col-span-2">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre del Plan / Cuota</label>
                  <input className={inputCls} placeholder="Cuota Social Plena / Pase Libres" value={planForm.name} onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))} required />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Frecuencia</label>
                  <select className={inputCls} value={planForm.frequency} onChange={(e) => setPlanForm((p) => ({ ...p, frequency: e.target.value as PaymentPlanRuleRecord['frequency'] }))}>
                    <option value="Mensual">Mensual</option>
                    <option value="Trimestral">Trimestral</option>
                    <option value="Anual">Anual</option>
                    <option value="Cuota Social">Cuota Social</option>
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Arancel ({activeInstitution.currency})</label>
                  <input type="number" className={inputCls} value={planForm.amountARS} onChange={(e) => setPlanForm((p) => ({ ...p, amountARS: Number(e.target.value) }))} />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Exención / Descuento</label>
                  <input className={inputCls} value={planForm.exemptionPolicy} onChange={(e) => setPlanForm((p) => ({ ...p, exemptionPolicy: e.target.value }))} />
                </div>
                <button type="submit" className={btnPrimaryCls}>Crear Plan</button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {bundle.paymentPlans.map((pl) => (
                  <div key={pl.id} className={subCardCls}>
                    <span className="text-[11px] font-bold text-[#C83246]">{pl.frequency} · Vence día {pl.dueDayOfMonth}</span>
                    <h4 className={`text-sm font-bold mt-1 ${textPrimary}`}>{pl.name}</h4>
                    <p className="text-base font-bold tabular-nums text-emerald-500 mt-1">
                      {activeInstitution.currency} {pl.amountARS.toLocaleString('es-AR')}
                    </p>
                    <p className={`text-[11px] mt-1 ${textMuted}`}>Recargo mora: {pl.lateFeePct}% · {pl.exemptionPolicy}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {finTab === 'comprobantes' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleIssueInvoice(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Tipo</label>
                  <select className={inputCls} value={invForm.docType} onChange={(e) => setInvForm((p) => ({ ...p, docType: e.target.value as InvoiceReceiptRecord['docType'] }))}>
                    <option value="Recibo Oficial">Recibo Oficial</option>
                    <option value="Factura">Factura</option>
                    <option value="Comprobante">Comprobante</option>
                    <option value="Nota de Crédito">Nota de Crédito</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Socio / Cliente / Razón Social</label>
                  <input className={inputCls} value={invForm.counterparty} onChange={(e) => setInvForm((p) => ({ ...p, counterparty: e.target.value }))} required />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Concepto</label>
                  <input className={inputCls} value={invForm.concept} onChange={(e) => setInvForm((p) => ({ ...p, concept: e.target.value }))} />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Monto</label>
                  <input type="number" min={1} className={inputCls} value={invForm.amount || ''} onChange={(e) => setInvForm((p) => ({ ...p, amount: Number(e.target.value) }))} required />
                </div>
                <button type="submit" className={btnPrimaryCls}>
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Emitir</span>
                </button>
              </form>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-2 pr-3 font-semibold">Número</th>
                      <th className="py-2 pr-3 font-semibold">Tipo</th>
                      <th className="py-2 pr-3 font-semibold">Destinatario</th>
                      <th className="py-2 pr-3 font-semibold">Concepto</th>
                      <th className="py-2 pr-3 font-semibold text-right">Importe</th>
                      <th className="py-2 font-semibold">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                    {bundle.invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className={`py-2 pr-3 font-mono ${textMuted}`}>{inv.numberCode}</td>
                        <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{inv.docType}</td>
                        <td className={`py-2 pr-3 ${textPrimary}`}>{inv.counterparty}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{inv.concept}</td>
                        <td className="py-2 pr-3 text-right font-bold tabular-nums text-emerald-500">
                          {activeInstitution.currency} {inv.amount.toLocaleString('es-AR')}
                        </td>
                        <td className={`py-2 tabular-nums ${textMuted}`}>{inv.dateISO}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {finTab === 'mora_becas' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={subCardCls}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className={`text-sm font-bold ${textPrimary}`}>Cuentas en Mora ({finanzas.debtors.filter((d) => d.status === 'Mora').length})</h4>
                  <button type="button" onClick={() => navigateTo('cuotas_planes_cobros')} className="text-xs text-[#C83246] hover:underline">Gestionar Cobros →</button>
                </div>
                <div className="space-y-2">
                  {finanzas.debtors.slice(0, 8).map((d) => (
                    <div key={d.id} className="flex items-center justify-between text-xs border-b border-white/10 pb-1.5">
                      <div>
                        <p className={`font-semibold ${textPrimary}`}>{d.member}</p>
                        <p className={textMuted}>{d.plan} · {d.daysLate} días mora</p>
                      </div>
                      <span className={`font-bold tabular-nums ${d.status === 'Mora' ? 'text-red-400' : 'text-emerald-500'}`}>
                        {activeInstitution.currency} {d.amount.toLocaleString('es-AR')}
                      </span>
                    </div>
                  ))}
                  {finanzas.debtors.length === 0 && <p className={`text-xs ${textMuted}`}>Sin morosidad registrada.</p>}
                </div>
              </div>

              <div className={subCardCls}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className={`text-sm font-bold ${textPrimary}`}>Becas y Presupuestos por Área</h4>
                  <button type="button" onClick={() => navigateTo('becas_beneficios')} className="text-xs text-[#3B7DDD] hover:underline">Abrir Becas →</button>
                </div>
                <div className="space-y-2">
                  {finanzas.budgets.map((b) => (
                    <div key={b.id} className="text-xs border-b border-white/10 pb-1.5">
                      <div className="flex justify-between">
                        <span className={`font-semibold ${textPrimary}`}>{b.area}</span>
                        <span className="tabular-nums text-emerald-500">
                          {Math.round((b.spent / Math.max(1, b.assigned)) * 100)}% ejecutado
                        </span>
                      </div>
                    </div>
                  ))}
                  {finanzas.scholarships.slice(0, 5).map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-xs">
                      <span className={textPrimary}>{s.beneficiary} ({s.reason})</span>
                      <span className="text-emerald-500 font-semibold">{s.discountType === 'Porcentaje %' ? `${s.value}%` : `${activeInstitution.currency} ${s.value}`}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // M10: COMPRAS, COMPARADOR DE COTIZACIONES Y PROVEEDORES
  // ============================================================================
  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supForm.name.trim()) return;
    const item: SupplierRecord = {
      id: `sup_${Date.now()}`,
      name: supForm.name.trim(),
      cuit: supForm.cuit.trim() || 'S/C',
      category: supForm.category,
      contact: supForm.contact.trim(),
      status: 'Activo',
    };
    updateFinanzas((prev) => ({ ...prev, suppliers: [item, ...prev.suppliers] }));
    logAudit('Alta de Proveedor', 'Compras y Proveedores', item.name);
    addNotification({ title: 'Proveedor Agregado', body: `Proveedor "${item.name}" agregado`, level: 'info', moduleId: 'administracion_institucional' });
    setSupForm({ name: '', cuit: '', category: 'Indumentaria / Material', contact: '' });
  };

  const handleAddPO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!poForm.concept.trim() || poForm.amount <= 0) return;
    const item: PurchaseOrderRecord = {
      id: `po_${Date.now()}`,
      code: `OC-${String(finanzas.purchaseOrders.length + 1).padStart(4, '0')}`,
      supplierName: poForm.supplierName || finanzas.suppliers[0]?.name || 'Proveedor General',
      concept: poForm.concept.trim(),
      costCenter: poForm.costCenter,
      dateISO: new Date().toISOString().slice(0, 10),
      amount: Number(poForm.amount),
      status: 'Solicitada',
    };
    updateFinanzas((prev) => ({ ...prev, purchaseOrders: [item, ...prev.purchaseOrders] }));
    logAudit('Orden de Compra', 'Compras', `Solicitó ${item.code}: ${item.concept}`);
    addNotification({ title: 'Orden de Compra', body: `Orden ${item.code} enviada a aprobación`, level: 'info', moduleId: 'administracion_institucional' });
    setPoForm((p) => ({ ...p, concept: '', amount: 0 }));
  };

  const advancePO = (po: PurchaseOrderRecord, nextStatus: PurchaseOrderRecord['status']) => {
    updateFinanzas((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((x) => (x.id === po.id ? { ...x, status: nextStatus } : x)),
    }));
    logAudit('Flujo Orden de Compra', 'Compras', `${po.code} → ${nextStatus}`);
    addNotification({ title: 'Orden Actualizada', body: `${po.code} actualizada a "${nextStatus}"`, level: 'info', moduleId: 'administracion_institucional' });
  };

  const handleAddQuoteComparison = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteForm.title.trim()) return;
    const quotes = [
      quoteForm.sup1 ? { supplierName: quoteForm.sup1, amount: Number(quoteForm.amt1), deliveryDays: Number(quoteForm.days1), warrantyTerms: 'Garantía oficial', score: 9 } : null,
      quoteForm.sup2 ? { supplierName: quoteForm.sup2, amount: Number(quoteForm.amt2), deliveryDays: Number(quoteForm.days2), warrantyTerms: 'Garantía estándar', score: 8 } : null,
      quoteForm.sup3 ? { supplierName: quoteForm.sup3, amount: Number(quoteForm.amt3), deliveryDays: Number(quoteForm.days3), warrantyTerms: 'Estándar', score: 7 } : null,
    ].filter(Boolean) as QuoteComparisonRecord['quotes'];
    const item: QuoteComparisonRecord = {
      id: `qc_${Date.now()}`,
      institutionId: activeInstitution.id,
      title: quoteForm.title.trim(),
      dateISO: new Date().toISOString().slice(0, 10),
      costCenter: quoteForm.costCenter,
      quotes,
      status: 'En Compulsa',
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('quote_comparison', item.title, item.status, item, (prev) => ({
      ...prev,
      quoteComparisons: [item, ...prev.quoteComparisons],
    }));
    addNotification({ title: 'Comparativa Creada', body: 'Comparativa de presupuestos creada', level: 'info', moduleId: 'administracion_institucional' });
    setQuoteForm((p) => ({ ...p, title: '', sup1: '', amt1: 0, sup2: '', amt2: 0, sup3: '', amt3: 0 }));
  };

  const awardQuoteAndCreatePO = async (qc: QuoteComparisonRecord, supplierName: string, amount: number) => {
    const updated: QuoteComparisonRecord = {
      ...qc,
      selectedSupplier: supplierName,
      status: 'Adjudicada',
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('quote_comparison', updated.title, updated.status, updated, (prev) => ({
      ...prev,
      quoteComparisons: prev.quoteComparisons.map((q) => (q.id === updated.id ? updated : q)),
    }));
    const newPO: PurchaseOrderRecord = {
      id: `po_${Date.now()}`,
      code: `OC-${String(finanzas.purchaseOrders.length + 1).padStart(4, '0')}`,
      supplierName,
      concept: `Adjudicación: ${qc.title}`,
      costCenter: qc.costCenter,
      dateISO: new Date().toISOString().slice(0, 10),
      amount,
      status: 'Aprobada',
    };
    updateFinanzas((prev) => ({ ...prev, purchaseOrders: [newPO, ...prev.purchaseOrders] }));
    logAudit('Adjudicación Compra', 'Compras', `Adjudicó "${qc.title}" a ${supplierName} (${newPO.code})`);
    addNotification({ title: 'Compulsa Adjudicada', body: `Adjudicada a ${supplierName} y generada ${newPO.code}`, level: 'info', moduleId: 'administracion_institucional' });
  };

  const handleAddSupplierEval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sevalForm.supplierName.trim()) return;
    const item: SupplierEvalRecord = {
      id: `seval_${Date.now()}`,
      institutionId: activeInstitution.id,
      supplierName: sevalForm.supplierName.trim(),
      cuit: '',
      category: sevalForm.category,
      qualityScore: Number(sevalForm.qualityScore),
      timelinessScore: Number(sevalForm.timelinessScore),
      priceScore: Number(sevalForm.priceScore),
      onTimePct: Number(sevalForm.onTimePct),
      completedOrders: 1,
      notes: sevalForm.notes.trim(),
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('supplier_eval', item.supplierName, 'Evaluado', item, (prev) => ({
      ...prev,
      supplierEvals: [item, ...prev.supplierEvals],
    }));
    addNotification({ title: 'Evaluación Guardada', body: `Evaluación de "${item.supplierName}" guardada`, level: 'info', moduleId: 'administracion_institucional' });
    setSevalForm((p) => ({ ...p, notes: '' }));
  };

  return (
    <div className="space-y-4">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>
              10. Compras, Comparación de Presupuestos y Proveedores
            </h3>
            <p className={`text-xs ${textMuted}`}>
              Proveedores, compulsa de 3 cotizaciones, órdenes de compra, aprobación, recepción y evaluación de proveedores.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['ordenes', `Órdenes (${finanzas.purchaseOrders.length})`],
                ['cotizaciones', `Cotizaciones (${bundle.quoteComparisons.length})`],
                ['proveedores', `Proveedores (${finanzas.suppliers.length})`],
                ['evaluacion', `Evaluación (${bundle.supplierEvals.length})`],
              ] as const
            ).map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setProcTab(k)} className={procTab === k ? btnPrimaryCls : btnSecondaryCls}>
                {lbl}
              </button>
            ))}
            <button type="button" onClick={() => navigateTo('compras_proveedores')} className={btnSecondaryCls}>
              <span>Módulo Compras</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {procTab === 'ordenes' && (
          <div className="space-y-4">
            <form onSubmit={handleAddPO} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end`}>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Proveedor</label>
                <input className={inputCls} value={poForm.supplierName} onChange={(e) => setPoForm((p) => ({ ...p, supplierName: e.target.value }))} placeholder="Nombre proveedor" required />
              </div>
              <div className="md:col-span-2">
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Detalle de Compra</label>
                <input className={inputCls} value={poForm.concept} onChange={(e) => setPoForm((p) => ({ ...p, concept: e.target.value }))} required />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Importe ({activeInstitution.currency})</label>
                <input type="number" min={1} className={inputCls} value={poForm.amount || ''} onChange={(e) => setPoForm((p) => ({ ...p, amount: Number(e.target.value) }))} required />
              </div>
              <button type="submit" className={btnPrimaryCls}>Solicitar Orden</button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                    <th className="py-2 pr-3 font-semibold">Orden</th>
                    <th className="py-2 pr-3 font-semibold">Proveedor</th>
                    <th className="py-2 pr-3 font-semibold">Concepto</th>
                    <th className="py-2 pr-3 font-semibold text-right">Monto</th>
                    <th className="py-2 pr-3 font-semibold">Estado</th>
                    <th className="py-2 text-right font-semibold">Flujo</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                  {finanzas.purchaseOrders.map((po) => (
                    <tr key={po.id}>
                      <td className={`py-2 pr-3 font-mono ${textMuted}`}>{po.code}</td>
                      <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{po.supplierName}</td>
                      <td className={`py-2 pr-3 ${textPrimary}`}>{po.concept}</td>
                      <td className={`py-2 pr-3 text-right font-bold tabular-nums ${textPrimary}`}>
                        {activeInstitution.currency} {po.amount.toLocaleString('es-AR')}
                      </td>
                      <td className="py-2 pr-3 font-semibold text-amber-500">{po.status}</td>
                      <td className="py-2 text-right space-x-1.5">
                        {po.status === 'Solicitada' && (
                          <button type="button" onClick={() => advancePO(po, 'Aprobada')} className="text-emerald-500 font-semibold hover:underline">Aprobar</button>
                        )}
                        {po.status === 'Aprobada' && (
                          <button type="button" onClick={() => advancePO(po, 'Recibida')} className="text-[#3B7DDD] font-semibold hover:underline">Recibir</button>
                        )}
                        {po.status === 'Recibida' && (
                          <button type="button" onClick={() => advancePO(po, 'Pagada')} className="text-emerald-500 font-semibold hover:underline">Marcar Pagada</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {procTab === 'cotizaciones' && (
          <div className="space-y-4">
            <form onSubmit={(e) => void handleAddQuoteComparison(e)} className={`${subCardCls} space-y-2.5`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <input className={inputCls} placeholder="Objeto de compulsa (ej: Luminarias LED Cancha 1)" value={quoteForm.title} onChange={(e) => setQuoteForm((p) => ({ ...p, title: e.target.value }))} required />
                <input className={inputCls} placeholder="Centro de costos" value={quoteForm.costCenter} onChange={(e) => setQuoteForm((p) => ({ ...p, costCenter: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                <div className="space-y-1.5">
                  <input className={inputCls} placeholder="Oferente 1" value={quoteForm.sup1} onChange={(e) => setQuoteForm((p) => ({ ...p, sup1: e.target.value }))} required />
                  <input type="number" className={inputCls} placeholder="Importe Oferente 1" value={quoteForm.amt1 || ''} onChange={(e) => setQuoteForm((p) => ({ ...p, amt1: Number(e.target.value) }))} required />
                </div>
                <div className="space-y-1.5">
                  <input className={inputCls} placeholder="Oferente 2" value={quoteForm.sup2} onChange={(e) => setQuoteForm((p) => ({ ...p, sup2: e.target.value }))} />
                  <input type="number" className={inputCls} placeholder="Importe Oferente 2" value={quoteForm.amt2 || ''} onChange={(e) => setQuoteForm((p) => ({ ...p, amt2: Number(e.target.value) }))} />
                </div>
                <div className="space-y-1.5">
                  <input className={inputCls} placeholder="Oferente 3" value={quoteForm.sup3} onChange={(e) => setQuoteForm((p) => ({ ...p, sup3: e.target.value }))} />
                  <input type="number" className={inputCls} placeholder="Importe Oferente 3" value={quoteForm.amt3 || ''} onChange={(e) => setQuoteForm((p) => ({ ...p, amt3: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className={btnPrimaryCls}>
                  <Scale className="w-3.5 h-3.5" />
                  <span>Crear Cuadro Comparativo</span>
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {bundle.quoteComparisons.map((qc) => (
                <div key={qc.id} className={subCardCls}>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#3B7DDD]">{qc.costCenter} · {qc.status}</span>
                      <h4 className={`text-sm font-bold ${textPrimary}`}>{qc.title}</h4>
                    </div>
                    {qc.selectedSupplier && (
                      <span className="text-xs font-bold text-emerald-500">Adjudicado: {qc.selectedSupplier}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {qc.quotes.map((opt, idx) => (
                      <div key={idx} className={`p-2.5 rounded-lg border ${qc.selectedSupplier === opt.supplierName ? 'border-emerald-500 bg-emerald-500/10' : isDark ? 'border-white/10' : 'border-slate-200'}`}>
                        <p className={`text-xs font-bold ${textPrimary}`}>{opt.supplierName}</p>
                        <p className="text-sm font-bold tabular-nums text-[#C83246] mt-0.5">
                          {activeInstitution.currency} {opt.amount.toLocaleString('es-AR')}
                        </p>
                        <p className={`text-[11px] ${textMuted}`}>Entrega: {opt.deliveryDays} días</p>
                        {qc.status === 'En Compulsa' && (
                          <button
                            type="button"
                            onClick={() => void awardQuoteAndCreatePO(qc, opt.supplierName, opt.amount)}
                            className="mt-2 text-[11px] font-bold text-emerald-500 hover:underline"
                          >
                            Adjudicar y emitir OC →
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {procTab === 'proveedores' && (
          <div className="space-y-4">
            <form onSubmit={handleAddSupplier} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end`}>
              <input className={inputCls} placeholder="Razón social proveedor" value={supForm.name} onChange={(e) => setSupForm((p) => ({ ...p, name: e.target.value }))} required />
              <input className={inputCls} placeholder="CUIT" value={supForm.cuit} onChange={(e) => setSupForm((p) => ({ ...p, cuit: e.target.value }))} />
              <input className={inputCls} placeholder="Rubro" value={supForm.category} onChange={(e) => setSupForm((p) => ({ ...p, category: e.target.value }))} />
              <input className={inputCls} placeholder="Contacto / Teléfono" value={supForm.contact} onChange={(e) => setSupForm((p) => ({ ...p, contact: e.target.value }))} />
              <button type="submit" className={btnPrimaryCls}>
                <Truck className="w-3.5 h-3.5" />
                <span>Alta Proveedor</span>
              </button>
            </form>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {finanzas.suppliers.map((s) => (
                <div key={s.id} className={subCardCls}>
                  <h4 className={`text-sm font-bold ${textPrimary}`}>{s.name}</h4>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>CUIT: {s.cuit} · {s.category}</p>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>{s.contact || 'Sin contacto'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {procTab === 'evaluacion' && (
          <div className="space-y-4">
            <form onSubmit={(e) => void handleAddSupplierEval(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Proveedor</label>
                <input className={inputCls} value={sevalForm.supplierName} onChange={(e) => setSevalForm((p) => ({ ...p, supplierName: e.target.value }))} required />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Calidad (1-10)</label>
                <input type="number" min={1} max={10} className={inputCls} value={sevalForm.qualityScore} onChange={(e) => setSevalForm((p) => ({ ...p, qualityScore: Number(e.target.value) }))} />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Puntualidad (1-10)</label>
                <input type="number" min={1} max={10} className={inputCls} value={sevalForm.timelinessScore} onChange={(e) => setSevalForm((p) => ({ ...p, timelinessScore: Number(e.target.value) }))} />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>% Entregas a Tiempo</label>
                <input type="number" min={0} max={100} className={inputCls} value={sevalForm.onTimePct} onChange={(e) => setSevalForm((p) => ({ ...p, onTimePct: Number(e.target.value) }))} />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Observaciones</label>
                <input className={inputCls} value={sevalForm.notes} onChange={(e) => setSevalForm((p) => ({ ...p, notes: e.target.value }))} />
              </div>
              <button type="submit" className={btnPrimaryCls}>
                <Star className="w-3.5 h-3.5" />
                <span>Evaluar</span>
              </button>
            </form>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {bundle.supplierEvals.map((ev) => (
                <div key={ev.id} className={subCardCls}>
                  <div className="flex items-center justify-between">
                    <h4 className={`text-sm font-bold ${textPrimary}`}>{ev.supplierName}</h4>
                    <span className="text-xs font-bold text-emerald-500 tabular-nums">{ev.onTimePct}% a tiempo</span>
                  </div>
                  <p className={`text-xs mt-1 ${textMuted}`}>
                    Calidad: {ev.qualityScore}/10 · Cumplimiento: {ev.timelinessScore}/10
                  </p>
                  {ev.notes && <p className={`text-xs mt-1 ${textPrimary}`}>{ev.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
