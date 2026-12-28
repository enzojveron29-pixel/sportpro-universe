import React, { useMemo, useState } from 'react';
import {
  Hash,
  Plus,
  Printer,
  Search,
  Shirt,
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
  KIT_SIZES,
  KitDeliveryRecord,
  KitDeliveryStatus,
  KitSize,
  KitStockRow,
} from '../../../lib/instalacionesUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface EquipacionesKitTabProps {
  deliveries: KitDeliveryRecord[];
  stock: KitStockRow[];
  onChangeDeliveries: (next: KitDeliveryRecord[]) => void;
  onChangeStock: (next: KitStockRow[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const KIT_STATUSES: KitDeliveryStatus[] = ['Entregado', 'Pendiente', 'Devuelto', 'Lavandería'];

export const EquipacionesKitTab: React.FC<EquipacionesKitTabProps> = ({
  deliveries,
  stock,
  onChangeDeliveries,
  onChangeStock,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution } = useSportPro();

  const [viewMode, setViewMode] = useState<'deliveries' | 'dorsales' | 'stock'>('deliveries');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | KitDeliveryStatus>('Todos');

  const [playerName, setPlayerName] = useState('');
  const [category, setCategory] = useState('Primera');
  const [dorsal, setDorsal] = useState('11');
  const [size, setSize] = useState<KitSize>('L');
  const [kitName, setKitName] = useState('Kit Competencia 2026');
  const [pieces, setPieces] = useState('Titular + Alternativa + Short');

  const [printKit, setPrintKit] = useState<KitDeliveryRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deliveries.filter((d) => {
      if (statusFilter !== 'Todos' && d.status !== statusFilter) return false;
      if (q && !`${d.playerName} ${d.dorsal} ${d.category} ${d.receiptCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [deliveries, statusFilter, search]);

  const occupiedDorsals = useMemo(() => {
    const map = new Map<string, KitDeliveryRecord>();
    deliveries.forEach((d) => {
      if (d.status !== 'Devuelto') map.set(d.dorsal, d);
    });
    return map;
  }, [deliveries]);

  const sizeDemandChart = useMemo(() => {
    return KIT_SIZES.map((sz) => ({
      Talle: sz,
      Entregados: deliveries.filter((d) => d.size === sz).length,
      Stock: stock.reduce((acc, s) => acc + (s.stockBySize[sz] || 0), 0),
    }));
  }, [deliveries, stock]);

  const kpis = useMemo(() => {
    const delivered = deliveries.filter((d) => d.status === 'Entregado').length;
    const pending = deliveries.filter((d) => d.status === 'Pendiente').length;
    const laundry = deliveries.filter((d) => d.status === 'Lavandería').length;
    const totalStock = stock.reduce(
      (acc, row) => acc + KIT_SIZES.reduce((s, sz) => s + (row.stockBySize[sz] || 0), 0),
      0
    );
    return { delivered, pending, laundry, totalStock };
  }, [deliveries, stock]);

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

  const handleDeliverKit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    const cleanDorsal = dorsal.trim() || String(deliveries.length + 1);
    const conflict = deliveries.find(
      (d) => d.dorsal === cleanDorsal && d.category === category && d.status !== 'Devuelto'
    );
    if (conflict) {
      onToast(`Dorsal #${cleanDorsal} ya asignado en ${category} a ${conflict.playerName}.`);
      return;
    }

    const rec: KitDeliveryRecord = {
      id: `kit_${Date.now()}`,
      playerName: playerName.trim(),
      category: category.trim() || 'Primera',
      dorsal: cleanDorsal,
      size,
      kitName: kitName.trim() || 'Kit Oficial',
      pieces: pieces.trim() || 'Conjunto completo',
      deliveredDateISO: new Date().toISOString().slice(0, 10),
      status: 'Entregado',
      receiptCode: `ROP-${910 + deliveries.length}`,
    };

    onChangeDeliveries([rec, ...deliveries]);
    onSyncItem(
      `${rec.playerName} — Dorsal #${rec.dorsal}`,
      `${rec.kitName} · Talle ${rec.size} · ${rec.category}`,
      'Entregado',
      `Talle ${rec.size}`
    );
    onAudit('Entrega Equipación', `${rec.receiptCode} · ${rec.playerName} (#${rec.dorsal}, Talle ${rec.size})`);
    setPlayerName('');
    onToast(`Kit entregado a ${rec.playerName} (#${rec.dorsal}).`);
  };

  const handleRotateStatus = (rec: KitDeliveryRecord) => {
    const nextStatus = KIT_STATUSES[(KIT_STATUSES.indexOf(rec.status) + 1) % KIT_STATUSES.length];
    onChangeDeliveries(
      deliveries.map((d) => (d.id === rec.id ? { ...d, status: nextStatus } : d))
    );
    onAudit('Estado Ropero', `${rec.playerName} (#${rec.dorsal}) → ${nextStatus}`);
  };

  const handleAdjustGarmentStock = (rowId: string, sz: KitSize, delta: number) => {
    onChangeStock(
      stock.map((row) =>
        row.id === rowId
          ? {
              ...row,
              stockBySize: {
                ...row.stockBySize,
                [sz]: Math.max(0, (row.stockBySize[sz] || 0) + delta),
              },
            }
          : row
      )
    );
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Kits Entregados"
          value={kpis.delivered}
          subtitle="Con dorsal asignado"
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="indumentaria fútbol matchday"
          indexSeed={0}
          helpId="equipaciones_kit.kpi_entregados"
          icon={<Shirt className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Pendientes / Lavandería"
          value={kpis.pending + kpis.laundry}
          subtitle={`${kpis.pending} por entregar · ${kpis.laundry} en lavado`}
          subtitleAccent
          accentColor="#C96846"
          visualKey="alerta vestuario"
          indexSeed={1}
          helpId="equipaciones_kit.kpi_lavanderia"
          icon={<Printer className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Prendas en Ropero"
          value={kpis.totalStock}
          subtitle="Stock talles XS–XXL"
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="stock gym"
          indexSeed={2}
          helpId="equipaciones_kit.kpi_stock"
          icon={<Hash className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Dorsales Ocupados"
          value={occupiedDorsals.size}
          subtitle="Control anti-duplicados"
          subtitleAccent
          accentColor="#C83246"
          visualKey="torneo dorsal"
          indexSeed={3}
          helpId="equipaciones_kit.kpi_dorsales"
          icon={<Shirt className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Mode Switcher */}
      <div className={`p-4 ${surface} space-y-4`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('deliveries')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'deliveries'
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              Entregas & Kits
            </button>
            <button
              type="button"
              onClick={() => setViewMode('dorsales')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'dorsales'
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              Mapa de Dorsales (1–30)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('stock')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'stock'
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              Stock de Ropero por Talle
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Jugador, dorsal o remito..."
              className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
            />
          </div>
        </div>

        {viewMode === 'deliveries' && (
          <div className="space-y-4">
            <form onSubmit={handleDeliverKit} className="grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs">
              <input
                type="text"
                required
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Jugador / Socio *"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Categoría"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as KitSize)}
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              >
                {KIT_SIZES.map((sz) => (
                  <option key={sz} value={sz}>Talle {sz}</option>
                ))}
              </select>
              <input
                type="text"
                value={dorsal}
                onChange={(e) => setDorsal(e.target.value)}
                placeholder="Dorsal #"
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Entregar Kit</span>
              </button>
              <input
                type="text"
                value={kitName}
                onChange={(e) => setKitName(e.target.value)}
                placeholder="Nombre del Kit"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={pieces}
                onChange={(e) => setPieces(e.target.value)}
                placeholder="Prendas incluidas"
                className={`sm:col-span-4 px-3 py-2 rounded-lg border ${inputCls}`}
              />
            </form>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['Todos', ...KIT_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                    statusFilter === st
                      ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-semibold'
                      : 'border-slate-200 dark:border-white/10 text-slate-500'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {filtered.map((k) => (
                <div
                  key={k.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-rose-500">#{k.dorsal}</span>
                      <span className="font-bold text-sm truncate">{k.playerName}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-[11px]">{k.category}</span>
                    </div>
                    <p className="text-slate-500 truncate">
                      {k.receiptCode} · Talle {k.size} · {k.kitName} ({k.pieces})
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRotateStatus(k)}
                      className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-semibold cursor-pointer ${
                        k.status === 'Entregado'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : k.status === 'Lavandería'
                          ? 'bg-sky-500/15 text-sky-400'
                          : 'bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      {k.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintKit(k)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                      title="Comprobante de Entrega"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {viewMode === 'dorsales' && (
          <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-10 gap-2 text-xs">
            {Array.from({ length: 30 }, (_, idx) => String(idx + 1)).map((num) => {
              const owner = occupiedDorsals.get(num);
              return (
                <div
                  key={num}
                  className={`p-2.5 rounded-xl border text-center space-y-0.5 ${
                    owner
                      ? 'border-rose-500/40 bg-rose-500/10'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  <p className="font-mono font-bold text-sm flex items-center justify-center gap-0.5">
                    <Hash className="w-3 h-3 text-rose-500" />
                    {num}
                  </p>
                  <p className="text-[10px] truncate text-slate-500">
                    {owner ? owner.playerName.split(' ')[0] : 'Libre'}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {viewMode === 'stock' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5 text-xs">
              {stock.map((row) => (
                <div key={row.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Shirt className="w-3.5 h-3.5 text-rose-500" />
                      {row.garment}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">Temp. {row.season}</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {KIT_SIZES.map((sz) => (
                      <div key={sz} className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-center space-y-1">
                        <p className="font-mono text-[11px] text-slate-500">{sz}</p>
                        <p className="font-mono font-bold tabular-nums text-sm">{row.stockBySize[sz]}</p>
                        <div className="flex justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleAdjustGarmentStock(row.id, sz, -1)}
                            className="w-5 h-5 rounded border border-slate-200 dark:border-white/15 cursor-pointer"
                          >
                            -
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustGarmentStock(row.id, sz, 1)}
                            className="w-5 h-5 rounded border border-slate-200 dark:border-white/15 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
              <h4 className="text-xs font-semibold">Stock Disponible vs Kits Entregados por Talle</h4>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sizeDemandChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                    <XAxis dataKey="Talle" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Bar dataKey="Stock" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Entregados" fill="#C83246" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Comprobante de Entrega */}
      {printKit && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  {activeInstitution.name} · Ropero y Utilería
                </p>
                <h3 className="text-lg font-bold mt-0.5">Remito de Entrega de Indumentaria</h3>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintKit(null)}
                  className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="text-slate-500">Comprobante</p>
                <p className="font-mono font-bold">{printKit.receiptCode}</p>
              </div>
              <div>
                <p className="text-slate-500">Fecha Entrega</p>
                <p className="font-mono font-bold">{printKit.deliveredDateISO}</p>
              </div>
              <div>
                <p className="text-slate-500">Jugador / Socio</p>
                <p className="font-bold">{printKit.playerName}</p>
              </div>
              <div>
                <p className="text-slate-500">Categoría / Dorsal</p>
                <p className="font-mono font-bold">{printKit.category} · #{printKit.dorsal}</p>
              </div>
              <div>
                <p className="text-slate-500">Talle</p>
                <p className="font-mono font-bold">Talle {printKit.size}</p>
              </div>
              <div>
                <p className="text-slate-500">Kit</p>
                <p className="font-semibold">{printKit.kitName}</p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Detalle de Prendas</p>
                <p className="font-medium mt-0.5">{printKit.pieces}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-6 text-[11px] text-slate-500">
              <div className="border-t border-slate-300 pt-1 text-center">Firma Utilero / Ropero</div>
              <div className="border-t border-slate-300 pt-1 text-center">Firma Receptor ({printKit.playerName})</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
