import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  INVENTORY_CATEGORIES,
  InventoryCategory,
  InventoryItemRecord,
  InventoryLoanRecord,
  InventoryStatus,
} from '../../../lib/instalacionesUtils';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface InventarioStockTabProps {
  items: InventoryItemRecord[];
  loans: InventoryLoanRecord[];
  onChangeItems: (next: InventoryItemRecord[]) => void;
  onChangeLoans: (next: InventoryLoanRecord[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

export const InventarioStockTab: React.FC<InventarioStockTabProps> = ({
  items,
  loans,
  onChangeItems,
  onChangeLoans,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const [catFilter, setCatFilter] = useState<'Todos' | InventoryCategory>('Todos');
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<InventoryCategory>('Campo');
  const [newQty, setNewQty] = useState(10);
  const [newMin, setNewMin] = useState(5);
  const [newWarehouse, setNewWarehouse] = useState('Depósito Central');

  // Loan form
  const [loanItemId, setLoanItemId] = useState(items[0]?.id || '');
  const [loanQty, setLoanQty] = useState(2);
  const [loanBorrower, setLoanBorrower] = useState('');
  const [loanArea, setLoanArea] = useState('Plantel Primera');
  const [loanNotes, setLoanNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (catFilter !== 'Todos' && it.category !== catFilter) return false;
      if (q && !`${it.name} ${it.sku} ${it.warehouse} ${it.holder}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, catFilter, search]);

  const kpis = useMemo(() => {
    const totalUnits = items.reduce((acc, i) => acc + i.qty, 0);
    const lowOrMaint = items.filter((i) => i.qty <= i.minStock || i.status === 'Mantenimiento').length;
    const activeLoans = loans.filter((l) => l.status !== 'Devuelto').length;
    return { totalSkus: items.length, totalUnits, lowOrMaint, activeLoans };
  }, [items, loans]);

  const categoryChart = useMemo(() => {
    return INVENTORY_CATEGORIES.map((cat) => ({
      cat: cat.replace(' / Botiquín', ''),
      Unidades: items.filter((i) => i.category === cat).reduce((acc, i) => acc + i.qty, 0),
    }));
  }, [items]);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';
  const chartTooltipStyle = {
    backgroundColor: isDark ? '#121722' : '#ffffff',
    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '12px',
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const sku = `MAT-${String(items.length + 101)}`;
    const qty = Math.max(0, Number(newQty) || 1);
    const minStock = Math.max(0, Number(newMin) || 1);
    const item: InventoryItemRecord = {
      id: `inv_${Date.now()}`,
      sku,
      name: newName.trim(),
      category: newCat,
      qty,
      minStock,
      warehouse: newWarehouse.trim() || 'Depósito Central',
      holder: newWarehouse.trim() || 'Depósito Central',
      status: qty <= minStock ? 'Stock Bajo' : 'Disponible',
      lastCheckISO: new Date().toISOString().slice(0, 10),
    };
    onChangeItems([item, ...items]);
    onSyncItem(item.name, `${item.category} · ${item.warehouse}`, item.status, `${item.qty} u.`);
    onAudit('Alta Inventario', `${item.sku} · ${item.name} (${item.qty} u.)`);
    setNewName('');
    onToast(`Elemento ${item.name} registrado en stock.`);
  };

  const handleAdjustQty = (item: InventoryItemRecord, delta: number) => {
    const nextQty = Math.max(0, item.qty + delta);
    const nextStatus: InventoryStatus =
      item.status === 'Mantenimiento'
        ? 'Mantenimiento'
        : nextQty <= item.minStock
        ? 'Stock Bajo'
        : 'Disponible';
    onChangeItems(
      items.map((x) => (x.id === item.id ? { ...x, qty: nextQty, status: nextStatus } : x))
    );
  };

  const handleRotateStatus = (item: InventoryItemRecord) => {
    const order: InventoryStatus[] = ['Disponible', 'Prestado', 'Mantenimiento', 'Stock Bajo'];
    const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
    onChangeItems(items.map((x) => (x.id === item.id ? { ...x, status: nextStatus } : x)));
  };

  const handleCreateLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const targetItem = items.find((i) => i.id === loanItemId) || items[0];
    if (!targetItem || !loanBorrower.trim()) return;
    const qty = Math.max(1, Math.min(targetItem.qty || 1, Number(loanQty) || 1));
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const newLoan: InventoryLoanRecord = {
      id: `loan_${Date.now()}`,
      itemId: targetItem.id,
      itemName: targetItem.name,
      qty,
      borrowerName: loanBorrower.trim(),
      borrowerArea: loanArea.trim() || 'Área Deportiva',
      loanDateISO: today,
      expectedReturnISO: tomorrow,
      status: 'Activo',
      notes: loanNotes.trim() || 'Entrega validada en utilería',
    };

    onChangeLoans([newLoan, ...loans]);
    onChangeItems(
      items.map((x) =>
        x.id === targetItem.id
          ? {
              ...x,
              qty: Math.max(0, x.qty - qty),
              holder: loanBorrower.trim(),
              status: Math.max(0, x.qty - qty) <= x.minStock ? 'Stock Bajo' : 'Prestado',
            }
          : x
      )
    );
    onSyncItem(
      `Préstamo: ${targetItem.name}`,
      `${qty} u. → ${newLoan.borrowerName} (${newLoan.borrowerArea})`,
      'Prestado',
      `${qty} u.`
    );
    onAudit('Préstamo Material', `${qty}x ${targetItem.name} entregado a ${newLoan.borrowerName}`);
    setLoanBorrower('');
    setLoanNotes('');
    onToast(`Préstamo registrado para ${newLoan.borrowerName}.`);
  };

  const handleReturnLoan = (loan: InventoryLoanRecord) => {
    if (loan.status === 'Devuelto') return;
    onChangeLoans(
      loans.map((l) => (l.id === loan.id ? { ...l, status: 'Devuelto' } : l))
    );
    onChangeItems(
      items.map((x) =>
        x.id === loan.itemId
          ? { ...x, qty: x.qty + loan.qty, holder: x.warehouse, status: 'Disponible' }
          : x
      )
    );
    onAudit('Devolución Material', `${loan.qty}x ${loan.itemName} devuelto por ${loan.borrowerName}`);
    onToast(`Devolución confirmada: +${loan.qty} ${loan.itemName} al stock.`);
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Referencias (SKU)"
          value={kpis.totalSkus}
          subtitle={`${kpis.totalUnits} unidades en inventario`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="stock gym inventario"
          indexSeed={0}
          helpId="inventario.kpi_skus"
          icon={<Package className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Préstamos Activos"
          value={kpis.activeLoans}
          subtitle="Pendientes de devolución"
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="campo entrenamiento"
          indexSeed={1}
          helpId="inventario.kpi_prestamos"
          icon={<ArrowRightLeft className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Alertas Stock / Taller"
          value={kpis.lowOrMaint}
          subtitle="Debajo del mínimo o reparación"
          subtitleAccent
          accentColor="#C83246"
          visualKey="alerta mantenimiento"
          indexSeed={2}
          helpId="inventario.kpi_alertas"
          icon={<AlertTriangle className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Trazabilidad"
          value="Stock + Préstamos"
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle="Descuento automático por entrega"
          subtitleAccent
          accentColor="#735EC2"
          visualKey="gestión control"
          indexSeed={3}
          helpId="inventario.kpi_trazabilidad"
          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Stock + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`lg:col-span-2 p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Todos', ...INVENTORY_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    catFilter === cat
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar SKU o material..."
                className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
              />
            </div>
          </div>

          <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nuevo material o equipo *"
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as InventoryCategory)}
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            >
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="text"
              value={newWarehouse}
              onChange={(e) => setNewWarehouse(e.target.value)}
              placeholder="Depósito"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                value={newQty}
                onChange={(e) => setNewQty(Number(e.target.value))}
                title="Cantidad inicial"
                className={`w-1/2 px-2 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="number"
                min={0}
                value={newMin}
                onChange={(e) => setNewMin(Number(e.target.value))}
                title="Stock mínimo"
                className={`w-1/2 px-2 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
              Alta Stock
            </button>
          </form>

          <div className="space-y-2.5 text-xs">
            {filtered.map((row) => {
              const isLow = row.qty <= row.minStock;
              return (
                <div
                  key={row.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-rose-500">{row.sku}</span>
                      <span className="font-semibold text-sm">{row.name}</span>
                      {isLow && (
                        <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Stock bajo (mín. {row.minStock})
                        </span>
                      )}
                    </div>
                    <p className="text-slate-500">
                      {row.category} · {row.warehouse} · Tenencia: {row.holder} · Estado:{' '}
                      <span className={row.status === 'Disponible' ? 'text-emerald-500 font-semibold' : 'text-amber-400 font-semibold'}>
                        {row.status}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAdjustQty(row, -1)}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-white/15 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-bold tabular-nums px-2 text-sm">{row.qty}</span>
                    <button
                      type="button"
                      onClick={() => handleAdjustQty(row, 1)}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-white/15 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRotateStatus(row)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
                    >
                      Rotar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gráfico + Préstamos */}
        <div className="space-y-4">
          <div className={`p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Package className="w-4 h-4 text-rose-500" />
              <span>Unidades por Categoría</span>
            </h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                  <XAxis dataKey="cat" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="Unidades" fill="#3B7DDD" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`p-5 ${surface} space-y-3`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-emerald-500" />
              <span>Préstamos & Devoluciones</span>
            </h3>

            <form onSubmit={handleCreateLoan} className="space-y-2 text-xs">
              <select
                value={loanItemId}
                onChange={(e) => setLoanItemId(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Disp: {i.qty})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={loanBorrower}
                  onChange={(e) => setLoanBorrower(e.target.value)}
                  placeholder="Responsable *"
                  className={`col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
                />
                <input
                  type="number"
                  min={1}
                  value={loanQty}
                  onChange={(e) => setLoanQty(Number(e.target.value))}
                  className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={loanArea}
                  onChange={(e) => setLoanArea(e.target.value)}
                  placeholder="Categoría / Área"
                  className={`px-3 py-2 rounded-lg border ${inputCls}`}
                />
                <button type="submit" className="px-3 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer">
                  Entregar
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs pt-1">
              {loans.map((l) => (
                <div key={l.id} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{l.itemName} ({l.qty} u.)</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        l.status === 'Devuelto'
                          ? 'text-emerald-500'
                          : l.status === 'Atrasado'
                          ? 'text-rose-500'
                          : 'text-amber-400'
                      }`}
                    >
                      {l.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {l.borrowerName} · {l.borrowerArea} · Dev: {l.expectedReturnISO}
                  </p>
                  {l.status !== 'Devuelto' && (
                    <button
                      type="button"
                      onClick={() => handleReturnLoan(l)}
                      className="w-full py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Registrar Devolución</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
