import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Handshake,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Truck,
  X,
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
  PaymentMethodAR,
  PosCatalogProduct,
  PosSaleRecord,
  PurchaseOrderRecord,
  PurchaseOrderStatus,
  SponsorContractRecord,
  SupplierRecord,
  formatCurrencyARS,
} from '../../../lib/finanzasUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface FinanzasPosCommerceTabProps {
  moduleId: 'bufet_cantina' | 'tienda_oficial' | 'compras_proveedores' | 'patrocinios_sponsors';
  products: PosCatalogProduct[];
  sales: PosSaleRecord[];
  suppliers: SupplierRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  sponsors: SponsorContractRecord[];
  onChangeProducts: (next: PosCatalogProduct[]) => void;
  onChangeSales: (next: PosSaleRecord[]) => void;
  onChangeSuppliers: (next: SupplierRecord[]) => void;
  onChangeOrders: (next: PurchaseOrderRecord[]) => void;
  onChangeSponsors: (next: SponsorContractRecord[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const PO_STATUSES: PurchaseOrderStatus[] = ['Solicitada', 'Aprobada', 'Recibida', 'Pagada'];

export const FinanzasPosCommerceTab: React.FC<FinanzasPosCommerceTabProps> = ({
  moduleId,
  products,
  sales,
  suppliers,
  purchaseOrders,
  sponsors,
  onChangeProducts,
  onChangeSales,
  onChangeSuppliers,
  onChangeOrders,
  onChangeSponsors,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution, openSmartQR } = useSportPro();
  const cur = activeInstitution.currency || 'ARS$';

  // POS state
  const scope: 'cantina' | 'tienda' = moduleId === 'tienda_oficial' ? 'tienda' : 'cantina';
  const [posSearch, setPosSearch] = useState('');
  const [posCat, setPosCat] = useState('Todos');
  const [cart, setCart] = useState<Array<{ id: string; name: string; price: number; qty: number }>>([]);
  const [payMethod, setPayMethod] = useState<PaymentMethodAR>('Efectivo');
  const [matchEvent, setMatchEvent] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState(scope === 'tienda' ? 'Indumentaria' : 'Bebidas');
  const [pPrice, setPPrice] = useState('4500');
  const [pStock, setPStock] = useState('25');
  const [printTicket, setPrintTicket] = useState<PosSaleRecord | null>(null);

  // Compras & Proveedores state
  const [procTab, setProcTab] = useState<'orders' | 'suppliers'>('orders');
  const [poSupplier, setPoSupplier] = useState(suppliers[0]?.name || '');
  const [poConcept, setPoConcept] = useState('');
  const [poCenter, setPoCenter] = useState('Plantel / Operaciones');
  const [poAmount, setPoAmount] = useState('120000');
  const [supName, setSupName] = useState('');
  const [supCuit, setSupCuit] = useState('');
  const [supCat, setSupCat] = useState('Insumos Deportivos');
  const [supContact, setSupContact] = useState('');
  const [printPO, setPrintPO] = useState<PurchaseOrderRecord | null>(null);

  // Sponsors state
  const [spBrand, setSpBrand] = useState('');
  const [spTier, setSpTier] = useState('Sponsor Principal Camiseta');
  const [spMonthly, setSpMonthly] = useState('450000');
  const [spDeliverables, setSpDeliverables] = useState('Cartelería Estadio + Logo Redes');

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

  const scopedProducts = useMemo(
    () => products.filter((p) => p.scope === scope),
    [products, scope]
  );

  const posCategories = useMemo(
    () => ['Todos', ...Array.from(new Set(scopedProducts.map((p) => p.category)))],
    [scopedProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return scopedProducts.filter((p) => {
      if (posCat !== 'Todos' && p.category !== posCat) return false;
      if (q && !`${p.name} ${p.code} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [scopedProducts, posCat, posSearch]);

  const scopedSales = useMemo(
    () => sales.filter((s) => s.scope === scope),
    [sales, scope]
  );

  const cartTotal = useMemo(
    () => cart.reduce((acc, c) => acc + c.price * c.qty, 0),
    [cart]
  );

  if (moduleId === 'bufet_cantina' || moduleId === 'tienda_oficial') {
    const handleAddToCart = (prod: PosCatalogProduct) => {
      if (prod.stock <= 0) {
        onToast(`${prod.name} sin stock disponible.`);
        return;
      }
      setCart((prev) => {
        const existing = prev.find((c) => c.id === prod.id);
        if (existing) {
          if (existing.qty >= prod.stock) {
            onToast(`Stock máximo alcanzado (${prod.stock} u.)`);
            return prev;
          }
          return prev.map((c) => (c.id === prod.id ? { ...c, qty: c.qty + 1 } : c));
        }
        return [...prev, { id: prod.id, name: prod.name, price: prod.price, qty: 1 }];
      });
    };

    const handleUpdateQty = (id: string, delta: number) => {
      setCart((prev) =>
        prev
          .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
          .filter((c) => c.qty > 0)
      );
    };

    const handleCheckout = () => {
      if (cartTotal <= 0) return;
      const ticketCode = `${scope === 'tienda' ? 'TCK' : 'POS'}-${8810 + sales.length}`;
      const summary = cart.map((c) => `${c.qty}x ${c.name}`).join(', ');
      const sale: PosSaleRecord = {
        id: `sale_${Date.now()}`,
        ticketCode,
        timestamp: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
        scope,
        summary,
        paymentMethod: payMethod,
        eventLabel: scope === 'tienda' ? matchEvent : undefined,
        total: cartTotal,
      };
      // Deduct stock
      onChangeProducts(
        products.map((p) => {
          const inCart = cart.find((c) => c.id === p.id);
          return inCart ? { ...p, stock: Math.max(0, p.stock - inCart.qty) } : p;
        })
      );
      onChangeSales([sale, ...sales]);
      onSyncItem(
        `Ticket ${ticketCode} (${summary})`,
        `${payMethod}${scope === 'tienda' ? ` · ${matchEvent}` : ''}`,
        'Cobrado',
        formatCurrencyARS(cartTotal, cur)
      );
      onAudit('Venta POS', `${ticketCode} · ${formatCurrencyARS(cartTotal, cur)} (${payMethod})`);
      setCart([]);
      setPrintTicket(sale);
      onToast(`Cobro ${ticketCode} confirmado por ${formatCurrencyARS(cartTotal, cur)}.`);
    };

    const handleAddCatalogProduct = (e: React.FormEvent) => {
      e.preventDefault();
      if (!pName.trim()) return;
      const created: PosCatalogProduct = {
        id: `prod_${Date.now()}`,
        code: `${scope === 'tienda' ? 'TND' : 'BUF'}-${scopedProducts.length + 10}`,
        name: pName.trim(),
        category: pCat.trim() || 'General',
        price: Math.max(100, Number(pPrice) || 1000),
        stock: Math.max(0, Number(pStock) || 10),
        scope,
      };
      onChangeProducts([created, ...products]);
      setPName('');
      setShowAddProduct(false);
      onToast(`Artículo ${created.name} agregado al catálogo.`);
    };

    const totalTurnRevenue = scopedSales.reduce((a, b) => a + b.total, 0);

    return (
      <div className="space-y-4">
        {/* Top KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Artículos en Catálogo"
            value={scopedProducts.length}
            accentColor="#3B7DDD"
            visualKey="tienda catálogo"
            indexSeed={0}
            helpId={scope === 'tienda' ? 'tienda_entradas.kpi_articulos' : 'pos_consumo.kpi_articulos'}
            icon={<ShoppingBag className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Tickets del Turno"
            value={scopedSales.length}
            accentColor="#735EC2"
            visualKey="partido match"
            indexSeed={1}
            helpId={scope === 'tienda' ? 'tienda_entradas.kpi_tickets' : 'pos_consumo.kpi_tickets'}
            icon={<QrCode className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Recaudación Turno"
            value={formatCurrencyARS(totalTurnRevenue, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor="#2E8B6D"
            visualKey="ingreso caja"
            indexSeed={2}
            helpId={scope === 'tienda' ? 'tienda_entradas.kpi_recaudacion' : 'pos_consumo.kpi_recaudacion'}
            icon={<CheckCircle2 className="w-3.5 h-3.5" />}
          />
          <div style={{ '--neon-accent': '#C96846' } as React.CSSProperties} className={`p-4 ${surface}`}>
            {scope === 'tienda' ? (
              <>
                <p className="text-xs text-slate-500 mb-1">Evento Ticketing</p>
                <select
                  value={matchEvent}
                  onChange={(e) => setMatchEvent(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                >
                  <option>Fecha 14 vs Club Austral · Sábado 17:00 hs</option>
                  <option>Copa Regional Cuartos · Miércoles 20:30 hs</option>
                  <option>Torneo Juvenil Sub-20 · Domingo 10:00 hs</option>
                </select>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-500">Stock Bajo (&lt;= 10u)</p>
                <p className="text-2xl font-bold font-mono tabular-nums mt-1 text-amber-400">
                  {scopedProducts.filter((p) => p.stock <= 10).length}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Catalogo */}
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-2 p-5 ${surface} space-y-4 text-xs`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {posCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setPosCat(c)}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      posCat === c
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    placeholder="Buscar producto..."
                    className={`pl-7 pr-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddProduct((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Producto</span>
                </button>
              </div>
            </div>

            {showAddProduct && (
              <form onSubmit={handleAddCatalogProduct} className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-3 rounded-xl border border-slate-200 dark:border-white/10">
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Nombre artículo / entrada *"
                  className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                />
                <input
                  type="text"
                  value={pCat}
                  onChange={(e) => setPCat(e.target.value)}
                  placeholder="Categoría"
                  className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                />
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    placeholder="Precio"
                    className={`w-1/2 px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    placeholder="Stock"
                    className={`w-1/2 px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
                  Guardar
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredProducts.map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => handleAddToCart(prod)}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-rose-500/60 text-left flex items-center justify-between gap-2 cursor-pointer transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-mono">{prod.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prod.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={prod.stock <= 5 ? 'text-rose-500 font-semibold' : ''}>
                        Stock {prod.stock}
                      </span>
                    </div>
                    <p className="font-semibold text-sm truncate mt-0.5">{prod.name}</p>
                  </div>
                  <span className="font-mono font-bold text-rose-500 tabular-nums shrink-0">
                    {formatCurrencyARS(prod.price, cur)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Ticket & Ventas recientes */}
          <div className="space-y-4">
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 ${surface} space-y-4 text-xs`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-rose-500" />
                  <span>Ticket Actual</span>
                </h3>
                {cart.length > 0 && (
                  <button type="button" onClick={() => setCart([])} className="text-slate-400 hover:text-rose-500 cursor-pointer">
                    Vaciar
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <p className="text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
                  Seleccioná productos o entradas para facturar.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {cart.map((c) => (
                    <div key={c.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{c.name}</p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {formatCurrencyARS(c.price * c.qty, cur)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(c.id, -1)}
                          className="w-6 h-6 rounded border border-slate-200 dark:border-white/15 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono w-5 text-center font-bold tabular-nums">{c.qty}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(c.id, 1)}
                          className="w-6 h-6 rounded border border-slate-200 dark:border-white/15 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                {(['Efectivo', 'Transferencia', 'MercadoPago QR', 'Tarjeta'] as const).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPayMethod(pm)}
                    className={`py-1.5 px-2 rounded-lg border text-[11px] cursor-pointer ${
                      payMethod === pm
                        ? 'border-rose-500 bg-rose-500/15 text-rose-500 font-semibold'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex justify-between text-base font-bold">
                <span>Total</span>
                <span className="font-mono text-rose-500 tabular-nums">{formatCurrencyARS(cartTotal, cur)}</span>
              </div>

              <button
                type="button"
                disabled={cartTotal === 0}
                onClick={handleCheckout}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold disabled:opacity-40 cursor-pointer transition-colors"
              >
                Confirmar Cobro ({payMethod})
              </button>
            </div>

            <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-4 ${surface} space-y-2 text-xs`}>
              <h4 className="font-semibold">Últimos Tickets Emitidos</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {scopedSales.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-rose-500">{s.ticketCode} · {s.timestamp}</p>
                      <p className="truncate text-slate-500">{s.summary}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono font-bold tabular-nums">{formatCurrencyARS(s.total, cur)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          openSmartQR({
                            code: s.ticketCode,
                            type: 'public_card',
                            institutionId: activeInstitution.id,
                            targetId: s.id,
                            title: `Ticket ${s.ticketCode}`,
                            subtitle: s.eventLabel || activeInstitution.name,
                            metadata: {
                              Detalle: s.summary,
                              Importe: formatCurrencyARS(s.total, cur),
                              Medio: s.paymentMethod,
                            },
                          })
                        }
                        className="p-1 rounded border border-slate-200 dark:border-white/15 cursor-pointer"
                        title="QR Ticket"
                      >
                        <QrCode className="w-3.5 h-3.5 text-emerald-500" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Ticket Imprimible */}
        {printTicket && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <p className="text-[11px] font-mono uppercase text-slate-500">{activeInstitution.name}</p>
                  <h3 className="text-lg font-bold">Comprobante {printTicket.ticketCode}</h3>
                </div>
                <button type="button" onClick={() => setPrintTicket(null)} className="p-1 rounded border border-slate-200 cursor-pointer print:hidden">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <p><strong>Detalle:</strong> {printTicket.summary}</p>
                {printTicket.eventLabel && <p><strong>Evento:</strong> {printTicket.eventLabel}</p>}
                <p><strong>Medio de pago:</strong> {printTicket.paymentMethod}</p>
                <p className="text-base font-bold font-mono pt-2 border-t border-slate-200">
                  Total: {formatCurrencyARS(printTicket.total, cur)}
                </p>
              </div>
              <div className="flex gap-2 pt-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-2 rounded-lg bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Ticket</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (moduleId === 'compras_proveedores') {
    const totalCommitted = purchaseOrders.reduce((a, b) => a + b.amount, 0);
    const pendingOrders = purchaseOrders.filter((o) => o.status !== 'Pagada').length;

    const handleCreateOrder = (e: React.FormEvent) => {
      e.preventDefault();
      if (!poConcept.trim()) return;
      const amt = Math.max(0, Number(poAmount.replace(/\D/g, '')) || 0);
      const po: PurchaseOrderRecord = {
        id: `po_${Date.now()}`,
        code: `OC-2026-${String(93 + purchaseOrders.length).padStart(3, '0')}`,
        supplierName: poSupplier || suppliers[0]?.name || 'Proveedor General',
        concept: poConcept.trim(),
        costCenter: poCenter.trim() || 'General',
        dateISO: new Date().toISOString().slice(0, 10),
        amount: amt,
        status: 'Solicitada',
      };
      onChangeOrders([po, ...purchaseOrders]);
      onSyncItem(`${po.code} · ${po.supplierName}`, `${po.concept} (${po.costCenter})`, po.status, formatCurrencyARS(amt, cur));
      onAudit('Emisión Orden de Compra', `${po.code} · ${po.supplierName} (${formatCurrencyARS(amt, cur)})`);
      setPoConcept('');
      onToast(`Orden de compra ${po.code} emitida.`);
    };

    const handleCreateSupplier = (e: React.FormEvent) => {
      e.preventDefault();
      if (!supName.trim()) return;
      const sup: SupplierRecord = {
        id: `sup_${Date.now()}`,
        name: supName.trim(),
        cuit: supCuit.trim() || '30-00000000-0',
        category: supCat.trim() || 'General',
        contact: supContact.trim() || 'Administración',
        status: 'Activo',
      };
      onChangeSuppliers([sup, ...suppliers]);
      onAudit('Alta Proveedor', `${sup.name} (${sup.cuit})`);
      setSupName('');
      setSupCuit('');
      setSupContact('');
      onToast(`Proveedor ${sup.name} agregado al directorio.`);
    };

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Órdenes de Compra"
            value={purchaseOrders.length}
            accentColor="#3B7DDD"
            visualKey="compra stock"
            indexSeed={0}
            helpId="compras_proveedores.kpi_ordenes"
            icon={<ShoppingBag className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Pendientes de Pago"
            value={pendingOrders}
            accentColor="#C96846"
            visualKey="alerta cuota"
            indexSeed={1}
            helpId="compras_proveedores.kpi_pendientes"
            icon={<Truck className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Monto Comprometido"
            value={formatCurrencyARS(totalCommitted, cur)}
            valueClassName="text-lg sm:text-xl leading-tight"
            accentColor="#C83246"
            visualKey="finanzas prensa"
            indexSeed={2}
            helpId="compras_proveedores.kpi_monto"
            icon={<CheckCircle2 className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Proveedores Activos"
            value={suppliers.length}
            accentColor="#2E8B6D"
            visualKey="campus sede"
            indexSeed={3}
            helpId="compras_proveedores.kpi_proveedores"
            icon={<Handshake className="w-3.5 h-3.5" />}
          />
        </div>

        <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 ${surface} space-y-4 text-xs`}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setProcTab('orders')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                procTab === 'orders' ? 'bg-rose-500 text-white' : 'bg-slate-100 dark:bg-white/5 text-slate-500'
              }`}
            >
              Órdenes de Compra
            </button>
            <button
              type="button"
              onClick={() => setProcTab('suppliers')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                procTab === 'suppliers' ? 'bg-rose-500 text-white' : 'bg-slate-100 dark:bg-white/5 text-slate-500'
              }`}
            >
              Directorio de Proveedores
            </button>
          </div>

          {procTab === 'orders' ? (
            <div className="space-y-4">
              <form onSubmit={handleCreateOrder} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <select
                  value={poSupplier}
                  onChange={(e) => setPoSupplier(e.target.value)}
                  className={`px-3 py-2 rounded-lg border ${inputCls}`}
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={poConcept}
                  onChange={(e) => setPoConcept(e.target.value)}
                  placeholder="Insumos o servicio a comprar *"
                  className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
                />
                <input
                  type="text"
                  value={poAmount}
                  onChange={(e) => setPoAmount(e.target.value)}
                  placeholder="Importe ARS$"
                  className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                />
                <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
                  Emitir OC
                </button>
                <input
                  type="text"
                  value={poCenter}
                  onChange={(e) => setPoCenter(e.target.value)}
                  placeholder="Centro de costos (ej. Smart Gym / Inferiores)"
                  className={`sm:col-span-5 px-3 py-2 rounded-lg border ${inputCls}`}
                />
              </form>

              <div className="space-y-2.5">
                {purchaseOrders.map((po) => (
                  <div key={po.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-mono font-bold text-rose-500">{po.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{po.dateISO}</span>
                        <span aria-hidden="true">·</span>
                        <span>{po.costCenter}</span>
                      </div>
                      <p className="font-semibold text-sm mt-0.5">{po.supplierName} — {po.concept}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold tabular-nums text-sm">{formatCurrencyARS(po.amount, cur)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = PO_STATUSES[(PO_STATUSES.indexOf(po.status) + 1) % PO_STATUSES.length];
                          onChangeOrders(purchaseOrders.map((o) => (o.id === po.id ? { ...o, status: next } : o)));
                          onAudit('Estado Orden Compra', `${po.code} → ${next}`);
                        }}
                        className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold cursor-pointer ${
                          po.status === 'Pagada'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : po.status === 'Aprobada' || po.status === 'Recibida'
                            ? 'bg-sky-500/15 text-sky-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {po.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintPO(po)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/15 cursor-pointer"
                        title="Imprimir OC"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleCreateSupplier} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="Razón Social *"
                  className={`px-3 py-2 rounded-lg border ${inputCls}`}
                />
                <input
                  type="text"
                  value={supCuit}
                  onChange={(e) => setSupCuit(e.target.value)}
                  placeholder="CUIT"
                  className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
                />
                <input
                  type="text"
                  value={supCat}
                  onChange={(e) => setSupCat(e.target.value)}
                  placeholder="Rubro"
                  className={`px-3 py-2 rounded-lg border ${inputCls}`}
                />
                <input
                  type="text"
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                  placeholder="Email / Teléfono"
                  className={`px-3 py-2 rounded-lg border ${inputCls}`}
                />
                <button type="submit" className="px-3 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer">
                  Alta Proveedor
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {suppliers.map((s) => (
                  <div
                    key={s.id}
                    style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
                    className="sp-neon-card p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-rose-500" />
                        {s.name}
                      </span>
                      <span className="text-[11px] text-emerald-500 font-semibold">{s.status}</span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500">CUIT: {s.cuit}</p>
                    <p className="text-slate-500">{s.category} · {s.contact}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {printPO && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <p className="text-[11px] font-mono uppercase text-slate-500">{activeInstitution.name} · Compras</p>
                  <h3 className="text-lg font-bold">Orden de Compra {printPO.code}</h3>
                </div>
                <button type="button" onClick={() => setPrintPO(null)} className="p-1 rounded border border-slate-200 cursor-pointer print:hidden">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p><strong>Proveedor:</strong> {printPO.supplierName}</p>
                <p><strong>Concepto:</strong> {printPO.concept}</p>
                <p><strong>Centro de Costo:</strong> {printPO.costCenter}</p>
                <p><strong>Estado:</strong> {printPO.status} · Fecha {printPO.dateISO}</p>
                <p className="text-base font-mono font-bold pt-2 border-t border-slate-200">
                  Importe: {formatCurrencyARS(printPO.amount, cur)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-2 rounded-lg bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer print:hidden"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Orden</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Default: moduleId === 'patrocinios_sponsors'
  const monthlySponsorRev = sponsors.reduce((a, b) => a + b.monthlyValue, 0);
  const sponsorChart = sponsors.map((s) => ({
    marca: s.brand,
    Mensual: s.monthlyValue,
  }));

  const handleAddSponsor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spBrand.trim()) return;
    const monthly = Math.max(0, Number(spMonthly.replace(/\D/g, '')) || 0);
    const items = spDeliverables
      .split('+')
      .map((x) => x.trim())
      .filter(Boolean)
      .map((label) => ({ label, done: false }));
    const created: SponsorContractRecord = {
      id: `spn_${Date.now()}`,
      brand: spBrand.trim(),
      tier: spTier,
      monthlyValue: monthly,
      totalContractValue: monthly * 12,
      validUntilISO: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
      deliverables: items.length ? items : [{ label: 'Presencia de marca institucional', done: false }],
      status: 'Vigente',
    };
    onChangeSponsors([created, ...sponsors]);
    onSyncItem(`${created.brand} (${created.tier})`, spDeliverables, 'Vigente', formatCurrencyARS(monthly, cur));
    onAudit('Alta Sponsor', `${created.brand} (${formatCurrencyARS(monthly, cur)}/mes)`);
    setSpBrand('');
    onToast(`Contrato con ${created.brand} registrado.`);
  };

  const handleToggleDeliverable = (sponsorId: string, idx: number) => {
    onChangeSponsors(
      sponsors.map((s) =>
        s.id === sponsorId
          ? {
              ...s,
              deliverables: s.deliverables.map((d, i) => (i === idx ? { ...d, done: !d.done } : d)),
            }
          : s
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Sponsors Activos"
          value={sponsors.length}
          accentColor="#3B7DDD"
          visualKey="sponsor matchday"
          indexSeed={0}
          helpId="patrocinadores.kpi_activos"
          icon={<Handshake className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Ingreso Mensual Sponsors"
          value={formatCurrencyARS(monthlySponsorRev, cur)}
          valueClassName="text-lg sm:text-xl leading-tight"
          accentColor="#2E8B6D"
          visualKey="ingreso finanzas"
          indexSeed={1}
          helpId="patrocinadores.kpi_ingreso"
          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Por Renovar"
          value={sponsors.filter((s) => s.status === 'Por Renovar').length}
          accentColor="#C96846"
          visualKey="alerta contrato"
          indexSeed={2}
          helpId="patrocinadores.kpi_renovar"
          icon={<ShoppingBag className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Contraprestaciones"
          value={`${sponsors.reduce((acc, s) => acc + s.deliverables.filter((d) => d.done).length, 0)}/${sponsors.reduce((acc, s) => acc + s.deliverables.length, 0)}`}
          accentColor="#735EC2"
          visualKey="trofeo copa"
          indexSeed={3}
          helpId="patrocinadores.kpi_contraprestaciones"
          icon={<QrCode className="w-3.5 h-3.5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-2 p-5 ${surface} space-y-4 text-xs`}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Handshake className="w-4 h-4 text-rose-500" />
            <span>Acuerdos Comerciales & Entregables de Marca</span>
          </h3>

          <form onSubmit={handleAddSponsor} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              type="text"
              required
              value={spBrand}
              onChange={(e) => setSpBrand(e.target.value)}
              placeholder="Marca / Empresa *"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <select
              value={spTier}
              onChange={(e) => setSpTier(e.target.value)}
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            >
              <option>Sponsor Principal Camiseta</option>
              <option>Manga / Short Oficial</option>
              <option>Cartelería Estadio & Smart Gym</option>
              <option>Sponsor Digital & Streaming</option>
            </select>
            <input
              type="text"
              value={spDeliverables}
              onChange={(e) => setSpDeliverables(e.target.value)}
              placeholder="Entregables separados por +"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={spMonthly}
              onChange={(e) => setSpMonthly(e.target.value)}
              placeholder="Canon mensual ARS$"
              className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
            <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
              Registrar
            </button>
          </form>

          <div className="space-y-3">
            {sponsors.map((s) => (
              <div key={s.id} className="p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">{s.brand}</p>
                    <p className="text-[11px] text-slate-500">
                      {s.tier} · Vence {s.validUntilISO} · Anual {formatCurrencyARS(s.totalContractValue, cur)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-emerald-500 text-sm">
                      {formatCurrencyARS(s.monthlyValue, cur)}/mes
                    </p>
                    <span className={`text-[11px] font-semibold ${s.status === 'Vigente' ? 'text-emerald-500' : 'text-amber-400'}`}>
                      {s.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                  <p className="font-semibold text-[11px] text-slate-500">Checklist de Contraprestaciones:</p>
                  <div className="flex flex-wrap gap-2">
                    {s.deliverables.map((del, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleToggleDeliverable(s.id, idx)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] flex items-center gap-1 cursor-pointer ${
                          del.done
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500 font-semibold'
                            : 'border-slate-200 dark:border-white/15 text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{del.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 ${surface} space-y-3`}>
          <h3 className="text-sm font-semibold">Aporte Mensual por Sponsor</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sponsorChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                <XAxis dataKey="marca" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="Mensual" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
