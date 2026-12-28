import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Calculator,
  CheckCircle2,
  Plus,
  Printer,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ActivityBudgetRecord,
  CashShiftCloseRecord,
  DebtorMemberRecord,
  FinanceLedgerEntry,
  PaymentMethodAR,
  TxDirection,
  formatCurrencyARS,
} from '../../../lib/finanzasUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';
import { HelpInfoButton } from '../../help/HelpInfoButton';

interface FinanzasTreasuryTabProps {
  moduleId: 'finanzas' | 'arqueo_caja' | 'presupuesto_actividades';
  ledger: FinanceLedgerEntry[];
  debtors: DebtorMemberRecord[];
  cashOpening: number;
  cashShiftCloses: CashShiftCloseRecord[];
  budgets: ActivityBudgetRecord[];
  onChangeLedger: (next: FinanceLedgerEntry[]) => void;
  onChangeDebtors: (next: DebtorMemberRecord[]) => void;
  onChangeCashOpening: (next: number) => void;
  onChangeShiftCloses: (next: CashShiftCloseRecord[]) => void;
  onChangeBudgets: (next: ActivityBudgetRecord[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const AR_BILLS = [20000, 10000, 2000, 1000, 500, 200, 100];

export const FinanzasTreasuryTab: React.FC<FinanzasTreasuryTabProps> = ({
  moduleId,
  ledger,
  debtors,
  cashOpening,
  cashShiftCloses,
  budgets,
  onChangeLedger,
  onChangeDebtors,
  onChangeCashOpening,
  onChangeShiftCloses,
  onChangeBudgets,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution, user } = useSportPro();
  const cur = activeInstitution.currency || 'ARS$';

  // Finanzas state
  const [ledgerFilter, setLedgerFilter] = useState<'Todos' | 'Ingreso' | 'Egreso'>('Todos');
  const [searchTx, setSearchTx] = useState('');
  const [txType, setTxType] = useState<TxDirection>('Ingreso');
  const [txCategory, setTxCategory] = useState('Cuotas Sociales');
  const [txConcept, setTxConcept] = useState('');
  const [txMethod, setTxMethod] = useState<PaymentMethodAR>('Transferencia');
  const [txAmount, setTxAmount] = useState('32000');
  const [receiptTx, setReceiptTx] = useState<FinanceLedgerEntry | null>(null);

  // Arqueo state
  const [shiftName, setShiftName] = useState('Turno Tarde (14:00 - 21:00)');
  const [billCounts, setBillCounts] = useState<Record<number, number>>({
    20000: 4,
    10000: 10,
    2000: 15,
    1000: 12,
    500: 10,
    200: 5,
    100: 15,
  });
  const [manualCountOverride, setManualCountOverride] = useState<string>('');

  // Presupuesto state
  const [bArea, setBArea] = useState('');
  const [bOwner, setBOwner] = useState('Gerencia Deportiva');
  const [bAssigned, setBAssigned] = useState('500000');
  const [bSpent, setBSpent] = useState('120000');

  const totals = useMemo(() => {
    const income = ledger.filter((t) => t.type === 'Ingreso').reduce((a, b) => a + b.amount, 0);
    const expense = ledger.filter((t) => t.type === 'Egreso').reduce((a, b) => a + b.amount, 0);
    const net = income - expense;
    const pendingDebt = debtors.filter((d) => d.status === 'Mora').reduce((a, b) => a + b.amount, 0);
    const cashSales = ledger
      .filter((t) => t.type === 'Ingreso' && t.paymentMethod === 'Efectivo')
      .reduce((a, b) => a + b.amount, 0);
    const digitalSales = ledger
      .filter((t) => t.type === 'Ingreso' && t.paymentMethod !== 'Efectivo')
      .reduce((a, b) => a + b.amount, 0);
    return { income, expense, net, pendingDebt, cashSales, digitalSales };
  }, [ledger, debtors]);

  const filteredLedger = useMemo(() => {
    const q = searchTx.trim().toLowerCase();
    return ledger.filter((t) => {
      if (ledgerFilter !== 'Todos' && t.type !== ledgerFilter) return false;
      if (q && !`${t.concept} ${t.category} ${t.receiptCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [ledger, ledgerFilter, searchTx]);

  const cashFlowChartData = useMemo(() => {
    const cats = Array.from(new Set(ledger.map((l) => l.category)));
    return cats.map((cat) => ({
      cat,
      Ingresos: ledger.filter((l) => l.category === cat && l.type === 'Ingreso').reduce((a, b) => a + b.amount, 0),
      Egresos: ledger.filter((l) => l.category === cat && l.type === 'Egreso').reduce((a, b) => a + b.amount, 0),
    }));
  }, [ledger]);

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';
  const chartTooltipStyle = {
    backgroundColor: isDark ? '#121722' : '#ffffff',
    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '12px',
  };

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txAmount.replace(/\D/g, '')) || 0;
    if (!txConcept.trim() || amt <= 0) return;
    const code = `${txType === 'Ingreso' ? 'REC' : 'OP'}-${1050 + ledger.length}`;
    const entry: FinanceLedgerEntry = {
      id: `tx_${Date.now()}`,
      dateISO: new Date().toISOString().slice(0, 10),
      type: txType,
      category: txCategory.trim() || 'Varios',
      concept: txConcept.trim(),
      paymentMethod: txMethod,
      amount: amt,
      status: txType === 'Ingreso' ? 'Cobrado' : 'Pagado',
      receiptCode: code,
    };
    onChangeLedger([entry, ...ledger]);
    onSyncItem(
      `${entry.type}: ${entry.concept}`,
      `${entry.category} · ${entry.paymentMethod} (${entry.receiptCode})`,
      entry.status,
      `${entry.type === 'Ingreso' ? '+' : '-'}${formatCurrencyARS(entry.amount, cur)}`
    );
    onAudit('Movimiento Tesorería', `${entry.receiptCode} · ${entry.concept} (${formatCurrencyARS(entry.amount, cur)})`);
    setTxConcept('');
    onToast(`Movimiento ${entry.receiptCode} asentado.`);
  };

  const handleCollectDebtor = (deb: DebtorMemberRecord) => {
    if (deb.status === 'Cobrado') return;
    onChangeDebtors(debtors.map((d) => (d.id === deb.id ? { ...d, status: 'Cobrado' } : d)));
    const entry: FinanceLedgerEntry = {
      id: `tx_${Date.now()}`,
      dateISO: new Date().toISOString().slice(0, 10),
      type: 'Ingreso',
      category: 'Cuotas Sociales',
      concept: `Cobro Cuota — ${deb.member} (${deb.plan})`,
      paymentMethod: 'Transferencia',
      amount: deb.amount,
      status: 'Cobrado',
      receiptCode: `REC-${1050 + ledger.length}`,
    };
    onChangeLedger([entry, ...ledger]);
    onSyncItem(
      `Cobro Cuota — ${deb.member}`,
      `${deb.plan} · DNI ${deb.dni}`,
      'Cobrado',
      `+${formatCurrencyARS(deb.amount, cur)}`
    );
    onAudit('Cobro Cuota Mora', `${deb.member} · ${formatCurrencyARS(deb.amount, cur)}`);
    onToast(`Cuota de ${deb.member} cobrada y asentada en Libro Diario.`);
  };

  // Arqueo calculation
  const billsTotal = useMemo(
    () => AR_BILLS.reduce((acc, denom) => acc + denom * (billCounts[denom] || 0), 0),
    [billCounts]
  );
  const countedCash = manualCountOverride !== '' ? Number(manualCountOverride) || 0 : billsTotal;
  const theoreticalCash = cashOpening + totals.cashSales;
  const cashDifference = countedCash - theoreticalCash;

  const handleCloseShift = () => {
    const closeRec: CashShiftCloseRecord = {
      id: `arq_${Date.now()}`,
      dateISO: new Date().toISOString().slice(0, 10),
      shiftName: shiftName.trim() || 'Turno General',
      openingAmount: cashOpening,
      cashSales: totals.cashSales,
      digitalSales: totals.digitalSales,
      countedCash,
      difference: cashDifference,
      closedBy: user?.displayName || 'Tesorería',
    };
    onChangeShiftCloses([closeRec, ...cashShiftCloses]);
    onSyncItem(
      `Cierre Arqueo — ${closeRec.shiftName}`,
      `Efectivo ${formatCurrencyARS(countedCash, cur)} · Dif ${formatCurrencyARS(cashDifference, cur)}`,
      cashDifference === 0 ? 'Cuadrado' : 'Con Diferencia',
      formatCurrencyARS(countedCash + totals.digitalSales, cur)
    );
    onAudit('Cierre Arqueo Caja', `${closeRec.shiftName} · Dif ${formatCurrencyARS(cashDifference, cur)}`);
    onToast(`Arqueo cerrado (${cashDifference === 0 ? 'Cuadre exacto' : `Diferencia ${formatCurrencyARS(cashDifference, cur)}`}).`);
  };

  const handleCreateBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bArea.trim()) return;
    const assigned = Math.max(1000, Number(bAssigned) || 0);
    const spent = Math.max(0, Number(bSpent) || 0);
    const rec: ActivityBudgetRecord = {
      id: `bud_${Date.now()}`,
      area: bArea.trim(),
      period: 'Q4 2026',
      assigned,
      spent,
      owner: bOwner.trim() || 'Administración',
    };
    onChangeBudgets([rec, ...budgets]);
    onSyncItem(
      `Presupuesto: ${rec.area}`,
      `Ejecutado ${formatCurrencyARS(spent, cur)} / ${formatCurrencyARS(assigned, cur)}`,
      spent > assigned ? 'Excedido' : 'En Meta',
      `${Math.round((spent / assigned) * 100)}%`
    );
    onAudit('Alta Partida Presupuestaria', `${rec.area} (${formatCurrencyARS(assigned, cur)})`);
    setBArea('');
    onToast(`Partida "${rec.area}" agregada.`);
  };

  if (moduleId === 'arqueo_caja') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Apertura de Caja"
            value={formatCurrencyARS(cashOpening, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor="#3B7DDD"
            visualKey="caja prensa finanzas"
            indexSeed={0}
            helpId="arqueo_caja.kpi_apertura"
            icon={<Banknote className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Ingresos Efectivo"
            value={formatCurrencyARS(totals.cashSales, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor="#2E8B6D"
            visualKey="ingreso cuota"
            indexSeed={1}
            helpId="arqueo_caja.kpi_efectivo"
            icon={<TrendingUp className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Digital (Transf / QR / Tarj)"
            value={formatCurrencyARS(totals.digitalSales, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor="#735EC2"
            visualKey="pantalla vivo qr"
            indexSeed={2}
            helpId="arqueo_caja.kpi_digital"
            icon={<Calculator className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Diferencia vs Teórico"
            value={cashDifference === 0 ? 'Exacto (0)' : formatCurrencyARS(cashDifference, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor={cashDifference === 0 ? '#2E8B6D' : '#C83246'}
            visualKey="balance reporte"
            indexSeed={3}
            helpId="arqueo_caja.kpi_diferencia"
            icon={<CheckCircle2 className="w-3.5 h-3.5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-2 p-5 ${surface} space-y-4 text-xs`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Banknote className="w-4 h-4 text-rose-500" />
                <span>Arqueo por Denominación de Billetes ({cur})</span>
              </h3>
              <input
                type="text"
                value={shiftName}
                onChange={(e) => setShiftName(e.target.value)}
                className={`px-3 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {AR_BILLS.map((denom) => {
                const qty = billCounts[denom] || 0;
                return (
                  <div key={denom} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-bold">${denom.toLocaleString('es-AR')}</span>
                      <span className="text-[11px] text-slate-500">
                        ${(denom * qty).toLocaleString('es-AR')}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={qty}
                      onChange={(e) => {
                        setManualCountOverride('');
                        setBillCounts((prev) => ({ ...prev, [denom]: Math.max(0, Number(e.target.value) || 0) }));
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                    />
                  </div>
                );
              })}

              <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                <label className="font-semibold text-slate-500 block">Fondo Inicial ({cur})</label>
                <input
                  type="number"
                  min={0}
                  value={cashOpening}
                  onChange={(e) => onChangeCashOpening(Math.max(0, Number(e.target.value) || 0))}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${inputCls}`}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-slate-500">Teórico Esperado</p>
                  <p className="font-mono font-bold text-sm tabular-nums">{formatCurrencyARS(theoreticalCash, cur)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Total Contado (editable)</p>
                  <input
                    type="number"
                    value={manualCountOverride !== '' ? manualCountOverride : billsTotal}
                    onChange={(e) => setManualCountOverride(e.target.value)}
                    className={`w-36 px-2.5 py-1 rounded-lg border font-mono font-bold tabular-nums ${inputCls}`}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseShift}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Cerrar Turno y Registrar Arqueo</span>
              </button>
            </div>
          </div>

          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 ${surface} space-y-3 text-xs`}>
            <h3 className="text-sm font-semibold">Historial de Cierres</h3>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {cashShiftCloses.map((c) => (
                <div key={c.id} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{c.shiftName}</span>
                    <span className="font-mono text-[11px] text-slate-500">{c.dateISO}</span>
                  </div>
                  <p className="font-mono tabular-nums text-slate-500">
                    Contado: {formatCurrencyARS(c.countedCash, cur)} · Digital: {formatCurrencyARS(c.digitalSales, cur)}
                  </p>
                  <p className={`font-mono font-semibold ${c.difference === 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    Dif: {formatCurrencyARS(c.difference, cur)} · Cerró: {c.closedBy}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'presupuesto_actividades') {
    const totalAssigned = budgets.reduce((a, b) => a + b.assigned, 0);
    const totalSpent = budgets.reduce((a, b) => a + b.spent, 0);
    const pctGlobal = totalAssigned > 0 ? Math.round((totalSpent / totalAssigned) * 100) : 0;
    const chartBudgets = budgets.map((b) => ({
      area: b.area.split(' ')[0],
      Asignado: b.assigned,
      Ejecutado: b.spent,
    }));

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Presupuesto Asignado"
            value={formatCurrencyARS(totalAssigned, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor="#3B7DDD"
            visualKey="presupuesto finanzas"
            indexSeed={0}
            helpId="presupuestos.kpi_asignado"
            icon={<Banknote className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Ejecutado Acumulado"
            value={formatCurrencyARS(totalSpent, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor="#2E8B6D"
            visualKey="campo entrenamiento"
            indexSeed={1}
            helpId="presupuestos.kpi_ejecutado"
            icon={<TrendingUp className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Ejecución Global"
            value={`${pctGlobal}%`}
            accentColor="#735EC2"
            visualKey="trofeo competencia"
            indexSeed={2}
            helpId="presupuestos.kpi_porcentaje"
            icon={<Calculator className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Partidas Excedidas"
            value={budgets.filter((b) => b.spent > b.assigned).length}
            accentColor="#C83246"
            visualKey="alerta disciplina"
            indexSeed={3}
            helpId="presupuestos.kpi_excedidas"
            icon={<AlertTriangle className="w-3.5 h-3.5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-2 p-5 ${surface} space-y-4 text-xs`}>
            <h3 className="text-sm font-semibold">Control Presupuestario por Disciplina o Evento</h3>

            <form onSubmit={handleCreateBudget} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="text"
                required
                value={bArea}
                onChange={(e) => setBArea(e.target.value)}
                placeholder="Disciplina / Gira / Evento *"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="number"
                value={bAssigned}
                onChange={(e) => setBAssigned(e.target.value)}
                placeholder="Asignado"
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="number"
                value={bSpent}
                onChange={(e) => setBSpent(e.target.value)}
                placeholder="Ejecutado"
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
                Agregar
              </button>
              <input
                type="text"
                value={bOwner}
                onChange={(e) => setBOwner(e.target.value)}
                placeholder="Responsable"
                className={`sm:col-span-5 px-3 py-2 rounded-lg border ${inputCls}`}
              />
            </form>

            <div className="space-y-3">
              {budgets.map((b) => {
                const pct = b.assigned > 0 ? Math.round((b.spent / b.assigned) * 100) : 0;
                const over = b.spent > b.assigned;
                return (
                  <div key={b.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm">{b.area}</span>
                        <span className="text-slate-500 ml-2">· {b.period} · Resp. {b.owner}</span>
                      </div>
                      <span className={`font-mono font-bold ${over ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {pct}% {over ? '(Excedido)' : ''}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full ${over ? 'bg-rose-500' : pct >= 85 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
                      <span>
                        Ejecutado {formatCurrencyARS(b.spent, cur)} / Presupuestado {formatCurrencyARS(b.assigned, cur)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeBudgets(
                            budgets.map((x) => (x.id === b.id ? { ...x, spent: x.spent + 50000 } : x))
                          )
                        }
                        className="px-2 py-1 rounded border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                      >
                        +50.000 gasto
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 ${surface} space-y-3`}>
            <h3 className="text-sm font-semibold">Asignado vs Ejecutado</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartBudgets}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="area" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Asignado" fill="#3B7DDD" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Ejecutado" fill="#C83246" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default: moduleId === 'finanzas' (Tesorería, Flujo de Caja, Morosos & Libro Diario)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Ingresos Registrados"
          value={formatCurrencyARS(totals.income, cur)}
          valueClassName="text-lg sm:text-xl leading-tight"
          accentColor="#2E8B6D"
          visualKey="ingreso cuota"
          indexSeed={0}
          helpId="finanzas.kpi_ingresos"
          icon={<TrendingUp className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Egresos Registrados"
          value={formatCurrencyARS(totals.expense, cur)}
          valueClassName="text-lg sm:text-xl leading-tight"
          accentColor="#C83246"
          visualKey="prensa reporte"
          indexSeed={1}
          helpId="finanzas.kpi_egresos"
          icon={<Banknote className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Balance Neto"
          value={formatCurrencyARS(totals.net, cur)}
          valueClassName="text-lg sm:text-xl leading-tight"
          accentColor="#3B7DDD"
          visualKey="trofeo balance"
          indexSeed={2}
          helpId="finanzas.kpi_balance"
          icon={<Calculator className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Cartera en Mora"
          value={formatCurrencyARS(totals.pendingDebt, cur)}
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle={`${debtors.filter((d) => d.status === 'Mora').length} socios pendientes`}
          subtitleAccent
          accentColor="#C96846"
          visualKey="alerta mora"
          indexSeed={3}
          helpId="finanzas.kpi_mora"
          icon={<AlertTriangle className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Gestión de Morosos */}
      <div style={{ '--neon-accent': '#C96846' } as React.CSSProperties} className={`p-5 ${surface} space-y-3 text-xs`}>
        <h3 className="text-sm font-semibold flex items-center gap-2 text-amber-400">
          <AlertTriangle className="w-4 h-4" />
          <span>Cobranza de Cuotas & Socios en Mora</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {debtors.map((deb) => (
            <div
              key={deb.id}
              style={{ '--neon-accent': deb.status === 'Cobrado' ? '#2E8B6D' : '#C96846' } as React.CSSProperties}
              className="sp-neon-card p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-sm">{deb.member}</p>
                  <p className="text-[11px] text-slate-500">DNI {deb.dni} · {deb.plan}</p>
                </div>
                <span className={`font-mono font-bold text-[11px] ${deb.status === 'Cobrado' ? 'text-emerald-500' : 'text-amber-400'}`}>
                  {deb.status === 'Cobrado' ? 'Al día' : `${deb.daysLate}d mora`}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono font-bold text-sm tabular-nums text-rose-500">
                  {formatCurrencyARS(deb.amount, cur)}
                </span>
                <button
                  type="button"
                  disabled={deb.status === 'Cobrado'}
                  onClick={() => handleCollectDebtor(deb)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{deb.status === 'Cobrado' ? 'Cobrado' : 'Cobrar Cuota'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Libro Diario + Flujo Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-2 p-5 ${surface} space-y-4 text-xs`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-rose-500" />
              <span>Libro Diario de Tesorería</span>
              <HelpInfoButton helpId="finanzas.nuevo_movimiento" label="Registrar Movimiento" size="xs" />
            </h3>
            <div className="flex items-center gap-2">
              {(['Todos', 'Ingreso', 'Egreso'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLedgerFilter(tab)}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    ledgerFilter === tab
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTx}
                  onChange={(e) => setSearchTx(e.target.value)}
                  placeholder="Buscar..."
                  className={`pl-7 pr-2.5 py-1.5 rounded-lg border w-32 sm:w-44 ${inputCls}`}
                />
              </div>
            </div>
          </div>

          <form onSubmit={handleAddTx} className="grid grid-cols-1 sm:grid-cols-6 gap-2">
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as TxDirection)}
              className={`px-2.5 py-2 rounded-lg border font-semibold ${inputCls}`}
            >
              <option value="Ingreso">Ingreso (+)</option>
              <option value="Egreso">Egreso (-)</option>
            </select>
            <input
              type="text"
              required
              value={txConcept}
              onChange={(e) => setTxConcept(e.target.value)}
              placeholder="Concepto / Detalle *"
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              placeholder="Rubro"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <select
              value={txMethod}
              onChange={(e) => setTxMethod(e.target.value as PaymentMethodAR)}
              className={`px-2.5 py-2 rounded-lg border ${inputCls}`}
            >
              <option>Transferencia</option>
              <option>Efectivo</option>
              <option>MercadoPago QR</option>
              <option>Tarjeta</option>
            </select>
            <div className="flex gap-1.5 items-center">
              <input
                type="text"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Monto"
                className={`w-full px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <button
                type="submit"
                data-help-id="finanzas.nuevo_movimiento"
                className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer"
                title="Asentar movimiento en Libro Diario"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {filteredLedger.map((tx) => (
              <div
                key={tx.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-mono font-bold">{tx.receiptCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tx.dateISO}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tx.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tx.paymentMethod}</span>
                  </div>
                  <p className="font-semibold mt-0.5">{tx.concept}</p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono font-bold tabular-nums text-sm ${
                      tx.type === 'Ingreso' ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {tx.type === 'Ingreso' ? '+' : '-'}
                    {formatCurrencyARS(tx.amount, cur)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReceiptTx(tx)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    title="Comprobante"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 ${surface} space-y-3`}>
          <h3 className="text-sm font-semibold">Flujo por Rubro</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashFlowChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                <XAxis dataKey="cat" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Ingresos" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Egresos" fill="#C83246" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Modal Comprobante de Tesorería */}
      {receiptTx && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  {activeInstitution.name} · Tesorería
                </p>
                <h3 className="text-lg font-bold mt-0.5">
                  Comprobante de {receiptTx.type} ({receiptTx.receiptCode})
                </h3>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptTx(null)}
                  className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">Fecha</span>
                <span className="font-mono font-semibold">{receiptTx.dateISO}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Rubro</span>
                <span className="font-semibold">{receiptTx.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Medio</span>
                <span className="font-semibold">{receiptTx.paymentMethod}</span>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-500 block">Concepto</span>
                <span className="font-bold">{receiptTx.concept}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-bold">
                <span>Importe Total</span>
                <span className="font-mono">{formatCurrencyARS(receiptTx.amount, cur)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
