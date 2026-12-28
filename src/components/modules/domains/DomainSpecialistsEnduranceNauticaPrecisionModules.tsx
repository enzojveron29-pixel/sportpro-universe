import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Crosshair,
  Flag,
  Gauge,
  LifeBuoy,
  Shield,
  Target,
  Trash2,
  TrendingUp,
  Waves,
  Wind,
  Wrench,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. ÁREA 35: Escuela de Arqueros (Arco Interactivo por Zonas + Reflejos)
   ============================================================================ */
interface GkZoneSpec {
  zoneId: string;
  label: string;
  drill: string;
  reactionMs: number;
  savesPct: number;
}

export const EspArquerosSesionesReactivosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [zones, setZones] = useScopedState<GkZoneSpec[]>(`sp_v2_gk_zones_${scopeKey}`, []);
  const [selZone, setSelZone] = useState('');
  const active = zones.find((z) => z.zoneId === selZone) ?? zones[0];

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Shield className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Laboratorio de Arqueros: Matriz de Arco & Tiempo de Reacción</h2>
            <p className="text-xs text-slate-400">Hacé clic en cualquier sector del arco para ajustar trabajo específico y % de eficacia</p>
          </div>
        </div>
      </div>

      {/* Interactive Goal Frame */}
      <div className={`rounded-2xl border p-5 ${cardCls}`}>
        <div className="border-t-4 border-x-4 border-rose-500/70 rounded-t-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-emerald-950/35">
          {zones.map((z) => {
            const isSel = z.zoneId === selZone;
            return (
              <button
                key={z.zoneId}
                type="button"
                onClick={() => setSelZone(z.zoneId)}
                className={`rounded-xl border p-3.5 text-left cursor-pointer transition ${isSel ? 'bg-rose-600 text-white border-rose-400' : isDark ? 'bg-slate-900/90 border-slate-700 hover:border-rose-500/50' : 'bg-white border-slate-200 hover:border-rose-400'}`}
              >
                <p className="text-xs font-bold">{z.label}</p>
                <div className="flex justify-between font-mono text-[11px] mt-1 tabular-nums opacity-85">
                  <span>{z.reactionMs} ms</span>
                  <span>{z.savesPct}% ataj.</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {active && (
        <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center ${cardCls}`}>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Tarea Específica — {active.label}</label>
            <input value={active.drill} onChange={(e) => setZones((p) => p.map((x) => (x.zoneId === active.zoneId ? { ...x, drill: e.target.value } : x)))} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Reacción Estímulo ({active.reactionMs} ms)</label>
            <input type="range" min={180} max={420} step={5} value={active.reactionMs} onChange={(e) => setZones((p) => p.map((x) => (x.zoneId === active.zoneId ? { ...x, reactionMs: Number(e.target.value) } : x)))} className="w-full accent-rose-500 cursor-pointer" />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Efectividad Blocaje ({active.savesPct}%)</label>
            <input type="range" min={50} max={100} value={active.savesPct} onChange={(e) => setZones((p) => p.map((x) => (x.zoneId === active.zoneId ? { ...x, savesPct: Number(e.target.value) } : x)))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   2. ÁREA 35: Clínicas por Puesto Específico
   ============================================================================ */
interface PositionClinic {
  id: string;
  roleGroup: string;
  gestures: string[];
  checkedGestures: string[];
  coach: string;
}

export const EspPuestosClinicasTecnicasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [clinics, setClinics] = useScopedState<PositionClinic[]>(`sp_v2_pos_clinics_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const toggleGesture = (clinicId: string, g: string) => {
    setClinics((p) =>
      p.map((c) => {
        if (c.id !== clinicId) return c;
        const exists = c.checkedGestures.includes(g);
        return { ...c, checkedGestures: exists ? c.checkedGestures.filter((x) => x !== g) : [...c.checkedGestures, g] };
      })
    );
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Target className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Clínicas Sectoriales por Puesto & Gestos Técnicos</h2>
            <p className="text-xs text-slate-400">Checklists biomecánicos específicos para delanteros, defensores, bases y lanzadores</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {clinics.map((cl) => (
          <div key={cl.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex justify-between items-center">
              <h3 className="font-display text-base font-bold">{cl.roleGroup}</h3>
              <span className="text-xs text-amber-500 font-semibold">{cl.coach}</span>
            </div>
            <div className="space-y-2">
              {cl.gestures.map((g) => {
                const done = cl.checkedGestures.includes(g);
                return (
                  <button key={g} type="button" onClick={() => toggleGesture(cl.id, g)} className={`w-full rounded-xl border px-3 py-2 text-left text-xs flex items-center justify-between cursor-pointer ${done ? 'bg-emerald-600/15 border-emerald-500/40 text-emerald-500 font-bold' : isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <span>{g}</span>
                    <span>{done ? 'Completado' : 'Pendiente'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   3. ÁREA 36: Running, Series en Pista & Calculador de Zonas Pace
   ============================================================================ */
function formatPace(secPerKm: number): string {
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

export const EndRunningRitmosSeriesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [baseSecKm, setBaseSecKm] = useState(255); // 4:15 min/km umbral 10k
  const [groups, setGroups] = useScopedState<Array<{ id: string; group: string; workout: string; athletes: number }>>(`sp_v2_run_groups_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <TrendingUp className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Calculadora de Ritmos Pace & Series en Pista</h2>
            <p className="text-xs text-slate-400">Ajustá el ritmo umbral 10K para obtener zonas Z1–Z5 y parciales de 400m automáticos</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span>Ritmo Umbral 10K:</span>
          <strong className="font-mono text-base text-emerald-500 tabular-nums">{formatPace(baseSecKm)}</strong>
          <input type="range" min={195} max={390} step={5} value={baseSecKm} onChange={(e) => setBaseSecKm(Number(e.target.value))} className="accent-emerald-500 cursor-pointer" />
        </div>
      </div>

      {/* Auto-computed 5 Pace Zones */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { zone: 'Z1 Regenerativo', mult: 1.25, color: 'text-sky-500' },
          { zone: 'Z2 Base Aeróbica', mult: 1.15, color: 'text-emerald-500' },
          { zone: 'Z3 Tempo', mult: 1.06, color: 'text-amber-500' },
          { zone: 'Z4 Umbral', mult: 1.0, color: 'text-orange-500' },
          { zone: 'Z5 VO2Max (400m)', mult: 0.91, color: 'text-rose-500' },
        ].map((z) => {
          const zSec = baseSecKm * z.mult;
          const lap400 = Math.round(zSec * 0.4);
          return (
            <div key={z.zone} className={`rounded-2xl border p-3.5 ${cardCls}`}>
              <p className={`text-[11px] font-bold ${z.color}`}>{z.zone}</p>
              <p className="font-mono text-lg font-bold mt-1 tabular-nums">{formatPace(zSec)}</p>
              <p className="font-mono text-[11px] text-slate-400 tabular-nums">400m en {lap400}s</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups.map((g) => (
          <div key={g.id} className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
            <div className="flex justify-between text-xs">
              <span className="font-bold text-emerald-500">{g.group}</span>
              <span className="font-mono tabular-nums text-slate-400">{g.athletes} corredores</span>
            </div>
            <input value={g.workout} onChange={(e) => setGroups((p) => p.map((x) => (x.id === g.id ? { ...x, workout: e.target.value } : x)))} className={`w-full rounded-lg border px-3 py-2 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   4. ÁREA 36: Ciclismo Ruta/MTB & Taller Mecánico
   ============================================================================ */
interface BikeTicket {
  id: string;
  rider: string;
  bikeModel: string;
  pelotonGroup: string;
  serviceTask: string;
  ready: boolean;
}

export const EndCiclismoPelotonMecanicaView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [tickets, setTickets] = useScopedState<BikeTicket[]>(`sp_v2_bike_bench_${scopeKey}`, []);
  const [riderIn, setRiderIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Wrench className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Pelotones por Potencia FTP & Banco de Mecánica</h2>
            <p className="text-xs text-slate-400">Grupos de salida ruta/MTB y órdenes de taller mecánico previo a competencias</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!riderIn.trim()) return;
            setTickets((p) => [{ id: `bk_${Date.now()}`, rider: riderIn.trim(), bikeModel: 'Ruta Carbono', pelotonGroup: 'Pelotón B (3.1 W/kg)', serviceTask: 'Chequeo general y torque', ready: false }, ...p]);
            setRiderIn('');
          }}
          className="flex gap-2"
        >
          <input required value={riderIn} onChange={(e) => setRiderIn(e.target.value)} placeholder="Ciclista / Bici..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">+ Orden Taller</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tickets.map((tk) => (
          <div key={tk.id} className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <div className="flex justify-between items-center text-xs">
              <span className="font-mono font-bold text-amber-500">{tk.pelotonGroup}</span>
              <button type="button" onClick={() => setTickets((p) => p.map((x) => (x.id === tk.id ? { ...x, ready: !x.ready } : x)))} className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${tk.ready ? 'bg-emerald-600/15 text-emerald-500' : 'bg-amber-600 text-white'}`}>
                {tk.ready ? 'Bici Lista Rodar' : 'En Caballete'}
              </button>
            </div>
            <h3 className="font-display text-base font-bold">{tk.rider} · {tk.bikeModel}</h3>
            <p className="text-xs text-slate-400">{tk.serviceTask}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   5. ÁREA 37: Guardería Náutica (Plano de Racks A–B por Casco)
   ============================================================================ */
interface BoatBay {
  rackCode: string;
  boatName: string;
  owner: string;
  hullOk: boolean;
  mooringArs: number;
}

export const NauFlotaBotesGuarderiaView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [bays, setBays] = useScopedState<BoatBay[]>(`sp_v2_boat_racks_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Waves className="w-7 h-7 text-cyan-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Mapa de Guardería Náutica, Racks & Inspección de Cascos</h2>
            <p className="text-xs text-slate-400">Ubicación de botes de remo, kayaks y tablas con estado de flotabilidad y amarra ARS$</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {bays.map((b) => (
          <div key={b.rackCode} className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <div className="flex justify-between text-xs font-mono font-bold">
              <span className="text-cyan-500">{b.rackCode}</span>
              <span>{formatARS(b.mooringArs)}</span>
            </div>
            <h3 className="font-display text-sm font-bold">{b.boatName}</h3>
            <p className="text-xs text-slate-400">{b.owner}</p>
            <button type="button" onClick={() => setBays((p) => p.map((x) => (x.rackCode === b.rackCode ? { ...x, hullOk: !x.hullOk } : x)))} className={`w-full py-1.5 rounded-lg text-xs font-bold cursor-pointer ${b.hullOk ? 'bg-emerald-600/15 text-emerald-500' : 'bg-rose-600 text-white'}`}>
              {b.hullOk ? 'Casco & Chalecos OK' : 'Reparación Fibra'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   6. ÁREA 37: Río, Viento, Mareas & Salidas (Consola Bandera + Despacho)
   ============================================================================ */
interface RiverLog {
  id: string;
  crew: string;
  boat: string;
  departTime: string;
  returned: boolean;
}

export const NauMareasVientoRegatasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [flagColor, setFlagColor] = useState<'Verde (Seguro)' | 'Amarilla (Precaución)' | 'Roja (Puerto Cerrado)'>('Verde (Seguro)');
  const [windKnots, setWindKnots] = useState(0);
  const [logs, setLogs] = useScopedState<RiverLog[]>(`sp_v2_river_logs_${scopeKey}`, []);
  const [crewIn, setCrewIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Wind className="w-7 h-7 text-sky-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Parte de Río, Viento & Registro Obligatorio de Embarcaciones</h2>
            <p className="text-xs text-slate-400">Viento actual: <strong className="font-mono text-sky-500">{windKnots} nudos</strong> · Marea creciendo (+1.45m)</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(['Verde (Seguro)', 'Amarilla (Precaución)', 'Roja (Puerto Cerrado)'] as const).map((fl) => (
            <button key={fl} type="button" onClick={() => setFlagColor(fl)} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${flagColor === fl ? (fl.startsWith('Verde') ? 'bg-emerald-600 text-white' : fl.startsWith('Amarilla') ? 'bg-amber-500 text-slate-950' : 'bg-rose-600 text-white') : 'border border-slate-500/30'}`}>
              {fl}
            </button>
          ))}
        </div>
      </div>

      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold">Intensidad de Viento en Canal ({windKnots} kt)</span>
          <input type="range" min={0} max={30} value={windKnots} onChange={(e) => setWindKnots(Number(e.target.value))} className="w-48 accent-sky-500 cursor-pointer" />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!crewIn.trim()) return;
            const now = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';
            setLogs((p) => [{ id: `rl_${Date.now()}`, crew: crewIn.trim(), boat: 'Single / Kayak', departTime: now, returned: false }, ...p]);
            setCrewIn('');
          }}
          className="flex gap-2"
        >
          <input required value={crewIn} onChange={(e) => setCrewIn(e.target.value)} placeholder="Tripulación que sale al agua..." className={`flex-1 rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-bold cursor-pointer">Despachar Salida</button>
        </form>
        <div className="divide-y divide-slate-500/15">
          {logs.map((l) => (
            <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold">{l.crew}</p>
                <p className="text-slate-400">{l.boat} · Salida {l.departTime}</p>
              </div>
              <button type="button" onClick={() => setLogs((p) => p.map((x) => (x.id === l.id ? { ...x, returned: !x.returned } : x)))} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${l.returned ? 'bg-emerald-600/15 text-emerald-500' : 'bg-amber-600 text-white'}`}>
                {l.returned ? 'Regreso en Muelle OK' : 'En Agua (Marcar Arribo)'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   7. ÁREA 38: Golf — Planilla de Tee Times cada 10 minutos & Hándicap
   ============================================================================ */
interface TeeSlot {
  teeTime: string;
  players: string;
  hcpAvg: number;
  cartBooked: boolean;
}

export const PrecGolfTeesHandicapView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [tees, setTees] = useScopedState<TeeSlot[]>(`sp_v2_golf_tees_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Flag className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Tee Sheet de Salidas (10 min) & Hándicap Oficial</h2>
            <p className="text-xs text-slate-400">Turnos de Tee 1 y reserva de carritos eléctricos o caddies por línea</p>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border divide-y divide-slate-500/15 ${cardCls}`}>
        {tees.map((t, idx) => (
          <div key={t.teeTime} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-mono text-base font-bold text-emerald-500 w-16 tabular-nums">{t.teeTime}</span>
            <input value={t.players} onChange={(e) => setTees((p) => p.map((x, i) => (i === idx ? { ...x, players: e.target.value } : x)))} className={`flex-1 min-w-[200px] rounded-lg border px-3 py-2 ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
            <span className="font-mono tabular-nums text-slate-400">HCP Prom. {t.hcpAvg}</span>
            <button type="button" onClick={() => setTees((p) => p.map((x, i) => (i === idx ? { ...x, cartBooked: !x.cartBooked } : x)))} className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${t.cartBooked ? 'bg-emerald-600 text-white' : 'border border-slate-500/30'}`}>
              {t.cartBooked ? 'Carrito Asignado' : 'Sin Carrito'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   8. ÁREA 38: Hípica & Tiro con Arco (Establos + Líneas 18/30/70m)
   ============================================================================ */
export const PrecHipicaArcoLineasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [archeryRange, setArcheryRange] = useState<'18m Sala' | '30m Entrenamiento' | '70m Olímpico'>('30m Entrenamiento');
  const [boxes, setBoxes] = useScopedState<Array<{ code: string; subject: string; detail: string; cleared: boolean }>>(`sp_v2_prec_hip_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Crosshair className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Establos Hípicos & Líneas de Tiro con Arco</h2>
            <p className="text-xs text-slate-400">Habilitación veterinaria de pistas ecuestres y distancia activa en línea de tiro</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(['18m Sala', '30m Entrenamiento', '70m Olímpico'] as const).map((dist) => (
            <button key={dist} type="button" onClick={() => setArcheryRange(dist)} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${archeryRange === dist ? 'bg-amber-600 text-white' : 'border border-slate-500/30'}`}>
              {dist}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {boxes.map((b) => (
          <div key={b.code} className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <div className="flex justify-between items-center text-xs">
              <span className="font-mono font-bold text-amber-500">{b.code}</span>
              <span className="font-mono text-[11px] text-slate-400">{b.code.startsWith('Línea') ? archeryRange : 'Sector Ecuestre'}</span>
            </div>
            <h3 className="font-display text-sm font-bold">{b.subject}</h3>
            <p className="text-xs text-slate-400">{b.detail}</p>
            <button type="button" onClick={() => setBoxes((p) => p.map((x) => (x.code === b.code ? { ...x, cleared: !x.cleared } : x)))} className={`w-full py-1.5 rounded-lg text-xs font-bold cursor-pointer ${b.cleared ? 'bg-emerald-600/15 text-emerald-500' : 'bg-rose-600 text-white'}`}>
              {b.cleared ? 'Habilitado Pista / Tiro' : 'Pendiente Revisión'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
