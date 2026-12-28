import React, { useState } from 'react';
import {
  Award,
  Building2,
  CalendarClock,
  CheckCircle2,
  HeartHandshake,
  Landmark,
  MapPin,
  Package,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. ÁREA 42: Red de Padrinos & Fondo de Becas Solidarias
   ============================================================================ */
interface ScholarshipPair {
  id: string;
  scholarName: string;
  discipline: string;
  sponsorName: string;
  monthlySupport: number;
  schoolAttendanceOk: boolean;
  covered: boolean;
}

export const SocPadrinosBecasSolidariasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [pairs, setPairs] = useScopedState<ScholarshipPair[]>(`sp_v2_padrinos_${scopeKey}`, []);

  const [scholarName, setScholarName] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [monthlySupport, setMonthlySupport] = useState(0);

  const coveredCount = pairs.filter((p) => p.covered).length;
  const totalMonthlyPool = pairs.filter((p) => p.covered).reduce((a, b) => a + b.monthlySupport, 0);

  const addPair = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scholarName.trim()) return;
    setPairs((p) => [
      {
        id: `sp-${Date.now()}`,
        scholarName: scholarName.trim(),
        discipline,
        sponsorName: sponsorName.trim() || 'Pendiente de Padrino',
        monthlySupport,
        schoolAttendanceOk: true,
        covered: Boolean(sponsorName.trim()),
      },
      ...p,
    ]);
    setScholarName('');
    setSponsorName('');
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <HeartHandshake className="w-7 h-7 text-emerald-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Red de Padrinos CAV & Fondo de Becas Juveniles</h2>
            <p className="text-xs text-slate-400">Emparejamiento solidario entre socios/empresas padrinos y jóvenes becados con seguimiento escolar</p>
          </div>
        </div>
        <div className="flex gap-5">
          <div className="text-right">
            <p className="text-[11px] uppercase text-slate-400">Becas Cubiertas</p>
            <p className="text-lg font-bold font-mono tabular-nums text-emerald-400">{coveredCount} / {pairs.length}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase text-slate-400">Fondo Mensual Activo</p>
            <p className="text-lg font-bold font-mono tabular-nums">{formatARS(totalMonthlyPool)}</p>
          </div>
        </div>
      </div>

      <form onSubmit={addPair} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end ${cardCls}`}>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Joven Becado / Categoría</label>
          <input value={scholarName} onChange={(e) => setScholarName(e.target.value)} placeholder="Ej: N. Barrios (Cat. 2013)" className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Disciplina</label>
          <input value={discipline} onChange={(e) => setDiscipline(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Padrino Asignado (opcional)</label>
          <input value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} placeholder="Dejar vacío si busca padrino" className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Cuota Cubierta (ARS)</label>
          <input type="number" value={monthlySupport} onChange={(e) => setMonthlySupport(Number(e.target.value))} className={`w-full rounded-lg border px-3 py-2 text-xs tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
          + Sumar al Programa
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pairs.map((pair) => (
          <div key={pair.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${pair.covered ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                {pair.covered ? 'Beca Apadrinada' : 'Busca Padrino'}
              </span>
              <span className="font-mono font-bold text-xs tabular-nums">{formatARS(pair.monthlySupport)}/mes</span>
            </div>
            <div>
              <p className="font-bold text-sm">{pair.scholarName}</p>
              <p className="text-xs text-slate-400">{pair.discipline}</p>
            </div>
            <div className={`p-2.5 rounded-xl text-xs ${isDark ? 'bg-slate-950/60' : 'bg-slate-50'}`}>
              <p className="text-[10px] uppercase text-slate-400">Padrino</p>
              <p className="font-semibold mt-0.5">{pair.sponsorName}</p>
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setPairs((p) => p.map((x) => (x.id === pair.id ? { ...x, covered: !x.covered } : x)))}
                className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
              >
                {pair.covered ? 'Liberar Cupo' : 'Confirmar Padrino'}
              </button>
              <button
                type="button"
                onClick={() => setPairs((p) => p.map((x) => (x.id === pair.id ? { ...x, schoolAttendanceOk: !x.schoolAttendanceOk } : x)))}
                className={`text-[11px] px-2 py-1 rounded-lg cursor-pointer ${pair.schoolAttendanceOk ? 'bg-sky-500/15 text-sky-400' : 'bg-rose-500/15 text-rose-400'}`}
              >
                {pair.schoolAttendanceOk ? 'Escolaridad OK' : 'Revisar Boletín'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   2. ÁREA 42: Ropería Comunitaria, Banco de Botines & Merendero Barrial
   ============================================================================ */
interface SizeStock {
  size: string;
  bootsQty: number;
  kitsQty: number;
}

export const SocRoperoSolidarioBarrioView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [sizes, setSizes] = useScopedState<SizeStock[]>(`sp_v2_ropero_talles_${scopeKey}`, []);
  const [meriendaGoal, setMeriendaGoal] = useScopedState<number>(`sp_v2_merienda_goal_${scopeKey}`, 0);
  const [meriendaServed, setMeriendaServed] = useScopedState<number>(`sp_v2_merienda_served_${scopeKey}`, 0);

  const adjust = (size: string, field: 'bootsQty' | 'kitsQty', delta: number) => {
    setSizes((prev) => prev.map((s) => (s.size === size ? { ...s, [field]: Math.max(0, s[field] + delta) } : s)));
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Package className="w-7 h-7 text-amber-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Banco Solidario de Botines por Talle & Merendero Post-Entreno</h2>
            <p className="text-xs text-slate-400">Stock rápido de calzado deportivo e indumentaria reciclada + control diario de raciones barriales</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-bold tabular-nums px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400">
            {sizes.reduce((a, b) => a + b.bootsQty, 0)} Pares Disponibles
          </span>
        </div>
      </div>

      {/* Footwear & Kit Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {sizes.map((s) => (
          <div key={s.size} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <p className="font-display font-bold text-base text-center">{s.size}</p>
            <div className={`p-2.5 rounded-xl ${isDark ? 'bg-slate-950/60' : 'bg-slate-50'}`}>
              <p className="text-[11px] text-slate-400 text-center">Botines / Zapatillas</p>
              <div className="flex items-center justify-between mt-1.5">
                <button type="button" onClick={() => adjust(s.size, 'bootsQty', -1)} className="w-7 h-7 rounded-lg border border-slate-700 font-bold cursor-pointer">-</button>
                <span className="font-mono font-bold text-base tabular-nums">{s.bootsQty}</span>
                <button type="button" onClick={() => adjust(s.size, 'bootsQty', 1)} className="w-7 h-7 rounded-lg bg-amber-600 text-white font-bold cursor-pointer">+</button>
              </div>
            </div>
            <div className={`p-2.5 rounded-xl ${isDark ? 'bg-slate-950/60' : 'bg-slate-50'}`}>
              <p className="text-[11px] text-slate-400 text-center">Camisetas / Conjuntos</p>
              <div className="flex items-center justify-between mt-1.5">
                <button type="button" onClick={() => adjust(s.size, 'kitsQty', -1)} className="w-7 h-7 rounded-lg border border-slate-700 font-bold cursor-pointer">-</button>
                <span className="font-mono font-bold text-base tabular-nums">{s.kitsQty}</span>
                <button type="button" onClick={() => adjust(s.size, 'kitsQty', 1)} className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">+</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Merendero Rations Counter */}
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="space-y-1">
          <h3 className="font-bold text-sm">Jornada Merendero Juvenil — Raciones Entregadas</h3>
          <p className="text-xs text-slate-400">Meta semanal: {meriendaGoal} vasos de leche fortificada + fruta</p>
          <div className="w-72 h-2.5 rounded-full bg-slate-800 overflow-hidden mt-2">
            <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, Math.round((meriendaServed / Math.max(1, meriendaGoal)) * 100))}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMeriendaServed((v) => Math.max(0, v - 5))} className="px-3 py-2 rounded-xl border border-slate-700 text-xs font-bold cursor-pointer">-5</button>
          <span className="font-mono font-bold text-xl tabular-nums">{meriendaServed} / {meriendaGoal}</span>
          <button type="button" onClick={() => setMeriendaServed((v) => v + 5)} className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">+5 Raciones</button>
          <input
            type="number"
            value={meriendaGoal}
            onChange={(e) => setMeriendaGoal(Math.max(10, Number(e.target.value)))}
            className={`w-20 rounded-xl border px-2.5 py-2 text-xs font-mono tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
            title="Meta raciones"
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. ÁREA 43: Alquiler de Salones, Quinchos & Cumpleaños Deportivos
   ============================================================================ */
interface VenueBooking {
  id: string;
  space: string;
  eventTitle: string;
  dateSlot: string;
  totalPrice: number;
  depositPaid: number;
  cleaningChecked: boolean;
}

export const EvtAlquilerSalonesQuinchosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [bookings, setBookings] = useScopedState<VenueBooking[]>(`sp_v2_salones_${scopeKey}`, []);
  const [space, setSpace] = useState('Quincho Parrillero 1');
  const [eventTitle, setEventTitle] = useState('');
  const [dateSlot, setDateSlot] = useState('');
  const [totalPrice, setTotalPrice] = useState(0);
  const [depositPaid, setDepositPaid] = useState(0);

  const addBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    setBookings((p) => [{ id: `sal-${Date.now()}`, space, eventTitle: eventTitle.trim(), dateSlot, totalPrice, depositPaid, cleaningChecked: false }, ...p]);
    setEventTitle('');
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <CalendarClock className="w-7 h-7 text-indigo-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Agenda de Salones, Quinchos & Cumpleaños Deportivos</h2>
            <p className="text-xs text-slate-400">Control de señas, saldo a cobrar al ingreso y entrega limpia de instalaciones</p>
          </div>
        </div>
      </div>

      <form onSubmit={addBooking} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end ${cardCls}`}>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Espacio</label>
          <select value={space} onChange={(e) => setSpace(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}>
            <option>Quincho Parrillero 1</option>
            <option>Quincho Norte 2</option>
            <option>SUM Salón Centenario</option>
            <option>Pack Cumpleaños + Cancha</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] text-slate-400 block mb-1">Evento / Anfitrión</label>
          <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Ej: Cumpleaños Sub-12 Lucía" className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Total / Seña (ARS)</label>
          <div className="flex gap-1.5">
            <input type="number" value={totalPrice} onChange={(e) => setTotalPrice(Number(e.target.value))} className={`w-1/2 rounded-lg border px-2 py-2 text-xs tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            <input type="number" value={depositPaid} onChange={(e) => setDepositPaid(Number(e.target.value))} className={`w-1/2 rounded-lg border px-2 py-2 text-xs tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
          <Plus className="w-3.5 h-3.5 inline mr-1" /> Reservar
        </button>
      </form>

      <div className="space-y-3">
        {bookings.map((b) => {
          const pct = Math.min(100, Math.round((b.depositPaid / Math.max(1, b.totalPrice)) * 100));
          const remaining = Math.max(0, b.totalPrice - b.depositPaid);
          return (
            <div key={b.id} className={`rounded-2xl border p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center ${cardCls}`}>
              <div className="lg:col-span-5">
                <span className="text-[11px] font-bold text-indigo-400 uppercase">{b.space} · {b.dateSlot}</span>
                <p className="font-bold text-sm mt-0.5">{b.eventTitle}</p>
              </div>
              <div className="lg:col-span-4 space-y-1.5">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span>Seña: {formatARS(b.depositPaid)} ({pct}%)</span>
                  <span className={remaining === 0 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                    Saldo: {formatARS(remaining)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div className={`h-full ${remaining === 0 ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="lg:col-span-3 flex flex-wrap items-center justify-end gap-2">
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setBookings((p) => p.map((x) => (x.id === b.id ? { ...x, depositPaid: x.totalPrice } : x)))}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Saldar 100%
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBookings((p) => p.map((x) => (x.id === b.id ? { ...x, cleaningChecked: !x.cleaningChecked } : x)))}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    b.cleaningChecked ? 'bg-sky-500/20 text-sky-400' : 'border border-slate-700 text-slate-400'
                  }`}
                >
                  {b.cleaningChecked ? 'Depósito/Limpieza OK' : 'Pendiente Limpieza'}
                </button>
                <button type="button" onClick={() => setBookings((p) => p.filter((x) => x.id !== b.id))} className="text-slate-500 hover:text-rose-400 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   4. ÁREA 43: Stands de Feria, Concesiones Foodtrucks & Carga Eléctrica
   ============================================================================ */
interface FairBooth {
  code: string;
  vendor: string;
  category: 'Gastronomía / Foodtruck' | 'Sponsor Activación' | 'Kiosco Oficial';
  kwLoad: number;
  foodSafetyOk: boolean;
  canonFee: number;
}

export const EvtConcesionesSponsorsStandsView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [booths, setBooths] = useScopedState<FairBooth[]>(`sp_v2_fair_booths_${scopeKey}`, []);

  const totalKw = booths.reduce((a, b) => a + b.kwLoad, 0);
  const maxBoardKw = 22;

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <ShoppingBag className="w-7 h-7 text-amber-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Plano Operativo de Feria, Foodtrucks & Tablero Eléctrico de Predio</h2>
            <p className="text-xs text-slate-400">Habilitación bromatológica por puesto, canon recaudado y control de demanda kW por tablero</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] text-slate-400 flex items-center justify-end gap-1"><Zap className="w-3 h-3 text-amber-400" /> Carga Tablero</p>
            <p className="font-mono font-bold text-sm tabular-nums">{totalKw.toFixed(1)} / {maxBoardKw} kW</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Canon Jornada</p>
            <p className="font-mono font-bold text-sm tabular-nums text-emerald-400">{formatARS(booths.reduce((a, b) => a + b.canonFee, 0))}</p>
          </div>
        </div>
      </div>

      {/* Booth Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {booths.map((b) => (
          <div key={b.code} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono font-black text-xs px-2.5 py-1 rounded bg-slate-800 text-amber-400">{b.code}</span>
              <span className="text-xs font-mono font-bold tabular-nums">{formatARS(b.canonFee)}</span>
            </div>
            <div>
              <p className="font-bold text-sm">{b.vendor}</p>
              <p className="text-xs text-slate-400">{b.category}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/50">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono tabular-nums text-slate-300">{b.kwLoad.toFixed(1)} kW</span>
                <button
                  type="button"
                  onClick={() => setBooths((p) => p.map((x) => (x.code === b.code ? { ...x, kwLoad: +(x.kwLoad + 0.5).toFixed(1) } : x)))}
                  className="px-2 py-0.5 rounded border border-slate-700 text-[11px] cursor-pointer"
                >
                  +0.5kW
                </button>
              </div>
              <button
                type="button"
                onClick={() => setBooths((p) => p.map((x) => (x.code === b.code ? { ...x, foodSafetyOk: !x.foodSafetyOk } : x)))}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  b.foodSafetyOk ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {b.foodSafetyOk ? 'Bromatología / Seguro OK' : 'Falta Habilitación'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   5. ÁREA 44: Padrón de Vitalicios, Subcomisiones & Peñas
   ============================================================================ */
interface HonoraryMember {
  id: string;
  name: string;
  memberNumber: string;
  yearsActive: number;
  chapterOrRole: string;
  medalAwarded: boolean;
}

export const PatVitaliciosSubcomisionesPenasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [members, setMembers] = useScopedState<HonoraryMember[]>(`sp_v2_vitalicios_${scopeKey}`, []);

  const [name, setName] = useState('');
  const [memberNumber, setMemberNumber] = useState('');
  const [yearsActive, setYearsActive] = useState(0);
  const [chapterOrRole, setChapterOrRole] = useState('');

  const addMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setMembers((p) => [{ id: `vit-${Date.now()}`, name: name.trim(), memberNumber, yearsActive, chapterOrRole, medalAwarded: false }, ...p]);
    setName('');
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Landmark className="w-7 h-7 text-amber-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Padrón de Socios Vitalicios, Subcomisiones & Red de Peñas</h2>
            <p className="text-xs text-slate-400">Reconocimientos por 30/50 años de antigüedad institucional y directorio oficial de filiales</p>
          </div>
        </div>
      </div>

      <form onSubmit={addMember} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end ${cardCls}`}>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Socio / Peña</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre completo o Filial" className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">N° Carnet / Filial</label>
          <input value={memberNumber} onChange={(e) => setMemberNumber(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Años Antigüedad</label>
          <input type="number" value={yearsActive} onChange={(e) => setYearsActive(Number(e.target.value))} className={`w-full rounded-lg border px-3 py-2 text-xs tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Subcomisión / Referencia</label>
          <input value={chapterOrRole} onChange={(e) => setChapterOrRole(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer">
          + Incorporar
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {members.map((m) => (
          <div key={m.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-slate-400">{m.memberNumber}</span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[11px] font-bold tabular-nums">
                {m.yearsActive} años
              </span>
            </div>
            <div>
              <p className="font-bold text-base">{m.name}</p>
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-1"><Users className="w-3.5 h-3.5" /> {m.chapterOrRole}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/50">
              <button
                type="button"
                onClick={() => setMembers((p) => p.map((x) => (x.id === m.id ? { ...x, medalAwarded: !x.medalAwarded } : x)))}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  m.medalAwarded ? 'bg-emerald-500/20 text-emerald-400' : 'border border-slate-700 text-slate-300'
                }`}
              >
                <Award className="w-3.5 h-3.5" /> {m.medalAwarded ? 'Medalla Entregada' : 'Agendar Distinción'}
              </button>
              <button type="button" onClick={() => setMembers((p) => p.filter((x) => x.id !== m.id))} className="text-slate-500 hover:text-rose-400 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   6. ÁREA 44: Museo Histórico, Vitrinas de Trofeos & Visitas Guiadas
   ============================================================================ */
interface TrophyVitrine {
  id: string;
  vitrineCode: string;
  title: string;
  year: string;
  captainOrCoach: string;
  qrPlaqueActive: boolean;
  condition: 'Exhibición Permanente' | 'Restauración';
}

export const PatMuseoTrofeosArchivoView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [vitrines, setVitrines] = useScopedState<TrophyVitrine[]>(`sp_v2_museo_vitrines_${scopeKey}`, []);
  const [nextTour, setNextTour] = useScopedState<string>(`sp_v2_museo_tour_${scopeKey}`, '');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Trophy className="w-7 h-7 text-amber-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Museo Histórico CAV: Vitrinas, Placas QR & Archivo de Trofeos</h2>
            <p className="text-xs text-slate-400">Curaduría patrimonial del club, activación de audioguías QR y agenda de recorridos escolares</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Building2 className="w-4 h-4 text-amber-400" />
          <input
            value={nextTour}
            onChange={(e) => setNextTour(e.target.value)}
            className={`w-72 rounded-xl border px-3 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
            title="Próxima visita guiada"
          />
        </div>
      </div>

      {/* Curated Trophy Vitrines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {vitrines.map((v) => (
          <div key={v.id} className={`rounded-2xl border p-5 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-400">{v.vitrineCode} · {v.year}</span>
              <span className={`text-[11px] font-semibold ${v.condition === 'Exhibición Permanente' ? 'text-emerald-400' : 'text-amber-400'}`}>
                {v.condition}
              </span>
            </div>
            <div>
              <p className="font-display font-bold text-base">{v.title}</p>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {v.captainOrCoach}</p>
            </div>
            <div className="pt-2 border-t border-slate-800/50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setVitrines((p) => p.map((x) => (x.id === v.id ? { ...x, qrPlaqueActive: !x.qrPlaqueActive } : x)))}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  v.qrPlaqueActive ? 'bg-sky-500/20 text-sky-400' : 'border border-slate-700 text-slate-400'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" /> {v.qrPlaqueActive ? 'Placa QR Activa' : 'Sin Placa QR'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setVitrines((p) =>
                    p.map((x) =>
                      x.id === v.id
                        ? { ...x, condition: x.condition === 'Exhibición Permanente' ? 'Restauración' : 'Exhibición Permanente' }
                        : x
                    )
                  )
                }
                className="text-xs text-slate-400 hover:text-amber-400 cursor-pointer flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Cambiar Estado
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
